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

function hash2(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function noise2D(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm2D(x, y, octaves = 4) {
  let v = 0;
  let amp = 0.5;
  let freq = 1.0;
  for (let i = 0; i < octaves; i++) {
    v += amp * noise2D(x * freq, y * freq);
    freq *= 2.03;
    amp *= 0.5;
  }
  return v;
}

function ridgedFbm(x, y, octaves = 4) {
  let v = 0;
  let amp = 0.55;
  let freq = 1.0;
  let weight = 1.0;
  for (let i = 0; i < octaves; i++) {
    let n = 1.0 - Math.abs(noise2D(x * freq, y * freq) * 2.0 - 1.0);
    n = n * n * weight;
    weight = Math.min(1.0, Math.max(0.0, n * 1.6));
    v += n * amp;
    freq *= 2.12;
    amp *= 0.48;
  }
  return v;
}

/**
 * Evaluates sculpted Alpine Winter Valley terrain elevation at world (x, z).
 * Carefully composed V-shaped alpine cathedral amphitheatre:
 * - Hero Tree snow peninsula at (0, 0) ~ y = 0.65
 * - Natural frozen mirror lake basin wrapping cleanly in front & beside the peninsula
 * - Graceful mountain saddle directly behind the Hero Tree so the starry sky,
 *   Winter Moon, and Aurora Borealis frame the Crown Star without obstruction
 * - Dramatic snow-capped alpine peaks flanking left, right, and far horizon
 */
export function getTerrainHeight(x, z) {
  const dist = Math.hypot(x, z);

  // 1. Hero Tree snow clearing peninsula
  const peninsula = Math.exp(-(x * x + z * z) / 48.0) * 0.62;

  // 2. Natural frozen lake basin in front (z: +6..+28) and sweeping around right/left flanks
  const lakeDx1 = (x + 1.5) / 22.0;
  const lakeDz1 = (z - 15.0) / 11.5;
  const lakeDist1 = Math.hypot(lakeDx1, lakeDz1);

  const lakeDx2 = (x - 11.5) / 15.0;
  const lakeDz2 = (z - 8.0) / 9.5;
  const lakeDist2 = Math.hypot(lakeDx2, lakeDz2);

  const lakeMask = Math.max(
    1.0 - THREE.MathUtils.smoothstep(lakeDist1, 0.5, 1.02),
    1.0 - THREE.MathUtils.smoothstep(lakeDist2, 0.46, 1.0)
  );
  const dryCenter = 1.0 - THREE.MathUtils.smoothstep(dist, 5.0, 8.6);
  const effectiveLake = lakeMask * (1.0 - dryCenter);

  // 3. Soft rolling snow valley floor
  const valleyRoll =
    (fbm2D(x * 0.03 + 12.4, z * 0.03 - 5.1, 4) - 0.44) *
    3.1 *
    THREE.MathUtils.smoothstep(dist, 8.0, 32.0);

  // 4. Sculpted Alpine Mountain Amphitheatre
  // Keep camera entry lane (+Z) open, AND carve a scenic alpine saddle behind the Hero Tree (-Z, |x|<24)
  // so tall peaks rise majestically on the flanks while the sky/aurora stays wide open behind the Star!
  const approachPass =
    Math.exp(-Math.pow(x / 20.0, 2.0)) * THREE.MathUtils.smoothstep(z, 10.0, 40.0);
  const rearSaddle =
    Math.exp(-Math.pow(x / 28.0, 2.0)) * THREE.MathUtils.smoothstep(-z, 18.0, 62.0) * 0.58;

  const mountainStart = THREE.MathUtils.smoothstep(dist, 38.0, 96.0);
  const farPeaks = THREE.MathUtils.smoothstep(dist, 68.0, 128.0);
  // Gently taper extreme outer edges of the plane so distant peaks never clip the top camera frustum
  const outerTaper = 1.0 - THREE.MathUtils.smoothstep(dist, 118.0, 142.0);

  const ridge1 = ridgedFbm(x * 0.018 + 3.7, z * 0.018 + 8.1, 4);
  const ridge2 = ridgedFbm(x * 0.036 - 11.2, z * 0.036 + 4.4, 3);

  let mountains =
    ((ridge1 * 24.0 + ridge2 * 7.5) * mountainStart + ridge1 * 14.0 * farPeaks) * outerTaper;

  mountains *= (1.0 - approachPass * 0.85) * (1.0 - rearSaddle);

  let h = 0.06 + peninsula + valleyRoll + mountains;
  h = THREE.MathUtils.lerp(h, -1.15, effectiveLake);

  return h;
}

function getTerrainSlope(x, z) {
  const e = 1.2;
  const hx = (getTerrainHeight(x + e, z) - getTerrainHeight(x - e, z)) / (2 * e);
  const hz = (getTerrainHeight(x, z + e) - getTerrainHeight(x, z - e)) / (2 * e);
  return Math.hypot(hx, hz);
}

function mergeSimpleGeometries(geometries) {
  let totalVerts = 0;
  let totalIndices = 0;
  for (const g of geometries) {
    totalVerts += g.attributes.position.count;
    totalIndices += g.index ? g.index.count : g.attributes.position.count;
  }

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const indices = new Uint32Array(totalIndices);

  let vOffset = 0;
  let iOffset = 0;
  for (const g of geometries) {
    const pos = g.attributes.position;
    const norm = g.attributes.normal;
    positions.set(pos.array, vOffset * 3);
    normals.set(norm.array, vOffset * 3);

    if (g.index) {
      const idx = g.index.array;
      for (let i = 0; i < idx.length; i++) indices[iOffset + i] = idx[i] + vOffset;
      iOffset += idx.length;
    } else {
      for (let i = 0; i < pos.count; i++) indices[iOffset + i] = i + vOffset;
      iOffset += pos.count;
    }
    vOffset += pos.count;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setIndex(new THREE.BufferAttribute(indices, 1));
  return merged;
}

/**
 * Builds an organic, ruffled 5-tier alpine spruce geometry (NO flat cartoon cones!).
 * Includes an extended root trunk (-1.15 below y=0) so trees sit solidly rooted on slopes.
 */
function createOrganicAlpineSpruceGeometry() {
  const parts = [];

  // Rooted bark trunk extending down into the snowbank
  const trunk = new THREE.CylinderGeometry(0.1, 0.22, 2.3, 6);
  trunk.translate(0, 0.05, 0);
  parts.push(trunk);

  const tiers = [
    { y: 1.45, r: 1.52, h: 2.1, lobes: 9 },
    { y: 2.45, r: 1.32, h: 1.95, lobes: 9 },
    { y: 3.45, r: 1.06, h: 1.8, lobes: 8 },
    { y: 4.35, r: 0.78, h: 1.55, lobes: 7 },
    { y: 5.15, r: 0.48, h: 1.35, lobes: 6 }
  ];

  for (let tIdx = 0; tIdx < tiers.length; tIdx++) {
    const t = tiers[tIdx];
    const cone = new THREE.ConeGeometry(t.r, t.h, t.lobes * 2, 3);
    const pos = cone.attributes.position;

    for (let i = 0; i < pos.count; i++) {
      let vx = pos.getX(i);
      let vy = pos.getY(i);
      let vz = pos.getZ(i);
      const rad = Math.hypot(vx, vz);
      const angle = Math.atan2(vz, vx);
      const yNorm = (vy + t.h * 0.5) / t.h; // 0 at skirt bottom, 1 at tip

      // Ruffled organic bough lobes + natural drooping outer branch tips
      const lobe = 1.0 + 0.22 * Math.sin(angle * t.lobes + tIdx * 1.9) * (1.0 - yNorm * 0.7);
      const jitter = 1.0 + 0.09 * Math.cos(angle * 3.0 + vy * 4.0 + tIdx);
      const droop = -0.22 * (1.0 - yNorm) * (rad / Math.max(t.r, 0.01));

      vx *= lobe * jitter;
      vz *= lobe * jitter;
      vy += droop;

      pos.setXYZ(i, vx, vy + t.y, vz);
    }
    cone.computeVertexNormals();
    parts.push(cone);
  }

  return mergeSimpleGeometries(parts);
}

/**
 * Builds the complete cinematic Alpine Winter World.
 */
export function createWinterEnvironment(quality) {
  const group = new THREE.Group();
  group.name = 'WinterWorldEnvironment';

  const disposables = [];
  const rand = mulberry32(20261225);

  const LAKE_Y = -0.22;
  const FOG_COLOR = new THREE.Color('#040a1a');
  const FOG_DENSITY = 0.0082;
  const MOON_DIR = new THREE.Vector3(-0.36, 0.36, -0.86).normalize();

  const villageCenters = [
    new THREE.Vector3(-22.5, 0, -14.5), // Left alpine hillside hamlet + chapel
    new THREE.Vector3(23.5, 0, -16.5),  // Right lakeside chalet cluster
    new THREE.Vector3(-4.5, 0, -34.0)   // Distant valley-floor hamlet
  ];
  for (const vc of villageCenters) {
    vc.y = getTerrainHeight(vc.x, vc.z);
  }

  // =========================================================================
  // 1. SCULPTED SNOWY VALLEY & ALPINE MOUNTAIN RANGES
  // =========================================================================
  const segs = quality.terrainSegments;
  const terrainGeo = new THREE.PlaneGeometry(290, 290, segs, segs);
  terrainGeo.rotateX(-Math.PI / 2);

  const tPos = terrainGeo.attributes.position;
  for (let i = 0; i < tPos.count; i++) {
    const x = tPos.getX(i);
    const z = tPos.getZ(i);
    tPos.setY(i, getTerrainHeight(x, z));
  }
  terrainGeo.computeVertexNormals();
  disposables.push(terrainGeo);

  const terrainMat = new THREE.ShaderMaterial({
    transparent: false,
    depthWrite: true,
    uniforms: {
      uTime: { value: 0 },
      uReveal: { value: 0.1 },
      uTreeGlow: { value: 0.0 },
      uPulse: { value: 0.0 },
      uExplosion: { value: 0.0 },
      uFogColor: { value: FOG_COLOR },
      uFogDensity: { value: FOG_DENSITY },
      uMoonDir: { value: MOON_DIR },
      uVillageA: { value: villageCenters[0] },
      uVillageB: { value: villageCenters[1] },
      uVillageC: { value: villageCenters[2] }
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying float vFogDepth;

      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vNormal = normalize(mat3(modelMatrix) * normal);
        vec4 mvPos = viewMatrix * worldPos;
        vFogDepth = -mvPos.z;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uReveal;
      uniform float uTreeGlow;
      uniform float uPulse;
      uniform float uExplosion;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform vec3 uMoonDir;
      uniform vec3 uVillageA;
      uniform vec3 uVillageB;
      uniform vec3 uVillageC;

      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying float vFogDepth;

      float hash21(vec2 p) {
        p = fract(p * vec2(234.34, 435.345));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        vec3 N = normalize(vNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        float distFromCenter = length(vWorldPos.xz);

        float drift = noise(vWorldPos.xz * 0.24) * 0.6 + noise(vWorldPos.xz * 0.9) * 0.4;
        float fine = noise(vWorldPos.xz * 3.4);

        // Alpine snow vs dark midnight granite cliff strata
        float slope = clamp(N.y, 0.0, 1.0);
        float snowMask = smoothstep(0.54, 0.84, slope + (drift - 0.5) * 0.18);
        snowMask = max(snowMask, smoothstep(14.0, 28.0, vWorldPos.y) * 0.72);
        snowMask = mix(snowMask, 1.0, 1.0 - smoothstep(14.0, 32.0, distFromCenter));

        // Moody, cinematic moonlit alpine winter palette (controlled values -> never blown out!)
        vec3 snowShadow = vec3(0.032, 0.064, 0.145);
        vec3 snowLit = vec3(0.24, 0.37, 0.56);
        vec3 graniteColor = vec3(0.028, 0.045, 0.088);

        float ndl = max(dot(N, uMoonDir), 0.0);
        float wrapMoon = clamp((dot(N, uMoonDir) + 0.32) / 1.32, 0.0, 1.0);
        float hemi = clamp(N.y * 0.5 + 0.5, 0.0, 1.0);

        vec3 snowCol = mix(snowShadow, snowLit, wrapMoon * 0.58 + hemi * 0.18);
        // Subtle crisp silver-blue rim along mountain ridges
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.4);
        snowCol += vec3(0.22, 0.44, 0.72) * fresnel * (0.12 + ndl * 0.22);

        vec3 rockCol = graniteColor * (0.48 + 0.65 * wrapMoon);
        vec3 col = mix(rockCol, snowCol, snowMask);

        // Soft emerald aurora reflection grazing upper snowy peaks
        float auroraCatch = smoothstep(5.0, 26.0, vWorldPos.y) * snowMask * (0.5 + 0.5 * sin(uTime * 0.24 + vWorldPos.x * 0.045));
        col += vec3(0.02, 0.18, 0.16) * auroraCatch * 0.42 * uReveal;

        // Controlled, rich golden-amber light pool cast onto the snow beneath the Hero Tree
        float treeDist = length(vWorldPos.xz);
        float nearGold = exp(-treeDist * treeDist * 0.015);
        float midGold = exp(-treeDist * treeDist * 0.0028);
        float emeraldPool = exp(-treeDist * treeDist * 0.006);

        // Natural contact shadow directly underneath the lower evergreen skirt
        float underTreeAO = 1.0 - 0.62 * exp(-treeDist * treeDist * 0.12) * (1.0 - uExplosion * 0.75);
        col *= underTreeAO;

        float shimmer = 0.94 + 0.06 * sin(uTime * 1.7 - treeDist * 0.42);
        vec3 treeLight = vec3(0.88, 0.58, 0.22) * nearGold * (0.36 + uPulse * 0.28 + uExplosion * 0.24)
                       + vec3(0.75, 0.54, 0.26) * midGold * (0.14 + uPulse * 0.14 + uExplosion * 0.22)
                       + vec3(0.04, 0.42, 0.30) * emeraldPool * (0.12 + uPulse * 0.1);
        col += treeLight * uTreeGlow * shimmer * (0.55 + 0.45 * snowMask);

        // Warm amber snow pools beneath the distant illuminated Christmas villages
        float vDistA = length(vWorldPos.xz - uVillageA.xz);
        float vDistB = length(vWorldPos.xz - uVillageB.xz);
        float vDistC = length(vWorldPos.xz - uVillageC.xz);
        float vGlow = exp(-vDistA * vDistA * 0.016) * 0.36
                    + exp(-vDistB * vDistB * 0.018) * 0.34
                    + exp(-vDistC * vDistC * 0.014) * 0.30;
        col += vec3(0.95, 0.56, 0.20) * vGlow * uReveal;

        // Delicate crystalline snow glints in moonlight & golden tree spill
        vec2 glintGrid = vWorldPos.xz * 7.8;
        vec2 gCell = floor(glintGrid);
        vec2 gLocal = fract(glintGrid) - 0.5;
        float gRand = hash21(gCell);
        float gDot = smoothstep(0.17, 0.02, length(gLocal));
        float gSpark = step(0.976, gRand) * gDot * pow(0.5 + 0.5 * sin(uTime * 2.5 + gRand * 80.0 + dot(V.xz, vec2(4.0))), 5.0);
        float gMask = (1.0 - smoothstep(10.0, 48.0, vFogDepth)) * snowMask;
        col += mix(vec3(0.68, 0.88, 1.0), vec3(1.0, 0.84, 0.54), nearGold) * gSpark * gMask * 0.7 * uReveal;

        col *= (0.93 + fine * 0.14);
        col *= (0.10 + 0.90 * uReveal);

        // Seamless multi-layered atmospheric valley fog
        float fogFactor = 1.0 - exp(-pow(vFogDepth * uFogDensity, 1.8));
        vec3 horizonFog = mix(uFogColor, vec3(0.05, 0.12, 0.24), smoothstep(0.0, 22.0, vWorldPos.y) * 0.55);
        horizonFog += vec3(0.01, 0.08, 0.09) * uReveal * 0.45;
        col = mix(col, horizonFog, clamp(fogFactor, 0.0, 0.96));

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  disposables.push(terrainMat);
  group.add(new THREE.Mesh(terrainGeo, terrainMat));

  // =========================================================================
  // 2. DEEP OBSIDIAN-SAPPHIRE MIRROR FROZEN LAKE WITH RICH GOLDEN REFLECTIONS
  // =========================================================================
  const lakeGeo = new THREE.PlaneGeometry(76, 54, 1, 1);
  lakeGeo.rotateX(-Math.PI / 2);
  disposables.push(lakeGeo);

  const lakeMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: true,
    uniforms: {
      uTime: { value: 0 },
      uReveal: { value: 0.1 },
      uTreeGlow: { value: 0.0 },
      uPulse: { value: 0.0 },
      uExplosion: { value: 0.0 },
      uStarReveal: { value: 0.0 },
      uFogColor: { value: FOG_COLOR },
      uFogDensity: { value: FOG_DENSITY }
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying float vFogDepth;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vec4 mvPos = viewMatrix * worldPos;
        vFogDepth = -mvPos.z;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uReveal;
      uniform float uTreeGlow;
      uniform float uPulse;
      uniform float uExplosion;
      uniform float uStarReveal;
      uniform vec3 uFogColor;
      uniform float uFogDensity;

      varying vec3 vWorldPos;
      varying float vFogDepth;

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.5);
        return fract(p.x * p.y);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p = p * 2.05 + vec2(3.1, 1.7);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 V = normalize(cameraPosition - vWorldPos);

        float n1 = fbm(vWorldPos.xz * 0.22);
        float n2 = fbm(vWorldPos.xz * 0.88 + vec2(n1 * 1.2));
        float frostPatch = smoothstep(0.56, 0.84, n1);

        // Very fine subtle glacial ice cracks (never loud or noisy)
        float crackRaw = abs(fbm(vWorldPos.xz * 0.58 + vec2(1.4, -2.3)) - 0.5);
        float cracks = smoothstep(0.015, 0.002, crackRaw) * 0.14;

        vec3 iceN = normalize(vec3((n2 - 0.5) * 0.042, 1.0, (n1 - 0.5) * 0.042));
        float fresnel = pow(1.0 - max(dot(iceN, V), 0.0), 3.0);
        float reflStrength = mix(0.42, 0.96, fresnel) * (1.0 - frostPatch * 0.36);

        // Deep dark obsidian-sapphire mirror ice for dramatic luxury contrast
        vec3 deepIce = vec3(0.012, 0.028, 0.072);
        vec3 frostSnow = vec3(0.12, 0.20, 0.34);
        vec3 col = mix(deepIce, frostSnow, frostPatch * 0.35) + vec3(0.24, 0.44, 0.70) * cracks;

        vec3 R = reflect(-V, iceN);
        float denom = max(dot(R.xz, R.xz), 0.0001);
        float tAxis = -dot(vWorldPos.xz, R.xz) / denom;

        vec3 reflectionCol = vec3(0.0);
        if (tAxis > 0.0) {
          vec3 closest = vWorldPos + R * tAxis;
          float radialErr = length(closest.xz);
          float h = closest.y;

          // Reflected Christmas Tree golden-emerald silhouette
          float hNorm = clamp((h - 0.5) / 15.2, 0.0, 1.0);
          float coneR = 5.0 * pow(1.0 - hNorm, 0.92) + 0.45;
          float inTreeH = smoothstep(-0.2, 1.0, h) * (1.0 - smoothstep(14.8, 16.5, h));
          float treeBlur = 1.0 + tAxis * 0.025 + frostPatch * 0.7;
          float treeMask = exp(-pow(radialErr / (coneR * 0.68 * treeBlur), 2.0)) * inTreeH;

          // Shimmering fairy-light reflections dancing down the ice
          float shimmerA = 0.5 + 0.5 * sin(h * 3.4 + vWorldPos.x * 1.8 + uTime * 2.1);
          float shimmerB = 0.5 + 0.5 * sin(h * 7.2 - vWorldPos.z * 2.2 - uTime * 1.5);
          float lightsRefl = pow(shimmerA * shimmerB, 1.4);

          vec3 treeRefl = mix(vec3(0.04, 0.36, 0.26), vec3(1.0, 0.72, 0.30), 0.52 + 0.48 * lightsRefl);
          reflectionCol += treeRefl * treeMask * (0.95 + uPulse * 0.75) * uTreeGlow * (1.0 - uExplosion * 0.4);

          // Reflected Crown Star golden shimmer streak
          float starDy = (h - 16.4) / (2.0 + frostPatch * 1.5);
          float starDx = radialErr / (1.4 + tAxis * 0.04);
          float starRefl = exp(-(starDx * starDx + starDy * starDy * 0.38));
          reflectionCol += vec3(1.0, 0.84, 0.48) * starRefl * (1.25 + uPulse * 0.65) * uStarReveal;

          // Golden cosmic explosion shimmer on the mirror lake
          float explGlow = exp(-pow(radialErr / 14.5, 2.0)) * smoothstep(-1.0, 12.0, h) * (1.0 - smoothstep(16.0, 28.0, h));
          reflectionCol += vec3(1.0, 0.76, 0.38) * explGlow * uExplosion * 0.95;
        }

        // Reflected Emerald & Cyan Northern Lights rippling across the dark ice
        float auroraWave = sin(R.x * 4.2 + uTime * 0.24) * 0.5 + 0.5;
        float auroraBand = smoothstep(0.04, 0.38, R.y) * (1.0 - smoothstep(0.38, 0.82, R.y));
        vec3 auroraRefl = mix(vec3(0.0, 0.75, 0.52), vec3(0.24, 0.70, 0.96), auroraWave) * auroraBand * 0.42 * uReveal;
        reflectionCol += auroraRefl;

        // Subtle sky gradient reflection
        float skyGrad = smoothstep(0.0, 0.65, R.y);
        reflectionCol += mix(vec3(0.06, 0.13, 0.26), vec3(0.02, 0.05, 0.12), skyGrad) * 0.45 * uReveal;

        col += reflectionCol * reflStrength;
        col *= (0.12 + 0.88 * uReveal);

        float fogFactor = 1.0 - exp(-pow(vFogDepth * uFogDensity, 1.8));
        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 0.96));

        gl_FragColor = vec4(col, 0.98);
      }
    `
  });
  disposables.push(lakeMat);

  const lakeMesh = new THREE.Mesh(lakeGeo, lakeMat);
  lakeMesh.position.set(1.0, LAKE_Y, 15.0);
  group.add(lakeMesh);

  // =========================================================================
  // 3. REALISTIC SNOW-DUSTED ALPINE PINE FORESTS (1 Unified Custom Shader)
  // =========================================================================
  const forestGeo = createOrganicAlpineSpruceGeometry();
  disposables.push(forestGeo);

  const forestMat = new THREE.ShaderMaterial({
    uniforms: {
      uReveal: { value: 0.1 },
      uTreeGlow: { value: 0.0 },
      uMoonDir: { value: MOON_DIR },
      uFogColor: { value: FOG_COLOR },
      uFogDensity: { value: FOG_DENSITY }
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying float vFogDepth;
      varying vec3 vInstColor;

      void main() {
        #ifdef USE_INSTANCING_COLOR
          vInstColor = instanceColor;
        #else
          vInstColor = vec3(0.06, 0.18, 0.14);
        #endif

        vec4 wp = vec4(position, 1.0);
        vec3 wn = normal;
        #ifdef USE_INSTANCING
          wp = instanceMatrix * wp;
          wn = mat3(instanceMatrix) * wn;
        #endif
        wp = modelMatrix * wp;
        vWorldPos = wp.xyz;
        vNormal = normalize(mat3(modelMatrix) * wn);

        vec4 mv = viewMatrix * wp;
        vFogDepth = -mv.z;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uReveal;
      uniform float uTreeGlow;
      uniform vec3 uMoonDir;
      uniform vec3 uFogColor;
      uniform float uFogDensity;

      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying float vFogDepth;
      varying vec3 vInstColor;

      void main() {
        vec3 N = normalize(vNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);

        // Soft, organic snow resting naturally on upward-facing pine bough surfaces
        float snowNoise = 0.5 + 0.5 * sin(vWorldPos.x * 2.1 + vWorldPos.z * 1.9 + vWorldPos.y * 1.4);
        float snowMask = smoothstep(0.44, 0.82, N.y + (snowNoise - 0.5) * 0.22) * 0.62;

        // Moonlight diffuse + cool rim grazing snow-dusted pines
        float wrapMoon = clamp((dot(N, uMoonDir) + 0.30) / 1.30, 0.0, 1.0);
        float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0);

        vec3 pineCol = vInstColor * (0.42 + 0.68 * wrapMoon);
        vec3 snowCol = mix(vec3(0.06, 0.13, 0.26), vec3(0.26, 0.42, 0.64), wrapMoon);
        vec3 col = mix(pineCol, snowCol, snowMask);

        // Subtle cool sapphire moonlight rim
        col += vec3(0.14, 0.30, 0.55) * rim * 0.16;

        // Subtle warm golden grazing rim light from the Hero Christmas Tree (preserves deep pine contrast!)
        float distTree = length(vWorldPos.xz);
        vec3 toTree = normalize(vec3(0.0, 6.5, 0.0) - vWorldPos);
        float faceTree = pow(max(dot(N, toTree), 0.0), 1.8);
        float warmFalloff = exp(-distTree * distTree * 0.0032);
        col += vec3(0.92, 0.62, 0.24) * warmFalloff * faceTree * 0.20 * uTreeGlow;

        col *= (0.10 + 0.90 * uReveal);

        // Identical atmospheric valley fog so distant pine forests fade cinematically into alpine mist
        float fogFactor = 1.0 - exp(-pow(vFogDepth * uFogDensity, 1.8));
        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 0.96));

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  disposables.push(forestMat);

  const forestMatrices = [];
  const dummy = new THREE.Object3D();

  // Strict validation: ONLY place pines on gentle snowy valley floors & soft lower hills
  // (Eliminates ALL floating trees on steep cliffs!)
  function isValidPineSpot(x, z) {
    const distCenter = Math.hypot(x, z);
    if (distCenter < 11.8) return false;

    // Keep hero & intro sightline corridor wide open
    if (z > 3 && z < 66 && Math.abs(x) < 11.2) return false;

    const y = getTerrainHeight(x, z);
    if (y < LAKE_Y + 0.22) return false;
    if (y > 7.5) return false; // Stay below steep rocky alpine slopes!

    const slope = getTerrainSlope(x, z);
    if (slope > 0.34) return false; // Never float on steep ridges!

    for (const vc of villageCenters) {
      if (Math.hypot(x - vc.x, z - vc.z) < 5.8) return false;
    }
    return true;
  }

  // Curated cinematic framing pines flanking the valley & lake edges
  const curatedPines = [
    [-14.8, 22.0, 1.32],
    [-19.5, 29.5, 1.5],
    [-16.0, 38.0, 1.42],
    [-13.8, 47.0, 1.55],
    [15.2, 22.5, 1.28],
    [19.2, 30.5, 1.48],
    [15.5, 39.0, 1.38],
    [14.2, 47.5, 1.5],
    [-14.2, 10.0, 1.18],
    [16.0, 10.5, 1.22],
    [-13.8, -8.5, 1.3],
    [14.2, -9.0, 1.28]
  ];

  for (const [fx, fz, fScale] of curatedPines) {
    const fy = getTerrainHeight(fx, fz);
    if (fy >= LAKE_Y + 0.12 && getTerrainSlope(fx, fz) < 0.42) {
      dummy.position.set(fx, fy - 0.35, fz);
      dummy.rotation.set((rand() - 0.5) * 0.05, rand() * Math.PI * 2, (rand() - 0.5) * 0.05);
      dummy.scale.set(fScale * 0.95, fScale * (0.95 + rand() * 0.22), fScale * 0.95);
      dummy.updateMatrix();
      forestMatrices.push(dummy.matrix.clone());
    }
  }

  let attempts = 0;
  const maxPines = quality.forestCount;
  while (forestMatrices.length < maxPines && attempts < maxPines * 18) {
    attempts++;
    const angle = rand() * Math.PI * 2;
    const radius = 12.2 + Math.pow(rand(), 0.72) * 58.0;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius - 3.0;

    if (!isValidPineSpot(x, z)) continue;

    const y = getTerrainHeight(x, z);
    const scale = 0.68 + Math.pow(rand(), 1.3) * 1.12;
    // Embed firmly into the snowbank (-0.42) so zero trunks ever lift off terrain
    dummy.position.set(x, y - 0.42, z);
    dummy.rotation.set((rand() - 0.5) * 0.06, rand() * Math.PI * 2, (rand() - 0.5) * 0.06);
    dummy.scale.set(
      scale * (0.88 + rand() * 0.24),
      scale * (0.9 + rand() * 0.34),
      scale * (0.88 + rand() * 0.24)
    );
    dummy.updateMatrix();
    forestMatrices.push(dummy.matrix.clone());
  }

  const forestMesh = new THREE.InstancedMesh(forestGeo, forestMat, forestMatrices.length);
  const pineColor = new THREE.Color();
  for (let i = 0; i < forestMatrices.length; i++) {
    forestMesh.setMatrixAt(i, forestMatrices[i]);
    // Rich dark alpine pine emerald-teal variation
    pineColor.setHSL(0.45 + (rand() - 0.5) * 0.05, 0.48, 0.08 + rand() * 0.06);
    forestMesh.setColorAt(i, pineColor);
  }
  forestMesh.instanceMatrix.needsUpdate = true;
  forestMesh.instanceColor.needsUpdate = true;
  group.add(forestMesh);

  // =========================================================================
  // 4. DISTANT ILLUMINATED ALPINE CHRISTMAS VILLAGES
  // =========================================================================
  const villageGroup = new THREE.Group();
  villageGroup.name = 'ChristmasVillages';
  group.add(villageGroup);

  const wallParts = [];
  const roofParts = [];
  const windowParts = [];
  const lanternPositions = [];

  function addChalet(cx, cz, scale, rotY) {
    const cy = getTerrainHeight(cx, cz);
    const w = 1.45 * scale;
    const h = 1.05 * scale;
    const d = 1.25 * scale;

    const mat4 = new THREE.Matrix4()
      .makeTranslation(cx, cy - 0.24, cz)
      .multiply(new THREE.Matrix4().makeRotationY(rotY));

    const body = new THREE.BoxGeometry(w, h + 0.3, d);
    body.translate(0, (h + 0.3) * 0.5 - 0.15, 0);
    body.applyMatrix4(mat4);
    wallParts.push(body);

    const roof = new THREE.ConeGeometry(Math.max(w, d) * 0.88, h * 0.9, 4);
    roof.rotateY(Math.PI * 0.25);
    roof.translate(0, h + h * 0.42, 0);
    roof.applyMatrix4(mat4);
    roofParts.push(roof);

    const chim = new THREE.BoxGeometry(0.18 * scale, 0.55 * scale, 0.18 * scale);
    chim.translate(w * 0.25, h + h * 0.52, -d * 0.12);
    chim.applyMatrix4(mat4);
    wallParts.push(chim);

    const winW = 0.22 * scale;
    const winH = 0.28 * scale;
    const winOffsets = [
      [-w * 0.24, h * 0.52, d * 0.505],
      [w * 0.24, h * 0.52, d * 0.505],
      [0, h * 0.78, d * 0.505],
      [w * 0.505, h * 0.52, 0]
    ];
    for (const [wx, wy, wz] of winOffsets) {
      const wg = new THREE.BoxGeometry(
        Math.abs(wx) > w * 0.4 ? 0.04 : winW,
        winH,
        Math.abs(wx) > w * 0.4 ? winW : 0.04
      );
      wg.translate(wx, wy, wz);
      wg.applyMatrix4(mat4);
      windowParts.push(wg);
    }

    lanternPositions.push(
      cx + Math.cos(rotY) * 1.1 * scale,
      cy + 0.65 * scale,
      cz + Math.sin(rotY) * 1.1 * scale
    );
  }

  function addVillageChapel(cx, cz, scale) {
    const cy = getTerrainHeight(cx, cz);
    const mat4 = new THREE.Matrix4().makeTranslation(cx, cy - 0.25, cz);

    const nave = new THREE.BoxGeometry(1.7 * scale, 1.7 * scale, 2.4 * scale);
    nave.translate(0, 0.75 * scale, 0);
    nave.applyMatrix4(mat4);
    wallParts.push(nave);

    const tower = new THREE.BoxGeometry(0.92 * scale, 3.4 * scale, 0.92 * scale);
    tower.translate(0, 1.65 * scale, 0.85 * scale);
    tower.applyMatrix4(mat4);
    wallParts.push(tower);

    const spire = new THREE.ConeGeometry(0.68 * scale, 2.5 * scale, 4);
    spire.rotateY(Math.PI * 0.25);
    spire.translate(0, 4.5 * scale, 0.85 * scale);
    spire.applyMatrix4(mat4);
    roofParts.push(spire);

    const belfry = new THREE.BoxGeometry(0.42 * scale, 0.55 * scale, 0.98 * scale);
    belfry.translate(0, 2.8 * scale, 0.85 * scale);
    belfry.applyMatrix4(mat4);
    windowParts.push(belfry);

    const naveWin = new THREE.BoxGeometry(1.75 * scale, 0.52 * scale, 0.34 * scale);
    naveWin.translate(0, 0.85 * scale, -0.3 * scale);
    naveWin.applyMatrix4(mat4);
    windowParts.push(naveWin);

    lanternPositions.push(cx, cy + 2.8 * scale, cz + 0.85 * scale);
  }

  addVillageChapel(villageCenters[0].x, villageCenters[0].z, 1.08);

  const housesPerCluster = Math.max(3, Math.floor(quality.villageHouses / 3));
  for (let c = 0; c < villageCenters.length; c++) {
    const center = villageCenters[c];
    for (let h = 0; h < housesPerCluster; h++) {
      const a = (h / housesPerCluster) * Math.PI * 2 + c * 0.9 + (rand() - 0.5) * 0.4;
      const rad = 2.6 + rand() * 3.8;
      const hx = center.x + Math.cos(a) * rad;
      const hz = center.z + Math.sin(a) * rad;
      if (getTerrainHeight(hx, hz) < LAKE_Y + 0.16) continue;
      const faceTree = Math.atan2(-hx, -hz) + (rand() - 0.5) * 0.7;
      addChalet(hx, hz, 0.78 + rand() * 0.4, faceTree);
    }
  }

  const villageWallsGeo = mergeSimpleGeometries(wallParts);
  const villageRoofsGeo = mergeSimpleGeometries(roofParts);
  const villageWindowsGeo = mergeSimpleGeometries(windowParts);
  disposables.push(villageWallsGeo, villageRoofsGeo, villageWindowsGeo);

  const villageWallMat = new THREE.MeshStandardMaterial({
    color: '#19151a',
    roughness: 0.92,
    metalness: 0.04
  });
  const villageRoofMat = new THREE.MeshStandardMaterial({
    color: '#6e8db5',
    roughness: 0.75,
    metalness: 0.04,
    emissive: '#0c1c34',
    emissiveIntensity: 0.35
  });
  const villageWindowMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uReveal: { value: 0.15 },
      uBoost: { value: 0.0 }
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uReveal;
      uniform float uBoost;
      varying vec3 vWorldPos;
      void main() {
        float seed = fract(sin(dot(floor(vWorldPos.xz * 1.3), vec2(12.9898, 78.233))) * 43758.5453);
        float flicker = 0.86 + 0.14 * sin(uTime * (1.8 + seed * 2.5) + seed * 20.0);
        vec3 warmGold = mix(vec3(1.0, 0.62, 0.22), vec3(1.0, 0.86, 0.50), seed);
        vec3 col = warmGold * (1.55 + uBoost * 1.1) * flicker * (0.2 + 0.8 * uReveal);
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  disposables.push(villageWallMat, villageRoofMat, villageWindowMat);

  villageGroup.add(
    new THREE.Mesh(villageWallsGeo, villageWallMat),
    new THREE.Mesh(villageRoofsGeo, villageRoofMat),
    new THREE.Mesh(villageWindowsGeo, villageWindowMat)
  );

  const lanternGeo = new THREE.BufferGeometry();
  lanternGeo.setAttribute('position', new THREE.Float32BufferAttribute(lanternPositions, 3));
  const lanternPhases = new Float32Array(lanternPositions.length / 3);
  for (let i = 0; i < lanternPhases.length; i++) lanternPhases[i] = rand() * Math.PI * 2;
  lanternGeo.setAttribute('aPhase', new THREE.BufferAttribute(lanternPhases, 1));
  disposables.push(lanternGeo);

  const lanternMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uReveal: { value: 0.15 },
      uBoost: { value: 0.0 },
      uPixelRatio: { value: quality.pixelRatio }
    },
    vertexShader: /* glsl */ `
      attribute float aPhase;
      uniform float uTime;
      uniform float uPixelRatio;
      varying float vTwinkle;
      void main() {
        vTwinkle = 0.84 + 0.16 * sin(uTime * 1.7 + aPhase);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = 18.0 * uPixelRatio * (38.0 / max(-mv.z, 2.0));
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uReveal;
      uniform float uBoost;
      varying float vTwinkle;
      void main() {
        vec2 uv = gl_PointCoord - vec2(0.5);
        float d = length(uv);
        if (d > 0.5) discard;
        float core = exp(-d * d * 24.0);
        float halo = pow(smoothstep(0.5, 0.0, d), 2.2) * 0.42;
        vec3 col = mix(vec3(1.0, 0.62, 0.24), vec3(1.0, 0.90, 0.66), core);
        gl_FragColor = vec4(col * (1.2 + uBoost * 0.9), (core * 0.72 + halo) * vTwinkle * uReveal * 0.78);
      }
    `
  });
  disposables.push(lanternMat);
  villageGroup.add(new THREE.Points(lanternGeo, lanternMat));

  const villageHitGeo = new THREE.SphereGeometry(6.5, 10, 8);
  const villageHitMat = new THREE.MeshBasicMaterial({ visible: false });
  disposables.push(villageHitGeo, villageHitMat);
  const villageHitMesh = new THREE.Mesh(villageHitGeo, villageHitMat);
  villageHitMesh.position.set(villageCenters[0].x, villageCenters[0].y + 2.0, villageCenters[0].z);
  villageHitMesh.name = 'VillageHitCollider';
  villageGroup.add(villageHitMesh);

  // =========================================================================
  // 5. VOLUMETRIC DRIFTING VALLEY MIST RIBBONS
  // =========================================================================
  const mistCount = 12;
  const mistGeo = new THREE.PlaneGeometry(1, 1);
  disposables.push(mistGeo);

  const mistMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
    uniforms: {
      uTime: { value: 0 },
      uReveal: { value: 0.1 },
      uTreeGlow: { value: 0.0 }
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uReveal;
      uniform float uTreeGlow;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        vec2 centered = (vUv - 0.5) * 2.0;
        float radial = 1.0 - smoothstep(0.1, 1.0, length(centered));
        float n = noise(vUv * 3.4 + vec2(uTime * 0.032, -uTime * 0.014)) * 0.65
                + noise(vUv * 7.0 - vec2(uTime * 0.048, 0.0)) * 0.35;
        float mask = radial * radial * smoothstep(0.32, 0.86, n);

        float distTree = length(vWorldPos.xz);
        float warmTint = exp(-distTree * distTree * 0.0022) * uTreeGlow;
        vec3 mistCol = mix(vec3(0.08, 0.16, 0.32), vec3(0.88, 0.66, 0.34), warmTint * 0.52);
        mistCol += vec3(0.01, 0.16, 0.15) * 0.2;

        float alpha = mask * 0.13 * (0.28 + 0.72 * uReveal);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(mistCol, alpha);
      }
    `
  });
  disposables.push(mistMat);

  const mistPlanes = [];
  for (let i = 0; i < mistCount; i++) {
    const angle = (i / mistCount) * Math.PI * 2 + rand() * 0.3;
    const dist = 18 + rand() * 44;
    const w = 28 + rand() * 26;
    const h = 6.0 + rand() * 6.5;
    const m = new THREE.Mesh(mistGeo, mistMat);
    const mx = Math.cos(angle) * dist;
    const mz = Math.sin(angle) * dist - 6.0;
    const my = Math.max(LAKE_Y + 1.8, getTerrainHeight(mx, mz) + 1.5);
    m.position.set(mx, my, mz);
    m.scale.set(w, h, 1);
    m.lookAt(0, my, 24);
    m.userData = { baseX: mx, speed: 0.16 + rand() * 0.2, phase: rand() * Math.PI * 2 };
    group.add(m);
    mistPlanes.push(m);
  }

  let villageBoost = 0;

  return {
    group,
    villageHitMesh,
    villageCenters,
    setReveal(val) {
      terrainMat.uniforms.uReveal.value = val;
      lakeMat.uniforms.uReveal.value = val;
      forestMat.uniforms.uReveal.value = val;
      villageWindowMat.uniforms.uReveal.value = val;
      lanternMat.uniforms.uReveal.value = val;
      mistMat.uniforms.uReveal.value = val;
    },
    setTreeGlow(val) {
      terrainMat.uniforms.uTreeGlow.value = val;
      lakeMat.uniforms.uTreeGlow.value = val;
      forestMat.uniforms.uTreeGlow.value = val;
      mistMat.uniforms.uTreeGlow.value = val;
    },
    setStarReveal(val) {
      lakeMat.uniforms.uStarReveal.value = val;
    },
    setExplosion(val) {
      terrainMat.uniforms.uExplosion.value = val;
      lakeMat.uniforms.uExplosion.value = val;
    },
    triggerVillageGlow() {
      villageBoost = 1.0;
    },
    setPixelRatio(pr) {
      lanternMat.uniforms.uPixelRatio.value = pr;
    },
    update(elapsed, delta, pulse, reducedMotion) {
      const t = reducedMotion ? elapsed * 0.25 : elapsed;
      if (villageBoost > 0.001) {
        villageBoost = Math.max(0, villageBoost - delta * 0.45);
      }

      terrainMat.uniforms.uTime.value = t;
      terrainMat.uniforms.uPulse.value = pulse;
      lakeMat.uniforms.uTime.value = t;
      lakeMat.uniforms.uPulse.value = pulse;
      villageWindowMat.uniforms.uTime.value = t;
      villageWindowMat.uniforms.uBoost.value = villageBoost;
      lanternMat.uniforms.uTime.value = t;
      lanternMat.uniforms.uBoost.value = villageBoost;
      mistMat.uniforms.uTime.value = t;

      if (!reducedMotion) {
        for (const mp of mistPlanes) {
          mp.position.x =
            mp.userData.baseX + Math.sin(t * mp.userData.speed + mp.userData.phase) * 2.2;
        }
      }
    },
    dispose() {
      disposables.forEach((d) => d.dispose());
    }
  };
}
