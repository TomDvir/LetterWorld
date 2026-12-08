/**
 * The sea of the Land of E and the long voyage to the Land of P: pirate ships (sloops, brigs and galleons) and sea monsters
 * (serpents and krakens). They patrol, chase a hero who sails nearby, and shoot or bite. Your own ship fires back, and so does your crew.
 * Pure logic: no drawing here.
 */
import { LAND_E_CENTER, LAND_P_CENTER } from '../world/lands';
import { scaledDamage, scaledHp, scaledPrice } from '../core/balance';
import { PIRATE_ISLETS } from '../world/isles';
import { heightAt } from '../world/terrain';

export type ShipKind = 'sloop' | 'brig' | 'galleon' | 'cutter' | 'frigate';
export type MonsterKind = 'serpent' | 'kraken' | 'shark' | 'jellyfish' | 'crab' | 'leviathan';
export const SHIP_KINDS: Record<ShipKind, { name: string; scale: number; hp: number; speed: number; balls: number; damage: number; cooldown: number; coins: number; hull: number; guard?: boolean }> = {
  sloop: { name: 'Pirate sloop', scale: 1.5, hp: 140, speed: 7, balls: 1, damage: 9, cooldown: 3.2, coins: 30, hull: 0x2a2a30 },
  brig: { name: 'Pirate brig', scale: 2.3, hp: 320, speed: 6, balls: 2, damage: 11, cooldown: 3.6, coins: 70, hull: 0x3a2024 },
  galleon: { name: 'Pirate galleon', scale: 3.3, hp: 700, speed: 5, balls: 3, damage: 14, cooldown: 4.0, coins: 180, hull: 0x201a14 },
  cutter: { name: 'Guard cutter', scale: 1.8, hp: 260, speed: 7, balls: 1, damage: 12, cooldown: 2.8, coins: 0, hull: 0x2a5a9a, guard: true },
  frigate: { name: 'Guard frigate', scale: 2.8, hp: 620, speed: 6, balls: 2, damage: 14, cooldown: 3.0, coins: 0, hull: 0x1f4a86, guard: true },
};
export const MONSTER_KINDS: Record<MonsterKind, { name: string; hp: number; speed: number; reach: number; damage: number; cooldown: number; coins: number; radius: number; sight: number }> = {
  serpent: { name: 'Sea serpent', hp: 700, speed: 12, reach: 20, damage: 24, cooldown: 2.0, coins: 140, radius: 8, sight: 110 },
  shark: { name: 'Giant shark', hp: 300, speed: 17, reach: 13, damage: 18, cooldown: 1.6, coins: 70, radius: 6, sight: 120 },
  jellyfish: { name: 'Storm jellyfish', hp: 220, speed: 6, reach: 15, damage: 14, cooldown: 1.4, coins: 50, radius: 6, sight: 90 },
  crab: { name: 'Giant crab', hp: 1100, speed: 5, reach: 24, damage: 32, cooldown: 2.4, coins: 200, radius: 11, sight: 90 },
  leviathan: { name: 'The Leviathan', hp: 5000, speed: 7, reach: 44, damage: 60, cooldown: 3.2, coins: 900, radius: 22, sight: 140 },
  kraken: { name: 'Kraken', hp: 2200, speed: 6.5, reach: 32, damage: 38, cooldown: 3.0, coins: 400, radius: 15, sight: 100 },
};
/** How big a hit target the ship is (ship length is 20 m times the scale). */
export const shipRadius = (k: ShipKind) => 6 * SHIP_KINDS[k].scale;
export const SHIP_RESPAWN = 120;
export const SHIP_SIGHT = 110;
export const SHIP_FIRE_RANGE = 75;
export const BALL_SPEED = 16;
export const BALL_RANGE = 95;
/** Is a point close to land (a shore, a pier or an island)? Pirate ships and guard ships do not fight each other there. */
export function nearLand(x: number, z: number, r = 70): boolean {
  if (heightAt(x, z) > -1.5) return true;
  for (let a = 0; a < 8; a++) if (heightAt(x + Math.cos(a * Math.PI / 4) * r, z + Math.sin(a * Math.PI / 4) * r) > -1.5) return true;
  return false;
}
export const SLEEP_DISTANCE = 900;

