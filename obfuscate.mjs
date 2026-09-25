// obfuscate.mjs
import JavaScriptObfuscator from "javascript-obfuscator";
import fs from "fs";
import path from "path";

const { obfuscate } = JavaScriptObfuscator;

const distDir = process.env.OE_DIST_DIR || "./dist";
const assetsDir = path.join(distDir, "assets");
const isPreview = process.env.OE_PREVIEW === "1";

// FR-014: Build-time assertion — verify obfuscator input set matches app chunk from dist/index.html
(function assertObfuscatorInput() {
  const htmlPath = path.join(distDir, "index.html");
  if (!fs.existsSync(htmlPath)) {
    console.error(`ASSERTION FAILED (FR-014): ${htmlPath} not found — run build first`);
    process.exit(1);
  }
  const html = fs.readFileSync(htmlPath, "utf8");

  // Extract src attributes from <script> tags referencing /assets/*.js
  const scriptSrcRe = /<script\b[^>]*\bsrc="([^"]*)"[^>]*>/gi;
  const allJsRefs = [];
  let m;
  while ((m = scriptSrcRe.exec(html)) !== null) {
    const src = m[1];
    if (src.startsWith("/assets/") && src.endsWith(".js")) {
      allJsRefs.push(src);
    }
  }

  // Also match src before other attributes (attribute-order-independent)
  const scriptSrcRe2 = /<script\b[^>]*\bsrc='([^']*)'[^>]*>/gi;
  while ((m = scriptSrcRe2.exec(html)) !== null) {
    const src = m[1];
    if (src.startsWith("/assets/") && src.endsWith(".js") && !allJsRefs.includes(src)) {
      allJsRefs.push(src);
    }
  }

  if (allJsRefs.length === 0) {
    console.error("ASSERTION FAILED (FR-014): No /assets/*.js <script> tags found in dist/index.html");
    process.exit(1);
  }

  // Identify app chunk: the non-vendor-* script
  const appChunks = allJsRefs.filter(src => {
    const basename = src.split("/").pop();
    return !basename.startsWith("vendor-");
  });

  if (appChunks.length !== 1) {
    console.error(
      `ASSERTION FAILED (FR-014): Expected exactly 1 app chunk script, found ${appChunks.length}: ${appChunks.join(", ")}`
    );
    process.exit(1);
  }

  const appChunkBasename = appChunks[0].split("/").pop();

  // Assert the startsWith("index") logic matches only this file
  const filesMatchedByObfuscator = fs.readdirSync(assetsDir).filter(
    f => f.startsWith("index") && f.endsWith(".js")
  );

  if (filesMatchedByObfuscator.length !== 1) {
    console.error(
      `ASSERTION FAILED (FR-014): obfuscator glob matched ${filesMatchedByObfuscator.length} files (expected 1): ${filesMatchedByObfuscator.join(", ")}`
    );
    process.exit(1);
  }

  if (filesMatchedByObfuscator[0] !== appChunkBasename) {
    console.error(
      `ASSERTION FAILED (FR-014): obfuscator would process "${filesMatchedByObfuscator[0]}" but app chunk from index.html is "${appChunkBasename}"`
    );
    process.exit(1);
  }

  console.log(`Obfuscator assertion passed (FR-014): app chunk = ${appChunkBasename}`);
})();

const BASE_OPTIONS = {
  seed: 0x0DD, // Fixed seed for deterministic builds (Constitution §I). 0 = random; must be non-zero.
  compact: true,
  controlFlowFlattening: true,
  controlFlowFlatteningThreshold: 0.85,
  deadCodeInjection: true,
  deadCodeInjectionThreshold: 0.2,
  stringArray: true,
  stringArrayEncoding: ["base64"],
  stringArrayThreshold: 0.85,
  renameGlobals: true,
  selfDefending: true,
  disableConsoleOutput: true,
  numbersToExpressions: true,
  simplify: true
};

for (const file of fs.readdirSync(assetsDir)) {
  const full = path.join(assetsDir, file);
  if (!file.endsWith(".js")) continue;

  if (file.startsWith("index")) {
    const code = fs.readFileSync(full, "utf8");
    const result = obfuscate(code, isPreview ? BASE_OPTIONS : {
      ...BASE_OPTIONS,
      domainLock: ["oddessentials.ai", "www.oddessentials.ai"]
    });
    fs.writeFileSync(full, result.getObfuscatedCode(), "utf8");
    console.log(isPreview ? "Obfuscated (PREVIEW, no domain lock):" : "Obfuscated with domain lock:", file);
  } else if (file.startsWith("apply")) {
    // /apply form chunk: obfuscated but NOT domain-locked — it must execute on
    // *.pages.dev previews and `wrangler pages dev` for D1/Turnstile E2E testing,
    // and contains no proprietary logic. disableConsoleOutput is off so
    // submission failures remain diagnosable in the field.
    const code = fs.readFileSync(full, "utf8");
    const result = obfuscate(code, {
      ...BASE_OPTIONS,
      selfDefending: false,
      disableConsoleOutput: false
    });
    fs.writeFileSync(full, result.getObfuscatedCode(), "utf8");
    console.log("Obfuscated (no domain lock):", file);
  }
  // vendor/three chunk: left as-is (public library code)
}

if (isPreview) {
  fs.writeFileSync(path.join(distDir, "PREVIEW-BUILD.txt"), "Preview build: splash chunk is NOT domain-locked. Never deploy to production.\n");
}
