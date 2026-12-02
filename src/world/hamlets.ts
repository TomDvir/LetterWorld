import { LAND_B_CENTER, LAND_C_CENTER, LAND_Z_CENTER, type LandId } from './lands';

/**
 * The second villages ("hamlets") of the lands, and the suburb houses of the city of Z.
 * Pure numbers (no graphics) so they can be tested. Every hamlet is a small flat clearing with houses round a middle.
 */
export type HouseStyle = 'cave' | 'bronze' | 'roman' | 'modern';
export interface Hamlet { id: string; land: LandId; name: string; x: number; z: number; r: number; style: HouseStyle; houses: number }

export const HAMLETS: Hamlet[] = [
  { id: 'a_camp_west', land: 'A', name: 'River Camp', x: -215, z: 150, r: 38, style: 'cave', houses: 9 },
  { id: 'a_camp_east', land: 'A', name: 'Sunrise Camp', x: 245, z: -125, r: 38, style: 'cave', houses: 8 },
  { id: 'b_farm_north', land: 'B', name: 'North Farm', x: LAND_B_CENTER.x - 135, z: LAND_B_CENTER.z - 195, r: 38, style: 'bronze', houses: 9 },
  { id: 'b_farm_south', land: 'B', name: 'South Farm', x: LAND_B_CENTER.x + 15, z: LAND_B_CENTER.z + 235, r: 38, style: 'bronze', houses: 8 },
  { id: 'c_hamlet_east', land: 'C', name: 'Villa Rustica', x: LAND_C_CENTER.x + 160, z: LAND_C_CENTER.z - 175, r: 40, style: 'roman', houses: 9 },
  { id: 'c_hamlet_south', land: 'C', name: 'Ostia Hamlet', x: LAND_C_CENTER.x - 40, z: LAND_C_CENTER.z + 240, r: 40, style: 'roman', houses: 9 },
];

/** Where the houses of a hamlet stand: a ring round the middle (the middle is a fire pit or a well). Always the same. */
export function hamletHouses(h: Hamlet): { x: number; z: number; yaw: number }[] {
  const out: { x: number; z: number; yaw: number }[] = [];
  const ring = h.r * 0.62;
  for (let i = 0; i < h.houses; i++) {
    const a = (i / h.houses) * Math.PI * 2 + 0.3;
    const x = h.x + Math.cos(a) * ring, z = h.z + Math.sin(a) * ring;
    out.push({ x, z, yaw: Math.atan2(h.x - x, h.z - z) });   // the door faces the middle
  }
  return out;
}

/** The suburb of the city of Z: small houses on two rings outside the skyscrapers. The gate side (west) stays free. */
export function suburbHouses(): { x: number; z: number; yaw: number; color: number; roof: number }[] {
  const out: { x: number; z: number; yaw: number; color: number; roof: number }[] = [];
  const colors = [0xf2d7b6, 0xcfe3f2, 0xe8c8d8, 0xd6ecd0, 0xf5e6a8, 0xe0d0f0];
  const roofs = [0xb5523b, 0x4a5a78, 0x6b4a3a, 0x3f6a4a];
  let n = 0;
  for (const [radius, count] of [[318, 56], [348, 62]] as const) {
    for (let i = 0; i < count; i++) {
      const a = ((i + (radius > 330 ? 0.5 : 0)) / count) * Math.PI * 2;
      const ang = Math.atan2(Math.sin(a), Math.cos(a));
      if (Math.abs(Math.abs(ang) - Math.PI) < 0.17) continue;                       // the street to the gate
      const x = LAND_Z_CENTER.x + Math.cos(a) * radius, z = LAND_Z_CENTER.z + Math.sin(a) * radius;
      out.push({ x, z, yaw: Math.atan2(LAND_Z_CENTER.x - x, LAND_Z_CENTER.z - z), color: colors[n % colors.length], roof: roofs[(n * 7) % roofs.length] });
      n++;
    }
  }
  return out;
}

/** Hamlets of one land. */
export const hamletsOf = (land: LandId) => HAMLETS.filter((h) => h.land === land);

/** Ponds: shallow hollows with water. The water surface is at `WATER_Y`; you can wade through them. */
export const WATER_Y = -0.25;
export const PONDS: { id: string; land: LandId; x: number; z: number; r: number }[] = [
  { id: 'a_pond', land: 'A', x: -95, z: -150, r: 18 },
  { id: 'b_pond', land: 'B', x: LAND_B_CENTER.x - 30, z: LAND_B_CENTER.z - 250, r: 18 },
  { id: 'c_pond', land: 'C', x: LAND_C_CENTER.x + 250, z: LAND_C_CENTER.z - 20, r: 18 },
];
