import './styles.css';
import './nav.js';
import './keyboard.js';
import './glitch.js';
import './hud.js';
import './audio.js';
import { PRESET } from './device.js';
import { GRID_W, GRID_H, CHARS, FRAMES } from './frames.js';
import { createLightning } from './lightning.js';
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";

// ———————————————————————— GLOBAL GUARD ————————————————————————
const GLOBAL_FLAG = "__OE_ASCII_CUBE_INITED__";
if (typeof window !== "undefined" && window[GLOBAL_FLAG]) {
  console.warn("ASCII cube already initialized — skipping duplicate mount.");
} else {
  if (typeof window !== "undefined") window[GLOBAL_FLAG] = true;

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
  const CAM_Z = () => Math.max(6.7, 3.9 / (2 * Math.tan(THREE.MathUtils.degToRad(20)) * camera.aspect));
  camera.position.set(0, 1.35, CAM_Z());
  camera.lookAt(0, -0.3, 0);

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

  const terminalPass = new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      time: { value: 0 },
      resolution: { value: new THREE.Vector2(1, 1) },
      amount: { value: PRESET.postAmount }
    },
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform sampler2D tDiffuse; uniform float time, amount; uniform vec2 resolution;
      varying vec2 vUv;
      float hash(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
      void main() {
        vec2 c = vUv - 0.5;
        float r2 = dot(c, c);
        vec2 ab = c * r2 * 0.012 * amount;
        vec3 col;
        col.r = texture2D(tDiffuse, vUv + ab).r;
        col.g = texture2D(tDiffuse, vUv).g;
        col.b = texture2D(tDiffuse, vUv - ab).b;
        float scan = 0.5 + 0.5 * sin(vUv.y * resolution.y * 1.5708);
        col *= 1.0 - 0.09 * amount * scan;
        float grain = (hash(vUv * resolution.xy * 0.5 + fract(time) * 100.0) - 0.5) * 0.03 * amount;
        col += grain;
        col *= 1.0 - smoothstep(0.22, 0.8, r2) * 0.4 * amount;
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
  composer.addPass(terminalPass);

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
      floorY: { value: -1.6 },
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
      uniform float nChars, mixRatio, time, reveal, holdProgress, globalGreen, opacity, hoverAmt, rippleTime, floorY;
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
        float alpha = cov * typeMask * opacity;
        if (alpha < 0.02) discard;
        #ifdef MIRROR
          alpha *= 0.6 * exp(-max(0.0, floorY - vWorldPos.y) * 0.45);
        #else
          col *= gl_FrontFacing ? 1.0 : 0.22;
        #endif
        gl_FragColor = vec4(col, alpha);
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

    // ———————————————————————— STARFIELD (Points) ————————————————————————
    const STAR_TILES = ["0", "1", "φ = 1.618…", "Ri = Ro / φ", "S = Ro / φ²"];
    const STAR_TILE = 128;
    const starCanvas = document.createElement("canvas");
    starCanvas.width = STAR_TILE * STAR_TILES.length;
    starCanvas.height = STAR_TILE;
    {
      const ctx = starCanvas.getContext("2d");
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      STAR_TILES.forEach((t, i) => {
        ctx.font = i < 2 ? '88px "Courier New", monospace' : '24px "Times New Roman", Times, serif';
        ctx.fillText(t, i * STAR_TILE + STAR_TILE / 2, STAR_TILE / 2 + (i < 2 ? 4 : 0));
      });
    }
    const starTex = new THREE.CanvasTexture(starCanvas);
    starTex.colorSpace = THREE.SRGBColorSpace;
    starTex.minFilter = THREE.LinearMipmapLinearFilter;
    starTex.magFilter = THREE.LinearFilter;
    starTex.anisotropy = MAX_ANISOTROPY;
    starTex.needsUpdate = true;

    const particleCount = PRESET.particleCount;
    const starGeometry = new THREE.BufferGeometry();
    {
      const pos = new Float32Array(particleCount * 3);
      const cubePos = new Float32Array(particleCount * 3);
      const tile = new Float32Array(particleCount);
      const seed = new Float32Array(particleCount);
      const size = new Float32Array(particleCount);
      for (let i = 0; i < particleCount; i++) {
        const r = Math.cbrt(64 + Math.random() * (512 - 64));
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(1 - 2 * Math.random());
        const s = Math.sin(phi);
        pos[i * 3] = r * s * Math.cos(theta);
        pos[i * 3 + 1] = r * s * Math.sin(theta);
        pos[i * 3 + 2] = r * Math.cos(phi);
        const axis = Math.floor(Math.random() * 3), sign = Math.random() < 0.5 ? -1 : 1;
        const u = (Math.random() - 0.5) * 2.2, v = (Math.random() - 0.5) * 2.2;
        cubePos[i * 3 + axis] = 1.1 * sign;
        cubePos[i * 3 + (axis + 1) % 3] = u;
        cubePos[i * 3 + (axis + 2) % 3] = v;
        const golden = Math.random() < 0.05;
        tile[i] = golden ? 2 + Math.floor(Math.random() * 3) : (Math.random() < 0.5 ? 1 : 0);
        seed[i] = Math.random();
        size[i] = golden ? PRESET.goldenScale * 3.2 : PRESET.particleScale * 2.4;
      }
      starGeometry.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      starGeometry.setAttribute("aCubePos", new THREE.BufferAttribute(cubePos, 3));
      starGeometry.setAttribute("aTile", new THREE.BufferAttribute(tile, 1));
      starGeometry.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
      starGeometry.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
      starGeometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 64);
    }

    const starUniforms = {
      atlas: { value: starTex },
      nTiles: { value: STAR_TILES.length },
      time: { value: 0 },
      explode: { value: 0 },
      assemble: { value: 0 },
      uScale: { value: 1 },
      rayOrigin: { value: new THREE.Vector3() },
      rayDir: { value: new THREE.Vector3(0, 0, -1) },
      repel: { value: 0 },
      opacity: { value: 1 },
      floorY: { value: -1.6 }
    };
    const starVertex = `
      attribute vec3 aCubePos;
      attribute float aTile, aSeed, aSize;
      uniform float time, explode, assemble, uScale, repel, floorY;
      uniform vec3 rayOrigin, rayDir;
      varying float vTile, vAlpha;
      varying float vDepthFade;
      void main() {
        vec3 p = mix(aCubePos, position, assemble);
        vec3 drift = vec3(sin(time * (0.35 + aSeed * 0.4) + aSeed * 31.0), cos(time * (0.3 + aSeed * 0.5) + aSeed * 17.0), sin(time * (0.25 + aSeed * 0.3) + aSeed * 7.0)) * 0.35;
        p += drift * assemble;
        p *= 1.0 + explode * explode * 9.0;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vec3 toP = wp.xyz - rayOrigin;
        float along = dot(toP, rayDir);
        vec3 perp = toP - rayDir * along;
        float d = length(perp);
        wp.xyz += perp / max(d, 0.001) * repel * 0.9 * exp(-d * d * 0.9) * step(0.0, along);
        vec4 mv = viewMatrix * wp;
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(aSize * uScale / -mv.z, 1.0, 220.0);
        vTile = aTile;
        vAlpha = 0.7 + 0.3 * sin(time * (1.2 + aSeed * 2.5) + aSeed * 40.0);
        vDepthFade = smoothstep(0.6, 2.5, -mv.z);
        #ifdef MIRROR
          vAlpha *= 0.45 * exp(-max(0.0, floorY - wp.y) * 0.35);
        #endif
      }
    `;
    const starFragment = `
      uniform sampler2D atlas;
      uniform float nTiles, opacity;
      varying float vTile, vAlpha, vDepthFade;
      void main() {
        vec2 uv = vec2((vTile + 0.08 + gl_PointCoord.x * 0.84) / nTiles, 0.92 - gl_PointCoord.y * 0.84);
        float a = texture2D(atlas, uv).a;
        if (a < 0.02) discard;
        gl_FragColor = vec4(vec3(1.0), a * vAlpha * vDepthFade * opacity);
      }
    `;
    const starMaterial = new THREE.ShaderMaterial({
      uniforms: starUniforms, vertexShader: starVertex, fragmentShader: starFragment,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
    });
    const particles = new THREE.Points(starGeometry, starMaterial);
    particles.frustumCulled = false;
    scene.add(particles);

    // ———————————————————————— FLOOR + REFLECTIONS ————————————————————————
    const FLOOR_Y = -1.6;
    const mirror = new THREE.Group();
    mirror.position.y = 2 * FLOOR_Y;
    mirror.scale.y = -1;
    scene.add(mirror);

    const mirrorDefines = { MIRROR: 1 };
    const mirrorCubeMaterial = new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, defines: mirrorDefines, transparent: true, side: THREE.BackSide, depthWrite: false });
    const mirrorCube = new THREE.Mesh(cubeGeometry, mirrorCubeMaterial);
    const mirrorStarMaterial = new THREE.ShaderMaterial({
      uniforms: starUniforms, vertexShader: starVertex, fragmentShader: starFragment, defines: mirrorDefines,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
    });
    const mirrorStars = new THREE.Points(starGeometry, mirrorStarMaterial);
    mirrorStars.frustumCulled = false;
    if (PRESET.reflections) {
      mirror.add(mirrorCube);
      mirror.add(mirrorStars);
    }

    const floorUniforms = {
      time: { value: 0 },
      glowA: { value: new THREE.Color(0x2f8cff) },
      glowB: { value: new THREE.Color(0xff2fc8) },
      charge: { value: 0 },
      flash: { value: 0 }
    };
    const floorMaterial = new THREE.ShaderMaterial({
      uniforms: floorUniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `
        varying vec2 vUv; varying vec3 vWorldPos;
        void main() { vUv = uv; vec4 wp = modelMatrix * vec4(position, 1.0); vWorldPos = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }
      `,
      fragmentShader: `
        uniform float time, charge, flash; uniform vec3 glowA, glowB;
        varying vec2 vUv; varying vec3 vWorldPos;
        void main() {
          float r = length(vWorldPos.xz);
          float grid = 0.0;
          vec2 g = abs(fract(vWorldPos.xz * 0.5) - 0.5) / fwidth(vWorldPos.xz * 0.5);
          grid = 1.0 - min(min(g.x, g.y), 1.0);
          float fade = exp(-r * 0.22);
          vec3 glow = mix(glowA, glowB, 0.22 + 0.22 * sin(time * 0.4 + vWorldPos.x * 0.3)) * exp(-r * r * 0.35) * (0.35 + charge * 1.2 + flash * 2.0);
          vec3 col = grid * fade * 0.16 * glowA + glow;
          float alpha = 0.75 * (1.0 - exp(-r * 0.35)) + 0.22;
          gl_FragColor = vec4(col, alpha);
        }
      `
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), floorMaterial);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = FLOOR_Y;
    floor.renderOrder = 5;
    scene.add(floor);

    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    const lightning = createLightning(scene, { color: 0x4fa8ff });
    let nextAmbientStrike = 12 + Math.random() * 14;
    let nextChargeArc = 0;
    const tmpFrom = new THREE.Vector3(), tmpTo = new THREE.Vector3();
    const randomCubePoint = (out) => {
      const axis = Math.floor(Math.random() * 3), sign = Math.random() < 0.5 ? -1 : 1;
      const v = [(Math.random() - 0.5) * 2.2, (Math.random() - 0.5) * 2.2, (Math.random() - 0.5) * 2.2];
      v[axis] = 1.1 * sign;
      out.set(v[0], v[1], v[2]).multiplyScalar(cube.scale.x).applyEuler(cube.rotation);
      return out;
    };
    const randomShellPoint = (out, rMin, rMax) => {
      const r = rMin + Math.random() * (rMax - rMin), th = Math.random() * Math.PI * 2, ph = Math.acos(1 - 2 * Math.random());
      return out.set(r * Math.sin(ph) * Math.cos(th), Math.abs(r * Math.sin(ph) * Math.sin(th)) * 0.9 - 0.4, r * Math.cos(ph));
    };
    const strikeCube = (rMin, rMax, opts) => {
      if (reducedMotion.matches) return;
      lightning.strike(randomShellPoint(tmpFrom, rMin, rMax), randomCubePoint(tmpTo), opts);
      document.dispatchEvent(new CustomEvent("lightning-strike", { detail: { intensity: Math.min(1, (opts.width || 0.03) / 0.06) } }));
    };
    const burst = (count, opts) => { for (let i = 0; i < count; i++) strikeCube(3.5, 7, opts); floorUniforms.flash.value = 1; };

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
    let bootAt = document.getElementById("boot") ? -1 : 0;
    let bootPending = false;
    let sceneReady = false;
    let lastHoldDispatched = 0;
    const projected = new THREE.Vector3();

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
          burst(6, { duration: 0.7, width: 0.06, levels: 6, forks: 3 });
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
    add('boot-complete', () => { bootPending = true; });

    add('glitch-state-change', (e) => {
      isGlitchExploding = e.detail.state === 'exploding';
      if (isGlitchExploding) burst(3, { duration: 0.5, width: 0.04 });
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
      camera.position.z = CAM_Z();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, PRESET.maxDpr));
      renderer.setSize(window.innerWidth, window.innerHeight);
      composer.setSize(window.innerWidth, window.innerHeight);
      starUniforms.uScale.value = window.innerHeight * 0.5 * renderer.getPixelRatio();
      terminalPass.uniforms.resolution.value.set(window.innerWidth * renderer.getPixelRatio(), window.innerHeight * renderer.getPixelRatio());
    }, { signal: ac.signal });
    starUniforms.uScale.value = window.innerHeight * 0.5 * renderer.getPixelRatio();
    terminalPass.uniforms.resolution.value.set(window.innerWidth * renderer.getPixelRatio(), window.innerHeight * renderer.getPixelRatio());

    const clock = new THREE.Clock();

    function animate(now) {
      rafId = requestAnimationFrame(animate);
      if (throttleInterval && now - lastRenderTime < throttleInterval) return;
      lastRenderTime = now;
      const elapsed = clock.getElapsedTime();
      const dt60 = Math.min((elapsed - lastElapsed) * 60, 5);
      lastElapsed = elapsed;
      uniforms.time.value = elapsed;
      if (bootAt < 0 && (bootPending || (sceneReady && elapsed > 8))) bootAt = elapsed;
      const sinceBoot = bootAt < 0 ? 0 : elapsed - bootAt;
      uniforms.reveal.value = bootAt < 0 ? 0 : Math.max(0, Math.min(1, (sinceBoot - 0.25) / TYPE_DURATION));
      const asm = bootAt < 0 ? 0 : Math.min(1, sinceBoot / 1.6);
      starUniforms.assemble.value = asm * asm * (3 - 2 * asm);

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

      starUniforms.time.value = elapsed;
      starUniforms.rayOrigin.value.copy(raycaster.ray.origin);
      starUniforms.rayDir.value.copy(raycaster.ray.direction);
      starUniforms.repel.value += ((isPointerDown ? 0.0 : 1.0) - starUniforms.repel.value) * Math.min(1, 0.08 * dt60);
      if (isExploding) starUniforms.explode.value = Math.min(1, starUniforms.explode.value + 0.012 * dt60);
      particles.rotation.y = elapsed * 0.03;
      mirrorStars.rotation.copy(particles.rotation);
      mirrorCube.rotation.copy(cube.rotation);
      mirrorCube.scale.copy(cube.scale);
      floorUniforms.time.value = elapsed;
      floorUniforms.charge.value = holdProgress;
      floorUniforms.flash.value *= Math.pow(0.86, dt60);
      if (isPointerDown && !isExploding && holdProgress > 0.2 && elapsed >= nextChargeArc) {
        const k = (holdProgress - 0.2) / 0.8;
        strikeCube(2.6 + (1 - k) * 2, 4.5 + (1 - k) * 2, { duration: 0.24 + k * 0.16, width: 0.02 + k * 0.03, levels: 4, forks: 1, jitter: 0.3 });
        nextChargeArc = elapsed + 0.55 - k * 0.47;
      }
      if (elapsed >= nextAmbientStrike && !isExploding) {
        nextAmbientStrike = elapsed + 20 + Math.random() * 20;
        strikeCube(6, 9, { duration: 0.55, width: 0.045, levels: 6, forks: 3 });
        floorUniforms.flash.value = 1;
      }
      lightning.update(camera);
      terminalPass.uniforms.time.value = elapsed;

      const camTx = pointerX * 0.42, camTy = 1.35 + pointerY * 0.28;
      camera.position.x += (camTx - camera.position.x) * Math.min(1, 0.04 * dt60);
      camera.position.y += (camTy - camera.position.y) * Math.min(1, 0.04 * dt60);
      camera.lookAt(0, -0.3, 0);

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

      const hp = isPointerDown && !isExploding ? holdProgress : 0;
      if (hp > 0 || lastHoldDispatched > 0) {
        projected.set(0, 0, 0).project(camera);
        document.dispatchEvent(new CustomEvent('hold-progress', {
          detail: { progress: hp, x: (projected.x + 1) * 0.5 * window.innerWidth, y: (1 - projected.y) * 0.5 * window.innerHeight }
        }));
        lastHoldDispatched = hp;
      }
      if (!sceneReady) {
        sceneReady = true;
        document.dispatchEvent(new CustomEvent('scene-ready', { detail: {} }));
      }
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
      mirrorCubeMaterial.dispose();
      starGeometry.dispose();
      starMaterial.dispose();
      mirrorStarMaterial.dispose();
      starTex.dispose();
      floor.geometry.dispose();
      floorMaterial.dispose();
      lightning.dispose();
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