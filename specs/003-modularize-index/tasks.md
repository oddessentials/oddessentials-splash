# Tasks: Modularize index.html — Extract CSS and Nav JS

**Input**: Design documents from `/specs/003-modularize-index/`
**Prerequisites**: plan.md (required), spec.md (required), data-model.md, contracts/, research.md, quickstart.md

**Tests**: FR-018 (Playwright visual regression) and FR-013 (HMR scripted check) are explicitly required by the spec. Test tasks are included in US3 (Build Pipeline Integrity).

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

---

## Phase 1: Setup

**Purpose**: Baseline verification before any changes

- [ ] T001 Verify current build baseline — run `npm run build`, confirm `dist/` contains `index.html` + `assets/index-*.js` + `assets/vendor-*.js` (2 JS, 0 CSS), measure `index.html` at 767 lines, record file sizes for budget comparison

---

## Phase 2: User Story 1 — Zero-Regression CSS Extraction (P1) 🎯 MVP

**Goal**: Move ~412 lines of nav CSS from `index.html` into `src/styles.css` with zero visible UX change and no FOUC.

**Independent Test**: Open site in browser — first paint is black + green loading text, WebGL renders identically, nav panel opens/closes with unchanged visuals (scanline, stagger, easing, focus styles, mobile layout), reduced-motion behavior unchanged.

### Implementation for User Story 1

- [ ] T002 [US1] Create `src/styles.css` — copy nav CSS from `index.html` lines 71–482 (from `/* TERMINAL NAV — Trigger Button */` through `.nav-trigger:focus-visible` closing brace) preserving exact selector order per `contracts/css-extraction.md`
- [ ] T003 [US1] Modify inline `<style>` in `index.html` — keep only critical-path CSS (`:root` vars lines 9–32, universal reset lines 34–38, `body` lines 40–51, `canvas` lines 53–55, `.loading` lines 57–69) and append nav safety defaults: `.nav-panel { visibility:hidden; opacity:0; pointer-events:none; }`, `.nav-trigger { pointer-events:none; }`, and `.nav-trigger[disabled] { opacity:1; cursor:default; color:inherit; }` (prevents browser-default disabled dimming) — per `contracts/css-extraction.md` inline invariants
- [ ] T004 [US1] Add `import './styles.css';` as the first import line in `src/main.js` (before Three.js imports)
- [ ] T005 [US1] Verify CSS extraction — run `npm run dev`: confirm visual parity across 3 viewports (320px, 768px, 1440px), confirm CSS HMR applies style edits without page reload, confirm no FOUC (first paint is black + green), confirm reduced-motion still works

**Checkpoint**: CSS is extracted. `index.html` inline CSS is ~68 lines. Site looks and behaves identically. HMR works for nav CSS changes.

---

## Phase 3: User Story 2 — Zero-Regression Nav Interaction (P2)

**Goal**: Extract nav IIFE into `src/nav.js` module with zero behavioral change. Trigger starts disabled and is enabled on module init.

**Independent Test**: Click trigger — toggles open/close with `aria-expanded`. Outside-click closes. Escape closes + returns focus to trigger. Tab reaches trigger once enabled + Enter/Space activates. Haptic vibrate on open (mobile). Canvas interactions blocked when nav open.

### Implementation for User Story 2

- [ ] T006 [US2] Create `src/nav.js` — extract nav IIFE from `index.html` lines 717–760 as a top-level side-effect ES module per `contracts/nav-module.md`: element refs via `getElementById` with an early-return null guard (if `trigger` or `panel` is null, return immediately — prevents TypeError from killing the module graph and blocking WebGL init), `toggleNav()` function, 4 event listeners (trigger click, document click, document keydown, panel click), trigger enable logic at end (`trigger.disabled = false; trigger.style.pointerEvents = '';`)
- [ ] T007 [US2] Modify `index.html` — add `disabled` attribute to `<button class="nav-trigger" id="navTrigger">` (line 528), remove the entire inline `<script>` block (lines 715–761 including the `<!-- Nav interaction script -->` comment)
- [ ] T008 [US2] Add `import './nav.js';` after the CSS import in `src/main.js` (second import line, before Three.js imports)
- [ ] T009 [US2] Verify nav extraction — test all interactions: click trigger toggles open/close, `aria-expanded` toggles, outside-click closes, Escape closes + focus returns to trigger, Tab/Enter/Space on trigger works once enabled, mobile haptic (15ms) on open, canvas interaction guard active when nav open (`navPanel.classList.contains('open')` check in main.js line 289 still works)

