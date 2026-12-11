'use strict';
// Motor de recetas de RoadCraft Suite Studio.
// Aplica cambios valor a valor (y piezas concretas) sobre el default_other.pak del juego,
// sin reemplazar archivos enteros, y reescribe el pak con el mismo formato que el original.
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const factory = require('./rf-original-values.cjs');

// ---------------------------------------------------------------- texto .cls / .sso
const RE_OPEN = /^\s*("[^"]*"|[\w]+)\s+=\s+([\{\[])\s*$/;
const RE_LEAF = /^(\s*)("[^"]*"|[\w]+)\s+=\s+(.*?)\s*$/;

function splitLines(text) { return text.split('\n'); }
function bare(l) { return l.endsWith('\r') ? l.slice(0, -1) : l; }
function isClose(t) { const s = t.replace(/,$/, ''); return s === '}' || s === ']'; }

// Árbol: {kind, name, line, end, children:[...], value}
function parse(lines) {
  const root = { kind: 'obj', name: 'ROOT', line: -1, end: lines.length, children: [] };
  const st = [root];
  for (let i = 0; i < lines.length; i++) {
    const l = bare(lines[i]); const t = l.trim();
    if (!t) continue;
    let m = RE_OPEN.exec(l);
    if (m) { const n = { kind: m[2] === '{' ? 'obj' : 'list', name: m[1], line: i, children: [] }; st[st.length - 1].children.push(n); st.push(n); continue; }
    if (t === '{' || t === '[') { const n = { kind: t === '{' ? 'obj' : 'list', name: null, line: i, children: [] }; st[st.length - 1].children.push(n); st.push(n); continue; }
    if (isClose(t)) { if (st.length > 1) { st[st.length - 1].end = i; st.pop(); } continue; }
    m = RE_LEAF.exec(l);
    if (m) st[st.length - 1].children.push({ kind: 'leaf', name: m[2], line: i, value: m[3] });
  }
  return root;
}
// Segmento de ruta de un hijo: nombre, nombre#2 si se repite, [i] si es anónimo
function childSegs(node) {
  const seen = new Map(); let idx = 0; const out = [];
  for (const c of node.children) {
    let seg;
    if (c.name === null) seg = '[' + (idx++) + ']';
    else { const k = (seen.get(c.name) || 0) + 1; seen.set(c.name, k); seg = k === 1 ? c.name : c.name + '#' + k; }
    out.push([seg, c]);
  }
  return out;
}
function findNode(root, segs) {
  let cur = root;
  for (const s of segs) {
    const hit = childSegs(cur).find(([g]) => g === s);
    if (!hit) return null;
    cur = hit[1];
  }
  return cur;
}
function leafMap(root) {
  const out = new Map();
  (function walk(n, p) {
    for (const [seg, c] of childSegs(n)) {
      const q = p.concat(seg);
      if (c.kind === 'leaf') out.set(JSON.stringify(q), { line: c.line, value: c.value });
      else walk(c, q);
    }
  })(root, []);
  return out;
}
function nodeSet(root) {
  const out = new Set();
  (function walk(n, p) { for (const [seg, c] of childSegs(n)) { const q = p.concat(seg); out.add(JSON.stringify(q)); if (c.kind !== 'leaf') walk(c, q); } })(root, []);
  return out;
}
const isNum = (s) => /^-?\d+(\.\d+)?(e-?\d+)?$/i.test(s);
function valueKind(v) { if (isNum(v)) return 'num'; if (v.startsWith('"')) return 'str'; if (v === 'True' || v === 'False') return 'bool'; return 'other'; }
function setLine(line, value) {
  const cr = line.endsWith('\r') ? '\r' : '';
  return bare(line).replace(/(=\s+).*$/, (m, a) => a + value) + cr;
}
function indentOf(line) { return /^\s*/.exec(bare(line))[0]; }
function reindent(lines, from, to) {
  return lines.map(l => { const b = bare(l); return (b.startsWith(from) ? to + b.slice(from.length) : b); });
}
// Diferencias de valores entre dos versiones con la misma estructura
function diffToOps(file, before, after, extra) {
  const a = leafMap(parse(splitLines(before))), b = leafMap(parse(splitLines(after)));
  const ops = []; let structural = 0;
  for (const [k, v] of b) {
    const o = a.get(k);
    if (!o) { structural++; continue; }
    if (o.value !== v.value) ops.push(Object.assign({ kind: 'set', file, path: JSON.parse(k), value: v.value, base: o.value }, extra || {}));
  }
  for (const k of a.keys()) if (!b.has(k)) structural++;
  return { ops, structural };
}

