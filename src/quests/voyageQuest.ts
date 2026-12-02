import { PLACES_E } from '../world/zones';

export const SAILORS_NEEDED = 3;
export const PIRATES_NEEDED = 5;
export const PICKUP_RADIUS_E = 2.8;
export const TITLE_E = 'The new world';

export interface VoyageHooks {
  giveCoins(n: number): void;
  giveLetter(letter: string): void;
  spawnCaptain(): void;
  /** Esteban sails: fade out, the new world appears. */
  sail(): void;
  celebrate(text: string): void;
  cheer(): void;
  message(text: string): void;
}

export interface VoyageState {
  step: number;              // 0 not started, 1 to 5 current step, 6 finished
  sailors: boolean[];        // the three lost sailors found (step 2)
  pirates: number;           // pirates beaten at the harbour (step 3)
  captainDead: boolean;
}

export interface ObjectiveE { title: string; text: string; target: { x: number; z: number; label: string } | null }

/**
 * "The new world", the storyline of the Land of E (about the year 1492; pure rules, no graphics). Its steps are of different kinds than
 * the other lands: a search, a defence, a voyage and a boss.
 *  1 Talk to Queen Elena. 2 Find the three lost sailors (20 coins). 3 Beat 5 pirates at the harbour, tell the queen (30 coins).
 *  4 Talk to Esteban on the pier: the ships sail to the new world (40 coins). 5 Beat Captain Ebon at the Pirate Cove; Chief Elan gives
 *  the letter E (100 coins).
 * Same promise rules as the other quests: things out of order do not count, rewards are paid once, promises are kept only when a
 * person has said all their lines.
 */
export class VoyageQuest {
  state: VoyageState = { step: 0, sailors: [false, false, false], pirates: 0, captainDead: false };
  completed = false;

  constructor(private hooks: VoyageHooks) {}

  get step() { return this.state.step; }
  get sailorCount() { return this.state.sailors.filter(Boolean).length; }

  private setStep(n: number) { this.state.step = n; this.sync(); }

  /** Make the world match the step: Captain Ebon waits at the cove when step 5 starts. */
  sync() {
    const s = this.state;
    if (s.step === 5 && !s.captainDead) this.hooks.spawnCaptain();
  }

  // ----- things that happen in the world -----
  onEnemyKilled(type: string) {
    const s = this.state;
    if (s.step === 3 && type === 'pirate' && s.pirates < PIRATES_NEEDED) {
      s.pirates++;
      this.hooks.message(s.pirates >= PIRATES_NEEDED ? 'The harbour is clear! Tell Queen Elena.' : `Pirates ${s.pirates}/${PIRATES_NEEDED}`);
    }
    if (type === 'piratecaptain' && s.step === 5 && !s.captainDead) {
      s.captainDead = true;
      this.hooks.cheer();
      this.hooks.message('Captain Ebon is beaten! Tell Chief Elan.');
    }
  }

  /** Is sailor `i` there to be found? (Only in step 2, and only once.) */
  canFindSailor(i: number) { const s = this.state; return s.step === 2 && !s.sailors[i]; }

  onSailorFound(i: number) {
    if (!this.canFindSailor(i)) return;
    const s = this.state;
    s.sailors[i] = true;
    if (this.sailorCount >= SAILORS_NEEDED) {
      this.hooks.giveCoins(20);
      this.hooks.message('All three sailors are found! +20 Lettercoin');
      this.setStep(3);
    } else this.hooks.message(`Sailors ${this.sailorCount}/${SAILORS_NEEDED}`);
  }

