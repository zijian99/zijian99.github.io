import * as THREE from 'three';

export type AnimeNpcId = 'shinoaki' | 'nanako' | 'eiko' | 'aerith' | 'cloud' | 'tifa';

interface NpcStyle {
  hairDark: string;
  hairMid: string;
  hairHi: string;
  eye: string;
  skin: string;
  skinShade: string;
  topMain: string;
  topShade: string;
  topHi: string;
  inner: string;
  bottomMain: string;
  bottomShade: string;
  boots: string;
  accent: string;
  hairStyle: 'long-straight' | 'shoulder-bob' | 'long-wavy' | 'aerith-braid' | 'spiky-male' | 'tifa-long';
  isMale?: boolean;
  hasRibbon?: boolean;
  hasSketchbook?: boolean;
  hasStaff?: boolean;
  hasBusterSword?: boolean;
  hasRedGloves?: boolean;
  coatLength?: 'short' | 'mid' | 'long';
}

const NPC_STYLES: Record<AnimeNpcId, NpcStyle> = {
  shinoaki: {
    hairDark: '#1b2742',
    hairMid: '#2b406b',
    hairHi: '#5b7ec2',
    eye: '#3f7de0',
    skin: '#fde2cc',
    skinShade: '#e5bca0',
    topMain: '#c8ebd9',
    topShade: '#97c7b0',
    topHi: '#e6f9ef',
    inner: '#fffaf4',
    bottomMain: '#384664',
    bottomShade: '#232c42',
    boots: '#5c3c2e',
    accent: '#ff94ba',
    hairStyle: 'long-straight',
    hasSketchbook: true,
    coatLength: 'mid',
  },
  nanako: {
    hairDark: '#693020',
    hairMid: '#9e4d34',
    hairHi: '#d47c5b',
    eye: '#b5562b',
    skin: '#fde2cc',
    skinShade: '#e5bca0',
    topMain: '#f5b384',
    topShade: '#cf8757',
    topHi: '#ffd3b0',
    inner: '#fffaf2',
    bottomMain: '#3c5c8a',
    bottomShade: '#273f63',
    boots: '#4d352c',
    accent: '#ffdb8a',
    hairStyle: 'shoulder-bob',
    coatLength: 'short',
  },
  eiko: {
    hairDark: '#87513e',
    hairMid: '#bf7c63',
    hairHi: '#eab099',
    eye: '#2e6b94',
    skin: '#fde2cc',
    skinShade: '#e5bca0',
    topMain: '#eee2ce',
    topShade: '#c7b69c',
    topHi: '#fcf7ee',
    inner: '#244b7d',
    bottomMain: '#283042',
    bottomShade: '#191f2b',
    boots: '#2d2429',
    accent: '#7be4ff',
    hairStyle: 'long-wavy',
    coatLength: 'long',
  },
  aerith: {
    hairDark: '#522c1f',
    hairMid: '#7d4633',
    hairHi: '#b8765c',
    eye: '#28b88a',
    skin: '#fde0c8',
    skinShade: '#e0b79b',
    topMain: '#c93855',
    topShade: '#911f37',
    topHi: '#eb6580',
    inner: '#f2b8c6',
    bottomMain: '#e89eb1',
    bottomShade: '#bd6d84',
    boots: '#593327',
    accent: '#ff6690',
    hairStyle: 'aerith-braid',
    hasRibbon: true,
    hasStaff: true,
    coatLength: 'long',
  },
  cloud: {
    hairDark: '#a67b1f',
    hairMid: '#dfb542',
    hairHi: '#ffe885',
    eye: '#45d4ff',
    skin: '#f5cfa8',
    skinShade: '#d4a77f',
    topMain: '#2d2a52',
    topShade: '#1b1836',
    topHi: '#4a457a',
    inner: '#201e3b',
    bottomMain: '#25263d',
    bottomShade: '#161726',
    boots: '#1b1921',
    accent: '#8ca0ba',
    hairStyle: 'spiky-male',
    isMale: true,
    hasBusterSword: true,
    coatLength: 'short',
  },
  tifa: {
    hairDark: '#171722',
    hairMid: '#262738',
    hairHi: '#484a66',
    eye: '#d6334c',
    skin: '#fadbc2',
    skinShade: '#deb497',
    topMain: '#edf2f8',
    topShade: '#c4cfde',
    topHi: '#ffffff',
    inner: '#242536',
    bottomMain: '#202130',
    bottomShade: '#13141f',
    boots: '#241b24',
    accent: '#d62b42',
    hairStyle: 'tifa-long',
    hasRedGloves: true,
    coatLength: 'short',
  },
};

