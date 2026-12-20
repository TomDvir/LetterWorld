import { LAND_N_CENTER as C } from './lands';

/**
 * The Land of N: the far North, at the top of the world. Nordvik Village with igloos and timber halls, the Snow Fields, the Frozen Lake, Aurora Hill under the northern lights, the Pine Forest, the Sled Road, the Ice Gate and Norgul's Ice Palace.
 * Pure numbers (no THREE), so the tests can use them.
 */
export const LAND_N_RADIUS = 340;
const at = <T extends object = object>(dx: number, dz: number, r: number, extra?: T) => ({ x: C.x + dx, z: C.z + dz, r, ...(extra as T) });

export const TOWN_N = at(0, 48, 52);
export const SNOW_N = at(-135, 70, 50);
export const LAKE_N = at(125, 70, 46);
export const AURORA_N = at(135, -45, 46, { h: 12 });
export const PINES_N = at(-135, -75, 55);
export const SLED_N = at(0, -75, 70);
export const ICEGATE_N = at(0, -155, 60);
export const ICEPAL_N = at(0, -260, 40, { h: 6 });
export const PORTAL_N = { x: C.x - 34, z: C.z + 66 };    // the glowing ring home

const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Ground height in the Land of N: soft rolling snowdrifts, flat under the places, Aurora Hill, the palace mound, a dip for the frozen lake and a ring of high ground at the edge. */
export function heightN(x: number, z: number): number {
  let h = Math.sin(x * 0.027) * Math.cos(z * 0.021) * 1.6 + Math.sin(x * 0.012 + z * 0.016) * 1.6 + 1.2;
  for (const p of [TOWN_N, SNOW_N, LAKE_N, PINES_N, ICEGATE_N, ICEPAL_N]) h = 1.2 + (h - 1.2) * smooth(p.r * 0.55, p.r * 0.9, Math.hypot(x - p.x, z - p.z));
  h += AURORA_N.h * (1 - smooth(AURORA_N.r * 0.3, AURORA_N.r, Math.hypot(x - AURORA_N.x, z - AURORA_N.z)));
  h += ICEPAL_N.h * (1 - smooth(ICEPAL_N.r * 0.4, ICEPAL_N.r, Math.hypot(x - ICEPAL_N.x, z - ICEPAL_N.z)));
  const lake = Math.hypot(x - (LAKE_N.x + 14), z - (LAKE_N.z + 4));
  h -= 2.4 * (1 - smooth(6, 20, lake));
  const e = Math.hypot(x - C.x, z - C.z);
  if (e > LAND_N_RADIUS - 20) h += 26 * Math.pow((e - LAND_N_RADIUS + 20) / 80, 2);          // a ring of high ground round the land
  return h;
}
