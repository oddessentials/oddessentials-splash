import './styles.css';
import './nav.js';
import './keyboard.js';
import './glitch.js';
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

  const isMobile =
    /Mobi|Android|iPhone|iPad|iPod|webOS|BlackBerry|IEMobile|Opera Mini/i.test(
      navigator.userAgent
    ) || window.innerWidth < 768;
  const MAX_DPR = isMobile ? 1.5 : 2;

  const TEXTURES = [
    "/img/ascii-02.svg",
    "/img/ascii-03.svg",
    "/img/ascii-04.svg",
    "/img/ascii-01.svg"
  ];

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
    antialias: !isMobile,
    alpha: false,
    powerPreference: "high-performance"
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_DPR));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  document.body.appendChild(renderer.domElement);
  renderer.domElement.setAttribute('role', 'img');
  renderer.domElement.setAttribute('aria-label', 'Interactive rotating 3D ASCII cube');

  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const MAX_ANISOTROPY = isMobile ? Math.min(4, maxAniso) : maxAniso;

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(
    new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      isMobile ? 0.6 : 0.9,
      0.4,
      isMobile ? 0.85 : 0.6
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

  const loader = new THREE.TextureLoader();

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
    const textures = new Array(TEXTURES.length);
    let texturesReadyCount = 0;

    const configureTexture = (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = MAX_ANISOTROPY;
    };

    const primaryTex = await loader.loadAsync(TEXTURES[0]);
    configureTexture(primaryTex);
    textures[0] = primaryTex;
    texturesReadyCount = 1;

    (async () => {
      for (let i = 1; i < TEXTURES.length; i++) {
        try {
          const tex = await loader.loadAsync(TEXTURES[i]);
          configureTexture(tex);
          textures[i] = tex;
          texturesReadyCount++;
        } catch (err) {
          console.error("Failed to load texture:", TEXTURES[i], err);
        }
      }
    })();

    const material = new THREE.ShaderMaterial({
      uniforms: {
        tex1: { value: textures[0] },
        tex2: { value: textures[0] },
        mixRatio: { value: 0 },
        time: { value: 0 },
        reveal: { value: 0 },
        holdProgress: { value: 0.0 },
        globalGreen: { value: 0.0 },
        opacity: { value: 1.0 }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D tex1, tex2;
        uniform float mixRatio, time, reveal, holdProgress, globalGreen, opacity;
        varying vec2 vUv;
        void main() {
          vec4 base = mix(texture2D(tex1, vUv), texture2D(tex2, vUv), mixRatio);
          float idxNorm = (floor(vUv.x*120.) + floor((1.-vUv.y)*40.)) / (120.*40.);
          float typeMask = step(idxNorm, reveal);
          float edge = 1.0 - smoothstep(0.0,0.1,abs(vUv.x-0.5)) * smoothstep(0.0,0.1,abs(vUv.y-0.5));
          base.rgb += edge * 0.15 * sin(time*3.);
          float mask = step(0.05, base.a);
          vec4 col = base * typeMask * mask;
          float sweep = step(1.0-holdProgress, vUv.y) * mask;
          col.rgb = mix(col.rgb, vec3(0.,1.,0.), max(sweep, globalGreen*mask));
          gl_FragColor = vec4(col.rgb, col.a * opacity);
        }
      `,
      transparent: true
    });

    const cube = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.2, 2.2), material);
    scene.add(cube);

    // ———————————————————————— PARTICLES ————————————————————————
    const particleCount = isMobile ? 300 : 800;
    const particles = new THREE.Group();
    scene.add(particles);

    for (let i = 0; i < particleCount; i++) {
      let sprite;
      let scale = isMobile ? 0.18 : 0.14;

      if (Math.random() < 0.05) {
        const mat = goldenMats[Math.floor(Math.random() * goldenMats.length)];
        sprite = new THREE.Sprite(mat);
        scale = isMobile ? 0.38 : 0.3;
      } else {
        sprite = new THREE.Sprite(Math.random() < 0.5 ? sharedMat1 : sharedMat0);
      }

      sprite.scale.setScalar(scale);

      const r = 4 + Math.random() * 4;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI;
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

    const startHold = () => {
      clearTimeout(holdTimeout);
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
          material.uniforms.globalGreen.value = 1.0;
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
        material.uniforms.globalGreen.value = 0;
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
      if (isExploding || texturesReadyCount < 2) return;
      currentFrame = (currentFrame + 1) % texturesReadyCount;
      const nextTex = textures[currentFrame] || textures[0];
      material.uniforms.tex2.value = nextTex;
      transitionStart = performance.now();
      isTransitioning = true;
    }, CYCLE_DURATION);

    window.addEventListener("resize", () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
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
      material.uniforms.time.value = elapsed;
      material.uniforms.reveal.value = Math.min(1, elapsed / TYPE_DURATION);

      if (isPointerDown && !isExploding) {
        holdProgress = Math.min(1, (performance.now() - holdStartTime) / HOLD_DURATION);
        material.uniforms.holdProgress.value = holdProgress;
        if (!rapidSpinActivated && holdProgress >= RAPID_SPIN_THRESHOLD) {
          rapidSpinActivated = true;
          if (canVibrate) haptic.medium();
        }
      } else if (!isExploding) {
        holdProgress *= Math.pow(0.85, dt60);
        material.uniforms.holdProgress.value = holdProgress;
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

        velX += (targetRotX - cube.rotation.x) * spring;
        velY += (targetRotY - cube.rotation.y) * spring;
        velX *= damping;
        velY *= damping;
        cube.rotation.x += velX;
        cube.rotation.y += velY;
      }

      if (isTransitioning && !isExploding) {
        const p = Math.min(1, (performance.now() - transitionStart) / TRANSITION_DURATION);
        material.uniforms.mixRatio.value = p;
        if (p >= 1) {
          material.uniforms.tex1.value = material.uniforms.tex2.value;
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

        p.rotation.z += 0.01 * dt60;
      });

      particles.rotation.y = elapsed * 0.03;

      if (isExploding) {
        const t = (performance.now() - explodeStart) / 1000;
        const p = Math.min(t / 1.2, 1);
        const s = 2.2 * (1 + p * 2.5);
        cube.scale.set(s, s, s);
        cube.rotation.x += 0.04 * dt60;
        cube.rotation.y += 0.06 * dt60;
        material.uniforms.opacity.value = 1 - p;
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

      cube.geometry.dispose();
      material.dispose();
      digit0Tex.dispose();
      digit1Tex.dispose();
      sharedMat0.dispose();
      sharedMat1.dispose();
      goldenMats.forEach(m => { m.map.dispose(); m.dispose(); });
      textures.forEach(t => { if (t) t.dispose(); });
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