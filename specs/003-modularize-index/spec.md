# Feature Specification: Modularize index.html — Extract CSS and Nav JS

**Feature Branch**: `003-modularize-index`
**Created**: 2026-03-02
**Status**: Draft (planning-ready)
**Input**: GitHub Issue #16 — "refactor: modularize index.html — extract CSS and nav JS before 800-line breach"
**Constitution Refs**: III, V, VI, VIII, IX, XII

## User Scenarios & Testing

### User Story 1 — Zero-Regression CSS Extraction (P1)

Move non-critical nav CSS out of `index.html` into an external stylesheet with **no visible UX change** and **no FOUC/FOIT/FOUT**.

**Acceptance**

1. When first paint occurs, it is black background with green loading text — never white or unstyled. On cold cache, first paint may be delayed by external CSS load; this is acceptable and compliant provided first paint is always correct.
2. WebGL scene renders identically (cube, particles, bloom, timing).
3. Nav open/close visuals are unchanged (scanline, stagger, easing, focus styles, mobile styles).
4. Reduced-motion behavior unchanged (transitions complete ~instantly).
5. Keyboard focus indicators unchanged.

### User Story 2 — Zero-Regression Nav Interaction (P2)

Extract nav logic into a module while keeping behavior identical and ensuring deterministic interactivity.

**Acceptance**

1. Nav trigger starts **disabled in HTML** and becomes enabled only after module init.
2. Once enabled, trigger is keyboard-reachable (Tab) and activatable (Enter/Space) with a visible focus indicator. The enable transition does not steal, trap, or lose focus from any other element.
3. Click trigger toggles open/close; `aria-expanded` toggles identically.
4. Outside click closes; inside click does not close.
5. Escape closes and returns focus to trigger.
6. Mobile vibrate (15ms) on open when supported; silent fallback otherwise.
7. When nav is open, canvas interactions are guarded identically.

### User Story 3 — Build Pipeline Integrity (P3)

Refactor must not break deterministic builds, chunking invariants, obfuscation behavior, budgets, or caching.

**Acceptance**

1. `dist/` contains: `index.html`, exactly two `/assets/*.js` files referenced by `index.html`, and at least one `/assets/*.css` file referenced by `index.html`.
2. `npm run build` twice from same commit produces byte-identical outputs for compared artifacts.
3. Size budgets remain: vendor < 550KB, app < 25KB, HTML < 30KB.
4. Obfuscation processes only the app chunk file(s) and preserves domain lock + deterministic seed. A build-time assertion verifies the obfuscator input set matches exactly the app chunk identified by parsing `index.html`.
5. CSS asset served with immutable caching headers. Verified pre-deploy by `_headers` file assertion and post-deploy by response header check against an actual `/assets/*.css` URL.

### Edge Cases

- **CSS loads before JS**: Nav safety defaults (panel hidden, trigger disabled) ensure no broken intermediate state. Module init enables trigger when ready.
- **External CSS fails to load**: Critical inline CSS guarantees black background + green loading text. Nav panel remains hidden via inline safety defaults. Site is usable but nav is inert.
- **Slow connection / cold cache**: Render-blocking CSS link in `<head>` delays first paint until CSS is available. When paint occurs, it is always correct (black + green). Repeat visits are served from immutable cache with zero delay.
- **Vite changes chunking heuristics**: FR-009 CI gate catches unexpected script references in `index.html`. The gate is defined in terms of HTML references, not file counts, so non-referenced helper chunks do not cause false failures.
- **Cached index.html with stale CSS hash**: Existing caching strategy handles this — `index.html` is `must-revalidate` (always re-fetched), `/assets/*` files are immutable with content hashes. New deploy → new HTML → new CSS hash reference.
- **Obfuscator config change catches nav module**: FR-014 build-time assertion catches this — the assertion identifies the app chunk from the same HTML parse used by FR-009, so any glob/config change that would process the wrong file is caught before the obfuscator runs.
- **Cloudflare Pages caching drift**: SC-008 post-deploy header check catches this — even if `_headers` file is correct, actual response headers are verified against a real asset URL after deployment.
- **Production regression requiring rollback**: A `git revert` of the feature branch merge commit produces a clean revert — all extracted files (`src/styles.css`, `src/nav.js`) are removed and `index.html` is restored to pre-extraction state. The revert commit passes CI (build, determinism gate, obfuscator assertion) without manual intervention because the reverted state is the previously-validated baseline. Deployment of the revert follows the normal release pipeline. No special rollback procedure is needed beyond standard git revert + merge + deploy.

---

## Requirements

### CSS Extraction

