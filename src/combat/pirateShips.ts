/**
 * Pirate ships on the sea of the Land of E. They sail back and forth, chase a hero who sails
 * nearby, and fire slow cannonballs. The hero's ship fires back (key/mouse attack while sailing).
 * Pure logic: no drawing here.
 */
import { LAND_E_CENTER } from '../world/lands';

export const SHIP_RADIUS = 7;
export const SHIP_HP = 120;
export const SHIP_RESPAWN = 90;
export const SHIP_SIGHT = 80;
export const SHIP_FIRE_RANGE = 55;
export const BALL_DAMAGE = 9;
export const BALL_SPEED = 16;
export const BALL_RANGE = 70;
export const HERO_BALL_DAMAGE = 45;

export interface Ball { x: number; z: number; dx: number; dz: number; speed: number; damage: number; friendly: boolean; travelled: number; done: boolean }

export class PirateShip {
  x: number; z: number; yaw = 0; hp = SHIP_HP; dead = false; respawnT = 0; hitFlash = 0; sinkT = 0; paid = false;
  private leg = 0; private cd = 3;
  constructor(public route: { x: number; z: number }[], public id: number) { this.x = route[0].x; this.z = route[0].z; }
  hurt(n: number) { if (this.dead) return; this.hp = Math.max(0, this.hp - n); this.hitFlash = 0.2; if (this.hp === 0) { this.dead = true; this.respawnT = SHIP_RESPAWN; this.sinkT = 0; } }
  /** Move, and maybe fire. `fire` gets the start and the direction of a cannonball. */
  update(dt: number, hero: { x: number; z: number; hp: number; sailing: boolean }, fire: (x: number, z: number, dx: number, dz: number) => void) {
    this.hitFlash = Math.max(0, this.hitFlash - dt);
    if (this.dead) {
      this.sinkT += dt; this.respawnT -= dt;
      if (this.respawnT <= 0) { this.dead = false; this.hp = SHIP_HP; this.x = this.route[0].x; this.z = this.route[0].z; this.leg = 0; this.sinkT = 0; this.paid = false; }
      return;
    }
    this.cd -= dt;
    const hx = hero.x - this.x, hz = hero.z - this.z, d = Math.hypot(hx, hz) || 1e-4;
    const sees = hero.sailing && hero.hp > 0 && d < SHIP_SIGHT;
    let tx: number, tz: number, sp = 6;
    if (sees) {
      // come to about 30 m, then sail round the hero
      if (d > 32) { tx = hero.x; tz = hero.z; sp = 8; } else { tx = this.x - hz * 0.8 + hx * (d - 30) * 0.05; tz = this.z + hx * 0.8 + hz * (d - 30) * 0.05; sp = 5; }
      if (d < SHIP_FIRE_RANGE && this.cd <= 0) { this.cd = 3.2; fire(this.x + hx / d * 8, this.z + hz / d * 8, hx / d, hz / d); }
    } else {
      const w = this.route[this.leg]; tx = w.x; tz = w.z;
      if (Math.hypot(tx - this.x, tz - this.z) < 8) this.leg = (this.leg + 1) % this.route.length;
    }
    const ex = tx - this.x, ez = tz - this.z, ed = Math.hypot(ex, ez) || 1e-4;
    this.x += ex / ed * sp * dt; this.z += ez / ed * sp * dt;
    const want = Math.atan2(ex, ez); let dy = want - this.yaw; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI;
    this.yaw += dy * Math.min(1, dt * 1.5);
  }
}

/** Where the pirates sail: lines across the open sea in the south of the Land of E. */
export function pirateRoutes(): { x: number; z: number }[][] {
  const C = LAND_E_CENTER;
  return [
    [{ x: C.x - 230, z: C.z + 275 }, { x: C.x - 40, z: C.z + 300 }, { x: C.x - 230, z: C.z + 320 }],
    [{ x: C.x + 60, z: C.z + 270 }, { x: C.x + 240, z: C.z + 300 }, { x: C.x + 60, z: C.z + 325 }],
    [{ x: C.x - 100, z: C.z + 330 }, { x: C.x + 120, z: C.z + 335 }],
  ];
}

export function stepBall(b: Ball, dt: number, hero: { x: number; z: number; hp: number; takeDamage: (n: number) => void }, ships: PirateShip[], onShipHit: (s: PirateShip) => void) {
  if (b.done) return;
  const steps = Math.max(1, Math.ceil(b.speed * dt / 0.5)), h = b.speed * dt / steps;
  for (let i = 0; i < steps && !b.done; i++) {
    b.x += b.dx * h; b.z += b.dz * h; b.travelled += h;
    if (b.friendly) { for (const s of ships) if (!s.dead && Math.hypot(s.x - b.x, s.z - b.z) <= SHIP_RADIUS) { s.hurt(b.damage); onShipHit(s); b.done = true; break; } }
    else if (hero.hp > 0 && Math.hypot(hero.x - b.x, hero.z - b.z) <= 3) { hero.takeDamage(b.damage); b.done = true; }
    if (b.travelled >= BALL_RANGE) b.done = true;
  }
}
