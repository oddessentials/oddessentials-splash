# Feature Specification: Deterministic Obfuscator Seed

**Feature Branch**: `002-obfuscator-determinism`
**Created**: 2026-03-02
**Status**: Draft
**Input**: GitHub Issue #14: "fix: add deterministic seed to javascript-obfuscator config"
**Constitution Refs**: I, VI, VIII, IX, XII

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Deterministic Build Output (Priority: P1)

A developer pushes a code change to `main`. The CI pipeline builds the project. Later, a second developer builds the same commit locally to verify the release. Both builds produce byte-for-byte identical output in `dist/`, confirming that the deployed artifact is a faithful representation of the source. A security auditor can hash both artifacts and verify they match, establishing build provenance without needing to trust the CI environment.

**Why this priority**: This is the core requirement. Without deterministic builds, the project violates Constitution Section I (Deterministic Pipeline Integrity). Every other improvement (caching, auditing, CI verification) depends on this foundation.

**Independent Test**: Run `npm run build` twice in succession from the same commit with no source changes and verify that the contents of `dist/` are byte-for-byte identical.

**Acceptance Scenarios**:

1. **Given** identical source code and dependencies, **When** `npm run build` is executed twice, **Then** all files in `dist/` are byte-for-byte identical between both builds
2. **Given** a fixed seed value is configured in the obfuscator, **When** the build runs on any machine with the same Node.js major version and locked dependencies, **Then** the obfuscated `index-*.js` file has identical content
3. **Given** the seed value is non-zero, **When** the obfuscator processes the app chunk, **Then** control-flow flattening, dead-code injection, string-array encoding, and identifier renaming all produce deterministic output
4. **Given** a developer accidentally sets `seed: 0`, **When** the CI determinism gate runs, **Then** the gate fails because `seed: 0` means "no seed" (random mode), and the two builds produce different output

---

### User Story 2 — CI Determinism Verification Gate (Priority: P2)

A maintainer merges a PR that upgrades `javascript-obfuscator` to a new minor version. The CI pipeline automatically builds the project twice from the same commit and compares the outputs. If the new library version broke seed-based determinism, the gate fails and blocks the release, preventing non-deterministic artifacts from reaching production.

**Why this priority**: The verification gate is a safety net that catches regressions — not just in the obfuscator seed, but in any build stage. It automates what would otherwise be a manual, error-prone check.

**Independent Test**: Temporarily modify the build to introduce non-determinism (e.g., inject `Date.now()` into the output), then verify the CI gate catches it and fails the build.

**Acceptance Scenarios**:

1. **Given** the CI pipeline runs on a push to `main`, **When** the build step completes, **Then** a second build is executed from the same source and the outputs of both builds are compared byte-for-byte
2. **Given** both builds produce identical output, **When** the comparison completes, **Then** the pipeline proceeds to the semantic-release step
3. **Given** the two builds produce different output, **When** the comparison completes, **Then** the pipeline fails with a clear error message identifying which files differ, and no release is published
4. **Given** the determinism gate runs, **Then** it produces a clear pass/fail result with explicit output identifying any differing files

---

### User Story 3 — Returning User Cache Efficiency (Priority: P3)

A returning visitor loads the splash page. Because the build is now deterministic, the obfuscated app chunk has stable content across deploys of the same source version. After a Cloudflare cache purge or edge eviction, the re-fetched file is byte-identical to what was previously cached, enabling content-based integrity verification and consistent browser caching behavior.

**Why this priority**: This is a secondary benefit that flows automatically from P1. No additional implementation work is needed beyond achieving deterministic builds. The improvement is real but indirect.

**Independent Test**: Deploy the same source version twice (e.g., via manual Cloudflare Pages deploy), then verify the `index-*.js` file served from both deployments has identical content.

**Acceptance Scenarios**:

1. **Given** the same source version is deployed twice to Cloudflare Pages, **When** the app chunk is fetched from each deployment, **Then** the file content is byte-for-byte identical
2. **Given** a returning visitor has the app chunk cached in their browser, **When** the same version is re-deployed after a cache purge, **Then** the re-fetched file matches what was previously cached (same bytes, same behavior)

---

### Edge Cases

