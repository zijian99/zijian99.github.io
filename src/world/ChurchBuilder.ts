import * as THREE from 'three';
import {
  createNpcEmoteBubbleTexture,
  createUnifiedWorldTagTexture,
  loadAnimeNpcTexture,
  loadEnvTexture,
} from '../art/npcBubble';
import {
  createFlowerbedSoilTexture,
  createIvyVineTexture,
  createTatteredBannerTexture,
} from '../art/churchTextures';
import { createShadowBlobTexture } from '../art/pixelTextures';
import {
  CHANCEL_SPEC,
  CHURCH_EXHIBITS,
  CHURCH_PEWS,
  CHURCH_PILLARS,
  FLOWERBED_SPEC,
  getChurchFloorHeightAt,
} from './churchLayout';
import type { PalaceExhibit } from './palaceLayout';
import type { RealmWorld } from './realmTypes';

interface AnimatedChurchExhibit {
  exhibit: PalaceExhibit;
  mesh: THREE.Mesh;
  ringMesh: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  baseY: number;
  isNpc: boolean;
  bubbleMesh?: THREE.Mesh;
  bubbleMat?: THREE.MeshBasicMaterial;
  facingSign?: number;
}

function createChurchSignTexture(title: string, accentHex: string): THREE.CanvasTexture {
  return createUnifiedWorldTagTexture(title, accentHex, 'church');
}

function createArchFrameGeo(
  w: number,
  h: number,
  d: number,
  openW: number,
  openH: number,
  sillY = 0,
): THREE.ExtrudeGeometry {
  const hw = w / 2;
  const ohw = openW / 2;
  const springY = sillY + (openH - sillY) * 0.65;
  const shape = new THREE.Shape();

  // 落地拱门必须直接画成倒 U 单轮廓；若用 hole 且底边与 y=0 共线，ExtrudeGeometry 会在地面生成共面薄片导致 Z-fighting 闪烁
  if (sillY <= 0.001) {
    shape.moveTo(-hw, 0);
    shape.lineTo(-hw, h);
    shape.lineTo(hw, h);
    shape.lineTo(hw, 0);
    shape.lineTo(ohw, 0);
    shape.lineTo(ohw, springY);
    shape.absarc(0, springY, ohw, 0, Math.PI, false);
    shape.lineTo(-ohw, 0);
    shape.closePath();
  } else {
    shape.moveTo(-hw, 0);
    shape.lineTo(hw, 0);
    shape.lineTo(hw, h);
    shape.lineTo(-hw, h);
    shape.closePath();

    const hole = new THREE.Path();
    hole.moveTo(-ohw, sillY);
    hole.lineTo(-ohw, springY);
    hole.absarc(0, springY, ohw, Math.PI, 0, true);
    hole.lineTo(ohw, sillY);
    hole.closePath();
    shape.holes.push(hole);
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: d,
    bevelEnabled: false,
    curveSegments: 14,
  });
  geo.translate(0, 0, -d / 2);
  return geo;
}

function createGoldenSunsetSkyTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, '#6a7c8c');
    grad.addColorStop(0.35, '#a89f8b');
    grad.addColorStop(0.64, '#f0c478');
    grad.addColorStop(0.82, '#ffe4a8');
    grad.addColorStop(1.0, '#4f4335');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSoftSunbeamTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // 纵向渐隐 + 横向羽化，消除体积光柱的生硬几何边缘
    const vGrad = ctx.createLinearGradient(0, 0, 0, 256);
    vGrad.addColorStop(0.0, 'rgba(255, 244, 214, 0)');
    vGrad.addColorStop(0.18, 'rgba(255, 240, 204, 0.92)');
    vGrad.addColorStop(0.68, 'rgba(255, 232, 182, 0.45)');
    vGrad.addColorStop(1.0, 'rgba(255, 224, 160, 0)');
    ctx.fillStyle = vGrad;
    ctx.fillRect(0, 0, 128, 256);

    ctx.globalCompositeOperation = 'destination-in';
    const hGrad = ctx.createLinearGradient(0, 0, 128, 0);
    hGrad.addColorStop(0.0, 'rgba(255, 255, 255, 0)');
    hGrad.addColorStop(0.24, 'rgba(255, 255, 255, 0.85)');
    hGrad.addColorStop(0.5, 'rgba(255, 255, 255, 1)');
    hGrad.addColorStop(0.76, 'rgba(255, 255, 255, 0.85)');
    hGrad.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = hGrad;
    ctx.fillRect(0, 0, 128, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createChurchDustMoteTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0.0, 'rgba(255, 252, 232, 1)');
    grad.addColorStop(0.42, 'rgba(255, 232, 166, 0.68)');
    grad.addColorStop(1.0, 'rgba(255, 214, 130, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createColumnMossTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 256, 256);
    // 柱基接触阴影与风化柔边
    const shadowGrad = ctx.createRadialGradient(128, 128, 42, 128, 128, 122);
    shadowGrad.addColorStop(0.0, 'rgba(42, 34, 24, 0.56)');
    shadowGrad.addColorStop(0.55, 'rgba(62, 54, 38, 0.28)');
    shadowGrad.addColorStop(1.0, 'rgba(62, 54, 38, 0)');
    ctx.fillStyle = shadowGrad;
    ctx.beginPath();
    ctx.arc(128, 128, 122, 0, Math.PI * 2);
    ctx.fill();

    // 柱脚边缘生长的自然青苔斑驳
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2 + (i % 3) * 0.14;
      const r = 68 + (i % 5) * 9;
      const mx = 128 + Math.cos(a) * r;
      const my = 128 + Math.sin(a) * r;
      const mr = 10 + (i % 4) * 5;
      const g = ctx.createRadialGradient(mx, my, 1, mx, my, mr);
      g.addColorStop(0.0, i % 2 === 0 ? 'rgba(94, 118, 66, 0.52)' : 'rgba(78, 102, 54, 0.44)');
      g.addColorStop(1.0, 'rgba(78, 102, 54, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSacredRuneSigilTexture(accentHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 512, 512);
    const cx = 256;
    const cy = 256;

    // 中心柔光底晕
    const glow = ctx.createRadialGradient(cx, cy, 12, cx, cy, 240);
    glow.addColorStop(0.0, 'rgba(255, 250, 232, 0.52)');
    glow.addColorStop(0.45, `${accentHex}55`);
    glow.addColorStop(0.78, `${accentHex}22`);
    glow.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, 240, 0, Math.PI * 2);
    ctx.fill();

    // 外层双环与刻纹星点
    ctx.strokeStyle = '#fff5d8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, 214, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 194, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx, cy, 134, 0, Math.PI * 2);
    ctx.stroke();

    // 十二神圣刻度线与星点
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.strokeStyle = i % 3 === 0 ? '#fff6dc' : accentHex;
      ctx.lineWidth = i % 3 === 0 ? 3.2 : 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 194, cy + Math.sin(a) * 194);
      ctx.lineTo(cx + Math.cos(a) * 214, cy + Math.sin(a) * 214);
      ctx.stroke();

      ctx.fillStyle = '#fff7e0';
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 164, cy + Math.sin(a) * 164, i % 3 === 0 ? 4.5 : 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // 交错双正方形构成八芒刻纹星阵
    const drawStarSquare = (rot: number, r: number, stroke: string) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    };
    drawStarSquare(0, 186, '#fff4d4');
    drawStarSquare(Math.PI / 4, 186, accentHex);
    drawStarSquare(Math.PI / 8, 108, '#fff7e4');

    // 中心水晶圣徽菱形
    ctx.fillStyle = '#fff9ea';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 34);
    ctx.lineTo(cx + 22, cy);
    ctx.lineTo(cx, cy + 34);
    ctx.lineTo(cx - 22, cy);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createSanctuaryLightPoolTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
    grad.addColorStop(0.0, 'rgba(255, 248, 210, 0.72)');
    grad.addColorStop(0.38, 'rgba(255, 232, 162, 0.42)');
    grad.addColorStop(0.72, 'rgba(255, 214, 128, 0.14)');
    grad.addColorStop(1.0, 'rgba(255, 200, 110, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildChurchWorld(scene: THREE.Scene): RealmWorld {
  const root = new THREE.Group();
  scene.add(root);

  const floorMeshes: THREE.Object3D[] = [];
  const clickableExhibits: THREE.Object3D[] = [];
  const animatedExhibits: AnimatedChurchExhibit[] = [];
  const flowerMeshes: Array<{ mesh: THREE.Mesh; phase: number }> = [];
  const sunbeamMats: Array<{ mat: THREE.MeshBasicMaterial; baseOpacity: number; phase: number }> = [];
  const shadowCasters: THREE.Mesh[] = [];
  const shadowLights: THREE.Light[] = [];
  const disposables: Array<{ dispose: () => void }> = [];

  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // --- Warm Late-Afternoon Midgar Sky Dome ---
  const skyDome = new THREE.Mesh(
    track(new THREE.SphereGeometry(120, 24, 16)),
    track(
      new THREE.MeshBasicMaterial({
        map: track(createGoldenSunsetSkyTexture()),
        side: THREE.BackSide,
        fog: false,
      }),
    ),
  );
  root.add(skyDome);

  // --- 柔和明亮的午后金光教堂主照明（配合 HD-2D 蜂蜜琥珀分离调色，层次通透不发灰）---
  const hemiLight = new THREE.HemisphereLight('#fff2d4', '#8f775d', 1.75);
  root.add(hemiLight);

  const sunsetSideSun = new THREE.DirectionalLight('#ffe2a6', 2.55);
  sunsetSideSun.position.set(24, 22, 6);
  sunsetSideSun.castShadow = true;
  sunsetSideSun.shadow.mapSize.set(1024, 1024);
  sunsetSideSun.shadow.camera.near = 2;
  sunsetSideSun.shadow.camera.far = 85;
  sunsetSideSun.shadow.camera.left = -24;
  sunsetSideSun.shadow.camera.right = 24;
  sunsetSideSun.shadow.camera.top = 28;
  sunsetSideSun.shadow.camera.bottom = -28;
  sunsetSideSun.shadow.bias = -0.0005;
  root.add(sunsetSideSun);
  shadowLights.push(sunsetSideSun);

  const warmBounce = new THREE.DirectionalLight('#ffe5c0', 1.15);
  warmBounce.position.set(-16, 14, 14);
  root.add(warmBounce);

  // 洒在艾丽丝百合花田与北侧角色周围的温暖天窗圣光
  const flowerSunLight = new THREE.PointLight('#ffe79e', 8.5, 24, 1.35);
  flowerSunLight.position.set(FLOWERBED_SPEC.x, 5.2, FLOWERBED_SPEC.z);
  root.add(flowerSunLight);

  const naveFillLight = new THREE.PointLight('#fff0d1', 5.2, 26, 1.4);
  naveFillLight.position.set(0, 6.5, -10.0);
  root.add(naveFillLight);

  // 北端圣坛柔光补光，确保远处的 Zack 与木制圣坛在暖金逆光下依然清晰立显
  const chancelSanctuaryLight = new THREE.PointLight('#ffe8b8', 4.6, 20, 1.45);
  chancelSanctuaryLight.position.set(0, 5.8, -16.2);
  root.add(chancelSanctuaryLight);

  const softBeamTex = track(createSoftSunbeamTexture());
  const dustMoteTex = track(createChurchDustMoteTexture());

  // --- 高清动漫手绘无缝教堂环境贴图（替换 64/128px 像素块与纯色白模）---
  const texLoader = new THREE.TextureLoader();
  const floorMap = track(loadEnvTexture(texLoader, './art/env/church-floor.jpg', 4.5, 6.5));
  const wallArchMap = track(loadEnvTexture(texLoader, './art/env/church-wall.jpg', 0.14, 0.14));
  const wallBoxMap = track(loadEnvTexture(texLoader, './art/env/church-wall.jpg', 2.2, 1.5));
  const colStoneMap = track(loadEnvTexture(texLoader, './art/env/church-wall.jpg', 1.2, 3.0));
  const woodPlankMap = track(loadEnvTexture(texLoader, './art/env/church-floor.jpg', 1.8, 1.0));
  const sacredWinTex = track(loadEnvTexture(texLoader, './art/env/church-window.jpg', 1, 1));
  const lilyTex = track(loadAnimeNpcTexture(texLoader, './art/env/church-lilies.png'));

  const soilTex = track(createFlowerbedSoilTexture());
  const ivyTex = track(createIvyVineTexture());
  const bannerTex = track(createTatteredBannerTexture());
  const shadowBlobTex = track(createShadowBlobTexture());

  // 拱门、墙体与柱子全部使用温暖手绘灰泥石砖贴图，彻底告别纯色几何素模
  const stoneMat = track(
    new THREE.MeshStandardMaterial({
      map: wallArchMap,
      color: '#f2e8d5',
      roughness: 0.78,
      metalness: 0.03,
    }),
  );
  const colStoneMat = track(
    new THREE.MeshStandardMaterial({
      map: colStoneMap,
      color: '#efe4cf',
      roughness: 0.78,
      metalness: 0.03,
    }),
  );
  const woodMat = track(
    new THREE.MeshStandardMaterial({
      map: woodPlankMap,
      color: '#a87f5a',
      roughness: 0.76,
    }),
  );
  const splinterWoodMat = track(
    new THREE.MeshStandardMaterial({
      map: woodPlankMap,
      color: '#825f40',
      roughness: 0.84,
    }),
  );
  const beamMat = track(
    new THREE.MeshStandardMaterial({
      map: woodPlankMap,
      color: '#7a593d',
      roughness: 0.82,
    }),
  );
  const ironMat = track(
    new THREE.MeshStandardMaterial({
      color: '#3b3530',
      roughness: 0.58,
      metalness: 0.65,
    }),
  );

  // --- 温暖手绘蜂蜜橡木教堂地板 ---
  const floorMesh = new THREE.Mesh(
    track(new THREE.PlaneGeometry(31, 44)),
    track(
      new THREE.MeshStandardMaterial({
        map: floorMap,
        color: '#e6cfa8',
        roughness: 0.72,
        metalness: 0.03,
      }),
    ),
  );
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.set(0, 0, -1.0);
  floorMesh.receiveShadow = true;
  root.add(floorMesh);
  floorMeshes.push(floorMesh);

  // --- Shallow Aged Wooden Chancel Stage & Steps at North End ---
  const chancelMesh = new THREE.Mesh(
    track(new THREE.BoxGeometry(30.4, CHANCEL_SPEC.height, 9.2)),
    woodMat,
  );
  chancelMesh.position.set(0, CHANCEL_SPEC.height / 2, CHANCEL_SPEC.topZ - 4.6);
  chancelMesh.receiveShadow = true;
  chancelMesh.castShadow = true;
  root.add(chancelMesh);
  floorMeshes.push(chancelMesh);

  const stepCount = 3;
  const stepDepth = (CHANCEL_SPEC.startZ - CHANCEL_SPEC.topZ) / stepCount;
  const stepH = CHANCEL_SPEC.height / stepCount;
  for (let i = 0; i < stepCount; i++) {
    const h = stepH * (i + 1);
    const step = new THREE.Mesh(
      track(new THREE.BoxGeometry(CHANCEL_SPEC.stairHalfWidth * 2, h, stepDepth + 0.06)),
      woodMat,
    );
    step.position.set(0, h / 2, CHANCEL_SPEC.startZ - stepDepth * (i + 0.5));
    step.receiveShadow = true;
    step.castShadow = true;
    root.add(step);
    floorMeshes.push(step);
  }

  // --- Authentic FF7 Remake Front Altar: Carved Wooden Pulpit + Wide Radial-Spoked Arch Recess! ---
  const chancelY = CHANCEL_SPEC.height;
  // Simple weathered wooden pulpit/lectern (just like ff7r_church_2.jpg — no giant glowing cross!)
  const pulpitBody = new THREE.Mesh(track(new THREE.BoxGeometry(3.4, 1.35, 1.35)), woodMat);
  pulpitBody.position.set(0, chancelY + 0.68, -18.0);
  pulpitBody.castShadow = true;
  pulpitBody.receiveShadow = true;
  root.add(pulpitBody);

  const pulpitTop = new THREE.Mesh(track(new THREE.BoxGeometry(3.7, 0.16, 1.55)), splinterWoodMat);
  pulpitTop.position.set(0, chancelY + 1.4, -18.0);
  root.add(pulpitTop);

  // North sanctuary wall with iconic wide semicircular arch recess & 6-spoke radial wooden mullions
  const northArchWall = new THREE.Mesh(
    track(createArchFrameGeo(30.6, 17.5, 1.1, 8.8, 12.2, 0.8)),
    stoneMat,
  );
  northArchWall.position.set(0, 0, -21.8);
  northArchWall.receiveShadow = true;
  root.add(northArchWall);

  // Warm recessed stone backing inside the north arch + iconic radial wooden spokes
  const archBackPanel = new THREE.Mesh(
    track(new THREE.PlaneGeometry(9.2, 12.0)),
    track(
      new THREE.MeshStandardMaterial({
        map: wallBoxMap,
        color: '#e8d8bc',
        roughness: 0.82,
      }),
    ),
  );
  archBackPanel.position.set(0, 6.4, -22.25);
  root.add(archBackPanel);

  // Radial 6-spoke wooden arch mullions inside the sanctuary arch
  const spokeCenterY = 5.4;
  for (const angle of [0, Math.PI / 3, (2 * Math.PI) / 3, Math.PI, -Math.PI / 3, -(2 * Math.PI) / 3]) {
    const spoke = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 4.8, 0.28)), stoneMat);
    spoke.position.set(Math.sin(angle) * 2.1, spokeCenterY + Math.cos(angle) * 2.1, -21.95);
    spoke.rotation.z = -angle;
    root.add(spoke);
  }
  const archCurvedRim = new THREE.Mesh(track(new THREE.TorusGeometry(4.35, 0.24, 8, 30, Math.PI)), stoneMat);
  archCurvedRim.position.set(0, 7.2, -21.85);
  root.add(archCurvedRim);

  // Tattered deep-crimson church banners hanging high beside the altar (from ff7r_church_2.jpg!)
  const bannerMat = track(
    new THREE.MeshStandardMaterial({
      map: bannerTex,
      alphaTest: 0.4,
      roughness: 0.9,
      side: THREE.DoubleSide,
    }),
  );
  for (const bx of [-7.6, 7.6]) {
    const banner = new THREE.Mesh(track(new THREE.PlaneGeometry(2.4, 5.4)), bannerMat);
    banner.position.set(bx, 9.6, -21.1);
    root.add(banner);
  }

  // --- Tall Slender Weathered Stone Columns & Multi-Tier Beveled Octagonal Plinths ---
  const colGeo = track(new THREE.CylinderGeometry(0.45, 0.53, 13.4, 14));
  const weatheredPlinthMat = track(
    new THREE.MeshStandardMaterial({
      map: colStoneMap,
      color: '#c9b89c',
      roughness: 0.88,
      metalness: 0.02,
    }),
  );
  const mossTrimMat = track(
    new THREE.MeshStandardMaterial({
      color: '#6e7b54',
      roughness: 0.94,
      metalness: 0.01,
    }),
  );
  const rubbleStoneMat = track(
    new THREE.MeshStandardMaterial({
      map: colStoneMap,
      color: '#9e8f77',
      roughness: 0.92,
      metalness: 0.02,
    }),
  );
  const colMossMat = track(
    new THREE.MeshBasicMaterial({
      map: track(createColumnMossTexture()),
      transparent: true,
      depthWrite: false,
    }),
  );

  // 多层倒角八角柱座与柱头，彻底消除生硬的 Minecraft 方块感
  const plinthLowerGeo = track(new THREE.CylinderGeometry(0.84, 0.94, 0.24, 8));
  const plinthMidGeo = track(new THREE.CylinderGeometry(0.68, 0.8, 0.24, 8));
  const plinthCollarGeo = track(new THREE.CylinderGeometry(0.57, 0.64, 0.16, 14));
  const plinthBeadGeo = track(new THREE.TorusGeometry(0.57, 0.055, 8, 18));
  const capLowerGeo = track(new THREE.CylinderGeometry(0.76, 0.54, 0.34, 8));
  const capTopGeo = track(new THREE.CylinderGeometry(0.86, 0.78, 0.2, 8));
  const mossPadGeo = track(new THREE.PlaneGeometry(2.55, 2.55));
  const rubbleGeo = track(new THREE.DodecahedronGeometry(0.16, 0));

  for (const [pIdx, p] of CHURCH_PILLARS.entries()) {
    const shaft = new THREE.Mesh(colGeo, colStoneMat);
    shaft.position.set(p.x, 7.28, p.z);
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    root.add(shaft);
    shadowCasters.push(shaft);

    const plinthGroup = new THREE.Group();
    plinthGroup.position.set(p.x, 0, p.z);
    root.add(plinthGroup);

    // 贴地青苔与接触阴影垫（y=0.014，避免与木地板 Z-fighting）
    const mossPad = new THREE.Mesh(mossPadGeo, colMossMat);
    mossPad.rotation.x = -Math.PI / 2;
    mossPad.rotation.z = pIdx * 0.9;
    mossPad.position.y = 0.014;
    plinthGroup.add(mossPad);

    const pLow = new THREE.Mesh(plinthLowerGeo, weatheredPlinthMat);
    pLow.position.y = 0.12;
    pLow.rotation.y = Math.PI / 8;
    pLow.castShadow = true;
    pLow.receiveShadow = true;
    plinthGroup.add(pLow);

    const pMid = new THREE.Mesh(plinthMidGeo, weatheredPlinthMat);
    pMid.position.y = 0.36;
    pMid.rotation.y = Math.PI / 8;
    pMid.castShadow = true;
    pMid.receiveShadow = true;
    plinthGroup.add(pMid);

    const pCollar = new THREE.Mesh(plinthCollarGeo, colStoneMat);
    pCollar.position.y = 0.56;
    pCollar.receiveShadow = true;
    plinthGroup.add(pCollar);

    const pBead = new THREE.Mesh(plinthBeadGeo, weatheredPlinthMat);
    pBead.rotation.x = Math.PI / 2;
    pBead.position.y = 0.63;
    plinthGroup.add(pBead);

    // 柱座周围错落散布风化碎石与小簇青苔
    for (let k = 0; k < 4; k++) {
      const ang = pIdx * 1.15 + (k / 4) * Math.PI * 2 + 0.35;
      const dist = 0.86 + (k % 2) * 0.18;
      const pebble = new THREE.Mesh(rubbleGeo, k === 1 ? mossTrimMat : rubbleStoneMat);
      pebble.position.set(Math.cos(ang) * dist, 0.055 + (k % 2) * 0.02, Math.sin(ang) * dist);
      pebble.scale.set(1.1 + (k % 3) * 0.28, 0.52 + (k % 2) * 0.18, 0.9 + ((k + 1) % 3) * 0.22);
      pebble.rotation.set(k * 0.6, ang, k * 0.4);
      pebble.receiveShadow = true;
      plinthGroup.add(pebble);
    }

    // 顶部倒角八角柱头
    const capLow = new THREE.Mesh(capLowerGeo, weatheredPlinthMat);
    capLow.position.set(p.x, 14.08, p.z);
    capLow.rotation.y = Math.PI / 8;
    root.add(capLow);

    const capTop = new THREE.Mesh(capTopGeo, weatheredPlinthMat);
    capTop.position.set(p.x, 14.35, p.z);
    capTop.rotation.y = Math.PI / 8;
    root.add(capTop);
  }

  // 纵向石柱间高拱（略收窄厚度与接缝避免与圆柱底座共面闪烁）
  const naveBayArchGeo = track(createArchFrameGeo(7.46, 15.8, 0.78, 6.2, 13.2, 0));
  for (const sideX of [-8.2, 8.2]) {
    for (const midZ of [8.25, 0.75, -6.75]) {
      const bayArch = new THREE.Mesh(naveBayArchGeo, stoneMat);
      bayArch.rotation.y = Math.PI / 2;
      bayArch.position.set(sideX, 0, midZ);
      bayArch.castShadow = true;
      bayArch.receiveShadow = true;
      root.add(bayArch);
      shadowCasters.push(bayArch);
    }
  }

  // --- DOUBLE-TIERED TALL GLOWING GOLDEN ARCHED SIDE WINDOWS (Exact ff7r_church_2.jpg Signature!) ---
  const sideWallLowerGeo = track(createArchFrameGeo(10.8, 7.6, 0.85, 3.0, 6.8, 1.2));
  const sideWallUpperGeo = track(createArchFrameGeo(10.8, 8.2, 0.85, 3.0, 7.2, 0.8));
  const windowGlassMat = track(
    new THREE.MeshBasicMaterial({
      map: sacredWinTex,
      color: '#fff1d0',
      side: THREE.DoubleSide,
    }),
  );

  for (const side of [-1, 1]) {
    for (const bz of [-13.5, -3.0, 7.5, 15.5]) {
      // Lower tier tall arched window
      const lowerBay = new THREE.Mesh(sideWallLowerGeo, stoneMat);
      lowerBay.rotation.y = Math.PI / 2;
      lowerBay.position.set(side * 15.0, 0, bz);
      lowerBay.receiveShadow = true;
      root.add(lowerBay);

      const lowerGlass = new THREE.Mesh(track(new THREE.PlaneGeometry(3.0, 5.6)), windowGlassMat);
      lowerGlass.rotation.y = Math.PI / 2;
      lowerGlass.position.set(side * 15.32, 4.0, bz);
      root.add(lowerGlass);

      // Upper clerestory tier tall arched window directly above!
      const upperBay = new THREE.Mesh(sideWallUpperGeo, stoneMat);
      upperBay.rotation.y = Math.PI / 2;
      upperBay.position.set(side * 15.0, 7.6, bz);
      root.add(upperBay);

      const upperGlass = new THREE.Mesh(track(new THREE.PlaneGeometry(3.0, 6.4)), windowGlassMat);
      upperGlass.rotation.y = Math.PI / 2;
      upperGlass.position.set(side * 15.32, 11.6, bz);
      root.add(upperGlass);

      // Diagonal golden sunset sunbeams streaming in from the East windows across the wooden floor!
      if (side === 1 && bz <= 8) {
        const sideBeamMat = track(
          new THREE.MeshBasicMaterial({
            map: softBeamTex,
            color: '#ffe29c',
            transparent: true,
            opacity: 0.13,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            side: THREE.DoubleSide,
          }),
        );
        const sideBeam = new THREE.Mesh(track(new THREE.PlaneGeometry(3.8, 23.0)), sideBeamMat);
        sideBeam.position.set(7.5, 6.4, bz);
        sideBeam.rotation.y = Math.PI / 2;
        sideBeam.rotation.x = -0.78;
        root.add(sideBeam);
        sunbeamMats.push({ mat: sideBeamMat, baseOpacity: 0.13, phase: bz * 0.25 });
      }
    }
  }

  // 南侧风化八角残柱墩与青苔碎石（替换原来生硬的矮方墙墩，彻底告别画面左下/右下角方块感）
  const ruinPierBaseGeo = track(new THREE.CylinderGeometry(0.76, 0.88, 0.24, 8));
  const ruinPierShaftGeo = track(new THREE.CylinderGeometry(0.56, 0.64, 1.15, 8));
  const ruinPierCapGeo = track(new THREE.CylinderGeometry(0.64, 0.56, 0.16, 8));
  for (const [rIdx, spec] of [
    { x: -6.2, z: 19.4, hScale: 1.05 },
    { x: 6.2, z: 19.4, hScale: 0.92 },
    { x: -12.4, z: 19.4, hScale: 0.78 },
    { x: 12.4, z: 19.4, hScale: 0.84 },
  ].entries()) {
    const rg = new THREE.Group();
    rg.position.set(spec.x, 0, spec.z);
    root.add(rg);

    const rMoss = new THREE.Mesh(mossPadGeo, colMossMat);
    rMoss.rotation.x = -Math.PI / 2;
    rMoss.scale.setScalar(0.88);
    rMoss.position.y = 0.014;
    rg.add(rMoss);

    const rBase = new THREE.Mesh(ruinPierBaseGeo, weatheredPlinthMat);
    rBase.position.y = 0.12;
    rBase.rotation.y = Math.PI / 8;
    rBase.receiveShadow = true;
    rg.add(rBase);

    const rShaft = new THREE.Mesh(ruinPierShaftGeo, weatheredPlinthMat);
    rShaft.scale.y = spec.hScale;
    rShaft.position.y = 0.24 + 0.575 * spec.hScale;
    rShaft.rotation.y = Math.PI / 8;
    rShaft.castShadow = true;
    rShaft.receiveShadow = true;
    rg.add(rShaft);

    const rCap = new THREE.Mesh(ruinPierCapGeo, rubbleStoneMat);
    rCap.position.y = 0.24 + 1.15 * spec.hScale + 0.08;
    rCap.rotation.y = Math.PI / 8 + 0.12;
    rCap.rotation.z = (rIdx % 2 === 0 ? 1 : -1) * 0.05;
    rg.add(rCap);

    for (let k = 0; k < 3; k++) {
      const ang = rIdx * 1.3 + (k / 3) * Math.PI * 2;
      const dist = 0.78 + (k % 2) * 0.2;
      const stone = new THREE.Mesh(rubbleGeo, k === 0 ? mossTrimMat : rubbleStoneMat);
      stone.position.set(Math.cos(ang) * dist, 0.05, Math.sin(ang) * dist);
      stone.scale.set(1.1, 0.48, 0.88);
      stone.rotation.set(k * 0.5, ang, k * 0.3);
      rg.add(stone);
    }
  }

  // --- High Timber Rafters, Broken Roof Hole & Hanging Wrought-Iron Chandeliers ---
  for (const rz of [-17.5, -10.5, 8.0, 15.0]) {
    const rafter = new THREE.Mesh(track(new THREE.BoxGeometry(30.4, 0.58, 0.58)), beamMat);
    rafter.position.set(0, 15.6, rz);
    rafter.castShadow = true;
    root.add(rafter);
  }
  for (const side of [-1, 1]) {
    const snapped = new THREE.Mesh(track(new THREE.BoxGeometry(10.5, 0.54, 0.54)), beamMat);
    snapped.position.set(side * 10.2, 14.9, -1.8);
    snapped.rotation.z = side * -0.16;
    root.add(snapped);
  }

  // Hanging wrought-iron medieval chandeliers (matching ff7r_church_2.jpg!)
  for (const cz of [-10.0, 4.5]) {
    const cg = new THREE.Group();
    cg.position.set(0, 11.4, cz);
    root.add(cg);

    const chain = new THREE.Mesh(track(new THREE.CylinderGeometry(0.05, 0.05, 4.5, 6)), ironMat);
    chain.position.y = 2.25;
    cg.add(chain);

    const ring = new THREE.Mesh(track(new THREE.TorusGeometry(1.5, 0.08, 6, 20)), ironMat);
    ring.rotation.x = Math.PI / 2;
    cg.add(ring);

    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const spoke = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.06, 3.0)), ironMat);
      spoke.rotation.y = a;
      cg.add(spoke);
    }
  }

  // Main angled roof sunbeam shaft piercing right down onto the organic flowerbed crater!
  const roofBeamMat = track(
    new THREE.MeshBasicMaterial({
      map: softBeamTex,
      color: '#ffeba8',
      transparent: true,
      opacity: 0.145,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const roofBeam = new THREE.Mesh(
    track(new THREE.CylinderGeometry(2.6, 5.0, 22.0, 20, 1, true)),
    roofBeamMat,
  );
  roofBeam.position.set(FLOWERBED_SPEC.x + 2.2, 8.8, FLOWERBED_SPEC.z - 0.6);
  roofBeam.rotation.z = 0.28;
  roofBeam.rotation.x = 0.06;
  root.add(roofBeam);
  sunbeamMats.push({ mat: roofBeamMat, baseOpacity: 0.145, phase: 0.4 });

  // --- ORGANIC IMPACT-CRATER YELLOW & WHITE LILY FLOWERBED (ZERO rectangular stone planter box!) ---
  const flowerbedGroup = new THREE.Group();
  flowerbedGroup.position.set(FLOWERBED_SPEC.x, 0, FLOWERBED_SPEC.z);
  root.add(flowerbedGroup);

  // 洒满花田四周木地板的温暖地面圣光漫反射光池（柔和呼应屋顶破洞光瀑）
  const sanctuaryLightPoolMat = track(
    new THREE.MeshBasicMaterial({
      map: track(createSanctuaryLightPoolTexture()),
      color: '#ffe69c',
      transparent: true,
      opacity: 0.46,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const sanctuaryLightPool = new THREE.Mesh(track(new THREE.CircleGeometry(6.8, 36)), sanctuaryLightPoolMat);
  sanctuaryLightPool.rotation.x = -Math.PI / 2;
  sanctuaryLightPool.scale.set(1.08, 0.92, 1);
  sanctuaryLightPool.position.y = 0.022;
  flowerbedGroup.add(sanctuaryLightPool);

  // 萦绕在百合花田圣光柱中的细腻上升金色微尘
  const flowerMoteCount = 54;
  const flowerMotePos = new Float32Array(flowerMoteCount * 3);
  const flowerMotePhase = new Float32Array(flowerMoteCount);
  for (let i = 0; i < flowerMoteCount; i++) {
    const a = i * 2.39996;
    const r = Math.sqrt((i + 0.5) / flowerMoteCount) * 4.4;
    flowerMotePos[i * 3] = Math.cos(a) * r;
    flowerMotePos[i * 3 + 1] = 0.35 + ((i * 19) % 100) / 100 * 5.8;
    flowerMotePos[i * 3 + 2] = Math.sin(a) * r * 0.88;
    flowerMotePhase[i] = i * 0.72;
  }
  const flowerMoteGeo = track(new THREE.BufferGeometry());
  flowerMoteGeo.setAttribute('position', new THREE.BufferAttribute(flowerMotePos, 3));
  flowerbedGroup.add(
    new THREE.Points(
      flowerMoteGeo,
      track(
        new THREE.PointsMaterial({
          map: dustMoteTex,
          color: '#fff1b2',
          size: 0.24,
          transparent: true,
          opacity: 0.88,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      ),
    ),
  );

  // Irregular organic dark-earth & mossy patch breaking directly through the wooden floorboards
  const earthPatch = new THREE.Mesh(
    track(new THREE.CircleGeometry(3.85, 28)),
    track(new THREE.MeshStandardMaterial({ map: soilTex, roughness: 0.96 })),
  );
  earthPatch.rotation.x = -Math.PI / 2;
  earthPatch.scale.set(1.06, 0.86, 1);
  earthPatch.position.y = 0.03;
  earthPatch.receiveShadow = true;
  flowerbedGroup.add(earthPatch);

  // Splintered broken wooden floor planks jutting raggedly around the crater edge (authentic FF7 Remake detail!)
  const plankGeo = track(new THREE.BoxGeometry(2.2, 0.1, 0.34));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.18;
    const dist = 3.25 + (i % 3) * 0.28;
    const splinter = new THREE.Mesh(plankGeo, splinterWoodMat);
    splinter.position.set(Math.cos(a) * dist * 1.04, 0.08 + (i % 2) * 0.05, Math.sin(a) * dist * 0.84);
    splinter.rotation.y = -a + ((i % 3) - 1) * 0.35;
    splinter.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.14;
    splinter.castShadow = true;
    flowerbedGroup.add(splinter);
  }

  // 48 簇高清动漫手绘黄白百合花丛（通透明亮，彻底告别锯齿像素黄块堆叠）
  const lilyMat = track(
    new THREE.MeshStandardMaterial({
      map: lilyTex,
      alphaTest: 0.25,
      emissiveMap: lilyTex,
      emissive: new THREE.Color('#fff2c4'),
      emissiveIntensity: 0.32,
      roughness: 0.72,
      side: THREE.DoubleSide,
    }),
  );
  const lilyGeo = track(new THREE.PlaneGeometry(1.75, 1.75));
  const lilyCount = 48;
  for (let i = 0; i < lilyCount; i++) {
    const angle = i * 2.39996;
    const rad = Math.sqrt((i + 0.5) / lilyCount);
    const fx = Math.cos(angle) * rad * 3.45;
    const fz = Math.sin(angle) * rad * 2.75;
    const scale = 0.78 + (i % 4) * 0.14;

    const lilyMesh = new THREE.Mesh(lilyGeo, lilyMat);
    lilyMesh.position.set(fx, scale * 0.62, fz);
    lilyMesh.scale.set(scale, scale, 1);
    lilyMesh.rotation.y = ((i % 5) - 2) * 0.28;
    lilyMesh.rotation.x = -0.1;
    lilyMesh.userData.exhibitId = 'ff7-flowers';
    flowerbedGroup.add(lilyMesh);
    flowerMeshes.push({ mesh: lilyMesh, phase: i * 0.55 });
    if (i % 4 === 0) {
      clickableExhibits.push(lilyMesh);
    }
  }

  // --- Weathered Oak Pews Pushed to the Perimeter + Stacked Broken Pews Leaning Against Walls! ---
  const buildPewMesh = (x: number, y: number, z: number, rotY: number, rotZ = 0, rotX = 0): void => {
    const pg = new THREE.Group();
    pg.position.set(x, y, z);
    pg.rotation.set(rotX, rotY, rotZ);
    root.add(pg);

    const seat = new THREE.Mesh(track(new THREE.BoxGeometry(4.4, 0.16, 0.72)), woodMat);
    seat.position.y = 0.56;
    seat.castShadow = true;
    seat.receiveShadow = true;
    pg.add(seat);

    const backrest = new THREE.Mesh(track(new THREE.BoxGeometry(4.4, 0.78, 0.14)), woodMat);
    backrest.position.set(0, 0.98, 0.3);
    backrest.castShadow = true;
    pg.add(backrest);

    for (const lx of [-2.05, 2.05]) {
      const endPost = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 1.32, 0.76)), woodMat);
      endPost.position.set(lx, 0.66, 0);
      endPost.castShadow = true;
      pg.add(endPost);
    }
    shadowCasters.push(seat, backrest);
  };

  for (const pew of CHURCH_PEWS) {
    buildPewMesh(pew.x, 0, pew.z, pew.rotY);
  }
  // Leaning / stacked broken pews against the right wall & back corner (exact detail from ff7r_church_2.jpg!)
  buildPewMesh(12.8, 1.35, -6.5, -Math.PI / 2 + 0.18, 0.55, 0.2);
  buildPewMesh(-12.6, 1.2, -7.8, Math.PI / 2 - 0.15, -0.48, -0.15);

  // Hanging ivy tendrils on weathered stone arches
  const ivyMat = track(
    new THREE.MeshStandardMaterial({
      map: ivyTex,
      alphaTest: 0.35,
      roughness: 0.85,
      side: THREE.DoubleSide,
    }),
  );
  const ivyGeo = track(new THREE.PlaneGeometry(1.6, 4.2));
  for (const iv of [
    { x: -8.0, y: 11.2, z: 4.5, rotY: Math.PI / 2 },
    { x: 8.0, y: 11.4, z: -3.0, rotY: -Math.PI / 2 },
    { x: -4.4, y: 10.6, z: -20.8, rotY: 0 },
    { x: 4.4, y: 10.2, z: -20.8, rotY: 0 },
  ]) {
    const mesh = new THREE.Mesh(ivyGeo, ivyMat);
    mesh.position.set(iv.x, iv.y, iv.z);
    mesh.rotation.y = iv.rotY;
    root.add(mesh);
  }

  // --- FF7 角色（统一高精动漫精灵：Aerith、Cloud、Tifa、独立 Zack）与双界传送水晶 ---
  const npcSpriteUrl: Record<string, { url: string; emote: string }> = {
    'ff7-aerith': { url: './art/npc-aerith.png?v=6', emote: '✿ Hi!' },
    'ff7-cloud': { url: './art/npc-cloud.png?v=6', emote: '…' },
    'ff7-tifa': { url: './art/npc-tifa.png?v=6', emote: '✦ Hey!' },
    'ff7-zack': { url: './art/npc-zack.png?v=6', emote: '♪ Yo!' },
  };

  for (const exhibit of CHURCH_EXHIBITS) {
    if (exhibit.id === 'ff7-flowers') {
      continue;
    }

    const floorY = getChurchFloorHeightAt(exhibit.x, exhibit.z);
    const group = new THREE.Group();
    group.position.set(exhibit.x, floorY, exhibit.z);
    root.add(group);

    const isPortal = exhibit.id === 'portal-to-palace' || exhibit.id === 'portal-to-sakura';
    const ringMat = track(
      isPortal
        ? new THREE.MeshBasicMaterial({
            map: track(createSacredRuneSigilTexture(exhibit.accentHex)),
            color: '#ffffff',
            transparent: true,
            opacity: 0.72,
            blending: THREE.AdditiveBlending,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        : new THREE.MeshBasicMaterial({
            color: exhibit.accentHex,
            transparent: true,
            opacity: 0.4,
            side: THREE.DoubleSide,
            depthWrite: false,
          }),
    );
    const ringMesh = new THREE.Mesh(
      track(isPortal ? new THREE.PlaneGeometry(2.35, 2.35) : new THREE.RingGeometry(0.7, 0.9, 28)),
      ringMat,
    );
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.y = 0.035;
    group.add(ringMesh);

    if (isPortal) {
      const orbMesh = new THREE.Mesh(
        track(new THREE.OctahedronGeometry(0.32, 0)),
        track(
          new THREE.MeshStandardMaterial({
            color: exhibit.accentHex,
            emissive: new THREE.Color(exhibit.accentHex),
            emissiveIntensity: 1.4,
            roughness: 0.1,
          }),
        ),
      );
      orbMesh.scale.set(0.8, 1.45, 0.8);
      orbMesh.position.y = 1.25;
      orbMesh.userData.exhibitId = exhibit.id;
      group.add(orbMesh);
      clickableExhibits.push(orbMesh);

      const signMesh = new THREE.Mesh(
        track(new THREE.PlaneGeometry(2.15, 0.4)),
        track(
          new THREE.MeshBasicMaterial({
            map: track(createChurchSignTexture(exhibit.title, exhibit.accentHex)),
            transparent: true,
            depthWrite: false,
          }),
        ),
      );
      signMesh.position.y = 2.05;
      signMesh.userData.exhibitId = exhibit.id;
      group.add(signMesh);
      clickableExhibits.push(signMesh);

      animatedExhibits.push({
        exhibit,
        mesh: orbMesh,
        ringMesh,
        ringMat,
        baseY: 1.25,
        isNpc: false,
      });
      continue;
    }

    const shadowMesh = new THREE.Mesh(
      track(new THREE.PlaneGeometry(1.45, 0.8)),
      track(
        new THREE.MeshBasicMaterial({
          map: shadowBlobTex,
          transparent: true,
          depthWrite: false,
        }),
      ),
    );
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.y = 0.03;
    group.add(shadowMesh);

    const npcMeta = npcSpriteUrl[exhibit.id] ?? { url: './art/npc-aerith.png?v=6', emote: '✦' };
    const charTex = track(loadAnimeNpcTexture(texLoader, npcMeta.url));

    const charMesh = new THREE.Mesh(
      track(new THREE.PlaneGeometry(2.5, 2.5)),
      track(
        new THREE.MeshStandardMaterial({
          map: charTex,
          emissiveMap: charTex,
          emissive: new THREE.Color('#fff6e8'),
          emissiveIntensity: 0.48,
          alphaTest: 0.4,
          roughness: 0.8,
          side: THREE.DoubleSide,
        }),
      ),
    );
    charMesh.position.y = 1.22;
    charMesh.rotation.x = -0.1;
    charMesh.castShadow = true;
    charMesh.receiveShadow = true;
    charMesh.userData.exhibitId = exhibit.id;
    group.add(charMesh);
    shadowCasters.push(charMesh);
    clickableExhibits.push(charMesh);

    const tagMesh = new THREE.Mesh(
      track(new THREE.PlaneGeometry(1.98, 0.37)),
      track(
        new THREE.MeshBasicMaterial({
          map: track(createChurchSignTexture(exhibit.title, exhibit.accentHex)),
          transparent: true,
          depthWrite: false,
        }),
      ),
    );
    tagMesh.position.y = 2.75;
    tagMesh.userData.exhibitId = exhibit.id;
    group.add(tagMesh);
    clickableExhibits.push(tagMesh);

    const bubbleMat = track(
      new THREE.MeshBasicMaterial({
        map: track(createNpcEmoteBubbleTexture(npcMeta.emote, exhibit.accentHex)),
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    );
    const bubbleMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(1.12, 0.78)), bubbleMat);
    bubbleMesh.position.set(0.62, 3.3, 0.12);
    group.add(bubbleMesh);

    animatedExhibits.push({
      exhibit,
      mesh: charMesh,
      ringMesh,
      ringMat,
      baseY: 1.22,
      isNpc: true,
      bubbleMesh,
      bubbleMat,
      facingSign: 1,
    });
  }

  // --- Golden Sunlit Dust Motes Drifting Through the Church Sunbeams ---
  const dustCount = 160;
  const dustPos = new Float32Array(dustCount * 3);
  const dustPhase = new Float32Array(dustCount);
  for (let i = 0; i < dustCount; i++) {
    const s1 = Math.sin(i * 15.73) * 43758.5453;
    const s2 = Math.sin(i * 63.19) * 24634.6345;
    const s3 = Math.sin(i * 29.41) * 19384.2341;
    const r1 = s1 - Math.floor(s1);
    const r2 = s2 - Math.floor(s2);
    const r3 = s3 - Math.floor(s3);
    dustPos[i * 3] = (r1 - 0.5) * 24;
    dustPos[i * 3 + 1] = 0.6 + r2 * 13.5;
    dustPos[i * 3 + 2] = -18 + r3 * 34;
    dustPhase[i] = r1 * Math.PI * 2;
  }
  const dustGeo = track(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  root.add(
    new THREE.Points(
      dustGeo,
      track(
        new THREE.PointsMaterial({
          map: dustMoteTex,
          color: '#ffec9e',
          size: 0.26,
          transparent: true,
          opacity: 0.85,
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
    _discoveredIds: ReadonlySet<string>,
    playerPos?: THREE.Vector3,
    hoveredExhibitId?: string | null,
  ): void => {
    flowerSunLight.intensity = 7.2 + Math.sin(elapsed * 1.4) * 0.55;
    sanctuaryLightPoolMat.opacity = 0.44 + Math.sin(elapsed * 1.25) * 0.06;
    for (const sb of sunbeamMats) {
      sb.mat.opacity = sb.baseOpacity + Math.sin(elapsed * 0.85 + sb.phase) * 0.015;
    }

    const fmAttr = flowerMoteGeo.getAttribute('position');
    if (fmAttr instanceof THREE.BufferAttribute) {
      for (let i = 0; i < flowerMoteCount; i++) {
        const ph = flowerMotePhase[i] ?? 0;
        let fy = fmAttr.getY(i) + dt * 0.26;
        if (fy > 6.2) fy = 0.35;
        const fx = fmAttr.getX(i) + Math.sin(elapsed * 0.9 + ph) * dt * 0.14;
        const fz = fmAttr.getZ(i) + Math.cos(elapsed * 0.8 + ph) * dt * 0.12;
        fmAttr.setXYZ(i, fx, fy, fz);
      }
      fmAttr.needsUpdate = true;
    }

    for (const fl of flowerMeshes) {
      fl.mesh.rotation.z = Math.sin(elapsed * 1.6 + fl.phase) * 0.055;
    }

    for (const item of animatedExhibits) {
      const isNear = item.exhibit.id === nearestExhibitId;
      const isHover = item.exhibit.id === hoveredExhibitId;
      if (item.isNpc) {
        const dist = playerPos
          ? Math.hypot(playerPos.x - item.exhibit.x, playerPos.z - item.exhibit.z)
          : 99;
        const desiredSign = playerPos && dist < 6.8 ? (playerPos.x < item.exhibit.x ? -1 : 1) : 1;
        item.facingSign = desiredSign;
        item.mesh.position.y = item.baseY;
        item.mesh.rotation.z = 0;
        item.mesh.scale.set(desiredSign, 1, 1);

        if (item.bubbleMesh && item.bubbleMat) {
          const showBubble = dist < 5.8 || isNear || isHover;
          item.bubbleMat.opacity += ((showBubble ? 0.95 : 0) - item.bubbleMat.opacity) * Math.min(1, dt * 7);
          item.bubbleMesh.position.y = 3.28 + Math.sin(elapsed * 3.0 + item.exhibit.z) * 0.07;
        }
      } else {
        item.mesh.rotation.y = elapsed * (isNear || isHover ? 2.0 : 1.2);
        item.mesh.position.y = item.baseY + Math.sin(elapsed * 2.1) * 0.12;
        item.ringMesh.rotation.z = elapsed * (isNear || isHover ? 0.85 : 0.36);
      }

      const activeGlow = isNear || isHover;
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * (activeGlow ? 5.5 : 2.2) + item.exhibit.x);
      item.ringMat.opacity = activeGlow ? 0.82 + pulse * 0.16 : item.isNpc ? 0 : 0.62 + pulse * 0.14;
      const rs = activeGlow ? 1.1 + pulse * 0.06 : 1.0;
      item.ringMesh.scale.set(rs, rs, 1);
    }

    const attr = dustGeo.getAttribute('position');
    if (attr instanceof THREE.BufferAttribute) {
      for (let i = 0; i < dustCount; i++) {
        let py = attr.getY(i) - dt * 0.22;
        if (py < 0.4) py = 13.8;
        const ph = dustPhase[i] ?? 0;
        const pxVal = attr.getX(i) + Math.sin(elapsed * 0.75 + ph) * dt * 0.2;
        attr.setXYZ(i, pxVal, py, attr.getZ(i));
      }
      attr.needsUpdate = true;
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
