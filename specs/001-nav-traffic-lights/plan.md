# Implementation Plan: Interactive Nav Traffic Light Buttons & Version/Slogan Footer

**Branch**: `001-nav-traffic-lights` | **Date**: 2026-03-02 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-nav-traffic-lights/spec.md`

## Summary

Add interactive traffic light buttons (red=close, yellow=restore, green=maximize) to the terminal nav panel, implementing a three-state panel (closed/normal/maximized) with compositor-safe transitions, WebGL render throttling via CustomEvent, keyboard focus trap in maximized state, and a build-time-injected version/slogan footer. Zero new runtime dependencies.

## Technical Context

**Language/Version**: JavaScript ES Modules, Node.js >=18
**Primary Dependencies**: Three.js (sole runtime dep), Vite 7 (dev), Terser 5 (dev), javascript-obfuscator 4.1.x (dev)
**Storage**: N/A (static site, no data persistence)
**Testing**: Playwright (visual regression + E2E), CI assertion scripts (chunk structure, determinism, lint bans)
**Target Platform**: Web (Cloudflare Pages) — Chrome/Safari/Firefox/Edge latest, iOS Safari, Android Chrome. 320px to 3440px+ viewports.
**Project Type**: Static web application (single-page splash site with WebGL)
**Performance Goals**: 60fps sustained on desktop, 30fps floor on mobile. Panel transitions at 30+ fps. 3D throttle to ~4fps when panel maximized. Sub-100ms button response.
**Constraints**: Zero new runtime dependencies. Compositor-friendly animations only (transform, opacity, border-radius). No backdrop-filter. Build determinism preserved. WCAG 2.2 AA compliance.
**Scale/Scope**: Single HTML page, 4 source files modified (~205 lines added), 1 CI config updated, 1 Vite plugin added.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| # | Principle | Relevant Requirement | Status |
|---|-----------|---------------------|--------|
| I | Deterministic Pipeline Integrity | FR-019 (Vite HTML transform), FR-020 (CI rebuild). htmlVersionPlugin reads package.json at config load — deterministic per build. CI determinism check unaffected. | PASS |
| II | Terminal Aesthetic Design Language | FR-002 (ASCII icons ×–+), FR-017 (slogan), FR-018 (version). All use --font-mono, green palette, ASCII characters. No images, no proportional fonts. | PASS |
| III | Animation & Performance Excellence | FR-011 (compositor-friendly only), FR-012 (opacity dip), SC-002 (30+ fps). No banned properties. Transitions use --smooth-ease. Micro timing (150ms opacity dip). | PASS |
| IV | WebGL Rendering Standards | FR-014/015 (render throttle/resume), FR-016 (CustomEvent). Render loop throttled via timestamp-gating in rAF. Composer pipeline unchanged. No new GPU resources. | PASS |
| V | Resource Lifecycle & Memory Management | No new GPU allocations. No new textures/materials/geometries. CustomEvent listener uses existing AbortController signal. | PASS |
| VI | Bundle & Asset Budgets | SC-007 (zero new deps). ~205 lines of CSS/JS/HTML added. No new chunks. HTML stays under 30KB. | PASS |
| VII | Device-Adaptive Rendering | Three responsive tiers maintained (compact <=480px, standard 481-1024px, wide >1024px). 600px column for wide viewports when maximized. | PASS |
| VIII | Code Organization & Architecture | src/styles.css: 412+130=542 lines (under 800 limit). src/nav.js: 50→~95 lines (under 800, but approaching extraction trigger per spec Risk #5). No new files created. | PASS |
| IX | CI/CD & Version Control | FR-020 (rebuild after semantic-release). Conventional commits. PR workflow. Deployment gated on successful build + semantic-release. | PASS |
| X | Accessibility & Responsiveness | FR-003 (28px hit areas — WCAG AA, not AAA), FR-021-024 (ARIA, focus trap, role=dialog, reduced motion). | PASS with justified deviation |
| XI | Feature Governance | Full lifecycle followed: Constitution → Spec → Clarify → Plan → Tasks → Implement → Checklist. Expert panel review completed (two rounds). | PASS |
| XII | Security | No external scripts. Domain lock preserved. Obfuscator targets only app chunk. Version string in HTML (not JS) — untouched by obfuscator. | PASS |

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Section X: Touch targets 28px, not 44px AAA | Traffic light dots are grouped supplementary controls (3 buttons in 10px circles, 6px apart). 44px targets would require 132px+ width, consuming 1/3 of mobile header. WCAG 2.2 Level AAA Exception: "inline" targets in a sentence/paragraph of text, and targets where a particular presentation is essential. | 44px hit areas would destroy the macOS title bar visual metaphor and require fundamentally different header layout. 28px exceeds AA minimum (24px). |
| Section VII: No haptic on maximize/restore | Maximize/restore are layout transitions (opacity dip), not discrete user-initiated state changes like opening the panel. The macOS maximize metaphor has no haptic precedent. Haptic on a 300ms opacity dip would feel disconnected from the visual. | Adding haptic would create a novel interaction pattern inconsistent with the macOS title-bar metaphor and could feel jarring during the two-phase opacity dip. The panel-open haptic (15ms) remains for the primary interaction. |

## Project Structure

### Documentation (this feature)

```text
specs/001-nav-traffic-lights/
├── plan.md              # This file
├── spec.md              # Feature specification (with implementation readiness addendum)
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output
│   ├── nav-state-event.md
│   └── nav-module.md
├── checklists/
│   └── requirements.md  # Specification quality checklist (updated)
└── tasks.md             # Phase 2 output (/speckit.tasks)
```

### Source Code (repository root)

```text
src/
├── main.js              # WebGL scene + render loop (MODIFY: +15 lines — CustomEvent listener, throttle)
├── nav.js               # Nav panel state machine (MODIFY: +45 net lines — 3-state rewrite)
└── styles.css           # Nav component styles (MODIFY: +130 lines — dot buttons, maximized layout, footer)

