import { describe, expect, it } from 'vitest';
import { Enemy, RESPAWN_SECONDS, type EnemyType } from '../../src/combat/enemy';
import { Projectile, Weapons, type AttackContext } from '../../src/combat/weapons';
import { coinsAfterDefeat } from '../../src/combat/rules';
import { HeroBody, HURT_TIME } from '../../src/hero/heroBody';
import { Rng } from '../../src/core/rng';
import { Target } from '../../src/combat/target';

function run(e: Enemy, hero: HeroBody, sec: number, rng = new Rng(1)) {
  const n = Math.round(sec * 60);
  for (let i = 0; i < n; i++) {
    hero.update(1 / 60, { forward: 0, right: 0, jump: false }, 0);
    e.update(1 / 60, hero, rng);
  }
}

describe('enemies chase and attack', () => {
  it('a boar notices the hero within 12 m, not beyond', () => {
    const hero = new HeroBody(100, 0);
    const far = new Enemy('boar', 100, -13);
    run(far, hero, 1);
    expect(far.phase).toBe('idle');
    const near = new Enemy('boar', 100, -11);
    run(near, hero, 0.2);
    expect(near.phase).not.toBe('idle');
    expect(near.z).toBeGreaterThan(-11);
  });

  it('a boar hits for 10 after a short wind-up, then must wait (hero is safe for 0.5 s after a hit)', () => {
    const hero = new HeroBody(100, 0);
    const b = new Enemy('boar', 100, -1.5);
    run(b, hero, 0.2);
    expect(hero.hp).toBe(100); // still winding up
    run(b, hero, 0.4);
    expect(hero.hp).toBe(90);
    expect(hero.takeDamage(10)).toBe(0); // invulnerable right after a hit
    expect(HURT_TIME).toBe(0.5);
  });

  it('a stunned enemy does not move or attack', () => {
    const hero = new HeroBody(100, 0);
    const b = new Enemy('boar', 100, -1.5);
    b.stun(3);
    run(b, hero, 2);
    expect(hero.hp).toBe(100);
    expect(b.z).toBeCloseTo(-1.5, 1);
    run(b, hero, 2); // stun over
    expect(hero.hp).toBeLessThan(100);
  });

  it('every animal can hurt the hero', () => {
    (['boar', 'raptor', 'cat', 'dragonfly'] as EnemyType[]).forEach((type) => {
      const hero = new HeroBody(100, 0);
      const e = new Enemy(type, 100, -9);
      run(e, hero, 6);
      expect(hero.hp, type).toBeLessThan(100);
    });
  });

  it('a sabre-tooth cat leaps from a distance', () => {
    const hero = new HeroBody(100, 0);
    const c = new Enemy('cat', 100, -6);
    let leapt = false;
    for (let i = 0; i < 60; i++) { hero.update(1 / 60, { forward: 0, right: 0, jump: false }, 0); c.update(1 / 60, hero, new Rng(1)); if (c.phase === 'leap') leapt = true; }
    expect(leapt).toBe(true);
  });

  it('a raptor circles before biting (stays 2 to 5 m away while circling)', () => {
    const hero = new HeroBody(100, 0);
    const r = new Enemy('raptor', 100, -5);
    let circled = false;
    for (let i = 0; i < 180; i++) {
      hero.update(1 / 60, { forward: 0, right: 0, jump: false }, 0);
      r.update(1 / 60, hero, new Rng(1));
      if (r.phase === 'circle') { circled = true; const d = Math.hypot(r.x - 100, r.z); expect(d).toBeGreaterThan(2); expect(d).toBeLessThan(5.5); }
    }
    expect(circled).toBe(true);
  });

  it('a dragonfly hovers at 1.4 m and dives when close', () => {
    const hero = new HeroBody(100, 0);
    const d = new Enemy('dragonfly', 100, -12);
    run(d, hero, 0.1);
    expect(d.flyY).toBeGreaterThan(1.2);
    run(d, hero, 3);
    expect(d.flyY).toBeLessThan(1.0);
  });
});

