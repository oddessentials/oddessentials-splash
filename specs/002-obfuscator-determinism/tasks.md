# Tasks: Deterministic Obfuscator Seed

**Input**: Design documents from `/specs/002-obfuscator-determinism/`
**Prerequisites**: plan.md (complete), spec.md (complete, v2), research.md (complete)

**Tests**: No test tasks generated — the CI determinism gate IS the test. No unit/integration test framework exists in this project.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

---

## Phase 1: Setup

**Purpose**: No setup tasks needed. The project structure already exists and no new dependencies are required.

(No tasks — this feature modifies existing files only.)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: No foundational blocking tasks. Each user story modifies independent files and can proceed directly.

(No tasks — no shared infrastructure to build.)

**Checkpoint**: User story implementation can begin immediately.

---

## Phase 3: User Story 1 — Deterministic Build Output (Priority: P1) 🎯 MVP

**Goal**: Add a fixed, non-zero seed to `obfuscate.mjs` so that identical source always produces identical obfuscated output.

**Independent Test**: Run `npm run build` twice in succession, then `diff -r` the two `dist/` directories. All files must be byte-identical.

### Implementation for User Story 1

- [x] T001 [US1] Add `seed: 0x0DD,` as the first property in the obfuscator options object in `obfuscate.mjs` at line 17 (before `compact: true`). Include a code comment: `// Fixed seed for deterministic builds (Constitution §I). 0 = random; must be non-zero.`

**Checkpoint**: At this point, `npm run build && cp -r dist dist-first && rm -rf dist && npm run build && diff -r dist-first dist` should report no differences. User Story 1 is complete and independently verifiable.

---

## Phase 4: User Story 2 — CI Determinism Verification Gate (Priority: P2)

**Goal**: Add a CI step that builds twice and diffs output before releasing, catching any future determinism regressions.

**Independent Test**: Push a commit to a test branch with the gate enabled. Verify the gate passes. Then temporarily remove the seed, push again, and verify the gate fails with a clear error message.

### Implementation for User Story 2

- [x] T002 [US2] Add a "Verify build determinism" step in `.github/workflows/release.yml` between the "Build project" step (line 33) and the "Run semantic-release" step (line 36). The step must: (1) move `dist/` to `dist-first/`, (2) `rm -rf dist` to guarantee a clean slate, (3) run `npm run build` to produce a fresh `dist/`, (4) compare **only** these determinism-relevant files: `dist/index.html` and `dist/assets/*.js` — explicitly **ignore** `*.map`, `*.LICENSE.txt`, and `manifest*.json` if present, (5) on diff: exit non-zero with a clear error message listing each differing file, (6) on match: `rm -rf dist-first` and continue.
- [x] T003 [US2] Verify the release.yml step ordering is correct: Checkout → Setup Node → Install dependencies → Build project → **Verify build determinism** → Run semantic-release → Discord notification → Deploy to Cloudflare Pages. Ensure the `if` conditions on Discord and Deploy steps are unchanged.

**Checkpoint**: CI pipeline now guards against non-deterministic builds. User Story 2 is complete when a push to main passes the gate, and deliberately removing the seed causes the gate to fail.

---

## Phase 5: Build Pipeline Hardening — FR-007 (.nvmrc) + US3 Cache Benefit

**Note on US3**: US3 ("Returning User Cache Efficiency") is a non-work benefit that is automatically delivered by US1's deterministic builds. It requires no separate implementation — only an optional deploy-twice verification test (see spec.md acceptance scenarios). The implementation work in this phase is solely FR-007: standardize the Node.js version to eliminate a cross-environment non-determinism vector.

**Goal**: Pin the Node.js version via `.nvmrc` so developer and CI environments match, closing the last residual non-determinism risk.

**Independent Test**: Run `cat .nvmrc` and verify it shows `20`. Confirm CI (`release.yml` line 25) also uses Node 20.

### Implementation

- [x] T004 [P] Create `.nvmrc` at repository root containing `20` (single line, no trailing newline). This pins the Node.js major version to match the CI environment (`node-version: 20` in release.yml line 25).

