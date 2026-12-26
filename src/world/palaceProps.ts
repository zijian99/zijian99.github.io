import * as THREE from 'three';

export type TrackFn = <T extends { dispose: () => void }>(item: T) => T;

export interface PalaceMaterialPalette {
  ivoryStone: THREE.MeshStandardMaterial;
  warmMarble: THREE.MeshStandardMaterial;
  gold: THREE.MeshStandardMaterial;
  antiqueGold: THREE.MeshStandardMaterial;
  bronze: THREE.MeshStandardMaterial;
  sapphireVelvet: THREE.MeshStandardMaterial;
  glowSprite: THREE.Texture;
}

export interface OrnateColumnRig {
  group: THREE.Group;
  shadowCasters: THREE.Mesh[];
}

export interface OctagonalFountainRig {
  group: THREE.Group;
  crystalCluster: THREE.Group;
  rings: [THREE.Mesh, THREE.Mesh, THREE.Mesh];
  waterShimmer: THREE.Mesh;
  atriumLight: THREE.PointLight;
  ripples: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; phase: number }>;
  shadowCasters: THREE.Mesh[];
}

export interface ShrinePedestalRig {
  group: THREE.Group;
  crystalCluster: THREE.Group;
  runeRing: THREE.Mesh;
  runeRingMat: THREE.MeshBasicMaterial;
  clickTargets: THREE.Object3D[];
  shadowCasters: THREE.Mesh[];
  crystalBaseY: number;
}

export interface LibraryLandmarkRig {
  group: THREE.Group;
  grimoireGroup: THREE.Group;
  grimoireHalo: THREE.Mesh;
  grimoireAuraMat: THREE.MeshBasicMaterial;
  shadowCasters: THREE.Mesh[];
}

export interface WaystoneLandmarkRig {
  group: THREE.Group;
  outerRing: THREE.Mesh;
  innerRing: THREE.Mesh;
  coreCrystal: THREE.Group;
  coreHaloMat: THREE.MeshBasicMaterial;
  shadowCasters: THREE.Mesh[];
}

export interface SanctuaryThroneRig {
  group: THREE.Group;
  crestGroup: THREE.Group;
  clickTargets: THREE.Object3D[];
  shadowCasters: THREE.Mesh[];
}

export interface SanctuaryBrazierRig {
  group: THREE.Group;
  flameMesh: THREE.Mesh;
  haloMesh: THREE.Mesh;
  groundGlowMat: THREE.MeshBasicMaterial;
  phase: number;
  shadowCasters: THREE.Mesh[];
}

export interface PortalWaygateRig {
  group: THREE.Group;
  crystalCluster: THREE.Group;
  gimbalRing: THREE.Mesh;
  sigilMesh: THREE.Mesh;
  sigilMat: THREE.MeshBasicMaterial;
  veilMat: THREE.MeshBasicMaterial;
  motesGeo: THREE.BufferGeometry;
  motePhases: Float32Array;
  moteCount: number;
  clickTargets: THREE.Object3D[];
  shadowCasters: THREE.Mesh[];
  crystalBaseY: number;
}

export interface SanctuaryChandelierRig {
  group: THREE.Group;
  haloMeshes: THREE.Mesh[];
  phase: number;
}

export interface CelestialVistaRig {
  group: THREE.Group;
  cloudDrifters: Array<{ mesh: THREE.Mesh; baseX: number; speed: number; amp: number; phase: number }>;
  floatingIslands: Array<{ group: THREE.Group; baseY: number; phase: number }>;
  shadowCasters: THREE.Mesh[];
}

/**
 * 构建六棱双锥晶柱几何体（flatShading 下棱面清晰承接高光，还原 FF 水晶宝石质感）
 */
function createFacetedCrystalGeometry(
  track: TrackFn,
  radius: number,
  height: number,
): THREE.LatheGeometry {
  const halfH = height / 2;
  const profile = [
    new THREE.Vector2(0.001, -halfH),
    new THREE.Vector2(radius * 0.78, -halfH * 0.42),
    new THREE.Vector2(radius, halfH * 0.2),
    new THREE.Vector2(0.001, halfH),
  ];
  const geo = track(new THREE.LatheGeometry(profile, 6));
  geo.computeVertexNormals();
  return geo;
}

/**
 * 构建澄澈星海镜池纹理（用于八角共鸣喷泉池面）
 */
function createFountainMirrorTexture(track: TrackFn): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 8, 128, 128, 132);
    grad.addColorStop(0.0, '#9cf0ff');
    grad.addColorStop(0.32, '#4bc6f2');
    grad.addColorStop(0.68, '#1e76bd');
    grad.addColorStop(1.0, '#103b73');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    // 细腻同心水波与星芒纹路
    ctx.strokeStyle = 'rgba(232, 250, 255, 0.3)';
    ctx.lineWidth = 1.6;
    for (const r of [30, 56, 84, 108]) {
      ctx.beginPath();
      ctx.arc(128, 128, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(255, 240, 198, 0.22)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(128 + Math.cos(a) * 26, 128 + Math.sin(a) * 26);
      ctx.lineTo(128 + Math.cos(a) * 114, 128 + Math.sin(a) * 114);
      ctx.stroke();
    }
  }
  const tex = track(new THREE.CanvasTexture(canvas));
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 构建悬浮奥术符文光环纹理（用于神龛水晶底部与法典圣光）
 */
function createArcaneRuneRingTexture(track: TrackFn, accentHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 256, 256);
    const tint = new THREE.Color('#9ee2ff').lerp(new THREE.Color(accentHex), 0.35);
    const strokeMain = `#${tint.getHexString()}`;

    ctx.strokeStyle = strokeMain;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(128, 128, 104, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 236, 186, 0.78)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(128, 128, 86, 0, Math.PI * 2);
    ctx.stroke();

    // 12 道星轨刻度与 4 枚菱形圣印
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      const inner = i % 3 === 0 ? 74 : 88;
      const outer = 104;
      ctx.strokeStyle = i % 3 === 0 ? '#ffe7ad' : strokeMain;
      ctx.lineWidth = i % 3 === 0 ? 2.6 : 1.5;
      ctx.beginPath();
      ctx.moveTo(128 + Math.cos(a) * inner, 128 + Math.sin(a) * inner);
      ctx.lineTo(128 + Math.cos(a) * outer, 128 + Math.sin(a) * outer);
      ctx.stroke();
    }

    ctx.fillStyle = '#fff3d1';
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const cx = 128 + Math.cos(a) * 95;
      const cy = 128 + Math.sin(a) * 95;
      ctx.beginPath();
      ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = track(new THREE.CanvasTexture(canvas));
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 构建天象星盘纹理（用于东北角 Sky Waystone 底座铭盘）
 */
