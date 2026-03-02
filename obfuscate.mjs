// obfuscate.mjs
import JavaScriptObfuscator from "javascript-obfuscator";
import fs from "fs";
import path from "path";

const { obfuscate } = JavaScriptObfuscator;

const assetsDir = "./dist/assets";

for (const file of fs.readdirSync(assetsDir)) {
  // Only obfuscate your main app chunk, not vendor/three
  if (file.startsWith("index") && file.endsWith(".js")) {
    const full = path.join(assetsDir, file);
    const code = fs.readFileSync(full, "utf8");

    const result = obfuscate(code, {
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
      simplify: true,
      domainLock: ["oddessentials.com", "www.oddessentials.com"]
    });

    fs.writeFileSync(full, result.getObfuscatedCode(), "utf8");
    console.log("Obfuscated with domain lock:", file);
  }
}
