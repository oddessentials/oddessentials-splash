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
 *   LINT    favicon references — every /img/favicons/* path referenced in the
 *           HTML entries, manifest.json, or _redirects must exist in public/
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
