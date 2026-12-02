import sys
p=sys.argv[1]
s=open(p,encoding='utf-8').read()
def rep(old,new,cnt=1):
    global s
    assert s.count(old)==cnt,(s.count(old),old[:90])
    s=s.replace(old,new)

# ---------- ficha: la columna izquierda pasa a ser la Biblioteca
rep('`<div class="rf-fbody"><div id="rf-components"></div><section class="rf-left">',
    '`<div class="rf-fbody rf-taller"><aside id="rf-libpanel" class="rf-libpanel${libOpen ? \'\' : \' closed\'}" aria-label="${L(\'Biblioteca de vehículos\', \'Vehicle library\')}"></aside><section class="rf-left">')
rep('  placeViewer($(\'#rf-vslot\'), e);\n  paintFichaTags(e, sc); paintRight(e);',
    '  placeViewer($(\'#rf-vslot\'), e);\n  paintFichaTags(e, sc); paintRight(e); paintLib();')

# ---------- inspector con secciones plegables (mismos nombres e iconos de cada grupo)
rep("const box = $('#rf-fright'); if (!box) return; const op = box.querySelector('.rf-params');",
    "const box = $('#rf-fright'); if (!box) return; const op = box.querySelector('#rf-components');")
old_tabs = s[s.index("  const tabs = groups.map(gr => {"):s.index("\n", s.index("  const tabs = groups.map(gr => {"))]
rep(old_tabs, "  const tabs = null;")
old_out = s[s.index("  $('#rf-components').innerHTML = groups.length ?"):s.index("  box.innerHTML = `<div class=\"rf-inspector-title\">")]
rep(old_out, "")
rep('box.innerHTML = `<div class="rf-inspector-title">${g ? esc(t(g.key)) : L(\'Parámetros\', \'Parameters\')}</div><div class="rf-params" id="rf-panel"${g ? ` role="tabpanel" aria-labelledby="rf-tab-${esc(g.key)}"` : \'\'}>${extra}${rows}</div>` +',
    'box.innerHTML = `<div class="rf-inspector-title">${L(\'Inspector de parámetros\', \'Parameter inspector\')}</div><div id="rf-components" class="rf-acc">${groups.length ? groups.map(gr => { const c = gr.params.filter(p => changed(e, p)).length, on = gr.key === S.tab; return `<button class="rf-tab${on ? \' on\' : \'\'}" aria-expanded="${on}" id="rf-tab-${esc(gr.key)}" data-act="tab" data-v="${esc(gr.key)}">${esc(t(gr.key))}${c ? `<b>${c}</b>` : \'\'}</button>` + (on ? `<div class="rf-params" id="rf-panel" role="region" aria-labelledby="rf-tab-${esc(gr.key)}">${extra}${rows}</div>` : \'\'); }).join(\'\') : `<div class="rf-params">${rows}</div>`}</div>` +')
rep("case 'tab': S.tab = v; paintRight(entryById(S.sel)); document.getElementById('rf-tab-' + v)?.focus(); return;",
    "case 'tab': { S.tab = v; paintRight(entryById(S.sel)); const tb = document.getElementById('rf-tab-' + v); tb?.focus({ preventScroll: true }); const acc = $('#rf-components'); if (tb && acc) acc.scrollTop = Math.max(0, tb.offsetTop - acc.offsetTop - 4); return; }")

# ---------- acciones nuevas
rep("    case 'home': return go('library');",
    "    case 'home': return goTaller();\n"
    "    case 'libpanel': libOpen = !libOpen; try { localStorage.setItem('rf.libPanel', libOpen ? 'on' : 'off'); } catch {} { const lp = $('#rf-libpanel'); if (lp) lp.classList.toggle('closed', !libOpen); } paintLib(); setTimeout(() => { dispatchEvent(new Event('resize')); }, 30); return;\n"
    "    case 'libgrid': return go('library');\n"
    "    case 'viewmenu': { const w = el.closest('.rf-viewmenu'); const open = !w.classList.contains('open'); w.classList.toggle('open', open); el.setAttribute('aria-expanded', String(open)); return; }\n"
    "    case 'view3d': setView3d(v); return;\n"
    "    case 'goto': { const vw = globalThis.__rfViewer; if (!vw?.rfGoto) return; const [k, i] = String(v).split(':'); vw.rfGoto(k, Number(i) || 0); return; }")