export interface SeaTarget { x: number; z: number; radius: number; dead: boolean; hurt(n: number, byHero?: boolean): void }
export interface Ball { x: number; z: number; dx: number; dz: number; speed: number; damage: number; friendly: boolean; travelled: number; done: boolean; /** who fired it (default: the hero's ship if friendly, pirates if not) */ team?: 'hero' | 'pirate' | 'guard'; /** can it hit the hero's ship? */ hitsHero?: boolean }
export interface SeaHero { x: number; z: number; hp: number; sailing: boolean }

const turn = (yaw: number, want: number, k: number) => { let d = want - yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return yaw + d * Math.min(1, k); };

export class PirateShip implements SeaTarget {
  x: number; z: number; yaw = 0; hp: number; maxHp: number; dead = false; respawnT = 0; hitFlash = 0; sinkT = 0; paid = false;
  /** Who sank it: true when your own cannons (or your crew) hit it last. Only then you get the coins. */
  byHero = false;
  private landCheckT = 0; private onLand = false;
  /** Guard ships only: they fight you for a while after you shoot one. */
  angry = 0;
  private leg = 0; private cd: number;
  constructor(public kind: ShipKind, public route: { x: number; z: number }[], public id: number) {
    this.x = route[0].x; this.z = route[0].z; this.maxHp = this.hp = scaledHp(SHIP_KINDS[kind].hp); this.cd = 2 + (id % 4) * 0.7;
  }
  get radius() { return shipRadius(this.kind); }
  get guard() { return !!SHIP_KINDS[this.kind].guard; }
  get info() { return SHIP_KINDS[this.kind]; }
  hurt(n: number, byHero = false) { if (this.dead) return; this.byHero = byHero; if (byHero && this.guard) this.angry = 90; this.hp = Math.max(0, this.hp - n); this.hitFlash = 0.2; if (this.hp === 0) { this.dead = true; this.respawnT = SHIP_RESPAWN; this.sinkT = 0; this.paid = false; } }
  /** Move, and maybe fire. `fire` gets the start, the direction and the damage of a cannonball. */
  update(dt: number, hero: SeaHero, fire: (x: number, z: number, dx: number, dz: number, dmg: number, atHero: boolean) => void, foe: SeaTarget | null = null) {
    this.hitFlash = Math.max(0, this.hitFlash - dt);
    if (this.dead) {
      this.sinkT += dt; this.respawnT -= dt;
      if (this.respawnT <= 0) { this.dead = false; this.hp = this.maxHp; this.x = this.route[0].x; this.z = this.route[0].z; this.leg = 0; this.sinkT = 0; }
      return;
    }
    this.cd -= dt; this.angry = Math.max(0, this.angry - dt);
    const I = this.info, d0 = Math.hypot(hero.x - this.x, hero.z - this.z) || 1e-4;
    const seesHero = hero.sailing && hero.hp > 0 && d0 < SHIP_SIGHT + this.radius && (!this.guard || this.angry > 0);
    // the aim: the hero, or the enemy ship that is closer (pirates and guards fight each other)
    this.landCheckT -= dt; if (this.landCheckT <= 0) { this.landCheckT = 0.6; this.onLand = nearLand(this.x, this.z); }
    const fd = foe && !foe.dead && !this.onLand && !nearLand(foe.x, foe.z) ? Math.hypot(foe.x - this.x, foe.z - this.z) : Infinity;   // no fighting between the ships near land
    const atFoe = fd < SHIP_SIGHT + this.radius && (!seesHero || fd < d0);
    const aim = atFoe ? foe! : hero, hx = aim.x - this.x, hz = aim.z - this.z, d = Math.hypot(hx, hz) || 1e-4;
    const sees = seesHero || atFoe;
    let tx: number, tz: number, sp = I.speed * 0.85;
    const stand = 28 + this.radius;
    if (sees) {
      // come to a good distance, then sail round the hero
      if (d > stand + 4) { tx = hero.x; tz = hero.z; sp = I.speed * 1.2; } else { tx = this.x - hz * 0.8 + hx * (d - stand) * 0.05; tz = this.z + hx * 0.8 + hz * (d - stand) * 0.05; sp = I.speed * 0.7; }
      if (d < SHIP_FIRE_RANGE + this.radius && this.cd <= 0) {
        this.cd = I.cooldown;
        for (let k = 0; k < I.balls; k++) {
          const a = Math.atan2(hz, hx) + (k - (I.balls - 1) / 2) * 0.16;
          fire(this.x + hx / d * this.radius, this.z + hz / d * this.radius, Math.cos(a), Math.sin(a), scaledDamage(I.damage), !atFoe);
        }
      }
    } else {
      const w = this.route[this.leg]; tx = w.x; tz = w.z;
      if (Math.hypot(tx - this.x, tz - this.z) < 10) this.leg = (this.leg + 1) % this.route.length;
    }
    const ex = tx - this.x, ez = tz - this.z, ed = Math.hypot(ex, ez) || 1e-4;
    this.x += ex / ed * sp * dt; this.z += ez / ed * sp * dt;
    this.yaw = turn(this.yaw, Math.atan2(ex, ez), dt * 1.5);
  }
}

