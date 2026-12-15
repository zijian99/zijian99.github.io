import * as THREE from 'three';
import {
  createNpcEmoteBubbleTexture,
  createUnifiedWorldTagTexture,
  loadAnimeNpcTexture,
  loadEnvTexture,
} from '../art/npcBubble';
import { createShadowBlobTexture } from '../art/pixelTextures';
import type { PalaceExhibit } from './palaceLayout';
import type { RealmWorld } from './realmTypes';
import {
  MEADOW_EXHIBITS,
  MEADOW_SWING_SPEC,
  MEADOW_TREE_SPEC,
  getMeadowFloorHeightAt,
} from './meadowLayout';

interface AnimatedMeadowExhibit {
  exhibit: PalaceExhibit;
  mesh: THREE.Mesh;
  ringMesh: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  baseY: number;
  isNpc: boolean;
  tagMat?: THREE.MeshBasicMaterial;
  bubbleMesh?: THREE.Mesh;
  bubbleMat?: THREE.MeshBasicMaterial;
  facingSign?: number;
}

interface FlowerWaveEntry {
  x: number;
  y: number;
  z: number;
  rotY: number;
  scaleX: number;
  scaleY: number;
  phase: number;
}

/**
 * 黄金时刻晚霞天空渐变（清透暮蓝 -> 柔薰衣草紫 -> 桃粉云霞 -> 蜂蜜金地平线）
 */
function createGoldenHourSkyTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, '#446eb3');
    grad.addColorStop(0.24, '#7d92c8');
    grad.addColorStop(0.45, '#cfa0b8');
    grad.addColorStop(0.62, '#f5b89c');
    grad.addColorStop(0.76, '#ffd69e');
    grad.addColorStop(0.88, '#ffebc2');
    grad.addColorStop(1.0, '#d8b482');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 柔和晚霞落日太阳光晕贴图（挂在老树背后远空，营造温柔逆光电影感）
 */
function createSunGlowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 8, 128, 128, 124);
    grad.addColorStop(0.0, 'rgba(255, 252, 235, 1)');
    grad.addColorStop(0.18, 'rgba(255, 232, 178, 0.92)');
    grad.addColorStop(0.45, 'rgba(255, 188, 124, 0.42)');
    grad.addColorStop(0.78, 'rgba(255, 160, 108, 0.12)');
    grad.addColorStop(1.0, 'rgba(255, 160, 108, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 512x512 黄金时刻水彩树叶簇（暖阳染金叶梢 + 柔和森林绿影，无生硬黑边）
 */
function createSunlitLeafClusterTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 512, 512);
    const drawSoftLeaf = (x: number, y: number, rx: number, ry: number, rot: number, col: string) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    // 柔和深绿背光影
    for (let i = 0; i < 40; i++) {
      const a = i * 2.39996;
      const r = Math.sqrt((i + 1) / 40) * 172;
      drawSoftLeaf(
        256 + Math.cos(a) * r,
        268 + Math.sin(a) * r * 0.85,
        44 + (i % 4) * 8,
        28 + (i % 3) * 6,
        a * 0.7,
        i % 2 === 0 ? '#4d7a4c' : '#3f6a44',
      );
    }
    // 暖橄榄绿中层
    for (let i = 0; i < 48; i++) {
      const a = i * 2.39996 + 0.4;
      const r = Math.sqrt((i + 0.5) / 48) * 165;
      drawSoftLeaf(
        256 + Math.cos(a) * r,
        246 + Math.sin(a) * r * 0.82,
        36 + (i % 4) * 7,
        23 + (i % 3) * 5,
        a * 0.9,
        i % 2 === 0 ? '#74a156' : '#8ab360',
      );
    }
    // 夕阳透射的蜂蜜暖金嫩绿叶尖
    for (let i = 0; i < 36; i++) {
      const a = i * 2.39996 + 1.1;
      const r = Math.sqrt((i + 0.3) / 36) * 145;
      drawSoftLeaf(
        256 + Math.cos(a) * r,
        216 + Math.sin(a) * r * 0.76,
        28 + (i % 3) * 6,
        17 + (i % 3) * 4,
        a,
        i % 2 === 0 ? '#c8d977' : '#e8df8a',
      );
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * 512x512 轻盈无黑边的连绵花海薄层贴图（奶油白小雏菊 + 夕阳微金草穗 + 淡粉波斯菊，
 * 专为大面积重叠铺设成“风吹浪涌的花海”设计，彻底告别一坨坨花盆感）
 */
function createAiryFlowerSeaTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 512, 512);

    // 随风微微右倾的细长柔和草叶与花茎
    for (let i = 0; i < 42; i++) {
      const x = 36 + (i / 41) * 440;
      const h = 150 + ((i * 37) % 165);
      const sway = 22 + ((i * 19) % 34);
      const grad = ctx.createLinearGradient(x, 490, x + sway, 490 - h);
      grad.addColorStop(0, 'rgba(84, 126, 68, 0.85)');
      grad.addColorStop(0.65, 'rgba(130, 168, 86, 0.88)');
      grad.addColorStop(1, 'rgba(196, 206, 118, 0.75)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 4 + (i % 3);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, 492);
      ctx.quadraticCurveTo(x + sway * 0.35, 492 - h * 0.55, x + sway, 492 - h);
      ctx.stroke();
    }

    // 零黑边柔美水彩花朵（白雏菊为主，点缀极少量淡杏粉与暖鹅黄，色调克制高级）
    const drawSoftDaisy = (cx: number, cy: number, r: number, petals: number, col: string) => {
      ctx.save();
      ctx.translate(cx, cy);
      // 柔和花瓣光晕底
      const glow = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 1.15);
      glow.addColorStop(0, col);
      glow.addColorStop(1, 'rgba(255, 250, 240, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.1, 0, Math.PI * 2);
      ctx.fill();

      for (let p = 0; p < petals; p++) {
        const a = (p / petals) * Math.PI * 2;
        ctx.save();
        ctx.rotate(a);
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.54, r * 0.28, r * 0.56, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#f2be5c';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const palette = [
      'rgba(255, 252, 244, 0.96)',
      'rgba(255, 248, 234, 0.94)',
      'rgba(255, 242, 212, 0.92)',
      'rgba(255, 224, 228, 0.90)',
      'rgba(255, 250, 240, 0.95)',
    ];

    for (let i = 0; i < 34; i++) {
      const fx = 58 + ((i * 89 + 23) % 396);
      const fy = 185 + ((i * 71 + 17) % 210);
      const fr = 15 + (i % 5) * 4.5;
      const col = palette[i % palette.length]!;
      drawSoftDaisy(fx, fy, fr, 6 + (i % 2), col);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * 256x256 暖杏格纹野餐毯纹理
 */
function createPicnicBlanketTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#fff5e4';
    ctx.fillRect(0, 0, 256, 256);
    const step = 32;
    for (let i = 0; i < 8; i++) {
      if (i % 2 === 0) {
        ctx.fillStyle = 'rgba(208, 128, 102, 0.3)';
        ctx.fillRect(i * step, 0, step, 256);
        ctx.fillRect(0, i * step, 256, step);
      }
    }
    ctx.strokeStyle = 'rgba(176, 104, 78, 0.45)';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 244, 244);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * 64x64 柔软夕阳光尘 / 萤火虫微光贴图
 */
function createGlowMoteTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, 'rgba(255, 250, 224, 1)');
    grad.addColorStop(0.4, 'rgba(255, 226, 152, 0.65)');
    grad.addColorStop(1, 'rgba(255, 200, 120, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 质朴手写乡间木路标牌纹理（替换破坏意境的荧光菱形水晶）
 */
function createWoodenSignpostTexture(label: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#8b6343';
    ctx.fillRect(0, 0, 320, 96);
    ctx.strokeStyle = '#5e4029';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 312, 88);
    ctx.fillStyle = '#fff3dc';
    ctx.font = '700 26px Inter, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 160, 48, 286);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function buildMeadowWorld(scene: THREE.Scene): RealmWorld {
  const root = new THREE.Group();
  scene.add(root);

  const floorMeshes: THREE.Object3D[] = [];
  const clickableExhibits: THREE.Object3D[] = [];
  const animatedExhibits: AnimatedMeadowExhibit[] = [];
  const cloudGroups: Array<{ group: THREE.Group; speed: number }> = [];
  const shadowCasters: THREE.Mesh[] = [];
  const shadowLights: THREE.Light[] = [];
  const disposables: Array<{ dispose: () => void }> = [];

  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const texLoader = new THREE.TextureLoader();

  // --- 1. 黄金时刻晚霞穹顶 + 逆光低悬夕阳 + 晚霞粉金浮云 + 朦胧远山 ---
  const skyDome = new THREE.Mesh(
    track(new THREE.SphereGeometry(150, 28, 18)),
    track(
      new THREE.MeshBasicMaterial({
        map: track(createGoldenHourSkyTexture()),
        side: THREE.BackSide,
        fog: false,
      }),
    ),
  );
  root.add(skyDome);

  // 老树后方地平线上方低悬的暖金落日太阳光轮（电影逆光灵魂）
  const sunSprite = new THREE.Mesh(
    track(new THREE.PlaneGeometry(32, 32)),
    track(
      new THREE.MeshBasicMaterial({
        map: track(createSunGlowTexture()),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
    ),
  );
  sunSprite.position.set(5.5, 13.5, -88);
  root.add(sunSprite);

  // 染上蜜桃粉金的晚霞蓬松云团
  const cloudTopMat = track(
    new THREE.MeshBasicMaterial({
      color: '#fff1dc',
      transparent: true,
      opacity: 0.86,
      fog: false,
    }),
  );
  const cloudBottomMat = track(
    new THREE.MeshBasicMaterial({
      color: '#f2b5a2',
      transparent: true,
      opacity: 0.72,
      fog: false,
    }),
  );
  for (const c of [
    { x: -38, y: 23, z: -78, s: 1.55, speed: 0.18 },
    { x: -6, y: 27, z: -88, s: 2.0, speed: 0.14 },
    { x: 30, y: 24, z: -82, s: 1.75, speed: 0.16 },
    { x: 54, y: 20, z: -72, s: 1.4, speed: 0.2 },
  ]) {
    const cg = new THREE.Group();
    cg.position.set(c.x, c.y, c.z);
    for (const puff of [
      { ox: 0, oy: 0.5, r: 5.2, mat: cloudTopMat },
      { ox: -4.2, oy: -0.6, r: 4.0, mat: cloudBottomMat },
      { ox: 4.6, oy: -0.4, r: 4.2, mat: cloudBottomMat },
      { ox: 1.4, oy: 1.8, r: 3.4, mat: cloudTopMat },
    ]) {
      const m = new THREE.Mesh(track(new THREE.SphereGeometry(puff.r * c.s, 12, 10)), puff.mat);
      m.scale.set(1.45, 0.48, 0.65);
      m.position.set(puff.ox * c.s, puff.oy * c.s, 0);
      cg.add(m);
    }
    root.add(cg);
    cloudGroups.push({ group: cg, speed: c.speed });
  }

  // 融进暖金远雾里的柔美远山层叠剪影
  const farHillMat = track(new THREE.MeshStandardMaterial({ color: '#9ab08a', roughness: 0.98 }));
  const midHillMat = track(new THREE.MeshStandardMaterial({ color: '#83a572', roughness: 0.96 }));
  for (const h of [
    { x: -52, z: -64, r: 34, mat: farHillMat },
    { x: 52, z: -62, r: 34, mat: farHillMat },
    { x: -46, z: -22, r: 24, mat: midHillMat },
    { x: 46, z: -20, r: 25, mat: midHillMat },
  ]) {
    const hill = new THREE.Mesh(track(new THREE.SphereGeometry(h.r, 18, 12)), h.mat);
    hill.scale.set(1.6, 0.32, 1.25);
    hill.position.set(h.x, -5.8, h.z);
    root.add(hill);
  }

  // --- 2. 电影级黄金时刻逆光照明系统 ---
  const hemiLight = new THREE.HemisphereLight('#ffd8b4', '#7a8a58', 1.45);
  root.add(hemiLight);

  // 低角度暖橘夕阳主光：从北偏东斜照过来，把老树、秋千和花海镀上一层温柔金边
  const goldenSunsetKey = new THREE.DirectionalLight('#ffc98a', 2.45);
  goldenSunsetKey.position.set(16, 15, -24);
  goldenSunsetKey.castShadow = true;
  goldenSunsetKey.shadow.mapSize.set(2048, 2048);
  goldenSunsetKey.shadow.camera.near = 2;
  goldenSunsetKey.shadow.camera.far = 90;
  goldenSunsetKey.shadow.camera.left = -26;
  goldenSunsetKey.shadow.camera.right = 26;
  goldenSunsetKey.shadow.camera.top = 28;
  goldenSunsetKey.shadow.camera.bottom = -28;
  goldenSunsetKey.shadow.bias = -0.0005;
  root.add(goldenSunsetKey);
  shadowLights.push(goldenSunsetKey);

  // 柔和天空漫反射补光（从前景柔照人物正面，避免逆光下人物变黑脸）
  const skyFrontFill = new THREE.DirectionalLight('#ffead2', 1.15);
  skyFrontFill.position.set(-10, 14, 22);
  root.add(skyFrontFill);

  // 老树树荫下小提灯的温暖橘黄光源（一进画面就让人觉得安心）
  const lanternLight = new THREE.PointLight('#ffbe66', 5.2, 14, 1.5);
  lanternLight.position.set(-0.7, getMeadowFloorHeightAt(-0.7, -7.2) + 1.0, -7.2);
  root.add(lanternLight);

  // --- 3. 柔和起伏的夕阳草坡地形（与四周远雾浑然一体）---
  const grassMap = track(loadEnvTexture(texLoader, './art/env/sakura-grass.jpg', 10, 11));
  const terrainGeo = track(new THREE.PlaneGeometry(84, 86, 52, 54));
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.getAttribute('position');
  if (posAttr instanceof THREE.BufferAttribute) {
    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i);
      const vz = posAttr.getZ(i);
      posAttr.setY(i, getMeadowFloorHeightAt(vx, vz));
    }
    terrainGeo.computeVertexNormals();
  }
  const terrainMesh = new THREE.Mesh(
    terrainGeo,
    track(
      new THREE.MeshStandardMaterial({
        map: grassMap,
        color: '#f2e4bd',
        roughness: 0.94,
        metalness: 0.01,
      }),
    ),
  );
  terrainMesh.receiveShadow = true;
  root.add(terrainMesh);
  floorMeshes.push(terrainMesh);

  // 极柔和的草间小径点缀（不再是大块白饼石阶，仅在草丛中隐约露出几块温润低扁苔石）
  const subtleStoneMat = track(
    new THREE.MeshStandardMaterial({ color: '#c9b89c', roughness: 0.95, metalness: 0.01 }),
  );
  const subtleStoneGeo = track(new THREE.CylinderGeometry(0.42, 0.48, 0.04, 8));
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const pz = 12.6 - t * 15.6;
    const px = Math.sin(t * Math.PI * 1.2) * 0.95 + (i % 2 === 0 ? -0.22 : 0.22);
    const py = getMeadowFloorHeightAt(px, pz);
    const st = new THREE.Mesh(subtleStoneGeo, subtleStoneMat);
    st.position.set(px, py + 0.01, pz);
    st.scale.set(1.1, 1, 0.78);
    st.rotation.y = i * 1.3;
    st.receiveShadow = true;
    root.add(st);
  }

  // 左侧远坡一角点缀一小段带岁月感的旧乡间矮木篱笆（打破四方围栏的公园感）
  const agedWoodMat = track(
    new THREE.MeshStandardMaterial({
      color: '#8f6c4f',
      emissive: new THREE.Color('#382414'),
      emissiveIntensity: 0.16,
      roughness: 0.9,
    }),
  );
  const fencePts: Array<[number, number]> = [
    [-14.2, 6.0],
    [-13.8, 2.2],
    [-13.5, -1.6],
    [-13.9, -5.4],
  ];
  for (let i = 0; i < fencePts.length; i++) {
    const [px, pz] = fencePts[i]!;
    const py = getMeadowFloorHeightAt(px, pz);
    const post = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.1, 1.05, 6)), agedWoodMat);
    post.position.set(px, py + 0.48, pz);
    post.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.06;
    root.add(post);
    if (i < fencePts.length - 1) {
      const [nx, nz] = fencePts[i + 1]!;
      const ny = getMeadowFloorHeightAt(nx, nz);
      const len = Math.hypot(nx - px, nz - pz);
      const rail = new THREE.Mesh(track(new THREE.BoxGeometry(0.07, 0.09, len)), agedWoodMat);
      rail.position.set((px + nx) * 0.5, (py + ny) * 0.5 + 0.68, (pz + nz) * 0.5);
      rail.rotation.y = Math.atan2(nx - px, nz - pz);
      root.add(rail);
    }
  }

  // --- 4. 半月形远林环抱 + 山丘中央逆光参天守护老树 ---
  const leafClusterTex = track(createSunlitLeafClusterTexture());
  const barkMat = track(
    new THREE.MeshStandardMaterial({
      color: '#755644',
      emissive: new THREE.Color('#382218'),
      emissiveIntensity: 0.25,
      roughness: 0.92,
    }),
  );

  // 退至远坡外围形成柔和半月形林际线，正北留出宽阔绝美的晚霞落日天空
  const forestTrees: Array<{ x: number; z: number; scale: number }> = [
    { x: -18.5, z: 12.0, scale: 1.1 },
    { x: 18.8, z: 11.5, scale: 1.08 },
    { x: -19.5, z: 3.5, scale: 1.22 },
    { x: 19.8, z: 2.8, scale: 1.18 },
    { x: -19.0, z: -5.5, scale: 1.26 },
    { x: 19.2, z: -6.2, scale: 1.24 },
    { x: -17.5, z: -15.0, scale: 1.2 },
    { x: 17.8, z: -15.5, scale: 1.2 },
    { x: -12.8, z: -22.5, scale: 1.18 },
    { x: 13.5, z: -22.2, scale: 1.18 },
    // 远景第二层柔和剪影树
    { x: -26.0, z: 5.0, scale: 1.38 },
    { x: 26.2, z: 4.5, scale: 1.35 },
    { x: -25.5, z: -8.5, scale: 1.42 },
    { x: 25.8, z: -9.5, scale: 1.4 },
    { x: -21.0, z: -24.0, scale: 1.38 },
    { x: 21.5, z: -24.5, scale: 1.38 },
  ];

  const leafGeo = track(new THREE.PlaneGeometry(3.35, 3.35));
  const leafMat = track(
    new THREE.MeshStandardMaterial({
      map: leafClusterTex,
      alphaTest: 0.28,
      emissiveMap: leafClusterTex,
      emissive: new THREE.Color('#c8aa66'),
      emissiveIntensity: 0.34,
      roughness: 0.88,
      side: THREE.DoubleSide,
    }),
  );

  const leavesPerForestTree = 16;
  const heroOakLeaves = 78;
  const totalLeafCards = forestTrees.length * leavesPerForestTree + heroOakLeaves;
  const leafInst = new THREE.InstancedMesh(leafGeo, leafMat, totalLeafCards);
  leafInst.castShadow = true;
  leafInst.receiveShadow = true;
  root.add(leafInst);
  shadowCasters.push(leafInst);

  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  const foliageTones = ['#fff3d6', '#eef0c2', '#d2dc9e', '#a9be86', '#89a374'];
  let leafIdx = 0;

  const forestTrunkGeo = track(new THREE.CylinderGeometry(0.24, 0.44, 6.4, 8));
  forestTrees.forEach((tr, tIdx) => {
    const ty = getMeadowFloorHeightAt(tr.x, tr.z);
    const trunk = new THREE.Mesh(forestTrunkGeo, barkMat);
    trunk.position.set(tr.x, ty + 3.0 * tr.scale, tr.z);
    trunk.scale.setScalar(tr.scale);
    trunk.castShadow = true;
    root.add(trunk);

    const cx = tr.x;
    const cy = ty + 6.6 * tr.scale;
    const cz = tr.z;
    for (let j = 0; j < leavesPerForestTree; j++) {
      const seed = tIdx * 83 + j * 29;
      const u1 = ((Math.sin(seed * 12.9898) * 43758.5453) % 1 + 1) % 1;
      const u2 = ((Math.sin(seed * 78.233) * 24634.6345) % 1 + 1) % 1;
      const u3 = ((Math.sin(seed * 45.164) * 19384.2341) % 1 + 1) % 1;

      const theta = u1 * Math.PI * 2;
      const phi = Math.acos(1 - u2 * 1.4);
      const rad = (1.3 + u3 * 2.25) * tr.scale;
      const ox = Math.sin(phi) * Math.cos(theta) * rad * 1.22;
      const oy = Math.cos(phi) * rad * 0.78;
      const oz = Math.sin(phi) * Math.sin(theta) * rad * 1.1;

      dummy.position.set(cx + ox, cy + oy, cz + oz);
      dummy.rotation.set((u2 - 0.5) * 0.6, (u1 - 0.5) * 1.2, (u3 - 0.5) * Math.PI);
      const s = (0.98 + u2 * 0.58) * tr.scale;
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      leafInst.setMatrixAt(leafIdx, dummy.matrix);

      const pIdx = oy > 0.75 ? (j % 2) : oy > -0.3 ? 2 + (j % 2) : 4;
      tint.set(foliageTones[pIdx] ?? '#d2dc9e');
      leafInst.setColorAt(leafIdx, tint);
      leafIdx++;
    }
  });

  // --- 5. 山丘中央：优雅高大的逆光守护老树 + 舒展秋千横枝 ---
  const oakY = getMeadowFloorHeightAt(MEADOW_TREE_SPEC.x, MEADOW_TREE_SPEC.z);
  const oakGroup = new THREE.Group();
  oakGroup.position.set(MEADOW_TREE_SPEC.x, oakY, MEADOW_TREE_SPEC.z);
  root.add(oakGroup);

  // 两段微弯古树树干，造型自然柔和不呆板
  const trunkLower = new THREE.Mesh(track(new THREE.CylinderGeometry(0.56, 0.92, 3.6, 12)), barkMat);
  trunkLower.position.set(0, 1.75, 0);
  trunkLower.rotation.z = -0.05;
  trunkLower.castShadow = true;
  trunkLower.receiveShadow = true;
  oakGroup.add(trunkLower);
  shadowCasters.push(trunkLower);

  const trunkUpper = new THREE.Mesh(track(new THREE.CylinderGeometry(0.42, 0.58, 3.2, 10)), barkMat);
  trunkUpper.position.set(0.18, 4.75, 0.04);
  trunkUpper.rotation.z = -0.1;
  trunkUpper.castShadow = true;
  oakGroup.add(trunkUpper);

  for (let r = 0; r < 5; r++) {
    const ang = (r / 5) * Math.PI * 2 + 0.35;
    const rootLeg = new THREE.Mesh(track(new THREE.CylinderGeometry(0.16, 0.34, 1.85, 8)), barkMat);
    rootLeg.position.set(Math.cos(ang) * 0.78, 0.32, Math.sin(ang) * 0.78);
    rootLeg.rotation.z = -Math.cos(ang) * 0.92;
    rootLeg.rotation.x = Math.sin(ang) * 0.92;
    oakGroup.add(rootLeg);
  }

  // 向右优雅延展的秋千主横枝
  const swingBranch = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.36, 5.6, 10)), barkMat);
  swingBranch.position.set(2.45, 5.55, 0.25);
  swingBranch.rotation.z = -1.35;
  swingBranch.rotation.y = -0.08;
  swingBranch.castShadow = true;
  oakGroup.add(swingBranch);
  shadowCasters.push(swingBranch);

  const leftBough = new THREE.Mesh(track(new THREE.CylinderGeometry(0.16, 0.32, 4.6, 9)), barkMat);
  leftBough.position.set(-1.95, 5.65, -0.25);
  leftBough.rotation.z = 1.08;
  leftBough.castShadow = true;
  oakGroup.add(leftBough);

  const rearBough = new THREE.Mesh(track(new THREE.CylinderGeometry(0.15, 0.28, 4.0, 8)), barkMat);
  rearBough.position.set(0.3, 5.85, -1.6);
  rearBough.rotation.x = -0.85;
  oakGroup.add(rearBough);

  // 78 片染上晚霞金边的大树冠（温柔舒展地罩住老树、野餐毯和秋千）
  const oakCrownCx = MEADOW_TREE_SPEC.x + 1.05;
  const oakCrownCy = oakY + 7.75;
  const oakCrownCz = MEADOW_TREE_SPEC.z + 0.1;
  for (let j = 0; j < heroOakLeaves; j++) {
    const seed = 777 + j * 41;
    const u1 = ((Math.sin(seed * 12.9898) * 43758.5453) % 1 + 1) % 1;
    const u2 = ((Math.sin(seed * 78.233) * 24634.6345) % 1 + 1) % 1;
    const u3 = ((Math.sin(seed * 45.164) * 19384.2341) % 1 + 1) % 1;

    const theta = u1 * Math.PI * 2;
    const phi = Math.acos(1 - u2 * 1.46);
    const rad = 1.9 + u3 * 4.15;
    const ox = Math.sin(phi) * Math.cos(theta) * rad * 1.42;
    const oy = Math.cos(phi) * rad * 0.62;
    const oz = Math.sin(phi) * Math.sin(theta) * rad * 1.15;

    dummy.position.set(oakCrownCx + ox, oakCrownCy + oy, oakCrownCz + oz);
    dummy.rotation.set((u2 - 0.5) * 0.7, (u1 - 0.5) * 1.3, (u3 - 0.5) * Math.PI);
    const s = 1.2 + u2 * 0.68;
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    leafInst.setMatrixAt(leafIdx, dummy.matrix);

    const pIdx = oy > 0.85 ? (j % 2) : oy > -0.35 ? 2 + (j % 2) : 4;
    tint.set(foliageTones[pIdx] ?? '#fff3d6');
    leafInst.setColorAt(leafIdx, tint);
    leafIdx++;
  }

  leafInst.instanceMatrix.needsUpdate = true;
  if (leafInst.instanceColor) {
    leafInst.instanceColor.needsUpdate = true;
  }

  // 丝绸般温柔斜射透过大树树梢的晚霞金色丁达尔光束
  const sunbeamMat = track(
    new THREE.MeshBasicMaterial({
      color: '#ffdf9e',
      transparent: true,
      opacity: 0.085,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  for (const sb of [
    { x: 1.6, y: 6.4, z: -5.2, rz: 0.36, rx: 0.16, rTop: 2.0, rBot: 4.8 },
    { x: -3.2, y: 6.2, z: -3.8, rz: 0.42, rx: 0.14, rTop: 1.5, rBot: 3.8 },
  ]) {
    const beam = new THREE.Mesh(
      track(new THREE.CylinderGeometry(sb.rTop, sb.rBot, 18, 18, 1, true)),
      sunbeamMat,
    );
    beam.position.set(sb.x, sb.y, sb.z);
    beam.rotation.set(sb.rx, 0, sb.rz);
    root.add(beam);
  }

  // --- 6. 挂在老树横枝下的温柔木秋千 ---
  const swingGroundY = getMeadowFloorHeightAt(MEADOW_SWING_SPEC.x, MEADOW_SWING_SPEC.z);
  const swingAnchorY = oakY + 5.75;
  const ropeLen = Math.max(2.7, swingAnchorY - (swingGroundY + 0.88));

  const swingPivot = new THREE.Group();
  swingPivot.position.set(MEADOW_SWING_SPEC.x, swingAnchorY, MEADOW_SWING_SPEC.z);
  root.add(swingPivot);

  const ropeMat = track(new THREE.MeshStandardMaterial({ color: '#e6cfa3', roughness: 0.9 }));
  const seatWoodMat = track(new THREE.MeshStandardMaterial({ color: '#9c6c46', roughness: 0.78 }));
  const ropeGeo = track(new THREE.CylinderGeometry(0.028, 0.028, ropeLen, 6));
  for (const rx of [-0.54, 0.54]) {
    const rope = new THREE.Mesh(ropeGeo, ropeMat);
    rope.position.set(rx, -ropeLen * 0.5, 0);
    rope.castShadow = true;
    swingPivot.add(rope);
  }
  const swingSeat = new THREE.Mesh(track(new THREE.BoxGeometry(1.36, 0.09, 0.5)), seatWoodMat);
  swingSeat.position.set(0, -ropeLen, 0);
  swingSeat.castShadow = true;
  swingSeat.receiveShadow = true;
  swingSeat.userData.exhibitId = 'meadow-swing';
  swingPivot.add(swingSeat);
  clickableExhibits.push(swingSeat);

  // --- 7. 树荫野餐毯、野餐篮与点亮的小提灯（营造黄昏安心感）---
  const blanketX = -0.15;
  const blanketZ = -6.7;
  const blanketY = getMeadowFloorHeightAt(blanketX, blanketZ);
  const blanketMesh = new THREE.Mesh(
    track(new THREE.PlaneGeometry(3.1, 2.4)),
    track(
      new THREE.MeshStandardMaterial({
        map: track(createPicnicBlanketTexture()),
        roughness: 0.94,
      }),
    ),
  );
  blanketMesh.rotation.x = -Math.PI / 2;
  blanketMesh.rotation.z = 0.14;
  blanketMesh.position.set(blanketX, blanketY + 0.04, blanketZ);
  blanketMesh.receiveShadow = true;
  root.add(blanketMesh);

  // 野餐藤篮 + 发光小提灯
  const picnicCorner = new THREE.Group();
  picnicCorner.position.set(-0.65, getMeadowFloorHeightAt(-0.65, -7.8), -7.8);
  root.add(picnicCorner);
  const basketBody = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.78, 0.42, 0.52)),
    track(new THREE.MeshStandardMaterial({ color: '#ba8b58', roughness: 0.86 })),
  );
  basketBody.position.y = 0.21;
  basketBody.castShadow = true;
  picnicCorner.add(basketBody);

  const lanternMetal = track(new THREE.MeshStandardMaterial({ color: '#45362c', roughness: 0.5, metalness: 0.6 }));
  const lanternBulb = track(
    new THREE.MeshStandardMaterial({
      color: '#fff4cc',
      emissive: new THREE.Color('#ffba52'),
      emissiveIntensity: 2.2,
    }),
  );
  const lanternBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.16, 0.08, 8)), lanternMetal);
  lanternBase.position.set(0.62, 0.04, 0.35);
  const lanternGlass = new THREE.Mesh(track(new THREE.CylinderGeometry(0.11, 0.11, 0.26, 8)), lanternBulb);
  lanternGlass.position.set(0.62, 0.2, 0.35);
  const lanternCap = new THREE.Mesh(track(new THREE.ConeGeometry(0.17, 0.12, 8)), lanternMetal);
  lanternCap.position.set(0.62, 0.39, 0.35);
  picnicCorner.add(lanternBase, lanternGlass, lanternCap);

  // --- 8. 无边连绵的夕阳柔光花海（460 片轻盈花浪 InstancedMesh + 点缀高清手绘百合）---
  const airyFlowerTex = track(createAiryFlowerSeaTexture());
  const flowerSeaGeo = track(new THREE.PlaneGeometry(2.35, 1.85));
  flowerSeaGeo.translate(0, 0.72, 0);
  const flowerSeaMat = track(
    new THREE.MeshStandardMaterial({
      map: airyFlowerTex,
      alphaTest: 0.14,
      emissiveMap: airyFlowerTex,
      emissive: new THREE.Color('#ffe0ad'),
      emissiveIntensity: 0.28,
      roughness: 0.82,
      side: THREE.DoubleSide,
    }),
  );

  const flowerWaveEntries: FlowerWaveEntry[] = [];
  for (let i = 0; i < 520; i++) {
    const u1 = ((Math.sin((i + 1) * 19.73) * 43758.5453) % 1 + 1) % 1;
    const u2 = ((Math.sin((i + 1) * 53.17) * 24634.6345) % 1 + 1) % 1;
    const u3 = ((Math.sin((i + 1) * 89.41) * 19384.2341) % 1 + 1) % 1;

    const fx = (u1 - 0.5) * 34.0;
    const fz = -20.5 + u2 * 39.0;

    // 柔和留出中间很窄的自然步径和老树下野餐小空地，其余整片山坡连成真正的花毯海洋
    const pathX = Math.sin(((12.6 - fz) / 15.6) * Math.PI * 1.2) * 0.95;
    if (fz > -3.2 && fz < 14.5 && Math.abs(fx - pathX) < 1.35) {
      continue;
    }
    if (Math.hypot(fx - 0.25, fz - -6.7) < 3.15) {
      continue;
    }

    const fy = getMeadowFloorHeightAt(fx, fz);
    const scale = 0.72 + u3 * 0.58;
    flowerWaveEntries.push({
      x: fx,
      y: fy - 0.04,
      z: fz,
      rotY: (u3 - 0.5) * 0.85,
      scaleX: scale * (0.95 + u1 * 0.25),
      scaleY: scale * (0.78 + u2 * 0.28),
      phase: fx * 0.22 + fz * 0.16,
    });
  }

  const flowerSeaInst = new THREE.InstancedMesh(flowerSeaGeo, flowerSeaMat, flowerWaveEntries.length);
  const flowerTints = ['#fffaf0', '#fff0d8', '#ffe6d8', '#fdf6e4', '#ffebd2'];
  flowerWaveEntries.forEach((f, idx) => {
    dummy.position.set(f.x, f.y, f.z);
    dummy.rotation.set(-0.08, f.rotY, 0);
    dummy.scale.set(f.scaleX, f.scaleY, 1);
    dummy.updateMatrix();
    flowerSeaInst.setMatrixAt(idx, dummy.matrix);
    tint.set(flowerTints[idx % flowerTints.length]!);
    flowerSeaInst.setColorAt(idx, tint);
  });
  flowerSeaInst.instanceMatrix.needsUpdate = true;
  if (flowerSeaInst.instanceColor) {
    flowerSeaInst.instanceColor.needsUpdate = true;
  }
  root.add(flowerSeaInst);

  // 在树荫旁与花海前景错落点缀几簇高清手绘黄白百合增加精致度
  const lilyTex = track(loadAnimeNpcTexture(texLoader, './art/env/church-lilies.png'));
  const lilyMat = track(
    new THREE.MeshStandardMaterial({
      map: lilyTex,
      alphaTest: 0.24,
      emissiveMap: lilyTex,
      emissive: new THREE.Color('#ffe4ad'),
      emissiveIntensity: 0.26,
      roughness: 0.78,
      side: THREE.DoubleSide,
    }),
  );
  const lilyGeo = track(new THREE.PlaneGeometry(1.45, 1.45));
  for (const lp of [
    { x: -3.6, z: -5.4, s: 0.92 },
    { x: 3.4, z: -6.2, s: 0.88 },
    { x: -4.8, z: 2.2, s: 1.02 },
    { x: 4.5, z: 1.4, s: 0.95 },
    { x: -3.2, z: 7.4, s: 0.9 },
    { x: 3.6, z: 8.2, s: 0.96 },
  ]) {
    const ly = getMeadowFloorHeightAt(lp.x, lp.z);
    const lm = new THREE.Mesh(lilyGeo, lilyMat);
    lm.position.set(lp.x, ly + 0.56 * lp.s, lp.z);
    lm.scale.setScalar(lp.s);
    lm.rotation.x = -0.08;
    root.add(lm);
  }

  // --- 9. 黑长直青梅竹马 Hinata & 质朴木路标传送点（画面里绝不插破坏意境的荧光水晶与满屏黑条）---
  const shadowBlobTex = track(createShadowBlobTexture());
  const friendTex = track(loadAnimeNpcTexture(texLoader, './art/npc-shinoaki.png?v=6'));

  for (const exhibit of MEADOW_EXHIBITS) {
    const floorY = getMeadowFloorHeightAt(exhibit.x, exhibit.z);
    const group = new THREE.Group();
    group.position.set(exhibit.x, floorY, exhibit.z);
    root.add(group);

    const ringMat = track(
      new THREE.MeshBasicMaterial({
        color: exhibit.accentHex,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    const ringMesh = new THREE.Mesh(track(new THREE.RingGeometry(0.65, 0.82, 28)), ringMat);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.y = 0.04;
    group.add(ringMesh);

    // 质朴乡间木路标 + 暖光小风灯（替代突兀的荧光棱柱水晶）
    if (exhibit.id === 'portal-to-palace' || exhibit.id === 'portal-to-sakura') {
      const post = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.1, 2.05, 7)), agedWoodMat);
      post.position.y = 1.02;
      post.castShadow = true;
      group.add(post);

      const board = new THREE.Mesh(
        track(new THREE.BoxGeometry(1.55, 0.46, 0.09)),
        track(
          new THREE.MeshStandardMaterial({
            map: track(createWoodenSignpostTexture(exhibit.title)),
            roughness: 0.82,
          }),
        ),
      );
      board.position.set(0, 1.72, 0.06);
      board.rotation.y = exhibit.x < 0 ? 0.25 : -0.25;
      board.userData.exhibitId = exhibit.id;
      group.add(board);
      clickableExhibits.push(board);

      const miniLamp = new THREE.Mesh(track(new THREE.SphereGeometry(0.11, 10, 8)), lanternBulb);
      miniLamp.position.set(exhibit.x < 0 ? 0.56 : -0.56, 1.36, 0.08);
      miniLamp.userData.exhibitId = exhibit.id;
      group.add(miniLamp);
      clickableExhibits.push(miniLamp);

      animatedExhibits.push({
        exhibit,
        mesh: miniLamp,
        ringMesh,
        ringMat,
        baseY: 1.36,
        isNpc: false,
      });
      continue;
    }

    // 秋千与花海不挂浮空黑标签，保持电影画面纯粹；走近即可直接按 E 或点击互动
    if (exhibit.id === 'meadow-swing' || exhibit.id === 'meadow-flowers') {
      const hitProxy = new THREE.Mesh(
        track(new THREE.SphereGeometry(1.2, 8, 8)),
        track(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })),
      );
      hitProxy.position.y = 1.0;
      hitProxy.userData.exhibitId = exhibit.id;
      group.add(hitProxy);
      clickableExhibits.push(hitProxy);

      animatedExhibits.push({
        exhibit,
        mesh: hitProxy,
        ringMesh,
        ringMat,
        baseY: 1.0,
        isNpc: false,
      });
      continue;
    }

    // 青梅竹马 Hinata（晚霞逆光暖柔受光）
    const shadowMesh = new THREE.Mesh(
      track(new THREE.PlaneGeometry(1.42, 0.78)),
      track(
        new THREE.MeshBasicMaterial({
          map: shadowBlobTex,
          transparent: true,
          opacity: 0.65,
          depthWrite: false,
        }),
      ),
    );
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.y = 0.04;
    group.add(shadowMesh);

    const charMesh = new THREE.Mesh(
      track(new THREE.PlaneGeometry(2.5, 2.5)),
      track(
        new THREE.MeshStandardMaterial({
          map: friendTex,
          color: '#fff6ea',
          emissiveMap: friendTex,
          emissive: new THREE.Color('#ffebd0'),
          emissiveIntensity: 0.42,
          alphaTest: 0.4,
          roughness: 0.78,
          side: THREE.DoubleSide,
        }),
      ),
    );
    charMesh.position.y = 1.24;
    charMesh.rotation.x = -0.08;
    charMesh.castShadow = true;
    charMesh.receiveShadow = true;
    charMesh.userData.exhibitId = exhibit.id;
    group.add(charMesh);
    shadowCasters.push(charMesh);
    clickableExhibits.push(charMesh);

    // 仅在走近她时轻柔浮现名字与气泡，远看画面干净充满故事感
    const tagMat = track(
      new THREE.MeshBasicMaterial({
        map: track(createUnifiedWorldTagTexture(exhibit.title, exhibit.accentHex, 'meadow')),
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    );
    const tagMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(1.8, 0.34)), tagMat);
    tagMesh.position.y = 2.74;
    tagMesh.userData.exhibitId = exhibit.id;
    group.add(tagMesh);
    clickableExhibits.push(tagMesh);

    const bubbleMat = track(
      new THREE.MeshBasicMaterial({
        map: track(createNpcEmoteBubbleTexture('✿ Hi~', exhibit.accentHex)),
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    );
    const bubbleMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(1.12, 0.78)), bubbleMat);
    bubbleMesh.position.set(0.72, 3.28, 0.12);
    group.add(bubbleMesh);

    animatedExhibits.push({
      exhibit,
      mesh: charMesh,
      ringMesh,
      ringMat,
      baseY: 1.24,
      isNpc: true,
      tagMat,
      bubbleMesh,
      bubbleMat,
      facingSign: 1,
    });
  }

  // --- 10. 黄金时刻晚霞光尘、蒲公英绒毛与初暮微弱萤火虫 ---
  const moteTex = track(createGlowMoteTexture());
  const moteCount = 240;
  const motePos = new Float32Array(moteCount * 3);
  const motePhase = new Float32Array(moteCount);
  for (let i = 0; i < moteCount; i++) {
    const r1 = ((Math.sin(i * 15.31) * 43758.5453) % 1 + 1) % 1;
    const r2 = ((Math.sin(i * 47.77) * 24634.6345) % 1 + 1) % 1;
    const r3 = ((Math.sin(i * 29.19) * 19384.2341) % 1 + 1) % 1;
    motePos[i * 3] = (r1 - 0.5) * 32;
    motePos[i * 3 + 1] = 0.6 + r2 * 8.5;
    motePos[i * 3 + 2] = -20 + r3 * 38;
    motePhase[i] = r1 * Math.PI * 2;
  }
  const moteGeo = track(new THREE.BufferGeometry());
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  root.add(
    new THREE.Points(
      moteGeo,
      track(
        new THREE.PointsMaterial({
          map: moteTex,
          color: '#ffe5a8',
          size: 0.24,
          transparent: true,
          opacity: 0.78,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      ),
    ),
  );

  // 树荫与花丛间缓缓明灭的初暮萤火虫（28 只温柔暖绿金光点）
  const fireflyCount = 28;
  const fireflyPos = new Float32Array(fireflyCount * 3);
  const fireflyPhase = new Float32Array(fireflyCount);
  for (let i = 0; i < fireflyCount; i++) {
    const a = i * 2.39996;
    const r = 2.2 + (i % 7) * 1.45;
    const fx = Math.cos(a) * r;
    const fz = -6.5 + Math.sin(a) * r * 1.2;
    fireflyPos[i * 3] = fx;
    fireflyPos[i * 3 + 1] = getMeadowFloorHeightAt(fx, fz) + 0.7 + (i % 4) * 0.45;
    fireflyPos[i * 3 + 2] = fz;
    fireflyPhase[i] = i * 0.9;
  }
  const fireflyGeo = track(new THREE.BufferGeometry());
  fireflyGeo.setAttribute('position', new THREE.BufferAttribute(fireflyPos, 3));
  const fireflyMat = track(
    new THREE.PointsMaterial({
      map: moteTex,
      color: '#e8ff9e',
      size: 0.36,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  root.add(new THREE.Points(fireflyGeo, fireflyMat));

  // --- 动态风吹花浪、秋千摆荡、萤火微闪与暖灯呼吸 ---
  let swingBoost = 0;
  let waveTick = 0;

  const update = (
    dt: number,
    elapsed: number,
    nearestExhibitId: string | null,
    _discoveredIds: ReadonlySet<string>,
    playerPos?: THREE.Vector3,
    hoveredExhibitId?: string | null,
  ): void => {
    for (const cl of cloudGroups) {
      cl.group.position.x += dt * cl.speed;
      if (cl.group.position.x > 68) {
        cl.group.position.x = -68;
      }
    }

    // 提灯温暖微闪
    lanternLight.intensity = 4.9 + Math.sin(elapsed * 3.2) * 0.35;

    // 秋千悠闲前后摆荡
    const nearSwing = nearestExhibitId === 'meadow-swing' || hoveredExhibitId === 'meadow-swing';
    swingBoost += ((nearSwing ? 0.14 : 0) - swingBoost) * Math.min(1, dt * 2.4);
    swingPivot.rotation.x = Math.sin(elapsed * 1.25) * (0.12 + swingBoost);

    // 整片花海像晚风拂过的海浪一样连贯涌动（每帧轻量更新矩阵）
    waveTick += dt;
    if (waveTick >= 0.032) {
      waveTick = 0;
      for (let i = 0; i < flowerWaveEntries.length; i++) {
        const f = flowerWaveEntries[i]!;
        const wave = Math.sin(elapsed * 1.45 + f.phase) * 0.14;
        dummy.position.set(f.x, f.y, f.z);
        dummy.rotation.set(-0.08 + wave * 0.35, f.rotY, wave);
        dummy.scale.set(f.scaleX, f.scaleY, 1);
        dummy.updateMatrix();
        flowerSeaInst.setMatrixAt(i, dummy.matrix);
      }
      flowerSeaInst.instanceMatrix.needsUpdate = true;
    }

    // 青梅竹马与交互点
    for (const item of animatedExhibits) {
      const isNear = item.exhibit.id === nearestExhibitId;
      const isHover = item.exhibit.id === hoveredExhibitId;
      if (item.isNpc) {
        const breath = Math.sin(elapsed * 2.0);
        item.mesh.position.y = item.baseY + breath * 0.022;
        const dist = playerPos
          ? Math.hypot(playerPos.x - item.exhibit.x, playerPos.z - item.exhibit.z)
          : 99;
        const desiredSign = playerPos && dist < 8.5 ? (playerPos.x < item.exhibit.x ? -1 : 1) : 1;
        item.facingSign = (item.facingSign ?? 1) + (desiredSign - (item.facingSign ?? 1)) * Math.min(1, dt * 6);
        const sx = (item.facingSign >= 0 ? 1 : -1) * (1 - breath * 0.01);
        item.mesh.scale.set(sx, 1 + breath * 0.015, 1);

        const showUi = dist < 8.5 || isNear || isHover;
        if (item.tagMat) {
          item.tagMat.opacity += ((showUi ? 0.92 : 0) - item.tagMat.opacity) * Math.min(1, dt * 5);
        }
        if (item.bubbleMesh && item.bubbleMat) {
          item.bubbleMat.opacity += ((showUi ? 0.95 : 0) - item.bubbleMat.opacity) * Math.min(1, dt * 5);
          item.bubbleMesh.position.y = 3.26 + Math.sin(elapsed * 2.5) * 0.06;
        }
      }

      const activeGlow = isNear || isHover;
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 4.2 + item.exhibit.x);
      item.ringMat.opacity = activeGlow ? 0.55 + pulse * 0.18 : 0;
      const rs = activeGlow ? 1.08 + pulse * 0.05 : 1.0;
      item.ringMesh.scale.set(rs, rs, 1);
    }

    // 晚霞光尘随微风斜向慢飘
    const attr = moteGeo.getAttribute('position');
    if (attr instanceof THREE.BufferAttribute) {
      for (let i = 0; i < moteCount; i++) {
        const ph = motePhase[i] ?? 0;
        let mx = attr.getX(i) + (0.38 + Math.sin(elapsed * 0.7 + ph) * 0.15) * dt;
        let my = attr.getY(i) + Math.sin(elapsed * 0.85 + ph) * 0.1 * dt;
        let mz = attr.getZ(i) + 0.18 * dt;
        if (mx > 17) mx = -17;
        if (mz > 18) mz = -20;
        if (my < 0.6) my = 8.0;
        attr.setXYZ(i, mx, my, mz);
      }
      attr.needsUpdate = true;
    }

    // 初暮萤火虫轻轻上下浮游闪烁
    fireflyMat.opacity = 0.55 + Math.sin(elapsed * 2.4) * 0.25;
    const fAttr = fireflyGeo.getAttribute('position');
    if (fAttr instanceof THREE.BufferAttribute) {
      for (let i = 0; i < fireflyCount; i++) {
        const ph = fireflyPhase[i] ?? 0;
        const fy = fAttr.getY(i) + Math.sin(elapsed * 1.6 + ph) * dt * 0.28;
        const fx = fAttr.getX(i) + Math.cos(elapsed * 1.1 + ph) * dt * 0.18;
        fAttr.setXYZ(i, fx, fy, fAttr.getZ(i));
      }
      fAttr.needsUpdate = true;
    }
  };

  const setShadowsEnabled = (enabled: boolean): void => {
    for (const l of shadowLights) l.castShadow = enabled;
    for (const m of shadowCasters) m.castShadow = enabled;
  };

  const dispose = (): void => {
    scene.remove(root);
    for (const d of disposables) d.dispose();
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
