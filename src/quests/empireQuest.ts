import { PLACES_G } from '../world/zones';

export const CANNONS_NEEDED = 3;
export const SOLDIERS_NEEDED = 5;
export const PICKUP_RADIUS_G = 2.8;
export const TITLE_G = 'March on Napoleon';

export interface EmpireHooks {
  giveCoins(n: number): void;
  giveLetter(letter: string): void;
  spawnBoss(): void;
  /** Gaspard flies the balloon: fade out, the Hill of Glory appears. */
  ride(): void;
  celebrate(text: string): void;
  cheer(): void;
  message(text: string): void;
}

export interface EmpireState {
  step: number;              // 0 not started, 1 to 5 current step, 6 finished
  cannons: boolean[];        // the three lost cannons found (step 2)
  soldiers: number;           // soldiers beaten near the town hall (step 3)
  bossDead: boolean;
}

export interface ObjectiveG { title: string; text: string; target: { x: number; z: number; label: string } | null }

/**
 * "March on Napoleon", the storyline of the Land of G (the age of Napoleon, 1805; pure rules, no graphics). A search, a defence, a balloon ride and a boss.
 *  1 Talk to General Gaston. 2 Find the three cannons (20 coins). 3 Beat 5 soldiers near the town hall, tell the captain (30 coins).
 *  4 Talk to Gaspard at the battery: the balloon takes you to the Hill of Glory (40 coins). 5 Beat Napoleon in his camp; walk back and
 *  General Gaston gives the letter G (100 coins).
 * Same promise rules as the other quests: things out of order do not count, rewards are paid once, promises are kept only when a
 * person has said all their lines.
 */
export class EmpireQuest {
  state: EmpireState = { step: 0, cannons: [false, false, false], soldiers: 0, bossDead: false };
  completed = false;

  constructor(private hooks: EmpireHooks) {}

  get step() { return this.state.step; }
  get cannonCount() { return this.state.cannons.filter(Boolean).length; }

  private setStep(n: number) { this.state.step = n; this.sync(); }

  /** Make the world match the step: Napoleon waits in his nest when step 5 starts. */
  sync() {
    const s = this.state;
    if (s.step === 5 && !s.bossDead) this.hooks.spawnBoss();
  }

  // ----- things that happen in the world -----
  onEnemyKilled(type: string) {
    const s = this.state;
    if (s.step === 3 && type === 'grenadier' && s.soldiers < SOLDIERS_NEEDED) {
      s.soldiers++;
      this.hooks.message(s.soldiers >= SOLDIERS_NEEDED ? 'The town hall is quiet! Tell General Gaston.' : `Grenadiers ${s.soldiers}/${SOLDIERS_NEEDED}`);
    }
    if (type === 'napoleon' && s.step === 5 && !s.bossDead) {
      s.bossDead = true;
      this.hooks.cheer();
      this.hooks.message('Napoleon is beaten! Tell General Gaston.');
    }
  }

  /** Is cannon `i` there to be found? (Only in step 2, and only once.) */
  canFindCannon(i: number) { const s = this.state; return s.step === 2 && !s.cannons[i]; }

  onCannonFound(i: number) {
    if (!this.canFindCannon(i)) return;
    const s = this.state;
    s.cannons[i] = true;
    if (this.cannonCount >= CANNONS_NEEDED) {
      this.hooks.giveCoins(20);
      this.hooks.message('All three cannons are found! +20 Lettercoin');
      this.setStep(3);
    } else this.hooks.message(`Cannons ${this.cannonCount}/${CANNONS_NEEDED}`);
  }

