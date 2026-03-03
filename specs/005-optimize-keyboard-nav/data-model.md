# Data Model: Optimize Keyboard Navigation

**Feature**: 005-optimize-keyboard-nav | **Date**: 2026-03-03

## Overview

This feature has no persistent data entities. All state is transient, held in JavaScript module scope during the page session. The "entities" below describe the runtime state objects that are created or modified by the feature changes.

## Entity: Focus Guard State (keyboard.js)

**Description**: The conditional logic determining whether a Space keydown activates the cube-hold behavior.

| Field | Type | Before (004) | After (005) |
|-------|------|-------------|-------------|
| `navState` | `'closed' \| 'normal' \| 'maximized'` | Guard: `=== 'closed'` | Guard: `=== 'closed'` (unchanged) |
| `activeElement` check | DOM comparison | `=== document.body` (allowlist) | `!panel.contains(activeElement)` (blocklist) |
| `isSpaceHeld` | `boolean` | Set true on match | Set true on match (unchanged) |

**State transition**: `navState === 'closed' && !panel.contains(document.activeElement)` → `isSpaceHeld = true` → dispatch `space-hold-start`.

**Validation**: `panel.contains()` returns `false` for any element outside the panel, including `document.body`, trigger button, and any future focusable elements. When the panel is closed (`visibility: hidden`), no panel-internal element can be `document.activeElement`.

---

## Entity: Auto-Focus Lifecycle (nav.js)

**Description**: The transient state managing post-open focus placement for keyboard-initiated opens.

| Field | Type | Purpose | Lifecycle |
|-------|------|---------|-----------|
| `openTransitionHandler` | `Function \| null` | Reference to the `transitionend` callback for cleanup | Created in `openPanel()` when `:focus-visible` matches; cleared in `closePanel()` or after firing |
| `openSafetyTimer` | `number \| null` | Reference to the 400ms safety timeout | Created alongside `openTransitionHandler`; cleared on `transitionend` fire or in `closePanel()` |
| `activeNavIndex` | `number` | Roving tabindex position; `-1` means "no user navigation yet" | Set to `-1` by `initNavLinks()`; updated by `setActiveLink()` or `focusin` sync; checked by auto-focus guard |

**State transitions**:
1. `openPanel()` called → `initNavLinks()` sets `activeNavIndex = -1`
2. If `trigger.matches(':focus-visible')`:
   - Register `transitionend` listener on panel (opacity property)
   - Start 400ms safety timeout
3. `transitionend` fires OR safety timeout fires:
   - Check `activeNavIndex === -1` → if true, call `setActiveLink(0)` → focus first link
   - If `activeNavIndex !== -1`, skip (user already navigated)
   - Clear the other mechanism (timeout clears listener reference, listener clears timeout)
4. `closePanel()` called at any point:
   - Remove `transitionend` listener if registered
   - Clear safety timeout if active
   - `resetNavLinks()` empties `navLinks[]`, making any stale callback harmless

---

## Entity: Input Modality Detection (nav.js)

**Description**: The mechanism for distinguishing keyboard-initiated opens from pointer-initiated opens.

| Signal | API | Returns `true` | Returns `false` |
|--------|-----|----------------|-----------------|
| Keyboard focus | `trigger.matches(':focus-visible')` | Tab → trigger → Enter/click | Mouse click on trigger, Touch tap on trigger |

**No persistent state**: This is a point-in-time query against the DOM. No state variable is stored — the check happens inside `openPanel()` at call time.

---

## Entity: Keyboard Events Contract Update

**Description**: Changes to the `keyboard-action` event dispatch conditions.

| Action | Before (004) | After (005) |
|--------|-------------|-------------|
| `space-hold-start` | `activeElement === document.body` | `!panel.contains(activeElement)` |
| `nav-toggle` | Unchanged dispatcher condition | Consumer change: `openPanel()` directly instead of `trigger.click()` |

**Backward compatibility**: The event schema (`{ action, direction? }`) is unchanged. Only the dispatcher guard condition and consumer implementation change.
