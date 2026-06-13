const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  takeScreenshot: () => ipcRenderer.invoke('take-screenshot'),
  fetchModels: (apiKey) => ipcRenderer.invoke('fetch-models', apiKey),
  analyzeImage: (payload) => ipcRenderer.invoke('analyze-image', payload),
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
  onTriggerAnalyze: (cb) => ipcRenderer.on('trigger-analyze', () => cb()),
  onSettingsUpdated: (cb) => ipcRenderer.on('settings-updated', (_, d) => cb(d)),
});
