import { describe, expect, it } from 'vitest';
import { TradeSession, applyDeal, cleanOffer, dealKey, offerFits } from '../../src/net/trade';

const inv = () => ({ coins: 100, weapons: new Set(['club', 'axe']), parts: { boar_tusk: 3 } as Record<string, number> });

describe('trading', () => {
  it('cleans what another player sends', () => {
    const o = cleanOffer({ coins: -5.5, weapons: ['axe', 'club', 'nope', 'axe'], parts: { boar_tusk: 2, 'bad key!': 4, cat_tooth: 0 } });
    expect(o).toEqual({ coins: 0, weapons: ['axe'], parts: { boar_tusk: 2 } });
    expect(cleanOffer({ coins: 1e12 }).coins).toBe(1_000_000);
    expect(cleanOffer('x')).toEqual({ coins: 0, weapons: [], parts: {} });
  });
  it('checks that you own what you offer', () => {
    expect(offerFits({ coins: 100, weapons: ['axe'], parts: { boar_tusk: 3 } }, inv())).toBe(true);
    expect(offerFits({ coins: 101, weapons: [], parts: {} }, inv())).toBe(false);
    expect(offerFits({ coins: 0, weapons: ['spear'], parts: {} }, inv())).toBe(false);
    expect(offerFits({ coins: 0, weapons: [], parts: { boar_tusk: 4 } }, inv())).toBe(false);
  });
  it('swaps things', () => {
    const r = applyDeal(inv(), { coins: 40, weapons: ['axe'], parts: { boar_tusk: 3 } }, { coins: 5, weapons: ['spear'], parts: { cat_tooth: 2 } })!;
    expect(r.coins).toBe(65); expect([...r.weapons].sort()).toEqual(['club', 'spear']); expect(r.parts).toEqual({ cat_tooth: 2 });
    expect(applyDeal(inv(), { coins: 999, weapons: [], parts: {} }, { coins: 0, weapons: [], parts: {} })).toBeNull();
  });
  it('both see the same deal text', () => {
    const a = { coins: 5, weapons: [], parts: {} }, b = { coins: 0, weapons: ['axe'], parts: {} };
    expect(dealKey(1, a, 2, b)).toBe(dealKey(2, b, 1, a));
  });
  it('needs both to say OK to the same deal; a change cancels the OKs', () => {
    const A = new TradeSession(1, 2, 'B'), B = new TradeSession(2, 1, 'A');
    const oa = { coins: 10, weapons: [], parts: {} }, ob = { coins: 0, weapons: ['axe'], parts: {} };
    A.setMine(oa); B.setTheirs(oa); B.setMine(ob); A.setTheirs(ob);
    B.theirAccept(A.accept()); expect(A.agreed()).toBe(false);
    A.theirAccept(B.accept()); expect(A.agreed()).toBe(true); expect(B.agreed()).toBe(true);
    A.setMine({ coins: 20, weapons: [], parts: {} });             // A changes the deal
    expect(A.agreed()).toBe(false);
    B.setTheirs({ coins: 20, weapons: [], parts: {} });
    expect(B.agreed()).toBe(false);
  });
  it('an empty deal never goes through', () => {
    const A = new TradeSession(1, 2, 'B'); A.theirAccept(A.accept()); expect(A.agreed()).toBe(false);
  });
});
