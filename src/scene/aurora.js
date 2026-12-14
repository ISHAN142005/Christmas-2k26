import * as THREE from 'three';

/**
 * Procedural Shader-Driven Aurora Borealis Curtains
 * Sweeping luminous northern lights in emerald (#00D89A), icy blue (#8BDFFF),
 * and champagne shimmer (#FFD88A) arching across the deep midnight sky.
 */
export function createAurora(quality) {
  const group = new THREE.Group();
  group.name = 'AuroraBorealis';

  const materials = [];
  const geometries = [];

  const configs = [
    {
      radius: 82,
      height: 30,
      y: 35,
      zOffset: -20,
      arcSpan: Math.PI * 0.85,
      rotY: -Math.PI * 0.5,
      speed: 0.14,
      seed: 1.3,
      intensity: 0.68,
      colorA: '#00D89A',
      colorB: '#8BDFFF',
      colorC: '#FFD88A'
    },
    {
      radius: 96,
      height: 36,
      y: 41,
      zOffset: -28,
      arcSpan: Math.PI * 0.95,
      rotY: -Math.PI * 0.44,
      speed: 0.1,
      seed: 4.7,
      intensity: 0.48,
      colorA: '#00B88A',
      colorB: '#5BCBFF',
      colorC: '#B8F6E0'
    },
    {
      radius: 70,
      height: 24,
      y: 25,
      zOffset: -12,
      arcSpan: Math.PI * 0.7,
      rotY: -Math.PI * 0.57,
      speed: 0.18,
      seed: 8.2,
      intensity: 0.52,
      colorA: '#00E5A3',
      colorB: '#8BDFFF',
      colorC: '#FFF8EA'
    }
  ].slice(0, quality.auroraLayers);

  for (const cfg of configs) {
    // Curved ribbon geometry bent around a grand celestial arc
    const segX = 72;
    const segY = 16;
    const geo = new THREE.PlaneGeometry(1, cfg.height, segX, segY);
    const pos = geo.attributes.position;

    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i) + 0.5; // 0..1
      const y = pos.getY(i);
      const angle = (u - 0.5) * cfg.arcSpan + cfg.rotY;
      // Gentle S-curve undulation in radius for organic curtain folds
      const fold = Math.sin(u * Math.PI * 3.0 + cfg.seed) * 7.5 + Math.cos(u * Math.PI * 5.0) * 3.0;
      const r = cfg.radius + fold;

      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r + cfg.zOffset;
      // Tilt top slightly outward like real atmospheric curtains
      const yNorm = (y / cfg.height) + 0.5;
      const tilt = yNorm * 4.5;

      pos.setXYZ(i, x, y + cfg.y, z - tilt);
    }
    geo.computeVertexNormals();
    geometries.push(geo);

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uSpeed: { value: cfg.speed },
        uSeed: { value: cfg.seed },
        uIntensity: { value: cfg.intensity },
        uReveal: { value: 0.35 },
        uColorA: { value: new THREE.Color(cfg.colorA) },
        uColorB: { value: new THREE.Color(cfg.colorB) },
        uColorC: { value: new THREE.Color(cfg.colorC) }
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uSpeed;
        uniform float uSeed;
        varying vec2 vUv;

        void main() {
          vUv = uv;
          vec3 p = position;
          float wave = sin(uv.x * 9.0 + uTime * uSpeed * 2.4 + uSeed) * 2.2
                     + cos(uv.x * 15.0 - uTime * uSpeed * 1.8) * 1.1;
          p.z += wave * uv.y;
          p.x += cos(uv.x * 6.0 + uTime * uSpeed + uSeed) * 1.5 * uv.y;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uSpeed;
        uniform float uSeed;
        uniform float uIntensity;
        uniform float uReveal;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        uniform vec3 uColorC;
        varying vec2 vUv;

        float hash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        float noise2D(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash21(i);
          float b = hash21(i + vec2(1.0, 0.0));
          float c = hash21(i + vec2(0.0, 1.0));
          float d = hash21(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }

        float fbm(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 4; i++) {
            v += a * noise2D(p);
            p = p * 2.02 + vec2(5.2, 1.3);
            a *= 0.5;
          }
          return v;
        }

        void main() {
          float t = uTime * uSpeed;

          // Edge fade so ribbons never show polygon borders
          float edgeX = smoothstep(0.0, 0.22, vUv.x) * (1.0 - smoothstep(0.78, 1.0, vUv.x));
          // Sharp luminous lower curtain edge, silky vertical dissipation upwards
          float lowerEdge = smoothstep(0.0, 0.22, vUv.y);
          float upperFade = pow(1.0 - smoothstep(0.24, 1.0, vUv.y), 1.45);
          float verticalMask = lowerEdge * upperFade;

          // Vertical magnetic striations characteristic of real aurora
          float curtainWave = sin(vUv.x * 16.0 + t * 1.9 + uSeed) * 0.5 + 0.5;
          float rays1 = fbm(vec2(vUv.x * 12.0 + t * 0.65 + uSeed, vUv.y * 1.8 - t * 0.22));
          float rays2 = fbm(vec2(vUv.x * 26.0 - t * 0.45, vUv.y * 2.6 + uSeed));
          float striations = smoothstep(0.28, 0.82, rays1 * 0.72 + rays2 * 0.42);

          // Shimmering vertical curtains
          float glow = striations * (0.55 + 0.45 * curtainWave) * edgeX * verticalMask;

          // Color progression: emerald base -> icy blue mid -> subtle warm gold upper shimmer
          vec3 col = mix(uColorA, uColorB, smoothstep(0.15, 0.68, vUv.y + rays2 * 0.22));
          col = mix(col, uColorC, smoothstep(0.58, 0.92, rays1) * 0.28);

          float alpha = glow * uIntensity * uReveal * 0.28;
          if (alpha < 0.004) discard;

          gl_FragColor = vec4(col * (0.95 + rays2 * 0.3), alpha);
        }
      `
    });
    materials.push(mat);

    const mesh = new THREE.Mesh(geo, mat);
    group.add(mesh);
  }

  return {
    group,
    setReveal(value) {
      for (const mat of materials) {
        mat.uniforms.uReveal.value = value;
      }
    },
    update(elapsed, reducedMotion) {
      const t = reducedMotion ? elapsed * 0.18 : elapsed;
      for (const mat of materials) {
        mat.uniforms.uTime.value = t;
      }
    },
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    }
  };
}
