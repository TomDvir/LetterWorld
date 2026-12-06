import { heightAt, clampToWorld, standHeight } from '../world/terrain';
import { freeSpot, pushOut } from '../world/colliders';
import { inSafeZone } from '../world/zones';

export const WALK_SPEED = 6;
export const GRAVITY = 20;
export const JUMP_HEIGHT = 1.5;
export const SHIELD_REDUCTION = 0.9;
export const HURT_TIME = 0.8;
export const REGEN_DELAY = 3;
export const REGEN_PER_SEC = 5;
export const VILLAGE_HEAL_PER_SEC = 12; // resting in the village
export const JUMP_SPEED = Math.sqrt(2 * GRAVITY * JUMP_HEIGHT);

export interface MoveInput {
  forward: number; // -1..1 (W = +1)
  right: number;   // -1..1 (D = +1)
  jump: boolean;
}

/** Pure hero physics: no graphics, easy to test. */
export class HeroBody {
  x = 0; y = 0; z = 0;
  vy = 0;
  /** 1 normally; bigger on the moon and with the jetpack boots. */
  jumpScale = 1;
  yaw = 0; // direction the hero faces (radians, 0 = looking toward -z)
  grounded = true;
  moving = false;
  maxHp = 100;
  hp = 100;
  shieldTime = 0;
  stunTimer = 0;   // cannot move, jump or fight while stunned
  /** Share of every hit that gets through. 1 = no armour; the big Roman shield makes it 0.75. */
  armor = 1;
  /** Walking speed multiplier (the chariot of the great race makes it 1.4). */
  speedMul = 1;
  hurtTimer = 0;   // short invulnerability after a hit
  combatTimer = 99; // seconds since the last fight
  onDamage?: (n: number) => void;

  constructor(x = 0, z = 0) {
    this.x = x; this.z = z; this.y = heightAt(x, z);
  }

  /** Damage is cut by 90% while the Roman shield wall is up. Returns the damage actually taken. */
  takeDamage(n: number): number {
    if (this.hurtTimer > 0 || this.hp <= 0) return 0;
    const dealt = (this.shieldTime > 0 ? n * (1 - SHIELD_REDUCTION) : n) * this.armor;
    this.hp = Math.max(0, this.hp - dealt);
    this.hurtTimer = HURT_TIME;
    this.combatTimer = 0;
    this.onDamage?.(dealt);
    return dealt;
  }

  /** Move the hero to (x, z), or to the nearest free spot if that is inside something solid. */
  teleport(x: number, z: number) {
    [x, z] = freeSpot(x, z);
    this.x = x; this.z = z; this.y = heightAt(x, z); this.vy = 0; this.grounded = true;
  }

  /** camYaw: camera yaw so that W moves away from the camera. */
  /** Height above the ground right now (about 0 when walking, more when jumping). */
  get airHeight() { return this.y - standHeight(this.x, this.z); }

  stun(seconds: number) { this.stunTimer = Math.max(this.stunTimer, seconds); }
  get stunned() { return this.stunTimer > 0; }

  update(dt: number, inp: MoveInput, camYaw: number) {
    this.stunTimer = Math.max(0, this.stunTimer - dt);
    if (this.stunTimer > 0) inp = { forward: 0, right: 0, jump: false };
    this.shieldTime = Math.max(0, this.shieldTime - dt);
    this.hurtTimer = Math.max(0, this.hurtTimer - dt);
    this.combatTimer += dt;
    if (this.combatTimer > REGEN_DELAY && this.hp > 0) this.hp = Math.min(this.maxHp, this.hp + REGEN_PER_SEC * dt);
    if (this.hp > 0 && inSafeZone(this.x, this.z)) this.hp = Math.min(this.maxHp, this.hp + VILLAGE_HEAL_PER_SEC * dt);
    let fx = inp.forward, rx = inp.right;
    const len = Math.hypot(fx, rx);
    this.moving = len > 0;
    if (len > 1) { fx /= len; rx /= len; }
    // camera looks toward (-sin yaw, -cos yaw)
    const fwdX = -Math.sin(camYaw), fwdZ = -Math.cos(camYaw);
    const rightX = Math.cos(camYaw), rightZ = -Math.sin(camYaw);
    const dx = fwdX * fx + rightX * rx;
    const dz = fwdZ * fx + rightZ * rx;
    if (this.moving) {
      this.x += dx * WALK_SPEED * this.speedMul * dt;
      this.z += dz * WALK_SPEED * this.speedMul * dt;
      [this.x, this.z] = pushOut(this.x, this.z);
      [this.x, this.z] = clampToWorld(this.x, this.z);
      const target = Math.atan2(-dx, -dz);
      let d = target - this.yaw;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      this.yaw += d * Math.min(1, dt * 14);
    }
    if (inp.jump && this.grounded) { this.vy = JUMP_SPEED * this.jumpScale; this.grounded = false; }
    this.vy -= GRAVITY * dt;
    this.y += this.vy * dt;
    const ground = standHeight(this.x, this.z);
    if (this.y <= ground) { this.y = ground; this.vy = 0; this.grounded = true; }
    // walking downhill: stay on the ground instead of floating off the slope
    else if (this.grounded && this.vy <= 0 && this.y - ground < 0.7) { this.y = ground; this.vy = 0; }
  }
}
