/**
 * Validation suite — single source of truth for CI and local git hooks.
 *
 * Runs the same assertions as .github/workflows/ci.yml (which calls this
 * script), so a passing local run means a passing CI validate job.
 *
 *   node scripts/validate.mjs              # all checks (requires dist/ from `npm run build`)
 *   node scripts/validate.mjs --lint-only  # source lints only, no build needed (pre-commit)
 *
 * Checks:
 *   FR-009  dist/index.html chunk structure (1 obfuscated app chunk + 1 vendor chunk)
 *   SC-008  _headers immutable caching for /assets/*
 *   §VI     bundle & asset budgets (vendor/app chunks, HTML entries, textures)
 *   LINT    backdrop-filter ban with scoped allowlist (src CSS; inline <style>
 *           in HTML entries stays a blanket ban) — see GLASS_ALLOWLIST
 *   LINT    webfont ban (src CSS + HTML entries)
 *   LINT    favicon references — every /img/favicons/* path referenced in the
 *           HTML entries, manifest.json, or _redirects must exist in public/
 *   LINT    campaign pages — every public/<slug>/index.html must be registered
 *           in the constitution's §II exemption table (and vice versa) and
 *           keep the universal invariants: SEO head matter, GA4-only external
 *           scripts, noopener/noreferrer external links, resolving social
 *           images, an immutable _headers stanza for its assets, and
 *           discoverability (its route present in sitemap.xml and llms.txt)
 */

import fs from "fs";
import path from "path";

const lintOnly = process.argv.includes("--lint-only");
let failed = false;

function fail(msg) {
  console.error(msg);
  failed = true;
}

// HTML entries to lint (inline <style> / webfont references)
const HTML_ENTRIES = ["index.html", "apply/index.html"].filter(f => fs.existsSync(f));

function srcCssFiles() {
  return fs.readdirSync("src").filter(f => f.endsWith(".css")).map(f => path.join("src", f));
}

// ── LINT: backdrop-filter ban (scoped allowlist) ──────────────
// The ban exists for mobile-Safari compositing cost (fixed/sticky + blur =
// scroll jank; blur over animated content = continuous re-blur). It stays the
// default. Each exception must be listed here — file, exact enclosing
// selector, and a blur budget — so every glass surface is a reviewed decision
// backed by an on-device perf trace, not a quiet weakening of the rule.
const GLASS_ALLOWLIST = [
  // Splash nav panel: page never scrolls, blur cost bounded to panel-open time.
  { file: "src/styles.css", selector: ".nav-panel.open", maxBlurPx: 8 },
];