**Checkpoint**: Nav JS is extracted. `index.html` has no inline `<script>` blocks (only Vite module entry). Trigger starts disabled, becomes enabled after module init. All nav behaviors unchanged.

---

## Phase 4: User Story 3 — Build Pipeline Integrity (P3)

**Goal**: CI gates validate chunk structure, obfuscator targeting, build determinism, and caching headers. Automated visual regression and property enforcement prevent future regressions.

**Independent Test**: `npm run build` succeeds, dist has correct structure (2 JS + 1 CSS), obfuscator assertion passes, build twice produces identical outputs, caching headers correct.

### Build Assertions

- [ ] T010 [US3] Add obfuscator input assertion to top of `obfuscate.mjs` — parse `dist/index.html` for `<script>` tags with `src` matching `/assets/*.js`, identify the app chunk (non-`vendor-*` script), assert the `fs.readdirSync` + `startsWith("index")` loop will process only that file; `process.exit(1)` with descriptive error if assertion fails (FR-014)
- [ ] T011 [US3] Update determinism gate in `.github/workflows/release.yml` — replace hardcoded `dist/assets/*.js` comparison with reference-derived whitelist: use an inline `node -e` script (not shell grep) to parse `dist/index.html` and extract `src` from `<script>` tags + `href` from `<link rel="stylesheet">` tags (attribute-order-independent), filter to `/assets/*`, sort, reject duplicates; compare `index.html` + all referenced assets between `dist-first/` and `dist-second/`; assert reference sets are identical before byte-comparing (FR-015, FR-016)
- [ ] T012 [P] [US3] Add chunk structure assertion to `.github/workflows/release.yml` — parse `dist/index.html`, assert exactly 2 `/assets/*.js` `<script>` tags and at least 1 `/assets/*.css` `<link rel="stylesheet">` tag; optionally assert current naming patterns (`vendor-*` + `index-*`) as secondary check (FR-009)
- [ ] T013 [P] [US3] Add `_headers` file pre-deploy assertion to `.github/workflows/release.yml` — grep `_headers` for `/assets/*` path with `max-age=31536000, immutable`; fail pipeline if missing (SC-008 tier 1)
- [ ] T014 [US3] Add post-deploy header check to `.github/workflows/release.yml` — after Cloudflare Pages deploy step on production releases only (not preview branches), capture the deployment URL from wrangler output, extract the CSS asset path from `dist/index.html` using the same `node -e` parser as T011, construct full URL (deployment base + asset path), `curl -I` the deployed URL, assert response headers contain both `max-age=31536000` and `immutable` (order-independent token check, not exact string match); fail pipeline if either token is missing (SC-008 tier 2)
- [ ] T015 [US3] Verify build pipeline — run `npm run build` end-to-end: obfuscator assertion passes, dist contains `index.html` + 2 JS + 1 CSS under `assets/`, build twice from clean dirs and confirm byte-identical outputs for all referenced assets

### Automated Regression Testing (FR-018)

