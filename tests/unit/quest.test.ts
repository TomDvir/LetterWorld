import { describe, expect, it } from 'vitest';
import { CATS_NEEDED, MEAT_NEEDED, QuestEngine } from '../../src/quests/questEngine';
import { Trex, STOMP_DAMAGE, STOMP_RADIUS, STOMP_STUN } from '../../src/combat/boss';
import { HeroBody } from '../../src/hero/heroBody';
import { Enemy } from '../../src/combat/enemy';
import { ARENA } from '../../src/world/terrain';
import { PLACES } from '../../src/world/zones';
import { loadNpcs } from '../../src/npc/npc';
import { Rng } from '../../src/core/rng';

function setup() {
  const log = { coins: 0, letters: [] as string[], trex: 0, fire: 0, celebrate: [] as string[], messages: [] as string[] };
  const q = new QuestEngine({
    giveCoins: (n) => { log.coins += n; },
    giveLetter: (l) => log.letters.push(l),
    spawnTrex: () => { log.trex++; },
    lightFire: () => { log.fire++; },
    celebrate: (t) => log.celebrate.push(t),
    message: (t) => log.messages.push(t),
  });
  return { q, log };
}

describe('quest: Hunt and fire', () => {
  it('plays through all five steps in order and pays 20 + 30 + 40 + 100 coins and the letter A', () => {
    const { q, log } = setup();
    expect(q.step).toBe(0);
    q.onTalkEnded('arok');                                   // 1: talk to the chief
    expect(q.step).toBe(2);
    for (let i = 0; i < MEAT_NEEDED; i++) q.onEnemyKilled('boar');   // 2: hunt
    expect(q.state.meat).toBe(3);
    q.onTalkEnded('arok');
    expect(q.step).toBe(3); expect(log.coins).toBe(20);
    for (let i = 0; i < CATS_NEEDED; i++) q.onEnemyKilled('cat');    // 3: cats, Aba
    q.onTalkEnded('aba');
    expect(q.state.abaRescued).toBe(true);
    q.onAbaHome();
    q.onTalkEnded('arok');
    expect(q.step).toBe(4); expect(log.coins).toBe(50);
    q.onSparkPicked();                                        // 4: spark
    expect(q.step).toBe(5); expect(log.coins).toBe(90); expect(log.trex).toBe(1);
    expect(q.lightFire()).toBe(false);                        // not before the T-Rex is beaten
    q.onEnemyKilled('trex');                                  // 5: T-Rex, fire
    expect(q.state.trexDead).toBe(true);
    expect(q.lightFire()).toBe(true);
    expect(log.fire).toBe(1);
    expect(log.letters).toEqual([]);                          // the letter comes from the chief, not from the fire
    q.onTalkEnded('arok');
    expect(q.step).toBe(6); expect(q.completed).toBe(true);
    expect(log.coins).toBe(190);
    expect(log.letters).toEqual(['A']);
    expect(log.celebrate).toEqual(['You won the letter A!']);
    q.onTalkEnded('arok'); q.onTalkEnded('arok');             // talking again never pays twice
    expect(log.coins).toBe(190); expect(log.letters).toEqual(['A']);
  });

  it('things done out of order do not count', () => {
    const { q, log } = setup();
    q.onEnemyKilled('boar'); q.onEnemyKilled('cat');          // before the quest started
    expect(q.state.meat).toBe(0); expect(q.state.catsKilled).toBe(0);
    q.onSparkPicked(); q.onEnemyKilled('trex');
    expect(q.state.hasSpark).toBe(false); expect(q.state.trexDead).toBe(false);
    q.onTalkEnded('arok');                                     // step 2
    for (let i = 0; i < 5; i++) q.onEnemyKilled('boar');
    expect(q.state.meat).toBe(MEAT_NEEDED);                    // never more than needed
    q.onEnemyKilled('cat');
    expect(q.state.catsKilled).toBe(0);                        // cats count only in step 3
    q.onTalkEnded('aba'); q.onAbaHome(); q.onSparkPicked();
    expect(q.step).toBe(2);
    expect(log.coins).toBe(0);
  });

  it('the chief does not pay until you bring the meat; Aba needs the cats beaten first', () => {
    const { q, log } = setup();
    q.onTalkEnded('arok');
    q.onEnemyKilled('boar'); q.onEnemyKilled('boar');
    q.onTalkEnded('arok');
    expect(q.step).toBe(2); expect(log.coins).toBe(0);
    q.onEnemyKilled('boar'); q.onTalkEnded('arok');
    expect(q.step).toBe(3);
    q.onEnemyKilled('cat'); q.onTalkEnded('aba');
    expect(q.state.abaRescued).toBe(false);
    expect(q.dialogue('aba')![0]).toContain('2 more');
    q.onEnemyKilled('cat'); q.onEnemyKilled('cat');
    q.onAbaHome();                                              // cannot be home before being rescued
    expect(q.state.abaHome).toBe(false);
    q.onTalkEnded('aba');
    expect(q.state.abaRescued).toBe(true);
    q.onTalkEnded('arok');
    expect(q.step).toBe(3);                                     // chief waits until Aba is home
  });

  it('the Spark is only taken in step 4, and the T-Rex appears when step 5 starts', () => {
    const { q, log } = setup();
    q.jumpTo(4);
    expect(log.trex).toBe(0);
    q.onSparkPicked(); q.onSparkPicked();
    expect(log.coins).toBe(40);
    expect(log.trex).toBe(1);
  });

  it('what people say follows the quest', () => {
    const { q } = setup();
    expect(q.dialogue('arok')).toBeNull();                     // intro comes from the data file
    q.onTalkEnded('arok');
    expect(q.dialogue('arok')![0]).toContain('0 of 3');
    q.jumpTo(5);
    expect(q.dialogue('arok')).toBeNull();                     // default: "A great T-Rex..."
    q.onEnemyKilled('trex');
    expect(q.dialogue('arok')![0]).toContain('campfire');
    q.lightFire();
    expect(q.dialogue('arok')!.join(' ')).toContain('letter A');
  });

  it('the log always says what to do next and shows where', () => {
    const { q } = setup();
    const seen: string[] = [];
    const next = () => { const o = q.objective(); seen.push(o.text); return o; };
    expect(next().target!.label).toBe('Chief Arok');
    q.onTalkEnded('arok');
    expect(next().target!.label).toBe('Fern Forest');
    q.jumpTo(3);
    expect(next().target).toMatchObject({ x: PLACES.aba.x, z: PLACES.aba.z });
    q.jumpTo(4);
    expect(next().target).toMatchObject({ x: PLACES.spark.x, z: PLACES.spark.z });
    q.jumpTo(5);
    expect(next().target).toMatchObject({ x: PLACES.arena.x, z: PLACES.arena.z });
    q.jumpTo(6);
    expect(next().target).toBeNull();
    expect(new Set(seen).size).toBe(seen.length);
  });

  it('every person already has text for each step the quest engine can reach', () => {
    for (const n of loadNpcs()) for (let s = 0; s <= 6; s++) expect(n.dialogueFor(s).lines.length).toBeGreaterThan(0);
  });
});

