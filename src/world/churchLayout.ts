import type { AABB, PalaceExhibit, PalaceZone, Vec2 } from './palaceLayout';
import type { RealmDefinition } from './realmTypes';

export interface ChurchDialogue {
  speaker: string;
  title: string;
  portraitId: 'aerith' | 'cloud' | 'tifa' | 'zack' | 'flowers';
  lines: string[];
}

export const CHURCH_BOUNDS = {
  minX: -14.2,
  maxX: 14.2,
  minZ: -20.8,
  maxZ: 18.8,
} as const;

export const CHURCH_SPAWN: Vec2 = { x: 0, z: 16.0 };

export const CHANCEL_SPEC = {
  startZ: -11.6,
  topZ: -13.8,
  height: 0.65,
  stairHalfWidth: 3.4,
} as const;

export const FLOWERBED_SPEC = {
  x: 0,
  z: -1.8,
  halfX: 3.6,
  halfZ: 3.0,
} as const;

export const CHURCH_PILLARS: Array<{ x: number; z: number; radius: number }> = [
  { x: -8.2, z: 12.0, radius: 0.62 },
  { x: 8.2, z: 12.0, radius: 0.62 },
  { x: -8.2, z: 4.5, radius: 0.62 },
  { x: 8.2, z: 4.5, radius: 0.62 },
  { x: -8.2, z: -3.0, radius: 0.62 },
  { x: 8.2, z: -3.0, radius: 0.62 },
  { x: -8.2, z: -10.5, radius: 0.62 },
  { x: 8.2, z: -10.5, radius: 0.62 },
];

export const CHURCH_PEWS: Array<{ x: number; z: number; rotY: number }> = [
  // Sparse weathered pews pushed back near the perimeter & rear aisles (just like FF7 Remake!)
  { x: -10.8, z: 10.5, rotY: 0.08 },
  { x: -10.8, z: 6.5, rotY: -0.06 },
  { x: -10.8, z: 2.0, rotY: 0.14 },
  { x: 10.8, z: 10.5, rotY: -0.07 },
  { x: 10.8, z: 6.5, rotY: 0.12 },
  { x: 10.8, z: 2.0, rotY: -0.18 },
];

export const CHURCH_DIALOGUES: Record<string, ChurchDialogue> = {
  'ff7-aerith': {
    speaker: 'Aerith',
    title: 'Flower Girl of Sector 5',
    portraitId: 'aerith',
    lines: [
      'Careful not to step on the flowers — they’re the only ones that bloom here in Midgar.',
      'Stay as long as you like. The morning light through the roof always makes everything feel peaceful.',
    ],
  },
  'ff7-cloud': {
    speaker: 'Cloud',
    title: 'Ex-SOLDIER · Mercenary',
    portraitId: 'cloud',
    lines: [
      'Quiet up here. Even a mercenary needs a place away from the noise.',
      'Rest by the front pew if you want to take in the sunlight.',
    ],
  },
  'ff7-tifa': {
    speaker: 'Tifa',
    title: 'Seventh Heaven',
    portraitId: 'tifa',
    lines: [
      'It feels sacred in here, doesn’t it? Like time slows down beneath the sunbeams.',
      'Press [R] or walk to the entrance rune whenever you want to head back to ZJ’s Palace.',
    ],
  },
  'ff7-zack': {
    speaker: 'Zack',
    title: 'SOLDIER 1st Class',
    portraitId: 'zack',
    lines: [
      'Yo! Fell right through that roof once — softest flowerbed landing in all of Midgar!',
      'Embrace your dreams, chill out, and hit [C] anytime to swap to the Buster Sword.',
    ],
  },
  'ff7-flowers': {
    speaker: 'Sector 5 Flowerbed',
    title: 'Yellow Lilies in the Sunbeam',
    portraitId: 'flowers',
    lines: [
      'Heavenly golden sunlight pours through the broken roof onto hundreds of blooming yellow lilies.',
      'In the language of flowers, these petals mean reunion.',
    ],
  },
};

export const CHURCH_ZONES: PalaceZone[] = [
  {
    id: 'church-sanctuary',
    name: 'Sacred Chancel',
    subtitle: 'Altar of the Sector 5 Church',
    bounds: { minX: -15, maxX: 15, minZ: -22, maxZ: -11.5 },
  },
  {
    id: 'church-flowerbed',
    name: 'Sunlit Flowerbed',
    subtitle: 'Aerith’s Sanctuary',
    bounds: { minX: -8, maxX: 8, minZ: -11.5, maxZ: 2.0 },
  },
  {
    id: 'church-nave',
    name: 'Sector 5 Church',
    subtitle: 'Slums Sanctuary Nave',
    bounds: { minX: -15, maxX: 15, minZ: 2.0, maxZ: 20 },
  },
];

