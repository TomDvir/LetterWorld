import { hamletsOf, PONDS } from './hamlets';
import { isletAt, isletHeight } from './isles';
import { LAND_Y_CENTER, LAND_X_CENTER, LAND_W_CENTER, LAND_V_CENTER, LAND_U_CENTER, LAND_T_CENTER, LAND_S_CENTER, LAND_R_CENTER, LAND_Q_CENTER, LAND_O_CENTER, LAND_N_CENTER, LAND_M_CENTER, LAND_L_CENTER, LAND_K_CENTER, LAND_H_CENTER, LAND_P_CENTER, LAND_G_CENTER, LAND_G_RADIUS, GATE_G, GATE_F_WEST, LAND_I_CENTER, LAND_J_CENTER, GATE_E_WEST, GATE_F, LAND_F_CENTER, LAND_F_RADIUS, GATE_B_WEST, GATE_D, GATE_D_WEST, GATE_E, LAND_E_CENTER, LAND_E_RADIUS, LAND_D_CENTER, LAND_D_RADIUS, LAND_B_CENTER, LAND_B_RADIUS, LAND_C_CENTER, LAND_C_RADIUS, LAND_Z_CENTER, LAND_Z_RADIUS, GATE_A_WEST, GATE_B, GATE_C, GATE_C_EAST, GATE_Z, landAt } from './lands';

/** The shape of the lands. Pure functions (no graphics), so they can be tested. x = east, z = south. */
export const WORLD_RADIUS = 428; // invisible wall

export const VILLAGE = { x: 0, z: 0 };
export const FOREST = { x: 125, z: 15, r: 80 };
export const CAVE_MOUND = { x: -45, z: 160, r: 30, h: 9 };
export const VOLCANO = { x: 40, z: -200, r: 80, h: 48, craterR: 14 };
export const ARENA = { x: -165, z: -40, r: 38 };
export const MEADOW = { x: 80, z: 80, r: 16 }; // an empty clearing

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
export const smooth = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const dist = (x: number, z: number, p: { x: number; z: number }) => Math.hypot(x - p.x, z - p.z);

function rolling(x: number, z: number) {
  return 1.4 * Math.sin(x * 0.021 + 1) * Math.cos(z * 0.017) + 0.7 * Math.sin(x * 0.05 + z * 0.043) + 0.5 * Math.cos(x * 0.09 - z * 0.07);
}

/** Height of the volcano at distance r from its centre. */
export function volcanoHeight(r: number): number {
  const v = VOLCANO;
  if (r >= v.r) return 0;
  const rimH = v.h * Math.pow((v.r - v.craterR) / v.r, 1.2);
  if (r < v.craterR) return rimH - (v.craterR - r) * 0.6; // crater bowl
  return v.h * Math.pow((v.r - r) / v.r, 1.2);
}

// ----- Land of C (Roman town) -----
export const FORUM = { x: LAND_C_CENTER.x, z: LAND_C_CENTER.z, r: 55 };
export const COLOSSEUM = { x: LAND_C_CENTER.x, z: LAND_C_CENTER.z - 130, r: 45 };
export const BANDIT_CAMP = { x: LAND_C_CENTER.x + 150, z: LAND_C_CENTER.z + 120, r: 26 };
/** The chariot track east of the forum (a flat round clearing). */
export const RACE = { x: LAND_C_CENTER.x + 90, z: LAND_C_CENTER.z - 60, r: 30 };
export const WOLF_HILLS = { x: LAND_C_CENTER.x - 170, z: LAND_C_CENTER.z + 100, r: 100 };

function rollingC(x: number, z: number) {
  const lx = x - LAND_C_CENTER.x, lz = z - LAND_C_CENTER.z;
  return 3.0 * Math.sin(lx * 0.012 + 0.5) * Math.cos(lz * 0.010) + 1.6 * Math.sin(lx * 0.03 + lz * 0.026) + 0.8 * Math.cos(lx * 0.06 - lz * 0.045);
}

function heightC(x: number, z: number): number {
  let h = rollingC(x, z);
  h *= smooth(FORUM.r, FORUM.r + 40, dist(x, z, FORUM));                    // flat forum and town centre
  h *= smooth(COLOSSEUM.r + 4, COLOSSEUM.r + 40, dist(x, z, COLOSSEUM));    // flat Colosseum ground
  h *= smooth(BANDIT_CAMP.r, BANDIT_CAMP.r + 24, dist(x, z, BANDIT_CAMP));  // flat bandit camp
  h *= smooth(RACE.r + 10, RACE.r + 34, dist(x, z, RACE));                  // flat chariot track
  h *= smooth(32, 58, dist(x, z, GATE_C));                                   // flat in front of the west gate
  h *= smooth(32, 58, dist(x, z, GATE_C_EAST));                              // flat in front of the east gate
  const e = Math.hypot(x - LAND_C_CENTER.x, z - LAND_C_CENTER.z);
  if (e > 364) h += 30 * Math.pow((e - 364) / 30, 2);                        // mountain wall at the edge
  return h;
}

