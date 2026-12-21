import { LAND_U_CENTER as C } from './lands';

/**
 * The Land of U: the underground mines. Underhill Village of mud-brick huts, Ruby Cavern, Umber Lake, Upper Ridge, Ore Quarry, the Minecart Road, the Under Gate and Ulgor's Deep Hold.
 * Pure numbers (no THREE), so the tests can use them.
 */
export const LAND_U_RADIUS = 340;
const at = <T extends object = object>(dx: number, dz: number, r: number, extra?: T) => ({ x: C.x + dx, z: C.z + dz, r, ...(extra as T) });

export const TOWN_U = at(0, 48, 52);
export const CAVERN_U = at(-135, 70, 50);
export const LAKE_U = at(125, 70, 46);
export const RIDGE_U = at(135, -45, 46, { h: 12 });
export const QUARRY_U = at(-135, -75, 55);
export const ROAD_U = at(0, -75, 70);
export const GATE_U = at(0, -155, 60);
export const HOLD_U = at(0, -260, 40, { h: 6 });
export const PORTAL_U = { x: C.x - 34, z: C.z + 66 };    // the glowing ring home

const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Ground height in the Land of U: rocky rolling floor of the great cavern, flat under the places, Upper Ridge, the Hold mound, a dip for Umber Lake and a ring of high rock at the edge. */
export function heightU(x: number, z: number): number {
  let h = Math.sin(x * 0.027) * Math.cos(z * 0.021) * 2.2 + Math.sin(x * 0.012 + z * 0.016) * 1.6 + 1.2;
  for (const p of [TOWN_U, CAVERN_U, LAKE_U, QUARRY_U, GATE_U, HOLD_U]) h = 1.2 + (h - 1.2) * smooth(p.r * 0.55, p.r * 0.9, Math.hypot(x - p.x, z - p.z));
  h += RIDGE_U.h * (1 - smooth(RIDGE_U.r * 0.3, RIDGE_U.r, Math.hypot(x - RIDGE_U.x, z - RIDGE_U.z)));
  h += HOLD_U.h * (1 - smooth(HOLD_U.r * 0.4, HOLD_U.r, Math.hypot(x - HOLD_U.x, z - HOLD_U.z)));
  const lake = Math.hypot(x - (LAKE_U.x + 14), z - (LAKE_U.z + 4));
  h -= 2.4 * (1 - smooth(6, 20, lake));
  const e = Math.hypot(x - C.x, z - C.z);
  if (e > LAND_U_RADIUS - 20) h += 26 * Math.pow((e - LAND_U_RADIUS + 20) / 80, 2);          // a ring of high ground round the land
  return h;
}
