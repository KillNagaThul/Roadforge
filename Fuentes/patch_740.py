# Roadforge 7.4.0 — se aplica sobre las Fuentes 7.3.3 (en el sitio).
# Uso: python3 patch_740.py <carpeta Fuentes 7.3.3>
# Antes: copiar parches/rf-fabrica.cjs, parches/rf-tray.cjs y parches/design740.css a las Fuentes.
# Issues de NachtSterben: #9 restaurar sin buscar archivos, #10 rendimiento y bandeja, #11 barra superior, #12 deslizador de arena.
import sys, os

F = sys.argv[1]
def rd(n): return open(os.path.join(F, n), encoding='utf-8', newline='').read()
def wr(n, s): open(os.path.join(F, n), 'w', encoding='utf-8', newline='').write(s)
def rep(s, a, b, n=1, name=''):
    c = s.count(a)
    if c != n: raise SystemExit(f'{name}: se esperaban {n} apariciones y hay {c}:\n{a[:160]}')
    return s.replace(a, b)

# ------------------------------------------------------------------ receta-app.cjs
s = rd('receta-app.cjs')
# La carpeta Fabrica no es «la última copia».
s = rep(s, "const dirs = fs.readdirSync(root).filter(d => fs.existsSync(path.join(root, d, 'default_other.pak'))).sort();",
        "const dirs = fs.readdirSync(root).filter(d => /^\\d{4}-\\d\\d-\\d\\d_/.test(d) && fs.existsSync(path.join(root, d, 'default_other.pak'))).sort();", name='latestBackup')
# Un ajuste que vuelve al valor que tenía antes del primer cambio sale de «Mis modificaciones».
s = rep(s, "  const res = E.mergeOps(r, ops, 'editor');\n  if (r.lastApplied && r.lastApplied.signature === pakSigBefore)",
        "  let dropped = 0;\n"
        "  const sameVal = (a, b) => { if (String(a) === String(b)) return true; const x = String(a).trim(), y = String(b).trim(); if (!x || !y) return false; const m = Number(x), n = Number(y); return Number.isFinite(m) && Number.isFinite(n) && Math.abs(m - n) <= 1e-9 * Math.max(1, Math.abs(m)); };\n"
        "  const prior = new Map(r.ops.map(o => [E.opKey(o), o]));\n"
        "  for (const o of ops) { const p = prior.get(E.opKey(o)); if (p && p.kind === 'set' && p.base !== undefined && o.kind === 'set') o.base = p.base; }\n"
        "  const back = new Set(ops.filter(o => { const p = prior.get(E.opKey(o)); return p && p.kind === 'set' && p.base !== undefined && sameVal(p.base, o.value); }).map(o => E.opKey(o)));\n"
        "  if (back.size) { const n = r.ops.length; r.ops = r.ops.filter(o => !back.has(E.opKey(o))); dropped = n - r.ops.length; }\n"
        "  const res = E.mergeOps(r, ops.filter(o => !back.has(E.opKey(o))), 'editor'); res.dropped = dropped;\n"
        "  if (r.lastApplied && r.lastApplied.signature === pakSigBefore)", name='recordWrite prune')
wr('receta-app.cjs', s)

# ------------------------------------------------------------------ receta-ipc.cjs
s = rd('receta-ipc.cjs')
s = rep(s, "const { message } = require('./rf-messages.cjs');",
        "const { message } = require('./rf-messages.cjs');\nconst FAB = require('./rf-fabrica.cjs');", name='require fab')
s = rep(s, "  const game = () => { const g = A.findGame(ctx.getGameDir()); if (g && g !== ctx.getGameDir()) ctx.setGameDir(g); return g; };",
        "  const game = () => { const g = A.findGame(ctx.getGameDir()); if (g && g !== ctx.getGameDir()) ctx.setGameDir(g); return g; };\n"
        "  const editorBackups = () => { try { return path.join(electron.app.getPath('userData'), 'backups', 'packages'); } catch { return ''; } };\n"
        "  const factoryCopy = g => FAB.ensure(A.pakOf(g), A.backupsRoot(), editorBackups()).catch(() => null);\n"
        "  // 7.4.0: guarda sola la copia de fábrica en cuanto encuentra el PAK original.\n"
        "  setTimeout(() => { try { const g = game(); if (g) factoryCopy(g); } catch {} }, 6000);\n"
        "  ipcMain.handle('rcss:factory-status', wrap(async (ev, find) => { const g = game(); if (find && g) await factoryCopy(g); return FAB.status(A.backupsRoot()); }));", name='factory helpers')
