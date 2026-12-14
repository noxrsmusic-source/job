import * as THREE from 'three';

/* =========================================================
   1. SCENE, CAMERA & RENDERER
========================================================= */
const canvas = document.getElementById('webgl-canvas');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x24060a);
scene.fog = new THREE.FogExp2(0x24060a, 0.015);

const camera = new THREE.PerspectiveCamera(
  52,
  window.innerWidth / window.innerHeight,
  0.1,
  150
);

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance'
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.22;

/* =========================================================
   2. LIGHTING
========================================================= */
scene.add(new THREE.AmbientLight(0xffd2a6, 0.95));

const sunLight = new THREE.DirectionalLight(0xffe2a8, 1.85);
sunLight.position.set(14, 24, 18);
sunLight.castShadow = true;
scene.add(sunLight);

const characterLight = new THREE.PointLight(0xffb84d, 26, 24, 1.5);
scene.add(characterLight);

const agniLight = new THREE.PointLight(0xff7b1c, 38, 18, 1.5);
agniLight.position.set(0, 2.3, -21);
scene.add(agniLight);

const bhojLight = new THREE.PointLight(0xffcc66, 38, 22, 1.4);
bhojLight.position.set(0, 4.2, -36);
scene.add(bhojLight);

/* =========================================================
   3. MATERIALS
========================================================= */
const brassGoldMat = new THREE.MeshStandardMaterial({
  color: 0xeba938,
  metalness: 0.85,
  roughness: 0.22
});

const ironMat = new THREE.MeshStandardMaterial({
  color: 0x1b1f26,
  metalness: 0.88,
  roughness: 0.32
});

const sandstoneMat = new THREE.MeshStandardMaterial({
  color: 0xf7e4cc,
  roughness: 0.45,
  metalness: 0.08
});

const crimsonVelvetMat = new THREE.MeshStandardMaterial({
  color: 0x9e1122,
  roughness: 0.65,
  metalness: 0.1
});

const skinMat = new THREE.MeshStandardMaterial({
  color: 0xd99b72,
  roughness: 0.5
});

const hairDarkMat = new THREE.MeshStandardMaterial({
  color: 0x1c1412,
  roughness: 0.7
});

const marigoldOrangeMat = new THREE.MeshStandardMaterial({ color: 0xff6f00, roughness: 0.5 });
const marigoldYellowMat = new THREE.MeshStandardMaterial({ color: 0xffca28, roughness: 0.5 });

/* =========================================================
   4. HELPER: REUSABLE 3D INDIAN CHARACTER BUILDER
========================================================= */
function createIndianCharacter({
  gender = 'male',
  outfitColor = 0x114b5f,
  accentColor = 0xeba938,
  turbanColor = 0xe65100,
  showTurban = true,
  isBride = false,
  isGroom = false,
  seated = false,
  scale = 1
}) {
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const outfitMat = new THREE.MeshStandardMaterial({ color: outfitColor, roughness: 0.52 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.42 });
  const pajamaMat = new THREE.MeshStandardMaterial({ color: 0xfaf3e6, roughness: 0.6 });

  let leftLeg = null;
  let rightLeg = null;

  if (gender === 'female') {
    const skirtHeight = seated ? 0.55 : 0.92;
    const skirt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.44, skirtHeight, 20),
      outfitMat
    );
    skirt.position.y = skirtHeight / 2;
    skirt.castShadow = true;

    const zariHem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.425, 0.445, 0.09, 20),
      brassGoldMat
    );
    zariHem.position.y = 0.045;
    root.add(skirt, zariHem);
  } else {
    function buildMaleLeg(xOff) {
      const hip = new THREE.Group();
      hip.position.set(xOff, seated ? 0.55 : 0.85, 0);

      const leg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.105, 0.085, seated ? 0.5 : 0.78, 14),
        pajamaMat
      );
      leg.position.y = seated ? -0.25 : -0.39;
      if (seated) {
        leg.rotation.x = -Math.PI / 2.2;
        leg.position.z = -0.22;
        leg.position.y = -0.15;
      }
      leg.castShadow = true;

      const mojari = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.09, 0.26), brassGoldMat);
      mojari.position.set(0, seated ? -0.45 : -0.8, seated ? -0.42 : -0.04);

      hip.add(leg, mojari);
      return hip;
    }
    leftLeg = buildMaleLeg(-0.15);
    rightLeg = buildMaleLeg(0.15);
    root.add(leftLeg, rightLeg);
  }

  const yShift = seated ? -0.28 : 0;

  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(
      gender === 'female' ? 0.18 : 0.23,
      gender === 'female' ? 0.19 : 0.27,
      0.86,
      16
    ),
    outfitMat
  );
  torso.position.y = 1.24 + yShift;
  torso.castShadow = true;
  root.add(torso);

  const dupatta = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.9, 0.48), accentMat);
  dupatta.position.set(gender === 'female' ? -0.14 : 0.15, 1.25 + yShift, 0);
  dupatta.rotation.z = gender === 'female' ? -0.12 : 0.08;
  root.add(dupatta);

  if (isBride || isGroom) {
    const varmala = new THREE.Mesh(
      new THREE.TorusGeometry(0.21, 0.045, 10, 24),
      isBride ? marigoldYellowMat : marigoldOrangeMat
    );
    varmala.position.set(0, 1.48 + yShift, -0.08);
    varmala.rotation.x = Math.PI / 3;
    root.add(varmala);
  }

  function buildArm(xOff) {
    const pivot = new THREE.Group();
    pivot.position.set(xOff, 1.58 + yShift, 0);

    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 12), outfitMat);
    const sleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.068, gender === 'female' ? 0.34 : 0.58, 12),
      outfitMat
    );
    sleeve.position.y = gender === 'female' ? -0.17 : -0.29;

    if (gender === 'female') {
      const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.055, 0.26, 12), skinMat);
      forearm.position.y = -0.46;
      const bangles = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.018, 8, 16), brassGoldMat);
      bangles.position.y = -0.54;
      bangles.rotation.x = Math.PI / 2;
      pivot.add(forearm, bangles);
    }

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 12), skinMat);
    hand.position.y = -0.6;

    pivot.add(shoulder, sleeve, hand);
    return pivot;
  }

  const xArm = gender === 'female' ? 0.25 : 0.31;
  const leftArm = buildArm(-xArm);
  const rightArm = buildArm(xArm);
  root.add(leftArm, rightArm);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 18), skinMat);
  head.position.y = 1.9 + yShift;
  head.castShadow = true;
  root.add(head);

  if (gender === 'female') {
    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.205, 16, 16, 0, Math.PI * 2, 0, Math.PI * 0.55),
      hairDarkMat
    );
    hairCap.position.y = 1.92 + yShift;
    hairCap.rotation.x = -0.25;

    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), hairDarkMat);
    bun.position.set(0, 1.92 + yShift, 0.19);

    const gajra = new THREE.Mesh(
      new THREE.TorusGeometry(0.115, 0.024, 8, 18),
      new THREE.MeshBasicMaterial({ color: 0xfff8e7 })
    );
    gajra.position.set(0, 1.92 + yShift, 0.18);

    root.add(hairCap, bun, gajra);

    if (isBride) {
      const veil = new THREE.Mesh(
        new THREE.ConeGeometry(0.34, 0.85, 16, 1, true),
        accentMat
      );
      veil.position.set(0, 1.7 + yShift, 0.12);
      root.add(veil);
    }
  } else if (showTurban) {
    const turban = new THREE.Mesh(
      new THREE.TorusGeometry(0.185, 0.082, 12, 24),
      new THREE.MeshStandardMaterial({ color: turbanColor, roughness: 0.45 })
    );
    turban.position.set(0, 2.03 + yShift, 0);
    turban.rotation.x = Math.PI / 2.2;

    const kalgi = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.21, 8), brassGoldMat);
    kalgi.position.set(0.11, 2.18 + yShift, -0.05);
    kalgi.rotation.z = -0.3;

    root.add(turban, kalgi);
  }

  return { root, leftLeg, rightLeg, leftArm, rightArm, head };
}

