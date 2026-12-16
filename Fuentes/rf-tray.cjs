'use strict';
// Roadforge 7.4.0 · modo bandeja (issue #10).
// Al minimizar (si está activado) o con «Ir a la bandeja», la ventana se oculta: deja de dibujar
// y el ayudante de arena infinita sigue funcionando con F9.
// 7.5.4 (issue #29): al volver de la bandeja la ventana recupera el tamaño que tenía antes de ocultarse
// (maximizada o con su tamaño y posición). Al arrancar se abre siempre maximizada (index.cjs).
const { app, Tray, Menu, ipcMain, nativeImage } = require('electron');
const fs = require('fs');
const path = require('path');

let tray = null, win = null, main = null, icon = null, quitting = false, told = false, cfg = null;
// Último estado visible de la ventana: maximizada o no, y su tamaño y posición sin maximizar.
const last = { max: true, bounds: null };
let restoring = false, restoreTimer = null;
const cfgFile = () => path.join(app.getPath('userData'), 'bandeja.json');
function load() {
  if (cfg) return cfg;
  let c = {};
  try { c = JSON.parse(fs.readFileSync(cfgFile(), 'utf8')); } catch {}
  cfg = { minimizeToTray: false, ...c };
  return cfg;
}
function save() { try { fs.writeFileSync(cfgFile(), JSON.stringify(cfg, null, 2)); } catch {} }
const en = () => main?.settings?.locale !== 'es';
const L = (es, e) => en() ? e : es;

async function sand() { try { return await globalThis.__rcSand.status(main); } catch { return null; } }
async function menu() {
  const s = await sand();
  return Menu.buildFromTemplate([
    { label: L('Abrir Roadforge', 'Open Roadforge'), click: show },
    { type: 'separator' },
    { label: L('Arena infinita (F9)', 'Infinite sand (F9)'), type: 'checkbox', checked: !!s?.active, enabled: !!s?.helper,
      click: async item => { try { await globalThis.__rcSand.set({ active: item.checked }, main); } catch {} } },
    { type: 'separator' },
    { label: L('Salir de Roadforge', 'Quit Roadforge'), click: () => { quitting = true; app.quit(); } },
  ]);
}
function ensureTray() {
  if (tray) return;
  tray = new Tray(icon ? nativeImage.createFromPath(icon) : nativeImage.createEmpty());
  tray.setToolTip('Roadforge');
  tray.on('click', show);
  tray.on('double-click', show);
  tray.on('right-click', async () => { try { tray.popUpContextMenu(await menu()); } catch {} });
}
function remember() {
  // 7.5.5: mientras se restaura la ventana, Windows la pasa un momento por 1280 × 800 y al minimizar
  // la lleva a −32000; esos tamaños y posiciones no se guardan.
  if (restoring || !win || win.isDestroyed() || !win.isVisible() || win.isMinimized()) return;
  const max = win.isMaximized() || win.isFullScreen();
  if (max) { last.max = true; return; }
  const b = win.getBounds();
  if (b.x <= -10000 || b.y <= -10000 || b.width < 100 || b.height < 100) return;
  last.max = false; last.bounds = b;
}
function show() {
  if (!win || win.isDestroyed()) return;
  const wasHidden = !win.isVisible() || win.isMinimized();
  if (wasHidden) {
    const target = { max: last.max, bounds: last.bounds && { ...last.bounds } };
    restoring = true; clearTimeout(restoreTimer);
    if (win.isMinimized()) win.restore();
    if (target.max) win.maximize();
    else if (target.bounds) { if (win.isMaximized()) win.unmaximize(); win.setBounds(target.bounds); }
    win.show();
    if (!target.max && target.bounds) win.setBounds(target.bounds);
    last.max = target.max; last.bounds = target.bounds;
    // Windows puede mandar los últimos eventos de tamaño un poco después: se ignoran durante un momento.
    restoreTimer = setTimeout(() => { restoring = false; remember(); }, 400);
  } else win.show();
  win.focus();
  try { win.webContents.send('rf:tray', false); } catch {}
}
function hide() {
  if (!win || win.isDestroyed()) return false;
  remember();
  ensureTray();
  try { win.webContents.send('rf:tray', true); } catch {}
  win.hide();
  if (!told && process.platform === 'win32') {
    told = true;
    try {
      tray.displayBalloon({ iconType: 'info', title: 'Roadforge',
        content: L('Roadforge sigue en la bandeja. La arena infinita y F9 siguen funcionando.', 'Roadforge is still running in the tray. Infinite sand and F9 keep working.') });
    } catch {}
  }
  return true;
}

function attach(window, opts) {
  win = window; main = opts?.main || main; icon = opts?.icon || icon;
  load();
  for (const ev of ['maximize', 'unmaximize', 'resize', 'move', 'show', 'enter-full-screen', 'leave-full-screen'])
    win.on(ev, remember);
  win.on('minimize', event => { if (load().minimizeToTray) { event.preventDefault(); hide(); } });
}
app.on('before-quit', () => { quitting = true; });
ipcMain.handle('rf:tray-get', () => ({ ...load() }));
ipcMain.handle('rf:tray-set', (event, value) => {
  load();
  if (value && typeof value.minimizeToTray === 'boolean') { cfg.minimizeToTray = value.minimizeToTray; save(); }
  return { ...cfg };
});
ipcMain.handle('rf:tray-hide', () => hide());

module.exports = { attach, show, hide, isQuitting: () => quitting };
