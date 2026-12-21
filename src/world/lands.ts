/** The lands of the game. They sit far apart in one world, so every position is a plain world position. */
export type LandId = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'P' | 'Z' | 'I' | 'J' | 'H' | 'K' | 'L' | 'M' | 'N' | 'O' | 'Q' | 'R' | 'S' | 'T' | 'U' | 'V' | 'W' | 'X' | 'Y';

/**
 * Is the Land of C open to players? Yes: since stage C6 the gate in the Land of A opens after the letter A is won,
 * and choosing C on the start screen begins in the Land of C. Put `?lands=0` in the link to switch it off (for tests),
 * `?lands=1` forces it on.
 */
export const LAND_C_LIVE = true;

/**
 * Is the Land of Z open to players? Yes: since stage Z6 the east gate of the Land of C opens after the letter C is won,
 * and choosing Z on the start screen begins in the Land of Z. `?lands=0` in a link switches every new land off (for tests),
 * `?z=1` forces the Land of Z on.
 */
export const LAND_Z_LIVE = true;

/**
 * Is the Land of B open to players? Yes: since stage B6 the west gate of the Land of A opens after the letter A is won,
 * and choosing B on the start screen begins in the Land of B. `?lands=0` in a link switches every new land off (for tests),
 * `?b=1` forces the Land of B on.
 */
export const LAND_B_LIVE = true;

/**
 * Is the Land of D (the dragon kingdom) open to players? Yes: it opens when the letter B is won (the west gate of the Land of B).
 * Put `?d=1` in a link to switch it on for testing (`?lands=0` switches every new land off)..
 */
export const LAND_D_LIVE = true;
/**
 * Is the Land of E (the age of the great sea voyages, around 1492) open to players? Yes: it opens when the letter D is won (the west gate of the Land of D).
 * `?e=1` forces it on in a test link, `?lands=0` switches every new land off.
 */
export const LAND_E_LIVE = true;
/**
 * Is the Land of F (the Wild West, a dusty frontier town with a train) open to players? Yes: it opens when the letter E is won (the west gate of the Land of E).
 * `?f=1` forces it on in a test link, `?lands=0` switches every new land off.
 */
export const LAND_F_LIVE = true;
/**
 * Is the Land of G (the age of Napoleon, about 1805: a French town, a balloon, cannons and the Emperor) open to players? Yes: it opens when the letter F is won (the west gate of the Land of F).
 * `?g=1` forces it on in a test link, `?lands=0` switches every new land off.
 */
export const LAND_G_LIVE = true;
/**
 * Is the Land of P (the pirate island, far to the south over the sea of the Land of E) open? Yes: you sail there with your own ship
 * (a long voyage past pirate fleets and sea monsters). There are no gates: the sea is the road, both ways.
 */
export const LAND_P_LIVE = true;
export const LAND_P_CENTER = { x: -4500, z: 1900 };
export const LAND_P_RADIUS = 387;
export const LAND_G_CENTER = { x: -7500, z: 0 };
export const LAND_G_RADIUS = 387;       // invisible wall
export const LAND_F_CENTER = { x: -6000, z: 0 };
export const LAND_F_RADIUS = 387;       // invisible wall
export const LAND_E_CENTER = { x: -4500, z: 0 };
export const LAND_E_RADIUS = 387;       // invisible wall
export const LAND_D_CENTER = { x: -3000, z: 0 };
export const LAND_D_RADIUS = 387;       // invisible wall
export const LAND_B_CENTER = { x: -1500, z: 0 };
export const LAND_B_RADIUS = 387;       // invisible wall
export const LAND_C_CENTER = { x: 1500, z: 0 };
export const LAND_Z_CENTER = { x: 3000, z: 0 };
export const LAND_Z_RADIUS = 387;       // invisible wall (every land is 1.5 times as wide as it first was)
export const LAND_C_RADIUS = 387;       // invisible wall
const BORDER_G = -6750;                  // everything west of this belongs to the Land of G
const BORDER_F = -5250;                  // everything west of this belongs to the Land of F
const BORDER_E = -3750;                  // everything west of this belongs to the Land of E
const BORDER_D = -2250;                  // everything west of this belongs to the Land of D
const BORDER_B = -750;                   // everything west of this belongs to the Land of B
const BORDER_C = 750;                    // everything east of this belongs to the Land of C ...
const BORDER_Z = 2250;                   // ... until here: everything east of this is the Land of Z

