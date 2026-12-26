import * as THREE from 'three';
import {
  createNpcEmoteBubbleTexture,
  createUnifiedWorldTagTexture,
  loadAnimeNpcTexture,
  loadEnvTexture,
} from '../art/npcBubble';
import { createShadowBlobTexture } from '../art/pixelTextures';
import {
  DAIS_SPEC,
  FOUNTAIN_SPEC,
  PALACE_EXHIBITS,
  PILLARS,
  getFloorHeightAt,
  type PalaceExhibit,
} from './palaceLayout';
import {
  buildCelestialSanctuaryVista,
  buildLibraryLandmark,
  buildOctagonalFountain,
  buildOrnateColumn,
  buildOrnatePortalWaygate,
  buildOrnateShrinePedestal,
  buildSanctuaryBrazier,
  buildSanctuaryChandelier,
  buildSanctuaryThrone,
  buildWaystoneLandmark,
  createStainedGlassCausticMaterial,
  type PalaceMaterialPalette,
  type PortalWaygateRig,
  type SanctuaryBrazierRig,
  type SanctuaryChandelierRig,
} from './palaceProps';

interface AnimatedExhibitVisual {
  exhibit: PalaceExhibit;
  relicMesh: THREE.Object3D;
  ringMesh: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  glowPoolMat?: THREE.MeshBasicMaterial;
  baseY: number;
  labelMesh?: THREE.Mesh;
  labelMat?: THREE.MeshBasicMaterial;
  labelFarOpacity?: number;
  labelNearOpacity?: number;
  runeRing?: THREE.Mesh;
  runeRingMat?: THREE.MeshBasicMaterial;
  waygate?: PortalWaygateRig;
  bubbleMesh?: THREE.Mesh;
  bubbleMat?: THREE.MeshBasicMaterial;
  facingSign?: number;
  visualFacing?: number;
}

export interface PalaceWorld {
  root: THREE.Group;
  floorMeshes: THREE.Object3D[];
  clickableExhibits: THREE.Object3D[];
  update: (
    dt: number,
    elapsed: number,
    nearestExhibitId: string | null,
    discoveredIds: ReadonlySet<string>,
    playerPos?: THREE.Vector3,
    hoveredExhibitId?: string | null,
  ) => void;
  setShadowsEnabled: (enabled: boolean) => void;
  dispose: () => void;
}

/**
 * 构建真实 3D 哥特尖拱门廊（直接绘制倒 U 单轮廓，避免底部与 y=0 共面产生 Z-fighting）
 */
function createGothicArchGeometry(
  width: number,
  height: number,
  depth: number,
  openingWidth: number,
  openingHeight: number,
): THREE.ExtrudeGeometry {
  const hw = width / 2;
  const ohw = openingWidth / 2;
  const springY = openingHeight * 0.62;
  const shape = new THREE.Shape();

  shape.moveTo(-hw, 0);
  shape.lineTo(-hw, height);
  shape.lineTo(hw, height);
  shape.lineTo(hw, 0);
  shape.lineTo(ohw, 0);
  shape.lineTo(ohw, springY);
  shape.quadraticCurveTo(ohw, openingHeight * 0.94, 0, openingHeight);
  shape.quadraticCurveTo(-ohw, openingHeight * 0.94, -ohw, springY);
  shape.lineTo(-ohw, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 2,
    curveSegments: 14,
  });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

/**
 * FF Resonance HD-2D 圣殿天穹渐变（高远天青苍穹 -> 柔美晨昏薄雾 -> 暖金霞光地平线）
 */
function createResonanceSkyTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, '#1e3e72');
    grad.addColorStop(0.24, '#3a6cae');
    grad.addColorStop(0.46, '#6ea4d8');
    grad.addColorStop(0.62, '#c5dcf0');
    grad.addColorStop(0.76, '#fae0bc');
    grad.addColorStop(0.9, '#efd0a4');
    grad.addColorStop(1.0, '#6a86ad');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 柔和星辉光尘 / 暖灯晕贴图
 */
