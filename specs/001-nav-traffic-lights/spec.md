# Feature Specification: Interactive Nav Traffic Light Buttons & Version/Slogan Footer

**Feature Branch**: `001-nav-traffic-lights`
**Created**: 2026-03-02
**Status**: Draft
**Input**: User description: "Make the red/yellow/green buttons on the nav panel interactive (green=maximize, yellow=restore, red=close) and fold in version/slogan footer from SPEC-version-slogan-footer.md"
**Constitution Refs**: II, III, IV, V, VI, VIII, IX, X, XI

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Traffic Light Close & Maximize (Priority: P1)

A visitor opens the terminal nav panel and sees the familiar red/yellow/green dots in the title bar. They hover over the dots and see ASCII icons appear on all three simultaneously (× – +), communicating their purpose. The visitor clicks the green dot and the panel smoothly expands to fill the viewport, creating an immersive full-screen terminal experience with centered content. They browse the links comfortably, then click the yellow dot to restore the panel to its normal floating-card size. Finally, they click the red dot to close the panel entirely.

**Why this priority**: The traffic light buttons are the core feature. Without interactivity, the colored dots are a broken promise — they look clickable but do nothing. This story delivers the complete three-state panel experience.

**Independent Test**: Can be fully tested by opening the nav panel and clicking each dot in sequence: green (maximize), yellow (restore), red (close). Delivers the complete window-management interaction.

**Acceptance Scenarios**:

1. **Given** the nav panel is open in normal state, **When** the user clicks the green dot, **Then** the panel expands to fill the full viewport with a smooth opacity transition and the border-radius animates to zero
2. **Given** the nav panel is maximized, **When** the user clicks the yellow dot, **Then** the panel smoothly restores to its normal floating-card size with border-radius returning to 14px
3. **Given** the nav panel is open in any state, **When** the user clicks the red dot, **Then** the panel closes completely
4. **Given** the nav panel is open, **When** the user hovers over any traffic light dot, **Then** all three dots simultaneously reveal their ASCII icons (× – +) inside the colored circles
5. **Given** the nav panel is in normal state (not maximized), **Then** the yellow dot appears dimmed (reduced opacity) with a default cursor to indicate it has no action

---

### User Story 2 — Maximized Panel Layout Across Devices (Priority: P2)

A visitor on a desktop ultrawide monitor maximizes the nav panel. The content remains contained in a centered column (max-width 600px) instead of stretching across the full 3440px width, creating a comfortable reading experience. A visitor on a 375px mobile phone maximizes the panel and it goes edge-to-edge, removing margins and border-radius for a native app-like feel. The 3D scene behind the panel pauses rendering to save battery and GPU resources.

**Why this priority**: The maximized layout must look sharp at every viewport width, from 320px phones to 3440px+ ultrawides. Without proper responsive handling, the maximize feature would degrade the experience.

**Independent Test**: Can be tested by maximizing the panel at each responsive tier (compact <=480px, standard 481-1024px, wide >1024px) and verifying content containment and layout.

**Acceptance Scenarios**:

1. **Given** the panel is maximized on a viewport wider than 1024px, **When** viewing the nav body and footer, **Then** content is contained in a centered column no wider than 600px
2. **Given** the panel is maximized on a viewport 480px or narrower, **Then** the panel fills edge-to-edge with zero border-radius and zero margin
3. **Given** the panel is maximized, **Then** the 3D rendering behind the panel throttles to approximately 4 frames per second to conserve GPU and battery
4. **Given** the panel exits the maximized state, **Then** the 3D rendering immediately resumes at full frame rate
5. **Given** the panel is maximized, **When** the user presses Escape, **Then** the panel closes directly without an intermediate restore step

---

### User Story 3 — Version Display & Slogan Footer (Priority: P3)

A visitor opens the nav panel and scrolls to the footer. Below the ASCII art block they see the company slogan "Force multipliers for small businesses." centered in dim green text. Below that, right-aligned, they see the current version number (e.g., "v1.5.0") which is a subtle link to the GitHub releases page. Hovering the version link brightens it slightly. The version number is always accurate because it is injected at build time from the project's version metadata.

**Why this priority**: The slogan and version display are additive content enhancements that don't affect the panel's structural behavior. They can be developed, tested, and deployed independently.