function backdropFilterViolations(css, file) {
  const violations = [];
  // Strip @supports/@media preludes so feature queries that *mention*
  // backdrop-filter aren't mistaken for declarations.
  const stripped = css.replace(/@(supports|media)[^{]*\{/gi, "@$1 {");
  const declRe = /(?:-webkit-)?backdrop-filter\s*:\s*([^;}{]+)/gi;
  for (const m of stripped.matchAll(declRe)) {
    const before = stripped.slice(0, m.index);
    const open = before.lastIndexOf("{");
    const prevBoundary = Math.max(
      before.lastIndexOf("}", open - 1),
      before.lastIndexOf("{", open - 1),
      before.lastIndexOf(";", open - 1)
    );
    const selector = before.slice(prevBoundary + 1, open).trim();
    const value = m[1].trim();
    const entry = GLASS_ALLOWLIST.find(
      e => e.file === file.split(path.sep).join("/") && e.selector === selector
    );
    if (!entry) {
      violations.push(
        `LINT FAILURE (backdrop-filter): "${selector || "<unknown rule>"}" in ${file} is not in GLASS_ALLOWLIST`
      );
      continue;
    }
    const blurM = /^blur\((\d+(?:\.\d+)?)px\)$/.exec(value);
    if (!blurM || Number(blurM[1]) > entry.maxBlurPx) {
      violations.push(
        `LINT FAILURE (backdrop-filter): "${selector}" in ${file} uses "${value}" — allowlist permits only blur(<=${entry.maxBlurPx}px)`
      );
    }
  }
  return violations;
}

for (const file of srcCssFiles()) {
  const css = fs.readFileSync(file, "utf8");
  for (const v of backdropFilterViolations(css, file)) fail(v);
}
for (const file of HTML_ENTRIES) {
  const html = fs.readFileSync(file, "utf8");
  const styleContent = (html.match(/<style[^>]*>([\s\S]*?)<\/style>/gi) || []).join("\n");
  if (styleContent.includes("backdrop-filter")) {
    fail(`LINT FAILURE (backdrop-filter): found in ${file} inline <style> block (no allowlist for HTML entries)`);
  }
}
if (!failed) console.log("backdrop-filter ban check PASSED (allowlist: " + GLASS_ALLOWLIST.map(e => e.selector).join(", ") + ").");

// ── LINT: webfont ban ─────────────────────────────────────────
const WEBFONT_RE = /@font-face|fonts\.googleapis\.com|fonts\.gstatic\.com|font-kit/;
let webfontFailed = false;
for (const file of srcCssFiles()) {
  if (WEBFONT_RE.test(fs.readFileSync(file, "utf8"))) {
    fail(`LINT FAILURE (webfont ban): found in ${file}`);
    webfontFailed = true;
  }
}
for (const file of HTML_ENTRIES) {
  if (WEBFONT_RE.test(fs.readFileSync(file, "utf8"))) {
    fail(`LINT FAILURE (webfont ban): found in ${file}`);
    webfontFailed = true;
  }
}
if (!webfontFailed) console.log("Webfont ban check PASSED.");

// ── LINT: favicon references resolve ──────────────────────────
// Icon regeneration must not leave dangling references: every
// /img/favicons/<file> mentioned in an HTML entry, the PWA manifest, or
// _redirects has to exist in public/. Catches both a deleted icon still
// referenced and a renamed icon not re-linked.
(function assertFaviconRefs() {
  const FAVICON_DIR = "public/img/favicons";
  const REF_PREFIX = "/img/favicons/";
  // Sources that must exist — a silent skip here would quietly shrink the scan.
  const REQUIRED_SOURCES = [`${FAVICON_DIR}/manifest.json`, "public/_redirects"];
  let refFailed = false;
  for (const f of REQUIRED_SOURCES) {
    if (!fs.existsSync(f)) {
      fail(`LINT FAILURE (favicon refs): required source ${f} is missing — if it moved, update REQUIRED_SOURCES`);
      refFailed = true;
    }
  }

  // Compare against the real directory listing, not existsSync: Windows
  // resolves names case-insensitively, so a wrong-case reference would pass
  // the local pre-commit hook and then 404 on (case-sensitive) Pages.
  const actualFiles = new Set(fs.readdirSync(FAVICON_DIR));
  const refRe = /\/img\/favicons\/[A-Za-z0-9._-]+/g;

  function refsIn(file, content) {
    if (file === "public/_redirects") {
      // Redirect SOURCE paths intentionally name retired files; only the
      // DESTINATION column must resolve.
      return content.split("\n")
        .map(l => l.trim())
        .filter(l => l && !l.startsWith("#"))
        .map(l => l.split(/\s+/)[1])
        .filter(d => d && d.startsWith(REF_PREFIX));
    }
    return [...content.matchAll(refRe)].map(m => m[0]);
  }

  let refCount = 0;
  const sources = [...HTML_ENTRIES, ...REQUIRED_SOURCES.filter(f => fs.existsSync(f))];
  for (const file of sources) {
    const content = fs.readFileSync(file, "utf8");
    for (const ref of refsIn(file, content)) {
      refCount++;
      // Trailing dots are prose punctuation (e.g. a path ending a comment
      // sentence), not filename characters.
      const name = ref.slice(REF_PREFIX.length).replace(/\.+$/, "");
      if (!actualFiles.has(name)) {
        fail(`LINT FAILURE (favicon refs): ${file} references ${ref} but ${FAVICON_DIR}/${name} does not exist (case-sensitive)`);
        refFailed = true;
      }
    }
  }
  if (refCount === 0) {
    fail("LINT FAILURE (favicon refs): zero /img/favicons/ references found — the guard has gone vacuous (did the icon path scheme change?)");
    refFailed = true;
  }
  if (!refFailed) console.log(`Favicon reference check PASSED (${refCount} references across ${sources.length} files).`);
})();

// ── LINT: campaign-page invariants + §II registry drift ───────
// Static passthrough pages under public/<slug>/ are outside the scoped
// lints above by design (they may legitimately use webfonts etc.), but they
// remain bound to the universal invariants: §II registration, §XII script/
// link policy, SEO head matter, and an immutable _headers stanza for their
// assets. This block makes the §II Campaign Page Exemption registry
// mechanical in both directions — an unregistered page fails, and a
// registered route with no page fails — closing the scope gap the registry
// itself documents (the GLASS_ALLOWLIST discipline).
(function assertCampaignPages() {
  const CONSTITUTION = ".specify/memory/constitution.md";
  const ORIGIN = "https://oddessentials.ai";
  const INTERNAL_HOSTS = new Set(["oddessentials.ai", "www.oddessentials.ai"]);
  const ALLOWED_EXTERNAL_SCRIPT_HOSTS = new Set(["www.googletagmanager.com"]);
  // Hosted-checkout destinations navigate in the SAME tab. Opening a payment
  // flow in a new tab strands the provider's post-payment redirect there and
  // leaves the original tab looking unpaid. A same-tab navigation creates no
  // opener relationship, so the noopener protection §XII's rule exists for is
  // moot by construction. Each host is a reviewed entry (GLASS_ALLOWLIST
  // discipline) and is held to the INVERSE rule below: it must carry no target.
  const SAME_TAB_EXTERNAL_HOSTS = new Set(["buy.stripe.com"]);

  function fileExistsCaseSensitive(relPath) {
    const dir = path.dirname(relPath);
    const base = path.basename(relPath);
    if (!fs.existsSync(dir)) return false;
    return fs.readdirSync(dir).includes(base);
  }

  // Social-image references must resolve for EVERY page (campaign pages and
  // the two Vite entries alike) — a renamed card with stale og:image/
  // twitter:image tags would otherwise ship a broken share preview.
  function imageRefViolations(file, html) {
    const violations = [];
    const metaRe = /<meta\s+(?:property="og:image"|name="twitter:image")\s+content="([^"]+)"/gi;
    let found = 0;
    for (const m of html.matchAll(metaRe)) {
      found++;
      const url = m[1];
      if (!url.startsWith(ORIGIN + "/")) {
        violations.push(`${file}: social image ${url} is not self-hosted under ${ORIGIN}`);
        continue;
      }
      const rel = path.join("public", url.slice(ORIGIN.length + 1));
      if (!fileExistsCaseSensitive(rel)) {
        violations.push(`${file}: social image ${url} does not resolve to ${rel} (case-sensitive)`);
      }
    }
    if (found === 0) violations.push(`${file}: no og:image/twitter:image meta tags found`);
    return violations;
  }

  // Pages on disk vs the constitution's §II registry.
  const pages = fs.readdirSync("public", { withFileTypes: true })
    .filter(d => d.isDirectory() && fs.existsSync(path.join("public", d.name, "index.html")))
    .map(d => d.name)
    .sort();

  if (!fs.existsSync(CONSTITUTION)) {
    fail(`LINT FAILURE (campaign pages): ${CONSTITUTION} missing — cannot verify the §II registry`);
    return;
  }
  const registered = [...fs.readFileSync(CONSTITUTION, "utf8")
    .matchAll(/^\s*\|\s*`\/([a-z0-9-]+)\/`\s*\|/gm)].map(m => m[1]).sort();
  if (registered.length === 0) {
    fail("LINT FAILURE (campaign pages): zero routes parsed from the §II exemption table — the guard has gone vacuous (did the table format change?)");
    return;
  }

  let cpFailed = false;
  for (const slug of pages) {
    if (!registered.includes(slug)) {
      fail(`LINT FAILURE (campaign pages): public/${slug}/index.html exists but /${slug}/ is not registered in the §II Campaign Page Exemption table`);
      cpFailed = true;
    }
  }
  for (const slug of registered) {
    if (!pages.includes(slug)) {
      fail(`LINT FAILURE (campaign pages): /${slug}/ is registered in the §II table but public/${slug}/index.html does not exist`);
      cpFailed = true;
    }
  }

  const headersContent = fs.existsSync("public/_headers") ? fs.readFileSync("public/_headers", "utf8") : "";
  const headerStanzas = headersContent.split(/\n\s*\n/);

  // Discoverability sources — a registered campaign route must be listed in
  // both so crawlers and LLMs can find it (a page shipped but never linked
  // from sitemap.xml/llms.txt is invisible drift the §II registry won't catch).
  const sitemapContent = fs.existsSync("public/sitemap.xml") ? fs.readFileSync("public/sitemap.xml", "utf8") : "";
  const llmsContent = fs.existsSync("public/llms.txt") ? fs.readFileSync("public/llms.txt", "utf8") : "";

  for (const slug of pages) {
    const file = `public/${slug}/index.html`;
    const html = fs.readFileSync(file, "utf8");
    const problems = [];

    // SEO head matter
    if (!/<title>[^<]+<\/title>/i.test(html)) problems.push("missing non-empty <title>");
    if (!/<meta\s+name="description"\s+content="[^"]+"/i.test(html)) problems.push("missing meta description");
    const canonical = /<link\s+rel="canonical"\s+href="([^"]+)"/i.exec(html);
    const expectedCanonical = `${ORIGIN}/${slug}/`;
    if (!canonical) problems.push("missing canonical link");
    else if (canonical[1] !== expectedCanonical) problems.push(`canonical is ${canonical[1]}, expected ${expectedCanonical}`);
    if (!/<script\s+type="application\/ld\+json">/i.test(html)) problems.push("missing JSON-LD structured data");
    // A live button that goes nowhere is worse than no button: fail on any
    // REPLACE-WITH-… token left behind while a payment link was pending.
    if (/REPLACE[-_]WITH/i.test(html)) problems.push("contains an unreplaced REPLACE-WITH placeholder");
    problems.push(...imageRefViolations(file, html).map(v => v.replace(`${file}: `, "")));

    // §XII: external scripts — GA4 only
    for (const sm of html.matchAll(/<script\b[^>]*\bsrc=(?:"([^"]*)"|'([^']*)')/gi)) {
      const src = sm[1] !== undefined ? sm[1] : sm[2];
      if (!/^https?:\/\//i.test(src)) continue;
      const host = new URL(src).hostname;
      if (!ALLOWED_EXTERNAL_SCRIPT_HOSTS.has(host)) {
        problems.push(`external script from ${host} — only ${[...ALLOWED_EXTERNAL_SCRIPT_HOSTS].join(", ")} is permitted (§XII)`);
      }
    }

    // §XII: external links — target="_blank" + rel="noopener noreferrer"
    for (const am of html.matchAll(/<a\b[^>]*>/gi)) {
      const tag = am[0];
      const hrefM = /\bhref=(?:"([^"]*)"|'([^']*)')/i.exec(tag);
      if (!hrefM) continue;
      const href = hrefM[1] !== undefined ? hrefM[1] : hrefM[2];
      if (!/^https?:\/\//i.test(href)) continue;
      const host = new URL(href).hostname;
      if (INTERNAL_HOSTS.has(host)) continue;
      if (SAME_TAB_EXTERNAL_HOSTS.has(host)) {
        if (/\btarget=/i.test(tag)) {
          problems.push(`checkout link to ${host} must navigate in the same tab — remove target (§XII)`);
        }
        continue;
      }
      const relM = /\brel=(?:"([^"]*)"|'([^']*)')/i.exec(tag);
      const rel = relM ? (relM[1] !== undefined ? relM[1] : relM[2]) : "";
      if (!/\btarget="_blank"/i.test(tag) || !/\bnoopener\b/i.test(rel) || !/\bnoreferrer\b/i.test(rel)) {
        problems.push(`external link to ${host} missing target="_blank" rel="noopener noreferrer" (§XII)`);
      }
    }

    // Immutable caching stanza for the page's assets (first non-comment
    // line of a stanza is its path pattern; comments may precede it)
    if (fs.existsSync(`public/${slug}/assets`)) {
      const stanza = headerStanzas.find(s =>
        s.split("\n").map(l => l.trim()).filter(l => l && !l.startsWith("#"))[0] === `/${slug}/assets/*`
      );
      if (!stanza) problems.push(`no /${slug}/assets/* stanza in public/_headers`);
      else if (!stanza.includes("! Cache-Control") || !stanza.includes("immutable")) {
        problems.push(`/${slug}/assets/* stanza must detach (! Cache-Control) and set immutable caching`);
      }
    }

    // Discoverability: the route must appear in sitemap.xml (<loc>) and llms.txt.
    const route = `${ORIGIN}/${slug}/`;
    if (!sitemapContent.includes(`<loc>${route}</loc>`)) problems.push(`route ${route} missing from public/sitemap.xml`);
    if (!llmsContent.includes(route)) problems.push(`route ${route} missing from public/llms.txt`);

    for (const p of problems) {
      fail(`LINT FAILURE (campaign pages): ${file} — ${p}`);
      cpFailed = true;
    }
  }

  // Vite entries: social-image references must resolve too.
  for (const file of HTML_ENTRIES) {
    for (const v of imageRefViolations(file, fs.readFileSync(file, "utf8"))) {
      fail(`LINT FAILURE (campaign pages): ${v}`);
      cpFailed = true;
    }
  }

  if (!cpFailed) {
    console.log(`Campaign page checks PASSED (${pages.length} registered pages: ${pages.map(s => `/${s}/`).join(", ")}; social images resolve on ${pages.length + HTML_ENTRIES.length} documents).`);
  }
})();

