# Feature Specification: Chromatic Glitch Corruption Effect

**Feature Branch**: `006-chromatic-glitch`
**Created**: 2026-03-04
**Status**: Draft
**Input**: User description: "A chromatic glitch corruption effect — a small corrupt pixel cluster on the page that enhances on hover/touch and triggers a chromatic explosion on hold before navigating away."
**Constitution Refs**: II, III, V, VI, VIII, X, XI

## Expert Review Panel

| Role | Key Findings |
|------|-------------|
| WebGL Shader Engineer | Three-layer architecture confirmed: CSS (dormant), 2D canvas overlay (hover), ShaderPass after UnrealBloomPass (explosion). All feasible with existing pipeline. |
| UI/Interaction Engineer | Backtick key avoids modifier guard conflicts. Hold-on-all-devices prevents accidental navigation. Event stopPropagation needed to isolate from cube handlers. |
| Build & DevOps Engineer | No pipeline changes needed. New module auto-bundles into app chunk, obfuscator covers automatically. Monitor 25KB app chunk budget. |
| Spec & Architecture Guardian | Canvas-only explosion avoids color hierarchy violation. New CustomEvents must be fully documented per constitution Section VIII. |
| Devil's Advocate | Resolved: discoverability paradox (glitch art), navigation consent (hold required), Shift conflicts (backtick), color scope (canvas-only). |

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Discover the Glitch (Priority: P1)

A visitor lands on the oddessentials splash page. Among the dark terminal aesthetic and rotating ASCII cube, they notice a small glitch art element — a cluster of corrupt-looking pixels with a subtle aesthetic quality that reads as intentional but mysterious. It occasionally flickers, drawing the eye. The visitor recognizes it as something designed, not a screen defect, and their curiosity is piqued.

**Why this priority**: The dormant glitch is the foundation — without a discoverable artifact on the page, the entire interaction chain has no entry point. It must balance mystery with discoverability: obviously designed, but unexplained.

**Independent Test**: Can be fully tested by loading the page and observing a small, flickering glitch art cluster that invites investigation. Delivers the initial intrigue that draws users into the interaction.

**Acceptance Scenarios**:

1. **Given** the page has fully loaded, **When** the user views the page, **Then** a small glitch art cluster is visible in the upper-right region of the viewport (not overlapping the nav trigger, cube, or keyboard legend)
2. **Given** the glitch is visible, **When** the user observes it passively for 10+ seconds, **Then** the cluster exhibits subtle intermittent flickering (time-based animation, not frame-based)
3. **Given** the page loads on a device with `prefers-reduced-motion: reduce`, **When** the user views the glitch, **Then** the cluster appears as a static element with no flickering animation
4. **Given** the page loads, **When** the glitch is rendered, **Then** it does not interfere with the existing cube interaction, nav panel, or keyboard navigation
5. **Given** the glitch is rendered, **When** a screen reader encounters the page, **Then** the glitch element has an `aria-label` identifying it as an interactive element

---

### User Story 2 - Hover Enhancement (Priority: P1)

A desktop user moves their cursor over the glitch art cluster. The corruption visibly intensifies — RGB chromatic aberration appears to spread outward from the cluster, with visible channel separation and digital noise around the corruption. The effect is eye-catching but contained, like the corruption is "awakening." On mobile, touching near the glitch produces the same enhancement. The cursor changes to `pointer` on hover, confirming interactivity.

**Why this priority**: The hover state is the critical feedback loop that confirms the glitch is interactive and builds anticipation for the hold action. Without it, users may never discover the hold behavior.

**Independent Test**: Can be tested by hovering over the glitch element on desktop (or touching on mobile) and observing visible chromatic aberration and digital noise spreading from the cluster within the canvas.

**Acceptance Scenarios**:

