import { Enemy, type EnemyType, type HeroLike } from './enemy';
import { Target } from './target';
import type { Rng } from '../core/rng';
import { NEST_G, ARENA, COLOSSEUM, COVE, HIDEOUT, HILLFORT, LAIR, TOWER } from '../world/terrain';
import { FORT_P } from '../world/terrain';
import { BUNKER_I } from '../world/landI';
import { CASTLE_J } from '../world/landJ';
import { VOLCANO_H } from '../world/landH';
import { CASTLE_K } from '../world/landK';
import { PALACE_L } from '../world/landL';
import { FORTRESS_M } from '../world/landM';
import { ICEPAL_N } from '../world/landN';
import { TOWER_O } from '../world/landO';
import { TOMB_Q } from '../world/landQ';
import { FORT_R } from '../world/landR';
import { KRAAL_S } from '../world/landSafari';
import { CASTLE_T } from '../world/landT';
import { HOLD_U } from '../world/landU';
import { HALL_V } from '../world/landV';
import { TOWER_W } from '../world/landW';
import { SHIP_X } from '../world/landX';
import { DEN_Y } from '../world/landY';
import { SIDE } from '../world/sidePlaces';
import { inSafeZone } from '../world/zones';

export interface BossHero extends HeroLike { y: number; airHeight: number; stun(seconds: number): void }

export const STOMP_RADIUS = 8;
export const STOMP_WINDUP = 1.5;
export const STOMP_DAMAGE = 5;
export const STOMP_STUN = 1.0;
export const STOMP_COOLDOWN = 12;
export const ROAR_TIME = 1.5;

/** What makes each boss different: the area attack, who it calls for help, and how far it may wander from its place. */
export interface BossMoves {
  stompRadius: number; stompWindup: number; stompDamage: number; stompStun: number; stompCooldown: number;
  callTime: number; callType: EnemyType; callOffsets: [number, number][]; callText: string;
  leash: number; firstStompIn: number;
  /** The boss's very own power (every boss has a different one). */
  special?: SpecialKind; specialCooldown?: number;
}
/**
 * Each boss has its own power:
 *  charge (T-Rex): a running bite in a straight line, step aside or jump;
 *  guard (Crassus): raises his shield and takes almost no damage for 3 seconds: wait it out;
 *  coinshower (Bandit King): bags of coins crash down around you one after another;
 *  fire (Dragon): a cone of fire, walk sideways out of it;
 *  cannon (Captain Ebon): three cannonballs, each lands where you stood;
 *  quickdraw (Big Fargo): a fast straight shot after a tiny tell: jump or step aside;
 *  quake (Mammoth): three shock rings, bigger and bigger: jump each one;
 *  laser (Mega Robot): a long beam that stuns: jumping does not help, go sideways;
 *  volley (Napoleon): his cannons fire: one huge ring bursts out round him and another lands where you stand: run far away or jump the ring.
 */
export type SpecialKind = 'charge' | 'guard' | 'coinshower' | 'fire' | 'cannon' | 'quickdraw' | 'quake' | 'laser' | 'volley';
export const SPECIAL_INFO: Record<SpecialKind, { text: string; color: string }> = {
  charge: { text: 'CHARGE!', color: '#ffb84a' }, guard: { text: 'SHIELD UP!', color: '#9ad0ff' }, coinshower: { text: 'COIN SHOWER!', color: '#ffd23a' },
  fire: { text: 'FIRE!', color: '#ff7a1f' }, cannon: { text: 'CANNONS!', color: '#cfd6e2' }, quickdraw: { text: 'QUICK DRAW!', color: '#ffe27a' },
  quake: { text: 'QUAKE!', color: '#d9b88a' }, laser: { text: 'LASER!', color: '#6ad8ff' }, volley: { text: 'VOLLEY!', color: '#b08aff' },
};
export const TREX_MOVES: BossMoves = {
  stompRadius: STOMP_RADIUS, stompWindup: STOMP_WINDUP, stompDamage: STOMP_DAMAGE, stompStun: STOMP_STUN, stompCooldown: STOMP_COOLDOWN,
  callTime: ROAR_TIME, callType: 'raptor', callOffsets: [[-6, 4]], callText: 'ROAR!', leash: ARENA.r - 4, firstStompIn: 8, special: 'charge', specialCooldown: 11,
};
/** Champion Crassus: a sweep of his sword along the ground (jump over it) and a call for two gladiators at half health. (Made a bit harder after playtest 3.) */
export const CHAMPION_MOVES: BossMoves = {
  stompRadius: 6, stompWindup: 1.2, stompDamage: 8, stompStun: 1, stompCooldown: 9,
  callTime: 1.2, callType: 'gladiator', callOffsets: [[-6, -3], [-6, 3]], callText: 'GLADIATORS, TO ME!', leash: 26, firstStompIn: 8, special: 'guard', specialCooldown: 14,
};