/* =========================================================
   5. 3D SIGNBOARD GENERATOR
========================================================= */
function create3DBoard({ subtitle, title, dateLine, width = 3.6, height = 1.25 }) {
  const texCanvas = document.createElement('canvas');
  texCanvas.width = 1024;
  texCanvas.height = Math.round(1024 * (height / width));
  const ctx = texCanvas.getContext('2d');

  const W = texCanvas.width;
  const H = texCanvas.height;

  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, '#4a0811');
  grad.addColorStop(0.5, '#730e1c');
  grad.addColorStop(1, '#3b050c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = '#ffd57e';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, W - 28, H - 28);
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 28, W - 56, H - 56);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#ffbe4f';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText(subtitle.toUpperCase(), W / 2, H * 0.23);

  let titleFontSize = 62;
  ctx.font = `bold ${titleFontSize}px Georgia, serif`;
  while (ctx.measureText(title).width > W - 110 && titleFontSize > 34) {
    titleFontSize -= 2;
    ctx.font = `bold ${titleFontSize}px Georgia, serif`;
  }
  ctx.fillStyle = '#ffffff';
  ctx.fillText(title, W / 2, H * 0.52);

  if (dateLine) {
    ctx.fillStyle = '#ffe29e';
    ctx.font = '600 30px sans-serif';
    ctx.fillText(dateLine, W / 2, H * 0.79);
  }

  const texture = new THREE.CanvasTexture(texCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;

  const group = new THREE.Group();
  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.16, height + 0.16, 0.12),
    brassGoldMat
  );
  const front = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ map: texture })
  );
  front.position.z = 0.065;

  const back = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ map: texture })
  );
  back.position.z = -0.065;
  back.rotation.y = Math.PI;

  group.add(frame, front, back);
  return group;
}

/* =========================================================
   6. COURTYARD GROUND, RED VELVET CARPET & DIYAS
========================================================= */
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(110, 150),
  new THREE.MeshStandardMaterial({ color: 0x3b1216, roughness: 0.78 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const carpetLength = 76;
const carpetCenterZ = -4;
const redCarpet = new THREE.Mesh(
  new THREE.BoxGeometry(2.8, 0.04, carpetLength),
  crimsonVelvetMat
);
redCarpet.position.set(0, 0.02, carpetCenterZ);
redCarpet.receiveShadow = true;
scene.add(redCarpet);

[-1.42, 1.42].forEach((xPos) => {
  const goldStrip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, carpetLength), brassGoldMat);
  goldStrip.position.set(xPos, 0.025, carpetCenterZ);
  scene.add(goldStrip);
});

for (let z = 31; z >= -39; z -= 2.5) {
  [-1.75, 1.75].forEach((x) => {
    const diya = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.1, 0.11, 14), brassGoldMat);
    diya.position.set(x, 0.055, z);
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.065, 0.18, 10),
      new THREE.MeshBasicMaterial({ color: 0xffd54f })
    );
    flame.position.set(x, 0.19, z);
    scene.add(diya, flame);
  });
}

/* =========================================================
   7. USER AS A 3D WALKING GUEST CHARACTER
========================================================= */
const userCharObj = createIndianCharacter({
  gender: 'male',
  outfitColor: 0x114b5f,
  accentColor: 0xeba938,
  turbanColor: 0xe65100
});
const userCharacter = userCharObj.root;
userCharacter.position.set(0, 0, 30.5);
scene.add(userCharacter);

