import { LAND_S_CENTER as C } from './lands';

/** Soft cloud hills you can climb in the Sky Realm. */
export const SKY_HILLS = [
  { x: C.x - 130, z: C.z - 90, r: 38, h: 14 }, { x: C.x + 140, z: C.z - 60, r: 44, h: 18 }, { x: C.x + 60, z: C.z + 150, r: 40, h: 12 },
  { x: C.x - 120, z: C.z + 120, r: 34, h: 16 }, { x: C.x + 10, z: C.z - 180, r: 46, h: 22 }, { x: C.x - 210, z: C.z + 10, r: 30, h: 10 },
];
export const SKY_RADIUS = 330;
const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Ground height in the Sky Realm: flat clouds with a few big soft hills and a little roll. */
export function skyHeight(x: number, z: number): number {
  let h = Math.sin(x * 0.045) * Math.cos(z * 0.04) * 0.8;
  for (const k of SKY_HILLS) h += k.h * (1 - smooth(k.r * 0.35, k.r, Math.hypot(x - k.x, z - k.z)));
  const d = Math.hypot(x - C.x, z - C.z);
  h *= smooth(14, 28, d);                                 // flat in the middle, under the temple
  return h;
}
