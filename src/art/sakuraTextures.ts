import * as THREE from 'three';
import { createAnimeNpcPortrait, createAnimeNpcSheet } from './animeSprites';

function makeSmoothCanvas(w: number, h: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Failed to create 2D canvas context for sakura textures');
  }
  ctx.imageSmoothingEnabled = true;
  return { canvas, ctx };
}

function toSmoothTex(
  canvas: HTMLCanvasElement,
  rx = 1,
  ry = 1,
  isData = false,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.colorSpace = isData ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  if (rx > 1 || ry > 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rx, ry);
  } else {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  tex.needsUpdate = true;
  return tex;
}

function drawPetal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  angle: number,
  color: string,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.bezierCurveTo(size * 0.85, -size * 0.5, size * 0.65, size * 0.7, 0, size);
  ctx.bezierCurveTo(-size * 0.65, size * 0.7, -size * 0.85, -size * 0.5, 0, -size);
  ctx.fill();
  ctx.restore();
}

/**
 * 512x512 手绘动画风日本艺大樱花坂道铺石路面（柔和暖灰石砖 + 哑光白线 + 路缘飘落樱花瓣，避免高光过曝）
 */
export function createCampusRoadTextures(
  rx: number,
  ry: number,
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const { canvas, ctx } = makeSmoothCanvas(512, 512);
  const { canvas: bCanvas, ctx: bCtx } = makeSmoothCanvas(512, 512);

  // Soft sunlit Japanese university campus asphalt / stone walkway (bright airy daylight tone without blowing out)
  ctx.fillStyle = '#c4bdb7';
  ctx.fillRect(0, 0, 512, 512);
  bCtx.fillStyle = '#787878';
  bCtx.fillRect(0, 0, 512, 512);

  // Subtle paved campus walkway stone slabs (low-contrast seamless anime look, not dark brick grid)
  const rowH = 64;
  const colW = 128;
  for (let r = 0; r < 8; r++) {
    const y = r * rowH;
    const offset = r % 2 === 0 ? 0 : colW / 2;
    for (let c = -1; c < 5; c++) {
      const x = c * colW + offset;
      const hash = ((r * 29 + c * 13) & 7) / 7;
      const tone = 198 + Math.round((hash - 0.5) * 10);
      ctx.fillStyle = `rgb(${tone + 4}, ${tone}, ${tone - 3})`;
      ctx.fillRect(x + 1, y + 1, colW - 2, rowH - 2);
      ctx.strokeStyle = 'rgba(135, 126, 120, 0.22)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + 1, y + 1, colW - 2, rowH - 2);
      bCtx.fillStyle = '#a8a8a8';
      bCtx.fillRect(x + 2, y + 2, colW - 4, rowH - 4);
    }
  }

  // Fine sunlit pavement grain
  for (let i = 0; i < 520; i++) {
    const gx = (i * 97) % 512;
    const gy = (i * 193) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(120, 112, 108, 0.06)' : 'rgba(255, 250, 246, 0.09)';
    ctx.fillRect(gx, gy, 3, 2);
  }

  // Clean light-concrete sidewalk curbs & crisp Japanese pedestrian edge stripes
  ctx.fillStyle = '#d8d3cc';
  ctx.fillRect(0, 0, 34, 512);
  ctx.fillRect(478, 0, 34, 512);
  ctx.fillStyle = 'rgba(250, 248, 245, 0.85)';
  ctx.fillRect(44, 0, 8, 512);
  ctx.fillRect(460, 0, 8, 512);

  // Delicate fallen sakura petals drifted along both curbs
  for (let i = 0; i < 84; i++) {
    const t = i / 84;
    const nearEdge = i % 5 !== 0;
    const leftSide = i % 2 === 0;
    const pxX = nearEdge
      ? leftSide
        ? 12 + ((i * 23) % 92)
        : 408 + ((i * 29) % 92)
      : 112 + ((i * 67) % 288);
    const pxY = (t * 512 + (i * 37) % 41) % 512;
    const col = i % 3 === 0 ? '#ffd0e2' : i % 3 === 1 ? '#f7acc9' : '#fff0f6';
    drawPetal(ctx, pxX, pxY, 4.2 + (i % 3) * 1.2, (i * 0.7) % Math.PI, col);
  }

  return {
    map: toSmoothTex(canvas, rx, ry),
    bumpMap: toSmoothTex(bCanvas, rx, ry, true),
  };
}

