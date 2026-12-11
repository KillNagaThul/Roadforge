# Roadforge 7.3.0 — se aplica sobre las Fuentes 7.2.0 (en el sitio).
# Uso: python3 patch_730.py <carpeta Fuentes 7.2.0> <carpeta parches>
# Cambios: inglés por defecto, selector de idioma en la cabecera, tema «Steel Hangar» traducido,
# combustible inicial proporcional al depósito y modo sin límites (desactivado de fábrica).
import sys, os, shutil

F, P = sys.argv[1], sys.argv[2]

def rd(n): return open(os.path.join(F, n), encoding='utf-8', newline='').read()
def wr(n, s): open(os.path.join(F, n), 'w', encoding='utf-8', newline='').write(s)
def rep(s, a, b, n=1, name=''):
    c = s.count(a)
    if c != n: raise SystemExit(f'{name}: se esperaban {n} apariciones y hay {c}:\n{a[:160]}')
    return s.replace(a, b)

# ------------------------------------------------------------------ rf-app.js (interfaz)
s = rd('rf-app.js')
s = rep(s, "  locale: 'es', version: '—',", "  locale: 'en', unlimited: false, version: '—',", name='S.locale')
s = rep(s, "const THEMES = { industrial: 'Forge Industrial', engineering: 'Forge Engineering', hangar: 'Hangar acero' };",
        "const THEMES = { industrial: ['Forge Industrial', 'Forge Industrial'], engineering: ['Forge Engineering', 'Forge Engineering'], hangar: ['Hangar acero', 'Steel Hangar'] };", name='THEMES')
s = rep(s, "Object.entries(THEMES).map(([value, label]) => {", "Object.entries(THEMES).map(([value, [labelEs, labelEn]]) => { const label = esc(L(labelEs, labelEn));", name='theme label')
s = rep(s, "const t = k => Object.hasOwn(HEIGHT_LABELS,k)",
        "HEIGHT_LABELS.rfWheelLive = ['Vista previa en directo en el vehículo', 'Live preview in the vehicle viewer'];\nconst t = k => Object.hasOwn(HEIGHT_LABELS,k)", name='wheel live')
# límites
s = rep(s, "function outside(value, p) { return !Number.isFinite(value) || value < (p.minimum ?? -Infinity) || value > (p.maximum ?? Infinity); }",
        "function outsideRange(value, p) { return !Number.isFinite(value) || value < (p.minimum ?? -Infinity) || value > (p.maximum ?? Infinity); }\n"
        "function outside(value, p) { return S.unlimited ? !Number.isFinite(value) : outsideRange(value, p); }\n"
        "const overLimit = (value, p) => S.unlimited && Number.isFinite(value) && outsideRange(value, p);", name='outside')
s = rep(s, "body = `<div class=\"v\"><input class=\"rf-num${outside(n, p) ? ' bad' : ''}\"",
        "body = `<div class=\"v\"><input class=\"rf-num${outside(n, p) ? ' bad' : overLimit(n, p) ? ' warn' : ''}\"", name='num warn')
s = rep(s, "`<div class=\"rf-rng\">${p.minimum !== undefined && p.maximum !== undefined ? `${L('Permitido', 'Allowed')}: ${controlFmt(p.minimum)} – ${controlFmt(p.maximum)}${p.unit ? ' ' + esc(p.unit) : ''}` : ''}",
        "`<div class=\"rf-rng\">${p.minimum !== undefined && p.maximum !== undefined ? `${L(S.unlimited ? 'Recomendado' : 'Permitido', S.unlimited ? 'Recommended' : 'Allowed')}: ${controlFmt(p.minimum)} – ${controlFmt(p.maximum)}${p.unit ? ' ' + esc(p.unit) : ''}${S.unlimited ? ` · <span class=\"unl\">${L('Sin límites: escribe cualquier valor en el campo', 'No limits: type any value in the field')}</span>` : ''}` : ''}", name='rng')
s = rep(s, "  const inp = row.querySelector('.rf-num'); if (inp) { const invalid = outside(controlNum(value), p); inp.classList.toggle('bad', invalid); inp.setAttribute('aria-invalid', String(invalid)); }",
        "  const inp = row.querySelector('.rf-num'); if (inp) { const cn = controlNum(value), invalid = outside(cn, p); inp.classList.toggle('bad', invalid); inp.classList.toggle('warn', !invalid && overLimit(cn, p)); inp.setAttribute('aria-invalid', String(invalid)); }", name='setParam warn')
