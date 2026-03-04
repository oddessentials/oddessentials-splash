# Quickstart: Chromatic Glitch Corruption Effect

**Feature**: 006-chromatic-glitch | **Date**: 2026-03-04

## What This Feature Does

Adds a chromatic glitch art element to the splash page — a small, mysterious pixel cluster in the upper-right that invites interaction:

1. **Dormant**: A small flickering glitch art cluster visible on page load
2. **Hover/Touch**: Chromatic aberration and digital noise spread outward from the cluster
3. **Hold-to-Explode**: Press and hold (~1.8s) to trigger a full-canvas RGB explosion, then navigate to the destination URL

Keyboard shortcut: Hold backtick (`` ` ``) key — mirrors the Space-to-cube hold pattern.

## Files Changed

| File | What Changes |
|------|-------------|
| `src/glitch.js` | **NEW**: Glitch module — DOM element management, hover canvas, hold state machine, ShaderPass creation, CustomEvent dispatch |
| `src/main.js` | Add `import './glitch.js'`, dispatch `cube-state-change` when `isExploding` changes, listen for `glitch-state-change` to suppress cube hold |
| `src/keyboard.js` | Add backtick hold handler (keydown/keyup/blur), update `LEGEND_CUBE` with backtick entry, listen for `glitch-state-change` |
| `src/styles.css` | Add `.glitch-container` (fixed positioning, z-index 120, touch target), `.glitch-pixel` (visual cluster, flicker animation), `.glitch-canvas` (hover overlay), reduced-motion overrides |
| `index.html` | Add glitch container `<div>` with `aria-label` in `<body>` |
| `vite.config.mts` | Add `three/examples/jsm/postprocessing/ShaderPass.js` to `manualChunks.vendor` |

## How to Test

### Dormant state

1. `npm run dev` → open http://localhost:5173
2. Look at the upper-right region — a small glitch art cluster should be visible
3. Watch for 10+ seconds — it should flicker subtly

### Hover enhancement

1. Move cursor over the glitch cluster
2. Cursor should change to `pointer`
3. RGB chromatic aberration should spread outward (visible on the hover canvas)
4. Move cursor away — effect should smoothly fade

### Hold-to-explode (mouse)

1. Click and hold on the glitch cluster
2. Chromatic intensity should progressively increase during hold
3. At ~1.8 seconds, full-canvas RGB explosion should trigger
4. Browser should navigate to destination URL after explosion

### Hold-to-explode (keyboard)

1. Press and hold the backtick (`` ` ``) key
2. Same progressive enhancement → explosion → navigation sequence
3. Release before 1.8s — should smoothly reverse to dormant

### Mobile (touch)

1. Open on a mobile device or DevTools mobile emulation
2. Touch the glitch area (44x44px hit target)
3. Press and hold — same hold-to-explode behavior

### Coexistence checks

- Cube hold-to-explode (Space or mouse hold on page) still works normally
- Nav panel open/close/maximize still works
- Keyboard navigation (Tab, Arrow, Enter, Escape) still works
- Clicking glitch does NOT start cube hold (stopPropagation)
- Glitch is suppressed when nav panel is open
- Glitch is suppressed during cube explosion

### Reduced motion

1. Enable `prefers-reduced-motion: reduce` in OS settings or DevTools
2. Dormant glitch should be static (no flicker)
3. Hover should show simplified feedback (no animated aberration)
4. Hold-to-explode should use a quick brightness flash, not the full explosion

### Accessibility

1. Screen reader: glitch element should have `aria-label`
2. Keyboard legend should show `` [`] Hold glitch `` in cube mode
3. On explosion, `aria-live` region should announce navigation

## Dev Setup

```bash
npm install          # Install deps (no new deps added)
npm run dev          # Start Vite dev server
# Open http://localhost:5173 in browser
```

No new runtime dependencies. One new dev-time vendor chunk entry (ShaderPass).

## Key Constants

| Constant | Value | Location |
|----------|-------|----------|
| `GLITCH_HOLD_DURATION` | 1800ms | src/glitch.js |
| `GLITCH_EXPLOSION_DURATION` | ~1500ms | src/glitch.js |
| `GLITCH_DESTINATION_URL` | https://google.com | src/glitch.js (placeholder) |
| Glitch z-index | 120 | src/styles.css |
| Touch target size | 44x44px | src/styles.css |
| Hover canvas size | 200x200px | src/glitch.js |
| Max aberration UV offset | 0.05 | src/glitch.js (ShaderPass uniform) |
| Flicker rate | < 3Hz | src/styles.css (@keyframes) |
