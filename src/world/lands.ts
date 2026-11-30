/** The lands of the game. They sit far apart in one world, so every position is a plain world position. */
export type LandId = 'A' | 'C';

/**
 * Is the Land of C open to players? Yes: since stage C6 the gate in the Land of A opens after the letter A is won,
 * and choosing C on the start screen begins in the Land of C. Put `?lands=0` in the link to switch it off (for tests),
 * `?lands=1` forces it on.
 */
export const LAND_C_LIVE = true;

export const LAND_C_CENTER = { x: 1500, z: 0 };
export const LAND_C_RADIUS = 258;       // invisible wall
const BORDER_X = 750;                    // everything east of this belongs to the Land of C

export function landAt(x: number, _z: number): LandId { return x > BORDER_X ? 'C' : 'A'; }

export interface LandLook { name: string; fogColor: number; fogNear: number; fogFar: number; background: number }
export const LAND_LOOK: Record<LandId, LandLook> = {
  A: { name: 'Land of A', fogColor: 0xdff1ff, fogNear: 90, fogFar: 420, background: 0xdff1ff },
  C: { name: 'Land of C', fogColor: 0xfff0d8, fogNear: 110, fogFar: 480, background: 0xfff0d8 },
};

/** Where the hero wakes up (start of a game, after a defeat) in each land. */
export const LAND_WAKE: Record<LandId, { x: number; z: number }> = {
  A: { x: 0, z: 4.5 },
  C: { x: LAND_C_CENTER.x, z: LAND_C_CENTER.z + 9 },
};

/** The two gates. Walking through an open gate takes the hero to the other land. */
export const GATE_A = { x: 238, z: 30 };                              // east edge of the Land of A (sealed until the letter A is won)
export const GATE_C = { x: LAND_C_CENTER.x - 230, z: LAND_C_CENTER.z }; // west edge of the Land of C (always open: the way back)
export const GATE_TRIGGER_RADIUS = 3.5;
/** Where the hero stands after arriving through each gate (about 12 m inside, outside the trigger). */
export const ARRIVAL: Record<LandId, { x: number; z: number; yaw: number }> = {
  A: { x: 226, z: 30, yaw: Math.PI / 2 },                 // came back from C: looking west into the valley
  C: { x: GATE_C.x + 25, z: GATE_C.z, yaw: -Math.PI / 2 }, // came from A: looking east into the town
};
