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
export type MusicLand = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'P' | 'Z' | 'I' | 'J' | 'H' | 'K' | 'L' | 'M' | 'N' | 'O' | 'Q' | 'R' | 'S' | 'T' | 'U' | 'V' | 'W' | 'X' | 'Y' | 'SEA';
export type Drums = 'toms' | 'folk' | 'march' | 'war' | 'chime' | 'techno' | 'flamenco' | 'gallop' | 'parade';
export interface LandSound { bpm: number; scale: number[]; wave: OscillatorType; pluck: boolean; oct: number; drums: Drums; bass: boolean; vibrato: number }
/**
 * Five very different tunes (the owner asked for it):
 *  A cavemen: slow, soft flute and deep tom drums.
 *  B Bronze Age: a fast, bright folk dance on a fiddle over a droning bass, with a hand drum and tambourine.
 *  C Romans: a stately march: a plucked lyre, a steady march drum and a low horn bass.
 *  D dragon kingdom: slow and dark: a low organ, a long drone and heavy war drums.
 *  E age of sailing ships: a Spanish guitar tune in a flamenco scale, with hand claps and a rocking bass, like a harbour fiesta.
 *  F Wild West: a twangy guitar tune over galloping hoof-beat drums and a plodding bass, like riding across the desert.
 *  G age of Napoleon: a lively fife marching tune over a rolling snare and a deep bass drum, like an army parade.
 *  P pirates: a swaying sea shanty on an accordion-like saw wave over a hand drum and a rolling bass.
 *  Y the yeti mountains: a slow, wide tune of deep horns over a steady drum, like a long call across a mountain valley.
 *  X Area X: a strange, wobbly tune of electronic bleeps over a steady pulsing beat, like a saucer humming over the desert.
 *  W the wizard realm: a twinkling, mysterious tune of soft bells over a gentle shimmering pad, like a night full of magic.
 *  V the voyage (while you sail your ship): a bold, rolling sea tune on a soft horn over slow waves of drums, like a brave journey over the sea.
 *  I First World War: a slow, solemn march: a lone bugle-like horn over a steady snare and a deep, low drone, in a minor key.
 *  V the viking north: a strong rowing march of low drums and a proud, bold horn tune, like a longship sailing out.
 *  U the mines: a slow, echoing tune of low drips and a steady pick-and-hammer march, like a cavern full of busy miners.
 *  T the toy town: a bouncy music-box tune of high plinks over a cheerful march, like a wind-up toy parade.
 *  S the savanna: a steady, rolling tune on plucked strings over a deep drum beat, like a long walk across the plains at sunset.
 *  R the rainforest: a bouncy, rolling tune on wooden marimbas over drums, like drops of rain on big leaves.
 *  Q the desert: a slow, winding tune on plucked strings over soft drums, like a caravan crossing the dunes.
 *  O the autumn orchard: a warm, bouncy folk tune on plucked strings with a gentle harvest beat.
 *  N the far North: a slow, glittering tune of high bells under a whistling wind.
 *  M a moon base in the future: a slow, floating, electronic tune with a steady beat.
 *  L lost Atlantis: a slow, dreamy tune of glassy bells and a deep pad, like sound under water.
 *  K a medieval kingdom: a stately, marching tune on a bright reed with a steady drum.
 *  H Hawaii long ago: a bouncy, plucked ukulele-like tune in a bright scale, soft chimes and the swish of waves.
 *  J Japan long ago: a calm, plucked koto-like tune in a five-note scale, soft chimes and a slow low bass.
 *  Z modern city: fast techno: a bright square synth, a kick on every beat, hi-hats and a pumping bass.
 */
