# Feature Specification: Optimize Keyboard Navigation

**Feature Branch**: `005-optimize-keyboard-nav`
**Created**: 2026-03-03
**Status**: Draft
**Input**: User description: "Optimize keyboard navigation for the oddessentials-splash interactive ASCII cube splash page, informed by a 6-specialist expert panel review (UX Designer, UI Engineer, Front-end Architect, Visualization Performance Expert, Accessibility Expert, Devil's Advocate)."
**Constitution Refs**: II, III, V, VIII, X, XI

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Spacebar Holds Cube Regardless of Trigger Button Focus (Priority: P1)

A keyboard user visits the splash page and presses Tab, which lands focus on the nav trigger button (the only focusable element when the menu is closed). The keyboard legend in the bottom-left corner shows `[Space] Hold cube [Enter] Menu`. The user presses and holds Spacebar. The 3D ASCII cube smoothly springs to center, the green sweep shader activates, and the hold-to-explode timer begins — exactly as if no element had focus. The trigger button does NOT open the nav menu. The user releases Space and the cube resumes auto-rotation. The user then presses Enter to open the nav menu, which opens as expected.

**Why this priority**: This is the most frequently encountered keyboard interaction bug. The nav trigger is the ONLY tabbable element when the menu is closed, making this conflict nearly guaranteed for every keyboard user. The legend promises `[Space] Hold cube` but Space activates the button instead — a broken contract with the user. Fixing this eliminates the most confusing keyboard interaction in the product.

**Independent Test**: Can be fully tested by pressing Tab (to focus the trigger), then pressing and holding Space. The cube should center and begin the hold sequence. Enter should still open the menu. Delivers correct spacebar behavior for all keyboard users.

**Acceptance Scenarios**:

1. **Given** the page is loaded and the nav panel is closed, **When** the user presses Tab to focus the nav trigger button and then presses and holds Spacebar, **Then** the cube springs to center, visual hold feedback activates, and the nav menu does NOT open.
2. **Given** the nav trigger button has focus and the nav panel is closed, **When** the user presses Enter, **Then** the nav menu opens normally via native button activation — the Enter key is not intercepted.
3. **Given** the nav trigger button has focus and the user is holding Spacebar (cube hold active), **When** the user presses Enter (triggering native button click), **Then** the nav menu opens AND the spacebar hold is immediately force-released (cube resumes auto-rotation, hold progress clears).
4. **Given** a future focusable element is added to the page (e.g., skip-link, cookie banner), **When** that element has focus and the nav is closed, **Then** Spacebar still holds the cube — the behavior is not limited to a specific allowlist of elements.
5. **Given** the nav panel is open in any state (normal or maximized), **When** any element inside the panel has focus and the user presses Spacebar, **Then** the cube is NOT affected — Space is only active when the nav is closed and focus is outside the panel.
6. **Given** the user presses Space while holding a modifier key (Ctrl, Shift, Alt, Meta), **Then** native browser behavior is preserved and the cube hold does NOT activate.
7. **Given** the page is loaded and `document.activeElement` is the document body, **When** the user presses and holds Spacebar, **Then** the cube hold activates identically to the previous behavior — no regression.

---

### User Story 2 — Reliable First-Link Focus After Menu Opens via Keyboard (Priority: P1)

A keyboard user presses Enter (with no element focused, or with the trigger button focused) to open the navigation panel. The panel opens with its elastic animation, and as soon as the transition completes, focus automatically moves to the first navigation link (GitHub). The link is visually highlighted with a green focus outline and background. The user immediately presses ArrowDown to move to the second link (NPM Packages). The focus movement is deterministic — the first link is always the starting point, never the second.

**Why this priority**: The inconsistent focus placement after menu open is the second most impactful keyboard bug. Users cannot build muscle memory when the starting position is unpredictable. Every enterprise-grade keyboard interface (VS Code, Slack, GitHub) auto-focuses the first item deterministically. This directly affects navigation efficiency and WCAG 2.4.3 compliance.