/** The Bandit King: a club slam (the normal attack), a ground smash you jump over, and two thieves at half health. */
export const KING_MOVES: BossMoves = {
  stompRadius: 6.5, stompWindup: 1.3, stompDamage: 8, stompStun: 1, stompCooldown: 9,
  callTime: 1.2, callType: 'thief', callOffsets: [[-6, -3], [-6, 3]], callText: 'THIEVES, TO ME!', leash: 20, firstStompIn: 8, special: 'coinshower', specialCooldown: 12,
};

/** The Dragon: a tail sweep (the ground attack you jump over), claws as the normal attack, and two goblins at half health. */
export const DRAGON_MOVES: BossMoves = {
  stompRadius: 7.5, stompWindup: 1.4, stompDamage: 9, stompStun: 1, stompCooldown: 9,
  callTime: 1.3, callType: 'goblin', callOffsets: [[-7, -3], [-7, 3]], callText: 'GOBLINS, TO ME!', leash: 28, firstStompIn: 8, special: 'fire', specialCooldown: 10,
};

/** Captain Ebon: a cutlass slash (the normal attack), a cannon broadside you jump over, and two pirates at half health. */
export const CAPTAIN_MOVES: BossMoves = {
  stompRadius: 7, stompWindup: 1.3, stompDamage: 9, stompStun: 1, stompCooldown: 9,
  callTime: 1.2, callType: 'pirate', callOffsets: [[-6, -3], [-6, 3]], callText: 'PIRATES, TO ME!', leash: 26, firstStompIn: 8, special: 'cannon', specialCooldown: 12,
};

/** Blackbeard: a heavy cutlass slash (the normal attack), a cannon broadside you jump over, and two pirates at half health. */
export const BLACKBEARD_MOVES: BossMoves = {
  stompRadius: 8, stompWindup: 1.2, stompDamage: 11, stompStun: 1, stompCooldown: 8,
  callTime: 1.1, callType: 'pirate', callOffsets: [[-6, -3], [-6, 3], [0, -7]], callText: 'MY CREW, TO ME!', leash: 30, firstStompIn: 7, special: 'cannon', specialCooldown: 10,
};

/** Baron Ironwing: a heavy sword slash (the normal attack), a cannon barrage you jump over or run from, and three troopers at half health. */
export const BARON_MOVES: BossMoves = {
  stompRadius: 8, stompWindup: 1.2, stompDamage: 12, stompStun: 1, stompCooldown: 8,
  callTime: 1.1, callType: 'trooper', callOffsets: [[-6, -3], [-6, 3], [0, -7]], callText: 'TROOPERS, ADVANCE!', leash: 30, firstStompIn: 7, special: 'cannon', specialCooldown: 10,
};

/** Big Fargo: a double revolver pistol-whip (the normal attack), a dynamite blast you jump over, and two outlaws at half health. */
export const FARGO_MOVES: BossMoves = {
  stompRadius: 7.5, stompWindup: 1.3, stompDamage: 9, stompStun: 1, stompCooldown: 9,
  callTime: 1.2, callType: 'outlaw', callOffsets: [[-6, -3], [-6, 3]], callText: 'BOYS, GET HIM!', leash: 26, firstStompIn: 8, special: 'quickdraw', specialCooldown: 8,
};

/** Napoleon: a claw swipe (the normal attack), a stomp you jump over, and two soldiers at half health. */
export const NAPOLEON_MOVES: BossMoves = {
  stompRadius: 7.5, stompWindup: 1.3, stompDamage: 9, stompStun: 1, stompCooldown: 9,
  callTime: 1.2, callType: 'grenadier', callOffsets: [[-6, -3], [-6, 3]], callText: 'GRENADIERS, FORWARD!', leash: 26, firstStompIn: 8, special: 'volley', specialCooldown: 11,
};

/** The Mammoth: a trunk slam (the normal attack), a stomp you jump over, and two boars at half health. */
export const MAMMOTH_MOVES: BossMoves = {
  stompRadius: 7, stompWindup: 1.4, stompDamage: 7, stompStun: 1, stompCooldown: 11,
  callTime: 1.2, callType: 'boar', callOffsets: [[-6, -3], [-6, 3]], callText: 'WILD BOARS!', leash: 25, firstStompIn: 8, special: 'quake', specialCooldown: 13,
};

/** The Mega Robot: a fist slam (the normal attack), a stomp wave you jump over, and two small robots at half health. */
export const MEGA_MOVES: BossMoves = {
  stompRadius: 7, stompWindup: 1.4, stompDamage: 8, stompStun: 1, stompCooldown: 8,
  callTime: 1.2, callType: 'smallrobot', callOffsets: [[-6, -3], [-6, 3]], callText: 'REINFORCEMENTS!', leash: 24, firstStompIn: 8, special: 'laser', specialCooldown: 11,
};

