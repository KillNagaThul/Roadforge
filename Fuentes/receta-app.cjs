'use strict';
// Lógica común de "Mis modificaciones" (editor y herramienta aparte).
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execSync } = require('child_process');
const E = require('./receta-engine.cjs');
const { createHash, randomUUID } = require('node:crypto');
const { isVehicle, forEntry, within } = require('./rf-original-values.cjs');
const { sha256: factoryHash, vehicleValues } = require('./rf-original-values.json');

const PAK_REL = path.join('root', 'paks', 'client', 'default', 'default_other.pak');
const STEAM_DEFAULT = 'C:\\Program Files (x86)\\Steam\\steamapps\\common\\RoadCraft';

function sig(file) { const s = fs.statSync(file); return `${s.size}:${Math.trunc(s.mtimeMs)}`; }
function stamp() { const d = new Date(), p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}-${p(d.getMinutes())}-${p(d.getSeconds())}`; }
let _docs = null;
function docsDir() {
  if (_docs) return _docs; _docs = docsDirRaw(); return _docs;
}
function docsDirRaw() {
  if (process.platform === 'win32') {
    try { const out = execSync('powershell -NoProfile -Command "[Environment]::GetFolderPath(\'MyDocuments\')"', { encoding: 'utf8', windowsHide: true }).trim(); if (out && fs.existsSync(out)) return out; } catch (e) { }
  }
  return path.join(os.homedir(), 'Documents');
}
function backupsRoot() { return path.join(docsDir(), 'RoadCraft_copias_pak'); }

function isGameDir(dir) { return !!dir && fs.existsSync(path.join(dir, PAK_REL)); }
function steamLibraries() {
  const out = [];
  const roots = ['C:\\Program Files (x86)\\Steam', 'C:\\Program Files\\Steam'];
  for (const r of roots) {
    const vdf = path.join(r, 'steamapps', 'libraryfolders.vdf');
    try { const t = fs.readFileSync(vdf, 'utf8'); for (const m of t.matchAll(/"path"\s+"([^"]+)"/g)) out.push(m[1].replace(/\\\\/g, '\\')); } catch (e) { }
  }
  return out;
}
function findGame(preferred) {
  const cands = [];
  if (preferred) cands.push(preferred);
  cands.push(STEAM_DEFAULT);
  for (const lib of steamLibraries()) cands.push(path.join(lib, 'steamapps', 'common', 'RoadCraft'));
  for (const c of cands) { if (isGameDir(c)) return c; const n = path.join(c, 'RoadCraft'); if (isGameDir(n)) return n; }
  return null;
}
function pakOf(gameDir) { return path.join(gameDir, PAK_REL); }

function gameRunning() {
  if (process.platform !== 'win32') return false;
  try { const out = execSync('tasklist /FO CSV /NH', { encoding: 'utf8', windowsHide: true }); return /"roadcraft\.exe"/i.test(out); } catch (e) { return false; }
}

// ---- receta
function recipePath(userData) { return path.join(userData, 'receta.json'); }
// Copia automática en Documentos (se mantiene sola cada vez que la receta cambia)
function mirrorDir() { return path.join(backupsRoot(), 'Mis_modificaciones'); }
function mirrorFile() { return path.join(mirrorDir(), 'mis_modificaciones_roadcraft.json'); }
function mirror(userData) {
  try {
    const src = recipePath(userData); if (!fs.existsSync(src)) return;
    const data = fs.readFileSync(src);
    const dst = mirrorFile(); fs.mkdirSync(path.dirname(dst), { recursive: true });
    let same = false; try { const old = JSON.parse(fs.readFileSync(dst, 'utf8')); same = JSON.stringify(old.ops) === JSON.stringify(JSON.parse(data.toString('utf8')).ops); } catch (e) { }
    const tmp = dst + '.tmp'; fs.writeFileSync(tmp, data); fs.renameSync(tmp, dst);
    if (same) return;
    const hist = path.join(mirrorDir(), 'historial'); fs.mkdirSync(hist, { recursive: true });
    fs.writeFileSync(path.join(hist, 'mis_modificaciones_' + stamp() + '.json'), data);
    const all = fs.readdirSync(hist).filter(n => /^mis_modificaciones_.*\.json$/.test(n)).sort();
    for (const n of all.slice(0, Math.max(0, all.length - 30))) { try { fs.unlinkSync(path.join(hist, n)); } catch (e) { } }
  } catch (e) { }
}
function loadOrInit(userData, bundled) {
  const p = recipePath(userData);
  if (fs.existsSync(p)) {
    try { const r = E.loadRecipe(p); if (!fs.existsSync(mirrorFile())) mirror(userData); return r; }
    catch (e) { fs.copyFileSync(p, p + '.dañada-' + stamp()); }
  }
  let r;
  // Si falta la receta (Windows o editor reinstalado) se recupera la copia de Documentos
  try { if (fs.existsSync(mirrorFile())) { r = E.loadRecipe(mirrorFile()); r.recoveredFrom = mirrorFile(); r.lastApplied = null; } } catch (e) { r = undefined; }
  if (r) { E.saveRecipe(p, r); return r; }
  if (bundled && fs.existsSync(bundled)) r = E.loadRecipe(bundled);
  else r = { format: 'rcss-receta', version: 1, created: new Date().toISOString(), title: 'Mis modificaciones de RoadCraft', ops: [], lastApplied: null };
  E.saveRecipe(p, r); mirror(userData);
  return r;
}
function save(userData, r) { if (require('./rf-mode.cjs').get()) r.unlimitedMode = true; E.saveRecipe(recipePath(userData), r); mirror(userData); }

// ---- textos para la ventana
const NOMBRES = {
  terrainDeformationFactor: 'Factor de deformación del terreno',
  torque: 'Fuerza del motor', angularVelocity: 'Velocidad de la marcha', gearRatio: 'Relación de la marcha', responsiveness: 'Respuesta del motor',
  brakesDelay: 'Retardo de frenos', maxDeltaAngVel: 'Aceleración del motor', maxFuelTankVolume: 'Capacidad del depósito', startFuelTankVolume: 'Combustible inicial', steeringAngle: 'Ángulo de giro', infinityFuel: 'Combustible infinito', warningLevel: 'Nivel del aviso de agua', floodTime: 'Tiempo hasta inundarse',
  fuelConsumption: 'Consumo', strength: 'Dureza', damping: 'Amortiguación', height: 'Altura', min: 'Recorrido mínimo', max: 'Recorrido máximo',
  width: 'Ancho', radius: 'Radio', mass: 'Peso', substanceFriction: 'Agarre en barro/arena', frictionValue: 'Agarre', nameTpl: 'Modelo de rueda',
  steeringAngle: 'Ángulo de giro', maxSteerSpeed: 'Velocidad de giro', backSteerSpeed: 'Retorno del volante', pedalsResponsiveness: 'Respuesta de pedales',
  smoothRadius: 'Suavizado del terreno', maxPowerPerSecond: 'Fuerza del aplanador', borderRadius: 'Suavizado de bordes', borderSmoothRadius: 'Suavizado de bordes',
  heightChangingSpeedBeforeRoll: 'Nivelado antes de pasar', heightChangingSpeedAfterRoll: 'Nivelado después de pasar', maxLength: 'Longitud máxima', minLength: 'Longitud mínima',
  pullStrength: 'Fuerza de tiro', highGearAngularSpeedMultiplier: 'Multiplicador de marcha larga', distance: 'Distancia', amountRequired: 'Cantidad necesaria',
  targetSpeedRangeKmh: 'Velocidad de la marcha', awdMode: 'Tracción total', difflockMode: 'Bloqueo de diferencial', pourMultiplier: 'Velocidad de descarga',
};
const ENGLISH_NAMES = {
  terrainDeformationFactor: 'Terrain deformation factor',
  torque: "Engine torque", angularVelocity: "Gear speed", gearRatio: "Gear ratio", responsiveness: "Engine responsiveness",
  brakesDelay: "Brake delay", maxDeltaAngVel: "Engine acceleration", maxFuelTankVolume: "Fuel tank capacity", startFuelTankVolume: "Starting fuel", steeringAngle: "Steering angle", infinityFuel: "Infinite fuel", warningLevel: "Water warning level", floodTime: "Time to flood",
  fuelConsumption: "Fuel consumption", strength: "Stiffness", damping: "Damping", height: "Height",
  min: "Minimum travel", max: "Maximum travel", width: "Width", radius: "Radius",
  mass: "Weight", substanceFriction: "Mud/sand grip", frictionValue: "Grip", nameTpl: "Wheel model",
  steeringAngle: "Steering angle", maxSteerSpeed: "Steering speed", backSteerSpeed: "Steering return speed", pedalsResponsiveness: "Pedal responsiveness",
  smoothRadius: "Terrain smoothing", maxPowerPerSecond: "Dozer power", borderRadius: "Edge smoothing", borderSmoothRadius: "Edge smoothing",
  heightChangingSpeedBeforeRoll: "Levelling before pass", heightChangingSpeedAfterRoll: "Levelling after pass", maxLength: "Maximum length", minLength: "Minimum length",
  pullStrength: "Pull strength", highGearAngularSpeedMultiplier: "High gear multiplier", distance: "Distance", amountRequired: "Amount required",
  targetSpeedRangeKmh: "Gear speed", awdMode: "All-wheel drive", difflockMode: "Differential lock", pourMultiplier: "Unloading speed",
};
function opLabel(op, locale) {
  const L = (es, en) => locale === "en" ? en : es;
  const names = locale === "en" ? ENGLISH_NAMES : NOMBRES;
  if (op.kind === 'set') {
    const p = op.path.filter(s => !/^\[\d+\]$/.test(s) && s !== 'properties' && s !== 'params');
    const last = p[p.length - 1], prev = p[p.length - 2];
    let n = names[last] || last;
    if (last === 'x' || last === 'y' || last === 'z') n = (names[prev] || prev) + ' (' + last + ')';
    const g = op.path.find(s => /^\[\d+\]$/.test(s)); const gear = op.path.includes('gears') && g ? L(" · marcha ", " · gear ") + (Number(g.slice(1, -1)) + 1) : '';
    const wheel = /auto_wheel_/.test(op.file) ? L(" (rueda)", " (wheel)") : '';
    const side = op.path.includes('front') || op.path.includes('Front') ? L(" delantera", " (front)") : op.path.includes('rear') || op.path.includes('Rear') ? L(" trasera", " (rear)") : '';
    const ax = op.path.includes('suspensionAxleCollection') && g ? L(" · eje ", " · axle ") + (Number(g.slice(1, -1)) + 1) : '';
    if (side || ax) n = n + side + ax;
    return n + gear + wheel + ': ' + op.value.replace(/^"|"$/g, '');
  }
  const PIEZAS = { offset: L("Separación de rueda", "Wheel offset"), prop_field_service_truck: L("Servicio de campo", "Field service"), prop_mobile_recover_target: L("Recuperar vehículos", "Vehicle recovery"), prop_mobile_resource_storage: L("Almacén de recursos (zona de recursos)", "Resource storage (resource zone)"), prop_truck_extrusion_scanner: L("Escáner de terreno", "Terrain scanner"), prop_truck_view_winch_controller: L("Control del cabrestante", "Winch control"), prop_truck_view_actions_mapper: L("Menú de acciones (recuperar, zona de recursos, cabrestante…)", "Actions menu (recovery, resource zone, winch…)"), RecoveryMarker: L("Marcador de recuperación", "Recovery marker"), RecoveryOffscreenMarker: L("Marcador de recuperación fuera de pantalla", "Off-screen recovery marker"), ResourceStorage: L("Punto de uso del almacén de recursos", "Resource storage access point"), TruckWinchUnit: L("Red: cabrestante", "Network: winch"), TruckMobileBaseUnit: L("Red: base móvil", "Network: mobile base"), centerOfMassOffset: L("Centro de gravedad", "Center of gravity") };
  const CAMPOS = { offset: L("separación de rueda", "wheel offset"), recoveryTargetDetails: L("recuperación", "recovery"), resourceStorageAccessDetails: L("almacén de recursos", "resource storage"), prop_objective_scanner: L("escáner", "scanner"), objectiveScanner: L("escáner", "scanner"), centerOfMassOffset: L("centro de gravedad", "center of gravity") };
  if (op.kind === 'insertBlock' || op.kind === 'graftNode') return L("Pieza añadida: ", "Part added: ") + (PIEZAS[op.name] || (/^(PlaySound|OnWinch)/.test(op.name) ? L("sonido del cabrestante", "winch sound") : op.name));
  if (op.kind === 'replaceNode') { const k = op.path[op.path.length - 1]; return L("Pieza sustituida: ", "Part replaced: ") + (PIEZAS[k] || k); }
  if (op.kind === 'ensureLeaf') { const par = op.parent[op.parent.length - 1]; const where = /truck_info|truck_library/.test(op.file) ? L("Ficha de garaje", "Garage entry") : L("Ajuste", "Setting"); return where + ' (' + (CAMPOS[par] || par) + '): ' + op.name + ' = ' + op.value; }
  return op.kind;
}
function vehName(v) {
  v = String(v || '');
  if (!/_/.test(v) || /\s/.test(v)) return v;
  const lab = /_old$/.test(v) ? ' · Oxidado' : /_res$/.test(v) ? ' · Restaurado' : /_new$/.test(v) ? ' · Nuevo' : '';
  return v.replace(/_(?:old|res|new)$/, '').split('_').map(w => w ? w[0].toUpperCase() + w.slice(1) : w).join(' ') + lab;
}

function displayName(name, locale) {
  if (locale !== 'en') return name;
  if (name === 'Cámara (mod integrado)') return 'Camera (integrated mod)';
  if (name === 'Construcciones (mod integrado)') return 'Constructions (integrated mod)';
  if (name === 'Tienda · cisterna de combustible') return 'Shop · fuel cistern';
  const states = { 'Nuevo': 'New', 'Nuevo (tienda)': 'New (shop)', 'Restaurado': 'Restored', 'Oxidado': 'Rusty' };
  return name.replace(/ · (Nuevo(?: \(tienda\))?|Restaurado|Oxidado)$/, (_, state) => ' · ' + states[state]);
}
function describe(recipe, locale) {
  const groups = new Map();
  recipe.ops.forEach((op, i) => {
    const key = op.group || vehName(op.veh || '');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({ i, key: E.opKey(op), label: opLabel(op, locale), disabled: !!op.disabled, source: op.source || '', kind: op.kind, veh: op.veh || '', group: !!op.group, base: op.base == null ? null : String(op.base), value: op.value == null ? null : String(op.value) });
  });
  return [...groups.entries()].map(([name, items]) => ({ name, displayName: displayName(name, locale), items }));
}

function status(gameDir, recipe) {
  const out = { gameDir, pak: null, pakExists: false, running: gameRunning(), signature: null, lastApplied: recipe.lastApplied || null, changedSinceApply: false, total: recipe.ops.length, active: recipe.ops.filter(o => !o.disabled).length };
  if (gameDir && isGameDir(gameDir)) {
    const mods = require('./mods-app.cjs');
    out.pak = pakOf(gameDir);
    out.pakExists = true;
    out.signature = sig(out.pak);
    const previous = recipe.lastApplied?.signature;
    out.managedModChange = mods.isManagedPakChange(gameDir, previous, out.signature) ||
      mods.isManagedPakChange(gameDir, recipe.acknowledgedSignature, out.signature);
    out.changedSinceApply = !!(previous && previous !== out.signature &&
      recipe.acknowledgedSignature !== out.signature && !out.managedModChange);
  }
  return out;
}

const ENGLISH_DETAILS = {
  'Ajuste de la receta base conservado. Edita el vehículo desde su ficha para personalizar el mod activo.': 'The base recipe setting is kept. Edit the vehicle from its details to customize the active mod.',
  'Otro ajuste de este vehículo está fuera de rango. No se aplicó ningún cambio de ese vehículo.': 'Another setting for this vehicle is out of range. No changes were applied to this vehicle.',
  'El juego actual no tiene este archivo.': 'The current version of the game does not contain this file.',
  'Ese ajuste ya no existe en esta versión del juego.': 'This setting no longer exists in this version of the game.',
  'No existe el bloque donde va este ajuste.': 'The block for this setting is missing.',
  'No existe el bloque donde va esta pieza.': 'The block for this part is missing.',
  'No existe esta pieza en el juego actual.': 'This part is missing from the current version of the game.',
  'Tipo de cambio desconocido.': 'Unknown change type.',
  'El archivo quedaría mal formado; no se toca.': 'The file would be malformed, so it was left unchanged.',
  'pieza añadida (receta)': 'Part added (recipe)',
  'pieza añadida (juego actual)': 'Part added (current game)',
  'pieza sustituida': 'Part replaced',
};
function reportDetail(detail, locale) {
  if (locale !== 'en' || !detail) return detail;
  if (Object.hasOwn(ENGLISH_DETAILS, detail)) return ENGLISH_DETAILS[detail];
  return detail
    .replace(/^No hay valor de fábrica verificado para este vehículo\.$/, 'No verified factory value for this vehicle.')
    .replace(/^El ajuste (.+) debe estar entre (.+) y (.+) según el PAK original\. No se aplicaron los cambios de ese vehículo\.$/, 'The original PAK allows $1 between $2 and $3. No changes were applied to this vehicle.')
    .replace(/^El juego espera otro tipo de valor \(([\s\S]*)\)\.$/, 'The game expects a different value type ($1).')
    .replace(/^añadido (.+)$/, 'Added $1');
}

function shortReport(report, locale, recipe) {
  const formatRange = new Intl.NumberFormat(locale === 'en' ? 'en-US' : 'es-ES', { maximumSignificantDigits: 12 });
  return report.map((row, i) => {
    let detail = reportDetail(row.detail, locale);
    if (row.range) {
      const min = formatRange.format(row.range.minimum);
      const max = formatRange.format(row.range.maximum);
      detail = locale === 'en' ? `Allowed range: ${min}–${max}. No changes were applied to this vehicle.`
        : `Rango permitido: ${min}–${max}. No se aplicó ningún cambio de ese vehículo.`;
      if (recipe?.unlimitedMode) detail += locale === 'en' ? ' This recipe was saved with no-limits mode: turn it on in Settings to apply it.' : ' Esta receta se guardó con el modo sin límites: actívalo en Ajustes para aplicarla.';
    }
    if (row.overRange) {
      const min = formatRange.format(row.overRange.minimum), max = formatRange.format(row.overRange.maximum);
      detail = locale === 'en' ? `Outside the usual range (${min}–${max}). Applied because no-limits mode is on.` : `Fuera del rango habitual (${min}–${max}). Aplicado porque el modo sin límites está activo.`;
    }
    return { i, status: row.status, label: opLabel(row.op, locale), veh: displayName(row.op.group || vehName(row.op.veh), locale), detail, range: !!row.range, over: !!row.overRange };
  });
}

function check(gameDir, recipe, locale) {
  const pak = pakOf(gameDir);
  const res = E.run(pak, recipe, { dryRun: true, blockedFiles: require('./mods-app.cjs').activeVehicleFiles(gameDir) });
  return { summary: res.summary, report: shortReport(res.report, locale, recipe) };
}

function disableMissingSettings(gameDir, recipe, userData, { backupRoot = backupsRoot(), mirrorRecipe = true } = {}) {
  const pak = pakOf(gameDir);
  const signature = sig(pak);
  const { report } = E.run(pak, recipe, { dryRun: true, blockedFiles: require('./mods-app.cjs').activeVehicleFiles(gameDir) });
  const missing = new Set(report.filter(row => row.status === 'no-encontrado').map(row => row.op));
  if (!missing.size) return { count: 0, backup: null };
  if (sig(pak) !== signature) throw new Error('The active PAK changed during confirmation. Review the game folder and retry.');
  const folder = path.join(backupRoot, 'Mis_modificaciones');
  fs.mkdirSync(folder, { recursive: true });
  const backup = path.join(folder, 'antes-de-desactivar-' + randomUUID() + '.json');
  const recipeFile = recipePath(userData);
  fs.copyFileSync(recipeFile, backup, fs.constants.COPYFILE_EXCL);
  const next = { ...recipe, ops: recipe.ops.map(op => missing.has(op) ? { ...op, disabled: true } : op) };
  E.saveRecipe(recipeFile, next);
  if (mirrorRecipe) mirror(userData);
  return { count: missing.size, backup };
}

// 7.5.1: borrar de la receta. Solo cambia la receta (con copia); los archivos del juego no se tocan.
function backupRecipe(userData, backupRoot, tag) {
  const folder = path.join(backupRoot, 'Mis_modificaciones');
  fs.mkdirSync(folder, { recursive: true });
  const file = path.join(folder, tag + '-' + stamp() + '-' + randomUUID().slice(0, 8) + '.json');
  fs.copyFileSync(recipePath(userData), file, fs.constants.COPYFILE_EXCL);
  return file;
}
function removeOps(recipe, userData, items, { backupRoot = backupsRoot() } = {}) {
  if (!Array.isArray(items) || !items.length) return { count: 0, backup: null };
  const drop = new Set();
  for (const it of items) {
    const op = recipe.ops[Number(it && it.i)];
    if (!op || E.opKey(op) !== String(it.key)) throw new Error('La receta cambió. Vuelve a intentarlo.');
    drop.add(op);
  }
  const backup = backupRecipe(userData, backupRoot, 'antes-de-borrar');
  save(userData, { ...recipe, ops: recipe.ops.filter(op => !drop.has(op)) });
  return { count: drop.size, backup };
}
function removeMissingSettings(gameDir, recipe, userData, { backupRoot = backupsRoot() } = {}) {
  const pak = pakOf(gameDir);
  const { report } = E.run(pak, recipe, { dryRun: true, blockedFiles: require('./mods-app.cjs').activeVehicleFiles(gameDir) });
  const drop = new Set(report.filter(row => row.status === 'no-encontrado' || row.status === 'falta-archivo').map(row => row.op).filter(Boolean));
  if (!drop.size) return { count: 0, backup: null };
  const backup = backupRecipe(userData, backupRoot, 'antes-de-borrar-no-encontrados');
  save(userData, { ...recipe, ops: recipe.ops.filter(op => !drop.has(op)) });
  return { count: drop.size, backup };
}

function latestBackup() {
  const root = backupsRoot(); if (!fs.existsSync(root)) return null;
  const dirs = fs.readdirSync(root).filter(d => /^\d{4}-\d\d-\d\d_/.test(d) && fs.existsSync(path.join(root, d, 'default_other.pak'))).sort();
  return dirs.length ? path.join(root, dirs[dirs.length - 1]) : null;
}

// Aplica la receta: copia de seguridad → pak nuevo verificado → sustituye → borra caché
function apply(gameDir, recipe, userData, opts) {
  opts = opts || {};
  const { locale } = opts;
  if (gameRunning()) throw new Error('RoadCraft está abierto. Ciérralo y vuelve a intentarlo.');
  const pak = pakOf(gameDir);
  const before = sig(pak);
  const res = E.run(pak, recipe, { outFile: pak + '.rcss-nuevo', blockedFiles: require('./mods-app.cjs').activeVehicleFiles(gameDir) });
  if (!res.written) {
    if (res.summary.otros) return { summary: res.summary, report: shortReport(res.report, locale, recipe), backup: null, changed: false };
    recipe.lastApplied = { when: new Date().toISOString(), signature: before, summary: res.summary, note: 'Nada que cambiar: tus modificaciones ya estaban.' };
    save(userData, recipe);
    return { summary: res.summary, report: shortReport(res.report, locale, recipe), backup: null, changed: false };
  }
  const dir = path.join(backupsRoot(), stamp()); fs.mkdirSync(dir, { recursive: true });
  try {
    fs.copyFileSync(pak, path.join(dir, 'default_other.pak'));
    if (fs.existsSync(pak + '.cache')) fs.copyFileSync(pak + '.cache', path.join(dir, 'default_other.pak.cache'));
    const a = fs.statSync(pak).size, b = fs.statSync(path.join(dir, 'default_other.pak')).size; if (a !== b) throw new Error('La copia de seguridad no se completó.');
  } catch (e) { try { fs.unlinkSync(res.tmpFile); } catch (x) { } throw new Error('No se pudo hacer la copia de seguridad: ' + e.message + '. No se ha cambiado nada.'); }
  const rb = pak + '.rcss-anterior';
  fs.renameSync(pak, rb);
  try { fs.renameSync(res.tmpFile, pak); } catch (e) { fs.renameSync(rb, pak); throw e; }
  fs.rmSync(rb, { force: true });
  if (fs.existsSync(pak + '.cache')) fs.rmSync(pak + '.cache', { force: true });
  const after = sig(pak);
  const lines = ['Aplicación de "Mis modificaciones" — ' + new Date().toLocaleString('es-ES'), 'Pak: ' + pak, 'Copia del pak anterior: ' + dir, '',
    `Aplicados: ${res.summary.aplicado} · Ya estaban: ${res.summary['ya-estaba']} · No aplicados: ${res.summary.otros} · Archivos cambiados: ${res.summary.archivos}`, ''];
  for (const r of shortReport(res.report)) if (r.status !== 'ya-estaba') lines.push(`[${r.status}] ${r.veh} · ${r.label}${r.detail ? ' — ' + r.detail : ''}`);
  fs.writeFileSync(path.join(dir, 'INFORME.txt'), lines.join('\r\n'), 'utf8');
  recipe.lastApplied = { when: new Date().toISOString(), signature: after, previousSignature: before, backup: dir, summary: res.summary };
  save(userData, recipe);
  return { summary: res.summary, report: shortReport(res.report, locale, recipe), backup: dir, changed: true, before, after };
}

function restoreLast(gameDir, recipe, userData) {
  if (gameRunning()) throw new Error('RoadCraft está abierto. Ciérralo y vuelve a intentarlo.');
  const dir = latestBackup(); if (!dir) throw new Error('No hay copias guardadas. Usa Steam: Propiedades > Archivos instalados > Verificar integridad.');
  const pak = pakOf(gameDir);
  const tmp = pak + '.rcss-restaurar';
  fs.copyFileSync(path.join(dir, 'default_other.pak'), tmp);
  fs.renameSync(tmp, pak);
  if (fs.existsSync(pak + '.cache')) fs.rmSync(pak + '.cache', { force: true });
  if (fs.existsSync(path.join(dir, 'default_other.pak.cache'))) fs.copyFileSync(path.join(dir, 'default_other.pak.cache'), pak + '.cache');
  recipe.lastApplied = null; save(userData, recipe);
  return { restoredFrom: dir };
}

// El PAK de fábrica y su copia se verifican antes de sustituir el archivo activo.
function factoryRestoreGameRunning() {
  if (process.platform !== 'win32') return false;
  try {
    const tasks = execSync('tasklist /FO CSV /NH', { encoding: 'utf8', windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    return /"roadcraft(?: - retail|-win64-shipping)?\.exe"/i.test(tasks);
  } catch {
    throw new Error('Unable to verify that RoadCraft is closed. Check permissions and try again.');
  }
}
function looseVehicleFiles(gameDir, scope) {
  if (scope && !Array.isArray(scope.vehicles)) return [];
  const selected = scope?.vehicles || Object.keys(vehicleValues);
  const folders = [...new Set(selected.filter(file => typeof file === 'string' && Object.hasOwn(vehicleValues, file))
    .map(file => path.posix.dirname(file)))];
  const result = [];
  for (const prefix of ['', 'root/']) {
    for (const folder of folders) {
      const rel = prefix + folder;
      let dir = gameDir;
      const safe = rel.split('/').every(part => {
        dir = path.join(dir, part);
        return fs.lstatSync(dir, { throwIfNoEntry: false })?.isDirectory() === true;
      });
      if (!safe) continue;
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.isFile() && /^(?:auto_)[a-z0-9_]+\.(?:cls|sso)$/i.test(entry.name)) result.push(rel + '/' + entry.name);
      }
    }
  }
  return result.sort();
}
function outsideRange(op, raw) {
  if (op.kind !== 'set' || !Array.isArray(op.path) || !isVehicle(op.file)) return false;
  const field = op.path.join('/').replace(/\/(\[\d+\])/g,'$1');
  const limits = forEntry(op.file)?.fields[field];
  if (!limits || typeof raw !== 'string' || !raw.trim() || !Number.isFinite(Number(raw))) return false;
  const [min,max,scale,original] = limits;
  const value = Number(raw)*scale;
  return value !== original && !within(value,min,max);
}
function rangeCleanup(factory,current,recipe) {
  const active = new Map(), originals = new Map(), edits = [], keys = new Set();
  const leaf = (pkg, file, cache, segments) => {
    if (!cache.has(file)) {
      const bytes = E.readEntry(pkg,file);
      cache.set(file,bytes ? E.parse(E.splitLines(bytes.toString('utf8'))) : null);
    }
    const root = cache.get(file);
    const node = root && E.findNode(root,segments);
    return node?.kind === 'leaf' ? E.bare(node.value) : undefined;
  };
  for (const op of recipe.ops) {
    if (op.kind !== 'set' || !Array.isArray(op.path) || !isVehicle(op.file)) continue;
    const value = leaf(current,op.file,active,op.path);
    const invalidRecipe = outsideRange(op,op.value);
    if (!invalidRecipe && !outsideRange(op,value)) continue;
    if (outsideRange(op,value)) {
      const original = leaf(factory,op.file,originals,op.path);
      if (original === undefined) throw new Error('No verified factory value for an active out-of-range setting.');
      edits.push({...op,value:original});
    }
    if (invalidRecipe) keys.add(E.opKey(op));
  }
  const input = file => E.readEntry(current,file)?.toString('utf8') ?? null;
  const result = E.applyOps(input,edits);
  if (result.report.some(row => !['aplicado','ya-estaba'].includes(row.status))) throw new Error('A selected setting could not be restored safely.');
  const replacements = new Map();
  for (const [file, contents] of result.files) {
    if (!E.validateText(contents)) throw new Error('A selected setting could not be restored safely.');
    if (contents !== input(file)) replacements.set(file,Buffer.from(contents));
  }
  return { replacements, affected: op => keys.has(E.opKey(op)) };
}
function factorySelection(factory, current, recipe, scope, inspectorSelection) {
  if (!scope) return { replacements: null, affected: () => true };
  if (scope.outOfRange === true) return rangeCleanup(factory,current,recipe);
  if (scope.inspector) return inspectorSelection(factory, current, scope.inspector);
  const vehicles = Array.isArray(scope.vehicles) ? scope.vehicles : null;
  if (vehicles?.length && vehicles.every(file => typeof file === 'string' && isVehicle(file) && !file.includes('..') && E.readEntry(factory, file))) {
    const dirs = [...new Set(vehicles.map(file => file.slice(0, file.lastIndexOf('/') + 1)))];
    const affected = op => typeof op.file === 'string' && dirs.some(dir => op.file.startsWith(dir));
    const replacements = new Map(factory.entries.filter(affectedEntry => affected({ file: affectedEntry.name }) && !affectedEntry.name.endsWith('/'))
      .map(entry => [entry.name, E.readEntry(factory, entry.name)]));
    return { replacements, affected };
  }
  const op = Number.isSafeInteger(scope.index) ? recipe.ops[scope.index] : null;
  if (op?.kind === 'set' && Array.isArray(op.path) && (!scope.key || scope.key === E.opKey(op))) {
    const original = E.readEntry(factory, op.file)?.toString('utf8');
    const active = E.readEntry(current, op.file)?.toString('utf8');
    const leaf = original && E.findNode(E.parse(E.splitLines(original)), op.path);
    if (leaf?.kind === 'leaf' && active !== undefined) {
      const result = E.applyOps(() => active, [{ ...op, value: E.bare(leaf.value) }]);
      const updated = result.files.get(op.file);
      if (['aplicado', 'ya-estaba'].includes(result.report[0].status) && E.validateText(updated)) {
        const key = E.opKey(op);
        return { replacements: new Map([[op.file, Buffer.from(updated)]]), affected: candidate => E.opKey(candidate) === key };
      }
    }
  }
  throw new Error('The selected change has no compatible factory entry. Restore the whole vehicle or check the game version.');
}
function restoreFactory(gameDir, source, recipe, userData, {
  backupRoot = backupsRoot(), expectedSignature, scope, inspectorSelection, looseFiles = [], removeRecipe = false, mirrorRecipe = true, isGameRunning = factoryRestoreGameRunning,
} = {}) {
  const pak = pakOf(gameDir);
  const digest = bytes => createHash('sha256').update(bytes).digest('hex');
  if (isGameRunning()) throw new Error('RoadCraft está abierto. Ciérralo y vuelve a intentarlo.');
  if (expectedSignature && sig(pak) !== expectedSignature) throw new Error('The active PAK changed during confirmation. Review the game folder and retry.');
  const factory = E.readPak(source);
  if (digest(factory.buf) !== factoryHash) throw new Error('This PAK does not match the verified factory reference. Select a verified factory backup or use Steam to verify the game.');
  const current = E.readPak(pak);
  const originalNames = new Set(factory.entries.map(entry => entry.name));
  if (current.entries.length !== originalNames.size || current.entries.some(entry => !originalNames.delete(entry.name))) {
    throw new Error('The PAK has a different file index. Use Steam to verify the installed version.');
  }
  const loose = looseVehicleFiles(gameDir, scope);
  if (JSON.stringify(loose) !== JSON.stringify(looseFiles)) throw new Error('Loose vehicle files changed during confirmation. Review the files and retry.');
  const { replacements, affected } = factorySelection(factory, current, recipe, scope, inspectorSelection);
  if (replacements && [...require('./mods-app.cjs').activeVehicleFiles(gameDir)].some(file => replacements.has(file))) throw new Error('Disable the vehicle mod before restoring these settings.');
  const signature = sig(pak);
  const backup = path.join(backupRoot, stamp() + '_restauracion-original-' + randomUUID());
  fs.mkdirSync(backup, { recursive: true });
  const previous = path.join(backup, 'default_other.pak');
  fs.copyFileSync(pak, previous, fs.constants.COPYFILE_EXCL);
  if (digest(fs.readFileSync(previous)) !== digest(current.buf)) throw new Error('The backup did not match the active PAK. Check available disk space and retry.');
  fs.copyFileSync(recipePath(userData), path.join(backup, 'receta.json'), fs.constants.COPYFILE_EXCL);

  const cache = pak + '.cache';
  const suffix = '.roadforge-' + randomUUID();
  const staged = pak + suffix;
  const oldCache = cache + suffix;
  const rollback = pak + suffix + '.rollback';
  const hadCache = fs.existsSync(cache);
  const movedLoose = [];
  const ops = removeRecipe ? recipe.ops.filter(op => !affected(op)) : recipe.ops.map(op => affected(op) ? { ...op, disabled: true } : op);
  const next = { ...recipe, ops, lastApplied: null, acknowledgedSignature: null };
  if (replacements && replacements.size === 0 && !loose.length) {
    E.saveRecipe(recipePath(userData),next);
    if (mirrorRecipe) mirror(userData);
    return { restoredFrom: source, backup, looseRemoved: 0, paused: 0, removed: recipe.ops.length - ops.length, filesChanged: 0 };
  }
  let cacheMoved = false, replaced = false, keepRollback = false;
  try {
    if (replacements) {
      E.writePak(current, replacements, staged);
      const built = E.readPak(staged);
      if (built.entries.length !== current.entries.length || [...replacements].some(([name, bytes]) => !E.readEntry(built, name)?.equals(bytes))) {
        throw new Error('The staged PAK failed verification.');
      }
    } else {
      fs.writeFileSync(staged, factory.buf, { flag: 'wx' });
      if (digest(fs.readFileSync(staged)) !== factoryHash) throw new Error('The staged PAK failed verification.');
    }
    if (isGameRunning() || sig(pak) !== signature) throw new Error('Close RoadCraft and retry. The active PAK may have changed.');
    if (hadCache) {
      fs.copyFileSync(cache, path.join(backup, 'default_other.pak.cache'), fs.constants.COPYFILE_EXCL);
      fs.renameSync(cache, oldCache);
      cacheMoved = true;
    }
    fs.copyFileSync(previous, rollback, fs.constants.COPYFILE_EXCL);
    for (const rel of loose) {
      const from = path.join(gameDir, rel);
      const saved = path.join(backup, 'archivos_sueltos', rel);
      fs.mkdirSync(path.dirname(saved), { recursive: true });
      fs.copyFileSync(from, saved, fs.constants.COPYFILE_EXCL);
      if (!fs.readFileSync(from).equals(fs.readFileSync(saved))) throw new Error('A loose vehicle file changed while being backed up.');
      const temporary = from + suffix;
      fs.renameSync(from, temporary);
      movedLoose.push({ from, temporary });
    }
    fs.renameSync(staged, pak);
    replaced = true;
    E.saveRecipe(recipePath(userData), next);
    if (mirrorRecipe) mirror(userData);
  } catch (error) {
    try {
      if (replaced) fs.renameSync(rollback, pak);
      if (cacheMoved) fs.renameSync(oldCache, cache);
      for (const { from, temporary } of movedLoose.reverse()) fs.renameSync(temporary, from);
    } catch (rollbackError) {
      keepRollback = true;
      throw new Error('No se pudo completar la reversión. Copia de seguridad / Backup: ' + backup, { cause: rollbackError });
    }
    throw error;
  } finally {
    for (const temporary of keepRollback ? [staged] : [staged, rollback]) {
      try { fs.rmSync(temporary, { force: true }); } catch (error) { console.warn(error); }
    }
  }
  if (cacheMoved) {
    try { fs.rmSync(oldCache, { force: true }); } catch (error) { console.warn(error); }
  }
  for (const { temporary } of movedLoose) {
    try { fs.rmSync(temporary, { force: true }); } catch (error) { console.warn(error); }
  }
  return { restoredFrom: source, backup, looseRemoved: loose.length, removed: recipe.ops.length - ops.length, filesChanged: replacements?.size ?? 1, paused: recipe.ops.filter(op => affected(op) && !op.disabled).length };
}

// Piezas nuevas que el editor sabe añadir (centro de gravedad): se registran como pieza + ajustes
const ADDABLE = new Set(['centerOfMassOffset', 'steeringAngle', 'rootOffsetPosition', 'torqueType', 'isDoubleTire', 'offset']);
function structuralOps(file, before, after, extra) {
  const LA = E.splitLines(before), LB = E.splitLines(after);
  const ra = E.parse(LA), rb = E.parse(LB);
  const na = E.nodeSet(ra), nb = E.nodeSet(rb);
  for (const k of na) if (!nb.has(k)) return null;
  const la = E.leafMap(ra), lb = E.leafMap(rb);
  const ops = []; const grafted = [];
  const added = [...nb].filter(k => !na.has(k)).map(k => JSON.parse(k)).sort((x, y) => x.length - y.length);
  for (const p of added) {
    if (grafted.some(g => g.length < p.length && g.every((s, i) => s === p[i]))) continue;
    if (!p.some(s => ADDABLE.has(s))) return null;
    const leaf = lb.get(JSON.stringify(p));
    if (leaf) { ops.push(Object.assign({ kind: 'ensureLeaf', file, parent: p.slice(0, -1), name: p[p.length - 1], value: leaf.value }, extra)); continue; }
    const n = E.findNode(rb, p);
    if (!n || !ADDABLE.has(p[p.length - 1])) return null;
    ops.push(Object.assign({ kind: 'graftNode', file, parent: p.slice(0, -1), name: p[p.length - 1], lines: LB.slice(n.line, n.end + 1).map(E.bare) }, extra));
    grafted.push(p);
  }
  for (const [k, v] of lb) { const o = la.get(k); if (o && o.value !== v.value) ops.push(Object.assign({ kind: 'set', file, path: JSON.parse(k), value: v.value, base: o.value }, extra)); }
  return ops;
}
// Registro automático: lo que el editor guarda en el pak se añade a la receta
function recordWrite(userData, bundled, entryBefore, entryAfter, pakSigBefore, pakSigAfter) {
  const r = loadOrInit(userData, bundled);
  const ops = []; let skipped = 0;
  for (const [f, after] of entryAfter) {
    const before = entryBefore.get(f); if (before === undefined) continue;
    const m = /trucks\/(?:base\/)?auto_(?:base_)?([^/]+)\//.exec(f);
    const extra = { veh: m ? m[1] : f, source: 'editor' };
    let { ops: o, structural } = E.diffToOps(f, before, after, extra);
    if (structural) { const x = structuralOps(f, before, after, extra); if (!x) { skipped++; continue; } o = x; }
    ops.push(...o);
  }
  let dropped = 0;
  const sameVal = (a, b) => { if (String(a) === String(b)) return true; const x = String(a).trim(), y = String(b).trim(); if (!x || !y) return false; const m = Number(x), n = Number(y); return Number.isFinite(m) && Number.isFinite(n) && Math.abs(m - n) <= 1e-9 * Math.max(1, Math.abs(m)); };
  const prior = new Map(r.ops.map(o => [E.opKey(o), o]));
  for (const o of ops) { const p = prior.get(E.opKey(o)); if (p && p.kind === 'set' && p.base !== undefined && o.kind === 'set') o.base = p.base; }
  const back = new Set(ops.filter(o => { const p = prior.get(E.opKey(o)); return p && p.kind === 'set' && p.base !== undefined && sameVal(p.base, o.value); }).map(o => E.opKey(o)));
  if (back.size) { const n = r.ops.length; r.ops = r.ops.filter(o => !back.has(E.opKey(o))); dropped = n - r.ops.length; }
  const res = E.mergeOps(r, ops.filter(o => !back.has(E.opKey(o))), 'editor'); res.dropped = dropped;
  if (r.lastApplied && r.lastApplied.signature === pakSigBefore) r.lastApplied.signature = pakSigAfter;
  save(userData, r);
  return Object.assign(res, { skipped });
}

// 7.5.0 (issue #19): «Mantener lo del juego» adopta en la receta los valores que hay ahora en el juego,
// para que una aplicación posterior (botón Aplicar, instalar o quitar un mod) no vuelva a escribir los anteriores.
function adoptGame(gameDir, recipe, userData, { backupRoot = backupsRoot(), mirrorRecipe = true } = {}) {
  const pak = pakOf(gameDir);
  const signature = sig(pak);
  const P = E.readPak(pak);
  const names = new Set(P.entries.map(e => e.name));
  const blocked = require('./mods-app.cjs').activeVehicleFiles(gameDir);
  const texts = new Map();
  const tree = (file) => {
    if (!texts.has(file)) {
      if (!names.has(file)) texts.set(file, null);
      else { const L = E.splitLines(E.readEntry(P, file).toString('utf8')); texts.set(file, { L, root: E.parse(L) }); }
    }
    return texts.get(file);
  };
  const sameVal = (a, b) => { if (String(a) === String(b)) return true; const x = String(a).trim(), y = String(b).trim(); if (!x || !y) return false; const m = Number(x), n = Number(y); return Number.isFinite(m) && Number.isFinite(n) && Math.abs(m - n) <= 1e-9 * Math.max(1, Math.abs(m)); };
  const now = new Date().toISOString();
  let adopted = 0, removed = 0, paused = 0;
  const keep = [];
  for (const op of recipe.ops) {
    if (op.disabled || blocked.has(op.file)) { keep.push(op); continue; }
    const t = tree(op.file);
    if (!t) { keep.push(op); continue; }
    if (op.kind === 'set' || op.kind === 'ensureLeaf') {
      const n = E.findNode(t.root, op.kind === 'set' ? op.path : op.parent.concat(op.name));
      if (!n || n.kind !== 'leaf') {
        if (op.kind === 'ensureLeaf') { keep.push({ ...op, disabled: true, when: now }); paused++; } else keep.push(op);
        continue;
      }
      const current = E.bare(n.value).trim();
      if (current === op.value) { keep.push(op); continue; }
      if (op.base !== undefined && sameVal(current, op.base)) { keep.push({ ...op, disabled: true, when: now }); removed++; continue; }
      keep.push({ ...op, value: current, source: 'juego', when: now }); adopted++;
      continue;
    }
    if (op.kind === 'graftNode' || op.kind === 'insertBlock') {
      if (!E.findNode(t.root, op.parent.concat(op.name))) { keep.push({ ...op, disabled: true, when: now }); paused++; } else keep.push(op);
      continue;
    }
    if (op.kind === 'replaceNode') {
      const n = E.findNode(t.root, op.path);
      if (!n || n.kind === 'leaf') { keep.push({ ...op, disabled: true, when: now }); paused++; continue; }
      const cur = t.L.slice(n.line, n.end + 1).map(E.bare);
      if (cur.join('\n') !== (op.lines || []).join('\n')) { keep.push({ ...op, lines: cur, source: 'juego', when: now }); adopted++; } else keep.push(op);
      continue;
    }
    keep.push(op);
  }
  let backup = null;
  if (adopted || removed || paused) {
    backup = path.join(backupRoot, stamp() + '_mantener-juego');
    fs.mkdirSync(backup, { recursive: true });
    if (fs.existsSync(recipePath(userData))) fs.copyFileSync(recipePath(userData), path.join(backup, 'receta.json'));
  }
  recipe.ops = keep;
  recipe.acknowledgedSignature = signature;
  if (recipe.lastApplied) recipe.lastApplied.signature = signature;
  E.saveRecipe(recipePath(userData), recipe);
  if (mirrorRecipe) mirror(userData);
  return { adopted, removed, paused, backup };
}

module.exports = { removeOps, removeMissingSettings, adoptGame, factoryRestoreGameRunning, findGame, isGameDir, pakOf, gameRunning, loadOrInit, save, recipePath, describe, status, check, disableMissingSettings, apply, restoreLast, restoreFactory, looseVehicleFiles, latestBackup, backupsRoot, mirrorDir, mirrorFile, recordWrite, sig, E };
