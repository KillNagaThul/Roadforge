// Roadforge · velocímetro y cuentarrevoluciones para ROADCRAFT (capa sobre el juego).
// Lee del juego los mismos datos que usa el salpicadero de la cabina:
//   - revoluciones: PropTruck +0x98 (lo que devuelve GetCurrentEngineRpm)
//   - velocidad: velocidad lineal del chasis · dirección hacia delante (GetForwardLinearVelocity) × 3,6
//   - escala: rpmOnNeutralMax del motor y targetSpeedRangeKmh.y de la última marcha
// Para saber qué vehículo conduces, intercepta GetCurrentEngineRpm (5 bytes, reversible) y apunta
// qué vehículo la llama con más frecuencia. Al salir deja el juego como estaba.
// Comunicación con Roadforge: órdenes por stdin, estado en JSON por stdout (una línea).
#ifndef UNICODE
#define UNICODE
#endif
#define _UNICODE
#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#include <objidl.h>
#include <gdiplus.h>
#include <tlhelp32.h>
#include <shellapi.h>
#include <cstdio>
#include <cctype>
#include <cstdint>
#include <cstring>
#include <cmath>
#include <string>
#include <vector>
#include <map>
#include <algorithm>
#include <climits>
#include <initializer_list>

using namespace Gdiplus;

// ------------------------------------------------------------------ configuración
struct Cfg {
  bool enabled = true;
  int style = 0;        // 0 = placa, 1 = relojes sueltos
  int size = 100;       // % (60-160)
  int opacity = 100;    // % (40-100)
  int key = VK_F10;     // mostrar/ocultar (Ctrl + tecla = colocar)
  int movekey = VK_F11; // mover y cambiar el tamaño dentro del juego
  int x = INT_MIN, y = INT_MIN;
  int lang = 0;         // 0 es, 1 en
} cfg;

static HWND g_hwnd = nullptr;
static const UINT WM_APP_LINE = WM_APP + 1, WM_APP_EOF = WM_APP + 2;
static ULONG_PTR g_gdiToken = 0;

static void emitRaw(const std::string &s) {
  static HANDLE out = GetStdHandle(STD_OUTPUT_HANDLE); if (!out || out == INVALID_HANDLE_VALUE) return;
  std::string l = s + "\n"; DWORD w = 0; WriteFile(out, l.data(), (DWORD)l.size(), &w, nullptr);
}

// ------------------------------------------------------------------ juego
static const wchar_t *GAME_EXE = L"Roadcraft - Retail.exe";
static const uint32_t HOOK_RVA_HINT = 0xA75490;
static const uint8_t ORIG8[8] = {0xF3, 0x0F, 0x10, 0x81, 0x98, 0x00, 0x00, 0x00};
static const uint8_t TAIL[22] = {0xC3, 0xCC, 0xCC, 0xCC, 0xCC, 0xCC, 0xCC, 0xCC, 0x48, 0x8B, 0x89, 0x00,
                                 0x01, 0x00, 0x00, 0x48, 0x8B, 0x01, 0x48, 0xFF, 0x60, 0x08};
static const char MAGIC[8] = {'R', 'F', 'G', 'A', 'U', 'G', 'E', '1'};

struct Tele { bool ok = false; float rpm = 0, speed = 0, maxRpm = 0, vmax = 0, idle = 0; };

struct Game {
  DWORD pid = 0; HANDLE h = nullptr; uintptr_t base = 0, size = 0;
  uintptr_t site = 0, cave = 0; bool hooked = false;
  uint32_t lastCnt = 0; bool cntInit = false; ULONGLONG lastCall = 0;
  std::map<uintptr_t, float> score; uintptr_t truck = 0;
  float maxRpm = 0, vmax = 0; ULONGLONG limitsAt = 0; uintptr_t limitsFor = 0;
  std::string err; ULONGLONG nextTry = 0;
} G;

template <class T> static bool rd(uintptr_t a, T &out) {
  SIZE_T n = 0; return a > 0x10000 && ReadProcessMemory(G.h, (LPCVOID)a, &out, sizeof(T), &n) && n == sizeof(T);
}
static bool rdb(uintptr_t a, void *buf, size_t len) {
  SIZE_T n = 0; return ReadProcessMemory(G.h, (LPCVOID)a, buf, len, &n) && n == len;
}
static bool wrCode(uintptr_t a, const void *buf, size_t len) {
  DWORD old = 0;
  if (!VirtualProtectEx(G.h, (LPVOID)a, len, PAGE_EXECUTE_READWRITE, &old)) return false;
  SIZE_T n = 0; BOOL ok = WriteProcessMemory(G.h, (LPVOID)a, buf, len, &n);
  DWORD t; VirtualProtectEx(G.h, (LPVOID)a, len, old, &t);
  FlushInstructionCache(G.h, (LPCVOID)a, len);
  return ok && n == len;
}

static DWORD findPid() {
  HANDLE s = CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0); if (s == INVALID_HANDLE_VALUE) return 0;
  PROCESSENTRY32W pe; pe.dwSize = sizeof(pe); DWORD pid = 0;
  if (Process32FirstW(s, &pe)) do { if (!_wcsicmp(pe.szExeFile, GAME_EXE)) { pid = pe.th32ProcessID; break; } } while (Process32NextW(s, &pe));
  CloseHandle(s); return pid;
}

static void closeGame() {
  if (G.h) CloseHandle(G.h);
  G = Game();
}

static bool findModule() {
  HANDLE s = CreateToolhelp32Snapshot(TH32CS_SNAPMODULE | TH32CS_SNAPMODULE32, G.pid); if (s == INVALID_HANDLE_VALUE) return false;
  MODULEENTRY32W me; me.dwSize = sizeof(me); bool ok = false;
  if (Module32FirstW(s, &me)) do { if (!_wcsicmp(me.szModule, GAME_EXE)) { G.base = (uintptr_t)me.modBaseAddr; G.size = me.modBaseSize; ok = true; break; } } while (Module32NextW(s, &me));
  CloseHandle(s); return ok;
}

static bool siteMatches(uintptr_t a) {
  uint8_t b[30]; if (!rdb(a, b, 30)) return false;
  if (memcmp(b + 8, TAIL, sizeof(TAIL))) return false;
  return !memcmp(b, ORIG8, 8) || b[0] == 0xE9;
}

static uintptr_t findSite() {
  if (siteMatches(G.base + HOOK_RVA_HINT)) return G.base + HOOK_RVA_HINT;
  const size_t CH = 4 << 20; std::vector<uint8_t> buf(CH + 64);
  for (size_t off = 0x1000; off < G.size; off += CH) {
    size_t len = std::min(CH + 64, G.size - off); SIZE_T n = 0;
    if (!ReadProcessMemory(G.h, (LPCVOID)(G.base + off), buf.data(), len, &n) || n < 64) continue;
    for (size_t i = 8; i + sizeof(TAIL) <= n; i++) {
      if (buf[i] != 0xC3 || memcmp(&buf[i], TAIL, sizeof(TAIL))) continue;
      uintptr_t a = G.base + off + i - 8;
      if (siteMatches(a)) return a;
    }
  }
  return 0;
}

static uintptr_t allocNear(uintptr_t target) {
  SYSTEM_INFO si; GetSystemInfo(&si);
  const uintptr_t gran = si.dwAllocationGranularity ? si.dwAllocationGranularity : 0x10000;
  const uintptr_t range = 0x70000000;
  for (int dir = -1; dir <= 1; dir += 2) {
    uintptr_t a = (target & ~(gran - 1));
    for (int i = 0; i < 20000; i++) {
      a = dir < 0 ? a - gran : a + gran;
      if ((dir < 0 && (a < gran || target - a > range)) || (dir > 0 && a - target > range)) break;
      MEMORY_BASIC_INFORMATION mbi; if (!VirtualQueryEx(G.h, (LPCVOID)a, &mbi, sizeof(mbi))) continue;
      if (mbi.State != MEM_FREE) { if (dir > 0) a = ((uintptr_t)mbi.BaseAddress + mbi.RegionSize + gran - 1) & ~(gran - 1); a -= (dir > 0 ? gran : 0); continue; }
      void *p = VirtualAllocEx(G.h, (LPVOID)a, 0x1000, MEM_COMMIT | MEM_RESERVE, PAGE_EXECUTE_READWRITE);
      if (p) return (uintptr_t)p;
    }
  }
  return 0;
}

static const wchar_t *T(const wchar_t *es, const wchar_t *en) { return cfg.lang ? en : es; }
static std::string U8(const wchar_t *w) {
  int n = WideCharToMultiByte(CP_UTF8, 0, w, -1, nullptr, 0, nullptr, nullptr);
  std::string s(n > 0 ? n - 1 : 0, '\0'); if (n > 1) WideCharToMultiByte(CP_UTF8, 0, w, -1, &s[0], n, nullptr, nullptr); return s;
}

static bool installHook() {
  if (G.hooked) return true;
  uint8_t cur[8]; if (!rdb(G.site, cur, 8)) { G.err = U8(T(L"No se puede leer el juego.", L"Cannot read the game.")); return false; }
  if (cur[0] == 0xE9) { // ya enganchado (ejecución anterior de este ayudante)
    int32_t rel; memcpy(&rel, cur + 1, 4); uintptr_t t = G.site + 5 + rel; char m[8];
    if (rdb(t + 0x30, m, 8) && !memcmp(m, MAGIC, 8)) { G.cave = t; G.hooked = true; return true; }
    G.err = U8(T(L"Otro programa ha modificado esta parte del juego.", L"Another program has changed this part of the game."));
    return false;
  }
  if (memcmp(cur, ORIG8, 8)) { G.err = U8(T(L"Versión del juego no compatible.", L"Unsupported game version.")); return false; }
  uintptr_t cave = allocNear(G.site);
  if (!cave) { G.err = U8(T(L"No se pudo preparar la lectura del juego.", L"Could not prepare reading the game.")); return false; }
  uint8_t code[0x48]; memset(code, 0xCC, sizeof(code)); size_t k = 0;
  uint64_t ring = cave + 0x40;
  auto B = [&](std::initializer_list<uint8_t> l) { for (uint8_t v : l) code[k++] = v; };
  B({0x50, 0x52, 0x48, 0xB8}); memcpy(code + k, &ring, 8); k += 8;      // push rax; push rdx; mov rax, ring
  B({0x8B, 0x10, 0x83, 0xE2, 0x3F});                                     // mov edx,[rax]; and edx,3Fh
  B({0x48, 0x89, 0x4C, 0xD0, 0x08});                                     // mov [rax+rdx*8+8],rcx
  B({0xFF, 0x00, 0x5A, 0x58});                                           // inc dword [rax]; pop rdx; pop rax
  B({0xF3, 0x0F, 0x10, 0x81, 0x98, 0x00, 0x00, 0x00, 0xC3});             // movss xmm0,[rcx+98h]; ret
  memcpy(code + 0x30, MAGIC, 8); memcpy(code + 0x38, ORIG8, 8);
  memset(code + 0x40, 0, 8);
  SIZE_T n = 0;
  if (!WriteProcessMemory(G.h, (LPVOID)cave, code, sizeof(code), &n) || n != sizeof(code)) { G.err = "write"; return false; }
  std::vector<uint8_t> zero(0x200, 0); WriteProcessMemory(G.h, (LPVOID)(cave + 0x48), zero.data(), zero.size(), &n);
  FlushInstructionCache(G.h, (LPCVOID)cave, 0x48);
  uint8_t patch[8]; memcpy(patch, ORIG8, 8); patch[0] = 0xE9; int32_t rel = (int32_t)((int64_t)cave - (int64_t)(G.site + 5)); memcpy(patch + 1, &rel, 4);
  if (!wrCode(G.site, patch, 8)) { G.err = U8(T(L"No se pudo preparar la lectura del juego.", L"Could not prepare reading the game.")); return false; }
  G.cave = cave; G.hooked = true; G.err.clear(); return true;
}

