# Implementation Plan: Optimize Keyboard Navigation

**Branch**: `005-optimize-keyboard-nav` | **Date**: 2026-03-03 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `/specs/005-optimize-keyboard-nav/spec.md`

## Summary

Optimize keyboard navigation by fixing two critical interaction bugs: (1) spacebar cube-hold is blocked when the nav trigger button has focus — fixed by inverting the focus guard from an allowlist (`activeElement === body`) to a blocklist (`!panel.contains(activeElement)`); (2) inconsistent first-link focus placement after keyboard-initiated menu open — fixed by replacing `requestAnimationFrame` deferral with `transitionend` listener + safety timeout, guarded by `activeNavIndex === -1` and `:focus-visible` input modality detection.

## Technical Context

**Language/Version**: JavaScript ES Modules, Node.js >=18
**Primary Dependencies**: Three.js 0.181.x (sole runtime dep); Vite 7, Terser 5, javascript-obfuscator 4.1.x (dev)
**Storage**: N/A (static site, no data persistence)
**Testing**: No automated test infrastructure (tests/ directory is empty — systemic risk, out of scope for this feature)
**Target Platform**: Modern browsers — Chrome 86+, Firefox 85+, Safari 15.4+, Edge 86+ (matches `:focus-visible` and ES Module support)
**Project Type**: Static web application (single-page splash page with WebGL)
**Performance Goals**: 60 FPS sustained desktop, 30 FPS minimum mobile floor
**Constraints**: Zero new runtime dependencies, ±1% steady-state frame budget impact, zero build output changes beyond modified source files
**Scale/Scope**: Single-page static site, ~4 source files total, 2 files modified

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Section | Principle | Status | Notes |
|---------|-----------|--------|-------|
| **II. Terminal Aesthetic** | All UI elements must conform to terminal design language | PASS | No UI/visual changes. Focus outlines already exist in terminal green. Legend content unchanged. |
| **III. Animation & Performance** | 60 FPS sustained, compositor-friendly properties only | PASS | Zero steady-state per-frame cost. One-time `focus()` forced layout ~0.5ms (3% of one frame). No new animations. `transitionend` listener uses existing opacity transition. |
| **V. Resource Lifecycle** | Event listeners use AbortController, deterministic cleanup | PASS | New `transitionend` listener cleaned up in `closePanel()`. Safety timeout cleared on close. Existing AbortController pattern preserved for `pagehide` cleanup. |
| **VIII. Code Organization** | Source files ≤800 lines, no new runtime deps | PASS | keyboard.js: 179→~189 lines. nav.js: 263→~280 lines. Both well under 800-line limit. Zero new dependencies. No new files. |
| **X. Accessibility** | WCAG 2.2 AA, visible focus indicators, keyboard navigation | PASS (with gate) | Space override deviates from APG Button Pattern (informative, not normative). Enter still activates trigger. Auto-focus first link follows APG Disclosure Pattern. **Gate: FR-017 mandatory NVDA/VoiceOver validation before release.** |
| **XI. Feature Governance** | Full specify lifecycle, expert review gates | PASS | 6-specialist expert panel review completed. Full lifecycle: Constitution Check → Spec → Plan → Tasks. |

**Gate result**: PASS — all principles satisfied. One manual gate (FR-017: assistive technology validation) required before release.

## Project Structure

### Documentation (this feature)

```text
specs/005-optimize-keyboard-nav/
├── plan.md              # This file
├── spec.md              # Feature specification
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output
│   └── keyboard-events-v2.md
├── checklists/
│   └── requirements.md  # Spec quality checklist
└── tasks.md             # Phase 2 output (via /speckit.tasks)
```

### Source Code (repository root)

```text
src/
├── keyboard.js          # MODIFIED: Invert Space guard, update nav-toggle dispatch
├── nav.js               # MODIFIED: Add :focus-visible detection, transitionend auto-focus, cleanup
├── main.js              # UNCHANGED: space-hold-start/end consumers unaffected
└── styles.css           # UNCHANGED: focus-visible styles already exist
```

**Structure Decision**: Existing flat `src/` structure is maintained. No new source files needed. Changes are contained to `keyboard.js` and `nav.js` — the two modules that own the keyboard dispatch and nav focus management responsibilities respectively. The keyboard events contract document is updated as a new version alongside the original.

## Constitution Check — Post-Design Re-evaluation

*Re-check after Phase 1 design artifacts are complete.*

| Section | Principle | Status | Post-Design Notes |
|---------|-----------|--------|-------------------|
| **II. Terminal Aesthetic** | All UI elements must conform to terminal design language | PASS | Confirmed: no UI changes in any design artifact. |
| **III. Animation & Performance** | 60 FPS sustained, compositor-friendly properties only | PASS | Confirmed: research.md R-003 documents one-time 0.5ms focus() cost. No per-frame impact. transitionend uses existing opacity transition (compositor-friendly). |
| **V. Resource Lifecycle** | Event listeners use AbortController, deterministic cleanup | PASS | Confirmed: data-model.md documents cleanup lifecycle — transitionend listener and safety timeout both cleaned up in closePanel(). Existing AbortController pattern for pagehide unchanged. |
| **VIII. Code Organization** | Source files ≤800 lines, no new runtime deps | PASS | Confirmed: estimated +10 net lines keyboard.js, +17 net lines nav.js. Both stay well under limit. Zero new deps. |
| **X. Accessibility** | WCAG 2.2 AA, visible focus indicators, keyboard navigation | PASS (with gate) | Confirmed: research.md R-002 documents :focus-visible support matching existing browser requirements. Contract v2 documents auto-focus behavior per APG Disclosure Pattern. **Gate maintained: FR-017.** |
| **XI. Feature Governance** | Full specify lifecycle, expert review gates | PASS | Confirmed: all Phase 0-1 artifacts generated (research.md, data-model.md, contracts/keyboard-events-v2.md, quickstart.md). Ready for Phase 2 (/speckit.tasks). |

**Post-design gate result**: PASS — no new violations introduced by design artifacts. All principles remain satisfied.

## Complexity Tracking

> **Justified deviations from constitutional principles**

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Section X: "Enter / Space: activate focused element" — Space on the nav trigger button holds the cube instead of activating the button when nav is closed | The keyboard legend promises `[Space] Hold cube`. The nav trigger is the ONLY tabbable element when nav is closed, so the allowlist guard made Space non-functional for nearly every keyboard user. Enter still activates the trigger (native button behavior preserved). 6-specialist expert panel reached consensus that the override is appropriate for an immersive WebGL experience, not a standard form. | Keeping the current behavior (Space activates trigger) would leave the most impactful keyboard bug unfixed and break the legend's contract with the user. Adding a separate "hold cube" key would require learning an unconventional shortcut. |