export const LAND_MUSIC: Record<MusicLand, LandSound> = {
  A: { bpm: 100, scale: SCALE, wave: 'sine', pluck: false, oct: 2, drums: 'toms', bass: false, vibrato: 5 },
  B: { bpm: 126, scale: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25], wave: 'sawtooth', pluck: false, oct: 2, drums: 'folk', bass: true, vibrato: 7 },
  C: { bpm: 88, scale: [293.66, 329.63, 369.99, 392.0, 440.0, 493.88, 523.25, 587.33], wave: 'triangle', pluck: true, oct: 2, drums: 'march', bass: true, vibrato: 3 },
  D: { bpm: 76, scale: [146.83, 164.81, 174.61, 220.0, 246.94, 293.66, 329.63, 349.23], wave: 'sawtooth', pluck: false, oct: 1, drums: 'war', bass: true, vibrato: 4 },
  E: { bpm: 112, scale: [329.63, 349.23, 415.3, 440.0, 493.88, 523.25, 587.33, 659.25], wave: 'triangle', pluck: true, oct: 1, drums: 'flamenco', bass: true, vibrato: 2 },
  F: { bpm: 94, scale: [196.0, 220.0, 246.94, 293.66, 329.63, 392.0, 440.0, 493.88], wave: 'sawtooth', pluck: true, oct: 1, drums: 'gallop', bass: true, vibrato: 6 },
  G: { bpm: 120, scale: [261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25], wave: 'square', pluck: false, oct: 2, drums: 'parade', bass: true, vibrato: 4 },
  P: { bpm: 116, scale: [196.0, 220.0, 246.94, 261.63, 293.66, 329.63, 370.0, 392.0], wave: 'sawtooth', pluck: false, oct: 1, drums: 'folk', bass: true, vibrato: 8 },
  SEA: { bpm: 92, scale: [293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25, 587.33], wave: 'triangle', pluck: false, oct: 1, drums: 'toms', bass: true, vibrato: 5 },
  I: { bpm: 84, scale: [220.0, 246.94, 261.63, 293.66, 329.63, 349.23, 392.0, 440.0], wave: 'triangle', pluck: false, oct: 1, drums: 'march', bass: true, vibrato: 4 },
  Y: { bpm: 84, scale: [196.0, 220.0, 246.94, 293.66, 329.63, 392.0, 440.0, 493.88], wave: 'triangle', pluck: false, oct: 1, drums: 'folk', bass: true, vibrato: 2 },
  X: { bpm: 108, scale: [329.63, 369.99, 392.0, 440.0, 493.88, 523.25, 587.33, 659.25], wave: 'square', pluck: true, oct: 1, drums: 'techno', bass: true, vibrato: 0 },
  W: { bpm: 88, scale: [261.63, 293.66, 311.13, 392.0, 415.3, 523.25, 587.33, 622.25], wave: 'sine', pluck: true, oct: 1, drums: 'chime', bass: true, vibrato: 0 },
  V: { bpm: 100, scale: [220.0, 246.94, 261.63, 293.66, 329.63, 349.23, 392.0, 440.0], wave: 'sawtooth', pluck: false, oct: 1, drums: 'toms', bass: true, vibrato: 0 },
  U: { bpm: 92, scale: [261.63, 293.66, 311.13, 349.23, 392.0, 415.3, 466.16, 523.25], wave: 'triangle', pluck: true, oct: 1, drums: 'toms', bass: true, vibrato: 0 },
  T: { bpm: 120, scale: [392.0, 440.0, 493.88, 523.25, 587.33, 659.25, 783.99, 880.0], wave: 'square', pluck: true, oct: 1, drums: 'march', bass: true, vibrato: 0 },
  S: { bpm: 100, scale: [261.63, 293.66, 311.13, 392.0, 440.0, 466.16, 523.25, 587.33], wave: 'triangle', pluck: true, oct: 1, drums: 'toms', bass: true, vibrato: 4 },
  R: { bpm: 110, scale: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25], wave: 'triangle', pluck: true, oct: 1, drums: 'folk', bass: true, vibrato: 2 },
  Q: { bpm: 92, scale: [293.66, 311.13, 369.99, 392.0, 440.0, 466.16, 554.37, 587.33], wave: 'triangle', pluck: true, oct: 1, drums: 'toms', bass: true, vibrato: 6 },
  O: { bpm: 100, scale: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25], wave: 'triangle', pluck: true, oct: 1, drums: 'folk', bass: true, vibrato: 4 },
  N: { bpm: 80, scale: [329.63, 369.99, 392.0, 493.88, 554.37, 659.25, 739.99, 783.99], wave: 'sine', pluck: true, oct: 1, drums: 'chime', bass: true, vibrato: 3 },
  M: { bpm: 108, scale: [261.63, 311.13, 349.23, 392.0, 466.16, 523.25, 622.25, 698.46], wave: 'square', pluck: false, oct: 1, drums: 'techno', bass: true, vibrato: 1 },
  L: { bpm: 78, scale: [261.63, 293.66, 311.13, 392.0, 415.3, 523.25, 587.33, 622.25], wave: 'sine', pluck: true, oct: 1, drums: 'chime', bass: true, vibrato: 4 },
  K: { bpm: 96, scale: [293.66, 329.63, 349.23, 392.0, 440.0, 466.16, 523.25, 587.33], wave: 'square', pluck: false, oct: 1, drums: 'march', bass: true, vibrato: 2 },
  H: { bpm: 104, scale: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25], wave: 'triangle', pluck: true, oct: 1, drums: 'chime', bass: true, vibrato: 3 },
  J: { bpm: 80, scale: [293.66, 329.63, 392.0, 440.0, 493.88, 587.33, 659.25, 783.99], wave: 'triangle', pluck: true, oct: 1, drums: 'chime', bass: true, vibrato: 2 },
  Z: { bpm: 136, scale: [220.0, 261.63, 329.63, 392.0, 440.0, 523.25, 659.25, 784.0], wave: 'square', pluck: true, oct: 1, drums: 'techno', bass: true, vibrato: 0 },
};
export const stepSecondsOf = (land: MusicLand) => 60 / LAND_MUSIC[land].bpm / 2;
const ARPEGGIO = [0, 2, 4, 7, 4, 2, 5, 3, 0, 3, 5, 7, 6, 4, 2, 1];
// One melody of 64 steps per land (degrees into the land's scale, -1 = rest).
const MELODIES: Record<'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'P' | 'SEA' | 'I' | 'J' | 'H' | 'K' | 'L' | 'M' | 'N' | 'O' | 'Q' | 'R' | 'S' | 'T' | 'U' | 'V' | 'W' | 'X' | 'Y', number[]> = {
  Y: [0, -1, -1, 2, 4, -1, -1, 2, 3, -1, -1, 4, 5, -1, -1, -1, 5, -1, -1, 4, 3, -1, -1, 2, 4, -1, -1, 3, 2, -1, -1, -1, 0, -1, 2, -1, 4, -1, 6, -1, 5, -1, 4, -1, 3, -1, 2, -1, 5, -1, -1, 6, 7, -1, -1, 5, 4, -1, -1, 2, 0, -1, -1, -1],
  X: [0, -1, 2, -1, 4, -1, 2, 0, -1, 3, -1, 5, 4, -1, -1, -1, 5, -1, 4, 2, -1, 0, -1, 2, 4, -1, 5, -1, 6, -1, -1, -1, 0, 0, 2, 4, -1, 5, 4, 2, -1, 3, 3, 5, 4, -1, -1, -1, 7, -1, 6, -1, 5, -1, 4, -1, 5, 4, 2, -1, 0, -1, -1, -1],
  W: [0, -1, 2, -1, 4, -1, 2, -1, 3, -1, 4, 5, 4, -1, -1, -1, 5, -1, 4, -1, 2, -1, 3, -1, 2, -1, 0, -1, -1, -1, -1, -1, 0, 2, 4, 5, 6, -1, 5, 4, 3, -1, 4, 2, 0, -1, -1, -1, 7, -1, 6, -1, 5, 4, 5, -1, 4, 2, 3, -1, 0, -1, -1, -1],
  V: [0, -1, 0, 2, 4, -1, 2, 0, 3, -1, 3, 4, 5, -1, 4, -1, 4, -1, 4, 5, 6, -1, 5, 4, 3, -1, 2, 3, 4, -1, -1, -1, 0, -1, 2, 4, 6, -1, 5, 4, 3, -1, 2, 0, 2, -1, -1, -1, 5, -1, 5, 6, 7, -1, 6, 5, 4, -1, 2, 3, 0, -1, -1, -1],
  U: [0, -1, 2, -1, 3, 2, 0, -1, 4, -1, 3, 2, 0, -1, -1, -1, 5, -1, 4, -1, 3, 2, 3, -1, 2, -1, 0, -1, 2, -1, -1, -1, 0, 0, 2, 3, 4, -1, 3, 2, 5, 5, 4, 3, 2, -1, -1, -1, 6, 5, 4, 3, 2, 3, 4, -1, 3, 2, 0, -1, 0, -1, -1, -1],
  T: [0, 2, 4, 2, 0, -1, 4, -1, 5, 4, 2, 0, 2, -1, -1, -1, 4, 5, 6, 5, 4, 2, 4, -1, 5, -1, 4, 2, 0, -1, -1, -1, 0, 0, 2, 4, 5, -1, 4, 2, 3, 3, 2, 0, 2, -1, -1, -1, 6, 5, 4, 2, 4, 5, 6, -1, 5, 4, 2, 0, 0, -1, -1, -1],
  S: [0, -1, 2, 3, -1, 4, 3, 2, 0, -1, -1, 2, 3, -1, -1, -1, 4, -1, 5, 6, -1, 5, 4, 3, 4, -1, 3, 2, 0, -1, -1, -1, 0, 2, 3, 4, 5, 4, 3, 2, 3, -1, 2, -1, 0, -1, -1, -1, 6, -1, 5, 4, 3, -1, 2, 0, 0, -1, -1, -1, -1, -1, -1, -1],
  R: [0, 2, 4, -1, 5, 4, 2, -1, 0, 2, 4, 5, 7, -1, 5, -1, 4, 5, 7, -1, 5, 4, 2, 0, 2, -1, 4, -1, 2, -1, 0, -1, 0, -1, 2, 4, -1, 2, 4, 5, -1, 4, 2, -1, 0, -1, -1, -1, 7, -1, 5, 4, 2, 4, 5, -1, 4, 2, 0, -1, -1, -1, -1, -1],
  Q: [0, -1, 1, 2, -1, 3, 2, 1, 0, -1, -1, 1, 2, -1, -1, -1, 3, -1, 4, 5, -1, 4, 3, 2, 3, -1, -1, 2, 1, -1, -1, -1, 0, 1, 2, 3, 4, 3, 2, 1, 2, -1, 3, -1, 2, -1, -1, -1, 5, -1, 4, 3, 2, -1, 1, 0, 0, -1, -1, -1, -1, -1, -1, -1],
  O: [0, -1, 2, 4, 5, -1, 4, 2, 3, -1, 2, 0, 2, -1, -1, -1, 4, -1, 5, 7, 6, -1, 5, 4, 5, -1, 4, 2, 0, -1, -1, -1, 0, 2, 4, 2, 5, 4, 2, 0, 3, 2, 0, -1, 2, -1, -1, -1, 4, 5, 6, 5, 4, 2, 3, 2, 0, -1, -1, -1, -1, -1, -1, -1],
  N: [0, -1, -1, 2, 4, -1, -1, 2, 0, -1, -1, -1, 3, -1, 2, -1, 4, -1, -1, 5, 7, -1, -1, 5, 4, -1, 2, -1, 0, -1, -1, -1, 0, -1, 2, -1, 4, -1, 5, -1, 4, -1, 2, -1, 3, -1, -1, -1, 2, -1, 3, -1, 2, -1, 0, -1, 0, -1, -1, -1, -1, -1, -1, -1],
  M: [0, -1, 2, -1, 4, -1, 2, -1, 0, -1, 2, -1, 5, -1, 4, -1, 3, -1, 4, -1, 6, -1, 4, -1, 3, -1, 2, -1, 0, -1, -1, -1, 0, -1, 2, -1, 4, -1, 7, -1, 6, -1, 4, -1, 2, -1, 4, -1, 5, -1, 4, -1, 2, -1, 0, -1, 0, -1, -1, -1, -1, -1, -1, -1],
  L: [0, -1, -1, 2, 4, -1, -1, 5, 4, -1, 2, -1, 0, -1, -1, -1, 3, -1, -1, 5, 7, -1, -1, 5, 4, -1, 2, -1, 3, -1, -1, -1, 0, -1, 2, -1, 4, -1, 5, -1, 7, -1, 5, -1, 4, -1, 2, -1, 3, -1, 2, -1, 0, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1],
  K: [0, -1, 0, 2, 4, -1, 2, -1, 3, -1, 3, 4, 5, -1, 4, -1, 2, -1, 2, 3, 4, -1, 2, -1, 0, -1, 2, -1, 0, -1, -1, -1,
      4, -1, 4, 5, 7, -1, 5, -1, 4, -1, 3, 4, 2, -1, 3, -1, 2, -1, 4, 3, 2, -1, 1, -1, 0, -1, -1, -1, -1, -1, -1, -1],
  H: [0, -1, 2, 4, 2, -1, 4, -1, 5, -1, 4, 2, 0, -1, 2, -1, 4, -1, 5, 7, 5, -1, 4, -1, 2, -1, 0, -1, 2, -1, -1, -1,
      7, -1, 5, 4, 5, -1, 7, -1, 6, -1, 5, 4, 2, -1, 4, -1, 5, -1, 4, 2, 0, -1, 2, -1, 0, -1, -1, -1, -1, -1, -1, -1],
  J: [0, -1, 2, -1, 4, -1, 2, -1, 0, -1, -1, -1, 1, -1, 0, -1, 2, -1, 4, -1, 5, -1, 4, -1, 2, -1, -1, -1, 1, -1, -1, -1,
      5, -1, 4, -1, 2, -1, 4, -1, 7, -1, -1, -1, 5, -1, 4, -1, 2, -1, 1, -1, 0, -1, 1, -1, 0, -1, -1, -1, -1, -1, -1, -1],
  I: [0, -1, -1, 0, 2, -1, 4, -1, 4, -1, -1, -1, 2, -1, 0, -1, 0, -1, -1, 0, 2, -1, 5, -1, 4, -1, -1, -1, 2, -1, -1, -1,
      4, -1, -1, 4, 7, -1, 6, -1, 5, -1, -1, -1, 4, -1, 2, -1, 3, -1, 2, -1, 0, -1, 2, -1, 0, -1, -1, -1, 0, -1, -1, -1],
  SEA: [0, -1, -1, 2, 4, -1, 4, -1, 5, -1, 4, -1, 2, -1, -1, -1, 0, -1, -1, 2, 4, -1, 5, -1, 7, -1, 6, -1, 4, -1, -1, -1,
      5, -1, -1, 5, 7, -1, 7, -1, 6, -1, 5, -1, 4, -1, -1, -1, 4, -1, 2, -1, 4, 5, 4, 2, 0, -1, -1, -1, 0, -1, -1, -1],
  P: [4, -1, 4, 5, 4, -1, 2, -1, 0, -1, 2, 4, 5, -1, 4, -1, 4, -1, 4, 5, 6, -1, 5, 4, 2, -1, 0, 2, 4, -1, -1, -1,
      5, -1, 5, 6, 7, -1, 6, 5, 4, -1, 2, 4, 5, -1, 4, -1, 4, 2, 0, 2, 4, 5, 4, 2, 0, -1, 2, -1, 0, -1, -1, -1],
  G: [4, -1, 4, -1, 4, 5, 6, -1, 7, -1, 6, -1, 4, -1, -1, -1, 5, -1, 5, -1, 5, 6, 7, -1, 6, -1, 4, -1, 2, -1, -1, -1,
      4, -1, 4, 4, 4, 5, 6, 7, 7, -1, 6, 5, 4, -1, 2, -1, 4, 2, 4, 5, 6, 5, 4, 2, 0, -1, 2, -1, 0, -1, -1, -1],
  F: [4, -1, -1, 3, 4, -1, 5, -1, 6, -1, 5, 4, 3, -1, -1, -1, 2, -1, -1, 3, 4, -1, 3, -1, 2, -1, 1, -1, 0, -1, -1, -1,
      4, -1, -1, 3, 4, -1, 5, 6, 7, -1, 6, -1, 5, -1, 4, -1, 3, -1, 2, 3, 4, 3, 2, -1, 1, -1, 0, -1, 0, -1, -1, -1],
  E: [4, -1, 5, 4, 3, -1, 2, 1, 0, -1, 1, 0, -1, -1, 0, -1, 4, -1, 5, 4, 3, -1, 2, 1, 2, 1, 0, 1, 2, -1, -1, -1,
      7, -1, 6, 5, 4, -1, 3, 2, 3, 2, 1, 0, 1, -1, 0, -1, 4, 5, 6, 7, 6, 5, 4, 3, 2, 1, 0, -1, 0, -1, -1, -1],
  B: [4, 5, 6, 5, 4, 2, 4, -1, 3, 4, 5, 4, 3, 1, 3, -1, 4, 5, 6, 7, 6, 5, 6, -1, 5, 4, 3, 4, 2, 1, 2, -1,
      4, 4, 5, 6, 6, 7, 6, 5, 5, 4, 3, 4, 3, 2, 1, -1, 4, 5, 6, 5, 6, 7, 7, 6, 5, 4, 2, 3, 1, 2, 0, -1],
  C: [4, -1, -1, 4, 5, -1, 6, -1, 7, -1, 6, -1, 5, -1, 4, -1, 3, -1, -1, 3, 4, -1, 5, -1, 4, -1, 2, -1, 3, -1, -1, -1,
      4, -1, -1, 4, 6, -1, 7, -1, 6, -1, 5, 5, 4, -1, 3, -1, 2, -1, 3, -1, 4, -1, 5, -1, 4, -1, 3, -1, 2, -1, -1, -1],
  D: [0, -1, -1, -1, 3, -1, 2, -1, 0, -1, -1, -1, 4, -1, 3, -1, 5, -1, -1, -1, 4, -1, 3, -1, 2, -1, 1, -1, 0, -1, -1, -1,
      3, -1, -1, -1, 6, -1, 5, -1, 3, -1, -1, -1, 7, -1, 6, -1, 5, -1, 6, -1, 7, -1, 5, -1, 4, -1, 2, -1, 0, -1, -1, -1],
};
const melodyOf = (land: MusicLand, i: number): number => {
  if (land === 'Z') return i % 2 === 0 || i % 16 === 15 ? ARPEGGIO[(i / 2 + Math.floor(i / 16) * 3) % 16 | 0] : -1;
  if (land === 'A') return MELODY[i];
  return MELODIES[land][i];
};
/** The bass note (degree into the scale, one or two octaves down) at a step. */
const bassOf = (land: MusicLand, i: number, inBar: number): number | null => {
  if (land === 'B') return inBar === 0 ? 0 : inBar === 4 ? 3 : null;                       // a droning root and fifth
  if (land === 'C') return inBar === 0 ? 0 : inBar === 4 ? 4 : null;                       // horn on beats one and three
  if (land === 'G') return inBar === 0 ? 0 : inBar === 4 ? 4 : null;                       // a bass drum beat: root and fifth
  if (land === 'SEA') return inBar === 0 ? (Math.floor(i / 8) % 2 ? 4 : 0) : inBar === 4 ? 2 : null;       // slow rolling waves of bass
  if (land === 'P') return inBar === 0 ? 0 : inBar === 3 ? 4 : inBar === 6 ? 2 : null;       // a rolling, swaying bass
  if (land === 'F') return inBar === 0 ? 0 : inBar === 4 ? 2 : null;                       // a plodding root and third
  if (land === 'E') return inBar === 0 ? 0 : inBar === 4 ? 4 : inBar === 6 ? 3 : null;                // a rocking root, fifth and fourth
  if (land === 'D') return inBar === 0 ? (Math.floor(i / 8) % 2 ? 2 : 0) : null;            // one long low note every bar
  if (land === 'Y') return inBar === 0 ? 0 : inBar === 4 ? 2 : null;
  if (land === 'X') return inBar === 0 ? 0 : inBar === 4 ? 2 : null;
  if (land === 'W') return inBar === 0 ? 0 : inBar === 4 ? 3 : null;
  if (land === 'V') return inBar === 0 ? 0 : inBar === 4 ? 2 : null;
  if (land === 'U') return inBar === 0 ? 0 : inBar === 4 ? 2 : null;
  if (land === 'T') return inBar === 0 ? 0 : inBar === 4 ? 2 : null;
  if (land === 'S') return inBar === 0 ? 0 : inBar === 4 ? 2 : null;
  if (land === 'R') return inBar === 0 ? 0 : inBar === 4 ? 2 : null;
  if (land === 'Q') return inBar === 0 ? 0 : inBar === 4 ? 2 : null;
  if (land === 'O') return inBar === 0 ? 0 : inBar === 4 ? 2 : null;
  if (land === 'N') return inBar === 0 ? 0 : inBar === 4 ? 2 : null;
  if (land === 'M') return inBar === 0 ? 0 : inBar === 4 ? 4 : null;
  if (land === 'L') return inBar === 0 ? 0 : inBar === 4 ? 3 : null;
  if (land === 'K') return inBar === 0 ? 0 : inBar === 4 ? 4 : null;                              // a stately root and fifth, like a march
  if (land === 'H') return inBar === 0 ? 0 : inBar === 3 ? 4 : inBar === 6 ? 2 : null;                // a bouncy root, fifth and third (like an ukulele)
  if (land === 'J') return inBar === 0 ? 0 : inBar === 4 ? 2 : null;                       // a slow, soft root and third
  if (land === 'I') return inBar === 0 ? 0 : inBar === 4 ? 4 : null;                       // a slow, low march: root and fifth
  if (land === 'Z') return inBar % 2 === 1 ? ((Math.floor(i / 8) % 2) ? 3 : 0) : null;       // pumping off-beat bass
  return null;
};

