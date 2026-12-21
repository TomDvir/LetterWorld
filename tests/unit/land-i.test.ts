import { describe, expect, it } from 'vitest';
import { LAND_I_CENTER, LAND_LOOK, LAND_WAKE, landAt } from '../../src/world/lands';
import { AIRFIELD_I, BUNKER_I, CAMP_I, FRONT_I, HILL_I, LAND_I_RADIUS, NO_MANS_LAND_I, PORTAL_I, TANK_PARK_I, TRENCHES_I, TRENCH_DEPTH, VILLAGE_I, heightI, trenchDistance } from '../../src/world/landI';
import { clampToWorld, heightAt } from '../../src/world/terrain';
import { SPAWNS_I, ZONES, inSafeZone, zoneAt } from '../../src/world/zones';
import { SIDE } from '../../src/world/sidePlaces';
import { SIDE_QUESTS } from '../../src/quests/sideQuestDefs';
import { loadAllNpcs, loadNpcsI } from '../../src/npc/npc';
import { enemyLookFor } from '../../src/gfx/outfits';
import { Baron } from '../../src/combat/boss';
import { Equipment } from '../../src/hero/equipment';
import { HeroBody } from '../../src/hero/heroBody';
import { Target } from '../../src/combat/target';
import { AbilityManager, type FxEvent } from '../../src/abilities/abilities';
import { SHOPS, GEAR } from '../../src/shop/shop';
import { weaponInfo } from '../../src/combat/weapons';
import { LAND_MUSIC } from '../../src/audio/music';

const inI = (p: { x: number; z: number }) => landAt(p.x, p.z) === 'I' && Math.hypot(p.x - LAND_I_CENTER.x, p.z - LAND_I_CENTER.z) < LAND_I_RADIUS;

