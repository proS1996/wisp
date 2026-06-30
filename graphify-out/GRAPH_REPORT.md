# Graph Report - interview-coder-demo  (2026-06-30)

## Corpus Check
- 32 files · ~20,791 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 178 nodes · 189 edges · 22 communities (16 shown, 6 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Community 0|Community 0]]
- [[_COMMUNITY_Community 1|Community 1]]
- [[_COMMUNITY_Community 2|Community 2]]
- [[_COMMUNITY_Community 3|Community 3]]
- [[_COMMUNITY_Community 4|Community 4]]
- [[_COMMUNITY_Community 5|Community 5]]
- [[_COMMUNITY_Community 6|Community 6]]
- [[_COMMUNITY_Community 7|Community 7]]
- [[_COMMUNITY_Community 8|Community 8]]
- [[_COMMUNITY_Community 9|Community 9]]
- [[_COMMUNITY_Community 10|Community 10]]
- [[_COMMUNITY_Community 11|Community 11]]
- [[_COMMUNITY_Community 12|Community 12]]
- [[_COMMUNITY_Community 13|Community 13]]
- [[_COMMUNITY_Community 14|Community 14]]
- [[_COMMUNITY_Community 15|Community 15]]
- [[_COMMUNITY_Community 18|Community 18]]
- [[_COMMUNITY_Community 19|Community 19]]

## God Nodes (most connected - your core abstractions)
1. `compilerOptions` - 16 edges
2. `getOrCreateUser()` - 11 edges
3. `AcePrep AI — Launch Checklist` - 9 edges
4. `AcePrep AI` - 9 edges
5. `POST()` - 6 edges
6. `getTodayUsage()` - 5 edges
7. `scripts` - 5 edges
8. `stripe` - 4 edges
9. `scripts` - 3 edges
10. `GET()` - 3 edges

## Surprising Connections (you probably didn't know these)
- `POST()` --calls--> `getOrCreateUser()`  [EXTRACTED]
  web/app/api/stripe/checkout/route.ts → web/lib/supabase.ts
- `POST()` --calls--> `getOrCreateUser()`  [EXTRACTED]
  web/app/api/stripe/portal/route.ts → web/lib/supabase.ts
- `POST()` --calls--> `getOrCreateUser()`  [EXTRACTED]
  web/app/api/analyze/route.ts → web/lib/supabase.ts
- `POST()` --calls--> `getTodayUsage()`  [EXTRACTED]
  web/app/api/analyze/route.ts → web/lib/supabase.ts
- `POST()` --calls--> `incrementUsage()`  [EXTRACTED]
  web/app/api/analyze/route.ts → web/lib/supabase.ts

## Import Cycles
- 1-file cycle: `web/lib/stripe.ts -> web/lib/stripe.ts`

## Communities (22 total, 6 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.15
Nodes (19): buildSystemPrompt(), POST(), GET(), POST(), POST(), POST(), GET(), PLANS (+11 more)

### Community 1 - "Community 1"
Cohesion: 0.10
Nodes (18): AcePrep AI — Launch Checklist, Growth channels (quick wins), Pricing, Stack, Step 1: Supabase (10 min), Step 2: Clerk (5 min), Step 3: Stripe (15 min), Step 4: Vercel (5 min) (+10 more)

### Community 2 - "Community 2"
Cohesion: 0.10
Nodes (19): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+11 more)

### Community 3 - "Community 3"
Cohesion: 0.12
Nodes (16): devDependencies, autoprefixer, postcss, tailwindcss, @types/node, @types/react, @types/react-dom, typescript (+8 more)

### Community 4 - "Community 4"
Cohesion: 0.13
Nodes (14): author, dependencies, electron-store, screenshot-desktop, description, devDependencies, electron, license (+6 more)

### Community 5 - "Community 5"
Cohesion: 0.14
Nodes (5): { app, BrowserWindow, globalShortcut, ipcMain, screen, desktopCapturer, systemPreferences, dialog, shell }, { execSync, exec }, fs, os, path

### Community 6 - "Community 6"
Cohesion: 0.20
Nodes (5): HistoryItem, LANGUAGES, MODELS, MODES, UsageData

### Community 7 - "Community 7"
Cohesion: 0.25
Nodes (4): ocr_with_osascript(), ocr_with_swift(), Swift Vision — requires swift CLI (Xcode CLT).     Note: first run may be slow d, Uses osascript with JXA (JavaScript for Automation) + ObjC bridge.     Works on

### Community 8 - "Community 8"
Cohesion: 0.29
Nodes (7): dependencies, @clerk/nextjs, next, react, react-dom, @stripe/stripe-js, @supabase/supabase-js

### Community 9 - "Community 9"
Cohesion: 0.33
Nodes (5): [0.1.0] - 2026-06-14, [0.2.0] - 2026-06-14, Added, Added, Changelog

### Community 10 - "Community 10"
Cohesion: 0.33
Nodes (4): FAQ, FREE_FEATURES, FREE_NOT, PRO_FEATURES

### Community 11 - "Community 11"
Cohesion: 0.33
Nodes (5): buildCommand, devCommand, framework, installCommand, regions

## Knowledge Gaps
- **95 isolated node(s):** `{ app, BrowserWindow, globalShortcut, ipcMain, screen, desktopCapturer, systemPreferences, dialog, shell }`, `path`, `{ execSync, exec }`, `fs`, `os` (+90 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `dependencies` connect `Community 8` to `Community 0`, `Community 3`?**
  _High betweenness centrality (0.049) - this node is a cross-community bridge._
- **Why does `stripe` connect `Community 0` to `Community 8`?**
  _High betweenness centrality (0.042) - this node is a cross-community bridge._
- **What connects `{ app, BrowserWindow, globalShortcut, ipcMain, screen, desktopCapturer, systemPreferences, dialog, shell }`, `path`, `{ execSync, exec }` to the rest of the system?**
  _97 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.1 - nodes in this community are weakly interconnected._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.1 - nodes in this community are weakly interconnected._
- **Should `Community 3` be split into smaller, more focused modules?**
  _Cohesion score 0.11764705882352941 - nodes in this community are weakly interconnected._
- **Should `Community 4` be split into smaller, more focused modules?**
  _Cohesion score 0.13333333333333333 - nodes in this community are weakly interconnected._