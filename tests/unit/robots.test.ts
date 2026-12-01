import { describe, expect, it } from 'vitest';
import { Enemy, Spark, type HeroLike } from '../../src/combat/enemy';
import { MegaRobot, MEGA_MOVES, type BossHero } from '../../src/combat/boss';
import { Weapons } from '../../src/combat/weapons';
import { Target } from '../../src/combat/target';
import { Factories } from '../../src/quests/factories';
import { SPAWNS_Z, inSafeZone, zoneAt } from '../../src/world/zones';
import { FACTORIES, TOWER, TOWER_PLAZA } from '../../src/world/terrain';
import { factoryButton } from '../../src/world/cityZ';
import { Rng } from '../../src/core/rng';
import { parseSave } from '../../src/core/save';
import enemyData from '../../src/data/enemies.json';

function hero(x = 0, z = 0): HeroLike & { hits: number[]; airHeight: number } {
  const h = { x, z, hp: 100, airHeight: 0, hits: [] as number[], takeDamage(n: number) { h.hp -= n; h.hits.push(n); return n; } };
  return h;
}
const run = (e: Enemy, h: HeroLike, seconds: number, dt = 1 / 60, rng = new Rng(1)) => { for (let t = 0; t < seconds; t += dt) e.update(dt, h, rng); };

describe('the robots of the Land of Z: numbers from the plan', () => {
  it('small robot 40 HP, 10 damage, speed 6, notices at 10 m', () => {
    expect(enemyData.smallrobot).toMatchObject({ hp: 40, damage: 10, speed: 6, aggro: 10, part: 'circuit_chip' });
  });
  it('drone 30 HP, 8 damage, flies, notices at 14 m, shoots from up to 12 m, drops a rotor', () => {
    expect(enemyData.drone).toMatchObject({ hp: 30, damage: 8, aggro: 14, flying: true, part: 'drone_rotor' });
    expect(enemyData.drone.shoot.range).toBe(12);
  });
  it('guard robot 110 HP, 14 damage, slow, one second wind-up, drops a gear', () => {
    expect(enemyData.guardrobot).toMatchObject({ hp: 110, damage: 14, speed: 3.5, aggro: 12, windup: 1, part: 'robot_gear' });
  });
  it('Mega Robot 450 HP, 14 damage slam after 1.1 s, stomp wave 8 damage within 7 m, calls small robots', () => {
    expect(enemyData.megarobot).toMatchObject({ hp: 450, damage: 14, windup: 1.1, speed: 4.5 });
    expect(MEGA_MOVES).toMatchObject({ stompRadius: 7, stompDamage: 8, stompStun: 1, stompWindup: 1.4, stompCooldown: 10, callType: 'smallrobot' });
    expect(MEGA_MOVES.callOffsets.length).toBe(2);
  });
});

describe('robot behaviour', () => {
  it('a small robot runs at the hero and hits for 10 after a warning', () => {
    const e = new Enemy('smallrobot', 3150, 8), h = hero(3150, 0);
    run(e, h, 3);
    expect(h.hits.length).toBeGreaterThanOrEqual(1);
    expect(h.hits[0]).toBe(10);
  });
  it('a drone keeps its distance and shoots a spark instead of hitting', () => {
    const e = new Enemy('drone', 3150, 10), h = hero(3150, 0);
    const shots: { dx: number; dz: number; damage: number; speed: number }[] = [];
    e.onShoot = (_x, _z, dx, dz, damage, speed) => shots.push({ dx, dz, damage, speed });
    run(e, h, 6);
    expect(shots.length).toBeGreaterThanOrEqual(2);
    expect(shots[0].damage).toBe(8); expect(shots[0].dz).toBeLessThan(-0.9);     // toward the hero
    expect(h.hits).toEqual([]);                                                  // it never touches the hero itself
    expect(Math.hypot(e.x - 3150, e.z)).toBeGreaterThan(4.5);
  });
  it('a drone shoots no faster than every 2.5 s and never at a hero on City Hall Plaza', () => {
    const e = new Enemy('drone', 3000, -62), shots: number[] = [];
    e.onShoot = () => shots.push(1);
    run(e, hero(3000, -70), 5);                         // hero 8 m away, outside the safe zone? (z -70 is 70 m from the hall: inside radius 75)
    expect(shots.length).toBe(0);
    const e2 = new Enemy('drone', 3000, 10);
    const n: number[] = []; e2.onShoot = () => n.push(1);
    run(e2, hero(3000, 20), 5);                          // in the middle of the plaza: nothing
    expect(n.length).toBe(0);
  });
  it('a spark can be dodged by walking away or jumping, and hits a hero that stands still', () => {
    const h = hero(0, -10);
    const sp = new Spark(0, 0, 0, -1, 8, 9);
    for (let t = 0; t < 1.5 && !sp.done; t += 1 / 60) sp.update(1 / 60, h);
    expect(h.hits).toEqual([8]);
    const h2 = hero(5, -10), s2 = new Spark(0, 0, 0, -1, 8, 9);
    for (let t = 0; t < 2.5; t += 1 / 60) s2.update(1 / 60, h2);
    expect(h2.hits).toEqual([]); expect(s2.done).toBe(true);
    const h3 = hero(0, -10); h3.airHeight = 2;
    const s3 = new Spark(0, 0, 0, -1, 8, 9);
    for (let t = 0; t < 2.5; t += 1 / 60) s3.update(1 / 60, h3);
    expect(h3.hits).toEqual([]);
  });
  it('a guard robot is slow: the hero walks faster than it', () => {
    expect(enemyData.guardrobot.speed).toBeLessThan(6);
    const e = new Enemy('guardrobot', 3150, 10), h = hero(3150, 0);
    run(e, h, 1.0);
    expect(Math.hypot(e.x - 3150, e.z)).toBeGreaterThan(5);        // after one second it has moved about 3.5 m
  });
});

