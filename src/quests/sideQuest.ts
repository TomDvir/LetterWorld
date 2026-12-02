import type { LandId } from '../world/lands';

/** The extra storylines ("side quests"), one or more per land. Pure rules, no graphics; the game feeds it what happens. */
export type StepKind = 'visit' | 'kill' | 'boss' | 'race' | 'buttons';
export interface Point { x: number; z: number }
export interface SideStep {
  kind: StepKind;
  /** The quest log text. */
  text: string;
  label: string;
  coins: number;
  /** visit: the places to walk into. */
  points?: Point[];
  radius?: number;
  /** kill: which animal and how many; boss: which boss. */
  type?: string;
  count?: number;
  /** Where the marker points (when there are no points). */
  place?: Point;
  /** Message when the step starts. */
  start?: string;
}
export interface SideQuestDef {
  id: string;
  land: Exclude<LandId, never>;
  title: string;
  giver: string;
  /** The giver's name for the quest log. */
  giverName: string;
  /** What the giver says before the quest begins (all lines must be heard), while it runs, and when it is done. */
  intro: string[];
  reminder: string[];
  ready: string[];
  thanks: string[];
  steps: SideStep[];
  reward: { weapon: string; text: string };
  place: Point;      // where the giver stands (marker)
}

export interface SideHooks {
  giveCoins(n: number): void;
  giveWeapon(id: string): void;
  message(text: string): void;
  celebrate(text: string): void;
  spawnBoss(type: string): void;
  startRace(): void;
  startTrain(): void;
}

export interface SideState {
  /** 0 not started, 1..n the step you are on, n+1 means all steps done (go to the giver). */
  step: number;
  /** kill counter, or buttons pressed. */
  progress: number;
  visited: boolean[];
  done: boolean;
}
export const freshSide = (): SideState => ({ step: 0, progress: 0, visited: [false, false, false], done: false });

/**
 * One side quest. Promise rules like the main quests: things out of order do not count, rewards are paid once, and the giver's
 * promises (starting, handing over the reward) are kept only after all his lines were said (Esc does not count).
 */
export class SideQuest {
  state: SideState = freshSide();
  /** The race or the train is running right now (not saved). */
  running = false;

  constructor(readonly def: SideQuestDef, private hooks: SideHooks) {}

  get step() { return this.state.step; }
  get started() { return this.state.step > 0; }
  get ready() { return this.state.step === this.def.steps.length + 1 && !this.state.done; }
  get current(): SideStep | null { return this.state.step >= 1 && this.state.step <= this.def.steps.length ? this.def.steps[this.state.step - 1] : null; }

  private begin(step: number) {
    this.state.step = step; this.state.progress = 0; this.state.visited = [false, false, false]; this.running = false;
    const s = this.current;
    if (s) {
      if (s.start) this.hooks.message(s.start);
      if (s.kind === 'boss' && s.type) this.hooks.spawnBoss(s.type);
    }
  }

  /** Make the world match the step (after loading a saved game). */
  sync() { const s = this.current; if (s && s.kind === 'boss' && s.type) this.hooks.spawnBoss(s.type); }

  private finishStep() {
    const s = this.current!;
    if (s.coins) this.hooks.giveCoins(s.coins);
    const n = this.state.step + 1;
    if (n > this.def.steps.length) { this.state.step = n; this.running = false; this.hooks.message(`${this.def.title}: all done! Tell ${this.def.giverName}.`); }
    else this.begin(n);
  }

  // ----- things that happen in the world -----
  onEnemyKilled(type: string) {
    const s = this.current;
    if (!s) return;
    if (s.kind === 'kill' && type === s.type && this.state.progress < (s.count ?? 1)) {
      this.state.progress++;
      if (this.state.progress >= (s.count ?? 1)) { this.hooks.message(`${s.label}: done!`); this.finishStep(); }
      else this.hooks.message(`${s.label} ${this.state.progress}/${s.count}`);
    } else if (s.kind === 'boss' && type === s.type) this.finishStep();
  }
  /** A boss that does not die but calms down (the golden bull). */
  onBossCalmed(type: string) { const s = this.current; if (s && s.kind === 'boss' && s.type === type) this.finishStep(); }