if (lintOnly) {
  process.exit(failed ? 1 : 0);
}

// ── FR-009: chunk structure of dist/index.html ────────────────
(function assertChunkStructure() {
  if (!fs.existsSync("dist/index.html")) {
    fail("CHUNK ASSERTION FAILED (FR-009): dist/index.html not found — run `npm run build` first");
    return;
  }
  const html = fs.readFileSync("dist/index.html", "utf8");

  const jsRefs = [];
  for (const sm of html.matchAll(/<script\b[^>]*>/gi)) {
    const srcM = /\bsrc=(?:"([^"]*)"|'([^']*)')/i.exec(sm[0]);
    if (srcM) {
      const src = srcM[1] !== undefined ? srcM[1] : srcM[2];
      if (src && src.startsWith("/assets/") && src.endsWith(".js")) jsRefs.push(src);
    }
  }
  for (const pm of html.matchAll(/<link\b[^>]*>/gi)) {
    const tag = pm[0];
    if (!/\brel=(?:"modulepreload"|'modulepreload')/i.test(tag)) continue;
    const hrefM = /\bhref=(?:"([^"]*)"|'([^']*)')/i.exec(tag);
    if (hrefM) {
      const href = hrefM[1] !== undefined ? hrefM[1] : hrefM[2];
      if (href && href.startsWith("/assets/") && href.endsWith(".js")) jsRefs.push(href);
    }
  }

  const cssRefs = [];
  for (const lm of html.matchAll(/<link\b[^>]*>/gi)) {
    const tag = lm[0];
    if (!/\brel=(?:"stylesheet"|'stylesheet')/i.test(tag)) continue;
    const hrefM = /\bhref=(?:"([^"]*)"|'([^']*)')/i.exec(tag);
    if (hrefM) {
      const href = hrefM[1] !== undefined ? hrefM[1] : hrefM[2];
      if (href && href.startsWith("/assets/") && href.endsWith(".css")) cssRefs.push(href);
    }
  }

  let chunkFailed = false;
  if (jsRefs.length !== 2) {
    fail(`CHUNK ASSERTION FAILED (FR-009): expected exactly 2 /assets/*.js script tags, found ${jsRefs.length}: ${jsRefs.join(", ")}`);
    chunkFailed = true;
  }
  if (cssRefs.length < 1) {
    fail("CHUNK ASSERTION FAILED (FR-009): expected at least 1 /assets/*.css link tag, found 0");
    chunkFailed = true;
  }
  if (chunkFailed) return;

  const vendorChunks = jsRefs.filter(s => s.split("/").pop().startsWith("vendor-"));
  const appChunks = jsRefs.filter(s => !s.split("/").pop().startsWith("vendor-"));
  if (vendorChunks.length !== 1 || appChunks.length !== 1) {
    fail(`CHUNK ASSERTION FAILED (FR-009): expected 1 vendor-* and 1 non-vendor script, got vendor=${vendorChunks.join(",")} app=${appChunks.join(",")}`);
    return;
  }

  console.log(`Chunk structure assertion PASSED: JS=${jsRefs.join(", ")} CSS=${cssRefs.join(", ")}`);
})();

