import { PLACES_D } from '../world/zones';

export const GOBLINS_NEEDED = 3;
export const KNIGHTS_NEEDED = 3;
export const RUNES_NEEDED = 3;
export const PICKUP_RADIUS_D = 2.6;
export const TITLE_D = 'Dragon trouble';

export interface DragonHooks {
  giveCoins(n: number): void;
  giveLetter(letter: string): void;
  spawnDragon(): void;
  celebrate(text: string): void;
  cheer(): void;
  message(text: string): void;
}

export interface DragonState {
  step: number;              // 0 not started, 1 to 5 current step, 6 finished
  goblins: number;             // beaten in step 2
  knights: number;           // beaten in step 3
  hasCrown: boolean;         // the Royal Crown from the knights' camp
  runes: boolean[];           // the three rune stones in the Dark Forest (step 4)
  dragonDead: boolean;
}

export interface ObjectiveD { title: string; text: string; target: { x: number; z: number; label: string } | null }

/**
 * "Dragon trouble", the storyline of the Land of D (pure rules, no graphics). Built like "The stolen bronze".
 *  1 Talk to King Dorian. 2 Beat 3 goblins, tell the king (20 coins). 3 Beat 3 dark knights at their camp, take the Royal Crown, bring it
 *  to Dunstan (30 coins). 4 Collect the three rune stones in the Dark Forest (40 coins). 5 Beat the Dragon at Dragon's Peak; King Dorian
 *  gives the letter D (100 coins).
 * Same promise rules as the other quests: things out of order do not count, rewards are paid once, promises are kept only when a
 * person has said all their lines.
 */
export class DragonQuest {
  state: DragonState = { step: 0, goblins: 0, knights: 0, hasCrown: false, runes: [false, false, false], dragonDead: false };
  completed = false;

  constructor(private hooks: DragonHooks) {}

  get step() { return this.state.step; }
  get runeCount() { return this.state.runes.filter(Boolean).length; }

  private setStep(n: number) { this.state.step = n; this.sync(); }

  /** Make the world match the step: the Dragon wakes up when step 5 starts. */
  sync() {
    const s = this.state;
    if (s.step === 5 && !s.dragonDead) this.hooks.spawnDragon();
  }

  // ----- things that happen in the world -----
  onEnemyKilled(type: string) {
    const s = this.state;
    if (s.step === 2 && type === 'goblin' && s.goblins < GOBLINS_NEEDED) {
      s.goblins++;
      this.hooks.message(s.goblins >= GOBLINS_NEEDED ? 'The goblins are gone! Tell King Dorian.' : `Goblins ${s.goblins}/${GOBLINS_NEEDED}`);
    }
    if (s.step === 3 && type === 'darkknight' && s.knights < KNIGHTS_NEEDED) {
      s.knights++;
      this.hooks.message(s.knights >= KNIGHTS_NEEDED ? 'The dark knights have fled. Take the Royal Crown!' : `Dark knights ${s.knights}/${KNIGHTS_NEEDED}`);
    }
    if (type === 'dragon' && s.step === 5 && !s.dragonDead) {
      s.dragonDead = true;
      this.hooks.cheer();
      this.hooks.message('The Dragon is beaten! Tell King Dorian.');
    }
  }

  canTakeCrown() { const s = this.state; return s.step === 3 && !s.hasCrown && s.knights >= KNIGHTS_NEEDED; }

  onCrownTaken() {
    if (!this.canTakeCrown()) return;
    this.state.hasCrown = true;
    this.hooks.message('You have the Royal Crown! Bring it to Dunstan.');
  }

  /** Is bar `i` there to be taken? (Only in step 4, and only once.) */
  canTakeRune(i: number) { const s = this.state; return s.step === 4 && !s.runes[i]; }

  onRuneTaken(i: number) {
    if (!this.canTakeRune(i)) return;
    const s = this.state;
    s.runes[i] = true;
    if (this.runeCount >= RUNES_NEEDED) {
      this.hooks.giveCoins(40);
      this.hooks.message('All three rune stones! +40 Lettercoin');
      this.setStep(5);
    } else this.hooks.message(`Rune stones ${this.runeCount}/${RUNES_NEEDED}`);
  }

