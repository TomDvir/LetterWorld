export type TutorialTask = 'walk' | 'jump' | 'attack' | 'ability' | 'talk';

export const TUTORIAL_LABELS: Record<TutorialTask, string> = {
  walk: 'Walk around (W A S D)',
  jump: 'Jump (Space)',
  attack: 'Swing your weapon (click)',
  ability: 'Use your letter power (1)',
  talk: 'Talk to someone (E)',
};
const ORDER: TutorialTask[] = ['walk', 'jump', 'attack', 'ability', 'talk'];
const WALK_DISTANCE = 5;

/** Alo's short lesson: five things to try. Pure rules, the game feeds it what the hero does. */
export class Tutorial {
  done: Record<TutorialTask, boolean> = { walk: false, jump: false, attack: false, ability: false, talk: false };
  active = false;
  /** The person who gives the lesson (Alo in the Land of A, Cornelius in the Land of C). */
  giver = 'alo';
  private walked = 0;
  private lastX = NaN;
  private lastZ = NaN;

  start(giver = 'alo') { this.active = true; this.giver = giver; }
  get complete() { return ORDER.every((t) => this.done[t]); }
  get tasks() { return ORDER.map((t) => ({ id: t, label: TUTORIAL_LABELS[t], done: this.done[t] })); }

  private mark(t: TutorialTask) { if (this.active) this.done[t] = true; }

  onMove(x: number, z: number) {
    if (Number.isFinite(this.lastX)) {
      const d = Math.hypot(x - this.lastX, z - this.lastZ);
      if (d < 1) this.walked += d; // big jumps (teleports) do not count as walking
    }
    this.lastX = x; this.lastZ = z;
    if (this.walked >= WALK_DISTANCE) this.mark('walk');
  }
  onJump() { this.mark('jump'); }
  onAttack() { this.mark('attack'); }
  onAbility() { this.mark('ability'); }
  /** Talking to the teacher himself does not count: the lesson asks you to talk to someone else. */
  onTalk(id: string) { if (id !== this.giver) this.mark('talk'); }
}
