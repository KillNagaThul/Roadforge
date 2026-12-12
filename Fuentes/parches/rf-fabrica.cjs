'use strict';
// Roadforge 7.4.0 · copia de fábrica automática del PAK del juego (issue #9).
// Guarda una copia verificada (SHA-256 de la referencia) en RoadCraft_copias_pak/Fabrica
// la primera vez que encuentra el PAK original: el activo o alguna copia anterior.
// «Restaurar el original» la usa sola, sin pedir que se elija un archivo.
const fs = require('fs');
const path = require('path');
const { createHash } = require('crypto');
const { sha256: factoryHash } = require('./rf-original-values.json');

const DIR = 'Fabrica';
let known = null; // { file, sig } de la copia ya verificada
let running = null;

const sig = f => { try { const s = fs.statSync(f); return `${s.size}:${Math.trunc(s.mtimeMs)}`; } catch { return ''; } };
function hashFile(file) {
  return new Promise((resolve, reject) => {
    const h = createHash('sha256');
    fs.createReadStream(file, { highWaterMark: 4 << 20 }).on('error', reject).on('data', d => h.update(d)).on('end', () => resolve(h.digest('hex')));
  });
}
async function isFactory(file) { try { return fs.statSync(file).isFile() && await hashFile(file) === factoryHash; } catch { return false; } }
function factoryFile(backupsRoot) { return path.join(backupsRoot, DIR, 'default_other.pak'); }

function candidates(pak, backupsRoot, editorBackups) {
  const list = [];
  const add = f => { try { if (fs.statSync(f).isFile()) list.push({ f, t: fs.statSync(f).mtimeMs }); } catch {} };
  try { for (const d of fs.readdirSync(backupsRoot)) if (d !== DIR) add(path.join(backupsRoot, d, 'default_other.pak')); } catch {}
  try { for (const n of fs.readdirSync(editorBackups)) if (/^default_other\.pak\..*\.bak$/i.test(n)) add(path.join(editorBackups, n)); } catch {}
  list.sort((a, b) => a.t - b.t); // la más antigua primero: suele ser la de fábrica
  return [pak, ...list.map(x => x.f)];
}

async function verifiedCopy(backupsRoot) {
  const dest = factoryFile(backupsRoot);
  if (!fs.existsSync(dest)) return null;
  const s = sig(dest);
  if (known && known.file === dest && known.sig === s) return dest;
  if (await isFactory(dest)) { known = { file: dest, sig: s }; return dest; }
  return null;
}

// Devuelve la ruta de la copia de fábrica verificada o null si no existe ninguna.
function ensure(pak, backupsRoot, editorBackups) {
  if (running) return running;
  running = (async () => {
    const ok = await verifiedCopy(backupsRoot);
    if (ok) return ok;
    const dest = factoryFile(backupsRoot);
    for (const c of candidates(pak, backupsRoot, editorBackups)) {
      if (!await isFactory(c)) continue;
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      const tmp = dest + '.tmp';
      fs.copyFileSync(c, tmp);
      if (!await isFactory(tmp)) { try { fs.rmSync(tmp, { force: true }); } catch {} continue; }
      fs.renameSync(tmp, dest);
      try {
        fs.writeFileSync(path.join(path.dirname(dest), 'LEEME - README.txt'),
          'Copia de fábrica del paquete de RoadCraft (default_other.pak), guardada por Roadforge.\r\n' +
          'Roadforge la usa para «Restaurar el original». No la borres.\r\n\r\n' +
          'Factory copy of the RoadCraft package (default_other.pak), saved by Roadforge.\r\n' +
          'Roadforge uses it for "Restore original". Do not delete it.\r\n', 'utf8');
      } catch {}
      known = { file: dest, sig: sig(dest) };
      return dest;
    }
    return null;
  })().finally(() => { running = null; });
  return running;
}

function status(backupsRoot) {
  const dest = factoryFile(backupsRoot);
  return { exists: fs.existsSync(dest), file: dest, verified: !!(known && known.file === dest && known.sig === sig(dest)) };
}

module.exports = { ensure, status, factoryFile, DIR };
