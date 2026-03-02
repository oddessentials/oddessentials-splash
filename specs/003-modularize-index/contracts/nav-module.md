# Contract: Nav Module Interface

**Feature**: 003-modularize-index | **Date**: 2026-03-02

## Purpose

Defines the interface contract for `src/nav.js` — the extracted nav interaction module. This is a side-effect module with no exports.

## Module Type

- **ES Module**: `src/nav.js`
- **Import style**: Side-effect import (`import './nav.js'` — no named exports)
- **Execution**: Self-executing on import (all logic runs at top level)
- **Dependencies**: DOM elements only (no library imports)

## DOM Element Dependencies

The module MUST find these elements via `document.getElementById()`:

| Element ID | Type | Required | Failure Mode |
|------------|------|----------|-------------|
| `navTrigger` | `<button>` | Yes | Early return — trigger stays disabled, no listeners registered, WebGL unaffected |
| `navPanel` | `<nav>` | Yes | Early return — panel stays hidden, no listeners registered, WebGL unaffected |
| `navTriggerIcon` | `<span>` | Yes | Icon morph skipped (null-safe — morph lines use optional access) |

**Null Guard Contract**: If `navTrigger` or `navPanel` is null, the module MUST return immediately without registering any event listeners or modifying any DOM state. This prevents a TypeError from killing the module graph (which would block WebGL initialization in main.js). The guard MUST be a single early-return check at the top of the module, before any `addEventListener` or property assignment.

## HTML Contract

The trigger button MUST be authored as:

```html
<button class="nav-trigger" id="navTrigger" disabled
        aria-label="Toggle navigation" aria-expanded="false" aria-controls="navPanel">
  <span class="nav-trigger-icon" id="navTriggerIcon">&#9776;</span>
</button>
```

Key attributes:
- `disabled` — Prevents click AND Tab focus until module init (FR-008)
- `aria-expanded="false"` — Initial ARIA state
- `aria-controls="navPanel"` — Links to panel element

## Behavioral Contract

### Toggle Function

On trigger click:
1. Toggle `isOpen` boolean
2. Toggle `.open` class on both `panel` and `trigger`
3. Set `trigger.setAttribute('aria-expanded', isOpen)`
4. Morph icon: `&#9776;` (hamburger) when closed, `&#10005;` (X) when open
5. If opening AND `navigator.vibrate` exists: `navigator.vibrate(15)`

### Event Listeners

| Event | Target | Condition | Action |
|-------|--------|-----------|--------|
| `click` | `trigger` | Always | `stopPropagation()` + `toggleNav()` |
| `click` | `document` | `isOpen && !panel.contains(target) && target !== trigger` | `toggleNav()` (close) |
| `keydown` | `document` | `e.key === 'Escape' && isOpen` | `toggleNav()` + `trigger.focus()` |
| `click` | `panel` | Always | `stopPropagation()` (prevent outside-click close) |

### Trigger Enable (FR-008 Safety Invariant)

After all event listeners are registered, the module MUST enable the trigger:

```javascript
trigger.disabled = false;
```

This is the last action in the module. It ensures:
- The trigger was non-interactive until init completed
- All event handlers are registered before the first possible user interaction
- `disabled = false` restores Tab focus order and pointer-events (the inline CSS safety default `.nav-trigger[disabled] { pointer-events: none; }` stops matching when `disabled` is removed, so pointer-events naturally reverts to the default)

### Focus Behavior

- Enabling the trigger (`disabled = false`) MUST NOT call `trigger.focus()` — it must not steal focus
- The enable transition must not trap focus or leave focus on an unreachable node
- After enable, the trigger is keyboard-reachable (Tab) and activatable (Enter/Space)

## WebGL Integration

The nav module does NOT communicate with the WebGL module. The WebGL module (`src/main.js`) independently checks nav state:

```javascript
// In main.js — pointer interaction guard
if (navPanel && navPanel.classList.contains('open')) return;
```

This guard prevents WebGL pointer interactions when the nav panel is open. It reads DOM state directly — no coupling between nav.js and main.js.

## Side Effects Summary

The module produces these side effects on import:
1. Reads 3 DOM elements by ID
2. Registers 4 event listeners (trigger click, document click, document keydown, panel click)
3. Enables the trigger button (removes `disabled` — CSS `[disabled]` selector un-matches, restoring pointer-events)

No global variables are created. No `window` properties are set. No exports.