static void removeHook() {
  if (!G.h || !G.hooked || !G.site) return;
  uint8_t cur[8]; if (rdb(G.site, cur, 8) && cur[0] == 0xE9) wrCode(G.site, ORIG8, 8);
  G.hooked = false; G.cave = 0; G.cntInit = false; G.truck = 0; G.score.clear();
}

static bool attach() {
  ULONGLONG now = GetTickCount64();
  if (G.h) {
    if (WaitForSingleObject(G.h, 0) == WAIT_OBJECT_0) closeGame();
    else return true;
  }
  if (now < G.nextTry) return false;
  G.nextTry = now + 1500;
  DWORD pid = findPid(); if (!pid) { G.err.clear(); return false; }
  G.pid = pid;
  G.h = OpenProcess(PROCESS_VM_READ | PROCESS_VM_WRITE | PROCESS_VM_OPERATION | PROCESS_QUERY_INFORMATION | SYNCHRONIZE, FALSE, pid);
  if (!G.h) { G.err = U8(T(L"No se puede acceder al juego.", L"Cannot access the game.")); G.pid = 0; return false; }
  if (!findModule()) { closeGame(); G.nextTry = now + 1500; return false; }
  G.site = findSite();
  if (!G.site) { G.err = U8(T(L"Versión del juego no compatible.", L"Unsupported game version.")); return true; }
  return true;
}

static float qf(uintptr_t a) { float v = NAN; rd(a, v); return v; }
static uintptr_t qp(uintptr_t a) { uintptr_t v = 0; rd(a, v); return v; }
static bool sane(float v, float lo, float hi) { return std::isfinite(v) && v >= lo && v <= hi; }

// Ocultado por teclas (7.5.0 rev. 2): TAB (mapa, vehículos, misiones) y ESC (menú del juego) ocultan los relojes.
// Vuelven cuando el vehículo reacciona de verdad: suben las revoluciones o la velocidad respecto al mínimo visto
// desde que se ocultaron. En el mapa y en la pausa eso no pasa, así que no reaparecen encima de los menús.
// (La detección anterior por ritmo de llamadas fallaba: no ocultaba en menús y a veces ocultaba conduciendo.)
static bool g_menu = false;            // ocultos por TAB/ESC
static ULONGLONG g_menuAt = 0;
static uintptr_t g_menuTruck = 0; static float g_minRpm = 0, g_minSpd = 0; static bool g_minInit = false;
static bool g_tabDown = false, g_escDown = false;
static void hideByKey(ULONGLONG now) {
  g_menu = true; g_menuAt = now; g_minInit = false; g_menuTruck = 0;
  G.score.clear(); G.truck = 0; // al volver se elige de nuevo el vehículo que conduces (cambio de vehículo)
}
static bool wakeFromMenu(const Tele &t, uintptr_t truck, ULONGLONG now) {
  if (!t.ok || !truck) return false;
  float spd = std::fabs(t.speed);
  if (!g_minInit || truck != g_menuTruck) { g_minInit = true; g_menuTruck = truck; g_minRpm = t.rpm; g_minSpd = spd; return false; }
  g_minRpm = std::min(g_minRpm, t.rpm); g_minSpd = std::min(g_minSpd, spd);
  if (now - g_menuAt < 400) return false;
  float rpmStep = std::max(80.f, (t.maxRpm > 0 ? t.maxRpm : 1500.f) * 0.08f);
  return t.rpm > g_minRpm + rpmStep || spd > g_minSpd + 2.5f;
}
static void updateTruck(ULONGLONG now) {
  uint32_t cnt = 0; if (!rd(G.cave + 0x40, cnt)) return;
  if (!G.cntInit) { G.cntInit = true; G.lastCnt = cnt; return; }
  uint32_t delta = cnt - G.lastCnt; G.lastCnt = cnt;
  for (auto it = G.score.begin(); it != G.score.end();) { it->second *= 0.85f; if (it->second < 0.05f) it = G.score.erase(it); else ++it; }
  if (delta) {
    G.lastCall = now;
    uint64_t ring[64]; if (!rdb(G.cave + 0x48, ring, sizeof(ring))) return;
    uint32_t n = std::min<uint32_t>(delta, 64);
    for (uint32_t i = 0; i < n; i++) { uint64_t p = ring[(cnt - 1 - i) & 63]; if (p > 0x10000) G.score[(uintptr_t)p] += 1.f; }
  }
  uintptr_t best = 0; float bs = 0;
  for (auto &kv : G.score) if (kv.second > bs) { bs = kv.second; best = kv.first; }
  float cur = G.truck && G.score.count(G.truck) ? G.score[G.truck] : 0;
  if (best && (!G.truck || cur < bs * 0.7f)) G.truck = best;
}

static Tele readTele(ULONGLONG now) {
  Tele t; uintptr_t tr = G.truck; if (!tr) return t;
  float rpm = qf(tr + 0x98);
  uintptr_t body = qp(tr + 0xC0), o = qp(tr + 0xC8), m = o ? qp(o + 0xD8) : 0;
  float v[3] = {NAN, NAN, NAN}, f[3] = {NAN, NAN, NAN};
  if (body) rdb(body + 0x230, v, 12);
  if (m) rdb(m + 0x390, f, 12);
  float fl = std::sqrt(f[0] * f[0] + f[1] * f[1] + f[2] * f[2]);
  if (!sane(rpm, 0, 30000) || !std::isfinite(v[0] + v[1] + v[2]) || !(fl > 0.8f && fl < 1.2f)) return t;
  float sp = (v[0] * f[0] + v[1] * f[1] + v[2] * f[2]) / fl * 3.6f;
  if (!sane(sp, -500, 500)) return t;
  if (G.limitsFor != tr || now > G.limitsAt) {
    G.limitsFor = tr; G.limitsAt = now + 5000;
    uintptr_t e = qp(qp(tr + 0x78) + 0x18);
    float mr = e ? qf(e + 0x44) : NAN; G.maxRpm = sane(mr, 300, 20000) ? mr : 0;
    uintptr_t gp = qp(qp(tr + 0x80) + 0x18), arr = gp ? qp(gp + 0x28) : 0; int32_t n = 0;
    float vm = NAN;
    if (arr && rd(arr + 0x28, n) && n >= 1 && n <= 24) { uintptr_t d = qp(arr + 0x20); if (d) vm = qf(d + 0x20 + (uintptr_t)(n - 1) * 0x20 + 0x1C); }
    G.vmax = sane(vm, 1, 400) ? vm : 0;
  }
  t.ok = true; t.rpm = rpm; t.speed = sp; t.maxRpm = G.maxRpm; t.vmax = G.vmax; return t;
}

// ------------------------------------------------------------------ escalas
struct Dial { float max = 60, step = 10; int minor = 5; float div = 1; float red = -1; bool rpm = false; };
static Dial speedDial(float) { Dial d; d.rpm = false; d.max = 120; d.step = 20; d.minor = 4; return d; } // escala única 0-120 km/h
static Dial rpmDial(float maxRpm) {
  Dial d; d.rpm = true; d.div = 100; if (!(maxRpm > 0)) maxRpm = 2000;
  float top = maxRpm * 1.25f / 100.f; const float steps[] = {1, 2, 5, 10, 20, 25, 50};
  for (float s : steps) { float m = std::ceil(top / s) * s; float n = m / s; if (n >= 4 && n <= 8) { d.max = m * 100; d.step = s * 100; break; } }
  float s = d.step / 100; d.minor = (s == 2 || s == 20) ? 4 : 5; d.red = maxRpm;
  return d;
}

// ------------------------------------------------------------------ dibujo
static FontFamily *g_ff = nullptr, *g_ffTag = nullptr;
static Color C(int a, int r, int g, int b) { return Color((BYTE)a, (BYTE)r, (BYTE)g, (BYTE)b); }
static const float PI_F = 3.14159265f;
static float ang(const Dial &d, float v) { v = std::max(0.f, std::min(v, d.max * 1.02f)); return 140.f + 260.f * v / d.max; }
static PointF polar(PointF c, float r, float deg) { float a = deg * PI_F / 180.f; return PointF(c.X + r * std::cos(a), c.Y + r * std::sin(a)); }
static void rrect(GraphicsPath &p, RectF r, float rad) {
  float d = rad * 2; p.AddArc(r.X, r.Y, d, d, 180, 90); p.AddArc(r.X + r.Width - d, r.Y, d, d, 270, 90);
  p.AddArc(r.X + r.Width - d, r.Y + r.Height - d, d, d, 0, 90); p.AddArc(r.X, r.Y + r.Height - d, d, d, 90, 90); p.CloseFigure();
}
static void circle(Graphics &g, Brush &b, PointF c, float r) { g.FillEllipse(&b, c.X - r, c.Y - r, r * 2, r * 2); }

static void softShadowEllipse(Graphics &g, PointF c, float r, float dy, int alpha) {
  for (int i = 6; i >= 0; i--) { SolidBrush b(C(alpha / 7, 0, 0, 0)); circle(g, b, PointF(c.X, c.Y + dy), r + i * r * 0.02f); }
}