const youHalo = new THREE.Mesh(
  new THREE.TorusGeometry(0.26, 0.02, 10, 32),
  new THREE.MeshBasicMaterial({ color: 0xffd57e })
);
youHalo.position.y = 2.45;
youHalo.rotation.x = Math.PI / 2;
userCharacter.add(youHalo);

/* =========================================================
   8. STAGE 1 (z = 24): IRON GATE + FAMILY MEMBERS WELCOMING
========================================================= */
const entryGateGroup = new THREE.Group();
entryGateGroup.position.set(0, 0, 24);
scene.add(entryGateGroup);

[-2.2, 2.2].forEach((px) => {
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 4.6, 20), sandstoneMat);
  pillar.position.set(px, 2.3, 0);
  pillar.castShadow = true;

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.26, 0.35, 20), brassGoldMat);
  cap.position.set(px, 4.7, 0);

  const kalash = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 16), brassGoldMat);
  kalash.position.set(px * 1.24, 0.32, 0.45);

  entryGateGroup.add(pillar, cap, kalash);
});

const topBeam = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.36, 0.52), brassGoldMat);
topBeam.position.set(0, 4.65, 0);
entryGateGroup.add(topBeam);

const wedsBoard = create3DBoard({
  subtitle: '॥ शुभ विवाह निमंत्रण ॥',
  title: 'Rohit weds Srishti',
  dateLine: '14–15 February 2027 • Jaipur',
  width: 3.7,
  height: 1.3
});
wedsBoard.position.set(0, 5.55, 0.15);
entryGateGroup.add(wedsBoard);

function createIronGateLeaf(side) {
  const hingePivot = new THREE.Group();
  hingePivot.position.set(side * 1.95, 0, 0);

  const leafWidth = 1.9;
  const leafHeight = 3.6;
  const centerOffset = -side * (leafWidth / 2);

  const topBar = new THREE.Mesh(new THREE.BoxGeometry(leafWidth, 0.12, 0.1), ironMat);
  topBar.position.set(centerOffset, leafHeight, 0);

  const midBar = new THREE.Mesh(new THREE.BoxGeometry(leafWidth, 0.1, 0.1), ironMat);
  midBar.position.set(centerOffset, leafHeight * 0.5, 0);

  const botBar = new THREE.Mesh(new THREE.BoxGeometry(leafWidth, 0.14, 0.1), ironMat);
  botBar.position.set(centerOffset, 0.15, 0);

  const innerStile = new THREE.Mesh(new THREE.BoxGeometry(0.12, leafHeight, 0.1), ironMat);
  innerStile.position.set(-side * (leafWidth - 0.06), leafHeight / 2, 0);

  const outerStile = new THREE.Mesh(new THREE.BoxGeometry(0.12, leafHeight, 0.1), ironMat);
  outerStile.position.set(-side * 0.06, leafHeight / 2, 0);

  hingePivot.add(topBar, midBar, botBar, innerStile, outerStile);

  for (let b = 1; b < 6; b++) {
    const bx = -side * ((leafWidth / 6) * b);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, leafHeight, 8), ironMat);
    bar.position.set(bx, leafHeight / 2, 0);

    const spear = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.24, 8), brassGoldMat);
    spear.position.set(bx, leafHeight + 0.16, 0);

    hingePivot.add(bar, spear);
  }

  const crest = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.04, 12, 28), brassGoldMat);
  crest.position.set(centerOffset, leafHeight * 0.5, 0.06);
  hingePivot.add(crest);

  return hingePivot;
}

const leftIronGate = createIronGateLeaf(-1);
const rightIronGate = createIronGateLeaf(1);
entryGateGroup.add(leftIronGate, rightIronGate);

// Family Members standing on both sides welcoming guests
const welcomeFamily = [];
const welcomerSpecs = [
  { x: -1.85, z: -2.2, rotY: -2.35, gender: 'male', outfit: 0x8e2430, accent: 0xffd57e, turban: 0xf57c00 },
  { x: 1.85, z: -2.2, rotY: 2.35, gender: 'female', outfit: 0xad1457, accent: 0xffd54f },
  { x: -1.85, z: -4.2, rotY: -2.35, gender: 'female', outfit: 0x00695c, accent: 0xffca28 },
  { x: 1.85, z: -4.2, rotY: 2.35, gender: 'male', outfit: 0x4a148c, accent: 0xeba938, turban: 0xd84315 }
];

welcomerSpecs.forEach((w) => {
  const member = createIndianCharacter({
    gender: w.gender,
    outfitColor: w.outfit,
    accentColor: w.accent,
    turbanColor: w.turban || 0xe65100
  });
  member.root.position.set(w.x, 0, w.z);
  member.root.rotation.y = w.rotY;
  member.leftArm.rotation.x = 0.85;
  member.leftArm.rotation.z = -0.35;
  member.rightArm.rotation.x = 2.2;
  member.rightArm.rotation.z = 0.25;
  entryGateGroup.add(member.root);
  welcomeFamily.push(member);
});

/* =========================================================
   9. STAGE 2 (z = 9): LIVE HALDI CEREMONY (CLEAR VIEW IN FRONT OF PILLARS)
========================================================= */
const haldiGroup = new THREE.Group();
haldiGroup.position.set(0, 0, 9);
scene.add(haldiGroup);

// Wide Arch Pillars at x = ±3.2 so they never block the Haldi characters
[-3.2, 3.2].forEach((px) => {
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 4.3, 18), sandstoneMat);
  col.position.set(px, 2.15, 0);
  haldiGroup.add(col);
});

const haldiBeam = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.32, 0.4), marigoldYellowMat);
haldiBeam.position.set(0, 4.35, 0);
haldiGroup.add(haldiBeam);

