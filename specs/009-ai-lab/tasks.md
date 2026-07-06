# 009 — Tasks

- [x] T01 Slug research + decision — `/ai-lab/` canonical (exact-match
      for the "what is an AI lab" query; `/force-multiplier/`
      precedent), `/lab` as a 301 alias, `/about` rejected. Recorded in
      spec.md.
- [x] T02 Constitution v1.3.2 — register `/ai-lab/` in the §II Campaign
      Page Exemption table (Design systems: OE terminal native);
      sync-impact report + version/date bump.
- [x] T03 Author `public/ai-lab/index.html` — full document: SEO/OG/
      Twitter head, JSON-LD (WebPage + WebSite + Organization +
      DefinedTerm "AI lab"), GA4, favicons, inlined tokens + terminal
      chrome, and the console body: `whatis ai-lab` → short answer →
      detailed answer → `lab --probe` five-node inventory →
      box-drawing topology map (aria-hidden + `.sr-only` alternative)
      → see-also/funding meta → fused CTA to `/apply/`.
- [x] T04 Author `scripts/og-ai-lab.html` (checked-in generator) and
      render `public/ai-lab/assets/og-ai-lab.png` at 1200×630; alt text
      matches the shipped pixels (PR #53 lesson).
- [x] T05 `public/_headers` — immutable, detach-first stanza for
      `/ai-lab/assets/*`.
- [x] T06 `public/sitemap.xml` — add `/ai-lab/`.
- [x] T07 `public/llms.txt` — add the `/ai-lab/` entry.
- [x] T08 `public/_redirects` — `/lab /ai-lab/ 301` alias.
- [x] T09 Homepage nav — add `> The AI Lab` anchor (delay 0.04s,
      between Apply and Schuylkill Hub); no `src/nav.js` change needed.
- [x] T10 Design verification in a real browser (DevTools): reveal
      animations, topology alignment (block-centered `pre`,
      `width: max-content`), no horizontal overflow at 390/320px
      content widths, `.sr-only` utility present.
- [ ] T11 Verify: `npm run build` + `node scripts/validate.mjs` green;
      FR-009 chunk structure unchanged by the nav edit.
- [ ] T12 Adversarial review of the full branch diff across
      governance/honesty, a11y/SEO, and routing/security/perf; resolve
      findings; re-review.
- [ ] T13 Owner visual approval → open PR → pause (do not merge).
