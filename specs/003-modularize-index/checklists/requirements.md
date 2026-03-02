# Specification Quality Checklist: Modularize index.html

**Purpose**: Validate specification completeness and quality before proceeding to planning
**Created**: 2026-03-02
**Updated**: 2026-03-02 (fourth review hardening)
**Feature**: [specs/003-modularize-index/spec.md](../spec.md)

## Content Quality

- [x] No implementation details (languages, frameworks, APIs)
- [x] Focused on user value and business needs
- [x] Written for non-technical stakeholders
- [x] All mandatory sections completed

## Requirement Completeness

- [x] No [NEEDS CLARIFICATION] markers remain
- [x] Requirements are testable and unambiguous
- [x] Success criteria are measurable
- [x] Success criteria are technology-agnostic (no implementation details)
- [x] All acceptance scenarios are defined
- [x] Edge cases are identified
- [x] Scope is clearly bounded
- [x] Dependencies and assumptions identified

## Feature Readiness

- [x] All functional requirements have clear acceptance criteria
- [x] User scenarios cover primary flows
- [x] Feature meets measurable outcomes defined in Success Criteria
- [x] No implementation details leak into specification

## Post-Review Hardening (2026-03-02)

The following issues were identified during review and resolved:

- [x] **Option A/B conflict resolved**: Nav IIFE extraction strategy elevated from "recommendation" to firm MUST decision with trigger safety invariant (FR-008)
- [x] **FR-009 enforceability**: Added CI assertion requiring exactly 2 JS chunks under `dist/assets/` — build fails if chunking heuristics produce a third
- [x] **FOUC prevention fully specified**: FR-002 now includes explicit nav panel hidden state + nav trigger inert state in critical inline CSS; FR-003 requires render-blocking `<link>` in `<head>`
- [x] **SC-007 corrected**: Changed from "zero new network requests" to "zero new third-party requests; one additional first-party CSS request allowed"
- [x] **Determinism gate precision**: FR-015 now explicitly enumerates compared files (`dist/index.html`, `dist/assets/*.js`, `dist/assets/*.css`), excludes `*.map`/`*.LICENSE.txt`/`manifest.json`, and requires clean `dist/` between runs
- [x] **FR-017 scoped correctly**: Changed from "exactly one runtime dependency" to "no new runtime deps introduced by this refactor"
- [x] **Automated regression defined**: FR-018 specifies Playwright screenshot diffs at 3 viewports x 3 states + reduced-motion variant
- [x] **Trigger safety invariant**: FR-008 enforces `disabled` + `pointer-events: none` until nav module init — deterministic, not dependent on loading screen z-index

## Second Review Hardening (2026-03-02)

The following issues were identified during second review and resolved:

- [x] **FR-009 chunk assertion robustness**: Changed from brittle "exactly 2 JS files" count to explicit pattern matching (`vendor-*.js` + `index-*.js` + no additional entry chunks). Allows legitimate non-entry JS (runtime helpers, polyfills) without false failures
- [x] **FR-018 Playwright threshold realism**: Replaced "zero-pixel diff" with bounded threshold (0.1% max diff ratio). Added mandatory deterministic test environment (pinned browser, OS image, fonts, headless GPU flags). Absolute zero is unachievable cross-platform
- [x] **FR-002 `html` background gap**: Added explicit `html, body { background: #000; }` to critical inline CSS — prevents flash through `html` element's default white background. Added font strategy clause: system fonts only, no webfonts, no FOIT/FOUT risk
- [x] **FR-015 determinism gate whitelisting**: Changed from blacklist approach (exclude `*.map`, `manifest.json`) to whitelist approach (compare ONLY `dist/index.html` + `dist/assets/*.js` + `dist/assets/*.css`). Immune to unpredictable extra artifacts across build tool versions
- [x] **FR-008 accessibility clause**: Explicit statement that `disabled` on native `<button>` prevents Tab focus (not just click), so keyboard users cannot reach a dead element. No `aria-disabled` needed since `disabled` natively communicates state to assistive technology

## vNext Merge (2026-03-02)

The following improvements from the user's vNext rewrite were adopted, and governance sections were restored:

- [x] **FR-009 HTML reference parsing**: Chunk gate asserts `index.html` references exactly two scripts by pattern, not by counting files in `dist/assets/`. Unreferenced helper chunks allowed
- [x] **FR-015 reference validation**: Determinism gate parses `dist-second/index.html` and asserts every referenced `/assets/*` file exists in the compared whitelist set — catches hidden referenced assets
- [x] **FR-018 condition-based capture + animation freeze**: Playwright snapshots use DOM condition checks (no `sleep()`), and a test-only flag freezes RAF/CSS animations for deterministic capture
- [x] **FR-005 build enforcement**: `backdrop-filter` ban is now CI-enforced (fail build if present), not just documented
- [x] **FR-006 webfont CI enforcement**: Any `@font-face` or external font URL must fail CI, not just violate convention
- [x] **FR-008 tabindex prohibition**: Explicit ban on `tabindex` on wrapper elements around the nav trigger
- [x] **Governance sections restored**: Expert Review Panel, Risk Assessment, Edge Cases, Key Entities, Assumptions, Constitution Refs, Files Changed with line estimates — all merged back from pre-vNext spec

## Third Review Hardening (2026-03-02)

