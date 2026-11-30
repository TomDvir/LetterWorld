import { Enemy, type EnemyType, type HeroLike } from './enemy';
import { Target } from './target';
import type { Rng } from '../core/rng';
import { ARENA } from '../world/terrain';
import { inSafeZone } from '../world/zones';

export interface BossHero extends HeroLike { y: number; airHeight: number; stun(seconds: number): void }

export const STOMP_RADIUS = 8;
export const STOMP_WINDUP = 1.5;
export const STOMP_DAMAGE = 10;
export const STOMP_STUN = 1.0;
export const STOMP_COOLDOWN = 12;
export const ROAR_TIME = 1.5;

/**
 * The T-Rex, boss of the Land of A. Three attacks:
 *  - bite: 15 damage after a 1.1 s wind-up (step back to dodge it);
 *  - stomp: after a 1.5 s warning ring, everyone within 8 m on the ground takes 10 damage and is stunned 1 s (jump to dodge it);
 *  - roar at half health: calls a raptor.
 * It walks slower than the hero (4.5 against 6 m/s), so you can always walk away. (Made easier after the first playtest.)
 * It never respawns and never leaves the arena.
 */
export class Trex extends Enemy {
  roared = false;
  private stompCd = 8;
  private atkCd = 1;
  private t = 0;          // timer of the current phase
  private bite = 0;
  onSummon?: (type: EnemyType, x: number, z: number) => void;
  onStompStart?: (x: number, z: number, radius: number) => void;
  onStompHit?: (x: number, z: number, radius: number) => void;
  onRoar?: () => void;

  constructor(x: number, z: number) {
    super('trex', x, z);
    this.respawns = false;
  }

  /** Called when the hero was defeated: the boss heals and goes back to its place. */
  resetFight() {
    this.hp = this.maxHp; this.roared = false; this.phase = 'idle'; this.x = this.homeX; this.z = this.homeZ;
    this.stompCd = 8; this.atkCd = 2; this.kx = 0; this.kz = 0; this.stunTimer = 0;
  }

  override update(dt: number, hero?: HeroLike, rng?: Rng) {
    Target.prototype.update.call(this, dt);
    if (this.dead || !hero) return;
    const h = hero as BossHero;
    this.stompCd -= dt; this.atkCd -= dt;
    if (this.stunned) { if (this.phase === 'windup' || this.phase === 'stomp') this.phase = 'chase'; return; }

    const dx = h.x - this.x, dz = h.z - this.z;
    const d = Math.hypot(dx, dz) || 0.001;
    const ux = dx / d, uz = dz / d;
    const engaged = h.hp > 0 && d <= this.cfg.aggro && !inSafeZone(h.x, h.z);
    const move = (mx: number, mz: number, sp: number) => {
      this.x += mx * sp * dt; this.z += mz * sp * dt;
      // never leave the arena
      const ax = this.x - this.homeX, az = this.z - this.homeZ, ad = Math.hypot(ax, az);
      const lim = ARENA.r - 4;
      if (ad > lim) { this.x = this.homeX + (ax / ad) * lim; this.z = this.homeZ + (az / ad) * lim; }
      this.yaw = Math.atan2(mx, mz);
    };

    if (this.phase === 'roar') {
      this.t -= dt;
      if (this.t <= 0) {
        this.onSummon?.('raptor', this.x - 6, this.z + 4); // one raptor (it was two before the first playtest)
        this.phase = 'chase'; this.atkCd = 1;
      }
      return;
    }
    if (this.phase === 'stomp') {
      this.t -= dt;
      this.yaw = Math.atan2(ux, uz);
      if (this.t <= 0) {
        this.onStompHit?.(this.x, this.z, STOMP_RADIUS);
        if (d <= STOMP_RADIUS && h.airHeight < 0.7) { h.takeDamage(STOMP_DAMAGE); h.stun(STOMP_STUN); }
        this.phase = 'chase'; this.atkCd = 2;
      }
      return;
    }
    if (this.phase === 'windup') {
      this.t -= dt;
      this.yaw = Math.atan2(ux, uz);
      if (this.t <= 0) {
        if (d <= this.cfg.reach * 1.35) h.takeDamage(this.cfg.damage);
        this.phase = 'chase';
      }
      return;
    }
    if (!engaged) {
      this.phase = 'idle';
      const hd = Math.hypot(this.homeX - this.x, this.homeZ - this.z);
      if (hd > 1) move((this.homeX - this.x) / hd, (this.homeZ - this.z) / hd, 3);
      return;
    }
    this.phase = 'chase';
    if (!this.roared && this.hp <= this.maxHp / 2) {
      this.roared = true; this.phase = 'roar'; this.t = ROAR_TIME; this.onRoar?.();
      return;
    }
    if (this.stompCd <= 0 && d <= STOMP_RADIUS + 1) {
      this.phase = 'stomp'; this.t = STOMP_WINDUP; this.stompCd = STOMP_COOLDOWN;
      this.onStompStart?.(this.x, this.z, STOMP_RADIUS);
      return;
    }
    if (d > this.cfg.reach * 0.9) move(ux, uz, this.cfg.speed); else this.yaw = Math.atan2(ux, uz);
    if (d <= this.cfg.reach && this.atkCd <= 0) {
      this.phase = 'windup'; this.t = this.cfg.windup; this.atkCd = this.cfg.cooldown + this.cfg.windup;
    }
    void rng; void this.bite;
  }
}
