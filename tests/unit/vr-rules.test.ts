import { describe, expect, it } from 'vitest';
import { SnapTurn, SwingTracker, bladeHits, bladeLength, bladePoints, keysFor, stick, swingPower, SWING_START } from '../../src/vr/vrRules';

const pad = (axes: number[], pressed: number[] = []) => ({ axes, buttons: Array.from({ length: 6 }, (_, i) => ({ pressed: pressed.includes(i), value: pressed.includes(i) ? 1 : 0 })) });

describe('VR controls', () => {
  it('the stick has a dead zone and gives the Quest stick axes', () => {
    expect(stick(pad([0, 0, 0.1, 0.05]))).toEqual({ x: 0, y: 0 });
    expect(stick(pad([0, 0, 1, 0])).x).toBeCloseTo(1);
    expect(stick(pad([0, 0, 0, -1])).y).toBeCloseTo(-1);
    expect(stick(null)).toEqual({ x: 0, y: 0 });
  });
  it('buttons press the right keys', () => {
    const k = keysFor(pad([0, 0, 0, 0], [0, 1, 3, 4, 5]), pad([0, 0, 0, 0], [1, 3, 4, 5]));
    expect([...k].sort()).toEqual(['Digit1', 'Digit2', 'Digit3', 'Escape', 'KeyE', 'KeyH', 'KeyI', 'KeyT', 'Space']);
    expect(keysFor(null, null).size).toBe(0);
  });
  it('snap turn: one push is one step of 30 degrees, you must let go to turn again', () => {
    const t = new SnapTurn();
    expect(t.feed(0.2)).toBe(0);
    expect(t.feed(1)).toBeCloseTo(-Math.PI / 6);      // right
    expect(t.feed(1)).toBe(0);
    expect(t.feed(0)).toBe(0);
    expect(t.feed(-1)).toBeCloseTo(Math.PI / 6);      // left
  });
});

describe('VR sword', () => {
  it('a slow hand is no swing, a fast sweep is, and it ends when the hand slows down', () => {
    const s = new SwingTracker();
    let x = 0, started = 0;
    for (let i = 0; i < 20; i++) { x += 0.005; if (s.update(1 / 72, { x, y: 1, z: 0 })) started++; }   // 0.36 m/s
    expect(s.swinging).toBe(false);
    for (let i = 0; i < 10; i++) { x += 0.08; if (s.update(1 / 72, { x, y: 1, z: 0 })) started++; }   // 5.8 m/s
    expect(s.swinging).toBe(true); expect(started).toBe(1); expect(s.speed).toBeGreaterThan(SWING_START);
    for (let i = 0; i < 12; i++) s.update(1 / 72, { x, y: 1, z: 0 });
    expect(s.swinging).toBe(false);
  });
  it('a swing starts fresh and forgets who it hit', () => {
    const s = new SwingTracker(); s.hitIds.add(5);
    let x = 0; for (let i = 0; i < 6; i++) { x += 0.1; s.update(1 / 72, { x, y: 1, z: 0 }); }
    expect(s.swinging).toBe(true); expect(s.hitIds.size).toBe(0);
  });
  it('the blade touches what it passes through (and not what is too high, too low or too far)', () => {
    const pts = bladePoints({ x: 0, y: 1.2, z: 0 }, { x: 0, y: 0, z: -1 }, 1.6);
    expect(pts.length).toBe(4); expect(pts[3].z).toBeCloseTo(-1.6);
    expect(bladeHits(pts, { x: 0, y: 0, z: -1.5, radius: 0.6, height: 1.8 })).toBe(true);
    expect(bladeHits(pts, { x: 3, y: 0, z: -1.5, radius: 0.6, height: 1.8 })).toBe(false);
    expect(bladeHits(pts, { x: 0, y: 5, z: -1.5, radius: 0.6, height: 1.8 })).toBe(false);
    expect(bladeHits(pts, { x: 0, y: -4, z: -1.5, radius: 0.6, height: 1.8 })).toBe(false);
  });
  it('fast swings hit harder, within limits; long weapons reach further', () => {
    expect(swingPower(1)).toBe(0.7); expect(swingPower(100)).toBe(1.5); expect(swingPower(4)).toBeCloseTo(1);
    expect(bladeLength(3.5)).toBeGreaterThan(bladeLength(2)); expect(bladeLength(50)).toBe(2.4);
  });
});
