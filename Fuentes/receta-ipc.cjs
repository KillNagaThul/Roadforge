'use strict';
// Conecta la ventana "Mis modificaciones" con la lógica común. Lo usan el editor y la herramienta aparte.
const path = require('path');
const fs = require('fs');
const A = require('./receta-app.cjs');
const { message } = require('./rf-messages.cjs');
const FAB = require('./rf-fabrica.cjs');

function register(electron, ctx) {
  // ctx: { userData, bundled, getLocale(), getGameDir(), setGameDir(dir), onApplied(result), who }
  const { ipcMain, dialog, shell, BrowserWindow } = electron;
  const locale = () => ctx.getLocale?.() === "en" ? "en" : "es";
  const L = (es, en) => locale() === "en" ? en : es;
  const recipe = () => A.loadOrInit(ctx.userData, ctx.bundled);
  const wrap = (fn) => async (ev, ...args) => { try { return { ok: true, data: await fn(ev, ...args) }; } catch (e) { return { ok: false, message: message(String(e && e.message || e), locale()) }; } };
  const game = () => { const g = A.findGame(ctx.getGameDir()); if (g && g !== ctx.getGameDir()) ctx.setGameDir(g); return g; };
  const editorBackups = () => { try { return path.join(electron.app.getPath('userData'), 'backups', 'packages'); } catch { return ''; } };
  const factoryCopy = g => FAB.ensure(A.pakOf(g), A.backupsRoot(), editorBackups()).catch(() => null);
  // 7.4.0: guarda sola la copia de fábrica en cuanto encuentra el PAK original.
  setTimeout(() => { try { const g = game(); if (g) factoryCopy(g); } catch {} }, 6000);
  ipcMain.handle('rcss:factory-status', wrap(async (ev, find) => { const g = game(); if (find && g) await factoryCopy(g); return FAB.status(A.backupsRoot()); }));
  ipcMain.handle('rcss:state', wrap(() => { const r = recipe(); const g = game(); return { who: ctx.who, status: A.status(g, r), vehicleMods: require('./mods-app.cjs').activeVehicleMods(g), groups: A.describe(r, locale()), unlimitedMode: r.unlimitedMode === true, recipeFile: A.recipePath(ctx.userData), backups: A.backupsRoot(), mirror: A.mirrorDir(), latestBackup: A.latestBackup() }; }));
  ipcMain.handle('rcss:check', wrap(() => { const g = game(); if (!g) throw new Error(L("No encuentro RoadCraft. Pulsa \"Cambiar carpeta\".", "RoadCraft was not found. Click \"Change folder\".")); return A.check(g, recipe(), locale()); }));
  ipcMain.handle('rcss:apply', wrap(async () => { const g = game(); if (!g) throw new Error(L("No encuentro RoadCraft. Pulsa \"Cambiar carpeta\".", "RoadCraft was not found. Click \"Change folder\".")); await factoryCopy(g); const r = recipe(); const res = A.apply(g, r, ctx.userData, { locale: locale() }); if (ctx.onApplied) await ctx.onApplied(res, A.pakOf(g)); return res; }));
  ipcMain.handle('rcss:restore', wrap(async () => { const g = game(); if (!g) throw new Error(L("No encuentro RoadCraft.", "RoadCraft was not found.")); const res = A.restoreLast(g, recipe(), ctx.userData); if (ctx.onRestored) await ctx.onRestored(res, A.pakOf(g)); return res; }));
  ipcMain.handle('rcss:disable-missing', wrap(() => {
    const target = game();
    if (!target) throw new Error(L('No encuentro RoadCraft.', 'RoadCraft was not found.'));
    return A.disableMissingSettings(target, recipe(), ctx.userData);
  }));
  ipcMain.handle('rcss:remove', wrap((ev, items) => A.removeOps(recipe(), ctx.userData, items)));
  ipcMain.handle('rcss:remove-missing', wrap(() => {
    const target = game();
    if (!target) throw new Error(L('No encuentro RoadCraft.', 'RoadCraft was not found.'));
    return A.removeMissingSettings(target, recipe(), ctx.userData);
  }));
  ipcMain.handle('rcss:keep-game', wrap(() => {
    const target = game();
    if (!target) throw new Error(L('No encuentro RoadCraft.', 'RoadCraft was not found.'));
    return A.adoptGame(target, recipe(), ctx.userData);
  }));
  // 8.0.0 (issue #42): cisterna de combustible de la tienda. Capacidad e infinita en el recurso FUEL;
  // precios de compra y venta del FUEL en la tienda de cada mapa. Se guardan en «Mis modificaciones».
  const CIS_FILE = 'ssl/autogen_designer_wizard/resource/auto_fuel_resource/auto_fuel_resource_sub_fuel.cls';
  const CIS_DEF = { cap: 1500, inf: false, buy: 4000, sell: 500 };
  const cisRead = (pakFile) => {
    const E = A.E, k = E.readPak(pakFile), names = new Set(k.entries.map(e => e.name));
    if (!names.has(CIS_FILE)) return null;
    const lm = E.leafMap(E.parse(E.splitLines(E.readEntry(k, CIS_FILE).toString('utf8'))));
    const P = f => JSON.stringify(['properties', 'prop_fuel_station', f]);
    const out = { cap: Number(lm.get(P('maxFuelTankVolume'))?.value), inf: /^True/i.test(lm.get(P('infinityFuel'))?.value || ''), hasInf: lm.has(P('infinityFuel')), hasStart: lm.has(P('startFuelTankVolume')), stores: [] };
    for (const e of k.entries) {
      if (!/\/buildings\/[^]*store[^/]*\.cls$/i.test(e.name)) continue;
      const t = E.readEntry(k, e.name).toString('utf8'); if (!/resourceType\s+=\s+"FUEL"/.test(t)) continue;
      const m = E.leafMap(E.parse(E.splitLines(t)));
      for (const [key, v] of m) if (v.value === '"FUEL"') {
        const base = JSON.parse(key); base.pop();
        const b = m.get(JSON.stringify([...base, 'pricePurchase'])), sl = m.get(JSON.stringify([...base, 'priceSale']));
        if (b && sl) out.stores.push({ file: e.name, base, buy: Number(b.value), sell: Number(sl.value) });
      }
    }
    const mode = a => { const c = new Map(); for (const x of a) c.set(x, (c.get(x) || 0) + 1); return [...c].sort((x, y) => y[1] - x[1])[0]?.[0]; };
    out.buy = mode(out.stores.map(x => x.buy)); out.sell = mode(out.stores.map(x => x.sell));
    return out;
  };
  const cisFactory = () => { try { const f = FAB.factoryFile(A.backupsRoot()); if (fs.existsSync(f)) { const r = cisRead(f); if (r) return { cap: r.cap, inf: r.inf, buy: r.buy, sell: r.sell }; } } catch {} return { ...CIS_DEF }; };
  ipcMain.handle('rf8:cistern-get', wrap(() => {
    const g = game(); if (!g) throw new Error(L('No encuentro RoadCraft.', 'RoadCraft was not found.'));
    const cur = cisRead(A.pakOf(g)); if (!cur) throw new Error(L('Esta versión del juego no tiene la cisterna de combustible.', 'This game version has no fuel cistern.'));
    return { cap: cur.cap, inf: cur.inf, buy: cur.buy, sell: cur.sell, stores: cur.stores.length, hasInf: cur.hasInf, factory: cisFactory() };
  }));
  ipcMain.handle('rf8:cistern-set', wrap(async (ev, v) => {
    const g = game(); if (!g) throw new Error(L('No encuentro RoadCraft.', 'RoadCraft was not found.'));
    const num = (x, lo, hi, what) => { const n = Math.round(Number(x)); if (!Number.isFinite(n) || n < lo || n > hi) throw new Error(L(`${what}: escribe un número entre ${lo} y ${hi}.`, `${what}: enter a number between ${lo} and ${hi}.`)); return n; };
    const cap = num(v?.cap, 100, 1000000, L('Capacidad', 'Capacity')), buy = num(v?.buy, 0, 100000000, L('Precio de compra', 'Purchase price')), sell = num(v?.sell, 0, 100000000, L('Precio de venta', 'Sale price')), inf = v?.inf === true;
    const cur = cisRead(A.pakOf(g)); if (!cur) throw new Error(L('Esta versión del juego no tiene la cisterna de combustible.', 'This game version has no fuel cistern.'));
    const fab = cisFactory(), E = A.E, r = recipe();
    const want = [], drop = [];
    const put = (file, path, value, base) => { const op = { kind: 'set', file, path, value: String(value), base: String(base), veh: 'Tienda · cisterna de combustible', source: 'rf8' }; (String(value) === String(base) ? drop : want).push(op); };
    const F = ['properties', 'prop_fuel_station'];
    put(CIS_FILE, [...F, 'maxFuelTankVolume'], cap, fab.cap);
    if (cur.hasStart) put(CIS_FILE, [...F, 'startFuelTankVolume'], cap, fab.cap);
    if (cur.hasInf) put(CIS_FILE, [...F, 'infinityFuel'], inf ? 'True' : 'False', fab.inf ? 'True' : 'False');
    for (const st of cur.stores) { put(st.file, [...st.base, 'pricePurchase'], buy, fab.buy); put(st.file, [...st.base, 'priceSale'], sell, fab.sell); }
    const gone = new Set(drop.map(o => E.opKey(o)));
    r.ops = r.ops.filter(o => !gone.has(E.opKey(o)));
    E.mergeOps(r, want, 'rf8');
    A.save(ctx.userData, r);
    if (!want.length && !drop.length) return { changed: false };
    // Los valores que vuelven al de fábrica se escriben directamente: se aplican como un cambio más y luego salen de la receta.
    const tmp = JSON.parse(JSON.stringify(r)); E.mergeOps(tmp, drop, 'rf8');
    await factoryCopy(g);
    const res = A.apply(g, tmp, ctx.userData, { locale: locale() });
    const r2 = recipe(); r2.ops = r2.ops.filter(o => !gone.has(E.opKey(o))); A.save(ctx.userData, r2);
    if (ctx.onApplied) await ctx.onApplied(res, A.pakOf(g));
    return { changed: true, summary: res.summary, stores: cur.stores.length };
  }));
  ipcMain.handle('rcss:restore-factory', wrap(async (ev, scope) => {
    const target = game();
    if (!target) throw new Error(L('No encuentro RoadCraft.', 'RoadCraft was not found.'));
    const signature = A.sig(A.pakOf(target));
    const initial = recipe();
    const win = BrowserWindow.fromWebContents(ev.sender);
    // 7.4.0: se usa sola la copia de fábrica guardada; ya no se pide elegir un archivo.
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
    }
    const loose = A.looseVehicleFiles(target, scope);
    const confirm = await dialog.showMessageBox(win, {
      type: 'warning', title: L('Restaurar el original', 'Restore factory PAK'),
      message: scope?.outOfRange ? L('¿Quitar solo los ajustes fuera de rango y restaurar los que estén aplicados?', 'Remove only out-of-range settings and restore any applied values?') : scope ? L('¿Restaurar la selección a su estado de fábrica?', 'Restore the selection to its factory state?') : L('¿Reemplazar el PAK activo por esta copia de fábrica?', 'Replace the active PAK with this factory copy?'),
      detail: [L('Se usa la copia de fábrica guardada por Roadforge. Antes se guardan el PAK actual y la receta.', 'Roadforge uses its saved factory copy. The current PAK and recipe are backed up first.'), ...(loose.length ? [L('Se guardará una copia y se retirarán estos archivos sueltos:', 'These loose files will be backed up and removed:'), loose.join('\n')] : [])].join('\n\n'),
      buttons: scope?.outOfRange ? [L('Cancelar', 'Cancel'), L('Limpiar fuera de rango', 'Remove out-of-range settings')] : scope ? [L('Cancelar', 'Cancel'), L('Restaurar y conservar en la receta (desactivado)', 'Restore and keep disabled in recipe'), L('Restaurar y quitar de la receta', 'Restore and remove from recipe')] : [L('Cancelar', 'Cancel'), L('Restaurar', 'Restore')],
      defaultId: 0, cancelId: 0,
    });
    if (confirm.response !== 1 && !(scope && confirm.response === 2)) return null;
    if (game() !== target) throw new Error(L('Cambió la carpeta seleccionada. Vuelve a intentarlo.', 'The selected game folder changed. Try again.'));
    try {
      const latest = recipe();
      if (JSON.stringify(initial.ops) !== JSON.stringify(latest.ops)) throw new Error(L('La receta cambió durante la confirmación. Vuelve a intentarlo.', 'The recipe changed during confirmation. Try again.'));
      return A.restoreFactory(target, source, latest, ctx.userData, { expectedSignature: signature, scope, inspectorSelection: ctx.inspectorSelection, looseFiles: loose, removeRecipe: scope?.outOfRange === true || confirm.response === 2 });
    } catch (error) {
      const known = {
        'Unable to verify that RoadCraft is closed. Check permissions and try again.': 'No se pudo comprobar si RoadCraft está cerrado. Revisa los permisos y vuelve a intentarlo.',
        'The active PAK changed during confirmation. Review the game folder and retry.': 'El PAK activo cambió durante la confirmación. Revisa la carpeta del juego y vuelve a intentarlo.',
        'This PAK does not match the verified factory reference. Select a verified factory backup or use Steam to verify the game.': 'El PAK no coincide con la referencia de fábrica. Selecciona una copia original verificada o usa Steam para verificar el juego.',
        'The PAK has a different file index. Use Steam to verify the installed version.': 'El contenido del PAK pertenece a un índice distinto. Usa Steam para verificar la versión instalada.',
        'The backup did not match the active PAK. Check available disk space and retry.': 'La copia de seguridad no coincide con el PAK activo. Revisa el espacio disponible y vuelve a intentarlo.',
        'The selected change has no compatible factory entry. Restore the whole vehicle or check the game version.': 'Ese ajuste no tiene un valor compatible en la copia de fábrica. Restaura el vehículo completo o comprueba la versión del juego.',
        'Loose vehicle files changed during confirmation. Review the files and retry.': 'Los archivos sueltos cambiaron durante la confirmación. Revisa los archivos y vuelve a intentarlo.',
        'A loose vehicle file changed while being backed up.': 'Uno de los archivos sueltos cambió mientras se hacía la copia de seguridad.',
        'No verified factory value for an active out-of-range setting.': 'Falta un valor de fábrica verificado para un ajuste aplicado fuera de rango.',
        'A selected setting could not be restored safely.': 'No se pudo restaurar de forma segura uno de los ajustes seleccionados.',
        'Disable the vehicle mod before restoring these settings.': 'Desactiva el mod de vehículo antes de restaurar estos ajustes.',
        'The staged PAK failed verification.': 'La copia temporal del PAK no superó la verificación.',
        'Close RoadCraft and retry. The active PAK may have changed.': 'Cierra RoadCraft y vuelve a intentarlo. El PAK activo puede haber cambiado.',
      };
      throw new Error(L(known[error.message] || error.message, error.message));
    }
  }));
  ipcMain.handle('rcss:toggle', wrap((ev, i, disabled) => { const r = recipe(); if (!r.ops[i]) throw new Error(L("Cambio no encontrado.", "Change not found.")); r.ops[i].disabled = !!disabled; A.save(ctx.userData, r); return true; }));
  ipcMain.handle('rcss:toggle-group', wrap((ev, idxs, disabled) => { const r = recipe(); for (const i of idxs) if (r.ops[i]) r.ops[i].disabled = !!disabled; A.save(ctx.userData, r); return true; }));
  ipcMain.handle('rcss:pick-game', wrap(async (ev) => {
    const w = BrowserWindow.fromWebContents(ev.sender);
    const res = await dialog.showOpenDialog(w, { title: L("Elige la carpeta de RoadCraft", "Choose the RoadCraft folder"), properties: ['openDirectory'] });
    if (res.canceled || !res.filePaths[0]) return null;
    let d = res.filePaths[0]; if (!A.isGameDir(d) && A.isGameDir(path.join(d, 'RoadCraft'))) d = path.join(d, 'RoadCraft');
    if (!A.isGameDir(d)) throw new Error(L('Esa carpeta no es la de RoadCraft (no encuentro root\\paks\\client\\default\\default_other.pak).', 'That folder does not contain RoadCraft (root\\paks\\client\\default\\default_other.pak is missing).'));
    ctx.setGameDir(d); return d;
  }));
  ipcMain.handle('rcss:open-backups', wrap(async () => { const d = A.backupsRoot(); fs.mkdirSync(d, { recursive: true }); await shell.openPath(d); return d; }));
  ipcMain.handle('rcss:export', wrap(async (ev) => {
    const w = BrowserWindow.fromWebContents(ev.sender);
    const res = await dialog.showSaveDialog(w, { title: L("Guardar copia de la receta", "Save a copy of the recipe"), defaultPath: path.join(A.backupsRoot(), 'mis_modificaciones_roadcraft.json'), filters: [{ name: L("Receta", "Recipe"), extensions: ['json'] }] });
    if (res.canceled || !res.filePath) return null; fs.mkdirSync(path.dirname(res.filePath), { recursive: true }); fs.copyFileSync(A.recipePath(ctx.userData), res.filePath); return res.filePath;
  }));
  ipcMain.handle('rcss:import', wrap(async (ev) => {
    const w = BrowserWindow.fromWebContents(ev.sender);
    const res = await dialog.showOpenDialog(w, { title: L("Cargar una receta", "Load a recipe"), filters: [{ name: L("Receta", "Recipe"), extensions: ['json'] }], properties: ['openFile'] });
    if (res.canceled || !res.filePaths[0]) return null;
    const incoming = A.E.loadRecipe(res.filePaths[0]); const r = recipe();
    fs.copyFileSync(A.recipePath(ctx.userData), A.recipePath(ctx.userData) + '.antes-de-importar');
    if (incoming.unlimitedMode === true) r.unlimitedMode = true; const m = A.E.mergeOps(r, incoming.ops.map(o => Object.assign({}, o)), 'importada'); A.save(ctx.userData, r); return m;
  }));
}
module.exports = { register };
