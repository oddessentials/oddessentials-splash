# 007 — "Forged at the Lab" Co-Brand Campaign Page

## Summary

A single static co-brand landing page at **`/forged/`** that presents
**Schuylkill Hub** as the Odd Essentials incubator's flagship shipped
case study, and drives qualified small-business visitors to the existing
incubation application at **`/apply/`**.

It is the first **static co-brand campaign page** under the Principle II
*Campaign Page Exemption* (constitution v1.3.0): a self-contained HTML
page fusing two intentionally different design systems — the Schuylkill
Hub "anthracite gazette" (bone/brass, Fraunces serif, a documentary
river photo) and the Odd Essentials terminal (pure black, phosphor
green, monospace) — joined at a "seam."

## Motivation

- The incubator's credibility is best demonstrated through a real,
  shipped incubatee. Schuylkill Hub — a sourced civic record for all 31
  towns of Schuylkill County, launched July 4, 2026 — is that proof.
- The finalized campaign creative (`forged-by-oddessentialsai`) is
  co-branded and cannot live on `schuylkillhub.com` (that site's
  operator-anonymity invariant forbids naming Odd Essentials). Its
  correct home is `oddessentials.ai`, where co-branding is native and
  the `/apply/` conversion funnel already exists.
- Goal: SEO + LLM visibility for the incubator entity, and a
  world-class UX that converts to `/apply/`.

## User stories

1. *As a small-business owner* who lands on `/forged/`, I understand
   within one screen that a local civic platform was built at the Odd
   Essentials incubator, and I can act ("apply").
2. *As a search engine / LLM crawler*, I can read a unique title, meta
   description, canonical, Open Graph tags, and schema.org JSON-LD that
   associate Odd Essentials with the Schuylkill Hub case study and the
   incubation offer.
3. *As a reduced-motion or keyboard-only user*, I get a fully legible,
   navigable, non-animated experience with visible focus.

## Scope

**In scope:** one page `public/forged/index.html` + its self-hosted
assets under `public/forged/assets/`; `sitemap.xml`, `llms.txt`, and
`_headers` updates; the constitution v1.3.0 exemption that authorizes it.

**Out of scope:** changes to the splash app (`index.html`, `src/*`), the
`/apply/` form, the build pipeline, or the obfuscation/chunk machinery.
The other campaign deliverables (poster, social images, reel) are static
exports, not web pages, and are not part of this feature.

## Constitution references

- **§II Campaign Page Exemption** (this page is the first registrant).
- **§X** accessibility, **§XII** security/inline-script/link policy,
  **§IX** PR-only + Conventional Commits.

## Acceptance criteria

See `checklists/requirements.md`.