/**
 * 512x512 手绘动画春日草坡（自然笔触草叶 + 树荫斑驳 + 零星落樱，无像素格）
 */
export function createSpringGrassTexture(rx: number, ry: number): THREE.CanvasTexture {
  const { canvas, ctx } = makeSmoothCanvas(512, 512);
  ctx.fillStyle = '#74ad58';
  ctx.fillRect(0, 0, 512, 512);

  // Soft sunlit spring meadow patches
  for (let i = 0; i < 42; i++) {
    const cx = (i * 131) % 512;
    const cy = (i * 223) % 512;
    const r = 42 + (i % 4) * 24;
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
    grad.addColorStop(0, i % 2 === 0 ? 'rgba(156, 206, 114, 0.38)' : 'rgba(84, 134, 66, 0.25)');
    grad.addColorStop(1, 'rgba(116, 173, 88, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Painted grass blade strokes
  for (let i = 0; i < 480; i++) {
    const gx = (i * 73) % 512;
    const gy = (i * 157) % 512;
    ctx.strokeStyle = i % 3 === 0 ? '#78b05d' : i % 3 === 1 ? '#4a7a3c' : '#8ac26b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.quadraticCurveTo(gx + 3, gy - 8, gx + ((i % 5) - 2) * 3, gy - 14);
    ctx.stroke();
  }

  // Scattered fallen sakura petals on the spring grass
  for (let i = 0; i < 36; i++) {
    drawPetal(
      ctx,
      (i * 107) % 512,
      (i * 179) % 512,
      4.5 + (i % 2) * 1.5,
      i * 0.9,
      i % 2 === 0 ? '#ffc4dc' : '#ffe8f2',
    );
  }

  return toSmoothTex(canvas, rx, ry);
}

/**
 * 256x256 真实五瓣染井吉野樱花枝花团贴图（自然花瓣镂空边缘，用于 InstancedMesh 枝叶卡，绝无圆球或波点感）
 */
export function createSakuraSprigTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeSmoothCanvas(256, 256);

  const drawFivePetalFlower = (
    cx: number,
    cy: number,
    r: number,
    rot: number,
    petalCol: string,
    centerCol: string,
  ): void => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    for (let k = 0; k < 5; k++) {
      const a = (k * Math.PI * 2) / 5;
      ctx.save();
      ctx.rotate(a);
      ctx.fillStyle = petalCol;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(r * 0.48, -r * 0.25, r * 0.56, -r * 0.85, r * 0.14, -r);
      // Iconic sakura notched petal tip
      ctx.lineTo(0, -r * 0.82);
      ctx.lineTo(-r * 0.14, -r);
      ctx.bezierCurveTo(-r * 0.56, -r * 0.85, -r * 0.48, -r * 0.25, 0, 0);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = centerCol;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  // Delicate dark cherry twig underneath
  ctx.strokeStyle = '#6e4d42';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(42, 188);
  ctx.quadraticCurveTo(126, 134, 212, 86);
  ctx.moveTo(118, 138);
  ctx.quadraticCurveTo(96, 98, 72, 68);
  ctx.stroke();

  // Dense organic bouquet of ~36 overlapping 5-petal sakura blossoms with natural scalloped outer silhouette
  const flowers: Array<[number, number, number, number, string, string]> = [
    // Soft shaded rose-pink base blossoms
    [128, 132, 34, 0.2, '#f2a4c4', '#d46690'],
    [94, 146, 30, 0.7, '#eda0bf', '#cf628c'],
    [164, 142, 30, 1.1, '#eda0bf', '#cf628c'],
    [110, 100, 31, 0.4, '#f5b0cc', '#d96e98'],
    [152, 102, 30, 1.5, '#f5b0cc', '#d96e98'],
    [74, 118, 26, 0.9, '#f0a6c4', '#d46690'],
    [186, 116, 26, 2.0, '#f0a6c4', '#d46690'],
    [130, 166, 27, 0.5, '#eb9bb9', '#cc5e87'],
    // Mid pastel sakura layer
    [126, 118, 30, 0.6, '#ffc8de', '#e87ea6'],
    [96, 122, 26, 1.3, '#ffcee1', '#e87ea6'],
    [158, 122, 26, 0.1, '#ffcee1', '#e87ea6'],
    [132, 86, 27, 0.8, '#ffd4e6', '#eb88ae'],
    [82, 88, 23, 1.9, '#ffc7dd', '#e37aa2'],
    [176, 86, 23, 0.4, '#ffc7dd', '#e37aa2'],
    [60, 142, 22, 1.2, '#f7b2cd', '#db7098'],
    [198, 138, 22, 0.3, '#f7b2cd', '#db7098'],
    [104, 168, 23, 1.7, '#f7b5cf', '#db7098'],
    [156, 168, 23, 0.9, '#f7b5cf', '#db7098'],
    [126, 62, 21, 1.4, '#ffdae9', '#ed8db2'],
    [196, 100, 20, 0.8, '#ffd0e2', '#e87ea6'],
    [56, 106, 20, 2.1, '#ffd0e2', '#e87ea6'],
    // Sunlit pale blush & ivory-white top flowers
    [118, 104, 22, 0.3, '#ffe8f1', '#f295b8'],
    [146, 108, 21, 1.0, '#ffe8f1', '#f295b8'],
    [130, 138, 21, 1.6, '#ffe3ee', '#f08db2'],
    [96, 140, 19, 0.5, '#ffe6f0', '#f08db2'],
    [164, 138, 19, 2.2, '#ffe6f0', '#f08db2'],
    [110, 78, 19, 0.9, '#fff2f7', '#f59ec0'],
    [150, 80, 19, 1.8, '#fff2f7', '#f59ec0'],
    [80, 114, 18, 0.2, '#ffebf3', '#f295b8'],
    [178, 112, 18, 1.3, '#ffebf3', '#f295b8'],
    [134, 116, 16, 0.7, '#fff7fa', '#f5a3c4'],
    [108, 126, 15, 2.0, '#fff5f9', '#f5a3c4'],
  ];

  for (const [fx, fy, fr, frot, pCol, cCol] of flowers) {
    drawFivePetalFlower(fx, fy, fr, frot, pCol, cCol);
  }

  return toSmoothTex(canvas);
}

/**
 * 盛开染井吉野樱花树冠（保留兼容）
 */
export function createSakuraCanopyTexture(): THREE.CanvasTexture {
  return createSakuraSprigTexture();
}

/**
 * 单枚 64x64 飘落樱花瓣纹理（用于 PointsMaterial，取代生硬方块粒子）
 */
export function createSakuraPetalSpriteTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeSmoothCanvas(64, 64);
  const grad = ctx.createLinearGradient(20, 10, 44, 54);
  grad.addColorStop(0, '#fff5f9');
  grad.addColorStop(0.55, '#ffc4dc');
  grad.addColorStop(1, '#f08db6');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(32, 8);
  ctx.bezierCurveTo(50, 18, 48, 44, 32, 56);
  ctx.bezierCurveTo(16, 44, 14, 18, 32, 8);
  ctx.fill();
  return toSmoothTex(canvas);
}

/**
 * 1024x512 现代日系艺术大学主教学楼外立面（温暖奶油白墙面 + 晴空白云倒影落地窗）
 */
export function createUniversityFacadeTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeSmoothCanvas(1024, 512);

  // 温暖奶油象牙白建筑外墙渐变
  const wallGrad = ctx.createLinearGradient(0, 0, 0, 512);
  wallGrad.addColorStop(0, '#fbf7f0');
  wallGrad.addColorStop(1, '#ede5d8');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, 0, 1024, 512);

  // 柔和浅暖砖横向装饰带与层间遮阳檐
  for (const sy of [0, 160, 320, 480]) {
    ctx.fillStyle = '#e2d6c5';
    ctx.fillRect(0, sy, 1024, 24);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, sy, 1024, 5);
    ctx.fillStyle = 'rgba(130, 118, 108, 0.25)';
    ctx.fillRect(0, sy + 24, 1024, 8);
  }

  // 三层通透明亮的大面积春空玻璃窗
  for (let floor = 0; floor < 3; floor++) {
    const wy = floor * 160 + 36;
    for (let col = 0; col < 6; col++) {
      const wx = 34 + col * 162;
      // 柔和浅香槟铝窗框（告别生硬深灰黑框）
      ctx.fillStyle = '#8b99ab';
      ctx.fillRect(wx, wy, 132, 104);

      const wGrad = ctx.createLinearGradient(wx, wy, wx, wy + 104);
      wGrad.addColorStop(0, '#a8dcff');
      wGrad.addColorStop(0.5, '#d8f1ff');
      wGrad.addColorStop(0.75, '#eef8ff');
      wGrad.addColorStop(1, '#b6d9f2');
      ctx.fillStyle = wGrad;
      ctx.fillRect(wx + 4, wy + 4, 124, 96);

      // 窗内柔白晴空云影与对角玻璃反光
      ctx.fillStyle = 'rgba(255, 255, 255, 0.48)';
      ctx.beginPath();
      ctx.moveTo(wx + 8, wy + 78);
      ctx.lineTo(wx + 74, wy + 8);
      ctx.lineTo(wx + 102, wy + 8);
      ctx.lineTo(wx + 34, wy + 78);
      ctx.closePath();
      ctx.fill();

      // 细窗棂分隔
      ctx.fillStyle = '#9aa8ba';
      ctx.fillRect(wx + 64, wy + 4, 3, 96);
      ctx.fillRect(wx + 4, wy + 68, 124, 3);
    }
  }

  return toSmoothTex(canvas, 1, 1);
}

