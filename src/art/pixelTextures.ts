import * as THREE from 'three';
import type { RelicIconKind } from '../data/portfolio';

function createPixelCanvas(width: number, height: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Failed to acquire 2D canvas context for procedural pixel art');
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

function finalizePixelTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  isDataMap = false,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.colorSpace = isDataMap ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  if (repeatX > 1 || repeatY > 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  } else {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * 绘制 64x64 精细 FFBE / Final Fantasy Resonance 比例骑士精灵（类似 Rain 绯红战袍 + 银甲 + 巨剑）
 */
function drawResonanceHeroFrame(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  dir: 'down' | 'left' | 'right' | 'up',
  frame: number,
): void {
  const step = frame === 1 ? -1 : frame === 3 ? 1 : 0;
  const bob = frame === 1 || frame === 3 ? -2 : 0;

  const outline = '#121321';
  const hairDark = '#a66f1f';
  const hairMid = '#e5b244';
  const hairHi = '#fff0a3';
  const skin = '#f9d6b3';
  const skinShade = '#d9a47c';
  const coatDark = '#781427';
  const coatMid = '#be213c';
  const coatHi = '#e84359';
  const tunicDark = '#152544';
  const tunicMid = '#223e72';
  const tunicHi = '#3c68b3';
  const steelDark = '#5d6b87';
  const steelMid = '#a5b7d6';
  const steelHi = '#eef6ff';
  const gold = '#f5ca60';
  const boot = '#261e29';

  const y = oy + bob;

  // Greatsword strapped diagonally behind back (classic FF Resonance knight silhouette)
  if (dir === 'up' || dir === 'down') {
    for (let i = 0; i < 18; i++) {
      const sx = ox + 17 + i;
      const sy = y + 10 + i * 1.4;
      px(ctx, sx - 1, sy - 1, 5, 4, outline);
      px(ctx, sx, sy, 3, 2, steelMid);
      px(ctx, sx, sy, 1, 2, steelHi);
    }
    // Sword pommel & crossguard above left shoulder
    px(ctx, ox + 14, y + 6, 6, 4, outline);
    px(ctx, ox + 15, y + 7, 4, 2, gold);
  } else {
    const bladeDir = dir === 'right' ? -1 : 1;
    const baseX = dir === 'right' ? ox + 22 : ox + 38;
    for (let i = 0; i < 15; i++) {
      const sx = baseX + bladeDir * i * 0.9;
      const sy = y + 26 + i * 0.6;
      px(ctx, sx - 1, sy - 1, 5, 4, outline);
      px(ctx, sx, sy, 3, 2, steelHi);
    }
  }

  // Flowing crimson knight coat-tails behind legs
  if (dir === 'down') {
    px(ctx, ox + 16, y + 28, 32, 23, outline);
    px(ctx, ox + 18, y + 30, 28, 19, coatDark);
    px(ctx, ox + 20, y + 30, 24, 15, coatMid);
    px(ctx, ox + 18 + step * 2, y + 47, 28, 4, gold);
  } else if (dir === 'up') {
    px(ctx, ox + 15, y + 26, 34, 26, outline);
    px(ctx, ox + 17, y + 28, 30, 22, coatMid);
    px(ctx, ox + 20, y + 30, 24, 15, coatHi);
    px(ctx, ox + 17, y + 44, 30, 5, coatDark);
    px(ctx, ox + 18 + step * 2, y + 49, 28, 3, gold);
  } else {
    const coatX = dir === 'right' ? ox + 14 : ox + 30;
    px(ctx, coatX, y + 27, 20, 24, outline);
    px(ctx, coatX + 2, y + 29, 16, 20, coatMid);
    px(ctx, coatX + (dir === 'right' ? 2 : 8), y + 31, 8, 13, coatHi);
    px(ctx, coatX + (dir === 'right' ? -step * 2 : step * 2), y + 47, 16, 4, gold);
  }

  // Armored boots & legs
  const leftLegY = oy + 50 + (step === -1 ? -3 : 0);
  const rightLegY = oy + 50 + (step === 1 ? -3 : 0);
  if (dir === 'down' || dir === 'up') {
    px(ctx, ox + 20, leftLegY, 10, 11, outline);
    px(ctx, ox + 22, leftLegY + 1, 6, 9, boot);
    px(ctx, ox + 22, leftLegY + 2, 6, 3, steelMid);
    px(ctx, ox + 34, rightLegY, 10, 11, outline);
    px(ctx, ox + 36, rightLegY + 1, 6, 9, boot);
    px(ctx, ox + 36, rightLegY + 2, 6, 3, steelMid);
  } else {
    px(ctx, ox + 23 - step * 4, oy + 50, 11, 11, outline);
    px(ctx, ox + 25 - step * 4, oy + 52, 7, 8, boot);
    px(ctx, ox + 25 - step * 4, oy + 52, 7, 3, steelMid);
    px(ctx, ox + 30 + step * 4, oy + 50, 11, 11, outline);
    px(ctx, ox + 32 + step * 4, oy + 52, 7, 8, boot);
    px(ctx, ox + 32 + step * 4, oy + 52, 7, 3, steelMid);
  }

  // Royal navy chestplate + white/gold Grandshelt tabard + crimson mantle
  px(ctx, ox + 18, y + 27, 28, 22, outline);
  px(ctx, ox + 20, y + 29, 24, 18, tunicMid);
  px(ctx, ox + 22, y + 29, 20, 8, tunicHi);
  px(ctx, ox + 20, y + 41, 24, 6, tunicDark);
  // Central silver-white sash & crimson collar
  px(ctx, ox + 28, y + 29, 8, 17, steelHi);
  px(ctx, ox + 30, y + 31, 4, 13, '#48c6ff');
  px(ctx, ox + 20, y + 39, 24, 4, gold);
  px(ctx, ox + 29, y + 39, 6, 4, '#fff4bf');
  px(ctx, ox + 21, y + 25, 22, 6, coatHi);
  px(ctx, ox + 23, y + 27, 18, 4, coatMid);

  // Silver knight shoulder pauldrons
  px(ctx, ox + 14, y + 26, 10, 9, outline);
  px(ctx, ox + 16, y + 28, 6, 5, steelMid);
  px(ctx, ox + 16, y + 28, 4, 2, steelHi);
  px(ctx, ox + 40, y + 26, 10, 9, outline);
  px(ctx, ox + 42, y + 28, 6, 5, steelMid);
  px(ctx, ox + 42, y + 28, 4, 2, steelHi);

  // Gauntlets swinging with stride
  if (dir === 'down' || dir === 'up') {
    px(ctx, ox + 14, y + 35 + step * 2, 7, 11, outline);
    px(ctx, ox + 16, y + 37 + step * 2, 3, 7, steelDark);
    px(ctx, ox + 16, y + 41 + step * 2, 3, 3, skin);
    px(ctx, ox + 43, y + 35 - step * 2, 7, 11, outline);
    px(ctx, ox + 45, y + 37 - step * 2, 3, 7, steelDark);
    px(ctx, ox + 45, y + 41 - step * 2, 3, 3, skin);
  }

  // Detailed anime/JRPG head + spiky blonde Grandshelt hair
  px(ctx, ox + 18, y + 7, 28, 20, outline);
  px(ctx, ox + 20, y + 4, 24, 6, outline);
  // Spiky hair tips on top & sides
  px(ctx, ox + 15, y + 11, 5, 7, outline);
  px(ctx, ox + 44, y + 11, 5, 7, outline);
  px(ctx, ox + 24, y + 2, 7, 4, outline);
  px(ctx, ox + 35, y + 3, 6, 4, outline);

  if (dir === 'up') {
    px(ctx, ox + 20, y + 6, 24, 19, hairMid);
    px(ctx, ox + 22, y + 6, 20, 8, hairHi);
    px(ctx, ox + 20, y + 19, 24, 6, hairDark);
    px(ctx, ox + 17, y + 12, 4, 5, hairDark);
    px(ctx, ox + 43, y + 12, 4, 5, hairDark);
  } else if (dir === 'down') {
    // Face
    px(ctx, ox + 22, y + 14, 20, 12, skin);
    px(ctx, ox + 22, y + 24, 20, 2, skinShade);
    // Expressive JRPG sapphire eyes
    px(ctx, ox + 24, y + 17, 4, 5, '#142347');
    px(ctx, ox + 36, y + 17, 4, 5, '#142347');
    px(ctx, ox + 25, y + 18, 3, 3, '#39a7ff');
    px(ctx, ox + 37, y + 18, 3, 3, '#39a7ff');
    px(ctx, ox + 25, y + 17, 2, 2, '#ffffff');
    px(ctx, ox + 37, y + 17, 2, 2, '#ffffff');
    // Layered spiky blonde bangs
    px(ctx, ox + 20, y + 6, 24, 9, hairMid);
    px(ctx, ox + 22, y + 5, 20, 5, hairHi);
    px(ctx, ox + 25, y + 3, 5, 3, hairHi);
    px(ctx, ox + 36, y + 4, 4, 3, hairMid);
    px(ctx, ox + 17, y + 12, 5, 8, hairDark);
    px(ctx, ox + 42, y + 12, 5, 8, hairDark);
    px(ctx, ox + 27, y + 13, 6, 3, hairMid);
    px(ctx, ox + 34, y + 12, 4, 3, hairHi);
  } else {
    const faceRight = dir === 'right';
    px(ctx, ox + 20, y + 6, 24, 19, hairMid);
    px(ctx, ox + 22, y + 5, 20, 7, hairHi);
    const faceX = faceRight ? ox + 30 : ox + 22;
    px(ctx, faceX, y + 14, 12, 12, skin);
    px(ctx, faceX, y + 24, 12, 2, skinShade);
    const eyeX = faceRight ? ox + 35 : ox + 24;
    px(ctx, eyeX, y + 17, 4, 5, '#142347');
    px(ctx, eyeX + 1, y + 18, 2, 3, '#39a7ff');
    px(ctx, eyeX + 1, y + 17, 2, 2, '#ffffff');
    const backHairX = faceRight ? ox + 17 : ox + 38;
    px(ctx, backHairX, y + 12, 9, 12, hairDark);
  }
}

export function createHeroSpriteSheet(): THREE.CanvasTexture {
  const { canvas, ctx } = createPixelCanvas(256, 256);
  const dirs: Array<'down' | 'left' | 'right' | 'up'> = ['down', 'left', 'right', 'up'];
  dirs.forEach((dir, row) => {
    for (let col = 0; col < 4; col++) {
      drawResonanceHeroFrame(ctx, col * 64, row * 64, dir, col);
    }
  });
  return finalizePixelTexture(canvas);
}

export function createHeroPortraitDataUrl(): string {
  const { canvas, ctx } = createPixelCanvas(64, 64);
  px(ctx, 0, 0, 64, 64, '#113a5c');
  px(ctx, 2, 2, 60, 60, '#1c5c8a');
  px(ctx, 4, 4, 56, 56, '#143f63');
  drawResonanceHeroFrame(ctx, 0, 4, 'down', 0);
  return canvas.toDataURL('image/png');
}

/**
 * 64x64 圣殿引路骑士 / 莫古力风格皇家指引者（2 帧呼吸动画）
 */
export function createArchivistSpriteSheet(): THREE.CanvasTexture {
  const { canvas, ctx } = createPixelCanvas(128, 64);
  for (let frame = 0; frame < 2; frame++) {
    const ox = frame * 64;
    const bob = frame === 1 ? -2 : 0;
    const outline = '#121526';

    // Golden crystal staff on right
    px(ctx, ox + 46, 18 + bob, 4, 38, '#7a522c');
    px(ctx, ox + 43, 10 + bob, 10, 10, outline);
    px(ctx, ox + 45, 12 + bob, 6, 6, frame === 0 ? '#69dcff' : '#e0f8ff');

    // Royal cerulean-and-white mage robe
    px(ctx, ox + 18, 26 + bob, 28, 30, outline);
    px(ctx, ox + 20, 28 + bob, 24, 26, '#1c4d7a');
    px(ctx, ox + 24, 30 + bob, 16, 22, '#2b70ab');
    px(ctx, ox + 29, 30 + bob, 6, 22, '#eaf6ff');
    px(ctx, ox + 20, 49 + bob, 24, 4, '#f5ca60');

    // White & blue hooded cowl + glowing crystal eyes
    px(ctx, ox + 18, 10 + bob, 28, 20, outline);
    px(ctx, ox + 22, 6 + bob, 20, 6, outline);
    px(ctx, ox + 20, 12 + bob, 24, 16, '#266399');
    px(ctx, ox + 24, 8 + bob, 16, 6, '#5ca8e6');
    px(ctx, ox + 24, 16 + bob, 16, 10, '#101d33');
    px(ctx, ox + 26, 19 + bob, 4, 4, '#88ebff');
    px(ctx, ox + 34, 19 + bob, 4, 4, '#88ebff');
    // Tiny crimson moogle pom-pom bobbing above hood
    px(ctx, ox + 30, 2 + bob, 5, 5, outline);
    px(ctx, ox + 31, 3 + bob, 3, 3, '#ff4d6d');
  }
  return finalizePixelTexture(canvas);
}

export function createArchivistPortraitDataUrl(): string {
  const { canvas, ctx } = createPixelCanvas(64, 64);
  px(ctx, 0, 0, 64, 64, '#103554');
  px(ctx, 3, 3, 58, 58, '#1a537d');
  px(ctx, 46, 18, 4, 38, '#7a522c');
  px(ctx, 43, 10, 10, 10, '#121526');
  px(ctx, 45, 12, 6, 6, '#88ebff');
  px(ctx, 18, 26, 28, 30, '#121526');
  px(ctx, 20, 28, 24, 26, '#1c4d7a');
  px(ctx, 24, 30, 16, 22, '#2b70ab');
  px(ctx, 29, 30, 6, 22, '#eaf6ff');
  px(ctx, 18, 10, 28, 20, '#121526');
  px(ctx, 22, 6, 20, 6, '#121526');
  px(ctx, 20, 12, 24, 16, '#266399');
  px(ctx, 24, 8, 16, 6, '#5ca8e6');
  px(ctx, 24, 16, 16, 10, '#101d33');
  px(ctx, 26, 19, 4, 4, '#88ebff');
  px(ctx, 34, 19, 4, 4, '#88ebff');
  px(ctx, 30, 2, 5, 5, '#121526');
  px(ctx, 31, 3, 3, 3, '#ff4d6d');
  return canvas.toDataURL('image/png');
}

/**
 * 64x64 圣殿水晶体“幻兵 (Vision)”灵体像素图：致敬 FF Resonance 标志性的蓝青色半透明幻兵守护者
 */
export function createSpectralVisionTexture(
  kind: RelicIconKind,
  accentHex: string,
): THREE.CanvasTexture {
  const { canvas, ctx } = createPixelCanvas(64, 64);

  // Ethereal crystal aura diamond halo behind emblem
  for (let i = 0; i < 18; i++) {
    const w = i < 9 ? (i + 1) * 4 : (18 - i) * 4;
    px(ctx, 32 - w / 2, 10 + i * 2, w, 2, 'rgba(92, 208, 255, 0.22)');
  }
  // Sparkling mana motes around the Vision
  px(ctx, 12, 14, 2, 2, '#e6fbff');
  px(ctx, 50, 18, 2, 2, accentHex);
  px(ctx, 16, 48, 2, 2, accentHex);
  px(ctx, 48, 44, 3, 3, '#ffffff');
  px(ctx, 31, 5, 2, 4, '#ffffff');

  drawRelicGlyph64(ctx, kind, accentHex, 0, 0);
  return finalizePixelTexture(canvas);
}

export function createTorchFlameSheet(): THREE.CanvasTexture {
  const { canvas, ctx } = createPixelCanvas(64, 16);
  const shapes = [
    { tipX: 7, tipY: 2, sparkX: 10, sparkY: 1 },
    { tipX: 8, tipY: 1, sparkX: 5, sparkY: 2 },
    { tipX: 7, tipY: 3, sparkX: 11, sparkY: 2 },
    { tipX: 6, tipY: 1, sparkX: 9, sparkY: 0 },
  ];

  shapes.forEach((s, idx) => {
    const ox = idx * 16;
    px(ctx, ox + 4, 8, 8, 7, '#e35d1e');
    px(ctx, ox + 5, 5, 6, 9, '#ff982b');
    px(ctx, ox + s.tipX, s.tipY, 3, 5, '#ff982b');
    px(ctx, ox + 6, 7, 4, 7, '#ffe066');
    px(ctx, ox + 7, 10, 2, 4, '#fffbe0');
    px(ctx, ox + s.sparkX, s.sparkY, 1, 1, '#fff0a8');
  });

  return finalizePixelTexture(canvas);
}

/**
 * 日光格兰谢尔特石灰岩/大理石方砖（128x128 色彩图 + 同源凹凸 Bump Map，让 3D 阳光打出真实的浮雕质感）
 */
export function createGrandsheltFloorTextures(
  repeatX: number,
  repeatY: number,
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const { canvas, ctx } = createPixelCanvas(128, 128);
  const { canvas: bumpCanvas, ctx: bCtx } = createPixelCanvas(128, 128);

  px(bCtx, 0, 0, 128, 128, '#404040');

  for (let ty = 0; ty < 2; ty++) {
    for (let tx = 0; tx < 2; tx++) {
      const x = tx * 64;
      const y = ty * 64;
      const isWarm = (tx + ty) % 2 === 0;
      const base = isWarm ? '#d4cab4' : '#c0b69f';
      const hi = isWarm ? '#e8e0cc' : '#d6ccb6';
      const lo = isWarm ? '#aba08a' : '#968b76';

      px(ctx, x, y, 64, 64, base);
      // Warm sandstone bevels & grout lines
      px(ctx, x + 2, y + 2, 60, 2, hi);
      px(ctx, x + 2, y + 2, 2, 60, hi);
      px(ctx, x + 2, y + 60, 60, 2, lo);
      px(ctx, x + 60, y + 2, 2, 60, lo);
      px(ctx, x, y, 64, 2, '#7d7463');
      px(ctx, x, y, 2, 64, '#7d7463');

      // Subtle weathered limestone speckles
      px(ctx, x + 12, y + 18, 8, 2, hi);
      px(ctx, x + 36, y + 42, 10, 2, lo);
      px(ctx, x + 22, y + 32, 4, 2, hi);
      px(ctx, x + 48, y + 14, 4, 4, lo);

      // Matching bump elevation (bright = raised tile, dark = recessed grout)
      px(bCtx, x + 2, y + 2, 60, 60, '#d0d0d0');
      px(bCtx, x + 4, y + 4, 56, 56, '#e2e2e2');
      px(bCtx, x + 36, y + 42, 10, 2, '#b0b0b0');
    }
  }

  // Royal gold-inlaid compass diamond at tile intersection
  px(ctx, 59, 59, 10, 10, '#b58a3b');
  px(ctx, 61, 61, 6, 6, '#f0cc75');
  px(ctx, 63, 63, 2, 2, '#fff5cc');
  px(bCtx, 59, 59, 10, 10, '#f2f2f2');

  return {
    map: finalizePixelTexture(canvas, repeatX, repeatY),
    bumpMap: finalizePixelTexture(bumpCanvas, repeatX, repeatY, true),
  };
}

/**
 * 格兰谢尔特皇家海蓝镶金地毯（致敬 Kingdom of Grandshelt 蓝白金骑士配色）
 */
export function createRoyalCarpetTexture(repeatX: number, repeatY: number): THREE.CanvasTexture {
  const { canvas, ctx } = createPixelCanvas(64, 64);
  px(ctx, 0, 0, 64, 64, '#184478');

  for (let y = 0; y < 64; y += 4) {
    for (let x = 0; x < 64; x += 4) {
      if ((x + y) % 8 === 0) {
        px(ctx, x, y, 2, 2, '#1f5491');
      }
    }
  }

  // Crisp crimson & gold woven borders
  px(ctx, 0, 0, 2, 64, '#8a1c34');
  px(ctx, 62, 0, 2, 64, '#8a1c34');
  px(ctx, 3, 0, 4, 64, '#c7963a');
  px(ctx, 4, 0, 2, 64, '#f7d883');
  px(ctx, 57, 0, 4, 64, '#c7963a');
  px(ctx, 58, 0, 2, 64, '#f7d883');

  // Center crystal crest weave
  for (let y = 8; y < 64; y += 16) {
    px(ctx, 29, y, 6, 6, '#2f7bc4');
    px(ctx, 30, y + 1, 4, 4, '#f5d27a');
    px(ctx, 31, y + 2, 2, 2, '#fff8db');
  }

  return finalizePixelTexture(canvas, repeatX, repeatY);
}

/**
 * 温暖象牙砂岩城堡砖墙 + Bump Map
 */
export function createPalaceWallTextures(
  repeatX: number,
  repeatY: number,
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const { canvas, ctx } = createPixelCanvas(64, 64);
  const { canvas: bumpCanvas, ctx: bCtx } = createPixelCanvas(64, 64);

  px(ctx, 0, 0, 64, 64, '#b8ae99');
  px(bCtx, 0, 0, 64, 64, '#454545');

  const rowH = 12;
  for (let row = 0; row < 4; row++) {
    const y = row * rowH;
    const offset = row % 2 === 0 ? 0 : 16;
    for (let col = -1; col < 3; col++) {
      const x = col * 32 + offset;
      px(ctx, x + 1, y + 1, 30, rowH - 2, row % 2 === 0 ? '#cdc3ad' : '#c2b7a0');
      px(ctx, x + 1, y + 1, 30, 1, '#e5ddc8');
      px(ctx, x + 1, y + rowH - 2, 30, 1, '#998f7b');
      px(ctx, x, y, 1, rowH, '#7d7362');
      px(bCtx, x + 1, y + 1, 30, rowH - 2, '#dcdcdc');
    }
    px(ctx, 0, y, 64, 1, '#7d7362');
  }

  // Carved golden molding & warm slate stone dado
  px(ctx, 0, 48, 64, 3, '#c4963f');
  px(ctx, 0, 49, 64, 1, '#fae08c');
  px(ctx, 0, 51, 64, 13, '#8c8372');
  for (let x = 4; x < 64; x += 16) {
    px(ctx, x, 53, 12, 9, '#a19784');
    px(ctx, x + 1, 54, 10, 1, '#c4baaa');
    px(bCtx, x, 53, 12, 9, '#e8e8e8');
  }

  return {
    map: finalizePixelTexture(canvas, repeatX, repeatY),
    bumpMap: finalizePixelTexture(bumpCanvas, repeatX, repeatY, true),
  };
}

export function createPillarTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = createPixelCanvas(32, 64);
  px(ctx, 0, 0, 32, 64, '#d8d0be');

  for (let x = 0; x < 32; x += 4) {
    px(ctx, x, 6, 1, 52, '#a39986');
    px(ctx, x + 1, 6, 2, 52, '#ded6c5');
    px(ctx, x + 3, 6, 1, 52, '#f5efe0');
  }

  px(ctx, 0, 0, 32, 6, '#c2923a');
  px(ctx, 0, 2, 32, 2, '#fae296');
  px(ctx, 0, 58, 32, 6, '#c2923a');
  px(ctx, 0, 60, 32, 2, '#fae296');

  return finalizePixelTexture(canvas);
}

export function createStainedGlassTexture(accentHex = '#48c6ff'): THREE.CanvasTexture {
  const { canvas, ctx } = createPixelCanvas(64, 128);
  px(ctx, 0, 0, 64, 128, '#2d2825');

  // Bright sunlit azure cathedral glass
  px(ctx, 5, 16, 54, 106, '#3c8be0');
  px(ctx, 9, 20, 46, 98, '#5eb4ff');
  px(ctx, 10, 10, 44, 10, '#5eb4ff');
  px(ctx, 18, 6, 28, 8, '#8ad2ff');
  px(ctx, 25, 4, 14, 6, '#d9f4ff');

  for (let y = 24; y < 116; y += 16) {
    for (let x = 12; x < 52; x += 16) {
      px(ctx, x + 2, y + 2, 12, 12, (x + y) % 32 === 0 ? '#78cbff' : '#4a9ef0');
      px(ctx, x + 6, y + 6, 4, 4, accentHex);
    }
  }

  // Luminous sun-crystal emblem in center
  px(ctx, 22, 42, 20, 20, '#ffd466');
  px(ctx, 26, 36, 12, 32, '#fff0a6');
  px(ctx, 16, 46, 32, 12, '#fff0a6');
  px(ctx, 27, 47, 10, 10, '#ffffff');
  px(ctx, 29, 49, 6, 6, accentHex);

  px(ctx, 31, 4, 2, 120, '#2d2825');
  px(ctx, 5, 51, 54, 2, '#2d2825');
  px(ctx, 5, 84, 54, 2, '#2d2825');
  px(ctx, 5, 16, 54, 2, '#2d2825');

  return finalizePixelTexture(canvas);
}

export function createBannerTexture(accentHex = '#f5c75d'): THREE.CanvasTexture {
  const { canvas, ctx } = createPixelCanvas(32, 64);
  px(ctx, 2, 0, 28, 54, '#143c6e');
  px(ctx, 4, 2, 24, 50, '#1e589e');
  px(ctx, 2, 54, 11, 8, '#143c6e');
  px(ctx, 19, 54, 11, 8, '#143c6e');
  px(ctx, 4, 54, 7, 5, '#1e589e');
  px(ctx, 21, 54, 7, 5, '#1e589e');

  px(ctx, 3, 2, 2, 56, '#d9a441');
  px(ctx, 27, 2, 2, 56, '#d9a441');
  px(ctx, 3, 2, 26, 2, '#fae18c');

  // Grandshelt Crystal Wing crest
  px(ctx, 14, 14, 4, 22, accentHex);
  px(ctx, 10, 18, 12, 12, accentHex);
  px(ctx, 13, 20, 6, 8, '#ffffff');

  return finalizePixelTexture(canvas);
}

export function createBookshelfTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = createPixelCanvas(64, 64);
  px(ctx, 0, 0, 64, 64, '#593622');
  px(ctx, 2, 2, 60, 60, '#361f14');

  const bookColors = ['#b83244', '#2c6cb0', '#2e8a62', '#d49d35', '#7d4bb0', '#cf6532'];
  for (let shelf = 0; shelf < 4; shelf++) {
    const sy = 3 + shelf * 15;
    px(ctx, 2, sy + 12, 60, 3, '#784a30');
    px(ctx, 2, sy + 12, 60, 1, '#9c6644');

    let bx = 4;
    let idx = shelf * 5;
    while (bx < 56) {
      const bw = 3 + (idx % 3);
      const bh = 8 + (idx % 4);
      const col = bookColors[idx % bookColors.length] ?? '#b83244';
      px(ctx, bx, sy + 12 - bh, bw, bh, col);
      px(ctx, bx, sy + 12 - bh + 2, bw, 1, '#fae18c');
      bx += bw + 1;
      idx++;
    }
  }

  return finalizePixelTexture(canvas);
}

