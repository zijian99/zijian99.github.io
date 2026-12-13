import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import type { RealmId } from './realmTypes';

export type GraphicsQuality = 'high' | 'medium' | 'low';

/**
 * Octopath Traveler / Final Fantasy Resonance 风格 HD-2D 移轴景深 + 黄金时刻电影调色 Shader
 */
const HD2D_TILTSHIFT_SHADER = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uResolution: { value: new THREE.Vector2(1280, 720) },
    uFocusY: { value: 0.42 },
    uFocusRange: { value: 0.22 },
    uBlurStrength: { value: 2.1 },
    uVignette: { value: 0.28 },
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

      // Golden-hour highlights + cool twilight sapphire shadows (classic Octopath / FF15 contrast)
      float luma = dot(color.rgb, vec3(0.299, 0.587, 0.114));
      vec3 goldenHigh = vec3(1.06, 1.01, 0.94);
      vec3 twilightShadow = vec3(0.92, 0.96, 1.07);
      color.rgb *= mix(twilightShadow, goldenHigh, smoothstep(0.18, 0.82, luma));

      vec2 centered = vUv - 0.5;
      float vig = 1.0 - dot(centered, centered) * uVignette * 1.8;
      color.rgb *= clamp(vig, 0.65, 1.0);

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

  private readonly currentCamPos = new THREE.Vector3(0, 6.6, 26);
  private readonly currentLookAt = new THREE.Vector3(0, 2.2, 6);

  constructor(canvas: HTMLCanvasElement, initialQuality: GraphicsQuality) {
    this.quality = initialQuality;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#1d2e4c');
    this.scene.fog = new THREE.FogExp2('#243859', 0.011);

    const width = window.innerWidth || 1280;
    const height = window.innerHeight || 720;

    // 英雄低机位长焦（29°）展现宏伟哥特尖拱、吊灯星盘、彩绘玫瑰窗与远景暮光天际
    this.camera = new THREE.PerspectiveCamera(29, width / height, 0.5, 160);
    this.camera.position.copy(this.currentCamPos);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.shadowMap.enabled = initialQuality === 'high';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.38, 0.55, 0.74);
    this.composer.addPass(this.bloomPass);

    this.tiltShiftPass = new ShaderPass(HD2D_TILTSHIFT_SHADER);
    this.composer.addPass(this.tiltShiftPass);

    this.applyQuality(initialQuality);
    this.resize(width, height);
  }

  public getQuality(): GraphicsQuality {
    return this.quality;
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
    if (realmId === 'church') {
      this.scene.background = new THREE.Color('#d4c9b2');
      this.scene.fog = new THREE.FogExp2('#6e6250', 0.0068);
      this.renderer.toneMappingExposure = 1.18;
      this.bloomPass.strength = 0.24;
      this.bloomPass.threshold = 0.82;
      if (blurUniform) blurUniform.value = 1.45;
    } else if (realmId === 'sakura') {
      this.scene.background = new THREE.Color('#8ecff9');
      this.scene.fog = new THREE.FogExp2('#e4f3ff', 0.0032);
      this.renderer.toneMappingExposure = 1.14;
      this.bloomPass.strength = 0.16;
      this.bloomPass.threshold = 0.88;
      if (blurUniform) blurUniform.value = 0.95;
    } else {
      this.scene.background = new THREE.Color('#1d2e4c');
      this.scene.fog = new THREE.FogExp2('#243859', 0.011);
      this.renderer.toneMappingExposure = 1.18;
      this.bloomPass.strength = 0.34;
      this.bloomPass.threshold = 0.76;
      if (blurUniform) blurUniform.value = 1.8;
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
  ): void {
    const desiredPos = new THREE.Vector3();
    const desiredLook = new THREE.Vector3();

    if (mode === 'title') {
      // Sweeping low cathedral showcase gazing toward the Rose Window & Crystal Astrolabe
      desiredPos.set(
        Math.sin(elapsed * 0.2) * 5.2,
        5.8 + Math.sin(elapsed * 0.35) * 0.45,
        15.0 + Math.cos(elapsed * 0.2) * 2.5,
      );
      desiredLook.set(0, 3.8, -14.0);
    } else if (mode === 'inspect') {
      desiredPos.set(playerPos.x * 0.9, playerPos.y + 5.2, playerPos.z + 11.4);
      desiredLook.set(playerPos.x, playerPos.y + 2.0, playerPos.z - 2.6);
    } else {
      // Heroic Octopath / FF Resonance low-angle diorama follow-cam showing towering Gothic arches
      const lookAheadX = velocityX * 0.14;
      const lookAheadZ = velocityZ * 0.1;
      desiredPos.set(
        THREE.MathUtils.clamp(playerPos.x * 0.86 + lookAheadX, -10.5, 10.5),
        playerPos.y + 6.4,
        playerPos.z + 15.8,
      );
      desiredLook.set(
        playerPos.x + lookAheadX * 0.55,
        playerPos.y + 2.15,
        playerPos.z - 3.6 + lookAheadZ * 0.5,
      );
    }

    const alpha = snap ? 1 : 1 - Math.exp(-5.2 * dt);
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
