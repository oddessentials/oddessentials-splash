# 008 — Requirements Checklist

## Functional

- [ ] `/force-multiplier/` renders the dictionary entry: command line,
      headword + IPA + part of speech, three senses, meta rows, and the
      CTA block.
- [ ] The apply CTA and the "see also ~/apply" link both resolve to
      `/apply/` (same origin, same tab).
- [ ] The OG image loads from `/force-multiplier/assets/og-image.png` at
      both `/force-multiplier` and `/force-multiplier/`.
- [ ] Page is fully functional with JavaScript disabled (no JS drives
      content; GA4 is the only script and is non-essential).

## SEO / LLM

- [ ] Unique `<title>`, meta description, `robots: index, follow`,
      `canonical = https://oddessentials.ai/force-multiplier/`.
- [ ] Open Graph + Twitter tags with a 1200×630 image + alt text.
- [ ] Valid schema.org JSON-LD: WebPage + WebSite + Organization + a
      `DefinedTerm` for "force multiplier" tied to the OE Organization;
      no other entity asserted in `sameAs`.
- [ ] `/force-multiplier/` present in `sitemap.xml` and `llms.txt`.

## Accessibility (§X)

- [ ] Exactly one `h1`; heading order is sensible.
- [ ] Visible `:focus-visible` indicator on the CTA and the in-copy
      link.
- [ ] `prefers-reduced-motion` disables the entry reveal and the
      blinking cursor; all content remains visible.
- [ ] Decorative frame/scanline convey no information; the OG image alt
      describes the card plainly (no false "photo" claim).
- [ ] Text meets WCAG AA contrast (green / green-dim / white on pure
      black; the dim top-right corner raised to `--green-dim`).
- [ ] Touch target: the `/apply` button is ≥ 44px tall (`--tap-min`).

## Security (§XII)

- [ ] All assets self-hosted; no external runtime script except GA4.
- [ ] Only inline scripts: GA4 bootstrap + JSON-LD (no page IIFE).
- [ ] No external links; if any are added later they MUST use
      `target="_blank" rel="noopener noreferrer"`.

## Honesty (campaign guardrails)

- [ ] No fabricated or over-claimed facts; the sense-3 example sentence
      is marked `e.g.` (illustrative), not attributed to a source.
- [ ] Names only Odd Essentials; no partner identity asserted; nothing
      references or over-claims Schuylkill Hub.

## Governance (§IX / §XI)

- [ ] Page registered in the §II Campaign Page Exemption table
      (constitution v1.3.1).
- [ ] `node scripts/validate.mjs` passes; `npm run build` succeeds.
- [ ] Delivered via PR (no direct push to `main`); Conventional Commit.