export class SeaMonster implements SeaTarget {
  x: number; z: number; yaw = 0; hp: number; maxHp: number; dead = false; respawnT = 0; hitFlash = 0; sinkT = 0; paid = false; byHero = true;
  /** 0 while it lurks, grows while it winds up an attack (the picture rears up). */
  windup = 0; private cd = 2; private ang: number;
  constructor(public kind: MonsterKind, public home: { x: number; z: number }, public id: number) {
    this.x = home.x; this.z = home.z; this.maxHp = this.hp = scaledHp(MONSTER_KINDS[kind].hp); this.ang = id * 1.7;
  }
  get radius() { return MONSTER_KINDS[this.kind].radius; }
  get info() { return MONSTER_KINDS[this.kind]; }
  hurt(n: number, byHero = false) { if (this.dead) return; this.byHero = byHero; this.hp = Math.max(0, this.hp - n); this.hitFlash = 0.2; if (this.hp === 0) { this.dead = true; this.respawnT = SHIP_RESPAWN * 1.5; this.sinkT = 0; this.paid = false; } }
  update(dt: number, hero: SeaHero, bite: (m: SeaMonster) => void) {
    this.hitFlash = Math.max(0, this.hitFlash - dt);
    if (this.dead) {
      this.sinkT += dt; this.respawnT -= dt;
      if (this.respawnT <= 0) { this.dead = false; this.hp = this.maxHp; this.x = this.home.x; this.z = this.home.z; this.sinkT = 0; }
      return;
    }
    this.cd -= dt;
    const I = this.info, hx = hero.x - this.x, hz = hero.z - this.z, d = Math.hypot(hx, hz) || 1e-4;
    const sees = hero.sailing && hero.hp > 0 && d < I.sight;
    if (this.windup > 0) {                                           // rearing up: the hit lands when the wind-up is over
      this.windup -= dt; this.yaw = turn(this.yaw, Math.atan2(hx, hz), dt * 4);
      if (this.windup <= 0) { this.windup = 0; if (d <= I.reach + 5 + this.radius * 0.3) bite(this); }
      return;
    }
    if (sees) {
      if (d > I.reach * 0.8) { this.x += hx / d * I.speed * dt; this.z += hz / d * I.speed * dt; }
      this.yaw = turn(this.yaw, Math.atan2(hx, hz), dt * 3);
      if (d <= I.reach && this.cd <= 0) { this.cd = I.cooldown; this.windup = 0.7; }
    } else {                                                          // lurk in a slow circle round home
      this.ang += dt * (I.speed * 0.012);
      const gx = this.home.x + Math.cos(this.ang) * 55, gz = this.home.z + Math.sin(this.ang) * 55, ex = gx - this.x, ez = gz - this.z, ed = Math.hypot(ex, ez) || 1e-4;
      this.x += ex / ed * I.speed * 0.35 * dt; this.z += ez / ed * I.speed * 0.35 * dt;
      this.yaw = turn(this.yaw, Math.atan2(ex, ez), dt * 1.5);
    }
  }
}

