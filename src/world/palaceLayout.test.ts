import { describe, expect, it } from 'vitest';
import { PORTFOLIO_DATA } from '../data/portfolio';
import {
  DAIS_SPEC,
  FOUNTAIN_SPEC,
  PALACE_BOUNDS,
  PALACE_COLLIDERS,
  PALACE_EXHIBITS,
  PLAYER_SPAWN,
  findNearestExhibit,
  getFloorHeightAt,
  getZoneAt,
  resolveCircleAABBs,
} from './palaceLayout';

describe('palaceLayout invariants', () => {
  it('places every portfolio project as an interactive exhibit', () => {
    const placedProjectIds = new Set(
      PALACE_EXHIBITS.filter((e) => e.kind === 'project').map((e) => e.projectId),
    );
    for (const project of PORTFOLIO_DATA.projects) {
      expect(placedProjectIds.has(project.id)).toBe(true);
    }
  });

  it('keeps the spawn point unobstructed', () => {
    const resolved = resolveCircleAABBs(PLAYER_SPAWN.x, PLAYER_SPAWN.z, 0.56);
    expect(resolved.x).toBeCloseTo(PLAYER_SPAWN.x, 4);
    expect(resolved.z).toBeCloseTo(PLAYER_SPAWN.z, 4);
  });

  it('ensures every exhibit teleport point is unobstructed and within interactRadius', () => {
    for (const exhibit of PALACE_EXHIBITS) {
      const resolved = resolveCircleAABBs(exhibit.teleportX, exhibit.teleportZ, 0.56);
      expect(Math.hypot(resolved.x - exhibit.teleportX, resolved.z - exhibit.teleportZ)).toBeLessThan(0.05);

      const nearest = findNearestExhibit(resolved.x, resolved.z);
      expect(nearest?.id).toBe(exhibit.id);
    }
  });

  it('pushes the player out of palace boundaries and central fountain', () => {
    const outOfBounds = resolveCircleAABBs(99, -99, 0.56);
    expect(outOfBounds.x).toBeLessThanOrEqual(PALACE_BOUNDS.maxX - 0.56 + 1e-6);
    expect(outOfBounds.z).toBeGreaterThanOrEqual(PALACE_BOUNDS.minZ + 0.56 - 1e-6);

    const insideFountain = resolveCircleAABBs(FOUNTAIN_SPEC.x + 0.1, FOUNTAIN_SPEC.z, 0.56);
    const outsideX = Math.abs(insideFountain.x - FOUNTAIN_SPEC.x) >= FOUNTAIN_SPEC.halfSize + 0.55;
    const outsideZ = Math.abs(insideFountain.z - FOUNTAIN_SPEC.z) >= FOUNTAIN_SPEC.halfSize + 0.55;
    expect(outsideX || outsideZ).toBe(true);
  });

  it('interpolates royal staircase floor height smoothly onto the dais', () => {
    expect(getFloorHeightAt(0, 0)).toBe(0);
    const midZ = (DAIS_SPEC.startZ + DAIS_SPEC.topZ) / 2;
    expect(getFloorHeightAt(0, midZ)).toBeCloseTo(DAIS_SPEC.height / 2, 2);
    expect(getFloorHeightAt(0, DAIS_SPEC.topZ - 2)).toBe(DAIS_SPEC.height);
    // Side alcoves remain at ground floor height
    expect(getFloorHeightAt(-11.8, -13.6)).toBe(0);
  });

  it('identifies palace zones accurately', () => {
    expect(getZoneAt(0, 14).id).toBe('entrance-vestibule');
    expect(getZoneAt(0, 0).id).toBe('crystal-atrium');
    expect(getZoneAt(-11.8, 0.4).id).toBe('west-gallery');
    expect(getZoneAt(11.8, 0.4).id).toBe('east-hall');
    expect(getZoneAt(-11.8, -13.6).id).toBe('arcane-library');
    expect(getZoneAt(11.8, -13.6).id).toBe('crystal-waystone');
    expect(getZoneAt(0, -18).id).toBe('royal-dais');
  });

  it('builds colliders for pillars, fountain, balustrades, and all exhibits', () => {
    expect(PALACE_COLLIDERS.length).toBeGreaterThanOrEqual(PALACE_EXHIBITS.length + 10);
  });
});
