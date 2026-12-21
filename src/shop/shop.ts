import shopData from '../data/shop.json';
import { gearCost, scaledPrice } from '../core/balance';
import { weaponInfo, type Weapons, type WeaponId } from '../combat/weapons';

export type BuyResult = 'ok' | 'owned' | 'poor' | 'unknown';
export type ShopId = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'Z' | 'I' | 'WW' | 'J' | 'H' | 'K' | 'L' | 'M' | 'N' | 'O' | 'Q' | 'R' | 'S' | 'T' | 'U' | 'V' | 'W' | 'X' | 'Y';
export type SellResult = 'ok' | 'none' | 'unknown';

export interface Wallet {
  coins: number;
  parts: Record<string, number>;
  weapons: Weapons;
  /** Armour and other things worn all the time (the big Roman shield). */
  gear: Set<string>;
}

export interface GearInfo { name: string; price: number; damageTaken: number; text: string }
export const GEAR = shopData.gear as Record<string, GearInfo>;
export const SHOPS = shopData.shops as Record<ShopId, { title: string; weapons: WeaponId[]; gear: string[] }>;
/** The weapons Anka sells (the Land of A). */
export const STOCK = SHOPS.A.weapons;
/** How much of every hit gets through, with the gear in this list (the shield takes a quarter off). */
export const damageTakenFactor = (gear: Iterable<string>) => { let f = 1; for (const g of gear) f *= GEAR[g]?.damageTaken ?? 1; return f; };
export const SELL_PRICES = shopData.sell as Record<string, number>;
export const partName = (id: string) => { const s = id.replace(/_/g, ' '); return s[0].toUpperCase() + s.slice(1); };

/** A shop (Anka's in the Land of A, Cassia's in the Land of C, Zara's Z-Mart in the Land of Z). Sells weapons and gear for Lettercoin, buys animal parts. */
export class Shop {
  readonly title: string;
  readonly weapons: WeaponId[];
  readonly gear: string[];
  constructor(private w: Wallet, private onChange: (what: 'buy' | 'sell', id: string) => void = () => {}, readonly id: ShopId = 'A') {
    this.title = SHOPS[id].title; this.weapons = SHOPS[id].weapons; this.gear = SHOPS[id].gear;
  }

  price(id: WeaponId) { return scaledPrice(weaponInfo(id).price); }
  gearPrice(id: string) { return gearCost(id, GEAR[id].price); }

  buy(id: string): BuyResult {
    if (this.gear.includes(id)) {
      if (this.w.gear.has(id)) return 'owned';
      const gp = this.gearPrice(id);
      if (this.w.coins < gp) return 'poor';
      this.w.coins -= gp;
      this.w.gear.add(id);
      this.onChange('buy', id);
      return 'ok';
    }
    if (!this.weapons.includes(id as WeaponId)) return 'unknown';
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
