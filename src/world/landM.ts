import { LAND_M_CENTER as C } from './lands';

/**
 * The Land of M: a moon base in the far future (about 2300). Meridian Base with glass domes and a rocket pad, the Crater Fields, the Solar Farm, Radar Hill, the Mining Quarry, Rover Road, the Airlock Gate and Mauler's Fortress.
 * Pure numbers (no THREE), so the tests can use them.
 */
export const LAND_M_RADIUS = 340;
const at = <T extends object = object>(dx: number, dz: number, r: number, extra?: T) => ({ x: C.x + dx, z: C.z + dz, r, ...(extra as T) });

export const TOWN_M = at(0, 48, 52);
export const CRATERS_M = at(-135, 70, 50);
export const SOLAR_M = at(125, 70, 46);
export const RADAR_M = at(135, -45, 46, { h: 12 });
export const QUARRY_M = at(-135, -75, 55);
export const ROAD_M = at(0, -75, 70);
export const GATE_M = at(0, -155, 60);
export const FORTRESS_M = at(0, -260, 40, { h: 6 });
export const PORTAL_M = { x: C.x - 34, z: C.z + 66 };    // the glowing ring home

const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Ground height in the Land of M: gentle grey dunes, flat under the places, Radar Hill, the fortress mound, a dip for the solar crater and a ring of high ground at the edge. */
export function heightM(x: number, z: number): number {
  let h = Math.sin(x * 0.027) * Math.cos(z * 0.021) * 1.3 + Math.sin(x * 0.012 + z * 0.016) * 1.6 + 1.2;
  for (const p of [TOWN_M, CRATERS_M, SOLAR_M, QUARRY_M, GATE_M, FORTRESS_M]) h = 1.2 + (h - 1.2) * smooth(p.r * 0.55, p.r * 0.9, Math.hypot(x - p.x, z - p.z));
  h += RADAR_M.h * (1 - smooth(RADAR_M.r * 0.3, RADAR_M.r, Math.hypot(x - RADAR_M.x, z - RADAR_M.z)));
  h += FORTRESS_M.h * (1 - smooth(FORTRESS_M.r * 0.4, FORTRESS_M.r, Math.hypot(x - FORTRESS_M.x, z - FORTRESS_M.z)));
  const lake = Math.hypot(x - (SOLAR_M.x + 14), z - (SOLAR_M.z + 4));
  h -= 2.4 * (1 - smooth(6, 20, lake));
  const e = Math.hypot(x - C.x, z - C.z);
  if (e > LAND_M_RADIUS - 20) h += 26 * Math.pow((e - LAND_M_RADIUS + 20) / 80, 2);          // a ring of high ground round the land
  return h;
}
