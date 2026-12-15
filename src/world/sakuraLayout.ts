import type { AABB, PalaceExhibit, PalaceZone, Vec2 } from './palaceLayout';
import type { RealmDefinition } from './realmTypes';

export interface SakuraDialogue {
  speaker: string;
  title: string;
  portraitId: 'shinoaki' | 'nanako' | 'eiko' | 'gate';
  lines: string[];
}

export const SAKURA_BOUNDS = {
  minX: -7.2,
  maxX: 7.2,
  minZ: -25.5,
  maxZ: 22.5,
} as const;

export const SAKURA_SPAWN: Vec2 = { x: 0, z: 19.2 };

// 樱花坂道（芸大坂）：从南端坡底 (z = 16) 缓缓抬升至北端艺术大学校门广场 (z = -16)，高度升至 +3.2
export const SAKURA_SLOPE = {
  startZ: 16.0,
  topZ: -16.0,
  maxHeight: 3.2,
} as const;

export const SAKURA_TREES: Array<{ x: number; z: number; scale: number }> = [
  { x: -8.6, z: 17.5, scale: 1.05 },
  { x: 8.6, z: 17.5, scale: 1.0 },
  { x: -8.4, z: 11.2, scale: 1.12 },
  { x: 8.4, z: 11.2, scale: 1.08 },
  { x: -8.4, z: 4.8, scale: 1.15 },
  { x: 8.4, z: 4.8, scale: 1.1 },
  { x: -8.4, z: -1.6, scale: 1.08 },
  { x: 8.4, z: -1.6, scale: 1.14 },
  { x: -8.4, z: -8.0, scale: 1.12 },
  { x: 8.4, z: -8.0, scale: 1.06 },
  { x: -8.6, z: -14.2, scale: 1.1 },
  { x: 8.6, z: -14.2, scale: 1.12 },
  { x: -10.4, z: -20.5, scale: 1.04 },
  { x: 10.4, z: -20.5, scale: 1.04 },
];

export const SAKURA_DIALOGUES: Record<string, SakuraDialogue> = {
  'remake-shinoaki': {
    speaker: 'Aki Shino (Shinoaki)',
    title: 'Oonaka Art University · Illustrator',
    portraitId: 'shinoaki',
    lines: [
      'The cherry blossoms along this hill are in full bloom today — it really feels like a brand-new start.',
      'Whenever you feel stuck on a project, just keep drawing and building. Everything you create connects forward!',
    ],
  },
  'remake-nanako': {
    speaker: 'Nanako Kogure',
    title: 'Oonaka Art University · Vocal & Film',
    portraitId: 'nanako',
    lines: [
      'Walking up this sakura slope every morning never gets old — especially when the petals catch the spring breeze!',
      'Drop your favorite Bokutachi no Remake MP3 into the BGM button above to vibe with the original track.',
    ],
  },
  'remake-eiko': {
    speaker: 'Eiko Kawasegawa',
    title: 'Platinum Generation · Director',
    portraitId: 'eiko',
    lines: [
      'Welcome to Oonaka University of Arts. Great creators aren’t born overnight — they remake their craft one build at a time.',
      'Ready to review ZJ’s portfolio again? Use the World Map to head back to the Grand Palace anytime.',
    ],
  },
  'remake-campus-gate': {
    speaker: 'Oonaka University of Arts',
    title: 'Sakura Hill Campus Gate',
    portraitId: 'gate',
    lines: [
      '“Oonaka University of Arts — Spring Entrance.” Warm sunlight glints across the modern studio windows at the crest of the hill.',
      'A gentle gust sweeps pink sakura petals down the brick walkway.',
    ],
  },
  'remake-showcase-board': {
    speaker: 'Campus Project Noticeboard',
    title: 'Creator Showcase · ZJ Builds',
    portraitId: 'gate',
    lines: [
      'Pinned beneath drifting cherry petals are ZJ’s latest creations — GenAI apps, HoloLens 2 AR, Digital Makeup CV, and Android builds.',
      'Want to browse the full showcase right from the hillside? Open the Quick Project List below!',
    ],
  },
};

