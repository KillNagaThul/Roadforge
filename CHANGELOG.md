# Cambios / Changelog

## 7.5.3

Incluye los cambios de 7.5.2 / Includes the 7.5.2 changes.

### Español

#### Corregido: ajustes de suspensión repetidos que no hacían nada en el juego
- En los vehículos con **suspensión por ejes**, Roadforge mostraba los ajustes de suspensión **dos veces**; por ejemplo, dos **Altura de suspensión delantera**. Uno de cada pareja salía de un bloque antiguo del archivo del vehículo que el juego **ya no lee**, porque cada rueda está conectada a la suspensión por ejes. Cambiar esa copia **no tenía ningún efecto en el juego**.
- Se quitan los ajustes que no hacían nada. Quedan solo la altura, la fuerza y la amortiguación que usa el juego de verdad.
- Vehículos afectados (32 configuraciones con variantes): ZIKZ 605E Heavy Transporter y Mobile Scalper, ZIKZ 612C Heavy Crane, EPEC HWC945, Voron 3327 Crane Cargo, Mule T1, Tuz 119 Lynx (Mutt, Scout y Scout con remolque), Vostok TK53 Krot, Mtk 2006 Harvester, Aramatsu Forester Neo y Aramatsu Bowhead.
- El **visor 3D** y la **nivelación** seguían al ajuste que no hacía nada. Ahora siguen al que usa el juego.
- **Si editaste alguno de estos vehículos:** revisa su suspensión. Puede que una altura que cambiaste no llegara nunca al juego. Los valores viejos que queden en ese bloque no hacen daño, porque el juego los ignora.

#### Nuevo: suspensión del remolque
- Ajustes nuevos **Altura de suspensión del remolque**, **Fuerza de suspensión del remolque** y **Amortiguación del remolque** en **Suspensión**, aparte de la delantera y la trasera del camión.
- Salen en el ZIKZ 605E Heavy Transporter y Mobile Scalper, el Derry Longhorn HH Heavy Hauler y el Tuz 119 Lynx Scout con remolque (dos remolques: remolque 1 y remolque 2).
- Solo aparecen los valores que el vehículo trae de fábrica. Por ejemplo, el ZIKZ oxidado no trae altura del remolque.

#### Nuevo: separación de ruedas por eje (de la 7.5.2)
- Ajuste nuevo **Separación de ruedas · eje N** en **Suspensión** (en metros). Positivo separa las ruedas **hacia fuera**, negativo las junta, igual por los dos lados.
- Más separación da **más estabilidad** y evita que las ruedas grandes choquen con la carrocería o los guardabarros. El vehículo queda más ancho: ojo con los pasos estrechos.
- Poco / Medio / Alto = 0,1 / 0,2 / 0,3 m. Rango habitual de −0,3 a 0,5 m; cualquier valor con el modo sin límites.
- Usa el mismo ajuste que el propio juego en el Step Pike (`offset` de cada rueda). En los ejes que no lo tenían se añade al guardar. Sale en 136 de 207 vehículos (variantes incluidas), también en el ZIKZ 605E (9 ejes), la Baikal 5916, la Mtk Proseka 200 y la Kronenwerk L34. No aparece en vehículos de orugas, apisonadoras de rodillo ni grúas sobre raíles o fijas.
- Se ve **en directo en el visor 3D** (las ruedas se mueven y cambia el ancho total) y se guarda en **Mis modificaciones**, así que se vuelve a aplicar si el juego se actualiza. **Restaurar vehículo** lo devuelve al valor de fábrica.

### English

#### Fixed: duplicate suspension settings that did nothing in game
- On vehicles with **per-axle suspension**, Roadforge showed the suspension settings **twice**, for example two **Front suspension height** settings. One of each pair came from an old block in the vehicle file that the game **no longer reads**: each wheel is linked to the per-axle suspension instead. Changing that copy had **no effect in game**.
- The settings that did nothing are now gone. Only the height, strength and damping that the game really uses are left.
- Affected vehicles (32 configurations, variants included): ZIKZ 605E Heavy Transporter and Mobile Scalper, ZIKZ 612C Heavy Crane, EPEC HWC945, Voron 3327 Crane Cargo, Mule T1, Tuz 119 Lynx (Mutt, Scout and Scout with trailer), Vostok TK53 Krot, Mtk 2006 Harvester, Aramatsu Forester Neo and Aramatsu Bowhead.
- The **3D viewer** and the **level check** used to follow the setting that did nothing. They now follow the one the game uses.
- **If you edited one of these vehicles:** check its suspension again. A height you changed before may never have reached the game. Old values left in that block are harmless, because the game ignores them.

