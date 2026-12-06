import { afterEach, describe, expect, it, vi } from 'vitest';
import { GamepadInput } from '../../src/core/gamepad';
import { Input } from '../../src/core/input';

const pad = (axes: number[], pressed: number[] = []) => ({ connected: true, axes, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: pressed.includes(i), value: pressed.includes(i) ? 1 : 0 })) });
afterEach(() => vi.unstubAllGlobals());

describe('game controller', () => {
  it('sticks give smooth numbers with a dead zone, buttons become the usual keys', () => {
    const input = new Input(), g = new GamepadInput(input);
    vi.stubGlobal('navigator', { getGamepads: () => [pad([0.1, -0.05, 0, 0])] });
    g.poll(0); expect(g.connected).toBe(true); expect(g.lx).toBe(0); expect(g.ly).toBe(0);              // a tiny wobble is ignored
    vi.stubGlobal('navigator', { getGamepads: () => [pad([1, 0, 0, -1], [0, 2, 1, 12, 9])] });
    g.poll(1); expect(g.lx).toBeCloseTo(1); expect(g.ry).toBeCloseTo(-1);
    for (const k of ['Space', 'Mouse0', 'KeyE', 'Digit1', 'Escape']) expect(input.isDown(k), k).toBe(true);
    vi.stubGlobal('navigator', { getGamepads: () => [pad([0, 0, 0, 0])] });
    g.poll(2); for (const k of ['Space', 'Mouse0', 'KeyE']) expect(input.isDown(k), k + ' let go').toBe(false);
  });
  it('without a pad nothing moves', () => {
    const g = new GamepadInput(new Input());
    vi.stubGlobal('navigator', { getGamepads: () => [] });
    g.poll(0); expect(g.connected).toBe(false); expect(g.lx + g.ly + g.rx + g.ry).toBe(0);
  });
});
