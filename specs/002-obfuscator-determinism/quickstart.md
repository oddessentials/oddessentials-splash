# Quickstart: Deterministic Obfuscator Seed

**Feature**: 002-obfuscator-determinism
**Branch**: `002-obfuscator-determinism`

## What This Feature Does

Adds a fixed seed to the javascript-obfuscator build step so that identical source code always produces identical build output. Adds a CI gate that verifies this by building twice and diffing.

## Files to Change

1. **`obfuscate.mjs`** — Add `seed: 0x0DD,` to the options object (1 line)
2. **`.github/workflows/release.yml`** — Add determinism verification step between build and semantic-release (~10 lines)
3. **`.nvmrc`** — New file with `20` to match CI Node.js version (1 line)

## How to Verify Locally

```bash
# Build twice and compare
npm run build
cp -r dist dist-first
rm -rf dist
npm run build
diff -r dist-first/assets dist/assets
# Should report no differences

# Clean up
rm -rf dist-first
```

## Key Constraints

- Seed MUST be non-zero (`seed: 0` means random — no determinism)
- Seed MUST be a valid JS literal (`0xODD` is invalid hex — use `0x0DD`)
- Seed MUST be a fixed constant (not derived from git SHA or environment)
- No existing obfuscator options may be changed
- Zero new dependencies
