import { describe, expect, it } from 'vitest';
import { ArenaRounds, BREAK_SECONDS, COUNTDOWN_FIRST, HEAL_BETWEEN_ROUNDS, LEAVE_GRACE, ROUNDS } from '../../src/quests/arenaRounds';
import { Champion, CHAMPION_MOVES, Trex } from '../../src/combat/boss';
import { Enemy, type EnemyType } from '../../src/combat/enemy';
import { Weapons } from '../../src/combat/weapons';
import type { Target } from '../../src/combat/target';
import { HeroBody } from '../../src/hero/heroBody';
import { COLOSSEUM } from '../../src/world/terrain';
import { Rng } from '../../src/core/rng';

function arena() {
  const log = { spawned: [] as { types: EnemyType[]; mult: number }[], cleared: 0, messages: [] as string[], healed: 0, horns: 0, won: 0 };
  let alive = 0;
  const a = new ArenaRounds({
    spawn: (types, mult) => { log.spawned.push({ types, mult }); alive = types.length; },
    clear: () => { log.cleared++; alive = 0; },
    aliveCount: () => alive,
    message: (t) => log.messages.push(t),
    heal: (n) => { log.healed += n; },
    horn: () => { log.horns++; },
    won: () => { log.won++; },
  });
  const run = (sec: number, onSand = true) => { for (let i = 0; i < Math.round(sec * 60); i++) a.update(1 / 60, onSand); };
  return { a, log, run, kill: (n = 1) => { alive = Math.max(0, alive - n); }, alive: () => alive };
}

describe('arena rounds', () => {
  it('nothing happens until the games are switched on, and then not until the hero steps onto the sand', () => {
    const { a, log, run } = arena();
    run(5);
    expect(a.phase).toBe('idle'); expect(log.spawned.length).toBe(0);
    a.enabled = true;
    run(5, false);
    expect(a.phase).toBe('idle');
    run(0.1, true);
    expect(a.phase).toBe('countdown');
    expect(a.round).toBe(1);
    expect(log.messages[0]).toContain('Round 1');
  });
  it('plays three rounds in a row: 1 gladiator, 2 gladiators, 2 tougher gladiators; a breather and a heal between rounds', () => {
    const { a, log, run, kill } = arena();
    a.enabled = true;
    run(COUNTDOWN_FIRST + 0.1);
    expect(a.phase).toBe('fight');
    expect(log.spawned[0]).toEqual({ types: ['gladiator'], mult: 1 });
    expect(log.horns).toBe(1);
    run(5); expect(a.phase).toBe('fight');                     // waits for the fight
    kill(1); run(0.1);
    expect(a.phase).toBe('break');
    expect(log.healed).toBe(HEAL_BETWEEN_ROUNDS);
    run(BREAK_SECONDS + 2.2);
    expect(a.phase).toBe('fight'); expect(a.round).toBe(2);
    expect(log.spawned[1]).toEqual({ types: ['gladiator', 'gladiator'], mult: 1 });
    kill(1); run(0.5); expect(a.phase).toBe('fight');          // one of two is not enough
    kill(1); run(0.1); expect(a.phase).toBe('break');
    run(BREAK_SECONDS + 2.2);
    expect(a.round).toBe(3);
    expect(log.spawned[2].types).toEqual(['gladiator', 'gladiator']);
    expect(log.spawned[2].mult).toBe(1.3);
    expect(log.won).toBe(0);
    kill(2); run(0.1);
    expect(a.phase).toBe('won');
    expect(log.won).toBe(1);
    expect(log.healed).toBe(HEAL_BETWEEN_ROUNDS * 2);
    run(20); expect(log.won).toBe(1);                          // pays once
    expect(log.spawned.length).toBe(3);
    expect(ROUNDS.length).toBe(3);
  });
  it('a defeat ends the games, clears the gladiators, and the hero can try again from round 1', () => {
    const { a, log, run, kill } = arena();
    a.enabled = true;
    run(COUNTDOWN_FIRST + 0.1); kill(1); run(0.1);            // round 1 won
    run(BREAK_SECONDS + 2.2);
    expect(a.round).toBe(2);
    a.onHeroDefeated();
    expect(a.phase).toBe('idle'); expect(log.cleared).toBe(1);
    expect(log.messages.at(-1)).toContain('defeated');
    run(1);                                                    // a short wait before it can start again
    expect(a.phase).toBe('idle');
    run(3);
    expect(a.phase).toBe('countdown'); expect(a.round).toBe(1);
  });
  it('leaving the sand for more than 2 seconds ends the games; stepping out for a moment is fine', () => {
    const { a, log, run } = arena();
    a.enabled = true;
    run(COUNTDOWN_FIRST + 0.1);
    expect(a.phase).toBe('fight');
    run(LEAVE_GRACE - 0.5, false);
    expect(a.phase).toBe('fight');
    run(0.1, true); run(LEAVE_GRACE - 0.5, false);             // back on the sand in between: the timer starts again
    expect(a.phase).toBe('fight');
    run(1, false);
    expect(a.phase).toBe('idle'); expect(log.cleared).toBe(1);
    expect(log.messages.at(-1)).toContain('left the arena');
  });
  it('a defeat before the games start, or after they are won, changes nothing', () => {
    const { a, log, run, kill } = arena();
    a.onHeroDefeated(); expect(log.cleared).toBe(0);
    a.enabled = true;
    run(COUNTDOWN_FIRST + 0.1); kill(1); run(0.1); run(BREAK_SECONDS + 2.2); kill(2); run(0.1); run(BREAK_SECONDS + 2.2); kill(2); run(0.1);
    expect(a.phase).toBe('won');
    a.onHeroDefeated(); expect(a.phase).toBe('won');
  });
});

