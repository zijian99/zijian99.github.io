import * as THREE from 'three';
import { createAnimeNpcPortrait, createAnimeNpcSheet } from './animeSprites';

function makeCanvas(w: number, h: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Failed to create 2D canvas context for church textures');
  }
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx };
}

function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
}

function toPixelTex(
  canvas: HTMLCanvasElement,
  rx = 1,
  ry = 1,
  isData = false,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  // 与高精主角精灵统一采用平滑过滤 + 各向异性过滤，避免粗糙方块锯齿造成的割裂感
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

/**
 * FF7 Remake 第五区教堂标志性的深色陈旧木地板（长条风化木板 + 缝隙 + 散落黄白花瓣，绝非石砖方格）
 */
export function createChurchFloorTextures(
  rx: number,
  ry: number,
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const { canvas, ctx } = makeCanvas(128, 128);
  const { canvas: bumpCanvas, ctx: bCtx } = makeCanvas(128, 128);

  px(ctx, 0, 0, 128, 128, '#2e2219');
  px(bCtx, 0, 0, 128, 128, '#303030');

  const plankH = 16;
  const tones = ['#5c4634', '#523d2d', '#634c38', '#4a3728'];
  for (let row = 0; row < 8; row++) {
    const y = row * plankH;
    const base = tones[row % tones.length] ?? '#543f2e';
    const hi = '#735943';
    const lo = '#3b2b20';
    const jointX = (row * 47 + 20) % 112;

    px(ctx, 0, y + 1, 128, plankH - 2, base);
    // Horizontal wood grain streaks
    px(ctx, 0, y + 2, 128, 1, hi);
    px(ctx, (row * 19) % 70, y + 6, 42, 1, lo);
    px(ctx, (row * 31 + 12) % 80, y + 10, 36, 1, hi);
    px(ctx, 0, y + plankH - 2, 128, 1, lo);
    // Plank vertical end seam + tiny nail dots
    px(ctx, jointX, y, 2, plankH, '#241a12');
    px(ctx, jointX + 4, y + 4, 2, 2, '#241a12');
    px(ctx, jointX + 4, y + 11, 2, 2, '#241a12');

    px(bCtx, 0, y + 1, 128, plankH - 2, '#c8c8c8');
    px(bCtx, jointX, y, 2, plankH, '#303030');
    px(bCtx, (row * 19) % 70, y + 6, 42, 1, '#909090');
  }

  // Scattered fallen yellow & white petals across the dark wooden floor
  px(ctx, 18, 26, 3, 2, '#ffe36e');
  px(ctx, 84, 52, 2, 2, '#fff9e0');
  px(ctx, 46, 98, 3, 2, '#f5c73d');
  px(ctx, 108, 114, 2, 2, '#ffe880');

  return {
    map: toPixelTex(canvas, rx, ry),
    bumpMap: toPixelTex(bumpCanvas, rx, ry, true),
  };
}

/**
 * 斑驳教堂砖石泥灰墙壁 + Bump Map
 */
export function createChurchWallTextures(
  rx: number,
  ry: number,
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const { canvas, ctx } = makeCanvas(64, 64);
  const { canvas: bumpCanvas, ctx: bCtx } = makeCanvas(64, 64);

  px(ctx, 0, 0, 64, 64, '#d6cab3');
  px(bCtx, 0, 0, 64, 64, '#c0c0c0');

  // Sun-bleached weathered limestone blocks behind aged sanctuary plaster
  for (let row = 0; row < 5; row++) {
    const y = row * 10;
    const off = row % 2 === 0 ? 0 : 12;
    for (let col = 0; col < 3; col++) {
      const x = (col * 22 + off) % 64;
      if ((row + col) % 2 === 0) {
        px(ctx, x, y, 18, 8, '#b5a78f');
        px(ctx, x + 1, y + 1, 16, 6, '#c9bca3');
        px(bCtx, x, y, 18, 8, '#888888');
      }
    }
  }

  // Warm walnut church wainscoting along lower wall
  px(ctx, 0, 48, 64, 16, '#5c3e2b');
  px(ctx, 0, 48, 64, 2, '#8a6042');
  for (let x = 0; x < 64; x += 8) {
    px(ctx, x, 50, 1, 14, '#3d281b');
    px(ctx, x + 2, 51, 5, 11, '#6b4933');
  }

  return {
    map: toPixelTex(canvas, rx, ry),
    bumpMap: toPixelTex(bumpCanvas, rx, ry, true),
  };
}

export function createDistressedWoodTexture(rx = 1, ry = 1): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(64, 64);
  px(ctx, 0, 0, 64, 64, '#6e4930');
  for (let y = 0; y < 64; y += 8) {
    px(ctx, 0, y, 64, 1, '#472d1c');
    px(ctx, 0, y + 1, 64, 2, '#875c3e');
    px(ctx, (y * 3) % 48, y + 4, 14, 1, '#543622');
  }
  return toPixelTex(canvas, rx, ry);
}

