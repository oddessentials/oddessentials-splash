# 008 — Implementation Plan

## Approach

Ship the campaign as a **static passthrough page**, not a Vite entry.
Placing `index.html` under `public/force-multiplier/` means Vite copies
it to `dist/force-multiplier/index.html` verbatim; it imports no
app/vendor JS and no WebGL, so the chunk (FR-009), obfuscation,
determinism, and bundle-budget machinery never touch it. The one binary
asset (the OG image) is self-hosted under
`public/force-multiplier/assets/` and referenced with a **root-relative**
path (`/force-multiplier/assets/og-image.png`) so it resolves identically
whether the page is served at `/force-multiplier` or `/force-multiplier/`.
Favicons reference the shared `/img/favicons/*`.

The page has **no JavaScript of its own** — the "dictionary entry"
reveal and the blinking cursor are pure CSS, both gated by
`prefers-reduced-motion`. The only scripts on the page are the
site-standard GA4 bootstrap and the JSON-LD block.

## Constitution Check

| Principle | Status | Note |
|-----------|--------|------|
| §II Terminal Aesthetic | **Native + Exempt** | The page *conforms* to the terminal palette/typography; it is registered under the Campaign Page Exemption because it is a static `public/` passthrough outside `validate.mjs`'s lint scope. |
| §I Pipeline / chunking / obfuscation | **Exempt** | Static passthrough; not a Vite entry. |
| §VI Bundle & Asset budgets | **Exempt** | Not built/chunked. HTML is small; OG image is the only binary. |
| §IV WebGL | **N/A** | No WebGL. |
| §X Accessibility | **Pass** | One `h1`; `:focus-visible` on the CTA and the in-copy link; reduced-motion disables the reveal + cursor; decorative frame/scanline are non-text; all corner labels clear WCAG AA (dim corner raised to `--green-dim`). |
| §XII Security | **Pass** | Self-hosted assets; the only scripts are the GA4 bootstrap and JSON-LD (no page IIFE is even needed); the single external link (`/apply/`) is same-origin; no external runtime beyond GA4. |
| §IX CI/CD & Version Control | **Pass** | PR-only; Conventional Commits; no direct push to main. |
| §XI Feature Governance | **Pass** | Full spec lifecycle in `specs/008-force-multiplier/`. |

## Honesty review (per the campaign guardrails)

- **No fabricated / over-claimed facts.** The definitions describe the
  term generically; the military sense reflects real, documented usage
  of "force multiplier" and makes no claim about a first-use date (an
  earlier draft's "origin, 1940s" tag was removed as unverifiable).
  Sense 3's italic sentence is a *dictionary usage example*, explicitly
  prefixed `e.g.`, not a cited quotation attributed to any source.
- **No partner identity asserted.** The page names only Odd Essentials.
  There is no Schuylkill Hub reference, so no partner facts to get
  wrong and nothing placed in `sameAs` for another entity. The OE
  `Organization` `sameAs` lists only OE's own properties
  (`oddessentials.com`, GitHub), matching `/forged/`.
- **Synthetic-imagery hedging.** The OG image is a *rendered graphic*
  (a terminal-style link card), not photographic or synthetic
  photography; its `alt` describes it plainly as a terminal-style card,
  making no claim of a real photograph.

## Complexity Tracking

| Deviation | Justification | Simpler alternative rejected |
|-----------|---------------|------------------------------|
| Register a terminal-native page in the §II exemption table (v1.3.1) | The page is a static `public/<slug>/` passthrough that `validate.mjs` does not scan; registering it makes the exemption a reviewed decision rather than a silent scope gap, per the subsection's own GLASS_ALLOWLIST discipline. | Leave it unregistered (relies on the lint-scope gap — exactly what the subsection forbids). |

## Verification

`npm run build` succeeds and emits `dist/force-multiplier/index.html` +
its asset; `node scripts/validate.mjs` passes (proving the static page
trips none of the FR-009 / webfont / backdrop / `_headers` gates, and
that the new `/force-multiplier/assets/*` header stanza keeps the
detach-first ordering invariant intact); manual visual + a11y pass at
desktop and mobile widths; reduced-motion and keyboard/focus checks.
Open as a PR.
