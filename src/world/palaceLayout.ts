import { PORTFOLIO_DATA, type RelicIconKind } from '../data/portfolio';
import type { RealmDefinition } from './realmTypes';

export interface Vec2 {
  x: number;
  z: number;
}

export interface AABB {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  label?: string;
}

export interface PalaceZone {
  id: string;
  name: string;
  subtitle: string;
  bounds: AABB;
}

export type ExhibitKind = 'project' | 'npc' | 'skills' | 'about' | 'contact';

export interface PalaceExhibit {
  id: string;
  kind: ExhibitKind;
  title: string;
  subtitle: string;
  zoneName: string;
  x: number;
  z: number;
  interactRadius: number;
  teleportX: number;
  teleportZ: number;
  accentHex: string;
  icon: RelicIconKind;
  projectId?: string;
  tapestryWall?: 'west' | 'east';
}

export interface TorchSpec {
  x: number;
  y: number;
  z: number;
  wall: 'west' | 'east' | 'north' | 'south' | 'pillar';
}

export interface PillarSpec {
  x: number;
  z: number;
  radius: number;
}

export const PALACE_BOUNDS = {
  minX: -15.2,
  maxX: 15.2,
  minZ: -22.6,
  maxZ: 17.2,
} as const;

export const PLAYER_SPAWN: Vec2 = { x: 0, z: 14.2 };

export const DAIS_SPEC = {
  startZ: -12.4,
  topZ: -14.8,
  height: 0.72,
  stairHalfWidth: 3.3,
} as const;

export const FOUNTAIN_SPEC = {
  x: 0,
  z: 3.0,
  halfSize: 2.35,
} as const;

export const PILLARS: PillarSpec[] = [
  { x: -6.4, z: 10.0, radius: 0.68 },
  { x: 6.4, z: 10.0, radius: 0.68 },
  { x: -6.4, z: 3.0, radius: 0.68 },
  { x: 6.4, z: 3.0, radius: 0.68 },
  { x: -6.4, z: -4.0, radius: 0.68 },
  { x: 6.4, z: -4.0, radius: 0.68 },
  { x: -6.4, z: -11.0, radius: 0.68 },
  { x: 6.4, z: -11.0, radius: 0.68 },
];

export const TORCHES: TorchSpec[] = [
  // Entrance flanking braziers
  { x: -4.2, y: 2.5, z: 17.3, wall: 'south' },
  { x: 4.2, y: 2.5, z: 17.3, wall: 'south' },
  // West gallery wall torches
  { x: -15.4, y: 3.1, z: 9.5, wall: 'west' },
  { x: -15.4, y: 3.1, z: 3.5, wall: 'west' },
  { x: -15.4, y: 3.1, z: -2.5, wall: 'west' },
  { x: -15.4, y: 3.1, z: -8.5, wall: 'west' },
  // East gallery wall torches
  { x: 15.4, y: 3.1, z: 9.5, wall: 'east' },
  { x: 15.4, y: 3.1, z: 3.5, wall: 'east' },
  { x: 15.4, y: 3.1, z: -2.5, wall: 'east' },
  { x: 15.4, y: 3.1, z: -8.5, wall: 'east' },
  // North throne sanctuary torches
  { x: -5.4, y: 3.5, z: -22.9, wall: 'north' },
  { x: 5.4, y: 3.5, z: -22.9, wall: 'north' },
];

