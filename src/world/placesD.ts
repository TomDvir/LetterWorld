import { LAND_D_CENTER as DC, GATE_D } from './lands';
import { CASTLE, DARK_FOREST, FARMLAND, KNIGHT_CAMP, LAIR, PEAK, TOWN_D } from './terrain';

/** Where the buildings and roads of the Land of D stand (pure numbers, so it can be tested). */
export const KEEP = { x: CASTLE.x, z: CASTLE.z - 6 };                    // the castle keep, on top of the hill
export const SMITHY = { x: TOWN_D.x + 42, z: TOWN_D.z + 28 };            // Dunstan's forge
export const MARKET_D = { x: TOWN_D.x - 30, z: TOWN_D.z + 34 };          // Dara's market stall
export const WELL = { x: TOWN_D.x, z: TOWN_D.z + 8 };                    // the well in the middle of the square
export const CAVE = { x: PEAK.x, z: LAIR.z - 55 };                       // the dragon's cave in the foot of the peak
/** The four towers of the castle wall. */
export const TOWERS = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => ({ x: CASTLE.x + a * 26, z: CASTLE.z + b * 22 }));

export const ROADS_D: { a: { x: number; z: number }; b: { x: number; z: number } }[] = [
  { a: TOWN_D, b: GATE_D },
  { a: TOWN_D, b: { x: CASTLE.x, z: CASTLE.z + 30 } },
  { a: TOWN_D, b: { x: FARMLAND.x, z: FARMLAND.z } },
  { a: TOWN_D, b: { x: DARK_FOREST.x + 40, z: DARK_FOREST.z - 20 } },
  { a: TOWN_D, b: { x: KNIGHT_CAMP.x + 20, z: KNIGHT_CAMP.z + 30 } },
  { a: TOWN_D, b: { x: LAIR.x, z: LAIR.z + 25 } },
  { a: TOWN_D, b: SMITHY },
  { a: TOWN_D, b: MARKET_D },
];

/** How far (m) a point is from the nearest road. */
export function roadDistanceD(x: number, z: number): number {
  let best = Infinity;
  for (const { a, b } of ROADS_D) {
    const dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz;
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / l2));
    best = Math.min(best, Math.hypot(x - (a.x + dx * t), z - (a.z + dz * t)));
  }
  return best;
}

/** The timber-frame houses round the market square: two rings, none on a road, none near the special buildings. Always the same. */
export function houseSitesD(): { x: number; z: number; yaw: number; w: number; d: number }[] {
  const out: { x: number; z: number; yaw: number; w: number; d: number }[] = [];
  for (const [radius, n, phase] of [[46, 8, 0.2], [68, 10, 0.5], [90, 13, 0.1]] as const) {
    for (let i = 0; i < n; i++) {
      const a = phase + (i / n) * Math.PI * 2;
      const x = TOWN_D.x + Math.cos(a) * radius, z = TOWN_D.z + Math.sin(a) * radius;
      if (roadDistanceD(x, z) < 11) continue;
      if (Math.hypot(x - SMITHY.x, z - SMITHY.z) < 20 || Math.hypot(x - MARKET_D.x, z - MARKET_D.z) < 18) continue;
      if (Math.hypot(x - CASTLE.x, z - CASTLE.z) < CASTLE.r + 24) continue;
      out.push({ x, z, yaw: Math.atan2(TOWN_D.x - x, TOWN_D.z - z), w: 9 + (i % 3), d: 7 + (i % 2) });
    }
  }
  return out;
}
