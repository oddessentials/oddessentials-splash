import * as THREE from "three";

const MAX_BOLTS = 6;
const MAX_SEGMENTS_PER_BOLT = 64;

export function createLightning(scene, { color = 0x5fb0ff } = {}) {
  const maxSegments = MAX_BOLTS * MAX_SEGMENTS_PER_BOLT;
  const geometry = new THREE.BufferGeometry();
  const position = new Float32Array(maxSegments * 4 * 3);
  const dir = new Float32Array(maxSegments * 4 * 3);
  const side = new Float32Array(maxSegments * 4);
  const bolt = new Float32Array(maxSegments * 4);
  const along = new Float32Array(maxSegments * 4);
  const width = new Float32Array(maxSegments * 4);
  const index = new Uint32Array(maxSegments * 6);
  for (let i = 0; i < maxSegments; i++) {
    const v = i * 4, o = i * 6;
    index[o] = v; index[o + 1] = v + 1; index[o + 2] = v + 2;
    index[o + 3] = v + 2; index[o + 4] = v + 1; index[o + 5] = v + 3;
  }
  geometry.setAttribute("position", new THREE.BufferAttribute(position, 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute("aDir", new THREE.BufferAttribute(dir, 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute("aSide", new THREE.BufferAttribute(side, 1).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute("aBolt", new THREE.BufferAttribute(bolt, 1).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute("aAlong", new THREE.BufferAttribute(along, 1).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute("aWidth", new THREE.BufferAttribute(width, 1).setUsage(THREE.DynamicDrawUsage));
  geometry.setIndex(new THREE.BufferAttribute(index, 1));
  geometry.setDrawRange(0, 0);
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 100);

  const uniforms = {
    intensity: { value: new Float32Array(MAX_BOLTS) },
    travel: { value: new Float32Array(MAX_BOLTS) },
    color: { value: new THREE.Color(color) },
    cameraPos: { value: new THREE.Vector3() }
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec3 aDir;
      attribute float aSide, aBolt, aAlong, aWidth;
      uniform vec3 cameraPos;
      uniform float intensity[${MAX_BOLTS}];
      uniform float travel[${MAX_BOLTS}];
      varying float vSide, vI;
      void main() {
        int b = int(aBolt + 0.5);
        float inten = 0.0, trav = 0.0;
        for (int i = 0; i < ${MAX_BOLTS}; i++) { if (i == b) { inten = intensity[i]; trav = travel[i]; } }
        vec3 toCam = normalize(cameraPos - position);
        vec3 n = normalize(cross(aDir, toCam));
        float visible = step(aAlong, trav);
        vec3 p = position + n * aSide * aWidth * visible;
        vSide = aSide;
        vI = inten * visible;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 color;
      varying float vSide, vI;
      void main() {
        float core = exp(-vSide * vSide * 6.0);
        float halo = exp(-vSide * vSide * 1.5) * 0.35;
        vec3 c = mix(color, vec3(1.0), core * 0.8) * (core + halo) * vI;
        gl_FragColor = vec4(c, (core + halo) * vI);
      }
    `
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 10;
  scene.add(mesh);

  const bolts = Array.from({ length: MAX_BOLTS }, () => ({ active: false, t0: 0, duration: 0.4, segments: 0, flicker: 1 }));
  const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3(), tmpD = new THREE.Vector3(), tmpN = new THREE.Vector3();

  function writeSegment(slot, segIndex, a, b, alongA, alongB, w) {
    const base = (slot * MAX_SEGMENTS_PER_BOLT + segIndex) * 4;
    tmpD.subVectors(b, a).normalize();
    for (let k = 0; k < 4; k++) {
      const v = base + k, src = k < 2 ? a : b;
      position[v * 3] = src.x; position[v * 3 + 1] = src.y; position[v * 3 + 2] = src.z;
      dir[v * 3] = tmpD.x; dir[v * 3 + 1] = tmpD.y; dir[v * 3 + 2] = tmpD.z;
      side[v] = k % 2 === 0 ? -1 : 1;
      bolt[v] = slot;
      along[v] = k < 2 ? alongA : alongB;
      width[v] = w;
    }
  }

  function buildBolt(slot, from, to, opts) {
    const b = bolts[slot];
    const pts = [from.clone(), to.clone()];
    const len = from.distanceTo(to);
    let disp = len * (opts.jitter ?? 0.22);
    for (let level = 0; level < (opts.levels ?? 5); level++) {
      for (let i = pts.length - 1; i > 0; i--) {
        const mid = tmpA.addVectors(pts[i - 1], pts[i]).multiplyScalar(0.5);
        tmpN.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(disp);
        pts.splice(i, 0, mid.clone().add(tmpN));
      }
      disp *= 0.5;
    }
    let seg = 0;
    const w = opts.width ?? 0.035;
    for (let i = 1; i < pts.length && seg < MAX_SEGMENTS_PER_BOLT; i++) {
      writeSegment(slot, seg++, pts[i - 1], pts[i], (i - 1) / (pts.length - 1), i / (pts.length - 1), w);
    }
    const forks = opts.forks ?? 2;
    for (let f = 0; f < forks && seg + 8 <= MAX_SEGMENTS_PER_BOLT; f++) {
      const start = 4 + Math.floor(Math.random() * (pts.length - 8));
      const origin = pts[start];
      const toward = tmpB.subVectors(pts[Math.min(start + 4, pts.length - 1)], origin);
      const forkPts = [origin.clone(), origin.clone().add(toward.multiplyScalar(0.7)).add(tmpN.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(len * 0.25))];
      let fd = len * 0.08;
      for (let level = 0; level < 3; level++) {
        for (let i = forkPts.length - 1; i > 0; i--) {
          const mid = tmpA.addVectors(forkPts[i - 1], forkPts[i]).multiplyScalar(0.5);
          forkPts.splice(i, 0, mid.clone().add(tmpN.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(fd)));
        }
        fd *= 0.5;
      }
      const a0 = start / (pts.length - 1);
      for (let i = 1; i < forkPts.length && seg < MAX_SEGMENTS_PER_BOLT; i++) {
        writeSegment(slot, seg++, forkPts[i - 1], forkPts[i], a0 + (i - 1) / (forkPts.length - 1) * 0.2, a0 + i / (forkPts.length - 1) * 0.2, w * 0.6);
      }
    }
    for (; seg < MAX_SEGMENTS_PER_BOLT; seg++) width[(slot * MAX_SEGMENTS_PER_BOLT + seg) * 4] = 0, width[(slot * MAX_SEGMENTS_PER_BOLT + seg) * 4 + 1] = 0, width[(slot * MAX_SEGMENTS_PER_BOLT + seg) * 4 + 2] = 0, width[(slot * MAX_SEGMENTS_PER_BOLT + seg) * 4 + 3] = 0;
    b.active = true;
    b.t0 = performance.now() / 1000;
    b.duration = opts.duration ?? 0.42;
    b.flicker = opts.flicker ?? 1;
    geometry.attributes.position.needsUpdate = true;
    geometry.attributes.aDir.needsUpdate = true;
    geometry.attributes.aSide.needsUpdate = true;
    geometry.attributes.aBolt.needsUpdate = true;
    geometry.attributes.aAlong.needsUpdate = true;
    geometry.attributes.aWidth.needsUpdate = true;
    geometry.setDrawRange(0, maxSegments * 6);
  }

  return {
    strike(from, to, opts = {}) {
      let slot = bolts.findIndex(b => !b.active);
      if (slot < 0) slot = bolts.reduce((oldest, b, i, arr) => (b.t0 < arr[oldest].t0 ? i : oldest), 0);
      buildBolt(slot, from, to, opts);
    },
    update(camera) {
      const now = performance.now() / 1000;
      uniforms.cameraPos.value.copy(camera.position);
      let any = false;
      for (let i = 0; i < MAX_BOLTS; i++) {
        const b = bolts[i];
        if (!b.active) { uniforms.intensity.value[i] = 0; continue; }
        const p = (now - b.t0) / b.duration;
        if (p >= 1) { b.active = false; uniforms.intensity.value[i] = 0; continue; }
        any = true;
        uniforms.travel.value[i] = Math.min(1, p * 6);
        uniforms.intensity.value[i] = Math.pow(1 - p, 1.6) * (1 - b.flicker * 0.35 * (0.5 + 0.5 * Math.sin((now - b.t0) * 55 + i)));
      }
      if (!any) geometry.setDrawRange(0, 0);
      return any;
    },
    dispose() {
      scene.remove(mesh);
      geometry.dispose();
      material.dispose();
    }
  };
}
