# Feature Specification: Keyboard Navigation Mastery

**Feature Branch**: `004-keyboard-nav`
**Created**: 2026-03-03
**Status**: Draft
**Input**: User description: "Enterprise-grade keyboard navigation for interactive ASCII cube splash page with full accessibility, zero rendering overhead, and extensible nav architecture."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Spacebar Holds Cube in Center (Priority: P1)

A keyboard user visiting the splash page presses and holds the Spacebar to interact with the 3D ASCII cube. The cube smoothly springs to a centered, stable position and remains held as long as Space is pressed. On release, the cube gently resumes its idle auto-rotation. This mirrors the existing pointer-based hold interaction, giving keyboard users the same core interactive experience. If held for the full 3-second duration, the hold-to-explode sequence triggers identically to the mouse/touch version.

**Why this priority**: The cube is the centerpiece of the page. Without keyboard access to the cube interaction, keyboard-only users have no way to experience the primary feature. This directly addresses WCAG 2.1.1 (Keyboard) Level A compliance.

**Independent Test**: Can be fully tested by pressing Space on the page with no nav panel open and observing the cube center itself. Delivers the core interactive experience to keyboard users.

**Acceptance Scenarios**:

1. **Given** the page is loaded and no interactive element has focus and the nav panel is closed, **When** the user presses and holds Spacebar, **Then** the cube smoothly springs to a centered rotation position, auto-rotation pauses, and a subtle green visual feedback appears on the cube via the existing shader.
2. **Given** the Spacebar is held down, **When** the user releases the key, **Then** the cube smoothly resumes auto-rotation via spring physics damping and visual feedback clears.
3. **Given** the Spacebar is held for 3 seconds (full hold duration), **When** the hold completes, **Then** the explosion animation and navigation sequence triggers identically to the pointer-based hold-to-explode mechanic.
4. **Given** a button or link has focus, **When** the user presses Spacebar, **Then** the native browser behavior fires (button activation or link activation) and the cube is not affected.
5. **Given** the user is holding Spacebar, **When** they Alt-Tab away from the browser (window blur), **Then** the hold state is automatically released as if the key was released.
6. **Given** the user holds Spacebar on a system with Sticky Keys enabled, **When** a keyup event eventually fires, **Then** the hold state releases correctly.
7. **Given** the user holds Spacebar, **When** a key repeat event fires, **Then** the repeated keydown is ignored and does not reset the hold timer or trigger duplicate actions.

---

### User Story 2 - Enter Opens Navigation Menu (Priority: P1)

A keyboard user presses Enter to open the navigation panel without needing to Tab to the trigger button first. This provides a discoverable, efficient path to the navigation for keyboard users. Focus automatically moves to the first navigation link, enabling immediate browsing.

**Why this priority**: Navigation access is fundamental. Without a keyboard shortcut to open the nav panel, keyboard users must Tab through the page to find the trigger button (which may not be immediately obvious). Enter is a natural "activate/proceed" key that aligns with user expectations.

**Independent Test**: Can be tested by pressing Enter on the page with nothing focused and verifying the nav panel opens with focus on the first link. Delivers navigation access.

**Acceptance Scenarios**:

1. **Given** the page is loaded, `document.activeElement` is the document body, and the nav panel is closed, **When** the user presses Enter, **Then** the nav panel opens with the standard transition animation and focus moves to the first navigation link (GitHub).
2. **Given** a navigation link has focus inside the open panel, **When** the user presses Enter, **Then** the link activates normally (opens in new tab) and the nav panel does NOT close or toggle.
3. **Given** the nav trigger button has focus, **When** the user presses Enter, **Then** the trigger's existing click handler fires (toggle open/close) via native button behavior.
4. **Given** a traffic light dot button has focus, **When** the user presses Enter, **Then** the dot's action fires (close/restore/maximize) via native button behavior.
5. **Given** the nav panel is already open, **When** the user presses Enter with no interactive element focused, **Then** nothing happens (the panel does not toggle or close).
6. **Given** the page is still initializing (trigger button is disabled), **When** the user presses Enter, **Then** nothing happens (the disabled state is respected).
7. **Given** the nav panel is mid-transition (opening or closing), **When** the user presses Enter, **Then** the action is ignored (the transitioning guard is respected).

