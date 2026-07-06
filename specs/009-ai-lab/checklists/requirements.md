# 009 — Requirements Checklist

## Functional

- [ ] `/ai-lab/` renders the console page: command line, h1 question,
      short-answer block, detailed-answer prose, five-node inventory
      with status indicators, topology map, see-also/funding meta, and
      the CTA block.
- [ ] The apply CTA resolves to `/apply/`; see-also links resolve to
      `/force-multiplier/` and `/forged/` (all same origin, same tab).
- [ ] The OG image loads from `/ai-lab/assets/og-ai-lab.png` at both
      `/ai-lab` and `/ai-lab/`.
- [ ] `/lab` 301-redirects to `/ai-lab/`.
- [ ] The homepage nav panel shows "The AI Lab" linking to `/ai-lab/`;
      keyboard navigation reaches it (nav.js discovers it dynamically).
- [ ] Page is fully functional with JavaScript disabled (no JS drives
      content; GA4 is the only script and is non-essential).

## SEO / LLM

- [ ] Unique `<title>` ("What Is an AI Lab? — …"), meta description,
      `robots: index, follow`, `canonical = https://oddessentials.ai/ai-lab/`.
- [ ] Open Graph + Twitter tags with a 1200×630 image + alt text that
      describes the shipped pixels.
- [ ] Valid schema.org JSON-LD: WebPage + WebSite + Organization + a
      `DefinedTerm` for "AI lab" tied to the OE Organization; no other
      entity asserted in `sameAs`.
- [ ] `/ai-lab/` present in `sitemap.xml` and `llms.txt`.

## Accessibility (§X)

- [ ] Exactly one `h1`; heading/landmark structure is sensible; the
      hardware inventory is a semantic list.
- [ ] Visible `:focus-visible` indicator on the breadcrumb, both
      in-copy links, and the CTA.
- [ ] `prefers-reduced-motion` disables the entry reveal, the blinking
      cursors, and the status-dot pulse; all content remains visible.
- [ ] The topology `<pre>` is `aria-hidden="true"` and preceded by an
      `.sr-only` text equivalent; decorative frame/scanline convey no
      information.
- [ ] Text meets WCAG AA contrast (green / green-dim / white on pure
      black; no `--green-035` text).
- [ ] Touch target: the `/apply` button is ≥ 44px tall (`--tap-min`).
- [ ] No horizontal overflow at narrow widths (390px / 320px verified).

## Security (§XII)

- [ ] All assets self-hosted; no external runtime script except GA4.
- [ ] Only inline scripts: GA4 bootstrap + JSON-LD (no page IIFE).
- [ ] All links on the page are same-origin and same-tab; if external
      links are added later they MUST use
      `target="_blank" rel="noopener noreferrer"`.

## Honesty (campaign guardrails)

- [ ] Every hardware/funding claim traces to the owner-provided copy;
      no invented specs, counts, or capabilities.
- [ ] The generic definition (short answer / DefinedTerm) is separated
      from Odd-Essentials-specific claims.
- [ ] Names only Odd Essentials; no partner identity asserted.
- [ ] `og:image:alt` describes the actual rendered card.

## Governance (§IX / §XI)

- [ ] Page registered in the §II Campaign Page Exemption table
      (constitution v1.3.2).
- [ ] `node scripts/validate.mjs` passes; `npm run build` succeeds;
      FR-009 chunk structure unchanged.
- [ ] Delivered via PR (no direct push to `main`); Conventional Commit.
