# oddessentials.ai

The static site for [oddessentials.ai](https://oddessentials.ai/): an index
at `/`, articles at `/<slug>/` and the tip jar at `/donate/`.

There is no build. Everything under `public/` is deployed as-is to GitHub
Pages.

## Local

```bash
npx serve public        # preview
npm run validate        # checks run by the pre-commit hook, CI and release
```

## Deployment

A push to `main` runs `scripts/validate.mjs`, then semantic-release, then
uploads `public/` to GitHub Pages (`.github/workflows/release.yml`). The
custom domain is configured in the repository's Pages settings.

## Governance

Principles live in
[`.specify/memory/constitution.md`](.specify/memory/constitution.md);
[`CLAUDE.md`](CLAUDE.md) is the working summary.