// ----- Land of D (the dragon kingdom: a castle town, a dark forest, Dragon's Peak) -----
const DC = LAND_D_CENTER;
export const TOWN_D = { x: DC.x, z: DC.z, r: 60 };                                   // the market square at the foot of the castle hill
export const CASTLE = { x: DC.x, z: DC.z - 75, r: 34, h: 9 };                         // the castle stands on a hill with a flat top
export const DARK_FOREST = { x: DC.x - 170, z: DC.z + 110, r: 100 };
export const KNIGHT_CAMP = { x: DC.x - 150, z: DC.z - 160, r: 30 };                   // the dark knights
export const LAIR = { x: DC.x + 135, z: DC.z - 115, r: 38 };                          // flat ground at the foot of Dragon's Peak
export const PEAK = { x: DC.x + 135, z: DC.z - 255, r: 125, h: 55 };                  // Dragon's Peak: a mountain with the dragon's cave
export const FARMLAND = { x: DC.x + 140, z: DC.z + 120, r: 60 };

function rollingD(x: number, z: number) {
  const lx = x - DC.x, lz = z - DC.z;
  return 2.8 * Math.sin(lx * 0.012 + 2.1) * Math.cos(lz * 0.012) + 1.5 * Math.sin(lx * 0.03 + lz * 0.025) + 0.7 * Math.cos(lx * 0.06 - lz * 0.05);
}

/** The west gate of the Land of E needs flat ground in front of it. */
function flatGateE(x: number, z: number, h: number): number { return h * smooth(32, 58, dist(x, z, GATE_E_WEST)); }

/** The west gate of the Land of D needs flat ground in front of it. */
function flatGateD(x: number, z: number, h: number): number { return h * smooth(32, 58, dist(x, z, GATE_D_WEST)); }

function heightD(x: number, z: number): number {
  let h = rollingD(x, z);
  h *= smooth(TOWN_D.r + 20, TOWN_D.r + 62, dist(x, z, TOWN_D));
  h *= smooth(KNIGHT_CAMP.r, KNIGHT_CAMP.r + 24, dist(x, z, KNIGHT_CAMP));
  h *= smooth(LAIR.r - 8, LAIR.r + 22, dist(x, z, LAIR));
  h *= smooth(FARMLAND.r - 20, FARMLAND.r + 10, dist(x, z, FARMLAND));
  h *= smooth(32, 58, dist(x, z, GATE_D));
  h *= smooth(CASTLE.r, CASTLE.r + 30, dist(x, z, CASTLE));
  const dc = dist(x, z, CASTLE);
  h += CASTLE.h * (1 - smooth(CASTLE.r * 0.85, CASTLE.r + 30, dc));                    // the castle hill: flat top, gentle slope
  h += PEAK.h * (1 - smooth(8, PEAK.r, dist(x, z, PEAK)));                             // Dragon's Peak
  const e = Math.hypot(x - DC.x, z - DC.z);
  if (e > 364) h += 30 * Math.pow((e - 364) / 30, 2);
  return h;
}

// ----- Land of F (the Wild West: a dusty frontier town, a railway station, a gold canyon with an outlaw hideout) -----
const FC = LAND_F_CENTER;
export const TOWN_F = { x: FC.x, z: FC.z, r: 70 };                                   // Dusty Gulch: the main street runs east-west through it
export const STATION_F = { x: FC.x - 90, z: FC.z + 115, r: 42 };                     // the railway station with the parked train
export const CANYON = { x: FC.x + 165, z: FC.z - 150, r: 70 };                       // the gold canyon: red rock walls round a flat floor
export const HIDEOUT = { x: FC.x + 165, z: FC.z - 190, r: 30 };                      // the outlaws' hideout at the end of the canyon
export const MINE_F = { x: FC.x - 185, z: FC.z - 140, r: 30 };                       // the old gold mine
export const RANCH = { x: FC.x - 175, z: FC.z + 50, r: 40 };                         // the corral
export const DRY_GULCH = { x: FC.x + 150, z: FC.z - 95, r: 28 };                    // where the train stops: the mouth of the canyon

function rollingF(x: number, z: number) {
  const lx = x - FC.x, lz = z - FC.z;
  return 2.0 * Math.sin(lx * 0.011 + 0.9) * Math.cos(lz * 0.013) + 1.1 * Math.sin(lx * 0.028 + lz * 0.022) + 0.5 * Math.cos(lx * 0.07 - lz * 0.05);
}

