# 007 — Requirements Checklist

## Functional

- [ ] `/forged/` renders the three honestly-separated zones (Schuylkill
      gazette · seam bridge · Odd Essentials terminal) and the offer.
- [ ] Both "apply" CTAs resolve to `/apply/` (same origin, same tab).
- [ ] The `schuylkillhub.com` link opens in a new tab with
      `rel="noopener noreferrer"`.
- [ ] Assets load from `/forged/assets/*` at both `/forged` and `/forged/`.

## SEO / LLM

- [ ] Unique `<title>`, meta description, `robots: index, follow`,
      `canonical = https://oddessentials.ai/forged/`.
- [ ] Open Graph + Twitter tags with a 1200×627 image + alt.
- [ ] Valid schema.org JSON-LD: WebPage + Organization + a Schuylkill
      Hub `CreativeWork` whose `producer` is the OE Organization.
- [ ] `/forged/` present in `sitemap.xml` and `llms.txt`.

## Accessibility (§X)

- [ ] Exactly one `h1`; heading order is sensible.
- [ ] Visible `:focus-visible` indicator on every link/CTA.
- [ ] `prefers-reduced-motion` disables the canvas datastream, the
      blinking cursor, and the drifting seam bits.
- [ ] Hero photo has descriptive alt; decorative keystone `alt=""`;
      canvas `aria-hidden="true"`.
- [ ] Text meets WCAG AA contrast (brass-ink on bone; brass-bright /
      bone / green on dark).

## Security (§XII)

- [ ] All assets self-hosted; no external runtime script except GA4.
- [ ] Only inline scripts: canvas IIFE, GA4 bootstrap, JSON-LD.

## Governance (§IX / §XI)

- [ ] Page registered in the §II Campaign Page Exemption table.
- [ ] `node scripts/validate.mjs` passes; `npm run build` succeeds.
- [ ] Delivered via PR (no direct push to `main`); Conventional Commit.
