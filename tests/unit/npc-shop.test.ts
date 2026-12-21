import { describe, expect, it } from 'vitest';
import { loadAllNpcs, loadNpcs, loadNpcsC, nearestTalkable, TALK_RADIUS } from '../../src/npc/npc';
import { PLACES, SAFE_RADIUS } from '../../src/world/zones';
import { GEAR, SELL_PRICES, SHOPS, STOCK, Shop, damageTakenFactor, partName } from '../../src/shop/shop';
import { weaponInfo } from '../../src/combat/weapons';
import { FORUM } from '../../src/world/terrain';
import { inSafeZone, zoneAt } from '../../src/world/zones';
import { HeroBody } from '../../src/hero/heroBody';
import { landAt } from '../../src/world/lands';
import { Weapons } from '../../src/combat/weapons';

const npcs = loadNpcs().filter((n) => n.id !== 'atlas');        // Atlas gives the extra story and is tested in sidequest.test.ts
const byId = (id: string) => npcs.find((n) => n.id === id)!;

describe('people of the Land of A', () => {
  it('there are the four story characters and at least four villagers', () => {
    for (const id of ['arok', 'anka', 'aba', 'alo']) expect(byId(id), id).toBeTruthy();
    expect(npcs.filter((n) => n.role === 'villager').length).toBeGreaterThanOrEqual(4);
    expect(npcs.length).toBeGreaterThanOrEqual(8);
  });
  it('every name starts with A (owner rule)', () => {
    for (const n of npcs) expect(n.name.replace(/^Chief /, '')[0], n.name).toBe('A');
  });
  it('the story characters stand where the world says they do', () => {
    expect(byId('arok')).toMatchObject(PLACES.chief);
    expect(byId('anka')).toMatchObject(PLACES.anka);
    expect(byId('alo')).toMatchObject(PLACES.alo);
    expect(byId('aba')).toMatchObject(PLACES.aba);
  });
  it('everyone except Aba lives inside the safe village; no two people overlap', () => {
    for (const n of npcs) if (n.id !== 'aba') expect(Math.hypot(n.x, n.z), n.name).toBeLessThan(SAFE_RADIUS);
    for (const a of npcs) for (const b of npcs) if (a !== b) expect(Math.hypot(a.x - b.x, a.z - b.z), `${a.name}/${b.name}`).toBeGreaterThan(2);
  });
  it('everybody has something to say at every quest step, and the chief changes his words as the quest moves on', () => {
    for (const n of npcs) for (let step = 0; step <= 6; step++) expect(n.dialogueFor(step).lines.length, `${n.name} step ${step}`).toBeGreaterThan(0);
    const arok = byId('arok');
    const texts = [0, 2, 3, 4, 5, 6].map((s) => arok.dialogueFor(s).lines.join(' '));
    expect(new Set(texts).size).toBe(6);
    expect(arok.dialogueFor(0)).toBe(arok.dialogueFor(1));
    expect(byId('aba').dialogueFor(1)).not.toBe(byId('aba').dialogueFor(4));
  });
  it('only Anka opens the shop', () => {
    expect(npcs.filter((n) => n.dialogueFor(0).shop).map((n) => n.id)).toEqual(['anka']);
  });
  it('you can talk only to people within reach, and the nearest one wins', () => {
    const anka = byId('anka');
    expect(nearestTalkable(npcs, anka.x + TALK_RADIUS - 0.1, anka.z)?.id).toBe('anka');
    expect(nearestTalkable(npcs, anka.x + TALK_RADIUS + 3, anka.z)).toBeNull();
    expect(nearestTalkable(npcs, 200, 200)).toBeNull();
  });
});

function wallet(coins = 0) { return { coins, parts: {} as Record<string, number>, weapons: new Weapons(), gear: new Set<string>() }; }

