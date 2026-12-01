import { PLACES_Z } from '../world/zones';
import { FACTORIES } from '../world/terrain';

export const ROBOTS_NEEDED = 3;
export const KEY_RADIUS = 2.8;
export const TITLE_Z = 'Robot rebellion';

export interface RobotHooks {
  giveCoins(n: number): void;
  giveLetter(letter: string): void;
  spawnMega(): void;
  /** The Control Room door: green (open) or red (locked). */
  controlRoom(open: boolean): void;
  celebrate(text: string): void;
  cheer(): void;
  message(text: string): void;
}

export interface RobotState {
  step: number;              // 0 not started, 1 to 5 current step, 6 finished
  robots: number;            // runaway robots beaten (counted in step 2 only)
  factories: boolean[];      // which factories are rebooted (counted in step 3 only)
  hasKey: boolean;           // the Master Key card
  megaDead: boolean;
}

export interface ObjectiveZ { title: string; text: string; target: { x: number; z: number; label: string } | null }

/**
 * "Robot rebellion", the storyline of the Land of Z (pure rules, no graphics). Built like "Gladiator games".
 *  1 Talk to Mayor Zed. 2 Beat 3 runaway robots, tell Mayor Zed (20 coins). 3 Reboot the three factories (beat the guard, press the
 *  red button), tell Zack (30 coins). 4 Take the Master Key card from the Control Room (40 coins). 5 Beat the Mega Robot on the Tower
 *  Plaza; Mayor Zed gives the letter Z (100 coins).
 * Same promise rules as the other quests: things out of order do not count, rewards are paid once, promises are kept only when
 * a person has said all their lines.
 */
export class RobotQuest {
  state: RobotState = { step: 0, robots: 0, factories: [false, false, false], hasKey: false, megaDead: false };
  completed = false;

  constructor(private hooks: RobotHooks) {}

  get step() { return this.state.step; }
  get rebooted() { return this.state.factories.filter(Boolean).length; }
  /** The Control Room opens when all three factories are rebooted. */
  get controlRoomOpen() { return this.state.step >= 4 || (this.state.step === 3 && this.rebooted >= 3); }
  /** The red buttons only work in step 3. */
  get buttonsWork() { return this.state.step === 3; }

  private setStep(n: number) { this.state.step = n; this.sync(); }

  /** Make the world match the step: the Control Room door, and the Mega Robot in step 5. */
  sync() {
    const s = this.state;
    this.hooks.controlRoom(this.controlRoomOpen);
    if (s.step === 5 && !s.megaDead) this.hooks.spawnMega();
  }

  // ----- things that happen in the world -----
  onEnemyKilled(type: string) {
    const s = this.state;
    if (s.step === 2 && type === 'smallrobot' && s.robots < ROBOTS_NEEDED) {
      s.robots++;
      this.hooks.message(s.robots >= ROBOTS_NEEDED ? 'The streets are quiet! Tell Mayor Zed.' : `Runaway robots ${s.robots}/${ROBOTS_NEEDED}`);
    }
    if (type === 'megarobot' && s.step === 5 && !s.megaDead) {
      s.megaDead = true;
      this.hooks.cheer();
      this.hooks.message('The Mega Robot is beaten! Tell Mayor Zed.');
    }
  }

  /** A factory was rebooted (the list says which). Counted in step 3 only. */
  onFactoryRebooted(list: boolean[]) {
    const s = this.state;
    if (s.step !== 3) return;
    s.factories = [0, 1, 2].map((i) => !!list[i]);
    this.hooks.controlRoom(this.controlRoomOpen);
    this.hooks.message(this.rebooted >= 3 ? 'All three factories are rebooted! Tell Zack.' : `Factories rebooted ${this.rebooted}/3`);
  }

  canTakeKey() { const s = this.state; return s.step === 4 && !s.hasKey; }

  onKeyTaken() {
    if (!this.canTakeKey()) return;
    const s = this.state;
    s.hasKey = true;
    this.hooks.giveCoins(40);
    this.hooks.message('You have the Master Key card! +40 Lettercoin');
    this.setStep(5);
  }