s = rep(s, "      if (n < (p.minimum ?? -Infinity) || n > (p.maximum ?? Infinity)) throw new Error(",
        "      if (!S.unlimited && (n < (p.minimum ?? -Infinity) || n > (p.maximum ?? Infinity))) throw new Error(", name='save range')
# cabecera: selector de idioma y aviso del modo sin límites
s = rep(s, "    `<button class=\"rf-pill ${sa?.active ? 'on' : ''}\" data-act=\"sand\"><i></i>${esc(sandTxt)}</button>` +",
        "    `<button class=\"rf-pill ${sa?.active ? 'on' : ''}\" data-act=\"sand\"><i></i>${esc(sandTxt)}</button>` +\n"
        "    (S.unlimited ? `<button class=\"rf-pill rf-unl\" data-act=\"settings\" title=\"${esc(L('Modo sin límites activo · se cambia en Ajustes', 'No-limits mode on · change it in Settings'))}\"><i></i>${L('Sin límites', 'No limits')}</button>` : '') +\n"
        "    `<div class=\"rf-langsw\" role=\"group\" aria-label=\"${L('Idioma', 'Language')}\">${[['en', 'EN', 'English'], ['es', 'ES', 'Español']].map(([v, ab, nm]) => `<button type=\"button\" class=\"${S.locale === v ? 'on' : ''}\" data-act=\"lang\" data-v=\"${v}\" aria-pressed=\"${S.locale === v}\" title=\"${nm}\" lang=\"${v}\">${ab}</button>`).join('')}</div>` +", name='head')
# ajustes: modo sin límites
s = rep(s, "    row(L('Tamaño del texto', 'Text size'),",
        "    `<div class=\"rf-setrow rf-unlrow\"><div class=\"tx\"><b>${L('Modo sin límites', 'No-limits mode')}</b><div>${L('Permite escribir valores fuera de los límites del editor y aplicar recetas con valores extremos (se marcan en naranja). Viene desactivado: sin él, todo funciona con los límites de siempre.', 'Lets you type values outside the editor limits and apply recipes with extreme values (shown in orange). Off by default: without it, everything keeps the usual limits.')}</div><div class=\"rf-warnline\">⚠ ${L('Los valores extremos pueden romper el juego o la partida. Haz copia antes y úsalo bajo tu responsabilidad.', 'Extreme values can break the game or your save. Back up first and use it at your own risk.')}</div></div><div class=\"rf-row\"><button class=\"rf-sw\" role=\"switch\" aria-checked=\"${S.unlimited}\" data-act=\"unlimited\" aria-label=\"${L('Modo sin límites', 'No-limits mode')}\"><span></span></button><span>${S.unlimited ? L('Activado', 'On') : L('Desactivado', 'Off')}</span></div></div>` +\n"
        "    row(L('Tamaño del texto', 'Text size'),", name='settings row')
s = rep(s, "    case 'lang': return setLocale(v);",
        "    case 'lang': return setLocale(v);\n    case 'unlimited': return setUnlimited(!S.unlimited);", name='act unlimited')
s = rep(s, "async function setLocale(v) {\n  S.locale = ['es', 'en'].includes(v) ? v : 'es'; document.documentElement.lang = S.locale;",
        "async function setUnlimited(on) {\n  try { const r = await RC().setUnlimited(!!on); S.unlimited = r === true; } catch (err) { return fail(err); }\n"
        "  toast(S.unlimited ? 'warning' : 'success', S.unlimited ? L('Modo sin límites activado. Los valores fuera de rango se marcan en naranja.', 'No-limits mode on. Out-of-range values are shown in orange.') : L('Modo sin límites desactivado. Vuelven los límites de siempre.', 'No-limits mode off. The usual limits are back.'));\n"
        "  await loadRecipe(); render();\n}\n"
        "async function setLocale(v) {\n  S.locale = ['es', 'en'].includes(v) ? v : 'en'; document.documentElement.lang = S.locale; if (M) M.lang = S.locale;", name='setLocale')
s = rep(s, "S.locale = ['es', 'en'].includes(s.locale) ? s.locale : 'es'; S.version = s.version || '—';",
        "S.locale = ['es', 'en'].includes(s.locale) ? s.locale : 'en'; S.unlimited = s.unlimited === true; S.version = s.version || '—';", name='start')