---

### User Story 3 - Disable Spacebar Cube Interaction When Nav Is Active (Priority: P1)

When the navigation panel is open (in any state — normal or maximized), the Spacebar's cube-hold functionality is completely disabled. This prevents confusing dual-action behavior where the cube responds to input while the user is navigating. If the user is holding Space when the nav opens, the hold is automatically force-released.

**Why this priority**: This is a critical guard to prevent interaction conflicts. Without it, users could accidentally trigger the cube explosion while trying to interact with nav elements. Tied directly to the safety of REQ-1 and REQ-2.

**Independent Test**: Can be tested by opening the nav panel and pressing Spacebar, verifying no cube interaction occurs. Prevents a specific class of interaction bugs.

**Acceptance Scenarios**:

1. **Given** the nav panel is open in normal state, **When** the user presses Spacebar (with no element focused), **Then** nothing happens to the cube — no centering, no hold progress, no visual feedback.
2. **Given** the nav panel is open in maximized state, **When** the user presses Spacebar, **Then** nothing happens to the cube.
3. **Given** the user is holding Spacebar (cube is centered), **When** the nav panel opens (via Enter key or trigger click), **Then** the spacebar hold is immediately force-released (cube resumes auto-rotation, hold progress clears).
4. **Given** the nav panel is open and a nav link has focus, **When** the user presses Spacebar, **Then** the native link activation behavior fires (if applicable) but the cube is not affected.

---

### User Story 4 - Arrow Key Navigation in Nav Panel (Priority: P2)

When the navigation panel is open, the user can press ArrowDown and ArrowUp to move focus between navigation links efficiently. Focus traverses all 16 links as a flat list (seamlessly crossing section boundaries), wrapping from last to first and vice versa. Home and End keys jump to the first and last links respectively.

**Why this priority**: While Tab already provides sequential navigation, arrow keys offer a faster, more intuitive navigation paradigm for lists. This is the expected behavior for keyboard-proficient users navigating grouped items and improves efficiency for panels with many links.

**Independent Test**: Can be tested by opening the nav panel and pressing ArrowDown/ArrowUp to verify focus moves between links sequentially, crossing section boundaries, with wrap-around at list edges.

**Acceptance Scenarios**:

1. **Given** the nav panel is open and focus is on the first link (GitHub), **When** the user presses ArrowDown, **Then** focus moves to the second link (NPM Packages) and the focused link is visually highlighted.
2. **Given** focus is on the last link in the Developer section (Medium Articles), **When** the user presses ArrowDown, **Then** focus moves to the first link in the Apps section (Chat) seamlessly — sections are not boundaries.
3. **Given** focus is on the very last link (Gravatar), **When** the user presses ArrowDown, **Then** focus wraps to the first link (GitHub).
4. **Given** focus is on the first link (GitHub), **When** the user presses ArrowUp, **Then** focus wraps to the last link (Gravatar).
5. **Given** focus is on any nav link, **When** the user presses Home, **Then** focus jumps to the first link (GitHub).
6. **Given** focus is on any nav link, **When** the user presses End, **Then** focus jumps to the last link (Gravatar).
7. **Given** a focused link is below the visible scroll area in normal panel mode, **When** the arrow key moves focus to that link, **Then** the link scrolls into view smoothly (or instantly if reduced motion is preferred).
8. **Given** the nav panel is closed, **When** the user presses ArrowDown or ArrowUp, **Then** nothing happens.
9. **Given** focus is on a traffic light dot button, **When** the user presses ArrowDown, **Then** focus moves to the first nav link (transitioning from panel chrome to content).

---

### User Story 5 - Smoother Background Animation on Ultra-Wide When Nav Maximized (Priority: P2)

