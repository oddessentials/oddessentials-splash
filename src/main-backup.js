import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";

// -----------------------------------------------------------------------------
// GLOBAL GUARD: prevent multiple initializations (e.g., SPA re-mount, HMR bug)
// -----------------------------------------------------------------------------
const GLOBAL_FLAG = "__OE_ASCII_CUBE_INITED__";
// @ts-ignore
if (typeof window !== "undefined" && window[GLOBAL_FLAG]) {
  console.warn("OddEssentials ASCII cube already initialized; skipping duplicate init.");
} else {
  // @ts-ignore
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

  // NOTE: these should be placed in /public/img/...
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

  scene.add(new THREE.AmbientLight(0x404040, 0.6));
  const rim1 = new THREE.DirectionalLight(0x00ffff, 1.2);
  rim1.position.set(-5, 3, 5);
  scene.add(rim1);

  const rim2 = new THREE.DirectionalLight(0xff00ff, 1.0);
  rim2.position.set(5, -2, 4);
  scene.add(rim2);

  const fill = new THREE.DirectionalLight(0xffffff, 0.4);
  fill.position.set(2, 4, 3);
  scene.add(fill);

  const loader = new THREE.TextureLoader();

  // IDs so we *could* cancel these later if needed
  let rafId = 0;
  let cycleIntervalId = 0;

  (async () => {
    // ---------------------- PROGRESSIVE TEXTURE LOADING ----------------------
    // Allocate texture slots up front
    const textures = new Array(TEXTURES.length);
    let texturesReadyCount = 0;

    const configureTexture = (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      if (!isMobile) t.anisotropy = 16;
    };

    // 1) Load the primary texture FIRST (blocking) so we can show the cube ASAP
    const primaryTex = await loader.loadAsync(TEXTURES[0]);
    configureTexture(primaryTex);
    textures[0] = primaryTex;
    texturesReadyCount = 1;

    // 2) Start loading the remaining textures in the background (non-blocking)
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
    // ------------------------------------------------------------------------

    const material = new THREE.ShaderMaterial();
    material.uniforms = {
      tex1: { value: textures[0] }, // primary texture
      tex2: { value: textures[0] }, // start as same; cycle updates this once others load
      mixRatio: { value: 0 },
      time: { value: 0 },
      reveal: { value: 0 },
      holdProgress: { value: 0.0 },
      globalGreen: { value: 0.0 },
      opacity: { value: 1.0 }
    };

    material.vertexShader = `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `;

    material.fragmentShader = `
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
    `;
    material.transparent = true;

    const cube = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.2, 2.2), material);
    scene.add(cube);

    // ———————————————————————— HYBRID PARTICLES: 95% 1s & 0s + 5% Golden Math ————————————————————————
    const particleCount = isMobile ? 300 : 800;

    function makeDigitTexture(char) {
      const c = document.createElement("canvas");
      c.width = c.height = 64;
      const x = c.getContext("2d");
      x.fillStyle = "#000";
      x.fillRect(0, 0, 64, 64);
      x.fillStyle = "#ffffff";
      x.font = "48px monospace";
      x.textAlign = "center";
      x.textBaseline = "middle";
      x.fillText(char, 32, 36);
      return new THREE.CanvasTexture(c);
    }

    const digit0 = makeDigitTexture("0");
    const digit1 = makeDigitTexture("1");

    const mat0 = new THREE.SpriteMaterial({
      map: digit0,
      color: 0xffffff,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const mat1 = new THREE.SpriteMaterial({
      map: digit1,
      color: 0xffffff,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    const goldenTexts = ["φ = 1.618…", "Ri = Ro / φ", "S = Ro / φ²"];
    const goldenMats = goldenTexts.map((txt) => {
      const cv = document.createElement("canvas");
      cv.width = 320;
      cv.height = 96;
      const cx = cv.getContext("2d");
      cx.fillStyle = "#000";
      cx.fillRect(0, 0, 320, 96);
      cx.fillStyle = "#ffffff";
      cx.font = '48px "Times New Roman", serif';
      cx.textAlign = "center";
      cx.textBaseline = "middle";
      cx.fillText(txt, 160, 48);
      return new THREE.SpriteMaterial({
        map: new THREE.CanvasTexture(cv),
        color: 0xffffff,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
    });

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
        sprite = new THREE.Sprite(Math.random() < 0.5 ? mat1 : mat0);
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

    // ———————————————————————— Interaction & Spring Physics ————————————————————————
    let pointerX = 0,
      pointerY = 0,
      isPointerDown = false,
      holdTimeout = null,
      holdStartTime = 0;
    let holdProgress = 0,
      isExploding = false,
      explodeStart = 0,
      hasNavigated = false,
      rapidSpinActivated = false;
    let targetRotX = 0,
      targetRotY = 0,
      velX = 0,
      velY = 0;
    const spring = 0.2,
      damping = 0.85;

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
          explodeStart = performance.now();
          material.uniforms.globalGreen.value = 1.0;
          holdProgress = 1.0;
          if (canVibrate) haptic.success();
        }
      }, HOLD_DURATION);
    };

    const handleDown = (x, y) => {
      if (isExploding) return;
      isPointerDown = true;
      updatePointer(x, y);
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

    document.addEventListener("contextmenu", (e) => e.preventDefault());
    document.addEventListener("selectstart", (e) => e.preventDefault());
    document.addEventListener("dragstart", (e) => e.preventDefault());

    const add = (t, h) => document.addEventListener(t, h, { passive: false });

    add("mousedown", (e) => handleDown(e.clientX, e.clientY));
    add("mousemove", (e) => updatePointer(e.clientX, e.clientY));
    add("mouseup", handleUp);
    add("mouseleave", handleUp);

    add("touchstart", (e) => {
      if (e.touches.length) handleDown(e.touches[0].clientX, e.touches[0].clientY);
    });
    add("touchmove", (e) => {
      e.preventDefault();
      if (e.touches.length)
        updatePointer(e.touches[0].clientX, e.touches[0].clientY);
    });
    add("touchend", handleUp);
    add("touchcancel", handleUp);

    let currentFrame = 0,
      transitionStart = 0,
      isTransitioning = false;

    cycleIntervalId = window.setInterval(() => {
      if (isExploding) return;
      // Wait until we have at least 2 textures before starting cross-fades
      if (texturesReadyCount < 2) return;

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
    });

    const clock = new THREE.Clock();

    function animate() {
      const elapsed = clock.getElapsedTime();
      material.uniforms.time.value = elapsed;
      material.uniforms.reveal.value = Math.min(1, elapsed / TYPE_DURATION);

      if (isPointerDown && !isExploding) {
        holdProgress = Math.min(
          1,
          (performance.now() - holdStartTime) / HOLD_DURATION
        );
        material.uniforms.holdProgress.value = holdProgress;
        if (!rapidSpinActivated && holdProgress >= RAPID_SPIN_THRESHOLD) {
          rapidSpinActivated = true;
          if (canVibrate) haptic.medium();
        }
      } else if (!isExploding) {
        holdProgress += (0 - holdProgress) * 0.15;
        material.uniforms.holdProgress.value = holdProgress;
      }

      if (!isExploding) {
        if (isPointerDown && rapidSpinActivated) {
          targetRotY += 0.06;
          targetRotX += 0.045;
        } else if (!isPointerDown) {
          targetRotX = 0;
          targetRotY += 0.004;
        } else {
          targetRotX = -pointerY * 0.4;
          targetRotY = pointerX * 0.5 + elapsed * 0.004;
        }

        velX += (targetRotX - cube.rotation.x) * spring;
        velY += (targetRotY - cube.rotation.y) * spring;
        velX *= damping;
        velY *= damping;
        cube.rotation.x += velX;
        cube.rotation.y += velY;
      }

      if (isTransitioning && !isExploding) {
        const p = Math.min(
          1,
          (performance.now() - transitionStart) / TRANSITION_DURATION
        );
        material.uniforms.mixRatio.value = p;
        if (p >= 1) {
          material.uniforms.tex1.value = material.uniforms.tex2.value;
          isTransitioning = false;
        }
      }

      particles.children.forEach((p) => {
        p.position.x += p.userData.vx;
        p.position.y += p.userData.vy;
        p.position.z += p.userData.vz;
        if (isExploding) {
          p.userData.vx *= 1.03;
          p.userData.vy *= 1.03;
          p.userData.vz *= 1.03;
        } else if (p.position.length() > 8) {
          p.position.multiplyScalar(0.1);
        }
        p.rotation.z += 0.01;
      });
      particles.rotation.y = elapsed * 0.03;

      if (isExploding) {
        const t = (performance.now() - explodeStart) / 1000;
        const p = Math.min(t / 1.2, 1);
        const s = 2.2 * (1 + p * 2.5);
        cube.scale.set(s, s, s);
        cube.rotation.x += 0.04;
        cube.rotation.y += 0.06;
        material.uniforms.opacity.value = 1 - p;
        if (!hasNavigated && t > 1.6) {
          hasNavigated = true;
          window.location.href = "index.html";
        }
      }

      composer.render();
      rafId = requestAnimationFrame(animate);
    }

    // Loading screen is still REAL, but now only waits for the first texture
    if (loadingEl) {
      loadingEl.style.opacity = "0";
      setTimeout(() => loadingEl.remove(), 1200);
    }
    animate();
  })();
}
