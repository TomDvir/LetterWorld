/** The pirate islands on the long voyage between the Land of E and the Land of P: small islands with a camp, a quest and a monster nearby. */
import { LAND_E_CENTER } from './lands';

export interface Islet { id: string; name: string; x: number; z: number; r: number }
const E = LAND_E_CENTER;
export const PIRATE_ISLETS: Islet[] = [
  { id: 'skull', name: 'Skull Rock', x: E.x + 292, z: 730, r: 40 },
  { id: 'serpent', name: 'Serpent Isle', x: E.x - 292, z: 1030, r: 40 },
  { id: 'kraken', name: 'Kraken Reef', x: E.x + 292, z: 1340, r: 40 },
];
const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Ground height of the islets (the sea is -3.2 here); a dome of sand and grass. */
export function isletHeight(x: number, z: number): number {
  let best = -3.2;
  for (const i of PIRATE_ISLETS) {
    const d = Math.hypot(x - i.x, z - i.z);
    if (d > i.r + 20) continue;
    const h = -3.2 + (3.2 + 2.8) * (1 - sm(i.r * 0.55, i.r * 1.25, d));
    if (h > best) best = h;
  }
  return best;
}
/** The islet a point stands on (within its walkable ground), if any. */
export function isletAt(x: number, z: number, pad = 0): Islet | null {
  for (const i of PIRATE_ISLETS) if (Math.hypot(x - i.x, z - i.z) <= i.r + pad) return i;
  return null;
}
