# Research: Deterministic Obfuscator Seed

**Feature**: 002-obfuscator-determinism
**Date**: 2026-03-02

## R-001: javascript-obfuscator Seed Behavior

**Decision**: Use `seed: 0x0DD` (decimal 221) as the fixed seed value.

**Rationale**: Empirically verified against the installed version (4.1.1):
- `seed: 0` means "no seed" — the library treats zero as a flag to use random state. Two runs with `seed: 0` produce different output. This is the default behavior and the root cause of the non-determinism.
- Any non-zero seed (integer or string) produces byte-identical output across runs.
- `0x0DD` is valid hexadecimal (decimal 221), keeps the "ODD" branding intent, and is self-documenting in code.
- The seed initializes a Chance.js Mersenne Twister PRNG internally. This is a pure JavaScript implementation — platform-independent and deterministic.

**Alternatives considered**:
- `seed: 0` — REJECTED: means "no seed" / random mode (confirmed empirically).
- `seed: 0xODD` — REJECTED: `O` is not a valid hex digit; produces a SyntaxError.
- `seed: 1` — Acceptable but arbitrary; no project identity.
- `seed: 'oddessentials'` — Valid (string seeds work); but numeric literals are conventional for PRNG seeds.
- Git-SHA-derived seed — REJECTED: same source on different branches/commits produces different output, contradicting Constitution I.1 ("identical source inputs MUST produce byte-for-byte identical build outputs"). Also adds `child_process` complexity.

**Empirical verification** (run locally against installed 4.1.1):

```
Full config + seed 0x0DD identical: true    (two runs, same output)
Full config + seed 0     identical: false   (two runs, different output)
String seed 'oddessentials' identical: true (two runs, same output)
```

## R-002: End-to-End Build Determinism Sources

**Decision**: The obfuscator seed is the only non-deterministic stage in `npm run build`. Other stages are already deterministic.

**Rationale**: Analyzed each build stage:

| Stage | Tool | Deterministic? | Evidence |
|-------|------|----------------|----------|
| Bundling | Vite 7 / Rollup | YES | Fixed config, no timestamps, `manualChunks` explicit |
| Minification | Terser 5 (3 passes) | YES | Pure AST transforms, deterministic with fixed config |
| Content hashing | Rollup | YES | Hash derived from file content, not metadata |
| Obfuscation | javascript-obfuscator 4.1.1 | **NO → YES with seed** | Random PRNG without seed; deterministic with seed |
| Dependency install | npm ci | YES | Lockfile with integrity hashes |

**Residual risks** (low probability, mitigated):
- Node.js major version drift: Terser/Vite internals may differ. Mitigated by `.nvmrc` (FR-007).
- `fs.readdirSync` ordering: OS-dependent but only one file matches `index*.js`. No practical risk.

## R-003: CI Determinism Gate Design

**Decision**: Insert a build-twice-and-diff step in `release.yml` between "Build project" and "Run semantic-release". Blocking gate (fails release on mismatch).

**Rationale**:
- Constitution I.5: "CI SHOULD include a determinism verification gate." Given that I.1 is a MUST-level requirement, the gate should block rather than advise.
- Placement before semantic-release prevents cutting a release from a non-deterministic build. Semantic-release creates tags and pushes — these are hard to reverse.
- The gate rebuilds into a fresh output directory to avoid leftover file contamination.
- Comparison is scoped to `dist/assets/*.js` and `dist/assets/*.css` and `dist/index.html` — determinism-relevant artifacts. Sourcemaps are already disabled (`sourcemap: false` in vite.config.mts).

**Alternatives considered**:
- Advisory-only gate: REJECTED — non-deterministic builds violate a MUST principle.
- Separate CI job: REJECTED — requires artifact upload/download between jobs; adds complexity for no benefit.
- SHA-256 logging only: Useful for auditing but doesn't catch regressions automatically.
- Weekly scheduled job: Too infrequent; regressions could ship before detection.

**Estimated CI time impact**: One additional `npm run build` (~8-18 seconds) + `diff` (~negligible). Total: ~10-20 seconds additional.

## R-004: Seed Security Implications

**Decision**: A public, fixed seed does not materially weaken the obfuscation model.

**Rationale**:
- Constitution XII defines the threat model as "anti-casual-copying, not defense against determined attackers."
- A determined attacker can deobfuscate using AST analysis tools regardless of whether the seed is known.
- A casual copier would need: (a) the source code, (b) the exact library version, AND (c) technical expertise to exploit the seed. At that point, they could deobfuscate directly.
- The seed is a build-time constant, not a runtime secret. It does not appear in the deployed output.
- `selfDefending: true` and `domainLock` provide the primary anti-copying measures and are unaffected by the seed.

## R-005: Filename Hash vs Content Determinism

**Decision**: No change needed to the filename hashing strategy. The existing approach is correct.

**Rationale**:
- Vite/Rollup computes content hashes from the **pre-obfuscation** (Terser-minified) output.
- The obfuscation step writes back to the **same filename** in-place.
- This means filenames are already deterministic (Terser output is deterministic).
- The **file contents** inside the identically-named file were non-deterministic without the seed. With the seed fix, both filename and content are now deterministic.
- The Cloudflare `_headers` rules (`max-age=31536000, immutable` for `/assets/*`) work correctly with this approach — same filename = cache hit, different filename = new asset.