export const CHURCH_EXHIBITS: PalaceExhibit[] = [
  {
    id: 'ff7-aerith',
    kind: 'npc',
    title: 'Aerith',
    subtitle: 'Tending the yellow lilies',
    zoneName: 'Sunlit Flowerbed',
    x: 2.8,
    z: -5.8,
    interactRadius: 2.6,
    teleportX: 0.8,
    teleportZ: -6.2,
    accentHex: '#ff99cc',
    icon: 'quill',
  },
  {
    id: 'ff7-cloud',
    kind: 'npc',
    title: 'Cloud',
    subtitle: 'Standing by the sunlit column',
    zoneName: 'Sunlit Flowerbed',
    x: -6.2,
    z: -3.2,
    interactRadius: 2.6,
    teleportX: -4.4,
    teleportZ: -3.2,
    accentHex: '#6ce2ff',
    icon: 'crystal',
  },
  {
    id: 'ff7-tifa',
    kind: 'npc',
    title: 'Tifa',
    subtitle: 'Resting beside the sunlit aisle',
    zoneName: 'Sunlit Flowerbed',
    x: 6.2,
    z: -1.4,
    interactRadius: 2.6,
    teleportX: 4.5,
    teleportZ: -1.4,
    accentHex: '#ff8a80',
    icon: 'shield',
  },
  {
    id: 'ff7-zack',
    kind: 'npc',
    title: 'Zack',
    subtitle: 'SOLDIER 1st Class',
    zoneName: 'Sacred Chancel',
    x: -4.8,
    z: -15.4,
    interactRadius: 2.6,
    teleportX: -2.8,
    teleportZ: -15.2,
    accentHex: '#52e5a8',
    icon: 'prism',
  },
  {
    id: 'ff7-flowers',
    kind: 'npc',
    title: 'Yellow Lilies',
    subtitle: 'Sunlit flower sanctuary',
    zoneName: 'Sunlit Flowerbed',
    x: 0,
    z: -1.8,
    interactRadius: 4.8,
    teleportX: 0,
    teleportZ: 2.1,
    accentHex: '#ffe366',
    icon: 'crown',
  },
  {
    id: 'portal-to-palace',
    kind: 'about',
    title: 'Starlight Plaza',
    subtitle: 'Return to ZJ’s Portfolio',
    zoneName: 'Sector 5 Church',
    x: 3.4,
    z: 14.8,
    interactRadius: 2.3,
    teleportX: 1.8,
    teleportZ: 14.8,
    accentHex: '#38bdf8',
    icon: 'waystone',
  },
  {
    id: 'portal-to-sakura',
    kind: 'contact',
    title: 'Sakura Campus Hill',
    subtitle: 'Warp to Spring Blossom Slope',
    zoneName: 'Sector 5 Church',
    x: -3.4,
    z: 14.8,
    interactRadius: 2.3,
    teleportX: -1.8,
    teleportZ: 14.8,
    accentHex: '#ff8ec2',
    icon: 'waystone',
  },
];

