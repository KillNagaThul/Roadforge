'use strict';
// Lógica común de "Mis modificaciones" (editor y herramienta aparte).
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execSync } = require('child_process');
const E = require('./receta-engine.cjs');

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
function save(userData, r) { E.saveRecipe(recipePath(userData), r); mirror(userData); }

// ---- textos para la ventana
const NOMBRES = {
  terrainDeformationFactor: 'Factor de deformación del terreno',
  torque: 'Fuerza del motor', angularVelocity: 'Velocidad de la marcha', gearRatio: 'Relación de la marcha', responsiveness: 'Respuesta del motor',
  brakesDelay: 'Retardo de frenos', maxDeltaAngVel: 'Aceleración del motor', maxFuelTankVolume: 'Capacidad del depósito', startFuelTankVolume: 'Combustible inicial',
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
  brakesDelay: "Brake delay", maxDeltaAngVel: "Engine acceleration", maxFuelTankVolume: "Fuel tank capacity", startFuelTankVolume: "Starting fuel",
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
  const PIEZAS = { prop_field_service_truck: L("Servicio de campo", "Field service"), prop_mobile_recover_target: L("Recuperar vehículos", "Vehicle recovery"), prop_mobile_resource_storage: L("Almacén de recursos (zona de recursos)", "Resource storage (resource zone)"), prop_truck_extrusion_scanner: L("Escáner de terreno", "Terrain scanner"), prop_truck_view_winch_controller: L("Control del cabrestante", "Winch control"), prop_truck_view_actions_mapper: L("Menú de acciones (recuperar, zona de recursos, cabrestante…)", "Actions menu (recovery, resource zone, winch…)"), RecoveryMarker: L("Marcador de recuperación", "Recovery marker"), RecoveryOffscreenMarker: L("Marcador de recuperación fuera de pantalla", "Off-screen recovery marker"), ResourceStorage: L("Punto de uso del almacén de recursos", "Resource storage access point"), TruckWinchUnit: L("Red: cabrestante", "Network: winch"), TruckMobileBaseUnit: L("Red: base móvil", "Network: mobile base"), centerOfMassOffset: L("Centro de gravedad", "Center of gravity") };
  const CAMPOS = { recoveryTargetDetails: L("recuperación", "recovery"), resourceStorageAccessDetails: L("almacén de recursos", "resource storage"), prop_objective_scanner: L("escáner", "scanner"), objectiveScanner: L("escáner", "scanner"), centerOfMassOffset: L("centro de gravedad", "center of gravity") };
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
  const states = { 'Nuevo': 'New', 'Nuevo (tienda)': 'New (shop)', 'Restaurado': 'Restored', 'Oxidado': 'Rusty' };
  return name.replace(/ · (Nuevo(?: \(tienda\))?|Restaurado|Oxidado)$/, (_, state) => ' · ' + states[state]);
}
function describe(recipe, locale) {
  const groups = new Map();
  recipe.ops.forEach((op, i) => {
    const key = op.group || vehName(op.veh || '');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({ i, label: opLabel(op, locale), disabled: !!op.disabled, source: op.source || '', kind: op.kind, veh: op.veh || '', group: !!op.group, base: op.base == null ? null : String(op.base), value: op.value == null ? null : String(op.value) });
  });
  return [...groups.entries()].map(([name, items]) => ({ name, displayName: displayName(name, locale), items }));
}

function status(gameDir, recipe) {
  const out = { gameDir, pak: null, pakExists: false, running: gameRunning(), signature: null, lastApplied: recipe.lastApplied || null, changedSinceApply: false, total: recipe.ops.length, active: recipe.ops.filter(o => !o.disabled).length };
  if (gameDir && isGameDir(gameDir)) { out.pak = pakOf(gameDir); out.pakExists = true; out.signature = sig(out.pak); out.changedSinceApply = !!(recipe.lastApplied && recipe.lastApplied.signature !== out.signature); }
  return out;
}

const ENGLISH_DETAILS = {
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

function shortReport(report, locale) {
  return report.map((r, idx) => ({ i: idx, status: r.status, label: opLabel(r.op, locale), veh: displayName(r.op.group || vehName(r.op.veh), locale), detail: reportDetail(r.detail, locale) }));
}

function check(gameDir, recipe, locale) {
  const pak = pakOf(gameDir);
  const res = E.run(pak, recipe, { dryRun: true });
  return { summary: res.summary, report: shortReport(res.report, locale) };
}

function latestBackup() {
  const root = backupsRoot(); if (!fs.existsSync(root)) return null;
  const dirs = fs.readdirSync(root).filter(d => fs.existsSync(path.join(root, d, 'default_other.pak'))).sort();
  return dirs.length ? path.join(root, dirs[dirs.length - 1]) : null;
}

// Aplica la receta: copia de seguridad → pak nuevo verificado → sustituye → borra caché
function apply(gameDir, recipe, userData, opts) {
  opts = opts || {};
  const { locale } = opts;
  if (gameRunning()) throw new Error('RoadCraft está abierto. Ciérralo y vuelve a intentarlo.');
  const pak = pakOf(gameDir);
  const before = sig(pak);
  const res = E.run(pak, recipe, { outFile: pak + '.rcss-nuevo' });
  if (!res.written) {
    if (res.summary.otros) return { summary: res.summary, report: shortReport(res.report, locale), backup: null, changed: false };
    recipe.lastApplied = { when: new Date().toISOString(), signature: before, summary: res.summary, note: 'Nada que cambiar: tus modificaciones ya estaban.' };
    save(userData, recipe);
    return { summary: res.summary, report: shortReport(res.report, locale), backup: null, changed: false };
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
  return { summary: res.summary, report: shortReport(res.report, locale), backup: dir, changed: true, before, after };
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

// Piezas nuevas que el editor sabe añadir (centro de gravedad): se registran como pieza + ajustes
const ADDABLE = new Set(['centerOfMassOffset']);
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
  const res = E.mergeOps(r, ops, 'editor');
  if (r.lastApplied && r.lastApplied.signature === pakSigBefore) r.lastApplied.signature = pakSigAfter;
  save(userData, r);
  return Object.assign(res, { skipped });
}

module.exports = { findGame, isGameDir, pakOf, gameRunning, loadOrInit, save, recipePath, describe, status, check, apply, restoreLast, latestBackup, backupsRoot, mirrorDir, mirrorFile, recordWrite, sig, E };
