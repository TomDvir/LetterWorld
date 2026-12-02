import { LAND_B_CENTER as BC, LAND_C_CENTER as CC } from './lands';
import { FARMLAND, FARMS, KNIGHT_CAMP, MEADOW, RACE, STATION } from './terrain';

/** Where the extra storylines (side quests) happen. Pure numbers. */
export const SIDE = {
  // Land of A: the great mammoth hunt
  atlas: { x: 16, z: 28 },
  footprints: [{ x: -80, z: 62 }, { x: -22, z: 102 }, { x: 44, z: 112 }],
  bait: { x: MEADOW.x, z: MEADOW.z },
  mammoth: { x: MEADOW.x + 6, z: MEADOW.z - 4 },
  // Land of B: the runaway golden bull
  bertha: { x: FARMS.x - 60, z: FARMS.z + 14 },
  hoofprints: [{ x: BC.x + 100, z: BC.z + 172 }, { x: BC.x + 32, z: BC.z + 186 }, { x: BC.x - 45, z: BC.z + 200 }],
  sheaves: [{ x: FARMS.x + 30, z: FARMS.z + 6 }, { x: FARMS.x - 12, z: FARMS.z - 27 }, { x: FARMS.x - 30, z: FARMS.z - 12 }],
  bull: { x: BC.x - 95, z: BC.z + 215 },
  // Land of C: the great chariot race (a round track east of the forum)
  race: { x: RACE.x, z: RACE.z, r: RACE.r, laps: 3, checkpoints: 8 },
  cassian: { x: RACE.x + 37, z: RACE.z },
  // Land of D: the knight's lost sword (three pieces of the Dragon-slayer Blade are scattered over the land)
  duncan: { x: FARMLAND.x - 8, z: FARMLAND.z + 6 },
  shards: [{ x: KNIGHT_CAMP.x + 20, z: KNIGHT_CAMP.z + 20 }, { x: FARMLAND.x + 30, z: FARMLAND.z - 30 }, { x: -2905, z: -170 }],
  // Land of Z: the train station rescue
  zelda: { x: STATION.x - 10, z: STATION.z - 2 },
  buttons: [{ x: STATION.x - 30, z: STATION.z - 0.5 }, { x: STATION.x, z: STATION.z - 0.5 }, { x: STATION.x + 30, z: STATION.z - 0.5 }],
};
