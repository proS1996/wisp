<div align="center">

<img src="brand/logo.svg" alt="Wisp" width="200" />

### Unseen. Unbeatable.

**The invisible AI co-pilot that helps you ace coding interviews**

[![Platform](https://img.shields.io/badge/platform-macOS%20%7C%20Web-lightgrey.svg)]()
[![Status](https://img.shields.io/badge/status-live-8b5cf6.svg)]()
[![Pricing](https://img.shields.io/badge/pricing-free%20%2B%20pro%20%249%2Fmo-8b5cf6.svg)]()

</div>

---

## What is Wisp?

Wisp is a **transparent desktop overlay + web app** that sits invisibly over your screen during live coding interviews. Take a screenshot of any coding problem — get an instant FAANG-level solution, explanation, and complexity analysis. Completely undetectable by screen recorders.

- **Invisible** — hidden from Zoom, Google Meet, and all screen recording software
- **Instant** — solutions in seconds with full reasoning, not just code
- **Flexible** — bring your own free Gemini API key, no hidden costs
- **Cross-platform** — macOS desktop overlay + web app for all platforms

---

## Plans

| | Free | Pro |
|---|---|---|
| Analyses per day | 5 | Unlimited |
| Prompt modes | Full + Hints | All 6 modes |
| Solution history | — | Cloud-saved |
| Voice input | — | ✓ |
| Cloud sync | — | ✓ |
| Price | $0 | $9/mo or $79/yr |

→ [aceprep.ai/pricing](https://aceprep.ai/pricing)

---

## Features

| Feature | Status |
|---------|--------|
| Screenshot → AI solution | ✅ Live |
| Hidden from screen recorders (macOS) | ✅ Live |
| Multi-screenshot for long problems | ✅ Live |
| Global keyboard shortcuts | ✅ Live |
| Python / JS / Java / C++ / Go / TypeScript | ✅ Live |
| Full solution + Hints-only mode | ✅ Live |
| OCR Mode (Apple Vision, offline) | ✅ Live |
| Ollama local LLM support | ✅ Live |
| FAANG-grade chain-of-thought prompting | ✅ Live |
| Voice input (Whisper) | ✅ Live |
| Web app (all platforms) | ✅ Live |
| Solution history (Pro) | ✅ Live |
| Streaming responses | 🔜 Coming |
| Chat follow-up | 🔜 Coming |
| Windows desktop app | 🔜 Coming |
| .dmg installer | 🔜 Coming |

---

## Desktop App — Keyboard Shortcuts (macOS)

| Shortcut | Action |
|----------|--------|
| `⌘⇧S` | Capture screen |
| `⌘⇧↵` | Analyze problem |
| `⌘⇧Space` | Toggle overlay |
| `⌘⇧C` | Toggle settings |
| `⌘⇧R` | Reset / next question |
| `⌘⇧V` | Toggle voice input |
| `⌘⇧↑↓←→` | Move overlay |
| `⌘⇧Q` | Quit |

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Web app | Next.js 15, Tailwind CSS, TypeScript |
| Desktop | Electron (macOS) |
| Auth | Clerk |
| Payments | Stripe |
| Database | Supabase (PostgreSQL) |
| AI | Google Gemini API (user-supplied key) |
| Local AI | Ollama, Whisper.cpp, Apple Vision OCR |
| Hosting | Vercel |

---

## Development Setup

See [`LAUNCH.md`](LAUNCH.md) for the full environment setup guide (Supabase, Clerk, Stripe, Vercel).

**Web app:**
```bash
cd web
cp .env.example .env.local   # fill in all values
npm install
npm run dev
```

**Desktop app (macOS):**
```bash
cd electron-app
npm install
npm start
```

> First launch requires Screen Recording permission: System Preferences → Privacy & Security → Screen Recording → enable Electron, then restart.

---

## Roadmap

See [`ROADMAP.docx`](ROADMAP.docx) and [`TRACKER.xlsx`](TRACKER.xlsx) for the full feature pipeline.

---

## License

Proprietary. All rights reserved. See [LICENSE](LICENSE).

---

<div align="center">
Built by <a href="https://github.com/proS1996">proS1996</a> · Powered by Google Gemini
</div>
