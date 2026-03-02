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

- What happens when the user rapidly clicks green then yellow during the 0.3s transition? A transition guard prevents state changes while a transition is in progress.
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
| **WebGL Expert** | Render loop wastes GPU behind fullscreen panel | Throttle to ~4 FPS when maximized |
| **Performance Expert** | Instant-resize + opacity-dip is the only compositor-safe approach | No banned property animations |
| **Architect** | String enum state machine with CustomEvent for WebGL communication | ~80 line IIFE, approaching extraction trigger |
| **UX Lead** | macOS group-hover pattern with 600px content containment on ultrawide | Dim yellow when not applicable |
| **Devil's Advocate** | CSS will breach 600-line constitution limit (~605 lines) | Plan CSS extraction as follow-up |

## Risk Assessment

| # | Risk | Severity | Mitigation |
|---|------|----------|------------|
| 1 | CSS line count exceeds 600-line constitution trigger (~605 projected) | HIGH | Plan CSS extraction to separate stylesheet as follow-up task |
| 2 | Touch targets below WCAG AAA (44px) for individual dots | HIGH | Meet WCAG AA (24px) with 28px hit areas; dots are grouped supplementary controls |
| 3 | Yellow button mental model differs from macOS (restore vs minimize) | MEDIUM | Hover icons communicate intent; dim when not applicable |
| 4 | Focus trap required in maximized state | MEDIUM | Implement focus cycling with role=dialog and aria-modal=true |
| 5 | Inline JS approaching extraction threshold (~80 lines) | MEDIUM | Flag: next feature touching nav MUST extract to separate JS file |
| 6 | State transition jank from rapid clicks | LOW | Transition guard prevents state changes during 0.3s transitions |
| 7 | CI double-build failure after version bump | LOW | Benign failure mode: site stays on previous version |
| 8 | Scanline overlay at full viewport | NEGLIGIBLE | Static GPU texture, rasterized once, sub-0.1ms |

## Assumptions

- The project constitution v1.0.0 is the governing document (sections II, III, VIII, X, XI)
- The existing nav panel IIFE script pattern (DOM init + event binding) is acceptable for ~80 lines of state management
- WCAG 2.2 AA (not AAA) is the compliance target for traffic light dot touch targets as grouped controls
- The version/slogan footer from SPEC-version-slogan-footer.md is fully incorporated; that file will be deleted after this spec is approved
- The 600-line CSS breach is acknowledged and a follow-up extraction task will be created during implementation planning

## Files Changed

| File | Changes | Estimated Lines |
|------|---------|----------------|
| index.html (CSS) | Dot interactivity, maximized panel layout, responsive overrides, footer styles | +130 |
| index.html (HTML) | Dots span to button, footer slogan/version with version placeholder | +8 |
| index.html (IIFE) | Three-state management, dot handlers, WebGL throttle event, focus trap | +35 |
| vite.config.mts | HTML version transform plugin | +12 |
| .github/workflows/release.yml | Rebuild step after semantic-release | +5 |
| src/main.js | Nav-state event listener for render throttle | +8 |
| SPEC-version-slogan-footer.md | DELETE (folded into this spec) | -453 |
