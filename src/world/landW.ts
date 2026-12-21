import { LAND_W_CENTER as C } from './lands';

/**
 * The Land of W: the wizard realm. Wandmere Village of crooked towers, Whisper Garden, Wishing Lake, Wonder Hill with its star tower, Willow Wood, the Wand Road, the Warding Gate and Wyndrel's Tower.
 * Pure numbers (no THREE), so the tests can use them.
 */
export const LAND_W_RADIUS = 340;
const at = <T extends object = object>(dx: number, dz: number, r: number, extra?: T) => ({ x: C.x + dx, z: C.z + dz, r, ...(extra as T) });

export const TOWN_W = at(0, 48, 52);
export const GARDEN_W = at(-135, 70, 50);
export const LAKE_W = at(125, 70, 46);
export const HILL_W = at(135, -45, 46, { h: 12 });
export const WOOD_W = at(-135, -75, 55);
export const ROAD_W = at(0, -75, 70);
export const GATE_W = at(0, -155, 60);
export const TOWER_W = at(0, -260, 40, { h: 6 });
export const PORTAL_W = { x: C.x - 34, z: C.z + 66 };    // the glowing ring home

const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Ground height in the Land of W: gentle magical hills, flat under the places, Wonder Hill, the Tower mound, a dip for Wishing Lake and a ring of high ground at the edge. */
export function heightW(x: number, z: number): number {
  let h = Math.sin(x * 0.027) * Math.cos(z * 0.021) * 1.8 + Math.sin(x * 0.012 + z * 0.016) * 1.6 + 1.2;
  for (const p of [TOWN_W, GARDEN_W, LAKE_W, WOOD_W, GATE_W, TOWER_W]) h = 1.2 + (h - 1.2) * smooth(p.r * 0.55, p.r * 0.9, Math.hypot(x - p.x, z - p.z));
  h += HILL_W.h * (1 - smooth(HILL_W.r * 0.3, HILL_W.r, Math.hypot(x - HILL_W.x, z - HILL_W.z)));
  h += TOWER_W.h * (1 - smooth(TOWER_W.r * 0.4, TOWER_W.r, Math.hypot(x - TOWER_W.x, z - TOWER_W.z)));
  const lake = Math.hypot(x - (LAKE_W.x + 14), z - (LAKE_W.z + 4));
  h -= 2.4 * (1 - smooth(6, 20, lake));
  const e = Math.hypot(x - C.x, z - C.z);
  if (e > LAND_W_RADIUS - 20) h += 26 * Math.pow((e - LAND_W_RADIUS + 20) / 80, 2);          // a ring of high ground round the land
  return h;
}
