# Research: Chromatic Glitch Corruption Effect

**Feature**: 006-chromatic-glitch | **Date**: 2026-03-04

## R-001: Three-Layer Rendering Architecture

**Decision**: Implement the three glitch states using three distinct rendering techniques: CSS/DOM (dormant), 2D canvas overlay (hover), and EffectComposer ShaderPass (explosion).

**Rationale**: Each state has fundamentally different scope and performance requirements. The dormant state is a tiny static element — pushing it through the WebGL pipeline would waste a full-screen pass on 8 pixels. The hover state is localized (~200px radius) — a dedicated 2D canvas overlay is cheaper than a masked full-screen shader. Only the explosion state needs full-viewport rendering, which maps naturally to the existing EffectComposer pipeline.

**Alternatives considered**:
- **Option A — All WebGL**: Run all three states through ShaderPass postprocessing. Rejected: the EffectComposer processes the full framebuffer on every pass. A dormant pixel cluster doesn't justify a full-screen shader sample. The pass would need masking logic for localized effects, adding complexity and per-frame cost when the glitch is idle.
- **Option B — All CSS/DOM**: Use CSS filters (`hue-rotate`, `drop-shadow` with color offsets) for all states including explosion. Rejected: CSS cannot achieve the full RGB channel separation across the WebGL canvas that the explosion requires. The `filter` property on large elements is also constitutionally forbidden (§III).
- **Option C — Single 2D canvas overlay for all states**: A canvas element sized to the viewport that renders all three states. Rejected: the 2D canvas cannot interact with the WebGL scene's rendered output for the explosion. Channel separation requires reading the WebGL framebuffer, which only the EffectComposer can do efficiently.

**Expert source**: WebGL Shader Engineer confirmed feasibility. DevOps Engineer confirmed no vendor chunk changes needed for dormant/hover layers.

---

## R-002: Custom ShaderPass for Chromatic Explosion

**Decision**: Create a custom `ChromaticGlitchPass` extending Three.js `ShaderPass` with uniforms for aberration intensity, glitch line frequency, color flood amount, and noise level. The pass is added after `UnrealBloomPass` and kept `enabled = false` until the explosion triggers.

**Rationale**: Three.js ships with `DigitalGlitch` and `RGBShiftShader`, but neither provides the full effect needed (progressive intensity ramp, scanline displacement, color flooding combined with channel separation). A custom pass allows precise control over the explosion timeline and can be tuned to match the brand aesthetic.

**Alternatives considered**:
- **Option A — Three.js GlitchPass**: Built-in digital glitch effect. Rejected: it's designed for continuous VHS-style glitching, not a dramatic one-shot explosion. No progressive intensity control. Uses a noise texture that would need to be loaded (asset pipeline concern).
- **Option B — Three.js RGBShiftShader**: Simple RGB offset. Rejected: provides channel separation but not the glitch lines, color floods, or noise overlays needed for the full explosion effect.
- **Option C — Stack multiple Three.js passes**: Chain RGBShiftShader + FilmPass + custom noise. Rejected: three full-screen passes is heavier than one combined pass, especially on mobile. A single custom pass doing all effects in one fragment shader is more efficient.

**Shader uniforms needed**:

| Uniform | Type | Range | Purpose |
|---------|------|-------|---------|
| `intensity` | float | 0.0-1.0 | Master aberration intensity (0 = disabled) |
| `time` | float | elapsed | Drives animated displacement |
| `aberrationAmount` | float | 0.0-0.05 | Max UV offset for RGB separation |
| `glitchLineCount` | float | 0-20 | Number of horizontal displacement bands |
| `colorFlood` | float | 0.0-1.0 | Color wash overlay strength |
| `noiseAmount` | float | 0.0-1.0 | Digital noise overlay strength |

**Vendor chunk impact**: Requires adding `three/examples/jsm/postprocessing/ShaderPass.js` to `manualChunks.vendor` in `vite.config.mts`. Estimated +2-3KB minified to vendor chunk (well within 550KB budget).

**Expert source**: WebGL Shader Engineer detailed the pass chain integration and confirmed coexistence with UnrealBloomPass.

---

## R-003: Dormant Glitch Art Element — CSS Implementation

**Decision**: Implement the dormant glitch as a fixed-position `<div>` in `index.html` with CSS-only flickering via `@keyframes`. The visual is a small cluster of 2-4 tiny squares (using `box-shadow` or nested `<span>` elements) with `opacity` animation at well below 3Hz.

