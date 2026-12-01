import { PLACES_B } from '../world/zones';

export const BEARS_NEEDED = 3;
export const THIEVES_NEEDED = 3;
export const BARS_NEEDED = 3;
export const PICKUP_RADIUS_B = 2.6;
export const TITLE_B = 'The stolen bronze';

export interface BronzeHooks {
  giveCoins(n: number): void;
  giveLetter(letter: string): void;
  spawnKing(): void;
  celebrate(text: string): void;
  cheer(): void;
  message(text: string): void;
}

export interface BronzeState {
  step: number;              // 0 not started, 1 to 5 current step, 6 finished
  bears: number;             // beaten in step 2
  thieves: number;           // beaten in step 3
  hasChest: boolean;         // the Bronze Chest from the Hillfort
  bars: boolean[];           // the three bronze bars on the farms (step 4)
  kingDead: boolean;
}

export interface ObjectiveB { title: string; text: string; target: { x: number; z: number; label: string } | null }

/**
 * "The stolen bronze", the storyline of the Land of B (pure rules, no graphics). Built like "Gladiator games".
 *  1 Talk to Chief Bran. 2 Beat 3 bears, tell Bran (20 coins). 3 Beat 3 thieves at the Hillfort, take the Bronze Chest, bring it to
 *  Brokk (30 coins). 4 Collect the three bronze bars on the farms (40 coins). 5 Beat the Bandit King on the Hillfort; Chief Bran gives
 *  the letter B (100 coins).
 * Same promise rules as the other quests: things out of order do not count, rewards are paid once, promises are kept only when a
 * person has said all their lines.
 */
export class BronzeQuest {
  state: BronzeState = { step: 0, bears: 0, thieves: 0, hasChest: false, bars: [false, false, false], kingDead: false };
  completed = false;

  constructor(private hooks: BronzeHooks) {}

  get step() { return this.state.step; }
  get barCount() { return this.state.bars.filter(Boolean).length; }

  private setStep(n: number) { this.state.step = n; this.sync(); }

  /** Make the world match the step: the Bandit King appears when step 5 starts. */
  sync() {
    const s = this.state;
    if (s.step === 5 && !s.kingDead) this.hooks.spawnKing();
  }

  // ----- things that happen in the world -----
  onEnemyKilled(type: string) {
    const s = this.state;
    if (s.step === 2 && type === 'bear' && s.bears < BEARS_NEEDED) {
      s.bears++;
      this.hooks.message(s.bears >= BEARS_NEEDED ? 'The trail is clear! Tell Chief Bran.' : `Bears ${s.bears}/${BEARS_NEEDED}`);
    }
    if (s.step === 3 && type === 'thief' && s.thieves < THIEVES_NEEDED) {
      s.thieves++;
      this.hooks.message(s.thieves >= THIEVES_NEEDED ? 'The hideout is quiet. Take the Bronze Chest!' : `Thieves ${s.thieves}/${THIEVES_NEEDED}`);
    }
    if (type === 'banditking' && s.step === 5 && !s.kingDead) {
      s.kingDead = true;
      this.hooks.cheer();
      this.hooks.message('The Bandit King is beaten! Tell Chief Bran.');
    }
  }

  canTakeChest() { const s = this.state; return s.step === 3 && !s.hasChest && s.thieves >= THIEVES_NEEDED; }

  onChestTaken() {
    if (!this.canTakeChest()) return;
    this.state.hasChest = true;
    this.hooks.message('You have the Bronze Chest! Bring it to Brokk.');
  }

  /** Is bar `i` there to be taken? (Only in step 4, and only once.) */
  canTakeBar(i: number) { const s = this.state; return s.step === 4 && !s.bars[i]; }

  onBarTaken(i: number) {
    if (!this.canTakeBar(i)) return;
    const s = this.state;
    s.bars[i] = true;
    if (this.barCount >= BARS_NEEDED) {
      this.hooks.giveCoins(40);
      this.hooks.message('All three bronze bars! +40 Lettercoin');
      this.setStep(5);
    } else this.hooks.message(`Bronze bars ${this.barCount}/${BARS_NEEDED}`);
  }