**Independent Test**: Can be tested by pressing Enter to open the menu 10 times consecutively. Each time, the first link (GitHub) must receive focus. Then press ArrowDown — focus must always move to the second link (NPM Packages). Delivers deterministic keyboard navigation.

**Acceptance Scenarios**:

1. **Given** the page is loaded and `document.activeElement` is the document body, **When** the user presses Enter to open the nav panel, **Then** after the panel open transition completes, focus moves to the first navigation link (GitHub) with a visible green focus indicator.
2. **Given** the nav trigger button has focus (via Tab), **When** the user presses Enter (native button activation opens the panel), **Then** focus moves to the first navigation link after the transition completes — the same behavior as pressing Enter from the body.
3. **Given** the nav panel has just opened and focus is on the first link, **When** the user presses ArrowDown, **Then** focus moves to the second link (NPM Packages) — never to the third or any other position.
4. **Given** the nav panel is opening (transition in progress), **When** the user presses ArrowDown before the transition completes, **Then** focus moves to the first link immediately (via the existing arrow key handler) and the auto-focus callback does NOT override the user's position when the transition ends.
5. **Given** the user opens the nav panel via mouse click on the trigger button, **When** the panel finishes opening, **Then** focus does NOT automatically move to the first link — mouse users retain their natural focus position.
6. **Given** the user opens the nav panel via touch tap on the trigger button, **When** the panel finishes opening, **Then** focus does NOT automatically move to the first link — touch users retain their natural focus position.
7. **Given** the user has `prefers-reduced-motion: reduce` enabled, **When** they press Enter to open the nav, **Then** the panel transition is near-instant (0.01ms) and focus still moves reliably to the first link via the safety timeout mechanism.
8. **Given** the nav panel is opening and the user presses Escape before the transition completes, **Then** the panel closes, the auto-focus callback is cancelled, and no stale focus operation occurs.

---

### User Story 3 — Keyboard Legend Accurately Reflects Available Actions (Priority: P2)

A keyboard user on a desktop screen (768px or wider) tabs to the nav trigger button. The keyboard legend in the bottom-left corner continues to show `[Space] Hold cube [Enter] Menu` — accurately reflecting that Space will hold the cube and Enter will open the menu. The legend does not change based on which element has focus, because the keyboard shortcuts work consistently regardless of focus position (when the nav is closed). When the user opens the nav panel, the legend updates to show `[↑↓] Navigate [Enter] Select [Esc] Close`.

**Why this priority**: The legend serves as the keyboard user's primary discovery mechanism for available shortcuts. After fixing Issue 1 (Space works on trigger), the legend content is accurate in all states without needing context-dependent updates. This story confirms the legend's accuracy is maintained as a consequence of the other fixes.

**Independent Test**: Can be tested by loading the page, waiting for the legend to appear, verifying it shows `[Space] Hold cube [Enter] Menu`, then tabbing to the trigger and confirming the legend content has not changed. Then open the menu and verify the legend updates to nav-mode shortcuts.

**Acceptance Scenarios**:

1. **Given** the page is loaded on a desktop screen (768px+) and the nav is closed, **When** the legend is visible, **Then** it displays `[Space] Hold cube [Enter] Menu` regardless of whether the trigger button or the document body has focus.
2. **Given** the nav panel is open, **When** the legend is visible, **Then** it displays `[↑↓] Navigate [Enter] Select [Esc] Close`.
3. **Given** the user is holding Spacebar (cube hold active) with the trigger button focused, **When** the legend is visible, **Then** it still shows `[Space] Hold cube [Enter] Menu` — the content correctly reflects the active behavior.

---

### User Story 4 — Event Contract Accuracy for Keyboard Dispatching (Priority: P3)

A developer maintaining the codebase reviews the keyboard events contract documentation. The contract accurately describes the inverted guard pattern for the `space-hold-start` action: "Dispatched when Space keydown fires, nav is closed, and `document.activeElement` is NOT inside the nav panel." The contract does not reference a specific allowlist of elements, reflecting the future-proof blocklist approach.

