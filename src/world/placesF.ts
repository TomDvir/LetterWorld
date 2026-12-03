import { LAND_F_CENTER as FC, GATE_F } from './lands';
import { CANYON, DRY_GULCH, MINE_F, RANCH, STATION_F, TOWN_F } from './terrain';

/** Where the buildings and roads of the Land of F (the Wild West) stand. Pure numbers, so it can be tested. */
export interface Lot { id: string; name: string; x: number; z: number; yaw: number; w: number; d: number; h: number; wall: number; roof: number }
/** The main street runs east-west along z = FC.z. Buildings face the street (yaw 0 = door to the south, PI = door to the north). */
export const LOTS: Lot[] = [
  { id: 'saloon', name: 'Saloon', x: FC.x - 50, z: FC.z - 19, yaw: 0, w: 16, d: 11, h: 7, wall: 0xa86a3a, roof: 0x6e4524 },
  { id: 'sheriff', name: "Sheriff's office", x: FC.x - 24, z: FC.z - 18, yaw: 0, w: 11, d: 9, h: 6, wall: 0xc79a64, roof: 0x6e4524 },
  { id: 'bank', name: 'Bank', x: FC.x + 3, z: FC.z - 18, yaw: 0, w: 12, d: 10, h: 7, wall: 0xd9c9a0, roof: 0x7a5a3a },
  { id: 'hotel', name: 'Hotel', x: FC.x + 37, z: FC.z - 19, yaw: 0, w: 17, d: 11, h: 9, wall: 0x8aa0a8, roof: 0x5e4a38 },
  { id: 'store', name: 'General store', x: FC.x - 46, z: FC.z + 19, yaw: Math.PI, w: 14, d: 10, h: 6.5, wall: 0xb8764a, roof: 0x6e4524 },
  { id: 'barber', name: 'Barber', x: FC.x - 21, z: FC.z + 18, yaw: Math.PI, w: 10, d: 9, h: 6, wall: 0xd9a0a0, roof: 0x6e4524 },
  { id: 'stable', name: 'Stable', x: FC.x + 9, z: FC.z + 20, yaw: Math.PI, w: 16, d: 12, h: 6, wall: 0x9a6a40, roof: 0x5e3b25 },
  { id: 'smith', name: 'Blacksmith', x: FC.x + 38, z: FC.z + 18, yaw: Math.PI, w: 12, d: 10, h: 6, wall: 0x7a6a5a, roof: 0x4a4a4a },
];
export const WELL_F = { x: FC.x + 1, z: FC.z + 3 };                          // the old well in the middle of the street
export const WATER_TOWER = { x: FC.x + 72, z: FC.z + 4 };                    // the water tower at the east end of town
export const CHURCH = { x: FC.x - 88, z: FC.z - 30 };                        // a small white church on the west edge
export const SIGN_POST = { x: FC.x + 30, z: FC.z + 4 };

export const ROADS_F: { a: { x: number; z: number }; b: { x: number; z: number } }[] = [
  { a: { x: FC.x - 100, z: FC.z }, b: GATE_F },
  { a: { x: FC.x - 20, z: FC.z + 8 }, b: { x: STATION_F.x, z: STATION_F.z - 20 } },
  { a: { x: FC.x - 60, z: FC.z + 8 }, b: { x: RANCH.x + 30, z: RANCH.z } },
  { a: { x: FC.x - 80, z: FC.z - 8 }, b: { x: MINE_F.x + 20, z: MINE_F.z + 30 } },
  { a: { x: FC.x + 60, z: FC.z - 8 }, b: { x: DRY_GULCH.x - 25, z: DRY_GULCH.z + 10 } },
  { a: { x: DRY_GULCH.x, z: DRY_GULCH.z }, b: { x: CANYON.x, z: CANYON.z + 55 } },
  { a: { x: FC.x - 88, z: FC.z - 12 }, b: CHURCH },
];

/** How far (m) a point is from the nearest road. */
export function roadDistanceF(x: number, z: number): number {
  let best = Infinity;
  for (const { a, b } of ROADS_F) {
    const dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz;
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / l2));
    best = Math.min(best, Math.hypot(x - (a.x + dx * t), z - (a.z + dz * t)));
  }
  return best;
}

/** The little wooden shacks round the town: two loose rings, none on a road or too near the street. Always the same. */
export function shackSitesF(): { x: number; z: number; yaw: number; w: number; d: number }[] {
  const out: { x: number; z: number; yaw: number; w: number; d: number }[] = [];
  for (const [radius, n, phase] of [[88, 9, 0.35], [112, 12, 0.1]] as const) {
    for (let i = 0; i < n; i++) {
      const a = phase + (i / n) * Math.PI * 2;
      const x = TOWN_F.x + Math.cos(a) * radius, z = TOWN_F.z + Math.sin(a) * radius * 0.8;
      if (roadDistanceF(x, z) < 12) continue;
      if (Math.hypot(x - STATION_F.x, z - STATION_F.z) < STATION_F.r + 18) continue;
      if (Math.hypot(x - CHURCH.x, z - CHURCH.z) < 18 || Math.hypot(x - RANCH.x, z - RANCH.z) < RANCH.r + 14) continue;
      if (Math.hypot(x - DRY_GULCH.x, z - DRY_GULCH.z) < DRY_GULCH.r + 14 || Math.hypot(x - MINE_F.x, z - MINE_F.z) < MINE_F.r + 14) continue;
      if (Math.hypot(x - CANYON.x, z - CANYON.z) < CANYON.r + 20) continue;
      out.push({ x, z, yaw: Math.atan2(TOWN_F.x - x, TOWN_F.z - z), w: 7 + (i % 3), d: 6 + (i % 2) });
    }
  }
  return out;
}
