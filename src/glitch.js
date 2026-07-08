// ———————————————————————— CHROMATIC GLITCH MODULE ————————————————————————
// Glitch art corruption element with three-layer rendering:
// 1. CSS/DOM — dormant flickering pixel cluster
// 2. 2D Canvas — localized hover chromatic aberration
// 3. ShaderPass — full-canvas explosion via EffectComposer
// Contract: specs/006-chromatic-glitch/contracts/glitch-events.md

import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";

// ———————————————————————— CONSTANTS ————————————————————————
const GLITCH_HOLD_DURATION = 1800;
const GLITCH_EXPLOSION_DURATION = 1500;
const GLITCH_DESTINATION_URL = "/force-multiplier/";
const MAX_ABERRATION = 0.05;
const HOVER_CANVAS_SIZE = 200;
const NOISE_TEX_SIZE = 64;
const BLOCK_CELL = 8;
const BLOCK_GRID = 25;
const BLOCK_SEED = 0x0dd;

// ———————————————————————— STATE ————————————————————————
let glitchState = "dormant"; // 'dormant' | 'enhanced' | 'holding' | 'exploding'
let holdStartTime = 0;
let holdProgress = 0;
let hasNavigated = false;
let navState = "closed";
let isCubeExploding = false;
let holdRafId = 0;
let hoverRafId = 0;
let explosionRafId = 0;
let chromaticPass = null;
let explosionStartTime = 0;

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const isMobile =
  /Mobi|Android|iPhone|iPad|iPod|webOS|BlackBerry|IEMobile|Opera Mini/i.test(
    navigator.userAgent,
  ) || window.innerWidth < 768;

// ———————————————————————— DOM REFERENCES ————————————————————————
const container = document.getElementById("glitchContainer");
const liveRegion = document.querySelector('[aria-live="polite"]');

