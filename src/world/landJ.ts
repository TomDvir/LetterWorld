import { LAND_J_CENTER as C } from './lands';

/**
 * The Land of J: Japan long ago (about 1600, the time of the samurai and the shoguns). Jiro Village with its red gate, a dojo, a rice-paddy
 * valley with a red bridge, a bamboo forest, a hill with a temple and a pagoda, a road of cherry trees, the Castle Gate and the Shogun's castle.
 * Pure numbers (no THREE), so the tests can use them.
 */
export const LAND_J_RADIUS = 380;
const at = <T extends object = object>(dx: number, dz: number, r: number, extra?: T) => ({ x: C.x + dx, z: C.z + dz, r, ...(extra as T) });

export const VILLAGE_J = at(0, 48, 52);                  // Jiro Village: houses, the market, the torii gate, the well
export const DOJO_J = at(-120, 55, 40);                  // the dojo and its training yard
export const PADDY_J = at(125, 70, 46);                  // rice paddies, a pond and a red bridge
export const TEMPLE_J = at(135, -45, 46, { h: 14 });     // the temple hill with a pagoda
export const BAMBOO_J = at(-135, -75, 55);               // the bamboo forest
export const CHERRY_J = at(0, -75, 70);                  // the cherry road
export const GATE_J = at(0, -155, 60);                   // the Castle Gate: stone walls
export const CASTLE_J = at(0, -260, 40, { h: 6 });       // the Shogun's castle
export const PORTAL_J = { x: C.x - 34, z: C.z + 66 };    // the glowing ring home

const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Ground height in the Land of J: soft green hills, flat under the places, the temple hill and the castle mound. */
export function heightJ(x: number, z: number): number {
  let h = Math.sin(x * 0.028) * Math.cos(z * 0.024) * 1.1 + Math.sin(x * 0.012 + z * 0.016) * 1.4;
  for (const p of [VILLAGE_J, DOJO_J, PADDY_J, BAMBOO_J, GATE_J, CASTLE_J]) h *= smooth(p.r * 0.55, p.r * 0.9, Math.hypot(x - p.x, z - p.z));
  h += TEMPLE_J.h * (1 - smooth(TEMPLE_J.r * 0.3, TEMPLE_J.r, Math.hypot(x - TEMPLE_J.x, z - TEMPLE_J.z)));
  h += CASTLE_J.h * (1 - smooth(CASTLE_J.r * 0.4, CASTLE_J.r, Math.hypot(x - CASTLE_J.x, z - CASTLE_J.z)));
  const e = Math.hypot(x - C.x, z - C.z);
  if (e > LAND_J_RADIUS + 5) h += 22 * Math.pow((e - LAND_J_RADIUS - 5) / 40, 2);          // a ring of mountains at the edge
  return h;
}
