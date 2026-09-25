import * as THREE from "three";

export function createFloor(scene, { floorY, reflections, cubeGeometry, cubeUniforms, cubeVertexShader, cubeFragmentShader, starGeometry, starUniforms, starVertexShader, starFragmentShader }) {
  const FLOOR_Y = floorY;
  const mirror = new THREE.Group();
  mirror.position.y = 2 * FLOOR_Y;
  mirror.scale.y = -1;
  scene.add(mirror);

  const mirrorDefines = { MIRROR: 1 };
  const mirrorCubeMaterial = new THREE.ShaderMaterial({ uniforms: cubeUniforms, vertexShader: cubeVertexShader, fragmentShader: cubeFragmentShader, defines: mirrorDefines, transparent: true, side: THREE.BackSide, depthWrite: false });
  const mirrorCube = new THREE.Mesh(cubeGeometry, mirrorCubeMaterial);
  const mirrorStarMaterial = new THREE.ShaderMaterial({
    uniforms: starUniforms, vertexShader: starVertexShader, fragmentShader: starFragmentShader, defines: mirrorDefines,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
  });
  const mirrorStars = new THREE.Points(starGeometry, mirrorStarMaterial);
  mirrorStars.frustumCulled = false;
  if (reflections) {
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


  return {
    floorUniforms,
    mirrorCube,
    mirrorStars,
    dispose() {
      mirrorCubeMaterial.dispose();
      mirrorStarMaterial.dispose();
      floor.geometry.dispose();
      floorMaterial.dispose();
      scene.remove(floor);
      scene.remove(mirror);
    }
  };
}
