# Research: Optimize Keyboard Navigation

**Feature**: 005-optimize-keyboard-nav | **Date**: 2026-03-03

## R-001: Inverted Focus Guard Pattern for Spacebar

**Decision**: Replace `document.activeElement === document.body` with `!panel.contains(document.activeElement)` as the focus guard for spacebar cube-hold activation.

**Rationale**: The allowlist pattern (`=== body`) breaks whenever a new focusable element is added to the page (trigger button, skip-links, cookie banners). The blocklist pattern (`!panel.contains()`) is inherently extensible — Space works everywhere except inside the open nav panel. When the nav is closed, `visibility: hidden` and `pointer-events: none` prevent any panel-internal element from receiving focus, so the guard always passes for any element outside the panel.

**Alternatives considered**:
- **Option A — Expand allowlist** (`=== body || === trigger`): Fixes the immediate bug but requires manual updates for every new focusable element. Rejected for fragility.
- **Option B — Remove guard entirely**: Would allow Space to fire inside the open nav panel, conflicting with link selection. Rejected for correctness.
- **Option C — Use navState check only**: `navState === 'closed'` alone would be sufficient IF no panel-internal elements could receive focus when closed — but this relies on CSS, not DOM state. The `!panel.contains()` guard provides defense-in-depth. Considered but the combined approach (navState + !panel.contains) is safer.

**Expert source**: Devil's Advocate stress-test, confirmed by Front-end Architect (no new coupling — keyboard.js already references `panel` at line 7).

---

## R-002: `:focus-visible` Input Modality Detection

**Decision**: Use `trigger.matches(':focus-visible')` inside `openPanel()` to detect keyboard-initiated opens and only auto-focus the first link for keyboard users.

**Rationale**: `:focus-visible` is the browser's built-in heuristic for distinguishing keyboard focus from pointer focus. When the trigger receives focus via Tab, `:focus-visible` matches. When it receives focus via mouse click, it does not. This eliminates the need for custom tracking flags or event-source detection.

**Alternatives considered**:
- **Option A — Pass `{ keyboard: true }` flag from dispatch**: Covers the keyboard.js dispatch path but not the "Enter on focused trigger" path (native button activation). Would require modifying the click handler too. Rejected for incomplete coverage.
- **Option B — Track last input type globally**: Add `lastInputType = 'keyboard' | 'pointer'` state updated on keydown/pointerdown. Works but adds global state and coupling. Rejected for over-engineering.
- **Option C — Use `event.detail === 0` on click**: Click events from keyboard have `detail === 0`. Works for the click handler but doesn't cover the keyboard-action dispatch path. Rejected for incomplete coverage.

**Browser support**: Chrome 86+, Firefox 85+, Safari 15.4+, Edge 86+. These are the same versions required by the existing ES Module + Three.js stack. The site's existing `:focus-visible` CSS styles (styles.css lines 534-548) confirm this API is already relied upon.

**Expert source**: Front-end Architect (compromise for "Enter on trigger" gap), Accessibility Expert (WCAG-compliant).

---

## R-003: transitionend + Safety Timeout for Auto-Focus Timing

**Decision**: Use a `transitionend` listener on the panel's `opacity` property to time auto-focus, with a 400ms safety timeout as fallback.

**Rationale**: The current `requestAnimationFrame` deferral creates a race condition — rAF fires ~16ms after `openPanel()`, but the CSS opacity transition takes 300ms. The `focusin` listener (nav.js line 219) can sync `activeNavIndex` during this window, causing the subsequent `setActiveLink(0)` to appear to "skip" to the second item. Using `transitionend` ensures focus is placed after the transition completes, eliminating the race.

**Alternatives considered**:
- **Option A — Keep rAF**: The current approach. Works ~90% of the time but has the documented race condition. Rejected for unreliability.
- **Option B — Use `setTimeout(300)`**: Hardcodes the transition duration. Fragile if CSS changes. Rejected.
- **Option C — Use `requestAnimationFrame` chain (double-rAF)**: Sometimes used to ensure a paint cycle. Still doesn't guarantee transition completion. Rejected.

**Safety timeout value**: 400ms chosen as the worst-case CSS transition duration (0.5s transform) minus margin. Conservative enough to always fire after the transition in degraded conditions. If `transitionend` fires first, the timeout is cleared.

**Cleanup**: The `transitionend` listener and safety timeout must be cleaned up in `closePanel()` to prevent stale focus operations. This is achieved by storing references to both and clearing them on close.

**Expert source**: UI Engineer (visibility:visible applied synchronously), Performance Expert (one-time cost only).

---

## R-004: activeNavIndex === -1 Guard for User Navigation Override

**Decision**: Guard the auto-focus callback with `activeNavIndex === -1` — if the user has already navigated via arrow keys during the transition, skip auto-focus.

**Rationale**: During the 300ms opacity transition, the user can press ArrowDown (which works because `initNavLinks()` is called synchronously in `openPanel()`). If the user navigates to link index 2, `activeNavIndex` becomes 2. When `transitionend` fires, the callback checks `activeNavIndex === -1` and skips the `setActiveLink(0)` call, preserving the user's position.

**Alternatives considered**:
- **Option A — No guard**: Auto-focus always fires, overriding user navigation. Rejected — this is the existing bug.
- **Option B — Track `userNavigated` boolean**: Explicit flag set on arrow key handler. Works but `activeNavIndex === -1` already encodes this state. Rejected for redundancy.

**Expert source**: Devil's Advocate (found this as a real bug in the proposed transitionend approach).

---

## R-005: Direct openPanel() Call vs. trigger.click() Indirection

**Decision**: The keyboard-action handler for `nav-toggle` MUST call `openPanel()` directly instead of `trigger.click()`, and set up its own transitionend-based auto-focus.

**Rationale**: The `trigger.click()` indirection chain is: keyboard-action → trigger.click() → click handler → openPanel(). This indirection means the keyboard-action handler cannot control post-open focus behavior — it must rely on rAF to "chase" the open transition. Calling `openPanel()` directly allows the handler to set up the transitionend listener immediately after opening.

**The "Enter on focused trigger" gap**: This path (native Enter → click handler → openPanel()) is NOT covered by the keyboard-action dispatch. The `:focus-visible` detection inside `openPanel()` handles this — when the trigger has keyboard focus, `openPanel()` detects it and sets up auto-focus regardless of how it was called.

**Alternatives considered**:
- **Option A — Keep trigger.click()**: Maintains indirection but requires the rAF approach for focus timing. Rejected — this is the root cause of the race condition.
- **Option B — Move all focus logic into openPanel()**: Simpler but couples openPanel() to keyboard concerns. The compromise is: openPanel() handles the `:focus-visible` detection (minimal awareness), and the keyboard-action handler can also set up its own focus if needed (belt and suspenders).

**Expert source**: Front-end Architect (keep focus policy in caller), Devil's Advocate (found the "Enter on trigger" gap).

---

## R-006: preventDefault() on Spacebar When Trigger Has Focus

**Decision**: Call `e.preventDefault()` on Space keydown when the inverted guard matches, suppressing native button activation on the trigger.

**Rationale**: Without `preventDefault()`, the Space keydown would bubble to native button behavior after our handler fires, causing both cube-hold AND menu toggle. The `preventDefault()` call is already present in the current code (keyboard.js line 113) — the only change is the guard condition that gates entry into this code path.

**DOM event ordering confirmation**: keydown fires before native button activation in all browsers. `preventDefault()` on keydown Space reliably suppresses the native click that would otherwise fire on Space keyup.

**Expert source**: UI Engineer (DOM event ordering confirmed across all browsers).