/**
 * 致敬 FF Resonance 实机中清澈发光的青碧色水池纹理
 */
export function createWaterTexture(repeatX = 3, repeatY = 3): THREE.CanvasTexture {
  const { canvas, ctx } = createPixelCanvas(64, 64);
  px(ctx, 0, 0, 64, 64, '#1a8ca8');

  for (let y = 0; y < 64; y += 4) {
    px(ctx, (y * 5) % 48, y, 16, 2, '#28b3cc');
    px(ctx, (y * 7 + 16) % 52, y + 1, 10, 1, '#7ae7f7');
  }
  // Crisp bright sun sparkles on water surface
  const sparkles = [
    [10, 14],
    [34, 8],
    [48, 28],
    [22, 42],
    [54, 52],
    [14, 56],
  ];
  for (const [sx, sy] of sparkles) {
    if (sx !== undefined && sy !== undefined) {
      px(ctx, sx, sy, 3, 2, '#e3fbff');
      px(ctx, sx + 1, sy - 1, 1, 4, '#ffffff');
    }
  }

  return finalizePixelTexture(canvas, repeatX, repeatY);
}

/**
 * 阳光庭院像素树丛/常青柏树精灵（赋予城堡庭院自然生机与 HD-2D 层次感）
 */
export function createCourtyardTreeTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = createPixelCanvas(48, 64);
  // Stone planter pot
  px(ctx, 14, 48, 20, 14, '#2e2925');
  px(ctx, 16, 50, 16, 10, '#c7bda8');
  px(ctx, 13, 46, 22, 4, '#ded5c3');
  px(ctx, 16, 54, 16, 2, '#c2923a');

  // Layered sunlit Mediterranean cypress foliage
  const layers = [
    { x: 12, y: 34, w: 24, h: 14 },
    { x: 14, y: 22, w: 20, h: 15 },
    { x: 17, y: 12, w: 14, h: 13 },
    { x: 20, y: 5, w: 8, h: 9 },
  ];
  for (const l of layers) {
    px(ctx, l.x - 1, l.y - 1, l.w + 2, l.h + 2, '#162b22');
    px(ctx, l.x, l.y, l.w, l.h, '#265c42');
    px(ctx, l.x + 2, l.y, l.w - 6, l.h - 3, '#3b8259');
    px(ctx, l.x + 3, l.y + 1, Math.max(3, l.w - 11), Math.max(2, l.h - 7), '#6cb577');
  }
  // Tiny golden-white courtyard blossoms
  px(ctx, 18, 36, 2, 2, '#fff4b8');
  px(ctx, 29, 27, 2, 2, '#fff4b8');
  px(ctx, 21, 18, 2, 2, '#d8f6ff');

  return finalizePixelTexture(canvas);
}

