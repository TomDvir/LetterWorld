import { describe, expect, it } from 'vitest';
import { HeroBody, JUMP_HEIGHT, WALK_SPEED } from '../../src/hero/heroBody';
import { CameraRig } from '../../src/hero/cameraRig';

const none = { forward: 0, right: 0, jump: false };

describe('hero body', () => {
  it('walks forward at walking speed (away from the camera)', () => {
    const h = new HeroBody(0, 0);
    for (let i = 0; i < 60; i++) h.update(1 / 60, { ...none, forward: 1 }, 0);
    expect(h.z).toBeCloseTo(-WALK_SPEED, 1); // camYaw 0 looks toward -z
    expect(Math.abs(h.x)).toBeLessThan(0.01);
  });

  it('diagonal movement is not faster than straight', () => {
    const h = new HeroBody(0, 0);
    for (let i = 0; i < 60; i++) h.update(1 / 60, { forward: 1, right: 1, jump: false }, 0);
    expect(Math.hypot(h.x, h.z)).toBeCloseTo(WALK_SPEED, 1);
  });

  it('moves relative to the camera direction', () => {
    const h = new HeroBody(0, 0);
    for (let i = 0; i < 60; i++) h.update(1 / 60, { ...none, forward: 1 }, Math.PI / 2);
    expect(h.x).toBeCloseTo(-WALK_SPEED, 1);
  });

  it('jumps about 1.5 m high and lands again; cannot double jump', () => {
    const h = new HeroBody(0, 0);
    let peak = 0, airborneFrames = 0;
    h.update(1 / 60, { ...none, jump: true }, 0);
    for (let i = 0; i < 120; i++) {
      // hold jump for 20 frames: must not give a second jump in mid-air (peak stays about 1.5 m)
      h.update(1 / 60, { ...none, jump: i < 20 }, 0);
      peak = Math.max(peak, h.y);
      if (!h.grounded) airborneFrames++;
    }
    expect(peak).toBeGreaterThan(JUMP_HEIGHT - 0.1);
    expect(peak).toBeLessThan(JUMP_HEIGHT + 0.15);
    expect(airborneFrames).toBeLessThan(60);
  });
});

describe('camera rig', () => {
  it('sits behind the hero and never goes below the ground', () => {
    const r = new CameraRig();
    r.pitch = -0.2;
    const c = r.compute(0, 0, 0);
    expect(c.pos[1]).toBeGreaterThanOrEqual(0.4);
    expect(c.pos[2]).toBeGreaterThan(0); // yaw 0: camera behind (+z), looking toward -z
  });
  it('clamps pitch', () => {
    const r = new CameraRig();
    r.look(0, 100000);
    expect(r.pitch).toBeLessThanOrEqual(1.2);
    r.look(0, -100000);
    expect(r.pitch).toBeGreaterThanOrEqual(-0.2);
  });
});