s = rep(s, "const r = recipe(); const res = A.apply(g, r, ctx.userData, { locale: locale() });",
        "await factoryCopy(g); const r = recipe(); const res = A.apply(g, r, ctx.userData, { locale: locale() });", name='apply ensure')
old_dialog = """    const selection = await dialog.showOpenDialog(win, {
      title: L('Selecciona el PAK de fábrica de la referencia 7.0.7-r1', 'Select the factory PAK for the 7.0.7-r1 reference'),
      defaultPath: A.backupsRoot(), properties: ['openFile'],
      filters: [{ name: 'PAK', extensions: ['pak'] }],
    });
    if (selection.canceled) return null;
    const source = selection.filePaths[0];"""
new_dialog = """    // 7.4.0: se usa sola la copia de fábrica guardada; ya no se pide elegir un archivo.
    let source = await factoryCopy(target);
    if (!source) {
      const none = await dialog.showMessageBox(win, {
        type: 'info', title: L('Restaurar el original', 'Restore original'),
        message: L('No hay ninguna copia de fábrica del juego guardada.', 'No factory copy of the game is saved.'),
        detail: L('Roadforge guarda una sola vez la copia de fábrica en cuanto encuentra el juego sin cambios. Para recuperarlo: en Steam, RoadCraft › Propiedades › Archivos instalados › Verificar integridad de los archivos. Después abre Roadforge: guardará la copia de fábrica y podrás volver a aplicar «Mis modificaciones».',
          'Roadforge saves a factory copy once, as soon as it finds the unmodified game. To get it back: in Steam, RoadCraft › Properties › Installed Files › Verify integrity of game files. Then open Roadforge: it will save the factory copy and you can apply My modifications again.'),
        buttons: [L('Entendido', 'OK'), L('Elegir un archivo de fábrica…', 'Choose a factory file…')], defaultId: 0, cancelId: 0,
      });
      if (none.response !== 1) return null;
      const selection = await dialog.showOpenDialog(win, {
        title: L('Selecciona una copia de fábrica de default_other.pak', 'Select a factory copy of default_other.pak'),
        defaultPath: A.backupsRoot(), properties: ['openFile'],
        filters: [{ name: 'PAK', extensions: ['pak'] }],
      });
      if (selection.canceled) return null;
      source = selection.filePaths[0];
    }"""
s = rep(s, old_dialog, new_dialog, name='restore dialog')
s = rep(s, "      detail: [A.pakOf(target), source, L('Elige una copia de la misma versión de RoadCraft. Se guardarán el PAK actual y la receta. Los ajustes quedarán desactivados hasta que los selecciones de nuevo.', 'Choose a backup for the same RoadCraft version. The current PAK and recipe will be backed up. Changes will stay disabled until you reselect them.'),",
        "      detail: [L('Se usa la copia de fábrica guardada por Roadforge. Antes se guardan el PAK actual y la receta.', 'Roadforge uses its saved factory copy. The current PAK and recipe are backed up first.'),", name='confirm detail')
wr('receta-ipc.cjs', s)

# ------------------------------------------------------------------ rf-app.js
s = rd('rf-app.js')
# #9 · Restaurar con los valores de fábrica guardados de cada vehículo, sin elegir archivos.
a = s.index("async function restoreEntry() {")
b = s.index("// ------------------------------------------------------------------ MODS", a)
s = s[:a] + r'''// 7.4.0 · restaurar con los valores de fábrica que Roadforge guarda de cada vehículo (sin buscar archivos)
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

''' + s[b:]
old_reset = """      if (same(p.value, p.original)) return setParam(v, p.original, { full: true });
      const result = await RCSS().restoreFactory({ inspector: { entryId: e.id, parameterId: p.id } });
      if (!result.ok) return fail(result.message);
      if (!result.data) return;
      await scan();
      setParam(v, p.original, { full: true });
      await loadRecipe();
      return;"""
new_reset = """      if (same(p.value, p.original)) return setParam(v, p.original, { full: true });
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
      return;"""
