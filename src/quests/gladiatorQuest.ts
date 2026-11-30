import { PLACES_C } from '../world/zones';

export const WOLVES_NEEDED = 3;
export const BANDITS_NEEDED = 3;
export const HELMET_RADIUS = 2.8;
export const TITLE_C = 'Gladiator games';

export interface GladiatorHooks {
  giveCoins(n: number): void;
  giveLetter(letter: string): void;
  spawnChampion(): void;
  enableArena(on: boolean): void;
  celebrate(text: string): void;
  cheer(): void;
  message(text: string): void;
}

export interface GladiatorState {
  step: number;            // 0 not started, 1 to 5 current step, 6 finished
  wolves: number;
  bandits: number;
  hasHelmet: boolean;
  gamesWon: boolean;
  championDead: boolean;
}

export interface ObjectiveC { title: string; text: string; target: { x: number; z: number; label: string } | null }

/**
 * "Gladiator games", the storyline of the Land of C (pure rules, no graphics).
 *  1 Talk to Caesar Cato. 2 Beat 3 wolves, tell Caesar (20 coins). 3 Beat the bandits at their camp, take the stolen helmet,
 *  bring it to Cornelius (30 coins). 4 Win three arena rounds (40 coins). 5 Beat Champion Crassus; Caesar Cato gives the letter C (100 coins).
 * Same promise rules as "Hunt and fire": things out of order do not count, rewards are paid once, promises are kept
 * only when a person has said all their lines.
 */
export class GladiatorQuest {
  state: GladiatorState = { step: 0, wolves: 0, bandits: 0, hasHelmet: false, gamesWon: false, championDead: false };
  completed = false;

  constructor(private hooks: GladiatorHooks) {}

  get step() { return this.state.step; }

  private setStep(n: number) {
    this.state.step = n;
    this.sync();
  }

  /** Make the world match the step: the arena games are on in step 4 only; the champion appears in step 5. */
  sync() {
    const s = this.state;
    this.hooks.enableArena(s.step === 4 && !s.gamesWon);
    if (s.step === 5 && !s.championDead) this.hooks.spawnChampion();
  }

  // ----- things that happen in the world -----
  onEnemyKilled(type: string) {
    const s = this.state;
    if (s.step === 2 && type === 'wolf' && s.wolves < WOLVES_NEEDED) {
      s.wolves++;
      this.hooks.message(s.wolves >= WOLVES_NEEDED ? 'The wolves are beaten! Tell Caesar Cato.' : `Wolves ${s.wolves}/${WOLVES_NEEDED}`);
    }
    if (s.step === 3 && type === 'bandit' && s.bandits < BANDITS_NEEDED) {
      s.bandits++;
      this.hooks.message(s.bandits >= BANDITS_NEEDED ? 'The camp is quiet. Take the gladiator helmet!' : `Bandits ${s.bandits}/${BANDITS_NEEDED}`);
    }
    if (type === 'crassus' && s.step === 5 && !s.championDead) {
      s.championDead = true;
      this.hooks.cheer();
      this.hooks.message('Crassus is beaten! Tell Caesar Cato.');
    }
  }

  canTakeHelmet() { const s = this.state; return s.step === 3 && !s.hasHelmet && s.bandits >= BANDITS_NEEDED; }

  onHelmetTaken() {
    if (!this.canTakeHelmet()) return;
    this.state.hasHelmet = true;
    this.hooks.message('You have the helmet! Bring it to Cornelius.');
  }

  /** The three arena rounds were won. */
  onGamesWon() {
    const s = this.state;
    if (s.step !== 4 || s.gamesWon) return;
    s.gamesWon = true;
    this.hooks.giveCoins(40);
    this.hooks.message('You won the games! +40 Lettercoin');
    this.setStep(5);
  }

