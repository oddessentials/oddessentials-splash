# Implementation Plan: Deterministic Obfuscator Seed

**Branch**: `002-obfuscator-determinism` | **Date**: 2026-03-02 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/002-obfuscator-determinism/spec.md`

## Summary

Add a fixed, non-zero `seed` parameter to the `javascript-obfuscator` options in `obfuscate.mjs` to make build output deterministic. Add a CI verification gate that builds twice and diffs output before releasing. Add `.nvmrc` to standardize the Node.js version across environments. This resolves the Constitution Section I violation (Deterministic Pipeline Integrity) identified in GitHub Issue #14.

## Technical Context

**Language/Version**: JavaScript ES Modules, Node.js 20
**Primary Dependencies**: javascript-obfuscator 4.1.1 (existing, pinned in lockfile), Vite 7, Terser 5
**Storage**: N/A
**Testing**: CI determinism gate (build twice, diff); manual local verification
**Target Platform**: Build pipeline (Node.js scripts, GitHub Actions CI, Cloudflare Pages deploy)
**Project Type**: Static web app — build tooling fix
**Performance Goals**: Zero runtime performance impact; CI gate SHOULD add <30s
**Constraints**: Zero new dependencies; zero user-facing behavioral change; app chunk <=25 KB
**Scale/Scope**: 3 files changed (+1 new), ~12 lines added total

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Ref | Pre-Design | Post-Design | Notes |
|-----------|-----|------------|-------------|-------|
| Byte-for-byte identical builds | I.1 | FIXING | PASS | `seed: 0x0DD` makes obfuscation deterministic |
| Fixed seed parameter | I.2 | FIXING | PASS | `0x0DD` (221) is a valid non-zero project constant |
| Build stage verifiability | I.3 | PASS | PASS | SVGO, Vite/Terser already deterministic; obfuscation now fixed |
| npm ci for deps | I.4 | PASS | PASS | Already uses `npm ci` in CI |
| Determinism verification gate | I.5 | ADDING | PASS | CI step builds twice, diffs output, blocks release on mismatch |
| Sequential build stages | I.6 | PASS | PASS | `vite build && node obfuscate.mjs` unchanged |
| Obfuscation targets app chunk only | I.7 | PASS | PASS | `file.startsWith("index")` filter unchanged |
| Bundle budgets (app <=25KB) | VI | PASS | PASS | Seed does not affect output size (empirically verified) |
| Code organization (<800 lines) | VIII.1 | PASS | PASS | obfuscate.mjs is 37 lines; adding 1 |
| CI/CD — conventional commits, PRs | IX | PASS | PASS | Enters main via PR; commit: `fix: add deterministic seed` |
| Security — obfuscation model | XII | PASS | PASS | Public seed acceptable per anti-casual-copying threat model |

**GATE RESULT: PASS** — No violations. No complexity tracking entries needed.

## Project Structure

### Documentation (this feature)

```text
specs/002-obfuscator-determinism/
├── spec.md              # Feature specification (complete)
├── plan.md              # This file
├── research.md          # Phase 0 output (seed behavior, determinism verification)
├── checklists/
│   └── requirements.md  # Spec quality checklist (complete, 16/16 PASS)
└── tasks.md             # Phase 2 output (/speckit.tasks command)
```

### Source Code (repository root)

```text
obfuscate.mjs              # +1 line: seed parameter
.github/workflows/
  └── release.yml          # +10 lines: determinism verification step
.nvmrc                     # New file: Node.js version pin
```

**Structure Decision**: No new directories or modules. This is a surgical fix to existing files. The build pipeline structure (`vite build && node obfuscate.mjs`) remains unchanged. The CI workflow gains one step inserted between "Build project" and "Run semantic-release".

## Complexity Tracking

> No Constitution Check violations. Table intentionally empty.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| (none)    | —          | —                                   |