**Why this priority**: Documentation accuracy ensures maintainability. The event contract is the authoritative reference for how keyboard.js, nav.js, and main.js communicate. An outdated contract leads to incorrect assumptions during future development.

**Independent Test**: Can be tested by reading the contract document and comparing it to the actual guard conditions in keyboard.js. All dispatch conditions must match.

**Acceptance Scenarios**:

1. **Given** the keyboard events contract document exists, **When** a developer reads the `space-hold-start` dispatcher condition, **Then** it describes the inverted guard: "nav is closed AND focus is not inside the nav panel" — not an allowlist of specific elements.
2. **Given** a new feature adds a focusable element outside the nav panel, **When** a developer reviews the contract, **Then** the contract's guard description correctly implies Space will work when that element has focus without needing a contract update.

---

### Edge Cases

- **Space held + Enter pressed simultaneously**: If the user holds Space on the trigger (cube hold active) and then presses Enter, the nav opens via native button activation. The `nav-state-change` event fires, which force-releases the spacebar hold (FR-010 from the 004-keyboard-nav spec). The cube resumes auto-rotation. No dual-action conflict.
- **Rapid Enter presses after open**: If the user presses Enter rapidly after the panel opens, the `transitioning` guard in nav.js prevents double-toggling during the animation. No additional guard needed.
- **transitionend never fires (interrupted transition)**: If the panel open transition is interrupted (e.g., Escape pressed during open), `closePanel()` resets `navLinks` to an empty array. The safety timeout fires harmlessly — `setActiveLink(0)` returns early because `navLinks.length === 0`.
- **User navigates during transition**: If the user presses ArrowDown during the panel open transition (before transitionend fires), the arrow key handler sets `activeNavIndex` to 0 and focuses the first link. When transitionend fires, the auto-focus callback checks `activeNavIndex === -1` and skips the focus call since the user has already navigated.
- **Screen readers in browse mode**: Screen readers consume Space/Enter in browse mode before events reach the page. The page handlers never fire, so there is no conflict. In focus/forms mode, screen readers pass keys through to the DOM, and our handlers work as designed.
- **`:focus-visible` browser support**: All modern browsers (Chrome 86+, Firefox 85+, Safari 15.4+, Edge 86+) support `:focus-visible`. The `:focus-visible` check returns `false` for mouse-initiated focus and `true` for keyboard-initiated focus, enabling reliable input modality detection.
- **Safety timeout + reduced motion**: With `prefers-reduced-motion: reduce`, CSS transitions complete in 0.01ms. The `transitionend` event fires nearly instantly in all tested browsers. The safety timeout (400ms) serves as a fallback but is never needed in practice.
- **Panel open from keyboard dispatch vs. native button click**: When keyboard.js dispatches `nav-toggle` (body has focus), the handler calls `openPanel()` directly and sets up auto-focus. When the user presses Enter on the focused trigger, native button activation fires `openPanel()` via the click handler. The `:focus-visible` detection inside `openPanel()` handles this path, ensuring auto-focus occurs for keyboard-initiated Enter on the trigger. Mouse click on the trigger does NOT match `:focus-visible`, so no auto-focus occurs.
- **Obfuscation safety**: All code changes use string literals (`'Space'`, `'opacity'`, `':focus-visible'`) and DOM API calls, which javascript-obfuscator preserves. No identifier-dependent patterns are at risk.

## Requirements *(mandatory)*

### Functional Requirements

**Spacebar Guard Inversion:**