index.html               # (MODIFY: +10 lines — button elements, ARIA, footer HTML, version placeholder)
vite.config.mts          # (MODIFY: +12 lines — htmlVersionPlugin)
.github/workflows/
└── release.yml          # (MODIFY: +5 lines — rebuild step after semantic-release)

SPEC-version-slogan-footer.md  # (DELETE after implementation — contains reference values)
```

**Structure Decision**: All changes are modifications to existing files. No new source files. The modularized structure from PR #20 (src/styles.css, src/nav.js, src/main.js) is the target. This preserves the existing module graph and chunk structure.

## Constitution Re-Check (Post-Phase 1 Design)

*Gate: Re-evaluated after research and design phases.*

| # | Principle | Post-Design Finding | Status |
|---|-----------|-------------------|--------|
| I | Deterministic Pipeline | htmlVersionPlugin verified deterministic (R-005). CI rebuild placement verified (R-006). Determinism check runs pre-bump only — unaffected. | PASS |
| II | Terminal Aesthetic | All new elements use --font-mono, ASCII icons (×–+), green palette at correct opacity hierarchy (0.18-0.45). No images. | PASS |
| III | Animation & Performance | Opacity-dip strategy verified compositor-safe (R-001). Transition guard uses transitionend (R-010). Reduced-motion rule extends to new selectors. | PASS |
| IV | WebGL Rendering | Timestamp-gating verified (R-002). EffectComposer UnrealBloomPass is spatial — no stale state. THREE.Clock continuous accumulation — no time jump. | PASS |
| V | Resource Lifecycle | No new GPU resources. CustomEvent listener on AbortController signal. Zero allocation/disposal additions needed. | PASS |
| VI | Bundle & Asset | Zero new dependencies. ~205 lines across 6 files. No new chunks. HTML remains under 30KB with footer additions (~300 bytes). | PASS |
| VII | Device-Adaptive | Three tiers verified in CSS specificity analysis. 600px column uses @media (min-width: 1025px). Mobile edge-to-edge verified. | PASS |
| VIII | Code Organization | nav.js ~95 lines (under 800, Risk #5 flagged for next feature). styles.css ~542 lines (under 800). No new source files. | PASS |
| IX | CI/CD | Rebuild step gated on new_release_published. Existing assertions not re-run (only HTML version string changes). | PASS |
| X | Accessibility | ARIA role switching validated per WAI-ARIA 1.2 (R-007). Focus trap pattern documented. Hidden spacer handled (R-009). 28px AA justified. | PASS with deviation |
| XI | Feature Governance | Full lifecycle: Constitution → Spec (2 rounds) → Plan (research + design) → Tasks (next). Expert panel reviewed codebase. | PASS |
| XII | Security | Version string in HTML only (not JS). Obfuscator verified to target only dist/assets/index*.js. CSP-compatible. | PASS |

**Result**: All gates PASS. One justified deviation documented in Complexity Tracking (Section X, 28px vs 44px targets). Ready for Phase 2 task generation via `/speckit.tasks`.

## Generated Artifacts

| Artifact | Path | Status |
|----------|------|--------|
| Implementation Plan | `specs/001-nav-traffic-lights/plan.md` | Complete |
| Research | `specs/001-nav-traffic-lights/research.md` | Complete (10 decisions) |
| Data Model | `specs/001-nav-traffic-lights/data-model.md` | Complete (5 entities, state diagram) |
| Nav State Event Contract | `specs/001-nav-traffic-lights/contracts/nav-state-event.md` | Complete |
| Nav Module Contract | `specs/001-nav-traffic-lights/contracts/nav-module.md` | Complete (extends 003 contract) |
| Quickstart | `specs/001-nav-traffic-lights/quickstart.md` | Complete |
| Agent Context (CLAUDE.md) | `CLAUDE.md` | Updated via update-agent-context.ps1 |
