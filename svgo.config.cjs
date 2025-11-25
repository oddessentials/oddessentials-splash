// svgo.config.cjs
module.exports = {
  multipass: true,
  plugins: [
    // Base safe optimizations
    "preset-default",

    // Keep viewBox so layout/aspect ratio stays intact
    {
      name: "removeViewBox",
      active: false
    },

    // Optional: strip width/height so SVG scales by viewBox only
    {
      name: "removeDimensions",
      active: true
    }
  ]
};
