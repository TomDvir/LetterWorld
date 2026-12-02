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

/** Every land has its own tune: its own notes, speed and instrument, so you can hear where you are. */
export type MusicLand = 'A' | 'B' | 'C' | 'D' | 'Z';
export const LAND_MUSIC: Record<MusicLand, { bpm: number; scale: number[]; wave: OscillatorType; pluck: boolean }> = {
  A: { bpm: 100, scale: SCALE, wave: 'sine', pluck: false },                                                                       // cavemen: slow flute and drum
  B: { bpm: 112, scale: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25], wave: 'triangle', pluck: false },            // Bronze Age: a brighter, major tune
  C: { bpm: 92, scale: [293.66, 329.63, 369.99, 392.0, 440.0, 493.88, 523.25, 587.33], wave: 'triangle', pluck: true },               // Romans: a plucked lyre
  D: { bpm: 104, scale: [293.66, 329.63, 349.23, 440.0, 493.88, 587.33, 659.25, 698.46], wave: 'triangle', pluck: true },                  // the dragon kingdom: a lute in D minor
  Z: { bpm: 124, scale: [220.0, 261.63, 329.63, 392.0, 440.0, 523.25, 659.25, 784.0], wave: 'square', pluck: true },                  // the modern city: a quick synth arpeggio
};
export const stepSecondsOf = (land: MusicLand) => 60 / LAND_MUSIC[land].bpm / 2;
const ARPEGGIO = [0, 2, 4, 7, 4, 2, 5, 3];
const melodyOf = (land: MusicLand, i: number): number => {
  if (land === 'B') return MELODY[LOOP_STEPS - 1 - i];
  if (land === 'C') return MELODY[(i + 16) % LOOP_STEPS];
  if (land === 'D') return MELODY[(i * 3) % LOOP_STEPS] >= 0 && i % 4 !== 3 ? MELODY[(i * 3) % LOOP_STEPS] : -1;
  if (land === 'Z') return i % 2 === 0 ? ARPEGGIO[(i / 2 + Math.floor(i / 16)) % 8] : -1;
  return MELODY[i];
};

export interface StepEvents { flute: number | null; tom: 'low' | 'high' | null; shaker: boolean }

export function stepEvents(step: number, land: MusicLand = 'A'): StepEvents {
  const i = ((step % LOOP_STEPS) + LOOP_STEPS) % LOOP_STEPS;
  const inBar = i % STEPS_PER_BAR;
  const deg = melodyOf(land, i);
  return {
    flute: deg >= 0 ? LAND_MUSIC[land].scale[deg] : null,
    tom: inBar === 0 ? 'low' : inBar === 4 ? 'high' : (i % STEPS_PER_BAR === 6 && Math.floor(i / STEPS_PER_BAR) % 2 === 1 ? 'high' : null),
    shaker: land === 'Z' ? true : inBar % 2 === 1,
  };
}
