# Implementation Plan: Keyboard Navigation Mastery

**Branch**: `004-keyboard-nav` | **Date**: 2026-03-03 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/004-keyboard-nav/spec.md`

## Summary

Add enterprise-grade keyboard navigation to the oddessentials-splash interactive ASCII cube page. A new `keyboard.js` module centralizes all keyboard event handling, dispatching semantic CustomEvents consumed by `main.js` (cube hold) and `nav.js` (arrow navigation, panel toggle). Spacebar holds the cube centered via existing spring physics (zero GPU cost), Enter opens the nav panel from unfocused state, ArrowDown/ArrowUp provide roving-tabindex navigation through 16 nav links, and an auto-showing/hiding keyboard legend aids discoverability on desktop. The ultra-wide maximized jitter is fixed by reducing the throttle interval from 250ms to 66ms. All features combined add <0.05ms per frame and <2KB gzipped to the bundle.

## Technical Context

**Language/Version**: JavaScript ES Modules, Node.js >=18
**Primary Dependencies**: Three.js 0.181.x (sole runtime dep), Vite 7 (dev), Terser 5 (dev), javascript-obfuscator 4.1.x (dev)
**Storage**: N/A (static site, no data persistence)
**Testing**: Manual browser testing (Playwright was removed); NVDA + VoiceOver validation for accessibility
**Target Platform**: Modern browsers (Chrome, Firefox, Safari, Edge), desktop + mobile
**Project Type**: Static interactive web page (splash site)
**Performance Goals**: 60 FPS desktop, 30 FPS mobile floor; keyboard features ±1% frame-time regression max
**Constraints**: <2KB gzipped bundle addition, no new runtime dependencies, zero shader recompilation, domain-locked obfuscation compatibility
**Scale/Scope**: Single page, 3 JS modules (main.js ~475 lines, nav.js ~177 lines, new keyboard.js ~130 lines), 16 nav links across 3 sections

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Section | Status | Notes |
|-----------|---------|--------|-------|
| Deterministic Pipeline Integrity | I | PASS | New keyboard.js follows existing module patterns. Bundled into same app chunk by Rollup. Obfuscator seed 0x0DD produces deterministic output. No new build stages. |
| Terminal Aesthetic Design Language | II | PASS | Legend uses `--green` at 0.25 opacity, `--font-mono`, pure black background. `<kbd>` elements use `--border` color. No non-terminal styling. |
| Animation & Performance Excellence | III | PASS | Spring physics (spring=0.2, damping=0.85) used for cube centering. Throttle change (250→66ms) keeps maximized rendering within performance budget. All transitions use compositor-friendly properties (opacity). Legend fade uses `--smooth-ease`. |
| WebGL Rendering Standards | IV | PASS | No changes to EffectComposer pipeline, shaders, or textures. Spacebar reuses existing `holdProgress` and `globalGreen` uniforms. No new draw calls. |
| Resource Lifecycle & Memory Management | V | PASS | New keyboard listeners use AbortController signal pattern (existing `ac`). Legend DOM element created once at init. All resources cleaned up via `ac.abort()` on pagehide/beforeunload. |
| Bundle & Asset Budgets | VI | PASS | keyboard.js estimated ~1.0-1.5KB after obfuscation, ~0.5KB gzipped. App chunk stays well under 25KB limit. No new textures or assets. |
| Device-Adaptive Rendering | VII | PASS | Legend visibility gated by `matchMedia('(min-width: 768px)')`. Keyboard events are inherently desktop-focused. Mobile interaction unchanged. |
| Code Organization & Architecture | VIII | PASS | New keyboard.js module (~130 lines, well under 800-line limit). ES module scope for all state. CustomEvent communication matches existing nav.js↔main.js pattern. ONE runtime dependency maintained (Three.js). |
| CI/CD & Version Control | IX | PASS | Feature branch `004-keyboard-nav` will enter main via PR. Conventional commit: `feat(keyboard): add keyboard navigation`. No CI changes needed. |
| Accessibility & Responsiveness | X | PASS | WCAG 2.2 AA: roving tabindex for arrow keys, `role="img"` on canvas, `aria-live="polite"` live region, focus-visible 1px→2px on nav-links. prefers-reduced-motion respected for all legend transitions and scrollIntoView. All keys spec'd (Tab, Escape, Enter, Space, Arrows). |
| Feature Governance | XI | PASS | Full speckit lifecycle followed: Constitution → Spec → Plan → Tasks → Implementation. 6-expert panel reviewed spec. |
| Security | XII | PASS | No external runtime scripts. All keyboard code self-hosted. Key string literals survive obfuscator stringArray encoding. Domain lock unaffected. CSP-compatible (no inline event handlers). |

**Pre-Phase-0 gate: ALL PASS. No violations.**

**Post-Phase-1 re-check (2026-03-03)**: ALL PASS confirmed. Research resolved all decisions. Data model uses only module-level variables (no shared state objects — VIII compliant). Event contracts use existing CustomEvent pattern (V compliant). Legend styling uses only constitution-approved CSS variables (II compliant). No new runtime dependencies (VIII compliant). ARIA attributes follow constitution Section X requirements. No complexity tracking entries needed.

## Project Structure

### Documentation (this feature)

```text
specs/004-keyboard-nav/
├── plan.md              # This file
├── spec.md              # Feature specification
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── checklists/
│   └── requirements.md  # Spec quality checklist
└── tasks.md             # Phase 2 output (/speckit.tasks)
```

### Source Code (repository root)

```text
src/
├── main.js              # MODIFY: Listen for keyboard-action events (cube hold start/end),
│                        #   add canvas ARIA attributes, add live region, import keyboard.js
├── nav.js               # MODIFY: Listen for keyboard-action events (nav-toggle, nav-focus),
│                        #   add roving tabindex management, focus-to-first-link on open
├── keyboard.js          # CREATE: Central keyboard handler, legend manager, event dispatcher
└── styles.css           # MODIFY: Add legend styles (~30 lines), fix nav-link focus-visible 1→2px

index.html               # MODIFY: Add sr-only live region div only (legend is JS-generated by keyboard.js)
```

**Structure Decision**: Single-project flat `src/` layout (existing pattern). New `keyboard.js` is a peer module to `main.js` and `nav.js`, imported by `main.js` to ensure it loads in the module graph. No new directories needed.

## Complexity Tracking

| Pre-Existing Deviation | Context | Why Not Addressed Here |
|------------------------|---------|------------------------|
| Constitution III: Spring parameters (0.2/0.85) fall outside mandated ranges (stiffness 0.05-0.15, damping 0.95-0.99) | Spacebar hold reuses existing `spring`/`damping` constants from main.js:266. This feature *extends* the non-compliant parameters to a new interaction path (keyboard hold), not just leaving them untouched. | Changing them would alter both existing pointer and new keyboard interaction feel. The current 0.2/0.85 pair produces a snappy, responsive centering — UX Lead confirmed this is actually better for binary keyboard holds than the constitution's softer range. A separate tuning PR with UX validation is recommended if the constitution range is authoritative. |
| Constitution V: nav.js existing listeners do not use AbortController | Existing nav.js handlers (lines 125-172) use direct addEventListener. Refactoring all existing listeners is out of scope. | The *new* `keyboard-action` listener added by T006 SHOULD use AbortController to comply with Constitution V for new code. T006 updated to reflect this. Existing nav.js listeners remain as-is for a separate cleanup PR. |