static void screw(Graphics &g, PointF c, float r, float rotDeg) {
  SolidBrush sh(C(90, 0, 0, 0)); circle(g, sh, PointF(c.X + r * 0.15f, c.Y + r * 0.25f), r * 1.08f);
  GraphicsPath p; p.AddEllipse(c.X - r, c.Y - r, r * 2, r * 2);
  PathGradientBrush pg(&p); pg.SetCenterPoint(PointF(c.X - r * 0.35f, c.Y - r * 0.4f));
  pg.SetCenterColor(C(255, 232, 234, 236)); Color sc[] = {C(255, 92, 97, 102)}; int cnt = 1; pg.SetSurroundColors(sc, &cnt);
  g.FillPath(&pg, &p);
  Pen o(C(200, 40, 42, 45), std::max(1.f, r * 0.12f)); g.DrawEllipse(&o, c.X - r, c.Y - r, r * 2, r * 2);
  PointF a = polar(c, r * 0.78f, rotDeg), b = polar(c, r * 0.78f, rotDeg + 180);
  Pen s(C(230, 45, 47, 50), std::max(1.2f, r * 0.26f)); s.SetStartCap(LineCapRound); s.SetEndCap(LineCapRound); g.DrawLine(&s, a, b);
  Pen hl(C(120, 255, 255, 255), std::max(0.8f, r * 0.08f)); g.DrawLine(&hl, PointF(a.X, a.Y + r * 0.14f), PointF(b.X, b.Y + r * 0.14f));
}

static std::wstring num(float v) { wchar_t b[32]; if (std::fabs(v - std::round(v)) < 0.01f) swprintf(b, 32, L"%d", (int)std::lround(v)); else swprintf(b, 32, L"%.1f", v); return b; }

static void drawText(Graphics &g, const std::wstring &s, PointF c, float size, Color col, int style = FontStyleBold, FontFamily *ff = nullptr, bool shadow = true) {
  Font f(ff ? ff : g_ff, size, style, UnitPixel); StringFormat sf; sf.SetAlignment(StringAlignmentCenter); sf.SetLineAlignment(StringAlignmentCenter);
  RectF r(c.X - size * 6, c.Y - size, size * 12, size * 2);
  if (shadow) { SolidBrush sb(C(150, 0, 0, 0)); RectF r2 = r; r2.Offset(size * 0.05f, size * 0.07f); g.DrawString(s.c_str(), -1, &f, r2, &sf, &sb); }
  SolidBrush b(col); g.DrawString(s.c_str(), -1, &f, r, &sf, &b);
}

static const Color CREAM = Color(255, 236, 226, 198);

// ------------------------------------------------------------------ estilos (7.5.0 rev. 3)
// 0 placa · 1 sueltos · 2 clásico crema · 3 industrial · 4 militar · 5 carbono · 6 digital · 7 HUD
static const int NSTYLES = 8;
static const char *STYLE_KEY[NSTYLES] = {"plate", "loose", "classic", "industrial", "military", "carbon", "digital", "hud"};
static const wchar_t *STYLE_ES[NSTYLES] = {L"Placa de cabina", L"Relojes sueltos", L"Clásico crema", L"Industrial", L"Militar", L"Deportivo carbono", L"Digital LCD", L"HUD mínimo"};
static const wchar_t *STYLE_EN[NSTYLES] = {L"Cockpit plate", L"Loose gauges", L"Classic cream", L"Industrial", L"Military", L"Carbon sport", L"Digital LCD", L"Minimal HUD"};
struct Theme {
  int bezel; // 0 cromo, 1 amarillo, 2 oliva con tornillos
  Color faceIn, faceOut, tick, num, numRed, redArc, needle, needleEdge, hubIn, hubOut, lcdBg, lcdTxt, label;
  bool carbon, leds, hazard; int font; // 0 normal, 1 serif, 2 estarcida
};
static const Theme THEMES[6] = {
  {0, Color(255, 40, 42, 45), Color(255, 12, 13, 15), CREAM, CREAM, Color(255, 242, 120, 96), Color(235, 196, 40, 26), Color(255, 214, 56, 30), Color(255, 132, 26, 12), Color(255, 132, 138, 144), Color(255, 22, 24, 27), Color(255, 6, 7, 8), Color(255, 246, 216, 150), Color(190, 236, 226, 198), false, false, false, 0},
  {0, Color(255, 40, 42, 45), Color(255, 12, 13, 15), CREAM, CREAM, Color(255, 242, 120, 96), Color(235, 196, 40, 26), Color(255, 214, 56, 30), Color(255, 132, 26, 12), Color(255, 132, 138, 144), Color(255, 22, 24, 27), Color(255, 6, 7, 8), Color(255, 246, 216, 150), Color(190, 236, 226, 198), false, false, false, 0},
  {0, Color(255, 248, 243, 226), Color(255, 222, 210, 180), Color(255, 29, 27, 23), Color(255, 29, 27, 23), Color(255, 179, 38, 30), Color(235, 179, 38, 30), Color(255, 22, 22, 22), Color(255, 0, 0, 0), Color(255, 96, 96, 96), Color(255, 12, 12, 12), Color(255, 42, 38, 32), Color(255, 239, 230, 207), Color(200, 60, 54, 44), false, false, false, 1},
  {1, Color(255, 38, 40, 42), Color(255, 17, 18, 19), Color(255, 242, 194, 48), Color(255, 243, 244, 245), Color(255, 242, 194, 48), Color(240, 242, 194, 48), Color(255, 242, 194, 48), Color(255, 140, 104, 10), Color(255, 250, 214, 90), Color(255, 120, 90, 10), Color(255, 6, 7, 8), Color(255, 242, 194, 48), Color(200, 243, 244, 245), false, false, true, 0},
  {2, Color(255, 56, 62, 43), Color(255, 28, 32, 21), Color(255, 233, 235, 221), Color(255, 233, 235, 221), Color(255, 232, 154, 74), Color(235, 217, 130, 43), Color(255, 233, 235, 221), Color(255, 90, 95, 80), Color(255, 70, 76, 56), Color(255, 21, 24, 16), Color(255, 21, 24, 16), Color(255, 183, 211, 110), Color(200, 233, 235, 221), false, false, false, 2},
  {0, Color(255, 30, 31, 33), Color(255, 9, 9, 10), Color(255, 243, 244, 245), Color(255, 243, 244, 245), Color(255, 255, 122, 77), Color(240, 229, 72, 28), Color(255, 255, 106, 26), Color(255, 150, 50, 10), Color(255, 60, 61, 64), Color(255, 8, 8, 9), Color(255, 6, 7, 8), Color(255, 255, 138, 61), Color(200, 243, 244, 245), true, true, false, 0},
};
static const Theme &TH() { int s = cfg.style; if (s < 0 || s > 5) s = 1; return THEMES[s]; }
static FontFamily *g_ffSerif = nullptr, *g_ffStencil = nullptr;
static FontFamily *themeFont() { int f = TH().font; return f == 1 ? g_ffSerif : f == 2 ? g_ffStencil : nullptr; }

static void dialStatic(Graphics &g, PointF c, float R, const Dial &d, bool inPlate) {
  if (inPlate) { SolidBrush rec(C(120, 40, 18, 2)); circle(g, rec, PointF(c.X, c.Y + R * 0.02f), R * 1.045f); SolidBrush rec2(C(90, 0, 0, 0)); circle(g, rec2, c, R * 1.015f); }
  else softShadowEllipse(g, c, R, R * 0.045f, 150);
  const Theme &th = TH();
  if (th.bezel == 1) { // bisel amarillo industrial
    RectF rr(c.X - R, c.Y - R, R * 2, R * 2); LinearGradientBrush lb(rr, C(255, 255, 222, 110), C(255, 176, 128, 14), 62.f);
    Color cols[] = {C(255, 255, 226, 120), C(255, 242, 194, 48), C(255, 168, 120, 12), C(255, 236, 186, 40), C(255, 150, 104, 10)};
    REAL pos[] = {0.f, 0.3f, 0.52f, 0.76f, 1.f}; lb.SetInterpolationColors(cols, pos, 5); circle(g, lb, c, R);
  } else if (th.bezel == 2) { // bisel oliva con tornillos
    RectF rr(c.X - R, c.Y - R, R * 2, R * 2); LinearGradientBrush lb(rr, C(255, 96, 104, 74), C(255, 38, 42, 28), 62.f); circle(g, lb, c, R);
  } else { // bisel metálico
    RectF rr(c.X - R, c.Y - R, R * 2, R * 2); LinearGradientBrush lb(rr, C(255, 242, 243, 244), C(255, 90, 95, 100), 62.f);
    Color cols[] = {C(255, 246, 247, 248), C(255, 176, 181, 186), C(255, 92, 97, 102), C(255, 214, 218, 222), C(255, 120, 125, 130)};
    REAL pos[] = {0.f, 0.32f, 0.52f, 0.76f, 1.f}; lb.SetInterpolationColors(cols, pos, 5); circle(g, lb, c, R);
  }
  { SolidBrush gr(C(255, 24, 25, 27)); circle(g, gr, c, R * 0.94f); }
  { RectF rr(c.X - R, c.Y - R, R * 2, R * 2); LinearGradientBrush lb(rr, C(255, 40, 43, 46), C(255, 150, 155, 160), 62.f); circle(g, lb, c, R * 0.93f); }
  { // esfera
    GraphicsPath p; float r = R * 0.915f; p.AddEllipse(c.X - r, c.Y - r, r * 2, r * 2);
    PathGradientBrush pg(&p); pg.SetCenterPoint(PointF(c.X, c.Y - R * 0.18f)); pg.SetCenterColor(th.faceIn);
    Color sc[] = {th.faceOut}; int n = 1; pg.SetSurroundColors(sc, &n); g.FillPath(&pg, &p);
    if (th.carbon) { // tejido de fibra de carbono
      Region old; g.GetClip(&old); g.SetClip(&p, CombineModeIntersect);
      HatchBrush hb(HatchStyleSmallCheckerBoard, C(150, 44, 46, 49), C(0, 0, 0, 0)); g.FillPath(&hb, &p);
      PathGradientBrush vg(&p); vg.SetCenterColor(C(0, 0, 0, 0)); Color vs[] = {C(170, 0, 0, 0)}; int vn = 1; vg.SetSurroundColors(vs, &vn); g.FillPath(&vg, &p);
      g.SetClip(&old);
    }
  }
  if (th.bezel == 2) for (int a = 45; a < 360; a += 90) screw(g, polar(c, R * 0.965f, (float)a), R * 0.04f, (float)(a * 7 % 180));
  if (d.red > 0 && d.red < d.max) {
    float a0 = ang(d, d.red), a1 = ang(d, d.max); float rr = R * 0.80f;
    Pen rp(th.redArc, R * 0.06f); g.DrawArc(&rp, c.X - rr, c.Y - rr, rr * 2, rr * 2, a0, a1 - a0);
  }
  int majors = (int)std::lround(d.max / d.step); int total = majors * d.minor;
  for (int i = 0; i <= total; i++) {
    float v = d.step * i / d.minor; bool mj = (i % d.minor) == 0; bool mid = !mj && (d.minor % 2 == 0) && (i % (d.minor / 2) == 0);
    float r1 = R * 0.845f, r2 = mj ? R * 0.70f : (mid ? R * 0.75f : R * 0.775f);
    Color col = (d.red > 0 && v > d.red + 0.01f) ? th.numRed : th.tick;
    Pen p(col, mj ? R * 0.03f : (mid ? R * 0.018f : R * 0.012f)); p.SetStartCap(LineCapFlat); p.SetEndCap(LineCapFlat);
    g.DrawLine(&p, polar(c, r1, ang(d, v)), polar(c, r2, ang(d, v)));
    if (mj) drawText(g, num(v / d.div), polar(c, R * 0.555f, ang(d, v)), R * 0.165f, (d.red > 0 && v > d.red + 0.01f) ? th.numRed : th.num, FontStyleBold, themeFont(), th.font != 1 && cfg.style != 2);
  }
  drawText(g, d.rpm ? L"rpm ×100" : L"km/h", PointF(c.X, c.Y + R * 0.28f), R * 0.088f, th.label, FontStyleRegular, nullptr, cfg.style != 2);
  if (!inPlate) drawText(g, d.rpm ? L"ENGINE" : L"SPEED", PointF(c.X, c.Y - R * 0.30f), R * 0.075f, Color((BYTE)(th.label.GetA() * 2 / 3), th.label.GetR(), th.label.GetG(), th.label.GetB()), FontStyleBold, g_ffTag, false);
  { // ventana digital
    float w = R * 0.52f, h = R * 0.215f; RectF r(c.X - w / 2, c.Y + R * 0.42f, w, h);
    GraphicsPath p; rrect(p, r, h * 0.18f); SolidBrush b(th.lcdBg); g.FillPath(&b, &p);
    Pen pe(C(255, 70, 74, 79), std::max(1.f, R * 0.012f)); g.DrawPath(&pe, &p);
    Pen in(C(160, 0, 0, 0), std::max(1.f, R * 0.02f)); g.DrawLine(&in, PointF(r.X + h * 0.2f, r.Y + R * 0.014f), PointF(r.X + w - h * 0.2f, r.Y + R * 0.014f));
  }
}