/**
 * The T-Rex, boss of the Land of A. Three attacks:
 *  - bite: 10 damage after a 1.1 s wind-up (step back to dodge it);
 *  - stomp: after a 1.5 s warning ring, everyone within 8 m on the ground takes 5 damage and is stunned 1 s (jump to dodge it);
 *  - roar at half health: calls a raptor.
 * It walks slower than the hero (4.5 against 6 m/s), so you can always walk away. (Made easier after the first playtest.)
 * It never respawns and never leaves the arena.
 */
export class Trex extends Enemy {
  moves: BossMoves;
  roared = false;
  private stompCd: number;
  private atkCd = 1;
  private t = 0;          // timer of the current phase
  private bite = 0;
  onSummon?: (type: EnemyType, x: number, z: number) => void;
  onStompStart?: (x: number, z: number, radius: number) => void;
  onStompHit?: (x: number, z: number, radius: number) => void;
  onRoar?: () => void;
  /** A special power: a warning ring (x, z, radius, seconds), a ring that hits, and the power itself (for pictures and sounds). */
  onWarn?: (x: number, z: number, radius: number, seconds: number) => void;
  onBlast?: (x: number, z: number, radius: number) => void;
  onSpecial?: (kind: SpecialKind, x: number, z: number, dx: number, dz: number, range: number, stage: 'tell' | 'fire') => void;
  private specialCd = 6;
  private spKind: SpecialKind | null = null;
  private spDir = { x: 0, z: 1 };
  private guardT = 0;
  private pending: { t: number; x: number; z: number; r: number; dmg: number; stun: number }[] = [];
  /** True while the boss holds his shield up (hits do almost nothing). */
  get guarding() { return this.guardT > 0; }
  override takeDamage(n: number) { return super.takeDamage(this.guardT > 0 ? Math.max(1, Math.round(n * 0.15)) : n); }

  constructor(x: number, z: number, moves: BossMoves = TREX_MOVES, type: EnemyType = 'trex') {
    super(type, x, z);
    this.moves = moves;
    this.stompCd = moves.firstStompIn; this.specialCd = (moves.specialCooldown ?? 10) * 0.6;
    this.respawns = false;
    this.taseRest = 4;   // a boss cannot be stun-locked with a taser
  }

  /** Called when the hero was defeated: the boss heals and goes back to its place. */
  resetFight() {
    this.hp = this.maxHp; this.roared = false; this.phase = 'idle'; this.x = this.homeX; this.z = this.homeZ;
    this.stompCd = this.moves.firstStompIn; this.atkCd = 2; this.kx = 0; this.kz = 0; this.stunTimer = 0;
    this.pending = []; this.guardT = 0; this.spKind = null; this.specialCd = (this.moves.specialCooldown ?? 10) * 0.6;
  }

