# Roadforge 7.5.2 · separación de ruedas por eje (ancho de vía), en Suspensión.
# Mueve offset.x de cada rueda del eje: izquierdas +valor, derechas -valor (como hace el juego con el Step Pike).
# Uso: python3 patch_752_via.py <carpeta .vite del app.asar extraído (7.5.1)>
import sys, os
root = sys.argv[1]
def edit(rel, pairs):
    p = os.path.join(root, rel); s = open(p, encoding='utf-8').read()
    for old, new in pairs:
        assert s.count(old) == 1, (rel, s.count(old), old[:90])
        s = s.replace(old, new)
    open(p, 'w', encoding='utf-8').write(s)

# 1) rf-731.cjs: lado de cada rueda y ajustes por eje
edit('build/rf-731.cjs', [
    ("    if (/^         \\{\\s*$/.test(l)) { cur = { index: out.length, geom: '', steer: undefined }; out.push(cur); continue; }\n    if (!cur) continue;\n    let m = /^            geomName\\s+=\\s+\"([^\"]*)\"/.exec(l); if (m) cur.geom = m[1];\n    m = /^            steeringAngle",
     "    if (/^         \\{\\s*$/.test(l)) { cur = { index: out.length, geom: '', steer: undefined, right: false }; out.push(cur); continue; }\n    if (!cur) continue;\n    if (/^            isRightSided\\s+=\\s+True\\s*$/i.test(l)) cur.right = true;\n    let m = /^            geomName\\s+=\\s+\"([^\"]*)\"/.exec(l); if (m) cur.geom = m[1];\n    m = /^            steeringAngle"),
    ("function specs(text) { return STATIC.concat(steerSpecs(text), gearRangeSpecs(text), torqueSpecs(text)); }",
     r"""// 7.5.2: separación de ruedas por eje (ancho de vía). offset.x de wheelSlotWithDescs: izquierdas +, derechas − (hacia fuera).
// El juego lo usa así en el Step 39331 Pike Jollier y el Pike Light Transporter (±0,2 m). Probado por JO en el Wayfarer grúa.
function trackSpecs(text) {
  if (/prop_truck_track|trackBody|track_particles/.test(String(text))) return [];
  const slots = wheelSlots(text).filter(s => /wheel/i.test(s.geom) && !/fake|roller/i.test(s.geom));
  if (!slots.length) return [];
  const groups = new Map();
  for (const s of slots) { const k = axleKey(s.geom); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(s); }
  if (groups.size > 8) return [];
  const rank = k => /trailer/.test(k) ? 3 : /front/.test(k) ? 0 : /middle|mid|center|centre/.test(k) ? 1 : /rear|back/.test(k) ? 2 : 1;
  const numOf = k => Number((/(\d+)(?!.*\d)/.exec(k) || [0, 0])[1]);
  const ordered = [...groups.entries()].map((g, i) => ({ g, i })).sort((a, b) => rank(a.g[0]) - rank(b.g[0]) || numOf(a.g[0]) - numOf(b.g[0]) || a.i - b.i).map(x => x.g);
  const out = []; let n = 0;
  for (const [key, list] of ordered) {
    n++;
    const left = list.filter(s => !s.right), right = list.filter(s => s.right);
    if (!left.length || !right.length) continue;
    const slotPath = i => ['properties', 'prop_truck_rb', `wheelSlotWithDescs[${i}]`, 'offset'];
    out.push({
      id: 'rfTrack_' + key.replace(/[^a-z0-9_]/g, '_'), path: slotPath(left[0].index), field: 'x',
      labelKey: `rfTrackAxle:${n}:${key}:${left.map(s => s.geom).join(',')}:${right.map(s => s.geom).join(',')}`,
      helpKey: 'rfTrackHelp', groupKey: 'suspension', unit: 'm', rfStep: 0.01,
      factors: [1, 1, 1], safeFactors: [1, 1], absoluteRange: [-0.3, 0.5], recommendedAbsolute: [0.1, 0.2, 0.3],
      virtualDefault: 0, rfLinkCaptured: true,
      linkedParameters: left.slice(1).map(s => ({ path: slotPath(s.index), field: 'x' }))
        .concat(right.map(s => ({ path: slotPath(s.index), field: 'x', rfMirror: true }))),
    });
  }
  return out;
}

function specs(text) { return STATIC.concat(steerSpecs(text), gearRangeSpecs(text), torqueSpecs(text), trackSpecs(text)); }"""),
    ("module.exports = { STATIC, specs, steerSpecs, gearRangeSpecs, torqueSpecs,", "module.exports = { STATIC, specs, steerSpecs, gearRangeSpecs, torqueSpecs, trackSpecs,"),
])
# 2) index.cjs: derechas en espejo
edit('build/index.cjs', [
    ('    let next=value;\n    if(spec.linkedOffset && typeof parameter.original==="number"',
     '    let next=value;\n    if(linked.rfMirror && typeof value==="number")next=Number((-value).toFixed(4));\n    else if(spec.linkedOffset && typeof parameter.original==="number"'),
])
# 3) rf-app.js: nombre, ayuda y visor en directo
edit('renderer/main_window/assets/rf-app.js', [
    ("  rfSteerHelp: [",
     "  rfTrackHelp: ['Separa las ruedas de este eje hacia fuera (positivo) o hacia dentro (negativo), igual por los dos lados. Más separación = más estabilidad y las ruedas grandes no chocan con la carrocería, pero el vehículo es más ancho. El juego lo usa en algunos vehículos (Step Pike). En los ejes que no lo tenían se añade al guardar.', 'Moves this axle\\'s wheels outwards (positive) or inwards (negative), the same on both sides. A wider track = more stability and big wheels stop hitting the body, but the vehicle gets wider. The game uses it on some vehicles (Step Pike). Axles that did not have it get the setting added when you save.'],\n  rfSteerHelp: ["),
    ("function rfGearRangeLabel(k) {",
     "function rfTrackLabel(k) { const [, n, key] = k.split(':'); const nm = String(key || '').replace(/^(bone)?wheel_?/, '').replace(/([a-z])(\\d)/g, '$1 $2').replace(/_/g, ' ').replace(/\\b0+(\\d)/g, '$1').trim(); const tr = { front: L('delantero', 'front'), rear: L('trasero', 'rear'), middle: L('central', 'middle'), truck: L('camión', 'truck'), trailer: L('remolque', 'trailer'), semitrailer: L('semirremolque', 'semitrailer'), f: L('1', '1'), r: L('2', '2') }; return `${L('Separación de ruedas · eje', 'Wheel track · axle')} ${n}${nm ? ' (' + nm.split(' ').map(w => tr[w] ?? w).join(' ') + ')' : ''}`; }\nfunction rfTrackOffsets(e) { const out = {}; for (const p of e.parameters) { if (!String(p.id).startsWith('rfTrack_') || typeof p.labelKey !== 'string') continue; const a = numJS(curVal(e, p)), b = numJS(p.value); if (!isFinite(a) || !isFinite(b) || Math.abs(a - b) < 1e-6) continue; const [, , , L1, R1] = p.labelKey.split(':'); for (const g of String(L1 || '').split(',').filter(Boolean)) out[g.toLowerCase()] = a - b; for (const g of String(R1 || '').split(',').filter(Boolean)) out[g.toLowerCase()] = -(a - b); } return out; }\nfunction rfGearRangeLabel(k) {"),
    ("const t = k => typeof k === 'string' && k.startsWith('rfTorqueAxle:') ? rfTorqueLabel(k) :",
     "const t = k => typeof k === 'string' && k.startsWith('rfTrackAxle:') ? rfTrackLabel(k) : typeof k === 'string' && k.startsWith('rfTorqueAxle:') ? rfTorqueLabel(k) :"),
    ("    try { res = v.rfSet({df, dr, wheels, wheelEditing: !!M?.wheels,",
     "    try { res = v.rfSet({df, dr, wheels, track: rfTrackOffsets(e), wheelEditing: !!M?.wheels,"),
])
# 4) visor (index-xm3nOg0u.js): mover cada rueda en x según su eje
edit('renderer/main_window/assets/index-xm3nOg0u.js', [
    ("className:e.userData.rfWheelClass,model:e.userData.rfWheelModel,",
     "className:e.userData.rfWheelClass,model:e.userData.rfWheelModel,frame:String(e.parent?.name||``).replace(/^preview_wheel_/,``).toLowerCase(),"),
    ("  let changed=Math.abs(state.df)>1e-4 || Math.abs(state.dr)>1e-4;\n",
     "  let changed=Math.abs(state.df)>1e-4 || Math.abs(state.dr)>1e-4 || Object.values(state.track??{}).some(v=>Math.abs(v)>1e-4);\n"),
    ("    const position=wheel.v.clone();\n    position.y+=lift(wheel);\n",
     "    const position=wheel.v.clone();\n    position.y+=lift(wheel);\n    position.x+=Number(state.track?.[wheel.frame])||0;\n"),
])
print('ok 7.5.2 vía')

