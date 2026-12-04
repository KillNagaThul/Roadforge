'use strict';
// Conecta la ventana "Mods" con el gestor de mods.
const fs = require('fs');
const M = require('./mods-app.cjs');
const A = require('./receta-app.cjs');

function register(electron, ctx) {
  // ctx: { userData, bundled, getGameDir(), setGameDir(dir), onApplied(result, pak) }
  const { ipcMain, dialog, shell, BrowserWindow } = electron;
  const { message } = require('./rf-messages.cjs');
  const locale = () => ctx.getLocale?.() === 'en' ? 'en' : 'es';
  const L = (es, en) => locale() === 'en' ? en : es;
  let busy = false;
  const wrap = (fn) => async (ev, ...args) => { try { return { ok: true, data: await fn(ev, ...args) }; } catch (e) { return { ok: false, message: message(String(e && e.message || e), locale()) }; } };
  const game = () => { const g = A.findGame(ctx.getGameDir()); if (g && g !== ctx.getGameDir()) ctx.setGameDir(g); return g; };
  const exclusive = (fn) => async (ev, ...args) => {
    if (busy) throw new Error('Espera a que termine la operación en curso.');
    busy = true;
    try { return await fn(ev, ...args); } finally { busy = false; }
  };
  const sender = (ev) => (p) => { try { if (!ev.sender.isDestroyed()) ev.sender.send('mods:progress', { ...p, step: message(p.step, locale()) }); } catch (e) { } };

  ipcMain.handle('mods:state', wrap(() => { const g = game(); return { gameDir: g, mods: M.list(g), folder: M.modsRoot() }; }));
  ipcMain.handle('mods:pick', wrap(async (ev) => {
    const w = BrowserWindow.fromWebContents(ev.sender);
    const res = await dialog.showOpenDialog(w, { title: L('Elige el .zip del mod', 'Choose the mod ZIP'), filters: [{ name: L('Mod en .zip', 'ZIP mod'), extensions: ['zip'] }], properties: ['openFile'] });
    if (res.canceled || !res.filePaths[0]) return null;
    const g = game(); if (!g) throw new Error('No encuentro la carpeta de RoadCraft.');
    return M.preview(g, res.filePaths[0]);
  }));
  ipcMain.handle('mods:preview', wrap((ev, zip) => { const g = game(); if (!g) throw new Error('No encuentro la carpeta de RoadCraft.'); if (!zip || !fs.existsSync(zip)) throw new Error('No encuentro ese archivo.'); return M.preview(g, zip); }));
  ipcMain.handle('mods:install', wrap(exclusive(async (ev, zip) => { const g = game(); if (!g) throw new Error('No encuentro la carpeta de RoadCraft.'); return M.install(g, zip, ctx, sender(ev)); })));
  ipcMain.handle('mods:uninstall', wrap(exclusive(async (ev, id) => { const g = game(); return M.uninstall(g, id, ctx, sender(ev)); })));
  ipcMain.handle('mods:forget', wrap((ev, id) => M.forget(id)));
  ipcMain.handle('mods:open-folder', wrap(async () => { const d = M.modsRoot(); fs.mkdirSync(d, { recursive: true }); await shell.openPath(d); return d; }));
  ipcMain.handle('mods:open-game', wrap(async () => { const g = game(); if (!g) throw new Error('No encuentro la carpeta de RoadCraft.'); await shell.openPath(g); return g; }));

  // ---- Roadforge 0.25: desactivar / activar (se guarda una copia del .zip)
  const path = require('path');
  const disFile = () => path.join(M.modsRoot(), 'mods_desactivados.json');
  const disLoad = () => { try { return JSON.parse(fs.readFileSync(disFile(), 'utf8')); } catch (e) { return []; } };
  const disSave = (l) => { fs.mkdirSync(M.modsRoot(), { recursive: true }); const temp=disFile()+'.tmp'; fs.writeFileSync(temp, JSON.stringify(l, null, 2), 'utf8'); fs.renameSync(temp,disFile()); };
  const regMods = () => { try { return JSON.parse(fs.readFileSync(M.registryFile(), 'utf8')).mods || []; } catch (e) { return []; } };
  ipcMain.handle('mods:import-vehicle', wrap(exclusive(async (ev, source) => {
    const initial = M.analyze(source);
    if (!initial.bundle) throw new Error(L('El ZIP no contiene un mod completo de vehículo.', 'The ZIP does not contain a complete vehicle mod.'));
    const dir = path.join(M.modsRoot(), 'Desactivados');
    fs.mkdirSync(dir, { recursive: true });
    const key = require('node:crypto').randomUUID();
    const stage = fs.mkdtempSync(path.join(dir, 'import-'));
    const zip = path.join(dir,key + '.zip');
    try {
      const copy = path.join(stage,'mod.zip');
      fs.copyFileSync(source,copy,fs.constants.COPYFILE_EXCL);
      const info = M.analyze(copy);
      if (!info.bundle) throw new Error(L('El ZIP cambió durante la importación.', 'The ZIP changed during import.'));
      await M.verifyVehicleBundle(copy,info.bundle,stage);
      fs.renameSync(copy,zip);
      const mods = disLoad();
      mods.push({ key, zip, name: initial.name, size: info.bundle.size, count: info.bundle.entries.length, vehicleBundle: info.bundle.vehicles, disabledAt: new Date().toISOString() });
      disSave(mods);
      return { name: initial.name, vehicles: info.bundle.vehicles };
    } catch (error) {
      fs.rmSync(zip,{force:true});
      throw error;
    } finally { fs.rmSync(stage,{recursive:true,force:true}); }
  })));
  ipcMain.handle('mods:disabled', wrap(() => disLoad()));
  ipcMain.handle('mods:disable', wrap(exclusive(async (ev, id) => {
    const g = game(); if (!g) throw new Error('No encuentro la carpeta de RoadCraft.');
    const mod = regMods().find(m => m.id === id); if (!mod) throw new Error('Ese mod ya no está en la lista.');
    const info = M.list(g).find(m => m.id === id) || {};
    let zip = mod.zipPath && fs.existsSync(mod.zipPath) ? mod.zipPath : null;
    if (!zip) {
      const w = BrowserWindow.fromWebContents(ev.sender);
      const res = await dialog.showOpenDialog(w, { title: L('No encuentro el .zip original de "' + mod.name + '". Elígelo para poder volver a activarlo', 'The original ZIP for "' + mod.name + '" is missing. Choose it so the mod can be enabled again'), filters: [{ name: L('Mod en .zip', 'ZIP mod'), extensions: ['zip'] }], properties: ['openFile'] });
      if (res.canceled || !res.filePaths[0]) throw new Error('Para desactivar el mod hace falta su .zip (para poder volver a activarlo). No se ha cambiado nada.');
      zip = res.filePaths[0];
    }
    const dir = path.join(M.modsRoot(), 'Desactivados'); fs.mkdirSync(dir, { recursive: true });
    const key = id; const copy = path.join(dir, key + '.zip'); fs.copyFileSync(zip, copy);
    let r;
    try { r = await M.uninstall(g, id, ctx, sender(ev)); } catch (e) { try { fs.rmSync(copy, { force: true }); } catch (x) { } throw e; }
    const l = disLoad().filter(x => x.key !== key);
    l.push({ key, name: mod.name, zip: copy, size: mod.size, count: info.count, touchesOther: info.touchesOther, injects: info.injects, vehicleBundle: mod.vehicleBundle, installed: mod.installed, disabledAt: new Date().toISOString() });
    disSave(l); return r;
  })));
  ipcMain.handle('mods:enable', wrap(exclusive(async (ev, key) => {
    const g = game(); if (!g) throw new Error('No encuentro la carpeta de RoadCraft.');
    const l = disLoad(); const d = l.find(x => x.key === key); if (!d) throw new Error('Ese mod ya no está en la lista.');
    if (!fs.existsSync(d.zip)) throw new Error('Falta la copia del .zip (' + d.zip + '). Instálalo de nuevo desde su .zip.');
    let r;
    if (d.vehicleBundle) {
      const confirmed = await dialog.showMessageBox(BrowserWindow.fromWebContents(ev.sender),{
        type:'warning', title:L('Activar mod de vehículo','Enable vehicle mod'),
        message:L('Este mod sustituye archivos del vehículo dentro de default_other.pak.','This mod replaces vehicle files inside default_other.pak.'),
        detail:L('Roadforge guardará una copia verificada del PAK y de los archivos afectados. Cierra RoadCraft antes de continuar.','Roadforge will verify a backup of the PAK and affected files. Close RoadCraft before continuing.'),
        buttons:[L('Cancelar','Cancel'),L('Activar con copia','Enable with backup')],defaultId:0,cancelId:0,
      });
      if (confirmed.response!==1) return null;
      if (game()!==g) throw new Error(L('Cambió la carpeta del juego.','The game folder changed.'));
      r = await M.activateVehicle(g,d.zip,ctx,d.name);
    } else r = await M.install(g, d.zip, ctx, sender(ev));
    disSave(disLoad().filter(x => x.key !== key)); try { fs.rmSync(d.zip, { force: true }); } catch (e) { }
    return r;
  })));
  ipcMain.handle('mods:drop-disabled', wrap((ev, key) => { const l = disLoad(); const d = l.find(x => x.key === key); if (d) { try { fs.rmSync(d.zip, { force: true }); } catch (e) { } } disSave(l.filter(x => x.key !== key)); return true; }));
  ipcMain.handle('mods:open-url', wrap(async (ev, u) => { if (!/^https:\/\/(www\.)?nexusmods\.com\//i.test(String(u))) throw new Error('Enlace no permitido.'); await shell.openExternal(u); return true; }));
}
module.exports = { register };
