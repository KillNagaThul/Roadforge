'use strict';
// Gestor de mods de RoadCraft Suite Studio.
// Instala mods que se descomprimen sobre la carpeta del juego (los que traen "root\..."),
// guarda copia de lo que reemplazan, vuelve a aplicar "Mis modificaciones" encima
// y permite desinstalarlos dejando el juego como estaba.
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { createHash, randomUUID } = require('node:crypto');
const { Transform } = require('stream');
const { pipeline } = require('stream/promises');
const { execSync } = require('child_process');
const A = require('./receta-app.cjs');
const { forEntry } = require('./rf-original-values.cjs');
const { message } = require('./rf-messages.cjs');

const OTHER_REL = 'root/paks/client/default/default_other.pak';
const ALWAYS_CACHES = ['root/paks/client/default/default_ssl.pak.cache', 'root/paks/client/default/default_other.pak.cache', 'root/paks/client/resources.pak.cache'];

// Archivos que el autor pide meter DENTRO de un pak del juego (carpeta "ADD_TO_<nombre>.pak/...")
const ADD_RE = /(?:^|\/)ADD_TO_([^/]+\.pak)\/(.+)$/i;
// Formas que usan los autores para "esto va dentro del pak":
//   ADD_TO_<pak>/...   ·   pak_contents/...  (= default_other.pak)   ·   <nombre>.pak/... (carpeta con nombre de pak)
function addTarget(n) {
  let m = ADD_RE.exec(n); if (m) return { pak: m[1], inner: m[2] };
  if (/(^|\/)root\//i.test(n)) return null;
  m = /(?:^|\/)pak_contents\/(.+)$/i.exec(n); if (m) return { pak: 'default_other.pak', inner: m[1] };
  m = /(?:^|\/)([^/]+\.pak)\/(.+)$/i.exec(n); if (m) return { pak: m[1], inner: m[2] };
  return null;
}
function pakRelFor(gameDir, pakName) {
  const c = ['root/paks/client/default/' + pakName, 'root/paks/client/' + pakName];
  for (const r of c) if (gameDir && fs.existsSync(toAbs(gameDir, r))) return r;
  return null;
}
function entryCrc(pakFile, inner) { const en = readZipIndex(pakFile).find(e => e.name === inner); return en ? (en.crc >>> 0) : null; }
// Reescribe un pak cambiando solo las entradas indicadas (Map nombre -> Buffer), con verificación y vuelta atrás
function rewritePak(pakFile, repl) {
  const E = A.E; let pak = E.readPak(pakFile);
  for (const n of repl.keys()) if (!pak.entries.some(e => e.name === n)) throw new Error('El archivo ' + n + ' no existe dentro de ' + path.basename(pakFile) + '. Puede que el mod sea para otra versión del juego.');
  const tmp = pakFile + '.rcss-mod-tmp', rb = pakFile + '.rcss-rollback';
  try {
    E.writePak(pak, repl, tmp); pak = null;
    const chk = E.readPak(tmp);
    for (const [n, buf] of repl) { const got = E.readEntry(chk, n); if (!got || !got.equals(buf)) throw new Error('la comprobación del pak no coincidió'); }
  } catch (e) { fs.rmSync(tmp, { force: true }); throw e; }
  fs.renameSync(pakFile, rb);
  try { fs.renameSync(tmp, pakFile); } catch (e) { fs.renameSync(rb, pakFile); fs.rmSync(tmp, { force: true }); throw e; }
  fs.rmSync(rb, { force: true });
}
// Reescribe un pak avisando a "Mis modificaciones" y al editor de que el cambio es nuestro
// (si estaban al día antes, siguen al día después; así no salta "El juego ha cambiado").
async function rewritePakSynced(pakFile, repl, ctx) {
  ctx = ctx || {};
  const isOther = path.resolve(pakFile).toLowerCase().endsWith(path.join('default', 'default_other.pak').toLowerCase());
  let recipeSynced = false, edSig = null;
  if (isOther) { try { const r = A.loadOrInit(ctx.userData, ctx.bundled); recipeSynced = !!(r.lastApplied && r.lastApplied.signature === A.sig(pakFile)); } catch (e) { } }
  try { if (ctx.pakSig) edSig = await ctx.pakSig(pakFile); } catch (e) { }
  rewritePak(pakFile, repl);
  if (recipeSynced) { try { const r = A.loadOrInit(ctx.userData, ctx.bundled); r.lastApplied.signature = A.sig(pakFile); A.save(ctx.userData, r); } catch (e) { } }
  if (edSig && ctx.onPakRewritten) { try { await ctx.onPakRewritten(pakFile, edSig); } catch (e) { } }
}
function stamp() { const d = new Date(), p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}-${p(d.getMinutes())}-${p(d.getSeconds())}`; }
function modsRoot() { return path.join(A.backupsRoot(), 'Mods'); }
function registryFile() { return path.join(modsRoot(), 'mods_instalados.json'); }
function toAbs(gameDir, rel) { return path.join(gameDir, ...rel.split('/')); }
function fmtMB(n) { return (n / 1048576).toFixed(n > 104857600 ? 0 : 1) + ' MB'; }

function gameRunning() {
  if (process.platform !== 'win32') return false;
  try { const out = execSync('tasklist /FO CSV /NH', { encoding: 'utf8', windowsHide: true }); return /"(?:roadcraft|roadcraft - retail|roadcraft-win64-shipping)\.exe"/i.test(out); } catch (e) { return false; }
}
function assertClosed() { if (gameRunning() || A.gameRunning()) throw new Error('RoadCraft está abierto. Ciérralo y vuelve a intentarlo.'); }

// ---------------------------------------------------------------- registro
function loadRegistry() {
  try { const r = JSON.parse(fs.readFileSync(registryFile(), 'utf8')); if (r && Array.isArray(r.mods)) return r; } catch (e) { }
  return { format: 'rcss-mods', version: 1, mods: [] };
}
function saveRegistry(r) {
  fs.mkdirSync(modsRoot(), { recursive: true });
  const f = registryFile(), tmp = f + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(r, null, 1), 'utf8'); fs.renameSync(tmp, f);
}

// ---------------------------------------------------------------- lectura de zip sin cargarlo en memoria
function readZipIndex(file) {
  const fd = fs.openSync(file, 'r');
  try {
    const size = fs.fstatSync(fd).size;
    const tailLen = Math.min(size, 66000 + 20 + 56);
    const tail = Buffer.alloc(tailLen); fs.readSync(fd, tail, 0, tailLen, size - tailLen);
    const e = tail.lastIndexOf(Buffer.from('PK\x05\x06', 'binary'));
    if (e < 0) throw new Error('El archivo no es un .zip válido (o está a medio descargar).');
    let n = tail.readUInt16LE(e + 10), cdSize = tail.readUInt32LE(e + 12), cdOff = tail.readUInt32LE(e + 16);
    if (n === 0xFFFF || cdSize === 0xFFFFFFFF || cdOff === 0xFFFFFFFF) {
      const loc = tail.lastIndexOf(Buffer.from('PK\x06\x07', 'binary'), e);
      if (loc < 0) throw new Error('Formato de zip no reconocido.');
      const z64off = Number(tail.readBigUInt64LE(loc + 8));
      const z = Buffer.alloc(56); fs.readSync(fd, z, 0, 56, z64off);
      if (z.readUInt32LE(0) !== 0x06064b50) throw new Error('Formato de zip no reconocido.');
      n = Number(z.readBigUInt64LE(32)); cdSize = Number(z.readBigUInt64LE(40)); cdOff = Number(z.readBigUInt64LE(48));
    }
    const cd = Buffer.alloc(cdSize); fs.readSync(fd, cd, 0, cdSize, cdOff);
    const entries = []; let pos = 0;
    for (let k = 0; k < n; k++) {
      if (cd.readUInt32LE(pos) !== 0x02014b50) throw new Error('El índice del zip está dañado.');
      const flags = cd.readUInt16LE(pos + 8), method = cd.readUInt16LE(pos + 10), crc = cd.readUInt32LE(pos + 16);
      let cs = cd.readUInt32LE(pos + 20), us = cd.readUInt32LE(pos + 24);
      const fnl = cd.readUInt16LE(pos + 28), exl = cd.readUInt16LE(pos + 30), cml = cd.readUInt16LE(pos + 32);
      let off = cd.readUInt32LE(pos + 42);
      const name = cd.toString(flags & 0x800 ? 'utf8' : 'latin1', pos + 46, pos + 46 + fnl);
      if (us === 0xFFFFFFFF || cs === 0xFFFFFFFF || off === 0xFFFFFFFF) {
        let i = pos + 46 + fnl; const end = i + exl;
        while (i + 4 <= end) {
          const id = cd.readUInt16LE(i), sz = cd.readUInt16LE(i + 2); let j = i + 4;
          if (id === 1) {
            if (us === 0xFFFFFFFF) { us = Number(cd.readBigUInt64LE(j)); j += 8; }
            if (cs === 0xFFFFFFFF) { cs = Number(cd.readBigUInt64LE(j)); j += 8; }
            if (off === 0xFFFFFFFF) { off = Number(cd.readBigUInt64LE(j)); }
          }
          i += 4 + sz;
        }
      }
      entries.push({ name, method, crc, csize: cs, usize: us, off, encrypted: !!(flags & 1) });
      pos += 46 + fnl + exl + cml;
    }
    for (const en of entries) {
      const lh = Buffer.alloc(30); fs.readSync(fd, lh, 0, 30, en.off);
      if (lh.readUInt32LE(0) !== 0x04034b50) throw new Error('El zip está dañado (' + en.name + ').');
      en.dataStart = en.off + 30 + lh.readUInt16LE(26) + lh.readUInt16LE(28);
    }
    return entries;
  } finally { fs.closeSync(fd); }
}

let CRC_T = null;
function crcUpd(c, buf) {
  if (zlib.crc32) return zlib.crc32(buf, c);
  if (!CRC_T) { CRC_T = new Int32Array(256); for (let n = 0; n < 256; n++) { let x = n; for (let k = 0; k < 8; k++) x = x & 1 ? 0xEDB88320 ^ (x >>> 1) : x >>> 1; CRC_T[n] = x; } }
  c = ~c; for (let i = 0; i < buf.length; i++) c = CRC_T[(c ^ buf[i]) & 0xFF] ^ (c >>> 8); return (~c) >>> 0;
}
async function extractEntry(zipFile, en, outFile, onBytes) {
  let crc = 0, size = 0;
  const check = new Transform({ transform(chunk, enc, cb) { crc = crcUpd(crc, chunk) >>> 0; size += chunk.length; if (size > en.usize) return cb(new Error('El tamaño real del archivo no coincide con el ZIP.')); if (onBytes) onBytes(chunk.length); cb(null, chunk); } });
  const src = en.csize > 0 ? fs.createReadStream(zipFile, { start: en.dataStart, end: en.dataStart + en.csize - 1, highWaterMark: 4 << 20 }) : require('stream').Readable.from([]);
  const steps = [src];
  if (en.method === 8) steps.push(zlib.createInflateRaw());
  else if (en.method !== 0) throw new Error('El zip usa una compresión que no puedo leer (' + en.name + '). Descomprímelo y vuelve a comprimirlo como .zip normal.');
  steps.push(check, fs.createWriteStream(outFile));
  await pipeline(...steps);
  if (size !== en.usize || (crc >>> 0) !== (en.crc >>> 0)) throw new Error('Un archivo del mod salió dañado al descomprimir (' + en.name + '). Vuelve a descargar el mod.');
}

// ---------------------------------------------------------------- analizar el mod
function niceName(zipFile) {
  let b = path.basename(zipFile).replace(/\.zip$/i, '');
  const m = /^(.+?)[\s_-]+\d+[\s_-]+\d+[\s_-]+\d{4}-\d\d-\d\dT[\d-]+Z?(?:[\s_-]+\w+)?$/.exec(b) || /^(.+?)-\d+-[\d-]+-\d{9,}$/.exec(b);
  if (m) b = m[1];
  return b.replace(/_/g, ' ').trim();
}
function vehicleBundle(files) {
  const pattern = /^ssl\/autogen_designer_wizard\/trucks\/(?:base\/)?([a-z0-9_]+)\/([a-z0-9_]+\.(?:cls|sso))$/;
  if (!files.some(entry => entry.name.startsWith('ssl/'))) return null;
  const items = files.map(entry => ({ entry, match: pattern.exec(entry.name) }));
  const filesSeen = new Set(files.map(entry => entry.name));
  const size = files.reduce((total, entry) => total + entry.usize, 0);
  if (!files.length || filesSeen.size !== files.length || files.length > 200 || size > 32*1024*1024 ||
    items.some(({entry, match}) => !match || entry.usize < 1 || entry.usize > 4*1024*1024 || ![0,8].includes(entry.method))) {
    throw new Error('El ZIP no tiene una estructura válida de mod completo de vehículo.');
  }
  const vehicles = [...new Set(items.map(({entry, match}) => entry.name.slice(0,entry.name.lastIndexOf('/') + 1) + match[1] + '.cls'))];
  if (vehicles.some(file => !filesSeen.has(file) || !forEntry(file))) throw new Error('Falta una definición completa para un vehículo conocido.');
  return { vehicles, entries: files, size };
}
async function verifyVehicleBundle(zipFile, bundle, folder) {
  const decoder = new TextDecoder('utf-8', { fatal: true });
  for (const [i, entry] of bundle.entries.entries()) {
    const temporary = path.join(folder, String(i) + '.data');
    try {
      await extractEntry(zipFile, entry, temporary);
      const text = decoder.decode(fs.readFileSync(temporary));
      if (text.includes('\0') || !A.E.validateText(text)) throw new Error('El archivo del mod no es un CLS/SSO de texto válido: ' + entry.name);
    } finally { fs.rmSync(temporary, { force: true }); }
  }
}
function analyze(zipFile) {
  const all = readZipIndex(zipFile);
  if (all.some(e => e.encrypted)) throw new Error('El zip tiene contraseña; no se puede instalar desde aquí.');
  const files = all.filter(e => !e.name.endsWith('/'));
  const bundle = vehicleBundle(files);
  if (bundle) return { name: niceName(zipFile), bundle };
  const norm = (n) => n.replace(/\\/g, '/');
  // carpeta "root" del mod (puede venir dentro de otra carpeta)
  let prefix = null;
  for (const e of files) {
    const n = norm(e.name); let p = null;
    if (n.startsWith('root/')) p = ''; else { const i = n.indexOf('/root/'); if (i >= 0) p = n.slice(0, i + 1); }
    if (p !== null && (prefix === null || p.length < prefix.length)) prefix = p;
  }
  const items = []; const ignored = []; const adds = [];
  for (const e of files) {
    const n = norm(e.name);
    const am = addTarget(n);
    if (am) {
      const inner = am.inner;
      if (inner.split('/').some(s => s === '..' || s === '') || /^[a-z]:/i.test(inner)) throw new Error('El zip contiene rutas no válidas (' + n + '). No se instala.');
      adds.push({ pak: am.pak, inner, entry: e }); continue;
    }
    if (prefix === null || !n.startsWith(prefix + 'root/')) { ignored.push(prefix === null ? n : (n.slice(prefix.length) || n)); continue; }
    const rel = n.slice(prefix.length);
    if (rel.split('/').some(s => s === '..' || s === '') || /^[a-z]:/i.test(rel)) throw new Error('El zip contiene rutas no válidas (' + n + '). No se instala.');
    items.push({ rel, entry: e });
  }
  if (!items.length && !adds.length) throw new Error(prefix === null ? 'Este mod no trae la carpeta "root" del juego ni archivos para meter dentro de un pak ("pak_contents" o "ADD_TO_..."), así que no sé dónde va. Instálalo siguiendo las instrucciones de su autor.' : 'La carpeta "root" del mod está vacía.');
  return { name: niceName(zipFile), items, ignored, adds, total: items.reduce((s, x) => s + x.entry.usize, 0) };
}
function cachesFor(rels) {
  const out = new Set(ALWAYS_CACHES);
  for (const r of rels) if (r.toLowerCase().endsWith('.pak')) out.add(r + '.cache');
  return [...out];
}
function freeBytes(dir) { try { const s = fs.statfsSync(dir); return Number(s.bavail) * Number(s.bsize); } catch (e) { return Infinity; } }

// Cambios del mod que pisan tus modificaciones (mismo ajuste cambiado por los dos)
// Se compara el pak del mod (con tus cambios aplicados en memoria) con tu pak de antes del mod.
// Si un archivo tuyo queda igual, el mod no lo toca. Si queda distinto, el mod cambia algo en él:
// se avisa del archivo y de los ajustes tuyos que el mod también cambiaba (se queda tu valor).
function overlapReport(modPakFile, prePakFile, recipe) {
  const E = A.E; const mod = E.readPak(modPakFile), pre = E.readPak(prePakFile);
  const crcM = new Map(mod.entries.map(e => [e.name, e.crc])), crcP = new Map(pre.entries.map(e => [e.name, e.crc]));
  const byFile = new Map();
  for (const op of recipe.ops) { if (op.disabled) continue; if (!byFile.has(op.file)) byFile.set(op.file, []); byFile.get(op.file).push(op); }
  const files = []; const leaves = [];
  for (const [f, ops] of byFile) {
    if (!crcM.has(f) || !crcP.has(f) || crcM.get(f) === crcP.get(f)) continue;
    const modText = E.readEntry(mod, f).toString('utf8'), preText = E.readEntry(pre, f).toString('utf8');
    const { files: out } = E.applyOps((x) => { if (x === f) return modText; return crcM.has(x) ? E.readEntry(mod, x).toString('utf8') : null; }, ops);
    const after = out.get(f) || modText;
    if (after === preText) continue; // el mod no cambia nada tuyo en este archivo
    files.push({ file: f, veh: ops[0].veh || '' });
    const tree = E.parse(E.splitLines(modText));
    for (const op of ops) {
      if (op.kind !== 'set' || op.base === undefined) continue;
      const n = E.findNode(tree, op.path); if (!n || n.kind !== 'leaf') continue;
      const v = E.bare(n.value);
      if (v !== op.base && v !== op.value) leaves.push({ file: f, veh: op.veh || '', path: op.path.join(' › '), mod: v, tuyo: op.value });
    }
  }
  return { files, leaves };
}

// ---------------------------------------------------------------- estado
function modState(gameDir, mod) {
  if (!gameDir || !A.isGameDir(gameDir) || (mod.gameDir && path.resolve(gameDir).toLowerCase() !== mod.gameDir)) return 'sin-juego';
  for (const j of (mod.injects || [])) {
    const p = toAbs(gameDir, j.rel);
    if (!fs.existsSync(p)) return 'desaparecido';
    try { if (entryCrc(p, j.inner) !== j.crc) return 'desaparecido'; } catch (e) { return 'desaparecido'; }
  }
  for (const f of mod.files) {
    const p = toAbs(gameDir, f.rel);
    if (!fs.existsSync(p)) return 'desaparecido';
    if (f.rel === OTHER_REL) continue; // este lo cambian tus modificaciones y el editor
    if (fs.statSync(p).size !== f.size) return 'desaparecido';
  }
  return 'instalado';
}
function list(gameDir) {
  const r = loadRegistry();
  return r.mods.map(m => ({ id: m.id, name: m.name, zipName: m.zipName, installed: m.installed, count: m.files.length + (m.injects || []).length, size: m.size, vehicleBundle: m.vehicleBundle, editedFiles: m.editedFiles || 0, touchesOther: m.files.some(f => f.rel === OTHER_REL) || (m.injects || []).some(j => j.rel === OTHER_REL), injects: (m.injects || []).length, state: modState(gameDir, m), lastReport: m.lastReport || null }));
}

// ---------------------------------------------------------------- previsualizar
function preview(gameDir, zipFile) {
  const info = analyze(zipFile);
  if (info.bundle) return { name: info.name, zip: zipFile, vehicleBundle: info.bundle.vehicles, files: info.bundle.entries.length, size: info.bundle.size, sizeText: fmtMB(info.bundle.size), replaced: [], newFiles: 0, clashes: [], ignored: [] };
  const reg = loadRegistry();
  const owners = new Map(); for (const m of reg.mods) for (const f of m.files) owners.set(f.rel, m.name);
  const clashes = [...new Set(info.items.map(x => owners.get(x.rel)).filter(Boolean))];
  const replaced = info.items.filter(x => fs.existsSync(toAbs(gameDir, x.rel))).map(x => x.rel);
  const paks = info.items.filter(x => /\.pak$/i.test(x.rel)).map(x => x.rel);
  const injects = info.adds.map(a => ({ pak: a.pak, file: a.inner.split('/').pop(), inner: a.inner, found: !!pakRelFor(gameDir, a.pak) }));
  const injKeys = new Map(); for (const m of reg.mods) for (const j of (m.injects || [])) injKeys.set(j.rel + '::' + j.inner, m.name);
  for (const a of info.adds) { const r = pakRelFor(gameDir, a.pak); if (!r) continue; const o = injKeys.get(r + '::' + a.inner) || owners.get(r); if (o) clashes.push(o); }
  return { injects, name: info.name, zip: zipFile, files: info.items.length, size: info.total, sizeText: fmtMB(info.total), replaced, newFiles: info.items.length - replaced.length, paks, touchesOther: info.items.some(x => x.rel === OTHER_REL) || info.adds.some(a => pakRelFor(gameDir, a.pak) === OTHER_REL), clashes: [...new Set(clashes)], ignored: info.ignored.slice(0, 20), sameName: reg.mods.some(m => m.name === info.name) };
}

function vehicleGameClosed(ctx) {
  if ((ctx?.isGameRunning ?? A.factoryRestoreGameRunning)()) throw new Error('RoadCraft está abierto. Ciérralo y vuelve a intentarlo.');
}
function activeVehicleMods(gameDir) {
  return gameDir ? list(gameDir).filter(mod => mod.vehicleBundle && mod.state === 'instalado') : [];
}

function recordVehicleTransition(registry, gameDir, before, after) {
  registry.vehicleTransitions = [...(registry.vehicleTransitions || []), {
    gameDir: path.resolve(gameDir).toLowerCase(), before, after,
  }].slice(-30);
}

function legacyVehicleChange(mod, pakFile, previous) {
  const snapshot = path.join(mod.backupDir,'default_other.pak');
  try {
    if (String(fs.statSync(snapshot).size) !== previous.split(':')[0]) return false;
    const before = readZipIndex(snapshot);
    const current = new Map(readZipIndex(pakFile).map(entry => [entry.name,entry]));
    const owned = new Map(mod.injects.map(entry => [entry.inner,entry.crc]));
    if (before.length !== current.size) return false;
    return before.every(entry => {
      const after = current.get(entry.name);
      if (!after) return false;
      if (owned.has(entry.name)) return after.crc === owned.get(entry.name);
      return after.crc === entry.crc && after.usize === entry.usize;
    });
  } catch { return false; }
}

function isManagedPakChange(gameDir, previous, current) {
  if (!previous || previous === current) return false;
  const root = path.resolve(gameDir).toLowerCase();
  const registry = loadRegistry();
  for (const transition of [...(registry.vehicleTransitions || [])].reverse()) {
    if (transition.gameDir !== root || transition.after !== current) continue;
    current = transition.before;
    if (current === previous) return true;
  }
  const pakFile = A.pakOf(gameDir);
  if (current !== A.sig(pakFile)) return false;
  const candidates = registry.mods.filter(mod => mod.vehicleBundle && !mod.recordedTransition &&
    mod.gameDir === root && modState(gameDir,mod) === 'instalado');
  return candidates.length === 1 && legacyVehicleChange(candidates[0],pakFile,previous);
}

function activeVehicleFiles(gameDir) {
  const root = path.resolve(gameDir).toLowerCase();
  return new Set(loadRegistry().mods.filter(mod => mod.vehicleBundle && mod.gameDir === root && modState(gameDir,mod) === 'instalado')
    .flatMap(mod => mod.injects.map(entry => entry.inner)));
}
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const gameKey = dir => path.resolve(dir).toLowerCase();
const modZipHash = mod => mod.zipHash || sha256(fs.readFileSync(mod.zipPath));

function vehicleWheelScope(pakFile, entryName) {
  const gameDir = path.resolve(pakFile,'../../../../..');
  if (gameKey(A.pakOf(gameDir)) !== gameKey(pakFile)) return '';
  const owner = loadRegistry().mods.find(mod => mod.vehicleBundle && mod.gameDir === gameKey(gameDir) &&
    mod.injects.some(entry => entry.inner === entryName) && modState(gameDir,mod) === 'instalado');
  return owner ? modZipHash(owner) : '';
}

function saveVehicleEdits(gameDir, replacements, ctx, currentPak) {
  const registry = loadRegistry();
  const owners = registry.mods.filter(mod => mod.vehicleBundle && mod.gameDir === gameKey(gameDir) &&
    mod.injects.some(entry => replacements.has(entry.inner)));
  if (!owners.length) return null;
  vehicleGameClosed(ctx);
  const pakFile = A.pakOf(gameDir);
  const pak = currentPak || A.E.readPak(pakFile);
  let legacyBase;
  if (owners.length === 1 && !owners[0].recordedTransition && ctx?.userData) {
    try {
      const currentRecipe = A.E.loadRecipe(A.recipePath(ctx.userData));
      const previous = currentRecipe.lastApplied?.signature;
      if (previous && legacyVehicleChange(owners[0],pakFile,previous)) legacyBase = previous;
    } catch (error) { console.warn(error.message); }
  }
  const collections = registry.vehicleEdits ||= [];
  const edits = new Set();
  for (const owner of owners) {
    owner.zipHash = modZipHash(owner);
    let custom = collections.find(x => x.gameDir === owner.gameDir && x.zipHash === owner.zipHash);
    if (!custom) {
      custom = {gameDir:owner.gameDir,zipHash:owner.zipHash,files:[]};
      collections.push(custom);
    }
    const editFolder = fs.mkdtempSync(path.join(owner.backupDir,'custom-'));
    for (const entry of owner.injects) {
      const current = A.E.readEntry(pak,entry.inner);
      if (!current || sha256(current) !== entry.active) throw new Error('El mod cambió fuera de Roadforge. Se conserva el PAK actual.');
      if (!replacements.has(entry.inner)) continue;
      const bytes = replacements.get(entry.inner);
      if (!A.E.validateText(bytes.toString('utf8'))) throw new Error('El archivo del vehículo quedaría mal formado.');
      entry.baseMod ||= entry.active;
      entry.active = sha256(bytes);
      custom.files = custom.files.filter(file => file.entry !== entry.inner);
      if (entry.active !== entry.baseMod) {
        const file = path.join(editFolder,randomUUID() + '.txt');
        fs.writeFileSync(file,bytes,{flag:'wx'});
        custom.files.push({entry:entry.inner,file,base:entry.baseMod,sha256:entry.active});
      }
      edits.add(entry.inner);
    }
    owner.editedFiles = custom.files.length;
  }
  const backupDir = fs.mkdtempSync(path.join(owners[0].backupDir,'before-edit-'));
  const backup = commitVehiclePak(pakFile,pak,replacements,backupDir,ctx,(built,before,after)=>{
    const checksums = new Map(built.entries.map(entry=>[entry.name,entry.crc]));
    for (const owner of owners) for (const entry of owner.injects) entry.crc = checksums.get(entry.inner);
    if (legacyBase) recordVehicleTransition(registry,gameDir,legacyBase,before);
    recordVehicleTransition(registry,gameDir,before,after);
    saveRegistry(registry);
  });
  return {backup,entries:edits};
}

function commitVehiclePak(pakFile, pak, replacements, backupDir, ctx, save) {
  const temp = pakFile + '.roadforge-' + randomUUID();
  const rollback = temp + '.rollback';
  const cache = pakFile + '.cache';
  const cached = temp + '.cache';
  const backup = path.join(backupDir,'default_other.pak');
  const before = sha256(pak.buf);
  const beforeSignature = A.sig(pakFile);
  let replaced = false, movedCache = false;
  try {
    fs.copyFileSync(pakFile,backup,fs.constants.COPYFILE_EXCL);
    if (sha256(fs.readFileSync(backup)) !== before) throw new Error('No se pudo verificar la copia del PAK.');
    fs.copyFileSync(backup,rollback,fs.constants.COPYFILE_EXCL);
    A.E.writePak(pak,replacements,temp);
    const built = A.E.readPak(temp);
    if (built.entries.length !== pak.entries.length ||
      built.entries.some((entry,i) => entry.name !== pak.entries[i].name || (!replacements.has(entry.name) && entry.crc !== pak.entries[i].crc)) ||
      [...replacements].some(([name,bytes]) => !A.E.readEntry(built,name)?.equals(bytes))) {
      throw new Error('No se pudo verificar el PAK con el mod.');
    }
    vehicleGameClosed(ctx);
    if (sha256(fs.readFileSync(pakFile)) !== before) throw new Error('El PAK cambió durante la operación. Vuelve a intentarlo.');
    if (fs.existsSync(cache)) {
      fs.copyFileSync(cache,path.join(backupDir,'default_other.pak.cache'),fs.constants.COPYFILE_EXCL);
      fs.renameSync(cache,cached);
      movedCache = true;
    }
    fs.renameSync(temp,pakFile);
    replaced = true;
    save(built, beforeSignature, A.sig(pakFile));
  } catch (error) {
    try {
      if (replaced) fs.renameSync(rollback,pakFile);
      if (movedCache) fs.renameSync(cached,cache);
    } catch (rollbackError) {
      throw new Error('No se pudo completar la reversión. Copia de seguridad / Backup: ' + backup, {cause:rollbackError});
    }
    throw error;
  } finally {
    try { fs.rmSync(temp,{force:true}); } catch (error) { console.warn(error); }
  }
  for(const file of [rollback,cached]) {
    try { fs.rmSync(file,{force:true}); } catch(error) { console.warn(error); }
  }
  return backup;
}

async function activateVehicle(gameDir, zip, ctx, name = niceName(zip)) {
  vehicleGameClosed(ctx);
  if (!A.isGameDir(gameDir)) throw new Error('No encuentro la carpeta de RoadCraft.');
  const pakFile = A.pakOf(gameDir);
  const id = 'vehicle-' + randomUUID();
  const backupDir = path.join(modsRoot(),id);
  fs.mkdirSync(backupDir,{recursive:true});
  const snapshot = path.join(backupDir,'mod.zip');
  fs.copyFileSync(zip,snapshot,fs.constants.COPYFILE_EXCL);
  const {bundle}=analyze(snapshot);
  if (!bundle) throw new Error('El ZIP no contiene un mod completo de vehículo.');
  await verifyVehicleBundle(snapshot,bundle,backupDir);
  const replacements = new Map();
  for (const [i,entry] of bundle.entries.entries()) {
    const outfile = path.join(backupDir,'patch-'+i);
    try {
      await extractEntry(snapshot,entry,outfile);
      replacements.set(entry.name,fs.readFileSync(outfile));
    } finally { fs.rmSync(outfile,{force:true}); }
  }
  const registry = loadRegistry();
  const zipHash = sha256(fs.readFileSync(snapshot));
  const bases = new Map([...replacements].map(([file,bytes])=>[file,sha256(bytes)]));
  const custom = (registry.vehicleEdits || []).find(item=>item.gameDir===gameKey(gameDir)&&item.zipHash===zipHash);
  for (const edit of custom?.files || []) {
    if (bases.get(edit.entry)!==edit.base) throw new Error('La personalización guardada pertenece a otra versión del mod.');
    const bytes=fs.readFileSync(edit.file);
    if (sha256(bytes)!==edit.sha256) throw new Error('La copia de los ajustes del mod no coincide.');
    replacements.set(edit.entry,bytes);
  }
  for (const mod of registry.mods) {
    if (mod.gameDir && mod.gameDir !== path.resolve(gameDir).toLowerCase()) continue;
    if (mod.files.some(file => file.rel === OTHER_REL) || (mod.injects || []).some(entry => entry.rel === OTHER_REL && replacements.has(entry.inner))) {
      throw new Error('Ya hay un mod instalado que modifica estos mismos archivos. Desactívalo primero.');
    }
  }
  const pak=A.E.readPak(pakFile);
  const originals=[];
  for(const [i,[name,bytes]] of [...replacements].entries()) {
    const original = A.E.readEntry(pak,name);
    if (!original) throw new Error('Falta una entrada del vehículo en el PAK de esta versión del juego.');
    const saved='entry-'+i;
    fs.writeFileSync(path.join(backupDir,saved),original,{flag:'wx'});
    originals.push({rel:OTHER_REL,pak:'default_other.pak',inner:name,saved,sha256:sha256(original),baseMod:bases.get(name),active:sha256(bytes)});
  }
  if (originals.every(entry=>entry.baseMod===entry.sha256)) throw new Error('El mod ya está incorporado en el PAK. Restaura primero una copia original para poder retirarlo.');
  const backup=commitVehiclePak(pakFile,pak,replacements,backupDir,ctx,(built,before,after)=>{
    const crc=new Map(built.entries.map(entry=>[entry.name,entry.crc]));
    const injects=originals.map(entry=>({...entry,crc:crc.get(entry.inner)}));
    registry.mods.push({id,name,gameDir:path.resolve(gameDir).toLowerCase(),zipName:path.basename(zip),zipPath:snapshot,installed:new Date().toISOString(),recordedTransition:true,zipHash,editedFiles:custom?.files.length || 0,size:bundle.size,vehicleBundle:bundle.vehicles,files:[],injects,backupDir});
    recordVehicleTransition(registry,gameDir,before,after);
    saveRegistry(registry);
  });
  return {name,files:replacements.size,replaced:replacements.size,backup,recipe:null,vehicleBundle:bundle.vehicles};
}

function deactivateVehicle(gameDir,mod,registry,ctx) {
  vehicleGameClosed(ctx);
  if (!A.isGameDir(gameDir) || path.resolve(gameDir).toLowerCase() !== mod.gameDir) throw new Error('Elige la carpeta de RoadCraft donde se activó este mod.');
  const pakFile=A.pakOf(gameDir);
  const pak=A.E.readPak(pakFile);
  const replacements=new Map();
  for(const entry of mod.injects) {
    const active=A.E.readEntry(pak,entry.inner);
    if (!active || sha256(active)!==entry.active) throw new Error('Los archivos del mod cambiaron desde su activación. Se conserva el PAK actual.');
    const original=fs.readFileSync(path.join(mod.backupDir,entry.saved));
    if (sha256(original)!==entry.sha256) throw new Error('La copia original del vehículo no coincide. Se conserva el PAK actual.');
    replacements.set(entry.inner,original);
  }
  let legacyBase;
  if (!mod.recordedTransition && ctx?.userData) {
    try {
      const recipe = A.E.loadRecipe(A.recipePath(ctx.userData));
      const previous = recipe.lastApplied?.signature;
      if (previous && legacyVehicleChange(mod,pakFile,previous)) legacyBase = previous;
    } catch (error) { console.warn(error.message); }
  }
  const backupDir=fs.mkdtempSync(path.join(mod.backupDir,'before-disable-'));
  const backup=commitVehiclePak(pakFile,pak,replacements,backupDir,ctx,(_built,before,after)=>{
    registry.mods=registry.mods.filter(item=>item.id!==mod.id);
    recordVehicleTransition(registry,gameDir,legacyBase ?? before,after);
    saveRegistry(registry);
  });
  return {name:mod.name,backup,recipe:null,vehicleBundle:mod.vehicleBundle};
}

// ---------------------------------------------------------------- instalar
async function install(gameDir, zipFile, ctx, progress) {
  progress = progress || (() => { });
  if (!gameDir || !A.isGameDir(gameDir)) throw new Error('No encuentro la carpeta de RoadCraft. Pulsa "Cambiar carpeta" en Mis modificaciones.');
  assertClosed();
  const info = analyze(zipFile);
  if (info.bundle) throw new Error('Importa el mod y actívalo desde la lista de mods guardados.');
  const reg = loadRegistry();
  const owners = new Map(); for (const m of reg.mods) for (const f of m.files) owners.set(f.rel, m.name);
  const clash = info.items.find(x => owners.has(x.rel));
  if (clash) throw new Error(`Este mod cambia los mismos archivos que "${owners.get(clash.rel)}", que ya está instalado. Desinstala ese primero (si son versiones distintas del mismo mod, instala solo una).`);
  const injKeys = new Map(); for (const m of reg.mods) for (const j of (m.injects || [])) injKeys.set(j.rel + '::' + j.inner, m.name);
  const adds = info.adds.map(a => { const rel = pakRelFor(gameDir, a.pak); if (!rel) throw new Error('El mod pide añadir archivos dentro de ' + a.pak + ', pero no encuentro ese archivo en el juego.'); return Object.assign({ rel }, a); });
  for (const a of adds) { const o = injKeys.get(a.rel + '::' + a.inner) || (!info.items.some(x => x.rel === a.rel) && owners.get(a.rel)); if (o) throw new Error(`Este mod cambia los mismos archivos que "${o}", que ya está instalado. Desinstala ese primero (si son versiones distintas del mismo mod, instala solo una).`); }
  const id = stamp() + '_' + info.name.replace(/[^\w.-]+/g, '_').slice(0, 40);
  const bdir = path.join(modsRoot(), id); const odir = path.join(bdir, 'originales');
  const rels = info.items.map(x => x.rel); const caches = cachesFor(rels.concat(adds.map(a => a.rel)));
  const existing = rels.filter(r => fs.existsSync(toAbs(gameDir, r)));
  // espacio libre
  const needBackup = existing.reduce((s, r) => s + fs.statSync(toAbs(gameDir, r)).size, 0);
  const injPakBytes = [...new Set(adds.map(a => a.rel))].reduce((s, r) => s + fs.statSync(toAbs(gameDir, r)).size, 0);
  if (freeBytes(gameDir) < info.total + injPakBytes + 300 * 1048576) throw new Error('No hay espacio suficiente en el disco del juego (hacen falta unos ' + fmtMB(info.total + 300 * 1048576) + ').');
  fs.mkdirSync(odir, { recursive: true });
  if (freeBytes(odir) < needBackup + 400 * 1048576) throw new Error('No hay espacio suficiente en Documentos para la copia de seguridad (' + fmtMB(needBackup + 400 * 1048576) + ').');

  // 1) copia de seguridad de lo que se va a reemplazar
  progress({ step: 'Copia de seguridad de los archivos del juego…', pct: 2 });
  const backed = [];
  try {
    for (const r of existing.concat(caches.filter(c => fs.existsSync(toAbs(gameDir, c))))) {
      if (backed.includes(r)) continue;
      const src = toAbs(gameDir, r), dst = path.join(odir, ...r.split('/'));
      fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.copyFileSync(src, dst);
      if (fs.statSync(src).size !== fs.statSync(dst).size) throw new Error('la copia de ' + r + ' no se completó');
      backed.push(r);
    }
  } catch (e) { fs.rmSync(bdir, { recursive: true, force: true }); throw new Error('No se pudo hacer la copia de seguridad: ' + e.message + '. No se ha cambiado nada.'); }

  // 2) descomprimir todo a archivos temporales junto a su destino
  const tmps = []; let done = 0;
  try {
    for (const x of info.items) {
      const dst = toAbs(gameDir, x.rel); fs.mkdirSync(path.dirname(dst), { recursive: true });
      const tmp = dst + '.rcss-mod-tmp'; tmps.push([tmp, dst, x.rel]);
      progress({ step: 'Descomprimiendo ' + x.rel.split('/').pop() + '…', pct: 5 + Math.round(70 * done / Math.max(1, info.total)) });
      await extractEntry(zipFile, x.entry, tmp, (b) => { done += b; });
    }
  } catch (e) { for (const [t] of tmps) fs.rmSync(t, { force: true }); fs.rmSync(bdir, { recursive: true, force: true }); throw new Error(e.message + ' No se ha cambiado nada.'); }

  // 3) colocar los archivos (si algo falla, se deshace)
  progress({ step: 'Colocando los archivos en el juego…', pct: 78 });
  assertClosed();
  const placed = [];
  try {
    for (const [tmp, dst, rel] of tmps) { fs.renameSync(tmp, dst); placed.push(rel); }
  } catch (e) {
    for (const rel of placed) { const dst = toAbs(gameDir, rel), b = path.join(odir, ...rel.split('/')); try { if (fs.existsSync(b)) fs.copyFileSync(b, dst); else fs.rmSync(dst, { force: true }); } catch (x) { } }
    for (const [t] of tmps) fs.rmSync(t, { force: true });
    fs.rmSync(bdir, { recursive: true, force: true });
    throw new Error('No se pudieron colocar los archivos (' + e.message + '). Se ha dejado el juego como estaba.');
  }
  // 3b) meter dentro de los paks los archivos "ADD_TO_..." (lo que el autor pide hacer con 7-Zip)
  const injects = [];
  if (adds.length) {
    progress({ step: 'Añadiendo los archivos del mod dentro del juego…', pct: 80 });
    const byPak = new Map(); for (const a of adds) { if (!byPak.has(a.rel)) byPak.set(a.rel, []); byPak.get(a.rel).push(a); }
    const done = [];
    try {
      for (const [rel, list] of byPak) {
        const pakFile = toAbs(gameDir, rel); const E = A.E; const cur = E.readPak(pakFile); const repl = new Map();
        for (const a of list) {
          if (!cur.entries.some(e => e.name === a.inner)) throw new Error('El archivo ' + a.inner + ' no existe dentro de ' + a.pak + '. Puede que el mod sea para otra versión del juego.');
          const orig = E.readEntry(cur, a.inner); const keep = path.join(bdir, 'dentro_de_pak', a.pak, ...a.inner.split('/'));
          fs.mkdirSync(path.dirname(keep), { recursive: true }); fs.writeFileSync(keep, orig);
          const tmpF = path.join(bdir, 'tmp_' + injects.length); await extractEntry(zipFile, a.entry, tmpF); const nb = fs.readFileSync(tmpF); fs.rmSync(tmpF, { force: true });
          repl.set(a.inner, nb); injects.push({ rel, pak: a.pak, inner: a.inner, crc: 0, size: nb.length });
        }
        assertClosed(); await rewritePakSynced(pakFile, repl, ctx); done.push([rel, list]);
      }
    } catch (e) {
      // deshacer: devolver las entradas originales y los archivos colocados
      for (const [rel, list] of done) { try { const repl = new Map(list.map(a => [a.inner, fs.readFileSync(path.join(bdir, 'dentro_de_pak', a.pak, ...a.inner.split('/')))])); rewritePak(toAbs(gameDir, rel), repl); } catch (x) { } }
      for (const rel of placed) { const dst = toAbs(gameDir, rel), b = path.join(odir, ...rel.split('/')); try { if (fs.existsSync(b)) fs.copyFileSync(b, dst); else fs.rmSync(dst, { force: true }); } catch (x) { } }
      fs.rmSync(bdir, { recursive: true, force: true });
      throw new Error('No se pudieron añadir los archivos del mod dentro de ' + (adds[0] && adds[0].pak) + ' (' + e.message + '). Se ha dejado el juego como estaba.');
    }
  }
  for (const c of caches) fs.rmSync(toAbs(gameDir, c), { force: true });

  const mod = { injects, id, name: info.name, zipName: path.basename(zipFile), zipPath: zipFile, installed: new Date().toISOString(), size: info.total, backupDir: bdir,
    files: info.items.map(x => ({ rel: x.rel, existed: existing.includes(x.rel), size: x.entry.usize })), caches };
  reg.mods.push(mod); saveRegistry(reg);
  fs.writeFileSync(path.join(bdir, 'LEEME.txt'), ['Copia de los archivos del juego que reemplazó el mod "' + info.name + '"', 'Instalado: ' + new Date().toLocaleString('es-ES'), 'Zip: ' + zipFile, '', 'Roadforge la usa para desinstalar el mod. No la borres mientras el mod esté instalado.', '', 'Archivos reemplazados:', ...existing, '', 'Archivos nuevos:', ...rels.filter(r => !existing.includes(r)), '', 'Archivos añadidos dentro de los paks (originales en "dentro_de_pak"):', ...injects.map(j => j.pak + ' > ' + j.inner)].join('\r\n'), 'utf8');

  // 4) volver a aplicar Mis modificaciones encima del pak del mod
  const result = { name: info.name, files: rels.length, replaced: existing.length, recipe: null, overlaps: { files: [], leaves: [] } };
  const injOther = injects.filter(j => j.rel === OTHER_REL).map(j => j.inner);
  const recipeNow = (rels.includes(OTHER_REL) || injOther.length) ? A.loadOrInit(ctx.userData, ctx.bundled) : null;
  const needRecipe = rels.includes(OTHER_REL) || (recipeNow && recipeNow.ops.some(o => !o.disabled && injOther.includes(o.file)));
  if (injOther.length && recipeNow) { const hit = [...new Set(recipeNow.ops.filter(o => !o.disabled && injOther.includes(o.file)).map(o => o.file))]; result.overlaps = { files: hit.map(f => ({ file: f, veh: '' })), leaves: [] }; }
  if (needRecipe) {
    progress({ step: 'Volviendo a aplicar tus modificaciones…', pct: 85 });
    const recipe = recipeNow;
    if (rels.includes(OTHER_REL)) { try { result.overlaps = overlapReport(A.pakOf(gameDir), path.join(odir, ...OTHER_REL.split('/')), recipe); } catch (e) { result.overlaps = { files: [], leaves: [] }; } }
    try {
      const res = A.apply(gameDir, recipe, ctx.userData);
      if (ctx.onApplied) await ctx.onApplied(res, A.pakOf(gameDir));
      result.recipe = { ok: true, summary: res.summary, problems: res.report.filter(r => !['aplicado', 'ya-estaba'].includes(r.status)) };
    } catch (e) { result.recipe = { ok: false, message: message(String(e && e.message || e), ctx.getLocale?.()) }; }
  }
  for (const j of injects) { try { j.crc = entryCrc(toAbs(gameDir, j.rel), j.inner); } catch (e) { } }
  result.injected = injects.map(j => j.pak + ' > ' + j.inner);
  mod.lastReport = { when: new Date().toISOString(), recipe: result.recipe ? (result.recipe.ok ? result.recipe.summary : { error: result.recipe.message }) : null, overlaps: result.overlaps.files.length };
  saveRegistry(reg);
  progress({ step: 'Hecho', pct: 100 });
  return result;
}

// ---------------------------------------------------------------- desinstalar
async function uninstall(gameDir, id, ctx, progress) {
  progress = progress || (() => { });
  assertClosed();
  const reg = loadRegistry(); const mod = reg.mods.find(m => m.id === id);
  if (!mod) throw new Error('Ese mod ya no está en la lista.');
  if (mod.vehicleBundle) return deactivateVehicle(gameDir,mod,reg,ctx);
  const state = modState(gameDir, mod);
  if (state === 'sin-juego') throw new Error('No encuentro la carpeta de RoadCraft.');
  if (state === 'desaparecido') throw new Error('El juego se ha actualizado o se han verificado sus archivos, así que el mod ya no está instalado. Usa "Quitar de la lista".');
  const odir = path.join(mod.backupDir, 'originales');
  for (const j of (mod.injects || [])) if (!mod.files.some(f => f.rel === j.rel) && !fs.existsSync(path.join(mod.backupDir, 'dentro_de_pak', j.pak, ...j.inner.split('/')))) throw new Error('Falta la copia de ' + j.inner + '. Para quitar el mod usa Steam: Propiedades > Archivos instalados > Verificar integridad.');
  for (const f of mod.files) if (f.existed && !fs.existsSync(path.join(odir, ...f.rel.split('/')))) throw new Error('Falta la copia de seguridad de ' + f.rel + '. Para quitar el mod usa Steam: Propiedades > Archivos instalados > Verificar integridad.');
  progress({ step: 'Devolviendo los archivos originales…', pct: 10 });
  let i = 0;
  for (const f of mod.files) {
    const dst = toAbs(gameDir, f.rel);
    if (f.existed) { const tmp = dst + '.rcss-restaurar'; fs.copyFileSync(path.join(odir, ...f.rel.split('/')), tmp); fs.renameSync(tmp, dst); }
    else fs.rmSync(dst, { force: true });
    progress({ step: 'Devolviendo los archivos originales…', pct: 10 + Math.round(60 * (++i) / mod.files.length) });
  }
  // devolver las entradas originales dentro de los paks
  const injBy = new Map(); for (const j of (mod.injects || [])) { if (mod.files.some(f => f.rel === j.rel)) continue; if (!injBy.has(j.rel)) injBy.set(j.rel, []); injBy.get(j.rel).push(j); }
  for (const [rel, list] of injBy) {
    progress({ step: 'Devolviendo los archivos originales dentro del juego…', pct: 72 });
    await rewritePakSynced(toAbs(gameDir, rel), new Map(list.map(j => [j.inner, fs.readFileSync(path.join(mod.backupDir, 'dentro_de_pak', j.pak, ...j.inner.split('/')))])), ctx);
  }
  // quitar carpetas que creó el mod y quedaron vacías
  const dirs = new Set(); for (const f of mod.files) if (!f.existed) { let d = path.dirname(toAbs(gameDir, f.rel)); while (d.length > gameDir.length + 5) { dirs.add(d); d = path.dirname(d); } }
  for (const d of [...dirs].sort((a, b) => b.length - a.length)) { try { if (fs.readdirSync(d).length === 0) fs.rmdirSync(d); } catch (e) { } }
  for (const c of (mod.caches || cachesFor(mod.files.map(f => f.rel).concat((mod.injects || []).map(j => j.rel))))) fs.rmSync(toAbs(gameDir, c), { force: true });
  reg.mods = reg.mods.filter(m => m.id !== id); saveRegistry(reg);
  const result = { name: mod.name, recipe: null };
  if (mod.files.some(f => f.rel === OTHER_REL) || (mod.injects || []).some(j => j.rel === OTHER_REL)) {
    progress({ step: 'Comprobando tus modificaciones…', pct: 80 });
    try {
      const recipe = A.loadOrInit(ctx.userData, ctx.bundled);
      const res = A.apply(gameDir, recipe, ctx.userData);
      if (ctx.onApplied) await ctx.onApplied(res, A.pakOf(gameDir));
      result.recipe = { ok: true, summary: res.summary };
    } catch (e) { result.recipe = { ok: false, message: message(String(e && e.message || e), ctx.getLocale?.()) }; }
  }
  fs.rmSync(mod.backupDir, { recursive: true, force: true });
  progress({ step: 'Hecho', pct: 100 });
  return result;
}

// Quitar de la lista un mod que ya no está (Steam lo quitó al actualizar o verificar)
function forget(id) {
  const reg = loadRegistry(); const mod = reg.mods.find(m => m.id === id);
  if (!mod) return false;
  reg.mods = reg.mods.filter(m => m.id !== id); saveRegistry(reg);
  if (!mod.vehicleBundle) try { fs.rmSync(mod.backupDir, { recursive: true, force: true }); } catch (e) { }
  return true;
}

module.exports = { analyze, preview, install, uninstall, forget, list, modsRoot, registryFile, overlapReport, readZipIndex, extractEntry, verifyVehicleBundle, activateVehicle, saveVehicleEdits, vehicleWheelScope, activeVehicleMods, activeVehicleFiles, isManagedPakChange, OTHER_REL };
