import fs from "fs";
import { obfuscate } from "javascript-obfuscator";
import path from "path";

const assetsDir = "./dist/assets";

for (const file of fs.readdirSync(assetsDir)) {
  if (file.startsWith("main") && file.endsWith(".js")) {
    const full = path.join(assetsDir, file);
    const code = fs.readFileSync(full, "utf8");

    const result = obfuscate(code, {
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

      // 🔒 Only allow this code to run on your prod domain
      domainLock: ["oddessentials.com", "www.oddessentials.com"]
      // optional: some versions support domainLockRedirectUrl
      // domainLockRedirectUrl: "https://oddessentials.com"
    });

    fs.writeFileSync(full, result.getObfuscatedCode(), "utf8");
    console.log("Obfuscated with domain lock:", file);
  }
}