export const LAND_J_CENTER = { x: 1500, z: 3000 };                // the Land of J (Japan long ago): north of the Land of C
export const LAND_I_CENTER = { x: 0, z: 3000 };                 // the Land of I (the First World War): far north of the Land of A
export const LAND_H_CENTER = { x: 3000, z: 3000 };
export const LAND_K_CENTER = { x: 4500, z: 3000 };
export const LAND_L_CENTER = { x: 6000, z: 3000 };
export const LAND_M_CENTER = { x: 7500, z: 3000 };
export const LAND_N_CENTER = { x: 9000, z: 3000 };
export const LAND_O_CENTER = { x: 10500, z: 3000 };
export const LAND_Q_CENTER = { x: 12000, z: 3000 };
export const LAND_R_CENTER = { x: 13500, z: 3000 };
export const LAND_S_CENTER = { x: 15000, z: 3000 };
export const LAND_T_CENTER = { x: 16500, z: 3000 };
export const LAND_U_CENTER = { x: 18000, z: 3000 };
export const LAND_V_CENTER = { x: 19500, z: 3000 };
export const LAND_W_CENTER = { x: 21000, z: 3000 };
export const LAND_X_CENTER = { x: 22500, z: 3000 };
export const LAND_Y_CENTER = { x: 24000, z: 3000 };                // the Land of Y                // the Land of X                // the Land of W                // the Land of V                // the Land of U                // the Land of T                // the Land of S                // the Land of R                // the Land of Q                // the Land of O                // the Land of N                // the Land of M                // the Land of L                // the Land of K (the kingdom of knights): east of the Land of H                // the Land of H (Hawaii): east of the Land of J
export function landAt(x: number, z: number): LandId { return z > 1500 ? (x < -2250 ? 'P' : x > 23250 ? 'Y' : x > 21750 ? 'X' : x > 20250 ? 'W' : x > 18750 ? 'V' : x > 17250 ? 'U' : x > 15750 ? 'T' : x > 14250 ? 'S' : x > 12750 ? 'R' : x > 11250 ? 'Q' : x > 9750 ? 'O' : x > 8250 ? 'N' : x > 6750 ? 'M' : x > 5250 ? 'L' : x > 3750 ? 'K' : x > 2250 ? 'H' : x > 750 ? 'J' : 'I') : x > BORDER_Z ? 'Z' : x > BORDER_C ? 'C' : x < BORDER_G ? 'G' : x < BORDER_F ? 'F' : x < BORDER_E ? 'E' : x < BORDER_D ? 'D' : x < BORDER_B ? 'B' : 'A'; }

export interface LandLook { name: string; fogColor: number; fogNear: number; fogFar: number; background: number }
export const LAND_LOOK: Record<LandId, LandLook> = {
  A: { name: 'Land of A', fogColor: 0xdff1ff, fogNear: 100, fogFar: 520, background: 0xdff1ff },
  D: { name: 'Land of D', fogColor: 0xcfd6e2, fogNear: 100, fogFar: 540, background: 0xcfd6e2 },
  G: { name: 'Land of G', fogColor: 0xdde3ec, fogNear: 120, fogFar: 620, background: 0xdde3ec },
  F: { name: 'Land of F', fogColor: 0xf2dcb8, fogNear: 120, fogFar: 620, background: 0xf2dcb8 },
  E: { name: 'Land of E', fogColor: 0xc6e8f2, fogNear: 120, fogFar: 600, background: 0xc6e8f2 },
  B: { name: 'Land of B', fogColor: 0xf3ecd2, fogNear: 110, fogFar: 560, background: 0xf3ecd2 },
  C: { name: 'Land of C', fogColor: 0xfff0d8, fogNear: 120, fogFar: 580, background: 0xfff0d8 },
  Z: { name: 'Land of Z', fogColor: 0xd6e6f5, fogNear: 130, fogFar: 620, background: 0xd6e6f5 },
  P: { name: 'Land of P', fogColor: 0xbfe3ee, fogNear: 120, fogFar: 600, background: 0xbfe3ee },
  H: { name: 'Land of H', fogColor: 0xdff3f4, fogNear: 130, fogFar: 640, background: 0xbfe6f0 },
  K: { name: 'Land of K', fogColor: 0xdde6ee, fogNear: 130, fogFar: 640, background: 0xb8d4ec },
  L: { name: 'Land of L', fogColor: 0xa8dcdc, fogNear: 90, fogFar: 520, background: 0x7cc8d8 },
  M: { name: 'Land of M', fogColor: 0x20203a, fogNear: 140, fogFar: 700, background: 0x0c0c1e },
  N: { name: 'Land of N', fogColor: 0xe4f0fa, fogNear: 110, fogFar: 560, background: 0xcfe6f8 },
  O: { name: 'Land of O', fogColor: 0xf4dcae, fogNear: 120, fogFar: 580, background: 0xf6d8a4 },
  Q: { name: 'Land of Q', fogColor: 0xf4dca8, fogNear: 120, fogFar: 580, background: 0xf8e0a8 },
  R: { name: 'Land of R', fogColor: 0xcfe8d4, fogNear: 100, fogFar: 520, background: 0xc4e4d0 },
  S: { name: 'Land of S', fogColor: 0xf8e4b8, fogNear: 120, fogFar: 580, background: 0xf8dca0 },
  T: { name: 'Land of T', fogColor: 0xeaf4ff, fogNear: 120, fogFar: 580, background: 0xcfe9ff },
  U: { name: 'Land of U', fogColor: 0x3a3446, fogNear: 80, fogFar: 420, background: 0x2a2634 },
  V: { name: 'Land of V', fogColor: 0xc8dcea, fogNear: 120, fogFar: 580, background: 0xbcd8f0 },
  W: { name: 'Land of W', fogColor: 0x6a5a9a, fogNear: 100, fogFar: 520, background: 0x4a3a7a },
  X: { name: 'Land of X', fogColor: 0x1a3a3a, fogNear: 100, fogFar: 520, background: 0x0a2a2a },
  Y: { name: 'Land of Y', fogColor: 0xdde8f4, fogNear: 110, fogFar: 560, background: 0xc4d8f0 },
  J: { name: 'Land of J', fogColor: 0xf0dfe6, fogNear: 110, fogFar: 600, background: 0xe9e2ee },
  I: { name: 'Land of I', fogColor: 0xc9c3b0, fogNear: 110, fogFar: 600, background: 0xbdb8a6 },
};

