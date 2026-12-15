import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import type { RealmId } from './realmTypes';

export type GraphicsQuality = 'high' | 'medium' | 'low';

/**
 * 蓝色星原（Azur Promilia）× HD-2D 晴空星辉移轴景深 + 明亮动漫调色 Shader
 */
const HD2D_TILTSHIFT_SHADER = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uResolution: { value: new THREE.Vector2(1280, 720) },
    uFocusY: { value: 0.44 },
    uFocusRange: { value: 0.26 },
    uBlurStrength: { value: 1.15 },
    uVignette: { value: 0.14 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec2 uResolution;
    uniform float uFocusY;
    uniform float uFocusRange;
    uniform float uBlurStrength;
    uniform float uVignette;
    varying vec2 vUv;

    void main() {
      float distFromFocus = max(0.0, abs(vUv.y - uFocusY) - uFocusRange);
      float blurFactor = smoothstep(0.0, 0.36, distFromFocus) * uBlurStrength;
      vec2 texel = 1.0 / uResolution;

      vec4 color = texture2D(tDiffuse, vUv) * 0.24;
      if (blurFactor > 0.02) {
        vec2 o1 = vec2(1.4, 0.6) * texel * blurFactor;
        vec2 o2 = vec2(-0.6, 1.4) * texel * blurFactor;
        vec2 o3 = vec2(2.6, -1.2) * texel * blurFactor;
        vec2 o4 = vec2(-1.2, -2.6) * texel * blurFactor;

        color += texture2D(tDiffuse, vUv + o1) * 0.11;
        color += texture2D(tDiffuse, vUv - o1) * 0.11;
        color += texture2D(tDiffuse, vUv + o2) * 0.11;
        color += texture2D(tDiffuse, vUv - o2) * 0.11;
        color += texture2D(tDiffuse, vUv + o3) * 0.08;
        color += texture2D(tDiffuse, vUv - o3) * 0.08;
        color += texture2D(tDiffuse, vUv + o4) * 0.08;
        color += texture2D(tDiffuse, vUv - o4) * 0.08;
      } else {
        color = texture2D(tDiffuse, vUv);
      }

      // 明亮晴空动漫调色：暖日高光 + 清澈天青暗部，避免暗沉发闷
      float luma = dot(color.rgb, vec3(0.299, 0.587, 0.114));
      vec3 sunlitHigh = vec3(1.04, 1.02, 0.97);
      vec3 skyShadow = vec3(0.95, 0.99, 1.06);
      color.rgb *= mix(skyShadow, sunlitHigh, smoothstep(0.2, 0.85, luma));

      vec2 centered = vUv - 0.5;
      float vig = 1.0 - dot(centered, centered) * uVignette * 1.4;
      color.rgb *= clamp(vig, 0.78, 1.0);

      gl_FragColor = color;
    }
  `,
};

export function detectDefaultQuality(): GraphicsQuality {
  if (typeof window === 'undefined') {
    return 'medium';
  }
  const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  const cores = navigator.hardwareConcurrency ?? 4;
  if (isTouch && cores <= 4) {
    return 'low';
  }
  if (isTouch || cores <= 4) {
    return 'medium';
  }
  return 'high';
}

export class HD2DRenderer {
  public readonly renderer: THREE.WebGLRenderer;
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;

  private readonly composer: EffectComposer;
  private readonly bloomPass: UnrealBloomPass;
  private readonly tiltShiftPass: ShaderPass;
  private quality: GraphicsQuality;

  private readonly currentCamPos = new THREE.Vector3(0, 6.8, 26);
  private readonly currentLookAt = new THREE.Vector3(0, 2.2, 6);

  // 玩家可自由缩放与微调水平偏航角，解决固定镜头看边角展台别扭的问题
  private zoomFactor = 1.0;
  private targetZoomFactor = 1.0;
  private yawOffset = 0;
  private targetYawOffset = 0;

  constructor(canvas: HTMLCanvasElement, initialQuality: GraphicsQuality) {
    this.quality = initialQuality;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#7bc9ff');
    this.scene.fog = new THREE.FogExp2('#cdeaff', 0.0046);

    const width = window.innerWidth || 1280;
    const height = window.innerHeight || 720;

    this.camera = new THREE.PerspectiveCamera(31, width / height, 0.5, 180);
    this.camera.position.copy(this.currentCamPos);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.shadowMap.enabled = initialQuality === 'high';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.14;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.24, 0.5, 0.84);
    this.composer.addPass(this.bloomPass);

    this.tiltShiftPass = new ShaderPass(HD2D_TILTSHIFT_SHADER);
    this.composer.addPass(this.tiltShiftPass);

    this.applyQuality(initialQuality);
    this.resize(width, height);
  }

  public getQuality(): GraphicsQuality {
    return this.quality;
  }

  public adjustZoom(delta: number): void {
    this.targetZoomFactor = THREE.MathUtils.clamp(this.targetZoomFactor + delta, 0.72, 1.38);
  }

  public adjustYaw(deltaRad: number): void {
    this.targetYawOffset = THREE.MathUtils.clamp(this.targetYawOffset + deltaRad, -0.42, 0.42);
  }

  public resetCameraOffsets(): void {
    this.targetZoomFactor = 1.0;
    this.targetYawOffset = 0;
  }

  public applyQuality(next: GraphicsQuality): void {
    this.quality = next;
    const dpr = window.devicePixelRatio || 1;
    const clampedDpr = next === 'high' ? Math.min(dpr, 2) : next === 'medium' ? Math.min(dpr, 1.5) : 1;
    this.renderer.setPixelRatio(clampedDpr);
    this.renderer.shadowMap.enabled = next === 'high';
    this.bloomPass.enabled = next !== 'low';
    this.tiltShiftPass.enabled = next !== 'low';
    this.resize(window.innerWidth || 1280, window.innerHeight || 720);
  }

  public resize(width: number, height: number): void {
    const safeW = Math.max(1, width);
    const safeH = Math.max(1, height);
    this.camera.aspect = safeW / safeH;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(safeW, safeH, false);
    this.composer.setSize(safeW, safeH);
    this.bloomPass.resolution.set(safeW, safeH);
    const resUniform = this.tiltShiftPass.uniforms.uResolution;
    if (resUniform && resUniform.value instanceof THREE.Vector2) {
      resUniform.value.set(safeW, safeH);
    }
  }

  public applyRealmAtmosphere(realmId: RealmId): void {
    const blurUniform = this.tiltShiftPass.uniforms.uBlurStrength;
    const vigUniform = this.tiltShiftPass.uniforms.uVignette;
    if (realmId === 'church') {
      // 温暖金光动漫教堂氛围：提高曝光与通透度，告别压抑发黑
      this.scene.background = new THREE.Color('#ead9b8');
      this.scene.fog = new THREE.FogExp2('#c2ae8c', 0.0038);
      this.renderer.toneMappingExposure = 1.24;
      this.bloomPass.strength = 0.24;
      this.bloomPass.threshold = 0.82;
      if (blurUniform) blurUniform.value = 0.9;
      if (vigUniform) vigUniform.value = 0.1;
    } else if (realmId === 'sakura') {
      this.scene.background = new THREE.Color('#95d5fc');
      this.scene.fog = new THREE.FogExp2('#edf7ff', 0.0024);
      this.renderer.toneMappingExposure = 1.15;
      this.bloomPass.strength = 0.18;
      this.bloomPass.threshold = 0.86;
      if (blurUniform) blurUniform.value = 0.72;
      if (vigUniform) vigUniform.value = 0.08;
    } else if (realmId === 'meadow') {
      // 黄金时刻晚霞乡间花海：温柔橘金暮光 + 淡雾空气感 + 柔焦梦幻光晕
      this.scene.background = new THREE.Color('#f2ba88');
      this.scene.fog = new THREE.FogExp2('#f4d2a8', 0.0115);
      this.renderer.toneMappingExposure = 1.18;
      this.bloomPass.strength = 0.34;
      this.bloomPass.threshold = 0.76;
      if (blurUniform) blurUniform.value = 1.15;
      if (vigUniform) vigUniform.value = 0.16;
    } else {
      // 蓝色星原晴空圣殿氛围：透亮天蓝 + 轻微阳光泛光 + 舒爽清澈雾气
      this.scene.background = new THREE.Color('#80ceff');
      this.scene.fog = new THREE.FogExp2('#d6efff', 0.0036);
      this.renderer.toneMappingExposure = 1.16;
      this.bloomPass.strength = 0.22;
      this.bloomPass.threshold = 0.84;
      if (blurUniform) blurUniform.value = 0.82;
      if (vigUniform) vigUniform.value = 0.09;
    }
  }

  public updateCamera(
    dt: number,
    elapsed: number,
    mode: 'title' | 'explore' | 'inspect',
    playerPos: THREE.Vector3,
    velocityX: number,
    velocityZ: number,
    snap = false,
    focusTarget: THREE.Vector3 | null = null,
  ): void {
    const smooth = snap ? 1 : 1 - Math.exp(-8 * dt);
    this.zoomFactor += (this.targetZoomFactor - this.zoomFactor) * smooth;
    this.yawOffset += (this.targetYawOffset - this.yawOffset) * smooth;

    const desiredPos = new THREE.Vector3();
    const desiredLook = new THREE.Vector3();

    if (mode === 'title') {
      // 晴空星原圣殿缓缓巡游机位：展示星辉喷泉、环廊项目与远空浮岛尖塔
      desiredPos.set(
        Math.sin(elapsed * 0.22) * 5.8,
        6.4 + Math.sin(elapsed * 0.35) * 0.4,
        16.2 + Math.cos(elapsed * 0.22) * 2.4,
      );
      desiredLook.set(0, 3.2, -10.5);
    } else if (mode === 'inspect') {
      // 对话/查看展台时平滑拉近并把主角与目标一起收入黄金构图
      const midX = focusTarget ? (playerPos.x + focusTarget.x) * 0.5 : playerPos.x;
      const midY = focusTarget ? Math.max(playerPos.y, focusTarget.y) : playerPos.y;
      const midZ = focusTarget ? (playerPos.z + focusTarget.z) * 0.5 : playerPos.z;
      desiredPos.set(midX * 0.92, midY + 4.3, midZ + 9.8);
      desiredLook.set(midX, midY + 1.85, midZ - 1.2);
    } else {
      const lookAheadX = velocityX * 0.14;
      const lookAheadZ = velocityZ * 0.1;
      const baseDist = 15.6 * this.zoomFactor;
      const baseHeight = 6.5 * this.zoomFactor;
      const orbitX = Math.sin(this.yawOffset) * baseDist;
      const orbitZ = Math.cos(this.yawOffset) * baseDist;
      desiredPos.set(
        THREE.MathUtils.clamp(playerPos.x * 0.9 + lookAheadX + orbitX, -14.5, 14.5),
        playerPos.y + baseHeight,
        playerPos.z + orbitZ,
      );
      desiredLook.set(
        playerPos.x + lookAheadX * 0.55,
        playerPos.y + 2.05,
        playerPos.z - 3.2 + lookAheadZ * 0.5,
      );
    }

    const alpha = snap ? 1 : 1 - Math.exp(-5.6 * dt);
    this.currentCamPos.lerp(desiredPos, alpha);
    this.currentLookAt.lerp(desiredLook, alpha);

    this.camera.position.copy(this.currentCamPos);
    this.camera.lookAt(this.currentLookAt);
  }

  public projectToScreen(worldPos: THREE.Vector3): { x: number; y: number; visible: boolean } {
    const projected = worldPos.clone().project(this.camera);
    const width = window.innerWidth || 1280;
    const height = window.innerHeight || 720;
    const visible = projected.z >= -1 && projected.z <= 1;
    return {
      x: (projected.x * 0.5 + 0.5) * width,
      y: (-projected.y * 0.5 + 0.5) * height,
      visible,
    };
  }

  public render(): void {
    if (this.quality === 'low') {
      this.renderer.render(this.scene, this.camera);
    } else {
      this.composer.render();
    }
  }

  public dispose(): void {
    this.composer.dispose();
    this.renderer.dispose();
  }
}
