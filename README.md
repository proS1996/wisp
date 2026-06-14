<div align="center">

# 🧠 AcePrep AI

**Free, open-source interview assistant powered by Google Gemini**

*The zero-cost alternative to expensive interview tools — for students, developers, and anyone who interviews.*

[![MIT License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
[![Free](https://img.shields.io/badge/cost-free%20forever-brightgreen.svg)]()
[![Gemini](https://img.shields.io/badge/AI-Google%20Gemini-blue.svg)]()
[![macOS](https://img.shields.io/badge/platform-macOS-lightgrey.svg)]()

</div>

---

## What is AcePrep AI?

AcePrep AI is a **transparent desktop overlay** that sits invisibly over your screen during interviews and exams. Take a screenshot of any coding problem → get an instant AI-powered solution, hints, and explanation — all without the interviewer seeing anything.

- ✅ **100% Free** — bring your own Gemini API key (free tier works)
- 🫥 **Invisible** — hidden from Zoom, Google Meet, screen recorders
- ⚡ **Fast** — global shortcuts, no mouse needed
- 🌐 **Open source** — MIT license, fork and customize freely

---

## Quick Start

### Web App (no install)
Open `index.html` in any browser. Add your Gemini API key. Done.

### Desktop App (macOS)

```bash
git clone https://github.com/proS1996/aceprep-ai
cd aceprep-ai/electron-app
npm install
npm start
```

> **First launch:** macOS will ask for Screen Recording permission.
> Go to **System Preferences → Privacy & Security → Screen Recording → enable Electron**
> Then quit and `npm start` again.

**Get a free Gemini API key** → [aistudio.google.com](https://aistudio.google.com) → API Keys → Create

---

## Features

| Feature | Status |
|---------|--------|
| Screenshot → AI solution | ✅ Live |
| Hidden from screen recorders | ✅ Live |
| Multi-screenshot for long problems | ✅ Live |
| Global keyboard shortcuts | ✅ Live |
| Auto-fetches available Gemini models | ✅ Live |
| Python / JS / Java / C++ / Go | ✅ Live |
| Full solution + Hints-only mode | ✅ Live |
| Reset between questions instantly | ✅ Live |
| Streaming responses | 🔜 Coming |
| Voice input | 🔜 Coming |
| Chat follow-up | 🔜 Coming |
| Windows support | 🔜 Coming |

---

## Shortcuts

| Shortcut | Action |
|----------|--------|
| `⌘⇧S` | Capture screen |
| `⌘⇧↵` | Analyze problem |
| `⌘⇧Space` | Toggle overlay |
| `⌘⇧C` | Toggle settings |
| `⌘⇧R` | Reset / next question |
| `⌘⇧↑↓←→` | Move overlay |
| `⌘⇧Q` | Quit |

---

## Roadmap

See [`ROADMAP.docx`](ROADMAP.docx) and [`TRACKER.xlsx`](TRACKER.xlsx) for the full feature pipeline.

**Next up:** Streaming responses · Chat follow-up · Voice input · Windows support · `.dmg` installer

---

## Contributing

PRs welcome. See the tracker for open tasks — pick one and go.

---

## License

MIT — free to use, modify, and distribute.

---

<div align="center">
Built with ❤️ by <a href="https://github.com/proS1996">proS1996</a> · Powered by Google Gemini
</div>
