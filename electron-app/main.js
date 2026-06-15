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
  const fs     = require('fs');
  const os     = require('os');
  const path   = require('path');
  const { execFile, execFileSync } = require('child_process');

  const ext      = (mimeType || 'audio/webm').split(';')[0].split('/')[1] || 'webm';
  const tmpAudio = path.join(os.tmpdir(), `aceprep_voice_${Date.now()}.${ext}`);
  const tmpWav   = tmpAudio.replace(`.${ext}`, '_16k.wav');

  try { fs.writeFileSync(tmpAudio, Buffer.from(audioBase64, 'base64')); }
  catch (e) { return { error: 'Could not write audio file: ' + e.message }; }

  // ── Helper: convert webm → 16kHz mono WAV (whisper.cpp requirement) ────────
  // ffmpeg ships with macOS 10.15+ as /usr/bin/ffmpeg
  function convertToWav() {
    try {
      execFileSync('ffmpeg', [
        '-y', '-i', tmpAudio,
        '-ar', '16000', '-ac', '1', '-c:a', 'pcm_s16le', tmpWav
      ], { stdio: 'pipe', timeout: 15000 });
      return true;
    } catch { return false; }
  }

  // ── Strategy 1: whisper-cli (brew install whisper-cpp, ~60MB, fully offline) ─
  function tryWhisperCpp() {
    const bins = ['whisper-cli', 'whisper-cpp', '/opt/homebrew/bin/whisper-cli', '/usr/local/bin/whisper-cli'];
    for (const bin of bins) {
      try {
        execFileSync(bin, ['--version'], { stdio: 'pipe', timeout: 3000 });
        return bin;
      } catch {}
    }
    return null;
  }

  // ── Strategy 2: openai-whisper python CLI (pip install openai-whisper) ──────
  function tryWhisperPy() {
    const pys = ['whisper', `${os.homedir()}/.local/bin/whisper`];
    for (const py of pys) {
      try {
        execFileSync(py, ['--help'], { stdio: 'pipe', timeout: 3000 });
        return py;
      } catch {}
    }
    // Also try via python3 -m whisper
    try {
      execFileSync('python3', ['-c', 'import whisper'], { stdio: 'pipe', timeout: 5000 });
      return '__python3_module__';
    } catch {}
    return null;
  }

  return new Promise((resolve) => {
    const cleanup = () => {
      try { fs.unlinkSync(tmpAudio); } catch {}
      try { fs.unlinkSync(tmpWav); }   catch {}
    };

    // Convert to WAV first (needed by whisper tools)
    const wavReady = convertToWav();

    const whisperCpp = tryWhisperCpp();
    const whisperPy  = !whisperCpp && tryWhisperPy();

    if (!whisperCpp && !whisperPy) {
      cleanup();
      resolve({
        error: 'No local transcription tool found. Install one:\n' +
               '  brew install whisper-cpp   (recommended, ~60MB)\n' +
               '  pip install openai-whisper  (alternative)'
      });
      return;
    }

    const audioIn = wavReady ? tmpWav : tmpAudio;

    if (whisperCpp) {
      // whisper-cli -m <model> -f <file> --output-txt --no-prints
      // Model auto-detected from common locations
      const home = os.homedir();
      const modelDirs = [
        path.join(home, '.cache', 'whisper'),
        path.join(home, 'Library', 'Caches', 'whisper'),
        path.join(home, 'Library', 'Application Support', 'whisper'),
        '/opt/homebrew/share/whisper-cpp',
        '/opt/homebrew/share/whisper-cpp/models',
        '/usr/local/share/whisper-cpp',
        '/usr/local/share/whisper-cpp/models',
      ];
      // Also add brew prefix paths dynamically
      try {
        const prefix = require('child_process').execFileSync('brew', ['--prefix'], { encoding: 'utf8', timeout: 3000 }).trim();
        modelDirs.push(path.join(prefix, 'share', 'whisper-cpp'));
        modelDirs.push(path.join(prefix, 'share', 'whisper-cpp', 'models'));
        // Crawl cellar for any whisper-cpp version
        const cellar = path.join(prefix, 'Cellar', 'whisper-cpp');
        if (fs.existsSync(cellar)) {
          for (const ver of fs.readdirSync(cellar)) {
            modelDirs.push(path.join(cellar, ver, 'share', 'whisper-cpp'));
            modelDirs.push(path.join(cellar, ver, 'share', 'whisper-cpp', 'models'));
          }
        }
      } catch {}

      let modelPath = null;
      const modelNames = ['ggml-base.en.bin', 'ggml-small.en.bin', 'ggml-base.bin', 'ggml-tiny.en.bin', 'ggml-tiny.bin'];
      outer: for (const dir of modelDirs) {
        for (const m of modelNames) {
          const p = path.join(dir, m);
          if (fs.existsSync(p)) { modelPath = p; break outer; }
        }
      }

      if (!modelPath) {
        // Try to auto-download base.en model using whisper-cli's built-in downloader
        try {
          execFileSync(whisperCpp, ['--download-model', 'base.en'], { timeout: 120000, stdio: 'pipe' });
          // After download, search again
          for (const dir of modelDirs) {
            for (const m of modelNames) {
              const p = path.join(dir, m);
              if (fs.existsSync(p)) { modelPath = p; break; }
            }
            if (modelPath) break;
          }
        } catch (e) {
          // Download failed or not supported — also check XDG cache and brew prefix
          const extraDirs = [
            path.join(os.homedir(), 'Library', 'Caches', 'whisper'),
            path.join(os.homedir(), 'Library', 'Application Support', 'whisper'),
            '/opt/homebrew/share/whisper-cpp/models',
            '/usr/local/share/whisper-cpp/models',
            '/opt/homebrew/Cellar/whisper-cpp',
          ];
          // Also crawl brew cellar if we can find it
          try {
            const prefix = require('child_process').execFileSync('brew', ['--prefix'], { encoding: 'utf8', timeout: 3000 }).trim();
            extraDirs.push(path.join(prefix, 'share', 'whisper-cpp'));
            extraDirs.push(path.join(prefix, 'share', 'whisper-cpp', 'models'));
          } catch {}

          for (const dir of extraDirs) {
            if (!fs.existsSync(dir)) continue;
            const walk = (d) => {
              try {
                for (const f of fs.readdirSync(d)) {
                  const full = path.join(d, f);
                  if (f.match(/ggml.*\.bin$/) && fs.statSync(full).isFile()) return full;
                  if (fs.statSync(full).isDirectory()) { const r = walk(full); if (r) return r; }
                }
              } catch {}
              return null;
            };
            modelPath = walk(dir);
            if (modelPath) break;
          }
        }
      }

      if (!modelPath) {
        cleanup();
        resolve({
          error: 'whisper-cpp model not found. Run this once in Terminal:\n  whisper-cli --download-model base.en'
        });
        return;
      }

      const args = ['-m', modelPath, '-f', audioIn, '--output-txt', '-np', '-nt'];
      execFile(whisperCpp, args, { timeout: 60000 }, (err, stdout, stderr) => {
        cleanup();
        if (err) { resolve({ error: 'whisper-cli error: ' + (stderr || err.message) }); return; }
        const text = (stdout || '').replace(/\[\d+:\d+:\d+\.\d+ --> \d+:\d+:\d+\.\d+\]\s*/g, '').trim();
        resolve({ text });
      });

    } else if (whisperPy === '__python3_module__') {
      // python3 -m whisper <file> --model base --output_format txt --output_dir /tmp
      const outDir = os.tmpdir();
      execFile('python3', ['-m', 'whisper', audioIn, '--model', 'base', '--output_format', 'txt', '--output_dir', outDir, '--fp16', 'False'],
        { timeout: 120000 }, (err, stdout, stderr) => {
          const txtFile = path.join(outDir, path.basename(audioIn, path.extname(audioIn)) + '.txt');
          let text = '';
          try { text = fs.readFileSync(txtFile, 'utf8').trim(); fs.unlinkSync(txtFile); } catch {}
          cleanup();
          if (err && !text) { resolve({ error: 'whisper error: ' + (stderr || err.message) }); return; }
          resolve({ text });
        }
      );

    } else {
      // whisper CLI directly
      const outDir = os.tmpdir();
      execFile(whisperPy, [audioIn, '--model', 'base', '--output_format', 'txt', '--output_dir', outDir, '--fp16', 'False'],
        { timeout: 120000 }, (err, stdout, stderr) => {
          const txtFile = path.join(outDir, path.basename(audioIn, path.extname(audioIn)) + '.txt');
          let text = '';
          try { text = fs.readFileSync(txtFile, 'utf8').trim(); fs.unlinkSync(txtFile); } catch {}
          cleanup();
          if (err && !text) { resolve({ error: 'whisper error: ' + (stderr || err.message) }); return; }
          resolve({ text });
        }
      );
    }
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