function heightF(x: number, z: number): number {
  let h = rollingF(x, z);
  h *= smooth(TOWN_F.r + 10, TOWN_F.r + 60, dist(x, z, TOWN_F));
  h *= smooth(STATION_F.r - 6, STATION_F.r + 24, dist(x, z, STATION_F));
  h *= smooth(CANYON.r - 4, CANYON.r + 22, dist(x, z, CANYON));
  h *= smooth(HIDEOUT.r - 4, HIDEOUT.r + 18, dist(x, z, HIDEOUT));
  h *= smooth(MINE_F.r - 4, MINE_F.r + 20, dist(x, z, MINE_F));
  h *= smooth(RANCH.r - 6, RANCH.r + 20, dist(x, z, RANCH));
  h *= smooth(DRY_GULCH.r - 4, DRY_GULCH.r + 20, dist(x, z, DRY_GULCH));
  h *= smooth(32, 58, dist(x, z, GATE_F));
  h *= smooth(32, 58, dist(x, z, GATE_E_WEST));
  h *= smooth(32, 58, dist(x, z, GATE_F_WEST));
  const e = Math.hypot(x - FC.x, z - FC.z);
  if (e > 364) h += 30 * Math.pow((e - 364) / 30, 2);
  return h;
}

// ----- Land of G (the Moon Base: a dome town, a launch pad with a rocket, a crater with an grenadier nest) -----
const GC = LAND_G_CENTER;
export const BASE_G = { x: GC.x, z: GC.z, r: 70 };                                   // Grandville: the main street runs east-west through it
export const PAD_G = { x: GC.x - 90, z: GC.z + 115, r: 42 };                         // the battery with the hot air balloon
export const CRATER_G = { x: GC.x + 165, z: GC.z - 150, r: 70 };                     // the Great Battlefield: low rocky ridges round a flat floor
export const NEST_G = { x: GC.x + 165, z: GC.z - 190, r: 30 };                       // the grenadier nest at the end of the crater
export const OBSERVATORY_G = { x: GC.x - 185, z: GC.z - 140, r: 30 };               // the windmill on Windmill Hill
export const GARDEN_G = { x: GC.x - 175, z: GC.z + 50, r: 40 };                      // the vineyard
export const LANDING_G = { x: GC.x + 150, z: GC.z - 95, r: 28 };                    // where the balloon lands: the Hill of Glory
/** Gentle green hills: [dx, dz, radius, height]. */
export const HILLS_G: [number, number, number, number][] = [[-60, -200, 40, 7], [95, 130, 28, 4], [-250, 150, 45, 9], [230, 120, 34, 6], [20, 250, 42, 8], [-120, 190, 26, 4], [270, -40, 36, 7], [-290, -50, 30, 5], [40, -280, 38, 8]];

function rollingG(x: number, z: number) {
  const lx = x - GC.x, lz = z - GC.z;
  let h = 1.6 * Math.sin(lx * 0.012 + 0.4) * Math.cos(lz * 0.011) + 0.8 * Math.sin(lx * 0.03 + lz * 0.025);
  for (const [cx, cz, r, d] of HILLS_G) {
    const t = Math.hypot(lx - cx, lz - cz) / r;
    if (t < 1) h += d * (1 - t * t) * (1 - t * t);   // a smooth hill
  }
  return h;
}

function heightG(x: number, z: number): number {
  let h = rollingG(x, z);
  h *= smooth(BASE_G.r + 10, BASE_G.r + 60, dist(x, z, BASE_G));
  h *= smooth(PAD_G.r - 6, PAD_G.r + 24, dist(x, z, PAD_G));
  h *= smooth(CRATER_G.r - 4, CRATER_G.r + 22, dist(x, z, CRATER_G));
  h *= smooth(NEST_G.r - 4, NEST_G.r + 18, dist(x, z, NEST_G));
  h *= smooth(OBSERVATORY_G.r - 4, OBSERVATORY_G.r + 20, dist(x, z, OBSERVATORY_G));
  h *= smooth(GARDEN_G.r - 6, GARDEN_G.r + 20, dist(x, z, GARDEN_G));
  h *= smooth(LANDING_G.r - 4, LANDING_G.r + 20, dist(x, z, LANDING_G));
  h *= smooth(32, 58, dist(x, z, GATE_G));
  const e = Math.hypot(x - GC.x, z - GC.z);
  if (e > 364) h += 30 * Math.pow((e - 364) / 30, 2);
  return h;
}


