import * as THREE from 'three';
import gsap from 'gsap';

/**
 * PRIORITY 5B: CHRISTMAS MESSAGE IN THE SKY — GPU Particle Sky Writing
 *
 * Samples crisp serif typography on an offscreen canvas into thousands of glowing
 * golden starlight particles hovering high in the midnight alpine sky, assembling
 * smoothly from swirling stardust and dissolving gracefully back into the night.
 */
export function createSkyWritingSystem(quality) {
  const group = new THREE.Group();
  group.name = 'SkyWritingParticles';

  const MAX_POINTS = quality.name === 'low' ? 2200 : quality.name === 'medium' ? 3200 : 4600;
  const targetPos = new Float32Array(MAX_POINTS * 3);
  const scatterPos = new Float32Array(MAX_POINTS * 3);
  const phases = new Float32Array(MAX_POINTS);
  const sizes = new Float32Array(MAX_POINTS);
  const activeMask = new Float32Array(MAX_POINTS);

  for (let i = 0; i < MAX_POINTS; i++) {
    phases[i] = Math.random() * Math.PI * 2;
    sizes[i] = 1.9 + Math.random() * 2.2;
    activeMask[i] = 0;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(targetPos, 3));
  geo.setAttribute('aScatter', new THREE.BufferAttribute(scatterPos, 3));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aActive', new THREE.BufferAttribute(activeMask, 1));

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uAssemble: { value: 0 }, // 0 = scattered stardust, 1 = crisp golden sky letters
      uOpacity: { value: 0 },
      uPixelRatio: { value: quality.pixelRatio }
    },
    vertexShader: /* glsl */ `
      attribute vec3 aScatter;
      attribute float aPhase;
      attribute float aSize;
      attribute float aActive;

      uniform float uTime;
      uniform float uAssemble;
      uniform float uOpacity;
      uniform float uPixelRatio;

      varying float vAlpha;
      varying float vShimmer;

      void main() {
        if (aActive < 0.5 || uOpacity <= 0.002) {
          gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
          gl_PointSize = 0.0;
          vAlpha = 0.0;
          vShimmer = 0.0;
          return;
        }

        // Smooth staggered assembly across the sky banner
        float stagger = fract(aPhase * 3.1) * 0.25;
        float t = clamp((uAssemble - stagger * 0.6) / (1.0 - stagger * 0.6), 0.0, 1.0);
        float eased = t * t * (3.0 - 2.0 * t);

        vec3 drift = aScatter;
        drift.x += sin(uTime * 0.7 + aPhase * 5.0) * 1.4;
        drift.y += cos(uTime * 0.6 + aPhase * 4.0) * 1.1;

        vec3 pos = mix(drift, position, eased);
        pos.y += sin(uTime * 1.5 + position.x * 0.14) * 0.14 * eased;

        float twinkle = 0.68 + 0.32 * sin(uTime * (2.6 + fract(aPhase) * 2.8) + aPhase * 8.0);
        vShimmer = twinkle;
        vAlpha = uOpacity * (0.45 + 0.55 * eased) * twinkle;

        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = aSize * (0.85 + 0.3 * twinkle) * uPixelRatio * (38.0 / max(-mv.z, 2.0));
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vAlpha;
      varying float vShimmer;
      void main() {
        if (vAlpha <= 0.01) discard;
        vec2 uv = gl_PointCoord - vec2(0.5);
        float d = length(uv);
        if (d > 0.5) discard;
        float core = exp(-d * d * 36.0);
        float halo = pow(smoothstep(0.5, 0.02, d), 2.1) * 0.52;
        vec3 col = mix(vec3(1.0, 0.80, 0.40), vec3(1.0, 0.98, 0.90), core * 0.85 + vShimmer * 0.15);
        gl_FragColor = vec4(col * 1.45, (core + halo) * vAlpha);
      }
    `
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  group.add(points);

  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');

  let timeline = null;

  function sampleTextParticles(rawText) {
    const text = String(rawText || 'MERRY CHRISTMAS')
      .trim()
      .toUpperCase()
      .slice(0, 24);
    if (!text) return 0;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Adaptive font size so short and long messages both fill the celestial arch cleanly
    const fontSize = text.length <= 12 ? 96 : text.length <= 18 ? 78 : 64;
    ctx.font = `600 ${fontSize}px "Cinzel", Georgia, serif`;
    ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 4);

    const img = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    const candidates = [];
    const step = 3;

    for (let y = 0; y < canvas.height; y += step) {
      for (let x = 0; x < canvas.width; x += step) {
        const alpha = img[(y * canvas.width + x) * 4 + 3];
        if (alpha > 110) {
          candidates.push([x, y]);
        }
      }
    }

    // Shuffle deterministically & pick up to MAX_POINTS
    for (let i = candidates.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = candidates[i];
      candidates[i] = candidates[j];
      candidates[j] = tmp;
    }

    const used = Math.min(candidates.length, MAX_POINTS);
    const worldSpanX = 42.0;
    const worldSpanY = 7.6;

    for (let i = 0; i < MAX_POINTS; i++) {
      if (i < used) {
        const [px, py] = candidates[i];
        const nx = px / canvas.width - 0.5; // -0.5..0.5
        const ny = 0.5 - py / canvas.height; // -0.5..0.5

        // Grand celestial arch hovering cleanly ABOVE the Hero Tree's Golden Crown Star!
        const x = nx * worldSpanX;
        const archY = 26.8 + ny * worldSpanY - nx * nx * 4.2;
        const z = -22.0 + Math.abs(nx) * 8.5;

        targetPos[i * 3] = x;
        targetPos[i * 3 + 1] = archY;
        targetPos[i * 3 + 2] = z;

        scatterPos[i * 3] = x + (Math.random() - 0.5) * 20.0;
        scatterPos[i * 3 + 1] = archY + (Math.random() - 0.5) * 14.0;
        scatterPos[i * 3 + 2] = z + (Math.random() - 0.5) * 16.0;
        activeMask[i] = 1.0;
      } else {
        activeMask[i] = 0.0;
      }
    }

    geo.attributes.position.needsUpdate = true;
    geo.attributes.aScatter.needsUpdate = true;
    geo.attributes.aActive.needsUpdate = true;
    return used;
  }

  function showMessage(text, { holdSeconds = 5.5, reducedMotion = false } = {}) {
    if (timeline) timeline.kill();
    const count = sampleTextParticles(text);
    if (count === 0) return;

    const proxy = { assemble: 0, opacity: 0 };
    const apply = () => {
      mat.uniforms.uAssemble.value = proxy.assemble;
      mat.uniforms.uOpacity.value = proxy.opacity;
    };
    apply();

    timeline = gsap.timeline({ onUpdate: apply });
    // Assemble from swirling cosmic starlight
    timeline.to(proxy, {
      assemble: 1.0,
      opacity: 1.0,
      duration: reducedMotion ? 0.9 : 2.1,
      ease: 'power3.out'
    });
    // Hold gleaming in the midnight sky
    timeline.to(proxy, {
      assemble: 1.0,
      opacity: 1.0,
      duration: holdSeconds
    });
    // Gently dissolve back into drifting stars
    timeline.to(proxy, {
      assemble: 0.0,
      opacity: 0.0,
      duration: reducedMotion ? 0.9 : 2.2,
      ease: 'power2.in'
    });
  }

  function clear() {
    if (timeline) timeline.kill();
    mat.uniforms.uOpacity.value = 0;
    mat.uniforms.uAssemble.value = 0;
  }

  return {
    group,
    showMessage,
    clear,
    setPixelRatio(pr) {
      mat.uniforms.uPixelRatio.value = pr;
    },
    update(elapsed, reducedMotion) {
      mat.uniforms.uTime.value = reducedMotion ? elapsed * 0.25 : elapsed;
    },
    dispose() {
      if (timeline) timeline.kill();
      geo.dispose();
      mat.dispose();
    }
  };
}
