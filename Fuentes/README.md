# Fuentes y reconstrucción de Roadforge 8.0.0

Esta carpeta contiene los módulos de Roadforge que se mantienen sobre el paquete de Electron publicado. La reconstrucción parte de la **primera publicación V7.0.7** y conserva el entorno de ejecución y los recursos de esa distribución.

1. Extrae el instalador anterior con 7-Zip, sin ejecutarlo. Trabaja sobre una copia de la carpeta de programa extraída que contiene el ejecutable de Roadforge y `resources/app.asar`. Excluye la carpeta temporal del instalador `$PLUGINSDIR`.
2. Guarda el `app.asar` anterior con otro nombre, fuera de la carpeta que se instalará. Su SHA-256 esperado es `ef1ec335e38bd8889a2d8e8233cfd4a1fe0e30e349a6a30d6a74a57a0b64ec18`.
3. Ejecuta `node Fuentes/reconstruir-asar.cjs <app.asar-anterior> <carpeta-app>/resources/app.asar` con Node.js. El script valida la entrada, retira la receta precargada y conserva los demás recursos del paquete. El SHA-256 de referencia para la corrección publicada es `8f6c3e2c52d6aa7bfe55e9cbd7ca15994c237fcce47cc6758a93faa7e111bf56`.
4. Para generar el instalador, coloca la carpeta extraída y corregida con el nombre `app` junto a `instalar.nsi` en una carpeta de trabajo. Copia al mismo nivel `rf.ico`, `cabecera.bmp` y `lateral.bmp` desde `marca/`. Compila `instalar.nsi` con NSIS 3.13.

`rf-original-values.json` contiene valores de los ajustes del inspector extraídos de la referencia original. Abarca 207 configuraciones de vehículos, incluidas variantes. El PAK y las recetas privadas se quedan fuera del repositorio. La referencia tiene SHA-256 `492989dbf654698b13a42afe3be15b6ffbbcbf7bd9eb95305f05d77e47d72b90`; si se cambia la versión de ROADCRAFT, revisa la compatibilidad y actualiza la referencia con el PAK de fábrica correspondiente.

Consulta [la guía de restauración](../docs/RESTAURACION.md) si ya se habían aplicado ajustes con una versión anterior.

## 7.1.0 y 7.2.0

Las Fuentes de esta carpeta ya están parcheadas a la 7.2.0. Los parches se pueden volver a aplicar sobre las Fuentes de V7.0.8:

1. `python3 patch_partidas_710.py <Fuentes 7.0.8> parches` (usa `parches/partidas.js`, `parches/partidas.css` y `parches/backups.cjs`).
2. `python3 patch_720.py <Fuentes 7.1.0> parches` (usa `parches/partidas72.js`, `parches/design72.css`, `parches/hangar_vars.css`, `parches/maps72.cjs` y `parches/rf-themes-708.css`).

`reconstruir-asar.cjs` sigue partiendo del `app.asar` de la primera publicación V7.0.7 y ahora también sustituye `rf-themes.css` y añade `hangar-steel.jpg` y las fuentes de `fonts/` (Oswald y Barlow, SIL Open Font License 1.1).

## 7.3.0

Las Fuentes ya están parcheadas a la 7.3.0. Se puede repetir sobre las Fuentes 7.2.0:

`python3 patch_730.py <Fuentes 7.2.0> parches` (usa `parches/rf-mode.cjs` y `parches/design73.css`).

Cambios: inglés por defecto, selector EN/ES en la cabecera, tema «Steel Hangar» traducido, combustible inicial proporcional al depósito, modo sin límites (desactivado de fábrica) y edificios editables en Partidas (experimental). `reconstruir-asar.cjs` añade `rf-mode.cjs`.

## 7.3.1

Sobre las Fuentes 7.3.0:

1. `python3 patch_731.py <Fuentes 7.3.0> parches` (usa `parches/rf-731.cjs` y `parches/design731.css`).
2. `npm i acorn` y `node gen_ref_731.cjs <default_other.pak de fábrica> <Fuentes>`: añade a `rf-original-values.json` los valores de fábrica de los ajustes nuevos. El PAK debe ser la referencia (SHA-256 `492989db…`). `harness.cjs` carga la clase del editor sin Electron para leer los valores igual que el programa.

