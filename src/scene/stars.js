import * as THREE from 'three';

/**
 * Deep Cosmic Sky Dome (procedural gradient + subtle nebula)
 * and Multi-Scale Twinkling Procedural Starfield.
 */
export function createStarfieldAndSky(quality) {
  const group = new THREE.Group();
  group.name = 'CosmicSkyAndStars';

  // 1. Procedural Cosmic Sky Dome with subtle Nebula clouds
  const skyGeo = new THREE.SphereGeometry(180, 48, 32);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uZenithColor: { value: new THREE.Color('#040714') },
      uMidColor: { value: new THREE.Color('#09142B') },
      uHorizonColor: { value: new THREE.Color('#0E2140') },
      uNebulaEmerald: { value: new THREE.Color('#00D89A') },
      uNebulaIce: { value: new THREE.Color('#8BDFFF') },
      uNebulaGold: { value: new THREE.Color('#FFD88A') },
      uReveal: { value: 1.0 }
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uZenithColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uNebulaEmerald;
      uniform vec3 uNebulaIce;
      uniform vec3 uNebulaGold;
      uniform float uReveal;
      varying vec3 vWorldDir;

      // Fast 3D hash noise for cosmic nebula wisps
      float hash(vec3 p) {
        p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      float noise(vec3 x) {
        vec3 i = floor(x);
        vec3 f = fract(x);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(
            mix(hash(i + vec3(0, 0, 0)), hash(i + vec3(1, 0, 0)), f.x),
            mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x),
            f.y
          ),
          mix(
            mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x),
            mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x),
            f.y
          ),
          f.z
        );
      }

      float fbm(vec3 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p = p * 2.04 + vec3(13.1, 7.4, 5.2);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
        float horizonGlow = smoothstep(0.0, 0.28, dir.y + 0.08) * (1.0 - smoothstep(0.18, 0.65, dir.y));

        vec3 baseSky = mix(uHorizonColor, uMidColor, smoothstep(0.42, 0.68, h));
        baseSky = mix(baseSky, uZenithColor, smoothstep(0.62, 0.96, h));

        // Subtle drifting cosmic nebula band arching across the upper sky
        vec3 p = dir * 2.6 + vec3(uTime * 0.008, -uTime * 0.004, uTime * 0.006);
        float n1 = fbm(p);
        float n2 = fbm(p * 1.9 + vec3(4.2, 1.7, -3.1));

        // Diagonal galactic band
        float band = exp(-pow((dir.y - 0.34 - dir.x * 0.28) * 3.1, 2.0));
        float nebulaMask = smoothstep(0.36, 0.78, n1) * band * smoothstep(-0.02, 0.22, dir.y);

        vec3 nebula = vec3(0.0);
        nebula += uNebulaIce * nebulaMask * 0.14 * n2;
        nebula += uNebulaEmerald * smoothstep(0.45, 0.85, n2) * nebulaMask * 0.11;
        nebula += uNebulaGold * pow(max(n1 * n2, 0.0), 2.4) * band * 0.09;

        // Soft distant atmospheric light on the horizon
        vec3 horizonTint = mix(uNebulaIce, uNebulaEmerald, 0.35) * horizonGlow * 0.065 * uReveal;

        vec3 col = baseSky + nebula * (0.45 + 0.55 * uReveal) + horizonTint;
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  group.add(skyDome);

  // 2. Procedurally Generated Distant Starfield
  const count = quality.starCount;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);

  const palette = [
    new THREE.Color('#FFF8EA'), // warm white
    new THREE.Color('#FFD88A'), // champagne gold
    new THREE.Color('#8BDFFF'), // icy blue
    new THREE.Color('#DCEEFF'), // crisp starlight
    new THREE.Color('#B5F5E3')  // faint emerald tint
  ];

  for (let i = 0; i < count; i++) {
    // Concentrate slightly more stars in upper hemisphere while keeping full 360 sphere
    const u = Math.random();
    const v = Math.random();
    const theta = 2 * Math.PI * u;
    const phi = Math.acos(2 * v - 1);
    const radius = 85 + Math.random() * 80;

    let y = radius * Math.cos(phi);
    if (y < -12) y = Math.abs(y) * 0.7 + 4; // Keep stars mostly above the snow horizon

    positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);

    // Weighted stellar color distribution
    const r = Math.random();
    let c;
    if (r < 0.52) c = palette[0];
    else if (r < 0.72) c = palette[3];
    else if (r < 0.87) c = palette[2];
    else if (r < 0.96) c = palette[1];
    else c = palette[4];

    const brightness = 0.55 + Math.random() * 0.45;
    colors[i * 3] = c.r * brightness;
    colors[i * 3 + 1] = c.g * brightness;
    colors[i * 3 + 2] = c.b * brightness;

    // Power-law size distribution (many tiny pinpoint stars, few bright beacon stars)
    sizes[i] = 0.8 + Math.pow(Math.random(), 3.6) * 4.2;
    phases[i] = Math.random() * Math.PI * 2;
  }

  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  starGeo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  starGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  starGeo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

  const starMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: quality.pixelRatio },
      uOpacity: { value: 1.0 }
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      uniform float uTime;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vTwinkle;

      void main() {
        vColor = aColor;
        float twinkle = 0.62 + 0.38 * sin(uTime * (0.9 + fract(aPhase) * 2.2) + aPhase * 6.2831);
        vTwinkle = twinkle;

        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        gl_PointSize = aSize * uPixelRatio * (185.0 / max(-mvPosition.z, 1.0)) * (0.85 + 0.25 * twinkle);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying vec3 vColor;
      varying float vTwinkle;

      void main() {
        vec2 uv = gl_PointCoord - vec2(0.5);
        float d = length(uv);
        if (d > 0.5) discard;

        float core = exp(-d * d * 28.0);
        float halo = smoothstep(0.5, 0.0, d) * 0.45;
        float alpha = (core + halo) * vTwinkle * uOpacity;

        gl_FragColor = vec4(vColor * (1.0 + core * 0.6), alpha);
      }
    `
  });

  const stars = new THREE.Points(starGeo, starMat);
  group.add(stars);

  return {
    group,
    setReveal(value) {
      skyMat.uniforms.uReveal.value = value;
    },
    setPixelRatio(pr) {
      starMat.uniforms.uPixelRatio.value = pr;
    },
    update(elapsed, delta, reducedMotion) {
      const timeScale = reducedMotion ? 0.25 : 1.0;
      skyMat.uniforms.uTime.value = elapsed * timeScale;
      starMat.uniforms.uTime.value = elapsed * timeScale;
      if (!reducedMotion) {
        stars.rotation.y += delta * 0.0045;
      }
    },
    dispose() {
      skyGeo.dispose();
      skyMat.dispose();
      starGeo.dispose();
      starMat.dispose();
    }
  };
}
