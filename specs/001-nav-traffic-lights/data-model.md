# Data Model: Interactive Nav Traffic Light Buttons & Version/Slogan Footer

**Feature**: 001-nav-traffic-lights
**Date**: 2026-03-02

## Entities

### Panel State (enum)

The central state machine governing all panel behavior.

| Value | Description | CSS Classes on `#navPanel` | ARIA Attributes |
|-------|-------------|---------------------------|-----------------|
| `'closed'` | Panel is hidden, not interactive | (none — visibility:hidden via CSS) | role="navigation", aria-label="Main navigation" |
| `'normal'` | Floating card, standard nav view | `.open` | role="navigation", aria-label="Main navigation" |
| `'maximized'` | Full viewport immersive terminal | `.open.maximized` | role="dialog", aria-modal="true", aria-label="Navigation panel — maximized" |

**Invariants**:
- `.maximized` MUST always be accompanied by `.open` (never `.maximized` alone)
- Only one state active at any time
- State transitions are guarded by a `transitioning` flag

### State Transitions

```text
         ┌──────────────────────────────────────────────────┐
         │                                                  │
         ▼                                                  │
     ┌────────┐    trigger click    ┌────────┐    green    ┌───────────┐
     │ CLOSED │ ──────────────────► │ NORMAL │ ──────────► │ MAXIMIZED │
     └────────┘                     └────────┘             └───────────┘
         ▲                              │ │                     │ │
         │          red / Escape /      │ │      yellow         │ │
         │          trigger click       │ │                     │ │
         │◄─────────────────────────────┘ │◄────────────────────┘ │
         │                                                        │
         │              red / Escape / trigger click               │
         │◄───────────────────────────────────────────────────────┘
```

| From | To | Trigger | Guard | CSS Transition |
|------|----|---------|-------|----------------|
| closed | normal | Trigger click | !transitioning | Opacity 0→1, transform translateY(20px)→0, scale(0.95)→1 |
| normal | maximized | Green dot click | !transitioning | Opacity dip: 1→0 (150ms), instant layout swap, 0→1 (150ms) |
| maximized | normal | Yellow dot click | !transitioning | Opacity dip: 1→0 (150ms), instant layout swap, 0→1 (150ms) |
| normal | closed | Red / Escape / Trigger | !transitioning | Opacity 1→0, transform 0→translateY(20px), scale(1)→0.95 |
| maximized | closed | Red / Escape / Trigger | !transitioning | Direct close (FR-013): no intermediate normal state |

### Traffic Light Dot (UI element)

| Property | Red | Yellow | Green |
|----------|-----|--------|-------|
| Action | Close panel | Restore to normal | Maximize to viewport |
| ASCII icon (hover) | × (`\u00D7`) | – (`\u2013`) | + (`+`) |
| ARIA label | "Close panel" | "Restore panel size" | "Maximize panel" |
| Enabled in closed | N/A (not visible) | N/A | N/A |
| Enabled in normal | Yes | No (dimmed, `aria-disabled="true"`) | Yes |
| Enabled in maximized | Yes | Yes | No-op (already maximized) |

**Visual states**:
- Default: 10px colored circle, no icon visible
- Group hover: All 3 dots show icons simultaneously (`.nav-header-dots:hover`)
- Dimmed: `opacity: 0.35`, `cursor: default` (yellow in normal state)
- Focus: Green outline via `:focus-visible`

### Version String (build-time value)

| Property | Value |
|----------|-------|
| Source | `package.json` → `version` field |
| Injection | Vite `transformIndexHtml` plugin replaces `%APP_VERSION%` |
| Display format | `v{version}` (e.g., "v1.5.1") |
| Link target | `https://github.com/oddessentials/oddessentials-splash/releases` |
| Accessibility | `aria-label="Version {version} — view release notes"` |

### Render Throttle State (runtime flag in main.js)

| Property | Description |
|----------|-------------|
| `throttleInterval` | `0` = full rate, `250` = ~4fps |
| `lastRenderTime` | `performance.now()` timestamp of last rendered frame |
| Trigger | `nav-state-change` CustomEvent from nav.js |
| Resume condition | `detail.state !== 'maximized'` → set `throttleInterval = 0` |

## Validation Rules

| Rule | Applies To | Enforcement |
|------|-----------|-------------|
| State changes blocked during transition | All state transitions | JS `transitioning` flag + `transitionend` event |
| Yellow click is no-op in normal state | Yellow dot | JS state check: `if (panelState !== 'maximized') return` |
| Green click is no-op in maximized state | Green dot | JS state check: `if (panelState === 'maximized') return` |
| Focus trap active only in maximized | Tab key behavior | JS keydown handler: `if (panelState !== 'maximized') return` |
| `.maximized` never without `.open` | CSS class management | JS always adds/removes both together |
| Version placeholder fully replaced | Build output | Vite plugin runs on every build; placeholder in HTML only |
| Reduced motion <100ms | All transitions | CSS `@media (prefers-reduced-motion)` with `0.01ms !important` |