  /** Called every frame with the hero's place: walking into a place of a visit step. */
  onPosition(x: number, z: number) {
    const s = this.current;
    if (!s || s.kind !== 'visit' || !s.points) return;
    s.points.forEach((p, i) => {
      if (this.state.visited[i] || Math.hypot(x - p.x, z - p.z) > (s.radius ?? 2.8)) return;
      this.state.visited[i] = true;
      const got = this.state.visited.filter(Boolean).length;
      this.hooks.message(got >= s.points!.length ? `${s.label}: all found!` : `${s.label} ${got}/${s.points!.length}`);
      if (got >= s.points!.length) this.finishStep();
    });
  }

  /** The race ended. */
  onRaceResult(won: boolean) {
    const s = this.current; this.running = false;
    if (!s || s.kind !== 'race') return;
    if (won) this.finishStep(); else this.hooks.message('A rival won. Talk to the charioteer to race again!');
  }
  /** The runaway train: a button was pressed, or it crashed (all buttons are reset), or it was stopped. */
  onButton() {
    const s = this.current;
    if (!s || s.kind !== 'buttons' || !this.running) return;
    this.state.progress++;
    if (this.state.progress >= (s.count ?? 3)) { this.hooks.message('The train stopped!'); this.finishStep(); }
    else this.hooks.message(`Emergency buttons ${this.state.progress}/${s.count ?? 3}`);
  }
  onTrainCrashed() {
    const s = this.current; this.running = false;
    if (!s || s.kind !== 'buttons') return;
    this.state.progress = 0;
    this.hooks.message('The train crashed into the buffers! Talk again to try again.');
  }

  // ----- talking -----
  /** What the giver says now. */
  dialogue(npcId: string): string[] | null {
    if (npcId !== this.def.giver) return null;
    if (this.state.done) return this.def.thanks;
    if (this.state.step === 0) return this.def.intro;
    if (this.ready) return this.def.ready;
    return this.def.reminder;
  }

  /** The talk with a person ended (they said everything): this is when promises are kept. */
  onTalkEnded(npcId: string) {
    if (npcId !== this.def.giver) return;
    const st = this.state;
    if (st.done) return;
    if (st.step === 0) { this.begin(1); this.hooks.message(`New quest: ${this.def.title}`); return; }
    if (this.ready) {
      st.done = true;
      this.hooks.giveWeapon(this.def.reward.weapon);
      this.hooks.celebrate(this.def.reward.text);
      return;
    }
    const s = this.current;
    if (s && (s.kind === 'race' || s.kind === 'buttons') && !this.running) {
      this.running = true; st.progress = 0;
      if (s.kind === 'race') this.hooks.startRace(); else this.hooks.startTrain();
    }
  }

  /** Jump to a step with everything before it done (tests and saves). */
  jumpTo(step: number) {
    const n = this.def.steps.length;
    this.state.step = step; this.state.progress = 0; this.state.visited = [false, false, false]; this.running = false;
    this.state.done = step > n + 1;
    if (step > n + 1) this.state.step = n + 1;
    this.sync();
  }

  /** What to do now, and where. For the quest log and the marker. */
  objective(): { title: string; text: string; target: (Point & { label: string }) | null } {
    const d = this.def, st = this.state, giver = { ...d.place, label: d.giverName };
    if (st.done) return { title: d.title, text: 'Complete! You got the ' + d.reward.text + '.', target: null };
    if (st.step === 0) return { title: d.title, text: `Talk to ${d.giverName}.`, target: giver };
    if (this.ready) return { title: d.title, text: `Tell ${d.giverName} that it is done.`, target: giver };
    const s = this.current!;
    let target: (Point & { label: string }) | null = null;
    if (s.kind === 'visit' && s.points) { const i = Math.max(0, st.visited.findIndex((v, k) => !v && k < s.points!.length)); target = { ...s.points[i], label: s.label }; }
    else if (s.place) target = { ...s.place, label: s.label };
    else target = giver;
    let text = s.text;
    if (s.kind === 'visit' && s.points) text += ` (${st.visited.filter(Boolean).length}/${s.points.length})`;
    if (s.kind === 'kill') text += ` (${st.progress}/${s.count})`;
    if ((s.kind === 'race' || s.kind === 'buttons') && !this.running) text += ` Talk to ${d.giverName} to start.`;
    return { title: d.title, text, target };
  }
}
