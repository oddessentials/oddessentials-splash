# 009 — Contracts

**N/A — no runtime API contracts.**

This feature is a single static HTML page plus one anchor in the
existing homepage nav markup. It defines no endpoints, message shapes,
or cross-module events. Its outbound integrations are same-origin
navigations to existing routes (`/apply/`, `/force-multiplier/`,
`/forged/`, `/`), whose contracts are owned by those features. The nav
anchor participates in `nav.js`'s existing dynamic `.nav-link`
discovery — no new event or state contract. GA4 uses the site-wide
measurement ID already governed by §XII.