  /** What a person says, if the quest has something special to say right now. */
  dialogue(npcId: string): string[] | null {
    const s = this.state;
    if (npcId === 'bran') {
      if (s.step === 2 && s.bears >= BEARS_NEEDED) return ['You beat the bears! The trail is open again.', 'Take 20 Lettercoin for your bravery.'];
      if (s.step === 2) return [`Three bears, young letter. You have beaten ${s.bears} of ${BEARS_NEEDED}. They roam the Bear Woods in the south-west. They look cuddly. They are not.`];
      if (s.step === 3 && s.hasChest) return ['You found the Bronze Chest! Quickly, bring it to Brokk at the forge.'];
      if (s.step === 4) return [`The three bronze bars, young letter. You have found ${this.barCount} of ${BARS_NEEDED}. They shine on the farms. Even a goat could find them.`];
      if (s.step === 5 && s.kingDead && !this.completed) return ['The Bandit King is beaten! Listen to the village: everybody is cheering your name!', 'You are the hero of the Land of B! The letter B is yours. Wear it with pride, and take 100 Lettercoin.'];
    }
    if (npcId === 'brokk') {
      if (s.step === 3 && s.hasChest) return ['The Bronze Chest! You found it! My hammer is crying with joy.', 'Take 30 Lettercoin. The chest is empty though: the thieves dropped three bronze bars on the farms. Find them for me!'];
      if (s.step === 4) return [`I still need my bronze bars. You have found ${this.barCount} of ${BARS_NEEDED}. Look on the farms: they shine in the wheat.`];
    }
    return null;
  }

  /** The talk with a person ended (they said everything): this is when promises are kept. */
  onTalkEnded(npcId: string) {
    const s = this.state;
    if (npcId === 'bran') {
      if (s.step === 0 || s.step === 1) { this.setStep(2); this.hooks.message('New quest: The stolen bronze'); return; }
      if (s.step === 2 && s.bears >= BEARS_NEEDED) { this.hooks.giveCoins(20); this.setStep(3); return; }
      if (s.step === 5 && s.kingDead && !this.completed) this.complete();
    }
    if (npcId === 'brokk' && s.step === 3 && s.hasChest) { this.hooks.giveCoins(30); this.setStep(4); }
  }

  private complete() {
    this.completed = true;
    this.hooks.giveCoins(100);
    this.hooks.giveLetter('B');
    this.setStep(6);
    this.hooks.celebrate('You won the letter B!');
  }

  /** Jump to a step with everything before it done (tests and saves). */
  jumpTo(step: number) {
    const s = this.state;
    s.step = step;
    if (step >= 3) s.bears = BEARS_NEEDED;
    if (step >= 4) { s.thieves = THIEVES_NEEDED; s.hasChest = true; }
    if (step >= 5) s.bars = [true, true, true];
    s.kingDead = step >= 6 ? true : s.kingDead;
    this.completed = step >= 6;
    this.sync();
  }

  /** What to do now, and where. For the quest log and the marker. */
  objective(): ObjectiveB {
    const s = this.state;
    const bran = { ...PLACES_B.bran, label: 'Chief Bran' }, brokk = { ...PLACES_B.brokk, label: 'Brokk' };
    switch (s.step) {
      case 0: case 1: return { title: TITLE_B, text: 'Talk to Chief Bran at the Moot Circle.', target: bran };
      case 2:
        return s.bears >= BEARS_NEEDED
          ? { title: TITLE_B, text: 'Tell Chief Bran that the bears are beaten.', target: bran }
          : { title: TITLE_B, text: `Beat the bears in the Bear Woods (${s.bears}/${BEARS_NEEDED}).`, target: { ...PLACES_B.woods, label: 'Bear Woods' } };
      case 3:
        if (s.hasChest) return { title: TITLE_B, text: 'Bring the Bronze Chest to Brokk at the forge.', target: brokk };
        if (s.thieves >= THIEVES_NEEDED) return { title: TITLE_B, text: 'Take the Bronze Chest in the Hillfort.', target: { ...PLACES_B.chest, label: 'The Bronze Chest' } };
        return { title: TITLE_B, text: `Beat the thieves at the Hillfort (${s.thieves}/${THIEVES_NEEDED}).`, target: { ...PLACES_B.hillfort, label: 'The Hillfort' } };
      case 4: {
        const i = Math.max(0, s.bars.findIndex((b) => !b));
        return { title: TITLE_B, text: `Find the bronze bars on the farms (${this.barCount}/${BARS_NEEDED}).`, target: { ...PLACES_B.bars[i], label: 'A bronze bar' } };
      }
      case 5:
        return s.kingDead
          ? { title: TITLE_B, text: 'Tell Chief Bran that the Bandit King is beaten.', target: bran }
          : { title: TITLE_B, text: 'Beat the Bandit King on the Hillfort.', target: { ...PLACES_B.hillfort, label: 'The Hillfort' } };
      default: return { title: TITLE_B, text: 'Complete! The letter B is yours.', target: null };
    }
  }
}
