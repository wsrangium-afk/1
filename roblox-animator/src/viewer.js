import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildCharacter } from './character.js';

// ---- Scene ----
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);
scene.fog = new THREE.FogExp2(0x87ceeb, 0.015);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 200);
camera.position.set(0, 3, 7);
camera.lookAt(0, 1.6, 0);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.target.set(0, 1.6, 0);

// ---- Lighting: warm golden sun vs cool purple shadows ----
const ambient = new THREE.AmbientLight(0x403060, 0.5); // cool purple base
scene.add(ambient);

const sun = new THREE.DirectionalLight(0xffd166, 1.6); // warm golden
sun.position.set(5, 8, 3);
sun.castShadow = true;
scene.add(sun);

const fill = new THREE.DirectionalLight(0x7060ff, 0.7); // cool blue/purple shadow fill
fill.position.set(-5, 2, -4);
scene.add(fill);

// ---- Ground (weathered pavers) ----
function makeGroundTexture() {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#6b7280';
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = '#4b5563';
  ctx.lineWidth = 6;
  const step = 64;
  for (let y = 0; y <= size; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
  }
  for (let x = 0; x <= size; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, size);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let i = 0; i < 120; i++) {
    ctx.fillRect(Math.random() * size, Math.random() * size, 12 + Math.random() * 24, 4 + Math.random() * 8);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(40, 40),
  new THREE.MeshStandardMaterial({ map: makeGroundTexture(), roughness: 0.9 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// ---- Character ----
const { group: character, pivots } = buildCharacter();
scene.add(character);

// ---- Idle test loop: breathing + head look, all 7 pivots via Clock/delta ----
const clock = new THREE.Clock();

function animate() {
  const dt = clock.getDelta();
  const t = clock.getElapsedTime();

  // Root: breathing bob (whole character rises/falls slightly)
  pivots.Root.position.y = 1.0 + Math.sin(t * 2.8) * 0.025;

  // Torso: subtle lean / breathing
  pivots.Torso.rotation.x = Math.sin(t * 2.0) * 0.03;
  pivots.Torso.rotation.z = Math.sin(t * 3.1) * 0.015;

  // Head: look around (nod + yaw) around neck joint
  pivots.Head.rotation.y = Math.sin(t * 1.4) * 0.12;
  pivots.Head.rotation.x = Math.sin(t * 2.1) * 0.06;

  // Shoulders: arms swing gently around shoulder joints
  const swing = Math.sin(t * 2.0) * 0.14;
  pivots.LeftShoulder.rotation.z = swing;
  pivots.RightShoulder.rotation.z = -swing;

  // Hips: legs move gently around hip joints
  const step = Math.sin(t * 2.0) * 0.08;
  pivots.LeftHip.rotation.x = step;
  pivots.RightHip.rotation.x = -step;

  controls.update();
  renderer.render(scene, camera);
}
renderer.setAnimationLoop(animate);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
