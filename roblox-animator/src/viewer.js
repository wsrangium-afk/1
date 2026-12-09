import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// ---- Canvas-generated face decal (expressive 2D Roblox-style face) ----
function makeFaceTexture() {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  // base skin (flat)
  ctx.fillStyle = '#f0c080';
  ctx.fillRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;

  // bold dark outline around face (masked by head shape drawn by geometry; keep decal rectangular)
  ctx.strokeStyle = '#1a1a1a';
  ctx.lineWidth = 14;
  ctx.strokeRect(20, 20, size - 40, size - 40);

  // eyebrows (dark, expressive)
  ctx.fillStyle = '#2b2b2b';
  ctx.fillRect(cx - 120, cy - 150, 70, 26);
  ctx.fillRect(cx + 50, cy - 150, 70, 26);

  // eyes with colored irises
  const eyeY = cy - 60;
  const irisR = 34;
  const whiteR = 46;
  // left eye
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx - 60, eyeY, whiteR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#00ff88'; // green iris
  ctx.beginPath();
  ctx.arc(cx - 60, eyeY, irisR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#000000';
  ctx.beginPath();
  ctx.arc(cx - 60, eyeY, 14, 0, Math.PI * 2);
  ctx.fill();
  // right eye
  ctx.beginPath();
  ctx.arc(cx + 60, eyeY, whiteR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#00ff88';
  ctx.beginPath();
  ctx.arc(cx + 60, eyeY, irisR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#000000';
  ctx.beginPath();
  ctx.arc(cx + 60, eyeY, 14, 0, Math.PI * 2);
  ctx.fill();

  // mouth (bold, dark)
  ctx.fillStyle = '#1a1a1a';
  ctx.fillRect(cx - 40, cy + 70, 80, 22);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  return tex;
}

// ---- Canvas-generated ground texture (weathered brick/pavers) ----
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
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(size, y); ctx.stroke();
  }
  for (let x = 0; x <= size; x += step) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, size); ctx.stroke();
  }
  // weathered variation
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

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87CEEB);
scene.fog = new THREE.FogExp2(0x87CEEB, 0.015);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 200);
camera.position.set(0, 3, 7);
camera.lookAt(0, 1.4, 0);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.target.set(0, 1.4, 0);

// ---- Lighting: warm golden sun + cool purple shadows ----
const ambient = new THREE.AmbientLight(0x403060, 0.5); // cool purple base
scene.add(ambient);

const sun = new THREE.DirectionalLight(0xffd166, 1.6); // warm golden
sun.position.set(5, 8, 3);
sun.castShadow = true;
scene.add(sun);

const fill = new THREE.DirectionalLight(0x7060ff, 0.7); // cool blue/purple shadow fill
fill.position.set(-5, 2, -4);
scene.add(fill);

// ---- Ground ----
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(40, 40),
  new THREE.MeshStandardMap ? new THREE.MeshStandardMaterial({ map: makeGroundTexture(), roughness: 0.9 }) : new THREE.MeshStandardMaterial({ color: 0x6b7280 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// ---- Character (blocky Roblox R6 style, flat-shaded) ----
const char = new THREE.Group();
scene.add(char);

const flat = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.8, metalness: 0 });
const skin = new THREE.MeshStandardMaterial({ color: 0xf0c080, flatShading: true });
const hairMat = new THREE.MeshStandardMaterial({ color: 0x2b2b2b, flatShading: true });
const shirtMat = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true });
const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1a2a6a, flatShading: true });
const faceMat = new THREE.MeshStandardMaterial({ map: makeFaceTexture(), flatShading: true });

const head = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 1.2), skin);
head.position.y = 0.6;
char.add(head);

const face = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 1.22), faceMat);
face.position.z = 0.61;
head.add(face);

// blocky sculpted hair (faceted layered blocks)
const hairTop = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.5, 1.22), hairMat);
hairTop.position.set(0, 0.92, 0.02);
head.add(hairTop);
const hairSideL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.62, 1.1), hairMat);
hairSideL.position.set(-0.56, 0.66, 0.02);
head.add(hairSideL);
const hairSideR = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.62, 1.1), hairMat);
hairSideR.position.set(0.56, 0.66, 0.02);
head.add(hairSideR);
const hairFront = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.42, 0.3), hairMat);
hairFront.position.set(0, 1.06, 0.72);
head.add(hairFront);

const torso = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.2, 0.7), shirtMat);
torso.position.y = -0.2;
char.add(torso);

const tie = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.5, 0.06), new THREE.MeshStandardMaterial({ color: 0xff4444, flatShading: true }));
tie.position.set(0, -0.25, 0.46);
char.add(tie);

const lArm = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.9, 0.4), skin);
lArm.position.set(-0.72, -0.2, 0);
char.add(lArm);
const rArm = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.9, 0.4), skin);
rArm.position.set(0.72, -0.2, 0);
char.add(rArm);

const lLeg = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.0, 0.42), pantsMat);
lLeg.position.set(-0.3, -1.1, 0);
char.add(lLeg);
const rLeg = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.0, 0.42), pantsMat);
rLeg.position.set(0.3, -1.1, 0);
char.add(rLeg);

// cast/receive shadows
scene.traverse((o) => {
  if (o.isMesh) {
    o.castShadow = true;
    o.receiveShadow = true;
  }
});

// ---- Animation via THREE.Clock + easing (idle float/bob) ----
const clock = new THREE.Clock();

function animate() {
  const dt = clock.getDelta();
  const t = clock.getElapsedTime();

  // idle bob + slight lean (easing via sin, no bone rest-pivot changes)
  const bob = Math.sin(t * 2.2) * 0.03;
  char.position.y = bob;
  char.rotation.z = Math.sin(t * 1.5) * 0.02; // subtle Dutch-ish idle tilt
  head.rotation.y = Math.sin(t * 1.0) * 0.05;

  controls.update();
  renderer.render(scene, camera);
}
renderer.setAnimationLoop(animate);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
