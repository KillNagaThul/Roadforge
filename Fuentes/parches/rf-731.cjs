'use strict';
// Roadforge 7.3.1 — ajustes nuevos de la issue #7 (NachtSterben):
// depósito de reserva, avisos de agua del camión y de la cabina, y ángulo de giro por eje.
// Lo usan el editor (index.cjs) y el generador de la referencia de fábrica (rf-original-values.json).

const WATER = ['properties', 'prop_truck_under_water_cheker'];
const COCKPIT = ['properties', 'prop_truck_cockpit_under_water_checker', 'vehicleChecker', 'points'];

const STATIC = [
  { id: 'rfReserveCap', path: ['properties', 'prop_reserve_tank'], field: 'maxFuelTankVolume', labelKey: 'rfReserveCap', helpKey: 'rfReserveCapHelp', groupKey: 'fuel', unit: 'L',
    factors: [1.25, 1.5, 2], safeFactors: [0.5, 3], linkedProportional: true,
    linkedParameters: [{ path: ['properties', 'prop_reserve_tank'], field: 'startFuelTankVolume' }] },
  { id: 'rfReserveInf', path: ['properties', 'prop_reserve_tank'], field: 'infinityFuel', kind: 'boolean', labelKey: 'rfReserveInf', helpKey: 'rfReserveInfHelp', groupKey: 'fuel' },
  { id: 'rfWaterHeight', path: WATER.concat('rootOffsetPosition'), field: 'y', labelKey: 'rfWaterHeight', helpKey: 'rfWaterHeightHelp', groupKey: 'rfWater', unit: 'm',
    absoluteRange: [-1, 5], virtualDefault: 0 },
  { id: 'rfWaterWarn', path: WATER, field: 'warningLevel', labelKey: 'rfWaterWarn', helpKey: 'rfWaterWarnHelp', groupKey: 'rfWater', absoluteRange: [0.1, 1] },
  { id: 'rfFloodTime', path: WATER, field: 'floodTime', labelKey: 'rfFloodTime', helpKey: 'rfFloodTimeHelp', groupKey: 'rfWater', unit: 's', absoluteRange: [0.5, 30] },
  { id: 'rfCockpitWater', path: COCKPIT.concat('Default_Point'), field: 'y', labelKey: 'rfCockpitWater', helpKey: 'rfCockpitWaterHelp', groupKey: 'rfWater', unit: 'm',
    absoluteRange: [-3, 3], linkedOffset: true,
    linkedParameters: ['Vector3d', 'Vector3d_1', 'Vector3d_2'].map(n => ({ path: COCKPIT.concat(n), field: 'y' })) },
  // 7.3.3: masa de la carga de arena (oculta en el inspector; la usa «Arena sin peso» de la ventana Arena infinita)
  { id: 'rfSandMass', path: ['properties', 'prop_load_volume'], field: 'volumeMass', labelKey: 'rfSandMass', groupKey: 'rfSand', unit: 'kg',
    factors: [0.05, 0.25, 0.5], safeFactors: [0.05, 1] },
];

// Ruedas de prop_truck_rb.wheelSlotWithDescs: [{ index, geom, steer }]
function wheelSlots(text) {
  const lines = String(text).split(/\r?\n/);
  let inRb = false, start = -1;
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (/^   \S/.test(l)) inRb = /^   prop_truck_rb\s+=\s+\{\s*$/.test(l);
    if (inRb && /^      wheelSlotWithDescs\s+=\s+\[\s*$/.test(l)) { start = i; break; }
  }
  if (start < 0) return [];
  const out = []; let cur = null;
  for (let i = start + 1; i < lines.length; i++) {
    const l = lines[i];
    if (/^      \]/.test(l)) break;
    if (/^         \{\s*$/.test(l)) { cur = { index: out.length, geom: '', steer: undefined, right: false }; out.push(cur); continue; }
    if (!cur) continue;
    if (/^            isRightSided\s+=\s+True\s*$/i.test(l)) cur.right = true;
    let m = /^            geomName\s+=\s+"([^"]*)"/.exec(l); if (m) cur.geom = m[1];
    m = /^            steeringAngle\s+=\s+(-?[\d.]+(?:e-?\d+)?)\s*$/i.exec(l); if (m) cur.steer = Number(m[1]);
  }
  return out;
}

function axleKey(geom) {
  let s = geom.toLowerCase();
  s = s.replace(/(^|_)[lr]([fmr])(?=_|\d|$)/g, '$1$2').replace(/wheel[lr](?=\d|_|$)/g, 'wheel');
  s = s.replace(/(^|_)(left|right|l|r)(?=_|\d|$)/g, '$1').replace(/(left|right)(?=\d|_|$)/g, '');
  s = s.replace(/__+/g, '_').replace(/^_+|_+$/g, '');
  return s || geom.toLowerCase();
}