describe('defeat, drops and respawn', () => {
  it('an enemy respawns after 90 s with full health at home', () => {
    const hero = new HeroBody(100, 100);
    const b = new Enemy('boar', 105, 5);
    b.takeDamage(1000);
    expect(b.dead).toBe(true);
    run(b, hero, RESPAWN_SECONDS - 1);
    expect(b.dead).toBe(true);
    run(b, hero, 2);
    expect(b.dead).toBe(false);
    expect(b.hp).toBe(40);
  });
  it('a boss does not respawn', () => {
    const hero = new HeroBody(100, 100);
    const b = new Enemy('boar', 100, 0); b.respawns = false;
    b.takeDamage(1000);
    run(b, hero, RESPAWN_SECONDS + 5);
    expect(b.dead).toBe(true);
  });
  it('coin drops stay inside each animal\'s range', () => {
    const ranges: Record<string, [number, number]> = { boar: [2, 4], raptor: [2, 4], cat: [4, 6], dragonfly: [1, 3] };
    const rng = new Rng(9);
    for (const [type, [a, b]] of Object.entries(ranges)) {
      const e = new Enemy(type as EnemyType, 100, 0);
      const seen = new Set<number>();
      for (let i = 0; i < 200; i++) { const c = e.dropCoins(rng); expect(c).toBeGreaterThanOrEqual(a); expect(c).toBeLessThanOrEqual(b); seen.add(c); }
      expect(seen.size).toBe(b - a + 1);
    }
  });
  it('defeat costs 10% of the coins, rounded down', () => {
    expect(coinsAfterDefeat(100)).toBe(90);
    expect(coinsAfterDefeat(25)).toBe(23);
    expect(coinsAfterDefeat(9)).toBe(9);
    expect(coinsAfterDefeat(0)).toBe(0);
  });
  it('the hero heals 2 HP per second after 5 s out of combat', () => {
    const hero = new HeroBody(100, 0);
    hero.takeDamage(40);
    for (let i = 0; i < 60 * 5; i++) hero.update(1 / 60, { forward: 0, right: 0, jump: false }, 0);
    expect(hero.hp).toBeCloseTo(60, 0);
    for (let i = 0; i < 60 * 5; i++) hero.update(1 / 60, { forward: 0, right: 0, jump: false }, 0);
    expect(hero.hp).toBeGreaterThan(65);
    expect(hero.hp).toBeLessThan(75);
  });
});

function ctx(targets: Target[], projectiles: Projectile[] = []): AttackContext {
  return { x: 0, z: 0, aimX: 0, aimZ: -1, targets, spawnProjectile: (p) => projectiles.push(p) };
}

describe('weapons', () => {
  it('the club hits for 10 in front within 2 m; not behind, not out of reach', () => {
    const w = new Weapons();
    const front = new Target('t', 0, -2.4), back = new Target('t', 0, 1.5), far = new Target('t', 0, -3.5);
    const r = w.attack(ctx([front, back, far]));
    expect(r.hits).toEqual([front]);
    expect(front.hp).toBe(90);
    expect(back.hp).toBe(100);
    expect(far.hp).toBe(100);
  });
  it('swings take 0.5 s (axe 0.8 s)', () => {
    const w = new Weapons();
    expect(w.attack(ctx([])).ok).toBe(true);
    expect(w.attack(ctx([])).ok).toBe(false);
    w.update(0.49); expect(w.attack(ctx([])).ok).toBe(false);
    w.update(0.02); expect(w.attack(ctx([])).ok).toBe(true);
    const a = new Weapons(); a.give('axe'); a.hold('axe');
    a.attack(ctx([])); a.update(0.7); expect(a.attack(ctx([])).ok).toBe(false);
    a.update(0.15); expect(a.attack(ctx([])).ok).toBe(true);
  });
  it('damage per weapon: club 10, better club 12, spear 14, axe 18', () => {
    const dmg: Record<string, number> = { club: 10, club_plus: 12, spear: 14, axe: 18 };
    for (const [id, d] of Object.entries(dmg)) {
      const w = new Weapons(); w.give(id as any); w.hold(id as any);
      const t = new Target('t', 0, -1.5);
      w.attack(ctx([t]));
      expect(t.hp, id).toBe(100 - d);
    }
  });
  it('the spear reaches 3.5 m', () => {
    const w = new Weapons(); w.give('spear'); w.hold('spear');
    const near = new Target('t', 0, -4.0), far = new Target('t', 0, -4.5);
    w.attack(ctx([near, far]));
    expect(near.hp).toBe(86);
    expect(far.hp).toBe(100);
  });
  it('cannot hold a weapon that is not owned', () => {
    const w = new Weapons();
    expect(w.hold('minigun' as any)).toBe(false);
    expect(w.hold('spear')).toBe(false);
    expect(w.held).toBe('club');
  });
  it('the sling shoots a stone that hits for 8 within 25 m and misses beyond', () => {
    const w = new Weapons(); w.give('sling'); w.hold('sling');
    const shots: Projectile[] = [];
    const hit = new Target('t', 0, -20), miss = new Target('t', 0, -30);
    w.attack(ctx([hit, miss], shots));
    expect(shots.length).toBe(1);
    for (let i = 0; i < 120; i++) shots[0].update(1 / 60, [hit, miss]);
    expect(hit.hp).toBe(92);
    expect(miss.hp).toBe(100);
    expect(shots[0].done).toBe(true);
  });
});