1. **Given** the glitch is in its dormant state, **When** the user hovers over it (desktop) or touches near it (mobile), **Then** the corruption intensifies with visible RGB channel separation spreading outward from the cluster
2. **Given** the user is hovering over the glitch, **When** the chromatic enhancement is active, **Then** scanlines, color artifacts, and digital noise appear in the vicinity of the cluster
3. **Given** the hover enhancement is active, **When** the user moves the cursor away from the glitch, **Then** the enhancement smoothly fades back to the dormant state
4. **Given** the user is on a mobile device, **When** they touch near the glitch, **Then** the touch target is at least 44x44px for comfortable interaction (larger than the visual glitch size)
5. **Given** the device has `prefers-reduced-motion: reduce`, **When** the user hovers/touches the glitch, **Then** the enhancement is simplified (e.g., a subtle color shift or border highlight instead of animated aberration)
6. **Given** the user hovers over the glitch, **When** the cursor enters the glitch hit area, **Then** the cursor changes to `pointer`

---

### User Story 3 - Hold-to-Explode & Navigation (Priority: P1)

The user presses and holds the glitch (mouse hold on desktop, touch hold on mobile). During the hold, the chromatic effect progressively intensifies — providing visual feedback of the building explosion. After holding for the activation threshold (~1.5-2 seconds), a full chromatic explosion erupts within the WebGL canvas — RGB channels violently separate, glitch lines and color floods wash across the scene. After the explosion peaks, the browser navigates to the configured destination URL (placeholder: https://google.com). If the user releases before the threshold, the effect smoothly reverses to dormant. The transition feels like "breaking through the terminal into another dimension."

**Why this priority**: This is the payoff — the moment of delight and the actual navigation action. The hold requirement prevents accidental activation and matches the established cube interaction pattern.

**Independent Test**: Can be tested by pressing and holding the glitch for ~1.5-2 seconds and observing a progressive chromatic explosion animation within the canvas that culminates in navigation to the target URL.

**Acceptance Scenarios**:

1. **Given** the glitch is visible, **When** the user presses and holds on it (desktop or mobile), **Then** the chromatic effect progressively intensifies during the hold, providing visual feedback
2. **Given** the user is holding the glitch, **When** the hold duration reaches the activation threshold (~1.5-2s), **Then** the chromatic explosion triggers within the WebGL canvas
3. **Given** the user is holding the glitch, **When** they release before the activation threshold, **Then** the effect smoothly reverses back to the dormant state
4. **Given** the explosion has started, **When** the explosion animation completes, **Then** the browser navigates to the configured destination URL
5. **Given** the explosion is in progress, **When** the user observes the effect, **Then** RGB channel separation, glitch lines, and color floods are visible within the WebGL canvas (DOM elements like nav panel and legend are unaffected)
6. **Given** the device has `prefers-reduced-motion: reduce`, **When** the user holds the glitch past threshold, **Then** a simplified transition occurs (e.g., a quick brightness flash within the canvas) before navigation
7. **Given** the explosion triggers, **When** the aria-live region is updated, **Then** a screen reader announcement declares "Navigating to [destination]"

---

### User Story 4 - Keyboard Activation (Priority: P1)

A desktop user who prefers keyboard interaction can activate the glitch using the backtick/tilde key (`` ` ``) — mirroring how Space activates the cube hold. When the user presses and holds backtick (with nav closed and no other modifiers), the glitch enters its enhanced state. Continuing to hold backtick past the activation threshold triggers the chromatic explosion and subsequent navigation, identical to the mouse/touch hold behavior. This maintains the project's established pattern of full keyboard parity for all interactive elements. The backtick key fits the terminal aesthetic of the project.

**Why this priority**: The project has a strong commitment to keyboard accessibility (specs 004/005). Every interactive element must have a keyboard equivalent. Without this, the glitch would be the only interaction on the page unreachable by keyboard.

**Independent Test**: Can be tested by pressing and holding the backtick key on a desktop browser and observing the glitch enhancement followed by explosion, identical to the mouse hold flow.

**Acceptance Scenarios**:

1. **Given** the nav panel is closed and no modifiers are active, **When** the user presses and holds backtick, **Then** the glitch transitions from dormant to enhanced state with progressive intensity
2. **Given** the user is holding backtick and the glitch is enhanced, **When** the hold duration reaches the activation threshold, **Then** the chromatic explosion triggers identically to mouse/touch hold
3. **Given** the user is holding backtick, **When** they release before the activation threshold, **Then** the glitch smoothly returns to dormant state
4. **Given** the nav panel is open, **When** the user presses backtick, **Then** the glitch does not respond (nav takes priority)
5. **Given** the cube's Space hold is in progress, **When** the user also presses backtick, **Then** only the Space hold activates (cube takes precedence)
6. **Given** the keyboard legend is visible in cube mode, **When** the glitch keyboard shortcut is available, **Then** the legend includes the backtick key binding (e.g., `` [`] Glitch ``)

