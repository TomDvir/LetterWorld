import { PIRATE_ISLETS } from './isles';
import { VILLAGE_J, DOJO_J, PADDY_J, TEMPLE_J, BAMBOO_J, CHERRY_J, GATE_J, CASTLE_J, LAND_J_RADIUS } from './landJ';
import { LAND_J_CENTER, LAND_H_CENTER, LAND_K_CENTER, LAND_L_CENTER, LAND_M_CENTER, LAND_N_CENTER, LAND_O_CENTER, LAND_Q_CENTER, LAND_R_CENTER, LAND_S_CENTER, LAND_T_CENTER, LAND_U_CENTER, LAND_V_CENTER, LAND_W_CENTER, LAND_X_CENTER, LAND_Y_CENTER } from './lands';
import { VILLAGE_H, BEACH_H, LAGOON_H, TIKI_H, JUNGLE_H, TRAIL_H, GATE_H, VOLCANO_H, LAND_H_RADIUS } from './landH';
import { TOWN_K, JOUST_K, LAKE_K, WATCH_K, FOREST_K, ROAD_K, GATE_K, CASTLE_K } from './landK';
import { TOWN_L, CORAL_L, LAGOON_L, TEMPLE_L, KELP_L, ROAD_L, GATE_L, PALACE_L } from './landL';
import { TOWN_M, CRATERS_M, SOLAR_M, RADAR_M, QUARRY_M, ROAD_M, GATE_M, FORTRESS_M } from './landM';
import { TOWN_N, SNOW_N, LAKE_N, AURORA_N, PINES_N, SLED_N, ICEGATE_N, ICEPAL_N } from './landN';
import { TOWN_O, ORCHARD_O, POND_O, HILL_O, WOODS_O, ROAD_O, GATE_O, TOWER_O } from './landO';
import { TOWN_Q, DUNES_Q, OASIS_Q, PYR_Q, QUARRY_Q, ROAD_Q, GATE_Q, TOMB_Q } from './landQ';
import { TOWN_R, FERN_R, RIVER_R, FALLS_R, RUINS_R, ROAD_R, GATE_R, FORT_R } from './landR';
import { TOWN_S, PLAINS_S, LAKE_S, ROCK_S, BAOBAB_S, ROAD_S, GATE_S, KRAAL_S } from './landSafari';
import { TOWN_T, MEADOW_T, LAKE_T, HILL_T, YARD_T, ROAD_T, GATE_T, CASTLE_T } from './landT';
import { TOWN_U, CAVERN_U, LAKE_U, RIDGE_U, QUARRY_U, ROAD_U, GATE_U, HOLD_U } from './landU';
import { TOWN_V, FARM_V, FJORD_V, HILL_V, FOREST_V, ROAD_V, GATE_V, HALL_V } from './landV';
import { TOWN_W, GARDEN_W, LAKE_W, HILL_W, WOOD_W, ROAD_W, GATE_W, TOWER_W } from './landW';
import { TOWN_X, FIELD_X, LAKE_X, HILL_X, CRASH_X, ROAD_X, GATE_X, SHIP_X } from './landX';
import { TOWN_Y, PASTURE_Y, LAKE_Y, PEAK_Y, VALLEY_Y, ROAD_Y, GATE_Y, DEN_Y } from './landY';
import { AIRFIELD_I, BUNKER_I, CAMP_I, FRONT_I, HILL_I, NO_MANS_LAND_I, TANK_PARK_I, VILLAGE_I, LAND_I_RADIUS } from './landI';
import { HAMLETS, PONDS } from './hamlets';
import { KEEP, SMITHY, CAVE } from './placesD';
import { MARKET_E } from './placesE';
import { BASE_G, CRATER_G, GARDEN_G, LANDING_G, NEST_G, OBSERVATORY_G, PAD_G } from './terrain';
import { LAND_G_CENTER, GATE_G, LAND_P_CENTER, LAND_I_CENTER } from './lands';
import { BAY_P, CAMP_P, FORT_P, ISLAND_P, JUNGLE_P, PIER_P, TOWN_P } from './terrain';
import { CANYON, DRY_GULCH, HIDEOUT, MINE_F, RANCH, STATION_F, TOWN_F } from './terrain';
import { COVE, HARBOUR, JUNGLE, LIGHTHOUSE, NEW_SHORE, PALACE, PIER, TOWN_E, HILL_E } from './terrain';
import { CASTLE, DARK_FOREST, FARMLAND, KNIGHT_CAMP, LAIR, PEAK, TOWN_D } from './terrain';
import { SIDE } from './sidePlaces';
import { BEAR_WOODS, FARMS, FORGE, HILLFORT, MOOT, ARENA, BANDIT_CAMP, CAVE_MOUND, CITY_HALL, COLOSSEUM, CONTROL_ROOM, FACTORIES, TOWER, FOREST, FORUM, MEADOW, PARK, STATION, TOWER_PLAZA, VILLAGE, VOLCANO, WOLF_HILLS } from './terrain';
import { GATE_F_WEST, GATE_E_WEST, GATE_F, LAND_F_CENTER, LAND_E_CENTER, GATE_D_WEST, GATE_E, GATE_B_WEST, GATE_D, LAND_D_CENTER, GATE_A, GATE_A_WEST, GATE_B, GATE_C, GATE_C_EAST, GATE_Z, LAND_B_CENTER, LAND_C_CENTER, LAND_WAKE, LAND_Z_CENTER, type LandId, landAt } from './lands';
import { factoryFront } from './cityZ';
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
/** A spot a few metres in front of the sealed east gate of the Land of C (for tests). */
export const GATE_C_EAST_APPROACH = { x: GATE_C_EAST.x - 8, z: GATE_C_EAST.z };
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
  // ponds
  ...PONDS.map((p) => ({ id: p.id, name: p.id === 'a_pond' ? 'Mirror Pond' : p.id === 'b_pond' ? 'Reed Pond' : 'Lily Pond', x: p.x, z: p.z, r: p.r + 6 })),
  // second villages
  ...HAMLETS.map((h) => ({ id: h.id, name: h.name, x: h.x, z: h.z, r: h.r + 8 })),
  // Land of G
  { id: 'g_nest', name: "Napoleon's Camp", x: NEST_G.x, z: NEST_G.z, r: NEST_G.r + 22 },
  { id: 'g_crater', name: 'The Great Battlefield', x: CRATER_G.x, z: CRATER_G.z, r: CRATER_G.r + 12 },
  { id: 'g_landing', name: 'Hill of Glory', x: LANDING_G.x, z: LANDING_G.z, r: LANDING_G.r + 14 },
  { id: 'g_pad', name: 'The Battery', x: PAD_G.x, z: PAD_G.z, r: PAD_G.r + 12 },
  { id: 'g_obs', name: 'Windmill Hill', x: OBSERVATORY_G.x, z: OBSERVATORY_G.z, r: OBSERVATORY_G.r + 18 },
  { id: 'g_garden', name: 'The Vineyard', x: GARDEN_G.x, z: GARDEN_G.z, r: GARDEN_G.r + 14 },
  { id: 'g_base', name: 'Grandville', x: BASE_G.x, z: BASE_G.z, r: 85 },
  // Land of P
  ...PIRATE_ISLETS.map((i) => ({ id: 'isle_' + i.id, name: i.name, x: i.x, z: i.z, r: i.r })),
  { id: 'p_fort', name: 'Skull Fortress', x: FORT_P.x, z: FORT_P.z, r: FORT_P.r + 20 },
  { id: 'p_bay', name: 'Treasure Bay', x: BAY_P.x, z: BAY_P.z, r: BAY_P.r + 16 },
  { id: 'p_camp', name: 'Pirate Camp', x: CAMP_P.x, z: CAMP_P.z, r: CAMP_P.r + 14 },
  { id: 'p_jungle', name: 'Parrot Jungle', x: JUNGLE_P.x, z: JUNGLE_P.z, r: JUNGLE_P.r + 6 },
  { id: 'p_town', name: 'Port Skull', x: TOWN_P.x, z: TOWN_P.z, r: 85 },
  // Land of I
  { id: 'y_den', name: "Yarok's Ice Den", x: DEN_Y.x, z: DEN_Y.z, r: DEN_Y.r + 12 },
  { id: 'y_gate', name: "Yew Gate", x: GATE_Y.x, z: GATE_Y.z, r: GATE_Y.r },
  { id: 'y_peak', name: "Yodel Peak", x: PEAK_Y.x, z: PEAK_Y.z, r: PEAK_Y.r },
  { id: 'y_valley', name: "Yarrow Valley", x: VALLEY_Y.x, z: VALLEY_Y.z, r: VALLEY_Y.r },
  { id: 'y_lake', name: "Yonder Lake", x: LAKE_Y.x, z: LAKE_Y.z, r: LAKE_Y.r },
  { id: 'y_pasture', name: "Yak Pasture", x: PASTURE_Y.x, z: PASTURE_Y.z, r: PASTURE_Y.r },
  { id: 'y_road', name: "Yonder Pass", x: ROAD_Y.x, z: ROAD_Y.z, r: ROAD_Y.r },
  { id: 'y_town', name: "Yakton Village", x: TOWN_Y.x, z: TOWN_Y.z, r: TOWN_Y.r + 30 },
  { id: 'x_ship', name: "Xarg's Mothership", x: SHIP_X.x, z: SHIP_X.z, r: SHIP_X.r + 12 },
  { id: 'x_gate', name: "X-Gate", x: GATE_X.x, z: GATE_X.z, r: GATE_X.r },
  { id: 'x_hill', name: "X-Ray Hill", x: HILL_X.x, z: HILL_X.z, r: HILL_X.r },
  { id: 'x_crash', name: "Crash Site", x: CRASH_X.x, z: CRASH_X.z, r: CRASH_X.r },
  { id: 'x_lake', name: "Xenon Lake", x: LAKE_X.x, z: LAKE_X.z, r: LAKE_X.r },
  { id: 'x_field', name: "Xylo Fields", x: FIELD_X.x, z: FIELD_X.z, r: FIELD_X.r },
  { id: 'x_road', name: "X-Trail", x: ROAD_X.x, z: ROAD_X.z, r: ROAD_X.r },
  { id: 'x_town', name: "Xeno Base", x: TOWN_X.x, z: TOWN_X.z, r: TOWN_X.r + 30 },
  { id: 'w_tower', name: "Wyndrel's Tower", x: TOWER_W.x, z: TOWER_W.z, r: TOWER_W.r + 12 },
  { id: 'w_gate', name: "Warding Gate", x: GATE_W.x, z: GATE_W.z, r: GATE_W.r },
  { id: 'w_hill', name: "Wonder Hill", x: HILL_W.x, z: HILL_W.z, r: HILL_W.r },
  { id: 'w_wood', name: "Willow Wood", x: WOOD_W.x, z: WOOD_W.z, r: WOOD_W.r },
  { id: 'w_lake', name: "Wishing Lake", x: LAKE_W.x, z: LAKE_W.z, r: LAKE_W.r },
  { id: 'w_garden', name: "Whisper Garden", x: GARDEN_W.x, z: GARDEN_W.z, r: GARDEN_W.r },
  { id: 'w_road', name: "Wand Road", x: ROAD_W.x, z: ROAD_W.z, r: ROAD_W.r },
  { id: 'w_town', name: "Wandmere Village", x: TOWN_W.x, z: TOWN_W.z, r: TOWN_W.r + 30 },
  { id: 'v_hall', name: "Valdor's Great Hall", x: HALL_V.x, z: HALL_V.z, r: HALL_V.r + 12 },
  { id: 'v_gate', name: "Valknut Gate", x: GATE_V.x, z: GATE_V.z, r: GATE_V.r },
  { id: 'v_hill', name: "Vigil Hill", x: HILL_V.x, z: HILL_V.z, r: HILL_V.r },
  { id: 'v_forest', name: "Valkyrie Forest", x: FOREST_V.x, z: FOREST_V.z, r: FOREST_V.r },
  { id: 'v_fjord', name: "Viking Fjord", x: FJORD_V.x, z: FJORD_V.z, r: FJORD_V.r },
  { id: 'v_farm', name: "Valley Farm", x: FARM_V.x, z: FARM_V.z, r: FARM_V.r },
  { id: 'v_road', name: "Vorn Road", x: ROAD_V.x, z: ROAD_V.z, r: ROAD_V.r },
  { id: 'v_town', name: "Vallen Village", x: TOWN_V.x, z: TOWN_V.z, r: TOWN_V.r + 30 },
  { id: 'u_hold', name: "Ulgor's Deep Hold", x: HOLD_U.x, z: HOLD_U.z, r: HOLD_U.r + 12 },
  { id: 'u_gate', name: "Under Gate", x: GATE_U.x, z: GATE_U.z, r: GATE_U.r },
  { id: 'u_ridge', name: "Upper Ridge", x: RIDGE_U.x, z: RIDGE_U.z, r: RIDGE_U.r },
  { id: 'u_quarry', name: "Ore Quarry", x: QUARRY_U.x, z: QUARRY_U.z, r: QUARRY_U.r },
  { id: 'u_lake', name: "Umber Lake", x: LAKE_U.x, z: LAKE_U.z, r: LAKE_U.r },
  { id: 'u_cavern', name: "Ruby Cavern", x: CAVERN_U.x, z: CAVERN_U.z, r: CAVERN_U.r },
  { id: 'u_road', name: "Minecart Road", x: ROAD_U.x, z: ROAD_U.z, r: ROAD_U.r },
  { id: 'u_town', name: "Underhill Village", x: TOWN_U.x, z: TOWN_U.z, r: TOWN_U.r + 30 },
  { id: 't_castle', name: "Tobor's Toy Castle", x: CASTLE_T.x, z: CASTLE_T.z, r: CASTLE_T.r + 12 },
  { id: 't_gate', name: "Tin Gate", x: GATE_T.x, z: GATE_T.z, r: GATE_T.r },
  { id: 't_hill', name: "Tumble Hill", x: HILL_T.x, z: HILL_T.z, r: HILL_T.r },
  { id: 't_yard', name: "Train Yard", x: YARD_T.x, z: YARD_T.z, r: YARD_T.r },
  { id: 't_lake', name: "Tub Lake", x: LAKE_T.x, z: LAKE_T.z, r: LAKE_T.r },
  { id: 't_meadow', name: "Teddy Meadow", x: MEADOW_T.x, z: MEADOW_T.z, r: MEADOW_T.r },
  { id: 't_road', name: "Track Road", x: ROAD_T.x, z: ROAD_T.z, r: ROAD_T.r },
  { id: 't_town', name: "Tinkerton Village", x: TOWN_T.x, z: TOWN_T.z, r: TOWN_T.r + 30 },
  { id: 's_kraal', name: "Sabu's Kraal", x: KRAAL_S.x, z: KRAAL_S.z, r: KRAAL_S.r + 12 },
  { id: 's_gate', name: "Spear Gate", x: GATE_S.x, z: GATE_S.z, r: GATE_S.r },
  { id: 's_rock', name: "Sunrise Rock", x: ROCK_S.x, z: ROCK_S.z, r: ROCK_S.r },
  { id: 's_baobab', name: "Baobab Grove", x: BAOBAB_S.x, z: BAOBAB_S.z, r: BAOBAB_S.r },
  { id: 's_lake', name: "Salt Lake", x: LAKE_S.x, z: LAKE_S.z, r: LAKE_S.r },
  { id: 's_plains', name: "Sunset Plains", x: PLAINS_S.x, z: PLAINS_S.z, r: PLAINS_S.r },
  { id: 's_road', name: "Safari Trail", x: ROAD_S.x, z: ROAD_S.z, r: ROAD_S.r },
  { id: 's_town', name: "Serengo Village", x: TOWN_S.x, z: TOWN_S.z, r: TOWN_S.r + 30 },
  { id: 'r_fort', name: "Rokko's Treetop Fortress", x: FORT_R.x, z: FORT_R.z, r: FORT_R.r + 12 },
  { id: 'r_gate', name: "Vine Gate", x: GATE_R.x, z: GATE_R.z, r: GATE_R.r },
  { id: 'r_falls', name: "Rainbow Falls", x: FALLS_R.x, z: FALLS_R.z, r: FALLS_R.r },
  { id: 'r_ruins', name: "Mossy Ruins", x: RUINS_R.x, z: RUINS_R.z, r: RUINS_R.r },
  { id: 'r_river', name: "Rapids River", x: RIVER_R.x, z: RIVER_R.z, r: RIVER_R.r },
  { id: 'r_fern', name: "Fern Gully", x: FERN_R.x, z: FERN_R.z, r: FERN_R.r },
  { id: 'r_road', name: "Jungle Path", x: ROAD_R.x, z: ROAD_R.z, r: ROAD_R.r },
  { id: 'r_town', name: "Rootwick Village", x: TOWN_R.x, z: TOWN_R.z, r: TOWN_R.r + 30 },
  { id: 'q_tomb', name: "Qazar's Tomb", x: TOMB_Q.x, z: TOMB_Q.z, r: TOMB_Q.r + 12 },
  { id: 'q_gate', name: "Sun Gate", x: GATE_Q.x, z: GATE_Q.z, r: GATE_Q.r },
  { id: 'q_pyramid', name: "Pyramid Hill", x: PYR_Q.x, z: PYR_Q.z, r: PYR_Q.r },
  { id: 'q_quarry', name: "Quarry", x: QUARRY_Q.x, z: QUARRY_Q.z, r: QUARRY_Q.r },
  { id: 'q_oasis', name: "Qasr Oasis", x: OASIS_Q.x, z: OASIS_Q.z, r: OASIS_Q.r },
  { id: 'q_dunes', name: "Golden Dunes", x: DUNES_Q.x, z: DUNES_Q.z, r: DUNES_Q.r },
  { id: 'q_road', name: "Sand Road", x: ROAD_Q.x, z: ROAD_Q.z, r: ROAD_Q.r },
  { id: 'q_town', name: "Qadira Village", x: TOWN_Q.x, z: TOWN_Q.z, r: TOWN_Q.r + 30 },
  { id: 'o_tower', name: "Orrin's Owl Tower", x: TOWER_O.x, z: TOWER_O.z, r: TOWER_O.r + 12 },
  { id: 'o_gate', name: "Orchard Gate", x: GATE_O.x, z: GATE_O.z, r: GATE_O.r },
  { id: 'o_hill', name: "Owl Hill", x: HILL_O.x, z: HILL_O.z, r: HILL_O.r },
  { id: 'o_woods', name: "Oak Woods", x: WOODS_O.x, z: WOODS_O.z, r: WOODS_O.r },
  { id: 'o_pond', name: "Otter Pond", x: POND_O.x, z: POND_O.z, r: POND_O.r },
  { id: 'o_orchard', name: "Apple Orchard", x: ORCHARD_O.x, z: ORCHARD_O.z, r: ORCHARD_O.r },
  { id: 'o_road', name: "Harvest Road", x: ROAD_O.x, z: ROAD_O.z, r: ROAD_O.r },
  { id: 'o_town', name: "Oakhaven Village", x: TOWN_O.x, z: TOWN_O.z, r: TOWN_O.r + 30 },
  { id: 'n_palace', name: "Norgul's Ice Palace", x: ICEPAL_N.x, z: ICEPAL_N.z, r: ICEPAL_N.r + 12 },
  { id: 'n_gate', name: "Ice Gate", x: ICEGATE_N.x, z: ICEGATE_N.z, r: ICEGATE_N.r },
  { id: 'n_aurora', name: "Aurora Hill", x: AURORA_N.x, z: AURORA_N.z, r: AURORA_N.r },
  { id: 'n_pines', name: "Pine Forest", x: PINES_N.x, z: PINES_N.z, r: PINES_N.r },
  { id: 'n_lake', name: "Frozen Lake", x: LAKE_N.x, z: LAKE_N.z, r: LAKE_N.r },
  { id: 'n_snow', name: "Snow Fields", x: SNOW_N.x, z: SNOW_N.z, r: SNOW_N.r },
  { id: 'n_sled', name: "Sled Road", x: SLED_N.x, z: SLED_N.z, r: SLED_N.r },
  { id: 'n_town', name: "Nordvik Village", x: TOWN_N.x, z: TOWN_N.z, r: TOWN_N.r + 30 },
  { id: 'm_fortress', name: "Mauler's Fortress", x: FORTRESS_M.x, z: FORTRESS_M.z, r: FORTRESS_M.r + 12 },
  { id: 'm_gate', name: "Airlock Gate", x: GATE_M.x, z: GATE_M.z, r: GATE_M.r },
  { id: 'm_radar', name: "Radar Hill", x: RADAR_M.x, z: RADAR_M.z, r: RADAR_M.r },
  { id: 'm_quarry', name: "Mining Quarry", x: QUARRY_M.x, z: QUARRY_M.z, r: QUARRY_M.r },
  { id: 'm_solar', name: "Solar Farm", x: SOLAR_M.x, z: SOLAR_M.z, r: SOLAR_M.r },
  { id: 'm_craters', name: "Crater Fields", x: CRATERS_M.x, z: CRATERS_M.z, r: CRATERS_M.r },
  { id: 'm_road', name: "Rover Road", x: ROAD_M.x, z: ROAD_M.z, r: ROAD_M.r },
  { id: 'm_town', name: "Meridian Base", x: TOWN_M.x, z: TOWN_M.z, r: TOWN_M.r + 30 },
  { id: 'l_palace', name: "Lorcan's Palace", x: PALACE_L.x, z: PALACE_L.z, r: PALACE_L.r + 12 },
  { id: 'l_gate', name: "Trident Gate", x: GATE_L.x, z: GATE_L.z, r: GATE_L.r },
  { id: 'l_temple', name: "Temple Hill", x: TEMPLE_L.x, z: TEMPLE_L.z, r: TEMPLE_L.r },
  { id: 'l_kelp', name: "Kelp Forest", x: KELP_L.x, z: KELP_L.z, r: KELP_L.r },
  { id: 'l_lagoon', name: "Pearl Lagoon", x: LAGOON_L.x, z: LAGOON_L.z, r: LAGOON_L.r },
  { id: 'l_coral', name: "Coral Gardens", x: CORAL_L.x, z: CORAL_L.z, r: CORAL_L.r },
  { id: 'l_road', name: "Sunken Road", x: ROAD_L.x, z: ROAD_L.z, r: ROAD_L.r },
  { id: 'l_town', name: "Lumina City", x: TOWN_L.x, z: TOWN_L.z, r: TOWN_L.r + 30 },
  { id: 'k_castle', name: "Kragor's Castle", x: CASTLE_K.x, z: CASTLE_K.z, r: CASTLE_K.r + 12 },
  { id: 'k_gate', name: 'Castle Gate', x: GATE_K.x, z: GATE_K.z, r: GATE_K.r },
  { id: 'k_watch', name: 'Watchtower Hill', x: WATCH_K.x, z: WATCH_K.z, r: WATCH_K.r },
  { id: 'k_forest', name: "Knight's Forest", x: FOREST_K.x, z: FOREST_K.z, r: FOREST_K.r },
  { id: 'k_lake', name: "King's Lake", x: LAKE_K.x, z: LAKE_K.z, r: LAKE_K.r },
  { id: 'k_joust', name: 'Jousting Field', x: JOUST_K.x, z: JOUST_K.z, r: JOUST_K.r },
  { id: 'k_road', name: "King's Road", x: ROAD_K.x, z: ROAD_K.z, r: ROAD_K.r },
  { id: 'k_town', name: 'Kingsbridge Town', x: TOWN_K.x, z: TOWN_K.z, r: TOWN_K.r + 30 },
  { id: 'h_volcano', name: "Hakoa's Volcano", x: VOLCANO_H.x, z: VOLCANO_H.z, r: VOLCANO_H.r + 12 },
  { id: 'h_gate', name: 'Lava Gate', x: GATE_H.x, z: GATE_H.z, r: GATE_H.r },
  { id: 'h_tiki', name: 'Tiki Hill', x: TIKI_H.x, z: TIKI_H.z, r: TIKI_H.r },
  { id: 'h_jungle', name: 'Palm Jungle', x: JUNGLE_H.x, z: JUNGLE_H.z, r: JUNGLE_H.r },
  { id: 'h_lagoon', name: 'The Lagoon', x: LAGOON_H.x, z: LAGOON_H.z, r: LAGOON_H.r },
  { id: 'h_beach', name: 'Surf Beach', x: BEACH_H.x, z: BEACH_H.z, r: BEACH_H.r },
  { id: 'h_trail', name: 'Lava Trail', x: TRAIL_H.x, z: TRAIL_H.z, r: TRAIL_H.r },
  { id: 'h_village', name: 'Hula Village', x: VILLAGE_H.x, z: VILLAGE_H.z, r: VILLAGE_H.r + 30 },
  { id: 'j_castle', name: "Shogun's Castle", x: CASTLE_J.x, z: CASTLE_J.z, r: CASTLE_J.r + 12 },
  { id: 'j_gate', name: 'Castle Gate', x: GATE_J.x, z: GATE_J.z, r: GATE_J.r },
  { id: 'j_temple', name: 'Temple Hill', x: TEMPLE_J.x, z: TEMPLE_J.z, r: TEMPLE_J.r },
  { id: 'j_bamboo', name: 'Bamboo Forest', x: BAMBOO_J.x, z: BAMBOO_J.z, r: BAMBOO_J.r },
  { id: 'j_paddy', name: 'Rice Valley', x: PADDY_J.x, z: PADDY_J.z, r: PADDY_J.r },
  { id: 'j_dojo', name: 'The Dojo', x: DOJO_J.x, z: DOJO_J.z, r: DOJO_J.r },
  { id: 'j_cherry', name: 'Cherry Road', x: CHERRY_J.x, z: CHERRY_J.z, r: CHERRY_J.r },
  { id: 'j_village', name: 'Jiro Village', x: VILLAGE_J.x, z: VILLAGE_J.z, r: VILLAGE_J.r + 30 },
  { id: 'i_bunker', name: "Baron's Bunker", x: BUNKER_I.x, z: BUNKER_I.z, r: BUNKER_I.r + 12 },
  { id: 'i_front', name: 'Enemy Trench', x: FRONT_I.x, z: FRONT_I.z, r: FRONT_I.r },
  { id: 'i_hill', name: 'Hill 60', x: HILL_I.x, z: HILL_I.z, r: HILL_I.r },
  { id: 'i_village', name: 'Ivry (ruins)', x: VILLAGE_I.x, z: VILLAGE_I.z, r: VILLAGE_I.r },
  { id: 'i_air', name: 'Airfield', x: AIRFIELD_I.x, z: AIRFIELD_I.z, r: AIRFIELD_I.r },
  { id: 'i_tanks', name: 'Tank Park', x: TANK_PARK_I.x, z: TANK_PARK_I.z, r: TANK_PARK_I.r },
  { id: 'i_nml', name: "No-Man's Land", x: NO_MANS_LAND_I.x, z: NO_MANS_LAND_I.z, r: NO_MANS_LAND_I.r },
  { id: 'i_camp', name: 'Camp Ivor', x: CAMP_I.x, z: CAMP_I.z, r: CAMP_I.r + 30 },
  { id: 'p_island', name: 'Land of P', x: ISLAND_P.x, z: ISLAND_P.z, r: ISLAND_P.r + 20 },
  { id: 'g_land', name: 'Land of G', x: BASE_G.x, z: BASE_G.z, r: 400 },
  // Land of F
  { id: 'f_hideout', name: 'Outlaw Hideout', x: HIDEOUT.x, z: HIDEOUT.z, r: HIDEOUT.r + 22 },
  { id: 'f_canyon', name: 'Gold Canyon', x: CANYON.x, z: CANYON.z, r: CANYON.r + 12 },
  { id: 'f_gulch', name: 'Dry Gulch', x: DRY_GULCH.x, z: DRY_GULCH.z, r: DRY_GULCH.r + 14 },
  { id: 'f_station', name: 'Railway Station', x: STATION_F.x, z: STATION_F.z, r: STATION_F.r + 12 },
  { id: 'f_mine', name: 'The Old Mine', x: MINE_F.x, z: MINE_F.z, r: MINE_F.r + 18 },
  { id: 'f_ranch', name: 'The Corral', x: RANCH.x, z: RANCH.z, r: RANCH.r + 14 },
  { id: 'f_town', name: 'Dusty Gulch', x: TOWN_F.x, z: TOWN_F.z, r: 85 },
  { id: 'f_land', name: 'Land of F', x: TOWN_F.x, z: TOWN_F.z, r: 400 },
  // Land of E
  { id: 'e_palace', name: "Queen Elena's Palace", x: PALACE.x, z: PALACE.z, r: PALACE.r + 16 },
  { id: 'e_town', name: 'Port Estrella', x: TOWN_E.x, z: TOWN_E.z, r: 75 },
  { id: 'e_harbour', name: 'The Harbour', x: HARBOUR.x, z: HARBOUR.z + 20, r: 55 },
  { id: 'e_light', name: 'Lighthouse Point', x: LIGHTHOUSE.x, z: LIGHTHOUSE.z, r: 40 },
  { id: 'e_jungle', name: 'Palm Jungle', x: JUNGLE.x, z: JUNGLE.z, r: JUNGLE.r },
  { id: 'e_shore', name: 'The New Shore', x: NEW_SHORE.x, z: NEW_SHORE.z, r: NEW_SHORE.r + 25 },
  { id: 'e_cove', name: 'Pirate Cove', x: COVE.x, z: COVE.z, r: COVE.r + 15 },
  { id: 'e_hills', name: 'Green Hills', x: HILL_E.x, z: HILL_E.z, r: HILL_E.r },
  { id: 'e_land', name: 'Land of E', x: TOWN_E.x, z: TOWN_E.z, r: 400 },
  // Land of D
  { id: 'd_castle', name: 'Dragonhold Castle', x: CASTLE.x, z: CASTLE.z, r: CASTLE.r + 14 },
  { id: 'd_town', name: 'Market Square', x: TOWN_D.x, z: TOWN_D.z, r: 75 },
  { id: 'd_camp', name: 'Dark Knight Camp', x: KNIGHT_CAMP.x, z: KNIGHT_CAMP.z, r: 45 },
  { id: 'd_lair', name: "Dragon's Peak", x: PEAK.x, z: (PEAK.z + LAIR.z) / 2, r: 90 },
  { id: 'd_forest', name: 'Dark Forest', x: DARK_FOREST.x, z: DARK_FOREST.z, r: DARK_FOREST.r },
  { id: 'd_farm', name: 'Millfields', x: FARMLAND.x, z: FARMLAND.z, r: FARMLAND.r },
  { id: 'd_land', name: 'Land of D', x: TOWN_D.x, z: TOWN_D.z, r: 400 },
  // Land of B
  { id: 'b_forge', name: 'The Forge', x: FORGE.x, z: FORGE.z, r: 24 },
  { id: 'b_moot', name: 'The Moot Circle', x: MOOT.x, z: MOOT.z, r: 75 },
  { id: 'b_hillfort', name: 'The Hillfort', x: HILLFORT.x, z: HILLFORT.z, r: 55 },
  { id: 'b_woods', name: 'Bear Woods', x: BEAR_WOODS.x, z: BEAR_WOODS.z, r: BEAR_WOODS.r },
  { id: 'b_farms', name: 'The Farms', x: FARMS.x, z: FARMS.z, r: FARMS.r },
  { id: 'b_land', name: 'Land of B', x: MOOT.x, z: MOOT.z, r: 400 },
  // Land of C
  { id: 'c_track', name: 'The Chariot Track', x: SIDE.race.x, z: SIDE.race.z, r: 52 },
  { id: 'c_forum', name: 'The Forum', x: FORUM.x, z: FORUM.z, r: 70 },
  { id: 'c_arena', name: 'The Colosseum', x: COLOSSEUM.x, z: COLOSSEUM.z, r: COLOSSEUM.r + 20 },
  { id: 'c_camp', name: 'Bandit Camp', x: BANDIT_CAMP.x, z: BANDIT_CAMP.z, r: 45 },
  { id: 'c_hills', name: 'Wolf Hills', x: WOLF_HILLS.x, z: WOLF_HILLS.z, r: WOLF_HILLS.r },
  // Land of Z
  { id: 'z_hall', name: 'City Hall Plaza', x: CITY_HALL.x, z: CITY_HALL.z, r: 75 },
  { id: 'z_tower', name: 'Central Tower Plaza', x: TOWER_PLAZA.x, z: TOWER_PLAZA.z, r: TOWER_PLAZA.r + 12 },
  { id: 'z_factory1', name: 'Factory One', x: FACTORIES[0].x, z: FACTORIES[0].z, r: 42 },
  { id: 'z_factory2', name: 'Factory Two', x: FACTORIES[1].x, z: FACTORIES[1].z, r: 42 },
  { id: 'z_factory3', name: 'Factory Three', x: FACTORIES[2].x, z: FACTORIES[2].z, r: 42 },
  { id: 'z_park', name: 'Zeta Park', x: PARK.x, z: PARK.z, r: PARK.r },
  { id: 'z_station', name: 'Train Station', x: STATION.x, z: STATION.z, r: STATION.r },
  { id: 'z_city', name: 'Zeta City', x: CITY_HALL.x, z: CITY_HALL.z, r: 400 },
];

