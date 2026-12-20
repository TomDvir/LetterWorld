import { LAND_K_CENTER as C } from './lands';

/**
 * The Land of K: a kingdom of knights in the Middle Ages (about 1300). Kingsbridge Town with its market and the royal banner, the Jousting Field,
 * the King's Lake with a stone bridge and a mill, Watchtower Hill with its tall tower, the Knight's Forest, the King's Road, the Castle Gate
 * with its drawbridge, and the big Castle where Kragor the Black Knight lives.
 * Pure numbers (no THREE), so the tests can use them.
 */
export const LAND_K_RADIUS = 340;
const at = <T extends object = object>(dx: number, dz: number, r: number, extra?: T) => ({ x: C.x + dx, z: C.z + dz, r, ...(extra as T) });

export const TOWN_K = at(0, 48, 52);                     // Kingsbridge Town: houses, the market, the well and the royal banner
export const JOUST_K = at(-135, 70, 50);                 // the Jousting Field: a long lane, tents and stands
export const LAKE_K = at(125, 70, 46);                   // the King's Lake: a pond, a stone bridge, a mill and a fishing pier
export const WATCH_K = at(135, -45, 46, { h: 12 });      // Watchtower Hill: a tall stone tower with a beacon
export const FOREST_K = at(-135, -75, 55);               // the Knight's Forest: oaks and pines, a forge in a clearing
export const ROAD_K = at(0, -75, 70);                    // the King's Road: banners and farm fields
export const GATE_K = at(0, -155, 60);                   // the Castle Gate: walls, towers, a drawbridge
export const CASTLE_K = at(0, -260, 40, { h: 6 });       // the Castle and the keep of Kragor
export const PORTAL_K = { x: C.x - 34, z: C.z + 66 };    // the glowing ring home

const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Ground height in the Land of K: gentle green hills, flat under the places, Watchtower Hill, the castle mound, a dip for the lake, and a ring of high hills at the edge. */
export function heightK(x: number, z: number): number {
  let h = Math.sin(x * 0.027) * Math.cos(z * 0.021) * 1.4 + Math.sin(x * 0.012 + z * 0.016) * 1.6 + 1.2;
  for (const p of [TOWN_K, JOUST_K, LAKE_K, FOREST_K, GATE_K, CASTLE_K]) h = 1.2 + (h - 1.2) * smooth(p.r * 0.55, p.r * 0.9, Math.hypot(x - p.x, z - p.z));
  h += WATCH_K.h * (1 - smooth(WATCH_K.r * 0.3, WATCH_K.r, Math.hypot(x - WATCH_K.x, z - WATCH_K.z)));
  h += CASTLE_K.h * (1 - smooth(CASTLE_K.r * 0.4, CASTLE_K.r, Math.hypot(x - CASTLE_K.x, z - CASTLE_K.z)));
  const lake = Math.hypot(x - (LAKE_K.x + 14), z - (LAKE_K.z + 4));                          // the lake is a shallow dip with water on top
  h -= 2.4 * (1 - smooth(6, 20, lake));
  const e = Math.hypot(x - C.x, z - C.z);
  if (e > LAND_K_RADIUS - 20) h += 26 * Math.pow((e - LAND_K_RADIUS + 20) / 80, 2);          // a ring of high green hills around the kingdom
  return h;
}