export const PALACE_ZONES: PalaceZone[] = [
  {
    id: 'royal-dais',
    name: 'Royal Dais',
    subtitle: "Creator's Sanctuary",
    bounds: { minX: -7.5, maxX: 7.5, minZ: -23.5, maxZ: -12.6 },
  },
  {
    id: 'arcane-library',
    name: 'Arcane Library',
    subtitle: 'Skills & Tech Mastery',
    bounds: { minX: -16.0, maxX: -7.5, minZ: -20.0, maxZ: -9.5 },
  },
  {
    id: 'crystal-waystone',
    name: 'Crystal Waystone',
    subtitle: 'Contact & Portal',
    bounds: { minX: 7.5, maxX: 16.0, minZ: -20.0, maxZ: -9.5 },
  },
  {
    id: 'west-gallery',
    name: 'West Gallery',
    subtitle: 'Hall of Creations',
    bounds: { minX: -16.0, maxX: -6.8, minZ: -9.5, maxZ: 10.5 },
  },
  {
    id: 'east-hall',
    name: 'East Hall',
    subtitle: 'Wing of Engineering',
    bounds: { minX: 6.8, maxX: 16.0, minZ: -9.5, maxZ: 10.5 },
  },
  {
    id: 'crystal-atrium',
    name: 'Crystal Atrium',
    subtitle: 'Heart of the Palace',
    bounds: { minX: -6.8, maxX: 6.8, minZ: -12.6, maxZ: 10.5 },
  },
  {
    id: 'entrance-vestibule',
    name: 'Entrance Vestibule',
    subtitle: 'Grand Threshold',
    bounds: { minX: -16.0, maxX: 16.0, minZ: 10.5, maxZ: 18.5 },
  },
];

function buildExhibits(): PalaceExhibit[] {
  const projectSlots: Array<{
    x: number;
    z: number;
    teleportX: number;
    teleportZ: number;
    zoneName: string;
    tapestryWall: 'west' | 'east';
  }> = [
    { x: -11.8, z: 6.4, teleportX: -9.3, teleportZ: 6.4, zoneName: 'West Gallery', tapestryWall: 'west' },
    { x: -11.8, z: 0.4, teleportX: -9.3, teleportZ: 0.4, zoneName: 'West Gallery', tapestryWall: 'west' },
    { x: -11.8, z: -5.6, teleportX: -9.3, teleportZ: -5.6, zoneName: 'West Gallery', tapestryWall: 'west' },
    { x: 11.8, z: 6.4, teleportX: 9.3, teleportZ: 6.4, zoneName: 'East Hall', tapestryWall: 'east' },
    { x: 11.8, z: 0.4, teleportX: 9.3, teleportZ: 0.4, zoneName: 'East Hall', tapestryWall: 'east' },
    { x: 11.8, z: -5.6, teleportX: 9.3, teleportZ: -5.6, zoneName: 'East Hall', tapestryWall: 'east' },
  ];

  const exhibits: PalaceExhibit[] = [
    {
      id: 'archivist-npc',
      kind: 'npc',
      title: PORTFOLIO_DATA.archivistDialogue.speaker,
      subtitle: PORTFOLIO_DATA.archivistDialogue.title,
      zoneName: 'Entrance Vestibule',
      x: -3.2,
      z: 12.2,
      interactRadius: 2.6,
      teleportX: -1.2,
      teleportZ: 13.0,
      accentHex: '#ffd86b',
      icon: 'quill',
    },
    {
      id: 'portal-to-church',
      kind: 'contact',
      title: 'Sector 5 Church',
      subtitle: 'FF7 Chill Sanctuary Portal',
      zoneName: 'Entrance Vestibule',
      x: 3.4,
      z: 12.2,
      interactRadius: 2.6,
      teleportX: 1.4,
      teleportZ: 13.0,
      accentHex: '#52e5a8',
      icon: 'waystone',
    },
  ];

  PORTFOLIO_DATA.projects.forEach((project, idx) => {
    const slot = projectSlots[idx];
    if (!slot) {
      return;
    }
    exhibits.push({
      id: project.id,
      kind: 'project',
      title: project.title,
      subtitle: project.tagline,
      zoneName: slot.zoneName,
      x: slot.x,
      z: slot.z,
      interactRadius: 2.75,
      teleportX: slot.teleportX,
      teleportZ: slot.teleportZ,
      accentHex: project.accentHex,
      icon: project.icon,
      projectId: project.id,
      tapestryWall: slot.tapestryWall,
    });
  });

  exhibits.push(
    {
      id: 'arcane-library-skills',
      kind: 'skills',
      title: 'Arcane Grimoire',
      subtitle: 'Skills, Jobs & Tech Mastery',
      zoneName: 'Arcane Library',
      x: -11.8,
      z: -13.6,
      interactRadius: 2.8,
      teleportX: -11.8,
      teleportZ: -11.1,
      accentHex: '#c07bff',
      icon: 'grimoire',
    },
    {
      id: 'crystal-waystone-contact',
      kind: 'contact',
      title: 'Crystal Waystone',
      subtitle: 'Contact, Links & Summon',
      zoneName: 'Crystal Waystone',
      x: 11.8,
      z: -13.6,
      interactRadius: 2.8,
      teleportX: 11.8,
      teleportZ: -11.1,
      accentHex: '#48c6ff',
      icon: 'waystone',
    },
    {
      id: 'royal-throne-about',
      kind: 'about',
      title: 'Creator Chronicle',
      subtitle: `About ${PORTFOLIO_DATA.owner.name}`,
      zoneName: 'Royal Dais',
      x: 0,
      z: -19.2,
      interactRadius: 3.1,
      teleportX: 0,
      teleportZ: -16.4,
      accentHex: '#f5b942',
      icon: 'crown',
    },
  );

  return exhibits;
}

