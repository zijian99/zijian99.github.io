import type { AABB, Vec2 } from './palaceLayout';
import type { RealmBounds } from './realmTypes';

interface GridNode {
  gx: number;
  gz: number;
  g: number;
  f: number;
}

const CELL_SIZE = 0.65;
const DIRS: ReadonlyArray<{ dx: number; dz: number; cost: number }> = [
  { dx: 1, dz: 0, cost: 1 },
  { dx: -1, dz: 0, cost: 1 },
  { dx: 0, dz: 1, cost: 1 },
  { dx: 0, dz: -1, cost: 1 },
  { dx: 1, dz: 1, cost: Math.SQRT2 },
  { dx: -1, dz: 1, cost: Math.SQRT2 },
  { dx: 1, dz: -1, cost: Math.SQRT2 },
  { dx: -1, dz: -1, cost: Math.SQRT2 },
];

function isPointBlocked(
  x: number,
  z: number,
  radius: number,
  bounds: RealmBounds,
  colliders: readonly AABB[],
): boolean {
  if (
    x < bounds.minX + radius ||
    x > bounds.maxX - radius ||
    z < bounds.minZ + radius ||
    z > bounds.maxZ - radius
  ) {
    return true;
  }
  const rSq = radius * radius;
  for (const box of colliders) {
    const cx = Math.max(box.minX, Math.min(x, box.maxX));
    const cz = Math.max(box.minZ, Math.min(z, box.maxZ));
    const dx = x - cx;
    const dz = z - cz;
    if (dx * dx + dz * dz < rSq) {
      return true;
    }
  }
  return false;
}

/**
 * 线段无碰撞检测：用于路径直线化平滑，去掉网格锯齿拐点。
 */
export function hasLineOfSight(
  a: Vec2,
  b: Vec2,
  radius: number,
  bounds: RealmBounds,
  colliders: readonly AABB[],
): boolean {
  const dist = Math.hypot(b.x - a.x, b.z - a.z);
  const steps = Math.max(2, Math.ceil(dist / 0.3));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const px = a.x + (b.x - a.x) * t;
    const pz = a.z + (b.z - a.z) * t;
    if (isPointBlocked(px, pz, radius, bounds, colliders)) {
      return false;
    }
  }
  return true;
}

/**
 * 轻量网格 A* 寻路 + 视线拉直平滑。
 * 当点击位置被障碍物隔开时自动绕开柱子、喷泉、花坛或长椅，避免直线撞墙卡死。
 */
