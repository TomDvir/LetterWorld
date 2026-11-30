import { ARENA, BANDIT_CAMP, CAVE_MOUND, COLOSSEUM, FOREST, FORUM, MEADOW, VILLAGE, VOLCANO, WOLF_HILLS } from './terrain';
import { GATE_A, GATE_C, LAND_WAKE, type LandId, landAt } from './lands';
import type { EnemyType } from '../combat/enemy';

export const CAMPFIRE = { x: 0, z: 0 };
/** Where the hero starts and wakes up after a defeat. */
export const WAKE_POINT = LAND_WAKE.A;
export const wakePointFor = (land: LandId) => LAND_WAKE[land];
/** A sealed stone gate at the east edge of the valley. The sign says "More lands soon!". */
export const GATE = GATE_A;
export const GATE_READ_RADIUS = 8;
/** A spot a few metres in front of the gate in the Land of C (for tests). */
export const GATE_C_APPROACH = { x: GATE_C.x + 8, z: GATE_C.z };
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
  // Land of C
  { id: 'c_forum', name: 'The Forum', x: FORUM.x, z: FORUM.z, r: 70 },
  { id: 'c_arena', name: 'The Colosseum', x: COLOSSEUM.x, z: COLOSSEUM.z, r: COLOSSEUM.r + 20 },
  { id: 'c_camp', name: 'Bandit Camp', x: BANDIT_CAMP.x, z: BANDIT_CAMP.z, r: 45 },
  { id: 'c_hills', name: 'Wolf Hills', x: WOLF_HILLS.x, z: WOLF_HILLS.z, r: WOLF_HILLS.r },
];

export function zoneAt(x: number, z: number): Zone | null {
  for (const zn of ZONES) if (Math.hypot(x - zn.x, z - zn.z) <= zn.r) return zn;
  return null;
}
export const SAFE_RADIUS_C = 70;
/** Safe places: animals and bandits never chase the hero inside them. */
export const inSafeZone = (x: number, z: number) =>
  landAt(x, z) === 'C' ? Math.hypot(x - FORUM.x, z - FORUM.z) <= SAFE_RADIUS_C : Math.hypot(x - CAMPFIRE.x, z - CAMPFIRE.z) <= SAFE_RADIUS;

/** Places agents and quests refer to. */
export const PLACES = {
  chief: { x: -13, z: -9 },
  anka: { x: 14, z: -8 },
  alo: { x: 5, z: 8 },
  aba: { x: -45, z: 146 },
  spark: { x: VOLCANO.x, z: VOLCANO.z },
  arena: { x: ARENA.x, z: ARENA.z },
};

/** Places the Gladiator games quest refers to (the Land of C). */
export const PLACES_C = {
  caesar: { x: 1512, z: -14 },
  cornelius: { x: 1490, z: -76 },
  hills: { x: WOLF_HILLS.x, z: WOLF_HILLS.z },
  camp: { x: BANDIT_CAMP.x, z: BANDIT_CAMP.z },
  /** The stolen gladiator helmet lies on a stand in the bandit camp. */
  helmet: { x: BANDIT_CAMP.x + 2, z: BANDIT_CAMP.z - 3 },
  arena: { x: COLOSSEUM.x, z: COLOSSEUM.z + 60 },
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
  c_forum: { x: FORUM.x, z: FORUM.z + 20 },
  c_arena: { x: COLOSSEUM.x, z: COLOSSEUM.z + 50 },
  c_camp: { x: BANDIT_CAMP.x, z: BANDIT_CAMP.z },
  c_hills: { x: WOLF_HILLS.x, z: WOLF_HILLS.z },
  c_gate: { x: GATE_C_APPROACH.x, z: GATE_C_APPROACH.z },
};

/** Where the animals live (none in the village). */
export const SPAWNS: [EnemyType, number, number][] = [
  ['boar', 95, -10], ['boar', 130, 45], ['boar', 160, -5], ['boar', 120, -45],
  ['raptor', 165, 35], ['raptor', -115, 15],
  ['cat', -85, 135], ['cat', -10, 150], ['cat', -45, 185],
  ['dragonfly', -125, -15], ['dragonfly', -150, -85], ['dragonfly', -195, -10],
  ['raptor', 60, -140],
];

/** Where the wolves and bandits of the Land of C live (none in the forum). Wolves in the hills, bandits in their camp and on the east road. */
export const SPAWNS_C: [EnemyType, number, number][] = [
  ['wolf', 1290, 70], ['wolf', 1350, 130], ['wolf', 1385, 60], ['wolf', 1300, 150], ['wolf', 1420, 110],
  ['bandit', 1654, 119], ['bandit', 1646, 123], ['bandit', 1650, 114], ['bandit', 1655, 132],
  ['bandit', 1585, 45], ['bandit', 1612, 88],
];
