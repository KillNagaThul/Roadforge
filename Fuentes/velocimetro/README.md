# rf-gauges.exe · velocímetro y revoluciones (Roadforge 7.5.0)

Programa auxiliar que Roadforge arranca desde `resources/velocimetro/rf-gauges.exe` (módulo `rf-gauges.cjs`).
Dibuja dos relojes (velocidad y revoluciones) en una ventana transparente encima de ROADCRAFT.

## Datos del juego (ROADCRAFT de diciembre de 2026, `Roadcraft - Retail.exe` de 91 131 432 bytes)
Sacados de las fuentes del juego (`default_non_retail_resources.pak`, `prop_cockpit_dashboard.ssc`, `truck_ssl_engine.ssc`)
y del ejecutable. Comprobados en directo con el Vostok TK53 Krot:

| Dato | Dónde | Notas |
|---|---|---|
| Revoluciones | `float [truck + 0x98]` | Lo que devuelve `PropTruck.GetCurrentEngineRpm` (RVA 0xA75490). 800 al ralentí, tope 1500 |
| Velocidad (m/s) | `vel · fwd` | `vel = float3 [[truck+0xC0] + 0x230]`; `fwd = float3 [[[truck+0xC8]+0xD8] + 0x390]` (fila 3 de la matriz). Igual que `GetForwardLinearVelocity` (RVA 0xA75100). ×3,6 = km/h |
| Revoluciones máximas | `float [[[truck+0x78]+0x18] + 0x44]` | `rpmOnNeutralMax` (ralentí en +0x40). El salpicadero usa este valor como fondo de escala |
| Velocidad máxima | gears = `[[[truck+0x80]+0x18]+0x28]`; n = `int [gears+0x28]`; datos = `[gears+0x20]`; `float [datos + 0x20 + (n−1)·0x20 + 0x1C]` | `targetSpeedRangeKmh.y` de la última marcha (52,8 en el Krot) |

`truck` es el objeto nativo PropTruck. Offsets de variables nativas registradas: engine +0x78, gearbox +0x80, physSystem +0x30.

## Cómo encuentra tu vehículo
Sustituye los 5 primeros bytes de `GetCurrentEngineRpm` (`F3 0F 10 81 98 00 00 00 C3`) por un salto a una pequeña rutina
que apunta el vehículo que llama (anillo de 64 entradas) y ejecuta la instrucción original. El juego llama a esa función
en cada fotograma para el vehículo que conduces (los demás, con menos frecuencia), así que se elige el más frecuente.
- Firma para localizarla si cambia de sitio: `?? x8 C3 CC CC CC CC CC CC CC 48 8B 89 00 01 00 00 48 8B 01 48 FF 60 08` (única).
- La rutina guarda la firma `RFGAUGE1` y los bytes originales (+0x30/+0x38): si el ayudante se cierra mal, la siguiente vez la reutiliza.
- Al salir (o al desactivar) vuelve a poner los bytes originales.
- Con el motor apagado el juego no llama a esa función: los relojes se ocultan.

## Órdenes (stdin) y estado (stdout, JSON por línea)
- `cfg enabled=1 style=plate|loose size=60..160 opacity=40..100 key=F10 lang=es|en x=N|auto y=N|auto`
- `edit 1` / `edit 0` (colocar con el ratón), `toggle`, `preview 0|1 100` (devuelve PNG en base64), `quit`
- Estado: `{"game","hook","truck","driving","speed","rpm","vmax","rpmMax","visible","hidden","edit","x","y","size","err"}`
- Evento `{"event":"pos","x","y","size"}` al terminar de colocarlos.
- Pruebas sin Roadforge: `rf-gauges.exe --test 60` (activo 60 s) y `rf-gauges.exe --preview salida.png 0|1 100`.