# 5) Mis modificaciones: registrar el bloque offset nuevo de cada rueda (si no, el cambio no entra en la receta)
edit('build/receta-app.cjs', [
    ("const ADDABLE = new Set(['centerOfMassOffset', 'steeringAngle', 'rootOffsetPosition', 'torqueType', 'isDoubleTire']);",
     "const ADDABLE = new Set(['centerOfMassOffset', 'steeringAngle', 'rootOffsetPosition', 'torqueType', 'isDoubleTire', 'offset']);"),
])
print('ok receta offset')

# 6) nombres en Mis modificaciones
edit('build/receta-app.cjs', [
    ('  const PIEZAS = { prop_field_service_truck:', '  const PIEZAS = { offset: L("Separación de rueda", "Wheel offset"), prop_field_service_truck:'),
    ('  const CAMPOS = { recoveryTargetDetails:', '  const CAMPOS = { offset: L("separación de rueda", "wheel offset"), recoveryTargetDetails:'),
])
print('ok nombres')

# 7) el visor vuelve a cargar el modelo cuando cambia la separación guardada (si no, tras guardar volvía a la posición vieja)
edit('renderer/main_window/assets/rf-app.js', [
    ("  const key = `${e.id}:${S.paint?.id ?? 'original'}:${S.viewerKey}:${S.locale}`;",
     "  const key = `${e.id}:${S.paint?.id ?? 'original'}:${S.viewerKey}:${S.locale}:${(e.parameters || []).filter(p => String(p.id).startsWith('rfTrack_')).map(p => p.value).join(',')}`;"),
])
print('ok visor recarga')

