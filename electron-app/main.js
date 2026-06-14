const { app, BrowserWindow, globalShortcut, ipcMain, screen, desktopCapturer, systemPreferences, dialog, shell } = require('electron');
const path = require('path');
const { execSync, exec } = require('child_process');
const fs = require('fs');
const os = require('os');

app.disableHardwareAcceleration();

let overlayWindow = null;
let controlWindow = null;
let isVisible = true;
let store = null;

async function getStore() {
  if (!store) {
    const { default: Store } = await import('electron-store');
    store = new Store();
  }
  return store;
}

// ─── MACOS SCREEN PERMISSION ─────────────────────────────────────────────────
function hasScreenPermission() {
  if (process.platform !== 'darwin') return true;
  const status = systemPreferences.getMediaAccessStatus('screen');
  return status === 'granted';
}

function requestScreenPermission() {
  // Calling getSources triggers the macOS permission prompt
  desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: 1, height: 1 } })
    .catch(() => {});

  dialog.showMessageBox({
    type: 'info',
    title: 'Screen Recording Permission Required',
    message: 'AcePrep AI needs Screen Recording permission.',
    detail: 'Go to:\nSystem Preferences → Privacy & Security → Screen Recording\n→ Enable "Electron" or "Interview Coder"\n\nThen QUIT and restart the app.',
    buttons: ['Open System Preferences', 'Cancel'],
    defaultId: 0,
  }).then(({ response }) => {
    if (response === 0) {
      shell.openExternal('x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture');
    }
  });
}

// ─── SCREENSHOT — tries 3 methods ────────────────────────────────────────────
async function captureScreen() {
  // Method 1: screencapture CLI (most reliable on macOS, bypasses Electron sandboxing)
  if (process.platform === 'darwin') {
    try {
      const tmpPath = path.join(os.tmpdir(), `ic_${Date.now()}.png`);
      execSync(`screencapture -x -t png "${tmpPath}"`, { timeout: 5000 });
      if (fs.existsSync(tmpPath)) {
        const data = fs.readFileSync(tmpPath);
        fs.unlinkSync(tmpPath);
        if (data.length > 5000) { // valid image, not blank
          return data.toString('base64');
        }
      }
    } catch (e) {
      console.log('screencapture CLI failed:', e.message);
    }
  }

  // Method 2: desktopCapturer (Electron built-in)
  try {
    const sources = await desktopCapturer.getSources({
      types: ['screen'],
      thumbnailSize: { width: 1920, height: 1080 },
    });

    if (sources.length > 0) {
      const img = sources[0].thumbnail;
      const buf = img.toPNG();
      if (buf.length > 5000) {
        return buf.toString('base64');
      }
    }
  } catch (e) {
    console.log('desktopCapturer failed:', e.message);
  }

  // Method 3: screenshot-desktop npm package
  try {
    const screenshot = require('screenshot-desktop');
    const imgBuffer = await screenshot({ format: 'png' });
    return imgBuffer.toString('base64');
  } catch (e) {
    console.log('screenshot-desktop failed:', e.message);
  }

  return null;
}

// ─── WINDOWS ─────────────────────────────────────────────────────────────────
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
    type: 'panel',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
  });

  if (process.platform === 'darwin') {
    overlayWindow.setContentProtection(true);
  }

  overlayWindow.loadFile('overlay.html');
  overlayWindow.setAlwaysOnTop(true, 'screen-saver', 1);
  overlayWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  overlayWindow.on('closed', () => { overlayWindow = null; });
}

