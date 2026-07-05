# 007 — Tasks

- [x] T01 Constitution amendment v1.3.0 — §II Campaign Page Exemption + `/forged/` registry entry.
- [x] T02 Copy self-hosted assets → `public/forged/assets/` (hero.jpg, fraunces.woff2, fraunces-italic.woff2, hanken.woff2, keystone.png, og-forged.png).
- [x] T03 Author `public/forged/index.html` — full document: SEO/OG/Twitter head, JSON-LD (WebPage + Organization + Schuylkill Hub CreativeWork with `producer` = OE), GA4, favicons, the fused-zone body, the reduced-motion-gated canvas datastream.
- [x] T04 Root-relative asset paths; apply CTAs → `/apply/` same-tab; external links `rel="noopener noreferrer"`; hero preload `fetchpriority="high"`.
- [x] T05 `public/_headers` — immutable caching for `/forged/assets/*`.
- [x] T06 `public/sitemap.xml` — add `/forged/`.
- [x] T07 `public/llms.txt` — add the `/forged/` entry.
- [ ] T08 Verify: `npm run build` + `node scripts/validate.mjs` green.
- [ ] T09 Adversarial review of the full branch diff; resolve findings; re-review.
- [ ] T10 Visual + a11y pass (desktop/mobile, reduced-motion, keyboard/focus, contrast).
- [ ] T11 Owner visual approval → open PR → pause.
