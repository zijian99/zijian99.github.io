import type { AABB, PalaceExhibit, PalaceZone, Vec2 } from './palaceLayout';
import type { RealmDefinition } from './realmTypes';

export interface MeadowDialogue {
  speaker: string;
  title: string;
  portraitId: 'hinata' | 'swing' | 'flowers';
  lines: string[];
}

export const MEADOW_BOUNDS = {
  minX: -12.5,
  maxX: 12.5,
  minZ: -17.5,
  maxZ: 17.5,
} as const;

export const MEADOW_SPAWN: Vec2 = { x: 0, z: 14.5 };

// 山丘中央参天老树与木秋千坐标
export const MEADOW_TREE_SPEC = {
  x: -1.8,
  z: -7.8,
  trunkRadius: 1.05,
} as const;

export const MEADOW_SWING_SPEC = {
  x: 1.55,
  z: -7.4,
} as const;

/**
 * 温柔起伏的乡间花海小山丘高度场：南侧小径平缓，向北缓缓隆起成阳光山丘（最高点约 +1.55）。
 */
export function getMeadowFloorHeightAt(x: number, z: number): number {
  const dx = (x - 0) / 14.5;
  const dz = (z - -7.2) / 16.5;
  const hill = Math.exp(-(dx * dx + dz * dz)) * 1.48;
  const gentleRoll = Math.sin(x * 0.14) * Math.cos(z * 0.12) * 0.12;
  return Math.max(0, hill + gentleRoll);
}

export const MEADOW_COLLIDERS: readonly AABB[] = [
  // 参天大树树干碰撞
  {
    minX: MEADOW_TREE_SPEC.x - MEADOW_TREE_SPEC.trunkRadius,
    maxX: MEADOW_TREE_SPEC.x + MEADOW_TREE_SPEC.trunkRadius,
    minZ: MEADOW_TREE_SPEC.z - MEADOW_TREE_SPEC.trunkRadius,
    maxZ: MEADOW_TREE_SPEC.z + MEADOW_TREE_SPEC.trunkRadius,
  },
  // 树下野餐篮与秋千支撑点微小安全区
  {
    minX: -0.95,
    maxX: 0.05,
    minZ: -8.9,
    maxZ: -8.0,
  },
];

export const MEADOW_DIALOGUES: Record<string, MeadowDialogue> = {
  'meadow-friend': {
    speaker: 'Hinata',
    title: 'Childhood Friend · Secret Meadow',
    portraitId: 'hinata',
    lines: [
      '你终于来啦～我刚把野餐毯铺好，风吹过来还有淡淡的花香呢。',
      '累了就别想工作和代码啦，坐在这棵大树下听听风、晃晃秋千，我一直都在这儿陪你。',
    ],
  },
  'meadow-swing': {
    speaker: 'Old Tree Swing',
    title: 'Under the Whispering Oak',
    portraitId: 'swing',
    lines: [
      '粗糙却温润的麻绳挂在老树粗壮的枝干上，木板被午后阳光晒得暖洋洋的。',
      '轻轻推了一下秋千，微风卷着几片蒲公英绒毛从眼前慢慢飘过，心里一下子就静了下来。',
    ],
  },
  'meadow-flowers': {
    speaker: 'Sunlit Flower Sea',
    title: 'Countryside Forest Clearing',
    portraitId: 'flowers',
    lines: [
      '漫山遍野的小雏菊、矢车菊、波斯菊和黄白百合在风里此起彼伏地摇曳着。',
      '远处的森林安安静静地把这片山坡护在怀里，好像时间在这里特意放慢了脚步。',
    ],
  },
};

export const MEADOW_ZONES: PalaceZone[] = [
  {
    id: 'meadow-tree',
    name: 'Whispering Oak & Swing',
    subtitle: 'Quiet Hilltop · Under the Shade',
    bounds: { minX: -14, maxX: 14, minZ: -18, maxZ: -1.5 },
  },
  {
    id: 'meadow-flowers',
    name: 'Sunlit Flower Meadow',
    subtitle: 'Countryside Forest Clearing',
    bounds: { minX: -14, maxX: 14, minZ: -1.5, maxZ: 9.5 },
  },
  {
    id: 'meadow-gate',
    name: 'Woodland Fence Path',
    subtitle: 'Entrance to the Secret Meadow',
    bounds: { minX: -14, maxX: 14, minZ: 9.5, maxZ: 19 },
  },
];

