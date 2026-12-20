import * as THREE from 'three';

/**
 * PRIORITY 4: SANTA'S NORTH POLE WORKSHOP — Interactive 3D Miniature World
 *
 * Self-contained cozy timber cabin interior illuminated by an animated shader fireplace,
 * frost-rimmed snowy windows, decorated workshop Christmas tree, shelves of presents,
 * and 5 interactive stations:
 * A. Gift Station
 * B. Toy Workshop (animated miniature steam train & spinning brass gears)
 * C. Animated Christmas Grandfather Clock (live clock hands & swinging pendulum)
 * D. Illuminated Christmas Wish List Lectern
 * E. Santa's Velvet Armchair beside the hearth
 */
export function createNorthPoleWorkshop() {
  const group = new THREE.Group();
  group.name = 'NorthPoleWorkshop';
  group.visible = false;

  const disposables = [];
  const interactiveMeshes = [];

  // Curated warm cabin & luxury holiday materials
  const matWarmWood = new THREE.MeshStandardMaterial({
    color: '#4a2e1d',
    roughness: 0.78,
    metalness: 0.06
  });
  const matDarkTimber = new THREE.MeshStandardMaterial({
    color: '#2d1a10',
    roughness: 0.84,
    metalness: 0.05
  });
  const matFloor = new THREE.MeshStandardMaterial({
    color: '#3b2416',
    roughness: 0.62,
    metalness: 0.08
  });
  const matStone = new THREE.MeshStandardMaterial({
    color: '#4a4f5a',
    roughness: 0.92,
    metalness: 0.05
  });
  const matVelvetRed = new THREE.MeshStandardMaterial({
    color: '#9c1426',
    roughness: 0.58,
    metalness: 0.1,
    emissive: '#33040a',
    emissiveIntensity: 0.25
  });
  const matEmeraldRug = new THREE.MeshStandardMaterial({
    color: '#0a3d2d',
    roughness: 0.85,
    metalness: 0.04
  });
  const matGold = new THREE.MeshStandardMaterial({
    color: '#f2c978',
    metalness: 0.9,
    roughness: 0.2,
    emissive: '#755014',
    emissiveIntensity: 0.28
  });
  const matParchment = new THREE.MeshStandardMaterial({
    color: '#ede0c2',
    roughness: 0.78,
    emissive: '#40321b',
    emissiveIntensity: 0.16
  });
  const matPine = new THREE.MeshStandardMaterial({
    color: '#0c4731',
    roughness: 0.76,
    metalness: 0.06,
    emissive: '#041c13',
    emissiveIntensity: 0.3
  });
  const matSnowTrim = new THREE.MeshStandardMaterial({
    color: '#d8e9ff',
    roughness: 0.72,
    emissive: '#1e3a5f',
    emissiveIntensity: 0.3
  });
  const matWarmBulb = new THREE.MeshStandardMaterial({
    color: '#fff4d4',
    emissive: '#ffd275',
    emissiveIntensity: 1.8
  });
  const giftMats = [
    matVelvetRed,
    new THREE.MeshStandardMaterial({ color: '#0d6346', roughness: 0.32, metalness: 0.24 }),
    new THREE.MeshStandardMaterial({ color: '#1b3e73', roughness: 0.32, metalness: 0.28 }),
    matGold
  ];

  disposables.push(
    matWarmWood,
    matDarkTimber,
    matFloor,
    matStone,
    matVelvetRed,
    matEmeraldRug,
    matGold,
    matParchment,
    matPine,
    matSnowTrim,
    matWarmBulb,
    giftMats[1],
    giftMats[2]
  );

  function addHitBox(parent, w, h, d, yOffset, stationKey) {
    const geo = new THREE.BoxGeometry(w, h, d);
    const mat = new THREE.MeshBasicMaterial({ visible: false });
    disposables.push(geo, mat);
    const m = new THREE.Mesh(geo, mat);
    m.position.y = yOffset;
    m.userData.station = stationKey;
    parent.add(m);
    interactiveMeshes.push(m);
    return m;
  }

  // =========================================================================
  // 1. COZY TIMBER WORKSHOP ROOM & FROSTED SNOWY WINDOWS
  // =========================================================================
  const floorGeo = new THREE.PlaneGeometry(18, 14);
  floorGeo.rotateX(-Math.PI / 2);
  const rugGeo = new THREE.PlaneGeometry(8.4, 5.4);
  rugGeo.rotateX(-Math.PI / 2);
  const rugBorderGeo = new THREE.PlaneGeometry(8.7, 5.7);
  rugBorderGeo.rotateX(-Math.PI / 2);
  const backWallGeo = new THREE.BoxGeometry(18, 8.6, 0.4);
  const sideWallGeo = new THREE.BoxGeometry(0.4, 8.6, 14);
  const beamGeo = new THREE.BoxGeometry(18, 0.42, 0.42);
  disposables.push(floorGeo, rugGeo, rugBorderGeo, backWallGeo, sideWallGeo, beamGeo);

  const floor = new THREE.Mesh(floorGeo, matFloor);
  const rugBorder = new THREE.Mesh(rugBorderGeo, matGold);
  rugBorder.position.set(0, 0.015, 0.6);
  const rug = new THREE.Mesh(rugGeo, matEmeraldRug);
  rug.position.set(0, 0.025, 0.6);
  const backWall = new THREE.Mesh(backWallGeo, matWarmWood);
  backWall.position.set(0, 4.3, -6.2);
  const leftWall = new THREE.Mesh(sideWallGeo, matWarmWood);
  leftWall.position.set(-8.8, 4.3, 0.6);
  const rightWall = new THREE.Mesh(sideWallGeo, matWarmWood);
  rightWall.position.set(8.8, 4.3, 0.6);
  const ceilingBeamA = new THREE.Mesh(beamGeo, matDarkTimber);
  ceilingBeamA.position.set(0, 7.9, -4.5);
  const ceilingBeamB = new THREE.Mesh(beamGeo, matDarkTimber);
  ceilingBeamB.position.set(0, 7.9, -0.5);
  group.add(floor, rugBorder, rug, backWall, leftWall, rightWall, ceilingBeamA, ceilingBeamB);

  // Two Frost-Rimmed Windows with animated winter night sky & falling snow shader!
  const winGlassGeo = new THREE.PlaneGeometry(2.8, 2.9);
  const winGlassMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }
      void main() {
        vec3 sky = mix(vec3(0.05, 0.14, 0.30), vec3(0.02, 0.05, 0.14), vUv.y);
        // Distant emerald aurora shimmer visible through the window
        float aur = exp(-pow((vUv.y - 0.65 - sin(vUv.x * 5.0 + uTime * 0.4) * 0.08) * 5.5, 2.0));
        sky += vec3(0.02, 0.55, 0.42) * aur * 0.45;

        // Animated falling snowflakes outside the frosted panes
        float snow = 0.0;
        for (int layer = 0; layer < 2; layer++) {
          float scale = layer == 0 ? 11.0 : 18.0;
          vec2 st = vUv * scale + vec2(sin(uTime * 0.6 + float(layer)) * 0.4, uTime * (0.9 + float(layer) * 0.45));
          vec2 cell = floor(st);
          vec2 loc = fract(st) - 0.5;
          float r = hash21(cell + float(layer) * 31.0);
          if (r > 0.72) {
            float d = length(loc - (vec2(r, fract(r * 13.7)) - 0.5) * 0.55);
            snow += smoothstep(0.14, 0.02, d) * 0.85;
          }
        }
        // Frosted crystalline edges on window border
        float edge = max(abs(vUv.x - 0.5), abs(vUv.y - 0.5));
        float frost = smoothstep(0.38, 0.5, edge) * 0.55;
        vec3 col = sky + vec3(0.92, 0.96, 1.0) * (snow + frost);
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  const mullionVGeo = new THREE.BoxGeometry(0.12, 3.05, 0.16);
  const mullionHGeo = new THREE.BoxGeometry(2.95, 0.12, 0.16);
  const sillGeo = new THREE.BoxGeometry(3.2, 0.18, 0.36);
  disposables.push(winGlassGeo, winGlassMat, mullionVGeo, mullionHGeo, sillGeo);

  for (const wx of [-4.2, 3.2]) {
    const winG = new THREE.Group();
    winG.position.set(wx, 4.4, -5.94);
    const pane = new THREE.Mesh(winGlassGeo, winGlassMat);
    const mv = new THREE.Mesh(mullionVGeo, matDarkTimber);
    const mh = new THREE.Mesh(mullionHGeo, matDarkTimber);
    const sill = new THREE.Mesh(sillGeo, matDarkTimber);
    sill.position.y = -1.52;
    const snowSill = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.12, 0.22), matSnowTrim);
    snowSill.position.set(0, -1.4, 0.06);
    disposables.push(snowSill.geometry);
    winG.add(pane, mv, mh, sill, snowSill);
    group.add(winG);
  }

  // Warm fairy-light garland draped along the back timber wall
  const bulbGeo = new THREE.SphereGeometry(0.08, 8, 8);
  disposables.push(bulbGeo);
  for (let i = 0; i < 22; i++) {
    const u = i / 21;
    const bx = -7.6 + u * 15.2;
    const by = 6.75 - Math.abs(Math.sin(u * Math.PI * 3)) * 0.55;
    const bulb = new THREE.Mesh(bulbGeo, matWarmBulb);
    bulb.position.set(bx, by, -5.85);
    group.add(bulb);
  }

  // =========================================================================
  // 2. CRACKLING STONE FIREPLACE WITH ANIMATED SHADER FLAMES
  // =========================================================================
  const hearthGroup = new THREE.Group();
  hearthGroup.position.set(-0.5, 0, -5.45);
  group.add(hearthGroup);

  const chimneyGeo = new THREE.BoxGeometry(3.4, 7.6, 1.3);
  const mantelGeo = new THREE.BoxGeometry(3.85, 0.26, 1.55);
  const fireboxGeo = new THREE.BoxGeometry(1.9, 1.65, 0.9);
  const logGeo = new THREE.CylinderGeometry(0.14, 0.16, 1.35, 8);
  logGeo.rotateZ(Math.PI / 2);
  const darkFireMat = new THREE.MeshBasicMaterial({ color: '#140804' });
  disposables.push(chimneyGeo, mantelGeo, fireboxGeo, logGeo, darkFireMat);

  const chimney = new THREE.Mesh(chimneyGeo, matStone);
  chimney.position.y = 3.8;
  const mantel = new THREE.Mesh(mantelGeo, matDarkTimber);
  mantel.position.set(0, 2.35, 0.12);
  const firebox = new THREE.Mesh(fireboxGeo, darkFireMat);
  firebox.position.set(0, 0.85, 0.35);
  const logA = new THREE.Mesh(logGeo, matDarkTimber);
  logA.position.set(0, 0.24, 0.45);
  logA.rotation.y = 0.25;
  const logB = new THREE.Mesh(logGeo, matDarkTimber);
  logB.position.set(0, 0.34, 0.48);
  logB.rotation.y = -0.3;
  hearthGroup.add(chimney, mantel, firebox, logA, logB);

  // Animated Procedural Shader Flames!
  const flameGeo = new THREE.PlaneGeometry(1.55, 1.45);
  const flameMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uBoost: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uBoost;
      varying vec2 vUv;
      void main() {
        vec2 uv = vUv;
        float sway = sin(uv.y * 6.0 - uTime * 7.5) * 0.08 * uv.y
                   + cos(uv.y * 11.0 - uTime * 11.0) * 0.04 * uv.y;
        float x = (uv.x - 0.5 + sway) * 2.2;
        float y = uv.y;
        float shape = (1.0 - y * 1.08) - abs(x) * (0.7 + y * 0.85);
        float flicker = 0.82 + 0.18 * sin(uTime * 14.0 + uv.x * 8.0);
        float alpha = smoothstep(0.0, 0.38, shape) * flicker * (1.0 + uBoost * 0.5);
        if (alpha < 0.02) discard;
        vec3 col = mix(vec3(1.0, 0.32, 0.04), vec3(1.0, 0.78, 0.24), smoothstep(0.05, 0.55, shape));
        col = mix(col, vec3(1.0, 0.98, 0.82), smoothstep(0.42, 0.75, shape));
        gl_FragColor = vec4(col * 1.45, clamp(alpha, 0.0, 0.95));
      }
    `
  });
  disposables.push(flameGeo, flameMat);
  const flames = new THREE.Mesh(flameGeo, flameMat);
  flames.position.set(0, 0.95, 0.82);
  hearthGroup.add(flames);

  // Hung crimson velvet stockings on mantel
  const sockGeo = new THREE.CapsuleGeometry(0.14, 0.32, 6, 8);
  disposables.push(sockGeo);
  for (const sx of [-1.1, -0.35, 0.35, 1.1]) {
    const sock = new THREE.Mesh(sockGeo, matVelvetRed);
    sock.position.set(sx, 1.98, 0.88);
    hearthGroup.add(sock);
  }

  // =========================================================================
  // 3. COZY INDOOR WORKSHOP CHRISTMAS TREE (Right Rear Corner)
  // =========================================================================
  const wTreeGroup = new THREE.Group();
  wTreeGroup.position.set(6.5, 0, -4.3);
  group.add(wTreeGroup);

  const wtTiers = [
    { y: 1.3, r: 1.55, h: 2.1 },
    { y: 2.4, r: 1.25, h: 1.85 },
    { y: 3.4, r: 0.92, h: 1.6 },
    { y: 4.3, r: 0.56, h: 1.3 }
  ];
  for (const tier of wtTiers) {
    const cGeo = new THREE.ConeGeometry(tier.r, tier.h, 12);
    disposables.push(cGeo);
    const m = new THREE.Mesh(cGeo, matPine);
    m.position.y = tier.y;
    wTreeGroup.add(m);
  }
  const wStarGeo = new THREE.OctahedronGeometry(0.32);
  disposables.push(wStarGeo);
  const wStar = new THREE.Mesh(wStarGeo, matWarmBulb);
  wStar.position.y = 5.15;
  wTreeGroup.add(wStar);

  // Tiny glowing tree ornaments
  const wOrnGeo = new THREE.SphereGeometry(0.11, 10, 8);
  disposables.push(wOrnGeo);
  for (let i = 0; i < 20; i++) {
    const h = 0.8 + (i / 20) * 3.6;
    const r = (1.5 - (h - 0.8) * 0.32) * 0.94;
    const a = i * 2.4;
    const orn = new THREE.Mesh(wOrnGeo, i % 2 === 0 ? matGold : matVelvetRed);
    orn.position.set(Math.cos(a) * r, h, Math.sin(a) * r);
    wTreeGroup.add(orn);
  }

  // =========================================================================
  // STATION A: GIFT STATION (Wrapping Table & Shelves of Presents — Left)
  // =========================================================================
  const giftStationGroup = new THREE.Group();
  giftStationGroup.position.set(-5.8, 0, -2.1);
  group.add(giftStationGroup);

  const tableTopGeo = new THREE.BoxGeometry(3.2, 0.16, 1.7);
  const legGeo = new THREE.BoxGeometry(0.16, 1.35, 0.16);
  const boxUnit = new THREE.BoxGeometry(1, 1, 1);
  disposables.push(tableTopGeo, legGeo, boxUnit);

  const tableTop = new THREE.Mesh(tableTopGeo, matWarmWood);
  tableTop.position.y = 1.35;
  giftStationGroup.add(tableTop);
  for (const [lx, lz] of [[-1.4, -0.68], [1.4, -0.68], [-1.4, 0.68], [1.4, 0.68]]) {
    const l = new THREE.Mesh(legGeo, matDarkTimber);
    l.position.set(lx, 0.67, lz);
    giftStationGroup.add(l);
  }

  const stationPresents = [];
  const pSpecs = [
    [-0.95, 1.72, 0.15, 0.56, 0.56, 0.56, 0],
    [-0.15, 1.76, -0.2, 0.68, 0.64, 0.62, 1],
    [0.78, 1.68, 0.18, 0.52, 0.48, 0.54, 2],
    [0.25, 2.28, -0.15, 0.44, 0.44, 0.44, 3],
    [-0.9, 0.34, 0.2, 0.66, 0.66, 0.66, 1],
    [0.45, 0.36, -0.1, 0.7, 0.7, 0.68, 0]
  ];
  const ribHUnit = new THREE.BoxGeometry(1.04, 1.04, 0.16);
  const ribVUnit = new THREE.BoxGeometry(0.16, 1.04, 1.04);
  disposables.push(ribHUnit, ribVUnit);
  for (const [px, py, pz, w, h, d, mi] of pSpecs) {
    const pg = new THREE.Group();
    pg.add(
      new THREE.Mesh(boxUnit, giftMats[mi]),
      new THREE.Mesh(ribHUnit, matGold),
      new THREE.Mesh(ribVUnit, matGold)
    );
    pg.scale.set(w, h, d);
    pg.position.set(px, py, pz);
    pg.rotation.y = (mi - 1.5) * 0.25;
    giftStationGroup.add(pg);
    stationPresents.push(pg);
  }
  addHitBox(giftStationGroup, 3.6, 2.8, 2.2, 1.4, 'giftStation');

  // =========================================================================
  // STATION B: TOY WORKSHOP (Animated Miniature Train & Spinning Brass Gears)
  // =========================================================================
  const toyBenchGroup = new THREE.Group();
  toyBenchGroup.position.set(4.2, 0, -1.2);
  group.add(toyBenchGroup);

  const benchTop = new THREE.Mesh(tableTopGeo, matWarmWood);
  benchTop.position.y = 1.35;
  toyBenchGroup.add(benchTop);
  for (const [lx, lz] of [[-1.4, -0.68], [1.4, -0.68], [-1.4, 0.68], [1.4, 0.68]]) {
    const l = new THREE.Mesh(legGeo, matDarkTimber);
    l.position.set(lx, 0.67, lz);
    toyBenchGroup.add(l);
  }

  // Circular Brass Track + Animated Toy Steam Train!
  const trackGeo = new THREE.TorusGeometry(0.68, 0.028, 8, 36);
  trackGeo.rotateX(Math.PI / 2);
  disposables.push(trackGeo);
  const track = new THREE.Mesh(trackGeo, matGold);
  track.position.set(-0.55, 1.46, 0);
  toyBenchGroup.add(track);

  const trainOrbit = new THREE.Group();
  trainOrbit.position.set(-0.55, 1.56, 0);
  toyBenchGroup.add(trainOrbit);

  const engineGeo = new THREE.BoxGeometry(0.22, 0.2, 0.38);
  const funnelGeo = new THREE.CylinderGeometry(0.04, 0.03, 0.14, 8);
  const carGeo = new THREE.BoxGeometry(0.2, 0.16, 0.28);
  disposables.push(engineGeo, funnelGeo, carGeo);

  const trainEngine = new THREE.Group();
  trainEngine.position.set(0.68, 0, 0);
  trainEngine.add(new THREE.Mesh(engineGeo, matVelvetRed));
  const funnel = new THREE.Mesh(funnelGeo, matGold);
  funnel.position.set(0, 0.15, 0.11);
  trainEngine.add(funnel);
  const trainCar = new THREE.Mesh(carGeo, giftMats[1]);
  trainCar.position.set(0.56, -0.02, -0.38);
  trainCar.rotation.y = -0.52;
  trainOrbit.add(trainEngine, trainCar);

  // Spinning Brass Clockwork Toy Gears
  const gearGeo = new THREE.TorusGeometry(0.32, 0.06, 6, 12);
  disposables.push(gearGeo);
  const gearA = new THREE.Mesh(gearGeo, matGold);
  gearA.position.set(0.85, 1.92, -0.1);
  const gearB = new THREE.Mesh(gearGeo, matGold);
  gearB.scale.setScalar(0.7);
  gearB.position.set(1.24, 1.72, -0.1);
  toyBenchGroup.add(gearA, gearB);

  addHitBox(toyBenchGroup, 3.6, 2.5, 2.2, 1.4, 'toyBench');

  // =========================================================================
  // STATION C: ANIMATED CHRISTMAS GRANDFATHER CLOCK
  // =========================================================================
  const clockGroup = new THREE.Group();
  clockGroup.position.set(2.5, 0, -5.3);
  group.add(clockGroup);

  const clockBodyGeo = new THREE.BoxGeometry(1.1, 4.4, 0.72);
  const clockCrownGeo = new THREE.ConeGeometry(0.72, 0.68, 4);
  clockCrownGeo.rotateY(Math.PI / 4);
  const faceGeo = new THREE.CircleGeometry(0.42, 24);
  const handHourGeo = new THREE.BoxGeometry(0.04, 0.24, 0.02);
  handHourGeo.translate(0, 0.1, 0);
  const handMinGeo = new THREE.BoxGeometry(0.03, 0.34, 0.02);
  handMinGeo.translate(0, 0.15, 0);
  const pendRodGeo = new THREE.CylinderGeometry(0.018, 0.018, 1.35, 6);
  pendRodGeo.translate(0, -0.68, 0);
  const pendBobGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.05, 16);
  pendBobGeo.rotateX(Math.PI / 2);
  pendBobGeo.translate(0, -1.35, 0);
  disposables.push(clockBodyGeo, clockCrownGeo, faceGeo, handHourGeo, handMinGeo, pendRodGeo, pendBobGeo);

  const clockBody = new THREE.Mesh(clockBodyGeo, matDarkTimber);
  clockBody.position.y = 2.2;
  const clockCrown = new THREE.Mesh(clockCrownGeo, matGold);
  clockCrown.position.y = 4.74;
  const clockFace = new THREE.Mesh(faceGeo, matParchment);
  clockFace.position.set(0, 3.62, 0.38);
  const handHour = new THREE.Mesh(handHourGeo, matDarkTimber);
  handHour.position.set(0, 3.62, 0.41);
  const handMin = new THREE.Mesh(handMinGeo, matVelvetRed);
  handMin.position.set(0, 3.62, 0.42);

  const pendulumPivot = new THREE.Group();
  pendulumPivot.position.set(0, 2.75, 0.4);
  pendulumPivot.add(new THREE.Mesh(pendRodGeo, matGold), new THREE.Mesh(pendBobGeo, matGold));

  clockGroup.add(clockBody, clockCrown, clockFace, handHour, handMin, pendulumPivot);
  addHitBox(clockGroup, 1.5, 5.2, 1.3, 2.5, 'clock');

  // =========================================================================
  // STATION D: ILLUMINATED CHRISTMAS WISH LIST LECTERN
  // =========================================================================
  const listGroup = new THREE.Group();
  listGroup.position.set(1.2, 0, 1.25);
  listGroup.rotation.y = -0.35;
  group.add(listGroup);

  const standPostGeo = new THREE.CylinderGeometry(0.08, 0.14, 1.55, 12);
  const standFootGeo = new THREE.CylinderGeometry(0.45, 0.52, 0.14, 16);
  const scrollGeo = new THREE.BoxGeometry(1.15, 0.05, 1.42);
  const scrollRollGeo = new THREE.CylinderGeometry(0.08, 0.08, 1.24, 12);
  scrollRollGeo.rotateZ(Math.PI / 2);
  disposables.push(standPostGeo, standFootGeo, scrollGeo, scrollRollGeo);

  const post = new THREE.Mesh(standPostGeo, matGold);
  post.position.y = 0.8;
  const foot = new THREE.Mesh(standFootGeo, matDarkTimber);
  foot.position.y = 0.07;
  const scrollBoard = new THREE.Group();
  scrollBoard.position.set(0, 1.62, 0);
  scrollBoard.rotation.x = 0.48;
  scrollBoard.add(new THREE.Mesh(scrollGeo, matParchment));
  // Subtle dark ink wish lines on the parchment scroll
  const inkLineGeo = new THREE.BoxGeometry(0.76, 0.015, 0.032);
  disposables.push(inkLineGeo);
  for (let li = 0; li < 6; li++) {
    const line = new THREE.Mesh(inkLineGeo, matDarkTimber);
    line.position.set(0, 0.032, -0.45 + li * 0.18);
    scrollBoard.add(line);
  }
  const rollTop = new THREE.Mesh(scrollRollGeo, matGold);
  rollTop.position.set(0, 0.03, -0.72);
  const rollBot = new THREE.Mesh(scrollRollGeo, matGold);
  rollBot.position.set(0, 0.03, 0.72);
  scrollBoard.add(rollTop, rollBot);

  const scrollLight = new THREE.PointLight('#ffe099', 1.25, 4.5, 1.6);
  scrollLight.position.set(0, 2.15, 0.3);
  listGroup.add(foot, post, scrollBoard, scrollLight);
  addHitBox(listGroup, 1.7, 2.4, 1.7, 1.1, 'wishList');

  // =========================================================================
  // STATION E: SANTA'S VELVET ARMCHAIR BESIDE THE FIREPLACE
  // =========================================================================
  const chairGroup = new THREE.Group();
  chairGroup.position.set(-2.2, 0, -1.65);
  chairGroup.rotation.y = 0.46;
  group.add(chairGroup);

  const cSeatGeo = new THREE.BoxGeometry(1.75, 0.48, 1.65);
  const cBackGeo = new THREE.BoxGeometry(1.75, 1.95, 0.42);
  const cArmGeo = new THREE.BoxGeometry(0.32, 0.85, 1.65);
  const cTrimGeo = new THREE.BoxGeometry(1.86, 0.14, 0.48);
  disposables.push(cSeatGeo, cBackGeo, cArmGeo, cTrimGeo);

  const cSeat = new THREE.Mesh(cSeatGeo, matVelvetRed);
  cSeat.position.set(0, 0.65, 0);
  const cBack = new THREE.Mesh(cBackGeo, matVelvetRed);
  cBack.position.set(0, 1.62, -0.68);
  cBack.rotation.x = -0.1;
  const cArmL = new THREE.Mesh(cArmGeo, matVelvetRed);
  cArmL.position.set(-0.88, 1.0, 0);
  const cArmR = new THREE.Mesh(cArmGeo, matVelvetRed);
  cArmR.position.set(0.88, 1.0, 0);
  const cCrown = new THREE.Mesh(cTrimGeo, matGold);
  cCrown.position.set(0, 2.6, -0.76);
  // Sculpted plush cushion & turned legs on Santa's armchair
  const cushionGeo = new THREE.SphereGeometry(0.76, 16, 12);
  cushionGeo.scale(1.1, 0.36, 1.0);
  const chairLegGeo = new THREE.CylinderGeometry(0.08, 0.06, 0.45, 8);
  disposables.push(cushionGeo, chairLegGeo);
  const cushion = new THREE.Mesh(cushionGeo, matVelvetRed);
  cushion.position.set(0, 0.92, 0.08);
  chairGroup.add(cSeat, cushion, cBack, cArmL, cArmR, cCrown);
  for (const [lx, lz] of [[-0.72, -0.62], [0.72, -0.62], [-0.72, 0.62], [0.72, 0.62]]) {
    const cl = new THREE.Mesh(chairLegGeo, matDarkTimber);
    cl.position.set(lx, 0.22, lz);
    chairGroup.add(cl);
  }
  addHitBox(chairGroup, 2.3, 2.9, 2.1, 1.4, 'santaChair');

  // =========================================================================
  // WARM COZY WORKSHOP LIGHTING RIG
  // =========================================================================
  const fireLight = new THREE.PointLight('#ff9438', 14.0, 20, 1.35);
  fireLight.position.set(-0.5, 1.5, -3.6);
  const ceilingWarmLight = new THREE.PointLight('#ffe0a8', 9.0, 24, 1.2);
  ceilingWarmLight.position.set(0, 6.8, 0.8);
  const treeAccentLight = new THREE.PointLight('#ffd67a', 6.5, 14, 1.4);
  treeAccentLight.position.set(5.6, 3.2, -3.2);
  group.add(fireLight, ceilingWarmLight, treeAccentLight);

  let toyBoost = 0;
  let fireBoost = 0;

  return {
    group,
    interactiveMeshes,
    getCameraPreset(isPortrait = false) {
      return isPortrait
        ? { position: new THREE.Vector3(0.0, 4.1, 11.4), target: new THREE.Vector3(0, 2.0, -2.5), fov: 56 }
        : { position: new THREE.Vector3(0.2, 3.55, 8.6), target: new THREE.Vector3(0, 2.1, -2.6), fov: 46 };
    },
    triggerStationFeedback(stationKey) {
      if (stationKey === 'toyBench') toyBoost = 1.0;
      if (stationKey === 'santaChair') fireBoost = 1.0;
    },
    update(elapsed, delta, reducedMotion) {
      if (!group.visible) return;
      const t = reducedMotion ? elapsed * 0.3 : elapsed;

      if (toyBoost > 0.001) toyBoost = Math.max(0, toyBoost - delta * 0.4);
      if (fireBoost > 0.001) fireBoost = Math.max(0, fireBoost - delta * 0.45);

      // Update snowy window panes & animated hearth flames
      winGlassMat.uniforms.uTime.value = t;
      flameMat.uniforms.uTime.value = t;
      flameMat.uniforms.uBoost.value = fireBoost;

      // Natural organic fireplace flicker
      fireLight.intensity =
        13.5 + Math.sin(t * 9.2) * 1.4 + Math.cos(t * 15.6) * 0.7 + fireBoost * 6.5;

      // Miniature steam train & brass clockwork toy gears
      const speedMult = 1.0 + toyBoost * 2.6;
      if (!reducedMotion) {
        trainOrbit.rotation.y += delta * 1.15 * speedMult;
        gearA.rotation.z -= delta * 1.3 * speedMult;
        gearB.rotation.z += delta * 1.85 * speedMult;
        wStar.rotation.y = t * 0.8;
      }

      // Live real-time Grandfather Clock hands + gentle swinging pendulum
      const now = new Date();
      const mins = now.getMinutes() + now.getSeconds() / 60;
      const hrs = (now.getHours() % 12) + mins / 60;
      handHour.rotation.z = -(hrs / 12) * Math.PI * 2;
      handMin.rotation.z = -(mins / 60) * Math.PI * 2;
      pendulumPivot.rotation.z = Math.sin(t * 2.6) * 0.22;

      // Subtle breathing sparkle on the Wish List lectern
      scrollLight.intensity = 2.2 + Math.sin(t * 2.2) * 0.45;
    },
    dispose() {
      disposables.forEach((d) => d.dispose());
    }
  };
}
