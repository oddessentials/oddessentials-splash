# Quickstart: Keyboard Navigation Mastery

**Feature**: 004-keyboard-nav | **Date**: 2026-03-03

## Prerequisites

- Node.js >= 18
- npm >= 9
- Modern browser (Chrome, Firefox, Safari, or Edge)

## Setup

```bash
git checkout 004-keyboard-nav
npm ci
npm run dev
```

Open `http://localhost:5173` in a browser.

## Testing Keyboard Features

### Spacebar Hold (REQ-1)

1. Click anywhere on the page background to ensure no element has focus
2. Press and hold **Spacebar**
3. Observe: The cube springs to center, auto-rotation stops, green sweep appears
4. Release Spacebar — cube resumes auto-rotation
5. Hold Spacebar for 3 full seconds — explosion sequence triggers

### Enter Opens Nav (REQ-2)

1. Click the page background (no element focused)
2. Press **Enter**
3. Observe: Nav panel opens, focus moves to first link (GitHub)

### Arrow Key Navigation (REQ-6)

1. Open nav panel (Enter or click trigger)
2. Press **ArrowDown** — focus moves to next link
3. Press **ArrowUp** — focus moves to previous link
4. Press **Home** — focus jumps to first link
5. Press **End** — focus jumps to last link
6. At last link, press ArrowDown — wraps to first link

### Spacebar Disabled When Nav Open (REQ-8)

1. Open nav panel
2. Press Spacebar — nothing happens to the cube
3. Close nav (Escape) — spacebar works again

### Ultra-Wide Jitter Fix (REQ-7)

1. Open nav panel, click green maximize dot
2. On a wide monitor, observe background cube animation
3. Should appear smooth (~15 FPS), not jerky (~4 FPS)

### Keyboard Legend (REQ-3)

1. On a desktop screen (>=768px), load the page
2. Do NOT move the mouse for 3 seconds
3. Observe: Legend fades in at bottom-left: "[Space] Hold cube [Enter] Menu"
4. Move mouse — legend disappears
5. Press any key — legend reappears for 5 seconds

### Accessibility Validation

1. **NVDA (Windows)**: Open page, press Enter, verify nav opens. Arrow through links. Verify "Cube centered" announcement on Space.
2. **VoiceOver (macOS/iOS)**: Same flow. Verify canvas announced as "Interactive rotating 3D ASCII cube".
3. **Reduced motion**: Enable `prefers-reduced-motion: reduce` in OS settings. Verify legend transitions are instant, scrollIntoView is instant.

## Build Verification

```bash
npm run build
npm run preview
```

Open `http://localhost:4173` and repeat the keyboard tests. Verify:
- Obfuscated code preserves keyboard functionality
- Key string comparisons work after stringArray encoding
- Domain lock doesn't interfere (test on localhost — domain lock only enforces on production)

## Files Modified

| File | Change |
|------|--------|
| `src/keyboard.js` | NEW — Central keyboard handler, legend, event dispatcher |
| `src/main.js` | Listen for `keyboard-action` events, add canvas ARIA, add live region, import keyboard.js |
| `src/nav.js` | Listen for `keyboard-action` events, roving tabindex, focus-to-first-link |
| `src/styles.css` | Legend styles, nav-link focus-visible 1px→2px |
| `index.html` | Live region div, optional legend container |
