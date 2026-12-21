import { describe, expect, it } from 'vitest';
import { Equipment } from '../../src/hero/equipment';
import { HeroBody } from '../../src/hero/heroBody';
import { Target } from '../../src/combat/target';
import { AbilityManager, type FxEvent } from '../../src/abilities/abilities';

function setup(start: string, extra: string[] = []) {
  const eq = new Equipment(start);
  extra.forEach((l) => eq.give(l));
  const hero = new HeroBody(0, 0);
  const targets: Target[] = [];
  const events: FxEvent[] = [];
  const mgr = new AbilityManager(eq, { hero, targets: () => targets, fx: (e) => events.push(e) });
  const tick = (sec: number) => { const n = Math.round(sec * 60); for (let i = 0; i < n; i++) { mgr.update(1 / 60); hero.update(1 / 60, { forward: 0, right: 0, jump: false }, 0); targets.forEach((t) => t.update(1 / 60)); } };
  return { eq, hero, targets, events, mgr, tick };
}

describe('only equipped letters work', () => {
  it('an owned letter that is not worn does nothing', () => {
    const { eq, mgr, targets, events } = setup('Z', ['A']);
    targets.push(new Target('dummy', 2, 0));
    expect(eq.isEquipped('A')).toBe(false);
    expect(mgr.use('head')).toEqual({ ok: false, reason: 'empty' }); // A is in the bag, head is empty
    expect(events.length).toBe(0);
    expect(targets[0].hp).toBe(100);
  });
  it('once worn on any slot it works at full power', () => {
    for (const slot of ['head', 'leftArm', 'rightArm', 'leftLeg', 'rightLeg'] as const) {
      const { eq, mgr, targets } = setup('Z', ['A']);
      targets.push(new Target('dummy', 2, 0));
      eq.equip(slot, 'A');
      expect(mgr.use(slot).ok).toBe(true);
      expect(targets[0].hp).toBe(90);
    }
  });
  it('keys 1 to 6 follow slot order', () => {
    const { eq, mgr } = setup('A', ['C']);
    eq.equip('leftArm', 'C'); // third slot
    expect(mgr.useKey(3)).toEqual({ ok: true, letter: 'C' });
    expect(mgr.useKey(2)).toEqual({ ok: false, reason: 'empty' });
  });
});

describe('cooldowns', () => {
  it.each([['A', 20], ['C', 25], ['Z', 30]])('%s has a %i second cooldown', (letter, cd) => {
    const { mgr, tick } = setup(letter);
    expect(mgr.use('belly').ok).toBe(true);
    expect(mgr.use('belly')).toEqual({ ok: false, reason: 'cooldown', letter });
    tick(cd - 0.5);
    expect(mgr.use('belly').ok).toBe(false);
    tick(0.6);
    expect(mgr.use('belly').ok).toBe(true);
  });
  it('the same letter on two slots shares one cooldown', () => {
    const { eq, mgr } = setup('A', ['C']);
    eq.give('A'); eq.equip('head', 'A');
    expect(mgr.use('belly').ok).toBe(true);
    expect(mgr.use('head').ok).toBe(false);
  });
});

describe('Stone Smash (A)', () => {
  it('stuns and hurts enemies within 6 m for 3 s, not those outside', () => {
    const { mgr, targets, tick } = setup('A');
    const near = new Target('dummy', 5.9, 0), far = new Target('dummy', 6.5, 0);
    targets.push(near, far);
    mgr.use('belly');
    expect(near.stunned).toBe(true);
    expect(near.hp).toBe(90);
    expect(far.stunned).toBe(false);
    expect(far.hp).toBe(100);
    tick(2.9);
    expect(near.stunned).toBe(true);
    tick(0.2);
    expect(near.stunned).toBe(false);
  });
});

describe('Roman Shield Wall (C)', () => {
  it('cuts damage by 90% for 5 s with a horn, then wears off', () => {
    const { mgr, hero, events, tick } = setup('C');
    mgr.use('belly');
    expect(events.map((e) => e.type)).toEqual(['horn', 'shield_start']);
    expect(hero.takeDamage(100)).toBeCloseTo(10);
    tick(4.9);
    expect(hero.takeDamage(100)).toBeCloseTo(10);
    tick(0.9); // shield over (5 s) and the short safe time after a hit is over too
    expect(hero.takeDamage(100)).toBeCloseTo(100);
  });
});

describe('Zap Drone (Z)', () => {
  it('zaps the nearest enemy within 15 m once a second for 8 s (8 damage each)', () => {
    const { mgr, targets, tick } = setup('Z');
    const near = new Target('dummy', 5, 0, 200), farther = new Target('dummy', 10, 0, 200), out = new Target('dummy', 20, 0, 200);
    targets.push(farther, out, near);
    mgr.use('belly');
    tick(10);
    expect(near.hp).toBe(200 - 8 * 8); // 8 zaps in 8 seconds, then the drone leaves
    expect(farther.hp).toBe(200);
    expect(out.hp).toBe(200);
    expect(mgr.drone).toBeNull();
  });
  it('does nothing without enemies in range and does not crash', () => {
    const { mgr, tick } = setup('Z');
    mgr.use('belly');
    tick(9);
    expect(mgr.drone).toBeNull();
  });
});

describe('Space (data only in version 1)', () => {
  it('is not usable when the letter has no ability', () => {
    const { eq, mgr } = setup('A', ['?' as any]);
    eq.equip('head', '?' as any);
    expect(mgr.use('head')).toEqual({ ok: false, reason: 'no_ability', letter: '?' });
  });
});

describe('the letter P: Broadside', () => {
  it('fires out of both sides at once: hurts and stuns the left and the right, not the front or the back', () => {
    const { mgr, targets, events } = setup('P');
    const left = new Target('dummy', -8, 0, 200), right = new Target('dummy', 8, 0, 200), front = new Target('dummy', 0, -8, 200), back = new Target('dummy', 0, 8, 200), far = new Target('dummy', 30, 0, 200);
    targets.push(left, right, front, back, far);
    expect(mgr.use('belly').ok).toBe(true);
    expect(left.hp).toBe(170); expect(right.hp).toBe(170); expect(front.hp).toBe(200); expect(back.hp).toBe(200); expect(far.hp).toBe(200);
    expect(left.stunned && right.stunned).toBe(true);
    expect(events.some((e) => e.type === 'broadside')).toBe(true);
    expect(mgr.use('belly')).toMatchObject({ ok: false, reason: 'cooldown' });
  });
});
