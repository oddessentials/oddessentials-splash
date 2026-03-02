<!--
  ============================================================
  SYNC IMPACT REPORT
  ============================================================
  Version change: N/A (initial) -> 1.0.0
  Bump rationale: MAJOR — Initial constitution ratification
                  with 12 principle sections derived from
                  multi-expert panel review.

  Modified principles: N/A (initial creation)

  Added sections:
    - I.   Deterministic Pipeline Integrity
    - II.  Terminal Aesthetic Design Language
    - III. Animation & Performance Excellence
    - IV.  WebGL Rendering Standards
    - V.   Resource Lifecycle & Memory Management
    - VI.  Bundle & Asset Budgets
    - VII. Device-Adaptive Rendering
    - VIII.Code Organization & Architecture
    - IX.  CI/CD & Version Control
    - X.   Accessibility & Responsiveness
    - XI.  Feature Governance
    - XII. Security
    - Additional: Expert Panel Record
    - Additional: Governance

  Removed sections: N/A (initial creation)

  Templates requiring updates:
    - .specify/templates/plan-template.md        ✅ reviewed (no update needed;
      Constitution Check section is already generic and will be
      populated per-feature from these principles)
    - .specify/templates/spec-template.md         ✅ reviewed (no update needed;
      user stories and requirements format is compatible)
    - .specify/templates/tasks-template.md        ✅ reviewed (no update needed;
      phase structure accommodates constitution-driven tasks)
    - .specify/templates/checklist-template.md    ✅ reviewed (no update needed;
      checklist categories are generated per-feature)
    - .specify/templates/agent-file-template.md   ✅ reviewed (no update needed;
      agent context references constitution generically)
    - README.md                                   ⚠ pending — consider adding
      a "Constitution" section linking to this file

  Follow-up TODOs: None. All placeholders resolved.
  ============================================================
-->

# OddEssentials Splash Constitution

## Core Principles

### I. Deterministic Pipeline Integrity

- Build pipelines MUST be fully deterministic. Identical source
  inputs MUST produce byte-for-byte identical build outputs.
- `javascript-obfuscator` MUST use a fixed `seed` parameter
  (commit-SHA-derived or a project constant) to eliminate
  randomized transforms in control-flow flattening, dead-code
  injection, and string-array encoding.
- Every build stage MUST be independently verifiable for
  determinism:
  - **SVGO**: Deterministic (multipass, fixed plugin set).
  - **Vite / Terser**: Deterministic (fixed config, no
    timestamp injection).
  - **Obfuscation**: Requires the `seed` parameter fix above.
- CI MUST use `npm ci` (not `npm install`) for deterministic
  dependency resolution from the lockfile.
- CI SHOULD include a determinism verification gate: build
  twice from the same commit and assert identical output.
- Build stages MUST execute in strict sequential order with
  fail-fast behavior: `svgo` -> `vite build` -> `obfuscate`.
- Obfuscation MUST target only the application chunk, never
  vendor dependencies.

### II. Terminal Aesthetic Design Language

- ALL UI elements MUST conform to the terminal design
  language. Every element MUST look like it belongs in a
  hardware terminal or console. No exceptions.
