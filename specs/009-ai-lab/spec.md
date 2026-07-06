# 009 — "What Is an AI Lab?" Campaign Page

## Summary

A single static campaign landing page at **`/ai-lab/`** that answers
the question *"What is an AI lab?"* — a short answer (a dedicated
digital workshop where AI isn't just used — it's built, tested, and
refined), a detailed answer (the forge / digital-test-kitchen framing),
and an inventory tour of the lab's five hardware nodes — and resolves
the whole page to one action: the existing Odd Essentials incubation
application at **`/apply/`**.

It is the **third** static campaign page under the Principle II
*Campaign Page Exemption* (constitution v1.3.2). Like
`/force-multiplier/`, it is rendered entirely in the **native Odd
Essentials terminal aesthetic** — pure black, phosphor green,
monospace, scanlines, corner prompts — presented as a **system
console**: `whatis ai-lab` answers the question, `lab --probe`
inventories the hardware, and a box-drawing topology map wires the
nodes together. It does **not** depart from §II's visual language; it
is registered because it is a static `public/<slug>/` passthrough that
`scripts/validate.mjs` does not lint, so the exemption records it as a
reviewed decision (the GLASS_ALLOWLIST discipline).

## Motivation

- Every page of the site wears the label `[ ai lab & incubator ]`, and
  the org's own schema.org description opens with "AI lab and
  incubator" — but nothing on the site *defines* the term or shows the
  lab itself. This page is the canonical answer, in the brand's own
  voice.
- "What is an AI lab" is a real definitional query (glossary pages from
  Lenovo, easy-software, Kuleana et al. compete for it), and the
  local/home AI-hardware angle is an active 2026 topic. A page that
  answers the query *and* tours real, named hardware is distinctive
  content for both search engines and LLM crawlers.
- The transparency angle — a **localized, independently funded**
  ecosystem, enumerated node by node — is itself a trust signal for
  the incubation funnel.
- Goal: SEO + LLM visibility for the incubator entity (via a
  `DefinedTerm` for "AI lab" tied to the OE Organization), and a clean,
  fast, accessible page that converts to `/apply/`.

## User stories

1. *As a small-business owner* who lands on `/ai-lab/`, I understand
   within one screen what an AI lab is, see the real infrastructure
   behind the incubator, and can act ("apply").
2. *As a search engine / LLM crawler*, I can read a unique title, meta
   description, canonical, Open Graph / Twitter tags, and schema.org
   JSON-LD (WebPage + WebSite + Organization + a `DefinedTerm` for
   "AI lab") that associate the term and the infrastructure with Odd
   Essentials.
3. *As a reduced-motion or keyboard-only user*, I get a fully legible,
   navigable, non-animated experience with visible focus; the topology
   diagram has a text alternative.

## Scope

**In scope:** one page `public/ai-lab/index.html` + its self-hosted OG
image under `public/ai-lab/assets/` (rendered from the checked-in
generator `scripts/og-ai-lab.html`); `sitemap.xml`, `llms.txt`,
`_headers`, and `_redirects` updates; one nav item on the splash
homepage (`index.html`) linking to `/ai-lab/`; the constitution
registry entry that authorizes the page.

**Out of scope:** any other campaign creative (social images, ads); no
changes to the splash WebGL app (`src/*`), the `/apply/` form, the
other campaign pages, or the build/obfuscation machinery. The homepage
edit is one anchor in the existing nav panel markup — no `src/nav.js`
logic changes (it discovers `.nav-link` elements dynamically).

## Slug decision (recorded)

Candidates: `/lab`, `/ai-lab`, `/about`.

- **`/ai-lab/` (chosen)** — exact match for the definitional query the
  page answers ("what is an AI lab"); consistent with the
  `/force-multiplier/` precedent (the defined term is the slug); the
  natural link target for the site-wide `[ ai lab & incubator ]`
  label.
- `/lab` — shorter and terminal-cute, but keyword-light and ambiguous.
  Kept as a **301 alias** in `public/_redirects` so the short
  spoken/typed URL (`oddessentials.ai/lab`) still lands correctly.
- `/about` — rejected: generic, keyword-free, and the wrong genre
  (this page defines a term and tours a place; it is not org
  boilerplate).

## Voice adaptation (recorded)

The source copy was drafted in first person singular ("My AI lab…",
"allows me to…"). The page adapts it to the site's established voice
("the lab…", "a place to…") with **no factual changes**: hardware,
funding ("independently funded"), and capability claims are carried
verbatim in meaning. Facts stated are exactly those provided: a
dedicated Mac Mini; two high-performance PCs; an iPad/iPhone/Android
test fleet; a NAS holding terabytes; advanced network routing acting as
an invisible firewall. No specs, counts, or claims were added.

## Constitution references

- **§II Campaign Page Exemption** (this page is the third registrant).
- **§X** accessibility, **§XII** security/inline-script/link policy,
  **§IX** PR-only + Conventional Commits, **§XI** spec lifecycle.

## Acceptance criteria

See `checklists/requirements.md`.
