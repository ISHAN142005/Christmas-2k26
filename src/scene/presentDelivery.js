import * as THREE from 'three';
import gsap from 'gsap';
import { getTerrainHeight } from './environment.js';

/**
 * Helper to construct a high-detail sculpted 3D luxury Christmas gift box
 * with articulated lid, cross-ribbons, multi-loop sculptural bow, and inner golden glow beam.
 */
function buildDetailedGiftMesh({ boxColor, ribbonColor, scale = 1.0, disposables }) {
  const root = new THREE.Group();

  const boxMat = new THREE.MeshPhysicalMaterial({
    color: boxColor,
    metalness: 0.28,
    roughness: 0.24,
    clearcoat: 1.0,
    clearcoatRoughness: 0.14,
    emissive: new THREE.Color(boxColor).multiplyScalar(0.24),
    emissiveIntensity: 0.55
  });
  const ribMat = new THREE.MeshStandardMaterial({
    color: ribbonColor,
    metalness: 0.92,
    roughness: 0.18,
    emissive: '#7a5214',
    emissiveIntensity: 0.35
  });
  const innerGlowMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uOpacity: { value: 0.0 }
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vNormal = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        if (uOpacity <= 0.004) discard;
        // Silky volumetric feathering at top, base, and cone edges (zero hard geometry edges!)
        float facing = pow(abs(dot(normalize(vNormal), normalize(vViewDir))), 1.6);
        float verticalFade = smoothstep(0.0, 0.25, vUv.y) * pow(1.0 - smoothstep(0.15, 1.0, vUv.y), 1.6);
        float alpha = facing * verticalFade * uOpacity;
        vec3 col = mix(vec3(1.0, 0.78, 0.36), vec3(1.0, 0.96, 0.84), 1.0 - vUv.y);
        gl_FragColor = vec4(col * 1.35, alpha);
      }
    `
  });
  disposables.push(boxMat, ribMat, innerGlowMat);

  // Lower gift box body
  const bodyGeo = new THREE.BoxGeometry(1.16, 0.92, 1.16);
  const bodyRibA = new THREE.BoxGeometry(1.2, 0.94, 0.18);
  const bodyRibB = new THREE.BoxGeometry(0.18, 0.94, 1.2);
  disposables.push(bodyGeo, bodyRibA, bodyRibB);

  const body = new THREE.Mesh(bodyGeo, boxMat);
  body.position.y = 0.46;
  const rA = new THREE.Mesh(bodyRibA, ribMat);
  rA.position.y = 0.46;
  const rB = new THREE.Mesh(bodyRibB, ribMat);
  rB.position.y = 0.46;
  root.add(body, rA, rB);

  // Articulated Lid Group (hinged cleanly at rear top edge so it pivots open dramatically!)
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.94, -0.62);
  root.add(lidPivot);

  const lidGeo = new THREE.BoxGeometry(1.26, 0.24, 1.26);
  const lidRibA = new THREE.BoxGeometry(1.3, 0.26, 0.19);
  const lidRibB = new THREE.BoxGeometry(0.19, 0.26, 1.3);
  disposables.push(lidGeo, lidRibA, lidRibB);

  const lidMesh = new THREE.Mesh(lidGeo, boxMat);
  lidMesh.position.set(0, 0.08, 0.62);
  const lrA = new THREE.Mesh(lidRibA, ribMat);
  lrA.position.set(0, 0.08, 0.62);
  const lrB = new THREE.Mesh(lidRibB, ribMat);
  lrB.position.set(0, 0.08, 0.62);
  lidPivot.add(lidMesh, lrA, lrB);

  // Sculptural Multi-Loop Luxury Ribbon Bow (separable so it loosens & lifts during opening!)
  const bowGroup = new THREE.Group();
  bowGroup.position.set(0, 0.24, 0.62);
  lidPivot.add(bowGroup);

  const loopGeo = new THREE.TorusGeometry(0.24, 0.055, 10, 24);
  loopGeo.scale(1.25, 0.72, 0.65);
  const knotGeo = new THREE.SphereGeometry(0.1, 10, 8);
  disposables.push(loopGeo, knotGeo);

  for (let i = 0; i < 4; i++) {
    const loop = new THREE.Mesh(loopGeo, ribMat);
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    loop.position.set(Math.cos(a) * 0.19, 0.09, Math.sin(a) * 0.19);
    loop.rotation.y = -a;
    loop.rotation.z = 0.38;
    bowGroup.add(loop);
  }
  const knot = new THREE.Mesh(knotGeo, ribMat);
  knot.position.y = 0.07;
  bowGroup.add(knot);

  // Volumetric upward golden light shaft emerging from inside when opened
  const beamGeo = new THREE.ConeGeometry(1.45, 5.2, 24, 1, true);
  beamGeo.rotateX(Math.PI); // Wide top, narrow glowing core inside box
  beamGeo.translate(0, 2.75, 0);
  disposables.push(beamGeo);
  const lightBeam = new THREE.Mesh(beamGeo, innerGlowMat);
  root.add(lightBeam);

  const innerLight = new THREE.PointLight('#ffd87a', 0, 16, 1.4);
  innerLight.position.set(0, 0.85, 0);
  root.add(innerLight);

  root.scale.setScalar(scale);

  return {
    root,
    boxMat,
    ribMat,
    lidPivot,
    bowGroup,
    innerGlowMat,
    innerLight
  };
}

const DELIVERY_SURPRISES = [
  {
    color: '#a31228',
    ribbon: '#f2c978',
    title: 'A Crimson Starlight Keepsake',
    message: 'Santa left a spark of wonder for you — may your heart stay warm all winter long.'
  },
  {
    color: '#0c5e42',
    ribbon: '#ffe099',
    title: 'An Emerald Alpine Blessing',
    message: 'Inside this velvet box: quiet joy, bright mornings, and unforgettable moments in 2K26.'
  },
  {
    color: '#173669',
    ribbon: '#f5ce7d',
    title: 'A Midnight Northern Light Wish',
    message: 'May every dream you carry beneath the winter stars unfold into something extraordinary.'
  }
];

/**
 * PRIORITY 2 & 6:
 * 1. Santa's Falling Sky Delivery Present (drops from sleigh, lands with glow, opens on click)
 * 2. The Giant Floating Christmas Gift Attraction (hovering monumental luxury present)
 */
export function createPresentDeliverySystem(quality) {
  const group = new THREE.Group();
  group.name = 'PresentDeliverySystem';

  const disposables = [];

  // =========================================================================
  // 1. SANTA'S FALLING SKY PRESENT
  // =========================================================================
  const deliveryGift = buildDetailedGiftMesh({
    boxColor: DELIVERY_SURPRISES[0].color,
    ribbonColor: DELIVERY_SURPRISES[0].ribbon,
    scale: 1.18,
    disposables
  });
  deliveryGift.root.visible = false;
  group.add(deliveryGift.root);

  // Glowing golden snow landing ring beneath the landed gift
  const haloGeo = new THREE.RingGeometry(0.65, 2.1, 32);
  haloGeo.rotateX(-Math.PI / 2);
  const haloMat = new THREE.MeshBasicMaterial({
    color: '#ffd87a',
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  disposables.push(haloGeo, haloMat);
  const landingHalo = new THREE.Mesh(haloGeo, haloMat);
  landingHalo.visible = false;
  group.add(landingHalo);

  // Invisible generous click target for the landed present
  const delHitGeo = new THREE.SphereGeometry(1.7, 10, 8);
  const delHitMat = new THREE.MeshBasicMaterial({ visible: false });
  disposables.push(delHitGeo, delHitMat);
  const deliveryHitMesh = new THREE.Mesh(delHitGeo, delHitMat);
  deliveryHitMesh.position.set(0, 0.7, 0);
  deliveryHitMesh.name = 'DeliveryGiftHitCollider';
  deliveryGift.root.add(deliveryHitMesh);

  let deliveryState = 'hidden'; // 'hidden' | 'falling' | 'landed' | 'opening' | 'opened'
  let deliveryVariantIdx = 0;
  let deliveryTween = null;

  function dropPresentFrom(startPos, { onLanded } = {}) {
    if (deliveryTween) deliveryTween.kill();

    const variant = DELIVERY_SURPRISES[deliveryVariantIdx % DELIVERY_SURPRISES.length];
    deliveryVariantIdx += 1;

    deliveryGift.boxMat.color.set(variant.color);
    deliveryGift.boxMat.emissive.set(variant.color).multiplyScalar(0.24);
    deliveryGift.ribMat.color.set(variant.ribbon);

    // Reset lid & bow cleanly
    deliveryGift.lidPivot.rotation.set(0, 0, 0);
    deliveryGift.lidPivot.position.set(0, 0.94, -0.62);
    deliveryGift.bowGroup.position.set(0, 0.24, 0.62);
    deliveryGift.bowGroup.scale.setScalar(1);
    deliveryGift.innerGlowMat.uniforms.uOpacity.value = 0;
    deliveryGift.innerLight.intensity = 0;

    // Pick a pristine snowy landing spot in front-right of the Hero Tree clearly visible from Hero view!
    const landX = 5.4 + (Math.random() - 0.5) * 1.4;
    const landZ = 6.2 + (Math.random() - 0.5) * 1.2;
    const landY = getTerrainHeight(landX, landZ) + 0.04;

    const origin = startPos ? startPos.clone() : new THREE.Vector3(4.5, 19.5, 6.0);
    deliveryGift.root.position.copy(origin);
    deliveryGift.root.rotation.set(0.3, 0, 0.2);
    deliveryGift.root.visible = true;
    deliveryState = 'falling';

    landingHalo.position.set(landX, landY + 0.08, landZ);
    landingHalo.visible = true;
    haloMat.opacity = 0;

    const proxy = {
      x: origin.x,
      y: origin.y,
      z: origin.z,
      rx: 0.35,
      ry: 0,
      rz: 0.22
    };

    deliveryTween = gsap.to(proxy, {
      x: landX,
      y: landY,
      z: landZ,
      rx: 0,
      ry: Math.PI * 2.2,
      rz: 0,
      duration: 3.1,
      ease: 'power2.out',
      onUpdate: () => {
        deliveryGift.root.position.set(proxy.x, proxy.y, proxy.z);
        deliveryGift.root.rotation.set(proxy.rx, proxy.ry, proxy.rz);
      },
      onComplete: () => {
        deliveryState = 'landed';
        deliveryGift.innerLight.intensity = 2.6;
        gsap.to(haloMat, { opacity: 0.55, duration: 0.6, ease: 'power2.out' });
        if (onLanded) onLanded(new THREE.Vector3(landX, landY + 0.7, landZ), variant);
      }
    });
  }

  function openDeliveryPresent({ onOpened } = {}) {
    if (deliveryState !== 'landed') return null;
    deliveryState = 'opening';
    const variant =
      DELIVERY_SURPRISES[(deliveryVariantIdx - 1 + DELIVERY_SURPRISES.length) % DELIVERY_SURPRISES.length];

    const tl = gsap.timeline({
      onComplete: () => {
        deliveryState = 'opened';
        if (onOpened) onOpened(variant, deliveryGift.root.position.clone());
      }
    });

    // 1. Bow & ribbon loosen and lift off magically
    tl.to(deliveryGift.bowGroup.position, { y: 0.75, duration: 0.55, ease: 'back.out(1.6)' }, 0);
    tl.to(deliveryGift.bowGroup.scale, { x: 1.18, y: 1.18, z: 1.18, duration: 0.55 }, 0);

    // 2. Lid swings smoothly open & golden volumetric light erupts skyward
    tl.to(deliveryGift.lidPivot.rotation, { x: -1.92, duration: 0.9, ease: 'power3.out' }, 0.32);
    tl.to(deliveryGift.innerGlowMat.uniforms.uOpacity, { value: 0.72, duration: 0.7, ease: 'power2.out' }, 0.42);
    tl.to(deliveryGift.innerLight, { intensity: 11.5, duration: 0.75, ease: 'power2.out' }, 0.42);

    // 3. Soft golden beam settles gracefully
    tl.to(deliveryGift.innerGlowMat.uniforms.uOpacity, { value: 0.22, duration: 2.2, ease: 'sine.inOut' }, 2.4);
    tl.to(haloMat, { opacity: 0.2, duration: 2.0 }, 2.4);

    return variant;
  }

  // =========================================================================
  // 2. THE GIANT FLOATING CHRISTMAS GIFT (Monumental Special Attraction)
  // =========================================================================
  const giantGift = buildDetailedGiftMesh({
    boxColor: '#a61026',
    ribbonColor: '#f5cc74',
    scale: 2.35,
    disposables
  });
  giantGift.root.position.set(0, 7.6, 10.5);
  giantGift.root.visible = false;
  group.add(giantGift.root);

  const giantHitGeo = new THREE.SphereGeometry(1.4, 12, 10);
  const giantHitMat = new THREE.MeshBasicMaterial({ visible: false });
  disposables.push(giantHitGeo, giantHitMat);
  const giantHitMesh = new THREE.Mesh(giantHitGeo, giantHitMat);
  giantHitMesh.position.set(0, 0.65, 0);
  giantHitMesh.name = 'GiantGiftHitCollider';
  giantGift.root.add(giantHitMesh);

  let giantActive = false;
  let giantOpened = false;
  let giantTween = null;

  function showGiantGift() {
    if (giantTween) giantTween.kill();
    giantActive = true;
    giantOpened = false;

    giantGift.lidPivot.rotation.set(0, 0, 0);
    giantGift.bowGroup.position.set(0, 0.24, 0.62);
    giantGift.bowGroup.scale.setScalar(1);
    giantGift.innerGlowMat.uniforms.uOpacity.value = 0;
    giantGift.innerLight.intensity = 3.2;

    giantGift.root.visible = true;
    giantGift.root.scale.setScalar(0.01);
    giantGift.root.position.set(0, 6.2, 11.2);
    giantTween = gsap.to(giantGift.root.scale, {
      x: 2.35,
      y: 2.35,
      z: 2.35,
      duration: 1.05,
      ease: 'back.out(1.35)'
    });
  }

  function hideGiantGift() {
    if (giantTween) giantTween.kill();
    giantActive = false;
    giantOpened = false;
    gsap.to(giantGift.root.scale, {
      x: 0.001,
      y: 0.001,
      z: 0.001,
      duration: 0.5,
      ease: 'power2.in',
      onComplete: () => {
        giantGift.root.visible = false;
      }
    });
  }

  function openGiantGift({ onReveal } = {}) {
    if (!giantActive || giantOpened) return;
    giantOpened = true;

    const tl = gsap.timeline({
      onComplete: () => {
        if (onReveal) onReveal();
      }
    });
    tl.to(giantGift.bowGroup.position, { y: 0.85, duration: 0.6, ease: 'back.out(1.5)' }, 0);
    tl.to(giantGift.lidPivot.rotation, { x: -2.05, duration: 0.95, ease: 'power3.out' }, 0.35);
    tl.to(giantGift.innerGlowMat.uniforms.uOpacity, { value: 0.85, duration: 0.75 }, 0.45);
    tl.to(giantGift.innerLight, { intensity: 16.0, duration: 0.8 }, 0.45);
  }

  return {
    group,
    deliveryHitMesh,
    giantHitMesh,
    dropPresentFrom,
    openDeliveryPresent,
    showGiantGift,
    hideGiantGift,
    openGiantGift,
    setCinemaGiftState({
      visible = true,
      scale = 2.25,
      x = 0,
      y = 6.4,
      z = 12.2,
      rotY = 0,
      bowLift = 0,
      lidAngle = 0,
      glowOpacity = 0,
      lightIntensity = 2.8
    } = {}) {
      if (giantTween) {
        giantTween.kill();
        giantTween = null;
      }
      giantActive = false; // Hand off full control to cinema timeline
      giantGift.root.visible = visible;
      giantGift.root.scale.setScalar(Math.max(0.001, scale));
      giantGift.root.position.set(x, y, z);
      giantGift.root.rotation.set(0, rotY, 0);
      giantGift.bowGroup.position.set(0, 0.24 + bowLift, 0.62);
      giantGift.bowGroup.scale.setScalar(1 + bowLift * 0.24);
      giantGift.lidPivot.rotation.set(lidAngle, 0, 0);
      giantGift.innerGlowMat.uniforms.uOpacity.value = glowOpacity;
      giantGift.innerLight.intensity = lightIntensity;
    },
    isDeliveryClickable: () => deliveryState === 'landed',
    isGiantGiftActive: () => giantActive,
    getDeliveryPosition: () => deliveryGift.root.position.clone(),
    update(elapsed, reducedMotion) {
      const t = reducedMotion ? elapsed * 0.25 : elapsed;

      if (deliveryState === 'landed') {
        // Gentle inviting sparkle shimmer on the landed snow present
        deliveryGift.innerLight.intensity = 2.2 + Math.sin(t * 3.2) * 0.65;
        landingHalo.rotation.z = t * 0.3;
        const s = 1.0 + Math.sin(t * 2.4) * 0.06;
        landingHalo.scale.setScalar(s);
      }

      if (giantActive && giantGift.root.visible) {
        giantGift.root.position.y = 6.3 + Math.sin(t * 1.4) * 0.38;
        if (!reducedMotion) {
          giantGift.root.rotation.y += 0.007;
        }
      }
    },
    dispose() {
      if (deliveryTween) deliveryTween.kill();
      if (giantTween) giantTween.kill();
      disposables.forEach((d) => d.dispose());
    }
  };
}
