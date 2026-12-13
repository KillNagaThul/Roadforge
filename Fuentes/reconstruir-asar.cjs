'use strict';

const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');

const [basePath, outputPath] = process.argv.slice(2);
if (!basePath || !outputPath || path.resolve(basePath) === path.resolve(outputPath)) {
  throw new Error('Uso: node reconstruir-asar.cjs <app.asar-7.0.7-original> <app.asar-nuevo>');
}

const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const base = fs.readFileSync(basePath);
assert.equal(sha256(base), 'ef1ec335e38bd8889a2d8e8233cfd4a1fe0e30e349a6a30d6a74a57a0b64ec18', 'app.asar de la primera publicación 7.0.7');
const header = JSON.parse(base.subarray(16, 16 + base.readUInt32LE(12)));
const dataStart = 8 + base.readUInt32LE(4);
const mainFiles = header.files['.vite'].files.build.files;
delete mainFiles['receta_inicial.json'];

const extra = ['rf-messages.cjs', 'rf-original-values.cjs', 'rf-original-values.json', 'rf-mode.cjs', 'rf-731.cjs', 'rf-fabrica.cjs', 'rf-tray.cjs', 'rf-gauges.cjs'];
const replacements = new Map([
  ['package.json', 'package.json'],
  ...['index.cjs', 'preload.cjs', 'receta-preload.cjs', 'mods-ipc.cjs', 'mods-app.cjs', 'receta-ipc.cjs', 'receta-engine.cjs', 'receta-app.cjs', 'receta.html', ...extra]
    .map(name => ['.vite/build/' + name, name]),
  ['.vite/renderer/main_window/assets/rf-app.js', 'rf-app.js'],
  ['.vite/renderer/main_window/assets/rf-themes.css', 'rf-themes.css'],
  ['.vite/renderer/main_window/assets/index-xm3nOg0u.js', 'index-xm3nOg0u.js'],
]);

const entries = [];
function visit(files, prefix = '') {
  for (const [name, entry] of Object.entries(files)) {
    const relative = prefix + name;
    if (entry.files) {
      visit(entry.files, relative + '/');
    } else if (!entry.link && !entry.unpacked) {
      const start = dataStart + Number(entry.offset);
      entries.push({ relative, entry, bytes: base.subarray(start, start + entry.size) });
    }
  }
}
visit(header.files);
const assets = header.files['.vite'].files.renderer.files.main_window.files.assets.files;
const NEW_ASSETS = ['hangar-steel.jpg', 'fonts/oswald-500.woff2', 'fonts/oswald-600.woff2', 'fonts/oswald-700.woff2', 'fonts/barlow-400.woff2', 'fonts/barlow-500.woff2', 'fonts/barlow-600.woff2', 'fonts/barlow-condensed-500.woff2', 'fonts/barlow-condensed-600.woff2', 'fonts/barlow-condensed-700.woff2', 'fonts/OFL-Oswald.txt', 'fonts/OFL-Barlow.txt'];
for (const name of NEW_ASSETS) { const parts = name.split('/'); let dir = assets; for (const d of parts.slice(0, -1)) { dir[d] ??= { files: {} }; dir = dir[d].files; } const leaf = parts.at(-1); if (dir[leaf]) continue; const entry = {}; dir[leaf] = entry; entries.push({ relative: '.vite/renderer/main_window/assets/' + name, entry }); replacements.set('.vite/renderer/main_window/assets/' + name, name); }
for (const name of extra) {
  const entry = {};
  mainFiles[name] = entry;
  entries.push({ relative: '.vite/build/' + name, entry });
}

let offset = 0;
const parts = [];
for (const { relative, entry, bytes } of entries) {
  const source = replacements.get(relative);
  const data = source ? fs.readFileSync(path.join(__dirname, source)) : bytes;
  if (source) {
    const blockSize = 4194304;
    const blocks = [];
    for (let i = 0; i < data.length; i += blockSize) {
      blocks.push(sha256(data.subarray(i, i + blockSize)));
    }
    entry.integrity = { algorithm: 'SHA256', hash: sha256(data), blockSize, blocks };
    replacements.delete(relative);
  }
  entry.offset = String(offset);
  entry.size = data.length;
  offset += data.length;
  parts.push(data);
}
assert.equal(replacements.size, 0, 'Se encontraron todos los archivos del parche.');

const json = Buffer.from(JSON.stringify(header));
const padded = Math.ceil(json.length / 4) * 4;
const prefix = Buffer.alloc(16 + padded);
prefix.writeUInt32LE(4, 0);
prefix.writeUInt32LE(8 + padded, 4);
prefix.writeUInt32LE(4 + padded, 8);
prefix.writeUInt32LE(json.length, 12);
json.copy(prefix, 16);
const output = Buffer.concat([prefix, ...parts]);
fs.writeFileSync(outputPath, output, { flag: 'wx' });
console.log(sha256(output) + '  ' + path.basename(outputPath));