function createCompassDialTexture(track: TrackFn): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#e7dfd2';
    ctx.fillRect(0, 0, 256, 256);

    const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 126);
    grad.addColorStop(0.0, '#d8ecfa');
    grad.addColorStop(0.45, '#ebe4d8');
    grad.addColorStop(1.0, '#d6cbb8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = '#cfa95e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(128, 128, 114, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(128, 128, 92, 0, Math.PI * 2);
    ctx.stroke();

    // 八向鎏金罗盘星芒
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const len = i % 2 === 0 ? 106 : 74;
      ctx.fillStyle = i % 2 === 0 ? '#d8b263' : '#7cb8de';
      ctx.beginPath();
      ctx.moveTo(128, 128);
      ctx.lineTo(128 + Math.cos(a - 0.14) * 24, 128 + Math.sin(a - 0.14) * 24);
      ctx.lineTo(128 + Math.cos(a) * len, 128 + Math.sin(a) * len);
      ctx.lineTo(128 + Math.cos(a + 0.14) * 24, 128 + Math.sin(a + 0.14) * 24);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = '#8ad8ff';
    ctx.beginPath();
    ctx.arc(128, 128, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f2d99b';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  const tex = track(new THREE.CanvasTexture(canvas));
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 构建展开黄金魔导书页纹理（细腻星图羊皮纸，无杂乱大字）
 */
function createGrimoirePageTexture(track: TrackFn): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#faf1dc';
    ctx.fillRect(0, 0, 256, 192);

    ctx.strokeStyle = '#d3ad62';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, 236, 172);

    // 左侧星阵圆环
    ctx.strokeStyle = '#6ba7d9';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(68, 96, 36, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(68, 54);
    ctx.lineTo(96, 96);
    ctx.lineTo(68, 138);
    ctx.lineTo(40, 96);
    ctx.closePath();
    ctx.stroke();

    // 右侧优雅金褐经文排线
    ctx.strokeStyle = 'rgba(130, 98, 56, 0.55)';
    ctx.lineWidth = 2.5;
    for (let row = 0; row < 7; row++) {
      const y = 44 + row * 17;
      ctx.beginPath();
      ctx.moveTo(132, y);
      ctx.lineTo(222 - (row % 3) * 14, y);
      ctx.stroke();
    }
  }
  const tex = track(new THREE.CanvasTexture(canvas));
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 构建正宗 FF Resonance 多棱通透共鸣水晶簇（主晶柱 + 斜生伴生副晶 + 珍珠苍蓝星核）
 */
export function buildResonanceCrystalCluster(
  track: TrackFn,
  accentHex: string,
  scale = 1,
  companionCount: 2 | 3 | 4 = 3,
): THREE.Group {
  const group = new THREE.Group();

  // 统一以清澈 FF 苍蓝星晶为基调，轻柔混入展台专属色相，保持圣殿色彩秩序感
  const baseAzure = new THREE.Color('#96e4ff');
  const accentColor = new THREE.Color(accentHex);
  const outerTint = baseAzure.clone().lerp(accentColor, 0.25);
  const coreTint = new THREE.Color('#ffffff').lerp(outerTint, 0.26);

  const outerMat = track(
    new THREE.MeshStandardMaterial({
      color: outerTint,
      emissive: outerTint,
      emissiveIntensity: 0.34,
      roughness: 0.06,
      metalness: 0.42,
      transparent: true,
      opacity: 0.66,
      depthWrite: false,
      flatShading: true,
    }),
  );
  const innerCoreMat = track(
    new THREE.MeshBasicMaterial({
      color: coreTint,
      transparent: true,
      opacity: 0.94,
    }),
  );

  // 主晶柱
  const mainPrism = new THREE.Mesh(
    createFacetedCrystalGeometry(track, 0.29 * scale, 1.38 * scale),
    outerMat,
  );
  group.add(mainPrism);

  // 内发光珍珠星核
  const innerCore = new THREE.Mesh(
    createFacetedCrystalGeometry(track, 0.13 * scale, 0.78 * scale),
    innerCoreMat,
  );
  group.add(innerCore);

  // 错落环生的伴生副晶
  const allSpecs = [
    { x: -0.24, y: -0.18, z: 0.14, rx: 0.16, rz: 0.38, r: 0.16, h: 0.78 },
    { x: 0.23, y: -0.22, z: -0.12, rx: -0.18, rz: -0.4, r: 0.15, h: 0.72 },
    { x: 0.08, y: -0.28, z: 0.24, rx: 0.34, rz: -0.16, r: 0.13, h: 0.62 },
    { x: -0.14, y: -0.26, z: -0.22, rx: -0.32, rz: 0.24, r: 0.14, h: 0.66 },
  ];

  for (let i = 0; i < companionCount; i++) {
    const sp = allSpecs[i];
    if (!sp) continue;
    const sub = new THREE.Mesh(
      createFacetedCrystalGeometry(track, sp.r * scale, sp.h * scale),
      outerMat,
    );
    sub.position.set(sp.x * scale, sp.y * scale, sp.z * scale);
    sub.rotation.set(sp.rx, i * 0.9, sp.rz);
    group.add(sub);
  }

  return group;
}

/**
 * 1. 古典白玉鎏金圣殿柱（阶梯方座 + 双环爱奥尼柱础 + 凹槽收分柱身 + 雕花柱头与顶板）
 */
export function buildOrnateColumn(
  track: TrackFn,
  materials: PalaceMaterialPalette,
  height = 10.2,
): OrnateColumnRig {
  const group = new THREE.Group();
  const shadowCasters: THREE.Mesh[] = [];

  // 阶梯方形柱座（底座严格控制在 1.44 内，贴合 PILLARS.radius = 0.65 碰撞盒）
  const plinthLower = new THREE.Mesh(track(new THREE.BoxGeometry(1.44, 0.24, 1.44)), materials.ivoryStone);
  plinthLower.position.y = 0.12;
  plinthLower.receiveShadow = true;
  group.add(plinthLower);

  const plinthUpper = new THREE.Mesh(track(new THREE.BoxGeometry(1.2, 0.2, 1.2)), materials.warmMarble);
  plinthUpper.position.y = 0.34;
  plinthUpper.receiveShadow = true;
  group.add(plinthUpper);

  const plinthTrim = new THREE.Mesh(track(new THREE.BoxGeometry(1.26, 0.045, 1.26)), materials.gold);
  plinthTrim.position.y = 0.45;
  group.add(plinthTrim);

  // 双环古典柱础（Attic Base: 下圆环 + 内收凹槽 + 上圆环 + 金领环）
  const lowerTorus = new THREE.Mesh(track(new THREE.TorusGeometry(0.52, 0.085, 8, 20)), materials.ivoryStone);
  lowerTorus.rotation.x = Math.PI / 2;
  lowerTorus.position.y = 0.54;
  group.add(lowerTorus);

  const scotia = new THREE.Mesh(track(new THREE.CylinderGeometry(0.47, 0.5, 0.14, 16)), materials.warmMarble);
  scotia.position.y = 0.66;
  group.add(scotia);

  const upperTorus = new THREE.Mesh(track(new THREE.TorusGeometry(0.48, 0.06, 8, 20)), materials.ivoryStone);
  upperTorus.rotation.x = Math.PI / 2;
  upperTorus.position.y = 0.76;
  group.add(upperTorus);

  const baseGoldCollar = new THREE.Mesh(track(new THREE.TorusGeometry(0.49, 0.032, 8, 24)), materials.gold);
  baseGoldCollar.rotation.x = Math.PI / 2;
  baseGoldCollar.position.y = 0.85;
  group.add(baseGoldCollar);

  // 优雅收分柱身 + 8 条古典立棱（自然塑造 HD-2D 垂直明暗条纹）
  const capitalStartY = height - 1.02;
  const shaftStartY = 0.86;
  const shaftH = capitalStartY - shaftStartY;
  const shaftMidY = shaftStartY + shaftH / 2;

  const shaft = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.4, 0.47, shaftH, 16)),
    materials.warmMarble,
  );
  shaft.position.y = shaftMidY;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  group.add(shaft);
  shadowCasters.push(shaft);

  const ribGeo = track(new THREE.CylinderGeometry(0.036, 0.044, shaftH - 0.18, 6));
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    const rib = new THREE.Mesh(ribGeo, materials.ivoryStone);
    rib.position.set(Math.cos(angle) * 0.425, shaftMidY, Math.sin(angle) * 0.425);
    group.add(rib);
  }

  // 上部鎏金颈环与圆雕承盘（Echinus）
  const neckGoldCollar = new THREE.Mesh(track(new THREE.TorusGeometry(0.42, 0.036, 8, 24)), materials.gold);
  neckGoldCollar.rotation.x = Math.PI / 2;
  neckGoldCollar.position.y = capitalStartY + 0.04;
  group.add(neckGoldCollar);

  const capitalProfile = [
    new THREE.Vector2(0.41, 0),
    new THREE.Vector2(0.46, 0.18),
    new THREE.Vector2(0.56, 0.46),
    new THREE.Vector2(0.65, 0.62),
  ];
  const echinus = new THREE.Mesh(
    track(new THREE.LatheGeometry(capitalProfile, 16)),
    materials.ivoryStone,
  );
  echinus.position.y = capitalStartY + 0.06;
  echinus.castShadow = true;
  group.add(echinus);

  // 四角鎏金涡卷饰件
  const voluteGeo = track(new THREE.TorusGeometry(0.11, 0.03, 6, 12));
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const volute = new THREE.Mesh(voluteGeo, materials.antiqueGold);
      volute.position.set(sx * 0.48, capitalStartY + 0.62, sz * 0.48);
      volute.rotation.y = Math.atan2(sx, sz);
      group.add(volute);
    }
  }

  // 方形柱冠顶板（Abacus）与鎏金额缘
  const abacus = new THREE.Mesh(track(new THREE.BoxGeometry(1.36, 0.22, 1.36)), materials.ivoryStone);
  abacus.position.y = height - 0.22;
  abacus.receiveShadow = true;
  group.add(abacus);

  const abacusCrown = new THREE.Mesh(track(new THREE.BoxGeometry(1.44, 0.07, 1.44)), materials.gold);
  abacusCrown.position.y = height - 0.075;
  group.add(abacusCrown);

  return { group, shadowCasters };
}

/**
 * 2. 中央八角白玉鎏金共鸣圣泉（真下沉镜池 + 四角金顶塔饰 + 阶梯晶坛 + FF 共鸣大水晶 + 三重反向星轨金环）
 */
