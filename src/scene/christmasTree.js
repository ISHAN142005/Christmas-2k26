import * as THREE from 'three';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Helper to merge BufferGeometries that carry position, normal, and optional custom attributes.
 */
function mergeAttrGeometries(geos, extraAttrs = []) {
  let totalVerts = 0;
  let totalIndices = 0;
  for (const g of geos) {
    totalVerts += g.attributes.position.count;
    totalIndices += g.index ? g.index.count : g.attributes.position.count;
  }

  const pos = new Float32Array(totalVerts * 3);
  const norm = new Float32Array(totalVerts * 3);
  const extras = {};
  for (const attr of extraAttrs) {
    extras[attr.name] = new Float32Array(totalVerts * attr.itemSize);
  }
  const indices = new Uint32Array(totalIndices);

  let vOff = 0;
  let iOff = 0;
  for (const g of geos) {
    const p = g.attributes.position;
    const n = g.attributes.normal;
    pos.set(p.array, vOff * 3);
    norm.set(n.array, vOff * 3);
    for (const attr of extraAttrs) {
      extras[attr.name].set(g.attributes[attr.name].array, vOff * attr.itemSize);
    }
    if (g.index) {
      const idx = g.index.array;
      for (let i = 0; i < idx.length; i++) indices[iOff + i] = idx[i] + vOff;
      iOff += idx.length;
    } else {
      for (let i = 0; i < p.count; i++) indices[iOff + i] = i + vOff;
      iOff += p.count;
    }
    vOff += p.count;
    g.dispose();
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
  for (const attr of extraAttrs) {
    out.setAttribute(attr.name, new THREE.BufferAttribute(extras[attr.name], attr.itemSize));
  }
  out.setIndex(new THREE.BufferAttribute(indices, 1));
  return out;
}

/**
 * Builds a richly sculpted 3D evergreen pine bough cluster:
 * 7 fanned, arching needle sub-sprays extending outward along +Z with natural droop
 * and baked tip-to-base AO / snow-receptivity attributes (`aTip`).
 */
function createSculptedPineBoughGeometry() {
  const parts = [];

  // Central spine + fanned side sprigs to give real layered conifer silhouette
  const sprigs = [
    // [offsetX, offsetY, offsetZ, length, width, thickness, yaw, pitch, tipBias]
    [0.0, 0.02, 0.0, 1.38, 0.44, 0.24, 0.0, 0.06, 0.85],
    [-0.18, 0.0, 0.16, 1.12, 0.36, 0.2, 0.44, 0.1, 0.78],
    [0.18, 0.0, 0.16, 1.12, 0.36, 0.2, -0.44, 0.1, 0.78],
    [-0.3, -0.04, 0.42, 0.86, 0.3, 0.17, 0.68, 0.14, 0.92],
    [0.3, -0.04, 0.42, 0.86, 0.3, 0.17, -0.68, 0.14, 0.92],
    [0.0, 0.1, 0.36, 0.96, 0.34, 0.2, 0.0, -0.1, 1.0],
    [-0.12, 0.07, 0.68, 0.68, 0.26, 0.15, 0.26, 0.02, 1.0],
    [0.12, 0.07, 0.68, 0.68, 0.26, 0.15, -0.26, 0.02, 1.0]
  ];

  for (const [ox, oy, oz, len, w, th, yaw, pitch, tipBias] of sprigs) {
    // Sculpted 5-sided tapered needle frond extending from z=0 to z=len
    const g = new THREE.ConeGeometry(1.0, len, 5, 3);
    // Orient cone so tip points along +Z
    g.rotateX(Math.PI * 0.5);
    g.translate(0, 0, len * 0.5);

    const pos = g.attributes.position;
    const tipAttr = new Float32Array(pos.count);

    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);
      const t = THREE.MathUtils.clamp(z / len, 0, 1);

      // Flatten into lush pine spray profile + gentle natural arch & tip sweep up
      const arch = Math.sin(t * Math.PI) * 0.11 - t * t * 0.13 + Math.pow(t, 3.0) * 0.06;
      const flutter = 1.0 + 0.16 * Math.sin(t * 14.0 + x * 4.0);
      x *= w * flutter;
      y = y * th + arch;

      pos.setXYZ(i, x, y, z);
      tipAttr[i] = THREE.MathUtils.clamp(t * tipBias, 0, 1);
    }

    g.setAttribute('aTip', new THREE.BufferAttribute(tipAttr, 1));
    g.rotateX(pitch);
    g.rotateY(yaw);
    g.translate(ox, oy, oz);
    g.computeVertexNormals();
    parts.push(g);
  }

  return mergeAttrGeometries(parts, [{ name: 'aTip', itemSize: 1 }]);
}

/**
 * Builds a luxury bauble sphere WITH a tiny metallic crown finial cap merged in 1 geometry.
 */
function createOrnamentBaubleGeometry() {
  const sphere = new THREE.SphereGeometry(0.16, 18, 14);
  const cap = new THREE.CylinderGeometry(0.036, 0.046, 0.055, 8);
  cap.translate(0, 0.175, 0);
  const ring = new THREE.TorusGeometry(0.026, 0.008, 6, 12);
  ring.translate(0, 0.21, 0);
  return mergeAttrGeometries([sphere, cap, ring]);
}

/**
 * Builds an elongated faceted crystal teardrop / icicle ornament.
 */
function createCrystalOrnamentGeometry() {
  const top = new THREE.ConeGeometry(0.075, 0.18, 6);
  top.translate(0, 0.09, 0);
  const bot = new THREE.ConeGeometry(0.075, 0.38, 6);
  bot.rotateX(Math.PI);
  bot.translate(0, -0.19, 0);
  return mergeAttrGeometries([top, bot]);
}

/**
 * Builds a flowing 3D twisted silk ribbon wrapping spirally around the Christmas tree.
 */
