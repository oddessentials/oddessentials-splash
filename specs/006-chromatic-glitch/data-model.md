# Data Model: Chromatic Glitch Corruption Effect

**Feature**: 006-chromatic-glitch | **Date**: 2026-03-04

## Overview

This feature has no persistent data entities. All state is transient, held in JavaScript module scope during the page session. The "entities" below describe the runtime state objects managed by `src/glitch.js` and the modifications to `src/main.js` and `src/keyboard.js`.

## Entity: Glitch State Machine (glitch.js)

**Description**: The core state machine driving the glitch through its three interaction states.

| Field | Type | Initial | Description |
|-------|------|---------|-------------|
| `glitchState` | `'dormant' \| 'enhanced' \| 'holding' \| 'exploding'` | `'dormant'` | Current glitch state |
| `holdStartTime` | `number` | `0` | `performance.now()` timestamp when hold began |
| `holdProgress` | `number` | `0` | 0.0-1.0 progress toward activation threshold |
| `isBacktickHeld` | `boolean` | `false` | Whether the backtick key is currently held |
| `hasNavigated` | `boolean` | `false` | Navigation guard to prevent double navigation |
| `navState` | `string` | `'closed'` | Synced from `nav-state-change` events |
| `isCubeExploding` | `boolean` | `false` | Synced from `cube-state-change` events |

**State transitions**:

```
dormant ──hover/touch/backtick──→ enhanced
enhanced ──leave/release──→ dormant
enhanced ──mousedown/touchstart/backtick-hold──→ holding
holding ──release before threshold──→ dormant (smooth reverse)
holding ──threshold reached (1800ms)──→ exploding
exploding ──animation complete──→ [navigate away]
```

**Suppression rules (any of these force transition to dormant)**:
- `navState !== 'closed'` → dormant, interactions suppressed
- `isCubeExploding === true` → dormant, interactions suppressed
- `glitchState === 'exploding'` → suppress all new interactions

---

## Entity: Chromatic Effect Uniforms (glitch.js → ShaderPass)

**Description**: The uniform values driving the chromatic aberration ShaderPass during the explosion phase.

| Uniform | Type | Range | Driven By |
|---------|------|-------|-----------|
| `intensity` | float | 0.0-1.0 | `holdProgress` during hold, 1.0 during explosion |
| `time` | float | elapsed seconds | `THREE.Clock` or `performance.now()` |
| `aberrationAmount` | float | 0.0-0.05 | `intensity * MAX_ABERRATION` |
| `glitchLineCount` | float | 0.0-20.0 | `intensity * MAX_LINES` |
| `colorFlood` | float | 0.0-1.0 | Ramps during explosion sequence |
| `noiseAmount` | float | 0.0-1.0 | `intensity * 0.8` |

**Lifecycle**:
1. Pass created at module initialization with `enabled = false`
2. Added to EffectComposer after UnrealBloomPass
3. `enabled = true` when `glitchState` enters `'holding'` or `'exploding'`
4. Uniforms ramped per frame in the glitch animation loop
5. `enabled = false` when returning to `'dormant'`
6. Disposed in cleanup handler

---

## Entity: DOM Elements (glitch.js)

**Description**: The DOM elements created and managed by the glitch module.

| Element | Type | Purpose | Lifecycle |
|---------|------|---------|-----------|
| `glitchContainer` | `<div>` | Fixed-position wrapper, 44x44px touch target, `cursor: pointer` | Created in index.html, referenced by glitch.js |
| `glitchPixels` | `<div>` children | Small visual pixel cluster inside container | Static, CSS-animated flicker |
| `hoverCanvas` | `<canvas>` | 200x200px 2D canvas for localized chromatic effect | Created by glitch.js, hidden when not hovered |

**CSS classes**:

| Class | Element | Description |
|-------|---------|-------------|
| `.glitch-container` | wrapper | Fixed positioning, touch target sizing, z-index 120 |
| `.glitch-pixel` | inner spans | Individual pixel squares, CSS flicker animation |
| `.glitch-canvas` | hover canvas | Positioned over container, pointer-events: none |

---

## Entity: Keyboard State (keyboard.js modifications)

**Description**: New state added to keyboard.js for backtick hold tracking.

| Field | Type | Initial | Description |
|-------|------|---------|-------------|
| `isBacktickHeld` | `boolean` | `false` | Whether backtick key is currently held |
| `isGlitchExploding` | `boolean` | `false` | Synced from `glitch-state-change` events |

**Integration with existing state**:
- `isSpaceHeld` (existing): When `true`, backtick keydown is ignored
- `navState` (existing): When `!== 'closed'`, backtick keydown is ignored
- `isBacktickHeld`: When `true`, dispatches `keyboard-action` with `action: 'backtick-hold-start'`

**Backtick keydown guard** (mirrors Space guard at keyboard.js:110-117):
```
e.code === 'Backquote'
&& !e.repeat
&& navState === 'closed'
&& !isSpaceHeld
&& !isGlitchExploding
&& !e.ctrlKey && !e.shiftKey && !e.altKey && !e.metaKey
```

---

## Entity: Cube Explosion State Broadcast (main.js modifications)

**Description**: New CustomEvent dispatch when `isExploding` changes in main.js.

| When | Event | Payload |
|------|-------|---------|
| `isExploding` becomes `true` (line 284) | `cube-state-change` | `{ state: 'exploding' }` |
| Cleanup / page navigation | `cube-state-change` | `{ state: 'idle' }` |

**Consumed by**: glitch.js (sets `isCubeExploding` flag)

---

## Entity: Event Listener Cleanup (glitch.js)

**Description**: Resource lifecycle management following the AbortController pattern (§V).

| Resource | Allocation | Disposal |
|----------|-----------|---------|
| `AbortController` | Module initialization | `signal.abort()` on `pagehide` |
| All DOM event listeners | Via `{ signal }` option | Aborted via AbortController |
| `hoverCanvas` 2D context | On first hover | No explicit disposal needed (GC) |
| ShaderPass + render target | Module initialization | `pass.dispose()` in cleanup |
| Noise texture (if any) | Module initialization | `.dispose()` in cleanup |
| `requestAnimationFrame` for hover | On hover start | `cancelAnimationFrame` on hover end |

**Cleanup handler**: Registered on `pagehide` and `beforeunload`, matching the existing pattern in main.js (line 469-494).
