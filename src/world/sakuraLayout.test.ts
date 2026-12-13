import { describe, expect, it } from 'vitest';
import {
  SAKURA_DIALOGUES,
  SAKURA_EXHIBITS,
  SAKURA_REALM,
  SAKURA_SLOPE,
  SAKURA_SPAWN,
  findNearestSakuraExhibit,
  getSakuraFloorHeightAt,
  getSakuraZoneAt,
  resolveSakuraCollision,
} from './sakuraLayout';

describe('sakuraLayout invariants', () => {
  it('keeps the sakura hill spawn unobstructed at the foot of the walkway', () => {
    const pos = resolveSakuraCollision(SAKURA_SPAWN.x, SAKURA_SPAWN.z, 0.56);
    expect(pos.x).toBeCloseTo(SAKURA_SPAWN.x, 4);
    expect(pos.z).toBeCloseTo(SAKURA_SPAWN.z, 4);
    expect(getSakuraFloorHeightAt(pos.x, pos.z)).toBe(0);
  });

  it('ascends smoothly up the cherry blossom hill to the university plaza', () => {
    expect(getSakuraFloorHeightAt(0, SAKURA_SLOPE.startZ + 2)).toBe(0);
    expect(getSakuraFloorHeightAt(0, 0)).toBeCloseTo(SAKURA_SLOPE.maxHeight * 0.5, 4);
    expect(getSakuraFloorHeightAt(0, SAKURA_SLOPE.topZ - 2)).toBe(SAKURA_SLOPE.maxHeight);
  });

  it('ensures every sakura NPC, university gate, and portal warp lands cleanly within interactRadius', () => {
    for (const ex of SAKURA_EXHIBITS) {
      const resolved = resolveSakuraCollision(ex.teleportX, ex.teleportZ, 0.56);
      expect(Math.hypot(resolved.x - ex.teleportX, resolved.z - ex.teleportZ)).toBeLessThan(0.05);
      const nearest = findNearestSakuraExhibit(resolved.x, resolved.z);
      expect(nearest?.id).toBe(ex.id);
    }
  });

  it('provides dialogues for Shinoaki, Nanako, Eiko, and the University Gate', () => {
    for (const id of ['remake-shinoaki', 'remake-nanako', 'remake-eiko', 'remake-campus-gate']) {
      expect(SAKURA_DIALOGUES[id]?.lines.length).toBeGreaterThan(0);
    }
  });

  it('detects all three sakura campus zones accurately', () => {
    expect(SAKURA_REALM.id).toBe('sakura');
    expect(getSakuraZoneAt(0, 18).id).toBe('sakura-foot');
    expect(getSakuraZoneAt(0, 0).id).toBe('sakura-walkway');
    expect(getSakuraZoneAt(0, -18).id).toBe('sakura-plaza');
  });
});
