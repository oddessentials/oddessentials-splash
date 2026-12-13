/**
 * Validation suite — the one gate for CI, the release workflow and the
 * pre-commit hook. The site is plain static files under public/ (no build),
 * so every check reads source directly:
 *
 *   node scripts/validate.mjs
 *
 * Every page (public/index.html and public/<slug>/index.html) must carry SEO
 * head matter, self-hosted social images that resolve, local links and assets
 * that resolve (case-sensitive), GA4 as its only external script, and safe
 * external links, and must be listed in sitemap.xml and llms.txt.
 */

import fs from "fs";
import path from "path";

const ROOT = "public";
const ORIGIN = "https://oddessentials.ai";
const INTERNAL_HOSTS = new Set(["oddessentials.ai", "www.oddessentials.ai"]);
const ALLOWED_EXTERNAL_SCRIPT_HOSTS = new Set(["www.googletagmanager.com"]);
// Hosted checkout navigates in the SAME tab: a new tab strands the provider's
// post-payment redirect. These hosts must carry no target attribute.
const SAME_TAB_EXTERNAL_HOSTS = new Set(["buy.stripe.com"]);
const FORM_ACTION_ORIGIN = "https://api.oddessentials.ai";

let failed = false;
function fail(msg) {
  console.error(`VALIDATION FAILURE: ${msg}`);
  failed = true;
}

// Windows resolves names case-insensitively; GitHub Pages does not.
function existsCaseSensitive(relPath) {
  let dir = ".";
  for (const part of relPath.split(/[\\/]/).filter(Boolean)) {
    if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory() || !fs.readdirSync(dir).includes(part)) return false;
    dir = path.join(dir, part);
  }
  return true;
}