export function buildOctagonalFountain(
  track: TrackFn,
  materials: PalaceMaterialPalette,
  halfSize: number,
): OctagonalFountainRig {
  const group = new THREE.Group();
  const shadowCasters: THREE.Mesh[] = [];
  const ripples: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; phase: number }> = [];

  // 八边形对边距离 = outerRadius * cos(PI/8)，确保严格贴合 FOUNTAIN_SPEC.halfSize
  const cosOct = Math.cos(Math.PI / 8);
  const outerRadius = (halfSize - 0.03) / cosOct;
  const wallApothem = halfSize - 0.16;
  const sideLen = 2 * wallApothem * Math.tan(Math.PI / 8) + 0.06;

  // 底层八角大理石台基
  const baseStep = new THREE.Mesh(
    track(new THREE.CylinderGeometry(outerRadius * 0.99, outerRadius * 1.03, 0.16, 8)),
    materials.ivoryStone,
  );
  baseStep.rotation.y = Math.PI / 8;
  baseStep.position.y = 0.08;
  baseStep.receiveShadow = true;
  group.add(baseStep);

  // 真下沉八角白玉池壁（8 段围壁 + 顶部鎏金压顶条）
  const wallGeo = track(new THREE.BoxGeometry(sideLen, 0.56, 0.28));
  const rimGeo = track(new THREE.BoxGeometry(sideLen + 0.06, 0.07, 0.34));
  const innerLipGeo = track(new THREE.BoxGeometry(sideLen - 0.12, 0.05, 0.08));

  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const wx = Math.sin(a) * wallApothem;
    const wz = Math.cos(a) * wallApothem;

    const wall = new THREE.Mesh(wallGeo, materials.warmMarble);
    wall.position.set(wx, 0.34, wz);
    wall.rotation.y = a;
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);
    shadowCasters.push(wall);

    const rim = new THREE.Mesh(rimGeo, materials.gold);
    rim.position.set(wx, 0.64, wz);
    rim.rotation.y = a;
    group.add(rim);

    const innerLip = new THREE.Mesh(innerLipGeo, materials.antiqueGold);
    innerLip.position.set(Math.sin(a) * (wallApothem - 0.15), 0.49, Math.cos(a) * (wallApothem - 0.15));
    innerLip.rotation.y = a;
    group.add(innerLip);
  }

  // 4 座精致鎏金角柱顶饰（收于方形碰撞盒四角内部）
  const finialCoord = halfSize - 0.38;
  const postBaseGeo = track(new THREE.CylinderGeometry(0.16, 0.21, 0.72, 8));
  const postCapGeo = track(new THREE.CylinderGeometry(0.22, 0.15, 0.1, 8));
  const postOrbGeo = track(new THREE.OctahedronGeometry(0.11, 0));
  const finialGemMat = track(
    new THREE.MeshStandardMaterial({
      color: '#9ee8ff',
      emissive: new THREE.Color('#4cc6ff'),
      emissiveIntensity: 0.9,
      roughness: 0.16,
      metalness: 0.2,
    }),
  );

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const fx = sx * finialCoord;
      const fz = sz * finialCoord;

      const post = new THREE.Mesh(postBaseGeo, materials.ivoryStone);
      post.position.set(fx, 0.42, fz);
      post.castShadow = true;
      group.add(post);

      const cap = new THREE.Mesh(postCapGeo, materials.gold);
      cap.position.set(fx, 0.82, fz);
      group.add(cap);

      const orb = new THREE.Mesh(postOrbGeo, finialGemMat);
      orb.scale.set(0.8, 1.35, 0.8);
      orb.position.set(fx, 1.04, fz);
      group.add(orb);
    }
  }

  // 下沉式发光青蓝镜池水面 + 轻柔旋转微光层
  const poolTex = createFountainMirrorTexture(track);
  const waterRadius = (wallApothem - 0.1) / cosOct;
  const waterBase = new THREE.Mesh(
    track(new THREE.CylinderGeometry(waterRadius, waterRadius, 0.04, 8)),
    track(
      new THREE.MeshStandardMaterial({
        map: poolTex,
        emissive: new THREE.Color('#2895dc'),
        emissiveIntensity: 0.62,
        roughness: 0.08,
        metalness: 0.28,
      }),
    ),
  );
  waterBase.rotation.y = Math.PI / 8;
  waterBase.position.y = 0.45;
  group.add(waterBase);

  const waterShimmer = new THREE.Mesh(
    track(new THREE.RingGeometry(0.88, waterRadius * 0.88, 32)),
    track(
      new THREE.MeshBasicMaterial({
        map: createArcaneRuneRingTexture(track, '#6be0ff'),
        transparent: true,
        opacity: 0.32,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    ),
  );
  waterShimmer.rotation.x = -Math.PI / 2;
  waterShimmer.position.y = 0.485;
  group.add(waterShimmer);

  // 池心三层阶梯八角水晶圣坛 + 4 枝托举金瓣弧臂
  const altarTiers = [
    { rTop: 0.94, rBot: 1.06, h: 0.26, y: 0.52 },
    { rTop: 0.72, rBot: 0.82, h: 0.28, y: 0.78 },
    { rTop: 0.5, rBot: 0.6, h: 0.46, y: 1.14 },
  ];
  for (const tier of altarTiers) {
    const m = new THREE.Mesh(
      track(new THREE.CylinderGeometry(tier.rTop, tier.rBot, tier.h, 8)),
      materials.ivoryStone,
    );
    m.rotation.y = Math.PI / 8;
    m.position.y = tier.y;
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
    shadowCasters.push(m);

    const band = new THREE.Mesh(
      track(new THREE.TorusGeometry(tier.rTop + 0.02, 0.028, 8, 24)),
      materials.gold,
    );
    band.rotation.x = Math.PI / 2;
    band.position.y = tier.y + tier.h / 2;
    group.add(band);
  }

  // 圣坛顶端 4 根优雅向心舒展的金莲托瓣
  const petalCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.46, 1.32, 0),
    new THREE.Vector3(0.66, 1.66, 0),
    new THREE.Vector3(0.48, 2.02, 0),
  ]);
  const petalGeo = track(new THREE.TubeGeometry(petalCurve, 12, 0.032, 6, false));
  for (let i = 0; i < 4; i++) {
    const petal = new THREE.Mesh(petalGeo, materials.gold);
    petal.rotation.y = (i * Math.PI) / 2 + Math.PI / 4;
    group.add(petal);
  }

  // 中央 FF 共鸣大水晶簇（主晶 + 4 伴生副晶 + 发光核心）
  const crystalCluster = buildResonanceCrystalCluster(track, '#48ccff', 2.05, 4);
  crystalCluster.position.y = 3.12;
  group.add(crystalCluster);

  // 三重反向旋转纤细金色星盘谐振环
  const ringA = new THREE.Mesh(track(new THREE.TorusGeometry(1.88, 0.032, 8, 48)), materials.gold);
  ringA.position.y = 3.12;
  const nodeGeo = track(new THREE.OctahedronGeometry(0.075, 0));
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const node = new THREE.Mesh(nodeGeo, materials.antiqueGold);
    node.position.set(Math.cos(a) * 1.88, Math.sin(a) * 1.88, 0);
    ringA.add(node);
  }
  group.add(ringA);

  const ringB = new THREE.Mesh(track(new THREE.TorusGeometry(1.5, 0.025, 8, 44)), materials.gold);
  ringB.position.y = 3.12;
  group.add(ringB);

  const ringC = new THREE.Mesh(track(new THREE.TorusGeometry(1.16, 0.02, 8, 36)), materials.antiqueGold);
  ringC.position.y = 3.12;
  group.add(ringC);

  // 地面缓慢扩散的共鸣光波涟漪
  for (let i = 0; i < 3; i++) {
    const rMat = track(
      new THREE.MeshBasicMaterial({
        color: i === 1 ? '#ffe4a8' : '#88dcff',
        transparent: true,
        opacity: 0.3,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    const rMesh = new THREE.Mesh(track(new THREE.RingGeometry(2.56, 2.68, 48)), rMat);
    rMesh.rotation.x = -Math.PI / 2;
    rMesh.position.y = 0.032;
    group.add(rMesh);
    ripples.push({ mesh: rMesh, mat: rMat, phase: i / 3 });
  }

  const atriumLight = new THREE.PointLight('#74d4ff', 8.2, 22, 1.45);
  atriumLight.position.set(0, 3.7, 0);
  group.add(atriumLight);

  return {
    group,
    crystalCluster,
    rings: [ringA, ringB, ringC],
    waterShimmer,
    atriumLight,
    ripples,
    shadowCasters,
  };
}

/**
 * 3. 项目星晶神龛基座（多层八角大理石台 + 鎏金斜边 + 四弧金爪托架 + 通透水晶簇 + 悬浮符文环）
 */
export function buildOrnateShrinePedestal(
  track: TrackFn,
  materials: PalaceMaterialPalette,
  accentHex: string,
  exhibitId: string,
): ShrinePedestalRig {
  const group = new THREE.Group();
  const clickTargets: THREE.Object3D[] = [];
  const shadowCasters: THREE.Mesh[] = [];

  // 三层阶梯八角白玉基座与鎏金镶边
  const tier1 = new THREE.Mesh(track(new THREE.CylinderGeometry(0.88, 0.96, 0.16, 8)), materials.ivoryStone);
  tier1.rotation.y = Math.PI / 8;
  tier1.position.y = 0.08;
  tier1.receiveShadow = true;
  group.add(tier1);

  const trim1 = new THREE.Mesh(track(new THREE.TorusGeometry(0.88, 0.024, 8, 24)), materials.gold);
  trim1.rotation.x = Math.PI / 2;
  trim1.position.y = 0.165;
  group.add(trim1);

  const tier2 = new THREE.Mesh(track(new THREE.CylinderGeometry(0.68, 0.76, 0.18, 8)), materials.warmMarble);
  tier2.rotation.y = Math.PI / 8;
  tier2.position.y = 0.25;
  tier2.receiveShadow = true;
  group.add(tier2);

  const trim2 = new THREE.Mesh(track(new THREE.TorusGeometry(0.68, 0.022, 8, 24)), materials.antiqueGold);
  trim2.rotation.x = Math.PI / 2;
  trim2.position.y = 0.345;
  group.add(trim2);

  const columnBody = new THREE.Mesh(track(new THREE.CylinderGeometry(0.42, 0.52, 0.94, 8)), materials.ivoryStone);
  columnBody.rotation.y = Math.PI / 8;
  columnBody.position.y = 0.81;
  columnBody.castShadow = true;
  columnBody.receiveShadow = true;
  columnBody.userData.exhibitId = exhibitId;
  group.add(columnBody);
  shadowCasters.push(columnBody);
  clickTargets.push(columnBody);

  // 柱身四条纤细竖金饰条
  const stripGeo = track(new THREE.BoxGeometry(0.04, 0.88, 0.04));
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const strip = new THREE.Mesh(stripGeo, materials.antiqueGold);
    strip.position.set(Math.cos(a) * 0.45, 0.81, Math.sin(a) * 0.45);
    group.add(strip);
  }

  // 外扩承台柱冠 + 鎏金托环
  const crown = new THREE.Mesh(track(new THREE.CylinderGeometry(0.62, 0.44, 0.2, 8)), materials.warmMarble);
  crown.rotation.y = Math.PI / 8;
  crown.position.y = 1.38;
  crown.castShadow = true;
  group.add(crown);

  const crownRim = new THREE.Mesh(track(new THREE.TorusGeometry(0.61, 0.036, 8, 24)), materials.gold);
  crownRim.rotation.x = Math.PI / 2;
  crownRim.position.y = 1.48;
  group.add(crownRim);

  // 4 根弧形纤细金爪，从神龛冠沿优雅上拱托举悬浮星晶
  const prongCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.52, 1.46, 0),
    new THREE.Vector3(0.64, 1.82, 0),
    new THREE.Vector3(0.46, 2.22, 0),
    new THREE.Vector3(0.54, 2.34, 0),
  ]);
  const prongGeo = track(new THREE.TubeGeometry(prongCurve, 14, 0.024, 6, false));
  const prongTipGeo = track(new THREE.OctahedronGeometry(0.045, 0));
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2 + Math.PI / 4;
    const prongHolder = new THREE.Group();
    prongHolder.rotation.y = angle;
    prongHolder.add(new THREE.Mesh(prongGeo, materials.gold));
    const tip = new THREE.Mesh(prongTipGeo, materials.gold);
    tip.position.set(0.54, 2.35, 0);
    prongHolder.add(tip);
    group.add(prongHolder);
  }

  // 水晶下方轻柔旋转的类别符文光环
  const runeRingMat = track(
    new THREE.MeshBasicMaterial({
      map: createArcaneRuneRingTexture(track, accentHex),
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const runeRing = new THREE.Mesh(track(new THREE.PlaneGeometry(1.18, 1.18)), runeRingMat);
  runeRing.rotation.x = -Math.PI / 2;
  runeRing.position.y = 1.62;
  group.add(runeRing);

  // 通透 FF 多棱共鸣水晶簇 + 极细金色微光环
  const crystalBaseY = 2.44;
  const crystalCluster = buildResonanceCrystalCluster(track, accentHex, 0.98, 3);
  crystalCluster.position.y = crystalBaseY;
  group.add(crystalCluster);

  const miniHalo = new THREE.Mesh(track(new THREE.TorusGeometry(0.64, 0.018, 8, 28)), materials.gold);
  miniHalo.rotation.x = Math.PI * 0.42;
  crystalCluster.add(miniHalo);

  // 宽松透明点击判定体，保证点击神龛水晶或基座任意处皆灵敏响应
  const hitBox = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.84, 0.84, 2.5, 10)),
    track(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })),
  );
  hitBox.position.y = 2.15;
  hitBox.userData.exhibitId = exhibitId;
  group.add(hitBox);
  clickTargets.push(hitBox);

  return {
    group,
    crystalCluster,
    runeRing,
    runeRingMat,
    clickTargets,
    shadowCasters,
    crystalBaseY,
  };
}

/**
 * 4. 西北技能秘阁地标：日光象牙鎏金拱形奥术书廊 + 悬浮展开黄金魔导书台（x = -11.4, z = -18.5）
 */