- **FR-001**: The keyboard module MUST activate the spacebar cube-hold when `navState === 'closed'` AND `document.activeElement` is NOT contained within the nav panel element — replacing the current `document.activeElement === document.body` allowlist guard with a `!panel.contains(document.activeElement)` blocklist guard.
- **FR-002**: The keyboard module MUST call `preventDefault()` on the Space keydown event when the inverted guard matches, suppressing native button activation behavior on any focused element (including the nav trigger button).
- **FR-003**: The keyboard module MUST continue to block spacebar cube-hold when `navState !== 'closed'` — the nav-state guard takes precedence over the focus guard.
- **FR-004**: The keyboard module MUST continue to ignore Space events with modifier keys (Ctrl, Shift, Alt, Meta) and key repeat events — all existing guards are preserved.
- **FR-005**: The keyboard module MUST continue to force-release any active spacebar hold when the nav panel opens (via the existing `nav-state-change` listener), ensuring clean state transitions when Enter opens the nav during an active Space hold.

**Deterministic First-Link Focus on Keyboard Open:**

- **FR-006**: The nav module MUST auto-focus the first navigation link after the panel open transition completes, but ONLY when the panel was opened via keyboard interaction (not mouse or touch).
- **FR-007**: The nav module MUST detect keyboard-initiated opens by checking `trigger.matches(':focus-visible')` inside `openPanel()`, using the browser's built-in input modality heuristic to distinguish keyboard from pointer activation.
- **FR-008**: The nav module MUST use a `transitionend` listener on the panel's `opacity` property to time the auto-focus call, with a safety timeout (400ms) as a fallback if `transitionend` does not fire (e.g., interrupted transitions or browser quirks).
- **FR-009**: The nav module MUST guard the auto-focus callback with an `activeNavIndex === -1` check — if the user has already navigated via arrow keys during the transition, the auto-focus MUST NOT override their position.
- **FR-010**: The nav module MUST clean up the `transitionend` listener and safety timeout when `closePanel()` is called, preventing stale focus operations on a closing or closed panel.
- **FR-011**: The keyboard-action handler for `nav-toggle` MUST call `openPanel()` directly instead of using the `trigger.click()` indirection, and MUST set up its own `transitionend`-based auto-focus with the same `activeNavIndex === -1` guard — covering the path where keyboard Enter is pressed from the document body.
- **FR-012**: When the trigger button has focus and the user presses Enter, native button activation fires `openPanel()` via the click handler. The `:focus-visible` detection inside `openPanel()` MUST handle this path, ensuring auto-focus occurs for keyboard-initiated Enter on the trigger.

**Preserved Behaviors:**

- **FR-013**: All existing pointer-based (mouse and touch) interactions MUST remain unaffected — no regression in click, hold, or hover behavior.
- **FR-014**: The existing keyboard legend content, show/hide timing, and state-based updates MUST remain unchanged — the legend already accurately reflects available shortcuts after the spacebar fix.
- **FR-015**: The existing arrow key navigation (ArrowDown, ArrowUp, Home, End), Escape key handling, focus trap in maximized state, and roving tabindex pattern MUST remain unchanged.
- **FR-016**: The existing `prefers-reduced-motion` respect for all transitions and scroll behavior MUST remain unchanged.

**Assistive Technology Validation:**

- **FR-017**: The spacebar override behavior MUST be validated with NVDA (Windows) and VoiceOver (macOS/iOS) in both focus mode and browse mode before release, confirming that the cube hold activates correctly and the trigger button remains activatable via Enter.

### Key Entities

