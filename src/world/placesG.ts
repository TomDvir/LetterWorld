import { LAND_G_CENTER as GC } from './lands';

/** Where the dome buildings of Moon Base Gamma stand (the Land of G). Pure numbers, so it can be tested. */
export interface Dome { id: string; name: string; x: number; z: number; yaw: number; r: number; wall: number; trim: number }
/** The main street runs east-west along z = GC.z. Domes face the street (yaw 0 = door to the south, PI = door to the north). */
export const DOMES: Dome[] = [
  { id: 'cafe', name: 'Moon Cafe', x: GC.x - 50, z: GC.z - 19, yaw: 0, r: 8, wall: 0xdfe5f0, trim: 0xe0605a },
  { id: 'command', name: 'Command Dome', x: GC.x - 24, z: GC.z - 20, yaw: 0, r: 7, wall: 0xc8d8f0, trim: 0x4aa3ff },
  { id: 'control', name: 'Mission Control', x: GC.x + 4, z: GC.z - 20, yaw: 0, r: 7.5, wall: 0xe0f0d8, trim: 0x8fd04a },
  { id: 'hotel', name: 'Hotel Orbit', x: GC.x + 37, z: GC.z - 21, yaw: 0, r: 9, wall: 0xf4ead8, trim: 0x8a5ad9 },
  { id: 'shop', name: "Gwen's Shop", x: GC.x - 46, z: GC.z + 19, yaw: Math.PI, r: 7.5, wall: 0xf4ead8, trim: 0x8a5ad9 },
  { id: 'lab', name: 'Science Lab', x: GC.x - 21, z: GC.z + 19, yaw: Math.PI, r: 7, wall: 0xdfe5f0, trim: 0x3fd0c8 },
  { id: 'garage', name: 'Rover Garage', x: GC.x + 9, z: GC.z + 21, yaw: Math.PI, r: 8.5, wall: 0xd8d0c0, trim: 0xe8802a },
  { id: 'power', name: 'Power Plant', x: GC.x + 38, z: GC.z + 19, yaw: Math.PI, r: 7, wall: 0xc8c8d8, trim: 0xf2c230 },
];
export const DISH_G = { x: GC.x + 72, z: GC.z + 6 };                 // the big radio dish at the east end of town
export const FLAG_G = { x: GC.x + 1, z: GC.z + 3 };                 // the flag in the middle of the street
export const EARTH_G = { x: GC.x - 520, y: 260, z: GC.z - 330, r: 70 };   // the blue Earth, far away in the sky

/** The little round domes round the town: two loose rings, always the same. */
export function podSitesG(): { x: number; z: number; r: number }[] {
  const out: { x: number; z: number; r: number }[] = [];
  for (const [radius, n, phase] of [[88, 8, 0.35], [112, 11, 0.1]] as const) {
    for (let i = 0; i < n; i++) {
      const a = phase + (i / n) * Math.PI * 2;
      const x = GC.x + Math.cos(a) * radius, z = GC.z + Math.sin(a) * radius * 0.8;
      if (Math.abs(z - GC.z) < 22 && Math.abs(x - GC.x) < 100) continue;           // not in the street
      if (Math.hypot(x - (GC.x - 90), z - (GC.z + 115)) < 62) continue;             // not on the launch pad
      out.push({ x, z, r: 3.4 + (i % 3) * 0.5 });
    }
  }
  return out;
}
