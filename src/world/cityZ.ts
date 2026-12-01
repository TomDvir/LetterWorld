import { LAND_Z_CENTER as C, GATE_Z } from './lands';
import { CITY_HALL, CONTROL_ROOM, FACTORIES, PARK, STATION, TOWER_PLAZA } from './terrain';
import { Rng } from '../core/rng';

/**
 * Where the city of the Land of Z puts its things (pure numbers, no graphics, so it can be tested).
 * The streets form a grid: street centres at C + 36 k. Blocks sit between the streets.
 */
export const PITCH = 36;          // distance between two street centres
export const SIDEWALK = 30;       // a block's paved square (so streets are 6 m wide)
export const CITY_RADIUS = 300;   // blocks are placed only where the ground is flat

export const FOUNTAIN = { x: C.x, z: C.z + 38 };
export const HALL_BUILDING = { x: C.x, z: C.z - 32, w: 46, d: 22, h: 20 };
export const Z_MART = { x: C.x + 44, z: C.z + 30 };
export const ROBOT_LAB = { x: C.x - 44, z: C.z + 30 };
export const GANTRY_X = GATE_Z.x + 40;                  // the "Welcome" arch over the street

export interface Block { x: number; z: number; kind: 'box' | 'tier' | 'round'; w: number; d: number; h: number; tint: number; neon: number; antenna: boolean }

export const WINDOW_TINTS = [0xffffff, 0xbfd8ff, 0xffd9bd, 0xc8f0da, 0xe3ccff];
const NEONS = [0, 0, 0x2fe0ff, 0xff4fd8, 0xffe14a];

const features = [
  { ...CITY_HALL }, { ...TOWER_PLAZA }, ...FACTORIES, { ...PARK }, { ...STATION },
  { x: CONTROL_ROOM.x, z: CONTROL_ROOM.z, r: 16 }, { x: GATE_Z.x, z: GATE_Z.z, r: 22 },
];

/** Does the paved square of a block at (cx, cz) touch a special place? */
function touchesFeature(cx: number, cz: number): boolean {
  const h = SIDEWALK / 2 + 1.5;
  for (const f of features) {
    const nx = Math.max(cx - h, Math.min(f.x, cx + h)), nz = Math.max(cz - h, Math.min(f.z, cz + h));
    if (Math.hypot(f.x - nx, f.z - nz) < f.r + 1) return true;
  }
  return false;
}

let cache: Block[] | null = null;
/** All skyscraper blocks of the city: the same every time. */
export function cityBlocks(): Block[] {
  if (cache) return cache;
  const rng = new Rng(2026);
  const out: Block[] = [];
  for (let i = -9; i <= 8; i++) for (let j = -9; j <= 8; j++) {
    const x = C.x + PITCH / 2 + i * PITCH, z = C.z + PITCH / 2 + j * PITCH;
    if (Math.hypot(x - C.x, z - C.z) > CITY_RADIUS) continue;
    if (touchesFeature(x, z)) continue;
    const r = rng.next();
    const kind: Block['kind'] = r < 0.55 ? 'box' : r < 0.8 ? 'tier' : 'round';
    out.push({
      x, z, kind, w: rng.int(17, 22), d: rng.int(17, 22), h: rng.int(18, 70),
      tint: WINDOW_TINTS[rng.int(0, WINDOW_TINTS.length - 1)], neon: NEONS[rng.int(0, NEONS.length - 1)], antenna: rng.next() < 0.3,
    });
  }
  cache = out;
  return out;
}

/** The way a factory faces: toward City Hall. */
export function factoryFront(i: number): { x: number; z: number } {
  const f = FACTORIES[i];
  const dx = CITY_HALL.x - f.x, dz = CITY_HALL.z - f.z, d = Math.hypot(dx, dz);
  return { x: dx / d, z: dz / d };
}
/** The big reset button of each factory stands in its front yard. */
export function factoryButton(i: number): { x: number; z: number } {
  const f = FACTORIES[i], n = factoryFront(i);
  return { x: f.x + n.x * 16, z: f.z + n.z * 16 };
}

/** Streets where little cars drive (never the main street from the gate, which the hero walks). */
export const CAR_LANES = [
  { axis: 'z' as const, fixed: C.x + 72, from: C.z - 110, to: C.z + 40 },
  { axis: 'z' as const, fixed: C.x - 72, from: C.z - 100, to: C.z - 10 },
  { axis: 'x' as const, fixed: C.z - 72, from: C.x - 110, to: C.x + 100 },
];