function createControlWindow() {
  const { width } = screen.getPrimaryDisplay().workAreaSize;

  controlWindow = new BrowserWindow({
    width: 360,
    height: 260,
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

  controlWindow.setPosition(width - 380, 20);
  controlWindow.loadFile('control.html');
  controlWindow.setAlwaysOnTop(true, 'screen-saver', 1);
  controlWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  controlWindow.on('closed', () => { controlWindow = null; });
}

// ─── SHORTCUTS ───────────────────────────────────────────────────────────────
function registerShortcuts() {

  // ⌘⇧Space — toggle main overlay (model/lang/mode panel)
  globalShortcut.register('CommandOrControl+Shift+Space', () => {
    if (!overlayWindow) return;
    if (overlayWindow.isVisible()) {
      overlayWindow.hide();
      isVisible = false;
    } else {
      overlayWindow.showInactive();
      isVisible = true;
    }
  });

  // ⌘⇧C — toggle settings/control panel (API key panel) separately
  globalShortcut.register('CommandOrControl+Shift+C', () => {
    if (!controlWindow) return;
    if (controlWindow.isVisible()) {
      controlWindow.hide();
    } else {
      controlWindow.showInactive();
    }
  });

  // ⌘⇧S — screenshot (hides both briefly, then only restores overlay)
  globalShortcut.register('CommandOrControl+Shift+S', async () => {
    const overlayWasVisible = overlayWindow?.isVisible();
    const controlWasVisible = controlWindow?.isVisible();

    overlayWindow?.hide();
    controlWindow?.hide();
    await new Promise(r => setTimeout(r, 300));

    const base64 = await captureScreen();

    if (overlayWasVisible) { overlayWindow?.showInactive(); isVisible = true; }
    if (controlWasVisible) { controlWindow?.showInactive(); }

    if (base64) {
      overlayWindow?.webContents.send('screenshot-captured', base64);
    } else {
      overlayWindow?.webContents.send('screenshot-error');
    }
  });

  globalShortcut.register('CommandOrControl+Shift+Q', () => app.quit());
  globalShortcut.register('CommandOrControl+Shift+R', () => {
    overlayWindow?.webContents.send('clear-result');
  });
  globalShortcut.register('CommandOrControl+Shift+Return', () => {
    overlayWindow?.webContents.send('trigger-analyze');
  });

  // ── ARROW KEY POSITIONING — moves main overlay only ──
  const STEP = 50;
  const moveWindow = (dx, dy) => {
    if (!overlayWindow) return;
    const [x, y] = overlayWindow.getPosition();
    overlayWindow.setPosition(x + dx, y + dy, true);
  };

  globalShortcut.register('CommandOrControl+Shift+Left',  () => moveWindow(-STEP, 0));
  globalShortcut.register('CommandOrControl+Shift+Right', () => moveWindow(STEP, 0));
  globalShortcut.register('CommandOrControl+Shift+Up',    () => moveWindow(0, -STEP));
  globalShortcut.register('CommandOrControl+Shift+Down',  () => moveWindow(0, STEP));
}

// ─── IPC ─────────────────────────────────────────────────────────────────────
ipcMain.handle('take-screenshot', async () => {
  const overlayWasVisible = overlayWindow?.isVisible();
  const controlWasVisible = controlWindow?.isVisible();

  overlayWindow?.hide();
  controlWindow?.hide();
  await new Promise(r => setTimeout(r, 350));

  const base64 = await captureScreen();

  if (overlayWasVisible) { overlayWindow?.showInactive(); isVisible = true; }
  if (controlWasVisible) { controlWindow?.showInactive(); }

  return base64;
});

ipcMain.handle('fetch-models', async (_, apiKey) => {
  // Run in main process — has full network access unlike renderer
  try {
    const { net } = require('electron');
    const request = net.request(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}&pageSize=100`
    );
    return await new Promise((resolve, reject) => {
      let body = '';
      request.on('response', (response) => {
        response.on('data', (chunk) => { body += chunk.toString(); });
        response.on('end', () => {
          try { resolve(JSON.parse(body)); }
          catch { resolve(null); }
        });
      });
      request.on('error', () => resolve(null));
      request.end();
    });
  } catch (e) {
    return null;
  }
});

ipcMain.handle('check-permission', () => {
  if (process.platform !== 'darwin') return 'granted';
  return systemPreferences.getMediaAccessStatus('screen');
});

ipcMain.handle('request-permission', () => {
  requestScreenPermission();
});

ipcMain.handle('get-settings', async () => {
  const s = await getStore();
  return {
    apiKey: s.get('apiKey', ''),
    model: s.get('model', 'gemini-2.0-flash-lite'),
    language: s.get('language', 'Python'),
    mode: s.get('mode', 'full'),
    opacity: s.get('opacity', 95),
    backend: s.get('backend', 'gemini'),
    ollamaVisionModel: s.get('ollamaVisionModel', ''),
    ollamaCoderModel: s.get('ollamaCoderModel', ''),
  };
});

ipcMain.handle('save-settings', async (_, settings) => {
  const s = await getStore();
  Object.entries(settings).forEach(([k, v]) => s.set(k, v));
  overlayWindow?.webContents.send('settings-updated', settings);
  return true;
});

ipcMain.handle('analyze-image', async (_, { apiKey, model, imageParts, prompt }) => {
  try {
    const { net } = require('electron');
    const body = JSON.stringify({
      contents: [{ parts: [...imageParts, { text: prompt }] }],
      generationConfig: { temperature: 0.2, maxOutputTokens: 2048 }
    });

    const request = net.request({
      method: 'POST',
      url: `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
      headers: { 'Content-Type': 'application/json' }
    });

    return await new Promise((resolve) => {
      let responseBody = '';
      request.on('response', (response) => {
        response.on('data', (chunk) => { responseBody += chunk.toString(); });
        response.on('end', () => {
          try { resolve(JSON.parse(responseBody)); }
          catch { resolve({ error: { code: 500, message: 'Failed to parse response' } }); }
        });
      });
      request.on('error', (err) => resolve({ error: { code: 0, message: err.message } }));
      request.write(body);
      request.end();
    });
  } catch (e) {
    return { error: { code: 0, message: e.message } };
  }
});

