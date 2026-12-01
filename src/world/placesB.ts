import { LAND_B_CENTER as BC, GATE_B } from './lands';
import { BEAR_WOODS, FARMS, FORGE, HILLFORT, MOOT } from './terrain';

/** Where the buildings and roads of the Land of B stand (pure numbers, so it can be tested). */
export const CHIEF_HALL = { x: BC.x - 42, z: BC.z - 38 };          // the chief's long hall, facing the Moot Circle
export const MARKET = { x: BC.x - 16, z: BC.z + 52 };              // Brea's market stall
export const STONE_RING = { x: BC.x, z: BC.z, r: 26, count: 12 };  // the standing stones of the Moot Circle
export const HILLFORT_GAP = Math.atan2(MOOT.z - HILLFORT.z, MOOT.x - HILLFORT.x);   // the entrance of the hillfort faces the village

/** The dirt roads, as lines from the middle of the village. */
export const ROADS_B: { a: { x: number; z: number }; b: { x: number; z: number } }[] = [
  { a: MOOT, b: GATE_B },
  { a: MOOT, b: { x: FARMS.x, z: FARMS.z } },
  { a: MOOT, b: { x: BEAR_WOODS.x + 40, z: BEAR_WOODS.z - 10 } },
  { a: MOOT, b: { x: HILLFORT.x, z: HILLFORT.z + 20 } },
  { a: MOOT, b: { x: FORGE.x, z: FORGE.z } },
  { a: MOOT, b: { x: CHIEF_HALL.x, z: CHIEF_HALL.z } },
  { a: MOOT, b: { x: MARKET.x, z: MARKET.z } },
];

/** How far (m) a point is from the nearest dirt road. */
export function roadDistanceB(x: number, z: number): number {
  let best = Infinity;
  for (const { a, b } of ROADS_B) {
    const dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz;
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / l2));
    best = Math.min(best, Math.hypot(x - (a.x + dx * t), z - (a.z + dz * t)));
  }
  return best;
}

/** The round huts around the village: two rings, none on a road. Always the same. */
export function hutSites(): { x: number; z: number; r: number; yaw: number }[] {
  const out: { x: number; z: number; r: number; yaw: number }[] = [];
  const rings: [number, number, number][] = [[70, 11, 0.1], [98, 10, 0.45]];
  for (const [radius, n, phase] of rings) {
    for (let i = 0; i < n; i++) {
      const a = phase + (i / n) * Math.PI * 2;
      const x = BC.x + Math.cos(a) * radius, z = BC.z + Math.sin(a) * radius;
      if (roadDistanceB(x, z) < 11) continue;
      if (Math.hypot(x - FORGE.x, z - FORGE.z) < 22 || Math.hypot(x - CHIEF_HALL.x, z - CHIEF_HALL.z) < 22 || Math.hypot(x - MARKET.x, z - MARKET.z) < 20) continue;
      out.push({ x, z, r: 3.3, yaw: Math.atan2(BC.x - x, BC.z - z) });   // the door faces the village middle
    }
  }
  return out;
}
