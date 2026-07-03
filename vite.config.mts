import { defineConfig } from "vite";
import { readFileSync } from "fs";
import { resolve } from "path";

const pkg = JSON.parse(readFileSync("./package.json", "utf-8"));

function htmlVersionPlugin(version: string) {
  return {
    name: "html-version",
    transformIndexHtml(html: string) {
      return html.replace(/%APP_VERSION%/g, version);
    }
  };
}

export default defineConfig({
  plugins: [htmlVersionPlugin(pkg.version)],
  build: {
    // No modulepreload polyfill: with two HTML entries Vite would emit it as a
    // third shared chunk, breaking the FR-009 two-chunk assertion. Modern-only
    // browsers are already required (WebGL + ES modules).
    modulePreload: { polyfill: false },
    sourcemap: false,
    minify: "terser",
    terserOptions: {
      compress: {
        passes: 3,
        drop_console: true,
        drop_debugger: true
      },
      mangle: true
    },
    rollupOptions: {
      input: {
        index: resolve(__dirname, "index.html"),
        apply: resolve(__dirname, "apply/index.html")
      },
      output: {
        manualChunks: {
          vendor: [
            "three",
            "three/examples/jsm/postprocessing/EffectComposer.js",
            "three/examples/jsm/postprocessing/RenderPass.js",
            "three/examples/jsm/postprocessing/UnrealBloomPass.js",
            "three/examples/jsm/postprocessing/ShaderPass.js"
          ]
        }
      }
    }
  }
});
