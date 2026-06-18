const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  takeScreenshot:       () => ipcRenderer.invoke('take-screenshot'),
  fetchModels:          (k) => ipcRenderer.invoke('fetch-models', k),
  analyzeImage:         (p) => ipcRenderer.invoke('analyze-image', p),
  checkPermission:      () => ipcRenderer.invoke('check-permission'),
  requestPermission:    () => ipcRenderer.invoke('request-permission'),
  getSettings:          () => ipcRenderer.invoke('get-settings'),
  saveSettings:         (s) => ipcRenderer.invoke('save-settings', s),
  setOpacity:           (v) => ipcRenderer.invoke('set-opacity', v),
  closeOverlay:         () => ipcRenderer.send('close-overlay'),
  openOverlay:          () => ipcRenderer.send('open-overlay'),
  quitApp:              () => ipcRenderer.send('quit-app'),

  // Ollama
  ollamaStatus:          () => ipcRenderer.invoke('ollama-status'),
  ollamaAnalyze:         (p) => ipcRenderer.invoke('ollama-analyze', p),
  ollamaPull:            (m) => ipcRenderer.invoke('ollama-pull', m),
  ollamaCreateModelfile: (p) => ipcRenderer.invoke('ollama-create-modelfile', p),

  onScreenshotCaptured:  (cb) => ipcRenderer.on('screenshot-captured',   (_, d) => cb(d)),
  onScreenshotError:     (cb) => ipcRenderer.on('screenshot-error',       () => cb()),
  onClearResult:         (cb) => ipcRenderer.on('clear-result',           () => cb()),
  onTriggerAnalyze:      (cb) => ipcRenderer.on('trigger-analyze',        () => cb()),
  onToggleVoice:         (cb) => ipcRenderer.on('toggle-voice',           () => cb()),
  onVoiceStatus:         (cb) => ipcRenderer.on('voice-status',           (_, m) => cb(m)),
  onSettingsUpdated:     (cb) => ipcRenderer.on('settings-updated',       (_, d) => cb(d)),
  onOllamaPullProgress:  (cb) => ipcRenderer.on('ollama-pull-progress',   (_, d) => cb(d)),
  transcribeAudio:       (p)  => ipcRenderer.invoke('transcribe-audio', p),
  localTranscribe:       (p)  => ipcRenderer.invoke('local-transcribe', p),
  ocrScreenshot:         (p)  => ipcRenderer.invoke('ocr-screenshot', p),
});