# «Mis modificaciones»: aviso si la receta se hizo con el modo sin límites
s = rep(s, "function renderRecipe(m) {\n  const R = S.recipe; const s = R?.status;\n  let hero = '';",
        "function renderRecipe(m) {\n  const R = S.recipe; const s = R?.status;\n  let hero = '';\n"
        "  const unlNote = R?.unlimitedMode ? `<div class=\"rf-box unl\">${S.unlimited ? L('Esta receta se guardó con el modo sin límites. Los valores fuera de rango se aplican y se marcan como aviso.', 'This recipe was saved with no-limits mode. Out-of-range values are applied and flagged as warnings.') : L('Esta receta se guardó con el modo sin límites. Con el modo desactivado, los valores fuera de rango se rechazan: actívalo en Ajustes si quieres aplicarlos.', 'This recipe was saved with no-limits mode. With the mode off, out-of-range values are rejected: turn it on in Settings to apply them.')}</div>` : '';", name='recipe note')
# Partidas: edificios editables (descubierto / terminado), experimental
s = rep(s, "  const blds = inf?.buildings || [];\n  const bdone = blds.filter(b => b.done).length;\n  const grp = new Map(); for (const b of blds) {",
        "  const bed = S.save?.bEdits?.[x.id] || {};\n  const blds = (inf?.buildings || []).map((b, i) => { const ix = b.i ?? i, ed = bed[ix]; return { ...b, i: ix, done: ed?.done ?? b.done, discovered: ed?.discovered ?? b.discovered }; });\n  const bdone = blds.filter(b => b.done).length;\n  const grp = new Map(); for (const b of blds) {", name='bld eff')
s = rep(s, "<small>${g.n > 1 ? `${g.done}/${g.n} ` : ''}${esc(ok ? L('Terminado', 'Done') : g.disc ? L('Pendiente', 'Pending') : L('Sin descubrir', 'Undiscovered'))}${g.base ? ' · ' + esc(L('Base', 'Base')) : ''}</small></div>`; }).join('')}</div>`",
        "<small>${g.n > 1 ? `${g.done}/${g.n} ` : ''}${esc(ok ? L('Terminado', 'Done') : g.disc ? L('Pendiente', 'Pending') : L('Sin descubrir', 'Undiscovered'))}${g.base ? ' · ' + esc(L('Base', 'Base')) : ''}</small><span class=\"rf-bldtg\"><button type=\"button\" class=\"${g.disc === g.n ? 'on' : ''}\" data-act=\"bld\" data-v=\"${esc(x.id)}\" data-x=\"${esc(g.lib || g.name)}\" data-k=\"discovered\" aria-pressed=\"${g.disc === g.n}\">${esc(L('Descubierto', 'Discovered'))}</button><button type=\"button\" class=\"${ok ? 'on' : ''}\" data-act=\"bld\" data-v=\"${esc(x.id)}\" data-x=\"${esc(g.lib || g.name)}\" data-k=\"done\" aria-pressed=\"${ok}\">${esc(L('Terminado', 'Done'))}</button></span></div>`; }).join('')}</div>`", name='bld toggles')
s = rep(s, "${esc(L('terminados · solo lectura', 'done · read only'))}</span>` : ''}</div>${bl || '<div class=\"rf-loader\"></div>'}</div></div>`;",
        "${esc(L('terminados · editable (experimental)', 'done · editable (experimental)'))}</span>` : ''}</div>${inf && blds.length ? `<p class=\"rf-sub rf-bldnote\">${esc(L('Experimental: marca edificios como descubiertos o terminados. Al guardar se hace copia de la partida. Comprueba en el juego que el mapa responde como esperas.', 'Experimental: mark buildings as discovered or done. Saving backs up the save first. Check in the game that the map behaves as expected.'))}</p>` : ''}${bl || '<div class=\"rf-loader\"></div>'}</div></div>`;", name='bld header')
s = rep(s, "  const bm = new Map(b.maps.map(x => [x.id, x]));\n  for (const x of sv.maps) { const o = bm.get(x.id); if (!o || JSON.stringify(o) !== JSON.stringify(x)) n++; }\n  return n;",
        "  const bm = new Map(b.maps.map(x => [x.id, x]));\n  for (const x of sv.maps) { const o = bm.get(x.id); if (!o || JSON.stringify(o) !== JSON.stringify(x)) n++; }\n  for (const ed of Object.values(sv.bEdits || {})) n += Object.keys(ed).length;\n  return n;", name='bld pending')
