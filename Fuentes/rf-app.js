// Roadforge 0.25 — interfaz propia (Biblioteca, Ficha, Mods, Mis modificaciones, Partidas, Ajustes).
// Usa la API de preload (window.roadcraft, window.rcmods, window.rcss) y reutiliza de la versión anterior
// solo el visor 3D y las ventanas de Ruedas, Arena infinita y Carreteras libres (window.__RFV).
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const RC = () => window.roadcraft, MODS = () => window.rcmods, RCSS = () => window.rcss;
let V = null; // Vue y componentes antiguos

// ------------------------------------------------------------------ estado
const S = {
  locale: 'en', unlimited: false, version: '—', scan: null, scanning: false, scanError: '',
  view: 'library', cat: 'all', chip: 'all', sort: 'az', sortOpen: false, q: '',
  sel: null, tab: null,
  sand: null, road: null, mods: null, modsDisabled: [], recipe: null, recipeChip: 'all', recipeQ: '', recipeOpen: {},
  saves: [], save: null, saveTab: 'trucks', saveFilter: 'all', saveBase: null, saveBackups: null, saveQ: '', savesLoading: false, paint: null,
  modPreview: null, modResult: '', recipeResult: '', busy: null, toast: null, viewerKey: 0,
};
const SCALES = [['Pequeño', 'Small', 0.92], ['Normal', 'Normal', 1.0], ['Grande', 'Large', 1.12], ['Muy grande', 'Extra large', 1.25]];
let scaleIdx = 1; try { const v = parseInt(localStorage.getItem('rf.textScale2'), 10); if (v >= 0 && v < SCALES.length) scaleIdx = v; } catch {}
const THEMES = { industrial: ['Forge Industrial', 'Forge Industrial'], engineering: ['Forge Engineering', 'Forge Engineering'], hangar: ['Hangar acero', 'Steel Hangar'] };
const THEME_KEY = 'rf.graphicTheme';
function applyTheme(value) {
  document.documentElement.dataset.rfTheme = Object.hasOwn(THEMES, value) ? value : 'industrial';
}
const REFERENCE_KEY = 'rf.originalReference';
const REFERENCE_COLOR_KEY = 'rf.originalReferenceColor';
const REFERENCE_COLORS = {
  cyan: ['Azul claro','Light blue',0xb6dffa],
  yellow: ['Amarillo','Yellow',0xffe500],
  red: ['Rojo','Red',0xff404a],
  orange: ['Naranja','Orange',0xff861b],
  green: ['Verde','Green',0x65ff38],
  magenta: ['Magenta','Magenta',0xff4fe0]
};
let referenceColor = 'yellow';
try {
  const value = localStorage.getItem(REFERENCE_COLOR_KEY);
  if (Object.hasOwn(REFERENCE_COLORS,value)) referenceColor = value;
} catch {}
function referenceColorOptions() {
  return Object.entries(REFERENCE_COLORS).map(([key,[es,en]]) =>
    `<option value="${key}"${key === referenceColor ? ' selected' : ''}>${L(es,en)}</option>`).join('');
}
let showDims = true;
try { if (localStorage.getItem('rf.dims') === 'off') showDims = false; } catch {}
let originalReference = 'edges';
try { if (localStorage.getItem(REFERENCE_KEY) === 'off') originalReference = 'off'; } catch {}
let savedTheme;
try { savedTheme = localStorage.getItem(THEME_KEY); } catch {}
applyTheme(savedTheme);
const L = (es, en) => S.locale === 'en' ? en : es;
const HEIGHT_LABELS = {
  sharedSuspensionHeight: ['Altura de suspensión delantera y trasera (compartida)', 'Shared front and rear suspension height'],
  middleSuspensionHeight: ['Altura de suspensión central', 'Middle suspension height'],
  middleRearSuspensionHeight: ['Altura de suspensión central trasera', 'Middle-rear suspension height']
};
HEIGHT_LABELS.rfWheelLive = ['Vista previa en directo en el vehículo', 'Live preview in the vehicle viewer'];
Object.assign(HEIGHT_LABELS, {
  rfReserveCap: ['Depósito de reserva', 'Reserve tank'],
  rfReserveCapHelp: ['Capacidad del depósito de reserva. El combustible inicial de la reserva cambia en la misma proporción.', 'Reserve tank capacity. The reserve starting fuel changes in the same proportion.'],
  rfReserveInf: ['Reserva infinita', 'Infinite reserve'],
  rfReserveInfHelp: ['El depósito de reserva no se gasta nunca.', 'The reserve tank never runs out.'],
  rfWater: ['Agua', 'Water'],
  rfWaterHeight: ['Altura del punto de inundación', 'Flood check height'],
  rfWaterHeightHelp: ['Altura del punto que comprueba si el camión está bajo el agua. Más alto = puede meterse en agua más profunda antes de inundarse. Experimental: pruébalo en una copia.', 'Height of the point that checks whether the truck is underwater. Higher = deeper water before it floods. Experimental: test it on a copy.'],
  rfWaterWarn: ['Nivel del aviso de agua', 'Water warning level'],
  rfWaterWarnHelp: ['Parte de la altura del punto de inundación a la que salta el aviso (0,75 = al 75 %).', 'Share of the flood check height at which the warning appears (0.75 = at 75%).'],
  rfFloodTime: ['Tiempo hasta inundarse', 'Time to flood'],
  rfFloodTimeHelp: ['Segundos bajo el agua antes de que el camión se inunde.', 'Seconds underwater before the truck floods.'],
  rfCockpitWater: ['Altura del aviso de agua en cabina', 'Cockpit water warning height'],
  rfCockpitWaterHelp: ['Sube o baja a la vez los 4 puntos que comprueban si entra agua en la cabina. Más alto = el aviso salta más tarde. Experimental.', 'Raises or lowers the 4 points that check for water in the cockpit. Higher = the warning appears later. Experimental.'],
  rfSandWeightless: ['Arena sin peso', 'Weightless sand'],
  rfSandWeightlessHelp: ['La caja llena pesa casi nada (5 % de su peso normal) en todos los volquetes, para que los de orugas puedan girar sobre sí mismos. Cierra RoadCraft antes de cambiarlo. Al desmarcarlo vuelve el peso original.', 'A full bed weighs almost nothing (5% of its normal weight) on every dump truck, so tracked ones can turn on the spot. Close RoadCraft before changing it. Unticking it restores the original weight.'],
  rfSandWeightlessOn: ['Quitar el peso de la arena en todos los volquetes', 'Remove sand weight on all dump trucks'],
  rfSandMass: ['Masa de la carga de arena', 'Sand load mass'],
  rfTqDefaults: ['Siempre con tracción (defaults)', 'Always driven (defaults)'],
  rfTqFull: ['Solo con la tracción total (full)', 'Only with all-wheel drive (full)'],
  rfTqNone: ['Sin tracción (none)', 'Not driven (none)'],
  rfTorqueHelp: ['Qué hace el motor con las ruedas de este eje. «Siempre con tracción» las mueve siempre (así vienen las traseras); «Solo con la tracción total» solo cuando la tracción total está puesta, y si el vehículo no tiene tracción total no las mueve nunca; «Sin tracción», nunca. Para que un vehículo sin tracción total lleve tracción delante, usa «Siempre con tracción». Experimental.', 'What the engine does with this axle\'s wheels. «Always driven» always drives them (rear axles come like this); «Only with all-wheel drive» drives them only with AWD on, so on a vehicle without AWD they are never driven; «Not driven» never does. To drive the front axle of a vehicle without AWD, use «Always driven». Experimental.'],
  rfGearRangeHelp: ['Velocidad a la que la caja automática cambia de marcha. La mínima de una marcha suele ser la máxima de la anterior. Al cambiar la velocidad de una marcha se recalculan solas (redondeadas a 0,1 km/h); aquí puedes escribirlas a mano.', 'Speed at which the automatic gearbox shifts. A gear\'s minimum is usually the previous gear\'s maximum. Changing a gear speed recalculates them (rounded to 0.1 km/h); here you can type them yourself.'],
  rfTrailerSuspHelp: ['Suspensión de los ejes del remolque. Es independiente de la delantera y la trasera del camión. La altura sube o baja el remolque; la fuerza lo hace más duro; la amortiguación frena los rebotes.', 'Suspension of the trailer axles, separate from the truck\'s front and rear. Height raises or lowers the trailer; strength makes it stiffer; damping reduces bouncing.'],
  rfTrackHelp: ['Separa las ruedas de este eje hacia fuera (positivo) o hacia dentro (negativo), igual por los dos lados. Más separación = más estabilidad y las ruedas grandes no chocan con la carrocería, pero el vehículo es más ancho. El juego lo usa en algunos vehículos (Step Pike). En los ejes que no lo tenían se añade al guardar.', 'Moves this axle\'s wheels outwards (positive) or inwards (negative), the same on both sides. A wider track = more stability and big wheels stop hitting the body, but the vehicle gets wider. The game uses it on some vehicles (Step Pike). Axles that did not have it get the setting added when you save.'],
  rfSteerHelp: ['Ángulo de giro de las ruedas de este eje. Negativo = giran al contrario (por ejemplo, ejes traseros). En los ejes que no giraban se añade el ajuste al guardar. Experimental: pruébalo en una copia.', 'Steering angle of this axle\'s wheels. Negative = they turn the opposite way (for example rear axles). Axles that did not steer get the setting added when you save. Experimental: test it on a copy.'],
});
function rfSteerLabel(k) { const [, n, key] = k.split(':'); const nm = String(key || '').replace(/^(bone)?wheel_?/, '').replace(/([a-z])(\d)/g, '$1 $2').replace(/_/g, ' ').replace(/\b0+(\d)/g, '$1').trim(); const tr = { front: L('delantero', 'front'), rear: L('trasero', 'rear'), middle: L('central', 'middle'), truck: L('camión', 'truck'), trailer: L('remolque', 'trailer'), semitrailer: L('semirremolque', 'semitrailer') }; return `${L('Ángulo de giro · eje', 'Steering angle · axle')} ${n}${nm ? ' (' + nm.split(' ').map(w => tr[w] ?? w).join(' ') + ')' : ''}`; }
function rfTorqueLabel(k) { const [, n, key] = k.split(':'); const tr = { F: L('delantero', 'front'), R: L('trasero', 'rear'), M: L('central', 'middle'), truck: L('camión', 'truck'), trailer: L('remolque', 'trailer'), semitrailer: L('semirremolque', 'semitrailer') }; const nm = String(key || '').replace(/^bone_?/, '').replace(/^wheel_?/, '').replace(/([A-Za-z])(\d)/g, '$1 $2').replace(/_/g, ' ').replace(/\b0+(\d)/g, '$1').trim(); return `${L('Tracción · eje', 'Drive · axle')} ${n}${nm ? ' (' + nm.split(' ').map(w => tr[w] ?? w).join(' ') + ')' : ''}`; }
function rfTrackLabel(k) { const [, n, key] = k.split(':'); const nm = String(key || '').replace(/^(bone)?wheel_?/, '').replace(/([a-z])(\d)/g, '$1 $2').replace(/_/g, ' ').replace(/\b0+(\d)/g, '$1').trim(); const tr = { front: L('delantero', 'front'), rear: L('trasero', 'rear'), middle: L('central', 'middle'), truck: L('camión', 'truck'), trailer: L('remolque', 'trailer'), semitrailer: L('semirremolque', 'semitrailer'), f: L('1', '1'), r: L('2', '2') }; const one = { f: L('delantero', 'front'), m: L('central', 'middle'), r: L('trasero', 'rear') }; const ws = nm.split(' ').filter(Boolean); return `${L('Separación de ruedas · eje', 'Wheel track · axle')} ${n}${ws.length ? ' (' + (ws.length === 1 && one[ws[0]] ? one[ws[0]] : ws.map(w => tr[w] ?? w).join(' ')) + ')' : ''}`; }
function rfTrackOffsets(e) { const out = {}; for (const p of e.parameters) { if (!String(p.id).startsWith('rfTrack_') || typeof p.labelKey !== 'string') continue; const a = numJS(curVal(e, p)), b = numJS(p.value); if (!isFinite(a) || !isFinite(b) || Math.abs(a - b) < 1e-6) continue; const [, , , L1, R1] = p.labelKey.split(':'); for (const g of String(L1 || '').split(',').filter(Boolean)) out[g.toLowerCase()] = a - b; for (const g of String(R1 || '').split(',').filter(Boolean)) out[g.toLowerCase()] = -(a - b); } return out; }
function rfGearRangeLabel(k) { const [, n, w] = k.split(':'); return w === 'min' ? L(`${n}ª marcha · velocidad mínima`, `Gear ${n} · minimum speed`) : L(`${n}ª marcha · velocidad máxima`, `Gear ${n} · maximum speed`); }
function rfTrailerSuspLabel(k) { const [, f, n] = k.split(':'); const x = Number(n) ? ' ' + n : ''; return f === 'height' ? L(`Altura de suspensión del remolque${x}`, `Trailer${x} suspension height`) : f === 'strength' ? L(`Fuerza de suspensión del remolque${x}`, `Trailer${x} suspension strength`) : L(`Amortiguación del remolque${x}`, `Trailer${x} suspension damping`); }
const t = k => typeof k === 'string' && k.startsWith('rfTrailerSusp:') ? rfTrailerSuspLabel(k) : typeof k === 'string' && k.startsWith('rfTrackAxle:') ? rfTrackLabel(k) : typeof k === 'string' && k.startsWith('rfTorqueAxle:') ? rfTorqueLabel(k) : typeof k === 'string' && k.startsWith('rfGearRange:') ? rfGearRangeLabel(k) : typeof k === 'string' && k.startsWith('rfSteerAxle:') ? rfSteerLabel(k) : Object.hasOwn(HEIGHT_LABELS,k) ? L(...HEIGHT_LABELS[k]) : V ? V.t(S.locale, k) : k;

// ------------------------------------------------------------------ borradores (mismo formato que antes)
const DKEY = 'roadcraft-studio-recovery-v1';
let D = { version: 1, entries: {} };
try { const j = JSON.parse(localStorage.getItem(DKEY) || 'null'); if (j && j.entries) D = j; } catch {}
let dTimer = 0;
function saveDrafts() { clearTimeout(dTimer); dTimer = setTimeout(() => { try { D.selected = S.sel || undefined; localStorage.setItem(DKEY, JSON.stringify(D)); } catch {} }, 300); }
function draftOf(e) {
  if (!D.entries[e.id]) { const v = Object.fromEntries(e.parameters.map(p => [p.id, p.value])); D.entries[e.id] = { values: v, baseline: { ...v }, conflicts: [], applyToVariants: true }; }
  return D.entries[e.id];
}
const same = (a, b) => Object.is(a, b) || (typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) < 1e-12);
function pending(id) { const d = D.entries[id]; return !!d && (!!(d.conflicts || []).length || Object.keys(d.values).some(k => k !== 'infiniteSand' && !same(d.values[k], d.baseline[k]))); }
function pendingCount(id) { const d = D.entries[id]; return d ? Object.keys(d.values).filter(k => k !== 'infiniteSand' && !same(d.values[k], d.baseline[k])).length : 0; }
function reconcile(d, e) { // igual que la versión anterior: detecta conflictos si el archivo cambió por fuera
  const now = new Map(e.parameters.map(p => [p.id, p.value])); const c = new Set();
  for (const k of new Set([...Object.keys(d.values), ...now.keys()])) {
    const ch = !same(d.values[k], d.baseline[k]);
    if (!now.has(k)) { if (ch) c.add(k); else { delete d.values[k]; delete d.baseline[k]; } continue; }
    const a = now.get(k);
    if (!ch || same(d.values[k], a)) { d.values[k] = a; d.baseline[k] = a; } else if (!same(d.baseline[k], a)) c.add(k);
  }
  d.conflicts = [...c];
}