**Independent Test**: Can be tested by opening the nav panel and verifying the slogan text appears centered, the version number appears right-aligned, and clicking the version opens the GitHub releases page in a new tab.

**Acceptance Scenarios**:

1. **Given** the nav panel is open, **When** viewing the footer, **Then** the slogan "Force multipliers for small businesses." appears centered below the ASCII art in dim green monospace text
2. **Given** the nav panel is open, **When** viewing the footer, **Then** the version number (e.g., "v1.5.0") appears right-aligned below the slogan as a clickable link
3. **Given** the user hovers over the version link, **Then** the text brightens from dim to a more visible green over 0.25 seconds
4. **Given** the user clicks the version link, **Then** the GitHub releases page opens in a new browser tab
5. **Given** a new version is released through the CI pipeline, **Then** the deployed site automatically displays the correct new version number without any manual steps

---

### User Story 4 — Keyboard & Accessibility Navigation (Priority: P4)

A keyboard-only user navigates to the traffic light buttons using Tab. Each button shows a visible green focus indicator. Pressing Enter on the green dot maximizes the panel. In the maximized state, Tab cycles through the traffic light dots, all nav links, and the version link, then wraps back to the first dot (focus trap). Pressing Escape closes the panel from any state and returns focus to the trigger button.

**Why this priority**: Accessibility compliance is mandatory per the constitution (WCAG 2.2 AA). However, it builds on top of the visual interactivity from P1 and can be verified as a separate concern.

**Independent Test**: Can be tested using keyboard-only navigation (Tab, Enter, Escape) without a mouse, verifying all interactive elements are reachable and focus indicators are visible.

**Acceptance Scenarios**:

1. **Given** the nav panel is open, **When** the user presses Tab, **Then** focus moves to the traffic light dot buttons with a visible green outline
2. **Given** focus is on a traffic light button, **When** the user presses Enter or Space, **Then** the corresponding action fires (close, restore, or maximize)
3. **Given** the panel is maximized, **When** the user Tabs past the last focusable element, **Then** focus wraps back to the first traffic light button (focus trap)
4. **Given** the panel is open in any state, **When** the user presses Escape, **Then** the panel closes and focus returns to the trigger button
5. **Given** the user has enabled reduced motion preferences, **Then** all panel transitions complete in under 100 milliseconds with no elastic or staggered animations

---

### Edge Cases

- What happens when the user rapidly clicks green then yellow during an in-progress transition? A transition guard (using `transitionend` events) prevents state changes while a transition is in progress.
- What happens when the panel is maximized and the user clicks outside? The maximized panel covers the entire viewport, so there is no "outside" to click. The user must use red dot, Escape, or toggle button to close.
- What happens on landscape phones with very short viewports (320px height)? The maximized panel fills the viewport. All links may not fit without scrolling, but the scrollable nav body handles this.
- What happens if the version placeholder is not replaced at build time? The build pipeline runs the replacement during every Vite build. If package.json is missing or malformed, the Vite build itself would fail before reaching this point.
- What happens on browsers that don't support the focus trap? The focus trap uses standard DOM focus management. Without it, Tab escapes to the trigger button behind the panel — suboptimal but not broken.

## Requirements *(mandatory)*

### Functional Requirements

**Traffic Light Buttons:**

- **FR-001**: The three colored dots in the nav header MUST be interactive button elements with distinct actions: red closes the panel, yellow restores to normal size, green maximizes to full viewport
- **FR-002**: Hovering over any dot in the group MUST reveal ASCII icons on all three dots simultaneously (× for red, – for yellow, + for green)
- **FR-003**: Each dot button MUST have an expanded hit area of at least 24x24 CSS pixels to meet WCAG 2.2 AA touch target requirements while maintaining the 10px visual dot size
- **FR-004**: The yellow dot MUST appear dimmed with reduced opacity and default cursor when the panel is already in normal state, indicating no action is available
- **FR-005**: A transition guard MUST prevent state changes during an in-progress transition to avoid visual jank from rapid clicks

**Panel States:**

