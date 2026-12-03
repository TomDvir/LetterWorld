import weaponData from '../data/weapons.json';
import type { Target } from './target';

export type WeaponId = keyof typeof weaponData;
export const WEAPON_IDS = Object.keys(weaponData) as WeaponId[];
export const weaponInfo = (id: WeaponId) => weaponData[id] as { name: string; price: number; damage: number; reach?: number; range?: number; swing: number; kind: string; speed?: number; stun?: number; wild?: number; base?: string; gem?: number };

export interface AttackContext {
  x: number; z: number;
  /** Direction the hero aims (unit vector on the ground). */
  aimX: number; aimZ: number;
  targets: Target[];
  spawnProjectile: (p: Projectile) => void;
  onHit?: (t: Target, damage: number) => void;
  /** Random numbers from 0 to 1 (the minigun is a bit wild). Tests give their own. */
  rand?: () => number;
  /** Is there a wall, house or rock between two points? A blow cannot go through it. */
  blocked?: (x1: number, z1: number, x2: number, z2: number) => boolean;
}

const ENEMY_RADIUS = 0.7;
const CONE = Math.cos((70 * Math.PI) / 180);

/** A thrown stone from the sling. */
export class Projectile {
  travelled = 0;
  done = false;
  constructor(public x: number, public z: number, public dx: number, public dz: number, public damage: number, public range: number, public speed: number) {}

  update(dt: number, targets: Target[], onHit?: (t: Target, d: number) => void, solid?: (x: number, z: number) => boolean) {
    if (this.done) return;
    // move in small steps so fast stones cannot skip over a target
    const steps = Math.max(1, Math.ceil((this.speed * dt) / 0.4));
    const h = (this.speed * dt) / steps;
    for (let i = 0; i < steps && !this.done; i++) {
      this.x += this.dx * h; this.z += this.dz * h; this.travelled += h;
      for (const t of targets) {
        if (t.dead) continue;
        if (Math.hypot(t.x - this.x, t.z - this.z) <= 0.9) {
          t.takeDamage(this.damage); t.knock(this.x - this.dx, this.z - this.dz, 4);
          onHit?.(t, this.damage);
          this.done = true; break;
        }
      }
      if (!this.done && solid?.(this.x, this.z)) this.done = true;       // stopped by a wall, a rock or a tree trunk
      if (this.travelled >= this.range) this.done = true;
    }
  }
}

/** Which weapons the hero owns, which one is held, and swinging. */
export class Weapons {
  owned = new Set<WeaponId>(['club']);
  held: WeaponId = 'club';
  cooldown = 0;
  swingT = 0;

  update(dt: number) { this.cooldown = Math.max(0, this.cooldown - dt); this.swingT = Math.max(0, this.swingT - dt); }

  give(id: WeaponId) { this.owned.add(id); }
  hold(id: WeaponId): boolean { if (!this.owned.has(id)) return false; this.held = id; return true; }
  get info() { return weaponInfo(this.held); }

  /** Swing or shoot. Returns the targets hit (melee) or an empty list (sling). */
  attack(c: AttackContext): { ok: boolean; hits: Target[] } {
    if (this.cooldown > 0) return { ok: false, hits: [] };
    const w = this.info;
    this.cooldown = w.swing; this.swingT = w.swing;
    const hits: Target[] = [];
    if (w.kind === 'ranged') {
      let ax = c.aimX, az = c.aimZ;
      if (w.wild) {   // a bit wild: the shot is turned a little to one side
        const a = ((c.rand ?? Math.random)() * 2 - 1) * w.wild, cs = Math.cos(a), sn = Math.sin(a);
        ax = c.aimX * cs - c.aimZ * sn; az = c.aimX * sn + c.aimZ * cs;
      }
      c.spawnProjectile(new Projectile(c.x, c.z, ax, az, w.damage, w.range!, w.speed!));
      return { ok: true, hits };
    }
    for (const t of c.targets) {
      if (t.dead) continue;
      const dx = t.x - c.x, dz = t.z - c.z;
      const d = Math.hypot(dx, dz);
      if (d > w.reach! + ENEMY_RADIUS) continue;
      if (d > 0.01 && (dx * c.aimX + dz * c.aimZ) / d < CONE) continue; // behind or to the side
      if (c.blocked?.(c.x, c.z, t.x, t.z)) continue;                      // a wall is in the way
      t.takeDamage(w.damage); t.knock(c.x, c.z, 6);
      if (w.stun) t.tase(w.stun);
      c.onHit?.(t, w.damage);
      hits.push(t);
    }
    return { ok: true, hits };
  }
}
