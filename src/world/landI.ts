import { LAND_I_CENTER as C } from './lands';

/**
 * The Land of I: the First World War (1914 to 1918). A muddy front line: two long zig-zag trenches with a field of craters and barbed wire
 * between them, a field hospital and the Allied camp, an airfield with biplanes, a tank park, a hill with a watchtower, a ruined village and
 * the enemy bunker of Baron Ironwing. Pure numbers (no THREE), so the tests can use them.
 */
export const LAND_I_RADIUS = 380;
const at = <T extends object = object>(dx: number, dz: number, r: number, extra?: T) => ({ x: C.x + dx, z: C.z + dz, r, ...(extra as T) });

export const CAMP_I = at(0, 48, 52);                     // the Allied camp: HQ bunker, tents, field hospital
export const AIRFIELD_I = at(125, 70, 46);                // biplanes
export const TANK_PARK_I = at(-120, 55, 40);              // tanks
export const HILL_I = at(135, -45, 46, { h: 15 });       // Hill 60 with a watchtower
export const VILLAGE_I = at(-135, -75, 55);              // the ruined village of Ivry
export const NO_MANS_LAND_I = at(0, -75, 70);            // craters, barbed wire, wrecks
export const FRONT_I = at(0, -155, 60);                  // the enemy trench
export const BUNKER_I = at(0, -260, 40, { h: 6 });       // Baron Ironwing's bunker
export const PORTAL_I = { x: C.x - 34, z: C.z + 66 };    // the glowing ring home

/** The two trench lines (zig-zag): ours near the camp, theirs on the far side of no-man's land. Each is a list of corner points. */
export const TRENCH_WIDTH = 2.6;
export const TRENCH_DEPTH = 2.4;
const zig = (z0: number, amp: number, from: number, to: number, steps: number) => {
  const out: { x: number; z: number }[] = [];
  for (let i = 0; i <= steps; i++) out.push({ x: C.x + from + (to - from) * i / steps, z: C.z + z0 + (i % 2 ? amp : -amp) });
  return out;
};
export const TRENCHES_I: { x: number; z: number }[][] = [zig(-8, 6, -230, 230, 24), zig(-150, 6, -230, 230, 24)];
/** The short walkways that join our front trench to our second trench. */
export const TRENCH_LINKS_I: { x: number; z: number }[][] = [-150, -60, 60, 150].map((dx) => [{ x: C.x + dx, z: C.z - 8 }, { x: C.x + dx, z: C.z + 22 }]);

const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
function segDist(px: number, pz: number, a: { x: number; z: number }, b: { x: number; z: number }): number {
  const dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz;
  const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - a.x) * dx + (pz - a.z) * dz) / l2));
  return Math.hypot(px - (a.x + dx * t), pz - (a.z + dz * t));
}
/** Distance from a point to the nearest trench. */
export function trenchDistance(x: number, z: number): number {
  let best = Infinity;
  for (const line of [...TRENCHES_I, ...TRENCH_LINKS_I]) for (let i = 0; i + 1 < line.length; i++) best = Math.min(best, segDist(x, z, line[i], line[i + 1]));
  return best;
}

/** Shell craters in no-man's land and around (x, z, radius, depth). Fixed numbers, same every time. */
export const CRATERS_I: { x: number; z: number; r: number; d: number }[] = (() => {
  const out: { x: number; z: number; r: number; d: number }[] = [];
  for (let i = 0; i < 46; i++) {
    const a = i * 2.399, rr = 25 + ((i * 37) % 130);
    const x = C.x + Math.cos(a) * rr * 1.5, z = C.z - 80 + Math.sin(a) * rr * 0.9;
    if (trenchDistance(x, z) < 12 || Math.hypot(x - BUNKER_I.x, z - BUNKER_I.z) < 50) continue;
    out.push({ x, z, r: 5 + (i % 4) * 1.8, d: 1.1 + (i % 3) * 0.5 });
  }
  return out;
})();

/** Ground height in the Land of I: gentle ploughed ridges, craters, the trenches, Hill 60 and the bunker mound. */
export function heightI(x: number, z: number): number {
  let h = Math.sin(x * 0.03) * Math.cos(z * 0.027) * 0.7 + Math.sin(x * 0.011 + z * 0.014) * 0.9;
  for (const p of [CAMP_I, AIRFIELD_I, TANK_PARK_I, VILLAGE_I, BUNKER_I]) h *= smooth(p.r * 0.55, p.r * 0.9, Math.hypot(x - p.x, z - p.z));   // flat ground to build on
  h += HILL_I.h * (1 - smooth(HILL_I.r * 0.3, HILL_I.r, Math.hypot(x - HILL_I.x, z - HILL_I.z)));
  h += BUNKER_I.h * (1 - smooth(BUNKER_I.r * 0.4, BUNKER_I.r, Math.hypot(x - BUNKER_I.x, z - BUNKER_I.z)));
  if (Math.hypot(x - C.x, z - C.z) < LAND_I_RADIUS + 20) {
    for (const k of CRATERS_I) {
      const d = Math.hypot(x - k.x, z - k.z);
      if (d < k.r * 1.4) h -= k.d * (d < k.r ? 1 - smooth(0, k.r, d) : 0);
    }
    const td = trenchDistance(x, z);
    if (td < TRENCH_WIDTH + 2) h -= TRENCH_DEPTH * (1 - smooth(TRENCH_WIDTH * 0.5, TRENCH_WIDTH + 2, td));
  }
  return h;
}
