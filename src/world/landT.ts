import { LAND_T_CENTER as C } from './lands';

/**
 * The Land of T: toy town. Tinkerton Village of toy houses, Teddy Meadow, Tub Lake, Tumble Hill, the Train Yard, the Track Road, the Tin Gate and Tobor's Toy Castle.
 * Pure numbers (no THREE), so the tests can use them.
 */
export const LAND_T_RADIUS = 340;
const at = <T extends object = object>(dx: number, dz: number, r: number, extra?: T) => ({ x: C.x + dx, z: C.z + dz, r, ...(extra as T) });

export const TOWN_T = at(0, 48, 52);
export const MEADOW_T = at(-135, 70, 50);
export const LAKE_T = at(125, 70, 46);
export const HILL_T = at(135, -45, 46, { h: 12 });
export const YARD_T = at(-135, -75, 55);
export const ROAD_T = at(0, -75, 70);
export const GATE_T = at(0, -155, 60);
export const CASTLE_T = at(0, -260, 40, { h: 6 });
export const PORTAL_T = { x: C.x - 34, z: C.z + 66 };    // the glowing ring home

const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Ground height in the Land of T: soft rolling play-mat hills, flat under the places, Tumble Hill, the castle mound, a dip for Tub Lake and a ring of high ground at the edge. */
export function heightT(x: number, z: number): number {
  let h = Math.sin(x * 0.027) * Math.cos(z * 0.021) * 1.8 + Math.sin(x * 0.012 + z * 0.016) * 1.6 + 1.2;
  for (const p of [TOWN_T, MEADOW_T, LAKE_T, YARD_T, GATE_T, CASTLE_T]) h = 1.2 + (h - 1.2) * smooth(p.r * 0.55, p.r * 0.9, Math.hypot(x - p.x, z - p.z));
  h += HILL_T.h * (1 - smooth(HILL_T.r * 0.3, HILL_T.r, Math.hypot(x - HILL_T.x, z - HILL_T.z)));
  h += CASTLE_T.h * (1 - smooth(CASTLE_T.r * 0.4, CASTLE_T.r, Math.hypot(x - CASTLE_T.x, z - CASTLE_T.z)));
  const lake = Math.hypot(x - (LAKE_T.x + 14), z - (LAKE_T.z + 4));
  h -= 2.4 * (1 - smooth(6, 20, lake));
  const e = Math.hypot(x - C.x, z - C.z);
  if (e > LAND_T_RADIUS - 20) h += 26 * Math.pow((e - LAND_T_RADIUS + 20) / 80, 2);          // a ring of high ground round the land
  return h;
}