**Rationale**: CSS animation on `opacity` is compositor-friendly (§III compliant), has zero GPU cost beyond the compositor layer, and doesn't require JavaScript for the idle state. The element exists in the DOM with `aria-label` for accessibility.

**Flicker design**: The animation should use `steps()` timing function to create sharp on/off transitions (not smooth fades) that mimic a digital rendering artifact. The flicker cycle should be irregular — combining a slow primary cycle (~4s) with an occasional rapid sub-flicker (~200ms) using multiple `@keyframes` overlaid via separate pseudo-elements.

**Flicker rate compliance**: WCAG 2.3.1 requires below 3 flashes per second. The primary cycle at ~0.25Hz and sub-flicker at ~5Hz appear to conflict, but the sub-flicker modifies opacity within a small range (0.6-1.0), not a full on/off. Per WCAG, a "flash" requires a transition between relative luminances that differs by >=10% of maximum. A 0.6→1.0 opacity shift on a white-on-black element stays within bounds. This MUST be verified with a WCAG 2.3.1 flicker analysis tool during implementation.

**Z-index**: Between canvas and nav panel — z-index 120, per the constitution's z-index scale (100=loading, 150=legend, 190=nav-panel).

**Expert source**: WebGL Shader Engineer confirmed CSS-only is the correct choice. Devil's Advocate raised WCAG 2.3.1 concern, addressed with the dual-cycle approach.

---

## R-004: Localized Hover Effect — 2D Canvas Overlay

**Decision**: Use a small `<canvas>` element (~200x200px) overlaid on the glitch position that renders the chromatic aberration effect on hover. The canvas captures a reference snapshot from the viewport (or uses a small generated noise texture) and draws it with RGB channel offsets.

**Rationale**: A 2D canvas overlay at 200x200px is extremely lightweight (~40K pixels per frame). It avoids touching the WebGL pipeline entirely, keeping the hover effect independent of the Three.js scene. The canvas is only active during hover — when not hovered, it's hidden (`display: none` or `opacity: 0`) with zero CPU/GPU cost.

**Rendering approach**:
1. Pre-generate a small noise texture (64x64 canvas with randomized pixels) at initialization
2. On hover, draw the noise texture to the overlay canvas with three passes: R-only, G-only, B-only at offset positions
3. Animate the offsets over time using `requestAnimationFrame` (only while hovered)
4. Add scanline overlay: alternating transparent/dark horizontal lines drawn directly
5. Fade overlay opacity from 0→1 over ~200ms on hover, 1→0 on leave

**Performance**: At 200x200, even at 60fps, the canvas draws are measured in microseconds. No impact on the WebGL pipeline.

**Alternative considered**:
- **CSS filter approach**: Use `hue-rotate()` + `drop-shadow()` with colored offsets. Simpler but less visually rich — can't do true RGB channel separation or scanlines. The `filter` property on this element is acceptable since it's small (not "large elements" per §III). However, CSS filters alone can't achieve the screenshot reference quality. Rejected for visual fidelity.

**Expert source**: WebGL Shader Engineer recommended this approach. UI/Interaction Engineer confirmed CSS cursor change + hit area sizing is straightforward.

---

## R-005: Backtick Key — Browser Compatibility and Conflict Analysis

**Decision**: Use `e.code === 'Backquote'` (not `e.key`) for the backtick keyboard trigger, with modifier guard (`!e.ctrlKey && !e.shiftKey && !e.altKey && !e.metaKey`).

**Rationale**: `e.code` represents the physical key position, which is stable across keyboard layouts. `e.key` returns the character produced, which varies by layout (e.g., on German keyboards, backtick requires Alt Gr). Using `e.code === 'Backquote'` targets the physical key in the top-left of US QWERTY layout, which exists on most Western keyboard layouts.

