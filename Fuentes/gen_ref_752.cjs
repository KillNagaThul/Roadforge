'use strict';
// Roadforge 7.5.2 — añade a rf-original-values.json los valores de fábrica de los ajustes nuevos
// (separación de ruedas por eje) leídos del PAK de fábrica de la referencia 7.0.7-r1.
// Uso: node gen_ref_752.cjs <default_other.pak de fábrica> <carpeta Fuentes>
const fs = require('fs'), path = require('path'), { createHash } = require('crypto');
const [pakFile, dirArg] = process.argv.slice(2); const dir = path.resolve(dirArg);
const E = require(path.join(dir, 'receta-engine.cjs'));
const R = require(path.join(dir, 'rf-731.cjs'));
const Editor = require(path.join(__dirname, 'harness.cjs'))(path.join(dir, 'index.cjs'));
const refFile = path.join(dir, 'rf-original-values.json');
const ref = JSON.parse(fs.readFileSync(refFile, 'utf8'));
const bytes = fs.readFileSync(pakFile);
if (createHash('sha256').update(bytes).digest('hex') !== ref.sha256) throw new Error('El PAK no es la referencia de fábrica.');
const pak = E.readPak(pakFile), ed = new Editor();
const key = (p, f) => p.join('/') + '/' + f;
let added = 0;
for (const [file, entry] of Object.entries(ref.vehicleValues)) {
  const text = E.readEntry(pak, file)?.toString('utf8'); if (!text) continue;
  for (const spec of R.trackSpecs(text)) {
    const v = ed.readParameterValue(text, spec); if (v === undefined) continue;
    entry.values[spec.id] = v; added++;
    if (typeof v === 'number') {
      const [lo, hi] = spec.absoluteRange ?? [Math.min(...spec.safeFactors.map(x => v * x)), Math.max(...spec.safeFactors.map(x => v * x))];
      entry.fields[key(spec.path, spec.field)] = [lo, hi, 1, v];
    }
    const links = {};
    for (const l of ed.linkedSpecs(spec)) { const lv = ed.readParameterValue(text, l); if (lv !== undefined) links[ed.linkedKey(l)] = lv; }
    if (Object.keys(links).length) (entry.linked ??= {})[spec.id] = links;
  }
}
fs.writeFileSync(refFile, JSON.stringify(ref));
console.log('Referencia actualizada:', added, 'valores nuevos.');
