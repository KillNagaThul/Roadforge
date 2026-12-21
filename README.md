<p align="center">
  <img src="docs/img/banner_en.jpg" alt="Roadforge — Editor for ROADCRAFT" width="100%">
</p>

<p align="center">
  <a href="https://github.com/KillNagaThul/Roadforge/releases/latest"><b>⬇ Download / Descargar</b></a> ·
  <a href="#english">English</a> ·
  <a href="#español">Español</a> ·
  <a href="docs/GUIDE_EN.md"><b>📖 User guide</b></a> ·
  <a href="docs/GUIA_ES.md"><b>📖 Guía de uso</b></a> ·
  <a href="NOTICE.md">Credits / Créditos</a>
</p>

<p align="center">
  <img src="docs/img/visor3d.gif" alt="3D vehicle viewer" width="720">
</p>

---

## English

**Roadforge** is a Windows editor for **ROADCRAFT**. Browse every vehicle in the game, see it in a 3D viewer with real measurements, and tune engine, suspension, transmission, wheels, tires and work equipment — then apply everything to the game in one click. It also installs Nexus mods without losing your changes, and edits your save games safely.

High-contrast steel interface with three themes (Forge Industrial, Forge Engineering and Steel Hangar), adjustable text size (Small → Extra large) and English / Spanish language.

