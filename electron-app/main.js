const { app, BrowserWindow, globalShortcut, ipcMain, screen, desktopCapturer, systemPreferences, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

// Disable hardware acceleration issues on some systems
app.disableHardwareAcceleration();

let overlayWindow = null;
let controlWindow = null;
let isVisible = true;
let store = null;

// Lazy load electron-store (ESM compat)
async function getStore() {
  if (!store) {
    const { default: Store } = await import('electron-store');
    store = new Store();
  }
  return store;
}

// ─── CREATE INVISIBLE OVERLAY WINDOW ─────────────────────────────────────────
function createOverlayWindow() {
  const { width, height } = screen.getPrimaryDisplay().workAreaSize;

  overlayWindow = new BrowserWindow({
    width: 480,
    height: 680,
    x: width - 500,
    y: 60,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: true,
    movable: true,
    hasShadow: false,
    // ── KEY: hides from screen capture on macOS ──
    type: 'panel',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
  });

  // macOS: exclude from screen capture (won't show in Zoom, Meet, etc.)
  if (process.platform === 'darwin') {
    overlayWindow.setContentProtection(true);
  }

  // Windows: exclude from screen capture
  if (process.platform === 'win32') {
    overlayWindow.setThumbnailClip({ x: 0, y: 0, width: 0, height: 0 });
  }

  overlayWindow.loadFile('overlay.html');
  overlayWindow.setAlwaysOnTop(true, 'screen-saver', 1);
  overlayWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });

  overlayWindow.on('closed', () => { overlayWindow = null; });
}

// ─── CREATE CONTROL PANEL ────────────────────────────────────────────────────
function createControlWindow() {
  controlWindow = new BrowserWindow({
    width: 360,
    height: 200,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    movable: true,
    hasShadow: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
  });

  if (process.platform === 'darwin') {
    controlWindow.setContentProtection(true);
  }

  const { width } = screen.getPrimaryDisplay().workAreaSize;
  controlWindow.setPosition(width - 380, 20);
  controlWindow.loadFile('control.html');
  controlWindow.setAlwaysOnTop(true, 'screen-saver', 1);
  controlWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });

  controlWindow.on('closed', () => { controlWindow = null; });
}

// ─── SCREENSHOT VIA desktopCapturer ──────────────────────────────────────────
async function captureScreen() {
  try {
    const sources = await desktopCapturer.getSources({
      types: ['screen'],
      thumbnailSize: { width: 1920, height: 1080 },
    });

    if (!sources.length) return null;

    // Get the primary screen source
    const primary = sources[0];
    const img = primary.thumbnail;

    // Convert to base64 PNG
    const base64 = img.toPNG().toString('base64');
    return base64;
  } catch (err) {
    console.error('Screenshot failed:', err);
    return null;
  }
}

// ─── REGISTER GLOBAL SHORTCUTS ───────────────────────────────────────────────
function registerShortcuts() {
  // Cmd+Shift+Space — toggle overlay visibility
  globalShortcut.register('CommandOrControl+Shift+Space', () => {
    if (!overlayWindow) return;
    isVisible = !isVisible;
    if (isVisible) {
      overlayWindow.showInactive();
      controlWindow?.showInactive();
    } else {
      overlayWindow.hide();
      controlWindow?.hide();
    }
  });

  // Cmd+Shift+S — take screenshot and analyze
  globalShortcut.register('CommandOrControl+Shift+S', async () => {
    const base64 = await captureScreen();
    if (base64 && overlayWindow) {
      overlayWindow.webContents.send('screenshot-captured', base64);
      overlayWindow.showInactive();
      isVisible = true;
    }
  });

  // Cmd+Shift+Q — quit
  globalShortcut.register('CommandOrControl+Shift+Q', () => {
    app.quit();
  });

  // Cmd+Shift+R — reset / clear response
  globalShortcut.register('CommandOrControl+Shift+R', () => {
    overlayWindow?.webContents.send('clear-result');
  });
}

// ─── IPC HANDLERS ────────────────────────────────────────────────────────────
ipcMain.handle('take-screenshot', async () => {
  return await captureScreen();
});

ipcMain.handle('get-settings', async () => {
  const s = await getStore();
  return {
    apiKey: s.get('apiKey', ''),
    model: s.get('model', 'gemini-2.5-pro-preview-06-05'),
    language: s.get('language', 'Python'),
    mode: s.get('mode', 'full'),
    opacity: s.get('opacity', 95),
  };
});

ipcMain.handle('save-settings', async (_, settings) => {
  const s = await getStore();
  Object.entries(settings).forEach(([k, v]) => s.set(k, v));
  // Sync settings to overlay
  overlayWindow?.webContents.send('settings-updated', settings);
  return true;
});

ipcMain.handle('set-opacity', (_, value) => {
  overlayWindow?.setOpacity(value / 100);
});

ipcMain.on('close-overlay', () => {
  overlayWindow?.hide();
  isVisible = false;
});

ipcMain.on('open-overlay', () => {
  overlayWindow?.showInactive();
  isVisible = true;
});

ipcMain.on('quit-app', () => app.quit());

ipcMain.on('resize-overlay', (_, { width, height }) => {
  overlayWindow?.setSize(width, height, true);
});

// ─── APP LIFECYCLE ────────────────────────────────────────────────────────────
app.whenReady().then(async () => {
  // On macOS, request screen recording permission
  if (process.platform === 'darwin') {
    const status = systemPreferences.getMediaAccessStatus('screen');
    if (status !== 'granted') {
      dialog.showMessageBox({
        type: 'info',
        title: 'Screen Permission Needed',
        message: 'Interview Coder needs Screen Recording permission to capture problems.\n\nGo to: System Preferences → Privacy & Security → Screen Recording → enable Interview Coder',
        buttons: ['OK'],
      });
    }
  }

  createOverlayWindow();
  createControlWindow();
  registerShortcuts();
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