// ------------------------------------------------------------------ utilidades
const entries = () => S.scan?.entries ?? [];
const libraryEntries = () => entries().filter(e => e.kind === 'truck' || e.kind === 'trailer' || e.kind === 'ai');
const isVehicleMod = e => e.sourceType === 'bro' || (e.parameters.length > 0 && e.parameters.every(p => p.referenceMissing));
const entryById = id => entries().find(e => e.id === id);
const hide = e => V ? V.RSShide(e) : (!!e.access?.baseVariant || e.kind === 'ai');
const inCat = (e, c) => V ? V.Wo(e, c) : true;
const STATUS = { nuevo: 'new', new: 'new', restaurado: 'res', restored: 'res', oxidado: 'rusty', rusty: 'rusty', viejo: 'rusty', old: 'rusty' };
const STATUS_EN = { nuevo: 'New', 'nuevo (tienda)': 'New (shop)', restaurado: 'Restored', oxidado: 'Rusty', viejo: 'Old' };
function splitName(e) {
  const m = /^(.*?)\s+[·\-–]\s+((nuevo|restaurado|oxidado|viejo|new|restored|rusty|old)\b.*)$/i.exec(e.name || ''); let st = m ? STATUS[m[3].toLowerCase()] : null;
  if (!st && e.rusty) st = 'rusty';
  const stateLabel = m ? m[2].trim() : (st === 'rusty' ? L('Oxidado', 'Rusty') : '');
  const match = /^(nuevo(?: \(tienda\))?|restaurado|oxidado|viejo)$/i.exec(stateLabel);
  const stLabel = S.locale === 'en' && match ? STATUS_EN[match[1].toLowerCase()] : stateLabel;
  return { base: m ? m[1] : e.name, st, stLabel, title: m && match && S.locale === 'en' ? e.name.slice(0, -m[2].length) + stLabel : e.name };
}
const stTag = st => st === 'new' ? 'g' : st === 'rusty' ? 'o' : 'b';
function savedChanges(e) { return e.parameters.filter(p => p.id !== 'infiniteSand' && !p.referenceMissing && p.original !== undefined && !same(p.value, p.original)).length; }
function num(x) {
  if (typeof x === 'number') return x; if (x == null) return NaN;
  let s = String(x).trim().replace(/\s| /g, ''); if (!s) return NaN;
  if (s.includes(',') && s.includes('.')) s = s.replace(/\./g, '').replace(',', '.');
  else if (s.includes(',')) s = s.replace(',', '.');
  else if (/^-?[1-9]\d{0,2}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  return /^-?(\d+\.?\d*|\.\d+)(e-?\d+)?$/i.test(s) ? Number(s) : NaN;
}
// valores internos (del juego / atributos data-x): siempre con punto decimal, nunca separador de miles
function numJS(x) { if (typeof x === 'number') return x; const n = Number(String(x ?? '').trim()); return String(x ?? '').trim() !== '' && isFinite(n) ? n : num(x); }
function fmt(n, raw) {
  if (typeof n !== 'number' || !isFinite(n)) return String(n ?? '—');
  const a = Math.abs(n); const d = a >= 1e5 ? 0 : a >= 100 ? 3 : 6;
  return n.toLocaleString(S.locale === 'en' ? 'en-US' : 'es-ES', { maximumFractionDigits: d });
}
const fmtTime = ms => { try { return new Intl.DateTimeFormat(S.locale, { hour: '2-digit', minute: '2-digit' }).format(ms); } catch { return ''; } };
const fmtDate = s => { try { return new Date(s).toLocaleString(S.locale === 'en' ? 'en-GB' : 'es-ES', { dateStyle: 'short', timeStyle: 'short' }); } catch { return String(s); } };
const fmtDay = s => { try { return new Date(s).toLocaleDateString(S.locale === 'en' ? 'en-GB' : 'es-ES'); } catch { return String(s); } };
const mb = n => n < 1048576 ? Math.max(1, Math.round(n / 1024)) + ' KB' : (n / 1048576).toFixed(n > 104857600 ? 0 : 1) + ' MB';
function rangeOf(p) {
  const o = typeof p.original === 'number' ? p.original : num(p.value);
  let lo = p.minimum, hi = p.maximum;
  if (!(isFinite(lo) && isFinite(hi) && hi >= lo)) { if (isFinite(o) && o !== 0) { lo = Math.min(o * .5, o * 1.5); hi = Math.max(o * .5, o * 1.5); } else { lo = 0; hi = 1; } }
  return [lo, hi];
}
function controlFmt(value) {
  return Number.isFinite(value) ? value.toLocaleString(S.locale === "en" ? "en-US" : "es-ES", { maximumSignificantDigits: 12 }) : "—";
}
function controlNum(value) {
  if (typeof value === "number") return value;
  const text = String(value ?? "").trim().replace(/\s/g, "");
  const grouped = S.locale === "en" ? /^[-+]?\d{1,3}(,\d{3})+(\.\d+)?$/ : /^[-+]?\d{1,3}(\.\d{3})+(,\d+)?$/;
  const normalized = grouped.test(text) ? text.replaceAll(S.locale === "en" ? "," : ".", "").replace(",", ".") : text.replace(",", ".");
  return /^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?$/i.test(normalized) ? Number(normalized) : NaN;
}
function outsideRange(value, p) { return !Number.isFinite(value) || value < (p.minimum ?? -Infinity) || value > (p.maximum ?? Infinity); }
function outside(value, p) { return S.unlimited ? !Number.isFinite(value) : outsideRange(value, p); }
const overLimit = (value, p) => S.unlimited && Number.isFinite(value) && outsideRange(value, p);
function sliderValue(p, position) {
  const [lo, hi] = rangeOf(p);
  if (position === 0) return lo;
  if (position === 1000) return hi;
  const raw = lo + (hi - lo) * position / 1000;
  const precision = Math.max(decimalsOf(p.original), Math.abs(raw) < 1 ? 4 : Math.abs(raw) < 100 ? 3 : Math.abs(raw) < 10000 ? 1 : 0);
  return Math.max(lo, Math.min(hi, Number(raw.toFixed(precision))));
}
function decimalsOf(n) { const s = String(n); const i = s.indexOf('.'); return i < 0 ? 0 : s.length - i - 1; }
function variantsOf(e) {
  const k = V && V.Go(e); if (!k) return [];
  return entries().filter(n => n.id !== e.id && n.filePath === e.filePath && V.Go(n) === k);
}
const ICON = {
  lock: '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  nLib: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>',
  nMine: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/></svg>',
  nMods: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M21 16V8l-9-5-9 5v8l9 5z"/><path d="M3.3 7.6 12 12l8.7-4.4M12 22V12"/></svg>',
  nSave: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8M7 3v5h8"/></svg>',
  search: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9a9ca0" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  gear: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#f2b705" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  down: '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#f2b705" stroke-width="1.6" aria-hidden="true"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M4 17v3h16v-3"/></svg>',
  info: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#f2b705" stroke-width="2" aria-hidden="true" style="margin-top:2px"><circle cx="12" cy="12" r="9"/><path d="M12 8v5"/><path d="M12 16h.01"/></svg>',
  ok: '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#4fcf72" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></svg>',
  warn: '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#f2b705" stroke-width="2" aria-hidden="true"><path d="M12 3 2 20h20z"/><path d="M12 10v4"/><path d="M12 17h.01"/></svg>',
  truck: '<svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#4a4c50" stroke-width="1.5" aria-hidden="true"><path d="M2 16V6h11v10M13 9h4l3 4v3h-7"/><circle cx="6" cy="17" r="2"/><circle cx="17" cy="17" r="2"/></svg>',
};

// ------------------------------------------------------------------ avisos, confirmaciones, progreso
function toast(type, msg) { S.toast = { type, msg }; paintOverlays(); clearTimeout(toast.t); toast.t = setTimeout(() => { S.toast = null; paintOverlays(); }, type === 'error' ? 7000 : 4500); }
const RF_TR = {
  "No hay valor de fábrica verificado para este ajuste.": "No verified factory value for this setting.",
  "Enlace de proyecto no válido.": "Invalid project link.",
  "No se pudo añadir la categoría.": "Could not add the category.",
  "Se restituyen las ruedas que la ficha no declara (el juego las busca al desplegar).": "Restoring the wheels the vehicle sheet doesn't declare (the game looks for them when deploying).",
  "Se corrigen los nombres de las ruedas (apuntaban a clases que no existen; el juego se cierra al desplegarlo).": "Fixing the wheel names (they pointed to classes that don't exist; the game crashes when deploying).",
  "Se completa con la ficha oficial del propio juego (categoría, tipo, detalles y precio).": "Completed with the game's own official sheet (category, type, details and price).",
  "Ya está completo.": "Already complete.",
  "Esta rueda no se puede editar.": "This wheel cannot be edited.",
  "El modelo de neumático no es válido.": "The tire model is not valid.",
  "La rueda no tiene nombre de modelo.": "The wheel has no model name.",
  "Esta rueda no tiene lista de agarre propia.": "This wheel has no grip list of its own.",
  "El cambio dejó la rueda en un estado no válido. No se guardó.": "The change left the wheel in an invalid state. Nothing was saved.",
  "El archivo CompleteSave está incompleto.": "The CompleteSave file is incomplete.",
  "El tamaño del contenido comprimido de CompleteSave no es válido.": "The compressed content size of CompleteSave is not valid.",
  "La firma de CompleteSave no coincide. El archivo puede estar dañado o abierto por el juego.": "The CompleteSave signature does not match. The file may be damaged or open in the game.",
  "CompleteSave contiene un bloque incompleto.": "CompleteSave contains an incomplete block.",
  "CompleteSave contiene un bloque comprimido no válido.": "CompleteSave contains an invalid compressed block.",
  "No se pudo descomprimir CompleteSave. Comprueba que elegiste una partida de RoadCraft.": "Could not decompress CompleteSave. Check that you chose a RoadCraft save.",
  "El tamaño descomprimido de un bloque de CompleteSave no coincide.": "The decompressed size of a CompleteSave block does not match.",
  "El tamaño descomprimido de CompleteSave no coincide con su cabecera.": "The decompressed size of CompleteSave does not match its header.",
  "El contenido de CompleteSave no contiene datos JSON válidos.": "The CompleteSave content does not contain valid JSON data.",
  "CompleteSave no contiene la sección SslValue esperada por RoadCraft.": "CompleteSave does not contain the SslValue section RoadCraft expects.",
  "No se puede guardar una partida sin SslValue.": "A save without SslValue cannot be saved.",
  "La cabecera original de CompleteSave no es válida.": "The original CompleteSave header is not valid.",
  "El nombre de la empresa puede tener como máximo 64 caracteres.": "The company name can have at most 64 characters.",
  "No se encontraron todas las variantes dentro del paquete.": "Not all variants were found inside the package.",
  "La verificación del paquete reconstruido no coincidió con el contenido guardado.": "The check of the rebuilt package did not match the saved content.",
  "Falta la clase de zonas o hay una ruta duplicada en el paquete.": "The zones class is missing or there is a duplicate path in the package.",
  "La clase de zonas cambió fuera del editor, posiblemente por una actualización o mod. No se sobrescribirá.": "The zones class changed outside the editor, possibly because of an update or a mod. It will not be overwritten.",
  "El respaldo de las zonas no es válido. No se sobrescribirá el juego.": "The zones backup is not valid. The game will not be overwritten.",
  "El modo solicitado no es válido.": "The requested mode is not valid.",
  "Espera a que termine la edición actual.": "Wait for the current edit to finish.",
  "La clase de zonas o su respaldo cambió fuera del editor. No se sobrescribirá.": "The zones class or its backup changed outside the editor. It will not be overwritten.",
  "Operación cancelada. El juego no se modificó.": "Operation cancelled. The game was not modified.",
  "El paquete cambió durante la operación. No se modificaron las zonas.": "The package changed during the operation. The zones were not modified.",
  "No se encontraron volquetes compatibles en esta instalación.": "No compatible dump trucks were found in this installation.",
  "El paquete contiene una configuración duplicada.": "The package contains a duplicate configuration.",
  "Hay un volquete con arena infinita sin su respaldo original en este perfil. No se sobrescribirá.": "A dump truck with infinite sand has no original backup in this profile. It will not be overwritten.",
  "Falta el respaldo original de un volquete activo. No se guardó ningún cambio.": "The original backup of an active dump truck is missing. No changes were saved.",
  "El paquete cambió durante la operación. No se guardó ningún volquete.": "The package changed during the operation. No dump truck was saved.",
  "Este vehículo no admite cambio de ruedas.": "This vehicle does not support wheel changes.",
  "No hay cambios de ruedas que guardar.": "There are no wheel changes to save.",
  "Una de las ruedas no pertenece a este vehículo.": "One of the wheels does not belong to this vehicle.",
  "No se encontró una de las ruedas en el paquete.": "One of the wheels was not found in the package.",
  "No había cambios.": "There were no changes.",
  "El paquete cambió durante la operación. No se modificaron las ruedas.": "The package changed during the operation. The wheels were not modified.",
  "Vehículo no válido.": "Invalid vehicle.",
  "Las ruedas ya están como en el juego original.": "The wheels are already as in the original game.",
  "No se encontró el paquete del juego. Comprueba la carpeta de RoadCraft.": "The game package was not found. Check the RoadCraft folder.",
  "Herramienta retirada: con el juego actualizado los vehículos del Parche 8 ya vienen bien y repararlos los estropearía.": "Tool removed: with the updated game the Patch 8 vehicles are already fine, and repairing them would break them.",
  "No había nada que reparar.": "There was nothing to repair.",
  "El paquete cambió durante la operación. No se modificó nada.": "The package changed during the operation. Nothing was modified.",
  "Los vehículos ya están como en el juego original.": "The vehicles are already as in the original game.",
  "Espera a que termine la edición antes de cambiar de instalación.": "Wait for the edit to finish before changing installation.",
  "Seleccionar la carpeta de RoadCraft": "Select the RoadCraft folder",
  "La carpeta seleccionada no contiene una instalación de RoadCraft compatible.": "The selected folder does not contain a compatible RoadCraft installation.",
  "No se encontró RoadCraft. Selecciona la carpeta donde está instalado el juego.": "RoadCraft was not found. Select the folder where the game is installed.",
  "El archivo ya no pertenece a la biblioteca analizada.": "The file no longer belongs to the analysed library.",
  "El ajuste ya no existe. Vuelve a buscar contenido.": "The setting no longer exists. Search for content again.",
  "El paquete cambió fuera del editor. Vuelve a buscar contenido.": "The package changed outside the editor. Search for content again.",
  "Vuelve a analizar la biblioteca antes de restaurar.": "Analyse the library again before restoring.",
  "Falta un ajuste original. Vuelve a buscar contenido antes de restaurar.": "An original setting is missing. Search for content again before restoring.",
  "El archivo cambió durante la edición. Vuelve a analizar la biblioteca.": "The file changed during editing. Analyse the library again.",
  "El paquete cambió durante la copia. No se guardó ninguna variante.": "The package changed during the copy. No variant was saved.",
  "Primero vuelve a analizar la biblioteca.": "Analyse the library again first.",
  "No se encontró mod_editor_release.bat.": "mod_editor_release.bat was not found.",
  "Seleccionar CompleteSave de RoadCraft": "Select the RoadCraft CompleteSave",
  "Selecciona el archivo llamado CompleteSave dentro de una carpeta SLOT_.": "Select the file named CompleteSave inside a SLOT_ folder.",
  "El archivo elegido no se llama CompleteSave.": "The chosen file is not named CompleteSave.",
  "Vuelve a buscar las partidas o selecciónala manualmente.": "Search for the saves again or select it manually.",
  "La partida debe abrirse desde RoadCraft Suite Studio antes de guardarla.": "The save must be opened from RoadCraft Suite Studio before saving it.",
  "El vehículo no tiene una ruta interna válida.": "The vehicle has no valid internal path.",
  "No se encontró el vehículo dentro de default_other.pak.": "The vehicle was not found inside default_other.pak.",
  "No se encontró el bloque del vehículo para el centro de gravedad.": "The vehicle block for the centre of gravity was not found.",
  "Cierra RoadCraft antes de guardar cambios.": "Close RoadCraft before saving changes.",
  "Seleccionar imagen del mod": "Select the mod image",
  "Imágenes": "Images",
  "rimRadius debe ser menor que radius.": "rimRadius must be smaller than radius.",
  "Más anchos primero (ancho visible)": "Widest first (visible width)",
  "Vista previa en directo en el vehículo": "Live preview on the vehicle",
  "La partida cambió fuera del editor; no se aplicó el borrador anterior.": "The save changed outside the editor; the previous draft was not applied.",
  "sin mapas": "no maps",
  "mapas del juego": "game maps",
};
const RF_TRX = [
  [/^El valor de (.+) debe estar entre (.+) y (.+)\.$/, "The value of $1 must be between $2 and $3."],
  [/^(.+) debe estar entre (.+) y (.+)\.$/, "$1 must be between $2 and $3."],
  [/^El valor de (.+) no es válido\.$/, "The value of $1 is not valid."],
  [/^El valor de (.+) está fuera del rango seguro\.$/, "The value of $1 is outside the safe range."],
  [/^Terreno desconocido: (.+)\.$/, "Unknown terrain: $1."],
  [/^Valor de agarre desconocido: (.+)\.$/, "Unknown grip value: $1."],
  [/^Se añade (.+)\.$/, "$1 added."],
  [/^El cambio supera el rango permitido de (.+)\. No se guardó ninguna variante\.$/, "The change exceeds the allowed range of $1. No variant was saved."],
  [/^No se encontró el bloque de (.+)\.$/, "Block $1 was not found."],
  [/^No se encontró el parámetro (.+)\.$/, "Parameter $1 was not found."],
];
function editorError(message) {
  const text = String(message ?? "");
  if (S.locale !== "en") return text;
  const remote = /^(Error invoking remote method '[^']+': Error: )([\s\S]+)$/.exec(text);
  const detail = remote ? remote[2] : text;
  if (Object.hasOwn(RF_TR, detail)) return (remote?.[1] ?? "") + RF_TR[detail];
  for (const [pattern, translation] of RF_TRX) {
    if (pattern.test(detail)) return (remote?.[1] ?? "") + detail.replace(pattern, translation);
  }
  return text;
}
const fail = e => toast('error', editorError(e?.message ?? e));
function ask(title, html, yes = L('Continuar', 'Continue'), no = L('Cancelar', 'Cancel')) {
  return new Promise(res => {
    const m = document.createElement('div'); m.className = 'rf-modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
    m.innerHTML = `<div><h3>${esc(title)}</h3><div class="bd">${html}</div><div class="ft"><button class="rf-ghost" data-n>${esc(no)}</button><button class="rf-prim" data-y>${esc(yes)}</button></div></div>`;
    const done = v => { m.remove(); res(v); };
    m.querySelector('[data-y]').onclick = () => done(true); m.querySelector('[data-n]').onclick = () => done(false);
    m.addEventListener('keydown', ev => { if (ev.key === 'Escape') done(false); });
    $('#rf').appendChild(m); m.querySelector('[data-y]').focus();
  });
}
function busy(text, pct) { S.busy = text == null ? null : { text, pct }; paintOverlays(); }
function paintOverlays() {
  let o = $('#rf-ov'); if (!o) return;
  o.innerHTML = (S.busy ? `<div class="rf-busy"><div><div class="rf-loader"></div>${esc(S.busy.text)}${S.busy.pct != null ? `<div class="rf-prog"><i style="width:${S.busy.pct}%"></i></div>` : ''}</div></div>` : '') +
    (S.toast ? `<div class="rf-toast ${S.toast.type === 'error' ? 'err' : S.toast.type === 'warn' ? 'warn' : ''}" role="status"><b>${S.toast.type === 'error' ? L('Error', 'Error') : '✓'}</b><span>${esc(S.toast.msg)}</span></div>` : '');
}

// ------------------------------------------------------------------ carga de datos
async function scan() {
  S.scanning = true; render();
  try { applyScan(await RC().scan()); S.scanError = ''; } catch (e) { S.scanError = e.message || String(e); fail(e); }
  finally { S.scanning = false; render(); }
}
function applyScan(r) {
  for (const e of r.entries) { const d = D.entries[e.id]; if (d) { const s = e.parameters.find(p => p.id === 'infiniteSand'); if (s) { d.values.infiniteSand = s.value; d.baseline.infiniteSand = s.value; } reconcile(d, e); } }
  S.scan = r; if (S.sel && !entryById(S.sel)) { S.sel = null; if (S.view === 'ficha') S.view = 'library'; }
  saveDrafts();
}
async function pollStatus() {
  try { S.sand = await RC().getInfiniteSandStatus(); } catch {}
  try { if (window.rfg) S.gauges = await window.rfg.get(); } catch {}
  paintHead(); paintNav();
}
async function loadRoad() { try { S.road = await RC().getRoadZoneStatus(); } catch {} paintNav(); }
async function loadMods() {
  try { const r = await MODS().state(); if (r.ok) S.mods = r.data; } catch {}
  try { const r = await MODS().disabled(); if (r.ok) S.modsDisabled = r.data || []; } catch {}
  paintNav();
}
async function loadRecipe() { try { const r = await RCSS().state(); if (r.ok) S.recipe = r.data; } catch {} paintNav(); }
async function loadSaves(keep = true) {
  S.savesLoading = true;
  try {
    const cur = keep ? S.save?.filePath : null;
    S.saves = await RC().findSaveGames();
    const fp = cur && S.saves.some(s => s.filePath === cur) ? cur : S.saves[0]?.filePath;
    if (fp) await openSave(fp, false); else S.save = null;
  } catch (e) { fail(e); } finally { S.savesLoading = false; }
  paintNav(); if (S.view === 'saves') render();
}
async function openSave(fp, rr = true) {
  try { S.save = structuredClone(await RC().readSaveGame(fp)); S.saveBase = structuredClone(S.save); S.saveBackups = null; S.mapInfo = {}; } catch (e) { fail(e); }
  const pm = S.save?.companyCustomization?.truckMaterialName;
  if (pm) { try { const p = await RC().getCompanyPaint(pm); if ((p?.id ?? null) !== (S.paint?.id ?? null)) { S.paint = p; S.viewerKey++; } } catch {} }
  if (rr && S.view === 'saves') render();
}

// ------------------------------------------------------------------ Vue (visor 3D y ventanas antiguas)
let M = null; // estado reactivo de las ventanas
function mountVueModals() {
  M = V.reactive({ sand: false, road: false, wheels: false, item: null, name: '', checkedAt: null });
  const host = document.createElement('div'); host.className = 'rf-vue-modals'; document.body.appendChild(host);
  // Las ventanas antiguas se cerraban al pulsar dentro de ellas (p. ej. «Elegir neumático»): solo se cierran con × o Esc.
  let downTarget = null;
  host.addEventListener('pointerdown', ev => { downTarget = ev.target; }, true);
  host.addEventListener('click', ev => { if (ev.target && ev.target.tagName === 'DIALOG') { ev.stopImmediatePropagation(); ev.stopPropagation(); } downTarget = null; }, true);
  V.createApp({ render: () => [
    V.h(V.sand, { open: M.sand, 'onUpdate:open': v => { M.sand = v; if (!v) pollStatus(); }, t, checkedAt: M.checkedAt, onStatus: () => pollStatus(), onBusy: () => {}, onChanged: () => scan(), onRoads: () => { M.sand = false; M.road = true; } }),
    V.h(V.road, { open: M.road, 'onUpdate:open': v => { M.road = v; if (!v) loadRoad(); }, t, checkedAt: M.checkedAt, onStatus: s => { S.road = s; paintNav(); }, onError: fail }),
    M.item ? V.h(V.wheels, { key: M.item, open: M.wheels, 'onUpdate:open': v => { M.wheels = v; if (!v) { RFW.edits = null; syncViewer(); } }, itemId: M.item, vehicleName: M.name, formatVehicleName: name => splitName({ name }).title, t, onError: fail }) : null,
  ] }).mount(host);
}

// 0.26 — visor 3D en taller: altura de suspensión y tamaño de neumático en directo, con silueta del original
let RFW = { id:null, saved:[], edits:null };
let wheelLoad = 0;
function pDelta(e, ids) { for (const id of ids) { const p = e.parameters.find(x => x.id === id); if (p && p.original !== undefined) { const a = numJS(curVal(e, p)), b = numJS(p.original); if (isFinite(a) && isFinite(b)) return a - b; } } return 0; }
function wheelTargets(wheels, edits) {
  return Object.fromEntries(wheels.flatMap(wheel => {
    const current = wheel.data;
    const original = wheel.original ?? current;
    if (!current || !(current.radius > 0) || !(current.width > 0)) return [];
    const draft = edits?.[wheel.className];
    const radius = draft?.radius > 0 ? draft.radius : current.radius;
    const width = draft?.width > 0 ? draft.width : current.width;
    const geom = draft?.geomRadius > 0 ? draft.geomRadius : current.geomRadius;
    return [[wheel.className,{
      radius, width, model: draft?.model || current.model, loadedModel: current.model,
      geom: geom > 0 ? geom : 1, loadedGeom: current.geomRadius > 0 ? current.geomRadius : 1,
      originalRadius: original.radius > 0 ? original.radius : current.radius,
      originalWidth: original.width > 0 ? original.width : current.width
    }]];
  }));
}
addEventListener('rf-wheels-edit', ev => {
  const e = S.view === 'ficha' ? entryById(S.sel) : null;
  if (!e) return;
  if (!ev.detail) {
    RFW.edits = null;
    syncViewer();
    return;
  }
  if (ev.detail.itemId !== e.id) return;
  ++wheelLoad;
  RFW = { id:e.id, saved:ev.detail.wheels, edits:ev.detail.edits };
  syncViewer();
});
// 6.0.2: el editor de ruedas se abre sin bloquear el resto de la ventana, para poder girar y hacer zoom en el visor.
{ const modal = HTMLDialogElement.prototype.showModal;
  HTMLDialogElement.prototype.showModal = function () {
    if (this.classList.contains('wheel-dialog') && $('#rf-fright')) { this.show(); setTimeout(dockWheels, 0); return; }
    return modal.call(this);
  };
  addEventListener('keydown', ev => {
    if (ev.key !== 'Escape') return;
    const d = document.querySelector('.rf-vue-modals .wheel-dialog[open]');
    if (d && !d.matches(':modal')) { ev.preventDefault(); d.dispatchEvent(new Event('cancel', { cancelable: true })); }
  });
}
addEventListener('rf-wheels-open', () => { syncViewer(); setTimeout(dockWheels, 30); });
function dockWheels() {
  const d = document.querySelector('.rf-vue-modals .wheel-dialog[open]'), col = $('#rf-fright'); if (!d) return;
  if (!col || getComputedStyle(col.closest('.rf-fbody')).gridTemplateColumns.split(' ').length < 2 || col.getBoundingClientRect().height < 320) {
    d.classList.remove('rf-docked');
    d.removeAttribute('style');
    if (col && !d.classList.contains('rf-wheel-sheet')) $('#rf-view')?.scrollIntoView({block:'start'});
    d.classList.toggle('rf-wheel-sheet', !!col);
    return;
  }
  d.classList.remove('rf-wheel-sheet');
  const c = col.getBoundingClientRect(); d.classList.add('rf-docked');
  for (const [k, v] of [['left', c.left], ['top', c.top], ['width', c.width], ['height', c.height], ['max-height', c.height]]) d.style.setProperty(k, Math.round(v) + 'px', 'important');
}
addEventListener('resize', () => setTimeout(dockWheels, 50));
async function loadWheelRatio(e) {
  const token = ++wheelLoad;
  if (RFW.id !== e.id) RFW = { id:e.id, saved:[], edits:null };
  if (e.sourceType !== 'pak') return;
  try {
    const data = await RC().getWheels(e.id);
    if (token !== wheelLoad || RFW.id !== e.id || RFW.edits) return;
    RFW.saved = data?.wheels ?? [];
  } catch {}
}
function pVal(e, ids) { for (const id of ids) { const p = e.parameters.find(x => x.id === id); if (p && p.original !== undefined) { const a = numJS(curVal(e, p)), b = numJS(p.original); if (isFinite(a) && isFinite(b)) return { v:a, o:b }; } } return null; }
const cmTxt = m => { const c = Math.round(m * 100); return (c > 0 ? '+' : c < 0 ? '−' : '') + Math.abs(c) + ' cm'; };
function syncViewer() {
  const e = S.view === 'ficha' ? entryById(S.sel) : null; if (!e) return;
  const df = pDelta(e, ['frontSuspensionHeight', 'axleFrontHeight', 'axleSharedHeight']), dr = pDelta(e, ['rearSuspensionHeight', 'axleRearHeight', 'axleSharedHeight']);
  const wheels = RFW.id === e.id ? wheelTargets(RFW.saved, RFW.edits) : {};
  const v = globalThis.__rfViewer;
  let res = null;
  if (v?.rfSet) {
    try { res = v.rfSet({df, dr, wheels, track: rfTrackOffsets(e), wheelEditing: !!M?.wheels,
      reference:originalReference, referenceColor:REFERENCE_COLORS[referenceColor][2], dims:showDims, lang:S.locale === 'en' ? 'en' : 'es',
      hf:pVal(e, ['frontSuspensionHeight', 'axleFrontHeight', 'axleSharedHeight']), hr:pVal(e, ['rearSuspensionHeight', 'axleRearHeight', 'axleSharedHeight'])}); }
    catch (err) { console.warn('rfSet',err); }
  }
  const host = document.querySelector('#rf-view .drive-scene'); if (!host) return;
  paintNavx(host);
  let box = host.querySelector('.rf-pose');
  const edited = Object.values(wheels).filter(w =>
    Math.abs(w.radius-w.originalRadius)>1e-4 || Math.abs(w.width-w.originalWidth)>1e-4 || w.model!==w.loadedModel);
  if (Math.abs(df)<1e-4 && Math.abs(dr)<1e-4 && !edited.length) { box?.remove(); return; }
  if (!box) { box = document.createElement('div'); box.className = 'rf-pose'; host.appendChild(box); }
  let h = `<div class="k">${L('Cambios respecto al original', 'Changes from original')}</div>`;
  if (Math.abs(df)>=1e-4 || Math.abs(dr)>=1e-4) h += `<div>${L('Altura de suspensión', 'Suspension height')} · ${L('Delante','Front')} <b>${cmTxt(df)}</b> · ${L('Detrás','Rear')} <b>${cmTxt(dr)}</b></div>`;
  if (edited.length === 1) {
    const [w] = edited;
    h += `<div>${L('Neumático', 'Tire')} Ø <b>${fmt(w.radius * 2)} m</b> · ${L('Ancho de agarre','Grip width')} <b>${fmt(w.width)} m</b></div>`;
  } else if (edited.length > 1) h += `<div>${L('Juegos de neumáticos con cambios','Changed tire sets')} <b>${edited.length}</b></div>`;
  if (v?.rfReferenceParts?.length && (!res || (edited.length && !res.matched))) {
    h += `<div class="n">${L('El modelo no identifica estas ruedas para la vista en directo.', 'This model does not identify these wheels for live preview.')}</div>`;
  }
  box.innerHTML = h;
}
addEventListener('rf-viewer-ready', () => setTimeout(() => { const vw = globalThis.__rfViewer; if (vw?.rfSetView && view3d !== 'persp') vw.rfSetView(view3d); navxAxles = -1; syncViewer(); }, 0));
addEventListener('rf-view', ev => { const v = ev.detail?.view || 'persp'; if (v !== view3d) { view3d = v; try { localStorage.setItem('rf.view3d', v); } catch {} } paintViewMenu(); });
let viewer = null; // { key, el, app }
function placeViewer(slot, e) {
  const key = `${e.id}:${S.paint?.id ?? 'original'}:${S.viewerKey}:${S.locale}:${(e.parameters || []).filter(p => String(p.id).startsWith('rfTrack_')).map(p => p.value).join(',')}`;
  if (viewer && viewer.key === key) { slot.replaceWith(viewer.el); setTimeout(syncViewer, 0); return; }
  loadWheelRatio(e).then(syncViewer);
  if (viewer) { try { viewer.app.unmount(); } catch {} viewer.el.remove(); viewer = null; }
  const el = document.createElement('div'); el.className = 'rf-view'; el.id = 'rf-view'; slot.replaceWith(el);
  const inner = document.createElement('div'); el.appendChild(inner);
  try { const app = V.createApp({ render: () => V.h(V.viewer, { entry: e, companyPaint: S.useCompanyPaint ? S.paint : null, t }) }); app.mount(inner); viewer = { key, el, app }; }
  catch (err) { el.innerHTML = `<div class="rf-empty">${esc(editorError(err?.message ?? err))}</div>`; }
}
function dropViewer() { if (viewer) { try { viewer.app.unmount(); } catch {} viewer.el.remove(); viewer = null; } }


// ------------------------------------------------------------------ 7.0 · TALLER
// Biblioteca a la izquierda (plegable), visor 3D en el centro, inspector a la derecha.
let libOpen = true; try { libOpen = localStorage.getItem('rf.libPanel') !== 'off'; } catch {}
let libScroll = 0;
function goTaller(first) {
  let id = S.sel && entryById(S.sel) ? S.sel : null;
  if (!id) { try { const last = localStorage.getItem('rf.lastSel'); if (last && entryById(last)) id = last; } catch {} }
  if (!id && S.scan) id = libList()[0]?.id || entries().find(e => !hide(e))?.id || null;
  if (!id) return first ? render() : go('library');
  draftOf(entryById(id));
  return go('ficha', { sel: id });
}
function libItem(e) {
  const sn = splitName(e), pc = pending(e.id), sc = savedChanges(e), on = e.id === S.sel;
  const img = e.imageUrl ? `<img src="${esc(e.imageUrl)}" alt="" loading="lazy" decoding="async" data-noimg>` : ICON.truck;
  const badge = pc ? `<em class="p" title="${L('Sin guardar', 'Unsaved')}">●</em>` : sc ? `<em>${sc}</em>` : e.modified ? `<em>●</em>` : '';
  return `<button class="rf-libit${on ? ' on' : ''}" data-act="open" data-v="${esc(e.id)}" ${on ? 'aria-current="true"' : ''}><span class="ph">${img}</span><span class="tx"><b>${esc(sn.base)}</b><span>${esc(e.category || t(e.kind === 'trailer' ? 'trailer' : 'truck'))}${sn.st ? ' · ' + esc(sn.stLabel) : ''}</span></span>${badge}</button>`;
}
function paintLibList() {
  const box = $('#rf-libpanel .rf-liblist'); if (!box) return;
  const list = libList();
  box.innerHTML = list.length ? list.map(libItem).join('') : `<div class="rf-empty">${L('No hay vehículos con ese filtro', 'No vehicles match')}</div>`;
  const n = $('#rf-libpanel .rf-libn'); if (n) n.textContent = String(list.length);
}
function paintLib() {
  const box = $('#rf-libpanel'); if (!box) return;
  box.classList.toggle('closed', !libOpen);
  if (!libOpen) {
    box.innerHTML = `<button class="rf-ghost rf-libtog" data-act="libpanel" aria-label="${L('Mostrar la biblioteca', 'Show library')}" title="${L('Mostrar la biblioteca', 'Show library')}"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button><span class="rf-libv">${L('Biblioteca de vehículos', 'Vehicle library')}</span>`;
    return;
  }
  const d = navData();
  const opt = (v, label, n) => `<option value="${esc(v)}"${S.cat === v ? ' selected' : ''}>${esc(label)} (${n})</option>`;
  const cats = opt('all', L('Todos los vehículos', 'All vehicles'), d.all) + opt('modified', L('Modificados', 'Modified'), d.modified) + d.cats.map(c => opt(c.v, c.label, c.n)).join('');
  box.innerHTML = `<div class="rf-libh"><b>${L('Biblioteca de vehículos', 'Vehicle library')}</b><span class="rf-libn"></span>` +
    `<button class="rf-ghost rf-libgrid" data-act="libgrid" aria-label="${L('Ver la biblioteca en cuadrícula', 'Show library as grid')}" title="${L('Ver en cuadrícula', 'Grid view')}">${ICON.nLib}</button>` +
    `<button class="rf-ghost rf-libtog" data-act="libpanel" aria-label="${L('Ocultar la biblioteca', 'Hide library')}" title="${L('Ocultar la biblioteca', 'Hide library')}"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button></div>` +
    `<label class="rf-search rf-libq">${ICON.search}<input id="rf-lq" value="${esc(S.q)}" placeholder="${L('Buscar vehículo…  (Ctrl+F)', 'Search vehicle…  (Ctrl+F)')}" aria-label="${L('Buscar vehículo', 'Search vehicle')}" autocomplete="off"></label>` +
    `<label class="rf-libcat"><span class="rf-sr-only">${L('Tipo de vehículo', 'Vehicle type')}</span><select id="rf-lcat">${cats}</select></label>` +
    `<div class="rf-liblist"></div>`;
  paintLibList();
  const list = box.querySelector('.rf-liblist'); list.scrollTop = libScroll;
  const cur = list.querySelector('.rf-libit.on');
  if (cur) { const a = cur.offsetTop - list.offsetTop, b = a + cur.offsetHeight; if (a < list.scrollTop || b > list.scrollTop + list.clientHeight) list.scrollTop = Math.max(0, a - list.clientHeight / 2 + cur.offsetHeight / 2); }
  list.addEventListener('scroll', () => { libScroll = list.scrollTop; }, { passive: true });
}

// ------------------------------------------------------------------ 7.0 · VISTAS E «IR A»
const VIEWS = [
  ['persp', 'Perspectiva 3D', '3D perspective', '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>'],
  ['iso', 'Isométrica', 'Isometric', '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/><path d="M8 5.3l8 4.4" opacity=".5"/>'],
  ['side', 'Lateral', 'Side', '<path d="M2 15V9h8l2-3h5v9"/><path d="M17 11h5v4"/><circle cx="6.5" cy="16.5" r="2"/><circle cx="17.5" cy="16.5" r="2"/>'],
  ['front', 'Frontal', 'Front', '<rect x="5" y="4" width="14" height="13" rx="1.5"/><path d="M5 10h14M8 20v-3M16 20v-3"/>'],
  ['rear', 'Trasera', 'Rear', '<rect x="5" y="4" width="14" height="13" rx="1.5"/><path d="M9 13h6M8 20v-3M16 20v-3"/>'],
  ['top', 'Superior', 'Top', '<rect x="7" y="2" width="10" height="20" rx="1.5"/><path d="M7 8h10"/><path d="M4 5v3M20 5v3M4 15v4M20 15v4"/>'],
  ['bottom', 'Inferior', 'Bottom', '<rect x="7" y="2" width="10" height="20" rx="1.5"/><path d="M12 5v14M9 9h6M9 15h6"/><path d="M4 5v3M20 5v3M4 15v4M20 15v4"/>'],
];
let view3d = 'persp'; try { const v = localStorage.getItem('rf.view3d'); if (VIEWS.some(x => x[0] === v)) view3d = v; } catch {}
let navxAxles = -1;
const vIcon = body => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
function setView3d(v) {
  if (!VIEWS.some(x => x[0] === v)) v = 'persp';
  view3d = v; try { localStorage.setItem('rf.view3d', v); } catch {}
  document.querySelectorAll('.rf-viewmenu.open').forEach(w => { w.classList.remove('open'); w.querySelector('[data-act=viewmenu]')?.setAttribute('aria-expanded', 'false'); });
  const vw = globalThis.__rfViewer; if (vw?.rfSetView) vw.rfSetView(v); else paintViewMenu();
}
function paintViewMenu() {
  const w = document.querySelector('#rf-view .rf-viewmenu'); if (!w) return;
  const cur = VIEWS.find(x => x[0] === view3d) || VIEWS[0];
  const b = w.querySelector('[data-act=viewmenu]');
  if (b) b.innerHTML = `${vIcon(cur[3])}<span>${esc(L(cur[1], cur[2]))}</span><svg class="ch" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>`;
  w.querySelectorAll('[data-act=view3d]').forEach(x => { const on = x.dataset.v === view3d; x.classList.toggle('on', on); x.setAttribute('aria-checked', String(on)); });
}
function paintNavx(host) {
  const vw = globalThis.__rfViewer;
  const tools = document.querySelector('#rf-view .drive-tools');
  let menu = document.querySelector('#rf-view .rf-viewmenu');
  if (!menu) {
    menu = document.createElement('div'); menu.className = 'rf-viewmenu';
    menu.innerHTML = `<button class="rf-vbtn" data-act="viewmenu" aria-haspopup="menu" aria-expanded="false" aria-label="${L('Vista', 'View')}"></button>` +
      `<div class="rf-vlist" role="menu" aria-label="${L('Vistas', 'Views')}">${VIEWS.map(x => `<button role="menuitemradio" data-act="view3d" data-v="${x[0]}" aria-checked="false">${vIcon(x[3])}<span>${esc(L(x[1], x[2]))}</span><svg class="ok" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg></button>`).join('')}</div>`;
  }
  if (tools && menu.parentElement !== tools) { const first = tools.querySelector('button, .drive-tools__actions, [class*=actions]'); tools.insertBefore(menu, first && first.parentElement === tools ? first : null); }
  else if (!tools && menu.parentElement !== host) host.appendChild(menu);
  paintViewMenu();
  const n = vw?.rfAxles ? vw.rfAxles().length : 0;
  let go = host.querySelector('.rf-goto');
  if (go && navxAxles === n) return;
  navxAxles = n;
  if (!go) { go = document.createElement('div'); go.className = 'rf-goto'; host.appendChild(go); }
  const chip = (v, label) => `<button data-act="goto" data-v="${v}">${esc(label)}</button>`;
  go.innerHTML = `<span>${L('Ir a:', 'Go to:')}</span>` + chip('all', L('Completo', 'Whole')) + chip('cab', L('Cabina', 'Cab')) +
    Array.from({ length: n }, (_, i) => chip('axle:' + i, L('Eje ', 'Axle ') + (i + 1))).join('') + chip('end', L('Final', 'Rear end'));
}

// ------------------------------------------------------------------ pintado general
// 6.0.3: historial propio para el botón «Atrás» (cabecera). Cada cambio de pantalla guarda la anterior.
const NAV_HIST = [];
const navKeyOf = (view, sel, cat) => view === 'ficha' ? 'ficha:' + sel : view === 'library' ? 'library:' + (cat ?? 'all') : view;
function navSnap() { return { view: S.view, sel: S.sel, cat: S.cat, scroll: $('#rf-main')?.scrollTop ?? 0 }; }
// Cierra el editor de ruedas (no modal) al salir de la ficha de ese vehículo. Si hay cambios sin aplicar, pregunta antes.
function wheelsOpen() { return !!(M && M.wheels); }
function wheelsPending() { // solo cuenta lo que cambia de verdad respecto a los valores del juego
  const ed = RFW.edits; if (!ed) return false;
  return Object.entries(ed).some(([k, d]) => {
    const c = RFW.saved.find(w => w.className === k)?.data;
    if (!d || !c) return !!d;
    return (d.radius > 0 && d.radius !== c.radius) || (d.width > 0 && d.width !== c.width) || (!!d.model && d.model !== c.model);
  });
}
function closeWheels() {
  if (M) M.wheels = false;
  RFW.edits = null;
  document.querySelectorAll('.rf-vue-modals .wheel-dialog[open]').forEach(d => { try { d.close(); } catch {} });
  syncViewer();
}
function go(view, extra = {}, opts = {}) {
  const sel = 'sel' in extra ? extra.sel : S.sel, cat = 'cat' in extra ? extra.cat : S.cat;
  if (wheelsOpen() && !(view === 'ficha' && sel === M.item)) {
    if (!opts.leaving && wheelsPending()) {
      ask(L('Cambios sin aplicar', 'Unapplied changes'), `<p>${esc(L('El editor de ruedas tiene cambios sin aplicar. ¿Salir y descartarlos?', 'The wheel editor has unapplied changes. Leave and discard them?'))}</p>`, L('Salir y descartar', 'Leave and discard'), L('Seguir editando', 'Keep editing'))
        .then(ok => { if (ok) go(view, extra, { ...opts, leaving: true }); });
      return;
    }
    closeWheels();
  }
  if (!opts.back && S.view && navKeyOf(S.view, S.sel, S.cat) !== navKeyOf(view, sel, cat)) { NAV_HIST.push(navSnap()); if (NAV_HIST.length > 60) NAV_HIST.shift(); }
  if (S.view === 'ficha' && view !== 'ficha') dropViewer();
  if (view === 'ficha' && sel) { try { localStorage.setItem('rf.lastSel', sel); } catch {} }
  Object.assign(S, { view, sortOpen: false }, extra); render.lastView = null; render();
  const mm = $('#rf-main'); if (mm) mm.scrollTop = opts.scroll ?? 0;
  if (view === 'mods') loadMods().then(() => S.view === 'mods' && render());
  if (view === 'recipe') loadRecipe().then(() => S.view === 'recipe' && render());
}
function navBack() {
  let snap = null;
  while (NAV_HIST.length && !snap) { const c = NAV_HIST.pop(); if (c.view !== 'ficha' || entryById(c.sel)) snap = c; }
  if (!snap) return;
  go(snap.view, { sel: snap.sel, cat: snap.cat }, { back: true, scroll: snap.scroll });
}
function render() {
  const root = $('#rf'); if (!root) return;
  const keepViewer = viewer && viewer.el.isConnected ? viewer.el : null;
  if (keepViewer) keepViewer.remove();
  const ae = document.activeElement; const focusId = ae && ae.id; const selS = ae && ae.selectionStart;
  const oldMain = $('#rf-main'); const keepScroll = oldMain && render.lastView === S.view && render.lastSel === S.sel ? oldMain.scrollTop : 0; const oldP = $('.rf-params'); const keepP = oldP && render.lastSel === S.sel ? oldP.scrollTop : 0;
  const lib = S.view === 'library';
  root.innerHTML = `<header class="rf-head" id="rf-head"></header><div class="rf-body">${S.view === 'library' ? `<nav class="rf-nav" id="rf-nav" aria-label="${L('Filtros', 'Filters')}"></nav>` : ''}<main class="rf-main rf-v-${S.view}" id="rf-main" style="${S.view === 'ficha' ? 'padding:0' : ''}"></main></div><footer class="rf-foot" id="rf-foot"></footer><div id="rf-ov"></div>`;
  paintHead(); paintNav(); paintFoot(); paintOverlays();
  const m = $('#rf-main');
  if (S.view === 'ficha' && entryById(S.sel)) renderFicha(m);
  else if (S.view === 'mods') renderMods(m);
  else if (S.view === 'recipe') renderRecipe(m);
  else if (S.view === 'saves') renderSaves(m);
  else if (S.view === 'settings') renderSettings(m);
  else { S.view = 'library'; renderLibrary(m); }
  { const eb = { recipe: L('MI TRABAJO', 'MY WORK'), mods: 'MODS', saves: L('JUEGO', 'GAME'), settings: 'ROADFORGE' }[S.view]; const h1 = m.querySelector('.rf-title h1'); if (eb && h1 && !m.querySelector('.rf-eyebrow')) h1.insertAdjacentHTML('beforebegin', `<div class="rf-eyebrow">${esc(eb)}</div>`); }
  render.lastView = S.view; render.lastSel = S.sel; const nm = $('#rf-main'); if (nm && keepScroll) nm.scrollTop = keepScroll; const np = $('.rf-params'); if (np && keepP) np.scrollTop = keepP;
  if (focusId) { const el = document.getElementById(focusId); if (el) { el.focus(); try { if (selS != null) el.setSelectionRange(selS, selS); } catch {} } }
  void lib;
}
function paintHead() {
  const h = $('#rf-head'); if (!h) return;
  const g = S.sand?.game, sa = S.sand;
  const sandTxt = !sa ? L('Arena infinita · F9', 'Infinite sand · F9') : sa.active ? (sa.patched ? L('Arena activa · F9', 'Sand on · F9') : L('Arena lista · F9', 'Sand ready · F9')) : L('Arena infinita · F9', 'Infinite sand · F9');
  const gameTxt = g ? L('RoadCraft abierto', 'RoadCraft running') : L('RoadCraft cerrado', 'RoadCraft closed');
  const rs = S.recipe?.status; const recWarn = !!S.recipe && (!rs?.pakExists || rs.changedSinceApply || (!rs.lastApplied && !S.recipe.vehicleMods?.length));
  const modsOn = (S.mods?.mods ?? []).filter(m => m.state === 'instalado').length;
  const tab = (v, label, icon, badge, on) => `<button class="rf-tabnav${on ? ' on' : ''}" data-act="${v === 'library' ? 'home' : 'go'}" data-v="${v}" title="${esc(label)}" ${on ? 'aria-current="page"' : ''}>${icon}<span>${esc(label)}</span>${badge ? `<em class="${badge[1] || ''}">${esc(badge[0])}</em>` : ''}</button>`;
  const back = `<button type="button" class="rf-hback" data-act="nav-back" ${NAV_HIST.length ? '' : 'disabled'} aria-label="${L('Volver a la pantalla anterior', 'Back to previous screen')}" title="${L('Atrás (Alt + ←)', 'Back (Alt + ←)')}"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg><span>${L('Atrás', 'Back')}</span></button>`;
  const html = `<button type="button" class="rf-brand" data-act="home" aria-label="${L('Roadforge · Biblioteca', 'Roadforge · Library')}" title="${L('Biblioteca', 'Library')}"><svg class="rf-mark" viewBox="0 0 76 36" aria-hidden="true" focusable="false"><defs><linearGradient id="gSteel" x1="0" y1="0" x2="0.25" y2="1"><stop offset="0" stop-color="#fbfcfd"/><stop offset=".30" stop-color="#c3cad1"/><stop offset=".48" stop-color="#7d868f"/><stop offset=".56" stop-color="#dfe4e9"/><stop offset=".80" stop-color="#9aa3ab"/><stop offset="1" stop-color="#565e66"/></linearGradient><linearGradient id="gGun" x1="0" y1="0" x2="0.25" y2="1"><stop offset="0" stop-color="#a7b0b8"/><stop offset=".35" stop-color="#5d666e"/><stop offset=".5" stop-color="#3a4046"/><stop offset=".58" stop-color="#7a838b"/><stop offset="1" stop-color="#262a2e"/></linearGradient><linearGradient id="gYel" x1="0" y1="0" x2="0.25" y2="1"><stop offset="0" stop-color="#fff2b8"/><stop offset=".28" stop-color="#ffc21a"/><stop offset=".48" stop-color="#c98400"/><stop offset=".57" stop-color="#ffd24a"/><stop offset=".82" stop-color="#e09a00"/><stop offset="1" stop-color="#8a5600"/></linearGradient><filter id="fE" x="-10%" y="-20%" width="120%" height="150%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.004 1.25" numOctaves="4" seed="7" result="n"/><feColorMatrix in="n" type="saturate" values="0" result="ng"/><feComposite in="SourceGraphic" in2="ng" operator="arithmetic" k1="0.88" k2="0.56" result="brushed"/><feTurbulence type="fractalNoise" baseFrequency="0.015 0.55" numOctaves="2" seed="23" result="sn"/><feColorMatrix in="sn" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 6 0 -3.4" result="sc"/><feComposite in="sc" in2="SourceAlpha" operator="in" result="sc2"/><feComponentTransfer in="sc2" result="scr"><feFuncA type="linear" slope="0.35"/></feComponentTransfer><feGaussianBlur in="SourceAlpha" stdDeviation="0.75" result="bump"/><feDiffuseLighting in="bump" surfaceScale="2.2" diffuseConstant="1.05" lighting-color="#fff" result="dif"><feDistantLight azimuth="235" elevation="52"/></feDiffuseLighting><feComposite in="brushed" in2="dif" operator="arithmetic" k1="1.15" result="shaded"/><feSpecularLighting in="bump" surfaceScale="2.6" specularConstant="1.0" specularExponent="22" lighting-color="#fff" result="sp"><feDistantLight azimuth="235" elevation="38"/></feSpecularLighting><feComposite in="sp" in2="SourceAlpha" operator="in" result="spIn"/><feComposite in="shaded" in2="spIn" operator="arithmetic" k2="1" k3="0.6" result="lit"/><feMorphology in="SourceAlpha" operator="erode" radius="0.45" result="er"/><feOffset in="er" dx="0.35" dy="0.45" result="erO"/><feComposite in="SourceAlpha" in2="erO" operator="out" result="edge"/><feFlood flood-color="#ffffff" flood-opacity="0.7"/><feComposite in2="edge" operator="in" result="edgeL"/><feMerge result="m"><feMergeNode in="lit"/><feMergeNode in="scr"/><feMergeNode in="edgeL"/></feMerge><feComposite in="m" in2="SourceAlpha" operator="in" result="mc"/><feDropShadow in="mc" dx="0.3" dy="1.5" stdDeviation="0.8" flood-color="#000" flood-opacity="0.85"/></filter></defs><path d="M6 2H40L46 8L39 20H29L44 36H32L17 21H16L9 33H0L13 12H23L20 16H34L38 10H14Z" fill="url(#gSteel)" filter="url(#fE)"/><path d="M48 2H76L70 10H53L49 16H66L60 23H47L42 31L37 25Z" fill="url(#gYel)" filter="url(#fE)"/></svg><div><div class="rf-word">ROAD<span>FORGE</span></div><div class="rf-ver">v${esc(String(S.version ?? '').replace(/\.0$/, ''))}</div></div></button>` +
    `<nav class="rf-tabsnav" aria-label="${L('Secciones', 'Sections')}">` +
      tab('library', L('Biblioteca', 'Library'), ICON.nLib, null, S.view === 'library' || S.view === 'ficha') +
      tab('recipe', L('Mis modificaciones', 'My modifications'), ICON.nMine, recWarn ? ['!', 'warn'] : null, S.view === 'recipe') +
      tab('mods', 'Mods', ICON.nMods, modsOn ? [String(modsOn), ''] : null, S.view === 'mods') +
      tab('saves', L('Partidas', 'Save games'), ICON.nSave, S.saves.length ? [String(S.saves.length), ''] : null, S.view === 'saves') +
    `</nav><div class="rf-spacer"></div>` +
    `<div class="rf-acts">` +
    // 7.6.0: «Lanzar RoadCraft» sustituye al indicador «RoadCraft cerrado/abierto»; el punto se pone verde con el juego abierto.
    `<button class="rf-pill rf-launch${g ? ' run' : ''}" data-act="${window.rfx?.trayLaunch ? 'rf-launch' : ''}" aria-pressed="${!!g}" title="${esc(g ? L('RoadCraft abierto · ciérralo para guardar cambios de vehículos', 'RoadCraft running · close it to save vehicle changes') : L('Abrir RoadCraft y pasar Roadforge a la bandeja', 'Open RoadCraft and send Roadforge to the tray'))}"><i></i><span class="rf-lbl">${esc(g ? L('RoadCraft abierto', 'RoadCraft running') : L('Lanzar RoadCraft', 'Launch RoadCraft'))}</span><span class="rf-sh">▶</span></button>` +
    `<button class="rf-pill ${sa?.active ? 'on' : ''}" data-act="sand" title="${esc(sandTxt)}"><i></i><span class="rf-lbl">${esc(sandTxt)}</span><span class="rf-sh">F9</span></button>` +
    (window.rfg ? `<button class="rf-pill ${S.gauges?.cfg?.enabled ? 'on' : ''}" data-act="gauges" title="${esc(L('Velocímetro y revoluciones en el juego', 'Speedometer and RPM in game'))}"><i></i><span class="rf-lbl">${esc(L('Velocímetro', 'Speedometer'))} · ${esc((S.gauges?.cfg?.key || 'F10'))}</span><span class="rf-sh">${esc((S.gauges?.cfg?.key || 'F10'))}</span></button>` : '') +
    (S.unlimited ? `<button class="rf-pill rf-unl" data-act="settings" title="${esc(L('Modo sin límites activo · se cambia en Ajustes', 'No-limits mode on · change it in Settings'))}"><i></i>${L('Sin límites', 'No limits')}</button>` : '') +
    `<div class="rf-langsw" role="group" aria-label="${L('Idioma', 'Language')}">${[['en', 'EN', 'English'], ['es', 'ES', 'Español']].map(([v, ab, nm]) => `<button type="button" class="${S.locale === v ? 'on' : ''}" data-act="lang" data-v="${v}" aria-pressed="${S.locale === v}" title="${nm}" lang="${v}">${ab}</button>`).join('')}</div>` +
    `<button class="rf-ghost rf-aa" data-act="aa" aria-label="${L('Tamaño del texto', 'Text size')}: ${esc(L(SCALES[scaleIdx][0], SCALES[scaleIdx][1]))}" title="${esc(L(SCALES[scaleIdx][0], SCALES[scaleIdx][1]))}">Aa</button>` +
    `<button class="rf-ghost${S.view === 'settings' ? ' on' : ''}" data-act="settings" aria-label="${L('Ajustes', 'Settings')}" title="${L('Ajustes', 'Settings')}">${ICON.gear}<span class="rf-lbl">${L('Ajustes', 'Settings')}</span></button></div>`;
  const full = back + html;
  if (h.dataset.html !== full) { h.innerHTML = full; h.dataset.html = full; }
  rfFitHead(h);
}
// 7.4.0 · si la barra no cabe, se compacta por niveles: iconos en las pestañas, píldoras cortas, sin logo...
function rfFitHead(h) {
  h = h || document.getElementById('rf-head'); if (!h || !h.isConnected) return;
  for (let lv = 0; lv <= 4; lv++) { h.dataset.fit = String(lv); if (h.scrollWidth <= h.clientWidth + 1) break; }
}
addEventListener('resize', () => { clearTimeout(rfFitHead.t); rfFitHead.t = setTimeout(() => rfFitHead(), 50); });
try { document.fonts?.ready?.then(() => rfFitHead()); } catch {}
function navData() {
  const es = libraryEntries();
  const cats = [['cat_SCOUT', 'catScout'], ['cat_CARGO', 'catCargo'], ['cat_LOGGING', 'catLogging'], ['cat_ROADWORKS', 'catRoadworks'], ['cat_CONSTRUCTION', 'catConstruction'], ['cat_CRANE', 'catCrane'], ['cat_SPECIAL', 'catSpecial'], ['cat_SAR_TRUCK', 'catSar'], ['cat_RUSTY', 'catRusty'], ['cat_NONE', 'catNone'], ['trailer', 'trailers'], ['ai', 'aiVehicles'], ['other', 'other']]
    .map(([v, k]) => ({ v, label: t(k), n: es.filter(e => inCat(e, v)).length })).filter(c => c.n > 0 || !['cat_NONE', 'other', 'ai'].includes(c.v));
  return { all: es.filter(e => !hide(e)).length, cats, modified: es.filter(e => e.modified || pending(e.id)).length };
}
function paintNav() {
  const n = $('#rf-nav'); if (!n) return;
  const d = navData();
  const on = (v, c) => (S.view === 'library' && S.cat === v) || c ? ' on' : '';
  const rs = S.recipe?.status; const recEm = !S.recipe ? ['', ''] : !rs?.pakExists ? [L('sin juego', 'no game'), 'warn'] : !rs.lastApplied ? [L('sin aplicar', 'not applied'), 'warn'] : rs.changedSinceApply ? [L('juego cambiado', 'game changed'), 'warn'] : [L('al día', 'up to date'), 'ok'];
  const modsOn = (S.mods?.mods ?? []).filter(m => m.state === 'instalado').length, modsBad = (S.mods?.mods ?? []).some(m => m.state === 'desaparecido');
  const sandOn = !!S.sand?.active, roadOn = S.road?.status === 'enabled' || S.road?.status === 'partial';
  const b = (act, v, label, em, cls, active) => `<button class="rf-nb${active ? ' on' : ''}" data-act="${act}" data-v="${esc(v)}" ${active ? 'aria-current="page"' : ''}>${esc(label)}<em class="${cls || ''}">${esc(em)}</em></button>`;
  n.innerHTML = `<div class="rf-navhead">${L('Filtros', 'Filters')}</div><div><h4>${L('VEHÍCULOS', 'VEHICLES')}</h4>${b('cat', 'all', L('Todos los vehículos', 'All vehicles'), d.all, '', on('all'))}${b('cat', 'modified', L('Modificados', 'Modified'), d.modified, '', on('modified'))}</div>` +
    `<div><h4>${L('POR TIPO', 'BY TYPE')}</h4>${d.cats.map(c => b('cat', c.v, c.label, c.n, '', on(c.v))).join('')}</div>` +
    `<div><h4>${L('HERRAMIENTAS', 'TOOLS')}</h4>${b('sand', '', L('Arena infinita', 'Infinite sand'), sandOn ? L('activa', 'on') : 'no', sandOn ? 'ok' : '', false)}${b('road', '', L('Carreteras libres', 'Free roads'), roadOn ? L('activas', 'on') : 'no', roadOn ? 'ok' : '', false)}${window.rfg ? b('gauges', '', L('Velocímetro', 'Speedometer'), S.gauges?.cfg?.enabled ? L('activo', 'on') : 'no', S.gauges?.cfg?.enabled ? 'ok' : '', false) : ''}</div>`;
}
function paintFoot() {
  const f = $('#rf-foot'); if (!f) return;
  const ip = S.scan?.installPath;
  const rs = S.recipe?.status; const pak = !rs ? '' : rs.changedSinceApply ? L(' · default_other.pak cambiado desde la última aplicación', ' · default_other.pak changed since last apply') : L(' · default_other.pak sin cambios externos', ' · default_other.pak without external changes');
  f.innerHTML = `<span title="${esc(ip || '')}">${L('Juego', 'Game')}: ${esc(ip || L('no encontrado', 'not found'))}${esc(pak)}</span><span>${L('Borradores guardados automáticamente', 'Drafts saved automatically')}</span>`;
}

// ------------------------------------------------------------------ BIBLIOTECA
const CHIPS = [['all', 'Todos', 'All'], ['new', 'Nuevos', 'New'], ['res', 'Restaurados', 'Restored'], ['rusty', 'Oxidados', 'Rusty'], ['mod', 'Modificados', 'Modified']];
const SORTS = [['az', 'A–Z', 'A–Z'], ['za', 'Z–A', 'Z–A'], ['mod', 'Modificados primero', 'Modified first'], ['cat', 'Por tipo', 'By type']];
function libList() {
  const q = S.q.trim().toLowerCase();
  let list = libraryEntries().filter(e => {
    const okc = S.cat === 'all' ? !hide(e) : S.cat === 'modified' ? (e.modified || pending(e.id)) : inCat(e, S.cat);
    if (!okc) return false;
    if (q && !`${e.name} ${splitName(e).title} ${e.internalName} ${e.relativePath} ${e.category}`.toLowerCase().includes(q)) return false;
    if (S.chip === 'all') return true;
    if (S.chip === 'mod') return e.modified || pending(e.id);
    return splitName(e).st === S.chip;
  });
  const nm = e => splitName(e).base.toLowerCase();
  list.sort((a, b) => S.sort === 'za' ? nm(b).localeCompare(nm(a)) : S.sort === 'mod' ? ((b.modified || pending(b.id)) - (a.modified || pending(a.id))) || nm(a).localeCompare(nm(b)) : S.sort === 'cat' ? String(a.category).localeCompare(String(b.category)) || nm(a).localeCompare(nm(b)) : nm(a).localeCompare(nm(b)));
  return list;
}
function catTitle() {
  if (S.cat === 'all') return L('Todos los vehículos', 'All vehicles');
  if (S.cat === 'modified') return L('Modificados', 'Modified');
  const c = navData().cats.find(c => c.v === S.cat); return c ? c.label : '';
}
function renderLibrary(m) {
  if (!S.scan) {
    m.innerHTML = S.scanning ? `<div class="rf-empty"><div class="rf-loader"></div>${L('Analizando los archivos del juego…', 'Scanning game files…')}</div>`
      : `<div class="rf-empty"><b>${L('No encuentro RoadCraft', 'RoadCraft not found')}</b>${esc(editorError(S.scanError))}<div style="margin-top:14px"><button class="rf-prim" data-act="choose-install">${L('Elegir carpeta del juego', 'Choose game folder')}</button></div></div>`;
    return;
  }
  const list = libList();
  const sortLbl = (SORTS.find(s => s[0] === S.sort) || SORTS[0]);
  const missing = Object.keys(D.entries).filter(id => pending(id) && !entryById(id));
  m.innerHTML = `<div class="rf-lhero"><div><h1>${L('El taller', 'The workshop')}</h1><div class="rf-sub2">${esc(catTitle())} · ${list.length} ${L('editables', 'editable')}${S.scanning ? ' · ' + L('analizando…', 'scanning…') : ''}</div></div><label class="rf-search rf-well">${ICON.search}<input id="rf-q" value="${esc(S.q)}" placeholder="${L('Buscar vehículo, tráiler o nombre interno…  (Ctrl+F)', 'Search vehicle, trailer or internal name…  (Ctrl+F)')}" aria-label="${L('Buscar', 'Search')}"></label></div>` + libKpis() + `<div class="rf-title rf-chiprow"><div class="rf-sub">${L('Último análisis', 'Last scan')} ${fmtTime(S.scan.scannedAt)}</div>` +
    `<div class="rf-row">${CHIPS.map(c => `<button class="rf-chip${S.chip === c[0] ? ' on' : ''}" data-act="chip" data-v="${c[0]}">${L(c[1], c[2])}</button>`).join('')}` +
    `<div class="rf-sortwrap"><button class="rf-ghost" data-act="sortmenu" aria-expanded="${S.sortOpen}">${L('Orden', 'Sort')}: ${L(sortLbl[1], sortLbl[2])} ▾</button>${S.sortOpen ? `<div class="rf-menu" role="menu">${SORTS.map(s => `<button role="menuitem" class="${S.sort === s[0] ? 'on' : ''}" data-act="sort" data-v="${s[0]}">${L(s[1], s[2])}</button>`).join('')}</div>` : ''}</div></div></div>` +
    (S.cat === 'ai' ? `<div class="rf-note">${esc(t('logisticsSectionHelp'))}</div>` : '') +
    (missing.length ? `<div class="rf-note">${esc(t('missingDraftHelp'))} (${missing.length}) <button class="rf-ghost" data-act="drop-missing">${esc(t('discardMissingDrafts'))}</button></div>` : '') +
    (S.scan.logisticsScanIncomplete ? `<div class="rf-note">${esc(t('logisticsScanIncomplete'))}</div>` : '') +
    (list.length ? `<div class="rf-grid">${list.map(card).join('')}</div>` : `<div class="rf-empty"><b>${L('No hay vehículos con ese filtro', 'No vehicles match')}</b>${L('Prueba con otra categoría o borra la búsqueda.', 'Try another category or clear the search.')}</div>`);
}
function libKpis() {
  const all = libraryEntries().filter(e => !hide(e)), mod = all.filter(e => e.modified || pending(e.id)).length;
  const modsOn = (S.mods?.mods ?? []).filter(m => m.state === 'instalado').length, f = all.length ? mod / all.length : 0;
  const k = (act, v, lab, big, cls, lab2, extra = '') => `<button class="rf-kpi rf-plate${extra ? ' rg' : ''}" data-act="${act}" data-v="${v}"><${extra ? 'div' : 'span'} class="kk"><span class="rf-lab">${esc(lab)}</span><b class="big ${cls}">${esc(big)}</b><span class="rf-lab2">${esc(lab2)}</span></${extra ? 'div' : 'span'}>${extra}</button>`;
  return `<div class="rf-kpis">` + k('cat', 'all', L('Vehículos editables', 'Editable vehicles'), SV_NUM(all.length), 'y', S.scan ? L('Último escaneo ', 'Last scan ') + fmtTime(S.scan.scannedAt) : '') +
    k('go', 'mods', L('Mods activos', 'Active mods'), String(modsOn), '', L('En Mis modificaciones', 'In My modifications')) +
    k('go', 'saves', L('Partidas', 'Save games'), String(S.saves.length), '', L('Detectadas', 'Detected')) +
    k('cat', 'modified', L('Modificados', 'Modified'), String(mod), 'o', L(`De ${all.length} vehículos`, `Of ${all.length} vehicles`), svRing(f, 'var(--y)', L('Modificados', 'Modified'), 'rf-lib-ring')) + `</div>`;
}
function card(e) {
  const sn = splitName(e), pc = pending(e.id), sc = savedChanges(e);
  const badge = pc ? `<span class="rf-badge p">● ${L('sin guardar', 'unsaved')}</span>` : (e.modified || sc) ? `<span class="rf-badge">● ${sc ? sc + ' ' + L(sc === 1 ? 'cambio' : 'cambios', sc === 1 ? 'change' : 'changes') : L('modificado', 'modified')}</span>` : '';
  const img = e.imageUrl ? `<img src="${esc(e.imageUrl)}" alt="${esc(sn.title)}" loading="lazy" decoding="async" data-noimg>` : ICON.truck;
  return `<button class="rf-card" data-act="open" data-v="${esc(e.id)}"><div class="ph"><i class="rf-stage" aria-hidden="true"></i>${img}${badge}</div><div class="tx"><div class="nm">${esc(sn.base)}</div><div class="tg"><span class="rf-tag">${esc(e.category || t(e.kind === 'trailer' ? 'trailer' : 'truck'))}</span>${sn.st ? `<span class="rf-tag ${stTag(sn.st)}">${esc(sn.stLabel)}</span>` : ''}${e.access?.control === 'shared' ? `<span class="rf-tag m">${esc(t('sharedRouteBadge'))}</span>` : ''}</div></div></button>`;
}

// ------------------------------------------------------------------ FICHA
function groupsOf(e) {
  const g = new Map(); for (const p of e.parameters) { if (p.id === 'infiniteSand' || p.id === 'rfSandMass') continue; if (!g.has(p.groupKey)) g.set(p.groupKey, []); g.get(p.groupKey).push(p); }
  return [...g.entries()].map(([key, params]) => ({ key, params }));
}
const curVal = (e, p) => { const d = D.entries[e.id]; return d && p.id in d.values ? d.values[p.id] : p.value; };
const changed = (e, p) => { const v = curVal(e, p); const o = p.original; if (o === undefined) return false; if (p.kind === 'number' || (p.kind ?? 'number') === 'number') { const a = num(v), b = num(o); return isFinite(a) && isFinite(b) ? !same(a, b) : String(v) !== String(o); } return !same(v, o); };
function renderFicha(m) {
  const e = entryById(S.sel); const d = draftOf(e); const sn = splitName(e);
  const groups = groupsOf(e); if (!groups.some(g => g.key === S.tab)) S.tab = groups[0]?.key;
  const vars = variantsOf(e); const sc = savedChanges(e);
  const ac = e.access || {};
  const sum = [ac.buyCost !== undefined ? `${L('Tienda', 'Shop')}: ${fmt(ac.buyCost)}` : '', ac.rankToUnlock !== undefined ? `${L('Rango', 'Rank')} ${ac.rankToUnlock}` : '', ac.control ? t('control_' + ac.control) : '', vars.length ? L(`Se aplica a ${vars.length + 1} variantes`, `Applies to ${vars.length + 1} variants`) : (e.sourceType === 'pak' ? 'default_other.pak' : '.bro')].filter(Boolean).join(' · ');
  const accessHelp = ac.control ? (ac.logistics?.length ? t(ac.control === 'shared' ? 'sharedRouteHelp' : 'aiRouteHelp') : ac.baseVariant ? t('unconfirmedBaseHelp') : t('accessConfigHelp')) : '';
  m.innerHTML = `<div class="rf-ficha"><div class="rf-fhead"><div><button class="rf-crumb rf-back" data-act="back">← ${L('Biblioteca', 'Library')}</button><span class="rf-crumb"><span> / ${esc(e.category || '')}</span></span>` +
    `<h1>${esc(sn.title)}</h1><div class="rf-row" id="rf-ftags" style="gap:6px"></div></div>` +
    `<details class="rf-info"><summary>${esc(sum)}</summary><p>${esc(t(e.sourceType === 'pak' ? 'pakSafeNotice' : 'safeNotice'))}</p>${accessHelp ? `<p>${esc(accessHelp)}</p>` : ''}` +
    (vars.length ? `<label><input type="checkbox" id="rf-variants" ${d.applyToVariants !== false ? 'checked' : ''}>${esc(t('applyToVariants'))}</label><p>${esc(t('variantEditHelp'))}</p><ul>${[e, ...vars].map(v => `<li>${esc(splitName(v).title)}</li>`).join('')}</ul>` : '') +
    (ac.logistics?.length ? `<p><b>${esc(t('logisticsEvidence'))}</b></p><ul>${ac.logistics.map(l => `<li>${esc(l.map)} · ${esc(t('logistics_' + l.role))}${l.cargoNames?.length ? ' · ' + esc(l.cargoNames.join(', ')) : ''}</li>`).join('')}</ul>` : '') + `</details></div>` +
    `<div class="rf-fbody rf-taller"><aside id="rf-libpanel" class="rf-libpanel${libOpen ? '' : ' closed'}" aria-label="${L('Biblioteca de vehículos', 'Vehicle library')}"></aside><section class="rf-left"><div id="rf-vslot"></div><div class="rf-btns"><button class="rf-ghost" data-act="dims" aria-pressed="${showDims}">${L('Cotas', 'Dimensions')}</button><button class="rf-ghost" data-act="reference" aria-pressed="${originalReference === 'edges'}">${L('Contorno original 3D', 'Original 3D outline')}</button><label class="rf-reference-color"><span class="rf-sr-only">${L('Color del contorno 3D','3D outline colour')}</span><select id="rf-reference-color">${referenceColorOptions()}</select></label><button class="rf-ghost rf-frame" data-act="frame">${L('Encuadrar','Fit vehicle')}</button>${S.paint ? `<button class="rf-ghost" data-act="preview-paint" aria-pressed="${!!S.useCompanyPaint}">${S.useCompanyPaint ? L('Pintura de empresa','Company paint') : L('Pintura de fábrica','Factory paint')}</button>` : ''}${e.sourceType === 'pak' ? `<button class="rf-wheels" data-act="wheels">${L('Ruedas y neumáticos', 'Wheels and tires')}</button>` : ''}<button class="rf-ghost" data-act="img">${L('Elegir imagen', 'Choose image')}</button><button class="rf-ghost" data-act="file">${L('Mostrar archivo', 'Show file')}</button></div></section>` +
    `<section class="rf-right" id="rf-fright"></section></div></div>`;
  placeViewer($('#rf-vslot'), e);
  paintFichaTags(e, sc); paintRight(e); paintLib();
}
function paintFichaTags(e) {
  const box = $('#rf-ftags'); if (!box) return; const sn = splitName(e); const sc = savedChanges(e);
  box.innerHTML = `<span class="rf-tag">${esc(e.category || '')}</span>${sn.st ? `<span class="rf-tag ${stTag(sn.st)}">${esc(sn.stLabel)}</span>` : ''}` +
    (S.mods?.mods?.some(mod => mod.state === 'instalado' && mod.vehicleBundle?.includes(e.id.split('::').at(-1))) ? `<span class="rf-tag y">${L('Mod de vehículo activo','Vehicle mod active')}</span>` : '') +
    (sc ? `<span class="rf-tag y">● ${sc} ${L(sc === 1 ? 'diferencia con el original' : 'diferencias con el original', sc === 1 ? 'difference from factory' : 'differences from factory')}</span>` : e.modified ? `<span class="rf-tag y">● ${esc(t('edited'))}</span>` : '') +
    (ac(e).variant === 'rusty' && !sn.st ? `<span class="rf-tag o">${esc(t('rustyVariant'))}</span>` : '') + `<span class="rf-tag m">${esc(e.internalName)}</span>`;
}
const ac = e => e.access || {};
function paintRight(e) {
  const box = $('#rf-fright'); if (!box) return; const op = box.querySelector('#rf-components'); const same = paintRight.tab === S.tab; const keep = op && same ? op.scrollTop : 0; const opp = box.querySelector('.rf-params'); const keepP = opp && same ? opp.scrollTop : 0; paintRight.tab = S.tab;
  const groups = groupsOf(e); const g = groups.find(g => g.key === S.tab);
  const d = draftOf(e); const conflicts = d.conflicts || [];
  const pc = pendingCount(e.id);
  const tabs = null;
  let extra = '';
  if (conflicts.length) extra += `<div class="rf-callout warn"><b>${esc(t('draftConflict'))}</b><span>${esc(t('draftConflictHelp'))}</span><button class="rf-ghost" data-act="discard">${esc(t('discardDraft'))}</button></div>`;
  if (S.tab === 'workEquipment' && e.parameters.some(p => ['sandCapacity', 'sandOperatingDistance'].includes(p.id))) {
    const on = S.road?.status === 'enabled';
    extra += `<div class="rf-callout"><div style="flex:1 1 260px"><b>${esc(t(on ? 'roadStatus_enabled' : 'protectedDumpZones'))}</b><div>${esc(t(on ? 'roadLimits' : 'protectedDumpZonesHelp'))}</div></div><button class="rf-ghost" data-act="road">${L('Carreteras libres', 'Free roads')}</button></div>`;
  }
  if (S.tab === 'gearbox' && e.parameters.some(p => /^rfGear\d+(Min|Max)$/.test(p.id))) {
    const on = gearLinkOn();
    extra += `<div class="rf-callout"><div style="flex:1 1 260px"><b>${L('Enlazar marchas', 'Link gears')}</b><div>${L('Al cambiar la velocidad mínima de una marcha, la máxima de la anterior toma el mismo valor, y al cambiar la máxima, la mínima de la siguiente. Desactívalo para editar cada marcha por separado.', 'Changing a gear’s minimum speed sets the previous gear’s maximum to the same value, and changing a maximum sets the next gear’s minimum. Turn it off to edit each gear separately.')}</div></div><button class="rf-chip${on ? ' on' : ''}" data-act="rf-gearlink" aria-pressed="${on}">${on ? L('Activado', 'On') : L('Desactivado', 'Off')}</button></div>`;
  }
  if (S.tab === 'suspension') {
    const ids = new Set(e.parameters.map(p => p.id));
    const front = ids.has('frontSuspensionHeight') || ids.has('axleFrontHeight') || ids.has('axleSharedHeight');
    const rear = ids.has('rearSuspensionHeight') || ids.has('axleRearHeight') || ids.has('axleSharedHeight');
    if (['axleMiddleHeight1','axleMiddleHeight2','axleMiddleRearHeight'].some(id => ids.has(id))) {
      extra += `<p class="rf-suspension-note">${L('El ajuste de los ejes centrales se guarda en el juego. El visor no simula su movimiento por separado.', 'Middle axle settings can be saved. The viewer does not simulate their movement separately.')}</p>`;
    }
    if (!front || !rear) {
      const note = !front && !rear
        ? L('Altura de suspensión sin campo compatible para este vehículo.', 'No compatible suspension height field for this vehicle.')
        : front
          ? L('Altura trasera sin campo compatible.', 'No compatible rear height field.')
          : L('Altura delantera sin campo compatible.', 'No compatible front height field.');
      extra += `<p class="rf-suspension-note">${note}</p>`;
    }
  }
  extra = rf8Callout(e) + extra;
  const rows = g ? g.params.map(p => paramRow(e, p)).join('') : `<div class="rf-empty">${esc(t('noParams'))}</div>`;
  box.innerHTML = `<div class="rf-inspector-title">${L('Inspector de parámetros', 'Parameter inspector')}</div><div id="rf-components" class="rf-acc">${groups.length ? groups.map(gr => { const c = gr.params.filter(p => changed(e, p)).length, on = gr.key === S.tab && !S.tabShut; return `<button class="rf-tab${on ? ' on' : ''}" aria-expanded="${on}" id="rf-tab-${esc(gr.key)}" data-act="tab" data-v="${esc(gr.key)}">${esc(t(gr.key))}${c ? `<b>${c}</b>` : ''}</button>` + (on ? `<div class="rf-params" id="rf-panel" role="region" aria-labelledby="rf-tab-${esc(gr.key)}">${extra}${rows}</div>` : ''); }).join('') : `<div class="rf-params">${rows}</div>`}</div>` +
    `<div class="rf-bar"><span class="s ${pc ? '' : 'm'}" id="rf-pc">${pc ? `● ${pc} ${L(pc === 1 ? 'cambio sin guardar' : 'cambios sin guardar', pc === 1 ? 'unsaved change' : 'unsaved changes')}` : L('Sin cambios pendientes', 'No pending changes')}</span>` +
    `<button class="rf-ghost" data-act="discard" ${pc || conflicts.length ? '' : 'disabled'}>${L('Descartar', 'Discard')}</button>` +
    `<button class="rf-ghost" data-act="restore" ${e.modified || savedChanges(e) || variantsOf(e).some(v => v.modified) ? '' : 'disabled'}>${L('Restaurar todo el original', 'Restore all original')}</button>` +
    `<button class="rf-prim" data-act="save" ${e.parameters.length && !conflicts.length ? '' : 'disabled'}>${L('Guardar cambios', 'Save changes')}</button></div>`;
  const nc = box.querySelector('#rf-components'); if (nc) nc.scrollTop = keep; const np = box.querySelector('.rf-params'); if (np) np.scrollTop = keepP; // 7.6.0 (#34): se guardaba de #rf-components y se devolvía a .rf-params
}
// ------------------------------------------------------------------ 8.0.0: descripciones claras del inspector
// Qué es cada ajuste, en qué unidad está y un dato práctico (autonomía, km/h de cada marcha…).
// Comprobado con los scripts del juego (prop_fuel_tank, truck_components, prop_truck_gearbox_controller).
const RF8_GEAR = /^gear(\d+)Speed$/;
const RF8_UNIT = {
  engineTorque: ['uds. del juego', 'game units'], fuelConsumption: ['L/s', 'L/s'], buyCost: ['$', '$'],
  highGearSpeed: ['giro', 'spin'], lowGearSpeed: ['giro', 'spin'], reverseGearSpeed: ['giro', 'spin'],
};
const RF8_LABEL = { // por labelKey
  brakesDelay: ['Retardo del freno', 'Brake delay'],
  frontSuspensionStrength: ['Dureza de la suspensión delantera', 'Front suspension stiffness'],
  rearSuspensionStrength: ['Dureza de la suspensión trasera', 'Rear suspension stiffness'],
  gearSwitchDelay: ['Espera antes de cambiar de marcha', 'Wait before shifting'],
  upperGearSwitchDelay: ['Espera antes de subir de marcha', 'Wait before upshifting'],
  downGearSwitchDelay: ['Espera antes de bajar de marcha', 'Wait before downshifting'],
  neutralGearSwitchDelay: ['Pausa al pasar por punto muerto', 'Pause through neutral'],
  highGearSpeed: ['Marcha alta (H) · giro de las ruedas', 'High gear (H) · wheel spin'],
  lowGearSpeed: ['Marcha baja (L) · giro de las ruedas', 'Low gear (L) · wheel spin'],
  reverseGearSpeed: ['Marcha atrás · giro de las ruedas', 'Reverse · wheel spin'],
  maxSteerSpeed: ['Velocidad de giro del volante', 'Steering wheel speed'],
  backSteerSpeed: ['Vuelta al centro de la dirección', 'Steering return to centre'],
  rollerWidth: ['Ancho de compactado', 'Compaction width'],
  fuelConsumption: ['Consumo de combustible', 'Fuel consumption'],
};
const RF8_HELP = {
  engineTorque: ['Empuje del motor, en unidades del juego (no son N·m reales). Más fuerza = sube mejor las cuestas y arrastra más carga, pero no aumenta la velocidad punta: eso lo dan las marchas.', 'Engine push, in game units (not real N·m). More = climbs and pulls heavier loads better, but it does not raise top speed: the gears do that.'],
  engineResponsiveness: ['Lo rápido que el motor sube de vueltas al acelerar. Más alto = reacciona antes; demasiado alto puede dar tirones.', 'How fast the engine revs up when you accelerate. Higher = reacts sooner; too high can make it jerky.'],
  brakesDelay: ['Segundos que tardan los frenos en apretar del todo. Menos = frena antes.', 'Seconds the brakes take to bite fully. Less = brakes sooner.'],
  fuelCapacity: ['Litros que caben en el depósito. Al empezar o comprar el vehículo viene lleno con esta cantidad.', 'Litres the tank holds. The vehicle starts or is bought with a full tank.'],
  fuelConsumption: ['Litros por segundo mientras pisas el acelerador (no es por cada 100 km). Con el motor encendido y sin acelerar gasta la mitad. La tracción total, la marcha atrás y la marcha baja lo multiplican.', 'Litres per second while you press the accelerator (not per 100 km). Idling with the engine on uses half. All-wheel drive, reverse and low gear multiply it.'],
  strength: ['Dureza del muelle (unidad del juego). Más dura = se hunde menos con carga, pero rebota más en los baches.', 'Spring stiffness (game unit). Stiffer = sinks less under load, but bounces more over bumps.'],
  damping: ['Frena el rebote del muelle. Más = se estabiliza antes después de un bache; demasiado = va rígido.', 'Slows the spring rebound. More = settles sooner after a bump; too much = rigid ride.'],
  height: ['Cuánto sube o baja la carrocería sobre estas ruedas, en metros. Negativo = más baja. Sirve para nivelar el vehículo si le pones ruedas más grandes.', 'How much the body rises or drops over these wheels, in metres. Negative = lower. Use it to level the vehicle with bigger wheels.'],
  gearSwitchDelay: ['Segundos que el cambio automático espera antes de bajar de marcha o de arrancar en 1ª. Si pasado ese tiempo todavía hace falta, cambia. Menos = cambia antes.', 'Seconds the automatic gearbox waits before shifting down or pulling away in 1st. If the shift is still needed after that, it happens. Less = shifts sooner.'],
  upperGearSwitchDelay: ['Segundos que espera antes de subir a la siguiente marcha (el juego añade un poco más en cada marcha). Menos = sube antes de marcha.', 'Seconds it waits before going up a gear (the game adds a little more for each gear). Less = upshifts sooner.'],
  downGearSwitchDelay: ['Segundos que espera antes de reducir cuando pierde velocidad. Menos = reduce antes en las cuestas.', 'Seconds it waits before shifting down when it slows. Less = shifts down sooner on hills.'],
  neutralGearSwitchDelay: ['Segundos sin fuerza al pasar por punto muerto, por ejemplo al cambiar de adelante a marcha atrás.', 'Seconds without drive when passing through neutral, e.g. from forward to reverse.'],
  clutchSwitchTime: ['Segundos que tarda el embrague en cada cambio de marcha; mientras, el motor no empuja. 0 = instantáneo.', 'Seconds the clutch takes on each shift; meanwhile the engine does not push. 0 = instant.'],
  gear: ['Lo rápido que pueden girar las ruedas en esta marcha (unidad del juego, no son km/h). Más alto = la marcha llega a más velocidad pero empuja menos. Cada marcha tiene que girar más que la anterior; para subir la velocidad de forma equilibrada, pulsa el mismo nivel (Poco, Medio o Alto) en todas las marchas.', 'How fast the wheels can spin in this gear (game unit, not km/h). Higher = the gear reaches more speed but pushes less. Each gear must spin faster than the previous one; to raise speed evenly, press the same level (Low, Medium or High) on every gear.'],
  highGearSpeed: ['Marcha fija que eliges en el juego con el modo «marcha alta»: el vehículo va siempre en esta marcha, sin cambios automáticos. Es el giro máximo de las ruedas (unidad del juego, no km/h).', 'Fixed gear you pick in game with "high gear" mode: the vehicle stays in this gear, with no automatic shifting. It is the maximum wheel spin (game unit, not km/h).'],
  lowGearSpeed: ['La reductora: marcha fija muy lenta y con mucha fuerza, para pendientes y barro. Gasta más combustible. Es el giro máximo de las ruedas (unidad del juego, no km/h).', 'The low range: a very slow, strong fixed gear for slopes and mud. It uses more fuel. It is the maximum wheel spin (game unit, not km/h).'],
  reverseGearSpeed: ['Giro máximo de las ruedas marcha atrás (unidad del juego, no km/h). Más alto = retrocede más rápido.', 'Maximum wheel spin in reverse (game unit, not km/h). Higher = reverses faster.'],
  maxSteerSpeed: ['Lo rápido que giran las ruedas cuando mueves la dirección (unidad del juego). Más = gira antes, pero es más nervioso a velocidad.', 'How fast the wheels turn when you steer (game unit). More = turns sooner, but twitchier at speed.'],
  backSteerSpeed: ['Lo rápido que la dirección vuelve sola al centro al soltarla. Solo actúa con el vehículo en marcha.', 'How fast the steering returns to centre when released. Only while the vehicle is moving.'],
  awdMode: ['Tracción total. «Siempre activo»: todos los ejes empujan siempre (gasta más combustible). «Controlado por el conductor»: la activas tú en el juego. «Siempre desactivado»: no se puede usar.', 'All-wheel drive. "Always on": every axle always pushes (uses more fuel). "Driver controlled": you switch it in game. "Always off": not available.'],
  difflockMode: ['Bloqueo del diferencial: las ruedas de cada eje giran a la vez para salir del barro, pero el vehículo gira peor. Mismas opciones que la tracción total.', 'Differential lock: the wheels on each axle turn together to get out of mud, but the vehicle turns worse. Same options as all-wheel drive.'],
  lowGearAvailable: ['Permite usar la marcha baja (L) en el juego.', 'Lets you use low gear (L) in game.'],
  buyCost: ['Precio en la tienda del juego, en dólares del juego.', 'Price in the game shop, in game dollars.'],
  dozerWidthRoller: ['Ancho de la franja que el rodillo alisa delante de él (asfalto sin compactar o arena). En las topadoras este mismo ajuste es el ancho de la pala.', 'Width of the strip the roller smooths in front of it (uncompacted asphalt or sand). On dozers this same setting is the blade width.'],
  dozerWidth: ['Ancho de la franja de terreno que alisa la pala, en metros.', 'Width of the ground strip the blade smooths, in metres.'],
  rollerWidth: ['Ancho de la franja de asfalto que deja terminada en cada pasada (cambia también las franjas delantera y trasera). El mod de la Arling 750R la sube de 4,3 a 5,5 m.', 'Width of the asphalt strip it leaves finished on each pass (front and rear strips change too). The Arling 750R mod raises it from 4.3 to 5.5 m.'],
  paverWidth: ['Ancho de la franja de asfalto que extiende la pavimentadora, en metros.', 'Width of the asphalt strip the paver lays, in metres.'],
  dumpWorkWidth: ['Ancho de la franja de arena que deja el volquete al descargar mientras avanza, en metros.', 'Width of the sand strip the dump truck leaves when unloading on the move, in metres.'],
  sandMaterialCheckRadius: ['Radio en el que comprueba que debajo hay arena válida antes de trabajar, en metros.', 'Radius in which it checks there is valid sand underneath before working, in metres.'],
};
const rf8L = a => a ? L(a[0], a[1]) : '';
function rf8Has(e, id) { return e.parameters.some(p => p.id === id); }
function rf8P(e, id) { return e.parameters.find(p => p.id === id); }
function rf8Cur(e, id) { const p = rf8P(e, id); return p ? numJS(curVal(e, p)) : NaN; }
function rf8Unit(p) { if (RF8_UNIT[p.id]) return rf8L(RF8_UNIT[p.id]); if (RF8_GEAR.test(p.id)) return L('giro', 'spin'); return p.unit || ''; }
function rf8Label(e, p) {
  const m = RF8_GEAR.exec(p.id); if (m) return L(`${m[1]}ª marcha · giro de las ruedas`, `Gear ${m[1]} · wheel spin`);
  if (p.id === 'dozerWidth') return rf8Has(e, 'rollerWidth') || rf8Has(e, 'rollerLevelBefore') ? L('Ancho de aplanado', 'Flattening width') : L('Ancho de la pala', 'Blade width');
  if (RF8_LABEL[p.labelKey]) return rf8L(RF8_LABEL[p.labelKey]);
  return t(p.labelKey);
}
function rf8Help(e, p) {
  if (RF8_GEAR.test(p.id)) return rf8L(RF8_HELP.gear);
  if (p.id === 'dozerWidth') return rf8L(rf8Has(e, 'rollerWidth') || rf8Has(e, 'rollerLevelBefore') ? RF8_HELP.dozerWidthRoller : RF8_HELP.dozerWidth);
  if (RF8_HELP[p.id]) return rf8L(RF8_HELP[p.id]);
  if (p.helpKey) return t(p.helpKey);
  if (/Strength$/.test(p.labelKey || '') || /Strength$/.test(p.id)) return rf8L(RF8_HELP.strength);
  if (/Damping$/.test(p.labelKey || '') || /Damping$/.test(p.id)) return rf8L(RF8_HELP.damping);
  if (/SuspensionHeight$/.test(p.labelKey || '') || /^axle\w*Height\d*$/.test(p.id)) return rf8L(RF8_HELP.height);
  return '';
}
function rf8Num(n, d = 1) { return Number(n).toLocaleString(S.locale === 'en' ? 'en-US' : 'es-ES', { maximumFractionDigits: d }); }
function rf8Time(sec) { return sec < 90 ? `${rf8Num(sec, 0)} s` : sec < 5400 ? `${rf8Num(sec / 60, 0)} min` : `${rf8Num(sec / 3600, 1)} h`; }
// Ventana de km/h del cambio automático para la marcha n (1, 2…). Si la velocidad de la marcha cambió y su rango no se tocó, el rango se escala igual que al guardar.
function rf8GearWin(e, n) {
  const ratio = k => { const p = rf8P(e, `gear${k}Speed`); if (!p) return 1; const b = numJS(p.value), c = numJS(curVal(e, p)); return isFinite(b) && isFinite(c) && b ? c / b : 1; };
  const val = (id, k) => { const p = rf8P(e, id); if (!p) return NaN; const c = numJS(curVal(e, p)), b = numJS(p.value); if (!isFinite(c)) return NaN; return changed(e, p) && !same(c, b) ? c : b * ratio(k); };
  const hi = val(`rfGear${n}Max`, n);
  const lo = n === 1 && !rf8Has(e, 'rfGear1Min') ? 0 : rf8Has(e, `rfGear${n}Min`) ? val(`rfGear${n}Min`, n - 1) : val(`rfGear${n - 1}Max`, n - 1);
  return [isFinite(lo) ? lo : 0, hi];
}
function rf8Prac(e, p) {
  const id = p.id;
  if (id === 'fuelCapacity' || id === 'fuelConsumption') {
    const cap = rf8Cur(e, 'fuelCapacity'), con = rf8Cur(e, 'fuelConsumption');
    if (!(con > 0)) return isFinite(con) ? L('En la práctica: este vehículo no gasta combustible.', 'In practice: this vehicle uses no fuel.') : '';
    const per = id === 'fuelConsumption' ? L(`${rf8Num(con * 60, 1)} L por minuto acelerando · `, `${rf8Num(con * 60, 1)} L per minute accelerating · `) : '';
    if (!(cap > 0)) return per ? L('En la práctica: ', 'In practice: ') + per.replace(/ · $/, '') : '';
    return L('En la práctica: ', 'In practice: ') + per + L(`depósito lleno para ≈ ${rf8Time(cap / con)} acelerando o ≈ ${rf8Time(cap / (con * 0.5))} al ralentí.`, `a full tank lasts ≈ ${rf8Time(cap / con)} accelerating or ≈ ${rf8Time(cap / (con * 0.5))} idling.`);
  }
  const g = RF8_GEAR.exec(id);
  if (g) {
    const n = Number(g[1]); if (!rf8Has(e, `rfGear${n}Max`)) return '';
    const [lo, hi] = rf8GearWin(e, n); if (!isFinite(hi)) return '';
    const last = !rf8Has(e, `gear${n + 1}Speed`);
    return L(`En la práctica: el cambio automático usa esta marcha de ${rf8Num(lo)} a ${rf8Num(hi)} km/h`, `In practice: the automatic gearbox uses this gear from ${rf8Num(lo)} to ${rf8Num(hi)} km/h`) + (last ? L(' · es el tope del velocímetro del juego.', ' · it is the top of the game speedometer.') : '.');
  }
  if (id === 'highGearSpeed') {
    let n = 1; while (rf8Has(e, `gear${n + 1}Speed`)) n++;
    const h = rf8Cur(e, id), top = rf8Cur(e, `gear${n}Speed`); if (!isFinite(h) || !isFinite(top)) return '';
    return h > top ? L(`En la práctica: más rápida que la última marcha automática (giro ${rf8Num(top, 3)}).`, `In practice: faster than the last automatic gear (spin ${rf8Num(top, 3)}).`) : L(`En la práctica: más lenta que la última marcha automática (giro ${rf8Num(top, 3)}).`, `In practice: slower than the last automatic gear (spin ${rf8Num(top, 3)}).`);
  }
  if (id === 'rollerWidth' && rf8Has(e, 'dozerWidth')) {
    const c = rf8Cur(e, 'rollerWidth'), f = rf8Cur(e, 'dozerWidth'); if (!isFinite(c) || !isFinite(f)) return '';
    return c + 1e-9 < f ? L('En la práctica: compacta menos ancho del que aplana; quedarán bordes sin terminar.', 'In practice: it compacts a narrower strip than it flattens; edges will stay unfinished.') : L('En la práctica: cubre todo lo que aplana.', 'In practice: it covers everything it flattens.');
  }
  return '';
}
function rf8RefreshPrac(e) { document.querySelectorAll('[data-prac]').forEach(el => { const p = rf8P(e, el.dataset.prac); if (p) el.textContent = rf8Prac(e, p); }); }
function rf8Callout(e) {
  const ids = new Set(e.parameters.map(p => p.id));
  if (S.tab === 'gearbox' && [...ids].some(id => RF8_GEAR.test(id) || id === 'highGearSpeed'))
    return `<div class="rf-callout rf8-note"><div style="flex:1 1 260px"><b>${L('Cómo funciona la caja de cambios', 'How the gearbox works')}</b><div>${L('El cambio automático usa las marchas 1ª, 2ª, 3ª… según la velocidad. La marcha alta (H) y la marcha baja (L) son marchas fijas que eliges tú en el juego. La «velocidad» de cada marcha es el giro máximo de las ruedas (unidad del juego), no km/h: los km/h que ves debajo de cada marcha son los del cambio automático.', 'The automatic gearbox uses gears 1, 2, 3… depending on speed. High gear (H) and low gear (L) are fixed gears you pick in game. Each gear "speed" is the maximum wheel spin (game unit), not km/h: the km/h under each gear are the automatic gearbox ones.')}</div></div></div>`;
  if (S.tab === 'suspension' && [...ids].some(id => /^axle/.test(id)))
    return `<div class="rf-callout rf8-note"><div style="flex:1 1 260px"><b>${L('Suspensión por eje', 'Per-axle suspension')}</b><div>${L('En este vehículo cada rueda está conectada a la suspensión de su eje, que es la que lee el juego. Roadforge solo muestra esa: la suspensión general delantera y trasera de otros vehículos no se aplica aquí.', 'On this vehicle each wheel is connected to its axle suspension, which is what the game reads. Roadforge only shows that one: the general front and rear suspension of other vehicles does not apply here.')}${ids.has('axleFrontHeight') && !ids.has('axleRearHeight') && !ids.has('rearSuspensionHeight') ? ' ' + L('Aquí todas las ruedas usan la del eje delantero, así que no hay una altura trasera aparte.', 'Here every wheel uses the front axle one, so there is no separate rear height.') : ''}</div></div></div>`;
  return '';
}
function pctLeft(v, lo, hi) { const x = (v - lo) / (hi - lo); return Math.max(0, Math.min(1, isFinite(x) ? x : 0)) * 100; }
function deltaTxt(e, p) {
  const v = num(curVal(e, p)), o = num(p.original); if (!changed(e, p)) return '';
  if (!isFinite(v) || !isFinite(o)) return L('cambiado', 'changed');
  // 8.0.0: diferencia en su unidad + porcentaje, p. ej. «+75 L (+25 %)»
  const u = rf8Unit(p), us = u && !['giro', 'spin', 'uds. del juego', 'game units'].includes(u) ? ' ' + u : '';
  const dv = v - o, abs = Math.abs(dv), dec = abs >= 100 ? 0 : abs >= 1 ? 2 : 4;
  const dtx = (dv > 0 ? '+' : '−') + Number(abs.toFixed(dec)).toLocaleString(S.locale === 'en' ? 'en-US' : 'es-ES', { maximumFractionDigits: dec }) + us;
  if (o === 0 || p.id === 'comHeight' || p.id === 'comLength' || p.id === 'comSide') return dtx;
  const pc = dv / Math.abs(o) * 100; const r = Math.abs(pc) >= 10 ? Math.round(pc) : Math.round(pc * 10) / 10;
  return dtx + ' (' + (r > 0 ? '+' : r < 0 ? '−' : '') + Math.abs(r).toLocaleString(S.locale === 'en' ? 'en-US' : 'es-ES') + ' %)';
}
function paramRow(e, p) {
  const kind = p.kind ?? 'number'; const v = curVal(e, p); const ch = changed(e, p);
  const label = esc(rf8Label(e, p)); const unit = rf8Unit(p);
  if (p.referenceMissing && isVehicleMod(e)) return `<article class="rf-prm"><div class="t"><b>${label}</b></div><div class="rf-help">${L('Mod de vehículo · sin ajuste de fábrica verificado', 'Vehicle mod · no verified factory setting')}</div></article>`;
  if (p.referenceMissing) return `<article class="rf-prm"><div class="t"><b>${label}</b></div><div class="rf-help">${L('Sin valor de fábrica en la referencia. Edición bloqueada.', 'No factory value in the reference. Editing is disabled.')}</div></article>`;
  const origTxt = kind === 'boolean' ? t(p.original ? 'enabled' : 'disabled') : kind === 'select' ? esc(t(p.options?.find(o => o.value === p.original)?.labelKey ?? String(p.original))) : `${fmt(p.original)}${unit ? ' ' + esc(unit) : ''}`;
  const head = `<div class="t"><b>${label}</b><div class="o">${L('Original', 'Original')} ${origTxt}<span class="d" data-delta>${esc(kind === 'number' ? deltaTxt(e, p) : ch ? L('cambiado', 'changed') : '')}</span>${`<button class="rf-rst" data-act="reset" data-v="${esc(p.id)}" aria-label="${L('Restaurar este valor', 'Restore this value')}" ${ch ? '' : 'hidden'}>↺ ${L('Original', 'Original')}</button>`}</div></div>`;
  let body = '';
  if (kind === 'number') {
    const [lo, hi] = rangeOf(p); const n = controlNum(v); const o = p.original;
    const shown = typeof v === 'number' ? controlFmt(v) : String(v ?? '');
    body = `<div class="v"><input class="rf-num${outside(n, p) ? ' bad' : overLimit(n, p) ? ' warn' : ''}" id="rf-p-${esc(p.id)}" data-p="${esc(p.id)}" value="${esc(shown)}" inputmode="decimal" autocomplete="off" aria-invalid="${outside(n, p)}" aria-label="${label}"><span class="rf-unit">${esc(unit)}</span>` +
      `<div class="rf-sl"><div class="tr"></div><div class="fi" style="width:${pctLeft(n, lo, hi)}%"></div>${isFinite(o) ? `<div class="og" title="${L('Original', 'Original')}" style="left:${pctLeft(o, lo, hi)}%"></div>` : ''}<input type="range" data-r="${esc(p.id)}" min="0" max="1000" step="1" value="${Math.round(pctLeft(n, lo, hi) * 10)}" ${lo === hi ? "disabled" : ""} aria-label="${label}"></div>` +
      (p.recommended ? `<div class="rf-pre">${[['low', 'Poco', 'Low'], ['medium', 'Medio', 'Medium'], ['high', 'Alto', 'High']].map(([k, es, en]) => `<button class="${same(num(v), numJS(p.recommended[k])) ? 'on' : ''}" data-act="preset" data-v="${esc(p.id)}" data-x="${esc(p.recommended[k])}" title="${controlFmt(p.recommended[k])}">${L(es, en)}</button>`).join('')}</div>` : '') + `</div>` +
      (p.id === 'sandOperatingDistance' ? `<div><button class="rf-ghost" data-act="preset" data-v="${esc(p.id)}" data-x="10000">${esc(t('wholeMapSand'))}</button></div>` : '') +
      `<div class="rf-rng">${p.minimum !== undefined && p.maximum !== undefined ? `${L(S.unlimited ? 'Recomendado' : 'Permitido', S.unlimited ? 'Recommended' : 'Allowed')}: ${controlFmt(p.minimum)} – ${controlFmt(p.maximum)}${unit ? ' ' + esc(unit) : ''}${S.unlimited ? ` · <span class="unl">${L('Sin límites: escribe cualquier valor en el campo', 'No limits: type any value in the field')}</span>` : ''}` : ''}${p.recommended ? `${p.minimum !== undefined ? ' · ' : ''}${L('Poco', 'Low')} ${controlFmt(p.recommended.low)} · ${L('Medio', 'Medium')} ${controlFmt(p.recommended.medium)} · ${L('Alto', 'High')} ${controlFmt(p.recommended.high)}` : ''}</div>`;
  } else if (kind === 'select') {
    body = `<div class="v"><select class="rf-sel" data-p="${esc(p.id)}" aria-label="${label}">${(p.options || []).map(o => `<option value="${esc(o.value)}" ${String(o.value) === String(v) ? 'selected' : ''}>${esc(t(o.labelKey))}</option>`).join('')}</select></div>`;
  } else {
    body = `<div class="v"><button class="rf-sw" role="switch" aria-checked="${!!v}" data-act="toggle" data-v="${esc(p.id)}" aria-label="${label}"><span></span></button><span>${esc(t(v ? 'enabled' : 'disabled'))}</span></div>`;
  }
  return `<article class="rf-prm${ch ? ' ch' : ''}" data-row="${esc(p.id)}">${head}${body}${kind === 'number' ? liftNote(e, p) : ''}${(() => { const h = rf8Help(e, p), pr = kind === 'number' ? rf8Prac(e, p) : ''; return (h ? `<div class="rf-help">${esc(h)}</div>` : '') + (pr || RF8_GEAR.test(p.id) || p.id === 'fuelCapacity' || p.id === 'fuelConsumption' || p.id === 'highGearSpeed' || p.id === 'rollerWidth' ? `<div class="rf8-prac" data-prac="${esc(p.id)}">${esc(pr)}</div>` : ''); })()}</article>`;
}
// 7.6.0 (issue #35): «Enlazar marchas»: la mínima de una marcha y la máxima de la anterior van juntas.
function gearLinkOn() { try { return localStorage.getItem('rf.gearLink') !== '0'; } catch { return true; } }
function gearPartner(e, id) {
  const m = /^rfGear(\d+)(Min|Max)$/.exec(id); if (!m) return null;
  const n = Number(m[1]), pid = m[2] === 'Min' ? `rfGear${n - 1}Max` : `rfGear${n + 1}Min`;
  return e.parameters.some(x => x.id === pid) ? pid : null;
}
function setParam(id, value, { full = false, noLink = false } = {}) {
  const e = entryById(S.sel); if (!e) return; const d = draftOf(e); d.values[id] = value;
  const pid = !noLink && gearLinkOn() ? gearPartner(e, id) : null; if (pid) d.values[pid] = value;
  saveDrafts(); queueMicrotask(syncViewer);
  if (full) { paintRight(e); return; }
  if (pid) { setParam(pid, value, { noLink: true }); const pi = document.getElementById('rf-p-' + pid); if (pi && document.activeElement !== pi) pi.value = typeof value === 'number' ? controlFmt(value) : String(value ?? ''); }
  // actualización parcial (sin perder el foco del campo)
  const p = e.parameters.find(x => x.id === id); const row = document.querySelector(`[data-row="${CSS.escape(id)}"]`); if (!p || !row) { paintRight(e); return; }
  const ch = changed(e, p); row.classList.toggle('ch', ch);
  const dl = row.querySelector('[data-delta]'); if (dl) dl.textContent = deltaTxt(e, p); rf8RefreshPrac(e);
  const rb = row.querySelector('.rf-rst'); if (rb) rb.hidden = !ch;
  const [lo, hi] = rangeOf(p); const n = num(value);
  const fi = row.querySelector('.fi'); if (fi && isFinite(n)) fi.style.width = pctLeft(n, lo, hi) + '%';
  const r = row.querySelector('input[type=range]'); if (r && isFinite(n) && document.activeElement !== r) r.value = Math.round(pctLeft(n, lo, hi) * 10);
  const inp = row.querySelector('.rf-num'); if (inp) { const cn = controlNum(value), invalid = outside(cn, p); inp.classList.toggle('bad', invalid); inp.classList.toggle('warn', !invalid && overLimit(cn, p)); inp.setAttribute('aria-invalid', String(invalid)); }
  row.querySelectorAll('.rf-pre button').forEach(b => b.classList.toggle('on', same(n, numJS(b.dataset.x))));
  const g = groupsOf(e).find(g => g.key === S.tab); const tab = document.querySelector('.rf-tab.on');
  if (g && tab) { const c = g.params.filter(x => changed(e, x)).length; tab.innerHTML = `${esc(t(g.key))}${c ? `<b>${c}</b>` : ''}`; }
  const pc = pendingCount(e.id); const s = $('#rf-pc');
  if (s) { s.className = 's' + (pc ? '' : ' m'); s.textContent = pc ? `● ${pc} ${L(pc === 1 ? 'cambio sin guardar' : 'cambios sin guardar', pc === 1 ? 'unsaved change' : 'unsaved changes')}` : L('Sin cambios pendientes', 'No pending changes'); }
  const bar = document.querySelector('.rf-bar'); if (bar) bar.querySelector('[data-act=discard]').disabled = !pc && !(d.conflicts || []).length;
}
async function saveEntry() {
  const e = entryById(S.sel); if (!e || S.busy) return; const d = draftOf(e);
  if ((d.conflicts || []).length) return;
  try {
    const vals = Object.fromEntries(Object.entries(d.values).filter(([k, v]) => k !== 'infiniteSand' && !same(v, d.baseline[k])));
    for (const [k, v] of Object.entries(vals)) {
      const p = e.parameters.find(x => x.id === k); if (!p || p.referenceMissing) throw new Error(L('No hay valor de fábrica verificado para este ajuste.', 'No verified factory value for this setting.'));
      if ((p.kind ?? 'number') !== 'number') continue;
      const n = controlNum(v); if (!isFinite(n)) throw new Error(L(`Escribe un número válido en «${t(p.labelKey)}». Puedes usar coma o punto (por ejemplo 6,5).`, `Enter a valid number in “${t(p.labelKey)}”.`));
      if (!S.unlimited && (n < (p.minimum ?? -Infinity) || n > (p.maximum ?? Infinity))) throw new Error(L(`«${t(p.labelKey)}» debe estar entre ${controlFmt(p.minimum)} y ${controlFmt(p.maximum)}. Has puesto ${controlFmt(n)}.`, `“${t(p.labelKey)}” must be between ${controlFmt(p.minimum)} and ${controlFmt(p.maximum)}.`));
      vals[k] = n; d.values[k] = n;
    }
    busy(L('Guardando…', 'Saving…'));
    const r = await RC().save({ filePath: e.id, values: vals, applyToVariants: d.applyToVariants !== false });
    if (!r.ok) throw new Error(r.message);
    delete D.entries[e.id]; saveDrafts();
    applyScan(await RC().scan());
    toast('success', `${t('successSaved')} ${r.affectedIds?.length ?? 1} ${t('variantsUpdated')}`);
    loadRecipe();
  } catch (err) { fail(err); } finally { busy(null); render(); }
}
// 7.4.0 · restaurar con los valores de fábrica que Roadforge guarda de cada vehículo (sin buscar archivos)
function factoryChanges(x) { return (x?.parameters || []).filter(p => p.id !== 'infiniteSand' && !p.referenceMissing && p.original !== undefined && !same(p.value, p.original)); }
async function restoreStored(list) {
  let n = 0;
  for (const x of list) {
    const ps = factoryChanges(x); if (!ps.length) continue;
    const r = await RC().save({ filePath: x.id, values: Object.fromEntries(ps.map(p => [p.id, p.original])), applyToVariants: false });
    if (!r.ok) throw new Error(r.message);
    n += ps.length;
  }
  return n;
}
function restoreAskHtml(n) {
  return `<p>${esc(L(`Se devolverán ${n} ${n === 1 ? 'ajuste' : 'ajustes'} a su valor de fábrica, que Roadforge tiene guardado. No hace falta elegir ningún archivo.`, `${n} ${n === 1 ? 'setting' : 'settings'} will go back to the factory value stored in Roadforge. No file needs to be chosen.`))}</p>` +
    `<p class="rf-small">${esc(L('Cierra RoadCraft antes. Se hace copia de seguridad del paquete del juego. Las ruedas cambiadas tienen su propio botón «Restaurar ruedas originales».', 'Close RoadCraft first. The game package is backed up first. Changed wheels have their own “Restore original wheels” button.'))}</p>`;
}
async function restoreEntry() {
  const e = entryById(S.sel);
  if (!e || S.busy) return;
  const draft = draftOf(e);
  const targets = draft.applyToVariants === false ? [e] : [e, ...variantsOf(e)];
  const n = targets.reduce((sum, x) => sum + factoryChanges(x).length, 0);
  if (n && !await ask(L('Restaurar todo el original', 'Restore all original'), restoreAskHtml(n), L('Restaurar', 'Restore'))) return;
  try {
    if (n) busy(L('Restaurando valores de fábrica…', 'Restoring factory values…'));
    await restoreStored(targets);
    for (const entry of targets) delete D.entries[entry.id];
    saveDrafts();
    if (n) applyScan(await RC().scan());
    toast('success', t('successRestored'));
    loadRecipe();
  } catch (err) { fail(err); } finally { busy(null); render(); }
}

// ------------------------------------------------------------------ MODS
function rfName(n) { n = String(n || ''); const r = n.match(/^(.*?)\s+(\d{1,6})\s+([\d.]+)\s+\d{4}-\d\d-\d\dT\S+(?:\s+\S+)?$/); if (!r) return { t: n, v: '', id: '' }; return { t: r[1].replace(/([a-z])([A-Z])/g, '$1 $2').trim(), id: r[2], v: r[3] }; }
const ini = s => (s.match(/\b[A-Za-z0-9]/g) || ['M']).slice(0, 2).join('').toUpperCase();
function renderMods(m) {
  const st = S.mods; const mods = st?.mods ?? []; const dis = S.modsDisabled || [];
  const otherContent = entries().filter(e => e.sourceType === 'bro' && !libraryEntries().includes(e));
  const otherContentHtml = otherContent.length ? `<div class="rf-box"><h3>${L('Otros mods detectados', 'Other detected mods')}</h3><ul>${otherContent.map(e => `<li>${esc(e.name)} <span class="rf-small">${esc(e.category)}</span></li>`).join('')}</ul></div>` : '';
  const inst = mods.filter(x => x.state === 'instalado').length; const gone = mods.filter(x => x.state === 'desaparecido').length;
  const sub = !st ? L('Cargando…', 'Loading…') : !st.gameDir ? L('No encuentro RoadCraft. Elige su carpeta en Ajustes.', 'RoadCraft not found. Choose its folder in Settings.') :
    `${L('Instala mods de Nexus sin perder tus modificaciones.', 'Install Nexus mods without losing your modifications.')} ${mods.length} ${L('instalados', 'installed')} · ${dis.length} ${L('importados sin activar', 'imported, disabled')} · ${inst} ${L(inst === 1 ? 'activo' : 'activos', 'active')}${gone ? ' · ' + gone + ' ' + L('quitados por el juego', 'removed by the game') : ' · ' + L('sin choques', 'no conflicts')}`;
  const where = x => x.injects && !x.touchesOther && x.count === x.injects ? L('Dentro de default_other.pak', 'Inside default_other.pak') : x.injects || x.touchesOther ? L('Archivos del juego + default_other.pak', 'Game files + default_other.pak') : L('Archivos del juego', 'Game files');
  const row = (x, off) => {
    const n = rfName(x.name); const on = !off && x.state === 'instalado'; const goneX = !off && x.state === 'desaparecido';
    return `<div class="rf-mod${off ? ' off' : ''}"><div class="rf-ini">${esc(ini(n.t))}</div><div class="tx"><div class="nm"><b>${esc(n.t)}</b><span>${n.v ? 'v' + esc(n.v) : ''}${n.id ? ' · Nexus #' + esc(n.id) : ''}</span></div>` +
      `<div class="ds">${x.count ?? '?'} ${L('archivos', 'files')}${x.vehicleBundle && off ? ' · ' + L('Listo para activar', 'Ready to enable') : ''}${x.size ? ' · ' + mb(x.size) : ''}${x.touchesOther && !x.vehicleBundle ? ' · ' + L('cambia el archivo de vehículos; tus modificaciones se vuelven a aplicar encima', 'changes the vehicle file; your modifications are re-applied on top') : ''}</div>` +
      (goneX ? `<div class="ds" style="color:#f3c66b">${L('El juego se actualizó o Steam verificó los archivos y quitó el mod. Cuando el autor saque versión nueva, vuelve a instalarlo.', 'The game was updated or Steam verified files and removed the mod.')}</div>` : '') +
      `<div class="rf-row" style="gap:6px;margin-top:8px"><span class="rf-tag">${esc(where(x))}</span><span class="rf-tag">${off ? L('Desactivado', 'Disabled') + ' ' + fmtDay(x.disabledAt) : L('Instalado', 'Installed') + ' ' + fmtDay(x.installed)}</span>${goneX ? `<span class="rf-tag o">${L('Ya no está', 'Gone')}</span>` : off ? '' : `<span class="rf-tag g">${L('Sin choques', 'No conflicts')}</span>`}</div></div>` +
      (goneX ? '' : `<div class="rf-swl"><button class="rf-sw" role="switch" aria-checked="${on}" aria-label="${L('Activar', 'Enable')} ${esc(n.t)}" data-act="${off ? 'mod-on' : 'mod-off'}" data-v="${esc(x.id || x.key)}"><span></span></button>${on ? L('Activo', 'Active') : L('Desactivado', 'Disabled')}</div>`) +
      `<div class="rf-row" style="gap:6px">${n.id ? `<button class="rf-ghost" data-act="nexus" data-v="${esc(n.id)}">${L('Ver en Nexus', 'View on Nexus')}</button>` : ''}${goneX ? `<button class="rf-ghost" data-act="mod-forget" data-v="${esc(x.id)}">${L('Quitar de la lista', 'Remove from list')}</button>` : off ? `<button class="rf-ghost" data-act="mod-drop" data-v="${esc(x.key)}">${L('Quitar', 'Remove')}</button>` : `<button class="rf-ghost" data-act="mod-un" data-v="${esc(x.id)}">${L('Desinstalar', 'Uninstall')}</button>`}</div></div>`;
  };
  const p = S.modPreview;
  const vehiclePreview = p?.vehicleBundle;
  const prev = vehiclePreview ? `<div class="rf-box"><h3>${esc(p.name)}</h3><p>${p.files} ${L('archivos de vehículo', 'vehicle files')} · ${esc(p.sizeText)}</p><p>${L('Se guarda desactivado. Después puedes activarlo con copia de seguridad del PAK.', 'Saved disabled. You can then enable it with a PAK backup.')}</p><div class="rf-row"><button class="rf-prim" data-act="mod-import-vehicle">${L('Importar desactivado', 'Import disabled')}</button><button class="rf-ghost" data-act="mod-cancel">${L('Cancelar', 'Cancel')}</button></div></div>` : p ? `<div class="rf-box"><h3>${esc(rfName(p.name).t)}</h3><ul>${p.files ? `<li>${p.files} ${L('archivos', 'files')} (${esc(p.sizeText)})</li><li>${p.replaced.length} ${L('reemplazan archivos del juego', 'replace game files')}</li><li>${p.newFiles} ${L('archivos nuevos', 'new files')}</li>` : ''}` +
    `${(p.injects || []).length ? `<li><b>${L('Añade', 'Adds')} ${p.injects.length} ${L('archivo(s) dentro de', 'file(s) inside')} ${esc([...new Set(p.injects.map(i => i.pak))].join(', '))}</b>: ${L('el paso que el autor pide hacer con 7-Zip lo hace Roadforge solo.', 'Roadforge does the 7-Zip step for you.')}${p.injects.some(i => !i.found) ? ` <span style="color:#f19a9a">${L('No encuentro ese archivo en el juego.', 'File not found in the game.')}</span>` : ''}</li>` : ''}` +
    `${p.touchesOther && !(p.injects || []).length ? `<li>${L('Cambia el archivo de vehículos (default_other.pak): después se vuelven a aplicar tus modificaciones encima.', 'Changes default_other.pak: your modifications are re-applied afterwards.')}</li>` : ''}</ul>` +
    `${p.clashes.length ? `<p style="color:#f19a9a">${L('Choca con', 'Conflicts with')} <b>${esc(p.clashes.join(', '))}</b>. ${L('Desinstálalo antes.', 'Uninstall it first.')}</p>` : p.sameName ? `<p style="color:#f3c66b">${L('Ya tienes instalado un mod con este nombre.', 'A mod with this name is already installed.')}</p>` : ''}` +
    `<div class="rf-row" style="margin-top:10px"><button class="rf-prim" data-act="mod-install" ${p.clashes.length ? 'disabled' : ''}>${L('Instalar', 'Install')}</button><button class="rf-ghost" data-act="mod-cancel">${L('Cancelar', 'Cancel')}</button></div></div>` : '';
  m.innerHTML = `<div class="rf-stack"><div class="rf-title" style="margin:0"><div><h1>Mods</h1><div class="rf-sub">${esc(sub)}</div></div><div class="rf-row"><button class="rf-ghost" data-act="mods-folder">${L('Abrir copias de seguridad', 'Open backups')}</button><button class="rf-ghost" data-act="mods-game">${L('Abrir carpeta del juego', 'Open game folder')}</button></div></div>` +
    `<div class="rf-drop" id="rf-drop">${ICON.down}<div class="tx"><b>${L('Suelta aquí el .zip del mod', 'Drop the mod .zip here')}</b><div>${L('Tal como lo descargas de Nexus, sin descomprimir. Sirve para mods con carpeta «root» y para los que van dentro de default_other.pak.', 'As downloaded from Nexus, without unzipping.')}</div></div><button class="rf-prim" style="height:42px;padding:0 20px" data-act="mod-pick">${L('Elegir .zip…', 'Choose .zip…')}</button></div>` +
    prev + (S.modResult || '') + otherContentHtml +
    `<div style="display:flex;flex-direction:column;gap:10px"><div style="display:flex;justify-content:space-between;align-items:center"><h2 style="font-size:17px">${L('Mods guardados', 'Saved mods')}</h2><span class="rf-small">${L('Ordenar: último instalado', 'Sort: last installed')}</span></div>` +
    ([...mods].reverse().map(x => row(x, false)).join('') + dis.slice().reverse().map(x => row(x, true)).join('') || `<p class="rf-sub">${L('Todavía no has instalado ningún mod desde aquí.', 'No mods installed from here yet.')}</p>`) + `</div>` +
    `<div class="rf-info2">${ICON.info}<div>${L('Antes de instalar se guarda una copia de lo que el mod sustituye. Al desactivar un mod completo de vehículo se recuperan los archivos anteriores de ese vehículo. La receta se conserva. Al desactivar se guarda una copia del ZIP para volver a activarlo.', 'A backup is made before installing. Disabling a complete vehicle mod restores that vehicle’s previous files. The recipe is kept. Disabling keeps a copy of the ZIP for reactivation.')}</div></div></div>`;
}
function modResult(d, title) {
  let h = `<div class="rf-box ok"><h3 style="color:#8fdca5">${esc(title)}</h3><ul>`;
  if(d.backup) h += `<li>${L('Copia verificada', 'Verified backup')} · ${esc(d.backup)}</li>`;
  if (d.files != null) h += `<li>${d.files} ${L('archivos colocados', 'files placed')} (${d.replaced} ${L('reemplazados, con copia de seguridad', 'replaced, with backup')}).</li>`;
  if (d.recipe) { if (d.recipe.ok) { const s = d.recipe.summary; h += `<li>${L('Tus modificaciones', 'Your modifications')}: ${s.aplicado} ${L('aplicadas de nuevo', 're-applied')}, ${s['ya-estaba']} ${L('ya estaban', 'already there')}${s.otros ? `, <b style="color:#f3c66b">${s.otros} ${L('no se pudieron aplicar', 'could not be applied')}</b>` : ''}.</li>`; } else h += `<li style="color:#f19a9a">${L('No se pudieron volver a aplicar tus modificaciones', 'Could not re-apply your modifications')}: ${esc(d.recipe.message)}.</li>`; }
  const ov = d.overlaps || { files: [], leaves: [] };
  if (ov.files?.length) h += `<li style="color:#f3c66b">${L('El mod también cambia', 'The mod also changes')} ${ov.files.length} ${L('archivo(s) que tú modificaste. Se han mantenido sus cambios y los tuyos.', 'file(s) you modified. Both sets of changes were kept.')}</li>`;
  if (ov.leaves?.length) h += ov.leaves.slice(0, 12).map(o => `<li>${esc(o.veh)} · ${esc(o.path)}: mod ${esc(o.mod)} → ${L('tuyo', 'yours')} ${esc(o.tuyo)}</li>`).join('');
  return h + `</ul><p class="rf-small">${L('Ya puedes abrir el juego.', 'You can start the game now.')}</p></div>`;
}
async function modOp(fn, text, title) {
  busy(text, 0); S.modResult = '';
  try { const r = await fn(); if (!r.ok) throw new Error(r.message); if (r.data) S.modResult = modResult(r.data, title(r.data)); if (r.data?.vehicleBundle) await scan(); return r.data; }
  catch (e) { S.modResult = `<div class="rf-box err">${esc(e.message || e)}</div>`; }
  finally { busy(null); await loadMods(); loadRecipe(); render(); }
}
async function modPreviewPath(p) { const r = await MODS().preview(p); if (!r.ok) { S.modResult = `<div class="rf-box err">${esc(r.message)}</div>`; S.modPreview = null; } else S.modPreview = r.data; render(); }

// ------------------------------------------------------------------ MIS MODIFICACIONES
function recipeGroups() {
  const gs = (S.recipe?.groups ?? []).map(g => {
    const it = g.items; const modI = it.some(i => /mod integrado|integrated mod/i.test(i.veh || g.name));
    const kind = modI ? 'm' : it.some(i => i.group) ? 'r' : 'v';
    return { ...g, kind };
  });
  const q = S.recipeQ.trim().toLowerCase();
  return gs.filter(g => S.recipeChip === 'all' || g.kind === S.recipeChip).map(g => ({ ...g, shown: g.items.filter(i => !q || (g.name + ' ' + (g.displayName || '') + ' ' + i.label).toLowerCase().includes(q)) })).filter(g => g.shown.length);
}
function splitLabel(it) { const i = it.label.lastIndexOf(': '); return i > 0 ? [it.label.slice(0, i), it.label.slice(i + 2)] : [it.label, '']; }
const fmtRaw = s => { const n = numJS(String(s ?? '').replace(/^"|"$/g, '')); return isFinite(n) && /^-?[\d.]+$/.test(String(s).trim()) ? fmt(n) : String(s ?? '').replace(/^"|"$/g, ''); };
// 8.0.0 (issue #42): cisterna de combustible de la tienda (capacidad, infinita y precios en todas las tiendas).
async function openCistern() {
  if (!window.rfx?.cisternGet || document.querySelector('.rf8-cis')) return;
  let r; try { r = await window.rfx.cisternGet(); } catch (e) { return fail(e); }
  if (!r?.ok) return fail(r?.message);
  const c = r.data, f = c.factory || {};
  const m = document.createElement('div'); m.className = 'rf-modal rf8-cis'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
  const n = x => Number(x).toLocaleString(S.locale === 'en' ? 'en-US' : 'es-ES');
  const pr = () => { const cap = Number(m.querySelector('#rf8-cap').value) || 0, buy = Number(m.querySelector('#rf8-buy').value) || 0; m.querySelector('#rf8-ppl').textContent = cap ? L(`${(buy / cap).toLocaleString('es-ES', { maximumFractionDigits: 2 })} $ por litro`, `$${(buy / cap).toLocaleString('en-US', { maximumFractionDigits: 2 })} per litre`) : ''; };
  m.innerHTML = `<div><h3>${L('Tienda · cisterna de combustible', 'Shop · fuel cistern')}</h3><div class="bd">` +
    `<p>${L('La cisterna naranja («FLAMMABLE») que se compra en la tienda de cada mapa. Los cambios se guardan en «Mis modificaciones» y se vuelven a aplicar si el juego se actualiza. Cierra RoadCraft antes de aplicar.', 'The orange cistern ("FLAMMABLE") bought in each map shop. Changes are kept in My modifications and re-applied after a game update. Close RoadCraft before applying.')}</p>` +
    `<label><span>${L('Capacidad (litros)', 'Capacity (litres)')}</span><input id="rf8-cap" type="number" min="100" step="100" value="${c.cap}"><small>${L('Litros que trae al comprarla. De fábrica', 'Litres it comes with when bought. Factory')}: ${n(f.cap)} L</small></label>` +
    (c.hasInf ? `<label class="chk"><input id="rf8-inf" type="checkbox" ${c.inf ? 'checked' : ''}><span>${L('Cisterna infinita: no se vacía nunca al repostar vehículos', 'Infinite cistern: it never empties when refuelling vehicles')}</span></label>` : '') +
    `<label><span>${L('Precio de compra ($)', 'Purchase price ($)')}</span><input id="rf8-buy" type="number" min="0" step="100" value="${c.buy}"><small>${L('De fábrica', 'Factory')}: ${n(f.buy)} $ · ${L('ahora', 'now')}: <b id="rf8-ppl"></b></small></label>` +
    `<label><span>${L('Precio de venta ($)', 'Sale price ($)')}</span><input id="rf8-sell" type="number" min="0" step="100" value="${c.sell}"><small>${L('Lo que devuelve la tienda si la vendes. De fábrica', 'What the shop pays if you sell it. Factory')}: ${n(f.sell)} $</small></label>` +
    `<p class="rf-small">${L(`Se cambia en las ${c.stores} tiendas del juego a la vez.`, `Changed in all ${c.stores} game shops at once.`)}</p>` +
    `</div><div class="ft"><button class="rf-ghost" data-c="factory">${L('Valores de fábrica', 'Factory values')}</button><button class="rf-ghost" data-c="close">${L('Cerrar', 'Close')}</button><button class="rf-prim" data-c="apply">${L('Aplicar al juego', 'Apply to game')}</button></div></div>`;
  const close = () => m.remove();
  m.addEventListener('input', pr);
  m.addEventListener('keydown', ev => { if (ev.key === 'Escape') close(); });
  m.addEventListener('click', async ev => {
    const b = ev.target.closest('[data-c]'); if (!b) { if (ev.target === m) close(); return; }
    if (b.dataset.c === 'close') return close();
    if (b.dataset.c === 'factory') { m.querySelector('#rf8-cap').value = f.cap; m.querySelector('#rf8-buy').value = f.buy; m.querySelector('#rf8-sell').value = f.sell; const i = m.querySelector('#rf8-inf'); if (i) i.checked = !!f.inf; return pr(); }
    const v = { cap: Number(m.querySelector('#rf8-cap').value), buy: Number(m.querySelector('#rf8-buy').value), sell: Number(m.querySelector('#rf8-sell').value), inf: !!m.querySelector('#rf8-inf')?.checked };
    close(); busy(L('Aplicando…', 'Applying…'));
    try { const x = await window.rfx.cisternSet(v); if (!x?.ok) throw new Error(x?.message); toast('success', x.data?.changed ? L('Cisterna actualizada en el juego', 'Cistern updated in the game') : L('No había nada que cambiar', 'Nothing to change')); await loadRecipe(); }
    catch (e) { fail(e); } finally { busy(null); render(); }
  });
  $('#rf').appendChild(m); pr(); m.querySelector('#rf8-cap').focus();
}
function renderRecipe(m) {
  const R = S.recipe; const s = R?.status;
  let hero = '';
  const unlNote = R?.unlimitedMode ? `<div class="rf-box unl">${S.unlimited ? L('Esta receta se guardó con el modo sin límites. Los valores fuera de rango se aplican y se marcan como aviso.', 'This recipe was saved with no-limits mode. Out-of-range values are applied and flagged as warnings.') : L('Esta receta se guardó con el modo sin límites. Con el modo desactivado, los valores fuera de rango se rechazan: actívalo en Ajustes si quieres aplicarlos.', 'This recipe was saved with no-limits mode. With the mode off, out-of-range values are rejected: turn it on in Settings to apply them.')}</div>` : '';
  if (!R) hero = `<div class="rf-hero warn"><div class="tx"><b>${L('Cargando…', 'Loading…')}</b></div></div>`;
  else {
    let cls = '', ttl = '', txt = '', icon = ICON.ok;
    if (!s.pakExists) { cls = 'err'; icon = ICON.warn; ttl = L('No encuentro el juego', 'Game not found'); txt = L('Elige la carpeta donde está instalado RoadCraft.', 'Choose the RoadCraft folder.'); }
    else if (s.running) { cls = 'err'; icon = ICON.warn; ttl = L('Cierra RoadCraft', 'Close RoadCraft'); txt = L('Para comprobar o aplicar tus modificaciones el juego tiene que estar cerrado.', 'The game must be closed to check or apply.'); }
    else if (s.managedModChange || (!s.lastApplied && R.vehicleMods?.length)) { ttl = R.vehicleMods?.length ? L('Mods de vehículo activos', 'Vehicle mods active') : L('Cambios de Mods reconocidos', 'Mod changes recognized'); txt = L('Roadforge reconoce los cambios efectuados desde Mods. Puedes comprobar tus demás ajustes desde aquí.', 'Roadforge recognizes the changes made through Mods. You can check your other settings here.'); }
    else if (!s.lastApplied) { cls = 'warn'; icon = ICON.warn; ttl = L('Tus modificaciones no constan como aplicadas', 'Your modifications are not marked as applied'); txt = L('Pulsa «Comprobar» para ver cómo está el juego, o «Aplicar al juego» para ponerlas.', 'Press Check, or Apply to game.'); }
    else if (s.changedSinceApply) { cls = 'warn'; icon = ICON.warn; ttl = L('El juego ha cambiado desde la última vez', 'The game changed since last time'); txt = L('Cambió default_other.pak. «Mantener lo del juego» pasa a la receta los valores que hay ahora en el juego (también tus cambios a mano), para que no se vuelvan a escribir los anteriores. También puedes comprobar la receta o restaurar una copia de fábrica.', 'default_other.pak changed. «Keep current game files» copies the values now in the game (including your manual edits) into the recipe, so the old ones are not written again. You can also check the recipe or restore a factory copy.'); }
    else if (s.signature !== s.lastApplied.signature) { ttl = L('Se mantiene el estado del juego', 'Keeping the current game files'); txt = L('La receta se conserva. Puedes comprobarla antes de decidir si la aplicas.', 'The recipe is saved. You can check it before deciding whether to apply it.'); }
    else { ttl = L('Tus modificaciones están aplicadas', 'Your modifications are applied'); txt = `${L('Última vez', 'Last time')} ${fmtDate(s.lastApplied.when)} · ${s.active === s.total ? L('todos los cambios activos', 'all changes active') : `${s.active} ${L('de', 'of')} ${s.total} ${L('cambios activos', 'changes active')}`}`; }
    hero = `<div class="rf-hero ${cls}">${icon}<div class="tx"><b>${esc(ttl)}</b><div>${esc(txt)}</div></div>${s.changedSinceApply ? `<button class="rf-ghost" data-act="rc-keep">${L('Mantener lo del juego', 'Keep current game files')}</button>` : ''}<button class="rf-ghost" data-act="rc-factory" ${s.pakExists && !s.running ? '' : 'disabled'}>${L('Restaurar el original', 'Restore factory PAK')}</button><button class="rf-ghost" data-act="rc-check">${L('Comprobar', 'Check')}</button><button class="rf-ghost" data-act="rc-restore" ${R.latestBackup ? '' : 'disabled'}>${L('Volver a la copia anterior', 'Back to previous copy')}</button>${!s.pakExists ? `<button class="rf-prim" data-act="rc-pick">${L('Elegir carpeta', 'Choose folder')}</button>` : `<button class="rf-prim" data-act="rc-apply">${L('Aplicar al juego', 'Apply to game')}</button>`}</div>`;
  }
  const modList = R?.vehicleMods?.length
    ? `<div class="rf-box"><h3>${L('Mods activos en el juego', 'Mods active in the game')}</h3>
      <ul>${R.vehicleMods.map(mod => `<li><b>${esc(mod.name)}</b> · ${mod.count} ${L('archivos del vehículo instalados', 'vehicle files installed')}${mod.editedFiles ? ` · ${mod.editedFiles} ${L('personalizados', 'customized')}` : ''}</li>`).join('')}</ul>
      <button class="rf-ghost" data-act="go" data-v="mods">${L('Gestionar en Mods', 'Manage in Mods')}</button></div>` : '';
  const chips = [['all', 'Todo', 'All'], ['v', 'Vehículos', 'Vehicles'], ['m', 'Mods integrados', 'Integrated mods'], ['r', 'Recetas importadas', 'Imported recipes']];
  const KIND = { v: ['', L('Vehículo', 'Vehicle')], m: ['b', L('Mod integrado', 'Integrated mod')], r: ['y', L('Receta importada', 'Imported recipe')] };
  const gs = R ? recipeGroups() : [];
  const q = !!S.recipeQ.trim();
  const groups = gs.map(g => {
    const on = g.shown.filter(i => !i.disabled).length; const open = q || S.recipeOpen[g.name];
    const ent = entries().find(e => e.name.toLowerCase() === g.name.toLowerCase());
    return `<div class="rf-grp"><div class="h"><input type="checkbox" data-grp="${esc(g.name)}" ${on ? 'checked' : ''} ${on && on < g.shown.length ? 'data-ind' : ''} aria-label="${L('Activar', 'Enable')} ${esc(g.displayName || g.name)}"><button data-act="grp" data-v="${esc(g.name)}" aria-expanded="${!!open}"><span class="ar">${open ? '▾' : '▸'}</span><span class="n">${esc(g.displayName || g.name)}</span><span class="rf-tag ${KIND[g.kind][0]}" style="font-size:11px">${esc(KIND[g.kind][1])}</span></button><span class="c">${on === g.shown.length ? '' : on + '/'}${g.shown.length} ${L(g.shown.length === 1 ? 'cambio' : 'cambios', g.shown.length === 1 ? 'change' : 'changes')}</span><button type="button" class="rf-del" data-act="rc-del-grp" data-v="${esc(g.name)}" title="${L('Borrar de Mis modificaciones', 'Delete from My modifications')}" aria-label="${L('Borrar', 'Delete')} ${esc(g.displayName || g.name)}"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v6M14 11v6"/></svg><span>${L('Borrar', 'Delete')}</span></button></div>` +
      (open ? `<div class="it">${g.shown.map(i => { const [nm, val] = splitLabel(i); return `<label class="rf-op${i.disabled ? ' off' : ''}"><input type="checkbox" data-op="${i.i}" ${i.disabled ? '' : 'checked'}><span class="l">${esc(nm)}</span>${i.base != null && val ? `<span class="a">${esc(fmtRaw(i.base))}</span><span class="a">→</span>` : ''}<span class="b">${esc(val ? fmtRaw(i.value ?? val) : '')}</span>${i.kind === 'set' ? `<button type="button" class="rf-ghost" data-act="rc-factory-op" data-v="${i.i}" data-key="${esc(i.key)}">${L('Restaurar', 'Restore')}</button>` : ''}<button type="button" class="rf-del sm" data-act="rc-del-op" data-v="${i.i}" data-key="${esc(i.key)}" title="${L('Borrar este cambio de la receta', 'Delete this change from the recipe')}" aria-label="${L('Borrar', 'Delete')}"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v6M14 11v6"/></svg></button></label>`; }).join('')}${ent ? `<a data-act="open" data-v="${esc(ent.id)}" style="font-size:13px">${L('Ver en la ficha →', 'Open vehicle →')}</a> <button class="rf-ghost" data-act="rc-factory-vehicle" data-v="${esc(ent.id)}">${L('Restaurar vehículo', 'Restore vehicle')}</button>` : ''}</div>` : '') + `</div>`;
  }).join('');
  m.innerHTML = unlNote + `<div class="rf-stack" style="gap:16px"><div class="rf-title" style="margin:0"><div><h1>${L('Mis modificaciones', 'My modifications')}</h1><div class="rf-sub">${L('Todo lo que guardas en el editor queda aquí y se puede volver a aplicar si el juego se actualiza.', 'Everything you save is kept here and can be re-applied after a game update.')}</div></div><div class="rf-row"><button class="rf-ghost" data-act="rc-import">${L('Importar receta', 'Import recipe')}</button><button class="rf-ghost" data-act="rc-export">${L('Exportar', 'Export')}</button></div></div>` +
    hero + modList + (window.rfx?.cisternGet ? `<div class="rf-callout"><div style="flex:1 1 260px"><b>${L('Tienda · cisterna de combustible', 'Shop · fuel cistern')}</b><div>${L('Capacidad, cisterna infinita y precios de la cisterna que se compra en la tienda de cada mapa.', 'Capacity, infinite cistern and prices of the cistern bought in each map shop.')}</div></div><button class="rf-ghost" data-act="rf8-cis">${L('Editar', 'Edit')}</button></div>` : '') + (S.recipeResult || '') +
    `<div class="rf-row">${chips.map(c => `<button class="rf-chip${S.recipeChip === c[0] ? ' on' : ''}" data-act="rchip" data-v="${c[0]}">${L(c[1], c[2])}</button>`).join('')}<label class="rf-sbox">${ICON.search}<input id="rf-rq" value="${esc(S.recipeQ)}" placeholder="${L('Buscar vehículo o ajuste…', 'Search vehicle or setting…')}" aria-label="${L('Buscar', 'Search')}"></label></div>` +
    `<div style="display:flex;flex-direction:column;gap:6px">${groups || `<p class="rf-sub">${R ? L('No hay cambios con ese filtro.', 'No changes match.') : ''}</p>`}</div>` +
    `<div class="rf-small">${L('Se guardan automáticamente las 10 últimas versiones en', 'The last 10 versions are kept in')} ${esc(R?.backups || 'Documentos\\RoadCraft_copias_pak')} · <a data-act="rc-backups">${L('Abrir carpeta', 'Open folder')}</a></div></div>`;
  m.querySelectorAll('[data-ind]').forEach(c => c.indeterminate = true);
}
function recipeResultHtml(res, title) {
  const s = res.summary; const issues = res.report.filter(r => !['aplicado', 'ya-estaba'].includes(r.status));
  const tag = { 'mod-activo': L('Mod activo','Mod active'), 'falta-archivo': L('Vehículo no está', 'Vehicle missing'), 'no-encontrado': L('Ajuste no existe', 'Setting missing'), 'tipo-distinto': L('Tipo distinto', 'Different type'), error: 'Error' };
  return `<div class="rf-box"><h3>${esc(title)}</h3><div class="rf-stats"><div class="rf-stat"><b>${s.aplicado}</b>${title.startsWith(L('Compro', 'Check')) ? L('por aplicar', 'to apply') : L('aplicados', 'applied')}</div><div class="rf-stat"><b>${s['ya-estaba']}</b>${L('ya estaban', 'already there')}</div><div class="rf-stat"><b>${s.otros}</b>${L('no se pueden aplicar', 'cannot apply')}</div><div class="rf-stat"><b>${s.archivos}</b>${L('archivos del juego', 'game files')}</div></div>` +
    (issues.some(row => row.status === 'no-encontrado') ? `<button class="rf-ghost" data-act="rc-disable-missing">${L('Desactivar ajustes no encontrados', 'Disable missing settings')}</button>` : '') +
    (issues.some(row => row.status === 'no-encontrado' || row.status === 'falta-archivo') ? ` <button class="rf-ghost rf-del-txt" data-act="rc-del-missing">${L('Borrar de la receta lo que ya no existe', 'Delete what no longer exists from the recipe')}</button>` : '') +
    (!S.unlimited && res.report.some(row => row.range) ? `<button class="rf-ghost" data-act="rc-clean-range">${L('Limpiar ajustes fuera de rango', 'Remove out-of-range settings')}</button>` : '') +
    (S.unlimited && res.report.some(row => row.over || row.range) ? (n => `<p class="rf-small rf-overnote">${esc(L(`${n} ${n === 1 ? 'valor está' : 'valores están'} fuera del rango habitual, permitidos por el modo sin límites. Si apagas el modo en Ajustes, aquí aparecerá la opción de limpiarlos.`, `${n} ${n === 1 ? 'value is' : 'values are'} outside the usual range, allowed by no-limits mode. If you turn the mode off in Settings, the option to remove them will appear here.`))}</p>`)(res.report.filter(row => row.over || row.range).length) : '') +
    (res.backup ? `<p class="rf-small">${L('Copia del pak anterior en', 'Previous pak copy in')}: ${esc(res.backup)}</p>` : '') +
    (issues.length ? `<ul>${issues.slice(0, 40).map(r => `<li><span class="rf-tag r">${esc(tag[r.status] || r.status)}</span> <b>${esc(r.veh)}</b> · ${esc(r.label)} <span class="rf-small">${esc(r.detail)}</span></li>`).join('')}</ul>` : '') + `</div>`;
}

// ------------------------------------------------------------------ PARTIDAS (7.2: oficina, tarjetas grandes, mapas con minimapa)
const SV_NUM = n => { try { return Number(n || 0).toLocaleString(S.locale === 'en' ? 'en-US' : 'es-ES'); } catch { return String(n); } };
const SV_K = n => { n = Number(n) || 0; return n >= 1e6 ? SV_NUM(Math.round(n / 1e5) / 10) + ' M' : n >= 1e4 ? SV_NUM(Math.round(n / 1e3)) + ' k' : SV_NUM(Math.round(n)); };
const svNorm = s => String(s || '').toLowerCase().replace(/^auto_/, '').replace(/^base_/, '');
let svIndexKey = null, svIndex = new Map();
function svCatalog() {
  const list = S.scan?.entries || [];
  if (svIndexKey === list) return svIndex;
  svIndexKey = list; svIndex = new Map();
  for (const e of list) {
    if (e.kind !== 'truck' && e.kind !== 'trailer') continue;
    for (const k of [e.internalName, String(e.id || '').split(/[\\/›]/).pop()?.replace(/\.(cls|bro)$/i, '')]) {
      const n = svNorm(k); if (n && !svIndex.has(n)) svIndex.set(n, e);
    }
  }
  return svIndex;
}
function svName(id) { const s = String(id).replace(/_/g, ' ').trim(); return s ? s.replace(/\b\w/g, c => c.toUpperCase()) : id; }
function svMapName(id) { const s = id.replace(/^rb_map_\d+_/i, '').replace(/^rb_/i, '').replaceAll('_', ' ').trim(); return s ? s[0].toUpperCase() + s.slice(1) : id; }
function svMapNum(id) { const n = /^rb_map_(\d+)_/i.exec(id)?.[1]; return n ? String(Number(n)).padStart(2, '0') : ''; }
function svParam(e, id) { const p = e?.parameters?.find(x => x.id === id); return p && typeof p.value === 'number' ? p.value : null; }
function svBaseline() { const b = S.saveBase; return b && S.save && b.filePath === S.save.filePath ? b : null; }
function svPending() {
  const sv = S.save, b = svBaseline(); if (!sv || !b) return 0;
  let n = 0;
  for (const k of ['money', 'xp', 'companyName']) if (sv[k] !== b[k]) n++;
  const bt = new Map(b.trucks.map(x => [x.id, x.unlocked]));
  for (const x of sv.trucks) if (bt.get(x.id) !== x.unlocked) n++;
  const bm = new Map(b.maps.map(x => [x.id, x]));
  for (const x of sv.maps) { const o = bm.get(x.id); if (!o || JSON.stringify(o) !== JSON.stringify(x)) n++; }
  for (const ed of Object.values(sv.bEdits || {})) n += Object.keys(ed).length;
  for (const k of Object.keys(sv.hardmode || {})) if (k !== 'present' && sv.hardmode[k] !== b.hardmode?.[k]) n++;
  return n;
}
const SV_C = 2 * Math.PI * 38;
function svRing(f, color, label, id) {
  const pct = Math.round(Math.max(0, Math.min(1, f)) * 100);
  return `<svg class="rf-ring" width="74" height="74" viewBox="0 0 96 96" role="img" aria-label="${esc(label)} ${pct}%"><circle cx="48" cy="48" r="44" class="bg"/><circle cx="48" cy="48" r="38" class="tr"/><circle cx="48" cy="48" r="38" class="fg" id="${id}" style="stroke:${color}" stroke-dasharray="${(SV_C * pct / 100).toFixed(1)} ${SV_C.toFixed(1)}" transform="rotate(-90 48 48)"/><text x="48" y="57" text-anchor="middle" id="${id}-t">${pct}%</text></svg>`;
}
function svPaintBar() {
  const n = svPending(), s = $('#rf-sv-pend'); if (!s) return;
  s.className = 's' + (n ? '' : ' m');
  s.textContent = n ? `● ${n} ${L(n === 1 ? 'cambio sin guardar' : 'cambios sin guardar', n === 1 ? 'unsaved change' : 'unsaved changes')}` : L('Sin cambios pendientes', 'No pending changes');
  const dis = $('[data-act="save-discard"]'); if (dis) dis.disabled = !n;
  const sv = S.save; if (!sv) return;
  const real = sv.trucks.filter(x => !x.missing), on = real.filter(x => x.unlocked).length;
  const done = sv.maps.filter(x => x.completed).length;
  const set = (id, v) => { const el = $(id); if (el) el.textContent = v; };
  set('#rf-sv-ton', on); set('#rf-sv-mdone', done);
  const ring = (id, f) => { const el = $(id); if (el) { const p = Math.round(f * 100); el.setAttribute('stroke-dasharray', `${(SV_C * p / 100).toFixed(1)} ${SV_C.toFixed(1)}`); set(id + '-t', p + '%'); } };
  ring('#rf-sv-tring', real.length ? on / real.length : 0); ring('#rf-sv-mring', sv.maps.length ? done / sv.maps.length : 0);
  const tb = $('#rf-sv-tabtrucks'); if (tb) tb.textContent = `${on}/${real.length}`;
}
function svFilterCards() {
  const q = S.saveQ.trim().toLowerCase(), f = S.saveFilter || 'all';
  let shown = 0;
  document.querySelectorAll('.rf-scard').forEach(c => {
    const ok = (!q || c.dataset.q.includes(q)) && (f === 'all' || (f === 'on') === c.classList.contains('on'));
    c.hidden = !ok; if (ok) shown++;
  });
  const e = $('#rf-sv-none'); if (e) e.hidden = shown > 0;
}
function svTruckCard(x, cat) {
  const e = cat.get(svNorm(x.id));
  const name = e ? (splitName(e).title || e.name) : svName(x.id);
  const sub = e ? (e.category || '') : x.id;
  const torque = svParam(e, 'engineTorque'), fuel = svParam(e, 'fuelCapacity'), cost = svParam(e, 'buyCost');
  const cell = (k, v) => `<div class="rf-well"><span>${esc(k)}</span><b>${v == null ? '—' : esc(v)}</b></div>`;
  const img = e?.imageUrl ? `<img src="${esc(e.imageUrl)}" alt="" loading="lazy" data-noimg>` : ICON.truck;
  const st = x.missing ? L('No está en la partida', 'Not in save') : x.unlocked ? L('Desbloqueado', 'Unlocked') : L('Bloqueado', 'Locked');
  return `<div class="rf-scard rf-plate${x.unlocked ? ' on' : ''}${x.missing ? ' miss' : ''}" data-id="${esc(x.id)}" data-q="${esc((name + ' ' + x.id + ' ' + sub).toLowerCase())}">` +
    `<div class="ph rf-well"><span class="rf-stage"></span>${img}${x.unlocked ? '' : `<span class="rf-slock">${ICON.lock}</span>`}</div>` +
    `<div class="tx"><b title="${esc(name)}">${esc(name)}</b><small title="${esc(x.id)}">${esc(sub)}</small>` +
    `<div class="rf-sstats">${cell(L('Par kN·m', 'kN·m'), torque == null ? null : SV_NUM(Math.round(torque / 1000)))}${cell(L('Depós.', 'Tank'), fuel == null ? null : SV_NUM(Math.round(fuel)) + ' l')}${cell(L('Precio', 'Price'), cost == null ? null : SV_K(cost))}</div>` +
    `<button class="rf-sbtn${x.unlocked ? ' on' : ''}" data-act="trk" data-v="${esc(x.id)}" ${x.missing ? 'disabled' : ''} aria-pressed="${x.unlocked}"><i></i>${esc(x.missing ? L('No disponible', 'Not available') : x.unlocked ? L('Desbloqueado', 'Unlocked') : L('Bloqueado · desbloquear', 'Locked · unlock'))}</button><span class="rf-sst" hidden>${esc(st)}</span></div></div>`;
}
const SV_RES = [['logs', 'Troncos', 'Logs', 'M4 9h12M4 15h12M16 9a3 3 0 1 1 0 6M4 9a3 3 0 0 0 0 6', '#c99a5a'], ['steelBeams', 'Vigas', 'Beams', 'M5 5h14M5 19h14M12 5v14', '#b9c2ca'], ['concreteSlabs', 'Losas', 'Slabs', 'M3 9l9-4 9 4-9 4zM3 9v6l9 4 9-4V9', '#d6d8d8'], ['steelPipes', 'Tubos', 'Pipes', 'M7 7h10v10H7zM7 7a5 5 0 0 1 10 0', '#9fb8c4'], ['concretePiles', 'Pilotes', 'Piles', 'M10 3h4v15l-2 3-2-3z', '#c9b48a']];
const SV_COIN = ['recoveryCoins', 'Fichas de servicio', 'Service tokens', 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9 12h6M12 9v6', '#ffcc50'];
function svMapState(x) { return x.completed ? ['ok', L('Completado', 'Completed')] : x.unlocked ? ['y', L('En curso', 'In progress')] : ['m', L('Bloqueado', 'Locked')]; }
function svMapList(sv) {
  const th = S.mapThumbs || {};
  return sv.maps.map(x => {
    const st = svMapState(x), on = S.mapSel === x.id, p = Math.max(0, Math.min(100, Number(x.progress) || 0));
    return `<button class="rf-mapi${on ? ' on' : ''}" data-act="map-sel" data-v="${esc(x.id)}" aria-current="${on}"><span class="th rf-well">${th[x.id] ? `<img src="${esc(th[x.id])}" alt="" loading="lazy">` : `<b>${esc(svMapNum(x.id))}</b>`}</span><span class="nm"><b>${esc(svMapName(x.id))}</b><small>${x.dlc ? 'DLC · ' : ''}${esc(st[1])} · ${p} %</small><span class="rf-sbar"><i class="${x.completed ? 'ok' : ''}" style="width:${p}%"></i></span></span></button>`;
  }).join('');
}
function svObjCard(icon, color, label, v) {
  const [d, t] = v || [0, 0]; const f = t ? d / t : 0; const ok = t && d === t;
  return `<div class="rf-obj rf-plate"><span class="ic" style="--c:${color}">${icon}</span><b>${esc(label)}</b><span class="n${ok ? ' ok' : ''}">${t ? `${d}/${t}${ok ? ' ✓' : ''}` : '—'}</span><span class="rf-sbar"><i class="${ok ? 'ok' : ''}" style="width:${Math.round(f * 100)}%"></i></span></div>`;
}
const SV_ICO = {
  star: '<svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor" aria-hidden="true"><path d="M12 2l2.9 6.3 6.9.7-5.2 4.6 1.5 6.8L12 17l-6.1 3.4 1.5-6.8L2.2 9l6.9-.7z"/></svg>',
  check: '<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="m8 12 3 3 5-6"/></svg>',
  list: '<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>',
  house: '<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/></svg>',
  steps: '<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M4 18h5v-5h5V8h6"/><circle cx="20" cy="8" r="1.5"/></svg>',
  bld: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 21h18M5 21V9l7-5 7 5v12"/><path d="M9 21v-6h6v6"/></svg>',
  base: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 21h18M4 21V10h16v11M8 10V6h8v4"/><path d="M9 14h6"/></svg>'
};
function svMapDetail(sv) {
  const x = sv.maps.find(m => m.id === S.mapSel) || sv.maps[0]; if (!x) return '';
  const inf = S.mapInfo?.[x.id];
  const p = Math.max(0, Math.min(100, Number(x.progress) || 0));
  const res = ([k, es, en, d, c], v, key) => `<label class="rf-sres"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="${c}" stroke-width="1.8" aria-hidden="true"><path d="${d}"/></svg><small>${esc(L(es, en))}</small><input class="rf-well" type="number" min="0" max="999999" data-map="${esc(x.id)}" data-k="${key}" value="${esc(v ?? 0)}"></label>`;
  const tog = (k, label, on) => `<label class="rf-tog"><span>${esc(label)}</span><input type="checkbox" role="switch" data-map="${esc(x.id)}" data-k="${k}" ${on ? 'checked' : ''}><i></i></label>`;
  const fogTxt = inf ? `${SV_NUM(Math.round(inf.fogPct))} %` : '…';
  const mapBox = !inf ? `<div class="rf-mapimg rf-well"><div class="rf-loader"></div></div>` : `<div class="rf-mapimg rf-well">${inf.image ? `<img class="mp" src="${esc(inf.image)}" alt="${esc(svMapName(x.id))}">` : `<div class="no">${esc(L('Sin minimapa para este mapa', 'No minimap for this map'))}</div>`}${inf.fog && S.mapFog !== false ? `<img class="fg" src="${esc(inf.fog)}" alt="">` : ''}<button class="rf-ghost sm" data-act="map-fogview" aria-pressed="${S.mapFog !== false}">${esc(S.mapFog !== false ? L('Ocultar niebla', 'Hide fog') : L('Ver niebla', 'Show fog'))}</button></div>`;
  const ob = inf?.objectives;
  const objs = !inf ? '' : !inf.visited ? `<p class="rf-sub">${esc(L('Todavía no has entrado en este mapa: no hay objetivos guardados.', 'You have not played this map yet: no objectives are saved.'))}</p>` :
    `<div class="rf-objs">${svObjCard(SV_ICO.star, '#f0b030', L('Principales', 'Main'), ob?.main)}${svObjCard(SV_ICO.check, '#f0b030', L('Completados', 'Completed'), ob?.done)}${svObjCard(SV_ICO.list, '#5fd38a', L('Secundarios', 'Side'), ob?.side)}${svObjCard(SV_ICO.house, '#6aa2ff', L('Peticiones', 'Requests'), inf.requests)}${svObjCard(SV_ICO.steps, '#b9bec2', L('Pasos', 'Sub-steps'), ob?.substeps)}</div>`;
  const bed = S.save?.bEdits?.[x.id] || {};
  const blds = (inf?.buildings || []).map((b, i) => { const ix = b.i ?? i, ed = bed[ix]; return { ...b, i: ix, discovered: ed?.discovered ?? b.discovered }; });
  const bdone = blds.filter(b => b.discovered).length;
  const OBJ = { done: 3, active: 2, pending: 1 };
  const grp = new Map(); for (const b of blds) { const k = b.lib || b.name; const g = grp.get(k) || { name: b.name, lib: b.lib, n: 0, disc: 0, base: false, objs: [] }; g.n++; if (b.discovered) g.disc++; if (b.base) g.base = true; if (b.obj) g.objs.push(b.obj); grp.set(k, g); }
  for (const g of grp.values()) g.st = !g.objs.length ? null : g.objs.every(o => o.state === 'done') ? 'done' : g.objs.some(o => o.state !== 'pending') ? 'active' : 'pending';
  const gl = [...grp.values()].sort((a, b) => (b.base - a.base) || ((OBJ[b.st] ?? 0) - (OBJ[a.st] ?? 0)) || (a.disc === a.n) - (b.disc === b.n) || a.name.localeCompare(b.name));
  const stTxt = g => g.st === 'done' ? L('Objetivo terminado', 'Objective done') : g.st === 'active' ? L('Objetivo en curso', 'Objective in progress') : g.st === 'pending' ? L('Objetivo pendiente', 'Objective pending') : g.disc ? L('Descubierto', 'Discovered') : L('Sin descubrir', 'Undiscovered');
  const bl = !inf ? '' : gl.length ? `<div class="rf-blds">${gl.map(g => { const ok = g.st === 'done'; return `<div class="rf-bld rf-plate${ok ? ' ok' : g.disc ? '' : ' unk'}"><span class="ic">${g.base ? SV_ICO.base : SV_ICO.bld}</span><b title="${esc(g.lib)}">${esc(g.name)}${g.n > 1 ? ` <em>×${g.n}</em>` : ''}</b><small>${esc(stTxt(g))}${g.base ? ' · ' + esc(L('Base', 'Base')) : ''}</small><span class="rf-bldtg"><button type="button" class="${g.disc === g.n ? 'on' : ''}" data-act="bld" data-v="${esc(x.id)}" data-x="${esc(g.lib || g.name)}" data-k="discovered" aria-pressed="${g.disc === g.n}">${esc(L('Descubierto', 'Discovered'))}${g.n > 1 && g.disc && g.disc < g.n ? ` ${g.disc}/${g.n}` : ''}</button></span></div>`; }).join('')}</div>` : `<p class="rf-sub">${esc(L('No hay edificios guardados en este mapa.', 'No buildings saved on this map.'))}</p>`;
  return `<div class="rf-mapd"><div class="rf-maph"><div><span class="rf-eyebrow">${esc(L('MAPA', 'MAP'))} ${esc(svMapNum(x.id))}${x.dlc ? ' · DLC' : ''}</span><h2>${esc(svMapName(x.id))}</h2><small>${esc(x.id)}${x.missing ? ' · ' + esc(t(x.unlocked ? 'willAddToSave' : 'mapNotInSave')) : ''}</small></div><span class="rf-sstate ${svMapState(x)[0]}">${esc(svMapState(x)[1])}</span></div>` +
    `<div class="rf-maprow">${mapBox}<div class="rf-mapside">` +
      `<div class="rf-plate rf-pad"><div class="rf-sec">${esc(L('ESTADO DEL MAPA', 'MAP STATUS'))}</div>${tog('unlocked', t('unlocked'), x.unlocked)}${tog('completed', t('completed'), x.completed)}` +
        `<div class="rf-progrow"><span>${esc(L('Progreso', 'Progress'))}</span><label class="rf-spct"><input class="rf-well" type="number" min="0" max="100" data-map="${esc(x.id)}" data-k="progress" value="${esc(p)}"> %</label></div><div class="rf-sbar"><i class="${x.completed ? 'ok' : ''}" style="width:${p}%"></i></div>` +
        `<div class="rf-fogrow"><span>${esc(L('Niebla descubierta', 'Fog cleared'))} <b>${esc(fogTxt)}</b></span><button class="rf-ghost sm" data-act="map-fog" ${inf?.hasFogFile && Math.round(inf.fogPct) < 100 ? '' : 'disabled'} title="${esc(L('Experimental: se guarda copia antes', 'Experimental: a backup is made first'))}">${esc(L('Quitar niebla', 'Clear fog'))}</button></div></div>` +
      `<div class="rf-plate rf-pad"><div class="rf-sec">${esc(L('OBJETIVOS', 'OBJECTIVES'))}<span class="rf-small">${esc(L('solo lectura', 'read only'))}</span></div>${objs || '<div class="rf-loader"></div>'}</div>` +
    `</div></div>` +
    `<div class="rf-plate rf-pad"><div class="rf-sec">${esc(L('RECURSOS DE LA BASE Y FICHAS DE SERVICIO', 'BASE RESOURCES AND SERVICE TOKENS'))}</div><div class="rf-ress">${SV_RES.map(r => res(r, x.resources?.[r[0]], 'r.' + r[0])).join('')}${res(SV_COIN, x.recoveryCoins, 'recoveryCoins')}</div></div>` +
    `<div class="rf-plate rf-pad"><div class="rf-sec">${esc(L('EDIFICIOS', 'BUILDINGS'))}${inf ? `<span class="rf-small">${bdone}/${blds.length} ${esc(L('descubiertos · «Descubierto» editable (experimental)', 'discovered · “Discovered” editable (experimental)'))}</span>` : ''}</div>${inf && blds.length ? `<p class="rf-sub rf-bldnote">${esc(L('El estado de cada edificio sale de su objetivo en el mapa, igual que en el juego, y no se cambia aquí. Solo «Descubierto» es editable (experimental): al guardar se hace copia de la partida.', 'Each building\'s status comes from its map objective, as in the game, and is not changed here. Only “Discovered” is editable (experimental): saving backs up the save first.'))}</p>` : ''}${bl || '<div class="rf-loader"></div>'}</div></div>`;
}
function svBuildingToggle(mapId, lib, key) {
  const sv = S.save, inf = S.mapInfo?.[mapId]; if (!sv || !inf) return;
  const eds = (sv.bEdits ??= {}); const ed = (eds[mapId] ??= {});
  const list = (inf.buildings || []).map((b, i) => ({ b, ix: b.i ?? i })).filter(({ b }) => (b.lib || b.name) === lib);
  const cur = ({ b, ix }) => ({ done: b.done, discovered: ed[ix]?.discovered ?? b.discovered });
  const next = !list.every(o => cur(o)[key]);
  for (const o of list) {
    const c = cur(o); c[key] = next;
    const e = {}; if (c.done !== o.b.done) e.done = c.done; if (c.discovered !== o.b.discovered) e.discovered = c.discovered;
    if (Object.keys(e).length) ed[o.ix] = e; else delete ed[o.ix];
  }
  if (!Object.keys(ed).length) delete eds[mapId];
  render();
}
async function svLoadMap(id) {
  const fp = S.save?.filePath; if (!fp || !id) return;
  S.mapInfo = S.mapInfo || {}; if (S.mapInfo[id] || svLoadMap.busy?.[id]) return;
  svLoadMap.busy = { ...(svLoadMap.busy || {}), [id]: true };
  try { const r = await RC().getSaveMapInfo({ filePath: fp, id }); if (r?.ok) S.mapInfo[id] = r.data; else { S.mapInfo[id] = { visited: false, buildings: [], fogPct: 0 }; if (r?.message) fail(r.message); } }
  catch (e) { S.mapInfo[id] = { visited: false, buildings: [], fogPct: 0 }; }
  finally { delete svLoadMap.busy[id]; }
  if (S.view === 'saves' && S.saveTab === 'maps' && S.save?.filePath === fp) render();
}
async function svLoadThumbs() {
  if (S.mapThumbs || svLoadThumbs.busy) return; svLoadThumbs.busy = true;
  try { const r = await RC().getMapThumbs(); S.mapThumbs = r?.ok ? r.data || {} : {}; } catch { S.mapThumbs = {}; }
  finally { svLoadThumbs.busy = false; }
  if (S.view === 'saves' && S.saveTab === 'maps') render();
}
function svBackupKind(k) { return k === 'manual' ? L('Copia manual', 'Manual backup') : k === 'restore' ? L('Antes de restaurar una copia', 'Before restoring a backup') : k === 'fog' ? L('Antes de quitar la niebla', 'Before clearing fog') : L('Antes de guardar desde Roadforge', 'Before saving from Roadforge'); }
// 8.0.0 (issue #43): dificultad de la partida (hardmodeOptions de CompleteSave). Niveles y efectos sacados de los archivos del juego.
const RF8_LV = { 0: ['Normal', 'Normal'], 1: ['Muy fácil', 'Very easy'], 2: ['Fácil', 'Easy'], 3: ['Difícil', 'Hard'], 4: ['Muy difícil', 'Very hard'], 5: ['Imposible', 'Impossible'] };
const RF8_HM = [
  ['fuel', ['Combustible', 'Fuel'], 'b', ['Si está activado, los vehículos gastan combustible y hay que repostar.', 'When on, vehicles use fuel and need refuelling.']],
  ['fuelCost', ['Coste del combustible', 'Fuel cost'], [[2, ['Gratis', 'Free']], [0, ['1 $ por litro', '$1 per litre']], [3, ['De 2 a 5 $ por litro (al azar)', '$2 to $5 per litre (random)']]]],
  ['convoyTerrainDeformationEnable', ['Dificultad del convoy', 'Convoy difficulty'], 'b', ['Si está activada, los convoyes estropean el terreno por el que pasan.', 'When on, convoys damage the ground they drive over.']],
  ['realisticConvoys', ['Límites del convoy (convoyes realistas)', 'Convoy limitations (realistic convoys)'], 'b', ['Si están activados, los convoyes tienen límites realistas y las recompensas de los proyectos de infraestructura se duplican (200 %).', 'When on, convoys have realistic limits and infrastructure project rewards are doubled (200 %).']],
  ['objectiveReward', ['Modificadores económicos', 'Economic modifiers'], [[2, ['150 % de recompensa', '150 % reward']], [0, ['100 % de recompensa', '100 % reward']], [3, ['90 % de recompensa', '90 % reward']]]],
  ['bridges', ['Coste de los puentes', 'Bridge cost'], [[2, ['70 % de los recursos', '70 % of the resources']], [0, ['100 % de los recursos', '100 % of the resources']], [3, ['130 % de los recursos', '130 % of the resources']]]],
  ['recovery', ['Reglas de evacuación', 'Evacuation rules'], [[0, ['Rescate al MOB por 1 ficha', 'Recovery to the MOB for 1 token']], [3, ['5 fichas al MOB o 1.000 $ a la base', '5 tokens to the MOB or $1,000 to the base']], [4, ['5.000 $ a la base (sin MOB)', '$5,000 to the base (no MOB)']], [5, ['10.000 $ a la base', '$10,000 to the base']]]],
  ['quarryZones', ['Tamaño de las canteras', 'Quarry radius size'], [[1, ['Trivial: radio enorme (2.000)', 'Trivial: huge radius (2,000)']], [0, ['100 % del radio', '100 % of the radius']], [3, ['50 % del radio', '50 % of the radius']], [4, ['35 % del radio', '35 % of the radius']]], { 1: ['Trivial', 'Trivial'] }],
  ['vehicleCost', ['Coste de los vehículos', 'Vehicle cost'], [[1, ['Todos los vehículos desbloqueados', 'All vehicles unlocked']], [2, ['Todos desbloqueados · precios normales', 'All unlocked · normal prices']], [0, ['Precios normales', 'Normal prices']], [3, ['Compra 160 % · venta 90 %', 'Buy 160 % · sell 90 %']], [4, ['Compra 300 % · venta 80 %', 'Buy 300 % · sell 80 %']]]],
  ['concreteConsumption', ['Consumo de hormigón', 'Concrete consumption'], [[0, ['100 %', '100 %']], [3, ['130 %', '130 %']], [4, ['160 %', '160 %']], [5, ['200 %', '200 %']]]],
];
function rf8DiffBody(sv) {
  const hm = sv.hardmode || {}, base = svBaseline()?.hardmode || {};
  const rows = RF8_HM.map(([k, lab, lv, help, names]) => {
    const v = hm[k], ch = v !== base[k];
    let ctl, eff;
    if (lv === 'b') { ctl = [[true, L('Activado', 'On')], [false, L('Desactivado', 'Off')]].map(([x, n]) => `<button class="rf-chip${v === x ? ' on' : ''}" data-act="sv-hm" data-k="${k}" data-v="${x}" aria-pressed="${v === x}">${esc(n)}</button>`).join(''); eff = rf8L(help); }
    else { ctl = lv.map(([x]) => `<button class="rf-chip${v === x ? ' on' : ''}" data-act="sv-hm" data-k="${k}" data-v="${x}" aria-pressed="${v === x}">${esc(rf8L((names && names[x]) || RF8_LV[x]))}</button>`).join(''); const cur = lv.find(([x]) => x === v); eff = cur ? rf8L(cur[1]) : L('Nivel no reconocido: se mantiene el de la partida.', 'Unrecognised level: the save value is kept.'); }
    return `<div class="opt${ch ? ' ch' : ''}"><b>${esc(rf8L(lab))}${ch ? ' ●' : ''}</b><span class="seg" role="group" aria-label="${esc(rf8L(lab))}">${ctl}</span><p>${esc(eff)}</p></div>`;
  }).join('');
  return `<div class="rf-callout rf-plate"><div><b>${esc(L('Dificultad de esta partida', 'Difficulty of this save'))}</b><div>${esc(L('Son las opciones que el juego pide al crear la partida. Se guardan en esta partida y solo afectan a ella. Cambiarlas a mitad de partida es experimental: se hace una copia de seguridad antes de guardar.', 'These are the options the game asks for when you start a new game. They are stored in this save and only affect it. Changing them mid-game is experimental: a backup is made before saving.'))}${sv.hardmode && !sv.hardmode.present ? ' ' + esc(L('Esta partida no tenía opciones de dificultad guardadas: se muestran los valores normales.', 'This save had no difficulty options stored: normal values are shown.')) : ''}</div></div></div><div class="rf8-diff rf-plate" style="padding:4px 16px">${rows}</div>`;
}
function renderSaves(m) {
  const sv = S.save; const mask = s => s && s.length > 4 ? '••••' + s.slice(-4) : (s || '');
  const tab = ['trucks', 'maps', 'difficulty', 'backups'].includes(S.saveTab) ? S.saveTab : 'trucks';
  const colorsOf = s => s?.filePath === sv?.filePath && S.paint?.colors?.length ? S.paint.colors.slice(0, 3).map(c => `<i style="background:rgb(${c.join(',')})"></i>`).join('') : '';
  const slots = S.saves.map(s => { const on = sv?.filePath === s.filePath; const pct = on && sv.maps.length ? Math.round(sv.maps.filter(x => x.completed).length / sv.maps.length * 100) : null; return `<button class="rf-slot${on ? ' on' : ''}" data-act="slot" data-v="${esc(s.filePath)}"><span class="r1"><b>${esc(on && sv.companyName ? sv.companyName : s.slotName)}</b><em>${esc(s.slotName)}</em></span>${colorsOf(s) ? `<span class="rf-scol">${colorsOf(s)}</span>` : ''}<small>${esc(t('profile'))} ${esc(mask(s.profileId))}</small><small>${fmtDate(s.modifiedAt)}${s.size ? ' · ' + (s.size / 1024).toFixed(1) + ' KB' : ''}</small>${pct != null ? `<span class="rf-sbar"><i style="width:${pct}%"></i></span><small class="pg">${esc(L('MAPAS COMPLETADOS', 'MAPS COMPLETED'))} ${pct}%</small>` : ''}</button>`; }).join('');
  let ed = '';
  if (S.savesLoading && !sv) ed = `<div class="rf-empty"><div class="rf-loader"></div>${esc(t('loadingSaveGame'))}</div>`;
  else if (!sv) ed = `<div class="rf-empty"><b>${esc(t('selectSaveGame'))}</b>${esc(t('saveSelectionHelp'))}</div>`;
  else {
    const real = sv.trucks.filter(x => !x.missing), on = real.filter(x => x.unlocked).length, done = sv.maps.filter(x => x.completed).length;
    const cat = svCatalog();
    const colors = S.paint?.colors?.length ? S.paint.colors.slice(0, 4).map(c => `<i style="background:rgb(${c.join(',')})"></i>`).join('') : '';
    const head = `<div class="rf-kpis rf-skpis"><div class="rf-kpi rf-plate co"><span class="rf-lab">${esc(L('EMPRESA', 'COMPANY'))}</span><input class="big" type="text" maxlength="64" data-sf="companyName" value="${esc(sv.companyName)}" placeholder="${esc(t('unnamedCompany'))}" aria-label="${esc(t('companyName'))}">` +
      `<span class="rf-lab2">${colors ? `${esc(L('COLORES', 'COLOURS'))} <span class="rf-scol">${colors}</span>` : esc(L('Colores no disponibles', 'Colours not available'))}</span></div>` +
      `<label class="rf-kpi rf-plate"><span class="rf-lab">${esc(t('money'))}</span><input class="big y" type="text" inputmode="numeric" data-sf="money" data-num="1" value="${esc(SV_NUM(sv.money))}"><span class="rf-lab2">0 – ${SV_NUM(2000000000)}</span></label>` +
      `<label class="rf-kpi rf-plate"><span class="rf-lab">${esc(t('experience'))}</span><input class="big" type="text" inputmode="numeric" data-sf="xp" data-num="1" value="${esc(SV_NUM(sv.xp))}"><span class="rf-lab2">${esc(L('PUNTOS XP', 'XP POINTS'))}</span></label>` +
      `<div class="rf-kpi rf-plate rg"><div><span class="rf-lab">${esc(L('CAMIONES', 'TRUCKS'))}</span><b class="big g"><span id="rf-sv-ton">${on}</span><small>/${real.length}</small></b><span class="rf-lab2">${esc(L('DESBLOQUEADOS', 'UNLOCKED'))}</span></div>${svRing(real.length ? on / real.length : 0, '#8fbf5a', L('Camiones desbloqueados', 'Unlocked trucks'), 'rf-sv-tring')}</div>` +
      `<div class="rf-kpi rf-plate rg"><div><span class="rf-lab">${esc(L('MAPAS', 'MAPS'))}</span><b class="big o"><span id="rf-sv-mdone">${done}</span><small>/${sv.maps.length}</small></b><span class="rf-lab2">${esc(L('COMPLETADOS', 'COMPLETED'))}</span></div>${svRing(sv.maps.length ? done / sv.maps.length : 0, 'var(--y)', L('Mapas completados', 'Completed maps'), 'rf-sv-mring')}</div></div>`;
    const tabs = [['trucks', L('Camiones', 'Trucks'), `<b id="rf-sv-tabtrucks">${on}/${real.length}</b>`], ['maps', t('mapsResources'), `<b>${sv.maps.length}</b>`], ['difficulty', L('Dificultad', 'Difficulty'), ''], ['backups', L('Copias de seguridad', 'Backups'), S.saveBackups ? `<b>${S.saveBackups.length}</b>` : '']]
      .map(([k, l, c]) => `<button class="rf-tab${tab === k ? ' on' : ''}" role="tab" aria-selected="${tab === k}" data-act="stab" data-v="${k}">${esc(l)}${c}</button>`).join('');
    let tools = '', body = '';
    if (tab === 'trucks') {
      const f = S.saveFilter || 'all';
      tools = [['all', L('Todos', 'All')], ['on', L('Desbloqueados', 'Unlocked')], ['off', L('Bloqueados', 'Locked')]].map(([k, l]) => `<button class="rf-chip${f === k ? ' on' : ''}" data-act="sfilter" data-v="${k}">${esc(l)}</button>`).join('') +
        `<label class="rf-sbox rf-well">${ICON.search}<input id="rf-sq" value="${esc(S.saveQ)}" placeholder="${esc(L('Buscar camión…', 'Search truck…'))}"></label>` +
        `<button class="rf-ghost" data-act="trk-all" data-v="0">${esc(t('lockAll'))}</button><button class="rf-prim" data-act="trk-all" data-v="1">${esc(t('unlockAll'))}</button>`;
      const list = [...sv.trucks].sort((a, b) => (a.missing - b.missing) || svName(a.id).localeCompare(svName(b.id)));
      body = list.length ? `<div class="rf-scards">${list.map(x => svTruckCard(x, cat)).join('')}</div><p class="rf-sub" id="rf-sv-none" hidden>${esc(L('Ningún camión coincide con el filtro.', 'No truck matches the filter.'))}</p>` : `<p class="rf-sub">${esc(t('noTrucksInSave'))}</p>`;
    } else if (tab === 'maps') {
      if (!S.mapSel || !sv.maps.some(x => x.id === S.mapSel)) S.mapSel = (sv.maps.find(x => x.unlocked && !x.completed) || sv.maps[0])?.id;
      tools = `<button class="rf-ghost" data-act="maps-unlock">${esc(t('unlockAllMaps'))}</button><button class="rf-ghost" data-act="maps-prog" data-v="0">${esc(t('resetProgress'))}</button><button class="rf-prim" data-act="maps-prog" data-v="100">${esc(t('completeAll'))}</button>`;
      body = `<div class="rf-mapsv"><div class="rf-maplist rf-plate"><div class="rf-sec">${esc(L('MAPAS', 'MAPS'))} · ${sv.maps.length}</div><div class="ls">${svMapList(sv)}</div><p class="rf-small">${esc(t('mapsResourcesHelp'))}</p></div>${svMapDetail(sv)}</div>`;
      svLoadThumbs(); svLoadMap(S.mapSel);
    } else if (tab === 'difficulty') {
      body = rf8DiffBody(sv);
    } else {
      tools = `<button class="rf-prim" data-act="sbk-make">${esc(L('Hacer copia ahora', 'Back up now'))}</button><button class="rf-ghost" data-act="sbk-folder">${esc(L('Abrir carpeta', 'Open folder'))}</button>`;
      const bk = S.saveBackups;
      body = `<div class="rf-callout ok rf-plate"><div><b>${esc(t('automaticBackup'))}</b><div>${esc(t('automaticBackupHelp'))} ${esc(L('Las copias se guardan junto a la partida y no se borran solas.', 'Backups are stored next to the save and are never deleted automatically.'))}</div></div></div>` +
        (!bk ? `<div class="rf-empty"><div class="rf-loader"></div>${esc(L('Buscando copias…', 'Looking for backups…'))}</div>` : !bk.length ? `<p class="rf-sub">${esc(L('Todavía no hay copias de esta partida.', 'There are no backups of this save yet.'))}</p>` :
          `<div class="rf-sbks">${bk.map(b => `<div class="rf-sbk rf-plate"><b class="d">${esc(fmtDate(b.modifiedAt))}</b><div class="w"><span>${esc(svBackupKind(b.kind))}</span><small>${(b.size / 1024).toFixed(1)} KB · ${esc(b.name)}</small></div><button class="rf-ghost" data-act="sbk-compare" data-v="${esc(b.name)}">${esc(L('Comparar', 'Compare'))}</button><button class="rf-ghost" data-act="sbk-restore" data-v="${esc(b.name)}">${esc(L('Restaurar', 'Restore'))}</button></div>`).join('')}</div>`);
    }
    const n = svPending();
    ed = head + `<div class="rf-stabs" role="tablist">${tabs}<span class="sp"></span>${tools}</div><div class="bd">${body}</div>` +
      `<div class="rf-bar rf-bar-sticky rf-plate"><span class="s${n ? '' : ' m'}" id="rf-sv-pend">${n ? `● ${n} ${L(n === 1 ? 'cambio sin guardar' : 'cambios sin guardar', n === 1 ? 'unsaved change' : 'unsaved changes')}` : L('Sin cambios pendientes', 'No pending changes')}</span><span class="rf-small">${esc(L('Cierra RoadCraft antes de guardar · se hará una copia de la partida', 'Close RoadCraft before saving · a backup of the save is made'))}</span><button class="rf-ghost" data-act="save-discard" ${n ? '' : 'disabled'}>${esc(L('Descartar', 'Discard'))}</button><button class="rf-prim" data-act="save-write">${esc(L('Guardar en la partida', 'Save to the game'))}</button></div>`;
  }
  m.innerHTML = `<div class="rf-saves"><aside class="rf-slots rf-plate"><div class="rf-navhead">${esc(t('saveGames'))}</div><h4>${esc(L('DETECTADAS', 'DETECTED'))} · ${S.saves.length}</h4>${slots || `<div class="rf-box"><b>${esc(t('noSaveGames'))}</b><p class="rf-small" style="margin-top:6px">${esc(t('manualSaveHelp'))}</p></div>`}<span class="sp"></span><button class="rf-ghost" data-act="saves-find">↻ ${esc(t('findSaveGames'))}</button><button class="rf-ghost" data-act="saves-open">${esc(t('openSaveFile'))}</button>${sv ? `<small class="rf-small pth" title="${esc(sv.filePath)}">${esc(sv.filePath)}</small>` : ''}</aside>` +
    `<section class="rf-sed"><div class="rf-hero2"><div><h1>${esc(L('La oficina', 'The office'))}</h1><div class="rf-sub2">${esc(sv ? `${L('Partida guardada', 'Saved game')} · ${sv.slotName} · ${t('profile')} ${mask(sv.profileId)}` : L('Partidas guardadas', 'Saved games'))}</div></div><div class="rf-small">${esc(L('Copia automática antes de guardar', 'Automatic backup before saving'))}</div></div>${ed}</section></div>`;
  if (sv && tab === 'trucks') svFilterCards();
  if (sv && tab === 'backups' && !S.saveBackups && !svLoadBackups.busy) svLoadBackups();
}
async function svClearFog() {
  const sv = S.save, id = S.mapSel; if (!sv || !id) return;
  if (!await ask(L('Quitar niebla', 'Clear fog'), `<p>${esc(L('Se descubrirá todo el mapa', 'The whole map will be revealed:'))} <b>${esc(svMapName(id))}</b>.</p><p>${esc(L('Es una función experimental: antes se guarda una copia del archivo de niebla y de la partida. Cierra RoadCraft antes.', 'This is experimental: the fog file and the save are backed up first. Close RoadCraft first.'))}</p>`, L('Quitar niebla', 'Clear fog'))) return;
  busy(L('Quitando la niebla…', 'Clearing fog…'));
  try {
    const r = await RC().clearSaveFog({ filePath: sv.filePath, id });
    if (!r?.ok) throw new Error(r?.message);
    const keep = structuredClone(sv); await openSave(sv.filePath, false);
    if (S.save) { for (const k of ['money', 'xp', 'companyName']) S.save[k] = keep[k]; S.save.trucks = keep.trucks; S.save.maps = keep.maps; if (keep.hardmode) S.save.hardmode = keep.hardmode; }
    S.mapInfo = {}; S.saveBackups = null; toast('success', L('Niebla quitada', 'Fog cleared'));
  } catch (e) { fail(e); } finally { busy(null); render(); }
}
async function svLoadBackups() {
  const fp = S.save?.filePath; if (!fp) return;
  svLoadBackups.busy = true;
  try { const r = await RC().listSaveBackups(fp); S.saveBackups = r?.ok ? r.data : []; if (!r?.ok) fail(r?.message); }
  catch (e) { S.saveBackups = []; fail(e); }
  finally { svLoadBackups.busy = false; }
  if (S.view === 'saves' && S.save?.filePath === fp) render();
}
async function svCompare(name) {
  const sv = S.save; if (!sv) return;
  let r; try { r = await RC().summarizeSaveBackup({ filePath: sv.filePath, name }); } catch (e) { return fail(e); }
  if (!r?.ok) return fail(r?.message);
  const a = r.data, b = svBaseline() || sv;
  const on = s => s.trucks.filter(x => x.unlocked && !x.missing).length;
  const row = (k, x, y) => `<tr${String(x) !== String(y) ? ' class="df"' : ''}><td>${esc(k)}</td><td>${esc(x)}</td><td>${esc(y)}</td></tr>`;
  const html = `<p class="rf-small">${esc(name)}</p><table class="rf-table rf-scmp"><thead><tr><th></th><th>${esc(L('Copia', 'Backup'))}</th><th>${esc(L('Partida actual', 'Current save'))}</th></tr></thead><tbody>` +
    row(t('companyName'), a.companyName, b.companyName) + row(t('money'), SV_NUM(a.money), SV_NUM(b.money)) + row(t('experience'), SV_NUM(a.xp), SV_NUM(b.xp)) +
    row(L('Camiones desbloqueados', 'Unlocked trucks'), a.trucksUnlocked, on(b)) + row(L('Mapas desbloqueados', 'Unlocked maps'), a.mapsUnlocked, b.maps.filter(x => x.unlocked).length) +
    row(L('Mapas completados', 'Completed maps'), a.mapsCompleted, b.maps.filter(x => x.completed).length) + `</tbody></table>` +
    (a.trucksDiff?.length ? `<p class="rf-small">${esc(L('Camiones que cambian', 'Trucks that change'))}: ${esc(a.trucksDiff.slice(0, 12).map(svName).join(', '))}${a.trucksDiff.length > 12 ? '…' : ''}</p>` : '');
  if (await ask(L('Comparar copia', 'Compare backup'), html, L('Restaurar esta copia', 'Restore this backup'), L('Cerrar', 'Close'))) await svRestore(name, true);
}
async function svRestore(name, confirmed = false) {
  const sv = S.save; if (!sv) return;
  if (!confirmed && !await ask(L('Restaurar copia', 'Restore backup'), `<p>${esc(L('La partida volverá a como estaba en esta copia:', 'The save will go back to how it was in this backup:'))}</p><p class="rf-small">${esc(name)}</p><p>${esc(L('Antes se guarda una copia de la partida actual, así que podrás deshacerlo.', 'A backup of the current save is made first, so you can undo it.'))}</p>`, L('Restaurar', 'Restore'))) return;
  busy(L('Restaurando la copia…', 'Restoring backup…'));
  try {
    const r = await RC().restoreSaveBackup({ filePath: sv.filePath, name });
    if (!r?.ok) throw new Error(r?.message);
    S.saveBackups = null; S.mapInfo = {}; await openSave(sv.filePath, false); toast('success', L('Copia restaurada', 'Backup restored'));
  } catch (e) { fail(e); } finally { busy(null); render(); }
}
async function writeSave() {
  const sv = S.save; if (!sv || S.busy) return; busy(t('savingSaveGame'));
  try {
    const r = await RC().writeSaveGame(JSON.parse(JSON.stringify({ filePath: sv.filePath, money: sv.money, xp: sv.xp, companyName: sv.companyName, trucks: sv.trucks, maps: sv.maps, buildingEdits: sv.bEdits || {}, hardmode: sv.hardmode })));
    if (!r.ok) throw new Error(r.message); await openSave(sv.filePath, false); toast('success', t('saveGameSaved'));
  } catch (e) { fail(e); } finally { busy(null); render(); }
}

// ------------------------------------------------------------------ AJUSTES
function rfCoverFirst() { try { return localStorage.getItem('rf.coverFirst') === '1'; } catch { return false; } }
async function rfLoadSettingsExtra() { if (rfLoadSettingsExtra.busy) return; rfLoadSettingsExtra.busy = true; try { if (window.rfx) S.tray = await window.rfx.trayGet(); const f = await window.rfx?.factoryStatus(false); if (f?.ok) S.fab = f.data; } catch {} finally { rfLoadSettingsExtra.busy = false; } if (S.view === 'settings') render(); }
function renderSettings(m) {
  if (!S.fab && !rfLoadSettingsExtra.busy) setTimeout(rfLoadSettingsExtra, 0);
  const row = (title, txt, btns) => `<div class="rf-setrow"><div class="tx"><b>${title}</b><div>${txt}</div></div><div class="rf-row">${btns}</div></div>`;
  m.innerHTML = `<div class="rf-title"><div><h1>${L('Ajustes', 'Settings')}</h1><div class="rf-sub">Roadforge v${esc(S.version)} · ${L('Editor para ROADCRAFT', 'Editor for ROADCRAFT')}</div></div></div><div class="rf-set">` +
    row(L('Carpeta del juego', 'Game folder'), esc(S.scan?.installPath || L('No encontrada', 'Not found')), `<button class="rf-ghost" data-act="open-game">${L('Abrir', 'Open')}</button><button class="rf-prim" data-act="choose-install">${L('Cambiar carpeta…', 'Change folder…')}</button>`) +
    row(L('Analizar el juego', 'Scan the game'), `${L('Vuelve a leer los vehículos (por ejemplo, después de una actualización de RoadCraft).', 'Read vehicles again (for example after a RoadCraft update).')}${S.scan ? ' ' + L('Último análisis', 'Last scan') + ': ' + fmtTime(S.scan.scannedAt) : ''}`, `<button class="rf-prim" data-act="rescan" ${S.scanning ? 'disabled' : ''}>${S.scanning ? L('Analizando…', 'Scanning…') : L('Volver a analizar', 'Scan again')}</button>`) +
    `<div class="rf-setrow rf-setwide"><div class="tx"><b>${L('Tema gráfico', 'Graphic theme')}</b><div>${L('Se aplica al instante y se recuerda.', 'Applies instantly and is remembered.')}</div></div><div class="rf-themes" role="radiogroup" aria-label="${L('Tema gráfico', 'Graphic theme')}">${Object.entries(THEMES).map(([value, [labelEs, labelEn]]) => { const label = esc(L(labelEs, labelEn)); const on = value === document.documentElement.dataset.rfTheme; return `<button class="rf-themecard t-${value}${on ? ' on' : ''}" role="radio" aria-checked="${on}" data-act="theme" data-v="${value}"><span class="pv"><i></i><i></i><i></i></span><span class="nm"><b>${label}</b>${on ? `<em>● ${L('En uso', 'In use')}</em>` : ''}</span></button>`; }).join('')}</div></div>` +
    `<div class="rf-setrow"><div class="tx"><b>${L('Color del contorno 3D', '3D outline colour')}</b><div>${esc(L(...REFERENCE_COLORS[referenceColor].slice(0, 2)))}</div></div><div class="rf-swatches" role="radiogroup" aria-label="${L('Color del contorno 3D', '3D outline colour')}">${Object.entries(REFERENCE_COLORS).map(([key, [es, en, hex]]) => `<button class="rf-swatch${key === referenceColor ? ' on' : ''}" role="radio" aria-checked="${key === referenceColor}" aria-label="${esc(L(es, en))}" title="${esc(L(es, en))}" data-act="refcolor" data-v="${key}" style="--c:#${hex.toString(16).padStart(6, '0')}"></button>`).join('')}</div></div>` +
    row(L('Idioma', 'Language'), L('Idioma de Roadforge y del aviso de voz de F9.', 'Language of Roadforge and the F9 voice notice.'), (V?.Ko ?? []).map(o => `<button class="rf-chip${o.value === S.locale ? ' on' : ''}" data-act="lang" data-v="${o.value}">${esc(o.label)}</button>`).join('')) +
    `<div class="rf-setrow rf-unlrow"><div class="tx"><b>${L('Modo sin límites', 'No-limits mode')}</b><div>${L('Permite escribir valores fuera de los límites del editor y aplicar recetas con valores extremos (se marcan en naranja). Viene desactivado: sin él, todo funciona con los límites de siempre.', 'Lets you type values outside the editor limits and apply recipes with extreme values (shown in orange). Off by default: without it, everything keeps the usual limits.')}</div><div class="rf-warnline">⚠ ${L('Los valores extremos pueden romper el juego o la partida. Haz copia antes y úsalo bajo tu responsabilidad.', 'Extreme values can break the game or your save. Back up first and use it at your own risk.')}</div></div><div class="rf-row"><button class="rf-sw" role="switch" aria-checked="${S.unlimited}" data-act="unlimited" aria-label="${L('Modo sin límites', 'No-limits mode')}"><span></span></button><span>${S.unlimited ? L('Activado', 'On') : L('Desactivado', 'Off')}</span></div></div>` +
    row(L('Tamaño del texto', 'Text size'), L('También con el botón Aa de arriba.', 'Also with the Aa button above.'), `<div class="rf-seg">${SCALES.map((s, i) => `<button class="rf-chip${i === scaleIdx ? ' on' : ''}" data-act="scale" data-v="${i}">${L(s[0], s[1])}</button>`).join('')}</div>`) +
    row(L('Vista del vehículo', 'Vehicle view'), L('Qué se ve al abrir un vehículo. Con la portada, la ficha abre al instante y el modelo 3D solo se carga al pulsar «Modelo 3D».', 'What you see when you open a vehicle. With the cover, it opens instantly and the 3D model only loads when you click “3D model”.'), [['0', L('Modelo 3D', '3D model')], ['1', L('Portada (más rápido)', 'Cover (faster)')]].map(([v, lb]) => `<button class="rf-chip${rfCoverFirst() === (v === '1') ? ' on' : ''}" data-act="rf-cover" data-v="${v}">${esc(lb)}</button>`).join('')) +
    row(L('Bandeja del sistema', 'System tray'), L('En la bandeja, Roadforge no dibuja nada y gasta muy poco; la arena infinita sigue funcionando con F9. Clic en el icono para volver.', 'In the tray, Roadforge draws nothing and uses very little; infinite sand keeps working with F9. Click the icon to come back.'), window.rfx ? `<button class="rf-chip${S.tray?.minimizeToTray ? ' on' : ''}" data-act="rf-traymin" aria-pressed="${!!S.tray?.minimizeToTray}">${esc(L('Al minimizar, ir a la bandeja', 'Minimize to tray'))}</button><button class="rf-chip${S.tray?.startMinimized ? ' on' : ''}" data-act="rf-traystart" aria-pressed="${!!S.tray?.startMinimized}">${esc(L('Arrancar en la bandeja', 'Start in the tray'))}</button><button class="rf-ghost" data-act="rf-trayhide">${esc(L('Ir a la bandeja ahora', 'Send to tray now'))}</button>` : '') +
    (window.rfx?.trayLaunch ? row(L('Lanzar RoadCraft', 'Launch RoadCraft'), L('Abre el juego (por Steam si está instalado ahí) y pasa Roadforge a la bandeja, con la arena infinita y el velocímetro listos. Roadforge no se abre solo con Windows ni con el juego.', 'Opens the game (through Steam if it is installed there) and sends Roadforge to the tray, with infinite sand and the speedometer ready. Roadforge does not start by itself with Windows or with the game.'), `<button class="rf-prim" data-act="rf-launch">${esc(L('Lanzar RoadCraft', 'Launch RoadCraft'))}</button>`) : '') +
    row(L('Copia de fábrica del juego', 'Factory copy of the game'), esc(!S.fab ? L('Comprobando…', 'Checking…') : S.fab.exists ? L('Guardada. «Restaurar el original» la usa sola.', 'Saved. “Restore original” uses it automatically.') : L('Todavía no hay. Se guarda sola en cuanto Roadforge encuentra el juego sin cambios (por ejemplo, después de verificar los archivos en Steam).', 'Not yet. It is saved automatically as soon as Roadforge finds the unmodified game (for example after verifying the files in Steam).')), `<button class="rf-ghost" data-act="rf-fabfind" ${S.fab?.exists ? 'disabled' : ''}>${esc(L('Buscar ahora', 'Look now'))}</button>`) +
    row(L('Copias de seguridad', 'Backups'), esc(S.recipe?.backups || 'Documentos\\RoadCraft_copias_pak'), `<button class="rf-ghost" data-act="rc-backups">${L('Abrir carpeta', 'Open folder')}</button>`) +
    row(L('Editor de mods oficial', 'Official mod editor'), L('Abre la herramienta de mods de RoadCraft, si la tienes instalada.', 'Opens the RoadCraft mod tool, if installed.'), `<button class="rf-ghost" data-act="mod-editor">${L('Abrir', 'Open')}</button>`) +
    row(L('Créditos', 'Credits'), L('Basado en Auralis RoadCraft Studio de OscarD0823 (licencia MIT).', 'Based on Auralis RoadCraft Studio by OscarD0823 (MIT license).'), `<button class="rf-ghost" data-act="credits">GitHub</button>`) + `</div>`;
}

// ------------------------------------------------------------------ eventos
async function act(a, v, el) {
  switch (a) {
    case 'home': return goTaller();
    case 'libpanel': libOpen = !libOpen; try { localStorage.setItem('rf.libPanel', libOpen ? 'on' : 'off'); } catch {} { const lp = $('#rf-libpanel'); if (lp) lp.classList.toggle('closed', !libOpen); } paintLib(); setTimeout(() => { dispatchEvent(new Event('resize')); }, 30); return;
    case 'libgrid': return go('library');
    case 'viewmenu': { const w = el.closest('.rf-viewmenu'); const open = !w.classList.contains('open'); w.classList.toggle('open', open); el.setAttribute('aria-expanded', String(open)); return; }
    case 'view3d': setView3d(v); return;
    case 'rf-cover': try { localStorage.setItem('rf.coverFirst', v === '1' ? '1' : '0'); } catch {} return render();
    case 'rf-traymin': try { S.tray = await window.rfx.traySet({ minimizeToTray: !S.tray?.minimizeToTray }); } catch (err) { fail(err); } return render();
    case 'rf-gearlink': try { localStorage.setItem('rf.gearLink', gearLinkOn() ? '0' : '1'); } catch {} paintRight(entryById(S.sel)); return;
    case 'rf-traystart': try { S.tray = await window.rfx.traySet({ startMinimized: !S.tray?.startMinimized }); } catch (err) { fail(err); } return render();
    case 'rf-launch': try { const r = await window.rfx.trayLaunch(); if (!r?.ok) throw new Error(r?.message || 'RoadCraft'); } catch (err) { fail(err); } return;
    case 'rf-trayhide': try { await window.rfx.trayHide(); } catch (err) { fail(err); } return;
    case 'rf-fabfind': { busy(L('Buscando la copia de fábrica…', 'Looking for the factory copy…')); try { const f = await window.rfx.factoryStatus(true); if (!f.ok) throw new Error(f.message); S.fab = f.data; toast(f.data.exists ? 'success' : 'error', f.data.exists ? L('Copia de fábrica guardada', 'Factory copy saved') : L('No se encontró el juego sin cambios', 'The unmodified game was not found')); } catch (err) { fail(err); } finally { busy(null); render(); } return; }
    case 'goto': { const vw = globalThis.__rfViewer; if (!vw?.rfGoto) return; const [k, i] = String(v).split(':'); vw.rfGoto(k, Number(i) || 0); return; }
    case 'settings': return go('settings');
    case 'cat': return go('library', { cat: v });
    case 'go': return go(v);
    case 'chip': S.chip = v; return render();
    case 'sortmenu': S.sortOpen = !S.sortOpen; return render();
    case 'sort': S.sort = v; S.sortOpen = false; return render();
    case 'open': { const e = entryById(v); if (!e) return; draftOf(e); libScroll = $('.rf-liblist')?.scrollTop ?? libScroll; return go('ficha', { sel: v }); }
    case 'back': return go('library');
    case 'nav-back': return navBack();
    case 'sand': M.checkedAt = S.scan?.scannedAt; M.sand = false; setTimeout(() => { M.sand = true; }, 0); return;
    case 'road': M.checkedAt = S.scan?.scannedAt; M.road = false; setTimeout(() => { M.road = true; }, 0); return;
    case 'gauges': return openGauges();
    case 'aa': scaleIdx = (scaleIdx + 1) % SCALES.length; return applyScale();
    case 'theme': applyTheme(v); try { localStorage.setItem(THEME_KEY, document.documentElement.dataset.rfTheme); } catch {} return render();
    case 'refcolor': if (Object.hasOwn(REFERENCE_COLORS, v)) { referenceColor = v; try { localStorage.setItem(REFERENCE_COLOR_KEY, referenceColor); } catch {} syncViewer(); } return render();
    case 'scale': scaleIdx = +v; return applyScale();
    case 'lang': return setLocale(v);
    case 'unlimited': return setUnlimited(!S.unlimited);
    case 'drop-missing': for (const id of Object.keys(D.entries)) if (!entryById(id)) delete D.entries[id]; saveDrafts(); return render();
    // ficha
    case 'frame': return globalThis.__rfViewer?.rfFrameVehicle();
    case 'dims':
      showDims = !showDims;
      try { localStorage.setItem('rf.dims', showDims ? 'on' : 'off'); } catch {}
      el.setAttribute('aria-pressed', String(showDims));
      return syncViewer();
    case 'reference':
      originalReference = originalReference === 'edges' ? 'off' : 'edges';
      try { localStorage.setItem(REFERENCE_KEY, originalReference); } catch {}
      el.setAttribute('aria-pressed', String(originalReference === 'edges'));
      return syncViewer();
    case 'tab': { if (S.tab === v && !S.tabShut) { S.tabShut = true; paintRight(entryById(S.sel)); return; } S.tab = v; S.tabShut = false; paintRight(entryById(S.sel)); const tb = document.getElementById('rf-tab-' + v); tb?.focus({ preventScroll: true }); const acc = $('#rf-components'); if (tb && acc) acc.scrollTop = Math.max(0, tb.offsetTop - acc.offsetTop - 4); return; }
    case 'reset': {
      const e = entryById(S.sel);
      const p = e?.parameters.find(x => x.id === v);
      if (!p || p.referenceMissing) return;
      if (same(p.value, p.original)) return setParam(v, p.original, { full: true });
      // 7.4.0: valor de fábrica guardado en Roadforge, sin elegir archivos.
      try {
        busy(L('Restaurando…', 'Restoring…'));
        const r = await RC().save({ filePath: e.id, values: { [p.id]: p.original }, applyToVariants: draftOf(e).applyToVariants !== false });
        if (!r.ok) throw new Error(r.message);
        applyScan(await RC().scan());
      } catch (err) { busy(null); return fail(err); }
      busy(null);
      setParam(v, p.original, { full: true });
      await loadRecipe();
      return;
    }
    case 'preset': return setParam(v, numJS(el.dataset.x), { full: true });
    case 'toggle': { const e = entryById(S.sel); const p = e.parameters.find(x => x.id === v); return setParam(v, !curVal(e, p), { full: true }); }
    case 'discard': { const e = entryById(S.sel); delete D.entries[e.id]; draftOf(e); saveDrafts(); return render(); }
    case 'preview-paint': S.useCompanyPaint = !S.useCompanyPaint; S.viewerKey++; return render();
    case 'restore': return restoreEntry();
    case 'save': return saveEntry();
    case 'wheels': { const e = entryById(S.sel); M.wheels = false; M.item = e.id; M.name = splitName(e).title; setTimeout(() => { M.wheels = true; }, 60); return; }
    case 'img': { const e = entryById(S.sel); try { const u = await RC().chooseImage(e.id); if (u) { e.imageUrl = u; toast('success', L('Imagen guardada', 'Image saved')); } } catch (err) { fail(err); } return; }
    case 'file': { const e = entryById(S.sel); return RC().openFile(e.id); }
    // ajustes
    case 'choose-install': {
      if (Object.keys(D.entries).some(pending)) return toast('error', t('pendingBeforePath'));
      try { const r = await RC().chooseInstall(); if (r) { D.entries = {}; saveDrafts(); applyScan(r); render(); loadMods(); loadRecipe(); } } catch (err) { fail(err); } return;
    }
    case 'rescan': return scan();
    case 'open-game': return RC().openSourceFolder();
    case 'mod-editor': { const r = await RC().launchModEditor(); if (!r.ok) toast('error', editorError(r.message) || t('error')); return; }
    case 'credits': return RC().openProjectLink('repository');
    // mods
    case 'mods-folder': return MODS().openFolder();
    case 'mods-game': return MODS().openGame();
    case 'mod-pick': { const r = await MODS().pick(); if (!r.ok) { S.modResult = `<div class="rf-box err">${esc(r.message)}</div>`; return render(); } if (r.data) { S.modPreview = r.data; S.modResult = ''; render(); } return; }
    case 'mod-cancel': S.modPreview = null; return render();
    case 'mod-import-vehicle': {
      const zip = S.modPreview?.zip;
      if (!zip || S.busy) return;
      busy(L('Verificando el mod…', 'Verifying the mod…'));
      const result = await MODS().importVehicle(zip);
      busy(null);
      if (!result.ok) return fail(result.message);
      S.modPreview = null;
      await loadMods();
      return render();
    }
    case 'mod-install': {
      const p = S.modPreview; if (!p) return;
      if (!await ask(L('Instalar', 'Install') + ' ' + rfName(p.name).t, `<p>${L('Cierra RoadCraft antes de seguir.', 'Close RoadCraft first.')}</p><p>${L('Se guardará una copia de los archivos que reemplaza y luego se colocará el mod.', 'A backup of replaced files is made, then the mod is placed.')}${p.touchesOther ? ' ' + L('Después se volverán a aplicar tus modificaciones.', 'Your modifications are re-applied afterwards.') : ''}</p>`, L('Instalar', 'Install'))) return;
      S.modPreview = null; return modOp(() => MODS().install(p.zip), L('Preparando…', 'Preparing…'), d => `${rfName(d.name).t} ${L('instalado', 'installed')}`);
    }
    case 'mod-un': {
      const x = S.mods.mods.find(m => m.id === v); if (!x) return;
      if (!await ask(L('Desinstalar', 'Uninstall') + ' ' + rfName(x.name).t, `<p>${L('Cierra RoadCraft antes de seguir.', 'Close RoadCraft first.')}</p><p>${L('Se devolverán los archivos originales del juego y se borrarán los archivos nuevos del mod.', 'Original files are restored and the mod files removed.')}${x.touchesOther ? ' ' + L('Tus modificaciones se mantienen.', 'Your modifications are kept.') : ''}</p>`, L('Desinstalar', 'Uninstall'))) return;
      return modOp(() => MODS().uninstall(v), L('Desinstalando…', 'Uninstalling…'), d => `${rfName(d.name).t} ${L('desinstalado', 'uninstalled')}`);
    }
    case 'mod-off': {
      const x = S.mods.mods.find(m => m.id === v); if (!x) return;
      if (!await ask(L('Desactivar', 'Disable') + ' ' + rfName(x.name).t, `<p>${L('Cierra RoadCraft antes de seguir.', 'Close RoadCraft first.')}</p><p>${L('Se quita el mod del juego (con tus modificaciones encima) y se guarda una copia de su .zip para volver a activarlo cuando quieras.', 'The mod is removed and a copy of its .zip is kept so you can enable it again.')}</p>`, L('Desactivar', 'Disable'))) return;
      return modOp(() => MODS().disable(v), L('Desactivando…', 'Disabling…'), d => `${rfName(d.name).t} ${L('desactivado', 'disabled')}`);
    }
    case 'mod-on': {
      const x = S.modsDisabled.find(m => m.key === v); if (!x) return;
      if (!x.vehicleBundle && !await ask(L('Activar', 'Enable') + ' ' + rfName(x.name).t, `<p>${L('Cierra RoadCraft antes de seguir.', 'Close RoadCraft first.')}</p><p>${L('Se vuelve a instalar desde la copia guardada.', 'It is reinstalled from the saved copy.')}</p>`, L('Activar', 'Enable'))) return;
      return modOp(() => MODS().enable(v), L('Activando…', 'Enabling…'), d => `${rfName(d.name).t} ${L('activado', 'enabled')}`);
    }
    case 'mod-drop': {
      const x = S.modsDisabled.find(m => m.key === v); if (!x) return;
      if (!await ask(L('Quitar', 'Remove') + ' ' + rfName(x.name).t, `<p>${L('Se borra la copia guardada del .zip. El mod ya no está en el juego.', 'The saved .zip copy is deleted. The mod is not in the game.')}</p>`, L('Quitar', 'Remove'))) return;
      await MODS().dropDisabled(v); await loadMods(); return render();
    }
    case 'mod-forget': {
      const x = S.mods.mods.find(m => m.id === v); if (!x) return;
      if (!await ask(L('Quitar de la lista', 'Remove from list'), `<p>«${esc(rfName(x.name).t)}» ${L('ya no está en el juego. Se quita de la lista y se borra su copia de seguridad antigua.', 'is no longer in the game. It is removed from the list.')}</p>`, L('Quitar', 'Remove'))) return;
      await MODS().forget(v); await loadMods(); return render();
    }
    case 'nexus': return MODS().openUrl('https://www.nexusmods.com/roadcraft/mods/' + encodeURIComponent(v));
    // mis modificaciones
    case 'rchip': S.recipeChip = v; return render();
    case 'grp': S.recipeOpen[v] = !S.recipeOpen[v]; return render();
    case 'rc-check': { busy(L('Comprobando el juego…', 'Checking the game…')); const r = await RCSS().check(); busy(null); S.recipeResult = r.ok ? recipeResultHtml(r.data, L('Comprobación (no se ha cambiado nada)', 'Check (nothing changed)')) : `<div class="rf-box err">${esc(r.message)}</div>`; await loadRecipe(); return render(); }
    case 'rc-apply': {
      if (!await ask(L('Aplicar tus modificaciones', 'Apply your modifications'), `<p>${L('Se hará una copia del pak actual, se aplicarán los cambios activos y se borrará la caché para que el juego la regenere.', 'The current pak is backed up, active changes applied and the cache cleared.')}</p><p>${L('RoadCraft tiene que estar cerrado.', 'RoadCraft must be closed.')}</p>`, L('Aplicar', 'Apply'))) return;
      busy(L('Aplicando… (puede tardar un minuto)', 'Applying… (may take a minute)')); const r = await RCSS().apply(); busy(null);
      S.recipeResult = r.ok ? recipeResultHtml(r.data, r.data.changed ? L('Aplicado', 'Applied') : r.data.summary.otros ? L('Cambios sin aplicar', 'Changes not applied') : L('Nada que cambiar: ya estaba todo', 'Nothing to change')) : `<div class="rf-box err">${esc(r.message)}</div>`;
      await loadRecipe(); if (r.ok) scan(); return render();
    }
    case 'rc-keep': {
      const result = await RCSS().keepGame();
      if (!result.ok) fail(result.message);
      else { const d = result.data || {}; const n = (d.adopted || 0) + (d.removed || 0) + (d.paused || 0);
        toast('success', n ? L(`Se conserva lo del juego. Receta actualizada con tus cambios manuales: ${n} ajuste(s).`, `Current game files kept. Recipe updated with your manual changes: ${n} setting(s).`) : L('Se conserva lo del juego. La receta ya coincidía.', 'Current game files kept. The recipe already matched.')); }
      await loadRecipe();
      return render();
    }
    case 'rc-del-op':
    case 'rc-del-grp': {
      // 7.5.1: borrar de la receta (no toca el juego)
      let items = [], what = '';
      if (a === 'rc-del-op') {
        const it = (S.recipe?.groups ?? []).flatMap(g => g.items).find(i => String(i.i) === String(v) && i.key === el.dataset.key); if (!it) return;
        items = [{ i: it.i, key: it.key }]; what = `<p><b>${esc(it.label)}</b></p>`;
      } else {
        const g = recipeGroups().find(g => g.name === v); if (!g) return;
        items = g.shown.map(i => ({ i: i.i, key: i.key }));
        what = `<p><b>${esc(g.displayName || g.name)}</b> · ${items.length} ${L(items.length === 1 ? 'cambio' : 'cambios', items.length === 1 ? 'change' : 'changes')}${S.recipeQ.trim() ? ` ${L('(solo los que coinciden con la búsqueda)', '(only those matching the search)')}` : ''}</p>`;
      }
      if (!await ask(L('Borrar de Mis modificaciones', 'Delete from My modifications'), what +
        `<p>${L('Se quita de la receta: ya no se aplicará ni aparecerá en esta lista. No cambia los archivos del juego: si ya estaba aplicado, el valor sigue en el juego. Si quieres volver al valor de fábrica, pulsa antes «Restaurar».', 'It is removed from the recipe: it will no longer be applied or listed here. Game files are not changed: if it was already applied, the value stays in the game. To go back to the factory value, use Restore first.')}</p>` +
        `<p class="rf-small">${L('Antes se guarda una copia de la receta en Documentos\\RoadCraft_copias_pak\\Mis_modificaciones.', 'A copy of the recipe is saved first in Documents\\RoadCraft_copias_pak\\Mis_modificaciones.')}</p>`,
        L('Borrar', 'Delete'))) return;
      const r = await RCSS().removeOps(items);
      if (!r.ok) fail(r.message); else toast('success', L('Borrados de la receta: ', 'Deleted from the recipe: ') + r.data.count);
      await loadRecipe(); return render();
    }
    case 'rc-del-missing': {
      if (!await ask(L('Borrar lo que ya no existe', 'Delete what no longer exists'),
        `<p>${L('Se volverá a comprobar la receta y se borrarán los cambios de vehículos o ajustes que el juego ya no tiene. No se tocan los archivos del juego. Antes se guarda una copia de la receta.', 'Roadforge will check the recipe again and delete changes for vehicles or settings the game no longer has. Game files are not changed. The recipe is backed up first.')}</p>`,
        L('Borrar', 'Delete'))) return;
      busy(L('Comprobando la receta…', 'Checking the recipe…'));
      try {
        const result = await RCSS().removeMissing(); if (!result.ok) throw new Error(result.message);
        const check = await RCSS().check(); if (!check.ok) throw new Error(check.message);
        S.recipeResult = recipeResultHtml(check.data, L('Comprobación (archivos del juego intactos)', 'Check (game files unchanged)'));
        toast('success', L('Borrados de la receta: ', 'Deleted from the recipe: ') + result.data.count);
        await loadRecipe();
      } catch (error) { fail(error); }
      finally { busy(null); render(); }
      return;
    }
    case 'rc-disable-missing': {
      if (!await ask(L('Desactivar ajustes no encontrados', 'Disable missing settings'),
        `<p>${L('Se volverá a comprobar la receta y se desactivarán solo los ajustes que el juego ya no encuentra. Se guardará una copia de la receta.', 'Roadforge will check the recipe again, disable only settings the game cannot find, and back up the recipe.')}</p>`,
        L('Desactivar', 'Disable'))) return;
      busy(L('Comprobando la receta…', 'Checking the recipe…'));
      try {
        const result = await RCSS().disableMissing();
        if (!result.ok) throw new Error(result.message);
        const check = await RCSS().check();
        if (!check.ok) throw new Error(check.message);
        S.recipeResult = recipeResultHtml(check.data, L('Comprobación (archivos del juego intactos)', 'Check (game files unchanged)'));
        toast('success', L('Ajustes desactivados: ', 'Settings disabled: ') + result.data.count);
        await loadRecipe();
      } catch (error) { fail(error); }
      finally { busy(null); render(); }
      return;
    }
    case 'rc-clean-range':
    case 'rc-factory-op':
    case 'rc-factory-vehicle':
    case 'rc-factory': {
      if (a === 'rc-factory-vehicle') { // 7.4.0: con los valores de fábrica guardados del vehículo
        const ve = entryById(v); const list = ve ? [ve, ...variantsOf(ve)] : []; const n = list.reduce((sum, x) => sum + factoryChanges(x).length, 0);
        if (n) {
          if (!await ask(L('Restaurar vehículo', 'Restore vehicle'), restoreAskHtml(n), L('Restaurar', 'Restore'))) return;
          try { busy(L('Restaurando valores de fábrica…', 'Restoring factory values…')); await restoreStored(list); for (const x of list) delete D.entries[x.id]; saveDrafts(); applyScan(await RC().scan());
            S.recipeResult = `<div class="rf-box ok">${esc(L('Valores de fábrica restaurados en', 'Factory values restored on'))} ${esc(splitName(ve).title)}.</div>`; }
          catch (err) { S.recipeResult = `<div class="rf-box err">${esc(err?.message || String(err))}</div>`; }
          finally { busy(null); }
          await loadRecipe(); return render();
        }
      }
      const scope = a === 'rc-clean-range' ? { outOfRange: true } : a === 'rc-factory-op' ? { index: Number(v), key: el.dataset.key } : a === 'rc-factory-vehicle' ? { vehicles: [v.split('::').at(-1)] } : undefined;
      const result = await RCSS().restoreFactory(scope);
      if (result.ok && !result.data) return;
      S.recipeResult = result.ok
        ? `<div class="rf-box ok">${a === 'rc-clean-range' ? L('Ajustes retirados: ', 'Settings removed: ') + result.data.removed + '. ' : ''}${L('Original restaurado. Copia de seguridad en', 'Factory PAK restored. Backup saved to')} ${esc(result.data.backup)}</div>`
        : `<div class="rf-box err">${esc(result.message)}</div>`;
      await loadRecipe();
      if (result.ok) scan();
      return render();
    }
    case 'rc-restore': {
      if (!await ask(L('Volver a la copia anterior', 'Back to previous copy'), `<p>${L('Se repondrá el pak guardado en la última copia:', 'The pak from the last copy will be restored:')}</p><p class="rf-small">${esc(S.recipe?.latestBackup || '')}</p>`, L('Restaurar', 'Restore'))) return;
      busy(L('Restaurando…', 'Restoring…')); const r = await RCSS().restore(); busy(null);
      S.recipeResult = r.ok ? `<div class="rf-box ok">${L('Restaurado desde', 'Restored from')} ${esc(r.data.restoredFrom)}</div>` : `<div class="rf-box err">${esc(r.message)}</div>`;
      await loadRecipe(); if (r.ok) scan(); return render();
    }
    case 'rc-pick': { const r = await RCSS().pickGame(); if (!r.ok) S.recipeResult = `<div class="rf-box err">${esc(r.message)}</div>`; await loadRecipe(); return render(); }
    case 'rc-backups': return RCSS().openBackups();
    case 'rc-export': { const r = await RCSS().exportRecipe(); if (r.ok && r.data) toast('success', L('Receta guardada en ', 'Recipe saved to ') + r.data); return; }
    case 'rc-import': { const r = await RCSS().importRecipe(); if (r.ok && r.data) toast('success', `${L('Receta cargada', 'Recipe loaded')}: ${r.data.added} ${L('nuevos', 'new')}, ${r.data.updated} ${L('actualizados', 'updated')}`); else if (!r.ok) fail(r.message); await loadRecipe(); return render(); }
    // partidas
    case 'slot': S.savesLoading = true; render(); await openSave(v, false); S.savesLoading = false; return render();
    case 'rf8-cis': return openCistern();
    case 'stab': S.saveTab = v; return render();
    case 'sv-hm': { const sv = S.save; if (!sv?.hardmode) return; const k = el.dataset.k; const x = v === 'true' ? true : v === 'false' ? false : Number(v); sv.hardmode[k] = x; return render(); }
    case 'saves-find': return loadSaves(true);
    case 'saves-open': {
      try { const r = await RC().chooseSaveGame(); if (r) { S.save = structuredClone(r); if (!S.saves.some(s => s.filePath === r.filePath)) S.saves.unshift({ filePath: r.filePath, slotName: r.slotName, profileId: r.profileId, modifiedAt: r.modifiedAt, size: 0 }); render(); } } catch (err) { fail(err); } return;
    }
    case 'trk-all': for (const x of S.save?.trucks ?? []) if (!x.missing) x.unlocked = v === '1'; return render();
    case 'maps-unlock': for (const x of S.save?.maps ?? []) if (!x.dlc) x.unlocked = true; return render();
    case 'maps-prog': { const n = +v; for (const x of S.save?.maps ?? []) { if (n === 100 && x.dlc && !x.unlocked) continue; x.progress = n; if (n === 100) { x.unlocked = true; x.completed = true; } } return render(); }
    case 'save-write': return writeSave();
    case 'trk': { const x = S.save?.trucks.find(t => t.id === v); if (!x || x.missing) return; x.unlocked = !x.unlocked; return render(); }
    case 'sfilter': S.saveFilter = v; document.querySelectorAll('.rf-stabs .rf-chip').forEach(b => b.classList.toggle('on', b.dataset.v === v)); return svFilterCards();
    case 'save-discard': { const b = svBaseline(); if (!b || !await ask(L('Descartar cambios', 'Discard changes'), `<p>${L('Se perderán los cambios sin guardar de esta partida.', 'Unsaved changes to this save will be lost.')}</p>`, L('Descartar', 'Discard'))) return; S.save = structuredClone(b); return render(); }
    case 'sbk-make': { busy(L('Haciendo copia…', 'Backing up…')); try { const r = await RC().makeSaveBackup(S.save?.filePath); if (!r?.ok) throw new Error(r?.message); toast('success', L('Copia hecha', 'Backup made')); S.saveBackups = null; } catch (e) { fail(e); } finally { busy(null); } return render(); }
    case 'sbk-folder': { const r = await RC().showSaveFolder(S.save?.filePath); if (!r?.ok) fail(r?.message); return; }
    case 'sbk-compare': return svCompare(v);
    case 'map-sel': S.mapSel = v; render(); return svLoadMap(v);
    case 'map-fogview': S.mapFog = S.mapFog === false; return render();
    case 'map-fog': return svClearFog();
    case 'bld': return el.dataset.k === 'discovered' ? svBuildingToggle(v, el.dataset.x, 'discovered') : undefined;
    case 'sbk-restore': return svRestore(v);
  }
}
function fitRoot() { document.documentElement.dataset.rfScale = String(scaleIdx); const r = $('#rf'); if (!r) return; const z = SCALES[scaleIdx][2]; document.documentElement.style.zoom = ''; r.style.zoom = String(z); r.style.height = (window.innerHeight / z) + 'px'; const m = document.querySelector('.rf-vue-modals'); if (m) { m.style.zoom = ''; m.style.setProperty('--rfvh', window.innerHeight + 'px'); m.style.setProperty('--rfvw', window.innerWidth + 'px'); } }
function applyScale() {
  document.documentElement.dataset.rfScale = String(scaleIdx); try { localStorage.setItem('rf.textScale2', String(scaleIdx)); } catch {} fitRoot(); render(); }
async function setUnlimited(on) {
  try { const r = await RC().setUnlimited(!!on); S.unlimited = r === true; } catch (err) { return fail(err); }
  toast(S.unlimited ? 'warning' : 'success', S.unlimited ? L('Modo sin límites activado. Los valores fuera de rango se marcan en naranja.', 'No-limits mode on. Out-of-range values are shown in orange.') : L('Modo sin límites desactivado. Vuelven los límites de siempre.', 'No-limits mode off. The usual limits are back.'));
  await loadRecipe(); render();
}

// ------------------------------------------------------------------ VELOCÍMETRO (7.5.0)
// Relojes de velocidad y revoluciones encima del juego (rf-gauges.exe, ver build/rf-gauges.cjs).
let gaugesTimer = null;
const GSTYLES = [
  ['plate', 'Placa de cabina', 'Cockpit plate', 'Chapa naranja atornillada', 'Bolted orange panel'],
  ['loose', 'Relojes sueltos', 'Loose gauges', 'Esferas negras y bisel cromado', 'Black dials, chrome bezel'],
  ['classic', 'Clásico crema', 'Classic cream', 'Esfera crema de camión antiguo', 'Vintage truck cream dial'],
  ['industrial', 'Industrial', 'Industrial', 'Grafito y bisel amarillo', 'Graphite and yellow bezel'],
  ['military', 'Militar', 'Military', 'Verde oliva con tornillos', 'Olive drab with bolts'],
  ['carbon', 'Deportivo carbono', 'Carbon sport', 'Carbono y luces de cambio', 'Carbon and shift lights'],
  ['digital', 'Digital LCD', 'Digital LCD', 'Pantalla ámbar', 'Amber display'],
  ['hud', 'HUD mínimo', 'Minimal HUD', 'Arcos finos, lo que menos tapa', 'Thin arcs, least intrusive'],
];
async function openGauges() {
  if (!window.rfg || document.querySelector('.rf-gmodal')) return;
  const m = document.createElement('div'); m.className = 'rf-modal rf-gmodal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
  m.setAttribute('aria-label', L('Velocímetro y revoluciones', 'Speedometer and RPM'));
  const pv = {};
  let g = null;
  try { g = await window.rfg.get(); } catch (e) { return fail(e); }
  S.gauges = g;
  const keyName = k => ({ Insert: L('Insert', 'Insert'), Home: L('Inicio', 'Home'), End: L('Fin', 'End'), PageUp: L('Re Pág', 'Page Up'), PageDown: L('Av Pág', 'Page Down'), Pause: L('Pausa', 'Pause'), ScrollLock: L('Bloq Despl', 'Scroll Lock') }[k] || k);
  const stateTxt = () => {
    const st = g?.state || {}, c = g?.cfg || {};
    if (!g?.windows) return ['off', L('Solo funciona en Windows.', 'Windows only.')];
    if (st.err === 'missing') return ['bad', L('Falta rf-gauges.exe. Vuelve a instalar Roadforge.', 'rf-gauges.exe is missing. Reinstall Roadforge.')];
    if (!c.enabled) return ['off', L('Desactivado.', 'Off.')];
    if (!st.game) return ['off', L('RoadCraft está cerrado. Los relojes aparecen al conducir.', 'RoadCraft is closed. The gauges appear while driving.')];
    if (st.err) return ['bad', st.err];
    if (!st.driving) return ['wait', L('RoadCraft abierto. Los relojes aparecen al conducir con el motor encendido.', 'RoadCraft running. The gauges appear while driving with the engine on.')];
    const sp = Math.round(Math.abs(st.speed || 0)), rpm = Math.round(st.rpm || 0);
    const scale = st.menu ? L(' · ocultos por Tab/Esc (vuelven al acelerar)', ' · hidden by Tab/Esc (back when you accelerate)') : '';
    const hid = st.hidden ? L(` · ocultos (pulsa ${keyName(c.key)})`, ` · hidden (press ${keyName(c.key)})`) : '';
    return ['ok', L(`Conduciendo: ${sp} km/h · ${rpm} rpm`, `Driving: ${sp} km/h · ${rpm} rpm`) + scale + hid];
  };
  const paint = () => {
    const c = g.cfg; const [cls, txt] = stateTxt(); const st = g.state || {};
    const card = (v, t, d) => `<button type="button" class="rf-gstyle${c.style === v ? ' on' : ''}" data-g="style" data-v="${v}" aria-pressed="${c.style === v}"><span class="img">${pv[v] ? `<img src="${pv[v]}" alt="">` : `<i class="rf-loader"></i>`}</span><b>${esc(t)}</b><small>${esc(d)}</small></button>`;
    m.innerHTML = `<div><h3>${L('Velocímetro y revoluciones', 'Speedometer and RPM')}</h3><div class="bd">` +
      `<p>${L('Relojes encima del juego con la velocidad y las revoluciones del vehículo que conduces, también con la cámara exterior. El velocímetro marca de 0 a 120 km/h y el cuentarrevoluciones se ajusta al motor de cada vehículo. Se ocultan al pulsar Tab (mapa, vehículos, misiones) o Esc (menú del juego) y vuelven solos en cuanto aceleras.', 'Gauges on top of the game with the speed and RPM of the vehicle you drive, also with the outside camera. The speedometer reads 0–120 km/h and the tachometer fits each engine. They hide when you press Tab (map, vehicles, missions) or Esc (game menu) and come back as soon as you accelerate.')}</p>` +
      `<label class="rf-tog rf-gtog"><span>${L('Mostrar los relojes en el juego', 'Show the gauges in the game')}</span><input type="checkbox" role="switch" data-g="enabled" ${c.enabled ? 'checked' : ''}><i></i></label>` +
      `<div class="rf-gstate ${cls}" role="status"><i></i><span>${esc(txt)}</span></div>` +
      `<div class="rf-gsec"><h4>${L('Estilo', 'Style')} <span class="rf-gsub">${L('También se cambia en el juego: tecla para mover y luego ← →', 'Also in game: move key, then ← →')}</span></h4><div class="rf-gstyles">${GSTYLES.map(s => card(s[0], L(s[1], s[2]), L(s[3], s[4]))).join('')}</div></div>` +
      `<div class="rf-gsec rf-ggrid"><label><span>${L('Tamaño', 'Size')} <em>${c.size} %</em></span><input type="range" min="60" max="160" step="5" value="${c.size}" data-g="size"></label>` +
      `<label><span>${L('Opacidad', 'Opacity')} <em>${c.opacity} %</em></span><input type="range" min="40" max="100" step="5" value="${c.opacity}" data-g="opacity"></label>` +
      `<label><span>${L('Tecla para mostrar u ocultar', 'Key to show or hide')}</span><select data-g="key">${(g.keys || []).map(k => `<option value="${k}" ${k === c.key ? 'selected' : ''}>${esc(keyName(k))}</option>`).join('')}</select></label>` +
      `<label><span>${L('Tecla para mover', 'Key to move')}</span><select data-g="movekey">${(g.keys || []).map(k => `<option value="${k}" ${k === c.movekey ? 'selected' : ''}>${esc(keyName(k))}</option>`).join('')}</select></label></div>` +
      `<div class="rf-gsec"><h4>${L('Posición en pantalla', 'Position on screen')}</h4><div class="rf-grow"><button class="rf-prim" data-g="place" ${c.enabled ? '' : 'disabled'}>${st.edit ? L('Terminar de colocar', 'Finish placing') : L('Colocar en pantalla', 'Place on screen')}</button><button class="rf-ghost" data-g="reset" ${c.enabled ? '' : 'disabled'}>${L('Posición inicial', 'Default position')}</button></div>` +
      `<p class="rf-gnote">${st.edit ? L('Arrastra los relojes con el ratón. Rueda o +/−: tamaño. ← →: estilo. Intro, Esc o clic derecho: terminar.', 'Drag the gauges with the mouse. Wheel or +/−: size. ← →: style. Enter, Esc or right-click: done.') : L(`En el juego: ${keyName(c.key)} los muestra u oculta. ${keyName(c.movekey)} te deja moverlos con el ratón dentro de la pantalla del juego, cambiar el tamaño con la rueda y el estilo con ← →; pulsa ${keyName(c.movekey)} otra vez (o Intro) para volver a jugar. Tab y Esc los ocultan; vuelven al acelerar o con ${keyName(c.key)}.`, `In game: ${keyName(c.key)} shows or hides them. ${keyName(c.movekey)} lets you move them with the mouse inside the game screen, resize them with the wheel and change the style with ← →; press ${keyName(c.movekey)} again (or Enter) to go back to the game. Tab and Esc hide them; they come back when you accelerate or with ${keyName(c.key)}.`)}</p></div>` +
      `<p class="rf-gnote">${L('Pon RoadCraft en «Ventana sin bordes»: en pantalla completa exclusiva no se ven. Lee la memoria del juego, como la arena infinita; si RoadCraft se actualiza, puede dejar de funcionar hasta la próxima versión de Roadforge.', 'Set RoadCraft to “Borderless window”: in exclusive fullscreen they are not visible. It reads the game memory, like infinite sand; after a RoadCraft update it may stop working until the next Roadforge version.')}</p>` +
      `</div><div class="ft"><button class="rf-ghost" data-g="close">${L('Cerrar', 'Close')}</button></div></div>`;
  };
  const refresh = async () => { try { g = await window.rfg.get(); S.gauges = g; const f = m.querySelector('.rf-gstate'); if (f) { const [cls, txt] = stateTxt(); f.className = 'rf-gstate ' + cls; f.querySelector('span').textContent = txt; } const pb = m.querySelector('[data-g=place]'); if (pb) pb.textContent = g.state?.edit ? L('Terminar de colocar', 'Finish placing') : L('Colocar en pantalla', 'Place on screen'); } catch {} };
  const setG = async patch => { try { g = await window.rfg.set(patch); S.gauges = g; paint(); paintNav(); paintHead(); } catch (e) { fail(e); } };
  const close = () => { clearInterval(gaugesTimer); gaugesTimer = null; if (g?.state?.edit) window.rfg.place(false).catch(() => {}); m.remove(); paintNav(); paintHead(); };
  m.addEventListener('click', async ev => {
    const el = ev.target.closest('[data-g]'); if (!el || el.disabled) { if (ev.target === m) close(); return; }
    const k = el.dataset.g;
    if (k === 'close') return close();
    if (k === 'style') return setG({ style: el.dataset.v });
    if (k === 'reset') return setG({ resetPos: true });
    if (k === 'place') { try { g = await window.rfg.place(!g.state?.edit); paint(); } catch (e) { fail(e); } }
  });
  m.addEventListener('change', ev => {
    const el = ev.target; const k = el.dataset.g;
    if (k === 'enabled') return setG({ enabled: el.checked });
    if (k === 'key') return setG({ key: el.value });
    if (k === 'movekey') return setG({ movekey: el.value });
    if (k === 'size' || k === 'opacity') return setG({ [k]: Number(el.value) });
  });
  m.addEventListener('input', ev => { const el = ev.target; if (el.type === 'range') { const em = el.parentElement.querySelector('em'); if (em) em.textContent = el.value + ' %'; } });
  m.addEventListener('keydown', ev => { if (ev.key === 'Escape') close(); });
  paint(); $('#rf').appendChild(m); m.querySelector('[data-g=enabled]')?.focus();
  gaugesTimer = setInterval(refresh, 700);
  for (const st of GSTYLES.map(s => s[0])) window.rfg.preview(st).then(url => { if (url) { pv[st] = url; const im = m.querySelector(`.rf-gstyle[data-v=${st}] .img`); if (im) im.innerHTML = `<img src="${url}" alt="">`; } }).catch(() => {});
}

async function setLocale(v) {
  S.locale = ['es', 'en'].includes(v) ? v : 'en'; document.documentElement.lang = S.locale; if (M) M.lang = S.locale;
  try { await RC().setLocale(S.locale); } catch {}
  await loadRecipe();
  render();
}

function wire(root) {
  root.addEventListener('click', ev => {
    if (!ev.target.closest('.rf-viewmenu')) document.querySelectorAll('.rf-viewmenu.open').forEach(w => { w.classList.remove('open'); w.querySelector('[data-act=viewmenu]')?.setAttribute('aria-expanded', 'false'); });
    const el = ev.target.closest('[data-act]'); if (!el || !root.contains(el) || el.disabled) { if (S.sortOpen && !ev.target.closest('.rf-sortwrap')) { S.sortOpen = false; render(); } return; }
    if (el.tagName === 'A') ev.preventDefault();
    act(el.dataset.act, el.dataset.v, el);
  });
  root.addEventListener('keydown', ev => {
    if (ev.target.getAttribute('role') !== 'tab') return;
    const tabs = [...ev.target.parentElement.querySelectorAll('[role=tab]')];
    const index = tabs.indexOf(ev.target);
    const offset = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[ev.key];
    const next = ev.key === 'Home' ? tabs[0] : ev.key === 'End' ? tabs.at(-1) :
      offset ? tabs[(index + offset + tabs.length) % tabs.length] : null;
    if (next) { ev.preventDefault(); next.click(); }
  });
  root.addEventListener('input', ev => {
    const el = ev.target;
    if (el.id === 'rf-lq') { S.q = el.value; paintLibList(); return; }
    if (el.id === 'rf-q') { S.q = el.value; const pos = el.selectionStart; const m = $('#rf-main'); if (m && S.view === 'library') { renderLibrary(m); const q = $('#rf-q'); if (q) { q.focus(); try { q.setSelectionRange(pos, pos); } catch {} } } return; }
    if (el.id === 'rf-rq') { S.recipeQ = el.value; renderRecipe($('#rf-main')); const q = $('#rf-rq'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); return; }
    if (el.id === 'rf-sq') { S.saveQ = el.value; svFilterCards(); return; }
    if (el.dataset.p && el.classList.contains('rf-num')) { const n = controlNum(el.value); setParam(el.dataset.p, isFinite(n) ? n : el.value); return; }
    if (el.dataset.r) {
      const p = entryById(S.sel).parameters.find(x => x.id === el.dataset.r);
      const v = sliderValue(p, Number(el.value));
      const inp = document.getElementById('rf-p-' + p.id); if (inp) inp.value = controlFmt(v);
      setParam(p.id, v); return;
    }
    if (el.dataset.sf && S.save) { S.save[el.dataset.sf] = el.dataset.num ? Math.min(2000000000, Number(el.value.replace(/\D/g, '')) || 0) : el.type === 'number' ? (el.value === '' ? 0 : Number(el.value)) : el.value; svPaintBar(); return; }
    if (el.dataset.map && el.type === 'number' && S.save) { const x = S.save.maps.find(m => m.id === el.dataset.map); const k = el.dataset.k; const n = el.value === '' ? 0 : Number(el.value); if (k.startsWith('r.')) { x.resources = x.resources || {}; x.resources[k.slice(2)] = n; } else x[k] = n; if (k === 'progress') { const bar = (el.closest('.rf-smap') || el.closest('.rf-plate'))?.querySelector('.rf-sbar i'); if (bar) bar.style.width = Math.max(0, Math.min(100, n)) + '%'; } svPaintBar(); return; }
  });
  root.addEventListener('change', async ev => {
    const el = ev.target;
    if (el.id === 'rf-reference-color' && Object.hasOwn(REFERENCE_COLORS, el.value)) {
      referenceColor = el.value;
      try { localStorage.setItem(REFERENCE_COLOR_KEY,referenceColor); } catch {}
      syncViewer();
      return;
    }
    if (el.id === 'rf-theme') {
      applyTheme(el.value);
      try { localStorage.setItem(THEME_KEY, document.documentElement.dataset.rfTheme); } catch {}
      return;
    }
    if (el.id === 'rf-lang') return setLocale(el.value);
    if (el.dataset.num && el.dataset.sf && S.save) { el.value = SV_NUM(S.save[el.dataset.sf]); return; }
    if (el.id === 'rf-lcat') { S.cat = el.value; paintLibList(); return; }
    if (el.id === 'rf-variants') { const e = entryById(S.sel); draftOf(e).applyToVariants = el.checked; saveDrafts(); return; }
    if (el.classList.contains('rf-num')) { const e = entryById(S.sel); const n = controlNum(el.value); if (isFinite(n)) { el.value = controlFmt(n); } void e; return; }
    if (el.classList.contains('rf-sel')) { const e = entryById(S.sel); const p = e.parameters.find(x => x.id === el.dataset.p); const o = p.options.find(o => String(o.value) === el.value); return setParam(p.id, o ? o.value : el.value, { full: true }); }
    if (el.dataset.trk && S.save) { const x = S.save.trucks.find(t => t.id === el.dataset.trk); x.unlocked = el.checked; el.closest('.rf-truck').classList.toggle('on', el.checked); return; }
    if (el.dataset.map && el.type === 'checkbox' && S.save) { const x = S.save.maps.find(m => m.id === el.dataset.map); x[el.dataset.k] = el.checked; return render(); }
    if (el.dataset.op != null && el.dataset.op !== undefined && el.matches('[data-op]')) { await RCSS().toggle(Number(el.dataset.op), !el.checked); const it = S.recipe.groups.flatMap(g => g.items).find(i => i.i == el.dataset.op); if (it) it.disabled = !el.checked; await loadRecipe(); return render(); }
    if (el.dataset.grp) { const g = S.recipe.groups.find(g => g.name === el.dataset.grp); const q = S.recipeQ.trim().toLowerCase(); const items = g.items.filter(i => !q || (g.name + ' ' + (g.displayName || '') + ' ' + i.label).toLowerCase().includes(q)); await RCSS().toggleGroup(items.map(i => i.i), !el.checked); await loadRecipe(); return render(); }
  });
  root.addEventListener('error', ev => { const img = ev.target; if (img.tagName === 'IMG' && img.hasAttribute('data-noimg')) { const ph = img.parentElement; img.remove(); ph.insertAdjacentHTML('afterbegin', ICON.truck); } }, true);
  // arrastrar y soltar mods
  document.addEventListener('dragover', ev => { if (S.view !== 'mods') return; ev.preventDefault(); $('#rf-drop')?.classList.add('over'); });
  document.addEventListener('dragleave', ev => { if (ev.target.id === 'rf-drop') $('#rf-drop')?.classList.remove('over'); });
  document.addEventListener('drop', ev => {
    if (S.view !== 'mods') return; ev.preventDefault(); $('#rf-drop')?.classList.remove('over'); if (S.busy) return;
    const f = ev.dataTransfer.files && ev.dataTransfer.files[0]; if (!f) return; const p = MODS().pathOf(f);
    if (!/\.zip$/i.test(p)) { S.modResult = `<div class="rf-box err">${L('Solo se pueden instalar mods en .zip. Si viene en .7z o .rar, descomprímelo y vuelve a comprimir su contenido como .zip.', 'Only .zip mods can be installed.')}</div>`; return render(); }
    S.modResult = ''; modPreviewPath(p);
  });
  document.addEventListener('keydown', ev => {
    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'f') { ev.preventDefault(); if (S.view === 'ficha') { if (!libOpen) act('libpanel'); setTimeout(() => $('#rf-lq')?.focus(), 0); return; } if (S.view !== 'library') go('library'); setTimeout(() => $('#rf-q')?.focus(), 0); }
    else if (ev.altKey && ev.key === 'ArrowLeft' && !document.querySelector('.rf-modal') && !(M && (M.sand || M.road))) { ev.preventDefault(); navBack(); }
    else if (ev.key === 'Escape') { const vm = document.querySelector('.rf-viewmenu.open'); if (vm) { vm.classList.remove('open'); vm.querySelector('[data-act=viewmenu]')?.setAttribute('aria-expanded', 'false'); } }
  });
  window.addEventListener('focus', () => { if (S.view === 'mods') loadMods().then(() => S.view === 'mods' && !S.busy && render()); if (S.view === 'recipe') loadRecipe().then(() => S.view === 'recipe' && !S.busy && render()); });
  MODS().onProgress(p => { if (S.busy) busy(p.step || S.busy.text, p.pct ?? S.busy.pct); });
}

// ------------------------------------------------------------------ arranque
async function start() {
  V = window.__RFV;
  document.querySelectorAll('style[id^="rf-forge-p"]').forEach(x => x.remove()); // 7.2: el diseño de acero sustituye las capas Precision P1–P5
  const root = document.createElement('div'); root.id = 'rf'; document.body.appendChild(root);
  fitRoot(); window.addEventListener('resize', fitRoot);
  wire(root);
  try { const s = await RC().getSettings(); S.locale = ['es', 'en'].includes(s.locale) ? s.locale : 'en'; S.unlimited = s.unlimited === true; S.version = s.version || '—'; document.documentElement.lang = S.locale; } catch {}
  if (D.selected) { /* se abre en la biblioteca; el borrador sigue guardado */ }
  mountVueModals(); fitRoot();
  render();
  await Promise.allSettled([scan(), pollStatus(), loadRoad(), loadMods(), loadRecipe(), loadSaves(false)]);
  if (S.view === 'library') goTaller(true); else render();
  setInterval(pollStatus, 4000);
}

// ---- 7.0.4: subida por ruedas más grandes y aviso de choques ----
var RFLIFT = { f:0, r:0 };
const LIFT_F = ['frontSuspensionHeight', 'axleFrontHeight'], LIFT_R = ['rearSuspensionHeight', 'axleRearHeight'], LIFT_S = ['axleSharedHeight'];
function liftOf(id) { return LIFT_F.includes(id) ? RFLIFT.f : LIFT_R.includes(id) ? RFLIFT.r : LIFT_S.includes(id) ? (RFLIFT.f + RFLIFT.r) / 2 : null; }
function liftNote(e, p) {
  const l = liftOf(p.id); if (l == null || Math.abs(l) < .005) return '';
  const v = num(curVal(e, p));
  return `<div class="rf-wlift">${l > 0 ? L('Con las ruedas nuevas el vehículo sube', 'With the new wheels the vehicle rises') : L('Con las ruedas nuevas el vehículo baja', 'With the new wheels the vehicle lowers')} <b>${cmTxt(l)}</b>${isFinite(v) ? ` · ${L('altura real', 'actual height')} <b>${fmt(Math.round((v + l) * 1000) / 1000)} m</b>` : ''}<small>${L('El valor guardado no cambia: el juego ya suma la subida de las ruedas.', 'The saved value does not change: the game already adds the rise from the wheels.')}</small></div>`;
}
function paintLift() {
  const e = S.view === 'ficha' ? entryById(S.sel) : null; if (!e) return;
  for (const p of e.parameters) {
    if (liftOf(p.id) == null) continue;
    const row = document.querySelector(`[data-row="${CSS.escape(p.id)}"]`); if (!row) continue;
    const html = liftNote(e, p); const old = row.querySelector('.rf-wlift');
    if (!html) { old?.remove(); continue; }
    const tmp = document.createElement('div'); tmp.innerHTML = html; const n = tmp.firstElementChild;
    if (old) old.replaceWith(n); else (row.querySelector('.v') ?? row.firstElementChild)?.after(n);
  }
}
addEventListener('rf-wheels-clash', ev => {
  const d = ev.detail; RFLIFT = { f: d?.liftF || 0, r: d?.liftR || 0 };
  queueMicrotask(paintLift);
});
if (window.__RFV) start(); else window.addEventListener('rfv-ready', start, { once: true });
})();