s = rep(s, old_reset, new_reset, name='reset')
s = rep(s, "    case 'rc-clean-range':\n    case 'rc-factory-op':\n    case 'rc-factory-vehicle':\n    case 'rc-factory': {\n",
        "    case 'rc-clean-range':\n    case 'rc-factory-op':\n    case 'rc-factory-vehicle':\n    case 'rc-factory': {\n"
        "      if (a === 'rc-factory-vehicle') { // 7.4.0: con los valores de fábrica guardados del vehículo\n"
        "        const ve = entryById(v); const list = ve ? [ve, ...variantsOf(ve)] : []; const n = list.reduce((sum, x) => sum + factoryChanges(x).length, 0);\n"
        "        if (n) {\n"
        "          if (!await ask(L('Restaurar vehículo', 'Restore vehicle'), restoreAskHtml(n), L('Restaurar', 'Restore'))) return;\n"
        "          try { busy(L('Restaurando valores de fábrica…', 'Restoring factory values…')); await restoreStored(list); for (const x of list) delete D.entries[x.id]; saveDrafts(); applyScan(await RC().scan());\n"
        "            S.recipeResult = `<div class=\"rf-box ok\">${esc(L('Valores de fábrica restaurados en', 'Factory values restored on'))} ${esc(splitName(ve).title)}.</div>`; }\n"
        "          catch (err) { S.recipeResult = `<div class=\"rf-box err\">${esc(err?.message || String(err))}</div>`; }\n"
        "          finally { busy(null); }\n"
        "          await loadRecipe(); return render();\n"
        "        }\n"
        "      }\n", name='rc-factory-vehicle')

# #11 · Barra superior que se compacta sola cuando no cabe.
s = rep(s, "  const tab = (v, label, icon, badge, on) => `<button class=\"rf-tabnav${on ? ' on' : ''}\" data-act=\"${v === 'library' ? 'home' : 'go'}\" data-v=\"${v}\" ${on ? 'aria-current=\"page\"' : ''}>",
        "  const tab = (v, label, icon, badge, on) => `<button class=\"rf-tabnav${on ? ' on' : ''}\" data-act=\"${v === 'library' ? 'home' : 'go'}\" data-v=\"${v}\" title=\"${esc(label)}\" ${on ? 'aria-current=\"page\"' : ''}>", name='tab title')
s = rep(s, "<i></i>${esc(gameTxt)}</span>`", "<i></i><span class=\"rf-lbl\">${esc(gameTxt)}</span></span>`", name='game pill')
s = rep(s, "`<button class=\"rf-pill ${sa?.active ? 'on' : ''}\" data-act=\"sand\"><i></i>${esc(sandTxt)}</button>`",
        "`<button class=\"rf-pill ${sa?.active ? 'on' : ''}\" data-act=\"sand\" title=\"${esc(sandTxt)}\"><i></i><span class=\"rf-lbl\">${esc(sandTxt)}</span><span class=\"rf-sh\">F9</span></button>`", name='sand pill')
s = rep(s, "<button class=\"rf-ghost${S.view === 'settings' ? ' on' : ''}\" data-act=\"settings\" aria-label=\"${L('Ajustes', 'Settings')}\">${ICON.gear}${L('Ajustes', 'Settings')}</button></div>`;",
        "<button class=\"rf-ghost${S.view === 'settings' ? ' on' : ''}\" data-act=\"settings\" aria-label=\"${L('Ajustes', 'Settings')}\" title=\"${L('Ajustes', 'Settings')}\">${ICON.gear}<span class=\"rf-lbl\">${L('Ajustes', 'Settings')}</span></button></div>`;", name='settings btn')
s = rep(s, "  if (h.dataset.html !== full) { h.innerHTML = full; h.dataset.html = full; }\n}",
        "  if (h.dataset.html !== full) { h.innerHTML = full; h.dataset.html = full; }\n  rfFitHead(h);\n}\n"
        "// 7.4.0 · si la barra no cabe, se compacta por niveles: iconos en las pestañas, píldoras cortas, sin logo...\n"
        "function rfFitHead(h) {\n"
        "  h = h || document.getElementById('rf-head'); if (!h || !h.isConnected) return;\n"
        "  for (let lv = 0; lv <= 4; lv++) { h.dataset.fit = String(lv); if (h.scrollWidth <= h.clientWidth + 1) break; }\n"
        "}\n"
        "addEventListener('resize', () => { clearTimeout(rfFitHead.t); rfFitHead.t = setTimeout(() => rfFitHead(), 50); });\n"
        "try { document.fonts?.ready?.then(() => rfFitHead()); } catch {}", name='fit head')