## Compilar (MinGW-w64)
```
x86_64-w64-mingw32-windres rf-gauges.rc -O coff -o rf-gauges.res
x86_64-w64-mingw32-g++ -O2 -std=c++17 -municode -mwindows -static -static-libgcc -static-libstdc++ rf-gauges.cpp rf-gauges.res -o rf-gauges.exe -lgdiplus -lgdi32 -luser32 -lole32 -lshell32
```
`rf-gauges.rc` usa `rf.ico` de `../marca/`: cópialo al lado antes de compilar.

## Si una actualización de ROADCRAFT lo rompe
Los scripts de Cheat Engine con los que se investigó están en `F:\AI PROGRAMS\RoadCraft Suite Studio\Velocimetro_investigacion`
(`probe.lua`, `probe4.lua`, `monitor.lua`). `monitor.lua` engancha la función, muestra rpm y km/h cada 0,2 s y deshace el cambio.

## Cambios 7.5.0 (revisión tras la prueba de JO)
- Velocímetro fijo 0–120 km/h (`speedDial`), paso 20, 4 divisiones menores. Cuentarrevoluciones sin cambios (por motor).
- `movekey` (F11 por defecto, orden `cfg movekey=F11`): entra/sale del modo mover. Al entrar se toma el foco (Alt simulado + AttachThreadInput), se libera ClipCursor y el cursor se lleva a los relojes. `WM_MOVING` y `layout()` limitan la posición al área cliente de la ventana del juego (`clampRect`). Al salir se devuelve el foco a la ventana que lo tenía (el juego).
- Ocultado en menús por ritmo de llamadas (`rateWindow`): ventanas de 0,6 s; referencia = máximo con decaimiento 0,985 por ventana mientras no hay menú; menú si ritmo < 72 % de la referencia dos ventanas seguidas; fin si > 85 %. F10 durante un ocultado automático lo anula y recalibra. Estado JSON: campo `menu`.
- Medidas del diagnóstico (Wayfarer OFT96 TS T Crane, motor al ralentí): conduciendo ~135 llamadas/s; mapa, lista de vehículos y pausa ~77/s. Cursor y ClipCursor no cambian (no sirven como señal).
- NO cambiar el enganche con el juego en marcha (la prueba diag2 colgó el juego y reinició el PC).

## Revisión 2 (13-dic, misma versión 7.5.0)
- Quitado el ocultado por ritmo de llamadas: no ocultaba en el mapa ni en la pausa (vídeo de JO) y a veces ocultaba conduciendo.
- Regla nueva de JO: **Tab o Esc** (con el juego en primer plano) ocultan los relojes (`hideByKey`) y borran el vehículo elegido, para que tras el menú se vuelva a elegir el que conduces.
- Vuelven (`wakeFromMenu`) cuando las rpm suben más de max(80, 8 % de rpmMax) o la velocidad más de 2,5 km/h sobre el mínimo visto desde que se ocultaron (con 0,4 s de margen). En el mapa y la pausa no pasa. F10 también los vuelve a mostrar.
- Campo `menu` del estado = ocultos por Tab/Esc.

## Revisión 3 (13-dic, misma versión 7.5.0): ocho estilos
- `cfg.style` 0–7: plate, loose, classic, industrial, military, carbon, digital, hud (orden `style=` acepta el nombre o el número).
- Estilos 1–5 comparten el dibujo analógico con una tabla `THEMES` (bisel cromo/amarillo/oliva con tornillos, colores de esfera, marcas, aguja, buje, ventana digital, fuente serif o estarcida, carbono con trama, luces de cambio, franja de peligro). 6 = `lcdStatic/lcdDynamic`, 7 = `hudStatic/hudDynamic`.
- Modo mover: ← → cambian el estilo; se envía `{"event":"style","style":"<nombre>"}` y `rf-gauges.cjs` lo guarda en velocimetro.json.
- Roadforge: panel con las 8 tarjetas y vista previa de cada una (`GSTYLES` en rf-app.js, rejilla de 4 columnas en rf-themes.css). El app.asar se reconstruye sustituyendo rf-gauges.cjs, rf-app.js y rf-themes.css (script Python propio, mismo formato asar, con su integridad SHA-256).
