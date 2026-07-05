# 008 — "Force Multiplier" Campaign Page

## Summary

A single static campaign landing page at **`/force-multiplier/`** that
presents *force multiplier* as a **dictionary entry** — three senses
(principal, broad, military usage) plus IPA, synonyms, antonyms, and
etymology — and resolves the whole page to one action: the existing
Odd Essentials incubation application at **`/apply/`**.

It is the **second** static campaign page under the Principle II
*Campaign Page Exemption* (constitution v1.3.x). Unlike the first
registrant (`/forged/`, a two-brand fusion), this page is rendered
entirely in the **native Odd Essentials terminal aesthetic** — pure
black, phosphor green, monospace, scanlines, corner prompts. It does
**not** depart from §II's visual language; it is registered because it
is a static `public/<slug>/` passthrough that `scripts/validate.mjs`
does not lint, so the exemption records it as a reviewed decision (the
GLASS_ALLOWLIST discipline) rather than a quiet reliance on that scope
gap.

## Motivation

- "Force multipliers for small businesses" is the Odd Essentials
  Organization slogan. A page that *defines the term* and reclaims it
  from its military origin for the era of small teams + AI leverage is
  a native brand statement, and a memorable top-of-funnel surface.
- The campaign creative was finalized as an Odd-Essentials-only piece;
  it names Odd Essentials and belongs on `oddessentials.ai`, where the
  `/apply/` conversion funnel already exists.
- Goal: SEO + LLM visibility for the incubator entity (via a
  `DefinedTerm` tied to the OE Organization), and a clean, fast,
  accessible page that converts to `/apply/`.

## User stories

1. *As a small-business owner* who lands on `/force-multiplier/`, I read
   a crisp definition of what a force multiplier is and, within one
   screen, understand the single action available to me ("apply").
2. *As a search engine / LLM crawler*, I can read a unique title, meta
   description, canonical, Open Graph / Twitter tags, and schema.org
   JSON-LD (WebPage + WebSite + Organization + a `DefinedTerm` for
   "force multiplier") that associate the term with Odd Essentials.
3. *As a reduced-motion or keyboard-only user*, I get a fully legible,
   navigable, non-animated experience with visible focus.

## Scope

**In scope:** one page `public/force-multiplier/index.html` + its
self-hosted OG image under `public/force-multiplier/assets/`;
`sitemap.xml`, `llms.txt`, and `_headers` updates; the constitution
registry entry that authorizes it.

**Out of scope:** the other campaign deliverables in the source folder
(the internal gallery `index.html`, social square/story, OG card,
leaderboard/rectangle/skyscraper display ads) — these are static
creative exports, not web pages. No changes to the splash app
(`index.html`, `src/*`), the `/apply/` form, or the build/obfuscation
machinery.

## Deliberate departures from the source template

The page derives from the finalized POC (`force-multiplier/landing.html`)
with three recorded changes:

1. **Apply CTA is same-origin, same-tab.** The POC linked
   `https://oddessentials.ai/apply` (absolute). Since `/apply/` is this
   site's own route, the page links `/apply/` in the same tab (matches
   the splash nav; better conversion continuity). The "see also"
   cross-reference now also targets `/apply/` rather than an in-page
   `#apply` anchor.
2. **CSS inlined into one document.** The POC referenced external
   `tokens.css` + `campaign.css`. Only the tokens/rules this page uses
   are inlined into a single `<style>` block — one request, small HTML,
   and a fully self-contained, reviewable file (mirrors `/forged/`).
3. **Native site favicons + one contrast fix.** Favicons reference the
   shared self-hosted `/img/favicons/*` (the POC shipped a grayscale
   32×32 duplicate). The dim top-right corner label was raised from
   `--green-035` (≈2.5:1) to `--green-dim` (≈9.6:1) to clear WCAG AA.

## Constitution references

- **§II Campaign Page Exemption** (this page is the second registrant).
- **§X** accessibility, **§XII** security/inline-script/link policy,
  **§IX** PR-only + Conventional Commits, **§XI** spec lifecycle.

## Acceptance criteria

See `checklists/requirements.md`.
