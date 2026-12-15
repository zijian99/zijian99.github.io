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

/**
 * 构建蓝色星原风格的跟随伙伴「星灵奇波 (Star-Kibo)」：
 * 柔软弹簧跟随主角肩后，冲刺时欢快加速并留下星光粒子，极大提升探索陪伴感。
 */
function buildStarKiboCompanion(
  track: <T extends { dispose: () => void }>(item: T) => T,
): {
  root: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  halo: THREE.Mesh;
  light: THREE.PointLight;
} {
  const root = new THREE.Group();

  // 圆润莹白淡蓝身体
  const bodyMat = track(
    new THREE.MeshStandardMaterial({
      color: '#eaf9ff',
      emissive: new THREE.Color('#6ad8ff'),
      emissiveIntensity: 0.45,
      roughness: 0.25,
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
      color: '#7ce4ff',
      emissive: new THREE.Color('#47c4ff'),
      emissiveIntensity: 0.7,
      roughness: 0.2,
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
        color: '#ffd966',
        emissive: new THREE.Color('#ffb938'),
        emissiveIntensity: 0.9,
        roughness: 0.25,
        metalness: 0.6,
      }),
    ),
  );
  halo.rotation.x = Math.PI / 2;
  halo.position.y = 0.36;
  root.add(halo);

  const light = new THREE.PointLight('#7ce4ff', 1.8, 4.5, 1.8);
  light.position.set(0, 0.1, 0.2);
  root.add(light);

  return { root, leftWing, rightWing, halo, light };
}

export class PlayerController {
  public readonly group: THREE.Group;
  public readonly position = new THREE.Vector3(PALACE_REALM.spawn.x, 0, PALACE_REALM.spawn.z);

  private activeRealm: RealmDefinition = PALACE_REALM;

  private spriteTex: THREE.Texture;
  private readonly spriteMat: THREE.MeshStandardMaterial;
  private readonly shadowMesh: THREE.Mesh;
  private readonly heroFillLight: THREE.PointLight;
  private readonly skinTextures = new Map<string, THREE.Texture>();
  private readonly texLoader = new THREE.TextureLoader();
  private currentSkinIndex = 0;
  private readonly spriteMesh: THREE.Mesh;
  private readonly destRing: THREE.Mesh;
  private readonly destRingMat: THREE.MeshBasicMaterial;
  private readonly breadcrumbDots: THREE.Mesh[] = [];
  private readonly dashSparks: DashSpark[] = [];
  private readonly kibo: ReturnType<typeof buildStarKiboCompanion>;
  private readonly kiboPos = new THREE.Vector3();
  private readonly disposables: Array<{ dispose: () => void }> = [];

  private readonly keysDown = new Set<string>();
  private joystickVec: Vec2 = { x: 0, z: 0 };
  private pathQueue: Vec2[] = [];
  private pendingExhibitId: string | null = null;
  private stuckTimer = 0;
  private facing: FacingDir = 'up';
  private walkAnimTimer = 0;
  private stepSoundCooldown = 0;
  private sparkCooldown = 0;
  private smoothVx = 0;
  private smoothVz = 0;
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