/**
 * 圣洁教堂彩绘尖拱窗（柔和晨光金白 + 苍穹蓝玻璃格子，营造神圣光辉）
 */
export function createSacredWindowTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(64, 128);
  px(ctx, 0, 0, 64, 128, '#3e352d');
  px(ctx, 4, 14, 56, 110, '#fff3cf');
  px(ctx, 10, 6, 44, 14, '#fff8e0');
  px(ctx, 20, 2, 24, 8, '#ffffff');

  // Subtle pastel azure & warm golden cathedral glass panes
  for (let y = 16; y < 120; y += 16) {
    for (let x = 6; x < 58; x += 14) {
      const col = (x + y) % 30 === 0 ? '#d8eeff' : '#fff0be';
      px(ctx, x + 1, y + 1, 12, 14, col);
    }
  }
  // Radiant golden cross glow at center of lancet
  px(ctx, 28, 22, 8, 72, '#ffffff');
  px(ctx, 14, 42, 36, 8, '#ffffff');

  // Delicate lead mullions
  px(ctx, 31, 4, 2, 120, '#594e43');
  px(ctx, 18, 12, 1, 112, '#6e6255');
  px(ctx, 45, 12, 1, 112, '#6e6255');
  for (let y = 32; y < 120; y += 22) {
    px(ctx, 4, y, 56, 2, '#594e43');
  }
  return toPixelTex(canvas);
}

/**
 * 爱丽丝的黄白混生向日百合花丛（FF7 Remake 标志性亮黄与纯白百合花海）
 */
export function createYellowLilyClusterTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(48, 48);

  const stems = [
    { x: 10, topY: 16, white: false },
    { x: 22, topY: 9, white: true },
    { x: 35, topY: 15, white: false },
    { x: 16, topY: 23, white: true },
    { x: 29, topY: 21, white: false },
    { x: 40, topY: 25, white: true },
  ];

  // Soft lush green foliage & grass base
  for (let i = 0; i < 11; i++) {
    const gx = 3 + i * 4;
    px(ctx, gx, 35, 3, 13, i % 2 === 0 ? '#2b592c' : '#3d7839');
    px(ctx, gx + 1, 31, 2, 7, '#64ab52');
  }

  for (const s of stems) {
    px(ctx, s.x, s.topY + 4, 2, 44 - s.topY, '#2b5e2e');
    px(ctx, s.x + 1, s.topY + 4, 1, 40 - s.topY, '#66b354');
    px(ctx, s.x - 4, s.topY + 13, 4, 2, '#498f40');
    px(ctx, s.x + 2, s.topY + 16, 4, 2, '#62b053');

    if (s.white) {
      px(ctx, s.x - 4, s.topY - 2, 10, 8, '#c9c6b8');
      px(ctx, s.x - 5, s.topY, 12, 4, '#f2f0e6');
      px(ctx, s.x - 3, s.topY - 3, 8, 8, '#ffffff');
      px(ctx, s.x, s.topY, 2, 2, '#ffe159');
    } else {
      px(ctx, s.x - 4, s.topY - 2, 10, 8, '#d49419');
      px(ctx, s.x - 5, s.topY, 12, 4, '#ffd23b');
      px(ctx, s.x - 3, s.topY - 3, 8, 8, '#ffeb6b');
      px(ctx, s.x - 1, s.topY - 1, 4, 4, '#fffbd1');
      px(ctx, s.x, s.topY, 2, 2, '#ffffff');
    }
  }

  return toPixelTex(canvas);
}