  /** What a person says, if the quest has something special to say right now. */
  dialogue(npcId: string): string[] | null {
    const s = this.state;
    if (npcId === 'dorian') {
      if (s.step === 2 && s.goblins >= GOBLINS_NEEDED) return ['You beat the goblins! The trail is open again.', 'Take 20 Lettercoin for your bravery.'];
      if (s.step === 2) return [`Three goblins, young letter. You have beaten ${s.goblins} of ${GOBLINS_NEEDED}. They hide in the Dark Forest in the west. They are small, green and very rude.`];
      if (s.step === 3 && s.hasCrown) return ['You found the Royal Crown! Quickly, bring it to Dunstan at the smithy.'];
      if (s.step === 4) return [`The three rune stones, young letter. You have found ${this.runeCount} of ${RUNES_NEEDED}. They glow in the Dark Forest. Even a sleepy knight could find them.`];
      if (s.step === 5 && s.dragonDead && !this.completed) return ['The Dragon is beaten! Listen to the town: everybody is cheering your name!', 'You are the hero of the Land of D! The letter D is yours. Wear it with pride, and take 100 Lettercoin.'];
    }
    if (npcId === 'dunstan') {
      if (s.step === 3 && s.hasCrown) return ['The Royal Crown! You found it! My hammer is crying with joy.', 'Take 30 Lettercoin. It is bent and dusty though. I need three glowing rune stones from the Dark Forest to make it shine again. Find them for me!'];
      if (s.step === 4) return [`I still need my rune stones. You have found ${this.runeCount} of ${RUNES_NEEDED}. Look in the Dark Forest: they glow between the pines.`];
    }
    return null;
  }

  /** The talk with a person ended (they said everything): this is when promises are kept. */
  onTalkEnded(npcId: string) {
    const s = this.state;
    if (npcId === 'dorian') {
      if (s.step === 0 || s.step === 1) { this.setStep(2); this.hooks.message('New quest: Dragon trouble'); return; }
      if (s.step === 2 && s.goblins >= GOBLINS_NEEDED) { this.hooks.giveCoins(20); this.setStep(3); return; }
      if (s.step === 5 && s.dragonDead && !this.completed) this.complete();
    }
    if (npcId === 'dunstan' && s.step === 3 && s.hasCrown) { this.hooks.giveCoins(30); this.setStep(4); }
  }

  private complete() {
    this.completed = true;
    this.hooks.giveCoins(100);
    this.hooks.giveLetter('D');
    this.setStep(6);
    this.hooks.celebrate('You won the letter D!');
  }

  /** Jump to a step with everything before it done (tests and saves). */
  jumpTo(step: number) {
    const s = this.state;
    s.step = step;
    if (step >= 3) s.goblins = GOBLINS_NEEDED;
    if (step >= 4) { s.knights = KNIGHTS_NEEDED; s.hasCrown = true; }
    if (step >= 5) s.runes = [true, true, true];
    s.dragonDead = step >= 6 ? true : s.dragonDead;
    this.completed = step >= 6;
    this.sync();
  }

  /** What to do now, and where. For the quest log and the marker. */
  objective(): ObjectiveD {
    const s = this.state;
    const bran = { ...PLACES_D.dorian, label: 'King Dorian' }, brokk = { ...PLACES_D.dunstan, label: 'Dunstan' };
    switch (s.step) {
      case 0: case 1: return { title: TITLE_D, text: 'Talk to King Dorian in the castle.', target: bran };
      case 2:
        return s.goblins >= GOBLINS_NEEDED
          ? { title: TITLE_D, text: 'Tell King Dorian that the goblins are beaten.', target: bran }
          : { title: TITLE_D, text: `Beat the goblins in the Dark Forest (${s.goblins}/${GOBLINS_NEEDED}).`, target: { ...PLACES_D.forest, label: 'Dark Forest' } };
      case 3:
        if (s.hasCrown) return { title: TITLE_D, text: 'Bring the Royal Crown to Dunstan at the smithy.', target: brokk };
        if (s.knights >= KNIGHTS_NEEDED) return { title: TITLE_D, text: "Take the Royal Crown in the knights' camp.", target: { ...PLACES_D.crown, label: 'The Royal Crown' } };
        return { title: TITLE_D, text: `Beat the dark knights at their camp (${s.knights}/${KNIGHTS_NEEDED}).`, target: { ...PLACES_D.camp, label: "Knights' camp" } };
      case 4: {
        const i = Math.max(0, s.runes.findIndex((b) => !b));
        return { title: TITLE_D, text: `Find the rune stones in the Dark Forest (${this.runeCount}/${RUNES_NEEDED}).`, target: { ...PLACES_D.runes[i], label: 'A rune stone' } };
      }
      case 5:
        return s.dragonDead
          ? { title: TITLE_D, text: 'Tell King Dorian that the Dragon is beaten.', target: bran }
          : { title: TITLE_D, text: "Beat the Dragon at Dragon's Peak.", target: { ...PLACES_D.lair, label: "Dragon's Peak" } };
      default: return { title: TITLE_D, text: 'Complete! The letter D is yours.', target: null };
    }
  }
}