// ----- Land of P (the pirate island: Port Skull, a skull fortress, a treasure bay, a pirate camp; reached by ship over the sea of the Land of E) -----
const PC = LAND_P_CENTER;
export const ISLAND_P = { x: PC.x, z: PC.z, r: 205 };                                 // the walkable island (the beach ends here)
export const TOWN_P = { x: PC.x, z: PC.z - 95, r: 55 };                              // Port Skull: the tavern, the shipyard, the market
export const FORT_P = { x: PC.x + 60, z: PC.z + 70, r: 34, h: 16 };                  // Skull Fortress on a hill: Blackbeard
export const BAY_P = { x: PC.x - 120, z: PC.z + 55, r: 30 };                         // the treasure bay with the cave
export const CAMP_P = { x: PC.x + 125, z: PC.z - 30, r: 38 };                        // the pirate camp
export const JUNGLE_P = { x: PC.x - 110, z: PC.z - 55, r: 60 };                      // palm jungle
export const PIER_P = { x: PC.x, z: PC.z - 215, w: 9, len: 90 };                     // the pier (centre z, from the quay into the sea to the north)
function rollingP(x: number, z: number) {
  const lx = x - PC.x, lz = z - PC.z;
  return 1.6 * Math.sin(lx * 0.015 + 0.8) * Math.cos(lz * 0.013) + 0.9 * Math.sin(lx * 0.035 + lz * 0.03) + 0.4 * Math.cos(lx * 0.07 - lz * 0.06);
}
/** The island ground: a dome of land in a deep sea (the sea is -3.2). */
export function heightPGround(x: number, z: number): number {
  let h = rollingP(x, z);
  h *= smooth(TOWN_P.r - 10, TOWN_P.r + 30, dist(x, z, TOWN_P));
  h *= smooth(CAMP_P.r - 6, CAMP_P.r + 18, dist(x, z, CAMP_P));
  h *= smooth(BAY_P.r - 6, BAY_P.r + 16, dist(x, z, BAY_P));
  const df = dist(x, z, FORT_P);
  h += FORT_P.h * (1 - smooth(8, FORT_P.r + 28, df));
  const d = dist(x, z, PC);
  return h * (1 - smooth(176, 208, d)) + (-3.2) * smooth(178, 222, d);
}
function heightP(x: number, z: number): number {
  const h = heightPGround(x, z);
  const onPier = Math.abs(x - PIER_P.x) < PIER_P.w / 2 + 0.5 && z > PIER_P.z - PIER_P.len / 2 && z < PIER_P.z + PIER_P.len / 2;
  return onPier ? Math.max(h, PIER_DECK) : h;
}

// ----- Land of E (the age of the great sea voyages: a harbour town, ships, a jungle, a pirate cove, the sea in the south) -----
const EC = LAND_E_CENTER;
export const TOWN_E = { x: EC.x, z: EC.z, r: 60 };                                   // Port Estrella: the market square
export const PALACE = { x: EC.x, z: EC.z - 70, r: 30 };                             // Queen Elena's palace
export const JUNGLE = { x: EC.x - 170, z: EC.z - 70, r: 105 };                      // palm jungle
export const NEW_SHORE = { x: EC.x + 160, z: EC.z - 120, r: 45 };                   // the "new world" shore with the island village
export const COVE = { x: EC.x + 150, z: EC.z + 125, r: 40 };                        // the pirates' cove (on the beach)
export const LIGHTHOUSE = { x: EC.x - 130, z: EC.z + 165, r: 14 };
export const HARBOUR = { x: EC.x, z: EC.z + 165, r: 38 };                           // the quay, where the pier starts
export const PIER = { x: EC.x, z: EC.z + 214, w: 9, len: 78 };                      // a wooden pier (centre z, from the quay z+175 to z+253) into the sea; ships lie next to it
export const PIER_DECK = 0.55;
export const HILL_E = { x: EC.x + 20, z: EC.z - 255, r: 120, h: 40 };               // the green hills in the north
/** The shore: the sea begins south of this line (z grows to the south). */
export const coastE = (x: number) => EC.z + 215 + 14 * Math.sin((x - EC.x) * 0.014 + 1);
export const SEA_LEVEL_E = -0.45;

function rollingE(x: number, z: number) {
  const lx = x - EC.x, lz = z - EC.z;
  return 2.2 * Math.sin(lx * 0.012 + 0.4) * Math.cos(lz * 0.012) + 1.2 * Math.sin(lx * 0.03 + lz * 0.025) + 0.6 * Math.cos(lx * 0.06 - lz * 0.05);
}

export function heightEGround(x: number, z: number): number {
  let h = rollingE(x, z);
  h *= smooth(TOWN_E.r + 40, TOWN_E.r + 90, dist(x, z, TOWN_E));
  h *= smooth(PALACE.r, PALACE.r + 26, dist(x, z, PALACE));
  h *= smooth(NEW_SHORE.r - 10, NEW_SHORE.r + 14, dist(x, z, NEW_SHORE));
  h *= smooth(COVE.r - 10, COVE.r + 14, dist(x, z, COVE));
  h *= smooth(HARBOUR.r - 6, HARBOUR.r + 30, dist(x, z, HARBOUR));
  h *= smooth(32, 58, dist(x, z, GATE_E));
  h *= smooth(32, 58, dist(x, z, GATE_D_WEST));
  h += HILL_E.h * (1 - smooth(10, HILL_E.r, dist(x, z, HILL_E)));
  const c = coastE(x);
  if (z > c - 22) h = h * (1 - smooth(c - 22, c, z)) + (-3.2) * smooth(c - 22, c + 14, z);        // the beach slopes down into the sea
  const e = Math.hypot(x - EC.x, z - EC.z);
  if (e > 364 && z < c) h += 30 * Math.pow((e - 364) / 30, 2);
  if (z > c + 100) { const hi = isletHeight(x, z); if (hi > h) h = hi; }       // the pirate islands in the sea
  return h;
}

