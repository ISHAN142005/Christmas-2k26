import * as THREE from 'three';

/**
 * Serendipitous, Interactive, and Meteor-Shower Shooting Stars across the alpine night sky.
 */
export function createShootingStars() {
  const group = new THREE.Group();
  group.name = 'ShootingStars';

  const POOL_SIZE = 7;
  const TRAIL_SEGMENTS = 28;
  const stars = [];

  for (let i = 0; i < POOL_SIZE; i++) {
    const positions = new Float32Array(TRAIL_SEGMENTS * 3);
    const progress = new Float32Array(TRAIL_SEGMENTS);
    for (let s = 0; s < TRAIL_SEGMENTS; s++) {
      progress[s] = 1.0 - s / (TRAIL_SEGMENTS - 1);
    }

    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    lineGeo.setAttribute('aProgress', new THREE.BufferAttribute(progress, 1));

    const lineMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uOpacity: { value: 0 },
        uHeadColor: { value: new THREE.Color('#fff9ee') },
        uTailColor: { value: new THREE.Color('#ffd88a') }
      },
      vertexShader: /* glsl */ `
        attribute float aProgress;
        varying float vProgress;
        void main() {
          vProgress = aProgress;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uOpacity;
        uniform vec3 uHeadColor;
        uniform vec3 uTailColor;
        varying float vProgress;
        void main() {
          float alpha = pow(vProgress, 2.0) * uOpacity;
          vec3 col = mix(uTailColor, uHeadColor, smoothstep(0.35, 1.0, vProgress));
          gl_FragColor = vec4(col * 1.75, alpha);
        }
      `
    });

    const line = new THREE.Line(lineGeo, lineMat);
    line.frustumCulled = false;
    line.visible = false;
    group.add(line);

    const headGeo = new THREE.BufferGeometry();
    headGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0]), 3));
    const headMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uOpacity: { value: 0 },
        uColor: { value: new THREE.Color('#ffd88a') }
      },
      vertexShader: /* glsl */ `
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = 22.0 * (58.0 / max(-mv.z, 1.0));
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uOpacity;
        uniform vec3 uColor;
        void main() {
          vec2 uv = gl_PointCoord - vec2(0.5);
          float d = length(uv);
          if (d > 0.5) discard;
          float core = exp(-d * d * 36.0);
          float flare = exp(-abs(uv.x) * 16.0) * exp(-abs(uv.y) * 5.0)
                      + exp(-abs(uv.y) * 16.0) * exp(-abs(uv.x) * 5.0);
          float glow = core + flare * 0.42 + smoothstep(0.5, 0.0, d) * 0.25;
          gl_FragColor = vec4(mix(uColor, vec3(1.0), core) * 1.85, glow * uOpacity);
        }
      `
    });
    const head = new THREE.Points(headGeo, headMat);
    head.frustumCulled = false;
    head.visible = false;
    group.add(head);

    stars.push({
      active: false,
      age: 0,
      duration: 1.6,
      start: new THREE.Vector3(),
      velocity: new THREE.Vector3(),
      trailLength: 22,
      line,
      lineGeo,
      lineMat,
      head,
      headGeo,
      headMat
    });
  }

  let autoCooldown = 8.5;
  const pendingShower = [];

  function launch(isHeroShot = false) {
    const slot = stars.find((s) => !s.active) || stars[0];
    slot.active = true;
    slot.age = 0;
    slot.duration = isHeroShot ? 1.7 : 1.25 + Math.random() * 0.55;
    slot.trailLength = isHeroShot ? 26 : 16 + Math.random() * 9;

    const fromLeft = Math.random() > 0.42;
    const xStart = fromLeft ? -56 - Math.random() * 24 : 56 + Math.random() * 24;
    const yStart = isHeroShot ? 36 + Math.random() * 12 : 30 + Math.random() * 22;
    const zStart = -68 - Math.random() * 34;

    slot.start.set(xStart, yStart, zStart);

    const speed = isHeroShot ? 68 : 54 + Math.random() * 22;
    const dirX = fromLeft ? 1 : -1;
    slot.velocity
      .set(dirX * (0.86 + Math.random() * 0.2), -0.32 - Math.random() * 0.18, (Math.random() - 0.5) * 0.2)
      .normalize()
      .multiplyScalar(speed);

    slot.lineMat.uniforms.uTailColor.value.set(isHeroShot ? '#ffd88a' : '#8cdfff');
    slot.line.visible = true;
    slot.head.visible = true;
  }

  const headPos = new THREE.Vector3();
  const dirNorm = new THREE.Vector3();

  return {
    group,
    trigger(isHeroShot = true) {
      launch(isHeroShot);
    },
    triggerShower(count = 5) {
      for (let i = 0; i < count; i++) {
        pendingShower.push(i * 0.34);
      }
    },
    update(delta, reducedMotion) {
      // Process queued meteor shower timers
      for (let i = pendingShower.length - 1; i >= 0; i--) {
        pendingShower[i] -= delta;
        if (pendingShower[i] <= 0) {
          launch(true);
          pendingShower.splice(i, 1);
        }
      }

      if (!reducedMotion) {
        autoCooldown -= delta;
        if (autoCooldown <= 0) {
          launch(false);
          autoCooldown = 9.0 + Math.random() * 8.0;
        }
      }

      for (const s of stars) {
        if (!s.active) continue;
        s.age += delta;
        const t = s.age / s.duration;
        if (t >= 1.0) {
          s.active = false;
          s.line.visible = false;
          s.head.visible = false;
          continue;
        }

        const env =
          Math.sin(Math.min(t / 0.14, 1.0) * Math.PI * 0.5) *
          (1.0 - Math.pow(Math.max(0, (t - 0.55) / 0.45), 1.6));
        s.lineMat.uniforms.uOpacity.value = env * 0.96;
        s.headMat.uniforms.uOpacity.value = env;

        headPos.copy(s.start).addScaledVector(s.velocity, s.age);
        headPos.y -= 3.6 * s.age * s.age;

        const hAttr = s.headGeo.attributes.position;
        hAttr.setXYZ(0, headPos.x, headPos.y, headPos.z);
        hAttr.needsUpdate = true;

        dirNorm.copy(s.velocity).normalize();
        const trailLen = s.trailLength * Math.min(t * 4.2, 1.0);
        const posAttr = s.lineGeo.attributes.position;
        for (let idx = 0; idx < TRAIL_SEGMENTS; idx++) {
          const frac = idx / (TRAIL_SEGMENTS - 1);
          const dist = frac * trailLen;
          posAttr.setXYZ(
            idx,
            headPos.x - dirNorm.x * dist,
            headPos.y - dirNorm.y * dist + frac * frac * 0.75,
            headPos.z - dirNorm.z * dist
          );
        }
        posAttr.needsUpdate = true;
      }
    },
    dispose() {
      for (const s of stars) {
        s.lineGeo.dispose();
        s.lineMat.dispose();
        s.headGeo.dispose();
        s.headMat.dispose();
      }
    }
  };
}
