import * as THREE from 'three';

/**
 * Multi-layer Depth Snowfall rendered completely on the GPU.
 * 3 layers (foreground bokeh, mid-ground crisp flakes, distant fine winter mist)
 * with independent fall speeds, wind drift, and vertical wraparound.
 */
export function createSnowfall(quality) {
  const group = new THREE.Group();
  group.name = 'Snowfall';

  const layers = [];
  const layerConfigs = [
    // Foreground soft dreamy snowflakes
    {
      count: quality.snowCounts[0],
      areaX: 46,
      areaY: 34,
      areaZ: 42,
      minSize: 3.4,
      maxSize: 6.2,
      speedMin: 0.75,
      speedMax: 1.45,
      swayAmp: 0.85,
      opacity: 0.62,
      color: '#FFF8EA'
    },
    // Mid-ground crisp snowflakes
    {
      count: quality.snowCounts[1],
      areaX: 68,
      areaY: 42,
      areaZ: 64,
      minSize: 2.0,
      maxSize: 3.8,
      speedMin: 0.55,
      speedMax: 1.15,
      swayAmp: 0.65,
      opacity: 0.76,
      color: '#E7F6FF'
    },
    // Distant delicate snowfall mist
    {
      count: quality.snowCounts[2],
      areaX: 98,
      areaY: 50,
      areaZ: 92,
      minSize: 1.1,
      maxSize: 2.3,
      speedMin: 0.35,
      speedMax: 0.78,
      swayAmp: 0.45,
      opacity: 0.5,
      color: '#8BDFFF'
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
      positions[i * 3 + 2] = (Math.random() - 0.5) * cfg.areaZ;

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
        uReveal: { value: 0.0 },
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

        void main() {
          vec3 p = position;
          // Continuous falling wraparound
          float y = mod(p.y - uTime * aSpeed, uHeight) - 1.5;
          p.y = y;

          // Gentle swirling winter breeze
          p.x += sin(uTime * 0.55 + aPhase + y * 0.22) * uSwayAmp;
          p.z += cos(uTime * 0.42 + aPhase * 1.3 + y * 0.18) * uSwayAmp * 0.8;

          // Smooth fade in at top and out right at snowy ground
          float fadeTop = 1.0 - smoothstep(uHeight - 6.0, uHeight - 1.5, y);
          float fadeGround = smoothstep(-1.2, 1.4, y);
          vAlpha = fadeTop * fadeGround;

          vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          gl_PointSize = aSize * uPixelRatio * (18.0 / max(-mvPosition.z, 1.2));
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform float uOpacity;
        uniform float uReveal;
        varying float vAlpha;

        void main() {
          vec2 uv = gl_PointCoord - vec2(0.5);
          float d = length(uv);
          if (d > 0.5) discard;

          float soft = pow(1.0 - d * 2.0, 1.85);
          float core = exp(-d * d * 20.0) * 0.55;
          float alpha = (soft * 0.65 + core) * uOpacity * vAlpha * uReveal;
          gl_FragColor = vec4(uColor, alpha);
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