- **FR-001**: Extract all nav-related CSS into `src/styles.css`.
- **FR-002**: Keep critical-path CSS inline in `index.html` including:
  - `:root` variables
  - universal reset
  - `html, body { background: #000; }`
  - body base rules (overflow hidden, touch-action, etc.)
  - canvas base display rule
  - loading screen styles
  - **nav safety defaults**: nav panel hidden + trigger non-interactive until init
    (`.nav-panel { visibility:hidden; opacity:0; pointer-events:none; }` and `.nav-trigger { pointer-events:none; }`)

- **FR-003**: The external stylesheet link MUST be render-blocking and emitted in `<head>` by the build tool. Note: this means first paint is delayed until external CSS loads on cold cache (typically ~20–80ms based on performance expert measurement). This is acceptable because inline critical CSS guarantees first paint is always correct (black + green) when it occurs, and the alternative (non-render-blocking) would cause FOUC of nav elements. The cold-cache delay is non-binding context, not a CI-testable threshold.
- **FR-004**: Stylesheet must be processed/minified/hashed into `/assets/` for immutable caching.
- **FR-005**: `backdrop-filter` is permanently banned (fail build if present).
- **FR-006**: No webfonts in this feature: system fonts only. Any introduction of `@font-face` or external font URLs must fail CI.

### Nav Script Extraction

- **FR-007**: Extract nav logic to `src/nav.js` and import it from `src/main.js` as a side-effect module.
- **FR-008**: Trigger safety + accessibility invariant:
  - Trigger is a native `<button class="nav-trigger" disabled>` in HTML.
  - No focusable/clickable wrapper elements (`tabindex` prohibited on wrappers).
  - Module init must enable via `button.disabled = false` and restore pointer events.
  - Once enabled, the trigger MUST be keyboard-reachable (Tab) and activatable (Enter/Space) with a visible focus indicator. The enable transition (removing `disabled`) MUST NOT steal focus from any other element, cause a focus trap, or leave focus on an unreachable node.

- **FR-009**: Chunk structure gate:
  - `index.html` MUST reference **exactly two** `/assets/*.js` script tags.
  - No additional `/assets/*.js` files may be referenced by `index.html`.
  - The gate MUST be defined in terms of HTML `<script>` references, not by counting files in `dist/assets/`. Non-referenced helper chunks (runtime polyfills, etc.) are allowed.
  - Current naming convention (`vendor-*.js` + `index-*.js`) MAY be asserted as a secondary check but MUST NOT be the primary invariant.

### HTML Structure

- **FR-010**: `index.html` contains only: critical inline CSS, HTML markup, and build entry script tag(s).
- **FR-011**: `index.html` MUST be < 400 lines.

### Build Pipeline

- **FR-012**: `npm run build` succeeds with no errors.
- **FR-013**: `npm run dev` starts the dev server, page loads without errors, and CSS changes applied via HMR reflect without full page reload. Verified by a scripted check with explicit pass/fail:
  - Start dev server, assert page responds with HTTP 200 and no uncaught JS errors.
  - Register listeners for `beforeunload` and `unload` events on the page.
  - Apply a CSS edit (change a known property value on a known selector).
  - Assert: the CSS computed style of the target element reflects the new value, AND neither `beforeunload` nor `unload` fired, AND no `window.location` change occurred.
  - Fail if: a full page reload or navigation event occurs instead of an in-place style update.

- **FR-014**: Obfuscation continues to process only the app chunk (not vendor, not CSS). A build-time assertion MUST:
  1. Parse `dist/index.html` to identify the app chunk — the non-vendor `/assets/*.js` `<script src>` reference (using the same HTML parse as FR-009/FR-015).
  2. Resolve that reference to a concrete file path under `dist/`.
  3. Assert the obfuscator's input file set is exactly that file (and no others).
  4. Fail the build before the obfuscator runs if the set includes any unexpected file by path or count.

- **FR-015**: Determinism gate (reference-derived whitelist):
  - Build twice with clean output dirs (`dist-first/`, `dist-second/`).
  - Parse `dist-second/index.html` to extract referenced `/assets/*` files using this strict extraction contract:
    - Extract `src` attributes from `<script>` tags.
    - Extract `href` attributes from `<link rel="stylesheet">` tags.
    - Filter to paths matching `/assets/*`.
    - Sort lexicographically.
    - Reject if any duplicate references or malformed paths are found.
  - Compare only:
    - `index.html`
    - Every `/assets/*` file in the extracted reference set.

  - Apply the same extraction to `dist-first/index.html` and assert the two reference sets are identical (same files, same order). Then byte-compare each referenced file across both builds.
  - The compared set is derived from the HTML parse, not hardcoded globs. This ensures that if Vite adds or renames assets, the gate automatically covers them without manual updates.

