# Roadforge 7.5.3 · suspensión: oculta el bloque viejo suspensionSet cuando el vehículo usa la suspensión por ejes
# (suspensionCollectionMap + suspensionAxleCollection: el juego solo lee esta) y añade la suspensión del remolque.
# Uso: python3 patch_753_susp.py <carpeta .vite del app.asar extraído (7.5.2)>
import sys, os
root = sys.argv[1]
def edit(rel, pairs):
    p = os.path.join(root, rel); s = open(p, encoding='utf-8').read()
    for old, new in pairs:
        assert s.count(old) == 1, (rel, s.count(old), old[:90])
        s = s.replace(old, new)
    open(p, 'w', encoding='utf-8').write(s)

# 1) index.cjs: el bloque viejo no se muestra si hay suspensión por ejes
edit('build/index.cjs', [
    ("readParameterValue(e,t){t=this.rfResolve(e,t);",
     "readParameterValue(e,t){t=this.rfResolve(e,t);if(t.path&&t.path[1]===`prop_truck_rb`&&t.path[2]===`suspensionSet`){let q=this.findNestedRange(e,[`properties`,`prop_truck_rb`,`suspensionCollectionMap`]);if(q.end>q.start)return}"),
])

# 2) rf-731.cjs: suspensión del remolque (Trailer, Trailer2, Trail…) leída del mapa de cada vehículo
edit('build/rf-731.cjs', [
    ("function specs(text) { return STATIC.concat(steerSpecs(text), gearRangeSpecs(text), torqueSpecs(text), trackSpecs(text)); }",
     r"""// 7.5.3: suspensión del remolque. Los vehículos con suspensión por ejes tienen en suspensionCollectionMap
// una entrada Trailer/Trailer2/Trail con el índice de su bloque en suspensionAxleCollection.
function suspensionMap(text) {
  const lines = String(text).split(/\r?\n/);
  let inRb = false, inMap = false, name = null; const out = [];
  for (const l of lines) {
    if (/^   \S/.test(l)) { inRb = /^   prop_truck_rb\s+=\s+\{\s*$/.test(l); inMap = false; }
    if (!inRb) continue;
    if (/^      suspensionCollectionMap\s+=\s+\{\s*$/.test(l)) { inMap = true; continue; }
    if (!inMap) continue;
    if (/^      \}/.test(l)) break;
    let m = /^         (\w+)\s+=\s+\{\s*$/.exec(l); if (m) { name = m[1]; continue; }
    m = /^            __value\s+=\s+(\d+)\s*$/.exec(l); if (m && name) { out.push({ name, index: Number(m[1]) }); name = null; }
  }
  return out;
}
function trailerSuspensionSpecs(text) {
  if (/prop_truck_track|trackBody|track_particles/.test(String(text))) return [];
  const trailers = suspensionMap(text).filter(x => /^trail/i.test(x.name));
  const out = [];
  trailers.forEach((t, k) => {
    const n = trailers.length > 1 ? k + 1 : 0;
    const path = ['properties', 'prop_truck_rb', `suspensionAxleCollection[${t.index}]`];
    out.push(
      { id: `rfTrailerSuspHeight_${t.name}`, path, field: 'height', labelKey: `rfTrailerSusp:height:${n}`, helpKey: 'rfTrailerSuspHelp', groupKey: 'suspension', axleName: t.name, unit: 'm',
        factors: [1.1, 1.25, 1.5], safeFactors: [0.5, 2], absoluteRange: [0, 1.5] },
      { id: `rfTrailerSuspStrength_${t.name}`, path, field: 'strength', labelKey: `rfTrailerSusp:strength:${n}`, helpKey: 'rfTrailerSuspHelp', groupKey: 'suspension', axleName: t.name,
        factors: [1.06, 1.14, 1.22], safeFactors: [0.4, 3] },
      { id: `rfTrailerSuspDamping_${t.name}`, path, field: 'damping', labelKey: `rfTrailerSusp:damping:${n}`, helpKey: 'rfTrailerSuspHelp', groupKey: 'suspension', axleName: t.name,
        factors: [1.04, 1.09, 1.15], safeFactors: [0.3, 8] },
    );
  });
  return out;
}

function specs(text) { return STATIC.concat(steerSpecs(text), gearRangeSpecs(text), torqueSpecs(text), trailerSuspensionSpecs(text), trackSpecs(text)); }"""),
    ("module.exports = { STATIC, specs, steerSpecs, gearRangeSpecs, torqueSpecs, trackSpecs,",
     "module.exports = { STATIC, specs, steerSpecs, gearRangeSpecs, torqueSpecs, trackSpecs, trailerSuspensionSpecs, suspensionMap,"),
])

# 3) rf-app.js: nombres y ayuda
edit('renderer/main_window/assets/rf-app.js', [
    ("  rfTrackHelp: [",
     "  rfTrailerSuspHelp: ['Suspensión de los ejes del remolque. Es independiente de la delantera y la trasera del camión. La altura sube o baja el remolque; la fuerza lo hace más duro; la amortiguación frena los rebotes.', 'Suspension of the trailer axles, separate from the truck\\'s front and rear. Height raises or lowers the trailer; strength makes it stiffer; damping reduces bouncing.'],\n  rfTrackHelp: ["),
    ("const t = k => typeof k === 'string' && k.startsWith('rfTrackAxle:') ? rfTrackLabel(k) :",
     "function rfTrailerSuspLabel(k) { const [, f, n] = k.split(':'); const x = Number(n) ? ' ' + n : ''; return f === 'height' ? L(`Altura de suspensión del remolque${x}`, `Trailer${x} suspension height`) : f === 'strength' ? L(`Fuerza de suspensión del remolque${x}`, `Trailer${x} suspension strength`) : L(`Amortiguación del remolque${x}`, `Trailer${x} suspension damping`); }\nconst t = k => typeof k === 'string' && k.startsWith('rfTrailerSusp:') ? rfTrailerSuspLabel(k) : typeof k === 'string' && k.startsWith('rfTrackAxle:') ? rfTrackLabel(k) :"),
])
print('7.5.3 suspensión: parche aplicado')
