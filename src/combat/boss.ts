import { Enemy, type EnemyType, type HeroLike } from './enemy';
import { Target } from './target';
import type { Rng } from '../core/rng';
import { ARENA, COLOSSEUM, COVE, HIDEOUT, HILLFORT, LAIR, TOWER } from '../world/terrain';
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
}
export const TREX_MOVES: BossMoves = {
  stompRadius: STOMP_RADIUS, stompWindup: STOMP_WINDUP, stompDamage: STOMP_DAMAGE, stompStun: STOMP_STUN, stompCooldown: STOMP_COOLDOWN,
  callTime: ROAR_TIME, callType: 'raptor', callOffsets: [[-6, 4]], callText: 'ROAR!', leash: ARENA.r - 4, firstStompIn: 8,
};
/** Champion Crassus: a sweep of his sword along the ground (jump over it) and a call for two gladiators at half health. (Made a bit harder after playtest 3.) */
export const CHAMPION_MOVES: BossMoves = {
  stompRadius: 6, stompWindup: 1.2, stompDamage: 8, stompStun: 1, stompCooldown: 9,
  callTime: 1.2, callType: 'gladiator', callOffsets: [[-6, -3], [-6, 3]], callText: 'GLADIATORS, TO ME!', leash: 26, firstStompIn: 8,
};

/** The Bandit King: a club slam (the normal attack), a ground smash you jump over, and two thieves at half health. */
export const KING_MOVES: BossMoves = {
  stompRadius: 6.5, stompWindup: 1.3, stompDamage: 8, stompStun: 1, stompCooldown: 9,
  callTime: 1.2, callType: 'thief', callOffsets: [[-6, -3], [-6, 3]], callText: 'THIEVES, TO ME!', leash: 20, firstStompIn: 8,
};

/** The Dragon: a tail sweep (the ground attack you jump over), claws as the normal attack, and two goblins at half health. */
export const DRAGON_MOVES: BossMoves = {
  stompRadius: 7.5, stompWindup: 1.4, stompDamage: 9, stompStun: 1, stompCooldown: 9,
  callTime: 1.3, callType: 'goblin', callOffsets: [[-7, -3], [-7, 3]], callText: 'GOBLINS, TO ME!', leash: 28, firstStompIn: 8,
};

/** Captain Ebon: a cutlass slash (the normal attack), a cannon broadside you jump over, and two pirates at half health. */
export const CAPTAIN_MOVES: BossMoves = {
  stompRadius: 7, stompWindup: 1.3, stompDamage: 9, stompStun: 1, stompCooldown: 9,
  callTime: 1.2, callType: 'pirate', callOffsets: [[-6, -3], [-6, 3]], callText: 'PIRATES, TO ME!', leash: 26, firstStompIn: 8,
};

/** Big Fargo: a double revolver pistol-whip (the normal attack), a dynamite blast you jump over, and two outlaws at half health. */
export const FARGO_MOVES: BossMoves = {
  stompRadius: 7.5, stompWindup: 1.3, stompDamage: 9, stompStun: 1, stompCooldown: 9,
  callTime: 1.2, callType: 'outlaw', callOffsets: [[-6, -3], [-6, 3]], callText: 'BOYS, GET HIM!', leash: 26, firstStompIn: 8,
};

/** The Mammoth: a trunk slam (the normal attack), a stomp you jump over, and two boars at half health. */
export const MAMMOTH_MOVES: BossMoves = {
  stompRadius: 7, stompWindup: 1.4, stompDamage: 7, stompStun: 1, stompCooldown: 11,
  callTime: 1.2, callType: 'boar', callOffsets: [[-6, -3], [-6, 3]], callText: 'WILD BOARS!', leash: 25, firstStompIn: 8,
};

/** The Mega Robot: a fist slam (the normal attack), a stomp wave you jump over, and two small robots at half health. */
export const MEGA_MOVES: BossMoves = {
  stompRadius: 7, stompWindup: 1.4, stompDamage: 8, stompStun: 1, stompCooldown: 8,
  callTime: 1.2, callType: 'smallrobot', callOffsets: [[-6, -3], [-6, 3]], callText: 'REINFORCEMENTS!', leash: 24, firstStompIn: 8,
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

  constructor(x: number, z: number, moves: BossMoves = TREX_MOVES, type: EnemyType = 'trex') {
    super(type, x, z);
    this.moves = moves;
    this.stompCd = moves.firstStompIn;
    this.respawns = false;
    this.taseRest = 4;   // a boss cannot be stun-locked with a taser
  }

  /** Called when the hero was defeated: the boss heals and goes back to its place. */
  resetFight() {
    this.hp = this.maxHp; this.roared = false; this.phase = 'idle'; this.x = this.homeX; this.z = this.homeZ;
    this.stompCd = this.moves.firstStompIn; this.atkCd = 2; this.kx = 0; this.kz = 0; this.stunTimer = 0;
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

/** Big Fargo, the outlaw boss of the Land of F. Works like the T-Rex with his own numbers; he waits at the end of the Gold Canyon. */
export class OutlawBoss extends Trex {
  constructor(x: number = HIDEOUT.x, z: number = HIDEOUT.z) { super(x, z, FARGO_MOVES, 'outlawboss'); }
}

/** The Mammoth of the great mammoth hunt (Land of A). Works like the T-Rex with its own numbers; it stands at the Quiet Meadow. */
export class Mammoth extends Trex {
  constructor(x: number = SIDE.mammoth.x, z: number = SIDE.mammoth.z) { super(x, z, MAMMOTH_MOVES, 'mammoth'); }
}
