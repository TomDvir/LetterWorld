import shopData from '../data/shop.json';
import { weaponInfo, type Weapons, type WeaponId } from '../combat/weapons';

export type BuyResult = 'ok' | 'owned' | 'poor' | 'unknown';
export type SellResult = 'ok' | 'none' | 'unknown';

export interface Wallet {
  coins: number;
  parts: Record<string, number>;
  weapons: Weapons;
}

export const STOCK = shopData.stock as WeaponId[];
export const SELL_PRICES = shopData.sell as Record<string, number>;
export const partName = (id: string) => { const s = id.replace(/_/g, ' '); return s[0].toUpperCase() + s.slice(1); };

/** Anka's shop. Buys weapons for Lettercoin and sells animal parts. */
export class Shop {
  constructor(private w: Wallet, private onChange: (what: 'buy' | 'sell', id: string) => void = () => {}) {}

  price(id: WeaponId) { return weaponInfo(id).price; }

  buy(id: string): BuyResult {
    if (!STOCK.includes(id as WeaponId)) return 'unknown';
    const wid = id as WeaponId;
    if (this.w.weapons.owned.has(wid)) return 'owned';
    const price = this.price(wid);
    if (this.w.coins < price) return 'poor';
    this.w.coins -= price;
    this.w.weapons.give(wid);
    this.w.weapons.hold(wid); // use the new weapon right away
    this.onChange('buy', id);
    return 'ok';
  }

  /** Sell `count` pieces of one animal part (default: one). Returns how many were sold via `sold`. */
  sell(part: string, count = 1): SellResult {
    const price = SELL_PRICES[part];
    if (price === undefined) return 'unknown';
    const have = this.w.parts[part] ?? 0;
    if (have <= 0) return 'none';
    const n = Math.min(have, count);
    this.w.parts[part] = have - n;
    if (this.w.parts[part] === 0) delete this.w.parts[part];
    this.w.coins += price * n;
    this.onChange('sell', part);
    return 'ok';
  }
}
