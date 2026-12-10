import enemyData from '../data/enemies.json';
import { Target } from './target';
import type { Rng } from '../core/rng';
import { inSafeZone } from '../world/zones';
import { scaledDamage, scaledHp } from '../core/balance';

export type EnemyType = keyof typeof enemyData;
/** A shot that flies by itself (the drone's spark). Called with where it starts, where it goes and how hard it hits. */
export type ShootFn = (x: number, z: number, dx: number, dz: number, damage: number, speed: number) => void;
export interface HeroLike { x: number; z: number; hp: number; takeDamage(n: number): number; }

export const RESPAWN_SECONDS = 90;
const LEASH = 35;

export type Phase = 'idle' | 'chase' | 'windup' | 'circle' | 'dash' | 'leap' | 'stomp' | 'roar' | 'special';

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
  /** A tough one (red glow): more health, hits harder, a bit faster, pays more. Now and then one is hidden among the normal ones. */
  elite = false;
  /** Height above the ground (dragonflies and drones fly). */
  flyY = 0;
  /** Set for shooters (drones): called when the shot leaves. */
  onShoot?: ShootFn;
  // ----- playing online (see src/net/shared.ts) -----
  /** The same name on every player's screen ('' while playing alone). */
  netId = '';
  /** Made at the start of the world (the host looks after these) and not by one player's quest. */
  isDefault = false;
  /** Who looks after it (0 = the host of the server). */
  ownerPid = 0;
  /** True on the screens that do not look after this enemy: it only shows what the owner says, and hits are sent to the owner. */
  puppet = false;
  tx = 0; tz = 0; tyaw = 0; tfly = 0;
  /** Did I hurt it myself (so the coins are mine)? And who else did, when I am the owner. */
  localDamaged = false; netDamage = false; hitters = new Set<number>(); killSent = false;
  onPuppetHit?: (n: number) => void;
  onPuppetStun?: (s: number) => void;

  /** A puppet glides to where the owner says it is. */
  glide(dt: number) {
    const k = 1 - Math.exp(-dt * 10);
    this.x += (this.tx - this.x) * k; this.z += (this.tz - this.z) * k;
    let d = this.tyaw - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); this.yaw += d * k;
    this.flyY += (this.tfly - this.flyY) * k;
    super.update(dt);
  }
  override stun(s: number) { if (this.puppet) { if (!this.dead) this.onPuppetStun?.(s); return; } super.stun(s); }
  override knock(fx: number, fz: number, st = 6) { if (!this.puppet) super.knock(fx, fz, st); }

  constructor(type: EnemyType, x: number, z: number) {
    super(type, x, z, scaledHp(enemyData[type].hp));
    this.type = type;
    this.cfg = { ...enemyData[type], damage: scaledDamage(enemyData[type].damage) } as (typeof enemyData)[EnemyType];
    this.homeX = x; this.homeZ = z;
    if ((this.cfg as any).flying) this.flyY = (this.cfg as any).hover ?? 1.4;
  }

  makeElite() {
    if (this.elite) return this;
    this.elite = true;
    const c = this.cfg as any, [a, b] = c.coins as [number, number];
    this.cfg = { ...c, damage: Math.round(c.damage * 1.5), speed: c.speed * 1.12, coins: [a * 3, b * 3] };
    this.maxHp = Math.round(this.maxHp * 2.2); this.hp = this.maxHp;
    return this;
  }

  respawn() {
    this.hp = this.maxHp; this.dead = false; this.deathHandled = false; this.stunTimer = 0;
    this.x = this.homeX; this.z = this.homeZ; this.phase = 'idle'; this.cd = 1; this.windup = 0;
    this.kx = 0; this.kz = 0;
  }

  die() { this.dead = true; this.respawnTimer = RESPAWN_SECONDS; }

  override takeDamage(n: number) {
    if (this.puppet) { if (this.dead || n <= 0) return; this.hitFlash = 0.15; this.localDamaged = true; this.onDamage?.(n); this.onPuppetHit?.(n); return; }
    if (!this.netDamage) this.localDamaged = true;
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
      const hover = (this.cfg as any).hover ?? 1.4;
      const goal = (this.cfg as any).shoot ? hover : d < 5 && chasing ? 0.7 : hover;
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
        const shoot = (this.cfg as any).shoot as { range: number; speed: number } | undefined;
        if (shoot) this.onShoot?.(this.x, this.z, ux, uz, this.cfg.damage, shoot.speed);   // a drone shoots a spark instead of hitting
        else if (d <= this.cfg.reach * 1.35) hero.takeDamage(this.cfg.damage);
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
    const shoot = (this.cfg as any).shoot as { range: number; speed: number } | undefined;
    if (shoot) {
      // a drone keeps its distance: comes closer than 9 m, backs off when closer than 5 m, shoots from up to `range`
      if (d > 9) move(ux, uz, this.cfg.speed); else if (d < 5) move(-ux, -uz, this.cfg.speed * 0.7); else this.yaw = Math.atan2(ux, uz);
      if (d <= shoot.range && this.cd <= 0) { this.phase = 'windup'; this.windup = this.cfg.windup; this.cd = this.cfg.cooldown + this.cfg.windup; }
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

/** A spark shot by a drone: slow, so it can be dodged by walking sideways or jumping. */
export class Spark {
  done = false;
  private travelled = 0;
  constructor(public x: number, public z: number, public dx: number, public dz: number, public damage: number, public speed: number, public range = 16) {}
  update(dt: number, hero: HeroLike & { airHeight?: number }) {
    if (this.done) return;
    const steps = Math.max(1, Math.ceil((this.speed * dt) / 0.4)), h = (this.speed * dt) / steps;
    for (let i = 0; i < steps && !this.done; i++) {
      this.x += this.dx * h; this.z += this.dz * h; this.travelled += h;
      if (hero.hp > 0 && (hero.airHeight ?? 0) < 1.2 && Math.hypot(hero.x - this.x, hero.z - this.z) <= 0.9) { hero.takeDamage(this.damage); this.done = true; }
      else if (this.travelled >= this.range) this.done = true;
    }
  }
}