static void dialGlass(Graphics &g, PointF c, float R) {
  GraphicsPath face; float r = R * 0.915f; face.AddEllipse(c.X - r, c.Y - r, r * 2, r * 2);
  Region old; g.GetClip(&old); g.SetClip(&face, CombineModeIntersect);
  RectF gl(c.X - R * 0.95f, c.Y - R * 1.15f, R * 1.75f, R * 1.15f);
  LinearGradientBrush lb(gl, C(46, 255, 255, 255), C(0, 255, 255, 255), 90.f);
  g.FillEllipse(&lb, gl);
  g.SetClip(&old);
}

static void needle(Graphics &g, PointF c, float R, float deg) {
  PointF loc[] = {{-0.21f, -0.036f}, {0.f, -0.032f}, {0.76f, -0.007f}, {0.785f, 0.f}, {0.76f, 0.007f}, {0.f, 0.032f}, {-0.21f, 0.036f}};
  auto make = [&](float dx, float dy, PointF *out) { float a = deg * PI_F / 180.f, ca = std::cos(a), sa = std::sin(a);
    for (int i = 0; i < 7; i++) { float x = loc[i].X * R, y = loc[i].Y * R; out[i] = PointF(c.X + dx + x * ca - y * sa, c.Y + dy + x * sa + y * ca); } };
  PointF pts[7];
  make(R * 0.025f, R * 0.04f, pts); SolidBrush sh(C(110, 0, 0, 0)); g.FillPolygon(&sh, pts, 7);
  const Theme &th = TH();
  make(0, 0, pts); SolidBrush nb(th.needle); g.FillPolygon(&nb, pts, 7);
  Pen np(th.needleEdge, std::max(1.f, R * 0.008f)); g.DrawPolygon(&np, pts, 7);
  Pen hl(C(110, 255, 190, 170), std::max(0.8f, R * 0.007f)); g.DrawLine(&hl, PointF((pts[0].X + pts[6].X) / 2, (pts[0].Y + pts[6].Y) / 2), pts[3]);
  { GraphicsPath p; float r = R * 0.105f; p.AddEllipse(c.X - r, c.Y - r, r * 2, r * 2); PathGradientBrush pg(&p); pg.SetCenterPoint(PointF(c.X - r * 0.35f, c.Y - r * 0.4f));
    pg.SetCenterColor(th.hubIn); Color sc[] = {th.hubOut}; int n = 1; pg.SetSurroundColors(sc, &n); g.FillPath(&pg, &p); }
  { SolidBrush b(C(255, 30, 32, 35)); circle(g, b, c, R * 0.045f); SolidBrush hb(C(150, 255, 255, 255)); circle(g, hb, PointF(c.X - R * 0.03f, c.Y - R * 0.035f), R * 0.016f); }
}

static void digital(Graphics &g, PointF c, float R, const std::wstring &s) {
  float h = R * 0.215f; drawText(g, s, PointF(c.X, c.Y + R * 0.42f + h / 2 + R * 0.006f), R * 0.15f, TH().lcdTxt, FontStyleBold, nullptr, false);
}

static unsigned rnd(unsigned &s) { s = s * 1664525u + 1013904223u; return s >> 8; }
static float frand(unsigned &s) { return (rnd(s) & 0xFFFF) / 65535.f; }

static void plateStatic(Graphics &g, RectF pr, float R) {
  float rad = R * 0.11f;
  for (int i = 6; i >= 0; i--) { GraphicsPath sp; RectF r = pr; r.Inflate(i * R * 0.012f, i * R * 0.012f); r.Offset(0, R * 0.05f); rrect(sp, r, rad + i * R * 0.012f); SolidBrush b(C(22, 0, 0, 0)); g.FillPath(&b, &sp); }
  GraphicsPath p; rrect(p, pr, rad);
  { LinearGradientBrush lb(pr, C(255, 206, 128, 52), C(255, 166, 94, 32), 90.f); g.FillPath(&lb, &p); }
  Region old; g.GetClip(&old); g.SetClip(&p, CombineModeIntersect);
  unsigned s = 0x5EED1234u;
  for (int i = 0; i < 170; i++) {
    float w = R * (0.03f + frand(s) * 0.22f), h = w * (0.4f + frand(s) * 0.9f); float x = pr.X + frand(s) * pr.Width, y = pr.Y + frand(s) * pr.Height;
    int a = 6 + (int)(frand(s) * 22); SolidBrush b(C(a, 64, 32, 8)); g.FillEllipse(&b, x - w / 2, y - h / 2, w, h);
  }
  for (int i = 0; i < 60; i++) {
    float x = pr.X + frand(s) * pr.Width, y = pr.Y + frand(s) * pr.Height, l = R * (0.04f + frand(s) * 0.25f), a = (frand(s) - 0.5f) * 1.2f;
    Pen sc(C(18 + (int)(frand(s) * 25), 255, 236, 200), std::max(0.6f, R * 0.006f)); g.DrawLine(&sc, x, y, x + l * std::cos(a), y + l * std::sin(a));
  }
  for (int i = 0; i < 55; i++) { // desconchones de pintura cerca de los bordes
    float t = frand(s); float x, y; int side = (int)(frand(s) * 4);
    if (side == 0) { x = pr.X + t * pr.Width; y = pr.Y + frand(s) * R * 0.12f; } else if (side == 1) { x = pr.X + t * pr.Width; y = pr.Y + pr.Height - frand(s) * R * 0.12f; }
    else if (side == 2) { x = pr.X + frand(s) * R * 0.12f; y = pr.Y + t * pr.Height; } else { x = pr.X + pr.Width - frand(s) * R * 0.12f; y = pr.Y + t * pr.Height; }
    float w = R * (0.01f + frand(s) * 0.045f); SolidBrush ch(C(70 + (int)(frand(s) * 60), 120, 112, 100)); g.FillEllipse(&ch, x - w / 2, y - w * 0.35f, w, w * 0.7f);
  }
  for (int i = 0; i < 10; i++) { Pen e(C(22, 52, 26, 6), R * 0.035f * (8 - i) / 8.f); GraphicsPath ep; RectF r = pr; r.Inflate(-R * 0.01f * i, -R * 0.01f * i); rrect(ep, r, rad); g.DrawPath(&e, &ep); }
  g.SetClip(&old);
  { Pen hl(C(120, 255, 222, 170), std::max(1.f, R * 0.012f)); GraphicsPath hp; RectF r = pr; r.Inflate(-R * 0.008f, -R * 0.008f); rrect(hp, r, rad); g.DrawPath(&hl, &hp);
    Pen dk(C(170, 70, 34, 6), std::max(1.f, R * 0.01f)); g.DrawPath(&dk, &p); }
  float ins = R * 0.15f; float rots[] = {18, 72, 135, 160};
  PointF sc[] = {{pr.X + ins, pr.Y + ins}, {pr.X + pr.Width - ins, pr.Y + ins}, {pr.X + ins, pr.Y + pr.Height - ins}, {pr.X + pr.Width - ins, pr.Y + pr.Height - ins}};
  for (int i = 0; i < 4; i++) screw(g, sc[i], R * 0.058f, rots[i]);
}

static void tag(Graphics &g, PointF c, float R, const wchar_t *txt) {
  float w = R * 1.12f, h = R * 0.23f; RectF r(c.X - w / 2, c.Y - h / 2, w, h);
  SolidBrush sh(C(80, 0, 0, 0)); RectF r2 = r; r2.Offset(R * 0.01f, R * 0.02f); g.FillRectangle(&sh, r2);
  LinearGradientBrush lb(r, C(255, 66, 69, 73), C(255, 34, 36, 39), 90.f); g.FillRectangle(&lb, r);
  Pen o(C(255, 20, 21, 23), std::max(1.f, R * 0.01f)); g.DrawRectangle(&o, r);
  Pen hl(C(90, 255, 255, 255), std::max(1.f, R * 0.008f)); g.DrawLine(&hl, PointF(r.X + 1, r.Y + 1), PointF(r.X + w - 1, r.Y + 1));
  screw(g, PointF(r.X + h * 0.42f, c.Y), R * 0.03f, 30); screw(g, PointF(r.X + w - h * 0.42f, c.Y), R * 0.03f, 120);
  drawText(g, txt, PointF(c.X, c.Y + R * 0.004f), R * 0.118f, C(255, 222, 222, 218), FontStyleBold, g_ffTag, false);
}

