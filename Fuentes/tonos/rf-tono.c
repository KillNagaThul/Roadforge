/* rf-tono.exe - aviso de dos tonos de la arena infinita (Roadforge 7.6.0).
   Uso: rf-tono.exe on   -> dos notas que suben  (activada)
        rf-tono.exe off  -> dos notas que bajan  (desactivada)
   Genera el sonido en memoria y lo reproduce con PlaySound; no usa archivos.
   Compilar: x86_64-w64-mingw32-gcc -O2 -s -mwindows rf-tono.c -o rf-tono.exe -lwinmm */
#include <windows.h>
#include <mmsystem.h>
#include <math.h>
#include <string.h>

#define RATE 44100
#define NOTE_MS 110
#define GAP_MS 25

static void note(short *dst, int n, double hz, double vol) {
    int fade = RATE / 200; /* 5 ms de entrada y salida, sin chasquidos */
    for (int i = 0; i < n; i++) {
        double env = 1.0;
        if (i < fade) env = (double)i / fade;
        else if (i > n - fade * 4) env = (double)(n - i) / (fade * 4);
        double t = (double)i / RATE;
        double v = sin(2 * M_PI * hz * t) * 0.85 + sin(4 * M_PI * hz * t) * 0.15;
        dst[i] = (short)(v * env * vol * 32767);
    }
}

int WINAPI WinMain(HINSTANCE h, HINSTANCE p, LPSTR cmd, int show) {
    int on = !(cmd && strstr(cmd, "off"));
    double a = on ? 659.25 : 880.0, b = on ? 880.0 : 659.25; /* Mi5 y La5 */
    int nn = RATE * NOTE_MS / 1000, ng = RATE * GAP_MS / 1000, total = nn * 2 + ng;
    int bytes = total * 2;
    static unsigned char buf[44 + 44100 * 2];
    memset(buf, 0, sizeof buf);
    unsigned char *w = buf;
    memcpy(w, "RIFF", 4); *(DWORD *)(w + 4) = 36 + bytes; memcpy(w + 8, "WAVEfmt ", 8);
    *(DWORD *)(w + 16) = 16; *(WORD *)(w + 20) = 1; *(WORD *)(w + 22) = 1;
    *(DWORD *)(w + 24) = RATE; *(DWORD *)(w + 28) = RATE * 2; *(WORD *)(w + 32) = 2; *(WORD *)(w + 34) = 16;
    memcpy(w + 36, "data", 4); *(DWORD *)(w + 40) = bytes;
    short *s = (short *)(w + 44);
    note(s, nn, a, 0.35);
    note(s + nn + ng, nn, b, 0.35);
    PlaySoundA((LPCSTR)buf, NULL, SND_MEMORY | SND_SYNC | SND_NODEFAULT);
    return 0;
}
