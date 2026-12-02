import { LAND_E_CENTER as EC, GATE_E } from './lands';
import { COVE, HARBOUR, JUNGLE, LIGHTHOUSE, NEW_SHORE, PALACE, PIER, TOWN_E, coastE } from './terrain';

/** Where the buildings and roads of the Land of E (the age of the sailing ships) stand. Pure numbers, so it can be tested. */
export const FOUNTAIN = { x: TOWN_E.x, z: TOWN_E.z + 8 };                  // the fountain in the middle of the square
export const MARKET_E = { x: TOWN_E.x - 32, z: TOWN_E.z + 30 };            // Eva's ship supplies stall
export const CHAPEL = { x: TOWN_E.x + 40, z: TOWN_E.z - 34 };              // a small whitewashed chapel with a bell tower
/** The three ships next to the pier: caravels with sails. The big one is the Santa Maria. */
export const SHIPS = [
  { id: 'santa_maria', x: PIER.x + 17, z: PIER.z + 6, yaw: Math.PI / 2, size: 1.25 },
  { id: 'pinta', x: PIER.x - 17, z: PIER.z - 6, yaw: -Math.PI / 2, size: 1.0 },
  { id: 'nina', x: PIER.x - 18, z: PIER.z + 26, yaw: -Math.PI / 2 + 0.15, size: 0.9 },
];
/** The wreck of a pirate ship lies on the beach at the cove. */
export const WRECK = { x: COVE.x + 8, z: COVE.z + 40, yaw: 0.5 };
/** Where the island village stands on the New Shore. */
export const ISLAND_VILLAGE = { x: NEW_SHORE.x, z: NEW_SHORE.z };

export const ROADS_E: { a: { x: number; z: number }; b: { x: number; z: number } }[] = [
  { a: TOWN_E, b: GATE_E },
  { a: TOWN_E, b: { x: PALACE.x, z: PALACE.z + 26 } },
  { a: TOWN_E, b: { x: HARBOUR.x, z: HARBOUR.z + 8 } },
  { a: TOWN_E, b: { x: JUNGLE.x + 60, z: JUNGLE.z + 20 } },
  { a: TOWN_E, b: { x: NEW_SHORE.x - 20, z: NEW_SHORE.z + 30 } },
  { a: TOWN_E, b: { x: COVE.x - 15, z: COVE.z - 30 } },
  { a: HARBOUR, b: { x: LIGHTHOUSE.x + 15, z: LIGHTHOUSE.z } },
  { a: TOWN_E, b: MARKET_E },
  { a: TOWN_E, b: CHAPEL },
];

/** How far (m) a point is from the nearest road. */
export function roadDistanceE(x: number, z: number): number {
  let best = Infinity;
  for (const { a, b } of ROADS_E) {
    const dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz;
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / l2));
    best = Math.min(best, Math.hypot(x - (a.x + dx * t), z - (a.z + dz * t)));
  }
  return best;
}

/** The whitewashed Spanish houses with orange tile roofs round the square: three rings, none on a road. Always the same. */
export function houseSitesE(): { x: number; z: number; yaw: number; w: number; d: number }[] {
  const out: { x: number; z: number; yaw: number; w: number; d: number }[] = [];
  for (const [radius, n, phase] of [[46, 8, 0.2], [68, 10, 0.5], [90, 13, 0.1], [112, 16, 0.35]] as const) {
    for (let i = 0; i < n; i++) {
      const a = phase + (i / n) * Math.PI * 2;
      const x = TOWN_E.x + Math.cos(a) * radius, z = TOWN_E.z + Math.sin(a) * radius;
      if (roadDistanceE(x, z) < 11) continue;
      if (Math.hypot(x - MARKET_E.x, z - MARKET_E.z) < 18 || Math.hypot(x - CHAPEL.x, z - CHAPEL.z) < 16) continue;
      if (Math.hypot(x - PALACE.x, z - PALACE.z) < PALACE.r + 18) continue;
      if (z > coastE(x) - 40) continue;
      out.push({ x, z, yaw: Math.atan2(TOWN_E.x - x, TOWN_E.z - z), w: 9 + (i % 3), d: 7 + (i % 2) });
    }
  }
  return out;
}
export const EC_CENTER = EC;