- **FR-006**: The nav panel MUST support exactly three states: closed, normal (current floating-card), and maximized (full viewport)
- **FR-007**: The maximized state MUST fill the entire viewport with zero border-radius and zero margin on all devices
- **FR-008**: In the maximized state on viewports wider than 1024px, nav content MUST be contained in a centered column no wider than 600px to prevent content from stretching across ultrawide displays
- **FR-009**: The toggle trigger button MUST close the panel from any open state (both normal and maximized), consistent with current behavior
- **FR-010**: Pressing Escape MUST close the panel from any open state and return focus to the trigger button

**Transitions:**

- **FR-011**: All state transitions MUST use only compositor-friendly CSS properties (transform, opacity, border-radius). Width, height, top, left, margin, and padding MUST NOT be animated
- **FR-012**: The normal-to-maximized transition MUST use an opacity dip with instant layout change, not animated sizing
- **FR-013**: The maximized-to-closed transition MUST go directly to closed without passing through normal state

**WebGL Integration:**

- **FR-014**: The 3D render loop MUST throttle to approximately 4 frames per second when the panel is in maximized state to conserve GPU and battery
- **FR-015**: The render loop MUST resume full frame rate immediately when the panel exits maximized state
- **FR-016**: Communication between the nav script and the WebGL module MUST use a custom DOM event, not shared global variables

**Version/Slogan Footer:**

- **FR-017**: The nav footer MUST display the slogan "Force multipliers for small businesses." centered below the ASCII art block
- **FR-018**: The nav footer MUST display the current application version as a link to the GitHub releases page, right-aligned below the slogan
- **FR-019**: The version number MUST be injected at build time from the project's version metadata using a build-tool HTML transform, producing pure static HTML with zero runtime cost
- **FR-020**: The CI pipeline MUST perform a rebuild after version bumping to ensure the deployed version number is always correct

**Accessibility:**

- **FR-021**: Each traffic light button MUST have an ARIA label describing its action ("Close panel", "Restore panel size", "Maximize panel")
- **FR-022**: The panel MUST implement a keyboard focus trap when in maximized state, cycling focus among all interactive elements within the panel
- **FR-023**: The panel MUST set `role="dialog"` and `aria-modal="true"` when in maximized state
- **FR-024**: When reduced motion is preferred, all transitions MUST complete in under 100 milliseconds

### Key Entities

- **Panel State**: One of three values (closed, normal, maximized) determining the panel's current display mode and available actions
- **Traffic Light Dot**: A clickable button in the nav header with a color (red/yellow/green), an action (close/restore/maximize), and a contextual enabled/disabled state
- **Version String**: The application version sourced from project metadata, injected into the HTML at build time, displayed as a footer link

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: All three traffic light buttons respond to click/tap within 100ms on all target devices (320px phone to 3440px ultrawide)
- **SC-002**: Panel state transitions maintain at least 30 frames per second during the transition animation, with zero dropped frames on desktop
- **SC-003**: The 3D scene resumes full frame rate within 1 frame of the panel exiting maximized state, with no visible stutter or pop
- **SC-004**: The version number displayed in the footer matches the deployed release version with zero manual intervention required
- **SC-005**: All traffic light buttons are reachable via keyboard (Tab) and activatable (Enter/Space) with visible focus indicators
- **SC-006**: The maximized panel content remains comfortably readable (centered, no wider than 600px) on viewports of any width up to 3440px and beyond
- **SC-007**: The total feature adds zero new runtime dependencies and zero external network requests
- **SC-008**: The feature adds no animations that use banned CSS properties (width, height, top, left, margin, padding, backdrop-filter)

## Expert Review Panel

This specification was informed by a 5-specialist review panel:

| Role | Key Finding | Mandatory Action |
|------|------------|-----------------|
| **WebGL Expert** | Render loop wastes GPU behind fullscreen panel | Throttle to ~4 FPS when maximized via timestamp-gating in rAF loop |
| **Performance Expert** | Instant-resize + opacity-dip is the only compositor-safe approach | No banned property animations; scanline `::after` must use `border-radius: inherit` |
| **Architect** | String enum state machine with CustomEvent for WebGL communication | ~85 line ES module (nav.js), approaching extraction trigger |
| **UX Lead** | macOS group-hover pattern with 600px content containment on ultrawide | Dim yellow when not applicable; hidden spacer dots must stay inert |
| **Devil's Advocate** | CSS line count risk is resolved (412+130=542, under 800-line limit) | All 6 blockers resolved in Implementation Readiness Addendum |

