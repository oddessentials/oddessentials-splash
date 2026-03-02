# Research: Interactive Nav Traffic Light Buttons & Version/Slogan Footer

**Feature**: 001-nav-traffic-lights
**Date**: 2026-03-02
**Status**: Complete — all unknowns resolved by 5-specialist expert panel

## R-001: Three-State Panel Transition Strategy

**Decision**: Opacity-dip with instant layout change (no animated sizing)

**Rationale**: FR-011 bans animating width/height/top/left/margin/padding. The only compositor-safe approach to go from a fixed-position floating card to a full-viewport panel is to:
1. Fade opacity to 0 (~150ms CSS transition)
2. Swap CSS class at opacity=0 to instantly change all layout properties
3. Fade opacity back to 1 (~150ms CSS transition)

This keeps all transitions compositor-friendly (opacity + border-radius only). The JS choreography uses `transitionend` events to synchronize the two phases.

**Alternatives considered**:
- Animated `transform: scale()` from card to viewport — rejected because the card is positioned bottom-right (not centered), so scaling would expand from the wrong origin and look unnatural.
- CSS `clip-path` animation — rejected because `clip-path` triggers compositor layers but can cause subpixel rendering issues and is not in the spec's allowed properties.
- `<dialog>` element with `showModal()` — rejected because it would require a separate DOM element and the spec requires augmenting the existing `<nav>` panel.

## R-002: WebGL Render Throttle Mechanism

**Decision**: Timestamp-gating inside the existing requestAnimationFrame loop

**Rationale**: Keep `requestAnimationFrame` firing at native rate (60fps). Inside the `animate()` function, check `performance.now() - lastRenderTime < 250` and skip the render body when gated. This:
- Preserves the existing `cancelAnimationFrame(rafId)` cleanup pattern
- Guarantees sub-frame resume latency (next rAF tick renders immediately when gate is lifted)
- Avoids the complexity of switching between rAF and setTimeout scheduling

**Alternatives considered**:
- `setTimeout(animate, 250)` replacing `requestAnimationFrame` — rejected because it adds up to 250ms resume latency and requires changing cleanup from `cancelAnimationFrame` to `clearTimeout`.
- Completely pausing the render loop (`cancelAnimationFrame`) — rejected because resuming requires re-triggering `requestAnimationFrame` and the EffectComposer's internal clock would accumulate a large delta, potentially causing a visual pop.

**Implementation detail**: The `THREE.Clock.getElapsedTime()` at main.js line 351 accumulates wall-clock time continuously regardless of render frequency. All time-dependent expressions (shader `sin(time*3.)`, `reveal`, `rotation`) are continuous/periodic/clamped — no time-jump on resume. The EffectComposer's `UnrealBloomPass` is purely spatial (not temporal) — no stale-state risk from skipped frames.

## R-003: CustomEvent Communication Contract

**Decision**: `nav-state-change` event on `document` with payload `{ detail: { state: 'closed' | 'normal' | 'maximized' } }`

**Rationale**: Custom DOM events provide clean decoupling between nav.js (dispatcher) and main.js (listener). No shared globals, no module exports. The event name `nav-state-change` has zero conflicts — grep confirmed no existing CustomEvent usage in the codebase.

**Alternatives considered**:
- Shared global variable (`window.__NAV_STATE__`) — rejected by FR-016 which explicitly bans shared globals.
- Module export from nav.js — rejected because nav.js is a side-effect module per the 003-modularize-index contract. Adding exports would break the contract.
- MutationObserver watching for CSS class changes — rejected as unnecessarily complex and fragile.

**Registration**: main.js registers the listener using the existing `AbortController` `add()` helper (line 314) for automatic cleanup on page unload.

## R-004: Focus Trap Pattern

**Decision**: Standard keydown Tab-wrapping handler on the panel element

**Rationale**: When maximized, intercept `keydown` for Tab/Shift+Tab. Query focusable elements dynamically with `panel.querySelectorAll('button:not([disabled]), a[href]')`. On Tab at last element, move focus to first. On Shift+Tab at first element, move focus to last.

**Alternatives considered**:
- Third-party focus trap library (focus-trap) — rejected by SC-007 (zero new runtime dependencies) and Constitution §VIII (single runtime dependency limit).
- `inert` attribute on elements outside the panel — rejected because browser support is good but the approach is coarser than needed for a simple panel.
- `focusin` event handler on `document` to force focus back inside panel — considered as supplementary (for assistive technology edge cases) but the primary mechanism is Tab interception.

## R-005: Vite HTML Transform for Version Injection

**Decision**: Custom Vite plugin with `transformIndexHtml` hook reading package.json via `readFileSync`

**Rationale**: Produces pure static HTML with zero runtime JS cost. The `%APP_VERSION%` placeholder in index.html is replaced at build time. Works in both `vite dev` (reads local package.json) and `vite build` (reads CI-bumped package.json after semantic-release).

