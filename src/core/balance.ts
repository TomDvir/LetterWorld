/**
 * How hard the game is and how much things cost. The real game is harder and dearer ("make everything cost more Lettercoin and make fights harder").
 * The numbers in the data files stay the base; these multipliers apply on top. Unit tests and the robot tests (navigator.webdriver) use 1.
 */
export const HARD = { hp: 1.5, damage: 1.3, price: 2 };
export const balance = { hp: 1, damage: 1, price: 1 };
export function setHard(on: boolean) { balance.hp = on ? HARD.hp : 1; balance.damage = on ? HARD.damage : 1; balance.price = on ? HARD.price : 1; }
export const scaledPrice = (n: number) => Math.round(n * balance.price);
export const scaledHp = (n: number) => Math.round(n * balance.hp);
export const scaledDamage = (n: number) => Math.max(1, Math.round(n * balance.damage));

/** Things with a fixed price in the real game: a ship costs 1000 coins and a horse 200 and a tank 600 (a pirate who starts in the Land of P gets the ship free). */
export const FIXED_PRICE: Record<string, number> = { ship: 1000, horse: 200, tank: 600 };
export const gearCost = (id: string, base: number) => balance.price > 1 && FIXED_PRICE[id] !== undefined ? FIXED_PRICE[id] : scaledPrice(base);
