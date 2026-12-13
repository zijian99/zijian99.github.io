import * as THREE from 'three';
import { createShadowBlobTexture } from '../art/pixelTextures';
import { PALACE_REALM, type Vec2 } from './palaceLayout';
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
  name: 'Azure Swordsman',
  shortLabel: 'Azure',
  sheetUrl: './art/hero-walk-sheet.png?v=5',
  portraitUrl: './art/hero-portrait.png?v=5',
  auraHex: '#6ce2ff',
};

export const HERO_ROSTER: readonly HeroSkin[] = [
  DEFAULT_HERO,
  {
    id: 'soldier',
    name: 'SOLDIER 1st',
    shortLabel: 'SOLDIER',
    sheetUrl: './art/soldier-walk-sheet.png?v=5',
    portraitUrl: './art/soldier-portrait.png?v=5',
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
  private readonly disposables: Array<{ dispose: () => void }> = [];

  private readonly keysDown = new Set<string>();
  private joystickVec: Vec2 = { x: 0, z: 0 };
  private clickTarget: Vec2 | null = null;
  private pendingExhibitId: string | null = null;
  private facing: FacingDir = 'up';
  private walkAnimTimer = 0;
  private stepSoundCooldown = 0;
  private onStep?: () => void;

  private readonly collisionRadius = 0.56;
  private readonly walkSpeed = 6.4;
  private readonly dashSpeed = 9.8;

  constructor(scene: THREE.Scene, onStep?: () => void) {
    this.onStep = onStep;
    this.group = new THREE.Group();
    this.position.y = this.activeRealm.getFloorHeightAt(this.position.x, this.position.z);
    this.group.position.copy(this.position);
    scene.add(this.group);

    // Grounded soft contact shadow beneath boots (no floating arcade ring)
    const shadowTex = this.track(createShadowBlobTexture());
    const shadowMat = this.track(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      }),
    );
    this.shadowMesh = new THREE.Mesh(this.track(new THREE.PlaneGeometry(1.38, 0.78)), shadowMat);
    this.shadowMesh.rotation.x = -Math.PI / 2;
    this.shadowMesh.position.y = 0.03;
    this.group.add(this.shadowMesh);

    // Realm-adaptive gentle bounce fill so the hero shares each map's exact lighting & color temperature
    this.heroFillLight = new THREE.PointLight('#dceeff', 1.5, 6.5, 1.6);
    this.heroFillLight.position.set(0, 2.3, 1.8);
    this.group.add(this.heroFillLight);

    // Preload initial 4x4 animated walk sheet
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
    // 开启真投影：让角色在地面投下与太阳方向一致的真实轮廓阴影，融入 3D 场景
    this.spriteMesh.castShadow = true;
    this.spriteMesh.receiveShadow = true;
    this.group.add(this.spriteMesh);

    // Click-to-move luminous cyan target ring
    this.destRingMat = this.track(
      new THREE.MeshBasicMaterial({
        color: '#7be4ff',
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    this.destRing = new THREE.Mesh(this.track(new THREE.RingGeometry(0.32, 0.52, 24)), this.destRingMat);
    this.destRing.rotation.x = -Math.PI / 2;
    this.destRing.visible = false;
    scene.add(this.destRing);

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
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.LinearFilter;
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
      // 柔和春日天空与樱花环境反射，避免角色背光发黑与明亮坡道脱节
      this.heroFillLight.color.set('#fff3eb');
      this.heroFillLight.intensity = 2.1;
      this.heroFillLight.position.set(0.6, 2.4, 2.2);
      this.spriteMat.color.set('#fffaf7');
    } else if (realm.id === 'church') {
      this.heroFillLight.color.set('#ffe4b5');
      this.heroFillLight.intensity = 1.6;
      this.heroFillLight.position.set(0, 2.3, 1.8);
      this.spriteMat.color.set('#fff3df');
    } else {
      this.heroFillLight.color.set('#cfe8ff');
      this.heroFillLight.intensity = 1.5;
      this.heroFillLight.position.set(0, 2.2, 1.6);
      this.spriteMat.color.set('#ffffff');
    }
    this.teleportTo(realm.spawn.x, realm.spawn.z);
  }

  public setMoveTarget(x: number, z: number, exhibitId: string | null = null): void {
    const resolved = this.activeRealm.resolveCollision(x, z, this.collisionRadius);
    this.clickTarget = resolved;
    this.pendingExhibitId = exhibitId;
    const y = this.activeRealm.getFloorHeightAt(resolved.x, resolved.z);
    this.destRing.position.set(resolved.x, y + 0.04, resolved.z);
    this.destRing.visible = true;
    this.destRingMat.opacity = 0.85;
  }

  public clearClickTarget(): void {
    this.clickTarget = null;
    this.pendingExhibitId = null;
    this.destRing.visible = false;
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
    this.facing = 'up';
    this.walkAnimTimer = 0;
    this.applyFrameUV('up', 0);
  }

  public update(dt: number, elapsed: number, controlsLocked: boolean): PlayerUpdateResult {
    let moveX = 0;
    let moveZ = 0;
    let arrivedAtExhibitId: string | null = null;
    let isDashing = false;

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

      if (moveX === 0 && moveZ === 0 && this.clickTarget) {
        const dx = this.clickTarget.x - this.position.x;
        const dz = this.clickTarget.z - this.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.35) {
          arrivedAtExhibitId = this.pendingExhibitId;
          this.clearClickTarget();
        } else {
          moveX = dx / dist;
          moveZ = dz / dist;
        }
      }
    }

    const inputLen = Math.hypot(moveX, moveZ);
    const isMoving = inputLen > 0.05;
    let vx = 0;
    let vz = 0;

    if (isMoving) {
      const nx = moveX / Math.max(1, inputLen);
      const nz = moveZ / Math.max(1, inputLen);
      const speed = isDashing ? this.dashSpeed : this.walkSpeed;
      vx = nx * speed;
      vz = nz * speed;

      const nextPos = this.activeRealm.resolveCollision(
        this.position.x + vx * dt,
        this.position.z + vz * dt,
        this.collisionRadius,
      );

      const movedDist = Math.hypot(nextPos.x - this.position.x, nextPos.z - this.position.z);
      if (this.clickTarget && movedDist < 0.004 && dt > 0) {
        arrivedAtExhibitId = this.pendingExhibitId;
        this.clearClickTarget();
      }

      this.position.x = nextPos.x;
      this.position.z = nextPos.z;
      const targetY = this.activeRealm.getFloorHeightAt(nextPos.x, nextPos.z);
      this.position.y += (targetY - this.position.y) * Math.min(1, dt * 16);

      if (Math.abs(nx) > Math.abs(nz) * 1.15) {
        this.facing = nx > 0 ? 'right' : 'left';
      } else {
        this.facing = nz > 0 ? 'down' : 'up';
      }

      // Classic JRPG 4-beat stride cadence per direction
      const fps = isDashing ? 9.5 : 6.5;
      this.walkAnimTimer += dt * fps;
      const cycle = DIR_WALK_CYCLE[this.facing];
      const cycleIdx = Math.floor(this.walkAnimTimer) % cycle.length;
      const col = cycle[cycleIdx] ?? 0;
      this.applyFrameUV(this.facing, col);

      this.spriteMesh.position.y = 1.2;
      this.spriteMesh.rotation.z = 0;

      this.stepSoundCooldown -= dt;
      if (this.stepSoundCooldown <= 0) {
        this.stepSoundCooldown = isDashing ? 0.22 : 0.3;
        this.onStep?.();
      }
    } else {
      this.walkAnimTimer = 0;
      this.stepSoundCooldown = 0.08;
      this.applyFrameUV(this.facing, 0);
      this.spriteMesh.position.y = 1.2 + Math.sin(elapsed * 2.2) * 0.01;
      this.spriteMesh.rotation.z = 0;
    }

    // 贴合坡道倾角，避免上坡时脚底阴影半截穿地或悬空
    const aheadY = this.activeRealm.getFloorHeightAt(this.position.x, this.position.z - 0.5);
    const behindY = this.activeRealm.getFloorHeightAt(this.position.x, this.position.z + 0.5);
    const slopeTilt = Math.atan2(aheadY - behindY, 1.0);
    this.shadowMesh.rotation.x = -Math.PI / 2 + slopeTilt;

    this.group.position.copy(this.position);

    if (this.destRing.visible) {
      const pulse = 0.92 + Math.sin(elapsed * 8) * 0.14;
      this.destRing.scale.set(pulse, pulse, 1);
    }

    return {
      position: this.position,
      velocityX: vx,
      velocityZ: vz,
      isMoving,
      arrivedAtExhibitId,
    };
  }

  private applyFrameUV(dir: FacingDir, col: number): void {
    const row = DIR_ROW[dir];
    // Three.js Texture UV 原点在左下角，row 0 (down) 位于图片顶部即 offset.y = 0.75
    this.spriteTex.offset.set(col * 0.25, 1 - (row + 1) * 0.25);
  }

  public dispose(scene: THREE.Scene): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    scene.remove(this.group);
    scene.remove(this.destRing);
    for (const item of this.disposables) {
      item.dispose();
    }
  }
}
