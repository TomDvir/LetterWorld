import { LAND_L_CENTER as C } from './lands';

/**
 * The Land of L: lost Atlantis, a city under the sea long ago. Lumina City with marble domes and a fountain, the Coral Gardens, the Pearl Lagoon with bubble columns, Temple Hill, the Kelp Forest, the white Sunken Road, the Trident Gate and Lorcan's Palace.
 * Pure numbers (no THREE), so the tests can use them.
 */
export const LAND_L_RADIUS = 340;
const at = <T extends object = object>(dx: number, dz: number, r: number, extra?: T) => ({ x: C.x + dx, z: C.z + dz, r, ...(extra as T) });

export const TOWN_L = at(0, 48, 52);
export const CORAL_L = at(-135, 70, 50);
export const LAGOON_L = at(125, 70, 46);
export const TEMPLE_L = at(135, -45, 46, { h: 12 });
export const KELP_L = at(-135, -75, 55);
export const ROAD_L = at(0, -75, 70);
export const GATE_L = at(0, -155, 60);
export const PALACE_L = at(0, -260, 40, { h: 6 });
export const PORTAL_L = { x: C.x - 34, z: C.z + 66 };    // the glowing ring home

const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Ground height in the Land of L: a smooth sea floor with gentle dunes, flat under the places, Temple Hill, the palace mound, a dip for the lagoon and a ring of high rock at the edge. */
export function heightL(x: number, z: number): number {
  let h = Math.sin(x * 0.027) * Math.cos(z * 0.021) * 1.2 + Math.sin(x * 0.012 + z * 0.016) * 1.6 + 1.2;
  for (const p of [TOWN_L, CORAL_L, LAGOON_L, KELP_L, GATE_L, PALACE_L]) h = 1.2 + (h - 1.2) * smooth(p.r * 0.55, p.r * 0.9, Math.hypot(x - p.x, z - p.z));
  h += TEMPLE_L.h * (1 - smooth(TEMPLE_L.r * 0.3, TEMPLE_L.r, Math.hypot(x - TEMPLE_L.x, z - TEMPLE_L.z)));
  h += PALACE_L.h * (1 - smooth(PALACE_L.r * 0.4, PALACE_L.r, Math.hypot(x - PALACE_L.x, z - PALACE_L.z)));
  const lake = Math.hypot(x - (LAGOON_L.x + 14), z - (LAGOON_L.z + 4));
  h -= 2.4 * (1 - smooth(6, 20, lake));
  const e = Math.hypot(x - C.x, z - C.z);
  if (e > LAND_L_RADIUS - 20) h += 26 * Math.pow((e - LAND_L_RADIUS + 20) / 80, 2);          // a ring of high ground round the land
  return h;
}
