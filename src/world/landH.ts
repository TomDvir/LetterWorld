import { LAND_H_CENTER as C } from './lands';

/**
 * The Land of H: a Hawaiian-style island long ago (about 1700, before the big ships came). Hula Village with grass huts, Surf Beach, the blue Lagoon
 * with a waterfall, a palm jungle, Tiki Hill with its stone temple platform, the black Lava Trail, the Lava Gate, and the Volcano where Hakoa the lava giant lives.
 * Pure numbers (no THREE), so the tests can use them.
 */
export const LAND_H_RADIUS = 340;
const at = <T extends object = object>(dx: number, dz: number, r: number, extra?: T) => ({ x: C.x + dx, z: C.z + dz, r, ...(extra as T) });

export const VILLAGE_H = at(0, 48, 52);                  // Hula Village: grass huts, the market, the big tiki, the fire pit
export const BEACH_H = at(-135, 70, 50);                 // Surf Beach: sand, surfboards, palm trees, the sea
export const LAGOON_H = at(125, 70, 46);                 // the Lagoon: a blue pool, a canoe, a waterfall
export const TIKI_H = at(135, -45, 46, { h: 12 });       // Tiki Hill: the stone temple platform and the tikis
export const JUNGLE_H = at(-135, -75, 55);               // the palm jungle with big red flowers
export const TRAIL_H = at(0, -75, 70);                   // the Lava Trail: black rock and little fires
export const GATE_H = at(0, -155, 60);                   // the Lava Gate: a black stone arch
export const VOLCANO_H = at(0, -260, 40, { h: 6 });      // the Volcano and the lava cave of Hakoa
export const PORTAL_H = { x: C.x - 34, z: C.z + 66 };    // the glowing ring home

const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const SEA_H = -1.5;                                // the sea level: the island's edge dips under it

/** Ground height in the Land of H: gentle hills, flat under the places, Tiki Hill, the volcano foot, and the beach edge that slopes down into the sea. */
export function heightH(x: number, z: number): number {
  let h = Math.sin(x * 0.026) * Math.cos(z * 0.022) * 1.2 + Math.sin(x * 0.011 + z * 0.015) * 1.5 + 1.2;
  for (const p of [VILLAGE_H, BEACH_H, LAGOON_H, JUNGLE_H, GATE_H, VOLCANO_H]) h = 1.2 + (h - 1.2) * smooth(p.r * 0.55, p.r * 0.9, Math.hypot(x - p.x, z - p.z));
  h += TIKI_H.h * (1 - smooth(TIKI_H.r * 0.3, TIKI_H.r, Math.hypot(x - TIKI_H.x, z - TIKI_H.z)));
  h += VOLCANO_H.h * (1 - smooth(VOLCANO_H.r * 0.4, VOLCANO_H.r, Math.hypot(x - VOLCANO_H.x, z - VOLCANO_H.z)));
  const lag = Math.hypot(x - (LAGOON_H.x + 14), z - (LAGOON_H.z + 4));                       // the lagoon is a shallow dip with water on top
  h -= 2.4 * (1 - smooth(6, 20, lag));
  const e = Math.hypot(x - C.x, z - C.z);
  if (e > LAND_H_RADIUS - 60) h -= 4 * smooth(LAND_H_RADIUS - 60, LAND_H_RADIUS + 60, e);   // the beach slopes into the sea
  if (e > LAND_H_RADIUS + 60) h += 22 * Math.pow((e - LAND_H_RADIUS - 60) / 40, 2);        // far out, a ring of high cliffs (an invisible wall for the eyes)
  return h;
}
