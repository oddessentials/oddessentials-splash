# Tasks: Chromatic Glitch Corruption Effect

**Input**: Design documents from `/specs/006-chromatic-glitch/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/glitch-events.md, quickstart.md

**Tests**: No automated test infrastructure — manual testing per quickstart.md (Phase 8).

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Build configuration, HTML markup, and CSS classes needed by all user stories

- [ ] T001 [P] Add `three/examples/jsm/postprocessing/ShaderPass.js` to the `manualChunks.vendor` array in vite.config.mts
- [ ] T002 [P] Add glitch container `<div id="glitchContainer" aria-label="Hidden interactive element">` with 3-4 child `<span class="glitch-pixel">` elements in index.html, positioned before closing `</body>` tag
- [ ] T003 [P] Add CSS classes in src/styles.css: `.glitch-container` (fixed positioning, top/right region, z-index 120, 44x44px min touch target, cursor:pointer), `.glitch-pixel` (small white squares via box-shadow or spans, flicker animation), `.glitch-canvas` (absolute positioning over container, pointer-events:none), and `prefers-reduced-motion` overrides (animation:none for .glitch-pixel)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Module skeleton and inter-module event infrastructure that MUST be complete before any user story

**CRITICAL**: No user story work can begin until this phase is complete

- [ ] T004 Create src/glitch.js module skeleton: side-effect module (no exports) with constants (`GLITCH_HOLD_DURATION = 1800`, `GLITCH_EXPLOSION_DURATION = 1500`, `GLITCH_DESTINATION_URL = 'https://google.com'`, `MAX_ABERRATION = 0.05`), state machine variables (`glitchState = 'dormant'`, `holdStartTime`, `holdProgress`, `isBacktickHeld`, `hasNavigated`, `navState = 'closed'`, `isCubeExploding`), AbortController with `pagehide`/`beforeunload` cleanup handler (matching main.js pattern at line ~469), `dispatchGlitchState()` helper that dispatches `glitch-state-change` CustomEvent on `document`, event listeners for `cube-state-change` (set `isCubeExploding` flag) and `nav-state-change` (sync `navState`), and `stopPropagation` on glitch container's `mousedown`/`touchstart`/`mouseup`/`touchend` events to isolate from cube handlers in main.js
- [ ] T005 Modify src/main.js: add `import './glitch.js'` after existing imports, dispatch `cube-state-change` CustomEvent with `{state: 'exploding'}` when `isExploding` becomes true (hold timeout callback ~line 284) and `{state: 'idle'}` in cleanup, dispatch `composer-ready` CustomEvent with empty detail `{}` (signal only, NO object reference) after EffectComposer initialization, listen for `glitch-pass-register` CustomEvent and call `composer.insertPass(event.detail.pass, index)` to add the pass after the pass named in `event.detail.insertAfter` (main.js retains exclusive EffectComposer ownership per §VIII), add `isGlitchExploding` flag and `glitch-state-change` listener that sets `isGlitchExploding = (state === 'exploding')` and guards `handleDown()` when true

**Checkpoint**: Module skeleton exists, inter-module event bus is wired — user story implementation can begin

---

## Phase 3: User Story 1 — Discover the Glitch (Priority: P1) MVP

**Goal**: A small flickering glitch art cluster is visible in the upper-right viewport on page load, discoverable as an interactive element

**Independent Test**: Load page, observe glitch art cluster with subtle flicker animation in upper-right. Verify no overlap with nav trigger, cube, or keyboard legend. Verify static on reduced-motion.

### Implementation for User Story 1

- [ ] T006 [US1] Implement dormant glitch pixel cluster: query `#glitchContainer` from DOM, verify child `.glitch-pixel` spans are positioned as a small cluster (upper-right viewport region, clear of nav trigger at z-index 200, cube center, and keyboard legend at bottom-left), apply CSS flicker class to activate dormant animation in src/glitch.js
- [ ] T007 [P] [US1] Add `@keyframes glitch-flicker` animation with `steps()` timing function implementing dual-cycle flicker design: slow primary cycle (~4s, opacity 0.6-1.0) with occasional rapid sub-flicker (~200ms bursts), total rate staying below 3 flashes/second per WCAG 2.3.1; add `prefers-reduced-motion` override setting `animation: none` and fixed `opacity: 0.85` for static dormant state in src/styles.css

**Checkpoint**: Dormant glitch visible and flickering — page loads with the glitch art element that invites investigation

---

## Phase 4: User Story 2 — Hover Enhancement (Priority: P1)

**Goal**: Hovering (desktop) or touching (mobile) the glitch intensifies it with localized RGB chromatic aberration and digital noise

