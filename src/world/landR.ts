import { LAND_R_CENTER as C } from './lands';

/**
 * The Land of R: a deep rainforest. Rootwick Village of treehouses, Fern Gully, Rapids River, Rainbow Falls, the Mossy Ruins, the Jungle Path, the Vine Gate and Rokko's Treetop Fortress.
 * Pure numbers (no THREE), so the tests can use them.
 */
export const LAND_R_RADIUS = 340;
const at = <T extends object = object>(dx: number, dz: number, r: number, extra?: T) => ({ x: C.x + dx, z: C.z + dz, r, ...(extra as T) });

export const TOWN_R = at(0, 48, 52);
export const FERN_R = at(-135, 70, 50);
export const RIVER_R = at(125, 70, 46);
export const FALLS_R = at(135, -45, 46, { h: 12 });
export const RUINS_R = at(-135, -75, 55);
export const ROAD_R = at(0, -75, 70);
export const GATE_R = at(0, -155, 60);
export const FORT_R = at(0, -260, 40, { h: 6 });
export const PORTAL_R = { x: C.x - 34, z: C.z + 66 };    // the glowing ring home

const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Ground height in the Land of R: soft mossy hills, flat under the places, Rainbow Falls, the fortress mound, a dip for Rapids River and a ring of high ground at the edge. */
export function heightR(x: number, z: number): number {
  let h = Math.sin(x * 0.027) * Math.cos(z * 0.021) * 2.4 + Math.sin(x * 0.012 + z * 0.016) * 1.6 + 1.2;
  for (const p of [TOWN_R, FERN_R, RIVER_R, RUINS_R, GATE_R, FORT_R]) h = 1.2 + (h - 1.2) * smooth(p.r * 0.55, p.r * 0.9, Math.hypot(x - p.x, z - p.z));
  h += FALLS_R.h * (1 - smooth(FALLS_R.r * 0.3, FALLS_R.r, Math.hypot(x - FALLS_R.x, z - FALLS_R.z)));
  h += FORT_R.h * (1 - smooth(FORT_R.r * 0.4, FORT_R.r, Math.hypot(x - FORT_R.x, z - FORT_R.z)));
  const lake = Math.hypot(x - (RIVER_R.x + 14), z - (RIVER_R.z + 4));
  h -= 2.4 * (1 - smooth(6, 20, lake));
  const e = Math.hypot(x - C.x, z - C.z);
  if (e > LAND_R_RADIUS - 20) h += 26 * Math.pow((e - LAND_R_RADIUS + 20) / 80, 2);          // a ring of high ground round the land
  return h;
}