export const PALACE_EXHIBITS: PalaceExhibit[] = buildExhibits();

function buildColliders(): AABB[] {
  const colliders: AABB[] = [
    // Central fountain basin
    {
      minX: FOUNTAIN_SPEC.x - FOUNTAIN_SPEC.halfSize,
      maxX: FOUNTAIN_SPEC.x + FOUNTAIN_SPEC.halfSize,
      minZ: FOUNTAIN_SPEC.z - FOUNTAIN_SPEC.halfSize,
      maxZ: FOUNTAIN_SPEC.z + FOUNTAIN_SPEC.halfSize,
      label: 'fountain',
    },
    // Dais side balustrades so players ascend via the central staircase
    {
      minX: -7.6,
      maxX: -DAIS_SPEC.stairHalfWidth,
      minZ: DAIS_SPEC.topZ - 0.5,
      maxZ: DAIS_SPEC.startZ + 0.35,
      label: 'dais-west-balustrade',
    },
    {
      minX: DAIS_SPEC.stairHalfWidth,
      maxX: 7.6,
      minZ: DAIS_SPEC.topZ - 0.5,
      maxZ: DAIS_SPEC.startZ + 0.35,
      label: 'dais-east-balustrade',
    },
    // Separation walls between dais and side alcoves
    {
      minX: -7.75,
      maxX: -7.15,
      minZ: -23.2,
      maxZ: -14.2,
      label: 'dais-west-wall',
    },
    {
      minX: 7.15,
      maxX: 7.75,
      minZ: -23.2,
      maxZ: -14.2,
      label: 'dais-east-wall',
    },
    // Alcove back bookshelves / monuments
    {
      minX: -15.8,
      maxX: -7.8,
      minZ: -23.2,
      maxZ: -17.6,
      label: 'nw-bookshelf-wall',
    },
    {
      minX: 7.8,
      maxX: 15.8,
      minZ: -23.2,
      maxZ: -17.6,
      label: 'ne-alcove-wall',
    },
  ];

  // Pillars
  for (const pillar of PILLARS) {
    colliders.push({
      minX: pillar.x - pillar.radius,
      maxX: pillar.x + pillar.radius,
      minZ: pillar.z - pillar.radius,
      maxZ: pillar.z + pillar.radius,
      label: 'pillar',
    });
  }

  // Exhibit pedestals & NPC body
  for (const exhibit of PALACE_EXHIBITS) {
    const half = exhibit.kind === 'npc' ? 0.55 : exhibit.kind === 'about' ? 1.35 : 0.92;
    colliders.push({
      minX: exhibit.x - half,
      maxX: exhibit.x + half,
      minZ: exhibit.z - half,
      maxZ: exhibit.z + half,
      label: exhibit.id,
    });
  }

  return colliders;
}