---

### User Story 5 - Coexistence with Existing Interactions (Priority: P2)

The glitch feature operates alongside the existing cube hold-to-explode interaction, navigation panel, and keyboard navigation system without any conflicts or interference. Users can interact with all features independently. The glitch element captures its own pointer events and prevents them from propagating to the cube's document-level handlers.

**Why this priority**: Preserving existing functionality is essential but secondary to delivering the new feature. Regression prevention ensures the splash page remains fully functional.

**Independent Test**: Can be tested by performing all existing interactions (cube hold-to-explode, nav panel open/close/maximize, keyboard navigation) and verifying they work identically to the current behavior.

**Acceptance Scenarios**:

1. **Given** the glitch is present on the page, **When** the user performs a hold-to-explode on the cube, **Then** the cube explosion and navigation to the demonstration page works exactly as before
2. **Given** the glitch is present, **When** the user opens/closes/maximizes the nav panel, **Then** all nav panel behaviors work identically to the current implementation
3. **Given** the glitch is present, **When** the user uses keyboard navigation (Tab, Arrow keys, Space), **Then** all keyboard interactions work as documented in spec 004/005
4. **Given** the cube's hold-to-explode is in progress, **When** the glitch is on the page, **Then** the glitch does not respond to interactions during the cube explosion sequence
5. **Given** the user clicks on the glitch element, **When** the pointer event fires, **Then** the event does not propagate to the document-level cube hold handler in main.js

---

### Edge Cases

