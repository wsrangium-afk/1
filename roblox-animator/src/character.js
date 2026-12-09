import * as THREE from 'three';

// ---------------------------------------------------------------------------
// Roblox R6-style procedural character (100% browser, no Blender / .glb)
//
// 7-pivot hierarchy (rest pivots must never be altered by animation tracks):
//
//   Root
//     Torso          (torso pivot, torso mesh centered on it)
//       Head         (head pivot at neck joint; head mesh hangs above it)
//         HeadMesh
//           FaceDecal (2D canvas plane on front of head)
//           hair blocks (faceted/layered)
//       LeftShoulder  (shoulder pivot at joint; upper arm hangs below it)
//         LeftUpperArm
//       RightShoulder
//         RightUpperArm
//       LeftHip       (hip pivot at joint; upper leg hangs below it)
//         LeftUpperLeg
//       RightHip
//         RightUpperLeg
//
// Limbs rotate naturally because each limb mesh is offset below its joint
// pivot so the joint sits at the top of the limb.
// ---------------------------------------------------------------------------

const SKIN = 0xf0c080;
const SHIRT = 0xffffff;
const PANTS = 0x1a2a6a;
const HAIR = 0x2b2b2b;
const TIE = 0xff4444;
const OUTLINE = 0x1a1a1a;

function flatMat(color) {
  return new THREE.MeshStandardMaterial({
    color,
    flatShading: true,
    roughness: 0.9,
    metalness: 0,
  });
}

function block(size, x, y, z, material, parent) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  // force fully faceted (flat) shading
  mesh.geometry.polygons.foreach_set(
    'use_smooth',
    new Array(mesh.geometry.polygons.length).fill(false)
  );
  mesh.geometry.update();
  if (parent) parent.add(mesh);
  return mesh;
}

function plane(w, h, x, y, z, material, parent) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  if (parent) parent.add(mesh);
  return mesh;
}

// Crisp 2D canvas face decal: colored irises, expressive brows/mouth, bold outline.
function makeFaceTexture() {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  const cx = size / 2;
  const cy = size / 2;

  // skin base
  ctx.fillStyle = '#f0c080';
  ctx.fillRect(0, 0, size, size);

  // bold dark outline around the face
  ctx.strokeStyle = '#1a1a1a';
  ctx.lineWidth = 14;
  ctx.strokeRect(22, 22, size - 44, size - 44);

  // expressive eyebrows
  ctx.fillStyle = '#2b2b2b';
  ctx.fillRect(cx - 120, cy - 150, 72, 26);
  ctx.fillRect(cx + 48, cy - 150, 72, 26);

  // eyes with colored irises + pupils
  const eyeY = cy - 60;
  const whiteR = 46;
  const irisR = 34;
  const pupilR = 14;

  for (const sx of [-1, 1]) {
    const ex = cx + sx * 60;
    // white sclera
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex, eyeY, whiteR, 0, Math.PI * 2);
    ctx.fill();
    // colored iris
    ctx.fillStyle = '#00ff88';
    ctx.beginPath();
    ctx.arc(ex, eyeY, irisR, 0, Math.PI * 2);
    ctx.fill();
    // pupil
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(ex, eyeY, pupilR, 0, Math.PI * 2);
    ctx.fill();
  }

  // mouth (bold, dark)
  ctx.fillStyle = '#1a1a1a';
  ctx.fillRect(cx - 40, cy + 72, 80, 22);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  return tex;
}

