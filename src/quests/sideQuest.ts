import type { LandId } from '../world/lands';

/** The extra storylines ("side quests"), one or more per land. Pure rules, no graphics; the game feeds it what happens. */
export type StepKind = 'visit' | 'kill' | 'boss' | 'race' | 'buttons' | 'timed' | 'defend';
/**
 * Kinds of steps, so the lands play differently:
 *  visit   walk into the glowing places, in any order, no hurry;
 *  kill    beat some animals;  boss  beat a boss;  race  a chariot race;  buttons  stop the train in time;
 *  timed   a run: after the giver says "go" you must walk into all the places before the clock (`seconds`) runs out, else try again;
 *  defend  walk to the marked place: waves of attackers (`waves` waves of `count` animals of `type`) come, beat them all (if they beat you, try again).
 */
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
  /** timed: the seconds you have. defend: how many waves (1 to 3). */
  seconds?: number;
  waves?: number;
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
  reward: { weapon: string; text: string; letter?: string };
  place: Point;      // where the giver stands (marker)
}

export interface SideHooks {
  giveCoins(n: number): void;
  giveWeapon(id: string): void;
  /** The reward can also be a letter (the pirate storyline gives the letter P). */
  giveLetter?(letter: string): void;
  message(text: string): void;
  celebrate(text: string): void;
  spawnBoss(type: string): void;
  startRace(): void;
  startTrain(): void;
  /** defend: attackers come at the marked place (wave number from 0). */
  spawnWave?(type: string, count: number, place: Point, wave: number): void;
  /** defend: the attackers go away (the hero was beaten, or walked away). */
  clearWave?(): void;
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
  /** timed: seconds left on the clock (not saved). */
  timeLeft = 0;

  constructor(readonly def: SideQuestDef, private hooks: SideHooks) {}

  get step() { return this.state.step; }
  get started() { return this.state.step > 0; }
  get ready() { return this.state.step === this.def.steps.length + 1 && !this.state.done; }
  get current(): SideStep | null { return this.state.step >= 1 && this.state.step <= this.def.steps.length ? this.def.steps[this.state.step - 1] : null; }

  private begin(step: number) {
    this.state.step = step; this.state.progress = 0; this.state.visited = [false, false, false]; this.running = false; this.timeLeft = 0;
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
    if (s.kind === 'defend') {
      if (!this.running || type !== s.type) return;
      this.state.progress++;
      if (this.state.progress < (s.count ?? 1)) return;
      const w = this.state.visited.findIndex((v) => !v);
      if (w >= 0) this.state.visited[w] = true;
      this.state.progress = 0;
      const done = this.state.visited.filter(Boolean).length;
      if (done >= (s.waves ?? 3)) { this.running = false; this.hooks.message(`${s.label}: all waves beaten!`); this.finishStep(); }
      else { this.hooks.message(`Wave ${done + 1} is coming!`); this.hooks.spawnWave?.(s.type!, s.count ?? 1, s.place!, done); }
      return;
    }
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
    if (s && s.kind === 'defend' && s.place) {
      const d = Math.hypot(x - s.place.x, z - s.place.z);
      if (!this.running && d <= (s.radius ?? 9)) {
        this.running = true; this.state.progress = 0; this.state.visited = [false, false, false];
        this.hooks.message('Here they come! Wave 1'); this.hooks.spawnWave?.(s.type!, s.count ?? 1, s.place, 0);
      } else if (this.running && d > 70) this.abortRun('You left your post!');
      return;
    }
    if (!s || (s.kind !== 'visit' && s.kind !== 'timed') || !s.points) return;
    if (s.kind === 'timed' && !this.running) return;
    s.points.forEach((p, i) => {
      if (this.state.visited[i] || Math.hypot(x - p.x, z - p.z) > (s.radius ?? 2.8)) return;
      this.state.visited[i] = true;
      const got = this.state.visited.filter(Boolean).length;
      this.hooks.message(got >= s.points!.length ? `${s.label}: all found!` : `${s.label} ${got}/${s.points!.length}`);
      if (got >= s.points!.length) { this.running = false; this.finishStep(); }
    });
  }

  /** Called every frame: the clock of a timed run. */
  tick(dt: number) {
    const s = this.current;
    if (!s || s.kind !== 'timed' || !this.running) return;
    this.timeLeft -= dt;
    if (this.timeLeft <= 0) this.abortRun('Too slow! Talk to ' + this.def.giverName + ' to try again.');
  }

  /** A timed run or a defence failed: everything starts again at the next try. */
  private abortRun(text: string) {
    const was = this.running;
    this.running = false; this.timeLeft = 0; this.state.progress = 0; this.state.visited = [false, false, false];
    if (was) { this.hooks.clearWave?.(); this.hooks.message(text); }
  }

  /** The hero was beaten. */
  onHeroDefeated() {
    const s = this.current;
    if (s && (s.kind === 'defend' || s.kind === 'timed') && this.running) this.abortRun(s.kind === 'defend' ? 'The attackers beat you! Walk back to the marked place to try again.' : 'The run is over! Talk to ' + this.def.giverName + ' to try again.');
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
      if (this.def.reward.letter) this.hooks.giveLetter?.(this.def.reward.letter);
      this.hooks.celebrate(this.def.reward.text);
      return;
    }
    const cur = this.current;
    if (cur && cur.kind === 'timed' && !this.running) {
      this.running = true; this.timeLeft = cur.seconds ?? 60; st.progress = 0; st.visited = [false, false, false];
      this.hooks.message(`Go! ${cur.seconds ?? 60} seconds!`);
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
    this.state.step = step; this.state.progress = 0; this.state.visited = [false, false, false]; this.running = false; this.timeLeft = 0;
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
    if ((s.kind === 'visit' || s.kind === 'timed') && s.points) { const i = Math.max(0, st.visited.findIndex((v, k) => !v && k < s.points!.length)); target = { ...s.points[i], label: s.label }; }
    else if (s.place) target = { ...s.place, label: s.label };
    else target = giver;
    let text = s.text;
    if ((s.kind === 'visit' || s.kind === 'timed') && s.points) text += ` (${st.visited.filter(Boolean).length}/${s.points.length})`;
    if (s.kind === 'timed') text += this.running ? ` Time left: ${Math.max(0, Math.ceil(this.timeLeft))} s.` : ` Talk to ${d.giverName} to start the clock.`;
    if (s.kind === 'defend') text += this.running ? ` (wave ${Math.min(s.waves ?? 3, st.visited.filter(Boolean).length + 1)} of ${s.waves ?? 3}, ${(s.count ?? 1) - st.progress} left)` : ' Walk to the marked place.';
    if (s.kind === 'kill') text += ` (${st.progress}/${s.count})`;
    if ((s.kind === 'race' || s.kind === 'buttons') && !this.running) text += ` Talk to ${d.giverName} to start.`;
    return { title: d.title, text, target };
  }
}