export function buildLibraryLandmark(
  track: TrackFn,
  materials: PalaceMaterialPalette,
): LibraryLandmarkRig {
  const group = new THREE.Group();
  const shadowCasters: THREE.Mesh[] = [];

  // 温润羊皮纸背板与古典书脊色板（克制典雅的 HD-2D 暖色调）
  const alcoveBackMat = track(
    new THREE.MeshStandardMaterial({
      color: '#ded3c0',
      roughness: 0.72,
      metalness: 0.04,
    }),
  );
  const shelfGlowMat = track(
    new THREE.MeshStandardMaterial({
      color: '#fff4d6',
      emissive: new THREE.Color('#ffd38a'),
      emissiveIntensity: 0.85,
      roughness: 0.35,
    }),
  );
  const bookPalette = ['#234578', '#7a3346', '#2e5d58', '#997540', '#483b6e', '#a89678'].map((hex) =>
    track(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.76, metalness: 0.08 })),
  );

  // 三联弧形排布的象牙鎏金拱门书柜（中主柜 + 左右微倾翼柜，收在 nw-bookshelf-wall 碰撞盒内）
  const baySpecs = [
    { x: 0, z: -0.25, rotY: 0, w: 2.3, h: 5.2 },
    { x: -2.05, z: 0.08, rotY: 0.16, w: 1.72, h: 4.55 },
    { x: 2.05, z: 0.08, rotY: -0.16, w: 1.72, h: 4.55 },
  ];

  let bookSeed = 1;
  const nextRand = (): number => {
    bookSeed = (bookSeed * 16807) % 2147483647;
    return (bookSeed - 1) / 2147483646;
  };

  for (const bay of baySpecs) {
    const bayGroup = new THREE.Group();
    bayGroup.position.set(bay.x, 0, bay.z);
    bayGroup.rotation.y = bay.rotY;
    group.add(bayGroup);

    const depth = 0.72;
    // 底座与背板
    const plinth = new THREE.Mesh(
      track(new THREE.BoxGeometry(bay.w + 0.16, 0.36, depth + 0.16)),
      materials.ivoryStone,
    );
    plinth.position.y = 0.18;
    plinth.receiveShadow = true;
    bayGroup.add(plinth);

    const backPanel = new THREE.Mesh(
      track(new THREE.BoxGeometry(bay.w - 0.16, bay.h - 0.9, 0.12)),
      alcoveBackMat,
    );
    backPanel.position.set(0, (bay.h - 0.9) / 2 + 0.36, -depth / 2 + 0.08);
    bayGroup.add(backPanel);

    // 左右象牙雕柱边框与金边
    for (const side of [-1, 1]) {
      const stile = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.22, bay.h - 0.7, depth)),
        materials.warmMarble,
      );
      stile.position.set(side * (bay.w / 2 - 0.11), (bay.h - 0.7) / 2 + 0.34, 0);
      stile.castShadow = true;
      bayGroup.add(stile);
      shadowCasters.push(stile);

      const goldLine = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.04, bay.h - 0.85, 0.04)),
        materials.gold,
      );
      goldLine.position.set(side * (bay.w / 2 - 0.11), (bay.h - 0.7) / 2 + 0.34, depth / 2 + 0.01);
      bayGroup.add(goldLine);
    }

    // 顶部古典半圆拱额与鎏金拱肋
    const archRadius = bay.w * 0.48;
    const archCenterY = bay.h - 0.72;
    const archRim = new THREE.Mesh(
      track(new THREE.TorusGeometry(archRadius, 0.075, 8, 22, Math.PI)),
      materials.gold,
    );
    archRim.position.set(0, archCenterY, depth / 2 - 0.04);
    bayGroup.add(archRim);

    const archShape = new THREE.Shape();
    archShape.absarc(0, 0, archRadius + 0.06, 0, Math.PI, false);
    archShape.closePath();
    const archCapGeo = track(
      new THREE.ExtrudeGeometry(archShape, {
        depth: depth - 0.06,
        bevelEnabled: false,
        curveSegments: 16,
      }),
    );
    archCapGeo.translate(0, 0, -(depth - 0.06) / 2);
    const archCap = new THREE.Mesh(archCapGeo, materials.ivoryStone);
    archCap.position.set(0, archCenterY, 0);
    archCap.castShadow = true;
    bayGroup.add(archCap);

    // 拱顶柔和暖光灯槽
    const topGlow = new THREE.Mesh(
      track(new THREE.BoxGeometry(bay.w - 0.56, 0.05, 0.12)),
      shelfGlowMat,
    );
    topGlow.position.set(0, archCenterY - 0.08, 0.08);
    bayGroup.add(topGlow);

    // 4 层大理石镶金书架与错落精装典籍
    const shelfCount = 4;
    const shelfSpacing = (archCenterY - 0.75) / shelfCount;
    const innerWidth = bay.w - 0.54;

    for (let s = 0; s < shelfCount; s++) {
      const sy = 0.52 + s * shelfSpacing;
      const shelf = new THREE.Mesh(
        track(new THREE.BoxGeometry(bay.w - 0.3, 0.07, depth - 0.12)),
        materials.ivoryStone,
      );
      shelf.position.set(0, sy, 0.02);
      bayGroup.add(shelf);

      const shelfGold = new THREE.Mesh(
        track(new THREE.BoxGeometry(bay.w - 0.28, 0.028, 0.04)),
        materials.antiqueGold,
      );
      shelfGold.position.set(0, sy + 0.02, depth / 2 - 0.04);
      bayGroup.add(shelfGold);

      // 沿书架排布错落精装古籍
      let cursorX = -innerWidth / 2 + 0.08;
      while (cursorX < innerWidth / 2 - 0.12) {
        const bw = 0.085 + nextRand() * 0.065;
        const bh = Math.min(shelfSpacing - 0.16, 0.34 + nextRand() * 0.22);
        const bd = 0.28 + nextRand() * 0.1;
        const matIdx = Math.floor(nextRand() * bookPalette.length);
        const bookMat = bookPalette[matIdx] ?? bookPalette[0];
        if (!bookMat) break;

        const book = new THREE.Mesh(track(new THREE.BoxGeometry(bw, bh, bd)), bookMat);
        const tilt = nextRand() > 0.84 ? (nextRand() - 0.5) * 0.22 : 0;
        book.position.set(cursorX + bw / 2, sy + 0.035 + bh / 2, 0.04);
        book.rotation.z = tilt;
        bayGroup.add(book);

        // 偶尔在书脊加一条金箔横纹
        if (nextRand() > 0.62) {
          const spineGold = new THREE.Mesh(
            track(new THREE.BoxGeometry(bw + 0.004, 0.022, 0.015)),
            materials.gold,
          );
          spineGold.position.set(cursorX + bw / 2, sy + 0.035 + bh * 0.72, 0.04 + bd / 2 + 0.004);
          bayGroup.add(spineGold);
        }

        cursorX += bw + 0.025 + (nextRand() > 0.88 ? 0.09 : 0);
      }
    }
  }

  // 前方优雅的黄金魔导书台 + 悬浮展开黄金法典（落在碰撞盒前沿内，朝南迎宾）
  const lecternZ = 0.72;
  const lecternFoot = new THREE.Mesh(track(new THREE.CylinderGeometry(0.42, 0.56, 0.18, 8)), materials.ivoryStone);
  lecternFoot.position.set(0, 0.09, lecternZ);
  group.add(lecternFoot);

  const lecternStem = new THREE.Mesh(track(new THREE.CylinderGeometry(0.11, 0.16, 1.05, 8)), materials.warmMarble);
  lecternStem.position.set(0, 0.68, lecternZ);
  lecternStem.castShadow = true;
  group.add(lecternStem);

  const lecternCollar = new THREE.Mesh(track(new THREE.TorusGeometry(0.18, 0.035, 8, 20)), materials.gold);
  lecternCollar.rotation.x = Math.PI / 2;
  lecternCollar.position.set(0, 1.22, lecternZ);
  group.add(lecternCollar);

  const grimoireGroup = new THREE.Group();
  grimoireGroup.position.set(0, 1.62, lecternZ);
  grimoireGroup.rotation.x = 0.34;
  group.add(grimoireGroup);

  const pageTex = createGrimoirePageTexture(track);
  const pageMat = track(
    new THREE.MeshStandardMaterial({
      map: pageTex,
      emissive: new THREE.Color('#ffe9b8'),
      emissiveIntensity: 0.45,
      roughness: 0.5,
    }),
  );

  // 左右微折展开的黄金封面与发光羊皮纸书页
  for (const side of [-1, 1]) {
    const cover = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 0.035, 0.76)), materials.gold);
    cover.position.set(side * 0.27, 0, 0);
    cover.rotation.z = side * 0.22;
    grimoireGroup.add(cover);

    const pages = new THREE.Mesh(track(new THREE.BoxGeometry(0.5, 0.045, 0.68)), pageMat);
    pages.position.set(side * 0.25, 0.045, 0);
    pages.rotation.z = side * 0.2;
    grimoireGroup.add(pages);
  }

  const spine = new THREE.Mesh(track(new THREE.CylinderGeometry(0.035, 0.035, 0.78, 8)), materials.antiqueGold);
  spine.rotation.x = Math.PI / 2;
  spine.position.y = -0.02;
  grimoireGroup.add(spine);

  const grimoireHalo = new THREE.Mesh(
    track(new THREE.PlaneGeometry(1.45, 1.45)),
    track(
      new THREE.MeshBasicMaterial({
        map: createArcaneRuneRingTexture(track, '#c498ff'),
        transparent: true,
        opacity: 0.58,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    ),
  );
  grimoireHalo.rotation.x = -Math.PI / 2;
  grimoireHalo.position.set(0, 1.38, lecternZ);
  group.add(grimoireHalo);

  // 叠加暖金柔光晕替代独立 PointLight，零着色器开销同时凸显黄金魔导书辉光
  const grimoireAuraMat = track(
    new THREE.MeshBasicMaterial({
      map: materials.glowSprite,
      color: '#ffe0a3',
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const grimoireAura = new THREE.Mesh(track(new THREE.PlaneGeometry(2.3, 2.3)), grimoireAuraMat);
  grimoireAura.position.set(0, 1.75, lecternZ - 0.06);
  group.add(grimoireAura);

  return { group, grimoireGroup, grimoireHalo, grimoireAuraMat, shadowCasters };
}

/**
 * 5. 东北联络星碑地标：双环鎏金天象罗盘方尖碑 + 天蓝星晶核心（x = 11.4, z = -18.5）
 */
export function buildWaystoneLandmark(
  track: TrackFn,
  materials: PalaceMaterialPalette,
): WaystoneLandmarkRig {
  const group = new THREE.Group();
  const shadowCasters: THREE.Mesh[] = [];

  // 八角天象罗盘石台 + 鎏金刻度盘面
  const baseOuter = new THREE.Mesh(track(new THREE.CylinderGeometry(2.15, 2.32, 0.22, 8)), materials.ivoryStone);
  baseOuter.rotation.y = Math.PI / 8;
  baseOuter.position.y = 0.11;
  baseOuter.receiveShadow = true;
  group.add(baseOuter);

  const baseRim = new THREE.Mesh(track(new THREE.TorusGeometry(2.15, 0.045, 8, 32)), materials.gold);
  baseRim.rotation.x = Math.PI / 2;
  baseRim.position.y = 0.23;
  group.add(baseRim);

  const dialMesh = new THREE.Mesh(
    track(new THREE.CircleGeometry(1.94, 32)),
    track(
      new THREE.MeshStandardMaterial({
        map: createCompassDialTexture(track),
        roughness: 0.42,
        metalness: 0.18,
      }),
    ),
  );
  dialMesh.rotation.x = -Math.PI / 2;
  dialMesh.position.y = 0.235;
  group.add(dialMesh);

  // 左右对称双翼白玉鎏金方尖碑拱架（烘托中央旋转星盘）
  for (const side of [-1, 1]) {
    const pylonCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 1.48, 0.22, 0),
      new THREE.Vector3(side * 1.72, 2.2, 0),
      new THREE.Vector3(side * 1.48, 4.1, 0),
      new THREE.Vector3(side * 0.45, 5.25, 0),
    ]);
    const pylon = new THREE.Mesh(
      track(new THREE.TubeGeometry(pylonCurve, 18, 0.19, 6, false)),
      materials.warmMarble,
    );
    pylon.castShadow = true;
    group.add(pylon);
    shadowCasters.push(pylon);

    const goldRib = new THREE.Mesh(
      track(new THREE.TubeGeometry(pylonCurve, 18, 0.045, 6, false)),
      materials.gold,
    );
    goldRib.position.z = 0.16;
    group.add(goldRib);

    // 底座小方尖石墩
    const foot = new THREE.Mesh(track(new THREE.BoxGeometry(0.62, 0.65, 0.62)), materials.ivoryStone);
    foot.position.set(side * 1.48, 0.52, 0);
    foot.castShadow = true;
    group.add(foot);
  }

  // 碑顶鎏金星冠尖顶
  const apexCrown = new THREE.Mesh(track(new THREE.ConeGeometry(0.32, 0.85, 4)), materials.gold);
  apexCrown.position.y = 5.65;
  group.add(apexCrown);

  // 中央低台基座
  const centerPed = new THREE.Mesh(track(new THREE.CylinderGeometry(0.46, 0.62, 0.95, 8)), materials.ivoryStone);
  centerPed.position.y = 0.68;
  centerPed.castShadow = true;
  group.add(centerPed);

  // 双重反向旋转鎏金天象罗盘环
  const ringCenterY = 3.15;
  const outerRing = new THREE.Mesh(track(new THREE.TorusGeometry(1.36, 0.052, 10, 44)), materials.gold);
  outerRing.position.y = ringCenterY;
  const pointerGeo = track(new THREE.ConeGeometry(0.085, 0.34, 4));
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const pointer = new THREE.Mesh(pointerGeo, materials.gold);
    pointer.position.set(Math.cos(a) * 1.54, Math.sin(a) * 1.54, 0);
    pointer.rotation.z = a - Math.PI / 2;
    outerRing.add(pointer);
  }
  group.add(outerRing);

  const innerRing = new THREE.Mesh(track(new THREE.TorusGeometry(1.02, 0.036, 8, 36)), materials.antiqueGold);
  innerRing.position.y = ringCenterY;
  group.add(innerRing);

  // 悬浮天蓝共鸣晶核 + 柔光叠加晕（替代独立 PointLight，零光源开销）
  const coreCrystal = buildResonanceCrystalCluster(track, '#4cd4ff', 1.28, 4);
  coreCrystal.position.y = ringCenterY;
  group.add(coreCrystal);

  const coreHaloMat = track(
    new THREE.MeshBasicMaterial({
      map: materials.glowSprite,
      color: '#7cd8ff',
      transparent: true,
      opacity: 0.56,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const coreHalo = new THREE.Mesh(track(new THREE.PlaneGeometry(2.8, 2.8)), coreHaloMat);
  coreHalo.position.set(0, ringCenterY, -0.04);
  group.add(coreHalo);

  return { group, outerRing, innerRing, coreCrystal, coreHaloMat, shadowCasters };
}

/**
 * 6. 北端王者圣座（双层阶梯玉台 + 哥特尖顶金丝雕花椅背 + 羽翼扶手 + 皇家蓝绒坐垫 + 悬浮星冠徽记）
 */
export function buildSanctuaryThrone(
  track: TrackFn,
  materials: PalaceMaterialPalette,
  exhibitId: string,
): SanctuaryThroneRig {
  const group = new THREE.Group();
  const clickTargets: THREE.Object3D[] = [];
  const shadowCasters: THREE.Mesh[] = [];

  // 双层阶梯玉石圣座台
  const step1 = new THREE.Mesh(track(new THREE.BoxGeometry(3.05, 0.16, 2.35)), materials.ivoryStone);
  step1.position.set(0, 0.08, -0.25);
  step1.receiveShadow = true;
  group.add(step1);

  const step1Trim = new THREE.Mesh(track(new THREE.BoxGeometry(3.11, 0.035, 2.41)), materials.gold);
  step1Trim.position.set(0, 0.17, -0.25);
  group.add(step1Trim);

  const step2 = new THREE.Mesh(track(new THREE.BoxGeometry(2.45, 0.16, 1.85)), materials.warmMarble);
  step2.position.set(0, 0.26, -0.32);
  step2.receiveShadow = true;
  group.add(step2);

  // 雕石宝座基箱
  const seatBox = new THREE.Mesh(track(new THREE.BoxGeometry(1.98, 0.72, 1.38)), materials.ivoryStone);
  seatBox.position.set(0, 0.68, -0.38);
  seatBox.castShadow = true;
  seatBox.receiveShadow = true;
  seatBox.userData.exhibitId = exhibitId;
  group.add(seatBox);
  shadowCasters.push(seatBox);
  clickTargets.push(seatBox);

  const seatGoldMold = new THREE.Mesh(track(new THREE.BoxGeometry(2.06, 0.06, 1.44)), materials.gold);
  seatGoldMold.position.set(0, 1.05, -0.38);
  group.add(seatGoldMold);

  // 皇家深蓝丝绒厚软坐垫与金边滚条
  const cushion = new THREE.Mesh(track(new THREE.BoxGeometry(1.74, 0.22, 1.18)), materials.sapphireVelvet);
  cushion.position.set(0, 1.16, -0.3);
  group.add(cushion);

  const cushionPiping = new THREE.Mesh(track(new THREE.BoxGeometry(1.78, 0.035, 1.22)), materials.gold);
  cushionPiping.position.set(0, 1.27, -0.3);
  group.add(cushionPiping);

  // 高耸哥特尖拱雕花椅背（ExtrudeGeometry 真实尖拱轮廓 + 蓝绒内嵌背垫 + 金丝尖拱边框）
  const createPointedArchShape = (halfW: number, straightH: number, apexH: number): THREE.Shape => {
    const s = new THREE.Shape();
    s.moveTo(-halfW, 0);
    s.lineTo(-halfW, straightH);
    s.quadraticCurveTo(-halfW, apexH * 0.9, 0, apexH);
    s.quadraticCurveTo(halfW, apexH * 0.9, halfW, straightH);
    s.lineTo(halfW, 0);
    s.closePath();
    return s;
  };

  const backMainGeo = track(
    new THREE.ExtrudeGeometry(createPointedArchShape(0.98, 2.35, 3.65), {
      depth: 0.28,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.04,
      bevelSegments: 2,
      curveSegments: 14,
    }),
  );
  backMainGeo.translate(0, 0, -0.14);
  const backMain = new THREE.Mesh(backMainGeo, materials.ivoryStone);
  backMain.position.set(0, 0.34, -0.96);
  backMain.castShadow = true;
  backMain.receiveShadow = true;
  backMain.userData.exhibitId = exhibitId;
  group.add(backMain);
  shadowCasters.push(backMain);
  clickTargets.push(backMain);

  // 椅背内嵌皇家蓝丝绒尖拱挂毯
  const backVelvetGeo = track(
    new THREE.ExtrudeGeometry(createPointedArchShape(0.72, 2.05, 3.12), {
      depth: 0.08,
      bevelEnabled: false,
      curveSegments: 12,
    }),
  );
  const backVelvet = new THREE.Mesh(backVelvetGeo, materials.sapphireVelvet);
  backVelvet.position.set(0, 0.56, -0.82);
  group.add(backVelvet);

  // 椅背鎏金尖拱花丝边线（两根优雅弯曲金肋交汇于尖顶）
  for (const side of [-1, 1]) {
    const filigreeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.84, 0.45, -0.78),
      new THREE.Vector3(side * 0.84, 2.55, -0.78),
      new THREE.Vector3(side * 0.52, 3.35, -0.78),
      new THREE.Vector3(0, 3.92, -0.78),
    ]);
    const rib = new THREE.Mesh(track(new THREE.TubeGeometry(filigreeCurve, 16, 0.042, 6, false)), materials.gold);
    group.add(rib);

    // 椅背两侧金顶小尖塔柱
    const finialShaft = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.08, 2.85, 8)), materials.warmMarble);
    finialShaft.position.set(side * 1.06, 1.78, -0.94);
    group.add(finialShaft);

    const finialTip = new THREE.Mesh(track(new THREE.ConeGeometry(0.11, 0.46, 6)), materials.gold);
    finialTip.position.set(side * 1.06, 3.42, -0.94);
    group.add(finialTip);
  }

  // 雕塑羽翼状左右扶手（流畅上扬曲臂 + 鎏金羽缘）
  for (const side of [-1, 1]) {
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.96, 1.65, -0.86),
      new THREE.Vector3(side * 1.06, 1.48, -0.28),
      new THREE.Vector3(side * 1.16, 1.56, 0.28),
      new THREE.Vector3(side * 1.24, 1.72, 0.44),
    ]);
    const arm = new THREE.Mesh(track(new THREE.TubeGeometry(armCurve, 14, 0.11, 8, false)), materials.ivoryStone);
    arm.castShadow = true;
    group.add(arm);

    const armGoldEdge = new THREE.Mesh(
      track(new THREE.TubeGeometry(armCurve, 14, 0.036, 6, false)),
      materials.gold,
    );
    armGoldEdge.position.set(side * 0.08, 0.08, 0);
    group.add(armGoldEdge);

    // 扶手前撑雕柱
    const armSupport = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.11, 0.62, 8)), materials.warmMarble);
    armSupport.position.set(side * 1.08, 1.18, 0.24);
    group.add(armSupport);
  }

  // 宝座上方悬浮鎏金八芒星冠徽记（Crest）
  const crestGroup = new THREE.Group();
  crestGroup.position.set(0, 4.48, -0.58);
  group.add(crestGroup);

  const crestOuterRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.56, 0.032, 8, 32)), materials.gold);
  crestGroup.add(crestOuterRing);

  const rayGeo = track(new THREE.ConeGeometry(0.085, 0.62, 4));
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const isMajor = i % 2 === 0;
    const ray = new THREE.Mesh(rayGeo, isMajor ? materials.gold : materials.antiqueGold);
    const scaleL = isMajor ? 1.0 : 0.68;
    ray.scale.set(scaleL, scaleL, scaleL);
    const dist = isMajor ? 0.42 : 0.32;
    ray.position.set(Math.cos(a) * dist, Math.sin(a) * dist, 0);
    ray.rotation.z = a - Math.PI / 2;
    crestGroup.add(ray);
  }

  const crestGem = new THREE.Mesh(
    createFacetedCrystalGeometry(track, 0.17, 0.44),
    track(
      new THREE.MeshStandardMaterial({
        color: '#ffe08a',
        emissive: new THREE.Color('#f5b942'),
        emissiveIntensity: 0.78,
        roughness: 0.1,
        metalness: 0.25,
        flatShading: true,
      }),
    ),
  );
  crestGroup.add(crestGem);

  // 透明点击判定体
  const hitBox = new THREE.Mesh(
    track(new THREE.BoxGeometry(2.6, 4.4, 2.0)),
    track(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })),
  );
  hitBox.position.set(0, 2.2, -0.45);
  hitBox.userData.exhibitId = exhibitId;
  group.add(hitBox);
  clickTargets.push(hitBox);

  return { group, crestGroup, clickTargets, shadowCasters };
}

