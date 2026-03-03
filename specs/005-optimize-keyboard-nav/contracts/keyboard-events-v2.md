# Contract: Keyboard Action Events (v2)

**Feature**: 005-optimize-keyboard-nav | **Date**: 2026-03-03
**Supersedes**: 004-keyboard-nav/contracts/keyboard-events.md (v1)

## Overview

Internal CustomEvent contract between `keyboard.js` (dispatcher) and `main.js`/`nav.js` (consumers). All events are dispatched on `document` using the standard `CustomEvent` constructor with a `detail` object.

## Changes from v1

| Change | v1 (004) | v2 (005) |
|--------|----------|----------|
| `space-hold-start` dispatcher guard | `activeElement === document.body` | `!panel.contains(document.activeElement)` |
| `nav-toggle` consumer behavior | `trigger.click()` + rAF focus | `openPanel()` directly + transitionend auto-focus |

## Event: `keyboard-action`

### Schema

```
CustomEvent('keyboard-action', {
  detail: {
    action: string,       // Required. Action identifier.
    direction?: string    // Optional. Navigation direction for 'nav-focus' action.
  }
})
```

### Actions

| action | direction | Dispatcher Condition | Consumer | Consumer Behavior |
|--------|-----------|---------------------|----------|-------------------|
| `space-hold-start` | — | `e.code === 'Space'`, `!e.repeat`, `navState === 'closed'`, `!panel.contains(document.activeElement)`, no modifier keys | main.js | Set `isPointerDown=true`, `pointerX=0`, `pointerY=0`, call `startHold()` |
| `space-hold-end` | — | `e.code === 'Space'` keyup OR window blur OR navState changes to non-closed | main.js | Call `handleUp()` |
| `nav-toggle` | — | `e.key === 'Enter'`, `!e.repeat`, `navState === 'closed'`, `activeElement === document.body`, `!trigger.disabled`, no modifier keys | nav.js | Call `openPanel()` directly; set up `transitionend` listener + 400ms safety timeout to call `setActiveLink(0)` if `activeNavIndex === -1` |
| `nav-focus` | `'down'` | `e.key === 'ArrowDown'`, `navState !== 'closed'` | nav.js | Move `activeNavIndex` forward with wrap, call `setActiveLink()` |
| `nav-focus` | `'up'` | `e.key === 'ArrowUp'`, `navState !== 'closed'` | nav.js | Move `activeNavIndex` backward with wrap, call `setActiveLink()` |
| `nav-focus` | `'first'` | `e.key === 'Home'`, `navState !== 'closed'` | nav.js | Set `activeNavIndex = 0`, call `setActiveLink()` |
| `nav-focus` | `'last'` | `e.key === 'End'`, `navState !== 'closed'` | nav.js | Set `activeNavIndex = navLinks.length - 1`, call `setActiveLink()` |

### Auto-Focus on Keyboard Open (new in v2)

When the nav panel opens via keyboard interaction, the first navigation link receives focus after the panel's opacity transition completes. Two paths trigger this:

1. **keyboard-action `nav-toggle`** (Enter from body): The consumer calls `openPanel()` directly and registers a `transitionend` listener with `activeNavIndex === -1` guard.

2. **Native Enter on focused trigger** (Enter on trigger → click handler → `openPanel()`): Inside `openPanel()`, `trigger.matches(':focus-visible')` detects keyboard-initiated focus and sets up the same `transitionend` + safety timeout auto-focus.

**Guard**: Auto-focus is skipped if `activeNavIndex !== -1` (user navigated during transition).

**Cleanup**: `closePanel()` removes the `transitionend` listener and clears the safety timeout.

## Event: `nav-state-change` (unchanged from v1)

### Schema

```
CustomEvent('nav-state-change', {
  detail: {
    state: 'closed' | 'normal' | 'maximized'
  }
})
```

### Consumer behavior in keyboard.js

- Update `navState` variable
- If `navState !== 'closed'` and `isSpaceHeld === true`: dispatch `space-hold-end` (force-release)
- Update legend content mode (cube-active vs nav-open)

## Backward Compatibility

- The `nav-state-change` event contract is unchanged from v1. Existing consumer in main.js (throttle interval) is unaffected.
- The `keyboard-action` event schema (`{ action, direction? }`) is unchanged. Only dispatcher guard conditions and consumer implementation details changed.
- The `space-hold-start` / `space-hold-end` consumer in main.js requires zero changes — the event payload is identical.
