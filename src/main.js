import './styles.css';
import './nav.js';
import './keyboard.js';
import './glitch.js';
import { PRESET } from './device.js';
import { GRID_W, GRID_H, CHARS, FRAMES } from './frames.js';
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";

// ———————————————————————— GLOBAL GUARD ————————————————————————
const GLOBAL_FLAG = "__OE_ASCII_CUBE_INITED__";
if (typeof window !== "undefined" && window[GLOBAL_FLAG]) {
  console.warn("ASCII cube already initialized — skipping duplicate mount.");
} else {
  if (typeof window !== "undefined") window[GLOBAL_FLAG] = true;

  const loadingEl = document.getElementById("loading");
  const canVibrate = typeof navigator.vibrate === "function";
  const haptic = {
    light: () => navigator.vibrate?.(20),
    medium: () => navigator.vibrate?.(40),
    success: () => navigator.vibrate?.([60, 50, 100])
  };


  const CYCLE_DURATION = 4300;
  const TRANSITION_DURATION = 1500;
  const TYPE_DURATION = 3.0;
  const HOLD_DURATION = 3000;
  const RAPID_SPIN_THRESHOLD = 0.7;
  const CUBE_DESTINATION_URL = "/apply/";

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);

  const camera = new THREE.PerspectiveCamera(
    40,
    window.innerWidth / window.innerHeight,
    0.1,
    100
  );
  camera.position.set(0, 0, 6.5);

  const renderer = new THREE.WebGLRenderer({
    antialias: PRESET.antialias,
    alpha: false,
    powerPreference: "high-performance"
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, PRESET.maxDpr));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  document.body.appendChild(renderer.domElement);
  renderer.domElement.setAttribute('role', 'img');
  renderer.domElement.setAttribute('aria-label', 'Interactive rotating 3D ASCII cube');

  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const MAX_ANISOTROPY = Math.min(PRESET.maxAnisotropy, maxAniso);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(
    new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      PRESET.bloom.strength,
      PRESET.bloom.radius,
      PRESET.bloom.threshold
    )
  );

  // ———————————————————————— GLITCH PASS REGISTRATION ————————————————————————
  // Two-event handshake: composer-ready (signal only) + glitch-pass-register (pass handoff)
  // EffectComposer ownership stays exclusively in main.js per §VIII
  document.addEventListener('glitch-pass-register', (e) => {
    const { pass } = e.detail;
    const targetIndex = composer.passes.findIndex(p =>
      p instanceof UnrealBloomPass
    );
    if (targetIndex !== -1) {
      composer.insertPass(pass, targetIndex + 1);
    } else {
      composer.addPass(pass);
    }
  }, { once: true });

  // Signal that EffectComposer is ready for pass registration
  document.dispatchEvent(new CustomEvent('composer-ready', { detail: {} }));

  scene.add(new THREE.AmbientLight(0x404040, 0.6));
  scene.add(((l) => (l.position.set(-5, 3, 5), l.color.setHex(0x00ffff), l.intensity = 1.2, l))(new THREE.DirectionalLight()));
  scene.add(((l) => (l.position.set(5, -2, 4), l.color.setHex(0xff00ff), l.intensity = 1.0, l))(new THREE.DirectionalLight()));
  scene.add(((l) => (l.position.set(2, 4, 3), l.intensity = 0.4, l))(new THREE.DirectionalLight(0xffffff)));

  // ———————————————————————— STATIC CANVAS TEXTURES ————————————————————————
  function createStaticCanvasTexture(canvas) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.anisotropy = MAX_ANISOTROPY;
    tex.generateMipmaps = false;
    tex.needsUpdate = true; // uploads once and never again
    return tex;
  }

  function makeDigitCanvas(char) {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = "#ffffff";
    ctx.font = "48px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(char, 32, 36);
    return c;
  }

  function makeGoldenCanvas(text) {
    const c = document.createElement("canvas");
    c.width = 320;
    c.height = 96;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, 320, 96);
    ctx.fillStyle = "#ffffff";
    ctx.font = '48px "Times New Roman", Times, serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 160, 48);
    return c;
  }

  const goldenTexts = ["φ = 1.618…", "Ri = Ro / φ", "S = Ro / φ²"];

  const digit0Tex = createStaticCanvasTexture(makeDigitCanvas("0"));
  const digit1Tex = createStaticCanvasTexture(makeDigitCanvas("1"));

  const sharedMat0 = new THREE.SpriteMaterial({
    map: digit0Tex,
    color: 0xffffff,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const sharedMat1 = new THREE.SpriteMaterial({
    map: digit1Tex,
    color: 0xffffff,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });

  const goldenMats = goldenTexts.map(text => new THREE.SpriteMaterial({
    map: createStaticCanvasTexture(makeGoldenCanvas(text)),
    color: 0xffffff,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }));

  // ———————————————————————— MAIN INIT ————————————————————————
  let rafId = 0;
  let cycleIntervalId = 0;

  (async () => {
    // ———————————————————————— GLYPH ATLAS + FRAME DATA ————————————————————————
    const TILE_W = 96, TILE_H = 160;
    const atlasCanvas = document.createElement("canvas");
    atlasCanvas.width = TILE_W * CHARS.length;
    atlasCanvas.height = TILE_H;
    {
      const ctx = atlasCanvas.getContext("2d");
      ctx.clearRect(0, 0, atlasCanvas.width, atlasCanvas.height);
      ctx.fillStyle = "#ffffff";
      ctx.font = '104px "Fira Code", "Cascadia Code", Consolas, "Courier New", monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      CHARS.forEach((ch, i) => ctx.fillText(ch, i * TILE_W + TILE_W / 2, TILE_H / 2 + 6));
    }
    const atlasTex = new THREE.CanvasTexture(atlasCanvas);
    atlasTex.colorSpace = THREE.SRGBColorSpace;
    atlasTex.minFilter = THREE.LinearMipmapLinearFilter;
    atlasTex.magFilter = THREE.LinearFilter;
    atlasTex.wrapS = atlasTex.wrapT = THREE.ClampToEdgeWrapping;
    atlasTex.anisotropy = MAX_ANISOTROPY;
    atlasTex.generateMipmaps = true;
    atlasTex.needsUpdate = true;

    const frames = FRAMES.map(rle => {
      const data = new Uint8Array(GRID_W * GRID_H);
      let p = 0;
      for (const m of rle.matchAll(/([a-k])(\d+)/g)) {
        const v = m[1].charCodeAt(0) - 97, n = +m[2];
        data.fill(v, p, p + n);
        p += n;
      }
      const t = new THREE.DataTexture(data, GRID_W, GRID_H, THREE.RedFormat, THREE.UnsignedByteType);
      t.minFilter = t.magFilter = THREE.NearestFilter;
      t.flipY = true;
      t.needsUpdate = true;
      return t;
    });

    const uniforms = {
      atlas: { value: atlasTex },
      frameA: { value: frames[0] },
      frameB: { value: frames[0] },
      grid: { value: new THREE.Vector2(GRID_W, GRID_H) },
      nChars: { value: CHARS.length },
      mixRatio: { value: 0 },
      time: { value: 0 },
      reveal: { value: 0 },
      holdProgress: { value: 0.0 },
      globalGreen: { value: 0.0 },
      opacity: { value: 1.0 },
      hoverPoint: { value: new THREE.Vector3(0, 0, 100) },
      hoverAmt: { value: 0.0 },
      rippleOrigin: { value: new THREE.Vector3(0, 0, 100) },
      rippleTime: { value: -1.0 },
      lightA: { value: new THREE.Color(0x2f8cff) },
      lightB: { value: new THREE.Color(0xff2fc8) }
    };

    const vertexShader = `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vNormal;
      void main() {
        vUv = uv;
        vNormal = normalize(mat3(modelMatrix) * normal);
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `;
    const fragmentShader = `
      uniform sampler2D atlas, frameA, frameB;
      uniform vec2 grid;
      uniform float nChars, mixRatio, time, reveal, holdProgress, globalGreen, opacity, hoverAmt, rippleTime;
      uniform vec3 hoverPoint, rippleOrigin, lightA, lightB;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vNormal;
      float hash(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
      float glyph(float idx, vec2 local) { return texture2D(atlas, vec2((idx + local.x) / nChars, local.y)).a; }
      void main() {
        vec2 g = vUv * grid;
        vec2 cell = floor(g);
        vec2 local = fract(g);
        vec2 cuv = (cell + 0.5) / grid;
        float ia = floor(texture2D(frameA, cuv).r * 255.0 + 0.5);
        float ib = floor(texture2D(frameB, cuv).r * 255.0 + 0.5);
        float h = hash(cell);
        float settle = smoothstep(h - 0.2, h + 0.2, mixRatio);
        float raining = (1.0 - abs(settle * 2.0 - 1.0)) * step(0.35, hash(cell + 7.0)) * step(0.001, mixRatio) * step(mixRatio, 0.999);
        float ir = floor(hash(cell + floor(time * 14.0)) * nChars);
        float cov = mix(glyph(ia, local), glyph(ib, local), settle);
        cov = mix(cov, glyph(ir, local), raining);
        cov = smoothstep(0.18, 0.62, cov);
        float idxNorm = (cell.x + (grid.y - 1.0 - cell.y) * grid.x) / (grid.x * grid.y);
        float typeMask = step(idxNorm, reveal);
        vec3 n = normalize(vNormal);
        float la = max(dot(n, normalize(vec3(-5.0, 3.0, 5.0))), 0.0);
        float lb = max(dot(n, normalize(vec3(5.0, -2.0, 4.0))), 0.0);
        vec3 tint = vec3(0.58) + lightA * la * 0.5 + lightB * lb * 0.32;
        float edge = 1.0 - smoothstep(0.0, 0.1, abs(vUv.x - 0.5)) * smoothstep(0.0, 0.1, abs(vUv.y - 0.5));
        float hover = hoverAmt * exp(-pow(distance(vWorldPos, hoverPoint) * 1.6, 2.0));
        float rd = distance(vWorldPos, rippleOrigin) - rippleTime * 4.0;
        float ring = step(0.0, rippleTime) * exp(-rd * rd * 12.0) * exp(-rippleTime * 2.2);
        float boost = 1.0 + hover * 1.6 + ring * 2.5 + raining * 0.8;
        vec3 col = tint * boost + edge * 0.15 * sin(time * 3.0);
        float sweep = step(1.0 - holdProgress, vUv.y);
        col = mix(col, vec3(0.0, 1.0, 0.0), max(sweep, globalGreen));
        col *= gl_FrontFacing ? 1.0 : 0.22;
        gl_FragColor = vec4(col, cov * typeMask * opacity);
      }
    `;

    const material = new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, transparent: true, side: THREE.FrontSide });
    const backMaterial = new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, transparent: true, side: THREE.BackSide, depthWrite: false });

    const cubeGeometry = new THREE.BoxGeometry(2.2, 2.2, 2.2);
    const cube = new THREE.Mesh(cubeGeometry, material);
    const cubeBack = new THREE.Mesh(cubeGeometry, backMaterial);
    cubeBack.renderOrder = -1;
    cube.add(cubeBack);
    scene.add(cube);

    // ———————————————————————— PARTICLES ————————————————————————
    const particleCount = PRESET.particleCount;
    const particles = new THREE.Group();
    scene.add(particles);

    for (let i = 0; i < particleCount; i++) {
      let sprite;
      let scale = PRESET.particleScale;

      if (Math.random() < 0.05) {
        const mat = goldenMats[Math.floor(Math.random() * goldenMats.length)];
        sprite = new THREE.Sprite(mat);
        scale = PRESET.goldenScale;
      } else {
        sprite = new THREE.Sprite(Math.random() < 0.5 ? sharedMat1 : sharedMat0);
      }

      sprite.scale.setScalar(scale);

      const r = Math.cbrt(64 + Math.random() * (512 - 64));
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(1 - 2 * Math.random());
      const s = Math.sin(phi);
      sprite.position.set(
        r * s * Math.cos(theta),
        r * s * Math.sin(theta),
        r * Math.cos(phi)
      );

      sprite.userData.vx = (Math.random() - 0.5) * 0.003;
      sprite.userData.vy = (Math.random() - 0.5) * 0.003;
      sprite.userData.vz = (Math.random() - 0.5) * 0.003;

      particles.add(sprite);
    }

    // ———————————————————————— INTERACTION ————————————————————————
    let pointerX = 0, pointerY = 0, isPointerDown = false;
    let holdTimeout = null, holdStartTime = 0;
    let holdProgress = 0, isExploding = false, explodeStart = 0;
    let hasNavigated = false, rapidSpinActivated = false;
    let isGlitchExploding = false;
    let targetRotX = 0, targetRotY = 0, velX = 0, velY = 0;
    let holdBaseRotY = 0, lastElapsed = 0;
    const spring = 0.2, damping = 0.85;
    const liveRegion = document.querySelector('[aria-live="polite"]');

    const updatePointer = (x, y) => {
      pointerX = (x / window.innerWidth) * 2 - 1;
      pointerY = -(y / window.innerHeight) * 2 + 1;
    };

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let rippleClock = -1;

    const startHold = () => {
      clearTimeout(holdTimeout);
      rippleClock = 0;
      holdStartTime = performance.now();
      rapidSpinActivated = false;
      if (canVibrate) haptic.light();
      holdTimeout = setTimeout(() => {
        if (!isExploding) {
          isExploding = true;
          document.dispatchEvent(new CustomEvent('cube-state-change', {
            detail: { state: 'exploding' }
          }));
          explodeStart = performance.now();
          uniforms.globalGreen.value = 1.0;
          holdProgress = 1.0;
          if (canVibrate) haptic.success();
          if (liveRegion) liveRegion.textContent = 'Hold complete. Navigating to the Incubation Application.';
        }
      }, HOLD_DURATION);
    };

    const handleDown = (x, y) => {
      if (isExploding || isGlitchExploding) return;
      if (navPanel && navPanel.classList.contains('open')) return;
      isPointerDown = true;
      updatePointer(x, y);
      holdBaseRotY = targetRotY - pointerX * 0.5;
      startHold();
    };

    const handleUp = () => {
      if (!isPointerDown) return;
      isPointerDown = false;
      clearTimeout(holdTimeout);
      if (!isExploding) {
        uniforms.globalGreen.value = 0;
        if (canVibrate && holdProgress > 0.1) haptic.light();
      }
    };

    // Guard: ignore events originating from nav elements
    const navPanel = document.getElementById('navPanel');
    const navTrigger = document.getElementById('navTrigger');
    const isNavEvent = (e) =>
      (navPanel && navPanel.contains(e.target)) || (navTrigger && navTrigger.contains(e.target));

    const ac = new AbortController();
    const add = (t, h) => document.addEventListener(t, h, { signal: ac.signal });
    const addNP = (t, h) => document.addEventListener(t, h, { passive: false, signal: ac.signal });

    // Suppress cube hold during glitch explosion (bidirectional suppression)
    add('glitch-state-change', (e) => {
      isGlitchExploding = e.detail.state === 'exploding';
    });

    add("mousedown", e => { if (!isNavEvent(e)) handleDown(e.clientX, e.clientY); });
    add("mousemove", e => { if (!isNavEvent(e)) updatePointer(e.clientX, e.clientY); });
    add("mouseup", handleUp);
    add("mouseleave", handleUp);
    add("touchstart", e => { if (!isNavEvent(e) && e.touches.length) handleDown(e.touches[0].clientX, e.touches[0].clientY); });
    addNP("touchmove", e => { e.preventDefault(); if (!isNavEvent(e) && e.touches.length) updatePointer(e.touches[0].clientX, e.touches[0].clientY); });
    add("touchend", handleUp);
    add("touchcancel", handleUp);

    addNP("contextmenu", e => e.preventDefault());
    addNP("selectstart", e => e.preventDefault());
    addNP("dragstart", e => e.preventDefault());

    // ———————————————————————— KEYBOARD ACTION HANDLER ————————————————————————
    add('keyboard-action', (e) => {
      const { action } = e.detail;
      if (action === 'space-hold-start') {
        if (isExploding || isGlitchExploding) return;
        isPointerDown = true;
        holdBaseRotY = Math.round(targetRotY / (Math.PI * 2)) * Math.PI * 2;
        pointerX = 0;
        pointerY = 0;
        startHold();
        if (liveRegion) liveRegion.textContent = 'Cube centered';
      } else if (action === 'space-hold-end') {
        handleUp();
        if (liveRegion) liveRegion.textContent = '';
      }
    });

    // ———————————————————————— NAV STATE THROTTLE (FR-014/015/016) ————————————————————————
    let throttleInterval = 0;
    let lastRenderTime = 0;
    add("nav-state-change", function (e) {
      throttleInterval = e.detail.state === "maximized" ? 66 : 0;
    });

    // ———————————————————————— ANIMATION LOOP ————————————————————————
    let currentFrame = 0, transitionStart = 0, isTransitioning = false;

    cycleIntervalId = window.setInterval(() => {
      if (isExploding) return;
      currentFrame = (currentFrame + 1) % frames.length;
      uniforms.frameB.value = frames[currentFrame];
      transitionStart = performance.now();
      isTransitioning = true;
    }, CYCLE_DURATION);

    window.addEventListener("resize", () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, PRESET.maxDpr));
      renderer.setSize(window.innerWidth, window.innerHeight);
      composer.setSize(window.innerWidth, window.innerHeight);
    }, { signal: ac.signal });

    const clock = new THREE.Clock();

    function animate(now) {
      rafId = requestAnimationFrame(animate);
      if (throttleInterval && now - lastRenderTime < throttleInterval) return;
      lastRenderTime = now;
      const elapsed = clock.getElapsedTime();
      const dt60 = Math.min((elapsed - lastElapsed) * 60, 5);
      lastElapsed = elapsed;
      uniforms.time.value = elapsed;
      uniforms.reveal.value = Math.min(1, elapsed / TYPE_DURATION);

      pointerNdc.set(pointerX, pointerY);
      raycaster.setFromCamera(pointerNdc, camera);
      const hit = raycaster.intersectObject(cube, false)[0];
      const hoverTarget = hit && !isExploding ? 1 : 0;
      uniforms.hoverAmt.value += (hoverTarget - uniforms.hoverAmt.value) * Math.min(1, 0.15 * dt60);
      if (hit) uniforms.hoverPoint.value.lerp(hit.point, Math.min(1, 0.35 * dt60));
      if (rippleClock >= 0) {
        if (rippleClock === 0) uniforms.rippleOrigin.value.copy(hit ? hit.point : uniforms.hoverPoint.value);
        rippleClock += dt60 / 60;
        uniforms.rippleTime.value = rippleClock;
        if (rippleClock > 2.5) { rippleClock = -1; uniforms.rippleTime.value = -1; }
      }

      if (isPointerDown && !isExploding) {
        holdProgress = Math.min(1, (performance.now() - holdStartTime) / HOLD_DURATION);
        uniforms.holdProgress.value = holdProgress;
        if (!rapidSpinActivated && holdProgress >= RAPID_SPIN_THRESHOLD) {
          rapidSpinActivated = true;
          if (canVibrate) haptic.medium();
        }
      } else if (!isExploding) {
        holdProgress *= Math.pow(0.85, dt60);
        uniforms.holdProgress.value = holdProgress;
      }

      if (!isExploding) {
        if (isPointerDown && rapidSpinActivated) {
          targetRotY += 0.06 * dt60;
          targetRotX += 0.045 * dt60;
        } else if (!isPointerDown) {
          targetRotX = 0;
          targetRotY += 0.004 * dt60;
        } else {
          targetRotX = -pointerY * 0.4;
          targetRotY = holdBaseRotY + pointerX * 0.5;
        }

        const damp = Math.pow(damping, dt60);
        velX += (targetRotX - cube.rotation.x) * spring * dt60;
        velY += (targetRotY - cube.rotation.y) * spring * dt60;
        velX *= damp;
        velY *= damp;
        cube.rotation.x += velX;
        cube.rotation.y += velY;
      }

      if (isTransitioning && !isExploding) {
        const p = Math.min(1, (performance.now() - transitionStart) / TRANSITION_DURATION);
        uniforms.mixRatio.value = p;
        if (p >= 1) {
          uniforms.frameA.value = uniforms.frameB.value;
          uniforms.mixRatio.value = 0;
          isTransitioning = false;
        }
      }

      particles.children.forEach(p => {
        p.position.x += p.userData.vx * dt60;
        p.position.y += p.userData.vy * dt60;
        p.position.z += p.userData.vz * dt60;

        if (isExploding) {
          const gain = Math.pow(1.03, dt60);
          p.userData.vx *= gain;
          p.userData.vy *= gain;
          p.userData.vz *= gain;
        } else if (p.position.length() > 8) {
          p.position.multiplyScalar(0.1);
        }

      });

      particles.rotation.y = elapsed * 0.03;

      if (isExploding) {
        const t = (performance.now() - explodeStart) / 1000;
        const p = Math.min(t / 1.2, 1);
        const s = 2.2 * (1 + p * 2.5);
        cube.scale.set(s, s, s);
        cube.rotation.x += 0.04 * dt60;
        cube.rotation.y += 0.06 * dt60;
        uniforms.opacity.value = 1 - p;
        if (!hasNavigated && t > 1.6) {
          hasNavigated = true;
          if (liveRegion) liveRegion.textContent = 'Navigating to the Incubation Application.';
          window.location.href = CUBE_DESTINATION_URL;
        }
      }

      composer.render();
    }

    if (loadingEl) {
      loadingEl.style.opacity = "0";
      setTimeout(() => loadingEl.remove(), 1200);
    }
    requestAnimationFrame(animate);

    // Cleanup
    let cleanedUp = false;
    const cleanup = () => {
      if (cleanedUp) return; // bound to both pagehide + beforeunload, which can both fire — dispose once
      cleanedUp = true;
      cancelAnimationFrame(rafId);
      clearInterval(cycleIntervalId);
      document.dispatchEvent(new CustomEvent('cube-state-change', {
        detail: { state: 'idle' }
      }));
      ac.abort();

      cubeGeometry.dispose();
      material.dispose();
      backMaterial.dispose();
      atlasTex.dispose();
      frames.forEach(t => t.dispose());
      digit0Tex.dispose();
      digit1Tex.dispose();
      sharedMat0.dispose();
      sharedMat1.dispose();
      goldenMats.forEach(m => { m.map.dispose(); m.dispose(); });
      composer.passes.forEach(p => { if (p.dispose) p.dispose(); });

      renderer.dispose();
      composer.dispose();
      // §V: hand the GPU context back. dispose() frees Three's resources but
      // leaves the WebGL context live; forceContextLoss() releases it. Safe for
      // bfcache — the page already tears down on pagehide and restores via the
      // pageshow/e.persisted fallback below, so no live context is relied upon.
      renderer.forceContextLoss();
      scene.clear();
      if (renderer.domElement.parentNode) {
        document.body.removeChild(renderer.domElement);
      }
      window[GLOBAL_FLAG] = false;

      // Show branded fallback instead of black screen
      const fb = document.getElementById('postCleanupFallback');
      if (fb) fb.classList.add('visible');
    };

    window.addEventListener("pagehide", cleanup);
    window.addEventListener("beforeunload", cleanup);

    // Handle bfcache restore — show fallback and allow click-to-reload
    window.addEventListener("pageshow", (e) => {
      if (e.persisted) {
        const fb = document.getElementById('postCleanupFallback');
        if (fb) {
          fb.classList.add('visible');
          fb.addEventListener('click', () => location.reload(), { once: true });
          fb.addEventListener('keydown', (ev) => {
            if (ev.key === 'Enter' || ev.key === ' ') location.reload();
          }, { once: true });
        }
      }
    });
  })();
}