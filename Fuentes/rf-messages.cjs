'use strict';

const exact = {
  'El mod cambió fuera de Roadforge. Se conserva el PAK actual.': 'The mod changed outside Roadforge. The current PAK was preserved.',
  'El archivo del vehículo quedaría mal formado.': 'The vehicle file would be malformed.',
  'La personalización guardada pertenece a otra versión del mod.': 'The saved customization belongs to a different mod version.',
  'La copia de los ajustes del mod no coincide.': 'The saved mod customization could not be verified.',
  "No se pudo verificar la copia del PAK.": "The PAK backup could not be verified.",
  "No se pudo verificar el PAK con el mod.": "The PAK containing the mod could not be verified.",
  "El PAK cambió durante la operación. Vuelve a intentarlo.": "The PAK changed during the operation. Try again.",
  "El ZIP no contiene un mod completo de vehículo.": "The ZIP does not contain a complete vehicle mod.",
  "Ya hay un mod instalado que modifica estos mismos archivos. Desactívalo primero.": "An installed mod modifies these files. Disable it first.",
  "Falta una entrada del vehículo en el PAK de esta versión del juego.": "A required vehicle entry is missing from this game version.",
  "El mod ya está incorporado en el PAK. Restaura primero una copia original para poder retirarlo.": "The mod is already present in the PAK. Restore a factory copy before enabling it here.",
  "Elige la carpeta de RoadCraft donde se activó este mod.": "Choose the RoadCraft folder where this mod was enabled.",
  "Los archivos del mod cambiaron desde su activación. Se conserva el PAK actual.": "The mod files changed since activation. The current PAK was preserved.",
  "La copia original del vehículo no coincide. Se conserva el PAK actual.": "The vehicle backup could not be verified. The current PAK was preserved.",
  "Desactiva el mod de vehículo para aplicar estos ajustes.": "Disable the vehicle mod before applying these settings.",
  "Importa el mod y actívalo desde la lista de mods guardados.": "Import the mod and enable it from the saved mods list.",
  'Espera a que termine la operación en curso.': 'Wait for the current operation to finish.',
  'No encuentro la carpeta de RoadCraft.': 'The RoadCraft folder was not found.',
  'No encuentro ese archivo.': 'That file was not found.',
  'Ese mod ya no está en la lista.': 'That mod is no longer in the list.',
  'Para desactivar el mod hace falta su .zip (para poder volver a activarlo). No se ha cambiado nada.': 'The original ZIP is required to disable the mod so it can be enabled again. No changes were made.',
  'Enlace no permitido.': 'Link not allowed.',
  'la comprobación del pak no coincidió': 'The PAK verification did not match',
  'RoadCraft está abierto. Ciérralo y vuelve a intentarlo.': 'RoadCraft is running. Close it and try again.',
  'El archivo no es un .zip válido (o está a medio descargar).': 'The file is not a valid ZIP or its download is incomplete.',
  'Formato de zip no reconocido.': 'ZIP format not recognized.',
  'El índice del zip está dañado.': 'The ZIP index is damaged.',
  'El zip tiene contraseña; no se puede instalar desde aquí.': 'This ZIP is password-protected and cannot be installed here.',
  'Este mod no trae la carpeta "root" del juego ni archivos para meter dentro de un pak ("pak_contents" o "ADD_TO_..."), así que no sé dónde va. Instálalo siguiendo las instrucciones de su autor.': 'This mod contains neither the game\'s "root" folder nor files to add to a PAK ("pak_contents" or "ADD_TO_..."). Follow the author\'s installation instructions.',
  'La carpeta "root" del mod está vacía.': 'The mod\'s "root" folder is empty.',
  'No encuentro la carpeta de RoadCraft. Pulsa "Cambiar carpeta" en Mis modificaciones.': 'The RoadCraft folder was not found. Click "Change folder" in My modifications.',
  'El juego se ha actualizado o se han verificado sus archivos, así que el mod ya no está instalado. Usa "Quitar de la lista".': 'The game was updated or its files were verified, so the mod is no longer installed. Use "Remove from list".',
  'La copia de seguridad no se completó.': 'The backup did not complete.',
  'No hay copias guardadas. Usa Steam: Propiedades > Archivos instalados > Verificar integridad.': 'No backups are available. In Steam, go to Properties > Installed Files > Verify integrity.',
  'El archivo no parece un pak válido.': 'The file does not appear to be a valid PAK.',
  'Índice del pak dañado.': 'The PAK index is damaged.',
  'Archivo demasiado grande dentro del pak.': 'A file inside the PAK is too large.',
  'Pak sin formato extendido demasiado grande.': 'The PAK is too large for the standard format.',
  'No es una receta de RoadCraft Suite Studio.': 'This is not a RoadCraft Suite Studio recipe.',
  'La comprobación del pak nuevo falló; no se ha cambiado nada.': 'The new PAK failed verification. No changes were made.',
  'El pak nuevo no tiene las mismas entradas; no se ha cambiado nada.': 'The new PAK does not contain the same entries. No changes were made.',
  'Copia de seguridad de los archivos del juego…': 'Backing up the game files…',
  'Colocando los archivos en el juego…': 'Installing the files in the game…',
  'Añadiendo los archivos del mod dentro del juego…': 'Adding the mod files to the game…',
  'Volviendo a aplicar tus modificaciones…': 'Reapplying your modifications…',
  'Devolviendo los archivos originales…': 'Restoring the original files…',
  'Devolviendo los archivos originales dentro del juego…': 'Restoring the original files inside the game…',
  'Comprobando tus modificaciones…': 'Checking your modifications…',
  'Hecho': 'Done',
};

