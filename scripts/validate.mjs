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
 *   LINT    backdrop-filter ban with scoped allowlist (src CSS; inline <style>
 *           in HTML entries stays a blanket ban) — see GLASS_ALLOWLIST
 *   LINT    webfont ban (src CSS + HTML entries)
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
  console.log("_headers caching assertion PASSED (SC-008)");
})();

process.exit(failed ? 1 : 0);