s = rep(s, "trucks: sv.trucks, maps: sv.maps })));",
        "trucks: sv.trucks, maps: sv.maps, buildingEdits: sv.bEdits || {} })));", name='bld write')
s = rep(s, "    case 'map-fog': return svClearFog();",
        "    case 'map-fog': return svClearFog();\n    case 'bld': return svBuildingToggle(v, el.dataset.x, el.dataset.k);", name='bld act')
s = rep(s, "async function svLoadMap(id) {",
        "function svBuildingToggle(mapId, lib, key) {\n"
        "  const sv = S.save, inf = S.mapInfo?.[mapId]; if (!sv || !inf) return;\n"
        "  const eds = (sv.bEdits ??= {}); const ed = (eds[mapId] ??= {});\n"
        "  const list = (inf.buildings || []).map((b, i) => ({ b, ix: b.i ?? i })).filter(({ b }) => (b.lib || b.name) === lib);\n"
        "  const cur = ({ b, ix }) => ({ done: ed[ix]?.done ?? b.done, discovered: ed[ix]?.discovered ?? b.discovered });\n"
        "  const next = !list.every(o => cur(o)[key]);\n"
        "  for (const o of list) {\n"
        "    const c = cur(o); c[key] = next;\n"
        "    if (key === 'done' && next) c.discovered = true;\n"
        "    if (key === 'discovered' && !next) c.done = false;\n"
        "    const e = {}; if (c.done !== o.b.done) e.done = c.done; if (c.discovered !== o.b.discovered) e.discovered = c.discovered;\n"
        "    if (Object.keys(e).length) ed[o.ix] = e; else delete ed[o.ix];\n"
        "  }\n"
        "  if (!Object.keys(ed).length) delete eds[mapId];\n"
        "  render();\n}\n"
        "async function svLoadMap(id) {", name='bld fn')
wr('rf-app.js', s)

# Colocar el aviso de la receta justo después del bloque principal de «Mis modificaciones»
s = rd('rf-app.js')
i = s.index('function renderRecipe(m) {')
j = s.index('m.innerHTML = `', i)
s = s[:j] + "m.innerHTML = unlNote + `" + s[j + len('m.innerHTML = `'):]
wr('rf-app.js', s)

# ------------------------------------------------------------------ visor de ruedas (Vue)
s = rd('index-xm3nOg0u.js')
s = rep(s, "W(`p`,{class:`rf-wheel-live`},document.documentElement.lang===`en`?`Live preview in the vehicle viewer`:`Vista previa en directo en el vehículo`)",
        "W(`p`,{class:`rf-wheel-live`},L(e.t(`rfWheelLive`)),1)", name='wheel live vue')
s = rep(s, "n.value=[`es`,`en`].includes(e.locale)?e.locale:`es`", "n.value=[`es`,`en`].includes(e.locale)?e.locale:`en`", name='vue locale')
wr('index-xm3nOg0u.js', s)

# ------------------------------------------------------------------ index.cjs (proceso principal)
s = rd('index.cjs')
s = rep(s, "settings={installPath:_h,locale:`es`,", "settings={installPath:_h,locale:`en`,unlimited:!1,", name='default locale')
s = rep(s, "getSettings(){return{installPath:this.settings.installPath,locale:this.settings.locale,version:l.app.getVersion()}}",
        "getSettings(){return{installPath:this.settings.installPath,locale:this.settings.locale,unlimited:this.settings.unlimited===!0,version:l.app.getVersion()}}", name='getSettings')
s = rep(s, "async setLocale(e){this.settings.locale=e,await this.persistSettings()}",
        "async setLocale(e){this.settings.locale=e,await this.persistSettings()}async setUnlimited(e){this.settings.unlimited=e===!0,await this.persistSettings();return this.settings.unlimited}", name='setUnlimited')
s = rep(s, "l.ipcMain.handle(`roadcraft:set-locale`,",
        "l.ipcMain.handle(`roadcraft:set-unlimited`,(t,n)=>e.setUnlimited(n)),l.ipcMain.handle(`roadcraft:set-locale`,", name='ipc unlimited')
