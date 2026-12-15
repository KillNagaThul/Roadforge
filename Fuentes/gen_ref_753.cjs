'use strict';
// Roadforge 7.5.3 — añade a rf-original-values.json los valores de fábrica de la suspensión del remolque.
// Uso: node gen_ref_753.cjs <default_other.pak de fábrica | carpeta con sus .cls extraídos> <carpeta con index.cjs, rf-731.cjs y rf-original-values.json>
// Con el PAK se comprueba el SHA-256 de la referencia; con la carpeta, los .cls deben salir de ese mismo PAK.
const fs = require('fs'), path = require('path'), { createHash } = require('crypto');
const [src, dirArg] = process.argv.slice(2); const dir = path.resolve(dirArg);
const R = require(path.join(dir, 'rf-731.cjs'));
const Editor = require(path.join(__dirname, 'harness.cjs'))(path.join(dir, 'index.cjs'));
const refFile = path.join(dir, 'rf-original-values.json');
const ref = JSON.parse(fs.readFileSync(refFile, 'utf8'));
let read;
if (fs.statSync(src).isDirectory()) read = f => { const p = path.join(src, f); return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : undefined; };
else {
  const bytes = fs.readFileSync(src);
  if (createHash('sha256').update(bytes).digest('hex') !== ref.sha256) throw new Error('El PAK no es la referencia de fábrica.');
  const E = require(path.join(dir, 'receta-engine.cjs')); const pak = E.readPak(src);
  read = f => E.readEntry(pak, f)?.toString('utf8');
}
const ed = new Editor(), key = (p, f) => p.join('/') + '/' + f;
let added = 0;
for (const [file, entry] of Object.entries(ref.vehicleValues)) {
  const text = read(file); if (!text) continue;
  for (const spec of R.trailerSuspensionSpecs(text)) {
    const v = ed.readParameterValue(text, spec); if (v === undefined) continue;
    entry.values[spec.id] = v; added++;
    const [lo, hi] = spec.absoluteRange ?? [Math.min(...spec.safeFactors.map(x => v * x)), Math.max(...spec.safeFactors.map(x => v * x))];
    entry.fields[key(spec.path, spec.field)] = [lo, hi, 1, v];
  }
}
fs.writeFileSync(refFile, JSON.stringify(ref));
console.log('Referencia actualizada:', added, 'valores nuevos.');
