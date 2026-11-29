import { ARENA, CAVE_MOUND, FOREST, MEADOW, VILLAGE, VOLCANO } from './terrain';
import type { EnemyType } from '../combat/enemy';

export const CAMPFIRE = { x: 0, z: 0 };
/** Where the hero starts and wakes up after a defeat. */
export const WAKE_POINT = { x: 0, z: 4.5 };
/** A sealed stone gate at the east edge of the valley. The sign says "More lands soon!". */
export const GATE = { x: 238, z: 30 };
export const GATE_READ_RADIUS = 8;
export const SAFE_RADIUS = 34; // animals never chase the hero inside the village

export interface Zone { id: string; name: string; x: number; z: number; r: number }

/** Checked in order: the first zone that contains the point wins. */
export const ZONES: Zone[] = [
  { id: 'village', name: 'Tribe Village', x: VILLAGE.x, z: VILLAGE.z, r: SAFE_RADIUS },
  { id: 'arena', name: 'T-Rex Arena', x: ARENA.x, z: ARENA.z, r: ARENA.r + 8 },
  { id: 'volcano', name: 'Fire Mountain', x: VOLCANO.x, z: VOLCANO.z, r: VOLCANO.r },
  { id: 'cave', name: 'Cave Hills', x: CAVE_MOUND.x, z: CAVE_MOUND.z - 10, r: 55 },
  { id: 'forest', name: 'Fern Forest', x: FOREST.x, z: FOREST.z, r: FOREST.r },
  { id: 'valley', name: 'Dinosaur Valley', x: -160, z: -40, r: 90 },
  { id: 'meadow', name: 'Quiet Meadow', x: MEADOW.x, z: MEADOW.z, r: 40 },
];

export function zoneAt(x: number, z: number): Zone | null {
  for (const zn of ZONES) if (Math.hypot(x - zn.x, z - zn.z) <= zn.r) return zn;
  return null;
}
export const inSafeZone = (x: number, z: number) => Math.hypot(x - CAMPFIRE.x, z - CAMPFIRE.z) <= SAFE_RADIUS;

/** Places agents and quests refer to. */
export const PLACES = {
  chief: { x: -13, z: -9 },
  anka: { x: 14, z: -8 },
  alo: { x: 5, z: 8 },
  aba: { x: -45, z: 146 },
  spark: { x: VOLCANO.x, z: VOLCANO.z },
  arena: { x: ARENA.x, z: ARENA.z },
};

/** Test-friendly names for teleporting. */
export const TELEPORTS: Record<string, { x: number; z: number }> = {
  village: { x: 0, z: 9 },
  forest: { x: 100, z: 15 },
  cave: { x: -45, z: 130 },
  volcano: { x: 40, z: -135 },
  valley: { x: -105, z: -40 },
  arena: { x: -165, z: -40 },
  meadow: { x: MEADOW.x, z: MEADOW.z },
  gate: { x: 231, z: 29.5 },
};

/** Where the animals live (none in the village). */
export const SPAWNS: [EnemyType, number, number][] = [
  ['boar', 95, -10], ['boar', 120, 40], ['boar', 150, 0], ['boar', 135, -30],
  ['raptor', 110, 25], ['raptor', 160, 30], ['raptor', 85, 5],
  ['cat', -60, 140], ['cat', -30, 150], ['cat', -75, 120],
  ['dragonfly', -120, -10], ['dragonfly', -150, -80], ['dragonfly', -130, -60], ['dragonfly', -190, -10],
  ['raptor', -110, 20], ['raptor', -135, 5],
  ['raptor', 60, -140], ['dragonfly', 10, -150],
];
