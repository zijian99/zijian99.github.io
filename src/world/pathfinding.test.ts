import { describe, expect, it } from 'vitest';
import { CHURCH_REALM, FLOWERBED_SPEC } from './churchLayout';
import { FOUNTAIN_SPEC, PALACE_REALM } from './palaceLayout';
import { findWalkPath, hasLineOfSight } from './pathfinding';
import { SAKURA_REALM } from './sakuraLayout';

describe('grid A* pathfinding', () => {
  const radius = 0.56;

  it('routes cleanly around the central palace fountain instead of walking straight into it', () => {
    const start = { x: 0, z: FOUNTAIN_SPEC.z + 5.2 };
    const goal = { x: 0, z: FOUNTAIN_SPEC.z - 5.2 };

    expect(hasLineOfSight(start, goal, radius, PALACE_REALM.bounds, PALACE_REALM.colliders)).toBe(false);

    const path = findWalkPath(start, goal, radius, PALACE_REALM.bounds, PALACE_REALM.colliders);
    expect(path.length).toBeGreaterThanOrEqual(2);
    expect(path[path.length - 1]).toEqual(goal);

    // 路径中间点必须绕出喷泉范围
    const detoured = path.some((pt) => Math.abs(pt.x - FOUNTAIN_SPEC.x) > FOUNTAIN_SPEC.halfSize);
    expect(detoured).toBe(true);
  });

  it('routes around Aerith’s flowerbed in Sector 5 Church', () => {
    const start = { x: 0, z: FLOWERBED_SPEC.z + 6.5 };
    const goal = { x: 0, z: FLOWERBED_SPEC.z - 6.5 };

    const path = findWalkPath(start, goal, radius, CHURCH_REALM.bounds, CHURCH_REALM.colliders);
    expect(path.length).toBeGreaterThanOrEqual(2);
    const detoured = path.some((pt) => Math.abs(pt.x - FLOWERBED_SPEC.x) > FLOWERBED_SPEC.halfX);
    expect(detoured).toBe(true);
  });

  it('returns a single direct waypoint when the Sakura walkway ahead is unobstructed', () => {
    const start = { x: 0, z: 16 };
    const goal = { x: 0, z: 6 };

    const path = findWalkPath(start, goal, radius, SAKURA_REALM.bounds, SAKURA_REALM.colliders);
    expect(path).toEqual([goal]);
  });
});
