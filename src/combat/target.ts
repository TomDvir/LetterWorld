/** Anything that can be hit: training dummies now, animals and the boss from M5. Pure logic, no graphics. */
export class Target {
  static nextId = 1;
  id = Target.nextId++;
  y = 0;
  hp: number;
  stunTimer = 0;
  dead = false;
  hitFlash = 0;

  constructor(public kind: string, public x: number, public z: number, public maxHp = 100) {
    this.hp = maxHp;
  }

  takeDamage(n: number) {
    if (this.dead) return;
    this.hp = Math.max(0, this.hp - n);
    this.hitFlash = 0.15;
    if (this.hp === 0) this.dead = true;
  }

  stun(seconds: number) {
    if (this.dead) return;
    this.stunTimer = Math.max(this.stunTimer, seconds);
  }

  get stunned() { return this.stunTimer > 0; }

  update(dt: number) {
    this.stunTimer = Math.max(0, this.stunTimer - dt);
    this.hitFlash = Math.max(0, this.hitFlash - dt);
  }

  distanceTo(x: number, z: number) { return Math.hypot(this.x - x, this.z - z); }
}
