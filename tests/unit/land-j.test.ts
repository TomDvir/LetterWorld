import { describe, expect, it } from 'vitest';
import { LAND_J_CENTER, LAND_LOOK, LAND_WAKE, landAt } from '../../src/world/lands';
import { BAMBOO_J, CASTLE_J, CHERRY_J, DOJO_J, GATE_J, LAND_J_RADIUS, PADDY_J, PORTAL_J, TEMPLE_J, VILLAGE_J, heightJ } from '../../src/world/landJ';
import { clampToWorld, heightAt } from '../../src/world/terrain';
import { SPAWNS_J, ZONES, inSafeZone, zoneAt } from '../../src/world/zones';
import { SIDE } from '../../src/world/sidePlaces';
import { SIDE_QUESTS } from '../../src/quests/sideQuestDefs';
import { loadAllNpcs, loadNpcsJ } from '../../src/npc/npc';
import { enemyLookFor } from '../../src/gfx/outfits';
import { Shogun } from '../../src/combat/boss';
import { Equipment } from '../../src/hero/equipment';
import { HeroBody } from '../../src/hero/heroBody';
import { Target } from '../../src/combat/target';
import { AbilityManager, type FxEvent } from '../../src/abilities/abilities';
import { SHOPS, GEAR } from '../../src/shop/shop';
import { weaponInfo } from '../../src/combat/weapons';
import { LAND_MUSIC } from '../../src/audio/music';

const inJ = (p: { x: number; z: number }) => landAt(p.x, p.z) === 'J' && Math.hypot(p.x - LAND_J_CENTER.x, p.z - LAND_J_CENTER.z) < LAND_J_RADIUS;