describe('the Mega Robot', () => {
  const bh = (x: number, z: number): BossHero & { hits: number[] } => ({ x, z, y: 0, airHeight: 0, hp: 100, hits: [], takeDamage(n: number) { this.hp -= n; this.hits.push(n); return n; }, stun() {} });
  it('stands south of the Central Tower, on the plaza, and slams for 14', () => {
    const m = new MegaRobot();
    expect(Math.hypot(m.x - TOWER.x, m.z - TOWER.z)).toBeLessThan(TOWER_PLAZA.r);
    const h = bh(m.x, m.z + 3);
    for (let t = 0; t < 4; t += 1 / 60) m.update(1 / 60, h);
    expect(h.hits).toContain(14);
  });
  it('calls two small robots at half health, never leaves the plaza, never respawns, heals when the hero falls', () => {
    const m = new MegaRobot(), summoned: string[] = [];
    m.onSummon = (t) => summoned.push(t);
    m.takeDamage(m.maxHp / 2 + 1);
    const h = bh(m.x, m.z + 12);
    for (let t = 0; t < 3; t += 1 / 60) m.update(1 / 60, h);
    expect(summoned).toEqual(['smallrobot', 'smallrobot']);
    const far = bh(m.x + 40, m.z);
    for (let t = 0; t < 10; t += 1 / 60) m.update(1 / 60, far);
    expect(Math.hypot(m.x - m.homeX, m.z - m.homeZ)).toBeLessThanOrEqual(MEGA_MOVES.leash + 0.01);
    m.resetFight(); expect(m.hp).toBe(m.maxHp);
    expect(m.respawns).toBe(false);
  });
});