function trexSetup(heroX: number, heroZ: number) {
  const hero = new HeroBody(heroX, heroZ);
  const t = new Trex(ARENA.x, ARENA.z);
  const log = { summons: [] as string[], stomps: 0, roars: 0 };
  t.onSummon = (type) => log.summons.push(type);
  t.onStompHit = () => { log.stomps++; };
  t.onRoar = () => { log.roars++; };
  const run = (sec: number, hold: Partial<{ jump: boolean }> = {}) => {
    for (let i = 0; i < Math.round(sec * 60); i++) { hero.update(1 / 60, { forward: 0, right: 0, jump: !!hold.jump }, 0); t.update(1 / 60, hero, new Rng(1)); }
  };
  return { hero, t, log, run };
}

describe('T-Rex boss', () => {
  it('has 300 health, never respawns, and stays in the arena', () => {
    const { t, run } = trexSetup(ARENA.x + 20, ARENA.z);
    expect(t.maxHp).toBe(300);
    expect(t.respawns).toBe(false);
    run(5);
    expect(Math.hypot(t.x - ARENA.x, t.z - ARENA.z)).toBeLessThanOrEqual(ARENA.r - 4 + 0.01);
    t.takeDamage(9999);
    run(200);
    expect(t.dead).toBe(true);
  });
  it('bites for 15 after a 1.1 s wind-up (and you can step away from it)', () => {
    const { hero, t, run } = trexSetup(ARENA.x + 3, ARENA.z);
    t.x = ARENA.x; t.z = ARENA.z;
    (t as any).stompCd = 99; (t as any).atkCd = 0;
    run(0.6);
    expect(hero.hp).toBe(100);
    run(0.6);
    expect(hero.hp).toBe(85);
    // dodge: hero far away at impact
    const b = trexSetup(ARENA.x + 3.5, ARENA.z);
    (b.t as any).stompCd = 99; (b.t as any).atkCd = 0;
    b.run(0.3);
    expect(b.t.phase).toBe('windup');
    b.hero.teleport(ARENA.x + 20, ARENA.z);
    b.run(1.0);
    expect(b.hero.hp).toBe(100);
  });
  it('stomp: a 1.5 s warning, then 10 damage and 1 s stun to everyone on the ground within 8 m', () => {
    const { hero, t, log, run } = trexSetup(ARENA.x + 7, ARENA.z);
    (t as any).atkCd = 99; (t as any).stompCd = 0;
    run(0.5);
    expect(t.phase).toBe('stomp');          // the warning
    expect(hero.hp).toBe(100);
    run(1.2);
    expect(log.stomps).toBe(1);
    expect(hero.hp).toBe(100 - STOMP_DAMAGE);
    expect(hero.stunned).toBe(true);
    expect(STOMP_STUN).toBe(1); expect(STOMP_RADIUS).toBe(8); expect(STOMP_DAMAGE).toBe(10);
  });
  it('a stunned hero cannot walk', () => {
    const h = new HeroBody(80, 80);
    h.stun(1);
    for (let i = 0; i < 30; i++) h.update(1 / 60, { forward: 1, right: 0, jump: true }, 0);
    expect(h.x).toBeCloseTo(80); expect(h.z).toBeCloseTo(80);
    for (let i = 0; i < 60; i++) h.update(1 / 60, { forward: 1, right: 0, jump: false }, 0);
    expect(h.z).toBeLessThan(79);
  });
  it('jumping over the stomp avoids it', () => {
    const { hero, t, log, run } = trexSetup(ARENA.x + 20, ARENA.z);
    (t as any).atkCd = 99; (t as any).stompCd = 0;
    hero.teleport(ARENA.x + 7, ARENA.z);
    run(0.2);
    expect(t.phase).toBe('stomp');
    run(0.7);
    hero.vy = 9; hero.grounded = false; // jump: in the air for about 0.9 s, so it is up when the stomp lands at 1.5 s
    run(0.7);
    expect(log.stomps).toBe(1);
    expect(hero.hp).toBe(100);
  });
  it('roars once at half health and calls a raptor', () => {
    const { t, log, run } = trexSetup(ARENA.x + 12, ARENA.z);
    t.takeDamage(160);
    run(0.1);
    expect(t.phase).toBe('roar');
    expect(log.roars).toBe(1);
    run(2);
    expect(log.summons).toEqual(['raptor']);
    t.takeDamage(50); run(3);
    expect(log.roars).toBe(1);
    expect(log.summons.length).toBe(1);
  });
  it('can be stunned by Stone Smash, and heals when the hero is defeated', () => {
    const { t, run } = trexSetup(ARENA.x + 3, ARENA.z);
    t.stun(2);
    run(1.5);
    expect(t.phase).not.toBe('windup');
    t.takeDamage(200); t.resetFight();
    expect(t.hp).toBe(300); expect(t.roared).toBe(false);
  });
  it('is easier than the first version: slower than the hero, longer warnings, smaller hits', () => {
    const t = new Trex(0, 0);
    expect(t.cfg.speed).toBeLessThan(6);          // the hero (6 m/s) can always walk away
    expect(t.cfg.windup).toBeGreaterThanOrEqual(1);
    expect(t.cfg.damage).toBeLessThanOrEqual(15);
    expect(STOMP_DAMAGE).toBeLessThanOrEqual(10);
  });
  it('is an Enemy, so weapons and abilities work on it', () => {
    expect(new Trex(0, 0) instanceof Enemy).toBe(true);
  });
});

