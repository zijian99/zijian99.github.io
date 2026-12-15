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

export const PLAYER_SPAWN: Vec2 = { x: 0, z: 14.8 };

export const DAIS_SPEC = {
  startZ: -12.4,
  topZ: -14.8,
  height: 0.72,
  stairHalfWidth: 3.3,
} as const;

export const FOUNTAIN_SPEC = {
  x: 0,
  z: 2.2,
  halfSize: 2.25,
} as const;

// 立柱外移到外缘环廊（±12.8），彻底释放中庭视野，不再遮挡半环项目展台
export const PILLARS: PillarSpec[] = [
  { x: -12.8, z: 10.2, radius: 0.65 },
  { x: 12.8, z: 10.2, radius: 0.65 },
  { x: -12.8, z: 3.0, radius: 0.65 },
  { x: 12.8, z: 3.0, radius: 0.65 },
  { x: -12.8, z: -4.2, radius: 0.65 },
  { x: 12.8, z: -4.2, radius: 0.65 },
  { x: -12.8, z: -11.0, radius: 0.65 },
  { x: 12.8, z: -11.0, radius: 0.65 },
];

export const TORCHES: TorchSpec[] = [
  { x: -4.6, y: 2.5, z: 17.3, wall: 'south' },
  { x: 4.6, y: 2.5, z: 17.3, wall: 'south' },
  { x: -15.4, y: 3.1, z: 9.5, wall: 'west' },
  { x: -15.4, y: 3.1, z: 3.5, wall: 'west' },
  { x: -15.4, y: 3.1, z: -2.5, wall: 'west' },
  { x: -15.4, y: 3.1, z: -8.5, wall: 'west' },
  { x: 15.4, y: 3.1, z: 9.5, wall: 'east' },
  { x: 15.4, y: 3.1, z: 3.5, wall: 'east' },
  { x: 15.4, y: 3.1, z: -2.5, wall: 'east' },
  { x: 15.4, y: 3.1, z: -8.5, wall: 'east' },
  { x: -5.4, y: 3.5, z: -22.9, wall: 'north' },
  { x: 5.4, y: 3.5, z: -22.9, wall: 'north' },
];

export const PALACE_ZONES: PalaceZone[] = [
  {
    id: 'royal-dais',
    name: 'Starlight Terrace',
    subtitle: "Creator's Sanctuary",
    bounds: { minX: -7.5, maxX: 7.5, minZ: -23.5, maxZ: -12.6 },
  },
  {
    id: 'arcane-library',
    name: 'Astral Library',
    subtitle: 'Skills & Tech Mastery',
    bounds: { minX: -16.0, maxX: -7.5, minZ: -20.0, maxZ: -9.5 },
  },
  {
    id: 'crystal-waystone',
    name: 'Sky Waystone',
    subtitle: 'Contact & Portal',
    bounds: { minX: 7.5, maxX: 16.0, minZ: -20.0, maxZ: -9.5 },
  },
  {
    id: 'west-gallery',
    name: 'West Promenade',
    subtitle: 'Arc of Creations',
    bounds: { minX: -16.0, maxX: -5.4, minZ: -9.5, maxZ: 10.5 },
  },
  {
    id: 'east-hall',
    name: 'East Promenade',
    subtitle: 'Wing of Engineering',
    bounds: { minX: 5.4, maxX: 16.0, minZ: -9.5, maxZ: 10.5 },
  },
  {
    id: 'crystal-atrium',
    name: 'Azur Fountain Plaza',
    subtitle: 'Heart of Starlight Sanctuary',
    bounds: { minX: -5.4, maxX: 5.4, minZ: -12.6, maxZ: 10.5 },
  },
  {
    id: 'entrance-vestibule',
    name: 'Sunlit Threshold',
    subtitle: 'Starfield Entrance & Portals',
    bounds: { minX: -16.0, maxX: 16.0, minZ: 10.5, maxZ: 18.5 },
  },
];