/** The ground of the Land of E for the hero: the same, but the pier is a walkable deck over the water. */
function heightE(x: number, z: number): number {
  const h = heightEGround(x, z);
  const onPier = Math.abs(x - PIER.x) < PIER.w / 2 + 0.5 && z > PIER.z - PIER.len / 2 && z < PIER.z + PIER.len / 2;
  return onPier ? Math.max(h, PIER_DECK) : h;
}

// ----- Land of B (Bronze Age farmland) -----
const BC = LAND_B_CENTER;
export const MOOT = { x: BC.x, z: BC.z, r: 55 };                              // the stone circle in the middle of the village
export const FORGE = { x: BC.x + 42, z: BC.z + 30, r: 16 };                   // Brokk the blacksmith
export const FARMS = { x: BC.x + 130, z: BC.z + 110, r: 70 };                 // wheat fields and haystacks
export const BEAR_WOODS = { x: BC.x - 170, z: BC.z + 100, r: 100 };           // dark woods
export const HILLFORT = { x: BC.x + 150, z: BC.z - 130, r: 30, h: 12 };       // a raised hill with a wooden palisade: the thieves

function rollingB(x: number, z: number) {
  const lx = x - BC.x, lz = z - BC.z;
  return 2.6 * Math.sin(lx * 0.013 + 1.2) * Math.cos(lz * 0.011) + 1.4 * Math.sin(lx * 0.032 + lz * 0.027) + 0.7 * Math.cos(lx * 0.065 - lz * 0.05);
}

function heightB(x: number, z: number): number {
  let h = rollingB(x, z);
  h *= smooth(MOOT.r, MOOT.r + 40, dist(x, z, MOOT));                        // flat village
  h *= smooth(FARMS.r - 20, FARMS.r + 10, dist(x, z, FARMS));                // flat farm fields
  h *= smooth(32, 58, dist(x, z, GATE_B));                                    // flat in front of the gate
  h *= smooth(32, 58, dist(x, z, GATE_B_WEST));                               // flat in front of the west gate
  const dh = dist(x, z, HILLFORT);
  h += HILLFORT.h * (1 - smooth(HILLFORT.r, HILLFORT.r + 34, dh));            // the hillfort hill: flat top, gentle slope
  const e = Math.hypot(x - BC.x, z - BC.z);
  if (e > 364) h += 30 * Math.pow((e - 364) / 30, 2);                        // mountain wall at the edge
  return h;
}

// ----- Land of Z (modern city) -----
export const CITY_HALL = { x: LAND_Z_CENTER.x, z: LAND_Z_CENTER.z, r: 60 };
export const TOWER = { x: LAND_Z_CENTER.x, z: LAND_Z_CENTER.z - 150, r: 14 };          // the giant Central Tower
export const TOWER_PLAZA = { x: TOWER.x, z: TOWER.z, r: 45 };                         // flat ground at its foot: the Mega Robot is fought here
export const FACTORIES = [
  { x: LAND_Z_CENTER.x - 150, z: LAND_Z_CENTER.z - 110, r: 30 },
  { x: LAND_Z_CENTER.x + 165, z: LAND_Z_CENTER.z - 50, r: 30 },
  { x: LAND_Z_CENTER.x + 40, z: LAND_Z_CENTER.z + 165, r: 30 },
];
export const CONTROL_ROOM = { x: LAND_Z_CENTER.x - 45, z: LAND_Z_CENTER.z - 110 };
export const PARK = { x: LAND_Z_CENTER.x - 100, z: LAND_Z_CENTER.z + 60, r: 50 };
export const STATION = { x: LAND_Z_CENTER.x + 110, z: LAND_Z_CENTER.z + 95, r: 40 };

/** The city is flat (streets, plazas, factory yards); gentle hills only outside it. */
function heightZ(x: number, z: number): number {
  const lx = x - LAND_Z_CENTER.x, lz = z - LAND_Z_CENTER.z;
  let h = 1.5 * Math.sin(lx * 0.015) * Math.cos(lz * 0.013) + 0.8 * Math.sin(lx * 0.04 + lz * 0.03);
  const e = Math.hypot(lx, lz);
  h *= smooth(319, 359, e);
  h *= smooth(32, 58, dist(x, z, GATE_Z));                                   // flat in front of the gate
  if (e > 364) h += 30 * Math.pow((e - 364) / 30, 2);                        // mountain wall at the edge
  return h;
}