for (let x = -2.8; x <= 2.8; x += 0.46) {
  for (let d = 0; d < 4; d++) {
    const bud = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 8, 8),
      d % 2 === 0 ? marigoldYellowMat : marigoldOrangeMat
    );
    bud.position.set(x, 4.05 - d * 0.22, 0.2);
    haldiGroup.add(bud);
  }
}

const haldiBoard = create3DBoard({
  subtitle: 'CEREMONY 01 • 14 FEB',
  title: 'Haldi Utsav',
  dateLine: '11:00 AM • Phoolon Ki Holi',
  width: 3.5,
  height: 1.2
});
haldiBoard.position.set(0, 5.25, 0.25);
haldiGroup.add(haldiBoard);

// Left Side Live Haldi Station placed clearly inside & forward (x = -2.05, z = 0.85)
const haldiLeftStage = new THREE.Group();
haldiLeftStage.position.set(-2.05, 0, 0.85);
haldiLeftStage.rotation.y = -2.55;
haldiGroup.add(haldiLeftStage);

const chowki = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.32, 0.95), marigoldOrangeMat);
chowki.position.y = 0.16;
const chowkiTop = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.06, 1.02), brassGoldMat);
chowkiTop.position.y = 0.34;
haldiLeftStage.add(chowki, chowkiTop);

// Groom Rohit seated in Yellow Haldi Kurta
const haldiGroom = createIndianCharacter({
  gender: 'male',
  outfitColor: 0xfbc02d,
  accentColor: 0xff6f00,
  turbanColor: 0xf57c00,
  seated: true,
  scale: 0.94
});
haldiGroom.root.position.set(0, 0.36, 0);
haldiLeftStage.add(haldiGroom.root);

// Brass Haldi Urli Bowl in front of Groom
const haldiUrli = new THREE.Mesh(
  new THREE.SphereGeometry(0.34, 18, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
  brassGoldMat
);
haldiUrli.position.set(0, 0.42, -0.78);
const haldiPaste = new THREE.Mesh(new THREE.CircleGeometry(0.31, 18), marigoldYellowMat);
haldiPaste.rotation.x = -Math.PI / 2;
haldiPaste.position.set(0, 0.4, -0.78);
haldiLeftStage.add(haldiUrli, haldiPaste);

// Two Family Members applying Haldi to Rohit (completely visible)
const haldiApplier1 = createIndianCharacter({
  gender: 'female',
  outfitColor: 0x43a047,
  accentColor: 0xffeb3b,
  scale: 0.95
});
haldiApplier1.root.position.set(-0.56, 0, -0.35);
haldiApplier1.root.rotation.y = -1.15;
haldiLeftStage.add(haldiApplier1.root);

const haldiApplier2 = createIndianCharacter({
  gender: 'male',
  outfitColor: 0xff8f00,
  accentColor: 0xfff176,
  turbanColor: 0xe65100,
  scale: 0.95
});
haldiApplier2.root.position.set(0.56, 0, -0.35);
haldiApplier2.root.rotation.y = 1.15;
haldiLeftStage.add(haldiApplier2.root);

// Right Side Haldi Family Members cheering & showering flowers (x = 2.0, z = 0.75 & -0.45)
const haldiCheerGirl1 = createIndianCharacter({
  gender: 'female',
  outfitColor: 0xfdd835,
  accentColor: 0xe65100,
  scale: 0.95
});
haldiCheerGirl1.root.position.set(2.0, 0, 0.75);
haldiCheerGirl1.root.rotation.y = 2.55;
haldiGroup.add(haldiCheerGirl1.root);

const haldiCheerGirl2 = createIndianCharacter({
  gender: 'female',
  outfitColor: 0xff7043,
  accentColor: 0xfff176,
  scale: 0.95
});
haldiCheerGirl2.root.position.set(2.15, 0, -0.55);
haldiCheerGirl2.root.rotation.y = 2.75;
haldiGroup.add(haldiCheerGirl2.root);

/* =========================================================
   10. STAGE 3 (z = -6): SANGEET NIGHT (DHOLAK & DANCERS IN CLEAR VIEW)
========================================================= */
const sangeetGroup = new THREE.Group();
sangeetGroup.position.set(0, 0, -6);
scene.add(sangeetGroup);

// Wide Arch Pillars at x = ±3.2 so Dholak players & dancers stay 100% unobstructed
[-3.2, 3.2].forEach((px) => {
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 4.4, 18), brassGoldMat);
  col.position.set(px, 2.2, 0);
  sangeetGroup.add(col);
});

const sangeetArch = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.34, 0.42), crimsonVelvetMat);
sangeetArch.position.set(0, 4.45, 0);
sangeetGroup.add(sangeetArch);

const sangeetBoard = create3DBoard({
  subtitle: 'CEREMONY 02 • 14 FEB',
  title: 'Sangeet Sandhya',
  dateLine: '7:30 PM • Dholak & Dance',
  width: 3.5,
  height: 1.2
});
sangeetBoard.position.set(0, 5.35, 0.25);
sangeetGroup.add(sangeetBoard);

function create3DDholak() {
  const dholGroup = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6d3b1e, roughness: 0.45 });
  const skinHeadMat = new THREE.MeshStandardMaterial({ color: 0xf5e6cc, roughness: 0.6 });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.64, 18), woodMat);
  body.rotation.z = Math.PI / 2;

  const leftHead = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.04, 18), skinHeadMat);
  leftHead.rotation.z = Math.PI / 2;
  leftHead.position.x = -0.33;

  const rightHead = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.225, 0.04, 18), skinHeadMat);
  rightHead.rotation.z = Math.PI / 2;
  rightHead.position.x = 0.33;

  const brassRing1 = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.015, 8, 20), brassGoldMat);
  brassRing1.rotation.y = Math.PI / 2;
  brassRing1.position.x = -0.28;

  const brassRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.015, 8, 20), brassGoldMat);
  brassRing2.rotation.y = Math.PI / 2;
  brassRing2.position.x = 0.28;

  dholGroup.add(body, leftHead, rightHead, brassRing1, brassRing2);
  return dholGroup;
}

