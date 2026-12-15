import * as THREE from 'three';

/**
 * 创建浮于 NPC 头顶的可爱气泡纹理（靠近时弹出，增强活人感与互动引导）。
 */
export function createNpcEmoteBubbleTexture(
  symbol: string,
  accentHex: string,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 112;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 160, 112);

    // 柔白圆角聊天气泡 + 底部小尖角
    ctx.beginPath();
    ctx.roundRect(14, 10, 132, 74, 24);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = accentHex;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(68, 82);
    ctx.lineTo(80, 102);
    ctx.lineTo(92, 82);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
    ctx.fill();
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 4;
    ctx.stroke();

    // 盖住尖角顶边描线，让气泡整体无缝衔接
    ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
    ctx.fillRect(66, 76, 28, 10);

    ctx.fillStyle = '#183654';
    ctx.font = '700 34px Inter, Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(symbol, 80, 48);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * 加载统一风格的透明高精动漫 NPC 精灵贴图（平滑过滤 + sRGB）。
 */
export function loadAnimeNpcTexture(
  loader: THREE.TextureLoader,
  url: string,
): THREE.Texture {
  const tex = loader.load(url);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/**
 * 加载高清二次元手绘环境贴图（开启各向异性过滤，避免斜视角拉伸发糊）。
 */
export function loadEnvTexture(
  loader: THREE.TextureLoader,
  url: string,
  repeatX = 1,
  repeatY = 1,
): THREE.Texture {
  const tex = loader.load(url);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  } else {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  return tex;
}

export type WorldTagTheme = 'starlight' | 'church' | 'sakura' | 'meadow';

/**
 * 统一各大地图的世界空间悬浮名牌：半透明深色柔光胶囊 + 主题色细边，清晰不糊脸、不遮挡场景建筑。
 */
export function createUnifiedWorldTagTexture(
  title: string,
  accentHex: string,
  theme: WorldTagTheme = 'starlight',
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 512, 96);

    const bgTop =
      theme === 'church'
        ? 'rgba(38, 28, 20, 0.86)'
        : theme === 'sakura'
          ? 'rgba(30, 38, 62, 0.84)'
          : theme === 'meadow'
            ? 'rgba(26, 46, 32, 0.84)'
            : 'rgba(18, 38, 66, 0.82)';
    const bgBot =
      theme === 'church'
        ? 'rgba(24, 17, 12, 0.90)'
        : theme === 'sakura'
          ? 'rgba(42, 32, 56, 0.88)'
          : theme === 'meadow'
            ? 'rgba(18, 34, 24, 0.90)'
            : 'rgba(12, 26, 48, 0.88)';

    const grad = ctx.createLinearGradient(0, 14, 0, 82);
    grad.addColorStop(0, bgTop);
    grad.addColorStop(1, bgBot);

    ctx.beginPath();
    ctx.roundRect(18, 16, 476, 64, 32);
    ctx.fillStyle = grad;
    ctx.fill();

    // 柔和内高光边 + 主题色外细描边
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 3.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(23, 21, 466, 54, 27);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // 左侧菱形小星标
    ctx.fillStyle = accentHex;
    ctx.beginPath();
    ctx.moveTo(52, 37);
    ctx.lineTo(62, 48);
    ctx.lineTo(52, 59);
    ctx.lineTo(42, 48);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 36px Inter, "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
    ctx.shadowBlur = 7;
    ctx.fillText(title, 268, 49, 390);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
