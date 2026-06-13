const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  takeScreenshot: () => ipcRenderer.invoke('take-screenshot'),
  checkPermission: () => ipcRenderer.invoke('check-permission'),
  requestPermission: () => ipcRenderer.invoke('request-permission'),
  getSettings: () => ipcRenderer.invoke('get-settings'),
  saveSettings: (s) => ipcRenderer.invoke('save-settings', s),
  setOpacity: (v) => ipcRenderer.invoke('set-opacity', v),
  closeOverlay: () => ipcRenderer.send('close-overlay'),
  openOverlay: () => ipcRenderer.send('open-overlay'),
  quitApp: () => ipcRenderer.send('quit-app'),
  onScreenshotCaptured: (cb) => ipcRenderer.on('screenshot-captured', (_, d) => cb(d)),
  onScreenshotError: (cb) => ipcRenderer.on('screenshot-error', () => cb()),
  onClearResult: (cb) => ipcRenderer.on('clear-result', () => cb()),
  onSettingsUpdated: (cb) => ipcRenderer.on('settings-updated', (_, d) => cb(d)),
});
