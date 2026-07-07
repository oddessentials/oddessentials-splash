// svgo.config.cjs
module.exports = {
  multipass: true,
  plugins: [
    {
      // SVGO v4: defaults are configured via preset-default `overrides`.
      // The legacy top-level `{ name, active: false }` entries are silently
      // ignored in v4 — which is how width/height kept being stripped
      // (removeDimensions ran regardless of `active: false`).
      name: "preset-default",
      params: {
        overrides: {
          // Keep viewBox so layout/aspect ratio stays intact.
          removeViewBox: false
        }
      }
    }
    // removeDimensions is intentionally NOT enabled: the ascii-*.svg files are
    // uploaded as WebGL textures, and current Chrome rejects a dimensionless SVG
    // (viewBox only) as a texImage2D source (GL_INVALID_VALUE) — which blanks the
    // splash cube. Keeping intrinsic width/height keeps them valid GPU textures.
  ]
};