export const MEADOW_EXHIBITS: PalaceExhibit[] = [
  {
    id: 'meadow-friend',
    kind: 'npc',
    title: 'Hinata',
    subtitle: 'Waiting under the oak tree',
    zoneName: 'Whispering Oak & Swing',
    x: 0.15,
    z: -5.8,
    teleportX: 0.15,
    teleportZ: -3.5,
    interactRadius: 3.6,
    accentHex: '#ffb570',
    icon: 'crown',
  },
  {
    id: 'meadow-swing',
    kind: 'npc',
    title: 'Tree Swing',
    subtitle: 'Swaying gently in the breeze',
    zoneName: 'Whispering Oak & Swing',
    x: MEADOW_SWING_SPEC.x,
    z: MEADOW_SWING_SPEC.z,
    teleportX: 2.0,
    teleportZ: -4.8,
    interactRadius: 3.2,
    accentHex: '#9ae67e',
    icon: 'crown',
  },
  {
    id: 'meadow-flowers',
    kind: 'npc',
    title: 'Flower Sea',
    subtitle: 'Wildflowers swaying in sunlight',
    zoneName: 'Sunlit Flower Meadow',
    x: -5.6,
    z: 2.2,
    teleportX: -3.4,
    teleportZ: 2.6,
    interactRadius: 3.4,
    accentHex: '#ffe07d',
    icon: 'crown',
  },
  {
    id: 'portal-to-palace',
    kind: 'npc',
    title: 'Starlight Plaza',
    subtitle: 'Return to Starlight Plaza',
    zoneName: 'Woodland Fence Path',
    x: 8.8,
    z: 14.5,
    teleportX: 7.2,
    teleportZ: 14.2,
    interactRadius: 2.8,
    accentHex: '#ffdca2',
    icon: 'crown',
  },
  {
    id: 'portal-to-sakura',
    kind: 'npc',
    title: 'Sakura Campus Hill',
    subtitle: 'Travel to Sakura Campus Hill',
    zoneName: 'Woodland Fence Path',
    x: -8.8,
    z: 14.5,
    teleportX: -7.2,
    teleportZ: 14.2,
    interactRadius: 2.8,
    accentHex: '#ffc4d6',
    icon: 'crown',
  },
];

export function resolveMeadowCollision(x: number, z: number, radius: number): Vec2 {
  let rx = Math.max(MEADOW_BOUNDS.minX + radius, Math.min(MEADOW_BOUNDS.maxX - radius, x));
  let rz = Math.max(MEADOW_BOUNDS.minZ + radius, Math.min(MEADOW_BOUNDS.maxZ - radius, z));

  for (let pass = 0; pass < 2; pass++) {
    for (const box of MEADOW_COLLIDERS) {
      const nearestX = Math.max(box.minX, Math.min(rx, box.maxX));
      const nearestZ = Math.max(box.minZ, Math.min(rz, box.maxZ));
      const dx = rx - nearestX;
      const dz = rz - nearestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        if (distSq > 1e-6) {
          const dist = Math.sqrt(distSq);
          const push = radius - dist;
          rx += (dx / dist) * push;
          rz += (dz / dist) * push;
        } else {
          const toLeft = Math.abs(rx - box.minX);
          const toRight = Math.abs(box.maxX - rx);
          const toTop = Math.abs(rz - box.minZ);
          const toBottom = Math.abs(box.maxZ - rz);
          const minPen = Math.min(toLeft, toRight, toTop, toBottom);
          if (minPen === toLeft) rx = box.minX - radius;
          else if (minPen === toRight) rx = box.maxX + radius;
          else if (minPen === toTop) rz = box.minZ - radius;
          else rz = box.maxZ + radius;
        }
      }
    }
  }

  return { x: rx, z: rz };
}

export function getMeadowZoneAt(x: number, z: number): PalaceZone {
  for (const zone of MEADOW_ZONES) {
    const b = zone.bounds;
    if (x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ) {
      return zone;
    }
  }
  return MEADOW_ZONES[1]!;
}

export function findNearestMeadowExhibit(x: number, z: number): PalaceExhibit | null {
  let best: PalaceExhibit | null = null;
  let bestDist = Number.POSITIVE_INFINITY;
  for (const exhibit of MEADOW_EXHIBITS) {
    const d = Math.hypot(x - exhibit.x, z - exhibit.z);
    if (d <= exhibit.interactRadius && d < bestDist) {
      bestDist = d;
      best = exhibit;
    }
  }
  return best;
}

export const MEADOW_REALM: RealmDefinition = {
  id: 'meadow',
  name: 'Whispering Meadow',
  mapTitle: 'WHISPERING MEADOW',
  spawn: MEADOW_SPAWN,
  bounds: MEADOW_BOUNDS,
  colliders: MEADOW_COLLIDERS,
  exhibits: MEADOW_EXHIBITS,
  getFloorHeightAt: getMeadowFloorHeightAt,
  getZoneAt: getMeadowZoneAt,
  resolveCollision: resolveMeadowCollision,
  findNearestExhibit: findNearestMeadowExhibit,
  minimapFeature: {
    x: MEADOW_TREE_SPEC.x,
    z: MEADOW_TREE_SPEC.z,
    color: '#6ad97b',
    halfSize: 7,
  },
};
