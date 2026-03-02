# Implementation Plan: Modularize index.html — Extract CSS and Nav JS

**Branch**: `003-modularize-index` | **Date**: 2026-03-02 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/003-modularize-index/spec.md`

## Summary

Extract ~412 lines of nav CSS and ~45 lines of nav IIFE from `index.html` (767 lines) into `src/styles.css` and `src/nav.js`, imported from `src/main.js` as side-effect modules. Vite extracts the CSS to a hashed `/assets/*.css` file with a render-blocking `<link>` in `<head>`. The nav module executes as part of the deferred module graph. Critical-path CSS (~68 lines) stays inline for FOUC prevention. The trigger button starts `disabled` in HTML and is enabled by the nav module on init. CI gates validate chunk structure, obfuscator targeting, build determinism, caching headers, and visual regression.

## Technical Context

**Language/Version**: JavaScript ES Modules, Node.js ≥18
**Primary Dependencies**: Three.js (sole runtime dep), Vite 7, Terser 5, javascript-obfuscator 4.1.x (dev)
**Storage**: N/A (static site, no data persistence)
**Testing**: Playwright (new, for visual regression), scripted dev HMR check, CI shell assertions
**Target Platform**: Web — desktop + mobile browsers, deployed to Cloudflare Pages
**Project Type**: Static single-page WebGL application
**Performance Goals**: 60 FPS sustained desktop, 30 FPS floor mobile, no FOUC
**Constraints**: vendor ≤550KB, app ≤25KB, HTML ≤30KB, zero new runtime deps, no `backdrop-filter`, system fonts only
**Scale/Scope**: Single HTML file + 1 JS entry + 1 vendor chunk → adding 2 source files (`styles.css`, `nav.js`)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Section | Principle | Status | Notes |
|---------|-----------|--------|-------|
| **I** | Deterministic pipeline | PASS | FR-015 reference-derived whitelist determinism gate; FR-014 obfuscator assertion from HTML parse |
| **III** | Animation & performance | PASS | No animation changes; `backdrop-filter` banned (FR-005); all existing transitions preserved exactly |
| **V** | Resource lifecycle | PASS | No GPU resource changes; nav module uses DOM events only; AbortController pattern unaffected |
| **VI** | Bundle & asset budgets | PASS | CSS was inline → extracted. Net budget neutral. Immutable caching for `/assets/*` verified by SC-008 |
| **VIII** | Code organization | PASS | Proactive extraction as `index.html` approaches 800-line file limit (currently 767). CSS is ~475 lines (below the 600-line mandatory extraction threshold), so extraction is voluntary but justified by the file-level constraint. `index.html` 767→<400 lines |
| **IX** | CI/CD & version control | PASS | Conventional commits; PR-based workflow; determinism verification; build output validation (FR-009, FR-012) |
| **XII** | Security | PASS | FR-014 ensures obfuscation targets only app chunk. Removing inline `<script>` IIFE improves CSP compliance. No external scripts |

**Additional constitution sections (not referenced by spec but verified):**

| Section | Principle | Status | Notes |
|---------|-----------|--------|-------|
| **II** | Terminal aesthetic | PASS | Zero visual changes; all CSS custom properties, selectors, class names preserved exactly |
| **IV** | WebGL rendering | PASS | Zero WebGL changes; canvas sizing is JS-driven; nav-WebGL guard (`navPanel.classList.contains('open')`) preserved |
| **VII** | Device-adaptive | PASS | Mobile responsive breakpoints preserved in extracted CSS; haptic feedback preserved in nav module |
| **X** | Accessibility | PASS | ARIA attributes preserved; focus indicators preserved; `disabled` button is accessible pattern; keyboard nav unchanged |
| **XI** | Feature governance | PASS | Following specify lifecycle: Constitution → Spec → Clarify → Plan → Tasks |

**All 12 constitution sections pass. No violations. No complexity tracking needed.**

## Project Structure

### Documentation (this feature)

```text
specs/003-modularize-index/
├── spec.md              # Feature specification (5 rounds of hardening)
├── plan.md              # This file
├── research.md          # Phase 0: Vite behavior, module timing, Playwright API
├── data-model.md        # Phase 1: File artifact model (extraction boundaries)
├── quickstart.md        # Phase 1: Developer onboarding for the refactored structure
├── contracts/
│   ├── css-extraction.md    # Critical vs nav CSS boundary contract
│   └── nav-module.md        # Nav module interface contract
└── checklists/
    └── requirements.md  # Quality checklist (5 hardening rounds)
```

### Source Code (repository root)

```text
src/
├── main.js          # WebGL entry — add `import './styles.css'` + `import './nav.js'` at top
├── styles.css       # NEW: extracted nav CSS (~412 lines)
└── nav.js           # NEW: nav module — toggle, outside-click, Escape, focus, haptic (~45 lines)

index.html           # MODIFIED: keep critical inline CSS (~68 lines), remove nav CSS + IIFE, add `disabled` to trigger
obfuscate.mjs        # UNCHANGED (glob `index*.js` does not match `nav.js`)
vite.config.mts      # UNCHANGED (Vite handles CSS extraction natively)
package.json         # UNCHANGED (no new dependencies)
_headers             # UNCHANGED (`/assets/*` rule covers new CSS automatically)

.github/workflows/release.yml  # MODIFIED: add CSS to determinism gate, chunk structure assertion,
                               #           obfuscator input assertion, post-deploy header check

playwright/          # NEW: visual regression test suite
├── playwright.config.ts
├── tests/
│   ├── visual-regression.spec.ts
│   └── hmr-check.spec.ts       # FR-013 HMR scripted check (dev server)
└── helpers/
    └── animation-freeze.js    # Playwright addInitScript freeze logic
```

**Structure Decision**: Single `src/` directory (existing pattern). No new directories except `playwright/` for test infrastructure. Vite processes `src/styles.css` and `src/nav.js` through the existing build pipeline without config changes.

## Key Design Decisions

### 1. CSS Extraction Boundary

**Critical inline CSS (keep in `index.html`, ~68 lines):**
- Lines 9-32: `:root` variables (custom properties, elastic easing, smooth ease)
- Lines 34-38: Universal reset (`* { margin:0; padding:0; box-sizing:border-box; }`)
- Lines 40-51: `body` base rules (overflow, background, touch-action, user-select)
- Lines 53-55: `canvas { display: block; }`
- Lines 57-69: `.loading` styles (fixed overlay, black bg, green text, z-index 100)
- NEW: Nav safety defaults (`.nav-panel { visibility:hidden; opacity:0; pointer-events:none; }` + `.nav-trigger { pointer-events:none; }`)

**Extracted nav CSS (`src/styles.css`, ~412 lines):**
- Lines 71-119: `.nav-trigger` (position, size, border, transitions, hover, active, pulse animation)
- Lines 121-146: `.nav-trigger.open`, `.nav-trigger-icon` states
- Lines 148-185: `.nav-panel` (position, size, elastic entry/exit transitions)
- Lines 187-259: Panel subcomponents (header, dots, title, scrollable body, scrollbar, sections)
- Lines 260-392: Nav links (layout, stagger entry, hover effects, prefix, icon, text, badge, arrow), footer, ASCII art
- Lines 394-408: Scanline overlay (`::after` pseudo-element)
- Lines 411-417: Panel open box-shadow
- Lines 419-457: Mobile `@media (max-width: 480px)` responsive overrides
- Lines 459-470: Reduced motion `@media (prefers-reduced-motion: reduce)`
- Lines 472-482: Keyboard focus styles (`:focus-visible`)

### 2. Nav Module Architecture

The nav IIFE (lines 717-760) is extracted to `src/nav.js` as a self-executing side-effect module:

```
// src/nav.js — Nav interaction module (side-effect, no exports)
// Executes on import as part of the deferred module graph.

const trigger = document.getElementById('navTrigger');
const panel = document.getElementById('navPanel');
const icon = document.getElementById('navTriggerIcon');
let isOpen = false;

function toggleNav() { ... }     // Toggle panel + aria-expanded + icon + haptic
trigger.addEventListener(...)     // Click handler with stopPropagation
document.addEventListener(...)    // Outside-click close
document.addEventListener(...)    // Escape close + focus return
panel.addEventListener(...)       // Prevent nav clicks from closing

// Enable trigger (FR-008 safety invariant)
trigger.disabled = false;
trigger.style.pointerEvents = '';
```

**Import chain**: `main.js` → `import './nav.js'` (side-effect) + `import './styles.css'` (CSS extraction).

**Execution timing**: `<script type="module">` is implicitly deferred. The module (and nav.js) executes after DOM parsing completes but before `DOMContentLoaded`. All DOM elements exist at execution time. The `disabled` attribute on the trigger prevents user interaction during the brief window between first paint and module execution.

### 3. Build Pipeline Integration

**Vite CSS handling**: `import './styles.css'` causes Vite to:
1. Extract CSS content to a hashed file: `dist/assets/styles-{hash}.css`
2. Inject `<link rel="stylesheet" crossorigin href="/assets/styles-{hash}.css">` in `<head>`
3. The `<link>` is render-blocking by browser default (standard stylesheet link in `<head>`)

**Obfuscation safety**: `nav.js` is bundled INTO `index-{hash}.js` by Vite (side-effect import from entry). It does not produce a separate file in `dist/assets/`. The obfuscator glob (`file.startsWith("index") && file.endsWith(".js")`) correctly targets only the app chunk containing both main.js and nav.js code.

**Build assertion (FR-014)**: After `vite build`, before `node obfuscate.mjs`:
1. Parse `dist/index.html` for `<script>` tags with `src` matching `/assets/*.js`
2. Identify the app chunk (the non-vendor script — the one not matched by `vendor-*` pattern, or simply the other of the two)
3. Assert the obfuscator will process only that file
4. If assertion fails, exit before obfuscation runs

**`npm run build` script change**: `vite build && node build-assert.mjs && node obfuscate.mjs` (or the assertion is embedded in `obfuscate.mjs` before the processing loop).

### 4. CI Pipeline Changes

**Determinism gate** (`release.yml`): Replace hardcoded `*.js` comparison with reference-derived whitelist:
1. Parse `dist/index.html` with strict contract (`<script src>` + `<link rel="stylesheet" href>` → filter `/assets/*` → sort → reject duplicates)
2. Compare extracted reference set from both builds
3. Byte-compare `index.html` + all referenced assets

**Chunk structure assertion**: Parse `dist/index.html` → assert exactly 2 `/assets/*.js` script tags + at least 1 `/assets/*.css` link tag.

**Post-deploy header check**: After Cloudflare Pages deploy, `curl -I` the CSS asset URL → assert `cache-control` contains `immutable`.

### 5. HTML Modifications

The `<button>` element gains `disabled`:
```html
<button class="nav-trigger" id="navTrigger" disabled
        aria-label="Toggle navigation" aria-expanded="false" aria-controls="navPanel">
```

The inline `<style>` block is reduced from ~475 lines to ~68 lines (critical CSS only + nav safety defaults).

The inline `<script>` block (lines 716-761) is removed entirely.

The `<script type="module" src="/src/main.js">` tag remains unchanged.

## Implementation Phases

### Phase A: Core Extraction (P1 + P2)
1. Create `src/styles.css` with extracted nav CSS
2. Create `src/nav.js` with extracted nav IIFE + trigger enable logic
3. Add `import './styles.css'` and `import './nav.js'` to top of `src/main.js`
4. Reduce `index.html` inline CSS to critical-path only + add nav safety defaults
5. Add `disabled` attribute to trigger `<button>` in HTML
6. Remove inline `<script>` IIFE from `index.html`
7. Verify: `npm run dev` — visual parity, HMR, nav interaction
8. Verify: `npm run build` — dist structure, budgets, obfuscation targeting

### Phase B: Build Pipeline Hardening (P3)
1. Add build assertion (FR-014): HTML-parse-based obfuscator input validation
2. Update `release.yml` determinism gate: reference-derived whitelist with strict parser contract
3. Add chunk structure assertion to CI
4. Add `_headers` file assertion (pre-deploy)
5. Add post-deploy header check
6. Verify: build twice, confirm deterministic outputs

### Phase C: Automated Regression (FR-018)
1. Install Playwright as dev dependency
2. Create `playwright.config.ts` with pinned environment settings
3. Create animation freeze helper (`page.addInitScript`)
4. Create visual regression tests: 3 viewports × 3 states + reduced-motion
5. Create HMR scripted check (FR-013): start dev, edit CSS, assert computed style change without reload
6. Add Playwright to CI workflow

### Phase D: Banned Property / Font Enforcement
1. Add CSS lint step for `backdrop-filter` (FR-005)
2. Add CSS lint step for `@font-face` / external font URLs (FR-006)
3. Add `_headers` caching rule assertion (SC-008 pre-deploy tier)
