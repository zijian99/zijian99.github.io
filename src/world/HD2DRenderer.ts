import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import type { RealmId } from './realmTypes';

export type GraphicsQuality = 'high' | 'medium' | 'low';

interface RealmAtmospherePreset {
  background: string;
  fogColor: string;
  fogDensity: number;
  exposure: number;
  bloomStrength: number;
  bloomRadius: number;
  bloomThreshold: number;
  focusY: number;
  focusRange: number;
  blurStrength: number;
  highlightTint: [number, number, number];
  shadowTint: [number, number, number];
  contrast: number;
  saturation: number;
  vignette: number;
  warmGlow: number;
}

const REALM_ATMOSPHERE_PRESETS: Record<RealmId, RealmAtmospherePreset> = {
  // FF Resonance HD-2D：暖金日光高光 + 宝蓝靛青暗部 + 明亮通透电影立体感（适配水晶与吊灯高光）
  palace: {
    background: '#273b5e',
    fogColor: '#3b4e70',
    fogDensity: 0.005,
    exposure: 1.14,
    bloomStrength: 0.29,
    bloomRadius: 0.58,
    bloomThreshold: 0.8,
    focusY: 0.44,
    focusRange: 0.22,
    blurStrength: 1.22,
    highlightTint: [1.07, 1.03, 0.94],
    shadowTint: [0.9, 0.96, 1.09],
    contrast: 1.06,
    saturation: 1.07,
    vignette: 0.14,
    warmGlow: 0.25,
  },
  // FF7R 午后金光教堂：蜂蜜琥珀暖高光 + 沉稳石板暗部 + 柔润圣光晕染
  church: {
    background: '#ead9b8',
    fogColor: '#c9b48f',
    fogDensity: 0.0036,
    exposure: 1.18,
    bloomStrength: 0.26,
    bloomRadius: 0.6,
    bloomThreshold: 0.82,
    focusY: 0.45,
    focusRange: 0.22,
    blurStrength: 1.04,
    highlightTint: [1.1, 1.02, 0.88],
    shadowTint: [0.95, 0.94, 0.98],
    contrast: 1.05,
    saturation: 1.05,
    vignette: 0.12,
    warmGlow: 0.3,
  },
  // 新海诚春日樱花坂：珠光粉白高光 + 清澈天青暗部 + 舒展不刺眼的春日饱和度
  sakura: {
    background: '#95d5fc',
    fogColor: '#edf7ff',
    fogDensity: 0.0023,
    exposure: 1.12,
    bloomStrength: 0.19,
    bloomRadius: 0.54,
    bloomThreshold: 0.87,
    focusY: 0.46,
    focusRange: 0.23,
    blurStrength: 0.9,
    highlightTint: [1.05, 1.02, 1.03],
    shadowTint: [0.93, 0.99, 1.07],
    contrast: 1.04,
    saturation: 1.09,
    vignette: 0.09,
    warmGlow: 0.2,
  },
  // 黄金时刻暮色花海：落日杏金高光 + 梦幻薰衣草靛蓝暗部 + 柔焦散景
  meadow: {
    background: '#f2ba88',
    fogColor: '#f4d2a8',
    fogDensity: 0.0108,
    exposure: 1.15,
    bloomStrength: 0.33,
    bloomRadius: 0.64,
    bloomThreshold: 0.78,
    focusY: 0.44,
    focusRange: 0.21,
    blurStrength: 1.28,
    highlightTint: [1.11, 1.0, 0.87],
    shadowTint: [0.94, 0.92, 1.08],
    contrast: 1.05,
    saturation: 1.08,
    vignette: 0.15,
    warmGlow: 0.34,
  },
};

const BASE_FOV = 31;
const SPRINT_FOV = 33.5;

/**
 * UE5 HD-2D 电影级 8-tap 高效圆形散景移轴 + 分界冷暖分离调色 + Filmic S 曲线 Shader
 */
