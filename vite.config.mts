import { defineConfig } from "vite";

export default defineConfig({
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
            "three/examples/jsm/postprocessing/UnrealBloomPass.js"
          ]
        }
      }
    }
  }
});