// ── App chunk inventory (FR-009's blind spot) ─────────────────
// FR-009 above only inspects dist/index.html, so a third shared chunk or a
// split /apply/ entry passes it untouched. Assert the whole emitted JS set and
// the apply entry's references: exactly one vendor-, index- and apply- chunk,
// nothing else, and /apply/ pulling its own chunk with no vendor.
(function assertAppChunkInventory() {
  const EXPECTED = ["vendor", "index", "apply"];
  let invFailed = false;

  const js = (fs.existsSync("dist/assets") ? fs.readdirSync("dist/assets") : []).filter(f => f.endsWith(".js"));
  const seen = new Map(EXPECTED.map(p => [p, []]));
  for (const f of js) {
    const m = /^(vendor|index|apply)-[^.]+\.js$/.exec(f);
    if (!m) {
      fail(`INVENTORY ASSERTION FAILED: unexpected JS chunk dist/assets/${f} — a new chunk must be a reviewed decision (FR-009 counts only index.html references)`);
      invFailed = true;
      continue;
    }
    seen.get(m[1]).push(f);
  }
  for (const prefix of EXPECTED) {
    const files = seen.get(prefix);
    if (files.length !== 1) {
      fail(`INVENTORY ASSERTION FAILED: expected exactly 1 ${prefix}-*.js chunk, found ${files.length}${files.length ? `: ${files.join(", ")}` : ""}`);
      invFailed = true;
    }
  }

  const applyEntry = "dist/apply/index.html";
  if (!fs.existsSync(applyEntry)) {
    fail(`INVENTORY ASSERTION FAILED: ${applyEntry} not found — run \`npm run build\` first`);
    return;
  }
  const applyHtml = fs.readFileSync(applyEntry, "utf8");
  const applyRefs = [];
  for (const m of applyHtml.matchAll(/<(?:script|link)\b[^>]*>/gi)) {
    const tag = m[0];
    if (/^<link/i.test(tag) && !/\brel=(?:"modulepreload"|'modulepreload')/i.test(tag)) continue;
    const attrM = /\b(?:src|href)=(?:"([^"]*)"|'([^']*)')/i.exec(tag);
    if (!attrM) continue;
    const url = attrM[1] !== undefined ? attrM[1] : attrM[2];
    if (url && url.startsWith("/assets/") && url.endsWith(".js")) applyRefs.push(url);
  }
  if (applyRefs.length !== 1 || !applyRefs[0].split("/").pop().startsWith("apply-")) {
    fail(`INVENTORY ASSERTION FAILED: ${applyEntry} must reference exactly 1 apply-*.js chunk and no vendor, found: ${applyRefs.join(", ") || "none"}`);
    invFailed = true;
  }

  if (!invFailed) console.log(`App chunk inventory assertion PASSED: ${js.sort().join(", ")}; /apply/ -> ${applyRefs[0]}`);
})();