// --- estilo digital (6) y HUD (7)
static void lcdStatic(Graphics &g, RectF r, float R) {
  for (int i = 5; i >= 0; i--) { GraphicsPath sp; RectF q = r; q.Inflate(i * R * 0.014f, i * R * 0.014f); q.Offset(0, R * 0.05f); rrect(sp, q, R * 0.16f + i * R * 0.014f); SolidBrush b(C(26, 0, 0, 0)); g.FillPath(&b, &sp); }
  { GraphicsPath p; rrect(p, r, R * 0.16f); LinearGradientBrush lb(r, C(255, 34, 36, 38), C(255, 10, 11, 12), 90.f); g.FillPath(&lb, &p);
    Pen o(C(255, 70, 74, 78), std::max(1.5f, R * 0.025f)); g.DrawPath(&o, &p); }
  RectF in = r; in.Inflate(-R * 0.11f, -R * 0.11f);
  { GraphicsPath p; rrect(p, in, R * 0.07f); LinearGradientBrush lb(in, C(255, 36, 27, 10), C(255, 22, 16, 6), 90.f); g.FillPath(&lb, &p);
    Pen o(C(200, 0, 0, 0), std::max(1.f, R * 0.02f)); g.DrawPath(&o, &p); }
  Color dim(46, 255, 176, 46);
  drawText(g, L"km/h", PointF(in.X + in.Width * 0.51f, in.Y + in.Height * 0.74f), R * 0.15f, C(200, 255, 176, 46), FontStyleRegular, nullptr, false);
  drawText(g, L"rpm", PointF(in.X + in.Width * 0.80f, in.Y + in.Height * 0.47f), R * 0.12f, C(180, 255, 176, 46), FontStyleRegular, nullptr, false);
  for (int i = 0; i < 16; i++) { float x = in.X + in.Width * (0.585f + i * 0.0235f), hh = in.Height * (0.11f + i * 0.0105f), y0 = in.Y + in.Height * 0.9f;
    SolidBrush b(i < 12 ? dim : C(46, 255, 74, 42)); g.FillRectangle(&b, x, y0 - hh, in.Width * 0.017f, hh); }
  RectF gl(in.X, in.Y, in.Width, in.Height * 0.45f); LinearGradientBrush lb(gl, C(26, 255, 255, 255), C(0, 255, 255, 255), 90.f); g.FillRectangle(&lb, gl);
}
static void lcdDynamic(Graphics &g, RectF r, float R, float speed, float rpm, const Dial &dr) {
  RectF in = r; in.Inflate(-R * 0.11f, -R * 0.11f);
  wchar_t a[16], b[16]; swprintf(a, 16, L"%d", (int)std::lround(std::fabs(speed))); swprintf(b, 16, L"%d", (int)(std::lround(rpm / 10) * 10));
  { Font f(g_ff, R * 0.92f, FontStyleBold, UnitPixel); StringFormat sf; sf.SetAlignment(StringAlignmentFar); sf.SetLineAlignment(StringAlignmentCenter);
    RectF tr(in.X, in.Y + in.Height * 0.06f, in.Width * 0.44f, in.Height * 0.9f);
    SolidBrush glow(C(60, 255, 150, 30)); RectF t2 = tr; t2.Offset(0, R * 0.01f); g.DrawString(a, -1, &f, t2, &sf, &glow);
    SolidBrush br(C(255, 255, 176, 46)); g.DrawString(a, -1, &f, tr, &sf, &br); }
  drawText(g, b, PointF(in.X + in.Width * 0.80f, in.Y + in.Height * 0.27f), R * 0.34f, C(255, 255, 176, 46), FontStyleBold, nullptr, false);
  float top = dr.max > 0 ? dr.max : 2500; int lit = (int)std::lround(std::max(0.f, std::min(1.f, rpm / top)) * 16);
  int redFrom = dr.red > 0 ? (int)std::floor(dr.red / top * 16) : 12;
  for (int i = 0; i < lit && i < 16; i++) { float x = in.X + in.Width * (0.585f + i * 0.0235f), hh = in.Height * (0.11f + i * 0.0105f), y0 = in.Y + in.Height * 0.9f;
    SolidBrush bb(i < redFrom ? C(255, 255, 176, 46) : C(255, 255, 74, 42)); g.FillRectangle(&bb, x, y0 - hh, in.Width * 0.017f, hh); }
}
static void hudStatic(Graphics &g, PointF c, float R, const Dial &d) {
  float r = R * 0.82f; RectF rr(c.X - r, c.Y - r, r * 2, r * 2);
  Pen sh(C(90, 0, 0, 0), R * 0.16f); sh.SetStartCap(LineCapRound); sh.SetEndCap(LineCapRound); g.DrawArc(&sh, rr, 140, 260);
  Pen bg(C(70, 255, 255, 255), R * 0.11f); bg.SetStartCap(LineCapRound); bg.SetEndCap(LineCapRound); g.DrawArc(&bg, rr, 140, 260);
  if (d.red > 0 && d.red < d.max) { float a0 = ang(d, d.red); Pen rp(C(200, 255, 90, 58), R * 0.11f); g.DrawArc(&rp, rr, a0, 400 - a0); }
  drawText(g, d.rpm ? L"rpm" : L"km/h", PointF(c.X, c.Y + R * 0.36f), R * 0.15f, C(210, 243, 244, 245), FontStyleRegular);
}
static void hudDynamic(Graphics &g, PointF c, float R, const Dial &d, float v, float shown) {
  float r = R * 0.82f; RectF rr(c.X - r, c.Y - r, r * 2, r * 2); float a = ang(d, v);
  if (a > 140.5f) { Pen p(C(245, 243, 244, 245), R * 0.11f); p.SetStartCap(LineCapRound); p.SetEndCap(LineCapRound); g.DrawArc(&p, rr, 140, a - 140); }
  wchar_t t[16]; swprintf(t, 16, L"%d", (int)std::lround(shown));
  drawText(g, t, PointF(c.X, c.Y + R * 0.02f), R * (wcslen(t) > 3 ? 0.40f : 0.50f), C(255, 243, 244, 245), FontStyleBold);
}
static void ledStrip(Graphics &g, PointF c, float R, float rpm, const Dial &dr) {
  float top = dr.red > 0 ? dr.red : dr.max * 0.8f, f = top > 0 ? rpm / top : 0; int n = 9;
  for (int i = 0; i < n; i++) { float x = c.X + (i - (n - 1) / 2.f) * R * 0.17f; bool on = f >= 0.55f + i * 0.05f;
    Color col = i < 4 ? C(255, 43, 211, 107) : i < 7 ? C(255, 242, 194, 48) : C(255, 229, 72, 28);
    if (on) { SolidBrush gl(Color(70, col.GetR(), col.GetG(), col.GetB())); circle(g, gl, PointF(x, c.Y), R * 0.085f); }
    SolidBrush b(on ? col : Color(70, col.GetR(), col.GetG(), col.GetB())); circle(g, b, PointF(x, c.Y), R * 0.05f); }
}
static void hazardBar(Graphics &g, RectF r) {
  GraphicsPath p; rrect(p, r, r.Height * 0.2f); SolidBrush bk(C(255, 22, 23, 24)); g.FillPath(&bk, &p);
  Region old; g.GetClip(&old); g.SetClip(&p, CombineModeIntersect);
  SolidBrush y(C(255, 242, 194, 48)); float w = r.Height * 0.9f;
  for (float x = r.X - r.Height; x < r.X + r.Width + r.Height; x += w * 2) { PointF q[4] = {{x, r.Y + r.Height}, {x + w, r.Y + r.Height}, {x + w + r.Height, r.Y}, {x + r.Height, r.Y}}; g.FillPolygon(&y, q, 4); }
  g.SetClip(&old); Pen o(C(255, 10, 10, 10), std::max(1.f, r.Height * 0.08f)); g.DrawPath(&o, &p);
}

// ------------------------------------------------------------------ ventana y estado
struct View {
  int W = 0, H = 0; float R = 0; PointF c1, c2; RectF plate, lcd, bar; PointF led; bool isPlate = true; float dpi = 1;
  Dial ds, dr; int keyStyle = -1, keySize = -1; float keyV = -1, keyRpm = -1; bool keyEdit = false; int keyLang = -1;
  std::vector<uint32_t> base, glass; HDC mem = nullptr; HBITMAP dib = nullptr; uint32_t *bits = nullptr; HGDIOBJ oldBmp = nullptr;
} V;

static bool g_visible = false, g_userHidden = false, g_edit = false, g_keyDown = false;
static float g_dispSpeed = 0, g_dispRpm = 0; static ULONGLONG g_lastFrame = 0, g_lastStatus = 0; static std::string g_lastStatusStr;
static Tele g_tele; static int g_lastAngS = -99999, g_lastAngR = -99999; static std::wstring g_lastDig;

static float monitorScale(int x, int y) {
  HMONITOR m = MonitorFromPoint(POINT{x, y}, MONITOR_DEFAULTTOPRIMARY);
  typedef HRESULT(WINAPI * GDFM)(HMONITOR, int, UINT *, UINT *);
  static GDFM fn = (GDFM)GetProcAddress(LoadLibraryW(L"shcore.dll"), "GetDpiForMonitor");
  UINT dx = 96, dy = 96; if (fn) fn(m, 0, &dx, &dy); return dx / 96.f;
}

static void freeDib() { if (V.mem) { SelectObject(V.mem, V.oldBmp); DeleteObject(V.dib); DeleteDC(V.mem); V.mem = nullptr; V.dib = nullptr; V.bits = nullptr; } }