**Independent Test**: Hover over glitch on desktop — see RGB aberration spread outward on a localized canvas overlay. Move away — see smooth fade. On mobile, touch near the glitch (44x44px target). Cursor changes to pointer on hover.

### Implementation for User Story 2

- [ ] T008 [US2] Create 200x200px hover `<canvas>` element (class `glitch-canvas`), append to glitch container, and pre-generate a 64x64 noise texture (small canvas with randomized grayscale pixels) at module initialization in src/glitch.js
- [ ] T009 [US2] Implement chromatic aberration rendering on hover canvas: three-pass drawing of noise texture at RGB channel offsets (R shifted left, B shifted right, G centered) with animated offset positions via `requestAnimationFrame` loop (active only while `glitchState === 'enhanced'`), scanline overlay (alternating transparent/dark horizontal lines), and smooth opacity fade-in (~200ms on enter) / fade-out (~200ms on leave) via canvas opacity in src/glitch.js
- [ ] T010 [US2] Add `pointerenter`/`pointerleave` event handlers on glitch container for `dormant → enhanced → dormant` transitions (with `{ signal }` for cleanup), touch event support respecting 44x44px hit target, `cancelAnimationFrame` on leave to stop hover loop, and reduced-motion simplified hover (subtle opacity increase without animated aberration) in src/glitch.js

**Checkpoint**: Hover/touch enhancement works — chromatic aberration responds to pointer interaction

---

## Phase 5: User Story 3 — Hold-to-Explode & Navigation (Priority: P1)

**Goal**: Press-and-hold triggers progressive chromatic intensity building to a full-canvas RGB explosion, then navigates to the destination URL

**Independent Test**: Mouse-hold on glitch for ~1.8s — see progressive intensity ramp, then full-canvas explosion within WebGL canvas, then browser navigates to destination. Release before 1.8s — smooth reverse to dormant.

### Implementation for User Story 3

- [ ] T011 [US3] Implement hold state machine: `mousedown`/`touchstart` on glitch transitions from `enhanced → holding`, track `holdStartTime = performance.now()`, calculate `holdProgress` per frame via `requestAnimationFrame`, release before 1800ms → smooth reverse to dormant (ramp down), threshold reached → transition to `exploding` state and dispatch `glitch-state-change {state:'exploding'}` in src/glitch.js
- [ ] T012 [US3] Create `ChromaticGlitchPass`: custom ShaderPass with GLSL fragment shader implementing RGB channel separation (sample `tDiffuse` at UV offsets for R/G/B), horizontal glitch line displacement (sin-based band offset), color flood overlay (additive RGB wash), and digital noise (hash-based pseudo-random per pixel); define 6 uniforms: `intensity` (float 0-1), `time` (float elapsed), `aberrationAmount` (float 0-0.05), `glitchLineCount` (float 0-20), `colorFlood` (float 0-1), `noiseAmount` (float 0-1) in src/glitch.js
- [ ] T013 [US3] Register ChromaticGlitchPass with EffectComposer: listen for `composer-ready` signal event from main.js (no object reference — signal only), create ChromaticGlitchPass with `enabled = false`, dispatch `glitch-pass-register` CustomEvent with `{pass, insertAfter: 'UnrealBloomPass'}` so main.js adds it to the composer (main.js retains exclusive composer ownership per §VIII), store pass reference locally for uniform control and cleanup disposal in src/glitch.js
- [ ] T014 [US3] Implement progressive hold visual feedback: set `pass.enabled = true` on entering `holding` state, ramp ShaderPass uniforms each frame based on `holdProgress` — 0-30% subtle aberration (`aberrationAmount * 0.3`), 30-70% noticeable intensity with canvas noise, 70-100% strong aberration visible across scene (`aberrationAmount` approaching `MAX_ABERRATION`); update `time` uniform from `performance.now()` in src/glitch.js
- [ ] T015 [US3] Implement explosion animation sequence: on `exploding` state, fire haptic feedback `navigator.vibrate?.([60, 50, 100])` (§VII hold-complete + explosion-trigger pattern; unaffected by prefers-reduced-motion), ramp all uniforms to maximum over `GLITCH_EXPLOSION_DURATION` (~1500ms) — `colorFlood` 0→1, `noiseAmount` 0→1, `glitchLineCount` 0→20; on completion, navigate via `window.location.href = GLITCH_DESTINATION_URL` with `hasNavigated` guard to prevent double navigation, and update `aria-live` region with "Navigating to [destination]" announcement in src/glitch.js
- [ ] T016 [US3] Add reduced-motion explosion alternative: detect `prefers-reduced-motion`, skip full ShaderPass animation, apply a quick brightness flash within canvas (ramp `colorFlood` uniform only over ~300ms) before navigation; add mobile-optimized explosion: detect `isMobile`, reduce `glitchLineCount` max to 8, lower `noiseAmount` max to 0.5, maintain >= 30 FPS floor in src/glitch.js

