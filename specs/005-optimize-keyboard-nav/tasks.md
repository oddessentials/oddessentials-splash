# Tasks: Optimize Keyboard Navigation

**Input**: Design documents from `/specs/005-optimize-keyboard-nav/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/keyboard-events-v2.md, quickstart.md

**Tests**: No test tasks included — the tests/ directory is empty (systemic risk, out of scope per spec).

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

---

## Phase 1: Setup

**Purpose**: No setup required — this feature modifies 2 existing source files and 1 existing contract document. No new dependencies, no new files, no project initialization needed.

*Phase skipped.*

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: No blocking prerequisites — all changes are self-contained modifications to existing modules. Both user stories (US1, US2) are independent and can begin immediately.

*Phase skipped.*

**Checkpoint**: User story implementation can begin immediately.

---

## Phase 3: User Story 1 — Spacebar Holds Cube Regardless of Trigger Button Focus (Priority: P1) 🎯 MVP

**Goal**: When the nav panel is closed, pressing Space activates cube-hold regardless of which element has focus — not just when `document.body` has focus. The inverted blocklist guard (`!panel.contains(activeElement)`) replaces the current allowlist guard (`activeElement === body`).

**Independent Test**: Press Tab to focus the nav trigger button. Press and hold Space — the cube must spring to center with green sweep shader. Release Space — cube resumes auto-rotation. Press Enter — nav menu opens normally. Repeat 20 times. Space must never open the nav menu.

### Implementation for User Story 1

- [ ] T001 [US1] Invert the Space focus guard in `src/keyboard.js` — on line 111, replace `document.activeElement === document.body` with `!panel.contains(document.activeElement)`. This single-line change implements FR-001 and FR-002. The `preventDefault()` call on line 113 now suppresses native button activation on the trigger (and any other focused element outside the panel). All existing guards are preserved: `navState === 'closed'` (FR-003), `!e.repeat`, modifier key checks (FR-004), and the `nav-state-change` force-release listener on lines 89-96 (FR-005). Reference: research.md R-001, R-006.

**Checkpoint**: At this point, spacebar cube-hold works when ANY element has focus (trigger, body, future skip-links) as long as the nav panel is closed. Enter still opens the menu via native button activation. User Story 1 is fully functional and independently testable.

---

## Phase 4: User Story 2 — Reliable First-Link Focus After Menu Opens via Keyboard (Priority: P1)

**Goal**: When the nav panel opens via keyboard interaction (Enter from body or Enter on focused trigger), focus reliably lands on the first navigation link after the opacity transition completes. Mouse/touch opens do not auto-focus. User navigation during the transition is preserved.

**Independent Test**: Press Enter to open the nav menu 20 times consecutively. Each time, after the transition completes, the first link (GitHub) must have focus with a green highlight. Press ArrowDown — focus must always move to the second link (NPM Packages). Then test with mouse click — no auto-focus should occur.

### Implementation for User Story 2

- [ ] T002 [US2] Add `:focus-visible` detection and `transitionend`-based auto-focus in `openPanel()` in `src/nav.js` — (a) Add two module-scope variables at the top of the `if (trigger && panel)` block: `let openTransitionHandler = null;` and `let openSafetyTimer = null;` for cleanup references. (b) Inside `openPanel()`, after `initNavLinks()` (line 83), add a `:focus-visible` check: `if (trigger.matches(':focus-visible'))`. When true, register a `transitionend` listener on `panel` that filters for `propertyName === 'opacity'` and checks `activeNavIndex === -1` before calling `setActiveLink(0)`. Store the handler reference in `openTransitionHandler`. Start a 400ms safety timeout that performs the same guarded `setActiveLink(0)` call, stored in `openSafetyTimer`. Each mechanism clears the other when it fires (listener clears timeout, timeout removes listener). Implements FR-006, FR-007, FR-008, FR-009, FR-012. Reference: research.md R-002, R-003, R-004.

- [ ] T003 [P] [US2] Add cleanup for `transitionend` listener and safety timeout in `closePanel()` in `src/nav.js` — Inside `closePanel()`, before `resetNavLinks()` (line 98), add cleanup: if `openTransitionHandler` is not null, call `panel.removeEventListener('transitionend', openTransitionHandler)` and set it to null. If `openSafetyTimer` is not null, call `clearTimeout(openSafetyTimer)` and set it to null. This prevents stale focus operations when the panel is closed during the open transition. Implements FR-010. Reference: data-model.md Auto-Focus Lifecycle entity, step 4.

- [ ] T004 [P] [US2] Replace `trigger.click()` + `requestAnimationFrame` with direct `openPanel()` call and `transitionend`-based auto-focus in the `keyboard-action` `nav-toggle` handler in `src/nav.js` — Inside the `if (action === 'nav-toggle')` block, replace the `trigger.click()` call and its `requestAnimationFrame(() => { if (navLinks.length > 0) setActiveLink(0); })` wrapper with: call `openPanel()` directly (eliminates the click→handler→openPanel indirection chain). After `openPanel()`, if `panelState !== 'closed'` (confirming it opened), set up a `transitionend` listener on `panel` for `opacity` with `activeNavIndex === -1` guard → `setActiveLink(0)`, plus a 400ms safety timeout (same pattern as T002). Store references in `openTransitionHandler` / `openSafetyTimer` so `closePanel()` cleanup (T003) covers this path too. Implements FR-011. Reference: research.md R-005, contracts/keyboard-events-v2.md nav-toggle consumer behavior.

**Checkpoint**: At this point, keyboard-initiated menu opens deterministically focus the first link. Mouse/touch opens do not auto-focus. Arrow navigation during the transition is not overridden. User Stories 1 AND 2 are both independently functional.

---

## Phase 5: User Story 3 — Keyboard Legend Accurately Reflects Available Actions (Priority: P2)

**Goal**: Confirm that the keyboard legend content is accurate in all states after the US1 spacebar fix. No code changes are expected — the legend already displays `[Space] Hold cube [Enter] Menu` when nav is closed, which is now truthful because Space works regardless of focus position.

**Independent Test**: Load the page on desktop (768px+). Verify the legend shows `[Space] Hold cube [Enter] Menu`. Tab to the trigger — legend content must not change. Open nav — legend updates to `[↑↓] Navigate [Enter] Select [Esc] Close`.

### Implementation for User Story 3

- [ ] T005 [US3] Verify keyboard legend accuracy — no code changes required in `src/keyboard.js`. Review the legend definitions on lines 23-31 (`LEGEND_CUBE` and `LEGEND_NAV`), the `updateLegendContent()` function on lines 54-57, and the `nav-state-change` listener on line 98 that triggers content updates. Confirm: (a) `LEGEND_CUBE` shows `[Space] Hold cube [Enter] Menu` — accurate after US1 fix, (b) `LEGEND_NAV` shows `[↑↓] Navigate [Enter] Select [Esc] Close` — accurate unchanged, (c) legend does NOT change based on focus position (no focus-dependent content updates exist). Mark this task complete after manual verification that FR-014 is satisfied. Reference: spec.md acceptance scenarios US3-1, US3-2, US3-3.

**Checkpoint**: Legend accuracy confirmed as a consequence of US1. No regression possible since no code was changed.

---

## Phase 6: User Story 4 — Event Contract Accuracy for Keyboard Dispatching (Priority: P3)

**Goal**: Update the authoritative keyboard events contract document to reflect the inverted guard pattern and the direct `openPanel()` consumer behavior.

**Independent Test**: Read the contract document and compare the `space-hold-start` dispatcher condition to the actual guard in keyboard.js. All conditions must match.

### Implementation for User Story 4

- [ ] T006 [US4] Update the `space-hold-start` dispatcher condition in `specs/004-keyboard-nav/contracts/keyboard-events.md` — In the Actions table (line 26), change the Dispatcher Condition for `space-hold-start` from `activeElement === document.body` to `!panel.contains(document.activeElement)`. Update the `nav-toggle` row (line 28) Consumer Behavior from `Call trigger.click(), then focus first .nav-link after transition` to `Call openPanel() directly; set up transitionend listener + 400ms safety timeout to call setActiveLink(0) if activeNavIndex === -1`. These changes align the v1 contract with the v2 contract defined in `specs/005-optimize-keyboard-nav/contracts/keyboard-events-v2.md`. Implements spec.md US4 acceptance scenarios.

**Checkpoint**: Contract document now accurately describes the actual dispatcher conditions and consumer behaviors.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Verify preserved behaviors and complete pre-release gates.

- [ ] T007 Verify preserved behaviors across `src/keyboard.js` and `src/nav.js` — manually test: (a) Mouse click on trigger opens/closes panel normally (FR-013), (b) Touch tap on trigger opens/closes panel normally (FR-013), (c) Arrow key navigation within open nav cycles correctly with wrap (FR-015), (d) Escape closes panel and returns focus to trigger (FR-015), (e) Focus trap in maximized state wraps Tab between first and last focusable elements (FR-015), (f) `prefers-reduced-motion: reduce` respects instant transitions and scroll behavior (FR-016), (g) Spacebar from `document.body` (no Tab pressed) works identically to previous behavior — no regression.

- [ ] T008 Run `specs/005-optimize-keyboard-nav/quickstart.md` manual validation — execute all test scenarios documented in the quickstart: Issue 1 spacebar test (5 steps), Issue 2 first-link focus test (5 steps), and regression checks (7 items). Document pass/fail for each.

- [ ] T009 FR-017 pre-release gate — NVDA (Windows) and VoiceOver (macOS/iOS) assistive technology validation. Test in both focus mode and browse mode: (a) In focus mode: Space on focused trigger activates cube hold (not menu), Enter on focused trigger opens menu, arrow keys navigate links. (b) In browse mode: Space/Enter consumed by screen reader before reaching page — no conflict. (c) Document findings. **This is a manual gate that MUST pass before merge to main.**

- [ ] T010 Evaluate increasing the keyboard legend font size in `src/styles.css` — the legend is difficult to read at its current size. Review the `.keyboard-legend` styles (font-size, kbd sizing, spacing) and the Constitution Section X typography scale (XS: 9-10px, SM: 11-12px, MD: 13-14px). If the current size falls in the XS tier, evaluate bumping to SM or MD. This is a **risk-free, CSS-only change** — no JavaScript logic, no layout reflow affecting WebGL, no interaction behavior changes. Confirm the legend remains positioned correctly at all three responsive tiers (compact, standard, wide) after any size increase. If the change is straightforward, apply it; if it requires further design review (e.g., legend overlapping other UI elements at larger sizes), document findings and defer to a follow-up.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: Skipped — no setup needed
- **Foundational (Phase 2)**: Skipped — no blocking prerequisites
- **User Story 1 (Phase 3)**: Can start immediately — modifies `src/keyboard.js` only
- **User Story 2 (Phase 4)**: Can start immediately — modifies `src/nav.js` only
- **User Story 3 (Phase 5)**: Depends on US1 completion (legend accuracy is a consequence of the spacebar fix)
- **User Story 4 (Phase 6)**: Can start after US1 and US2 (contract must reflect final implementation)
- **Polish (Phase 7)**: Depends on US1, US2, US3, US4 completion

### User Story Dependencies

- **User Story 1 (P1)**: No dependencies — can start immediately. Modifies `src/keyboard.js` only.
- **User Story 2 (P1)**: No dependencies — can start immediately. Modifies `src/nav.js` only. Independent of US1 (different file, different code paths).
- **User Story 3 (P2)**: Depends on US1 — legend accuracy is verified as a consequence of the spacebar fix.
- **User Story 4 (P3)**: Depends on US1 and US2 — contract document must reflect final implementation of both changes.

### Within User Story 2

- **T002** must complete first (declares module-scope variables and establishes the `openPanel()` auto-focus pattern)
- **T003** and **T004** can run in parallel after T002 (T003 modifies `closePanel()`, T004 modifies the `nav-toggle` handler — different functions, no conflicts)

### Parallel Opportunities

- **Cross-story**: US1 (T001, keyboard.js) and US2 (T002-T004, nav.js) can run in parallel — they modify different files with no code dependencies between them.
- **Within US2**: T003 and T004 can run in parallel after T002 completes — they modify different functions in nav.js.
- **US4** (T006, contract document) is independent of source code changes and could theoretically run in parallel, but should be done last to reflect final implementation.

---

## Parallel Example: User Story 1 + User Story 2

```text
# These can run concurrently (different files):
Agent A: T001 [US1] — Invert Space guard in src/keyboard.js
Agent B: T002 [US2] — Add :focus-visible + transitionend in openPanel() in src/nav.js