**Known conflicts**:
- **Browser DevTools**: Ctrl+` opens terminal in VS Code but not in browsers. No bare-backtick browser shortcut exists in Chrome, Firefox, Safari, or Edge.
- **International keyboards**: On French AZERTY, the physical Backquote position produces `²`. On German QWERTZ, it produces `^`. The key exists physically but produces different characters. Using `e.code` means the physical key works regardless of the character produced.
- **Japanese/Korean keyboards**: Some layouts lack the Backquote key entirely. This is documented in the spec's Assumptions section — mouse/touch remains available.

**Hold pattern**: Match the existing Space hold pattern in keyboard.js:
- `keydown` with `!e.repeat` to start hold
- `keyup` on `e.code === 'Backquote'` to end hold
- Window blur to force-release
- `nav-state-change` to force-release
- `space-hold-start` event to yield (cube takes precedence)

**Expert source**: UI/Interaction Engineer provided the conflict analysis and recommended `e.code` over `e.key`.

---

## R-006: Hold Duration — Glitch vs. Cube

**Decision**: The glitch hold activation threshold is 1800ms (~1.8 seconds), compared to the cube's 3000ms.

**Rationale**: The cube's 3000ms hold is intentionally long because it's a discovery mechanic — the user presses and holds without knowing what will happen, and the long duration prevents accidental triggers on a large hit area (the entire page). The glitch hold is different: the user has already discovered the element (noticed it, hovered, saw the enhancement), and is now deliberately holding a small, specific target. A shorter threshold (1.8s) respects the user's intent while still requiring deliberate action.

**Progressive feedback timing**:

| Hold progress | Time | Visual feedback |
|--------------|------|----------------|
| 0% | 0ms | Hover enhancement starts |
| 30% | ~540ms | Noticeable intensity increase, slight canvas noise |
| 70% | ~1260ms | Strong aberration, visible through the scene |
| 100% | 1800ms | Explosion triggers |

This matches the cube's pattern of progressive visual feedback (holdProgress → rapid spin at 70% → explosion at 100%), but compressed to 1.8s.

**Alternatives considered**:
- **1500ms**: Too short — easy to trigger accidentally while exploring the hover effect. Rejected.
- **2000ms**: Reasonable but rounds to a clean number that feels arbitrary. 1800ms (1.8s) provides slightly more "discovery time" in the hover state.
- **3000ms (match cube)**: Too long for a small, specific target that the user has already deliberately engaged. Ergonomically uncomfortable for backtick key hold.

**Expert source**: UI/Interaction Engineer recommended 1500-2000ms range. Settled on 1800ms as the midpoint.

---

## R-007: Inter-Module Event Architecture

**Decision**: Two new CustomEvents dispatched on `document`:

1. **`glitch-state-change`**: Dispatched by `glitch.js` when the glitch transitions between states. Consumed by `keyboard.js` (to suppress backtick during explosion) and `main.js` (to suppress cube hold during glitch explosion).

2. **`cube-state-change`**: Dispatched by `main.js` when `isExploding` changes. Consumed by `glitch.js` (to suppress glitch during cube explosion).

**Rationale**: The existing architecture uses `CustomEvent` on `document` for all inter-module communication (keyboard-action, nav-state-change). Adding two more events follows the same pattern. Bidirectional suppression requires both modules to notify each other of explosion state — this cannot be achieved with a single event.

**Alternative considered**:
- **Shared window flag**: Set `window.__OE_CUBE_EXPLODING__ = true`. Simpler but violates the constitution's "no window globals except explicit cross-module guards" (§VIII) and doesn't follow the CustomEvent pattern. Rejected.
- **Single unified event**: `interaction-state-change` with payload indicating which module is exploding. Cleaner but couples the event semantics — if a third explodable element is added, the payload becomes complex. Rejected for future extensibility.

**Expert source**: Spec & Architecture Guardian identified the contract gap. Both events are documented in the contracts directory.

---

## R-008: Event Propagation Isolation

**Decision**: The glitch DOM element's `mousedown`, `touchstart`, `mouseup`, and `touchend` handlers must call `e.stopPropagation()` to prevent events from reaching main.js's document-level handlers.

**Rationale**: main.js binds `mousedown` on `document` (line 321) and calls `handleDown()` for anything that isn't `isNavEvent()`. Without stopPropagation, clicking the glitch would ALSO start the cube's hold timer. The glitch element is NOT a nav element, so `isNavEvent()` won't catch it.

**Alternative considered**:
- **Extend isNavEvent()**: Add the glitch element to the guard check in main.js. Rejected: this couples main.js to knowledge of the glitch element, violating the modular separation. The glitch should be self-contained.
- **Custom flag on event**: Set `e.__glitchHandled = true` and check in main.js. Rejected: non-standard event mutation, fragile.

**Expert source**: UI/Interaction Engineer and Devil's Advocate both identified this as a required interaction guard.