/** Where the hero wakes up (start of a game, after a defeat) in each land. */
export const LAND_WAKE: Record<LandId, { x: number; z: number }> = {
  A: { x: 0, z: 4.5 },
  B: { x: LAND_B_CENTER.x, z: LAND_B_CENTER.z + 9 },
  D: { x: LAND_D_CENTER.x, z: LAND_D_CENTER.z + 9 },
  G: { x: LAND_G_CENTER.x, z: LAND_G_CENTER.z + 9 },
  F: { x: LAND_F_CENTER.x, z: LAND_F_CENTER.z + 9 },
  E: { x: LAND_E_CENTER.x, z: LAND_E_CENTER.z + 9 },
  C: { x: LAND_C_CENTER.x, z: LAND_C_CENTER.z + 9 },
  Z: { x: LAND_Z_CENTER.x, z: LAND_Z_CENTER.z + 9 },
  I: { x: LAND_I_CENTER.x, z: LAND_I_CENTER.z + 70 },
  J: { x: LAND_J_CENTER.x, z: LAND_J_CENTER.z + 70 },
  H: { x: LAND_H_CENTER.x, z: LAND_H_CENTER.z + 70 },
  K: { x: LAND_K_CENTER.x, z: LAND_K_CENTER.z + 70 },
  L: { x: LAND_L_CENTER.x, z: LAND_L_CENTER.z + 70 },
  M: { x: LAND_M_CENTER.x, z: LAND_M_CENTER.z + 70 },
  N: { x: LAND_N_CENTER.x, z: LAND_N_CENTER.z + 70 },
  O: { x: LAND_O_CENTER.x, z: LAND_O_CENTER.z + 70 },
  Q: { x: LAND_Q_CENTER.x, z: LAND_Q_CENTER.z + 70 },
  R: { x: LAND_R_CENTER.x, z: LAND_R_CENTER.z + 70 },
  S: { x: LAND_S_CENTER.x, z: LAND_S_CENTER.z + 70 },
  T: { x: LAND_T_CENTER.x, z: LAND_T_CENTER.z + 70 },
  U: { x: LAND_U_CENTER.x, z: LAND_U_CENTER.z + 70 },
  V: { x: LAND_V_CENTER.x, z: LAND_V_CENTER.z + 70 },
  W: { x: LAND_W_CENTER.x, z: LAND_W_CENTER.z + 70 },
  X: { x: LAND_X_CENTER.x, z: LAND_X_CENTER.z + 70 },
  Y: { x: LAND_Y_CENTER.x, z: LAND_Y_CENTER.z + 70 },
  P: { x: LAND_P_CENTER.x, z: LAND_P_CENTER.z - 150 },
};