  /** What a person says, if the quest has something special to say right now. */
  dialogue(npcId: string): string[] | null {
    const s = this.state;
    if (npcId === 'elena') {
      if (s.step === 2) return [`Three lost sailors, young letter. You have found ${this.sailorCount} of ${SAILORS_NEEDED}. One is west of the town, one is near the lighthouse and one is at the edge of the jungle.`];
      if (s.step === 3 && s.pirates >= PIRATES_NEEDED) return ['The pirates are gone from the harbour! The whole town is cheering.', 'Take 30 Lettercoin. Now go to Esteban on the pier and begin the great voyage!'];
      if (s.step === 3) return [`Pirates in my harbour! You have beaten ${s.pirates} of ${PIRATES_NEEDED}. They roam near the quay.`];
      if (s.step === 5 && s.captainDead) return ['Captain Ebon is beaten! Go and tell Chief Elan on the New Shore. He is the one who gives out the letter.'];
    }
    if (npcId === 'elan' && s.step === 5 && s.captainDead && !this.completed) return ['You beat Captain Ebon! Our fishermen are singing your name.', 'The letter E is yours, brave friend. Take 100 Lettercoin, and may the winds always be on your side.'];
    if (npcId === 'esteban' && s.step === 3 && s.pirates >= PIRATES_NEEDED) return ['The harbour is clear! Tell Queen Elena, and then we can sail.'];
    return null;
  }

  /** The talk with a person ended (they said everything): this is when promises are kept. */
  onTalkEnded(npcId: string) {
    const s = this.state;
    if (npcId === 'elena') {
      if (s.step === 0 || s.step === 1) { this.setStep(2); this.hooks.message('New quest: The new world'); return; }
      if (s.step === 3 && s.pirates >= PIRATES_NEEDED) { this.hooks.giveCoins(30); this.setStep(4); return; }
    }
    if (npcId === 'esteban' && s.step === 4) { this.hooks.giveCoins(40); this.setStep(5); this.hooks.sail(); return; }
    if (npcId === 'elan' && s.step === 5 && s.captainDead && !this.completed) this.complete();
  }

  private complete() {
    this.completed = true;
    this.hooks.giveCoins(100);
    this.hooks.giveLetter('E');
    this.setStep(6);
    this.hooks.celebrate('You won the letter E!');
  }

  /** Jump to a step with everything before it done (tests and saves). */
  jumpTo(step: number) {
    const s = this.state;
    s.step = step;
    if (step >= 3) s.sailors = [true, true, true];
    if (step >= 4) s.pirates = PIRATES_NEEDED;
    s.captainDead = step >= 6 ? true : s.captainDead;
    this.completed = step >= 6;
    this.sync();
  }

  /** What to do now, and where. For the quest log and the marker. */
  objective(): ObjectiveE {
    const s = this.state;
    const elena = { ...PLACES_E.elena, label: 'Queen Elena' }, esteban = { ...PLACES_E.esteban, label: 'Esteban' }, elan = { ...PLACES_E.elan, label: 'Chief Elan' };
    switch (s.step) {
      case 0: case 1: return { title: TITLE_E, text: 'Talk to Queen Elena in her palace.', target: elena };
      case 2: {
        const i = Math.max(0, s.sailors.findIndex((b) => !b));
        return { title: TITLE_E, text: `Find the three lost sailors (${this.sailorCount}/${SAILORS_NEEDED}).`, target: { ...PLACES_E.sailors[i], label: 'A lost sailor' } };
      }
      case 3:
        return s.pirates >= PIRATES_NEEDED
          ? { title: TITLE_E, text: 'Tell Queen Elena that the harbour is clear.', target: elena }
          : { title: TITLE_E, text: `Beat the pirates at the harbour (${s.pirates}/${PIRATES_NEEDED}).`, target: { ...PLACES_E.harbour, label: 'The Harbour' } };
      case 4: return { title: TITLE_E, text: 'Talk to Esteban on the pier. The great voyage begins!', target: esteban };
      case 5:
        return s.captainDead
          ? { title: TITLE_E, text: 'Tell Chief Elan that Captain Ebon is beaten.', target: elan }
          : { title: TITLE_E, text: 'Beat Captain Ebon at the Pirate Cove.', target: { ...PLACES_E.captain, label: 'Pirate Cove' } };
      default: return { title: TITLE_E, text: 'Complete! The letter E is yours.', target: null };
    }
  }
}