- What happens if `seed: 0` is used? The javascript-obfuscator library treats `seed: 0` as "no seed" (random mode), silently producing non-deterministic output. The CI determinism gate catches this by failing on the diff.
- What happens if the seed value is `0xODD`? This is a JavaScript syntax error because `O` is not a valid hexadecimal digit. The build fails immediately at the `node obfuscate.mjs` step.
- What happens if `javascript-obfuscator` is updated and the new version changes the PRNG algorithm? The same seed would produce different output compared to the previous version. This is expected and correct — the lockfile (`npm ci`) ensures version consistency within a release, and the CI determinism gate would catch any regression within a single build.
- What happens if two developers build the same commit on different Node.js major versions? Output may differ due to differences in Terser/Vite internals. The project should standardize on the CI Node.js version (20.x) via an `.nvmrc` file.
- What happens if `fs.readdirSync` returns files in a different order on a different OS? The obfuscator only processes files matching `index*.js`, which in practice is a single file. Even if multiple files matched, the obfuscation of each file is independent, so ordering does not affect individual file determinism.
- What happens if leftover files from the first build pollute the second build's output during the CI determinism gate? The gate MUST fully remove `dist/` between builds (or write to separate directories) to ensure each build starts from a clean state. Without isolation, stale files could cause false passes.
- What happens if sourcemaps or build metadata contain absolute paths or timestamps? These are inherently environment-dependent and must be excluded from the determinism comparison. The gate compares only determinism-relevant artifacts (JS, HTML, CSS), not build tooling side-effects.

## Requirements *(mandatory)*

### Functional Requirements

**Obfuscator Seed:**

- **FR-001**: The `obfuscate.mjs` build script MUST pass a fixed, non-zero `seed` value to the `javascript-obfuscator` options object
- **FR-002**: The seed value MUST be a valid JavaScript numeric literal or string. The value `0xODD` MUST NOT be used (invalid hex). The value `0` MUST NOT be used (means "no seed" / random mode)
- **FR-003**: The seed MUST be a project constant, not derived from external state (git SHA, timestamps, environment variables). Same source + same dependencies MUST always produce the same output regardless of branch, commit, or machine

**CI Determinism Gate:**

- **FR-004**: The CI pipeline MUST execute the build twice from the same source and compare the outputs before proceeding to the release step. Each build MUST write to an isolated output directory (or `dist/` MUST be fully removed between builds) to prevent leftover files from causing false positives or negatives
- **FR-005**: If the two builds produce different output in any compared file, the CI pipeline MUST fail with a clear error message identifying the differing files and MUST NOT publish a release
- **FR-006**: The comparison MUST use file content only, not filesystem metadata (timestamps, permissions). The comparison MUST be limited to an explicit allowlist of determinism-relevant artifacts: `dist/index.html` and `dist/assets/*.js`. The comparison MUST explicitly ignore `*.map`, `*.LICENSE.txt`, and `manifest*.json` if present. No open-ended globs or implicit "everything in dist/" — only the enumerated files are compared

**Build Pipeline Hardening:**

- **FR-007**: The project MUST include an `.nvmrc` file specifying the Node.js major version matching the CI environment to reduce cross-environment non-determinism
- **FR-008**: All existing obfuscator options (controlFlowFlattening, deadCodeInjection, stringArray, renameGlobals, selfDefending, domainLock, etc.) MUST remain unchanged. Only the `seed` parameter is added
- **FR-009**: The `javascript-obfuscator` dependency MUST be pinned to an exact version in `package-lock.json` (enforced via `npm ci`). The CI determinism gate (FR-004) is the source of truth for build reproducibility — option invariance alone does not guarantee determinism across library versions or environments

### Key Entities

- **Seed Value**: A fixed non-zero constant passed to the javascript-obfuscator PRNG. Controls the deterministic sequence used for all randomized transforms (control-flow flattening, dead-code injection, string-array ordering, identifier renaming). Must be a valid JavaScript literal.
- **Determinism Gate**: A CI verification step that builds the project twice and asserts byte-for-byte identical output. Acts as a regression detector for any non-determinism in the build pipeline.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Two consecutive builds from the same source and dependencies produce byte-for-byte identical content in all files under `dist/`
- **SC-002**: The CI determinism gate detects intentionally introduced non-determinism (e.g., removing the seed) and fails the build within one pipeline run
- **SC-003**: The determinism gate SHOULD complete within 30 seconds of additional CI time under normal conditions, but correctness and clear failure output take priority over speed
- **SC-004**: The change adds zero new runtime dependencies and zero new build dependencies
- **SC-005**: The obfuscated app chunk size remains within the existing budget (25 KB cap, 100% obfuscation overhead limit per Constitution Section VI)
- **SC-006**: All existing obfuscation features (domain lock, self-defending, console disabling) continue to function correctly after adding the seed
- **SC-007**: The change introduces zero user-facing behavioral differences — all animations, interactions, textures, and accessibility features remain identical

