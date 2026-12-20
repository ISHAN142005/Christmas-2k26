import * as THREE from 'three';

/**
 * PRIORITY 5A: PROFESSIONAL CHRISTMAS FIREWORKS SHOW ("LIGHT UP THE SKY")
 *
 * Launches luminous aerial shells from the snowy alpine horizon, exploding into
 * 4 choreographed patterns (Chrysanthemum, Willow, Cosmic Ring, Double Peony)
 * in champagne gold, emerald, icy blue, and warm white — with subtle dynamic
 * flash illumination across the snowy valley and zero per-frame GC allocations.
 */
export function createFireworksSystem(quality, { onBurstSound } = {}) {
  const group = new THREE.Group();
  group.name = 'ChristmasFireworks';

  const disposables = [];
  const SHELL_POOL = 6;
  const SPARKS_PER_SHELL = quality.name === 'low' ? 140 : quality.name === 'medium' ? 220 : 320;
  const TOTAL_SPARKS = SHELL_POOL * SPARKS_PER_SHELL;

  const positions = new Float32Array(TOTAL_SPARKS * 3);
  const velocities = new Float32Array(TOTAL_SPARKS * 3);
  const colors = new Float32Array(TOTAL_SPARKS * 3);
  const sizes = new Float32Array(TOTAL_SPARKS);
  const lives = new Float32Array(TOTAL_SPARKS);
  const maxLives = new Float32Array(TOTAL_SPARKS);
  const drags = new Float32Array(TOTAL_SPARKS);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aLife', new THREE.BufferAttribute(new Float32Array(TOTAL_SPARKS), 1));
  disposables.push(geo);

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uPixelRatio: { value: quality.pixelRatio }
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aLife;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vLife;
      void main() {
        vColor = aColor;
        vLife = aLife;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        float envelope = smoothstep(0.0, 0.12, aLife) * pow(aLife, 0.48);
        gl_PointSize = max(0.0, aSize * envelope) * uPixelRatio * (68.0 / max(-mv.z, 2.0));
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vLife;
      void main() {
        if (vLife <= 0.01) discard;
        vec2 uv = gl_PointCoord - vec2(0.5);
        float d = length(uv);
        if (d > 0.5) discard;
        float core = exp(-d * d * 36.0);
        float halo = pow(smoothstep(0.5, 0.02, d), 2.1) * 0.52;
        gl_FragColor = vec4(vColor * (1.45 + core * 0.9), (core + halo) * vLife);
      }
    `
  });
  disposables.push(mat);

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  group.add(points);

  // Subtle transient sky flash light illuminating snow & tree on each aerial burst
  const flashLight = new THREE.PointLight('#ffd882', 0, 120, 1.2);
  flashLight.position.set(0, 26, -34);
  group.add(flashLight);

  const palette = [
    new THREE.Color('#ffd87a'), // champagne gold
    new THREE.Color('#19e6a8'), // emerald
    new THREE.Color('#8cdfff'), // icy blue
    new THREE.Color('#fff7e6'), // warm white
    new THREE.Color('#ffaf52')  // rich amber gold
  ];

  // Ascending rocket slots
  const rockets = [];
  for (let i = 0; i < SHELL_POOL; i++) {
    rockets.push({
      active: false,
      pos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      targetY: 28,
      pattern: i % 4,
      colorA: palette[0].clone(),
      colorB: palette[3].clone(),
      slotIndex: i
    });
  }

  let nextSlot = 0;
  let flashIntensity = 0;
  const queuedLaunches = [];
  let rareAutoTimer = 78.0;

  function launchShell(xOverride, yOverride, patternOverride, instantBurst = false) {
    const slot = nextSlot;
    nextSlot = (nextSlot + 1) % SHELL_POOL;
    const r = rockets[slot];

    const side = Math.random() > 0.5 ? 1 : -1;
    const startX = xOverride !== undefined ? xOverride : side * (11 + Math.random() * 18);
    const startZ = -26 - Math.random() * 12;
    const targetY = yOverride !== undefined ? yOverride : 21 + Math.random() * 7;

    r.active = true;
    r.pos.set(startX, instantBurst ? targetY : 12.0, startZ);
    r.vel.set((Math.random() - 0.5) * 1.8, 28 + Math.random() * 4, (Math.random() - 0.5) * 1.2);
    r.targetY = targetY;
    r.pattern = patternOverride !== undefined ? patternOverride : Math.floor(Math.random() * 4);

    // Curated festive color pairings
    const pairIdx = Math.floor(Math.random() * 4);
    if (pairIdx === 0) {
      r.colorA.copy(palette[0]);
      r.colorB.copy(palette[3]);
    } else if (pairIdx === 1) {
      r.colorA.copy(palette[1]);
      r.colorB.copy(palette[0]);
    } else if (pairIdx === 2) {
      r.colorA.copy(palette[2]);
      r.colorB.copy(palette[3]);
    } else {
      r.colorA.copy(palette[4]);
      r.colorB.copy(palette[1]);
    }

    if (instantBurst) {
      detonateRocket(r);
    }
  }

  function detonateRocket(r) {
    r.active = false;
    const base = r.slotIndex * SPARKS_PER_SHELL;

    flashLight.position.copy(r.pos);
    flashLight.color.copy(r.colorA);
    flashIntensity = 18.0;
    if (onBurstSound) onBurstSound();

    const tiltX = (Math.random() - 0.5) * 0.9;
    const tiltZ = (Math.random() - 0.5) * 0.9;
    const tiltQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(tiltX, 0, tiltZ));
    const dir = new THREE.Vector3();

    for (let i = 0; i < SPARKS_PER_SHELL; i++) {
      const idx = base + i;
      positions[idx * 3] = r.pos.x;
      positions[idx * 3 + 1] = r.pos.y;
      positions[idx * 3 + 2] = r.pos.z;

      let speed = 10.0;
      let col = r.colorA;
      let life = 2.6 + Math.random() * 1.1;
      let drag = 1.25;
      let sz = 4.2 + Math.random() * 3.4;

      if (r.pattern === 0) {
        // Chrysanthemum golden sphere
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        speed = 9.5 + Math.random() * 5.2;
        dir.set(Math.sin(phi) * Math.cos(theta), Math.cos(phi), Math.sin(phi) * Math.sin(theta));
        col = Math.random() < 0.72 ? r.colorA : r.colorB;
      } else if (r.pattern === 1) {
        // Drooping Emerald & Gold Willow
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        speed = 7.5 + Math.random() * 4.5;
        dir.set(Math.sin(phi) * Math.cos(theta), Math.cos(phi) * 0.9 + 0.25, Math.sin(phi) * Math.sin(theta));
        drag = 0.85;
        life = 2.7 + Math.random() * 1.1;
        col = Math.random() < 0.65 ? r.colorA : r.colorB;
      } else if (r.pattern === 2) {
        // Geometric Champagne Cosmic Ring + Starburst core
        if (i < SPARKS_PER_SHELL * 0.68) {
          const a = (i / (SPARKS_PER_SHELL * 0.68)) * Math.PI * 2;
          dir.set(Math.cos(a), (Math.random() - 0.5) * 0.12, Math.sin(a)).applyQuaternion(tiltQuat);
          speed = 11.5 + Math.random() * 1.6;
          col = r.colorA;
          sz = 3.2 + Math.random() * 1.8;
        } else {
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.acos(2 * Math.random() - 1);
          dir.set(Math.sin(phi) * Math.cos(theta), Math.cos(phi), Math.sin(phi) * Math.sin(theta));
          speed = 4.5 + Math.random() * 3.0;
          col = r.colorB;
        }
      } else {
        // Double Peony (outer emerald ring + bright gold inner heart)
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        dir.set(Math.sin(phi) * Math.cos(theta), Math.cos(phi), Math.sin(phi) * Math.sin(theta));
        const isInner = i < SPARKS_PER_SHELL * 0.42;
        speed = isInner ? 5.5 + Math.random() * 2.5 : 11.5 + Math.random() * 3.8;
        col = isInner ? r.colorB : r.colorA;
      }

      velocities[idx * 3] = dir.x * speed;
      velocities[idx * 3 + 1] = dir.y * speed;
      velocities[idx * 3 + 2] = dir.z * speed;

      colors[idx * 3] = col.r;
      colors[idx * 3 + 1] = col.g;
      colors[idx * 3 + 2] = col.b;

      sizes[idx] = sz;
      maxLives[idx] = life;
      lives[idx] = life;
      drags[idx] = drag;
    }

    geo.attributes.position.needsUpdate = true;
    geo.attributes.aColor.needsUpdate = true;
    geo.attributes.aSize.needsUpdate = true;
  }

  function triggerShow() {
    // Immediate dramatic opening pair + choreographed 9-shell sky finale!
    launchShell(-15, 22, 0, true);
    launchShell(15, 24, 2, true);

    const choreography = [
      { delay: 0.45, x: -9, y: 26, p: 3, instant: false },
      { delay: 0.95, x: 18, y: 23, p: 1, instant: false },
      { delay: 1.55, x: -19, y: 24, p: 1, instant: false },
      { delay: 2.2, x: 10, y: 27, p: 2, instant: false },
      { delay: 2.85, x: -12, y: 25, p: 0, instant: false },
      { delay: 3.55, x: 16, y: 25, p: 3, instant: false },
      { delay: 4.15, x: 0, y: 28, p: 0, instant: false }
    ];
    for (const item of choreography) {
      queuedLaunches.push({ ...item });
    }
    rareAutoTimer = 95.0;
  }

  return {
    group,
    triggerShow,
    triggerSingle: () => launchShell(),
    setPixelRatio(pr) {
      mat.uniforms.uPixelRatio.value = pr;
    },
    update(delta, reducedMotion, allowAuto = false) {
      if (allowAuto && !reducedMotion) {
        rareAutoTimer -= delta;
        if (rareAutoTimer <= 0) {
          queuedLaunches.push({ delay: 0.0, x: -15, y: 28, p: 0 });
          queuedLaunches.push({ delay: 0.65, x: 17, y: 30, p: 2 });
          rareAutoTimer = 85.0 + Math.random() * 45.0;
        }
      }

      for (let i = queuedLaunches.length - 1; i >= 0; i--) {
        queuedLaunches[i].delay -= delta;
        if (queuedLaunches[i].delay <= 0) {
          const q = queuedLaunches[i];
          launchShell(q.x, q.y, q.p);
          queuedLaunches.splice(i, 1);
        }
      }

      if (flashIntensity > 0.01) {
        flashIntensity = Math.max(0, flashIntensity - delta * 26.0);
        flashLight.intensity = flashIntensity;
      } else {
        flashLight.intensity = 0;
      }

      let anyChanged = false;
      const lifeAttr = geo.attributes.aLife;

      // Update ascending rockets (leave sparkling tail in their slot's first few sparks)
      for (const r of rockets) {
        if (!r.active) continue;
        anyChanged = true;
        r.pos.addScaledVector(r.vel, delta);
        r.vel.y -= delta * 6.5;

        // Emit bright rocket head into first particle of its slot
        const headIdx = r.slotIndex * SPARKS_PER_SHELL;
        positions[headIdx * 3] = r.pos.x;
        positions[headIdx * 3 + 1] = r.pos.y;
        positions[headIdx * 3 + 2] = r.pos.z;
        colors[headIdx * 3] = 1.0;
        colors[headIdx * 3 + 1] = 0.92;
        colors[headIdx * 3 + 2] = 0.68;
        sizes[headIdx] = 4.6;
        lives[headIdx] = 0.25;
        maxLives[headIdx] = 0.25;
        geo.attributes.aColor.needsUpdate = true;
        geo.attributes.aSize.needsUpdate = true;

        if (r.pos.y >= r.targetY || r.vel.y <= 1.2) {
          detonateRocket(r);
        }
      }

      // Update exploding sparks
      for (let i = 0; i < TOTAL_SPARKS; i++) {
        if (lives[i] <= 0) {
          if (lifeAttr.array[i] !== 0) {
            lifeAttr.array[i] = 0;
            anyChanged = true;
          }
          continue;
        }
        anyChanged = true;
        lives[i] -= delta;
        const ratio = Math.max(0, lives[i] / Math.max(maxLives[i], 0.01));
        lifeAttr.array[i] = ratio;

        const dFactor = Math.exp(-delta * (drags[i] || 1.3));
        velocities[i * 3] *= dFactor;
        velocities[i * 3 + 1] = (velocities[i * 3 + 1] - delta * 4.4) * dFactor;
        velocities[i * 3 + 2] *= dFactor;

        positions[i * 3] += velocities[i * 3] * delta;
        positions[i * 3 + 1] += velocities[i * 3 + 1] * delta;
        positions[i * 3 + 2] += velocities[i * 3 + 2] * delta;
      }

      if (anyChanged) {
        geo.attributes.position.needsUpdate = true;
        lifeAttr.needsUpdate = true;
      }
    },
    dispose() {
      disposables.forEach((d) => d.dispose());
    }
  };
}