**Alternatives considered**:
- `import.meta.env.VITE_APP_VERSION` with `define` in Vite config — rejected because the version would be embedded in the JS bundle, subject to obfuscation, and requires runtime DOM manipulation.
- Post-build `sed` replacement in CI — rejected because it couples CI to HTML structure and bypasses Vite's plugin system.
- `process.env` injection via Vite `define` — rejected for same reasons as import.meta.env.

**ESM compatibility**: `readFileSync` from `'fs'` is fully ESM-compatible. The project is ESM-native (`"type": "module"` in package.json). The config file is `.mts` (TypeScript ESM), processed natively by Vite 7.

## R-006: CI Pipeline Rebuild Placement

**Decision**: Rebuild step gated on `new_release_published == 'true'`, placed between semantic-release and Discord notification

**Rationale**: The validation build (step 4) catches errors before any release. Semantic-release (step 12) bumps `package.json` on the local filesystem. The rebuild reads the correct bumped version and produces `dist/` for deployment.

**Key detail**: Existing CI assertions (chunk structure, headers, determinism, lint bans, Playwright) run only on the validation build and are NOT re-run after the rebuild. The rebuild only changes the HTML version string — JS/CSS chunks are byte-identical because the version string is in HTML only (not in JS bundles).

**Alternatives considered**:
- Moving the build to after semantic-release (eliminating double-build) — rejected because it sacrifices the "build must succeed before release" safety guarantee.
- Post-build `sed` injection of version into `dist/index.html` — rejected for fragility and coupling to HTML structure.

## R-007: ARIA Role Switching Strategy

**Decision**: Dynamically toggle `role`, `aria-modal`, and `aria-label` on the `<nav>` element via JavaScript

**Rationale**: WAI-ARIA 1.2 permits overriding native semantics via explicit `role` attribute. Setting `role="dialog"` on `<nav>` is valid and supported by all major screen readers (NVDA, JAWS, VoiceOver).

**State mapping**:
| Panel State | role | aria-modal | aria-label |
|-------------|------|------------|------------|
| closed | navigation | (absent) | Main navigation |
| normal | navigation | (absent) | Main navigation |
| maximized | dialog | true | Navigation panel — maximized |

**Alternatives considered**:
- Wrapping `<nav>` in a separate `<div role="dialog">` that appears only when maximized — rejected for adding DOM complexity and breaking the existing panel animation model.
- Using `<dialog>` element with `showModal()` — rejected because it would require duplicating the panel content into a dialog element.

## R-008: Scanline Overlay Border-Radius Fix

**Decision**: Change `.nav-panel::after { border-radius: 14px }` to `border-radius: inherit`

**Rationale**: The `::after` pseudo-element has its own `border-radius: 14px` declaration (styles.css line 338). In maximized state the panel has `border-radius: 0`, but the pseudo retains 14px, creating a visible artifact (scanlines with rounded corners inside a rectangular panel). Using `inherit` makes the pseudo automatically track the parent's border-radius in all states.

**Alternatives considered**:
- Adding `.nav-panel.maximized::after { border-radius: 0 }` — rejected because `inherit` is a single change that works for all current and future states.

## R-009: Hidden Spacer Dots Handling

**Decision**: Keep spacer group as `<span>` elements, add `aria-hidden="true"` to the spacer container

**Rationale**: The second `.nav-header-dots` group (index.html line 133, `style="visibility:hidden"`) is a flexbox spacer for centering the title. Only the first group becomes interactive `<button>` elements. The spacer must remain inert to prevent keyboard users from tabbing into invisible buttons and screen readers from announcing them.

**Alternatives considered**:
- Removing the spacer entirely and using CSS `flex: 1` + `text-align: center` on the title — viable but changes the centering behavior and is a separate refactor concern.
- Keeping spacer as-is (visibility:hidden) — insufficient because `visibility:hidden` doesn't remove elements from tab order or accessibility tree when they become `<button>` elements. Since the spacer stays as `<span>` elements (not buttons), this concern only applies if CSS selectors inadvertently style them. Adding `aria-hidden` is defensive.

## R-010: Transition Guard Timing Strategy

**Decision**: Use `transitionend` events on the `opacity` property instead of a fixed timeout

**Rationale**: The original spec mentioned "0.3s transitions" but the actual CSS uses 0.5s for transform and 0.35s for opacity. A fixed timeout would either release too early (allowing jank) or too late (feeling sluggish). `transitionend` automatically adapts to:
- The actual CSS transition duration
- Reduced motion overrides (where duration is 0.01ms)
- Any future timing adjustments

**Implementation**: Set `transitioning = true` flag on state change. Listen for `transitionend` event filtered to `propertyName === 'opacity'` on the panel element. Clear flag on receipt. Reject all state-change requests while `transitioning` is true.

**Alternatives considered**:
- CSS custom property for duration + `getComputedStyle` read — rejected for unnecessary coupling between CSS and JS.
- Fixed timeout matching longest CSS transition (500ms) — functional but fragile; requires manual sync when CSS timing changes.
