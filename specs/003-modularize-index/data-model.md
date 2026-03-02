# Data Model: Modularize index.html

**Branch**: `003-modularize-index` | **Date**: 2026-03-02
**Phase**: 1 (Design & Contracts)

## Overview

This feature is a pure refactoring — no persistent data, no API endpoints, no state machines. The "data model" describes the file artifacts created by the extraction and the relationships between them.

## Entities

### 1. Critical-Path CSS Block

**Location**: Inline `<style>` in `index.html` `<head>`
**Size**: ~68 lines (~1,688 bytes unminified)
**Purpose**: Prevent FOUC — ensures first paint is always black background with green loading text.

| Component | Lines (current) | Selectors | Purpose |
|-----------|----------------|-----------|---------|
| `:root` variables | 9-32 | `:root` | CSS custom properties, elastic easing, smooth ease |
| Universal reset | 34-38 | `*` | Margin/padding reset, box-sizing |
| Body base | 40-51 | `body` | Black background, overflow hidden, touch-action, user-select |
| Canvas base | 53-55 | `canvas` | Display block |
| Loading screen | 57-69 | `.loading` | Fixed overlay, black bg, green text, z-index 100, opacity transition |
| Nav safety defaults | NEW | `.nav-panel`, `.nav-trigger` | Hidden panel + non-interactive trigger until module init |

**Validation rules**:
- MUST contain `html, body { background: #000; }` (or equivalent via `body { background: #000; }` given the reset)
- MUST contain `.nav-panel { visibility: hidden; opacity: 0; pointer-events: none; }`
- MUST contain `.nav-trigger { pointer-events: none; }`
- MUST NOT contain `backdrop-filter`
- MUST NOT contain `@font-face`

### 2. Nav CSS File

**Location**: `src/styles.css`
**Size**: ~412 lines (~10,025 bytes unminified)
**Purpose**: All nav-related styling — panel layout, trigger button, links, animations, responsive, accessibility.

| Section | Lines (current) | Key Selectors |
|---------|----------------|---------------|
| Trigger button | 71-119 | `.nav-trigger`, `.nav-trigger::before`, `@keyframes trigger-pulse` |
| Trigger states | 121-146 | `.nav-trigger.open`, `.nav-trigger-icon`, `.nav-trigger.open .nav-trigger-icon` |
| Panel base | 148-185 | `.nav-panel`, `.nav-panel.open` |
| Panel header | 187-219 | `.nav-header`, `.nav-header-dots`, `.nav-header-dot`, `.nav-header-title` |
| Scrollable body | 221-242 | `.nav-body`, scrollbar pseudo-elements |
| Section groups | 244-268 | `.nav-section`, `.nav-section-label` |
| Nav links | 270-375 | `.nav-link`, `.nav-link-prefix`, `.nav-link-icon`, `.nav-link-text`, `.nav-link-badge`, `.nav-link-arrow` |
| Footer | 377-392 | `.nav-footer`, `.nav-footer-ascii` |
| Scanline overlay | 394-408 | `.nav-panel::after` |
| Panel glow | 411-417 | `.nav-panel.open` (box-shadow) |
| Mobile responsive | 419-457 | `@media (max-width: 480px)` |
| Reduced motion | 459-470 | `@media (prefers-reduced-motion: reduce)` |
| Focus styles | 472-482 | `.nav-link:focus-visible`, `.nav-trigger:focus-visible` |

**Validation rules**:
- MUST preserve all class names exactly (no renames)
- MUST preserve selector specificity order
- MUST preserve all CSS custom property references (`var(--green)`, etc.)
- MUST NOT contain `backdrop-filter`
- MUST NOT contain `@font-face` or external font URLs

### 3. Nav Module

**Location**: `src/nav.js`
**Size**: ~45 lines
**Purpose**: Nav panel toggle interaction — click, outside-click, Escape, haptic, trigger enable.

| Component | Function | DOM Dependencies |
|-----------|----------|------------------|
| Element refs | `getElementById` for trigger, panel, icon | `#navTrigger`, `#navPanel`, `#navTriggerIcon` |
| `toggleNav()` | Toggle `open` class, `aria-expanded`, icon morph, haptic | Panel + trigger + icon elements |
| Click handler | `trigger.click` → `toggleNav()` with `stopPropagation` | Trigger element |
| Outside-click | `document.click` → close if open + target outside panel/trigger | Document + panel + trigger |
| Escape handler | `document.keydown` → close if open + focus return | Document + trigger |
| Panel click guard | `panel.click` → `stopPropagation` | Panel element |
| Trigger enable | `trigger.disabled = false` + `trigger.style.pointerEvents = ''` | Trigger element |

**State**: Single boolean `isOpen` (module-scoped, not exported).

**Side effects on import**: Module is self-executing — all logic runs at import time. No exports.

### 4. Build Output Artifacts

**Location**: `dist/`
**Structure after build**:

| Artifact | Source | Caching |
|----------|--------|---------|
| `dist/index.html` | Vite HTML transform | `must-revalidate` |
| `dist/assets/index-{hash}.js` | `src/main.js` + `src/nav.js` (bundled + obfuscated) | Immutable 1yr |
| `dist/assets/vendor-{hash}.js` | Three.js (chunked) | Immutable 1yr |
| `dist/assets/styles-{hash}.css` | `src/styles.css` (extracted by Vite) | Immutable 1yr |

**Relationships**:
- `index.html` references all three `/assets/*` files via `<script>` and `<link>` tags
- `nav.js` is bundled into the app chunk (not a separate file in dist)
- `styles.css` is extracted to a separate CSS file (not bundled into JS)

## State Transitions

N/A — this is a build-time refactoring. No runtime state machines are introduced or changed.