static void clampRect(int &x, int &y, int w, int h);
static void layout() {
  RECT wr; GetWindowRect(g_hwnd, &wr);
  int px = cfg.x == INT_MIN ? 40 : cfg.x, py = cfg.y == INT_MIN ? 300 : cfg.y;
  V.dpi = monitorScale(px + 50, py + 50);
  float D = 190.f * V.dpi * cfg.size / 100.f; float R = D / 2; V.R = R; V.isPlate = cfg.style == 0;
  if (V.isPlate) {
    float m = R * 0.34f, gap = R * 0.34f, top = R * 0.30f, tagH = R * 0.30f;
    float pw = m * 2 + R * 4 + gap, ph = top + R * 2 + R * 0.14f + tagH + R * 0.22f; float pad = R * 0.12f;
    V.W = (int)std::ceil(pw + pad * 2); V.H = (int)std::ceil(ph + pad * 2 + R * 0.06f);
    V.plate = RectF(pad, pad, pw, ph); V.c1 = PointF(pad + m + R, pad + top + R); V.c2 = PointF(pad + m + R * 3 + gap, pad + top + R);
  } else if (cfg.style == 6) {
    float pad = R * 0.16f, w = R * 4.3f, h = R * 1.85f; V.W = (int)std::ceil(pad * 2 + w); V.H = (int)std::ceil(pad * 2 + h + R * 0.08f);
    V.lcd = RectF(pad, pad, w, h);
  } else {
    float pad = R * 0.14f, gap = R * 0.22f, top = (cfg.style >= 2 && cfg.style <= 5 && THEMES[cfg.style].leds) ? R * 0.3f : 0.f;
    float bot = (cfg.style >= 2 && cfg.style <= 5 && THEMES[cfg.style].hazard) ? R * 0.26f : 0.f;
    V.W = (int)std::ceil(pad * 2 + R * 4 + gap); V.H = (int)std::ceil(pad * 2 + R * 2 + R * 0.08f + top + bot);
    V.c1 = PointF(pad + R, pad + top + R); V.c2 = PointF(pad + R * 3 + gap, pad + top + R);
    V.led = PointF(V.W / 2.f, pad + top * 0.5f);
    V.bar = RectF(V.W / 2.f - R * 0.9f, pad + top + R * 2 + R * 0.08f, R * 1.8f, R * 0.17f);
  }
  if (cfg.x == INT_MIN) { RECT wa; SystemParametersInfoW(SPI_GETWORKAREA, 0, &wa, 0); cfg.x = wa.left + (int)(24 * V.dpi); cfg.y = wa.bottom - V.H - (int)(110 * V.dpi); }
  clampRect(cfg.x, cfg.y, V.W, V.H);
  freeDib();
  BITMAPINFO bi = {}; bi.bmiHeader.biSize = sizeof(bi.bmiHeader); bi.bmiHeader.biWidth = V.W; bi.bmiHeader.biHeight = -V.H; bi.bmiHeader.biPlanes = 1; bi.bmiHeader.biBitCount = 32;
  HDC sdc = GetDC(nullptr); V.mem = CreateCompatibleDC(sdc); V.dib = CreateDIBSection(sdc, &bi, DIB_RGB_COLORS, (void **)&V.bits, nullptr, 0); ReleaseDC(nullptr, sdc);
  V.oldBmp = SelectObject(V.mem, V.dib);
}

static void buildStatic() {
  V.base.assign((size_t)V.W * V.H, 0); V.glass.assign((size_t)V.W * V.H, 0);
  { Bitmap bmp(V.W, V.H, V.W * 4, PixelFormat32bppPARGB, (BYTE *)V.base.data()); Graphics g(&bmp); g.SetSmoothingMode(SmoothingModeAntiAlias); g.SetTextRenderingHint(TextRenderingHintAntiAliasGridFit); g.SetPixelOffsetMode(PixelOffsetModeHighQuality);
    if (cfg.style == 6) lcdStatic(g, V.lcd, V.R);
    else if (cfg.style == 7) { hudStatic(g, V.c1, V.R, V.ds); hudStatic(g, V.c2, V.R, V.dr); }
    else {
      if (V.isPlate) plateStatic(g, V.plate, V.R);
      if (cfg.style >= 2 && THEMES[cfg.style].hazard) hazardBar(g, V.bar);
      dialStatic(g, V.c1, V.R, V.ds, V.isPlate); dialStatic(g, V.c2, V.R, V.dr, V.isPlate);
      if (V.isPlate) { float ty = V.c1.Y + V.R + V.R * 0.14f + V.R * 0.15f; tag(g, PointF(V.c1.X, ty), V.R, L"SPEED"); tag(g, PointF(V.c2.X, ty), V.R, L"ENGINE RPM"); }
    } }
  if (cfg.style <= 5) { Bitmap bmp(V.W, V.H, V.W * 4, PixelFormat32bppPARGB, (BYTE *)V.glass.data()); Graphics g(&bmp); g.SetSmoothingMode(SmoothingModeAntiAlias);
    dialGlass(g, V.c1, V.R); dialGlass(g, V.c2, V.R); }
}

static void blit(BYTE alpha) {
  POINT dst{cfg.x, cfg.y}; SIZE sz{V.W, V.H}; POINT src{0, 0}; BLENDFUNCTION bf{AC_SRC_OVER, 0, alpha, AC_SRC_ALPHA};
  UpdateLayeredWindow(g_hwnd, nullptr, &dst, &sz, V.mem, &src, 0, &bf, ULW_ALPHA);
}

static void renderFrame(bool force) {
  Dial ds = speedDial(g_tele.vmax), dr = rpmDial(g_tele.maxRpm);
  bool rebuild = force || !V.bits || V.keyStyle != cfg.style || V.keySize != cfg.size || V.keyV != ds.max || V.keyRpm != dr.red || V.keyLang != cfg.lang;
  if (rebuild) { V.ds = ds; V.dr = dr; V.keyStyle = cfg.style; V.keySize = cfg.size; V.keyV = ds.max; V.keyRpm = dr.red; V.keyLang = cfg.lang; layout(); buildStatic(); g_lastAngS = -99999; }
  float as = ang(V.ds, std::fabs(g_dispSpeed)), ar = ang(V.dr, g_dispRpm);
  wchar_t dig[64]; swprintf(dig, 64, L"%d|%d", (int)std::lround(std::fabs(g_tele.speed)), (int)(std::lround(g_tele.rpm / 10) * 10));
  int ias = (int)std::lround(as * 20), iar = (int)std::lround(ar * 20);
  if (!rebuild && ias == g_lastAngS && iar == g_lastAngR && g_lastDig == dig && V.keyEdit == g_edit) return;
  g_lastAngS = ias; g_lastAngR = iar; g_lastDig = dig; V.keyEdit = g_edit;
  memcpy(V.bits, V.base.data(), V.base.size() * 4);
  { Bitmap bmp(V.W, V.H, V.W * 4, PixelFormat32bppPARGB, (BYTE *)V.bits); Graphics g(&bmp); g.SetSmoothingMode(SmoothingModeAntiAlias); g.SetTextRenderingHint(TextRenderingHintAntiAliasGridFit); g.SetPixelOffsetMode(PixelOffsetModeHighQuality);
    wchar_t a[16], b[16]; swprintf(a, 16, L"%d", (int)std::lround(std::fabs(g_tele.speed))); swprintf(b, 16, L"%d", (int)(std::lround(g_tele.rpm / 10) * 10));
    if (cfg.style == 6) lcdDynamic(g, V.lcd, V.R, g_tele.speed, g_tele.rpm, V.dr);
    else if (cfg.style == 7) { hudDynamic(g, V.c1, V.R, V.ds, std::fabs(g_dispSpeed), std::fabs(g_tele.speed)); hudDynamic(g, V.c2, V.R, V.dr, g_dispRpm, std::lround(g_tele.rpm / 10) * 10.f); }
    else {
      digital(g, V.c1, V.R, a); digital(g, V.c2, V.R, b);
      needle(g, V.c1, V.R, as); needle(g, V.c2, V.R, ar);
      Bitmap gl(V.W, V.H, V.W * 4, PixelFormat32bppPARGB, (BYTE *)V.glass.data()); g.DrawImage(&gl, 0, 0, V.W, V.H);
      if (cfg.style >= 2 && THEMES[cfg.style].leds) ledStrip(g, V.led, V.R, g_dispRpm, V.dr);
    }
    if (g_edit) {
      Pen dp(C(255, 242, 194, 48), std::max(2.f, V.R * 0.02f)); dp.SetDashStyle(DashStyleDash); g.DrawRectangle(&dp, RectF(2, 2, V.W - 4.f, V.H - 4.f));
      std::wstring h = std::wstring(T(L"← → estilo: ", L"← → style: ")) + (cfg.lang ? STYLE_EN[cfg.style] : STYLE_ES[cfg.style]) + T(L" · Arrastra para mover · Rueda: tamaño · Intro o Esc: terminar", L" · Drag to move · Wheel: size · Enter or Esc: done");
      Font f(g_ff, V.R * 0.085f, FontStyleBold, UnitPixel); StringFormat sf; sf.SetAlignment(StringAlignmentCenter); sf.SetLineAlignment(StringAlignmentCenter);
      RectF box; g.MeasureString(h.c_str(), -1, &f, PointF(0, 0), &sf, &box); float bw = std::min(box.Width + V.R * 0.2f, V.W - 8.f), bh = box.Height + V.R * 0.06f;
      RectF br((V.W - bw) / 2, V.R * 0.02f + 4, bw, bh); GraphicsPath p; rrect(p, br, bh / 2); SolidBrush bb(C(230, 20, 21, 23)); g.FillPath(&bb, &p);
      SolidBrush tb(C(255, 242, 194, 48)); g.DrawString(h.c_str(), -1, &f, br, &sf, &tb);
    } }
  blit((BYTE)(255 * std::max(40, std::min(100, g_edit ? 100 : cfg.opacity)) / 100));
}

