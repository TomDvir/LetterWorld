import { LAND_V_CENTER as C } from './lands';

/**
 * The Land of V: the viking north. Vallen Village of longhouses, Valley Farm, Viking Fjord, Vigil Hill, Valkyrie Forest, the Vorn Road, the Valknut Gate and Valdor's Great Hall.
 * Pure numbers (no THREE), so the tests can use them.
 */
export const LAND_V_RADIUS = 340;
const at = <T extends object = object>(dx: number, dz: number, r: number, extra?: T) => ({ x: C.x + dx, z: C.z + dz, r, ...(extra as T) });

export const TOWN_V = at(0, 48, 52);
export const FARM_V = at(-135, 70, 50);
export const FJORD_V = at(125, 70, 46);
export const HILL_V = at(135, -45, 46, { h: 12 });
export const FOREST_V = at(-135, -75, 55);
export const ROAD_V = at(0, -75, 70);
export const GATE_V = at(0, -155, 60);
export const HALL_V = at(0, -260, 40, { h: 6 });
export const PORTAL_V = { x: C.x - 34, z: C.z + 66 };    // the glowing ring home

const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Ground height in the Land of V: rolling green hills and rock, flat under the places, Vigil Hill, the Hall mound, a dip for the fjord and a ring of high cliffs at the edge. */
export function heightV(x: number, z: number): number {
  let h = Math.sin(x * 0.027) * Math.cos(z * 0.021) * 2.0 + Math.sin(x * 0.012 + z * 0.016) * 1.6 + 1.2;
  for (const p of [TOWN_V, FARM_V, FJORD_V, FOREST_V, GATE_V, HALL_V]) h = 1.2 + (h - 1.2) * smooth(p.r * 0.55, p.r * 0.9, Math.hypot(x - p.x, z - p.z));
  h += HILL_V.h * (1 - smooth(HILL_V.r * 0.3, HILL_V.r, Math.hypot(x - HILL_V.x, z - HILL_V.z)));
  h += HALL_V.h * (1 - smooth(HALL_V.r * 0.4, HALL_V.r, Math.hypot(x - HALL_V.x, z - HALL_V.z)));
  const lake = Math.hypot(x - (FJORD_V.x + 14), z - (FJORD_V.z + 4));
  h -= 2.4 * (1 - smooth(6, 20, lake));
  const e = Math.hypot(x - C.x, z - C.z);
  if (e > LAND_V_RADIUS - 20) h += 26 * Math.pow((e - LAND_V_RADIUS + 20) / 80, 2);          // a ring of high ground round the land
  return h;
}