When the navigation panel is maximized on an ultra-wide monitor, the 3D cube animation visible behind the semi-transparent panel overlay renders at a smooth frame rate instead of the current ~4 FPS jerky appearance. The background motion feels fluid and ambient rather than stuttering.

**Why this priority**: This is a directly observable visual quality issue reported by the stakeholder. While niche (ultra-wide monitors with maximized nav), it degrades the polished feel of the experience for users who encounter it. The fix is minimal (single value change) with high visual payoff.

**Independent Test**: Can be tested by opening the nav panel, maximizing it on a wide monitor, and observing whether the background cube rotation appears smooth rather than jerky/stuttering.

**Acceptance Scenarios**:

1. **Given** the nav panel is maximized on a monitor wider than 1024px, **When** the user observes the background cube through the semi-transparent overlay, **Then** the cube rotation appears smooth and ambient (approximately 15 FPS or higher) rather than visibly jerky.
2. **Given** the nav panel is maximized, **When** compared to the previous ~4 FPS rendering, **Then** the animation is perceptibly smoother while still being clearly reduced from the full 60 FPS (indicating intentional performance optimization).
3. **Given** the nav panel transitions from normal to maximized, **When** the throttle changes, **Then** there is no visible "snap" or jarring frame rate change — the transition feels natural.
4. **Given** the nav panel is restored from maximized to normal, **When** the throttle returns to full frame rate, **Then** the animation smoothly resumes at 60 FPS.

---

### User Story 6 - Keyboard Controls Legend (Priority: P3)

On desktop screens (768px and wider), a subtle keyboard shortcut legend appears in the bottom-left corner, showing available keyboard controls. The legend auto-shows when no mouse activity is detected (suggesting a keyboard user), auto-hides when the mouse is used, and updates its content based on the current application state (cube-active vs. nav-open). The legend is visually minimal — very low opacity green monospace text matching the site's terminal aesthetic.

**Why this priority**: This is an optional discoverability enhancement. The keyboard shortcuts (Space, Enter, arrows) are not self-evident without a visual hint. However, the legend is supplementary — the shortcuts work regardless of whether the legend is shown. Lower priority because the experience is fully functional without it.

**Independent Test**: Can be tested by loading the page on a desktop screen, waiting 3 seconds without touching the mouse, and verifying the legend appears with appropriate keyboard controls listed. Moving the mouse should hide it immediately.

**Acceptance Scenarios**:

1. **Given** the page is loaded on a screen >= 768px wide, **When** 3 seconds pass with no mouse or touch activity, **Then** a keyboard legend fades in at the bottom-left corner showing "[Space] Hold cube [Enter] Menu".
2. **Given** the legend is visible, **When** the user moves the mouse, **Then** the legend immediately fades out (hidden within the transition duration).
3. **Given** the legend is visible, **When** 8 seconds pass without any keyboard interaction, **Then** the legend auto-fades out.
4. **Given** the legend has faded out, **When** the user presses any key, **Then** the legend re-appears for 5 seconds showing the current state's shortcuts.
5. **Given** the nav panel is open, **When** the legend is shown, **Then** it displays nav-mode shortcuts: "[up/down arrows] Navigate [Enter] Select [Esc] Close".
6. **Given** the page is loaded on a screen narrower than 768px (mobile), **When** any amount of time passes, **Then** the legend never appears.
7. **Given** the user has prefers-reduced-motion enabled, **When** the legend shows or hides, **Then** transitions are instant (no fade animation).

---

### User Story 7 - Extensible Navigation Link Architecture (Priority: P3)

The keyboard navigation system dynamically discovers all navigation links from the existing HTML DOM at runtime, making the arrow key traversal automatically extensible. When a developer adds a new link (with class `nav-link`) to any section in the HTML, the keyboard navigation immediately supports it without any JavaScript changes. The HTML remains the single source of truth for navigation content.

**Why this priority**: This is an architectural quality that ensures maintainability and extensibility. It is not user-facing but supports the long-term goal of easily adding new project links and sections. Lower priority because the current 16 links are static and well-established.

