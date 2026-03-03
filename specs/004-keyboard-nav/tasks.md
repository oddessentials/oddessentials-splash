# Tasks: Keyboard Navigation Mastery

**Input**: Design documents from `/specs/004-keyboard-nav/`
**Prerequisites**: plan.md (required), spec.md (required), research.md, data-model.md, contracts/keyboard-events.md

**Tests**: No automated tests requested (Playwright was removed). Manual browser testing and NVDA/VoiceOver validation per quickstart.md.

**Organization**: Tasks grouped by user story for independent implementation and testing.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Create the keyboard.js module skeleton and shared accessibility elements needed by all user stories.

- [x] T001 Create `src/keyboard.js` module with null-guard pattern (matching nav.js), nav-state-change listener to track `navState`, isInteractiveElement() helper function, and AbortController for cleanup. Import it from `src/main.js` via `import './keyboard.js'`. The module should dispatch `keyboard-action` CustomEvents on `document` per the contract in `specs/004-keyboard-nav/contracts/keyboard-events.md`. Initially the keydown/keyup listeners can be empty stubs that will be filled by user story tasks.
- [x] T002 [P] Add visually-hidden live region `<div aria-live="polite" aria-atomic="true" class="sr-only">` to `index.html` (before closing `</body>` tag) for screen reader announcements (FR-031). Add corresponding `.sr-only` CSS class to `src/styles.css` using clip-rect pattern: `position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0,0,0,0); white-space: nowrap; border: 0;`
- [x] T003 [P] In `src/main.js`, after `document.body.appendChild(renderer.domElement)` (canvas creation), add `role="img"` and `aria-label="Interactive rotating 3D ASCII cube"` to `renderer.domElement` (FR-030). Also add a `keyboard-action` event listener on `document` (empty handler stub that will be filled by US1 task).
- [x] T004 [P] In `src/styles.css`, change `.nav-link:focus-visible` outline from `1px solid var(--green)` to `2px solid var(--green)` (FR-033, WCAG 2.4.13 compliance). This is at approximately line 535 of styles.css.

**Checkpoint**: keyboard.js exists and is imported, ARIA infrastructure in place, focus-visible fix applied. No keyboard behavior yet.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Wire up the keyboard-action event consumption in main.js and nav.js so that user story implementations can dispatch events and have them handled.

**Warning**: No user story work can begin until this phase is complete.

- [x] T005 In `src/main.js`, implement the `keyboard-action` event listener (stub from T003). Handle `action === 'space-hold-start'`: set `isPointerDown = true`, `pointerX = 0`, `pointerY = 0`, call `startHold()`. Handle `action === 'space-hold-end'`: call `handleUp()`. Note: the window blur listener for force-releasing spacebar lives in keyboard.js (T010), NOT here — main.js does not track `isSpaceHeld`. Reference: contracts/keyboard-events.md for exact schema.
- [x] T006 In `src/nav.js`, add a `keyboard-action` event listener on `document` using an AbortController signal for Constitution V compliance (create a module-level `const kbAc = new AbortController()` and pass `{ signal: kbAc.signal }` — add `kbAc.abort()` to a `pagehide` listener for cleanup). Handle `action === 'nav-toggle'`: call `trigger.click()`, then schedule focus to first `.nav-link` via `requestAnimationFrame` after panel opens. Handle `action === 'nav-focus'` with `direction` values: implement `setActiveLink(index)` function using roving tabindex (tabindex="0" on active, tabindex="-1" on others, `.focus()`, `scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })`). Add `navLinks` array (populated from `panel.querySelectorAll('.nav-link')`) and `activeNavIndex` state variable. Initialize roving tabindex in `openPanel()`, reset in `closePanel()`. Reference: data-model.md NavFocusState entity, Constitution V.
- [x] T007 In `src/keyboard.js`, implement the `nav-state-change` listener to force-release spacebar hold: if `navState` changes to non-`'closed'` and `isSpaceHeld === true`, dispatch `keyboard-action` with `{ action: 'space-hold-end' }` and set `isSpaceHeld = false` (FR-010). This ensures US3 (disable spacebar when nav active) works automatically once US1 spacebar handling is implemented.

**Checkpoint**: Event infrastructure wired. keyboard.js → main.js (cube hold) and keyboard.js → nav.js (nav toggle/focus) communication paths functional. Ready for user story implementations.

---

## Phase 3: User Story 1 — Spacebar Holds Cube in Center (Priority: P1) MVP

**Goal**: Pressing and holding Spacebar centers the cube, provides green sweep visual feedback, and triggers the hold-to-explode sequence at 3 seconds — identical to pointer hold behavior.