#### New: trailer suspension
- New **Trailer suspension height**, **Trailer suspension strength** and **Trailer suspension damping** settings under **Suspension**, separate from the truck's front and rear.
- Available on the ZIKZ 605E Heavy Transporter and Mobile Scalper, the Derry Longhorn HH Heavy Hauler and the Tuz 119 Lynx Scout with trailer (two trailers: trailer 1 and trailer 2).
- Only the values the vehicle has from the factory are shown. For example, the rusty ZIKZ has no trailer height.

#### New: wheel track per axle (from 7.5.2)
- New **Wheel track · axle N** setting under **Suspension** (in metres). Positive moves the wheels **outwards**, negative inwards, the same on both sides.
- A wider track gives **more stability** and keeps big wheels from hitting the body or fenders. The vehicle gets wider, so watch narrow passages.
- Low / Medium / High = 0.1 / 0.2 / 0.3 m. Usual range −0.3 to 0.5 m; any value with no-limits mode.
- It uses the same setting the game itself uses on the Step Pike (each wheel's `offset`). Axles that did not have it get it added when you save. Available on 136 of 207 vehicles (variants included), including the ZIKZ 605E (9 axles), Baikal 5916, Mtk Proseka 200 and Kronenwerk L34. Not shown on tracked vehicles, drum rollers or rail-mounted and stationary cranes.
- Shows **live in the 3D viewer** (wheels move, overall width updates) and is saved in **My modifications**, so it is re-applied after a game update. **Restore vehicle** puts the factory value back.

## 7.5.1

### Español

#### Nuevo: nivelación (#23)
- Flechas a los lados delantero y trasero del vehículo en el visor 3D: **verdes** si queda nivelado de delante a detrás, **rojas** si no, con los grados.
- La barra de cotas muestra **Nivelación (delante-detrás)**, por ejemplo `Morro arriba · 0,6° · delante +60 mm`, para saber qué lado subir o bajar y cuánto.
- Se compara con el vehículo de fábrica, teniendo en cuenta la altura de la suspensión y el tamaño de las ruedas de delante y de detrás. Por debajo de 0,1° cuenta como nivelado.

#### Nuevo: borrar en Mis modificaciones
- Cada vehículo, mod integrado o receta importada tiene un botón **Borrar**, y cada cambio una papelera. Antes solo se podían desactivar o restaurar.
- Después de **Comprobar**, el botón nuevo **Borrar de la receta lo que ya no existe** quita los vehículos o ajustes que el juego ya no tiene.
- No cambia los archivos del juego, y antes se guarda una copia de la receta en `Documentos\RoadCraft_copias_pak\Mis_modificaciones`.

#### Visor 3D
- Ahora se ve el puente plegado del **Tayga 6455B Bridgelayer** y del **Vostok MU97 Ant Bridgelayer** (Restaurado y Oxidado).
- La animación empieza **en pausa** para gastar menos recursos. El botón ▶ la pone en marcha.
- Se quita el botón de encuadrar de arriba a la derecha (**Encuadrar** sigue abajo). El botón ▶ / ❚❚ es más grande y tiene el aspecto del resto de botones.

### English

#### New: level check (#23)
- Arrows on the front and rear sides of the vehicle in the 3D viewer: **green** when it is level front to rear, **red** when it is not, with the angle in degrees.
- The dimensions bar shows **Level (front-rear)**, for example `Nose up · 0.6° · front +60 mm`, so you know which end to raise or lower and by how much.
- It compares with the factory vehicle, taking the front and rear suspension heights and wheel sizes into account. Under 0.1° counts as level.

#### New: delete from My modifications
- Every vehicle, integrated mod or imported recipe has a **Delete** button, and every change a bin icon. Before, you could only disable or restore them.
- After **Check**, the new **Delete what no longer exists from the recipe** button removes vehicles or settings the game no longer has.
- Game files are not changed, and a copy of the recipe is saved first in `Documents\RoadCraft_copias_pak\Mis_modificaciones`.

#### 3D viewer
- The folded bridge of the **Tayga 6455B Bridgelayer** and the **Vostok MU97 Ant Bridgelayer** (Restored and Rusty) is now shown.
- The animation starts **paused** to save resources. The ▶ button starts it.
- The top-right fit button is gone (**Fit** stays at the bottom). The ▶ / ❚❚ button is larger and matches the other buttons.

## 7.5.0

### Español

- Nuevo **Velocímetro** (botón «Velocímetro · F10» en la barra superior, o Herramientas en la Biblioteca): velocímetro y cuentarrevoluciones encima del juego, también con la cámara exterior. Leen los mismos datos que el salpicadero de la cabina.
- Velocímetro con escala única de 0 a 120 km/h; el cuentarrevoluciones se ajusta al motor de cada vehículo (zona roja).
- Se ocultan al pulsar **Tab** (mapa, vehículos, misiones) o **Esc** (menú del juego) y vuelven solos al acelerar o mover el vehículo. F10 también los vuelve a mostrar. Al cambiar de vehículo no aparecen hasta que el nuevo arranca de verdad.
- Ocho estilos: placa de cabina, relojes sueltos, clásico crema, industrial, militar, deportivo carbono (con luces de cambio), digital LCD y HUD mínimo. Tamaño, opacidad y tecla para mostrar u ocultar (F10 por defecto).
- El estilo también se cambia dentro del juego: tecla para mover (F11) y luego las flechas ← →. Se guarda solo.
- Tecla para mover (F11 por defecto): dentro del juego se arrastran con el ratón sin salir de la pantalla del juego y la rueda cambia el tamaño. También «Colocar en pantalla» en el panel.
- Necesita RoadCraft en «Ventana sin bordes». Aparecen al conducir con el motor encendido.
- Botón «Ruedas y neumáticos» con texto oscuro: ahora se lee bien.
- **Mantener lo del juego** (issue #19): si cambias a mano un `.cls` y eliges «Mantener lo del juego», tus valores pasan a la receta. Antes la receta guardaba los anteriores y los volvía a escribir al aplicar o al instalar o quitar un mod. Lo que ya no está en el juego se desactiva en la receta (no se borra) y se guarda una copia de la receta.
- **Caja de cambios** (issue #18): al cambiar la velocidad de una marcha, las velocidades de cambio se redondean a 0,1 km/h (26,3 en vez de 26,315789…). Nuevos ajustes «Nª marcha · velocidad mínima / máxima» para escribirlas a mano (la mínima tiene que ser menor que la máxima).
- **Tracción por eje** (issue #17): nuevo ajuste «Tracción · eje N» en Tracción, con «Siempre con tracción» (`defaults`), «Solo con la tracción total» (`full`) y «Sin tracción» (`none`). Para que un vehículo sin tracción total lleve tracción delante, usa «Siempre con tracción». Si al eje le falta el ajuste, se añade al guardar.
- **Ruedas** (issue #20): las flechas de los campos numéricos del editor de ruedas suben y bajan en pasos adecuados (radio, llanta y ancho de agarre de 0,01 en 0,01; masa de 10 en 10; agarre por terreno de 0,05 en 0,05). Antes saltaban de 1 en 1.
- **Desplegables** con el estilo del programa: lista oscura con buen contraste y latón al pasar el ratón (antes, lista clara con el azul de Windows).
- **Rueda doble** (issue #17): al elegir otro neumático se copia también si es doble o no (`isDoubleTire`), y hay una casilla «Rueda doble» en cada rueda que lo admite. Antes una rueda simple puesta en el sitio de una doble salía doble.

### English

- New **Speedometer** (“Speedometer · F10” button in the top bar, or Tools in the Library): speedometer and tachometer on top of the game, also with the outside camera. They read the same data as the cockpit dashboard.
- The scale adapts to each vehicle: top speed of its last gear and maximum engine RPM (red zone).
- Eight styles: cockpit plate, loose gauges, classic cream, industrial, military, carbon sport (with shift lights), digital LCD and minimal HUD. Size, opacity and show/hide key (F10 by default).
- The style can also be changed in game: move key (F11), then the ← → arrows. It is saved automatically.
- Move key (F11 by default): drag them inside the game screen; the wheel changes the size. Speedometer 0–120 km/h. They hide when you press Tab (map, vehicles, missions) or Esc (game menu) and come back as soon as you accelerate or the vehicle moves; F10 also shows them again.
- RoadCraft must be in “Borderless window”. They appear while driving with the engine on.
- “Wheels and tyres” button with dark text, now easy to read.
- **Keep current game files** (issue #19): if you edit a `.cls` by hand and choose “Keep current game files”, your values go into the recipe. Before, the recipe kept the old values and wrote them again when applying or when installing or removing a mod. Settings that are no longer in the game are disabled in the recipe (not deleted), and a copy of the recipe is saved.
- **Gearbox** (issue #18): when you change a gear speed, the shift speeds are rounded to 0.1 km/h (26.3 instead of 26.315789…). New “Gear N · minimum / maximum speed” settings let you type them yourself (minimum must be lower than maximum).
- **Drive per axle** (issue #17): new “Drive · axle N” setting under Drivetrain, with “Always driven” (`defaults`), “Only with all-wheel drive” (`full`) and “Not driven” (`none`). To drive the front axle of a vehicle without AWD, use “Always driven”. If the axle has no such setting, it is added when you save.
- **Wheels** (issue #20): the arrows of the number fields in the wheel editor now step sensibly (radius, rim radius and grip width by 0.01; mass by 10; grip per terrain by 0.05). They used to jump by 1.
- **Drop-down lists** now match the app: dark list with good contrast and brass on hover (before, a light list with the Windows blue).
- **Double tyre** (issue #17): picking another tyre also copies whether it is double (`isDoubleTire`), and each wheel that supports it has a “Double tyre” checkbox. Before, a single tyre put in place of a double one showed up doubled.

## 7.4.2

### Español

- «Mis modificaciones»: «Limpiar ajustes fuera de rango» solo aparece si de verdad hay valores fuera de rango y el modo sin límites está apagado. Antes salía siempre en la comprobación.
- Con el modo sin límites activo, en su lugar se muestra un aviso con cuántos valores están fuera del rango habitual.

### English

- My modifications: “Remove out-of-range settings” only appears when there really are out-of-range values and no-limits mode is off. It used to appear on every check.
- With no-limits mode on, a note shows how many values are outside the usual range instead.

## 7.4.1

### Español

- Arena infinita: ya se puede escribir un nivel personalizado (antes la ventana lo borraba al refrescarse). Intro o salir del campo lo aplica; Esc lo deshace.
- El deslizador de arena ya no salta mientras se arrastra despacio, y los botones −/+ no pierden clics.
- Mientras se aplica un cambio de arena pone «Aplicando…» en lugar de «Guardando paquete…».
- El botón «Modelo 3D / Carátula original» es verde y lleva icono, para que se vea mejor.

### English

- Infinite sand: a custom level can now be typed (the window used to erase it when refreshing). Enter or leaving the field applies it; Esc cancels.
- The sand slider no longer jumps while dragging slowly, and the −/+ buttons no longer miss clicks.
- While a sand change is applied it says “Applying…” instead of “Saving package…”.
- The “3D model / Original cover” button is green with an icon, so it stands out.

## 7.4.0

### Español

- Restaurar (issue #9): «Original» y «Restaurar todo el original» usan los valores de fábrica que Roadforge guarda de cada vehículo. Ya no se pide elegir ningún archivo ni carpeta. En «Mis modificaciones», «Restaurar vehículo» funciona igual.
- Copia de fábrica automática: la primera vez que Roadforge encuentra el juego sin cambios (o una copia original anterior), guarda una copia verificada en `RoadCraft_copias_pak\Fabrica`. «Restaurar el original» la usa sola. Su estado se ve en Ajustes.
- Un ajuste que vuelve a su valor de antes desaparece de «Mis modificaciones».
- Rendimiento (issue #10): el visor 3D dibuja a 30 fps mientras se anima, a unos 4 fps en reposo y a tope solo mientras mueves la cámara. El visor de ruedas va a 30 fps.
- Opción en Ajustes para abrir los vehículos con la portada; el modelo 3D se carga solo al pulsar «Modelo 3D».
- Bandeja del sistema: «Al minimizar, ir a la bandeja» e «Ir a la bandeja ahora». En la bandeja Roadforge no dibuja nada y la arena infinita sigue funcionando con F9. Menú del icono: abrir, arena infinita on/off y salir.
- Barra superior (issue #11): si la ventana es estrecha, se compacta sola (iconos, píldoras cortas, sin logo).
- Arena infinita (issue #12): nivel personalizado con deslizador fino, botones −/+ de 0,05, flechas del teclado y campo para escribir el valor.

### English

- Restore (issue #9): “Original” and “Restore all original” use the factory values Roadforge stores for each vehicle. No file or folder has to be chosen any more. “Restore vehicle” in My modifications works the same way.
- Automatic factory copy: the first time Roadforge finds the unmodified game (or an earlier original copy), it saves a verified copy in `RoadCraft_copias_pak\Fabrica`. “Restore original” uses it automatically. Its status is shown in Settings.
- A setting that goes back to its previous value disappears from My modifications.
- Performance (issue #10): the 3D view draws at 30 fps while animating, about 4 fps when idle and full speed only while you move the camera. The wheel viewer runs at 30 fps.
- Settings option to open vehicles with the cover; the 3D model only loads when you click “3D model”.
- System tray: “Minimize to tray” and “Send to tray now”. In the tray Roadforge draws nothing and infinite sand keeps working with F9. Tray menu: open, infinite sand on/off and quit.
- Top bar (issue #11): when the window is narrow it compacts itself (icons, short pills, no logo).
- Infinite sand (issue #12): custom level with a fine slider, −/+ buttons in 0.05 steps, arrow keys and a field to type the value.

## 7.3.3

### Español

- Partidas: los objetivos se cuentan como en el juego (completados, secundarios y peticiones de infraestructura).
- Partidas: cada edificio muestra el estado de su objetivo (terminado, en curso o pendiente); solo «Descubierto» es editable.
- Arena infinita: opción «Arena sin peso» (la caja llena pesa un 5 %), para que los volquetes de orugas giren sin problemas.
- El ángulo de giro por eje nunca se ofrece en vehículos de orugas.

### English

- Save games: objectives are counted as in the game (completed, side objectives and infrastructure requests).
- Save games: each building shows its objective status (done, in progress or pending); only “Discovered” is editable.
- Infinite sand: “Weightless sand” option (a full bed weighs 5%), so tracked dump trucks can turn freely.
- Steering angle per axle is never offered on tracked vehicles.

## 7.3.2

### Español

- Ángulo de giro por eje: los ejes se numeran de delante hacia atrás (delantero, centrales, trasero y después remolque), con su nombre en el idioma del programa.

### English

- Steering angle per axle: axles are numbered from front to back (front, middle, rear, then trailer), named in the program language.

## 7.3.1

### Español

- Depósito de reserva editable (capacidad y reserva infinita) en los vehículos que lo tienen, como el Tuz Scout y el Wayfarer (issue #7).
- Pestaña «Agua» nueva: altura del punto de inundación, nivel del aviso, tiempo hasta inundarse y altura del aviso en cabina (experimental).
- Ángulo de giro por eje, también en ejes que no giraban; los valores negativos giran al contrario (experimental, issue #7).

### English

- Editable reserve tank (capacity and infinite reserve) on vehicles that have one, such as the Tuz Scout and the Wayfarer (issue #7).
- New “Water” tab: flood check height, warning level, time to flood and cockpit warning height (experimental).
- Steering angle per axle, including axles that did not steer; negative values turn the opposite way (experimental, issue #7).

## 7.3.0

### Español

- Roadforge arranca en inglés por defecto. Si ya tenías un idioma elegido, se conserva.
- Selector de idioma EN / ES en la barra superior.
- El tema «Hangar acero» se llama «Steel Hangar» en inglés.
- Al cambiar el depósito de combustible, el combustible inicial cambia en la misma proporción y nunca supera el máximo (issue #7).
- Modo sin límites (Ajustes, desactivado de fábrica): permite valores fuera de los límites del editor, que se marcan en naranja. Las recetas guardadas con él lo indican al importarlas.
- Partidas: los edificios de cada mapa se pueden marcar como descubiertos o terminados (experimental, con copia de la partida al guardar).

### English

- Roadforge now starts in English by default. A language you already chose is kept.
- EN / ES language switch in the top bar.
- The “Hangar acero” theme is called “Steel Hangar” in English.
- Changing the fuel tank capacity now scales the starting fuel in the same proportion, never above the maximum (issue #7).
- No-limits mode (Settings, off by default): allows values outside the editor limits, shown in orange. Recipes saved with it say so when imported.
- Save games: map buildings can be marked as discovered or done (experimental, the save is backed up first).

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
