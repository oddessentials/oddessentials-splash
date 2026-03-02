# Research: Modularize index.html

**Branch**: `003-modularize-index` | **Date**: 2026-03-02
**Phase**: 0 (Outline & Research)

## Research Tasks

### RT-001: Vite CSS Extraction Behavior

**Question**: When `import './styles.css'` is used in the entry module (`main.js`), how does Vite handle it in production build? Is the resulting `<link>` render-blocking?

**Decision**: Vite extracts CSS from JS imports to a separate hashed `.css` file and injects `<link rel="stylesheet" crossorigin href="/assets/styles-{hash}.css">` in the `<head>` of the built HTML. Standard `<link rel="stylesheet">` tags in `<head>` are render-blocking by browser default. This satisfies FR-003 without any Vite configuration changes.

**Rationale**: Verified by examining the current `dist/index.html` output pattern — Vite injects `<script>` and `<link rel="modulepreload">` at the end of `<head>` (lines 519-520 in current build). CSS link injection follows the same pattern. The render-blocking behavior is a browser standard, not a Vite configuration.

**Alternatives considered**:
- `build.cssCodeSplit: false` — Would merge all CSS into one file. Not needed since we only have one CSS import from the entry module.
- Non-render-blocking via `media="print" onload="this.media='all'"` — Rejected: would cause FOUC of nav elements (FR-003 note).

### RT-002: Module Script Execution Timing

**Question**: When the nav IIFE is extracted to `src/nav.js` and imported from `src/main.js` (which is loaded as `<script type="module">`), when does `nav.js` execute relative to DOM readiness?

**Decision**: `<script type="module">` is implicitly deferred (HTML spec). The module graph executes after the DOM is fully parsed but before `DOMContentLoaded` fires. This means all DOM elements (`#navTrigger`, `#navPanel`, `#navTriggerIcon`) exist when `nav.js` runs. No `DOMContentLoaded` wrapper is needed.

**Rationale**: The current inline IIFE executes synchronously during HTML parsing (at line 716, after all DOM elements). After extraction, nav.js executes after HTML parsing completes. Both timing windows guarantee DOM element availability. The behavioral difference is a brief additional window where the trigger is non-interactive — handled by FR-008's `disabled` attribute.

**Alternatives considered**:
- Wrapping nav.js body in `document.addEventListener('DOMContentLoaded', ...)` — Rejected: unnecessary since deferred modules already execute after DOM parsing. Would add an extra event cycle delay.
- Adding `defer` attribute to module script — Rejected: `defer` has no effect on module scripts (already deferred by spec).
- Keeping nav IIFE inline — Rejected by spec: FR-007 mandates extraction. FR-008 trigger safety invariant makes async execution safe.

### RT-003: CSS HMR in Vite

**Question**: Does Vite support hot module replacement for plain CSS files imported via `import './styles.css'` (not CSS modules)?

**Decision**: Yes. Vite provides automatic HMR for plain CSS imports. Changes to `styles.css` are applied without full page reload — the browser updates styles in-place. No configuration needed.

**Rationale**: Vite documentation confirms CSS HMR is built-in for standard CSS imports. FR-013's scripted check verifies this: assert `beforeunload`/`unload` do not fire and computed style changes are reflected.

**Alternatives considered**:
- CSS Modules (`.module.css`) — Not applicable; we need global CSS selectors that match existing class names in HTML.

### RT-004: Playwright Animation Freeze via addInitScript

**Question**: Can Playwright's `page.addInitScript()` be used to freeze `requestAnimationFrame` and CSS animations for deterministic visual snapshot capture?

**Decision**: Yes. `page.addInitScript()` injects a script that runs in every page context before any other scripts. This can override `window.requestAnimationFrame` to a no-op (or controlled single-frame callback) and inject a `<style>` tag with `*, *::before, *::after { animation-play-state: paused !important; transition: none !important; }`. This runs before application code, guaranteeing frozen state for snapshots.

**Rationale**: This approach:
1. Requires zero application source code changes (FR-018 requirement)
2. Cannot ship to production (exists only in Playwright test harness)
3. Is deterministic (same freeze state on every run)
4. Covers both RAF-driven WebGL animations and CSS transitions/animations

**Alternatives considered**:
- Build-time flag (`FREEZE_ANIMATIONS=true`) — Rejected: FR-018 prohibits build-time flags for this purpose; risk of shipping to production.
- `page.evaluate()` after navigation — Rejected: animations would already be in progress; non-deterministic initial frame.
- Playwright `--disable-animations` CLI flag — Not available in Playwright (Puppeteer feature); not applicable.

### RT-005: Obfuscator Build Assertion Integration

**Question**: How should the FR-014 build-time assertion be integrated into the existing build pipeline (`vite build && node obfuscate.mjs`)?

**Decision**: Embed the assertion at the top of `obfuscate.mjs`, before the file-processing loop. The assertion:
1. Reads `dist/index.html`
2. Parses `<script>` tags with `src` matching `/assets/*.js` (regex or DOM parser)
3. Identifies the app chunk (the script that does NOT match `vendor-*` pattern)
4. Asserts the file-processing loop in `obfuscate.mjs` will process only that file
5. If the assertion fails, `process.exit(1)` before any obfuscation runs

**Rationale**: Embedding in `obfuscate.mjs` keeps the assertion co-located with the obfuscation logic. No new script or build step needed. The `npm run build` command (`vite build && node obfuscate.mjs`) remains unchanged — `obfuscate.mjs` simply validates its own input before processing.

**Alternatives considered**:
- Separate `build-assert.mjs` script with `vite build && node build-assert.mjs && node obfuscate.mjs` — Rejected: adds a build step and a file for a ~15-line assertion that is tightly coupled to the obfuscation logic.
- GitHub Actions assertion step (after build, before deploy) — Rejected: would not catch the issue in local `npm run build` runs.

### RT-006: CI Determinism Gate HTML Parser

**Question**: How should the strict HTML parser contract (FR-015) be implemented in the CI shell environment?

**Decision**: Use `grep`/`sed` regex extraction in the CI shell script (no Node.js parser dependency). The contract:
1. `grep -oP '<script[^>]+src="(/assets/[^"]+)"' dist/index.html | sort` — extract JS script references
2. `grep -oP '<link[^>]+rel="stylesheet"[^>]+href="(/assets/[^"]+)"' dist/index.html | sort` — extract CSS stylesheet references
3. Combine, deduplicate, reject if any duplicates found
4. Compare reference sets from both builds
5. Byte-compare each referenced file

**Rationale**: Shell-based extraction avoids adding a Node.js HTML parsing dependency. The HTML structure is build-tool-generated (Vite) and follows a predictable pattern. Regex is sufficient for this controlled input. The strict contract (sort, deduplicate, reject duplicates) is implementable with standard Unix tools.

**Alternatives considered**:
- Node.js HTML parser (e.g., `cheerio`, `htmlparser2`) — Rejected: adds dev dependency for a CI-only script. Shell regex is adequate for Vite's deterministic HTML output.
- `xmllint` with XPath — Rejected: HTML is not always valid XML; `xmllint` may fail on HTML entities or void elements.
