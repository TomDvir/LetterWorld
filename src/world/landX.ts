import { LAND_X_CENTER as C } from './lands';

/**
 * The Land of X: Area X, the alien base. Xeno Base of white domes, Xylo Fields of crystals, Xenon Lake of glowing goo, X-Ray Hill with radar dishes, the Crash Site, the X-Trail, the X-Gate and Xarg's Mothership.
 * Pure numbers (no THREE), so the tests can use them.
 */
export const LAND_X_RADIUS = 340;
const at = <T extends object = object>(dx: number, dz: number, r: number, extra?: T) => ({ x: C.x + dx, z: C.z + dz, r, ...(extra as T) });

export const TOWN_X = at(0, 48, 52);
export const FIELD_X = at(-135, 70, 50);
export const LAKE_X = at(125, 70, 46);
export const HILL_X = at(135, -45, 46, { h: 12 });
export const CRASH_X = at(-135, -75, 55);
export const ROAD_X = at(0, -75, 70);
export const GATE_X = at(0, -155, 60);
export const SHIP_X = at(0, -260, 40, { h: 6 });
export const PORTAL_X = { x: C.x - 34, z: C.z + 66 };    // the glowing ring home

const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Ground height in the Land of X: smooth rocky alien plains, flat under the places, X-Ray Hill, the Mothership mound, a dip for Xenon Lake and a ring of high ground at the edge. */
export function heightX(x: number, z: number): number {
  let h = Math.sin(x * 0.027) * Math.cos(z * 0.021) * 1.6 + Math.sin(x * 0.012 + z * 0.016) * 1.6 + 1.2;
  for (const p of [TOWN_X, FIELD_X, LAKE_X, CRASH_X, GATE_X, SHIP_X]) h = 1.2 + (h - 1.2) * smooth(p.r * 0.55, p.r * 0.9, Math.hypot(x - p.x, z - p.z));
  h += HILL_X.h * (1 - smooth(HILL_X.r * 0.3, HILL_X.r, Math.hypot(x - HILL_X.x, z - HILL_X.z)));
  h += SHIP_X.h * (1 - smooth(SHIP_X.r * 0.4, SHIP_X.r, Math.hypot(x - SHIP_X.x, z - SHIP_X.z)));
  const lake = Math.hypot(x - (LAKE_X.x + 14), z - (LAKE_X.z + 4));
  h -= 2.4 * (1 - smooth(6, 20, lake));
  const e = Math.hypot(x - C.x, z - C.z);
  if (e > LAND_X_RADIUS - 20) h += 26 * Math.pow((e - LAND_X_RADIUS + 20) / 80, 2);          // a ring of high ground round the land
  return h;
}