export function zoneAt(x: number, z: number): Zone | null {
  for (const zn of ZONES) if (Math.hypot(x - zn.x, z - zn.z) <= zn.r) return zn;
  return null;
}
export const SAFE_RADIUS_C = 70;
export const SAFE_RADIUS_Z = 75;
export const SAFE_RADIUS_B = 70;
export const SAFE_RADIUS_D = 90;
export const SAFE_RADIUS_E = 85;
export const SAFE_RADIUS_F = 95;
export const SAFE_RADIUS_G = 95;
export const SAFE_RADIUS_P = 85;
export const SAFE_RADIUS_I = 85;
export const SAFE_RADIUS_J = 85;
export const SAFE_RADIUS_H = 85;
export const SAFE_RADIUS_K = 85;
export const SAFE_RADIUS_L = 85;
export const SAFE_RADIUS_M = 85;
export const SAFE_RADIUS_N = 85;
export const SAFE_RADIUS_O = 85;
export const SAFE_RADIUS_Q = 85;
export const SAFE_RADIUS_R = 85;
export const SAFE_RADIUS_S = 85;
export const SAFE_RADIUS_T = 85;
export const SAFE_RADIUS_U = 85;
export const SAFE_RADIUS_V = 85;
export const SAFE_RADIUS_W = 85;
export const SAFE_RADIUS_X = 85;
export const SAFE_RADIUS_Y = 85;
/** Safe places: animals, bandits and robots never chase the hero inside them. */
export const inSafeZone = (x: number, z: number) => {
  const land = landAt(x, z);
  if (land === 'H') return Math.hypot(x - VILLAGE_H.x, z - VILLAGE_H.z) <= SAFE_RADIUS_H;
  if (land === 'K') return Math.hypot(x - TOWN_K.x, z - TOWN_K.z) <= SAFE_RADIUS_K;
  if (land === 'L') return Math.hypot(x - TOWN_L.x, z - TOWN_L.z) <= SAFE_RADIUS_L;
  if (land === 'M') return Math.hypot(x - TOWN_M.x, z - TOWN_M.z) <= SAFE_RADIUS_M;
  if (land === 'N') return Math.hypot(x - TOWN_N.x, z - TOWN_N.z) <= SAFE_RADIUS_N;
  if (land === 'O') return Math.hypot(x - TOWN_O.x, z - TOWN_O.z) <= SAFE_RADIUS_O;
  if (land === 'Q') return Math.hypot(x - TOWN_Q.x, z - TOWN_Q.z) <= SAFE_RADIUS_Q;
  if (land === 'R') return Math.hypot(x - TOWN_R.x, z - TOWN_R.z) <= SAFE_RADIUS_R;
  if (land === 'S') return Math.hypot(x - TOWN_S.x, z - TOWN_S.z) <= SAFE_RADIUS_S;
  if (land === 'T') return Math.hypot(x - TOWN_T.x, z - TOWN_T.z) <= SAFE_RADIUS_T;
  if (land === 'U') return Math.hypot(x - TOWN_U.x, z - TOWN_U.z) <= SAFE_RADIUS_U;
  if (land === 'V') return Math.hypot(x - TOWN_V.x, z - TOWN_V.z) <= SAFE_RADIUS_V;
  if (land === 'W') return Math.hypot(x - TOWN_W.x, z - TOWN_W.z) <= SAFE_RADIUS_W;
  if (land === 'X') return Math.hypot(x - TOWN_X.x, z - TOWN_X.z) <= SAFE_RADIUS_X;
  if (land === 'Y') return Math.hypot(x - TOWN_Y.x, z - TOWN_Y.z) <= SAFE_RADIUS_Y;
  if (land === 'J') return Math.hypot(x - VILLAGE_J.x, z - VILLAGE_J.z) <= SAFE_RADIUS_J;
  if (land === 'I') return Math.hypot(x - CAMP_I.x, z - CAMP_I.z) <= SAFE_RADIUS_I;
  if (land === 'Z') return Math.hypot(x - CITY_HALL.x, z - CITY_HALL.z) <= SAFE_RADIUS_Z;
  if (land === 'B') return Math.hypot(x - MOOT.x, z - MOOT.z) <= SAFE_RADIUS_B;
  if (land === 'G') return Math.hypot(x - BASE_G.x, z - BASE_G.z) <= SAFE_RADIUS_G;
  if (land === 'P') return Math.hypot(x - TOWN_P.x, z - TOWN_P.z) <= SAFE_RADIUS_P;
  if (land === 'F') return Math.hypot(x - TOWN_F.x, z - TOWN_F.z) <= SAFE_RADIUS_F;
  if (land === 'E') return Math.hypot(x - TOWN_E.x, z - TOWN_E.z) <= SAFE_RADIUS_E;
  if (land === 'D') return Math.hypot(x - TOWN_D.x, z - TOWN_D.z) <= SAFE_RADIUS_D;
  if (land === 'C') return Math.hypot(x - FORUM.x, z - FORUM.z) <= SAFE_RADIUS_C;
  return Math.hypot(x - CAMPFIRE.x, z - CAMPFIRE.z) <= SAFE_RADIUS;
};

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