# #10 · Ajustes: portada al abrir, bandeja y copia de fábrica.
s = rep(s, "    row(L('Copias de seguridad', 'Backups'), esc(S.recipe?.backups || 'Documentos\\\\RoadCraft_copias_pak'), `<button class=\"rf-ghost\" data-act=\"rc-backups\">${L('Abrir carpeta', 'Open folder')}</button>`) +",
        "    row(L('Vista del vehículo', 'Vehicle view'), L('Qué se ve al abrir un vehículo. Con la portada, la ficha abre al instante y el modelo 3D solo se carga al pulsar «Modelo 3D».', 'What you see when you open a vehicle. With the cover, it opens instantly and the 3D model only loads when you click “3D model”.'), [['0', L('Modelo 3D', '3D model')], ['1', L('Portada (más rápido)', 'Cover (faster)')]].map(([v, lb]) => `<button class=\"rf-chip${rfCoverFirst() === (v === '1') ? ' on' : ''}\" data-act=\"rf-cover\" data-v=\"${v}\">${esc(lb)}</button>`).join('')) +\n"
        "    row(L('Bandeja del sistema', 'System tray'), L('En la bandeja, Roadforge no dibuja nada y gasta muy poco; la arena infinita sigue funcionando con F9. Clic en el icono para volver.', 'In the tray, Roadforge draws nothing and uses very little; infinite sand keeps working with F9. Click the icon to come back.'), window.rfx ? `<button class=\"rf-chip${S.tray?.minimizeToTray ? ' on' : ''}\" data-act=\"rf-traymin\" aria-pressed=\"${!!S.tray?.minimizeToTray}\">${esc(L('Al minimizar, ir a la bandeja', 'Minimize to tray'))}</button><button class=\"rf-ghost\" data-act=\"rf-trayhide\">${esc(L('Ir a la bandeja ahora', 'Send to tray now'))}</button>` : '') +\n"
        "    row(L('Copia de fábrica del juego', 'Factory copy of the game'), esc(!S.fab ? L('Comprobando…', 'Checking…') : S.fab.exists ? L('Guardada. «Restaurar el original» la usa sola.', 'Saved. “Restore original” uses it automatically.') : L('Todavía no hay. Se guarda sola en cuanto Roadforge encuentra el juego sin cambios (por ejemplo, después de verificar los archivos en Steam).', 'Not yet. It is saved automatically as soon as Roadforge finds the unmodified game (for example after verifying the files in Steam).')), `<button class=\"rf-ghost\" data-act=\"rf-fabfind\" ${S.fab?.exists ? 'disabled' : ''}>${esc(L('Buscar ahora', 'Look now'))}</button>`) +\n"
        "    row(L('Copias de seguridad', 'Backups'), esc(S.recipe?.backups || 'Documentos\\\\RoadCraft_copias_pak'), `<button class=\"rf-ghost\" data-act=\"rc-backups\">${L('Abrir carpeta', 'Open folder')}</button>`) +", name='settings rows')
s = rep(s, "function renderSettings(m) {\n",
        "function rfCoverFirst() { try { return localStorage.getItem('rf.coverFirst') === '1'; } catch { return false; } }\n"
        "async function rfLoadSettingsExtra() { if (rfLoadSettingsExtra.busy) return; rfLoadSettingsExtra.busy = true; try { if (window.rfx) S.tray = await window.rfx.trayGet(); const f = await window.rfx?.factoryStatus(false); if (f?.ok) S.fab = f.data; } catch {} finally { rfLoadSettingsExtra.busy = false; } if (S.view === 'settings') render(); }\n"
        "function renderSettings(m) {\n  if (!S.fab && !rfLoadSettingsExtra.busy) setTimeout(rfLoadSettingsExtra, 0);\n", name='settings loader')
s = rep(s, "    case 'view3d': setView3d(v); return;\n",
        "    case 'view3d': setView3d(v); return;\n"
        "    case 'rf-cover': try { localStorage.setItem('rf.coverFirst', v === '1' ? '1' : '0'); } catch {} return render();\n"
        "    case 'rf-traymin': try { S.tray = await window.rfx.traySet({ minimizeToTray: !S.tray?.minimizeToTray }); } catch (err) { fail(err); } return render();\n"
        "    case 'rf-trayhide': try { await window.rfx.trayHide(); } catch (err) { fail(err); } return;\n"
        "    case 'rf-fabfind': { busy(L('Buscando la copia de fábrica…', 'Looking for the factory copy…')); try { const f = await window.rfx.factoryStatus(true); if (!f.ok) throw new Error(f.message); S.fab = f.data; toast(f.data.exists ? 'success' : 'info', f.data.exists ? L('Copia de fábrica guardada', 'Factory copy saved') : L('No se encontró el juego sin cambios', 'The unmodified game was not found')); } catch (err) { fail(err); } finally { busy(null); render(); } return; }\n", name='acts')
