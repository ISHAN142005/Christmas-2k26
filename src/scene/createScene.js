import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import gsap from 'gsap';

import { createStarfieldAndSky } from './stars.js';
import { createAurora } from './aurora.js';
import { createSnowfall } from './snowfall.js';
import { createShootingStars } from './shootingStars.js';
import { createChristmasTree } from './christmasTree.js';
import { createMagicalParticles } from './particles.js';
import { createInteractions } from './interactions.js';
import { PerformanceMonitor, createVisibilityController } from '../utils/performance.js';

/**
 * Softly Illuminated Reflective Snowy Ground with sparkling micro-crystals,
 * subtle rolling snow hills, and emerald/champagne reflection beneath the tree.
 */
function createSnowyGround() {
  const group = new THREE.Group();
  group.name = 'SnowyGround';

  const geo = new THREE.CircleGeometry(115, 96);
  geo.rotateX(-Math.PI / 2);

  // Subtle organic rolling winter terrain away from the central tree pedestal
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const dist = Math.hypot(x, z);
    const flatMask = THREE.MathUtils.smoothstep(dist, 6.0, 26.0);
    const hills =
      (Math.sin(x * 0.08) * Math.cos(z * 0.07) * 1.4 +
        Math.sin(x * 0.16 + z * 0.14) * 0.55) *
      flatMask;
    pos.setY(i, hills);
  }
  geo.computeVertexNormals();

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: true,
    uniforms: {
      uTime: { value: 0 },
      uTreeGlow: { value: 0 },
      uPulse: { value: 0 },
      uBaseColor: { value: new THREE.Color('#071225') },
      uFrostColor: { value: new THREE.Color('#13294B') },
      uGoldGlow: { value: new THREE.Color('#FFD88A') },
      uEmeraldGlow: { value: new THREE.Color('#00D89A') },
      uIceGlow: { value: new THREE.Color('#8BDFFF') }
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying float vDist;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vDist = length(worldPos.xz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uTreeGlow;
      uniform float uPulse;
      uniform vec3 uBaseColor;
      uniform vec3 uFrostColor;
      uniform vec3 uGoldGlow;
      uniform vec3 uEmeraldGlow;
      uniform vec3 uIceGlow;

      varying vec3 vWorldPos;
      varying float vDist;

      float hash21(vec2 p) {
        p = fract(p * vec2(234.34, 435.345));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }

      void main() {
        // Radial fade seamlessly into the midnight horizon fog
        float edgeFade = 1.0 - smoothstep(42.0, 108.0, vDist);
        if (edgeFade <= 0.002) discard;

        // Soft undulating frost shading
        float hillShade = clamp(vWorldPos.y * 0.25 + 0.5, 0.0, 1.0);
        vec3 col = mix(uBaseColor, uFrostColor, hillShade * 0.55);

        // Reflective pool of champagne-gold & emerald light cast onto snow beneath the tree
        float centerFalloff = exp(-vDist * vDist * 0.016);
        float midFalloff = exp(-vDist * vDist * 0.0034);
        float shimmer = 0.92 + 0.08 * sin(uTime * 1.5 - vDist * 0.45);

        vec3 reflection = uGoldGlow * centerFalloff * (0.2 + uPulse * 0.24)
                        + uEmeraldGlow * midFalloff * (0.1 + uPulse * 0.09)
                        + uIceGlow * midFalloff * 0.04;
        col += reflection * uTreeGlow * shimmer;

        // Crisp pinpoint crystalline snow sparkles (sub-cell circular mask)
        vec2 scaledXZ = vWorldPos.xz * 6.5;
        vec2 sparkleCell = floor(scaledXZ);
        vec2 cellLocal = fract(scaledXZ) - 0.5;
        float cellDot = smoothstep(0.18, 0.02, length(cellLocal));
        float rand = hash21(sparkleCell);
        float glint = step(0.978, rand) * cellDot * pow(0.5 + 0.5 * sin(uTime * 2.4 + rand * 90.0), 4.0);
        float glintMask = 1.0 - smoothstep(4.0, 46.0, vDist);
        col += vec3(0.95, 0.98, 1.0) * glint * glintMask * 0.72 * uTreeGlow;

        gl_FragColor = vec4(col, edgeFade * 0.96);
      }
    `
  });

  const groundMesh = new THREE.Mesh(geo, mat);
  groundMesh.position.y = -0.02;
  group.add(groundMesh);

  // Distant atmospheric light sources along the far winter horizon
  const beaconCount = 18;
  const bPos = new Float32Array(beaconCount * 3);
  const bCol = new Float32Array(beaconCount * 3);
  const bSize = new Float32Array(beaconCount);
  const cGold = new THREE.Color('#FFD88A');
  const cIce = new THREE.Color('#8BDFFF');
  const cEmerald = new THREE.Color('#00D89A');

  for (let i = 0; i < beaconCount; i++) {
    const angle = (i / beaconCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.2;
    const dist = 46 + Math.random() * 28;
    bPos[i * 3] = Math.cos(angle) * dist;
    bPos[i * 3 + 1] = 1.6 + Math.random() * 4.5;
    bPos[i * 3 + 2] = Math.sin(angle) * dist;

    const c = i % 3 === 0 ? cGold : i % 3 === 1 ? cIce : cEmerald;
    bCol[i * 3] = c.r;
    bCol[i * 3 + 1] = c.g;
    bCol[i * 3 + 2] = c.b;
    bSize[i] = 14.0 + Math.random() * 14.0;
  }

  const beaconGeo = new THREE.BufferGeometry();
  beaconGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
  beaconGeo.setAttribute('aColor', new THREE.BufferAttribute(bCol, 3));
  beaconGeo.setAttribute('aSize', new THREE.BufferAttribute(bSize, 1));

  const beaconMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uReveal: { value: 0 }
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      varying vec3 vColor;
      void main() {
        vColor = aColor;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = aSize * (60.0 / max(-mv.z, 1.0));
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uReveal;
      varying vec3 vColor;
      void main() {
        vec2 uv = gl_PointCoord - vec2(0.5);
        float d = length(uv);
        if (d > 0.5) discard;
        float glow = exp(-d * d * 10.0) * 0.45;
        gl_FragColor = vec4(vColor, glow * uReveal * (0.85 + 0.15 * sin(uTime * 1.1)));
      }
    `
  });

  const beacons = new THREE.Points(beaconGeo, beaconMat);
  group.add(beacons);

  return {
    group,
    setTreeGlow(val) {
      mat.uniforms.uTreeGlow.value = val;
      beaconMat.uniforms.uReveal.value = val;
    },
    update(elapsed, pulse, reducedMotion) {
      const t = reducedMotion ? elapsed * 0.25 : elapsed;
      mat.uniforms.uTime.value = t;
      mat.uniforms.uPulse.value = pulse;
      beaconMat.uniforms.uTime.value = t;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      beaconGeo.dispose();
      beaconMat.dispose();
    }
  };
}

