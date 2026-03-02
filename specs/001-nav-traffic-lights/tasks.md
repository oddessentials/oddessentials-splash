# Tasks: Interactive Nav Traffic Light Buttons & Version/Slogan Footer

**Input**: Design documents from `/specs/001-nav-traffic-lights/`
**Prerequisites**: plan.md (required), spec.md (required), research.md, data-model.md, contracts/

**Tests**: Not explicitly requested in spec. No test tasks generated. Manual testing via quickstart.md checklist.

**Organization**: Tasks grouped by user story (P1→P4) to enable independent implementation and testing.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

---

## Phase 0: Critical Bug Fix (CI Pipeline)

**Purpose**: Fix blocking CI assertion failure in the release pipeline. The `_headers` caching assertion (SC-008) fails on every run due to two bugs.

**Root Cause**: (1) The `_headers` file has leading spaces before path patterns (e.g., ` /assets/*` instead of `/assets/*`), which violates Cloudflare Pages format. (2) The CI assertion in release.yml uses a regex `^\/assets\/\*` without the multiline flag `m` — since stanzas include `#` comment lines before the path, the regex never matches the start of the path line, only the start of the comment.

- [x] T000a Fix _headers file: remove leading spaces from path patterns in _headers — change ` /assets/*` to `/assets/*`, ` /img/ascii-*.svg` to `/img/ascii-*.svg`, and ` /*` to `/*` (3 lines corrected)
- [x] T000b Fix CI assertion regex in .github/workflows/release.yml — on the line containing `stanzas.find(s => /^\/assets\/\*/.test(s.trim()))`, add the multiline flag: change `/^\/assets\/\*/` to `/^\/assets\/\*/m` so `^` matches the start of any line within the stanza (not just the start of the entire stanza string which begins with a `#` comment)

**Checkpoint**: CI `Assert _headers caching rules` step will now pass. Both the bash `grep` checks and the Node.js stanza-level check will succeed.

---

## Phase 1: Setup (Build Pipeline & Vite Plugin)

**Purpose**: Build infrastructure required before any feature work. Version injection must be in place for US3, and the CI rebuild step must exist before merging.

- [x] T001 [P] Add htmlVersionPlugin to vite.config.mts — import `readFileSync` from `'fs'`, read `package.json` version, define `htmlVersionPlugin` function returning a Vite plugin with `transformIndexHtml` that replaces `%APP_VERSION%` globally, add `plugins: [htmlVersionPlugin(pkg.version)]` to the `defineConfig` call (see research.md R-005 for exact pattern)
- [x] T002 [P] Add CI rebuild step to .github/workflows/release.yml — insert a new step between the semantic-release step and the Discord notification step, named "Rebuild with correct version", running `npm run build`, gated on `if: steps.semantic.outputs.new_release_published == 'true'` (see research.md R-006 for placement details)

**Checkpoint**: `npm run dev` starts without errors. `npm run build` succeeds. Version plugin is active (verify by checking for `%APP_VERSION%` replacement in dev server HTML source).

---

## Phase 2: Foundational (HTML Structure & CSS Fixes)

**Purpose**: Shared HTML and CSS changes that MUST be complete before any user story implementation. These modify the DOM structure that US1-US4 all depend on.

**CRITICAL**: No user story work can begin until this phase is complete.

