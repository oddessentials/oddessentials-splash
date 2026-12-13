# CLAUDE.md

Guidance for Claude Code (and other agents) working in this repository.
This file is **derivative of the constitution** at
[`.specify/memory/constitution.md`](.specify/memory/constitution.md) — when the
two disagree, the constitution wins, and this file should be updated to match.

## What this is

The static site for **oddessentials.ai**: an index at `/`, articles at
`/<slug>/`, `/advisory/` with the inquiry form, `/about/` and the tip jar at
`/donate/`. No build step, no runtime dependencies. Hosted on **GitHub Pages**, deployed from `public/` by the
release workflow.

## Commands

```bash
npm run validate        # the full check suite (no build needed)
npm run test:worker     # inquiry Worker unit tests
npx serve public        # preview locally
```

## Layout

```
public/
  index.html            Index of articles.
  the-squeeze/          Article.
  managing-ai-costs/    Article (spend tooltip and figure view switch).
  css/site.css          Shared by every page: √φ type and spacing tokens; figure CSS stays inline.
  js/video.js           Click-to-play for the article videos.
  donate/index.html     Tip jar (Stripe payment links), own assets/ folder.
  404.html              Served by GitHub Pages for unknown paths.
  favicon.ico           Byte-identical copy of img/favicons/favicon.ico.
  img/                  favicons/, og/ (share cards).
  sitemap.xml llms.txt robots.txt
worker/                 Inquiry Worker on api.oddessentials.ai (D1 + Resend), deployed
                        with wrangler from this folder, separately from Pages.
scripts/validate.mjs    Single gate for CI, release and the pre-commit hook.
scripts/og-*.html       Share-card generators (screenshotted, not shipped).
.specify/               Constitution.
```

## Invariants `validate.mjs` enforces

For every page (`public/index.html` and `public/<slug>/index.html`):

1. SEO head matter: unique `<title>`, meta description, `canonical` and
   `og:url` = `https://oddessentials.ai<route>`, OG/Twitter images, JSON-LD that parses.
2. Social images are self-hosted and resolve on disk.
3. Every local `href`/`src`/`url()` resolves under `public/`
   (case-sensitive — GitHub Pages is, Windows is not).
4. External scripts: **GA4 only**. External links:
   `target="_blank" rel="noopener noreferrer"`, except `buy.stripe.com`,
   which must stay same-tab.
5. The route is in `sitemap.xml` and `llms.txt`.
6. Forms post only to `https://api.oddessentials.ai/`.

Pages marked `noindex` (`/thanks/`, `/privacy/`) skip rules 1, 2 and 5 and must
stay out of the sitemap.

Adding a page means adding `public/<slug>/index.html` plus its sitemap and
llms.txt entries. GitHub Pages has no `_headers` or `_redirects`.

## Governance & workflow

- **Conventional Commits**; semantic-release derives the version. Release
  commits carry `[skip ci]`.
- **No direct pushes to `main`** — all changes via PR.
- A push to `main` validates, releases, then deploys `public/`.