- **FR-016**: Determinism gate must fail with a clear list of differing files.
- **FR-017**: No new runtime dependencies introduced by this refactor.

### Automated Regression Testing

- **FR-018**: Playwright visual regression in CI:
  - Pinned OS image, pinned browser version, pinned fonts, `--use-gl=swiftshader`.
  - 3 viewports × 3 states + reduced-motion variant.
  - Snapshot capture must be **condition-based** (no sleeps): capture only after loading hidden and nav fully settled.
  - Animations must be frozen for snapshots via **Playwright-injected script** (`page.addInitScript` or equivalent) that pauses `requestAnimationFrame` and CSS animations at test time. No application source code changes or build-time flags for this — the freeze logic exists only in the test harness and cannot ship to production.
  - Threshold: max 0.1% diff ratio.

---

## Success Criteria

- **SC-001**: No FOUC/FOIT/FOUT under any conditions. When first paint occurs, it is always black background with green loading text — never white or unstyled. On cold cache, first paint may be delayed by external CSS load; this is compliant. (The cold-cache delay is a known trade-off documented in FR-003, not a CI-testable metric.)
- **SC-002**: `index.html` < 400 lines (≥ 400 lines headroom from current 767).
- **SC-003**: Nav behavior unchanged (mouse, keyboard, mobile). Trigger is keyboard-reachable and activatable once enabled.
- **SC-004**: WebGL behavior unchanged.
- **SC-005**: Deterministic build outputs for all HTML-referenced artifacts.
- **SC-006**: Budgets unchanged.
- **SC-007**: Zero new third-party requests; one additional first-party CSS request allowed.
- **SC-008**: CSS served with immutable caching headers. Two-tier verification:
  1. **Pre-deploy (CI)**: Assert `_headers` file contains `Cache-Control: public, max-age=31536000, immutable` for the `/assets/*` path pattern.
  2. **Post-deploy**: After deployment (or against a preview deploy URL), `curl -I` an actual `/assets/*.css` URL and assert the response contains `cache-control: public, max-age=31536000, immutable`. Fail the pipeline if the header is missing or incorrect.
- **SC-009**: CSS HMR works in dev. Verified by scripted check per FR-013 (no `beforeunload`/`unload`, no navigation, computed style reflects edit).

---

## Key Entities

- **Critical-Path CSS**: The ~68 lines of inline styles required for FOUC-free first paint — `:root` variables, reset, background, loading screen, and nav safety defaults.
- **Nav CSS**: The ~412 lines of extracted styles governing nav panel layout, transitions, links, scanline overlay, stagger animations, focus indicators, and responsive breakpoints.
- **Nav Module**: Side-effect ES module (`src/nav.js`) containing the nav IIFE logic — toggle, outside-click, Escape handler, focus management, haptic feedback.
- **Determinism Gate**: CI validation step that builds twice from the same commit, extracts the HTML-referenced asset set using a strict parser contract (`<script src>` + `<link rel="stylesheet" href>`, filtered to `/assets/*`, sorted, deduplicated), and byte-compares those artifacts across builds.

---

## Expert Review Panel

This specification was informed by a 5-specialist review panel:

| Role | Key Finding | Action Taken |
|------|-------------|--------------|
| **WebGL Expert** | Zero rendering impact; canvas sizing is JS-driven, not CSS-driven | Confirmed no WebGL changes needed; critical loading CSS kept inline |
| **Performance Expert** | Critical CSS ~1,688B; nav CSS ~10,025B; cold-load FCP regression ~20–80ms | Accepted: one-time cost on cache-miss; immutable caching eliminates repeat cost. Timing is non-binding context |
| **Architect** | Import nav.js from main.js to preserve 2-chunk structure and obfuscation glob | Adopted as FR-007; avoids third script tag and keeps `index*.js` pattern intact |
| **UX Lead** | FOUC is highest-severity risk; nav becomes async when extracted to module | Mitigated via FR-002 (inline safety defaults) + FR-008 (disabled trigger until init) |
| **Devil's Advocate** | Determinism gate ignored CSS; "zero cost" is misleading; obfuscator glob risk | Resolved: FR-015 reference-derived whitelist; SC-007 acknowledges first-party request; FR-014 HTML-derived assertion guards glob |

