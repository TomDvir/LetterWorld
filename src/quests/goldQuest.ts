import { PLACES_F } from '../world/zones';

export const HORSES_NEEDED = 3;
export const OUTLAWS_NEEDED = 5;
export const PICKUP_RADIUS_F = 2.8;
export const TITLE_F = 'Gold rush';

export interface GoldHooks {
  giveCoins(n: number): void;
  giveLetter(letter: string): void;
  spawnBoss(): void;
  /** Finn lets the train go: fade out, Dry Gulch appears. */
  ride(): void;
  celebrate(text: string): void;
  cheer(): void;
  message(text: string): void;
}

export interface GoldState {
  step: number;              // 0 not started, 1 to 5 current step, 6 finished
  horses: boolean[];        // the three lost horses found (step 2)
  outlaws: number;           // outlaws beaten near the saloon (step 3)
  bossDead: boolean;
}

export interface ObjectiveF { title: string; text: string; target: { x: number; z: number; label: string } | null }

/**
 * "Gold rush", the storyline of the Land of F (the Wild West; pure rules, no graphics). A search, a defence, a train ride and a boss.
 *  1 Talk to Sheriff Flint. 2 Find the three runaway horses (20 coins). 3 Beat 5 outlaws near the saloon, tell the sheriff (30 coins).
 *  4 Talk to Finn at the station: the train takes you to Dry Gulch (40 coins). 5 Beat Big Fargo in the outlaw hideout; walk back and
 *  Sheriff Flint gives the letter F (100 coins).
 * Same promise rules as the other quests: things out of order do not count, rewards are paid once, promises are kept only when a
 * person has said all their lines.
 */
export class GoldQuest {
  state: GoldState = { step: 0, horses: [false, false, false], outlaws: 0, bossDead: false };
  completed = false;

  constructor(private hooks: GoldHooks) {}

  get step() { return this.state.step; }
  get horseCount() { return this.state.horses.filter(Boolean).length; }

  private setStep(n: number) { this.state.step = n; this.sync(); }

  /** Make the world match the step: Big Fargo waits in his hideout when step 5 starts. */
  sync() {
    const s = this.state;
    if (s.step === 5 && !s.bossDead) this.hooks.spawnBoss();
  }

  // ----- things that happen in the world -----
  onEnemyKilled(type: string) {
    const s = this.state;
    if (s.step === 3 && type === 'outlaw' && s.outlaws < OUTLAWS_NEEDED) {
      s.outlaws++;
      this.hooks.message(s.outlaws >= OUTLAWS_NEEDED ? 'The saloon is quiet! Tell Sheriff Flint.' : `Outlaws ${s.outlaws}/${OUTLAWS_NEEDED}`);
    }
    if (type === 'outlawboss' && s.step === 5 && !s.bossDead) {
      s.bossDead = true;
      this.hooks.cheer();
      this.hooks.message('Big Fargo is beaten! Tell Sheriff Flint.');
    }
  }

  /** Is horse `i` there to be found? (Only in step 2, and only once.) */
  canFindHorse(i: number) { const s = this.state; return s.step === 2 && !s.horses[i]; }

  onHorseFound(i: number) {
    if (!this.canFindHorse(i)) return;
    const s = this.state;
    s.horses[i] = true;
    if (this.horseCount >= HORSES_NEEDED) {
      this.hooks.giveCoins(20);
      this.hooks.message('All three horses are found! +20 Lettercoin');
      this.setStep(3);
    } else this.hooks.message(`Horses ${this.horseCount}/${HORSES_NEEDED}`);
  }