const HD2D_TILTSHIFT_SHADER = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uResolution: { value: new THREE.Vector2(1280, 720) },
    uFocusY: { value: 0.44 },
    uFocusRange: { value: 0.22 },
    uBlurStrength: { value: 1.22 },
    uHighlightTint: { value: new THREE.Vector3(1.07, 1.03, 0.94) },
    uShadowTint: { value: new THREE.Vector3(0.9, 0.96, 1.09) },
    uContrast: { value: 1.06 },
    uSaturation: { value: 1.07 },
    uVignette: { value: 0.14 },
    uWarmGlow: { value: 0.25 },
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
    uniform vec3 uHighlightTint;
    uniform vec3 uShadowTint;
    uniform float uContrast;
    uniform float uSaturation;
    uniform float uVignette;
    uniform float uWarmGlow;
    varying vec2 vUv;

    float getLuma(vec3 c) {
      return dot(c, vec3(0.2126, 0.7152, 0.0722));
    }

    vec4 sampleBokehTap(vec2 uv, float baseWeight, float coc, inout float weightSum) {
      vec4 s = texture2D(tDiffuse, uv);
      // 高亮光斑在虚焦区域轻微增益权重，模拟 UE5 CircleDOF 奶油散景光圈
      float lum = getLuma(s.rgb);
      float w = baseWeight * (1.0 + smoothstep(0.62, 1.0, lum) * 0.85 * coc);
      weightSum += w;
      return s * w;
    }

    void main() {
      float distFromFocus = max(0.0, abs(vUv.y - uFocusY) - uFocusRange);
      float coc = smoothstep(0.0, 0.34, distFromFocus);
      float blurFactor = coc * uBlurStrength;

      vec4 centerSample = texture2D(tDiffuse, vUv);
      vec4 color = centerSample;

      if (blurFactor > 0.012) {
        // 按分辨率高度缩放像素半径，确保不同屏幕尺寸下的移轴散景大小一致且呈正圆
        float resScale = clamp(uResolution.y / 720.0, 0.75, 1.5);
        vec2 px = (1.0 / uResolution) * (blurFactor * 3.7 * resScale);

        float weightSum = 1.12;
        vec4 acc = centerSample * weightSum;

        // 高效 8-tap 双环交错圆形散景核（内环 4-tap 0.50r + 外环 4-tap 1.00r，45° 交错覆盖 8 向）
        acc += sampleBokehTap(vUv + vec2( 0.462,  0.191) * px, 0.96, coc, weightSum);
        acc += sampleBokehTap(vUv + vec2(-0.191,  0.462) * px, 0.96, coc, weightSum);
        acc += sampleBokehTap(vUv + vec2(-0.462, -0.191) * px, 0.96, coc, weightSum);
        acc += sampleBokehTap(vUv + vec2( 0.191, -0.462) * px, 0.96, coc, weightSum);

        acc += sampleBokehTap(vUv + vec2( 0.383,  0.924) * px, 0.82, coc, weightSum);
        acc += sampleBokehTap(vUv + vec2(-0.924,  0.383) * px, 0.82, coc, weightSum);
        acc += sampleBokehTap(vUv + vec2(-0.383, -0.924) * px, 0.82, coc, weightSum);
        acc += sampleBokehTap(vUv + vec2( 0.924, -0.383) * px, 0.82, coc, weightSum);

        color = acc / weightSum;
      }

      vec3 rgb = max(color.rgb, 0.0);
      float luma = getLuma(rgb);

      // 柔和暖光空气包裹，增强体积阳光与高光的通透柔润感
      float glowMask = smoothstep(0.35, 0.94, luma);
      rgb += rgb * uHighlightTint * (glowMask * uWarmGlow * 0.13);

      // 分界冷暖分离调色：暗部沉入场景冷影，高光泛起阳光暖辉
      float toneMix = smoothstep(0.14, 0.82, luma);
      rgb *= mix(uShadowTint, uHighlightTint, toneMix);

      // 电影胶片高光柔肩滚降：防止水晶/圣光/晚霞高光过曝死白，同时保持暗部通透不发灰
      rgb = rgb / (1.0 + max(rgb - 0.86, 0.0) * 0.42);

      // Filmic S 曲线对比度：保留亮部滚降与暗部细节，避免硬切死黑
      vec3 clamped = clamp(rgb, 0.0, 1.0);
      vec3 sCurve = clamped * clamped * (3.0 - 2.0 * clamped);
      rgb = mix(rgb, sCurve, clamp((uContrast - 1.0) * 1.45, -0.35, 0.45));
      rgb = (rgb - 0.5) * mix(1.0, uContrast, 0.52) + 0.5;
      rgb = max(rgb, 0.0);

      // 通透色彩饱和度微调
      float gradedLuma = getLuma(rgb);
      rgb = mix(vec3(gradedLuma), rgb, uSaturation);

      // 细腻光学暗角，聚拢画面中央主舞台与角色视线
      vec2 centered = vUv - 0.5;
      float vigDist = dot(centered, centered);
      float vig = 1.0 - smoothstep(0.12, 0.76, vigDist) * uVignette * 1.38;
      rgb *= clamp(vig, 0.72, 1.0);

      gl_FragColor = vec4(clamp(rgb, 0.0, 1.0), color.a);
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

  private readonly currentCamPos = new THREE.Vector3(0, 6.4, 19.3);
  private readonly currentLookAt = new THREE.Vector3(0, 3.45, -7.8);
  private readonly desiredPos = new THREE.Vector3();
  private readonly desiredLook = new THREE.Vector3();

  // 玩家可自由缩放与微调水平偏航角，解决固定镜头看边角展台别扭的问题
  private zoomFactor = 1.0;
  private targetZoomFactor = 1.0;
  private yawOffset = 0;
  private targetYawOffset = 0;

  // 冲刺弹簧阻尼 FOV 与检视景深微调状态
  private isSprinting = false;
  private currentFov = BASE_FOV;
  private fovVelocity = 0;
  private realmBlurStrength = REALM_ATMOSPHERE_PRESETS.palace.blurStrength;
  private currentBlurStrength = REALM_ATMOSPHERE_PRESETS.palace.blurStrength;

  constructor(canvas: HTMLCanvasElement, initialQuality: GraphicsQuality) {
    this.quality = initialQuality;

    this.scene = new THREE.Scene();

    const width = window.innerWidth || 1280;
    const height = window.innerHeight || 720;

    this.camera = new THREE.PerspectiveCamera(BASE_FOV, width / height, 0.5, 180);
    this.camera.position.copy(this.currentCamPos);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.shadowMap.enabled = initialQuality === 'high';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = REALM_ATMOSPHERE_PRESETS.palace.exposure;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.max(1, Math.floor(width * 0.5)), Math.max(1, Math.floor(height * 0.5))),
      REALM_ATMOSPHERE_PRESETS.palace.bloomStrength,
      REALM_ATMOSPHERE_PRESETS.palace.bloomRadius,
      REALM_ATMOSPHERE_PRESETS.palace.bloomThreshold,
    );
    this.composer.addPass(this.bloomPass);

    this.tiltShiftPass = new ShaderPass(HD2D_TILTSHIFT_SHADER);
    this.composer.addPass(this.tiltShiftPass);

    this.applyRealmAtmosphere('palace');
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

  public setSprinting(sprinting: boolean): void {
    this.isSprinting = sprinting;
  }

  public applyQuality(next: GraphicsQuality): void {
    this.quality = next;
    const dpr = window.devicePixelRatio || 1;
    // 限制 DPR 上限，避免高分屏/Windows 150% 缩放下像素填充率暴涨导致掉帧
    const clampedDpr = next === 'high' ? Math.min(dpr, 1.5) : next === 'medium' ? Math.min(dpr, 1.25) : 1;
    this.renderer.setPixelRatio(clampedDpr);
    this.renderer.shadowMap.enabled = next === 'high';
    this.bloomPass.enabled = next !== 'low';
    this.tiltShiftPass.enabled = next !== 'low';
    this.resize(window.innerWidth || 1280, window.innerHeight || 720);
  }

  public resize(width: number, height: number): void {
    const safeW = Math.max(1, width);
    const safeH = Math.max(1, height);
    const halfW = Math.max(1, Math.floor(safeW * 0.5));
    const halfH = Math.max(1, Math.floor(safeH * 0.5));
    this.camera.aspect = safeW / safeH;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(safeW, safeH, false);
    this.composer.setSize(safeW, safeH);
    // 半分辨率运行 Bloom 通道：柔光质感一致，片元填充开销直降 4 倍
    this.bloomPass.resolution.set(halfW, halfH);
    this.bloomPass.setSize(halfW, halfH);
    const resUniform = this.tiltShiftPass.uniforms.uResolution;
    if (resUniform && resUniform.value instanceof THREE.Vector2) {
      resUniform.value.set(safeW, safeH);
    }
  }

  public applyRealmAtmosphere(realmId: RealmId): void {
    const preset = REALM_ATMOSPHERE_PRESETS[realmId] ?? REALM_ATMOSPHERE_PRESETS.palace;

    this.scene.background = new THREE.Color(preset.background);
    this.scene.fog = new THREE.FogExp2(preset.fogColor, preset.fogDensity);
    this.renderer.toneMappingExposure = preset.exposure;

    this.bloomPass.strength = preset.bloomStrength;
    this.bloomPass.radius = preset.bloomRadius;
    this.bloomPass.threshold = preset.bloomThreshold;

    this.realmBlurStrength = preset.blurStrength;
    this.currentBlurStrength = preset.blurStrength;

    const u = this.tiltShiftPass.uniforms;
    if (u.uFocusY) u.uFocusY.value = preset.focusY;
    if (u.uFocusRange) u.uFocusRange.value = preset.focusRange;
    if (u.uBlurStrength) u.uBlurStrength.value = preset.blurStrength;
    if (u.uHighlightTint && u.uHighlightTint.value instanceof THREE.Vector3) {
      u.uHighlightTint.value.set(preset.highlightTint[0], preset.highlightTint[1], preset.highlightTint[2]);
    }
    if (u.uShadowTint && u.uShadowTint.value instanceof THREE.Vector3) {
      u.uShadowTint.value.set(preset.shadowTint[0], preset.shadowTint[1], preset.shadowTint[2]);
    }
    if (u.uContrast) u.uContrast.value = preset.contrast;
    if (u.uSaturation) u.uSaturation.value = preset.saturation;
    if (u.uVignette) u.uVignette.value = preset.vignette;
    if (u.uWarmGlow) u.uWarmGlow.value = preset.warmGlow;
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
    const safeDt = Math.min(Math.max(dt, 0), 0.05);
    const smooth = snap ? 1 : 1 - Math.exp(-8 * safeDt);
    this.zoomFactor += (this.targetZoomFactor - this.zoomFactor) * smooth;
    this.yawOffset += (this.targetYawOffset - this.yawOffset) * smooth;

    const targetFov = mode === 'explore' && this.isSprinting ? SPRINT_FOV : BASE_FOV;
    if (snap) {
      this.currentFov = targetFov;
      this.fovVelocity = 0;
    } else {
      // 临界阻尼弹簧平滑推进 FOV，冲刺时呈现顺滑的八方旅人速度张力
      const accel = (targetFov - this.currentFov) * 36 - this.fovVelocity * 12;
      this.fovVelocity += accel * safeDt;
      this.currentFov += this.fovVelocity * safeDt;
    }
    if (Math.abs(this.camera.fov - this.currentFov) > 0.002) {
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }

    // 检视展台/对话时轻度加深散景，探索时回落到界域默认移轴深度
    const targetBlur = mode === 'inspect' ? this.realmBlurStrength * 1.12 : this.realmBlurStrength;
    this.currentBlurStrength += (targetBlur - this.currentBlurStrength) * (snap ? 1 : 1 - Math.exp(-6 * safeDt));
    const blurUniform = this.tiltShiftPass.uniforms.uBlurStrength;
    if (blurUniform) {
      blurUniform.value = this.currentBlurStrength;
    }

    if (mode === 'title') {
      // 圣殿开场缓慢弧线巡礼：中轴安全区内横掠，完整收入水晶喷泉、两侧对称神龛与玫瑰圣窗体积光瀑
      const arc = elapsed * 0.16;
      this.desiredPos.set(
        Math.sin(arc) * 5.2,
        6.35 + Math.sin(elapsed * 0.28) * 0.38,
        17.4 + Math.cos(arc) * 1.9,
      );
      this.desiredLook.set(
        Math.sin(arc * 0.7) * 0.85,
        3.45 + Math.cos(elapsed * 0.24) * 0.18,
        -7.8,
      );
    } else if (mode === 'inspect') {
      // 黄金比例检视构图：以 0.618 偏向目标水晶/NPC，并轻度错开水平视差避免主角遮挡目标
      const swayX = Math.sin(elapsed * 0.58) * 0.032;
      const swayY = Math.sin(elapsed * 0.88 + 0.6) * 0.024;
      if (focusTarget) {
        const anchorX = THREE.MathUtils.lerp(playerPos.x, focusTarget.x, 0.618);
        const anchorZ = THREE.MathUtils.lerp(playerPos.z, focusTarget.z, 0.618);
        const baseY = Math.max(playerPos.y, focusTarget.y);
        const dx = focusTarget.x - playerPos.x;
        const sideBias = Math.abs(dx) < 0.6 ? 1.1 : -Math.sign(dx) * 0.52;
        const inspectZoom = THREE.MathUtils.clamp(this.zoomFactor, 0.86, 1.14);

        this.desiredPos.set(
          THREE.MathUtils.clamp(anchorX * 0.92 + sideBias, -14.2, 14.2) + swayX,
          baseY + 4.05 * inspectZoom + swayY,
          anchorZ + 9.35 * inspectZoom,
        );
        this.desiredLook.set(anchorX + swayX * 0.35, baseY + 1.85 + swayY * 0.35, anchorZ - 0.85);
      } else {
        this.desiredPos.set(playerPos.x * 0.92 + swayX, playerPos.y + 4.15 + swayY, playerPos.z + 9.5);
        this.desiredLook.set(playerPos.x + swayX * 0.35, playerPos.y + 1.85 + swayY * 0.35, playerPos.z - 1.1);
      }
    } else {
      const swayX = Math.sin(elapsed * 0.62) * 0.052;
      const swayY = Math.sin(elapsed * 0.94 + 0.8) * 0.038;
      const lookAheadX = velocityX * 0.15;
      const lookAheadZ = velocityZ * 0.11;
      const baseDist = 15.6 * this.zoomFactor;
      const baseHeight = 6.5 * this.zoomFactor;
      const orbitX = Math.sin(this.yawOffset) * baseDist;
      const orbitZ = Math.cos(this.yawOffset) * baseDist;

      this.desiredPos.set(
        THREE.MathUtils.clamp(playerPos.x * 0.9 + lookAheadX + orbitX, -14.5, 14.5) + swayX,
        playerPos.y + baseHeight + swayY,
        playerPos.z + orbitZ,
      );
      this.desiredLook.set(
        playerPos.x + lookAheadX * 0.55 + swayX * 0.4,
        playerPos.y + 2.05 + swayY * 0.4,
        playerPos.z - 3.2 + lookAheadZ * 0.5,
      );
    }

    const posRate = mode === 'inspect' ? 6.4 : 5.6;
    const alpha = snap ? 1 : 1 - Math.exp(-posRate * safeDt);
    this.currentCamPos.lerp(this.desiredPos, alpha);
    this.currentLookAt.lerp(this.desiredLook, alpha);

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