export const SAKURA_ZONES: PalaceZone[] = [
  {
    id: 'sakura-plaza',
    name: 'University Gate Plaza',
    subtitle: 'Oonaka University of Arts',
    bounds: { minX: -12, maxX: 12, minZ: -26, maxZ: -14.5 },
  },
  {
    id: 'sakura-walkway',
    name: 'Cherry Blossom Slope',
    subtitle: 'Remake Our Life · Spring Walkway',
    bounds: { minX: -12, maxX: 12, minZ: -14.5, maxZ: 12.5 },
  },
  {
    id: 'sakura-foot',
    name: 'Sakura Hill Approach',
    subtitle: 'Start of the Campus Road',
    bounds: { minX: -12, maxX: 12, minZ: 12.5, maxZ: 24 },
  },
];

export const SAKURA_EXHIBITS: PalaceExhibit[] = [
  {
    id: 'remake-shinoaki',
    kind: 'npc',
    title: 'Shinoaki',
    subtitle: 'Sketching beneath the blossoms',
    zoneName: 'Cherry Blossom Slope',
    x: -3.2,
    z: 3.5,
    interactRadius: 2.6,
    teleportX: -1.2,
    teleportZ: 3.5,
    accentHex: '#ff9ec4',
    icon: 'quill',
  },
  {
    id: 'remake-nanako',
    kind: 'npc',
    title: 'Nanako',
    subtitle: 'By the sakura park bench',
    zoneName: 'Cherry Blossom Slope',
    x: 3.4,
    z: -4.2,
    interactRadius: 2.6,
    teleportX: 1.4,
    teleportZ: -4.2,
    accentHex: '#ffb36b',
    icon: 'crystal',
  },
  {
    id: 'remake-eiko',
    kind: 'npc',
    title: 'Eiko',
    subtitle: 'At the university entrance',
    zoneName: 'University Gate Plaza',
    x: -2.8,
    z: -16.8,
    interactRadius: 2.6,
    teleportX: -0.9,
    teleportZ: -16.4,
    accentHex: '#7be4ff',
    icon: 'prism',
  },
  {
    id: 'remake-campus-gate',
    kind: 'npc',
    title: 'University Gate',
    subtitle: 'Oonaka Art University',
    zoneName: 'University Gate Plaza',
    x: 0,
    z: -21.2,
    interactRadius: 3.0,
    teleportX: 0,
    teleportZ: -18.8,
    accentHex: '#ffb8d6',
    icon: 'crown',
  },
  {
    id: 'remake-showcase-board',
    kind: 'npc',
    title: 'Showcase Board',
    subtitle: 'ZJ Featured Works Bulletin',
    zoneName: 'Cherry Blossom Slope',
    x: -5.4,
    z: -10.6,
    interactRadius: 2.6,
    teleportX: -3.2,
    teleportZ: -10.6,
    accentHex: '#f5ca60',
    icon: 'grimoire',
  },
  {
    id: 'portal-to-palace',
    kind: 'about',
    title: 'Starlight Plaza',
    subtitle: 'Return to ZJ’s Portfolio',
    zoneName: 'Sakura Hill Approach',
    x: 4.0,
    z: 18.0,
    interactRadius: 2.3,
    teleportX: 2.2,
    teleportZ: 18.0,
    accentHex: '#38bdf8',
    icon: 'waystone',
  },
  {
    id: 'portal-to-church',
    kind: 'contact',
    title: 'Sector 5 Church',
    subtitle: 'Warp to Sunlit Sanctuary',
    zoneName: 'Sakura Hill Approach',
    x: -4.0,
    z: 18.0,
    interactRadius: 2.3,
    teleportX: -2.2,
    teleportZ: 18.0,
    accentHex: '#52e5a8',
    icon: 'waystone',
  },
];

export const SAKURA_COLLIDERS: AABB[] = [
  // Campus stone entrance gate pillars flanking the top of the slope
  { minX: -7.5, maxX: -4.6, minZ: -19.8, maxZ: -18.2, label: 'gate-west-pillar' },
  { minX: 4.6, maxX: 7.5, minZ: -19.8, maxZ: -18.2, label: 'gate-east-pillar' },
  // Park bench & campus noticeboard along the walkway edges
  { minX: 4.5, maxX: 6.8, minZ: -6.2, maxZ: -4.4, label: 'sakura-bench' },
  { minX: -6.8, maxX: -4.8, minZ: -11.4, maxZ: -9.8, label: 'campus-noticeboard' },
  // Character bodies
  { minX: -3.8, maxX: -2.6, minZ: 2.9, maxZ: 4.1, label: 'shinoaki' },
  { minX: 2.8, maxX: 4.0, minZ: -4.8, maxZ: -3.6, label: 'nanako' },
  { minX: -3.4, maxX: -2.2, minZ: -17.4, maxZ: -16.2, label: 'eiko' },
];