describe('the Land of J (Japan long ago)', () => {
  it('sits north of the Land of C, with its own look and wake-up spot', () => {
    expect(landAt(LAND_J_CENTER.x, LAND_J_CENTER.z)).toBe('J');
    expect(landAt(0, 3000)).toBe('I');                             // the Land of I is untouched
    expect(LAND_LOOK.J.name).toBe('Land of J');
    expect(landAt(LAND_WAKE.J.x, LAND_WAKE.J.z)).toBe('J');
    expect(Math.hypot(LAND_WAKE.J.x - VILLAGE_J.x, LAND_WAKE.J.z - VILLAGE_J.z)).toBeLessThan(VILLAGE_J.r + 25);
  });
  it('has its places inside the land and walkable, flat where houses stand', () => {
    for (const p of [VILLAGE_J, DOJO_J, PADDY_J, TEMPLE_J, BAMBOO_J, CHERRY_J, GATE_J, CASTLE_J, PORTAL_J as any]) { expect(inJ(p)).toBe(true); expect(Number.isFinite(heightAt(p.x, p.z))).toBe(true); }
    for (const p of [VILLAGE_J, DOJO_J, PADDY_J]) expect(Math.abs(heightJ(p.x, p.z))).toBeLessThan(0.4);
    expect(heightJ(TEMPLE_J.x, TEMPLE_J.z)).toBeGreaterThan(10);
    expect(heightJ(CASTLE_J.x, CASTLE_J.z)).toBeGreaterThan(3);
    expect(clampToWorld(LAND_J_CENTER.x + 900, LAND_J_CENTER.z)).not.toEqual([LAND_J_CENTER.x + 900, LAND_J_CENTER.z]);
  });
  it('the village is safe, the castle gate is not, and every place has a name', () => {
    expect(inSafeZone(VILLAGE_J.x, VILLAGE_J.z)).toBe(true);
    expect(inSafeZone(GATE_J.x, GATE_J.z)).toBe(false);
    expect(zoneAt(CASTLE_J.x, CASTLE_J.z)?.name).toBe("Shogun's Castle");
    expect(ZONES.filter((z) => z.id.startsWith('j_')).length).toBe(8);
  });
  it('samurai, ronin, ninjas and crows live outside the safe village', () => {
    expect(SPAWNS_J.length).toBeGreaterThan(30);
    for (const [t, x, z] of SPAWNS_J) { expect(inJ({ x, z })).toBe(true); expect(inSafeZone(x, z), t).toBe(false); }
    const n = (t: string) => SPAWNS_J.filter(([k]) => k === t).length;
    expect(n('samurai')).toBeGreaterThan(12); expect(n('ronin')).toBeGreaterThanOrEqual(5); expect(n('ninja')).toBeGreaterThanOrEqual(4); expect(n('crow')).toBeGreaterThanOrEqual(4);
  });
  it('has eight people, all the letter J, all names start with J, one shop', () => {
    const people = loadNpcsJ();
    expect(people.length).toBe(8);
    for (const n of people) { expect(n.land, n.name).toBe('J'); expect(n.letter, n.name).toBe('J'); expect(n.name[0], n.name).toBe('J'); }
    const ids = loadAllNpcs().map((n) => n.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(people.filter((n) => n.role === 'shop').map((n) => n.id)).toEqual(['jun']);
  });
  it("Jun's shop sells her own things", () => {
    expect(SHOPS.J.title).toBe("Jun's shop");
    for (const w of SHOPS.J.weapons) expect(weaponInfo(w as any).price).toBeLessThan(999);
    for (const g of SHOPS.J.gear) expect(GEAR[g].damageTaken).toBeLessThan(1);
  });
});

describe('the stories of the Land of J', () => {
  const quests = SIDE_QUESTS.filter((d) => d.land === 'J');
  it('six stories: the Shogun\'s Gate is long, gives the letter J and ends with the Shogun', () => {
    expect(quests.map((d) => d.id)).toEqual(['shogun', 'j_tea', 'j_dojo', 'j_pots', 'j_lamps', 'j_kite']);
    const main = quests[0];
    expect(main.steps.length).toBe(7);
    expect(main.steps[main.steps.length - 1]).toMatchObject({ kind: 'boss', type: 'shogun' });
    expect(main.reward.letter).toBe('J');
    for (const d of quests) for (const s of d.steps) for (const p of s.points ?? []) expect(inJ(p), d.id).toBe(true);
    for (const d of quests.slice(1)) expect(d.reward.letter).toBeUndefined();
    for (const d of quests) expect(weaponInfo(d.reward.weapon as any).name.length).toBeGreaterThan(0);
  });
  it('the places of the stories are inside the land', () => {
    for (const k of ['jiro', 'junko', 'jubei', 'jin', 'jiko', 'jade', 'gateFlag', 'castle', 'jVillageGuard', 'templeGuard']) expect(inJ((SIDE as any)[k]), k).toBe(true);
  });
});

describe('the enemies and the boss of the Land of J', () => {
  it('samurai, ronin and ninjas are letters in costume, the Shogun is big', () => {
    expect(enemyLookFor('samurai')?.char).toBe('J'); expect(enemyLookFor('ronin')?.scale).toBeGreaterThan(1); expect(enemyLookFor('ninja')?.char).toBe('J');
    expect(enemyLookFor('shogun')?.scale).toBeGreaterThan(1.5);
  });
  it('Shogun Jakuro waits at his castle', () => {
    const b = new Shogun();
    expect(b.type).toBe('shogun'); expect(b.hp).toBe(1000);
    expect(Math.hypot(b.x - CASTLE_J.x, b.z - CASTLE_J.z)).toBeLessThan(20);
  });
});

describe('the letter J: Shuriken Storm and the koto tune', () => {
  it('a fan of stars ahead: things in the fan are hurt and stunned, things behind or far away are not', () => {
    const eq = new Equipment('J'), hero = new HeroBody(0, 0), targets: Target[] = [], events: FxEvent[] = [];
    const mgr = new AbilityManager(eq, { hero, targets: () => targets, fx: (e) => events.push(e) });
    const ahead = new Target('dummy', 0, -10, 200), side = new Target('dummy', 10, -10, 200), behind = new Target('dummy', 0, 10, 200), far = new Target('dummy', 0, -40, 200);
    targets.push(ahead, side, behind, far);
    expect(mgr.use('belly').ok).toBe(true);
    expect(ahead.hp).toBe(170); expect(behind.hp).toBe(200); expect(far.hp).toBe(200); expect(side.hp).toBe(200);
    expect(ahead.stunned).toBe(true);
    expect(events.some((e) => e.type === 'shuriken')).toBe(true);
    expect(mgr.use('belly')).toMatchObject({ ok: false, reason: 'cooldown' });
  });
  it('the land has its own calm tune', () => {
    expect(LAND_MUSIC.J.bpm).toBeLessThan(90); expect(LAND_MUSIC.J.pluck).toBe(true);
  });
});
