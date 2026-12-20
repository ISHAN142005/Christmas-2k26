import * as THREE from 'three';

/**
 * Synthesizes a rich procedural winter-night HDR-style environment cubemap via PMREMGenerator.
 * Gives metallic champagne-gold ornaments, ribbons, crystal icicles, and the faceted crown star
 * authentic luxury studio & moonlit specular reflections without external HDRI downloads.
 */
export function createWinterEnvironmentMap(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#060c1f');

  const disposables = [];

  // Deep midnight alpine sky dome
  const domeGeo = new THREE.SphereGeometry(40, 32, 20);
  const domeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        float up = clamp(d.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 ground = vec3(0.06, 0.11, 0.20);
        vec3 horizon = vec3(0.11, 0.21, 0.36);
        vec3 zenith = vec3(0.02, 0.04, 0.11);
        vec3 col = mix(ground, horizon, smoothstep(0.32, 0.52, up));
        col = mix(col, zenith, smoothstep(0.52, 0.92, up));

        // Soft aurora reflection band
        float aurora = exp(-pow((d.y - 0.35) * 4.5, 2.0)) * (0.5 + 0.5 * sin(d.x * 5.0 + d.z * 3.0));
        col += vec3(0.05, 0.72, 0.55) * aurora * 0.85;
        col += vec3(0.35, 0.72, 0.95) * aurora * 0.4;

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  envScene.add(new THREE.Mesh(domeGeo, domeMat));
  disposables.push(domeGeo, domeMat);

  // Studio-style warm golden softbox strips so metallic gold & glass ornaments have gorgeous specular highlights
  const panels = [
    { pos: [12, 10, 14], rot: [0.2, -0.6, 0], scale: [10, 14, 1], color: '#ffe0a3', intensity: 4.5 },
    { pos: [-14, 12, 8], rot: [0.1, 0.9, 0], scale: [11, 9, 1], color: '#8ad8ff', intensity: 3.6 },
    { pos: [0, 22, -10], rot: [1.1, 0, 0], scale: [18, 6, 1], color: '#39e8b8', intensity: 2.6 },
    { pos: [4, 4, -15], rot: [0, 0, 0], scale: [12, 8, 1], color: '#ffd080', intensity: 3.2 },
    { pos: [0, -14, 0], rot: [-Math.PI / 2, 0, 0], scale: [26, 26, 1], color: '#2b4770', intensity: 1.4 }
  ];

  const panelGeo = new THREE.PlaneGeometry(1, 1);
  disposables.push(panelGeo);

  for (const p of panels) {
    const col = new THREE.Color(p.color).multiplyScalar(p.intensity);
    const mat = new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(panelGeo, mat);
    mesh.position.set(...p.pos);
    mesh.rotation.set(...p.rot);
    mesh.scale.set(...p.scale);
    envScene.add(mesh);
    disposables.push(mat);
  }

  // Crisp pinpoint starlight reflections for jewel-like crystal sparkle
  const bulbGeo = new THREE.SphereGeometry(0.45, 8, 8);
  const bulbMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff5dc').multiplyScalar(8.0) });
  disposables.push(bulbGeo, bulbMat);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const elev = 0.25 + (i % 4) * 0.25;
    const r = 18;
    const bulb = new THREE.Mesh(bulbGeo, bulbMat);
    bulb.position.set(
      Math.cos(a) * Math.cos(elev) * r,
      Math.sin(elev) * r + 3,
      Math.sin(a) * Math.cos(elev) * r
    );
    envScene.add(bulb);
  }

  const renderTarget = pmrem.fromScene(envScene, 0.035);
  pmrem.dispose();
  disposables.forEach((d) => d.dispose());

  return {
    texture: renderTarget.texture,
    dispose() {
      renderTarget.dispose();
    }
  };
}
