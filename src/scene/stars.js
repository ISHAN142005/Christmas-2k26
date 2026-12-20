import * as THREE from 'three';

/**
 * Midnight Alpine Sky Dome with Milky Way starlight, luminous Winter Moon & halo,
 * and multi-scale twinkling procedural starfield.
 */
export function createStarfieldAndSky(quality) {
  const group = new THREE.Group();
  group.name = 'AlpineSkyAndStars';

  const moonDir = new THREE.Vector3(-0.36, 0.36, -0.86).normalize();

  // 1. Procedural Alpine Midnight Sky Dome + Winter Moon
  const skyGeo = new THREE.SphereGeometry(220, 48, 32);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uZenithColor: { value: new THREE.Color('#01030b') },
      uMidColor: { value: new THREE.Color('#050e22') },
      uHorizonColor: { value: new THREE.Color('#0a1a35') },
      uMoonDir: { value: moonDir },
      uSkyReveal: { value: 0.08 }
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
      uniform vec3 uMoonDir;
      uniform float uSkyReveal;
      varying vec3 vWorldDir;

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
        float up = clamp(dir.y, 0.0, 1.0);

        vec3 baseSky = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.28, up));
        baseSky = mix(baseSky, uZenithColor, smoothstep(0.24, 0.82, up));

        // Subtle high-altitude Milky Way stardust veil
        vec3 p = dir * 3.0 + vec3(uTime * 0.004, 0.0, uTime * 0.003);
        float n1 = fbm(p);
        float n2 = fbm(p * 2.1 + vec3(4.2, 1.7, -3.1));
        float milkyBand = exp(-pow((dir.y - 0.36 - dir.x * 0.32) * 3.4, 2.0));
        float dustMask = smoothstep(0.36, 0.80, n1) * milkyBand * smoothstep(0.02, 0.24, dir.y);

        vec3 nebula = vec3(0.30, 0.62, 0.92) * dustMask * 0.11 * n2
                    + vec3(0.04, 0.56, 0.45) * smoothstep(0.48, 0.86, n2) * dustMask * 0.08
                    + vec3(0.95, 0.82, 0.55) * pow(max(n1 * n2, 0.0), 2.8) * milkyBand * 0.06;

        // Photographic Winter Moon & soft pearlescent atmospheric moonlight scatter
        float moonDot = max(dot(dir, normalize(uMoonDir)), 0.0);
        float moonDisc = smoothstep(0.99962, 0.99978, moonDot);
        // Subtle lunar maria shading on the crisp moon disc
        float moonTex = 0.78 + 0.22 * fbm(dir * 68.0);
        float moonInnerHalo = pow(moonDot, 260.0) * 0.34;
        float moonOuterHalo = pow(moonDot, 28.0) * 0.14;
        float moonWideScatter = pow(moonDot, 6.0) * 0.055;

        // Delicate high-altitude wispy winter clouds backlit by the moon
        float cloudNoise = fbm(vec3(dir.xz / max(dir.y + 0.25, 0.15) * 1.4 + vec2(uTime * 0.008, 0.0), 1.5));
        float clouds = smoothstep(0.54, 0.84, cloudNoise) * smoothstep(0.04, 0.25, dir.y) * (1.0 - smoothstep(0.55, 0.9, dir.y));
        vec3 cloudCol = mix(vec3(0.07, 0.14, 0.28), vec3(0.42, 0.64, 0.92), pow(moonDot, 5.0)) * clouds * 0.20;

        vec3 moonCol = vec3(0.92, 0.96, 1.0) * moonDisc * moonTex * 1.45
                     + vec3(0.62, 0.82, 1.0) * moonInnerHalo
                     + vec3(0.28, 0.50, 0.84) * (moonOuterHalo + moonWideScatter);

        vec3 col = (baseSky + nebula + cloudCol + moonCol) * (0.06 + 0.94 * uSkyReveal);
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  group.add(skyDome);

  // 2. Multi-Scale Crisp Twinkling Starfield
  const count = quality.starCount;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);

  const palette = [
    new THREE.Color('#fff9ee'),
    new THREE.Color('#ffd88a'),
    new THREE.Color('#9cdfff'),
    new THREE.Color('#e2f0ff'),
    new THREE.Color('#b6f5e5')
  ];

  for (let i = 0; i < count; i++) {
    const u = Math.random();
    const v = Math.random();
    const theta = 2 * Math.PI * u;
    const phi = Math.acos(1.0 - v * 0.96); // Upper sky dome above mountain peaks
    const radius = 140 + Math.random() * 68;

    positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = Math.max(4, radius * Math.cos(phi));
    positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);

    const r = Math.random();
    let c;
    if (r < 0.5) c = palette[0];
    else if (r < 0.72) c = palette[3];
    else if (r < 0.88) c = palette[2];
    else if (r < 0.96) c = palette[1];
    else c = palette[4];

    const brightness = 0.52 + Math.random() * 0.48;
    colors[i * 3] = c.r * brightness;
    colors[i * 3 + 1] = c.g * brightness;
    colors[i * 3 + 2] = c.b * brightness;

    sizes[i] = 0.75 + Math.pow(Math.random(), 3.8) * 4.4;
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
      uOpacity: { value: 0.15 }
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
        float twinkle = 0.58 + 0.42 * sin(uTime * (0.8 + fract(aPhase) * 2.4) + aPhase * 6.2831);
        vTwinkle = twinkle;

        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        gl_PointSize = aSize * uPixelRatio * (215.0 / max(-mvPosition.z, 1.0)) * (0.85 + 0.25 * twinkle);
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

        float core = exp(-d * d * 32.0);
        float halo = smoothstep(0.5, 0.0, d) * 0.4;
        float alpha = (core + halo) * vTwinkle * uOpacity;
        gl_FragColor = vec4(vColor * (1.0 + core * 0.65), alpha);
      }
    `
  });

  const stars = new THREE.Points(starGeo, starMat);
  group.add(stars);

  return {
    group,
    moonDir,
    setSkyReveal(value) {
      skyMat.uniforms.uSkyReveal.value = value;
    },
    setStarsReveal(value) {
      starMat.uniforms.uOpacity.value = value;
    },
    setReveal(value) {
      skyMat.uniforms.uSkyReveal.value = value;
      starMat.uniforms.uOpacity.value = Math.max(0.25, value);
    },
    setPixelRatio(pr) {
      starMat.uniforms.uPixelRatio.value = pr;
    },
    update(elapsed, delta, reducedMotion) {
      const timeScale = reducedMotion ? 0.25 : 1.0;
      skyMat.uniforms.uTime.value = elapsed * timeScale;
      starMat.uniforms.uTime.value = elapsed * timeScale;
      if (!reducedMotion) {
        stars.rotation.y += delta * 0.0032;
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
