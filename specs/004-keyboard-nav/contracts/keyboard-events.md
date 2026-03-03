# Contract: Keyboard Action Events

**Feature**: 004-keyboard-nav | **Date**: 2026-03-03

## Overview

Internal CustomEvent contract between `keyboard.js` (dispatcher) and `main.js`/`nav.js` (consumers). All events are dispatched on `document` using the standard `CustomEvent` constructor with a `detail` object.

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

## Event: `nav-state-change` (existing, consumed by keyboard.js)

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

- The `nav-state-change` event contract is unchanged. Existing consumer in main.js (throttle interval) is unaffected.
- The new `keyboard-action` event is additive. If keyboard.js is removed, main.js and nav.js simply never receive keyboard-action events — no errors.