export function createPedestalTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = createPixelCanvas(32, 32);
  px(ctx, 0, 0, 32, 32, '#bfb5a0');
  px(ctx, 1, 1, 30, 30, '#dcd3c1');
  px(ctx, 3, 3, 26, 26, '#cfc5b0');
  px(ctx, 0, 4, 32, 3, '#c7973e');
  px(ctx, 0, 5, 32, 1, '#fae08c');
  px(ctx, 0, 25, 32, 3, '#c7973e');
  px(ctx, 11, 11, 10, 10, '#1e589e');
  px(ctx, 13, 13, 6, 6, '#6be0ff');
  return finalizePixelTexture(canvas);
}

function drawRelicGlyph64(
  ctx: CanvasRenderingContext2D,
  kind: RelicIconKind,
  accentHex: string,
  ox: number,
  oy: number,
): void {
  const dark = '#0f1b2e';
  const bright = '#ffffff';
  const gold = '#f5ca60';

  const s = (x: number, y: number, w: number, h: number, col: string) =>
    px(ctx, ox + x * 2, oy + y * 2, w * 2, h * 2, col);

  switch (kind) {
    case 'crystal':
      s(13, 3, 6, 26, dark);
      s(9, 9, 14, 14, dark);
      s(14, 4, 4, 24, accentHex);
      s(10, 10, 12, 12, accentHex);
      s(13, 7, 4, 14, bright);
      s(12, 12, 3, 5, bright);
      break;
    case 'shield':
      s(7, 5, 18, 16, dark);
      s(10, 20, 12, 6, dark);
      s(13, 25, 6, 4, dark);
      s(8, 6, 16, 14, gold);
      s(10, 8, 12, 11, accentHex);
      s(12, 19, 8, 5, accentHex);
      s(14, 10, 4, 10, bright);
      s(11, 13, 10, 3, bright);
      break;
    case 'compass':
      s(6, 6, 20, 20, dark);
      s(8, 8, 16, 16, gold);
      s(10, 10, 12, 12, '#143c6e');
      s(15, 7, 2, 18, accentHex);
      s(7, 15, 18, 2, accentHex);
      s(14, 14, 4, 4, bright);
      break;
    case 'prism':
      s(14, 4, 4, 4, dark);
      s(11, 8, 10, 6, dark);
      s(7, 14, 18, 10, dark);
      s(14, 6, 4, 16, accentHex);
      s(11, 12, 10, 10, accentHex);
      s(9, 17, 14, 5, '#ffe694');
      s(14, 10, 3, 7, bright);
      break;
    case 'gear':
      s(9, 9, 14, 14, dark);
      s(13, 4, 6, 24, dark);
      s(4, 13, 24, 6, dark);
      s(10, 10, 12, 12, accentHex);
      s(14, 5, 4, 22, accentHex);
      s(5, 14, 22, 4, accentHex);
      s(13, 13, 6, 6, '#143659');
      s(14, 14, 4, 4, bright);
      break;
    case 'quill':
      s(16, 4, 10, 10, dark);
      s(11, 11, 10, 10, dark);
      s(6, 20, 8, 8, dark);
      s(17, 5, 8, 8, accentHex);
      s(12, 12, 8, 8, accentHex);
      s(8, 20, 5, 6, gold);
      s(19, 7, 4, 4, bright);
      break;
    case 'grimoire':
      s(6, 6, 20, 20, dark);
      s(7, 7, 18, 18, accentHex);
      s(9, 9, 14, 14, '#1b2c5e');
      s(7, 7, 4, 18, gold);
      s(14, 12, 6, 8, gold);
      s(16, 14, 2, 4, bright);
      break;
    case 'waystone':
      s(10, 3, 12, 26, dark);
      s(12, 5, 8, 22, '#1f5a8a');
      s(14, 7, 4, 18, accentHex);
      s(11, 14, 10, 3, bright);
      s(15, 10, 2, 11, bright);
      break;
    case 'crown':
      s(5, 10, 22, 14, dark);
      s(6, 14, 20, 9, gold);
      s(6, 9, 4, 7, gold);
      s(14, 7, 4, 9, gold);
      s(22, 9, 4, 7, gold);
      s(15, 16, 2, 4, '#e33b54');
      s(9, 17, 2, 3, '#48c6ff');
      s(21, 17, 2, 3, '#48c6ff');
      break;
  }
}