import { Weapons } from '../../src/combat/weapons';
import type { Target } from '../../src/combat/target';

/** The first-time player: only the starting club, no powers, never dodges. Walks up and swings. */
function clubOnlyFight() {
  const hero = new HeroBody(ARENA.x + 14, ARENA.z);
  const weapons = new Weapons();
  const t = new Trex(ARENA.x, ARENA.z);
  const foes: Enemy[] = [t];
  t.onSummon = (type, x, z) => { const r = new Enemy(type, x, z); r.respawns = false; foes.push(r); };
  const rng = new Rng(3);
  let time = 0, defeats = 0;
  while (time < 150 && !t.dead) {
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
    if (hero.hp <= 0) { defeats++; break; }
    time += 1 / 60;
  }
  return { won: t.dead, defeats, hp: Math.round(hero.hp), seconds: Math.round(time), roared: t.roared };
}

describe('how hard the T-Rex is for a first-time player (playtest 1: not easy enough)', () => {
  it('a player with only the starting club who never dodges can win, but it costs real health', () => {
    const r = clubOnlyFight();
    expect(r.won, JSON.stringify(r)).toBe(true);
    expect(r.defeats).toBe(0);
    expect(r.roared).toBe(true);
    expect(r.hp, JSON.stringify(r)).toBeGreaterThanOrEqual(25);   // wins with a safety margin
    expect(r.hp, JSON.stringify(r)).toBeLessThanOrEqual(90);      // still a boss: it hurts
  });
});
