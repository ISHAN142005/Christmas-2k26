import * as THREE from 'three';

/**
 * Floating Magical Ambient Motes + Interactive Click Golden Particle Bursts
 * All bursts reuse pre-allocated Float32Arrays for zero GC pauses.
 */
export function createMagicalParticles(quality) {
  const group = new THREE.Group();
  group.name = 'MagicalParticles';

  // =========================================================================
  // 1. FLOATING COSMIC FIREFLIES / MAGICAL BOKEH MOTES
  // =========================================================================
  const moteCount = quality.ambientMotes;
  const mPos = new Float32Array(moteCount * 3);
  const mCol = new Float32Array(moteCount * 3);
  const mSize = new Float32Array(moteCount);
  const mPhase = new Float32Array(moteCount);

  const palette = [
    new THREE.Color('#FFD88A'),
    new THREE.Color('#00D89A'),
    new THREE.Color('#8BDFFF'),
    new THREE.Color('#FFF8EA')
  ];

  for (let i = 0; i < moteCount; i++) {
    const r = 4.5 + Math.random() * 28.0;
    const angle = Math.random() * Math.PI * 2;
    mPos[i * 3] = Math.cos(angle) * r;
    mPos[i * 3 + 1] = 0.5 + Math.random() * 19.0;
    mPos[i * 3 + 2] = Math.sin(angle) * r;

    const c = palette[i % palette.length];
    mCol[i * 3] = c.r;
    mCol[i * 3 + 1] = c.g;
    mCol[i * 3 + 2] = c.b;

    mSize[i] = 2.0 + Math.pow(Math.random(), 2.0) * 4.5;
    mPhase[i] = Math.random() * Math.PI * 2;
  }

  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
  moteGeo.setAttribute('aColor', new THREE.BufferAttribute(mCol, 3));
  moteGeo.setAttribute('aSize', new THREE.BufferAttribute(mSize, 1));
  moteGeo.setAttribute('aPhase', new THREE.BufferAttribute(mPhase, 1));

  const moteMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uReveal: { value: 0.25 },
      uPixelRatio: { value: quality.pixelRatio }
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      uniform float uTime;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        vec3 p = position;
        p.x += sin(uTime * 0.35 + aPhase) * 1.1;
        p.y += cos(uTime * 0.28 + aPhase * 1.4) * 0.9 + mod(uTime * 0.14 + aPhase * 3.0, 18.0) * 0.08;
        p.z += cos(uTime * 0.32 + aPhase * 0.9) * 1.1;

        vColor = aColor;
        vAlpha = 0.35 + 0.65 * (0.5 + 0.5 * sin(uTime * 1.4 + aPhase * 4.0));

        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = aSize * uPixelRatio * (22.0 / max(-mv.z, 1.5));
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uReveal;
      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        vec2 uv = gl_PointCoord - vec2(0.5);
        float d = length(uv);
        if (d > 0.5) discard;
        float glow = exp(-d * d * 16.0) * 0.85 + pow(1.0 - d * 2.0, 2.0) * 0.35;
        gl_FragColor = vec4(vColor * 1.25, glow * vAlpha * uReveal * 0.72);
      }
    `
  });

  const motes = new THREE.Points(moteGeo, moteMat);
  motes.frustumCulled = false;
  group.add(motes);

  // =========================================================================
  // 2. INTERACTIVE GOLDEN CLICK-BURST PARTICLE SYSTEM
  // =========================================================================
  const burstCount = quality.burstParticles;
  const bPos = new Float32Array(burstCount * 3);
  const bVel = new Float32Array(burstCount * 3);
  const bCol = new Float32Array(burstCount * 3);
  const bSize = new Float32Array(burstCount);
  const bLife = new Float32Array(burstCount);
  const bMaxLife = new Float32Array(burstCount);

  for (let i = 0; i < burstCount; i++) {
    bLife[i] = 0;
    bMaxLife[i] = 1;
    bSize[i] = 2.5 + Math.random() * 4.5;
  }

  const burstGeo = new THREE.BufferGeometry();
  burstGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
  burstGeo.setAttribute('aColor', new THREE.BufferAttribute(bCol, 3));
  burstGeo.setAttribute('aSize', new THREE.BufferAttribute(bSize, 1));
  burstGeo.setAttribute('aLifeRatio', new THREE.BufferAttribute(new Float32Array(burstCount), 1));

  const burstMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uPixelRatio: { value: quality.pixelRatio }
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aLifeRatio;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vLife;

      void main() {
        vColor = aColor;
        vLife = aLifeRatio;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        float s = aSize * sin(clamp(aLifeRatio, 0.0, 1.0) * 3.14159);
        gl_PointSize = max(0.0, s) * uPixelRatio * (30.0 / max(-mv.z, 1.5));
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vLife;

      void main() {
        if (vLife <= 0.005) discard;
        vec2 uv = gl_PointCoord - vec2(0.5);
        float d = length(uv);
        if (d > 0.5) discard;
        float core = exp(-d * d * 28.0);
        float halo = pow(1.0 - d * 2.0, 2.2) * 0.6;
        gl_FragColor = vec4(vColor * (1.4 + core * 0.9), (core + halo) * vLife);
      }
    `
  });

  const burstPoints = new THREE.Points(burstGeo, burstMat);
  burstPoints.frustumCulled = false;
  group.add(burstPoints);

  const burstColors = [
    new THREE.Color('#FFD88A'),
    new THREE.Color('#FFF8EA'),
    new THREE.Color('#FFE5A3'),
    new THREE.Color('#00D89A'),
    new THREE.Color('#8BDFFF')
  ];

  let burstActive = false;

  function triggerBurst(origin = new THREE.Vector3(0, 6.5, 0)) {
    burstActive = true;
    const posAttr = burstGeo.attributes.position;
    const colAttr = burstGeo.attributes.aColor;

    for (let i = 0; i < burstCount; i++) {
      // Spherical + upward fountain velocity distribution
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const speed = 2.6 + Math.pow(Math.random(), 0.7) * 7.2;

      bPos[i * 3] = origin.x + (Math.random() - 0.5) * 0.6;
      bPos[i * 3 + 1] = origin.y + (Math.random() - 0.5) * 0.6;
      bPos[i * 3 + 2] = origin.z + (Math.random() - 0.5) * 0.6;

      bVel[i * 3] = Math.sin(phi) * Math.cos(theta) * speed;
      bVel[i * 3 + 1] = Math.cos(phi) * speed * 0.85 + 2.4;
      bVel[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * speed;

      const c = burstColors[Math.random() < 0.72 ? Math.floor(Math.random() * 3) : 3 + Math.floor(Math.random() * 2)];
      bCol[i * 3] = c.r;
      bCol[i * 3 + 1] = c.g;
      bCol[i * 3 + 2] = c.b;

      bMaxLife[i] = 1.45 + Math.random() * 1.35;
      bLife[i] = bMaxLife[i];
    }

    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
  }

  return {
    group,
    triggerBurst,
    setReveal(value) {
      moteMat.uniforms.uReveal.value = value;
    },
    setPixelRatio(pr) {
      moteMat.uniforms.uPixelRatio.value = pr;
      burstMat.uniforms.uPixelRatio.value = pr;
    },
    update(elapsed, delta, reducedMotion) {
      const t = reducedMotion ? elapsed * 0.25 : elapsed;
      moteMat.uniforms.uTime.value = t;

      if (!burstActive) return;

      let anyAlive = false;
      const posAttr = burstGeo.attributes.position;
      const lifeAttr = burstGeo.attributes.aLifeRatio;
      const drag = Math.exp(-delta * 1.45);

      for (let i = 0; i < burstCount; i++) {
        if (bLife[i] <= 0) {
          lifeAttr.array[i] = 0;
          continue;
        }
        anyAlive = true;
        bLife[i] -= delta;
        const ratio = Math.max(0, bLife[i] / bMaxLife[i]);
        lifeAttr.array[i] = ratio;

        // Gentle swirl + gravity drag
        bVel[i * 3] *= drag;
        bVel[i * 3 + 1] = (bVel[i * 3 + 1] - delta * 2.1) * drag;
        bVel[i * 3 + 2] *= drag;

        bPos[i * 3] += bVel[i * 3] * delta;
        bPos[i * 3 + 1] += bVel[i * 3 + 1] * delta;
        bPos[i * 3 + 2] += bVel[i * 3 + 2] * delta;
      }

      posAttr.needsUpdate = true;
      lifeAttr.needsUpdate = true;
      burstActive = anyAlive;
    },
    dispose() {
      moteGeo.dispose();
      moteMat.dispose();
      burstGeo.dispose();
      burstMat.dispose();
    }
  };
}