  /** What a person says, if the quest has something special to say right now. */
  dialogue(npcId: string): string[] | null {
    const s = this.state;
    if (npcId === 'gaston') {
      if (s.step === 2) return [`Three cannons rolled away, mon ami. You have found ${this.cannonCount} of ${CANNONS_NEEDED}. Look for a golden sparkle in the fields.`];
      if (s.step === 3 && s.soldiers >= SOLDIERS_NEEDED) return ['The grenadiers ran away! Grandville is cheering.', 'Take 30 Lettercoin. Now go to Gaspard at the battery and ride the balloon to the Hill of Glory!'];
      if (s.step === 3) return [`Grenadiers round the town hall! You have beaten ${s.soldiers} of ${SOLDIERS_NEEDED}. They march north of it.`];
      if (s.step === 5 && s.bossDead) return ['Napoleon is beaten! Come back and tell me the whole story, mon ami.'];
    }
    if (npcId === 'gaston' && s.step === 5 && s.bossDead && !this.completed) return ['You beat Napoleon! The whole town is cheering your name, and the cannons are firing for you.', 'The letter G is yours, mon ami. Wear it with pride, and take 100 Lettercoin.'];
    if (npcId === 'gaspard' && s.step === 3 && s.soldiers >= SOLDIERS_NEEDED) return ['The square is quiet! Tell General Gaston, and then we can float away.'];
    return null;
  }

  /** The talk with a person ended (they said everything): this is when promises are kept. */
  onTalkEnded(npcId: string) {
    const s = this.state;
    if (npcId === 'gaston') {
      if (s.step === 0 || s.step === 1) { this.setStep(2); this.hooks.message('New quest: March on Napoleon'); return; }
      if (s.step === 3 && s.soldiers >= SOLDIERS_NEEDED) { this.hooks.giveCoins(30); this.setStep(4); return; }
    }
    if (npcId === 'gaspard' && s.step === 4) { this.hooks.giveCoins(40); this.setStep(5); this.hooks.ride(); return; }
    if (npcId === 'gaston' && s.step === 5 && s.bossDead && !this.completed) this.complete();
  }

  private complete() {
    this.completed = true;
    this.hooks.giveCoins(100);
    this.hooks.giveLetter('G');
    this.setStep(6);
    this.hooks.celebrate('You won the letter G!');
  }

  /** Jump to a step with everything before it done (tests and saves). */
  jumpTo(step: number) {
    const s = this.state;
    s.step = step;
    if (step >= 3) s.cannons = [true, true, true];
    if (step >= 4) s.soldiers = SOLDIERS_NEEDED;
    s.bossDead = step >= 6 ? true : s.bossDead;
    this.completed = step >= 6;
    this.sync();
  }

  /** What to do now, and where. For the quest log and the marker. */
  objective(): ObjectiveG {
    const s = this.state;
    const elena = { ...PLACES_G.gus, label: 'General Gaston' }, esteban = { ...PLACES_G.gizmo, label: 'Gaspard' }, elan = { ...PLACES_G.gus, label: 'General Gaston' };
    switch (s.step) {
      case 0: case 1: return { title: TITLE_G, text: 'Talk to General Gaston in front of the town hall.', target: elena };
      case 2: {
        const i = Math.max(0, s.cannons.findIndex((b) => !b));
        return { title: TITLE_G, text: `Find the three lost cannons (${this.cannonCount}/${CANNONS_NEEDED}).`, target: { ...PLACES_G.cannons[i], label: 'A lost cannon' } };
      }
      case 3:
        return s.soldiers >= SOLDIERS_NEEDED
          ? { title: TITLE_G, text: 'Tell General Gaston that the town hall is quiet.', target: elena }
          : { title: TITLE_G, text: `Beat the grenadiers near the town hall (${s.soldiers}/${SOLDIERS_NEEDED}).`, target: { ...PLACES_G.dome, label: 'The Town Hall' } };
      case 4: return { title: TITLE_G, text: 'Talk to Gaspard at the battery. The balloon is ready!', target: esteban };
      case 5:
        return s.bossDead
          ? { title: TITLE_G, text: 'Tell General Gaston that Napoleon is beaten.', target: elan }
          : { title: TITLE_G, text: 'Beat Napoleon in his camp.', target: { ...PLACES_G.nest, label: 'Napoleon\'s Camp' } };
      default: return { title: TITLE_G, text: 'Complete! The letter G is yours.', target: null };
    }
  }
}
