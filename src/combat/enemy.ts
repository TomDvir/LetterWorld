import enemyData from '../data/enemies.json';
import { Target } from './target';
import type { Rng } from '../core/rng';
import { inSafeZone } from '../world/zones';

export type EnemyType = keyof typeof enemyData;
export interface HeroLike { x: number; z: number; hp: number; takeDamage(n: number): number; }

export const RESPAWN_SECONDS = 90;
const LEASH = 35;

export type Phase = 'idle' | 'chase' | 'windup' | 'circle' | 'dash' | 'leap' | 'stomp' | 'roar';

/** An animal. Pure logic: moves, chases, attacks, drops, respawns. */
export class Enemy extends Target {
  type: EnemyType;
  cfg: (typeof enemyData)[EnemyType];
  homeX: number; homeZ: number;
  yaw = 0;
  phase: Phase = 'idle';
  private cd = 0;
  private windup = 0;
  private phaseT = 0;
  private leapCd = 0;
  private circleCd = 0;
  private dirX = 0; private dirZ = 0;
  private wanderT = 0; private wanderX = 0; private wanderZ = 0;
  private hit = false;
  respawnTimer = 0;
  respawns = true;
  /** Made for one fight (arena gladiators): taken out of the world after it is defeated. */
  temporary = false;
  removeAt = 0;
  /** How far from home it still chases. Fighters made for one fight (arena gladiators) never give up. */
  leash = LEASH;
  deathHandled = false;
  /** Height above the ground (dragonflies fly). */
  flyY = 0;

  constructor(type: EnemyType, x: number, z: number) {
    super(type, x, z, enemyData[type].hp);
    this.type = type;
    this.cfg = enemyData[type];
    this.homeX = x; this.homeZ = z;
    if ((this.cfg as any).flying) this.flyY = 1.4;
  }

  respawn() {
    this.hp = this.maxHp; this.dead = false; this.deathHandled = false; this.stunTimer = 0;
    this.x = this.homeX; this.z = this.homeZ; this.phase = 'idle'; this.cd = 1; this.windup = 0;
    this.kx = 0; this.kz = 0;
  }

  die() { this.dead = true; this.respawnTimer = RESPAWN_SECONDS; }

  override takeDamage(n: number) {
    const was = this.dead;
    super.takeDamage(n);
    if (!was && this.dead) this.respawnTimer = RESPAWN_SECONDS;
  }

  update(dt: number, hero?: HeroLike, rng?: Rng) {
    super.update(dt);
    if (this.dead) {
      if (this.respawns) {
        this.respawnTimer -= dt;
        if (this.respawnTimer <= 0) this.respawn();
      }
      return;
    }
    if (!hero) return;
    this.cd -= dt; this.leapCd -= dt; this.circleCd -= dt;
    if (this.stunned) { this.windup = 0; if (this.phase === 'windup') this.phase = 'chase'; return; }

    const dxh = hero.x - this.x, dzh = hero.z - this.z;
    const d = Math.hypot(dxh, dzh) || 0.0001;
    const ux = dxh / d, uz = dzh / d;
    const alive = hero.hp > 0;
    const homeD = Math.hypot(this.homeX - this.x, this.homeZ - this.z);
    const chasing = alive && d <= this.cfg.aggro && homeD < this.leash && !inSafeZone(hero.x, hero.z);

    // dragonflies dive when close
    if ((this.cfg as any).flying) {
      const goal = d < 5 && chasing ? 0.7 : 1.4;
      this.flyY += (goal - this.flyY) * Math.min(1, dt * 4);
    }

    const move = (dx: number, dz: number, sp: number) => {
      this.x += dx * sp * dt; this.z += dz * sp * dt;
      if (Math.abs(dx) + Math.abs(dz) > 0.01) this.yaw = Math.atan2(dx, dz);
    };

    // attack wind-up, then the hit lands if the hero is still close
    if (this.phase === 'windup') {
      this.yaw = Math.atan2(ux, uz);
      this.windup -= dt;
      if (this.windup <= 0) {
        if (d <= this.cfg.reach * 1.35) hero.takeDamage(this.cfg.damage);
        this.phase = 'chase';
      }
      return;
    }

    if (this.phase === 'leap') {
      this.phaseT -= dt;
      move(this.dirX, this.dirZ, 10);
      if (!this.hit && d <= this.cfg.reach + 0.4) { hero.takeDamage(this.cfg.damage); this.hit = true; }
      if (this.phaseT <= 0) { this.phase = 'chase'; this.cd = this.cfg.cooldown; }
      return;
    }

    if (this.phase === 'dash') {
      this.phaseT -= dt;
      move(this.dirX, this.dirZ, 11);
      if (!this.hit && d <= this.cfg.reach + 0.2) { hero.takeDamage(this.cfg.damage); this.hit = true; }
      if (this.phaseT <= 0) { this.phase = 'chase'; this.cd = this.cfg.cooldown; this.circleCd = 3; }
      return;
    }

    if (this.phase === 'circle') {
      this.phaseT -= dt;
      // walk around the hero at about 3.5 m
      const tx = -uz, tz = ux;
      const radial = (d - 3.5) * 0.8;
      move(tx + ux * radial, tz + uz * radial, 5);
      if (this.phaseT <= 0) {
        this.phase = 'dash'; this.phaseT = 0.5; this.hit = false;
        this.dirX = ux; this.dirZ = uz;
      }
      return;
    }

    if (!chasing) {
      this.phase = 'idle';
      // wander near home; walk home if far
      if (homeD > 8) { move((this.homeX - this.x) / homeD, (this.homeZ - this.z) / homeD, 3); return; }
      this.wanderT -= dt;
      if (this.wanderT <= 0) {
        const a = rng ? rng.range(0, Math.PI * 2) : 0;
        this.wanderX = Math.cos(a); this.wanderZ = Math.sin(a);
        this.wanderT = rng ? rng.range(2, 4) : 3;
        if (rng && rng.next() < 0.4) { this.wanderX = 0; this.wanderZ = 0; }
      }
      move(this.wanderX, this.wanderZ, 1.5);
      return;
    }

    this.phase = 'chase';
    if ((this.cfg as any).leap && this.leapCd <= 0 && d > 3 && d < 7) {
      this.phase = 'leap'; this.phaseT = 0.45; this.leapCd = 6; this.hit = false;
      this.dirX = ux; this.dirZ = uz;
      return;
    }
    if ((this.cfg as any).circle && this.circleCd <= 0 && d < 6 && d > 2.5) {
      this.phase = 'circle'; this.phaseT = 1.2;
      return;
    }
    if (d > this.cfg.reach * 0.9) move(ux, uz, this.cfg.speed);
    else this.yaw = Math.atan2(ux, uz);
    if (d <= this.cfg.reach && this.cd <= 0) {
      this.phase = 'windup'; this.windup = this.cfg.windup; this.cd = this.cfg.cooldown + this.cfg.windup;
    }
  }

  /** Coins dropped on defeat. */
  dropCoins(rng: Rng): number {
    const [a, b] = this.cfg.coins as [number, number];
    return rng.int(a, b);
  }
}