  /** What a person says, if the quest has something special to say right now. */
  dialogue(npcId: string): string[] | null {
    const s = this.state;
    if (npcId === 'flint') {
      if (s.step === 2) return [`Three runaway horses, partner. You have found ${this.horseCount} of ${HORSES_NEEDED}. They ran off into the desert when the outlaws fired their guns.`];
      if (s.step === 3 && s.outlaws >= OUTLAWS_NEEDED) return ['The outlaws ran out of town! Dusty Gulch is cheering.', 'Take 30 Lettercoin. Now go to Finn at the station and ride the train to Dry Gulch!'];
      if (s.step === 3) return [`Outlaws round the saloon! You have beaten ${s.outlaws} of ${OUTLAWS_NEEDED}. They hang around north of it.`];
      if (s.step === 5 && s.bossDead) return ['Big Fargo is beaten! Come back and tell me the whole story, partner.'];
    }
    if (npcId === 'flint' && s.step === 5 && s.bossDead && !this.completed) return ['You beat Big Fargo! The whole town is singing your name, and the horses are cheering.', 'The letter F is yours, partner. Wear it with pride, and take 100 Lettercoin.'];
    if (npcId === 'finn' && s.step === 3 && s.outlaws >= OUTLAWS_NEEDED) return ['The saloon is quiet! Tell Sheriff Flint, and then we can roll.'];
    return null;
  }

  /** The talk with a person ended (they said everything): this is when promises are kept. */
  onTalkEnded(npcId: string) {
    const s = this.state;
    if (npcId === 'flint') {
      if (s.step === 0 || s.step === 1) { this.setStep(2); this.hooks.message('New quest: Gold rush'); return; }
      if (s.step === 3 && s.outlaws >= OUTLAWS_NEEDED) { this.hooks.giveCoins(30); this.setStep(4); return; }
    }
    if (npcId === 'finn' && s.step === 4) { this.hooks.giveCoins(40); this.setStep(5); this.hooks.ride(); return; }
    if (npcId === 'flint' && s.step === 5 && s.bossDead && !this.completed) this.complete();
  }

  private complete() {
    this.completed = true;
    this.hooks.giveCoins(100);
    this.hooks.giveLetter('F');
    this.setStep(6);
    this.hooks.celebrate('You won the letter F!');
  }

  /** Jump to a step with everything before it done (tests and saves). */
  jumpTo(step: number) {
    const s = this.state;
    s.step = step;
    if (step >= 3) s.horses = [true, true, true];
    if (step >= 4) s.outlaws = OUTLAWS_NEEDED;
    s.bossDead = step >= 6 ? true : s.bossDead;
    this.completed = step >= 6;
    this.sync();
  }

  /** What to do now, and where. For the quest log and the marker. */
  objective(): ObjectiveF {
    const s = this.state;
    const elena = { ...PLACES_F.flint, label: 'Sheriff Flint' }, esteban = { ...PLACES_F.finn, label: 'Finn' }, elan = { ...PLACES_F.flint, label: 'Sheriff Flint' };
    switch (s.step) {
      case 0: case 1: return { title: TITLE_F, text: 'Talk to Sheriff Flint in front of his office.', target: elena };
      case 2: {
        const i = Math.max(0, s.horses.findIndex((b) => !b));
        return { title: TITLE_F, text: `Find the three lost horses (${this.horseCount}/${HORSES_NEEDED}).`, target: { ...PLACES_F.horses[i], label: 'A runaway horse' } };
      }
      case 3:
        return s.outlaws >= OUTLAWS_NEEDED
          ? { title: TITLE_F, text: 'Tell Sheriff Flint that the saloon is quiet.', target: elena }
          : { title: TITLE_F, text: `Beat the outlaws near the saloon (${s.outlaws}/${OUTLAWS_NEEDED}).`, target: { ...PLACES_F.saloon, label: 'The Saloon' } };
      case 4: return { title: TITLE_F, text: 'Talk to Finn at the station. The train is leaving!', target: esteban };
      case 5:
        return s.bossDead
          ? { title: TITLE_F, text: 'Tell Sheriff Flint that Big Fargo is beaten.', target: elan }
          : { title: TITLE_F, text: 'Beat Big Fargo in the outlaw hideout.', target: { ...PLACES_F.hideout, label: 'Outlaw Hideout' } };
      default: return { title: TITLE_F, text: 'Complete! The letter F is yours.', target: null };
    }
  }
}