function buildExhibits(): PalaceExhibit[] {
  // 围绕中庭喷泉呈开放式半弧错落排布，进门第一眼即可纵览全部 6 座项目星晶神龛
  const projectSlots: Array<{
    x: number;
    z: number;
    teleportX: number;
    teleportZ: number;
    zoneName: string;
    tapestryWall: 'west' | 'east';
  }> = [
    { x: -7.4, z: 7.2, teleportX: -5.1, teleportZ: 7.2, zoneName: 'West Promenade', tapestryWall: 'west' },
    { x: -9.2, z: 1.4, teleportX: -6.8, teleportZ: 1.4, zoneName: 'West Promenade', tapestryWall: 'west' },
    { x: -7.6, z: -4.8, teleportX: -5.3, teleportZ: -4.8, zoneName: 'West Promenade', tapestryWall: 'west' },
    { x: 7.4, z: 7.2, teleportX: 5.1, teleportZ: 7.2, zoneName: 'East Promenade', tapestryWall: 'east' },
    { x: 9.2, z: 1.4, teleportX: 6.8, teleportZ: 1.4, zoneName: 'East Promenade', tapestryWall: 'east' },
    { x: 7.6, z: -4.8, teleportX: 5.3, teleportZ: -4.8, zoneName: 'East Promenade', tapestryWall: 'east' },
  ];

  const exhibits: PalaceExhibit[] = [
    {
      id: 'archivist-npc',
      kind: 'npc',
      title: PORTFOLIO_DATA.archivistDialogue.speaker,
      subtitle: PORTFOLIO_DATA.archivistDialogue.title,
      zoneName: 'Sunlit Threshold',
      x: -2.6,
      z: 10.8,
      interactRadius: 2.6,
      teleportX: -0.9,
      teleportZ: 12.1,
      accentHex: '#48c6ff',
      icon: 'quill',
    },
    {
      id: 'portal-to-church',
      kind: 'contact',
      title: 'Sector 5 Church',
      subtitle: 'FF7 Sunlit Sanctuary Portal',
      zoneName: 'Sunlit Threshold',
      x: -6.8,
      z: 12.6,
      interactRadius: 2.5,
      teleportX: -4.8,
      teleportZ: 12.8,
      accentHex: '#52e5a8',
      icon: 'waystone',
    },
    {
      id: 'portal-to-sakura',
      kind: 'contact',
      title: 'Sakura Campus Hill',
      subtitle: 'Spring Blossom Walkway Portal',
      zoneName: 'Sunlit Threshold',
      x: 6.8,
      z: 12.6,
      interactRadius: 2.5,
      teleportX: 4.8,
      teleportZ: 12.8,
      accentHex: '#ff8ec2',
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
      title: 'Astral Grimoire',
      subtitle: 'Skills, Jobs & Tech Mastery',
      zoneName: 'Astral Library',
      x: -11.4,
      z: -13.6,
      interactRadius: 2.8,
      teleportX: -11.4,
      teleportZ: -11.1,
      accentHex: '#b482ff',
      icon: 'grimoire',
    },
    {
      id: 'crystal-waystone-contact',
      kind: 'contact',
      title: 'Sky Waystone',
      subtitle: 'Contact, Links & Summon',
      zoneName: 'Sky Waystone',
      x: 11.4,
      z: -13.6,
      interactRadius: 2.8,
      teleportX: 11.4,
      teleportZ: -11.1,
      accentHex: '#38bdf8',
      icon: 'waystone',
    },
    {
      id: 'royal-throne-about',
      kind: 'about',
      title: 'Creator Chronicle',
      subtitle: `About ${PORTFOLIO_DATA.owner.name}`,
      zoneName: 'Starlight Terrace',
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
    {
      minX: FOUNTAIN_SPEC.x - FOUNTAIN_SPEC.halfSize,
      maxX: FOUNTAIN_SPEC.x + FOUNTAIN_SPEC.halfSize,
      minZ: FOUNTAIN_SPEC.z - FOUNTAIN_SPEC.halfSize,
      maxZ: FOUNTAIN_SPEC.z + FOUNTAIN_SPEC.halfSize,
      label: 'fountain',
    },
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

  for (const pillar of PILLARS) {
    colliders.push({
      minX: pillar.x - pillar.radius,
      maxX: pillar.x + pillar.radius,
      minZ: pillar.z - pillar.radius,
      maxZ: pillar.z + pillar.radius,
      label: 'pillar',
    });
  }

  for (const exhibit of PALACE_EXHIBITS) {
    const half = exhibit.kind === 'npc' ? 0.55 : exhibit.kind === 'about' ? 1.35 : 0.9;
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
    name: 'Starlight Plaza',
    subtitle: 'Azur Starfield Sanctuary',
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
  name: 'Starlight Plaza',
  mapTitle: 'STARFIELD MAP',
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
    color: '#38bdf8',
    halfSize: 7,
  },
};
