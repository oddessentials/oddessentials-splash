# **OddEssentials — ASCII Cube Splash**

An immersive ASCII-driven splash experience for **oddessentials.ai**, built with **Three.js**, custom shaders, and high-resolution ASCII SVG textures.

Production workflow includes:

* **Vite** optimized build (hashed assets)
* **javascript-obfuscator** (domain-locked)
* **SVGO** (SVG optimization)
* **GitHub Actions** CI/CD
* **semantic-release** (automated versioning + changelog)
* **Discord release notifications**
* **Cloudflare Pages API deploy** (CI-managed hosting)

This ensures every deployment is **versioned, cache-busted, and automated**.

---

# 🚀 Deployment Pipeline (High-Level)

Cloudflare Pages never builds from your repo — it receives **prebuilt artifacts** from CI.

---

# 🧱 Tech Stack

* **Vite 7** (bundler, dev server, hashed output)
* **Three.js** (WebGL + postprocessing)
* **Custom GLSL shaders** (ASCII blending, transitions, effects)
* **javascript-obfuscator** with **domain lock**
* **SVGO 4** for texture compression
* **Cloudflare Pages** (static hosting)
* **GitHub Actions** (CI/CD)
* **semantic-release** (auto versioning/releases)
* **Discord Webhooks** (release notifications)

---

# 🛠️ Scripts

### Script Behavior

### **`npm run dev`**

* Starts Vite dev server
* Sourcemaps, readable code
* No obfuscation, no domain lock
* Use for local development

### **`npm run build`**

1. Optimize SVGs
2. Build with Vite
3. Hash assets for cache-busting
4. Obfuscate app chunk

Output: `dist/`

### **`npm run preview`**

Local preview of production build.

---

# 🔒 Obfuscation & Domain Lock

`obfuscate.mjs`:

* Applies heavy obfuscation (control flow flattening, dead code injection, string array encoding)
* Locks execution to:

```json
["oddessentials.ai", "www.oddessentials.ai"]
```

---

# 🖼️ SVG Optimization (SVGO)

Your ASCII textures are large (~300 KB each), so:

* Comments, metadata, and unnecessary elements are removed
* `viewBox` is preserved to avoid scaling bugs

Run manually:

```bash
npm run build:svgo
```

---

# 🌐 Cloudflare Pages (CI-Driven)

Cloudflare Pages is configured in **Direct Upload** mode.
You do **not** attach a GitHub repo to Cloudflare.

---

# ⚡ Performance Notes

* Heavy vendor chunk (`three.js`) cached forever due to hashing
* App chunk (your logic) is small + obfuscated
* ASCII textures preload early:

```html
<link rel="preload" as="image" href="/img/ascii-01.svg" />
...
```

* Loading screen stays up until:

  * WebGL initializes
  * First texture loads
  * Shaders are ready

You now have **progressive texture loading**, so the cube appears sooner.

---

# 🧪 Local Development

```bash
npm install
npm run dev
```

Visit:
[http://localhost:5173/](http://localhost:5173/)

---

# 📦 Production Build

```bash
npm run build
```

Result is fully optimized + obfuscated in `dist/`.

---

# 🤖 CI/CD with semantic-release

No manual versioning or deployment needed.

---

# 📜 Constitution

This project is governed by a formal constitution at [`.specify/memory/constitution.md`](.specify/memory/constitution.md).

The constitution defines **non-negotiable** rules across 12 domains: deterministic builds, terminal aesthetic design language, animation performance, WebGL rendering standards, resource lifecycle, bundle budgets, device-adaptive rendering, code organization, CI/CD, accessibility, feature governance, and security.

All features follow the **specify lifecycle**: Constitution Check -> Spec -> Clarify -> Plan -> Tasks -> Implementation -> Checklist. No phase may be skipped.

---

# ⭐ Future Enhancements

* Deep shader optimizations
* More transitions / ASCII variations
* Additional splash sequences

---

* Add shields/badges
* Add an animated demo screenshot
* Add full instructions for contributors

---

# 📥 Incubation Application (/apply)

A staged, six-step application at **https://oddessentials.ai/apply/** for operators, businesses, and founders. Filters for AI-ready public presence, AI-native products, agent workflows, and structured systems.

## Architecture

- **`apply/index.html`** — real static HTML (second Vite entry). Every question exists in markup, so the page is fully crawlable by Google and AI crawlers. No Three.js on this page.
- **`src/apply.js` + `src/apply.css`** — progressive enhancement: 6-step wizard, lane-based branching, inline on-blur validation (`aria-invalid` + `role="alert"` summaries), localStorage drafts (14-day expiry), GA4 events, Turnstile, humanized review step with per-section edit.
- **`functions/incubate-submit.js`** — Cloudflare Pages Function. **Persist-first**: validate → Turnstile → rate limit (5/IP/hr) → INSERT into D1 → then Resend emails. Email failure sets `status='notification_failed'`; the submission is never lost and the applicant still gets success + reference ID.
- **`functions/schema.sql`** — D1 schema (`oe-incubation` database, binding `DB` in `wrangler.toml`).

## Email

Via Resend (`RESEND_API_KEY` Pages secret):
1. **Internal notification** to `TO_EMAIL` (default hello@oddessentials.ai) with the full submission.
2. **Applicant receipt** — reference ID + what happens next only. No payload echo (submissions may contain confidential ideas).

## Abuse protection

Honeypot (`company_url`), Cloudflare Turnstile (site key in `apply/index.html` meta `turnstile-sitekey`; localhost uses the always-pass test key), per-IP-hash rate limiting via D1, 64KB payload cap, per-field length caps, origin allowlist, server-side validation.

## Operations

```bash
# Read submissions
npx wrangler d1 execute oe-incubation --remote --command "SELECT id, created_at, name, email, lane, status FROM submissions ORDER BY created_at DESC LIMIT 20"

# Full payload for one application
npx wrangler d1 execute oe-incubation --remote --command "SELECT payload FROM submissions WHERE id='OE-XXXXX'"

# Check for failed notifications (submission safe in D1, email did not send)
npx wrangler d1 execute oe-incubation --remote --command "SELECT id, created_at, email FROM submissions WHERE status='notification_failed'"

# Secrets
npx wrangler pages secret put RESEND_API_KEY --project-name=oddessentials-splash
npx wrangler pages secret put TURNSTILE_SECRET_KEY --project-name=oddessentials-splash
```

## Local end-to-end test

```bash
npm run build
npx wrangler pages dev dist
# → http://127.0.0.1:8788/apply — submits against a LOCAL D1 copy; Turnstile uses test keys; no real email.
npx wrangler d1 execute oe-incubation --local --command "SELECT * FROM submissions"
```

GA4 events (`G-P3YPFPDG49`): `incubation_form_opened`, `incubation_lane_selected`, `incubation_form_step_view`/`_completed`, `incubation_form_submit_attempt`/`_submitted`/`_error`.