function createSoftGlowSprite(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, 'rgba(255, 253, 245, 1)');
    grad.addColorStop(0.42, 'rgba(210, 238, 255, 0.65)');
    grad.addColorStop(1, 'rgba(130, 195, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 256x512 平滑手绘格兰谢尔特皇家挂旗
 */
function createRoyalBannerTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 256, 512);
    ctx.beginPath();
    ctx.moveTo(20, 10);
    ctx.lineTo(236, 10);
    ctx.lineTo(236, 430);
    ctx.lineTo(128, 498);
    ctx.lineTo(20, 430);
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, 10, 0, 500);
    grad.addColorStop(0, '#1e427a');
    grad.addColorStop(0.65, '#163261');
    grad.addColorStop(1, '#0e2245');
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = '#dfc07c';
    ctx.lineWidth = 8;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(240, 214, 152, 0.55)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(36, 28);
    ctx.lineTo(220, 28);
    ctx.lineTo(220, 418);
    ctx.lineTo(128, 476);
    ctx.lineTo(36, 418);
    ctx.closePath();
    ctx.stroke();

    // 中央水晶纹章
    ctx.fillStyle = '#8ad8ff';
    ctx.beginPath();
    ctx.moveTo(128, 128);
    ctx.lineTo(164, 210);
    ctx.lineTo(128, 292);
    ctx.lineTo(92, 210);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#f2d99b';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = '#eaf8ff';
    ctx.beginPath();
    ctx.moveTo(128, 152);
    ctx.lineTo(148, 210);
    ctx.lineTo(128, 268);
    ctx.lineTo(108, 210);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function buildPalaceWorld(scene: THREE.Scene): PalaceWorld {
  const root = new THREE.Group();
  scene.add(root);

  const floorMeshes: THREE.Object3D[] = [];
  const clickableExhibits: THREE.Object3D[] = [];
  const exhibitVisuals: AnimatedExhibitVisual[] = [];
  const braziers: SanctuaryBrazierRig[] = [];
  const chandeliers: SanctuaryChandelierRig[] = [];
  const causticMats: Array<{ mat: THREE.MeshBasicMaterial; baseOpacity: number }> = [];
  const shadowCasters: THREE.Mesh[] = [];
  const shadowLights: THREE.Light[] = [];
  const disposables: Array<{ dispose: () => void }> = [];

  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const texLoader = new THREE.TextureLoader();
  const glowSprite = track(createSoftGlowSprite());

  // --- 1. FF Resonance 圣殿苍穹 ---
  const skyDome = new THREE.Mesh(
    track(new THREE.SphereGeometry(140, 28, 18)),
    track(
      new THREE.MeshBasicMaterial({
        map: track(createResonanceSkyTexture()),
        side: THREE.BackSide,
        fog: false,
      }),
    ),
  );
  root.add(skyDome);

  // --- 2. HD-2D 戏剧光影：冷蓝天光阴影 + 温暖琥珀斜阳主光 ---
  const hemiLight = new THREE.HemisphereLight('#a8ceff', '#8f8478', 1.48);
  root.add(hemiLight);

  const goldenKeySun = new THREE.DirectionalLight('#ffe1ad', 2.55);
  goldenKeySun.position.set(22, 26, -12);
  goldenKeySun.castShadow = true;
  goldenKeySun.shadow.mapSize.set(1024, 1024);
  goldenKeySun.shadow.camera.near = 2;
  goldenKeySun.shadow.camera.far = 90;
  goldenKeySun.shadow.camera.left = -26;
  goldenKeySun.shadow.camera.right = 26;
  goldenKeySun.shadow.camera.top = 30;
  goldenKeySun.shadow.camera.bottom = -30;
  goldenKeySun.shadow.bias = -0.0005;
  root.add(goldenKeySun);
  shadowLights.push(goldenKeySun);

  const azureBounce = new THREE.DirectionalLight('#8ec2ff', 0.95);
  azureBounce.position.set(-18, 14, 20);
  root.add(azureBounce);

  // 全殿仅设 4 盏战略区域 PointLight（① 中央八角圣泉在 fountain 内，② 西廊暖金，③ 东廊暖金，④ 北端玫瑰圣台）
  const westHallLight = new THREE.PointLight('#ffd89e', 9.5, 26, 1.4);
  westHallLight.position.set(-9.4, 4.6, -1.5);
  root.add(westHallLight);

  const eastHallLight = new THREE.PointLight('#ffd89e', 9.5, 26, 1.4);
  eastHallLight.position.set(9.4, 4.6, -1.5);
  root.add(eastHallLight);

  const northDaisLight = new THREE.PointLight('#ffdfb0', 10.5, 22, 1.4);
  northDaisLight.position.set(0, 5.4, -17.8);
  root.add(northDaisLight);

  // --- 3. 高清手绘圣殿石砖、蓝金长毯、玫瑰彩窗与共享建筑材质色板 ---
  const floorMap = track(loadEnvTexture(texLoader, './art/env/palace-floor.jpg', 5, 6.5));
  const daisFloorMap = track(loadEnvTexture(texLoader, './art/env/palace-floor.jpg', 2.4, 1.5));
  const wallLongMap = track(loadEnvTexture(texLoader, './art/env/palace-wall.jpg', 8, 1.4));
  const wallShortMap = track(loadEnvTexture(texLoader, './art/env/palace-wall.jpg', 2, 1.2));
  const archWallMap = track(loadEnvTexture(texLoader, './art/env/palace-wall.jpg', 0.16, 0.16));
  const plinthWallMap = track(loadEnvTexture(texLoader, './art/env/palace-wall.jpg', 1, 1));
  const carpetMainTex = track(loadEnvTexture(texLoader, './art/env/palace-carpet.jpg', 1, 2.2));
  const carpetDaisTex = track(loadEnvTexture(texLoader, './art/env/palace-carpet.jpg', 1, 1.4));
  const roseWindowTex = track(loadEnvTexture(texLoader, './art/rose-window.jpg', 1, 1));
  const royalBannerTex = track(createRoyalBannerTexture());
  const shadowBlobTex = track(createShadowBlobTexture());
  const archivistSpriteTex = track(loadAnimeNpcTexture(texLoader, './art/archivist.png?v=6'));

  const goldMat = track(
    new THREE.MeshStandardMaterial({
      color: '#e2c176',
      roughness: 0.26,
      metalness: 0.78,
    }),
  );
  const antiqueGoldMat = track(
    new THREE.MeshStandardMaterial({
      color: '#c9a45c',
      roughness: 0.34,
      metalness: 0.72,
    }),
  );
  const ivoryStoneMat = track(
    new THREE.MeshStandardMaterial({
      map: plinthWallMap,
      color: '#eee7dc',
      roughness: 0.54,
      metalness: 0.06,
    }),
  );
  const warmMarbleMat = track(
    new THREE.MeshStandardMaterial({
      map: wallShortMap,
      color: '#ebe3d7',
      roughness: 0.5,
      metalness: 0.07,
    }),
  );
  const archStoneMat = track(
    new THREE.MeshStandardMaterial({
      map: archWallMap,
      color: '#e8e1d6',
      roughness: 0.6,
      metalness: 0.05,
    }),
  );
  const bronzeMat = track(
    new THREE.MeshStandardMaterial({
      color: '#4e4338',
      roughness: 0.38,
      metalness: 0.68,
    }),
  );
  const sapphireVelvetMat = track(
    new THREE.MeshStandardMaterial({
      color: '#183c78',
      roughness: 0.86,
      metalness: 0.06,
    }),
  );

  const materials: PalaceMaterialPalette = {
    ivoryStone: ivoryStoneMat,
    warmMarble: warmMarbleMat,
    gold: goldMat,
    antiqueGold: antiqueGoldMat,
    bronze: bronzeMat,
    sapphireVelvet: sapphireVelvetMat,
    glowSprite,
  };

  // 殿外云下柔和天蓝云海衬底（下沉至 y = -4.2 并柔和提亮，彻底消除与天空球的硬水平断层）
  const moatPlane = new THREE.Mesh(
    track(new THREE.PlaneGeometry(240, 240)),
    track(
      new THREE.MeshBasicMaterial({
        color: '#9fc0e2',
        fog: false,
      }),
    ),
  );
  moatPlane.rotation.x = -Math.PI / 2;
  moatPlane.position.set(0, -4.2, -10);
  root.add(moatPlane);

  // 殿外云端天城远景（白玉鎏金悬空天台栏杆 + 层叠发光云海 + 暖金天际薄雾带 + 浮空尖塔岛群，远景不入阴影通道）
  const celestialVista = buildCelestialSanctuaryVista(track, materials);
  root.add(celestialVista.group);

  const foundationSlab = new THREE.Mesh(track(new THREE.BoxGeometry(34.6, 1.4, 44.6)), ivoryStoneMat);
  foundationSlab.position.set(0, -0.71, -2.5);
  foundationSlab.receiveShadow = true;
  root.add(foundationSlab);

  // --- 4. 白玉星纹大理石主殿地板 + 镶金皇家星海蓝金长毯 ---
  const mainFloorMat = track(
    new THREE.MeshStandardMaterial({
      map: floorMap,
      color: '#ebe4d8',
      roughness: 0.46,
      metalness: 0.08,
    }),
  );
  const mainFloor = new THREE.Mesh(track(new THREE.PlaneGeometry(33, 43)), mainFloorMat);
  mainFloor.rotation.x = -Math.PI / 2;
  mainFloor.position.set(0, 0, -2.5);
  mainFloor.receiveShadow = true;
  root.add(mainFloor);
  floorMeshes.push(mainFloor);

  const carpetMat = track(
    new THREE.MeshStandardMaterial({
      map: carpetMainTex,
      roughness: 0.84,
      metalness: 0.06,
    }),
  );

  const addCarpetWithGoldTrim = (width: number, length: number, y: number, z: number, mat: THREE.Material): void => {
    const runner = new THREE.Mesh(track(new THREE.PlaneGeometry(width, length)), mat);
    runner.rotation.x = -Math.PI / 2;
    runner.position.set(0, y, z);
    runner.receiveShadow = true;
    root.add(runner);

    // 两侧纤细鎏金压边线，增强皇家长毯层次
    const trimGeo = track(new THREE.PlaneGeometry(0.09, length));
    for (const side of [-1, 1]) {
      const trim = new THREE.Mesh(trimGeo, goldMat);
      trim.rotation.x = -Math.PI / 2;
      trim.position.set(side * (width / 2 + 0.045), y + 0.002, z);
      root.add(trim);
    }
  };

  addCarpetWithGoldTrim(3.8, 11.6, 0.015, 11.6, carpetMat);
  addCarpetWithGoldTrim(3.8, 7.8, 0.015, -8.8, carpetMat);

  // --- 5. 北端圣坛高台与白玉金边石阶 ---
  const daisMat = track(
    new THREE.MeshStandardMaterial({
      map: daisFloorMap,
      color: '#efe8dd',
      roughness: 0.48,
      metalness: 0.08,
    }),
  );
  const daisMesh = new THREE.Mesh(
    track(new THREE.BoxGeometry(15.0, DAIS_SPEC.height, 9.0)),
    daisMat,
  );
  daisMesh.position.set(0, DAIS_SPEC.height / 2, DAIS_SPEC.topZ - 4.5);
  daisMesh.receiveShadow = true;
  daisMesh.castShadow = true;
  root.add(daisMesh);
  floorMeshes.push(daisMesh);

  const daisCarpetMat = track(
    new THREE.MeshStandardMaterial({
      map: carpetDaisTex,
      roughness: 0.84,
      metalness: 0.06,
    }),
  );
  addCarpetWithGoldTrim(4.2, 7.6, DAIS_SPEC.height + 0.018, -18.5, daisCarpetMat);

  const stepCount = 5;
  const stepDepth = (DAIS_SPEC.startZ - DAIS_SPEC.topZ) / stepCount;
  const stepHeight = DAIS_SPEC.height / stepCount;
  for (let i = 0; i < stepCount; i++) {
    const h = stepHeight * (i + 1);
    const stepMesh = new THREE.Mesh(
      track(new THREE.BoxGeometry(DAIS_SPEC.stairHalfWidth * 2, h, stepDepth + 0.05)),
      ivoryStoneMat,
    );
    stepMesh.position.set(0, h / 2, DAIS_SPEC.startZ - stepDepth * (i + 0.5));
    stepMesh.receiveShadow = true;
    stepMesh.castShadow = true;
    root.add(stepMesh);
    floorMeshes.push(stepMesh);

    const stepEdge = new THREE.Mesh(
      track(new THREE.BoxGeometry(DAIS_SPEC.stairHalfWidth * 2, 0.025, 0.04)),
      goldMat,
    );
    stepEdge.position.set(0, h + 0.005, DAIS_SPEC.startZ - stepDepth * i);
    root.add(stepEdge);
  }

  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(track(new THREE.BoxGeometry(4.0, 0.92, 0.48)), ivoryStoneMat);
    rail.position.set(side * 5.35, 0.46, DAIS_SPEC.topZ + 0.25);
    rail.castShadow = true;
    rail.receiveShadow = true;
    root.add(rail);
    shadowCasters.push(rail);

    const railCap = new THREE.Mesh(track(new THREE.BoxGeometry(4.08, 0.06, 0.54)), goldMat);
    railCap.position.set(side * 5.35, 0.94, DAIS_SPEC.topZ + 0.25);
    root.add(railCap);

    // 石阶护栏内侧精致石球顶饰（小装饰不投阴影，减轻阴影图渲染压力）
    const newelPost = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 1.06, 0.56)), warmMarbleMat);
    newelPost.position.set(side * 3.45, 0.53, DAIS_SPEC.topZ + 0.25);
    root.add(newelPost);

    const newelOrb = new THREE.Mesh(track(new THREE.SphereGeometry(0.16, 12, 10)), goldMat);
    newelOrb.position.set(side * 3.45, 1.2, DAIS_SPEC.topZ + 0.25);
    root.add(newelOrb);
  }

  // --- 6. 哥特圣殿拱廊 + 彩绘玫瑰圣窗 + HD-2D 体积暖金光瀑 ---
  const sideBayArchGeo = track(createGothicArchGeometry(7.2, 10.6, 0.75, 5.6, 8.8));
  for (const sideX of [-12.8, 12.8]) {
    for (const midZ of [6.6, -0.6, -7.6]) {
      const sideArch = new THREE.Mesh(sideBayArchGeo, archStoneMat);
      sideArch.rotation.y = Math.PI / 2;
      sideArch.position.set(sideX, 0, midZ);
      sideArch.castShadow = true;
      sideArch.receiveShadow = true;
      root.add(sideArch);
      shadowCasters.push(sideArch);
    }
  }

  const northCenterArchGeo = track(createGothicArchGeometry(15.6, 15.2, 1.0, 10.8, 12.6));
  const northCenterArch = new THREE.Mesh(northCenterArchGeo, archStoneMat);
  northCenterArch.position.set(0, 0, -23.5);
  northCenterArch.receiveShadow = true;
  root.add(northCenterArch);

  // 北端彩绘星芒玫瑰大窗
  const roseMesh = new THREE.Mesh(
    track(new THREE.CircleGeometry(4.2, 40)),
    track(new THREE.MeshBasicMaterial({ map: roseWindowTex })),
  );
  roseMesh.position.set(0, 8.1, -23.12);
  root.add(roseMesh);

  const roseRing = new THREE.Mesh(track(new THREE.TorusGeometry(4.32, 0.2, 10, 40)), goldMat);
  roseRing.position.set(0, 8.1, -23.04);
  root.add(roseRing);

  // 玫瑰圣窗与侧拱廊倾泻而下的暖金体积圣光（克制透明度 0.075，避免北拱云海发白过曝）
  const godRayMat = track(
    new THREE.MeshBasicMaterial({
      color: '#ffe5ad',
      transparent: true,
      opacity: 0.075,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const roseBeam = new THREE.Mesh(track(new THREE.CylinderGeometry(2.8, 5.8, 19.5, 20, 1, true)), godRayMat);
  roseBeam.position.set(0, 5.2, -16.8);
  roseBeam.rotation.x = 0.56;
  root.add(roseBeam);

  for (const wz of [6.2, -0.8, -7.4]) {
    const sideRay = new THREE.Mesh(track(new THREE.PlaneGeometry(3.5, 16.2)), godRayMat);
    sideRay.position.set(8.6, 4.7, wz);
    sideRay.rotation.y = -Math.PI / 2;
    sideRay.rotation.x = -0.68;
    root.add(sideRay);
  }

  // 玫瑰彩窗地面透射柔光地贴（暖金 + 蓝宝 + 玫红，AdditiveBlending + polygonOffset 绝不 Z-fighting）
  for (const cp of [
    { x: 0, y: DAIS_SPEC.height + 0.025, z: -16.4, w: 6.4, h: 7.4, op: 0.24 },
    { x: 0, y: 0.024, z: -8.5, w: 5.8, h: 6.4, op: 0.19 },
    { x: 0, y: 0.024, z: 9.4, w: 5.0, h: 5.4, op: 0.15 },
  ]) {
    const cMat = createStainedGlassCausticMaterial(track, cp.op);
    const cMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(cp.w, cp.h)), cMat);
    cMesh.rotation.x = -Math.PI / 2;
    cMesh.position.set(cp.x, cp.y, cp.z);
    root.add(cMesh);
    causticMats.push({ mat: cMat, baseOpacity: cp.op });
  }

  // 中殿高空 4 盏鎏金星辉水晶吊灯（悬于 y = 7.6 柱廊两侧，华丽装点抬头视角与标题镜头且不挡中景）
  for (const [idx, ch] of [
    { x: -5.8, y: 7.6, z: 5.4 },
    { x: 5.8, y: 7.6, z: 5.4 },
    { x: -5.8, y: 7.6, z: -6.2 },
    { x: 5.8, y: 7.6, z: -6.2 },
  ].entries()) {
    const chandelier = buildSanctuaryChandelier(track, materials, idx * 1.55);
    chandelier.group.position.set(ch.x, ch.y, ch.z);
    root.add(chandelier.group);
    chandeliers.push(chandelier);
  }

  const wingArchGeo = track(createGothicArchGeometry(9.2, 10.6, 0.95, 5.0, 8.4));
  for (const side of [-1, 1]) {
    const wingNorth = new THREE.Mesh(wingArchGeo, archStoneMat);
    wingNorth.position.set(side * 12.2, 0, -23.5);
    root.add(wingNorth);
  }

  // 东西象牙石殿雕墙
  const wallLongMat = track(
    new THREE.MeshStandardMaterial({
      map: wallLongMap,
      color: '#e8e1d6',
      roughness: 0.64,
      metalness: 0.05,
    }),
  );
  const westWall = new THREE.Mesh(track(new THREE.BoxGeometry(0.9, 10.6, 43.2)), wallLongMat);
  westWall.position.set(-16.2, 5.3, -2.5);
  westWall.receiveShadow = true;
  root.add(westWall);

  const eastWall = new THREE.Mesh(track(new THREE.BoxGeometry(0.9, 10.6, 43.2)), wallLongMat);
  eastWall.position.set(16.2, 5.3, -2.5);
  eastWall.receiveShadow = true;
  root.add(eastWall);

  // 4 面格兰谢尔特皇家蓝金挂旗（附鎏金旗杆）
  const bannerMat = track(
    new THREE.MeshStandardMaterial({
      map: royalBannerTex,
      alphaTest: 0.3,
      roughness: 0.85,
      side: THREE.DoubleSide,
    }),
  );
  const bannerGeo = track(new THREE.PlaneGeometry(1.75, 3.8));
  const bannerRodGeo = track(new THREE.CylinderGeometry(0.036, 0.036, 2.02, 8));
  for (const b of [
    { x: -6.3, y: 6.0, z: -22.8, rotY: 0 },
    { x: 6.3, y: 6.0, z: -22.8, rotY: 0 },
    { x: -15.65, y: 5.6, z: 3.0, rotY: Math.PI / 2 },
    { x: 15.65, y: 5.6, z: 3.0, rotY: -Math.PI / 2 },
  ]) {
    const bg = new THREE.Group();
    bg.position.set(b.x, b.y, b.z);
    bg.rotation.y = b.rotY;
    bg.add(new THREE.Mesh(bannerGeo, bannerMat));
    const rod = new THREE.Mesh(bannerRodGeo, goldMat);
    rod.rotation.z = Math.PI / 2;
    rod.position.y = 1.88;
    bg.add(rod);
    root.add(bg);
  }

  // 古典多层次白玉鎏金圣殿柱廊（替换原简单圆柱）
  for (const spec of PILLARS) {
    const col = buildOrnateColumn(track, materials, 10.2);
    col.group.position.set(spec.x, 0, spec.z);
    root.add(col.group);
    shadowCasters.push(...col.shadowCasters);
  }

  // --- 7. 6 座青铜鎏金雕花圣殿提灯火盆（纯自发光 + 柔暖地晕贴图，零 PointLight 开销） ---
  for (const [idx, sp] of [
    { x: -4.4, z: 12.6, y: 0 },
    { x: 4.4, z: 12.6, y: 0 },
    { x: -11.4, z: 2.2, y: 0 },
    { x: 11.4, z: 2.2, y: 0 },
    { x: -5.4, z: -14.4, y: DAIS_SPEC.height },
    { x: 5.4, z: -14.4, y: DAIS_SPEC.height },
  ].entries()) {
    const brazier = buildSanctuaryBrazier(track, materials, idx * 1.45);
    brazier.group.position.set(sp.x, sp.y, sp.z);
    root.add(brazier.group);
    braziers.push(brazier);
  }

  // --- 8. 中央八角白玉鎏金共鸣圣泉（Grand Resonance Crystal） ---
  const fountain = buildOctagonalFountain(track, materials, FOUNTAIN_SPEC.halfSize);
  fountain.group.position.set(FOUNTAIN_SPEC.x, 0, FOUNTAIN_SPEC.z);
  root.add(fountain.group);
  shadowCasters.push(...fountain.shadowCasters);

  // --- 8.5 西北技能奥术书廊地标 & 东北天象罗盘联络星碑地标 ---
  const libraryLandmark = buildLibraryLandmark(track, materials);
  libraryLandmark.group.position.set(-11.4, 0, -18.5);
  root.add(libraryLandmark.group);
  shadowCasters.push(...libraryLandmark.shadowCasters);

  const waystoneLandmark = buildWaystoneLandmark(track, materials);
  waystoneLandmark.group.position.set(11.4, 0, -18.5);
  root.add(waystoneLandmark.group);
  shadowCasters.push(...waystoneLandmark.shadowCasters);

  // --- 9. 交互点：Lumina、北端王者圣座、6 座项目星晶神龛、左右秘阁神龛、双跨界传送阵（零独立 PointLight，靠自发光 + 符文环 + 柔光地晕高亮） ---
  const exhibitGlowGeo = track(new THREE.PlaneGeometry(2.9, 2.9));
  for (const exhibit of PALACE_EXHIBITS) {
    const floorY = getFloorHeightAt(exhibit.x, exhibit.z);
    const group = new THREE.Group();
    group.position.set(exhibit.x, floorY, exhibit.z);
    root.add(group);

    const isPortal = exhibit.id === 'portal-to-church' || exhibit.id === 'portal-to-sakura';

    // 轻量化叠加地面柔光地晕（替代每个展台独立 PointLight，走近/悬停时平滑提亮）
    const glowPoolMat =
      exhibit.kind !== 'npc'
        ? track(
            new THREE.MeshBasicMaterial({
              map: glowSprite,
              color: isPortal ? exhibit.accentHex : exhibit.kind === 'about' ? '#ffd98a' : '#86d8ff',
              transparent: true,
              opacity: 0.2,
              blending: THREE.AdditiveBlending,
              depthWrite: false,
              polygonOffset: true,
              polygonOffsetFactor: -1,
              polygonOffsetUnits: -1,
            }),
          )
        : undefined;
    if (glowPoolMat) {
      const glowPool = new THREE.Mesh(exhibitGlowGeo, glowPoolMat);
      glowPool.rotation.x = -Math.PI / 2;
      glowPool.position.y = 0.024;
      if (exhibit.kind === 'about') {
        glowPool.scale.set(1.35, 1.35, 1);
      }
      group.add(glowPool);
    }

    // 2) 跨界雕花符文星门（替代平面光圈：八角石砖地徽 + 双翼青铜符文柱 + 旋转星纹法阵 + 上升光尘柱）
    if (isPortal) {
      const waygate = buildOrnatePortalWaygate(track, materials, exhibit.accentHex, exhibit.id);
      group.add(waygate.group);
      shadowCasters.push(...waygate.shadowCasters);
      clickableExhibits.push(...waygate.clickTargets);

      const labelMat = track(
        new THREE.MeshBasicMaterial({
          map: track(createUnifiedWorldTagTexture(exhibit.title, exhibit.accentHex, 'starlight')),
          transparent: true,
          opacity: 0,
          depthWrite: false,
        }),
      );
      const labelMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(2.05, 0.38)), labelMat);
      labelMesh.position.y = 2.75;
      labelMesh.visible = false;
      labelMesh.userData.exhibitId = exhibit.id;
      group.add(labelMesh);
      clickableExhibits.push(labelMesh);

      exhibitVisuals.push({
        exhibit,
        relicMesh: waygate.crystalCluster,
        ringMesh: waygate.sigilMesh,
        ringMat: waygate.sigilMat,
        glowPoolMat,
        baseY: waygate.crystalBaseY,
        labelMesh,
        labelMat,
        labelFarOpacity: 0,
        labelNearOpacity: 0.98,
        waygate,
      });
      continue;
    }

    const ringMat = track(
      new THREE.MeshBasicMaterial({
        color: '#88d4ff',
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    const ringMesh = new THREE.Mesh(
      track(
        new THREE.RingGeometry(
          exhibit.kind === 'about' ? 1.62 : 0.98,
          exhibit.kind === 'about' ? 1.82 : 1.12,
          32,
        ),
      ),
      ringMat,
    );
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.y = 0.03;
    group.add(ringMesh);

    // 1) Lumina NPC
    if (exhibit.kind === 'npc') {
      const npcShadow = new THREE.Mesh(
        track(new THREE.PlaneGeometry(1.45, 0.82)),
        track(
          new THREE.MeshBasicMaterial({
            map: shadowBlobTex,
            transparent: true,
            opacity: 0.72,
            depthWrite: false,
          }),
        ),
      );
      npcShadow.rotation.x = -Math.PI / 2;
      npcShadow.position.y = 0.028;
      group.add(npcShadow);

      const npcMesh = new THREE.Mesh(
        track(new THREE.PlaneGeometry(2.54, 2.54)),
        track(
          new THREE.MeshStandardMaterial({
            map: archivistSpriteTex,
            color: '#fffbf5',
            emissiveMap: archivistSpriteTex,
            emissive: new THREE.Color('#f0f6ff'),
            emissiveIntensity: 0.34,
            alphaTest: 0.4,
            roughness: 0.76,
            side: THREE.DoubleSide,
          }),
        ),
      );
      npcMesh.position.y = 1.24;
      npcMesh.rotation.x = -0.1;
      npcMesh.castShadow = true;
      npcMesh.receiveShadow = true;
      npcMesh.userData.exhibitId = exhibit.id;
      group.add(npcMesh);
      shadowCasters.push(npcMesh);
      clickableExhibits.push(npcMesh);

      const labelMat = track(
        new THREE.MeshBasicMaterial({
          map: track(createUnifiedWorldTagTexture(exhibit.title, '#7cd4ff', 'starlight')),
          transparent: true,
          opacity: 0,
          depthWrite: false,
        }),
      );
      const npcLabelMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(1.75, 0.33)), labelMat);
      npcLabelMesh.position.y = 2.72;
      npcLabelMesh.visible = false;
      npcLabelMesh.userData.exhibitId = exhibit.id;
      group.add(npcLabelMesh);
      clickableExhibits.push(npcLabelMesh);

      const bubbleMat = track(
        new THREE.MeshBasicMaterial({
          map: track(createNpcEmoteBubbleTexture('✦ Hi!', '#7cd4ff')),
          transparent: true,
          opacity: 0,
          depthWrite: false,
        }),
      );
      const bubbleMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(1.06, 0.74)), bubbleMat);
      bubbleMesh.position.set(0.68, 3.28, 0.12);
      group.add(bubbleMesh);

      exhibitVisuals.push({
        exhibit,
        relicMesh: npcMesh,
        ringMesh,
        ringMat,
        baseY: 1.24,
        labelMesh: npcLabelMesh,
        labelMat,
        bubbleMesh,
        bubbleMat,
        facingSign: 1,
        visualFacing: 1,
      });
      continue;
    }

    // 3) 北端露台：哥特尖拱雕花王者圣座
    if (exhibit.kind === 'about') {
      const throne = buildSanctuaryThrone(track, materials, exhibit.id);
      group.add(throne.group);
      shadowCasters.push(...throne.shadowCasters);
      clickableExhibits.push(...throne.clickTargets);

      const labelMat = track(
        new THREE.MeshBasicMaterial({
          map: track(createUnifiedWorldTagTexture(exhibit.title, '#f5c76e', 'starlight')),
          transparent: true,
          opacity: 0,
          depthWrite: false,
        }),
      );
      const labelMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(2.2, 0.41)), labelMat);
      labelMesh.position.set(0, 5.34, -0.35);
      labelMesh.visible = false;
      labelMesh.userData.exhibitId = exhibit.id;
      group.add(labelMesh);
      clickableExhibits.push(labelMesh);

      exhibitVisuals.push({
        exhibit,
        relicMesh: throne.crestGroup,
        ringMesh,
        ringMat,
        glowPoolMat,
        baseY: 4.48,
        labelMesh,
        labelMat,
        labelFarOpacity: 0,
        labelNearOpacity: 0.98,
      });
      continue;
    }

    // 4) 6 座项目神龛 & 西北/东北秘阁交互神龛（远景 0.0 彻底隐去杂字，走近 < 6.5 或悬停丝滑渐显至 0.98）
    const shrine = buildOrnateShrinePedestal(track, materials, exhibit.accentHex, exhibit.id);
    group.add(shrine.group);
    shadowCasters.push(...shrine.shadowCasters);
    clickableExhibits.push(...shrine.clickTargets);

    const labelMat = track(
      new THREE.MeshBasicMaterial({
        map: track(createUnifiedWorldTagTexture(exhibit.title, exhibit.accentHex, 'starlight')),
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    );
    const labelMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(2.15, 0.4)), labelMat);
    labelMesh.position.y = 3.68;
    labelMesh.visible = false;
    labelMesh.userData.exhibitId = exhibit.id;
    group.add(labelMesh);
    clickableExhibits.push(labelMesh);

    exhibitVisuals.push({
      exhibit,
      relicMesh: shrine.crystalCluster,
      ringMesh,
      ringMat,
      glowPoolMat,
      baseY: shrine.crystalBaseY,
      labelMesh,
      labelMat,
      labelFarOpacity: 0,
      labelNearOpacity: 0.98,
      runeRing: shrine.runeRing,
      runeRingMat: shrine.runeRingMat,
    });
  }

  // --- 10. 漫浮圣殿的双色金蓝以太星辉微粒 ---
  const createAetherMotes = (
    count: number,
    colorHex: string,
    size: number,
    seedOffset: number,
  ): { geo: THREE.BufferGeometry; phases: Float32Array; count: number } => {
    const positions = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const k = i + seedOffset;
      const r1 = (((Math.sin(k * 12.9898) * 43758.5453) % 1) + 1) % 1;
      const r2 = (((Math.sin(k * 78.233) * 24634.6345) % 1) + 1) % 1;
      const r3 = (((Math.sin(k * 39.425) * 19384.2341) % 1) + 1) % 1;
      positions[i * 3] = (r1 - 0.5) * 28;
      positions[i * 3 + 1] = 0.5 + r2 * 9.5;
      positions[i * 3 + 2] = -21 + r3 * 38;
      phases[i] = r1 * Math.PI * 2;
    }
    const geo = track(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    root.add(
      new THREE.Points(
        geo,
        track(
          new THREE.PointsMaterial({
            map: glowSprite,
            color: colorHex,
            size,
            transparent: true,
            opacity: 0.76,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          }),
        ),
      ),
    );
    return { geo, phases, count };
  };

  const azureMotes = createAetherMotes(120, '#bce8ff', 0.21, 0);
  const goldenMotes = createAetherMotes(70, '#ffe3a8', 0.19, 317);

  // --- 动态共鸣波纹、三重星轨环、秘阁魔导书、天象星碑、圣光呼吸与靠近显名 ---
  const update = (
    dt: number,
    elapsed: number,
    nearestExhibitId: string | null,
    discoveredIds: ReadonlySet<string>,
    playerPos?: THREE.Vector3,
    hoveredExhibitId?: string | null,
  ): void => {
    // 提灯火盆柔暖跳动（驱动焰芯、光晕与底部暖黄地面光斑）
    for (const b of braziers) {
      const flicker = Math.sin(elapsed * 4.2 + b.phase) * 0.22 + Math.cos(elapsed * 6.8 + b.phase) * 0.1;
      const hs = 0.96 + flicker * 0.08;
      b.haloMesh.scale.set(hs, hs, 1);
      b.flameMesh.scale.set(0.82, 1.38 + flicker * 0.18, 0.82);
      b.groundGlowMat.opacity = 0.27 + flicker * 0.05;
    }

    // 体积暖金圣光（基础 0.075 防过曝）与玫瑰彩窗地面彩光同步轻柔呼吸
    const sunWave = Math.sin(elapsed * 0.55);
    godRayMat.opacity = 0.075 + sunWave * 0.011;
    for (const c of causticMats) {
      c.mat.opacity = c.baseOpacity + sunWave * 0.024;
    }

    // 4 盏战略区域主光极柔和呼吸
    fountain.atriumLight.intensity = 8.0 + Math.sin(elapsed * 1.8) * 0.65;
    northDaisLight.intensity = 10.3 + sunWave * 0.45;

    // 高空水晶吊灯极轻缓摇曳与暖烛星晕微闪
    for (const ch of chandeliers) {
      ch.group.rotation.z = Math.sin(elapsed * 0.48 + ch.phase) * 0.015;
      const haloScale = 0.95 + Math.sin(elapsed * 3.4 + ch.phase) * 0.07;
      for (const h of ch.haloMeshes) {
        h.scale.set(haloScale, haloScale, 1);
      }
    }

    // 殿外层叠云海缓飘与远方浮空圣城慢浮
    for (const cd of celestialVista.cloudDrifters) {
      cd.mesh.position.x = cd.baseX + Math.sin(elapsed * cd.speed + cd.phase) * cd.amp;
    }
    for (const isl of celestialVista.floatingIslands) {
      isl.group.position.y = isl.baseY + Math.sin(elapsed * 0.42 + isl.phase) * 0.45;
    }

    // 中央八角圣泉：大水晶悬浮 + 三重星轨金环反向旋转 + 镜池星纹微旋 + 地面共鸣涟漪
    fountain.crystalCluster.rotation.y = elapsed * 0.34;
    fountain.crystalCluster.position.y = 3.12 + Math.sin(elapsed * 1.4) * 0.14;

    const [ringA, ringB, ringC] = fountain.rings;
    ringA.rotation.x = Math.PI * 0.38 + Math.sin(elapsed * 0.36) * 0.16;
    ringA.rotation.y = elapsed * 0.34;
    ringB.rotation.x = -Math.PI * 0.32;
    ringB.rotation.z = -elapsed * 0.48;
    ringC.rotation.y = Math.PI * 0.25 + elapsed * 0.62;
    ringC.rotation.x = Math.PI * 0.52 + Math.cos(elapsed * 0.42) * 0.14;

    fountain.waterShimmer.rotation.z = elapsed * 0.12;

    for (const rp of fountain.ripples) {
      const prog = (elapsed * 0.2 + rp.phase) % 1;
      const sc = 0.88 + prog * 1.68;
      rp.mesh.scale.set(sc, sc, 1);
      rp.mat.opacity = Math.sin(prog * Math.PI) * 0.32;
    }

    // 西北奥术书廊：黄金魔导书悬浮呼吸 + 暖金光晕律动
    libraryLandmark.grimoireGroup.position.y = 1.62 + Math.sin(elapsed * 1.6) * 0.08;
    libraryLandmark.grimoireGroup.rotation.y = Math.sin(elapsed * 0.55) * 0.14;
    libraryLandmark.grimoireHalo.rotation.z = -elapsed * 0.24;
    libraryLandmark.grimoireAuraMat.opacity = 0.46 + Math.sin(elapsed * 1.8) * 0.07;

    // 东北天象罗盘方尖碑：双环反向旋转 + 天蓝晶核轻浮 + 叠加星晕
    waystoneLandmark.outerRing.rotation.y = elapsed * 0.28;
    waystoneLandmark.outerRing.rotation.x = Math.sin(elapsed * 0.4) * 0.18;
    waystoneLandmark.innerRing.rotation.y = -elapsed * 0.46;
    waystoneLandmark.innerRing.rotation.z = Math.PI * 0.22 + elapsed * 0.22;
    waystoneLandmark.coreCrystal.rotation.y = elapsed * 0.5;
    waystoneLandmark.coreCrystal.position.y = 3.15 + Math.sin(elapsed * 1.55) * 0.1;
    waystoneLandmark.coreHaloMat.opacity = 0.54 + Math.sin(elapsed * 2.0) * 0.08;

    // 各交互展台、王者圣座、Lumina 与传送阵动画
    for (const item of exhibitVisuals) {
      const isNear = item.exhibit.id === nearestExhibitId;
      const isHover = item.exhibit.id === hoveredExhibitId;
      const isDiscovered = discoveredIds.has(item.exhibit.id);
      const distToPlayer = playerPos
        ? Math.hypot(playerPos.x - item.exhibit.x, playerPos.z - item.exhibit.z)
        : 99;

      if (item.exhibit.kind === 'npc') {
        // 正统 HD-2D 沉稳站姿：端正自然，靠近时干脆面向玩家，不做夸张挤压摇晃
        const desiredSign = playerPos && distToPlayer < 7.5 ? (playerPos.x < item.exhibit.x ? -1 : 1) : 1;
        item.facingSign = desiredSign;
        item.relicMesh.scale.set(desiredSign, 1, 1);
        item.relicMesh.position.y = item.baseY;
        item.relicMesh.rotation.z = 0;

        if (item.labelMat) {
          const showNpcLabel = Boolean(playerPos) && (distToPlayer < 7.2 || isNear || isHover);
          const targetLabel = showNpcLabel ? 0.92 : 0;
          item.labelMat.opacity += (targetLabel - item.labelMat.opacity) * Math.min(1, dt * 8);
          if (item.labelMesh) {
            item.labelMesh.visible = item.labelMat.opacity > 0.015;
          }
        }

        if (item.bubbleMesh && item.bubbleMat) {
          const showBubble = Boolean(playerPos) && (distToPlayer < 6.2 || isNear || isHover);
          item.bubbleMat.opacity += ((showBubble ? 0.94 : 0) - item.bubbleMat.opacity) * Math.min(1, dt * 6);
          item.bubbleMesh.position.y = 3.26 + Math.sin(elapsed * 2.8) * 0.07;
        }
      } else {
        item.relicMesh.position.y = item.baseY + Math.sin(elapsed * 1.7 + item.exhibit.x) * 0.1;
        if (item.exhibit.kind === 'about') {
          item.relicMesh.rotation.y = Math.sin(elapsed * 0.7) * 0.25;
        } else {
          item.relicMesh.rotation.y = elapsed * (isNear || isHover ? 1.45 : 0.48) + item.exhibit.z;
        }

        if (item.waygate) {
          const wg = item.waygate;
          wg.gimbalRing.rotation.y = -elapsed * (isNear || isHover ? 1.2 : 0.55);
          wg.gimbalRing.rotation.z = elapsed * 0.35;
          wg.sigilMesh.rotation.z = elapsed * (isNear || isHover ? 0.72 : 0.24);
          wg.veilMat.opacity = isNear || isHover ? 0.56 : 0.38 + Math.sin(elapsed * 2.1 + item.exhibit.x) * 0.06;

          const moteAttr = wg.motesGeo.getAttribute('position');
          if (moteAttr instanceof THREE.BufferAttribute) {
            for (let i = 0; i < wg.moteCount; i++) {
              let my = moteAttr.getY(i) + dt * (isNear || isHover ? 0.85 : 0.45);
              if (my > 2.55) my = 0.22;
              const phase = wg.motePhases[i] ?? 0;
              const rad = 0.22 + ((i * 37) % 100) / 100 * 0.36;
              const swirl = phase + elapsed * 0.55;
              moteAttr.setXYZ(i, Math.cos(swirl) * rad, my, Math.sin(swirl) * rad);
            }
            moteAttr.needsUpdate = true;
          }
        }

        if (item.runeRing && item.runeRingMat) {
          item.runeRing.rotation.z = elapsed * (isNear || isHover ? 0.75 : 0.26) + item.exhibit.x;
          const targetRuneOpacity = isNear || isHover ? 0.82 : 0.44;
          item.runeRingMat.opacity += (targetRuneOpacity - item.runeRingMat.opacity) * Math.min(1, dt * 6);
        }

        if (item.labelMat) {
          const farOp = item.labelFarOpacity ?? 0;
          const nearOp = item.labelNearOpacity ?? 0.98;
          const showNear = Boolean(playerPos) && (distToPlayer < 6.5 || isNear || isHover);
          const targetOpacity = showNear ? nearOp : farOp;
          item.labelMat.opacity += (targetOpacity - item.labelMat.opacity) * Math.min(1, dt * 7);
          if (item.labelMesh) {
            item.labelMesh.visible = item.labelMat.opacity > 0.015;
          }
        }
      }

      const activeGlow = isNear || isHover;
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * (activeGlow ? 5.2 : 2.0) + item.exhibit.x);
      item.ringMat.opacity = activeGlow
        ? 0.78 + pulse * 0.18
        : isDiscovered
          ? 0.24 + pulse * 0.08
          : 0.3 + pulse * 0.12;
      const ringScale = activeGlow ? 1.12 + pulse * 0.06 : 1.0 + pulse * 0.02;
      item.ringMesh.scale.set(ringScale, ringScale, 1);

      if (item.glowPoolMat) {
        item.glowPoolMat.opacity = activeGlow ? 0.46 + pulse * 0.12 : 0.18 + pulse * 0.05;
      }
    }

    // 漂浮以太微粒更新
    const updateMoteLayer = (
      layer: { geo: THREE.BufferGeometry; phases: Float32Array; count: number },
      riseSpeed: number,
    ): void => {
      const attr = layer.geo.getAttribute('position');
      if (!(attr instanceof THREE.BufferAttribute)) return;
      for (let i = 0; i < layer.count; i++) {
        let py = attr.getY(i) + dt * riseSpeed;
        if (py > 9.8) py = 0.5;
        const phase = layer.phases[i] ?? 0;
        const pxVal = attr.getX(i) + Math.sin(elapsed * 0.45 + phase) * dt * 0.07;
        attr.setXYZ(i, pxVal, py, attr.getZ(i));
      }
      attr.needsUpdate = true;
    };

    updateMoteLayer(azureMotes, 0.13);
    updateMoteLayer(goldenMotes, 0.09);
  };

  const setShadowsEnabled = (enabled: boolean): void => {
    for (const light of shadowLights) {
      light.castShadow = enabled;
    }
    for (const mesh of shadowCasters) {
      mesh.castShadow = enabled;
    }
  };

  const dispose = (): void => {
    scene.remove(root);
    for (const item of disposables) {
      item.dispose();
    }
  };

  return {
    root,
    floorMeshes,
    clickableExhibits,
    update,
    setShadowsEnabled,
    dispose,
  };
}