static HWND g_gameWnd = nullptr, g_prevFg = nullptr; static bool g_moveDown = false;
static BOOL CALLBACK findGameWnd(HWND h, LPARAM l) {
  DWORD pid = 0; GetWindowThreadProcessId(h, &pid);
  if (pid == G.pid && IsWindowVisible(h) && !GetWindow(h, GW_OWNER)) { RECT r; GetClientRect(h, &r); if (r.right - r.left > 320) { *(HWND *)l = h; return FALSE; } }
  return TRUE;
}
static bool gameRect(RECT &out) {
  if (!G.pid) return false;
  if (!g_gameWnd || !IsWindow(g_gameWnd)) { g_gameWnd = nullptr; EnumWindows(findGameWnd, (LPARAM)&g_gameWnd); }
  if (!g_gameWnd || IsIconic(g_gameWnd)) return false;
  RECT c; GetClientRect(g_gameWnd, &c); POINT a{0, 0}, b{c.right, c.bottom}; ClientToScreen(g_gameWnd, &a); ClientToScreen(g_gameWnd, &b);
  out = RECT{a.x, a.y, b.x, b.y}; return b.x - a.x > 100;
}
// Mantiene los relojes dentro de la ventana del juego (o del monitor si el juego no está abierto).
static void clampRect(int &x, int &y, int w, int h) {
  RECT r; if (!gameRect(r)) { MONITORINFO mi{sizeof mi}; GetMonitorInfoW(MonitorFromPoint(POINT{x + w / 2, y + h / 2}, MONITOR_DEFAULTTONEAREST), &mi); r = mi.rcMonitor; }
  if (w > r.right - r.left) x = r.left; else x = std::max<int>(r.left, std::min<int>(x, r.right - w));
  if (h > r.bottom - r.top) y = r.top; else y = std::max<int>(r.top, std::min<int>(y, r.bottom - h));
}
static void forceForeground(HWND h) {
  HWND fg = GetForegroundWindow(); DWORD ft = fg ? GetWindowThreadProcessId(fg, nullptr) : 0, me = GetCurrentThreadId();
  INPUT in[2] = {}; in[0].type = in[1].type = INPUT_KEYBOARD; in[0].ki.wVk = in[1].ki.wVk = VK_MENU; in[1].ki.dwFlags = KEYEVENTF_KEYUP; SendInput(2, in, sizeof(INPUT));
  if (ft && ft != me) AttachThreadInput(me, ft, TRUE);
  BringWindowToTop(h); SetForegroundWindow(h); SetFocus(h);
  if (ft && ft != me) AttachThreadInput(me, ft, FALSE);
}
static void setEdit(bool on) {
  if (g_edit == on) return; g_edit = on;
  LONG_PTR ex = GetWindowLongPtrW(g_hwnd, GWL_EXSTYLE);
  if (on) ex &= ~(WS_EX_TRANSPARENT | WS_EX_NOACTIVATE); else ex |= (WS_EX_TRANSPARENT | WS_EX_NOACTIVATE);
  SetWindowLongPtrW(g_hwnd, GWL_EXSTYLE, ex);
  if (on) {
    g_prevFg = GetForegroundWindow(); ClipCursor(nullptr);
    renderFrame(true); ShowWindow(g_hwnd, SW_SHOW); forceForeground(g_hwnd); g_visible = true;
    POINT cp; GetCursorPos(&cp); if (cp.x < cfg.x || cp.y < cfg.y || cp.x > cfg.x + V.W || cp.y > cfg.y + V.H) SetCursorPos(cfg.x + V.W / 2, cfg.y + V.H / 2);
    while (ShowCursor(TRUE) < 0) {}
  } else {
    char b[96]; snprintf(b, sizeof b, "{\"event\":\"pos\",\"x\":%d,\"y\":%d,\"size\":%d}", cfg.x, cfg.y, cfg.size); emitRaw(b);
    ShowCursor(FALSE);
    HWND back = (g_prevFg && IsWindow(g_prevFg) && g_prevFg != g_hwnd) ? g_prevFg : g_gameWnd; g_prevFg = nullptr;
    if (back && IsWindow(back)) SetForegroundWindow(back);
  }
}

static bool gameForeground() {
  HWND f = GetForegroundWindow(); if (!f) return false; DWORD pid = 0; GetWindowThreadProcessId(f, &pid);
  return pid && pid == G.pid;
}

static std::string jsonEsc(const std::string &s) { std::string o; for (char c : s) { if (c == '"' || c == '\\') o += '\\'; o += c; } return o; }

static void status(bool force) {
  ULONGLONG now = GetTickCount64();
  char b[512];
  snprintf(b, sizeof b, "{\"game\":%d,\"hook\":%d,\"truck\":%d,\"driving\":%d,\"speed\":%.1f,\"rpm\":%.0f,\"vmax\":%.1f,\"rpmMax\":%.0f,\"visible\":%d,\"hidden\":%d,\"edit\":%d,\"menu\":%d,\"x\":%d,\"y\":%d,\"size\":%d,\"err\":\"%s\"}",
           G.h ? 1 : 0, G.hooked ? 1 : 0, G.truck ? 1 : 0, (g_tele.ok && now - G.lastCall < 1500) ? 1 : 0, g_tele.speed, g_tele.rpm, g_tele.vmax, g_tele.maxRpm, g_visible ? 1 : 0, g_userHidden ? 1 : 0, g_edit ? 1 : 0, g_menu ? 1 : 0, cfg.x, cfg.y, cfg.size, jsonEsc(G.err).c_str());
  std::string s = b;
  if (force || s != g_lastStatusStr || now - g_lastStatus > 2000) { g_lastStatusStr = s; g_lastStatus = now; emitRaw(s); }
}

static void tick() {
  ULONGLONG now = GetTickCount64(); float dt = std::min(0.1f, (now - g_lastFrame) / 1000.f); g_lastFrame = now;
  bool want = false;
  if (cfg.enabled) {
    if (attach() && G.site && !G.hooked) installHook();
    if (!G.h) { g_menu = false; g_gameWnd = nullptr; }
    if (G.h && G.hooked) { updateTruck(now); Tele t = readTele(now); if (t.ok) g_tele = t; else if (now - G.lastCall > 1500) g_tele.ok = false; }
    bool fg = gameForeground();
    bool tab = (GetAsyncKeyState(VK_TAB) & 0x8000) != 0, esc = (GetAsyncKeyState(VK_ESCAPE) & 0x8000) != 0;
    if (fg && !g_edit && ((tab && !g_tabDown) || (esc && !g_escDown))) { hideByKey(now); g_tele.ok = false; status(true); }
    g_tabDown = tab; g_escDown = esc;
    if (g_menu && G.hooked && wakeFromMenu(g_tele, G.truck, now)) { g_menu = false; status(true); }
    bool driving = G.hooked && g_tele.ok && G.truck && (now - G.lastCall) < 1500;
    bool k = (GetAsyncKeyState(cfg.key) & 0x8000) != 0;
    if (driving && fg && k && !g_keyDown) {
      if (GetAsyncKeyState(VK_CONTROL) & 0x8000) setEdit(true);
      else if (g_menu && !g_userHidden) { g_menu = false; status(true); } // ocultos por TAB/ESC: F10 los vuelve a mostrar
      else { g_userHidden = !g_userHidden; status(true); }
    }
    g_keyDown = k;
    bool mk = cfg.movekey && (GetAsyncKeyState(cfg.movekey) & 0x8000) != 0;
    if (mk && !g_moveDown) { if (g_edit) setEdit(false); else if (fg) setEdit(true); }
    g_moveDown = mk;
    want = g_edit || (driving && !g_userHidden && !g_menu && fg);
  } else {
    if (G.hooked) removeHook();
  }
  if (g_edit) { if (!g_tele.ok) { g_tele.speed = 24; g_tele.rpm = 1150; } want = true; }
  float k = 1.f - std::exp(-dt * 10.f);
  g_dispSpeed += (std::fabs(g_tele.speed) - g_dispSpeed) * k; g_dispRpm += (g_tele.rpm - g_dispRpm) * k;
  if (want) {
    renderFrame(false);
    if (!g_visible) { ShowWindow(g_hwnd, SW_SHOWNOACTIVATE); g_visible = true; status(true); }
    static ULONGLONG top = 0; if (now - top > 1500) { top = now; SetWindowPos(g_hwnd, HWND_TOPMOST, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE); }
  } else if (g_visible) { ShowWindow(g_hwnd, SW_HIDE); g_visible = false; status(true); }
  status(false);
  KillTimer(g_hwnd, 1); SetTimer(g_hwnd, 1, want ? 16 : (G.hooked ? 100 : 500), nullptr);
}

// ------------------------------------------------------------------ órdenes de Roadforge
static int keyFromName(const std::string &s) {
  if (s.size() >= 2 && (s[0] == 'F' || s[0] == 'f')) { int n = atoi(s.c_str() + 1); if (n >= 1 && n <= 12) return VK_F1 + n - 1; }
  if (s == "Insert") return VK_INSERT; if (s == "Home") return VK_HOME; if (s == "End") return VK_END; if (s == "PageUp") return VK_PRIOR; if (s == "PageDown") return VK_NEXT;
  if (s == "Pause") return VK_PAUSE; if (s == "ScrollLock") return VK_SCROLL; if (s == "Num0") return VK_NUMPAD0;
  return VK_F10;
}

static std::string base64(const std::vector<uint8_t> &d) {
  static const char *t = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"; std::string o; size_t i = 0;
  for (; i + 2 < d.size(); i += 3) { uint32_t v = d[i] << 16 | d[i + 1] << 8 | d[i + 2]; o += t[v >> 18]; o += t[(v >> 12) & 63]; o += t[(v >> 6) & 63]; o += t[v & 63]; }
  if (i < d.size()) { uint32_t v = d[i] << 16 | (i + 1 < d.size() ? d[i + 1] << 8 : 0); o += t[v >> 18]; o += t[(v >> 12) & 63]; o += i + 1 < d.size() ? t[(v >> 6) & 63] : '='; o += '='; }
  return o;
}

static bool pngClsid(CLSID *c) {
  UINT n = 0, sz = 0; GetImageEncodersSize(&n, &sz); if (!sz) return false; std::vector<uint8_t> buf(sz); ImageCodecInfo *ici = (ImageCodecInfo *)buf.data(); GetImageEncoders(n, sz, ici);
  for (UINT i = 0; i < n; i++) if (!wcscmp(ici[i].MimeType, L"image/png")) { *c = ici[i].Clsid; return true; }
  return false;
}

// Dibuja una muestra (estilo dado, 24 km/h, 1150 rpm) y la devuelve como PNG en base64 (para la vista previa de Roadforge).
static void preview(int style, int sizePct, const char *file) {
  Cfg keep = cfg; Tele kt = g_tele; float ks = g_dispSpeed, kr = g_dispRpm; bool ke = g_edit;
  cfg.style = (style >= 0 && style < NSTYLES) ? style : 0; cfg.size = sizePct; g_tele.ok = true; g_tele.speed = 24; g_tele.rpm = 1150; g_tele.vmax = kt.vmax > 0 ? kt.vmax : 52.8f; g_tele.maxRpm = kt.maxRpm > 0 ? kt.maxRpm : 1500;
  g_dispSpeed = 24; g_dispRpm = 1150; g_edit = false;
  V.keyStyle = -1; int sx = cfg.x, sy = cfg.y; renderFrame(true);
  { Bitmap out(V.W, V.H, V.W * 4, PixelFormat32bppPARGB, (BYTE *)V.bits); CLSID png;
    if (pngClsid(&png)) {
      if (file) { std::wstring w(file, file + strlen(file)); out.Save(w.c_str(), &png, nullptr); }
      else { IStream *st = nullptr; CreateStreamOnHGlobal(nullptr, TRUE, &st);
        if (st && out.Save(st, &png, nullptr) == Ok) { HGLOBAL hg = nullptr; GetHGlobalFromStream(st, &hg); STATSTG ss; st->Stat(&ss, STATFLAG_NONAME); size_t n = (size_t)ss.cbSize.QuadPart;
          std::vector<uint8_t> d(n); void *p = GlobalLock(hg); memcpy(d.data(), p, n); GlobalUnlock(hg);
          emitRaw(std::string("{\"event\":\"preview\",\"style\":") + std::to_string(style) + ",\"png\":\"" + base64(d) + "\"}"); }
        if (st) st->Release(); } } }
  cfg = keep; cfg.x = sx; cfg.y = sy; g_tele = kt; g_dispSpeed = ks; g_dispRpm = kr; g_edit = ke; V.keyStyle = -1;
  if (g_visible) renderFrame(true);
}

