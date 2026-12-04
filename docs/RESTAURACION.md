# Recuperar ROADCRAFT después de aplicar ajustes anteriores

[English](#recover-roadcraft-after-applying-earlier-adjustments)

Esta guía es para quien pulsó **Aplicar al juego**, guardó cambios en la ficha de un vehículo o instaló un mod que volvió a aplicar una receta de Roadforge. Las publicaciones anteriores 7.0.6 y 7.0.7 incluían una receta de ejemplo con modificaciones activadas. La actualización corrige el origen de los límites y empieza sin recetas precargadas en instalaciones nuevas. Actualizar Roadforge no revierte cambios que ya están escritos en ROADCRAFT.

## Recuperar los archivos del juego

1. **Cierra ROADCRAFT y Roadforge.** Si quieres conservar la receta que tienes ahora, expórtala desde **Mis modificaciones → Exportar** antes de cerrar Roadforge y guarda el JSON fuera de la carpeta del juego. Copia también tus partidas `CompleteSave` y cualquier mod o archivo modificado que quieras conservar. Mantén esas copias aparte.
2. **Recupera el juego desde Steam.** En tu biblioteca, abre **ROADCRAFT → Propiedades → Archivos instalados → Verificar integridad de los archivos del juego**. Steam puede reemplazar archivos modificados, incluidos los cambios de mods en los archivos originales. Para este error, evita usar la última copia de Roadforge a ciegas. Esa copia podría contener los ajustes anteriores. [Guía de Steam](https://help.steampowered.com/en/faqs/view/0C48-FCBD-DA71-93EB)
3. **Abre ROADCRAFT desde Steam y prueba el vehículo.** Comprueba que funciona antes de reinstalar mods o aplicar una receta. Si el problema continúa con los archivos verificados, anota la versión del juego, el vehículo, la variante y el síntoma para el [issue del Step Pike](https://github.com/KillNagaThul/Roadforge/issues/2).

## Volver a usar Roadforge

1. Descarga [Roadforge 7.0.7 corregido](https://github.com/KillNagaThul/Roadforge/releases/tag/V7.0.7-r1) e instálalo con el juego y el editor cerrados.
2. Abre **Mis modificaciones**. Si reinstalaste en el mismo ordenador, pueden aparecer entradas que quedaron en tu receta local. Verlas en la lista no significa que estén aplicadas al juego. Si no reconoces una entrada, desmárcala antes de aplicar cambios. Si quieres empezar con la lista vacía, desmarca todos los grupos antes de crear tus ajustes nuevos. Conserva el JSON exportado para recuperar más adelante solo lo que reconozcas.
3. Pulsa **Comprobar** con el juego cerrado y revisa el resultado. Corrige o desactiva los ajustes fuera de rango o incompatibles. Pulsa **Aplicar al juego** solo cuando hayas revisado la selección. Los valores que la ficha llama «Original» vienen de la referencia del juego usada en esta publicación. Una actualización de ROADCRAFT puede requerir una referencia nueva.

## Recover ROADCRAFT after applying earlier adjustments

Use this guide if you clicked **Apply to game**, saved a vehicle adjustment, or installed a mod that reapplied a Roadforge recipe. Earlier 7.0.6 and 7.0.7 releases included a sample recipe with changes enabled. The corrected installer starts with an empty list on a fresh install. Updating Roadforge does not undo changes already written to the game.

1. **Back up your changes and close both apps.** Export any recipe you want to keep from **My modifications → Export**. Keep the JSON outside the game folder, and make separate copies of any `CompleteSave` files, mods or modified files you want to keep.
2. In Steam, open **ROADCRAFT → Properties → Installed Files → Verify integrity of game files**. Steam may replace modified game files. A Roadforge backup created after the affected changes may still contain them. [Steam Support](https://help.steampowered.com/en/faqs/view/0C48-FCBD-DA71-93EB)
3. Launch ROADCRAFT from Steam and test the vehicle before restoring mods or applying a recipe. If the problem persists with verified files, report your game version, vehicle variant and symptoms in the [Step Pike issue](https://github.com/KillNagaThul/Roadforge/issues/2).
4. With the game and editor closed, install [the corrected Roadforge 7.0.7 release](https://github.com/KillNagaThul/Roadforge/releases/tag/V7.0.7-r1). Existing local recipes may still show entries from the old installation. Review the list in **My modifications** and clear the checkbox for any change you do not recognize.
5. Keep the game closed and click **Check**. Fix or disable out-of-range or incompatible changes before clicking **Apply to game**. The factory reference belongs to the game files used for this release. A ROADCRAFT update may require a new reference.