// Left Side: Seated Female Playing Dholak (placed cleanly at x = -2.0, z = 0.95)
const dholPlayerLeft = createIndianCharacter({
  gender: 'female',
  outfitColor: 0xc2185b,
  accentColor: 0xffd54f,
  seated: true,
  scale: 0.95
});
dholPlayerLeft.root.position.set(-2.0, 0.14, 0.95);
dholPlayerLeft.root.rotation.y = -2.5;
const leftCushion = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.48, 0.16, 18), crimsonVelvetMat);
leftCushion.position.set(-2.0, 0.08, 0.95);

const dholak1 = create3DDholak();
dholak1.position.set(0, 0.62, -0.34);
dholPlayerLeft.root.add(dholak1);
sangeetGroup.add(leftCushion, dholPlayerLeft.root);

// Right Side: Seated Female Playing Dholak (placed cleanly at x = 2.0, z = 0.95)
const dholPlayerRight = createIndianCharacter({
  gender: 'female',
  outfitColor: 0x00796b,
  accentColor: 0xffca28,
  seated: true,
  scale: 0.95
});
dholPlayerRight.root.position.set(2.0, 0.14, 0.95);
dholPlayerRight.root.rotation.y = 2.5;
const rightCushion = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.48, 0.16, 18), crimsonVelvetMat);
rightCushion.position.set(2.0, 0.08, 0.95);

const dholak2 = create3DDholak();
dholak2.position.set(0, 0.62, -0.34);
dholPlayerRight.root.add(dholak2);
sangeetGroup.add(rightCushion, dholPlayerRight.root);

// Dancing Females placed inside the open span (x = ±1.95 to ±2.25) with staggered Z depth
const sangeetDancers = [];
const dancerConfigs = [
  { x: -2.2, z: -0.55, outfit: 0x6a1b9a, accent: 0xffd54f, phase: 0 },
  { x: -1.95, z: -1.95, outfit: 0xe65100, accent: 0xfff176, phase: 1.5 },
  { x: 2.2, z: -0.55, outfit: 0x1565c0, accent: 0xffd54f, phase: 0.8 },
  { x: 1.95, z: -1.95, outfit: 0xad1457, accent: 0xffe082, phase: 2.3 }
];

dancerConfigs.forEach((dc) => {
  const dancer = createIndianCharacter({
    gender: 'female',
    outfitColor: dc.outfit,
    accentColor: dc.accent,
    scale: 0.94
  });
  dancer.root.position.set(dc.x, 0, dc.z);
  sangeetGroup.add(dancer.root);
  sangeetDancers.push({ char: dancer, phase: dc.phase });
});

/* =========================================================
   11. STAGE 4 (z = -21): SHAADI MANDAP — ROHIT & SRISHTI TAKING PHERAS
========================================================= */
const shaadiGroup = new THREE.Group();
shaadiGroup.position.set(0, 0, -21);
scene.add(shaadiGroup);

const vedi = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.35, 6.8), sandstoneMat);
vedi.position.y = 0.175;
const vediTop = new THREE.Mesh(new THREE.BoxGeometry(6.3, 0.08, 6.3), crimsonVelvetMat);
vediTop.position.y = 0.39;
shaadiGroup.add(vedi, vediTop);

[
  [-2.8, -2.8],
  [2.8, -2.8],
  [2.8, 2.8],
  [-2.8, 2.8]
].forEach(([cx, cz]) => {
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 4.7, 18), sandstoneMat);
  pillar.position.set(cx, 2.7, cz);
  shaadiGroup.add(pillar);
});

[-2.25, 2.25].forEach((dx) => {
  const drape = new THREE.Mesh(new THREE.BoxGeometry(1.15, 4.5, 0.16), crimsonVelvetMat);
  drape.position.set(dx, 2.65, -2.8);
  shaadiGroup.add(drape);
});

const mandapDome = new THREE.Mesh(new THREE.ConeGeometry(4.4, 2.0, 4), crimsonVelvetMat);
mandapDome.rotation.y = Math.PI / 4;
mandapDome.position.y = 6.1;
shaadiGroup.add(mandapDome);

[-1.35, 1.35].forEach((bx) => {
  const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.8), brassGoldMat);
  bracket.position.set(bx, 4.95, 3.15);
  shaadiGroup.add(bracket);
});

const shaadiBoard = create3DBoard({
  subtitle: 'CEREMONY 03 • 15 FEB',
  title: 'Shubh Vivah (Saat Phere)',
  dateLine: '11:15 AM • Rohit & Srishti Pheras',
  width: 3.6,
  height: 1.25
});
shaadiBoard.position.set(0, 5.15, 3.55);
shaadiGroup.add(shaadiBoard);

const havanKund = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.38, 1.05), brassGoldMat);
havanKund.position.set(0, 0.62, 0);
shaadiGroup.add(havanKund);

const fireTongues = [];
const flameColors = [0xff5722, 0xff9800, 0xffeb3b];
for (let f = 0; f < 5; f++) {
  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.2 - f * 0.02, 0.78 - f * 0.07, 10),
    new THREE.MeshBasicMaterial({ color: flameColors[f % 3], transparent: true, opacity: 0.92 })
  );
  flame.position.set((Math.random() - 0.5) * 0.2, 1.08, (Math.random() - 0.5) * 0.2);
  fireTongues.push(flame);
  shaadiGroup.add(flame);
}

const panditji = createIndianCharacter({
  gender: 'male',
  outfitColor: 0xff8f00,
  accentColor: 0xfff8e1,
  showTurban: false,
  seated: true,
  scale: 0.92
});
panditji.root.position.set(0, 0.43, -2.15);
panditji.root.rotation.y = Math.PI;
panditji.rightArm.rotation.x = 0.8;
shaadiGroup.add(panditji.root);

