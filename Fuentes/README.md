# Fuentes y reconstrucción de Roadforge 7.4.2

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