/** Each hamlet stands on a flat clearing. */
function flatHamlets(land: 'A' | 'B' | 'C', x: number, z: number, h: number): number {
  for (const m of hamletsOf(land)) { const d = Math.hypot(x - m.x, z - m.z); if (d < m.r + 30) h *= smooth(m.r - 4, m.r + 30, d); }
  for (const p of PONDS) {            // a shallow hollow: flat ground, sinking to a floor 0.9 m below
    if (p.land !== land) continue;
    const d = Math.hypot(x - p.x, z - p.z);
    if (d < p.r + 14) {
      const g = smooth(p.r, p.r + 14, d);                                    // outside the pond the land is as it was
      const bowl = -0.9 + 1.25 * smooth(p.r * 0.2, p.r, d);                  // a bowl: 0.9 m deep in the middle, a flat dry rim at 0.35 m
      h = bowl * (1 - g) + h * g;
    }
  }
  return h;
}

import { heightI, LAND_I_RADIUS } from './landI';
import { heightJ, LAND_J_RADIUS } from './landJ';
import { heightH, LAND_H_RADIUS } from './landH';
import { heightK, LAND_K_RADIUS } from './landK';
import { heightL, LAND_L_RADIUS } from './landL';
import { heightM, LAND_M_RADIUS } from './landM';
import { heightN, LAND_N_RADIUS } from './landN';
import { heightO, LAND_O_RADIUS } from './landO';
import { heightQ, LAND_Q_RADIUS } from './landQ';
import { heightR, LAND_R_RADIUS } from './landR';
import { heightS, LAND_S_RADIUS } from './landSafari';
import { heightT, LAND_T_RADIUS } from './landT';
import { heightU, LAND_U_RADIUS } from './landU';
import { heightV, LAND_V_RADIUS } from './landV';
import { heightW, LAND_W_RADIUS } from './landW';
import { heightX, LAND_X_RADIUS } from './landX';
import { heightY, LAND_Y_RADIUS } from './landY';
export function heightAt(x: number, z: number): number {
  const land = landAt(x, z);
  if (land === 'I') return heightI(x, z);
  if (land === 'J') return heightJ(x, z);
  if (land === 'H') return heightH(x, z);
  if (land === 'K') return heightK(x, z);
  if (land === 'L') return heightL(x, z);
  if (land === 'M') return heightM(x, z);
  if (land === 'N') return heightN(x, z);
  if (land === 'O') return heightO(x, z);
  if (land === 'Q') return heightQ(x, z);
  if (land === 'R') return heightR(x, z);
  if (land === 'S') return heightS(x, z);
  if (land === 'T') return heightT(x, z);
  if (land === 'U') return heightU(x, z);
  if (land === 'V') return heightV(x, z);
  if (land === 'W') return heightW(x, z);
  if (land === 'X') return heightX(x, z);
  if (land === 'Y') return heightY(x, z);
  if (land === 'P') return heightP(x, z);
  if (land === 'Z') return heightZ(x, z);
  if (land === 'D') return flatGateD(x, z, heightD(x, z));
  if (land === 'E') return flatGateE(x, z, heightE(x, z));
  if (land === 'G') return heightG(x, z);
  if (land === 'F') return heightF(x, z);
  if (land === 'B') return flatHamlets('B', x, z, heightB(x, z));
  if (land === 'C') return flatHamlets('C', x, z, heightC(x, z));
  let h = rolling(x, z);
  h *= smooth(20, 46, dist(x, z, GATE_A_WEST));   // flat in front of the west gate
  h *= smooth(28, 58, dist(x, z, VILLAGE));        // flat village
  h *= smooth(ARENA.r, ARENA.r + 22, dist(x, z, ARENA)); // flat T-Rex arena
  h *= smooth(MEADOW.r - 4, MEADOW.r + 10, dist(x, z, MEADOW)); // flat meadow
  const dc = dist(x, z, CAVE_MOUND);
  if (dc < CAVE_MOUND.r) h += CAVE_MOUND.h * (1 - smooth(0, CAVE_MOUND.r, dc));
  h += volcanoHeight(dist(x, z, VOLCANO));
  const e = Math.hypot(x, z);
  h = flatHamlets('A', x, z, h);
  if (e > 393) h += 24 * Math.pow((e - 393) / 35, 2); // mountain wall at the edge
  return h;
}