/**
 * 7. 优雅青铜鎏金圣殿提灯火盆（雕花金丝灯笼罩 + 柔暖琥珀焰光 + 底部叠加暖光地晕，零 PointLight 开销）
 */
export function buildSanctuaryBrazier(
  track: TrackFn,
  materials: PalaceMaterialPalette,
  phase: number,
): SanctuaryBrazierRig {
  const group = new THREE.Group();
  const shadowCasters: THREE.Mesh[] = [];

  // 八角青铜阶座 + 金环
  const baseFoot = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.38, 0.22, 8)), materials.bronze);
  baseFoot.position.y = 0.11;
  baseFoot.receiveShadow = true;
  group.add(baseFoot);

  const baseRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.24, 0.028, 6, 16)), materials.gold);
  baseRing.rotation.x = Math.PI / 2;
  baseRing.position.y = 0.24;
  group.add(baseRing);

  // 纤细青铜立杆与双鎏金节结
  const stem = new THREE.Mesh(track(new THREE.CylinderGeometry(0.048, 0.078, 1.92, 8)), materials.bronze);
  stem.position.y = 1.18;
  group.add(stem);

  for (const ky of [0.88, 1.65]) {
    const knop = new THREE.Mesh(track(new THREE.SphereGeometry(0.09, 10, 8)), materials.antiqueGold);
    knop.scale.set(1, 0.65, 1);
    knop.position.y = ky;
    group.add(knop);
  }

  // 莲瓣承盘（LatheGeometry 柔和外扩灯碗）
  const bowlProfile = [
    new THREE.Vector2(0.06, 0),
    new THREE.Vector2(0.16, 0.08),
    new THREE.Vector2(0.26, 0.2),
    new THREE.Vector2(0.22, 0.24),
  ];
  const bowl = new THREE.Mesh(track(new THREE.LatheGeometry(bowlProfile, 12)), materials.gold);
  bowl.position.y = 2.08;
  group.add(bowl);

  // 四拱纤细金丝灯笼骨架 + 顶部尖塔小冠
  const cageCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.21, 2.3, 0),
    new THREE.Vector3(0.27, 2.6, 0),
    new THREE.Vector3(0.16, 2.86, 0),
    new THREE.Vector3(0.0, 2.98, 0),
  ]);
  const cageRibGeo = track(new THREE.TubeGeometry(cageCurve, 10, 0.016, 5, false));
  for (let i = 0; i < 4; i++) {
    const rib = new THREE.Mesh(cageRibGeo, materials.gold);
    rib.rotation.y = (i * Math.PI) / 2;
    group.add(rib);
  }

  const cageCrown = new THREE.Mesh(track(new THREE.ConeGeometry(0.11, 0.2, 6)), materials.gold);
  cageCrown.position.y = 3.04;
  group.add(cageCrown);

  // 温润磨砂暖玻璃内罩，柔化灯光边缘
  const glassSleeve = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.16, 0.14, 0.44, 10)),
    track(
      new THREE.MeshBasicMaterial({
        color: '#ffe4ad',
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      }),
    ),
  );
  glassSleeve.position.y = 2.58;
  group.add(glassSleeve);

  // 柔和暖琥珀泪滴焰芯 + 柔光晕精灵
  const flameMesh = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.095, 10, 8)),
    track(
      new THREE.MeshStandardMaterial({
        color: '#fff8e3',
        emissive: new THREE.Color('#ffbe5c'),
        emissiveIntensity: 2.25,
        roughness: 0.2,
      }),
    ),
  );
  flameMesh.scale.set(0.82, 1.42, 0.82);
  flameMesh.position.y = 2.54;
  group.add(flameMesh);

  const haloMesh = new THREE.Mesh(
    track(new THREE.PlaneGeometry(1.24, 1.24)),
    track(
      new THREE.MeshBasicMaterial({
        map: materials.glowSprite,
        color: '#ffd696',
        transparent: true,
        opacity: 0.56,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    ),
  );
  haloMesh.position.y = 2.58;
  group.add(haloMesh);

  // 底部柔和暖黄地面光斑贴图（替代实时 PointLight，零着色器开销且暖光氛围饱满）
  const groundGlowMat = track(
    new THREE.MeshBasicMaterial({
      map: materials.glowSprite,
      color: '#ffcf84',
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  const groundGlow = new THREE.Mesh(track(new THREE.PlaneGeometry(3.4, 3.4)), groundGlowMat);
  groundGlow.rotation.x = -Math.PI / 2;
  groundGlow.position.y = 0.025;
  group.add(groundGlow);

  return { group, flameMesh, haloMesh, groundGlowMat, phase, shadowCasters };
}

/**
 * 构建八角石砖铭文传送地徽纹理（用于符文星门底座镶嵌）
 */
function createWaygateTileEmblemTexture(track: TrackFn, accentHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 14, 128, 128, 126);
    grad.addColorStop(0.0, '#f3ece0');
    grad.addColorStop(0.55, '#e2d8c7');
    grad.addColorStop(1.0, '#c8bca7');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    // 放射石砖接缝
    ctx.strokeStyle = 'rgba(116, 102, 82, 0.42)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + Math.PI / 8;
      ctx.beginPath();
      ctx.moveTo(128 + Math.cos(a) * 36, 128 + Math.sin(a) * 36);
      ctx.lineTo(128 + Math.cos(a) * 124, 128 + Math.sin(a) * 124);
      ctx.stroke();
    }

    // 双重鎏金八角边线
    const drawOctagon = (radius: number, stroke: string, width: number): void => {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 + Math.PI / 8;
        const px = 128 + Math.cos(a) * radius;
        const py = 128 + Math.sin(a) * radius;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    };
    drawOctagon(114, '#cfa858', 4);
    drawOctagon(84, '#b8944a', 2);

    // 柔和主题色内嵌星印
    const softAccent = new THREE.Color('#d8f0ff').lerp(new THREE.Color(accentHex), 0.55);
    ctx.strokeStyle = `#${softAccent.getHexString()}`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(128, 128, 56, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = `#${softAccent.getHexString()}`;
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.arc(128, 128, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  const tex = track(new THREE.CanvasTexture(canvas));
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 构建符文星门旋转星纹法阵纹理（细金星芒 + 克制主题微光）
 */
function createWaygateStarSigilTexture(track: TrackFn, accentHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 256, 256);
    const tint = new THREE.Color('#e8f6ff').lerp(new THREE.Color(accentHex), 0.55);
    const accentCss = `#${tint.getHexString()}`;

    ctx.strokeStyle = accentCss;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(128, 128, 108, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 232, 178, 0.85)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(128, 128, 92, 0, Math.PI * 2);
    ctx.stroke();

    // 交错双菱形八芒星纹
    const drawStarSquare = (rot: number, r: number, color: string): void => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = rot + (i * Math.PI) / 2;
        const px = 128 + Math.cos(a) * r;
        const py = 128 + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    };
    drawStarSquare(0, 90, 'rgba(255, 234, 182, 0.82)');
    drawStarSquare(Math.PI / 4, 90, accentCss);

    // 16 道星刻符印
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8;
      ctx.strokeStyle = i % 2 === 0 ? '#ffe9b2' : accentCss;
      ctx.lineWidth = i % 2 === 0 ? 2.4 : 1.4;
      ctx.beginPath();
      ctx.moveTo(128 + Math.cos(a) * 94, 128 + Math.sin(a) * 94);
      ctx.lineTo(128 + Math.cos(a) * 108, 128 + Math.sin(a) * 108);
      ctx.stroke();
    }
  }
  const tex = track(new THREE.CanvasTexture(canvas));
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 构建上下完全羽化消失的上升光柱渐变贴图
 */
function createVerticalFadeVeilTexture(track: TrackFn, accentHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const tint = new THREE.Color('#c8ecff').lerp(new THREE.Color(accentHex), 0.5);
    const r = Math.round(tint.r * 255);
    const g = Math.round(tint.g * 255);
    const b = Math.round(tint.b * 255);
    const grad = ctx.createLinearGradient(0, 128, 0, 0);
    grad.addColorStop(0.0, `rgba(${r}, ${g}, ${b}, 0)`);
    grad.addColorStop(0.18, `rgba(${r}, ${g}, ${b}, 0.42)`);
    grad.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, 0.22)`);
    grad.addColorStop(1.0, `rgba(${r}, ${g}, ${b}, 0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 32, 128);
  }
  const tex = track(new THREE.CanvasTexture(canvas));
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 8. 雕花符文星门（Runic Waygate）：八角石砖地徽 + 双翼微弯鎏金青铜符文柱 + 旋转星纹法阵 + 导引晶石 + 上升光尘柱
 */
export function buildOrnatePortalWaygate(
  track: TrackFn,
  materials: PalaceMaterialPalette,
  accentHex: string,
  exhibitId: string,
): PortalWaygateRig {
  const group = new THREE.Group();
  const clickTargets: THREE.Object3D[] = [];
  const shadowCasters: THREE.Mesh[] = [];

  // 双层八角雕石台基 + 刻纹石砖地徽
  const baseLower = new THREE.Mesh(track(new THREE.CylinderGeometry(1.06, 1.14, 0.08, 8)), materials.ivoryStone);
  baseLower.rotation.y = Math.PI / 8;
  baseLower.position.y = 0.04;
  baseLower.receiveShadow = true;
  group.add(baseLower);

  const baseUpper = new THREE.Mesh(track(new THREE.CylinderGeometry(0.95, 1.0, 0.07, 8)), materials.warmMarble);
  baseUpper.rotation.y = Math.PI / 8;
  baseUpper.position.y = 0.115;
  baseUpper.receiveShadow = true;
  group.add(baseUpper);

  const outerBevel = new THREE.Mesh(track(new THREE.TorusGeometry(0.96, 0.028, 8, 28)), materials.gold);
  outerBevel.rotation.x = Math.PI / 2;
  outerBevel.position.y = 0.15;
  group.add(outerBevel);

  const tileEmblem = new THREE.Mesh(
    track(new THREE.CircleGeometry(0.91, 8)),
    track(
      new THREE.MeshStandardMaterial({
        map: createWaygateTileEmblemTexture(track, accentHex),
        roughness: 0.48,
        metalness: 0.12,
      }),
    ),
  );
  tileEmblem.rotation.x = -Math.PI / 2;
  tileEmblem.rotation.z = Math.PI / 8;
  tileEmblem.position.y = 0.154;
  tileEmblem.receiveShadow = true;
  group.add(tileEmblem);

  // 地面缓慢旋转的星纹法阵
  const sigilMat = track(
    new THREE.MeshBasicMaterial({
      map: createWaygateStarSigilTexture(track, accentHex),
      transparent: true,
      opacity: 0.56,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const sigilMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(1.88, 1.88)), sigilMat);
  sigilMesh.rotation.x = -Math.PI / 2;
  sigilMesh.position.y = 0.165;
  group.add(sigilMesh);

  // 对称双翼微弯鎏金青铜符文石柱（中空拱起，绝不遮挡后方神龛视线）
  const gemMat = track(
    new THREE.MeshStandardMaterial({
      color: '#f2fbff',
      emissive: new THREE.Color(accentHex),
      emissiveIntensity: 1.25,
      roughness: 0.16,
      metalness: 0.25,
      flatShading: true,
    }),
  );
  const collarGeo = track(new THREE.TorusGeometry(0.115, 0.024, 6, 16));
  const gemGeo = createFacetedCrystalGeometry(track, 0.085, 0.28);

  for (const side of [-1, 1]) {
    // 柱基石座
    const pBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.17, 0.22, 0.28, 8)), materials.bronze);
    pBase.position.set(side * 0.9, 0.28, 0);
    group.add(pBase);

    const pBaseGold = new THREE.Mesh(track(new THREE.TorusGeometry(0.18, 0.026, 6, 16)), materials.gold);
    pBaseGold.rotation.x = Math.PI / 2;
    pBaseGold.position.set(side * 0.9, 0.42, 0);
    group.add(pBaseGold);

    // 微弯青铜雕纹主柱 + 内侧鎏金弧肋
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.9, 0.4, 0),
      new THREE.Vector3(side * 1.0, 1.15, 0),
      new THREE.Vector3(side * 0.9, 1.88, 0),
      new THREE.Vector3(side * 0.66, 2.32, 0),
    ]);
    const shaft = new THREE.Mesh(track(new THREE.TubeGeometry(curve, 16, 0.088, 6, false)), materials.bronze);
    shaft.castShadow = true;
    shaft.userData.exhibitId = exhibitId;
    group.add(shaft);
    shadowCasters.push(shaft);
    clickTargets.push(shaft);

    const innerRibCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.82, 0.46, 0),
      new THREE.Vector3(side * 0.9, 1.15, 0),
      new THREE.Vector3(side * 0.81, 1.84, 0),
      new THREE.Vector3(side * 0.6, 2.26, 0),
    ]);
    const innerRib = new THREE.Mesh(
      track(new THREE.TubeGeometry(innerRibCurve, 14, 0.024, 6, false)),
      materials.gold,
    );
    group.add(innerRib);

    // 柱身三道鎏金符文环
    for (const t of [0.25, 0.56, 0.84]) {
      const pt = curve.getPoint(t);
      const collar = new THREE.Mesh(collarGeo, materials.gold);
      collar.rotation.x = Math.PI / 2;
      collar.rotation.y = side * (t - 0.35) * 0.45;
      collar.position.copy(pt);
      group.add(collar);
    }

    // 柱顶符文灯托与主题导引晶石尖
    const tipPt = curve.getPoint(1);
    const tipCup = new THREE.Mesh(track(new THREE.CylinderGeometry(0.11, 0.06, 0.1, 6)), materials.gold);
    tipCup.position.set(tipPt.x, tipPt.y + 0.04, 0);
    group.add(tipCup);

    const tipGem = new THREE.Mesh(gemGeo, gemMat);
    tipGem.position.set(tipPt.x, tipPt.y + 0.2, 0);
    group.add(tipGem);
  }

  // 柔和上升以太光帷柱（上下完全透明羽化）
  const veilMat = track(
    new THREE.MeshBasicMaterial({
      map: createVerticalFadeVeilTexture(track, accentHex),
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const veilMesh = new THREE.Mesh(track(new THREE.CylinderGeometry(0.48, 0.64, 2.25, 20, 1, true)), veilMat);
  veilMesh.position.y = 1.28;
  group.add(veilMesh);

  // 悬浮多棱导引晶石 + 细金星轨环
  const crystalBaseY = 1.48;
  const crystalCluster = buildResonanceCrystalCluster(track, accentHex, 0.72, 3);
  crystalCluster.position.y = crystalBaseY;
  group.add(crystalCluster);

  const gimbalRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.56, 0.02, 8, 32)), materials.gold);
  gimbalRing.position.y = crystalBaseY;
  gimbalRing.rotation.x = Math.PI * 0.36;
  group.add(gimbalRing);

  // 门内缓慢升腾的光尘柱微粒
  const moteCount = 18;
  const motePos = new Float32Array(moteCount * 3);
  const motePhases = new Float32Array(moteCount);
  for (let i = 0; i < moteCount; i++) {
    const angle = (i / moteCount) * Math.PI * 2 + i * 0.7;
    const rad = 0.18 + ((i * 37) % 100) / 100 * 0.42;
    motePos[i * 3] = Math.cos(angle) * rad;
    motePos[i * 3 + 1] = 0.25 + (i / moteCount) * 2.15;
    motePos[i * 3 + 2] = Math.sin(angle) * rad;
    motePhases[i] = angle;
  }
  const motesGeo = track(new THREE.BufferGeometry());
  motesGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteTint = new THREE.Color('#eef9ff').lerp(new THREE.Color(accentHex), 0.45);
  group.add(
    new THREE.Points(
      motesGeo,
      track(
        new THREE.PointsMaterial({
          map: materials.glowSprite,
          color: moteTint,
          size: 0.17,
          transparent: true,
          opacity: 0.82,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      ),
    ),
  );

  // 宽松透明点击判定体
  const hitCyl = new THREE.Mesh(
    track(new THREE.CylinderGeometry(1.02, 1.02, 2.45, 10)),
    track(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })),
  );
  hitCyl.position.y = 1.22;
  hitCyl.userData.exhibitId = exhibitId;
  group.add(hitCyl);
  clickTargets.push(hitCyl);

  return {
    group,
    crystalCluster,
    gimbalRing,
    sigilMesh,
    sigilMat,
    veilMat,
    motesGeo,
    motePhases,
    moteCount,
    clickTargets,
    shadowCasters,
    crystalBaseY,
  };
}

