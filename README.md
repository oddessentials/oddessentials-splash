Here’s a ready-to-drop-in `README.md` for the ASCII cube project:

````md
# OddEssentials — ASCII Cube Splash

Production-ready splash page for **oddessentials.com** using Three.js, custom shaders, and ASCII SVG textures.  
Built with **Vite**, deployed on **Cloudflare Pages**, with **obfuscated app logic** and **domain lock** to protect the “secret sauce”.

---

## Tech Stack

- **Vite** (build + dev server)
- **Three.js** + postprocessing (EffectComposer, RenderPass, UnrealBloomPass)
- Vanilla **ES modules** (`src/main.js`)
- **javascript-obfuscator** (app code only, domain-locked)
- **SVGO** (optional, for SVG optimization)
- **Cloudflare Pages** (hosting + HTTPS + Brotli + HTTP/2/3)

---

## Project Structure

```txt
.
├── index.html
├── src
│   └── main.js          # ASCII cube + particles + shaders + interactions
├── public
│   └── img
│       ├── ascii-01.svg
│       ├── ascii-02.svg
│       ├── ascii-03.svg
│       └── ascii-04.svg
├── vite.config.mts      # Vite build config + vendor/app chunk split
├── obfuscate.mjs        # Obfuscate main-*.js + domain lock
├── svgo.config.cjs      # (optional) SVG optimization config
├── _headers             # Cloudflare Pages cache-control rules
├── package.json
└── ...
````

---

## Scripts

From `package.json`:

```jsonc
{
  "scripts": {
    "dev": "vite",
    "build": "npm run build:svgo && vite build && node obfuscate.mjs",
    "build:svgo": "svgo -f public/img --config=svgo.config.cjs",
    "preview": "vite preview"
  }
}
```

> If SVGO ever causes issues, you can temporarily skip it by running:
> `vite build && node obfuscate.mjs`

### Script behavior

* **`npm run dev`**

  * Starts Vite dev server.
  * No obfuscation, no domain lock, full sourcemaps.
  * Use this for local development and debugging.

* **`npm run build`**

  1. Runs **SVGO** on `public/img` (optimize ASCII SVGs).
  2. Runs `vite build`:

     * Creates hashed chunks under `dist/assets`.
     * Splits **vendor** (three + postprocessing) and **main** (app logic).
     * Minifies with Terser, no sourcemaps.
  3. Runs `node obfuscate.mjs`:

     * Finds `main-*.js`.
     * Obfuscates **only the main chunk** (your code) with `javascript-obfuscator`.
     * Applies **domain lock** to `oddessentials.com` and `www.oddessentials.com`.

* **`npm run preview`**

  * Runs Vite’s static preview server against `dist/`.

---

## Obfuscation & Domain Lock

`obfuscate.mjs`:

* Reads `dist/assets`.
* Targets files named `main-*.js` only.
* Applies `javascript-obfuscator` with:

  * `compact`, `controlFlowFlattening`, `stringArray`, `deadCodeInjection`, etc.
  * `domainLock: ["oddessentials.com", "www.oddessentials.com"]`
* Writes the obfuscated code back to the same file.

### Effect

* On **oddessentials.com** → everything works normally.
* On any other host → the obfuscated script refuses to run (protects your logic from being reused elsewhere).
* **Vendor chunk (`vendor-*.js`) is not obfuscated** for performance and stability.

---

## SVG Optimization (SVGO)

Big ASCII SVGs live in `public/img`. To keep first load fast:

* `svgo.config.cjs` is configured to:

  * Strip comments, metadata, editor cruft.
  * Minify paths, transforms, styles.
  * **Preserve `viewBox`** and layout (no visual changes).

You can run optimization manually if needed:

```bash
npm run build:svgo
```

---

## Cloudflare Pages Configuration

Deploy the contents of `dist/` to Cloudflare Pages.

### `_headers`

At project root, `_headers` configures caching:

```txt
# Long-cache hashed assets from Vite
 /assets/*
  Cache-Control: public, max-age=31536000, immutable

# ASCII SVG textures
 /img/ascii-*.svg
  Cache-Control: public, max-age=31536000, immutable

# HTML should always revalidate
 /*
  Cache-Control: public, max-age=0, must-revalidate
```

Cloudflare automatically handles:

* **Brotli/gzip** compression
* **HTTP/2 / HTTP/3**
* Global edge caching

You can verify in DevTools → Network that responses use `content-encoding: br` and `h2`/`h3`.

---

## First-Load Performance Notes

* JS is split into:

  * `vendor-*.js` (three/postprocessing, large but stable & cached)
  * `main-*.js` (your app code, small, obfuscated)
* ASCII SVG textures are:

  * Served from `/img/ascii-*.svg`
  * Cached aggressively via `_headers`
  * **Preloaded** in `index.html`:

```html
<link rel="preload" as="image" href="/img/ascii-01.svg" />
<link rel="preload" as="image" href="/img/ascii-02.svg" />
<link rel="preload" as="image" href="/img/ascii-03.svg" />
<link rel="preload" as="image" href="/img/ascii-04.svg" />
```

* The loading overlay (`Loading OddEssentials...`) is **real**:

  * It remains visible until:

    * Three.js is initialized
    * Textures are loaded
    * Shader/material setup is complete
  * Then it fades out and the cube animation starts.

---

## Local Development

1. Install dependencies:

   ```bash
   npm install
   ```

2. Run dev server:

   ```bash
   npm run dev
   ```

3. Open the URL printed by Vite (default: `http://localhost:5173`).

---

## Production Build

To produce a finalized, obfuscated, domain-locked build:

```bash
npm run build
```

Output goes to `dist/` and is ready to upload to Cloudflare Pages.

---

## Future Enhancements

* Progressive asset loading (show cube as soon as first texture is ready).
* Additional routes/pages that reuse the same `vendor` chunk.
* Optional refinement of obfuscation settings for balance between size and protection.
* SEO/metadata polish (title, description, OpenGraph, JSON-LD) when needed.

---