ipcMain.handle('set-opacity', (_, value) => {
  overlayWindow?.setOpacity(value / 100);
});

ipcMain.on('close-overlay', () => { overlayWindow?.hide(); isVisible = false; });
ipcMain.on('open-overlay', () => { overlayWindow?.showInactive(); isVisible = true; });
ipcMain.on('quit-app', () => app.quit());

// ─── LIFECYCLE ───────────────────────────────────────────────────────────────
app.whenReady().then(async () => {
  createOverlayWindow();
  createControlWindow();
  registerShortcuts();

  // Trigger permission prompt on macOS after a short delay
  if (process.platform === 'darwin') {
    setTimeout(() => {
      const status = systemPreferences.getMediaAccessStatus('screen');
      console.log('Screen recording permission:', status);
      if (status !== 'granted') {
        // Just calling getSources triggers the OS permission dialog
        desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: 1, height: 1 } })
          .then(() => console.log('Permission prompt triggered'))
          .catch(() => {});
      }
    }, 1500);
  }
});

app.on('will-quit', () => globalShortcut.unregisterAll());
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });

// ─── OLLAMA ──────────────────────────────────────────────────────────────────
function ollamaRequest(path, method, body) {
  const http = require('http');
  return new Promise((resolve, reject) => {
    // Use Buffer to correctly handle large base64 payloads (screenshots)
    const data = body ? Buffer.from(JSON.stringify(body), 'utf8') : null;
    const opts = {
      hostname: '127.0.0.1', port: 11434, path, method: method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(data ? { 'Content-Length': data.length } : {})
      }
    };
    const req = http.request(opts, (res) => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => {
        const raw = Buffer.concat(chunks).toString('utf8');
        try { resolve({ ok: res.statusCode < 300, status: res.statusCode, body: JSON.parse(raw) }); }
        catch { resolve({ ok: res.statusCode < 300, status: res.statusCode, body: raw }); }
      });
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

ipcMain.handle('ollama-status', async () => {
  console.log('[main] ollama-status IPC called');
  try {
    const r = await ollamaRequest('/api/tags', 'GET');
    console.log('[main] ollama /api/tags response status:', r.status, 'ok:', r.ok);
    console.log('[main] ollama models raw:', JSON.stringify(r.body?.models?.map(m => ({ name: m.name, cap: m.capabilities }))));
    if (!r.ok) return { running: false, visionModels: [], coderModels: [] };
    const all = (r.body.models || []).map(m => ({
      name: m.name,
      size: m.size,
      capabilities: m.capabilities || []
    }));
    const visionModels = all.filter(m =>
      m.capabilities.includes('vision') ||
      /llava|llama3\.2-vision|bakllava|moondream|minicpm-v/i.test(m.name)
    );
    const coderModels = all.filter(m =>
      !m.capabilities.includes('vision') && (
        /qwen|coder|codellama|deepseek-coder|starcoder|js-interviewer/i.test(m.name) ||
        m.capabilities.includes('completion')
      ) && !/llava|llama3\.2-vision|bakllava|moondream|minicpm-v/i.test(m.name)
    );
    console.log('[main] visionModels:', visionModels.map(m=>m.name), 'coderModels:', coderModels.map(m=>m.name));
    return { running: true, visionModels, coderModels, all };
  } catch (e) {
    console.error('[main] ollama-status error:', e.message);
    return { running: false, visionModels: [], coderModels: [], all: [], error: e.message };
  }
});

ipcMain.handle('ollama-analyze', async (_, { model, imageBase64, prompt }) => {
  try {
    // Text-only mode when imageBase64 is null (qwen direct solve)
    const body = { model, prompt, stream: false, options: { temperature: 0.1, num_predict: 1024, repeat_penalty: 1.3 } };
    if (imageBase64) body.images = [imageBase64];
    const r = await ollamaRequest('/api/generate', 'POST', body);
    if (!r.ok) return { error: r.body?.error || 'Ollama error ' + r.status };
    return { text: r.body.response || '' };
  } catch (e) {
    return { error: e.message };
  }
});

ipcMain.handle('ollama-pipeline', async (event, { visionModel, coderModel, imageBase64, extractPrompt, solvePrompt }) => {
  const fs   = require('fs');
  const os   = require('os');
  const path = require('path');
  const { execSync } = require('child_process');

  try {
    overlayWindow?.webContents.send('ollama-pipeline-step', { step: 1, label: 'Reading screenshot with ' + visionModel.split(':')[0] + '...' });

    // Strip data URI prefix if present
    const cleanBase64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;

    // Resize screenshot to max 1024px wide using macOS sips — moondream times out on large retina images
    let finalBase64 = cleanBase64;
    try {
      const tmpIn  = path.join(os.tmpdir(), 'aceprep_in_'  + Date.now() + '.png');
      const tmpOut = path.join(os.tmpdir(), 'aceprep_out_' + Date.now() + '.png');
      fs.writeFileSync(tmpIn, Buffer.from(cleanBase64, 'base64'));
      execSync('sips -Z 1024 "' + tmpIn + '" --out "' + tmpOut + '"', { timeout: 10000 });
      finalBase64 = fs.readFileSync(tmpOut).toString('base64');
      fs.unlinkSync(tmpIn);
      fs.unlinkSync(tmpOut);
      console.log('[pipeline] resized:', cleanBase64.length, '->', finalBase64.length, 'chars');
    } catch(resizeErr) {
      console.warn('[pipeline] resize failed, using original:', resizeErr.message);
    }

    // Try multiple prompts — moondream/llava respond differently
    const prompts = [
      extractPrompt,
      'Describe all text and code visible in this image.',
      'What is written in this image?',
      'Read all the text in this image word by word.'
    ];

    let extractedText = '';
    for (const prompt of prompts) {
      const extractRes = await ollamaRequest('/api/generate', 'POST', {
        model: visionModel, prompt, images: [finalBase64], stream: false,
        options: { temperature: 0.1, num_predict: 2048 }
      });
      console.log('[pipeline] vision ok:', extractRes.ok, 'prompt:', prompt.substring(0,40), 'length:', extractRes.body?.response?.length);
      extractedText = (extractRes.body?.response || '').trim();
      if (extractedText.length > 20) break;
    }

    overlayWindow?.webContents.send('ollama-pipeline-step', { step: 2, label: 'Solving with ' + coderModel.split(':')[0] + '...' });

    let fullPrompt;
    if (extractedText.length > 20) {
      console.log('[pipeline] extracted:', extractedText.substring(0, 200));
      fullPrompt = solvePrompt + '\n\n---\nProblem from screenshot:\n' + extractedText;
    } else {
      // Vision model returned nothing — send image directly to coder model if it supports vision
      // Otherwise ask user to type the question
      console.log('[pipeline] vision empty — sending image directly to coder model');
      const directRes = await ollamaRequest('/api/generate', 'POST', {
        model: coderModel, prompt: solvePrompt, images: [finalBase64], stream: false,
        options: { temperature: 0.2, num_predict: 2048 }
      });
      if (directRes.ok && directRes.body?.response?.trim()) {
        return { text: directRes.body.response, extracted: '' };
      }
      return { error: 'Could not read screenshot. Please type your question in the Custom Prompt box and hit Analyze without a screenshot, or switch to Gemini backend.' };
    }

    const solveRes = await ollamaRequest('/api/generate', 'POST', {
      model: coderModel, prompt: fullPrompt, stream: false,
      options: { temperature: 0.2, num_predict: 2048 }
    });
    if (!solveRes.ok) return { error: solveRes.body?.error || 'Coder model error' };
    return { text: solveRes.body.response || '', extracted: extractedText };
  } catch (e) {
    return { error: e.message };
  }
});

ipcMain.handle('ollama-create-modelfile', async (_, { baseModel }) => {
  const fs = require('fs');
  const os = require('os');
  const path = require('path');
  const { execSync } = require('child_process');
  const modelfilePath = path.join(os.tmpdir(), 'Modelfile-js-interviewer');
  const modelfileContent = [
    'FROM ' + baseModel,
    '',
    'SYSTEM """',
    'You are a strict JavaScript interview assistant. Rules you never break:',
    '1. Output each answer ONCE only. Never repeat yourself.',
    '2. Use ONLY JavaScript. Never Python, never BeautifulSoup, never PHP.',
    '3. Format every answer exactly:',
    '   APPROACH: 2-3 bullet points max',
    '   CODE: clean working ES6+ JavaScript only',
    '   COMPLEXITY: one line — Time O(?), Space O(?)',
    '4. Code must be concise — no more than 20 lines unless necessary.',
    '5. No long explanations. No duplicate sections. No filler text.',
    '6. Arrow functions, const/let, async/await, destructuring where appropriate.',
    '"""',
    '',
    'PARAMETER temperature 0.1',
    'PARAMETER num_predict 1024',
    'PARAMETER top_p 0.85',
    'PARAMETER repeat_penalty 1.3',
  ].join('\n');
  fs.writeFileSync(modelfilePath, modelfileContent);
  try {
    execSync('ollama create js-interviewer -f "' + modelfilePath + '"', { timeout: 60000 });
    try { fs.unlinkSync(modelfilePath); } catch {}
    return { success: true };
  } catch (e) {
    return { error: e.stderr ? e.stderr.toString() : e.message };
  }
});


ipcMain.handle('ollama-pull', async (event, model) => {
  const http = require('http');
  return new Promise((resolve) => {
    const body = JSON.stringify({ name: model, stream: true });
    const opts = {
      hostname: '127.0.0.1', port: 11434, path: '/api/pull', method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
    };
    const req = http.request(opts, (res) => {
      res.on('data', (chunk) => {
        try {
          chunk.toString().split('\n').filter(Boolean).forEach(line => {
            const d = JSON.parse(line);
            overlayWindow?.webContents.send('ollama-pull-progress', d);
          });
        } catch {}
      });
      res.on('end', () => resolve({ done: true }));
    });
    req.on('error', (e) => resolve({ error: e.message }));
    req.write(body);
    req.end();
  });
});
