# 009 — Quickstart / Review Notes

## Where the page lives

`public/ai-lab/index.html` (+ `public/ai-lab/assets/`). It is a
**static passthrough page**, not a Vite entry — so it is not listed in
`vite.config.mts` and is copied verbatim into `dist/ai-lab/` at build.

## Reviewing it locally — important dev-server gotcha

`npm run dev` (Vite) does **not** serve this page at the directory
route `/ai-lab/` — Vite's SPA fallback returns the splash homepage for
unrecognized directory requests. Review it one of these ways:

- **Dev, explicit file:** open
  `http://localhost:5173/ai-lab/index.html`.
- **Production-accurate:** `npm run build && npm run preview`, then
  open `http://localhost:4173/ai-lab/` — Vite preview serves the built
  `dist/`, where the directory route resolves exactly as Cloudflare
  Pages will at `oddessentials.ai/ai-lab/`.

The `/lab` → `/ai-lab/` 301 lives in `public/_redirects` and is only
honored by Cloudflare Pages (and `wrangler pages dev`), not by Vite.

## Regenerating the OG card

The card is rendered from the checked-in generator — see the header
comment in `scripts/og-ai-lab.html` for the exact Playwright /
headless-Chrome commands (1200×630 →
`public/ai-lab/assets/og-ai-lab.png`). Rename the output on any visual
change: the assets path is served immutable and share platforms cache
the `og:image` URL.

## Verify (matches CI + the checklist)

```
npm run build             # emits dist/ai-lab/index.html + asset
node scripts/validate.mjs # FR-009 + webfont/backdrop bans + SC-008 — all green
```

`validate.mjs` does not scan `public/ai-lab/` (its lints scope to
`src/*.css` + the two Vite HTML entries), which is exactly why the
Principle II *Campaign Page Exemption* registers this page explicitly
rather than relying on that scope gap. SC-008 additionally asserts the
new `/ai-lab/assets/*` header stanza detaches `Cache-Control` first
(`! Cache-Control`) so Pages does not comma-merge it with the `/*`
catch-all. The homepage nav edit is markup-only; FR-009 still asserts
exactly 2 JS chunks on `dist/index.html`.
