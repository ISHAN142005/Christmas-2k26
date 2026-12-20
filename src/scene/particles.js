import * as THREE from 'three';

/**
 * Magical Winter Atmospheric VFX:
 * 1. Floating golden & emerald bokeh fireflies drifting around the clearing & lake
 * 2. Interactive golden particle bursts on tree, star, or village clicks
 * 3. Live 3D golden fairy-dust trail following the visitor's cursor through the winter air
 */
export function createMagicalParticles(quality) {
  const group = new THREE.Group();
  group.name = 'MagicalParticles';

  const disposables = [];

  // =========================================================================
  // 1. FLOATING GOLDEN & EMERALD WINTER FIREFLIES
  // =========================================================================
  const moteCount = quality.ambientMotes;
  const mPos = new Float32Array(moteCount * 3);
  const mCol = new Float32Array(moteCount * 3);
  const mSize = new Float32Array(moteCount);
  const mPhase = new Float32Array(moteCount);

  const palette = [
    new THREE.Color('#ffd882'),
    new THREE.Color('#19e6a8'),
    new THREE.Color('#9cdfff'),
    new THREE.Color('#fff7e6')
  ];

  for (let i = 0; i < moteCount; i++) {
    const r = 4.2 + Math.random() * 28.0;
    const angle = Math.random() * Math.PI * 2;
    mPos[i * 3] = Math.cos(angle) * r;
    mPos[i * 3 + 1] = 0.6 + Math.random() * 19.5;
    mPos[i * 3 + 2] = Math.sin(angle) * r;

    const c = palette[i % palette.length];
    mCol[i * 3] = c.r;
    mCol[i * 3 + 1] = c.g;
    mCol[i * 3 + 2] = c.b;

    mSize[i] = 1.9 + Math.pow(Math.random(), 2.1) * 4.2;
    mPhase[i] = Math.random() * Math.PI * 2;
  }

  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
  moteGeo.setAttribute('aColor', new THREE.BufferAttribute(mCol, 3));
  moteGeo.setAttribute('aSize', new THREE.BufferAttribute(mSize, 1));
  moteGeo.setAttribute('aPhase', new THREE.BufferAttribute(mPhase, 1));
  disposables.push(moteGeo);

  const moteMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uReveal: { value: 0.0 },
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
        p.x += sin(uTime * 0.34 + aPhase) * 1.15;
        p.y += cos(uTime * 0.26 + aPhase * 1.4) * 0.85 + mod(uTime * 0.16 + aPhase * 3.0, 18.0) * 0.07;
        p.z += cos(uTime * 0.30 + aPhase * 0.9) * 1.15;

        vColor = aColor;
        vAlpha = 0.32 + 0.68 * (0.5 + 0.5 * sin(uTime * 1.35 + aPhase * 4.0));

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
        float glow = exp(-d * d * 18.0) * 0.85 + pow(1.0 - d * 2.0, 2.2) * 0.32;
        gl_FragColor = vec4(vColor * 1.25, glow * vAlpha * uReveal * 0.68);
      }
    `
  });
  disposables.push(moteMat);

  const motes = new THREE.Points(moteGeo, moteMat);
  motes.frustumCulled = false;
  group.add(motes);

  // =========================================================================
  // 2. INTERACTIVE CLICK-BURST & RISING LANTERN PARTICLE SYSTEM
  // =========================================================================
  const burstCount = quality.burstParticles;
  const bPos = new Float32Array(burstCount * 3);
  const bVel = new Float32Array(burstCount * 3);
  const bCol = new Float32Array(burstCount * 3);
  const bSize = new Float32Array(burstCount);
  const bLife = new Float32Array(burstCount);
  const bMaxLife = new Float32Array(burstCount);
  const bGravity = new Float32Array(burstCount);

  for (let i = 0; i < burstCount; i++) {
    bLife[i] = 0;
    bMaxLife[i] = 1;
    bSize[i] = 2.6 + Math.random() * 4.4;
    bGravity[i] = 2.0;
  }

  const burstGeo = new THREE.BufferGeometry();
  burstGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
  burstGeo.setAttribute('aColor', new THREE.BufferAttribute(bCol, 3));
  burstGeo.setAttribute('aSize', new THREE.BufferAttribute(bSize, 1));
  burstGeo.setAttribute('aLifeRatio', new THREE.BufferAttribute(new Float32Array(burstCount), 1));
  disposables.push(burstGeo);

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
        gl_PointSize = max(0.0, s) * uPixelRatio * (32.0 / max(-mv.z, 1.5));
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
        float halo = pow(1.0 - d * 2.0, 2.2) * 0.58;
        gl_FragColor = vec4(vColor * (1.45 + core * 0.85), (core + halo) * vLife);
      }
    `
  });
  disposables.push(burstMat);

  const burstPoints = new THREE.Points(burstGeo, burstMat);
  burstPoints.frustumCulled = false;
  group.add(burstPoints);

  const burstColors = [
    new THREE.Color('#ffd882'),
    new THREE.Color('#fff8ea'),
    new THREE.Color('#ffe29c'),
    new THREE.Color('#19e6a8'),
    new THREE.Color('#9cdfff')
  ];

  let burstActive = false;

  function triggerBurst(origin = new THREE.Vector3(0, 7.5, 0), mode = 'spark') {
    burstActive = true;
    const posAttr = burstGeo.attributes.position;
    const colAttr = burstGeo.attributes.aColor;
    const sizeAttr = burstGeo.attributes.aSize;

    const isLantern = mode === 'lanterns';
    const isSupernova = mode === 'supernova';

    for (let i = 0; i < burstCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const speed = isLantern
        ? 0.8 + Math.random() * 2.0
        : isSupernova
        ? 4.2 + Math.pow(Math.random(), 0.7) * 11.0
        : 2.6 + Math.pow(Math.random(), 0.7) * 7.2;

      bPos[i * 3] = origin.x + (Math.random() - 0.5) * (isLantern ? 4.5 : 0.7);
      bPos[i * 3 + 1] = origin.y + (Math.random() - 0.5) * 0.7;
      bPos[i * 3 + 2] = origin.z + (Math.random() - 0.5) * (isLantern ? 4.5 : 0.7);

      if (isLantern) {
        bVel[i * 3] = (Math.random() - 0.5) * 1.4;
        bVel[i * 3 + 1] = 1.6 + Math.random() * 2.8;
        bVel[i * 3 + 2] = (Math.random() - 0.5) * 1.4;
        bGravity[i] = -0.35; // Gently float upward like warm sky lanterns!
        bSize[i] = 3.5 + Math.random() * 4.5;
        bMaxLife[i] = 3.2 + Math.random() * 2.4;
      } else {
        bVel[i * 3] = Math.sin(phi) * Math.cos(theta) * speed;
        bVel[i * 3 + 1] = Math.cos(phi) * speed * 0.85 + (isSupernova ? 1.8 : 2.5);
        bVel[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * speed;
        bGravity[i] = isSupernova ? 1.1 : 2.1;
        bSize[i] = (isSupernova ? 3.2 : 2.4) + Math.random() * 4.2;
        bMaxLife[i] = (isSupernova ? 2.1 : 1.45) + Math.random() * 1.4;
      }

      const c = isLantern
        ? burstColors[Math.floor(Math.random() * 3)]
        : burstColors[
            Math.random() < 0.74
              ? Math.floor(Math.random() * 3)
              : 3 + Math.floor(Math.random() * 2)
          ];
      bCol[i * 3] = c.r;
      bCol[i * 3 + 1] = c.g;
      bCol[i * 3 + 2] = c.b;
      bLife[i] = bMaxLife[i];
    }

    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
    sizeAttr.needsUpdate = true;
  }

  // =========================================================================
  // 3. 3D GOLDEN FAIRY-DUST CURSOR TRAIL
  // =========================================================================
  const trailCount = 72;
  const tPos = new Float32Array(trailCount * 3);
  const tVel = new Float32Array(trailCount * 3);
  const tLife = new Float32Array(trailCount);
  const tSize = new Float32Array(trailCount);
  let trailHead = 0;

  for (let i = 0; i < trailCount; i++) {
    tLife[i] = 0;
    tSize[i] = 2.0 + Math.random() * 2.6;
  }

  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute('position', new THREE.BufferAttribute(tPos, 3));
  trailGeo.setAttribute('aLife', new THREE.BufferAttribute(tLife, 1));
  trailGeo.setAttribute('aSize', new THREE.BufferAttribute(tSize, 1));
  disposables.push(trailGeo);

  const trailMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uPixelRatio: { value: quality.pixelRatio }
    },
    vertexShader: /* glsl */ `
      attribute float aLife;
      attribute float aSize;
      uniform float uPixelRatio;
      varying float vLife;
      void main() {
        vLife = aLife;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = aSize * aLife * uPixelRatio * (26.0 / max(-mv.z, 1.5));
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vLife;
      void main() {
        if (vLife <= 0.01) discard;
        vec2 uv = gl_PointCoord - vec2(0.5);
        float d = length(uv);
        if (d > 0.5) discard;
        float core = exp(-d * d * 32.0);
        float halo = smoothstep(0.5, 0.0, d) * 0.45;
        vec3 col = mix(vec3(1.0, 0.80, 0.44), vec3(1.0, 0.98, 0.90), core);
        gl_FragColor = vec4(col * 1.4, (core + halo) * vLife * 0.85);
      }
    `
  });
  disposables.push(trailMat);

  const trailPoints = new THREE.Points(trailGeo, trailMat);
  trailPoints.frustumCulled = false;
  group.add(trailPoints);

  function spawnCursorSpark(worldPos) {
    for (let k = 0; k < 2; k++) {
      const idx = trailHead;
      trailHead = (trailHead + 1) % trailCount;
      tPos[idx * 3] = worldPos.x + (Math.random() - 0.5) * 0.22;
      tPos[idx * 3 + 1] = worldPos.y + (Math.random() - 0.5) * 0.22;
      tPos[idx * 3 + 2] = worldPos.z + (Math.random() - 0.5) * 0.22;
      tVel[idx * 3] = (Math.random() - 0.5) * 0.55;
      tVel[idx * 3 + 1] = 0.25 + Math.random() * 0.55;
      tVel[idx * 3 + 2] = (Math.random() - 0.5) * 0.55;
      tLife[idx] = 1.0;
    }
    trailGeo.attributes.position.needsUpdate = true;
    trailGeo.attributes.aLife.needsUpdate = true;
  }

  return {
    group,
    triggerBurst,
    spawnCursorSpark,
    setReveal(value) {
      moteMat.uniforms.uReveal.value = value;
    },
    setPixelRatio(pr) {
      moteMat.uniforms.uPixelRatio.value = pr;
      burstMat.uniforms.uPixelRatio.value = pr;
      trailMat.uniforms.uPixelRatio.value = pr;
    },
    update(elapsed, delta, reducedMotion) {
      const t = reducedMotion ? elapsed * 0.25 : elapsed;
      moteMat.uniforms.uTime.value = t;

      // Update 3D cursor fairy dust
      let anyTrail = false;
      for (let i = 0; i < trailCount; i++) {
        if (tLife[i] <= 0) continue;
        anyTrail = true;
        tLife[i] = Math.max(0, tLife[i] - delta * 1.15);
        tPos[i * 3] += tVel[i * 3] * delta;
        tPos[i * 3 + 1] += tVel[i * 3 + 1] * delta;
        tPos[i * 3 + 2] += tVel[i * 3 + 2] * delta;
      }
      if (anyTrail) {
        trailGeo.attributes.position.needsUpdate = true;
        trailGeo.attributes.aLife.needsUpdate = true;
      }

      if (!burstActive) return;

      let anyAlive = false;
      const posAttr = burstGeo.attributes.position;
      const lifeAttr = burstGeo.attributes.aLifeRatio;
      const drag = Math.exp(-delta * 1.35);

      for (let i = 0; i < burstCount; i++) {
        if (bLife[i] <= 0) {
          lifeAttr.array[i] = 0;
          continue;
        }
        anyAlive = true;
        bLife[i] -= delta;
        lifeAttr.array[i] = Math.max(0, bLife[i] / bMaxLife[i]);

        bVel[i * 3] *= drag;
        bVel[i * 3 + 1] = (bVel[i * 3 + 1] - delta * bGravity[i]) * drag;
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
      disposables.forEach((d) => d.dispose());
    }
  };
}