// ---------- the world's sea ----------
/** Where the open sea is for the long voyage: a lane from the Land of E to the island of the Land of P. */
export const SEA_LANE = { x0: LAND_E_CENTER.x - 340, x1: LAND_E_CENTER.x + 340, zMax: LAND_P_CENTER.z + 380 };
/** The island of P (nothing sails closer than this). */
export const ISLAND_P_R = 235;

export interface FleetPlan { ships: { kind: ShipKind; route: { x: number; z: number }[] }[]; monsters: { kind: MonsterKind; home: { x: number; z: number } }[] }
export function fleetPlan(): FleetPlan {
  const E = LAND_E_CENTER, P = LAND_P_CENTER;
  const ships: FleetPlan['ships'] = [];
  // the sea off the Land of E
  ships.push({ kind: 'sloop', route: [{ x: E.x - 230, z: 285 }, { x: E.x - 40, z: 310 }, { x: E.x - 230, z: 335 }] });
  ships.push({ kind: 'sloop', route: [{ x: E.x + 60, z: 280 }, { x: E.x + 240, z: 310 }, { x: E.x + 60, z: 335 }] });
  ships.push({ kind: 'brig', route: [{ x: E.x - 120, z: 345 }, { x: E.x + 140, z: 350 }] });
  // the long lane: a ship or two every 200 m
  for (let i = 0; i < 9; i++) {
    const z = 470 + i * 140, a = i % 2 ? -1 : 1;
    ships.push({ kind: i % 3 === 1 ? 'sloop' : 'brig', route: [{ x: E.x + a * 230, z }, { x: E.x - a * 230, z: z + 50 }, { x: E.x + a * 60, z: z + 90 }] });
  }
  ships.push({ kind: 'galleon', route: [{ x: E.x - 200, z: 760 }, { x: E.x + 200, z: 820 }, { x: E.x, z: 880 }] });
  ships.push({ kind: 'galleon', route: [{ x: E.x + 220, z: 1240 }, { x: E.x - 220, z: 1290 }, { x: E.x, z: 1180 }] });
  // round the island of P
  for (let k = 0; k < 3; k++) {
    const pts = [0, 1, 2, 3, 4, 5, 6, 7].map((j) => { const a = (j / 8 + k / 3) * Math.PI * 2, r = 285 + (k === 2 ? 40 : 0); return { x: P.x + Math.cos(a) * r, z: P.z + Math.sin(a) * r }; });
    ships.push({ kind: k === 2 ? 'galleon' : 'brig', route: pts });
  }
  // the guard ships: they hunt the pirates
  ships.push({ kind: 'cutter', route: [{ x: E.x - 150, z: 300 }, { x: E.x + 150, z: 330 }] });
  ships.push({ kind: 'frigate', route: [{ x: E.x - 100, z: 560 }, { x: E.x + 160, z: 640 }, { x: E.x - 160, z: 700 }] });
  ships.push({ kind: 'cutter', route: [{ x: E.x + 150, z: 960 }, { x: E.x - 150, z: 1010 }] });
  ships.push({ kind: 'frigate', route: [{ x: E.x - 160, z: 1330 }, { x: E.x + 160, z: 1380 }, { x: E.x, z: 1300 }] });
  ships.push({ kind: 'frigate', route: [{ x: P.x + 260, z: P.z - 120 }, { x: P.x + 300, z: P.z + 60 }, { x: P.x + 240, z: P.z + 200 }] });
  const monsters: FleetPlan['monsters'] = [
    { kind: 'serpent', home: { x: E.x + 120, z: 560 } }, { kind: 'serpent', home: { x: E.x - 150, z: 980 } },
    { kind: 'serpent', home: { x: E.x + 100, z: 1420 } }, { kind: 'kraken', home: { x: E.x - 60, z: 700 } },
    { kind: 'kraken', home: { x: E.x + 40, z: 1100 } }, { kind: 'kraken', home: { x: P.x - 230, z: P.z - 250 } },
    { kind: 'shark', home: { x: E.x - 130, z: 380 } }, { kind: 'shark', home: { x: E.x + 160, z: 860 } }, { kind: 'shark', home: { x: E.x - 100, z: 1200 } }, { kind: 'shark', home: { x: P.x + 250, z: P.z - 330 } },
    { kind: 'jellyfish', home: { x: E.x + 60, z: 440 } }, { kind: 'jellyfish', home: { x: E.x - 180, z: 800 } }, { kind: 'jellyfish', home: { x: E.x + 120, z: 1160 } }, { kind: 'jellyfish', home: { x: E.x + 200, z: 1490 } },
    { kind: 'crab', home: { x: E.x - 40, z: 900 } }, { kind: 'crab', home: { x: E.x + 60, z: 1280 } },
    { kind: 'leviathan', home: { x: E.x - 110, z: 1390 } },
    ...PIRATE_ISLETS.map((i, k) => ({ kind: (k === 1 ? 'serpent' : 'kraken') as MonsterKind, home: { x: i.x + 90, z: i.z + 60 } })),
  ];
  return { ships, monsters };
}