// ---------------------------------------------------------------- pak (zip) fiel al original
function readPak(file) {
  const d = fs.readFileSync(file);
  const e = d.lastIndexOf(Buffer.from('PK\x05\x06', 'binary'));
  if (e < 0) throw new Error('El archivo no parece un pak válido.');
  const z64 = d.lastIndexOf(Buffer.from('PK\x06\x06', 'binary'));
  const loc = d.lastIndexOf(Buffer.from('PK\x06\x07', 'binary'));
  let n, cdOff, cdSize;
  if (z64 >= 0 && z64 < e) { n = Number(d.readBigUInt64LE(z64 + 32)); cdSize = Number(d.readBigUInt64LE(z64 + 40)); cdOff = Number(d.readBigUInt64LE(z64 + 48)); }
  else { n = d.readUInt16LE(e + 10); cdSize = d.readUInt32LE(e + 12); cdOff = d.readUInt32LE(e + 16); }
  const entries = []; let pos = cdOff;
  for (let k = 0; k < n; k++) {
    if (d.readUInt32LE(pos) !== 0x02014b50) throw new Error('Índice del pak dañado.');
    const method = d.readUInt16LE(pos + 10), crc = d.readUInt32LE(pos + 16), cs = d.readUInt32LE(pos + 20), us = d.readUInt32LE(pos + 24);
    const fnl = d.readUInt16LE(pos + 28), exl = d.readUInt16LE(pos + 30), cml = d.readUInt16LE(pos + 32);
    let off = d.readUInt32LE(pos + 42);
    const name = d.toString('utf8', pos + 46, pos + 46 + fnl);
    const exStart = pos + 46 + fnl; let zoffPos = -1;
    let csz = cs, usz = us;
    if (off === 0xFFFFFFFF || cs === 0xFFFFFFFF || us === 0xFFFFFFFF) {
      let i = exStart;
      while (i < exStart + exl) {
        const id = d.readUInt16LE(i), sz = d.readUInt16LE(i + 2); let j = i + 4;
        if (id === 1) {
          if (us === 0xFFFFFFFF) { usz = Number(d.readBigUInt64LE(j)); j += 8; }
          if (cs === 0xFFFFFFFF) { csz = Number(d.readBigUInt64LE(j)); j += 8; }
          if (off === 0xFFFFFFFF) { zoffPos = j - pos; off = Number(d.readBigUInt64LE(j)); }
        }
        i += 4 + sz;
      }
    }
    entries.push({ name, method, crc, csize: csz, usize: usz, off, cdPos: pos, cdLen: 46 + fnl + exl + cml, zoffRel: zoffPos });
    pos += 46 + fnl + exl + cml;
  }
  return { buf: d, entries, eocd: e, z64, loc, cdOff, cdSize };
}
function entryData(pak, ent) {
  const d = pak.buf, off = ent.off;
  const lfn = d.readUInt16LE(off + 26), lex = d.readUInt16LE(off + 28);
  const start = off + 30 + lfn + lex;
  const comp = d.subarray(start, start + ent.csize);
  return { comp, local: d.subarray(off, start) };
}
function readEntry(pak, name) {
  const ent = pak.entries.find(e => e.name === name);
  if (!ent) return null;
  const { comp } = entryData(pak, ent);
  return ent.method === 8 ? zlib.inflateRawSync(comp) : Buffer.from(comp);
}
function crc32(buf) { return zlib.crc32 ? zlib.crc32(buf) >>> 0 : crcTable(buf); }
let CRC_T = null;
function crcTable(buf) {
  if (!CRC_T) { CRC_T = new Int32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; CRC_T[n] = c; } }
  let c = -1; for (let i = 0; i < buf.length; i++) c = CRC_T[(c ^ buf[i]) & 0xFF] ^ (c >>> 8); return (c ^ -1) >>> 0;
}
// Reescribe el pak copiando la estructura original; solo cambian las entradas de `repl` (Map nombre → Buffer)
function writePak(pak, repl, outFile) {
  const d = pak.buf; const fd = fs.openSync(outFile, 'w'); let pos = 0; const central = []; let replaced = 0;
  const w = (b) => { fs.writeSync(fd, b); pos += b.length; };
  for (const ent of pak.entries) {
    const { comp, local } = entryData(pak, ent);
    let c = comp, crc = ent.crc, cs = ent.csize, us = ent.usize;
    const nb = repl.get(ent.name);
    if (nb) {
      c = ent.method === 8 ? zlib.deflateRawSync(nb, { level: 9 }) : nb;
      crc = crc32(nb); cs = c.length; us = nb.length; replaced++;
    }
    if (cs >= 0xFFFFFFFF || us >= 0xFFFFFFFF) throw new Error('Archivo demasiado grande dentro del pak.');
    const newOff = pos;
    const lh = Buffer.from(local); lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(cs, 18); lh.writeUInt32LE(us, 22);
    w(lh); w(c);
    const ch = Buffer.from(d.subarray(ent.cdPos, ent.cdPos + ent.cdLen));
    ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(cs, 20); ch.writeUInt32LE(us, 24);
    if (ent.zoffRel >= 0) ch.writeBigUInt64LE(BigInt(newOff), ent.zoffRel);
    else { if (newOff >= 0xFFFFFFFF) throw new Error('Pak sin formato extendido demasiado grande.'); ch.writeUInt32LE(newOff, 42); }
    central.push(ch);
  }
  const cdStart = pos; for (const ch of central) w(ch); const cdLen = pos - cdStart;
  if (pak.z64 >= 0 && pak.z64 < pak.eocd) {
    const z = Buffer.from(d.subarray(pak.z64, pak.loc)); z.writeBigUInt64LE(BigInt(cdLen), 40); z.writeBigUInt64LE(BigInt(cdStart), 48);
    const z64pos = pos; w(z);
    const L = Buffer.from(d.subarray(pak.loc, pak.loc + 20)); L.writeBigUInt64LE(BigInt(z64pos), 8); w(L);
    w(Buffer.from(d.subarray(pak.eocd)));
  } else {
    const E = Buffer.from(d.subarray(pak.eocd)); E.writeUInt32LE(cdLen, 12); E.writeUInt32LE(cdStart, 16); w(E);
  }
  fs.closeSync(fd);
  return replaced;
}

