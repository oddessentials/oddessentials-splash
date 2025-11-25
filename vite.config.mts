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
    }
  }
});
