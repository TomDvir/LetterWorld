import { LAND_G_CENTER as GC, LAND_B_CENTER as BC, LAND_C_CENTER as CC, LAND_D_CENTER as DC, LAND_F_CENTER as FC, LAND_Z_CENTER as ZC } from './lands';
import { GARDEN_G, OBSERVATORY_G, PAD_G, TOWN_P, PIER_P, FORT_P } from './terrain';
import { LAND_P_CENTER as PCC } from './lands';
import { PIRATE_ISLETS as ISL } from './isles';
import { AIRFIELD_I, BUNKER_I, CAMP_I, FRONT_I, HILL_I, NO_MANS_LAND_I, TANK_PARK_I, VILLAGE_I } from './landI';
import { LAND_I_CENTER as IC } from './lands';
import { TOWN_Y, PASTURE_Y, LAKE_Y, PEAK_Y, VALLEY_Y, ROAD_Y, GATE_Y, DEN_Y } from './landY';
import { TOWN_X, FIELD_X, LAKE_X, HILL_X, CRASH_X, ROAD_X, GATE_X, SHIP_X } from './landX';
import { TOWN_W, GARDEN_W, LAKE_W, HILL_W, WOOD_W, ROAD_W, GATE_W, TOWER_W } from './landW';
import { TOWN_V, FARM_V, FJORD_V, HILL_V, FOREST_V, ROAD_V, GATE_V, HALL_V } from './landV';
import { TOWN_U, CAVERN_U, LAKE_U, RIDGE_U, QUARRY_U, ROAD_U, GATE_U, HOLD_U } from './landU';
import { TOWN_T, MEADOW_T, LAKE_T, HILL_T, YARD_T, ROAD_T, GATE_T, CASTLE_T } from './landT';
import { TOWN_S, PLAINS_S, LAKE_S, ROCK_S, BAOBAB_S, ROAD_S, GATE_S, KRAAL_S } from './landSafari';
import { TOWN_R, FERN_R, RIVER_R, FALLS_R, RUINS_R, ROAD_R, GATE_R, FORT_R } from './landR';
import { TOWN_Q, DUNES_Q, OASIS_Q, PYR_Q, QUARRY_Q, ROAD_Q, GATE_Q, TOMB_Q } from './landQ';
import { TOWN_O, ORCHARD_O, POND_O, HILL_O, WOODS_O, ROAD_O, GATE_O, TOWER_O } from './landO';
import { TOWN_N, SNOW_N, LAKE_N, AURORA_N, PINES_N, SLED_N, ICEGATE_N, ICEPAL_N } from './landN';
import { TOWN_M, CRATERS_M, SOLAR_M, RADAR_M, QUARRY_M, ROAD_M, GATE_M, FORTRESS_M } from './landM';
import { TOWN_L, CORAL_L, LAGOON_L, TEMPLE_L, KELP_L, ROAD_L, GATE_L, PALACE_L } from './landL';
import { TOWN_K, JOUST_K, LAKE_K, WATCH_K, FOREST_K, ROAD_K, GATE_K, CASTLE_K } from './landK';
import { VILLAGE_H, BEACH_H, LAGOON_H, TIKI_H, JUNGLE_H, TRAIL_H, GATE_H, VOLCANO_H } from './landH';
import { VILLAGE_J, DOJO_J, PADDY_J, TEMPLE_J, BAMBOO_J, CHERRY_J, GATE_J, CASTLE_J } from './landJ';
import { CANYON, HIDEOUT, MINE_F, RANCH, STATION_F, BEAR_WOODS, CASTLE, HARBOUR, JUNGLE, LIGHTHOUSE, FARMLAND, FARMS, FORUM, KNIGHT_CAMP, MEADOW, PARK, RACE, STATION, TOWER_PLAZA, TOWN_D, TOWN_E, coastE } from './terrain';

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

  // third extra storylines (every land has three)
  ando: { x: 3, z: -15 },                                                               // Land of A: the lost cub
  tracks: [{ x: -120, z: 20 }, { x: -150, z: -25 }, { x: -100, z: -70 }],
  cubSpot: { x: -45, z: 128 },
  bela: { x: -1518, z: -10 },                                                           // Land of B: the broken bridge
  logs: [{ x: -1618.5, z: 30 }, { x: -1701.4, z: 61.4 }, { x: -1641.8, z: 150.8 }],
  bridge: { x: BC.x - 60, z: BC.z + 150 },
  cora: { x: 1470, z: -12 },                                                            // Land of C: the leaking aqueduct
  valves: [{ x: FORUM.x + 60, z: FORUM.z - 100 }, { x: FORUM.x - 100, z: FORUM.z - 40 }, { x: 1589.8, z: 74.5 }],
  inspector: { x: 1509.8, z: 140.5 },
  doris: { x: -3004.8, z: 12.4 },                                                       // Land of D: the royal feast
  food: [{ x: FARMLAND.x + 10, z: FARMLAND.z - 40 }, { x: DC.x - 60, z: DC.z + 150 }, { x: DC.x + 60, z: DC.z + 100 }],
  castleGate: { x: CASTLE.x, z: CASTLE.z + 48 },
  zoe: { x: 3010, z: 32 },                                                              // Land of Z: Zoe's robot dog
  beeps: [{ x: ZC.x - 150, z: ZC.z - 60 }, { x: ZC.x + 70, z: ZC.z - 120 }, { x: 3121.6, z: 13.7 }],
  dogPark: { x: ZC.x - 120, z: ZC.z + 130 },
  emilia: { x: -4504.8, z: 12.4 },                                                      // Land of E: bread for the sailors
  posts: [{ x: HARBOUR.x - 30, z: HARBOUR.z - 10 }, { x: -4470.5, z: 160 }, { x: LIGHTHOUSE.x + 10, z: LIGHTHOUSE.z - 20 }],
  enzo: { x: -4506.2, z: 6 },                                                           // Land of E: the parrot's feathers
  feathers: [{ x: JUNGLE.x + 30, z: JUNGLE.z - 30 }, { x: -4710.7, z: -59.3 }, { x: JUNGLE.x + 10, z: JUNGLE.z + 50 }],
  parrotGuard: { x: JUNGLE.x + 120, z: JUNGLE.z + 60 },

  // Land of F (the Wild West): three extra storylines
  fay: { x: -6003.8, z: 7.4 },                                                             // the cattle drive
  gates: [{ x: FC.x - 120, z: FC.z + 20 }, { x: FC.x - 60, z: FC.z + 90 }, { x: FC.x + 60, z: FC.z + 70 }],
  corral: { x: -6115.1, z: 118 },
  floyd: { x: -6005.2, z: 1 },                                                          // the lost gold
  lanterns: [{ x: MINE_F.x + 40, z: MINE_F.z + 40 }, { x: MINE_F.x - 40, z: MINE_F.z + 30 }, { x: MINE_F.x + 5, z: MINE_F.z + 62 }],
  minePost: { x: MINE_F.x + 50, z: MINE_F.z + 90 },
  flora: { x: -6000.4, z: -3.4 },                                                          // the train robbery
  signals: [{ x: STATION_F.x - 70, z: STATION_F.z + 40 }, { x: STATION_F.x + 70, z: STATION_F.z + 40 }, { x: STATION_F.x, z: STATION_F.z + 70 }],
  trainGuard: { x: STATION_F.x + 90, z: STATION_F.z + 80 },
  // Land of G (Napoleon): three extra storylines
  gail: { x: GC.x - 3.8, z: 7.4 },                                                          // the moon garden
  vents: [{ x: GARDEN_G.x - 30, z: GARDEN_G.z - 20 }, { x: GARDEN_G.x + 25, z: GARDEN_G.z + 15 }, { x: GARDEN_G.x - 5, z: GARDEN_G.z + 38 }],
  gardenGuard: { x: GARDEN_G.x + 40, z: GARDEN_G.z - 30 },
  gordo: { x: GC.x - 5.2, z: 1 },                                                           // the stargazer's lenses
  lenses: [{ x: OBSERVATORY_G.x + 40, z: OBSERVATORY_G.z + 40 }, { x: OBSERVATORY_G.x - 40, z: OBSERVATORY_G.z + 30 }, { x: OBSERVATORY_G.x + 5, z: OBSERVATORY_G.z + 62 }],
  obsPost: { x: OBSERVATORY_G.x + 50, z: OBSERVATORY_G.z + 90 },
  gilda: { x: GC.x - 0.4, z: -3.4 },                                                        // the beacons
  beacons: [{ x: PAD_G.x - 70, z: PAD_G.z + 40 }, { x: PAD_G.x + 70, z: PAD_G.z + 40 }, { x: PAD_G.x, z: PAD_G.z + 70 }],
  padGuard: { x: PAD_G.x + 90, z: PAD_G.z + 80 },
  // Land of P (the pirates): the treasure of Blackbeard
  erik: { x: ISL[0].x + 3, z: ISL[0].z - 6 }, chest: { x: ISL[0].x + 2, z: ISL[0].z + 7 },                 // the pirate islands on the voyage
  edda: { x: ISL[1].x + 3, z: ISL[1].z - 6 }, shells: [{ x: ISL[1].x - 20, z: ISL[1].z + 10 }, { x: ISL[1].x + 18, z: ISL[1].z - 14 }],
  egon: { x: ISL[2].x + 3, z: ISL[2].z - 6 }, cache: { x: ISL[2].x - 5, z: ISL[2].z + 20 },
  polly: { x: -4534, z: 1817 }, goldFeathers: [{ x: PCC.x - 75, z: PCC.z - 20 }, { x: PCC.x + 70, z: PCC.z - 15 }, { x: PCC.x - 5, z: PCC.z + 25 }],     // more storylines of the pirate island
  percy: { x: -4478, z: 1799 }, ghostPost: { x: PIER_P.x, z: PIER_P.z },
  pearl: { x: -4486, z: 1771 }, pearls: [{ x: PCC.x - 95, z: PCC.z + 15 }, { x: PCC.x - 70, z: PCC.z + 75 }, { x: PCC.x - 130, z: PCC.z + 100 }], pearlGuard: { x: PCC.x - 95, z: PCC.z + 40 },
  edmund: { x: ISL[0].x + 14, z: ISL[0].z - 10 }, fires: [{ x: ISL[0].x - 22, z: ISL[0].z + 12 }, { x: ISL[0].x + 20, z: ISL[0].z + 14 }, { x: ISL[0].x + 4, z: ISL[0].z - 26 }],
  elsa: { x: ISL[1].x + 14, z: ISL[1].z - 10 }, singers: [{ x: ISL[1].x + 22, z: ISL[1].z + 8 }, { x: ISL[1].x - 8, z: ISL[1].z + 24 }, { x: ISL[1].x + 10, z: ISL[1].z - 24 }],
  eli: { x: ISL[2].x + 14, z: ISL[2].z - 10 }, anchors: [{ x: ISL[2].x + 20, z: ISL[2].z - 14 }, { x: ISL[2].x - 24, z: ISL[2].z - 2 }],
  esme: { x: ISL[0].x - 14, z: ISL[0].z + 12 }, captainSpots: [{ x: ISL[0].x - 26, z: ISL[0].z - 2 }, { x: ISL[1].x + 4, z: ISL[1].z + 30 }, { x: ISL[2].x + 26, z: ISL[2].z + 8 }],
  // Land of I (the First World War): the Great Push and five more stories
  ivor: { x: CAMP_I.x - 8, z: CAMP_I.z - 12 }, dispatches: [{ x: NO_MANS_LAND_I.x - 48, z: NO_MANS_LAND_I.z + 12 }, { x: NO_MANS_LAND_I.x + 44, z: NO_MANS_LAND_I.z - 18 }, { x: NO_MANS_LAND_I.x + 4, z: NO_MANS_LAND_I.z + 30 }],
  frontFlag: { x: FRONT_I.x, z: FRONT_I.z + 10 }, bunker: { x: BUNKER_I.x, z: BUNKER_I.z + 14 }, campGuard: { x: CAMP_I.x, z: CAMP_I.z - 34 }, hillGuard: { x: HILL_I.x, z: HILL_I.z },
  ida: { x: CAMP_I.x + 24, z: CAMP_I.z - 3 }, crates: [{ x: CAMP_I.x - 44, z: CAMP_I.z - 40 }, { x: CAMP_I.x + 48, z: CAMP_I.z - 36 }, { x: CAMP_I.x + 6, z: CAMP_I.z - 62 }], hospitalGuard: { x: CAMP_I.x + 24, z: CAMP_I.z - 22 },
  ingrid: { x: AIRFIELD_I.x - 10, z: AIRFIELD_I.z + 6 }, wrecks: [{ x: IC.x + 185, z: IC.z - 10 }, { x: IC.x + 100, z: IC.z - 95 }, { x: IC.x + 70, z: IC.z + 150 }], airGuard: { x: AIRFIELD_I.x + 16, z: AIRFIELD_I.z - 6 },
  igor: { x: TANK_PARK_I.x + 8, z: TANK_PARK_I.z + 9 }, fuel: [{ x: TANK_PARK_I.x - 46, z: TANK_PARK_I.z - 22 }, { x: TANK_PARK_I.x - 18, z: TANK_PARK_I.z - 62 }, { x: TANK_PARK_I.x + 34, z: TANK_PARK_I.z - 44 }], tankGuard: { x: TANK_PARK_I.x, z: TANK_PARK_I.z - 20 },
  ike: { x: CAMP_I.x - 22, z: CAMP_I.z + 10 }, sacks: [{ x: VILLAGE_I.x + 20, z: VILLAGE_I.z + 14 }, { x: VILLAGE_I.x - 22, z: VILLAGE_I.z + 18 }, { x: VILLAGE_I.x + 4, z: VILLAGE_I.z - 24 }], villageGuard: { x: VILLAGE_I.x + 8, z: VILLAGE_I.z - 12 },
  ian: { x: HILL_I.x - 18, z: HILL_I.z + 26 }, lampPosts: [{ x: HILL_I.x + 4, z: HILL_I.z - 4 }, { x: VILLAGE_I.x + 30, z: VILLAGE_I.z - 30 }, { x: NO_MANS_LAND_I.x + 70, z: NO_MANS_LAND_I.z - 10 }],
  iris: { x: CAMP_I.x + 12, z: CAMP_I.z + 18 }, ivan: { x: CAMP_I.x - 4, z: CAMP_I.z - 28 },
  // Land of J (Japan long ago): the Shogun's Gate and five more stories
  jiro: { x: VILLAGE_J.x - 8, z: VILLAGE_J.z - 12 }, scrolls: [{ x: CHERRY_J.x - 48, z: CHERRY_J.z + 12 }, { x: CHERRY_J.x + 44, z: CHERRY_J.z - 18 }, { x: CHERRY_J.x + 4, z: CHERRY_J.z + 30 }],
  gateFlag: { x: GATE_J.x, z: GATE_J.z + 10 }, castle: { x: CASTLE_J.x, z: CASTLE_J.z + 20 }, jVillageGuard: { x: VILLAGE_J.x, z: VILLAGE_J.z - 34 }, templeGuard: { x: TEMPLE_J.x, z: TEMPLE_J.z },
  junko: { x: VILLAGE_J.x + 24, z: VILLAGE_J.z - 3 }, leaves: [{ x: PADDY_J.x - 40, z: PADDY_J.z - 30 }, { x: TEMPLE_J.x - 40, z: TEMPLE_J.z + 40 }, { x: VILLAGE_J.x + 6, z: VILLAGE_J.z - 62 }], teaGuard: { x: VILLAGE_J.x + 24, z: VILLAGE_J.z - 22 },
  jubei: { x: DOJO_J.x - 10, z: DOJO_J.z + 6 }, dojoLanterns: [{ x: DOJO_J.x - 44, z: DOJO_J.z - 40 }, { x: DOJO_J.x + 48, z: DOJO_J.z - 36 }, { x: DOJO_J.x + 6, z: DOJO_J.z - 62 }], dojoGuard: { x: DOJO_J.x, z: DOJO_J.z + 16 },
  jin: { x: PADDY_J.x - 10, z: PADDY_J.z + 6 }, pots: [{ x: BAMBOO_J.x + 20, z: BAMBOO_J.z + 14 }, { x: BAMBOO_J.x - 22, z: BAMBOO_J.z + 18 }, { x: BAMBOO_J.x + 4, z: BAMBOO_J.z - 24 }], paddyGuard: { x: PADDY_J.x + 16, z: PADDY_J.z - 6 },
  jiko: { x: TEMPLE_J.x - 18, z: TEMPLE_J.z + 26 }, shrineLamps: [{ x: TEMPLE_J.x + 6, z: TEMPLE_J.z + 18 }, { x: BAMBOO_J.x + 30, z: BAMBOO_J.z - 30 }, { x: CHERRY_J.x + 70, z: CHERRY_J.z - 10 }],
  jade: { x: VILLAGE_J.x + 12, z: VILLAGE_J.z + 18 }, jomon: { x: VILLAGE_J.x - 4, z: VILLAGE_J.z - 28 },
  kites: [{ x: BAMBOO_J.x + 40, z: BAMBOO_J.z + 30 }, { x: CHERRY_J.x - 70, z: CHERRY_J.z + 20 }, { x: PADDY_J.x + 30, z: PADDY_J.z - 40 }], kiteGuard: { x: BAMBOO_J.x + 8, z: BAMBOO_J.z - 12 },
  // Land of Y: Yarok's Ice Den and six more stories
  yara: { x: TOWN_Y.x + (-8), z: TOWN_Y.z + (-12) }, ybells: [{ x: ROAD_Y.x + (-48), z: ROAD_Y.z + (12) }, { x: ROAD_Y.x + (44), z: ROAD_Y.z + (-18) }, { x: ROAD_Y.x + (4), z: ROAD_Y.z + (30) }],
  yGate: { x: GATE_Y.x + (0), z: GATE_Y.z + (10) }, yDen: { x: DEN_Y.x + (0), z: DEN_Y.z + (14) }, yTownGuard: { x: TOWN_Y.x + (-14), z: TOWN_Y.z + (-20) }, peakGuard: { x: PEAK_Y.x + (0), z: PEAK_Y.z + (15) },
  yusuf: { x: TOWN_Y.x + (24), z: TOWN_Y.z + (-3) }, yyaks: [{ x: PASTURE_Y.x + (20), z: PASTURE_Y.z + (14) }, { x: PASTURE_Y.x + (-22), z: PASTURE_Y.z + (18) }, { x: PASTURE_Y.x + (4), z: PASTURE_Y.z + (-24) }], yakGuard: { x: PASTURE_Y.x + (8), z: PASTURE_Y.z + (-6) },
  yvonne: { x: VALLEY_Y.x + (14), z: VALLEY_Y.z + (20) }, yscarves: [{ x: VALLEY_Y.x + (-30), z: VALLEY_Y.z + (-30) }, { x: VALLEY_Y.x + (30), z: VALLEY_Y.z + (-24) }, { x: VALLEY_Y.x + (4), z: VALLEY_Y.z + (40) }], scarfGuard: { x: VALLEY_Y.x + (-6), z: VALLEY_Y.z + (4) },
  yago: { x: LAKE_Y.x + (-12), z: LAKE_Y.z + (18) }, ysleds: [{ x: LAKE_Y.x + (-40), z: LAKE_Y.z + (-30) }, { x: LAKE_Y.x + (46), z: LAKE_Y.z + (-34) }, { x: LAKE_Y.x + (6), z: LAKE_Y.z + (40) }], slideGuard: { x: LAKE_Y.x + (16), z: LAKE_Y.z + (-6) },
  yorick: { x: PEAK_Y.x + (-18), z: PEAK_Y.z + (26) }, yropes: [{ x: PEAK_Y.x + (6), z: PEAK_Y.z + (18) }, { x: VALLEY_Y.x + (30), z: VALLEY_Y.z + (-30) }, { x: ROAD_Y.x + (70), z: ROAD_Y.z + (-10) }],
  yelena: { x: TOWN_Y.x + (14), z: TOWN_Y.z + (14) }, ykettles: [{ x: ROAD_Y.x + (-40), z: ROAD_Y.z + (40) }, { x: ROAD_Y.x + (40), z: ROAD_Y.z + (36) }, { x: TOWN_Y.x + (6), z: TOWN_Y.z + (-62) }], kettleGuard: { x: ROAD_Y.x + (8), z: ROAD_Y.z + (30) },
  yan: { x: TOWN_Y.x + (-14), z: TOWN_Y.z + (22) }, ydumplings: [{ x: ROAD_Y.x + (-62), z: ROAD_Y.z + (-24) }, { x: PASTURE_Y.x + (-10), z: PASTURE_Y.z + (56) }, { x: LAKE_Y.x + (30), z: LAKE_Y.z + (56) }], dumplingGuard: { x: PASTURE_Y.x + (6), z: PASTURE_Y.z + (40) },
  yoyo: { x: TOWN_Y.x + (12), z: TOWN_Y.z + (18) }, yosef: { x: TOWN_Y.x + (-4), z: TOWN_Y.z + (-28) },
  // Land of X: Xarg's Mothership and six more stories
  xena: { x: TOWN_X.x + (-8), z: TOWN_X.z + (-12) }, xcores: [{ x: ROAD_X.x + (-48), z: ROAD_X.z + (12) }, { x: ROAD_X.x + (44), z: ROAD_X.z + (-18) }, { x: ROAD_X.x + (4), z: ROAD_X.z + (30) }],
  xGate: { x: GATE_X.x + (0), z: GATE_X.z + (10) }, xShip: { x: SHIP_X.x + (0), z: SHIP_X.z + (14) }, xTownGuard: { x: TOWN_X.x + (-14), z: TOWN_X.z + (-20) }, xrayGuard: { x: HILL_X.x + (0), z: HILL_X.z + (15) },
  xander: { x: TOWN_X.x + (24), z: TOWN_X.z + (-3) }, xcrystals: [{ x: FIELD_X.x + (20), z: FIELD_X.z + (14) }, { x: FIELD_X.x + (-22), z: FIELD_X.z + (18) }, { x: FIELD_X.x + (4), z: FIELD_X.z + (-24) }], crystalGuard: { x: FIELD_X.x + (8), z: FIELD_X.z + (-6) },
  xia: { x: CRASH_X.x + (14), z: CRASH_X.z + (20) }, xpods: [{ x: CRASH_X.x + (-30), z: CRASH_X.z + (-30) }, { x: CRASH_X.x + (30), z: CRASH_X.z + (-24) }, { x: CRASH_X.x + (4), z: CRASH_X.z + (40) }], podGuard: { x: CRASH_X.x + (-6), z: CRASH_X.z + (4) },
  xan: { x: LAKE_X.x + (-12), z: LAKE_X.z + (18) }, xprobes: [{ x: LAKE_X.x + (-40), z: LAKE_X.z + (-30) }, { x: LAKE_X.x + (46), z: LAKE_X.z + (-34) }, { x: LAKE_X.x + (6), z: LAKE_X.z + (40) }], probeGuard: { x: LAKE_X.x + (16), z: LAKE_X.z + (-6) },
  xiu: { x: HILL_X.x + (-18), z: HILL_X.z + (26) }, xgadgets: [{ x: HILL_X.x + (6), z: HILL_X.z + (18) }, { x: CRASH_X.x + (30), z: CRASH_X.z + (-30) }, { x: ROAD_X.x + (70), z: ROAD_X.z + (-10) }],
  xyla: { x: TOWN_X.x + (14), z: TOWN_X.z + (14) }, xslimes: [{ x: ROAD_X.x + (-40), z: ROAD_X.z + (40) }, { x: ROAD_X.x + (40), z: ROAD_X.z + (36) }, { x: TOWN_X.x + (6), z: TOWN_X.z + (-62) }], slimeGuard: { x: ROAD_X.x + (8), z: ROAD_X.z + (30) },
  xerxes: { x: TOWN_X.x + (-14), z: TOWN_X.z + (22) }, xsamples: [{ x: ROAD_X.x + (-62), z: ROAD_X.z + (-24) }, { x: FIELD_X.x + (-10), z: FIELD_X.z + (56) }, { x: LAKE_X.x + (30), z: LAKE_X.z + (56) }], sampleGuard: { x: FIELD_X.x + (6), z: FIELD_X.z + (40) },
  xixi: { x: TOWN_X.x + (12), z: TOWN_X.z + (18) }, xolo: { x: TOWN_X.x + (-4), z: TOWN_X.z + (-28) },
  // Land of W: Wyndrel's Tower and six more stories
  willa: { x: TOWN_W.x + (-8), z: TOWN_W.z + (-12) }, wstars: [{ x: ROAD_W.x + (-48), z: ROAD_W.z + (12) }, { x: ROAD_W.x + (44), z: ROAD_W.z + (-18) }, { x: ROAD_W.x + (4), z: ROAD_W.z + (30) }],
  wGate: { x: GATE_W.x + (0), z: GATE_W.z + (10) }, wTower: { x: TOWER_W.x + (0), z: TOWER_W.z + (14) }, wTownGuard: { x: TOWN_W.x + (-14), z: TOWN_W.z + (-20) }, wonderGuard: { x: HILL_W.x + (0), z: HILL_W.z + (15) },
  wilbur: { x: TOWN_W.x + (24), z: TOWN_W.z + (-3) }, wtoads: [{ x: GARDEN_W.x + (20), z: GARDEN_W.z + (14) }, { x: GARDEN_W.x + (-22), z: GARDEN_W.z + (18) }, { x: GARDEN_W.x + (4), z: GARDEN_W.z + (-24) }], toadGuard: { x: GARDEN_W.x + (8), z: GARDEN_W.z + (-6) },
  winnie: { x: WOOD_W.x + (14), z: WOOD_W.z + (20) }, wbooks: [{ x: WOOD_W.x + (-30), z: WOOD_W.z + (-30) }, { x: WOOD_W.x + (30), z: WOOD_W.z + (-24) }, { x: WOOD_W.x + (4), z: WOOD_W.z + (40) }], bookGuard: { x: WOOD_W.x + (-6), z: WOOD_W.z + (4) },
  wesley: { x: LAKE_W.x + (-12), z: LAKE_W.z + (18) }, wbrooms: [{ x: LAKE_W.x + (-40), z: LAKE_W.z + (-30) }, { x: LAKE_W.x + (46), z: LAKE_W.z + (-34) }, { x: LAKE_W.x + (6), z: LAKE_W.z + (40) }], broomGuard: { x: LAKE_W.x + (16), z: LAKE_W.z + (-6) },
  wallace: { x: HILL_W.x + (-18), z: HILL_W.z + (26) }, wwands: [{ x: HILL_W.x + (6), z: HILL_W.z + (18) }, { x: WOOD_W.x + (30), z: WOOD_W.z + (-30) }, { x: ROAD_W.x + (70), z: ROAD_W.z + (-10) }],
  wilma: { x: TOWN_W.x + (14), z: TOWN_W.z + (14) }, wcats: [{ x: ROAD_W.x + (-40), z: ROAD_W.z + (40) }, { x: ROAD_W.x + (40), z: ROAD_W.z + (36) }, { x: TOWN_W.x + (6), z: TOWN_W.z + (-62) }], blackcatGuard: { x: ROAD_W.x + (8), z: ROAD_W.z + (30) },
  wyatt: { x: TOWN_W.x + (-14), z: TOWN_W.z + (22) }, wballs: [{ x: ROAD_W.x + (-62), z: ROAD_W.z + (-24) }, { x: GARDEN_W.x + (-10), z: GARDEN_W.z + (56) }, { x: LAKE_W.x + (30), z: LAKE_W.z + (56) }], ballGuard: { x: GARDEN_W.x + (6), z: GARDEN_W.z + (40) },
  wynn: { x: TOWN_W.x + (12), z: TOWN_W.z + (18) }, walter: { x: TOWN_W.x + (-4), z: TOWN_W.z + (-28) },
  // Land of V: Valdor's Great Hall and six more stories
  vera: { x: TOWN_V.x + (-8), z: TOWN_V.z + (-12) }, vrunes: [{ x: ROAD_V.x + (-48), z: ROAD_V.z + (12) }, { x: ROAD_V.x + (44), z: ROAD_V.z + (-18) }, { x: ROAD_V.x + (4), z: ROAD_V.z + (30) }],
  vGate: { x: GATE_V.x + (0), z: GATE_V.z + (10) }, vHall: { x: HALL_V.x + (0), z: HALL_V.z + (14) }, vTownGuard: { x: TOWN_V.x + (-14), z: TOWN_V.z + (-20) }, vigilGuard: { x: HILL_V.x + (0), z: HILL_V.z + (15) },
  vidar: { x: TOWN_V.x + (24), z: TOWN_V.z + (-3) }, vsheep: [{ x: FARM_V.x + (20), z: FARM_V.z + (14) }, { x: FARM_V.x + (-22), z: FARM_V.z + (18) }, { x: FARM_V.x + (4), z: FARM_V.z + (-24) }], vsheepGuard: { x: FARM_V.x + (8), z: FARM_V.z + (-6) },
  vigdis: { x: FOREST_V.x + (14), z: FOREST_V.z + (20) }, vhorns: [{ x: FOREST_V.x + (-30), z: FOREST_V.z + (-30) }, { x: FOREST_V.x + (30), z: FOREST_V.z + (-24) }, { x: FOREST_V.x + (4), z: FOREST_V.z + (40) }], hornGuard: { x: FOREST_V.x + (-6), z: FOREST_V.z + (4) },
  viggo: { x: FJORD_V.x + (-12), z: FJORD_V.z + (18) }, vboats: [{ x: FJORD_V.x + (-40), z: FJORD_V.z + (-30) }, { x: FJORD_V.x + (46), z: FJORD_V.z + (-34) }, { x: FJORD_V.x + (6), z: FJORD_V.z + (40) }], boatGuard: { x: FJORD_V.x + (16), z: FJORD_V.z + (-6) },
  vali: { x: HILL_V.x + (-18), z: HILL_V.z + (26) }, vshields: [{ x: HILL_V.x + (6), z: HILL_V.z + (18) }, { x: FOREST_V.x + (30), z: FOREST_V.z + (-30) }, { x: ROAD_V.x + (70), z: ROAD_V.z + (-10) }],
  vilma: { x: TOWN_V.x + (14), z: TOWN_V.z + (14) }, vamber: [{ x: ROAD_V.x + (-40), z: ROAD_V.z + (40) }, { x: ROAD_V.x + (40), z: ROAD_V.z + (36) }, { x: TOWN_V.x + (6), z: TOWN_V.z + (-62) }], amberGuard: { x: ROAD_V.x + (8), z: ROAD_V.z + (30) },
  voss: { x: TOWN_V.x + (-14), z: TOWN_V.z + (22) }, vravens: [{ x: ROAD_V.x + (-62), z: ROAD_V.z + (-24) }, { x: FARM_V.x + (-10), z: FARM_V.z + (56) }, { x: FJORD_V.x + (30), z: FJORD_V.z + (56) }], ravenGuard: { x: FARM_V.x + (6), z: FARM_V.z + (40) },
  vivi: { x: TOWN_V.x + (12), z: TOWN_V.z + (18) }, valen: { x: TOWN_V.x + (-4), z: TOWN_V.z + (-28) },
  // Land of U: Ulgor's Deep Hold and six more stories
  ulla: { x: TOWN_U.x + (-8), z: TOWN_U.z + (-12) }, ucrystals: [{ x: ROAD_U.x + (-48), z: ROAD_U.z + (12) }, { x: ROAD_U.x + (44), z: ROAD_U.z + (-18) }, { x: ROAD_U.x + (4), z: ROAD_U.z + (30) }],
  uGate: { x: GATE_U.x + (0), z: GATE_U.z + (10) }, uHold: { x: HOLD_U.x + (0), z: HOLD_U.z + (14) }, uTownGuard: { x: TOWN_U.x + (-14), z: TOWN_U.z + (-20) }, ridgeGuard: { x: RIDGE_U.x + (0), z: RIDGE_U.z + (15) },
  ugo: { x: TOWN_U.x + (24), z: TOWN_U.z + (-3) }, urubies: [{ x: CAVERN_U.x + (20), z: CAVERN_U.z + (14) }, { x: CAVERN_U.x + (-22), z: CAVERN_U.z + (18) }, { x: CAVERN_U.x + (4), z: CAVERN_U.z + (-24) }], rubyGuard: { x: CAVERN_U.x + (8), z: CAVERN_U.z + (-6) },
  una: { x: QUARRY_U.x + (14), z: QUARRY_U.z + (20) }, ulanterns: [{ x: QUARRY_U.x + (-30), z: QUARRY_U.z + (-30) }, { x: QUARRY_U.x + (30), z: QUARRY_U.z + (-24) }, { x: QUARRY_U.x + (4), z: QUARRY_U.z + (40) }], lanternGuard: { x: QUARRY_U.x + (-6), z: QUARRY_U.z + (4) },
  uri: { x: LAKE_U.x + (-12), z: LAKE_U.z + (18) }, ucarts: [{ x: LAKE_U.x + (-40), z: LAKE_U.z + (-30) }, { x: LAKE_U.x + (46), z: LAKE_U.z + (-34) }, { x: LAKE_U.x + (6), z: LAKE_U.z + (40) }], cartGuard: { x: LAKE_U.x + (16), z: LAKE_U.z + (-6) },
  udo: { x: RIDGE_U.x + (-18), z: RIDGE_U.z + (26) }, upicks: [{ x: RIDGE_U.x + (6), z: RIDGE_U.z + (18) }, { x: QUARRY_U.x + (30), z: QUARRY_U.z + (-30) }, { x: ROAD_U.x + (70), z: ROAD_U.z + (-10) }],
  ursa: { x: TOWN_U.x + (14), z: TOWN_U.z + (14) }, umushrooms: [{ x: ROAD_U.x + (-40), z: ROAD_U.z + (40) }, { x: ROAD_U.x + (40), z: ROAD_U.z + (36) }, { x: TOWN_U.x + (6), z: TOWN_U.z + (-62) }], mushGuard: { x: ROAD_U.x + (8), z: ROAD_U.z + (30) },
  ulf: { x: TOWN_U.x + (-14), z: TOWN_U.z + (22) }, unuggets: [{ x: ROAD_U.x + (-62), z: ROAD_U.z + (-24) }, { x: CAVERN_U.x + (-10), z: CAVERN_U.z + (56) }, { x: LAKE_U.x + (30), z: LAKE_U.z + (56) }], nuggetGuard: { x: CAVERN_U.x + (6), z: CAVERN_U.z + (40) },
  ula: { x: TOWN_U.x + (12), z: TOWN_U.z + (18) }, urban: { x: TOWN_U.x + (-4), z: TOWN_U.z + (-28) },
  // Land of T: Tobor's Toy Castle and six more stories
  tilly: { x: TOWN_T.x + (-8), z: TOWN_T.z + (-12) }, tcogs: [{ x: ROAD_T.x + (-48), z: ROAD_T.z + (12) }, { x: ROAD_T.x + (44), z: ROAD_T.z + (-18) }, { x: ROAD_T.x + (4), z: ROAD_T.z + (30) }],
  tGate: { x: GATE_T.x + (0), z: GATE_T.z + (10) }, tCastle: { x: CASTLE_T.x + (0), z: CASTLE_T.z + (14) }, tTownGuard: { x: TOWN_T.x + (-14), z: TOWN_T.z + (-20) }, tumbleGuard: { x: HILL_T.x + (0), z: HILL_T.z + (15) },
  toby: { x: TOWN_T.x + (24), z: TOWN_T.z + (-3) }, tteddies: [{ x: MEADOW_T.x + (20), z: MEADOW_T.z + (14) }, { x: MEADOW_T.x + (-22), z: MEADOW_T.z + (18) }, { x: MEADOW_T.x + (4), z: MEADOW_T.z + (-24) }], teddyGuard: { x: MEADOW_T.x + (8), z: MEADOW_T.z + (-6) },
  tamsin: { x: YARD_T.x + (14), z: YARD_T.z + (20) }, tcarriages: [{ x: YARD_T.x + (-30), z: YARD_T.z + (-30) }, { x: YARD_T.x + (30), z: YARD_T.z + (-24) }, { x: YARD_T.x + (4), z: YARD_T.z + (40) }], carriageGuard: { x: YARD_T.x + (-6), z: YARD_T.z + (4) },
  tess: { x: LAKE_T.x + (-12), z: LAKE_T.z + (18) }, tducks: [{ x: LAKE_T.x + (-40), z: LAKE_T.z + (-30) }, { x: LAKE_T.x + (46), z: LAKE_T.z + (-34) }, { x: LAKE_T.x + (6), z: LAKE_T.z + (40) }], rubberGuard: { x: LAKE_T.x + (16), z: LAKE_T.z + (-6) },
  theo: { x: HILL_T.x + (-18), z: HILL_T.z + (26) }, tkeys: [{ x: HILL_T.x + (6), z: HILL_T.z + (18) }, { x: YARD_T.x + (30), z: YARD_T.z + (-30) }, { x: ROAD_T.x + (70), z: ROAD_T.z + (-10) }],
  trudy: { x: TOWN_T.x + (14), z: TOWN_T.z + (14) }, tpuzzles: [{ x: ROAD_T.x + (-40), z: ROAD_T.z + (40) }, { x: ROAD_T.x + (40), z: ROAD_T.z + (36) }, { x: TOWN_T.x + (6), z: TOWN_T.z + (-62) }], puzzleGuard: { x: ROAD_T.x + (8), z: ROAD_T.z + (30) },
  tim: { x: TOWN_T.x + (-14), z: TOWN_T.z + (22) }, tcars: [{ x: ROAD_T.x + (-62), z: ROAD_T.z + (-24) }, { x: MEADOW_T.x + (-10), z: MEADOW_T.z + (56) }, { x: LAKE_T.x + (30), z: LAKE_T.z + (56) }], carGuard: { x: MEADOW_T.x + (6), z: MEADOW_T.z + (40) },
  tia: { x: TOWN_T.x + (12), z: TOWN_T.z + (18) }, trent: { x: TOWN_T.x + (-4), z: TOWN_T.z + (-28) },
  // Land of S: Sabu's Kraal and six more stories
  sana: { x: TOWN_S.x + (-8), z: TOWN_S.z + (-12) }, shorns: [{ x: ROAD_S.x + (-48), z: ROAD_S.z + (12) }, { x: ROAD_S.x + (44), z: ROAD_S.z + (-18) }, { x: ROAD_S.x + (4), z: ROAD_S.z + (30) }],
  sGate: { x: GATE_S.x + (0), z: GATE_S.z + (10) }, sKraal: { x: KRAAL_S.x + (0), z: KRAAL_S.z + (14) }, sTownGuard: { x: TOWN_S.x + (-14), z: TOWN_S.z + (-20) }, sunRockGuard: { x: ROCK_S.x + (0), z: ROCK_S.z + (15) },
  sefu: { x: TOWN_S.x + (24), z: TOWN_S.z + (-3) }, sgourds: [{ x: PLAINS_S.x + (20), z: PLAINS_S.z + (14) }, { x: PLAINS_S.x + (-22), z: PLAINS_S.z + (18) }, { x: PLAINS_S.x + (4), z: PLAINS_S.z + (-24) }], gourdGuard: { x: PLAINS_S.x + (8), z: PLAINS_S.z + (-6) },
  samir: { x: BAOBAB_S.x + (14), z: BAOBAB_S.z + (20) }, sfruits: [{ x: BAOBAB_S.x + (-30), z: BAOBAB_S.z + (-30) }, { x: BAOBAB_S.x + (30), z: BAOBAB_S.z + (-24) }, { x: BAOBAB_S.x + (4), z: BAOBAB_S.z + (40) }], sfruitGuard: { x: BAOBAB_S.x + (-6), z: BAOBAB_S.z + (4) },
  sidi: { x: LAKE_S.x + (-12), z: LAKE_S.z + (18) }, sfeathers: [{ x: LAKE_S.x + (-40), z: LAKE_S.z + (-30) }, { x: LAKE_S.x + (46), z: LAKE_S.z + (-34) }, { x: LAKE_S.x + (6), z: LAKE_S.z + (40) }], featherGuard: { x: LAKE_S.x + (16), z: LAKE_S.z + (-6) },
  suri: { x: ROCK_S.x + (-18), z: ROCK_S.z + (26) }, sfires: [{ x: ROCK_S.x + (6), z: ROCK_S.z + (18) }, { x: BAOBAB_S.x + (30), z: BAOBAB_S.z + (-30) }, { x: ROAD_S.x + (70), z: ROAD_S.z + (-10) }],
  sade: { x: TOWN_S.x + (14), z: TOWN_S.z + (14) }, sbeads: [{ x: ROAD_S.x + (-40), z: ROAD_S.z + (40) }, { x: ROAD_S.x + (40), z: ROAD_S.z + (36) }, { x: TOWN_S.x + (6), z: TOWN_S.z + (-62) }], beadGuard: { x: ROAD_S.x + (8), z: ROAD_S.z + (30) },
  sol: { x: TOWN_S.x + (-14), z: TOWN_S.z + (22) }, sbabies: [{ x: ROAD_S.x + (-62), z: ROAD_S.z + (-24) }, { x: PLAINS_S.x + (-10), z: PLAINS_S.z + (56) }, { x: LAKE_S.x + (30), z: LAKE_S.z + (56) }], babyGuard: { x: PLAINS_S.x + (6), z: PLAINS_S.z + (40) },
  siri: { x: TOWN_S.x + (12), z: TOWN_S.z + (18) }, sheku: { x: TOWN_S.x + (-4), z: TOWN_S.z + (-28) },
  // Land of R: Rokko's Treetop Fortress and six more stories
  raya: { x: TOWN_R.x + (-8), z: TOWN_R.z + (-12) }, ridols: [{ x: ROAD_R.x + (-48), z: ROAD_R.z + (12) }, { x: ROAD_R.x + (44), z: ROAD_R.z + (-18) }, { x: ROAD_R.x + (4), z: ROAD_R.z + (30) }],
  rGate: { x: GATE_R.x + (0), z: GATE_R.z + (10) }, rFortress: { x: FORT_R.x + (0), z: FORT_R.z + (14) }, rTownGuard: { x: TOWN_R.x + (-14), z: TOWN_R.z + (-20) }, fallsGuard: { x: FALLS_R.x + (0), z: FALLS_R.z + (15) },
  rafi: { x: TOWN_R.x + (24), z: TOWN_R.z + (-3) }, rbaskets: [{ x: FERN_R.x + (20), z: FERN_R.z + (14) }, { x: FERN_R.x + (-22), z: FERN_R.z + (18) }, { x: FERN_R.x + (4), z: FERN_R.z + (-24) }], fruitGuard: { x: FERN_R.x + (8), z: FERN_R.z + (-6) },
  ronan: { x: RUINS_R.x + (14), z: RUINS_R.z + (20) }, rorchids: [{ x: RUINS_R.x + (-30), z: RUINS_R.z + (-30) }, { x: RUINS_R.x + (30), z: RUINS_R.z + (-24) }, { x: RUINS_R.x + (4), z: RUINS_R.z + (40) }], orchidGuard: { x: RUINS_R.x + (-6), z: RUINS_R.z + (4) },
  rio: { x: RIVER_R.x + (-12), z: RIVER_R.z + (18) }, rpaddles: [{ x: RIVER_R.x + (-40), z: RIVER_R.z + (-30) }, { x: RIVER_R.x + (46), z: RIVER_R.z + (-34) }, { x: RIVER_R.x + (6), z: RIVER_R.z + (40) }], paddleGuard: { x: RIVER_R.x + (16), z: RIVER_R.z + (-6) },
  rue: { x: FALLS_R.x + (-18), z: FALLS_R.z + (26) }, rcrystals: [{ x: FALLS_R.x + (6), z: FALLS_R.z + (18) }, { x: RUINS_R.x + (30), z: RUINS_R.z + (-30) }, { x: ROAD_R.x + (70), z: ROAD_R.z + (-10) }],
  rosie: { x: TOWN_R.x + (14), z: TOWN_R.z + (14) }, rfrogs: [{ x: ROAD_R.x + (-40), z: ROAD_R.z + (40) }, { x: ROAD_R.x + (40), z: ROAD_R.z + (36) }, { x: TOWN_R.x + (6), z: TOWN_R.z + (-62) }], frogGuard: { x: ROAD_R.x + (8), z: ROAD_R.z + (30) },
  remy: { x: TOWN_R.x + (-14), z: TOWN_R.z + (22) }, rmonkeys: [{ x: ROAD_R.x + (-62), z: ROAD_R.z + (-24) }, { x: FERN_R.x + (-10), z: FERN_R.z + (56) }, { x: RIVER_R.x + (30), z: RIVER_R.z + (56) }], monkeyGuard: { x: FERN_R.x + (6), z: FERN_R.z + (40) },
  rory: { x: TOWN_R.x + (12), z: TOWN_R.z + (18) }, rolf: { x: TOWN_R.x + (-4), z: TOWN_R.z + (-28) },
  // Land of Q: Qazar's Tomb and six more stories
  qira: { x: TOWN_Q.x + (-8), z: TOWN_Q.z + (-12) }, qscarabs: [{ x: ROAD_Q.x + (-48), z: ROAD_Q.z + (12) }, { x: ROAD_Q.x + (44), z: ROAD_Q.z + (-18) }, { x: ROAD_Q.x + (4), z: ROAD_Q.z + (30) }],
  qGate: { x: GATE_Q.x + (0), z: GATE_Q.z + (10) }, qTomb: { x: TOMB_Q.x + (0), z: TOMB_Q.z + (14) }, qTownGuard: { x: TOWN_Q.x + (-14), z: TOWN_Q.z + (-20) }, pyrGuard: { x: PYR_Q.x + (0), z: PYR_Q.z + (15) },
  qadir: { x: TOWN_Q.x + (24), z: TOWN_Q.z + (-3) }, qjars: [{ x: DUNES_Q.x + (20), z: DUNES_Q.z + (14) }, { x: DUNES_Q.x + (-22), z: DUNES_Q.z + (18) }, { x: DUNES_Q.x + (4), z: DUNES_Q.z + (-24) }], jarGuard: { x: DUNES_Q.x + (8), z: DUNES_Q.z + (-6) },
  qasim: { x: QUARRY_Q.x + (14), z: QUARRY_Q.z + (20) }, qtablets: [{ x: QUARRY_Q.x + (-30), z: QUARRY_Q.z + (-30) }, { x: QUARRY_Q.x + (30), z: QUARRY_Q.z + (-24) }, { x: QUARRY_Q.x + (4), z: QUARRY_Q.z + (40) }], tabletGuard: { x: QUARRY_Q.x + (-6), z: QUARRY_Q.z + (4) },
  qamar: { x: OASIS_Q.x + (-12), z: OASIS_Q.z + (18) }, qlotus: [{ x: OASIS_Q.x + (-40), z: OASIS_Q.z + (-30) }, { x: OASIS_Q.x + (46), z: OASIS_Q.z + (-34) }, { x: OASIS_Q.x + (6), z: OASIS_Q.z + (40) }], lotusGuard: { x: OASIS_Q.x + (16), z: OASIS_Q.z + (-6) },
  qetu: { x: PYR_Q.x + (-18), z: PYR_Q.z + (26) }, qtorches: [{ x: PYR_Q.x + (6), z: PYR_Q.z + (18) }, { x: QUARRY_Q.x + (30), z: QUARRY_Q.z + (-30) }, { x: ROAD_Q.x + (70), z: ROAD_Q.z + (-10) }],
  qiana: { x: TOWN_Q.x + (14), z: TOWN_Q.z + (14) }, qpapyrus: [{ x: ROAD_Q.x + (-40), z: ROAD_Q.z + (40) }, { x: ROAD_Q.x + (40), z: ROAD_Q.z + (36) }, { x: TOWN_Q.x + (6), z: TOWN_Q.z + (-62) }], scrollGuard: { x: ROAD_Q.x + (8), z: ROAD_Q.z + (30) },
  quentin: { x: TOWN_Q.x + (-14), z: TOWN_Q.z + (22) }, qcats: [{ x: ROAD_Q.x + (-62), z: ROAD_Q.z + (-24) }, { x: DUNES_Q.x + (-10), z: DUNES_Q.z + (56) }, { x: OASIS_Q.x + (30), z: OASIS_Q.z + (56) }], catGuard: { x: DUNES_Q.x + (6), z: DUNES_Q.z + (40) },
  quico: { x: TOWN_Q.x + (12), z: TOWN_Q.z + (18) }, qorin: { x: TOWN_Q.x + (-4), z: TOWN_Q.z + (-28) },
  // Land of O: Orrin's Owl Tower and six more stories
  olive: { x: TOWN_O.x + (-8), z: TOWN_O.z + (-12) }, oacorns: [{ x: ROAD_O.x + (-48), z: ROAD_O.z + (12) }, { x: ROAD_O.x + (44), z: ROAD_O.z + (-18) }, { x: ROAD_O.x + (4), z: ROAD_O.z + (30) }],
  oGate: { x: GATE_O.x + (0), z: GATE_O.z + (10) }, oTower: { x: TOWER_O.x + (0), z: TOWER_O.z + (14) }, oTownGuard: { x: TOWN_O.x + (-14), z: TOWN_O.z + (-20) }, owlGuard: { x: HILL_O.x + (0), z: HILL_O.z + (15) },
  otto: { x: TOWN_O.x + (24), z: TOWN_O.z + (-3) }, obaskets: [{ x: ORCHARD_O.x + (20), z: ORCHARD_O.z + (14) }, { x: ORCHARD_O.x + (-22), z: ORCHARD_O.z + (18) }, { x: ORCHARD_O.x + (4), z: ORCHARD_O.z + (-24) }], basketGuard: { x: ORCHARD_O.x + (8), z: ORCHARD_O.z + (-6) },
  olwen: { x: WOODS_O.x + (14), z: WOODS_O.z + (20) }, opumpkins: [{ x: WOODS_O.x + (-30), z: WOODS_O.z + (-30) }, { x: WOODS_O.x + (30), z: WOODS_O.z + (-24) }, { x: WOODS_O.x + (4), z: WOODS_O.z + (40) }], pumpGuard: { x: WOODS_O.x + (-6), z: WOODS_O.z + (4) },
  oscar: { x: POND_O.x + (-12), z: POND_O.z + (18) }, oducks: [{ x: POND_O.x + (-40), z: POND_O.z + (-30) }, { x: POND_O.x + (46), z: POND_O.z + (-34) }, { x: POND_O.x + (6), z: POND_O.z + (40) }], duckGuard: { x: POND_O.x + (16), z: POND_O.z + (-6) },
  opal: { x: HILL_O.x + (-18), z: HILL_O.z + (26) }, ocandles: [{ x: HILL_O.x + (6), z: HILL_O.z + (18) }, { x: WOODS_O.x + (30), z: WOODS_O.z + (-30) }, { x: ROAD_O.x + (70), z: ROAD_O.z + (-10) }],
  orla: { x: TOWN_O.x + (14), z: TOWN_O.z + (14) }, ohoney: [{ x: ROAD_O.x + (-40), z: ROAD_O.z + (40) }, { x: ROAD_O.x + (40), z: ROAD_O.z + (36) }, { x: TOWN_O.x + (6), z: TOWN_O.z + (-62) }], honeyGuard: { x: ROAD_O.x + (8), z: ROAD_O.z + (30) },
  owen: { x: TOWN_O.x + (-14), z: TOWN_O.z + (22) }, oowlets: [{ x: ROAD_O.x + (-62), z: ROAD_O.z + (-24) }, { x: ORCHARD_O.x + (-10), z: ORCHARD_O.z + (56) }, { x: POND_O.x + (30), z: POND_O.z + (56) }], owletGuard: { x: ORCHARD_O.x + (6), z: ORCHARD_O.z + (40) },
  odie: { x: TOWN_O.x + (12), z: TOWN_O.z + (18) }, oren: { x: TOWN_O.x + (-4), z: TOWN_O.z + (-28) },
  // Land of N: Norgul's Ice Palace and six more stories
  nora: { x: TOWN_N.x + (-8), z: TOWN_N.z + (-12) }, nstars: [{ x: SLED_N.x + (-48), z: SLED_N.z + (12) }, { x: SLED_N.x + (44), z: SLED_N.z + (-18) }, { x: SLED_N.x + (4), z: SLED_N.z + (30) }],
  nGate: { x: ICEGATE_N.x + (0), z: ICEGATE_N.z + (10) }, nPalace: { x: ICEPAL_N.x + (0), z: ICEPAL_N.z + (14) }, nTownGuard: { x: TOWN_N.x + (-14), z: TOWN_N.z + (-20) }, auroraGuard: { x: AURORA_N.x + (0), z: AURORA_N.z + (15) },
  nico: { x: TOWN_N.x + (24), z: TOWN_N.z + (-3) }, sleds: [{ x: SNOW_N.x + (20), z: SNOW_N.z + (14) }, { x: SNOW_N.x + (-22), z: SNOW_N.z + (18) }, { x: SNOW_N.x + (4), z: SNOW_N.z + (-24) }], sledGuard: { x: SNOW_N.x + (8), z: SNOW_N.z + (-6) },
  nell: { x: PINES_N.x + (14), z: PINES_N.z + (20) }, nlogs: [{ x: PINES_N.x + (-30), z: PINES_N.z + (-30) }, { x: PINES_N.x + (30), z: PINES_N.z + (-24) }, { x: PINES_N.x + (4), z: PINES_N.z + (40) }], logGuard: { x: PINES_N.x + (-6), z: PINES_N.z + (4) },
  ned: { x: LAKE_N.x + (-12), z: LAKE_N.z + (18) }, holes: [{ x: LAKE_N.x + (-40), z: LAKE_N.z + (-30) }, { x: LAKE_N.x + (46), z: LAKE_N.z + (-34) }, { x: LAKE_N.x + (6), z: LAKE_N.z + (40) }], holeGuard: { x: LAKE_N.x + (16), z: LAKE_N.z + (-6) },
  nova: { x: AURORA_N.x + (-18), z: AURORA_N.z + (26) }, nlanterns: [{ x: AURORA_N.x + (6), z: AURORA_N.z + (18) }, { x: PINES_N.x + (30), z: PINES_N.z + (-30) }, { x: SLED_N.x + (70), z: SLED_N.z + (-10) }],
  nancy: { x: TOWN_N.x + (14), z: TOWN_N.z + (14) }, mittens: [{ x: SLED_N.x + (-40), z: SLED_N.z + (40) }, { x: SLED_N.x + (40), z: SLED_N.z + (36) }, { x: TOWN_N.x + (6), z: TOWN_N.z + (-62) }], mittenGuard: { x: SLED_N.x + (8), z: SLED_N.z + (30) },
  norm: { x: TOWN_N.x + (-14), z: TOWN_N.z + (22) }, pups: [{ x: SLED_N.x + (-62), z: SLED_N.z + (-24) }, { x: SNOW_N.x + (-10), z: SNOW_N.z + (56) }, { x: LAKE_N.x + (30), z: LAKE_N.z + (56) }], pupGuard: { x: SNOW_N.x + (6), z: SNOW_N.z + (40) },
  nini: { x: TOWN_N.x + (12), z: TOWN_N.z + (18) }, nate: { x: TOWN_N.x + (-4), z: TOWN_N.z + (-28) },
  // Land of M: Mauler's Fortress and six more stories
  mira: { x: TOWN_M.x + (-8), z: TOWN_M.z + (-12) }, mcores: [{ x: ROAD_M.x + (-48), z: ROAD_M.z + (12) }, { x: ROAD_M.x + (44), z: ROAD_M.z + (-18) }, { x: ROAD_M.x + (4), z: ROAD_M.z + (30) }],
  mGate: { x: GATE_M.x + (0), z: GATE_M.z + (10) }, mFortress: { x: FORTRESS_M.x + (0), z: FORTRESS_M.z + (14) }, mTownGuard: { x: TOWN_M.x + (-14), z: TOWN_M.z + (-20) }, radarGuard: { x: RADAR_M.x + (0), z: RADAR_M.z + (15) },
  marco: { x: TOWN_M.x + (24), z: TOWN_M.z + (-3) }, rocks: [{ x: CRATERS_M.x + (20), z: CRATERS_M.z + (14) }, { x: CRATERS_M.x + (-22), z: CRATERS_M.z + (18) }, { x: CRATERS_M.x + (4), z: CRATERS_M.z + (-24) }], rockGuard: { x: CRATERS_M.x + (8), z: CRATERS_M.z + (-6) },
  mona: { x: QUARRY_M.x + (14), z: QUARRY_M.z + (20) }, mcrates: [{ x: QUARRY_M.x + (-30), z: QUARRY_M.z + (-30) }, { x: QUARRY_M.x + (30), z: QUARRY_M.z + (-24) }, { x: QUARRY_M.x + (4), z: QUARRY_M.z + (40) }], crateGuard: { x: QUARRY_M.x + (-6), z: QUARRY_M.z + (4) },
  milo: { x: SOLAR_M.x + (-12), z: SOLAR_M.z + (18) }, panels: [{ x: SOLAR_M.x + (-40), z: SOLAR_M.z + (-30) }, { x: SOLAR_M.x + (46), z: SOLAR_M.z + (-34) }, { x: SOLAR_M.x + (6), z: SOLAR_M.z + (40) }], panelGuard: { x: SOLAR_M.x + (16), z: SOLAR_M.z + (-6) },
  mabel: { x: RADAR_M.x + (-18), z: RADAR_M.z + (26) }, mbeacons: [{ x: RADAR_M.x + (6), z: RADAR_M.z + (18) }, { x: QUARRY_M.x + (30), z: QUARRY_M.z + (-30) }, { x: ROAD_M.x + (70), z: ROAD_M.z + (-10) }],
  molly: { x: TOWN_M.x + (14), z: TOWN_M.z + (14) }, cells: [{ x: ROAD_M.x + (-40), z: ROAD_M.z + (40) }, { x: ROAD_M.x + (40), z: ROAD_M.z + (36) }, { x: TOWN_M.x + (6), z: TOWN_M.z + (-62) }], cellGuard: { x: ROAD_M.x + (8), z: ROAD_M.z + (30) },
  mack: { x: TOWN_M.x + (-14), z: TOWN_M.z + (22) }, bunnies: [{ x: ROAD_M.x + (-62), z: ROAD_M.z + (-24) }, { x: CRATERS_M.x + (-10), z: CRATERS_M.z + (56) }, { x: SOLAR_M.x + (30), z: SOLAR_M.z + (56) }], bunnyGuard: { x: CRATERS_M.x + (6), z: CRATERS_M.z + (40) },
  mimi: { x: TOWN_M.x + (12), z: TOWN_M.z + (18) }, max: { x: TOWN_M.x + (-4), z: TOWN_M.z + (-28) },
  // Land of L: Lorcan's Palace and six more stories
  lyra: { x: TOWN_L.x + (-8), z: TOWN_L.z + (-12) }, lbanners: [{ x: ROAD_L.x + (-48), z: ROAD_L.z + (12) }, { x: ROAD_L.x + (44), z: ROAD_L.z + (-18) }, { x: ROAD_L.x + (4), z: ROAD_L.z + (30) }],
  lGate: { x: GATE_L.x + (0), z: GATE_L.z + (10) }, lPalace: { x: PALACE_L.x + (0), z: PALACE_L.z + (14) }, lTownGuard: { x: TOWN_L.x + (-14), z: TOWN_L.z + (-20) }, lTempleGuard: { x: TEMPLE_L.x + (0), z: TEMPLE_L.z + (15) },
  leo: { x: TOWN_L.x + (24), z: TOWN_L.z + (-3) }, lpearls: [{ x: CORAL_L.x + (20), z: CORAL_L.z + (14) }, { x: CORAL_L.x + (-22), z: CORAL_L.z + (18) }, { x: CORAL_L.x + (4), z: CORAL_L.z + (-24) }], coralGuard: { x: CORAL_L.x + (8), z: CORAL_L.z + (-6) },
  lena: { x: KELP_L.x + (14), z: KELP_L.z + (20) }, kelps: [{ x: KELP_L.x + (-30), z: KELP_L.z + (-30) }, { x: KELP_L.x + (30), z: KELP_L.z + (-24) }, { x: KELP_L.x + (4), z: KELP_L.z + (40) }], kelpGuard: { x: KELP_L.x + (-6), z: KELP_L.z + (4) },
  lars: { x: LAGOON_L.x + (-12), z: LAGOON_L.z + (18) }, bubbles: [{ x: LAGOON_L.x + (-40), z: LAGOON_L.z + (-30) }, { x: LAGOON_L.x + (46), z: LAGOON_L.z + (-34) }, { x: LAGOON_L.x + (6), z: LAGOON_L.z + (40) }], lagoonGuardL: { x: LAGOON_L.x + (16), z: LAGOON_L.z + (-6) },
  luka: { x: TEMPLE_L.x + (-18), z: TEMPLE_L.z + (26) }, lamps: [{ x: TEMPLE_L.x + (6), z: TEMPLE_L.z + (18) }, { x: KELP_L.x + (30), z: KELP_L.z + (-30) }, { x: ROAD_L.x + (70), z: ROAD_L.z + (-10) }],
  lily: { x: TOWN_L.x + (14), z: TOWN_L.z + (14) }, lshells: [{ x: ROAD_L.x + (-40), z: ROAD_L.z + (40) }, { x: ROAD_L.x + (40), z: ROAD_L.z + (36) }, { x: TOWN_L.x + (6), z: TOWN_L.z + (-62) }], shellGuard: { x: ROAD_L.x + (8), z: ROAD_L.z + (30) },
  lola: { x: TOWN_L.x + (-14), z: TOWN_L.z + (22) }, fishes: [{ x: ROAD_L.x + (-62), z: ROAD_L.z + (-24) }, { x: CORAL_L.x + (-10), z: CORAL_L.z + (56) }, { x: LAGOON_L.x + (30), z: LAGOON_L.z + (56) }], fishGuard: { x: CORAL_L.x + (6), z: CORAL_L.z + (40) },
  lulu: { x: TOWN_L.x + (12), z: TOWN_L.z + (18) }, lex: { x: TOWN_L.x + (-4), z: TOWN_L.z + (-28) },
  // Land of K (the kingdom of knights): Kragor's Castle and six more stories
  kaspar: { x: TOWN_K.x - 8, z: TOWN_K.z - 12 }, kbanners: [{ x: ROAD_K.x - 48, z: ROAD_K.z + 12 }, { x: ROAD_K.x + 44, z: ROAD_K.z - 18 }, { x: ROAD_K.x + 4, z: ROAD_K.z + 30 }],
  kGate: { x: GATE_K.x, z: GATE_K.z + 10 }, kcastle: { x: CASTLE_K.x, z: CASTLE_K.z + 14 }, kTownGuard: { x: TOWN_K.x - 14, z: TOWN_K.z - 20 }, towerGuard: { x: WATCH_K.x, z: WATCH_K.z + 15 },
  kate: { x: TOWN_K.x + 24, z: TOWN_K.z - 3 }, lances: [{ x: JOUST_K.x + 20, z: JOUST_K.z + 14 }, { x: JOUST_K.x - 22, z: JOUST_K.z + 18 }, { x: JOUST_K.x + 4, z: JOUST_K.z - 24 }], lanceGuard: { x: JOUST_K.x + 8, z: JOUST_K.z - 6 },
  karl: { x: FOREST_K.x + 14, z: FOREST_K.z + 20 }, ingots: [{ x: FOREST_K.x - 30, z: FOREST_K.z - 30 }, { x: FOREST_K.x + 30, z: FOREST_K.z - 24 }, { x: FOREST_K.x + 4, z: FOREST_K.z + 40 }], forgeGuard: { x: FOREST_K.x - 6, z: FOREST_K.z + 4 },
  kevin: { x: LAKE_K.x - 12, z: LAKE_K.z + 18 }, rods: [{ x: LAKE_K.x - 40, z: LAKE_K.z - 30 }, { x: LAKE_K.x + 46, z: LAKE_K.z - 34 }, { x: LAKE_K.x + 6, z: LAKE_K.z + 40 }], lakeGuard: { x: LAKE_K.x + 16, z: LAKE_K.z - 6 },
  kyle: { x: WATCH_K.x - 18, z: WATCH_K.z + 26 }, kbeacons: [{ x: WATCH_K.x + 6, z: WATCH_K.z + 18 }, { x: FOREST_K.x + 30, z: FOREST_K.z - 30 }, { x: ROAD_K.x + 70, z: ROAD_K.z - 10 }],
  kitty: { x: TOWN_K.x + 14, z: TOWN_K.z + 14 }, flour: [{ x: ROAD_K.x - 40, z: ROAD_K.z + 40 }, { x: ROAD_K.x + 40, z: ROAD_K.z + 36 }, { x: TOWN_K.x + 6, z: TOWN_K.z - 62 }], flourGuard: { x: ROAD_K.x + 8, z: ROAD_K.z + 30 },
  kelda: { x: TOWN_K.x - 14, z: TOWN_K.z + 22 }, sheep: [{ x: ROAD_K.x - 62, z: ROAD_K.z - 24 }, { x: JOUST_K.x - 10, z: JOUST_K.z + 56 }, { x: LAKE_K.x + 30, z: LAKE_K.z + 56 }], sheepGuard: { x: JOUST_K.x + 6, z: JOUST_K.z + 40 },
  kip: { x: TOWN_K.x + 12, z: TOWN_K.z + 18 }, kurt: { x: TOWN_K.x - 4, z: TOWN_K.z - 28 },
  // Land of H (Hawaii long ago): Hakoa's Volcano and six more stories
  hoku: { x: VILLAGE_H.x - 8, z: VILLAGE_H.z - 12 }, conchs: [{ x: TRAIL_H.x - 48, z: TRAIL_H.z + 12 }, { x: TRAIL_H.x + 44, z: TRAIL_H.z - 18 }, { x: TRAIL_H.x + 4, z: TRAIL_H.z + 30 }],
  hGate: { x: GATE_H.x, z: GATE_H.z + 10 }, volcano: { x: VOLCANO_H.x, z: VOLCANO_H.z + 14 }, hVillageGuard: { x: VILLAGE_H.x, z: VILLAGE_H.z - 34 }, tikiGuard: { x: TIKI_H.x, z: TIKI_H.z + 15 },
  halia: { x: VILLAGE_H.x + 24, z: VILLAGE_H.z - 3 }, flowers: [{ x: JUNGLE_H.x + 20, z: JUNGLE_H.z + 14 }, { x: JUNGLE_H.x - 22, z: JUNGLE_H.z + 18 }, { x: JUNGLE_H.x + 4, z: JUNGLE_H.z - 24 }], flowerGuard: { x: JUNGLE_H.x + 8, z: JUNGLE_H.z - 6 },
  haku: { x: BEACH_H.x - 10, z: BEACH_H.z + 6 }, boards: [{ x: BEACH_H.x - 44, z: BEACH_H.z - 40 }, { x: BEACH_H.x + 48, z: BEACH_H.z - 36 }, { x: BEACH_H.x + 6, z: BEACH_H.z - 62 }], hBeachGuard: { x: BEACH_H.x, z: BEACH_H.z + 16 },
  hau: { x: LAGOON_H.x - 10, z: LAGOON_H.z + 6 }, paddles: [{ x: LAGOON_H.x - 40, z: LAGOON_H.z - 30 }, { x: LAGOON_H.x + 46, z: LAGOON_H.z - 34 }, { x: LAGOON_H.x + 6, z: LAGOON_H.z + 40 }], lagoonGuard: { x: LAGOON_H.x + 16, z: LAGOON_H.z - 6 },
  hiko: { x: TIKI_H.x - 18, z: TIKI_H.z + 26 }, torches: [{ x: TIKI_H.x + 6, z: TIKI_H.z + 18 }, { x: JUNGLE_H.x + 30, z: JUNGLE_H.z - 30 }, { x: TRAIL_H.x + 70, z: TRAIL_H.z - 10 }],
  hina: { x: BEACH_H.x + 14, z: BEACH_H.z + 12 }, nets: [{ x: BEACH_H.x - 30, z: BEACH_H.z + 34 }, { x: LAGOON_H.x - 40, z: LAGOON_H.z + 30 }, { x: VILLAGE_H.x + 6, z: VILLAGE_H.z - 62 }], netGuard: { x: BEACH_H.x + 8, z: BEACH_H.z + 30 },
  hale: { x: VILLAGE_H.x - 14, z: VILLAGE_H.z + 22 }, turtles: [{ x: JUNGLE_H.x + 40, z: JUNGLE_H.z + 30 }, { x: BEACH_H.x - 40, z: BEACH_H.z + 60 }, { x: BEACH_H.x + 30, z: BEACH_H.z - 50 }], turtleGuard: { x: BEACH_H.x - 6, z: BEACH_H.z + 46 },
  hulu: { x: VILLAGE_H.x + 12, z: VILLAGE_H.z + 18 }, hemi: { x: VILLAGE_H.x - 4, z: VILLAGE_H.z - 28 },
  pip: { x: TOWN_P.x - 14, z: TOWN_P.z + 4 },
  pierPost: { x: PIER_P.x, z: PIER_P.z + PIER_P.len / 2 + 8 },
  fort: { x: FORT_P.x, z: FORT_P.z },
  seaPost: { x: PIER_P.x, z: PIER_P.z },
  maps: [{ x: PCC.x - 120, z: PCC.z - 50 }, { x: PCC.x + 130, z: PCC.z - 50 }, { x: PCC.x - 30, z: PCC.z + 120 }],
};