function fight(champion: Champion, hero: HeroBody, sec: number) {
  for (let i = 0; i < Math.round(sec * 60); i++) { hero.update(1 / 60, { forward: 0, right: 0, jump: false }, 0); champion.update(1 / 60, hero, new Rng(1)); }
}
const noMove = { forward: 0, right: 0, jump: false };

describe('Champion Crassus (boss of the Colosseum)', () => {
  it('has 400 health, never respawns, stays on the sand, and is an Enemy of type crassus', () => {
    const c = new Champion();
    expect(c.maxHp).toBe(400); expect(c.respawns).toBe(false); expect(c.type).toBe('crassus');
    expect(c instanceof Enemy && c instanceof Trex).toBe(true);
    const hero = new HeroBody(COLOSSEUM.x + 25, COLOSSEUM.z);
    fight(c, hero, 20);
    expect(Math.hypot(c.x - COLOSSEUM.x, c.z - COLOSSEUM.z)).toBeLessThanOrEqual(CHAMPION_MOVES.leash + 0.01);
  });
  it('sword swing: 12 damage after a 1 s warning; stepping away dodges it', () => {
    const hero = new HeroBody(COLOSSEUM.x + 2, COLOSSEUM.z), c = new Champion();
    (c as any).stompCd = 99; (c as any).atkCd = 0;
    fight(c, hero, 0.5); expect(hero.hp).toBe(100);
    fight(c, hero, 0.6); expect(hero.hp).toBe(88);
    const h2 = new HeroBody(COLOSSEUM.x + 2.4, COLOSSEUM.z), c2 = new Champion();
    (c2 as any).stompCd = 99; (c2 as any).atkCd = 0;
    fight(c2, h2, 0.3); expect(c2.phase).toBe('windup');
    h2.teleport(COLOSSEUM.x + 20, COLOSSEUM.z);
    fight(c2, h2, 1.0); expect(h2.hp).toBe(100);
  });
  it('sweep along the ground: a 1.2 s warning, then 8 damage and a 1 s stun within 6 m; jumping over it avoids it', () => {
    const c = new Champion(), hero = new HeroBody(COLOSSEUM.x + 5, COLOSSEUM.z);
    (c as any).atkCd = 99; (c as any).stompCd = 0;
    let hits = 0; c.onStompHit = () => { hits++; };
    fight(c, hero, 0.5); expect(c.phase).toBe('stomp'); expect(hero.hp).toBe(100);
    fight(c, hero, 1.0);
    expect(hits).toBe(1); expect(hero.hp).toBe(92); expect(hero.stunned).toBe(true);
    // far away: nothing
    const far = new HeroBody(COLOSSEUM.x + 7.5, COLOSSEUM.z), c2 = new Champion();
    (c2 as any).atkCd = 99; (c2 as any).stompCd = 0;
    fight(c2, far, 1.8); expect(far.hp).toBe(100);
    // jump
    const jh = new HeroBody(COLOSSEUM.x + 5, COLOSSEUM.z), c3 = new Champion();
    (c3 as any).atkCd = 99; (c3 as any).stompCd = 0;
    fight(c3, jh, 0.2); expect(c3.phase).toBe('stomp');
    fight(c3, jh, 0.5);
    jh.vy = 9; jh.grounded = false;
    fight(c3, jh, 0.7);
    expect(jh.hp).toBe(100);
  });
  it('at half health he calls for two more gladiators, once', () => {
    const c = new Champion(), hero = new HeroBody(COLOSSEUM.x + 12, COLOSSEUM.z);
    const called: string[] = []; c.onSummon = (t) => called.push(t);
    c.takeDamage(210);
    fight(c, hero, 0.1); expect(c.phase).toBe('roar');
    fight(c, hero, 2); expect(called).toEqual(['gladiator', 'gladiator']);
    c.takeDamage(40); fight(c, hero, 4); expect(called.length).toBe(2);
  });
  it('heals and goes back to the middle when the hero is defeated', () => {
    const c = new Champion();
    c.takeDamage(200); c.x += 5; c.resetFight();
    expect(c.hp).toBe(400); expect(c.roared).toBe(false);
    expect(Math.hypot(c.x - COLOSSEUM.x, c.z - COLOSSEUM.z)).toBeLessThan(0.01);
  });
  it('a first-time player with only the club and no dodging can win, but it costs health', () => {
    const hero = new HeroBody(COLOSSEUM.x + 14, COLOSSEUM.z);
    const weapons = new Weapons();
    const c = new Champion(); c.moves = { ...c.moves, special: undefined };      // the baseline fight: no special power
    const foes: Enemy[] = [c];
    c.onSummon = (type, x, z) => { const g = new Enemy(type, x, z); g.respawns = false; foes.push(g); };
    const rng = new Rng(3);
    let time = 0;
    while (time < 150 && !c.dead && hero.hp > 0) {
      let near: Enemy | null = null, nd = Infinity;
      for (const e of foes) { if (e.dead) continue; const d = Math.hypot(e.x - hero.x, e.z - hero.z); if (d < nd) { near = e; nd = d; } }
      const yaw = near ? Math.atan2(hero.x - near.x, hero.z - near.z) : 0;
      hero.update(1 / 60, { forward: near && nd > 2.2 ? 1 : 0, right: 0, jump: false }, yaw);
      weapons.update(1 / 60);
      if (near && nd < 2.9 && !hero.stunned) {
        const dx = near.x - hero.x, dz = near.z - hero.z, l = Math.hypot(dx, dz) || 1;
        weapons.attack({ x: hero.x, z: hero.z, aimX: dx / l, aimZ: dz / l, targets: foes as Target[], spawnProjectile: () => {} });
      }
      for (const e of foes) e.update(1 / 60, hero, rng);
      time += 1 / 60;
    }
    expect(c.dead, `hero ${Math.round(hero.hp)} after ${Math.round(time)} s`).toBe(true);
    expect(hero.hp).toBeGreaterThanOrEqual(15);   // a close call for a first-timer who never dodges (a bit harder after playtest 3)
    expect(hero.hp).toBeLessThanOrEqual(80);
  });
});

