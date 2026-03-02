# Data Model: Deterministic Obfuscator Seed

**Feature**: 002-obfuscator-determinism
**Date**: 2026-03-02

## Entities

This feature has no data entities. It modifies build-time configuration (a single parameter in a build script) and CI pipeline behavior (a verification step). No runtime state, no persistent data, no user-facing data structures are introduced or modified.

## Configuration Values

The only "data" introduced is a single configuration constant:

**Obfuscator Seed**
- Type: Non-zero integer (JavaScript numeric literal)
- Value: `0x0DD` (decimal 221)
- Location: `obfuscate.mjs` options object
- Lifecycle: Build-time only; does not appear in deployed output
- Constraint: Must be non-zero (zero means random/no-seed)

## State Transitions

N/A — No state machine or state transitions introduced.