static void handleLine(const std::string &l) {
  if (l == "quit") { removeHook(); PostQuitMessage(0); return; }
  if (l.rfind("edit ", 0) == 0) { setEdit(l[5] == '1'); return; }
  if (l == "toggle") { g_userHidden = !g_userHidden; status(true); return; }
  if (l.rfind("preview", 0) == 0) { int st = 0, sz = 100; sscanf(l.c_str() + 7, "%d %d", &st, &sz); preview(st, sz, nullptr); return; }
  if (l.rfind("cfg ", 0) == 0) {
    size_t i = 4; int oldStyle = cfg.style, oldSize = cfg.size; bool posChanged = false;
    while (i < l.size()) {
      size_t sp = l.find(' ', i); std::string kv = l.substr(i, sp == std::string::npos ? std::string::npos : sp - i); i = sp == std::string::npos ? l.size() : sp + 1;
      size_t eq = kv.find('='); if (eq == std::string::npos) continue; std::string k = kv.substr(0, eq), v = kv.substr(eq + 1);
      if (k == "enabled") cfg.enabled = v == "1"; else if (k == "style") { int st = -1; for (int q = 0; q < NSTYLES; q++) if (v == STYLE_KEY[q]) st = q; if (st < 0 && !v.empty() && isdigit((unsigned char)v[0])) st = atoi(v.c_str()); cfg.style = (st >= 0 && st < NSTYLES) ? st : 0; }
      else if (k == "size") cfg.size = std::max(60, std::min(160, atoi(v.c_str()))); else if (k == "opacity") cfg.opacity = std::max(40, std::min(100, atoi(v.c_str())));
      else if (k == "key") cfg.key = keyFromName(v); else if (k == "movekey") cfg.movekey = keyFromName(v); else if (k == "lang") cfg.lang = v == "en" ? 1 : 0;
      else if (k == "x") { if (v != "auto") { cfg.x = atoi(v.c_str()); posChanged = true; } else { cfg.x = INT_MIN; posChanged = true; } }
      else if (k == "y") { if (v != "auto") { cfg.y = atoi(v.c_str()); posChanged = true; } else { cfg.y = INT_MIN; posChanged = true; } }
      else if (k == "hidden") g_userHidden = v == "1";
    }
    if (posChanged || oldStyle != cfg.style || oldSize != cfg.size) V.keyStyle = -1;
    if (g_visible) renderFrame(true);
    status(true);
  }
}

static LRESULT CALLBACK WndProc(HWND h, UINT m, WPARAM w, LPARAM l) {
  switch (m) {
    case WM_TIMER: if (w == 2) { removeHook(); PostQuitMessage(0); return 0; } tick(); return 0;
    case WM_APP_LINE: { std::string *s = (std::string *)l; handleLine(*s); delete s; return 0; }
    case WM_APP_EOF: removeHook(); PostQuitMessage(0); return 0;
    case WM_NCHITTEST: return g_edit ? HTCAPTION : HTTRANSPARENT;
    case WM_MOVING: { RECT *r = (RECT *)l; int w = r->right - r->left, hh = r->bottom - r->top, x = r->left, y = r->top; clampRect(x, y, w, hh); *r = RECT{x, y, x + w, y + hh}; cfg.x = x; cfg.y = y; return TRUE; }
    case WM_EXITSIZEMOVE: { RECT r; GetWindowRect(h, &r); cfg.x = r.left; cfg.y = r.top; return 0; }
    case WM_NCRBUTTONUP: case WM_RBUTTONUP: setEdit(false); return 0;
    case WM_KEYDOWN: if (g_edit && (w == VK_RETURN || w == VK_ESCAPE)) setEdit(false);
      if (g_edit && (w == VK_LEFT || w == VK_RIGHT)) {
        cfg.style = (cfg.style + (w == VK_RIGHT ? 1 : NSTYLES - 1)) % NSTYLES; V.keyStyle = -1; renderFrame(true);
        RECT r; GetWindowRect(h, &r); (void)r;
        emitRaw(std::string("{\"event\":\"style\",\"style\":\"") + STYLE_KEY[cfg.style] + "\"}");
      }
      if (g_edit && (w == VK_ADD || w == VK_OEM_PLUS || w == VK_SUBTRACT || w == VK_OEM_MINUS)) { cfg.size = std::max(60, std::min(160, cfg.size + ((w == VK_ADD || w == VK_OEM_PLUS) ? 5 : -5))); V.keyStyle = -1; renderFrame(true); }
      return 0;
    case WM_MOUSEWHEEL: if (g_edit) { int d = GET_WHEEL_DELTA_WPARAM(w) > 0 ? 5 : -5; cfg.size = std::max(60, std::min(160, cfg.size + d)); V.keyStyle = -1; renderFrame(true); } return 0;
    case WM_ACTIVATE: if (LOWORD(w) == WA_INACTIVE && g_edit) setEdit(false); return 0;
    case WM_DESTROY: PostQuitMessage(0); return 0;
  }
  return DefWindowProcW(h, m, w, l);
}

static DWORD WINAPI stdinThread(LPVOID) {
  HANDLE in = GetStdHandle(STD_INPUT_HANDLE); char buf[4096]; std::string acc; DWORD n = 0;
  while (in && in != INVALID_HANDLE_VALUE && ReadFile(in, buf, sizeof buf, &n, nullptr) && n) {
    acc.append(buf, n); size_t p;
    while ((p = acc.find('\n')) != std::string::npos) {
      std::string line = acc.substr(0, p); acc.erase(0, p + 1);
      while (!line.empty() && (line.back() == '\r' || line.back() == ' ')) line.pop_back();
      if (line.empty()) continue;
      while (!g_hwnd) Sleep(20);
      PostMessageW(g_hwnd, WM_APP_LINE, 0, (LPARAM)new std::string(line));
    }
  }
  while (!g_hwnd) Sleep(20);
  PostMessageW(g_hwnd, WM_APP_EOF, 0, 0);
  return 0;
}

static BOOL WINAPI ctrlHandler(DWORD) { removeHook(); return FALSE; }

int WINAPI wWinMain(HINSTANCE hi, HINSTANCE, PWSTR, int) {
  HANDLE mtx = CreateMutexW(nullptr, TRUE, L"Local\\RoadforgeGauges1");
  if (GetLastError() == ERROR_ALREADY_EXISTS) { emitRaw("{\"err\":\"already\"}"); return 1; }
  typedef BOOL(WINAPI * SDAC)(HANDLE); SDAC sdac = (SDAC)GetProcAddress(GetModuleHandleW(L"user32.dll"), "SetProcessDpiAwarenessContext");
  if (sdac) sdac((HANDLE)-4);
  GdiplusStartupInput gsi; GdiplusStartup(&g_gdiToken, &gsi, nullptr);
  g_ff = new FontFamily(L"Bahnschrift"); if (g_ff->GetLastStatus() != Ok) { delete g_ff; g_ff = new FontFamily(L"Segoe UI"); }
  g_ffTag = new FontFamily(L"Bahnschrift SemiBold Condensed"); if (g_ffTag->GetLastStatus() != Ok) { delete g_ffTag; g_ffTag = new FontFamily(L"Arial Narrow"); if (g_ffTag->GetLastStatus() != Ok) { delete g_ffTag; g_ffTag = new FontFamily(L"Segoe UI"); } }
  g_ffSerif = new FontFamily(L"Georgia"); if (g_ffSerif->GetLastStatus() != Ok) { delete g_ffSerif; g_ffSerif = new FontFamily(L"Times New Roman"); }
  g_ffStencil = new FontFamily(L"Stencil"); if (g_ffStencil->GetLastStatus() != Ok) { delete g_ffStencil; g_ffStencil = new FontFamily(L"Impact"); if (g_ffStencil->GetLastStatus() != Ok) { delete g_ffStencil; g_ffStencil = new FontFamily(L"Segoe UI"); } }
  int argc = 0; LPWSTR *argv = CommandLineToArgvW(GetCommandLineW(), &argc);
  WNDCLASSW wc = {}; wc.lpfnWndProc = WndProc; wc.hInstance = hi; wc.lpszClassName = L"RoadforgeGauges"; wc.hCursor = LoadCursor(nullptr, IDC_SIZEALL); RegisterClassW(&wc);
  g_hwnd = CreateWindowExW(WS_EX_LAYERED | WS_EX_TOPMOST | WS_EX_TOOLWINDOW | WS_EX_NOACTIVATE | WS_EX_TRANSPARENT, wc.lpszClassName, L"Roadforge · relojes", WS_POPUP, 0, 0, 10, 10, nullptr, nullptr, hi, nullptr);
  if (argc >= 3 && !wcscmp(argv[1], L"--preview")) { // herramienta: rf-gauges.exe --preview salida.png [estilo] [tamaño]
    int st = argc >= 4 ? _wtoi(argv[3]) : 0, sz = argc >= 5 ? _wtoi(argv[4]) : 100; char f[MAX_PATH]; WideCharToMultiByte(CP_ACP, 0, argv[2], -1, f, MAX_PATH, nullptr, nullptr);
    cfg.x = 0; cfg.y = 0; preview(st, sz, f); return 0;
  }
  SetConsoleCtrlHandler(ctrlHandler, TRUE);
  if (argc >= 2 && !wcscmp(argv[1], L"--test")) { // prueba sin Roadforge: activo N segundos y se cierra solo
    int secs = argc >= 3 ? _wtoi(argv[2]) : 60; cfg.enabled = true; SetTimer(g_hwnd, 2, std::max(5, secs) * 1000, nullptr);
  } else CreateThread(nullptr, 0, stdinThread, nullptr, 0, nullptr);
  SetTimer(g_hwnd, 1, 200, nullptr);
  emitRaw("{\"event\":\"ready\",\"version\":\"1.0\"}");
  MSG msg; while (GetMessageW(&msg, nullptr, 0, 0) > 0) { TranslateMessage(&msg); DispatchMessageW(&msg); }
  removeHook(); if (G.h) CloseHandle(G.h);
  GdiplusShutdown(g_gdiToken); ReleaseMutex(mtx);
  return 0;
}