const groomPhera = createIndianCharacter({
  gender: 'male',
  outfitColor: 0xfbf2e1,
  accentColor: 0xb71c1c,
  turbanColor: 0xc62828,
  isGroom: true,
  scale: 0.96
});
groomPhera.root.position.y = 0.43;
shaadiGroup.add(groomPhera.root);

const bridePhera = createIndianCharacter({
  gender: 'female',
  outfitColor: 0xb71c1c,
  accentColor: 0xffd54f,
  isBride: true,
  scale: 0.92
});
bridePhera.root.position.y = 0.43;
shaadiGroup.add(bridePhera.root);

const gathbandhanMesh = new THREE.Mesh(
  new THREE.CylinderGeometry(0.028, 0.028, 1, 8),
  brassGoldMat
);
shaadiGroup.add(gathbandhanMesh);

/* =========================================================
   12. STAGE 5 (z = -36): SHAHI PREETI BHOJ PAVILION
========================================================= */
const bhojGroup = new THREE.Group();
bhojGroup.position.set(0, 0, -36);
scene.add(bhojGroup);

const bhojFloor = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.3, 5.6), sandstoneMat);
bhojFloor.position.set(0, 0.15, -1.2);
bhojGroup.add(bhojFloor);

[-2.7, 2.7].forEach((bx) => {
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 4.6, 18), brassGoldMat);
  col.position.set(bx, 2.45, 0);
  bhojGroup.add(col);
});

const bhojCanopy = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.38, 0.65), crimsonVelvetMat);
bhojCanopy.position.set(0, 4.75, 0);
bhojGroup.add(bhojCanopy);

for (let x = -2.2; x <= 2.2; x += 0.44) {
  for (let d = 0; d < 4; d++) {
    const bud = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 8, 8),
      d % 2 === 0 ? marigoldOrangeMat : marigoldYellowMat
    );
    bud.position.set(x, 4.42 - d * 0.22, 0.2);
    bhojGroup.add(bud);
  }
}

const bhojBoard = create3DBoard({
  subtitle: 'CEREMONY 04 • 15 FEB',
  title: 'Shahi Preeti Bhoj',
  dateLine: '8:00 PM • Royal Feast & Reception',
  width: 3.6,
  height: 1.25
});
bhojBoard.position.set(0, 5.45, 0.35);
bhojGroup.add(bhojBoard);

[-2.1, 2.1].forEach((tx) => {
  const table = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.75, 3.2), crimsonVelvetMat);
  table.position.set(tx, 0.675, -1.6);

  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.08, 3.3), brassGoldMat);
  tableTop.position.set(tx, 1.08, -1.6);
  bhojGroup.add(table, tableTop);

  [-0.9, 0, 0.9].forEach((tz) => {
    const thali = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.04, 16), brassGoldMat);
    thali.position.set(tx, 1.14, -1.6 + tz);
    bhojGroup.add(thali);
  });
});

/* =========================================================
   13. 3D PUSHPA VARSHA (FALLING PETALS)
========================================================= */
const petalMeshes = [];
const petalGeo = new THREE.CircleGeometry(0.12, 6);
const roseMat = new THREE.MeshBasicMaterial({ color: 0xe91e63, side: THREE.DoubleSide });
const gendaMat = new THREE.MeshBasicMaterial({ color: 0xff9800, side: THREE.DoubleSide });

for (let i = 0; i < 320; i++) {
  const p = new THREE.Mesh(petalGeo, i % 2 === 0 ? roseMat : gendaMat);
  p.position.set(
    (Math.random() - 0.5) * 18,
    Math.random() * 11 + 1,
    34 - Math.random() * 78
  );
  p.userData = {
    speed: 0.025 + Math.random() * 0.025,
    phase: Math.random() * Math.PI * 2
  };
  petalMeshes.push(p);
  scene.add(p);
}

function burstPetalsAroundUser() {
  petalMeshes.forEach((p, idx) => {
    if (idx < 160) {
      p.position.set(
        (Math.random() - 0.5) * 6,
        5 + Math.random() * 5,
        userCharacter.position.z - 2 + (Math.random() - 0.5) * 8
      );
      p.userData.speed = 0.055 + Math.random() * 0.03;
    }
  });
}

