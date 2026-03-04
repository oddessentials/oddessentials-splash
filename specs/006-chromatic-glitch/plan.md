# Implementation Plan: Chromatic Glitch Corruption Effect

**Branch**: `006-chromatic-glitch` | **Date**: 2026-03-04 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `/specs/006-chromatic-glitch/spec.md`

## Summary

Add a chromatic glitch art element to the splash page — a small visual corruption cluster in the upper-right viewport that responds to hover (localized chromatic aberration), hold (progressive canvas-wide explosion), and keyboard (backtick key). Three-layer rendering architecture: CSS/DOM for dormant state, 2D canvas overlay for hover enhancement, Three.js ShaderPass for the full-canvas explosion. Hold-to-activate on all devices (1.8s threshold), navigates to a configurable destination URL. Bidirectional interaction suppression with existing cube and nav panel via CustomEvents.

## Technical Context

**Language/Version**: JavaScript ES Modules, Node.js >=18
**Primary Dependencies**: Three.js 0.181.x (sole runtime dep); Vite 7, Terser 5, javascript-obfuscator 4.1.x (dev)
**Storage**: N/A (static site, no data persistence)
**Testing**: No automated test infrastructure (manual testing per quickstart.md)
**Target Platform**: Modern browsers — Chrome 86+, Firefox 85+, Safari 15.4+, Edge 86+
**Project Type**: Static web application (single-page splash page with WebGL)
**Performance Goals**: 60 FPS sustained desktop, 30 FPS minimum mobile floor. Dormant state: near-zero GPU cost. Explosion: brief (~1.5s) full-screen pass acceptable.
**Constraints**: Zero new runtime dependencies, app chunk <=25KB, vendor chunk <=550KB, canvas-only chromatic effects (no DOM color palette violations)
**Scale/Scope**: Single-page static site, ~5 source files total (1 new, 4 modified)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Section | Principle | Status | Notes |
|---------|-----------|--------|-------|
| **I. Deterministic Pipeline** | Fixed seed, sequential stages, 2 JS chunks | PASS | New module auto-bundles into app chunk. ShaderPass added to vendor manualChunks. Still exactly 2 JS chunks. |
| **II. Terminal Aesthetic** | Color palette, monospace only, ASCII aesthetic | PASS | Dormant glitch uses white-on-black (palette compliant). Chromatic RGB colors are canvas-only (WebGL), not DOM. No new fonts. Glitch art fits terminal corruption aesthetic. |
| **III. Animation & Performance** | 60 FPS, compositor-friendly, time-based, no backdrop-filter | PASS | Dormant flicker: CSS `opacity` animation (compositor-friendly). Hover: 2D canvas (no CSS filter on large elements). Explosion: ShaderPass `enabled=false` when idle — zero per-frame cost. Time-based throughout. |
| **IV. WebGL Rendering** | EffectComposer pipeline, uniform-driven, pass ordering | PASS | ChromaticGlitchPass inserted after UnrealBloomPass via `glitch-pass-register` event (main.js retains exclusive composer ownership). All visual parameters are uniforms. Pass disabled when not in use. |
| **V. Resource Lifecycle** | AbortController, 1:1 dispose, cleanup on pagehide | PASS | New module uses AbortController pattern. ShaderPass + render target disposed in cleanup. Hover canvas RAF cancelled on leave. |
| **VI. Bundle Budgets** | Vendor <=550KB, App <=25KB, HTML <=30KB | PASS (monitor) | ShaderPass adds ~2-3KB to vendor. New glitch module adds estimated 200-400 lines (~3-6KB minified) to app. Must monitor 25KB app budget during implementation. |
| **VII. Device-Adaptive** | Feature detection, tiered rendering, haptic feedback | PASS | Mobile: simplified explosion (FR-024). Touch target 44x44px. `isMobile` detection reused. Haptic on hold-complete/explosion-trigger: `navigator.vibrate?.([60, 50, 100])` per FR-025. No hover-start or mid-hold haptic (not significant state transitions). Haptic unaffected by `prefers-reduced-motion`. |
| **VIII. Code Organization** | <=800 lines, CustomEvent communication, naming conventions | PASS | New `src/glitch.js` as separate module. Four new CustomEvents fully documented in contracts/glitch-events.md: `glitch-state-change`, `cube-state-change`, `composer-ready` (signal only), `glitch-pass-register` (pass handoff). Two-event handshake for ShaderPass registration keeps EffectComposer exclusively in main.js per §VIII "no shared state objects." camelCase functions, UPPER_SNAKE_CASE constants. |
| **X. Accessibility** | WCAG 2.2 AA, ARIA labels, modifier guard, reduced motion | PASS | `aria-label` on glitch element. Backtick is NOT a modifier key — no conflict with the modifier guard principle. WCAG 2.3.1 flicker rate enforced (<3Hz). Reduced motion: static dormant, simplified hover, quick flash for explosion. |
| **XI. Feature Governance** | Full specify lifecycle, expert review gates | PASS | 5-specialist expert panel review completed. Full lifecycle: Constitution → Spec → Clarify → Plan → Tasks. |
| **XII. Security** | External links policy, CSP-friendly | PASS | Navigation via `window.location.href` (not a link element). Destination URL hardcoded in source, not user-configurable at runtime. |

**Gate result**: PASS — all principles satisfied. Monitor app chunk size budget during implementation (risk noted in spec Risk Assessment).

## Project Structure

### Documentation (this feature)