/**
 * Main Three.js Universe Orchestrator
 */
export function createChristmasUniverse({
  container,
  quality,
  onTreeClick,
  onTreeHoverChange,
  onIntroMilestone,
  onContextLost
}) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#050817');
  scene.fog = new THREE.FogExp2('#050817', 0.0112);

  const camera = new THREE.PerspectiveCamera(
    44,
    window.innerWidth / Math.max(window.innerHeight, 1),
    0.1,
    300
  );

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
    alpha: false
  });
  renderer.setSize(window.innerWidth, window.innerHeight);
  let currentPixelRatio = quality.pixelRatio;
  renderer.setPixelRatio(currentPixelRatio);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  renderer.domElement.className = 'webgl-canvas';
  renderer.domElement.setAttribute('aria-label', 'Interactive 3D Christmas 2K26 Particle Tree Universe');
  container.appendChild(renderer.domElement);

  // Subtle ambient & rim lighting for ornaments and 3D golden star facets
  const hemiLight = new THREE.HemisphereLight('#8BDFFF', '#09142B', 0.85);
  scene.add(hemiLight);

  const rimLight = new THREE.DirectionalLight('#FFD88A', 0.9);
  rimLight.position.set(10, 18, 12);
  scene.add(rimLight);

  const coolRimLight = new THREE.DirectionalLight('#8BDFFF', 0.55);
  coolRimLight.position.set(-14, 12, -10);
  scene.add(coolRimLight);

  // Postprocessing: Tuned UnrealBloomPass for radiant champagne & emerald luminescence
  let composer = null;
  let bloomPass = null;
  let usePostprocessing = quality.bloomEnabled;

  if (usePostprocessing) {
    composer = new EffectComposer(renderer);
    const renderPass = new RenderPass(scene, camera);
    composer.addPass(renderPass);

    bloomPass = new UnrealBloomPass(
      new THREE.Vector2(
        Math.floor(window.innerWidth * quality.bloomResolutionScale),
        Math.floor(window.innerHeight * quality.bloomResolutionScale)
      ),
      quality.bloomStrength,
      quality.bloomRadius,
      quality.bloomThreshold
    );
    composer.addPass(bloomPass);

    const outputPass = new OutputPass();
    composer.addPass(outputPass);
  }

  // Build all 3D universe subsystems
  const skyAndStars = createStarfieldAndSky(quality);
  const aurora = createAurora(quality);
  const snowyGround = createSnowyGround();
  const snowfall = createSnowfall(quality);
  const shootingStars = createShootingStars();
  const tree = createChristmasTree(quality);
  const particles = createMagicalParticles(quality);

  scene.add(
    skyAndStars.group,
    aurora.group,
    snowyGround.group,
    snowfall.group,
    shootingStars.group,
    tree.group,
    particles.group
  );

  const interactions = createInteractions({
    camera,
    renderer,
    tree,
    particles,
    onTreeClick,
    onTreeHoverChange
  });
  interactions.setIntroCamera();

  // Animation & state variables
  let reducedMotion = quality.reducedMotion;
  let paused = false;
  let contextLost = false;
  let disposed = false;
  let rafId = null;
  let introTimeline = null;
  let particleMagicTimeline = null;
  let particleMagicActive = false;

  const clock = new THREE.Clock();
  let elapsed = 0;

  // Dynamic adaptive performance stabilizer
  const perfMonitor = new PerformanceMonitor({
    onDowngrade: (level) => {
      if (level === 1 && currentPixelRatio > 1.0) {
        currentPixelRatio = Math.max(1.0, currentPixelRatio * 0.78);
        renderer.setPixelRatio(currentPixelRatio);
        if (composer) composer.setPixelRatio(currentPixelRatio);
        skyAndStars.setPixelRatio(currentPixelRatio);
        snowfall.setPixelRatio(currentPixelRatio);
        tree.setPixelRatio(currentPixelRatio);
        particles.setPixelRatio(currentPixelRatio);
      } else if (level >= 2 && usePostprocessing) {
        usePostprocessing = false;
      }
    }
  });

  // =========================================================================
  // CINEMATIC OPENING SEQUENCE
  // =========================================================================
  function playOpeningSequence() {
    if (introTimeline) introTimeline.kill();

    const state = {
      snowReveal: 0,
      skyReveal: 0.25,
      auroraReveal: 0.2,
      assembly: 0,
      starReveal: 0,
      groundGlow: 0.12,
      motesReveal: 0.15,
      exposure: 0.92
    };

    const applyState = () => {
      snowfall.setReveal(state.snowReveal);
      skyAndStars.setReveal(state.skyReveal);
      aurora.setReveal(state.auroraReveal);
      tree.setAssembly(state.assembly);
      tree.setStarReveal(state.starReveal);
      snowyGround.setTreeGlow(state.groundGlow);
      particles.setReveal(state.motesReveal);
      renderer.toneMappingExposure = state.exposure;
    };

    applyState();

    // Respect reduced motion: fast, serene reveal without rapid camera/orbit motion
    if (reducedMotion) {
      gsap.to(state, {
        snowReveal: 1,
        skyReveal: 1,
        auroraReveal: 1,
        assembly: 1,
        starReveal: 1,
        groundGlow: 1,
        motesReveal: 1,
        exposure: 1.02,
        duration: 1.4,
        ease: 'power2.out',
        onUpdate: applyState,
        onComplete: () => {
          if (onIntroMilestone) onIntroMilestone('ready');
        }
      });
      return;
    }

    introTimeline = gsap.timeline({ onUpdate: applyState });

    // Phase 1: Snowfall descends into the deep midnight sky
    introTimeline.to(state, {
      snowReveal: 1,
      skyReveal: 0.65,
      auroraReveal: 0.55,
      duration: 1.4,
      ease: 'power2.out'
    });

    // Phase 2: Thousands of particles orbit and assemble the tree from base -> crown
    introTimeline.to(
      state,
      {
        assembly: 1.0,
        groundGlow: 0.85,
        motesReveal: 0.85,
        duration: 3.1,
        ease: 'power2.inOut',
        onStart: () => {
          if (onIntroMilestone) onIntroMilestone('assembling');
        }
      },
      0.75
    );

    // Phase 3: Golden star ignites at the crown + cinematic lighting reveal
    introTimeline.to(
      state,
      {
        starReveal: 1.0,
        skyReveal: 1.0,
        auroraReveal: 1.0,
        groundGlow: 1.0,
        motesReveal: 1.0,
        exposure: 1.16,
        duration: 1.15,
        ease: 'power3.out',
        onStart: () => {
          tree.triggerPulse(13.4);
          shootingStars.trigger(true);
          if (onIntroMilestone) onIntroMilestone('star');
        }
      },
      3.55
    );

    // Subtle settle of cinematic lighting bloom back to balanced luxury exposure
    introTimeline.to(
      state,
      {
        exposure: 1.02,
        duration: 1.2,
        ease: 'power2.inOut',
        onComplete: () => {
          if (onIntroMilestone) onIntroMilestone('ready');
        }
      },
      4.65
    );
  }

  function completeIntroImmediately() {
    if (introTimeline) {
      introTimeline.kill();
      introTimeline = null;
    }
    snowfall.setReveal(1);
    skyAndStars.setReveal(1);
    aurora.setReveal(1);
    tree.setAssembly(1);
    tree.setStarReveal(1);
    snowyGround.setTreeGlow(1);
    particles.setReveal(1);
    renderer.toneMappingExposure = 1.02;
  }

  function enterUniverse(instant = false) {
    completeIntroImmediately();
    if (instant || reducedMotion) {
      interactions.setIntroActive(false);
      interactions.applyResponsiveFraming(true);
    } else {
      interactions.animateToHero(1.85);
    }
  }

  // =========================================================================
  // PARTICLE MAGIC MODE — Cosmic Cloud Expansion & Reassembly
  // =========================================================================
  function triggerParticleMagic(onPhaseChange) {
    if (particleMagicTimeline) {
      particleMagicTimeline.kill();
      particleMagicTimeline = null;
    }

    const obj = { disperse: tree.state.disperse };
    particleMagicActive = true;
    if (onPhaseChange) onPhaseChange('expanding');

    particleMagicTimeline = gsap.timeline({
      onUpdate: () => {
        tree.setDisperse(obj.disperse);
      },
      onComplete: () => {
        particleMagicActive = false;
        particleMagicTimeline = null;
        tree.triggerPulse(6.5);
        if (onPhaseChange) onPhaseChange('assembled');
      }
    });

    // Smoothly expand into a breathtaking swirling cosmic nebula cloud
    particleMagicTimeline.to(obj, {
      disperse: 1.0,
      duration: reducedMotion ? 1.0 : 2.35,
      ease: 'power2.inOut'
    });

    // Hold briefly so visitor can soak in the floating star-cloud
    particleMagicTimeline.to(obj, {
      disperse: 1.0,
      duration: reducedMotion ? 1.2 : 2.2,
      onStart: () => {
        if (onPhaseChange) onPhaseChange('floating');
      }
    });

    // Magnetically reassemble back into the radiant Christmas tree
    particleMagicTimeline.to(obj, {
      disperse: 0.0,
      duration: reducedMotion ? 1.0 : 2.55,
      ease: 'power3.inOut',
      onStart: () => {
        if (onPhaseChange) onPhaseChange('reassembling');
      }
    });
  }

  // =========================================================================
  // RESIZE, VISIBILITY & WEBGL CONTEXT LOSS
  // =========================================================================
  function handleResize() {
    if (disposed) return;
    const width = window.innerWidth;
    const height = Math.max(window.innerHeight, 1);

    renderer.setSize(width, height);
    if (composer) {
      composer.setSize(width, height);
    }
    if (bloomPass) {
      bloomPass.resolution.set(
        Math.floor(width * quality.bloomResolutionScale),
        Math.floor(height * quality.bloomResolutionScale)
      );
    }
    interactions.applyResponsiveFraming(true);
  }

  window.addEventListener('resize', handleResize);

  const handleContextLost = (event) => {
    event.preventDefault();
    contextLost = true;
    if (onContextLost) onContextLost(true);
  };

  const handleContextRestored = () => {
    contextLost = false;
    handleResize();
    if (onContextLost) onContextLost(false);
  };

  renderer.domElement.addEventListener('webglcontextlost', handleContextLost, false);
  renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored, false);

  const stopVisibility = createVisibilityController((visible) => {
    paused = !visible;
    if (visible) {
      clock.getDelta(); // flush huge tab-away delta
    }
  });

  // =========================================================================
  // MAIN RENDER LOOP
  // =========================================================================
  function animate() {
    if (disposed) return;
    rafId = window.requestAnimationFrame(animate);

    if (paused || contextLost) return;

    const delta = Math.min(clock.getDelta(), 0.05);
    elapsed += delta;
    perfMonitor.record(delta);

    skyAndStars.update(elapsed, delta, reducedMotion);
    aurora.update(elapsed, reducedMotion);
    snowfall.update(elapsed, reducedMotion);
    shootingStars.update(delta, reducedMotion);
    tree.update(elapsed, delta, reducedMotion);
    particles.update(elapsed, delta, reducedMotion);
    snowyGround.update(elapsed, tree.state.pulse, reducedMotion);
    interactions.update(delta, reducedMotion);

    if (usePostprocessing && composer) {
      composer.render();
    } else {
      renderer.render(scene, camera);
    }
  }

  animate();

  return {
    scene,
    camera,
    renderer,
    tree,
    particles,
    shootingStars,
    interactions,
    playOpeningSequence,
    enterUniverse,
    completeIntroImmediately,
    triggerParticleMagic,
    isParticleMagicActive: () => particleMagicActive,
    triggerShootingStar: () => shootingStars.trigger(true),
    triggerTreeCelebration: (point) => {
      const target = point || new THREE.Vector3(0, 6.8, 1.5);
      tree.triggerPulse(target.y);
      particles.triggerBurst(target);
    },
    setExploreMode: (enabled) => interactions.setExploreMode(enabled),
    isExploreMode: () => interactions.isExploreMode(),
    setReducedMotion: (val) => {
      reducedMotion = Boolean(val);
    },
    dispose() {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      if (introTimeline) introTimeline.kill();
      if (particleMagicTimeline) particleMagicTimeline.kill();

      stopVisibility();
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      interactions.dispose();
      skyAndStars.dispose();
      aurora.dispose();
      snowyGround.dispose();
      snowfall.dispose();
      shootingStars.dispose();
      tree.dispose();
      particles.dispose();

      if (composer) composer.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
    }
  };
}