/** The chords under the tune: for each of the 8 bars, the root degree of a three-note chord (degree, +2, +4). Every land moves differently. */
const CHORDS: Record<MusicLand, number[]> = {
  A: [0, 0, 3, 3, 0, 0, 4, 0], B: [0, 3, 4, 0, 0, 3, 4, 0], C: [0, 4, 3, 4, 0, 4, 5, 0],
  P: [0, 0, 3, 0, 4, 3, 0, 0], SEA: [0, 3, 4, 0, 0, 3, 4, 0], D: [0, 0, 2, 1, 0, 0, 3, 1], G: [0, 3, 1, 4, 0, 3, 5, 4], I: [0, 0, 5, 3, 0, 0, 4, 0], J: [0, 0, 3, 2, 0, 0, 4, 0], H: [0, 3, 4, 0, 0, 3, 4, 0], K: [0, 0, 3, 4, 0, 0, 3, 4], L: [0, 3, 5, 2, 0, 3, 4, 0], M: [0, 0, 3, 2, 0, 0, 4, 3], N: [0, 2, 3, 0, 0, 2, 4, 0], O: [0, 3, 4, 0, 0, 3, 4, 0], Q: [0, 1, 0, 2, 0, 1, 2, 0], R: [0, 3, 4, 0, 3, 4, 2, 0], S: [0, 2, 3, 0, 0, 2, 4, 0], T: [0, 3, 4, 0, 0, 3, 4, 0], U: [0, 3, 4, 0, 0, 3, 4, 0], V: [0, 3, 4, 0, 0, 3, 4, 0], W: [0, 3, 4, 0, 0, 3, 4, 0], X: [0, 3, 4, 0, 0, 3, 4, 0], Y: [0, 3, 4, 0, 0, 3, 4, 0], E: [0, 1, 0, 1, 0, 3, 1, 0], F: [0, 0, 3, 3, 4, 3, 0, 0], Z: [0, 5, 3, 4, 0, 5, 3, 4],
};
/** How each land's chords sound: wave, volume and how long they ring (in bars), and the "weather of sound" (a swell of wind or waves). */
export const PAD: Record<MusicLand, { wave: OscillatorType; vol: number; bars: number; swell: 'wind' | 'waves' | 'hum' | null }> = {
  A: { wave: 'sine', vol: 0.05, bars: 1, swell: 'wind' }, B: { wave: 'sawtooth', vol: 0.018, bars: 0.5, swell: null },
  C: { wave: 'triangle', vol: 0.045, bars: 1, swell: null }, D: { wave: 'sawtooth', vol: 0.03, bars: 1, swell: 'wind' },
  E: { wave: 'triangle', vol: 0.04, bars: 0.5, swell: 'waves' }, F: { wave: 'sawtooth', vol: 0.02, bars: 1, swell: 'wind' },
  I: { wave: 'triangle', vol: 0.04, bars: 1, swell: 'hum' },
  J: { wave: 'triangle', vol: 0.035, bars: 1, swell: 'wind' },
  H: { wave: 'triangle', vol: 0.04, bars: 0.5, swell: 'waves' },
  Y: { wave: 'sine', vol: 0.04, bars: 0.5, swell: 'wind' },
  X: { wave: 'sine', vol: 0.03, bars: 0.5, swell: 'hum' },
  W: { wave: 'sine', vol: 0.04, bars: 0.5, swell: 'hum' },
  V: { wave: 'triangle', vol: 0.03, bars: 0.5, swell: 'wind' },
  U: { wave: 'triangle', vol: 0.03, bars: 0.5, swell: 'hum' },
  T: { wave: 'triangle', vol: 0.03, bars: 0.5, swell: null },
  S: { wave: 'triangle', vol: 0.04, bars: 0.5, swell: 'wind' },
  R: { wave: 'triangle', vol: 0.04, bars: 0.5, swell: 'waves' },
  Q: { wave: 'triangle', vol: 0.04, bars: 0.5, swell: 'wind' },
  O: { wave: 'triangle', vol: 0.04, bars: 0.5, swell: 'wind' },
  N: { wave: 'sine', vol: 0.04, bars: 0.5, swell: 'wind' },
  M: { wave: 'triangle', vol: 0.03, bars: 0.5, swell: 'hum' },
  L: { wave: 'sine', vol: 0.05, bars: 0.5, swell: 'waves' },
  K: { wave: 'sawtooth', vol: 0.03, bars: 0.5, swell: 'wind' },
  G: { wave: 'triangle', vol: 0.04, bars: 1, swell: 'hum' },
  P: { wave: 'triangle', vol: 0.035, bars: 0.5, swell: 'waves' },
  SEA: { wave: 'triangle', vol: 0.045, bars: 1, swell: 'waves' },
  Z: { wave: 'square', vol: 0.014, bars: 0.25, swell: 'hum' },
};