/** Where the story of the Land of Z happens. */
export const PLACES_Z = {
  zed: { x: LAND_Z_CENTER.x, z: LAND_Z_CENTER.z - 6 },
  zack: { x: LAND_Z_CENTER.x - 34.5, z: LAND_Z_CENTER.z + 25.5 },
  /** Runaway robots roam the streets here. */
  streets: { x: LAND_Z_CENTER.x + 108, z: LAND_Z_CENTER.z - 36 },
  /** The Master Key card floats in front of the Control Room door. */
  keycard: { x: CONTROL_ROOM.x, z: CONTROL_ROOM.z + 9.5 },
  /** Where the Mega Robot stands. */
  tower: { x: TOWER.x, z: TOWER.z + 28 },
};

/** Where the story of the Land of B happens. */
export const PLACES_B = {
  bran: { x: LAND_B_CENTER.x - 33.8, z: LAND_B_CENTER.z - 30.6 },
  brokk: { x: LAND_B_CENTER.x + 34.7, z: LAND_B_CENTER.z + 24.8 },
  woods: { x: BEAR_WOODS.x, z: BEAR_WOODS.z },
  hillfort: { x: HILLFORT.x, z: HILLFORT.z },
  /** The Bronze Chest stands inside the Hillfort, next to the camp fire. */
  chest: { x: HILLFORT.x + 8, z: HILLFORT.z - 3 },
  /** The three bronze bars the thieves dropped lie in the wheat. */
  bars: [
    { x: FARMS.x + 12, z: FARMS.z - 9 },
    { x: FARMS.x - 22, z: FARMS.z + 8 },
    { x: FARMS.x + 4, z: FARMS.z + 33 },
  ],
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
  gate: { x: 374, z: 29.5 },
  c_forum: { x: FORUM.x, z: FORUM.z + 20 },
  c_arena: { x: COLOSSEUM.x, z: COLOSSEUM.z + 50 },
  c_camp: { x: BANDIT_CAMP.x, z: BANDIT_CAMP.z },
  c_hills: { x: WOLF_HILLS.x, z: WOLF_HILLS.z },
  c_gate: { x: GATE_C_APPROACH.x, z: GATE_C_APPROACH.z },
  c_gate_east: { x: GATE_C_EAST_APPROACH.x, z: GATE_C_EAST_APPROACH.z },
  z_hall: { x: CITY_HALL.x, z: CITY_HALL.z + 20 },
  z_tower: { x: TOWER_PLAZA.x, z: TOWER_PLAZA.z + 40 },
  z_factory1: { x: FACTORIES[0].x, z: FACTORIES[0].z },
  z_factory2: { x: FACTORIES[1].x, z: FACTORIES[1].z },
  z_factory3: { x: FACTORIES[2].x, z: FACTORIES[2].z },
  z_park: { x: PARK.x, z: PARK.z },
  z_station: { x: STATION.x, z: STATION.z },
  z_gate: { x: GATE_Z.x + 8, z: GATE_Z.z },
  y_town: { x: TOWN_Y.x, z: TOWN_Y.z + 6 },
  y_pasture: { x: PASTURE_Y.x, z: PASTURE_Y.z + 8 },
  y_lake: { x: LAKE_Y.x, z: LAKE_Y.z + 8 },
  y_peak: { x: PEAK_Y.x, z: PEAK_Y.z + 20 },
  y_valley: { x: VALLEY_Y.x, z: VALLEY_Y.z + 12 },
  y_road: { x: ROAD_Y.x, z: ROAD_Y.z },
  y_gate: { x: GATE_Y.x, z: GATE_Y.z + 14 },
  y_den: { x: DEN_Y.x, z: DEN_Y.z + 40 },
  x_town: { x: TOWN_X.x, z: TOWN_X.z + 6 },
  x_field: { x: FIELD_X.x, z: FIELD_X.z + 8 },
  x_lake: { x: LAKE_X.x, z: LAKE_X.z + 8 },
  x_hill: { x: HILL_X.x, z: HILL_X.z + 20 },
  x_crash: { x: CRASH_X.x, z: CRASH_X.z + 12 },
  x_road: { x: ROAD_X.x, z: ROAD_X.z },
  x_gate: { x: GATE_X.x, z: GATE_X.z + 14 },
  x_ship: { x: SHIP_X.x, z: SHIP_X.z + 40 },
  w_town: { x: TOWN_W.x, z: TOWN_W.z + 6 },
  w_garden: { x: GARDEN_W.x, z: GARDEN_W.z + 8 },
  w_lake: { x: LAKE_W.x, z: LAKE_W.z + 8 },
  w_hill: { x: HILL_W.x, z: HILL_W.z + 20 },
  w_wood: { x: WOOD_W.x, z: WOOD_W.z + 12 },
  w_road: { x: ROAD_W.x, z: ROAD_W.z },
  w_gate: { x: GATE_W.x, z: GATE_W.z + 14 },
  w_tower: { x: TOWER_W.x, z: TOWER_W.z + 40 },
  v_town: { x: TOWN_V.x, z: TOWN_V.z + 6 },
  v_farm: { x: FARM_V.x, z: FARM_V.z + 8 },
  v_fjord: { x: FJORD_V.x, z: FJORD_V.z + 8 },
  v_hill: { x: HILL_V.x, z: HILL_V.z + 20 },
  v_forest: { x: FOREST_V.x, z: FOREST_V.z + 12 },
  v_road: { x: ROAD_V.x, z: ROAD_V.z },
  v_gate: { x: GATE_V.x, z: GATE_V.z + 14 },
  v_hall: { x: HALL_V.x, z: HALL_V.z + 40 },
  u_town: { x: TOWN_U.x, z: TOWN_U.z + 6 },
  u_cavern: { x: CAVERN_U.x, z: CAVERN_U.z + 8 },
  u_lake: { x: LAKE_U.x, z: LAKE_U.z + 8 },
  u_ridge: { x: RIDGE_U.x, z: RIDGE_U.z + 20 },
  u_quarry: { x: QUARRY_U.x, z: QUARRY_U.z + 12 },
  u_road: { x: ROAD_U.x, z: ROAD_U.z },
  u_gate: { x: GATE_U.x, z: GATE_U.z + 14 },
  u_hold: { x: HOLD_U.x, z: HOLD_U.z + 40 },
  t_town: { x: TOWN_T.x, z: TOWN_T.z + 6 },
  t_meadow: { x: MEADOW_T.x, z: MEADOW_T.z + 8 },
  t_lake: { x: LAKE_T.x, z: LAKE_T.z + 8 },
  t_hill: { x: HILL_T.x, z: HILL_T.z + 20 },
  t_yard: { x: YARD_T.x, z: YARD_T.z + 12 },
  t_road: { x: ROAD_T.x, z: ROAD_T.z },
  t_gate: { x: GATE_T.x, z: GATE_T.z + 14 },
  t_castle: { x: CASTLE_T.x, z: CASTLE_T.z + 40 },
  s_town: { x: TOWN_S.x, z: TOWN_S.z + 6 },
  s_plains: { x: PLAINS_S.x, z: PLAINS_S.z + 8 },
  s_lake: { x: LAKE_S.x, z: LAKE_S.z + 8 },
  s_rock: { x: ROCK_S.x, z: ROCK_S.z + 20 },
  s_baobab: { x: BAOBAB_S.x, z: BAOBAB_S.z + 12 },
  s_road: { x: ROAD_S.x, z: ROAD_S.z },
  s_gate: { x: GATE_S.x, z: GATE_S.z + 14 },
  s_kraal: { x: KRAAL_S.x, z: KRAAL_S.z + 40 },
  r_town: { x: TOWN_R.x, z: TOWN_R.z + 6 },
  r_fern: { x: FERN_R.x, z: FERN_R.z + 8 },
  r_river: { x: RIVER_R.x, z: RIVER_R.z + 8 },
  r_falls: { x: FALLS_R.x, z: FALLS_R.z + 20 },
  r_ruins: { x: RUINS_R.x, z: RUINS_R.z + 12 },
  r_road: { x: ROAD_R.x, z: ROAD_R.z },
  r_gate: { x: GATE_R.x, z: GATE_R.z + 14 },
  r_fort: { x: FORT_R.x, z: FORT_R.z + 40 },
  q_town: { x: TOWN_Q.x, z: TOWN_Q.z + 6 },
  q_dunes: { x: DUNES_Q.x, z: DUNES_Q.z + 8 },
  q_oasis: { x: OASIS_Q.x, z: OASIS_Q.z + 8 },
  q_pyramid: { x: PYR_Q.x, z: PYR_Q.z + 20 },
  q_quarry: { x: QUARRY_Q.x, z: QUARRY_Q.z + 12 },
  q_road: { x: ROAD_Q.x, z: ROAD_Q.z },
  q_gate: { x: GATE_Q.x, z: GATE_Q.z + 14 },
  q_tomb: { x: TOMB_Q.x, z: TOMB_Q.z + 40 },
  o_town: { x: TOWN_O.x, z: TOWN_O.z + 6 },
  o_orchard: { x: ORCHARD_O.x, z: ORCHARD_O.z + 8 },
  o_pond: { x: POND_O.x, z: POND_O.z + 8 },
  o_hill: { x: HILL_O.x, z: HILL_O.z + 20 },
  o_woods: { x: WOODS_O.x, z: WOODS_O.z + 12 },
  o_road: { x: ROAD_O.x, z: ROAD_O.z },
  o_gate: { x: GATE_O.x, z: GATE_O.z + 14 },
  o_tower: { x: TOWER_O.x, z: TOWER_O.z + 40 },
  n_town: { x: TOWN_N.x, z: TOWN_N.z + 6 },
  n_snow: { x: SNOW_N.x, z: SNOW_N.z + 8 },
  n_lake: { x: LAKE_N.x, z: LAKE_N.z + 8 },
  n_aurora: { x: AURORA_N.x, z: AURORA_N.z + 20 },
  n_pines: { x: PINES_N.x, z: PINES_N.z + 12 },
  n_sled: { x: SLED_N.x, z: SLED_N.z },
  n_gate: { x: ICEGATE_N.x, z: ICEGATE_N.z + 14 },
  n_palace: { x: ICEPAL_N.x, z: ICEPAL_N.z + 40 },
  m_town: { x: TOWN_M.x, z: TOWN_M.z + 6 },
  m_craters: { x: CRATERS_M.x, z: CRATERS_M.z + 8 },
  m_solar: { x: SOLAR_M.x, z: SOLAR_M.z + 8 },
  m_radar: { x: RADAR_M.x, z: RADAR_M.z + 20 },
  m_quarry: { x: QUARRY_M.x, z: QUARRY_M.z + 12 },
  m_road: { x: ROAD_M.x, z: ROAD_M.z },
  m_gate: { x: GATE_M.x, z: GATE_M.z + 14 },
  m_fortress: { x: FORTRESS_M.x, z: FORTRESS_M.z + 40 },
  l_town: { x: TOWN_L.x, z: TOWN_L.z + 6 },
  l_coral: { x: CORAL_L.x, z: CORAL_L.z + 8 },
  l_lagoon: { x: LAGOON_L.x, z: LAGOON_L.z + 8 },
  l_temple: { x: TEMPLE_L.x, z: TEMPLE_L.z + 20 },
  l_kelp: { x: KELP_L.x, z: KELP_L.z + 12 },
  l_road: { x: ROAD_L.x, z: ROAD_L.z },
  l_gate: { x: GATE_L.x, z: GATE_L.z + 14 },
  l_palace: { x: PALACE_L.x, z: PALACE_L.z + 40 },
  k_town: { x: TOWN_K.x, z: TOWN_K.z + 6 },
  k_joust: { x: JOUST_K.x, z: JOUST_K.z + 8 },
  k_lake: { x: LAKE_K.x, z: LAKE_K.z + 8 },
  k_watch: { x: WATCH_K.x, z: WATCH_K.z + 20 },
  k_forest: { x: FOREST_K.x, z: FOREST_K.z + 12 },
  k_road: { x: ROAD_K.x, z: ROAD_K.z },
  k_gate: { x: GATE_K.x, z: GATE_K.z + 14 },
  k_castle: { x: CASTLE_K.x, z: CASTLE_K.z + 40 },
  h_village: { x: VILLAGE_H.x, z: VILLAGE_H.z + 6 },
  h_beach: { x: BEACH_H.x, z: BEACH_H.z + 8 },
  h_lagoon: { x: LAGOON_H.x, z: LAGOON_H.z + 8 },
  h_tiki: { x: TIKI_H.x, z: TIKI_H.z + 20 },
  h_jungle: { x: JUNGLE_H.x, z: JUNGLE_H.z + 12 },
  h_trail: { x: TRAIL_H.x, z: TRAIL_H.z },
  h_gate: { x: GATE_H.x, z: GATE_H.z + 14 },
  h_volcano: { x: VOLCANO_H.x, z: VOLCANO_H.z + 40 },
  j_village: { x: VILLAGE_J.x, z: VILLAGE_J.z + 6 },
  j_dojo: { x: DOJO_J.x, z: DOJO_J.z + 8 },
  j_paddy: { x: PADDY_J.x, z: PADDY_J.z + 8 },
  j_temple: { x: TEMPLE_J.x, z: TEMPLE_J.z + 20 },
  j_bamboo: { x: BAMBOO_J.x, z: BAMBOO_J.z + 12 },
  j_cherry: { x: CHERRY_J.x, z: CHERRY_J.z },
  j_gate: { x: GATE_J.x, z: GATE_J.z + 14 },
  j_castle: { x: CASTLE_J.x, z: CASTLE_J.z + 40 },
  i_camp: { x: CAMP_I.x, z: CAMP_I.z + 6 },
  i_field: { x: NO_MANS_LAND_I.x, z: NO_MANS_LAND_I.z },
  i_front: { x: FRONT_I.x, z: FRONT_I.z + 14 },
  i_hill: { x: HILL_I.x, z: HILL_I.z + 20 },
  i_village: { x: VILLAGE_I.x, z: VILLAGE_I.z + 12 },
  i_air: { x: AIRFIELD_I.x, z: AIRFIELD_I.z + 8 },
  i_tanks: { x: TANK_PARK_I.x, z: TANK_PARK_I.z + 8 },
  i_bunker: { x: BUNKER_I.x, z: BUNKER_I.z + 40 },
  p_town: { x: TOWN_P.x, z: TOWN_P.z + 8 },
  p_pier: { x: PIER_P.x, z: PIER_P.z - PIER_P.len / 2 + 12 },
  p_fort: { x: FORT_P.x, z: FORT_P.z - 36 },
  p_bay: { x: BAY_P.x, z: BAY_P.z },
  p_camp: { x: CAMP_P.x, z: CAMP_P.z },
  g_base: { x: BASE_G.x, z: BASE_G.z + 8 },
  g_pad: { x: PAD_G.x, z: PAD_G.z - 14 },
  g_crater: { x: CRATER_G.x, z: CRATER_G.z + 30 },
  g_nest: { x: NEST_G.x, z: NEST_G.z + 18 },
  g_obs: { x: OBSERVATORY_G.x, z: OBSERVATORY_G.z + 14 },
  g_garden: { x: GARDEN_G.x, z: GARDEN_G.z },
  g_landing: { x: LANDING_G.x, z: LANDING_G.z },
  g_gate: { x: GATE_G.x - 8, z: GATE_G.z },
  f_gate_west: { x: GATE_F_WEST.x + 8, z: GATE_F_WEST.z },
  f_town: { x: TOWN_F.x, z: TOWN_F.z + 8 },
  f_station: { x: STATION_F.x, z: STATION_F.z - 14 },
  f_canyon: { x: CANYON.x, z: CANYON.z + 30 },
  f_hideout: { x: HIDEOUT.x, z: HIDEOUT.z + 18 },
  f_mine: { x: MINE_F.x, z: MINE_F.z + 14 },
  f_ranch: { x: RANCH.x, z: RANCH.z },
  f_gulch: { x: DRY_GULCH.x, z: DRY_GULCH.z },
  f_gate: { x: GATE_F.x - 8, z: GATE_F.z },
  e_gate_west: { x: GATE_E_WEST.x + 8, z: GATE_E_WEST.z },
  e_town: { x: TOWN_E.x, z: TOWN_E.z + 20 },
  e_palace: { x: PALACE.x, z: PALACE.z + 40 },
  e_harbour: { x: HARBOUR.x, z: HARBOUR.z },
  e_pier: { x: PIER.x, z: PIER.z },
  e_jungle: { x: JUNGLE.x, z: JUNGLE.z },
  e_shore: { x: NEW_SHORE.x, z: NEW_SHORE.z + 20 },
  e_cove: { x: COVE.x, z: COVE.z - 20 },
  e_light: { x: LIGHTHOUSE.x, z: LIGHTHOUSE.z + 20 },
  e_gate: { x: GATE_E.x - 8, z: GATE_E.z },
  d_gate_west: { x: GATE_D_WEST.x + 8, z: GATE_D_WEST.z },
  d_town: { x: TOWN_D.x, z: TOWN_D.z + 20 },
  d_castle: { x: CASTLE.x, z: CASTLE.z + 45 },
  d_camp: { x: KNIGHT_CAMP.x, z: KNIGHT_CAMP.z + 35 },
  d_lair: { x: LAIR.x, z: LAIR.z },
  d_forest: { x: DARK_FOREST.x, z: DARK_FOREST.z },
  d_farm: { x: FARMLAND.x, z: FARMLAND.z },
  d_gate: { x: GATE_D.x - 8, z: GATE_D.z },
  b_gate_west: { x: GATE_B_WEST.x + 8, z: GATE_B_WEST.z },
  b_moot: { x: MOOT.x, z: MOOT.z + 20 },
  b_forge: { x: FORGE.x - 8, z: FORGE.z },
  b_farms: { x: FARMS.x, z: FARMS.z },
  b_woods: { x: BEAR_WOODS.x, z: BEAR_WOODS.z },
  b_hillfort: { x: HILLFORT.x, z: HILLFORT.z + 40 },
  b_gate: { x: GATE_B.x - 8, z: GATE_B.z },
  a_gate_west: { x: GATE_A_WEST.x + 8, z: GATE_A_WEST.z },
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

const ZC = LAND_Z_CENTER;
/** Where the robots of the Land of Z live: runaway small robots in the streets and the park, drones over the city, one guard robot in the front yard of each factory. None on City Hall Plaza. */
export const SPAWNS_Z: [EnemyType, number, number][] = [
  ['smallrobot', ZC.x - 108, -36], ['smallrobot', ZC.x + 108, -36], ['smallrobot', ZC.x - 90, 60], ['smallrobot', ZC.x - 115, 75],
  ['smallrobot', ZC.x + 108, 36], ['smallrobot', ZC.x - 36, 108], ['smallrobot', ZC.x + 72, -108], ['smallrobot', ZC.x + 36, 108],
  ['drone', ZC.x - 72, -72], ['drone', ZC.x + 72, 72], ['drone', ZC.x - 140, 0], ['drone', ZC.x + 140, 20],
  ...FACTORIES.map((f, i): [EnemyType, number, number] => { const n = factoryFront(i); return ['guardrobot', f.x + n.x * 8, f.z + n.z * 8]; }),
];

/**
 * The lands grew by half. These animals and robots live in the new outer parts (the old ones are listed above and keep their
 * place in the list, so old saves still match). Made from a fixed pattern: the same every time.
 */
export const SPAWNS_FAR: [EnemyType, number, number][] = (() => {
  const out: [EnemyType, number, number][] = [];
  const ring = (cx: number, cz: number, n: number, r0: number, step: number, skip: number[], types: EnemyType[], snap = 0) => {
    for (let i = 0; i < n; i++) {
      const a = (i + 0.5) / n * Math.PI * 2;
      if (skip.some((s) => Math.abs(Math.atan2(Math.sin(a - s), Math.cos(a - s))) < 0.4)) continue;
      const r = r0 + (i % 3) * step;
      let x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      if (snap) { x = Math.round((x - cx) / snap) * snap + cx; z = Math.round((z - cz) / snap) * snap + cz; }
      out.push([types[i % types.length], x, z]);
    }
  };
  ring(0, 0, 14, 300, 35, [0], ['boar', 'raptor', 'cat', 'dragonfly', 'boar', 'raptor']);                                                   // Land of A (the gate is in the east)
  ring(LAND_C_CENTER.x, LAND_C_CENTER.z, 12, 270, 30, [0, Math.PI], ['wolf', 'bandit', 'wolf', 'wolf', 'bandit']);                           // Land of C (gates in the west and east)
  ring(LAND_Z_CENTER.x, LAND_Z_CENTER.z, 12, 230, 24, [Math.PI], ['smallrobot', 'smallrobot', 'drone', 'smallrobot'], 36);                   // Land of Z, on street crossings
  return out;
})();

/**
 * The animals and thieves of the Land of B. Bears in the dark woods, boars on the farms, thieves in the hillfort and on the road to it,
 * and more of them in the outer parts of the land. Appended last so old saves still match.
 */
export const SPAWNS_B: [EnemyType, number, number][] = (() => {
  const out: [EnemyType, number, number][] = [
    ['bear', BEAR_WOODS.x - 20, BEAR_WOODS.z - 10], ['bear', BEAR_WOODS.x + 25, BEAR_WOODS.z + 20], ['bear', BEAR_WOODS.x - 35, BEAR_WOODS.z + 40],
    ['bear', BEAR_WOODS.x + 10, BEAR_WOODS.z - 45], ['bear', BEAR_WOODS.x + 50, BEAR_WOODS.z - 20], ['bear', BEAR_WOODS.x - 60, BEAR_WOODS.z - 30],
    ['boar', FARMS.x + 20, FARMS.z + 20], ['boar', FARMS.x - 25, FARMS.z - 15], ['boar', FARMS.x + 5, FARMS.z + 40], ['boar', FARMS.x - 35, FARMS.z + 25],
    ['thief', HILLFORT.x + 6, HILLFORT.z + 5], ['thief', HILLFORT.x - 8, HILLFORT.z + 7], ['thief', HILLFORT.x + 3, HILLFORT.z - 9], ['thief', HILLFORT.x - 5, HILLFORT.z - 5],
    ['thief', HILLFORT.x - 40, HILLFORT.z + 60], ['thief', HILLFORT.x - 70, HILLFORT.z + 90],
  ];
  const n = 12;
  for (let i = 0; i < n; i++) {                                    // the outer parts of the land
    const a = (i + 0.5) / n * Math.PI * 2;
    if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.4) continue;      // the gate is in the east
    const r = 270 + (i % 3) * 30;
    out.push([(['bear', 'thief', 'boar', 'bear', 'thief'] as EnemyType[])[i % 5], LAND_B_CENTER.x + Math.cos(a) * r, LAND_B_CENTER.z + Math.sin(a) * r]);
  }
  return out;
})();

