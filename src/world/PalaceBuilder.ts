import * as THREE from 'three';
import {
  createNpcEmoteBubbleTexture,
  createUnifiedWorldTagTexture,
  loadAnimeNpcTexture,
  loadEnvTexture,
} from '../art/npcBubble';
import {
  createBannerTexture,
  createBookshelfTexture,
  createShadowBlobTexture,
  createSpectralVisionTexture,
  createStainedGlassTexture,
  createTapestryTexture,
  createTorchFlameSheet,
  createWaterTexture,
} from '../art/pixelTextures';
import {
  DAIS_SPEC,
  FOUNTAIN_SPEC,
  PALACE_EXHIBITS,
  PILLARS,
  TORCHES,
  getFloorHeightAt,
  type PalaceExhibit,
} from './palaceLayout';

interface AnimatedExhibitVisual {
  exhibit: PalaceExhibit;
  relicMesh: THREE.Mesh;
  crystalMesh?: THREE.Mesh;
  ringMesh: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  beaconLight: THREE.PointLight;
  baseY: number;
  bubbleMesh?: THREE.Mesh;
  bubbleMat?: THREE.MeshBasicMaterial;
  facingSign?: number;
}

interface AnimatedTorch {
  flameTex: THREE.CanvasTexture;
  light: THREE.PointLight | null;
  phase: number;
  baseIntensity: number;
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
 * 构建真实 3D 哥特尖拱门廊（带中空尖拱洞口的挤压石块，彻底告别平直方块墙体）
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

  // 直接绘制倒 U 哥特尖拱单轮廓，避免 hole 与 y=0 底边共线产生地面 Z-fighting 薄片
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
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 2,
    curveSegments: 12,
  });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

/**
 * 悬浮在每个项目水晶神龛上方的统一深海星辉玻璃名牌（避免大片白块遮挡场景）
 */
function createShrineLabelTexture(title: string, accentHex: string): THREE.CanvasTexture {
  return createUnifiedWorldTagTexture(title, accentHex, 'starlight');
}

/**
 * 蓝色星原（Azur Promilia）晴空星穹纹理（清澈苍蓝天顶 -> 粉金地平线云霞）
 */
function createTwilightSkyTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, '#1e78d6');
    grad.addColorStop(0.3, '#57b5f8');
    grad.addColorStop(0.56, '#a9e1ff');
    grad.addColorStop(0.72, '#e4f6ff');
    grad.addColorStop(0.84, '#fff2d8');
    grad.addColorStop(1.0, '#74c6e8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildPalaceWorld(scene: THREE.Scene): PalaceWorld {
  const root = new THREE.Group();
  scene.add(root);

  const floorMeshes: THREE.Object3D[] = [];
  const clickableExhibits: THREE.Object3D[] = [];
  const exhibitVisuals: AnimatedExhibitVisual[] = [];
  const torches: AnimatedTorch[] = [];
  const shadowCasters: THREE.Mesh[] = [];
  const shadowLights: THREE.Light[] = [];
  const disposables: Array<{ dispose: () => void }> = [];

  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const texLoader = new THREE.TextureLoader();

  const skyCloudGroups: Array<{ group: THREE.Group; speed: number }> = [];

  // --- 蓝色星原晴空穹顶 + 漂浮蓬松白云 + 远景白金浮空圣塔 ---
  const skyTex = track(createTwilightSkyTexture());
  const skyDome = new THREE.Mesh(
    track(new THREE.SphereGeometry(125, 24, 16)),
    track(new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })),
  );
  root.add(skyDome);

  // 动漫晴空积云团
  const cloudMat = track(
    new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.9,
      fog: false,
    }),
  );
  for (const c of [
    { x: -38, y: 24, z: -64, s: 1.5, speed: 0.28 },
    { x: -10, y: 29, z: -76, s: 1.85, speed: 0.22 },
    { x: 24, y: 26, z: -68, s: 1.6, speed: 0.25 },
    { x: 46, y: 21, z: -58, s: 1.35, speed: 0.3 },
  ]) {
    const cg = new THREE.Group();
    cg.position.set(c.x, c.y, c.z);
    for (const puff of [
      { ox: 0, oy: 0, r: 5.2 },
      { ox: -4.2, oy: -0.9, r: 3.8 },
      { ox: 4.5, oy: -0.7, r: 4.1 },
      { ox: 1.4, oy: 1.8, r: 3.4 },
    ]) {
      const m = new THREE.Mesh(track(new THREE.SphereGeometry(puff.r * c.s, 12, 10)), cloudMat);
      m.scale.set(1.25, 0.56, 0.72);
      m.position.set(puff.ox * c.s, puff.oy * c.s, 0);
      cg.add(m);
    }
    root.add(cg);
    skyCloudGroups.push({ group: cg, speed: c.speed });
  }

  // 远景苍蓝白玉浮空尖塔
  const spireMat = track(
    new THREE.MeshStandardMaterial({
      color: '#e8f3ff',
      roughness: 0.55,
      emissive: new THREE.Color('#7ec8ff'),
      emissiveIntensity: 0.22,
    }),
  );
  const spireRoofMat = track(
    new THREE.MeshStandardMaterial({
      color: '#3b9be8',
      roughness: 0.4,
      metalness: 0.15,
    }),
  );
  const spireSpecs = [
    { x: -26, z: -50, h: 34, r: 3.4 },
    { x: -13, z: -58, h: 42, r: 4.0 },
    { x: 14, z: -56, h: 40, r: 3.8 },
    { x: 28, z: -48, h: 32, r: 3.2 },
    { x: 0, z: -66, h: 50, r: 4.6 },
  ];
  for (const sp of spireSpecs) {
    const tower = new THREE.Mesh(track(new THREE.CylinderGeometry(sp.r * 0.55, sp.r, sp.h * 0.65, 8)), spireMat);
    tower.position.set(sp.x, sp.h * 0.2, sp.z);
    root.add(tower);

    const roof = new THREE.Mesh(track(new THREE.ConeGeometry(sp.r * 0.72, sp.h * 0.45, 8)), spireRoofMat);
    roof.position.set(sp.x, sp.h * 0.74, sp.z);
    root.add(roof);
  }

  // --- 明媚阳光 + 天青环境光（蓝色星原晴空主照明）---
  const hemiLight = new THREE.HemisphereLight('#d4f0ff', '#d8e6d0', 1.62);
  root.add(hemiLight);

  const goldenSunKey = new THREE.DirectionalLight('#fff5de', 2.2);
  goldenSunKey.position.set(22, 28, -12);
  goldenSunKey.castShadow = true;
  goldenSunKey.shadow.mapSize.set(2048, 2048);
  goldenSunKey.shadow.camera.near = 2;
  goldenSunKey.shadow.camera.far = 85;
  goldenSunKey.shadow.camera.left = -26;
  goldenSunKey.shadow.camera.right = 26;
  goldenSunKey.shadow.camera.top = 30;
  goldenSunKey.shadow.camera.bottom = -30;
  goldenSunKey.shadow.bias = -0.0005;
  root.add(goldenSunKey);
  shadowLights.push(goldenSunKey);

  const twilightRimLight = new THREE.DirectionalLight('#9adfff', 1.05);
  twilightRimLight.position.set(-18, 14, 18);
  root.add(twilightRimLight);

  // --- 高清动漫手绘无缝环境贴图（与高精二次元角色立绘统一画风）---
  const floorMap = track(loadEnvTexture(texLoader, './art/env/palace-floor.jpg', 5, 6.5));
  const daisFloorMap = track(loadEnvTexture(texLoader, './art/env/palace-floor.jpg', 2.4, 1.5));
  const wallLongMap = track(loadEnvTexture(texLoader, './art/env/palace-wall.jpg', 8, 1.5));
  const wallShortMap = track(loadEnvTexture(texLoader, './art/env/palace-wall.jpg', 4, 1.2));
  const archWallMap = track(loadEnvTexture(texLoader, './art/env/palace-wall.jpg', 0.16, 0.16));
  const carpetMainTex = track(loadEnvTexture(texLoader, './art/env/palace-carpet.jpg', 1, 2.2));
  const carpetSideTex = track(loadEnvTexture(texLoader, './art/env/palace-carpet.jpg', 1, 1.6));

  // 保留轻量动效/辅助纹理
  const bookshelfTex = track(createBookshelfTexture());
  const waterTex = track(createWaterTexture(3, 3));
  const moatWaterTex = track(createWaterTexture(10, 12));
  const shadowBlobTex = track(createShadowBlobTexture());

  // Bespoke Nano Banana generated textures
  const roseWindowTex = track(texLoader.load('./art/rose-window.jpg'));
  roseWindowTex.colorSpace = THREE.SRGBColorSpace;

  const archivistSpriteTex = track(loadAnimeNpcTexture(texLoader, './art/archivist.png?v=6'));

  // --- 碧蓝晴空环岛水面与白玉基台 ---
  const moatMat = track(
    new THREE.MeshStandardMaterial({
      map: moatWaterTex,
      color: '#88e6ff',
      emissive: new THREE.Color('#3abae8'),
      emissiveIntensity: 0.45,
      roughness: 0.18,
      metalness: 0.1,
    }),
  );
  const moatPlane = new THREE.Mesh(track(new THREE.PlaneGeometry(160, 160)), moatMat);
  moatPlane.rotation.x = -Math.PI / 2;
  moatPlane.position.set(0, -1.25, -4);
  root.add(moatPlane);

  const carvedStoneMat = track(
    new THREE.MeshStandardMaterial({
      map: wallShortMap,
      color: '#fdfbf7',
      roughness: 0.62,
      metalness: 0.04,
    }),
  );
  const foundationSlab = new THREE.Mesh(track(new THREE.BoxGeometry(34.6, 1.4, 44.6)), carvedStoneMat);
  foundationSlab.position.set(0, -0.71, -2.5);
  foundationSlab.receiveShadow = true;
  root.add(foundationSlab);

  // --- 星辉白玉大理石主广场地板（压低一点亮度避免阳光直射过曝）---
  const mainFloorMat = track(
    new THREE.MeshStandardMaterial({
      map: floorMap,
      color: '#f2eee4',
      roughness: 0.62,
      metalness: 0.04,
    }),
  );
  const mainFloor = new THREE.Mesh(track(new THREE.PlaneGeometry(33, 43)), mainFloorMat);
  mainFloor.rotation.x = -Math.PI / 2;
  mainFloor.position.set(0, 0, -2.5);
  mainFloor.receiveShadow = true;
  root.add(mainFloor);
  floorMeshes.push(mainFloor);

  // --- 皇家星海蓝香槟金织锦地毯 ---
  const carpetMat = track(
    new THREE.MeshStandardMaterial({
      map: carpetMainTex,
      roughness: 0.84,
      metalness: 0.06,
    }),
  );
  const centerCarpetSouth = new THREE.Mesh(track(new THREE.PlaneGeometry(3.8, 11.5)), carpetMat);
  centerCarpetSouth.rotation.x = -Math.PI / 2;
  centerCarpetSouth.position.set(0, 0.015, 11.7);
  centerCarpetSouth.receiveShadow = true;
  root.add(centerCarpetSouth);

  const centerCarpetNorth = new THREE.Mesh(track(new THREE.PlaneGeometry(3.8, 7.8)), carpetMat);
  centerCarpetNorth.rotation.x = -Math.PI / 2;
  centerCarpetNorth.position.set(0, 0.015, -8.8);
  centerCarpetNorth.receiveShadow = true;
  root.add(centerCarpetNorth);

  const sideCarpetMat = track(
    new THREE.MeshStandardMaterial({
      map: carpetSideTex,
      roughness: 0.84,
      metalness: 0.06,
    }),
  );
  for (const sideX of [-9.3, 9.3]) {
    const galleryRunner = new THREE.Mesh(track(new THREE.PlaneGeometry(2.6, 17.5)), sideCarpetMat);
    galleryRunner.rotation.x = -Math.PI / 2;
    galleryRunner.position.set(sideX, 0.014, 0.5);
    galleryRunner.receiveShadow = true;
    root.add(galleryRunner);
  }

  // --- Elevated Northern Royal Dais & Steps ---
  const daisMat = track(
    new THREE.MeshStandardMaterial({
      map: daisFloorMap,
      color: '#fffef9',
      roughness: 0.56,
      metalness: 0.06,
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

  const daisCarpet = new THREE.Mesh(track(new THREE.PlaneGeometry(4.4, 7.6)), sideCarpetMat);
  daisCarpet.rotation.x = -Math.PI / 2;
  daisCarpet.position.set(0, DAIS_SPEC.height + 0.018, -18.5);
  daisCarpet.receiveShadow = true;
  root.add(daisCarpet);

  // 洁净白玉台阶与基座材质（使用 1x1 比例避免在矮门柱/展台基座上砖纹过密）
  const plinthStoneMap = track(loadEnvTexture(texLoader, './art/env/palace-wall.jpg', 1, 1));
  const stepMat = track(
    new THREE.MeshStandardMaterial({
      map: plinthStoneMap,
      color: '#f6f2e9',
      roughness: 0.54,
      metalness: 0.06,
    }),
  );
  const stepCount = 5;
  const stepDepth = (DAIS_SPEC.startZ - DAIS_SPEC.topZ) / stepCount;
  const stepHeight = DAIS_SPEC.height / stepCount;
  for (let i = 0; i < stepCount; i++) {
    const h = stepHeight * (i + 1);
    const stepMesh = new THREE.Mesh(
      track(new THREE.BoxGeometry(DAIS_SPEC.stairHalfWidth * 2, h, stepDepth + 0.05)),
      stepMat,
    );
    stepMesh.position.set(0, h / 2, DAIS_SPEC.startZ - stepDepth * (i + 0.5));
    stepMesh.receiveShadow = true;
    stepMesh.castShadow = true;
    root.add(stepMesh);
    floorMeshes.push(stepMesh);
  }

  const goldMat = track(
    new THREE.MeshStandardMaterial({
      color: '#eab954',
      roughness: 0.28,
      metalness: 0.78,
    }),
  );
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(track(new THREE.BoxGeometry(4.0, 1.05, 0.55)), stepMat);
    rail.position.set(side * 5.35, 0.525, DAIS_SPEC.topZ + 0.25);
    rail.castShadow = true;
    rail.receiveShadow = true;
    root.add(rail);
    shadowCasters.push(rail);

    const finial = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.34, 0)), goldMat);
    finial.position.set(side * 3.45, 1.4, DAIS_SPEC.topZ + 0.25);
    root.add(finial);
  }

  // --- 晴空开放式星光拱门（带手绘白玉石纹，不再纯色发素）---
  const archStoneMat = track(
    new THREE.MeshStandardMaterial({
      map: archWallMap,
      color: '#fbf9f4',
      roughness: 0.58,
      metalness: 0.05,
    }),
  );

  // 1. 两侧外廊高拱，中庭完全敞亮迎向蓝天白云
  const sideBayArchGeo = track(createGothicArchGeometry(7.2, 9.2, 0.75, 5.6, 7.6));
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

  // 2. 蓝色星原风翠绿花坛绿带与繁花点缀（环绕中庭外廊）
  const grassBedMat = track(
    new THREE.MeshStandardMaterial({
      color: '#5ec76f',
      roughness: 0.9,
    }),
  );
  const bloomColors = ['#ffe066', '#ff9ec4', '#7ce4ff', '#ffffff'];
  for (const bed of [
    { x: -14.2, z: 6.4, w: 2.0, d: 5.2 },
    { x: -14.2, z: -1.4, w: 2.0, d: 5.2 },
    { x: 14.2, z: 6.4, w: 2.0, d: 5.2 },
    { x: 14.2, z: -1.4, w: 2.0, d: 5.2 },
  ]) {
    const planter = new THREE.Mesh(track(new THREE.BoxGeometry(bed.w, 0.28, bed.d)), grassBedMat);
    planter.position.set(bed.x, 0.14, bed.z);
    planter.receiveShadow = true;
    root.add(planter);

    for (let i = 0; i < 6; i++) {
      const fl = new THREE.Mesh(
        track(new THREE.OctahedronGeometry(0.16, 0)),
        track(
          new THREE.MeshStandardMaterial({
            color: bloomColors[i % bloomColors.length],
            emissive: new THREE.Color(bloomColors[i % bloomColors.length]),
            emissiveIntensity: 0.25,
          }),
        ),
      );
      fl.position.set(
        bed.x + ((i % 2 === 0 ? -0.45 : 0.45)),
        0.38,
        bed.z - 2.0 + i * 0.8,
      );
      root.add(fl);
    }
  }

  // 3. Northern Grand Cathedral Apse: Open Gothic Triple-Arch Vista + Massive Stained-Glass Rose Window!
  const northCenterArchGeo = track(createGothicArchGeometry(15.6, 14.5, 1.1, 10.8, 12.0));
  const northCenterArch = new THREE.Mesh(northCenterArchGeo, archStoneMat);
  northCenterArch.position.set(0, 0, -23.5);
  northCenterArch.receiveShadow = true;
  root.add(northCenterArch);

  // Massive glowing Gothic Rose Window hovering in the upper apse arch
  const roseMesh = new THREE.Mesh(
    track(new THREE.CircleGeometry(4.45, 36)),
    track(new THREE.MeshBasicMaterial({ map: roseWindowTex })),
  );
  roseMesh.position.set(0, 8.3, -23.15);
  root.add(roseMesh);

  // Golden circular stone molding ring framing the Rose Window
  const roseRing = new THREE.Mesh(track(new THREE.TorusGeometry(4.55, 0.24, 10, 36)), goldMat);
  roseRing.position.set(0, 8.3, -23.08);
  root.add(roseRing);

  // Warm dramatic god-ray sunbeam pouring diagonally from the Rose Window onto the Royal Dais!
  const roseBeam = new THREE.Mesh(
    track(new THREE.PlaneGeometry(8.2, 16.5)),
    track(
      new THREE.MeshBasicMaterial({
        color: '#ffe6a8',
        transparent: true,
        opacity: 0.13,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    ),
  );
  roseBeam.position.set(0, 4.6, -17.4);
  roseBeam.rotation.x = -0.88;
  root.add(roseBeam);

  // Side wing north walls with Gothic lancet openings
  const wingArchGeo = track(createGothicArchGeometry(9.2, 9.8, 1.0, 4.8, 7.6));
  for (const side of [-1, 1]) {
    const wingNorth = new THREE.Mesh(wingArchGeo, archStoneMat);
    wingNorth.position.set(side * 12.2, 0, -23.5);
    root.add(wingNorth);
  }

  // West & East outer walls with hand-painted ivory stone wall texture
  const wallLongMat = track(
    new THREE.MeshStandardMaterial({
      map: wallLongMap,
      color: '#fffdf9',
      roughness: 0.64,
      metalness: 0.04,
    }),
  );
  const westWall = new THREE.Mesh(track(new THREE.BoxGeometry(0.9, 9.2, 43.2)), wallLongMat);
  westWall.position.set(-16.2, 4.6, -2.5);
  westWall.receiveShadow = true;
  root.add(westWall);

  const eastWall = new THREE.Mesh(track(new THREE.BoxGeometry(0.9, 9.2, 43.2)), wallLongMat);
  eastWall.position.set(16.2, 4.6, -2.5);
  eastWall.receiveShadow = true;
  root.add(eastWall);

  // Low Southern Courtyard Parapet & Twin Entrance Gate Towers
  for (const side of [-1, 1]) {
    const southWing = new THREE.Mesh(track(new THREE.BoxGeometry(11.6, 1.5, 0.85)), carvedStoneMat);
    southWing.position.set(side * 10.4, 0.75, 18.2);
    southWing.receiveShadow = true;
    root.add(southWing);

    const gatePost = new THREE.Mesh(track(new THREE.BoxGeometry(1.3, 3.1, 1.3)), stepMat);
    gatePost.position.set(side * 4.6, 1.55, 18.2);
    gatePost.castShadow = true;
    root.add(gatePost);
  }

  // Divider piers between Royal Dais and NW / NE alcoves
  for (const side of [-1, 1]) {
    const divider = new THREE.Mesh(track(new THREE.BoxGeometry(0.7, 6.2, 9.2)), carvedStoneMat);
    divider.position.set(side * 7.45, 3.1, -18.7);
    divider.castShadow = true;
    divider.receiveShadow = true;
    root.add(divider);
    shadowCasters.push(divider);
  }

  // --- 白玉金环柱廊（替换低清像素柱贴图）---
  const pillarMat = track(
    new THREE.MeshStandardMaterial({
      map: wallShortMap,
      color: '#faf7f0',
      roughness: 0.5,
      metalness: 0.06,
    }),
  );
  const pillarGeo = track(new THREE.CylinderGeometry(0.56, 0.64, 8.6, 16));
  const plinthGeo = track(new THREE.BoxGeometry(1.56, 0.48, 1.56));
  const capRingGeo = track(new THREE.TorusGeometry(0.62, 0.07, 8, 24));
  for (const spec of PILLARS) {
    const shaft = new THREE.Mesh(pillarGeo, pillarMat);
    shaft.position.set(spec.x, 4.5, spec.z);
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    root.add(shaft);
    shadowCasters.push(shaft);

    const base = new THREE.Mesh(plinthGeo, stepMat);
    base.position.set(spec.x, 0.24, spec.z);
    base.receiveShadow = true;
    root.add(base);

    const ringBot = new THREE.Mesh(capRingGeo, goldMat);
    ringBot.rotation.x = Math.PI / 2;
    ringBot.position.set(spec.x, 0.62, spec.z);
    root.add(ringBot);

    const ringTop = new THREE.Mesh(capRingGeo, goldMat);
    ringTop.rotation.x = Math.PI / 2;
    ringTop.position.set(spec.x, 8.5, spec.z);
    root.add(ringTop);
  }

  // --- 白金星辉灯柱（替代风格割裂的暗黑写实铁甲雕像，与晴空星原圣殿完全统一）---
  const lanternCoreMat = track(
    new THREE.MeshStandardMaterial({
      color: '#a8ecff',
      emissive: new THREE.Color('#5ad4ff'),
      emissiveIntensity: 1.25,
      roughness: 0.15,
      metalness: 0.1,
    }),
  );
  const statuePositions = [
    { x: -4.8, z: 14.2, y: 0 },
    { x: 4.8, z: 14.2, y: 0 },
    { x: -5.2, z: -14.2, y: DAIS_SPEC.height },
    { x: 5.2, z: -14.2, y: DAIS_SPEC.height },
  ];
  for (const st of statuePositions) {
    const obg = new THREE.Group();
    obg.position.set(st.x, st.y, st.z);
    root.add(obg);

    const baseA = new THREE.Mesh(track(new THREE.CylinderGeometry(0.76, 0.88, 0.42, 8)), stepMat);
    baseA.position.y = 0.21;
    baseA.castShadow = true;
    baseA.receiveShadow = true;
    obg.add(baseA);

    const baseRim = new THREE.Mesh(track(new THREE.TorusGeometry(0.68, 0.055, 8, 24)), goldMat);
    baseRim.rotation.x = Math.PI / 2;
    baseRim.position.y = 0.44;
    obg.add(baseRim);

    const shaft = new THREE.Mesh(track(new THREE.CylinderGeometry(0.28, 0.44, 2.25, 8)), pillarMat);
    shaft.position.y = 1.54;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    obg.add(shaft);

    const crownTray = new THREE.Mesh(track(new THREE.CylinderGeometry(0.56, 0.34, 0.24, 8)), goldMat);
    crownTray.position.y = 2.74;
    obg.add(crownTray);

    const crystal = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.42, 0)), lanternCoreMat);
    crystal.scale.set(0.75, 1.45, 0.75);
    crystal.position.y = 3.48;
    obg.add(crystal);

    const haloRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.68, 0.04, 8, 28)), goldMat);
    haloRing.position.y = 3.48;
    haloRing.rotation.x = Math.PI * 0.35;
    haloRing.rotation.y = st.x < 0 ? 0.35 : -0.35;
    obg.add(haloRing);
  }

  // --- Side Stained Glass Lancets + Warm Sunbeams ---
  const stainedBlueTex = track(createStainedGlassTexture('#48c6ff'));
  const stainedVioletTex = track(createStainedGlassTexture('#b482ff'));
  for (const wz of [3.4, -2.6, -13.5]) {
    for (const side of [-1, 1]) {
      const pane = new THREE.Mesh(
        track(new THREE.PlaneGeometry(2.0, 4.4)),
        track(new THREE.MeshBasicMaterial({ map: side === -1 ? stainedVioletTex : stainedBlueTex })),
      );
      pane.position.set(side * 15.68, 5.2, wz);
      pane.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
      root.add(pane);

      const beam = new THREE.Mesh(
        track(new THREE.PlaneGeometry(2.0, 11.5)),
        track(
          new THREE.MeshBasicMaterial({
            color: '#ffe5a8',
            transparent: true,
            opacity: 0.1,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            side: THREE.DoubleSide,
          }),
        ),
      );
      beam.position.set(side * 12.2, 2.8, wz);
      beam.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
      beam.rotation.x = -0.82;
      root.add(beam);
    }
  }

  // --- 柔和明亮的星辉庭院盆栽绿植（替换黑锯齿像素柏树）---
  const planterPotMat = track(
    new THREE.MeshStandardMaterial({ color: '#f3eee4', roughness: 0.55, metalness: 0.06 }),
  );
  const foliageLightMat = track(
    new THREE.MeshStandardMaterial({
      color: '#7cd984',
      emissive: new THREE.Color('#3ca35a'),
      emissiveIntensity: 0.22,
      roughness: 0.85,
    }),
  );
  const foliageMidMat = track(
    new THREE.MeshStandardMaterial({
      color: '#57ba6d',
      emissive: new THREE.Color('#277842'),
      emissiveIntensity: 0.18,
      roughness: 0.88,
    }),
  );
  for (const t of [
    { x: -13.6, z: 15.2 },
    { x: 13.6, z: 15.2 },
    { x: -13.6, z: 10.6 },
    { x: 13.6, z: 10.6 },
  ]) {
    const pg = new THREE.Group();
    pg.position.set(t.x, 0, t.z);
    const pot = new THREE.Mesh(track(new THREE.CylinderGeometry(0.68, 0.52, 0.82, 10)), planterPotMat);
    pot.position.y = 0.41;
    pot.castShadow = true;
    pg.add(pot);
    const potRim = new THREE.Mesh(track(new THREE.TorusGeometry(0.68, 0.05, 8, 20)), goldMat);
    potRim.rotation.x = Math.PI / 2;
    potRim.position.y = 0.8;
    pg.add(potRim);
    const bush1 = new THREE.Mesh(track(new THREE.DodecahedronGeometry(0.82, 1)), foliageMidMat);
    bush1.position.set(0, 1.38, 0);
    bush1.castShadow = true;
    pg.add(bush1);
    const bush2 = new THREE.Mesh(track(new THREE.DodecahedronGeometry(0.58, 1)), foliageLightMat);
    bush2.position.set(0.2, 2.02, 0.1);
    pg.add(bush2);
    root.add(pg);
  }

  const bannerGoldTex = track(createBannerTexture('#f5ca60'));
  const bannerCyanTex = track(createBannerTexture('#52d4ff'));
  const bannerGeo = track(new THREE.PlaneGeometry(1.6, 3.4));
  for (const b of [
    { x: -6.4, y: 5.5, z: -22.8, rotY: 0, tex: bannerGoldTex },
    { x: 6.4, y: 5.5, z: -22.8, rotY: 0, tex: bannerGoldTex },
    { x: -15.68, y: 5.2, z: 12.6, rotY: Math.PI / 2, tex: bannerCyanTex },
    { x: 15.68, y: 5.2, z: 12.6, rotY: -Math.PI / 2, tex: bannerCyanTex },
  ]) {
    const mesh = new THREE.Mesh(
      bannerGeo,
      track(
        new THREE.MeshStandardMaterial({
          map: b.tex,
          alphaTest: 0.4,
          roughness: 0.85,
          side: THREE.DoubleSide,
        }),
      ),
    );
    mesh.position.set(b.x, b.y, b.z);
    mesh.rotation.y = b.rotY;
    root.add(mesh);
  }

  // --- 西北星辉书廊（柔和暖米白镶金书柜，替换黑沉沉低清像素书架）---
  const shelfFrameMat = track(
    new THREE.MeshStandardMaterial({ color: '#ece5d6', roughness: 0.62, metalness: 0.06 }),
  );
  const shelfBackMat = track(
    new THREE.MeshStandardMaterial({
      map: bookshelfTex,
      color: '#e8dfd0',
      emissive: new THREE.Color('#4a3c2e'),
      emissiveIntensity: 0.35,
      roughness: 0.8,
    }),
  );
  for (const bx of [-13.8, -11.4, -9.0]) {
    const sg = new THREE.Group();
    sg.position.set(bx, 0, -18.5);
    const outer = new THREE.Mesh(track(new THREE.BoxGeometry(2.15, 4.35, 0.86)), shelfFrameMat);
    outer.position.y = 2.18;
    outer.castShadow = true;
    sg.add(outer);
    const face = new THREE.Mesh(track(new THREE.PlaneGeometry(1.86, 3.85)), shelfBackMat);
    face.position.set(0, 2.2, 0.44);
    sg.add(face);
    const topCap = new THREE.Mesh(track(new THREE.BoxGeometry(2.26, 0.16, 0.96)), goldMat);
    topCap.position.y = 4.4;
    sg.add(topCap);
    root.add(sg);
    shadowCasters.push(outer);
  }

  for (const wx of [9.4, 14.2]) {
    const obelisk = new THREE.Mesh(track(new THREE.BoxGeometry(1.0, 4.0, 1.0)), stepMat);
    obelisk.position.set(wx, 2.0, -18.5);
    obelisk.castShadow = true;
    root.add(obelisk);
    shadowCasters.push(obelisk);

    const orb = new THREE.Mesh(
      track(new THREE.OctahedronGeometry(0.38, 0)),
      track(new THREE.MeshBasicMaterial({ color: '#7be4ff' })),
    );
    orb.position.set(wx, 4.55, -18.5);
    root.add(orb);
  }

  // --- Central Turquoise Crystal Fountain + Suspended Grand Golden Astrolabe Chandelier! ---
  const fountainGroup = new THREE.Group();
  fountainGroup.position.set(FOUNTAIN_SPEC.x, 0, FOUNTAIN_SPEC.z);
  root.add(fountainGroup);

  const basinOuter = new THREE.Mesh(
    track(new THREE.BoxGeometry(FOUNTAIN_SPEC.halfSize * 2, 0.82, FOUNTAIN_SPEC.halfSize * 2)),
    stepMat,
  );
  basinOuter.position.y = 0.41;
  basinOuter.castShadow = true;
  basinOuter.receiveShadow = true;
  fountainGroup.add(basinOuter);
  shadowCasters.push(basinOuter);

  const waterMat = track(
    new THREE.MeshStandardMaterial({
      map: waterTex,
      emissive: new THREE.Color('#1a85a8'),
      emissiveIntensity: 0.48,
      roughness: 0.16,
      metalness: 0.15,
    }),
  );
  const waterSurface = new THREE.Mesh(
    track(new THREE.PlaneGeometry(FOUNTAIN_SPEC.halfSize * 1.72, FOUNTAIN_SPEC.halfSize * 1.72)),
    waterMat,
  );
  waterSurface.rotation.x = -Math.PI / 2;
  waterSurface.position.y = 0.84;
  fountainGroup.add(waterSurface);

  const fountainSpireBase = new THREE.Mesh(track(new THREE.BoxGeometry(1.15, 1.65, 1.15)), stepMat);
  fountainSpireBase.position.y = 1.15;
  fountainSpireBase.castShadow = true;
  fountainGroup.add(fountainSpireBase);

  const centerCrystal = new THREE.Mesh(
    track(new THREE.OctahedronGeometry(1.05, 0)),
    track(
      new THREE.MeshStandardMaterial({
        color: '#6ce2ff',
        emissive: new THREE.Color('#34b4ff'),
        emissiveIntensity: 1.5,
        roughness: 0.12,
        metalness: 0.2,
      }),
    ),
  );
  centerCrystal.scale.set(0.75, 1.65, 0.75);
  centerCrystal.position.y = 3.35;
  fountainGroup.add(centerCrystal);

  // Counter-rotating golden armillary astrolabe rings orbiting high above the Atrium Crystal!
  const astrolabeRingA = new THREE.Mesh(track(new THREE.TorusGeometry(2.55, 0.08, 8, 40)), goldMat);
  astrolabeRingA.position.y = 6.9;
  fountainGroup.add(astrolabeRingA);

  const astrolabeRingB = new THREE.Mesh(track(new THREE.TorusGeometry(1.95, 0.07, 8, 36)), goldMat);
  astrolabeRingB.position.y = 6.9;
  fountainGroup.add(astrolabeRingB);

  const astrolabeCore = new THREE.Mesh(
    track(new THREE.OctahedronGeometry(0.75, 0)),
    track(
      new THREE.MeshStandardMaterial({
        color: '#b482ff',
        emissive: new THREE.Color('#5ad4ff'),
        emissiveIntensity: 1.7,
      }),
    ),
  );
  astrolabeCore.position.y = 6.9;
  fountainGroup.add(astrolabeCore);

  const atriumLight = new THREE.PointLight('#6ce2ff', 8.5, 18, 1.5);
  atriumLight.position.set(0, 5.2, 0);
  fountainGroup.add(atriumLight);

  // --- Warm Flickering Wall Torches & Iron Sconces ---
  const sconceMat = track(
    new THREE.MeshStandardMaterial({ color: '#453830', roughness: 0.55, metalness: 0.7 }),
  );
  TORCHES.forEach((spec, idx) => {
    const sconce = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.08, 0.65, 6)), sconceMat);
    sconce.position.set(spec.x, spec.y - 0.35, spec.z);
    root.add(sconce);

    const flameTex = track(createTorchFlameSheet());
    flameTex.repeat.set(0.25, 1);
    const flameMesh = new THREE.Mesh(
      track(new THREE.PlaneGeometry(0.95, 0.95)),
      track(
        new THREE.MeshBasicMaterial({
          map: flameTex,
          transparent: true,
          alphaTest: 0.2,
          side: THREE.DoubleSide,
        }),
      ),
    );
    flameMesh.position.set(spec.x, spec.y + 0.32, spec.z);
    root.add(flameMesh);

    let light: THREE.PointLight | null = null;
    if (idx % 2 === 0 || spec.wall === 'north' || spec.wall === 'south') {
      light = new THREE.PointLight('#ffaa4c', 7.5, 15, 1.55);
      light.position.set(
        spec.x + (spec.wall === 'west' ? 0.8 : spec.wall === 'east' ? -0.8 : 0),
        spec.y + 0.45,
        spec.z + (spec.wall === 'north' ? 0.9 : spec.wall === 'south' ? -0.9 : 0),
      );
      root.add(light);
    }

    torches.push({
      flameTex,
      light,
      phase: idx * 1.37,
      baseIntensity: 7.5,
    });
  });

  // --- Interactive Exhibits: Bespoke Sage-Knight NPC, Vision Shrines with Floating Names, Royal Throne ---
  for (const exhibit of PALACE_EXHIBITS) {
    const floorY = getFloorHeightAt(exhibit.x, exhibit.z);
    const group = new THREE.Group();
    group.position.set(exhibit.x, floorY, exhibit.z);
    root.add(group);

    const ringMat = track(
      new THREE.MeshBasicMaterial({
        color: exhibit.accentHex,
        transparent: true,
        opacity: 0.5,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    const ringMesh = new THREE.Mesh(
      track(
        new THREE.RingGeometry(
          exhibit.kind === 'about' ? 1.55 : 1.08,
          exhibit.kind === 'about' ? 1.88 : 1.35,
          28,
        ),
      ),
      ringMat,
    );
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.y = 0.035;
    group.add(ringMesh);

    const beaconLight = new THREE.PointLight(
      exhibit.accentHex,
      exhibit.kind === 'npc' ? 1.4 : 4.4,
      exhibit.kind === 'npc' ? 6.0 : 9.5,
      1.55,
    );
    beaconLight.position.set(0, exhibit.kind === 'npc' ? 0.55 : 2.4, exhibit.kind === 'npc' ? 0.8 : 0);
    group.add(beaconLight);

    if (exhibit.kind === 'npc') {
      const npcShadow = new THREE.Mesh(
        track(new THREE.PlaneGeometry(1.5, 0.85)),
        track(
          new THREE.MeshBasicMaterial({
            map: shadowBlobTex,
            transparent: true,
            depthWrite: false,
          }),
        ),
      );
      npcShadow.rotation.x = -Math.PI / 2;
      npcShadow.position.y = 0.03;
      group.add(npcShadow);

      const npcMesh = new THREE.Mesh(
        track(new THREE.PlaneGeometry(2.58, 2.58)),
        track(
          new THREE.MeshStandardMaterial({
            map: archivistSpriteTex,
            emissiveMap: archivistSpriteTex,
            emissive: new THREE.Color('#ffffff'),
            emissiveIntensity: 0.18,
            alphaTest: 0.4,
            roughness: 0.76,
            metalness: 0.04,
            side: THREE.DoubleSide,
          }),
        ),
      );
      npcMesh.position.y = 1.25;
      npcMesh.rotation.x = -0.1;
      npcMesh.castShadow = true;
      npcMesh.receiveShadow = true;
      npcMesh.userData.exhibitId = exhibit.id;
      group.add(npcMesh);
      shadowCasters.push(npcMesh);
      clickableExhibits.push(npcMesh);

      const npcLabelMesh = new THREE.Mesh(
        track(new THREE.PlaneGeometry(1.85, 0.35)),
        track(
          new THREE.MeshBasicMaterial({
            map: track(createShrineLabelTexture(exhibit.title, exhibit.accentHex)),
            transparent: true,
            depthWrite: false,
          }),
        ),
      );
      npcLabelMesh.position.y = 2.72;
      npcLabelMesh.userData.exhibitId = exhibit.id;
      group.add(npcLabelMesh);
      clickableExhibits.push(npcLabelMesh);

      const bubbleMat = track(
        new THREE.MeshBasicMaterial({
          map: track(createNpcEmoteBubbleTexture('✦ Hi!', exhibit.accentHex)),
          transparent: true,
          opacity: 0,
          depthWrite: false,
        }),
      );
      const bubbleMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(1.15, 0.8)), bubbleMat);
      bubbleMesh.position.set(0.65, 3.35, 0.12);
      group.add(bubbleMesh);

      exhibitVisuals.push({
        exhibit,
        relicMesh: npcMesh,
        ringMesh,
        ringMat,
        beaconLight,
        baseY: 1.25,
        bubbleMesh,
        bubbleMat,
        facingSign: 1,
      });
      continue;
    }

    if (exhibit.kind === 'about') {
      const throneSeat = new THREE.Mesh(track(new THREE.BoxGeometry(2.5, 0.9, 1.6)), stepMat);
      throneSeat.position.set(0, 0.45, -0.3);
      throneSeat.castShadow = true;
      group.add(throneSeat);

      const throneBack = new THREE.Mesh(track(new THREE.BoxGeometry(2.3, 3.4, 0.45)), stepMat);
      throneBack.position.set(0, 1.7, -0.95);
      throneBack.castShadow = true;
      group.add(throneBack);

      const cushion = new THREE.Mesh(
        track(new THREE.BoxGeometry(1.85, 0.25, 1.1)),
        track(new THREE.MeshStandardMaterial({ color: '#1b4e8a', roughness: 0.85 })),
      );
      cushion.position.set(0, 0.98, -0.2);
      group.add(cushion);

      const crownTex = track(createSpectralVisionTexture('crown', exhibit.accentHex));
      const crownMesh = new THREE.Mesh(
        track(new THREE.PlaneGeometry(1.8, 1.8)),
        track(
          new THREE.MeshBasicMaterial({
            map: crownTex,
            transparent: true,
            alphaTest: 0.15,
            side: THREE.DoubleSide,
          }),
        ),
      );
      crownMesh.position.set(0, 2.9, 0.15);
      crownMesh.userData.exhibitId = exhibit.id;
      group.add(crownMesh);
      clickableExhibits.push(crownMesh);
      throneSeat.userData.exhibitId = exhibit.id;
      clickableExhibits.push(throneSeat);

      const labelMesh = new THREE.Mesh(
        track(new THREE.PlaneGeometry(2.45, 0.46)),
        track(
          new THREE.MeshBasicMaterial({
            map: track(createShrineLabelTexture(exhibit.title, exhibit.accentHex)),
            transparent: true,
            depthWrite: false,
          }),
        ),
      );
      labelMesh.position.set(0, 4.05, 0.15);
      group.add(labelMesh);

      exhibitVisuals.push({
        exhibit,
        relicMesh: crownMesh,
        ringMesh,
        ringMat,
        beaconLight,
        baseY: 2.9,
      });
      continue;
    }

    // Ornate Resonance Vision Shrine Pedestal + Floating Nameplate
    const plinthBase = new THREE.Mesh(track(new THREE.BoxGeometry(1.64, 0.3, 1.64)), stepMat);
    plinthBase.position.y = 0.15;
    plinthBase.receiveShadow = true;
    plinthBase.castShadow = true;
    group.add(plinthBase);

    const plinthBody = new THREE.Mesh(track(new THREE.BoxGeometry(1.16, 1.18, 1.16)), stepMat);
    plinthBody.position.y = 0.84;
    plinthBody.receiveShadow = true;
    plinthBody.castShadow = true;
    plinthBody.userData.exhibitId = exhibit.id;
    group.add(plinthBody);
    shadowCasters.push(plinthBody);
    clickableExhibits.push(plinthBody);

    const goldRim = new THREE.Mesh(track(new THREE.BoxGeometry(1.34, 0.14, 1.34)), goldMat);
    goldRim.position.y = 1.44;
    group.add(goldRim);

    const crystalMesh = new THREE.Mesh(
      track(new THREE.OctahedronGeometry(0.56, 0)),
      track(
        new THREE.MeshStandardMaterial({
          color: exhibit.accentHex,
          emissive: new THREE.Color(exhibit.accentHex),
          emissiveIntensity: 1.15,
          transparent: true,
          opacity: 0.38,
          roughness: 0.1,
        }),
      ),
    );
    crystalMesh.scale.set(0.85, 1.4, 0.85);
    crystalMesh.position.y = 2.48;
    group.add(crystalMesh);

    const visionTex = track(createSpectralVisionTexture(exhibit.icon, exhibit.accentHex));
    const relicMesh = new THREE.Mesh(
      track(new THREE.PlaneGeometry(1.65, 1.65)),
      track(
        new THREE.MeshBasicMaterial({
          map: visionTex,
          transparent: true,
          alphaTest: 0.12,
          side: THREE.DoubleSide,
        }),
      ),
    );
    relicMesh.position.y = 2.52;
    relicMesh.rotation.x = -0.12;
    relicMesh.userData.exhibitId = exhibit.id;
    group.add(relicMesh);
    clickableExhibits.push(relicMesh);

    // 精致清爽的世界名牌（收窄比例，避免满屏白牌互相遮挡）
    const labelTex = track(createShrineLabelTexture(exhibit.title, exhibit.accentHex));
    const labelMesh = new THREE.Mesh(
      track(new THREE.PlaneGeometry(2.2, 0.41)),
      track(
        new THREE.MeshBasicMaterial({
          map: labelTex,
          transparent: true,
          depthWrite: false,
        }),
      ),
    );
    labelMesh.position.y = 3.55;
    labelMesh.userData.exhibitId = exhibit.id;
    group.add(labelMesh);
    clickableExhibits.push(labelMesh);

    if (exhibit.tapestryWall) {
      const tapestryTex = track(createTapestryTexture(exhibit.icon, exhibit.accentHex));
      const tapestryMesh = new THREE.Mesh(
        track(new THREE.PlaneGeometry(3.0, 2.25)),
        track(
          new THREE.MeshStandardMaterial({
            map: tapestryTex,
            roughness: 0.72,
            metalness: 0.1,
          }),
        ),
      );
      const isWest = exhibit.tapestryWall === 'west';
      tapestryMesh.position.set(isWest ? -15.68 : 15.68, 3.25, exhibit.z);
      tapestryMesh.rotation.y = isWest ? Math.PI / 2 : -Math.PI / 2;
      tapestryMesh.userData.exhibitId = exhibit.id;
      root.add(tapestryMesh);
      clickableExhibits.push(tapestryMesh);
    }

    exhibitVisuals.push({
      exhibit,
      relicMesh,
      crystalMesh,
      ringMesh,
      ringMat,
      beaconLight,
      baseY: 2.52,
    });
  }

  // --- Drifting Golden-Sapphire Mana Motes & Fountain Sparks ---
  const dustCount = 150;
  const dustPositions = new Float32Array(dustCount * 3);
  const dustPhases = new Float32Array(dustCount);
  for (let i = 0; i < dustCount; i++) {
    const s1 = Math.sin(i * 12.9898) * 43758.5453;
    const s2 = Math.sin(i * 78.233) * 24634.6345;
    const s3 = Math.sin(i * 39.425) * 19384.2341;
    const r1 = s1 - Math.floor(s1);
    const r2 = s2 - Math.floor(s2);
    const r3 = s3 - Math.floor(s3);
    dustPositions[i * 3] = (r1 - 0.5) * 29;
    dustPositions[i * 3 + 1] = 0.6 + r2 * 8.2;
    dustPositions[i * 3 + 2] = -21 + r3 * 38;
    dustPhases[i] = r1 * Math.PI * 2;
  }
  const dustGeo = track(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  root.add(
    new THREE.Points(
      dustGeo,
      track(
        new THREE.PointsMaterial({
          color: '#ffe8b0',
          size: 0.16,
          transparent: true,
          opacity: 0.72,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      ),
    ),
  );

  const sparkCount = 32;
  const sparkPositions = new Float32Array(sparkCount * 3);
  for (let i = 0; i < sparkCount; i++) {
    const angle = (i / sparkCount) * Math.PI * 2;
    const r = 0.4 + (i % 4) * 0.35;
    sparkPositions[i * 3] = FOUNTAIN_SPEC.x + Math.cos(angle) * r;
    sparkPositions[i * 3 + 1] = 0.9 + (i / sparkCount) * 5.8;
    sparkPositions[i * 3 + 2] = FOUNTAIN_SPEC.z + Math.sin(angle) * r;
  }
  const sparkGeo = track(new THREE.BufferGeometry());
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPositions, 3));
  root.add(
    new THREE.Points(
      sparkGeo,
      track(
        new THREE.PointsMaterial({
          color: '#9cf2ff',
          size: 0.18,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      ),
    ),
  );

  const update = (
    dt: number,
    elapsed: number,
    nearestExhibitId: string | null,
    discoveredIds: ReadonlySet<string>,
    playerPos?: THREE.Vector3,
    hoveredExhibitId?: string | null,
  ): void => {
    for (const cl of skyCloudGroups) {
      cl.group.position.x += dt * cl.speed;
      if (cl.group.position.x > 64) {
        cl.group.position.x = -64;
      }
    }

    for (const torch of torches) {
      const frame = Math.floor((elapsed * 9 + torch.phase) % 4);
      torch.flameTex.offset.x = frame * 0.25;
      if (torch.light) {
        torch.light.intensity =
          torch.baseIntensity +
          Math.sin(elapsed * 11.3 + torch.phase) * 0.55 +
          Math.cos(elapsed * 17.1 + torch.phase * 2) * 0.25;
      }
    }

    waterTex.offset.x = (elapsed * 0.11) % 1;
    waterTex.offset.y = (elapsed * 0.07) % 1;
    moatWaterTex.offset.x = (elapsed * 0.03) % 1;
    moatWaterTex.offset.y = (elapsed * 0.02) % 1;

    // Animate central crystal & counter-rotating golden astrolabe rings
    centerCrystal.rotation.y = elapsed * 0.55;
    centerCrystal.position.y = 3.35 + Math.sin(elapsed * 1.9) * 0.16;
    astrolabeRingA.rotation.x = Math.PI * 0.38 + Math.sin(elapsed * 0.4) * 0.2;
    astrolabeRingA.rotation.y = elapsed * 0.45;
    astrolabeRingB.rotation.x = -Math.PI * 0.32;
    astrolabeRingB.rotation.z = elapsed * 0.65;
    astrolabeCore.rotation.y = -elapsed * 0.9;
    atriumLight.intensity = 7.8 + Math.sin(elapsed * 2.4) * 0.9;

    for (const item of exhibitVisuals) {
      const isNear = item.exhibit.id === nearestExhibitId;
      const isHover = item.exhibit.id === hoveredExhibitId;
      const isDiscovered = discoveredIds.has(item.exhibit.id);
      if (item.exhibit.kind === 'npc') {
        const breath = Math.sin(elapsed * 2.4);
        item.relicMesh.position.y = item.baseY + breath * 0.028;
        // 柔软呼吸缩放 + 朝向靠近的玩家自然转身
        const distToPlayer = playerPos
          ? Math.hypot(playerPos.x - item.exhibit.x, playerPos.z - item.exhibit.z)
          : 99;
        const desiredSign = playerPos && distToPlayer < 7.0 ? (playerPos.x < item.exhibit.x ? -1 : 1) : 1;
        item.facingSign = (item.facingSign ?? 1) + (desiredSign - (item.facingSign ?? 1)) * Math.min(1, dt * 8);
        const sx = (item.facingSign >= 0 ? 1 : -1) * (1 - breath * 0.012);
        item.relicMesh.scale.set(sx, 1 + breath * 0.016, 1);

        if (item.bubbleMesh && item.bubbleMat) {
          const showBubble = distToPlayer < 6.2 || isNear || isHover;
          const targetOp = showBubble ? 0.96 : 0;
          item.bubbleMat.opacity += (targetOp - item.bubbleMat.opacity) * Math.min(1, dt * 7);
          item.bubbleMesh.position.y = 3.3 + Math.sin(elapsed * 3.2) * 0.08;
        }
      } else {
        item.relicMesh.position.y = item.baseY + Math.sin(elapsed * 2.1 + item.exhibit.x) * 0.14;
      }
      if (item.crystalMesh) {
        item.crystalMesh.rotation.y = elapsed * (isNear || isHover ? 2.1 : 0.75) + item.exhibit.z;
        item.crystalMesh.position.y = item.relicMesh.position.y - 0.02;
      }

      const pulse = 0.5 + 0.5 * Math.sin(elapsed * (isNear || isHover ? 6.0 : 2.4) + item.exhibit.x);
      const activeGlow = isNear || isHover;
      item.ringMat.opacity = activeGlow
        ? 0.82 + pulse * 0.18
        : isDiscovered
          ? 0.34 + pulse * 0.12
          : 0.48 + pulse * 0.2;
      const ringScale = activeGlow ? 1.14 + pulse * 0.08 : 1.0 + pulse * 0.03;
      item.ringMesh.scale.set(ringScale, ringScale, 1);
      if (item.exhibit.kind === 'npc') {
        item.beaconLight.intensity = activeGlow ? 2.4 : 1.3;
      } else {
        item.beaconLight.intensity = activeGlow ? 6.8 + pulse * 1.4 : 4.0 + pulse * 0.5;
      }
    }

    const dustAttr = dustGeo.getAttribute('position');
    if (dustAttr instanceof THREE.BufferAttribute) {
      for (let i = 0; i < dustCount; i++) {
        let py = dustAttr.getY(i) + dt * 0.16;
        if (py > 8.8) py = 0.6;
        const phase = dustPhases[i] ?? 0;
        const pxVal = dustAttr.getX(i) + Math.sin(elapsed * 0.5 + phase) * dt * 0.08;
        dustAttr.setXYZ(i, pxVal, py, dustAttr.getZ(i));
      }
      dustAttr.needsUpdate = true;
    }

    const sparkAttr = sparkGeo.getAttribute('position');
    if (sparkAttr instanceof THREE.BufferAttribute) {
      for (let i = 0; i < sparkCount; i++) {
        let sy = sparkAttr.getY(i) + dt * 1.05;
        if (sy > 6.8) sy = 0.9;
        sparkAttr.setY(i, sy);
      }
      sparkAttr.needsUpdate = true;
    }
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