function resolvesLocally(urlPath) {
  const clean = urlPath.split(/[?#]/)[0];
  if (clean.endsWith("/")) return existsCaseSensitive(path.join(ROOT, clean, "index.html"));
  return existsCaseSensitive(path.join(ROOT, clean));
}

const attr = (tag, name) => {
  const m = new RegExp(`\\b${name}=(?:"([^"]*)"|'([^']*)')`, "i").exec(tag);
  return m ? (m[1] !== undefined ? m[1] : m[2]) : null;
};

const pages = [
  { route: "/", file: `${ROOT}/index.html` },
  ...fs.readdirSync(ROOT, { withFileTypes: true })
    .filter(d => d.isDirectory() && fs.existsSync(path.join(ROOT, d.name, "index.html")))
    .map(d => ({ route: `/${d.name}/`, file: `${ROOT}/${d.name}/index.html` }))
];

const sitemap = fs.readFileSync(`${ROOT}/sitemap.xml`, "utf8");
const llms = fs.readFileSync(`${ROOT}/llms.txt`, "utf8");
const titles = new Map();

for (const { route, file } of pages) {
  if (!fs.existsSync(file)) {
    fail(`${file} is missing`);
    continue;
  }
  const html = fs.readFileSync(file, "utf8");
  const bad = msg => fail(`${file} — ${msg}`);
  const url = ORIGIN + route;

  const noindex = /<meta\s+name="robots"\s+content="[^"]*noindex/i.test(html);
  const title = /<title>([^<]+)<\/title>/i.exec(html);
  if (!title) bad("missing non-empty <title>");
  else if (titles.has(title[1])) bad(`<title> duplicates ${titles.get(title[1])}`);
  else titles.set(title[1], file);
  if (!/<meta\s+name="description"\s+content="[^"]+"/i.test(html)) bad("missing meta description");
  if (!noindex) {
    const canonical = /<link\s+rel="canonical"\s+href="([^"]+)"/i.exec(html);
    if (!canonical) bad("missing canonical link");
    else if (canonical[1] !== url) bad(`canonical is ${canonical[1]}, expected ${url}`);
    const ogUrl = /<meta\s+property="og:url"\s+content="([^"]+)"/i.exec(html);
    if (!ogUrl || ogUrl[1] !== url) bad(`og:url must be ${url}`);
    const jsonLd = [...html.matchAll(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/gi)];
    if (!jsonLd.length) bad("missing JSON-LD structured data");
    for (const m of jsonLd) {
      try { JSON.parse(m[1]); } catch (e) { bad(`JSON-LD does not parse: ${e.message}`); }
    }
  }
  if (/REPLACE[-_]WITH/i.test(html)) bad("contains an unreplaced REPLACE-WITH placeholder");

  const images = noindex ? [] : [...html.matchAll(/<meta\s+(?:property="og:image"|name="twitter:image")\s+content="([^"]+)"/gi)].map(m => m[1]);
  if (!noindex && images.length < 2) bad("missing og:image and/or twitter:image");
  for (const img of images) {
    if (!img.startsWith(ORIGIN + "/")) bad(`social image ${img} is not self-hosted under ${ORIGIN}`);
    else if (!resolvesLocally(img.slice(ORIGIN.length))) bad(`social image ${img} does not resolve under ${ROOT}/ (case-sensitive)`);
  }

  for (const m of html.matchAll(/(?:url\(\s*['"]?|\bsrc="|\bhref=")(\/[^"')\s]*)/gi)) {
    if (m[1].startsWith("//")) continue;
    if (!resolvesLocally(m[1])) bad(`local reference ${m[1]} does not resolve under ${ROOT}/ (case-sensitive)`);
  }

  for (const m of html.matchAll(/<script\b[^>]*>/gi)) {
    const src = attr(m[0], "src");
    if (!src) continue;
    if (!/^https?:\/\//i.test(src)) {
      if (src.startsWith("//")) bad(`protocol-relative script ${src}`);
      continue;
    }
    const host = new URL(src).hostname;
    if (!ALLOWED_EXTERNAL_SCRIPT_HOSTS.has(host)) bad(`external script from ${host} — only ${[...ALLOWED_EXTERNAL_SCRIPT_HOSTS].join(", ")} is permitted`);
  }

  for (const m of html.matchAll(/<form\b[^>]*>/gi)) {
    const action = attr(m[0], "action") || "";
    if (!action.startsWith(FORM_ACTION_ORIGIN + "/")) bad(`form posts to ${action || "(no action)"} — forms may only post to ${FORM_ACTION_ORIGIN}`);
  }

  for (const m of html.matchAll(/<a\b[^>]*>/gi)) {
    const tag = m[0];
    const href = attr(tag, "href");
    if (!href || !/^https?:\/\//i.test(href)) continue;
    const u = new URL(href);
    if (INTERNAL_HOSTS.has(u.hostname)) {
      if (!resolvesLocally(u.pathname)) bad(`internal link ${href} does not resolve under ${ROOT}/`);
      continue;
    }
    if (SAME_TAB_EXTERNAL_HOSTS.has(u.hostname)) {
      if (/\btarget=/i.test(tag)) bad(`checkout link to ${u.hostname} must navigate in the same tab — remove target`);
      continue;
    }
    const rel = attr(tag, "rel") || "";
    if (attr(tag, "target") !== "_blank" || !/\bnoopener\b/.test(rel) || !/\bnoreferrer\b/.test(rel)) {
      bad(`external link to ${u.hostname} missing target="_blank" rel="noopener noreferrer"`);
    }
  }

  if (noindex) {
    if (sitemap.includes(`<loc>${url}</loc>`)) bad(`noindex route ${url} must not be in ${ROOT}/sitemap.xml`);
    continue;
  }
  if (!sitemap.includes(`<loc>${url}</loc>`)) bad(`route ${url} missing from ${ROOT}/sitemap.xml`);
  if (!llms.includes(`(${url})`)) bad(`route ${url} missing from ${ROOT}/llms.txt`);
}

for (const m of sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)) {
  if (!pages.some(p => ORIGIN + p.route === m[1])) fail(`${ROOT}/sitemap.xml lists ${m[1]}, which is not a page`);
}

const manifestFile = `${ROOT}/img/favicons/manifest.json`;
for (const icon of JSON.parse(fs.readFileSync(manifestFile, "utf8")).icons || []) {
  if (!resolvesLocally(icon.src)) fail(`${manifestFile} references ${icon.src}, which does not resolve`);
}

// Browsers request /favicon.ico blindly; static hosting has no redirect, so
// the root copy must stay byte-identical to the canonical icon.
const rootIco = `${ROOT}/favicon.ico`;
const canonIco = `${ROOT}/img/favicons/favicon.ico`;
if (!fs.existsSync(rootIco) || !fs.readFileSync(rootIco).equals(fs.readFileSync(canonIco))) {
  fail(`${rootIco} must be a byte-identical copy of ${canonIco}`);
}

if (!fs.existsSync(`${ROOT}/404.html`)) fail(`${ROOT}/404.html is missing (GitHub Pages serves it for unknown paths)`);

if (!failed) console.log(`Validation PASSED (${pages.length} pages: ${pages.map(p => p.route).join(", ")}).`);
process.exit(failed ? 1 : 0);
