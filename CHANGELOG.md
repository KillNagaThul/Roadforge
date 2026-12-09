# Cambios / Changelog

## 7.2.0

### Español

- Diseño nuevo de acero de alto contraste en los tres temas (Forge Industrial, Forge Engineering y Hangar acero): letras Oswald y Barlow, placas con remaches y botones metálicos y de latón.
- Biblioteca «El taller» con cifras grandes (vehículos, mods activos, partidas y modificados) y tarjetas más grandes.
- Partidas «La oficina»: cifras de la empresa con anillos de camiones y mapas, y tarjetas grandes de camiones.
- Mapas con el minimapa del juego y la niebla real de la partida, lista con miniaturas, objetivos, peticiones y edificios (solo lectura), recursos y fichas de servicio.
- Quitar niebla de un mapa (experimental). Antes se guarda copia del archivo de niebla y de la partida.

### English

- New high-contrast steel design in all three themes (Forge Industrial, Forge Engineering and Hangar steel): Oswald and Barlow fonts, riveted plates, metal and brass buttons.
- Library “The workshop” with big figures (vehicles, active mods, save games and modified) and larger cards.
- Save games “The office”: company figures with truck and map rings, and large truck cards.
- Maps show the game minimap with the save's real fog, a thumbnail list, objectives, requests and buildings (read only), base resources and service tokens.
- Clear the fog of a map (experimental). The fog file and the save are backed up first.

## 7.1.0

### Español

- Partidas en tarjetas: camiones con imagen y datos de la Biblioteca, mapas con progreso y recursos, resumen de la empresa y barra de cambios sin guardar.
- Pestaña de copias de seguridad: hacer copia, comparar con la partida y restaurar (con copia previa).
- Tema gráfico opcional Hangar acero.

### English

- Save games as cards: trucks with Library image and data, maps with progress and resources, company summary and unsaved-changes bar.
- Backups tab: back up now, compare with the save and restore (with a prior backup).
- Optional Hangar steel graphic theme.

## 7.0.8

### Español

- Las ruedas y los parámetros compatibles se guardan desde la ficha con el mod activo. Reactivar el mismo ZIP recupera su personalización.

- Los mods de vehículo activos aparecen en Mis modificaciones. Las activaciones y desactivaciones reconocidas por Roadforge ya no disparan el aviso de cambio externo.

- El informe de Mis modificaciones permite desactivar los ajustes que el juego ya no encuentra. Se conserva una copia de la receta y el PAK solo se lee.

- El Bowhead usa sus máscaras de pintura explícitas. Las ruedas, las orugas y el interior de cabina conservan sus materiales originales.
- La casilla de apertura está destacada en ámbar y negrita en la pantalla final del instalador.

- Asistente de Windows en inglés. Limpieza selectiva de ajustes fuera de rango con confirmación y copia de seguridad.
- El visor omite las mallas de colisión numeradas del Vostok, usa pintura de fábrica por defecto y permite cambiar a la pintura de empresa.
- Mods cuenta por separado los ZIP importados desactivados.

- Restauración confirmada del PAK de fábrica, del contenido de un vehículo y de ajustes compatibles. Copia de seguridad del PAK y de la receta, opción de conservar los ajustes desactivados y retirada con copia de archivos sueltos detectados en carpetas de vehículos conocidos.
- El aviso de cambio del PAK permite mantener el estado del juego. La reinstalación conserva la receta existente y las instalaciones nuevas empiezan sin modificaciones precargadas.
- Cada pieza del visor conserva su material original. Cuando falla una textura, se emplea un material neutro. La comparación visual con los modelos reales sigue pendiente.
- Los recursos Shakes y otros archivos ajenos a vehículos aparecen en Mods. Los vehículos modificados sin referencia se identifican como mods de vehículo.
- Los rechazos de receta muestran el rango del parámetro correspondiente en el idioma seleccionado.
- Los mods completos de vehículo se importan desactivados. La activación confirmada guarda una copia verificada del PAK, y desactivar recupera las entradas anteriores. Los ajustes de receta en archivos del mod se conservan y quedan bloqueados mientras el mod está activo.

### English

- Save wheels and supported vehicle settings while a mod is active. Enabling the same ZIP again restores its saved customizations.

- Active vehicle mods appear in My modifications. Roadforge recognizes its own mod changes and reserves the external-change warning for changes it cannot account for.

- My modifications can disable settings the game no longer finds. Roadforge backs up the recipe and reads the game PAK without writing to it.

- The Bowhead uses its explicit paint masks. Wheels, tracks and the cab interior keep their original materials.
- The setup finish page highlights the launch checkbox in bold amber.

- English Windows setup. Selective cleanup of out-of-range settings with confirmation and backup.
- The viewer omits the Vostok's numbered collision meshes, defaults to factory paint and can switch to company paint.
- Mods counts imported disabled ZIPs separately.

- Confirmed restoration of the factory PAK, individual vehicles and compatible settings. Roadforge backs up the PAK and recipe, can keep restored changes disabled, and backs up detected loose files before removing them from known vehicle folders.
- When the PAK changes, users can keep the current game files. Reinstalling preserves the existing recipe. Fresh installs start without active changes.
- The viewer uses the original material assigned to each mesh part and a neutral fallback when a texture fails. Visual verification against the actual vehicle models remains pending.
- Shakes and other non-vehicle content appear under Mods. Vehicles without a factory reference are identified as vehicle mods.
- Recipe rejections display the range for the affected setting in the selected language.
- Complete vehicle mods are imported disabled. Enabling requires confirmation and saves a verified PAK backup. Disabling restores the previous game entries. Recipe settings for mod-owned files are preserved and blocked while the mod is active.

## 7.0.7 · corrección de límites / factory limits correction

- El inspector calcula los límites desde una referencia fija del PAK original. Al sustituir el PAK activo se muestran las diferencias. Los selectores y el guardado respetan los extremos del rango, incluida la aplicación a variantes compatibles.
- El Step Pike Light Transporter restaurado tiene 320.000 N·m en el PAK de referencia y un máximo de edición de 432.000 N·m. La comprobación de recetas señala ajustes de vehículos fuera de rango antes de aplicarlos.
- Una instalación nueva empieza sin recetas precargadas. El editor conserva las recetas guardadas localmente y puede recuperar su copia de Documentos.
- Se completan las traducciones de los selectores de archivo y carpeta, de avisos del editor y de mensajes de mods y recetas.
- The parameter inspector uses a fixed factory reference. Fresh installs start without a preloaded recipe. See the [recovery guide](docs/RESTAURACION.md#recover-roadcraft-after-applying-earlier-adjustments) if you applied settings with an earlier release.

## 7.0.6
- Se quita el aviso de choques de ruedas (recuadro, aros rojos y línea en «Cambios respecto al original»).
- Se conservan: «Ancho de agarre», ancho visible y «Más anchos primero» en el selector de neumáticos, nota de subida por ruedas bajo «Altura de suspensión», cotas con la altura real.

## 7.0.5
- Corrección de avisos falsos de choque con neumáticos de otros vehículos.

## 7.0.4
- «Ancho» pasa a llamarse «Ancho de agarre»; ancho visible y orden en el selector; subida del vehículo por ruedas más grandes.

## 7.0.3
- Ruedas del visor con las proporciones reales del juego.

## 7.0.2
- Ajustes de grúa, brazos articulados, winch e imán en «Equipo de trabajo».

## 6.x
- Rediseño «Forge», nuevo instalador NSIS, perspectiva del visor, arreglo de la lámina blanca del Kronenwerk L34.