/** The gates. Walking through an open gate takes the hero to the next land. */
export const GATE_A = { x: 381, z: 30 };                              // east edge of the Land of A (sealed until the letter A is won)
export const GATE_A_WEST = { x: -381, z: -30 };                      // west edge of the Land of A (sealed until the letter A is won): leads to the Land of B
export const GATE_B_WEST = { x: LAND_B_CENTER.x - 359, z: LAND_B_CENTER.z };   // west edge of the Land of B (sealed until the letter B is won): leads to the Land of D
export const GATE_D_WEST = { x: LAND_D_CENTER.x - 359, z: LAND_D_CENTER.z };   // west edge of the Land of D (sealed until the letter D is won): leads to the Land of E
export const GATE_E_WEST = { x: LAND_E_CENTER.x - 359, z: LAND_E_CENTER.z };   // west edge of the Land of E (sealed until the letter E is won): leads to the Land of F
export const GATE_F_WEST = { x: LAND_F_CENTER.x - 359, z: LAND_F_CENTER.z };   // west edge of the Land of F (sealed until the letter F is won): leads to the Land of G
export const GATE_G = { x: LAND_G_CENTER.x + 359, z: LAND_G_CENTER.z };       // east edge of the Land of G (always open: the way back)
export const GATE_F = { x: LAND_F_CENTER.x + 359, z: LAND_F_CENTER.z };       // east edge of the Land of F (always open: the way back)
export const GATE_E = { x: LAND_E_CENTER.x + 359, z: LAND_E_CENTER.z };       // east edge of the Land of E (always open: the way back)
export const GATE_D = { x: LAND_D_CENTER.x + 359, z: LAND_D_CENTER.z };       // east edge of the Land of D (always open: the way back)
export const GATE_B = { x: LAND_B_CENTER.x + 359, z: LAND_B_CENTER.z };  // east edge of the Land of B (always open: the way back)
export const GATE_C = { x: LAND_C_CENTER.x - 359, z: LAND_C_CENTER.z }; // west edge of the Land of C (always open: the way back)
export const GATE_C_EAST = { x: LAND_C_CENTER.x + 359, z: LAND_C_CENTER.z }; // east edge of the Land of C (sealed until the letter C is won)
export const GATE_Z = { x: LAND_Z_CENTER.x - 359, z: LAND_Z_CENTER.z };     // west edge of the Land of Z (always open: the way back)
export const GATE_TRIGGER_RADIUS = 3.5;
/** Where the hero stands after arriving through each gate (about 12 m inside, outside the trigger). */
export interface Arrival { x: number; z: number; yaw: number }
export const ARRIVAL = {
  B: { x: GATE_B.x - 25, z: GATE_B.z, yaw: Math.PI / 2 } as Arrival,           // came from A: looking west into the Bronze Age land
  D: { x: GATE_D.x - 25, z: GATE_D.z, yaw: Math.PI / 2 } as Arrival,            // came from B: looking west into the dragon kingdom
  E: { x: GATE_E.x - 25, z: GATE_E.z, yaw: Math.PI / 2 } as Arrival,             // came from D: looking west into the land of the sea voyages
  F: { x: GATE_F.x - 25, z: GATE_F.z, yaw: Math.PI / 2 } as Arrival,             // came from E: looking west into the Wild West
  G: { x: GATE_G.x - 25, z: GATE_G.z, yaw: Math.PI / 2 } as Arrival,             // came from F: looking west into the French countryside
  F_FROM_G: { x: GATE_F_WEST.x + 25, z: GATE_F_WEST.z, yaw: -Math.PI / 2 } as Arrival, // came back from G: looking east into the Wild West
  E_FROM_F: { x: GATE_E_WEST.x + 25, z: GATE_E_WEST.z, yaw: -Math.PI / 2 } as Arrival, // came back from F: looking east into the land of the sailing ships
  D_FROM_E: { x: GATE_D_WEST.x + 25, z: GATE_D_WEST.z, yaw: -Math.PI / 2 } as Arrival, // came back from E: looking east into the dragon kingdom
  B_FROM_D: { x: GATE_B_WEST.x + 25, z: GATE_B_WEST.z, yaw: -Math.PI / 2 } as Arrival, // came back from D: looking east into the Bronze Age land
  A_FROM_B: { x: GATE_A_WEST.x + 25, z: GATE_A_WEST.z, yaw: -Math.PI / 2 } as Arrival, // came back from B: looking east into the valley
  A: { x: 369, z: 30, yaw: Math.PI / 2 } as Arrival,                           // came back from C: looking west into the valley
  C: { x: GATE_C.x + 25, z: GATE_C.z, yaw: -Math.PI / 2 } as Arrival,          // came from A: looking east into the town
  Z: { x: GATE_Z.x + 25, z: GATE_Z.z, yaw: -Math.PI / 2 } as Arrival,          // came from C: looking east into the city
  C_FROM_Z: { x: GATE_C_EAST.x - 25, z: GATE_C_EAST.z, yaw: Math.PI / 2 } as Arrival, // came back from Z: looking west into the town
};