**Independent Test**: Can be tested by adding a new `<a class="nav-link">` element to the HTML, opening the nav panel, and verifying arrow key navigation includes the new link automatically.

**Acceptance Scenarios**:

1. **Given** a developer adds a new `<a class="nav-link" href="...">` to the Developer section in the HTML, **When** the page loads and the nav opens, **Then** ArrowDown/ArrowUp traversal includes the new link in its correct DOM position.
2. **Given** a developer adds an entirely new section with new nav-link elements, **When** the nav is opened, **Then** all new links are included in the flat traversal order.
3. **Given** a developer removes a link from the HTML, **When** the nav is opened, **Then** the arrow key traversal correctly skips the removed link with no errors or gaps.
4. **Given** the nav panel is open, **When** the set of navigable links is queried from the DOM, **Then** it returns all current nav links in DOM order regardless of section structure.

---

### Edge Cases

- **Rapid key presses**: Rapid Space taps cause the cube to oscillate slightly via spring physics and settle — no debounce needed. Rapid Enter taps are blocked by the `transitioning` guard. Rapid arrow key presses move focus instantly (synchronous DOM operation).
- **Key combinations**: Space + Enter simultaneously — if Space is held and Enter is pressed, the nav opens and Space hold is force-released. Modifier+Space (Ctrl, Shift, Alt) combinations are ignored — only bare Space triggers cube hold.
- **Focus loss during hold**: Alt-Tab, window minimize, or tab switching while holding Space triggers a force-release via the window blur event listener.
- **Sticky Keys / Filter Keys**: Windows accessibility features that modify key repeat behavior. The key repeat guard ensures only the initial keydown is processed. Any eventual keyup correctly releases the hold.
- **Browser extension conflicts (Vimium, Surfingkeys)**: Context-dependent key activation (only when no interactive element is focused) minimizes conflicts. Extensions that capture keys before the page do not cause errors — the page handlers simply never fire.
- **Screen readers in browse mode**: Screen readers intercept Space/Enter for their own navigation. The context-dependent approach (only acting when body/canvas has focus) avoids interfering with screen reader key commands.
- **Panel transition timing**: Keyboard shortcuts are guarded against firing during transitions. The `transitioning` flag is private to nav.js — keyboard.js does not check it directly. Instead, nav.js's own `openPanel()`/`closePanel()` functions return early if `transitioning === true`, providing the guard internally. No keyboard shortcut can cause a panel state change during an in-progress animation.
- **Empty nav panel**: If no `.nav-link` elements exist (unlikely but defensive), arrow key handlers gracefully do nothing.
- **Legend on resize**: If the browser is resized below 768px while the legend is visible, the CSS media query hides it. If resized above 768px, the show/hide timer logic resumes.
- **Key held across state changes**: If ArrowDown is held when nav closes, the close resets the focus index and arrow navigation state. No stale state persists.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST respond to Spacebar keydown (when no interactive element is focused and nav is closed) by centering the cube via spring physics targets and providing visual feedback through the existing shader uniform system.
- **FR-002**: System MUST respond to Spacebar keyup by releasing the cube hold state and allowing auto-rotation to resume via spring physics damping.
- **FR-003**: System MUST ignore Spacebar key repeat events to prevent hold timer resets from auto-repeat.
- **FR-004**: System MUST treat window blur events as Spacebar release to prevent stuck hold states.
- **FR-005**: System MUST allow the full hold-to-explode sequence (3-second hold triggering explosion animation and navigation) to function identically via Spacebar as it does via pointer hold.
- **FR-006**: System MUST respond to Enter keydown ONLY when `document.activeElement` is the document body (no interactive element focused) and the nav panel is closed, by opening the navigation panel via the existing trigger mechanism. Behavior MUST be validated in NVDA and VoiceOver before release to prevent assistive technology conflicts.
- **FR-007**: System MUST move focus to the first navigation link after the panel opens via keyboard (Enter key), not to the traffic light controls.
- **FR-008**: System MUST NOT intercept Enter when any interactive element (button, link, input) has focus — native browser behavior must be preserved.
- **FR-009**: System MUST completely disable Spacebar cube interaction when the nav panel is in any open state (normal or maximized).
- **FR-010**: System MUST force-release any active Spacebar hold when the nav panel opens (prevent hold state from persisting across state transitions).
- **FR-011**: System MUST support ArrowDown key to move focus to the next navigation link when the nav panel is open, with wrap-around from last to first.
- **FR-012**: System MUST support ArrowUp key to move focus to the previous navigation link when the nav panel is open, with wrap-around from first to last.
- **FR-013**: System MUST support Home key to jump focus to the first navigation link when the nav panel is open.
- **FR-014**: System MUST support End key to jump focus to the last navigation link when the nav panel is open.
- **FR-015**: System MUST traverse all navigation links as a flat list across section boundaries — section labels are visual groupings, not navigation barriers.
- **FR-016**: System MUST use roving tabindex pattern (tabindex="0" on active link, tabindex="-1" on others) for arrow key focus management.
- **FR-017**: System MUST scroll the focused navigation link into view when it is outside the visible area of the scrollable panel body.
- **FR-018**: System MUST reset arrow key navigation state (tabindex attributes, focus index) when the nav panel closes.
- **FR-019**: System MUST call preventDefault() on Space, ArrowDown, ArrowUp, Home, and End keys when handling them to prevent default browser scroll behavior.
- **FR-020**: System MUST render the background cube animation at approximately 15 FPS (66ms throttle interval) when the nav panel is in maximized state, replacing the current ~4 FPS (250ms) rendering.
- **FR-021**: System MUST resume full frame rate rendering (no throttle) when the nav panel returns from maximized to normal or closed state.
- **FR-022**: System MUST display a keyboard controls legend on screens >= 768px wide when no mouse or touch activity is detected for 3 seconds.
- **FR-023**: System MUST hide the keyboard controls legend immediately when mouse movement or touch activity is detected.
- **FR-024**: System MUST auto-fade the keyboard legend after 8 seconds of visibility and re-show it for 5 seconds on any subsequent keyboard interaction.
- **FR-025**: System MUST update the legend content to reflect the current application state (cube-active shortcuts vs. nav-open shortcuts).
- **FR-026**: System MUST never display the keyboard legend on screens narrower than 768px.
- **FR-027**: System MUST discover navigation links dynamically from the DOM (via class-based query) rather than from a hardcoded configuration, ensuring new links added to the HTML are automatically included in keyboard navigation.
- **FR-028**: System MUST respect the prefers-reduced-motion media query for all legend transitions (instant show/hide) and scroll-into-view behavior (instant scroll).
- **FR-029**: System MUST respect the existing transitioning guard — no keyboard shortcut may trigger a panel state change while a transition animation is in progress.
- **FR-030**: System MUST add `role="img"` with `aria-label="Interactive rotating 3D ASCII cube"` to the canvas element for screen reader context.
- **FR-031**: System MUST provide screen reader announcements for cube state changes via a visually-hidden live region (`aria-live="polite"`, `aria-atomic="true"`). Announcements: "Cube centered" on spacebar hold, "Hold complete. Opening navigation." on hold-to-explode completion.
- **FR-032**: System MUST NOT intercept Spacebar when any button, link, or form control has focus — native activation behavior takes precedence.
- **FR-033**: System MUST increase the navigation link focus-visible outline from 1px to 2px for enhanced focus appearance compliance.