export function buildCharacter() {
  const char = new THREE.Group();
  char.name = 'Character';

  // ---------- pivots ----------
  const root = new THREE.Group();
  root.name = 'Root';
  const torsoPivot = new THREE.Group();
  torsoPivot.name = 'Torso';
  const headPivot = new THREE.Group();
  headPivot.name = 'Head';
  const lShoulder = new THREE.Group();
  lShoulder.name = 'LeftShoulder';
  const rShoulder = new THREE.Group();
  rShoulder.name = 'RightShoulder';
  const lHip = new THREE.Group();
  lHip.name = 'LeftHip';
  const rHip = new THREE.Group();
  rHip.name = 'RightHip';

  // ---------- torso ----------
  const torso = block([1.0, 1.2, 0.7], 0, 0, 0, flatMat(SHIRT), torsoPivot);
  torso.name = 'TorsoMesh';

  // tie hanging from the upper chest (front)
  const tie = block([0.14, 0.5, 0.06], 0, 0.42, 0.45, flatMat(TIE), torso);
  tie.name = 'Tie';

  // ---------- head (pivot at neck joint, mesh hangs above) ----------
  headPivot.position.set(0, 0.6, 0); // neck joint at top of torso
  torsoPivot.add(headPivot);

  const head = block([1.2, 1.2, 1.2], 0, 0.6, 0, flatMat(SKIN), headPivot);
  head.name = 'HeadMesh';

  // face decal on the front of the head
  const faceMat = new THREE.MeshStandardMaterial({
    map: makeFaceTexture(),
    flatShading: true,
  });
  const face = plane(1.24, 1.24, 0, 0, 0.61, faceMat, head);
  face.name = 'FaceDecal';

  // ---------- blocky sculpted hair (faceted layered blocks, not smooth) ----------
  const hairMat = flatMat(HAIR);
  const hairTop = block([1.34, 0.5, 1.22], 0, 0.92, 0.02, hairMat, head);
  hairTop.name = 'HairTop';
  const hairL = block([0.28, 0.62, 1.10], -0.56, 0.66, 0.02, hairMat, head);
  hairL.name = 'HairL';
  const hairR = block([0.28, 0.62, 1.10], 0.56, 0.66, 0.02, hairMat, head);
  hairR.name = 'HairR';
  const hairBangs = block([1.34, 0.42, 0.30], 0, 1.06, 0.72, hairMat, head);
  hairBangs.name = 'HairBangs';
  const hairSpike = block([0.42, 0.42, 0.42], 0, 1.26, 0, hairMat, head);
  hairSpike.name = 'HairSpike';

  // ---------- shoulders / arms (pivot at joint, arm hangs below) ----------
  lShoulder.position.set(-0.5, 0.55, 0);
  rShoulder.position.set(0.5, 0.55, 0);
  torsoPivot.add(lShoulder, rShoulder);

  const lArm = block([0.4, 0.9, 0.4], 0, -0.45, 0, flatMat(SKIN), lShoulder);
  lArm.name = 'LeftUpperArm';
  const rArm = block([0.4, 0.9, 0.4], 0, -0.45, 0, flatMat(SKIN), rShoulder);
  rArm.name = 'RightUpperArm';

  // ---------- hips / legs (pivot at joint, leg hangs below) ----------
  lHip.position.set(-0.28, -0.58, 0);
  rHip.position.set(0.28, -0.58, 0);
  torsoPivot.add(lHip, rHip);

  const lLeg = block([0.42, 1.0, 0.42], 0, -0.5, 0, flatMat(PANTS), lHip);
  lLeg.name = 'LeftUpperLeg';
  const rLeg = block([0.42, 1.0, 0.42], 0, -0.5, 0, flatMat(PANTS), rHip);
  rLeg.name = 'RightUpperLeg';

  // ---------- assemble ----------
  root.position.set(0, 1.0, 0); // feet near ground plane
  torsoPivot.position.set(0, 0.6, 0); // torso center above root
  root.add(torsoPivot);
  char.add(root);

  return {
    group: char,
    pivots: {
      Root: root,
      Torso: torsoPivot,
      Head: headPivot,
      LeftShoulder: lShoulder,
      RightShoulder: rShoulder,
      LeftHip: lHip,
      RightHip: rHip,
    },
    meshes: {
      Torso: torso,
      Head: head,
      FaceDecal: face,
      Tie: tie,
      LeftUpperArm: lArm,
      RightUpperArm: rArm,
      LeftUpperLeg: lLeg,
      RightUpperLeg: rLeg,
    },
  };
}
