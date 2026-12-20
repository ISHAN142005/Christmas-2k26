import * as THREE from 'three';

/**
 * Volumetric Multi-Curtain Northern Lights (Aurora Borealis)
 * Flowing undulating curtains arching over the alpine mountain peaks with authentic
 * emerald-mint lower arcs, shimmering vertical magnetic striations, cyan mid-bands,
 * and subtle celestial violet/champagne high-altitude wisps.
 */
export function createAurora(quality) {
  const group = new THREE.Group();
  group.name = 'VolumetricAurora';

  const materials = [];
  const geometries = [];

  const configs = [
    {
      radius: 102,
      height: 44,
      y: 35,
      zOffset: -22,
      arcSpan: Math.PI * 0.96,
      rotY: -Math.PI * 0.5,
      speed: 0.13,
      seed: 1.4,
      intensity: 1.05,
      colorBase: '#00f2a6',
      colorMid: '#24c8ff',
      colorTop: '#9c78ff'
    },
    {
      radius: 118,
      height: 50,
      y: 41,
      zOffset: -30,
      arcSpan: Math.PI * 1.12,
      rotY: -Math.PI * 0.44,
      speed: 0.095,
      seed: 4.9,
      intensity: 0.82,
      colorBase: '#00d998',
      colorMid: '#5cd8ff',
      colorTop: '#ffdca0'
    },
    {
      radius: 88,
      height: 36,
      y: 29,
      zOffset: -18,
      arcSpan: Math.PI * 0.82,
      rotY: -Math.PI * 0.56,
      speed: 0.16,
      seed: 8.6,
      intensity: 0.86,
      colorBase: '#0cf5b4',
      colorMid: '#4ed4ff',
      colorTop: '#8f82ff'
    },
    {
      radius: 136,
      height: 54,
      y: 46,
      zOffset: -38,
      arcSpan: Math.PI * 1.25,
      rotY: -Math.PI * 0.52,
      speed: 0.075,
      seed: 13.1,
      intensity: 0.62,
      colorBase: '#00c49a',
      colorMid: '#3eb8ff',
      colorTop: '#b488ff'
    }
  ].slice(0, quality.auroraLayers);

  for (const cfg of configs) {
    const segX = 96;
    const segY = 20;
    const geo = new THREE.PlaneGeometry(1, cfg.height, segX, segY);
    const pos = geo.attributes.position;

    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i) + 0.5;
      const y = pos.getY(i);
      const angle = (u - 0.5) * cfg.arcSpan + cfg.rotY;

      // Sweeping S-fold atmospheric ribbon contours
      const fold =
        Math.sin(u * Math.PI * 3.0 + cfg.seed) * 11.5 +
        Math.cos(u * Math.PI * 5.0 - cfg.seed * 0.7) * 5.2;
      const r = cfg.radius + fold;

      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r + cfg.zOffset;
      const yNorm = y / cfg.height + 0.5;
      // Gently fan upper altitudes outward for depth
      const tilt = yNorm * 8.5;

      pos.setXYZ(i, x, y + cfg.y + Math.sin(u * Math.PI * 2.0 + cfg.seed) * 3.5, z - tilt);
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
        uReveal: { value: 0.0 },
        uSurge: { value: 0.0 },
        uColorBase: { value: new THREE.Color(cfg.colorBase) },
        uColorMid: { value: new THREE.Color(cfg.colorMid) },
        uColorTop: { value: new THREE.Color(cfg.colorTop) }
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uSpeed;
        uniform float uSeed;
        varying vec2 vUv;

        void main() {
          vUv = uv;
          vec3 p = position;
          float t = uTime * uSpeed;
          float wave = sin(uv.x * 10.0 + t * 2.1 + uSeed) * 3.2
                     + cos(uv.x * 17.0 - t * 1.5) * 1.6;
          p.z += wave * (0.35 + uv.y * 0.85);
          p.x += cos(uv.x * 7.0 + t * 1.2 + uSeed) * 2.4 * uv.y;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uSpeed;
        uniform float uSeed;
        uniform float uIntensity;
        uniform float uReveal;
        uniform float uSurge;
        uniform vec3 uColorBase;
        uniform vec3 uColorMid;
        uniform vec3 uColorTop;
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
          return mix(
            mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
            mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }

        float fbm(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 4; i++) {
            v += a * noise2D(p);
            p = p * 2.03 + vec2(5.2, 1.3);
            a *= 0.5;
          }
          return v;
        }

        void main() {
          if (uReveal <= 0.002) discard;
          float t = uTime * uSpeed;

          // Smooth horizontal feathering (zero hard polygon edges)
          float edgeX = smoothstep(0.0, 0.22, vUv.x) * (1.0 - smoothstep(0.78, 1.0, vUv.x));

          // Physically inspired aurora curtain profile: crisp luminous lower edge, silky long upward rays
          float lowerSharp = smoothstep(0.0, 0.16, vUv.y);
          float lowerBoost = exp(-pow((vUv.y - 0.16) * 8.5, 2.0)) * 0.72;
          float upperFade = pow(1.0 - smoothstep(0.18, 1.0, vUv.y), 1.45);
          float verticalMask = lowerSharp * (upperFade + lowerBoost * upperFade);

          // Shimmering vertical geomagnetic striations
          float sway = fbm(vec2(vUv.x * 5.0 + t * 0.35 + uSeed, 0.5)) * 0.6;
          float fineRays = fbm(vec2(vUv.x * 24.0 + sway * 2.5 + t * 0.75, vUv.y * 1.4 - t * 0.18));
          float microRays = fbm(vec2(vUv.x * 52.0 - t * 0.55 + uSeed, vUv.y * 2.2));
          float curtains = smoothstep(0.24, 0.82, fineRays * 0.68 + microRays * 0.44);

          // Traveling curtain brightness wave
          float shimmer = 0.6 + 0.4 * sin(vUv.x * 14.0 + t * 2.2 + uSeed);
          float glow = curtains * shimmer * edgeX * verticalMask;

          // Authentic vertical altitude color progression
          vec3 col = mix(uColorBase, uColorMid, smoothstep(0.14, 0.56, vUv.y + microRays * 0.18));
          col = mix(col, uColorTop, smoothstep(0.50, 0.92, vUv.y + fineRays * 0.14) * 0.68);
          col += vec3(1.0, 0.88, 0.62) * uSurge * 0.35;

          float alpha = glow * uIntensity * uReveal * (0.38 + uSurge * 0.38);
          if (alpha < 0.004) discard;
          gl_FragColor = vec4(col * (1.05 + microRays * 0.35), clamp(alpha, 0.0, 0.78));
        }
      `
    });
    materials.push(mat);

    const mesh = new THREE.Mesh(geo, mat);
    group.add(mesh);
  }

  let surge = 0;

  return {
    group,
    setReveal(value) {
      for (const mat of materials) {
        mat.uniforms.uReveal.value = value;
      }
    },
    triggerSurge(strength = 1.0) {
      surge = Math.max(surge, strength);
    },
    update(elapsed, delta, reducedMotion) {
      const t = reducedMotion ? elapsed * 0.18 : elapsed;
      if (surge > 0.001) {
        surge = Math.max(0, surge - delta * 0.35);
      }
      for (const mat of materials) {
        mat.uniforms.uTime.value = t;
        mat.uniforms.uSurge.value = surge;
      }
    },
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    }
  };
}