/** Where the story of the Land of G happens. */
export const PLACES_G = {
  gus: { x: LAND_G_CENTER.x - 24, z: LAND_G_CENTER.z - 6 },
  gizmo: { x: PAD_G.x + 4, z: PAD_G.z - 10 },
  landing: { x: LANDING_G.x, z: LANDING_G.z },
  nest: { x: NEST_G.x, z: NEST_G.z },
  dome: { x: LAND_G_CENTER.x - 50, z: LAND_G_CENTER.z - 34 },
  /** The three power cannons that fell from the sky. */
  cannons: [
    { x: LAND_G_CENTER.x - 140, z: LAND_G_CENTER.z - 60 },
    { x: LAND_G_CENTER.x + 110, z: LAND_G_CENTER.z + 70 },
    { x: LAND_G_CENTER.x + 40, z: LAND_G_CENTER.z - 125 },
  ],
};

/** The creatures of the Land of G: soldiers near the town hall and in the camp, crows and wolfhounds in the fields. Appended last so old saves still match. */
export const SPAWNS_G: [EnemyType, number, number][] = (() => {
  const S = PLACES_G.dome, H = NEST_G, C = CRATER_G, GC = LAND_G_CENTER;
  const out: [EnemyType, number, number][] = [
    ['grenadier', S.x - 14, S.z - 10], ['grenadier', S.x + 16, S.z - 8], ['grenadier', S.x - 2, S.z - 22], ['grenadier', S.x + 28, S.z - 24], ['grenadier', S.x - 30, S.z - 20], ['grenadier', S.x + 8, S.z - 36],
    ['grenadier', H.x + 6, H.z + 5], ['grenadier', H.x - 8, H.z + 7], ['grenadier', H.x + 3, H.z - 9], ['grenadier', H.x - 5, H.z - 5], ['grenadier', C.x + 20, C.z + 20], ['grenadier', C.x - 25, C.z + 5],
    ['crow', GARDEN_G.x + 50, GARDEN_G.z - 40], ['crow', OBSERVATORY_G.x + 40, OBSERVATORY_G.z + 30], ['crow', PAD_G.x + 70, PAD_G.z + 30], ['crow', GC.x + 130, GC.z + 20],
    ['hound', GARDEN_G.x - 40, GARDEN_G.z + 30], ['hound', OBSERVATORY_G.x - 30, OBSERVATORY_G.z + 10], ['hound', GC.x + 90, GC.z + 110], ['hound', C.x - 60, C.z + 60],
  ];
  const n = 12;
  for (let i = 0; i < n; i++) {
    const a = (i + 0.5) / n * Math.PI * 2;
    if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.4) continue;
    const r = 255 + (i % 3) * 30;
    out.push([(['crow', 'hound', 'grenadier', 'hound', 'crow'] as EnemyType[])[i % 5], GC.x + Math.cos(a) * r, GC.z + Math.sin(a) * r]);
  }
  return out;
})();