  /** What a person says, if the quest has something special to say right now. */
  dialogue(npcId: string): string[] | null {
    const s = this.state;
    if (npcId === 'caesar') {
      if (s.step === 2 && s.wolves >= WOLVES_NEEDED) return ['You beat the wolves! The road is safe again.', 'Take 20 Lettercoin for your bravery.'];
      if (s.step === 2) return [`Three wolves, young letter. You have beaten ${s.wolves} of ${WOLVES_NEEDED}. They hide in the Wolf Hills in the south-west. Take the dirt trail from the forum.`];
      if (s.step === 3 && s.hasHelmet) return ['You found the helmet! Quickly, bring it to Cornelius at the Colosseum.'];
      if (s.step === 5 && s.championDead && !this.completed) return ['Crassus is beaten! Listen to the crowd: they are cheering your name!', 'You are the hero of the Great Games! The letter C is yours. Wear it with pride, and take 100 Lettercoin.'];
    }
    if (npcId === 'cornelius' && s.step === 3 && s.hasHelmet) return ['You found the helmet! My gladiators are cheering!', 'Take 30 Lettercoin. Now go through the gate and win three rounds on the sand.'];
    return null;
  }

  /** The talk with a person ended (they said everything): this is when promises are kept. */
  onTalkEnded(npcId: string) {
    const s = this.state;
    if (npcId === 'caesar') {
      if (s.step === 0 || s.step === 1) { this.setStep(2); this.hooks.message('New quest: Gladiator games'); return; }
      if (s.step === 2 && s.wolves >= WOLVES_NEEDED) { this.hooks.giveCoins(20); this.setStep(3); return; }
      if (s.step === 5 && s.championDead && !this.completed) this.complete();
    }
    if (npcId === 'cornelius' && s.step === 3 && s.hasHelmet) { this.hooks.giveCoins(30); this.setStep(4); }
  }

  private complete() {
    this.completed = true;
    this.hooks.giveCoins(100);
    this.hooks.giveLetter('C');
    this.setStep(6);
    this.hooks.celebrate('You won the letter C!');
  }

  /** Jump to a step with everything before it done (tests and saves). */
  jumpTo(step: number) {
    const s = this.state;
    s.step = step;
    if (step >= 3) s.wolves = WOLVES_NEEDED;
    if (step >= 4) { s.bandits = BANDITS_NEEDED; s.hasHelmet = true; }
    if (step >= 5) s.gamesWon = true;
    s.championDead = step >= 6 ? true : s.championDead;
    this.completed = step >= 6;
    this.sync();
  }

  /** What to do now, and where. For the quest log and the marker. */
  objective(): ObjectiveC {
    const s = this.state;
    const caesar = { ...PLACES_C.caesar, label: 'Caesar Cato' };
    switch (s.step) {
      case 0: case 1: return { title: TITLE_C, text: 'Talk to Caesar Cato in the forum.', target: caesar };
      case 2:
        return s.wolves >= WOLVES_NEEDED
          ? { title: TITLE_C, text: 'Tell Caesar Cato that the wolves are beaten.', target: caesar }
          : { title: TITLE_C, text: `Beat the wolves in the Wolf Hills (${s.wolves}/${WOLVES_NEEDED}).`, target: { ...PLACES_C.hills, label: 'Wolf Hills' } };
      case 3:
        if (s.hasHelmet) return { title: TITLE_C, text: 'Bring the helmet to Cornelius at the Colosseum.', target: { ...PLACES_C.cornelius, label: 'Cornelius' } };
        if (s.bandits >= BANDITS_NEEDED) return { title: TITLE_C, text: 'Take the gladiator helmet in the bandit camp.', target: { ...PLACES_C.helmet, label: 'The helmet' } };
        return { title: TITLE_C, text: `Beat the bandits at their camp (${s.bandits}/${BANDITS_NEEDED}).`, target: { ...PLACES_C.camp, label: 'Bandit Camp' } };
      case 4: return { title: TITLE_C, text: 'Win three rounds in the Colosseum.', target: { ...PLACES_C.arena, label: 'The Colosseum' } };
      case 5:
        return s.championDead
          ? { title: TITLE_C, text: 'Tell Caesar Cato that Crassus is beaten.', target: caesar }
          : { title: TITLE_C, text: 'Beat Champion Crassus on the sand.', target: { ...PLACES_C.arena, label: 'The Colosseum' } };
      default: return { title: TITLE_C, text: 'Complete! The letter C is yours.', target: null };
    }
  }
}