- **Focus Guard Pattern**: The conditional logic in the keyboard module that determines whether a keystroke should be intercepted as an application shortcut or allowed to pass through as native behavior. Transitions from an allowlist pattern (specific elements) to a blocklist pattern (anything outside the nav panel).
- **Input Modality Detection**: The mechanism for distinguishing keyboard-initiated opens from pointer-initiated opens, using the browser's `:focus-visible` CSS pseudo-class matching via `element.matches(':focus-visible')`.
- **Auto-Focus Lifecycle**: The transitionend listener + safety timeout pair that manages post-open focus placement, including cleanup on panel close and guard against overriding user navigation.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A keyboard user who presses Tab then Space experiences the cube hold interaction 100% of the time — the nav menu never opens unexpectedly via spacebar, verified across 20 consecutive attempts.
- **SC-002**: A keyboard user who opens the nav panel via Enter has focus placed on the first navigation link (GitHub) 100% of the time — the first ArrowDown always moves to the second link (NPM Packages), verified across 20 consecutive attempts.
- **SC-003**: A mouse user who clicks the nav trigger button does NOT experience any automatic focus movement to the first link — the mouse interaction path remains completely unchanged, verified across 10 consecutive attempts.
- **SC-004**: The keyboard legend content remains accurate in all states: `[Space] Hold cube [Enter] Menu` when nav is closed (regardless of focus), and `[↑↓] Navigate [Enter] Select [Esc] Close` when nav is open.
- **SC-005**: The spacebar override behavior passes NVDA and VoiceOver testing in both focus mode and browse mode — the cube hold activates correctly and the trigger button responds to Enter activation.
- **SC-006**: No measurable regression in average frame time compared to baseline (within ±1%), verifiable via before/after profiling — the changes add zero steady-state per-frame cost.
- **SC-007**: The feature adds zero new runtime dependencies, zero external network requests, and introduces no build output changes beyond the modified source files.
- **SC-008**: If a new focusable element is added to the page outside the nav panel (e.g., skip-link), spacebar cube-hold works without any code changes — the blocklist guard is inherently extensible.

## Expert Review Panel

This specification was informed by a 6-specialist review panel:

| Role | Key Finding | Mandatory Action |
|------|------------|-----------------|
| **UX Designer** | "The legend is a promise." Space must hold cube when legend says so. Enter-to-first-link auto-focus matches VS Code/Slack/GitHub patterns. | Invert guard; use transitionend for focus timing |
| **UI Engineer** | keydown fires before native click in all browsers. preventDefault() reliably suppresses button activation. visibility:visible applied synchronously with .open class. | Single-line guard change; remove rAF, use transitionend + safety timeout |
| **Front-end Architect** | keyboard.js already references panel (line 7). Inverted guard creates no new coupling. Event contract needs updating. Focus policy belongs in caller, but `:focus-visible` compromise handles the "Enter on trigger" gap. | Update keyboard-events contract; call openPanel() directly from keyboard-action handler |
| **Visualization Performance Expert** | Zero frame budget impact from guard change. focus() causes ~0.5ms one-time layout (3% of one frame, not per-frame). Spring physics + hold shader = 0.4% steady-state budget. | No throttle changes needed; keep 66ms maximized throttle |
| **Accessibility Expert** | Overriding Space on a button deviates from APG Button Pattern (informative, not normative). Enter still works. Auto-focus first link is explicitly supported by APG Disclosure Pattern. All WCAG criteria PASS. | Mandatory NVDA + VoiceOver validation before release |
| **Devil's Advocate** | Found 2 real bugs: (1) transitionend can override user's arrow-key navigation during transition, (2) unconditional auto-focus in openPanel() breaks mouse/touch. Found 1 architectural risk: allowlist guard not future-proof. | Guard auto-focus with activeNavIndex === -1; detect keyboard via :focus-visible; invert guard to blocklist |

## Risk Assessment

| # | Risk | Severity | Mitigation |
|---|------|----------|------------|
| 1 | Overriding Space on trigger button violates APG Button Pattern expectation | MEDIUM | Enter still activates the button. The APG Button Pattern is informative (not a W3C Recommendation). This is an application-level override in an immersive WebGL experience, not a standard form. Legend communicates behavior. Mandatory NVDA/VoiceOver validation before release. |
| 2 | transitionend overrides user's arrow-key navigation during panel open transition | HIGH | Guard auto-focus callback with `activeNavIndex === -1` check. If user has already navigated, skip auto-focus. |
| 3 | Mouse/touch users get unwanted auto-focus on first link | HIGH | Use `:focus-visible` on trigger button to detect keyboard-initiated opens. Only auto-focus for keyboard opens. |
| 4 | transitionend listener not cleaned up on rapid open/close | MEDIUM | Clean up listener and safety timeout in `closePanel()`. closePanel() resets navLinks to empty, so stale callbacks are harmless even if cleanup races. |
| 5 | Future focusable elements break Space guard | MEDIUM | Inverted blocklist guard (`!panel.contains(activeElement)`) is inherently extensible — no code changes needed when new elements are added outside the panel. |
| 6 | `:focus-visible` not supported in older browsers | LOW | Supported in Chrome 86+, Firefox 85+, Safari 15.4+, Edge 86+. The site already requires ES Modules + Three.js, which have similar browser requirements. Fallback: if `matches(':focus-visible')` throws, treat as non-keyboard (no auto-focus) — safe degradation. |
| 7 | Zero automated tests | HIGH (systemic) | Pre-existing risk. The `tests/` directory is empty. All fixes must be verified through manual testing. Recommend establishing test infrastructure as a separate initiative. |

