import { scaledPrice } from '../core/balance';

/** Customizing your horse and your tank. Pure data and rules (no 3D here). */
export interface RideOption { name: string; color: number; price: number }
const o = (name: string, color: number, price: number): RideOption => ({ name, color, price });

export const HORSE_OPTIONS = {
  mane: [o('Dark', 0, 0), o('Golden', 0xf0d890, 10), o('Silver', 0xcfd3da, 10), o('Fire red', 0xd2432a, 15), o('Blue', 0x3a6ae0, 15), o('Pink', 0xf07ab0, 15), o('Rainbow', 0xb04fe8, 30)],
  blanket: [o('Blue', 0x2f5fb8, 0), o('Red', 0xc83a2a, 10), o('Green', 0x2a9a5a, 10), o('Purple', 0x7a3fb0, 10), o('Black', 0x1c1c22, 15), o('Gold', 0xf0c030, 40)],
  saddle: [o('Brown', 0x7a2f22, 0), o('Black', 0x22222a, 10), o('White', 0xf2eee4, 15), o('Gold', 0xe0b030, 50)],
  charm: [o('None', 0, 0), o('Flower crown', 0xf06aa8, 25), o('Star on the head', 0xffe45a, 20), o('Unicorn horn', 0xfff2a0, 70), o('Angel wings', 0xffffff, 90)],
} as const;

export const TANK_OPTIONS = {
  paint: [o('Army green', 0x5a6b3a, 0), o('Desert', 0xc4a468, 15), o('Navy blue', 0x30486e, 15), o('Red', 0xb02a2a, 20), o('Black', 0x24262c, 20), o('Snow white', 0xe8eaee, 25), o('Pink', 0xe86fa6, 25), o('Gold', 0xd9a82a, 70)],
  stripe: [o('None', 0, 0), o('Yellow', 0xf0c030, 10), o('White', 0xf4f4f4, 10), o('Red', 0xd02a2a, 10), o('Checks', 0x202020, 20)],
  flag: [o('Small flag', 0xe8b020, 0), o('Red', 0xd02a2a, 10), o('Blue', 0x2a5ab0, 10), o('Rainbow', 0xff66cc, 30), o('None', 0, 0)],
  gun: [o('Normal gun', 0x3a3d44, 0), o('Long gun', 0x3a3d44, 30), o('Fat gun', 0x3a3d44, 30), o('Two guns', 0x3a3d44, 60), o('Golden gun', 0xe0b030, 80)],
  tracks: [o('Black', 0x1c1c20, 0), o('Grey', 0x6a6e76, 10), o('Gold', 0xd9a82a, 50)],
} as const;

export type HorseKind = keyof typeof HORSE_OPTIONS;
export type TankKind = keyof typeof TANK_OPTIONS;
export interface HorseLook { mane: number; blanket: number; saddle: number; charm: number }
export interface TankLook { paint: number; stripe: number; flag: number; gun: number; tracks: number }
export interface RideLooks { horse: HorseLook; tank: TankLook; owned: string[] }
export const freshRides = (): RideLooks => ({ horse: { mane: 0, blanket: 0, saddle: 0, charm: 0 }, tank: { paint: 0, stripe: 0, flag: 0, gun: 0, tracks: 0 }, owned: [] });
export const ridePrice = (opt: { price: number }) => scaledPrice(opt.price);

/** Choose a look for the horse or the tank. Things you already own are free to switch back to; new things cost coins. */
export function chooseRide(r: RideLooks, ride: 'horse' | 'tank', kind: string, idx: number, coins: number): { ok: boolean; cost: number; why?: string } {
  const list = ((ride === 'horse' ? HORSE_OPTIONS : TANK_OPTIONS) as Record<string, readonly RideOption[]>)[kind];
  const opt = list?.[idx];
  if (!opt) return { ok: false, cost: 0, why: 'No such thing.' };
  const key = `${ride}.${kind}${idx}`, set = (r[ride] as unknown as Record<string, number>);
  if (opt.price === 0 || r.owned.includes(key)) { set[kind] = idx; return { ok: true, cost: 0 }; }
  const cost = ridePrice(opt);
  if (coins < cost) return { ok: false, cost, why: 'Not enough Lettercoin.' };
  r.owned.push(key); set[kind] = idx; return { ok: true, cost };
}

/** Repairs an old or broken saved look. */
export function cleanRides(v: unknown): RideLooks {
  const r = freshRides();
  if (!v || typeof v !== 'object') return r;
  const d = v as any;
  const ix = (x: unknown, n: number) => Number.isInteger(x) && (x as number) >= 0 && (x as number) < n ? (x as number) : 0;
  for (const k of Object.keys(HORSE_OPTIONS) as HorseKind[]) (r.horse as any)[k] = ix(d.horse?.[k], HORSE_OPTIONS[k].length);
  for (const k of Object.keys(TANK_OPTIONS) as TankKind[]) (r.tank as any)[k] = ix(d.tank?.[k], TANK_OPTIONS[k].length);
  const valid = (s: string) => { const m = /^(horse|tank)\.([a-z]+)(\d+)$/.exec(s); if (!m) return false; const l = ((m[1] === 'horse' ? HORSE_OPTIONS : TANK_OPTIONS) as Record<string, readonly RideOption[]>)[m[2]]; return !!l && Number(m[3]) < l.length; };
  r.owned = Array.isArray(d.owned) ? d.owned.filter((s: unknown) => typeof s === 'string' && valid(s)).slice(0, 80) : [];
  // anything you are using must be owned (or free)
  for (const k of Object.keys(HORSE_OPTIONS) as HorseKind[]) { const i = r.horse[k]; if (HORSE_OPTIONS[k][i].price && !r.owned.includes(`horse.${k}${i}`)) r.horse[k] = 0; }
  for (const k of Object.keys(TANK_OPTIONS) as TankKind[]) { const i = r.tank[k]; if (TANK_OPTIONS[k][i].price && !r.owned.includes(`tank.${k}${i}`)) r.tank[k] = 0; }
  return r;
}
