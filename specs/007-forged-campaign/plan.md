# 007 — Implementation Plan

## Approach

Ship the campaign as a **static passthrough page**, not a Vite entry.
Placing `index.html` under `public/forged/` means Vite copies it to
`dist/forged/index.html` verbatim; it imports no app/vendor JS and no
WebGL, so the chunk (FR-009), obfuscation, determinism, and bundle-budget
machinery never touch it. Assets (fonts, hero photo, keystone, OG image)
are self-hosted under `public/forged/assets/` and referenced with
**root-relative** paths (`/forged/assets/…`) so they resolve identically
whether the page is served at `/forged` or `/forged/`.

The page source is derived from the finalized POC template
(`forged-by-oddessentialsai/landing.template.html`), wrapped in a full
HTML document with the SEO/LLM head matter the POC lacked, and with two
deliberate deviations from the POC (see below).

## Deviations from the POC (recorded)

1. **Apply CTAs are same-origin, same-tab.** The POC linked
   `https://oddessentials.ai/apply` in a new tab. Since `/apply/` is
   this site's own route, the page links `/apply/` in the same tab
   (matches the splash nav; better conversion continuity). External
   links (schuylkillhub.com) keep `target="_blank"`.
2. **`rel="noopener noreferrer"`** on every external link (POC used
   `rel="noopener"` only) — required by §XII.
3. **Assets referenced, not base64-inlined.** The POC ships a
   ~940 KB single file; referencing cache-immutable assets gives a far
   smaller critical HTML payload and better LCP, and keeps the page
   reviewable. The hero is preloaded with `fetchpriority="high"`.

## Constitution Check

| Principle | Status | Note |
|-----------|--------|------|
| §II Terminal Aesthetic | **Exempt** | Registered under the Campaign Page Exemption (v1.3.0). |
| §I Pipeline / chunking / obfuscation | **Exempt** | Static passthrough; not a Vite entry. |
| §VI Bundle & Asset budgets | **Exempt** | Not built/chunked. Assets kept lean regardless. |
| §IV WebGL | **N/A** | No WebGL. |
| §X Accessibility | **Pass** | One h1; focus-visible on all controls; reduced-motion disables the canvas + CSS animation; alt text on the hero; decorative keystone `alt=""`; canvas `aria-hidden`. |
| §XII Security | **Pass** | Self-hosted assets; only inline scripts are the canvas IIFE, GA4 bootstrap, JSON-LD; external links `rel="noopener noreferrer"`; no external runtime beyond GA4. |
| §IX CI/CD & Version Control | **Pass** | PR-only; Conventional Commits; no direct push to main. |

## Complexity Tracking

| Deviation | Justification | Simpler alternative rejected |
|-----------|---------------|------------------------------|
| Amend §II (v1.3.0) to permit a non-terminal page | The campaign concept is two brand systems meeting; forcing terminal aesthetic would defeat it. The page is visually isolated (`public/forged/`) and cannot regress the splash. | Reskin to terminal-only (guts the concept); host on schuylkillhub.com (blocked by that site's operator-anonymity invariant). |

## Verification

`npm run build` succeeds; `node scripts/validate.mjs` passes (proves the
static page trips none of the FR-009/webfont/backdrop gates); manual
visual + a11y pass at desktop and mobile widths; reduced-motion and
keyboard/focus checks; Lighthouse spot-check. Open as a PR.