## Assumptions

- The inverted guard `!panel.contains(document.activeElement)` is safe when the panel is closed because `visibility: hidden` and `pointer-events: none` prevent any element inside the panel from receiving focus. No panel-internal element can be `document.activeElement` when the panel is closed.
- The `trigger.matches(':focus-visible')` API returns `true` when the trigger received focus via keyboard (Tab) and `false` when it received focus via mouse click. This is the standard behavior defined in the CSS Selectors Level 4 specification and implemented consistently across all supported browsers.
- The existing `transitionend` event on the panel's `opacity` property fires reliably for the 0.3s open transition in all supported browsers, including when `prefers-reduced-motion: reduce` sets the duration to 0.01ms.
- The 400ms safety timeout exceeds the panel's opacity transition (300ms), providing a reliable fallback window if `transitionend` does not fire (e.g., interrupted transitions or browser quirks). It is conservative enough to always fire after the opacity transition, even in degraded performance conditions.
- The existing keyboard events contract (`specs/004-keyboard-nav/contracts/keyboard-events.md`) is the authoritative reference for inter-module communication and must be updated alongside the code changes.
- The obfuscation build step handles the modified code patterns correctly, as they follow the same string-literal and DOM-API patterns as existing code.

## Dependencies

- **Existing keyboard module**: `src/keyboard.js` — the spacebar guard inversion modifies the Space keydown handler.
- **Existing nav module**: `src/nav.js` — the focus management changes modify the `openPanel()` function and the `keyboard-action` handler.
- **Existing keyboard events contract**: `specs/004-keyboard-nav/contracts/keyboard-events.md` — must be updated to reflect the inverted guard pattern.
- **CSS transition timing**: The auto-focus mechanism depends on the existing CSS `opacity` transition on `.nav-panel.open` (0.3s smooth-ease, 0s visibility delay).
- **`:focus-visible` browser support**: Required for input modality detection. Supported by the same browser versions that support the existing ES Module + Three.js stack.

## Out of Scope

- Adding automated test infrastructure (recommended as a separate initiative)
- Changes to pointer-based (mouse/touch) interaction behavior
- Changes to the keyboard legend content or timing logic
- Changes to the arrow key navigation, Escape handling, focus trap, or roving tabindex patterns
- Changes to the 66ms WebGL throttle when nav is maximized
- Changes to the panel maximize/restore transitions
- Adding additional keyboard shortcuts beyond the existing set (Space, Enter, Arrows, Home, End, Escape)
- WCAG AAA compliance (the project targets WCAG 2.2 AA per the constitution)

## Files Changed

| File | Changes | Estimated Lines |
|------|---------|----------------|
| src/keyboard.js | Invert Space guard from `activeElement === body` to `!panel.contains(activeElement)` | ~+1 / -1 net |
| src/nav.js | Add `:focus-visible` detection in `openPanel()` with transitionend + safety timeout + `activeNavIndex === -1` guard; clean up listener/timeout in `closePanel()`; update keyboard-action `nav-toggle` handler to call `openPanel()` directly with transitionend-based auto-focus | ~+30 / -5 net |
| specs/004-keyboard-nav/contracts/keyboard-events.md | Update `space-hold-start` dispatcher condition to reflect inverted guard pattern | ~+2 / -2 net |