export function createTapestryTexture(kind: RelicIconKind, accentHex: string): THREE.CanvasTexture {
  const { canvas, ctx } = createPixelCanvas(128, 96);
  px(ctx, 0, 0, 128, 96, '#8f6926');
  px(ctx, 3, 3, 122, 90, '#f5d47a');
  px(ctx, 7, 7, 114, 82, '#133a61');
  px(ctx, 11, 11, 106, 74, '#1b5485');

  // Sunlit sky & mountain crest inside gallery painting
  px(ctx, 11, 58, 106, 27, '#123659');
  px(ctx, 11, 56, 106, 2, accentHex);
  for (let i = 0; i < 16; i++) {
    px(ctx, 14 + ((i * 23) % 96), 14 + ((i * 13) % 38), 2, 2, i % 3 === 0 ? accentHex : '#d9f4ff');
  }

  drawRelicGlyph64(ctx, kind, accentHex, 32, 14);
  return finalizePixelTexture(canvas);
}

export function createProjectBannerDataUrl(kind: RelicIconKind, accentHex: string): string {
  const { canvas, ctx } = createPixelCanvas(192, 80);
  px(ctx, 0, 0, 192, 80, '#0c2c4a');
  px(ctx, 2, 2, 188, 76, '#144770');
  px(ctx, 2, 52, 188, 26, '#0d3152');
  // Subtle cathedral colonnade silhouette
  for (let x = 14; x < 180; x += 26) {
    px(ctx, x, 14, 6, 42, '#1d5d8f');
  }
  for (let i = 0; i < 22; i++) {
    px(ctx, 8 + ((i * 31) % 176), 8 + ((i * 11) % 38), 2, 2, i % 2 === 0 ? '#ffffff' : accentHex);
  }
  px(ctx, 2, 52, 188, 2, accentHex);
  drawRelicGlyph64(ctx, kind, accentHex, 64, 8);
  return canvas.toDataURL('image/png');
}

export function createShadowBlobTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = createPixelCanvas(32, 32);
  const grad = ctx.createRadialGradient(16, 16, 2, 16, 16, 14);
  grad.addColorStop(0, 'rgba(14, 24, 42, 0.52)');
  grad.addColorStop(0.65, 'rgba(14, 24, 42, 0.22)');
  grad.addColorStop(1, 'rgba(14, 24, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 32);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
