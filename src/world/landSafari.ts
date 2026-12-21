import { LAND_S_CENTER as C } from './lands';

/**
 * The Land of S: the golden savanna. Serengo Village of round mud huts, Sunset Plains, Salt Lake, Sunrise Rock, the Baobab Grove, the Safari Trail, the Spear Gate and Sabu's Kraal.
 * Pure numbers (no THREE), so the tests can use them.
 */
export const LAND_S_RADIUS = 340;
const at = <T extends object = object>(dx: number, dz: number, r: number, extra?: T) => ({ x: C.x + dx, z: C.z + dz, r, ...(extra as T) });

export const TOWN_S = at(0, 48, 52);
export const PLAINS_S = at(-135, 70, 50);
export const LAKE_S = at(125, 70, 46);
export const ROCK_S = at(135, -45, 46, { h: 12 });
export const BAOBAB_S = at(-135, -75, 55);
export const ROAD_S = at(0, -75, 70);
export const GATE_S = at(0, -155, 60);
export const KRAAL_S = at(0, -260, 40, { h: 6 });
export const PORTAL_S = { x: C.x - 34, z: C.z + 66 };    // the glowing ring home

const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Ground height in the Land of S: long, soft, golden hills, flat under the places, Sunrise Rock, the Kraal mound, a dip for Salt Lake and a ring of high ground at the edge. */
export function heightS(x: number, z: number): number {
  let h = Math.sin(x * 0.027) * Math.cos(z * 0.021) * 2.0 + Math.sin(x * 0.012 + z * 0.016) * 1.6 + 1.2;
  for (const p of [TOWN_S, PLAINS_S, LAKE_S, BAOBAB_S, GATE_S, KRAAL_S]) h = 1.2 + (h - 1.2) * smooth(p.r * 0.55, p.r * 0.9, Math.hypot(x - p.x, z - p.z));
  h += ROCK_S.h * (1 - smooth(ROCK_S.r * 0.3, ROCK_S.r, Math.hypot(x - ROCK_S.x, z - ROCK_S.z)));
  h += KRAAL_S.h * (1 - smooth(KRAAL_S.r * 0.4, KRAAL_S.r, Math.hypot(x - KRAAL_S.x, z - KRAAL_S.z)));
  const lake = Math.hypot(x - (LAKE_S.x + 14), z - (LAKE_S.z + 4));
  h -= 2.4 * (1 - smooth(6, 20, lake));
  const e = Math.hypot(x - C.x, z - C.z);
  if (e > LAND_S_RADIUS - 20) h += 26 * Math.pow((e - LAND_S_RADIUS + 20) / 80, 2);          // a ring of high ground round the land
  return h;
}