/** Keep a point inside the valley. */
/** True while the hero sails a ship on the sea of the Land of E (the sea is walkable only then). */
export const sailing = { on: false };
/** The height the hero stands at: the ground, or the water surface while sailing. */
export function standHeight(x: number, z: number): number { const h = heightAt(x, z); return sailing.on && h < SEA_LEVEL_E ? SEA_LEVEL_E : h; }
export function clampToWorld(x: number, z: number): [number, number] {
  const land = landAt(x, z);
  if (land === 'I') { const dx = x - LAND_I_CENTER.x, dz = z - LAND_I_CENTER.z, d = Math.hypot(dx, dz); return d <= LAND_I_RADIUS ? [x, z] : [LAND_I_CENTER.x + dx / d * LAND_I_RADIUS, LAND_I_CENTER.z + dz / d * LAND_I_RADIUS]; }
  if (land === 'H') { const dx = x - LAND_H_CENTER.x, dz = z - LAND_H_CENTER.z, d = Math.hypot(dx, dz); return d <= LAND_H_RADIUS ? [x, z] : [LAND_H_CENTER.x + dx / d * LAND_H_RADIUS, LAND_H_CENTER.z + dz / d * LAND_H_RADIUS]; }
  if (land === 'K') { const dx = x - LAND_K_CENTER.x, dz = z - LAND_K_CENTER.z, d = Math.hypot(dx, dz); return d <= LAND_K_RADIUS ? [x, z] : [LAND_K_CENTER.x + dx / d * LAND_K_RADIUS, LAND_K_CENTER.z + dz / d * LAND_K_RADIUS]; }
  if (land === 'L') { const dx = x - LAND_L_CENTER.x, dz = z - LAND_L_CENTER.z, d = Math.hypot(dx, dz); return d <= LAND_L_RADIUS ? [x, z] : [LAND_L_CENTER.x + dx / d * LAND_L_RADIUS, LAND_L_CENTER.z + dz / d * LAND_L_RADIUS]; }
  if (land === 'M') { const dx = x - LAND_M_CENTER.x, dz = z - LAND_M_CENTER.z, d = Math.hypot(dx, dz); return d <= LAND_M_RADIUS ? [x, z] : [LAND_M_CENTER.x + dx / d * LAND_M_RADIUS, LAND_M_CENTER.z + dz / d * LAND_M_RADIUS]; }
  if (land === 'N') { const dx = x - LAND_N_CENTER.x, dz = z - LAND_N_CENTER.z, d = Math.hypot(dx, dz); return d <= LAND_N_RADIUS ? [x, z] : [LAND_N_CENTER.x + dx / d * LAND_N_RADIUS, LAND_N_CENTER.z + dz / d * LAND_N_RADIUS]; }
  if (land === 'O') { const dx = x - LAND_O_CENTER.x, dz = z - LAND_O_CENTER.z, d = Math.hypot(dx, dz); return d <= LAND_O_RADIUS ? [x, z] : [LAND_O_CENTER.x + dx / d * LAND_O_RADIUS, LAND_O_CENTER.z + dz / d * LAND_O_RADIUS]; }
  if (land === 'Q') { const dx = x - LAND_Q_CENTER.x, dz = z - LAND_Q_CENTER.z, d = Math.hypot(dx, dz); return d <= LAND_Q_RADIUS ? [x, z] : [LAND_Q_CENTER.x + dx / d * LAND_Q_RADIUS, LAND_Q_CENTER.z + dz / d * LAND_Q_RADIUS]; }
  if (land === 'R') { const dx = x - LAND_R_CENTER.x, dz = z - LAND_R_CENTER.z, d = Math.hypot(dx, dz); return d <= LAND_R_RADIUS ? [x, z] : [LAND_R_CENTER.x + dx / d * LAND_R_RADIUS, LAND_R_CENTER.z + dz / d * LAND_R_RADIUS]; }
  if (land === 'S') { const dx = x - LAND_S_CENTER.x, dz = z - LAND_S_CENTER.z, d = Math.hypot(dx, dz); return d <= LAND_S_RADIUS ? [x, z] : [LAND_S_CENTER.x + dx / d * LAND_S_RADIUS, LAND_S_CENTER.z + dz / d * LAND_S_RADIUS]; }
  if (land === 'T') { const dx = x - LAND_T_CENTER.x, dz = z - LAND_T_CENTER.z, d = Math.hypot(dx, dz); return d <= LAND_T_RADIUS ? [x, z] : [LAND_T_CENTER.x + dx / d * LAND_T_RADIUS, LAND_T_CENTER.z + dz / d * LAND_T_RADIUS]; }
  if (land === 'U') { const dx = x - LAND_U_CENTER.x, dz = z - LAND_U_CENTER.z, d = Math.hypot(dx, dz); return d <= LAND_U_RADIUS ? [x, z] : [LAND_U_CENTER.x + dx / d * LAND_U_RADIUS, LAND_U_CENTER.z + dz / d * LAND_U_RADIUS]; }
  if (land === 'V') { const dx = x - LAND_V_CENTER.x, dz = z - LAND_V_CENTER.z, d = Math.hypot(dx, dz); return d <= LAND_V_RADIUS ? [x, z] : [LAND_V_CENTER.x + dx / d * LAND_V_RADIUS, LAND_V_CENTER.z + dz / d * LAND_V_RADIUS]; }
  if (land === 'W') { const dx = x - LAND_W_CENTER.x, dz = z - LAND_W_CENTER.z, d = Math.hypot(dx, dz); return d <= LAND_W_RADIUS ? [x, z] : [LAND_W_CENTER.x + dx / d * LAND_W_RADIUS, LAND_W_CENTER.z + dz / d * LAND_W_RADIUS]; }
  if (land === 'X') { const dx = x - LAND_X_CENTER.x, dz = z - LAND_X_CENTER.z, d = Math.hypot(dx, dz); return d <= LAND_X_RADIUS ? [x, z] : [LAND_X_CENTER.x + dx / d * LAND_X_RADIUS, LAND_X_CENTER.z + dz / d * LAND_X_RADIUS]; }
  if (land === 'Y') { const dx = x - LAND_Y_CENTER.x, dz = z - LAND_Y_CENTER.z, d = Math.hypot(dx, dz); return d <= LAND_Y_RADIUS ? [x, z] : [LAND_Y_CENTER.x + dx / d * LAND_Y_RADIUS, LAND_Y_CENTER.z + dz / d * LAND_Y_RADIUS]; }
  if (land === 'J') { const dx = x - LAND_J_CENTER.x, dz = z - LAND_J_CENTER.z, d = Math.hypot(dx, dz); return d <= LAND_J_RADIUS ? [x, z] : [LAND_J_CENTER.x + dx / d * LAND_J_RADIUS, LAND_J_CENTER.z + dz / d * LAND_J_RADIUS]; }
  if ((land === 'E' || land === 'P') && sailing.on) {                // the long voyage: a lane of open sea from the Land of E to the island of P
    return [Math.min(LAND_E_CENTER.x + 340, Math.max(LAND_E_CENTER.x - 340, x)), Math.min(z, LAND_P_CENTER.z + 380)];
  }
  if (land === 'P') {
    const onPier = Math.abs(x - PIER_P.x) < PIER_P.w / 2 - 0.6 && z > PIER_P.z - PIER_P.len / 2 - 4 && z < PIER_P.z + PIER_P.len / 2;
    if (onPier) return [x, z];
    const dx = x - PC.x, dz = z - PC.z, d = Math.hypot(dx, dz);
    return d <= ISLAND_P.r ? [x, z] : [PC.x + dx / d * ISLAND_P.r, PC.z + dz / d * ISLAND_P.r];
  }
  if (land === 'E') {
    const isle = isletAt(x, z, 4);
    if (isle) { const ix = x - isle.x, iz = z - isle.z, id = Math.hypot(ix, iz), lim = isle.r; return id <= lim ? [x, z] : [isle.x + ix / id * lim, isle.z + iz / id * lim]; }   // walking on a pirate island
    const dx = x - LAND_E_CENTER.x, dz = z - LAND_E_CENTER.z;
    const d = Math.hypot(dx, dz);
    if (d > LAND_E_RADIUS) { const k = LAND_E_RADIUS / d; x = LAND_E_CENTER.x + dx * k; z = LAND_E_CENTER.z + dz * k; }
    if (sailing.on) return [x, Math.min(z, LAND_E_CENTER.z + LAND_E_RADIUS * 0.98)];
    const onPier = Math.abs(x - PIER.x) < PIER.w / 2 - 0.6 && z > PIER.z - PIER.len / 2 - 10;
    const limit = onPier ? PIER.z + PIER.len / 2 - 1 : coastE(x) - 16;           // the sea is for ships: walk on the pier, not into the water
    return [x, Math.min(z, limit)];
  }
  const c = land === 'G' ? LAND_G_CENTER : land === 'F' ? LAND_F_CENTER : land === 'Z' ? LAND_Z_CENTER : land === 'C' ? LAND_C_CENTER : land === 'B' ? LAND_B_CENTER : land === 'D' ? LAND_D_CENTER : { x: 0, z: 0 };
  const radius = land === 'G' ? LAND_G_RADIUS : land === 'F' ? LAND_F_RADIUS : land === 'Z' ? LAND_Z_RADIUS : land === 'C' ? LAND_C_RADIUS : land === 'B' ? LAND_B_RADIUS : land === 'D' ? LAND_D_RADIUS : WORLD_RADIUS;
  const dx = x - c.x, dz = z - c.z;
  const d = Math.hypot(dx, dz);
  if (d <= radius) return [x, z];
  const k = radius / d;
  return [c.x + dx * k, c.z + dz * k];
}