- What happens when the user clicks the glitch while the nav panel is open? The glitch does not trigger; the nav panel takes interaction priority.
- What happens when the cube hold-to-explode is already in progress? The glitch is non-interactive during the cube explosion sequence.
- What happens on extremely small viewports (< 320px width)? The glitch is still visible and interactive, repositioned if necessary to avoid overlap.
- What happens if the user rapidly clicks the glitch multiple times? Only one hold can be active; subsequent presses during an active explosion are ignored.
- What happens if the user hovers over the glitch then moves to the nav trigger? The glitch enhancement fades and the nav trigger works normally.
- What happens on devices that do not support pointer events? The glitch degrades gracefully — shows as a static element with click-to-navigate fallback.
- What happens if the user holds Space and backtick simultaneously? Space hold (cube) takes precedence; backtick is ignored while Space is held.
- What happens if backtick is held when the nav panel opens? The backtick hold state is force-released, matching the existing Space hold safety pattern.
- What happens if the user holds backtick with modifiers (Ctrl+`, Alt+`)? Only bare backtick (no modifiers) triggers the glitch, preventing conflicts with browser/terminal shortcuts.
- What happens if the glitch explosion is in progress and the user tries to start a cube hold? The cube hold is suppressed during the glitch explosion (bidirectional suppression via CustomEvent).
- What happens on devices with Sticky Keys enabled? The backtick key is a standard character key, not a modifier, so Sticky Keys does not affect its behavior.
- What happens if the dormant glitch flicker rate exceeds WCAG 2.3.1 (Three Flashes threshold)? The flicker rate MUST stay below 3 flashes per second to comply with accessibility guidelines.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST render a small glitch art cluster in the upper-right region of the viewport that reads as intentionally designed but mysterious — not a labeled button, but also not mistakable for an actual screen defect
- **FR-002**: System MUST animate the dormant glitch with subtle intermittent time-based flickering (below 3 flashes per second per WCAG 2.3.1)
- **FR-003**: System MUST intensify the glitch with RGB chromatic aberration spreading outward on a localized 2D canvas overlay near the cluster when the user hovers (desktop) or touches near it (mobile)
- **FR-004**: System MUST display scanlines, color artifacts, and digital noise in the vicinity of the cluster during hover/touch enhancement
- **FR-005**: System MUST smoothly transition the glitch back to dormant state when hover/touch ends
- **FR-006**: System MUST trigger the chromatic explosion on press-and-hold past the activation threshold on all devices (desktop mouse hold, mobile touch hold, keyboard key hold) — not on instant click
- **FR-007**: System MUST render the explosion with RGB channel separation, glitch lines, color floods, and digital corruption within the WebGL canvas only (DOM elements remain visually unaffected, preserving the constitutional color hierarchy)
- **FR-008**: System MUST complete the explosion sequence and navigate to the configured destination URL within approximately 1.5-2 seconds after the hold threshold is met
- **FR-009**: System MUST provide a touch target of at least 44x44px (larger than the visual glitch size) for comfortable mobile interaction
- **FR-010**: System MUST respect `prefers-reduced-motion` by disabling or simplifying all animations (static dormant state, simplified hover feedback, quick brightness flash for explosion)
- **FR-011**: System MUST NOT interfere with the existing cube hold-to-explode interaction, navigation panel, or keyboard navigation
- **FR-012**: System MUST suppress glitch interactions when the nav panel is open or the cube explosion is in progress
- **FR-013**: System MUST ignore repeated presses during an active explosion sequence
- **FR-014**: System MUST position the glitch to avoid overlapping the nav trigger button, keyboard legend, and the primary cube viewport area
- **FR-015**: System MUST communicate state changes to other modules via CustomEvent, with documented event name, payload shape, dispatcher, and consumers (per constitution Section VIII)
- **FR-016**: System MUST support keyboard activation via backtick (`` ` ``) key hold — press-and-hold backtick triggers the glitch enhancement, continued hold past threshold triggers the explosion, mirroring the Space-to-cube hold pattern
- **FR-017**: System MUST suppress backtick-based glitch activation when the nav panel is open or the cube Space hold is in progress
- **FR-018**: System MUST release the backtick hold state on window blur, key release, or nav panel open (matching the existing Space hold safety patterns in keyboard.js)
- **FR-019**: System MUST update the keyboard legend to include the backtick key binding when the glitch shortcut is available (cube-mode legend): `` [`] Glitch ``
- **FR-020**: System MUST stop event propagation on the glitch element's pointer events to prevent them from triggering the cube's document-level hold handler
- **FR-021**: System MUST provide `aria-label` on the glitch interactive element and announce navigation via the existing `aria-live` region
- **FR-022**: System MUST provide progressive visual feedback during the hold (intensifying chromatic effect) so users understand the hold is registering
- **FR-023**: System MUST implement the glitch in a separate `src/glitch.js` module following the existing modular pattern (src/nav.js, src/keyboard.js), imported as a side-effect from main.js
- **FR-024**: On mobile devices, system MUST use a simplified explosion effect (fewer shader passes, reduced complexity) to maintain minimum 30 FPS during the explosion sequence
- **FR-025**: System MUST provide haptic feedback via `navigator.vibrate?.([60, 50, 100])` on supported devices when the hold threshold is met and the explosion triggers (combined hold-complete + explosion-trigger per constitution §VII). Haptic feedback is NOT affected by `prefers-reduced-motion` (haptic is tactile, not visual motion). No haptic is provided for hover-start or mid-hold progress — only the terminal state transition.

### Key Entities

- **Glitch Cluster**: The visual glitch art artifact — has position (viewport-relative, upper-right), state (dormant/enhanced/exploding), and visual properties (size, flicker rate below 3Hz, opacity)
- **Chromatic Effect**: The RGB aberration and digital noise effect — has intensity (0-1), spread radius, and active channel offsets (R, G, B separation vectors); rendered within WebGL canvas only
- **Explosion Sequence**: The canvas-scoped chromatic transition — has progress (0-1), hold threshold (~1.5-2s), and configurable destination URL
- **Glitch State Event**: CustomEvent dispatched by glitch.js — consumed by keyboard.js and main.js for bidirectional interaction suppression