// Un ajuste por eje (pareja de ruedas), solo en vehículos de ruedas que ya giran con steeringAngle.
function steerSpecs(text) {
  // Nunca en vehículos de orugas (Aramatsu Bowhead, extendedoras, Vostok ATM-53…): aviso de NachtSterben en la issue #7.
  if (/prop_truck_track|trackBody|track_particles/.test(String(text))) return [];
  const slots = wheelSlots(text).filter(s => /wheel/i.test(s.geom) && !/fake|roller/i.test(s.geom));
  if (!slots.some(s => s.steer !== undefined)) return [];
  const groups = new Map();
  for (const s of slots) { const k = axleKey(s.geom); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(s); }
  if (groups.size > 8) return [];
  // Orden físico de delante hacia atrás: delantero, centrales (por número) y trasero; los numerados, por su número.
  const rank = k => /trailer/.test(k) ? 3 : /front/.test(k) ? 0 : /middle|mid|center|centre/.test(k) ? 1 : /rear|back/.test(k) ? 2 : 1;
  const numOf = k => Number((/(\d+)(?!.*\d)/.exec(k) || [0, 0])[1]);
  const ordered = [...groups.entries()].map((g, i) => ({ g, i })).sort((a, b) => rank(a.g[0]) - rank(b.g[0]) || numOf(a.g[0]) - numOf(b.g[0]) || a.i - b.i).map(x => x.g);
  let n = 0;
  return ordered.map(([key, list]) => {
    n++;
    const slotPath = i => ['properties', 'prop_truck_rb', `wheelSlotWithDescs[${i}]`];
    return {
      id: 'rfSteer_' + key.replace(/[^a-z0-9_]/g, '_'), path: slotPath(list[0].index), field: 'steeringAngle',
      labelKey: `rfSteerAxle:${n}:${key}`, helpKey: 'rfSteerHelp', groupKey: 'steering', unit: '°',
      absoluteRange: [-45, 45], virtualDefault: 0, rfInsertFirst: true, rfLinkCaptured: true,
      linkedParameters: list.slice(1).map(s => ({ path: slotPath(s.index), field: 'steeringAngle' })),
    };
  });
}

