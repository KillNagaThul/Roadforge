const { contextBridge, ipcRenderer, webUtils } = require('electron');
contextBridge.exposeInMainWorld('rcmods', {
  state: () => ipcRenderer.invoke('mods:state'),
  pick: () => ipcRenderer.invoke('mods:pick'),
  preview: (zip) => ipcRenderer.invoke('mods:preview', zip),
  install: (zip) => ipcRenderer.invoke('mods:install', zip),
  uninstall: (id) => ipcRenderer.invoke('mods:uninstall', id),
  forget: (id) => ipcRenderer.invoke('mods:forget', id),
  openFolder: () => ipcRenderer.invoke('mods:open-folder'),
  openGame: () => ipcRenderer.invoke('mods:open-game'),
  disabled: () => ipcRenderer.invoke('mods:disabled'),
  disable: (id) => ipcRenderer.invoke('mods:disable', id),
  enable: (key) => ipcRenderer.invoke('mods:enable', key),
  dropDisabled: (key) => ipcRenderer.invoke('mods:drop-disabled', key),
  openUrl: (u) => ipcRenderer.invoke('mods:open-url', u),
  pathOf: (file) => { try { return webUtils.getPathForFile(file); } catch (e) { return ''; } },
  onProgress: (cb) => ipcRenderer.on('mods:progress', (ev, p) => cb(p)),
});