**Independent Test**: Press Space with nothing focused, verify cube centers and green sweep appears. Release Space, verify cube resumes rotation. Hold for 3 seconds, verify explosion triggers.

### Implementation for User Story 1

- [x] T008 [US1] In `src/keyboard.js`, implement the Spacebar keydown handler inside the document keydown listener. Guards: `e.code === 'Space'`, `!e.repeat`, `navState === 'closed'`, `document.activeElement === document.body`, and no modifier keys (`!e.ctrlKey && !e.shiftKey && !e.altKey && !e.metaKey`). When all guards pass: `e.preventDefault()`, set `isSpaceHeld = true`, dispatch `keyboard-action` with `{ action: 'space-hold-start' }`. Reference: FR-001, FR-003, FR-019, FR-032.
- [x] T009 [US1] In `src/keyboard.js`, implement the Spacebar keyup handler inside the document keyup listener. Guard: `e.code === 'Space'` and `isSpaceHeld === true`. Action: set `isSpaceHeld = false`, dispatch `keyboard-action` with `{ action: 'space-hold-end' }`. Reference: FR-002.
- [x] T010 [US1] In `src/keyboard.js`, add a window blur listener that force-releases spacebar: if `isSpaceHeld`, set `isSpaceHeld = false` and dispatch `keyboard-action` with `{ action: 'space-hold-end' }`. Use the module's AbortController for cleanup. Reference: FR-004.
- [x] T011 [US1] In `src/main.js`, update the live region `<div aria-live="polite">` text content when handling `space-hold-start` (set to "Cube centered") and when the hold-to-explode completes (set to "Hold complete. Opening navigation."). Get the live region element via `document.querySelector('[aria-live="polite"]')` and cache the reference. Reference: FR-031.

**Checkpoint**: Spacebar hold-to-center works. Spacebar hold-to-explode works. Window blur releases hold. Key repeat ignored. Live region announces state changes. Native Space behavior preserved on focused elements.

---

## Phase 4: User Story 2 — Enter Opens Navigation Menu (Priority: P1)

**Goal**: Pressing Enter when nothing is focused opens the nav panel and moves focus to the first navigation link.

**Independent Test**: Click page background, press Enter, verify nav opens with focus on first link (GitHub).

### Implementation for User Story 2

