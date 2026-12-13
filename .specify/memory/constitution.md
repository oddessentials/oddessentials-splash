<!--
  ============================================================
  SYNC IMPACT REPORT
  ============================================================
  Version change: 3.3.0 -> 3.3.1
  Bump rationale: PATCH — the articles share /js/video.js.
  ------------------------------------------------------------
  Version change: 3.2.0 -> 3.3.0
  Bump rationale: MINOR — the inquiry form posts to the site's own Worker
                  at api.oddessentials.ai; type and spacing follow √φ.
  ------------------------------------------------------------
  Version change: 3.1.0 -> 3.2.0
  Bump rationale: MINOR — one light design across every page: system sans
                  stacks, /donate/ joins the shared design.
  ------------------------------------------------------------
  Version change: 3.0.0 -> 3.1.0
  Bump rationale: MINOR — the site holds several articles at /<slug>/
                  with an index at /, and the index and articles share
                  /css/site.css.
  ------------------------------------------------------------
  Version change: 2.0.0 -> 3.0.0
  Bump rationale: MAJOR — the site was replaced. The WebGL splash, the
                  /apply/ incubation form, the Pages Functions and every
                  campaign page except /donate/ were removed. The homepage
                  is now a single static article and hosting moved from
                  Cloudflare Pages to GitHub Pages. Every principle that
                  governed the removed code (terminal aesthetic, animation,
                  WebGL, resource lifecycle, bundle budgets, device tiers,
                  module architecture, obfuscation, the campaign-page
                  registry) is deleted rather than kept as dead letter.
  Consequences of the host change: no _headers or _redirects (GitHub
                  Pages supports neither), so there is no served CSP, no
                  custom cache policy and no redirects; removed routes
                  return public/404.html.
  ============================================================
-->

# oddessentials.ai Constitution

## Core Principles

### I. Static, No Build

- The site is the contents of `public/`, deployed byte-for-byte. There is
  no build step, bundler or runtime dependency.
- Pages are `public/index.html` (the index of articles) and
  `public/<slug>/index.html`. The index and the articles share
  `/css/site.css`, and the articles share `/js/video.js`; any other CSS
  and JavaScript a page needs is inline or lives in its own `assets/` folder.
- Content that can be static markup MUST be static markup. JavaScript is
  for progressive enhancement only; a page MUST be readable without it.

### II. Design

- Every page uses system font stacks only. No webfonts.
- Type sizes and spacing step by √φ, the ratio of the OE mark, from the
  tokens in `/css/site.css`.
- Pages MUST follow the reader's light/dark preference or be legible in
  both, MUST be responsive down to 320px without horizontal page scroll,
  and MUST honour `prefers-reduced-motion`.

### III. Every Page

`scripts/validate.mjs` enforces these mechanically for every page:

- Unique `<title>`, meta description, `canonical` equal to
  `https://oddessentials.ai<route>`, Open Graph and Twitter tags, JSON-LD.
- `og:image` and `twitter:image` are self-hosted and resolve on disk.
- Every local link and asset reference resolves under `public/`
  (case-sensitive).
- The route is listed in `sitemap.xml` and `llms.txt`.

### IV. Security

- The only permitted external script is Google Analytics 4 from
  `www.googletagmanager.com` (measurement ID `G-P3YPFPDG49`). Any other
  third-party script requires an amendment.
- External links MUST use `target="_blank" rel="noopener noreferrer"`,
  except hosted-checkout destinations (`buy.stripe.com`), which MUST
  navigate in the same tab.
- The only data that leaves the site is the inquiry form, which posts to
  the site's own Worker at `https://api.oddessentials.ai` and works without
  JavaScript.
- Secrets MUST live in GitHub Actions or Worker secrets, never in the
  repository.

### V. CI/CD & Version Control

- All commits MUST follow Conventional Commits: `feat`, `fix`, `perf`,
  `chore`, `docs`, `refactor`, `test`, `style`, `ci`.
- All changes MUST enter `main` through pull requests.
- `scripts/validate.mjs` is the single gate: the pre-commit hook, CI and
  the release workflow all run it.
- A push to `main` runs validation, semantic-release (release commits
  carry `[skip ci]`), then deploys `public/` to GitHub Pages.
- Node version: `.nvmrc` specifies Node 20.

## Governance

- This constitution supersedes all other development practices. When an
  implementation conflicts with a principle, the constitution prevails.
- **Amendment procedure**: changes are made by pull request to this file,
  with rationale recorded in the sync impact report.
- **Versioning policy**: MAJOR for principle removals or redefinitions,
  MINOR for new or materially expanded principles, PATCH for
  clarifications.
- `CLAUDE.md` is derivative of this file and MUST stay in sync.

**Version**: 3.3.1 | **Ratified**: 2026-03-02 | **Last Amended**: 2026-12-12