describe('the shop', () => {
  it('sells the four stone-age weapons only', () => {
    expect(STOCK).toEqual(['club_plus', 'spear', 'sling', 'axe']);
  });
  it('buying needs enough Lettercoin: club 10, spear 25, sling 30, axe 40', () => {
    const prices: Record<string, number> = { club_plus: 10, spear: 25, sling: 30, axe: 40 };
    for (const [id, p] of Object.entries(prices)) {
      const poor = wallet(p - 1), shop = new Shop(poor);
      expect(shop.buy(id), id).toBe('poor');
      expect(poor.coins).toBe(p - 1);
      expect(poor.weapons.owned.has(id as any)).toBe(false);
      const rich = wallet(p + 7), shop2 = new Shop(rich);
      expect(shop2.buy(id)).toBe('ok');
      expect(rich.coins).toBe(7);
      expect(rich.weapons.owned.has(id as any)).toBe(true);
      expect(rich.weapons.held).toBe(id); // the new weapon is held right away
    }
  });
  it('cannot buy the same weapon twice, or something that is not for sale', () => {
    const w = wallet(500), shop = new Shop(w);
    expect(shop.buy('spear')).toBe('ok');
    expect(shop.buy('spear')).toBe('owned');
    expect(w.coins).toBe(475);
    expect(shop.buy('minigun')).toBe('unknown');
    expect(shop.buy('club')).toBe('unknown'); // the first club is free and not sold
  });
  it('buys animal parts: tusk 3, claw 3, tooth 5, wing 2', () => {
    expect(SELL_PRICES).toEqual({ boar_tusk: 3, raptor_claw: 3, cat_tooth: 5, dragonfly_wing: 2, wolf_pelt: 4, circuit_chip: 6, drone_rotor: 4, robot_gear: 5, bear_claw: 6, goblin_ear: 4, pirate_coin: 5, crab_claw: 3, grenadier_button: 6, crow_feather: 4, hound_fang: 5, outlaw_badge: 6, snake_rattle: 3, coyote_pelt: 4 });
    const w = wallet(0), shop = new Shop(w);
    w.parts = { boar_tusk: 2, cat_tooth: 1 };
    expect(shop.sell('boar_tusk')).toBe('ok');
    expect(w.coins).toBe(3);
    expect(w.parts.boar_tusk).toBe(1);
    expect(shop.sell('boar_tusk', 5)).toBe('ok'); // sells what you have
    expect(w.coins).toBe(6);
    expect(w.parts.boar_tusk).toBeUndefined();
    expect(shop.sell('boar_tusk')).toBe('none');
    expect(shop.sell('cat_tooth')).toBe('ok');
    expect(w.coins).toBe(11);
    expect(shop.sell('gold_bar')).toBe('unknown');
  });
  it('part names are readable', () => { expect(partName('dragonfly_wing')).toBe('Dragonfly wing'); });
});

describe('funny talk (the owner liked what Aba said)', () => {
  it('every villager and Aba have several lines, and the story lines are still first', () => {
    for (const n of npcs.filter((x) => x.role === 'villager')) expect(n.dialogueFor(0).lines.length, n.name).toBeGreaterThanOrEqual(3);
    const aba = byId('aba');
    expect(aba.dialogueFor(0).lines.length).toBeGreaterThanOrEqual(3);
    expect(aba.dialogueFor(5).lines.length).toBeGreaterThanOrEqual(3);
    expect(aba.dialogueFor(0).lines[0]).toContain('lost');
    expect(aba.dialogueFor(5).lines[0]).toContain('Thank you');
    expect(aba.dialogueFor(5).lines.join(' ')).toContain('Well, maybe');
  });
  it('the quest lines the tests and the story rely on did not change in length', () => {
    expect(byId('arok').dialogueFor(0).lines.length).toBe(3);
    expect(byId('alo').dialogueFor(0).lines.length).toBe(4);
    expect(byId('anka').dialogueFor(0).lines.length).toBe(2);
  });
  it('all lines are short enough to read at a glance and nobody repeats a line', () => {
    const seen = new Set<string>();
    for (const n of npcs) for (const d of n.dialogues) for (const l of d.lines) {
      expect(l.length, l).toBeLessThan(230);
      expect(seen.has(l), `repeated: ${l}`).toBe(false);
      seen.add(l);
    }
  });
});


const npcsC = loadNpcsC().filter((n) => n.id !== 'cassian');
const c = (id: string) => npcsC.find((n) => n.id === id)!;