wr('rf-app.js', s)

# ------------------------------------------------------------------ preload.cjs
s = rd('preload.cjs')
s += "\n;(()=>{const { contextBridge, ipcRenderer } = require('electron');\ncontextBridge.exposeInMainWorld('rfx', {\n  trayGet: () => ipcRenderer.invoke('rf:tray-get'), traySet: v => ipcRenderer.invoke('rf:tray-set', v), trayHide: () => ipcRenderer.invoke('rf:tray-hide'),\n  factoryStatus: find => ipcRenderer.invoke('rcss:factory-status', !!find),\n});})();\n"
wr('preload.cjs', s)
s = rd('rf-app.js')
s = rep(s, "toast(f.data.exists ? 'success' : 'info',", "toast(f.data.exists ? 'success' : 'error',", name='toast type')
wr('rf-app.js', s)

# ------------------------------------------------------------------ index.cjs (bandeja)
s = rd('index.cjs')
s = rep(s, "l.app.whenReady().then(async()=>{let e=new Dh;await e.init(),", "l.app.whenReady().then(async()=>{let e=new Dh;globalThis.__rfMain=e;await e.init(),", name='main ref')
s = rep(s, "return e.setMenuBarVisibility(!1),e.once(`ready-to-show`,()=>e.show()),await e.loadFile((0,d.join)(Oh,`../renderer/main_window/index.html`)),e}",
        "return e.setMenuBarVisibility(!1),(()=>{try{require((0,d.join)(Oh,`rf-tray.cjs`)).attach(e,{main:globalThis.__rfMain,icon:(0,d.join)(Oh,`app-icon.ico`)})}catch(x){console.error(`bandeja`,x)}})(),e.once(`ready-to-show`,()=>e.show()),await e.loadFile((0,d.join)(Oh,`../renderer/main_window/index.html`)),e}", name='tray attach')
wr('index.cjs', s)

# ------------------------------------------------------------------ index-xm3nOg0u.js (visor 3D, ruedas, arena)
s = rd('index-xm3nOg0u.js')
# #10 · Portada al abrir (opcional): el modelo 3D se carga solo al pulsar «Modelo 3D».
s = rep(s, "jn(s,e=>{l&&(l.moving=a.value&&!e)}),hr(async()=>{try{l=new qS(n.value,!0),l.canTravel=", "jn(s,e=>{l&&(l.moving=a.value&&!e)});const rfLoad=async()=>{try{l=new qS(n.value,!0),l.canTravel=", name='load fn')
s = rep(s, "}catch(e){u||(r.value=`cover`,console.warn(`Vista 3D:`,e))}});function p(){",
        "}catch(e){u||(r.value=`cover`,console.warn(`Vista 3D:`,e))}};hr(()=>{let c=!1;try{c=localStorage.getItem(`rf.coverFirst`)===`1`}catch{}c&&t.entry.imageUrl?(s.value=!0,r.value=`wait`):rfLoad()}),jn(s,e=>{!e&&r.value===`wait`&&(r.value=`loading`,rfLoad())});function p(){", name='deferred load')
# #10 · El visor no dibuja a toda velocidad cuando no pasa nada: 30 fps con animación, ~4 fps en reposo, a tope mientras se mueve la cámara.
s = rep(s, "animate=e=>{if(this.disposed)return;this.frame=requestAnimationFrame(this.animate);let t=Math.min((e-this.last)/1e3,.05);if(this.last=e,document.hidden||!this.inView)return;",
        "animate=e=>{if(this.disposed)return;this.frame=requestAnimationFrame(this.animate);if(document.hidden||!this.inView){this.last=e;return}globalThis.__rfIH||(globalThis.__rfIH=1,[`pointerdown`,`pointermove`,`wheel`,`keydown`,`input`].forEach(k=>addEventListener(k,()=>{globalThis.__rfInput=performance.now()},{passive:!0,capture:!0})));{const q=performance.now()-(globalThis.__rfInput||0),g=q<400?0:!(this.moving&&this.canTravel)&&q>2500&&!this.rfNavGoal?240:30;if(e-(this.rfDrawn||0)<g)return;this.rfDrawn=e}let t=Math.min((e-this.last)/1e3,.05);this.last=e;", name='animate throttle')