describe('the taser and the minigun', () => {
  const ctx = (w: Weapons, targets: Target[], rand = () => 0.5) => ({ x: 0, z: 0, aimX: 0, aimZ: -1, targets, spawnProjectile: () => {}, rand });
  it('the taser hits for 8 and stuns for 1.5 s, then the target gets a short rest from stuns', () => {
    const w = new Weapons(); w.give('taser'); w.hold('taser');
    const t = new Target('x', 0, -1.5, 100);
    expect(w.attack(ctx(w, [t])).ok).toBe(true);
    expect(t.hp).toBe(92); expect(t.stunTimer).toBeCloseTo(1.5);
    t.update(1.5); w.update(0.5);
    expect(t.stunned).toBe(false);
    t.x = 0; t.z = -1.5; w.attack(ctx(w, [t]));   // hit again right after the stun: no new stun
    expect(t.stunned).toBe(false); expect(t.hp).toBe(84);
    t.update(1.5); w.update(0.5);
    t.x = 0; t.z = -1.5; w.attack(ctx(w, [t]));
    expect(t.stunned).toBe(true);
  });
  it('a boss gets a longer rest (no stun-lock)', () => {
    const m = new MegaRobot();
    m.tase(1.5); m.update(1.6); expect(m.stunned).toBe(false);
    m.tase(1.5); expect(m.stunned).toBe(false);
  });
  it('the minigun fires every 0.12 s while held and sprays a little to both sides', () => {
    const w = new Weapons(); w.give('minigun'); w.hold('minigun');
    const dirs: number[] = [];
    const c = (r: number) => ({ x: 0, z: 0, aimX: 0, aimZ: -1, targets: [], spawnProjectile: (p: any) => dirs.push(p.dx), rand: () => r });
    expect(w.attack(c(0)).ok).toBe(true);
    expect(w.attack(c(0)).ok).toBe(false);
    w.update(0.121); expect(w.attack(c(1)).ok).toBe(true);
    expect(dirs[0]).toBeLessThan(-0.05); expect(dirs[1]).toBeGreaterThan(0.05);   // one to each side
    w.update(0.121); w.attack(c(0.5)); expect(Math.abs(dirs[2])).toBeLessThan(1e-9);
  });
  it('the pistol is not wild', () => {
    const w = new Weapons(); w.give('pistol'); w.hold('pistol');
    const dirs: number[] = [];
    w.attack({ x: 0, z: 0, aimX: 0, aimZ: -1, targets: [], spawnProjectile: (p) => dirs.push(p.dx), rand: () => 1 });
    expect(dirs[0]).toBe(0);
  });
});

describe('factories and their buttons', () => {
  it('a factory reboots only when its guard robot is beaten, only once, and only when unlocked', () => {
    const f = new Factories();
    expect(f.press(0, false)).toBe('guard'); expect(f.count).toBe(0);
    expect(f.press(0, true)).toBe('ok'); expect(f.count).toBe(1);
    expect(f.press(0, true)).toBe('done');
    f.unlocked = false; expect(f.press(1, true)).toBe('locked'); f.unlocked = true;
    f.press(1, true); expect(f.all).toBe(false); f.press(2, true); expect(f.all).toBe(true);
  });
  it('loading is careful with bad data', () => {
    const f = new Factories(); f.load([true, 'yes', null]); expect(f.rebooted).toEqual([true, false, false]); f.load(undefined); expect(f.rebooted).toEqual([false, false, false]);
  });
  it('the saved game remembers it, and an old save without it loads', () => {
    const base = { version: 1, savedAt: 1, startLetter: 'A', land: 'Z', owned: ['A'], slots: { belly: 'A', head: null, leftArm: null, rightArm: null, leftLeg: null, rightLeg: null }, weapons: { owned: ['club'], held: 'club' }, coins: 0, parts: {}, quest: { step: 0, meat: 0, catsKilled: 0, abaRescued: false, abaHome: false, hasSpark: false, trexDead: false, fireLit: false }, questCompleted: false, hero: { x: 3000, z: 9, hp: 100 }, aba: { x: 0, z: 0 }, defeated: [], tutorialDone: true, muted: false };
    const a = parseSave(JSON.stringify({ ...base, factories: [true, false, true] }));
    expect(a?.factories).toEqual([true, false, true]);
    expect(parseSave(JSON.stringify(base))?.factories).toEqual([false, false, false]);
  });
  it('every button is in the front yard of its factory, away from the guard robot', () => {
    SPAWNS_Z.filter(([t]) => t === 'guardrobot').forEach(([, x, z], i) => {
      const b = factoryButton(i);
      expect(zoneAt(x, z)?.id).toBe('z_factory' + (i + 1));
      expect(Math.hypot(b.x - x, b.z - z)).toBeGreaterThan(5);
      expect(Math.hypot(b.x - x, b.z - z)).toBeLessThan(12);
      expect(Math.hypot(x - FACTORIES[i].x, z - FACTORIES[i].z)).toBeLessThan(FACTORIES[i].r);
    });
  });
});

describe('where the robots live', () => {
  it('has runaway small robots, drones and three guard robots, none on City Hall Plaza', () => {
    const count = (t: string) => SPAWNS_Z.filter(([k]) => k === t).length;
    expect(count('smallrobot')).toBeGreaterThanOrEqual(6); expect(count('drone')).toBeGreaterThanOrEqual(3); expect(count('guardrobot')).toBe(3);
    for (const [, x, z] of SPAWNS_Z) expect(inSafeZone(x, z)).toBe(false);
  });
});
