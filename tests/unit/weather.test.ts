import { describe, expect, it } from 'vitest';
import { LAND_EPISODES, Weather } from '../../src/gfx/weather';

describe('weather', () => {
  it('is different from one episode to the next, and each land has its own kinds', () => {
    for (const land of Object.keys(LAND_EPISODES)) {
      const kinds = new Set<string>();
      for (let i = 0; i < 40; i++) kinds.add(Weather.episode(land, i * 170 + 20).kind);
      expect(kinds.size, land + ' has several kinds of weather').toBeGreaterThanOrEqual(3);
      for (const k of kinds) expect(LAND_EPISODES[land]).toContain(k);
    }
    expect(new Set(Array.from({ length: 12 }, (_, i) => Weather.episode('A', i * 170).kind)).size).toBeGreaterThan(2);
  });
  it('is clear most of the time and fades in and out', () => {
    let wet = 0;
    for (let t = 0; t < 1700; t += 10) if (Weather.target('D', t) > 0) wet++;
    expect(wet).toBeLessThan(110);
    expect(Weather.target('C', 0)).toBeGreaterThanOrEqual(0);
  });
});

import { LAND_MUSIC, PAD, stepEvents, type MusicLand } from '../../src/audio/music';
describe('music', () => {
  const lands: MusicLand[] = ['A', 'B', 'C', 'D', 'E', 'F', 'Z'];
  it('every land has its own sound, its own chords and its own speed', () => {
    expect(new Set(lands.map((l) => LAND_MUSIC[l].bpm)).size).toBe(7);
    expect(new Set(lands.map((l) => LAND_MUSIC[l].drums)).size).toBe(7);
    const chords = lands.map((l) => JSON.stringify(Array.from({ length: 8 }, (_, b) => stepEvents(b * 8, l).pad?.map((f) => Math.round(f)))));
    expect(new Set(chords).size).toBe(7);
    expect(lands.map((l) => PAD[l].swell).filter(Boolean).length).toBeGreaterThanOrEqual(4);
  });
});