    // 脚底柔和接触影
    const shadowTex = this.track(createShadowBlobTexture());
    const shadowMat = this.track(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.68,
        depthWrite: false,
      }),
    );
    this.shadowMesh = new THREE.Mesh(this.track(new THREE.PlaneGeometry(1.38, 0.78)), shadowMat);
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

    // 点击移动星辉光环
    this.destRingMat = this.track(
      new THREE.MeshBasicMaterial({
        color: '#52d6ff',
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    this.destRing = new THREE.Mesh(this.track(new THREE.RingGeometry(0.3, 0.52, 24)), this.destRingMat);
    this.destRing.rotation.x = -Math.PI / 2;
    this.destRing.visible = false;
    scene.add(this.destRing);

    // 寻路星光指引点池（最多 10 颗沿路径贴地发光）
    const dotGeo = this.track(new THREE.CircleGeometry(0.13, 12));
    const dotMat = this.track(
      new THREE.MeshBasicMaterial({
        color: '#a8ecff',
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    for (let i = 0; i < 10; i++) {
      const dot = new THREE.Mesh(dotGeo, dotMat);
      dot.rotation.x = -Math.PI / 2;
      dot.visible = false;
      scene.add(dot);
      this.breadcrumbDots.push(dot);
    }

    // 冲刺星光粒子池
    const sparkGeo = this.track(new THREE.OctahedronGeometry(0.11, 0));
    for (let i = 0; i < 14; i++) {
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
      // 晴空星原圣殿：明亮暖阳 + 天空漫反射
      this.heroFillLight.color.set('#eef9ff');
      this.heroFillLight.intensity = 2.05;
      this.heroFillLight.position.set(0.5, 2.5, 2.0);
      this.spriteMat.color.set('#ffffff');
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
    this.destRing.position.set(finalPt.x, y + 0.045, finalPt.z);
    this.destRing.visible = true;
    this.destRingMat.opacity = 0.88;
    this.refreshBreadcrumbs();
  }

  private refreshBreadcrumbs(): void {
    for (const dot of this.breadcrumbDots) {
      dot.visible = false;
    }
    if (this.pathQueue.length === 0) {
      return;
    }
    // 沿当前位置到各路径点均匀采点展示星光指引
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
    if (totalLen < 1.2) {
      return;
    }
    const count = Math.min(this.breadcrumbDots.length, Math.max(1, Math.floor(totalLen / 1.45)));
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
            dot.position.set(px, py + 0.045, pz);
            dot.visible = true;
          }
          break;
        }
        accum += sl;
      }
    }
  }

  public clearClickTarget(): void {
    this.pathQueue = [];
    this.pendingExhibitId = null;
    this.stuckTimer = 0;
    this.destRing.visible = false;
    for (const dot of this.breadcrumbDots) {
      dot.visible = false;
    }
  }

  public teleportTo(x: number, z: number): void {
    this.clearClickTarget();
    const resolved = this.activeRealm.resolveCollision(x, z, this.collisionRadius);
    this.position.set(
      resolved.x,
      this.activeRealm.getFloorHeightAt(resolved.x, resolved.z),
      resolved.z,
    );
    this.group.position.copy(this.position);
    this.kiboPos.set(this.position.x + 1.15, this.position.y + 1.55, this.position.z + 0.65);
    this.kibo.root.position.copy(this.kiboPos);
    this.smoothVx = 0;
    this.smoothVz = 0;
    this.facing = 'up';
    this.walkAnimTimer = 0;
    this.applyFrameUV('up', 0);
  }

  private spawnDashSpark(): void {
    const slot = this.dashSparks.find((s) => s.life <= 0);
    if (!slot) {
      return;
    }
    slot.maxLife = 0.42;
    slot.life = slot.maxLife;
    slot.mesh.position.set(
      this.position.x + (Math.random() - 0.5) * 0.55,
      this.position.y + 0.25 + Math.random() * 0.45,
      this.position.z + (Math.random() - 0.5) * 0.45,
    );
    slot.vx = (Math.random() - 0.5) * 0.7;
    slot.vy = 0.8 + Math.random() * 0.6;
    slot.vz = (Math.random() - 0.5) * 0.7;
    slot.mesh.visible = true;
    slot.mat.opacity = 0.92;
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
    let targetVx = 0;
    let targetVz = 0;

    if (hasInput) {
      const nx = moveX / Math.max(1, inputLen);
      const nz = moveZ / Math.max(1, inputLen);
      const speed = isDashing ? this.dashSpeed : this.walkSpeed;
      targetVx = nx * speed;
      targetVz = nz * speed;
    }

    // 柔和加减速惯性，告别生硬启停感
    const accel = hasInput ? 16 : 20;
    const blend = 1 - Math.exp(-accel * dt);
    this.smoothVx += (targetVx - this.smoothVx) * blend;
    this.smoothVz += (targetVz - this.smoothVz) * blend;

    const currentSpeed = Math.hypot(this.smoothVx, this.smoothVz);
    const isMoving = currentSpeed > 0.28;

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

      // 朝向带滞回区间，防止斜向走动时左右/上下高频抖动切换
      const absX = Math.abs(this.smoothVx);
      const absZ = Math.abs(this.smoothVz);
      const horizontalBias = this.facing === 'left' || this.facing === 'right' ? 0.82 : 1.25;
      if (absX > absZ * horizontalBias) {
        this.facing = this.smoothVx > 0 ? 'right' : 'left';
      } else {
        this.facing = this.smoothVz > 0 ? 'down' : 'up';
      }

      const fps = isDashing ? 9.8 : 6.8;
      this.walkAnimTimer += dt * fps;
      const cycle = DIR_WALK_CYCLE[this.facing];
      const cycleIdx = Math.floor(this.walkAnimTimer) % cycle.length;
      const col = cycle[cycleIdx] ?? 0;
      this.applyFrameUV(this.facing, col);

      // 走路轻微弹跳节奏
      const strideBob = Math.abs(Math.sin(this.walkAnimTimer * Math.PI * 0.5)) * (isDashing ? 0.06 : 0.035);
      this.spriteMesh.position.y = 1.2 + strideBob;
      this.spriteMesh.rotation.z = 0;

      this.stepSoundCooldown -= dt;
      if (this.stepSoundCooldown <= 0) {
        this.stepSoundCooldown = isDashing ? 0.21 : 0.3;
        this.onStep?.();
      }

      // 冲刺时洒出星辉尾迹粒子
      if (isDashing) {
        this.sparkCooldown -= dt;
        if (this.sparkCooldown <= 0) {
          this.sparkCooldown = 0.055;
          this.spawnDashSpark();
        }
      }
    } else {
      this.walkAnimTimer = 0;
      this.stepSoundCooldown = 0.08;
      this.applyFrameUV(this.facing, 0);
      this.spriteMesh.position.y = 1.2 + Math.sin(elapsed * 2.4) * 0.014;
      this.spriteMesh.rotation.z = 0;
    }

    // 贴合坡道倾角
    const aheadY = this.activeRealm.getFloorHeightAt(this.position.x, this.position.z - 0.5);
    const behindY = this.activeRealm.getFloorHeightAt(this.position.x, this.position.z + 0.5);
    const slopeTilt = Math.atan2(aheadY - behindY, 1.0);
    this.shadowMesh.rotation.x = -Math.PI / 2 + slopeTilt;
    this.group.position.copy(this.position);

    // 更新星灵奇波伴侣的弹簧跟随与灵动拍翅
    const sideOffset = this.facing === 'right' ? -1.15 : 1.15;
    const desiredKiboX = this.position.x + sideOffset + Math.sin(elapsed * 1.4) * 0.18;
    const desiredKiboY = this.position.y + 1.65 + Math.sin(elapsed * 3.1) * 0.16;
    const desiredKiboZ = this.position.z + 0.55 + Math.cos(elapsed * 1.4) * 0.15;
    const kiboFollow = 1 - Math.exp(-(isDashing ? 6.5 : 4.2) * dt);
    this.kiboPos.x += (desiredKiboX - this.kiboPos.x) * kiboFollow;
    this.kiboPos.y += (desiredKiboY - this.kiboPos.y) * kiboFollow;
    this.kiboPos.z += (desiredKiboZ - this.kiboPos.z) * kiboFollow;
    this.kibo.root.position.copy(this.kiboPos);
    const wingFlap = Math.sin(elapsed * (isDashing ? 14 : 7.5)) * 0.28;
    this.kibo.leftWing.rotation.z = 0.65 + wingFlap;
    this.kibo.rightWing.rotation.z = -0.65 - wingFlap;
    this.kibo.halo.rotation.z = elapsed * 1.8;
    this.kibo.root.rotation.y = Math.sin(elapsed * 1.5) * 0.22;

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

    if (this.destRing.visible) {
      const pulse = 0.92 + Math.sin(elapsed * 8) * 0.14;
      this.destRing.scale.set(pulse, pulse, 1);
    }

    return {
      position: this.position,
      velocityX: this.smoothVx,
      velocityZ: this.smoothVz,
      isMoving,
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
    scene.remove(this.kibo.root);
    for (const dot of this.breadcrumbDots) {
      scene.remove(dot);
    }
    for (const sp of this.dashSparks) {
      scene.remove(sp.mesh);
    }
    for (const item of this.disposables) {
      item.dispose();
    }
  }
}