- [x] T003 Convert first dot group from spans to buttons in index.html — in the first `.nav-header-dots` container (lines 127-131), replace the three `<span class="nav-header-dot"></span>` elements with `<button class="nav-header-dot" aria-label="Close panel"></button>`, `<button class="nav-header-dot" aria-label="Restore panel size" aria-disabled="true"></button>`, and `<button class="nav-header-dot" aria-label="Maximize panel"></button>`. The yellow dot (2nd) starts with `aria-disabled="true"` because the panel opens in normal state where restore has no action (FR-004). See quickstart.md Dot Button HTML Structure.
- [x] T004 Add aria-hidden to spacer dots group in index.html — on the second `.nav-header-dots` container (line 133, the one with `style="visibility:hidden"`), add `aria-hidden="true"` attribute. Keep the inner elements as `<span>` (NOT `<button>`). See research.md R-009.
- [x] T005 Add footer slogan and version HTML to index.html — inside the existing `.nav-footer` div (after the `.nav-footer-ascii` div, before the closing `</div>` of `.nav-footer`), add the slogan div and version link div with `%APP_VERSION%` placeholder (see quickstart.md Footer HTML Structure for exact markup)
- [x] T006 [P] Add dot button reset and hit-area CSS to src/styles.css — add rules for `.nav-header-dot` as `<button>`: reset `border: none; background: none; padding: 0; margin: 0; cursor: pointer; font-family: inherit;`, set `width: 28px; height: 28px; display: flex; align-items: center; justify-content: center;` for 28px hit area (FR-003), style the inner colored circle via `::before` pseudo-element at 10px width/height with `border-radius: 50%` and the existing nth-child background colors (#ff5f57, #ffbd2e, #28c840). Update `.nav-header-dots` gap to account for 28px button size. Remove the old `.nav-header-dot` size/border-radius rules that applied to the span.
- [x] T007 [P] Fix scanline overlay border-radius in src/styles.css — change `.nav-panel::after` rule (line 338) from `border-radius: 14px` to `border-radius: inherit` so the scanline overlay tracks the panel's border-radius in all states (see research.md R-008)

**Checkpoint**: Page loads with buttons in the header (visible as colored dots, clickable but no JS behavior yet). Footer shows slogan text and version placeholder (replaced by Vite plugin). Scanline overlay corners match panel corners. Spacer dots are not in accessibility tree.

---

## Phase 3: User Story 1 — Traffic Light Close & Maximize (Priority: P1) MVP

**Goal**: The three traffic light dots become interactive buttons. Green maximizes, yellow restores, red closes. Hover reveals ASCII icons on all three. Yellow is dimmed when panel is in normal state. Transition guard prevents rapid-click jank.

**Independent Test**: Open nav panel → hover dots (all 3 show icons) → click green (panel fills viewport) → click yellow (panel restores) → click red (panel closes). Also test: trigger button closes from maximized. Rapid-click green then yellow during transition — second click is ignored.

### Implementation for User Story 1

- [x] T008 [US1] Rewrite src/nav.js with three-state machine — replace `let isOpen = false` with `let panelState = 'closed'` and `let transitioning = false`. Replace `toggleNav()` with four explicit functions: `openPanel()` (closed→normal), `closePanel()` (any→closed, FR-013 direct close), `maximizePanel()` (normal→maximized), `restorePanel()` (maximized→normal). Each function: checks `transitioning` guard, updates `panelState`, toggles CSS classes (`.open` for both open states, `.maximized` additive — see data-model.md State Transitions), updates `aria-expanded` on trigger, morphs icon, dispatches `nav-state-change` CustomEvent per contracts/nav-state-event.md. Register `transitionend` listener on panel filtered to `propertyName === 'opacity'` to clear `transitioning` flag (see research.md R-010). Update trigger click handler to call `openPanel()` when closed, `closePanel()` otherwise (FR-009). Update outside-click handler to call `closePanel()` when `panelState === 'normal'` (maximized covers viewport — no outside clicks). Update Escape handler to call `closePanel()` from any open state and return focus to trigger (FR-010). Preserve: null guard, `trigger.disabled = false`, panel click `stopPropagation`, haptic on open.
- [x] T009 [US1] Add dot click handlers in src/nav.js — query dot buttons via `panel.querySelectorAll('.nav-header-dot')` inside the null guard. Assign: dots[0] (red) → `closePanel()`, dots[1] (yellow) → `restorePanel()` (no-op if `panelState !== 'maximized'`), dots[2] (green) → `maximizePanel()` (no-op if `panelState === 'maximized'`). Each handler calls `e.stopPropagation()` to prevent triggering the panel's stopPropagation or outside-click handler. Additionally, toggle `aria-disabled` on the yellow dot: set `dots[1].setAttribute('aria-disabled', 'true')` in `openPanel()`/`restorePanel()` (normal state — restore has no action) and `dots[1].removeAttribute('aria-disabled')` in `maximizePanel()` (maximized state — restore is active). See FR-004 and spec addendum UX Lead guidance.
- [x] T010 [P] [US1] Add dot hover icon CSS to src/styles.css — implement macOS group-hover pattern: `.nav-header-dots:hover .nav-header-dot::after` with `content` showing the ASCII icons (× for :nth-child(1), – for :nth-child(2), + for :nth-child(3)), `font-family: var(--font-mono)`, `font-size: 10px`, `color: rgba(0,0,0,0.85)`, centered via `position: absolute` + `inset: 0` with `display: flex; align-items: center; justify-content: center`. The `::after` sits on top of the colored `::before` circle. Icons appear on ALL dots simultaneously when hovering ANY dot in the group (FR-002).
- [x] T011 [P] [US1] Add yellow dimmed state CSS to src/styles.css — add rule `.nav-panel:not(.maximized) .nav-header-dot:nth-child(2) { opacity: 0.35; cursor: default; }` (FR-004). The yellow dot is visually dimmed when the panel is not maximized.
- [x] T012 [P] [US1] Add maximized panel base CSS to src/styles.css — add `.nav-panel.open.maximized` rule with: `inset: 0; width: 100vw; height: 100vh; max-height: none; border-radius: 0; bottom: auto; right: auto; transform: none;`. These layout properties change instantly (not animated — they are NOT in the transition list, per FR-011). The existing `transition` on `.nav-panel.open` (transform, opacity, visibility) remains unchanged.
- [x] T013 [P] [US1] Add opacity-dip transition CSS to src/styles.css — add `.nav-panel.dip-out { opacity: 0; transition: opacity 0.15s var(--smooth-ease); }` and `.nav-panel.dip-in { opacity: 1; transition: opacity 0.15s var(--smooth-ease); }`. These classes are toggled by JS during the maximize/restore choreography (see spec addendum "Opacity-dip choreography" for the 6-step sequence).
- [x] T014 [US1] Implement opacity-dip choreography in src/nav.js — in `maximizePanel()` and `restorePanel()`: set `transitioning = true`, add `.dip-out` class, listen for `transitionend` on opacity, then swap `.maximized` class (add or remove), replace `.dip-out` with `.dip-in`, listen for second `transitionend`, then clear `.dip-out`/`.dip-in` classes and set `transitioning = false`. Dispatch `nav-state-change` event after the `.maximized` class is swapped (during the dip, per contracts/nav-state-event.md dispatch points).

**Checkpoint**: Full traffic light interaction works: green maximizes (opacity dip), yellow restores (opacity dip), red closes. Hover shows all 3 icons. Yellow dimmed in normal state. Rapid clicks rejected during transition. Trigger button closes from maximized. Escape closes from any state.

---

## Phase 4: User Story 2 — Maximized Panel Layout Across Devices (Priority: P2)

**Goal**: Maximized panel looks correct at all viewport sizes. Wide screens (>1024px) get a centered 600px content column. Mobile (<=480px) goes edge-to-edge. 3D scene throttles to ~4fps when maximized and resumes immediately when restored/closed.

**Independent Test**: Maximize panel at 320px (edge-to-edge, no border-radius), at 768px (fills viewport), at 1440px+ (content in 600px centered column, header full-width). Check DevTools Performance tab during maximize→restore: no dropped frames. Open DevTools Console → monitor rAF calls: ~4/sec when maximized, ~60/sec when restored.

### Implementation for User Story 2

- [x] T015 [P] [US2] Add responsive maximized layout CSS to src/styles.css — add `@media (min-width: 1025px) { .nav-panel.open.maximized .nav-body, .nav-panel.open.maximized .nav-footer { max-width: 600px; margin-left: auto; margin-right: auto; width: 100%; } }` for 600px centered column on wide viewports (FR-008). Add mobile override: `@media (max-width: 480px) { .nav-panel.open.maximized { border-radius: 0; } }` for edge-to-edge (FR-007). Verify that `.nav-panel.open.maximized` specificity (0,3,0) overrides the mobile `@media .nav-panel` (0,1,0) — no `!important` needed.
- [x] T016 [US2] Add nav-state-change CustomEvent listener and render throttle to src/main.js — inside the async IIFE (after the AbortController setup at ~line 313), declare `let throttleInterval = 0; let lastRenderTime = 0;`. Register listener via `add('nav-state-change', (e) => { throttleInterval = e.detail.state === 'maximized' ? 250 : 0; })`. In the `animate()` function (line 350), add the parameter `now` from rAF callback, and add the timestamp gate at the top of the function body: `if (throttleInterval && now - lastRenderTime < throttleInterval) { rafId = requestAnimationFrame(animate); return; } lastRenderTime = now;`. Move `rafId = requestAnimationFrame(animate);` to the END of animate (it's already there at line 429). See research.md R-002 and contracts/nav-state-event.md consumer contract.

**Checkpoint**: Maximized panel fills viewport at all sizes. Content is centered in 600px column on wide screens. Mobile is edge-to-edge. 3D rendering visibly slows when maximized (observe cube animation pace). Restoring/closing immediately resumes full frame rate.

---

## Phase 5: User Story 3 — Version Display & Slogan Footer (Priority: P3)

**Goal**: Footer shows "Force multipliers for small businesses." centered below ASCII art, and version link right-aligned below that. Version is injected at build time from package.json. CI deploys the correct bumped version.

**Independent Test**: Open nav panel → scroll to footer → slogan visible centered in dim green → version visible right-aligned as link → click version link → GitHub releases opens in new tab. Run `npm run build` → inspect `dist/index.html` → search for `%APP_VERSION%` (should not exist) → search for `v1.5.1` (or current version, should exist).

### Implementation for User Story 3

- [x] T017 [P] [US3] Add footer slogan and version CSS to src/styles.css — add `.nav-footer-slogan` rule: `font-family: var(--font-mono); font-size: 9px; line-height: 1.4; color: rgba(0, 255, 0, 0.18); text-align: center; letter-spacing: 0.5px; margin-top: 6px;`. Add `.nav-footer-version` rule: same font properties but `font-size: 8px; text-align: right; margin-top: 3px;`. Add `.nav-footer-version a` rule: `color: inherit; text-decoration: none; transition: color 0.25s ease;`. Add `.nav-footer-version a:hover` rule: `color: rgba(0, 255, 0, 0.45);`. Add `.nav-footer-version a:focus-visible` rule: `outline: 1px solid var(--green); outline-offset: 2px;`. See quickstart.md Reference Values for exact typography specs.
- [x] T018 [P] [US3] Add mobile responsive footer CSS to src/styles.css — inside the existing `@media (max-width: 480px)` block, add `.nav-footer-slogan { font-size: 7.5px; }` and `.nav-footer-version { font-size: 7px; }`.

**Checkpoint**: Footer displays slogan and version with correct styling. Version links to GitHub releases. Hover brightens version text. Mobile fonts scale down. `npm run build` produces dist/index.html with literal version string (no placeholder).

---

## Phase 6: User Story 4 — Keyboard & Accessibility Navigation (Priority: P4)

**Goal**: All traffic light buttons reachable via Tab with visible focus indicators. Focus trap in maximized state cycles among all interactive elements. ARIA roles update dynamically. Reduced motion respects all new transitions.

**Independent Test**: Open nav panel → Tab → focus lands on red dot button with green outline → Tab to yellow → Tab to green → Enter to maximize → Tab cycles through all 20 focusable elements (3 buttons + 16 links + 1 version link) and wraps → Escape → panel closes, focus returns to trigger. Enable `prefers-reduced-motion` in DevTools → repeat → all transitions are instant (<100ms).

### Implementation for User Story 4

- [x] T019 [P] [US4] Add focus-visible styles for dot buttons to src/styles.css — add `.nav-header-dot:focus-visible { outline: 2px solid var(--green); outline-offset: 2px; }` matching the existing `.nav-trigger:focus-visible` pattern (styles.css lines 409-412).
- [x] T020 [US4] Add ARIA role/modal/label management to src/nav.js — in each state transition function, update ARIA attributes on the panel element per data-model.md ARIA table: `openPanel()` sets `role="navigation"`, `aria-label="Main navigation"`, removes `aria-modal`. `maximizePanel()` (after `.maximized` class swap) sets `role="dialog"`, `aria-modal="true"`, `aria-label="Navigation panel — maximized"`. `restorePanel()` (after `.maximized` removal) restores `role="navigation"`, removes `aria-modal`, `aria-label="Main navigation"`. `closePanel()` restores navigation role. See research.md R-007 for state mapping.
- [x] T021 [US4] Add focus trap for maximized state to src/nav.js — add a `keydown` listener on the panel element. When `panelState === 'maximized'` and `e.key === 'Tab'`: query all focusable elements via `panel.querySelectorAll('button:not([disabled]), a[href]')`. If `e.shiftKey` and `document.activeElement === firstFocusable`, prevent default and focus last. If `!e.shiftKey` and `document.activeElement === lastFocusable`, prevent default and focus first. When entering maximized state, move focus to the first focusable element (red dot button). See research.md R-004.
- [x] T022 [P] [US4] Extend reduced-motion CSS in src/styles.css — in the existing `@media (prefers-reduced-motion: reduce)` block (lines 390-400), add `.nav-header-dot` and `.nav-footer-version a` to the `transition-duration: 0.01ms !important` selector list. Also add `.nav-panel.dip-out, .nav-panel.dip-in` to ensure the opacity-dip transition is effectively instant under reduced motion (FR-024).

**Checkpoint**: All keyboard interactions work per spec. Focus trap cycles correctly in maximized state. Screen reader announces "dialog" when maximized, "navigation" when normal. Reduced motion eliminates all visible animation.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Final verification, build validation, and cleanup.

- [x] T023 Run `npm run build` and verify build succeeds with no errors — check that dist/index.html contains the literal version string (not `%APP_VERSION%`), that the obfuscator assertion passes (FR-014), and that the chunk structure assertion passes (2 JS + >=1 CSS)
- [x] T024 Run `npm run dev` and execute the full manual test checklist from quickstart.md — verify all 10 test scenarios pass across desktop and mobile viewports
- [x] T025 Verify no banned CSS properties are animated — search src/styles.css for any `transition` or `animation` declarations that include width, height, top, left, margin, padding, or backdrop-filter (SC-008)
- [x] T026 Delete SPEC-version-slogan-footer.md from repository root — this file's content is fully captured in specs/001-nav-traffic-lights/ artifacts and is no longer needed

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — can start immediately. T001 and T002 are parallel (different files).
- **Foundational (Phase 2)**: T003-T005 depend on nothing (HTML changes). T006-T007 are parallel (different CSS sections). T003 should complete before Phase 3 (buttons must exist for JS handlers).
- **US1 (Phase 3)**: Depends on Phase 2 completion (buttons in DOM, button CSS ready). T008 is the critical path (nav.js rewrite). T009 depends on T008. T010-T013 are CSS-only and parallel with T008. T014 depends on T008 and T013.
- **US2 (Phase 4)**: Depends on US1 completion (maximized state must exist in nav.js). T015 (CSS) and T016 (main.js) are parallel.
- **US3 (Phase 5)**: Depends on Phase 1 (Vite plugin) and Phase 2 (footer HTML). Independent of US1/US2. Can be done in parallel with US1 if desired.
- **US4 (Phase 6)**: Depends on US1 (buttons + state machine) and US2 (maximized state for focus trap). T019, T022 (CSS) are parallel with T020, T021 (JS).
- **Polish (Phase 7)**: Depends on all user stories being complete.

### User Story Dependencies

```text
Phase 1 (Setup) ────────────┬──────────────────────────────────────┐
                             │                                      │
Phase 2 (Foundational) ─────┤                                      │
                             │                                      │
                    ┌────────┴────────┐                             │
                    │                 │                              │
              Phase 3 (US1)    Phase 5 (US3) ◄──────────────────────┘
                    │           (independent)
                    │
              Phase 4 (US2)
                    │
              Phase 6 (US4)
                    │
              Phase 7 (Polish)
```

- **US1 (P1)**: Depends on Phase 2. Core feature — all other stories except US3 build on it.
- **US2 (P2)**: Depends on US1 (maximized state). Adds responsive layout and WebGL throttle.
- **US3 (P3)**: Depends on Phase 1 + Phase 2 only. **Can run in parallel with US1/US2**.
- **US4 (P4)**: Depends on US1 + US2 (focus trap requires maximized state).

### Parallel Opportunities

**Within Phase 1**: T001 (vite.config.mts) and T002 (release.yml) — different files, fully parallel.

**Within Phase 2**: T003-T005 (index.html changes, sequential within same file), then T006 and T007 (src/styles.css, parallel — different rule blocks).

**Within Phase 3 (US1)**: T010, T011, T012, T013 (all CSS) can run parallel with T008 (nav.js rewrite). T009 and T014 must wait for T008.

**Within Phase 4 (US2)**: T015 (CSS) and T016 (main.js) — different files, fully parallel.

**Within Phase 5 (US3)**: T017 and T018 — both CSS but different sections, parallel.

**Within Phase 6 (US4)**: T019, T022 (CSS) parallel with T020, T021 (nav.js).

**Cross-story parallel**: US3 (Phase 5) can run entirely in parallel with US1 (Phase 3) and US2 (Phase 4) since it only depends on Phase 1+2.

---

## Parallel Example: User Story 1

```bash
# After Phase 2 completes, launch CSS tasks in parallel with nav.js rewrite:
Task: T008 "Rewrite nav.js with three-state machine"
Task: T010 "Add dot hover icon CSS to src/styles.css"
Task: T011 "Add yellow dimmed state CSS to src/styles.css"
Task: T012 "Add maximized panel base CSS to src/styles.css"
Task: T013 "Add opacity-dip transition CSS to src/styles.css"

# Then sequentially:
Task: T009 "Add dot click handlers in src/nav.js" (depends on T008)
Task: T014 "Implement opacity-dip choreography in src/nav.js" (depends on T008, T013)
```

## Parallel Example: US3 alongside US1

```bash
# US3 can start as soon as Phase 1 + Phase 2 complete:
Task: T017 "Add footer slogan and version CSS" (parallel with all US1 tasks)
Task: T018 "Add mobile responsive footer CSS" (parallel with all US1 tasks)
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (T001-T002)
2. Complete Phase 2: Foundational (T003-T007)
3. Complete Phase 3: User Story 1 (T008-T014)
4. **STOP and VALIDATE**: Traffic lights work — green maximizes, yellow restores, red closes
5. This is a shippable increment (core feature complete)

### Incremental Delivery

1. Setup + Foundational → Build pipeline ready, HTML structure ready
2. Add US1 → Test traffic lights → **MVP shippable**
3. Add US2 → Test responsive layout + WebGL throttle → Enhanced experience
4. Add US3 → Test version/slogan footer → Content complete (can be done alongside US1/US2)
5. Add US4 → Test keyboard/a11y → WCAG AA compliant
6. Polish → Build verification, cleanup → Production ready

### Recommended Execution Order (Single Developer)

```text
T001, T002 (parallel) → T003 → T004 → T005 → T006, T007 (parallel)
→ T008, T010, T011, T012, T013 (parallel) → T009 → T014
→ T015, T016 (parallel) → T017, T018 (parallel)
→ T019, T022 (parallel) → T020 → T021
→ T023 → T024 → T025 → T026
```

Total: 28 tasks across 8 phases (including 2 critical bug fixes already applied).

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story is independently completable and testable at its checkpoint
- The spec's SPEC-version-slogan-footer.md contains reference CSS values — keep it available during implementation, delete in T026
- nav.js T008 is the critical path — it's the most complex single task (~45 net lines of structural rewrite)
- All CSS tasks reference src/styles.css — when parallelizing, assign to non-overlapping rule sections to avoid merge conflicts
- Commit after each phase completion for clean rollback points