### Key Entities

- **Keyboard State**: Tracks which keys are held (Spacebar), the current nav state (synced from panel events), and the active focus index for arrow key navigation. Owned by the keyboard module.
- **Nav Link Index**: A runtime-generated ordered list of all navigable link elements within the panel, used for arrow key traversal. Regenerated each time the panel opens.
- **Legend State**: Tracks visibility, auto-fade timers, and current content mode (cube-active vs. nav-open). Responds to mouse/touch/keyboard activity events.
- **Application Mode**: The implicit state machine governing keyboard behavior — Cube-Active (nav closed), Nav-Normal (panel open), Nav-Maximized (panel fullscreen). Determined by listening to nav state change events.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A keyboard-only user can interact with the 3D cube (hold to center, hold to explode) without any mouse or touch input, completing the full interaction loop in under 5 seconds from first key press.
- **SC-002**: A keyboard-only user can open the navigation panel and reach any of the 16 links using only keyboard input (Enter to open, arrows to navigate, Enter to activate) within 10 seconds.
- **SC-003**: Keyboard handling must not introduce any measurable regression in average frame time compared to baseline (within ±1%), verifiable via before/after profiling.
- **SC-004**: The background cube animation when the nav panel is maximized on wide screens renders at a visually smooth rate (approximately 15 frames per second or higher) with no perceptible stuttering or jerky motion.
- **SC-005**: On desktop screens (768px+), a first-time keyboard user discovers available shortcuts within 5 seconds of their first key press, via the auto-appearing keyboard legend.
- **SC-006**: Adding a new navigation link to the HTML requires zero JavaScript changes — the keyboard navigation automatically includes the new link in arrow key traversal.
- **SC-007**: No keyboard shortcut creates a conflict with native browser behavior when an interactive element (button, link) has focus — native activation always takes precedence.
- **SC-008**: The application passes WCAG 2.1.1 (Keyboard, Level A) for all interactive elements — the cube interaction and navigation panel are fully operable via keyboard.
- **SC-009**: The keyboard legend never appears on screens narrower than 768px, and respects prefers-reduced-motion for all its transitions.
- **SC-010**: Keyboard feature additions must remain under 2KB gzipped and introduce no new dependencies, network requests, or build output changes.

