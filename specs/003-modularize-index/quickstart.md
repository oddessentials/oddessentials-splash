# Quickstart: Modularize index.html

**Branch**: `003-modularize-index` | **Date**: 2026-03-02

## What Changed

This refactoring extracts embedded CSS and JavaScript from `index.html` into separate source files. **Zero visual or behavioral changes** — before and after are pixel-identical.

### Before

```
index.html (767 lines)
├── <style> ... </style>     ← 475 lines of CSS (critical + nav)
├── <body> HTML markup       ← ~190 lines
├── <script> IIFE </script>  ← 45 lines of nav interaction logic
└── <script type="module">   ← Vite entry point
```

### After

```
index.html (~310 lines)
├── <style> ... </style>     ← ~68 lines (critical CSS only + nav safety defaults)
├── <body> HTML markup       ← ~190 lines (trigger button gains `disabled`)
└── <script type="module">   ← Vite entry point (unchanged)

src/styles.css (~412 lines)  ← Extracted nav CSS
src/nav.js (~45 lines)       ← Extracted nav interaction module
src/main.js (+2 lines)       ← Added: import './styles.css' + import './nav.js'
```

## Development

```bash
# Start dev server (unchanged command)
npm run dev

# Build for production (unchanged command)
npm run build

# Preview production build
npm run preview
```

### CSS Development

Edit `src/styles.css` for nav styling changes. Vite HMR applies changes without page reload.

Edit the inline `<style>` in `index.html` for critical-path CSS changes (`:root` vars, loading screen, body base). These require a page reload.

### Nav Interaction Development

Edit `src/nav.js` for nav behavior changes. Since this is a side-effect module bundled into the app chunk, changes trigger a full HMR update (not CSS-only hot swap).

## Key Behaviors to Preserve

1. **Trigger button starts disabled** — The `<button>` has `disabled` attribute in HTML. The nav module (`src/nav.js`) removes it on init. Do NOT remove `disabled` from HTML.

2. **Nav safety defaults in critical CSS** — The inline `<style>` includes `.nav-panel { visibility:hidden; }` and `.nav-trigger { pointer-events:none; }`. These prevent FOUC. Do NOT remove them.

3. **Import order in main.js** — `import './styles.css'` must come before `import './nav.js'`. CSS must be available before nav interaction logic runs.

4. **No exports from nav.js** — It's a side-effect module. All logic runs on import. Do not add exports.

5. **Obfuscator glob** — `obfuscate.mjs` targets files matching `index*.js`. The nav module is named `nav.js` and is bundled into the app chunk by Vite. Do NOT rename it to start with `index`.

## Build Output

```
dist/
├── index.html                    ← Vite-processed HTML
├── assets/
│   ├── index-{hash}.js           ← App chunk (main.js + nav.js, obfuscated)
│   ├── vendor-{hash}.js          ← Three.js vendor chunk
│   └── styles-{hash}.css         ← Extracted nav CSS (NEW)
└── img/
    └── ...                       ← Static assets (unchanged)
```

## CI Pipeline

The release workflow (`release.yml`) now includes:

1. **Chunk structure assertion** — Verifies `index.html` references exactly 2 JS + at least 1 CSS
2. **Obfuscator input assertion** — Verifies obfuscation targets only the app chunk (HTML-derived)
3. **Determinism gate** — Builds twice, compares all HTML-referenced assets (reference-derived whitelist)
4. **Post-deploy header check** — Verifies CSS asset has immutable caching headers

## Troubleshooting

| Symptom | Cause | Fix |
|---------|-------|-----|
| White flash on load | Critical inline CSS missing or `html/body` background not `#000` | Check inline `<style>` in `index.html` |
| Nav trigger clickable before JS loads | `disabled` attribute missing from `<button>` | Add `disabled` to trigger in HTML |
| Nav panel briefly visible on load | Nav safety defaults missing from inline CSS | Add `.nav-panel { visibility:hidden; opacity:0; pointer-events:none; }` to inline `<style>` |
| Build fails: "unexpected obfuscator input" | New JS file matches `index*.js` glob or chunk structure changed | Check `obfuscate.mjs` assertion output; verify `vite.config.mts` `manualChunks` |
| Determinism gate fails | Non-deterministic build output | Check for timestamp injection, random seeds, or non-deterministic transforms |
| CSS not updating in dev | HMR not connected | Check Vite dev server console; ensure `import './styles.css'` is in `main.js` |