const patterns = [
  [/^Descomprimiendo ([\s\S]+)…$/, (_, name) => `Extracting ${name}…`],
  [/^El archivo ([\s\S]+) no existe dentro de ([\s\S]+)\. Puede que el mod sea para otra versión del juego\.$/, (_, name, pak) => `${name} is missing from ${pak}. The mod may be for a different version of the game.`],
  [/^El zip está dañado \(([\s\S]+)\)\.$/, (_, name) => `The ZIP is damaged (${name}).`],
  [/^El zip usa una compresión que no puedo leer \(([\s\S]+)\)\. Descomprímelo y vuelve a comprimirlo como \.zip normal\.$/, (_, name) => `The ZIP uses unsupported compression (${name}). Extract it and create a standard ZIP.`],
  [/^Un archivo del mod salió dañado al descomprimir \(([\s\S]+)\)\. Vuelve a descargar el mod\.$/, (_, name) => `A mod file was corrupt when extracted (${name}). Download the mod again.`],
  [/^El zip contiene rutas no válidas \(([\s\S]+)\)\. No se instala\.$/, (_, name) => `The ZIP contains invalid paths (${name}). The mod was not installed.`],
  [/^Este mod cambia los mismos archivos que "([\s\S]+)", que ya está instalado\. Desinstala ese primero \(si son versiones distintas del mismo mod, instala solo una\)\.$/, (_, name) => `This mod modifies the same files as "${name}", which is already installed. Uninstall that mod first. Install only one version of the same mod.`],
  [/^El mod pide añadir archivos dentro de ([\s\S]+), pero no encuentro ese archivo en el juego\.$/, (_, name) => `The mod adds files to ${name}, but that file is missing from the game.`],
  [/^No hay espacio suficiente en el disco del juego \(hacen falta unos ([\s\S]+)\)\.$/, (_, size) => `The game drive does not have enough free space (about ${size} is required).`],
  [/^No hay espacio suficiente en Documentos para la copia de seguridad \(([\s\S]+)\)\.$/, (_, size) => `There is not enough free space in Documents for the backup (${size}).`],
  [/^la copia de ([\s\S]+) no se completó$/, (_, file) => `the copy of ${file} did not complete`],
  [/^No se pudo hacer la copia de seguridad: ([\s\S]+)\. No se ha cambiado nada\.$/, (_, error) => `Could not create the backup: ${message(error, 'en')}. No changes were made.`],
  [/^No se pudieron colocar los archivos \(([\s\S]+)\)\. Se ha dejado el juego como estaba\.$/, (_, error) => `Could not install the files (${message(error, 'en')}). The game was left as it was.`],
  [/^No se pudieron añadir los archivos del mod dentro de ([\s\S]+) \(([\s\S]+)\)\. Se ha dejado el juego como estaba\.$/, (_, file, error) => `Could not add the mod files to ${file} (${message(error, 'en')}). The game was left as it was.`],
  [/^Falta la copia de(?: seguridad de)? ([\s\S]+)\. Para quitar el mod usa Steam: Propiedades > Archivos instalados > Verificar integridad\.$/, (_, file) => `The backup of ${file} is missing. To remove the mod, use Steam: Properties > Installed Files > Verify integrity.`],
  [/^Falta la copia del \.zip \(([\s\S]+)\)\. Instálalo de nuevo desde su \.zip\.$/, (_, file) => `The ZIP copy is missing (${file}). Install the mod again from its ZIP.`],
  [/^([\s\S]+) No se ha cambiado nada\.$/, (_, error) => `${message(error, 'en')} No changes were made.`],
];

function message(text, locale) {
  if (locale !== 'en' || typeof text !== 'string') return text;
  if (Object.hasOwn(exact, text)) return exact[text];
  for (const [pattern, format] of patterns) {
    if (pattern.test(text)) return text.replace(pattern, format);
  }
  return text;
}

module.exports = { message };
