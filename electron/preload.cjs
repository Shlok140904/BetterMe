const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('betterMeAPI', {
  isElectron: true,
  loadData: () => ipcRenderer.invoke('betterme:loadData'),
  saveData: (data) => ipcRenderer.invoke('betterme:saveData', data),
  getDataPath: () => ipcRenderer.invoke('betterme:getDataPath'),
  loadSupabaseConfig: () => ipcRenderer.invoke('betterme:loadSupabaseConfig'),
  saveSupabaseConfig: (cfg) => ipcRenderer.invoke('betterme:saveSupabaseConfig', cfg),
});