// ---------------------------------------------------------------- aplicar operaciones
function opKey(op) { return op.kind + '|' + op.file + '|' + JSON.stringify(op.path || op.parent || []) + '|' + (op.name || ''); }

function applyOps(getText, ops) {
  // getText(file) → string|null (contenido actual del juego)
  const files = new Map(); const report = [];
  const load = (f) => { if (!files.has(f)) { const t = getText(f); files.set(f, t === null ? null : splitLines(t)); } return files.get(f); };
  const result = (op, status, detail) => report.push({ op, status, detail: detail || '' });
  const blockFrom = (src) => {
    // src: {file, path}: subárbol de otro archivo del juego actual
    const L = load(src.file); if (!L) return null;
    const n = findNode(parse(L), src.path); if (!n || n.kind === 'leaf') return null;
    return L.slice(n.line, n.end + 1).map(bare);
  };
  const overlay = (lines, ov) => {
    if (!ov || !ov.length) return lines;
    const T = lines.map(l => l); const root = parse(T); let miss = 0;
    // las rutas del overlay son relativas al bloque (el bloque es el primer hijo de ROOT)
    for (const o of ov) {
      const n = findNode(root, [root.children[0] ? childSegs(root)[0][0] : ''].concat(o.path));
      if (n && n.kind === 'leaf') T[n.line] = setLine(T[n.line], o.value); else miss++;
    }
    return T;
  };
  for (const op of ops) {
    try {
      const L = load(op.file);
      if (!L) { result(op, 'falta-archivo', 'El juego actual no tiene este archivo.'); continue; }
      const crlf = L.length > 1 && L[0].endsWith('\r');
      const fix = (arr) => arr.map(l => bare(l) + (crlf ? '\r' : ''));
      if (op.kind === 'set') {
        const n = findNode(parse(L), op.path);
        if (!n || n.kind !== 'leaf') { result(op, 'no-encontrado', 'Ese ajuste ya no existe en esta versión del juego.'); continue; }
        if (bare(n.value) === op.value) { result(op, 'ya-estaba'); continue; }
        if (valueKind(bare(n.value)) !== valueKind(op.value)) { result(op, 'tipo-distinto', 'El juego espera otro tipo de valor (' + n.value + ').'); continue; }
        L[n.line] = setLine(L[n.line], op.value); result(op, 'aplicado', n.value + ' → ' + op.value); continue;
      }
      if (op.kind === 'ensureLeaf') {
        const root = parse(L); const par = findNode(root, op.parent);
        if (!par || par.kind === 'leaf') { result(op, 'no-encontrado', 'No existe el bloque donde va este ajuste.'); continue; }
        const ex = findNode(root, op.parent.concat(op.name));
        if (ex && ex.kind === 'leaf') { if (bare(ex.value) === op.value) { result(op, 'ya-estaba'); continue; } L[ex.line] = setLine(L[ex.line], op.value); result(op, 'aplicado', ex.value + ' → ' + op.value); continue; }
        const ind = indentOf(L[par.line]) + '   ';
        // se inserta antes de __type (como en las fichas del juego) o al final del bloque
        const ty = par.children.find(c => c.kind === 'leaf' && c.name === '__type');
        L.splice(ty ? ty.line : par.end, 0, fix([ind + op.name + '   =   ' + op.value])[0]); result(op, 'aplicado', 'añadido ' + op.name); continue;
      }
      if (op.kind === 'insertBlock' || op.kind === 'graftNode') {
        const root = parse(L); const par = findNode(root, op.parent);
        if (!par || par.kind === 'leaf') { result(op, 'no-encontrado', 'No existe el bloque donde va esta pieza.'); continue; }
        if (findNode(root, op.parent.concat(op.name))) { result(op, 'ya-estaba'); continue; }
        let lines = null, from = 'receta';
        if (op.template) { const t = blockFrom(op.template); if (t) { lines = overlay(t, op.overlay); from = 'juego actual'; } }
        if (!lines) lines = op.lines.slice();
        const tgtInd = indentOf(L[par.line]) + (par.name === 'ROOT' ? '' : '   ');
        const srcInd = indentOf(lines[0]);
        lines = reindent(lines, srcInd, tgtInd);
        // renombrar la pieza si la plantilla tenía otro nombre
        lines[0] = lines[0].replace(/^(\s*)("[^"]*"|\w+)(\s+=)/, (m, a, b, c) => a + op.name + c);
        const at = par.name === 'ROOT' ? L.length : par.end;
        L.splice(at, 0, ...fix(lines)); result(op, 'aplicado', 'pieza añadida (' + from + ')'); continue;
      }
      if (op.kind === 'replaceNode') {
        const root = parse(L); const n = findNode(root, op.path);
        if (!n || n.kind === 'leaf') { result(op, 'no-encontrado', 'No existe esta pieza en el juego actual.'); continue; }
        const cur = L.slice(n.line, n.end + 1).map(bare);
        const want = reindent(op.lines, indentOf(op.lines[0]), indentOf(L[n.line]));
        if (cur.join('\n') === want.join('\n')) { result(op, 'ya-estaba'); continue; }
        L.splice(n.line, n.end - n.line + 1, ...fix(want)); result(op, 'aplicado', 'pieza sustituida'); continue;
      }
      result(op, 'desconocido', 'Tipo de cambio desconocido.');
    } catch (e) { result(op, 'error', String(e && e.message || e)); }
  }
  const out = new Map();
  for (const [f, L] of files) if (L) out.set(f, L.join('\n'));
  return { files: out, report };
}

function validateText(text) {
  const L = splitLines(text); let o = 0, c = 0;
  for (const l of L) { const b = bare(l), t = b.trim(); if (RE_OPEN.test(b) || t === '{' || t === '[') o++; else if (isClose(t)) c++; }
  return o === c;
}

// ---------------------------------------------------------------- receta
function loadRecipe(file) { const r = JSON.parse(fs.readFileSync(file, 'utf8')); if (r.format !== 'rcss-receta') throw new Error('No es una receta de RoadCraft Suite Studio.'); return r; }
function saveRecipe(file, r) { r.updated = new Date().toISOString(); fs.mkdirSync(path.dirname(file), { recursive: true }); const tmp = file + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(r, null, 1), 'utf8'); fs.renameSync(tmp, file); }
function mergeOps(recipe, newOps, source) {
  const idx = new Map(recipe.ops.map((o, i) => [opKey(o), i])); let added = 0, updated = 0;
  for (const op of newOps) {
    op.source = op.source || source; op.when = op.when || new Date().toISOString();
    const k = opKey(op);
    if (idx.has(k)) { recipe.ops[idx.get(k)] = op; updated++; } else { idx.set(k, recipe.ops.length); recipe.ops.push(op); added++; }
  }
  return { added, updated };
}