## Assumptions

- The existing spring physics system (spring coefficient and damping values) provides smooth enough cube centering animation when targets are set to center via Spacebar. No physics parameter tuning is needed.
- The existing shader uniforms (holdProgress and globalGreen) provide sufficient visual feedback for the Spacebar hold — no new shader uniforms or shader modifications are required.
- The existing nav state change event provides reliable notification of all panel state transitions, sufficient for the keyboard module to track nav state without direct DOM polling.
- The 66ms throttle interval (~15 FPS) is perceptually smooth enough for background animation behind the 94% opacity maximized panel overlay. This can be adjusted to 50ms (~20 FPS) or 33ms (~30 FPS) if testing reveals otherwise.
- The 16 navigation links remain organized in sequential DOM order within their sections, making DOM queries a reliable flat index for arrow key traversal.
- The obfuscation build step correctly handles the new keyboard module, as it follows the same patterns as existing modules.
- Tab key navigation continues to work alongside arrow key navigation — they are complementary, not mutually exclusive.
- The keyboard legend's low opacity (0.25) and terminal-aesthetic styling integrate visually with the existing page design without stakeholder design review.

## Dependencies

- **Existing nav state machine**: The keyboard module depends on nav state change events being dispatched for all state transitions (closed/normal/maximized).
- **Existing hold mechanics**: Spacebar reuses the existing pointer-down flag, hold start, and hold release functions, plus the spring physics system. These must remain accessible to the keyboard module.
- **Existing cleanup pattern**: The keyboard module must register its listeners via the same cleanup mechanism used by the main module to ensure proper disposal on page unload.
- **CSS custom properties**: The legend styling depends on existing CSS custom properties for green color, monospace font, and easing functions defined in the HTML.

## Out of Scope

- Moving navigation links from static HTML to a JavaScript configuration module (deferred — may be a future feature if dynamic nav content is needed).
- Full WAI-ARIA Menu pattern (role="menu", role="menuitem") — the Disclosure Navigation pattern with roving tabindex is the chosen approach.
- Type-ahead/search within the navigation panel.
- Keyboard shortcuts for maximize/restore/close panel (these are accessible via Tab to traffic light dots + Enter).
- Gamepad or alternative input device support.
- Automated performance benchmarking infrastructure (manual before/after profiling is sufficient to validate the ±1% frame-time regression threshold).
- Changes to the pointer-based (mouse/touch) interaction system.