/** Where the story of the Land of F happens. */
export const PLACES_F = {
  flint: { x: LAND_F_CENTER.x - 24, z: LAND_F_CENTER.z - 6 },
  finn: { x: STATION_F.x + 4, z: STATION_F.z - 10 },
  gulch: { x: DRY_GULCH.x, z: DRY_GULCH.z },
  hideout: { x: HIDEOUT.x, z: HIDEOUT.z },
  saloon: { x: LAND_F_CENTER.x - 50, z: LAND_F_CENTER.z - 34 },
  /** The three runaway horses. */
  horses: [
    { x: LAND_F_CENTER.x - 140, z: LAND_F_CENTER.z - 60 },
    { x: LAND_F_CENTER.x + 110, z: LAND_F_CENTER.z + 70 },
    { x: LAND_F_CENTER.x + 40, z: LAND_F_CENTER.z - 125 },
  ],
};

/**
 * The creatures of the Land of F: outlaws near the saloon and in the canyon, rattlesnakes and coyotes in the desert.
 * Appended last so old saves still match.
 */
export const SPAWNS_F: [EnemyType, number, number][] = (() => {
  const S = PLACES_F.saloon, H = HIDEOUT, C = CANYON;
  const out: [EnemyType, number, number][] = [
    ['outlaw', S.x - 14, S.z - 10], ['outlaw', S.x + 16, S.z - 8], ['outlaw', S.x - 2, S.z - 22], ['outlaw', S.x + 28, S.z - 24], ['outlaw', S.x - 30, S.z - 20], ['outlaw', S.x + 8, S.z - 36],
    ['outlaw', H.x + 6, H.z + 5], ['outlaw', H.x - 8, H.z + 7], ['outlaw', H.x + 3, H.z - 9], ['outlaw', H.x - 5, H.z - 5], ['outlaw', C.x + 20, C.z + 20], ['outlaw', C.x - 25, C.z + 5],
    ['snake', RANCH.x + 50, RANCH.z - 40], ['snake', MINE_F.x + 40, MINE_F.z + 30], ['snake', STATION_F.x + 70, STATION_F.z + 30], ['snake', LAND_F_CENTER.x + 130, LAND_F_CENTER.z + 20],
    ['coyote', RANCH.x - 40, RANCH.z + 30], ['coyote', MINE_F.x - 30, MINE_F.z + 10], ['coyote', LAND_F_CENTER.x + 90, LAND_F_CENTER.z + 110], ['coyote', C.x - 60, C.z + 60],
  ];
  const n = 12;
  for (let i = 0; i < n; i++) {                                    // the outer parts of the land (the gate is in the east)
    const a = (i + 0.5) / n * Math.PI * 2;
    if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.4) continue;
    const r = 255 + (i % 3) * 30;
    out.push([(['snake', 'coyote', 'outlaw', 'coyote', 'snake'] as EnemyType[])[i % 5], LAND_F_CENTER.x + Math.cos(a) * r, LAND_F_CENTER.z + Math.sin(a) * r]);
  }
  return out;
})();

/** Where the story of the Land of E happens. */
export const PLACES_E = {
  elena: { x: PALACE.x, z: PALACE.z + 14 },
  esteban: { x: PIER.x, z: PIER.z + 12 },
  elan: { x: NEW_SHORE.x, z: NEW_SHORE.z + 12 },
  harbour: { x: HARBOUR.x, z: HARBOUR.z },
  captain: { x: COVE.x, z: COVE.z },
  /** The three sailors who got lost before the voyage. */
  sailors: [
    { x: TOWN_E.x - 125, z: TOWN_E.z + 95 },
    { x: LIGHTHOUSE.x + 12, z: LIGHTHOUSE.z - 8 },
    { x: JUNGLE.x + 90, z: JUNGLE.z - 40 },
  ],
};

/**
 * The creatures of the Land of E: pirates at the harbour and in their cove, giant crabs on the beaches, boars and wolves in the jungle and the hills.
 * Appended last so old saves still match.
 */
export const SPAWNS_E: [EnemyType, number, number][] = (() => {
  const H = HARBOUR, C = COVE, J = JUNGLE;
  const out: [EnemyType, number, number][] = [
    ['pirate', H.x - 26, H.z - 14], ['pirate', H.x + 24, H.z - 10], ['pirate', H.x - 10, H.z + 6], ['pirate', H.x + 12, H.z + 8], ['pirate', H.x + 34, H.z - 22], ['pirate', H.x - 36, H.z - 24],
    ['pirate', C.x + 6, C.z + 5], ['pirate', C.x - 8, C.z + 7], ['pirate', C.x + 3, C.z - 9], ['pirate', C.x - 5, C.z - 5], ['pirate', C.x + 30, C.z - 30],
    ['crab', C.x - 40, C.z + 20], ['crab', C.x + 40, C.z + 25], ['crab', H.x + 90, H.z - 5], ['crab', H.x - 90, H.z - 15], ['crab', LIGHTHOUSE.x - 30, LIGHTHOUSE.z - 5],
    ['boar', J.x - 20, J.z - 10], ['boar', J.x + 25, J.z + 20], ['boar', J.x - 35, J.z + 40], ['wolf', J.x + 10, J.z - 45], ['wolf', J.x + 50, J.z - 20], ['boar', J.x - 60, J.z - 30],
  ];
  const n = 12;
  for (let i = 0; i < n; i++) {                                    // the outer parts of the land (the sea is in the south, the gate in the east)
    const a = -Math.PI + 0.35 + (i / (n - 1)) * (Math.PI - 0.7);              // along the north half of the land
    const r = 250 + (i % 3) * 25;
    const x = LAND_E_CENTER.x + Math.cos(a) * r, z = LAND_E_CENTER.z + Math.sin(a) * r;
    if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.4) continue;
    out.push([(['pirate', 'crab', 'boar', 'wolf', 'pirate'] as EnemyType[])[i % 5], x, z]);
  }
  return out;
})();

/** Where the story of the Land of D happens. */
export const PLACES_D = {
  dorian: { x: KEEP.x, z: KEEP.z + 13 },
  dunstan: { x: SMITHY.x - 7.1, z: SMITHY.z - 4.7 },
  forest: { x: DARK_FOREST.x, z: DARK_FOREST.z },
  camp: { x: KNIGHT_CAMP.x, z: KNIGHT_CAMP.z },
  /** The Royal Crown lies on a stump next to the knights' camp fire. */
  crown: { x: KNIGHT_CAMP.x - 4, z: KNIGHT_CAMP.z + 3 },
  /** The three glowing rune stones in the Dark Forest. */
  runes: [
    { x: DARK_FOREST.x + 40, z: DARK_FOREST.z - 55 },
    { x: DARK_FOREST.x - 55, z: DARK_FOREST.z + 10 },
    { x: DARK_FOREST.x + 15, z: DARK_FOREST.z + 62 },
  ],
  lair: { x: CAVE.x, z: CAVE.z + 14 },
};

/**
 * The creatures of the Land of D: goblins in the Dark Forest and the farmland, dark knights at their camp and on the roads, wolves and boars
 * in the outer parts. Appended last so old saves still match.
 */
