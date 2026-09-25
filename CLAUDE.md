# CLAUDE.md

Guidance for Claude Code (and other agents) working in this repository.
This file is **derivative of the constitution** at
[`.specify/memory/constitution.md`](.specify/memory/constitution.md) — when the
two disagree, the constitution wins, and this file should be updated to match.

## What this is

`oddessentials-splash` — the splash site for **oddessentials.ai**. The homepage
(`index.html`) is an interactive ASCII-cube WebGL experience (Three.js + custom
shaders). It ships alongside a static incubation application (`/apply/`) and a
small set of static co-brand campaign landing pages. Hosted on **Cloudflare
Pages** (Direct Upload); released by **semantic-release** from CI.

- Node **20** (`.nvmrc`); `npm ci` for installs.
- Exactly **one runtime dependency**: `three`. Adding another requires a
  constitution amendment (§VIII).

## Commands

```bash
npm run dev            # Vite dev server (readable, no obfuscation/domain-lock)
npm run build          # svgo → vite build → obfuscate.mjs  (output: dist/)
npm run validate       # full assertion suite (needs a prior `npm run build`)
npm run validate:lint  # source-only lints, no build (what pre-commit runs)
npm run preview        # preview the production build locally
npm run build:preview  # same build into dist-preview/ WITHOUT the domain lock (for *.pages.dev previews and e2e)
npm run test:e2e       # Playwright smoke test against dist-preview/ (needs build:preview first)
```

Local end-to-end for `/apply/` (D1 + Pages Functions):
```bash
npm run build && npx wrangler pages dev dist   # http://127.0.0.1:8788/apply
```

## Layout

```
index.html              Splash entry (Vite). Critical inline CSS + init IIFE + GA4 + JSON-LD only.
apply/index.html        /apply/ entry (Vite). Fully static markup — every form question in HTML.
src/
  main.js               WebGL scene: glyph-atlas cube, Points starfield, floor + reflections,
                        camera, lightning triggers, terminal post pass, interaction, lifecycle.
  frames.js             The four logo frames as run-length glyph indices (drawn via the atlas).
  lightning.js          createLightning(): pooled procedural bolts as additive ribbons (exports).
  hud.js                Boot sequence, prompt/tagline, apply CTA, hold ring, first-visit hint, GA4 events.
  audio.js              Opt-in WebAudio synth (hum, cracks, ticks) driven by document events.
  nav.js keyboard.js glitch.js   Splash modules (see §VIII inter-module CustomEvent contract).
  device.js             Device tier detection + DESKTOP_PRESET / MOBILE_PRESET (pure, exports only).
  styles.css            Extracted splash CSS (nav, focus, responsive, reduced-motion).
  apply.js apply.css    /apply/ progressive-enhancement wizard (not loaded by the splash).
functions/
  incubate-submit.js    Cloudflare Pages Function: validate→Turnstile→rate-limit→D1→Resend.
  schema.sql            D1 schema (database oe-incubation, binding DB).
public/
  img/                  favicons/, nav icons, OG images.
  <slug>/index.html     Static campaign pages (forged, force-multiplier, ai-lab).
  _headers _redirects sitemap.xml llms.txt robots.txt
scripts/validate.mjs    Single source of truth for CI + git hooks (see below).
.specify/               Constitution + spec-kit templates. specs/ holds per-feature specs.
obfuscate.mjs           Post-build: obfuscates the app chunks (never vendor); domain-locks the splash chunk
                        unless OE_PREVIEW=1 (then writes PREVIEW-BUILD.txt, which validate.mjs rejects).
tests/e2e/              Playwright smoke tests (run by CI after validate).
vite.config.mts         Two HTML entries; manualChunks → vendor (three + postprocessing).
```

## Build model (don't break these)

- **Two Vite HTML entries**: `index.html` and `apply/index.html`.
- `modulePreload.polyfill` is **off** on purpose — turning it on emits a 3rd
  shared chunk and breaks the FR-009 chunk assertion.
- `obfuscate.mjs` runs after Vite and obfuscates the **app chunks** (never
  vendor), with a fixed seed for determinism. The splash `index-*` chunk is
  also **domain-locked** to `oddessentials.ai` / `www.oddessentials.ai`; the
  `apply-*` chunk is obfuscated but not domain-locked.
- `sourcemap: false`, Terser `drop_console`/`drop_debugger`, 3-pass.

## Validation & git hooks

`scripts/validate.mjs` is the **one** place all checks live. CI (`.github/
workflows/ci.yml`) and the git hooks all call it, so local == CI:

- **pre-commit** → `validate.mjs --lint-only` (fast source lints, no build).
- **pre-push** → `npm run build` then full `validate.mjs`.
- Hooks are wired by the `prepare` script (`git config core.hooksPath
  .githooks`); they run automatically after `npm install`.

Run `npm run validate:lint` before committing; run the full `npm run build &&
npm run validate` before pushing. **A green local run means a green CI run.**

## Invariants that will fail CI (the ones that actually bite)

These are enforced mechanically by `validate.mjs`. Check them before you push:

1. **Chunk structure (FR-009):** `dist/index.html` must reference exactly one
   `vendor-*` and one app JS chunk, plus ≥1 CSS.
2. **`_headers` caching (SC-008):** `/assets/*` must be
   `max-age=31536000, immutable`; the `/*` catch-all must be the **first** rule
   and every later rule that sets `Cache-Control` must first detach it with
   `! Cache-Control` (Pages comma-merges otherwise).
3. **§VI budgets:** vendor ≤550 KB, obfuscated app ≤480 KB, each HTML entry
   ≤40 KB.
4. **`backdrop-filter` ban:** forbidden in `src/*.css` and HTML inline `<style>`
   except the `GLASS_ALLOWLIST` in `validate.mjs` (currently `.nav-panel.open`,
   ≤8px blur). Adding a glass surface means adding a reviewed allowlist entry.
5. **Webfont ban:** no `@font-face`, `fonts.googleapis.com`, `fonts.gstatic.com`
   in `src/*.css` or HTML entries. Monospace only (see §II typography — note the
   narrow WebGL-canvas-texture exemption for the golden-ratio equations).
6. **Favicon refs resolve:** every `/img/favicons/*` referenced in HTML,
   `manifest.json`, or `_redirects` must exist (case-sensitive).
7. **Campaign-page invariants + §II registry** (see next section).

## Campaign pages (static co-brand landings)

A campaign page is a self-contained `public/<slug>/index.html` served as a
static passthrough — **not** a Vite entry, no app/vendor JS, no WebGL. It is
**exempt** from the terminal aesthetic (§II), the build/chunk/budget rules, and
WebGL standards, but stays bound to the universal invariants. `validate.mjs`
enforces them in both directions, so to add one you must:

- Register it in the constitution's **§II Campaign Page Exemption table** (route,
  purpose, design systems). A page with no row — or a row with no page — fails.
- Ship SEO head matter: unique `<title>`, meta description, `robots`,
  `canonical` = `https://oddessentials.ai/<slug>/`, OG/Twitter tags, JSON-LD.
- External scripts: **GA4 only** (`www.googletagmanager.com`). External links:
  `target="_blank" rel="noopener noreferrer"`.
- `og:image`/`twitter:image` must be self-hosted and resolve on disk.
- Add a `/<slug>/assets/*` stanza to `public/_headers` (detach + immutable) if
  the page has its own `assets/`; add the route to `sitemap.xml` and `llms.txt`.

Existing pages: `/forged/`, `/force-multiplier/`, `/ai-lab/`.

## /apply/ incubation form

Static markup in `apply/index.html` (crawlable), progressively enhanced by
`src/apply.js`. Submissions go to `functions/incubate-submit.js`, which is
**persist-first**: validate → Turnstile → rate-limit (5/IP/hr) → **INSERT into
D1** → then Resend emails. Email failure sets `status='notification_failed'` but
the submission is never lost. Abuse controls: honeypot, Turnstile, per-IP-hash
rate limit, 64 KB payload cap, per-field caps, origin allowlist. See the README
for D1 ops commands and GA4 events.

## Governance & workflow

- **Every feature follows the specify lifecycle** (§XI): Constitution Check →
  Spec → Clarify → Plan → Tasks → Implementation → Checklist. Completed features
  live under `specs/###-name/` with `spec.md`, `plan.md`, `tasks.md`,
  `checklists/`, `contracts/`.
- **Conventional Commits** (§IX): `feat`, `fix`, `perf`, `chore`, `docs`,
  `refactor`, `test`, `style`, `ci`. semantic-release derives the version from
  them; release commits carry `[skip ci]`.
- **No direct pushes to `main`** — all changes via PR.
- When code and the constitution disagree on a **subjective, hand-tuned** value
  (interaction feel, a deliberate WebGL visual), the shipped code is usually
  right: fix the constitution (with a sync-impact-report rationale), don't
  degrade working UX to satisfy a spec number. See Gaps #2/#8 (resolved v1.5.0)
  for precedent.

