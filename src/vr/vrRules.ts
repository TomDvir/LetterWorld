/** The rules of playing in VR that need no headset: what the controller buttons do, snap turning, and how a sword swing hits. Pure logic. */

export interface PadLike { axes: readonly number[]; buttons: readonly { pressed: boolean; value: number }[] }
export interface V3 { x: number; y: number; z: number }

/** Meta Quest "Touch" controllers in the WebXR standard layout. */
export const QUEST = { trigger: 0, squeeze: 1, stick: 3, lowerFace: 4 /* A or X */, upperFace: 5 /* B or Y */ } as const;

const DEAD = 0.18;
export function stick(pad: PadLike | null | undefined): { x: number; y: number } {
  const x = pad?.axes[2] ?? pad?.axes[0] ?? 0, y = pad?.axes[3] ?? pad?.axes[1] ?? 0;
  const m = Math.hypot(x, y);
  if (m < DEAD) return { x: 0, y: 0 };
  const k = (m - DEAD) / (1 - DEAD) / m;
  return { x: x * k, y: y * k };
}
export const down = (pad: PadLike | null | undefined, i: number) => { const b = pad?.buttons[i]; return !!b && (b.pressed || b.value > 0.6); };

/** Which keys the buttons press. Left hand: stick walks, stick click = your letters, X horse, Y pause, trigger and grip = letter powers 1 and 2.
 *  Right hand: stick turns, A jump, B talk, right grip = power 3, stick click = tank. (The right trigger swings, aims or clicks menus.) */
export function keysFor(left: PadLike | null | undefined, right: PadLike | null | undefined): Set<string> {
  const k = new Set<string>();
  if (down(left, QUEST.lowerFace)) k.add('KeyH');
  if (down(left, QUEST.upperFace)) k.add('Escape');
  if (down(left, QUEST.trigger)) k.add('Digit1');
  if (down(left, QUEST.squeeze)) k.add('Digit2');
  if (down(left, QUEST.stick)) k.add('KeyI');
  if (down(right, QUEST.lowerFace)) k.add('Space');
  if (down(right, QUEST.upperFace)) k.add('KeyE');
  if (down(right, QUEST.squeeze)) k.add('Digit3');
  if (down(right, QUEST.stick)) k.add('KeyT');
  return k;
}

/** Turn in steps (so it does not make you dizzy): one push left or right = 30 degrees. */
export class SnapTurn {
  private armed = true;
  constructor(public step = Math.PI / 6) {}
  /** Returns the turn in radians for this frame (0 most of the time). Positive stick x = turn right. */
  feed(x: number): number {
    if (Math.abs(x) < 0.4) { this.armed = true; return 0; }
    if (!this.armed) return 0;
    this.armed = false;
    return x > 0 ? -this.step : this.step;
  }
}

export const SWING_START = 2.6;   // metres per second the middle of the blade must move to count as a swing
export const SWING_END = 1.4;

/** Follows the weapon hand and tells when a swing is going on and how hard it is. */
export class SwingTracker {
  private prev: V3 | null = null;
  speed = 0;
  swinging = false;
  /** Targets already hit in this swing. */
  hitIds = new Set<number>();

  /** `mid` is the middle of the blade in the world. Returns true on the frame a new swing starts. */
  update(dt: number, mid: V3): boolean {
    let started = false;
    if (this.prev && dt > 0) {
      const v = Math.hypot(mid.x - this.prev.x, mid.y - this.prev.y, mid.z - this.prev.z) / dt;
      this.speed = this.speed * 0.5 + v * 0.5;            // a little smoothing (the hand shakes)
    }
    this.prev = { ...mid };
    if (!this.swinging && this.speed > SWING_START) { this.swinging = true; this.hitIds.clear(); started = true; }
    else if (this.swinging && this.speed < SWING_END) this.swinging = false;
    return started;
  }
  reset() { this.prev = null; this.speed = 0; this.swinging = false; this.hitIds.clear(); }
}

/** Points along the blade, from the hand outward. */
export function bladePoints(hand: V3, dir: V3, length: number, n = 4): V3[] {
  const out: V3[] = [];
  for (let i = 1; i <= n; i++) { const t = (length * i) / n; out.push({ x: hand.x + dir.x * t, y: hand.y + dir.y * t, z: hand.z + dir.z * t }); }
  return out;
}

/** Does any point of the blade touch a target (a standing cylinder: feet at `y`, `height` tall, `radius` wide)? */
export function bladeHits(points: V3[], t: { x: number; y: number; z: number; radius: number; height: number }): boolean {
  for (const p of points) {
    if (p.y < t.y - 0.2 || p.y > t.y + t.height + 0.3) continue;
    if (Math.hypot(p.x - t.x, p.z - t.z) <= t.radius + 0.15) return true;
  }
  return false;
}

/** How hard a swing hits: a slow wave does 70% of the weapon's damage, a fast swing up to 150%. */
export const swingPower = (speed: number) => Math.max(0.7, Math.min(1.5, speed / 4));

/** How long the blade is for hit testing (arm and weapon), from the weapon's reach. */
export const bladeLength = (reach: number) => Math.max(0.9, Math.min(2.4, 0.5 + reach * 0.6));
