import * as THREE from 'three';
import gsap from 'gsap';

/**
 * PRIORITY 1 & 5: THE GRAND SANTA ARRIVAL & REINDEER FLIGHT FORMATION
 *
 * Sculpted procedural 3D luxury Christmas sleigh, recognizable 3D Santa Claus,
 * 5 articulated flying reindeer (4 paired + Rudolph with warm glowing nose,
 * branching antlers, harnesses, luminous reins, and naturally galloping legs!),
 * plus a continuous GPU golden stardust trail following behind the sleigh.
 */
export function createSantaArrivalSystem(quality) {
  const rootGroup = new THREE.Group();
  rootGroup.name = 'SantaArrivalSystem';

  const formation = new THREE.Group();
  formation.name = 'SantaSleighFormation';
  formation.visible = false;
  rootGroup.add(formation);

  const disposables = [];

  // Shared luxury PBR materials
  const matCrimsonLacquer = new THREE.MeshPhysicalMaterial({
    color: '#9e1124',
    metalness: 0.35,
    roughness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.14,
    emissive: '#38040c',
    emissiveIntensity: 0.35
  });
  const matBrushedGold = new THREE.MeshStandardMaterial({
    color: '#f2c978',
    metalness: 0.92,
    roughness: 0.18,
    emissive: '#8f6218',
    emissiveIntensity: 0.42
  });
  const matGoldGlow = new THREE.MeshStandardMaterial({
    color: '#fff1cc',
    emissive: '#ffd275',
    emissiveIntensity: 1.85,
    metalness: 0.3,
    roughness: 0.15
  });
  const matSantaRed = new THREE.MeshStandardMaterial({
    color: '#b8142a',
    roughness: 0.65,
    metalness: 0.05,
    emissive: '#2e040a',
    emissiveIntensity: 0.25
  });
  const matWhiteFur = new THREE.MeshStandardMaterial({
    color: '#fbf6ee',
    roughness: 0.85,
    metalness: 0.02,
    emissive: '#3d362c',
    emissiveIntensity: 0.25
  });
  const matSkin = new THREE.MeshStandardMaterial({
    color: '#f2c4a2',
    roughness: 0.58,
    metalness: 0.02
  });
  const matLeather = new THREE.MeshStandardMaterial({
    color: '#1b1414',
    roughness: 0.5,
    metalness: 0.2
  });
  const matReindeerCoat = new THREE.MeshStandardMaterial({
    color: '#7a4f30',
    roughness: 0.72,
    metalness: 0.06,
    emissive: '#221208',
    emissiveIntensity: 0.28
  });
  const matReindeerBelly = new THREE.MeshStandardMaterial({
    color: '#c9a684',
    roughness: 0.78,
    metalness: 0.02
  });
  const matAntler = new THREE.MeshStandardMaterial({
    color: '#d9be94',
    roughness: 0.55,
    metalness: 0.15
  });
  const matRudolphNose = new THREE.MeshStandardMaterial({
    color: '#ff3b3b',
    emissive: '#ff2828',
    emissiveIntensity: 2.6,
    roughness: 0.15
  });
  const matEmeraldGift = new THREE.MeshStandardMaterial({
    color: '#0e6949',
    metalness: 0.28,
    roughness: 0.34
  });
  const matMidnightGift = new THREE.MeshStandardMaterial({
    color: '#183768',
    metalness: 0.32,
    roughness: 0.34
  });

  disposables.push(
    matCrimsonLacquer,
    matBrushedGold,
    matGoldGlow,
    matSantaRed,
    matWhiteFur,
    matSkin,
    matLeather,
    matReindeerCoat,
    matReindeerBelly,
    matAntler,
    matRudolphNose,
    matEmeraldGift,
    matMidnightGift
  );

  // =========================================================================
  // 1. LUXURY 3D CHRISTMAS SLEIGH (Forward faces +Z!)
  // =========================================================================
  const sleighGroup = new THREE.Group();
  sleighGroup.name = 'ChristmasSleigh';
  formation.add(sleighGroup);

  // Curved sleigh hull base + sculpted raised side panels + sweeping high backrest
  const hullBaseGeo = new THREE.BoxGeometry(1.9, 0.58, 3.2);
  disposables.push(hullBaseGeo);
  const hullBase = new THREE.Mesh(hullBaseGeo, matCrimsonLacquer);
  hullBase.position.set(0, 0.58, -0.1);
  sleighGroup.add(hullBase);

  // Sculpted side walls using ExtrudeGeometry for classic swept Victorian Christmas sleigh curves!
  const sideShape = new THREE.Shape();
  sideShape.moveTo(-1.75, 0.25);
  sideShape.quadraticCurveTo(-1.95, 1.35, -1.45, 1.55); // Sweeping curved high backrest
  sideShape.quadraticCurveTo(-0.75, 1.48, -0.35, 1.0);  // Mid dip for Santa's seat
  sideShape.quadraticCurveTo(0.45, 0.92, 1.25, 1.32);   // Graceful prow rise
  sideShape.quadraticCurveTo(1.88, 1.55, 1.72, 0.95);   // Curled bow scroll
  sideShape.quadraticCurveTo(1.48, 0.32, 0.9, 0.25);
  sideShape.lineTo(-1.75, 0.25);

  const sideGeo = new THREE.ExtrudeGeometry(sideShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 2
  });
  // Orient side profile along Z (X of shape -> Z of sleigh)
  sideGeo.rotateY(-Math.PI / 2);
  disposables.push(sideGeo);

  const leftWall = new THREE.Mesh(sideGeo, matCrimsonLacquer);
  leftWall.position.set(-0.92, 0.12, 0);
  const rightWall = new THREE.Mesh(sideGeo, matCrimsonLacquer);
  rightWall.position.set(1.06, 0.12, 0);
  sleighGroup.add(leftWall, rightWall);

  // Curved backrest & plush red velvet bench
  const backGeo = new THREE.BoxGeometry(1.96, 1.12, 0.2);
  const seatGeo = new THREE.BoxGeometry(1.86, 0.34, 1.12);
  const prowGeo = new THREE.BoxGeometry(1.94, 0.72, 0.18);
  disposables.push(backGeo, seatGeo, prowGeo);

  const backPanel = new THREE.Mesh(backGeo, matCrimsonLacquer);
  backPanel.position.set(0, 1.06, -1.55);
  backPanel.rotation.x = -0.22;
  const seatBench = new THREE.Mesh(seatGeo, matSantaRed);
  seatBench.position.set(0, 0.96, -0.58);
  const prowPanel = new THREE.Mesh(prowGeo, matCrimsonLacquer);
  prowPanel.position.set(0, 0.96, 1.48);
  prowPanel.rotation.x = 0.34;
  sleighGroup.add(backPanel, seatBench, prowPanel);

  // Ornate Swept Golden Runners (left & right with curled front tips!)
  function createRunner(xOffset) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(xOffset, 0.05, -2.1),
      new THREE.Vector3(xOffset, 0.0, -0.8),
      new THREE.Vector3(xOffset, 0.0, 1.1),
      new THREE.Vector3(xOffset, 0.22, 1.95),
      new THREE.Vector3(xOffset, 0.85, 2.38),
      new THREE.Vector3(xOffset, 1.18, 2.08),
      new THREE.Vector3(xOffset, 0.98, 1.82)
    ]);
    const tubeGeo = new THREE.TubeGeometry(curve, 36, 0.075, 8, false);
    disposables.push(tubeGeo);
    const runner = new THREE.Mesh(tubeGeo, matBrushedGold);

    // Golden strut supports linking runner to sleigh body
    const strutGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.56, 8);
    disposables.push(strutGeo);
    for (const zPos of [-1.25, 0.0, 1.05]) {
      const strut = new THREE.Mesh(strutGeo, matBrushedGold);
      strut.position.set(xOffset, 0.28, zPos);
      sleighGroup.add(strut);
    }
    return runner;
  }
  sleighGroup.add(createRunner(-0.96), createRunner(0.96));

  // Decorative Golden Trim Rails & Illuminated Bow Lanterns
  const railGeo = new THREE.CylinderGeometry(0.042, 0.042, 3.0, 8);
  railGeo.rotateX(Math.PI / 2);
  disposables.push(railGeo);
  const railL = new THREE.Mesh(railGeo, matBrushedGold);
  railL.position.set(-1.02, 1.15, -0.1);
  const railR = new THREE.Mesh(railGeo, matBrushedGold);
  railR.position.set(1.02, 1.15, -0.1);
  sleighGroup.add(railL, railR);

  // Glowing golden lanterns on bow corners + warm sleigh point light
  const lanternBodyGeo = new THREE.SphereGeometry(0.16, 12, 10);
  const lanternCapGeo = new THREE.ConeGeometry(0.18, 0.16, 6);
  disposables.push(lanternBodyGeo, lanternCapGeo);
  for (const sx of [-1.05, 1.05]) {
    const globe = new THREE.Mesh(lanternBodyGeo, matGoldGlow);
    globe.position.set(sx, 1.38, 1.46);
    const cap = new THREE.Mesh(lanternCapGeo, matBrushedGold);
    cap.position.set(sx, 1.56, 1.46);
    sleighGroup.add(globe, cap);
  }
  const sleighLight = new THREE.PointLight('#ffd478', 8.5, 24, 1.4);
  sleighLight.position.set(0, 1.8, 1.8);
  sleighGroup.add(sleighLight);

  // Rich pile of wrapped Christmas presents & overflowing golden sack in back of sleigh
  const giftBoxGeo = new THREE.BoxGeometry(1, 1, 1);
  const ribH = new THREE.BoxGeometry(1.04, 1.04, 0.16);
  const ribV = new THREE.BoxGeometry(0.16, 1.04, 1.04);
  disposables.push(giftBoxGeo, ribH, ribV);

  const cargoGifts = [
    [-0.45, 1.25, -1.08, 0.56, 0.52, 0.56, matEmeraldGift, 0.2],
    [0.42, 1.28, -1.02, 0.58, 0.58, 0.52, matMidnightGift, -0.3],
    [0.0, 1.38, -1.24, 0.62, 0.68, 0.52, matCrimsonLacquer, 0.12],
    [-0.18, 1.72, -1.04, 0.44, 0.44, 0.44, matBrushedGold, 0.45],
    [0.36, 1.66, -1.16, 0.42, 0.42, 0.42, matEmeraldGift, -0.2]
  ];
  for (const [gx, gy, gz, w, h, d, mat, rot] of cargoGifts) {
    const g = new THREE.Group();
    g.add(
      new THREE.Mesh(giftBoxGeo, mat),
      new THREE.Mesh(ribH, matBrushedGold),
      new THREE.Mesh(ribV, matBrushedGold)
    );
    g.scale.set(w, h, d);
    g.position.set(gx, gy, gz);
    g.rotation.y = rot;
    sleighGroup.add(g);
  }

  // =========================================================================
  // 2. SCULPTED 3D SANTA CLAUS CHARACTER
  // =========================================================================
  const santaGroup = new THREE.Group();
  santaGroup.name = 'SantaClaus';
  santaGroup.position.set(0, 1.15, 0.12);
  sleighGroup.add(santaGroup);

  // Jolly red coat torso + white fur hem + black belt + golden buckle
  const torsoGeo = new THREE.SphereGeometry(0.56, 16, 14);
  torsoGeo.scale(1.0, 1.18, 0.92);
  const furHemGeo = new THREE.TorusGeometry(0.5, 0.11, 10, 20);
  furHemGeo.rotateX(Math.PI / 2);
  const beltGeo = new THREE.CylinderGeometry(0.54, 0.56, 0.18, 18);
  const buckleGeo = new THREE.BoxGeometry(0.26, 0.22, 0.08);
  disposables.push(torsoGeo, furHemGeo, beltGeo, buckleGeo);

  const torso = new THREE.Mesh(torsoGeo, matSantaRed);
  torso.position.set(0, 0.55, 0);
  const furHem = new THREE.Mesh(furHemGeo, matWhiteFur);
  furHem.position.set(0, 0.12, 0);
  const belt = new THREE.Mesh(beltGeo, matLeather);
  belt.position.set(0, 0.42, 0);
  const buckle = new THREE.Mesh(buckleGeo, matBrushedGold);
  buckle.position.set(0, 0.42, 0.54);
  santaGroup.add(torso, furHem, belt, buckle);

  // Head, rosy nose, full snowy beard, moustache & iconic pom-pom Santa hat
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.24, 0.04);
  santaGroup.add(headPivot);

  const headGeo = new THREE.SphereGeometry(0.32, 16, 14);
  const beardGeo = new THREE.SphereGeometry(0.3, 14, 12);
  beardGeo.scale(1.05, 1.18, 0.85);
  const stacheGeo = new THREE.CapsuleGeometry(0.06, 0.18, 6, 8);
  stacheGeo.rotateZ(Math.PI / 2);
  const noseGeo = new THREE.SphereGeometry(0.06, 10, 8);
  const hatBrimGeo = new THREE.TorusGeometry(0.31, 0.095, 10, 18);
  hatBrimGeo.rotateX(Math.PI / 2);
  const hatConeGeo = new THREE.ConeGeometry(0.31, 0.72, 14);
  const pomGeo = new THREE.SphereGeometry(0.11, 10, 10);
  const eyeGeo = new THREE.SphereGeometry(0.032, 8, 8);
  disposables.push(headGeo, beardGeo, stacheGeo, noseGeo, hatBrimGeo, hatConeGeo, pomGeo, eyeGeo);

  const head = new THREE.Mesh(headGeo, matSkin);
  const beard = new THREE.Mesh(beardGeo, matWhiteFur);
  beard.position.set(0, -0.22, 0.14);
  const stache = new THREE.Mesh(stacheGeo, matWhiteFur);
  stache.position.set(0, -0.05, 0.3);
  const nose = new THREE.Mesh(noseGeo, matSantaRed);
  nose.position.set(0, 0.01, 0.32);
  const eyeL = new THREE.Mesh(eyeGeo, matLeather);
  eyeL.position.set(-0.1, 0.07, 0.28);
  const eyeR = new THREE.Mesh(eyeGeo, matLeather);
  eyeR.position.set(0.1, 0.07, 0.28);

  const hatBrim = new THREE.Mesh(hatBrimGeo, matWhiteFur);
  hatBrim.position.set(0, 0.22, 0);
  const hatCone = new THREE.Mesh(hatConeGeo, matSantaRed);
  hatCone.position.set(0, 0.56, -0.08);
  hatCone.rotation.x = -0.32;
  const pom = new THREE.Mesh(pomGeo, matWhiteFur);
  pom.position.set(0, 0.86, -0.24);

  headPivot.add(head, beard, stache, nose, eyeL, eyeR, hatBrim, hatCone, pom);

  // Articulated Arms: Left arm holding golden reins, Right arm cheerfully waving!
  const armGeo = new THREE.CapsuleGeometry(0.13, 0.44, 6, 10);
  const cuffGeo = new THREE.TorusGeometry(0.13, 0.05, 8, 14);
  const gloveGeo = new THREE.SphereGeometry(0.11, 10, 8);
  disposables.push(armGeo, cuffGeo, gloveGeo);

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.52, 0.94, 0.08);
  const lMesh = new THREE.Mesh(armGeo, matSantaRed);
  lMesh.position.set(0, -0.18, 0.22);
  lMesh.rotation.x = -0.9;
  const lGlove = new THREE.Mesh(gloveGeo, matLeather);
  lGlove.position.set(0, -0.34, 0.46);
  leftArm.add(lMesh, lGlove);
  santaGroup.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.52, 0.96, 0.06);
  const rMesh = new THREE.Mesh(armGeo, matSantaRed);
  rMesh.position.set(0.16, 0.22, 0.08);
  rMesh.rotation.z = -0.62;
  const rCuff = new THREE.Mesh(cuffGeo, matWhiteFur);
  rCuff.position.set(0.32, 0.42, 0.1);
  rCuff.rotation.y = Math.PI / 2;
  const rGlove = new THREE.Mesh(gloveGeo, matWhiteFur);
  rGlove.position.set(0.38, 0.5, 0.12);
  rightArm.add(rMesh, rCuff, rGlove);
  santaGroup.add(rightArm);

  // =========================================================================
  // 3. ARTICULATED 3D FLYING REINDEER TEAM (4 Paired + Rudolph Leading!)
  // =========================================================================
  const reindeerTeam = [];

  // Reusable reindeer limb & body geometries
  const rTorsoGeo = new THREE.CapsuleGeometry(0.28, 0.82, 8, 12);
  rTorsoGeo.rotateX(Math.PI / 2);
  const rBellyGeo = new THREE.SphereGeometry(0.24, 10, 8);
  rBellyGeo.scale(0.9, 0.82, 1.9);
  const rNeckGeo = new THREE.CylinderGeometry(0.14, 0.22, 0.62, 10);
  const rHeadGeo = new THREE.SphereGeometry(0.2, 12, 10);
  rHeadGeo.scale(0.85, 0.92, 1.38);
  const rSnoutGeo = new THREE.SphereGeometry(0.12, 10, 8);
  const rEarGeo = new THREE.ConeGeometry(0.06, 0.18, 6);
  const rTailGeo = new THREE.ConeGeometry(0.08, 0.24, 6);
  const rLegUpperGeo = new THREE.CylinderGeometry(0.072, 0.052, 0.56, 8);
  rLegUpperGeo.translate(0, -0.28, 0);
  const rLegLowerGeo = new THREE.CylinderGeometry(0.05, 0.038, 0.46, 8);
  rLegLowerGeo.translate(0, -0.23, 0);
  const rHoofGeo = new THREE.CylinderGeometry(0.045, 0.055, 0.08, 8);
  rHoofGeo.translate(0, -0.48, 0);
  const rHarnessGeo = new THREE.TorusGeometry(0.29, 0.038, 8, 16);
  const rBellGeo = new THREE.SphereGeometry(0.055, 8, 8);
  const rAntlerMainGeo = new THREE.CylinderGeometry(0.022, 0.035, 0.56, 6);
  rAntlerMainGeo.translate(0, 0.28, 0);
  const rAntlerTineGeo = new THREE.CylinderGeometry(0.015, 0.022, 0.26, 6);
  rAntlerTineGeo.translate(0, 0.13, 0);

  disposables.push(
    rTorsoGeo,
    rBellyGeo,
    rNeckGeo,
    rHeadGeo,
    rSnoutGeo,
    rEarGeo,
    rTailGeo,
    rLegUpperGeo,
    rLegLowerGeo,
    rHoofGeo,
    rHarnessGeo,
    rBellGeo,
    rAntlerMainGeo,
    rAntlerTineGeo
  );

  function buildReindeer({ isRudolph = false, phase = 0 }) {
    const deer = new THREE.Group();

    const body = new THREE.Mesh(rTorsoGeo, matReindeerCoat);
    body.position.set(0, 0.85, 0);
    const belly = new THREE.Mesh(rBellyGeo, matReindeerBelly);
    belly.position.set(0, 0.72, 0.02);
    const harness = new THREE.Mesh(rHarnessGeo, matSantaRed);
    harness.position.set(0, 0.86, 0.34);
    const bell = new THREE.Mesh(rBellGeo, matBrushedGold);
    bell.position.set(0, 0.56, 0.38);
    const tail = new THREE.Mesh(rTailGeo, matWhiteFur);
    tail.position.set(0, 0.94, -0.66);
    tail.rotation.x = -0.8;
    deer.add(body, belly, harness, bell, tail);

    // Arched Neck & Head
    const neckGroup = new THREE.Group();
    neckGroup.position.set(0, 0.98, 0.48);
    deer.add(neckGroup);

    const neck = new THREE.Mesh(rNeckGeo, matReindeerCoat);
    neck.position.set(0, 0.24, 0.12);
    neck.rotation.x = 0.42;
    neckGroup.add(neck);

    const headG = new THREE.Group();
    headG.position.set(0, 0.54, 0.28);
    neckGroup.add(headG);

    const headM = new THREE.Mesh(rHeadGeo, matReindeerCoat);
    const snout = new THREE.Mesh(rSnoutGeo, matReindeerBelly);
    snout.position.set(0, -0.04, 0.24);
    const nose = new THREE.Mesh(
      new THREE.SphereGeometry(isRudolph ? 0.072 : 0.045, 10, 8),
      isRudolph ? matRudolphNose : matLeather
    );
    nose.position.set(0, -0.02, 0.35);
    disposables.push(nose.geometry);
    headG.add(headM, snout, nose);

    if (isRudolph) {
      const rudolphLight = new THREE.PointLight('#ff3d3d', 4.5, 9, 1.5);
      rudolphLight.position.set(0, -0.02, 0.46);
      headG.add(rudolphLight);
    }

    // Ears & Branching Antlers (left & right)
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(rEarGeo, matReindeerCoat);
      ear.position.set(side * 0.14, 0.12, -0.06);
      ear.rotation.z = -side * 0.65;
      ear.rotation.x = -0.25;
      headG.add(ear);

      const antler = new THREE.Group();
      antler.position.set(side * 0.08, 0.16, -0.02);
      antler.rotation.z = -side * 0.38;
      antler.rotation.x = -0.24;

      const mainBeam = new THREE.Mesh(rAntlerMainGeo, matAntler);
      const tine1 = new THREE.Mesh(rAntlerTineGeo, matAntler);
      tine1.position.set(0, 0.24, 0.02);
      tine1.rotation.x = 0.68;
      const tine2 = new THREE.Mesh(rAntlerTineGeo, matAntler);
      tine2.position.set(0, 0.4, 0);
      tine2.rotation.z = -side * 0.52;
      const tine3 = new THREE.Mesh(rAntlerTineGeo, matAntler);
      tine3.position.set(0, 0.46, 0.02);
      tine3.rotation.x = 0.5;
      antler.add(mainBeam, tine1, tine2, tine3);
      headG.add(antler);
    }

    // 4 Articulated Legs (upper + knee/lower + hoof) for believable sky-galloping motion!
    const legs = [];
    const legSpecs = [
      { x: -0.2, z: 0.4, isFront: true, offset: 0.0 },
      { x: 0.2, z: 0.4, isFront: true, offset: 0.55 },
      { x: -0.2, z: -0.44, isFront: false, offset: Math.PI },
      { x: 0.2, z: -0.44, isFront: false, offset: Math.PI + 0.55 }
    ];

    for (const spec of legSpecs) {
      const hip = new THREE.Group();
      hip.position.set(spec.x, 0.68, spec.z);
      const upper = new THREE.Mesh(rLegUpperGeo, matReindeerCoat);
      const knee = new THREE.Group();
      knee.position.set(0, -0.54, 0);
      const lower = new THREE.Mesh(rLegLowerGeo, matReindeerCoat);
      const hoof = new THREE.Mesh(rHoofGeo, matLeather);
      knee.add(lower, hoof);
      hip.add(upper, knee);
      deer.add(hip);
      legs.push({ hip, knee, isFront: spec.isFront, offset: spec.offset });
    }

    return { group: deer, neckGroup, legs, phase };
  }

  // Place 5 reindeer ahead of the sleigh in a classic aerodynamic V/paired team
  const reindeerLayout = [
    { x: -0.95, y: 0.25, z: 4.5, phase: 0.0, isRudolph: false },
    { x: 0.95, y: 0.25, z: 4.5, phase: 0.7, isRudolph: false },
    { x: -0.95, y: 0.42, z: 7.4, phase: 1.4, isRudolph: false },
    { x: 0.95, y: 0.42, z: 7.4, phase: 2.1, isRudolph: false },
    { x: 0.0, y: 0.62, z: 10.4, phase: 2.8, isRudolph: true }
  ];

  for (const cfg of reindeerLayout) {
    const rd = buildReindeer({ isRudolph: cfg.isRudolph, phase: cfg.phase });
    rd.group.position.set(cfg.x, cfg.y, cfg.z);
    rd.baseY = cfg.y;
    formation.add(rd.group);
    reindeerTeam.push(rd);
  }

  // Luminous golden reins linking Santa's hands to each reindeer harness
  const reinMat = new THREE.LineBasicMaterial({
    color: '#ffe099',
    transparent: true,
    opacity: 0.85
  });
  disposables.push(reinMat);

  function addReinLine(points) {
    const curve = new THREE.CatmullRomCurve3(points);
    const geo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(18));
    disposables.push(geo);
    formation.add(new THREE.Line(geo, reinMat));
  }
  addReinLine([
    new THREE.Vector3(-0.42, 1.9, 0.6),
    new THREE.Vector3(-0.7, 1.35, 2.6),
    new THREE.Vector3(-0.95, 1.25, 4.8),
    new THREE.Vector3(-0.95, 1.4, 7.7),
    new THREE.Vector3(-0.1, 1.55, 10.6)
  ]);
  addReinLine([
    new THREE.Vector3(0.42, 1.9, 0.6),
    new THREE.Vector3(0.7, 1.35, 2.6),
    new THREE.Vector3(0.95, 1.25, 4.8),
    new THREE.Vector3(0.95, 1.4, 7.7),
    new THREE.Vector3(0.1, 1.55, 10.6)
  ]);

  // Scale formation to be visually majestic in the night sky without eclipsing the Hero Tree
  formation.scale.setScalar(0.86);

  // Invisible generous raycast sphere so clicking Santa/Sleigh triggers a cheerful surprise!
  const hitGeo = new THREE.SphereGeometry(5.5, 10, 8);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  disposables.push(hitGeo, hitMat);
  const santaHitMesh = new THREE.Mesh(hitGeo, hitMat);
  santaHitMesh.position.set(0, 1.4, 3.0);
  santaHitMesh.name = 'SantaHitCollider';
  formation.add(santaHitMesh);

  // =========================================================================
  // 4. CONTINUOUS GPU MAGICAL GOLDEN STARDUST TRAIL BEHIND SLEIGH
  // =========================================================================
  const TRAIL_COUNT = quality.name === 'low' ? 180 : 380;
  const trPos = new Float32Array(TRAIL_COUNT * 3);
  const trVel = new Float32Array(TRAIL_COUNT * 3);
  const trCol = new Float32Array(TRAIL_COUNT * 3);
  const trLife = new Float32Array(TRAIL_COUNT);
  const trSize = new Float32Array(TRAIL_COUNT);
  let trailHead = 0;

  for (let i = 0; i < TRAIL_COUNT; i++) {
    trLife[i] = 0;
    trSize[i] = 2.4 + Math.random() * 3.8;
  }

  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trPos, 3));
  trailGeo.setAttribute('aColor', new THREE.BufferAttribute(trCol, 3));
  trailGeo.setAttribute('aLife', new THREE.BufferAttribute(trLife, 1));
  trailGeo.setAttribute('aSize', new THREE.BufferAttribute(trSize, 1));
  disposables.push(trailGeo);

  const trailMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uPixelRatio: { value: quality.pixelRatio }
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aLife;
      attribute float aSize;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vLife;
      void main() {
        vColor = aColor;
        vLife = aLife;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = aSize * aLife * uPixelRatio * (34.0 / max(-mv.z, 1.5));
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vLife;
      void main() {
        if (vLife <= 0.01) discard;
        vec2 uv = gl_PointCoord - vec2(0.5);
        float d = length(uv);
        if (d > 0.5) discard;
        float core = exp(-d * d * 32.0);
        float halo = pow(smoothstep(0.5, 0.0, d), 2.0) * 0.5;
        gl_FragColor = vec4(vColor * (1.4 + core * 0.7), (core + halo) * vLife);
      }
    `
  });
  disposables.push(trailMat);

  const trailPoints = new THREE.Points(trailGeo, trailMat);
  trailPoints.frustumCulled = false;
  rootGroup.add(trailPoints);

  const trailPalette = [
    new THREE.Color('#ffd87a'),
    new THREE.Color('#fff5dc'),
    new THREE.Color('#ffba52'),
    new THREE.Color('#28f0b4')
  ];

  // =========================================================================
  // 5. FLIGHT PATHS (GRAND ARRIVAL CURVES + REINDEER FLIGHT MODE)
  // =========================================================================
  const arrivalPaths = [
    // Hero sweeping arc from distant left alpine peaks across the aurora sky & right flank
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-76, 30, -52),
      new THREE.Vector3(-34, 23, -18),
      new THREE.Vector3(-6, 19.5, 6),
      new THREE.Vector3(16, 18.8, 12),
      new THREE.Vector3(44, 24, -14),
      new THREE.Vector3(82, 34, -48)
    ]),
    // Graceful alternate arc from upper-right mountain ridge sweeping high over the lake
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(78, 32, -46),
      new THREE.Vector3(36, 23, -12),
      new THREE.Vector3(8, 19.8, 9),
      new THREE.Vector3(-18, 19.2, 10),
      new THREE.Vector3(-48, 25, -18),
      new THREE.Vector3(-82, 35, -52)
    ])
  ];

  // Scenic wide valley loop used during interactive "TAKE FLIGHT WITH SANTA" mode
  const flightLoopPath = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-28, 22, 26),
      new THREE.Vector3(24, 24, 28),
      new THREE.Vector3(42, 26, -6),
      new THREE.Vector3(18, 28, -36),
      new THREE.Vector3(-26, 25, -34),
      new THREE.Vector3(-42, 23, -4)
    ],
    true
  );

  let mode = 'idle'; // 'idle' | 'arrival' | 'flight' | 'cinema'
  let arrivalProgress = 0;
  let cinemaProgress = 0;
  let waveEmphasis = 0;
  let arrivalTween = null;
  let activePathIndex = 0;
  let dropFired = false;
  let onDropCallback = null;
  let onArrivalComplete = null;
  let flightProgress = 0;
  let autoFlybyTimer = 46.0; // Occasional magical surprise visit while exploring

  // Sweeping cinema hero arc for Scene 4: enters from alpine ridge, sweeps close across valley, exits over mountains
  const cinemaHeroPath = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-64, 27, -42),
    new THREE.Vector3(-28, 20.5, -10),
    new THREE.Vector3(-4, 17.8, 10),
    new THREE.Vector3(18, 18.2, 8),
    new THREE.Vector3(42, 22.5, -16),
    new THREE.Vector3(74, 30, -48)
  ]);

  const tmpPos = new THREE.Vector3();
  const tmpNext = new THREE.Vector3();
  const tmpRunnerWorld = new THREE.Vector3();
  const tmpForward = new THREE.Vector3();
  const tmpRight = new THREE.Vector3();
  const tmpUp = new THREE.Vector3(0, 1, 0);

  function spawnTrailSparks(count = 4) {
    for (let k = 0; k < count; k++) {
      const idx = trailHead;
      trailHead = (trailHead + 1) % TRAIL_COUNT;
      // Emit from sleigh runners & reindeer hooves in world space
      const localX = (k % 2 === 0 ? -0.9 : 0.9) + (Math.random() - 0.5) * 0.45;
      const localY = 0.2 + Math.random() * 0.6;
      const localZ = -1.6 + Math.random() * 4.5;
      tmpRunnerWorld.set(localX, localY, localZ);
      formation.localToWorld(tmpRunnerWorld);

      trPos[idx * 3] = tmpRunnerWorld.x;
      trPos[idx * 3 + 1] = tmpRunnerWorld.y;
      trPos[idx * 3 + 2] = tmpRunnerWorld.z;

      trVel[idx * 3] = (Math.random() - 0.5) * 1.4;
      trVel[idx * 3 + 1] = -0.35 + (Math.random() - 0.5) * 0.9;
      trVel[idx * 3 + 2] = (Math.random() - 0.5) * 1.4;

      const c = trailPalette[Math.random() < 0.8 ? Math.floor(Math.random() * 3) : 3];
      trCol[idx * 3] = c.r;
      trCol[idx * 3 + 1] = c.g;
      trCol[idx * 3 + 2] = c.b;
      trLife[idx] = 1.0;
    }
    trailGeo.attributes.position.needsUpdate = true;
    trailGeo.attributes.aColor.needsUpdate = true;
    trailGeo.attributes.aLife.needsUpdate = true;
  }

  function positionAlongCurve(curve, progress, t = 0, bankAmt = 0.12) {
    curve.getPointAt(THREE.MathUtils.clamp(progress, 0, 0.999), tmpPos);
    curve.getPointAt(Math.min(0.9995, progress + 0.01), tmpNext);
    tmpPos.y += Math.sin(t * 2.4) * 0.42;
    formation.position.copy(tmpPos);
    formation.lookAt(tmpNext);
    formation.rotation.z += Math.sin(progress * Math.PI * 2) * bankAmt;
  }

  function startArrival({ onDropPresent, onComplete } = {}) {
    if (arrivalTween) arrivalTween.kill();
    mode = 'arrival';
    arrivalProgress = 0.08;
    dropFired = false;
    activePathIndex = (activePathIndex + 1) % arrivalPaths.length;
    onDropCallback = onDropPresent || null;
    onArrivalComplete = onComplete || null;
    formation.visible = true;
    autoFlybyTimer = 64.0 + Math.random() * 35.0;

    // Place immediately at start of sky arc
    positionAlongCurve(arrivalPaths[activePathIndex], arrivalProgress, 0);

    // Real-time GSAP flight curve so Santa always arrives & drops the present on exact cue
    const proxy = { p: arrivalProgress };
    arrivalTween = gsap.to(proxy, {
      p: 0.995,
      duration: 8.8,
      ease: 'sine.inOut',
      onUpdate: () => {
        arrivalProgress = proxy.p;
        if (!dropFired && arrivalProgress >= 0.44) {
          dropFired = true;
          if (onDropCallback) {
            onDropCallback(formation.position.clone().add(new THREE.Vector3(0, -0.8, 0)));
          }
        }
      },
      onComplete: () => {
        arrivalTween = null;
        if (mode === 'arrival') {
          mode = 'idle';
          formation.visible = false;
        }
        if (onArrivalComplete) onArrivalComplete();
      }
    });
  }

  function startFlightExperience() {
    if (arrivalTween) {
      arrivalTween.kill();
      arrivalTween = null;
    }
    mode = 'flight';
    flightProgress = 0.08;
    formation.visible = true;
    // Immediately place formation on flight curve so wingman camera snaps on frame 0!
    positionAlongCurve(flightLoopPath, flightProgress, 0, 0.14);
  }

  function stopFlightExperience() {
    if (mode === 'flight') {
      mode = 'idle';
      formation.visible = false;
    }
  }

  function startCinemaFlight() {
    if (arrivalTween) {
      arrivalTween.kill();
      arrivalTween = null;
    }
    mode = 'cinema';
    cinemaProgress = 0.04;
    waveEmphasis = 0;
    formation.visible = true;
    positionAlongCurve(cinemaHeroPath, cinemaProgress, 0, 0.14);
  }

  function setCinemaFlightProgress(p) {
    cinemaProgress = THREE.MathUtils.clamp(p, 0, 0.995);
    if (mode === 'cinema') {
      positionAlongCurve(cinemaHeroPath, cinemaProgress, cinemaProgress * 18.0, 0.14);
      formation.updateMatrixWorld(true);
    }
  }

  function setWaveEmphasis(val) {
    waveEmphasis = THREE.MathUtils.clamp(val, 0, 1);
  }

  function stopCinemaFlight() {
    if (mode === 'cinema') {
      mode = 'idle';
      waveEmphasis = 0;
      formation.visible = false;
    }
  }

  function getFormationWorldPosition(target = new THREE.Vector3()) {
    return formation.getWorldPosition(target);
  }

  /**
   * Computes 5 distinct cinematic camera angles locked smoothly to Santa's moving sleigh:
   *  - 'wideAerial'    : Sweeping elevated establishing shot over the valley
   *  - 'sideFollow'    : Thrilling side-tracking wingman shot alongside reindeer & sleigh
   *  - 'rudolphCloseup': Intimate hero close-up of Rudolph's glowing red nose & antlers
   *  - 'santaWave'     : Warm close-up of Santa Claus waving cheerfully at the viewer
   *  - 'mountainExit'  : Grand wide mountain vista as Santa arcs away into the aurora
   */
  function getCinemaCameraPose(angleName, camPosOut, lookAtOut) {
    formation.updateMatrixWorld(true);
    formation.getWorldPosition(tmpPos);
    tmpForward.set(0, 0, 1).applyQuaternion(formation.quaternion).normalize();
    tmpRight.set(1, 0, 0).applyQuaternion(formation.quaternion).normalize();

    if (angleName === 'wideAerial') {
      camPosOut
        .copy(tmpPos)
        .addScaledVector(tmpForward, -14.5)
        .addScaledVector(tmpRight, 13.5)
        .addScaledVector(tmpUp, 6.2);
      lookAtOut.copy(tmpPos).addScaledVector(tmpForward, 4.2).addScaledVector(tmpUp, 0.8);
      return 46;
    }
    if (angleName === 'sideFollow') {
      camPosOut
        .copy(tmpPos)
        .addScaledVector(tmpForward, 3.2)
        .addScaledVector(tmpRight, 11.4)
        .addScaledVector(tmpUp, 2.0);
      lookAtOut.copy(tmpPos).addScaledVector(tmpForward, 4.4).addScaledVector(tmpUp, 1.1);
      return 40;
    }
    if (angleName === 'rudolphCloseup') {
      // Rudolph sits at local (0, 0.62, 10.4) * scale(0.86) => ~8.9 forward
      const rudolphPos = new THREE.Vector3(0, 1.45, 10.6);
      formation.localToWorld(rudolphPos);
      camPosOut
        .copy(rudolphPos)
        .addScaledVector(tmpForward, 3.8)
        .addScaledVector(tmpRight, 3.1)
        .addScaledVector(tmpUp, 0.7);
      lookAtOut.copy(rudolphPos).addScaledVector(tmpForward, -0.3);
      return 36;
    }
    if (angleName === 'santaWave') {
      // Santa's chest/head sits at local (0, 2.35, 0.15)
      const santaPos = new THREE.Vector3(0, 2.25, 0.25);
      formation.localToWorld(santaPos);
      camPosOut
        .copy(santaPos)
        .addScaledVector(tmpForward, 3.8)
        .addScaledVector(tmpRight, 3.2)
        .addScaledVector(tmpUp, 0.85);
      lookAtOut.copy(santaPos).addScaledVector(tmpUp, -0.1);
      return 35;
    }
    // 'mountainExit'
    camPosOut
      .copy(tmpPos)
      .addScaledVector(tmpForward, -18.5)
      .addScaledVector(tmpRight, -8.5)
      .addScaledVector(tmpUp, 4.2);
    lookAtOut.copy(tmpPos).addScaledVector(tmpForward, 4.8).addScaledVector(tmpUp, 0.6);
    return 48;
  }

  /**
   * Computes a thrilling cinematic wingman/chase camera pose flying right beside Santa's sleigh!
   */
  function getFlightCameraPose(camPosOut, lookAtOut) {
    formation.getWorldPosition(tmpPos);
    tmpForward.set(0, 0, 1).applyQuaternion(formation.quaternion).normalize();
    tmpRight.set(1, 0, 0).applyQuaternion(formation.quaternion).normalize();

    // Smooth cinematic trailing-starboard wingman position showing reindeer, sleigh, mountains & aurora
    camPosOut
      .copy(tmpPos)
      .addScaledVector(tmpForward, -11.5)
      .addScaledVector(tmpRight, 5.8)
      .add(new THREE.Vector3(0, 3.2, 0));

    lookAtOut
      .copy(tmpPos)
      .addScaledVector(tmpForward, 5.5)
      .add(new THREE.Vector3(0, 0.8, 0));
  }

  return {
    group: rootGroup,
    formation,
    santaHitMesh,
    startArrival,
    startFlightExperience,
    stopFlightExperience,
    startCinemaFlight,
    setCinemaFlightProgress,
    setWaveEmphasis,
    stopCinemaFlight,
    getCinemaCameraPose,
    isActive: () => mode !== 'idle',
    isArrivalActive: () => mode === 'arrival',
    isFlightActive: () => mode === 'flight',
    getArrivalProgress: () => arrivalProgress,
    getFormationWorldPosition,
    getFlightCameraPose,
    setPixelRatio(pr) {
      trailMat.uniforms.uPixelRatio.value = pr;
    },
    update(elapsed, delta, reducedMotion, allowAutoFlyby = false, onAutoStart = null) {
      // Occasional non-repetitive autonomous Santa flyby while exploring
      if (mode === 'idle' && allowAutoFlyby && !reducedMotion) {
        autoFlybyTimer -= delta;
        if (autoFlybyTimer <= 0) {
          startArrival({ onDropPresent: onAutoStart?.onDropPresent, onComplete: onAutoStart?.onComplete });
          if (onAutoStart?.onStart) onAutoStart.onStart();
        }
      }

      // Animate trail particles even as they fade out after Santa departs
      let anyTrail = false;
      for (let i = 0; i < TRAIL_COUNT; i++) {
        if (trLife[i] <= 0) continue;
        anyTrail = true;
        trLife[i] = Math.max(0, trLife[i] - delta * 0.72);
        trPos[i * 3] += trVel[i * 3] * delta;
        trPos[i * 3 + 1] += trVel[i * 3 + 1] * delta;
        trPos[i * 3 + 2] += trVel[i * 3 + 2] * delta;
      }
      if (anyTrail) {
        trailGeo.attributes.position.needsUpdate = true;
        trailGeo.attributes.aLife.needsUpdate = true;
      }

      if (mode === 'idle') return;

      const t = reducedMotion ? elapsed * 0.35 : elapsed;

      // Update formation flight trajectory
      if (mode === 'arrival') {
        positionAlongCurve(arrivalPaths[activePathIndex], arrivalProgress, t, 0.12);
      } else if (mode === 'flight') {
        flightProgress = (flightProgress + delta * (reducedMotion ? 0.035 : 0.06)) % 1.0;
        positionAlongCurve(flightLoopPath, flightProgress, t, 0.14);
      } else if (mode === 'cinema') {
        positionAlongCurve(cinemaHeroPath, cinemaProgress, t, 0.14);
      }

      // Animate Santa's joyful waving arm & head nod (enhanced during waving close-up!)
      const waveAmp = 0.28 + waveEmphasis * 0.36;
      const waveFreq = 5.2 + waveEmphasis * 2.2;
      rightArm.rotation.z = Math.sin(t * waveFreq) * waveAmp - waveEmphasis * 0.25;
      rightArm.rotation.x = Math.cos(t * 2.6) * 0.14 + waveEmphasis * 0.18;
      headPivot.rotation.y = Math.sin(t * 1.9) * 0.22 + waveEmphasis * 0.38;
      headPivot.rotation.x = Math.sin(t * 2.4) * 0.06;
      sleighGroup.position.y = Math.sin(t * 3.1) * 0.09;

      // Animate all 5 reindeer with believable sky-galloping leg cycles & subtle neck bob
      const gallopSpeed = reducedMotion ? 2.5 : 7.8;
      for (const rd of reindeerTeam) {
        const cyc = t * gallopSpeed + rd.phase;
        rd.group.position.y = rd.baseY + Math.sin(cyc) * 0.18;
        rd.group.rotation.x = Math.cos(cyc) * 0.09;
        rd.neckGroup.rotation.x = -Math.sin(cyc) * 0.12;

        for (const leg of rd.legs) {
          const swing = Math.sin(cyc + leg.offset);
          leg.hip.rotation.x = swing * (leg.isFront ? 0.65 : 0.58);
          // Natural knee bend as leg lifts forward/backward
          leg.knee.rotation.x = leg.isFront
            ? Math.max(0, -swing) * 0.75 + 0.18
            : -Math.max(0, swing) * 0.65 - 0.15;
        }
      }

      spawnTrailSparks(mode === 'flight' ? 6 : 4);
    },
    dispose() {
      if (arrivalTween) arrivalTween.kill();
      disposables.forEach((d) => d.dispose());
    }
  };
}
