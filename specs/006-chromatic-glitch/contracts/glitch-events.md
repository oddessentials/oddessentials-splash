# Contract: Glitch & Cube State Events

**Feature**: 006-chromatic-glitch | **Date**: 2026-03-04
**Extends**: 005-optimize-keyboard-nav/contracts/keyboard-events-v2.md

## Overview

Two new CustomEvents for bidirectional state communication between the glitch module, cube scene, and keyboard handler. All events are dispatched on `document` using the standard `CustomEvent` constructor with a `detail` object. Additionally, the existing `keyboard-action` event gains two new actions for backtick hold.

## Event: `glitch-state-change` (NEW)

### Schema

```
CustomEvent('glitch-state-change', {
  detail: {
    state: 'dormant' | 'enhanced' | 'holding' | 'exploding'
  }
})
```

### Dispatcher

`glitch.js` — dispatched on every state transition of the glitch state machine.

### Dispatcher Conditions

| Transition | Trigger |
|-----------|---------|
| `dormant → enhanced` | Pointer enters glitch hit area, or backtick keydown |
| `enhanced → dormant` | Pointer leaves glitch hit area, or backtick keyup (before hold threshold) |
| `enhanced → holding` | Mousedown/touchstart on glitch, or backtick held past initial phase |
| `holding → dormant` | Pointer/key release before hold threshold (1800ms) |
| `holding → exploding` | Hold threshold reached |
| `exploding → [navigate]` | Explosion animation completes (no event — page navigates away) |

### Consumers

| Module | Behavior |
|--------|----------|
| `keyboard.js` | Sets `isGlitchExploding = (state === 'exploding')`. When true, suppresses backtick keydown handler. |
| `main.js` | Sets `isGlitchExploding = (state === 'exploding')`. When true, suppresses `handleDown()` — cube hold cannot start during glitch explosion. |

---

## Event: `cube-state-change` (NEW)

### Schema

```
CustomEvent('cube-state-change', {
  detail: {
    state: 'idle' | 'exploding'
  }
})
```

### Dispatcher

`main.js` — dispatched when `isExploding` transitions.

### Dispatcher Conditions

| Transition | Location | Trigger |
|-----------|----------|---------|
| `idle → exploding` | Inside hold timeout callback (line ~284) | `isExploding = true` |
| `exploding → idle` | Cleanup function | Page cleanup / navigation |

### Consumers

| Module | Behavior |
|--------|----------|
| `glitch.js` | Sets `isCubeExploding = (state === 'exploding')`. When true, suppresses all glitch interactions (forced dormant). |

---

## Event: `keyboard-action` — New Actions (v3 extension)

### Schema (unchanged)

```
CustomEvent('keyboard-action', {
  detail: {
    action: string,
    direction?: string
  }
})
```

### New Actions

| action | direction | Dispatcher Condition | Consumer | Consumer Behavior |
|--------|-----------|---------------------|----------|-------------------|
| `backtick-hold-start` | — | `e.code === 'Backquote'`, `!e.repeat`, `navState === 'closed'`, `!isSpaceHeld`, `!isGlitchExploding`, no modifier keys | glitch.js | Begin glitch enhancement → holding sequence. Set `isBacktickHeld = true`, `holdStartTime = performance.now()`. Transition glitch to `enhanced` state. |
| `backtick-hold-end` | — | `e.code === 'Backquote'` keyup OR window blur OR navState changes to non-closed OR `space-hold-start` fires | glitch.js | End glitch hold. If `glitchState !== 'exploding'`, smoothly reverse to dormant. Clear hold timer. |

### Dispatcher (keyboard.js)

The backtick handler follows the exact pattern of the Space handler (keyboard-events-v2.md):

1. **keydown**: Guard check → set `isBacktickHeld = true` → dispatch `backtick-hold-start`
2. **keyup**: Check `isBacktickHeld` → set `isBacktickHeld = false` → dispatch `backtick-hold-end`
3. **window blur**: If `isBacktickHeld` → dispatch `backtick-hold-end`
4. **nav-state-change**: If `navState !== 'closed'` && `isBacktickHeld` → dispatch `backtick-hold-end`
5. **space-hold-start observed**: If `isBacktickHeld` → dispatch `backtick-hold-end` (cube takes precedence)

### Keyboard Legend Update

