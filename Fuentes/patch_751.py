# Roadforge 7.5.1 · «Mis modificaciones»: borrar cambios o grupos (recetas importadas, descontinuadas) de la receta.
# Uso: python3 patch_751.py <carpeta .vite del app.asar extraído (7.5.0)>
import sys, os, re, json
root = sys.argv[1]
def edit(rel, pairs):
    p = os.path.join(root, rel); s = open(p, encoding='utf-8').read()
    for old, new in pairs:
        assert s.count(old) == 1, (rel, s.count(old), old[:90])
        s = s.replace(old, new)
    open(p, 'w', encoding='utf-8').write(s)

# 1) lógica (receta-app.cjs)
FN = r'''
// 7.5.1: borrar de la receta. Solo cambia la receta (con copia); los archivos del juego no se tocan.
function backupRecipe(userData, backupRoot, tag) {
  const folder = path.join(backupRoot, 'Mis_modificaciones');
  fs.mkdirSync(folder, { recursive: true });
  const file = path.join(folder, tag + '-' + stamp() + '-' + randomUUID().slice(0, 8) + '.json');
  fs.copyFileSync(recipePath(userData), file, fs.constants.COPYFILE_EXCL);
  return file;
}
function removeOps(recipe, userData, items, { backupRoot = backupsRoot() } = {}) {
  if (!Array.isArray(items) || !items.length) return { count: 0, backup: null };
  const drop = new Set();
  for (const it of items) {
    const op = recipe.ops[Number(it && it.i)];
    if (!op || E.opKey(op) !== String(it.key)) throw new Error('La receta cambió. Vuelve a intentarlo.');
    drop.add(op);
  }
  const backup = backupRecipe(userData, backupRoot, 'antes-de-borrar');
  save(userData, { ...recipe, ops: recipe.ops.filter(op => !drop.has(op)) });
  return { count: drop.size, backup };
}
function removeMissingSettings(gameDir, recipe, userData, { backupRoot = backupsRoot() } = {}) {
  const pak = pakOf(gameDir);
  const { report } = E.run(pak, recipe, { dryRun: true, blockedFiles: require('./mods-app.cjs').activeVehicleFiles(gameDir) });
  const drop = new Set(report.filter(row => row.status === 'no-encontrado' || row.status === 'falta-archivo').map(row => row.op).filter(Boolean));
  if (!drop.size) return { count: 0, backup: null };
  const backup = backupRecipe(userData, backupRoot, 'antes-de-borrar-no-encontrados');
  save(userData, { ...recipe, ops: recipe.ops.filter(op => !drop.has(op)) });
  return { count: drop.size, backup };
}
'''
edit('build/receta-app.cjs', [
    ('\nfunction latestBackup() {', FN + '\nfunction latestBackup() {'),
    ('module.exports = { adoptGame,', 'module.exports = { removeOps, removeMissingSettings, adoptGame,'),
])
# comprobar que existen stamp y randomUUID en receta-app.cjs
s = open(os.path.join(root, 'build/receta-app.cjs'), encoding='utf-8').read()
assert re.search(r'function stamp\(', s) and 'randomUUID' in s.split('function backupRecipe')[0]

# 2) IPC
edit('build/receta-ipc.cjs', [
    ("  ipcMain.handle('rcss:keep-game',",
     "  ipcMain.handle('rcss:remove', wrap((ev, items) => A.removeOps(recipe(), ctx.userData, items)));\n"
     "  ipcMain.handle('rcss:remove-missing', wrap(() => {\n"
     "    const target = game();\n"
     "    if (!target) throw new Error(L('No encuentro RoadCraft.', 'RoadCraft was not found.'));\n"
     "    return A.removeMissingSettings(target, recipe(), ctx.userData);\n"
     "  }));\n"
     "  ipcMain.handle('rcss:keep-game',"),
])
# 3) preload (ventana principal y ventana aparte)
edit('build/preload.cjs', [
    ("  disableMissing: () => ipcRenderer.invoke('rcss:disable-missing'),\n  keepGame",
     "  disableMissing: () => ipcRenderer.invoke('rcss:disable-missing'),\n  removeOps: items => ipcRenderer.invoke('rcss:remove', items), removeMissing: () => ipcRenderer.invoke('rcss:remove-missing'),\n  keepGame"),
])
edit('build/receta-preload.cjs', [
    ("  disableMissing: () => ipcRenderer.invoke('rcss:disable-missing'),",
     "  disableMissing: () => ipcRenderer.invoke('rcss:disable-missing'),\n  removeOps: (items) => ipcRenderer.invoke('rcss:remove', items),\n  removeMissing: () => ipcRenderer.invoke('rcss:remove-missing'),"),
])

