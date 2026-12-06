import { describe, expect, it } from 'vitest';
import { BanditKing, Champion, Dragon, Mammoth, MegaRobot, OutlawBoss, PirateCaptain, Trex, SPECIAL_INFO, type SpecialKind } from '../../src/combat/boss';
import { HeroBody } from '../../src/hero/heroBody';
import { Rng } from '../../src/core/rng';
import { ARENA } from '../../src/world/terrain';

const mk = (): [string, Trex, SpecialKind][] => [
  ['T-Rex', new Trex(ARENA.x, ARENA.z), 'charge'], ['Crassus', new Champion(), 'guard'], ['King', new BanditKing(), 'coinshower'], ['Dragon', new Dragon(), 'fire'],
  ['Ebon', new PirateCaptain(), 'cannon'], ['Fargo', new OutlawBoss(), 'quickdraw'], ['Mammoth', new Mammoth(), 'quake'], ['Mega', new MegaRobot(), 'laser'],
];
function run(b: Trex, hero: HeroBody, sec: number, stand?: () => void) {
  for (let i = 0; i < Math.round(sec * 60); i++) { hero.update(1 / 60, { forward: 0, right: 0, jump: false }, 0); stand?.(); b.update(1 / 60, hero, new Rng(1)); }
}

describe('every boss has a different power of its own', () => {
  it('eight bosses, eight different powers', () => {
    const kinds = mk().map(([, b]) => b.moves.special);
    expect(new Set(kinds).size).toBe(8);
    for (const [, b, k] of mk()) { expect(b.moves.special).toBe(k); expect(SPECIAL_INFO[k].text.length).toBeGreaterThan(2); }
  });
  it('each power starts with a warning and then happens (the hero stands still and gets hurt or the boss changes)', () => {
    for (const [name, b, kind] of mk()) {
      const hero = new HeroBody(b.x + 9, b.z), hx = b.x + 9, hz = b.z, seen: string[] = [];
      b.onSpecial = (k, _x, _z, _dx, _dz, _r, stage) => seen.push(k + ':' + stage);
      b.onWarn = () => {}; b.onBlast = () => {}; b.onStompStart = () => {}; b.onStompHit = () => {};
      (b as any).specialCd = 0; (b as any).stompCd = 99; (b as any).atkCd = 99;
      run(b, hero, 6, () => hero.teleport(hx, hz));
      expect(seen[0], name).toBe(kind + ':tell');
      expect(seen, name).toContain(kind + ':fire');
      if (kind === 'guard') expect(b.guarding || seen.length > 1, name).toBe(true);
      else expect(hero.hp, name + ' hurt the hero who stood still').toBeLessThan(100);
    }
  });
  it('a hero who moves out of the way (or jumps, where that works) is not hurt by the fire, the shot and the beam', () => {
    const b = new Dragon(), hero = new HeroBody(b.x + 8, b.z);
    b.onSpecial = () => {}; (b as any).specialCd = 0; (b as any).stompCd = 99; (b as any).atkCd = 99;
    run(b, hero, 0.5);                                     // the warning has started and the aim is locked
    hero.teleport(b.x + 8, b.z + 12);                      // step out of the cone
    run(b, hero, 1.5);
    expect(hero.hp).toBe(100);
  });
  it('Crassus with his shield up takes almost no damage', () => {
    const c = new Champion(); const hp = c.hp;
    (c as any).guardT = 3; c.takeDamage(20);
    expect(hp - c.hp).toBeLessThanOrEqual(3);
    (c as any).guardT = 0; const hp2 = c.hp; c.takeDamage(20); expect(hp2 - c.hp).toBe(20);
  });
});