The `LEGEND_CUBE` array gains a third entry:

```javascript
const LEGEND_CUBE = [
  { key: 'Space', label: 'Hold cube' },
  { key: '`', label: 'Hold glitch' },
  { key: 'Enter', label: 'Menu' }
];
```

---

## Event: `composer-ready` (NEW — signal only)

### Schema

```
CustomEvent('composer-ready', {
  detail: {}
})
```

**IMPORTANT**: This event carries NO object references. It is a signal only, dispatched to notify modules that the EffectComposer pipeline is initialized and ready to accept passes via `glitch-pass-register`.

### Dispatcher

`main.js` — dispatched once, synchronously, after EffectComposer initialization is complete.

### Timing Guarantee

This event fires from within main.js's initialization closure, after all ES module imports complete. Consumer modules imported before the EffectComposer is created (guaranteed by import order) will have their listeners registered in time. Implementers MUST maintain this ordering.

### Consumers

| Module | Behavior |
|--------|----------|
| `glitch.js` | Creates ChromaticGlitchPass and dispatches `glitch-pass-register` in response. |

---

## Event: `glitch-pass-register` (NEW)

### Schema

```
CustomEvent('glitch-pass-register', {
  detail: {
    pass: ShaderPass,          // The ChromaticGlitchPass instance (created by glitch.js)
    insertAfter: string        // Pass name to insert after (e.g., 'UnrealBloomPass')
  }
})
```

### Dispatcher

`glitch.js` — dispatched once in response to `composer-ready`, after creating the ChromaticGlitchPass with `enabled = false`.

### Consumers

| Module | Behavior |
|--------|----------|
| `main.js` | Receives the pass, calls `composer.insertPass(pass, index)` to add after the specified pass. main.js retains exclusive ownership of the EffectComposer — it is the only module that calls `addPass`/`insertPass`. |

### §VIII Compliance Note

This two-event handshake keeps the EffectComposer exclusively within main.js's ownership, satisfying §VIII "no shared state objects." The pass object itself is shared between glitch.js (creator, uniform controller) and the EffectComposer (renderer), but this is the standard Three.js pass lifecycle — passes are designed to be created by consumers and rendered by the composer. glitch.js controls the pass via its own reference (`pass.enabled`, `pass.uniforms`); main.js never directly accesses the pass after insertion.

---

## Backward Compatibility

- The `keyboard-action` event schema (`{ action, direction? }`) is unchanged. Existing consumers (main.js for `space-hold-*`, nav.js for `nav-toggle`/`nav-focus`) are unaffected by the new actions — they only match on known action strings.
- The `nav-state-change` event contract is unchanged. The glitch module is a new consumer only.
- The `cube-state-change` event is entirely new — no existing consumers are affected.
- The `glitch-state-change` event is entirely new — existing modules gain new listeners but no behavioral changes until the event fires.

## Event Flow Diagrams

### Initialization handshake

```
main.js creates EffectComposer → dispatches composer-ready {}
  → glitch.js receives signal, creates ChromaticGlitchPass (enabled=false)
  → glitch.js dispatches glitch-pass-register {pass, insertAfter:'UnrealBloomPass'}
  → main.js receives pass, calls composer.insertPass(pass, index)
  → EffectComposer now includes ChromaticGlitchPass (disabled until hold)
```

### Normal glitch interaction (mouse)

```
User hovers glitch → glitch.js dispatches glitch-state-change {state:'enhanced'}
User holds glitch  → glitch.js dispatches glitch-state-change {state:'holding'}
  → glitch.js sets pass.enabled=true, ramps uniforms via own pass reference
Hold reaches 1800ms → glitch.js dispatches glitch-state-change {state:'exploding'}
  → keyboard.js sets isGlitchExploding=true
  → main.js sets isGlitchExploding=true (suppresses cube hold)
Explosion completes → window.location.href = destinationURL
```

### Bidirectional suppression

```
Cube hold starts → main.js dispatches cube-state-change {state:'exploding'}
  → glitch.js sets isCubeExploding=true → glitch forced dormant
  → All glitch interactions suppressed until cube-state-change {state:'idle'}
```

```
Glitch explosion starts → glitch.js dispatches glitch-state-change {state:'exploding'}
  → main.js sets isGlitchExploding=true → handleDown() suppressed
  → Cube hold cannot start until glitch navigates away
```
