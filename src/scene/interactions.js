import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import gsap from 'gsap';

/**
 * Cinematic Camera Director & Multi-Scene Raycaster:
 * - 5 Alpine Camera Moments (hero, valley, ornaments, star, lake) + 360° Explore Mode
 * - Subtle Santa Arrival Sky Tracking
 * - Reindeer Flight Chase Camera ("TAKE FLIGHT WITH SANTA")
 * - North Pole Workshop Cozy Interior Camera + 5 Station Raycasts
 * - Interactive Raycasting for Tree, Crown Star, Village, Santa, Delivery Present,
 *   Giant Gift, Floating Dear Santa Envelope, Crystal Snow Globe, Special Ornament & Hidden Gift
 */
export function createInteractions({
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
  onStarClick,
  onVillageClick,
  onSantaClick,
  onDeliveryPresentClick,
  onGiantGiftClick,
  onEnvelopeClick,
  onSnowGlobeClick,
  onSpecialOrnamentClick,
  onHiddenGiftClick,
  onWorkshopStationClick,
  onHoverChange
}) {
  const domElement = renderer.domElement;

  const controls = new OrbitControls(camera, domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.05;
  controls.enablePan = false;
  controls.minDistance = 8.5;
  controls.maxDistance = 56;
  controls.minPolarAngle = 0.18;
  controls.maxPolarAngle = Math.PI * 0.485;
  controls.rotateSpeed = 0.6;
  controls.zoomSpeed = 0.82;
  controls.target.set(0, 8.2, 0);
  controls.enabled = false;
  controls.autoRotate = false;
  controls.autoRotateSpeed = 0.38;

  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2(-99, -99);
  const smoothPointer = new THREE.Vector2(0, 0);
  const pointerTarget = new THREE.Vector2(0, 0);
  const hoverWorld = new THREE.Vector3(0, -100, 0);
  const trailPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -8);
  const trailIntersect = new THREE.Vector3();

  let exploreMode = false;
  let introActive = true;
  let sceneMode = 'universe'; // 'universe' | 'workshop' | 'flight'
  let currentShot = 'hero';
  let hoverType = null;
  let pointerDownPos = { x: 0, y: 0, time: 0 };
  let activeTween = null;
  let lastTrailTime = 0;

  function getShotConfig(shotName = 'hero', width = window.innerWidth, height = window.innerHeight) {
    const aspect = width / Math.max(height, 1);
    const isPortrait = aspect < 0.85;
    const isNarrow = aspect < 1.15;

    if (shotName === 'valley') {
      return isPortrait
        ? { position: new THREE.Vector3(-19, 13.8, 49), target: new THREE.Vector3(0, 7.6, -4), fov: 50 }
        : { position: new THREE.Vector3(-22, 12.6, 44), target: new THREE.Vector3(0, 7.8, -4), fov: 44 };
    }

    if (shotName === 'ornaments') {
      return isPortrait
        ? { position: new THREE.Vector3(4.5, 6.8, 10.6), target: new THREE.Vector3(0.2, 6.2, 0.2), fov: 42 }
        : { position: new THREE.Vector3(4.2, 6.7, 9.2), target: new THREE.Vector3(0.3, 6.4, 0.3), fov: 36 };
    }

    if (shotName === 'star') {
      return isPortrait
        ? { position: new THREE.Vector3(2.8, 15.0, 11.4), target: new THREE.Vector3(0, 16.3, 0), fov: 44 }
        : { position: new THREE.Vector3(2.4, 15.0, 9.4), target: new THREE.Vector3(0, 16.3, 0), fov: 38 };
    }

    if (shotName === 'lake') {
      return isPortrait
        ? { position: new THREE.Vector3(-7.2, 4.6, 36.5), target: new THREE.Vector3(0, 5.4, 3.0), fov: 48 }
        : { position: new THREE.Vector3(-8.5, 4.5, 34.5), target: new THREE.Vector3(0, 5.2, 3.5), fov: 44 };
    }

    if (shotName === 'giantGift') {
      return isPortrait
        ? { position: new THREE.Vector3(0, 7.4, 24.5), target: new THREE.Vector3(0, 6.5, 11.2), fov: 48 }
        : { position: new THREE.Vector3(0, 7.2, 22.0), target: new THREE.Vector3(0, 6.4, 11.2), fov: 42 };
    }

    if (shotName === 'sky') {
      return isPortrait
        ? { position: new THREE.Vector3(0, 6.8, 38.0), target: new THREE.Vector3(0, 17.2, -8.0), fov: 52 }
        : { position: new THREE.Vector3(0, 6.2, 35.0), target: new THREE.Vector3(0, 16.2, -8.0), fov: 46 };
    }

    if (isPortrait) {
      const dist = THREE.MathUtils.clamp(34.0 / Math.max(aspect, 0.48), 33, 41);
      return {
        position: new THREE.Vector3(0.3, 5.6, dist),
        target: new THREE.Vector3(0, 8.1, 0),
        fov: 48
      };
    }

    if (isNarrow) {
      return {
        position: new THREE.Vector3(0.4, 5.4, 32.5),
        target: new THREE.Vector3(0, 8.6, 0),
        fov: 44
      };
    }

    return {
      position: new THREE.Vector3(0.5, 5.2, 31.8),
      target: new THREE.Vector3(0, 8.8, 0),
      fov: 43
    };
  }

  let activeShotConfig = getShotConfig('hero');
  const currentBasePos = activeShotConfig.position.clone();
  const currentLookAt = activeShotConfig.target.clone();
  let currentFov = activeShotConfig.fov;

  function applyResponsiveFraming(immediate = false) {
    const aspect = window.innerWidth / Math.max(window.innerHeight, 1);
    camera.aspect = aspect;

    if (sceneMode === 'workshop') {
      const wp = workshop.getCameraPreset(aspect < 0.85);
      currentBasePos.copy(wp.position);
      currentLookAt.copy(wp.target);
      currentFov = wp.fov;
      camera.fov = currentFov;
      if (immediate) {
        camera.position.copy(wp.position);
        camera.lookAt(wp.target);
      }
      camera.updateProjectionMatrix();
      return;
    }

    activeShotConfig = getShotConfig(currentShot);
    if (immediate && !exploreMode && !introActive && sceneMode === 'universe') {
      currentBasePos.copy(activeShotConfig.position);
      currentLookAt.copy(activeShotConfig.target);
      currentFov = activeShotConfig.fov;
      camera.fov = currentFov;
      camera.position.copy(currentBasePos);
      camera.lookAt(currentLookAt);
    }
    camera.updateProjectionMatrix();
  }

  function updatePointerNdc(clientX, clientY) {
    const rect = domElement.getBoundingClientRect();
    pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    pointerTarget.set(
      THREE.MathUtils.clamp(pointerNdc.x, -1, 1),
      THREE.MathUtils.clamp(pointerNdc.y, -1, 1)
    );
  }

  function getActiveUniverseTargets() {
    const list = [
      tree.starHitMesh,
      easterEggs.specialOrnHitMesh,
      easterEggs.envelopeHitMesh,
      easterEggs.snowGlobeHitMesh,
      easterEggs.hiddenGiftHitMesh,
      environment.villageHitMesh,
      tree.hitMesh
    ];
    if (presents.isGiantGiftActive()) list.unshift(presents.giantHitMesh);
    if (presents.isDeliveryClickable()) list.unshift(presents.deliveryHitMesh);
    if (santa.isActive()) list.unshift(santa.santaHitMesh);
    return list;
  }

  const camDirScratch = new THREE.Vector3();
  const planeCenterScratch = new THREE.Vector3();
  const santaWorldScratch = new THREE.Vector3();
  const dynamicLookAtScratch = new THREE.Vector3();
  const flightCamPosScratch = new THREE.Vector3();
  const flightLookScratch = new THREE.Vector3();

  function onPointerMove(e) {
    updatePointerNdc(e.clientX, e.clientY);
    if (introActive || sceneMode === 'flight') return;

    raycaster.setFromCamera(pointerNdc, camera);

    if (sceneMode === 'workshop') {
      const hits = raycaster.intersectObjects(workshop.interactiveMeshes, false);
      const next = hits.length > 0 ? 'star' : null;
      if (hoverType !== next) {
        hoverType = next;
        if (onHoverChange) onHoverChange(hoverType);
      }
      return;
    }

    // 3D golden fairy-dust cursor trail in the alpine universe
    const now = performance.now();
    if (now - lastTrailTime > 42) {
      camera.getWorldDirection(camDirScratch);
      planeCenterScratch.copy(camera.position).addScaledVector(camDirScratch, 15.0);
      trailPlane.setFromNormalAndCoplanarPoint(camDirScratch.clone().negate(), planeCenterScratch);
      if (raycaster.ray.intersectPlane(trailPlane, trailIntersect)) {
        particles.spawnCursorSpark(trailIntersect);
        lastTrailTime = now;
      }
    }

    const hits = raycaster.intersectObjects(getActiveUniverseTargets(), false);
    if (hits.length > 0) {
      const hit = hits[0];
      let nextHover = 'tree';
      if (
        hit.object === tree.starHitMesh ||
        hit.object === santa.santaHitMesh ||
        hit.object === presents.deliveryHitMesh ||
        hit.object === presents.giantHitMesh ||
        hit.object === easterEggs.envelopeHitMesh ||
        hit.object === easterEggs.snowGlobeHitMesh ||
        hit.object === easterEggs.specialOrnHitMesh ||
        hit.object === easterEggs.hiddenGiftHitMesh
      ) {
        nextHover = 'star';
      } else if (hit.object === environment.villageHitMesh) {
        nextHover = 'village';
      } else {
        hoverWorld.copy(hit.point);
        tree.group.worldToLocal(hoverWorld);
        tree.setPointer(hoverWorld, 1.0);
      }

      if (nextHover !== 'tree') tree.setPointer(hoverWorld, 0.0);
      if (hoverType !== nextHover) {
        hoverType = nextHover;
        if (onHoverChange) onHoverChange(hoverType);
      }
    } else {
      tree.setPointer(hoverWorld, 0.0);
      if (hoverType !== null) {
        hoverType = null;
        if (onHoverChange) onHoverChange(null);
      }
    }
  }

  function onPointerLeave() {
    pointerTarget.set(0, 0);
    tree.setPointer(hoverWorld, 0.0);
    if (hoverType !== null) {
      hoverType = null;
      if (onHoverChange) onHoverChange(null);
    }
  }

  function onPointerDown(e) {
    if (e.button !== undefined && e.button !== 0) return;
    pointerDownPos = { x: e.clientX, y: e.clientY, time: performance.now() };
    updatePointerNdc(e.clientX, e.clientY);
  }

  function onPointerUp(e) {
    if (introActive || sceneMode === 'flight') return;
    const dx = e.clientX - pointerDownPos.x;
    const dy = e.clientY - pointerDownPos.y;
    const elapsedMs = performance.now() - pointerDownPos.time;
    if (Math.hypot(dx, dy) > 10 || elapsedMs > 440) return;

    updatePointerNdc(e.clientX, e.clientY);
    raycaster.setFromCamera(pointerNdc, camera);

    if (sceneMode === 'workshop') {
      const hits = raycaster.intersectObjects(workshop.interactiveMeshes, false);
      if (hits.length > 0) {
        const station = hits[0].object.userData.station;
        if (station && onWorkshopStationClick) onWorkshopStationClick(station);
      }
      return;
    }

    const hits = raycaster.intersectObjects(getActiveUniverseTargets(), false);
    if (hits.length === 0) return;

    const hit = hits[0];
    if (hit.object === presents.giantHitMesh) {
      if (onGiantGiftClick) onGiantGiftClick();
    } else if (hit.object === presents.deliveryHitMesh) {
      if (onDeliveryPresentClick) onDeliveryPresentClick();
    } else if (hit.object === santa.santaHitMesh) {
      if (onSantaClick) onSantaClick(santa.getFormationWorldPosition());
    } else if (hit.object === easterEggs.envelopeHitMesh) {
      if (onEnvelopeClick) onEnvelopeClick();
    } else if (hit.object === easterEggs.snowGlobeHitMesh) {
      if (onSnowGlobeClick) onSnowGlobeClick(easterEggs.getSnowGlobeWorldPos());
    } else if (hit.object === easterEggs.specialOrnHitMesh) {
      if (onSpecialOrnamentClick) onSpecialOrnamentClick(easterEggs.getSpecialOrnWorldPos());
    } else if (hit.object === easterEggs.hiddenGiftHitMesh) {
      if (onHiddenGiftClick) onHiddenGiftClick(easterEggs.getHiddenGiftWorldPos());
    } else if (hit.object === tree.starHitMesh) {
      if (onStarClick) onStarClick(tree.starGroup.getWorldPosition(new THREE.Vector3()));
    } else if (hit.object === environment.villageHitMesh) {
      if (onVillageClick) onVillageClick(environment.villageCenters[0]);
    } else {
      const hitPoint = hit.point.clone();
      tree.triggerPulse(hitPoint.y);
      particles.triggerBurst(hitPoint, 'spark');
      if (onTreeClick) onTreeClick(hitPoint);
    }
  }

  domElement.addEventListener('pointermove', onPointerMove, { passive: true });
  domElement.addEventListener('pointerleave', onPointerLeave, { passive: true });
  domElement.addEventListener('pointerdown', onPointerDown, { passive: true });
  domElement.addEventListener('pointerup', onPointerUp, { passive: true });

  function setCameraPose(pos, target, fov) {
    currentBasePos.copy(pos);
    currentLookAt.copy(target);
    camera.position.copy(pos);
    camera.lookAt(target);
    if (typeof fov === 'number' && Math.abs(camera.fov - fov) > 0.01) {
      currentFov = fov;
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
  }

  function transitionToShot(shotName = 'hero', duration = 1.75, onComplete) {
    currentShot = shotName;
    activeShotConfig = getShotConfig(shotName);

    if (exploreMode) {
      exploreMode = false;
      controls.enabled = false;
      controls.autoRotate = false;
    }

    if (activeTween) {
      activeTween.kill();
      activeTween = null;
    }

    const proxy = {
      px: camera.position.x,
      py: camera.position.y,
      pz: camera.position.z,
      tx: currentLookAt.x,
      ty: currentLookAt.y,
      tz: currentLookAt.z,
      fov: camera.fov
    };

    activeTween = gsap.to(proxy, {
      px: activeShotConfig.position.x,
      py: activeShotConfig.position.y,
      pz: activeShotConfig.position.z,
      tx: activeShotConfig.target.x,
      ty: activeShotConfig.target.y,
      tz: activeShotConfig.target.z,
      fov: activeShotConfig.fov,
      duration,
      ease: 'power3.inOut',
      onUpdate: () => {
        currentBasePos.set(proxy.px, proxy.py, proxy.pz);
        currentLookAt.set(proxy.tx, proxy.ty, proxy.tz);
        currentFov = proxy.fov;
        camera.fov = currentFov;
        camera.updateProjectionMatrix();
        camera.position.copy(currentBasePos);
        camera.lookAt(currentLookAt);
      },
      onComplete: () => {
        introActive = false;
        activeTween = null;
        if (onComplete) onComplete();
      }
    });
  }

  function setSceneMode(nextMode) {
    sceneMode = nextMode;
    if (activeTween) {
      activeTween.kill();
      activeTween = null;
    }
    exploreMode = false;
    controls.enabled = false;
    controls.autoRotate = false;

    if (nextMode === 'workshop') {
      introActive = false;
      const isPortrait = window.innerWidth / Math.max(window.innerHeight, 1) < 0.85;
      const wp = workshop.getCameraPreset(isPortrait);
      setCameraPose(wp.position, wp.target, wp.fov);
    } else if (nextMode === 'flight') {
      introActive = false;
      santa.getFlightCameraPose(flightCamPosScratch, flightLookScratch);
      setCameraPose(flightCamPosScratch, flightLookScratch, 54);
    } else {
      transitionToShot('hero', 1.35);
    }
  }

  function setExploreMode(enabled) {
    if (sceneMode !== 'universe') return;
    exploreMode = Boolean(enabled);
    if (activeTween) {
      activeTween.kill();
      activeTween = null;
    }

    if (exploreMode) {
      introActive = false;
      controls.target.set(0, 7.8, 0);
      controls.enabled = true;
      controls.autoRotate = true;
      controls.update();
    } else {
      controls.enabled = false;
      controls.autoRotate = false;
      transitionToShot(currentShot, 1.4);
    }
  }

  return {
    controls,
    getShotConfig,
    applyResponsiveFraming,
    setCameraPose,
    transitionToShot,
    setSceneMode,
    getSceneMode: () => sceneMode,
    getCurrentShot: () => currentShot,
    setIntroActive(val) {
      introActive = val;
    },
    setExploreMode,
    isExploreMode: () => exploreMode,
    update(elapsed, delta, reducedMotion) {
      if (introActive) return;

      // 1. Reindeer Flight Chase Mode ("TAKE FLIGHT WITH SANTA")
      if (sceneMode === 'flight') {
        santa.getFlightCameraPose(flightCamPosScratch, flightLookScratch);
        const lerpF = Math.min(delta * 4.5, 1);
        camera.position.lerp(flightCamPosScratch, lerpF);
        currentLookAt.lerp(flightLookScratch, lerpF);
        camera.lookAt(currentLookAt);
        return;
      }

      // 2. North Pole Workshop Interior gentle interactive parallax
      if (sceneMode === 'workshop') {
        const lerpW = Math.min(delta * 3.4, 1);
        smoothPointer.lerp(reducedMotion ? new THREE.Vector2(0, 0) : pointerTarget, lerpW);
        camera.position.x = THREE.MathUtils.lerp(
          camera.position.x,
          currentBasePos.x + smoothPointer.x * 1.45,
          lerpW
        );
        camera.position.y = THREE.MathUtils.lerp(
          camera.position.y,
          currentBasePos.y + smoothPointer.y * 0.55,
          lerpW
        );
        camera.position.z = THREE.MathUtils.lerp(camera.position.z, currentBasePos.z, lerpW);
        camera.lookAt(currentLookAt);
        return;
      }

      // 3. Main Universe Explore OrbitControls
      if (exploreMode) {
        controls.autoRotate = !reducedMotion;
        controls.update();
        return;
      }

      if (activeTween) return;

      const lerpSpeed = Math.min(delta * 3.0, 1);
      smoothPointer.lerp(reducedMotion ? new THREE.Vector2(0, 0) : pointerTarget, lerpSpeed);

      const isCloseUp =
        currentShot === 'ornaments' || currentShot === 'star' || currentShot === 'giantGift';
      const pScale = isCloseUp ? 0.42 : 1.0;

      const breatheX = reducedMotion ? 0 : Math.sin(elapsed * 0.24) * 0.52 * pScale;
      const breatheY = reducedMotion ? 0 : Math.cos(elapsed * 0.19) * 0.22 * pScale;

      camera.position.x = THREE.MathUtils.lerp(
        camera.position.x,
        currentBasePos.x + smoothPointer.x * 1.85 * pScale + breatheX,
        lerpSpeed
      );
      camera.position.y = THREE.MathUtils.lerp(
        camera.position.y,
        currentBasePos.y + smoothPointer.y * 0.82 * pScale + breatheY,
        lerpSpeed
      );
      camera.position.z = THREE.MathUtils.lerp(camera.position.z, currentBasePos.z, lerpSpeed);

      // Subtle cinematic sky glance tracking Santa's sleigh during Grand Arrival!
      dynamicLookAtScratch.copy(currentLookAt);
      if (santa.isArrivalActive() && !isCloseUp) {
        const p = santa.getArrivalProgress();
        const trackWeight = Math.sin(Math.min(1, p) * Math.PI) * 0.34;
        santa.getFormationWorldPosition(santaWorldScratch);
        dynamicLookAtScratch.lerp(santaWorldScratch, trackWeight);
      }
      camera.lookAt(dynamicLookAtScratch);
    },
    dispose() {
      if (activeTween) activeTween.kill();
      controls.dispose();
      domElement.removeEventListener('pointermove', onPointerMove);
      domElement.removeEventListener('pointerleave', onPointerLeave);
      domElement.removeEventListener('pointerdown', onPointerDown);
      domElement.removeEventListener('pointerup', onPointerUp);
    }
  };
}
