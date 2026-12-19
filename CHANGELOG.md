# Cambios / Changelog

## 8.0.0

### Español

- **Cada ajuste explica qué es y en qué unidad está.** Todo el inspector tiene una descripción nueva, comprobada con los scripts del propio juego. Por ejemplo:
  - **Consumo de combustible**: son **litros por segundo mientras pisas el acelerador** (no por cada 100 km). Al ralentí gasta la mitad; la tracción total, la marcha atrás y la marcha baja lo multiplican.
  - **Marchas**: el valor es el **giro máximo de las ruedas** (unidad del juego), no km/h. Debajo de cada marcha se muestran los km/h en los que la usa el cambio automático, y en la última, el tope del velocímetro.
  - **Marcha alta (H) y marcha baja (L)**: marchas fijas que eliges en el juego, fuera del cambio automático.
  - **Fuerza del motor**: ya no pone «N·m» (es una unidad del juego); más fuerza no da más velocidad punta.
  - **Esperas de la caja de cambios**, **dirección**, **dureza** y **amortiguación** de la suspensión, **tracción total** y **bloqueo diferencial**, con su explicación.
- **Dato práctico bajo los ajustes**: autonomía con el depósito lleno (acelerando y al ralentí), litros por minuto y km/h de cada marcha. Se recalculan mientras cambias los valores.
- **Diferencia en su unidad y en porcentaje** en todo el inspector, p. ej. «+75 L (+25 %)» o «+16 m (+400 %)» (issue #40).
- **Rodillos** (issue #40): «Ancho de aplanado» (la franja que alisa) y «Ancho de compactado» (la que deja terminada) con nombres propios. En las topadoras el primero se llama «Ancho de la pala».
- **Suspensión** (issue #41): aviso de que en los vehículos con suspensión por eje cada rueda usa la de su eje; si todas usan la delantera, se indica que no hay altura trasera aparte.
- **Dificultad de la partida** (issue #43): nueva pestaña «Dificultad» en Partidas con las opciones que el juego pide al crear la partida (combustible, coste del combustible, convoyes, economía, puentes, evacuación, canteras, coste de vehículos y consumo de hormigón), con lo que hace cada nivel. Se guarda en la partida con copia de seguridad.
- **Cisterna de combustible de la tienda** (issue #42): en «Mis modificaciones», «Tienda · cisterna de combustible» cambia la capacidad (de fábrica 1.500 L), la hace infinita y cambia los precios de compra (4.000 $) y venta (500 $) en las tiendas de todos los mapas. Se vuelve a aplicar si el juego se actualiza.
- **Arreglo**: «Restaurar ruedas originales» estaba desactivado en los vehículos cuyas ruedas se cambiaron con otra versión o desde una receta. Ahora restaura desde la copia de fábrica del juego que guarda Roadforge.
- Interfaz en inglés: «tire» en todos los textos de ruedas.

### English

- **Every setting explains what it is and its unit.** The whole inspector has new descriptions, checked against the game's own scripts. For example:
  - **Fuel consumption**: **litres per second while you press the accelerator** (not per 100 km). Idling uses half; all-wheel drive, reverse and low gear multiply it.
  - **Gears**: the value is the **maximum wheel spin** (game unit), not km/h. Under each gear you see the km/h range the automatic gearbox uses it for, and on the last one, the top of the speedometer.
  - **High gear (H) and low gear (L)**: fixed gears you pick in game, outside the automatic gearbox.
  - **Engine torque**: no longer says "N·m" (it is a game unit); more torque does not raise top speed.
  - **Gearbox waits**, **steering**, suspension **stiffness** and **damping**, **all-wheel drive** and **differential lock**, all explained.
- **Practical figure under the settings**: full-tank range (accelerating and idling), litres per minute and km/h per gear. They update while you change values.
- **Difference in its unit and as a percentage** across the inspector, e.g. "+75 L (+25 %)" or "+16 m (+400 %)" (issue #40).
- **Rollers** (issue #40): "Flattening width" (the strip it smooths) and "Compaction width" (the strip it finishes) now have their own names. On dozers the first one is "Blade width".
- **Suspension** (issue #41): note that on vehicles with per-axle suspension each wheel uses its axle's; if every wheel uses the front one, it says there is no separate rear height.
- **Save game difficulty** (issue #43): new "Difficulty" tab in Save games with the options the game asks for when you start a game (fuel, fuel cost, convoys, economy, bridges, evacuation, quarries, vehicle cost and concrete consumption), with what each level does. Saved into the save with a backup.
- **Shop fuel cistern** (issue #42): in My modifications, "Shop · fuel cistern" changes the capacity (factory 1,500 L), makes it infinite and changes the purchase ($4,000) and sale ($500) prices in every map shop. It is re-applied after a game update.
- **Fix**: "Restore original wheels" was disabled on vehicles whose wheels were changed with another version or from a recipe. It now restores from the game's factory copy that Roadforge keeps.
- English interface: "tire" in every wheel text.

## 7.6.0

### Español

- **Sonido de la arena infinita** (issue #32): en la ventana Arena infinita, «Sonido al pulsar F9» deja elegir entre la voz de siempre, **dos tonos** (dos notas que suben al activarla y bajan al desactivarla) o sin sonido. Los tonos los genera `rf-tono.exe` en memoria, sin archivos de audio.
- **Las secciones del inspector se pueden plegar** (issue #33): al pulsar otra vez el título de una sección abierta, se cierra.
- **Poco / Medio / Alto ya no suben la lista** (issue #34): el inspector se queda donde estaba al pulsar esos botones.
- **Lanzar RoadCraft** (issue #31): botón amarillo en la barra superior (sustituye al indicador «RoadCraft cerrado»; el punto se pone verde con el juego abierto), en Ajustes y en el menú de la bandeja. Abre el juego (por Steam si está instalado ahí) y pasa Roadforge a la bandeja con la arena infinita y el velocímetro listos.
- **Arrancar en la bandeja** (issue #31): opción en Ajustes › Bandeja del sistema. Roadforge no se abre solo con Windows ni con el juego, para no gastar recursos cuando no se juega.
- Desplegables oscuros también en la ventana Arena infinita.
- **Enlazar marchas** (issue #35): en Caja de cambios, al cambiar la velocidad mínima de una marcha la máxima de la anterior toma el mismo valor, y al revés. Activado de serie; se puede desactivar para editar cada marcha suelta.

### English

- **Infinite sand sound** (issue #32): in the Infinite sand window, "Sound when pressing F9" lets you pick the usual voice, **two tones** (two notes going up when enabled and down when disabled) or no sound. The tones are made in memory by `rf-tono.exe`, with no audio files.
- **Inspector sections can be collapsed** (issue #33): clicking the title of an open section again closes it.
- **Low / Medium / High no longer scroll the list to the top** (issue #34): the inspector stays where it was.
- **Launch RoadCraft** (issue #31): yellow button in the top bar (replaces the "RoadCraft closed" indicator; its dot turns green while the game is running), in Settings and in the tray menu. It opens the game (through Steam if installed there) and sends Roadforge to the tray with infinite sand and the speedometer ready.
- **Start in the tray** (issue #31): option in Settings › System tray. Roadforge does not start by itself with Windows or with the game, so it uses nothing when you are not playing.
- Dark drop-down lists in the Infinite sand window too.
- **Link gears** (issue #35): in Gearbox, changing a gear's minimum speed sets the previous gear's maximum to the same value, and the other way round. On by default; turn it off to edit each gear separately.

## 7.5.5

### Español

- **Tamaño y posición de la ventana** (issue #29): si cambias el tamaño de Roadforge y lo mueves por la pantalla, al volver de la bandeja se queda siempre igual, aunque lo mandes a la bandeja muchas veces. En la 7.5.4 volvía a veces con 1280 × 800 en la esquina.

### English

- **Window size and position** (issue #29): if you resize Roadforge and move it on the screen, it always comes back the same from the tray, however many times you send it there. In 7.5.4 it sometimes came back at 1280 × 800 in the corner.

## 7.5.4

### Español

- **Tamaño de la ventana** (issue #29): Roadforge se abre siempre maximizado. Al volver de la bandeja del sistema recupera el tamaño que tenía antes de ocultarse: maximizado si lo estaba, o con el mismo tamaño y posición si lo habías cambiado. Antes volvía siempre con un tamaño pequeño fijo y había que agrandarlo.

### English

- **Window size** (issue #29): Roadforge always opens maximized. When it comes back from the system tray it keeps the size it had before it was hidden: maximized if it was, or the same size and position if you had changed them. It used to come back at a small fixed size that you had to enlarge.

## 7.5.3

### Español

- **Suspensión sin ajustes repetidos**: en los vehículos con suspensión por ejes (ZIKZ 605E y 612C, EPEC HWC945, Voron 3327, Mule T1, Tuz 119 Lynx, Vostok TK53, Mtk 2006, Aramatsu Forester Neo y Bowhead; 32 configuraciones con variantes) ya no salen la altura, la fuerza y la amortiguación del bloque antiguo `suspensionSet`. El juego no lo lee: cada rueda está conectada a la suspensión por ejes. Antes aparecían dos «Altura de suspensión delantera» y solo una hacía algo en el juego.
- El visor 3D y la nivelación siguen ahora a la altura que sí usa el juego (antes seguían a la del bloque antiguo).
- **Suspensión del remolque** (nuevo): altura, fuerza y amortiguación del remolque en el ZIKZ 605E Heavy Transporter y Mobile Scalper, Derry Longhorn HH Heavy Hauler y Tuz 119 Lynx Scout con remolque (dos remolques: «remolque 1» y «remolque 2»). Solo aparecen los valores que el vehículo trae de fábrica (el ZIKZ oxidado no trae altura del remolque).

### English

- **Suspension without duplicate settings**: on vehicles with per-axle suspension (ZIKZ 605E and 612C, EPEC HWC945, Voron 3327, Mule T1, Tuz 119 Lynx, Vostok TK53, Mtk 2006, Aramatsu Forester Neo and Bowhead; 32 configurations including variants) the height, strength and damping of the old `suspensionSet` block are no longer shown. The game does not read it: every wheel is linked to the per-axle suspension. There used to be two “Front suspension height” settings and only one did anything in game.
- The 3D viewer and the levelling now follow the height the game really uses (they used to follow the old block).
- **Trailer suspension** (new): trailer height, strength and damping on the ZIKZ 605E Heavy Transporter and Mobile Scalper, Derry Longhorn HH Heavy Hauler and Tuz 119 Lynx Scout with trailer (two trailers: “trailer 1” and “trailer 2”). Only the values the vehicle has from the factory are shown (the rusty ZIKZ has no trailer height).

## 7.5.2

### Español

- **Separación de ruedas por eje** (Suspensión): nuevo ajuste «Separación de ruedas · eje N» en metros. Positivo separa las ruedas hacia fuera y negativo las junta, igual por los dos lados. Más separación da más estabilidad y evita que las ruedas grandes choquen con la carrocería, pero el vehículo es más ancho. Poco / Medio / Alto = 0,1 / 0,2 / 0,3 m; rango habitual de −0,3 a 0,5 m, libre con el modo sin límites. Usa el mismo ajuste que el juego en el Step Pike (`offset` de cada rueda). En los ejes que no lo tenían se añade al guardar. Sale en 136 de 207 vehículos (variantes incluidas), también en el ZIKZ 605E (9 ejes) y en los que nombran las ruedas FL/FR/RL/RR (Baikal 5916, Mtk Proseka 200, Kronenwerk L34). No aparece en vehículos de orugas, apisonadoras de rodillo ni grúas sobre raíles o fijas.
- Se ve en directo en el visor 3D (las ruedas se mueven y el ancho total de las cotas cambia) y se guarda en «Mis modificaciones», así que se vuelve a aplicar si el juego se actualiza. «Restaurar vehículo» lo devuelve al valor de fábrica. Al guardar, el visor vuelve a cargar el vehículo con la separación nueva.
- Probado en el juego con el Wayfarer OFT96 TS T Crane Flatbed (+20 cm por lado en los 4 ejes).

### English

- **Wheel track per axle** (Suspension): new “Wheel track · axle N” setting in metres. Positive moves the wheels outwards and negative inwards, the same on both sides. A wider track gives more stability and keeps big wheels from hitting the body, but the vehicle gets wider. Low / Medium / High = 0.1 / 0.2 / 0.3 m; usual range −0.3 to 0.5 m, free with no-limits mode. It uses the same setting the game uses on the Step Pike (each wheel's `offset`). Axles that did not have it get it added when you save. Available on 136 of 207 vehicles (variants included), including the ZIKZ 605E (9 axles) and vehicles whose wheels are named FL/FR/RL/RR (Baikal 5916, Mtk Proseka 200, Kronenwerk L34). Not shown on tracked vehicles, drum rollers or rail-mounted and stationary cranes.
- It shows live in the 3D viewer (the wheels move and the overall width changes) and is stored in My modifications, so it is re-applied after a game update. “Restore vehicle” puts the factory value back. After saving, the viewer reloads the vehicle with the new track.
- Tested in game with the Wayfarer OFT96 TS T Crane Flatbed (+20 cm per side on all 4 axles).

## 7.5.1

### Español

- **Visor 3D · lanzapuentes**: ahora se dibuja el puente plegado del Tayga 6455B Bridgelayer y de los Vostok MU97 Ant Bridgelayer (Restaurado y Oxidado). El puente es otro objeto del juego que se engancha al brazo; antes el visor solo cargaba el camión.
- **Visor 3D**: la animación empieza en pausa para gastar menos recursos. El botón ▶ la pone en marcha y se recuerda mientras Roadforge siga abierto.
- **Visor 3D**: se quita el botón de encuadrar de arriba a la derecha (sigue «Encuadrar» abajo). El botón ▶ / ❚❚ es más grande y tiene el mismo aspecto que «Perspectiva 3D».
- **Mis modificaciones · Borrar**: cada vehículo, mod integrado o receta importada tiene un botón «Borrar», y cada cambio una papelera. Se quita de la receta (antes solo se podía desactivar o restaurar). No toca los archivos del juego y antes guarda una copia de la receta en `Documentos\RoadCraft_copias_pak\Mis_modificaciones`.
- **Mis modificaciones · Comprobar**: nuevo botón «Borrar de la receta lo que ya no existe» para los vehículos o ajustes que el juego ya no tiene.
- **Nivelación** (issue #23): flechas a los lados del vehículo en el visor, verdes si queda nivelado de delante a detrás y rojas si no, con los grados. En la barra de cotas, «Nivelación (delante-detrás)»: por ejemplo «Morro arriba · 0,6° · delante +60 mm». Se compara con el vehículo de fábrica (alturas de suspensión y tamaño de ruedas delante y detrás); se considera nivelado por debajo de 0,1°. Las flechas salen con las cotas activadas o cuando hay cambios.

### English

- **3D viewer · bridge layers**: the folded bridge of the Tayga 6455B Bridgelayer and the Vostok MU97 Ant Bridgelayer (Restored and Rusty) is now drawn. The bridge is a separate game object attached to the arm; the viewer used to load only the truck.
- **3D viewer**: the animation starts paused to save resources. The ▶ button starts it, and the choice is kept while Roadforge stays open.
- **3D viewer**: the top-right fit button is gone (“Fit” stays at the bottom). The ▶ / ❚❚ button is larger and matches “3D perspective”.
- **My modifications · Delete**: every vehicle, integrated mod or imported recipe has a “Delete” button, and every change a bin icon. It is removed from the recipe (before, you could only disable or restore it). Game files are not changed, and a copy of the recipe is saved first in `Documents\RoadCraft_copias_pak\Mis_modificaciones`.
- **My modifications · Check**: new “Delete what no longer exists from the recipe” button for vehicles or settings the game no longer has.
- **Level check** (issue #23): arrows on both sides of the vehicle in the viewer, green when it is level front to rear and red when it is not, with the angle. The dimensions bar shows “Level (front-rear)”, e.g. “Nose up · 0.6° · front +60 mm”. It compares with the factory vehicle (front and rear suspension heights and wheel sizes); under 0.1° counts as level. The arrows show when dimensions are on or when something has changed.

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
