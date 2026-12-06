import { PLACES_G } from '../world/zones';

export const CRYSTALS_NEEDED = 3;
export const ALIENS_NEEDED = 5;
export const PICKUP_RADIUS_G = 2.8;
export const TITLE_G = 'Galaxy rescue';

export interface GalaxyHooks {
  giveCoins(n: number): void;
  giveLetter(letter: string): void;
  spawnBoss(): void;
  /** Gizmo launches the rocket: fade out, Comet Landing appears. */
  ride(): void;
  celebrate(text: string): void;
  cheer(): void;
  message(text: string): void;
}

export interface GalaxyState {
  step: number;              // 0 not started, 1 to 5 current step, 6 finished
  crystals: boolean[];        // the three lost crystals found (step 2)
  aliens: number;           // aliens beaten near the dome (step 3)
  bossDead: boolean;
}

export interface ObjectiveG { title: string; text: string; target: { x: number; z: number; label: string } | null }

/**
 * "Galaxy rescue", the storyline of the Land of G (the Moon Base; pure rules, no graphics). A search, a defence, a rocket ride and a boss.
 *  1 Talk to Captain Gus. 2 Find the three power crystals (20 coins). 3 Beat 5 aliens near the dome, tell the captain (30 coins).
 *  4 Talk to Gizmo at the launch pad: the rocket takes you to Comet Landing (40 coins). 5 Beat Gorgax in the alien nest; walk back and
 *  Captain Gus gives the letter G (100 coins).
 * Same promise rules as the other quests: things out of order do not count, rewards are paid once, promises are kept only when a
 * person has said all their lines.
 */
export class GalaxyQuest {
  state: GalaxyState = { step: 0, crystals: [false, false, false], aliens: 0, bossDead: false };
  completed = false;

  constructor(private hooks: GalaxyHooks) {}

  get step() { return this.state.step; }
  get crystalCount() { return this.state.crystals.filter(Boolean).length; }

  private setStep(n: number) { this.state.step = n; this.sync(); }

  /** Make the world match the step: Gorgax waits in his nest when step 5 starts. */
  sync() {
    const s = this.state;
    if (s.step === 5 && !s.bossDead) this.hooks.spawnBoss();
  }

  // ----- things that happen in the world -----
  onEnemyKilled(type: string) {
    const s = this.state;
    if (s.step === 3 && type === 'alien' && s.aliens < ALIENS_NEEDED) {
      s.aliens++;
      this.hooks.message(s.aliens >= ALIENS_NEEDED ? 'The dome is quiet! Tell Captain Gus.' : `Aliens ${s.aliens}/${ALIENS_NEEDED}`);
    }
    if (type === 'alienboss' && s.step === 5 && !s.bossDead) {
      s.bossDead = true;
      this.hooks.cheer();
      this.hooks.message('Gorgax is beaten! Tell Captain Gus.');
    }
  }

  /** Is crystal `i` there to be found? (Only in step 2, and only once.) */
  canFindCrystal(i: number) { const s = this.state; return s.step === 2 && !s.crystals[i]; }

  onCrystalFound(i: number) {
    if (!this.canFindCrystal(i)) return;
    const s = this.state;
    s.crystals[i] = true;
    if (this.crystalCount >= CRYSTALS_NEEDED) {
      this.hooks.giveCoins(20);
      this.hooks.message('All three crystals are found! +20 Lettercoin');
      this.setStep(3);
    } else this.hooks.message(`Crystals ${this.crystalCount}/${CRYSTALS_NEEDED}`);
  }

  /** What a person says, if the quest has something special to say right now. */
  dialogue(npcId: string): string[] | null {
    const s = this.state;
    if (npcId === 'gus') {
      if (s.step === 2) return [`Three power crystals fell from the sky, cadet. You have found ${this.crystalCount} of ${CRYSTALS_NEEDED}. They glow, so look for a blue sparkle on the moon dust.`];
      if (s.step === 3 && s.aliens >= ALIENS_NEEDED) return ['The aliens ran away! Moon Base Gamma is cheering.', 'Take 30 Lettercoin. Now go to Gizmo at the launch pad and ride the rocket to Comet Landing!'];
      if (s.step === 3) return [`Outlaws round the dome! You have beaten ${s.aliens} of ${ALIENS_NEEDED}. They hang around north of it.`];
      if (s.step === 5 && s.bossDead) return ['Gorgax is beaten! Come back and tell me the whole story, cadet.'];
    }
    if (npcId === 'gus' && s.step === 5 && s.bossDead && !this.completed) return ['You beat Gorgax! The whole base is cheering your name, and the stars are blinking for you.', 'The letter G is yours, space hero. Wear it with pride, and take 100 Lettercoin.'];
    if (npcId === 'gizmo' && s.step === 3 && s.aliens >= ALIENS_NEEDED) return ['The dome is quiet! Tell Captain Gus, and then we can blast off.'];
    return null;
  }

  /** The talk with a person ended (they said everything): this is when promises are kept. */
  onTalkEnded(npcId: string) {
    const s = this.state;
    if (npcId === 'gus') {
      if (s.step === 0 || s.step === 1) { this.setStep(2); this.hooks.message('New quest: Galaxy rescue'); return; }
      if (s.step === 3 && s.aliens >= ALIENS_NEEDED) { this.hooks.giveCoins(30); this.setStep(4); return; }
    }
    if (npcId === 'gizmo' && s.step === 4) { this.hooks.giveCoins(40); this.setStep(5); this.hooks.ride(); return; }
    if (npcId === 'gus' && s.step === 5 && s.bossDead && !this.completed) this.complete();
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
    if (step >= 3) s.crystals = [true, true, true];
    if (step >= 4) s.aliens = ALIENS_NEEDED;
    s.bossDead = step >= 6 ? true : s.bossDead;
    this.completed = step >= 6;
    this.sync();
  }

  /** What to do now, and where. For the quest log and the marker. */
  objective(): ObjectiveG {
    const s = this.state;
    const elena = { ...PLACES_G.gus, label: 'Captain Gus' }, esteban = { ...PLACES_G.gizmo, label: 'Gizmo' }, elan = { ...PLACES_G.gus, label: 'Captain Gus' };
    switch (s.step) {
      case 0: case 1: return { title: TITLE_G, text: 'Talk to Captain Gus in front of the command dome.', target: elena };
      case 2: {
        const i = Math.max(0, s.crystals.findIndex((b) => !b));
        return { title: TITLE_G, text: `Find the three lost crystals (${this.crystalCount}/${CRYSTALS_NEEDED}).`, target: { ...PLACES_G.crystals[i], label: 'A power crystal' } };
      }
      case 3:
        return s.aliens >= ALIENS_NEEDED
          ? { title: TITLE_G, text: 'Tell Captain Gus that the dome is quiet.', target: elena }
          : { title: TITLE_G, text: `Beat the aliens near the dome (${s.aliens}/${ALIENS_NEEDED}).`, target: { ...PLACES_G.dome, label: 'The Saloon' } };
      case 4: return { title: TITLE_G, text: 'Talk to Gizmo at the launch pad. The rocket is ready!', target: esteban };
      case 5:
        return s.bossDead
          ? { title: TITLE_G, text: 'Tell Captain Gus that Gorgax is beaten.', target: elan }
          : { title: TITLE_G, text: 'Beat Gorgax in the alien nest.', target: { ...PLACES_G.nest, label: 'Outlaw Hideout' } };
      default: return { title: TITLE_G, text: 'Complete! The letter G is yours.', target: null };
    }
  }
}