**Checkpoint**: Hold-to-explode works — progressive feedback builds to full chromatic explosion and navigates to destination

---

## Phase 6: User Story 4 — Keyboard Activation (Priority: P1)

**Goal**: Backtick key hold mirrors the mouse/touch hold behavior — press-and-hold backtick triggers enhancement → explosion → navigation

**Independent Test**: With nav closed and no modifiers, press-and-hold backtick for ~1.8s — see same progressive enhancement and explosion as mouse hold. Release early — smooth reverse. Verify backtick ignored when nav is open or Space is held.

### Implementation for User Story 4

- [ ] T017 [US4] Add backtick `keydown` handler in src/keyboard.js: full guard chain (`e.code === 'Backquote'`, `!e.repeat`, `navState === 'closed'`, `!isSpaceHeld`, `!isGlitchExploding`, `!e.ctrlKey && !e.shiftKey && !e.altKey && !e.metaKey`), set `isBacktickHeld = true`, dispatch `keyboard-action` with `{action: 'backtick-hold-start'}`; add `keyup` handler: if `e.code === 'Backquote'` and `isBacktickHeld`, set `isBacktickHeld = false`, dispatch `keyboard-action` with `{action: 'backtick-hold-end'}`
- [ ] T018 [US4] Add backtick force-release logic in src/keyboard.js: dispatch `backtick-hold-end` on window `blur` (if `isBacktickHeld`), on `nav-state-change` (if `navState !== 'closed'` and `isBacktickHeld`), and on `keyboard-action` `space-hold-start` (if `isBacktickHeld`, cube takes precedence); update `LEGEND_CUBE` array with `{ key: '\`', label: 'Hold glitch' }` between Space and Enter entries; add `isGlitchExploding` variable and `glitch-state-change` listener setting `isGlitchExploding = (state === 'exploding')`
- [ ] T019 [US4] Listen for `keyboard-action` events with `backtick-hold-start` and `backtick-hold-end` actions in src/glitch.js: on `backtick-hold-start`, transition `dormant → enhanced`, begin hold tracking (same as mouse hold logic); on `backtick-hold-end`, if `glitchState !== 'exploding'`, smoothly reverse to dormant and clear hold timer

**Checkpoint**: Keyboard activation works — backtick key hold produces identical experience to mouse/touch hold

---

## Phase 7: User Story 5 — Coexistence with Existing Interactions (Priority: P2)

**Goal**: All existing interactions (cube, nav, keyboard nav) work identically with the glitch present; bidirectional suppression prevents conflicts

**Independent Test**: Perform all existing interactions (cube hold-to-explode via Space/mouse, nav open/close/maximize, Tab/Arrow/Enter keyboard nav) and verify identical behavior. Then verify: glitch clicks don't trigger cube hold, glitch suppressed during cube explosion, cube suppressed during glitch explosion.

### Implementation for User Story 5

- [ ] T020 [US5] Implement forced-dormant transition logic in src/glitch.js: when `cube-state-change {state:'exploding'}` or `nav-state-change` (non-closed) fires while glitch is in `enhanced` or `holding` state, immediately cancel hold RAF loop, reset `holdProgress` to 0, hide hover canvas, set `pass.enabled = false` if ShaderPass is active, transition to `dormant` state and dispatch `glitch-state-change {state:'dormant'}`
- [ ] T021 [US5] Verify all coexistence scenarios from quickstart.md: cube hold-to-explode (Space + mouse) still navigates to demonstration page, nav panel open/close/maximize functions normally, Tab/Arrow/Enter keyboard navigation unaffected, clicking glitch does NOT start cube hold (`stopPropagation` effective), glitch fully suppressed when nav panel is open, glitch fully suppressed during cube explosion, all event payloads match contracts/glitch-events.md schema

**Checkpoint**: Zero regressions — all existing interactions preserved alongside the new glitch feature

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Bundle validation, comprehensive testing, and resource lifecycle verification

