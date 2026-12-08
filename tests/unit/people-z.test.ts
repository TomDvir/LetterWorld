import { describe, expect, it } from 'vitest';
import { loadAllNpcs, loadNpcsZ, nearestTalkable, TALK_RADIUS } from '../../src/npc/npc';
import { GEAR, SELL_PRICES, SHOPS, Shop, damageTakenFactor } from '../../src/shop/shop';
import { Weapons, weaponInfo } from '../../src/combat/weapons';
import { inSafeZone, zoneAt } from '../../src/world/zones';
import { cityBlocks, SIDEWALK, Z_MART, ROBOT_LAB } from '../../src/world/cityZ';
import { landAt } from '../../src/world/lands';

const people = loadNpcsZ().filter((n) => n.id !== 'zelda');   // Zelda gives the extra story (sidequest.test.ts)
const wallet = (coins = 0) => ({ coins, parts: {} as Record<string, number>, weapons: new Weapons(), gear: new Set<string>() });

describe('the people of the Land of Z', () => {
  it('has ten people, all the letter Z, all names start with Z, all inside the Land of Z', () => {
    expect(people.length).toBe(10);
    for (const p of people) { expect(p.letter).toBe('Z'); expect(p.name.replace('Mayor ', '')[0]).toBe('Z'); expect(p.land).toBe('Z'); expect(landAt(p.x, p.z)).toBe('Z'); }
    expect(new Set(people.map((p) => p.id)).size).toBe(10);
    expect(loadAllNpcs().length).toBe(106);
  });
  it('has the four main people with the right jobs', () => {
    const by = (id: string) => people.find((p) => p.id === id)!;
    expect(by('zed').role).toBe('ruler'); expect(by('zara').role).toBe('shop'); expect(by('zack').role).toBe('engineer'); expect(by('zoe').role).toBe('child');
    expect(people.filter((p) => p.role === 'villager').length).toBe(6);
  });
  it('says something for every quest step, and every villager has at least 2 lines', () => {
    for (const p of people) {
      for (let step = 0; step <= 6; step++) expect(p.dialogueFor(step).lines.length, p.id + step).toBeGreaterThan(0);
      if (p.role === 'villager' || p.role === 'child') expect(p.dialogues[0].lines.length).toBeGreaterThanOrEqual(2);
    }
    const zed = people.find((p) => p.id === 'zed')!;
    expect(new Set([0, 2, 3, 4, 5, 6].map((s) => zed.dialogueFor(s).lines[0])).size).toBe(6);   // a different thing to say at each step
    expect(people.find((p) => p.id === 'zack')!.dialogueFor(0).lines.join(' ')).toContain('W A S D');   // Zack gives the lesson
  });
  it('stands on the plaza, in the street, the park or the station: never inside a skyscraper', () => {
    const blocks = cityBlocks();
    for (const p of people) {
      for (const b of blocks) expect(Math.max(Math.abs(b.x - p.x), Math.abs(b.z - p.z)), p.id).toBeGreaterThan(SIDEWALK / 2);
      expect(zoneAt(p.x, p.z)).not.toBeNull();
    }
    for (const id of ['zed', 'zara', 'zack', 'zoe', 'zorba']) { const p = people.find((q) => q.id === id)!; expect(inSafeZone(p.x, p.z), id).toBe(true); }
  });
  it('Zara stands at the Z-Mart and Zack at the Robot Lab, and you can talk to the nearest one', () => {
    const zara = people.find((p) => p.id === 'zara')!, zack = people.find((p) => p.id === 'zack')!;
    expect(Math.hypot(zara.x - Z_MART.x, zara.z - Z_MART.z)).toBeLessThan(15);
    expect(Math.hypot(zack.x - ROBOT_LAB.x, zack.z - ROBOT_LAB.z)).toBeLessThan(15);
    expect(nearestTalkable(people, zara.x + 1, zara.z)?.id).toBe('zara');
    expect(nearestTalkable(people, zara.x + TALK_RADIUS + 20, zara.z + 20)).toBeNull();
    expect(zara.dialogueFor(0).shop).toBe(true);
  });
});

describe("Zara's Z-Mart", () => {
  it('sells the pistol, taser and minigun and the modern vest, at the planned prices', () => {
    expect(SHOPS.Z.weapons).toEqual(['pistol', 'taser', 'minigun']);
    expect(SHOPS.Z.gear).toEqual(['vest']);
    expect(weaponInfo('pistol')).toMatchObject({ price: 80, damage: 12, range: 35, swing: 0.4, kind: 'ranged' });
    expect(weaponInfo('taser')).toMatchObject({ price: 100, damage: 8, reach: 2.2, swing: 0.5, kind: 'melee' });
    expect(weaponInfo('minigun')).toMatchObject({ price: 200, damage: 5, range: 28, swing: 0.12, kind: 'ranged' });
    expect(GEAR.vest.price).toBe(150);
  });
  it('buys robot parts at 6, 4 and 5 coins', () => {
    expect(SELL_PRICES.circuit_chip).toBe(6); expect(SELL_PRICES.drone_rotor).toBe(4); expect(SELL_PRICES.robot_gear).toBe(5);
    const w = wallet(0); w.parts = { circuit_chip: 2, robot_gear: 1 };
    const shop = new Shop(w, () => {}, 'Z');
    expect(shop.sell('circuit_chip', 2)).toBe('ok'); expect(shop.sell('robot_gear')).toBe('ok'); expect(w.coins).toBe(17);
  });
  it('buying works once, needs enough coins, and the new weapon is held at once', () => {
    const w = wallet(79), shop = new Shop(w, () => {}, 'Z');
    expect(shop.buy('pistol')).toBe('poor'); w.coins = 90;
    expect(shop.buy('pistol')).toBe('ok'); expect(w.coins).toBe(10); expect(w.weapons.held).toBe('pistol');
    expect(shop.buy('pistol')).toBe('owned');
    expect(shop.buy('gladius')).toBe('unknown');            // the Roman weapons are not sold here
  });
  it('the vest takes 30% off and stacks with the Roman shield', () => {
    const w = wallet(500), shop = new Shop(w, () => {}, 'Z');
    expect(shop.buy('vest')).toBe('ok'); expect(w.coins).toBe(350); expect(shop.buy('vest')).toBe('owned');
    expect(damageTakenFactor(w.gear)).toBeCloseTo(0.7);
    expect(damageTakenFactor([...w.gear, 'shield'])).toBeCloseTo(0.7 * 0.75);
  });
  it('the pistol shoots like the bow: one shot at the target', () => {
    const wp = new Weapons(); wp.give('pistol'); wp.hold('pistol');
    const shots: unknown[] = [];
    const r = wp.attack({ x: 0, z: 0, aimX: 0, aimZ: -1, targets: [], spawnProjectile: (p) => shots.push(p) });
    expect(r.ok).toBe(true); expect(shots.length).toBe(1);
    expect(wp.attack({ x: 0, z: 0, aimX: 0, aimZ: -1, targets: [], spawnProjectile: (p) => shots.push(p) }).ok).toBe(false);   // not again at once
  });
});
