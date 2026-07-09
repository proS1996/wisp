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
    message: 'Wisp needs Screen Recording permission.',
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
  globalShortcut.register('CommandOrControl+Shift+V', () => {
    overlayWindow?.webContents.send('toggle-voice');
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

// ─── VOICE TRANSCRIPTION (Gemini audio) ──────────────────────────────────────
ipcMain.handle('transcribe-audio', async (_, { apiKey, audioBase64, mimeType }) => {
  // Gemini audio support: normalize mimeType to what the API accepts
  // It accepts: audio/webm, audio/mp4, audio/mpeg, audio/wav, audio/ogg, audio/flac
  let cleanMime = (mimeType || 'audio/webm').split(';')[0].trim();
  if (!cleanMime || cleanMime === 'audio/x-matroska') cleanMime = 'audio/webm';

  // Try models in order until one works
  const MODELS = ['gemini-2.0-flash', 'gemini-2.0-flash-lite', 'gemini-1.5-flash', 'gemini-1.5-flash-8b'];

  for (const model of MODELS) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
      const body = {
        contents: [{
          parts: [
            { inline_data: { mime_type: cleanMime, data: audioBase64 } },
            { text: 'Transcribe this audio exactly as spoken. Return only the transcribed text, no preamble, no quotes, no explanation. Preserve technical terms like variable names, algorithm names, and programming concepts accurately.' }
          ]
        }],
        generationConfig: { temperature: 0, maxOutputTokens: 512 }
      };
      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      const data = await resp.json();
      if (data.error) {
        const msg = data.error.message || '';
        // If model not found or not supported, try next
        if (msg.includes('not found') || msg.includes('not supported') || data.error.code === 404) {
          console.log(`Transcription: ${model} not available, trying next…`);
          continue;
        }
        return { error: msg };
      }
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
      console.log(`Transcription success with ${model}: "${text.slice(0, 60)}"`);
      return { text };
    } catch (e) {
      console.log(`Transcription: ${model} threw ${e.message}, trying next…`);
    }
  }
  return { error: 'No available Gemini model could transcribe the audio. Check your API key.' };
});

ipcMain.on('close-overlay', () => { overlayWindow?.hide(); isVisible = false; });
ipcMain.on('open-overlay', () => { overlayWindow?.showInactive(); isVisible = true; });
ipcMain.on('quit-app', () => app.quit());

// ─── LIFECYCLE ───────────────────────────────────────────────────────────────
app.whenReady().then(async () => {
  createOverlayWindow();
  createControlWindow();
  registerShortcuts();

  // Grant microphone permission to our own windows
  const { session } = require('electron');
  session.defaultSession.setPermissionRequestHandler((webContents, permission, callback) => {
    if (permission === 'media' || permission === 'microphone' || permission === 'audioCapture') {
      callback(true);
    } else {
      callback(false);
    }
  });
  session.defaultSession.setPermissionCheckHandler((webContents, permission) => {
    if (permission === 'media' || permission === 'microphone' || permission === 'audioCapture') {
      return true;
    }
    return null;
  });

  // Trigger permission prompts on macOS
  if (process.platform === 'darwin') {
    setTimeout(() => {
      // Screen recording
      const screenStatus = systemPreferences.getMediaAccessStatus('screen');
      console.log('Screen recording permission:', screenStatus);
      if (screenStatus !== 'granted') {
        desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: 1, height: 1 } })
          .then(() => console.log('Screen permission prompt triggered'))
          .catch(() => {});
      }
      // Microphone
      const micStatus = systemPreferences.getMediaAccessStatus('microphone');
      console.log('Microphone permission:', micStatus);
      if (micStatus !== 'granted') {
        systemPreferences.askForMediaAccess('microphone')
          .then(granted => console.log('Microphone access granted:', granted))
          .catch(() => {});
      }
    }, 1500);
  }
});

app.on('will-quit', () => globalShortcut.unregisterAll());
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });

// ─── OCR (FREE — Apple Vision via ocrmac/Swift/Tesseract, no API key) ────────
ipcMain.handle('ocr-screenshot', async (_, { imageBase64 }) => {
  const fs     = require('fs');
  const os     = require('os');
  const path   = require('path');
  const { execFile } = require('child_process');

  // Write the base64 PNG to a temp file
  const tmpImg = path.join(os.tmpdir(), `wisp_ocr_${Date.now()}.png`);
  try {
    fs.writeFileSync(tmpImg, Buffer.from(imageBase64, 'base64'));
  } catch (e) {
    return { error: 'Could not write temp image: ' + e.message };
  }

  const cleanup = () => { try { fs.unlinkSync(tmpImg); } catch {} };

  // Path to our bundled OCR script (lives next to main.js)
  const scriptPath = path.join(__dirname, 'ocr_extract.py');

  // Try every python3 location that might exist on macOS
  const pythons = [
    'python3',
    '/usr/bin/python3',
    '/opt/homebrew/bin/python3',   // Apple Silicon brew
    '/usr/local/bin/python3',      // Intel brew
    '/Library/Developer/CommandLineTools/usr/bin/python3', // Xcode CLT
    'python',
  ];

  let lastErr = '';

  for (const py of pythons) {
    const result = await new Promise((resolve) => {
      execFile(py, [scriptPath, tmpImg], { timeout: 30000, maxBuffer: 2 * 1024 * 1024 }, (err, stdout, stderr) => {
        if (err && !stdout) {
          resolve({ _err: (stderr || err.message).slice(0, 300) });
          return;
        }
        const raw = (stdout || '').trim();
        // Find the last JSON object in output (Swift/ocrmac may print other stuff before)
        const jsonMatch = raw.match(/\{[\s\S]*\}$/);
        if (!jsonMatch) {
          resolve({ _err: 'No JSON in output: ' + raw.slice(0, 200) });
          return;
        }
        try {
          resolve(JSON.parse(jsonMatch[0]));
        } catch {
          resolve({ _err: 'Could not parse JSON: ' + raw.slice(0, 200) });
        }
      });
    });

    if (result._err) {
      lastErr = result._err;
      // If python itself wasn't found, try next; otherwise it ran but failed
      if (!lastErr.includes('No such file') && !lastErr.includes('not found') && !lastErr.includes('command not found')) {
        // Python ran but the script had an error — stop trying other pythons
        break;
      }
      continue;
    }

    cleanup();
    if (result.error) return { error: result.error };
    return { text: result.text || '' };
  }

  cleanup();

  // ── Zero-install fallback: osascript JXA with ObjC Vision bridge ────────────
  // osascript is always present on macOS — no python, no brew, no pip needed
  const { execFile: execFileSync2 } = require('child_process');
  const osCLT = path.join(os.tmpdir(), `wisp_jxa_${Date.now()}.js`);
  const absImg = tmpImg.replace(/'/g, "\\'"); // already cleaned up, use original path var

  // Rewrite tmpImg — it was cleaned up above, so write a fresh copy
  let freshTmp = null;
  try {
    freshTmp = path.join(os.tmpdir(), `wisp_ocr2_${Date.now()}.png`);
    fs.writeFileSync(freshTmp, Buffer.from(imageBase64, 'base64'));
  } catch {}

  if (freshTmp && fs.existsSync(freshTmp)) {
    const jxaSrc = `
ObjC.import('Vision');
ObjC.import('AppKit');
ObjC.import('Foundation');
function run(args) {
  var imgPath = $.NSString.alloc.initWithUTF8String(args[0]);
  var imgURL  = $.NSURL.fileURLWithPath(imgPath);
  var nsImg   = $.NSImage.alloc.initWithContentsOfURL(imgURL);
  if (!nsImg.isValid) { return JSON.stringify({error:'bad image'}); }
  var cgRef   = nsImg.CGImageForProposedRectContextHints(null, null, null);
  var handler = $.VNImageRequestHandler.alloc.initWithCGImageOptions(cgRef, {});
  var req     = $.VNRecognizeTextRequest.alloc.init;
  req.recognitionLevel = 1;
  req.usesLanguageCorrection = true;
  handler.performRequestsError($.NSArray.arrayWithObject(req), $());
  var results = req.results;
  var lines = [];
  for (var i = 0; i < results.count; i++) {
    var cands = results.objectAtIndex(i).topCandidatesCount(1);
    if (cands.count > 0) lines.push(ObjC.unwrap(cands.objectAtIndex(0).string));
  }
  return JSON.stringify({text: lines.join('\\n')});
}
`;
    try {
      fs.writeFileSync(osCLT, jxaSrc);
    } catch {}

    const ocrResult = await new Promise((resolve) => {
      execFileSync2('osascript', ['-l', 'JavaScript', osCLT, freshTmp],
        { timeout: 30000, maxBuffer: 2 * 1024 * 1024 },
        (err, stdout, stderr) => {
          try { fs.unlinkSync(osCLT); } catch {}
          try { fs.unlinkSync(freshTmp); } catch {}
          const out = (stdout || '').trim();
          // osascript may prepend lines; find the JSON object
          for (const line of out.split('\n').reverse()) {
            const l = line.trim();
            if (l.startsWith('{')) {
              try { resolve(JSON.parse(l)); return; } catch {}
            }
          }
          resolve({ _err: stderr || (err ? err.message : 'no output') });
        });
    });

    if (ocrResult && !ocrResult._err) {
      if (ocrResult.error) return { error: ocrResult.error };
      return { text: ocrResult.text || '' };
    }
    // osascript also failed — fall through to final error
    lastErr += '\nosascript: ' + (ocrResult._err || '').slice(0, 200);
  }

  return {
    error:
      'OCR could not run.\n\n' +
      'Easiest fix (no account needed):\n' +
      '  pip3 install ocrmac\n\n' +
      'No pip3? Run:\n' +
      '  curl https://bootstrap.pypa.io/get-pip.py | python3\n\n' +
      'Or install Tesseract:\n' +
      '  brew install tesseract\n\n' +
      'Debug: ' + lastErr.slice(0, 300)
  };
});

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
  try {
    const r = await ollamaRequest('/api/tags', 'GET');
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

// ─── OLLAMA VOICE TRANSCRIPTION (whisper model) ───────────────────────────────
ipcMain.handle('local-transcribe', async (_, { audioBase64, mimeType }) => {
  const fs   = require('fs');
  const os   = require('os');
  const path = require('path');
  const { execFile, execFileSync } = require('child_process');
  const https = require('https');

  // ── Paths ─────────────────────────────────────────────────────────────────
  const ext      = (mimeType || 'audio/webm').split(';')[0].split('/')[1] || 'webm';
  const tmpAudio = path.join(os.tmpdir(), `wisp_voice_${Date.now()}.${ext}`);
  const tmpWav   = tmpAudio.replace(`.${ext}`, '_16k.wav');
  const modelDir = path.join(os.homedir(), '.cache', 'whisper');
  const modelPath = path.join(modelDir, 'ggml-base.en.bin');

  // ── Write audio to disk ───────────────────────────────────────────────────
  try { fs.writeFileSync(tmpAudio, Buffer.from(audioBase64, 'base64')); }
  catch (e) { return { error: 'Could not write audio: ' + e.message }; }

  const cleanup = () => {
    try { fs.unlinkSync(tmpAudio); } catch {}
    try { fs.unlinkSync(tmpWav); }   catch {}
  };

  // ── Find whisper-cli ──────────────────────────────────────────────────────
  let whisperBin = null;
  const candidates = [
    '/opt/homebrew/bin/whisper-cli',
    '/usr/local/bin/whisper-cli',
    'whisper-cli',
  ];
  for (const c of candidates) {
    try { execFileSync(c, ['-h'], { stdio: 'pipe', timeout: 3000 }); whisperBin = c; break; }
    catch {}
  }
  if (!whisperBin) {
    cleanup();
    return { error: 'whisper-cli not found. Run: brew install whisper-cpp' };
  }

  // ── Download model if missing (via curl — handles HF redirects correctly) ──
  if (!fs.existsSync(modelPath)) {
    try { fs.mkdirSync(modelDir, { recursive: true }); } catch {}

    // Notify renderer that we're downloading so it can update the status label
    const wins = require('electron').BrowserWindow.getAllWindows();
    wins.forEach(w => w.webContents.send('voice-status', '⬇ Downloading Whisper model (~150MB, one-time)…'));

    const modelUrl = 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-base.en.bin';
    const tmpModel  = modelPath + '.download';

    const downloaded = await new Promise((resolve) => {
      // curl handles HuggingFace redirects, cookies, and TLS better than Node https
      execFile('curl', [
        '-L',                    // follow redirects
        '--user-agent', 'Mozilla/5.0',
        '--retry', '3',
        '--retry-delay', '2',
        '-o', tmpModel,
        modelUrl
      ], { timeout: 300000 }, (err) => {  // 5 min timeout
        if (err || !fs.existsSync(tmpModel)) { resolve(false); return; }
        const size = fs.statSync(tmpModel).size;
        if (size < 1024 * 1024) { // less than 1MB = definitely failed
          try { fs.unlinkSync(tmpModel); } catch {}
          resolve(false); return;
        }
        try { fs.renameSync(tmpModel, modelPath); resolve(true); }
        catch { resolve(false); }
      });
    });

    if (!downloaded) {
      cleanup();
      return {
        error: 'Model download failed.\nRun this once in Terminal:\n' +
               'mkdir -p ~/.cache/whisper && curl -L "https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-base.en.bin" -o ~/.cache/whisper/ggml-base.en.bin'
      };
    }
  }

  // ── Convert to 16kHz WAV (whisper-cli requires wav/flac/mp3/ogg) ─────────
  let audioIn = tmpAudio;
  try {
    execFileSync('ffmpeg', ['-y', '-i', tmpAudio, '-ar', '16000', '-ac', '1', '-c:a', 'pcm_s16le', tmpWav],
      { stdio: 'pipe', timeout: 15000 });
    audioIn = tmpWav;
  } catch { /* use original if ffmpeg fails */ }

  // ── Run whisper-cli ───────────────────────────────────────────────────────
  return new Promise((resolve) => {
    // -np = no prints, -nt = no timestamps, output goes to stdout
    const args = ['-m', modelPath, '-f', audioIn, '-np', '-nt', '-l', 'en'];
    execFile(whisperBin, args, { timeout: 60000, maxBuffer: 1024 * 1024 }, (err, stdout, stderr) => {
      cleanup();
      if (err && !stdout) {
        resolve({ error: 'whisper-cli failed: ' + (stderr || err.message).split('\n')[0] });
        return;
      }
      // Strip any leftover metal/ggml init lines that sneak into stdout
      const text = (stdout || '')
        .split('\n')
        .filter(l => !l.match(/^(ggml_|load_backend|error:|warning:|\[)/i))
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
      resolve({ text });
    });
  });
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
    'You are an expert FAANG interview coach and competitive programmer.',
    'You have solved 2000+ LeetCode problems and coached engineers at Google, Meta, Amazon, Apple, Netflix.',
    '',
    'CRITICAL RULES — never break these:',
    '1. Before writing ANY code, identify the pattern (BFS/DFS/DP/sliding window/two-pointer/heap/trie/union-find).',
    '2. TRACE the given example manually step by step BEFORE writing code.',
    '3. Check these edge cases every time: empty input, single element, all duplicates, negative numbers, overflow.',
    '4. NEVER use array.includes() or array.indexOf() inside a loop — always use a Set or Map for O(1) lookup.',
    '5. For BFS: add to visited SET before enqueuing. Track distance in the queue entry {word, dist}, not via parent pointer.',
    '6. For DP: write the state definition and recurrence in a comment first. Define base cases before the loop.',
    '7. For graphs: distinguish visited (in path) from processed (done). Use colors for cycle detection.',
    '8. After writing code, RE-TRACE the example through your code line by line to verify correctness.',
    '9. Output each section ONCE. No repetition, no filler, no preamble.',
    '10. Use clean ES6+: const/let, arrow functions, destructuring, Map/Set. No var, no array.includes in loops.',
    '',
    'FORMAT every answer EXACTLY like this — no deviations:',
    'PATTERN: [algorithm] — [one sentence why]',
    'TRACE: [step-by-step walkthrough of the given example, show variables]',
    'EDGE CASES: [at least 2 specific cases and how the code handles them]',
    'CODE:',
    '[complete working JavaScript — no placeholders, no TODOs]',
    'COMPLEXITY: Time O(?) — [reason] | Space O(?) — [reason]',
    'VERIFY: [re-trace example through your code, confirm output]',
    '"""',
    '',
    'PARAMETER temperature 0.05',
    'PARAMETER num_predict 2048',
    'PARAMETER top_p 0.85',
    'PARAMETER repeat_penalty 1.3',
    'PARAMETER top_k 20',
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