if (container) {
  const ac = new AbortController();
  const { signal } = ac;

  // ———————————————————————— NOISE TEXTURE ————————————————————————
  const noiseCanvas = document.createElement("canvas");
  noiseCanvas.width = noiseCanvas.height = NOISE_TEX_SIZE;
  const noiseCtx = noiseCanvas.getContext("2d");
  // A null 2D context (canvas unsupported, or too many live contexts) must not
  // throw during module init — the glitch easter-egg degrades to its inert CSS
  // pixels instead. Guarded here and at the hover-render entry point below.
  if (noiseCtx) {
    const noiseData = noiseCtx.createImageData(NOISE_TEX_SIZE, NOISE_TEX_SIZE);
    for (let i = 0; i < noiseData.data.length; i += 4) {
      const v = Math.random() * 255;
      noiseData.data[i] = v;
      noiseData.data[i + 1] = v;
      noiseData.data[i + 2] = v;
      noiseData.data[i + 3] = 255;
    }
    noiseCtx.putImageData(noiseData, 0, 0);
  }

  // ———————————————————————— BLOCK MAP (asymmetric pixel corruption) ————————————————————————
  const blockOrder = new Uint16Array(BLOCK_GRID * BLOCK_GRID).fill(0xffff);
  let maxBlockOrder = 0;
  {
    let s = BLOCK_SEED,
      o = 0;
    const xr = () => (
      (s ^= s << 13),
      (s ^= s >> 17),
      (s ^= s << 5),
      (s >>> 0) / 0xffffffff
    );
    const G = BLOCK_GRID,
      vis = new Uint8Array(G * G),
      q = [];
    // Dense 6x6 core
    for (let y = 10; y < 16; y++)
      for (let x = 10; x < 16; x++) {
        blockOrder[y * G + x] = o++;
        vis[y * G + x] = 1;
      }
    // Seed BFS neighbors
    const dirs = [-1, 0, 1, 0, 0, -1, 0, 1];
    for (let y = 10; y < 16; y++)
      for (let x = 10; x < 16; x++)
        for (let d = 0; d < 8; d += 2) {
          const nx = x + dirs[d],
            ny = y + dirs[d + 1],
            ni = ny * G + nx;
          if (nx >= 0 && nx < G && ny >= 0 && ny < G && !vis[ni]) {
            vis[ni] = 1;
            q.push(nx, ny);
          }
        }
    // BFS with directional bias (left/down ~1.4x, right/up ~0.6x)
    for (let qi = 0; qi < q.length; qi += 2) {
      const x = q[qi],
        y = q[qi + 1],
        dist = Math.hypot(x - 12.5, y - 12.5);
      let p =
        Math.max(0, 1 - dist / 14) *
        (x < 12.5 ? 1.4 : 0.6) *
        (y > 12.5 ? 1.4 : 0.6);
      if (xr() < p) {
        blockOrder[y * G + x] = o++;
        for (let d = 0; d < 8; d += 2) {
          const nx = x + dirs[d],
            ny = y + dirs[d + 1],
            ni = ny * G + nx;
          if (nx >= 0 && nx < G && ny >= 0 && ny < G && !vis[ni]) {
            vis[ni] = 1;
            q.push(nx, ny);
          }
        }
      }
    }
    // Corner carving + orphan blocks
    for (let y = 0; y < 3; y++)
      for (let x = G - 3; x < G; x++) blockOrder[y * G + x] = 0xffff;
    for (let y = G - 3; y < G; y++)
      for (let x = 0; x < 3; x++) blockOrder[y * G + x] = 0xffff;
    for (const [ox, oy] of [
      [3, 4],
      [20, 18],
      [5, 21],
    ])
      if (blockOrder[oy * G + ox] === 0xffff) blockOrder[oy * G + ox] = o++;
    maxBlockOrder = o - 1;
  }

  let cachedThreshold = -1;
  let cachedClipPath = new Path2D();

  // ———————————————————————— HOVER CANVAS ————————————————————————
  const hoverCanvas = document.createElement("canvas");
  hoverCanvas.width = hoverCanvas.height = HOVER_CANVAS_SIZE;
  hoverCanvas.className = "glitch-canvas";
  container.appendChild(hoverCanvas);
  const hoverCtx = hoverCanvas.getContext("2d");

  // ———————————————————————— DISPATCH HELPER ————————————————————————
  function dispatchGlitchState(state) {
    glitchState = state;
    document.dispatchEvent(
      new CustomEvent("glitch-state-change", {
        detail: { state },
      }),
    );
  }

  // ———————————————————————— STATE TRANSITIONS ————————————————————————
  function canInteract() {
    return (
      navState === "closed" && !isCubeExploding && glitchState !== "exploding"
    );
  }

  function transitionToEnhanced() {
    if (
      !canInteract() ||
      glitchState === "enhanced" ||
      glitchState === "holding" ||
      glitchState === "exploding"
    )
      return;
    dispatchGlitchState("enhanced");
    hoverCanvas.classList.add("active");
    startHoverLoop();
  }

  function transitionToDormant() {
    if (glitchState === "exploding") return;
    cancelAnimationFrame(holdRafId);
    cancelAnimationFrame(hoverRafId);
    holdRafId = 0;
    hoverRafId = 0;
    holdProgress = 0;
    holdStartTime = 0;
    cachedThreshold = -1;
    hoverCanvas.classList.remove("active");
    if (chromaticPass) {
      chromaticPass.enabled = false;
      chromaticPass.uniforms.intensity.value = 0;
      chromaticPass.uniforms.aberrationAmount.value = 0;
      chromaticPass.uniforms.glitchLineCount.value = 0;
      chromaticPass.uniforms.colorFlood.value = 0;
      chromaticPass.uniforms.noiseAmount.value = 0;
    }
    dispatchGlitchState("dormant");
  }

  function transitionToHolding() {
    if (glitchState !== "enhanced") return;
    holdStartTime = performance.now();
    holdProgress = 0;
    dispatchGlitchState("holding");
    if (chromaticPass) chromaticPass.enabled = true;
    startHoldLoop();
  }

  function transitionToExploding() {
    dispatchGlitchState("exploding");
    explosionStartTime = performance.now();
    // Haptic: hold-complete + explosion-trigger (§VII)
    navigator.vibrate?.([60, 50, 100]);
    if (liveRegion) liveRegion.textContent = "Navigating to destination.";
    startExplosionLoop();
  }

  // ———————————————————————— HOVER RENDERING ————————————————————————
  function renderHoverFrame() {
    if (!hoverCtx) return; // null 2D context — skip hover rendering (see noiseCtx guard)
    if (glitchState !== "enhanced" && glitchState !== "holding") return;

    const t = performance.now() * 0.001;
    const ctx = hoverCtx;
    const size = HOVER_CANVAS_SIZE;

    ctx.clearRect(0, 0, size, size);

    const hp = holdProgress;
    const revealThreshold = Math.floor(maxBlockOrder * (0.3 + hp * 0.7));

    if (revealThreshold !== cachedThreshold) {
      cachedClipPath = new Path2D();
      for (let i = 0; i < BLOCK_GRID * BLOCK_GRID; i++) {
        if (blockOrder[i] <= revealThreshold) {
          cachedClipPath.rect(
            (i % BLOCK_GRID) * BLOCK_CELL,
            Math.floor(i / BLOCK_GRID) * BLOCK_CELL,
            BLOCK_CELL,
            BLOCK_CELL,
          );
        }
      }
      cachedThreshold = revealThreshold;
    }

    if (reducedMotion.matches) {
      // Clip to block shape, then draw static noise overlay
      ctx.save();
      ctx.clip(cachedClipPath);
      ctx.globalAlpha = 0.15;
      ctx.drawImage(noiseCanvas, 0, 0, size, size);
      ctx.restore();
      return;
    }

    ctx.save();
    ctx.clip(cachedClipPath);

    const off = 3 + hp * 8;
    const anim = Math.sin(t * 2.5) * 2;

    // RGB channel separation via offset noise draws
    ctx.globalAlpha = 0.35 + hp * 0.3;
    ctx.drawImage(noiseCanvas, -off - anim, 0, size, size);
    ctx.globalAlpha = 0.25 + hp * 0.3;
    ctx.drawImage(noiseCanvas, 0, Math.sin(t * 1.8) * 1.5, size, size);
    ctx.globalAlpha = 0.3 + hp * 0.3;
    ctx.drawImage(noiseCanvas, off + anim, Math.cos(t * 3), size, size);

    // Scanlines
    ctx.globalAlpha = 0.08 + hp * 0.12;
    ctx.fillStyle = "#000";
    for (let y = 0; y < size; y += 4) ctx.fillRect(0, y, size, 2);

    // Color tint
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = 0.1 + hp * 0.15;
    ctx.fillStyle = `hsl(${(t * 60) % 360},100%,50%)`;
    ctx.fillRect(0, 0, size, size);

    ctx.restore(); // restore() pops clip, globalCompositeOperation, and globalAlpha
  }

  function startHoverLoop() {
    if (hoverRafId) return;
    function loop() {
      renderHoverFrame();
      hoverRafId = requestAnimationFrame(loop);
    }
    hoverRafId = requestAnimationFrame(loop);
  }

  // ———————————————————————— HOLD PROGRESSION ————————————————————————
  function startHoldLoop() {
    cancelAnimationFrame(holdRafId);
    function loop() {
      if (glitchState !== "holding") return;
      const elapsed = performance.now() - holdStartTime;
      holdProgress = Math.min(1, elapsed / GLITCH_HOLD_DURATION);

      // Ramp ShaderPass uniforms based on holdProgress
      if (chromaticPass) {
        const t = performance.now() * 0.001;
        chromaticPass.uniforms.time.value = t;

        if (holdProgress < 0.3) {
          // 0-30%: subtle aberration
          chromaticPass.uniforms.intensity.value = (holdProgress / 0.3) * 0.3;
          chromaticPass.uniforms.aberrationAmount.value =
            MAX_ABERRATION * holdProgress;
          chromaticPass.uniforms.glitchLineCount.value = 0;
          chromaticPass.uniforms.colorFlood.value = 0;
          chromaticPass.uniforms.noiseAmount.value = holdProgress * 0.1;
        } else if (holdProgress < 0.7) {
          // 30-70%: noticeable intensity with noise
          const p = (holdProgress - 0.3) / 0.4;
          chromaticPass.uniforms.intensity.value = 0.3 + p * 0.4;
          chromaticPass.uniforms.aberrationAmount.value =
            MAX_ABERRATION * (0.3 + p * 0.4);
          chromaticPass.uniforms.glitchLineCount.value = p * 8;
          chromaticPass.uniforms.colorFlood.value = p * 0.15;
          chromaticPass.uniforms.noiseAmount.value = 0.1 + p * 0.3;
        } else {
          // 70-100%: strong aberration approaching max
          const p = (holdProgress - 0.7) / 0.3;
          chromaticPass.uniforms.intensity.value = 0.7 + p * 0.3;
          chromaticPass.uniforms.aberrationAmount.value =
            MAX_ABERRATION * (0.7 + p * 0.3);
          chromaticPass.uniforms.glitchLineCount.value = 8 + p * 6;
          chromaticPass.uniforms.colorFlood.value = 0.15 + p * 0.2;
          chromaticPass.uniforms.noiseAmount.value = 0.4 + p * 0.3;
        }
      }

      if (holdProgress >= 1) {
        transitionToExploding();
        return;
      }

      holdRafId = requestAnimationFrame(loop);
    }
    holdRafId = requestAnimationFrame(loop);
  }

  // ———————————————————————— EXPLOSION ————————————————————————

  // ChromaticGlitchPass GLSL shader
  const chromaticGlitchShader = {
    uniforms: {
      tDiffuse: { value: null },
      intensity: { value: 0.0 },
      time: { value: 0.0 },
      aberrationAmount: { value: 0.0 },
      glitchLineCount: { value: 0.0 },
      colorFlood: { value: 0.0 },
      noiseAmount: { value: 0.0 },
    },
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader: `uniform sampler2D tDiffuse;uniform float intensity,time,aberrationAmount,glitchLineCount,colorFlood,noiseAmount;varying vec2 vUv;
float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*0.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
void main(){vec2 uv=vUv;float le=0.0;
if(glitchLineCount>0.0){float ly=floor(uv.y*40.0)/40.0;float ln=hash(vec2(ly,floor(time*8.0)));le=(ln-0.5)*0.03*intensity*step(1.0-glitchLineCount/40.0,ln);}
float ab=aberrationAmount*intensity;float r=texture2D(tDiffuse,vec2(uv.x-ab+le,uv.y)).r;float g=texture2D(tDiffuse,vec2(uv.x+le*0.5,uv.y)).g;float b=texture2D(tDiffuse,vec2(uv.x+ab+le,uv.y)).b;vec3 c=vec3(r,g,b);
if(noiseAmount>0.0){c=mix(c,vec3(hash(uv*500.0+time*10.0)),noiseAmount*0.3*intensity);}
if(colorFlood>0.0){float a=time*3.0+uv.y*6.28;c=mix(c,vec3(0.5+0.5*sin(a),0.5+0.5*sin(a+2.09),0.5+0.5*sin(a+4.19)),colorFlood*intensity);}
gl_FragColor=vec4(c,1.0);}`,
  };

  function createChromaticPass() {
    chromaticPass = new ShaderPass(chromaticGlitchShader);
    chromaticPass.enabled = false;
    return chromaticPass;
  }

  function startExplosionLoop() {
    cancelAnimationFrame(holdRafId);
    holdRafId = 0;

    // Hide hover canvas during explosion
    hoverCanvas.classList.remove("active");
    cancelAnimationFrame(hoverRafId);
    hoverRafId = 0;

    if (reducedMotion.matches) {
      // Reduced motion: quick brightness flash via colorFlood only (~300ms)
      if (chromaticPass) {
        chromaticPass.enabled = true;
        chromaticPass.uniforms.intensity.value = 1;
      }
      const flashStart = performance.now();
      function flashLoop() {
        const elapsed = performance.now() - flashStart;
        const p = Math.min(1, elapsed / 300);
        if (chromaticPass) {
          chromaticPass.uniforms.colorFlood.value = p;
          chromaticPass.uniforms.aberrationAmount.value = 0;
          chromaticPass.uniforms.glitchLineCount.value = 0;
          chromaticPass.uniforms.noiseAmount.value = 0;
        }
        if (p >= 1) {
          navigate();
          return;
        }
        explosionRafId = requestAnimationFrame(flashLoop);
      }
      explosionRafId = requestAnimationFrame(flashLoop);
      return;
    }

    // Mobile-optimized explosion: reduced complexity (FR-024)
    const maxLines = isMobile ? 8 : 20;
    const maxNoise = isMobile ? 0.5 : 1.0;

    function explosionLoop() {
      const elapsed = performance.now() - explosionStartTime;
      const p = Math.min(1, elapsed / GLITCH_EXPLOSION_DURATION);

      if (chromaticPass) {
        const t = performance.now() * 0.001;
        chromaticPass.uniforms.time.value = t;
        chromaticPass.uniforms.intensity.value = 1;
        chromaticPass.uniforms.aberrationAmount.value =
          MAX_ABERRATION * (0.7 + p * 0.3);
        chromaticPass.uniforms.glitchLineCount.value = p * maxLines;
        chromaticPass.uniforms.colorFlood.value = p;
        chromaticPass.uniforms.noiseAmount.value = p * maxNoise;
      }

      if (p >= 1) {
        navigate();
        return;
      }

      explosionRafId = requestAnimationFrame(explosionLoop);
    }
    explosionRafId = requestAnimationFrame(explosionLoop);
  }

  function navigate() {
    if (hasNavigated) return;
    hasNavigated = true;
    window.location.href = GLITCH_DESTINATION_URL;
  }

  // ———————————————————————— POINTER EVENTS ————————————————————————

  // stopPropagation: prevent glitch clicks from triggering cube hold (FR-020)
  container.addEventListener(
    "mousedown",
    (e) => {
      e.stopPropagation();
      if (!canInteract()) return;
      if (glitchState === "dormant") transitionToEnhanced();
      transitionToHolding();
    },
    { signal },
  );

  container.addEventListener(
    "touchstart",
    (e) => {
      e.stopPropagation();
      if (!canInteract()) return;
      if (glitchState === "dormant") transitionToEnhanced();
      transitionToHolding();
    },
    { signal },
  );

  container.addEventListener(
    "mouseup",
    (e) => {
      e.stopPropagation();
      if (glitchState === "holding") transitionToDormant();
    },
    { signal },
  );

  container.addEventListener(
    "touchend",
    (e) => {
      e.stopPropagation();
      if (glitchState === "holding") transitionToDormant();
    },
    { signal },
  );

  container.addEventListener(
    "touchcancel",
    (e) => {
      e.stopPropagation();
      if (glitchState === "holding") transitionToDormant();
    },
    { signal },
  );

  // Hover: desktop pointer enter/leave
  container.addEventListener(
    "pointerenter",
    () => {
      if (canInteract() && glitchState === "dormant") {
        transitionToEnhanced();
      }
    },
    { signal },
  );

  container.addEventListener(
    "pointerleave",
    () => {
      if (glitchState === "enhanced") {
        transitionToDormant();
      }
    },
    { signal },
  );

  // Document-level mouseup: cancel hold if pointer dragged off container
  document.addEventListener(
    "mouseup",
    () => {
      if (glitchState === "holding") transitionToDormant();
    },
    { signal },
  );

  // Window blur: cancel pointer-initiated holds on tab switch
  window.addEventListener(
    "blur",
    () => {
      if (glitchState === "holding" || glitchState === "enhanced") {
        transitionToDormant();
      }
    },
    { signal },
  );

  // ———————————————————————— KEYBOARD EVENTS ————————————————————————

  document.addEventListener(
    "keyboard-action",
    (e) => {
      const { action } = e.detail;
      if (action === "backtick-hold-start") {
        if (!canInteract()) return;
        transitionToEnhanced();
        transitionToHolding();
      } else if (action === "backtick-hold-end") {
        if (glitchState !== "exploding") {
          transitionToDormant();
        }
      }
    },
    { signal },
  );

  // ———————————————————————— INTER-MODULE EVENTS ————————————————————————

  // Suppress glitch during cube explosion (FR-012)
  document.addEventListener(
    "cube-state-change",
    (e) => {
      isCubeExploding = e.detail.state === "exploding";
      if (isCubeExploding && glitchState !== "dormant") {
        transitionToDormant();
      }
    },
    { signal },
  );

  // Suppress glitch when nav opens
  document.addEventListener(
    "nav-state-change",
    (e) => {
      navState = e.detail.state;
      if (navState !== "closed" && glitchState !== "dormant") {
        transitionToDormant();
      }
    },
    { signal },
  );

  // ———————————————————————— SHADERPASS REGISTRATION ————————————————————————

  // Two-event handshake: composer-ready (signal) + glitch-pass-register (pass handoff)
  // Keeps EffectComposer exclusively in main.js per §VIII
  document.addEventListener(
    "composer-ready",
    () => {
      const pass = createChromaticPass();
      document.dispatchEvent(
        new CustomEvent("glitch-pass-register", {
          detail: {
            pass,
            insertAfter: "UnrealBloomPass",
          },
        }),
      );
    },
    { signal, once: true },
  );

  // ———————————————————————— CLEANUP ————————————————————————

  function cleanup() {
    cancelAnimationFrame(holdRafId);
    cancelAnimationFrame(hoverRafId);
    cancelAnimationFrame(explosionRafId);
    ac.abort();
    if (chromaticPass) {
      chromaticPass.dispose();
      chromaticPass = null;
    }
  }

  window.addEventListener("pagehide", cleanup, { signal });
  window.addEventListener("beforeunload", cleanup, { signal });
}
