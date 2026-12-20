import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import gsap from 'gsap';

import { createWinterEnvironmentMap } from './environmentMap.js';
import { createStarfieldAndSky } from './stars.js';
import { createAurora } from './aurora.js';
import { createWinterEnvironment } from './environment.js';
import { createSnowfall } from './snowfall.js';
import { createShootingStars } from './shootingStars.js';
import { createChristmasTree } from './christmasTree.js';
import { createMagicalParticles } from './particles.js';
import { createSantaArrivalSystem } from './santaSleigh.js';
import { createPresentDeliverySystem } from './presentDelivery.js';
import { createNorthPoleWorkshop } from './northPoleWorkshop.js';
import { createFireworksSystem } from './fireworks.js';
import { createSkyWritingSystem } from './skyWriting.js';
import { createEasterEggsSystem } from './easterEggs.js';
import { createInteractions } from './interactions.js';
import { PerformanceMonitor, createVisibilityController } from '../utils/performance.js';

/**
 * CHRISTMAS 2K26 — ULTIMATE PRO MAX: THE MAGICAL CHRISTMAS UNIVERSE
 * Master Three.js Cinematic World Orchestrator.
 */
export function createChristmasUniverse({
  container,
  quality,
  onTreeClick,
  onStarClick,
  onVillageClick,
  onSantaClick,
  onSantaAutoArrival,
  onPresentLanded,
  onPresentOpened,
  onGiantGiftReveal,
  onEnvelopeClick,
  onSnowGlobeClick,
  onSpecialOrnamentClick,
  onHiddenGiftClick,
  onWorkshopStationClick,
  onFireworkBurstSound,
  onHoverChange,
  onIntroMilestone,
  onContextLost
}) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#020510');
  const alpineFog = new THREE.FogExp2('#040a1a', 0.0082);
  scene.fog = alpineFog;

  const camera = new THREE.PerspectiveCamera(
    42,
    window.innerWidth / Math.max(window.innerHeight, 1),
    0.15,
    340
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
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  renderer.domElement.className = 'webgl-canvas';
  renderer.domElement.setAttribute(
    'aria-label',
    'Interactive 3D Christmas 2K26 Magical Christmas Universe'
  );
  container.appendChild(renderer.domElement);

  const envMap = createWinterEnvironmentMap(renderer);
  scene.environment = envMap.texture;
  scene.environmentIntensity = 1.05;

  // =========================================================================
  // CINEMATIC ALPINE LIGHTING RIG
  // =========================================================================
  const alpineLights = new THREE.Group();
  const hemiLight = new THREE.HemisphereLight('#69a8f0', '#061020', 0.58);
  const moonLight = new THREE.DirectionalLight('#8ebfff', 0.96);
  moonLight.position.set(-22, 24, -48);
  const warmKeyLight = new THREE.DirectionalLight('#ffcf7a', 0.96);
  warmKeyLight.position.set(16, 17, 22);
  const auroraRimLight = new THREE.DirectionalLight('#16dba0', 0.52);
  auroraRimLight.position.set(12, 22, -24);
  alpineLights.add(hemiLight, moonLight, warmKeyLight, auroraRimLight);
  scene.add(alpineLights);

  // =========================================================================
  // POST-PROCESSING: CONTROLLED LUXURY BLOOM
  // =========================================================================
  let composer = null;
  let bloomPass = null;
  let usePostprocessing = quality.bloomEnabled;

  if (usePostprocessing) {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));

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
    composer.addPass(new OutputPass());
  }

  // =========================================================================
  // BUILD ALL 3D WORLD SUBSYSTEMS
  // =========================================================================
  const alpineWorldGroup = new THREE.Group();
  alpineWorldGroup.name = 'AlpineUniverseRoot';
  scene.add(alpineWorldGroup);

  const skyAndStars = createStarfieldAndSky(quality);
  const aurora = createAurora(quality);
  const environment = createWinterEnvironment(quality);
  const snowfall = createSnowfall(quality);
  const shootingStars = createShootingStars();
  const tree = createChristmasTree(quality);
  const particles = createMagicalParticles(quality);
  const santa = createSantaArrivalSystem(quality);
  const presents = createPresentDeliverySystem(quality);
  const fireworks = createFireworksSystem(quality, { onBurstSound: onFireworkBurstSound });
  const skyWriting = createSkyWritingSystem(quality);
  const easterEggs = createEasterEggsSystem();

  alpineWorldGroup.add(
    skyAndStars.group,
    aurora.group,
    environment.group,
    snowfall.group,
    shootingStars.group,
    tree.group,
    particles.group,
    santa.group,
    presents.group,
    fireworks.group,
    skyWriting.group,
    easterEggs.group
  );

  // Separate cozy 3D interior world for Santa's North Pole Workshop
  const workshop = createNorthPoleWorkshop();
  scene.add(workshop.group);

  let starClickCount = 0;
  let introCompleted = false;

  const interactions = createInteractions({
    camera,
    renderer,
    tree,
    environment,
    particles,
    santa,
    presents,
    easterEggs,
    workshop,
    onTreeClick,
    onStarClick: (starWorldPos) => {
      starClickCount += 1;
      tree.triggerStarSupernova();
      aurora.triggerSurge(1.0);
      particles.triggerBurst(starWorldPos, 'supernova');
      const isHiddenMiracle = starClickCount % 3 === 0;
      if (isHiddenMiracle) {
        shootingStars.triggerShower(6);
        environment.triggerVillageGlow();
        particles.triggerBurst(
          new THREE.Vector3(
            environment.villageCenters[0].x,
            environment.villageCenters[0].y + 2.5,
            environment.villageCenters[0].z
          ),
          'lanterns'
        );
      } else {
        shootingStars.trigger(true);
      }
      if (onStarClick) onStarClick({ clickCount: starClickCount, isHiddenMiracle });
    },
    onVillageClick: (villagePos) => {
      environment.triggerVillageGlow();
      shootingStars.trigger(true);
      particles.triggerBurst(
        new THREE.Vector3(villagePos.x, villagePos.y + 2.5, villagePos.z),
        'lanterns'
      );
      if (onVillageClick) onVillageClick();
    },
    onSantaClick: (pos) => {
      particles.triggerBurst(pos, 'supernova');
      aurora.triggerSurge(0.75);
      if (onSantaClick) onSantaClick();
    },
    onDeliveryPresentClick: () => {
      const variant = presents.openDeliveryPresent({
        onOpened: (v, pos) => {
          particles.triggerBurst(pos.clone().add(new THREE.Vector3(0, 1.0, 0)), 'supernova');
          if (onPresentOpened) onPresentOpened(v);
        }
      });
      if (variant) {
        const pos = presents.getDeliveryPosition();
        particles.triggerBurst(pos.clone().add(new THREE.Vector3(0, 1.1, 0)), 'spark');
      }
    },
    onGiantGiftClick: () => {
      presents.openGiantGift({
        onReveal: () => {
          particles.triggerBurst(new THREE.Vector3(0, 7.6, 11.2), 'supernova');
          fireworks.triggerShow();
          if (onGiantGiftReveal) onGiantGiftReveal();
        }
      });
    },
    onEnvelopeClick,
    onSnowGlobeClick: (pos) => {
      particles.triggerBurst(pos.clone().add(new THREE.Vector3(0, 1.2, 0)), 'spark');
      aurora.triggerSurge(0.65);
      if (onSnowGlobeClick) onSnowGlobeClick();
    },
    onSpecialOrnamentClick: (pos) => {
      tree.triggerPulse(pos.y);
      particles.triggerBurst(pos, 'supernova');
      if (onSpecialOrnamentClick) onSpecialOrnamentClick();
    },
    onHiddenGiftClick: (pos) => {
      particles.triggerBurst(pos.clone().add(new THREE.Vector3(0, 0.8, 0)), 'lanterns');
      if (onHiddenGiftClick) onHiddenGiftClick();
    },
    onWorkshopStationClick: (station) => {
      workshop.triggerStationFeedback(station);
      if (onWorkshopStationClick) onWorkshopStationClick(station);
    },
    onHoverChange
  });

  let reducedMotion = quality.reducedMotion;
  let paused = false;
  let userPaused = false;
  let cinemaMode = true;
  let ambientBackdropMode = false;
  let contextLost = false;
  let disposed = false;
  let rafId = null;
  let introTimeline = null;
  let explosionTimeline = null;
  let particleMagicActive = false;

  // Hide floating click-only Easter egg clutter in pure Cinema Movie mode
  easterEggs.group.visible = false;

  const clock = new THREE.Clock();
  let elapsed = 0;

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
        environment.setPixelRatio(currentPixelRatio);
        santa.setPixelRatio(currentPixelRatio);
        fireworks.setPixelRatio(currentPixelRatio);
        skyWriting.setPixelRatio(currentPixelRatio);
      } else if (level >= 2 && usePostprocessing) {
        usePostprocessing = false;
      }
    }
  });

  // =========================================================================
  // 5-SCENE DIRECTED CINEMATIC OPENING SEQUENCE (PRESERVED!)
  // =========================================================================
  function playOpeningSequence() {
    if (introTimeline) introTimeline.kill();

    const heroTarget = interactions.getShotConfig('hero');

    const camProxy = {
      px: -6.5,
      py: 4.8,
      pz: 56.0,
      tx: 0.0,
      ty: 13.5,
      tz: -18.0,
      fov: 48
    };

    const envState = {
      starsReveal: 0.04,
      skyReveal: 0.04,
      worldReveal: 0.06,
      snowReveal: 0.0,
      treeReveal: 1.0,
      lightsReveal: 0.04,
      starReveal: 0.0,
      auroraReveal: 0.0,
      treeGlow: 0.05,
      motesReveal: 0.0,
      exposure: 0.45,
      keyLight: 0.2,
      moonLight: 0.25
    };

    const posVec = new THREE.Vector3();
    const lookVec = new THREE.Vector3();

    const applyState = () => {
      skyAndStars.setStarsReveal(envState.starsReveal);
      skyAndStars.setSkyReveal(envState.skyReveal);
      environment.setReveal(envState.worldReveal);
      environment.setTreeGlow(envState.treeGlow);
      environment.setStarReveal(envState.starReveal);
      snowfall.setReveal(envState.snowReveal);
      snowfall.setWarmGlow(envState.treeGlow);
      tree.setReveal(envState.treeReveal);
      tree.setLightsReveal(envState.lightsReveal);
      tree.setStarReveal(envState.starReveal);
      aurora.setReveal(envState.auroraReveal);
      particles.setReveal(envState.motesReveal);

      renderer.toneMappingExposure = envState.exposure;
      warmKeyLight.intensity = envState.keyLight;
      moonLight.intensity = envState.moonLight;

      posVec.set(camProxy.px, camProxy.py, camProxy.pz);
      lookVec.set(camProxy.tx, camProxy.ty, camProxy.tz);
      interactions.setCameraPose(posVec, lookVec, camProxy.fov);
    };

    interactions.setIntroActive(true);
    applyState();
    if (onIntroMilestone) onIntroMilestone('unknown');

    if (reducedMotion) {
      camProxy.px = heroTarget.position.x;
      camProxy.py = heroTarget.position.y;
      camProxy.pz = heroTarget.position.z;
      camProxy.tx = heroTarget.target.x;
      camProxy.ty = heroTarget.target.y;
      camProxy.tz = heroTarget.target.z;
      camProxy.fov = heroTarget.fov;

      gsap.to(envState, {
        starsReveal: 1.0,
        skyReveal: 1.0,
        worldReveal: 1.0,
        snowReveal: 1.0,
        lightsReveal: 1.0,
        starReveal: 1.0,
        auroraReveal: 1.0,
        treeGlow: 1.0,
        motesReveal: 1.0,
        exposure: 1.0,
        keyLight: 0.96,
        moonLight: 0.96,
        duration: 1.5,
        ease: 'power2.out',
        onUpdate: applyState,
        onComplete: () => {
          if (onIntroMilestone) onIntroMilestone('title');
        }
      });
      return;
    }

    introTimeline = gsap.timeline({ onUpdate: applyState });

    introTimeline.to(
      envState,
      {
        starsReveal: 0.92,
        skyReveal: 0.22,
        worldReveal: 0.22,
        snowReveal: 0.55,
        moonLight: 0.55,
        exposure: 0.68,
        duration: 1.6,
        ease: 'power2.out'
      },
      0
    );

    introTimeline.call(() => onIntroMilestone && onIntroMilestone('journey'), [], 1.5);
    introTimeline.to(
      camProxy,
      {
        px: 4.8,
        py: 5.5,
        pz: 37.5,
        tx: 0.0,
        ty: 7.0,
        tz: -2.0,
        fov: 46,
        duration: 2.8,
        ease: 'sine.inOut'
      },
      1.5
    );
    introTimeline.to(
      envState,
      {
        skyReveal: 0.72,
        worldReveal: 0.74,
        snowReveal: 1.0,
        moonLight: 1.1,
        exposure: 0.9,
        duration: 2.6,
        ease: 'power2.inOut'
      },
      1.6
    );

    introTimeline.call(() => onIntroMilestone && onIntroMilestone('reveal'), [], 4.2);
    introTimeline.to(
      camProxy,
      {
        px: 9.8,
        py: 6.2,
        pz: 23.8,
        tx: 0.0,
        ty: 8.6,
        tz: 0.0,
        fov: 44,
        duration: 2.3,
        ease: 'sine.inOut'
      },
      4.25
    );
    introTimeline.to(
      envState,
      {
        worldReveal: 0.94,
        treeGlow: 0.65,
        lightsReveal: 0.38,
        motesReveal: 0.55,
        keyLight: 0.85,
        exposure: 0.98,
        duration: 2.2,
        ease: 'power2.inOut'
      },
      4.3
    );

    introTimeline.call(
      () => {
        if (onIntroMilestone) onIntroMilestone('grand-reveal');
        tree.triggerPulse(1.0);
        aurora.triggerSurge(0.75);
        shootingStars.trigger(true);
      },
      [],
      6.5
    );
    introTimeline.to(
      camProxy,
      {
        px: heroTarget.position.x,
        py: heroTarget.position.y,
        pz: heroTarget.position.z,
        tx: heroTarget.target.x,
        ty: heroTarget.target.y,
        tz: heroTarget.target.z,
        fov: heroTarget.fov,
        duration: 2.75,
        ease: 'power2.inOut'
      },
      6.5
    );
    introTimeline.to(
      envState,
      {
        starsReveal: 1.0,
        skyReveal: 1.0,
        worldReveal: 1.0,
        lightsReveal: 1.0,
        starReveal: 1.0,
        auroraReveal: 1.0,
        treeGlow: 1.0,
        motesReveal: 1.0,
        keyLight: 1.02,
        moonLight: 0.98,
        exposure: 1.08,
        duration: 2.2,
        ease: 'power3.out'
      },
      6.55
    );

    introTimeline.to(
      envState,
      {
        exposure: 1.0,
        duration: 1.1,
        ease: 'power2.inOut',
        onStart: () => {
          if (onIntroMilestone) onIntroMilestone('title');
        }
      },
      8.75
    );
  }

  function completeIntroImmediately() {
    if (introTimeline) {
      introTimeline.kill();
      introTimeline = null;
    }
    introCompleted = true;
    skyAndStars.setStarsReveal(1.0);
    skyAndStars.setSkyReveal(1.0);
    environment.setReveal(1.0);
    environment.setTreeGlow(1.0);
    environment.setStarReveal(1.0);
    snowfall.setReveal(1.0);
    snowfall.setWarmGlow(1.0);
    tree.setReveal(1.0);
    tree.setLightsReveal(1.0);
    tree.setStarReveal(1.0);
    aurora.setReveal(1.0);
    particles.setReveal(1.0);
    warmKeyLight.intensity = 0.96;
    moonLight.intensity = 0.96;
    renderer.toneMappingExposure = 1.0;
  }

  function enterUniverse(instant = false) {
    completeIntroImmediately();
    if (instant || reducedMotion) {
      interactions.setIntroActive(false);
      interactions.applyResponsiveFraming(true);
    } else {
      interactions.transitionToShot('hero', 1.45);
    }
  }

  // =========================================================================
  // SCENE MODES: MAIN UNIVERSE / NORTH POLE WORKSHOP / REINDEER FLIGHT
  // =========================================================================
  function enterNorthPoleWorkshop() {
    completeIntroImmediately();
    santa.stopFlightExperience();
    presents.hideGiantGift();
    alpineWorldGroup.visible = false;
    alpineLights.visible = false;
    workshop.group.visible = true;
    scene.fog = null;
    scene.background = new THREE.Color('#140b08');
    interactions.setSceneMode('workshop');
  }

  function exitNorthPoleWorkshop() {
    workshop.group.visible = false;
    alpineWorldGroup.visible = true;
    alpineLights.visible = true;
    scene.fog = alpineFog;
    scene.background = new THREE.Color('#020510');
    interactions.setSceneMode('universe');
  }

  function enterReindeerFlight() {
    completeIntroImmediately();
    if (workshop.group.visible) exitNorthPoleWorkshop();
    presents.hideGiantGift();
    aurora.triggerSurge(0.95);
    santa.startFlightExperience();
    interactions.setSceneMode('flight');
  }

  function exitReindeerFlight() {
    santa.stopFlightExperience();
    interactions.setSceneMode('universe');
  }

  function triggerSantaArrival({ dropPresent = true } = {}) {
    completeIntroImmediately();
    if (workshop.group.visible) exitNorthPoleWorkshop();
    if (santa.isFlightActive()) santa.stopFlightExperience();
    if (interactions.getSceneMode() !== 'universe') {
      interactions.setSceneMode('universe');
    }

    aurora.triggerSurge(0.75);
    santa.startArrival({
      onDropPresent: (dropPos) => {
        if (!dropPresent) return;
        presents.dropPresentFrom(dropPos, {
          onLanded: (landPos, variant) => {
            particles.triggerBurst(landPos, 'spark');
            if (onPresentLanded) onPresentLanded(variant);
          }
        });
      }
    });
  }

  function showGiantGiftAttraction() {
    completeIntroImmediately();
    if (workshop.group.visible) exitNorthPoleWorkshop();
    if (santa.isFlightActive()) exitReindeerFlight();
    presents.showGiantGift();
    interactions.transitionToShot('giantGift', 1.35);
  }

  function hideGiantGiftAttraction() {
    presents.hideGiantGift();
    if (interactions.getSceneMode() === 'universe') {
      interactions.transitionToShot('hero', 1.25);
    }
  }

  function showSkyMessage(text) {
    completeIntroImmediately();
    if (workshop.group.visible) exitNorthPoleWorkshop();
    if (santa.isFlightActive()) exitReindeerFlight();
    interactions.transitionToShot('sky', 1.35);
    skyWriting.showMessage(text, { holdSeconds: 5.5, reducedMotion });
  }

  function triggerFireworksShow() {
    completeIntroImmediately();
    if (workshop.group.visible) exitNorthPoleWorkshop();
    if (santa.isFlightActive()) exitReindeerFlight();
    aurora.triggerSurge(0.8);
    fireworks.triggerShow();
  }

  // =========================================================================
  // "THE CHRISTMAS EXPLOSION" (PRESERVED!)
  // =========================================================================
  function triggerParticleMagic(onPhaseChange) {
    if (workshop.group.visible) exitNorthPoleWorkshop();
    if (santa.isFlightActive()) exitReindeerFlight();

    if (explosionTimeline) {
      explosionTimeline.kill();
      explosionTimeline = null;
    }

    const obj = {
      explosion: tree.state.explosion,
      exposure: renderer.toneMappingExposure
    };
    particleMagicActive = true;
    if (onPhaseChange) onPhaseChange('igniting');

    tree.triggerPulse(1.0);
    aurora.triggerSurge(0.85);

    explosionTimeline = gsap.timeline({
      onUpdate: () => {
        tree.setExplosion(obj.explosion);
        environment.setExplosion(obj.explosion);
        renderer.toneMappingExposure = obj.exposure;
      },
      onComplete: () => {
        particleMagicActive = false;
        explosionTimeline = null;
        tree.triggerPulse(1.5);
        particles.triggerBurst(new THREE.Vector3(0, 8.2, 0), 'supernova');
        if (onPhaseChange) onPhaseChange('assembled');
      }
    });

    explosionTimeline.to(obj, {
      explosion: 0.08,
      exposure: 1.14,
      duration: reducedMotion ? 0.4 : 0.65,
      ease: 'power2.in'
    });
    explosionTimeline.to(obj, {
      explosion: 1.0,
      exposure: 1.06,
      duration: reducedMotion ? 1.4 : 2.35,
      ease: 'power2.inOut',
      onStart: () => {
        if (onPhaseChange) onPhaseChange('expanding');
        shootingStars.trigger(true);
      }
    });
    explosionTimeline.to(obj, {
      explosion: 1.0,
      exposure: 1.04,
      duration: reducedMotion ? 1.9 : 2.6,
      onStart: () => {
        if (onPhaseChange) onPhaseChange('cosmic');
      }
    });
    explosionTimeline.to(obj, {
      explosion: 0.0,
      exposure: 1.0,
      duration: reducedMotion ? 1.5 : 2.65,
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
    if (composer) composer.setSize(width, height);
    if (bloomPass) {
      bloomPass.resolution.set(
        Math.floor(width * quality.bloomResolutionScale),
        Math.floor(height * quality.bloomResolutionScale)
      );
    }
    interactions.applyResponsiveFraming(true);
  }

  window.addEventListener('resize', handleResize);
  const resizeObserver =
    typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => handleResize()) : null;
  if (resizeObserver && container) resizeObserver.observe(container);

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
    if (visible) clock.getDelta();
  });

  // =========================================================================
  // CINEMA DIRECTOR STAGE CONTROLS (Used by all 8 Movie Scenes)
  // =========================================================================
  const directPos = new THREE.Vector3();
  const directTarget = new THREE.Vector3();

  function setCinemaMode(enabled) {
    cinemaMode = Boolean(enabled);
    easterEggs.group.visible = !cinemaMode;
    interactions.setIntroActive(cinemaMode);
  }

  function setUserPaused(isPaused) {
    userPaused = Boolean(isPaused);
    if (!userPaused) {
      clock.getDelta();
    }
  }

  function setCameraDirect(pos, target, fov = 42) {
    const isPortrait = window.innerHeight > window.innerWidth;
    const adjustedFov = isPortrait ? Math.min(62, fov + 11) : fov;
    directPos.set(pos.x, pos.y, pos.z);
    directTarget.set(target.x, target.y, target.z);
    interactions.setCameraPose(directPos, directTarget, adjustedFov);
  }

  function setStageLighting(cfg = {}) {
    if (cfg.starsReveal !== undefined) skyAndStars.setStarsReveal(cfg.starsReveal);
    if (cfg.skyReveal !== undefined) skyAndStars.setSkyReveal(cfg.skyReveal);
    if (cfg.worldReveal !== undefined) environment.setReveal(cfg.worldReveal);
    if (cfg.treeGlow !== undefined) {
      environment.setTreeGlow(cfg.treeGlow);
      snowfall.setWarmGlow(cfg.treeGlow);
    }
    if (cfg.starReveal !== undefined) {
      environment.setStarReveal(cfg.starReveal);
      tree.setStarReveal(cfg.starReveal);
    }
    if (cfg.snowReveal !== undefined) snowfall.setReveal(cfg.snowReveal);
    if (cfg.treeReveal !== undefined) tree.setReveal(cfg.treeReveal);
    if (cfg.lightsReveal !== undefined) tree.setLightsReveal(cfg.lightsReveal);
    if (cfg.auroraReveal !== undefined) aurora.setReveal(cfg.auroraReveal);
    if (cfg.motesReveal !== undefined) particles.setReveal(cfg.motesReveal);
    if (cfg.explosion !== undefined) {
      tree.setExplosion(cfg.explosion);
      environment.setExplosion(cfg.explosion);
    }
    if (cfg.exposure !== undefined) renderer.toneMappingExposure = cfg.exposure;
    if (cfg.keyLight !== undefined) warmKeyLight.intensity = cfg.keyLight;
    if (cfg.moonLight !== undefined) moonLight.intensity = cfg.moonLight;
    if (cfg.auroraRim !== undefined) auroraRimLight.intensity = cfg.auroraRim;
  }

  function setBackgroundAmbientMode(active) {
    ambientBackdropMode = Boolean(active);
    if (ambientBackdropMode) {
      if (workshop.group.visible) exitNorthPoleWorkshop();
      santa.stopCinemaFlight();
      presents.setCinemaGiftState({ visible: false });
      skyWriting.clear();
      setCinemaMode(true);
      setStageLighting({
        starsReveal: 1.0,
        skyReveal: 1.0,
        worldReveal: 0.96,
        snowReveal: 0.92,
        treeReveal: 1.0,
        lightsReveal: 0.92,
        starReveal: 0.95,
        auroraReveal: 0.88,
        treeGlow: 0.95,
        motesReveal: 0.85,
        explosion: 0.0,
        exposure: 0.96,
        keyLight: 0.92,
        moonLight: 0.94,
        auroraRim: 0.55
      });
    }
  }

  function enterWorkshopStage() {
    santa.stopCinemaFlight();
    presents.setCinemaGiftState({ visible: false });
    alpineWorldGroup.visible = false;
    alpineLights.visible = false;
    workshop.group.visible = true;
    scene.fog = null;
    scene.background = new THREE.Color('#140b08');
    interactions.setSceneMode('workshop');
    interactions.setIntroActive(true);
  }

  function exitWorkshopStage() {
    workshop.group.visible = false;
    alpineWorldGroup.visible = true;
    alpineLights.visible = true;
    scene.fog = alpineFog;
    scene.background = new THREE.Color('#020510');
    interactions.setSceneMode('universe');
    interactions.setIntroActive(cinemaMode);
  }

  // =========================================================================
  // MAIN RENDER LOOP
  // =========================================================================
  function animate() {
    if (disposed) return;
    rafId = window.requestAnimationFrame(animate);
    if (paused || contextLost) return;

    const rawDelta = Math.min(clock.getDelta(), 0.05);
    const delta = userPaused ? 0 : rawDelta;
    if (!userPaused) {
      elapsed += delta;
      perfMonitor.record(rawDelta);
    }

    const mode = interactions.getSceneMode();

    if (ambientBackdropMode && mode !== 'workshop') {
      const a = elapsed * (reducedMotion ? 0.025 : 0.075);
      const isPortrait = window.innerHeight > window.innerWidth;
      const dist = isPortrait ? 31.5 : 26.5;
      setCameraDirect(
        {
          x: Math.sin(a) * dist * 0.42 + 2.5,
          y: 7.4 + Math.sin(a * 0.7) * 0.8,
          z: Math.cos(a * 0.4) * dist
        },
        { x: 0, y: 7.5, z: 0 },
        43
      );
    }

    if (mode === 'workshop') {
      workshop.update(elapsed, delta, reducedMotion);
      if (!cinemaMode) interactions.update(elapsed, delta, reducedMotion);
    } else {
      skyAndStars.update(elapsed, delta, reducedMotion);
      aurora.update(elapsed, delta, reducedMotion);
      snowfall.update(elapsed, reducedMotion);
      shootingStars.update(delta, reducedMotion);
      tree.update(elapsed, delta, reducedMotion);
      particles.update(elapsed, delta, reducedMotion);
      environment.update(elapsed, delta, tree.state.pulse, reducedMotion);

      const allowAuto = !cinemaMode && introCompleted && mode === 'universe' && !particleMagicActive;
      santa.update(elapsed, delta, reducedMotion, allowAuto, {
        onStart: () => {
          aurora.triggerSurge(0.65);
          if (onSantaAutoArrival) onSantaAutoArrival();
        },
        onDropPresent: (dropPos) => {
          presents.dropPresentFrom(dropPos, {
            onLanded: (landPos, variant) => {
              particles.triggerBurst(landPos, 'spark');
              if (onPresentLanded) onPresentLanded(variant);
            }
          });
        }
      });
      presents.update(elapsed, reducedMotion);
      fireworks.update(delta, reducedMotion, allowAuto);
      skyWriting.update(elapsed, reducedMotion);
      if (!cinemaMode) {
        easterEggs.update(elapsed, reducedMotion);
        interactions.update(elapsed, delta, reducedMotion);
      }
    }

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
    environment,
    particles,
    shootingStars,
    aurora,
    santa,
    presents,
    workshop,
    fireworks,
    skyWriting,
    easterEggs,
    interactions,
    playOpeningSequence,
    enterUniverse,
    completeIntroImmediately,
    enterNorthPoleWorkshop,
    exitNorthPoleWorkshop,
    enterReindeerFlight,
    exitReindeerFlight,
    triggerSantaArrival,
    dropPresentNow: () => {
      presents.dropPresentFrom(new THREE.Vector3(5.0, 19.0, 6.2), {
        onLanded: (landPos, variant) => {
          particles.triggerBurst(landPos, 'spark');
          if (onPresentLanded) onPresentLanded(variant);
        }
      });
    },
    openLandedPresent: () => {
      return presents.openDeliveryPresent({
        onOpened: (v, pos) => {
          particles.triggerBurst(pos.clone().add(new THREE.Vector3(0, 1.0, 0)), 'supernova');
          if (onPresentOpened) onPresentOpened(v);
        }
      });
    },
    showGiantGiftAttraction,
    hideGiantGiftAttraction,
    openGiantGiftNow: () => {
      presents.openGiantGift({
        onReveal: () => {
          particles.triggerBurst(new THREE.Vector3(0, 7.6, 11.2), 'supernova');
          fireworks.triggerShow();
          if (onGiantGiftReveal) onGiantGiftReveal();
        }
      });
    },
    showSkyMessage,
    triggerFireworksShow,
    triggerParticleMagic,
    isParticleMagicActive: () => particleMagicActive,
    triggerShootingStar: () => shootingStars.trigger(true),
    triggerTreeCelebration: (point) => {
      const target = point || new THREE.Vector3(0, 7.6, 1.8);
      tree.triggerPulse(target.y);
      particles.triggerBurst(target, 'spark');
    },
    setCameraShot: (shotName) => interactions.transitionToShot(shotName, 1.65),
    getCameraShot: () => interactions.getCurrentShot(),
    getSceneMode: () => interactions.getSceneMode(),
    setExploreMode: (enabled) => interactions.setExploreMode(enabled),
    isExploreMode: () => interactions.isExploreMode(),
    setCinemaMode,
    setUserPaused,
    setCameraDirect,
    setStageLighting,
    setBackgroundAmbientMode,
    enterWorkshopStage,
    exitWorkshopStage,
    setReducedMotion: (val) => {
      reducedMotion = Boolean(val);
    },
    dispose() {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      if (introTimeline) introTimeline.kill();
      if (explosionTimeline) explosionTimeline.kill();

      stopVisibility();
      window.removeEventListener('resize', handleResize);
      if (resizeObserver) resizeObserver.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      interactions.dispose();
      skyAndStars.dispose();
      aurora.dispose();
      environment.dispose();
      snowfall.dispose();
      shootingStars.dispose();
      tree.dispose();
      particles.dispose();
      santa.dispose();
      presents.dispose();
      workshop.dispose();
      fireworks.dispose();
      skyWriting.dispose();
      easterEggs.dispose();
      envMap.dispose();

      if (composer) composer.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
    }
  };
}