> Based on [Auralis RoadCraft Studio](https://github.com/OscarD0823/auralis-roadcraft) by **@OscarD0823** (MIT license). Roadforge has its own interface and many new features, but keeps the original 3D viewer and some windows. See [NOTICE.md](NOTICE.md).

### Features

| | |
|---|---|
| **Vehicle library** | All vehicles and trailers, filtered by type (scouts, cargo, forestry, road works, cranes…) and state (new, restored, rusty, modified). |
| **3D viewer** | Real game model on a turntable, jump to cab or each axle, measurements (width, height, wheelbase, ride height) and a level check (front-rear) with green / red arrows. |
| **Parameter inspector** | Engine, fuel, suspension (also per axle and trailer), wheel track per axle, transmission, steering, drive per axle and work equipment, with the allowed range and quick presets (Low / Medium / High). |
| **Wheels & tires** | Use any tire from any vehicle. Shows visible width, diameter and grip width, “widest first” sorting, and how much the vehicle rises with bigger wheels. |
| **My modifications** | Everything you save is kept as a recipe: re-apply it after a game update, check it, roll back, import or export. “Original” and “Restore all original” use the factory values stored for each vehicle, and Roadforge keeps a verified factory copy of the game automatically. |
| **Mods** | Drop the Nexus `.zip` as downloaded. Backup before install, on/off switch, clash check, and your own changes are re-applied on top. |
| **Save games** | Edit money, XP, company name, unlocked trucks and maps in `CompleteSave`. Truck cards, map view with the game minimap and real fog, objectives counted as in the game, **editable base resources and service tokens**, **buildings you can mark as discovered** (experimental), backups you can compare and restore, and clear fog (experimental). |
| **Speedometer** | Speedometer (0–120 km/h) and tachometer on top of the game (F10), in 8 styles, also with the outside camera. They hide with Tab or Esc and come back when you accelerate; move and resize them in game (F11). Needs “Borderless window”. |
| **Extras** | Infinite sand (F9) with a custom level and weightless sand, free roads, and a system tray mode that keeps F9 working. |

> 📖 **New to Roadforge?** The [user guide](docs/GUIDE_EN.md) explains every value, with steps for rollers, dozers, drive per axle and rear-wheel steering.

### Screenshots

<p align="center">
  <img src="docs/img/en/05_library.jpg" width="49%" alt="Library">
  <img src="docs/img/en/01_vehicle_sheet_3d_viewer.jpg" width="49%" alt="Vehicle sheet and 3D viewer">
  <img src="docs/img/en/02_dimensions.jpg" width="49%" alt="Dimensions">
  <img src="docs/img/en/03_wheels_and_tires.jpg" width="49%" alt="Wheels and tires">
  <img src="docs/img/en/04_tire_picker.jpg" width="49%" alt="Tire picker">
  <img src="docs/img/en/06_my_modifications.jpg" width="49%" alt="My modifications">
  <img src="docs/img/en/07_mods.jpg" width="49%" alt="Mods">
  <img src="docs/img/en/08_save_games.jpg" width="49%" alt="Save games">
  <img src="docs/img/en/10_save_game_map.jpg" width="49%" alt="Save game map with fog">
  <img src="docs/img/en/11_resources_buildings.jpg" width="49%" alt="Base resources and buildings">
  <img src="docs/img/en/12_speedometer.jpg" width="49%" alt="Speedometer settings">
  <img src="docs/img/en/13_speedometer_in_game.jpg" width="49%" alt="Speedometer and tachometer in game">
  <img src="docs/img/en/09_settings.jpg" width="49%" alt="Settings">
</p>

### Install

If you already applied changes with 7.0.6 or the original 7.0.7 release, follow the [recovery guide](docs/RESTAURACION.md#recover-roadcraft-after-applying-earlier-adjustments).

1. Download **Roadforge_8.0.0.zip** from [Releases](https://github.com/KillNagaThul/Roadforge/releases/latest) and unzip it.
2. Close Roadforge and ROADCRAFT, then run `Instalar_Roadforge_8.0.0.exe`.
3. It installs over any previous version and keeps your data, drafts, recipes and saves.

The installer is **not code-signed**, so Windows SmartScreen or your antivirus may warn you: *More info → Run anyway*. You can verify the file with the SHA-256 in `SHA256SUMS.txt`.

**Requirements:** Windows 10/11 (64-bit) and ROADCRAFT installed (Steam).

### Good to know

- Close ROADCRAFT before applying changes. A backup of the game files is made first.
- Back up your saves before editing them.
- The 3D viewer is a local preview, not the game engine: some special materials, tracks and equipment animations may look different.
- Unofficial tool, not affiliated with the ROADCRAFT rights holders. It ships **no game files**: models and textures are read from your own installation.

---

## Español

**Roadforge** es un editor para **ROADCRAFT** en Windows. Recorre todos los vehículos del juego, míralos en un visor 3D con sus medidas reales y ajusta motor, suspensión, transmisión, ruedas, neumáticos y equipo de trabajo; después lo aplicas todo al juego con un clic. También instala mods de Nexus sin perder tus cambios y edita tus partidas de forma segura.

Interfaz de acero de alto contraste con tres temas (Forge Industrial, Forge Engineering y Steel Hangar), tamaño de texto ajustable (Pequeño → Muy grande) y en español o inglés.

> Basado en [Auralis RoadCraft Studio](https://github.com/OscarD0823/auralis-roadcraft) de **@OscarD0823** (licencia MIT). Roadforge tiene interfaz propia y muchas funciones nuevas, pero conserva el visor 3D y algunas ventanas del original. Más en [NOTICE.md](NOTICE.md).

### Qué hace

| | |
|---|---|
| **Biblioteca** | Todos los vehículos y tráileres, con filtros por tipo (exploradores, carga, forestal, obras viales, grúas…) y estado (nuevo, restaurado, oxidado, modificado). |
| **Visor 3D** | El modelo real del juego en una plataforma giratoria, saltos a la cabina o a cada eje y cotas (ancho, alto, distancia entre ejes, altura de suspensión), con nivelación delante-detrás y flechas verdes / rojas. |
| **Inspector de parámetros** | Motor, combustible, suspensión (también por eje y del remolque), separación de ruedas por eje, transmisión, dirección, tracción por eje y equipo de trabajo, con el rango permitido y valores rápidos (Poco / Medio / Alto). |
| **Ruedas y neumáticos** | Usa el neumático de cualquier vehículo. Muestra ancho visible, diámetro y ancho de agarre, orden «Más anchos primero» y cuánto sube el vehículo con ruedas mayores. |
| **Mis modificaciones** | Todo lo que guardas queda como receta: vuelve a aplicarlo tras una actualización del juego, compruébalo, vuelve a la copia anterior, impórtalo o expórtalo. «Original» y «Restaurar todo el original» usan los valores de fábrica guardados de cada vehículo, y Roadforge guarda sola una copia de fábrica verificada del juego. |
| **Mods** | Suelta el `.zip` de Nexus tal cual. Copia de seguridad antes de instalar, interruptor para activar o desactivar, aviso de choques y tus cambios se vuelven a aplicar encima. |
| **Partidas** | Dinero, experiencia, nombre de la empresa, camiones y mapas desbloqueados en `CompleteSave`. Tarjetas de camiones, mapas con el minimapa del juego y la niebla real, objetivos contados como en el juego, **recursos de la base y fichas de servicio editables**, **edificios que se pueden marcar como descubiertos** (experimental), copias que se pueden comparar y restaurar, y quitar niebla (experimental). |
| **Velocímetro** | Velocímetro (0–120 km/h) y cuentarrevoluciones encima del juego (F10), en 8 estilos, también con la cámara exterior. Se ocultan con Tab o Esc y vuelven al acelerar; se mueven y cambian de tamaño en el juego (F11). Necesita «Ventana sin bordes». |
| **Extras** | Arena infinita (F9) con nivel personalizado y arena sin peso, carreteras libres y modo bandeja con F9 activo. |

> 📖 **¿Empiezas con Roadforge?** La [guía de uso](docs/GUIA_ES.md) explica cada valor, con pasos para rodillos, topadoras, tracción por eje y giro de las ruedas traseras.

### Capturas

<p align="center">
  <img src="docs/img/05_biblioteca.jpg" width="49%" alt="Biblioteca">
  <img src="docs/img/01_ficha_visor3d.jpg" width="49%" alt="Ficha y visor 3D">
  <img src="docs/img/02_cotas.jpg" width="49%" alt="Cotas">
  <img src="docs/img/03_ruedas.jpg" width="49%" alt="Ruedas y neumáticos">
  <img src="docs/img/07_mods.jpg" width="49%" alt="Mods">
  <img src="docs/img/08_partidas.jpg" width="49%" alt="Partidas">
  <img src="docs/img/10_mapa_partida.jpg" width="49%" alt="Mapa de la partida con niebla">
  <img src="docs/img/11_recursos_edificios.jpg" width="49%" alt="Recursos de la base y edificios">
  <img src="docs/img/12_velocimetro.jpg" width="49%" alt="Ajustes del velocímetro">
  <img src="docs/img/13_velocimetro_juego.jpg" width="49%" alt="Velocímetro y cuentarrevoluciones en el juego">
  <img src="docs/img/09_ajustes.jpg" width="49%" alt="Ajustes">
  <img src="docs/img/06_mis_modificaciones.jpg" width="49%" alt="Mis modificaciones">
</p>

### Instalación

Si ya aplicaste ajustes con 7.0.6 o la primera publicación de 7.0.7, consulta la [guía de restauración](docs/RESTAURACION.md).

1. Descarga **Roadforge_8.0.0.zip** desde [Releases](https://github.com/KillNagaThul/Roadforge/releases/latest) y descomprímelo.
2. Cierra Roadforge y ROADCRAFT y ejecuta `Instalar_Roadforge_8.0.0.exe`.
3. Se instala encima de la versión anterior y conserva tus datos, borradores, recetas y partidas.

El instalador **no está firmado**: SmartScreen o el antivirus pueden avisar. Pulsa «Más información → Ejecutar de todas formas». Puedes comprobarlo con el SHA-256 de `SHA256SUMS.txt`.

**Requisitos:** Windows 10/11 (64 bits) y ROADCRAFT instalado (Steam).

### Conviene saber

- Cierra ROADCRAFT antes de aplicar cambios. Antes se hace una copia de los archivos del juego.
- Haz copia de tus partidas antes de editarlas.
- El visor 3D es una vista previa local, no el motor del juego: algunos materiales, orugas y animaciones pueden verse distintos.
- Herramienta no oficial, sin relación con los titulares de ROADCRAFT. **No incluye archivos del juego**: lee los modelos y texturas de tu propia instalación.

---

## Licencia / License

MIT. Copyright (c) 2026 OscarD0823 (base project) and TCN Design Studio (Roadforge). See [LICENSE](LICENSE), [NOTICE.md](NOTICE.md) and [`licenses/`](licenses/).

Cambios de cada versión / Changelog: [CHANGELOG.md](CHANGELOG.md). Código: [`Fuentes/`](Fuentes/).