## Expert Review Panel

This specification was informed by a 5-specialist review panel:

| Role | Key Finding | Mandatory Action |
|------|------------|-----------------|
| **WebGL Expert** | Rendering pipeline fully isolated in vendor chunk; seed has zero effect on shaders, textures, particles, or animation loop | None — zero WebGL risk |
| **Performance Expert** | Filename hash is pre-obfuscation (caching not broken as expected); real issue is content inconsistency after cache purge; seed does not affect output size | Pin Node.js version; sort readdirSync defensively |
| **Architect** | `seed: 0` is special (means random); one-line code change + CI gate; full Constitution Section I compliance achievable | Use non-zero seed constant; add CI gate before semantic-release |
| **UX Lead** | Pure build-pipeline change with zero runtime impact; POSITIVE for returning user cache efficiency (0.5-2s faster return visits) | None — all UX areas neutral or positive |
| **Devil's Advocate** | `0xODD` is a syntax error (O is not hex); `seed: 0` means random; git-SHA seed contradicts determinism goal; security impact is negligible per Constitution Section XII threat model | MUST use valid non-zero constant; MUST NOT use git-SHA or `seed: 0`; add .nvmrc |

## Risk Assessment

| # | Risk | Severity | Mitigation |
|---|------|----------|------------|
| 1 | `seed: 0` silently produces non-deterministic output | HIGH | FR-002 prohibits zero; CI gate (FR-004) catches regression |
| 2 | `0xODD` is invalid hex syntax causing build failure | HIGH | FR-002 explicitly prohibits this value; spec documents valid alternatives |
| 3 | Node.js version drift between dev and CI environments | MEDIUM | FR-007 mandates .nvmrc; CI already pins Node 20 |
| 4 | javascript-obfuscator update changes PRNG behavior | LOW | Lockfile pins version; CI gate catches any regression |
| 5 | Fixed seed weakens obfuscation security model | LOW | Constitution Section XII: threat model is anti-casual-copying; seed is not a secret |
| 6 | CI determinism gate adds build time | LOW | Estimated 15-30 seconds; acceptable tradeoff for build integrity |
| 7 | fs.readdirSync ordering differs across OS | NEGLIGIBLE | Only one file matches pattern; independent per-file processing |
| 8 | selfDefending or domainLock interacts with seed | NONE | Empirically verified: both produce deterministic output with fixed seed |
| 9 | CI gate false positives from leftover files or non-deterministic metadata | MEDIUM | FR-004 requires clean isolation between builds; FR-006 scopes comparison to determinism-relevant artifacts |
| 10 | Obfuscator option changes introduce non-determinism independent of seed | LOW | FR-009 pins version via lockfile; CI gate is source of truth for reproducibility |

## Assumptions

- The project constitution v1.0.0 is the governing document (Section I: Deterministic Pipeline Integrity)
- `javascript-obfuscator` v4.1.x `seed` option uses Chance.js Mersenne Twister internally, which is platform-independent and produces identical sequences for the same seed
- The `seed` option is a stable, documented feature of javascript-obfuscator that will not be removed in minor/patch updates
- `npm ci` with the existing `package-lock.json` provides fully deterministic dependency resolution
- Vite/Terser output is already deterministic given identical input, config, and Node.js version
- SVGO determinism is out of scope — it runs separately via `npm run build:svgo` and is not part of the `npm run build` pipeline
- The obfuscation security model (Constitution Section XII) explicitly tolerates a public seed since the threat is casual copying, not determined attackers
- The CI determinism gate is blocking (not advisory) because Constitution Section I is a MUST-level requirement

## Files Changed

| File | Changes | Estimated Lines |
|------|---------|----------------|
| obfuscate.mjs | Add `seed` property to obfuscator options object | +1 |
| .github/workflows/release.yml | Add determinism verification step (build twice, diff) | +10 |
| .nvmrc | New file specifying Node.js major version | +1 (new file) |
