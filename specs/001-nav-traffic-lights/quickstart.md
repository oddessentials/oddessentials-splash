# Quickstart: 001-nav-traffic-lights

## Prerequisites

- Node.js >= 18 (check with `node -v`)
- npm >= 9 (check with `npm -v`)
- Git (on branch `001-nav-traffic-lights`)

## Setup

```bash
git checkout 001-nav-traffic-lights
npm ci
npm run dev
```

Open http://localhost:5173 — you'll see the ASCII cube with the green hamburger trigger button in the bottom-right corner.

## Development Workflow

### Local dev server
```bash
npm run dev          # Vite dev server with HMR
```

### Production build
```bash
npm run build        # Vite build + obfuscation
npm run preview      # Preview production build locally
```

### Key files to modify

| File | What to change | Lines |
|------|---------------|-------|
| `src/styles.css` | All CSS additions (dot buttons, maximized layout, footer, responsive) | ~130 new lines |
| `src/nav.js` | Three-state machine, dot handlers, focus trap, CustomEvent dispatch | Rewrite core logic (~95 total) |
| `index.html` | HTML: dot spans→buttons, footer HTML, version placeholder, spacer aria-hidden | ~10 new lines |
| `src/main.js` | CustomEvent listener + render throttle | ~15 new lines |
| `vite.config.mts` | htmlVersionPlugin for %APP_VERSION% replacement | ~12 new lines |
| `.github/workflows/release.yml` | Rebuild step after semantic-release | ~5 new lines |

### Testing

```bash
# Run Playwright visual regression tests
npx playwright install chromium --with-deps
npx playwright test --config=playwright/playwright.config.ts

# Manual testing checklist:
# 1. Open nav panel → click green dot → panel maximizes
# 2. Click yellow dot → panel restores to normal
# 3. Click red dot → panel closes
# 4. Hover dots → all 3 show ASCII icons (× – +)
# 5. Tab through traffic lights → visible focus ring
# 6. Escape from maximized → closes directly (no intermediate)
# 7. Check footer: slogan centered, version right-aligned
# 8. Resize to 320px width → maximized panel is edge-to-edge
# 9. Resize to 1440px+ → maximized content in 600px column
# 10. Check DevTools Performance → no dropped frames during transitions
```

## Reference Values (from SPEC-version-slogan-footer.md)

### Footer Typography
| Element | Font | Size (Desktop) | Size (Mobile) | Color | Alignment |
|---------|------|----------------|---------------|-------|-----------|
| Slogan | `var(--font-mono)` | 9px | 7.5px | `rgba(0, 255, 0, 0.18)` | center |
| Version link | `var(--font-mono)` | 8px | 7px | `rgba(0, 255, 0, 0.18)` | right |
| Version hover | — | — | — | `rgba(0, 255, 0, 0.45)` | — |

### Footer HTML Structure
```html
<div class="nav-footer">
  <div class="nav-footer-ascii"><!-- existing ASCII art --></div>
  <div class="nav-footer-slogan">Force multipliers for small businesses.</div>
  <div class="nav-footer-version">
    <a href="https://github.com/oddessentials/oddessentials-splash/releases"
       target="_blank" rel="noopener noreferrer"
       aria-label="Version %APP_VERSION% — view release notes">v%APP_VERSION%</a>
  </div>
</div>
```

### Dot Button HTML Structure
```html
<!-- First group: interactive buttons -->
<div class="nav-header-dots">
  <button class="nav-header-dot" aria-label="Close panel"></button>
  <button class="nav-header-dot" aria-label="Restore panel size"></button>
  <button class="nav-header-dot" aria-label="Maximize panel"></button>
</div>

<!-- Second group: unchanged spacer with aria-hidden -->
<div class="nav-header-dots" style="visibility:hidden" aria-hidden="true">
  <span class="nav-header-dot"></span>
  <span class="nav-header-dot"></span>
  <span class="nav-header-dot"></span>
</div>
```

## Architecture Diagram

```text
index.html
  ├── <style> (critical inline CSS — ~65 lines, FOUC guard)
  ├── <nav#navPanel> (HTML structure with traffic light buttons)
  └── <script type="module" src="/src/main.js">
        ├── import './styles.css'     (412+130 = ~542 lines)
        ├── import './nav.js'          (50→~95 lines, side-effect)
        │     └── dispatches 'nav-state-change' CustomEvent
        └── import * as THREE          (WebGL scene)
              └── listens for 'nav-state-change' → throttle render

vite.config.mts
  └── htmlVersionPlugin → replaces %APP_VERSION% at build time

.github/workflows/release.yml
  └── ... → semantic-release → rebuild (reads bumped version) → deploy
```
