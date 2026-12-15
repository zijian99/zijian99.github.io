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

export function buildChurchWorld(scene: THREE.Scene): RealmWorld {
  const root = new THREE.Group();
  scene.add(root);

  const floorMeshes: THREE.Object3D[] = [];
  const clickableExhibits: THREE.Object3D[] = [];
  const animatedExhibits: AnimatedChurchExhibit[] = [];
  const flowerMeshes: Array<{ mesh: THREE.Mesh; phase: number }> = [];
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

  // --- 柔和明亮的午后金光教堂主照明（告别压抑死黑，让动漫角色与圣洁花田清晰通透）---
  const hemiLight = new THREE.HemisphereLight('#fff4d8', '#9c8264', 1.9);
  root.add(hemiLight);

  const sunsetSideSun = new THREE.DirectionalLight('#ffe4ab', 2.75);
  sunsetSideSun.position.set(24, 22, 6);
  sunsetSideSun.castShadow = true;
  sunsetSideSun.shadow.mapSize.set(2048, 2048);
  sunsetSideSun.shadow.camera.near = 2;
  sunsetSideSun.shadow.camera.far = 85;
  sunsetSideSun.shadow.camera.left = -24;
  sunsetSideSun.shadow.camera.right = 24;
  sunsetSideSun.shadow.camera.top = 28;
  sunsetSideSun.shadow.camera.bottom = -28;
  sunsetSideSun.shadow.bias = -0.0005;
  root.add(sunsetSideSun);
  shadowLights.push(sunsetSideSun);

  const warmBounce = new THREE.DirectionalLight('#ffe5c0', 1.25);
  warmBounce.position.set(-16, 14, 14);
  root.add(warmBounce);

  // 洒在艾丽丝百合花田与北侧角色周围的温暖天窗圣光
  const flowerSunLight = new THREE.PointLight('#ffe79e', 9.5, 24, 1.35);
  flowerSunLight.position.set(FLOWERBED_SPEC.x, 5.2, FLOWERBED_SPEC.z);
  root.add(flowerSunLight);

  const naveFillLight = new THREE.PointLight('#fff0d1', 5.5, 26, 1.4);
  naveFillLight.position.set(0, 6.5, -10.0);
  root.add(naveFillLight);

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

  // --- Tall Slender Weathered Stone Columns & High Nave Arches ---
  const colGeo = track(new THREE.CylinderGeometry(0.46, 0.54, 13.6, 12));
  const colBaseGeo = track(new THREE.BoxGeometry(1.5, 0.75, 1.5));
  const colCapGeo = track(new THREE.BoxGeometry(1.45, 0.45, 1.45));
  for (const p of CHURCH_PILLARS) {
    const shaft = new THREE.Mesh(colGeo, colStoneMat);
    shaft.position.set(p.x, 7.1, p.z);
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    root.add(shaft);
    shadowCasters.push(shaft);

    const base = new THREE.Mesh(colBaseGeo, colStoneMat);
    base.position.set(p.x, 0.375, p.z);
    root.add(base);

    const cap = new THREE.Mesh(colCapGeo, colStoneMat);
    cap.position.set(p.x, 14.0, p.z);
    root.add(cap);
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
        const sideBeam = new THREE.Mesh(
          track(new THREE.PlaneGeometry(3.2, 22.0)),
          track(
            new THREE.MeshBasicMaterial({
              color: '#ffdf94',
              transparent: true,
              opacity: 0.085,
              blending: THREE.AdditiveBlending,
              depthWrite: false,
              side: THREE.DoubleSide,
            }),
          ),
        );
        sideBeam.position.set(7.5, 6.4, bz);
        sideBeam.rotation.y = Math.PI / 2;
        sideBeam.rotation.x = -0.78;
        root.add(sideBeam);
      }
    }
  }

  // Low weathered south doorway walls
  const plasterWallMat = track(
    new THREE.MeshStandardMaterial({
      map: wallBoxMap,
      color: '#e8dac2',
      roughness: 0.82,
    }),
  );
  for (const side of [-1, 1]) {
    const southStub = new THREE.Mesh(track(new THREE.BoxGeometry(10.8, 1.8, 0.85)), plasterWallMat);
    southStub.position.set(side * 9.8, 0.9, 19.6);
    root.add(southStub);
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
  const roofBeam = new THREE.Mesh(
    track(new THREE.CylinderGeometry(2.6, 4.8, 22.0, 20, 1, true)),
    track(
      new THREE.MeshBasicMaterial({
        color: '#ffe8a3',
        transparent: true,
        opacity: 0.095,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    ),
  );
  roofBeam.position.set(FLOWERBED_SPEC.x + 2.2, 8.8, FLOWERBED_SPEC.z - 0.6);
  roofBeam.rotation.z = 0.28;
  roofBeam.rotation.x = 0.06;
  root.add(roofBeam);

  // --- ORGANIC IMPACT-CRATER YELLOW & WHITE LILY FLOWERBED (ZERO rectangular stone planter box!) ---
  const flowerbedGroup = new THREE.Group();
  flowerbedGroup.position.set(FLOWERBED_SPEC.x, 0, FLOWERBED_SPEC.z);
  root.add(flowerbedGroup);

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

    const ringMat = track(
      new THREE.MeshBasicMaterial({
        color: exhibit.accentHex,
        transparent: true,
        opacity: 0.4,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    const ringMesh = new THREE.Mesh(track(new THREE.RingGeometry(0.7, 0.9, 28)), ringMat);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.y = 0.035;
    group.add(ringMesh);

    if (exhibit.id === 'portal-to-palace' || exhibit.id === 'portal-to-sakura') {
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
          color: '#ffea94',
          size: 0.16,
          transparent: true,
          opacity: 0.82,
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
    flowerSunLight.intensity = 7.0 + Math.sin(elapsed * 1.4) * 0.55;

    for (const fl of flowerMeshes) {
      fl.mesh.rotation.z = Math.sin(elapsed * 1.6 + fl.phase) * 0.055;
    }

    for (const item of animatedExhibits) {
      const isNear = item.exhibit.id === nearestExhibitId;
      const isHover = item.exhibit.id === hoveredExhibitId;
      if (item.isNpc) {
        const breath = Math.sin(elapsed * 2.2 + item.exhibit.x);
        item.mesh.position.y = item.baseY + breath * 0.025;
        const dist = playerPos
          ? Math.hypot(playerPos.x - item.exhibit.x, playerPos.z - item.exhibit.z)
          : 99;
        const desiredSign = playerPos && dist < 6.8 ? (playerPos.x < item.exhibit.x ? -1 : 1) : 1;
        item.facingSign = (item.facingSign ?? 1) + (desiredSign - (item.facingSign ?? 1)) * Math.min(1, dt * 7);
        const sx = (item.facingSign >= 0 ? 1 : -1) * (1 - breath * 0.01);
        item.mesh.scale.set(sx, 1 + breath * 0.015, 1);

        if (item.bubbleMesh && item.bubbleMat) {
          const showBubble = dist < 5.8 || isNear || isHover;
          item.bubbleMat.opacity += ((showBubble ? 0.95 : 0) - item.bubbleMat.opacity) * Math.min(1, dt * 7);
          item.bubbleMesh.position.y = 3.28 + Math.sin(elapsed * 3.0 + item.exhibit.z) * 0.07;
        }
      } else {
        item.mesh.rotation.y = elapsed * (isNear || isHover ? 2.0 : 1.2);
        item.mesh.position.y = item.baseY + Math.sin(elapsed * 2.1) * 0.12;
      }

      const activeGlow = isNear || isHover;
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * (activeGlow ? 5.5 : 2.2) + item.exhibit.x);
      item.ringMat.opacity = activeGlow ? 0.65 + pulse * 0.22 : item.isNpc ? 0 : 0.32 + pulse * 0.12;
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
