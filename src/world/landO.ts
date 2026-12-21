import { LAND_O_CENTER as C } from './lands';

/**
 * The Land of O: an autumn orchard land. Oakhaven Village with cottages and a market, the Apple Orchard, Otter Pond, Owl Hill, Oak Woods, the Harvest Road, the Orchard Gate and Orrin's Owl Tower.
 * Pure numbers (no THREE), so the tests can use them.
 */
export const LAND_O_RADIUS = 340;
const at = <T extends object = object>(dx: number, dz: number, r: number, extra?: T) => ({ x: C.x + dx, z: C.z + dz, r, ...(extra as T) });

export const TOWN_O = at(0, 48, 52);
export const ORCHARD_O = at(-135, 70, 50);
export const POND_O = at(125, 70, 46);
export const HILL_O = at(135, -45, 46, { h: 12 });
export const WOODS_O = at(-135, -75, 55);
export const ROAD_O = at(0, -75, 70);
export const GATE_O = at(0, -155, 60);
export const TOWER_O = at(0, -260, 40, { h: 6 });
export const PORTAL_O = { x: C.x - 34, z: C.z + 66 };    // the glowing ring home

const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Ground height in the Land of O: soft rolling golden hills, flat under the places, Owl Hill, the tower mound, a dip for Otter Pond and a ring of high ground at the edge. */
export function heightO(x: number, z: number): number {
  let h = Math.sin(x * 0.027) * Math.cos(z * 0.021) * 2.2 + Math.sin(x * 0.012 + z * 0.016) * 1.6 + 1.2;
  for (const p of [TOWN_O, ORCHARD_O, POND_O, WOODS_O, GATE_O, TOWER_O]) h = 1.2 + (h - 1.2) * smooth(p.r * 0.55, p.r * 0.9, Math.hypot(x - p.x, z - p.z));
  h += HILL_O.h * (1 - smooth(HILL_O.r * 0.3, HILL_O.r, Math.hypot(x - HILL_O.x, z - HILL_O.z)));
  h += TOWER_O.h * (1 - smooth(TOWER_O.r * 0.4, TOWER_O.r, Math.hypot(x - TOWER_O.x, z - TOWER_O.z)));
  const lake = Math.hypot(x - (POND_O.x + 14), z - (POND_O.z + 4));
  h -= 2.4 * (1 - smooth(6, 20, lake));
  const e = Math.hypot(x - C.x, z - C.z);
  if (e > LAND_O_RADIUS - 20) h += 26 * Math.pow((e - LAND_O_RADIUS + 20) / 80, 2);          // a ring of high ground round the land
  return h;
}