```text
specs/006-chromatic-glitch/
├── plan.md              # This file
├── spec.md              # Feature specification
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output
│   └── glitch-events.md # CustomEvent contract (2 new events + 2 keyboard actions)
├── checklists/
│   └── requirements.md  # Spec quality checklist
└── tasks.md             # Phase 2 output (via /speckit.tasks)
```

### Source Code (repository root)

```text
src/
├── glitch.js            # NEW: Glitch module (state machine, DOM, hover canvas, ShaderPass, events)
├── main.js              # MODIFIED: Import glitch.js, dispatch cube-state-change, consume glitch-state-change
├── keyboard.js          # MODIFIED: Backtick hold handler, LEGEND_CUBE update, consume glitch-state-change
├── nav.js               # UNCHANGED
└── styles.css           # MODIFIED: .glitch-container, .glitch-pixel, .glitch-canvas, reduced-motion

index.html               # MODIFIED: Add glitch container div with aria-label
vite.config.mts          # MODIFIED: Add ShaderPass to manualChunks.vendor
```

**Structure Decision**: New `src/glitch.js` module follows the existing flat `src/` pattern established by nav.js and keyboard.js. It's a side-effect-only script with no exports, imported from main.js. The three-layer architecture (CSS + 2D canvas + ShaderPass) is all contained within this single module. This is the cleanest separation — the glitch module owns its own DOM elements, canvas, and shader pass. It communicates with other modules exclusively through CustomEvents on `document`.

## Constitution Check — Post-Design Re-evaluation

*Re-check after Phase 1 design artifacts are complete.*

| Section | Principle | Status | Post-Design Notes |
|---------|-----------|--------|-------------------|
| **I. Deterministic Pipeline** | Fixed seed, sequential stages, 2 JS chunks | PASS | Confirmed: ShaderPass added to vendor manualChunks in vite.config.mts. Chunk count unchanged. |
| **II. Terminal Aesthetic** | Color palette, monospace, ASCII | PASS | Confirmed: data-model.md defines CSS classes using existing palette tokens only. Glitch pixels use `--white-bright` on black. Chromatic RGB in WebGL canvas only. |
| **III. Animation & Performance** | 60 FPS, compositor-friendly, time-based | PASS | Confirmed: research.md R-003 documents CSS opacity animation (compositor-friendly). R-006 documents time-based hold progression. ShaderPass `enabled=false` eliminates idle-state GPU cost. |
| **IV. WebGL Rendering** | EffectComposer, uniform-driven | PASS | Confirmed: research.md R-002 documents 6 uniforms driving the ShaderPass. Pass registered via `glitch-pass-register` event, inserted after UnrealBloomPass by main.js (exclusive composer ownership). |
| **V. Resource Lifecycle** | AbortController, 1:1 dispose | PASS | Confirmed: data-model.md documents full cleanup table — AbortController for listeners, `pass.dispose()` for ShaderPass, `cancelAnimationFrame` for hover RAF. |
| **VI. Bundle Budgets** | Vendor <=550KB, App <=25KB | PASS (monitor) | Confirmed: research.md R-002 estimates +2-3KB vendor (ShaderPass). App chunk estimate 3-6KB minified. Must validate during implementation. |
| **VII. Device-Adaptive** | Tiered rendering | PASS | Confirmed: FR-024 in spec mandates simplified mobile explosion. data-model.md references `isMobile` for tier detection. FR-025 mandates haptic on hold-complete/explosion-trigger via `navigator.vibrate?.([60, 50, 100])`. |
| **VIII. Code Organization** | <=800 lines, CustomEvents | PASS | Confirmed: contracts/glitch-events.md fully documents event names, payload shapes, dispatchers, and consumers for 4 new events (`glitch-state-change`, `cube-state-change`, `composer-ready`, `glitch-pass-register`) and 2 new keyboard actions. Two-event handshake for ShaderPass registration avoids sharing mutable EffectComposer reference. Estimated 200-400 lines for glitch.js, well under 800. |
| **X. Accessibility** | WCAG 2.2 AA, ARIA, modifier guard | PASS | Confirmed: data-model.md documents `aria-label` on glitch container. Backtick (`e.code === 'Backquote'`) is a standard key, not a modifier — does not conflict with the `!e.shiftKey` modifier guard. WCAG 2.3.1 flicker compliance verified in research.md R-003. |
| **XI. Feature Governance** | Full lifecycle | PASS | Confirmed: all Phase 0-1 artifacts generated (research.md, data-model.md, contracts/glitch-events.md, quickstart.md). Ready for Phase 2 (/speckit.tasks). |
| **XII. Security** | External link policy | PASS | Confirmed: navigation uses `window.location.href`, not `<a>` element. No external link policy concern — this is a page-level redirect, not a link click. |

**Post-design gate result**: PASS — no new violations introduced by design artifacts. All principles remain satisfied.

## Complexity Tracking

> No constitutional deviations required. All design decisions comply with existing principles.

| Concern | Resolution | Notes |
|---------|------------|-------|
| ShaderPass object shared between glitch.js (creator/controller) and EffectComposer in main.js (renderer) | Resolved via two-event handshake: `composer-ready` (signal, no ref) + `glitch-pass-register` (pass handoff). EffectComposer stays in main.js exclusively. The pass object is shared by design — Three.js passes are created by consumers and rendered by the composer. glitch.js controls `pass.enabled` and `pass.uniforms`; main.js never accesses the pass after `insertPass()`. | Not a §VIII violation — pass lifecycle is the standard Three.js pattern, not application shared state. |