/**
 * FF7 Remake 教堂墙面破损绯红挂毯
 */
export function createTatteredBannerTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(32, 64);
  px(ctx, 3, 0, 26, 46, '#6e221e');
  px(ctx, 5, 2, 22, 42, '#8c2f28');
  px(ctx, 6, 4, 20, 3, '#c79642');
  // Tattered frayed hem at bottom
  px(ctx, 4, 46, 7, 12, '#6e221e');
  px(ctx, 13, 46, 5, 8, '#7a2722');
  px(ctx, 21, 46, 6, 15, '#6e221e');
  px(ctx, 14, 16, 4, 18, '#a63e34');
  return toPixelTex(canvas);
}

export function createIvyVineTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(32, 64);
  for (let y = 0; y < 62; y += 6) {
    const sway = Math.round(Math.sin(y * 0.18) * 3);
    px(ctx, 14 + sway, y, 2, 7, '#224726');
    px(ctx, 10 + sway, y + 1, 5, 4, '#2f6632');
    px(ctx, 11 + sway, y + 1, 3, 2, '#5ba14e');
    px(ctx, 16 + sway, y + 3, 5, 4, '#2b5e2e');
    px(ctx, 17 + sway, y + 3, 3, 2, '#6eb85c');
  }
  return toPixelTex(canvas);
}

export function createFlowerbedSoilTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(64, 64);
  px(ctx, 0, 0, 64, 64, '#36572b');
  for (let y = 0; y < 64; y += 4) {
    for (let x = 0; x < 64; x += 4) {
      if ((x + y) % 8 === 0) {
        px(ctx, x, y, 3, 3, '#4b7838');
      } else if ((x * 3 + y) % 12 === 0) {
        px(ctx, x, y, 2, 2, '#5c4a32');
      }
    }
  }
  // Tiny fallen yellow petals on the moss
  px(ctx, 14, 20, 2, 2, '#ffe46b');
  px(ctx, 42, 36, 2, 2, '#ffe46b');
  px(ctx, 28, 50, 2, 2, '#fff5a8');
  return toPixelTex(canvas, 2, 2);
}

export function createFF7CharacterSheet(who: 'aerith' | 'cloud' | 'tifa'): THREE.CanvasTexture {
  return createAnimeNpcSheet(who);
}

export function createFF7PortraitDataUrl(
  who: 'aerith' | 'cloud' | 'tifa' | 'zack' | 'flowers',
): string {
  if (who === 'zack') {
    return './art/soldier-portrait.png?v=5';
  }
  if (who !== 'flowers') {
    return createAnimeNpcPortrait(who);
  }
  const { canvas, ctx } = makeCanvas(64, 64);
  px(ctx, 0, 0, 64, 64, '#1b3d2b');
  px(ctx, 3, 3, 58, 58, '#29573b');
  for (const [fx, fy] of [
    [18, 26],
    [32, 18],
    [44, 28],
    [25, 38],
    [38, 40],
  ]) {
    if (fx !== undefined && fy !== undefined) {
      px(ctx, fx, fy + 4, 2, 24, '#4e9644');
      px(ctx, fx - 5, fy - 2, 12, 8, '#f5c731');
      px(ctx, fx - 3, fy - 4, 8, 10, '#ffe866');
      px(ctx, fx - 1, fy - 1, 4, 4, '#ffffff');
    }
  }
  return canvas.toDataURL('image/png');
}