# After T002 completes, these can run concurrently (different functions in nav.js):
Agent B1: T003 [US2] — Add cleanup in closePanel()
Agent B2: T004 [US2] — Replace trigger.click() in nav-toggle handler
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete T001: Invert Space guard in keyboard.js
2. **STOP and VALIDATE**: Tab → Space → cube holds (not menu opens). 20 consecutive attempts, 100% success.
3. This alone fixes the most impactful keyboard interaction bug.

### Incremental Delivery

1. T001 (US1) → Spacebar works everywhere → **MVP deployed**
2. T002-T004 (US2) → Deterministic first-link focus → **Enhanced keyboard flow**
3. T005 (US3) → Legend verified accurate → **Confidence checkpoint**
4. T006 (US4) → Contract updated → **Documentation current**
5. T007-T009 (Polish) → Regression + A11y validation → **Release-ready**

### Parallel Strategy

With two developers:

1. **Developer A**: US1 (T001, keyboard.js) → US3 (T005, verification) → US4 (T006, contract)
2. **Developer B**: US2 (T002 → T003 + T004, nav.js) → T007-T008 (regression testing)
3. **Together**: T009 (NVDA/VoiceOver gate — requires specific hardware/software)

---

## Notes

- [P] tasks = different files or functions, no dependencies
- [Story] label maps task to specific user story for traceability
- US1 and US2 are both P1 priority but independently testable
- US3 requires no code changes — it's a verification-only story
- T009 (FR-017) is a hard gate: merge to main is blocked until NVDA/VoiceOver validation passes
- No automated tests exist (systemic risk) — all validation is manual per quickstart.md
- T010 is a risk-free CSS-only evaluation — no JavaScript changes, no interaction behavior impact
- Total estimated code change: ~+25 / -8 net lines across 2 source files + 1 contract doc + potential CSS size tweak