- [ ] T016 [US3] Install Playwright as dev dependency — `npm install -D @playwright/test` and `npx playwright install chromium` in `package.json`
- [ ] T017 [P] [US3] Create `playwright/playwright.config.ts` — pinned Chromium browser, `--use-gl=swiftshader`, viewport sizes: 320×568 (compact), 768×1024 (standard), 1440×900 (wide), `baseURL: 'http://localhost:4173'` (Vite preview server), screenshot comparison threshold 0.1%
- [ ] T018 [P] [US3] Create `playwright/helpers/animation-freeze.js` — export a function that takes a Playwright `page` object and calls `page.addInitScript()` to: (a) override `window.requestAnimationFrame` to invoke callback once then stop, (b) override `window.setInterval` to store the original and replace with a no-op (prevents texture cycle interval from mutating shader uniforms during snapshot capture), (c) inject `<style>` tag with `*, *::before, *::after { animation-play-state: paused !important; transition-duration: 0s !important; }`
- [ ] T019 [US3] Create `playwright/tests/visual-regression.spec.ts` — 3 viewports × 3 states + 1 reduced-motion variant per viewport; state capture strategy: (1) **loading-visible**: apply animation freeze, wait for `#loading` to be visible (`page.waitForSelector('#loading', { state: 'visible' })`), capture immediately (before WebGL init removes overlay — loading overlay visible with black bg + green text), (2) **nav-closed**: wait for `#loading` to have `opacity: 0` and loading overlay removed, apply animation freeze, capture default state, (3) **nav-open**: from nav-closed state, click trigger, wait for `.nav-panel.open`, apply animation freeze, capture; reduced-motion variant uses `page.emulateMedia({ reducedMotion: 'reduce' })` per viewport; assert all screenshots match baseline within 0.1% diff threshold (FR-018)
- [ ] T020 [US3] Create HMR scripted check in `playwright/tests/hmr-check.spec.ts` — use Playwright `webServer` config (or a test-local server setup) to start Vite dev server on port 5173 (`npm run dev`), overriding the default `baseURL` to `http://localhost:5173` for this test file; navigate to page, register `beforeunload`/`unload` event listeners via `page.evaluate`, read and store original `src/styles.css` content, programmatically edit `src/styles.css` (change `.nav-trigger` `border-color` to a known test value), wait for computed style to reflect new value on target element, assert neither `beforeunload` nor `unload` fired, assert `window.location` unchanged; fail if full page reload detected; restore original `src/styles.css` content in `afterEach`/`finally` block to prevent source tree pollution on test interruption (FR-013)

### Banned Property & Font Enforcement

- [ ] T021 [P] [US3] Add `backdrop-filter` ban enforcement — create a CI step in `.github/workflows/release.yml` that greps all `.css` files under `src/` and the inline `<style>` in `index.html` for `backdrop-filter`; fail build if found (FR-005)
- [ ] T022 [P] [US3] Add `@font-face` / external font URL ban enforcement — create a CI step in `.github/workflows/release.yml` that greps all `.css` files under `src/` and `index.html` for `@font-face`, `fonts.googleapis.com`, `fonts.gstatic.com`, or `font-kit` CDN URLs; fail build if found (FR-006)
- [ ] T023 [US3] Add Playwright and lint steps to `.github/workflows/release.yml` — add a CI job (or steps within the release job) that runs: (a) `npx playwright test` for visual regression, (b) the `backdrop-filter` and `@font-face` lint checks, (c) the HMR scripted check; all must pass before release

**Checkpoint**: Full CI pipeline operational — chunk structure validated, obfuscator assertion passes, builds deterministic, caching verified at two tiers, Playwright visual regression running, banned properties enforced.

---

## Phase 5: Polish & Cross-Cutting Concerns

**Purpose**: Final validation that all success criteria and budgets are met