export const CHURCH_COLLIDERS: AABB[] = [
  // Expansive sunlit yellow lily sanctuary
  {
    minX: FLOWERBED_SPEC.x - FLOWERBED_SPEC.halfX,
    maxX: FLOWERBED_SPEC.x + FLOWERBED_SPEC.halfX,
    minZ: FLOWERBED_SPEC.z - FLOWERBED_SPEC.halfZ,
    maxZ: FLOWERBED_SPEC.z + FLOWERBED_SPEC.halfZ,
    label: 'flowerbed',
  },
  // Elevated Northern Chancel altar table
  {
    minX: -2.8,
    maxX: 2.8,
    minZ: -19.2,
    maxZ: -16.8,
    label: 'altar',
  },
  // Chancel side ledges so players climb the central sanctuary steps
  {
    minX: -14.5,
    maxX: -CHANCEL_SPEC.stairHalfWidth,
    minZ: CHANCEL_SPEC.topZ - 0.35,
    maxZ: CHANCEL_SPEC.startZ + 0.3,
    label: 'chancel-west-edge',
  },
  {
    minX: CHANCEL_SPEC.stairHalfWidth,
    maxX: 14.5,
    minZ: CHANCEL_SPEC.topZ - 0.35,
    maxZ: CHANCEL_SPEC.startZ + 0.3,
    label: 'chancel-east-edge',
  },
  // Nave columns
  ...CHURCH_PILLARS.map((p, i) => ({
    minX: p.x - p.radius,
    maxX: p.x + p.radius,
    minZ: p.z - p.radius,
    maxZ: p.z + p.radius,
    label: `church-pillar-${i}`,
  })),
  // 8 long weathered pews
  ...CHURCH_PEWS.map((p, i) => ({
    minX: p.x - 2.35,
    maxX: p.x + 2.35,
    minZ: p.z - 0.62,
    maxZ: p.z + 0.62,
    label: `pew-${i}`,
  })),
  // FF7 cast bodies
  { minX: 2.2, maxX: 3.4, minZ: -6.4, maxZ: -5.2, label: 'aerith' },
  { minX: -6.8, maxX: -5.6, minZ: -3.8, maxZ: -2.6, label: 'cloud' },
  { minX: 5.6, maxX: 6.8, minZ: -2.0, maxZ: -0.8, label: 'tifa' },
  { minX: -5.4, maxX: -4.2, minZ: -16.0, maxZ: -14.8, label: 'zack' },
];

export function getChurchFloorHeightAt(x: number, z: number): number {
  if (z <= CHANCEL_SPEC.topZ) {
    return CHANCEL_SPEC.height;
  }
  if (z < CHANCEL_SPEC.startZ && Math.abs(x) <= CHANCEL_SPEC.stairHalfWidth + 0.25) {
    const t = (CHANCEL_SPEC.startZ - z) / (CHANCEL_SPEC.startZ - CHANCEL_SPEC.topZ);
    return Math.max(0, Math.min(1, t)) * CHANCEL_SPEC.height;
  }
  return 0;
}

export function resolveChurchCollision(x: number, z: number, radius: number): Vec2 {
  let rx = Math.max(CHURCH_BOUNDS.minX + radius, Math.min(CHURCH_BOUNDS.maxX - radius, x));
  let rz = Math.max(CHURCH_BOUNDS.minZ + radius, Math.min(CHURCH_BOUNDS.maxZ - radius, z));

  for (let pass = 0; pass < 2; pass++) {
    for (const box of CHURCH_COLLIDERS) {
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
    rx = Math.max(CHURCH_BOUNDS.minX + radius, Math.min(CHURCH_BOUNDS.maxX - radius, rx));
    rz = Math.max(CHURCH_BOUNDS.minZ + radius, Math.min(CHURCH_BOUNDS.maxZ - radius, rz));
  }

  return { x: rx, z: rz };
}

export function getChurchZoneAt(x: number, z: number): PalaceZone {
  for (const zone of CHURCH_ZONES) {
    const b = zone.bounds;
    if (x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ) {
      return zone;
    }
  }
  return (
    CHURCH_ZONES[CHURCH_ZONES.length - 1] ?? {
      id: 'church-nave',
      name: 'Sector 5 Church',
      subtitle: 'Slums Sanctuary Nave',
      bounds: { minX: -15, maxX: 15, minZ: -22, maxZ: 20 },
    }
  );
}

export function findNearestChurchExhibit(x: number, z: number): PalaceExhibit | null {
  let best: PalaceExhibit | null = null;
  let bestDistSq = Infinity;
  for (const exhibit of CHURCH_EXHIBITS) {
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

export const CHURCH_REALM: RealmDefinition = {
  id: 'church',
  name: 'Sector 5 Church',
  mapTitle: 'SECTOR 5 CHURCH',
  spawn: CHURCH_SPAWN,
  bounds: CHURCH_BOUNDS,
  colliders: CHURCH_COLLIDERS,
  exhibits: CHURCH_EXHIBITS,
  getFloorHeightAt: getChurchFloorHeightAt,
  getZoneAt: getChurchZoneAt,
  resolveCollision: resolveChurchCollision,
  findNearestExhibit: findNearestChurchExhibit,
  minimapFeature: {
    x: FLOWERBED_SPEC.x,
    z: FLOWERBED_SPEC.z,
    color: '#ffe366',
    halfSize: 10,
  },
};
