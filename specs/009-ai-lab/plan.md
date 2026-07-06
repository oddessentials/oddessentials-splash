# 009 — Implementation Plan

## Approach

Ship the campaign as a **static passthrough page**, not a Vite entry.
Placing `index.html` under `public/ai-lab/` means Vite copies it to
`dist/ai-lab/index.html` verbatim; it imports no app/vendor JS and no
WebGL, so the chunk (FR-009), obfuscation, determinism, and
bundle-budget machinery never touch it. The one binary asset (the OG
image) is self-hosted under `public/ai-lab/assets/` and referenced with
a **root-relative** path (`/ai-lab/assets/og-ai-lab.png`) so it
resolves identically whether the page is served at `/ai-lab` or
`/ai-lab/`. Favicons reference the shared `/img/favicons/*`.

The page has **no JavaScript of its own** — the staggered reveal, the
blinking cursors, and the node status-dot pulse are pure CSS, all gated
by `prefers-reduced-motion`. The only scripts on the page are the
site-standard GA4 bootstrap and the JSON-LD block (no page IIFE is
needed).

The OG card is rendered from a **checked-in generator**
(`scripts/og-ai-lab.html`, following the `scripts/og-image.html` /
`scripts/og-force-multiplier.html` precedent) at exactly 1200×630, and
the `og:image:alt` describes the shipped pixels (per the PR #53
lesson: the alt must describe the actual card, and the asset is named
`og-<slug>.png` and renamed on any visual change because
`/ai-lab/assets/*` is served immutable).

Two site-integration touches ship in the same PR:

1. **Homepage nav item** — one anchor in `index.html`'s primary nav
   section (`> The AI Lab`, transition-delay 0.04s, between Apply and
   Schuylkill Hub). `src/nav.js` discovers `.nav-link` elements
   dynamically, so keyboard/roving-tabindex support needs no JS change.
2. **`/lab` → `/ai-lab/` 301** in `public/_redirects` (short alias;
   `/ai-lab/` is canonical).

## Constitution Check

| Principle | Status | Note |
|-----------|--------|------|
| §II Terminal Aesthetic | **Native + Exempt** | The page *conforms* to the terminal palette/typography (tokens bundled verbatim from the design system); it is registered (v1.3.2) under the Campaign Page Exemption because it is a static `public/` passthrough outside `validate.mjs`'s lint scope. Dividers and the topology map use box-drawing characters — §II's own visual language. |
| §I Pipeline / chunking / obfuscation | **Exempt** | Static passthrough; not a Vite entry. The homepage nav edit is markup-only and does not affect chunk structure (FR-009 still passes). |
| §VI Bundle & Asset budgets | **Exempt** | Not built/chunked. HTML ~30 KB; the OG image is the only binary. |
| §IV WebGL | **N/A** | No WebGL. |
| §X Accessibility | **Pass** | One `h1`; `:focus-visible` on the breadcrumb, in-copy links, and the CTA; ≥44px CTA tap target; reduced-motion disables the reveal, cursors, and status pulse; the topology `<pre>` is `aria-hidden` with an `.sr-only` text alternative; hardware list is a semantic `<ul>`; contrast uses `--green`/`--green-dim`/`--white` on pure black (all ≥9:1). |
| §XII Security | **Pass** | Self-hosted assets; the only scripts are the GA4 bootstrap and JSON-LD; all links on the page are same-origin (`/apply/`, `/force-multiplier/`, `/forged/`, home) and correctly carry no `target`/`rel`; no external runtime beyond GA4. |
| §IX CI/CD & Version Control | **Pass** | PR-only; Conventional Commits; no direct push to main. |
| §XI Feature Governance | **Pass** | Full spec lifecycle in `specs/009-ai-lab/`. |

## Honesty review (per the campaign guardrails)

- **No fabricated / over-claimed facts.** Every hardware claim on the
  page is carried from the owner-provided source copy: a dedicated Mac
  Mini (command center), two high-performance PCs (heavy lifters), an
  iPad/iPhone/Android fleet (proving grounds), a NAS holding terabytes
  (vault), and advanced network routing acting as an invisible firewall
  (nervous system). No model numbers, specs, or counts were invented.
  "Localized, independently funded" is the owner's own description.
- **Definition is generic before it is branded.** The short answer
  defines the *term* ("a dedicated digital workshop…"); the detailed
  answer and inventory then describe *this* lab specifically. The
  JSON-LD `DefinedTerm` carries the generic definition.
- **No partner identity asserted.** The page names only Odd Essentials.
  The OE `Organization` `sameAs` lists only OE's own properties,
  matching `/forged/` and `/force-multiplier/`.
- **Voice adaptation only.** First-person source copy rendered in site
  voice with meaning preserved (recorded in spec.md).
- **OG alt describes the shipped pixels** — the card is generated from
  the checked-in `scripts/og-ai-lab.html` and the alt text enumerates
  exactly its contents (command, answer, five node names, /apply
  prompt).

## Complexity Tracking

| Deviation | Justification | Simpler alternative rejected |
|-----------|---------------|------------------------------|
| Register a terminal-native page in the §II exemption table (v1.3.2) | The page is a static `public/<slug>/` passthrough that `validate.mjs` does not scan; registering it makes the exemption a reviewed decision rather than a silent scope gap, per the subsection's own GLASS_ALLOWLIST discipline. | Leave it unregistered (relies on the lint-scope gap — exactly what the subsection forbids). |
| Touch `index.html` (a Vite entry) in a campaign PR | The feature's stated goal includes a practical nav entry point; the edit is a single anchor in existing nav markup, discovered dynamically by `nav.js`. | Separate follow-up PR (the #52 pattern) — rejected as needless ceremony for one anchor that the feature itself requires. |

## Verification

`npm run build` succeeds and emits `dist/ai-lab/index.html` + its
asset; `node scripts/validate.mjs` passes (the static page trips none
of the FR-009 / webfont / backdrop / `_headers` gates; the new
`/ai-lab/assets/*` stanza keeps the detach-first ordering invariant);
the homepage still emits exactly 2 JS chunks (FR-009). Manual visual +
a11y pass at desktop and mobile widths (DevTools-verified: no
horizontal overflow at 390px and 320px content widths); reduced-motion
and keyboard/focus checks; topology alignment visually verified.
Open as a PR; pause for owner approval.