/** A cannonball: friendly ones hit ships and monsters, the others hit the hero's ship. */
export function stepBall(b: Ball, dt: number, hero: { x: number; z: number; hp: number; radius?: number; takeDamage: (n: number) => void }, targets: SeaTarget[], onHit: (t: SeaTarget) => void) {
  if (b.done) return;
  const steps = Math.max(1, Math.ceil(b.speed * dt / 0.5)), h = b.speed * dt / steps;
  for (let i = 0; i < steps && !b.done; i++) {
    b.x += b.dx * h; b.z += b.dz * h; b.travelled += h;
    if (b.friendly) { for (const s of targets) if (!s.dead && Math.hypot(s.x - b.x, s.z - b.z) <= s.radius) { s.hurt(b.damage, true); onHit(s); b.done = true; break; } }
    else {
      for (const s of targets) if (!s.dead && Math.hypot(s.x - b.x, s.z - b.z) <= s.radius) { s.hurt(b.damage); onHit(s); b.done = true; break; }
      if (!b.done && b.hitsHero !== false && hero.hp > 0 && Math.hypot(hero.x - b.x, hero.z - b.z) <= (hero.radius ?? 3.5)) { hero.takeDamage(b.damage); b.done = true; }
    }
    if (b.travelled >= BALL_RANGE) b.done = true;
  }
}

// ---------- your own ship ----------
export interface ShipUpgrades { hull: number; guns: number; sails: number; crew: number }
export const freshShip = (): ShipUpgrades => ({ hull: 0, guns: 0, sails: 0, crew: 0 });
export const MAX_LEVEL = 3, MAX_CREW = 6;
export const UPGRADE_PRICE = { hull: [80, 170, 340], guns: [70, 150, 300], sails: [60, 130, 260] } as const;
/** A crewmate costs more with every one you hire: 100, 160, 220 ... coins. */
export const crewPrice = (have: number) => scaledPrice(100 + 60 * have);
/** What the next level of hull, guns or sails costs. */
export const upgradePrice = (what: 'hull' | 'guns' | 'sails', lvl: number) => scaledPrice(UPGRADE_PRICE[what][lvl] ?? 0);
/** What a paint, sail cloth, flag or figurehead costs. */
export const lookPrice = (o: { price: number }) => scaledPrice(o.price);
/** Damage that gets through: the hull gets stronger. */
export const hullFactor = (lvl: number) => [1, 0.75, 0.55, 0.4][Math.max(0, Math.min(3, lvl))];
export const gunDamage = (lvl: number) => [45, 70, 100, 140][Math.max(0, Math.min(3, lvl))];
export const gunCooldown = (lvl: number) => [0.8, 0.65, 0.5, 0.4][Math.max(0, Math.min(3, lvl))];
export const sailSpeed = (lvl: number) => [2.2, 2.8, 3.4, 4.0][Math.max(0, Math.min(3, lvl))];
export const shipScale = (lvl: number) => [1.2, 1.45, 1.7, 2.0][Math.max(0, Math.min(3, lvl))];
export const crewDamage = (guns: number) => 18 + guns * 8;
export const hullColour = (lvl: number) => [0x7a4a2a, 0x5a2a24, 0x24242c, 0xc9a040][Math.max(0, Math.min(3, lvl))];
export const CREW_RANGE = 60;
export const CREW_COOLDOWN = 3.4;

