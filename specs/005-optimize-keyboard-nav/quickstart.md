# Quickstart: Optimize Keyboard Navigation

**Feature**: 005-optimize-keyboard-nav | **Date**: 2026-03-03

## What This Feature Does

Fixes two keyboard interaction bugs in the splash page:

1. **Spacebar works everywhere** (not just when body has focus): When the nav is closed, pressing Space holds the cube regardless of which element has focus — trigger button, skip-links, or any future element. Only suppressed when focus is inside the open nav panel.

2. **Deterministic first-link focus**: When the nav opens via keyboard (Enter from body or Enter on focused trigger), focus reliably lands on the first navigation link after the transition completes. Mouse/touch opens do not auto-focus.

## Files Changed

| File | What Changes |
|------|-------------|
| `src/keyboard.js` | Space guard: `activeElement === body` → `!panel.contains(activeElement)` |
| `src/nav.js` | Add `:focus-visible` detection + transitionend auto-focus in `openPanel()`; cleanup in `closePanel()`; direct `openPanel()` call in nav-toggle handler |
| `specs/004-keyboard-nav/contracts/keyboard-events.md` | Update `space-hold-start` dispatcher condition |

## How to Test

### Issue 1: Spacebar on focused trigger

1. Load the page in a browser
2. Press Tab — focus lands on the nav trigger button (green outline visible)
3. Press and hold Space — the cube should spring to center with green sweep shader
4. Release Space — cube resumes auto-rotation
5. Press Enter — nav menu should open (Enter still works as button activation)

### Issue 2: Deterministic first-link focus

1. Load the page, press Enter to open the nav menu
2. After the transition completes, the first link (GitHub) should have focus (green highlight)
3. Press ArrowDown — focus moves to second link (NPM Packages)
4. Close the menu (Escape), repeat 10 times — first link is always focused
5. Test with mouse click on trigger — no auto-focus should occur

### Regression checks

- Arrow key navigation within open nav (up/down/home/end) still works
- Escape closes panel and returns focus to trigger
- Focus trap in maximized state still works
- Legend shows correct content in all states
- Spacebar hold from body (no Tab pressed) still works identically

## Dev Setup

```bash
npm install          # Install deps
npm run dev          # Start Vite dev server
# Open http://localhost:5173 in browser
```

No new dependencies. No build configuration changes.

## Pre-Release Gate

**FR-017**: Manual NVDA (Windows) and VoiceOver (macOS/iOS) testing required before merge. Verify:
- Cube hold activates on Space in focus mode
- Trigger button activates on Enter in focus mode
- Browse mode: Space/Enter consumed by screen reader (no page handler conflict)