s = rep(s, "let n=()=>{f=requestAnimationFrame(n),l.update(),o.render(s,c)};n(),g()",
        "let rfW=0,n=e=>{f=requestAnimationFrame(n);if(document.hidden||(e||0)-rfW<30)return;rfW=e||0;l.update(),o.render(s,c)};n(),g()", name='wheel throttle')
# #12 · Nivel de arena personalizado: deslizador fino, botones −/+ de 0,05, flechas del teclado y campo para escribir.
old_slider = "W(`input`,{type:`range`,min:`0.5`,max:`1.6`,step:`0.05`,value:k.value,disabled:o.value,onInput:e=>k.value=Number(e.target.value),onChange:e=>d({custom:Number(e.target.value)})},null,40,[`value`,`disabled`]),W(`strong`,null,L(Number(k.value).toFixed(2)),1)"
step = lambda delta: "()=>{let v=Math.round(Math.max(.5,Math.min(1.6,Number(k.value)+(" + delta + ")))*100)/100;k.value=v;d({custom:v})}"
new_slider = ("W(`button`,{type:`button`,class:`button button--secondary rf-sandstep`,disabled:o.value,title:`−0.05`,\"aria-label\":`−0.05`,onClick:" + step("-.05") + "},`−`,8,[`disabled`]),"
              "W(`input`,{type:`range`,class:`rf-sandrange`,min:`0.5`,max:`1.6`,step:`0.01`,value:k.value,disabled:o.value,onInput:e=>k.value=Number(e.target.value),onChange:e=>d({custom:Number(e.target.value)}),"
              "onKeydown:e=>{if(![`ArrowLeft`,`ArrowRight`,`ArrowUp`,`ArrowDown`].includes(e.key))return;e.preventDefault();let v=Math.round(Math.max(.5,Math.min(1.6,Number(k.value)+(e.key===`ArrowLeft`||e.key===`ArrowDown`?-.05:.05)))*100)/100;k.value=v;d({custom:v})}},null,40,[`value`,`disabled`]),"
              "W(`button`,{type:`button`,class:`button button--secondary rf-sandstep`,disabled:o.value,title:`+0.05`,\"aria-label\":`+0.05`,onClick:" + step(".05") + "},`+`,8,[`disabled`]),"
              "W(`input`,{type:`text`,inputmode:`decimal`,class:`rf-sandnum`,value:Number(k.value).toFixed(2),disabled:o.value,\"aria-label\":e.t(`sandLvl_custom`),onKeydown:e=>{if(e.key===`Enter`){e.target.blur();return}if(e.key!==`ArrowUp`&&e.key!==`ArrowDown`)return;e.preventDefault();let v=Math.round(Math.max(.5,Math.min(1.6,Number(k.value)+(e.key===`ArrowDown`?-.05:.05)))*100)/100;k.value=v;e.target.value=v.toFixed(2);d({custom:v})},"
              "onChange:e=>{let v=Number(String(e.target.value).replace(`,`,`.`));v=Number.isFinite(v)?Math.round(Math.max(.5,Math.min(1.6,v))*100)/100:Number(k.value);k.value=v;e.target.value=v.toFixed(2);d({custom:v})}},null,40,[`value`,`disabled`,`aria-label`])")
s = rep(s, old_slider, new_slider, name='sand slider')
wr('index-xm3nOg0u.js', s)

# ------------------------------------------------------------------ estilos, versión y empaquetado
s = rd('rf-themes.css')
if '7.4.0' not in s: s += '\n' + rd('parches/design740.css')
wr('rf-themes.css', s)
s = rd('reconstruir-asar.cjs')
s = rep(s, "'rf-mode.cjs', 'rf-731.cjs'];", "'rf-mode.cjs', 'rf-731.cjs', 'rf-fabrica.cjs', 'rf-tray.cjs'];", name='asar extra')
wr('reconstruir-asar.cjs', s)
for n in ('package.json', 'instalar.nsi'):
    s = rd(n); s = s.replace('7.3.3', '7.4.0'); wr(n, s)

# Texto de la ventana Arena infinita: menciona la bandeja.
s = rd('index-xm3nOg0u.js')
s = rep(s, "Keep the editor open while playing (you can minimize it).", "Keep the editor open while playing (you can minimize it or send it to the tray from Settings).", name='sandHow en')
s = rep(s, "Deja el editor abierto mientras juegas (puedes minimizarlo).", "Deja el editor abierto mientras juegas (puedes minimizarlo o enviarlo a la bandeja desde Ajustes).", name='sandHow es')
wr('index-xm3nOg0u.js', s)