rep("    case 'open': { const e = entryById(v); if (!e) return; draftOf(e); return go('ficha', { sel: v }); }",
    "    case 'open': { const e = entryById(v); if (!e) return; draftOf(e); libScroll = $('.rf-liblist')?.scrollTop ?? libScroll; return go('ficha', { sel: v }); }")

# ---------- recordar el último vehículo y abrir siempre el taller
rep("  if (S.view === 'ficha' && view !== 'ficha') dropViewer();",
    "  if (S.view === 'ficha' && view !== 'ficha') dropViewer();\n  if (view === 'ficha' && sel) { try { localStorage.setItem('rf.lastSel', sel); } catch {} }")
rep("  await Promise.allSettled([scan(), pollStatus(), loadRoad(), loadMods(), loadRecipe(), loadSaves(false)]);\n  render();",
    "  await Promise.allSettled([scan(), pollStatus(), loadRoad(), loadMods(), loadRecipe(), loadSaves(false)]);\n  if (S.view === 'library') goTaller(true); else render();")

# ---------- teclado: Ctrl+F busca en la lista del taller; Escape ya no saca del taller
rep("if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'f') { ev.preventDefault(); if (S.view !== 'library') go('library'); setTimeout(() => $('#rf-q')?.focus(), 0); }",
    "if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'f') { ev.preventDefault(); if (S.view === 'ficha') { if (!libOpen) act('libpanel'); setTimeout(() => $('#rf-lq')?.focus(), 0); return; } if (S.view !== 'library') go('library'); setTimeout(() => $('#rf-q')?.focus(), 0); }")
rep("    else if (ev.key === 'Escape' && S.view === 'ficha' && !document.querySelector('.rf-modal') && !(M && (M.wheels || M.sand || M.road))) go('library');",
    "    else if (ev.key === 'Escape') { const vm = document.querySelector('.rf-viewmenu.open'); if (vm) { vm.classList.remove('open'); vm.querySelector('[data-act=viewmenu]')?.setAttribute('aria-expanded', 'false'); } }")

# ---------- búsqueda y tipo de la lista lateral
rep("    if (el.id === 'rf-q') {",
    "    if (el.id === 'rf-lq') { S.q = el.value; paintLibList(); return; }\n    if (el.id === 'rf-q') {")
rep("    if (el.id === 'rf-variants') {",
    "    if (el.id === 'rf-lcat') { S.cat = el.value; paintLibList(); return; }\n    if (el.id === 'rf-variants') {")

# ---------- cerrar el menú de vistas al pulsar fuera
rep("  root.addEventListener('click', ev => {\n",
    "  root.addEventListener('click', ev => {\n    if (!ev.target.closest('.rf-viewmenu')) document.querySelectorAll('.rf-viewmenu.open').forEach(w => { w.classList.remove('open'); w.querySelector('[data-act=viewmenu]')?.setAttribute('aria-expanded', 'false'); });\n")

# ---------- superposición del visor (vistas + Ir a) tras cada sincronización
rep("  const host = document.querySelector('#rf-view .drive-scene'); if (!host) return;\n  let box = host.querySelector('.rf-pose');",
    "  const host = document.querySelector('#rf-view .drive-scene'); if (!host) return;\n  paintNavx(host);\n  let box = host.querySelector('.rf-pose');")
rep("addEventListener('rf-viewer-ready', () => setTimeout(syncViewer, 0));",
    "addEventListener('rf-viewer-ready', () => setTimeout(() => { const vw = globalThis.__rfViewer; if (vw?.rfSetView && view3d !== 'persp') vw.rfSetView(view3d); navxAxles = -1; syncViewer(); }, 0));\n"
    "addEventListener('rf-view', ev => { const v = ev.detail?.view || 'persp'; if (v !== view3d) { view3d = v; try { localStorage.setItem('rf.view3d', v); } catch {} } paintViewMenu(); });")

NEW = r'''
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
'''
rep("// ------------------------------------------------------------------ pintado general", NEW + "\n// ------------------------------------------------------------------ pintado general")
open(p,'w',encoding='utf-8').write(s)
print('ok')
