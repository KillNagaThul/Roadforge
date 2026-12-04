'use strict';
// Conecta la ventana "Mis modificaciones" con la lógica común. Lo usan el editor y la herramienta aparte.
const path = require('path');
const fs = require('fs');
const A = require('./receta-app.cjs');
const { message } = require('./rf-messages.cjs');

function register(electron, ctx) {
  // ctx: { userData, bundled, getLocale(), getGameDir(), setGameDir(dir), onApplied(result), who }
  const { ipcMain, dialog, shell, BrowserWindow } = electron;
  const locale = () => ctx.getLocale?.() === "en" ? "en" : "es";
  const L = (es, en) => locale() === "en" ? en : es;
  const recipe = () => A.loadOrInit(ctx.userData, ctx.bundled);
  const wrap = (fn) => async (ev, ...args) => { try { return { ok: true, data: await fn(ev, ...args) }; } catch (e) { return { ok: false, message: message(String(e && e.message || e), locale()) }; } };
  const game = () => { const g = A.findGame(ctx.getGameDir()); if (g && g !== ctx.getGameDir()) ctx.setGameDir(g); return g; };
  ipcMain.handle('rcss:state', wrap(() => { const r = recipe(); const g = game(); return { who: ctx.who, status: A.status(g, r), groups: A.describe(r, locale()), recipeFile: A.recipePath(ctx.userData), backups: A.backupsRoot(), mirror: A.mirrorDir(), latestBackup: A.latestBackup() }; }));
  ipcMain.handle('rcss:check', wrap(() => { const g = game(); if (!g) throw new Error(L("No encuentro RoadCraft. Pulsa \"Cambiar carpeta\".", "RoadCraft was not found. Click \"Change folder\".")); return A.check(g, recipe(), locale()); }));
  ipcMain.handle('rcss:apply', wrap(async () => { const g = game(); if (!g) throw new Error(L("No encuentro RoadCraft. Pulsa \"Cambiar carpeta\".", "RoadCraft was not found. Click \"Change folder\".")); const r = recipe(); const res = A.apply(g, r, ctx.userData, { locale: locale() }); if (ctx.onApplied) await ctx.onApplied(res, A.pakOf(g)); return res; }));
  ipcMain.handle('rcss:restore', wrap(async () => { const g = game(); if (!g) throw new Error(L("No encuentro RoadCraft.", "RoadCraft was not found.")); const res = A.restoreLast(g, recipe(), ctx.userData); if (ctx.onRestored) await ctx.onRestored(res, A.pakOf(g)); return res; }));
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
    const m = A.E.mergeOps(r, incoming.ops.map(o => Object.assign({}, o)), 'importada'); A.save(ctx.userData, r); return m;
  }));
}
module.exports = { register };
