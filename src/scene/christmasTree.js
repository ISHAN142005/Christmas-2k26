import * as THREE from 'three';

/**
 * THE HERO — Procedural 3D Particle & Ornament Christmas Tree
 *
 * Composed of:
 * 1. Tiered conical foliage cloud (custom GLSL BufferGeometry Points)
 * 2. Twin spiralling champagne-gold & icy-white light ribbons
 * 3. Illuminated metallic/crystal ornaments (InstancedMesh)
 * 4. 4-point diamond star sparkles nestled in the boughs
 * 5. Procedural 3D faceted golden crown star + volumetric halo + orbital filigree
 * 6. Subtle luminous frost base & rising golden embers
 *
 * Supports:
 * - Opening assembly growth from base -> crown (`uAssembly`: 0..1)
 * - Cosmic Cloud expansion & reassembly (`uDisperse`: 0..1)
 * - Cursor proximity shimmer/ripple (`uPointer3D`)
 * - Click golden illumination shockwave (`uPulse`)
 */
export function createChristmasTree(quality) {
  const group = new THREE.Group();
  group.name = 'ChristmasTree';

  const TREE_HEIGHT = 13.6;
  const BASE_RADIUS = 4.45;
  const BASE_Y = 0.25;

  const disposables = [];
  const shaderMaterials = [];

  // Shared state uniforms updated every frame
  const sharedState = {
    assembly: 0.0,
    disperse: 0.0,
    starReveal: 0.0,
    pulse: 0.0,
    pulseY: 6.0,
    pointer3D: new THREE.Vector3(0, -100, 0),
    pointerStrength: 0.0
  };

  // =========================================================================
  // 1. CORE TREE FOLIAGE PARTICLES (Emeralds, Champagne Gold, Warm White)
  // =========================================================================
  const foliageCount = quality.treeParticles;
  const fPos = new Float32Array(foliageCount * 3);
  const fOrigin = new Float32Array(foliageCount * 3); // Swirling cosmic entry position
  const fCloud = new Float32Array(foliageCount * 3);  // Particle magic cosmic cloud position
  const fColors = new Float32Array(foliageCount * 3);
  const fSizes = new Float32Array(foliageCount);
  const fPhases = new Float32Array(foliageCount);
  const fHeightNorm = new Float32Array(foliageCount);

  const cDeepEmerald = new THREE.Color('#008F6B');
  const cEmerald = new THREE.Color('#00D89A');
  const cGold = new THREE.Color('#FFD88A');
  const cWarmWhite = new THREE.Color('#FFF8EA');
  const cIce = new THREE.Color('#8BDFFF');
  const tmpColor = new THREE.Color();

  const TIERS = 9.0;

  for (let i = 0; i < foliageCount; i++) {
    // Bias distribution so denser volume sits lower where radius is wider, yet crown stays crisp
    const hNorm = 1.0 - Math.pow(Math.random(), 0.72);
    const y = BASE_Y + hNorm * TREE_HEIGHT;

    // Symmetrical conical profile with architectural evergreen tiered bough flares
    const coneRadius = BASE_RADIUS * Math.pow(1.0 - hNorm, 0.92);
    const tierWave = Math.sin(hNorm * Math.PI * TIERS);
    const boughFlare = 1.0 + 0.14 * Math.max(0, tierWave) * (1.0 - hNorm * 0.45);

    // Sculpted 3D branch lobes around circumference (7-lobe organic pine structure)
    const angle = Math.random() * Math.PI * 2;
    const lobeMod = 0.88 + 0.14 * Math.sin(angle * 7.0 + hNorm * 14.0);

    // Shell vs inner volumetric core: 72% near outer silhouette for crisp readability, 28% inner volume for depth
    const radialBias = Math.random() < 0.72
      ? 0.74 + Math.pow(Math.random(), 0.5) * 0.28
      : 0.16 + Math.random() * 0.62;

    const r = coneRadius * boughFlare * lobeMod * radialBias;
    // Slight graceful downward droop at outer branch tips
    const droop = -0.28 * radialBias * (1.0 - hNorm * 0.7) * Math.max(0, tierWave);

    const x = Math.cos(angle) * r;
    const z = Math.sin(angle) * r;
    const finalY = y + droop;

    fPos[i * 3] = x;
    fPos[i * 3 + 1] = finalY;
    fPos[i * 3 + 2] = z;
    fHeightNorm[i] = hNorm;

    // Swirling nebula entry position (for cinematic opening orbit assembly)
    const entryAngle = angle - 2.6 - hNorm * 3.4 + (Math.random() - 0.5) * 0.8;
    const entryRadius = 8.5 + Math.random() * 14.0 + (1.0 - hNorm) * 4.0;
    fOrigin[i * 3] = Math.cos(entryAngle) * entryRadius;
    fOrigin[i * 3 + 1] = -2.0 + hNorm * 9.0 + (Math.random() - 0.5) * 5.0;
    fOrigin[i * 3 + 2] = Math.sin(entryAngle) * entryRadius;

    // Cosmic cloud dispersion target (wide galactic spiral halo surrounding viewer)
    const cloudTheta = angle + hNorm * 4.5 + (Math.random() - 0.5) * 1.4;
    const cloudPhi = Math.acos(2 * Math.random() - 1);
    const cloudR = 7.0 + Math.pow(Math.random(), 0.7) * 17.5;
    fCloud[i * 3] = Math.sin(cloudPhi) * Math.cos(cloudTheta) * cloudR * 1.18;
    fCloud[i * 3 + 1] = 6.8 + Math.cos(cloudPhi) * cloudR * 0.68;
    fCloud[i * 3 + 2] = Math.sin(cloudPhi) * Math.sin(cloudTheta) * cloudR * 1.18;

    // Curated luxury palette distribution:
    // Rich deep emerald body, luminous emerald boughs, champagne-gold tips, subtle icy glints
    const roll = Math.random();
    const isOuterTip = radialBias > 0.88;
    if (isOuterTip && roll < 0.26) {
      tmpColor.copy(cGold).lerp(cWarmWhite, Math.random() * 0.25);
    } else if (roll < 0.11) {
      tmpColor.copy(cGold);
    } else if (roll < 0.16) {
      tmpColor.copy(cWarmWhite);
    } else if (roll < 0.22) {
      tmpColor.copy(cIce).lerp(cEmerald, 0.35);
    } else if (roll < 0.62) {
      tmpColor.copy(cEmerald).lerp(cDeepEmerald, 0.2 + Math.random() * 0.4);
    } else {
      tmpColor.copy(cDeepEmerald).lerp(cEmerald, 0.15 + Math.random() * 0.35);
    }

    // Gentle golden warmth right near the star apex
    if (hNorm > 0.88) {
      tmpColor.lerp(cGold, (hNorm - 0.88) * 3.5);
    }
    const lum = 0.68 + radialBias * 0.36;
    fColors[i * 3] = tmpColor.r * lum;
    fColors[i * 3 + 1] = tmpColor.g * lum;
    fColors[i * 3 + 2] = tmpColor.b * lum;

    fSizes[i] = (isOuterTip ? 1.85 : 1.4) + Math.pow(Math.random(), 2.2) * 1.9;
    fPhases[i] = Math.random() * Math.PI * 2;
  }

  const foliageGeo = new THREE.BufferGeometry();
  foliageGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
  foliageGeo.setAttribute('aOrigin', new THREE.BufferAttribute(fOrigin, 3));
  foliageGeo.setAttribute('aCloud', new THREE.BufferAttribute(fCloud, 3));
  foliageGeo.setAttribute('aColor', new THREE.BufferAttribute(fColors, 3));
  foliageGeo.setAttribute('aSize', new THREE.BufferAttribute(fSizes, 1));
  foliageGeo.setAttribute('aPhase', new THREE.BufferAttribute(fPhases, 1));
  foliageGeo.setAttribute('aHeightNorm', new THREE.BufferAttribute(fHeightNorm, 1));
  disposables.push(foliageGeo);

  const foliageMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uAssembly: { value: 0 },
      uDisperse: { value: 0 },
      uPulse: { value: 0 },
      uPulseY: { value: 6.0 },
      uPointer3D: { value: new THREE.Vector3(0, -100, 0) },
      uPointerStrength: { value: 0 },
      uPixelRatio: { value: quality.pixelRatio }
    },
    vertexShader: /* glsl */ `
      attribute vec3 aOrigin;
      attribute vec3 aCloud;
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      attribute float aHeightNorm;

      uniform float uTime;
      uniform float uAssembly;
      uniform float uDisperse;
      uniform float uPulse;
      uniform float uPulseY;
      uniform vec3 uPointer3D;
      uniform float uPointerStrength;
      uniform float uPixelRatio;

      varying vec3 vColor;
      varying float vAlpha;
      varying float vHighlight;

      mat2 rot2D(float a) {
        float s = sin(a);
        float c = cos(a);
        return mat2(c, -s, s, c);
      }

      void main() {
        // Staggered bottom-to-top assembly progression for cinematic tree growth
        float localStart = aHeightNorm * 0.56;
        float localT = clamp((uAssembly - localStart) / 0.44, 0.0, 1.0);
        // Smooth cubic ease-out
        float eased = 1.0 - pow(1.0 - localT, 3.0);

        // Spiral orbital interpolation from cosmic origin to tree position
        vec3 basePos = mix(aOrigin, position, eased);
        float swirlAngle = (1.0 - eased) * (3.2 + aHeightNorm * 2.2);
        basePos.xz = rot2D(swirlAngle) * basePos.xz;

        // Subtle organic living shimmer when assembled
        float breathe = sin(uTime * 1.15 + aPhase + aHeightNorm * 5.0) * 0.045 * eased;
        basePos.x += cos(aPhase) * breathe;
        basePos.z += sin(aPhase) * breathe;
        basePos.y += sin(uTime * 0.8 + aPhase) * 0.03 * eased;

        // Particle Magic: Smooth cosmic cloud expansion & swirling galaxy orbit
        float cloudT = smoothstep(0.0, 1.0, uDisperse);
        vec3 cloudTarget = aCloud;
        float cloudOrbit = uTime * (0.16 + fract(aPhase) * 0.12) * cloudT;
        cloudTarget.xz = rot2D(cloudOrbit) * cloudTarget.xz;
        cloudTarget.y += sin(uTime * 0.7 + aPhase) * 0.65 * cloudT;

        vec3 pos = mix(basePos, cloudTarget, cloudT);

        // Subtle cursor proximity ripple & golden glow
        float pointerDist = distance(pos, uPointer3D);
        float pointerInfluence = (1.0 - smoothstep(0.0, 3.6, pointerDist)) * uPointerStrength * (1.0 - cloudT * 0.6);
        if (pointerInfluence > 0.001) {
          vec3 pushDir = normalize(pos - uPointer3D + vec3(0.0001));
          pos += pushDir * pointerInfluence * 0.34;
        }

        // Click golden illumination wave sweeping up and down from impact height
        float waveBand = exp(-pow((pos.y - uPulseY) * 0.48, 2.0)) * uPulse;
        float globalPulse = uPulse * 0.45;
        float boost = clamp(waveBand + globalPulse + pointerInfluence * 0.85, 0.0, 1.6);

        // Twinkle
        float twinkle = 0.7 + 0.3 * sin(uTime * (1.6 + fract(aPhase) * 2.8) + aPhase * 6.2831);

        // Color enhancement on pulse / cloud / hover
        vec3 champagne = vec3(1.0, 0.86, 0.56);
        vec3 warmWhite = vec3(1.0, 0.97, 0.92);
        vColor = mix(aColor, champagne, clamp(boost * 0.58 + cloudT * 0.25, 0.0, 0.85));
        vColor = mix(vColor, warmWhite, clamp(waveBand * 0.55, 0.0, 0.7));

        // Reveal fade-in so particles gently materialize before assembling
        float visibility = smoothstep(0.0, 0.18, uAssembly + 0.05 * (1.0 - aHeightNorm));
        vAlpha = visibility * (0.44 + 0.34 * twinkle) * (0.8 + 0.2 * eased) * (1.0 + boost * 0.5);
        vHighlight = boost;

        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        float sizeBoost = 1.0 + boost * 0.35 + cloudT * 0.32 + (1.0 - eased) * 0.28;
        gl_PointSize = aSize * sizeBoost * uPixelRatio * (21.5 / max(-mvPosition.z, 1.5));
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vAlpha;
      varying float vHighlight;

      void main() {
        vec2 uv = gl_PointCoord - vec2(0.5);
        float d = length(uv);
        if (d > 0.5) discard;

        float edgeFade = smoothstep(0.5, 0.06, d);
        float core = exp(-d * d * 28.0);
        float halo = pow(edgeFade, 2.0) * 0.42;
        float alpha = (core * 0.9 + halo) * vAlpha;

        vec3 col = vColor * (1.1 + core * 0.65 + vHighlight * 0.5);
        gl_FragColor = vec4(col, alpha);
      }
    `
  });
  disposables.push(foliageMat);
  shaderMaterials.push(foliageMat);

  const foliagePoints = new THREE.Points(foliageGeo, foliageMat);
  foliagePoints.frustumCulled = false;
  group.add(foliagePoints);

  // =========================================================================
  // 2. SPIRALLING GOLDEN & ICY LIGHT RIBBONS (Double-Helix Garland Trails)
  // =========================================================================
  const ribbonCount = quality.ribbonParticles;
  const rPos = new Float32Array(ribbonCount * 3);
  const rCloud = new Float32Array(ribbonCount * 3);
  const rColors = new Float32Array(ribbonCount * 3);
  const rProgress = new Float32Array(ribbonCount);
  const rSizes = new Float32Array(ribbonCount);
  const rStrand = new Float32Array(ribbonCount);

  const RIBBON_TURNS = 6.2;

  for (let i = 0; i < ribbonCount; i++) {
    const strand = i % 2; // 0 = champagne gold main ribbon, 1 = icy white/gold counter ribbon
    const t = Math.random(); // 0 at base -> 1 at top
    const angle = t * Math.PI * 2 * RIBBON_TURNS + strand * Math.PI;
    const radius = (BASE_RADIUS * Math.pow(1.0 - t, 0.92) + 0.22) * (1.0 + 0.04 * Math.sin(t * 28.0));

    // Delicate ribbon width scatter so it looks like luminous silk dust, not a rigid wire
    const spread = (Math.random() - 0.5) * 0.22 * (1.0 - t * 0.5);
    const ySpread = (Math.random() - 0.5) * 0.16;

    rPos[i * 3] = Math.cos(angle) * (radius + spread);
    rPos[i * 3 + 1] = BASE_Y + t * (TREE_HEIGHT - 0.2) + ySpread;
    rPos[i * 3 + 2] = Math.sin(angle) * (radius + spread);
    rProgress[i] = t;
    rStrand[i] = strand;

    // Cloud dispersion position
    const cAngle = angle + 1.5;
    const cRad = 9.0 + t * 12.0 + Math.random() * 5.0;
    rCloud[i * 3] = Math.cos(cAngle) * cRad;
    rCloud[i * 3 + 1] = 2.0 + t * 12.5 + (Math.random() - 0.5) * 3.0;
    rCloud[i * 3 + 2] = Math.sin(cAngle) * cRad;

    if (strand === 0) {
      tmpColor.copy(cGold).lerp(cWarmWhite, Math.random() * 0.4);
    } else {
      tmpColor.copy(cWarmWhite).lerp(cIce, 0.45 + Math.random() * 0.35);
    }
    rColors[i * 3] = tmpColor.r;
    rColors[i * 3 + 1] = tmpColor.g;
    rColors[i * 3 + 2] = tmpColor.b;
    rSizes[i] = 1.6 + Math.random() * 2.4;
  }

  const ribbonGeo = new THREE.BufferGeometry();
  ribbonGeo.setAttribute('position', new THREE.BufferAttribute(rPos, 3));
  ribbonGeo.setAttribute('aCloud', new THREE.BufferAttribute(rCloud, 3));
  ribbonGeo.setAttribute('aColor', new THREE.BufferAttribute(rColors, 3));
  ribbonGeo.setAttribute('aProgress', new THREE.BufferAttribute(rProgress, 1));
  ribbonGeo.setAttribute('aSize', new THREE.BufferAttribute(rSizes, 1));
  ribbonGeo.setAttribute('aStrand', new THREE.BufferAttribute(rStrand, 1));
  disposables.push(ribbonGeo);

  const ribbonMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uAssembly: { value: 0 },
      uDisperse: { value: 0 },
      uPulse: { value: 0 },
      uPixelRatio: { value: quality.pixelRatio }
    },
    vertexShader: /* glsl */ `
      attribute vec3 aCloud;
      attribute vec3 aColor;
      attribute float aProgress;
      attribute float aSize;
      attribute float aStrand;

      uniform float uTime;
      uniform float uAssembly;
      uniform float uDisperse;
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
        // Ribbon traces upward behind the tree growth
        float traceT = smoothstep(aProgress * 0.72 + 0.14, aProgress * 0.72 + 0.32, uAssembly);
        float cloudT = smoothstep(0.0, 1.0, uDisperse);

        vec3 pos = position;
        // Graceful slow spiral flow around the tree
        float flowRot = uTime * (aStrand < 0.5 ? 0.14 : -0.1);
        pos.xz = rot2D(flowRot) * pos.xz;

        vec3 cloudPos = aCloud;
        cloudPos.xz = rot2D(uTime * 0.22 * (aStrand < 0.5 ? 1.0 : -1.0)) * cloudPos.xz;
        pos = mix(pos, cloudPos, cloudT);

        // Luminous energy pulse running continuously upward along the spiral ribbon
        float flowWave = sin(aProgress * 22.0 - uTime * 3.4 + aStrand * 3.14) * 0.5 + 0.5;
        float glow = 0.72 + 0.48 * pow(flowWave, 2.0) + uPulse * 0.55;

        vColor = aColor * glow;
        vAlpha = traceT * (0.48 + 0.38 * flowWave);

        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        gl_PointSize = aSize * (0.9 + flowWave * 0.36 + uPulse * 0.25) * uPixelRatio * (22.5 / max(-mvPosition.z, 1.5));
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vec2 uv = gl_PointCoord - vec2(0.5);
        float d = length(uv);
        if (d > 0.5) discard;
        float edgeFade = smoothstep(0.5, 0.08, d);
        float core = exp(-d * d * 34.0);
        float soft = pow(edgeFade, 2.4) * 0.34;
        gl_FragColor = vec4(vColor * (1.05 + core * 0.55), (core * 0.85 + soft) * vAlpha);
      }
    `
  });
  disposables.push(ribbonMat);
  shaderMaterials.push(ribbonMat);

  const ribbonPoints = new THREE.Points(ribbonGeo, ribbonMat);
  ribbonPoints.frustumCulled = false;
  group.add(ribbonPoints);

  // =========================================================================
  // 3. TINY SPARKLING DIAMOND STARS NESTLED IN THE BOUGHS
  // =========================================================================
  const sparkleCount = quality.sparkleStars;
  const sPos = new Float32Array(sparkleCount * 3);
  const sCloud = new Float32Array(sparkleCount * 3);
  const sPhases = new Float32Array(sparkleCount);
  const sSizes = new Float32Array(sparkleCount);
  const sHeight = new Float32Array(sparkleCount);

  for (let i = 0; i < sparkleCount; i++) {
    const hNorm = 0.04 + Math.random() * 0.92;
    const angle = Math.random() * Math.PI * 2;
    const r = (BASE_RADIUS * Math.pow(1.0 - hNorm, 0.92)) * (0.86 + Math.random() * 0.24);
    sPos[i * 3] = Math.cos(angle) * r;
    sPos[i * 3 + 1] = BASE_Y + hNorm * TREE_HEIGHT;
    sPos[i * 3 + 2] = Math.sin(angle) * r;
    sHeight[i] = hNorm;

    const cR = 8.0 + Math.random() * 14.0;
    sCloud[i * 3] = Math.cos(angle + 2.0) * cR;
    sCloud[i * 3 + 1] = 1.5 + Math.random() * 14.0;
    sCloud[i * 3 + 2] = Math.sin(angle + 2.0) * cR;

    sPhases[i] = Math.random() * Math.PI * 2;
    sSizes[i] = 4.2 + Math.random() * 4.5;
  }

  const sparkleGeo = new THREE.BufferGeometry();
  sparkleGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  sparkleGeo.setAttribute('aCloud', new THREE.BufferAttribute(sCloud, 3));
  sparkleGeo.setAttribute('aPhase', new THREE.BufferAttribute(sPhases, 1));
  sparkleGeo.setAttribute('aSize', new THREE.BufferAttribute(sSizes, 1));
  sparkleGeo.setAttribute('aHeightNorm', new THREE.BufferAttribute(sHeight, 1));
  disposables.push(sparkleGeo);

  const sparkleMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uAssembly: { value: 0 },
      uDisperse: { value: 0 },
      uPulse: { value: 0 },
      uPixelRatio: { value: quality.pixelRatio }
    },
    vertexShader: /* glsl */ `
      attribute vec3 aCloud;
      attribute float aPhase;
      attribute float aSize;
      attribute float aHeightNorm;
      uniform float uTime;
      uniform float uAssembly;
      uniform float uDisperse;
      uniform float uPulse;
      uniform float uPixelRatio;
      varying float vTwinkle;
      varying float vAlpha;

      void main() {
        float reveal = smoothstep(aHeightNorm * 0.62 + 0.2, aHeightNorm * 0.62 + 0.38, uAssembly);
        vec3 pos = mix(position, aCloud, smoothstep(0.0, 1.0, uDisperse));

        float raw = sin(uTime * (2.2 + fract(aPhase) * 3.0) + aPhase * 12.0);
        vTwinkle = pow(max(raw, 0.0), 3.0) + uPulse * 0.65;
        vAlpha = reveal * (0.12 + 0.88 * vTwinkle);

        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = aSize * (0.65 + 0.65 * vTwinkle) * uPixelRatio * (24.0 / max(-mv.z, 1.5));
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vTwinkle;
      varying float vAlpha;
      void main() {
        vec2 uv = gl_PointCoord - vec2(0.5);
        float d = length(uv);
        if (d > 0.5) discard;

        // Crisp 4-point diamond star glint
        float spikeH = exp(-abs(uv.y) * 26.0) * exp(-abs(uv.x) * 5.2);
        float spikeV = exp(-abs(uv.x) * 26.0) * exp(-abs(uv.y) * 5.2);
        float core = exp(-d * d * 42.0);
        float shape = clamp(core + (spikeH + spikeV) * 0.65, 0.0, 1.6);

        vec3 col = mix(vec3(1.0, 0.85, 0.54), vec3(1.0, 0.98, 0.94), core);
        gl_FragColor = vec4(col * 1.45, shape * vAlpha);
      }
    `
  });
  disposables.push(sparkleMat);
  shaderMaterials.push(sparkleMat);

  const sparklePoints = new THREE.Points(sparkleGeo, sparkleMat);
  sparklePoints.frustumCulled = false;
  group.add(sparklePoints);

  // =========================================================================
  // 4. ILLUMINATED CHRISTMAS ORNAMENTS (InstancedMesh)
  // =========================================================================
  const ornamentCount = quality.ornamentCount;
  const ornamentGeo = new THREE.SphereGeometry(0.095, 16, 14);
  const ornamentMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    metalness: 0.76,
    roughness: 0.16,
    emissive: '#FFD88A',
    emissiveIntensity: 0.46
  });
  disposables.push(ornamentGeo, ornamentMat);

  const ornaments = new THREE.InstancedMesh(ornamentGeo, ornamentMat, ornamentCount);
  ornaments.frustumCulled = false;

  const ornamentData = [];
  const ornamentPalette = [
    new THREE.Color('#FFD88A'), // champagne gold
    new THREE.Color('#FFF8EA'), // luminous pearl
    new THREE.Color('#00D89A'), // emerald crystal
    new THREE.Color('#8BDFFF'), // icy sapphire
    new THREE.Color('#FFE6B0')  // warm champagne
  ];

  const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < ornamentCount; i++) {
    const t = 0.06 + (i / ornamentCount) * 0.86;
    const angle = i * GOLDEN_ANGLE * 2.3;
    const r = BASE_RADIUS * Math.pow(1.0 - t, 0.92) * (0.94 + Math.random() * 0.1);
    const basePos = new THREE.Vector3(
      Math.cos(angle) * r,
      BASE_Y + t * TREE_HEIGHT,
      Math.sin(angle) * r
    );
    const cloudPos = new THREE.Vector3(
      Math.cos(angle + 1.2) * (8.5 + Math.random() * 10.5),
      2.5 + t * 11.5 + (Math.random() - 0.5) * 3.0,
      Math.sin(angle + 1.2) * (8.5 + Math.random() * 10.5)
    );
    const baseScale = 0.65 + Math.random() * 0.78;
    const col = ornamentPalette[i % ornamentPalette.length];
    ornaments.setColorAt(i, col);

    ornamentData.push({
      basePos,
      cloudPos,
      baseScale,
      hNorm: t,
      phase: Math.random() * Math.PI * 2
    });
  }
  ornaments.instanceColor.needsUpdate = true;
  group.add(ornaments);

  // =========================================================================
  // 5. MAGNIFICENT GOLDEN CROWN STAR (Procedural 3D 8-Point Bethlehem Star)
  // =========================================================================
  const starGroup = new THREE.Group();
  starGroup.position.set(0, BASE_Y + TREE_HEIGHT + 0.55, 0);
  group.add(starGroup);

  function createFacetedStarGeometry(outerR, innerR, depth, spikes = 8) {
    const vertices = [];
    const total = spikes * 2;
    const ring = [];
    for (let i = 0; i < total; i++) {
      const a = (i / total) * Math.PI * 2 - Math.PI / 2;
      // Alternating major cardinal spikes and secondary diagonal rays
      const isSpike = i % 2 === 0;
      const isMajor = i % 4 === 0;
      const r = isSpike ? (isMajor ? outerR : outerR * 0.72) : innerR;
      ring.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0));
    }
    const front = new THREE.Vector3(0, 0, depth);
    const back = new THREE.Vector3(0, 0, -depth);

    for (let i = 0; i < total; i++) {
      const curr = ring[i];
      const next = ring[(i + 1) % total];
      // Front face
      vertices.push(front.x, front.y, front.z, curr.x, curr.y, curr.z, next.x, next.y, next.z);
      // Back face
      vertices.push(back.x, back.y, back.z, next.x, next.y, next.z, curr.x, curr.y, curr.z);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geo.computeVertexNormals();
    return geo;
  }

  const starMeshGeo = createFacetedStarGeometry(1.18, 0.28, 0.24, 8);
  const starMeshMat = new THREE.MeshStandardMaterial({
    color: '#FFE9B5',
    emissive: '#FFD88A',
    emissiveIntensity: 1.25,
    metalness: 0.88,
    roughness: 0.16
  });
  disposables.push(starMeshGeo, starMeshMat);

  const starFront = new THREE.Mesh(starMeshGeo, starMeshMat);
  const starCross = new THREE.Mesh(starMeshGeo, starMeshMat);
  starCross.rotation.y = Math.PI * 0.5;
  starCross.scale.setScalar(0.86);
  starGroup.add(starFront, starCross);

  // Delicate rotating champagne filigree halo rings around the crown star
  const ringGeo = new THREE.TorusGeometry(0.95, 0.014, 8, 64);
  const ringMat = new THREE.MeshBasicMaterial({
    color: '#FFD88A',
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending
  });
  disposables.push(ringGeo, ringMat);
  const starRingA = new THREE.Mesh(ringGeo, ringMat);
  starRingA.rotation.x = Math.PI * 0.36;
  const starRingB = new THREE.Mesh(ringGeo, ringMat);
  starRingB.rotation.y = Math.PI * 0.36;
  starRingB.scale.setScalar(1.22);
  starGroup.add(starRingA, starRingB);

  // Volumetric radiant star corona billboard (smooth radial edge fade to exact 0)
  const haloGeo = new THREE.PlaneGeometry(5.2, 5.2);
  const haloMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0 },
      uPulse: { value: 0 }
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        // Camera-facing billboard in view space
        vec4 mvCenter = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        mvCenter.xy += position.xy;
        gl_Position = projectionMatrix * mvCenter;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uIntensity;
      uniform float uPulse;
      varying vec2 vUv;

      void main() {
        vec2 uv = vUv - vec2(0.5);
        float d = length(uv);
        if (d > 0.5) discard;

        // Smooth radial falloff that reaches exact zero well before plane edge
        float edgeMask = pow(smoothstep(0.5, 0.04, d), 2.2);
        float angle = atan(uv.y, uv.x);
        float rays = pow(abs(cos(angle * 4.0 + uTime * 0.2)), 10.0) * 0.45
                   + pow(abs(cos(angle * 2.0)), 18.0) * 0.72;
        float core = exp(-d * d * 55.0) * 0.75;
        float glow = exp(-d * 9.5) * 0.48 + rays * exp(-d * 8.5) * 0.52;

        float shimmer = 0.92 + 0.08 * sin(uTime * 3.1);
        float total = (core + glow) * edgeMask * shimmer * uIntensity * (1.0 + uPulse * 0.45);

        vec3 col = mix(vec3(1.0, 0.82, 0.45), vec3(1.0, 0.97, 0.88), clamp(core * 1.3, 0.0, 1.0));
        gl_FragColor = vec4(col, clamp(total, 0.0, 0.82));
      }
    `
  });
  disposables.push(haloGeo, haloMat);
  shaderMaterials.push(haloMat);
  const starHalo = new THREE.Mesh(haloGeo, haloMat);
  starGroup.add(starHalo);

  // Dedicated golden point light radiating from the star
  const starLight = new THREE.PointLight('#FFD88A', 0, 26, 1.4);
  starLight.position.set(0, 0, 0);
  starGroup.add(starLight);

  // =========================================================================
  // 6. INTERNAL SOPHISTICATED TREE LIGHTING & SUBTLE GLOWING BASE
  // =========================================================================
  const innerGoldLight = new THREE.PointLight('#FFD88A', 0, 18, 1.5);
  innerGoldLight.position.set(0, 6.2, 0.8);
  group.add(innerGoldLight);

  const innerEmeraldLight = new THREE.PointLight('#00D89A', 0, 16, 1.6);
  innerEmeraldLight.position.set(0, 2.4, -0.6);
  group.add(innerEmeraldLight);

  // Luminous frost/gold concentric aura at the base of the tree
  const baseDiscGeo = new THREE.PlaneGeometry(14.0, 14.0);
  const baseDiscMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uAssembly: { value: 0 },
      uPulse: { value: 0 }
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uAssembly;
      uniform float uPulse;
      varying vec2 vUv;
      void main() {
        vec2 uv = (vUv - 0.5) * 2.0;
        float r = length(uv);
        if (r > 1.0) discard;

        float edgeMask = smoothstep(1.0, 0.25, r);
        float coreGlow = exp(-r * r * 5.2) * 0.22;
        float ring1 = exp(-pow((r - 0.62) * 26.0, 2.0)) * 0.2;
        float ring2 = exp(-pow((r - 0.78) * 32.0, 2.0)) * 0.11;
        float pulseRing = exp(-pow((r - (0.35 + (1.0 - uPulse) * 0.58)) * 16.0, 2.0)) * uPulse * 0.4;

        float shimmer = 0.9 + 0.1 * sin(uTime * 1.4 - r * 8.0);
        vec3 col = mix(vec3(0.0, 0.85, 0.60), vec3(1.0, 0.85, 0.54), exp(-r * 2.4));
        col += vec3(1.0, 0.94, 0.78) * pulseRing;

        float alpha = (coreGlow + ring1 + ring2 + pulseRing) * edgeMask * shimmer * smoothstep(0.0, 0.35, uAssembly);
        gl_FragColor = vec4(col, alpha);
      }
    `
  });
  disposables.push(baseDiscGeo, baseDiscMat);
  shaderMaterials.push(baseDiscMat);

  const baseDisc = new THREE.Mesh(baseDiscGeo, baseDiscMat);
  baseDisc.rotation.x = -Math.PI * 0.5;
  baseDisc.position.y = 0.04;
  group.add(baseDisc);

  // =========================================================================
  // 7. INVISIBLE CLICK RAYCAST HIT PROXY
  // =========================================================================
  const hitGeo = new THREE.ConeGeometry(BASE_RADIUS * 1.04, TREE_HEIGHT + 1.2, 20, 1, false);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  disposables.push(hitGeo, hitMat);
  const hitMesh = new THREE.Mesh(hitGeo, hitMat);
  hitMesh.position.set(0, BASE_Y + (TREE_HEIGHT + 0.8) * 0.5, 0);
  hitMesh.name = 'TreeHitCollider';
  group.add(hitMesh);

  // Scratch objects for ornament matrix updates (zero per-frame allocations)
  const dummy = new THREE.Object3D();
  const interpPos = new THREE.Vector3();

  return {
    group,
    hitMesh,
    starGroup,
    state: sharedState,
    setAssembly(val) {
      sharedState.assembly = THREE.MathUtils.clamp(val, 0, 1);
      foliageMat.uniforms.uAssembly.value = sharedState.assembly;
      ribbonMat.uniforms.uAssembly.value = sharedState.assembly;
      sparkleMat.uniforms.uAssembly.value = sharedState.assembly;
      baseDiscMat.uniforms.uAssembly.value = sharedState.assembly;
    },
    setDisperse(val) {
      sharedState.disperse = THREE.MathUtils.clamp(val, 0, 1);
      foliageMat.uniforms.uDisperse.value = sharedState.disperse;
      ribbonMat.uniforms.uDisperse.value = sharedState.disperse;
      sparkleMat.uniforms.uDisperse.value = sharedState.disperse;
    },
    setStarReveal(val) {
      sharedState.starReveal = THREE.MathUtils.clamp(val, 0, 1);
      haloMat.uniforms.uIntensity.value = sharedState.starReveal;
    },
    triggerPulse(worldY = 6.5) {
      sharedState.pulse = 1.0;
      sharedState.pulseY = worldY;
    },
    setPointer(worldPos, strength) {
      sharedState.pointer3D.copy(worldPos);
      sharedState.pointerStrength = strength;
    },
    setPixelRatio(pr) {
      foliageMat.uniforms.uPixelRatio.value = pr;
      ribbonMat.uniforms.uPixelRatio.value = pr;
      sparkleMat.uniforms.uPixelRatio.value = pr;
    },
    update(elapsed, delta, reducedMotion) {
      const t = reducedMotion ? elapsed * 0.25 : elapsed;

      // Decay click illumination pulse smoothly
      if (sharedState.pulse > 0.001) {
        sharedState.pulse = Math.max(0, sharedState.pulse - delta * 0.95);
        sharedState.pulseY += delta * 5.2;
      }

      foliageMat.uniforms.uTime.value = t;
      foliageMat.uniforms.uPulse.value = sharedState.pulse;
      foliageMat.uniforms.uPulseY.value = sharedState.pulseY;
      foliageMat.uniforms.uPointer3D.value.copy(sharedState.pointer3D);
      foliageMat.uniforms.uPointerStrength.value = THREE.MathUtils.lerp(
        foliageMat.uniforms.uPointerStrength.value,
        sharedState.pointerStrength,
        Math.min(delta * 8, 1)
      );

      ribbonMat.uniforms.uTime.value = t;
      ribbonMat.uniforms.uPulse.value = sharedState.pulse;

      sparkleMat.uniforms.uTime.value = t;
      sparkleMat.uniforms.uPulse.value = sharedState.pulse;

      haloMat.uniforms.uTime.value = t;
      haloMat.uniforms.uPulse.value = sharedState.pulse;

      baseDiscMat.uniforms.uTime.value = t;
      baseDiscMat.uniforms.uPulse.value = sharedState.pulse;

      // Subtle continuous tree rotation (very poised and stately)
      if (!reducedMotion) {
        group.rotation.y += delta * 0.085;
      }

      // Crown star animation
      const starS = sharedState.starReveal * (1.0 - sharedState.disperse * 0.35);
      starGroup.scale.setScalar(Math.max(0.0001, starS));
      starGroup.visible = starS > 0.002;
      if (!reducedMotion) {
        starFront.rotation.y = t * 0.55;
        starCross.rotation.y = t * 0.55 + Math.PI * 0.5;
        starRingA.rotation.z = t * 0.42;
        starRingB.rotation.x = -t * 0.36;
      }

      // Dynamic internal lighting synchronized with assembly & click pulse
      const asm = sharedState.assembly;
      const pulse = sharedState.pulse;
      starLight.intensity = (4.2 + Math.sin(t * 2.4) * 0.4 + pulse * 4.0) * sharedState.starReveal;
      innerGoldLight.intensity = (3.4 + pulse * 5.0) * asm * (1.0 - sharedState.disperse * 0.45);
      innerEmeraldLight.intensity = (2.8 + pulse * 2.5) * asm * (1.0 - sharedState.disperse * 0.45);

      ornamentMat.emissiveIntensity = 0.42 + pulse * 0.75 + Math.sin(t * 1.8) * 0.06;

      // Update InstancedMesh ornaments for assembly & cosmic cloud morph
      const disperse = sharedState.disperse;
      for (let i = 0; i < ornamentCount; i++) {
        const od = ornamentData[i];
        const ornReveal = THREE.MathUtils.clamp((asm - (od.hNorm * 0.55 + 0.18)) / 0.28, 0, 1);

        if (disperse > 0.001) {
          interpPos.lerpVectors(od.basePos, od.cloudPos, disperse);
          interpPos.y += Math.sin(t * 1.1 + od.phase) * 0.35 * disperse;
        } else {
          interpPos.copy(od.basePos);
        }

        const scale =
          od.baseScale *
          ornReveal *
          (1.0 - disperse * 0.32) *
          (1.0 + Math.sin(t * 2.0 + od.phase) * 0.06 + pulse * 0.22);

        dummy.position.copy(interpPos);
        dummy.scale.setScalar(Math.max(0.0001, scale));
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
