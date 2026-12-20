import * as THREE from 'three';

/**
 * 4-Layer Cinematic Depth Snowfall rendered on the GPU:
 * 0. Foreground soft lens-bokeh flakes passing close to the camera (stunning during Intro Journey)
 * 1. Near-midground crystalline snowflakes catching warm golden light near the Hero Tree
 * 2. Valley-wide drifting alpine snow
 * 3. Distant fine high-altitude winter snow mist
 */
export function createSnowfall(quality) {
  const group = new THREE.Group();
  group.name = 'CinematicSnowfall';

  const layers = [];
  const layerConfigs = [
    // 0. Foreground soft bokeh snowflakes (approach & hero depth)
    {
      count: quality.snowCounts[0],
      areaX: 46,
      areaY: 32,
      areaZ: 74,
      zCenter: 22,
      minSize: 5.5,
      maxSize: 10.5,
      speedMin: 0.9,
      speedMax: 1.65,
      swayAmp: 1.15,
      opacity: 0.34,
      softness: 1.35,
      color: '#fff6e8'
    },
    // 1. Mid-near crisp snowflakes
    {
      count: quality.snowCounts[1],
      areaX: 64,
      areaY: 40,
      areaZ: 72,
      zCenter: 8,
      minSize: 2.3,
      maxSize: 4.4,
      speedMin: 0.65,
      speedMax: 1.25,
      swayAmp: 0.78,
      opacity: 0.74,
      softness: 1.9,
      color: '#eef8ff'
    },
    // 2. Valley-wide alpine snowfall
    {
      count: quality.snowCounts[2],
      areaX: 112,
      areaY: 50,
      areaZ: 108,
      zCenter: -4,
      minSize: 1.5,
      maxSize: 3.0,
      speedMin: 0.45,
      speedMax: 0.95,
      swayAmp: 0.6,
      opacity: 0.64,
      softness: 2.1,
      color: '#d4eeff'
    },
    // 3. Distant drifting snow mist
    {
      count: quality.snowCounts[3],
      areaX: 150,
      areaY: 62,
      areaZ: 140,
      zCenter: -16,
      minSize: 1.0,
      maxSize: 2.1,
      speedMin: 0.3,
      speedMax: 0.68,
      swayAmp: 0.45,
      opacity: 0.42,
      softness: 2.2,
      color: '#9ad6ff'
    }
  ];

  for (const cfg of layerConfigs) {
    const positions = new Float32Array(cfg.count * 3);
    const sizes = new Float32Array(cfg.count);
    const speeds = new Float32Array(cfg.count);
    const phases = new Float32Array(cfg.count);

    for (let i = 0; i < cfg.count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * cfg.areaX;
      positions[i * 3 + 1] = Math.random() * cfg.areaY;
      positions[i * 3 + 2] = (Math.random() - 0.5) * cfg.areaZ + cfg.zCenter;

      sizes[i] = cfg.minSize + Math.random() * (cfg.maxSize - cfg.minSize);
      speeds[i] = cfg.speedMin + Math.random() * (cfg.speedMax - cfg.speedMin);
      phases[i] = Math.random() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uHeight: { value: cfg.areaY },
        uSwayAmp: { value: cfg.swayAmp },
        uOpacity: { value: cfg.opacity },
        uSoftness: { value: cfg.softness },
        uReveal: { value: 0.0 },
        uWarmGlow: { value: 0.0 },
        uPixelRatio: { value: quality.pixelRatio },
        uColor: { value: new THREE.Color(cfg.color) }
      },
      vertexShader: /* glsl */ `
        attribute float aSize;
        attribute float aSpeed;
        attribute float aPhase;
        uniform float uTime;
        uniform float uHeight;
        uniform float uSwayAmp;
        uniform float uPixelRatio;
        varying float vAlpha;
        varying float vTreeWarmth;

        void main() {
          vec3 p = position;
          float y = mod(p.y - uTime * aSpeed, uHeight) - 0.5;
          p.y = y;

          // Swirling mountain breeze drift
          p.x += sin(uTime * 0.52 + aPhase + y * 0.19) * uSwayAmp + sin(uTime * 0.22) * 0.7;
          p.z += cos(uTime * 0.40 + aPhase * 1.3 + y * 0.16) * uSwayAmp * 0.8;

          float fadeTop = 1.0 - smoothstep(uHeight - 6.0, uHeight - 0.5, y);
          float fadeGround = smoothstep(-0.4, 1.8, y);

          // Snowflakes passing near the Hero Christmas Tree catch its warm golden illumination!
          float distTree = length(p - vec3(0.0, 8.0, 0.0));
          vTreeWarmth = exp(-distTree * distTree * 0.0065);

          vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
          float nearFade = smoothstep(1.2, 4.2, -mvPosition.z);
          vAlpha = fadeTop * fadeGround * nearFade;

          gl_Position = projectionMatrix * mvPosition;
          gl_PointSize = clamp(aSize * uPixelRatio * (19.0 / max(-mvPosition.z, 1.4)), 1.0, 42.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform float uOpacity;
        uniform float uSoftness;
        uniform float uReveal;
        uniform float uWarmGlow;
        varying float vAlpha;
        varying float vTreeWarmth;

        void main() {
          vec2 uv = gl_PointCoord - vec2(0.5);
          float d = length(uv);
          if (d > 0.5) discard;

          float soft = pow(1.0 - d * 2.0, uSoftness);
          float core = exp(-d * d * 22.0) * 0.52;
          vec3 col = mix(uColor, vec3(1.0, 0.86, 0.58), vTreeWarmth * uWarmGlow * 0.72);
          float alpha = (soft * 0.65 + core) * uOpacity * vAlpha * uReveal;
          gl_FragColor = vec4(col, alpha);
        }
      `
    });

    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    group.add(points);
    layers.push({ geo, mat, points });
  }

  return {
    group,
    setReveal(value) {
      for (const layer of layers) {
        layer.mat.uniforms.uReveal.value = value;
      }
    },
    setWarmGlow(value) {
      for (const layer of layers) {
        layer.mat.uniforms.uWarmGlow.value = value;
      }
    },
    setPixelRatio(pr) {
      for (const layer of layers) {
        layer.mat.uniforms.uPixelRatio.value = pr;
      }
    },
    update(elapsed, reducedMotion) {
      const t = reducedMotion ? elapsed * 0.25 : elapsed;
      for (const layer of layers) {
        layer.mat.uniforms.uTime.value = t;
      }
    },
    dispose() {
      for (const layer of layers) {
        layer.geo.dispose();
        layer.mat.dispose();
      }
    }
  };
}