export const SPAWNS_D: [EnemyType, number, number][] = (() => {
  const F = DARK_FOREST, K = KNIGHT_CAMP;
  const out: [EnemyType, number, number][] = [
    ['goblin', F.x - 20, F.z - 10], ['goblin', F.x + 25, F.z + 20], ['goblin', F.x - 35, F.z + 40], ['goblin', F.x + 10, F.z - 45], ['goblin', F.x + 50, F.z - 20], ['goblin', F.x - 60, F.z - 30],
    ['darkknight', K.x + 6, K.z + 5], ['darkknight', K.x - 8, K.z + 7], ['darkknight', K.x + 3, K.z - 9], ['darkknight', K.x - 5, K.z - 5],
    ['darkknight', K.x + 40, K.z + 60], ['darkknight', K.x + 70, K.z + 90],
    ['boar', FARMLAND.x + 20, FARMLAND.z + 20], ['boar', FARMLAND.x - 25, FARMLAND.z - 15], ['wolf', FARMLAND.x + 5, FARMLAND.z + 45],
  ];
  const n = 12;
  for (let i = 0; i < n; i++) {                                    // the outer parts of the land
    const a = (i + 0.5) / n * Math.PI * 2;
    if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.4) continue;      // the gate is in the east
    const r = 270 + (i % 3) * 30;
    out.push([(['goblin', 'darkknight', 'wolf', 'goblin', 'boar'] as EnemyType[])[i % 5], LAND_D_CENTER.x + Math.cos(a) * r, LAND_D_CENTER.z + Math.sin(a) * r]);
  }
  return out;
})();

/** Where the story of the Land of P happens. */
export const PLACES_P = {
  pip: { x: TOWN_P.x - 14, z: TOWN_P.z + 4 },                  // Captain Pip, in front of the tavern
  fort: { x: FORT_P.x, z: FORT_P.z },
  bay: { x: BAY_P.x, z: BAY_P.z },
  camp: { x: CAMP_P.x, z: CAMP_P.z },
  /** The three pieces of the treasure map. */
  mapPieces: SIDE.maps,
};

/** The creatures of the Land of P: pirates in the camp and by the fortress, crabs on the beaches, and Blackbeard comes with his story. Appended last so old saves still match. */
export const SPAWNS_P: [EnemyType, number, number][] = (() => {
  const C = CAMP_P, F = FORT_P, B = BAY_P, J = JUNGLE_P, PC = LAND_P_CENTER;
  const out: [EnemyType, number, number][] = [
    ['pirate', C.x + 6, C.z + 5], ['pirate', C.x - 8, C.z + 7], ['pirate', C.x + 3, C.z - 9], ['pirate', C.x - 5, C.z - 5], ['pirate', C.x + 20, C.z + 18], ['pirate', C.x - 22, C.z - 12],
    ['pirate', F.x + 10, F.z + 40], ['pirate', F.x - 12, F.z + 42], ['pirate', F.x + 28, F.z + 30], ['pirate', F.x - 30, F.z + 28], ['pirate', F.x, F.z + 52],
    ['pirate', B.x + 8, B.z + 6], ['pirate', B.x - 9, B.z + 4], ['pirate', B.x, B.z - 12],
    ['crab', B.x - 40, B.z + 40], ['crab', C.x + 50, C.z + 40], ['crab', PC.x + 150, PC.z + 80], ['crab', PC.x - 150, PC.z + 100], ['crab', PC.x - 20, PC.z + 170],
    ['boar', J.x - 15, J.z - 8], ['boar', J.x + 22, J.z + 14], ['wolf', J.x + 5, J.z - 35], ['boar', J.x - 40, J.z + 20],
  ];
  return out;
})();

/**
 * The creatures of the Land of I: enemy troopers in their trench, at the bunker and in the ruined village, shock troopers by the bunker,
 * messenger hounds and ravens on the field. Appended last so old saves still match.
 */
export const SPAWNS_I: [EnemyType, number, number][] = (() => {
  const F = FRONT_I, B = BUNKER_I, V = VILLAGE_I, N = NO_MANS_LAND_I, H = HILL_I;
  const out: [EnemyType, number, number][] = [
    ['trooper', F.x - 50, F.z + 6], ['trooper', F.x - 20, F.z - 5], ['trooper', F.x + 10, F.z + 8], ['trooper', F.x + 40, F.z - 6], ['trooper', F.x + 70, F.z + 6], ['trooper', F.x - 80, F.z - 4], ['trooper', F.x + 100, F.z - 6],
    ['trooper', V.x + 10, V.z + 10], ['trooper', V.x - 14, V.z + 4], ['trooper', V.x + 2, V.z - 16], ['trooper', V.x + 24, V.z - 6],
    ['shocktrooper', B.x - 12, B.z + 18], ['shocktrooper', B.x + 14, B.z + 16], ['shocktrooper', B.x - 24, B.z + 6], ['shocktrooper', B.x + 26, B.z + 4], ['shocktrooper', B.x, B.z + 28],
    ['trooper', N.x - 60, N.z - 10], ['trooper', N.x + 55, N.z + 12], ['trooper', H.x - 10, H.z - 30], ['trooper', H.x + 20, H.z - 22],
    ['hound', N.x - 30, N.z + 20], ['hound', N.x + 30, N.z - 15], ['hound', V.x + 40, V.z + 30], ['hound', H.x - 30, H.z + 30],
    ['crow', N.x - 80, N.z + 40], ['crow', N.x + 80, N.z + 30], ['crow', F.x + 20, F.z + 40], ['crow', V.x - 30, V.z - 30],
  ];
  const n = 10;
  for (let i = 0; i < n; i++) {                                    // the far edges of the front
    const a = Math.PI + 0.3 + (i / (n - 1)) * (Math.PI - 0.6);       // along the north half of the land
    const r = 300 + (i % 3) * 20;
    out.push([(['trooper', 'hound', 'trooper', 'crow', 'shocktrooper'] as EnemyType[])[i % 5], LAND_I_CENTER.x + Math.cos(a) * r, LAND_I_CENTER.z + Math.sin(a) * r]);
  }
  void LAND_I_RADIUS;
  return out;
})();


/**
 * The creatures of the Land of J: samurai at the Castle Gate, in the bamboo forest and by the temple, ronin by the castle, ninjas in the
 * bamboo and on the cherry road, crows over the fields. Appended last so old saves still match.
 */
export const SPAWNS_J: [EnemyType, number, number][] = (() => {
  const G = GATE_J, K = CASTLE_J, B = BAMBOO_J, T = TEMPLE_J, Ch = CHERRY_J;
  const out: [EnemyType, number, number][] = [
    ['samurai', G.x - 50, G.z + 6], ['samurai', G.x - 20, G.z - 5], ['samurai', G.x + 10, G.z + 8], ['samurai', G.x + 40, G.z - 6], ['samurai', G.x + 70, G.z + 6], ['samurai', G.x - 80, G.z - 4],
    ['samurai', B.x + 10, B.z + 10], ['samurai', B.x - 14, B.z + 4], ['samurai', B.x + 2, B.z - 16], ['samurai', B.x + 24, B.z - 6],
    ['ronin', K.x - 12, K.z + 18], ['ronin', K.x + 14, K.z + 16], ['ronin', K.x - 24, K.z + 6], ['ronin', K.x + 26, K.z + 4], ['ronin', K.x, K.z + 28],
    ['samurai', Ch.x - 60, Ch.z - 10], ['samurai', Ch.x + 55, Ch.z + 12], ['samurai', T.x - 10, T.z - 30], ['samurai', T.x + 20, T.z - 22],
    ['ninja', Ch.x - 30, Ch.z + 20], ['ninja', Ch.x + 30, Ch.z - 15], ['ninja', B.x + 40, B.z + 30], ['ninja', T.x - 30, T.z + 30],
    ['crow', Ch.x - 80, Ch.z + 40], ['crow', Ch.x + 80, Ch.z + 30], ['crow', G.x + 20, G.z + 40], ['crow', B.x - 30, B.z - 30],
  ];
  const n = 10;
  for (let i = 0; i < n; i++) {                                    // the far edges of the land
    const a = Math.PI + 0.3 + (i / (n - 1)) * (Math.PI - 0.6);
    const r = 300 + (i % 3) * 20;
    out.push([(['samurai', 'ninja', 'samurai', 'crow', 'ronin'] as EnemyType[])[i % 5], LAND_J_CENTER.x + Math.cos(a) * r, LAND_J_CENTER.z + Math.sin(a) * r]);
  }
  void LAND_J_RADIUS;
  return out;
})();

/**
 * The creatures of the Land of H: islander warriors on the Lava Trail, in the jungle and on Tiki Hill, crabs on the beach, fire dancers by the volcano,
 * gulls over the sea. Appended last so old saves still match.
 */
export const SPAWNS_H: [EnemyType, number, number][] = (() => {
  const G = GATE_H, K = VOLCANO_H, B = JUNGLE_H, T = TIKI_H, Ch = TRAIL_H, S = BEACH_H;
  const out: [EnemyType, number, number][] = [
    ['islander', G.x - 50, G.z + 6], ['islander', G.x - 20, G.z - 5], ['islander', G.x + 10, G.z + 8], ['islander', G.x + 40, G.z - 6], ['islander', G.x + 70, G.z + 6], ['islander', G.x - 80, G.z - 4],
    ['islander', B.x + 10, B.z + 10], ['islander', B.x - 14, B.z + 4], ['islander', B.x + 2, B.z - 16], ['islander', B.x + 24, B.z - 6],
    ['firedancer', K.x - 12, K.z + 18], ['firedancer', K.x + 14, K.z + 16], ['firedancer', K.x - 24, K.z + 6], ['firedancer', K.x + 26, K.z + 4], ['firedancer', K.x, K.z + 28],
    ['islander', Ch.x - 60, Ch.z - 10], ['islander', Ch.x + 55, Ch.z + 12], ['islander', T.x - 10, T.z - 30], ['islander', T.x + 20, T.z - 22],
    ['crab', S.x - 30, S.z + 40], ['crab', S.x + 10, S.z + 50], ['crab', S.x + 40, S.z + 30], ['crab', S.x - 10, S.z + 62], ['crab', S.x + 60, S.z + 55], ['crab', LAGOON_H.x - 30, LAGOON_H.z + 40],
    ['crow', Ch.x - 80, Ch.z + 40], ['crow', Ch.x + 80, Ch.z + 30], ['crow', G.x + 20, G.z + 40], ['crow', B.x - 30, B.z - 30],
  ];
  const n = 10;
  for (let i = 0; i < n; i++) {                                    // the far edges of the island
    const a = Math.PI + 0.3 + (i / (n - 1)) * (Math.PI - 0.6);
    const r = 270 + (i % 3) * 20;
    out.push([(['islander', 'crab', 'islander', 'crow', 'firedancer'] as EnemyType[])[i % 5], LAND_H_CENTER.x + Math.cos(a) * r, LAND_H_CENTER.z + Math.sin(a) * r]);
  }
  void LAND_H_RADIUS;
  return out;
})();

/**
 * The creatures of the Land of K: footmen on the King's Road, in the forest and on Watchtower Hill, wolves in the forest, dark knights at the castle,
 * crows over the fields. Appended last so old saves still match.
 */
export const SPAWNS_K: [EnemyType, number, number][] = (() => {
  const G = GATE_K, K = CASTLE_K, B = FOREST_K, T = WATCH_K, Ch = ROAD_K, S = JOUST_K;
  const out: [EnemyType, number, number][] = [
    ['footman', G.x - 50, G.z + 6], ['footman', G.x - 20, G.z - 5], ['footman', G.x + 10, G.z + 8], ['footman', G.x + 40, G.z - 6], ['footman', G.x + 70, G.z + 6], ['footman', G.x - 80, G.z - 4],
    ['footman', B.x + 10, B.z + 10], ['footman', B.x - 14, B.z + 4], ['wolf', B.x + 2, B.z - 16], ['wolf', B.x + 24, B.z - 6],
    ['blackknight', K.x - 12, K.z + 18], ['blackknight', K.x + 14, K.z + 16], ['blackknight', K.x - 24, K.z + 6], ['blackknight', K.x + 26, K.z + 4], ['blackknight', K.x, K.z + 28],
    ['footman', Ch.x - 60, Ch.z - 10], ['footman', Ch.x + 55, Ch.z + 12], ['footman', T.x - 10, T.z - 30], ['footman', T.x + 20, T.z - 22],
    ['wolf', S.x - 30, S.z + 40], ['wolf', S.x + 10, S.z + 50], ['wolf', S.x + 40, S.z + 30], ['wolf', B.x - 30, B.z + 40], ['wolf', S.x + 60, S.z + 55],
    ['crow', Ch.x - 80, Ch.z + 40], ['crow', Ch.x + 80, Ch.z + 30], ['crow', G.x + 20, G.z + 40], ['crow', B.x - 30, B.z - 30],
  ];
  const n = 10;
  for (let i = 0; i < n; i++) {                                    // the far edges of the kingdom
    const a = Math.PI + 0.3 + (i / (n - 1)) * (Math.PI - 0.6);
    const r = 270 + (i % 3) * 20;
    out.push([(['footman', 'wolf', 'footman', 'crow', 'blackknight'] as EnemyType[])[i % 5], LAND_K_CENTER.x + Math.cos(a) * r, LAND_K_CENTER.z + Math.sin(a) * r]);
  }
  return out;
})();

/** The creatures of the Land of L. Appended last so old saves still match. */
export const SPAWNS_L: [EnemyType, number, number][] = (() => {
  const G = GATE_L, K = PALACE_L, B = KELP_L, T = TEMPLE_L, Ch = ROAD_L, S = CORAL_L;
  const out: [EnemyType, number, number][] = [
    ['coralguard', G.x - 50, G.z + 6], ['coralguard', G.x - 20, G.z - 5], ['coralguard', G.x + 10, G.z + 8], ['coralguard', G.x + 40, G.z - 6], ['coralguard', G.x + 70, G.z + 6], ['coralguard', G.x - 80, G.z - 4],
    ['coralguard', B.x + 10, B.z + 10], ['coralguard', B.x - 14, B.z + 4], ['crab', B.x + 2, B.z - 16], ['crab', B.x + 24, B.z - 6],
    ['shellknight', K.x - 12, K.z + 18], ['shellknight', K.x + 14, K.z + 16], ['shellknight', K.x - 24, K.z + 6], ['shellknight', K.x + 26, K.z + 4], ['shellknight', K.x, K.z + 28],
    ['coralguard', Ch.x - 60, Ch.z - 10], ['coralguard', Ch.x + 55, Ch.z + 12], ['coralguard', T.x - 10, T.z - 30], ['coralguard', T.x + 20, T.z - 22],
    ['crab', S.x - 30, S.z + 40], ['crab', S.x + 10, S.z + 50], ['crab', S.x + 40, S.z + 30], ['crab', B.x - 30, B.z + 40], ['crab', S.x + 60, S.z + 55],
    ['dragonfly', Ch.x - 80, Ch.z + 40], ['dragonfly', Ch.x + 80, Ch.z + 30], ['dragonfly', G.x + 20, G.z + 40], ['dragonfly', B.x - 30, B.z - 30],
  ];
  const n = 10;
  for (let i = 0; i < n; i++) {
    const a = Math.PI + 0.3 + (i / (n - 1)) * (Math.PI - 0.6);
    const r = 270 + (i % 3) * 20;
    out.push([(['coralguard', 'crab', 'coralguard', 'dragonfly', 'shellknight'] as EnemyType[])[i % 5], LAND_L_CENTER.x + Math.cos(a) * r, LAND_L_CENTER.z + Math.sin(a) * r]);
  }
  return out;
})();