- [ ] T022 [P] Build project (`npm run build`) and validate bundle budgets: app chunk <= 25KB, vendor chunk <= 550KB; if app chunk exceeds budget, identify optimization opportunities (dead code, shader string minification)
- [ ] T023 [P] Run full quickstart.md manual test matrix: dormant visibility and flicker, hover chromatic aberration (desktop pointer + mobile touch), hold-to-explode (mouse + touch + backtick keyboard), reduced-motion (static dormant + simplified hover + brightness flash explosion), accessibility (aria-label on glitch, aria-live navigation announcement, keyboard legend shows backtick), mobile touch target (44x44px)
- [ ] T024 Verify resource cleanup on `pagehide` in src/glitch.js: `ShaderPass.dispose()` called on ChromaticGlitchPass and its render target, `AbortController.abort()` removes all event listeners, `cancelAnimationFrame` stops hover loop, noise texture canvas dereferenced, confirm zero dangling RAF callbacks or event listeners via DevTools

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — can start immediately. All 3 tasks are parallel (different files).
- **Foundational (Phase 2)**: Depends on Setup completion — BLOCKS all user stories.
- **User Stories (Phase 3-7)**: All depend on Foundational phase completion.
  - US1 (Phase 3): No dependencies on other stories
  - US2 (Phase 4): Depends on US1 (dormant DOM elements must exist for hover to target)
  - US3 (Phase 5): Depends on US2 (hover state is the entry point to hold)
  - US4 (Phase 6): Depends on US3 (keyboard triggers the same hold/explode logic)
  - US5 (Phase 7): Depends on US1-US4 (coexistence verifies all stories work together)
- **Polish (Phase 8)**: Depends on all user stories being complete.

### User Story Dependencies

```
US1 (Dormant) ──→ US2 (Hover) ──→ US3 (Hold/Explode) ──→ US4 (Keyboard) ──→ US5 (Coexistence)
    P1 MVP          P1               P1                      P1                  P2
```

Note: Unlike typical features where user stories are independent, this feature's stories form a chain — each state layer builds on the previous one. US1 creates the DOM target, US2 adds hover behavior, US3 adds hold/explosion, US4 adds keyboard parity. US5 (P2) is the integration verification layer.

### Within Each User Story

- Core rendering/DOM before event handlers
- State transitions before visual effects
- Primary behavior before reduced-motion/mobile alternatives
- Accessibility (aria) alongside or after primary behavior

### Parallel Opportunities

- **Phase 1**: T001 + T002 + T003 can all run in parallel (vite.config.mts, index.html, styles.css)
- **Phase 3**: T006 + T007 can run in parallel (glitch.js + styles.css)
- **Phase 8**: T022 + T023 can run in parallel (build validation + manual testing)

---

## Parallel Example: Phase 1 Setup

```bash
# Launch all 3 setup tasks together (all different files):
Task: "Add ShaderPass to manualChunks.vendor in vite.config.mts"
Task: "Add glitch container div in index.html"
Task: "Add glitch CSS classes in src/styles.css"
```

## Parallel Example: User Story 1

```bash
# Launch both US1 tasks together (different files):
Task: "Implement dormant pixel cluster DOM references in src/glitch.js"
Task: "Add @keyframes glitch-flicker animation in src/styles.css"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (3 tasks, all parallel)
2. Complete Phase 2: Foundational (2 tasks, sequential)
3. Complete Phase 3: User Story 1 — Discover the Glitch (2 tasks)
4. **STOP and VALIDATE**: Load page, verify dormant glitch is visible and flickering
5. This delivers the foundational visual element that all other stories build upon

### Incremental Delivery

1. Setup + Foundational → Module skeleton and event infrastructure ready
2. Add US1 (Dormant) → Visible glitch art on page (MVP)
3. Add US2 (Hover) → Interactive hover enhancement
4. Add US3 (Hold/Explode) → Full hold-to-explode navigation flow
5. Add US4 (Keyboard) → Backtick keyboard parity
6. Add US5 (Coexistence) → Integration verification, zero regressions
7. Polish → Bundle validation, full test matrix, cleanup verification

### Single-Developer Strategy

This feature is best implemented by a single developer due to the chained story dependencies and the fact that most implementation centers on a single new file (`src/glitch.js`). Estimated: 5 phases, ~24 tasks, with the core glitch module being the primary work.

---

## Notes

- [P] tasks = different files, no dependencies on incomplete tasks
- [US#] label maps task to specific user story from spec.md
- Stories form a dependency chain (US1→US2→US3→US4→US5) — this is atypical but correct for layered rendering states
- No automated tests — all verification is manual per quickstart.md
- Monitor app chunk budget (<=25KB) throughout — the new glitch.js module adds estimated 3-6KB minified
- The `composer-ready` (signal) + `glitch-pass-register` (pass handoff) two-event handshake in T005/T013 keeps EffectComposer ownership in main.js per §VIII
- Commit after each completed phase for clean git history