- [ ] T024 Verify `index.html` < 400 lines — count lines, confirm ≥400 line reduction from 767 (FR-011, SC-002)
- [ ] T025 Verify budget constraints — measure `dist/assets/vendor-*.js` < 550KB, `dist/assets/index-*.js` < 25KB, `dist/index.html` < 30KB (SC-006)
- [ ] T026 Verify no new runtime dependencies — confirm `package.json` `dependencies` section still contains only `three`, Playwright is in `devDependencies` only (FR-017)
- [ ] T027 Run `quickstart.md` validation — follow quickstart steps: `npm run dev` starts, `npm run build` succeeds, edit `src/styles.css` triggers HMR, edit `src/nav.js` triggers reload, `npm run preview` serves correct output
- [ ] T028 Final cross-viewport visual parity check — compare site appearance at 320px, 768px, 1440px against pre-refactor baseline: loading screen, nav closed, nav open states all pixel-identical

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — can start immediately
- **US1 CSS Extraction (Phase 2)**: Depends on Setup (T001)
- **US2 Nav Extraction (Phase 3)**: Depends on US1 completion (T002–T005) — both modify `index.html` and `main.js`
- **US3 Build Pipeline (Phase 4)**: Depends on US2 completion (T006–T009) — requires final dist structure to validate
- **Polish (Phase 5)**: Depends on US3 completion (T010–T023)

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Setup (Phase 1) — **MVP scope**
- **User Story 2 (P2)**: MUST complete after US1 — both modify `index.html` and `src/main.js`
- **User Story 3 (P3)**: MUST complete after US2 — CI assertions validate the final build structure

### Within Each User Story

- US1: T002 (create styles.css) → T003 (modify index.html) → T004 (add import) → T005 (verify)
- US2: T006 (create nav.js) → T007 (modify index.html) → T008 (add import) → T009 (verify)
- US3 build assertions: T010 → T011 (sequential: both touch release.yml or obfuscate.mjs), T012 ∥ T013 (parallel: different sections of release.yml)
- US3 Playwright: T016 → T017 ∥ T018 (parallel: config vs helper) → T019 → T020 → T023
- US3 enforcement: T021 ∥ T022 (parallel: different grep rules) → T023

### Parallel Opportunities

- **Within US3**: T012 ∥ T013 (chunk assertion ∥ _headers assertion — different CI sections)
- **Within US3**: T017 ∥ T018 (Playwright config ∥ animation freeze helper — different files)
- **Within US3**: T021 ∥ T022 (backdrop-filter lint ∥ font lint — different grep rules)
- **Cross-phase**: None — US1 → US2 → US3 are sequential due to shared file modifications

---

## Parallel Example: User Story 3

```text
# After T016 (install Playwright), launch config and helper in parallel:
Task T017: "Create playwright/playwright.config.ts"
Task T018: "Create playwright/helpers/animation-freeze.js"

# After T011 (determinism gate), launch chunk assertion and headers check in parallel:
Task T012: "Add chunk structure assertion to release.yml"
Task T013: "Add _headers file pre-deploy assertion to release.yml"

# After all CI steps are in place, launch lint checks in parallel:
Task T021: "Add backdrop-filter ban enforcement to release.yml"
Task T022: "Add @font-face ban enforcement to release.yml"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (T001) — baseline verification
2. Complete Phase 2: User Story 1 (T002–T005) — CSS extraction
3. **STOP and VALIDATE**: Site looks identical, HMR works, no FOUC
4. This alone delivers the CSS extraction mandate (Constitution §VIII 600-line trigger)

### Incremental Delivery

1. **T001**: Setup → Baseline verified
2. **T002–T005**: US1 CSS extraction → CSS in separate file, `index.html` reduced by ~412 lines
3. **T006–T009**: US2 Nav extraction → Nav JS in module, `index.html` reduced by ~45 more lines, trigger safety invariant active
4. **T010–T023**: US3 Build pipeline → Full CI gates, Playwright regression, property enforcement
5. **T024–T028**: Polish → All budgets verified, quickstart validated, final visual check

Each increment is independently deployable — CSS extraction alone provides value, nav extraction adds safety, build pipeline adds confidence.

---

## Notes

- [P] tasks = different files, no dependencies on incomplete tasks
- [Story] label maps task to specific user story for traceability
- US1 → US2 → US3 are sequential (shared files: `index.html`, `src/main.js`)
- All CSS line numbers reference the current `index.html` (767 lines, pre-refactor)
- Contracts (`contracts/css-extraction.md`, `contracts/nav-module.md`) are the source of truth for extraction boundaries
- The spec explicitly requires Playwright tests (FR-018) and HMR check (FR-013) — these are not optional
- Commit after each task or logical group per Conventional Commits (Constitution §IX)
- Total: 28 tasks across 5 phases
