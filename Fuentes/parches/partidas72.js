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
  const blds = inf?.buildings || [];
  const bdone = blds.filter(b => b.done).length;
  const grp = new Map(); for (const b of blds) { const k = b.lib || b.name; const g = grp.get(k) || { name: b.name, lib: b.lib, n: 0, done: 0, disc: 0, base: false }; g.n++; if (b.done) g.done++; if (b.discovered) g.disc++; if (b.base) g.base = true; grp.set(k, g); }
  const gl = [...grp.values()].sort((a, b) => (b.base - a.base) || (a.done === a.n) - (b.done === b.n) || a.name.localeCompare(b.name));
  const bl = !inf ? '' : gl.length ? `<div class="rf-blds">${gl.map(g => { const ok = g.done === g.n; return `<div class="rf-bld rf-plate${ok ? ' ok' : g.disc ? '' : ' unk'}"><span class="ic">${g.base ? SV_ICO.base : SV_ICO.bld}</span><b title="${esc(g.lib)}">${esc(g.name)}${g.n > 1 ? ` <em>×${g.n}</em>` : ''}</b><small>${g.n > 1 ? `${g.done}/${g.n} ` : ''}${esc(ok ? L('Terminado', 'Done') : g.disc ? L('Pendiente', 'Pending') : L('Sin descubrir', 'Undiscovered'))}${g.base ? ' · ' + esc(L('Base', 'Base')) : ''}</small></div>`; }).join('')}</div>` : `<p class="rf-sub">${esc(L('No hay edificios guardados en este mapa.', 'No buildings saved on this map.'))}</p>`;
  return `<div class="rf-mapd"><div class="rf-maph"><div><span class="rf-eyebrow">${esc(L('MAPA', 'MAP'))} ${esc(svMapNum(x.id))}${x.dlc ? ' · DLC' : ''}</span><h2>${esc(svMapName(x.id))}</h2><small>${esc(x.id)}${x.missing ? ' · ' + esc(t(x.unlocked ? 'willAddToSave' : 'mapNotInSave')) : ''}</small></div><span class="rf-sstate ${svMapState(x)[0]}">${esc(svMapState(x)[1])}</span></div>` +
    `<div class="rf-maprow">${mapBox}<div class="rf-mapside">` +
      `<div class="rf-plate rf-pad"><div class="rf-sec">${esc(L('ESTADO DEL MAPA', 'MAP STATUS'))}</div>${tog('unlocked', t('unlocked'), x.unlocked)}${tog('completed', t('completed'), x.completed)}` +
        `<div class="rf-progrow"><span>${esc(L('Progreso', 'Progress'))}</span><label class="rf-spct"><input class="rf-well" type="number" min="0" max="100" data-map="${esc(x.id)}" data-k="progress" value="${esc(p)}"> %</label></div><div class="rf-sbar"><i class="${x.completed ? 'ok' : ''}" style="width:${p}%"></i></div>` +
        `<div class="rf-fogrow"><span>${esc(L('Niebla descubierta', 'Fog cleared'))} <b>${esc(fogTxt)}</b></span><button class="rf-ghost sm" data-act="map-fog" ${inf?.hasFogFile && Math.round(inf.fogPct) < 100 ? '' : 'disabled'} title="${esc(L('Experimental: se guarda copia antes', 'Experimental: a backup is made first'))}">${esc(L('Quitar niebla', 'Clear fog'))}</button></div></div>` +
      `<div class="rf-plate rf-pad"><div class="rf-sec">${esc(L('OBJETIVOS', 'OBJECTIVES'))}<span class="rf-small">${esc(L('solo lectura', 'read only'))}</span></div>${objs || '<div class="rf-loader"></div>'}</div>` +
    `</div></div>` +
    `<div class="rf-plate rf-pad"><div class="rf-sec">${esc(L('RECURSOS DE LA BASE Y FICHAS DE SERVICIO', 'BASE RESOURCES AND SERVICE TOKENS'))}</div><div class="rf-ress">${SV_RES.map(r => res(r, x.resources?.[r[0]], 'r.' + r[0])).join('')}${res(SV_COIN, x.recoveryCoins, 'recoveryCoins')}</div></div>` +
    `<div class="rf-plate rf-pad"><div class="rf-sec">${esc(L('EDIFICIOS', 'BUILDINGS'))}${inf ? `<span class="rf-small">${bdone}/${blds.length} ${esc(L('terminados · solo lectura', 'done · read only'))}</span>` : ''}</div>${bl || '<div class="rf-loader"></div>'}</div></div>`;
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
function renderSaves(m) {
  const sv = S.save; const mask = s => s && s.length > 4 ? '••••' + s.slice(-4) : (s || '');
  const tab = ['trucks', 'maps', 'backups'].includes(S.saveTab) ? S.saveTab : 'trucks';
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
    const tabs = [['trucks', L('Camiones', 'Trucks'), `<b id="rf-sv-tabtrucks">${on}/${real.length}</b>`], ['maps', t('mapsResources'), `<b>${sv.maps.length}</b>`], ['backups', L('Copias de seguridad', 'Backups'), S.saveBackups ? `<b>${S.saveBackups.length}</b>` : '']]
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
    if (S.save) { for (const k of ['money', 'xp', 'companyName']) S.save[k] = keep[k]; S.save.trucks = keep.trucks; S.save.maps = keep.maps; }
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