// Comprobar o aplicar la receta sobre un pak. dryRun: no escribe nada.
function factoryViolation(file, before, after) {
  if (!factory.isVehicle(file)) return;
  const reference = factory.forEntry(file);
  if (!reference) return 'No hay valor de fábrica verificado para este vehículo.';
  const old = leafMap(parse(splitLines(before)));
  const next = leafMap(parse(splitLines(after)));
  const violations = new Map();
  for (const [field, [minimum, maximum, scale, original]] of Object.entries(reference.fields)) {
    const segments = field.split('/').flatMap(segment => {
      const match = /^(.+)(\[\d+\])$/.exec(segment);
      return match ? match.slice(1) : [segment];
    });
    const key = JSON.stringify(segments);
    const previous = old.get(key)?.value;
    const updated = next.get(key)?.value;
    if (previous === updated) continue;
    const value = updated === undefined ? NaN : Number(bare(updated)) * scale;
    if (value !== original && !factory.within(value, minimum, maximum)) {
      violations.set(key, { minimum, maximum });
    }
  }
  return violations.size ? violations : undefined;
}

function run(pakFile, recipe, opts) {
  opts = opts || {};
  const pak = readPak(pakFile);
  const names = new Set(pak.entries.map(e => e.name));
  const original = new Map();
  const getText = (f) => { if (!names.has(f)) return null; if (!original.has(f)) original.set(f, readEntry(pak, f).toString('utf8')); return original.get(f); };
  const ops = recipe.ops.filter(o => !o.disabled);
  const blocked = opts.blockedFiles ?? new Set();
  const { files, report } = applyOps(getText, ops.filter(op=>!blocked.has(op.file)));
  for (const op of ops) if (blocked.has(op.file)) report.push({op,status:'mod-activo',detail:'Ajuste de la receta base conservado. Edita el vehículo desde su ficha para personalizar el mod activo.'});
  const repl = new Map(); const bad = new Map(); const over = new Map();
  const unlimited = opts.unlimited ?? require('./rf-mode.cjs').get();
  for (const [f, t] of files) {
    if (t === original.get(f)) continue;
    const problem = validateText(t) ? factoryViolation(f, original.get(f), t) : 'El archivo quedaría mal formado; no se toca.';
    if (problem instanceof Map && unlimited) over.set(f, problem);
    else if (problem) { bad.set(f, problem); continue; }
    repl.set(f, Buffer.from(t, 'utf8'));
  }
  if (bad.size) for (const row of report) {
    if (!bad.has(row.op.file) || row.status !== 'aplicado') continue;
    row.status = 'error';
    const problem = bad.get(row.op.file);
    if (problem instanceof Map) {
      row.range = problem.get(JSON.stringify(row.op.path));
      row.detail = row.range ? '' : 'Otro ajuste de este vehículo está fuera de rango. No se aplicó ningún cambio de ese vehículo.';
    } else row.detail = problem;
  }
  if (over.size) for (const row of report) {
    if (!over.has(row.op.file) || row.status !== 'aplicado') continue;
    const range = over.get(row.op.file).get(JSON.stringify(row.op.path));
    if (range) row.overRange = range;
  }
  const summary = { total: ops.length, aplicado: 0, 'ya-estaba': 0, otros: 0, archivos: repl.size };
  for (const r of report) { if (r.status === 'aplicado') summary.aplicado++; else if (r.status === 'ya-estaba') summary['ya-estaba']++; else summary.otros++; }
  if (opts.dryRun || !repl.size) return { summary, report, written: false };
  const tmp = opts.outFile || (pakFile + '.rcss-tmp');
  const n = writePak(pak, repl, tmp);
  // comprobación: releer y verificar
  const chk = readPak(tmp);
  for (const [f, b] of repl) { const got = readEntry(chk, f); if (!got || !got.equals(b)) { fs.unlinkSync(tmp); throw new Error('La comprobación del pak nuevo falló; no se ha cambiado nada.'); } }
  if (chk.entries.length !== pak.entries.length) { fs.unlinkSync(tmp); throw new Error('El pak nuevo no tiene las mismas entradas; no se ha cambiado nada.'); }
  return { summary, report, written: true, tmpFile: tmp, replaced: n };
}

module.exports = { parse, findNode, leafMap, nodeSet, diffToOps, readPak, readEntry, writePak, applyOps, validateText, loadRecipe, saveRecipe, mergeOps, run, opKey, splitLines, bare };
