import { LAND_B_CENTER as BC, LAND_C_CENTER as CC } from './lands';
import { FARMLAND, FARMS, FORUM, KNIGHT_CAMP, MEADOW, PARK, RACE, STATION, TOWER_PLAZA, TOWN_D, TOWN_E, coastE } from './terrain';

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

  // second extra storylines, each of a different kind (timed runs, defending a place)
  ayla: { x: -16, z: 10 },                                                              // Land of A: the night watch
  firewood: [{ x: -62, z: -34 }, { x: -34, z: 66 }, { x: 52, z: 58 }],
  watch: { x: 72, z: -64 },
  boris: { x: BC.x + 14, z: BC.z - 12 },                                                // Land of B: the harvest dash
  hay: [{ x: FARMS.x + 21, z: FARMS.z - 18 }, { x: FARMS.x - 3, z: FARMS.z + 25 }, { x: FARMS.x - 35, z: FARMS.z - 10 }],
  cleo: { x: 1478, z: 22 },                                                             // Land of C: the emperor's messenger
  checkpoints: [{ x: FORUM.x + 105, z: FORUM.z + 5 }, { x: FORUM.x - 55, z: FORUM.z + 92 }, { x: FORUM.x - 55, z: FORUM.z - 92 }],
  forumGuard: { x: FORUM.x - 112, z: FORUM.z + 58 },
  dale: { x: -2999, z: 14 },                                                            // Land of D: the tournament
  banners: [{ x: TOWN_D.x + 100, z: TOWN_D.z + 20 }, { x: TOWN_D.x - 70, z: TOWN_D.z + 100 }, { x: TOWN_D.x - 60, z: TOWN_D.z - 100 }],
  lists: { x: TOWN_D.x - 118, z: TOWN_D.z - 30 },
  zane: { x: 2975, z: -4 },                                                             // Land of Z: the alarm
  cameras: [{ x: PARK.x, z: PARK.z }, { x: TOWER_PLAZA.x - 30, z: TOWER_PLAZA.z + 30 }, { x: STATION.x - 10, z: STATION.z - 16 }],
  eduardo: { x: -4495, z: 4 },                                                          // Land of E: the treasure map
  mapPieces: [{ x: TOWN_E.x - 110, z: TOWN_E.z - 20 }, { x: TOWN_E.x + 120, z: TOWN_E.z - 50 }, { x: TOWN_E.x + 30, z: TOWN_E.z - 150 }],
  xMarks: [{ x: TOWN_E.x - 170, z: coastE(TOWN_E.x - 170) - 28 }, { x: TOWN_E.x - 20, z: coastE(TOWN_E.x - 20) - 28 }, { x: TOWN_E.x + 120, z: coastE(TOWN_E.x + 120) - 28 }],
  beachGuard: { x: TOWN_E.x + 60, z: TOWN_E.z + 110 },
};