s = rep(s, "if(typeof i==`number`&&(i<(a.minimum??-1/0)||i>(a.maximum??1/0)))throw Error(`El valor de ${a.labelKey} está fuera del rango seguro.`);",
        "if(this.settings.unlimited!==!0&&typeof i==`number`&&(i<(a.minimum??-1/0)||i>(a.maximum??1/0)))throw Error(`El valor de ${a.labelKey} está fuera del rango seguro.`);", name='save range 1')
s = rep(s, "if(!this.isValidParameterValue(n,d)||typeof d==`number`&&(d<(l.minimum??-1/0)||d>(l.maximum??1/0)))throw Error(`El cambio supera el rango permitido",
        "if(!this.isValidParameterValue(n,d)||this.settings.unlimited!==!0&&typeof d==`number`&&(d<(l.minimum??-1/0)||d>(l.maximum??1/0)))throw Error(`El cambio supera el rango permitido", name='save range 2')
# Al variar el depósito, el combustible inicial cambia en la misma proporción (fallo de la issue #7)
s = rep(s, "i[a]??=l.original,!s[a]){s[a]={};for(let e of this.linkedSpecs(n)){let t=this.readParameterValue(r,e);t!==void 0&&(s[a][this.linkedKey(e)]=t)}}{r=this.replaceParameterValue(r,n,d,e.entry.id),r=this.replaceLinkedParameterValues(r,n,d,l,rfOriginal.forId(e.entry.id)?.linked[a])}",
        "i[a]??=l.original,!0){s[a]={...s[a]};for(let e of this.linkedSpecs(n)){let k=this.linkedKey(e);if(Object.hasOwn(s[a],k))continue;let t=this.readParameterValue(r,e);t!==void 0&&(s[a][k]=t)}}{r=this.replaceParameterValue(r,n,d,e.entry.id),r=this.replaceLinkedParameterValues(r,n,d,l,rfOriginal.forId(e.entry.id)?.linked[a],s[a])}", name='linked capture')
s = rep(s, "replaceLinkedParameterValues(source,spec,value,parameter,originalLinks){\n  const own=spec.rfWild?this.linkedKey(this.rfResolve(source,spec)):undefined;\n  for(const linked of this.linkedSpecs(spec)){\n    const key=this.linkedKey(linked);\n    if(own===key || this.readParameterValue(source,linked)===undefined || !Object.hasOwn(originalLinks??{},key))continue;\n    const factory=originalLinks[key];",
        "replaceLinkedParameterValues(source,spec,value,parameter,originalLinks,capturedLinks){\n  const own=spec.rfWild?this.linkedKey(this.rfResolve(source,spec)):undefined;\n  for(const linked of this.linkedSpecs(spec)){\n    const key=this.linkedKey(linked);\n    const known=Object.hasOwn(originalLinks??{},key), captured=!!spec.linkedProportional && Object.hasOwn(capturedLinks??{},key);\n    if(own===key || this.readParameterValue(source,linked)===undefined || !known && !captured)continue;\n    const factory=known?originalLinks[key]:capturedLinks[key];", name='linked fallback')
s = rep(s, "    source=this.replaceParameterValue(source,linked,next);\n  }\n  return source;\n}linkedKey(",
        "    if(linked.field===\"startFuelTankVolume\" && typeof next===\"number\" && typeof value===\"number\" && next>value)next=value;\n    source=this.replaceParameterValue(source,linked,next);\n  }\n  return source;\n}linkedKey(", name='start<=max')
s = rep(s, "{id:`fuelCapacity`,path:[`fuelSettings`],field:`maxFuelTankVolume`,labelKey:`fuelCapacity`,groupKey:`fuel`,unit:`L`,factors:[1.1,1.25,1.5],safeFactors:[.75,1.5]}",
        "{id:`fuelCapacity`,path:[`fuelSettings`],field:`maxFuelTankVolume`,labelKey:`fuelCapacity`,groupKey:`fuel`,unit:`L`,factors:[1.1,1.25,1.5],safeFactors:[.75,1.5],linkedProportional:!0,linkedParameters:[{path:[`fuelSettings`],field:`startFuelTankVolume`}]}", name='fuel spec old')