/**
 * 9. 中殿高空鎏金星辉水晶吊灯（纯自发光与叠加柔光晕，不增额外动态光源，稳保 60fps）
 */
export function buildSanctuaryChandelier(
  track: TrackFn,
  materials: PalaceMaterialPalette,
  phase: number,
): SanctuaryChandelierRig {
  const group = new THREE.Group();
  const haloMeshes: THREE.Mesh[] = [];

  // 向上延伸的纤细鎏金悬吊杆与节结
  const rod = new THREE.Mesh(track(new THREE.CylinderGeometry(0.032, 0.032, 3.6, 8)), materials.gold);
  rod.position.y = 2.05;
  group.add(rod);

  const ceilingRose = new THREE.Mesh(track(new THREE.CylinderGeometry(0.28, 0.16, 0.18, 12)), materials.antiqueGold);
  ceilingRose.position.y = 3.75;
  group.add(ceilingRose);

  for (const ky of [0.68, 1.85]) {
    const knop = new THREE.Mesh(track(new THREE.SphereGeometry(0.11, 10, 8)), materials.gold);
    knop.scale.set(1, 0.72, 1);
    knop.position.y = ky;
    group.add(knop);
  }

  // 上下双层鎏金星辉灯环
  const mainRadius = 1.26;
  const upperRadius = 0.66;
  const mainHoop = new THREE.Mesh(track(new THREE.TorusGeometry(mainRadius, 0.044, 8, 36)), materials.gold);
  mainHoop.rotation.x = Math.PI / 2;
  group.add(mainHoop);

  const upperHoop = new THREE.Mesh(track(new THREE.TorusGeometry(upperRadius, 0.03, 8, 28)), materials.antiqueGold);
  upperHoop.rotation.x = Math.PI / 2;
  upperHoop.position.y = 0.56;
  group.add(upperHoop);

  // 4 根优雅巴洛克卷曲金臂连接中枢与灯环
  const armCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.1, 0.62, 0),
    new THREE.Vector3(0.54, 0.58, 0),
    new THREE.Vector3(0.95, 0.24, 0),
    new THREE.Vector3(mainRadius, 0, 0),
  ]);
  const armGeo = track(new THREE.TubeGeometry(armCurve, 12, 0.024, 6, false));
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Mesh(armGeo, materials.gold);
    arm.rotation.y = (i * Math.PI) / 2;
    group.add(arm);
  }

  // 中心悬垂星晶吊坠
  const dropCrystalMat = track(
    new THREE.MeshStandardMaterial({
      color: '#bfeaff',
      emissive: new THREE.Color('#7ed6ff'),
      emissiveIntensity: 0.65,
      roughness: 0.08,
      metalness: 0.35,
      transparent: true,
      opacity: 0.86,
      flatShading: true,
    }),
  );
  const centerHub = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.2, 0.26, 8)), materials.gold);
  centerHub.position.y = -0.18;
  group.add(centerHub);

  const centerPendant = new THREE.Mesh(createFacetedCrystalGeometry(track, 0.16, 0.68), dropCrystalMat);
  centerPendant.position.y = -0.66;
  group.add(centerPendant);

  // 主灯环 8 盏暖金星烛 + 8 枚下垂星晶泪滴
  const saucerGeo = track(new THREE.CylinderGeometry(0.11, 0.06, 0.06, 8));
  const candleGeo = track(new THREE.CylinderGeometry(0.032, 0.036, 0.22, 6));
  const flameGeo = track(new THREE.SphereGeometry(0.055, 8, 6));
  const smallDropGeo = createFacetedCrystalGeometry(track, 0.055, 0.26);
  const haloGeo = track(new THREE.PlaneGeometry(0.68, 0.68));

  const candleMat = track(new THREE.MeshStandardMaterial({ color: '#fdf5e4', roughness: 0.65 }));
  const flameMat = track(
    new THREE.MeshBasicMaterial({
      color: '#fff4cf',
    }),
  );
  const haloMat = track(
    new THREE.MeshBasicMaterial({
      map: materials.glowSprite,
      color: '#ffd690',
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );

  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const cx = Math.cos(a) * mainRadius;
    const cz = Math.sin(a) * mainRadius;

    const saucer = new THREE.Mesh(saucerGeo, materials.gold);
    saucer.position.set(cx, 0.06, cz);
    group.add(saucer);

    const candle = new THREE.Mesh(candleGeo, candleMat);
    candle.position.set(cx, 0.19, cz);
    group.add(candle);

    const flame = new THREE.Mesh(flameGeo, flameMat);
    flame.scale.set(0.8, 1.35, 0.8);
    flame.position.set(cx, 0.34, cz);
    group.add(flame);

    const halo = new THREE.Mesh(haloGeo, haloMat);
    halo.position.set(cx, 0.34, cz);
    group.add(halo);
    haloMeshes.push(halo);

    const drop = new THREE.Mesh(smallDropGeo, dropCrystalMat);
    drop.position.set(cx, -0.2, cz);
    group.add(drop);
  }

  return { group, haloMeshes, phase };
}