export const PALACE_COLLIDERS: AABB[] = buildColliders();

export function getFloorHeightAt(x: number, z: number): number {
  if (Math.abs(x) <= 7.4) {
    if (z <= DAIS_SPEC.topZ) {
      return DAIS_SPEC.height;
    }
    if (z < DAIS_SPEC.startZ && Math.abs(x) <= DAIS_SPEC.stairHalfWidth + 0.25) {
      const t = (DAIS_SPEC.startZ - z) / (DAIS_SPEC.startZ - DAIS_SPEC.topZ);
      return Math.max(0, Math.min(1, t)) * DAIS_SPEC.height;
    }
  }
  return 0;
}

export function getZoneAt(x: number, z: number): PalaceZone {
  for (const zone of PALACE_ZONES) {
    const b = zone.bounds;
    if (x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ) {
      return zone;
    }
  }
  return PALACE_ZONES[PALACE_ZONES.length - 1] ?? {
    id: 'palace',
    name: 'Grand Palace',
    subtitle: 'Palace of Resonance',
    bounds: { minX: -20, maxX: 20, minZ: -25, maxZ: 20 },
  };
}

export function resolveCircleAABBs(
  x: number,
  z: number,
  radius: number,
  colliders: readonly AABB[] = PALACE_COLLIDERS,
): Vec2 {
  let rx = Math.max(PALACE_BOUNDS.minX + radius, Math.min(PALACE_BOUNDS.maxX - radius, x));
  let rz = Math.max(PALACE_BOUNDS.minZ + radius, Math.min(PALACE_BOUNDS.maxZ - radius, z));

  // 两轮迭代确保角落双碰撞盒不会抖动或穿透
  for (let pass = 0; pass < 2; pass++) {
    for (const box of colliders) {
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
          // 圆心落入盒子内部时，沿最短穿透轴推出
          const penLeft = Math.abs(rx - box.minX);
          const penRight = Math.abs(box.maxX - rx);
          const penTop = Math.abs(rz - box.minZ);
          const penBottom = Math.abs(box.maxZ - rz);
          const minPen = Math.min(penLeft, penRight, penTop, penBottom);
          if (minPen === penLeft) {
            rx = box.minX - radius;
          } else if (minPen === penRight) {
            rx = box.maxX + radius;
          } else if (minPen === penTop) {
            rz = box.minZ - radius;
          } else {
            rz = box.maxZ + radius;
          }
        }
      }
    }

    rx = Math.max(PALACE_BOUNDS.minX + radius, Math.min(PALACE_BOUNDS.maxX - radius, rx));
    rz = Math.max(PALACE_BOUNDS.minZ + radius, Math.min(PALACE_BOUNDS.maxZ - radius, rz));
  }

  return { x: rx, z: rz };
}

export function findNearestExhibit(
  x: number,
  z: number,
  exhibits: readonly PalaceExhibit[] = PALACE_EXHIBITS,
): PalaceExhibit | null {
  let best: PalaceExhibit | null = null;
  let bestDistSq = Infinity;

  for (const exhibit of exhibits) {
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

export const PALACE_REALM: RealmDefinition = {
  id: 'palace',
  name: 'Grand Palace',
  mapTitle: 'CITADEL MAP',
  spawn: PLAYER_SPAWN,
  bounds: PALACE_BOUNDS,
  colliders: PALACE_COLLIDERS,
  exhibits: PALACE_EXHIBITS,
  getFloorHeightAt,
  getZoneAt,
  resolveCollision: resolveCircleAABBs,
  findNearestExhibit,
  minimapFeature: {
    x: FOUNTAIN_SPEC.x,
    z: FOUNTAIN_SPEC.z,
    color: '#28b3cc',
    halfSize: 7,
  },
};
