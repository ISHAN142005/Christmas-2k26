import * as THREE from 'three';
import { getTerrainHeight } from './environment.js';

/**
 * PRIORITY 3 & 7: 3D INTERACTIVE WORLD DISCOVERIES & EASTER EGGS
 *
 * Places subtle, magical 3D objects right inside the alpine clearing:
 * 1. Floating Cream & Gold Wax-Sealed "Dear Santa" Envelope (clicking launches Dear Santa!)
 * 2. Enchanted Crystal Snow Globe on a frosted pedestal by the lake (miniature tree + swirling snow!)
 * 3. Special Enchanted Crimson-Gold Jewel Ornament glowing softly on the Hero Tree
 * 4. Hidden Snow-Nestled Mystery Gift near the pine forest margin
 */
export function createEasterEggsSystem() {
  const group = new THREE.Group();
  group.name = 'EasterEggsAndDiscoveries';

  const disposables = [];

  const matGold = new THREE.MeshStandardMaterial({
    color: '#f2c978',
    metalness: 0.9,
    roughness: 0.2,
    emissive: '#875c18',
    emissiveIntensity: 0.35
  });
  const matCreamPaper = new THREE.MeshStandardMaterial({
    color: '#f8f0dc',
    roughness: 0.72,
    metalness: 0.05,
    emissive: '#4d3c22',
    emissiveIntensity: 0.28
  });
  const matWaxSeal = new THREE.MeshStandardMaterial({
    color: '#a31426',
    roughness: 0.28,
    metalness: 0.2,
    emissive: '#6e0b18',
    emissiveIntensity: 0.65
  });
  disposables.push(matGold, matCreamPaper, matWaxSeal);

  // =========================================================================
  // 1. FLOATING "DEAR SANTA..." WAX-SEALED PARCHMENT ENVELOPE (Left Clearing)
  // =========================================================================
  const envelopeGroup = new THREE.Group();
  const envX = -6.8;
  const envZ = 6.2;
  const envBaseY = getTerrainHeight(envX, envZ) + 2.15;
  envelopeGroup.position.set(envX, envBaseY, envZ);
  envelopeGroup.rotation.set(0.1, 0.45, -0.05);
  envelopeGroup.scale.setScalar(0.8);
  group.add(envelopeGroup);

  const envBodyGeo = new THREE.BoxGeometry(1.55, 1.02, 0.08);
  const envBorderGeo = new THREE.BoxGeometry(1.62, 1.09, 0.05);
  const envCreaseGeo = new THREE.BoxGeometry(0.95, 0.025, 0.095);
  const sealGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.05, 16);
  sealGeo.rotateX(Math.PI / 2);
  disposables.push(envBodyGeo, envBorderGeo, envCreaseGeo, sealGeo);

  const envBody = new THREE.Mesh(envBodyGeo, matCreamPaper);
  const envBorder = new THREE.Mesh(envBorderGeo, matGold);
  const creaseL = new THREE.Mesh(envCreaseGeo, matGold);
  creaseL.position.set(-0.36, 0.24, 0.01);
  creaseL.rotation.z = -0.58;
  const creaseR = new THREE.Mesh(envCreaseGeo, matGold);
  creaseR.position.set(0.36, 0.24, 0.01);
  creaseR.rotation.z = 0.58;
  const envSeal = new THREE.Mesh(sealGeo, matWaxSeal);
  envSeal.position.set(0, -0.02, 0.055);
  envelopeGroup.add(envBorder, envBody, creaseL, creaseR, envSeal);

  const envLight = new THREE.PointLight('#ffdf96', 2.4, 8, 1.6);
  envLight.position.set(0, 0.2, 0.6);
  envelopeGroup.add(envLight);

  const envHitGeo = new THREE.SphereGeometry(1.35, 10, 8);
  const envHitMat = new THREE.MeshBasicMaterial({ visible: false });
  disposables.push(envHitGeo, envHitMat);
  const envelopeHitMesh = new THREE.Mesh(envHitGeo, envHitMat);
  envelopeHitMesh.name = 'EnvelopeHitCollider';
  envelopeGroup.add(envelopeHitMesh);

  // =========================================================================
  // 2. HIDDEN CRYSTAL SNOW GLOBE ON FROSTED SHORELINE PEDESTAL (Right Clearing)
  // =========================================================================
  const globeGroup = new THREE.Group();
  const glX = 7.3;
  const glZ = 4.2;
  const glY = getTerrainHeight(glX, glZ);
  globeGroup.position.set(glX, glY, glZ);
  group.add(globeGroup);

  const baseGeo = new THREE.CylinderGeometry(0.75, 0.92, 0.52, 20);
  const rimGeo = new THREE.TorusGeometry(0.76, 0.055, 8, 24);
  rimGeo.rotateX(Math.PI / 2);
  const glassGeo = new THREE.SphereGeometry(0.82, 24, 18);
  const miniTreeGeo = new THREE.ConeGeometry(0.32, 0.78, 8);
  const miniStarGeo = new THREE.OctahedronGeometry(0.09);

  const woodBaseMat = new THREE.MeshStandardMaterial({
    color: '#2d1a14',
    roughness: 0.45,
    metalness: 0.25
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#d8f2ff',
    metalness: 0.1,
    roughness: 0.06,
    transparent: true,
    opacity: 0.38,
    clearcoat: 1.0,
    emissive: '#4db8ff',
    emissiveIntensity: 0.25
  });
  const miniTreeMat = new THREE.MeshStandardMaterial({
    color: '#0f6e4b',
    emissive: '#0a4a32',
    emissiveIntensity: 0.55,
    roughness: 0.6
  });
  disposables.push(baseGeo, rimGeo, glassGeo, miniTreeGeo, miniStarGeo, woodBaseMat, glassMat, miniTreeMat);

  const globeBase = new THREE.Mesh(baseGeo, woodBaseMat);
  globeBase.position.y = 0.26;
  const globeRim = new THREE.Mesh(rimGeo, matGold);
  globeRim.position.y = 0.52;
  const globeGlass = new THREE.Mesh(glassGeo, glassMat);
  globeGlass.position.y = 1.15;
  const miniTree = new THREE.Mesh(miniTreeGeo, miniTreeMat);
  miniTree.position.y = 1.02;
  const miniStar = new THREE.Mesh(miniStarGeo, matGold);
  miniStar.position.y = 1.46;
  const globeLight = new THREE.PointLight('#8ce0ff', 2.2, 6, 1.5);
  globeLight.position.set(0, 1.25, 0);
  globeGroup.add(globeBase, globeRim, miniTree, miniStar, globeGlass, globeLight);

  const globeHitGeo = new THREE.SphereGeometry(1.25, 10, 8);
  const globeHitMat = new THREE.MeshBasicMaterial({ visible: false });
  disposables.push(globeHitGeo, globeHitMat);
  const snowGlobeHitMesh = new THREE.Mesh(globeHitGeo, globeHitMat);
  snowGlobeHitMesh.position.y = 1.0;
  snowGlobeHitMesh.name = 'SnowGlobeHitCollider';
  globeGroup.add(snowGlobeHitMesh);

  // =========================================================================
  // 3. ENCHANTED CRIMSON-GOLD JEWEL ORNAMENT ON FRONT BOUGH OF HERO TREE
  // =========================================================================
  const specialOrnGroup = new THREE.Group();
  specialOrnGroup.position.set(-2.35, 6.45, 2.55);
  group.add(specialOrnGroup);

  const ornSphereGeo = new THREE.SphereGeometry(0.32, 20, 16);
  const ornBandGeo = new THREE.TorusGeometry(0.325, 0.032, 8, 24);
  const ornMat = new THREE.MeshPhysicalMaterial({
    color: '#d41736',
    metalness: 0.72,
    roughness: 0.12,
    clearcoat: 1.0,
    emissive: '#ff4262',
    emissiveIntensity: 0.62
  });
  disposables.push(ornSphereGeo, ornBandGeo, ornMat);

  const specialOrnMesh = new THREE.Mesh(ornSphereGeo, ornMat);
  const specialOrnBand = new THREE.Mesh(ornBandGeo, matGold);
  specialOrnBand.rotation.x = Math.PI / 2;
  const specialOrnLight = new THREE.PointLight('#ff5a7a', 2.4, 5.5, 1.5);
  specialOrnGroup.add(specialOrnMesh, specialOrnBand, specialOrnLight);

  const ornHitGeo = new THREE.SphereGeometry(0.75, 10, 8);
  const ornHitMat = new THREE.MeshBasicMaterial({ visible: false });
  disposables.push(ornHitGeo, ornHitMat);
  const specialOrnHitMesh = new THREE.Mesh(ornHitGeo, ornHitMat);
  specialOrnHitMesh.name = 'SpecialOrnamentHitCollider';
  specialOrnGroup.add(specialOrnHitMesh);

  // =========================================================================
  // 4. HIDDEN FOREST-EDGE MYSTERY GIFT (Glowing Emerald Keepsake Box)
  // =========================================================================
  const hiddenGiftGroup = new THREE.Group();
  const hgX = 9.2;
  const hgZ = -3.8;
  const hgY = getTerrainHeight(hgX, hgZ);
  hiddenGiftGroup.position.set(hgX, hgY, hgZ);
  hiddenGiftGroup.rotation.y = -0.55;
  group.add(hiddenGiftGroup);

  const hgBoxGeo = new THREE.BoxGeometry(0.95, 0.85, 0.95);
  const hgRibA = new THREE.BoxGeometry(0.99, 0.88, 0.14);
  const hgRibB = new THREE.BoxGeometry(0.14, 0.88, 0.99);
  const hgMat = new THREE.MeshPhysicalMaterial({
    color: '#0a7a54',
    metalness: 0.35,
    roughness: 0.22,
    clearcoat: 1.0,
    emissive: '#064d35',
    emissiveIntensity: 0.55
  });
  disposables.push(hgBoxGeo, hgRibA, hgRibB, hgMat);

  const hgBox = new THREE.Mesh(hgBoxGeo, hgMat);
  hgBox.position.y = 0.42;
  const hgRA = new THREE.Mesh(hgRibA, matGold);
  hgRA.position.y = 0.42;
  const hgRB = new THREE.Mesh(hgRibB, matGold);
  hgRB.position.y = 0.42;
  const hgLight = new THREE.PointLight('#28f0b4', 2.0, 6.5, 1.6);
  hgLight.position.y = 0.95;
  hiddenGiftGroup.add(hgBox, hgRA, hgRB, hgLight);

  const hgHitGeo = new THREE.SphereGeometry(1.15, 10, 8);
  const hgHitMat = new THREE.MeshBasicMaterial({ visible: false });
  disposables.push(hgHitGeo, hgHitMat);
  const hiddenGiftHitMesh = new THREE.Mesh(hgHitGeo, hgHitMat);
  hiddenGiftHitMesh.position.y = 0.5;
  hiddenGiftHitMesh.name = 'HiddenGiftHitCollider';
  hiddenGiftGroup.add(hiddenGiftHitMesh);

  return {
    group,
    envelopeHitMesh,
    snowGlobeHitMesh,
    specialOrnHitMesh,
    hiddenGiftHitMesh,
    getEnvelopeWorldPos: () => envelopeGroup.getWorldPosition(new THREE.Vector3()),
    getSnowGlobeWorldPos: () => globeGroup.getWorldPosition(new THREE.Vector3()),
    getSpecialOrnWorldPos: () => specialOrnGroup.getWorldPosition(new THREE.Vector3()),
    getHiddenGiftWorldPos: () => hiddenGiftGroup.getWorldPosition(new THREE.Vector3()),
    update(elapsed, reducedMotion) {
      const t = reducedMotion ? elapsed * 0.25 : elapsed;

      // Gentle inviting hover for the floating Dear Santa envelope
      envelopeGroup.position.y = envBaseY + Math.sin(t * 1.65) * 0.22;
      envelopeGroup.rotation.y = 0.42 + Math.sin(t * 0.75) * 0.16;

      // Subtle crystalline shimmer on the Snow Globe & Enchanted Ornament
      miniStar.rotation.y = t * 1.4;
      ornMat.emissiveIntensity = 0.5 + Math.sin(t * 2.8) * 0.28;
      specialOrnGroup.rotation.y = t * 0.6;
      hgLight.intensity = 1.6 + Math.sin(t * 2.2) * 0.55;
    },
    dispose() {
      disposables.forEach((d) => d.dispose());
    }
  };
}
