'use strict';
// Roadforge 7.5.0 · velocímetro y cuentarrevoluciones sobre el juego.
// Arranca resources/velocimetro/rf-gauges.exe (lee del juego la velocidad y las revoluciones del vehículo
// que conduces y dibuja los relojes encima) y guarda los ajustes en velocimetro.json.
const { app, ipcMain } = require('electron');
const cp = require('child_process');
const fs = require('fs');
const path = require('path');

let proc = null, buf = '', state = {}, cfg = null, main = null, lastLang = '', previews = {}, waiters = [], quitting = false, attached = false;
const STYLES = ['plate', 'loose', 'classic', 'industrial', 'military', 'carbon', 'digital', 'hud'];
const KEYS = ['F6', 'F7', 'F8', 'F10', 'F11', 'F12', 'Insert', 'Home', 'End', 'PageUp', 'PageDown', 'Pause', 'ScrollLock'];
const cfgFile = () => path.join(app.getPath('userData'), 'velocimetro.json');
function load() {
  if (cfg) return cfg;
  let c = {};
  try { c = JSON.parse(fs.readFileSync(cfgFile(), 'utf8')); } catch {}
  cfg = { enabled: false, style: 'plate', size: 100, opacity: 100, key: 'F10', movekey: 'F11', x: null, y: null, ...c };
  if (!KEYS.includes(cfg.movekey) || cfg.movekey === cfg.key) cfg.movekey = cfg.key === 'F11' ? 'F12' : 'F11';
  return cfg;
}
function save() { try { fs.writeFileSync(cfgFile(), JSON.stringify(cfg, null, 2)); } catch {} }
const lang = () => ((main || globalThis.__rfMain)?.settings?.locale === 'es' ? 'es' : 'en');
function send(s) { try { proc && proc.stdin.write(s + '\n'); } catch {} }
function cfgLine() {
  const c = load(); lastLang = lang();
  return `cfg enabled=${c.enabled ? 1 : 0} style=${STYLES.includes(c.style) ? c.style : 'plate'} size=${c.size} opacity=${c.opacity} key=${c.key} movekey=${c.movekey} lang=${lastLang} x=${c.x == null ? 'auto' : c.x} y=${c.y == null ? 'auto' : c.y}`;
}
function onLine(l) {
  let o; try { o = JSON.parse(l); } catch { return; }
  if (o.event === 'pos') {
    const c = load();
    if (Number.isFinite(o.x) && Number.isFinite(o.y)) { c.x = o.x; c.y = o.y; }
    if (Number.isFinite(o.size)) c.size = o.size;
    save(); state = { ...state, edit: 0 }; return;
  }
  if (o.event === 'style') { // cambiado en el juego con las flechas (modo mover)
    const c = load(); if (STYLES.includes(o.style)) { c.style = o.style; save(); }
    return;
  }
  if (o.event === 'preview') {
    previews[o.style] = 'data:image/png;base64,' + o.png;
    waiters = waiters.filter(w => { if (w.style === o.style) { w.res(previews[o.style]); return false; } return true; });
    return;
  }
  if (o.event) return;
  state = o;
}
function start() {
  if (proc || quitting) return !!proc;
  if (process.platform !== 'win32') { state = { err: 'Windows' }; return false; }
  const f = path.join(process.resourcesPath, 'velocimetro', 'rf-gauges.exe');
  if (!fs.existsSync(f)) { state = { err: 'missing' }; return false; }
  try { proc = cp.spawn(f, [], { windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'] }); } catch (e) { state = { err: String(e?.message || e) }; proc = null; return false; }
  buf = '';
  proc.stdout.setEncoding('utf8');
  proc.stdout.on('data', d => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i).trim(); buf = buf.slice(i + 1); if (l) onLine(l); } });
  proc.on('exit', () => { proc = null; state = { ...state, game: 0, hook: 0, visible: 0, edit: 0 }; waiters.forEach(w => w.res(null)); waiters = []; });
  proc.on('error', e => { state = { err: String(e?.message || e) }; proc = null; });
  proc.stdin.on('error', () => {});
  send(cfgLine());
  return true;
}
function stop() { if (proc) { send('quit'); try { proc.stdin.end(); } catch {} } }
function sync() { if (proc && lastLang !== lang()) send(cfgLine()); }

function get() {
  sync();
  const c = load();
  return { cfg: { ...c }, styles: STYLES, keys: KEYS, helper: !!proc, state: { ...state }, windows: process.platform === 'win32' };
}
function set(patch) {
  const c = load();
  if (patch && typeof patch === 'object') {
    if (typeof patch.enabled === 'boolean') c.enabled = patch.enabled;
    if (STYLES.includes(patch.style)) c.style = patch.style;
    if (Number.isFinite(patch.size)) c.size = Math.round(Math.min(160, Math.max(60, patch.size)));
    if (Number.isFinite(patch.opacity)) c.opacity = Math.round(Math.min(100, Math.max(40, patch.opacity)));
    if (KEYS.includes(patch.key)) { if (patch.key === c.movekey) c.movekey = c.key; c.key = patch.key; }
    if (KEYS.includes(patch.movekey)) { if (patch.movekey === c.key) c.key = c.movekey; c.movekey = patch.movekey; }
    if (patch.resetPos) { c.x = null; c.y = null; }
  }
  save();
  if (c.enabled) start();
  send(cfgLine());
  return get();
}

function attach(win, opts = {}) {
  if (attached) return; attached = true;
  main = opts.main || globalThis.__rfMain || null;
  if (load().enabled) start();
  app.on('will-quit', () => { quitting = true; stop(); });
}

ipcMain.handle('rf:gauges-get', () => get());
ipcMain.handle('rf:gauges-set', (event, patch) => set(patch));
ipcMain.handle('rf:gauges-place', (event, on) => {
  if (!start()) return get();
  send(cfgLine()); send(on === false ? 'edit 0' : 'edit 1');
  state = { ...state, edit: on === false ? 0 : 1 };
  return get();
});
ipcMain.handle('rf:gauges-preview', async (event, style) => {
  const s = Math.max(0, STYLES.indexOf(style));
  if (previews[s]) return previews[s];
  if (!start()) return null;
  return new Promise(res => {
    const w = { style: s, res }; waiters.push(w);
    send(`preview ${s} 100`);
    setTimeout(() => { if (waiters.includes(w)) { waiters = waiters.filter(x => x !== w); res(null); } }, 5000);
  });
});

module.exports = { attach, get, set };