function drawPolygon(
  ctx: CanvasRenderingContext2D,
  pts: Array<[number, number]>,
  fill: string,
  stroke?: string,
  lineWidth = 2.4,
): void {
  if (pts.length === 0) return;
  ctx.beginPath();
  const first = pts[0];
  if (!first) return;
  ctx.moveTo(first[0], first[1]);
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i];
    if (p) ctx.lineTo(p[0], p[1]);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

/**
 * 与主角同比例（约 6 头身、256x256 平滑抗锯齿手绘光影）的 HD-2D 角色精灵绘制器，
 * 彻底消除高精主角与低精方块 NPC 之间的「跨次元」割裂感。
 */
function paintAnimeCharacter(
  ctx: CanvasRenderingContext2D,
  who: AnimeNpcId,
  ox: number,
  oy: number,
  breathOffset: number,
): void {
  const s = NPC_STYLES[who];
  const ink = '#171824';
  const cx = ox + 128;
  const y = oy + breathOffset;
  const footY = oy + 242;

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // --- Back props (Cloud's Buster Sword / Aerith's Guard Stick) ---
  if (s.hasBusterSword) {
    ctx.save();
    ctx.translate(cx - 28, y + 66);
    ctx.rotate(-0.62);
    // Blade
    const bladeGrad = ctx.createLinearGradient(-14, 0, 14, 0);
    bladeGrad.addColorStop(0, '#444d5c');
    bladeGrad.addColorStop(0.55, '#7c8a9e');
    bladeGrad.addColorStop(1, '#dbe6f5');
    drawPolygon(
      ctx,
      [
        [-13, -44],
        [13, -44],
        [13, 86],
        [0, 102],
        [-13, 86],
      ],
      bladeGrad as unknown as string,
      ink,
      2.6,
    );
    // Materia slots
    ctx.fillStyle = '#1b202b';
    ctx.beginPath();
    ctx.arc(0, -16, 4.2, 0, Math.PI * 2);
    ctx.arc(0, -2, 4.2, 0, Math.PI * 2);
    ctx.fill();
    // Guard & Hilt
    drawPolygon(
      ctx,
      [
        [-17, -50],
        [17, -50],
        [17, -42],
        [-17, -42],
      ],
      '#948158',
      ink,
      2.2,
    );
    drawPolygon(
      ctx,
      [
        [-4.5, -74],
        [4.5, -74],
        [4.5, -50],
        [-4.5, -50],
      ],
      '#612a26',
      ink,
      2.2,
    );
    ctx.restore();
  }

  if (s.hasStaff) {
    ctx.save();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(cx + 34, y + 52);
    ctx.lineTo(cx + 28, footY - 4);
    ctx.stroke();
    ctx.strokeStyle = '#a86b3e';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(cx + 34, y + 52);
    ctx.lineTo(cx + 28, footY - 4);
    ctx.stroke();
    // Gold ring finial
    ctx.strokeStyle = '#f5ca60';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(cx + 34, y + 48, 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // --- Back flowing hair layer ---
  if (!s.isMale) {
    const hairLen =
      s.hairStyle === 'tifa-long' || s.hairStyle === 'aerith-braid'
        ? 112
        : s.hairStyle === 'long-straight'
          ? 104
          : s.hairStyle === 'long-wavy'
            ? 96
            : 66;
    const hGrad = ctx.createLinearGradient(cx, y + 44, cx, y + 44 + hairLen);
    hGrad.addColorStop(0, s.hairMid);
    hGrad.addColorStop(1, s.hairDark);
    drawPolygon(
      ctx,
      [
        [cx - 24, y + 42],
        [cx + 24, y + 42],
        [cx + 32, y + 48 + hairLen * 0.72],
        [cx + 22, y + 48 + hairLen],
        [cx, y + 44 + hairLen],
        [cx - 22, y + 48 + hairLen],
        [cx - 32, y + 48 + hairLen * 0.72],
      ],
      hGrad as unknown as string,
      ink,
      2.6,
    );
  }

  // --- Slender proportionate legs & grounded boots (anchored cleanly at footY = 242) ---
  const legW = s.isMale ? 11.5 : 8.5;
  const legSpacing = s.isMale ? 12 : 10;
  for (const side of [-1, 1]) {
    const lx = cx + side * legSpacing;
    if (s.isMale) {
      // Dark SOLDIER trousers + boots
      drawPolygon(
        ctx,
        [
          [lx - legW * 0.7, y + 142],
          [lx + legW * 0.7, y + 142],
          [lx + legW * 0.58, footY - 26],
          [lx - legW * 0.58, footY - 26],
        ],
        s.bottomMain,
        ink,
        2.4,
      );
      drawPolygon(
        ctx,
        [
          [lx - legW * 0.62, footY - 28],
          [lx + legW * 0.62, footY - 28],
          [lx + legW * 0.76, footY],
          [lx - legW * 0.76, footY],
        ],
        s.boots,
        ink,
        2.4,
      );
    } else {
      // Slender legs + loafers / boots
      drawPolygon(
        ctx,
        [
          [lx - legW * 0.56, y + 152],
          [lx + legW * 0.56, y + 152],
          [lx + legW * 0.44, footY - 24],
          [lx - legW * 0.44, footY - 24],
        ],
        s.skin,
        ink,
        2.1,
      );
      // Socks / boots
      drawPolygon(
        ctx,
        [
          [lx - legW * 0.52, footY - 26],
          [lx + legW * 0.52, footY - 26],
          [lx + legW * 0.64, footY],
          [lx - legW * 0.64, footY],
        ],
        s.boots,
        ink,
        2.2,
      );
      if (s.hasRedGloves) {
        // Tifa's red boot trim
        drawPolygon(
          ctx,
          [
            [lx - legW * 0.54, footY - 14],
            [lx + legW * 0.54, footY - 14],
            [lx + legW * 0.58, footY - 6],
            [lx - legW * 0.58, footY - 6],
          ],
          s.accent,
        );
      }
    }
  }

  // --- Skirt / Dress / Trousers Hip Silhouette ---
  if (!s.isMale) {
    const skirtBottom = s.coatLength === 'long' ? y + 194 : y + 168;
    const skirtSpread = s.coatLength === 'long' ? 32 : 28;
    const skGrad = ctx.createLinearGradient(cx - 28, y + 124, cx + 28, skirtBottom);
    skGrad.addColorStop(0, s.bottomMain);
    skGrad.addColorStop(1, s.bottomShade);
    drawPolygon(
      ctx,
      [
        [cx - 18, y + 124],
        [cx + 18, y + 124],
        [cx + skirtSpread, skirtBottom],
        [cx - skirtSpread, skirtBottom],
      ],
      skGrad as unknown as string,
      ink,
      2.5,
    );
    // Subtle fabric pleats
    ctx.strokeStyle = 'rgba(20, 22, 36, 0.25)';
    ctx.lineWidth = 1.6;
    for (const pxOff of [-10, 0, 10]) {
      ctx.beginPath();
      ctx.moveTo(cx + pxOff * 0.8, y + 128);
      ctx.lineTo(cx + pxOff * 1.4, skirtBottom - 3);
      ctx.stroke();
    }
  }

  // --- Torso / Jacket / Bolero / Cardigan ---
  const shoulderW = s.isMale ? 27 : 21;
  const waistW = s.isMale ? 20 : 16;
  const topGrad = ctx.createLinearGradient(cx - shoulderW, y + 78, cx + shoulderW, y + 132);
  topGrad.addColorStop(0, s.topHi);
  topGrad.addColorStop(0.55, s.topMain);
  topGrad.addColorStop(1, s.topShade);

  drawPolygon(
    ctx,
    [
      [cx - shoulderW, y + 84],
      [cx - 10, y + 76],
      [cx + 10, y + 76],
      [cx + shoulderW, y + 84],
      [cx + waistW, y + 132],
      [cx - waistW, y + 132],
    ],
    topGrad as unknown as string,
    ink,
    2.5,
  );

  // Inner blouse / collar V-neck
  drawPolygon(
    ctx,
    [
      [cx - 9, y + 78],
      [cx + 9, y + 78],
      [cx + 6, y + 128],
      [cx - 6, y + 128],
    ],
    s.inner,
  );

  // Waist belt or suspender accents
  if (s.isMale) {
    drawPolygon(
      ctx,
      [
        [cx - waistW, y + 124],
        [cx + waistW, y + 124],
        [cx + waistW, y + 133],
        [cx - waistW, y + 133],
      ],
      '#6b4c32',
      ink,
      2.0,
    );
    drawPolygon(
      ctx,
      [
        [cx - 5, y + 124],
        [cx + 5, y + 124],
        [cx + 5, y + 133],
        [cx - 5, y + 133],
      ],
      '#d5e2f2',
      ink,
      1.6,
    );
  } else if (s.hasRedGloves) {
    // Tifa's dark suspenders
    ctx.strokeStyle = '#1e2030';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(cx - 10, y + 80);
    ctx.lineTo(cx - 10, y + 126);
    ctx.moveTo(cx + 10, y + 80);
    ctx.lineTo(cx + 10, y + 126);
    ctx.stroke();
  }

  // --- Arms, Sleeves & Hands ---
  for (const side of [-1, 1]) {
    const sx = cx + side * shoulderW;
    const handX = cx + side * (shoulderW + 6);
    const armFill = s.isMale || s.hasRedGloves ? s.skin : s.topMain;
    drawPolygon(
      ctx,
      [
        [sx - side * 4, y + 84],
        [sx + side * 6, y + 88],
        [handX + side * 4, y + 134],
        [handX - side * 5, y + 134],
      ],
      armFill,
      ink,
      2.2,
    );
    // Forearm glove or hand
    const handFill = s.hasRedGloves ? s.accent : s.isMale ? '#222130' : s.skin;
    drawPolygon(
      ctx,
      [
        [handX - 5, y + 124],
        [handX + 5, y + 124],
        [handX + 4, y + 142],
        [handX - 4, y + 142],
      ],
      handFill,
      ink,
      2.0,
    );
  }

  // Cloud's iconic bolted left shoulder pauldron
  if (s.isMale) {
    drawPolygon(
      ctx,
      [
        [cx + 16, y + 76],
        [cx + 38, y + 82],
        [cx + 35, y + 100],
        [cx + 15, y + 95],
      ],
      '#7b8ba3',
      ink,
      2.4,
    );
    ctx.fillStyle = '#dce8f8';
    ctx.beginPath();
    ctx.arc(cx + 28, y + 88, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Shinoaki's sketchbook tucked on her side
  if (s.hasSketchbook) {
    drawPolygon(
      ctx,
      [
        [cx - 40, y + 108],
        [cx - 20, y + 104],
        [cx - 17, y + 134],
        [cx - 37, y + 138],
      ],
      '#fff7ee',
      ink,
      2.0,
    );
    drawPolygon(
      ctx,
      [
        [cx - 36, y + 114],
        [cx - 22, y + 111],
        [cx - 21, y + 120],
        [cx - 35, y + 123],
      ],
      s.accent,
    );
  }

  // --- Neck & Refined Anime Head ---
  drawPolygon(
    ctx,
    [
      [cx - 6, y + 66],
      [cx + 6, y + 66],
      [cx + 6, y + 80],
      [cx - 6, y + 80],
    ],
    s.skinShade,
    ink,
    1.8,
  );

  // Smooth oval anime chin & face
  ctx.beginPath();
  ctx.moveTo(cx - 17, y + 48);
  ctx.quadraticCurveTo(cx - 17, y + 69, cx, y + 73);
  ctx.quadraticCurveTo(cx + 17, y + 69, cx + 17, y + 48);
  ctx.quadraticCurveTo(cx + 17, y + 32, cx, y + 32);
  ctx.quadraticCurveTo(cx - 17, y + 32, cx - 17, y + 48);
  ctx.closePath();
  ctx.fillStyle = s.skin;
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.3;
  ctx.stroke();

  // Expressive anime eyes with iris highlight
  for (const side of [-1, 1]) {
    const ex = cx + side * 7.5;
    const ey = y + 54;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(ex, ey, 4.2, 4.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = s.eye;
    ctx.beginPath();
    ctx.ellipse(ex, ey + 0.4, 2.9, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#141724';
    ctx.beginPath();
    ctx.arc(ex, ey + 0.2, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex - 1.1, ey - 1.4, 1.2, 0, Math.PI * 2);
    ctx.fill();
    // Upper eyelash arc
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(ex, ey + 0.5, 4.4, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
  }

  // Subtle blush & gentle mouth
  if (!s.isMale) {
    ctx.fillStyle = 'rgba(244, 138, 160, 0.36)';
    ctx.beginPath();
    ctx.ellipse(cx - 10, y + 61, 3.2, 1.5, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 10, y + 61, 3.2, 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#9c6c5a';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, y + 64.5, 3.0, 0.2, Math.PI - 0.2);
  ctx.stroke();

  // --- Detailed Hair Crown, Bangs & Specular Shine ---
  const crownGrad = ctx.createLinearGradient(cx, y + 18, cx, y + 66);
  crownGrad.addColorStop(0, s.hairHi);
  crownGrad.addColorStop(0.5, s.hairMid);
  crownGrad.addColorStop(1, s.hairDark);

  if (s.hairStyle === 'spiky-male') {
    // Cloud's iconic swept spiky blonde anime hair
    drawPolygon(
      ctx,
      [
        [cx - 24, y + 48],
        [cx - 32, y + 34],
        [cx - 18, y + 32],
        [cx - 20, y + 16],
        [cx - 4, y + 24],
        [cx + 8, y + 12],
        [cx + 14, y + 26],
        [cx + 32, y + 22],
        [cx + 22, y + 38],
        [cx + 28, y + 48],
        [cx + 17, y + 50],
        [cx + 12, y + 42],
        [cx + 2, y + 52],
        [cx - 6, y + 42],
        [cx - 16, y + 50],
      ],
      crownGrad as unknown as string,
      ink,
      2.5,
    );
  } else {
    // Smooth anime bangs & framing side locks
    drawPolygon(
      ctx,
      [
        [cx - 23, y + 58],
        [cx - 22, y + 34],
        [cx - 12, y + 22],
        [cx, y + 20],
        [cx + 12, y + 22],
        [cx + 22, y + 34],
        [cx + 23, y + 58],
        [cx + 17, y + 68],
        [cx + 15, y + 46],
        [cx + 8, y + 50],
        [cx + 4, y + 44],
        [cx, y + 52],
        [cx - 5, y + 44],
        [cx - 10, y + 50],
        [cx - 15, y + 46],
        [cx - 17, y + 68],
      ],
      crownGrad as unknown as string,
      ink,
      2.4,
    );
    // Soft anime hair highlight halo
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(cx, y + 42, 15, Math.PI * 1.18, Math.PI * 1.82);
    ctx.stroke();
  }

  // Aerith's signature pink hair ribbon bow
  if (s.hasRibbon) {
    drawPolygon(
      ctx,
      [
        [cx - 2, y + 24],
        [cx - 18, y + 14],
        [cx - 16, y + 29],
      ],
      '#ff6692',
      ink,
      2.0,
    );
    drawPolygon(
      ctx,
      [
        [cx + 2, y + 24],
        [cx + 18, y + 14],
        [cx + 16, y + 29],
      ],
      '#ff6692',
      ink,
      2.0,
    );
    ctx.fillStyle = '#ff98b6';
    ctx.beginPath();
    ctx.arc(cx, y + 24, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.8;
    ctx.stroke();
  }

  ctx.restore();
}

export function createAnimeNpcSheet(who: AnimeNpcId): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = true;
    paintAnimeCharacter(ctx, who, 0, 0, 0);
    paintAnimeCharacter(ctx, who, 256, 0, -2.5);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function createAnimeNpcPortrait(who: AnimeNpcId): string {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = true;
    const bgMap: Record<AnimeNpcId, [string, string]> = {
      shinoaki: ['#29446e', '#1a2845'],
      nanako: ['#6b3e2e', '#3d2118'],
      eiko: ['#3d3552', '#211c30'],
      aerith: ['#572947', '#2b1324'],
      cloud: ['#1f355c', '#101d36'],
      tifa: ['#4a2232', '#261019'],
    };
    const [topCol, botCol] = bgMap[who];
    const grad = ctx.createLinearGradient(0, 0, 0, 160);
    grad.addColorStop(0, topCol);
    grad.addColorStop(1, botCol);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 160, 160);

    // Zoom cleanly onto upper bust & face so dialogue portraits match hero portrait framing
    ctx.save();
    ctx.scale(1.18, 1.18);
    ctx.translate(-60, -8);
    paintAnimeCharacter(ctx, who, 0, 0, 0);
    ctx.restore();
  }
  return canvas.toDataURL('image/png');
}