/* =========================================================
   14. STAGE-TO-SCROLL SYNC & HUD UPDATES
========================================================= */
const stages = [
  {
    maxProgress: 0.14,
    kicker: 'ENTRY GATE • FAMILY SWAGAT',
    title: 'Rohit weds Srishti',
    desc: 'Scroll down karein—Iron Gate khulega aur family members aapka swagat karenge.',
    time: '14th – 15th Feb 2027 • Rajwada Palace, Jaipur',
    cal: 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=Rohit+weds+Srishti&dates=20270214T053000Z/20270215T183000Z&location=Rajwada+Palace+Jaipur',
    dockIdx: 0
  },
  {
    maxProgress: 0.38,
    kicker: 'CEREMONY 01 • HALDI',
    title: 'Haldi & Phoolon Ki Holi',
    desc: 'Parivaar ke sadasya Rohit ko haldi lagate hue aur phoolon ki holi khelte hue.',
    time: 'Sun, 14 Feb 2027 • 11:00 AM • Haldi Courtyard',
    cal: 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=Haldi+Utsav+-+Rohit+weds+Srishti&dates=20270214T053000Z/20270214T090000Z&location=Rajwada+Palace+Jaipur',
    dockIdx: 1
  },
  {
    maxProgress: 0.63,
    kicker: 'CEREMONY 02 • SANGEET',
    title: 'Sangeet Sandhya',
    desc: 'Dholak ki thaap aur parivaar ki mahilaon ke nritya ke saath sangeet sandhya.',
    time: 'Sun, 14 Feb 2027 • 7:30 PM • Sangeet Pavilion',
    cal: 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=Sangeet+-+Rohit+weds+Srishti&dates=20270214T140000Z/20270214T180000Z&location=Rajwada+Palace+Jaipur',
    dockIdx: 2
  },
  {
    maxProgress: 0.84,
    kicker: 'CEREMONY 03 • SHAADI PHERAS',
    title: 'Shubh Vivah (Saat Phere)',
    desc: 'Pavitra Agni ke chaaron taraf Rohit aur Srishti ke saat phere.',
    time: 'Mon, 15 Feb 2027 • 11:15 AM • Mukhya Mandap',
    cal: 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=Shaadi+-+Rohit+weds+Srishti&dates=20270215T054500Z/20270215T093000Z&location=Rajwada+Palace+Jaipur',
    dockIdx: 3
  },
  {
    maxProgress: 1.05,
    kicker: 'CEREMONY 04 • SHAHI BHOJ',
    title: 'Shahi Preeti Bhoj',
    desc: 'Nav-dampati ko aashirwad dene aur shahi preeti bhoj ke liye aap sadar aamantrit hain.',
    time: 'Mon, 15 Feb 2027 • 8:00 PM • Royal Banquet Pavilion',
    cal: 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=Shahi+Bhoj+-+Rohit+weds+Srishti&dates=20270215T143000Z/20270215T183000Z&location=Rajwada+Palace+Jaipur',
    dockIdx: 4
  }
];

const scrollGuide = document.getElementById('scroll-guide');
const dockBtns = document.querySelectorAll('.dock-btn');
const infoPanel = document.getElementById('info-panel');
const panelTapHeader = document.getElementById('panel-tap-header');

let targetProgress = 0;
let currentProgress = 0;
let walkPhase = 0;
let activeStageIdx = -1;
let bhojCelebrated = false;

window.addEventListener('scroll', () => {
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  targetProgress = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;

  if (targetProgress > 0.015) {
    scrollGuide.classList.add('faded');
  } else {
    scrollGuide.classList.remove('faded');
  }
}, { passive: true });

dockBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    const p = Number(btn.dataset.progress);
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    window.scrollTo({ top: p * maxScroll, behavior: 'smooth' });
  });
});

panelTapHeader.addEventListener('click', () => {
  const isMin = infoPanel.classList.contains('minimized');
  infoPanel.classList.toggle('minimized', !isMin);
  panelTapHeader.setAttribute('aria-expanded', String(isMin));
});

function updateHUDForProgress(p) {
  const idx = stages.findIndex((s) => p <= s.maxProgress);
  if (idx === -1 || idx === activeStageIdx) return;
  activeStageIdx = idx;

  const st = stages[idx];
  document.getElementById('zone-kicker').textContent = st.kicker;
  document.getElementById('zone-title').textContent = st.title;
  document.getElementById('zone-desc').textContent = st.desc;
  document.getElementById('zone-time').textContent = st.time;
  document.getElementById('zone-cal').href = st.cal;

  dockBtns.forEach((b, i) => {
    b.classList.toggle('active', i === st.dockIdx);
  });

  if (idx === 4 && !bhojCelebrated) {
    bhojCelebrated = true;
    burstPetalsAroundUser();
  }
}

/* =========================================================
   15. AUDIO & WHATSAPP RSVP
========================================================= */
const bgMusic = document.getElementById('bg-music');
const musicBtn = document.getElementById('music-btn');
let isPlaying = false;

function toggleMusic() {
  if (!bgMusic) return;
  if (!isPlaying) {
    bgMusic.play().then(() => {
      isPlaying = true;
      musicBtn.textContent = '♫ Playing';
    }).catch(() => {});
  } else {
    bgMusic.pause();
    isPlaying = false;
    musicBtn.textContent = '♪ Music';
  }
}

musicBtn.addEventListener('click', toggleMusic);
document.getElementById('shower-petals-btn').addEventListener('click', burstPetalsAroundUser);

const rsvpModal = document.getElementById('rsvp-modal');
document.getElementById('open-rsvp-btn').addEventListener('click', () => rsvpModal.classList.add('open'));
document.getElementById('close-rsvp-btn').addEventListener('click', () => rsvpModal.classList.remove('open'));

