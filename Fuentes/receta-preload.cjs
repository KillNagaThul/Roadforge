const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('rcss', {
  onLocale: (callback) => { ipcRenderer.on('rcss:locale', (_event, locale) => callback(locale)); },
  state: () => ipcRenderer.invoke('rcss:state'),
  check: () => ipcRenderer.invoke('rcss:check'),
  apply: () => ipcRenderer.invoke('rcss:apply'),
  restore: () => ipcRenderer.invoke('rcss:restore'),
  disableMissing: () => ipcRenderer.invoke('rcss:disable-missing'),
  removeOps: (items) => ipcRenderer.invoke('rcss:remove', items),
  removeMissing: () => ipcRenderer.invoke('rcss:remove-missing'),
  keepGame: () => ipcRenderer.invoke('rcss:keep-game'),
  restoreFactory: scope => ipcRenderer.invoke('rcss:restore-factory', scope),
  toggle: (i, d) => ipcRenderer.invoke('rcss:toggle', i, d),
  toggleGroup: (idxs, d) => ipcRenderer.invoke('rcss:toggle-group', idxs, d),
  pickGame: () => ipcRenderer.invoke('rcss:pick-game'),
  openBackups: () => ipcRenderer.invoke('rcss:open-backups'),
  exportRecipe: () => ipcRenderer.invoke('rcss:export'),
  importRecipe: () => ipcRenderer.invoke('rcss:import'),
});
