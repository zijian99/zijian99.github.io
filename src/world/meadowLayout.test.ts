import { describe, expect, it } from 'vitest';
import {
  MEADOW_BOUNDS,
  MEADOW_EXHIBITS,
  MEADOW_REALM,
  MEADOW_SPAWN,
  MEADOW_TREE_SPEC,
  getMeadowFloorHeightAt,
  resolveMeadowCollision,
} from './meadowLayout';

describe('meadowLayout invariants', () => {
  it('spawns the player cleanly within meadow bounds without collision push', () => {
    const resolved = resolveMeadowCollision(MEADOW_SPAWN.x, MEADOW_SPAWN.z, 0.55);
    expect(resolved.x).toBeCloseTo(MEADOW_SPAWN.x, 4);
    expect(resolved.z).toBeCloseTo(MEADOW_SPAWN.z, 4);
  });

  it('rises smoothly toward the hilltop oak tree', () => {
    const footH = getMeadowFloorHeightAt(MEADOW_SPAWN.x, MEADOW_SPAWN.z);
    const hillH = getMeadowFloorHeightAt(MEADOW_TREE_SPEC.x, MEADOW_TREE_SPEC.z);
    expect(hillH).toBeGreaterThan(footH + 0.8);
  });

  it('keeps the player outside the oak trunk collider', () => {
    const pushed = resolveMeadowCollision(MEADOW_TREE_SPEC.x, MEADOW_TREE_SPEC.z, 0.55);
    const dist = Math.hypot(pushed.x - MEADOW_TREE_SPEC.x, pushed.z - MEADOW_TREE_SPEC.z);
    expect(dist).toBeGreaterThanOrEqual(MEADOW_TREE_SPEC.trunkRadius);
  });

  it('keeps all exhibits and warp spots inside walkable bounds', () => {
    for (const ex of MEADOW_EXHIBITS) {
      expect(ex.teleportX).toBeGreaterThan(MEADOW_BOUNDS.minX);
      expect(ex.teleportX).toBeLessThan(MEADOW_BOUNDS.maxX);
      expect(ex.teleportZ).toBeGreaterThan(MEADOW_BOUNDS.minZ);
      expect(ex.teleportZ).toBeLessThan(MEADOW_BOUNDS.maxZ);
    }
    expect(MEADOW_REALM.id).toBe('meadow');
  });
});