export function buyUpgrade(s: ShipUpgrades, what: 'hull' | 'guns' | 'sails' | 'crew', coins: number): { ok: boolean; cost: number; why?: string } {
  if (what === 'crew') {
    if (s.crew >= MAX_CREW) return { ok: false, cost: 0, why: 'Your ship is full of crew.' };
    const cost = crewPrice(s.crew);
    if (coins < cost) return { ok: false, cost, why: 'Not enough Lettercoin.' };
    s.crew++; return { ok: true, cost };
  }
  const lvl = s[what];
  if (lvl >= MAX_LEVEL) return { ok: false, cost: 0, why: 'Already the best.' };
  const cost = upgradePrice(what, lvl);
  if (coins < cost) return { ok: false, cost, why: 'Not enough Lettercoin.' };
  s[what]++; return { ok: true, cost };
}

// ---------- customizing your ship ----------
export interface LookOption { name: string; color: number; price: number }
/** Hull paint (the first is your hull's own colour for its level), sail cloth, flag and figurehead. */
export const PAINTS: LookOption[] = [{ name: 'Wood', color: 0, price: 0 }, { name: 'Red', color: 0xb02a2a, price: 20 }, { name: 'Blue', color: 0x2a5ab0, price: 20 }, { name: 'Green', color: 0x2a8a4a, price: 20 }, { name: 'White', color: 0xeeeef2, price: 25 }, { name: 'Purple', color: 0x7a3fb0, price: 25 }, { name: 'Gold', color: 0xd9a82a, price: 60 }];
export const SAILS: LookOption[] = [{ name: 'Cream', color: 0xf4ecd6, price: 0 }, { name: 'Red', color: 0xc23a2b, price: 15 }, { name: 'Blue', color: 0x3a6ac2, price: 15 }, { name: 'Black', color: 0x1c1c22, price: 20 }, { name: 'Green', color: 0x3aa05a, price: 15 }, { name: 'Pink', color: 0xe86fa6, price: 20 }];
export const FLAGS: LookOption[] = [{ name: 'Yellow', color: 0xe8b020, price: 0 }, { name: 'Black', color: 0x1c1c22, price: 10 }, { name: 'Red', color: 0xd02a2a, price: 10 }, { name: 'Rainbow', color: 0xff66cc, price: 30 }];
export const FIGURES: LookOption[] = [{ name: 'None', color: 0, price: 0 }, { name: 'Lion', color: 0xd9a030, price: 50 }, { name: 'Dragon', color: 0x2fa86a, price: 80 }, { name: 'Mermaid', color: 0x4fc3e8, price: 80 }];
export const LOOK_LISTS = { paint: PAINTS, sail: SAILS, flag: FLAGS, figure: FIGURES } as const;
export type LookKind = keyof typeof LOOK_LISTS;
export interface ShipLook { paint: number; sail: number; flag: number; figure: number; owned: string[] }
export const freshLook = (): ShipLook => ({ paint: 0, sail: 0, flag: 0, figure: 0, owned: [] });
/** Choose a look. Things you already own are free to switch back to; new things cost coins. */
export function chooseLook(l: ShipLook, kind: LookKind, idx: number, coins: number): { ok: boolean; cost: number; why?: string } {
  const opt = LOOK_LISTS[kind][idx];
  if (!opt) return { ok: false, cost: 0, why: 'No such thing.' };
  const key = kind + idx;
  if (opt.price === 0 || l.owned.includes(key)) { l[kind] = idx; return { ok: true, cost: 0 }; }
  const cost = lookPrice(opt);
  if (coins < cost) return { ok: false, cost, why: 'Not enough Lettercoin.' };
  l.owned.push(key); l[kind] = idx; return { ok: true, cost };
}