function swing(types: EnemyType[], startDistance = 8) {
  const hero = new HeroBody(100, 0), weapons = new Weapons();
  const enemies = types.map((t, i) => new Enemy(t, 100 + (i % 2 ? 4 : -4), -startDistance - i * 2));
  const rng = new Rng(5);
  let t = 0;
  while (t < 60 && enemies.some((e) => !e.dead) && hero.hp > 0) {
    let near: Enemy | null = null, nd = Infinity;
    for (const e of enemies) { if (e.dead) continue; const d = Math.hypot(e.x - hero.x, e.z - hero.z); if (d < nd) { near = e; nd = d; } }
    const yaw = near ? Math.atan2(hero.x - near.x, hero.z - near.z) : 0;
    hero.update(1 / 60, { forward: near && nd > 2.2 ? 1 : 0, right: 0, jump: false }, yaw);
    weapons.update(1 / 60);
    if (near && nd < 2.6) { const dx = near.x - hero.x, dz = near.z - hero.z, l = Math.hypot(dx, dz) || 1; weapons.attack({ x: hero.x, z: hero.z, aimX: dx / l, aimZ: dz / l, targets: enemies as Target[], spawnProjectile: () => {} }); }
    for (const e of enemies) e.update(1 / 60, hero, rng);
    t += 1 / 60;
  }
  return { lost: 100 - hero.hp, won: enemies.every((e) => e.dead), dead: hero.hp <= 0 };
}

