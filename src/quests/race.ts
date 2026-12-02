/**
 * The great chariot race (pure rules): a round track, a number of laps, three rivals that drive at their own speed.
 * The hero must pass the checkpoints in order (they are spread round the circle; the last one is the finish line).
 * Whoever is first over the line wins. The game moves the hero; this class says what happens.
 */
export interface RaceConfig { cx: number; cz: number; r: number; laps: number; checkpoints: number; rivalSpeeds: number[]; lanes: number[]; countdown: number; timeLimit: number }
export const RACE_DEFAULT = { laps: 3, checkpoints: 8, rivalSpeeds: [6.2, 6.7, 7.2], lanes: [-3, 0, 3], countdown: 3, timeLimit: 150 };
/** How much faster the chariot is than walking. */
export const CHARIOT_SPEED = 1.4;
export const CHECKPOINT_RADIUS = 9;

export type RacePhase = 'idle' | 'countdown' | 'running' | 'won' | 'lost';
export interface RaceCallbacks { count(n: number): void; go(): void; finish(won: boolean, reason: string): void }

export class RaceEngine {
  phase: RacePhase = 'idle';
  t = 0;
  /** How many checkpoints the hero has passed in a row. */
  passed = 0;
  /** The rivals: angle driven so far (radians) and the lane radius. */
  rivals: { angle: number; r: number; omega: number }[] = [];
  private lastCount = 4;

  constructor(readonly cfg: RaceConfig, private cb: RaceCallbacks) {}

  get total() { return this.cfg.laps * this.cfg.checkpoints; }
  get lap() { return Math.min(this.cfg.laps, Math.floor(this.passed / this.cfg.checkpoints) + 1); }
  get active() { return this.phase === 'countdown' || this.phase === 'running'; }

  /** The place of checkpoint number `k` (any number; they repeat every lap). Number 0 (and every multiple of the count) is the start and finish line. */
  checkpoint(k: number): { x: number; z: number } {
    const a = (k % this.cfg.checkpoints) / this.cfg.checkpoints * Math.PI * 2;
    return { x: this.cfg.cx + Math.cos(a) * this.cfg.r, z: this.cfg.cz + Math.sin(a) * this.cfg.r };
  }
  /** Where the hero and each rival line up. The hero stands a little behind the line, in the middle lane. */
  startPlace(): { x: number; z: number; yaw: number } {
    const a = -0.14, { cx, cz, r } = this.cfg;
    return { x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r, yaw: Math.atan2(Math.cos(a), -Math.sin(a)) };
  }

  /** `variation` (0 to 1) makes the rivals a little faster or slower each race. */
  start(variation = 0.5) {
    this.phase = 'countdown'; this.t = 0; this.passed = 0; this.lastCount = 4;
    this.rivals = this.cfg.lanes.map((lane, i) => {
      const r = this.cfg.r + lane, v = this.cfg.rivalSpeeds[i] * (0.96 + 0.08 * ((variation * 7 + i * 0.37) % 1));
      return { angle: -0.14 + (i - 1) * -0.04, r, omega: v / r };
    });
  }
  /** Stop without a result (the hero left the world, a new game starts). */
  cancel() { this.phase = 'idle'; }

  /** The place of rival `i` right now. */
  rivalPlace(i: number): { x: number; z: number; yaw: number } {
    const rv = this.rivals[i], a = rv.angle;
    return { x: this.cfg.cx + Math.cos(a) * rv.r, z: this.cfg.cz + Math.sin(a) * rv.r, yaw: Math.atan2(Math.cos(a), -Math.sin(a)) };
  }

  update(dt: number, hx: number, hz: number) {
    if (this.phase === 'countdown') {
      this.t += dt;
      const n = Math.ceil(this.cfg.countdown - this.t);
      if (n !== this.lastCount && n > 0) { this.lastCount = n; this.cb.count(n); }
      if (this.t >= this.cfg.countdown) { this.phase = 'running'; this.t = 0; this.cb.go(); }
      return;
    }
    if (this.phase !== 'running') return;
    this.t += dt;
    for (const rv of this.rivals) rv.angle += rv.omega * dt;
    const goal = this.cfg.laps * Math.PI * 2 - 0.14;
    // a rival over the line first?
    if (this.rivals.some((rv) => rv.angle >= goal)) { this.phase = 'lost'; this.cb.finish(false, 'A rival won!'); return; }
    // the hero passes the next checkpoint
    const next = this.checkpoint(this.passed + 1);
    if (Math.hypot(hx - next.x, hz - next.z) <= CHECKPOINT_RADIUS) {
      this.passed++;
      if (this.passed >= this.total) { this.phase = 'won'; this.cb.finish(true, 'You won the race!'); return; }
    }
    if (this.t > this.cfg.timeLimit) { this.phase = 'lost'; this.cb.finish(false, 'Too slow!'); return; }
    if (Math.hypot(hx - this.cfg.cx, hz - this.cfg.cz) > this.cfg.r + 70) { this.phase = 'lost'; this.cb.finish(false, 'You left the track!'); }
  }
}