The following internal inconsistencies and underspecifications were identified and resolved:

- [x] **Render-blocking vs "immediate first paint" inconsistency**: FR-003 render-blocking `<link>` delays first paint on cold cache, contradicting SC-001's "immediately" claim. Resolved: SC-001 and US1 now explicitly state first paint is always correct (black + green) but may be delayed ~20–80ms on cold cache. FR-003 includes an explicit note acknowledging and accepting this trade-off vs nav FOUC
- [x] **FR-015 wildcard `assets/*.css` nondeterminism**: Hardcoded `*.css` glob could flake if Vite emits multiple CSS files or changes ordering. Resolved: compared set is now derived from parsing `index.html` references, not hardcoded globs. Any referenced asset is automatically included
- [x] **FR-009 filename assumptions fragile**: Requiring `vendor-*.js` + `index-*.js` patterns assumes `manualChunks` naming is stable forever. Resolved: primary invariant is "exactly two `/assets/*.js` `<script>` tags in HTML." Pattern names are a secondary MAY-assert check, not the gate
- [x] **Risk #4 mitigation not guaranteed**: Relying on `nav.js` not matching `index*.js` glob assumes the glob never changes. Resolved: FR-014 now requires a build-time assertion that the obfuscator's input file set is exactly the expected app chunk — any unexpected file fails the build. Added edge case for glob config changes
- [x] **FR-018 animation-freeze production footgun**: "Test-only flag" was unspecified in injection mechanism. Resolved: explicitly requires Playwright-injected script (`page.addInitScript`), zero application source code changes, cannot ship to production
- [x] **FR-008 `disabled` → enabled accessibility gap**: Spec covered disabled state but not the enabled transition. Resolved: FR-008 and US2 now explicitly require trigger is keyboard-reachable and activatable once enabled, and that the enable transition does not steal, trap, or lose focus
- [x] **SC-008 header verification underspecified**: "Served with immutable caching headers" was an untestable assumption. Resolved: SC-008 now requires CI assertion that `_headers` contains `Cache-Control: public, max-age=31536000, immutable` for `/assets/*`
- [x] **FR-013 no concrete pass/fail**: "Renders identically with HMR" was not testable. Resolved: FR-013 now specifies a scripted dev check — start server, assert HTTP 200 + no JS errors, apply CSS edit, assert reflected without navigation event

## Fourth Review Hardening (2026-03-02)

The following precision and enforceability gaps were identified and resolved:

- [x] **SC-008 `_headers` file check weaker than deployed response**: Asserting file content doesn't catch Cloudflare Pages runtime drift, path mismatches, or overrides. Resolved: SC-008 now requires two-tier verification — pre-deploy `_headers` file assertion AND post-deploy `curl -I` against actual `/assets/*.css` URL. New edge case added for caching drift. New Risk #9 for Cloudflare Pages caching header drift
- [x] **FR-014 obfuscator assertion lacks extraction method**: "Expected app chunk" was undefined — teams would implement a brittle filename heuristic. Resolved: FR-014 now specifies a 4-step contract: parse `dist/index.html` (same HTML parse as FR-009/FR-015), identify the non-vendor script, resolve to file path, assert obfuscator input set matches exactly. HTML is the single source of truth
- [x] **FR-013 HMR check ambiguous on soft reloads**: Some HMR implementations trigger soft reloads that look like success. Resolved: FR-013 pass/fail now requires: register `beforeunload`/`unload` listeners, apply CSS edit, assert computed style changes AND neither `beforeunload`/`unload` fired AND no `window.location` change. Soft reloads that fire unload events are caught
- [x] **SC-001 cold-cache timing not CI-testable**: "~20–80ms" was encoded as if CI-enforceable. Resolved: timing removed from SC-001 and US1 acceptance. Hard requirement is only "no FOUC/FOIT/FOUT." Timing retained as non-binding context in FR-003 note and expert panel table only
- [x] **FR-015 HTML parser contract underspecified**: "Parse HTML" could yield inconsistent compare sets across implementations. Resolved: FR-015 now specifies strict extraction contract — `src` from `<script>`, `href` from `<link rel="stylesheet">`, filter to `/assets/*`, sort lexicographically, reject duplicates/malformed. Both builds must produce identical reference sets before byte comparison

## Notes

- All items pass validation. Spec is ready for `/speckit.clarify` or `/speckit.plan`.
- The spec contains 18 functional requirements (FR-001 through FR-018), 9 success criteria (SC-001 through SC-009), 9 assessed risks, and 7 edge cases.
- Expert panel disagreement on nav IIFE strategy is fully resolved with a concrete invariant that satisfies all parties.
- Five rounds of review have hardened: trigger safety (click + focus + accessibility + tabindex + enabled transition), FOUC prevention (html + body + font strategy + render-blocking with accepted cold-cache delay as non-binding context), build assertions (HTML reference parsing as single source of truth for chunk gate + obfuscator assertion + determinism gate), regression testing (condition-based capture + Playwright-injected animation freeze + bounded threshold), determinism gate (strict parser contract: `<script src>` + `<link rel="stylesheet" href>` → filter `/assets/*` → sort → dedupe → symmetric compare), HMR verification (no unload/beforeunload + computed style change), and caching verification (pre-deploy `_headers` + post-deploy `curl -I`).
