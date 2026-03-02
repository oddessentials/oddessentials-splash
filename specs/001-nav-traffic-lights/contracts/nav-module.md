# Contract: src/nav.js Module Interface

**Feature**: 001-nav-traffic-lights
**Extends**: specs/003-modularize-index/contracts/nav-module.md (original contract)

## Module Type

Side-effect ES module. No exports. Imported for its registration side effects.

```javascript
// src/main.js line 2
import './nav.js';
```

## DOM Dependencies

| Element ID | Required | Purpose |
|------------|----------|---------|
| `navTrigger` | Yes | Toggle button (hamburger/X) |
| `navPanel` | Yes | Navigation panel container |
| `navTriggerIcon` | No | Icon span inside trigger (graceful degradation if missing) |
| `.nav-header-dot` buttons | Yes (within panel) | Traffic light buttons (queried via `panel.querySelectorAll`) |

## Null Guard

The entire module body is wrapped in `if (trigger && panel) { ... }`. If either `#navTrigger` or `#navPanel` is missing from the DOM, the module does nothing — no errors, no partial initialization.

## State Machine

| State | panelState value | CSS classes on panel | Trigger icon |
|-------|-----------------|---------------------|--------------|
| Closed | `'closed'` | (none) | ☰ (`&#9776;`) |
| Normal | `'normal'` | `.open` | ✕ (`&#10005;`) |
| Maximized | `'maximized'` | `.open.maximized` | ✕ (`&#10005;`) |

## Event Listeners Registered

| Event | Target | Behavior |
|-------|--------|----------|
| `click` | `#navTrigger` | Toggles between closed and normal; closes from maximized |
| `click` | `document` | Closes panel if click is outside panel and trigger (normal state only; maximized covers viewport) |
| `click` | `#navPanel` | `stopPropagation()` — prevents outside-click handler from firing |
| `click` | `.nav-header-dot` (red) | Closes panel from any open state |
| `click` | `.nav-header-dot` (yellow) | Restores from maximized to normal (no-op in normal state) |
| `click` | `.nav-header-dot` (green) | Maximizes from normal (no-op in maximized state) |
| `keydown` | `document` | Escape closes from any open state, returns focus to trigger |
| `keydown` | `#navPanel` | Tab/Shift+Tab focus trap (maximized state only) |
| `transitionend` | `#navPanel` | Clears transition guard flag (filtered to `opacity` property) |

## Custom Events Dispatched

| Event | Target | When | Payload |
|-------|--------|------|---------|
| `nav-state-change` | `document` | After every state transition | `{ detail: { state: 'closed' \| 'normal' \| 'maximized' } }` |

## ARIA Management

| Attribute | Closed | Normal | Maximized |
|-----------|--------|--------|-----------|
| `aria-expanded` (on trigger) | `"false"` | `"true"` | `"true"` |
| `role` (on panel) | `"navigation"` | `"navigation"` | `"dialog"` |
| `aria-modal` (on panel) | (absent) | (absent) | `"true"` |
| `aria-label` (on panel) | `"Main navigation"` | `"Main navigation"` | `"Navigation panel — maximized"` |

## Initialization Side Effect

After successful initialization (null guard passes):
1. Sets `trigger.disabled = false` (enables the button)
2. Registers all event listeners
3. Panel starts in `'closed'` state

## Breaking Changes from Previous Contract

| Change | Old (003-modularize-index) | New (001-nav-traffic-lights) |
|--------|--------------------------|------------------------------|
| State model | Boolean `isOpen` | String enum `panelState` |
| Toggle function | `toggleNav()` | Explicit `openPanel()`, `maximizePanel()`, `restorePanel()`, `closePanel()` |
| CSS classes | `.open` only | `.open` and `.maximized` |
| Events dispatched | None | `nav-state-change` CustomEvent |
| ARIA management | `aria-expanded` only | `aria-expanded`, `role`, `aria-modal`, `aria-label` |
| Focus management | Return focus on Escape | Focus trap in maximized + return focus on close |
