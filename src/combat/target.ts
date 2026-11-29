/** Anything that can be hit: training dummies now, animals and the boss from M5. Pure logic, no graphics. */
export class Target {
  static nextId = 1;
  id = Target.nextId++;
  y = 0;
  hp: number;
  stunTimer = 0;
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

  /** Cartoon knockback: a quick shove away from (fromX, fromZ). */
  knock(fromX: number, fromZ: number, strength = 6) {
    const dx = this.x - fromX, dz = this.z - fromZ;
    const l = Math.hypot(dx, dz) || 1;
    this.kx = (dx / l) * strength; this.kz = (dz / l) * strength;
  }

  get stunned() { return this.stunTimer > 0; }

  update(dt: number) {
    this.stunTimer = Math.max(0, this.stunTimer - dt);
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
