import { describe, it, expect } from 'vitest';
import { freshRides, chooseRide, cleanRides, HORSE_OPTIONS, TANK_OPTIONS } from '../../src/hero/rides';
import { SHOPS, GEAR, Shop } from '../../src/shop/shop';
import { FIXED_PRICE } from '../../src/core/balance';

describe('your tank and your horse', () => {
  it('the tank is sold in Ike\'s store and costs a fixed price in the real game', () => {
    expect(SHOPS.WW.gear).toContain('tank');
    expect(GEAR.tank.name).toBe('Your own tank');
    expect(FIXED_PRICE.tank).toBe(600);
  });
  it('free looks cost nothing, new looks cost coins once, and you can switch back for free', () => {
    const r = freshRides();
    expect(chooseRide(r, 'tank', 'paint', 0, 0).ok).toBe(true);
    const bad = chooseRide(r, 'tank', 'paint', 7, 10); expect(bad.ok).toBe(false); expect(r.tank.paint).toBe(0);
    const buy = chooseRide(r, 'tank', 'paint', 7, 500); expect(buy).toMatchObject({ ok: true }); expect(buy.cost).toBeGreaterThan(0); expect(r.tank.paint).toBe(7);
    expect(chooseRide(r, 'tank', 'paint', 0, 0).ok).toBe(true);
    expect(chooseRide(r, 'tank', 'paint', 7, 0)).toMatchObject({ ok: true, cost: 0 });
    expect(chooseRide(r, 'horse', 'charm', 4, 500).ok).toBe(true); expect(r.horse.charm).toBe(4);
    expect(chooseRide(r, 'horse', 'nope', 1, 500).ok).toBe(false);
    expect(chooseRide(r, 'tank', 'paint', 99, 500).ok).toBe(false);
  });
  it('a broken or cheated save is repaired', () => {
    expect(cleanRides(undefined)).toEqual(freshRides());
    const c = cleanRides({ horse: { mane: 99, blanket: 5, saddle: 'x', charm: 4 }, tank: { paint: 7, gun: 3, flag: -1, stripe: 1.5 }, owned: ['tank.paint7', 'bad', 'horse.charm9', 5] });
    expect(c.horse.mane).toBe(0); expect(c.horse.charm).toBe(0); expect(c.horse.blanket).toBe(0);   // not owned: back to the free look
    expect(c.tank.paint).toBe(7); expect(c.tank.gun).toBe(0); expect(c.tank.flag).toBe(0); expect(c.tank.stripe).toBe(0);
    expect(c.owned).toEqual(['tank.paint7']);
  });
  it('every list starts with a free look', () => {
    for (const l of [...Object.values(HORSE_OPTIONS), ...Object.values(TANK_OPTIONS)]) expect(l[0].price).toBe(0);
  });
});
