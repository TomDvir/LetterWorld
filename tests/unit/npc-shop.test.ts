import { describe, expect, it } from 'vitest';
import { loadNpcs, nearestTalkable, TALK_RADIUS } from '../../src/npc/npc';
import { PLACES, SAFE_RADIUS } from '../../src/world/zones';
import { SELL_PRICES, STOCK, Shop, partName } from '../../src/shop/shop';
import { Weapons } from '../../src/combat/weapons';

const npcs = loadNpcs();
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

function wallet(coins = 0) { return { coins, parts: {} as Record<string, number>, weapons: new Weapons() }; }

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
    expect(SELL_PRICES).toEqual({ boar_tusk: 3, raptor_claw: 3, cat_tooth: 5, dragonfly_wing: 2 });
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