- [x] T012 [US2] In `src/keyboard.js`, implement the Enter keydown handler inside the document keydown listener. Guards: `e.key === 'Enter'`, `navState === 'closed'`, `document.activeElement === document.body`, and nav trigger exists and is not disabled (`!trigger.disabled`). Do NOT check the `transitioning` flag here — it is private to nav.js and inaccessible. Instead, rely on nav.js's internal `openPanel()` guard which already returns early if `transitioning === true` (nav.js:41). When guards pass: `e.preventDefault()`, dispatch `keyboard-action` with `{ action: 'nav-toggle' }`. Reference: FR-006, FR-008, FR-029. The `trigger` reference should be obtained via `document.getElementById('navTrigger')` at module init with null guard.
- [x] T013 [US2] In `src/nav.js`, in the `keyboard-action` handler for `nav-toggle` (from T006), ensure focus moves to the first `.nav-link` after the panel open transition begins. Use `requestAnimationFrame(() => { const firstLink = panel.querySelector('.nav-link'); if (firstLink) firstLink.focus(); })` after calling `trigger.click()`. Verify that `openPanel()` is called (via the trigger's click handler) and that the `transitioning` guard prevents double-invocations. Reference: FR-007.

**Checkpoint**: Enter opens nav from unfocused state. Focus lands on first link. Native Enter behavior preserved on all interactive elements (links, buttons, dots).

---

## Phase 5: User Story 3 — Disable Spacebar When Nav Is Active (Priority: P1)

**Goal**: Spacebar cube interaction is completely disabled whenever the nav panel is open. Force-release any active hold on nav open.

**Independent Test**: Open nav, press Space, verify nothing happens to cube. Hold Space, then open nav, verify hold is released.

### Implementation for User Story 3

- [x] T014 [US3] Verify the `navState === 'closed'` guard in T008 (keyboard.js Space handler) correctly blocks spacebar dispatch when nav is open. This guard was already implemented in US1 — this task is verification that the guard works for both `'normal'` and `'maximized'` states. No new code expected; this is a targeted validation.
- [x] T015 [US3] Verify the force-release logic in T007 (keyboard.js nav-state-change listener) correctly dispatches `space-hold-end` when nav opens while Space is held. Test the sequence: hold Space → press Enter (or click trigger) → verify cube releases hold and resumes auto-rotation. No new code expected; this is a targeted validation of the T007 implementation.

**Checkpoint**: Spacebar is fully isolated from nav panel states. No interaction leakage between cube and nav.

---

## Phase 6: User Story 4 — Arrow Key Navigation in Nav Panel (Priority: P2)

**Goal**: ArrowDown/ArrowUp/Home/End navigate between nav links with roving tabindex, flat traversal, and wrap-around.

**Independent Test**: Open nav, press ArrowDown repeatedly to cycle through all 16 links. Verify wrap from last to first. Verify Home/End jump to boundaries.

### Implementation for User Story 4

- [x] T016 [US4] In `src/keyboard.js`, implement arrow key dispatching inside the document keydown listener. When `navState !== 'closed'`: handle `ArrowDown` → dispatch `keyboard-action` `{ action: 'nav-focus', direction: 'down' }`, `ArrowUp` → `{ action: 'nav-focus', direction: 'up' }`, `Home` → `{ action: 'nav-focus', direction: 'first' }`, `End` → `{ action: 'nav-focus', direction: 'last' }`. Call `e.preventDefault()` for all four keys. Reference: FR-011 through FR-015, FR-019.
- [x] T017 [US4] In `src/nav.js`, in the `keyboard-action` handler for `nav-focus` (from T006), implement the direction logic. For `'down'`: `activeNavIndex = (activeNavIndex + 1) % navLinks.length`. For `'up'`: `activeNavIndex = (activeNavIndex - 1 + navLinks.length) % navLinks.length`. For `'first'`: `activeNavIndex = 0`. For `'last'`: `activeNavIndex = navLinks.length - 1`. Then call `setActiveLink(activeNavIndex)`. Guard: if `navLinks.length === 0`, return early (empty panel defense). Reference: FR-015, FR-016, FR-017.
- [x] T018 [US4] In `src/nav.js`, handle the edge case where focus is on a traffic light dot and ArrowDown is pressed — transition focus to the first nav link. In the `nav-focus` handler, if `activeNavIndex === -1` (no link has been focused yet), set `activeNavIndex = 0` for `'down'` direction and `navLinks.length - 1` for `'up'` direction before calling `setActiveLink()`. Reference: spec acceptance scenario 4.9.
- [x] T019 [US4] In `src/nav.js`, in the `closePanel()` function, call `resetNavLinks()` to remove all `tabindex` attributes from nav links and reset `activeNavIndex = -1`. This ensures clean state when the panel reopens. Reference: FR-018.

**Checkpoint**: Full arrow key navigation works. Flat traversal crosses sections. Wrap-around at boundaries. Home/End jump. Focus visible via existing :focus-visible CSS. ScrollIntoView keeps focused item in viewport.

---

## Phase 7: User Story 5 — Smoother Background Animation on Ultra-Wide (Priority: P2)

**Goal**: Replace the 250ms (~4 FPS) maximized throttle with 66ms (~15 FPS) for smooth background cube animation.

**Independent Test**: Maximize nav panel on a wide monitor, observe background cube animation is smooth, not jerky.

### Implementation for User Story 5

- [x] T020 [US5] In `src/main.js`, change the throttle interval in the `nav-state-change` handler (line ~333) from `250` to `66`. The line currently reads `throttleInterval = e.detail.state === "maximized" ? 250 : 0;` — change `250` to `66`. This single-value change fixes FR-020 and FR-021 (FR-021 already works since `0` is the non-maximized value). Reference: research.md R-004.

**Checkpoint**: Background animation at ~15 FPS when maximized. Smooth ambient rotation behind 94% opacity overlay. Full 60 FPS restored on restore/close.

---

## Phase 8: User Story 6 — Keyboard Controls Legend (Priority: P3)

**Goal**: Auto-showing/hiding keyboard shortcut legend on desktop (>=768px) that updates content based on application state.

**Independent Test**: Load page on desktop, wait 3s without mouse, verify legend appears. Move mouse, verify it hides. Press a key, verify it reappears.

### Implementation for User Story 6

- [x] T021 [P] [US6] In `src/styles.css`, add `.keyboard-legend` styles: `position: fixed; bottom: 24px; left: 24px; z-index: 150; display: flex; flex-direction: column; gap: 5px; font-family: var(--font-mono); pointer-events: none; transition: opacity 0.8s var(--smooth-ease); opacity: 0;`. Add `.legend-item` styles: `display: flex; align-items: center; gap: 8px; font-size: 10px; color: rgba(0, 255, 0, 0.25);`. Add `.legend-item kbd` styles: `display: inline-flex; align-items: center; justify-content: center; min-width: 32px; height: 20px; padding: 0 5px; border: 1px solid rgba(0, 255, 0, 0.12); border-radius: 3px; font-family: inherit; font-size: 9px; color: rgba(0, 255, 0, 0.35); background: rgba(0, 255, 0, 0.03);`. Add `@media (max-width: 767px) { .keyboard-legend { display: none; } }`. Add `@media (prefers-reduced-motion: reduce) { .keyboard-legend { transition-duration: 0.01ms !important; } }`. Reference: FR-022, FR-026, FR-028, Constitution II.
- [x] T022 [US6] In `src/keyboard.js`, implement the legend manager. Create legend DOM element programmatically (no index.html changes needed): `<div class="keyboard-legend" role="note" aria-label="Keyboard shortcuts">` with `.legend-item` children containing `<kbd>` and `<span>` elements. Append to `document.body`. Gate creation on `matchMedia('(min-width: 768px)').matches`. Set up state: `legendVisible`, `legendFadeTimer`, `legendShowTimer`. Reference: FR-022, data-model.md LegendContent entity.
- [x] T023 [US6] In `src/keyboard.js`, implement legend show/hide logic. On init: start a 3-second timer (`legendShowTimer`); if no mousemove/touchstart fires before timer completes, fade legend in (set `opacity: 1`). Add `mousemove` and `touchstart` listeners that: (a) clear `legendShowTimer` if pending, (b) hide legend immediately if visible (set `opacity: 0`), (c) clear `legendFadeTimer`. Add keyboard event integration: on any keydown, show legend and set `legendFadeTimer` to hide after 5 seconds. When legend first shows, set an 8-second auto-fade timer. Reference: FR-023, FR-024.
- [x] T024 [US6] In `src/keyboard.js`, implement legend content updates based on `navState`. When `navState === 'closed'`: legend shows `[Space] Hold cube [Enter] Menu`. When `navState !== 'closed'`: legend shows `[↑↓] Navigate [Enter] Select [Esc] Close`. Update legend innerHTML in the `nav-state-change` handler. Reference: FR-025, data-model.md LegendContent.

**Checkpoint**: Legend auto-appears on desktop after inactivity, hides on mouse movement, reappears on keyboard activity, auto-fades after timeout, updates content per state. Never shows on mobile. Respects reduced-motion.

---

## Phase 9: User Story 7 — Extensible Navigation Link Architecture (Priority: P3)

**Goal**: Arrow key navigation dynamically discovers links from the DOM — zero JS changes needed when HTML links change.

**Independent Test**: Temporarily add a test `<a class="nav-link" href="#">Test</a>` to a section in index.html, open nav, verify arrow keys include it.

### Implementation for User Story 7

- [x] T025 [US7] Verify that the `navLinks` array in `src/nav.js` (from T006) is regenerated via `panel.querySelectorAll('.nav-link')` inside `openPanel()` every time the panel opens — NOT cached at module initialization. This ensures new links added to the HTML are automatically included. If the current implementation caches at init, move the query into `openPanel()`. Reference: FR-027.
- [x] T026 [US7] Verify that `setActiveLink()` in `src/nav.js` handles edge cases: (a) `navLinks.length === 0` returns early with no error, (b) index out of bounds is clamped, (c) removed links don't leave stale tabindex attributes (since links are re-queried on each open). Reference: spec acceptance scenarios 7.1-7.4.

**Checkpoint**: DOM-driven extensibility confirmed. Adding/removing HTML links works without JS changes.

---

## Phase 10: Polish & Cross-Cutting Concerns

**Purpose**: Final quality, edge case hardening, and build verification.

- [x] T027 [P] In `src/keyboard.js`, ensure all event listeners use AbortController for cleanup. Create a module-level `AbortController` and pass `{ signal }` to every `addEventListener` call. Add cleanup on `pagehide` event (matching main.js pattern). Verify legend timers are cleared in cleanup. Reference: Constitution V.
- [x] T028 [P] In `src/keyboard.js`, ensure modifier key guards are consistent: Space handler ignores Ctrl+Space, Shift+Space, Alt+Space, Meta+Space. Enter handler ignores modifier combinations. Arrow handlers do NOT check modifiers (Ctrl+Arrow could be used for section jumping in future). Reference: spec edge case "Key combinations".
- [x] T029 Run `npm run build` and verify: (a) keyboard.js is bundled into the `index-[hash].js` app chunk (no new chunks), (b) obfuscator assertion passes (exactly 1 index JS file), (c) obfuscated code preserves keyboard functionality by testing via `npm run preview`. Reference: Constitution I, VI.
- [x] T030 Run `npm run preview` and perform the full quickstart.md manual testing checklist: Spacebar hold, Enter opens nav, arrow navigation, Space disabled when nav open, ultra-wide jitter fix, legend show/hide, and accessibility validation in browser devtools (verify ARIA attributes, focus order, live region announcements). Reference: quickstart.md.
- [x] T031 Verify bundle size: check that the app chunk size increase is under 2KB gzipped compared to the baseline build on the `main` branch. Run `gzip -c dist/assets/index-*.js | wc -c` before and after. Reference: SC-010, Constitution VI.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately
- **Foundational (Phase 2)**: Depends on Phase 1 completion — BLOCKS all user stories
- **US1 Spacebar (Phase 3)**: Depends on Phase 2
- **US2 Enter Nav (Phase 4)**: Depends on Phase 2 (independent of US1)
- **US3 Disable Space (Phase 5)**: Depends on US1 (Phase 3) and US2 (Phase 4) — validates their interaction
- **US4 Arrow Keys (Phase 6)**: Depends on Phase 2 (independent of US1/US2)
- **US5 Ultra-Wide Fix (Phase 7)**: No dependency on other user stories — can run after Phase 1
- **US6 Legend (Phase 8)**: Depends on Phase 2 (uses navState from keyboard.js)
- **US7 Extensibility (Phase 9)**: Depends on US4 (Phase 6) — validates arrow key DOM discovery
- **Polish (Phase 10)**: Depends on all user stories being complete

### User Story Dependencies

```
Phase 1 (Setup)
    │
    ▼
Phase 2 (Foundational)
    │
    ├──► Phase 3: US1 Spacebar ──┐
    ├──► Phase 4: US2 Enter Nav ──┼──► Phase 5: US3 Disable Space
    ├──► Phase 6: US4 Arrow Keys ──────► Phase 9: US7 Extensibility
    ├──► Phase 7: US5 Ultra-Wide Fix (independent)
    └──► Phase 8: US6 Legend (independent)
                                        │
                                        ▼
                                  Phase 10: Polish
```

### Parallel Opportunities

Within Phase 1:
- T002, T003, T004 can all run in parallel (different files)

Within Phase 2:
- T005, T006, T007 are sequential (each builds on keyboard.js wiring)

User stories after Phase 2:
- US1 (Phase 3) and US2 (Phase 4) can run in parallel
- US4 (Phase 6) can run in parallel with US1/US2
- US5 (Phase 7) can run in parallel with everything after Phase 1
- US6 (Phase 8) can run in parallel with US1/US2/US4

---

## Parallel Example: After Phase 2 Completes

```
Agent A: Phase 3 (US1 Spacebar) → Phase 5 (US3 verification)
Agent B: Phase 4 (US2 Enter Nav) → Phase 5 (US3 verification)
Agent C: Phase 6 (US4 Arrow Keys) → Phase 9 (US7 Extensibility)
Agent D: Phase 7 (US5 Ultra-Wide) + Phase 8 (US6 Legend)
```

---

## Implementation Strategy

### MVP First (User Stories 1 + 2 + 3 Only)

1. Complete Phase 1: Setup (T001-T004)
2. Complete Phase 2: Foundational (T005-T007)
3. Complete Phase 3: US1 Spacebar Hold (T008-T011)
4. Complete Phase 4: US2 Enter Opens Nav (T012-T013)
5. Complete Phase 5: US3 Disable Space When Nav Active (T014-T015)
6. **STOP and VALIDATE**: Core keyboard interaction works end-to-end
7. Deploy/demo if ready — this delivers WCAG 2.1.1 keyboard compliance

### Incremental Delivery

1. Setup + Foundational → Infrastructure ready
2. Add US1 + US2 + US3 → Core keyboard interaction (MVP!)
3. Add US4 → Arrow key navigation enrichment
4. Add US5 → Ultra-wide visual polish (one-line change)
5. Add US6 → Legend discoverability
6. Add US7 → Extensibility verification
7. Polish → Build verification, edge cases, cleanup

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- No automated tests — manual browser testing per quickstart.md
- NVDA + VoiceOver validation required before merge (FR-006)
- Commit after each phase completion using conventional commits: `feat(keyboard): <phase description>`
- Total estimated new code: ~130 lines keyboard.js + ~50 lines nav.js additions + ~30 lines styles.css + ~5 lines main.js + ~3 lines index.html = ~218 lines