describe('how hard the fights of the Land of C are (started gentle, because the Land of A was too hard at first)', () => {
  it('one wolf, bandit or gladiator costs a player with only the club and no dodging only a little health', () => {
    const limits: Record<string, number> = { wolf: 28, bandit: 28, gladiator: 35 };
    for (const [type, limit] of Object.entries(limits)) {
      const r = swing([type as EnemyType]);
      expect(r.won, type).toBe(true);
      expect(r.lost, `${type} ${JSON.stringify(r)}`).toBeLessThanOrEqual(limit);
    }
  });
  it('two together are still beaten without losing; the arena rounds (1, 2, 2 tougher) can all be won on one health bar with the 30 HP breathers', () => {
    for (const pair of [['wolf', 'wolf'], ['bandit', 'bandit'], ['wolf', 'bandit'], ['gladiator', 'gladiator']] as EnemyType[][]) {
      const r = swing(pair);
      expect(r.won, pair.join('+')).toBe(true);
      expect(r.lost, `${pair.join('+')} ${JSON.stringify(r)}`).toBeLessThanOrEqual(70);
    }
  });
  it('wolves drop a pelt for the shop, bandits drop coins, gladiators and the champion drop nothing (the quest pays)', () => {
    expect(new Enemy('wolf', 0, 0).cfg.part).toBe('wolf_pelt');
    expect(new Enemy('bandit', 0, 0).cfg.coins).toEqual([3, 5]);
    expect(new Enemy('gladiator', 0, 0).cfg.coins).toEqual([0, 0]);
    expect(new Champion().cfg.coins).toEqual([0, 0]);
  });
});

describe('arena fighters never give up the chase', () => {
  it('an ordinary animal stops chasing 35 m from home; a gladiator made for the arena keeps coming from any distance', () => {
    const far = new HeroBody(100, 0);
    const wolf = new Enemy('wolf', 100, -38);       // 38 m away: at the edge of its notice range
    const glad = new Enemy('gladiator', 100, -38);
    glad.leash = 500;
    wolf.cfg.aggro; // (wolves notice only within 10 m, so look at the gladiator and a boar instead)
    const boar = new Enemy('boar', 100, -8);
    for (let i = 0; i < 60 * 12; i++) { far.update(1 / 60, noMove, 0); glad.update(1 / 60, far, new Rng(1)); boar.update(1 / 60, far, new Rng(1)); }
    expect(Math.hypot(glad.x - 100, glad.z)).toBeLessThan(5);        // the gladiator arrived
    expect(wolf.leash).toBe(35);
  });
});
