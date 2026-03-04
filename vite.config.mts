import { defineConfig } from "vite";
import { readFileSync } from "fs";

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