## Assumptions

- The destination URL (currently https://google.com) is a placeholder. The actual URL will be configured before release. The destination should be an oddessentials property for the "breaking through the terminal" metaphor to land.
- The hold activation threshold (~1.5-2s) is shorter than the cube's hold duration (3s) because the glitch hold is a deliberate shortcut, not a discovery mechanic.
- International keyboard layouts that lack a standard backtick key position will not have keyboard access to the glitch feature; the mouse/touch path remains available.
- The glitch is not the sole navigation path to its destination — the destination should also be reachable via the nav panel for full accessibility.

## Dependencies

- Existing `EffectComposer` pipeline in `src/main.js` (for explosion ShaderPass)
- Existing `nav-state-change` CustomEvent from `src/nav.js` (for suppression during nav open)
- Existing keyboard legend system in `src/keyboard.js` (for FR-019)
- Existing `aria-live` region in `index.html` (for FR-021)
- A new `cube-state-change` CustomEvent from `main.js` when `isExploding` changes (for bidirectional suppression per FR-012)

## Out of Scope

- Analytics or interaction tracking (no telemetry in this project)
- Custom destination URL configuration UI — hardcoded in source
- Sound effects or audio feedback
- The glitch appearing on pages other than the splash page
- Customizable glitch position or appearance via user settings

## Files Changed

- `src/glitch.js` — **NEW**: Glitch module (dormant rendering, hover/touch enhancement, hold-to-explode, keyboard integration, CustomEvent dispatch)
- `src/main.js` — **MODIFIED**: Import glitch.js, dispatch `cube-state-change` CustomEvent, listen for `glitch-state-change` to suppress cube hold during glitch explosion
- `src/keyboard.js` — **MODIFIED**: Add backtick hold handler (matching Space pattern), update LEGEND_CUBE array, listen for glitch state
- `src/styles.css` — **MODIFIED**: Add glitch positioning, touch target sizing, cursor, reduced-motion overrides
- `index.html` — **MODIFIED**: Add glitch container element with `aria-label` in upper-right region
- `vite.config.mts` — **MODIFIED**: Add `ShaderPass` to manualChunks.vendor if used from Three.js examples

## Risk Assessment

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| App chunk exceeds 25KB budget | Medium | High | Monitor size during implementation; simplify if needed |
| Explosion drops below 30 FPS on low-end mobile | Medium | Medium | FR-024 mandates simplified mobile explosion; `pass.enabled=false` when idle |
| Backtick key conflicts with international keyboard layouts | Low | Low | Mouse/touch path always available; document as known limitation |
| Glitch effect interferes with cube interaction | Low | High | FR-020 stopPropagation + FR-012 bidirectional suppression via CustomEvent |
| Chromatic colors leak into DOM elements | Low | Medium | FR-007 scopes explosion to WebGL canvas only |

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The chromatic explosion completes and navigation occurs within 2 seconds of the hold threshold being met
- **SC-002**: The dormant glitch consumes near-zero additional processing resources (no measurable frame rate impact on the existing scene)
- **SC-003**: All existing interactions (cube hold, nav panel, keyboard navigation) continue to function identically with the glitch feature present — zero regressions
- **SC-004**: The glitch and all interaction states render correctly on both desktop and mobile devices
- **SC-005**: Users with `prefers-reduced-motion` enabled experience graceful degradation with no jarring animations
- **SC-006**: The glitch reads as intentional glitch art — discoverable as an interactive element without explicit instruction, but not mistakable for an actual screen defect
- **SC-007**: The explosion effect maintains minimum 30 FPS on mobile devices throughout the animation sequence
- **SC-008**: The dormant glitch flicker rate stays below 3 flashes per second (WCAG 2.3.1 compliance)