function createSpiralRibbonGeometry({
  baseY,
  height,
  baseRadius,
  turns,
  phaseOffset,
  width = 0.34,
  segments = 240
}) {
  const positions = [];
  const uvs = [];
  const indices = [];

  const center = new THREE.Vector3();
  const nextCenter = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const radial = new THREE.Vector3();
  const bitangent = new THREE.Vector3();

  function evalRibbonPoint(t, target) {
    const angle = t * Math.PI * 2 * turns + phaseOffset;
    // Draped radius hugs the outer silhouette with graceful scalloped swags
    const coneR = baseRadius * Math.pow(1.0 - t, 0.9) + 0.16;
    const swag = 1.0 + 0.055 * Math.sin(t * Math.PI * 2 * turns * 3.0);
    const r = coneR * swag;
    const y = baseY + t * (height - 0.55) - 0.12 * Math.abs(Math.sin(t * Math.PI * turns * 2.0)) * (1.0 - t);
    target.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
  }

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    evalRibbonPoint(t, center);
    evalRibbonPoint(Math.min(1, t + 0.002), nextCenter);

    tangent.subVectors(nextCenter, center).normalize();
    radial.set(center.x, 0, center.z).normalize();
    bitangent.crossVectors(tangent, radial).normalize();

    // Gently taper ribbon width near top of tree
    const halfW = width * 0.5 * (1.0 - t * 0.52);
    // Subtle graceful ribbon twist/billow
    const billow = Math.sin(t * 28.0 + phaseOffset) * 0.05;

    const pTop = center
      .clone()
      .addScaledVector(bitangent, halfW)
      .addScaledVector(radial, billow);
    const pBot = center
      .clone()
      .addScaledVector(bitangent, -halfW)
      .addScaledVector(radial, -billow);

    positions.push(pTop.x, pTop.y, pTop.z);
    positions.push(pBot.x, pBot.y, pBot.z);

    uvs.push(t, 1.0);
    uvs.push(t, 0.0);

    if (i < segments) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a sculptural 3D multi-faceted 8-point Bethlehem Star.
 */
function createFacetedStarGeometry(outerR, innerR, depth, spikes = 8) {
  const vertices = [];
  const total = spikes * 2;
  const ring = [];
  for (let i = 0; i < total; i++) {
    const a = (i / total) * Math.PI * 2 - Math.PI / 2;
    const isSpike = i % 2 === 0;
    const isMajor = i % 4 === 0;
    const r = isSpike ? (isMajor ? outerR : outerR * 0.68) : innerR;
    ring.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0));
  }
  const front = new THREE.Vector3(0, 0, depth);
  const back = new THREE.Vector3(0, 0, -depth);

  for (let i = 0; i < total; i++) {
    const curr = ring[i];
    const next = ring[(i + 1) % total];
    vertices.push(front.x, front.y, front.z, curr.x, curr.y, curr.z, next.x, next.y, next.z);
    vertices.push(back.x, back.y, back.z, next.x, next.y, next.z, curr.x, curr.y, curr.z);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * THE HERO — Architectural Hybrid 3D Christmas Tree & "THE CHRISTMAS EXPLOSION" VFX
 *
 * Remains an extraordinary, hyper-detailed snow-dusted emerald Christmas tree even with all
 * particle animations disabled, while enhanced by thousands of warm fairy lights, volumetric
 * star rays, and a breathtaking GPU cosmic explosion & reconstruction sequence.
 */
export function createChristmasTree(quality) {
  const group = new THREE.Group();
  group.name = 'HeroChristmasTree';

  // Physical tree sub-group (rotates & scales cleanly during explosion/reconstruction)
  const physicalTreeGroup = new THREE.Group();
  physicalTreeGroup.name = 'PhysicalChristmasTree';
  group.add(physicalTreeGroup);

  const rand = mulberry32(2026);
  const disposables = [];

  const BASE_Y = 0.65;
  const TREE_HEIGHT = 15.1;
  const BASE_RADIUS = 5.05;
  const STAR_BASE_Y = BASE_Y + TREE_HEIGHT + 0.62;

  const sharedState = {
    reveal: 1.0,        // Physical tree visibility / growth during opening
    lightsReveal: 0.0,  // Cascade of fairy lights & ribbon shimmer during Scene 4
    starReveal: 0.0,    // Crown star ignition
    explosion: 0.0,     // 0 = assembled solid tree, 1 = full cosmic spherical galaxy
    pulse: 0.0,         // Interactive golden illumination shockwave
    pulseY: 7.5,
    starBurst: 0.0,     // Special crown star supernova pulse
    pointer3D: new THREE.Vector3(0, -100, 0),
    pointerStrength: 0.0
  };

  // =========================================================================
  // 1. SCULPTED WOODEN TRUNK, INNER SHADOW CORE & LUXURY BASE GIFTS
  // =========================================================================
  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.56, 3.6, 12);
  const trunkMat = new THREE.MeshStandardMaterial({
    color: '#2c1e17',
    roughness: 0.94,
    metalness: 0.04
  });
  disposables.push(trunkGeo, trunkMat);
  const trunkMesh = new THREE.Mesh(trunkGeo, trunkMat);
  trunkMesh.position.y = BASE_Y + 1.5;
  physicalTreeGroup.add(trunkMesh);

  // Dark deep-spruce inner occlusion cone recessed inside boughs for lush dense foliage depth
  const coreGeo = new THREE.ConeGeometry(BASE_RADIUS * 0.54, TREE_HEIGHT * 0.9, 16, 8);
  const coreMat = new THREE.MeshStandardMaterial({
    color: '#06261a',
    roughness: 0.92,
    metalness: 0.02,
    emissive: '#041c12',
    emissiveIntensity: 0.45
  });
  disposables.push(coreGeo, coreMat);
  const coreMesh = new THREE.Mesh(coreGeo, coreMat);
  coreMesh.position.y = BASE_Y + TREE_HEIGHT * 0.49;
  physicalTreeGroup.add(coreMesh);

  // Curated luxury emerald, ivory & champagne-gold wrapped gifts nestled in the snow at the tree base
  const giftGroup = new THREE.Group();
  const giftBoxGeo = new THREE.BoxGeometry(1, 1, 1);
  const giftRibbonHGeo = new THREE.BoxGeometry(1.03, 1.03, 0.16);
  const giftRibbonVGeo = new THREE.BoxGeometry(0.16, 1.03, 1.03);
  const goldRibbonMat = new THREE.MeshStandardMaterial({
    color: '#e8bf6a',
    metalness: 0.88,
    roughness: 0.22,
    emissive: '#593d12',
    emissiveIntensity: 0.25
  });
  const giftPalette = ['#0d4232', '#6b1826', '#162848', '#d9ccb2', '#13523d'];
  const giftMats = giftPalette.map(
    (c) =>
      new THREE.MeshStandardMaterial({
        color: c,
        roughness: 0.45,
        metalness: 0.22
      })
  );
  disposables.push(giftBoxGeo, giftRibbonHGeo, giftRibbonVGeo, goldRibbonMat, ...giftMats);

  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + (rand() - 0.5) * 0.25;
    const r = 2.6 + rand() * 2.2;
    const w = 0.52 + rand() * 0.56;
    const h = 0.42 + rand() * 0.52;
    const d = 0.52 + rand() * 0.54;

    const gWrap = new THREE.Group();
    const box = new THREE.Mesh(giftBoxGeo, giftMats[i % giftMats.length]);
    const ribA = new THREE.Mesh(giftRibbonHGeo, goldRibbonMat);
    const ribB = new THREE.Mesh(giftRibbonVGeo, goldRibbonMat);
    gWrap.add(box, ribA, ribB);
    gWrap.scale.set(w, h, d);
    gWrap.position.set(Math.cos(a) * r, BASE_Y + h * 0.42 - 0.08, Math.sin(a) * r);
    gWrap.rotation.y = rand() * Math.PI;
    giftGroup.add(gWrap);
  }
  physicalTreeGroup.add(giftGroup);

  // =========================================================================
  // 2. LAYERED PROCEDURAL 3D EVERGREEN BOUGHS WITH SNOW ACCUMULATION
  // =========================================================================
  const boughGeo = createSculptedPineBoughGeometry();
  disposables.push(boughGeo);

  const boughUniforms = {
    uTime: { value: 0 },
    uLightsReveal: { value: 0 },
    uPulse: { value: 0 },
    uPulseY: { value: 7.5 }
  };

  const boughMat = new THREE.MeshStandardMaterial({
    color: '#0e4832',
    roughness: 0.72,
    metalness: 0.08,
    emissive: '#031710',
    emissiveIntensity: 0.22
  });

  // Inject custom shader snow-dusting on upper bough surfaces + warm inner tree light scatter!
  boughMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = boughUniforms.uTime;
    shader.uniforms.uLightsReveal = boughUniforms.uLightsReveal;
    shader.uniforms.uPulse = boughUniforms.uPulse;
    shader.uniforms.uPulseY = boughUniforms.uPulseY;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute float aTip;
        varying float vTip;
        varying vec3 vWorldPos;
        varying vec3 vWorldNormal;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vTip = aTip;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vec4 wp = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          wp = instanceMatrix * wp;
        #endif
        wp = modelMatrix * wp;
        vWorldPos = wp.xyz;
        vec3 wn = objectNormal;
        #ifdef USE_INSTANCING
          wn = mat3(instanceMatrix) * wn;
        #endif
        vWorldNormal = normalize(mat3(modelMatrix) * wn);`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        uniform float uLightsReveal;
        uniform float uPulse;
        uniform float uPulseY;
        varying float vTip;
        varying vec3 vWorldPos;
        varying vec3 vWorldNormal;`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        // Deep pine interior ambient occlusion -> rich velvety emerald outer tips
        float innerAO = mix(0.28, 1.05, smoothstep(0.0, 0.85, vTip));
        diffuseColor.rgb *= innerAO;

        // Delicate powdery moonlight snow resting subtly on upper pine needle tips
        vec3 wN = normalize(vWorldNormal);
        float snowUp = smoothstep(0.56, 0.90, wN.y) * smoothstep(0.42, 0.96, vTip);
        float snowPatch = 0.5 + 0.5 * sin(vWorldPos.x * 3.1 + vWorldPos.z * 2.7 + vWorldPos.y * 1.9);
        float snowMask = clamp(snowUp * (0.38 + 0.62 * snowPatch) * 0.42, 0.0, 0.42);
        vec3 snowTint = vec3(0.68, 0.80, 0.96);
        diffuseColor.rgb = mix(diffuseColor.rgb, snowTint, snowMask);`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        // Subtle warm candlelit depth glowing gently from deep inside the evergreen boughs
        float innerWarmth = (1.0 - vTip * 0.78) * uLightsReveal;
        float pulseBand = exp(-pow((vWorldPos.y - uPulseY) * 0.45, 2.0)) * uPulse;
        totalEmissiveRadiance += vec3(0.45, 0.28, 0.08) * innerWarmth * 0.16;
        totalEmissiveRadiance += vec3(0.01, 0.22, 0.14) * vTip * uLightsReveal * 0.12;
        totalEmissiveRadiance += vec3(1.0, 0.78, 0.38) * pulseBand * 0.72;`
      );
  };
  disposables.push(boughMat);

  const boughCount = quality.boughCount;
  const boughs = new THREE.InstancedMesh(boughGeo, boughMat, boughCount);
  const dummy = new THREE.Object3D();
  const boughColor = new THREE.Color();
  const boughAnchorPoints = []; // Remember exact branch tip locations for ornaments, crystals & explosion!

  const TIERS = 15;
  let bIdx = 0;

  // Distribute boughs across 15 dense, overlapping architectural evergreen tiers
  for (let tier = 0; tier < TIERS && bIdx < boughCount; tier++) {
    const tierNorm = tier / (TIERS - 1); // 0 at base -> 1 at top
    // Lower tiers get many full boughs; crown tiers taper smoothly
    const weight = Math.pow(1.0 - tierNorm * 0.74, 1.15);
    const tierTotalWeight = 7.4; // approximate sum across 15 tiers
    const countInTier = Math.max(
      7,
      Math.round((weight / tierTotalWeight) * boughCount)
    );

    const yBase = BASE_Y + 0.35 + tierNorm * (TREE_HEIGHT - 0.85);
    const tierRadius = BASE_RADIUS * Math.pow(1.0 - tierNorm * 0.94, 0.92);

    for (let j = 0; j < countInTier && bIdx < boughCount; j++) {
      const a = (j / countInTier) * Math.PI * 2 + tier * 0.618 * Math.PI * 2 + (rand() - 0.5) * 0.22;
      const layerOffset = (rand() - 0.5) * 0.45;
      const h = yBase + layerOffset * (1.0 - tierNorm * 0.6);

      // Anchor bough inside trunk/core and sweep outward to the silhouette radius
      const innerR = Math.max(0.08, tierRadius * (0.14 + rand() * 0.18));
      const boughLen = Math.max(0.55, (tierRadius - innerR) * (0.78 + rand() * 0.26));
      const boughWidth = (0.72 + rand() * 0.42) * (1.0 - tierNorm * 0.55);

      const bx = Math.cos(a) * innerR;
      const bz = Math.sin(a) * innerR;

      dummy.position.set(bx, h, bz);
      // Point +Z outward radially
      dummy.rotation.set(0, Math.atan2(Math.cos(a), Math.sin(a)), 0);
      // Lower boughs droop gracefully; upper crown boughs lift slightly upward
      const pitch = THREE.MathUtils.lerp(0.24, -0.34, tierNorm) + (rand() - 0.5) * 0.14;
      dummy.rotateX(pitch);
      dummy.rotateZ((rand() - 0.5) * 0.22);
      dummy.scale.set(boughWidth * 1.12, boughWidth * 1.06, boughLen * 0.92);
      dummy.updateMatrix();

      boughs.setMatrixAt(bIdx, dummy.matrix);

      // Rich Nordmann fir deep velvety emerald shade variation
      const hue = 0.435 + (rand() - 0.5) * 0.032;
      const sat = 0.68 + rand() * 0.18;
      const light = 0.11 + rand() * 0.07 + tierNorm * 0.03;
      boughColor.setHSL(hue, sat, light);
      boughs.setColorAt(bIdx, boughColor);

      // Record outer tip position for realistic hanging ornaments & explosion sampling
      const tipR = innerR + boughLen * 0.92;
      const tipY = h - Math.sin(pitch) * boughLen * 0.72;
      boughAnchorPoints.push({
        x: Math.cos(a) * tipR,
        y: tipY,
        z: Math.sin(a) * tipR,
        angle: a,
        hNorm: tierNorm,
        radius: tipR
      });

      bIdx++;
    }
  }

  // Fill any remaining instances as plush spire / fill sprays
  while (bIdx < boughCount) {
    const t = Math.pow(rand(), 0.75);
    const a = rand() * Math.PI * 2;
    const r = BASE_RADIUS * Math.pow(1.0 - t * 0.95, 0.92) * (0.28 + rand() * 0.45);
    const len = Math.max(0.45, BASE_RADIUS * Math.pow(1.0 - t * 0.95, 0.92) * 0.6);
    dummy.position.set(Math.cos(a) * r * 0.4, BASE_Y + 0.5 + t * (TREE_HEIGHT - 0.7), Math.sin(a) * r * 0.4);
    dummy.rotation.set(0, Math.atan2(Math.cos(a), Math.sin(a)), 0);
    dummy.rotateX(THREE.MathUtils.lerp(0.2, -0.38, t));
    dummy.scale.set(0.65 * (1 - t * 0.5), 0.65 * (1 - t * 0.5), len * 0.78);
    dummy.updateMatrix();
    boughs.setMatrixAt(bIdx, dummy.matrix);
    boughColor.setHSL(0.435, 0.62, 0.16 + rand() * 0.08);
    boughs.setColorAt(bIdx, boughColor);
    bIdx++;
  }

  boughs.instanceMatrix.needsUpdate = true;
  boughs.instanceColor.needsUpdate = true;
  physicalTreeGroup.add(boughs);

  // =========================================================================
  // 3. PHYSICAL 3D SPIRALLING GOLDEN SILK RIBBONS WITH FLOWING LIGHT SHADER
  // =========================================================================
  const ribbonUniforms = {
    uTime: { value: 0 },
    uLightsReveal: { value: 0 },
    uPulse: { value: 0 }
  };

  const ribbonMat = new THREE.MeshStandardMaterial({
    color: '#d9a446',
    metalness: 0.92,
    roughness: 0.24,
    side: THREE.DoubleSide,
    emissive: '#6e450d',
    emissiveIntensity: 0.18
  });

  ribbonMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = ribbonUniforms.uTime;
    shader.uniforms.uLightsReveal = ribbonUniforms.uLightsReveal;
    shader.uniforms.uPulse = ribbonUniforms.uPulse;

    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec2 vRibUv;`)
      .replace('#include <uv_vertex>', `#include <uv_vertex>\nvRibUv = uv;`);

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        uniform float uLightsReveal;
        uniform float uPulse;
        varying vec2 vRibUv;`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        // Refined brushed-gold silk shimmer gliding delicately along the golden ribbon
        float flow1 = pow(0.5 + 0.5 * sin(vRibUv.x * 26.0 - uTime * 2.2), 4.0);
        float flow2 = pow(0.5 + 0.5 * sin(vRibUv.x * 62.0 - uTime * 3.8), 6.0);
        float edgeTrim = smoothstep(0.36, 0.49, abs(vRibUv.y - 0.5));
        vec3 goldFlow = vec3(0.95, 0.72, 0.30) * (0.06 + flow1 * 0.28 + flow2 * 0.24 + edgeTrim * 0.24 + uPulse * 0.65);
        totalEmissiveRadiance += goldFlow * (0.2 + 0.8 * uLightsReveal);`
      );
  };
  disposables.push(ribbonMat);

  const ribbonGeoA = createSpiralRibbonGeometry({
    baseY: BASE_Y + 0.85,
    height: TREE_HEIGHT - 0.75,
    baseRadius: BASE_RADIUS + 0.04,
    turns: 5.0,
    phaseOffset: 0,
    width: 0.25
  });
  const ribbonGeoB = createSpiralRibbonGeometry({
    baseY: BASE_Y + 1.15,
    height: TREE_HEIGHT - 1.05,
    baseRadius: BASE_RADIUS + 0.0,
    turns: 4.6,
    phaseOffset: Math.PI,
    width: 0.14
  });
  disposables.push(ribbonGeoA, ribbonGeoB);

  const ribbonMeshA = new THREE.Mesh(ribbonGeoA, ribbonMat);
  const ribbonMeshB = new THREE.Mesh(ribbonGeoB, ribbonMat);
  physicalTreeGroup.add(ribbonMeshA, ribbonMeshB);

  // =========================================================================
  // 4. HUNDREDS OF LUXURY ILLUMINATED ORNAMENTS & CRYSTAL ICICLES
  // =========================================================================
  const ornamentGeo = createOrnamentBaubleGeometry();
  const ornamentMat = new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    metalness: 0.88,
    roughness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.1,
    emissive: '#3d2508',
    emissiveIntensity: 0.25
  });
  disposables.push(ornamentGeo, ornamentMat);

  const ornamentCount = quality.ornamentCount;
  const ornaments = new THREE.InstancedMesh(ornamentGeo, ornamentMat, ornamentCount);
  const ornamentData = [];

  // Curated luxury Parisian/atelier ornament palette
  const ornamentPalette = [
    new THREE.Color('#ffd67d'), // champagne gold
    new THREE.Color('#e5a94c'), // antique burnished gold
    new THREE.Color('#fff4db'), // luminous pearl ivory
    new THREE.Color('#0c8c64'), // deep jewel emerald
    new THREE.Color('#9e1b32'), // rich velvet crimson accent
    new THREE.Color('#bce6ff')  // frosted sapphire crystal
  ];

  const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < ornamentCount; i++) {
    // Place ornaments realistically nestled at outer bough tips
    const hNorm = 0.05 + Math.pow(i / ornamentCount, 0.86) * 0.88;
    const angle = i * GOLDEN_ANGLE * 2.15 + (rand() - 0.5) * 0.2;
    const coneR = BASE_RADIUS * Math.pow(1.0 - hNorm * 0.94, 0.92);
    const r = coneR * (0.86 + rand() * 0.18);
    const y = BASE_Y + 0.55 + hNorm * (TREE_HEIGHT - 0.95) - 0.14;

    const basePos = new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r);
    // Orbital cosmic position during THE CHRISTMAS EXPLOSION
    const orbitR = 7.5 + rand() * 11.5;
    const orbitPhi = Math.acos(2 * rand() - 1);
    const cloudPos = new THREE.Vector3(
      Math.sin(orbitPhi) * Math.cos(angle * 1.4) * orbitR,
      8.5 + Math.cos(orbitPhi) * orbitR * 0.62,
      Math.sin(orbitPhi) * Math.sin(angle * 1.4) * orbitR
    );

    const scale = (0.72 + rand() * 0.72) * (1.0 - hNorm * 0.32);

    // Weighted luxury palette (mostly gold & pearl, accented with emerald, crimson, ice)
    const roll = rand();
    let col;
    if (roll < 0.34) col = ornamentPalette[0];
    else if (roll < 0.54) col = ornamentPalette[1];
    else if (roll < 0.7) col = ornamentPalette[2];
    else if (roll < 0.84) col = ornamentPalette[3];
    else if (roll < 0.93) col = ornamentPalette[4];
    else col = ornamentPalette[5];

    ornaments.setColorAt(i, col);
    ornamentData.push({
      basePos,
      cloudPos,
      scale,
      hNorm,
      phase: rand() * Math.PI * 2,
      swayAmp: 0.03 + rand() * 0.04
    });
  }
  ornaments.instanceColor.needsUpdate = true;
  group.add(ornaments); // Added to root `group` so ornaments orbit dramatically during Explosion!

  // Faceted Hanging Crystal Teardrops / Icicles
  const crystalGeo = createCrystalOrnamentGeometry();
  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: '#e8f7ff',
    metalness: 0.35,
    roughness: 0.06,
    clearcoat: 1.0,
    emissive: '#76c7ff',
    emissiveIntensity: 0.38
  });
  disposables.push(crystalGeo, crystalMat);

  const crystalCount = quality.crystalCount;
  const crystals = new THREE.InstancedMesh(crystalGeo, crystalMat, crystalCount);
  const crystalData = [];

  for (let i = 0; i < crystalCount; i++) {
    const hNorm = 0.08 + (i / crystalCount) * 0.82;
    const angle = i * GOLDEN_ANGLE * 3.7 + 1.1;
    const r = BASE_RADIUS * Math.pow(1.0 - hNorm * 0.94, 0.92) * (0.94 + rand() * 0.14);
    const y = BASE_Y + 0.4 + hNorm * (TREE_HEIGHT - 1.0);
    const scale = (0.75 + rand() * 0.65) * (1.0 - hNorm * 0.25);
    crystalData.push({
      pos: new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r),
      scale,
      phase: rand() * Math.PI * 2
    });
  }
  physicalTreeGroup.add(crystals);

  // =========================================================================
  // 5. THOUSANDS OF WARM ORGANIC TWINKLING FAIRY LIGHTS
  // =========================================================================
  const fairyCount = quality.fairyLightCount;
  const flPos = new Float32Array(fairyCount * 3);
  const flCol = new Float32Array(fairyCount * 3);
  const flSize = new Float32Array(fairyCount);
  const flPhase = new Float32Array(fairyCount);
  const flHeight = new Float32Array(fairyCount);

  const cWarmBulb = new THREE.Color('#ffdb8e');
  const cIvoryBulb = new THREE.Color('#fff5e0');
  const cAmberBulb = new THREE.Color('#ffad4d');
  const cEmeraldSpark = new THREE.Color('#34f5bc');
  const cIceSpark = new THREE.Color('#a6e8ff');
  const tmpC = new THREE.Color();

  for (let i = 0; i < fairyCount; i++) {
    const hNorm = 1.0 - Math.pow(rand(), 0.72);
    const coneR = BASE_RADIUS * Math.pow(1.0 - hNorm * 0.95, 0.92);

    // 55% woven along graceful spiral light strands, 45% nestled across outer branch tips
    let angle;
    let r;
    if (i < fairyCount * 0.55) {
      angle = hNorm * Math.PI * 2 * 11.5 + (i % 3) * ((Math.PI * 2) / 3) + (rand() - 0.5) * 0.16;
      r = coneR * (0.88 + rand() * 0.16);
    } else {
      angle = rand() * Math.PI * 2;
      r = coneR * (0.68 + rand() * 0.36);
    }

    flPos[i * 3] = Math.cos(angle) * r;
    flPos[i * 3 + 1] = BASE_Y + 0.45 + hNorm * (TREE_HEIGHT - 0.55) + (rand() - 0.5) * 0.18;
    flPos[i * 3 + 2] = Math.sin(angle) * r;
    flHeight[i] = hNorm;

    const roll = rand();
    if (roll < 0.54) tmpC.copy(cWarmBulb);
    else if (roll < 0.78) tmpC.copy(cIvoryBulb);
    else if (roll < 0.9) tmpC.copy(cAmberBulb);
    else if (roll < 0.96) tmpC.copy(cIceSpark);
    else tmpC.copy(cEmeraldSpark);

    flCol[i * 3] = tmpC.r;
    flCol[i * 3 + 1] = tmpC.g;
    flCol[i * 3 + 2] = tmpC.b;

    flSize[i] = 1.55 + Math.pow(rand(), 2.2) * 2.55;
    flPhase[i] = rand() * Math.PI * 2;
  }

  const fairyGeo = new THREE.BufferGeometry();
  fairyGeo.setAttribute('position', new THREE.BufferAttribute(flPos, 3));
  fairyGeo.setAttribute('aColor', new THREE.BufferAttribute(flCol, 3));
  fairyGeo.setAttribute('aSize', new THREE.BufferAttribute(flSize, 1));
  fairyGeo.setAttribute('aPhase', new THREE.BufferAttribute(flPhase, 1));
  fairyGeo.setAttribute('aHeight', new THREE.BufferAttribute(flHeight, 1));
  disposables.push(fairyGeo);

  const fairyMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uLightsReveal: { value: 0 },
      uExplosion: { value: 0 },
      uPulse: { value: 0 },
      uPulseY: { value: 7.5 },
      uPointer3D: { value: new THREE.Vector3(0, -100, 0) },
      uPointerStrength: { value: 0 },
      uPixelRatio: { value: quality.pixelRatio }
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      attribute float aHeight;

      uniform float uTime;
      uniform float uLightsReveal;
      uniform float uExplosion;
      uniform float uPulse;
      uniform float uPulseY;
      uniform vec3 uPointer3D;
      uniform float uPointerStrength;
      uniform float uPixelRatio;

      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        vec3 pos = position;

        // Bottom-to-top cascading light activation during Scene 4 Grand Reveal
        float cascade = smoothstep(aHeight * 0.72, aHeight * 0.72 + 0.28, uLightsReveal);

        // Organic asynchronous incandescent twinkle (multi-harmonic, never mechanical)
        float t1 = sin(uTime * (1.3 + fract(aPhase) * 2.4) + aPhase * 6.2831);
        float t2 = sin(uTime * (2.7 + fract(aPhase * 3.1) * 1.9) + aPhase * 13.0);
        float twinkle = 0.62 + 0.38 * (t1 * 0.65 + t2 * 0.35);

        // Interactive hover shimmer & click illumination wave
        float pDist = distance(pos, uPointer3D);
        float hover = (1.0 - smoothstep(0.0, 3.4, pDist)) * uPointerStrength;
        float wave = exp(-pow((pos.y - uPulseY) * 0.48, 2.0)) * uPulse;
        float boost = clamp(wave * 1.1 + uPulse * 0.38 + hover * 0.95, 0.0, 1.8);

        // Fade tree fairy bulbs cleanly as the cosmic explosion takes over
        float explFade = 1.0 - smoothstep(0.08, 0.35, uExplosion);

        vColor = mix(aColor, vec3(1.0, 0.96, 0.85), clamp(boost * 0.6, 0.0, 0.85)) * (1.25 + boost * 0.9);
        vAlpha = cascade * explFade * (0.58 + 0.42 * twinkle);

        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = aSize * (0.85 + 0.3 * twinkle + boost * 0.45) * uPixelRatio * (24.0 / max(-mv.z, 1.4));
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        if (vAlpha <= 0.005) discard;
        vec2 uv = gl_PointCoord - vec2(0.5);
        float d = length(uv);
        if (d > 0.5) discard;

        // Incandescent filament core + subtle star cross glint + warm halo
        float core = exp(-d * d * 42.0);
        float spike = (exp(-abs(uv.y) * 28.0) * exp(-abs(uv.x) * 7.0)
                     + exp(-abs(uv.x) * 28.0) * exp(-abs(uv.y) * 7.0)) * 0.38;
        float halo = pow(smoothstep(0.5, 0.02, d), 2.3) * 0.45;
        float energy = core * 1.15 + spike + halo;

        gl_FragColor = vec4(vColor, clamp(energy * vAlpha, 0.0, 1.0));
      }
    `
  });
  disposables.push(fairyMat);

  const fairyPoints = new THREE.Points(fairyGeo, fairyMat);
  fairyPoints.frustumCulled = false;
  physicalTreeGroup.add(fairyPoints);

  // =========================================================================
  // 6. "THE CHRISTMAS EXPLOSION" — GPU COSMIC SPHERE & SWIRLING GALAXY SYSTEM
  // =========================================================================
  const explCount = quality.explosionParticles;
  const eTreePos = new Float32Array(explCount * 3);
  const eSpherePos = new Float32Array(explCount * 3);
  const eColors = new Float32Array(explCount * 3);
  const eSizes = new Float32Array(explCount);
  const ePhases = new Float32Array(explCount);
  const eRole = new Float32Array(explCount); // 0 = ambient halo / shell, 1 = cosmic swirl arm, 2 = star core rays

  const cGold = new THREE.Color('#ffd87a');
  const cRichGold = new THREE.Color('#ffb94c');
  const cEmerald = new THREE.Color('#19e6a8');
  const cDiamond = new THREE.Color('#fff9ed');
  const cIce = new THREE.Color('#8cdfff');

  for (let i = 0; i < explCount; i++) {
    // Sample origin precisely on the Christmas tree silhouette & boughs
    const hNorm = 1.0 - Math.pow(rand(), 0.75);
    const angle = rand() * Math.PI * 2;
    const coneR = BASE_RADIUS * Math.pow(1.0 - hNorm * 0.95, 0.92);
    const radBias = 0.5 + rand() * 0.55;
    const r = coneR * radBias;

    eTreePos[i * 3] = Math.cos(angle) * r;
    eTreePos[i * 3 + 1] = BASE_Y + 0.3 + hNorm * TREE_HEIGHT;
    eTreePos[i * 3 + 2] = Math.sin(angle) * r;

    // Cosmic spherical formation with elegant twin spiral galaxy ribbons + outer stardust shell
    const roleRoll = rand();
    let role = 0;
    let sx, sy, sz;

    if (roleRoll < 0.48) {
      // Massive spherical cosmic shell with golden-ratio latitude ribbons
      role = 0;
      const phi = Math.acos(2 * rand() - 1);
      const theta = angle + phi * 2.4;
      const rad = 11.5 + Math.pow(rand(), 0.65) * 9.5;
      sx = Math.sin(phi) * Math.cos(theta) * rad;
      sy = 8.6 + Math.cos(phi) * rad * 0.78;
      sz = Math.sin(phi) * Math.sin(theta) * rad;
    } else if (roleRoll < 0.84) {
      // Twin elegant swirling galactic vortex arms sweeping through the cosmic sphere
      role = 1;
      const arm = i % 2;
      const t = rand();
      const spiralAngle = t * Math.PI * 4.5 + arm * Math.PI + (rand() - 0.5) * 0.45;
      const spiralRad = 2.4 + t * 17.5;
      const yWave = Math.sin(t * Math.PI * 2.0 + arm * Math.PI) * 5.2 + (rand() - 0.5) * 2.2;
      sx = Math.cos(spiralAngle) * spiralRad;
      sy = 8.6 + yWave;
      sz = Math.sin(spiralAngle) * spiralRad;
    } else {
      // Inner radiant star-burst halo surrounding the central Golden Star
      role = 2;
      const phi = Math.acos(2 * rand() - 1);
      const theta = rand() * Math.PI * 2;
      const rad = 1.6 + Math.pow(rand(), 1.4) * 6.5;
      sx = Math.sin(phi) * Math.cos(theta) * rad;
      sy = 8.6 + Math.cos(phi) * rad;
      sz = Math.sin(phi) * Math.sin(theta) * rad;
    }

    eSpherePos[i * 3] = sx;
    eSpherePos[i * 3 + 1] = Math.max(0.8, sy);
    eSpherePos[i * 3 + 2] = sz;
    eRole[i] = role;

    const cRoll = rand();
    if (role === 2 || cRoll < 0.46) tmpC.copy(cGold);
    else if (cRoll < 0.68) tmpC.copy(cRichGold);
    else if (cRoll < 0.82) tmpC.copy(cDiamond);
    else if (cRoll < 0.93) tmpC.copy(cEmerald);
    else tmpC.copy(cIce);

    eColors[i * 3] = tmpC.r;
    eColors[i * 3 + 1] = tmpC.g;
    eColors[i * 3 + 2] = tmpC.b;

    eSizes[i] = (role === 2 ? 2.4 : 1.5) + Math.pow(rand(), 2.2) * 3.1;
    ePhases[i] = rand() * Math.PI * 2;
  }

  const explGeo = new THREE.BufferGeometry();
  explGeo.setAttribute('position', new THREE.BufferAttribute(eTreePos, 3));
  explGeo.setAttribute('aSphere', new THREE.BufferAttribute(eSpherePos, 3));
  explGeo.setAttribute('aColor', new THREE.BufferAttribute(eColors, 3));
  explGeo.setAttribute('aSize', new THREE.BufferAttribute(eSizes, 1));
  explGeo.setAttribute('aPhase', new THREE.BufferAttribute(ePhases, 1));
  explGeo.setAttribute('aRole', new THREE.BufferAttribute(eRole, 1));
  disposables.push(explGeo);

  const explMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uLightsReveal: { value: 0 },
      uExplosion: { value: 0 },
      uPulse: { value: 0 },
      uPixelRatio: { value: quality.pixelRatio }
    },
    vertexShader: /* glsl */ `
      attribute vec3 aSphere;
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      attribute float aRole;

      uniform float uTime;
      uniform float uLightsReveal;
      uniform float uExplosion;
      uniform float uPulse;
      uniform float uPixelRatio;

      varying vec3 vColor;
      varying float vAlpha;

      mat2 rot2D(float a) {
        float s = sin(a);
        float c = cos(a);
        return mat2(c, -s, s, c);
      }

      void main() {
        // Staggered organic escape from branches
        float stagger = fract(aPhase * 3.7) * 0.22;
        float t = clamp((uExplosion - stagger * 0.5) / (1.0 - stagger * 0.5), 0.0, 1.0);
        float eased = t * t * (3.0 - 2.0 * t);

        // Ambient floating magical dust around the assembled tree (only ~12% visible when assembled!)
        bool isAmbientDust = fract(aPhase * 11.3) < 0.12;
        vec3 restPos = position;
        if (isAmbientDust) {
          float drift = uTime * 0.28 + aPhase * 6.28;
          restPos.x += cos(drift) * 0.95;
          restPos.y += mod(uTime * 0.42 + aPhase * 14.0, 15.0) * 0.14 - 0.5;
          restPos.z += sin(drift) * 0.95;
        }

        // Cosmic target rotates majestically in counter-swirling orbital streams
        vec3 target = aSphere;
        float orbitSpeed = aRole < 0.5 ? 0.22 : (aRole < 1.5 ? -0.34 : 0.45);
        target.xz = rot2D(uTime * orbitSpeed + aPhase * 0.3) * target.xz;
        target.y += sin(uTime * 0.85 + aPhase * 4.0) * 0.55;

        // Curved vortex trajectory during expansion & magnetic reconstruction!
        vec3 pos = mix(restPos, target, eased);
        float midSwirl = sin(eased * 3.14159) * (2.6 + aRole * 0.8);
        pos.xz = rot2D(midSwirl) * pos.xz;
        pos.y += sin(eased * 3.14159) * 1.4;

        float twinkle = 0.65 + 0.35 * sin(uTime * (2.1 + fract(aPhase) * 3.0) + aPhase * 9.0);
        float ambientAlpha = isAmbientDust ? (0.42 * uLightsReveal * (1.0 - eased)) : 0.0;
        float explAlpha = smoothstep(0.01, 0.18, uExplosion) * (0.72 + 0.28 * twinkle);

        vColor = mix(aColor, vec3(1.0, 0.95, 0.82), sin(eased * 3.14159) * 0.45) * (1.2 + uPulse * 0.6);
        vAlpha = max(ambientAlpha, explAlpha);

        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mv;
        float sz = aSize * (isAmbientDust && uExplosion < 0.02 ? 0.72 : (1.18 + eased * 0.65));
        gl_PointSize = sz * uPixelRatio * (27.0 / max(-mv.z, 1.5));
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        if (vAlpha <= 0.005) discard;
        vec2 uv = gl_PointCoord - vec2(0.5);
        float d = length(uv);
        if (d > 0.5) discard;
        float core = exp(-d * d * 32.0);
        float halo = pow(smoothstep(0.5, 0.02, d), 2.1) * 0.45;
        gl_FragColor = vec4(vColor * (1.1 + core * 0.6), (core * 0.95 + halo) * vAlpha);
      }
    `
  });
  disposables.push(explMat);

  const explosionPoints = new THREE.Points(explGeo, explMat);
  explosionPoints.frustumCulled = false;
  group.add(explosionPoints);

  // =========================================================================
  // 7. MAGNIFICENT GOLDEN CROWN STAR + VOLUMETRIC GOD RAYS
  // =========================================================================
  const starGroup = new THREE.Group();
  starGroup.position.set(0, STAR_BASE_Y, 0);
  group.add(starGroup);

  const starGeo = createFacetedStarGeometry(1.28, 0.28, 0.26, 8);
  const starMat = new THREE.MeshStandardMaterial({
    color: '#ffe49e',
    emissive: '#ffca5c',
    emissiveIntensity: 1.45,
    metalness: 0.92,
    roughness: 0.14
  });
  disposables.push(starGeo, starMat);

  const starFront = new THREE.Mesh(starGeo, starMat);
  const starCross = new THREE.Mesh(starGeo, starMat);
  starCross.rotation.y = Math.PI * 0.5;
  starCross.scale.setScalar(0.88);
  starGroup.add(starFront, starCross);

  // Filigree champagne orbital rings around the Crown Star
  const ringGeo = new THREE.TorusGeometry(1.06, 0.016, 10, 64);
  const ringMat = new THREE.MeshStandardMaterial({
    color: '#ffe399',
    emissive: '#ffd275',
    emissiveIntensity: 0.9,
    metalness: 0.94,
    roughness: 0.16,
    transparent: true,
    opacity: 0.78
  });
  disposables.push(ringGeo, ringMat);

  const starRingA = new THREE.Mesh(ringGeo, ringMat);
  starRingA.rotation.x = Math.PI * 0.36;
  const starRingB = new THREE.Mesh(ringGeo, ringMat);
  starRingB.rotation.y = Math.PI * 0.36;
  starRingB.scale.setScalar(1.26);
  starGroup.add(starRingA, starRingB);

  // Soft Volumetric Star Corona Billboard (zero hard edges!)
  const haloGeo = new THREE.PlaneGeometry(7.6, 7.6);
  const haloMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0 },
      uPulse: { value: 0 },
      uExplosion: { value: 0 }
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 mvCenter = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        mvCenter.xy += position.xy;
        gl_Position = projectionMatrix * mvCenter;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uIntensity;
      uniform float uPulse;
      uniform float uExplosion;
      varying vec2 vUv;
      void main() {
        vec2 uv = vUv - vec2(0.5);
        float d = length(uv);
        if (d > 0.5) discard;

        float edgeMask = pow(smoothstep(0.5, 0.04, d), 2.3);
        float angle = atan(uv.y, uv.x);
        float rays = pow(abs(cos(angle * 4.0 + uTime * 0.18)), 14.0) * 0.48
                   + pow(abs(cos(angle * 2.0)), 26.0) * 0.72;
        float core = exp(-d * d * 64.0) * 0.58;
        float glow = exp(-d * 9.5) * 0.36 + rays * exp(-d * 8.2) * 0.48;
        float shimmer = 0.93 + 0.07 * sin(uTime * 2.8);

        float amp = uIntensity * (1.0 + uPulse * 0.45 + uExplosion * 0.45);
        float total = (core + glow) * edgeMask * shimmer * amp;
        vec3 col = mix(vec3(1.0, 0.78, 0.38), vec3(1.0, 0.96, 0.85), clamp(core * 1.3, 0.0, 1.0));
        gl_FragColor = vec4(col, clamp(total, 0.0, 0.72));
      }
    `
  });
  disposables.push(haloGeo, haloMat);
  const starHalo = new THREE.Mesh(haloGeo, haloMat);
  starGroup.add(starHalo);

  // Subtle Volumetric God-Ray Light Cone descending from the Crown Star over the tree!
  const godRayGeo = new THREE.ConeGeometry(8.5, 18.5, 32, 1, true);
  godRayGeo.translate(0, -9.25, 0);
  const godRayMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0 },
      uPulse: { value: 0 }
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
      uniform float uTime;
      uniform float uIntensity;
      uniform float uPulse;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        // Soft edge fade at cylinder silhouette (no hard cone edge!)
        float facing = pow(abs(dot(normalize(vNormal), normalize(vViewDir))), 1.7);
        // Smooth vertical dissipation from crown apex down toward snowy base
        float vertical = smoothstep(0.0, 0.65, vUv.y) * (1.0 - smoothstep(0.88, 1.0, vUv.y));
        float streaks = 0.68 + 0.32 * sin(vUv.x * 37.699 + uTime * 0.45) * cos(vUv.x * 18.849 - uTime * 0.25);
        float alpha = facing * vertical * streaks * (0.075 + uPulse * 0.06) * uIntensity;
        if (alpha < 0.002) discard;
        vec3 col = mix(vec3(1.0, 0.80, 0.44), vec3(0.75, 0.94, 1.0), 0.18);
        gl_FragColor = vec4(col, alpha);
      }
    `
  });
  disposables.push(godRayGeo, godRayMat);
  const godRayMesh = new THREE.Mesh(godRayGeo, godRayMat);
  starGroup.add(godRayMesh);

  // =========================================================================
  // 8. CINEMATIC INTERNAL TREE LIGHTS (Warm Gold Key + Emerald Glow + Star)
  // =========================================================================
  const starLight = new THREE.PointLight('#ffd882', 0, 42, 1.35);
  starGroup.add(starLight);

  const warmMidLight = new THREE.PointLight('#ffc86b', 0, 32, 1.35);
  warmMidLight.position.set(0, 7.6, 2.6);
  group.add(warmMidLight);

  const warmBackLight = new THREE.PointLight('#ffb957', 0, 26, 1.4);
  warmBackLight.position.set(-2.2, 5.0, -2.5);
  group.add(warmBackLight);

  const emeraldLowerLight = new THREE.PointLight('#14e0a0', 0, 24, 1.5);
  emeraldLowerLight.position.set(2.0, 2.8, 1.8);
  group.add(emeraldLowerLight);

  // =========================================================================
  // 9. INVISIBLE RAYCAST HIT PROXIES (Tree Body + Dedicated Crown Star Target)
  // =========================================================================
  const hitGeo = new THREE.ConeGeometry(BASE_RADIUS * 1.06, TREE_HEIGHT + 0.6, 18, 1, false);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  disposables.push(hitGeo, hitMat);
  const hitMesh = new THREE.Mesh(hitGeo, hitMat);
  hitMesh.position.set(0, BASE_Y + TREE_HEIGHT * 0.5, 0);
  hitMesh.name = 'TreeHitCollider';
  group.add(hitMesh);

  const starHitGeo = new THREE.SphereGeometry(1.75, 12, 10);
  const starHitMat = new THREE.MeshBasicMaterial({ visible: false });
  disposables.push(starHitGeo, starHitMat);
  const starHitMesh = new THREE.Mesh(starHitGeo, starHitMat);
  starHitMesh.name = 'StarHitCollider';
  starGroup.add(starHitMesh);

  const interpPos = new THREE.Vector3();

  // Initialize crystal matrices once (they gently shimmer inside physicalTreeGroup)
  function updateCrystals(t) {
    for (let i = 0; i < crystalCount; i++) {
      const cd = crystalData[i];
      dummy.position.copy(cd.pos);
      dummy.rotation.set(
        Math.sin(t * 1.1 + cd.phase) * 0.08,
        t * 0.45 + cd.phase,
        Math.cos(t * 0.9 + cd.phase) * 0.08
      );
      dummy.scale.setScalar(cd.scale);
      dummy.updateMatrix();
      crystals.setMatrixAt(i, dummy.matrix);
    }
    crystals.instanceMatrix.needsUpdate = true;
  }
  updateCrystals(0);

  return {
    group,
    hitMesh,
    starHitMesh,
    starGroup,
    state: sharedState,
    setReveal(val) {
      sharedState.reveal = THREE.MathUtils.clamp(val, 0, 1);
    },
    setLightsReveal(val) {
      sharedState.lightsReveal = THREE.MathUtils.clamp(val, 0, 1);
      boughUniforms.uLightsReveal.value = sharedState.lightsReveal;
      ribbonUniforms.uLightsReveal.value = sharedState.lightsReveal;
      fairyMat.uniforms.uLightsReveal.value = sharedState.lightsReveal;
      explMat.uniforms.uLightsReveal.value = sharedState.lightsReveal;
    },
    setStarReveal(val) {
      sharedState.starReveal = THREE.MathUtils.clamp(val, 0, 1);
      haloMat.uniforms.uIntensity.value = sharedState.starReveal;
      godRayMat.uniforms.uIntensity.value = sharedState.starReveal;
    },
    setExplosion(val) {
      sharedState.explosion = THREE.MathUtils.clamp(val, 0, 1);
      fairyMat.uniforms.uExplosion.value = sharedState.explosion;
      explMat.uniforms.uExplosion.value = sharedState.explosion;
      haloMat.uniforms.uExplosion.value = sharedState.explosion;
    },
    triggerPulse(worldY = 7.5) {
      sharedState.pulse = 1.0;
      sharedState.pulseY = worldY;
    },
    triggerStarSupernova() {
      sharedState.starBurst = 1.0;
      sharedState.pulse = 1.0;
      sharedState.pulseY = STAR_BASE_Y;
    },
    setPointer(worldPos, strength) {
      sharedState.pointer3D.copy(worldPos);
      sharedState.pointerStrength = strength;
    },
    setPixelRatio(pr) {
      fairyMat.uniforms.uPixelRatio.value = pr;
      explMat.uniforms.uPixelRatio.value = pr;
    },
    update(elapsed, delta, reducedMotion) {
      const t = reducedMotion ? elapsed * 0.25 : elapsed;

      if (sharedState.pulse > 0.001) {
        sharedState.pulse = Math.max(0, sharedState.pulse - delta * 0.85);
        sharedState.pulseY += delta * 5.8;
      }
      if (sharedState.starBurst > 0.001) {
        sharedState.starBurst = Math.max(0, sharedState.starBurst - delta * 0.55);
      }

      const pulse = sharedState.pulse;
      const expl = sharedState.explosion;
      const lRev = sharedState.lightsReveal;
      const sRev = sharedState.starReveal;

      boughUniforms.uTime.value = t;
      boughUniforms.uPulse.value = pulse;
      boughUniforms.uPulseY.value = sharedState.pulseY;

      ribbonUniforms.uTime.value = t;
      ribbonUniforms.uPulse.value = pulse;

      fairyMat.uniforms.uTime.value = t;
      fairyMat.uniforms.uPulse.value = pulse;
      fairyMat.uniforms.uPulseY.value = sharedState.pulseY;
      fairyMat.uniforms.uPointer3D.value.copy(sharedState.pointer3D);
      fairyMat.uniforms.uPointerStrength.value = THREE.MathUtils.lerp(
        fairyMat.uniforms.uPointerStrength.value,
        sharedState.pointerStrength,
        Math.min(delta * 8, 1)
      );

      explMat.uniforms.uTime.value = t;
      explMat.uniforms.uPulse.value = pulse;

      haloMat.uniforms.uTime.value = t;
      haloMat.uniforms.uPulse.value = pulse + sharedState.starBurst * 1.4;
      godRayMat.uniforms.uTime.value = t;
      godRayMat.uniforms.uPulse.value = pulse + sharedState.starBurst * 1.6;

      // Graceful, almost imperceptible stately rotation of the tree (feels sculpted & real)
      if (!reducedMotion) {
        group.rotation.y += delta * 0.042;
      }

      // Physical tree smoothly phases down into golden stardust during THE CHRISTMAS EXPLOSION
      // and majestically reconstructs from base to crown when explosion returns to 0!
      const physVis = 1.0 - THREE.MathUtils.smoothstep(expl, 0.08, 0.42);
      physicalTreeGroup.visible = physVis > 0.004 && sharedState.reveal > 0.004;
      const sScale = Math.max(0.001, sharedState.reveal * (0.25 + 0.75 * physVis));
      physicalTreeGroup.scale.set(sScale, Math.max(0.001, sharedState.reveal * (0.1 + 0.9 * physVis)), sScale);

      // Crown Star: sits proudly at apex; descends slightly to the cosmic heart during Explosion!
      const cosmicCenterY = 8.6;
      const starTargetY = THREE.MathUtils.lerp(STAR_BASE_Y, cosmicCenterY, THREE.MathUtils.smoothstep(expl, 0.12, 0.85));
      starGroup.position.y = starTargetY + (reducedMotion ? 0 : Math.sin(t * 1.4) * 0.06);

      const starScale = Math.max(
        0.0001,
        sRev * (1.0 + expl * 0.48 + sharedState.starBurst * 0.28)
      );
      starGroup.scale.setScalar(starScale);
      starGroup.visible = sRev > 0.003;

      if (!reducedMotion) {
        starFront.rotation.y = t * 0.42;
        starCross.rotation.y = t * 0.42 + Math.PI * 0.5;
        starRingA.rotation.z = t * 0.38;
        starRingB.rotation.x = -t * 0.32;
      }

      // Dynamic lighting synced with intro reveal, twinkle, pulse & cosmic explosion
      starMat.emissiveIntensity = 0.92 + Math.sin(t * 2.2) * 0.12 + sharedState.starBurst * 1.3 + expl * 0.55;
      starLight.intensity = (4.8 + Math.sin(t * 2.3) * 0.45 + pulse * 5.0 + sharedState.starBurst * 9.0 + expl * 6.5) * sRev;
      warmMidLight.intensity = (5.2 + pulse * 5.5 + expl * 4.0) * (0.18 + 0.82 * lRev);
      warmBackLight.intensity = (3.4 + pulse * 3.0) * (0.15 + 0.85 * lRev) * (1.0 - expl * 0.4);
      emeraldLowerLight.intensity = (3.6 + pulse * 2.4) * (0.15 + 0.85 * lRev) * (1.0 - expl * 0.3);

      ornamentMat.emissiveIntensity = 0.22 + lRev * 0.24 + pulse * 0.65 + expl * 0.45;
      crystalMat.emissiveIntensity = 0.24 + lRev * 0.28 + pulse * 0.7;

      // Update hanging crystals gently
      if (!reducedMotion && physicalTreeGroup.visible) {
        updateCrystals(t);
      }

      // Update luxury baubles: subtle reflective sway on branches, orbiting like planets during Explosion!
      const orbitAngle = t * 0.25 * expl;
      const cosO = Math.cos(orbitAngle);
      const sinO = Math.sin(orbitAngle);

      for (let i = 0; i < ornamentCount; i++) {
        const od = ornamentData[i];
        if (expl > 0.001) {
          const eSmooth = THREE.MathUtils.smoothstep(expl, 0.0, 1.0);
          interpPos.lerpVectors(od.basePos, od.cloudPos, eSmooth);
          const rx = interpPos.x * cosO - interpPos.z * sinO;
          const rz = interpPos.x * sinO + interpPos.z * cosO;
          interpPos.x = rx;
          interpPos.z = rz;
          interpPos.y += Math.sin(t * 1.2 + od.phase) * 0.42 * eSmooth;
        } else {
          interpPos.copy(od.basePos);
        }

        dummy.position.copy(interpPos);
        dummy.rotation.set(
          Math.sin(t * 1.1 + od.phase) * od.swayAmp,
          t * 0.3 + od.phase,
          Math.cos(t * 0.9 + od.phase) * od.swayAmp
        );
        const s =
          od.scale *
          sharedState.reveal *
          (1.0 - expl * 0.22) *
          (1.0 + pulse * 0.14);
        dummy.scale.setScalar(Math.max(0.0001, s));
        dummy.updateMatrix();
        ornaments.setMatrixAt(i, dummy.matrix);
      }
      ornaments.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      disposables.forEach((d) => d.dispose());
    }
  };
}
