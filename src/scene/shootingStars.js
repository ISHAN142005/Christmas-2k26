import * as THREE from 'three';

/**
 * Serendipitous and Interactive Shooting Stars across the night sky.
 * Reusable pool of tapered luminous trails + bright glowing meteor head.
 */
export function createShootingStars() {
  const group = new THREE.Group();
  group.name = 'ShootingStars';

  const POOL_SIZE = 4;
  const TRAIL_SEGMENTS = 26;
  const stars = [];

  for (let i = 0; i < POOL_SIZE; i++) {
    const positions = new Float32Array(TRAIL_SEGMENTS * 3);
    const progress = new Float32Array(TRAIL_SEGMENTS);
    for (let s = 0; s < TRAIL_SEGMENTS; s++) {
      progress[s] = 1.0 - s / (TRAIL_SEGMENTS - 1); // 1 at head, 0 at tail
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
        uHeadColor: { value: new THREE.Color('#FFF8EA') },
        uTailColor: { value: new THREE.Color('#8BDFFF') }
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
          float alpha = pow(vProgress, 2.2) * uOpacity;
          vec3 col = mix(uTailColor, uHeadColor, smoothstep(0.35, 1.0, vProgress));
          gl_FragColor = vec4(col * 1.6, alpha);
        }
      `
    });

    const line = new THREE.Line(lineGeo, lineMat);
    line.frustumCulled = false;
    line.visible = false;
    group.add(line);

    // Bright glowing star head sprite
    const headGeo = new THREE.BufferGeometry();
    headGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0]), 3));
    const headMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uOpacity: { value: 0 },
        uColor: { value: new THREE.Color('#FFD88A') }
      },
      vertexShader: /* glsl */ `
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = 18.0 * (45.0 / max(-mv.z, 1.0));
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
          float flare = exp(-abs(uv.x) * 14.0) * exp(-abs(uv.y) * 5.0)
                      + exp(-abs(uv.y) * 14.0) * exp(-abs(uv.x) * 5.0);
          float glow = core + flare * 0.35 + smoothstep(0.5, 0.0, d) * 0.25;
          gl_FragColor = vec4(mix(uColor, vec3(1.0), core) * 1.8, glow * uOpacity);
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
      duration: 1.5,
      start: new THREE.Vector3(),
      velocity: new THREE.Vector3(),
      trailLength: 14,
      line,
      lineGeo,
      lineMat,
      head,
      headGeo,
      headMat
    });
  }

  let autoCooldown = 6.5;

  function launch(isHeroShot = false) {
    const slot = stars.find((s) => !s.active) || stars[0];
    slot.active = true;
    slot.age = 0;
    slot.duration = isHeroShot ? 1.55 : 1.15 + Math.random() * 0.55;
    slot.trailLength = isHeroShot ? 19 : 12 + Math.random() * 6;

    // Pick graceful diagonal high-sky arc visible behind/above the Christmas tree
    const fromLeft = Math.random() > 0.4;
    const xStart = fromLeft
      ? -38 - Math.random() * 18
      : 38 + Math.random() * 18;
    const yStart = isHeroShot ? 26 + Math.random() * 8 : 22 + Math.random() * 18;
    const zStart = -44 - Math.random() * 26;

    slot.start.set(xStart, yStart, zStart);

    const speed = isHeroShot ? 52 : 42 + Math.random() * 18;
    const dirX = fromLeft ? 1 : -1;
    slot.velocity
      .set(dirX * (0.88 + Math.random() * 0.2), -0.34 - Math.random() * 0.18, (Math.random() - 0.5) * 0.2)
      .normalize()
      .multiplyScalar(speed);

    // Slight color variety between champagne gold and icy starlight
    slot.lineMat.uniforms.uTailColor.value.set(isHeroShot ? '#FFD88A' : '#8BDFFF');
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
    update(delta, reducedMotion) {
      if (!reducedMotion) {
        autoCooldown -= delta;
        if (autoCooldown <= 0) {
          launch(false);
          autoCooldown = 7.5 + Math.random() * 7.5;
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

        // Smooth fade in & fade out envelope
        const env = Math.sin(Math.min(t / 0.14, 1.0) * Math.PI * 0.5) * (1.0 - Math.pow(Math.max(0, (t - 0.55) / 0.45), 1.6));
        s.lineMat.uniforms.uOpacity.value = env * 0.95;
        s.headMat.uniforms.uOpacity.value = env;

        // Current meteor head with slight gravitational arc
        headPos.copy(s.start).addScaledVector(s.velocity, s.age);
        headPos.y -= 3.2 * s.age * s.age;

        const hAttr = s.headGeo.attributes.position;
        hAttr.setXYZ(0, headPos.x, headPos.y, headPos.z);
        hAttr.needsUpdate = true;

        // Trail segments stretch smoothly behind the head
        dirNorm.copy(s.velocity).normalize();
        const trailLen = s.trailLength * Math.min(t * 4.5, 1.0);
        const posAttr = s.lineGeo.attributes.position;
        for (let idx = 0; idx < TRAIL_SEGMENTS; idx++) {
          const frac = idx / (TRAIL_SEGMENTS - 1);
          const dist = frac * trailLen;
          posAttr.setXYZ(
            idx,
            headPos.x - dirNorm.x * dist,
            headPos.y - dirNorm.y * dist + frac * frac * 0.6,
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