// 7.5.0 (issue #18): velocidad mínima y máxima de cada marcha (targetSpeedRangeKmh x / y), editables a mano.
// Van después de las velocidades de marcha, así que lo que se escriba aquí manda sobre el ajuste automático.
const GEARS = ['properties', 'prop_truck_rb', 'gearbox', 'params'];
function gearRangeSpecs(text) {
  const t = String(text);
  const lines = t.split(/\r?\n/);
  let start = -1;
  for (let i = 0; i < lines.length; i++) if (/^            gears\s+=\s+\[\s*$/.test(lines[i])) { start = i; break; }
  if (start < 0) return [];
  const gears = []; let cur = null, inRange = false;
  for (let i = start + 1; i < lines.length; i++) {
    const l = lines[i];
    if (/^            \]/.test(l)) break;
    if (/^               \{\s*$/.test(l)) { cur = { x: false, y: false }; gears.push(cur); inRange = false; continue; }
    if (!cur) continue;
    if (/^                  targetSpeedRangeKmh\s+=\s+\{\s*$/.test(l)) { inRange = true; continue; }
    if (inRange && /^                  \}/.test(l)) { inRange = false; continue; }
    if (inRange && /^                     x\s+=\s+-?[\d.]/.test(l)) cur.x = true;
    if (inRange && /^                     y\s+=\s+-?[\d.]/.test(l)) cur.y = true;
  }
  if (gears.length > 12) return [];
  const out = [];
  gears.forEach((g, i) => {
    const path = GEARS.concat(`gears[${i}]`, 'targetSpeedRangeKmh');
    for (const [f, k] of [['x', 'min'], ['y', 'max']]) {
      if (!g[f]) continue;
      out.push({ id: `rfGear${i + 1}${k === 'min' ? 'Min' : 'Max'}`, path, field: f, labelKey: `rfGearRange:${i + 1}:${k}`, helpKey: 'rfGearRangeHelp',
        groupKey: 'gearbox', unit: 'km/h', absoluteRange: [0, 200], rfStep: 0.1 });
    }
  });
  return out;
}

// 7.5.0 (issue #17): tracción de cada eje (torqueType de wheelSlotWithDescs).
// "defaults" = según la tracción total; "full" = siempre con tracción; "none" = sin tracción. Si falta, el juego no da tracción.
const TORQUE_OPTIONS = [
  { value: 'defaults', labelKey: 'rfTqDefaults' },
  { value: 'full', labelKey: 'rfTqFull' },
  { value: 'none', labelKey: 'rfTqNone' },
];
function wheelTorques(text) {
  const lines = String(text).split(/\r?\n/);
  let inRb = false, start = -1;
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (/^   \S/.test(l)) inRb = /^   prop_truck_rb\s+=\s+\{\s*$/.test(l);
    if (inRb && /^      wheelSlotWithDescs\s+=\s+\[\s*$/.test(l)) { start = i; break; }
  }
  if (start < 0) return [];
  const out = []; let cur = null;
  for (let i = start + 1; i < lines.length; i++) {
    const l = lines[i];
    if (/^      \]/.test(l)) break;
    if (/^         \{\s*$/.test(l)) { cur = { index: out.length, geom: '', torque: undefined }; out.push(cur); continue; }
    if (!cur) continue;
    let m = /^            geomName\s+=\s+"([^"]*)"/.exec(l); if (m) cur.geom = m[1];
    m = /^            torqueType\s+=\s+"([^"]*)"/.exec(l); if (m) cur.torque = m[1];
  }
  return out;
}
function torqueSpecs(text) {
  const t = String(text);
  if (/prop_truck_track|trackBody|track_particles/.test(t)) return [];
  if (!/^      gearbox\s+=\s+\{/m.test(t)) return [];
  const slots = wheelTorques(t).filter(s => /wheel/i.test(s.geom) && !/fake|roller/i.test(s.geom));
  if (!slots.length || !slots.some(s => s.torque !== undefined)) return [];
  const groups = new Map();
  const tkey = g => {
    let k = String(g).toLowerCase().replace(/front/g, 'F').replace(/rear|back/g, 'R').replace(/middle|centre|center/g, 'M');
    k = k.replace(/wheel_?([fmr])([lr])(?=\d|_|$)/g, (m, a) => 'wheel_' + a.toUpperCase()).replace(/(^|_)([fmr])([lr])(?=_|\d|$)/g, (m, b, a) => b + a.toUpperCase());
    k = k.replace(/(^|_)(left|right|l|r)(?=_|\d|$)/g, '$1').replace(/wheel[lr](?=\d|_|$)/g, 'wheel').replace(/(left|right)(?=\d|_|$)/g, '').replace(/([FRM])[lr](?=\d|_|$)/g, '$1');
    return k.replace(/__+/g, '_').replace(/^_+|_+$/g, '') || String(g).toLowerCase();
  };
  for (const s of slots) { const k = tkey(s.geom); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(s); }
  if (groups.size > 8) return [];
  const rank = k => /trailer/.test(k) ? 3 : /F/.test(k) ? 0 : /M/.test(k) ? 1 : /R/.test(k) ? 2 : 1;
  const numOf = k => Number((/(\d+)(?!.*\d)/.exec(k) || [0, 0])[1]);
  const ordered = [...groups.entries()].map((g, i) => ({ g, i })).sort((a, b) => rank(a.g[0]) - rank(b.g[0]) || numOf(a.g[0]) - numOf(b.g[0]) || a.i - b.i).map(x => x.g);
  let n = 0;
  return ordered.map(([key, list]) => {
    n++;
    const slotPath = i => ['properties', 'prop_truck_rb', `wheelSlotWithDescs[${i}]`];
    return {
      id: 'rfTorque_' + key.replace(/[^A-Za-z0-9_]/g, '_'), path: slotPath(list[0].index), field: 'torqueType', kind: 'select', options: TORQUE_OPTIONS,
      labelKey: `rfTorqueAxle:${n}:${key}`, helpKey: 'rfTorqueHelp', groupKey: 'drivetrain',
      virtualDefault: 'none', rfInsertFirst: true, rfLinkCaptured: true,
      linkedParameters: list.slice(1).map(s => ({ path: slotPath(s.index), field: 'torqueType' })),
    };
  });
}

// 7.5.2: separación de ruedas por eje (ancho de vía). offset.x de wheelSlotWithDescs: izquierdas +, derechas − (hacia fuera).
// El juego lo usa así en el Step 39331 Pike Jollier y el Pike Light Transporter (±0,2 m). Probado por JO en el Wayfarer grúa.
function trackSpecs(text) {
  if (/prop_truck_track|trackBody|track_particles/.test(String(text))) return [];
  // grúas sobre raíles y fijas: no se mueven por carretera
  if (/\bisStaticTruck\s*=\s*True\b|RAILROAD_CRANE|TOWER_CRANE_RAILED|STATIONARY/i.test(String(text))) return [];
  const slots = wheelSlots(text).filter(s => /wheel/i.test(s.geom) && !/fake|roller/i.test(s.geom));
  if (!slots.length) return [];
  const groups = new Map();
  const tkey = g => { const m = /^(.*wheel_?)([fmr])[lr](\d*)$/i.exec(g); return m ? (m[1] + m[2] + m[3]).toLowerCase() : axleKey(g); };
  for (const s of slots) { const k = tkey(s.geom); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(s); }
  if (groups.size > 12) return [];
  const rank = k => /trailer/.test(k) ? 3 : /front|wheel_?f\d*$/.test(k) ? 0 : /middle|mid|center|centre|wheel_?m\d*$/.test(k) ? 1 : /rear|back|wheel_?r\d*$/.test(k) ? 2 : 1;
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

// 7.5.3: suspensión del remolque. Los vehículos con suspensión por ejes tienen en suspensionCollectionMap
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

function specs(text) { return STATIC.concat(steerSpecs(text), gearRangeSpecs(text), torqueSpecs(text), trailerSuspensionSpecs(text), trackSpecs(text)); }

module.exports = { STATIC, specs, steerSpecs, gearRangeSpecs, torqueSpecs, trackSpecs, trailerSuspensionSpecs, suspensionMap, wheelSlots, wheelTorques, axleKey };
