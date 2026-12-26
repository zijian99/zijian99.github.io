import * as THREE from 'three';
import {
  createNpcEmoteBubbleTexture,
  createUnifiedWorldTagTexture,
  loadAnimeNpcTexture,
  loadEnvTexture,
} from '../art/npcBubble';
import { createShadowBlobTexture } from '../art/pixelTextures';
import {
  createCampusSignTexture,
  createSakuraPetalSpriteTexture,
  createUniversityFacadeTexture,
} from '../art/sakuraTextures';
import type { PalaceExhibit } from './palaceLayout';
import type { RealmWorld } from './realmTypes';
import {
  SAKURA_EXHIBITS,
  SAKURA_SLOPE,
  SAKURA_TREES,
  getSakuraFloorHeightAt,
} from './sakuraLayout';

interface AnimatedSakuraExhibit {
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

function createSpringAnimeSkyTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Authentic feel. studio Bokutachi no Remake spring morning sky
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, '#3b93e0');
    grad.addColorStop(0.32, '#7bc4f7');
    grad.addColorStop(0.58, '#c7e9ff');
    grad.addColorStop(0.74, '#ffebf1');
    grad.addColorStop(1.0, '#a8d48c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createLabelTexture(title: string, accentHex: string): THREE.CanvasTexture {
  return createUnifiedWorldTagTexture(title, accentHex, 'sakura');
}

function createSpringSunbeamTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const vGrad = ctx.createLinearGradient(0, 0, 0, 256);
    vGrad.addColorStop(0.0, 'rgba(255, 252, 248, 0)');
    vGrad.addColorStop(0.22, 'rgba(255, 248, 244, 0.88)');
    vGrad.addColorStop(0.72, 'rgba(255, 236, 244, 0.42)');
    vGrad.addColorStop(1.0, 'rgba(255, 236, 244, 0)');
    ctx.fillStyle = vGrad;
    ctx.fillRect(0, 0, 128, 256);

    ctx.globalCompositeOperation = 'destination-in';
    const hGrad = ctx.createLinearGradient(0, 0, 128, 0);
    hGrad.addColorStop(0.0, 'rgba(255, 255, 255, 0)');
    hGrad.addColorStop(0.26, 'rgba(255, 255, 255, 0.85)');
    hGrad.addColorStop(0.5, 'rgba(255, 255, 255, 1)');
    hGrad.addColorStop(0.74, 'rgba(255, 255, 255, 0.85)');
    hGrad.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = hGrad;
    ctx.fillRect(0, 0, 128, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSpringSparkleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0.0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.38, 'rgba(255, 232, 244, 0.65)');
    grad.addColorStop(1.0, 'rgba(255, 224, 240, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 日式樱花坂道叠加层：两侧柔和白标线 + 新海诚晴空蓝斑驳树影 + 路缘堆积的粉白樱花瓣带
 */
function createSakuraRoadOverlayTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 512, 1024);

    // 1. 两侧樱花树冠投下的斑驳晴空蓝树影（新海诚画面灵魂：阴影偏清透天青蓝）
    for (let i = 0; i < 68; i++) {
      const side = i % 2 === 0 ? 0 : 1;
      const u1 = ((Math.sin((i + 1) * 19.31) * 43758.5453) % 1 + 1) % 1;
      const u2 = ((Math.sin((i + 1) * 47.73) * 24634.6345) % 1 + 1) % 1;
      const cx = side === 0 ? 20 + u1 * 155 : 492 - u1 * 155;
      const cy = u2 * 1024;
      const rx = 38 + (i % 5) * 16;
      const ry = 28 + (i % 4) * 18;
      const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, Math.max(rx, ry));
      g.addColorStop(0.0, 'rgba(72, 102, 152, 0.24)');
      g.addColorStop(0.65, 'rgba(86, 118, 168, 0.12)');
      g.addColorStop(1.0, 'rgba(86, 118, 168, 0)');
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, ry / rx);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 2. 日式校园坂道柔和米白路缘标线与微旧虚线
    ctx.fillStyle = 'rgba(250, 246, 238, 0.52)';
    ctx.fillRect(36, 0, 7, 1024);
    ctx.fillRect(469, 0, 7, 1024);

    ctx.fillStyle = 'rgba(250, 246, 238, 0.28)';
    for (let y = 18; y < 1024; y += 92) {
      ctx.fillRect(253, y, 6, 46);
    }

    // 3. 左右路缘自然堆积的粉白樱花瓣带 + 路面零星飘落花瓣
    const petalCols = [
      'rgba(255, 224, 236, 0.92)',
      'rgba(255, 240, 246, 0.90)',
      'rgba(255, 198, 220, 0.85)',
      'rgba(255, 250, 252, 0.88)',
    ];
    for (let i = 0; i < 420; i++) {
      const u1 = ((Math.sin((i + 3) * 13.71) * 43758.5453) % 1 + 1) % 1;
      const u2 = ((Math.sin((i + 3) * 67.19) * 24634.6345) % 1 + 1) % 1;
      const u3 = ((Math.sin((i + 3) * 91.37) * 19384.2341) % 1 + 1) % 1;

      const isDrift = i < 340;
      const side = i % 2 === 0 ? 0 : 1;
      const px = isDrift
        ? side === 0
          ? 6 + Math.pow(u1, 1.8) * 112
          : 506 - Math.pow(u1, 1.8) * 112
        : 95 + u1 * 322;
      const py = u2 * 1024;
      const rx = 2.6 + u3 * 4.4;
      const ry = rx * 0.56;

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(u3 * Math.PI * 2);
      ctx.fillStyle = petalCols[i % petalCols.length]!;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 2.2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * 校园石灯笼温暖琥珀光晕贴图
 */
function createWarmLanternHaloTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    grad.addColorStop(0.0, 'rgba(255, 250, 224, 0.92)');
    grad.addColorStop(0.32, 'rgba(255, 222, 148, 0.52)');
    grad.addColorStop(0.68, 'rgba(255, 196, 118, 0.16)');
    grad.addColorStop(1.0, 'rgba(255, 188, 108, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 精致五瓣樱纹传送法阵贴图（替换单调平圆环）
 */
function createSakuraSigilTexture(accentHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 512, 512);
    const cx = 256;
    const cy = 256;

    const glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, 238);
    glow.addColorStop(0.0, 'rgba(255, 246, 250, 0.62)');
    glow.addColorStop(0.45, `${accentHex}52`);
    glow.addColorStop(0.8, `${accentHex}1c`);
    glow.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, 238, 0, Math.PI * 2);
    ctx.fill();

    // 纤细双外环与虚线刻度
    ctx.strokeStyle = '#fff7fa';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 212, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(cx, cy, 192, 0, Math.PI * 2);
    ctx.stroke();

    ctx.setLineDash([12, 10]);
    ctx.strokeStyle = 'rgba(255, 246, 250, 0.8)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx, cy, 152, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 五瓣樱花对称法阵花瓣 + 外圈五枚樱瓣点缀
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);

      // 中心樱花瓣轮廓
      ctx.strokeStyle = '#fff8fb';
      ctx.fillStyle = `${accentHex}44`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.bezierCurveTo(46, -54, 48, -112, 10, -124);
      ctx.lineTo(0, -110);
      ctx.lineTo(-10, -124);
      ctx.bezierCurveTo(-48, -112, -46, -54, 0, -18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 外环节点小樱瓣
      ctx.fillStyle = '#fff5f8';
      ctx.beginPath();
      ctx.ellipse(0, -172, 7, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.fillStyle = '#fff9fc';
    ctx.beginPath();
    ctx.arc(cx, cy, 14, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function buildSakuraWorld(scene: THREE.Scene): RealmWorld {
  const root = new THREE.Group();
  scene.add(root);

  const floorMeshes: THREE.Object3D[] = [];
  const clickableExhibits: THREE.Object3D[] = [];
  const animatedExhibits: AnimatedSakuraExhibit[] = [];
  const blossomCanopies: Array<{ group: THREE.Group; phase: number }> = [];
  const cloudMeshes: Array<{ mesh: THREE.Mesh; speed: number }> = [];
  const springBeamMats: Array<{ mat: THREE.MeshBasicMaterial; baseOpacity: number; phase: number }> = [];
  const lanternHalos: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; phase: number }> = [];
  const shadowCasters: THREE.Mesh[] = [];
  const shadowLights: THREE.Light[] = [];
  const disposables: Array<{ dispose: () => void }> = [];

  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // --- Bright Spring Anime Sky Dome + Fluffy Cumulus Clouds + Distant Kansai Green Hills ---
  const skyDome = new THREE.Mesh(
    track(new THREE.SphereGeometry(140, 24, 16)),
    track(
      new THREE.MeshBasicMaterial({
        map: track(createSpringAnimeSkyTexture()),
        side: THREE.BackSide,
        fog: false,
      }),
    ),
  );
  root.add(skyDome);

  // Soft anime white cumulus cloud puffs drifting high behind the Art University
  const cloudMat = track(
    new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.85,
      fog: false,
    }),
  );
  const cloudSpots = [
    { x: -34, y: 26, z: -72, s: 1.4 },
    { x: -12, y: 31, z: -80, s: 1.7 },
    { x: 18, y: 28, z: -76, s: 1.5 },
    { x: 42, y: 24, z: -68, s: 1.3 },
  ];
  for (const c of cloudSpots) {
    const cg = new THREE.Mesh(track(new THREE.SphereGeometry(6.5 * c.s, 14, 10)), cloudMat);
    cg.scale.set(1.8, 0.65, 0.8);
    cg.position.set(c.x, c.y, c.z);
    root.add(cg);
    cloudMeshes.push({ mesh: cg, speed: 0.35 + (c.s - 1.2) * 0.25 });
  }

  // Rolling soft spring green Kansai hills in the far distance
  const hillMat = track(new THREE.MeshStandardMaterial({ color: '#84a878', roughness: 0.96 }));
  for (const h of [
    { x: -45, z: -55, r: 28 },
    { x: 48, z: -52, r: 30 },
    { x: -42, z: 6, r: 24 },
    { x: 44, z: 8, r: 26 },
  ]) {
    const hill = new THREE.Mesh(track(new THREE.SphereGeometry(h.r, 18, 12)), hillMat);
    hill.scale.set(1.3, 0.45, 1.3);
    hill.position.set(h.x, -4, h.z);
    root.add(hill);
  }

  // --- 明亮清新的新海诚春日晴空照明 ---
  const hemiLight = new THREE.HemisphereLight('#f2f9ff', '#b4d896', 1.55);
  root.add(hemiLight);

  const springSun = new THREE.DirectionalLight('#fff8eb', 1.85);
  springSun.position.set(18, 28, 20);
  springSun.castShadow = true;
  springSun.shadow.mapSize.set(1024, 1024);
  springSun.shadow.camera.near = 2;
  springSun.shadow.camera.far = 95;
  springSun.shadow.camera.left = -26;
  springSun.shadow.camera.right = 26;
  springSun.shadow.camera.top = 34;
  springSun.shadow.camera.bottom = -34;
  springSun.shadow.bias = -0.0005;
  root.add(springSun);
  shadowLights.push(springSun);

  const sakuraBounce = new THREE.DirectionalLight('#ffe3ef', 0.72);
  sakuraBounce.position.set(-16, 12, -14);
  root.add(sakuraBounce);

  // 校门坡顶柔光补光，避免远处的 Eiko 与艺大正门在强晴空下对比发闷
  const crestPlazaFill = new THREE.PointLight('#fff4f8', 3.8, 22, 1.45);
  crestPlazaFill.position.set(0, SAKURA_SLOPE.maxHeight + 5.6, -17.5);
  root.add(crestPlazaFill);

  // 穿过樱花树冠的轻盈新海诚春日斜阳体积光束
  const springBeamTex = track(createSpringSunbeamTexture());
  for (const [idx, sb] of [
    { x: 1.8, z: 10.0, w: 3.4, h: 17.5, op: 0.068 },
    { x: -1.4, z: 2.0, w: 3.8, h: 18.0, op: 0.072 },
    { x: 1.5, z: -6.0, w: 3.6, h: 18.0, op: 0.068 },
    { x: -1.2, z: -15.0, w: 4.0, h: 18.5, op: 0.074 },
  ].entries()) {
    const beamY = getSakuraFloorHeightAt(sb.x, sb.z) + 6.2;
    const beamMat = track(
      new THREE.MeshBasicMaterial({
        map: springBeamTex,
        color: '#fff6f8',
        transparent: true,
        opacity: sb.op,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    const beamMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(sb.w, sb.h)), beamMat);
    beamMesh.position.set(sb.x, beamY, sb.z);
    beamMesh.rotation.set(0.18, 0.24, -0.34);
    root.add(beamMesh);
    springBeamMats.push({ mat: beamMat, baseOpacity: sb.op, phase: idx * 1.35 });
  }

  // --- 高清动漫手绘春日樱花坂道贴图（彻底告别搓衣板砖纹与塑料草地）---
  const texLoader = new THREE.TextureLoader();
  const roadSlopeMap = track(loadEnvTexture(texLoader, './art/env/sakura-road.jpg', 1, 2.2));
  const roadFlatMap = track(loadEnvTexture(texLoader, './art/env/sakura-road.jpg', 1, 0.72));
  const grassTex = track(loadEnvTexture(texLoader, './art/env/sakura-grass.jpg', 4, 6.5));
  const sprigTex = track(loadAnimeNpcTexture(texLoader, './art/env/sakura-sprig.png'));

  const petalSpriteTex = track(createSakuraPetalSpriteTexture());
  const facadeTex = track(createUniversityFacadeTexture());
  const shadowBlobTex = track(createShadowBlobTexture());

  const roadMat = track(
    new THREE.MeshStandardMaterial({
      map: roadSlopeMap,
      color: '#fbf9f6',
      roughness: 0.9,
      metalness: 0.01,
    }),
  );
  const roadFlatMat = track(
    new THREE.MeshStandardMaterial({
      map: roadFlatMap,
      color: '#fbf9f6',
      roughness: 0.9,
      metalness: 0.01,
    }),
  );
  const plazaMat = track(
    new THREE.MeshStandardMaterial({
      color: '#e6dfd8',
      roughness: 0.88,
      metalness: 0.02,
    }),
  );
  const grassMat = track(
    new THREE.MeshStandardMaterial({
      map: grassTex,
      color: '#cfdca3',
      roughness: 0.95,
      metalness: 0.0,
    }),
  );
  const concreteMat = track(new THREE.MeshStandardMaterial({ color: '#f0ece4', roughness: 0.8 }));
  const whiteSteelMat = track(
    new THREE.MeshStandardMaterial({ color: '#f7f9fc', roughness: 0.4, metalness: 0.18 }),
  );
  const barkMat = track(
    new THREE.MeshStandardMaterial({
      color: '#8c6f63',
      emissive: new THREE.Color('#3d2c26'),
      emissiveIntensity: 0.28,
      roughness: 0.88,
    }),
  );
  const darkWoodMat = track(new THREE.MeshStandardMaterial({ color: '#8c6143', roughness: 0.82 }));

  // --- Sweeping Ascending Cherry Blossom Hill Slope ("芸大坂") ---
  // 1. South flat approach (z = 16 to 24, y = 0)
  const southFlat = new THREE.Mesh(track(new THREE.PlaneGeometry(15.2, 8.2)), roadFlatMat);
  southFlat.rotation.x = -Math.PI / 2;
  southFlat.position.set(0, 0, 20.0);
  southFlat.receiveShadow = true;
  root.add(southFlat);
  floorMeshes.push(southFlat);

  // 2. Smooth ascending hill walkway (z = 16 -> -16, y = 0 -> 3.2)
  const slopeRun = SAKURA_SLOPE.startZ - SAKURA_SLOPE.topZ;
  const slopeLen = Math.hypot(slopeRun, SAKURA_SLOPE.maxHeight);
  const slopeAngle = Math.atan2(SAKURA_SLOPE.maxHeight, slopeRun);

  const slopeMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(15.2, slopeLen)), roadMat);
  slopeMesh.rotation.x = -Math.PI / 2 + slopeAngle;
  slopeMesh.position.set(0, SAKURA_SLOPE.maxHeight / 2, (SAKURA_SLOPE.startZ + SAKURA_SLOPE.topZ) / 2);
  slopeMesh.receiveShadow = true;
  root.add(slopeMesh);
  floorMeshes.push(slopeMesh);

  // 路面高级感叠加层：斑驳樱花树影 + 日式柔和路面标线 + 路缘粉白花瓣带
  const roadOverlayTex = track(createSakuraRoadOverlayTexture());
  const roadOverlayMat = track(
    new THREE.MeshBasicMaterial({
      map: roadOverlayTex,
      transparent: true,
      opacity: 0.94,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  const slopeOverlay = new THREE.Mesh(track(new THREE.PlaneGeometry(15.1, slopeLen)), roadOverlayMat);
  slopeOverlay.rotation.x = -Math.PI / 2 + slopeAngle;
  slopeOverlay.position.set(0, SAKURA_SLOPE.maxHeight / 2 + 0.018, (SAKURA_SLOPE.startZ + SAKURA_SLOPE.topZ) / 2);
  root.add(slopeOverlay);

  const flatOverlayTex = track(createSakuraRoadOverlayTexture());
  flatOverlayTex.repeat.set(1, 0.58);
  const flatOverlayMat = track(
    new THREE.MeshBasicMaterial({
      map: flatOverlayTex,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  const southOverlay = new THREE.Mesh(track(new THREE.PlaneGeometry(15.1, 8.2)), flatOverlayMat);
  southOverlay.rotation.x = -Math.PI / 2;
  southOverlay.position.set(0, 0.018, 20.0);
  root.add(southOverlay);

  // 3. North crest University Gate Plaza (z = -16 -> -27, y = 3.2)
  const plazaFloor = new THREE.Mesh(track(new THREE.PlaneGeometry(24.0, 12.0)), plazaMat);
  plazaFloor.rotation.x = -Math.PI / 2;
  plazaFloor.position.set(0, SAKURA_SLOPE.maxHeight, -21.8);
  plazaFloor.receiveShadow = true;
  root.add(plazaFloor);
  floorMeshes.push(plazaFloor);

  // Sloped lush green embankments flanking BOTH sides of the climbing sakura road!
  for (const side of [-1, 1]) {
    const sideBank = new THREE.Mesh(track(new THREE.PlaneGeometry(34, slopeLen + 26)), grassMat);
    sideBank.rotation.x = -Math.PI / 2 + slopeAngle * 0.92;
    sideBank.position.set(side * 24.4, SAKURA_SLOPE.maxHeight / 2 - 0.15, 0);
    sideBank.receiveShadow = true;
    root.add(sideBank);

    // Low concrete stone retaining wall + crisp white Japanese campus pedestrian guardrail!
    for (let rz = 18; rz >= -16; rz -= 4) {
      const y = getSakuraFloorHeightAt(0, rz);
      const post = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.06, 0.95, 8)), whiteSteelMat);
      post.position.set(side * 7.55, y + 0.48, rz);
      post.castShadow = true;
      root.add(post);
    }

    const railLen = Math.hypot(slopeRun, SAKURA_SLOPE.maxHeight);
    const guardRail = new THREE.Mesh(track(new THREE.BoxGeometry(0.1, 0.14, railLen)), whiteSteelMat);
    guardRail.position.set(side * 7.55, SAKURA_SLOPE.maxHeight / 2 + 0.82, 0);
    guardRail.rotation.x = slopeAngle;
    root.add(guardRail);

    const curbWall = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 0.42, railLen + 10)), concreteMat);
    curbWall.position.set(side * 7.65, SAKURA_SLOPE.maxHeight / 2 + 0.15, 1.0);
    curbWall.rotation.x = slopeAngle;
    root.add(curbWall);
  }

  // --- 14 棵通透蓬松的新海诚手绘樱花树冠（高清透明花簇 + 柔粉自发光，不再发灰发平）---
  const sprigGeo = track(new THREE.PlaneGeometry(2.65, 2.65));
  const sprigMat = track(
    new THREE.MeshStandardMaterial({
      map: sprigTex,
      alphaTest: 0.28,
      emissiveMap: sprigTex,
      emissive: new THREE.Color('#ffe8f2'),
      emissiveIntensity: 0.48,
      roughness: 0.86,
      side: THREE.DoubleSide,
    }),
  );

  const trunkGeo = track(new THREE.CylinderGeometry(0.26, 0.44, 5.0, 10));
  const branchGeo = track(new THREE.CylinderGeometry(0.1, 0.2, 3.6, 8));
  const twigGeo = track(new THREE.CylinderGeometry(0.06, 0.12, 2.4, 6));

  const sprigsPerTree = 44;
  const totalSprigs = SAKURA_TREES.length * sprigsPerTree;
  const sprigInst = new THREE.InstancedMesh(sprigGeo, sprigMat, totalSprigs);
  sprigInst.castShadow = true;
  sprigInst.receiveShadow = true;
  root.add(sprigInst);
  shadowCasters.push(sprigInst);

  const dummy = new THREE.Object3D();
  const tintColor = new THREE.Color();
  const sprigPalette = ['#ffffff', '#fff2f7', '#ffe2ee', '#ffd0e2', '#f7b8d2'];
  let instIdx = 0;

  for (let tIdx = 0; tIdx < SAKURA_TREES.length; tIdx++) {
    const tree = SAKURA_TREES[tIdx];
    if (!tree) continue;
    const baseY = getSakuraFloorHeightAt(tree.x, tree.z);
    const dir = tree.x < 0 ? 1 : -1;
    const tx = tree.x + dir * -0.4;

    const tg = new THREE.Group();
    tg.position.set(tx, baseY, tree.z);
    tg.scale.setScalar(tree.scale);
    root.add(tg);

    const trunk = new THREE.Mesh(trunkGeo, barkMat);
    trunk.position.set(0, 2.4, 0);
    trunk.rotation.z = -dir * 0.14;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    tg.add(trunk);
    shadowCasters.push(trunk);

    const mainBough = new THREE.Mesh(branchGeo, barkMat);
    mainBough.position.set(dir * 1.65, 4.75, 0.1);
    mainBough.rotation.z = -dir * 0.88;
    mainBough.castShadow = true;
    tg.add(mainBough);
    shadowCasters.push(mainBough);

    const sideFork = new THREE.Mesh(twigGeo, barkMat);
    sideFork.position.set(-dir * 0.85, 4.9, -0.55);
    sideFork.rotation.z = dir * 0.55;
    sideFork.rotation.x = -0.35;
    tg.add(sideFork);

    // Scatter 44 oriented blossom sprig cards in a natural airy dome over each tree's branches
    const crownCx = tx + dir * 1.55 * tree.scale;
    const crownCy = baseY + 5.75 * tree.scale;
    const crownCz = tree.z;

    for (let j = 0; j < sprigsPerTree; j++) {
      const seed = tIdx * 97 + j * 31;
      const h1 = Math.sin(seed * 12.9898) * 43758.5453;
      const h2 = Math.sin(seed * 78.233) * 24634.6345;
      const h3 = Math.sin(seed * 45.164) * 19384.2341;
      const r1 = h1 - Math.floor(h1);
      const r2 = h2 - Math.floor(h2);
      const r3 = h3 - Math.floor(h3);

      const theta = r1 * Math.PI * 2;
      const phi = Math.acos(1 - r2 * 1.45);
      const radius = (1.1 + r3 * 2.45) * tree.scale;

      const ox = Math.sin(phi) * Math.cos(theta) * radius * 1.25;
      const oy = Math.cos(phi) * radius * 0.68;
      const oz = Math.sin(phi) * Math.sin(theta) * radius * 1.1;

      dummy.position.set(crownCx + ox, crownCy + oy, crownCz + oz);
      // Angle sprig cards across varied planes so blossoms stay lush from every view angle
      dummy.rotation.set(
        (r2 - 0.5) * 0.75,
        (r1 - 0.5) * 1.4,
        (r3 - 0.5) * Math.PI,
      );
      const s = (0.78 + r2 * 0.55) * tree.scale;
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      sprigInst.setMatrixAt(instIdx, dummy.matrix);

      // Brighter ivory-pink sprigs on top of crown, softer warm rose underneath
      const paletteIdx = oy > 0.55 ? (j % 2) : oy > -0.35 ? (2 + (j % 2)) : 4;
      tintColor.set(sprigPalette[paletteIdx] ?? '#ffd0e2');
      sprigInst.setColorAt(instIdx, tintColor);
      instIdx++;
    }
  }
  sprigInst.instanceMatrix.needsUpdate = true;
  if (sprigInst.instanceColor) {
    sprigInst.instanceColor.needsUpdate = true;
  }

  // --- Campus Streetlamps, Sakura Park Bench & Wooden Noticeboard ---
  const lampPostMat = track(
    new THREE.MeshStandardMaterial({ color: '#394659', roughness: 0.5, metalness: 0.6 }),
  );
  const lampGlobeMat = track(
    new THREE.MeshBasicMaterial({ color: '#fff7d9' }),
  );
  for (const lz of [14.0, 2.0, -10.0]) {
    const ly = getSakuraFloorHeightAt(0, lz);
    for (const side of [-1, 1]) {
      const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.11, 4.4, 8)), lampPostMat);
      pole.position.set(side * 6.9, ly + 2.2, lz);
      pole.castShadow = true;
      root.add(pole);

      const globe = new THREE.Mesh(track(new THREE.SphereGeometry(0.28, 10, 8)), lampGlobeMat);
      globe.position.set(side * 6.9, ly + 4.5, lz);
      root.add(globe);
    }
  }

  // Wooden Japanese Park Bench beside Nanako on the right side of the sakura walkway
  const benchY = getSakuraFloorHeightAt(5.6, -5.3);
  const benchGroup = new THREE.Group();
  benchGroup.position.set(5.6, benchY, -5.3);
  benchGroup.rotation.y = -Math.PI / 2;
  root.add(benchGroup);
  const bSeat = new THREE.Mesh(track(new THREE.BoxGeometry(2.1, 0.12, 0.65)), darkWoodMat);
  bSeat.position.y = 0.52;
  bSeat.castShadow = true;
  benchGroup.add(bSeat);
  const bBack = new THREE.Mesh(track(new THREE.BoxGeometry(2.1, 0.58, 0.1)), darkWoodMat);
  bBack.position.set(0, 0.88, -0.28);
  benchGroup.add(bBack);

  // Campus Wooden Noticeboard on the left
  const boardY = getSakuraFloorHeightAt(-5.8, -10.6);
  const boardPostL = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 2.4, 0.14)), darkWoodMat);
  boardPostL.position.set(-6.4, boardY + 1.2, -10.6);
  const boardPostR = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 2.4, 0.14)), darkWoodMat);
  boardPostR.position.set(-5.2, boardY + 1.2, -10.6);
  const boardFace = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.5, 1.0, 0.1)),
    track(
      new THREE.MeshBasicMaterial({
        map: track(createCampusSignTexture('SPRING SEMESTER', 'Club Recruitment & Art Expo')),
      }),
    ),
  );
  boardFace.position.set(-5.8, boardY + 1.75, -10.6);
  boardFace.rotation.y = 0.38;
  root.add(boardPostL, boardPostR, boardFace);

  // --- AT THE CREST OF THE HILL: OONAKA ART UNIVERSITY ENTRANCE GATE & MAIN CAMPUS BUILDING! ---
  const crestY = SAKURA_SLOPE.maxHeight;
  const brickAccentMat = track(new THREE.MeshStandardMaterial({ color: '#c48368', roughness: 0.82 }));
  for (const side of [-1, 1]) {
    const gatePillar = new THREE.Mesh(track(new THREE.BoxGeometry(1.9, 3.6, 1.4)), concreteMat);
    gatePillar.position.set(side * 6.0, crestY + 1.8, -19.0);
    gatePillar.castShadow = true;
    gatePillar.receiveShadow = true;
    root.add(gatePillar);

    const pillarCap = new THREE.Mesh(track(new THREE.BoxGeometry(2.15, 0.28, 1.65)), brickAccentMat);
    pillarCap.position.set(side * 6.0, crestY + 3.72, -19.0);
    root.add(pillarCap);
  }

  // University Gate Name Plaque on left stone gate pillar
  const gatePlaque = new THREE.Mesh(
    track(new THREE.PlaneGeometry(1.6, 0.55)),
    track(
      new THREE.MeshBasicMaterial({
        map: track(createCampusSignTexture('OONAKA ART UNIV.', '大阪芸術大学 · Entrance')),
      }),
    ),
  );
  gatePlaque.position.set(-6.0, crestY + 2.0, -18.28);
  root.add(gatePlaque);

  // Modernist Japanese Art University Main Building towering proudly behind the plaza!
  const facadeMat = track(
    new THREE.MeshStandardMaterial({
      map: facadeTex,
      roughness: 0.65,
      metalness: 0.08,
    }),
  );
  const mainBuilding = new THREE.Mesh(track(new THREE.BoxGeometry(26.0, 12.8, 7.5)), facadeMat);
  mainBuilding.position.set(0, crestY + 6.4, -30.5);
  mainBuilding.castShadow = true;
  mainBuilding.receiveShadow = true;
  root.add(mainBuilding);

  // Terracotta modernist side wing + sunlit glass atrium canopy over main university doors
  const eastWing = new THREE.Mesh(track(new THREE.BoxGeometry(9.5, 9.6, 6.5)), brickAccentMat);
  eastWing.position.set(16.5, crestY + 4.8, -29.0);
  root.add(eastWing);

  const westWing = new THREE.Mesh(track(new THREE.BoxGeometry(9.5, 9.6, 6.5)), concreteMat);
  westWing.position.set(-16.5, crestY + 4.8, -29.0);
  root.add(westWing);

  // Rooftop clock tower penthouse
  const clockTower = new THREE.Mesh(track(new THREE.BoxGeometry(4.4, 4.2, 4.0)), concreteMat);
  clockTower.position.set(0, crestY + 14.8, -30.2);
  root.add(clockTower);

  const clockFace = new THREE.Mesh(
    track(new THREE.CircleGeometry(1.15, 24)),
    track(new THREE.MeshBasicMaterial({ color: '#fffdf7' })),
  );
  clockFace.position.set(0, crestY + 15.1, -28.18);
  root.add(clockFace);

  // --- 沿樱花坂道点缀暖光石灯笼与柔和光晕，打破长直坡单调感 ---
  const lanternStoneMat = track(new THREE.MeshStandardMaterial({ color: '#ddd6cc', roughness: 0.84 }));
  const lanternGlowMat = track(
    new THREE.MeshStandardMaterial({
      color: '#fff6d8',
      emissive: new THREE.Color('#ffd37a'),
      emissiveIntensity: 1.35,
    }),
  );
  const lanternHaloTex = track(createWarmLanternHaloTexture());
  const lanternHaloGeo = track(new THREE.PlaneGeometry(1.55, 1.55));
  for (const [lIdx, lz] of [13.5, 5.5, -2.5, -10.5].entries()) {
    for (const side of [-1, 1]) {
      const lx = side * 6.8;
      const ly = getSakuraFloorHeightAt(lx, lz);
      const lg = new THREE.Group();
      lg.position.set(lx, ly, lz);
      const post = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 1.4, 0.28)), lanternStoneMat);
      post.position.y = 0.7;
      post.castShadow = true;
      lg.add(post);
      const lamp = new THREE.Mesh(track(new THREE.BoxGeometry(0.38, 0.36, 0.38)), lanternGlowMat);
      lamp.position.y = 1.56;
      lg.add(lamp);
      const cap = new THREE.Mesh(track(new THREE.ConeGeometry(0.42, 0.28, 4)), lanternStoneMat);
      cap.position.y = 1.88;
      cap.rotation.y = Math.PI / 4;
      lg.add(cap);

      const haloMat = track(
        new THREE.MeshBasicMaterial({
          map: lanternHaloTex,
          color: '#ffe4a8',
          transparent: true,
          opacity: 0.62,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      const halo = new THREE.Mesh(lanternHaloGeo, haloMat);
      halo.position.set(0, 1.56, 0.22);
      lg.add(halo);
      lanternHalos.push({ mesh: halo, mat: haloMat, phase: lIdx * 1.15 + (side > 0 ? 0.6 : 0) });

      root.add(lg);
    }
  }

  // --- 重制人生角色（统一高精动漫精灵：Shinoaki、Nanako、Eiko）+ 作品布告栏 + 双界传送水晶 ---
  const sakuraNpcMap: Record<string, { url: string; emote: string }> = {
    'remake-shinoaki': { url: './art/npc-shinoaki.png?v=6', emote: '✎ Hi!' },
    'remake-nanako': { url: './art/npc-nanako.png?v=6', emote: '♪ Hey!' },
    'remake-eiko': { url: './art/npc-eiko.png?v=6', emote: '✦' },
  };

  for (const exhibit of SAKURA_EXHIBITS) {
    const floorY = getSakuraFloorHeightAt(exhibit.x, exhibit.z);
    const group = new THREE.Group();
    group.position.set(exhibit.x, floorY, exhibit.z);
    root.add(group);

    if (exhibit.id === 'remake-campus-gate') {
      continue;
    }

    const onSlope = exhibit.z < SAKURA_SLOPE.startZ && exhibit.z > SAKURA_SLOPE.topZ;
    const localTilt = onSlope ? slopeAngle : 0;
    const isPortal = exhibit.id === 'portal-to-palace' || exhibit.id === 'portal-to-church';

    const ringMat = track(
      isPortal
        ? new THREE.MeshBasicMaterial({
            map: track(createSakuraSigilTexture(exhibit.accentHex)),
            color: '#ffffff',
            transparent: true,
            opacity: 0.78,
            blending: THREE.AdditiveBlending,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        : new THREE.MeshBasicMaterial({
            color: exhibit.accentHex,
            transparent: true,
            opacity: 0,
            side: THREE.DoubleSide,
            depthWrite: false,
          }),
    );
    const ringMesh = new THREE.Mesh(
      track(isPortal ? new THREE.PlaneGeometry(2.35, 2.35) : new THREE.RingGeometry(0.68, 0.84, 28)),
      ringMat,
    );
    ringMesh.rotation.x = -Math.PI / 2 + localTilt;
    ringMesh.position.y = 0.04;
    group.add(ringMesh);

    if (
      exhibit.id === 'portal-to-palace' ||
      exhibit.id === 'portal-to-church' ||
      exhibit.id === 'remake-showcase-board'
    ) {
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
      orbMesh.position.y = exhibit.id === 'remake-showcase-board' ? 2.55 : 1.25;
      orbMesh.userData.exhibitId = exhibit.id;
      group.add(orbMesh);
      clickableExhibits.push(orbMesh);

      const signMesh = new THREE.Mesh(
        track(new THREE.PlaneGeometry(2.15, 0.4)),
        track(
          new THREE.MeshBasicMaterial({
            map: track(createLabelTexture(exhibit.title, exhibit.accentHex)),
            transparent: true,
            depthWrite: false,
          }),
        ),
      );
      signMesh.position.y = exhibit.id === 'remake-showcase-board' ? 3.25 : 2.05;
      signMesh.userData.exhibitId = exhibit.id;
      group.add(signMesh);
      clickableExhibits.push(signMesh);

      animatedExhibits.push({
        exhibit,
        mesh: orbMesh,
        ringMesh,
        ringMat,
        baseY: orbMesh.position.y,
        isNpc: false,
      });
      continue;
    }

    const shadowMesh = new THREE.Mesh(
      track(new THREE.PlaneGeometry(1.36, 0.76)),
      track(
        new THREE.MeshBasicMaterial({
          map: shadowBlobTex,
          transparent: true,
          opacity: 0.7,
          depthWrite: false,
        }),
      ),
    );
    shadowMesh.rotation.x = -Math.PI / 2 + localTilt;
    shadowMesh.position.y = 0.035;
    group.add(shadowMesh);

    const npcMeta = sakuraNpcMap[exhibit.id] ?? { url: './art/npc-shinoaki.png?v=6', emote: '✦' };
    const charTex = track(loadAnimeNpcTexture(texLoader, npcMeta.url));

    const charMesh = new THREE.Mesh(
      track(new THREE.PlaneGeometry(2.46, 2.46)),
      track(
        new THREE.MeshStandardMaterial({
          map: charTex,
          emissiveMap: charTex,
          emissive: new THREE.Color('#fff9f6'),
          emissiveIntensity: 0.34,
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
          map: track(createLabelTexture(exhibit.title, exhibit.accentHex)),
          transparent: true,
          depthWrite: false,
        }),
      ),
    );
    tagMesh.position.y = 2.74;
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
    bubbleMesh.position.set(0.62, 3.28, 0.12);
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

  // --- SAKURA FUBUKI: 240 Fluttering Pink Cherry Blossom Petals Drifting Across the Breeze! ---
  const petalCount = 240;
  const petalPos = new Float32Array(petalCount * 3);
  const petalPhase = new Float32Array(petalCount);
  for (let i = 0; i < petalCount; i++) {
    const s1 = Math.sin(i * 17.31) * 43758.5453;
    const s2 = Math.sin(i * 53.77) * 24634.6345;
    const s3 = Math.sin(i * 31.19) * 19384.2341;
    const r1 = s1 - Math.floor(s1);
    const r2 = s2 - Math.floor(s2);
    const r3 = s3 - Math.floor(s3);
    petalPos[i * 3] = (r1 - 0.5) * 26;
    petalPos[i * 3 + 1] = 0.5 + r2 * 13.0;
    petalPos[i * 3 + 2] = -24 + r3 * 46;
    petalPhase[i] = r1 * Math.PI * 2;
  }
  const petalGeo = track(new THREE.BufferGeometry());
  petalGeo.setAttribute('position', new THREE.BufferAttribute(petalPos, 3));
  root.add(
    new THREE.Points(
      petalGeo,
      track(
        new THREE.PointsMaterial({
          map: petalSpriteTex,
          color: '#ffd6e8',
          size: 0.34,
          transparent: true,
          opacity: 0.94,
          alphaTest: 0.08,
          depthWrite: false,
        }),
      ),
    ),
  );

  // 镜头前景缓慢掠过的大片柔美飘落樱花瓣（增强电影前后景空间纵深）
  const fgPetalCount = 32;
  const fgPetalPos = new Float32Array(fgPetalCount * 3);
  const fgPetalPhase = new Float32Array(fgPetalCount);
  for (let i = 0; i < fgPetalCount; i++) {
    const r1 = ((Math.sin((i + 5) * 29.71) * 43758.5453) % 1 + 1) % 1;
    const r2 = ((Math.sin((i + 5) * 71.13) * 24634.6345) % 1 + 1) % 1;
    const r3 = ((Math.sin((i + 5) * 41.89) * 19384.2341) % 1 + 1) % 1;
    fgPetalPos[i * 3] = (r1 - 0.5) * 16;
    fgPetalPos[i * 3 + 1] = 2.2 + r2 * 6.8;
    fgPetalPos[i * 3 + 2] = 6.0 + r3 * 22.0;
    fgPetalPhase[i] = r1 * Math.PI * 2;
  }
  const fgPetalGeo = track(new THREE.BufferGeometry());
  fgPetalGeo.setAttribute('position', new THREE.BufferAttribute(fgPetalPos, 3));
  root.add(
    new THREE.Points(
      fgPetalGeo,
      track(
        new THREE.PointsMaterial({
          map: petalSpriteTex,
          color: '#ffe3f0',
          size: 0.72,
          transparent: true,
          opacity: 0.78,
          alphaTest: 0.06,
          depthWrite: false,
        }),
      ),
    ),
  );

  // 春日晨光浮尘微粒：与樱花瓣交织出新海诚式通透空气感
  const sparkleCount = 64;
  const sparklePos = new Float32Array(sparkleCount * 3);
  const sparklePhase = new Float32Array(sparkleCount);
  for (let i = 0; i < sparkleCount; i++) {
    const r1 = ((Math.sin(i * 23.17) * 43758.5453) % 1 + 1) % 1;
    const r2 = ((Math.sin(i * 61.93) * 24634.6345) % 1 + 1) % 1;
    const r3 = ((Math.sin(i * 37.41) * 19384.2341) % 1 + 1) % 1;
    const sx = (r1 - 0.5) * 18;
    const sz = -20 + r3 * 38;
    sparklePos[i * 3] = sx;
    sparklePos[i * 3 + 1] = getSakuraFloorHeightAt(sx, sz) + 0.8 + r2 * 7.8;
    sparklePos[i * 3 + 2] = sz;
    sparklePhase[i] = r1 * Math.PI * 2;
  }
  const sparkleGeo = track(new THREE.BufferGeometry());
  sparkleGeo.setAttribute('position', new THREE.BufferAttribute(sparklePos, 3));
  const sparkleMat = track(
    new THREE.PointsMaterial({
      map: track(createSpringSparkleTexture()),
      color: '#fff5fa',
      size: 0.24,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  root.add(new THREE.Points(sparkleGeo, sparkleMat));

  const update = (
    dt: number,
    elapsed: number,
    nearestExhibitId: string | null,
    _discoveredIds: ReadonlySet<string>,
    playerPos?: THREE.Vector3,
    hoveredExhibitId?: string | null,
  ): void => {
    for (const sb of springBeamMats) {
      sb.mat.opacity = sb.baseOpacity + Math.sin(elapsed * 0.75 + sb.phase) * 0.012;
    }

    for (const lh of lanternHalos) {
      const pulse = 1 + Math.sin(elapsed * 2.2 + lh.phase) * 0.08;
      lh.mesh.scale.set(pulse, pulse, 1);
      lh.mat.opacity = 0.56 + Math.sin(elapsed * 2.2 + lh.phase) * 0.1;
    }

    // Gentle spring breeze swaying the sakura blossom canopies
    for (const c of blossomCanopies) {
      c.group.rotation.z = Math.sin(elapsed * 1.1 + c.phase) * 0.035;
    }

    // Slow drifting fluffy anime cumulus clouds
    for (const cl of cloudMeshes) {
      cl.mesh.position.x += dt * cl.speed;
      if (cl.mesh.position.x > 64) {
        cl.mesh.position.x = -64;
      }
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
          item.bubbleMesh.position.y = 3.26 + Math.sin(elapsed * 3.0 + item.exhibit.z) * 0.07;
        }
      } else {
        item.mesh.rotation.y = elapsed * (isNear || isHover ? 2.0 : 1.2);
        item.mesh.position.y = item.baseY + Math.sin(elapsed * 2.1) * 0.12;
        if (item.exhibit.id === 'portal-to-palace' || item.exhibit.id === 'portal-to-church') {
          item.ringMesh.rotation.z = elapsed * (isNear || isHover ? 0.82 : 0.34);
        }
      }

      const activeGlow = isNear || isHover;
      const isPortal = item.exhibit.id === 'portal-to-palace' || item.exhibit.id === 'portal-to-church';
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * (activeGlow ? 5.5 : 2.2) + item.exhibit.x);
      item.ringMat.opacity = activeGlow
        ? 0.82 + pulse * 0.16
        : item.isNpc
          ? 0
          : isPortal
            ? 0.68 + pulse * 0.14
            : 0.32 + pulse * 0.12;
      const rs = activeGlow ? 1.1 + pulse * 0.06 : 1.0;
      item.ringMesh.scale.set(rs, rs, 1);
    }

    // Breeze-swept sakura petals fluttering diagonally down the slope
    const attr = petalGeo.getAttribute('position');
    if (attr instanceof THREE.BufferAttribute) {
      for (let i = 0; i < petalCount; i++) {
        const ph = petalPhase[i] ?? 0;
        let pxVal = attr.getX(i) + (0.65 + Math.sin(elapsed * 1.4 + ph) * 0.45) * dt;
        let pyVal = attr.getY(i) - (0.65 + Math.cos(elapsed * 1.1 + ph) * 0.15) * dt;
        let pzVal = attr.getZ(i) + 0.35 * dt;
        if (pyVal < 0.2 || pxVal > 14) {
          pxVal = -14 + ((i * 7) % 22);
          pyVal = 9.5 + (i % 5);
          pzVal = -24 + ((i * 13) % 44);
        }
        attr.setXYZ(i, pxVal, pyVal, pzVal);
      }
      attr.needsUpdate = true;
    }

    // 镜头前景大花瓣悠缓斜掠飘过
    const fgAttr = fgPetalGeo.getAttribute('position');
    if (fgAttr instanceof THREE.BufferAttribute) {
      for (let i = 0; i < fgPetalCount; i++) {
        const ph = fgPetalPhase[i] ?? 0;
        let fx = fgAttr.getX(i) + (0.42 + Math.sin(elapsed * 0.9 + ph) * 0.28) * dt;
        let fy = fgAttr.getY(i) - (0.34 + Math.cos(elapsed * 0.75 + ph) * 0.1) * dt;
        let fz = fgAttr.getZ(i) + 0.18 * dt;
        if (fy < 1.0 || fx > 10 || fz > 29) {
          fx = -9.5 + ((i * 5.3) % 14);
          fy = 7.4 + (i % 4) * 0.6;
          fz = 5.0 + ((i * 7.1) % 20);
        }
        fgAttr.setXYZ(i, fx, fy, fz);
      }
      fgAttr.needsUpdate = true;
    }

    // 晨光浮尘随微风轻柔上浮明灭
    sparkleMat.opacity = 0.52 + Math.sin(elapsed * 1.7) * 0.14;
    const sAttr = sparkleGeo.getAttribute('position');
    if (sAttr instanceof THREE.BufferAttribute) {
      for (let i = 0; i < sparkleCount; i++) {
        const ph = sparklePhase[i] ?? 0;
        let sx = sAttr.getX(i) + Math.sin(elapsed * 0.7 + ph) * dt * 0.16;
        let sy = sAttr.getY(i) + dt * 0.12;
        const sz = sAttr.getZ(i);
        const floorH = getSakuraFloorHeightAt(sx, sz);
        if (sy > floorH + 9.2) {
          sy = floorH + 0.7;
        }
        if (sx > 10) sx = -10;
        if (sx < -10) sx = 10;
        sAttr.setXYZ(i, sx, sy, sz);
      }
      sAttr.needsUpdate = true;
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
