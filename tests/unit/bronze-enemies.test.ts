import { describe, expect, it } from 'vitest';
import { Enemy, type HeroLike } from '../../src/combat/enemy';
import { BanditKing, KING_MOVES, type BossHero } from '../../src/combat/boss';
import { SPAWNS_B, inSafeZone, zoneAt } from '../../src/world/zones';
import { BEAR_WOODS, FARMS, HILLFORT } from '../../src/world/terrain';
import { Rng } from '../../src/core/rng';
import enemyData from '../../src/data/enemies.json';

function hero(x: number, z: number): HeroLike & { hits: number[]; airHeight: number } {
  const h = { x, z, hp: 100, airHeight: 0, hits: [] as number[], takeDamage(n: number) { h.hp -= n; h.hits.push(n); return n; } };
  return h;
}
const run = (e: Enemy, h: HeroLike, seconds: number, dt = 1 / 60) => { const rng = new Rng(1); for (let t = 0; t < seconds; t += dt) e.update(dt, h, rng); };
const far = (x: number, z: number) => ({ x, z });   // a spot out in the Land of B, outside the safe zone

describe('the bears, thieves and the Bandit King: numbers from the plan', () => {
  it('bear 70 HP, 12 damage, speed 5, notices at 9 m, drops a claw', () => {
    expect(enemyData.bear).toMatchObject({ hp: 70, damage: 12, speed: 5, aggro: 9, windup: 0.7, part: 'bear_claw' });
  });
  it('thief 55 HP, 10 damage, speed 5.5, notices at 10 m', () => {
    expect(enemyData.thief).toMatchObject({ hp: 55, damage: 10, speed: 5.5, aggro: 10 });
  });
  it('Bandit King 420 HP, 13 damage club slam after 1.2 s, smash 8 damage within 6.5 m after 1.3 s every 9 s, calls two thieves', () => {
    expect(enemyData.banditking).toMatchObject({ hp: 420, damage: 13, windup: 1.2, speed: 4.8 });
    expect(KING_MOVES).toMatchObject({ stompRadius: 6.5, stompDamage: 8, stompStun: 1, stompWindup: 1.3, stompCooldown: 9, callType: 'thief' });
    expect(KING_MOVES.callOffsets.length).toBe(2);
  });
});

describe('how they fight', () => {
  const spot = far(BEAR_WOODS.x, BEAR_WOODS.z);
  it('a bear runs at the hero and hits for 12 after a warning', () => {
    const e = new Enemy('bear', spot.x, spot.z + 8), h = hero(spot.x, spot.z);
    run(e, h, 3);
    expect(h.hits[0]).toBe(12);
  });
  it('a thief hits for 10; the hero outruns a bear', () => {
    const e = new Enemy('thief', spot.x, spot.z + 7), h = hero(spot.x, spot.z);
    run(e, h, 3);
    expect(h.hits[0]).toBe(10);
    expect(enemyData.bear.speed).toBeLessThan(6);
  });
  const bh = (x: number, z: number): BossHero & { hits: number[] } => ({ x, z, y: 0, airHeight: 0, hp: 100, hits: [], takeDamage(n: number) { this.hp -= n; this.hits.push(n); return n; }, stun() {} });
  it('the Bandit King stands on the top of the Hillfort and slams for 13', () => {
    const k = new BanditKing();
    expect(Math.hypot(k.x - HILLFORT.x, k.z - HILLFORT.z)).toBeLessThan(2);
    const h = bh(k.x, k.z + 3);
    for (let t = 0; t < 4; t += 1 / 60) k.update(1 / 60, h);
    expect(h.hits).toContain(13);
  });
  it('calls two thieves at half health, stays on the hilltop, never respawns, heals when the hero falls, cannot be stun-locked', () => {
    const k = new BanditKing(), summoned: string[] = [];
    k.onSummon = (t) => summoned.push(t);
    k.takeDamage(k.maxHp / 2 + 1);
    const h = bh(k.x, k.z + 10);
    for (let t = 0; t < 3; t += 1 / 60) k.update(1 / 60, h);
    expect(summoned).toEqual(['thief', 'thief']);
    const away = bh(k.x + 40, k.z);
    for (let t = 0; t < 10; t += 1 / 60) k.update(1 / 60, away);
    expect(Math.hypot(k.x - k.homeX, k.z - k.homeZ)).toBeLessThanOrEqual(KING_MOVES.leash + 0.01);
    k.resetFight(); expect(k.hp).toBe(k.maxHp); expect(k.respawns).toBe(false);
    k.tase(1.5); k.update(1.6); k.tase(1.5); expect(k.stunned).toBe(false);
  });
});

describe('where they live', () => {
  it('bears in the woods, boars on the farms, thieves in the hillfort; none in the village', () => {
    const count = (t: string) => SPAWNS_B.filter(([k]) => k === t).length;
    expect(count('bear')).toBeGreaterThanOrEqual(6); expect(count('boar')).toBeGreaterThanOrEqual(4); expect(count('thief')).toBeGreaterThanOrEqual(6);
    for (const [, x, z] of SPAWNS_B) { expect(inSafeZone(x, z)).toBe(false); expect(zoneAt(x, z)).not.toBeNull(); }
    const inFort = SPAWNS_B.filter(([t, x, z]) => t === 'thief' && Math.hypot(x - HILLFORT.x, z - HILLFORT.z) < 22);
    expect(inFort.length).toBeGreaterThanOrEqual(4);
    expect(SPAWNS_B.filter(([t, x, z]) => t === 'bear' && Math.hypot(x - BEAR_WOODS.x, z - BEAR_WOODS.z) < BEAR_WOODS.r).length).toBeGreaterThanOrEqual(6);
    expect(SPAWNS_B.filter(([t, x, z]) => t === 'boar' && Math.hypot(x - FARMS.x, z - FARMS.z) < FARMS.r).length).toBeGreaterThanOrEqual(4);
  });
});
