/** Anything that can be hit: training dummies now, animals and the boss from M5. Pure logic, no graphics. */
export class Target {
  static nextId = 1;
  id = Target.nextId++;
  y = 0;
  hp: number;
  stunTimer = 0;
  /** After a taser stun the target cannot be tased again for a moment (no endless stun-lock). */
  taseGuard = 0;
  taseRest = 1.2;
  dead = false;
  hitFlash = 0;
  kx = 0;
  kz = 0;
  onDamage?: (n: number) => void;

  constructor(public kind: string, public x: number, public z: number, public maxHp = 100) {
    this.hp = maxHp;
  }

  takeDamage(n: number) {
    if (this.dead) return;
    this.hp = Math.max(0, this.hp - n);
    this.hitFlash = 0.15;
    this.onDamage?.(n);
    if (this.hp === 0) this.dead = true;
  }

  stun(seconds: number) {
    if (this.dead) return;
    this.stunTimer = Math.max(this.stunTimer, seconds);
  }

  /** A taser hit: stun for `seconds`, then a short rest during which another taser hit does nothing. */
  tase(seconds: number) {
    if (this.dead || this.taseGuard > 0) return;
    this.stun(seconds);
    this.taseGuard = seconds + this.taseRest;
  }

  /** Cartoon knockback: a quick shove away from (fromX, fromZ). */
  knock(fromX: number, fromZ: number, strength = 6) {
    const dx = this.x - fromX, dz = this.z - fromZ;
    const l = Math.hypot(dx, dz) || 1;
    this.kx = (dx / l) * strength; this.kz = (dz / l) * strength;
  }

  get stunned() { return this.stunTimer > 0; }

  update(dt: number) {
    this.stunTimer = Math.max(0, this.stunTimer - dt);
    this.taseGuard = Math.max(0, this.taseGuard - dt);
    this.hitFlash = Math.max(0, this.hitFlash - dt);
    if (this.kx || this.kz) {
      this.x += this.kx * dt; this.z += this.kz * dt;
      const f = Math.max(0, 1 - 9 * dt);
      this.kx *= f; this.kz *= f;
      if (Math.hypot(this.kx, this.kz) < 0.05) { this.kx = 0; this.kz = 0; }
    }
  }

  distanceTo(x: number, z: number) { return Math.hypot(this.x - x, this.z - z); }
}