**Checkpoint**: Developers using `nvm use` or `fnm use` will automatically switch to Node 20, matching CI.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Final validation and cleanup.

- [x] T005 Run the local determinism verification: `npm run build && cp -r dist dist-first && rm -rf dist && npm run build && diff -r dist-first/assets dist/assets && diff dist-first/index.html dist/index.html && rm -rf dist-first`. Confirm zero differences.
- [ ] T006 Verify obfuscated output still works: run `npm run preview` and confirm the splash page loads correctly with all animations, textures, and interactions functioning.
- [ ] T007 Run quickstart.md validation steps to confirm all documented verification procedures work.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: Skipped — no tasks.
- **Foundational (Phase 2)**: Skipped — no tasks.
- **User Story 1 (Phase 3)**: No dependencies — can start immediately. This is the MVP.
- **User Story 2 (Phase 4)**: Logically depends on US1 (the seed must exist for the gate to pass), but the CI YAML change is to a different file and can be written in parallel.
- **Pipeline Hardening (Phase 5)**: Independent of US1 and US2 — can run in parallel. US3 cache benefit is auto-delivered by US1.
- **Polish (Phase 6)**: Depends on US1 completion (needs deterministic builds to verify).

### User Story Dependencies

- **User Story 1 (P1)**: No dependencies — MVP. Start here.
- **User Story 2 (P2)**: The CI gate YAML can be written in parallel with US1 (different file), but will only pass CI when US1's seed is also present.
- **FR-007 / .nvmrc (Phase 5)**: Fully independent — `.nvmrc` has no dependency on the seed or CI gate. US3 cache benefit requires no implementation beyond US1.

### Parallel Opportunities

- **T001 + T002 + T004** can all be written in parallel (three different files: `obfuscate.mjs`, `release.yml`, `.nvmrc`).
- T003 depends on T002 (verification of the YAML written in T002).
- T005, T006, T007 are sequential validation tasks that depend on T001.

---

## Parallel Example: All User Stories

```bash
# These three tasks modify different files and can run simultaneously:
Task T001: "Add seed to obfuscate.mjs"           # obfuscate.mjs
Task T002: "Add determinism gate to release.yml"  # .github/workflows/release.yml
Task T004: "Create .nvmrc"                        # .nvmrc
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete T001: Add `seed: 0x0DD` to `obfuscate.mjs`
2. **STOP and VALIDATE**: Run `npm run build` twice, diff output
3. If identical: MVP is done. The constitutional violation is fixed.

### Incremental Delivery

1. T001 → Deterministic builds (MVP!)
2. T002 + T003 → CI gate catches regressions → Deploy with confidence
3. T004 → Cross-environment consistency → Full solution
4. T005-T007 → Final validation → Ready to merge

### All-at-Once (Recommended for this feature)

This feature is small enough (7 tasks, 3 files, ~12 lines) to implement in a single session:

1. Write T001, T002, T004 in parallel (3 files)
2. Verify T003 (check YAML ordering)
3. Run T005-T007 (local validation)
4. Single commit: `fix: add deterministic seed to javascript-obfuscator config`

---

## Notes

- Total tasks: **7**
- Tasks per user story: US1=1, US2=2, US3=1, Polish=3
- Parallel opportunities: T001 + T002 + T004 (all three core changes)
- This is an unusually small feature — the entire implementation is ~12 lines across 3 files
- The CI determinism gate is the primary regression safety net going forward
- `seed: 0` means random (no seed) — this is a critical constraint to document
- `0xODD` is invalid hex — use `0x0DD` (decimal 221)
- FR-009 (lockfile version pinning) is already satisfied: `package-lock.json` pins `javascript-obfuscator@4.1.1` with integrity hash, enforced by `npm ci` in CI
- Performance Expert recommendation to sort `fs.readdirSync` output in `obfuscate.mjs` is deferred — only one file matches `index*.js` in practice (spec Risk #7: NEGLIGIBLE)
