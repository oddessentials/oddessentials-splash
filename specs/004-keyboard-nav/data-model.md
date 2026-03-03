# Data Model: Keyboard Navigation Mastery

**Feature**: 004-keyboard-nav | **Date**: 2026-03-03

This feature involves no persistent data. All state is transient, held in module-level JavaScript variables for the duration of a page session.

---

## Entities

### KeyboardState (keyboard.js)

Manages the global keyboard context, tracking which keys are active and what application mode is current.

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| navState | string | `'closed'` | Current nav panel state. Synced from `nav-state-change` CustomEvent. Values: `'closed'`, `'normal'`, `'maximized'`. |
| isSpaceHeld | boolean | `false` | Whether Spacebar is currently pressed and actively holding the cube. Set on keydown, cleared on keyup/blur/nav-open. |
| legendVisible | boolean | `false` | Whether the keyboard legend overlay is currently displayed. |
| legendFadeTimer | number/null | `null` | Timer ID for auto-fade after 8s of visibility. Cleared and reset on keyboard activity. |
| legendShowTimer | number/null | `null` | Timer ID for initial 3s delay before first legend appearance. |
| mouseActivityDetected | boolean | `false` | Set true on any mousemove/touchstart. Used to suppress legend on mouse-primary users. |

**State transitions**:
- `navState`: Updated on every `nav-state-change` event. Drives conditional logic for Space (disabled when not `'closed'`) and Arrow keys (enabled when not `'closed'`).
- `isSpaceHeld`: `false` → `true` on keydown(Space) when guards pass. `true` → `false` on keyup(Space), window blur, or nav-state-change to non-closed.

### NavFocusState (nav.js)

Manages the roving tabindex focus index for arrow key navigation within the nav panel.

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| activeNavIndex | number | `-1` | Index of the currently focused nav link in the flat link array. `-1` means no active link (panel just opened, focus not yet on a link). |
| navLinks | Element[] | `[]` | Cached array of all `.nav-link` DOM elements, queried from the panel on each open. Regenerated to handle any HTML changes. |

**State transitions**:
- On panel open: `navLinks` regenerated via `querySelectorAll('.nav-link')`. `activeNavIndex` set to `0` (first link). All links get `tabindex="-1"` except the first (`tabindex="0"`).
- On ArrowDown/ArrowUp: `activeNavIndex` incremented/decremented with modulo wrap. Previous link gets `tabindex="-1"`, new link gets `tabindex="0"` and `.focus()`.
- On panel close: `activeNavIndex` reset to `-1`. All `tabindex` attributes removed from links (restored to natural tab order).

### CubeHoldState (main.js — existing, extended)

The existing pointer-based hold state is reused for keyboard hold. No new fields needed.

| Field | Exists | Description |
|-------|--------|-------------|
| isPointerDown | Yes | Reused for spacebar hold. Set true on Space keydown, false on Space keyup. |
| holdTimeout | Yes | Reused. 3-second timeout for hold-to-explode. |
| holdStartTime | Yes | Reused. `performance.now()` timestamp when hold started. |
| holdProgress | Yes | Reused. 0-1 progress driving the shader green sweep. |
| pointerX / pointerY | Yes | Set to `0, 0` for spacebar hold (centers the cube). |
| isExploding | Yes | Guard — spacebar hold is disabled during explosion. |

### LegendContent (keyboard.js — derived, not stored)

Legend content is computed from the current application mode, not stored as persistent state.

| Mode | Content |
|------|---------|
| Cube-Active (`navState === 'closed'`) | `[Space] Hold cube  [Enter] Menu` |
| Nav-Open (`navState !== 'closed'`) | `[↑↓] Navigate  [Enter] Select  [Esc] Close` |

---

## Event Contracts

### Dispatched Events (new)

| Event Name | Dispatcher | Detail Schema | Consumers |
|-----------|-----------|---------------|-----------|
| `keyboard-action` | keyboard.js | `{ action: string, direction?: string }` | main.js, nav.js |

**Action values**:

| action | direction | Meaning | Consumer |
|--------|-----------|---------|----------|
| `'space-hold-start'` | — | Begin cube hold (keydown Space) | main.js |
| `'space-hold-end'` | — | End cube hold (keyup Space / blur / nav open) | main.js |
| `'nav-toggle'` | — | Open nav panel (keydown Enter from unfocused state) | nav.js |
| `'nav-focus'` | `'down'` | Move focus to next nav link | nav.js |
| `'nav-focus'` | `'up'` | Move focus to previous nav link | nav.js |
| `'nav-focus'` | `'first'` | Jump focus to first nav link (Home key) | nav.js |
| `'nav-focus'` | `'last'` | Jump focus to last nav link (End key) | nav.js |

### Consumed Events (existing)

| Event Name | Dispatcher | Consumer | Purpose |
|-----------|-----------|----------|---------|
| `nav-state-change` | nav.js | keyboard.js | Sync `navState` for conditional key handling and legend content |
| `nav-state-change` | nav.js | main.js | Throttle interval adjustment (existing, modified: 250→66) |

---

## Accessibility Model

### New DOM Elements

| Element | Attributes | Purpose |
|---------|-----------|---------|
| Canvas (existing) | `role="img"`, `aria-label="Interactive rotating 3D ASCII cube"` | Screen reader context for the WebGL canvas |
| Live region (new) | `<div aria-live="polite" aria-atomic="true" class="sr-only">` | Transient announcements: "Cube centered", "Hold complete. Opening navigation." |
| Legend (new) | `<div role="note" aria-label="Keyboard shortcuts">` | Discoverable but non-intrusive hint overlay |

### Focus Management Model

| Transition | Focus Target | Mechanism |
|-----------|-------------|-----------|
| Page load | `document.body` | No explicit focus management (default) |
| Enter → nav opens | First `.nav-link` | `requestAnimationFrame` after `openPanel()` call |
| ArrowDown/Up in nav | Next/prev `.nav-link` | Roving tabindex: `tabindex="0"` + `.focus()` |
| Escape → nav closes | `#navTrigger` button | Existing handler in nav.js:150 |
| Space → cube hold | No focus change | Cube interaction is non-focused (body remains activeElement) |
