import { describe, expect, it } from 'vitest';
import {
  CHURCH_DIALOGUES,
  CHURCH_EXHIBITS,
  CHURCH_REALM,
  CHURCH_SPAWN,
  FLOWERBED_SPEC,
  findNearestChurchExhibit,
  getChurchZoneAt,
  resolveChurchCollision,
} from './churchLayout';

describe('churchLayout invariants', () => {
  it('keeps the church spawn unobstructed', () => {
    const pos = resolveChurchCollision(CHURCH_SPAWN.x, CHURCH_SPAWN.z, 0.56);
    expect(pos.x).toBeCloseTo(CHURCH_SPAWN.x, 4);
    expect(pos.z).toBeCloseTo(CHURCH_SPAWN.z, 4);
  });

  it('prevents stepping on Aerith’s sunlit yellow flowerbed', () => {
    const pushed = resolveChurchCollision(FLOWERBED_SPEC.x + 0.2, FLOWERBED_SPEC.z, 0.56);
    const outsideX = Math.abs(pushed.x - FLOWERBED_SPEC.x) >= FLOWERBED_SPEC.halfX + 0.55;
    const outsideZ = Math.abs(pushed.z - FLOWERBED_SPEC.z) >= FLOWERBED_SPEC.halfZ + 0.55;
    expect(outsideX || outsideZ).toBe(true);
  });

  it('ensures every church NPC, chill spot, and portal warp lands cleanly within interactRadius', () => {
    for (const ex of CHURCH_EXHIBITS) {
      const resolved = resolveChurchCollision(ex.teleportX, ex.teleportZ, 0.56);
      expect(Math.hypot(resolved.x - ex.teleportX, resolved.z - ex.teleportZ)).toBeLessThan(0.05);
      const nearest = findNearestChurchExhibit(resolved.x, resolved.z);
      expect(nearest?.id).toBe(ex.id);
    }
  });

  it('provides dialogues for Aerith, Cloud, Tifa, Zack, and the yellow lilies', () => {
    for (const id of ['ff7-aerith', 'ff7-cloud', 'ff7-tifa', 'ff7-zack', 'ff7-flowers']) {
      expect(CHURCH_DIALOGUES[id]?.lines.length).toBeGreaterThan(0);
    }
  });

  it('detects church zones and chancel staircase elevation cleanly', () => {
    expect(CHURCH_REALM.id).toBe('church');
    expect(getChurchZoneAt(0, -2).id).toBe('church-flowerbed');
    expect(getChurchZoneAt(0, -15).id).toBe('church-sanctuary');
    expect(getChurchZoneAt(0, 12).id).toBe('church-nave');
    expect(CHURCH_REALM.getFloorHeightAt(0, 0)).toBe(0);
    expect(CHURCH_REALM.getFloorHeightAt(0, -16)).toBeGreaterThan(0.5);
  });
});
