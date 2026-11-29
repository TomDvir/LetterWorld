/** The shape of the Land of A. Pure functions (no graphics), so they can be tested. x = east, z = south. */
export const WORLD_RADIUS = 285; // invisible wall

export const VILLAGE = { x: 0, z: 0 };
export const FOREST = { x: 125, z: 15, r: 80 };
export const CAVE_MOUND = { x: -45, z: 160, r: 30, h: 9 };
export const VOLCANO = { x: 40, z: -200, r: 80, h: 48, craterR: 14 };
export const ARENA = { x: -165, z: -40, r: 38 };
export const MEADOW = { x: 80, z: 80, r: 16 }; // an empty clearing

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
export const smooth = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const dist = (x: number, z: number, p: { x: number; z: number }) => Math.hypot(x - p.x, z - p.z);

function rolling(x: number, z: number) {
  return 1.4 * Math.sin(x * 0.021 + 1) * Math.cos(z * 0.017) + 0.7 * Math.sin(x * 0.05 + z * 0.043) + 0.5 * Math.cos(x * 0.09 - z * 0.07);
}

/** Height of the volcano at distance r from its centre. */
export function volcanoHeight(r: number): number {
  const v = VOLCANO;
  if (r >= v.r) return 0;
  const rimH = v.h * Math.pow((v.r - v.craterR) / v.r, 1.2);
  if (r < v.craterR) return rimH - (v.craterR - r) * 0.6; // crater bowl
  return v.h * Math.pow((v.r - r) / v.r, 1.2);
}

export function heightAt(x: number, z: number): number {
  let h = rolling(x, z);
  h *= smooth(28, 58, dist(x, z, VILLAGE));        // flat village
  h *= smooth(ARENA.r, ARENA.r + 22, dist(x, z, ARENA)); // flat T-Rex arena
  h *= smooth(MEADOW.r - 4, MEADOW.r + 10, dist(x, z, MEADOW)); // flat meadow
  const dc = dist(x, z, CAVE_MOUND);
  if (dc < CAVE_MOUND.r) h += CAVE_MOUND.h * (1 - smooth(0, CAVE_MOUND.r, dc));
  h += volcanoHeight(dist(x, z, VOLCANO));
  const e = Math.hypot(x, z);
  if (e > 250) h += 24 * Math.pow((e - 250) / 35, 2); // mountain wall at the edge
  return h;
}

/** Keep a point inside the valley. */
export function clampToWorld(x: number, z: number): [number, number] {
  const d = Math.hypot(x, z);
  if (d <= WORLD_RADIUS) return [x, z];
  const k = WORLD_RADIUS / d;
  return [x * k, z * k];
}
