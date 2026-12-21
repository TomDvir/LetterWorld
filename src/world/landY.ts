import { LAND_Y_CENTER as C } from './lands';

/**
 * The Land of Y: the yeti mountains. Yakton Village of stone and timber houses with prayer flags, Yak Pasture, Yonder Lake, Yodel Peak with its monastery, Yarrow Valley, Yonder Pass, the Yew Gate and Yarok's Ice Den.
 * Pure numbers (no THREE), so the tests can use them.
 */
export const LAND_Y_RADIUS = 340;
const at = <T extends object = object>(dx: number, dz: number, r: number, extra?: T) => ({ x: C.x + dx, z: C.z + dz, r, ...(extra as T) });

export const TOWN_Y = at(0, 48, 52);
export const PASTURE_Y = at(-135, 70, 50);
export const LAKE_Y = at(125, 70, 46);
export const PEAK_Y = at(135, -45, 46, { h: 12 });
export const VALLEY_Y = at(-135, -75, 55);
export const ROAD_Y = at(0, -75, 70);
export const GATE_Y = at(0, -155, 60);
export const DEN_Y = at(0, -260, 40, { h: 6 });
export const PORTAL_Y = { x: C.x - 34, z: C.z + 66 };    // the glowing ring home

const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Ground height in the Land of Y: high mountain meadows, flat under the places, Yodel Peak, the Den mound, a dip for Yonder Lake and a ring of tall mountains at the edge. */
export function heightY(x: number, z: number): number {
  let h = Math.sin(x * 0.027) * Math.cos(z * 0.021) * 2.4 + Math.sin(x * 0.012 + z * 0.016) * 1.6 + 1.2;
  for (const p of [TOWN_Y, PASTURE_Y, LAKE_Y, VALLEY_Y, GATE_Y, DEN_Y]) h = 1.2 + (h - 1.2) * smooth(p.r * 0.55, p.r * 0.9, Math.hypot(x - p.x, z - p.z));
  h += PEAK_Y.h * (1 - smooth(PEAK_Y.r * 0.3, PEAK_Y.r, Math.hypot(x - PEAK_Y.x, z - PEAK_Y.z)));
  h += DEN_Y.h * (1 - smooth(DEN_Y.r * 0.4, DEN_Y.r, Math.hypot(x - DEN_Y.x, z - DEN_Y.z)));
  const lake = Math.hypot(x - (LAKE_Y.x + 14), z - (LAKE_Y.z + 4));
  h -= 2.4 * (1 - smooth(6, 20, lake));
  const e = Math.hypot(x - C.x, z - C.z);
  if (e > LAND_Y_RADIUS - 20) h += 26 * Math.pow((e - LAND_Y_RADIUS + 20) / 80, 2);          // a ring of high ground round the land
  return h;
}