- The color palette is strictly limited to these CSS variables:
  - `--green` (#00ff00) — primary accent
  - `--green-dim` (#00cc00) — secondary accent
  - `--green-glow` rgba(0, 255, 0, 0.6) — glow effects
  - `--green-subtle` rgba(0, 255, 0, 0.08) — subtle backgrounds
  - `--white` (#e0e0e0) — primary text
  - `--white-bright` (#ffffff) — emphasis text
  - `--bg-panel` rgba(0, 0, 0, 0.88) — panel backgrounds
  - `--border` rgba(0, 255, 0, 0.25) — borders
  - `--border-hover` rgba(0, 255, 0, 0.7) — active borders
  - Background: #000000 (pure black)
- Accent colors (cyan, magenta) are allowed ONLY in WebGL
  lighting. They MUST NOT appear in DOM UI elements.
- Monospace is the ONLY allowed font family across all UI
  surfaces: `--font-mono` (Courier New, Fira Code, Cascadia
  Code, Consolas, monospace). No proportional or decorative
  fonts.
- Buttons MUST be styled as `[ LABEL ]` or bordered ASCII
  blocks. Lists MUST use monospace bullets (>, -, *).
  Dividers MUST use box-drawing characters
  (-, |, +, or Unicode: ─, │, ┌, ┐, └, ┘, ├, ┤).
- ASCII art is the primary visual communication language.
  No image-based icons. Decorative elements MUST use
  ASCII/Unicode characters.
- Loading states MUST be terminal-themed: ASCII progress bars
  `[████░░░░░░]`, spinner characters, or green text on black.
  No circular spinners, no Material Design patterns.
- SVG textures MUST maintain the character-art aesthetic. No
  photographic or realistic imagery. No gradients within
  textures.

### III. Animation & Performance Excellence

- Runtime MUST maintain 60 FPS sustained on desktop targets
  and 60 FPS on mobile with graceful degradation to a 30 FPS
  minimum floor.
- CSS animations MUST only modify compositor-friendly
  properties: `transform` and `opacity`.
  FORBIDDEN in animations: `width`, `height`, `top`, `left`,
  `margin`, `padding`, `backdrop-filter`, `filter` (on large
  elements), `border-width`.
- `backdrop-filter` is PERMANENTLY BANNED from all CSS rules.
  (Removed in v1.4.1 for causing GPU overdraw on every frame.)
- All animations MUST be time-based (`THREE.Clock`,
  `performance.now()`), never frame-count-based. This ensures
  consistent speed regardless of refresh rate.
- Animation timing MUST follow this hierarchy:
  - **Micro** (50-200ms): hover states, focus transitions,
    button presses.
  - **Small** (200-500ms): panel open/close, element entry,
    icon morphs.
  - **Medium** (500-1500ms): scene transitions, texture
    crossfades, reveal effects.
  - **Large** (1500-4000ms): full-scene reveals, typewriter
    effects, cycle durations.
- Entry animations MUST use the project's custom elastic
  easing (`--elastic-ease-out`), not CSS defaults (`ease`,
  `ease-in-out`, `linear`). Use `--smooth-ease` for state
  changes.
- Staggered animations MUST use a 20-80ms delay increment per
  element with a maximum total stagger duration of 500ms.
- Spring-damped physics MUST be used for all user-driven
  interactive motion (damping 0.95-0.99, stiffness 0.05-0.15).
  Linear interpolation is forbidden for direct manipulation.

### IV. WebGL Rendering Standards

- All rendering MUST flow through the `EffectComposer`
  post-processing pipeline with explicit, documented pass
  ordering: `RenderPass` -> `UnrealBloomPass` (and any future
  passes appended in order).
- Pixel ratio MUST be capped per device tier:
  - Desktop: max 2.0
  - Mobile: max 1.5
- ACES Filmic tone mapping is the default. Overriding requires
  explicit justification documented in the feature spec.
- Shader visual effects MUST be uniform-driven and composable.
  No hard-coded visual parameters in GLSL source except
  mathematical constants (pi, phi, etc.). Every tunable value
  MUST be a uniform updated from the animation loop.
- Shader source MUST include inline comments delineating each
  visual effect block (crossfade, reveal, glow, sweep, etc.).
- Textures MUST use progressive loading with a mandatory
  first-paint texture. The first texture MUST load and render
  within 1 second on standard broadband connections.
- Canvas-generated textures MUST be created once at
  initialization, never per-frame.
- Anisotropic filtering MUST be device-adaptive:
  - Desktop: `maxAnisotropy` (typically 16x)
  - Mobile: capped at 4x
- Particle counts MUST be tiered by device capability:
  - Desktop: 600-1000
  - Mobile: 200-400
- The cyan-magenta complementary directional lighting scheme
  is the project's signature visual identity and MUST be
  maintained. New lights may be added but MUST NOT overpower
  or neutralize the complementary pair.
- Ambient light intensity MUST NOT exceed 0.8 to preserve the
  dark terminal mood.

### V. Resource Lifecycle & Memory Management

- Every GPU resource allocation (`THREE.Geometry`,
  `THREE.Material`, `THREE.Texture`, render targets, composer
  passes, renderer) MUST have a corresponding `dispose()` call
  in the cleanup function. Code review MUST verify 1:1 mapping
  between allocations and disposals.
- The WebGL context MUST be explicitly released via
  `renderer.forceContextLoss()` during cleanup.
- Event listeners MUST use the `AbortController` signal
  pattern for deterministic batch cleanup. Manual
  `removeEventListener` is discouraged.
- A global initialization guard
  (`window.__OE_ASCII_CUBE_INITED__`) MUST prevent duplicate
  WebGL context creation.
- Cleanup MUST be triggered on `pagehide` and `beforeunload`
  events.
- Scene children MUST be cleared recursively during cleanup.

### VI. Bundle & Asset Budgets

- **Vendor chunk**: MUST NOT exceed 550 KB. MUST contain only
  Three.js core and explicitly approved post-processing
  passes. Additions require architectural review.
- **Application chunk**: MUST NOT exceed 25 KB (accounts for
  obfuscation overhead). Obfuscation size overhead MUST NOT
  exceed 100% of the minified size.
- **HTML document**: MUST NOT exceed 30 KB.
- **Individual texture**: MUST NOT exceed 500 KB.
- **Total texture payload**: MUST NOT exceed 2 MB.
- **Total initial payload**: MUST NOT exceed 2.5 MB
  uncompressed.
- Bundle budgets SHOULD be enforced in CI with automated
  size checks that fail the build on budget violations.
- Hashed assets (`/assets/*`, `/img/ascii-*.svg`) MUST use
  immutable 1-year caching (`max-age=31536000, immutable`).
- HTML MUST always revalidate
  (`max-age=0, must-revalidate`).
- SVG textures MUST pass the SVGO optimization pipeline
  before commit.

### VII. Device-Adaptive Rendering

- Device detection MUST use feature detection as the primary
  signal: touch support (`'ontouchstart' in window`), viewport
  dimensions (`window.innerWidth`), and GPU capabilities where
  available. UA sniffing MAY supplement but MUST NOT be the
  sole determination method.
- Rendering parameters MUST be organized into named
  device-tier presets (e.g., `DESKTOP_PRESET`,
  `MOBILE_PRESET`) rather than scattered conditional values.
- Touch and mouse interactions MUST be unified through shared
  handler patterns producing identical behavior. Pointer events
  SHOULD be preferred where browser support allows.
- Haptic feedback (`navigator.vibrate()`) MUST accompany
  significant state transitions on supported devices with
  graceful fallback on unsupported platforms:
  - Nav open: short pulse (15-25ms)
  - Explosion trigger: strong pulse (50-100ms)

### VIII. Code Organization & Architecture

- Source files MUST NOT exceed 800 lines. Exceeding this
  threshold triggers a mandatory modularization review with
  the architect identifying extraction candidates.
- Embedded CSS MUST remain in `index.html` until it exceeds
  600 lines, at which point extraction to a dedicated
  stylesheet is mandatory.
- Inline JavaScript in HTML MUST be limited to DOM-ready
  initialization and event binding. No business logic, no
  WebGL code, no shader source in HTML.
- If the application gains a second distinct visual concern
  (sub-page, overlay, or separate WebGL scene),
  modularization into separate source files is mandatory.
- Global state MUST be limited to ES module scope. No
  `window` globals except explicit cross-module guards
  (e.g., `__OE_ASCII_CUBE_INITED__`).
- Animation state MUST be driven exclusively through Three.js
  material uniform values as the single source of truth.
  External variables MUST NOT shadow or duplicate uniform
  state.
- The application MUST have exactly ONE runtime dependency
  (Three.js). Adding any additional runtime dependency
  requires architectural review and constitution amendment.
- No CSS preprocessors, component frameworks, or state
  management libraries SHOULD be added unless the application
  gains user input, routing, or data persistence requirements
  that justify the complexity.

### IX. CI/CD & Version Control

- CI MUST use full git history (`fetch-depth: 0`) for
  semantic-release commit analysis.
- All commits MUST follow the Conventional Commits
  specification: `feat`, `fix`, `perf`, `chore`, `docs`,
  `refactor`, `test`, `style`, `ci`. Scope is optional but
  encouraged (e.g., `feat(nav): ...`).
- All code changes MUST enter `main` through pull requests.
  Direct pushes to `main` are forbidden.
- Release commits MUST include `[skip ci]` to prevent
  recursive build triggers.
- Deployment MUST be gated by a successful build AND a
  semantic-release version determination. No deploying
  unchanged code or failed builds.
- Build output SHOULD be validated in CI: artifact existence,
  file size budget checks, HTML structure integrity.
- No runtime code MUST be loaded from external domains. All
  JavaScript MUST be self-hosted. No CDN dependencies for
  runtime execution.
- Production builds MUST disable all console output via
  Terser (`drop_console: true`) and the obfuscator
  (`disableConsoleOutput: true`).

### X. Accessibility & Responsiveness

- WCAG 2.2 AA compliance is the minimum accessibility
  standard for all interactive elements.
- All interactive elements MUST have ARIA labels. Keyboard
  navigation MUST reach all interactive elements.
- Focus indicators MUST be visible: green outline, minimum
  2px width.
- When `prefers-reduced-motion: reduce` is active, ALL
  non-essential animations MUST be disabled: elastic entries,
  staggered animations, pulsing glows, auto-rotation,
  particle motion. Transitions MUST be reduced to 100ms or
  less.
- Keyboard navigation MUST support:
  - `Tab` / `Shift+Tab`: move between interactive elements
  - `Escape`: close any open panel or modal
  - `Enter` / `Space`: activate focused element
  - Arrow keys: navigate within lists
- Three responsive tiers MUST be maintained:
  - **Compact**: <=480px (phones, portrait)
  - **Standard**: 481-1024px (tablets, landscape phones)
  - **Wide**: >1024px (desktop)
- Touch targets MUST be minimum 44x44px per WCAG 2.2 Target
  Size (Level AAA).
- Panel elements MUST use viewport-relative sizing with
  min/max constraints (e.g.,
  `min(MAX_WIDTH, calc(100vw - MARGIN))`).
- Typography MUST follow a strict monospace scale:
  - XS: 9-10px (labels, captions, ASCII art)
  - SM: 11-12px (secondary text, mobile body)
  - MD: 13-14px (body text, links)
  - LG: 16-18px (headings, prominent text)
  - XL: 20-24px (hero text, large icons)
- Text color hierarchy MUST use opacity variations on
  `--white` and `--green`, not different hues.
- Section labels MUST be uppercase with wide letter-spacing
  (2px) to evoke terminal header aesthetics.

### XI. Feature Governance

- Every feature MUST follow the specify lifecycle:
  **Constitution Check** -> **Spec** -> **Clarify** ->
  **Plan** -> **Tasks** -> **Implementation** -> **Checklist**.
  No phase may be skipped.
- Specifications MUST include expert review gates before
  implementation begins. Reviewers: WebGL, Performance,
  Architecture, UX, Devil's Advocate.
- This constitution is the single source of truth for
  architectural decisions. All feature specs MUST reference
  relevant constitution principles by section number.
- Constitution amendments require multi-expert review and
  follow the governance versioning policy below.
- Hidden gestures and easter eggs are acceptable but MUST NOT
  gate critical functionality. The primary experience MUST be
  complete without knowledge of hidden interactions.
- The HTML document MUST function as a minimal experience if
  all JavaScript fails. Navigation links MUST be accessible
  without JavaScript. WebGL failure MUST NOT prevent access
  to DOM-based content.

### XII. Security

- Domain-locked obfuscation is a code-protection measure, not
  a security boundary. The threat model is anti-casual-copying,
  not defense against determined attackers. This distinction
  MUST be documented.
- No external runtime scripts. Zero supply-chain attack
  surface at runtime. All JavaScript MUST be self-hosted.
- Code MUST be CSP-friendly. No inline scripts except the
  minimal DOM-initialization IIFE in `index.html`.
- Obfuscation settings MUST enforce these limits:
  - `deadCodeInjection` threshold: <=0.2
  - Total obfuscation size overhead: <=100% of minified size
- `selfDefending` may be enabled but the team MUST acknowledge
  it prevents production debugging. If error monitoring is
  added in the future, this setting MUST be reconsidered.

## Expert Review Panel

This constitution was derived from a comprehensive codebase
review conducted by five specialist agents:

| Role | Scope |
|------|-------|
| **WebGL Visualization Expert** | Rendering pipeline, shaders, textures, particles, animation loop, resource lifecycle |
| **UI Performance Expert** | Bundle strategy, build determinism, runtime optimization, caching, memory management |
| **Software Architect** | Code organization, CI/CD, dependencies, versioning, governance, security, testing |
| **UX Lead** | Terminal aesthetic, interaction design, animation choreography, typography, responsive design, accessibility |
| **Devil's Advocate Reviewer** | Risk identification, assumption challenging, contradiction finding, guardrail stress-testing |

All five reviewed the full codebase (`src/main.js`,
`index.html`, `vite.config.mts`, `obfuscate.mjs`,
`svgo.config.cjs`, `release.config.cjs`, `package.json`,
`.github/workflows/release.yml`, `_headers`,
`.specify/templates/*`) and reached consensus on all
principles above.

## Governance

- This constitution supersedes all other development
  practices. When a feature spec, plan, or implementation
  conflicts with a constitutional principle, the constitution
  prevails.
- **Amendment procedure**: Proposed changes MUST be documented
  as a pull request modifying this file. The PR MUST include
  rationale, impacted principles, and a migration plan for
  any existing code that would be non-compliant. Multi-expert
  review is required before merge.
- **Versioning policy**: The constitution version follows
  semantic versioning:
  - **MAJOR**: Backward-incompatible governance changes,
    principle removals, or fundamental redefinitions.
  - **MINOR**: New principles added or existing guidance
    materially expanded.
  - **PATCH**: Clarifications, wording improvements, typo
    fixes, non-semantic refinements.
- **Compliance review**: All pull requests and code reviews
  MUST verify compliance with applicable principles. The
  plan template's "Constitution Check" section MUST
  enumerate relevant principles by section number and confirm
  pass/fail for each.
- **Complexity justification**: Any deviation from a
  constitutional principle MUST be documented in the feature's
  plan.md under "Complexity Tracking" with the violation,
  justification, and simpler alternative that was rejected.
- **Runtime guidance**: Use `.specify/memory/constitution.md`
  (this file) as the authoritative reference during
  development. Agent-specific guidance files generated from
  this constitution are derivative and MUST stay in sync.

**Version**: 1.0.0 | **Ratified**: 2026-03-02 | **Last Amended**: 2026-03-02