**Resolved Expert Disagreement**: The Architect recommended importing `nav.js` from `main.js` (bundled into app chunk). The UX Lead and Devil's Advocate recommended keeping the nav IIFE inline (~45 lines). Resolution: adopt module import (FR-007) but add trigger safety invariant (FR-008) that makes async loading safe — `disabled` attribute prevents both click and Tab focus, `pointer-events: none` in critical CSS prevents visual interaction, module init re-enables when ready.

---

## Risk Assessment

| # | Risk | Severity | Mitigation |
|---|------|----------|------------|
| 1 | Delayed first paint on cold cache due to render-blocking CSS | HIGH | FR-002 inline critical CSS guarantees first paint is always correct (black + green). FR-003 render-blocking link prevents nav FOUC. Cold-cache delay is a known trade-off, explicitly accepted in SC-001 |
| 2 | Nav non-interactive window during module load | HIGH | FR-008 trigger safety: `disabled` + `pointer-events: none` until module init. No dead-but-clickable state. Enable transition verified to not disrupt focus |
| 3 | Determinism gate misses new CSS artifacts | HIGH | FR-015 reference-derived whitelist with strict parser contract — compared set is extracted from HTML `<script src>` + `<link rel="stylesheet" href>`, not hardcoded globs. Any new referenced asset is automatically included |
| 4 | Obfuscator glob catches nav module or future files | MEDIUM | FR-014 build-time assertion identifies the app chunk from the same HTML parse as FR-009, then verifies the obfuscator processes only that file. Filename conventions are secondary — the HTML is the source of truth |
| 5 | CSS specificity changes from file reordering | MEDIUM | Extraction preserves selector order. Vite emits CSS in import order. No specificity changes expected |
| 6 | Bundle budget breach from additional CSS asset | LOW | CSS was already present inline; extraction reduces HTML size while adding one hashed asset. Net budget impact neutral |
| 7 | HMR regression in dev mode | LOW | Vite handles CSS HMR natively for imported stylesheets. FR-013 scripted check with explicit pass/fail (no reload, computed style change) verifies |
| 8 | CSP inline style attributes on nav links | NEGLIGIBLE | Pre-existing debt (inline `style="--stagger-delay:..."` on links). Not introduced by this refactor |
| 9 | Cloudflare Pages caching header drift | LOW | SC-008 two-tier verification: pre-deploy `_headers` file check + post-deploy `curl -I` response header check. Catches both config errors and runtime drift |
| 10 | Production regression requiring rollback | LOW | `git revert` of feature merge commit cleanly restores pre-extraction state. Revert passes CI without manual intervention. Standard release pipeline deploys the revert. No special rollback tooling required |

---

## Assumptions

- The project constitution v1.0.0 is the governing document (sections III, V, VI, VIII, IX, XII).
- Vite 7 CSS-in-JS import (`import './styles.css'`) extracts, minifies, content-hashes, and injects a render-blocking `<link>` in `<head>` automatically.
- The existing `/assets/*` immutable caching rule in `_headers` covers the new CSS asset without configuration changes. This is verified at two levels by SC-008 (file content + deployed response headers).
- The nav IIFE can be extracted as a side-effect ES module without behavioral changes, given that the trigger safety invariant (FR-008) handles the async loading window.
- Current browser support targets handle render-blocking `<link>` elements correctly.
- System fonts (`--font-mono`: Courier New, Fira Code, Cascadia Code, Consolas, monospace) are used exclusively — no `@font-face` declarations exist or will be introduced.
- The obfuscator's file-selection logic (`file.startsWith("index") && file.endsWith(".js")`) in `obfuscate.mjs` is the current convention. FR-014 build-time assertion uses the HTML parse as source of truth, not the convention, so it protects against silent convention changes.

---

## Files Changed

| File | Changes | Estimated Lines |
|------|---------|-----------------|
| `src/styles.css` | New: extracted nav CSS (panel, trigger, links, scanline, stagger, focus, responsive) | +412 |
| `src/nav.js` | New: nav module (toggle, outside-click, Escape, focus, haptic) | +45 |
| `src/main.js` | Add `import './styles.css'` and `import './nav.js'` at top | +2 |
| `index.html` | Remove nav CSS (~412 lines) + nav IIFE (~45 lines); keep critical inline CSS (~68 lines); add `disabled` to trigger button | −457 / +1 |
| `.github/workflows/release.yml` | Determinism gate: reference-derived whitelist with strict parser, chunk structure assertion, obfuscator input assertion (HTML-derived), post-deploy header check | +35 |
| `playwright/` | New: visual regression tests + config (pinned environment, condition-based capture, Playwright-injected animation freeze) | +150 |
| (optional) CI lint step | Banned CSS property + webfont enforcement + `_headers` caching assertion | +15 |
