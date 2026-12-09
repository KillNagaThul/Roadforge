// ------------------------------------------------------------------ PARTIDAS (7.1: tarjetas, resumen de empresa y copias)
const SV_NUM = n => { try { return Number(n || 0).toLocaleString(S.locale === 'en' ? 'en-US' : 'es-ES'); } catch { return String(n); } };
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
function svPaintBar() {
  const n = svPending(), s = $('#rf-sv-pend'); if (!s) return;
  s.className = 's' + (n ? '' : ' m');
  s.textContent = n ? `● ${n} ${L(n === 1 ? 'cambio sin guardar' : 'cambios sin guardar', n === 1 ? 'unsaved change' : 'unsaved changes')}` : L('Sin cambios pendientes', 'No pending changes');
  const sv = S.save; if (!sv) return;
  const real = sv.trucks.filter(x => !x.missing), on = real.filter(x => x.unlocked).length;
  const done = sv.maps.filter(x => x.completed).length;
  const set = (id, v) => { const el = $(id); if (el) el.textContent = v; };
  set('#rf-sv-ton', on); set('#rf-sv-mdone', done);
  const bar = (id, f) => { const el = $(id); if (el) el.style.width = Math.round(f * 100) + '%'; };
  bar('#rf-sv-tbar', real.length ? on / real.length : 0); bar('#rf-sv-mbar', sv.maps.length ? done / sv.maps.length : 0);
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
  const cell = (k, v) => `<div><span>${esc(k)}</span><b>${v == null ? '—' : esc(v)}</b></div>`;
  const img = e?.imageUrl ? `<img src="${esc(e.imageUrl)}" alt="" loading="lazy" data-noimg>` : ICON.truck;
  const st = x.missing ? L('No está en la partida', 'Not in save') : x.unlocked ? L('Desbloqueado', 'Unlocked') : L('Bloqueado', 'Locked');
  return `<div class="rf-scard${x.unlocked ? ' on' : ''}${x.missing ? ' miss' : ''}" data-id="${esc(x.id)}" data-q="${esc((name + ' ' + x.id + ' ' + sub).toLowerCase())}">` +
    `<div class="ph"><span class="rf-stage"></span>${img}<span class="rf-sst">${esc(st)}</span>${x.unlocked ? '' : `<span class="rf-slock">${ICON.lock}</span>`}</div>` +
    `<div class="tx"><b title="${esc(name)}">${esc(name)}</b><small title="${esc(x.id)}">${esc(sub)}</small>` +
    `<div class="rf-sstats">${cell(L('Par motor', 'Torque'), torque == null ? null : SV_NUM(Math.round(torque)))}${cell(L('Depósito', 'Fuel tank'), fuel == null ? null : SV_NUM(Math.round(fuel)) + ' l')}${cell(L('Precio', 'Price'), cost == null ? null : SV_NUM(Math.round(cost)))}</div>` +
    `<button class="${x.unlocked ? 'rf-ghost' : 'rf-prim'}" data-act="trk" data-v="${esc(x.id)}" ${x.missing ? 'disabled' : ''} aria-pressed="${x.unlocked}">${esc(x.missing ? L('No disponible', 'Not available') : x.unlocked ? L('Bloquear', 'Lock') : L('Desbloquear', 'Unlock'))}</button></div></div>`;
}
const SV_RES = [['logs', 'Troncos', 'Logs', 'M4 9h12M4 15h12M16 9a3 3 0 1 1 0 6M4 9a3 3 0 0 0 0 6', '#c99a5a'], ['steelBeams', 'Vigas', 'Beams', 'M5 5h14M5 19h14M12 5v14', '#b9c2ca'], ['concreteSlabs', 'Losas', 'Slabs', 'M3 9l9-4 9 4-9 4zM3 9v6l9 4 9-4V9', '#d6d8d8'], ['steelPipes', 'Tubos', 'Pipes', 'M7 7h10v10H7zM7 7a5 5 0 0 1 10 0', '#9fb8c4'], ['concretePiles', 'Pilotes', 'Piles', 'M10 3h4v15l-2 3-2-3z', '#c9b48a']];
function svMapCard(x) {
  const state = x.completed ? ['ok', L('Completado', 'Completed')] : x.unlocked ? ['y', L('En curso', 'In progress')] : ['m', L('Bloqueado', 'Locked')];
  const p = Math.max(0, Math.min(100, Number(x.progress) || 0));
  const res = (k, es, en, d, c, v, max = 999999) => `<label class="rf-sres" title="${esc(L(es, en))}"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="${c}" stroke-width="1.8" aria-hidden="true"><path d="${d}"/></svg><span><small>${esc(L(es, en))}</small><input type="number" min="0" max="${max}" data-map="${esc(x.id)}" data-k="${k}" value="${esc(v)}"></span></label>`;
  return `<div class="rf-smap${x.unlocked ? '' : ' off'}"><div class="mh"><div><b>${esc(svMapName(x.id))}</b><small>${esc(x.id)}${x.missing ? ' · ' + esc(t(x.unlocked ? 'willAddToSave' : 'mapNotInSave')) : ''}</small></div><div class="tg">${x.dlc ? '<span class="rf-tag y">DLC</span>' : ''}<span class="rf-sstate ${state[0]}">${esc(state[1])}</span></div></div>` +
    `<div class="pg"><span>${esc(L('Progreso', 'Progress'))}</span><label class="rf-spct"><input type="number" min="0" max="100" data-map="${esc(x.id)}" data-k="progress" value="${esc(p)}"> %</label></div><div class="rf-sbar"><i class="${x.completed ? 'ok' : ''}" style="width:${p}%"></i></div>` +
    `<div class="ck"><label><input type="checkbox" data-map="${esc(x.id)}" data-k="unlocked" ${x.unlocked ? 'checked' : ''}> ${esc(t('unlocked'))}</label><label><input type="checkbox" data-map="${esc(x.id)}" data-k="completed" ${x.completed ? 'checked' : ''}> ${esc(t('completed'))}</label></div>` +
    `<div class="rs">${SV_RES.map(([k, es, en, d, c]) => res('r.' + k, es, en, d, c, x.resources?.[k] ?? 0)).join('')}${res('recoveryCoins', 'Monedas', 'Coins', 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9 12h6M12 9v6', '#ffcc50', x.recoveryCoins ?? 0)}</div></div>`;
}
function svBackupKind(k) { return k === 'manual' ? L('Copia manual', 'Manual backup') : k === 'restore' ? L('Antes de restaurar una copia', 'Before restoring a backup') : L('Antes de guardar desde Roadforge', 'Before saving from Roadforge'); }
function renderSaves(m) {
  const sv = S.save; const mask = s => s && s.length > 4 ? '••••' + s.slice(-4) : (s || '');
  const tab = ['trucks', 'maps', 'backups'].includes(S.saveTab) ? S.saveTab : 'trucks';
  const colorsOf = s => s?.filePath === sv?.filePath && S.paint?.colors?.length ? S.paint.colors.slice(0, 3).map(c => `<i style="background:rgb(${c.join(',')})"></i>`).join('') : '';
  const slots = S.saves.map(s => `<button class="rf-slot${sv?.filePath === s.filePath ? ' on' : ''}" data-act="slot" data-v="${esc(s.filePath)}"><span class="r1"><b>${esc(s.slotName)}</b>${colorsOf(s) ? `<span class="rf-scol">${colorsOf(s)}</span>` : ''}</span><small>${esc(t('profile'))} ${esc(mask(s.profileId))}</small><small>${fmtDate(s.modifiedAt)}${s.size ? ' · ' + (s.size / 1024).toFixed(1) + ' KB' : ''}</small>${sv?.filePath === s.filePath ? `<span class="rf-sbar"><i style="width:${sv.maps.length ? Math.round(sv.maps.filter(x => x.completed).length / sv.maps.length * 100) : 0}%"></i></span>` : ''}</button>`).join('');
  let ed = '';
  if (S.savesLoading && !sv) ed = `<div class="rf-empty"><div class="rf-loader"></div>${esc(t('loadingSaveGame'))}</div>`;
  else if (!sv) ed = `<div class="rf-empty"><b>${esc(t('selectSaveGame'))}</b>${esc(t('saveSelectionHelp'))}</div>`;
  else {
    const real = sv.trucks.filter(x => !x.missing), on = real.filter(x => x.unlocked).length, done = sv.maps.filter(x => x.completed).length;
    const cat = svCatalog();
    const colors = S.paint?.colors?.length ? S.paint.colors.slice(0, 4).map(c => `<i style="background:rgb(${c.join(',')})"></i>`).join('') : '';
    const head = `<div class="rf-shead"><div class="co"><div class="rf-small">${esc(mask(sv.profileId))} · ${esc(sv.slotName)}</div>` +
      `<label><span class="rf-eyebrow">${esc(L('EMPRESA', 'COMPANY'))}</span><input type="text" maxlength="64" data-sf="companyName" value="${esc(sv.companyName)}" placeholder="${esc(t('unnamedCompany'))}"></label>` +
      `<div class="rf-small cl">${colors ? `<span class="rf-scol">${colors}</span>` : ''}${esc(L(colors ? 'Colores de la empresa · solo vista previa' : 'Colores de la empresa no disponibles', colors ? 'Company colours · preview only' : 'Company colours not available'))}</div></div>` +
      `<label class="rf-sbox2"><span class="rf-eyebrow">${esc(t('money'))}</span><input class="big y" type="text" inputmode="numeric" data-sf="money" data-num="1" value="${esc(SV_NUM(sv.money))}"><small>0 – ${SV_NUM(2000000000)}</small></label>` +
      `<label class="rf-sbox2"><span class="rf-eyebrow">${esc(t('experience'))}</span><input class="big" type="text" inputmode="numeric" data-sf="xp" data-num="1" value="${esc(SV_NUM(sv.xp))}"><small>0 – ${SV_NUM(2000000000)}</small></label>` +
      `<div class="rf-sbox2"><div class="mt"><span class="rf-eyebrow">${esc(L('CAMIONES', 'TRUCKS'))}</span><b class="g"><span id="rf-sv-ton">${on}</span><small> / ${real.length}</small></b></div><div class="rf-sbar"><i class="ok" id="rf-sv-tbar" style="width:${real.length ? Math.round(on / real.length * 100) : 0}%"></i></div><small>${esc(L('desbloqueados', 'unlocked'))}</small></div>` +
      `<div class="rf-sbox2"><div class="mt"><span class="rf-eyebrow">${esc(L('MAPAS', 'MAPS'))}</span><b class="y"><span id="rf-sv-mdone">${done}</span><small> / ${sv.maps.length}</small></b></div><div class="rf-sbar"><i id="rf-sv-mbar" style="width:${sv.maps.length ? Math.round(done / sv.maps.length * 100) : 0}%"></i></div><small>${esc(L('completados', 'completed'))}</small></div></div>`;
    const tabs = [['trucks', L('Camiones', 'Trucks'), `<b id="rf-sv-tabtrucks">${on}/${real.length}</b>`], ['maps', t('mapsResources'), `<b>${sv.maps.length}</b>`], ['backups', L('Copias de seguridad', 'Backups'), S.saveBackups ? `<b>${S.saveBackups.length}</b>` : '']]
      .map(([k, l, c]) => `<button class="rf-tab${tab === k ? ' on' : ''}" role="tab" aria-selected="${tab === k}" data-act="stab" data-v="${k}">${esc(l)}${c}</button>`).join('');
    let tools = '', body = '';
    if (tab === 'trucks') {
      const f = S.saveFilter || 'all';
      tools = [['all', L('Todos', 'All')], ['on', L('Desbloqueados', 'Unlocked')], ['off', L('Bloqueados', 'Locked')]].map(([k, l]) => `<button class="rf-chip${f === k ? ' on' : ''}" data-act="sfilter" data-v="${k}">${esc(l)}</button>`).join('') +
        `<label class="rf-sbox" style="margin:0;width:220px">${ICON.search}<input id="rf-sq" value="${esc(S.saveQ)}" placeholder="${esc(t('searchTruckInSave'))}"></label>` +
        `<button class="rf-ghost" data-act="trk-all" data-v="0">${esc(t('lockAll'))}</button><button class="rf-prim" data-act="trk-all" data-v="1">${esc(t('unlockAll'))}</button>`;
      const list = [...sv.trucks].sort((a, b) => (a.missing - b.missing) || svName(a.id).localeCompare(svName(b.id)));
      body = list.length ? `<div class="rf-scards">${list.map(x => svTruckCard(x, cat)).join('')}</div><p class="rf-sub" id="rf-sv-none" hidden>${esc(L('Ningún camión coincide con el filtro.', 'No truck matches the filter.'))}</p>` : `<p class="rf-sub">${esc(t('noTrucksInSave'))}</p>`;
    } else if (tab === 'maps') {
      tools = `<button class="rf-prim" data-act="maps-unlock">${esc(t('unlockAllMaps'))}</button><button class="rf-ghost" data-act="maps-prog" data-v="0">${esc(t('resetProgress'))}</button><button class="rf-prim" data-act="maps-prog" data-v="100">${esc(t('completeAll'))}</button>`;
      body = `<p class="rf-sub" style="margin:0 0 10px">${esc(t('mapsResourcesHelp'))}</p><div class="rf-smaps">${sv.maps.map(svMapCard).join('')}</div>`;
    } else {
      tools = `<button class="rf-prim" data-act="sbk-make">${esc(L('Hacer copia ahora', 'Back up now'))}</button><button class="rf-ghost" data-act="sbk-folder">${esc(L('Abrir carpeta', 'Open folder'))}</button>`;
      const bk = S.saveBackups;
      body = `<div class="rf-callout ok"><div><b>${esc(t('automaticBackup'))}</b><div>${esc(t('automaticBackupHelp'))} ${esc(L('Las copias se guardan junto a la partida y no se borran solas.', 'Backups are stored next to the save and are never deleted automatically.'))}</div></div></div>` +
        (!bk ? `<div class="rf-empty"><div class="rf-loader"></div>${esc(L('Buscando copias…', 'Looking for backups…'))}</div>` : !bk.length ? `<p class="rf-sub">${esc(L('Todavía no hay copias de esta partida.', 'There are no backups of this save yet.'))}</p>` :
          `<div class="rf-sbks">${bk.map(b => `<div class="rf-sbk"><b class="d">${esc(fmtDate(b.modifiedAt))}</b><div class="w"><span>${esc(svBackupKind(b.kind))}</span><small>${(b.size / 1024).toFixed(1)} KB · ${esc(b.name)}</small></div><button class="rf-ghost" data-act="sbk-compare" data-v="${esc(b.name)}">${esc(L('Comparar', 'Compare'))}</button><button class="rf-ghost" data-act="sbk-restore" data-v="${esc(b.name)}">${esc(L('Restaurar', 'Restore'))}</button></div>`).join('')}</div>`);
    }
    const n = svPending();
    ed = head + `<div class="rf-stabs" role="tablist">${tabs}<span class="sp"></span>${tools}</div><div class="bd">${body}</div>` +
      `<div class="rf-bar rf-bar-sticky"><span class="s${n ? '' : ' m'}" id="rf-sv-pend">${n ? `● ${n} ${L(n === 1 ? 'cambio sin guardar' : 'cambios sin guardar', n === 1 ? 'unsaved change' : 'unsaved changes')}` : L('Sin cambios pendientes', 'No pending changes')}</span><span class="rf-small">${esc(t('closeGameBeforeSaving'))}</span><button class="rf-ghost" data-act="save-discard" ${n ? '' : 'disabled'}>${esc(L('Descartar', 'Discard'))}</button><button class="rf-prim" data-act="save-write">${esc(t('saveGameChanges'))}</button></div>`;
  }
  m.innerHTML = `<div class="rf-title"><div><div class="rf-eyebrow">${esc(L('JUEGO', 'GAME'))}</div><h1>${esc(t('saveGames'))}</h1><div class="rf-sub">${esc(L('Edita tu empresa, los camiones y los mapas de una partida guardada. Antes de guardar se hace una copia verificada.', 'Edit your company, trucks and maps in a saved game. A verified backup is made before saving.'))}</div></div><div class="rf-row"><button class="rf-ghost" data-act="saves-find">↻ ${esc(t('findSaveGames'))}</button><button class="rf-ghost" data-act="saves-open">${esc(t('openSaveFile'))}</button></div></div>` +
    `<div class="rf-saves"><div class="rf-slots"><h4 class="rf-small" style="margin:0 0 4px">${esc(t('detectedSaveGames'))} · ${S.saves.length}</h4>${slots || `<div class="rf-box"><b>${esc(t('noSaveGames'))}</b><p class="rf-small" style="margin-top:6px">${esc(t('manualSaveHelp'))}</p></div>`}</div><section class="rf-sed">${ed}</section></div>`;
  if (sv && tab === 'trucks') svFilterCards();
  if (sv && tab === 'backups' && !S.saveBackups && !svLoadBackups.busy) svLoadBackups();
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
    S.saveBackups = null; await openSave(sv.filePath, false); toast('success', L('Copia restaurada', 'Backup restored'));
  } catch (e) { fail(e); } finally { busy(null); render(); }
}