  override update(dt: number, hero?: HeroLike, rng?: Rng) {
    Target.prototype.update.call(this, dt);
    if (this.dead || !hero) return;
    const h = hero as BossHero;
    this.stompCd -= dt; this.atkCd -= dt; this.specialCd -= dt; this.guardT = Math.max(0, this.guardT - dt);
    for (const p of this.pending) {                                    // rings that were called earlier fall now
      p.t -= dt;
      if (p.t <= 0) { this.onBlast?.(p.x, p.z, p.r); if (Math.hypot(h.x - p.x, h.z - p.z) <= p.r && h.airHeight < 0.7 && h.hp > 0) { h.takeDamage(p.dmg); if (p.stun) h.stun(p.stun); } }
    }
    this.pending = this.pending.filter((p) => p.t > 0);
    if (this.stunned) { if (this.phase === 'windup' || this.phase === 'stomp') this.phase = 'chase'; return; }

    const dx = h.x - this.x, dz = h.z - this.z;
    const d = Math.hypot(dx, dz) || 0.001;
    const ux = dx / d, uz = dz / d;
    const engaged = h.hp > 0 && d <= this.cfg.aggro && !inSafeZone(h.x, h.z);
    const move = (mx: number, mz: number, sp: number) => {
      this.x += mx * sp * dt; this.z += mz * sp * dt;
      // never leave the arena
      const ax = this.x - this.homeX, az = this.z - this.homeZ, ad = Math.hypot(ax, az);
      const lim = this.moves.leash;
      if (ad > lim) { this.x = this.homeX + (ax / ad) * lim; this.z = this.homeZ + (az / ad) * lim; }
      this.yaw = Math.atan2(mx, mz);
    };

    if (this.phase === 'roar') {
      this.t -= dt;
      if (this.t <= 0) {
        for (const [ox, oz] of this.moves.callOffsets) this.onSummon?.(this.moves.callType, this.x + ox, this.z + oz); // one helper (the T-Rex had two raptors before the first playtest)
        this.phase = 'chase'; this.atkCd = 1;
      }
      return;
    }
    if (this.phase === 'special') {
      if (this.runSpecial(dt, h, ux, uz, d)) { this.phase = 'chase'; this.atkCd = 1.5; }
      return;
    }
    if (this.phase === 'stomp') {
      this.t -= dt;
      this.yaw = Math.atan2(ux, uz);
      if (this.t <= 0) {
        this.onStompHit?.(this.x, this.z, this.moves.stompRadius);
        if (d <= this.moves.stompRadius && h.airHeight < 0.7) { h.takeDamage(this.moves.stompDamage); h.stun(this.moves.stompStun); }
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
      this.roared = true; this.phase = 'roar'; this.t = this.moves.callTime; this.onRoar?.();
      return;
    }
    if (this.moves.special && this.specialCd <= 0 && d <= this.specialRange() && this.stompCd > 1.5) {
      this.beginSpecial(ux, uz, d);
      return;
    }
    if (this.stompCd <= 0 && d <= this.moves.stompRadius + 1) {
      this.phase = 'stomp'; this.t = this.moves.stompWindup; this.stompCd = this.moves.stompCooldown;
      this.onStompStart?.(this.x, this.z, this.moves.stompRadius);
      return;
    }
    if (d > this.cfg.reach * 0.9) move(ux, uz, this.cfg.speed); else this.yaw = Math.atan2(ux, uz);
    if (d <= this.cfg.reach && this.atkCd <= 0) {
      this.phase = 'windup'; this.t = this.cfg.windup; this.atkCd = this.cfg.cooldown + this.cfg.windup;
    }
    void rng; void this.bite;
  }

  private specialRange() { const k = this.moves.special; return k === 'charge' ? 16 : k === 'fire' ? 13 : k === 'laser' ? 24 : k === 'quickdraw' ? 22 : k === 'cannon' || k === 'coinshower' ? 24 : k === 'quake' ? 10 : k === 'volley' ? 16 : 14; }
  private spT = 0; private spStage = 0;
  private beginSpecial(ux: number, uz: number, d: number) {
    const k = this.moves.special!;
    this.spKind = k; this.spStage = 0; this.spDir = { x: ux, z: uz }; this.phase = 'special';
    this.specialCd = this.moves.specialCooldown ?? 10; this.yaw = Math.atan2(ux, uz);
    this.spT = k === 'charge' ? 0.9 : k === 'fire' ? 0.9 : k === 'laser' ? 1.2 : k === 'quickdraw' ? 0.5 : k === 'guard' ? 0.5 : 0.7;
    this.onSpecial?.(k, this.x, this.z, ux, uz, Math.min(d, this.specialRange()), 'tell');
  }
  /** Runs the special power; true when it is over. */
  private runSpecial(dt: number, h: BossHero, ux: number, uz: number, d: number): boolean {
    const k = this.spKind!, dir = this.spDir;
    this.spT -= dt;
    if (k !== 'charge' || this.spStage === 0) this.yaw = Math.atan2(dir.x, dir.z);
    const across = (len: number, half: number) => { const rx = h.x - this.x, rz = h.z - this.z, f = rx * dir.x + rz * dir.z, l = Math.abs(rx * dir.z - rz * dir.x); return f > 0 && f < len && l < half; };
    if (k === 'charge') {
      if (this.spStage === 0 && this.spT <= 0) { this.spStage = 1; this.spT = 0.75; this.onSpecial?.(k, this.x, this.z, dir.x, dir.z, 14, 'fire'); }
      else if (this.spStage === 1) {
        const sp = 17;
        this.x += dir.x * sp * dt; this.z += dir.z * sp * dt;
        const ax = this.x - this.homeX, az = this.z - this.homeZ, ad = Math.hypot(ax, az);
        if (ad > this.moves.leash) { this.x = this.homeX + ax / ad * this.moves.leash; this.z = this.homeZ + az / ad * this.moves.leash; this.spT = 0; }
        if (d < 2.4 && h.airHeight < 0.7 && !this.spHit) { this.spHit = true; h.takeDamage(this.cfg.damage + 4); h.stun(1); }
        if (this.spT <= 0) { this.spHit = false; return true; }
      }
      return false;
    }
    if (k === 'guard') {
      if (this.spT <= 0) { this.guardT = 3; this.onSpecial?.(k, this.x, this.z, dir.x, dir.z, 3, 'fire'); return true; }
      return false;
    }
    if (this.spT > 0) return false;
    if (k === 'coinshower') {
      this.onSpecial?.(k, this.x, this.z, dir.x, dir.z, 6, 'fire');
      for (let i = 0; i < 6; i++) { const a = i * 2.4, r = i === 0 ? 0 : 2 + (i % 3) * 2.2, x = h.x + Math.cos(a) * r, z = h.z + Math.sin(a) * r; this.pending.push({ t: 1.1 + i * 0.28, x, z, r: 2.5, dmg: 7, stun: 0 }); this.onWarn?.(x, z, 2.5, 1.1 + i * 0.28); }
    } else if (k === 'cannon') {
      this.onSpecial?.(k, this.x, this.z, dir.x, dir.z, 8, 'fire');
      for (let i = 0; i < 3; i++) { this.pending.push({ t: 1.2 + i * 0.7, x: h.x, z: h.z, r: 3.4, dmg: 9, stun: 0.4 }); this.onWarn?.(h.x, h.z, 3.4, 1.2 + i * 0.7); }
    } else if (k === 'quake') {
      this.onSpecial?.(k, this.x, this.z, dir.x, dir.z, 12, 'fire');
      [4.5, 8.5, 12.5].forEach((r, i) => { this.pending.push({ t: 0.5 + i * 0.7, x: this.x, z: this.z, r, dmg: 7, stun: 0.5 }); this.onWarn?.(this.x, this.z, r, 0.5 + i * 0.7); });
    } else if (k === 'fire') {
      this.onSpecial?.(k, this.x, this.z, dir.x, dir.z, 13, 'fire');
      const rx = h.x - this.x, rz = h.z - this.z, dd = Math.hypot(rx, rz) || 1, cos = (rx * dir.x + rz * dir.z) / dd;
      if (dd < 14 && cos > 0.9) h.takeDamage(10);
    } else if (k === 'quickdraw') {
      this.onSpecial?.(k, this.x, this.z, dir.x, dir.z, 22, 'fire');
      if (across(22, 1.0) && h.airHeight < 0.7) h.takeDamage(9);
    } else if (k === 'volley') {
      this.onSpecial?.(k, this.x, this.z, dir.x, dir.z, 13, 'fire');
      this.pending.push({ t: 0.9, x: this.x, z: this.z, r: 13, dmg: 9, stun: 0.8 }); this.onWarn?.(this.x, this.z, 13, 0.9);
      this.pending.push({ t: 1.5, x: h.x, z: h.z, r: 4, dmg: 8, stun: 1 }); this.onWarn?.(h.x, h.z, 4, 1.5);
    } else if (k === 'laser') {
      this.onSpecial?.(k, this.x, this.z, dir.x, dir.z, 24, 'fire');
      if (across(24, 1.5)) { h.takeDamage(11); h.stun(0.7); }
    }
    return true;
  }
  private spHit = false;
}


/** Champion Crassus, boss of the Colosseum. Works like the T-Rex (sword swing, sweep along the ground, a call for help) with his own numbers. */
export class Champion extends Trex {
  constructor(x: number = COLOSSEUM.x, z: number = COLOSSEUM.z) { super(x, z, CHAMPION_MOVES, 'crassus'); }
}

/** The Mega Robot, boss of the Land of Z. Works like the T-Rex with its own numbers; it stands on the Tower Plaza south of the Central Tower. */
export class MegaRobot extends Trex {
  constructor(x: number = TOWER.x, z: number = TOWER.z + 28) { super(x, z, MEGA_MOVES, 'megarobot'); }
}

/** The Bandit King, boss of the Land of B. Works like the T-Rex with his own numbers; he stands on top of the Hillfort. */
export class BanditKing extends Trex {
  constructor(x: number = HILLFORT.x, z: number = HILLFORT.z) { super(x, z, KING_MOVES, 'banditking'); }
}

/** The Dragon, boss of the Land of D. Works like the T-Rex with his own numbers; he waits in front of his cave at Dragon's Peak. */
export class Dragon extends Trex {
  constructor(x: number = LAIR.x, z: number = LAIR.z) { super(x, z, DRAGON_MOVES, 'dragon'); }
}

/** Captain Ebon, the pirate boss of the Land of E. Works like the T-Rex with his own numbers; he waits at the Pirate Cove. */
export class PirateCaptain extends Trex {
  constructor(x: number = COVE.x, z: number = COVE.z) { super(x, z, CAPTAIN_MOVES, 'piratecaptain'); }
}

/** Blackbeard, the pirate king of the Land of P. Works like the T-Rex with his own numbers; he waits on top of the Skull Fortress. */
export class Blackbeard extends Trex {
  constructor(x: number = FORT_P.x, z: number = FORT_P.z) { super(x, z, BLACKBEARD_MOVES, 'blackbeard'); }
}

/** Baron Ironwing, the flying ace and general of the Land of I. Works like the T-Rex with his own numbers; he waits in his bunker. */
export class Baron extends Trex {
  constructor(x: number = BUNKER_I.x, z: number = BUNKER_I.z + 12) { super(x, z, BARON_MOVES, 'baron'); }
}

/** Shogun Jakuro: a heavy katana slash (the normal attack), a ground-shaking stomp you jump over, a rolling quake, and three samurai at half health. */
export const SHOGUN_MOVES: BossMoves = {
  stompRadius: 8, stompWindup: 1.2, stompDamage: 12, stompStun: 1, stompCooldown: 8,
  callTime: 1.1, callType: 'samurai', callOffsets: [[-6, -3], [-6, 3], [0, -7]], callText: 'SAMURAI, TO ME!', leash: 30, firstStompIn: 7, special: 'quake', specialCooldown: 11,
};

/** Shogun Jakuro, the warlord of the Land of J. Works like the T-Rex with his own numbers; he waits in his castle. */
export class Shogun extends Trex {
  constructor(x: number = CASTLE_J.x, z: number = CASTLE_J.z + 12) { super(x, z, SHOGUN_MOVES, 'shogun'); }
}

/** Hakoa the Lava Giant: a heavy hammer swing, a ground-shaking stomp you jump over, a rolling quake, and three fire dancers at half health. */
export const HAKOA_MOVES: BossMoves = {
  stompRadius: 8, stompWindup: 1.2, stompDamage: 12, stompStun: 1, stompCooldown: 8,
  callTime: 1.1, callType: 'firedancer', callOffsets: [[-6, -3], [-6, 3], [0, -7]], callText: 'FIRE DANCERS, TO ME!', leash: 30, firstStompIn: 7, special: 'quake', specialCooldown: 11,
};

/** Hakoa, the lava giant of the Land of H. Works like the T-Rex with his own numbers; he waits at the foot of his volcano. */
export class Hakoa extends Trex {
  constructor(x: number = VOLCANO_H.x, z: number = VOLCANO_H.z + 12) { super(x, z, HAKOA_MOVES, 'hakoa'); }
}

/** Big Fargo, the outlaw boss of the Land of F. Works like the T-Rex with his own numbers; he waits at the end of the Gold Canyon. */
export class OutlawBoss extends Trex {
  constructor(x: number = HIDEOUT.x, z: number = HIDEOUT.z) { super(x, z, FARGO_MOVES, 'outlawboss'); }
}

/** Emperor Napoleon, the boss of the Land of G. Works like the T-Rex with his own numbers; he waits in his camp at the end of the Great Battlefield. */
export class NapoleonBoss extends Trex {
  constructor(x: number = NEST_G.x, z: number = NEST_G.z) { super(x, z, NAPOLEON_MOVES, 'napoleon'); }
}

/** The Mammoth of the great mammoth hunt (Land of A). Works like the T-Rex with its own numbers; it stands at the Quiet Meadow. */
export class Mammoth extends Trex {
  constructor(x: number = SIDE.mammoth.x, z: number = SIDE.mammoth.z) { super(x, z, MAMMOTH_MOVES, 'mammoth'); }
}

/** Kragor the Black Knight: a huge sword swing, a shield-slam stomp you jump over, a rolling shockwave, and three black knights at half health. */
export const KRAGOR_MOVES: BossMoves = {
  stompRadius: 8, stompWindup: 1.2, stompDamage: 13, stompStun: 1, stompCooldown: 8,
  callTime: 1.1, callType: 'blackknight', callOffsets: [[-6, -3], [-6, 3], [0, -7]], callText: 'BLACK KNIGHTS, TO ME!', leash: 30, firstStompIn: 7, special: 'quake', specialCooldown: 11,
};

/** Kragor, the black knight of the Land of K. Works like the T-Rex with his own numbers; he waits at the gate of his castle keep. */
export class Kragor extends Trex {
  constructor(x: number = CASTLE_K.x, z: number = CASTLE_K.z + 12) { super(x, z, KRAGOR_MOVES, 'kragor'); }
}

/** Lorcan the Drowned King: a huge trident swing, a shield-slam stomp you jump over, a rolling shockwave, and three shell knights at half health. */
export const LORCAN_MOVES: BossMoves = {
  stompRadius: 8, stompWindup: 1.2, stompDamage: 13, stompStun: 1, stompCooldown: 8,
  callTime: 1.1, callType: 'shellknight', callOffsets: [[-6, -3], [-6, 3], [0, -7]], callText: "SHELL KNIGHTS, TO ME!", leash: 30, firstStompIn: 7, special: 'quake', specialCooldown: 11,
};

/** lorcan, the boss of the Land of L. Works like the T-Rex with his own numbers. */
export class Lorcan extends Trex {
  constructor(x: number = PALACE_L.x, z: number = PALACE_L.z + 12) { super(x, z, LORCAN_MOVES, 'lorcan'); }
}

/** Major Mauler: a huge hammer swing, a ground-shaking stomp you jump over, a rolling shockwave, and three mech guards at half health. */
export const MAULER_MOVES: BossMoves = {
  stompRadius: 8, stompWindup: 1.2, stompDamage: 13, stompStun: 1, stompCooldown: 8,
  callTime: 1.1, callType: 'mechguard', callOffsets: [[-6, -3], [-6, 3], [0, -7]], callText: "MECH GUARDS, TO ME!", leash: 30, firstStompIn: 7, special: 'quake', specialCooldown: 11,
};

/** mauler, the boss of the Land of M. Works like the T-Rex with his own numbers. */
export class Mauler extends Trex {
  constructor(x: number = FORTRESS_M.x, z: number = FORTRESS_M.z + 12) { super(x, z, MAULER_MOVES, 'mauler'); }
}

/** Norgul the Frost King: a huge hammer swing, a ground-shaking stomp you jump over, a rolling shockwave, and three frost guards at half health. */
export const NORGUL_MOVES: BossMoves = {
  stompRadius: 8, stompWindup: 1.2, stompDamage: 13, stompStun: 1, stompCooldown: 8,
  callTime: 1.1, callType: 'frostguard', callOffsets: [[-6, -3], [-6, 3], [0, -7]], callText: "FROST GUARDS, TO ME!", leash: 30, firstStompIn: 7, special: 'quake', specialCooldown: 11,
};

/** norgul, the boss of the Land of N. Works like the T-Rex with his own numbers. */
export class Norgul extends Trex {
  constructor(x: number = ICEPAL_N.x, z: number = ICEPAL_N.z + 12) { super(x, z, NORGUL_MOVES, 'norgul'); }
}

/** Orrin the Owl King: a huge hammer swing, a ground-shaking stomp you jump over, a rolling shockwave, and three gourd knights at half health. */
export const ORRIN_MOVES: BossMoves = {
  stompRadius: 8, stompWindup: 1.2, stompDamage: 13, stompStun: 1, stompCooldown: 8,
  callTime: 1.1, callType: 'gourdknight', callOffsets: [[-6, -3], [-6, 3], [0, -7]], callText: "GOURD KNIGHTS, TO ME!", leash: 30, firstStompIn: 7, special: 'quake', specialCooldown: 11,
};

/** orrin, the boss of the Land of O. Works like the T-Rex with his own numbers. */
export class Orrin extends Trex {
  constructor(x: number = TOWER_O.x, z: number = TOWER_O.z + 12) { super(x, z, ORRIN_MOVES, 'orrin'); }
}

/** Qazar the Scorpion King: a huge hammer swing, a ground-shaking stomp you jump over, a rolling shockwave, and three jackal guards at half health. */
export const QAZAR_MOVES: BossMoves = {
  stompRadius: 8, stompWindup: 1.2, stompDamage: 13, stompStun: 1, stompCooldown: 8,
  callTime: 1.1, callType: 'jackalguard', callOffsets: [[-6, -3], [-6, 3], [0, -7]], callText: "JACKAL GUARDS, TO ME!", leash: 30, firstStompIn: 7, special: 'quake', specialCooldown: 11,
};

/** qazar, the boss of the Land of Q. Works like the T-Rex with his own numbers. */
export class Qazar extends Trex {
  constructor(x: number = TOMB_Q.x, z: number = TOMB_Q.z + 12) { super(x, z, QAZAR_MOVES, 'qazar'); }
}

/** Rokko the Jungle King: a huge hammer swing, a ground-shaking stomp you jump over, a rolling shockwave, and three jungle stalkers at half health. */
export const ROKKO_MOVES: BossMoves = {
  stompRadius: 8, stompWindup: 1.2, stompDamage: 13, stompStun: 1, stompCooldown: 8,
  callTime: 1.1, callType: 'junglestalker', callOffsets: [[-6, -3], [-6, 3], [0, -7]], callText: "JUNGLE STALKERS, TO ME!", leash: 30, firstStompIn: 7, special: 'quake', specialCooldown: 11,
};

/** rokko, the boss of the Land of R. Works like the T-Rex with his own numbers. */
export class Rokko extends Trex {
  constructor(x: number = FORT_R.x, z: number = FORT_R.z + 12) { super(x, z, ROKKO_MOVES, 'rokko'); }
}

/** Sabu the Savanna King: a huge hammer swing, a ground-shaking stomp you jump over, a rolling shockwave, and three thorn guards at half health. */
export const SABU_MOVES: BossMoves = {
  stompRadius: 8, stompWindup: 1.2, stompDamage: 13, stompStun: 1, stompCooldown: 8,
  callTime: 1.1, callType: 'thornguard', callOffsets: [[-6, -3], [-6, 3], [0, -7]], callText: "THORN GUARDS, TO ME!", leash: 30, firstStompIn: 7, special: 'quake', specialCooldown: 11,
};

/** sabu, the boss of the Land of S. Works like the T-Rex with his own numbers. */
export class Sabu extends Trex {
  constructor(x: number = KRAAL_S.x, z: number = KRAAL_S.z + 12) { super(x, z, SABU_MOVES, 'sabu'); }
}

/** Tobor the Toy King: a huge hammer swing, a ground-shaking stomp you jump over, a rolling shockwave, and three tin captains at half health. */
export const TOBOR_MOVES: BossMoves = {
  stompRadius: 8, stompWindup: 1.2, stompDamage: 13, stompStun: 1, stompCooldown: 8,
  callTime: 1.1, callType: 'tincaptain', callOffsets: [[-6, -3], [-6, 3], [0, -7]], callText: "TIN CAPTAINS, TO ME!", leash: 30, firstStompIn: 7, special: 'quake', specialCooldown: 11,
};

/** tobor, the boss of the Land of T. Works like the T-Rex with his own numbers. */
export class Tobor extends Trex {
  constructor(x: number = CASTLE_T.x, z: number = CASTLE_T.z + 12) { super(x, z, TOBOR_MOVES, 'tobor'); }
}

/** Ulgor the Mole King: a huge hammer swing, a ground-shaking stomp you jump over, a rolling shockwave, and three rock golems at half health. */
export const ULGOR_MOVES: BossMoves = {
  stompRadius: 8, stompWindup: 1.2, stompDamage: 13, stompStun: 1, stompCooldown: 8,
  callTime: 1.1, callType: 'rockgolem', callOffsets: [[-6, -3], [-6, 3], [0, -7]], callText: "ROCK GOLEMS, TO ME!", leash: 30, firstStompIn: 7, special: 'quake', specialCooldown: 11,
};

/** ulgor, the boss of the Land of U. Works like the T-Rex with his own numbers. */
export class Ulgor extends Trex {
  constructor(x: number = HOLD_U.x, z: number = HOLD_U.z + 12) { super(x, z, ULGOR_MOVES, 'ulgor'); }
}

/** Valdor the Storm Jarl: a huge hammer swing, a ground-shaking stomp you jump over, a rolling shockwave, and three berserkers at half health. */
export const VALDOR_MOVES: BossMoves = {
  stompRadius: 8, stompWindup: 1.2, stompDamage: 13, stompStun: 1, stompCooldown: 8,
  callTime: 1.1, callType: 'berserker', callOffsets: [[-6, -3], [-6, 3], [0, -7]], callText: "BERSERKERS, TO ME!", leash: 30, firstStompIn: 7, special: 'quake', specialCooldown: 11,
};

/** valdor, the boss of the Land of V. Works like the T-Rex with his own numbers. */
export class Valdor extends Trex {
  constructor(x: number = HALL_V.x, z: number = HALL_V.z + 12) { super(x, z, VALDOR_MOVES, 'valdor'); }
}

/** Wyndrel the Dark Wizard: a huge staff swing, a ground-shaking stomp you jump over, a rolling shockwave, and three warlocks at half health. */
export const WYNDREL_MOVES: BossMoves = {
  stompRadius: 8, stompWindup: 1.2, stompDamage: 13, stompStun: 1, stompCooldown: 8,
  callTime: 1.1, callType: 'warlock', callOffsets: [[-6, -3], [-6, 3], [0, -7]], callText: "WARLOCKS, TO ME!", leash: 30, firstStompIn: 7, special: 'quake', specialCooldown: 11,
};

/** wyndrel, the boss of the Land of W. Works like the T-Rex with his own numbers. */
export class Wyndrel extends Trex {
  constructor(x: number = TOWER_W.x, z: number = TOWER_W.z + 12) { super(x, z, WYNDREL_MOVES, 'wyndrel'); }
}

/** Xarg the Alien Overlord: a huge hammer swing, a ground-shaking stomp you jump over, a rolling shockwave, and three xeno guards at half health. */
export const XARG_MOVES: BossMoves = {
  stompRadius: 8, stompWindup: 1.2, stompDamage: 13, stompStun: 1, stompCooldown: 8,
  callTime: 1.1, callType: 'xenoguard', callOffsets: [[-6, -3], [-6, 3], [0, -7]], callText: "XENO GUARDS, TO ME!", leash: 30, firstStompIn: 7, special: 'quake', specialCooldown: 11,
};

/** xarg, the boss of the Land of X. Works like the T-Rex with his own numbers. */
export class Xarg extends Trex {
  constructor(x: number = SHIP_X.x, z: number = SHIP_X.z + 12) { super(x, z, XARG_MOVES, 'xarg'); }
}

/** Yarok the Yeti King: a huge club swing, a ground-shaking stomp you jump over, a rolling shockwave, and three yeti warriors at half health. */
export const YAROK_MOVES: BossMoves = {
  stompRadius: 8, stompWindup: 1.2, stompDamage: 13, stompStun: 1, stompCooldown: 8,
  callTime: 1.1, callType: 'yetiwarrior', callOffsets: [[-6, -3], [-6, 3], [0, -7]], callText: "YETI WARRIORS, TO ME!", leash: 30, firstStompIn: 7, special: 'quake', specialCooldown: 11,
};

/** yarok, the boss of the Land of Y. Works like the T-Rex with his own numbers. */
export class Yarok extends Trex {
  constructor(x: number = DEN_Y.x, z: number = DEN_Y.z + 12) { super(x, z, YAROK_MOVES, 'yarok'); }
}
