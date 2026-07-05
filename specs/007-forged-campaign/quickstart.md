# 007 — Quickstart / Review Notes

## Where the page lives

`public/forged/index.html` (+ `public/forged/assets/`). It is a **static
passthrough page**, not a Vite entry — so it is not listed in
`vite.config.mts` and is copied verbatim into `dist/forged/` at build.

## Reviewing it locally — important dev-server gotcha

`npm run dev` (Vite) does **not** serve this page at the directory route
`/forged/`. Vite's dev server applies its SPA HTML fallback to an
unrecognized directory request and returns the root `index.html`
(the splash homepage) instead. This is a dev-only artifact.

Review it one of these ways:

- **Dev, explicit file:** open `http://localhost:5173/forged/index.html`
  (renders the exact page).
- **Production-accurate:** `npm run build && npm run preview`, then open
  `http://localhost:4173/forged/` — Vite preview serves the built
  `dist/`, where the directory route resolves, exactly as Cloudflare
  Pages will at `oddessentials.ai/forged/`.

In production the clean `/forged/` URL works: Cloudflare Pages does
directory-index resolution (`/forged/` → `/forged/index.html`), and every
asset/link on the page is root-relative, so nothing depends on the
trailing slash.

## Verify (matches CI + the checklist)

```
npm run build            # emits dist/forged/index.html + assets
node scripts/validate.mjs # FR-009 + webfont/backdrop bans + SC-008 — all green
```

`validate.mjs` does not scan `public/forged/` (its lints scope to
`src/*.css` + the two Vite HTML entries), which is exactly why the
Principle II *Campaign Page Exemption* registers this page explicitly
rather than relying on that scope gap.