/**
 * 构建层叠发光云海手绘贴图（柔暖金白受光云顶 + 淡青紫背光云腹 + 四周 100% 透明羽化）
 */
function createCloudBankTexture(track: TrackFn): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 512, 256);

    // 底层宽阔柔紫蓝云腹
    const basePuffs = [
      { x: 110, y: 172, rx: 102, ry: 54 },
      { x: 215, y: 162, rx: 118, ry: 64 },
      { x: 325, y: 168, rx: 114, ry: 58 },
      { x: 416, y: 178, rx: 86, ry: 48 },
    ];
    for (const p of basePuffs) {
      const grad = ctx.createRadialGradient(p.x, p.y - p.ry * 0.25, p.rx * 0.1, p.x, p.y, p.rx);
      grad.addColorStop(0.0, 'rgba(182, 210, 240, 0.72)');
      grad.addColorStop(0.55, 'rgba(148, 184, 224, 0.44)');
      grad.addColorStop(1.0, 'rgba(130, 170, 216, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 中上层日光暖金白蓬松云团
    const sunlitPuffs = [
      { x: 128, y: 138, rx: 78, ry: 52 },
      { x: 205, y: 114, rx: 94, ry: 66 },
      { x: 288, y: 118, rx: 92, ry: 64 },
      { x: 368, y: 136, rx: 80, ry: 52 },
      { x: 248, y: 92, rx: 72, ry: 48 },
    ];
    for (const p of sunlitPuffs) {
      const grad = ctx.createRadialGradient(p.x, p.y - p.ry * 0.35, 8, p.x, p.y, p.rx);
      grad.addColorStop(0.0, 'rgba(255, 250, 238, 0.94)');
      grad.addColorStop(0.45, 'rgba(252, 234, 206, 0.68)');
      grad.addColorStop(0.82, 'rgba(205, 224, 246, 0.24)');
      grad.addColorStop(1.0, 'rgba(180, 210, 240, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = track(new THREE.CanvasTexture(canvas));
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 构建天际暖金霞雾渐变带（彻底消融天空球与远海的硬水平分界）
 */
function createHorizonMistBandTexture(track: TrackFn): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, 'rgba(182, 214, 244, 0)');
    grad.addColorStop(0.28, 'rgba(218, 234, 248, 0.34)');
    grad.addColorStop(0.52, 'rgba(255, 234, 198, 0.72)');
    grad.addColorStop(0.74, 'rgba(246, 224, 196, 0.66)');
    grad.addColorStop(0.92, 'rgba(176, 206, 238, 0.35)');
    grad.addColorStop(1.0, 'rgba(150, 186, 226, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 256);
  }
  const tex = track(new THREE.CanvasTexture(canvas));
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 构建单座云端浮空圣城岛屿剪影（倒锥悬崖基岩 + 底悬蓝晶 + 哥特尖塔群 + 金色天环）
 */
function buildFloatingSkyIsland(
  track: TrackFn,
  stoneMat: THREE.Material,
  spireMat: THREE.Material,
  goldMat: THREE.Material,
  cloudMat: THREE.Material,
  scale: number,
  spireCount: number,
): THREE.Group {
  const island = new THREE.Group();

  // 倒锥浮岛基岩与侧棱岩簇
  const rockCore = new THREE.Mesh(
    track(new THREE.ConeGeometry(4.4 * scale, 7.2 * scale, 7)),
    stoneMat,
  );
  rockCore.rotation.x = Math.PI;
  rockCore.position.y = -3.6 * scale;
  island.add(rockCore);

  for (const offset of [
    { x: -2.2, z: 0.8, r: 2.1, h: 4.4 },
    { x: 2.3, z: -0.6, r: 1.9, h: 4.0 },
  ]) {
    const crag = new THREE.Mesh(
      track(new THREE.ConeGeometry(offset.r * scale, offset.h * scale, 6)),
      stoneMat,
    );
    crag.rotation.x = Math.PI;
    crag.position.set(offset.x * scale, -2.5 * scale, offset.z * scale);
    island.add(crag);
  }

  // 岛顶白玉城台基盘
  const plateau = new THREE.Mesh(
    track(new THREE.CylinderGeometry(4.6 * scale, 4.2 * scale, 0.7 * scale, 8)),
    spireMat,
  );
  plateau.position.y = 0.25 * scale;
  island.add(plateau);

  // 主尖塔与环绕护塔剪影
  const mainH = 12.5 * scale;
  const mainTower = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.9 * scale, 1.35 * scale, mainH, 8)),
    spireMat,
  );
  mainTower.position.y = mainH / 2 + 0.4 * scale;
  island.add(mainTower);

  const mainSpire = new THREE.Mesh(
    track(new THREE.ConeGeometry(1.15 * scale, 6.2 * scale, 8)),
    spireMat,
  );
  mainSpire.position.y = mainH + 3.4 * scale;
  island.add(mainSpire);

  for (let i = 0; i < spireCount; i++) {
    const a = (i / spireCount) * Math.PI * 2 + 0.5;
    const dist = 2.6 * scale;
    const th = (6.4 + (i % 2) * 2.4) * scale;
    const turret = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.45 * scale, 0.68 * scale, th, 6)),
      spireMat,
    );
    turret.position.set(Math.cos(a) * dist, th / 2 + 0.3 * scale, Math.sin(a) * dist);
    island.add(turret);

    const tip = new THREE.Mesh(
      track(new THREE.ConeGeometry(0.58 * scale, 3.2 * scale, 6)),
      spireMat,
    );
    tip.position.set(Math.cos(a) * dist, th + 1.85 * scale, Math.sin(a) * dist);
    island.add(tip);
  }

  // 环绕主尖塔的纤细鎏金天穹圣环
  const skyRing = new THREE.Mesh(track(new THREE.TorusGeometry(3.2 * scale, 0.08 * scale, 6, 32)), goldMat);
  skyRing.position.y = mainH * 0.72;
  skyRing.rotation.x = Math.PI * 0.44;
  skyRing.rotation.y = 0.25;
  island.add(skyRing);

  // 缠绕浮岛下缘的柔光薄云团
  const skirtCloud = new THREE.Mesh(track(new THREE.PlaneGeometry(14.5 * scale, 5.2 * scale)), cloudMat);
  skirtCloud.position.set(0, -1.6 * scale, 2.2 * scale);
  island.add(skirtCloud);

  return island;
}