Ajustes nuevos (issue #7): depósito de reserva y reserva infinita, altura del punto de inundación, nivel del aviso, tiempo hasta inundarse, aviso de agua en cabina (mueve los 4 puntos a la vez) y ángulo de giro por eje (se añade `steeringAngle` en los ejes que no lo tienen). `reconstruir-asar.cjs` añade `rf-731.cjs`.

## 7.4.0

Sobre las Fuentes 7.3.3:

1. Copia `parches/rf-fabrica.cjs` y `parches/rf-tray.cjs` a las Fuentes.
2. `python3 patch_740.py <Fuentes 7.3.3>` (usa también `parches/design740.css`).

Cambios (issues #9 a #12 de NachtSterben): restaurar con los valores de fábrica guardados de cada vehículo, sin elegir archivos; copia de fábrica automática del PAK en `RoadCraft_copias_pak\Fabrica` (`rf-fabrica.cjs`); los ajustes que vuelven a su valor anterior salen de la receta; visor 3D y de ruedas con menos fotogramas en reposo; portada opcional al abrir; modo bandeja con F9 activo (`rf-tray.cjs`); barra superior que se compacta sola; deslizador de arena con −/+, flechas y campo numérico. `reconstruir-asar.cjs` añade `rf-fabrica.cjs` y `rf-tray.cjs`.

Para el instalador se parte de la carpeta de programa del instalador 7.3.3 (o de la 7.0.7, con `seticon.mjs` para el icono y la versión) con el `app.asar` reconstruido.

## 7.4.1

Sobre las Fuentes 7.4.0: `python3 patch_741.py <Fuentes 7.4.0>` (usa `parches/design741.css`).

Cambios: el campo del nivel de arena personalizado ya no se borra al escribir (la ventana se refresca cada segundo y Vue reescribía el valor); el deslizador no salta mientras se arrastra; −/+ y flechas se aplican 0,45 s después del último pulso; texto «Aplicando…» en lugar de «Guardando paquete…»; botón «Modelo 3D / Carátula original» en verde con icono.

## 7.4.2

Sobre las Fuentes 7.4.1: `python3 patch_742.py <Fuentes 7.4.1>`.

Cambios: «Limpiar ajustes fuera de rango» solo aparece si la comprobación encuentra valores fuera de rango y el modo sin límites está apagado. Con el modo activo se muestra un aviso con cuántos valores están fuera del rango habitual. El informe (`shortReport`) lleva ahora `range` y `over` en cada fila.

## 7.5.0

Sobre las Fuentes 7.4.2 (cambios hechos directamente, sin script de parche):

- Nuevo `rf-gauges.cjs` (proceso principal): arranca `resources/velocimetro/rf-gauges.exe`, guarda `velocimetro.json` y atiende `rf:gauges-get`, `rf:gauges-set`, `rf:gauges-place` y `rf:gauges-preview`. `reconstruir-asar.cjs` lo añade.
- `index.cjs`: una línea que hace `require('rf-gauges.cjs').attach(...)` justo después de la bandeja.
- `preload.cjs`: expone `window.rfg` (get, set, place, preview).
- `rf-app.js`: botón «Velocímetro» en Herramientas, acción `gauges` y panel `openGauges()` (antes de `setLocale`); `pollStatus` lee `rfg.get()`.
- `rf-themes.css`: bloque «Velocímetro (7.5.0)».
- `velocimetro/`: código fuente de `rf-gauges.exe` (C++ / GDI+) y su README con los datos del juego.
- Instalador: añade `resources/velocimetro/rf-gauges.exe` a la carpeta de programa y comprueba que no esté en uso (`instalar.nsi`). Programa marcado como 7.5.0 con `seticon.mjs`; `lateral.bmp` con `lateral_version.py`.

### 7.5.0 · revisión 4 (issues #17, #18 y #19 de NachtSterben)

- `receta-app.cjs`: `adoptGame()`; «Mantener lo del juego» (`rcss:keep-game` en `receta-ipc.cjs`) copia a la receta los valores actuales del PAK (los que vuelven al valor de fábrica y las piezas que faltan se desactivan) y guarda la receta anterior en `RoadCraft_copias_pak\<fecha>_mantener-juego`. `ADDABLE` admite `torqueType` e `isDoubleTire`.
- `rf-731.cjs`: `gearRangeSpecs()` (ajustes `rfGearNMin/Max`, `targetSpeedRangeKmh` x/y, 0–200 km/h) y `torqueSpecs()` (ajustes `rfTorque_<eje>`, `torqueType` por eje, valor virtual «none» si falta).
- `index.cjs`: las velocidades ligadas a una marcha se redondean a 0,1 km/h; `RSSinsertVirtual` inserta el texto entre comillas en los ajustes de lista; `RSSgearCheck` comprueba mínima < máxima; la comprobación «el paquete cambió fuera del editor» se hace contra el archivo leído (`r0`) para que una marcha y su velocidad se puedan cambiar a la vez; `Te`/`je` leen y escriben `deformProperties.isDoubleTire`.
- `index-xm3nOg0u.js` (editor de ruedas): al elegir un neumático se copia su `isDoubleTire`; casilla «Rueda doble».
- `rf-original-values.json`: regenerado con `gen_ref_731.cjs` sobre el PAK de fábrica (SHA-256 `492989db…`): 3009 valores nuevos (marchas y tracción).
- El `app.asar` se reconstruye a partir del de la revisión 3 con `asar_reconstruir.py` (función `write`), sustituyendo esos 9 archivos.

## 7.5.3

Sobre la .vite del app.asar 7.5.2: `python3 patch_753_susp.py <.vite>` y después `node gen_ref_753.cjs <default_other.pak de fábrica o carpeta con sus .cls> <.vite/build>` (añade 33 valores de fábrica de la suspensión del remolque).

- `index.cjs` (`readParameterValue`): los ajustes del bloque viejo `prop_truck_rb.suspensionSet` no se leen (y no salen en el inspector) cuando el vehículo tiene `suspensionCollectionMap`. En esos vehículos cada rueda apunta con `suspensionCollectionAxleIndex` a `suspensionAxleCollection`, que es lo único que lee el juego. 32 configuraciones (variantes y base incluidas).
- `rf-731.cjs`: `suspensionMap()` y `trailerSuspensionSpecs()`: altura, fuerza y amortiguación de cada entrada `Trailer*`/`Trail` del mapa (ids `rfTrailerSusp<Campo>_<Nombre>`, con `axleName`). Solo los campos que trae el bloque. Sin orugas.
- `rf-app.js`: nombres «… del remolque (N)» y ayuda `rfTrailerSuspHelp`. El visor ya sigue a `axleFrontHeight`/`axleRearHeight` porque el bloque viejo deja de existir en la lista.

## 7.5.4

Sobre las Fuentes 7.5.3 (cambios hechos directamente, sin script de parche). Issue #29 de NachtSterben.

- `index.cjs`: la ventana principal se abre siempre maximizada (`ready-to-show` hace `maximize()` antes de `show()`). Al abrir Roadforge otra vez con él ya abierto (`second-instance`) se usa `show()` de `rf-tray.cjs`.
- `rf-tray.cjs`: guarda el último estado visible de la ventana (maximizada o no, y su tamaño y posición) con los eventos `maximize`, `unmaximize`, `resize`, `move` y `show`. Al volver de la bandeja (clic, doble clic o «Abrir Roadforge») la ventana recupera ese estado. Antes volvía con el tamaño de 1280 × 800.
- `package.json`: versión 7.5.4. El `app.asar` se reconstruye a partir del de la 7.5.3 con `asar_reconstruir.py` (función `write`), sustituyendo `index.cjs`, `rf-tray.cjs` y `package.json`.

## 7.5.5

Sobre las Fuentes 7.5.4. `rf-tray.cjs`: al volver de la bandeja, Windows pasa la ventana un momento por 1280 × 800 (al restaurarla) y por −32000 (al minimizarla). Esos eventos se guardaban como el último tamaño y la ventana perdía su tamaño y posición. Ahora se ignoran mientras se restaura (y 0,4 s después) y no se guardan posiciones fuera de la pantalla. `package.json`: versión 7.5.5; `app.asar` reconstruido igual que en la 7.5.4.

## 7.6.0

Sobre las Fuentes 7.5.5 (cambios hechos directamente). Issues #31, #32, #33 y #34 de NachtSterben.

- `rf-app.js` (#34): `paintRight` guardaba la posición de `#rf-components` y la devolvía a `.rf-params`, así que los botones Poco/Medio/Alto (que repintan el inspector) lo subían arriba. Ahora guarda y devuelve las dos. (#33): `S.tabShut`; pulsar la sección abierta la pliega.
- `index.cjs`: `arena_infinita.json` tiene `sound` (`voice`, `tones` u `off`; `voice` se mantiene por compatibilidad). Con `tones` al ayudante se le manda voz apagada y, cuando cambia `want`, se lanza `resources/arena/rf-tono.exe on|off`.
- `index-xm3nOg0u.js`: la casilla de voz pasa a ser un desplegable con las tres opciones.
- `tonos/rf-tono.c`: `x86_64-w64-mingw32-gcc -O2 -s -mwindows rf-tono.c -o rf-tono.exe -lwinmm`. Va en `resources/arena/` de la carpeta de programa.
- `rf-tray.cjs` (#31): `launch()` abre el juego con `steam://rungameid/<id>` (id leído de `steamapps/appmanifest_*.acf` por la carpeta del juego) o, si no está en Steam, con `RoadCraft*.exe` de la carpeta; luego pasa a la bandeja. `bandeja.json` tiene `startMinimized`; `startHidden()` evita mostrar la ventana al arrancar (`index.cjs`, `ready-to-show`). `preload.cjs`: `rfx.trayLaunch`. `rf-app.js`: botón en la barra, fila en Ajustes y opción «Arrancar en la bandeja».
- `rf-app.js` (#35): `gearLinkOn()` / `gearPartner()`; `setParam` copia el valor de `rfGear<N>Min` a `rfGear<N-1>Max` y de `rfGear<N>Max` a `rfGear<N+1>Min`. Opción «Enlazar marchas» en Caja de cambios (`localStorage` `rf.gearLink`, activada de serie).
- `rf-themes.css`: estilo de desplegables para `dialog select` (ventanas fuera de `#rf`).
- `package.json` e `instalar.nsi`: 7.6.0. `app.asar` reconstruido desde el de la 7.5.5 con `asar_reconstruir.py` (`write`), sustituyendo `index.cjs`, `rf-tray.cjs`, `preload.cjs`, `index-xm3nOg0u.js`, `rf-app.js`, `rf-themes.css` y `package.json`.

## 8.0.0

Sobre las Fuentes 7.6.0 (cambios hechos directamente). Issues #40, #41, #42 y #43 de NachtSterben y descripciones del inspector.

- `rf-app.js`: bloque «8.0.0: descripciones claras del inspector» antes de `pctLeft` (`RF8_UNIT`, `RF8_LABEL`, `RF8_HELP`, `rf8Label`, `rf8Help`, `rf8Unit`, `rf8Prac`, `rf8GearWin`, `rf8Callout`). `paramRow` usa esos nombres, unidades y ayudas y añade la línea `.rf8-prac` (autonomía, L/min, km/h de cada marcha del cambio automático escalados como al guardar); `setParam` la refresca con `rf8RefreshPrac`. `deltaTxt`: diferencia en su unidad + porcentaje. Comprobado en los scripts del juego (`default_non_retail_resources.pak`): `prop_fuel_tank.ssc` resta `fuelConsumption` cada 1000 ms con el pedal pisado (al ralentí, `baseFuelConsumptionPercent` = 50 %); `truck_components.ssl`: `angularVelocity` es el giro de las ruedas, `targetSpeedRangeKmh` la ventana del cambio automático y `highGear` la marcha fija H.
- `rf-app.js` (#43): pestaña «Dificultad» en Partidas (`RF8_HM`, `rf8DiffBody`, acción `sv-hm`); `writeSave` manda `hardmode`. `index.cjs`: `RF8hmRead`/`RF8hmWrite` leen y escriben `SslValue.hardmodeOptions` (enumerado: NORMAL 0, VERY_EASY 1, EASY 2, HARD 3, VERY_HARD 4, IMPOSSIBLE 5; solo los niveles que ofrece el juego para cada opción). Efectos sacados de `auto_hard_mode_settings.sso` y `auto_level_library.sso`.
- `receta-ipc.cjs` (#42): `rf8:cistern-get` / `rf8:cistern-set`. Capacidad e `infinityFuel` en `resource/auto_fuel_resource/auto_fuel_resource_sub_fuel.cls` (`prop_fuel_station`) y `pricePurchase`/`priceSale` del `FUEL` en `prop_resource_shop.storage` de las 15 tiendas. Los cambios se guardan como operaciones de «Mis modificaciones» (`veh` «Tienda · cisterna de combustible») y se aplican con `A.apply`; los que vuelven al valor de fábrica salen de la receta. `preload.cjs`: `rfx.cisternGet` / `rfx.cisternSet`. `receta-app.cjs`: nombre en inglés del grupo.
- `index.cjs` (ruedas): `RF8factoryWheels` lee las ruedas de la copia de fábrica (`RoadCraft_copias_pak\Fabrica`); `getWheels` y `restoreWheels` la usan cuando no hay instantánea guardada.
- `rf-themes.css`: bloque «8.0.0».
- `package.json`, `instalar.nsi` y `marca/lateral.bmp`: 8.0.0. `app.asar` reconstruido desde el de la 7.6.0 instalada con `asar_reconstruir.py` (`write`), sustituyendo `index.cjs`, `receta-ipc.cjs`, `receta-app.cjs`, `preload.cjs`, `rf-app.js`, `index-xm3nOg0u.js`, `rf-themes.css` y `package.json`. Ejecutable marcado como 8.0.0 con `seticon.mjs`. Instalador con NSIS 3.09.