// ── §VI bundle & asset budgets (CI-enforced since constitution v1.4.0) ──
// The app-chunk ceiling is post-obfuscation: 30 KB minified × the ≤500%
// obfuscation overhead cap = 180 KB. The apply-* chunk has no §VI budget
// (the constitution's app budget targets the splash chunk). HTML entries
// share the 40 KB budget (raised from 30 KB in v1.4.0 for /apply/).
(function assertBudgets() {
  const KB = 1024;
  function assertMax(label, p, maxBytes) {
    let size = -1;
    try { size = fs.statSync(p).size; } catch { /* fall through */ }
    if (size < 0) {
      fail(`BUDGET ASSERTION FAILED (§VI): ${p} not found — run \`npm run build\` first`);
      return;
    }
    if (size > maxBytes) {
      fail(`BUDGET ASSERTION FAILED (§VI): ${label} ${p} is ${size} bytes — budget is ${maxBytes} bytes`);
    } else {
      console.log(`Budget OK (§VI): ${label} ${(size / KB).toFixed(1)} KB <= ${Math.round(maxBytes / KB)} KB`);
    }
  }

  const assets = fs.existsSync("dist/assets") ? fs.readdirSync("dist/assets") : [];
  const vendor = assets.find(f => f.startsWith("vendor-") && f.endsWith(".js"));
  const app = assets.find(f => f.startsWith("index-") && f.endsWith(".js"));
  if (!vendor || !app) {
    fail("BUDGET ASSERTION FAILED (§VI): vendor-*/index-* chunks not found in dist/assets");
    return;
  }
  assertMax("vendor chunk", `dist/assets/${vendor}`, 550 * KB);
  assertMax("app chunk (obfuscated)", `dist/assets/${app}`, 180 * KB);
  assertMax("HTML entry", "dist/index.html", 40 * KB);
  assertMax("HTML entry", "dist/apply/index.html", 40 * KB);

  const textures = fs.readdirSync("public/img").filter(f => /^ascii-.*\.svg$/.test(f));
  if (textures.length === 0) {
    fail("BUDGET ASSERTION FAILED (§VI): zero ascii-*.svg textures found — the guard has gone vacuous");
    return;
  }
  let total = 0;
  for (const t of textures) {
    const size = fs.statSync(`public/img/${t}`).size;
    total += size;
    if (size > 500 * KB) {
      fail(`BUDGET ASSERTION FAILED (§VI): texture ${t} is ${size} bytes — budget is ${500 * KB} bytes`);
    }
  }
  if (total > 2048 * KB) {
    fail(`BUDGET ASSERTION FAILED (§VI): total texture payload ${total} bytes exceeds 2 MB`);
  } else {
    console.log(`Budget OK (§VI): ${textures.length} textures total ${Math.round(total / KB)} KB <= 2048 KB`);
  }
})();

