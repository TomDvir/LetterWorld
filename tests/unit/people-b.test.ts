import { describe, expect, it } from 'vitest';
import { loadAllNpcs, loadNpcsB, nearestTalkable, TALK_RADIUS } from '../../src/npc/npc';
import { GEAR, SELL_PRICES, SHOPS, Shop, damageTakenFactor } from '../../src/shop/shop';
import { Weapons, weaponInfo } from '../../src/combat/weapons';
import { inSafeZone, zoneAt } from '../../src/world/zones';
import { CHIEF_HALL, MARKET, roadDistanceB } from '../../src/world/placesB';
import { FORGE } from '../../src/world/terrain';
import { landAt } from '../../src/world/lands';

const people = loadNpcsB().filter((n) => n.id !== 'bertha');   // Bertha gives the extra story (sidequest.test.ts)
const wallet = (coins = 0) => ({ coins, parts: {} as Record<string, number>, weapons: new Weapons(), gear: new Set<string>() });

describe('the people of the Land of B', () => {
  it('has ten people, all the letter B, all names start with B, all inside the Land of B', () => {
    expect(people.length).toBe(10);
    for (const p of people) { expect(p.letter).toBe('B'); expect(p.name.replace('Chief ', '')[0]).toBe('B'); expect(p.land).toBe('B'); expect(landAt(p.x, p.z)).toBe('B'); }
    expect(new Set(people.map((p) => p.id)).size).toBe(10);
    expect(loadAllNpcs().length).toBe(106);
  });
  it('has the four main people with the right jobs and six villagers', () => {
    const by = (id: string) => people.find((p) => p.id === id)!;
    expect(by('bran').role).toBe('ruler'); expect(by('brea').role).toBe('shop'); expect(by('brokk').role).toBe('smith'); expect(by('bibi').role).toBe('child');
    expect(people.filter((p) => p.role === 'villager').length).toBe(6);
  });
  it('says something for every quest step; Bran has a different thing to say at each step; Brokk gives the lesson', () => {
    for (const p of people) for (let s = 0; s <= 6; s++) expect(p.dialogueFor(s).lines.length, p.id + s).toBeGreaterThan(0);
    const bran = people.find((p) => p.id === 'bran')!;
    expect(new Set([0, 2, 3, 4, 5, 6].map((s) => bran.dialogueFor(s).lines[0])).size).toBe(6);
    expect(people.find((p) => p.id === 'brokk')!.dialogueFor(0).lines.join(' ')).toContain('W A S D');
    for (const p of people.filter((q) => q.role === 'villager' || q.role === 'child')) expect(p.dialogues[0].lines.length).toBeGreaterThanOrEqual(2);
  });
  it('stand in the village, on a road or in the farms and woods, and the main people are in the safe zone', () => {
    for (const p of people) expect(zoneAt(p.x, p.z)).not.toBeNull();
    for (const id of ['bran', 'brea', 'bibi', 'bela', 'boris', 'bo']) { const p = people.find((q) => q.id === id)!; expect(inSafeZone(p.x, p.z), id).toBe(true); }
    const brokk = people.find((p) => p.id === 'brokk')!, bran = people.find((p) => p.id === 'bran')!, brea = people.find((p) => p.id === 'brea')!;
    expect(Math.hypot(brokk.x - FORGE.x, brokk.z - FORGE.z)).toBeLessThan(14);
    expect(Math.hypot(bran.x - CHIEF_HALL.x, bran.z - CHIEF_HALL.z)).toBeLessThan(14);
    expect(Math.hypot(brea.x - MARKET.x, brea.z - MARKET.z)).toBeLessThan(10);
    expect(nearestTalkable(people, brea.x + 1, brea.z)?.id).toBe('brea');
    expect(nearestTalkable(people, brea.x + TALK_RADIUS + 30, brea.z + 30)).toBeNull();
    expect(brea.dialogueFor(0).shop).toBe(true);
    expect(roadDistanceB(people.find((p) => p.id === 'bronwen')!.x, 6)).toBeLessThan(10);
  });
});

describe("Brea's market", () => {
  it('sells the bronze sword, spear, hunting bow and the bronze shield at the planned prices', () => {
    expect(SHOPS.B.weapons).toEqual(['bronze_sword', 'bronze_spear', 'hunting_bow']); expect(SHOPS.B.gear).toEqual(['bronze_shield']);
    expect(weaponInfo('bronze_sword')).toMatchObject({ price: 30, damage: 16, reach: 2.4, swing: 0.45, kind: 'melee' });
    expect(weaponInfo('bronze_spear')).toMatchObject({ price: 45, damage: 18, reach: 3.8, swing: 0.55, kind: 'melee' });
    expect(weaponInfo('hunting_bow')).toMatchObject({ price: 60, damage: 11, range: 32, swing: 0.65, kind: 'ranged' });
    expect(GEAR.bronze_shield.price).toBe(70);
  });
  it('buys bear claws for 6, sells things only once each, and refuses the other lands\' goods', () => {
    expect(SELL_PRICES.bear_claw).toBe(6);
    const w = wallet(0); w.parts = { bear_claw: 3 };
    const shop = new Shop(w, () => {}, 'B');
    expect(shop.sell('bear_claw', 3)).toBe('ok'); expect(w.coins).toBe(18);
    w.coins = 100;
    expect(shop.buy('bronze_sword')).toBe('ok'); expect(w.coins).toBe(70); expect(shop.buy('bronze_sword')).toBe('owned');
    expect(shop.buy('pistol')).toBe('unknown'); expect(shop.buy('gladius')).toBe('unknown');
  });
  it('the shield takes 20% off and stacks with the other armour', () => {
    const w = wallet(500), shop = new Shop(w, () => {}, 'B');
    expect(shop.buy('bronze_shield')).toBe('ok'); expect(shop.buy('bronze_shield')).toBe('owned');
    expect(damageTakenFactor(w.gear)).toBeCloseTo(0.8);
    expect(damageTakenFactor([...w.gear, 'shield', 'vest'])).toBeCloseTo(0.8 * 0.75 * 0.7);
  });
  it('the hunting bow shoots like the other bows', () => {
    const wp = new Weapons(); wp.give('hunting_bow'); wp.hold('hunting_bow');
    const shots: unknown[] = [];
    expect(wp.attack({ x: 0, z: 0, aimX: 0, aimZ: -1, targets: [], spawnProjectile: (p) => shots.push(p) }).ok).toBe(true);
    expect(shots.length).toBe(1);
  });
});