/**
 * 10. 圣殿外部云端天城远景（北侧与东西侧白玉鎏金悬空天台栏杆 + 多层发光云海 + 暖金天际薄雾带 + 浮空尖塔岛群）
 */
export function buildCelestialSanctuaryVista(
  track: TrackFn,
  materials: PalaceMaterialPalette,
): CelestialVistaRig {
  const group = new THREE.Group();
  const shadowCasters: THREE.Mesh[] = [];
  const cloudDrifters: Array<{ mesh: THREE.Mesh; baseX: number; speed: number; amp: number; phase: number }> = [];
  const floatingIslands: Array<{ group: THREE.Group; baseY: number; phase: number }> = [];

  // --- A. 殿外悬空白玉露台延展与古典鎏金栏杆（北端与东西拱门外侧） ---
  const northTerrace = new THREE.Mesh(track(new THREE.BoxGeometry(35.6, 1.35, 3.4)), materials.ivoryStone);
  northTerrace.position.set(0, -0.68, -25.1);
  northTerrace.receiveShadow = true;
  group.add(northTerrace);

  // 共用栏杆子部件几何体，兼顾精致与低开销
  const balusterGeo = track(new THREE.CylinderGeometry(0.065, 0.085, 0.78, 8));
  const pierGeo = track(new THREE.BoxGeometry(0.56, 1.24, 0.56));
  const pierCapGeo = track(new THREE.BoxGeometry(0.64, 0.07, 0.64));
  const finialOrbGeo = track(new THREE.SphereGeometry(0.15, 10, 8));

  const addBalustradeRun = (
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    pierStep: number,
  ): void => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);
    const runGroup = new THREE.Group();
    runGroup.position.set((x1 + x2) / 2, 0, (z1 + z2) / 2);
    runGroup.rotation.y = angle;
    group.add(runGroup);

    // 底部踢脚石与顶部大理石扶手 + 鎏金压顶条
    const curb = new THREE.Mesh(track(new THREE.BoxGeometry(0.38, 0.22, len)), materials.ivoryStone);
    curb.position.y = 0.11;
    curb.receiveShadow = true;
    runGroup.add(curb);

    const topRail = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 0.14, len)), materials.warmMarble);
    topRail.position.y = 1.04;
    runGroup.add(topRail);

    const goldTop = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.045, len + 0.06)), materials.gold);
    goldTop.position.y = 1.13;
    runGroup.add(goldTop);

    // 韵律白玉栏柱（兼顾视觉与 draw call）
    const count = Math.max(2, Math.floor(len / 2.2));
    for (let i = 1; i < count; i++) {
      const zLocal = -len / 2 + (len * i) / count;
      const b = new THREE.Mesh(balusterGeo, materials.ivoryStone);
      b.position.set(0, 0.59, zLocal);
      runGroup.add(b);
    }

    // 节点雕石方墩 + 鎏金圆球顶饰
    const pierCount = Math.max(1, Math.round(len / pierStep));
    for (let i = 0; i <= pierCount; i++) {
      const zLocal = -len / 2 + (len * i) / pierCount;
      const pier = new THREE.Mesh(pierGeo, materials.warmMarble);
      pier.position.set(0, 0.62, zLocal);
      runGroup.add(pier);

      const cap = new THREE.Mesh(pierCapGeo, materials.gold);
      cap.position.set(0, 1.26, zLocal);
      runGroup.add(cap);

      const orb = new THREE.Mesh(finialOrbGeo, materials.gold);
      orb.position.set(0, 1.44, zLocal);
      runGroup.add(orb);
    }
  };

  // 北端全景悬空露台栏杆（透过玫瑰窗下及左右翼拱尽收眼底）
  addBalustradeRun(-17.2, -26.4, 17.2, -26.4, 5.7);

  // 东西外侧露台板与雕花栏杆（透过侧廊哥特拱门不再看到空洞边缘）
  for (const side of [-1, 1]) {
    const sideDeck = new THREE.Mesh(track(new THREE.BoxGeometry(2.4, 1.35, 42.0)), materials.ivoryStone);
    sideDeck.position.set(side * 17.4, -0.68, -5.4);
    sideDeck.receiveShadow = true;
    group.add(sideDeck);

    addBalustradeRun(side * 18.2, -26.4, side * 18.2, 14.5, 6.8);
  }

  // --- B. 层叠发光云海（克制轻冷白 + 暖香槟色阶，消除北拱外过曝发白） ---
  const cloudTex = createCloudBankTexture(track);
  const nearCloudMat = track(
    new THREE.MeshBasicMaterial({
      map: cloudTex,
      color: '#dceaf8',
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      fog: false,
    }),
  );
  const farCloudMat = track(
    new THREE.MeshBasicMaterial({
      map: cloudTex,
      color: '#eed8be',
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      fog: false,
    }),
  );

  const northCloudSpecs = [
    { x: -16, y: -1.4, z: -28.0, w: 32, h: 9.8, far: false, speed: 0.14, amp: 1.6 },
    { x: 15, y: -1.2, z: -28.6, w: 34, h: 10.2, far: false, speed: 0.12, amp: 1.8 },
    { x: 0, y: -0.4, z: -33.2, w: 48, h: 13.0, far: false, speed: 0.1, amp: 2.2 },
    { x: 0, y: 1.2, z: -43.5, w: 62, h: 15.5, far: true, speed: 0.07, amp: 2.6 },
  ];

  northCloudSpecs.forEach((c, idx) => {
    const mesh = new THREE.Mesh(
      track(new THREE.PlaneGeometry(c.w, c.h)),
      c.far ? farCloudMat : nearCloudMat,
    );
    mesh.position.set(c.x, c.y, c.z);
    group.add(mesh);
    cloudDrifters.push({
      mesh,
      baseX: c.x,
      speed: c.speed,
      amp: c.amp,
      phase: idx * 1.15,
    });
  });

  // 东西侧拱门外云海层
  for (const side of [-1, 1]) {
    const sideCloud = new THREE.Mesh(track(new THREE.PlaneGeometry(46, 12.5)), nearCloudMat);
    sideCloud.position.set(side * 25.5, -0.3, -4);
    sideCloud.rotation.y = (-side * Math.PI) / 2;
    group.add(sideCloud);
  }

  // --- C. 暖金天际薄雾曲面带（opacity 降至 0.36，透出清晰的栏杆、云海与浮空尖塔层次） ---
  const mistMat = track(
    new THREE.MeshBasicMaterial({
      map: createHorizonMistBandTexture(track),
      transparent: true,
      opacity: 0.36,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    }),
  );
  const horizonMistCylinder = new THREE.Mesh(
    track(new THREE.CylinderGeometry(72, 72, 26, 40, 1, true)),
    mistMat,
  );
  horizonMistCylinder.position.set(0, 3.2, -10);
  group.add(horizonMistCylinder);

  // --- D. 远方剪影浮空岛与圣城尖塔群（略微压实剪影对比，令轮廓穿透薄雾清晰分明） ---
  const islandRockMat = track(
    new THREE.MeshStandardMaterial({
      color: '#7692bd',
      emissive: new THREE.Color('#3b5b8c'),
      emissiveIntensity: 0.34,
      roughness: 0.78,
      flatShading: true,
      fog: false,
    }),
  );
  const islandSpireMat = track(
    new THREE.MeshStandardMaterial({
      color: '#a8c2df',
      emissive: new THREE.Color('#5a7fb0'),
      emissiveIntensity: 0.36,
      roughness: 0.55,
      fog: false,
    }),
  );
  const islandGoldMat = track(
    new THREE.MeshBasicMaterial({
      color: '#ffe0a3',
      fog: false,
    }),
  );

  const islandSpecs = [
    { x: -24, y: 4.2, z: -46, scale: 1.05, spires: 4 },
    { x: -12, y: 7.4, z: -56, scale: 1.25, spires: 5 },
    { x: 13, y: 6.8, z: -54, scale: 1.2, spires: 5 },
    { x: 26, y: 3.6, z: -44, scale: 0.98, spires: 4 },
    { x: -34, y: 5.5, z: -36, scale: 0.82, spires: 3 },
    { x: 35, y: 5.0, z: -35, scale: 0.85, spires: 3 },
  ];

  islandSpecs.forEach((sp, idx) => {
    const island = buildFloatingSkyIsland(
      track,
      islandRockMat,
      islandSpireMat,
      islandGoldMat,
      farCloudMat,
      sp.scale,
      sp.spires,
    );
    island.position.set(sp.x, sp.y, sp.z);
    group.add(island);
    floatingIslands.push({ group: island, baseY: sp.y, phase: idx * 1.1 });
  });

  return { group, cloudDrifters, floatingIslands, shadowCasters };
}

/**
 * 11. 玫瑰彩窗地面透射彩光贴图（暖金 + 皇家蓝宝 + 柔和玫红，外缘羽化，AdditiveBlending 零 Z-fighting）
 */
export function createStainedGlassCausticMaterial(
  track: TrackFn,
  baseOpacity = 0.22,
): THREE.MeshBasicMaterial {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 512, 512);

    // 底层暖金圣光晕
    const coreGrad = ctx.createRadialGradient(256, 256, 18, 256, 256, 240);
    coreGrad.addColorStop(0.0, 'rgba(255, 232, 168, 0.72)');
    coreGrad.addColorStop(0.45, 'rgba(255, 208, 134, 0.34)');
    coreGrad.addColorStop(0.78, 'rgba(130, 190, 255, 0.14)');
    coreGrad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = coreGrad;
    ctx.fillRect(0, 0, 512, 512);

    // 12 片彩窗花瓣透射光斑（金、蓝宝、玫红交替）
    const petalColors = [
      'rgba(255, 222, 136, 0.62)',
      'rgba(96, 186, 255, 0.56)',
      'rgba(255, 132, 188, 0.48)',
    ];
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      const px = 256 + Math.cos(a) * 124;
      const py = 256 + Math.sin(a) * 124;
      const color = petalColors[i % petalColors.length] ?? petalColors[0];
      if (!color) continue;

      const pg = ctx.createRadialGradient(px, py, 6, px, py, 68);
      pg.addColorStop(0.0, color);
      pg.addColorStop(0.6, color.replace(/0\.\d+\)$/, '0.18)'));
      pg.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.ellipse(px, py, 74, 42, a, 0, Math.PI * 2);
      ctx.fill();
    }

    // 中心柔光玫瑰花蕊环
    ctx.strokeStyle = 'rgba(255, 238, 190, 0.42)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(256, 256, 76, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(146, 208, 255, 0.32)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(256, 256, 168, 0, Math.PI * 2);
    ctx.stroke();
  }

  const tex = track(new THREE.CanvasTexture(canvas));
  tex.colorSpace = THREE.SRGBColorSpace;
  return track(
    new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: baseOpacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
}