export function createCampusSignTexture(title: string, sub: string): THREE.CanvasTexture {
  const { canvas, ctx } = makeSmoothCanvas(512, 128);
  ctx.fillStyle = '#f2ede4';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#a88662';
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 500, 116);
  ctx.fillStyle = '#24344d';
  ctx.font = '700 32px Cinzel, Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 48);
  ctx.fillStyle = '#c45b83';
  ctx.font = '600 20px Inter, sans-serif';
  ctx.fillText(sub, 256, 88);
  return toSmoothTex(canvas);
}

export function createRemakeCharacterSheet(
  who: 'shinoaki' | 'nanako' | 'eiko',
): THREE.CanvasTexture {
  return createAnimeNpcSheet(who);
}

export function createRemakePortraitDataUrl(
  who: 'shinoaki' | 'nanako' | 'eiko' | 'gate',
): string {
  if (who === 'gate') {
    const { canvas, ctx } = makeSmoothCanvas(160, 160);
    const sky = ctx.createLinearGradient(0, 0, 0, 160);
    sky.addColorStop(0, '#5fb2f0');
    sky.addColorStop(1, '#cdeaff');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 160, 160);
    ctx.fillStyle = '#b8b0a8';
    ctx.fillRect(0, 112, 160, 48);
    ctx.fillStyle = '#e5ebf2';
    ctx.fillRect(28, 46, 104, 68);
    ctx.fillStyle = '#7bb8e3';
    ctx.fillRect(40, 58, 32, 34);
    ctx.fillRect(88, 58, 32, 34);
    ctx.fillStyle = '#ffbfd8';
    ctx.beginPath();
    ctx.arc(22, 30, 28, 0, Math.PI * 2);
    ctx.arc(140, 26, 26, 0, Math.PI * 2);
    ctx.fill();
    return canvas.toDataURL('image/png');
  }
  return createAnimeNpcPortrait(who);
}
