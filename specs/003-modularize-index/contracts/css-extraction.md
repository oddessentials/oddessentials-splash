# Contract: CSS Extraction Boundary

**Feature**: 003-modularize-index | **Date**: 2026-03-02

## Purpose

Defines the exact boundary between critical inline CSS (kept in `index.html`) and extracted nav CSS (moved to `src/styles.css`). This contract is the source of truth for the extraction — any deviation requires spec review.

## Critical Inline CSS (KEEP in `index.html`)

The following CSS MUST remain inline in a `<style>` tag in `<head>`:

```
Selector/Block                  | Purpose                          | Source Lines
-------------------------------|----------------------------------|-------------
:root { ... }                  | CSS custom properties + easings  | 9-32
* { ... }                      | Universal reset                  | 34-38
body { ... }                   | Black bg, overflow, touch-action | 40-51
canvas { ... }                 | Display block                    | 53-55
.loading { ... }               | Loading overlay                  | 57-69
.nav-panel { visibility:hidden; opacity:0; pointer-events:none; }  | NEW: Safety default
.nav-trigger { pointer-events:none; }                              | NEW: Safety default
.nav-trigger[disabled] { opacity:1; cursor:default; color:inherit; } | NEW: Prevent browser disabled dimming
```

**Total**: ~68 lines

### Inline CSS Invariants

1. `html, body` MUST have `background: #000` — prevents white flash through root element
2. `.nav-panel` MUST start hidden with `visibility:hidden; opacity:0; pointer-events:none`
3. `.nav-trigger` MUST start with `pointer-events:none` (disabled attribute handles click/focus, CSS handles visual)
4. `.nav-trigger[disabled]` MUST override browser-default disabled styling with `opacity:1; cursor:default; color:inherit` — prevents visible dimming/graying of trigger during module load window
5. No `backdrop-filter` anywhere
6. No `@font-face` anywhere
7. No selectors that depend on `.nav-panel.open` or `.nav-trigger.open` (those are in extracted CSS)

## Extracted Nav CSS (MOVE to `src/styles.css`)

Everything between the nav trigger comment block and the closing `</style>` tag:

```
Comment Block / Selector Range    | Content                        | Source Lines
---------------------------------|--------------------------------|-------------
TERMINAL NAV — Trigger Button    | .nav-trigger full styles       | 71-119
Trigger open + icon states       | .nav-trigger.open, icon        | 121-146
TERMINAL NAV — Panel             | .nav-panel base + .open        | 148-185
Panel Header                     | .nav-header, dots, title       | 187-219
Scrollable body                  | .nav-body, scrollbars          | 221-242
Section Groups                   | .nav-section, label            | 244-268
Nav Links                        | .nav-link + all subcomponents  | 270-375
Footer / ASCII art               | .nav-footer, .nav-footer-ascii | 377-392
Scanline overlay                 | .nav-panel::after              | 394-408
Glow pulse                       | .nav-panel.open box-shadow     | 411-417
Mobile responsive                | @media (max-width: 480px)      | 419-457
Reduced motion                   | @media (prefers-reduced-motion) | 459-470
Keyboard focus                   | :focus-visible styles          | 472-482
```

**Total**: ~412 lines

### Extraction Invariants

1. Selector order MUST be preserved exactly (CSS specificity depends on source order)
2. All class names MUST be preserved exactly (HTML references them)
3. All CSS custom property references (`var(--green)`, etc.) MUST be preserved (defined in inline CSS)
4. The `.nav-panel` base rule in extracted CSS includes `visibility:hidden; opacity:0; pointer-events:none` — this is duplicated with the inline safety default. The inline version is the FOUC guard; the extracted version is the full transition baseline. Both are required.
5. No `backdrop-filter` in extracted CSS
6. No `@font-face` in extracted CSS

## Verification

After extraction, the combined CSS (inline + extracted) MUST produce byte-identical computed styles for all elements compared to the pre-extraction single inline block. This is verified by FR-018 Playwright visual regression tests.