describe('the Land of I (the First World War)', () => {
  it('replaces the Sky Realm: far north of the Land of A, with its own look and wake-up spot', () => {
    expect(landAt(LAND_I_CENTER.x, LAND_I_CENTER.z)).toBe('I');
    expect(LAND_LOOK.I.name).toBe('Land of I');
    expect(Object.keys(LAND_LOOK)).not.toContain('?');
    expect(landAt(LAND_WAKE.I.x, LAND_WAKE.I.z)).toBe('I');
    expect(Math.hypot(LAND_WAKE.I.x - CAMP_I.x, LAND_WAKE.I.z - CAMP_I.z)).toBeLessThan(CAMP_I.r);
  });
  it('has its places inside the land and the ground is walkable there', () => {
    for (const p of [CAMP_I, AIRFIELD_I, TANK_PARK_I, HILL_I, VILLAGE_I, NO_MANS_LAND_I, FRONT_I, BUNKER_I, PORTAL_I as any]) { expect(inI(p)).toBe(true); expect(Number.isFinite(heightAt(p.x, p.z))).toBe(true); }
    for (const p of [CAMP_I, AIRFIELD_I, TANK_PARK_I]) expect(Math.abs(heightI(p.x, p.z))).toBeLessThan(0.4);   // flat to build on
    expect(heightI(HILL_I.x, HILL_I.z)).toBeGreaterThan(10);
    expect(heightI(BUNKER_I.x, BUNKER_I.z)).toBeGreaterThan(3);
  });
  it('has two trenches you can walk down into', () => {
    expect(TRENCHES_I.length).toBe(2);
    const p = TRENCHES_I[1][2];
    expect(trenchDistance(p.x, p.z)).toBeLessThan(0.01);
    expect(heightI(p.x, p.z)).toBeLessThan(-TRENCH_DEPTH * 0.7);
    expect(heightI(p.x, p.z + 12)).toBeGreaterThan(heightI(p.x, p.z) + 1.5);
    expect(clampToWorld(LAND_I_CENTER.x + 900, LAND_I_CENTER.z)).not.toEqual([LAND_I_CENTER.x + 900, LAND_I_CENTER.z]);   // the edge of the land is a wall
  });
  it('the camp is a safe place, the front is not, and every place has a name', () => {
    expect(inSafeZone(CAMP_I.x, CAMP_I.z)).toBe(true);
    expect(inSafeZone(FRONT_I.x, FRONT_I.z)).toBe(false);
    expect(inSafeZone(BUNKER_I.x, BUNKER_I.z)).toBe(false);
    expect(zoneAt(BUNKER_I.x, BUNKER_I.z)?.name).toBe("Baron's Bunker");
    expect(zoneAt(CAMP_I.x, CAMP_I.z)?.name).toBe('Camp Ivor');
    expect(ZONES.filter((z) => z.id.startsWith('i_')).length).toBe(8);
  });
  it('troopers, shock troopers, hounds and ravens live outside the safe camp', () => {
    expect(SPAWNS_I.length).toBeGreaterThan(30);
    for (const [t, x, z] of SPAWNS_I) { expect(inI({ x, z })).toBe(true); expect(inSafeZone(x, z), t).toBe(false); }
    const n = (t: string) => SPAWNS_I.filter(([k]) => k === t).length;
    expect(n('trooper')).toBeGreaterThan(15); expect(n('shocktrooper')).toBeGreaterThanOrEqual(5); expect(n('hound')).toBeGreaterThanOrEqual(4); expect(n('crow')).toBeGreaterThanOrEqual(4);
  });
  it('has nine people, all the letter I, all names start with I, all inside the camp area or by their work', () => {
    const people = loadNpcsI();
    expect(people.length).toBe(9);
    for (const n of people) { expect(n.land, n.name).toBe('I'); expect(n.letter, n.name).toBe('I'); expect(n.name[0], n.name).toBe('I'); }
    const ids = loadAllNpcs().map((n) => n.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(people.filter((n) => n.role === 'shop').map((n) => n.id)).toEqual(['ike']);
  });
  it('Ike sells his own things: shop W', () => {
    expect(SHOPS.WW.title).toBe("Ike's supply store");
    for (const w of SHOPS.WW.weapons) expect(weaponInfo(w as any).price).toBeLessThan(999);
    for (const g of SHOPS.WW.gear.filter((x) => x !== 'tank')) expect(GEAR[g].damageTaken).toBeLessThan(1);
    expect(SHOPS.WW.gear).toContain('tank');
  });
});

describe('the stories of the Land of I', () => {
  const quests = SIDE_QUESTS.filter((d) => d.land === 'I');
  it('six stories: the Great Push is long, gives the letter I and ends with the Baron', () => {
    expect(quests.map((d) => d.id)).toEqual(['war', 'i_nurse', 'i_pilot', 'i_tank', 'i_cook', 'i_lookout']);
    const war = quests[0];
    expect(war.steps.length).toBe(7);
    expect(war.steps[war.steps.length - 1]).toMatchObject({ kind: 'boss', type: 'baron' });
    expect(war.reward.letter).toBe('I');
    expect(war.steps.reduce((a, s) => a + s.coins, 0)).toBeGreaterThanOrEqual(295);
    for (const d of quests) for (const s of d.steps) for (const p of s.points ?? []) expect(inI(p), d.id).toBe(true);
    for (const d of quests.slice(1)) expect(d.reward.letter).toBeUndefined();
  });
  it('the places of the stories are inside the land', () => {
    for (const k of ['ivor', 'ida', 'ingrid', 'igor', 'ike', 'ian', 'frontFlag', 'bunker', 'campGuard', 'hillGuard']) expect(inI((SIDE as any)[k]), k).toBe(true);
  });
});

describe('the enemies and the boss of the Land of I', () => {
  it('troopers and shock troopers are letters in uniform, the Baron is big', () => {
    expect(enemyLookFor('trooper')?.char).toBe('I'); expect(enemyLookFor('shocktrooper')?.scale).toBeGreaterThan(1);
    expect(enemyLookFor('baron')?.scale).toBeGreaterThan(1.5);
  });
  it('Baron Ironwing waits in his bunker', () => {
    const b = new Baron();
    expect(b.type).toBe('baron'); expect(b.hp).toBe(950);
    expect(Math.hypot(b.x - BUNKER_I.x, b.z - BUNKER_I.z)).toBeLessThan(20);
  });
});

describe('the letter I: Barrage and the war march', () => {
  it('shells fall on a circle ahead: everything inside is hurt and stunned, the rest is not', () => {
    const eq = new Equipment('I'), hero = new HeroBody(0, 0), targets: Target[] = [], events: FxEvent[] = [];
    const mgr = new AbilityManager(eq, { hero, targets: () => targets, fx: (e) => events.push(e) });
    const near = new Target('dummy', 0, -9, 200), edge = new Target('dummy', 8, -9, 200), behind = new Target('dummy', 0, 12, 200), far = new Target('dummy', 0, -40, 200);
    targets.push(near, edge, behind, far);
    expect(mgr.use('belly').ok).toBe(true);
    expect(near.hp).toBe(166); expect(edge.hp).toBe(166); expect(behind.hp).toBe(200); expect(far.hp).toBe(200);
    expect(near.stunned).toBe(true);
    expect(events.some((e) => e.type === 'barrage')).toBe(true);
    expect(mgr.use('belly')).toMatchObject({ ok: false, reason: 'cooldown' });
  });
  it('the land has its own slow minor march', () => {
    expect(LAND_MUSIC.I.bpm).toBeLessThan(90); expect(LAND_MUSIC.I.drums).toBe('march');
  });
});
