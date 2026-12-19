let e=require("electron");e.contextBridge.exposeInMainWorld(`roadcraft`,{openRecipe:()=>e.ipcRenderer.invoke(`roadcraft:open-recipe`),openMods:()=>e.ipcRenderer.invoke(`roadcraft:open-mods`),checkUpdates:()=>e.ipcRenderer.invoke(`roadcraft:check-updates`),openUpdateDownload:()=>e.ipcRenderer.invoke(`roadcraft:open-update-download`),openUpdateRelease:()=>e.ipcRenderer.invoke(`roadcraft:open-update-release`),getRoadZoneStatus:()=>e.ipcRenderer.invoke(`roadcraft:road-zone-status`),setFreeRoads:t=>e.ipcRenderer.invoke(`roadcraft:free-roads`,t),getInfiniteSandStatus:()=>e.ipcRenderer.invoke(`roadcraft:infinite-sand-status`),setInfiniteSandForAll:t=>e.ipcRenderer.invoke(`roadcraft:infinite-sand-all`,t),getWheels:t=>e.ipcRenderer.invoke(`roadcraft:wheels-get`,t),getTireCatalog:t=>e.ipcRenderer.invoke(`roadcraft:wheels-catalog`,t),applyWheels:t=>e.ipcRenderer.invoke(`roadcraft:wheels-apply`,t),restoreWheels:t=>e.ipcRenderer.invoke(`roadcraft:wheels-restore`,t),openProjectLink:t=>e.ipcRenderer.invoke(`roadcraft:open-project-link`,t),getVehicleRepairs:t=>e.ipcRenderer.invoke(`roadcraft:repairs-get`,t),applyVehicleRepairs:t=>e.ipcRenderer.invoke(`roadcraft:repairs-apply`,t),restoreVehicleRepairs:()=>e.ipcRenderer.invoke(`roadcraft:repairs-restore`),getWheelPreview:t=>e.ipcRenderer.invoke(`roadcraft:wheel-preview`,t),getPreview:(t,n)=>e.ipcRenderer.invoke(`roadcraft:get-preview`,t,n),getCompanyPaint:t=>e.ipcRenderer.invoke(`roadcraft:get-company-paint`,t),getSettings:()=>e.ipcRenderer.invoke(`roadcraft:get-settings`),scan:()=>e.ipcRenderer.invoke(`roadcraft:scan`),chooseInstall:()=>e.ipcRenderer.invoke(`roadcraft:choose-install`),save:t=>e.ipcRenderer.invoke(`roadcraft:save`,t),restore:(t,n)=>e.ipcRenderer.invoke(`roadcraft:restore`,t,n),chooseImage:t=>e.ipcRenderer.invoke(`roadcraft:choose-image`,t),openFile:t=>e.ipcRenderer.invoke(`roadcraft:open-file`,t),openSourceFolder:()=>e.ipcRenderer.invoke(`roadcraft:open-source-folder`),launchModEditor:()=>e.ipcRenderer.invoke(`roadcraft:launch-mod-editor`),setLocale:t=>e.ipcRenderer.invoke(`roadcraft:set-locale`,t),setUnlimited:t=>e.ipcRenderer.invoke(`roadcraft:set-unlimited`,t),findSaveGames:()=>e.ipcRenderer.invoke(`roadcraft:find-save-games`),chooseSaveGame:()=>e.ipcRenderer.invoke(`roadcraft:choose-save-game`),readSaveGame:t=>e.ipcRenderer.invoke(`roadcraft:read-save-game`,t),writeSaveGame:t=>e.ipcRenderer.invoke(`roadcraft:write-save-game`,t),listSaveBackups:t=>e.ipcRenderer.invoke(`roadcraft:save-backups`,t),makeSaveBackup:t=>e.ipcRenderer.invoke(`roadcraft:save-backup-make`,t),summarizeSaveBackup:t=>e.ipcRenderer.invoke(`roadcraft:save-backup-summary`,t),restoreSaveBackup:t=>e.ipcRenderer.invoke(`roadcraft:save-backup-restore`,t),showSaveFolder:t=>e.ipcRenderer.invoke(`roadcraft:save-folder`,t),getSaveMapInfo:t=>e.ipcRenderer.invoke(`roadcraft:save-map-info`,t),getMapThumbs:()=>e.ipcRenderer.invoke(`roadcraft:map-thumbs`),clearSaveFog:t=>e.ipcRenderer.invoke(`roadcraft:save-clear-fog`,t)});
;(()=>{const { contextBridge, ipcRenderer, webUtils } = require('electron');
contextBridge.exposeInMainWorld('rcmods', {
  state: () => ipcRenderer.invoke('mods:state'), pick: () => ipcRenderer.invoke('mods:pick'),
  preview: (zip) => ipcRenderer.invoke('mods:preview', zip), install: (zip) => ipcRenderer.invoke('mods:install', zip),
  uninstall: (id) => ipcRenderer.invoke('mods:uninstall', id), forget: (id) => ipcRenderer.invoke('mods:forget', id),
  openFolder: () => ipcRenderer.invoke('mods:open-folder'), openGame: () => ipcRenderer.invoke('mods:open-game'),
  disabled: () => ipcRenderer.invoke('mods:disabled'),
  importVehicle: zip => ipcRenderer.invoke('mods:import-vehicle', zip), disable: (id) => ipcRenderer.invoke('mods:disable', id),
  enable: (key) => ipcRenderer.invoke('mods:enable', key), dropDisabled: (key) => ipcRenderer.invoke('mods:drop-disabled', key),
  openUrl: (u) => ipcRenderer.invoke('mods:open-url', u),
  pathOf: (file) => { try { return webUtils.getPathForFile(file); } catch (e) { return ''; } },
  onProgress: (cb) => ipcRenderer.on('mods:progress', (ev, p) => cb(p)),
});
contextBridge.exposeInMainWorld('rcss', {
  state: () => ipcRenderer.invoke('rcss:state'), check: () => ipcRenderer.invoke('rcss:check'),
  apply: () => ipcRenderer.invoke('rcss:apply'), restore: () => ipcRenderer.invoke('rcss:restore'),
  disableMissing: () => ipcRenderer.invoke('rcss:disable-missing'),
  removeOps: items => ipcRenderer.invoke('rcss:remove', items), removeMissing: () => ipcRenderer.invoke('rcss:remove-missing'),
  keepGame: () => ipcRenderer.invoke('rcss:keep-game'),
  restoreFactory: scope => ipcRenderer.invoke('rcss:restore-factory', scope),
  toggle: (i, d) => ipcRenderer.invoke('rcss:toggle', i, d), toggleGroup: (idxs, d) => ipcRenderer.invoke('rcss:toggle-group', idxs, d),
  pickGame: () => ipcRenderer.invoke('rcss:pick-game'), openBackups: () => ipcRenderer.invoke('rcss:open-backups'),
  exportRecipe: () => ipcRenderer.invoke('rcss:export'), importRecipe: () => ipcRenderer.invoke('rcss:import'),
});})();

;(()=>{const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('rfx', {
  trayGet: () => ipcRenderer.invoke('rf:tray-get'), traySet: v => ipcRenderer.invoke('rf:tray-set', v), trayHide: () => ipcRenderer.invoke('rf:tray-hide'), trayLaunch: () => ipcRenderer.invoke('rf:tray-launch'),
  factoryStatus: find => ipcRenderer.invoke('rcss:factory-status', !!find),
  cisternGet: () => ipcRenderer.invoke('rf8:cistern-get'), cisternSet: v => ipcRenderer.invoke('rf8:cistern-set', v),
});})();

;(()=>{const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('rfg', {
  get: () => ipcRenderer.invoke('rf:gauges-get'), set: v => ipcRenderer.invoke('rf:gauges-set', v),
  place: on => ipcRenderer.invoke('rf:gauges-place', on), preview: style => ipcRenderer.invoke('rf:gauges-preview', style),
});})();