export function findWalkPath(
  start: Vec2,
  goal: Vec2,
  radius: number,
  bounds: RealmBounds,
  colliders: readonly AABB[],
): Vec2[] {
  if (Math.hypot(goal.x - start.x, goal.z - start.z) < 0.25) {
    return [goal];
  }

  // 起点到终点直线通畅时直接返回单点，省去网格搜索开销
  const losRadius = radius * 1.04;
  if (
    !isPointBlocked(goal.x, goal.z, radius * 0.98, bounds, colliders) &&
    hasLineOfSight(start, goal, losRadius, bounds, colliders)
  ) {
    return [goal];
  }

  const cols = Math.max(4, Math.ceil((bounds.maxX - bounds.minX) / CELL_SIZE) + 1);
  const rows = Math.max(4, Math.ceil((bounds.maxZ - bounds.minZ) / CELL_SIZE) + 1);
  const total = cols * rows;

  const toGridX = (x: number): number =>
    Math.max(0, Math.min(cols - 1, Math.round((x - bounds.minX) / CELL_SIZE)));
  const toGridZ = (z: number): number =>
    Math.max(0, Math.min(rows - 1, Math.round((z - bounds.minZ) / CELL_SIZE)));
  const toWorldX = (gx: number): number => bounds.minX + gx * CELL_SIZE;
  const toWorldZ = (gz: number): number => bounds.minZ + gz * CELL_SIZE;
  const idxOf = (gx: number, gz: number): number => gz * cols + gx;

  // 预计算格子可行走性（留一点点安全余量防止擦墙）
  const walkable = new Uint8Array(total);
  const cellRadius = radius * 1.02;
  for (let gz = 0; gz < rows; gz++) {
    const wz = toWorldZ(gz);
    for (let gx = 0; gx < cols; gx++) {
      const wx = toWorldX(gx);
      walkable[idxOf(gx, gz)] = isPointBlocked(wx, wz, cellRadius, bounds, colliders) ? 0 : 1;
    }
  }

  const findNearestWalkable = (gx: number, gz: number): { gx: number; gz: number } => {
    if (walkable[idxOf(gx, gz)] === 1) {
      return { gx, gz };
    }
    for (let ring = 1; ring <= 6; ring++) {
      let best: { gx: number; gz: number; d: number } | null = null;
      for (let dz = -ring; dz <= ring; dz++) {
        for (let dx = -ring; dx <= ring; dx++) {
          if (Math.abs(dx) !== ring && Math.abs(dz) !== ring) continue;
          const nx = gx + dx;
          const nz = gz + dz;
          if (nx < 0 || nx >= cols || nz < 0 || nz >= rows) continue;
          if (walkable[idxOf(nx, nz)] === 1) {
            const d = dx * dx + dz * dz;
            if (!best || d < best.d) {
              best = { gx: nx, gz: nz, d };
            }
          }
        }
      }
      if (best) {
        return { gx: best.gx, gz: best.gz };
      }
    }
    return { gx, gz };
  };

  const sCell = findNearestWalkable(toGridX(start.x), toGridZ(start.z));
  const gCell = findNearestWalkable(toGridX(goal.x), toGridZ(goal.z));
  const startIdx = idxOf(sCell.gx, sCell.gz);
  const goalIdx = idxOf(gCell.gx, gCell.gz);

  if (startIdx === goalIdx) {
    return [goal];
  }

  const gScore = new Float32Array(total).fill(Infinity);
  const cameFrom = new Int32Array(total).fill(-1);
  const closed = new Uint8Array(total);
  const open: GridNode[] = [];

  const heuristic = (gx: number, gz: number): number => {
    const dx = Math.abs(gx - gCell.gx);
    const dz = Math.abs(gz - gCell.gz);
    return dx + dz + (Math.SQRT2 - 2) * Math.min(dx, dz);
  };

  gScore[startIdx] = 0;
  open.push({ gx: sCell.gx, gz: sCell.gz, g: 0, f: heuristic(sCell.gx, sCell.gz) });

  let found = false;
  let iterations = 0;
  const maxIterations = total * 3;

  while (open.length > 0 && iterations < maxIterations) {
    iterations++;
    // 选取最小 f 值节点（地图网格仅 ~2500 格，线性扫描开销低于 0.2ms）
    let bestPos = 0;
    let bestNode = open[0]!;
    for (let i = 1; i < open.length; i++) {
      const n = open[i]!;
      if (n.f < bestNode.f) {
        bestNode = n;
        bestPos = i;
      }
    }
    open.splice(bestPos, 1);

    const curIdx = idxOf(bestNode.gx, bestNode.gz);
    if (closed[curIdx] === 1) continue;
    closed[curIdx] = 1;

    if (curIdx === goalIdx) {
      found = true;
      break;
    }

    for (const dir of DIRS) {
      const nx = bestNode.gx + dir.dx;
      const nz = bestNode.gz + dir.dz;
      if (nx < 0 || nx >= cols || nz < 0 || nz >= rows) continue;
      const nIdx = idxOf(nx, nz);
      if (closed[nIdx] === 1 || walkable[nIdx] === 0) continue;

      // 对角穿行时要求相邻两个正交格也可走，防止斜切卡在墙角
      if (dir.dx !== 0 && dir.dz !== 0) {
        if (
          walkable[idxOf(bestNode.gx + dir.dx, bestNode.gz)] === 0 ||
          walkable[idxOf(bestNode.gx, bestNode.gz + dir.dz)] === 0
        ) {
          continue;
        }
      }

      const tentativeG = bestNode.g + dir.cost;
      if (tentativeG < (gScore[nIdx] ?? Infinity)) {
        gScore[nIdx] = tentativeG;
        cameFrom[nIdx] = curIdx;
        open.push({ gx: nx, gz: nz, g: tentativeG, f: tentativeG + heuristic(nx, nz) });
      }
    }
  }

  if (!found) {
    return [goal];
  }

  const rawPoints: Vec2[] = [];
  let trace = goalIdx;
  while (trace !== -1 && trace !== startIdx) {
    const gx = trace % cols;
    const gz = Math.floor(trace / cols);
    rawPoints.push({ x: toWorldX(gx), z: toWorldZ(gz) });
    trace = cameFrom[trace] ?? -1;
  }
  rawPoints.reverse();
  if (rawPoints.length > 0) {
    rawPoints[rawPoints.length - 1] = goal;
  } else {
    rawPoints.push(goal);
  }

  // 视线拉直平滑：尽可能合并连续直线段，让走线更自然
  const smoothed: Vec2[] = [];
  let anchor: Vec2 = start;
  let i = 0;
  while (i < rawPoints.length) {
    let furthest = i;
    for (let j = rawPoints.length - 1; j > i; j--) {
      const candidate = rawPoints[j];
      if (candidate && hasLineOfSight(anchor, candidate, losRadius, bounds, colliders)) {
        furthest = j;
        break;
      }
    }
    const chosen = rawPoints[furthest]!;
    smoothed.push(chosen);
    anchor = chosen;
    i = furthest + 1;
  }

  return smoothed;
}
