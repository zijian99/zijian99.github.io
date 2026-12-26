import * as THREE from 'three';
import { createShadowBlobTexture } from '../art/pixelTextures';
import { PALACE_REALM, type Vec2 } from './palaceLayout';
import { findWalkPath } from './pathfinding';
import type { RealmDefinition } from './realmTypes';

type FacingDir = 'down' | 'left' | 'right' | 'up';

// hero-walk-sheet.png 4x4 行映射（从上到下）：0=down, 1=left, 2=right, 3=up
const DIR_ROW: Record<FacingDir, number> = {
  down: 0,
  left: 1,
  right: 2,
  up: 3,
};

// 水平方向(left/right)原图列顺序为 [站立, 跨步A, 过渡, 跨步B]；
// 垂直方向(down/up)原图列顺序为 [站立, 左迈步, 右迈步, 右迈步重复]，因此上下走需经 0 帧对称交替迈步
const DIR_WALK_CYCLE: Record<FacingDir, readonly number[]> = {
  down: [1, 0, 2, 0],
  up: [1, 0, 2, 0],
  left: [1, 2, 3, 2],
  right: [1, 2, 3, 2],
};

export interface HeroSkin {
  id: 'azure' | 'soldier';
  name: string;
  shortLabel: string;
  sheetUrl: string;
  portraitUrl: string;
  auraHex: string;
}

export const DEFAULT_HERO: HeroSkin = {
  id: 'azure',
  name: 'Azure Starwalker',
  shortLabel: 'Azure',
  sheetUrl: './art/hero-walk-sheet.png?v=6',
  portraitUrl: './art/hero-portrait.png?v=6',
  auraHex: '#52d6ff',
};

export const HERO_ROSTER: readonly HeroSkin[] = [
  DEFAULT_HERO,
  {
    id: 'soldier',
    name: 'SOLDIER 1st',
    shortLabel: 'SOLDIER',
    sheetUrl: './art/soldier-walk-sheet.png?v=6',
    portraitUrl: './art/soldier-portrait.png?v=6',
    auraHex: '#52e5a8',
  },
] as const;

export interface PlayerUpdateResult {
  position: THREE.Vector3;
  velocityX: number;
  velocityZ: number;
  isMoving: boolean;
  isSprinting: boolean;
  arrivedAtExhibitId: string | null;
}

interface DashSpark {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  life: number;
  maxLife: number;
  vx: number;
  vy: number;
  vz: number;
}

interface DustPuff {
  sprite: THREE.Sprite;
  mat: THREE.SpriteMaterial;
  life: number;
  maxLife: number;
  vx: number;
  vy: number;
  vz: number;
  baseScale: number;
  peakOpacity: number;
}

interface BreadcrumbStar {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  active: boolean;
  indexRatio: number;
}

interface KiboTrailSpark {
  sprite: THREE.Sprite;
  mat: THREE.SpriteMaterial;
  life: number;
  maxLife: number;
  vx: number;
  vy: number;
  vz: number;
  baseScale: number;
}

interface ResonanceParticle {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  life: number;
  maxLife: number;
  centerX: number;
  centerY: number;
  centerZ: number;
  angle: number;
  angularVel: number;
  radius: number;
  radialVel: number;
  height: number;
  vy: number;
  baseScale: number;
}

function createStarlightDiamondTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const c = size / 2;
    const halo = ctx.createRadialGradient(c, c, 2, c, c, c);
    halo.addColorStop(0, 'rgba(255, 255, 245, 1)');
    halo.addColorStop(0.28, 'rgba(255, 232, 152, 0.85)');
    halo.addColorStop(0.62, 'rgba(255, 212, 102, 0.28)');
    halo.addColorStop(1, 'rgba(255, 212, 102, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, size, size);

    // 四芒星菱形高光核心，强化流光星点辨识度
    ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
    ctx.beginPath();
    ctx.moveTo(c, 5);
    ctx.quadraticCurveTo(c + 4, c - 4, size - 5, c);
    ctx.quadraticCurveTo(c + 4, c + 4, c, size - 5);
    ctx.quadraticCurveTo(c - 4, c + 4, 5, c);
    ctx.quadraticCurveTo(c - 4, c - 4, c, 5);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createDustPuffTexture(): THREE.CanvasTexture {
  const size = 32;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    grad.addColorStop(0.45, 'rgba(255, 255, 255, 0.55)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createKiboGlowTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const c = size / 2;
    const grad = ctx.createRadialGradient(c, c, 2, c, c, c);
    grad.addColorStop(0, 'rgba(215, 250, 255, 0.95)');
    grad.addColorStop(0.35, 'rgba(116, 228, 255, 0.52)');
    grad.addColorStop(0.72, 'rgba(82, 200, 255, 0.14)');
    grad.addColorStop(1, 'rgba(82, 200, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 构建蓝色星原风格的跟随伙伴「星灵奇波 (Star-Kibo)」：
 * 用高晶莹自发光材质 + 轻巧 Additive 柔光晕 Sprite 替代实时 PointLight，兼顾梦幻光环与 60fps 性能。
 */
function buildStarKiboCompanion(
  track: <T extends { dispose: () => void }>(item: T) => T,
): {
  root: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  halo: THREE.Mesh;
  glowSprite: THREE.Sprite;
  glowMat: THREE.SpriteMaterial;
} {
  const root = new THREE.Group();

  // 圆润莹白淡蓝自发光身体
  const bodyMat = track(
    new THREE.MeshStandardMaterial({
      color: '#eefbff',
      emissive: new THREE.Color('#74e0ff'),
      emissiveIntensity: 0.72,
      roughness: 0.22,
      metalness: 0.05,
    }),
  );
  const body = new THREE.Mesh(track(new THREE.SphereGeometry(0.28, 16, 14)), bodyMat);
  body.scale.set(1.05, 0.94, 0.95);
  root.add(body);

  // 淡粉脸颊与璀璨蓝眼睛
  const eyeMat = track(new THREE.MeshBasicMaterial({ color: '#1b4978' }));
  const eyeSparkMat = track(new THREE.MeshBasicMaterial({ color: '#ffffff' }));
  const blushMat = track(new THREE.MeshBasicMaterial({ color: '#ff9ec4' }));
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(track(new THREE.SphereGeometry(0.042, 8, 8)), eyeMat);
    eye.position.set(side * 0.1, 0.03, 0.24);
    root.add(eye);

    const spark = new THREE.Mesh(track(new THREE.SphereGeometry(0.016, 6, 6)), eyeSparkMat);
    spark.position.set(side * 0.11, 0.048, 0.275);
    root.add(spark);

    const blush = new THREE.Mesh(track(new THREE.SphereGeometry(0.036, 8, 8)), blushMat);
    blush.scale.set(1.3, 0.65, 0.5);
    blush.position.set(side * 0.16, -0.04, 0.22);
    root.add(blush);
  }

  // 一对灵动的星晶小耳翼
  const wingMat = track(
    new THREE.MeshStandardMaterial({
      color: '#88ebff',
      emissive: new THREE.Color('#56d2ff'),
      emissiveIntensity: 0.92,
      roughness: 0.18,
    }),
  );
  const wingGeo = track(new THREE.ConeGeometry(0.11, 0.34, 6));
  const leftWing = new THREE.Mesh(wingGeo, wingMat);
  leftWing.position.set(-0.27, 0.18, 0);
  leftWing.rotation.z = 0.65;
  root.add(leftWing);

  const rightWing = new THREE.Mesh(wingGeo, wingMat);
  rightWing.position.set(0.27, 0.18, 0);
  rightWing.rotation.z = -0.65;
  root.add(rightWing);

  // 头顶旋转小金星光环
  const halo = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.17, 0.025, 8, 24)),
    track(
      new THREE.MeshStandardMaterial({
        color: '#ffe078',
        emissive: new THREE.Color('#ffc442'),
        emissiveIntensity: 1.15,
        roughness: 0.22,
        metalness: 0.55,
      }),
    ),
  );
  halo.rotation.x = Math.PI / 2;
  halo.position.y = 0.36;
  root.add(halo);

  // 轻量 Additive 柔光晕 Sprite 替代高开销实时 PointLight
  const glowTex = track(createKiboGlowTexture());
  const glowMat = track(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: '#9ceeff',
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  const glowSprite = new THREE.Sprite(glowMat);
  glowSprite.scale.set(1.42, 1.42, 1);
  glowSprite.position.set(0, 0.04, -0.05);
  root.add(glowSprite);

  return { root, leftWing, rightWing, halo, glowSprite, glowMat };
}

export class PlayerController {
  public readonly group: THREE.Group;
  public readonly position = new THREE.Vector3(PALACE_REALM.spawn.x, 0, PALACE_REALM.spawn.z);

  private activeRealm: RealmDefinition = PALACE_REALM;

  private spriteTex: THREE.Texture;
  private readonly spriteMat: THREE.MeshStandardMaterial;
  private readonly shadowMesh: THREE.Mesh;
  private readonly shadowMat: THREE.MeshBasicMaterial;
  private readonly heroFillLight: THREE.PointLight;
  private readonly skinTextures = new Map<string, THREE.Texture>();
  private readonly texLoader = new THREE.TextureLoader();
  private currentSkinIndex = 0;
  private readonly spriteMesh: THREE.Mesh;
  private readonly destRing: THREE.Mesh;
  private readonly destRingMat: THREE.MeshBasicMaterial;
  private readonly destInnerHalo: THREE.Mesh;
  private readonly destInnerHaloMat: THREE.MeshBasicMaterial;
  private readonly arrivalPulse: THREE.Mesh;
  private readonly arrivalPulseMat: THREE.MeshBasicMaterial;
  private arrivalPulseLife = 0;
  private readonly arrivalPulseDuration = 0.46;
  private readonly resonanceRingOuter: THREE.Mesh;
  private readonly resonanceRingOuterMat: THREE.MeshBasicMaterial;
  private readonly resonanceRingInner: THREE.Mesh;
  private readonly resonanceRingInnerMat: THREE.MeshBasicMaterial;
  private resonanceLife = 0;
  private readonly resonanceDuration = 0.82;
  private readonly resonanceParticles: ResonanceParticle[] = [];
  private readonly breadcrumbDots: BreadcrumbStar[] = [];
  private trailFadeAlpha = 0;
  private trailFadingOut = false;
  private breadcrumbRefreshTimer = 0;
  private readonly dashSparks: DashSpark[] = [];
  private readonly kiboTrailSparks: KiboTrailSpark[] = [];
  private readonly dustPuffs: DustPuff[] = [];
  private readonly kibo: ReturnType<typeof buildStarKiboCompanion>;
  private readonly kiboPos = new THREE.Vector3();
  private readonly kiboVel = new THREE.Vector3();
  private kiboIdleTimer = 3.2;
  private kiboTwirlProgress = 0;
  private kiboTwirlActive = false;
  private kiboTwirlApexSparked = false;
  private readonly disposables: Array<{ dispose: () => void }> = [];

  private readonly keysDown = new Set<string>();
  private joystickVec: Vec2 = { x: 0, z: 0 };
  private pathQueue: Vec2[] = [];
  private pendingExhibitId: string | null = null;
  private stuckTimer = 0;
  private facing: FacingDir = 'up';
  private stridePhase = 0;
  private sparkCooldown = 0;
  private kiboSparkCooldown = 0;
  private sprintBlend = 0;
  private smoothVx = 0;
  private smoothVz = 0;
  private jumpHeight = 0;
  private jumpVel = 0;
  private onStep?: () => void;

  private readonly collisionRadius = 0.56;
  private readonly walkSpeed = 6.6;
  private readonly dashSpeed = 10.4;

  constructor(scene: THREE.Scene, onStep?: () => void) {
    this.onStep = onStep;
    this.group = new THREE.Group();
    this.position.y = this.activeRealm.getFloorHeightAt(this.position.x, this.position.z);
    this.group.position.copy(this.position);
    scene.add(this.group);

    // 脚底柔和接触影（随步幅腾空与跳跃高度动态缩放）
    const shadowTex = this.track(createShadowBlobTexture());
    this.shadowMat = this.track(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.68,
        depthWrite: false,
      }),
    );
    this.shadowMesh = new THREE.Mesh(this.track(new THREE.PlaneGeometry(1.38, 0.78)), this.shadowMat);
    this.shadowMesh.rotation.x = -Math.PI / 2;
    this.shadowMesh.position.y = 0.03;
    this.group.add(this.shadowMesh);

    // 随地图自动适配的柔光补光，保证主角明亮通透不发黑
    this.heroFillLight = new THREE.PointLight('#eef8ff', 2.0, 7.0, 1.5);
    this.heroFillLight.position.set(0.4, 2.4, 2.0);
    this.group.add(this.heroFillLight);

    this.spriteTex = this.loadSkinTexture(DEFAULT_HERO);
    this.applyFrameUV('up', 0);

    this.spriteMat = this.track(
      new THREE.MeshStandardMaterial({
        map: this.spriteTex,
        alphaTest: 0.45,
        roughness: 0.86,
        metalness: 0.04,
        side: THREE.DoubleSide,
      }),
    );
    this.spriteMesh = new THREE.Mesh(this.track(new THREE.PlaneGeometry(2.48, 2.48)), this.spriteMat);
    this.spriteMesh.position.y = 1.2;
    this.spriteMesh.rotation.x = -0.1;
    this.spriteMesh.castShadow = true;
    this.spriteMesh.receiveShadow = true;
    this.group.add(this.spriteMesh);

    // 蓝色星原风格悬浮星灵奇波伴侣
    this.kibo = buildStarKiboCompanion((item) => this.track(item));
    this.kiboPos.set(this.position.x + 1.15, this.position.y + 1.55, this.position.z + 0.65);
    this.kibo.root.position.copy(this.kiboPos);
    scene.add(this.kibo.root);

    // 目标脚下柔和呼吸的金色光环信标（外圈星环 + 内圈柔光）
    const starTex = this.track(createStarlightDiamondTexture());
    this.destRingMat = this.track(
      new THREE.MeshBasicMaterial({
        color: '#ffd96b',
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.destRing = new THREE.Mesh(this.track(new THREE.RingGeometry(0.36, 0.6, 32)), this.destRingMat);
    this.destRing.rotation.x = -Math.PI / 2;
    this.destRing.visible = false;
    scene.add(this.destRing);

    this.destInnerHaloMat = this.track(
      new THREE.MeshBasicMaterial({
        map: starTex,
        color: '#fff1b8',
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.destInnerHalo = new THREE.Mesh(this.track(new THREE.PlaneGeometry(0.95, 0.95)), this.destInnerHaloMat);
    this.destInnerHalo.rotation.x = -Math.PI / 2;
    this.destInnerHalo.visible = false;
    scene.add(this.destInnerHalo);

    // 抵达展台/寻路终点时的扩散星辉脉冲环
    this.arrivalPulseMat = this.track(
      new THREE.MeshBasicMaterial({
        color: '#ffe07a',
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.arrivalPulse = new THREE.Mesh(
      this.track(new THREE.RingGeometry(0.28, 0.56, 28)),
      this.arrivalPulseMat,
    );
    this.arrivalPulse.rotation.x = -Math.PI / 2;
    this.arrivalPulse.visible = false;
    scene.add(this.arrivalPulse);

    // 展台探索共鸣星环冲击波 + 14 颗螺旋上升星辉粒子池
    this.resonanceRingOuterMat = this.track(
      new THREE.MeshBasicMaterial({
        color: '#ffdf78',
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.resonanceRingOuter = new THREE.Mesh(
      this.track(new THREE.RingGeometry(0.32, 0.78, 36)),
      this.resonanceRingOuterMat,
    );
    this.resonanceRingOuter.rotation.x = -Math.PI / 2;
    this.resonanceRingOuter.visible = false;
    scene.add(this.resonanceRingOuter);

    this.resonanceRingInnerMat = this.track(
      new THREE.MeshBasicMaterial({
        color: '#fff4c8',
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.resonanceRingInner = new THREE.Mesh(
      this.track(new THREE.RingGeometry(0.16, 0.42, 32)),
      this.resonanceRingInnerMat,
    );
    this.resonanceRingInner.rotation.x = -Math.PI / 2;
    this.resonanceRingInner.visible = false;
    scene.add(this.resonanceRingInner);

    const resonanceGeo = this.track(new THREE.OctahedronGeometry(0.125, 0));
    for (let i = 0; i < 14; i++) {
      const mat = this.track(
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? '#ffe382' : '#fff8dc',
          transparent: true,
          opacity: 0,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      );
      const mesh = new THREE.Mesh(resonanceGeo, mat);
      mesh.visible = false;
      scene.add(mesh);
      this.resonanceParticles.push({
        mesh,
        mat,
        life: 0,
        maxLife: 1.0,
        centerX: 0,
        centerY: 0,
        centerZ: 0,
        angle: 0,
        angularVel: 0,
        radius: 0,
        radialVel: 0,
        height: 0,
        vy: 0,
        baseScale: 1,
      });
    }

    // 寻路流光金色星点导引池（12 颗复用发光菱形星点，随时间向前波浪脉动）
    const dotGeo = this.track(new THREE.PlaneGeometry(0.5, 0.5));
    for (let i = 0; i < 12; i++) {
      const mat = this.track(
        new THREE.MeshBasicMaterial({
          map: starTex,
          color: i % 2 === 0 ? '#ffe384' : '#fff4c2',
          transparent: true,
          opacity: 0,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      );
      const dot = new THREE.Mesh(dotGeo, mat);
      dot.rotation.x = -Math.PI / 2;
      dot.visible = false;
      scene.add(dot);
      this.breadcrumbDots.push({ mesh: dot, mat, active: false, indexRatio: 0 });
    }

    // 冲刺与抵达星光粒子池
    const sparkGeo = this.track(new THREE.OctahedronGeometry(0.11, 0));
    for (let i = 0; i < 22; i++) {
      const mat = this.track(
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? '#7ce4ff' : '#ffe382',
          transparent: true,
          opacity: 0,
          depthWrite: false,
        }),
      );
      const mesh = new THREE.Mesh(sparkGeo, mat);
      mesh.visible = false;
      scene.add(mesh);
      this.dashSparks.push({ mesh, mat, life: 0, maxLife: 0.45, vx: 0, vy: 0, vz: 0 });
    }

    // 星灵奇波专用苍蓝/流金小星尘拖尾池（复用贴图零 GC）
    for (let i = 0; i < 16; i++) {
      const mat = this.track(
        new THREE.SpriteMaterial({
          map: starTex,
          color: i % 2 === 0 ? '#76e8ff' : '#ffe382',
          transparent: true,
          opacity: 0,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      );
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      scene.add(sprite);
      this.kiboTrailSparks.push({
        sprite,
        mat,
        life: 0,
        maxLife: 0.48,
        vx: 0,
        vy: 0,
        vz: 0,
        baseScale: 0.28,
      });
    }

    // 脚步微尘粒子池（按地图染色，走路/冲刺时在靴后轻柔散开）
    const puffTex = this.track(createDustPuffTexture());
    for (let i = 0; i < 18; i++) {
      const mat = this.track(
        new THREE.SpriteMaterial({
          map: puffTex,
          color: '#f5efe2',
          transparent: true,
          opacity: 0,
          depthWrite: false,
        }),
      );
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      scene.add(sprite);
      this.dustPuffs.push({
        sprite,
        mat,
        life: 0,
        maxLife: 0.45,
        vx: 0,
        vy: 0,
        vz: 0,
        baseScale: 0.36,
        peakOpacity: 0.45,
      });
    }

    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
  }

  private track<T extends { dispose: () => void }>(item: T): T {
    this.disposables.push(item);
    return item;
  }

  private loadSkinTexture(skin: HeroSkin): THREE.Texture {
    const cached = this.skinTextures.get(skin.id);
    if (cached) {
      return cached;
    }
    const tex = this.track(this.texLoader.load(skin.sheetUrl));
    // 使用平滑双线性过滤，与高精动漫 NPC 质感保持同一水准
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.repeat.set(0.25, 0.25);
    this.skinTextures.set(skin.id, tex);
    return tex;
  }

  public cycleCharacter(): HeroSkin {
    this.currentSkinIndex = (this.currentSkinIndex + 1) % HERO_ROSTER.length;
    const skin = HERO_ROSTER[this.currentSkinIndex] ?? DEFAULT_HERO;
    this.spriteTex = this.loadSkinTexture(skin);
    this.spriteMat.map = this.spriteTex;
    this.spriteMat.needsUpdate = true;
    this.arrivalPulseMat.color.set(skin.auraHex);
    this.applyFrameUV(this.facing, 0);
    return skin;
  }

  private readonly handleKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    if (
      code === 'KeyW' ||
      code === 'KeyA' ||
      code === 'KeyS' ||
      code === 'KeyD' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'ShiftLeft' ||
      code === 'ShiftRight'
    ) {
      this.keysDown.add(code);
      if (code !== 'ShiftLeft' && code !== 'ShiftRight') {
        this.clearClickTarget();
      }
    }
  };

  private readonly handleKeyUp = (e: KeyboardEvent): void => {
    this.keysDown.delete(e.code);
  };

  private readonly handleBlur = (): void => {
    this.keysDown.clear();
    this.joystickVec = { x: 0, z: 0 };
  };

  public setJoystickInput(x: number, z: number): void {
    this.joystickVec = { x, z };
    if (Math.hypot(x, z) > 0.12) {
      this.clearClickTarget();
    }
  }

  public setRealm(realm: RealmDefinition): void {
    this.activeRealm = realm;
    if (realm.id === 'sakura') {
      this.heroFillLight.color.set('#fff3eb');
      this.heroFillLight.intensity = 2.1;
      this.heroFillLight.position.set(0.6, 2.4, 2.2);
      this.spriteMat.color.set('#fffaf7');
    } else if (realm.id === 'meadow') {
      this.heroFillLight.color.set('#fff4dc');
      this.heroFillLight.intensity = 2.15;
      this.heroFillLight.position.set(0.7, 2.5, 2.1);
      this.spriteMat.color.set('#fffcf5');
    } else if (realm.id === 'church') {
      this.heroFillLight.color.set('#ffe4b5');
      this.heroFillLight.intensity = 1.75;
      this.heroFillLight.position.set(0, 2.3, 1.8);
      this.spriteMat.color.set('#fff5e4');
    } else {
      // 黄昏星夜奇幻大厅：温暖柔和暮光正面补光，人物通透明亮
      this.heroFillLight.color.set('#fff1de');
      this.heroFillLight.intensity = 2.2;
      this.heroFillLight.position.set(0.5, 2.5, 2.2);
      this.spriteMat.color.set('#fffaf5');
    }
    this.teleportTo(realm.spawn.x, realm.spawn.z);
  }

  public setMoveTarget(x: number, z: number, exhibitId: string | null = null): void {
    const resolvedGoal = this.activeRealm.resolveCollision(x, z, this.collisionRadius);
    const waypoints = findWalkPath(
      { x: this.position.x, z: this.position.z },
      resolvedGoal,
      this.collisionRadius,
      this.activeRealm.bounds,
      this.activeRealm.colliders,
    );
    this.pathQueue = waypoints;
    this.pendingExhibitId = exhibitId;
    this.stuckTimer = 0;

    const finalPt = waypoints[waypoints.length - 1] ?? resolvedGoal;
    const y = this.activeRealm.getFloorHeightAt(finalPt.x, finalPt.z);
    this.destRing.position.set(finalPt.x, y + 0.05, finalPt.z);
    this.destRing.visible = true;
    this.destInnerHalo.position.set(finalPt.x, y + 0.055, finalPt.z);
    this.destInnerHalo.visible = true;
    this.trailFadingOut = false;
    this.trailFadeAlpha = 1;
    this.breadcrumbRefreshTimer = 0;
    this.refreshBreadcrumbs();
  }

  private refreshBreadcrumbs(): void {
    for (const dot of this.breadcrumbDots) {
      dot.active = false;
      dot.mesh.visible = false;
    }
    if (this.pathQueue.length === 0) {
      return;
    }
    // 沿当前位置到各路径点均匀采点展示 8~12 颗金色星辉流光导引点
    const chain: Vec2[] = [{ x: this.position.x, z: this.position.z }, ...this.pathQueue];
    let totalLen = 0;
    const segLens: number[] = [];
    for (let i = 0; i < chain.length - 1; i++) {
      const a = chain[i]!;
      const b = chain[i + 1]!;
      const l = Math.hypot(b.x - a.x, b.z - a.z);
      segLens.push(l);
      totalLen += l;
    }
    if (totalLen < 0.9) {
      return;
    }
    const desiredCount = Math.round(totalLen / 1.15);
    const minDots = totalLen >= 2.2 ? 8 : Math.max(2, Math.floor(totalLen / 0.55));
    const count = Math.min(this.breadcrumbDots.length, Math.max(minDots, desiredCount));
    for (let k = 0; k < count; k++) {
      const targetDist = ((k + 1) / (count + 1)) * totalLen;
      let accum = 0;
      for (let s = 0; s < segLens.length; s++) {
        const sl = segLens[s] ?? 0;
        if (accum + sl >= targetDist && sl > 1e-4) {
          const t = (targetDist - accum) / sl;
          const a = chain[s]!;
          const b = chain[s + 1]!;
          const px = a.x + (b.x - a.x) * t;
          const pz = a.z + (b.z - a.z) * t;
          const py = this.activeRealm.getFloorHeightAt(px, pz);
          const dot = this.breadcrumbDots[k];
          if (dot) {
            dot.mesh.position.set(px, py + 0.06, pz);
            dot.active = true;
            dot.indexRatio = k / Math.max(1, count - 1);
            dot.mesh.visible = true;
          }
          break;
        }
        accum += sl;
      }
    }
  }

  public clearClickTarget(immediate = false): void {
    this.pathQueue = [];
    this.pendingExhibitId = null;
    this.stuckTimer = 0;
    if (immediate) {
      this.trailFadeAlpha = 0;
      this.trailFadingOut = false;
      this.destRing.visible = false;
      this.destInnerHalo.visible = false;
      for (const dot of this.breadcrumbDots) {
        dot.active = false;
        dot.mesh.visible = false;
      }
    } else if (this.trailFadeAlpha > 0.01) {
      this.trailFadingOut = true;
    }
  }

  public teleportTo(x: number, z: number): void {
    this.clearClickTarget(true);
    this.arrivalPulseLife = 0;
    this.arrivalPulse.visible = false;
    this.resonanceLife = 0;
    this.resonanceRingOuter.visible = false;
    this.resonanceRingInner.visible = false;
    for (const p of this.resonanceParticles) {
      p.life = 0;
      p.mesh.visible = false;
    }
    for (const puff of this.dustPuffs) {
      puff.life = 0;
      puff.sprite.visible = false;
    }
    for (const sp of this.kiboTrailSparks) {
      sp.life = 0;
      sp.sprite.visible = false;
    }
    const resolved = this.activeRealm.resolveCollision(x, z, this.collisionRadius);
    this.position.set(
      resolved.x,
      this.activeRealm.getFloorHeightAt(resolved.x, resolved.z),
      resolved.z,
    );
    this.group.position.copy(this.position);
    this.kiboPos.set(this.position.x + 1.15, this.position.y + 1.55, this.position.z + 0.65);
    this.kiboVel.set(0, 0, 0);
    this.kiboTwirlActive = false;
    this.kiboTwirlProgress = 0;
    this.kibo.root.position.copy(this.kiboPos);
    this.kibo.root.rotation.set(0, 0, 0);
    this.smoothVx = 0;
    this.smoothVz = 0;
    this.sprintBlend = 0;
    this.jumpHeight = 0;
    this.jumpVel = 0;
    this.facing = 'up';
    this.stridePhase = 0;
    this.spriteMesh.scale.set(1, 1, 1);
    this.spriteMesh.position.y = 1.2;
    this.spriteMesh.rotation.z = 0;
    this.shadowMesh.scale.set(1, 1, 1);
    this.shadowMat.opacity = 0.68;
    this.applyFrameUV('up', 0);
  }

  /**
   * 自由探索干脆起跳：保持角色笔直不变形，落地触发脚步材质音与轻尘。
   */
  public triggerJump(): boolean {
    if (this.jumpHeight > 0.001 || this.jumpVel > 0) {
      return false;
    }
    this.jumpVel = 5.0;
    this.jumpHeight = 0.002;
    this.spawnDustPuff(false);
    return true;
  }

  /**
   * 展台探索共鸣特效：在目标脚下绽放金色扩散星环冲击波与 14 颗螺旋上升星辉粒子。
   */
  public triggerResonanceBurst(x: number, y: number, z: number, accentHex = '#ffd86b'): void {
    this.resonanceLife = this.resonanceDuration;

    this.resonanceRingOuter.position.set(x, y + 0.07, z);
    this.resonanceRingOuter.scale.set(0.5, 0.5, 1);
    this.resonanceRingOuterMat.opacity = 0.94;
    this.resonanceRingOuter.visible = true;

    this.resonanceRingInner.position.set(x, y + 0.085, z);
    this.resonanceRingInner.scale.set(0.38, 0.38, 1);
    this.resonanceRingInnerMat.color.set(accentHex);
    this.resonanceRingInnerMat.opacity = 0.92;
    this.resonanceRingInner.visible = true;

    const total = this.resonanceParticles.length;
    for (let i = 0; i < total; i++) {
      const p = this.resonanceParticles[i];
      if (!p) continue;
      const baseAngle = (i / total) * Math.PI * 2;
      p.maxLife = 0.88 + (i % 4) * 0.1;
      p.life = p.maxLife;
      p.centerX = x;
      p.centerY = y + 0.15;
      p.centerZ = z;
      p.angle = baseAngle + (Math.random() - 0.5) * 0.2;
      p.angularVel = (i % 2 === 0 ? 1 : -1) * (2.6 + Math.random() * 1.4);
      p.radius = 0.42 + (i % 3) * 0.16;
      p.radialVel = 0.95 + Math.random() * 0.75;
      p.height = 0.1 + (i % 3) * 0.12;
      p.vy = 2.0 + Math.random() * 1.35;
      p.baseScale = 0.75 + (i % 3) * 0.25;

      if (i % 3 === 0) {
        p.mat.color.set(accentHex);
      } else if (i % 3 === 1) {
        p.mat.color.set('#ffe27c');
      } else {
        p.mat.color.set('#fff9e2');
      }
      p.mat.opacity = 0.96;
      p.mesh.position.set(
        p.centerX + Math.cos(p.angle) * p.radius,
        p.centerY + p.height,
        p.centerZ + Math.sin(p.angle) * p.radius,
      );
      p.mesh.scale.setScalar(p.baseScale);
      p.mesh.visible = true;
    }
  }

  private spawnKiboTrailSpark(intense: boolean): void {
    const slot = this.kiboTrailSparks.find((s) => s.life <= 0);
    if (!slot) {
      return;
    }
    slot.maxLife = intense ? 0.46 + Math.random() * 0.14 : 0.36 + Math.random() * 0.1;
    slot.life = slot.maxLife;
    slot.baseScale = intense ? 0.32 + Math.random() * 0.14 : 0.22 + Math.random() * 0.08;
    slot.sprite.position.set(
      this.kiboPos.x + (Math.random() - 0.5) * 0.24,
      this.kiboPos.y + (Math.random() - 0.5) * 0.22,
      this.kiboPos.z + (Math.random() - 0.5) * 0.24,
    );
    slot.vx = -this.kiboVel.x * 0.12 + (Math.random() - 0.5) * 0.35;
    slot.vy = 0.28 + Math.random() * 0.35;
    slot.vz = -this.kiboVel.z * 0.12 + (Math.random() - 0.5) * 0.35;
    slot.mat.opacity = intense ? 0.92 : 0.65;
    slot.sprite.scale.setScalar(slot.baseScale);
    slot.sprite.visible = true;
  }

  private getRealmDustColor(): string {
    const id = this.activeRealm.id;
    if (id === 'church') {
      return Math.random() < 0.5 ? '#f7dfa4' : '#efe1be';
    }
    if (id === 'sakura') {
      return Math.random() < 0.6 ? '#ffd0e2' : '#fff0f5';
    }
    if (id === 'meadow') {
      return Math.random() < 0.55 ? '#d4ee9f' : '#f2f6c8';
    }
    return '#f4eee2';
  }

  private spawnDustPuff(isSprinting: boolean): void {
    const slot = this.dustPuffs.find((p) => p.life <= 0);
    if (!slot) {
      return;
    }
    const speed = Math.hypot(this.smoothVx, this.smoothVz);
    const backX = speed > 0.1 ? -this.smoothVx / speed : 0;
    const backZ = speed > 0.1 ? -this.smoothVz / speed : 0;

    slot.maxLife = isSprinting ? 0.42 + Math.random() * 0.14 : 0.34 + Math.random() * 0.12;
    slot.life = slot.maxLife;
    slot.baseScale = isSprinting ? 0.44 + Math.random() * 0.14 : 0.3 + Math.random() * 0.1;
    slot.peakOpacity = isSprinting ? 0.52 : 0.36;
    slot.mat.color.set(this.getRealmDustColor());

    slot.sprite.position.set(
      this.position.x + backX * 0.24 + (Math.random() - 0.5) * 0.28,
      this.position.y + 0.12 + Math.random() * 0.06,
      this.position.z + backZ * 0.24 + (Math.random() - 0.5) * 0.24,
    );
    slot.vx = backX * (isSprinting ? 0.85 : 0.4) + (Math.random() - 0.5) * 0.45;
    slot.vy = isSprinting ? 0.52 + Math.random() * 0.3 : 0.32 + Math.random() * 0.22;
    slot.vz = backZ * (isSprinting ? 0.85 : 0.4) + (Math.random() - 0.5) * 0.45;
    slot.sprite.scale.setScalar(slot.baseScale * 0.65);
    slot.mat.opacity = slot.peakOpacity;
    slot.sprite.visible = true;
  }

  private spawnDashSpark(origin?: THREE.Vector3, spread = 0.55): void {
    const slot = this.dashSparks.find((s) => s.life <= 0);
    if (!slot) {
      return;
    }
    const ox = origin ? origin.x : this.position.x;
    const oy = origin ? origin.y : this.position.y + 0.35;
    const oz = origin ? origin.z : this.position.z;

    slot.maxLife = 0.44;
    slot.life = slot.maxLife;
    slot.mesh.position.set(
      ox + (Math.random() - 0.5) * spread,
      oy + (Math.random() - 0.5) * 0.32,
      oz + (Math.random() - 0.5) * spread,
    );
    slot.vx = (Math.random() - 0.5) * 0.85;
    slot.vy = 0.7 + Math.random() * 0.65;
    slot.vz = (Math.random() - 0.5) * 0.85;
    slot.mesh.visible = true;
    slot.mat.opacity = 0.92;
  }

  private triggerArrivalPulse(x: number, z: number): void {
    const y = this.activeRealm.getFloorHeightAt(x, z);
    this.arrivalPulse.position.set(x, y + 0.055, z);
    this.arrivalPulse.scale.set(0.65, 0.65, 1);
    this.arrivalPulseMat.opacity = 0.86;
    this.arrivalPulse.visible = true;
    this.arrivalPulseLife = this.arrivalPulseDuration;

    const origin = new THREE.Vector3(x, y + 0.35, z);
    for (let i = 0; i < 3; i++) {
      this.spawnDashSpark(origin, 0.7);
    }
  }

  public update(dt: number, elapsed: number, controlsLocked: boolean): PlayerUpdateResult {
    let moveX = 0;
    let moveZ = 0;
    let arrivedAtExhibitId: string | null = null;
    let isDashing = false;
    let usingClickPath = false;

    if (!controlsLocked) {
      if (this.keysDown.has('KeyW') || this.keysDown.has('ArrowUp')) moveZ -= 1;
      if (this.keysDown.has('KeyS') || this.keysDown.has('ArrowDown')) moveZ += 1;
      if (this.keysDown.has('KeyA') || this.keysDown.has('ArrowLeft')) moveX -= 1;
      if (this.keysDown.has('KeyD') || this.keysDown.has('ArrowRight')) moveX += 1;

      if (Math.hypot(this.joystickVec.x, this.joystickVec.z) > 0.12) {
        moveX = this.joystickVec.x;
        moveZ = this.joystickVec.z;
      }

      isDashing = this.keysDown.has('ShiftLeft') || this.keysDown.has('ShiftRight');

      if (moveX === 0 && moveZ === 0 && this.pathQueue.length > 0) {
        usingClickPath = true;
        // 连续跳过已到达的中间拐点
        while (this.pathQueue.length > 0) {
          const nextWp = this.pathQueue[0]!;
          const dist = Math.hypot(nextWp.x - this.position.x, nextWp.z - this.position.z);
          const threshold = this.pathQueue.length === 1 ? 0.36 : 0.48;
          if (dist < threshold) {
            this.pathQueue.shift();
            if (this.pathQueue.length === 0) {
              arrivedAtExhibitId = this.pendingExhibitId;
              this.triggerArrivalPulse(nextWp.x, nextWp.z);
              this.clearClickTarget();
            } else {
              this.refreshBreadcrumbs();
            }
          } else {
            moveX = (nextWp.x - this.position.x) / dist;
            moveZ = (nextWp.z - this.position.z) / dist;
            break;
          }
        }
      }
    }

    const inputLen = Math.hypot(moveX, moveZ);
    const hasInput = inputLen > 0.05;

    // 冲刺混合系数平滑过渡，加速与收速都具备自然惯性
    const sprintTarget = hasInput && isDashing ? 1 : 0;
    const sprintRate = sprintTarget > this.sprintBlend ? 7.5 : 10.5;
    this.sprintBlend += (sprintTarget - this.sprintBlend) * (1 - Math.exp(-sprintRate * dt));
    if (this.sprintBlend < 0.005) {
      this.sprintBlend = 0;
    }

    let targetVx = 0;
    let targetVz = 0;

    if (hasInput) {
      const nx = moveX / Math.max(1, inputLen);
      const nz = moveZ / Math.max(1, inputLen);
      const speed = this.walkSpeed + (this.dashSpeed - this.walkSpeed) * this.sprintBlend;
      targetVx = nx * speed;
      targetVz = nz * speed;
    }

    // 柔和加减速惯性，告别生硬启停感
    const accel = hasInput ? 13.5 + this.sprintBlend * 4.5 : 18.5;
    const blend = 1 - Math.exp(-accel * dt);
    this.smoothVx += (targetVx - this.smoothVx) * blend;
    this.smoothVz += (targetVz - this.smoothVz) * blend;

    const currentSpeed = Math.hypot(this.smoothVx, this.smoothVz);
    const isMoving = currentSpeed > 0.28;
    const isSprinting = isMoving && this.sprintBlend > 0.32 && currentSpeed > this.walkSpeed * 1.05;

    // 自由探索干净跳跃物理（不挤压变形、不摇晃）
    if (this.jumpHeight > 0 || this.jumpVel > 0) {
      this.jumpHeight += this.jumpVel * dt;
      this.jumpVel -= 18.5 * dt;
      if (this.jumpHeight <= 0) {
        this.jumpHeight = 0;
        this.jumpVel = 0;
        this.onStep?.();
        this.spawnDustPuff(false);
      }
    }
    const isAirborne = this.jumpHeight > 0.001;

    let strideBob = 0;

    if (isMoving) {
      const nextPos = this.activeRealm.resolveCollision(
        this.position.x + this.smoothVx * dt,
        this.position.z + this.smoothVz * dt,
        this.collisionRadius,
      );

      const movedDist = Math.hypot(nextPos.x - this.position.x, nextPos.z - this.position.z);
      if (usingClickPath && movedDist < 0.005 && dt > 0) {
        this.stuckTimer += dt;
        // 若确实被障碍阻挡超过 0.25s 才取消路径，绝不在半路误触远处弹窗
        if (this.stuckTimer > 0.25) {
          if (this.pendingExhibitId) {
            const targetEx = this.activeRealm.exhibits.find((e) => e.id === this.pendingExhibitId);
            if (
              targetEx &&
              Math.hypot(this.position.x - targetEx.x, this.position.z - targetEx.z) <=
                targetEx.interactRadius + 0.8
            ) {
              arrivedAtExhibitId = this.pendingExhibitId;
              this.triggerArrivalPulse(this.position.x, this.position.z);
            }
          }
          this.clearClickTarget();
        }
      } else {
        this.stuckTimer = 0;
      }

      this.position.x = nextPos.x;
      this.position.z = nextPos.z;
      const targetY = this.activeRealm.getFloorHeightAt(nextPos.x, nextPos.z);
      this.position.y += (targetY - this.position.y) * Math.min(1, dt * 16);

      // 朝向带滞回区间，干脆自然切换，无夸张纸片压扁变形
      const absX = Math.abs(this.smoothVx);
      const absZ = Math.abs(this.smoothVz);
      const horizontalBias = this.facing === 'left' || this.facing === 'right' ? 0.82 : 1.25;
      const nextFacing: FacingDir =
        absX > absZ * horizontalBias
          ? this.smoothVx > 0
            ? 'right'
            : 'left'
          : this.smoothVz > 0
            ? 'down'
            : 'up';
      if (nextFacing !== this.facing) {
        this.facing = nextFacing;
      }

      // 真实位移驱动步态（与实际移动速度同步，消除滑步，克制自然的 0.018 步频起伏）
      const prevStep = Math.floor(this.stridePhase / Math.PI);
      this.stridePhase += movedDist * (1.95 - this.sprintBlend * 0.2);
      const nextStep = Math.floor(this.stridePhase / Math.PI);

      const cycle = DIR_WALK_CYCLE[this.facing];
      const cycleIdx = isAirborne ? 1 : Math.floor((this.stridePhase / Math.PI) * 2) % cycle.length;
      const col = cycle[cycleIdx] ?? 0;
      this.applyFrameUV(this.facing, col);

      if (!isAirborne) {
        const speedWeight = Math.min(1, currentSpeed / this.walkSpeed);
        strideBob = Math.abs(Math.sin(this.stridePhase)) * 0.018 * speedWeight;

        // 脚步声与微尘锁相到迈步触地节拍
        if (nextStep > prevStep) {
          this.onStep?.();
          this.spawnDustPuff(isSprinting);
        }
      }

      // 冲刺时在主角脚后与星灵伴侣尾迹同时洒出星辉粒子
      if (isSprinting) {
        this.sparkCooldown -= dt;
        if (this.sparkCooldown <= 0) {
          this.sparkCooldown = 0.055;
          this.spawnDashSpark();
        }
        this.kiboSparkCooldown -= dt;
        if (this.kiboSparkCooldown <= 0) {
          this.kiboSparkCooldown = 0.036;
          this.spawnKiboTrailSpark(true);
        }
      } else {
        this.kiboSparkCooldown -= dt;
        if (this.kiboSparkCooldown <= 0) {
          this.kiboSparkCooldown = 0.24;
          this.spawnKiboTrailSpark(false);
        }
      }

      // 自动步行寻路期间动态刷新前方流光星点，让脚下经过的星点自然消隐
      if (usingClickPath && this.pathQueue.length > 0) {
        this.breadcrumbRefreshTimer -= dt;
        if (this.breadcrumbRefreshTimer <= 0) {
          this.breadcrumbRefreshTimer = 0.14;
          this.refreshBreadcrumbs();
        }
      }
    } else {
      // 停步平稳归位站立帧，笔直沉稳不变形
      this.stridePhase = 0;
      this.applyFrameUV(this.facing, isAirborne ? 1 : 0);
    }

    // 正统 HD-2D 人物姿态：始终保持 1:1 比例笔直站立与行走，不做卡通橡胶挤压或左右摇晃
    this.spriteMesh.scale.set(1, 1, 1);
    this.spriteMesh.position.y = 1.2 + strideBob + this.jumpHeight;
    this.spriteMesh.rotation.z = 0;

    // 脚底阴影贴合坡道倾角，仅在跳跃腾空时自然略微收缩淡化
    const aheadY = this.activeRealm.getFloorHeightAt(this.position.x, this.position.z - 0.5);
    const behindY = this.activeRealm.getFloorHeightAt(this.position.x, this.position.z + 0.5);
    const slopeTilt = Math.atan2(aheadY - behindY, 1.0);
    const shadowScale = THREE.MathUtils.clamp(1.0 - this.jumpHeight * 0.22, 0.65, 1.0);
    this.shadowMesh.scale.set(shadowScale, shadowScale, 1);
    this.shadowMat.opacity = 0.68 * THREE.MathUtils.clamp(1 - this.jumpHeight * 0.22, 0.42, 1);
    this.shadowMesh.rotation.x = -Math.PI / 2 + slopeTilt;
    this.group.position.copy(this.position);

    // 星灵奇波待机偶尔欢快跃动旋转
    if (!isMoving && !controlsLocked) {
      if (this.kiboTwirlActive) {
        this.kiboTwirlProgress += dt / 0.72;
        if (!this.kiboTwirlApexSparked && this.kiboTwirlProgress >= 0.45) {
          this.kiboTwirlApexSparked = true;
          this.spawnKiboTrailSpark(true);
          this.spawnKiboTrailSpark(true);
        }
        if (this.kiboTwirlProgress >= 1) {
          this.kiboTwirlActive = false;
          this.kiboTwirlProgress = 0;
          this.kiboIdleTimer = 4.6 + Math.random() * 3.2;
        }
      } else {
        this.kiboIdleTimer -= dt;
        if (this.kiboIdleTimer <= 0) {
          this.kiboTwirlActive = true;
          this.kiboTwirlProgress = 0;
          this.kiboTwirlApexSparked = false;
        }
      }
    } else if (this.kiboTwirlActive) {
      this.kiboTwirlProgress = Math.min(1, this.kiboTwirlProgress + dt * 3.5);
      if (this.kiboTwirlProgress >= 1) {
        this.kiboTwirlActive = false;
        this.kiboTwirlProgress = 0;
        this.kiboIdleTimer = 3.8 + Math.random() * 2.4;
      }
    }

    // 更新星灵奇波伴侣的二阶弹性弹簧跟随（停步时有柔和弹性缓冲）与灵动姿态
    const twirlHop = this.kiboTwirlActive ? Math.sin(this.kiboTwirlProgress * Math.PI) * 0.42 : 0;
    const twirlSpin = this.kiboTwirlActive
      ? (1 - Math.cos(this.kiboTwirlProgress * Math.PI)) * Math.PI
      : 0;
    const sideOffset = this.facing === 'right' ? -1.15 : 1.15;
    const desiredKiboX = this.position.x + sideOffset + Math.sin(elapsed * 1.4) * 0.18;
    const desiredKiboY =
      this.position.y + 1.65 + this.sprintBlend * 0.14 + twirlHop + Math.sin(elapsed * 3.1) * 0.16;
    const desiredKiboZ = this.position.z + 0.55 + Math.cos(elapsed * 1.4) * 0.15;

    const springStiffness = 28 + this.sprintBlend * 26;
    const springDamping = 6.8 + this.sprintBlend * 3.2;
    this.kiboVel.x += ((desiredKiboX - this.kiboPos.x) * springStiffness - this.kiboVel.x * springDamping) * dt;
    this.kiboVel.y += ((desiredKiboY - this.kiboPos.y) * springStiffness - this.kiboVel.y * springDamping) * dt;
    this.kiboVel.z += ((desiredKiboZ - this.kiboPos.z) * springStiffness - this.kiboVel.z * springDamping) * dt;
    this.kiboPos.x += this.kiboVel.x * dt;
    this.kiboPos.y += this.kiboVel.y * dt;
    this.kiboPos.z += this.kiboVel.z * dt;
    this.kibo.root.position.copy(this.kiboPos);

    const wingSpeed = 7.5 + this.sprintBlend * 8 + (this.kiboTwirlActive ? 9 : 0);
    const wingAmp = 0.28 + this.sprintBlend * 0.12 + (this.kiboTwirlActive ? 0.14 : 0);
    const wingFlap = Math.sin(elapsed * wingSpeed) * wingAmp;
    this.kibo.leftWing.rotation.z = 0.65 + wingFlap;
    this.kibo.rightWing.rotation.z = -0.65 - wingFlap;
    this.kibo.halo.rotation.z = elapsed * (1.8 + this.sprintBlend * 2.8 + (this.kiboTwirlActive ? 3.5 : 0));
    const glowScale = 1.38 + this.sprintBlend * 0.34 + (this.kiboTwirlActive ? 0.24 : 0) + Math.sin(elapsed * 3.8) * 0.08;
    this.kibo.glowSprite.scale.set(glowScale, glowScale, 1);
    this.kibo.glowMat.opacity = Math.min(0.95, 0.62 + this.sprintBlend * 0.24 + (this.kiboTwirlActive ? 0.15 : 0));
    this.kibo.root.rotation.y = Math.sin(elapsed * 1.5) * 0.22 + twirlSpin;
    const bankZ = THREE.MathUtils.clamp(-this.kiboVel.x * 0.045, -0.32, 0.32);
    const pitchX = THREE.MathUtils.clamp(this.kiboVel.z * 0.032, -0.22, 0.22);
    this.kibo.root.rotation.z += (bankZ - this.kibo.root.rotation.z) * Math.min(1, dt * 10);
    this.kibo.root.rotation.x += (pitchX - this.kibo.root.rotation.x) * Math.min(1, dt * 10);

    // 更新冲刺星光粒子
    for (const sp of this.dashSparks) {
      if (sp.life <= 0) continue;
      sp.life -= dt;
      if (sp.life <= 0) {
        sp.mesh.visible = false;
        continue;
      }
      sp.mesh.position.x += sp.vx * dt;
      sp.mesh.position.y += sp.vy * dt;
      sp.mesh.position.z += sp.vz * dt;
      sp.mesh.rotation.y += dt * 4.5;
      const t = sp.life / sp.maxLife;
      sp.mat.opacity = t * 0.88;
      sp.mesh.scale.setScalar(0.5 + t * 0.7);
    }

    // 更新星灵奇波苍蓝/流金星尘拖尾
    const kiboDrag = Math.exp(-2.8 * dt);
    for (const sp of this.kiboTrailSparks) {
      if (sp.life <= 0) continue;
      sp.life -= dt;
      if (sp.life <= 0) {
        sp.sprite.visible = false;
        continue;
      }
      sp.vx *= kiboDrag;
      sp.vz *= kiboDrag;
      sp.sprite.position.x += sp.vx * dt;
      sp.sprite.position.y += sp.vy * dt;
      sp.sprite.position.z += sp.vz * dt;
      const t = sp.life / sp.maxLife;
      sp.mat.opacity = t * t * 0.9;
      sp.sprite.scale.setScalar(sp.baseScale * (0.35 + t * 0.85));
    }

    // 更新脚步微尘粒子
    const dustDrag = Math.exp(-3.4 * dt);
    for (const puff of this.dustPuffs) {
      if (puff.life <= 0) continue;
      puff.life -= dt;
      if (puff.life <= 0) {
        puff.sprite.visible = false;
        continue;
      }
      puff.vx *= dustDrag;
      puff.vz *= dustDrag;
      puff.sprite.position.x += puff.vx * dt;
      puff.sprite.position.y += puff.vy * dt;
      puff.sprite.position.z += puff.vz * dt;
      const t = puff.life / puff.maxLife;
      puff.mat.opacity = t * t * puff.peakOpacity;
      puff.sprite.scale.setScalar(puff.baseScale * (0.68 + (1 - t) * 0.92));
    }

    // 更新抵达扩散脉冲环
    if (this.arrivalPulseLife > 0) {
      this.arrivalPulseLife -= dt;
      if (this.arrivalPulseLife <= 0) {
        this.arrivalPulse.visible = false;
      } else {
        const progress = 1 - this.arrivalPulseLife / this.arrivalPulseDuration;
        const eased = 1 - (1 - progress) * (1 - progress);
        const s = 0.65 + eased * 1.55;
        this.arrivalPulse.scale.set(s, s, 1);
        this.arrivalPulseMat.opacity = (1 - progress) * 0.82;
      }
    }

    // 更新展台探索共鸣星环冲击波
    if (this.resonanceLife > 0) {
      this.resonanceLife -= dt;
      if (this.resonanceLife <= 0) {
        this.resonanceRingOuter.visible = false;
        this.resonanceRingInner.visible = false;
      } else {
        const progress = 1 - this.resonanceLife / this.resonanceDuration;
        const easeOut = 1 - Math.pow(1 - progress, 3);
        const outerScale = 0.5 + easeOut * 3.0;
        this.resonanceRingOuter.scale.set(outerScale, outerScale, 1);
        this.resonanceRingOuterMat.opacity = Math.pow(1 - progress, 1.4) * 0.92;

        const innerProg = Math.min(1, progress * 1.18);
        const innerEase = 1 - Math.pow(1 - innerProg, 2.5);
        const innerScale = 0.38 + innerEase * 2.15;
        this.resonanceRingInner.scale.set(innerScale, innerScale, 1);
        this.resonanceRingInnerMat.opacity = Math.pow(1 - innerProg, 1.6) * 0.85;
      }
    }

    // 更新展台共鸣 14 颗螺旋上升星辉粒子
    for (const p of this.resonanceParticles) {
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.mesh.visible = false;
        continue;
      }
      const t = p.life / p.maxLife;
      p.angle += p.angularVel * dt;
      p.radius += p.radialVel * dt * (0.35 + t * 0.65);
      p.height += p.vy * dt * (0.45 + t * 0.55);
      p.mesh.position.set(
        p.centerX + Math.cos(p.angle) * p.radius,
        p.centerY + p.height,
        p.centerZ + Math.sin(p.angle) * p.radius,
      );
      p.mesh.rotation.y += dt * 6.5;
      p.mesh.rotation.x += dt * 4.2;
      p.mat.opacity = Math.min(1, t * 1.35) * 0.95;
      p.mesh.scale.setScalar(p.baseScale * (0.25 + t * 0.85));
    }

    // 更新金色星辉流光导引线与呼吸目标信标（含优雅淡出）
    if (this.trailFadingOut) {
      this.trailFadeAlpha = Math.max(0, this.trailFadeAlpha - dt * 3.1);
      if (this.trailFadeAlpha <= 0.005) {
        this.trailFadeAlpha = 0;
        this.trailFadingOut = false;
        this.destRing.visible = false;
        this.destInnerHalo.visible = false;
        for (const dot of this.breadcrumbDots) {
          dot.active = false;
          dot.mesh.visible = false;
        }
      }
    }

    if (this.trailFadeAlpha > 0) {
      const alpha = this.trailFadeAlpha;
      const ringBreath = 0.92 + Math.sin(elapsed * 5.2) * 0.14;
      this.destRing.scale.set(ringBreath, ringBreath, 1);
      this.destRing.rotation.z = elapsed * 0.7;
      this.destRingMat.opacity = (0.72 + Math.sin(elapsed * 5.2) * 0.18) * alpha;

      const haloBreath = 0.85 + Math.sin(elapsed * 5.2 + 0.8) * 0.2;
      this.destInnerHalo.scale.set(haloBreath, haloBreath, 1);
      this.destInnerHalo.rotation.z = -elapsed * 1.1;
      this.destInnerHaloMat.opacity = (0.58 + Math.sin(elapsed * 5.2) * 0.22) * alpha;

      // 沿路径由近及远向前流动的金色波浪脉动，越靠近目标信标越明亮
      for (let i = 0; i < this.breadcrumbDots.length; i++) {
        const dot = this.breadcrumbDots[i];
        if (!dot || !dot.active) continue;
        const wave = 0.5 + 0.5 * Math.sin(elapsed * 6.8 - i * 0.72);
        const leadBoost = 0.85 + dot.indexRatio * 0.22;
        const scale = (0.68 + wave * 0.56) * leadBoost;
        dot.mesh.scale.set(scale, scale, 1);
        dot.mesh.rotation.z = elapsed * 1.35 + i * 0.52;
        dot.mat.opacity = Math.min(1, (0.38 + wave * 0.58) * leadBoost) * alpha;
      }
    }

    return {
      position: this.position,
      velocityX: this.smoothVx,
      velocityZ: this.smoothVz,
      isMoving,
      isSprinting,
      arrivedAtExhibitId,
    };
  }

  private applyFrameUV(dir: FacingDir, col: number): void {
    const row = DIR_ROW[dir];
    this.spriteTex.offset.set(col * 0.25, 1 - (row + 1) * 0.25);
  }

  public dispose(scene: THREE.Scene): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    scene.remove(this.group);
    scene.remove(this.destRing);
    scene.remove(this.destInnerHalo);
    scene.remove(this.arrivalPulse);
    scene.remove(this.resonanceRingOuter);
    scene.remove(this.resonanceRingInner);
    scene.remove(this.kibo.root);
    for (const p of this.resonanceParticles) {
      scene.remove(p.mesh);
    }
    for (const dot of this.breadcrumbDots) {
      scene.remove(dot.mesh);
    }
    for (const sp of this.dashSparks) {
      scene.remove(sp.mesh);
    }
    for (const sp of this.kiboTrailSparks) {
      scene.remove(sp.sprite);
    }
    for (const puff of this.dustPuffs) {
      scene.remove(puff.sprite);
    }
    for (const item of this.disposables) {
      item.dispose();
    }
  }
}
