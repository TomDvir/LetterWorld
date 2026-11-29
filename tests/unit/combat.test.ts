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
  it('a boar notices the hero within 9 m, not beyond', () => {
    const hero = new HeroBody(100, 0);
    const far = new Enemy('boar', 100, -10);
    run(far, hero, 1);
    expect(far.phase).toBe('idle');
    const near = new Enemy('boar', 100, -8.5);
    run(near, hero, 0.2);
    expect(near.phase).not.toBe('idle');
    expect(near.z).toBeGreaterThan(-8.5);
  });

  it('a boar hits for 10 after a wind-up, then must wait (hero is safe for 0.8 s after a hit)', () => {
    const hero = new HeroBody(100, 0);
    const b = new Enemy('boar', 100, -1.5);
    run(b, hero, 0.4);
    expect(hero.hp).toBe(100); // still winding up (0.6 s)
    run(b, hero, 0.4);
    expect(hero.hp).toBe(90);
    expect(hero.takeDamage(10)).toBe(0); // invulnerable right after a hit
    expect(HURT_TIME).toBe(0.8);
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
      run(e, hero, 8);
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
    const d = new Enemy('dragonfly', 100, -9);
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
  it('the hero heals 5 HP per second after 3 s out of combat', () => {
    const hero = new HeroBody(100, 0);
    hero.takeDamage(40);
    for (let i = 0; i < 60 * 3; i++) hero.update(1 / 60, { forward: 0, right: 0, jump: false }, 0);
    expect(hero.hp).toBeCloseTo(60, 0);
    for (let i = 0; i < 60 * 2; i++) hero.update(1 / 60, { forward: 0, right: 0, jump: false }, 0);
    expect(hero.hp).toBeGreaterThan(67);
    expect(hero.hp).toBeLessThan(73);
  });
  it('resting in the village heals quickly (12 HP per second), even right after a fight', () => {
    const hero = new HeroBody(2, 6);
    hero.takeDamage(60);
    for (let i = 0; i < 60 * 2; i++) hero.update(1 / 60, { forward: 0, right: 0, jump: false }, 0);
    expect(hero.hp).toBeGreaterThan(60);   // 40 + 24
    expect(hero.hp).toBeLessThan(70);
    for (let i = 0; i < 60 * 3; i++) hero.update(1 / 60, { forward: 0, right: 0, jump: false }, 0);
    expect(hero.hp).toBe(100);
  });
  it('the animals are gentler than at first: slow enough to outrun the fastest (hero walks 6 m/s)', () => {
    const slow = (t: EnemyType) => new Enemy(t, 0, 0).cfg.speed;
    expect(slow('boar')).toBeLessThanOrEqual(6.5);
    expect(slow('raptor')).toBeLessThanOrEqual(6);
    expect(slow('cat')).toBeLessThan(6);
    expect(slow('dragonfly')).toBeLessThan(6);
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

/** A player who never dodges: walks up to the nearest animal and swings the starting club. */
function standAndSwing(types: EnemyType[], startDistance = 8) {
  const hero = new HeroBody(100, 0);
  const weapons = new Weapons();
  const enemies = types.map((t, i) => new Enemy(t, 100 + (i % 2 ? 4 : -4), -startDistance - i * 2));
  const targets: Target[] = enemies;
  const rng = new Rng(5);
  let t = 0;
  while (t < 40 && enemies.some((e) => !e.dead)) {
    let near: Enemy | null = null, nd = Infinity;
    for (const e of enemies) { if (e.dead) continue; const d = Math.hypot(e.x - hero.x, e.z - hero.z); if (d < nd) { near = e; nd = d; } }
    const yaw = near ? Math.atan2(hero.x - near.x, hero.z - near.z) : 0; // camera looks at it
    hero.update(1 / 60, { forward: near && nd > 2.2 ? 1 : 0, right: 0, jump: false }, yaw);
    weapons.update(1 / 60);
    if (near && nd < 2.6) {
      const dx = near.x - hero.x, dz = near.z - hero.z, l = Math.hypot(dx, dz) || 1;
      weapons.attack({ x: hero.x, z: hero.z, aimX: dx / l, aimZ: dz / l, targets, spawnProjectile: () => {} });
    }
    for (const e of enemies) e.update(1 / 60, hero, rng);
    if (hero.hp <= 0) break;
    t += 1 / 60;
  }
  return { lost: 100 - hero.hp, dead: hero.hp <= 0, won: enemies.every((e) => e.dead), seconds: t };
}

describe('how hard the fights are (first playtest said too hard)', () => {
  it('one animal at a time costs a player who never dodges only a little health', () => {
    const limits: Record<string, number> = { boar: 20, raptor: 20, cat: 30, dragonfly: 10 };
    for (const [type, limit] of Object.entries(limits)) {
      const r = standAndSwing([type as EnemyType]);
      expect(r.won, type).toBe(true);
      expect(r.lost, `${type}: ${JSON.stringify(r)}`).toBeLessThanOrEqual(limit);
    }
  });
  it('two animals together are still beaten without losing the fight', () => {
    for (const pair of [['boar', 'raptor'], ['cat', 'raptor'], ['boar', 'boar'], ['dragonfly', 'raptor']] as EnemyType[][]) {
      const r = standAndSwing(pair);
      expect(r.won, pair.join('+') + ' ' + JSON.stringify(r)).toBe(true);
      expect(r.lost, `${pair.join('+')}: ${JSON.stringify(r)}`).toBeLessThanOrEqual(50);
    }
  });
  it('three animals at once is a real danger but not hopeless', () => {
    const r = standAndSwing(['boar', 'raptor', 'cat']);
    expect(r.dead, JSON.stringify(r)).toBe(false);
  });
});