const HOST_WHATSAPP = '919876543210';
document.getElementById('rsvp-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const name = document.getElementById('guest-name').value.trim();
  const side = document.getElementById('guest-side').value;
  const count = document.getElementById('guest-count').value;

  const text =
    `Namaste! *Rohit weds Srishti RSVP*\n` +
    `• Naam: ${name}\n` +
    `• Paksha: ${side}\n` +
    `• Pariwar Sadasya: ${count}\n` +
    `Hum vivah samaroh mein zaroor upasthit honge!`;

  window.open(`https://wa.me/${HOST_WHATSAPP}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  rsvpModal.classList.remove('open');
});

/* =========================================================
   16. REAL-TIME 3D ANIMATION LOOP
========================================================= */
const startZ = 30.5;
const endZ = -29.5;
const gathStart = new THREE.Vector3();
const gathEnd = new THREE.Vector3();

function animate(nowMs) {
  requestAnimationFrame(animate);
  const t = nowMs * 0.001;

  // 1. User Character Walking
  const prevProgress = currentProgress;
  currentProgress += (targetProgress - currentProgress) * 0.085;
  const delta = currentProgress - prevProgress;

  const charZ = startZ + (endZ - startZ) * currentProgress;
  userCharacter.position.z = charZ;
  characterLight.position.set(0, 3.6, charZ - 1.5);

  const moveSpeed = Math.abs(delta);
  if (moveSpeed > 0.00015) {
    walkPhase += moveSpeed * 125;
    const swingAngle = Math.sin(walkPhase) * 0.55;
    userCharObj.leftLeg.rotation.x = swingAngle;
    userCharObj.rightLeg.rotation.x = -swingAngle;
    userCharObj.leftArm.rotation.x = -swingAngle * 0.7;
    userCharObj.rightArm.rotation.x = swingAngle * 0.7;
    userCharacter.position.y = Math.abs(Math.cos(walkPhase)) * 0.06;
  } else {
    userCharObj.leftLeg.rotation.x *= 0.85;
    userCharObj.rightLeg.rotation.x *= 0.85;
    userCharObj.leftArm.rotation.x *= 0.85;
    userCharObj.rightArm.rotation.x *= 0.85;
    userCharacter.position.y *= 0.85;
  }

  youHalo.position.y = 2.45 + Math.sin(t * 3) * 0.04;

  // 2. Iron Gate Opening & Family Waving
  const gateOpenFactor = Math.min(1, Math.max(0, (currentProgress - 0.02) / 0.11));
  leftIronGate.rotation.y = gateOpenFactor * 1.78;
  rightIronGate.rotation.y = -gateOpenFactor * 1.78;

  welcomeFamily.forEach((m, idx) => {
    m.rightArm.rotation.z = 0.25 + Math.sin(t * 4.5 + idx) * 0.28;
  });

  // 3. Haldi Ceremony Animation
  const haldiCycle = Math.sin(t * 2.6);
  haldiApplier1.rightArm.rotation.x = 1.15 + haldiCycle * 0.55;
  haldiApplier2.leftArm.rotation.x = 1.15 - haldiCycle * 0.55;

  [haldiCheerGirl1, haldiCheerGirl2].forEach((girl, idx) => {
    girl.leftArm.rotation.x = 2.1 + Math.sin(t * 5 + idx) * 0.3;
    girl.rightArm.rotation.x = 2.1 - Math.sin(t * 5 + idx) * 0.3;
  });

  // 4. Sangeet Dholak & Dance Animation
  const drumBeat = Math.sin(t * 14);
  dholPlayerLeft.leftArm.rotation.x = 0.95 + drumBeat * 0.25;
  dholPlayerLeft.rightArm.rotation.x = 0.95 - drumBeat * 0.25;
  dholPlayerRight.leftArm.rotation.x = 0.95 - drumBeat * 0.25;
  dholPlayerRight.rightArm.rotation.x = 0.95 + drumBeat * 0.25;

  sangeetDancers.forEach((d) => {
    const step = t * 4.2 + d.phase;
    d.char.root.rotation.y = Math.sin(t * 1.8 + d.phase) * 1.4;
    d.char.root.position.y = Math.abs(Math.sin(step)) * 0.12;
    d.char.leftArm.rotation.x = 2.2 + Math.sin(step) * 0.45;
    d.char.rightArm.rotation.x = 2.2 - Math.sin(step) * 0.45;
    d.char.leftArm.rotation.z = -0.35 + Math.cos(step) * 0.25;
    d.char.rightArm.rotation.z = 0.35 - Math.cos(step) * 0.25;
  });

  // 5. Shaadi Mandap Pheras Around Sacred Agni
  const pheraRadius = 1.38;
  const groomAngle = t * 0.65;
  const brideAngle = groomAngle - 0.58;

  groomPhera.root.position.x = Math.cos(groomAngle) * pheraRadius;
  groomPhera.root.position.z = Math.sin(groomAngle) * pheraRadius;
  groomPhera.root.rotation.y = Math.atan2(Math.sin(groomAngle), -Math.cos(groomAngle));

  const pheraWalk = Math.sin(t * 6.5) * 0.38;
  groomPhera.leftLeg.rotation.x = pheraWalk;
  groomPhera.rightLeg.rotation.x = -pheraWalk;
  groomPhera.leftArm.rotation.x = -pheraWalk * 0.5;
  groomPhera.rightArm.rotation.x = pheraWalk * 0.5;

  bridePhera.root.position.x = Math.cos(brideAngle) * pheraRadius;
  bridePhera.root.position.z = Math.sin(brideAngle) * pheraRadius;
  bridePhera.root.rotation.y = Math.atan2(Math.sin(brideAngle), -Math.cos(brideAngle));
  bridePhera.root.position.y = 0.43 + Math.abs(Math.cos(t * 6.5)) * 0.03;
  bridePhera.leftArm.rotation.x = 0.45;
  bridePhera.rightArm.rotation.x = 0.45;

  gathStart.set(groomPhera.root.position.x, 1.45, groomPhera.root.position.z);
  gathEnd.set(bridePhera.root.position.x, 1.38, bridePhera.root.position.z);
  gathbandhanMesh.position.copy(gathStart).lerp(gathEnd, 0.5);
  gathbandhanMesh.scale.y = gathStart.distanceTo(gathEnd);
  gathbandhanMesh.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    gathEnd.clone().sub(gathStart).normalize()
  );

  fireTongues.forEach((flame, idx) => {
    flame.scale.y = 0.85 + Math.sin(t * 14 + idx * 2) * 0.28;
  });

  // 6. Camera Follow & Petals Shower
  camera.position.set(0, 3.55, charZ + 5.8);
  camera.lookAt(0, 2.35, charZ - 6.5);

  petalMeshes.forEach((p) => {
    p.position.y -= p.userData.speed;
    p.position.x += Math.sin(t * 1.5 + p.userData.phase) * 0.012;
    p.rotation.x += 0.03;
    p.rotation.y += 0.02;

    if (p.position.y < 0.1) {
      p.position.y = 9 + Math.random() * 4;
      p.userData.speed = 0.025 + Math.random() * 0.025;
    }
  });

  updateHUDForProgress(currentProgress);
  renderer.render(scene, camera);
}
requestAnimationFrame(animate);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