# 8) más vehículos: ZIKZ 605E (9 ejes) y ruedas con nombre tipo FL/FR/RL/RR (Baikal 5916, Proseka 200, Kronenwerk L34)
edit('build/rf-731.cjs', [
    ("  for (const s of slots) { const k = axleKey(s.geom); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(s); }\n  if (groups.size > 8) return [];\n  const rank = k => /trailer/.test(k) ? 3 : /front/.test(k) ? 0 : /middle|mid|center|centre/.test(k) ? 1 : /rear|back/.test(k) ? 2 : 1;\n  const numOf = k => Number((/(\\d+)(?!.*\\d)/.exec(k) || [0, 0])[1]);\n  const ordered = [...groups.entries()].map((g, i) => ({ g, i })).sort((a, b) => rank(a.g[0]) - rank(b.g[0]) || numOf(a.g[0]) - numOf(b.g[0]) || a.i - b.i).map(x => x.g);\n  const out = []; let n = 0;",
     "  const tkey = g => { const m = /^(.*wheel_?)([fmr])[lr](\\d*)$/i.exec(g); return m ? (m[1] + m[2] + m[3]).toLowerCase() : axleKey(g); };\n  for (const s of slots) { const k = tkey(s.geom); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(s); }\n  if (groups.size > 12) return [];\n  const rank = k => /trailer/.test(k) ? 3 : /front|wheel_?f\\d*$/.test(k) ? 0 : /middle|mid|center|centre|wheel_?m\\d*$/.test(k) ? 1 : /rear|back|wheel_?r\\d*$/.test(k) ? 2 : 1;\n  const numOf = k => Number((/(\\d+)(?!.*\\d)/.exec(k) || [0, 0])[1]);\n  const ordered = [...groups.entries()].map((g, i) => ({ g, i })).sort((a, b) => rank(a.g[0]) - rank(b.g[0]) || numOf(a.g[0]) - numOf(b.g[0]) || a.i - b.i).map(x => x.g);\n  const out = []; let n = 0;"),
])
edit('renderer/main_window/assets/rf-app.js', [
    ("semitrailer: L('semirremolque', 'semitrailer'), f: L('1', '1'), r: L('2', '2') }; return `${L('Separación de ruedas · eje', 'Wheel track · axle')} ${n}${nm ? ' (' + nm.split(' ').map(w => tr[w] ?? w).join(' ') + ')' : ''}`; }",
     "semitrailer: L('semirremolque', 'semitrailer'), f: L('1', '1'), r: L('2', '2') }; const one = { f: L('delantero', 'front'), m: L('central', 'middle'), r: L('trasero', 'rear') }; const ws = nm.split(' ').filter(Boolean); return `${L('Separación de ruedas · eje', 'Wheel track · axle')} ${n}${ws.length ? ' (' + (ws.length === 1 && one[ws[0]] ? one[ws[0]] : ws.map(w => tr[w] ?? w).join(' ')) + ')' : ''}`; }"),
])
print('ok más vehículos')
edit('build/rf-731.cjs', [
    ("function trackSpecs(text) {\n  if (/prop_truck_track|trackBody|track_particles/.test(String(text))) return [];",
     "function trackSpecs(text) {\n  if (/prop_truck_track|trackBody|track_particles/.test(String(text))) return [];\n  // grúas sobre raíles y fijas: no se mueven por carretera\n  if (/\\bisStaticTruck\\s*=\\s*True\\b|RAILROAD_CRANE|TOWER_CRANE_RAILED|STATIONARY/i.test(String(text))) return [];"),
])
print('ok sin grúas fijas')
