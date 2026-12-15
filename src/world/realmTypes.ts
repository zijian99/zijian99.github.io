import type * as THREE from 'three';
import type { AABB, PalaceExhibit, PalaceZone, Vec2 } from './palaceLayout';

export type RealmId = 'palace' | 'church' | 'sakura' | 'meadow';

export interface RealmBounds {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

export interface RealmDefinition {
  id: RealmId;
  name: string;
  mapTitle: string;
  spawn: Vec2;
  bounds: RealmBounds;
  colliders: readonly AABB[];
  exhibits: readonly PalaceExhibit[];
  getFloorHeightAt: (x: number, z: number) => number;
  getZoneAt: (x: number, z: number) => PalaceZone;
  resolveCollision: (x: number, z: number, radius: number) => Vec2;
  findNearestExhibit: (x: number, z: number) => PalaceExhibit | null;
  minimapFeature?: { x: number; z: number; color: string; halfSize: number };
}

export interface RealmWorld {
  root: THREE.Group;
  floorMeshes: THREE.Object3D[];
  clickableExhibits: THREE.Object3D[];
  update: (
    dt: number,
    elapsed: number,
    nearestExhibitId: string | null,
    discoveredIds: ReadonlySet<string>,
    playerPos?: THREE.Vector3,
    hoveredExhibitId?: string | null,
  ) => void;
  setShadowsEnabled: (enabled: boolean) => void;
  dispose: () => void;
}