/** The creatures of the Land of M. Appended last so old saves still match. */
export const SPAWNS_M: [EnemyType, number, number][] = (() => {
  const G = GATE_M, K = FORTRESS_M, B = QUARRY_M, T = RADAR_M, Ch = ROAD_M, S = CRATERS_M;
  const out: [EnemyType, number, number][] = [
    ['moonbot', G.x - 50, G.z + 6], ['moonbot', G.x - 20, G.z - 5], ['moonbot', G.x + 10, G.z + 8], ['moonbot', G.x + 40, G.z - 6], ['moonbot', G.x + 70, G.z + 6], ['moonbot', G.x - 80, G.z - 4],
    ['moonbot', B.x + 10, B.z + 10], ['moonbot', B.x - 14, B.z + 4], ['drone', B.x + 2, B.z - 16], ['drone', B.x + 24, B.z - 6],
    ['mechguard', K.x - 12, K.z + 18], ['mechguard', K.x + 14, K.z + 16], ['mechguard', K.x - 24, K.z + 6], ['mechguard', K.x + 26, K.z + 4], ['mechguard', K.x, K.z + 28],
    ['moonbot', Ch.x - 60, Ch.z - 10], ['moonbot', Ch.x + 55, Ch.z + 12], ['moonbot', T.x - 10, T.z - 30], ['moonbot', T.x + 20, T.z - 22],
    ['drone', S.x - 30, S.z + 40], ['drone', S.x + 10, S.z + 50], ['drone', S.x + 40, S.z + 30], ['drone', B.x - 30, B.z + 40], ['drone', S.x + 60, S.z + 55],
    ['dragonfly', Ch.x - 80, Ch.z + 40], ['dragonfly', Ch.x + 80, Ch.z + 30], ['dragonfly', G.x + 20, G.z + 40], ['dragonfly', B.x - 30, B.z - 30],
  ];
  const n = 10;
  for (let i = 0; i < n; i++) {
    const a = Math.PI + 0.3 + (i / (n - 1)) * (Math.PI - 0.6);
    const r = 270 + (i % 3) * 20;
    out.push([(['moonbot', 'drone', 'moonbot', 'dragonfly', 'mechguard'] as EnemyType[])[i % 5], LAND_M_CENTER.x + Math.cos(a) * r, LAND_M_CENTER.z + Math.sin(a) * r]);
  }
  return out;
})();

/** The creatures of the Land of N. Appended last so old saves still match. */
export const SPAWNS_N: [EnemyType, number, number][] = (() => {
  const G = ICEGATE_N, K = ICEPAL_N, B = PINES_N, T = AURORA_N, Ch = SLED_N, S = SNOW_N;
  const out: [EnemyType, number, number][] = [
    ['snowbrute', G.x - 50, G.z + 6], ['snowbrute', G.x - 20, G.z - 5], ['snowbrute', G.x + 10, G.z + 8], ['snowbrute', G.x + 40, G.z - 6], ['snowbrute', G.x + 70, G.z + 6], ['snowbrute', G.x - 80, G.z - 4],
    ['snowbrute', B.x + 10, B.z + 10], ['snowbrute', B.x - 14, B.z + 4], ['wolf', B.x + 2, B.z - 16], ['wolf', B.x + 24, B.z - 6],
    ['frostguard', K.x - 12, K.z + 18], ['frostguard', K.x + 14, K.z + 16], ['frostguard', K.x - 24, K.z + 6], ['frostguard', K.x + 26, K.z + 4], ['frostguard', K.x, K.z + 28],
    ['snowbrute', Ch.x - 60, Ch.z - 10], ['snowbrute', Ch.x + 55, Ch.z + 12], ['snowbrute', T.x - 10, T.z - 30], ['snowbrute', T.x + 20, T.z - 22],
    ['wolf', S.x - 30, S.z + 40], ['wolf', S.x + 10, S.z + 50], ['wolf', S.x + 40, S.z + 30], ['wolf', B.x - 30, B.z + 40], ['wolf', S.x + 60, S.z + 55],
    ['crow', Ch.x - 80, Ch.z + 40], ['crow', Ch.x + 80, Ch.z + 30], ['crow', G.x + 20, G.z + 40], ['crow', B.x - 30, B.z - 30],
  ];
  const n = 10;
  for (let i = 0; i < n; i++) {
    const a = Math.PI + 0.3 + (i / (n - 1)) * (Math.PI - 0.6);
    const r = 270 + (i % 3) * 20;
    out.push([(['snowbrute', 'wolf', 'snowbrute', 'crow', 'frostguard'] as EnemyType[])[i % 5], LAND_N_CENTER.x + Math.cos(a) * r, LAND_N_CENTER.z + Math.sin(a) * r]);
  }
  return out;
})();

/** The creatures of the Land of O. Appended last so old saves still match. */
export const SPAWNS_O: [EnemyType, number, number][] = (() => {
  const G = GATE_O, K = TOWER_O, B = WOODS_O, T = HILL_O, Ch = ROAD_O, S = ORCHARD_O;
  const out: [EnemyType, number, number][] = [
    ['strawfiend', G.x - 50, G.z + 6], ['strawfiend', G.x - 20, G.z - 5], ['strawfiend', G.x + 10, G.z + 8], ['strawfiend', G.x + 40, G.z - 6], ['strawfiend', G.x + 70, G.z + 6], ['strawfiend', G.x - 80, G.z - 4],
    ['strawfiend', B.x + 10, B.z + 10], ['strawfiend', B.x - 14, B.z + 4], ['boar', B.x + 2, B.z - 16], ['boar', B.x + 24, B.z - 6],
    ['gourdknight', K.x - 12, K.z + 18], ['gourdknight', K.x + 14, K.z + 16], ['gourdknight', K.x - 24, K.z + 6], ['gourdknight', K.x + 26, K.z + 4], ['gourdknight', K.x, K.z + 28],
    ['strawfiend', Ch.x - 60, Ch.z - 10], ['strawfiend', Ch.x + 55, Ch.z + 12], ['strawfiend', T.x - 10, T.z - 30], ['strawfiend', T.x + 20, T.z - 22],
    ['boar', S.x - 30, S.z + 40], ['boar', S.x + 10, S.z + 50], ['boar', S.x + 40, S.z + 30], ['boar', B.x - 30, B.z + 40], ['boar', S.x + 60, S.z + 55],
    ['crow', Ch.x - 80, Ch.z + 40], ['crow', Ch.x + 80, Ch.z + 30], ['crow', G.x + 20, G.z + 40], ['crow', B.x - 30, B.z - 30],
  ];
  const n = 10;
  for (let i = 0; i < n; i++) {
    const a = Math.PI + 0.3 + (i / (n - 1)) * (Math.PI - 0.6);
    const r = 270 + (i % 3) * 20;
    out.push([(['strawfiend', 'boar', 'strawfiend', 'crow', 'gourdknight'] as EnemyType[])[i % 5], LAND_O_CENTER.x + Math.cos(a) * r, LAND_O_CENTER.z + Math.sin(a) * r]);
  }
  return out;
})();

/** The creatures of the Land of Q. Appended last so old saves still match. */
export const SPAWNS_Q: [EnemyType, number, number][] = (() => {
  const G = GATE_Q, K = TOMB_Q, B = QUARRY_Q, T = PYR_Q, Ch = ROAD_Q, S = DUNES_Q;
  const out: [EnemyType, number, number][] = [
    ['tombmummy', G.x - 50, G.z + 6], ['tombmummy', G.x - 20, G.z - 5], ['tombmummy', G.x + 10, G.z + 8], ['tombmummy', G.x + 40, G.z - 6], ['tombmummy', G.x + 70, G.z + 6], ['tombmummy', G.x - 80, G.z - 4],
    ['tombmummy', B.x + 10, B.z + 10], ['tombmummy', B.x - 14, B.z + 4], ['wolf', B.x + 2, B.z - 16], ['wolf', B.x + 24, B.z - 6],
    ['jackalguard', K.x - 12, K.z + 18], ['jackalguard', K.x + 14, K.z + 16], ['jackalguard', K.x - 24, K.z + 6], ['jackalguard', K.x + 26, K.z + 4], ['jackalguard', K.x, K.z + 28],
    ['tombmummy', Ch.x - 60, Ch.z - 10], ['tombmummy', Ch.x + 55, Ch.z + 12], ['tombmummy', T.x - 10, T.z - 30], ['tombmummy', T.x + 20, T.z - 22],
    ['wolf', S.x - 30, S.z + 40], ['wolf', S.x + 10, S.z + 50], ['wolf', S.x + 40, S.z + 30], ['wolf', B.x - 30, B.z + 40], ['wolf', S.x + 60, S.z + 55],
    ['crow', Ch.x - 80, Ch.z + 40], ['crow', Ch.x + 80, Ch.z + 30], ['crow', G.x + 20, G.z + 40], ['crow', B.x - 30, B.z - 30],
  ];
  const n = 10;
  for (let i = 0; i < n; i++) {
    const a = Math.PI + 0.3 + (i / (n - 1)) * (Math.PI - 0.6);
    const r = 270 + (i % 3) * 20;
    out.push([(['tombmummy', 'wolf', 'tombmummy', 'crow', 'jackalguard'] as EnemyType[])[i % 5], LAND_Q_CENTER.x + Math.cos(a) * r, LAND_Q_CENTER.z + Math.sin(a) * r]);
  }
  return out;
})();

/** The creatures of the Land of R. Appended last so old saves still match. */
export const SPAWNS_R: [EnemyType, number, number][] = (() => {
  const G = GATE_R, K = FORT_R, B = RUINS_R, T = FALLS_R, Ch = ROAD_R, S = FERN_R;
  const out: [EnemyType, number, number][] = [
    ['vinecreeper', G.x - 50, G.z + 6], ['vinecreeper', G.x - 20, G.z - 5], ['vinecreeper', G.x + 10, G.z + 8], ['vinecreeper', G.x + 40, G.z - 6], ['vinecreeper', G.x + 70, G.z + 6], ['vinecreeper', G.x - 80, G.z - 4],
    ['vinecreeper', B.x + 10, B.z + 10], ['vinecreeper', B.x - 14, B.z + 4], ['boar', B.x + 2, B.z - 16], ['boar', B.x + 24, B.z - 6],
    ['junglestalker', K.x - 12, K.z + 18], ['junglestalker', K.x + 14, K.z + 16], ['junglestalker', K.x - 24, K.z + 6], ['junglestalker', K.x + 26, K.z + 4], ['junglestalker', K.x, K.z + 28],
    ['vinecreeper', Ch.x - 60, Ch.z - 10], ['vinecreeper', Ch.x + 55, Ch.z + 12], ['vinecreeper', T.x - 10, T.z - 30], ['vinecreeper', T.x + 20, T.z - 22],
    ['boar', S.x - 30, S.z + 40], ['boar', S.x + 10, S.z + 50], ['boar', S.x + 40, S.z + 30], ['boar', B.x - 30, B.z + 40], ['boar', S.x + 60, S.z + 55],
    ['crow', Ch.x - 80, Ch.z + 40], ['crow', Ch.x + 80, Ch.z + 30], ['crow', G.x + 20, G.z + 40], ['crow', B.x - 30, B.z - 30],
  ];
  const n = 10;
  for (let i = 0; i < n; i++) {
    const a = Math.PI + 0.3 + (i / (n - 1)) * (Math.PI - 0.6);
    const r = 270 + (i % 3) * 20;
    out.push([(['vinecreeper', 'boar', 'vinecreeper', 'crow', 'junglestalker'] as EnemyType[])[i % 5], LAND_R_CENTER.x + Math.cos(a) * r, LAND_R_CENTER.z + Math.sin(a) * r]);
  }
  return out;
})();

/** The creatures of the Land of S. Appended last so old saves still match. */
export const SPAWNS_S: [EnemyType, number, number][] = (() => {
  const G = GATE_S, K = KRAAL_S, B = BAOBAB_S, T = ROCK_S, Ch = ROAD_S, S = PLAINS_S;
  const out: [EnemyType, number, number][] = [
    ['dustraider', G.x - 50, G.z + 6], ['dustraider', G.x - 20, G.z - 5], ['dustraider', G.x + 10, G.z + 8], ['dustraider', G.x + 40, G.z - 6], ['dustraider', G.x + 70, G.z + 6], ['dustraider', G.x - 80, G.z - 4],
    ['dustraider', B.x + 10, B.z + 10], ['dustraider', B.x - 14, B.z + 4], ['wolf', B.x + 2, B.z - 16], ['wolf', B.x + 24, B.z - 6],
    ['thornguard', K.x - 12, K.z + 18], ['thornguard', K.x + 14, K.z + 16], ['thornguard', K.x - 24, K.z + 6], ['thornguard', K.x + 26, K.z + 4], ['thornguard', K.x, K.z + 28],
    ['dustraider', Ch.x - 60, Ch.z - 10], ['dustraider', Ch.x + 55, Ch.z + 12], ['dustraider', T.x - 10, T.z - 30], ['dustraider', T.x + 20, T.z - 22],
    ['wolf', S.x - 30, S.z + 40], ['wolf', S.x + 10, S.z + 50], ['wolf', S.x + 40, S.z + 30], ['wolf', B.x - 30, B.z + 40], ['wolf', S.x + 60, S.z + 55],
    ['crow', Ch.x - 80, Ch.z + 40], ['crow', Ch.x + 80, Ch.z + 30], ['crow', G.x + 20, G.z + 40], ['crow', B.x - 30, B.z - 30],
  ];
  const n = 10;
  for (let i = 0; i < n; i++) {
    const a = Math.PI + 0.3 + (i / (n - 1)) * (Math.PI - 0.6);
    const r = 270 + (i % 3) * 20;
    out.push([(['dustraider', 'wolf', 'dustraider', 'crow', 'thornguard'] as EnemyType[])[i % 5], LAND_S_CENTER.x + Math.cos(a) * r, LAND_S_CENTER.z + Math.sin(a) * r]);
  }
  return out;
})();

