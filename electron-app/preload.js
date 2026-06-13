const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // Screenshot
  takeScreenshot: () => ipcRenderer.invoke('take-screenshot'),

  // Settings
  getSettings: () => ipcRenderer.invoke('get-settings'),
  saveSettings: (settings) => ipcRenderer.invoke('save-settings', settings),
  setOpacity: (value) => ipcRenderer.invoke('set-opacity', value),

  // Window control
  closeOverlay: () => ipcRenderer.send('close-overlay'),
  openOverlay: () => ipcRenderer.send('open-overlay'),
  quitApp: () => ipcRenderer.send('quit-app'),
  resizeOverlay: (size) => ipcRenderer.send('resize-overlay', size),

  // Events from main process
  onScreenshotCaptured: (cb) => ipcRenderer.on('screenshot-captured', (_, data) => cb(data)),
  onClearResult: (cb) => ipcRenderer.on('clear-result', () => cb()),
  onSettingsUpdated: (cb) => ipcRenderer.on('settings-updated', (_, data) => cb(data)),
});
