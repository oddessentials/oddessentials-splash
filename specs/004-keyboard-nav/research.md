# Research: Keyboard Navigation Mastery

**Feature**: 004-keyboard-nav | **Date**: 2026-03-03

All research was conducted by a 6-member expert panel (UX Designer, UI Engineer, Front-end Architect, Visualization Performance Expert, Accessibility Specialist, Devil's Advocate) who read every source file in the codebase before providing analysis.

---

## R-001: Keyboard Module Architecture

**Decision**: Create a new `src/keyboard.js` module as the central keyboard event handler.

**Rationale**: Keyboard events span both cube (main.js) and navigation (nav.js) concerns. A dedicated module provides clean separation of concerns, owns the legend UI, and dispatches semantic CustomEvents to the appropriate consumer modules. This follows the existing decoupled pattern where nav.js dispatches `nav-state-change` events consumed by main.js.

**Alternatives considered**:
- **Extend nav.js**: Rejected — Spacebar cube interaction crosses nav.js's responsibility boundary. nav.js would need to know about cube state, violating cohesion.
- **Split handling** (cube keys in main.js, nav keys in nav.js): Rejected — The legend component needs a unified view of all shortcuts, and the "disable spacebar when nav active" requirement proves keys cross module boundaries. Duplicate keydown listeners risk ordering issues.
- **Direct imports between modules**: Rejected — keyboard.js calling nav.js functions directly creates coupling. CustomEvents maintain the decoupled architecture.

---

## R-002: ARIA Pattern for Nav Panel

**Decision**: Disclosure Navigation Menu pattern (NOT `role="menu"`/`role="menuitem"`).

**Rationale**: The WAI-ARIA Authoring Practices Guide explicitly warns against using `role="menu"` for navigation links. Menu semantics imply application-level actions (File/Edit/View), not link navigation. Screen readers change interaction mode when encountering `role="menu"`, which confuses users. The existing `role="navigation"` with `aria-label` is semantically correct. Arrow key navigation is added as an enhancement via roving tabindex, which works with standard `<a>` elements.

**Alternatives considered**:
- **Full ARIA Menu pattern**: Rejected — Wrong semantics for navigation links. Would require role changes on all 16 links plus additional keyboard expectations (type-ahead, submenus) that add complexity without value.
- **aria-activedescendant**: Rejected — Doesn't provide real browser focus, so `:focus-visible` CSS wouldn't fire and screen readers wouldn't announce link text naturally. Roving tabindex provides real focus.
- **Tab-only navigation (no arrow keys)**: Considered — Tab already works, but arrow keys improve efficiency for keyboard-proficient users navigating 16+ items in a vertical list. The roving tabindex implementation is ~30 lines and low-risk.

---

## R-003: Navigation Configuration Approach

**Decision**: Keep navigation links in static HTML. Build keyboard index from DOM at runtime via `panel.querySelectorAll('.nav-link')`.

**Rationale**: The 16 links are static HTML with full ARIA labels, staggered transition-delay inline styles, and Unicode entities. Moving them to a JS config would lose: (1) SEO crawlability (16 external links to GitHub, NPM, LinkedIn, etc.), (2) no-JS fallback (the nav trigger is disabled without JS but links are structurally present), (3) simplicity. The DOM query approach gives keyboard navigation automatic extensibility — new links added to HTML are included in arrow traversal with zero JS changes.

**Alternatives considered**:
- **JS config module (nav-config.js)**: Rejected for now — adds complexity (DOM rendering, stagger delay calculation, badge logic) with no user-facing benefit. URL strings survive obfuscator stringArray encoding, but the migration is unnecessary. Deferred to a future PR if dynamic nav content is needed.
- **data-* attributes for metadata**: Not needed — flat traversal via `querySelectorAll('.nav-link')` is sufficient. Section boundaries are visual, not navigation barriers.

---

## R-004: Ultra-Wide Maximized Jitter Root Cause

**Decision**: Reduce `throttleInterval` from 250ms (~4 FPS) to 66ms (~15 FPS) when nav is maximized.

**Rationale**: The rendering pipeline costs ~2ms per frame even on ultra-wide (3440x1440). At 250ms intervals, the cube's rotation delta between frames is large enough for the human eye to detect individual frame transitions. At 66ms (~15 FPS), the cube's slow idle rotation (0.004 rad/frame) produces smooth-looking increments. Total GPU cost increases from ~8ms/sec to ~30ms/sec — negligible. The nav overlay is 94% opaque, so the background is barely visible anyway.

**Alternatives considered**:
- **Stop rendering entirely** (`throttleInterval = Infinity`): Rejected — stakeholder explicitly stated "it wouldn't look bad if it was smoother," indicating they want ambient motion, not a frozen frame.
- **Reduce scene complexity** (disable bloom, freeze particles): Rejected — visual quality degradation is noticeable when restoring from maximized. The bloom glow is the cube's signature aesthetic.
- **CSS canvas capture**: Rejected — over-engineered. Loses interactivity, complex implementation, 15-20MB memory cost for full-resolution capture.
- **Lower throttle to 33ms (~30 FPS)**: Viable fallback if 66ms is still perceptibly jerky on high-refresh-rate monitors. Easy to adjust.

---

## R-005: Spacebar Visual Feedback Mechanism

**Decision**: Reuse existing `holdProgress` and `globalGreen` shader uniforms for visual feedback during spacebar hold.

**Rationale**: The fragment shader already reads `holdProgress` (green sweep from bottom) and `globalGreen` (brightness multiplier) every frame. Setting `holdProgress` to a small value during spacebar hold shows the same visual cue as the pointer hold — consistent user experience. Setting `pointerX=0, pointerY=0` centers the cube via existing spring physics. Zero additional GPU work — just variable assignments.

**Alternatives considered**:
- **New shader uniform**: Rejected — would require modifying fragment shader source, triggering one-time shader recompilation (~5-50ms). Unnecessary when existing uniforms provide the needed feedback.
- **CSS overlay effect**: Rejected — decoupled from the WebGL pipeline, would look disconnected from the cube's integrated visual language.
- **No visual feedback**: Rejected — users need confirmation that their input is registered. The green sweep is subtle but effective.

---

## R-006: Enter Key Activation Constraint

**Decision**: Global Enter handler fires ONLY when `document.activeElement === document.body`. Must be validated in NVDA + VoiceOver before release.

**Rationale**: Enter is the universal "activate" key for interactive elements. The handler must never intercept Enter when a button, link, or form control has focus. Checking `document.activeElement === document.body` is the most precise guard — it's only true when no interactive element has focus. This avoids all conflicts with native browser behavior, screen readers, and browser extensions like Vimium.

**Alternatives considered**:
- **Check for body OR canvas OR html**: Rejected — `document.body` is sufficient. The canvas has no tabindex and never receives focus. `document.documentElement` is extremely rare as activeElement.
- **No global Enter shortcut** (just Tab to trigger): Considered — the Devil's Advocate argued this adds complexity to replicate existing behavior. However, the UX expert correctly noted that discoverability is poor with Tab-only: keyboard users may not know the trigger button exists. Enter provides an intuitive discovery path.

---

## R-007: Legend Show/Hide Behavior

**Decision**: Auto-show after 3s of no mouse/touch activity, auto-hide on mouse movement, auto-fade after 8s, re-show on keyboard activity for 5s. Desktop only (>=768px via matchMedia).

**Rationale**: The legend serves keyboard users who may not know shortcuts exist. Auto-showing after inactivity suggests the user is a keyboard user or idle. Hiding on mouse movement avoids visual clutter for mouse users. The 8-second auto-fade prevents persistent visual noise. Low opacity (0.25) and terminal-aesthetic styling (green monospace on black) integrate with the page design without undermining the immersive aesthetic.

**Alternatives considered**:
- **Always visible on desktop**: Rejected — undermines the minimal aesthetic of the splash page. Three visible elements (cube, trigger, legend) is busier than the current two.
- **Tooltip on trigger button**: Considered — simpler, but only visible when the user Tabs to the trigger, which is the discovery problem we're solving.
- **? key to toggle**: Could be added as a future enhancement, but the auto-show/hide behavior is the primary mechanism.
- **UA sniffing for mobile detection**: Rejected — `matchMedia('(min-width: 768px)')` is more reliable and doesn't miss tablet-with-keyboard scenarios.

---

## R-008: Event Key Detection Strategy

**Decision**: Use `e.code === 'Space'` for Spacebar, `e.key` for Enter/Escape/Arrow keys.

**Rationale**: `e.code` refers to the physical key position, which is correct for Space (the key has a consistent physical location across all keyboard layouts). `e.key` is layout-aware (important for international keyboards) and is already used in nav.js for Escape (`e.key === 'Escape'`), providing consistency. Both are supported in all modern browsers (Chrome 51+, Firefox 15+, Safari 10.1+, Edge 79+).

**Alternatives considered**:
- **e.key for all keys**: `e.key` for Space returns a literal `' '` (space character), which is harder to read in code and could be confused with empty strings.
- **e.keyCode (legacy)**: Deprecated and inconsistent across browsers. Not considered.