export function getSakuraFloorHeightAt(_x: number, z: number): number {
  if (z >= SAKURA_SLOPE.startZ) {
    return 0;
  }
  if (z <= SAKURA_SLOPE.topZ) {
    return SAKURA_SLOPE.maxHeight;
  }
  const t = (SAKURA_SLOPE.startZ - z) / (SAKURA_SLOPE.startZ - SAKURA_SLOPE.topZ);
  return Math.max(0, Math.min(1, t)) * SAKURA_SLOPE.maxHeight;
}

export function resolveSakuraCollision(x: number, z: number, radius: number): Vec2 {
  let rx = Math.max(SAKURA_BOUNDS.minX + radius, Math.min(SAKURA_BOUNDS.maxX - radius, x));
  let rz = Math.max(SAKURA_BOUNDS.minZ + radius, Math.min(SAKURA_BOUNDS.maxZ - radius, z));

  for (let pass = 0; pass < 2; pass++) {
    for (const box of SAKURA_COLLIDERS) {
      const closestX = Math.max(box.minX, Math.min(rx, box.maxX));
      const closestZ = Math.max(box.minZ, Math.min(rz, box.maxZ));
      const dx = rx - closestX;
      const dz = rz - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        if (distSq > 1e-8) {
          const dist = Math.sqrt(distSq);
          const overlap = radius - dist;
          rx += (dx / dist) * overlap;
          rz += (dz / dist) * overlap;
        } else {
          const penLeft = Math.abs(rx - box.minX);
          const penRight = Math.abs(box.maxX - rx);
          const penTop = Math.abs(rz - box.minZ);
          const penBottom = Math.abs(box.maxZ - rz);
          const minPen = Math.min(penLeft, penRight, penTop, penBottom);
          if (minPen === penLeft) rx = box.minX - radius;
          else if (minPen === penRight) rx = box.maxX + radius;
          else if (minPen === penTop) rz = box.minZ - radius;
          else rz = box.maxZ + radius;
        }
      }
    }
    rx = Math.max(SAKURA_BOUNDS.minX + radius, Math.min(SAKURA_BOUNDS.maxX - radius, rx));
    rz = Math.max(SAKURA_BOUNDS.minZ + radius, Math.min(SAKURA_BOUNDS.maxZ - radius, rz));
  }

  return { x: rx, z: rz };
}

export function getSakuraZoneAt(x: number, z: number): PalaceZone {
  for (const zone of SAKURA_ZONES) {
    const b = zone.bounds;
    if (x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ) {
      return zone;
    }
  }
  return (
    SAKURA_ZONES[SAKURA_ZONES.length - 1] ?? {
      id: 'sakura-walkway',
      name: 'Cherry Blossom Slope',
      subtitle: 'Remake Our Life',
      bounds: { minX: -12, maxX: 12, minZ: -26, maxZ: 24 },
    }
  );
}

export function findNearestSakuraExhibit(x: number, z: number): PalaceExhibit | null {
  let best: PalaceExhibit | null = null;
  let bestDistSq = Infinity;
  for (const exhibit of SAKURA_EXHIBITS) {
    const dx = x - exhibit.x;
    const dz = z - exhibit.z;
    const distSq = dx * dx + dz * dz;
    const maxSq = exhibit.interactRadius * exhibit.interactRadius;
    if (distSq <= maxSq && distSq < bestDistSq) {
      bestDistSq = distSq;
      best = exhibit;
    }
  }
  return best;
}

export const SAKURA_REALM: RealmDefinition = {
  id: 'sakura',
  name: 'Sakura Campus',
  mapTitle: 'OONAKA ART UNIV.',
  spawn: SAKURA_SPAWN,
  bounds: SAKURA_BOUNDS,
  colliders: SAKURA_COLLIDERS,
  exhibits: SAKURA_EXHIBITS,
  getFloorHeightAt: getSakuraFloorHeightAt,
  getZoneAt: getSakuraZoneAt,
  resolveCollision: resolveSakuraCollision,
  findNearestExhibit: findNearestSakuraExhibit,
  minimapFeature: {
    x: 0,
    z: -21.2,
    color: '#ffb8d6',
    halfSize: 7,
  },
};