# 4) interfaz (rf-app.js)
TRASH = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v6M14 11v6"/></svg>'
edit('renderer/main_window/assets/rf-app.js', [
    # papelera en la cabecera de cada grupo
    ("<span class=\"c\">${on === g.shown.length ? '' : on + '/'}${g.shown.length} ${L(g.shown.length === 1 ? 'cambio' : 'cambios', g.shown.length === 1 ? 'change' : 'changes')}</span></div>",
     "<span class=\"c\">${on === g.shown.length ? '' : on + '/'}${g.shown.length} ${L(g.shown.length === 1 ? 'cambio' : 'cambios', g.shown.length === 1 ? 'change' : 'changes')}</span><button type=\"button\" class=\"rf-del\" data-act=\"rc-del-grp\" data-v=\"${esc(g.name)}\" title=\"${L('Borrar de Mis modificaciones', 'Delete from My modifications')}\" aria-label=\"${L('Borrar', 'Delete')} ${esc(g.displayName || g.name)}\">" + TRASH + "<span>${L('Borrar', 'Delete')}</span></button></div>"),
    # botón por cambio
    ("${i.kind === 'set' ? `<button type=\"button\" class=\"rf-ghost\" data-act=\"rc-factory-op\" data-v=\"${i.i}\" data-key=\"${esc(i.key)}\">${L('Restaurar', 'Restore')}</button>` : ''}</label>",
     "${i.kind === 'set' ? `<button type=\"button\" class=\"rf-ghost\" data-act=\"rc-factory-op\" data-v=\"${i.i}\" data-key=\"${esc(i.key)}\">${L('Restaurar', 'Restore')}</button>` : ''}<button type=\"button\" class=\"rf-del sm\" data-act=\"rc-del-op\" data-v=\"${i.i}\" data-key=\"${esc(i.key)}\" title=\"${L('Borrar este cambio de la receta', 'Delete this change from the recipe')}\" aria-label=\"${L('Borrar', 'Delete')}\">" + TRASH + "</button></label>"),
    # en el resultado de «Comprobar»
    ("(issues.some(row => row.status === 'no-encontrado') ? `<button class=\"rf-ghost\" data-act=\"rc-disable-missing\">${L('Desactivar ajustes no encontrados', 'Disable missing settings')}</button>` : '') +",
     "(issues.some(row => row.status === 'no-encontrado') ? `<button class=\"rf-ghost\" data-act=\"rc-disable-missing\">${L('Desactivar ajustes no encontrados', 'Disable missing settings')}</button>` : '') +\n"
     "    (issues.some(row => row.status === 'no-encontrado' || row.status === 'falta-archivo') ? ` <button class=\"rf-ghost rf-del-txt\" data-act=\"rc-del-missing\">${L('Borrar de la receta lo que ya no existe', 'Delete what no longer exists from the recipe')}</button>` : '') +"),
    # acciones
    ("    case 'rc-disable-missing': {",
     r"""    case 'rc-del-op':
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
    case 'rc-disable-missing': {"""),
])
# 5) estilo
CSS = r'''
/* 7.5.1 · Borrar en «Mis modificaciones» */
.rf-grp .h button.rf-del{all:unset;flex:0 0 auto;display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 10px;border-radius:8px;border:1px solid var(--fieldline);background:var(--field);color:var(--mut);font-size:12px;cursor:pointer}
.rf-op button.rf-del{display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;padding:0;border-radius:8px;border:1px solid var(--fieldline);background:var(--field);color:var(--mut);cursor:pointer}
.rf-grp .h button.rf-del:hover,.rf-op button.rf-del:hover,.rf-ghost.rf-del-txt:hover{color:#ff8a7a;border-color:#c0504a;background:rgba(192,80,74,.14)}
.rf-grp .h button.rf-del:focus-visible,.rf-op button.rf-del:focus-visible{outline:2px solid var(--ring);outline-offset:2px}
'''
p = os.path.join(root, 'renderer/main_window/assets/rf-themes.css')
open(p, 'a', encoding='utf-8').write(CSS)
print('ok')
