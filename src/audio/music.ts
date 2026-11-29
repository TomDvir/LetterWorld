/** The village tune: a drum and a flute in A minor pentatonic. Pure data so it can be tested. */
export const TEMPO_BPM = 100;
export const STEPS_PER_BAR = 8;        // eighth notes
export const BARS = 8;
export const LOOP_STEPS = STEPS_PER_BAR * BARS;
export const STEP_SECONDS = 60 / TEMPO_BPM / 2;

/** A3 C4 D4 E4 G4 A4 C5 D5 (Hz), the notes of A minor pentatonic. */
export const SCALE = [220.0, 261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33];

// degrees into SCALE, -1 = rest. Eight bars of eight eighth-notes.
const MELODY: number[] = [
  5, -1, 4, -1, 3, -1, 2, -1,
  3, -1, 4, 3, 2, -1, 1, -1,
  5, -1, 6, -1, 5, 4, 3, -1,
  4, -1, 3, -1, 2, -1, -1, -1,
  2, 3, 4, -1, 5, -1, 4, -1,
  3, -1, 2, 3, 4, -1, 3, -1,
  5, -1, 7, -1, 6, -1, 5, 4,
  3, -1, 2, -1, 1, -1, 0, -1,
];

export interface StepEvents { flute: number | null; tom: 'low' | 'high' | null; shaker: boolean }

export function stepEvents(step: number): StepEvents {
  const i = ((step % LOOP_STEPS) + LOOP_STEPS) % LOOP_STEPS;
  const inBar = i % STEPS_PER_BAR;
  const deg = MELODY[i];
  return {
    flute: deg >= 0 ? SCALE[deg] : null,
    tom: inBar === 0 ? 'low' : inBar === 4 ? 'high' : (i % STEPS_PER_BAR === 6 && Math.floor(i / STEPS_PER_BAR) % 2 === 1 ? 'high' : null),
    shaker: inBar % 2 === 1,
  };
}