describe('people of the Land of C', () => {
  it('the five story characters and six villagers are there, all in the Land of C', () => {
    for (const id of ['caesar', 'cassia', 'cornelius', 'clio']) expect(c(id), id).toBeTruthy();
    expect(npcsC.filter((n) => n.role === 'villager').map((n) => n.name).sort()).toEqual(['Cassius', 'Cato the Baker', 'Celia', 'Cleo', 'Cora', 'Cyrus']);
    for (const n of npcsC) { expect(n.land, n.name).toBe('C'); expect(n.letter, n.name).toBe('C'); }
    expect(loadNpcs().every((n) => n.land === 'A' && n.letter === 'A')).toBe(true);
    expect(loadAllNpcs().length).toBe(loadNpcs().length + npcsC.length + 20 + 3 + 70 + 10 + 10 + 10 + 10 + 10 + 10 + 10 + 10 + 10 + 10 + 10 + 10 + 10 + 10 + 10);   // and the ten of the Land of H (J and I come on top of)   // plus the ten people of the Land of Z, the ten of the Land of B the ten of the Land of D the ten of the Land of E, the nine of the Land of F the nine of the Land of G and the eight of the Land of P
  });
  it('every name starts with C (owner rule), and nobody shares an id with the Land of A', () => {
    for (const n of npcsC) expect(n.name.replace(/^Caesar /, '')[0] === 'C' && n.name[0] === 'C', n.name).toBe(true);
    const ids = loadAllNpcs().map((n) => n.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('they stand in town: the forum, near the stall and near the Colosseum entrance; not on top of each other or the statue', () => {
    for (const n of npcsC) {
      expect(landAt(n.x, n.z)).toBe('C');
      expect(Math.hypot(n.x - FORUM.x, n.z - FORUM.z), n.name).toBeGreaterThan(4);              // not inside the marble statue
    }
    for (const n of npcsC.filter((x) => x.id !== 'cornelius')) expect(inSafeZone(n.x, n.z), n.name).toBe(true);
    expect(zoneAt(c('cornelius').x, c('cornelius').z)?.id).toBe('c_arena');                      // the trainer waits at the Colosseum
    for (const a of npcsC) for (const b of npcsC) if (a !== b) expect(Math.hypot(a.x - b.x, a.z - b.z), `${a.name}/${b.name}`).toBeGreaterThan(2.5);
  });
  it('everybody has something to say at every step of the Gladiator games, and Caesar and Cornelius follow the story', () => {
    for (const n of npcsC) for (let step = 0; step <= 6; step++) expect(n.dialogueFor(step).lines.length, `${n.name} step ${step}`).toBeGreaterThan(0);
    const caesar = c('caesar');
    expect(caesar.dialogueFor(0).lines.length).toBe(3);                                          // the intro
    expect(caesar.dialogueFor(0)).toBe(caesar.dialogueFor(1));
    expect(new Set([0, 2, 3, 4, 5, 6].map((s) => caesar.dialogueFor(s).lines.join(' '))).size).toBe(6);
    expect(caesar.dialogueFor(2).lines[0]).toContain('wolves');
    expect(caesar.dialogueFor(3).lines[0]).toContain('helmet');
    expect(caesar.dialogueFor(6).lines[0]).toContain('letter C');
    expect(c('cornelius').dialogueFor(3).lines[0]).toContain('helmet');
  });
  it('Clio, the little girl, and the villagers have funny talk: several lines each', () => {
    expect(c('clio').dialogueFor(0).lines.length).toBeGreaterThanOrEqual(3);
    expect(c('clio').dialogueFor(5).lines.length).toBeGreaterThanOrEqual(3);
    expect(c('clio').dialogueFor(0).lines.join(' ')).toContain('snail');
    for (const n of npcsC.filter((x) => x.role === 'villager')) expect(n.dialogueFor(0).lines.length, n.name).toBeGreaterThanOrEqual(2);
    const seen = new Set<string>();
    for (const n of loadAllNpcs()) for (const d of n.dialogues) for (const l of d.lines) { expect(l.length, l).toBeLessThan(230); expect(seen.has(l), `repeated: ${l}`).toBe(false); seen.add(l); }
  });
  it('only Cassia opens a shop in the Land of C, and Anka only in the Land of A', () => {
    expect(npcsC.filter((n) => n.dialogueFor(0).shop).map((n) => n.id)).toEqual(['cassia']);
  });
  it('you can talk to the person you stand next to', () => {
    const cassia = c('cassia');
    expect(nearestTalkable(loadAllNpcs(), cassia.x - 3, cassia.z)?.id).toBe('cassia');
    expect(nearestTalkable(loadAllNpcs(), FORUM.x + 400, 0)).toBeNull();
  });
});

describe("Cassia's market and the Roman things", () => {
  it('Roman weapons: gladius 14 damage / 2.4 m reach / 0.4 s, pilum 16 / 18 m / 0.9 s, bow 10 / 30 m / 0.7 s', () => {
    expect(weaponInfo('gladius' as any)).toMatchObject({ damage: 14, reach: 2.4, swing: 0.4, kind: 'melee', price: 40 });
    expect(weaponInfo('pilum' as any)).toMatchObject({ damage: 16, range: 18, swing: 0.9, kind: 'ranged', price: 55 });
    expect(weaponInfo('bow' as any)).toMatchObject({ damage: 10, range: 30, swing: 0.7, kind: 'ranged', price: 70 });
  });
  it('each land sells only its own era: Anka stone-age things, Cassia Roman things (no miniguns, no stone axes at Cassia)', () => {
    expect(SHOPS.A.weapons).toEqual(['club_plus', 'spear', 'sling', 'axe']);
    expect(SHOPS.C.weapons).toEqual(['gladius', 'pilum', 'bow']);
    expect(SHOPS.C.gear).toEqual(['shield']);
    expect(SHOPS.A.gear).toEqual([]);
    expect(STOCK).toEqual(SHOPS.A.weapons);
    expect(GEAR.shield.price).toBe(90);
    for (const id of [...SHOPS.A.weapons, ...SHOPS.C.weapons]) expect(weaponInfo(id).price, id).toBeGreaterThanOrEqual(10);
    for (const id of SHOPS.C.weapons) expect(weaponInfo(id).price, id).toBeGreaterThanOrEqual(40);   // about 40 to 90 Lettercoin
    for (const id of SHOPS.C.weapons) expect(weaponInfo(id).price, id).toBeLessThanOrEqual(90);
  });
  it('Cassia sells the three weapons and the shield at their prices; too poor or already owned is refused', () => {
    for (const [id, price] of [['gladius', 40], ['pilum', 55], ['bow', 70], ['shield', 90]] as const) {
      const poor = wallet(price - 1), rich = wallet(price + 5);
      expect(new Shop(poor, undefined, 'C').buy(id), id).toBe('poor');
      expect(poor.coins).toBe(price - 1);
      expect(new Shop(rich, undefined, 'C').buy(id), id).toBe('ok');
      expect(rich.coins).toBe(5);
      if (id === 'shield') { expect(rich.gear.has('shield')).toBe(true); expect(rich.weapons.held).toBe('club'); } else { expect(rich.weapons.owned.has(id as any)).toBe(true); expect(rich.weapons.held).toBe(id); }
      expect(new Shop(rich, undefined, 'C').buy(id)).toBe('owned');
    }
  });
  it('Cassia does not sell the Land of A weapons, and Anka does not sell the Roman ones or the shield', () => {
    const w = wallet(500);
    expect(new Shop(w, undefined, 'C').buy('spear')).toBe('unknown');
    expect(new Shop(w, undefined, 'A').buy('gladius')).toBe('unknown');
    expect(new Shop(w, undefined, 'A').buy('shield')).toBe('unknown');
    expect(w.coins).toBe(500);
  });
  it('Cassia buys wolf pelts for 4 Lettercoin', () => {
    const w = wallet(0); w.parts = { wolf_pelt: 3 };
    const shop = new Shop(w, undefined, 'C');
    expect(shop.sell('wolf_pelt')).toBe('ok');
    expect(w.coins).toBe(4);
    expect(shop.sell('wolf_pelt', 9)).toBe('ok');
    expect(w.coins).toBe(12);
    expect(partName('wolf_pelt')).toBe('Wolf pelt');
  });
  it('the big Roman shield takes a quarter off every hit, and stacks sensibly with the shield wall power', () => {
    expect(damageTakenFactor([])).toBe(1);
    expect(damageTakenFactor(['shield'])).toBe(0.75);
    const plain = new HeroBody(100, 0), shielded = new HeroBody(100, 0);
    shielded.armor = damageTakenFactor(['shield']);
    expect(plain.takeDamage(20)).toBe(20);
    expect(shielded.takeDamage(20)).toBe(15);
    const both = new HeroBody(100, 0); both.armor = 0.75; both.shieldTime = 5;
    expect(both.takeDamage(100)).toBeCloseTo(7.5);               // 100 x 0.1 (shield wall) x 0.75
  });
});
