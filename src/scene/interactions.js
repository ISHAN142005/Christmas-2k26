import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import gsap from 'gsap';

/**
 * Interactive Camera Choreography, Cursor Parallax, Tree Hover/Click Raycasting,
 * and Optional Explore Mode (OrbitControls).
 */
export function createInteractions({
  camera,
  renderer,
  tree,
  particles,
  onTreeClick,
  onTreeHoverChange
}) {
  const domElement = renderer.domElement;

  const controls = new OrbitControls(camera, domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.055;
  controls.enablePan = false;
  controls.minDistance = 11;
  controls.maxDistance = 36;
  controls.minPolarAngle = 0.28;
  controls.maxPolarAngle = Math.PI * 0.488;
  controls.rotateSpeed = 0.65;
  controls.zoomSpeed = 0.8;
  controls.target.set(0, 6.7, 0);
  controls.enabled = false;
  controls.autoRotate = false;
  controls.autoRotateSpeed = 0.45;

  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2(-99, -99);
  const smoothPointer = new THREE.Vector2(0, 0);
  const pointerTarget = new THREE.Vector2(0, 0);
  const hoverWorld = new THREE.Vector3(0, -100, 0);

  let exploreMode = false;
  let introActive = true;
  let isHoveringTree = false;
  let pointerDownPos = { x: 0, y: 0, time: 0 };
  let activeTween = null;

  // Compute ideal responsive hero camera framing based on viewport aspect
  function getHeroCameraConfig(width = window.innerWidth, height = window.innerHeight) {
    const aspect = width / Math.max(height, 1);
    const isPortrait = aspect < 0.85;
    const isNarrow = aspect < 1.15;

    if (isPortrait) {
      // Portrait mobile: pull back slightly so full tree + star + snow base sit above controls
      const dist = THREE.MathUtils.clamp(28.5 / Math.max(aspect, 0.48), 26, 36);
      return {
        position: new THREE.Vector3(0, 7.6, dist),
        target: new THREE.Vector3(0, 6.3, 0),
        fov: 48
      };
    }

    if (isNarrow) {
      return {
        position: new THREE.Vector3(0, 7.2, 26.5),
        target: new THREE.Vector3(0, 6.6, 0),
        fov: 45
      };
    }

    // Desktop / Widescreen cinematic framing (royal breathing room below header and above dock)
    return {
      position: new THREE.Vector3(0, 7.6, 25.4),
      target: new THREE.Vector3(0, 7.2, 0),
      fov: 43
    };
  }

  let heroConfig = getHeroCameraConfig();
  const currentBasePos = heroConfig.position.clone();
  const currentLookAt = heroConfig.target.clone();

  function applyResponsiveFraming(immediate = false) {
    heroConfig = getHeroCameraConfig();
    camera.fov = heroConfig.fov;
    camera.aspect = window.innerWidth / Math.max(window.innerHeight, 1);
    camera.updateProjectionMatrix();

    if (immediate && !exploreMode && !introActive) {
      currentBasePos.copy(heroConfig.position);
      currentLookAt.copy(heroConfig.target);
      camera.position.copy(heroConfig.position);
      camera.lookAt(heroConfig.target);
    }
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

  function onPointerMove(e) {
    updatePointerNdc(e.clientX, e.clientY);

    if (introActive) return;

    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObject(tree.hitMesh, false);
    if (hits.length > 0) {
      hoverWorld.copy(hits[0].point);
      // Transform hit point into tree local space so cursor hover aligns with rotating tree
      tree.group.worldToLocal(hoverWorld);
      tree.setPointer(hoverWorld, 1.0);
      if (!isHoveringTree) {
        isHoveringTree = true;
        if (onTreeHoverChange) onTreeHoverChange(true);
      }
    } else {
      tree.setPointer(hoverWorld, 0.0);
      if (isHoveringTree) {
        isHoveringTree = false;
        if (onTreeHoverChange) onTreeHoverChange(false);
      }
    }
  }

  function onPointerLeave() {
    pointerTarget.set(0, 0);
    tree.setPointer(hoverWorld, 0.0);
    if (isHoveringTree) {
      isHoveringTree = false;
      if (onTreeHoverChange) onTreeHoverChange(false);
    }
  }

  function onPointerDown(e) {
    if (e.button !== undefined && e.button !== 0) return;
    pointerDownPos = { x: e.clientX, y: e.clientY, time: performance.now() };
    updatePointerNdc(e.clientX, e.clientY);
  }

  function onPointerUp(e) {
    if (introActive) return;
    const dx = e.clientX - pointerDownPos.x;
    const dy = e.clientY - pointerDownPos.y;
    const elapsedMs = performance.now() - pointerDownPos.time;

    // Distinguish crisp click/tap from OrbitControls drag
    if (Math.hypot(dx, dy) > 10 || elapsedMs > 420) return;

    updatePointerNdc(e.clientX, e.clientY);
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObject(tree.hitMesh, false);
    if (hits.length > 0) {
      const hitPoint = hits[0].point.clone();
      tree.triggerPulse(hitPoint.y);
      particles.triggerBurst(hitPoint);
      if (onTreeClick) onTreeClick(hitPoint);
    }
  }

  domElement.addEventListener('pointermove', onPointerMove, { passive: true });
  domElement.addEventListener('pointerleave', onPointerLeave, { passive: true });
  domElement.addEventListener('pointerdown', onPointerDown, { passive: true });
  domElement.addEventListener('pointerup', onPointerUp, { passive: true });

  function setIntroCamera() {
    introActive = true;
    heroConfig = getHeroCameraConfig();
    camera.fov = heroConfig.fov;
    camera.updateProjectionMatrix();

    // Start from a sweeping, elevated slightly distant cosmic vantage point
    currentBasePos.set(0, heroConfig.position.y + 4.2, heroConfig.position.z + 9.5);
    currentLookAt.set(0, 5.2, 0);
    camera.position.copy(currentBasePos);
    camera.lookAt(currentLookAt);
  }

  function animateToHero(duration = 2.2, onComplete) {
    heroConfig = getHeroCameraConfig();
    if (activeTween) activeTween.kill();

    const proxy = {
      px: camera.position.x,
      py: camera.position.y,
      pz: camera.position.z,
      tx: currentLookAt.x,
      ty: currentLookAt.y,
      tz: currentLookAt.z
    };

    activeTween = gsap.to(proxy, {
      px: heroConfig.position.x,
      py: heroConfig.position.y,
      pz: heroConfig.position.z,
      tx: heroConfig.target.x,
      ty: heroConfig.target.y,
      tz: heroConfig.target.z,
      duration,
      ease: 'power3.inOut',
      onUpdate: () => {
        currentBasePos.set(proxy.px, proxy.py, proxy.pz);
        currentLookAt.set(proxy.tx, proxy.ty, proxy.tz);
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

  function setExploreMode(enabled) {
    exploreMode = Boolean(enabled);
    if (activeTween) {
      activeTween.kill();
      activeTween = null;
    }

    if (exploreMode) {
      introActive = false;
      controls.target.copy(heroConfig.target);
      controls.enabled = true;
      controls.autoRotate = true;
      controls.update();
    } else {
      controls.enabled = false;
      controls.autoRotate = false;
      animateToHero(1.4);
    }
  }

  return {
    controls,
    getHeroCameraConfig,
    applyResponsiveFraming,
    setIntroCamera,
    animateToHero,
    setIntroActive(val) {
      introActive = val;
    },
    setExploreMode,
    isExploreMode() {
      return exploreMode;
    },
    update(delta, reducedMotion) {
      if (exploreMode) {
        controls.autoRotate = !reducedMotion;
        controls.update();
        return;
      }

      if (activeTween) return;

      // Smooth, refined cursor parallax when in default hero view
      const lerpSpeed = Math.min(delta * 3.2, 1);
      smoothPointer.lerp(reducedMotion ? new THREE.Vector2(0, 0) : pointerTarget, lerpSpeed);

      const parallaxX = smoothPointer.x * 1.95;
      const parallaxY = smoothPointer.y * 0.92;

      camera.position.x = THREE.MathUtils.lerp(
        camera.position.x,
        currentBasePos.x + parallaxX,
        lerpSpeed
      );
      camera.position.y = THREE.MathUtils.lerp(
        camera.position.y,
        currentBasePos.y + parallaxY,
        lerpSpeed
      );
      camera.position.z = THREE.MathUtils.lerp(camera.position.z, currentBasePos.z, lerpSpeed);
      camera.lookAt(currentLookAt);

      // Subtle tree parallax tilt (gentle, never aggressive)
      if (!reducedMotion && !introActive) {
        tree.group.rotation.z = THREE.MathUtils.lerp(
          tree.group.rotation.z,
          -smoothPointer.x * 0.028,
          lerpSpeed
        );
        tree.group.rotation.x = THREE.MathUtils.lerp(
          tree.group.rotation.x,
          smoothPointer.y * 0.018,
          lerpSpeed
        );
      } else {
        tree.group.rotation.z = THREE.MathUtils.lerp(tree.group.rotation.z, 0, lerpSpeed);
        tree.group.rotation.x = THREE.MathUtils.lerp(tree.group.rotation.x, 0, lerpSpeed);
      }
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
