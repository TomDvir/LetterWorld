import { LAND_C_CENTER, LAND_C_RADIUS, GATE_C, landAt } from './lands';

/** The shape of the lands. Pure functions (no graphics), so they can be tested. x = east, z = south. */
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

// ----- Land of C (Roman town) -----
export const FORUM = { x: LAND_C_CENTER.x, z: LAND_C_CENTER.z, r: 55 };
export const COLOSSEUM = { x: LAND_C_CENTER.x, z: LAND_C_CENTER.z - 130, r: 45 };
export const BANDIT_CAMP = { x: LAND_C_CENTER.x + 150, z: LAND_C_CENTER.z + 120, r: 26 };
export const WOLF_HILLS = { x: LAND_C_CENTER.x - 170, z: LAND_C_CENTER.z + 100, r: 100 };

function rollingC(x: number, z: number) {
  const lx = x - LAND_C_CENTER.x, lz = z - LAND_C_CENTER.z;
  return 3.0 * Math.sin(lx * 0.012 + 0.5) * Math.cos(lz * 0.010) + 1.6 * Math.sin(lx * 0.03 + lz * 0.026) + 0.8 * Math.cos(lx * 0.06 - lz * 0.045);
}

function heightC(x: number, z: number): number {
  let h = rollingC(x, z);
  h *= smooth(FORUM.r, FORUM.r + 40, dist(x, z, FORUM));                    // flat forum and town centre
  h *= smooth(COLOSSEUM.r + 4, COLOSSEUM.r + 40, dist(x, z, COLOSSEUM));    // flat Colosseum ground
  h *= smooth(BANDIT_CAMP.r, BANDIT_CAMP.r + 24, dist(x, z, BANDIT_CAMP));  // flat bandit camp
  h *= smooth(14, 40, dist(x, z, GATE_C));                                   // flat in front of the gate
  const e = Math.hypot(x - LAND_C_CENTER.x, z - LAND_C_CENTER.z);
  if (e > 235) h += 30 * Math.pow((e - 235) / 30, 2);                        // mountain wall at the edge
  return h;
}

export function heightAt(x: number, z: number): number {
  if (landAt(x, z) === 'C') return heightC(x, z);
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
  const c = landAt(x, z) === 'C' ? LAND_C_CENTER : { x: 0, z: 0 };
  const radius = landAt(x, z) === 'C' ? LAND_C_RADIUS : WORLD_RADIUS;
  const dx = x - c.x, dz = z - c.z;
  const d = Math.hypot(dx, dz);
  if (d <= radius) return [x, z];
  const k = radius / d;
  return [c.x + dx * k, c.z + dz * k];
}