// ── SC-008: _headers caching rules ────────────────────────────
(function assertHeaders() {
  let content = "";
  try { content = fs.readFileSync("dist/_headers", "utf8"); } catch { /* fall through */ }
  if (!content) try { content = fs.readFileSync("public/_headers", "utf8"); } catch { /* fall through */ }
  if (!content) try { content = fs.readFileSync("_headers", "utf8"); } catch { /* fall through */ }
  if (!content) {
    fail("HEADERS ASSERTION FAILED (SC-008): _headers not found");
    return;
  }
  const stanzas = content.split(/\n\s*\n/);
  const assetsStanza = stanzas.find(s => /^\/assets\/\*/m.test(s.trim()));
  if (!assetsStanza) {
    fail("HEADERS ASSERTION FAILED (SC-008): no /assets/* path pattern found in _headers");
    return;
  }
  if (!assetsStanza.includes("max-age=31536000")) {
    fail("HEADERS ASSERTION FAILED (SC-008): /assets/* stanza missing max-age=31536000");
    return;
  }
  if (!assetsStanza.includes("immutable")) {
    fail("HEADERS ASSERTION FAILED (SC-008): /assets/* stanza missing immutable directive");
    return;
  }

  // Detach/ordering invariant: Pages appends Cache-Control from EVERY matching
  // rule (comma-merged, with unpredictable duplicate-max-age handling observed
  // in production), so the /* catch-all must be the FIRST rule and every later
  // rule that sets Cache-Control must detach it first with "! Cache-Control".
  const ruleStanzas = stanzas
    .map(s => s.split("\n").map(l => l.trimEnd()).filter(l => l.trim() && !l.trim().startsWith("#")))
    .filter(lines => lines.length && lines[0].trim().startsWith("/"));
  if (!ruleStanzas.length || ruleStanzas[0][0].trim() !== "/*") {
    fail("HEADERS ASSERTION FAILED (SC-008): the /* catch-all must be the first rule in _headers — later rules override it via detach");
    return;
  }
  for (const lines of ruleStanzas.slice(1)) {
    const setsCC = lines.some(l => /^\s*Cache-Control\s*:/i.test(l));
    const detachesCC = lines.some(l => /^\s*!\s*Cache-Control\s*$/i.test(l));
    if (setsCC && !detachesCC) {
      fail(`HEADERS ASSERTION FAILED (SC-008): rule "${lines[0].trim()}" sets Cache-Control without "! Cache-Control" detach — Pages would comma-merge it with the /* value`);
      return;
    }
  }

  console.log("_headers caching assertion PASSED (SC-008, incl. detach ordering)");
})();

process.exit(failed ? 1 : 0);
