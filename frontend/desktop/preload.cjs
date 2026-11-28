const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('geofDesktop', {
  getSiteUrl: () => ipcRenderer.invoke('desktop:get-site-url'),
  saveSiteUrl: (siteUrl) => ipcRenderer.invoke('desktop:save-site-url', siteUrl),
  login: (credentials) => ipcRenderer.invoke('desktop:login', credentials),
  loadAnalytics: () => ipcRenderer.invoke('desktop:analytics'),
  signOut: () => ipcRenderer.invoke('desktop:sign-out'),
  openSettings: () => ipcRenderer.invoke('desktop:open-settings'),
});