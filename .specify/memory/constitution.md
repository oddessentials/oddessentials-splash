<!--
  ============================================================
  SYNC IMPACT REPORT
  ============================================================
  Version change: 1.4.1 -> 1.5.0
  Bump rationale: MINOR — closed three governance gaps and authored
                  the long-referenced CLAUDE.md. Gap #1 is a code fix;
                  gaps #2 and #8 are corrected by fixing THIS document
                  to match hand-tuned, shipped code (never the reverse):
                    - §V (Gap #1): the cleanup path now calls
                      `renderer.forceContextLoss()` after `dispose()` to
                      hand the WebGL context back to the GPU. Safe
                      against bfcache back-navigation — the page already
                      tears down on pagehide and restores via the
                      pageshow/e.persisted fallback.
                    - §III (Gap #2) interactive-motion spring constants:
                      the quoted continuous-time ranges (stiffness
                      0.05-0.15, damping 0.95-0.99) never matched the
                      implementation. The splash uses a per-frame
                      velocity integrator tuned to spring 0.2 / damping
                      0.85 (responsive, lightly-damped drag). §III now
                      states those per-frame coefficients. (Code
                      unchanged.)
                    - §II (Gap #8) monospace rule: the golden-ratio φ
                      equations baked into a WebGL canvas texture render
                      in serif (scientific-typesetting convention). A
                      narrow WebGL-texture exemption is now documented,
                      confined to the GL scene like the lighting hues,
                      never DOM. (Visual unchanged.)
                  CLAUDE.md — referenced by this report's history, the
                  Expert Review Panel file list, and Gap #9, but absent
                  from the repository — is authored this cycle.

  Prior change (1.4.0 -> 1.4.1):
  Bump rationale: PATCH — Clarified §XII: platform-edge-injected
                  telemetry (Cloudflare Web Analytics on Pages) is
                  permitted in the served CSP; it is not application
                  source and is not subject to the self-hosting rule.
                  Discovered during PR #57's production verification —
                  the beacon is injected at the edge, so it is
                  invisible in source and local wrangler dev.

  Prior change (1.3.2 -> 1.4.0):
  Bump rationale: MINOR — §VI's HTML budget was materially changed
                  (30 KB -> 40 KB, now explicitly covering every Vite
                  HTML entry; the original figure predates the
                  /apply/ entry, which builds to ~31 KB). Two further
                  guidance updates ride along: §VI budgets are now
                  CI-ENFORCED (scripts/validate.mjs asserts vendor/
                  app-chunk/HTML/texture sizes after every build), and
                  the §II Campaign Page Exemption registry is now
                  MECHANICALLY enforced (validate.mjs fails on a
                  public/<slug>/ page missing from the table, a table
                  row with no page, or a registered page violating the
                  universal §X/§XII/SEO invariants — including social
                  images that do not resolve, the PR #53 bug class).

  Gap resolutions:
    - Known Governance Gap #3 (bundle budgets not CI-enforced)
      -> RESOLVED: validate.mjs budget assertions.
    - Known Governance Gap #4 (SVGO not chained into build)
      -> RESOLVED: `build` now runs build:svgo first (verified
         idempotent, so the release determinism gate is unaffected);
         textures re-optimized under the current config (~10%
         smaller).

  Prior change (1.3.1 -> 1.3.2): PATCH — registered /ai-lab/ as the
                  third Campaign Page Exemption registrant.
  Prior change (1.3.0 -> 1.3.1): PATCH — registered /force-multiplier/
                  as the second registrant.
  Prior change (1.2.1 -> 1.3.0): MINOR — introduced the Campaign Page
                  Exemption subsection.

  Modified principles:
    - II. Terminal Aesthetic Design Language
          -> Exemption subsection: noted the registry is now
             mechanically enforced by scripts/validate.mjs.
    - VI. Bundle & Asset Budgets
          -> HTML budget 30 KB -> 40 KB per Vite HTML entry;
             budgets now CI-enforced (SHOULD -> IS).

  Added sections: None

  Migration: None required — dist/apply/index.html (~31 KB) becomes
             compliant under the clarified budget; all other budgets
             were already met with headroom.

  Templates requiring updates:
    - .specify/templates/*  ✅ no update needed (generic, per-feature)
    - CLAUDE.md             ✅ no update needed (project structure accurate)
    - README.md             ✅ resolved — README already carries a
                            "Constitution" section linking here, and
                            its Scripts section now matches the
                            svgo-chained build verbatim.

  Follow-up TODOs (as of 1.5.0): see Known Governance Gaps — gaps 5,
                  6, 7 remain (gap 5, no test framework, is explicitly
                  deferred).
  ============================================================
-->

# OddEssentials Splash Constitution

## Core Principles

### I. Deterministic Pipeline Integrity

- Build pipelines MUST be fully deterministic. Identical source
  inputs MUST produce byte-for-byte identical build outputs.
- `javascript-obfuscator` MUST use a fixed `seed` parameter
  (commit-SHA-derived or a project constant; currently `0x0DD`)
  to eliminate randomized transforms in control-flow flattening,
  dead-code injection, and string-array encoding.
- Every build stage MUST be independently verifiable for
  determinism:
  - **SVGO**: Deterministic (multipass, fixed plugin set).
  - **Vite / Terser**: Deterministic (fixed config, no
    timestamp injection, 3-pass compression, `drop_console:
    true`, `drop_debugger: true`).
  - **Obfuscation**: Requires the `seed` parameter fix above.
    `deadCodeInjectionThreshold` MUST NOT exceed 0.2.
    `selfDefending: true`, `disableConsoleOutput: true`.
- CI MUST use `npm ci` (not `npm install`) for deterministic
  dependency resolution from the lockfile.
- CI SHOULD include a determinism verification gate: build
  twice from the same commit and assert identical output.
- Build stages MUST execute in strict sequential order with
  fail-fast behavior: `svgo` -> `vite build` -> `obfuscate`.
- Obfuscation MUST target only the application chunk, never
  vendor dependencies. The vendor chunk contains Three.js core
  and approved post-processing passes only.
- Manual chunks: `vendor` and `app`.
- `sourcemap: false` in production builds.

### II. Terminal Aesthetic Design Language

- ALL UI elements MUST conform to the terminal design
  language. Every element MUST look like it belongs in a
  hardware terminal or console. No exceptions.

#### Color Palette

The color palette is strictly limited to these CSS variables.
No additions without constitutional amendment:

| Token | Value | Role |
|-------|-------|------|
| `--green` | `#00ff00` | Primary accent |
| `--green-dim` | `#00cc00` | Secondary accent |
| `--green-glow` | `rgba(0, 255, 0, 0.6)` | Glow effects |
| `--green-subtle` | `rgba(0, 255, 0, 0.08)` | Subtle backgrounds |
| `--white` | `#e0e0e0` | Primary text |
| `--white-bright` | `#ffffff` | Emphasis text |
| `--bg-panel` | `rgba(0, 0, 0, 0.88)` | Panel backgrounds |
| `--border` | `rgba(0, 255, 0, 0.25)` | Default borders |
| `--border-hover` | `rgba(0, 255, 0, 0.7)` | Active borders |
| Background | `#000000` | Pure black base |

- **Color hierarchy rule**: Text and element visibility MUST
  use opacity variations on `--white` and `--green` base
  colors. NO new hues in DOM UI elements.
- Accent colors (cyan `0x00ffff`, magenta `0xff00ff`) are
  allowed ONLY in WebGL lighting. They MUST NOT appear in DOM
  UI elements.

#### Typography

- `--font-mono`: `'Courier New', 'Fira Code', 'Cascadia Code',
  Consolas, monospace`
- Monospace is the ONLY allowed font family across all UI
  surfaces. No proportional or decorative fonts.
- **WebGL texture exemption**: canvas textures composited into the
  WebGL scene are not DOM UI surfaces. Mathematical notation baked
  into such a texture — the golden-ratio φ equations drifting in the
  particle field (`makeGoldenCanvas` in `src/main.js`) — MAY use a
  serif face, following scientific-typesetting convention. This is
  the sole exemption to the monospace rule; like the WebGL lighting
  hues it is confined to the GL scene and MUST NOT appear in any DOM
  UI element.
- No `@font-face` declarations, no external webfonts. Enforced
  in CI via grep for `@font-face`, `fonts.googleapis.com`,
  `fonts.gstatic.com`.
- Typography scale:
  - **XS**: 9-10px (labels, captions, ASCII art)
  - **SM**: 11-12px (secondary text, mobile body)
  - **MD**: 13-14px (body text, links)
  - **LG**: 16-18px (headings, prominent text)
  - **XL**: 20-24px (hero text, large icons)
- Section labels MUST be uppercase with wide letter-spacing
  (2px) to evoke terminal header aesthetics.

#### Easing Tokens

| Token | Value | Usage |
|-------|-------|-------|
| `--elastic-ease-out` | `linear(0, 0.2178 4.15%, 0.4487 8.52%, 0.7111 13.36%, 0.8557 16.42%, 0.9705 19.93%, 1.0294 22.42%, 1.0722 25.34%, 1.0936 27.46%, 1.1 30.08%, 1.0918 32.52%, 1.0676 36.18%, 1.0188 43.34%, 0.998 50.28%, 1.0042 59.04%, 1.0052 68.7%, 1.0014 83.82%, 1)` | Entry animations (overshoots to 1.1 at ~30%, settles by ~84%) |
| `--smooth-ease` | `cubic-bezier(.32, .72, 0, 1)` | State changes (aggressive ease-out) |

#### CSS Architecture

- Plain CSS only. No preprocessors (SCSS, PostCSS, etc.), no
  CSS Modules, no Tailwind, no CSS-in-JS.
- Two-tier architecture:
  1. **Critical inline CSS** in `index.html <style>`: custom
     properties, reset, body, canvas, loading screen, FOUC
     guards.
  2. **Extracted CSS** in `src/styles.css`: nav panel, keyboard
     legend, focus indicators, responsive breakpoints, reduced
     motion overrides, `.sr-only` utility.
- CSS imported via `import './styles.css'` in `main.js` (Vite
  CSS injection).

#### UI Element Rules

- Buttons MUST be styled as `[ LABEL ]` or bordered ASCII
  blocks. Lists MUST use monospace bullets (>, -, *).
  Dividers MUST use box-drawing characters
  (-, |, +, or Unicode: ─, │, ┌, ┐, └, ┘, ├, ┤).
- ASCII art is the primary visual communication language.
  No image-based icons. Decorative elements MUST use
  ASCII/Unicode characters.
- Loading states MUST be terminal-themed: ASCII progress bars
  `[████░░░░░░]`, spinner characters, or green text on black.
  No circular spinners, no Material Design patterns.
- SVG textures MUST maintain the character-art aesthetic. No
  photographic or realistic imagery. No gradients within
  textures.

#### Campaign Page Exemption (Static Co-Brand Landing Pages)

- A **static co-brand campaign page** is a self-contained HTML page
  served as a static passthrough from `public/<slug>/` — NOT a Vite
  entry, importing no application or vendor JavaScript, and rendering
  no WebGL. It exists to carry a marketing campaign whose visual
  language is intentionally *not* the terminal splash (e.g. a co-brand
  page fusing a partner's design system with Odd Essentials').
- Such pages are **EXEMPT** from the principles that govern the splash
  application and its build machinery, because that machinery does not
  apply to them:
  - **§II Terminal Aesthetic** — the palette lock, monospace-only
    typography, `@font-face`/webfont ban, ASCII-only imagery, and
    no-gradient rules. A campaign page MAY use self-hosted webfonts,
    photographic imagery, gradients, and additional brand colors.
  - **§I Deterministic Pipeline / chunking / obfuscation** and **§VI
    Bundle & Asset Budgets** — the page is not built, chunked, or
    obfuscated by Vite; FR-009 and the budgets do not apply to it.
  - **§IV WebGL Rendering Standards** — no WebGL is present.
- Such pages **REMAIN fully bound** to the universal requirements:
  - **§X Accessibility & Responsiveness** — WCAG 2.2 AA, visible focus
    indicators, keyboard reachability, and full
    `prefers-reduced-motion` support (all non-essential animation
    disabled).
  - **§XII Security** — all assets self-hosted; **no external runtime
    scripts except the GA4 `gtag.js`**; the only permitted inline
    scripts are (1) a single self-contained initialization/animation
    IIFE, (2) the GA4 bootstrap, and (3) JSON-LD structured data; all
    external links use `target="_blank" rel="noopener noreferrer"`.
  - **SEO head matter** — a unique `<title>`, meta description,
    `robots`, `canonical`, Open Graph / Twitter tags, and schema.org
    JSON-LD; the route is added to `sitemap.xml` and `llms.txt`.
- Each exempt page MUST be **listed below** — route, purpose, and the
  partner design system it carries — so every exemption is a reviewed
  decision (the GLASS_ALLOWLIST discipline), never a quiet reliance on
  the fact that `scripts/validate.mjs` scopes its webfont /
  `backdrop-filter` lints to `src/*.css` and the two Vite HTML entries
  only. Since v1.4.0 this registry is **mechanically enforced**:
  `validate.mjs` fails CI when a `public/<slug>/index.html` exists
  without a row here (or vice versa), and lints every registered page's
  universal invariants — SEO head matter, GA4-only external scripts,
  `noopener noreferrer` external links, resolving social images, and an
  immutable `_headers` stanza for its assets. Registration remains a
  reviewed decision; the lint only makes drift impossible:

  | Route | Purpose | Design systems |
  |-------|---------|----------------|
  | `/forged/` | "Forged at the Lab" — Schuylkill Hub as the incubator's flagship shipped case study, leading to `/apply/`. | Schuylkill Hub (bone/brass/Fraunces gazette) × Odd Essentials (black/green/monospace terminal) |
  | `/force-multiplier/` | "Force Multiplier" — a dictionary entry defining the term across three senses, resolving to a single call to action (`/apply/`). No partner co-brand; names only Odd Essentials. | Odd Essentials terminal (native) — black/green/monospace. Registered not for a design departure (there is none) but because it is a static `public/<slug>/` passthrough outside the `validate.mjs` lint scope. |
  | `/donate/` | "Buy the Lab a Beer" — a tip jar for the free and open-source tools, resolving to Stripe-hosted checkout. One-time only. No partner co-brand; names only Odd Essentials. | Odd Essentials terminal chrome (black/green/monospace) PLUS per-tier illustrations in amber/cream (`#e39a22`, `#b8761a`, `#fbf3e2`) — a real §II palette and image-icon departure, which this exemption permits. The same artwork is the product image on each Stripe checkout page, so the hand-off from page to payment is visually continuous. |
  | `/ai-lab/` | "What Is an AI Lab?" — a system console defining the AI lab (short + detailed answer) and inventorying the lab's five hardware nodes, resolving to a single call to action (`/apply/`). No partner co-brand; names only Odd Essentials. | Odd Essentials terminal (native) — black/green/monospace. Registered not for a design departure (there is none) but because it is a static `public/<slug>/` passthrough outside the `validate.mjs` lint scope. |
  | `/game-servers/` | "Give your server a home beyond the game." — a front door for Muninn (Valheim), Skylark (Palworld) and Magpie (RuneScape: Dragonwilds), the lab's three free, MIT-licensed game-server dashboards. Resolves outward to each project site and repository rather than to `/apply/`, which appears once as a secondary line. No partner co-brand; names only Odd Essentials. | Odd Essentials voice and monospace typography throughout, over a per-extension accent system carried from the committed share card — gold (`#d9ab4a`), blue (`#4fb3e8`) and teal (`#3fc9b0`) on a plum-to-navy field (`#16131c` → `#0d1120`) with cream body text (`#ece5d3`). A real §II palette and imagery departure, which this exemption permits: the page also carries vector wordmarks extracted from the share card in place of a display webfont, a Cycles-rendered atmospheric plate behind the hero, and product screenshots of the three dashboards. |
  | `/ai-slop/` | "From slop to solid." — a rescue service for people whose AI-generated or vibe-coded apps have become unmaintainable: symptoms, a triage → stabilise → ship process, an example diff and FAQ, resolving to a single call to action (`/apply/?lane=ai-slop`, which preselects the `ai-slop` lane). Carries its own wordmark ("sloppy.") with Odd Essentials named as the provider. | A standalone editorial system with no terminal chrome: warm paper (`#f4f1ea`) and ink (`#15140f`) with one vermilion accent (`#e2461f`), a full dark-mode token set, and self-hosted Fraunces (display serif) + Hanken Grotesk (text) webfonts. The hero carries a deliberately garish "AI slop" mock (purple-pink gradient, novelty fonts, emoji) that tidies itself once on load — a real §II palette, typography and gradient departure, which this exemption permits. |
  | `/ai-alchemy/` | "Shit into gold." — the games counterpart to `/ai-slop/`, aimed at gamers with an idea and aspiring or indie game studios: raw AI output as base matter, a four-stage "Great Work" process (nigredo / albedo / citrinitas / rubedo), proof from the lab's own game work (`/game-servers/`, Agent Guild: World), resolving to a single call to action (`/apply/?lane=ai-alchemy`, which preselects the `ai-alchemy` lane). Names only Odd Essentials. | A standalone arcane-alchemy system with no terminal chrome: void black (`#070609`) with parchment text (`#efe6d2`), gold-leaf gradients (`#9a6a22` → `#fff4c9`), an umber base-matter tone (`#8d6440`) and a faint violet glow (`#6c4cff`); self-hosted Cormorant (display), Cinzel (inscriptional caps) and Hanken Grotesk (text) webfonts (all OFL); an SVG transmutation circle with CSS-rotated rings and a 2D-canvas particle field (no WebGL) that pauses offscreen and is replaced by a still frame under `prefers-reduced-motion`; and a static SVG film-grain overlay. A real §II palette, typography, gradient and imagery departure, which this exemption permits. |
  | `/ai-911/` | "When AI breaks, we run toward it." — The Silicon Cross, an emergency-response service for AI systems failing in production (runaway agents, leaked keys, cost explosions, liability, prompt injection, outages): a P0–P3 triage board, a contain → stabilise → diagnose → prevent protocol, resolving to a single call to action (`/apply/?lane=ai-911`, which preselects the `ai-911` lane and its severity field) plus a `mailto:` fallback. Names only Odd Essentials, and carries a visible disclaimer that it is not for life-safety emergencies and not affiliated with the Red Cross. | A standalone incident-console system with no terminal chrome: graphite (`#08090b`) with silver chrome text, a monitor-green signal (`#3dfc9a`) and triage colours (alarm `#ff4a3d`, amber `#ffb020`, cyan `#4cc9f0`); self-hosted Archivo (condensed display, width axis), JetBrains Mono (readouts) and Hanken Grotesk (text) webfonts (all OFL); a 2D-canvas patient-monitor trace (no WebGL) that is shocked from an alarm rhythm into a steady one, pauses offscreen and is a still stable frame under `prefers-reduced-motion`. The "Silicon Cross" mark is a silver pin-edged die cut into a cross on dark — deliberately never red-on-white, so it cannot read as the protected Red Cross emblem (18 U.S.C. § 706). A real §II palette, typography and imagery departure, which this exemption permits. |
  | `/vote/` | "Pick one." — a one-tap poll across the three AI campaign pages (`/ai-slop/`, `/ai-alchemy/`, `/ai-911/`), linked from one social post per platform (`?src=x|youtube|facebook|instagram|linkedin`). Three full-bleed ballot buttons and nothing else; after a vote the pick locks (localStorage) and links to its page. Votes are emailed via `functions/vote-submit.js` (no database; one email per IP hash per hour via the edge cache) and counted in GA4 (`ai_vote`). Names only Odd Essentials. | No system of its own: each button wears its candidate page's exemption verbatim — `/ai-slop/` paper, ink and vermilion in Fraunces; `/ai-alchemy/` void, parchment and gold leaf in Cormorant with its transmutation sigil; `/ai-911/` graphite, silver and monitor green in Archivo with its heartbeat trace — on a black bar in Hanken Grotesk. Fonts are referenced from those pages' immutable `assets/` rather than copied. Scales by container queries from watch-size to ultrawide. |

### III. Animation & Performance Excellence

- Runtime MUST maintain 60 FPS sustained on desktop targets
  and 60 FPS on mobile with graceful degradation to a 30 FPS
  minimum floor.
- CSS animations MUST only modify compositor-friendly
  properties: `transform` and `opacity`.
  FORBIDDEN in animations: `width`, `height`, `top`, `left`,
  `margin`, `padding`, `backdrop-filter`, `filter` (on large
  elements), `border-width`.
- `backdrop-filter` is PERMANENTLY BANNED from all CSS rules.
  (Removed in v1.4.1 for causing GPU overdraw on every frame.)
  Enforced in CI via grep across `src/*.css` and `index.html`.
- All animations MUST be time-based (`THREE.Clock`,
  `performance.now()`), never frame-count-based. This ensures
  consistent speed regardless of refresh rate.
- Animation timing MUST follow this hierarchy:
  - **Micro** (50-200ms): hover states, focus transitions,
    button presses.
  - **Small** (200-500ms): panel open/close, element entry,
    icon morphs.
  - **Medium** (500-1500ms): scene transitions, texture
    crossfades, reveal effects.
  - **Large** (1500-4000ms): full-scene reveals, typewriter
    effects, cycle durations.
- Entry animations MUST use the project's custom elastic
  easing (`--elastic-ease-out`), not CSS defaults (`ease`,
  `ease-in-out`, `linear`). Use `--smooth-ease` for state
  changes.
- Staggered animations MUST use a 20-80ms delay increment per
  element with a maximum total stagger duration of 500ms.
- Spring-damped physics MUST be used for all user-driven
  interactive motion. The splash uses a per-frame velocity
  integrator (`vel += (target - current) * spring; vel *= damping;
  rotation += vel`) tuned to `spring` (stiffness) `0.2` and `damping`
  `0.85` — the responsive, lightly-damped drag feel. These are
  per-frame coefficients for that integrator, NOT the continuous-time
  critically-damped constants an earlier draft quoted (stiffness
  0.05-0.15, damping 0.95-0.99), which never matched the
  implementation. Changing these constants MUST be justified by an
  on-device feel review, not a spec number. Linear interpolation is
  forbidden for direct manipulation.

#### Interaction Choreography Constants

| Constant | Value | Purpose |
|----------|-------|---------|
| `CYCLE_DURATION` | 4300ms | Time between texture rotations |
| `TRANSITION_DURATION` | 1500ms | Crossfade blend duration |
| `TYPE_DURATION` | 3000ms | Typewriter reveal total |
| `HOLD_DURATION` | 3000ms | Hold-to-explode threshold |
| `RAPID_SPIN_THRESHOLD` | 0.7 (70%) | Hold progress triggering rapid spin |
| Nav link stagger | 30ms increments | Starting 40ms, max ~490ms |
| Trigger pulse cycle | 3000ms | Infinite `trigger-pulse` keyframe |
| Loading overlay fade | 1200ms | `ease-out` opacity transition |
| Keyboard legend fade | 800ms | `--smooth-ease` opacity |
| Keyboard legend auto-show | 3000ms idle | Desktop only |
| Keyboard legend auto-hide | 8000ms (initial), 5000ms (keypress) | Desktop only |

#### Render Throttling

- When the nav panel is maximized (scene occluded),
  `throttleInterval` MUST be set to 66ms (~15 FPS) to reduce
  GPU load. Reset to 0 (uncapped) when nav closes.

#### Reduced Motion

- When `prefers-reduced-motion: reduce` is active, ALL
  non-essential animations MUST be disabled. CSS transitions
  MUST be reduced to `0.01ms` duration (effectively instant).
  `trigger-pulse` animation MUST be disabled.
  `scrollIntoView` MUST use `behavior: 'instant'`.

### IV. WebGL Rendering Standards

- All rendering MUST flow through the `EffectComposer`
  post-processing pipeline with explicit, documented pass
  ordering: `RenderPass` -> `UnrealBloomPass` (and any future
  passes appended in order).
- Pixel ratio MUST be capped per device tier:
  - Desktop: max 2.0
  - Mobile: max 1.5
- ACES Filmic tone mapping is the default.
- Shader visual effects MUST be uniform-driven and composable.
  No hard-coded visual parameters in GLSL source except
  mathematical constants (pi, phi, etc.). Every tunable value
  MUST be a uniform updated from the animation loop.
- Shader source MUST include inline comments delineating each
  visual effect block (crossfade, reveal, glow, sweep, etc.).
- Textures MUST use progressive loading with a mandatory
  first-paint texture. The first texture MUST load and render
  within 1 second on standard broadband connections.
- Canvas-generated textures MUST be created once at
  initialization, never per-frame.
- Anisotropic filtering MUST be device-adaptive:
  - Desktop: `maxAnisotropy` (typically 16x)
  - Mobile: capped at 4x
- Particle counts MUST be tiered by device capability:
  - Desktop: 600-1000
  - Mobile: 200-400
- The cyan-magenta complementary directional lighting scheme
  is the project's signature visual identity and MUST be
  maintained. New lights may be added but MUST NOT overpower
  or neutralize the complementary pair.
- Ambient light intensity MUST NOT exceed 0.8 to preserve the
  dark terminal mood.

#### Scene Graph Reference

```
Scene (background: 0x000000)
├── AmbientLight (0x404040, intensity: 0.6)
├── DirectionalLight (cyan 0x00ffff, intensity: 1.2)
├── DirectionalLight (magenta 0xff00ff, intensity: 1.0)
├── DirectionalLight (white 0xffffff, intensity: 0.4)
├── Mesh (cube) — BoxGeometry + custom ShaderMaterial
└── Group (particles) — 300-800 Sprites
```

Camera: `PerspectiveCamera(fov: 40, near: 0.1, far: 100)`
at position `(0, 0, 6.5)`.

#### Shader Uniforms Reference

| Uniform | Type | Purpose |
|---------|------|---------|
| `tex1` | sampler2D | Current texture (crossfade source) |
| `tex2` | sampler2D | Next texture (crossfade target) |
| `mixRatio` | float | Crossfade progress 0.0-1.0 |
| `time` | float | Elapsed time from THREE.Clock |
| `reveal` | float | Typewriter reveal progress 0.0-1.0 |
| `holdProgress` | float | Hold-to-explode sweep 0.0-1.0 |
| `globalGreen` | float | Full-green override 0.0 or 1.0 |
| `opacity` | float | Cube opacity for explosion fade |

#### UnrealBloomPass Parameters

| Parameter | Desktop | Mobile |
|-----------|---------|--------|
| strength | 0.9 | 0.6 |
| radius | 0.4 | 0.4 |
| threshold | 0.6 | 0.85 |

### V. Resource Lifecycle & Memory Management

- Every GPU resource allocation (`THREE.Geometry`,
  `THREE.Material`, `THREE.Texture`, render targets, composer
  passes, renderer) MUST have a corresponding `dispose()` call
  in the cleanup function. Code review MUST verify 1:1 mapping
  between allocations and disposals.
- The WebGL context MUST be explicitly released via
  `renderer.forceContextLoss()` during cleanup.
- Event listeners MUST use the `AbortController` signal
  pattern for deterministic batch cleanup. Manual
  `removeEventListener` is discouraged.
- A global initialization guard
  (`window.__OE_ASCII_CUBE_INITED__`) MUST prevent duplicate
  WebGL context creation.
- Cleanup MUST be triggered on `pagehide` and `beforeunload`
  events.
- Scene children MUST be cleared recursively during cleanup.

### VI. Bundle & Asset Budgets

- **Vendor chunk**: MUST NOT exceed 550 KB. MUST contain only
  Three.js core and explicitly approved post-processing
  passes. Additions require architectural review.
- **Application chunk**: MUST NOT exceed 30 KB (pre-obfuscation,
  minified). Raised from 25 KB in v1.2.0 to accommodate the
  chromatic glitch module (006). Obfuscation size overhead MUST
  NOT exceed 500% of the minified size (~6x). This reflects the
  aggressive obfuscation profile (controlFlowFlattening 0.85,
  deadCodeInjection 0.2, stringArray+base64,
  numbersToExpressions, selfDefending).
- **HTML documents**: each Vite HTML entry (`index.html`,
  `apply/index.html`) MUST NOT exceed 40 KB. (Raised from 30 KB
  in v1.4.0 — the original figure predates the `/apply/` entry,
  which builds to ~31 KB.)
- **Individual texture**: MUST NOT exceed 500 KB.
- **Total texture payload**: MUST NOT exceed 2 MB.
- **Total initial payload**: MUST NOT exceed 2.5 MB
  uncompressed.
- Bundle budgets ARE enforced in CI (since v1.4.0):
  `scripts/validate.mjs` asserts the vendor chunk, the obfuscated
  app chunk (30 KB × the 500% overhead cap = 180 KB ceiling), both
  HTML entries, and per-texture/total-texture sizes after every
  build, failing on violation.
- Hashed assets (`/assets/*`) MUST use
  immutable 1-year caching (`max-age=31536000, immutable`).
- HTML MUST always revalidate
  (`max-age=0, must-revalidate`).
- SVG textures MUST pass the SVGO optimization pipeline
  before commit.

### VII. Device-Adaptive Rendering

- Device detection MUST use feature detection as the primary
  signal: touch support (`'ontouchstart' in window`), viewport
  dimensions (`window.innerWidth`), and GPU capabilities where
  available. UA sniffing MAY supplement but MUST NOT be the
  sole determination method.
- Rendering parameters MUST be organized into named
  device-tier presets (e.g., `DESKTOP_PRESET`,
  `MOBILE_PRESET`) rather than scattered conditional values.
- Touch and mouse interactions MUST be unified through shared
  handler patterns producing identical behavior. Pointer events
  SHOULD be preferred where browser support allows.
- Haptic feedback (`navigator.vibrate()`) MUST accompany
  significant state transitions on supported devices with
  graceful fallback (`navigator.vibrate?.()`) on unsupported
  platforms:
  - Nav open: short pulse (15-25ms)
  - Explosion trigger: strong pulse (50-100ms)
  - Hold complete: success pattern `[60, 50, 100]ms`

### VIII. Code Organization & Architecture

- Source files MUST NOT exceed 800 lines. Exceeding this
  threshold triggers a mandatory modularization review with
  the architect identifying extraction candidates.
- Embedded CSS MUST remain in `index.html` until it exceeds
  600 lines, at which point extraction to a dedicated
  stylesheet is mandatory.
- Inline JavaScript in HTML MUST be limited to DOM-ready
  initialization and event binding. No business logic, no
  WebGL code, no shader source in HTML.
- If the application gains a second distinct visual concern
  (sub-page, overlay, or separate WebGL scene),
  modularization into separate source files is mandatory.
- Global state MUST be limited to ES module scope. No
  `window` globals except explicit cross-module guards
  (e.g., `__OE_ASCII_CUBE_INITED__`).
- Animation state MUST be driven exclusively through Three.js
  material uniform values as the single source of truth.
  External variables MUST NOT shadow or duplicate uniform
  state.
- The application MUST have exactly ONE runtime dependency
  (Three.js). Adding any additional runtime dependency
  requires architectural review and constitution amendment.
- No CSS preprocessors, component frameworks, or state
  management libraries SHOULD be added unless the application
  gains user input, routing, or data persistence requirements
  that justify the complexity.
- ES Modules (`"type": "module"`) is the module format. Each
  source file is a side-effect-only script with no exports.
  Third-party imports are exclusively from `three` and
  `three/examples/jsm/postprocessing/*`.

#### Inter-Module Communication

- Modules communicate exclusively through `CustomEvent`
  dispatch on `document`. No shared state objects.

#### Naming Conventions

| Context | Convention | Examples |
|---------|-----------|----------|
| Source files | kebab-case | `main.js`, `nav.js`, `styles.css` |
| CSS classes | BEM-like kebab-case | `.nav-trigger`, `.nav-panel`, `.nav-link-prefix` |
| HTML IDs | camelCase | `navTrigger`, `navPanel` |
| JS functions | camelCase | `openPanel`, `closePanel`, `dispatchNavState` |
| JS constants | UPPER_SNAKE_CASE | `CYCLE_DURATION`, `HOLD_DURATION` |
| CSS custom properties | `--kebab-case` | `--green`, `--font-mono`, `--elastic-ease-out` |
| Boolean variables | `is`/`has`/`can` prefix | `isMobile`, `isExploding`, `hasNavigated` |
| Config files | kebab-case or dot-notation | `vite.config.mts`, `release.config.cjs` |
| State CSS classes | descriptive | `.open`, `.maximized`, `.dip-out`, `.dip-in` |

#### Structural Invariants

These patterns MUST be maintained across all source files:
1. `AbortController` for event cleanup with `{ signal }` on
   all listeners, aborted on `pagehide`.
2. Null guards on all DOM queries (`if (el)` before use).
3. Haptic feedback via `navigator.vibrate?.()` with graceful
   fallback.
4. Transition safety timeouts to prevent stuck state flags.
5. GPU resource disposal with 1:1 allocation-to-dispose ratio.
6. Device-adaptive rendering parameters via presets.
7. Staggered animation delays via inline `transition-delay`.
8. Reduced-motion support on all animated elements.

### IX. CI/CD & Version Control

- CI MUST use full git history (`fetch-depth: 0`) for
  semantic-release commit analysis.
- All commits MUST follow the Conventional Commits
  specification: `feat`, `fix`, `perf`, `chore`, `docs`,
  `refactor`, `test`, `style`, `ci`. Scope is optional but
  encouraged (e.g., `feat(nav): ...`).
- All code changes MUST enter `main` through pull requests.
  Direct pushes to `main` are forbidden.
- Release commits MUST include `[skip ci]` to prevent
  recursive build triggers.
- Deployment MUST be gated by a successful build AND a
  semantic-release version determination. No deploying
  unchanged code or failed builds.
- Build output SHOULD be validated in CI: artifact existence,
  file size budget checks, HTML structure integrity.
- No runtime code MUST be loaded from external domains. All
  JavaScript MUST be self-hosted. No CDN dependencies for
  runtime execution.
- Production builds MUST disable all console output via
  Terser (`drop_console: true`) and the obfuscator
  (`disableConsoleOutput: true`).
- Node.js version: `.nvmrc` specifies Node 20. `engines`
  field requires `>=18.0.0` and `npm >=9.0.0`.
- Deployment target: Cloudflare Pages (Direct Upload mode).

#### CI Enforcement Gates

These automated checks MUST pass in CI:

| Gate | Workflow | Description |
|------|----------|-------------|
| Caching headers | ci.yml, release.yml | `_headers` contains immutable for `/assets/*` |
| `backdrop-filter` ban | ci.yml, release.yml | Grep across `src/*.css` and `index.html` |
| Webfont ban | ci.yml, release.yml | Grep for `@font-face`, font CDN URLs |
| Build determinism | release.yml | Dual-build diff of all referenced assets |
| Post-deploy headers | release.yml | Curl CSS asset to verify immutable caching |

### X. Accessibility & Responsiveness

- WCAG 2.2 AA compliance is the minimum accessibility
  standard for all interactive elements.
- All interactive elements MUST have ARIA labels. Keyboard
  navigation MUST reach all interactive elements.
- Focus indicators MUST be visible: `2px solid var(--green)`,
  offset `2px` (or `-1px` for inline links).
- When `prefers-reduced-motion: reduce` is active, ALL
  non-essential animations MUST be disabled: elastic entries,
  staggered animations, pulsing glows, auto-rotation,
  particle motion. Transitions MUST be reduced to 100ms or
  less.
- Keyboard navigation MUST support:
  - `Tab` / `Shift+Tab`: move between interactive elements
  - `Escape`: close any open panel or modal
  - `Enter` / `Space`: activate focused element
  - Arrow keys: navigate within lists (roving tabindex)
  - `Home` / `End`: jump to first/last in list
- Modifier guard (`!e.ctrlKey && !e.shiftKey && !e.altKey &&
  !e.metaKey`) MUST prevent keyboard handlers from interfering
  with browser shortcuts.
- Three responsive tiers MUST be maintained:
  - **Compact**: <=480px (phones, portrait)
  - **Standard**: 481-1024px (tablets, landscape phones)
  - **Wide**: >1024px (desktop)
- Touch targets MUST be minimum 44x44px per WCAG 2.2 Target
  Size (Level AAA).
- Panel elements MUST use viewport-relative sizing with
  min/max constraints (e.g.,
  `min(MAX_WIDTH, calc(100vw - MARGIN))`).
- Typography MUST follow the strict monospace scale defined
  in Section II.
- Text color hierarchy MUST use opacity variations on
  `--white` and `--green`, not different hues.
- Screen reader support:
  - `.sr-only` utility class for visually hidden content.
  - `aria-live="polite"` + `aria-atomic="true"` regions for
    dynamic announcements.
  - `role` transitions: `navigation` (normal) / `dialog` +
    `aria-modal` (maximized).
- Focus trap MUST be active when panel is in maximized state.

### XI. Feature Governance

- This constitution is the single source of truth for
  architectural decisions.
- Constitution amendments require multi-expert review and
  follow the governance versioning policy below.
- Hidden gestures and easter eggs are acceptable but MUST NOT
  gate critical functionality. The primary experience MUST be
  complete without knowledge of hidden interactions.
- The HTML document MUST function as a minimal experience if
  all JavaScript fails. Navigation links MUST be accessible
  without JavaScript. WebGL failure MUST NOT prevent access
  to DOM-based content.

### XII. Security

- Domain-locked obfuscation is a code-protection measure, not
  a security boundary. The threat model is anti-casual-copying,
  not defense against determined attackers. This distinction
  MUST be documented.
- Domain lock targets: `oddessentials.ai` and
  `www.oddessentials.ai`.
- No external runtime scripts by default. All application
  JavaScript MUST be self-hosted. The only permitted external
  runtime script is Google Analytics 4 via `googletagmanager.com`
  (`gtag.js`), using measurement ID `G-P3YPFPDG49`, loaded
  async from `index.html`. No other third-party analytics,
  trackers, or tag managers are permitted without a constitution
  amendment. Clarification (v1.4.1): telemetry the hosting
  platform itself edge-injects (Cloudflare Web Analytics'
  `static.cloudflareinsights.com` beacon on Pages) rides with the
  host and is allowed in the served CSP; it is not source code
  and is not subject to the self-hosting rule.
- Code MUST be CSP-friendly. No inline scripts except:
  (1) the minimal DOM-initialization IIFE in `index.html`,
  (2) the GA4 `gtag('config', …)` bootstrap in `index.html`,
  (3) JSON-LD structured data (`<script type="application/ld+json">`)
  in `index.html` for SEO Organization schema.
- Obfuscation settings MUST enforce these limits:
  - `deadCodeInjection` threshold: <=0.2
  - Total obfuscation size overhead: <=500% of minified size
- `selfDefending` may be enabled but the team MUST acknowledge
  it prevents production debugging. If error monitoring is
  added in the future, this setting MUST be reconsidered.
- All external links MUST use `target="_blank"` with
  `rel="noopener noreferrer"` — except hosted-checkout destinations, which
  MUST navigate in the same tab (a new tab strands the post-payment redirect,
  and same-tab navigation creates no opener). Allowlisted in `validate.mjs`.
- Environment secrets (API tokens, webhook URLs) MUST be
  managed via GitHub Actions secrets, never committed to the
  repository. `.gitignore` MUST exclude `.env*` files.

## Expert Review Panel

This constitution was derived from comprehensive codebase
reviews conducted by specialist agent panels.

### Initial Review (v1.0.0, 2026-03-02)

| Role | Scope |
|------|-------|
| **WebGL Visualization Expert** | Rendering pipeline, shaders, textures, particles, animation loop, resource lifecycle |
| **UI Performance Expert** | Bundle strategy, build determinism, runtime optimization, caching, memory management |
| **Software Architect** | Code organization, CI/CD, dependencies, versioning, governance, security, testing |
| **UX Lead** | Terminal aesthetic, interaction design, animation choreography, typography, responsive design, accessibility |
| **Devil's Advocate Reviewer** | Risk identification, assumption challenging, contradiction finding, guardrail stress-testing |

### Deep Analysis Review (v1.1.0, 2026-03-03)

| Role | Scope |
|------|-------|
| **Frontend Systems Architect** | Architecture patterns, structural invariants, module boundaries, build pipeline, inter-module communication |
| **Design Systems Engineer** | Canonical design tokens, color palette extraction, typography scale, easing tokens, z-index scale, CSS architecture |
| **WebGL Graphics Engineer** | Scene graph, shader uniforms, animation constants, particle system, interaction choreography, performance constraints |
| **Codebase Standards Auditor** | Naming conventions, CI enforcement, accessibility patterns, error handling, dependency management, security practices |
| **Specification Governance Lead** | Constitution compliance audit, governance gap identification, specification framework analysis, template system review |

All reviewers analyzed the full codebase (`src/main.js`,
`src/nav.js`, `src/keyboard.js`, `src/styles.css`,
`index.html`, `vite.config.mts`, `obfuscate.mjs`,
`svgo.config.cjs`, `release.config.cjs`, `package.json`,
`.github/workflows/*`, `public/_headers`,
`.specify/templates/*`, `.specify/memory/*`, `CLAUDE.md`)
and reached consensus on all principles above.

## Known Governance Gaps

The following gaps between constitutional rules and actual
codebase implementation were identified during the v1.1.0
deep analysis review.

| # | Gap | Constitution Ref | Severity | Status |
|---|-----|-----------------|----------|--------|
| ~~1~~ | ~~`renderer.forceContextLoss()` missing from cleanup~~ | ~~§V~~ | ~~HIGH~~ | Resolved (v1.5.0) — cleanup now calls `renderer.forceContextLoss()` after `dispose()`; bfcache-safe (pagehide teardown + pageshow/e.persisted fallback) |
| ~~2~~ | ~~Spring physics values (stiffness: 0.2, damping: 0.85) exceed constitution ranges (0.05-0.15, 0.95-0.99)~~ | ~~§III~~ | ~~MEDIUM~~ | Resolved (v1.5.0) — §III corrected to the shipped per-frame coefficients (0.2 / 0.85); code unchanged (matching the doc would degrade the tuned drag feel) |
| ~~3~~ | ~~Bundle size budgets not CI-enforced~~ | ~~§VI~~ | ~~LOW~~ | Resolved (v1.4.0) — `scripts/validate.mjs` budget assertions |
| ~~4~~ | ~~SVGO not chained into main `build` script~~ | ~~§I~~ | ~~MEDIUM~~ | Resolved (v1.4.0) — `build` runs `build:svgo` first (idempotent) |
| ~~8~~ | ~~Golden ratio canvas font uses Times New Roman serif instead of monospace~~ | ~~§II~~ | ~~LOW~~ | Resolved (v1.5.0) — documented as an intentional WebGL-texture exemption in §II; visual unchanged (serif follows scientific-typesetting convention) |
| ~~9~~ | ~~CLAUDE.md project structure~~ | ~~§XI~~ | ~~N/A~~ | Resolved (v1.5.0) — CLAUDE.md authored and committed this cycle (previously referenced but absent + `.gitignore`-excluded) |

## Governance

- This constitution supersedes all other development
  practices. When an implementation conflicts with a
  constitutional principle, the constitution prevails.
- **Amendment procedure**: Proposed changes MUST be documented
  as a pull request modifying this file. The PR MUST include
  rationale, impacted principles, and a migration plan for
  any existing code that would be non-compliant. Multi-expert
  review is required before merge.
- **Versioning policy**: The constitution version follows
  semantic versioning:
  - **MAJOR**: Backward-incompatible governance changes,
    principle removals, or fundamental redefinitions.
  - **MINOR**: New principles added or existing guidance
    materially expanded.
  - **PATCH**: Clarifications, wording improvements, typo
    fixes, non-semantic refinements.
- **Compliance review**: All pull requests and code reviews
  MUST verify compliance with applicable principles.

- **Runtime guidance**: Use `.specify/memory/constitution.md`
  (this file) as the authoritative reference during
  development. Agent-specific guidance files generated from
  this constitution are derivative and MUST stay in sync.

**Version**: 2.0.0 | **Ratified**: 2026-03-02 | **Last Amended**: 2026-09-25
