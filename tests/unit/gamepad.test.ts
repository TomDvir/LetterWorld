import { afterEach, describe, expect, it, vi } from 'vitest';
import { GamepadInput } from '../../src/core/gamepad';
import { Input } from '../../src/core/input';

const pad = (axes: number[], pressed: number[] = []) => ({ connected: true, axes, buttons: Array.from({ length: 18 }, (_, i) => ({ pressed: pressed.includes(i), value: pressed.includes(i) ? 1 : 0 })) });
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

describe('PS5 controller', () => {
  it('knows a DualSense, and any other pad is treated like an Xbox pad', () => {
    expect(GamepadInput.kindOf({ id: 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)' })).toBe('ps');
    expect(GamepadInput.kindOf({ id: 'Xbox 360 Controller (XInput STANDARD GAMEPAD)' })).toBe('xbox');
  });
  it('L2 is the tank, R3 first person, the PS button pauses, the touchpad trades, and a connect message is sent once', () => {
    const input = new Input(), g = new GamepadInput(input); let n = 0; g.onConnect = () => n++;
    const p = (pressed: number[]) => ({ ...pad([0, 0, 0, 0], pressed), id: 'DualSense Wireless Controller' });
    vi.stubGlobal('navigator', { getGamepads: () => [p([6, 11, 16, 17])] });
    g.poll(0); g.poll(0.1);
    expect(g.kind).toBe('ps'); expect(n).toBe(1);
    for (const k of ['KeyT', 'KeyV', 'Escape', 'KeyY']) expect(input.isDown(k), k).toBe(true);
  });
  it('the look curve is gentle near the middle and full at the edge', () => {
    expect(Math.abs(GamepadInput.curve(0.5))).toBeLessThan(0.5);
    expect(GamepadInput.curve(1)).toBe(1); expect(GamepadInput.curve(-1)).toBe(-1); expect(GamepadInput.curve(0)).toBe(0);
  });
  it('shaking a pad without a motor does not crash', () => {
    const g = new GamepadInput(new Input());
    vi.stubGlobal('navigator', { getGamepads: () => [pad([0, 0, 0, 0])] });
    expect(() => g.rumble(1, 1, 100)).not.toThrow();
  });
});