  /** What a person says, if the quest has something special to say right now. */
  dialogue(npcId: string): string[] | null {
    const s = this.state;
    if (npcId === 'zed') {
      if (s.step === 2 && s.robots >= ROBOTS_NEEDED) return ['You beat the runaway robots! The streets are safe again. Well, safer.', 'Take 20 Lettercoin for your bravery.'];
      if (s.step === 2) return [`Three runaway robots, young letter. You have beaten ${s.robots} of ${ROBOTS_NEEDED}. They run around the streets and the park. Beep boop, they say. Not in a friendly way.`];
      if (s.step === 3) return [`The three factories, young letter. You have rebooted ${this.rebooted} of 3. Beat the guard robot, then press the big red button in the yard.`];
      if (s.step === 5 && s.megaDead && !this.completed) return ['The Mega Robot is beaten! Listen to the city: everybody is cheering your name!', 'You are the hero of Zeta City! The letter Z is yours. Wear it with pride, and take 100 Lettercoin.'];
    }
    if (npcId === 'zack') {
      if (s.step === 3 && this.rebooted >= 3) return ['Three factories rebooted! I am so proud. Also a bit surprised.', 'Take 30 Lettercoin. The Control Room is open now: get the Master Key card. Then the Mega Robot will wake up!'];
      if (s.step === 3) return [`You have rebooted ${this.rebooted} of 3 factories. Beat the guard robot, then press E at the big red button. It turns green when it is done.`];
    }
    return null;
  }

  /** The talk with a person ended (they said everything): this is when promises are kept. */
  onTalkEnded(npcId: string) {
    const s = this.state;
    if (npcId === 'zed') {
      if (s.step === 0 || s.step === 1) { this.setStep(2); this.hooks.message('New quest: Robot rebellion'); return; }
      if (s.step === 2 && s.robots >= ROBOTS_NEEDED) { this.hooks.giveCoins(20); this.setStep(3); return; }
      if (s.step === 5 && s.megaDead && !this.completed) this.complete();
    }
    if (npcId === 'zack' && s.step === 3 && this.rebooted >= 3) { this.hooks.giveCoins(30); this.setStep(4); }
  }

  private complete() {
    this.completed = true;
    this.hooks.giveCoins(100);
    this.hooks.giveLetter('Z');
    this.setStep(6);
    this.hooks.celebrate('You won the letter Z!');
  }

  /** Jump to a step with everything before it done (tests and saves). */
  jumpTo(step: number) {
    const s = this.state;
    s.step = step;
    if (step >= 3) s.robots = ROBOTS_NEEDED;
    if (step >= 4) s.factories = [true, true, true];
    if (step >= 5) s.hasKey = true;
    s.megaDead = step >= 6 ? true : s.megaDead;
    this.completed = step >= 6;
    this.sync();
  }

  /** What to do now, and where. For the quest log and the marker. */
  objective(): ObjectiveZ {
    const s = this.state;
    const zed = { ...PLACES_Z.zed, label: 'Mayor Zed' }, zack = { ...PLACES_Z.zack, label: 'Zack' };
    switch (s.step) {
      case 0: case 1: return { title: TITLE_Z, text: 'Talk to Mayor Zed at City Hall.', target: zed };
      case 2:
        return s.robots >= ROBOTS_NEEDED
          ? { title: TITLE_Z, text: 'Tell Mayor Zed that the streets are safe.', target: zed }
          : { title: TITLE_Z, text: `Beat the runaway robots in the streets (${s.robots}/${ROBOTS_NEEDED}).`, target: { ...PLACES_Z.streets, label: 'Runaway robots' } };
      case 3: {
        if (this.rebooted >= 3) return { title: TITLE_Z, text: 'Tell Zack the engineer that the factories are rebooted.', target: zack };
        const i = s.factories.findIndex((d) => !d);
        return { title: TITLE_Z, text: `Reboot the three factories (${this.rebooted}/3). Beat the guard robot, then press E at the red button.`, target: { x: FACTORIES[i].x, z: FACTORIES[i].z, label: `Factory ${i + 1}` } };
      }
      case 4: return { title: TITLE_Z, text: 'Take the Master Key card from the Control Room.', target: { ...PLACES_Z.keycard, label: 'Master Key card' } };
      case 5:
        return s.megaDead
          ? { title: TITLE_Z, text: 'Tell Mayor Zed that the Mega Robot is beaten.', target: zed }
          : { title: TITLE_Z, text: 'Beat the Mega Robot on the Tower Plaza.', target: { ...PLACES_Z.tower, label: 'Tower Plaza' } };
      default: return { title: TITLE_Z, text: 'Complete! The letter Z is yours.', target: null };
    }
  }
}