s = rep(s, "{id:`fuelCapacity`,path:[`properties`,`prop_fuel_tank`],field:`maxFuelTankVolume`,labelKey:`fuelCapacity`,groupKey:`fuel`,unit:`L`,factors:[1.1,1.25,1.5],safeFactors:[.75,1.5]}",
        "{id:`fuelCapacity`,path:[`properties`,`prop_fuel_tank`],field:`maxFuelTankVolume`,labelKey:`fuelCapacity`,groupKey:`fuel`,unit:`L`,factors:[1.1,1.25,1.5],safeFactors:[.75,1.5],linkedProportional:!0,linkedParameters:[{path:[`properties`,`prop_fuel_tank`],field:`startFuelTankVolume`}]}", name='fuel spec')
s = rep(s, "function syncLang(m){const l=String(m&&m.settings&&m.settings.locale||`es`)", "function syncLang(m){const l=String(m&&m.settings&&m.settings.locale||`en`)", name='syncLang')
s = rep(s, "function RSSrecipeInit(e){", "function RSSrecipeInit(e){require((0,d.join)(Oh,`rf-mode.cjs`)).set(()=>e.settings.unlimited===!0);", name='mode init')
wr('index.cjs', s)


# Partidas: aplicar los cambios de edificios al guardar (solo campos que ya existen)
s = rd('index.cjs')
s = rep(s, "return n.levelsProgress=g,n.recoveryCoins=_,n.fobsResources=v,e.document}",
        "if(Ke(t.buildingEdits)&&Ke(n.buildings))for(const[mid,ed]of Object.entries(t.buildingEdits)){const arr=n.buildings[mid];if(!Array.isArray(arr)||!Ke(ed))continue;for(const[ix,ch]of Object.entries(ed)){const b=arr[Number(ix)];if(!Ke(b)||!Ke(ch))continue;typeof ch.discovered==`boolean`&&`isDiscovered`in b&&(b.isDiscovered=ch.discovered);typeof ch.done==`boolean`&&`isDone`in b&&(b.isDone=ch.done,ch.done&&`isDiscovered`in b&&(b.isDiscovered=!0))}}return n.levelsProgress=g,n.recoveryCoins=_,n.fobsResources=v,e.document}", name='bld main')
wr('index.cjs', s)

# ------------------------------------------------------------------ preload.cjs
s = rd('preload.cjs')
s = rep(s, "setLocale:t=>e.ipcRenderer.invoke(`roadcraft:set-locale`,t),",
        "setLocale:t=>e.ipcRenderer.invoke(`roadcraft:set-locale`,t),setUnlimited:t=>e.ipcRenderer.invoke(`roadcraft:set-unlimited`,t),", name='preload')
wr('preload.cjs', s)

# ------------------------------------------------------------------ «Mis modificaciones» (motor, app e IPC)
s = rd('receta-engine.cjs')
s = rep(s, "  const repl = new Map(); const bad = new Map();\n  for (const [f, t] of files) {\n    if (t === original.get(f)) continue;\n    const problem = validateText(t) ? factoryViolation(f, original.get(f), t) : 'El archivo quedaría mal formado; no se toca.';\n    if (problem) { bad.set(f, problem); continue; }",
        "  const repl = new Map(); const bad = new Map(); const over = new Map();\n  const unlimited = opts.unlimited ?? require('./rf-mode.cjs').get();\n  for (const [f, t] of files) {\n    if (t === original.get(f)) continue;\n    const problem = validateText(t) ? factoryViolation(f, original.get(f), t) : 'El archivo quedaría mal formado; no se toca.';\n    if (problem instanceof Map && unlimited) over.set(f, problem);\n    else if (problem) { bad.set(f, problem); continue; }", name='engine run')
s = rep(s, "  const summary = { total: ops.length,",
        "  if (over.size) for (const row of report) {\n    if (!over.has(row.op.file) || row.status !== 'aplicado') continue;\n    const range = over.get(row.op.file).get(JSON.stringify(row.op.path));\n    if (range) row.overRange = range;\n  }\n  const summary = { total: ops.length,", name='engine over')
wr('receta-engine.cjs', s)