/** The creatures of the Land of T. Appended last so old saves still match. */
export const SPAWNS_T: [EnemyType, number, number][] = (() => {
  const G = GATE_T, K = CASTLE_T, B = YARD_T, T = HILL_T, Ch = ROAD_T, S = MEADOW_T;
  const out: [EnemyType, number, number][] = [
    ['windupsoldier', G.x - 50, G.z + 6], ['windupsoldier', G.x - 20, G.z - 5], ['windupsoldier', G.x + 10, G.z + 8], ['windupsoldier', G.x + 40, G.z - 6], ['windupsoldier', G.x + 70, G.z + 6], ['windupsoldier', G.x - 80, G.z - 4],
    ['windupsoldier', B.x + 10, B.z + 10], ['windupsoldier', B.x - 14, B.z + 4], ['wolf', B.x + 2, B.z - 16], ['wolf', B.x + 24, B.z - 6],
    ['tincaptain', K.x - 12, K.z + 18], ['tincaptain', K.x + 14, K.z + 16], ['tincaptain', K.x - 24, K.z + 6], ['tincaptain', K.x + 26, K.z + 4], ['tincaptain', K.x, K.z + 28],
    ['windupsoldier', Ch.x - 60, Ch.z - 10], ['windupsoldier', Ch.x + 55, Ch.z + 12], ['windupsoldier', T.x - 10, T.z - 30], ['windupsoldier', T.x + 20, T.z - 22],
    ['wolf', S.x - 30, S.z + 40], ['wolf', S.x + 10, S.z + 50], ['wolf', S.x + 40, S.z + 30], ['wolf', B.x - 30, B.z + 40], ['wolf', S.x + 60, S.z + 55],
    ['crow', Ch.x - 80, Ch.z + 40], ['crow', Ch.x + 80, Ch.z + 30], ['crow', G.x + 20, G.z + 40], ['crow', B.x - 30, B.z - 30],
  ];
  const n = 10;
  for (let i = 0; i < n; i++) {
    const a = Math.PI + 0.3 + (i / (n - 1)) * (Math.PI - 0.6);
    const r = 270 + (i % 3) * 20;
    out.push([(['windupsoldier', 'wolf', 'windupsoldier', 'crow', 'tincaptain'] as EnemyType[])[i % 5], LAND_T_CENTER.x + Math.cos(a) * r, LAND_T_CENTER.z + Math.sin(a) * r]);
  }
  return out;
})();

/** The creatures of the Land of U. Appended last so old saves still match. */
export const SPAWNS_U: [EnemyType, number, number][] = (() => {
  const G = GATE_U, K = HOLD_U, B = QUARRY_U, T = RIDGE_U, Ch = ROAD_U, S = CAVERN_U;
  const out: [EnemyType, number, number][] = [
    ['tunnelgoblin', G.x - 50, G.z + 6], ['tunnelgoblin', G.x - 20, G.z - 5], ['tunnelgoblin', G.x + 10, G.z + 8], ['tunnelgoblin', G.x + 40, G.z - 6], ['tunnelgoblin', G.x + 70, G.z + 6], ['tunnelgoblin', G.x - 80, G.z - 4],
    ['tunnelgoblin', B.x + 10, B.z + 10], ['tunnelgoblin', B.x - 14, B.z + 4], ['wolf', B.x + 2, B.z - 16], ['wolf', B.x + 24, B.z - 6],
    ['rockgolem', K.x - 12, K.z + 18], ['rockgolem', K.x + 14, K.z + 16], ['rockgolem', K.x - 24, K.z + 6], ['rockgolem', K.x + 26, K.z + 4], ['rockgolem', K.x, K.z + 28],
    ['tunnelgoblin', Ch.x - 60, Ch.z - 10], ['tunnelgoblin', Ch.x + 55, Ch.z + 12], ['tunnelgoblin', T.x - 10, T.z - 30], ['tunnelgoblin', T.x + 20, T.z - 22],
    ['wolf', S.x - 30, S.z + 40], ['wolf', S.x + 10, S.z + 50], ['wolf', S.x + 40, S.z + 30], ['wolf', B.x - 30, B.z + 40], ['wolf', S.x + 60, S.z + 55],
    ['snake', Ch.x - 80, Ch.z + 40], ['snake', Ch.x + 80, Ch.z + 30], ['snake', G.x + 20, G.z + 40], ['snake', B.x - 30, B.z - 30],
  ];
  const n = 10;
  for (let i = 0; i < n; i++) {
    const a = Math.PI + 0.3 + (i / (n - 1)) * (Math.PI - 0.6);
    const r = 270 + (i % 3) * 20;
    out.push([(['tunnelgoblin', 'wolf', 'tunnelgoblin', 'snake', 'rockgolem'] as EnemyType[])[i % 5], LAND_U_CENTER.x + Math.cos(a) * r, LAND_U_CENTER.z + Math.sin(a) * r]);
  }
  return out;
})();

/** The creatures of the Land of V. Appended last so old saves still match. */
export const SPAWNS_V: [EnemyType, number, number][] = (() => {
  const G = GATE_V, K = HALL_V, B = FOREST_V, T = HILL_V, Ch = ROAD_V, S = FARM_V;
  const out: [EnemyType, number, number][] = [
    ['vikingraider', G.x - 50, G.z + 6], ['vikingraider', G.x - 20, G.z - 5], ['vikingraider', G.x + 10, G.z + 8], ['vikingraider', G.x + 40, G.z - 6], ['vikingraider', G.x + 70, G.z + 6], ['vikingraider', G.x - 80, G.z - 4],
    ['vikingraider', B.x + 10, B.z + 10], ['vikingraider', B.x - 14, B.z + 4], ['wolf', B.x + 2, B.z - 16], ['wolf', B.x + 24, B.z - 6],
    ['berserker', K.x - 12, K.z + 18], ['berserker', K.x + 14, K.z + 16], ['berserker', K.x - 24, K.z + 6], ['berserker', K.x + 26, K.z + 4], ['berserker', K.x, K.z + 28],
    ['vikingraider', Ch.x - 60, Ch.z - 10], ['vikingraider', Ch.x + 55, Ch.z + 12], ['vikingraider', T.x - 10, T.z - 30], ['vikingraider', T.x + 20, T.z - 22],
    ['wolf', S.x - 30, S.z + 40], ['wolf', S.x + 10, S.z + 50], ['wolf', S.x + 40, S.z + 30], ['wolf', B.x - 30, B.z + 40], ['wolf', S.x + 60, S.z + 55],
    ['crow', Ch.x - 80, Ch.z + 40], ['crow', Ch.x + 80, Ch.z + 30], ['crow', G.x + 20, G.z + 40], ['crow', B.x - 30, B.z - 30],
  ];
  const n = 10;
  for (let i = 0; i < n; i++) {
    const a = Math.PI + 0.3 + (i / (n - 1)) * (Math.PI - 0.6);
    const r = 270 + (i % 3) * 20;
    out.push([(['vikingraider', 'wolf', 'vikingraider', 'crow', 'berserker'] as EnemyType[])[i % 5], LAND_V_CENTER.x + Math.cos(a) * r, LAND_V_CENTER.z + Math.sin(a) * r]);
  }
  return out;
})();

/** The creatures of the Land of W. Appended last so old saves still match. */
export const SPAWNS_W: [EnemyType, number, number][] = (() => {
  const G = GATE_W, K = TOWER_W, B = WOOD_W, T = HILL_W, Ch = ROAD_W, S = GARDEN_W;
  const out: [EnemyType, number, number][] = [
    ['darkapprentice', G.x - 50, G.z + 6], ['darkapprentice', G.x - 20, G.z - 5], ['darkapprentice', G.x + 10, G.z + 8], ['darkapprentice', G.x + 40, G.z - 6], ['darkapprentice', G.x + 70, G.z + 6], ['darkapprentice', G.x - 80, G.z - 4],
    ['darkapprentice', B.x + 10, B.z + 10], ['darkapprentice', B.x - 14, B.z + 4], ['boar', B.x + 2, B.z - 16], ['boar', B.x + 24, B.z - 6],
    ['warlock', K.x - 12, K.z + 18], ['warlock', K.x + 14, K.z + 16], ['warlock', K.x - 24, K.z + 6], ['warlock', K.x + 26, K.z + 4], ['warlock', K.x, K.z + 28],
    ['darkapprentice', Ch.x - 60, Ch.z - 10], ['darkapprentice', Ch.x + 55, Ch.z + 12], ['darkapprentice', T.x - 10, T.z - 30], ['darkapprentice', T.x + 20, T.z - 22],
    ['boar', S.x - 30, S.z + 40], ['boar', S.x + 10, S.z + 50], ['boar', S.x + 40, S.z + 30], ['boar', B.x - 30, B.z + 40], ['boar', S.x + 60, S.z + 55],
    ['crow', Ch.x - 80, Ch.z + 40], ['crow', Ch.x + 80, Ch.z + 30], ['crow', G.x + 20, G.z + 40], ['crow', B.x - 30, B.z - 30],
  ];
  const n = 10;
  for (let i = 0; i < n; i++) {
    const a = Math.PI + 0.3 + (i / (n - 1)) * (Math.PI - 0.6);
    const r = 270 + (i % 3) * 20;
    out.push([(['darkapprentice', 'boar', 'darkapprentice', 'crow', 'warlock'] as EnemyType[])[i % 5], LAND_W_CENTER.x + Math.cos(a) * r, LAND_W_CENTER.z + Math.sin(a) * r]);
  }
  return out;
})();

/** The creatures of the Land of X. Appended last so old saves still match. */
export const SPAWNS_X: [EnemyType, number, number][] = (() => {
  const G = GATE_X, K = SHIP_X, B = CRASH_X, T = HILL_X, Ch = ROAD_X, S = FIELD_X;
  const out: [EnemyType, number, number][] = [
    ['xenodrone', G.x - 50, G.z + 6], ['xenodrone', G.x - 20, G.z - 5], ['xenodrone', G.x + 10, G.z + 8], ['xenodrone', G.x + 40, G.z - 6], ['xenodrone', G.x + 70, G.z + 6], ['xenodrone', G.x - 80, G.z - 4],
    ['xenodrone', B.x + 10, B.z + 10], ['xenodrone', B.x - 14, B.z + 4], ['snake', B.x + 2, B.z - 16], ['snake', B.x + 24, B.z - 6],
    ['xenoguard', K.x - 12, K.z + 18], ['xenoguard', K.x + 14, K.z + 16], ['xenoguard', K.x - 24, K.z + 6], ['xenoguard', K.x + 26, K.z + 4], ['xenoguard', K.x, K.z + 28],
    ['xenodrone', Ch.x - 60, Ch.z - 10], ['xenodrone', Ch.x + 55, Ch.z + 12], ['xenodrone', T.x - 10, T.z - 30], ['xenodrone', T.x + 20, T.z - 22],
    ['snake', S.x - 30, S.z + 40], ['snake', S.x + 10, S.z + 50], ['snake', S.x + 40, S.z + 30], ['snake', B.x - 30, B.z + 40], ['snake', S.x + 60, S.z + 55],
    ['crow', Ch.x - 80, Ch.z + 40], ['crow', Ch.x + 80, Ch.z + 30], ['crow', G.x + 20, G.z + 40], ['crow', B.x - 30, B.z - 30],
  ];
  const n = 10;
  for (let i = 0; i < n; i++) {
    const a = Math.PI + 0.3 + (i / (n - 1)) * (Math.PI - 0.6);
    const r = 270 + (i % 3) * 20;
    out.push([(['xenodrone', 'snake', 'xenodrone', 'crow', 'xenoguard'] as EnemyType[])[i % 5], LAND_X_CENTER.x + Math.cos(a) * r, LAND_X_CENTER.z + Math.sin(a) * r]);
  }
  return out;
})();

/** The creatures of the Land of Y. Appended last so old saves still match. */
export const SPAWNS_Y: [EnemyType, number, number][] = (() => {
  const G = GATE_Y, K = DEN_Y, B = VALLEY_Y, T = PEAK_Y, Ch = ROAD_Y, S = PASTURE_Y;
  const out: [EnemyType, number, number][] = [
    ['yeticub', G.x - 50, G.z + 6], ['yeticub', G.x - 20, G.z - 5], ['yeticub', G.x + 10, G.z + 8], ['yeticub', G.x + 40, G.z - 6], ['yeticub', G.x + 70, G.z + 6], ['yeticub', G.x - 80, G.z - 4],
    ['yeticub', B.x + 10, B.z + 10], ['yeticub', B.x - 14, B.z + 4], ['wolf', B.x + 2, B.z - 16], ['wolf', B.x + 24, B.z - 6],
    ['yetiwarrior', K.x - 12, K.z + 18], ['yetiwarrior', K.x + 14, K.z + 16], ['yetiwarrior', K.x - 24, K.z + 6], ['yetiwarrior', K.x + 26, K.z + 4], ['yetiwarrior', K.x, K.z + 28],
    ['yeticub', Ch.x - 60, Ch.z - 10], ['yeticub', Ch.x + 55, Ch.z + 12], ['yeticub', T.x - 10, T.z - 30], ['yeticub', T.x + 20, T.z - 22],
    ['wolf', S.x - 30, S.z + 40], ['wolf', S.x + 10, S.z + 50], ['wolf', S.x + 40, S.z + 30], ['wolf', B.x - 30, B.z + 40], ['wolf', S.x + 60, S.z + 55],
    ['crow', Ch.x - 80, Ch.z + 40], ['crow', Ch.x + 80, Ch.z + 30], ['crow', G.x + 20, G.z + 40], ['crow', B.x - 30, B.z - 30],
  ];
  const n = 10;
  for (let i = 0; i < n; i++) {
    const a = Math.PI + 0.3 + (i / (n - 1)) * (Math.PI - 0.6);
    const r = 270 + (i % 3) * 20;
    out.push([(['yeticub', 'wolf', 'yeticub', 'crow', 'yetiwarrior'] as EnemyType[])[i % 5], LAND_Y_CENTER.x + Math.cos(a) * r, LAND_Y_CENTER.z + Math.sin(a) * r]);
  }
  return out;
})();