export interface StepEvents { pad: number[] | null; swell: boolean; flute: number | null; tom: 'low' | 'high' | null; shaker: boolean; bass: number | null; kick: boolean; snare: boolean; hat: boolean }

export function stepEvents(step: number, land: MusicLand = 'A'): StepEvents {
  const i = ((step % LOOP_STEPS) + LOOP_STEPS) % LOOP_STEPS;
  const inBar = i % STEPS_PER_BAR;
  const deg = melodyOf(land, i);
  const L = LAND_MUSIC[land];
  const bd = bassOf(land, i, inBar);
  const e: StepEvents = {
    pad: null, swell: false,
    flute: deg >= 0 ? L.scale[deg] : null,
    tom: null, shaker: false, bass: bd === null ? null : L.scale[bd] / (land === 'B' || land === 'C' ? 2 : land === 'E' ? 2 : land === 'F' ? 1 : 1) / (land === 'D' ? 2 : 1),
    kick: false, snare: false, hat: false,
  };
  const padStart = PAD[land].bars >= 1 ? inBar === 0 : PAD[land].bars >= 0.5 ? inBar % 4 === 0 : inBar % 2 === 0;
  if (padStart) { const r = CHORDS[land][Math.floor(i / STEPS_PER_BAR) % 8]; e.pad = [r, r + 2, r + 4].map((d) => L.scale[Math.min(7, d)] / (land === 'D' ? 2 : 1)); }
  e.swell = PAD[land].swell !== null && inBar === 0 && Math.floor(i / STEPS_PER_BAR) % 2 === 0;
  if (L.drums === 'toms') {
    e.tom = inBar === 0 ? 'low' : inBar === 4 ? 'high' : (inBar === 6 && Math.floor(i / STEPS_PER_BAR) % 2 === 1 ? 'high' : null);
    e.shaker = inBar % 2 === 1;
  } else if (L.drums === 'folk') {                       // a hand drum on 1 and 4 (a "jig" feel), tambourine on every other step
    e.tom = inBar === 0 ? 'low' : inBar === 3 || inBar === 6 ? 'high' : null;
    e.shaker = inBar % 2 === 0;
  } else if (L.drums === 'march') {                      // steady marching drum: low on the beat, snare on 2 and 4
    e.kick = inBar === 0 || inBar === 4; e.snare = inBar === 2 || inBar === 6; e.hat = false;
  } else if (L.drums === 'gallop') {                     // hoof beats: low on 1, 4 (and the offbeat), high in between: ta-da-da, ta-da-da
    e.tom = inBar === 0 || inBar === 3 || inBar === 6 ? 'low' : inBar === 1 || inBar === 4 || inBar === 7 ? 'high' : null;
  } else if (L.drums === 'flamenco') {                  // hand claps on 3 and 6 and a soft low drum on the beat
    e.tom = inBar === 0 || inBar === 4 ? 'low' : null; e.snare = inBar === 3 || inBar === 6; e.hat = inBar % 2 === 1;
  } else if (L.drums === 'chime') {                    // no drums: a soft shimmer now and then
    e.shaker = inBar === 4 || inBar === 7;
  } else if (L.drums === 'parade') {                     // a bass drum on 1 and 3 and a rolling snare on every step
    e.kick = inBar === 0 || inBar === 4; e.snare = inBar % 2 === 1; e.hat = false;
  } else if (L.drums === 'war') {                        // slow heavy war drums
    e.tom = inBar === 0 ? 'low' : inBar === 3 || inBar === 6 ? 'low' : null;
    e.kick = inBar === 0;
  } else {                                               // techno: four on the floor, clap on 2 and 4, hi-hat between
    e.kick = inBar % 2 === 0; e.snare = inBar === 2 || inBar === 6; e.hat = inBar % 2 === 1; e.shaker = true;
  }
  return e;
}