s = rd('receta-app.cjs')
s = rep(s, "function save(userData, r) { E.saveRecipe(", "function save(userData, r) { if (require('./rf-mode.cjs').get()) r.unlimitedMode = true; E.saveRecipe(", name='recipe flag')
s = rep(s, "function shortReport(report, locale) {", "function shortReport(report, locale, recipe) {", name='shortReport sig')
s = rep(s, "      detail = locale === 'en' ? `Allowed range: ${min}–${max}. No changes were applied to this vehicle.`\n        : `Rango permitido: ${min}–${max}. No se aplicó ningún cambio de ese vehículo.`;\n    }",
        "      detail = locale === 'en' ? `Allowed range: ${min}–${max}. No changes were applied to this vehicle.`\n        : `Rango permitido: ${min}–${max}. No se aplicó ningún cambio de ese vehículo.`;\n"
        "      if (recipe?.unlimitedMode) detail += locale === 'en' ? ' This recipe was saved with no-limits mode: turn it on in Settings to apply it.' : ' Esta receta se guardó con el modo sin límites: actívalo en Ajustes para aplicarla.';\n    }\n"
        "    if (row.overRange) {\n      const min = formatRange.format(row.overRange.minimum), max = formatRange.format(row.overRange.maximum);\n"
        "      detail = locale === 'en' ? `Outside the usual range (${min}–${max}). Applied because no-limits mode is on.` : `Fuera del rango habitual (${min}–${max}). Aplicado porque el modo sin límites está activo.`;\n    }", name='shortReport range')
s = rep(s, "  return { summary: res.summary, report: shortReport(res.report, locale) };\n}\n\nfunction disableMissingSettings",
        "  return { summary: res.summary, report: shortReport(res.report, locale, recipe) };\n}\n\nfunction disableMissingSettings", name='check report')
s = rep(s, "report: shortReport(res.report, locale), backup: null, changed: false };\n    recipe.lastApplied",
        "report: shortReport(res.report, locale, recipe), backup: null, changed: false };\n    recipe.lastApplied", name='apply r1')
s = rep(s, "    return { summary: res.summary, report: shortReport(res.report, locale), backup: null, changed: false };\n  }\n  const dir",
        "    return { summary: res.summary, report: shortReport(res.report, locale, recipe), backup: null, changed: false };\n  }\n  const dir", name='apply r2')
s = rep(s, "  return { summary: res.summary, report: shortReport(res.report, locale), backup: dir, changed: true, before, after };",
        "  return { summary: res.summary, report: shortReport(res.report, locale, recipe), backup: dir, changed: true, before, after };", name='apply r3')
wr('receta-app.cjs', s)

s = rd('receta-ipc.cjs')
s = rep(s, "groups: A.describe(r, locale()), recipeFile:", "groups: A.describe(r, locale()), unlimitedMode: r.unlimitedMode === true, recipeFile:", name='state flag')
s = rep(s, "const m = A.E.mergeOps(r, incoming.ops.map(o => Object.assign({}, o)), 'importada');",
        "if (incoming.unlimitedMode === true) r.unlimitedMode = true; const m = A.E.mergeOps(r, incoming.ops.map(o => Object.assign({}, o)), 'importada');", name='import flag')
wr('receta-ipc.cjs', s)

# maps72 (dentro de index.cjs): cada edificio lleva su posición en la partida
s = rd('index.cjs')
s = rep(s, "const b=(doc.buildings?.[id]??[]).map(x=>({lib:", "const b=(doc.buildings?.[id]??[]).map((x,i)=>({i,lib:", name='bld index')
wr('index.cjs', s)

# ------------------------------------------------------------------ estilos, módulo nuevo y versión
s = rd('rf-themes.css')
if '/* ---- Roadforge 7.3' not in s:
    s += open(os.path.join(P, 'design73.css'), encoding='utf-8').read()
wr('rf-themes.css', s)
shutil.copyfile(os.path.join(P, 'rf-mode.cjs'), os.path.join(F, 'rf-mode.cjs'))

s = rd('reconstruir-asar.cjs')
s = rep(s, "const extra = ['rf-messages.cjs', 'rf-original-values.cjs', 'rf-original-values.json'];",
        "const extra = ['rf-messages.cjs', 'rf-original-values.cjs', 'rf-original-values.json', 'rf-mode.cjs'];", name='asar extra')
wr('reconstruir-asar.cjs', s)

for n in ('package.json', 'instalar.nsi'):
    s = rd(n); s = s.replace('7.2.0', '7.3.0'); wr(n, s)
print('Roadforge 7.3.0: parches aplicados.')
