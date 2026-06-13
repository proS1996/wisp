# Interview Coder

An AI-powered coding interview assistant that analyzes problems from screenshots or text and generates solutions using Google Gemini.

## Features

- 📸 Screenshot upload (drag & drop, paste with ⌘V)
- ✍️ Manual text input
- 🤖 Powered by Gemini (Flash 1.5, Pro 1.5, Flash 2.0, Pro 2.5)
- 🌐 Multiple language support: Python, JavaScript, Java, C++, Go, TypeScript
- 💡 Two modes: Full solution or Hints only
- ⚡ Keyboard shortcut: ⌘↵ to analyze

## Getting Started (Web)

1. Get a Gemini API key from [aistudio.google.com](https://aistudio.google.com)
2. Open `index.html` in your browser
3. Paste your API key in the top bar
4. Upload a screenshot or paste a problem — hit **Analyze**

## Electron Desktop App (macOS)

The `electron-app/` folder is the full desktop version with:

- 🫥 **Invisible overlay** — hidden from Zoom, Meet, screen recorders (`setContentProtection`)
- 📸 **Global screenshot** — `⌘⇧S` captures your screen without leaving the interview
- 🎯 **Always-on-top panel** — floats over your IDE or browser
- ⌨️ **Global shortcuts** — control everything without clicking
- 💾 **Persistent settings** — API key and preferences saved locally

### Run the desktop app

```bash
cd electron-app
npm install
npm start
```

### Global Shortcuts

| Shortcut | Action |
|----------|--------|
| `⌘⇧S` | Capture screen & send to AI |
| `⌘⇧Space` | Toggle overlay visibility |
| `⌘⇧R` | Reset / clear result |
| `⌘⇧Q` | Quit app |

> **macOS permission:** On first launch, grant Screen Recording in System Preferences → Privacy & Security → Screen Recording.

## Roadmap

- [x] Web app demo
- [x] Multi-model selector (Flash / Pro)
- [x] Electron desktop app with invisible overlay
- [ ] Streaming responses
- [ ] Chat follow-up mode
- [ ] Solution history
- [ ] Auto-detect language from screenshot

## Tech Stack

- Web: Vanilla HTML/CSS/JS
- Desktop: Electron + desktopCapturer + setContentProtection
- AI: Google Gemini API (vision-capable)

## License

MIT