## Risk Assessment

| # | Risk | Severity | Mitigation |
|---|------|----------|------------|
| 1 | ~~CSS line count exceeds 600-line constitution trigger~~ | ~~HIGH~~ RESOLVED | CSS already extracted to src/styles.css (PR #20). 412+130=542, well under 800-line source file limit |
| 2 | Touch targets below WCAG AAA (44px) for individual dots | HIGH | Meet WCAG AA (24px) with 28px hit areas; dots are grouped supplementary controls |
| 3 | Yellow button mental model differs from macOS (restore vs minimize) | MEDIUM | Hover icons communicate intent; dim when not applicable |
| 4 | Focus trap required in maximized state | MEDIUM | Implement focus cycling with role=dialog and aria-modal=true |
| 5 | Inline JS approaching extraction threshold (~85 lines) | MEDIUM | Flag: next feature touching nav MUST extract to separate JS file |
| 6 | State transition jank from rapid clicks | LOW | Transition guard MUST match longest CSS transition duration (0.5s, not 0.3s) or use transitionend events |
| 7 | CI double-build failure after version bump | LOW | Benign failure mode: site stays on previous version |
| 8 | Scanline overlay at full viewport | LOW | `::after` pseudo must use `border-radius: inherit` (not hardcoded 14px) to track panel state |
| 9 | Hidden spacer dots become tabbable/announced when first group gets buttons | MEDIUM | Spacer group must retain `<span>` elements (not `<button>`); add `aria-hidden="true"` to spacer container |
| 10 | ARIA role conflict: `<nav>` swapping between navigation and dialog | MEDIUM | Dynamically set `role`/`aria-modal`/`aria-label` via JS on state change; valid per WAI-ARIA 1.2 |

## Assumptions

- The project constitution v1.0.0 is the governing document (sections II, III, VIII, X, XI)
- The existing nav.js ES module pattern (DOM init + event binding + null guard) is acceptable for ~85 lines of state management
- WCAG 2.2 AA (not AAA) is the compliance target for traffic light dot touch targets as grouped controls
- The version/slogan footer from SPEC-version-slogan-footer.md is fully incorporated; that file will be deleted after implementation is complete (not before — it contains implementation-level CSS/HTML details needed during development)
- CSS extraction to src/styles.css is already complete (PR #20); the original 600-line inline CSS risk is resolved

## Files Changed

> **Note**: Updated post-modularization (PR #20). CSS and nav JS are now in external files, not inline in index.html.

| File | Changes | Estimated Lines |
|------|---------|----------------|
| src/styles.css | Dot button reset, hit areas, hover icons, maximized panel layout, 600px column, responsive overrides, scanline inherit fix, footer slogan/version styles, reduced-motion extensions, focus-visible for dots | +130 (412→~542) |
| index.html (HTML) | First dot group: span→button with ARIA labels; footer: slogan div + version link with %APP_VERSION% placeholder; spacer group: add aria-hidden | +10 |
| src/nav.js | Three-state machine (closed/normal/maximized), dot click handlers, transition guard, CustomEvent dispatch, focus trap, dynamic role/aria-modal toggle, outside-click + Escape updates | +45 (50→~95) |
| vite.config.mts | readFileSync import, htmlVersionPlugin with transformIndexHtml, plugins array | +12 |
| .github/workflows/release.yml | Rebuild step after semantic-release (gated on new_release_published) | +5 |
| src/main.js | CustomEvent listener for nav-state-change, timestamp-gated render throttle (~4fps), resume on de-maximize | +15 |
| SPEC-version-slogan-footer.md | DELETE after implementation complete (contains reference CSS/HTML values) | -453 |

---

## Implementation Readiness Addendum

> Added 2026-03-02 after pre-implementation review by 5-specialist panel against the post-modularization codebase (commit 9dc8802, branch 001-nav-traffic-lights).

### Codebase State Summary

The codebase has been modularized since the original spec draft. Key current state:

| File | Lines | Key Facts |
|------|-------|-----------|
| src/styles.css | 412 | All nav CSS extracted from index.html. Panel transitions use transform+opacity+visibility only (no banned properties). Scanline `::after` has hardcoded `border-radius: 14px` (must change to `inherit`). |
| src/nav.js | 50 | Binary toggle (`isOpen` boolean). Must be refactored to 3-state enum — this is a structural rewrite, not additive. No CustomEvents, no ARIA role management. |
| src/main.js | 466 | rAF render loop at line 350. Interaction guard at line 291 uses `.open` class check. THREE.Clock at line 348 accumulates wall-clock time continuously. Texture cycling setInterval at line 332 (4.3s). |
| index.html | 310 | Two `.nav-header-dots` groups (lines 127-137): first is visible dots, second is hidden spacer for title centering. Nav element has `role="navigation"`. Inline CSS is only critical-path (~65 lines). |
| vite.config.mts | 28 | No plugins array. ESM-native (.mts). |
| release.yml | 388 | 14-step pipeline. No rebuild after semantic-release. Determinism check runs before semantic-release (unaffected by version plugin). |

### Resolved Blockers (from Devil's Advocate Review)

**DB-1: ARIA role conflict** (`<nav>` swapping `role="navigation"` ↔ `role="dialog"`)
- Resolution: WAI-ARIA 1.2 permits overriding native semantics via explicit `role` attribute. Implementation MUST dynamically set `role="dialog"`, `aria-modal="true"`, and update `aria-label` to "Navigation panel — maximized" when entering maximized state. MUST restore `role="navigation"`, remove `aria-modal`, and restore `aria-label="Main navigation"` when exiting.

**DB-2: Outside-click handler state desync in maximized state**
- Resolution: The `toggleNav()` function must be replaced with explicit state transitions. The trigger click handler must call a `closePanel()` function (not toggle) that cleans up both `.open` and `.maximized` classes. The outside-click handler must be aware of all three states. In maximized state, the panel covers the viewport so outside clicks cannot reach the document — but the trigger button (z-index 200, above panel z-index 190) can still be clicked and must cleanly close from maximized.

**DB-3: Binary state model incompatible with three-state requirements**
- Resolution: nav.js requires structural refactoring from `let isOpen = false` to `let panelState = 'closed'` with explicit transition functions. The `toggleNav()` function is replaced by `openPanel()`, `maximizePanel()`, `restorePanel()`, and `closePanel()`. All existing handlers (outside-click, Escape, trigger click, panel click stopPropagation) must be updated. This is a rewrite of the module's core logic (~50 lines replaced with ~85 lines), not a +35 line addition. Estimate corrected to +45 net lines.

**DB-4: Transition guard duration (0.3s) shorter than CSS transitions (0.5s)**
- Resolution: The guard MUST use `transitionend` events on the `opacity` property (not a fixed timeout). The `transitionend` approach is more robust, automatically adapts to reduced-motion overrides (where `transition-duration: 0.01ms`), and requires no manual sync with CSS values. Spec edge case wording updated: "transition guard prevents state changes while a transition is in progress" (duration-agnostic).

**DB-5: main.js interaction guard and line estimate**
- Resolution: The `.open` class MUST be retained on the panel for both normal and maximized states (`.maximized` is added alongside `.open`, not instead of it). This preserves the existing guard at main.js line 291 without modification. The CustomEvent listener + throttle logic estimate is corrected from +8 to +15 lines.

**DB-6: No CI rebuild step after semantic-release**
- Resolution: FR-020 explicitly requires this. The rebuild step is added as a gated step (`if: steps.semantic.outputs.new_release_published == 'true'`) between semantic-release and Discord notification. Existing assertions (chunk structure, headers, determinism, lints) run only on the validation build and are NOT re-run after rebuild. The rebuild only changes the HTML version string.

### Implementation Guidance (from Expert Consensus)

**WebGL throttle (WebGL Expert)**:
- Use timestamp-gating inside the rAF loop: keep `requestAnimationFrame` firing at native rate, skip the render body when `performance.now() - lastRenderTime < 250`. Do NOT switch to `setTimeout` — it complicates cleanup and adds up to 250ms resume latency.
- `THREE.Clock.getElapsedTime()` accumulates wall-clock time continuously (no time-jump on resume). All time-dependent shader expressions are continuous/periodic/clamped — safe during throttle.
- EffectComposer's `UnrealBloomPass` is spatial (not temporal) — no stale-state risk from skipped frames.
- Texture cycling `setInterval` continues during throttle. Cross-fade appears stepped at 4fps but the scene is invisible behind the maximized panel. Acceptable; optionally pause the interval as a micro-optimization.

**CSS transitions (Performance Expert)**:
- Existing transition list on `.nav-panel` animates only `transform`, `opacity`, `visibility` — already safe. No banned properties need removal.
- Maximized state must override `max-height` to `none` or `100vh` (current `min(75vh, 640px)` would cap the panel at 640px, breaking FR-007).
- Scanline `::after` at line 338: change `border-radius: 14px` to `border-radius: inherit` — one-line fix that tracks parent state automatically.
- `@media (prefers-reduced-motion: reduce)` rule (lines 390-400) must be extended to include new selectors: `.nav-header-dot` buttons, version link, and any new transition targets.
- Content column: apply `max-width: 600px; margin-left: auto; margin-right: auto` to `.nav-body` and `.nav-footer` inside `@media (min-width: 1025px)` when `.maximized`. Header spans full width for immersive terminal feel.
- Mobile specificity: `.nav-panel.maximized` (0,2,0) beats `@media .nav-panel` (0,1,0). No `!important` needed.

**Module architecture (Architect)**:
- CustomEvent name: `nav-state-change` with payload `{ detail: { state: 'closed' | 'normal' | 'maximized' } }`. Zero existing custom events in codebase — no naming conflicts.
- Register listener in main.js using existing AbortController `add()` helper (line 314) for automatic cleanup.
- `.open` class MUST be present in both normal and maximized states. `.maximized` is additive. This preserves main.js line 291 guard and all existing CSS transitions.
- Version: `readFileSync('./package.json', 'utf-8')` in vite.config.mts is ESM-compatible. CWD is project root where package.json lives. Determinism check unaffected (both builds read same version pre-bump).

**UX/Accessibility (UX Lead)**:
- Only the first `.nav-header-dots` group becomes interactive buttons. The hidden spacer group (line 133, `visibility:hidden`) MUST remain `<span>` elements. Add `aria-hidden="true"` to the spacer container div.
- Button reset styles needed: `border: none; background: none; padding: 0; cursor: pointer` on `.nav-header-dot` buttons.
- Icon font-size: 9-11px for ASCII icons in 10px circles. Test across font stack (Courier New, Fira Code, Cascadia Code, Consolas).
- Hit areas: make each `<button>` 28x28px with `display: flex; align-items: center; justify-content: center`. Visual 10px dot is a pseudo-element or inner element. Container gap adjusts to compensate.
- Yellow dimmed: use `.nav-panel:not(.maximized) .nav-header-dot:nth-child(2) { opacity: 0.35; cursor: default; }` with `aria-disabled="true"` (not `disabled` — keeps it in tab order).
- Green when already maximized: no-op (no visual dim specified, but click handler returns early).
- Focus trap: standard Tab-wrapping keydown handler. Query focusables dynamically: `panel.querySelectorAll('button:not([disabled]), a[href]')`.
- `aria-label` on `<nav>` updates on role change: "Main navigation" (normal) → "Navigation panel — maximized" (dialog).

**Opacity-dip choreography (FR-012 clarification)**:
1. JS sets a `transitioning` flag (transition guard)
2. Add `.dip-out` class → opacity fades to 0 (~150ms via CSS transition)
3. Listen for `transitionend` on opacity
4. On end: swap `.maximized` class (instant layout change at opacity 0), swap to `.dip-in` → opacity fades to 1
5. Listen for second `transitionend` → clear `transitioning` flag
6. Under `prefers-reduced-motion`: both phases complete at 0.01ms each → effectively instant

### Trigger Button in Maximized State

The trigger button (z-index 200) renders above the maximized panel (z-index 190). It remains functional for FR-009 compliance (close from any state). No visual treatment change is specified — the terminal aesthetic accepts a floating control button. On mobile, the trigger position (bottom: 16px, right: 16px) may overlap the footer; the maximized panel's z-index stacking ensures the trigger is clickable without conflict.

### Haptic Feedback

Traffic light button presses do NOT include haptic feedback. The existing panel-open vibration (15ms) in nav.js line 20 remains for the normal state open transition. Maximizing and restoring are silent operations.
