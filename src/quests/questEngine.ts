import { CAMPFIRE, PLACES, SAFE_RADIUS } from '../world/zones';

/** Where Aba waits next to the chief after she is brought home. */
export const ABA_HOME = { x: -9.5, z: -4.5 };
export const MEAT_NEEDED = 3;
export const CATS_NEEDED = 3;
export const SPARK_RADIUS = 2.8;
export const FIRE_RADIUS = 4;

export interface QuestHooks {
  giveCoins(n: number): void;
  giveLetter(letter: string): void;
  spawnTrex(): void;
  lightFire(): void;
  celebrate(text: string): void;
  message(text: string): void;
}

export interface QuestState {
  step: number;           // 0 not started, 1 to 5 current step, 6 finished
  meat: number;
  catsKilled: number;
  abaRescued: boolean;    // she follows the hero
  abaHome: boolean;
  hasSpark: boolean;
  trexDead: boolean;
  fireLit: boolean;
}

export interface Objective { title: string; text: string; target: { x: number; z: number; label: string } | null }

export const TITLE = 'Hunt and fire';

/**
 * "Hunt and fire", the storyline of the Land of A.
 *  1 Talk to Chief Arok. 2 Hunt 3 wild boars and bring the meat (20 coins).
 *  3 Beat the cats, rescue Aba and bring her home (30 coins). 4 Fetch the Spark from the volcano (40 coins).
 *  5 Beat the T-Rex, light the campfire with the Spark; the chief gives the letter A (100 coins).
 * Pure rules: no graphics. The game tells it what happened and it says what should change.
 */
export class QuestEngine {
  state: QuestState = { step: 0, meat: 0, catsKilled: 0, abaRescued: false, abaHome: false, hasSpark: false, trexDead: false, fireLit: false };
  completed = false;

  constructor(private hooks: QuestHooks) {}

  get step() { return this.state.step; }

  private setStep(n: number) {
    this.state.step = n;
    if (n === 5 && !this.state.trexDead) this.hooks.spawnTrex();
  }

  // ----- things that happen in the world -----
  onEnemyKilled(type: string) {
    const s = this.state;
    if (s.step === 2 && type === 'boar' && s.meat < MEAT_NEEDED) {
      s.meat++;
      this.hooks.message(s.meat >= MEAT_NEEDED ? 'You have enough meat! Take it to Chief Arok.' : `Boar meat ${s.meat}/${MEAT_NEEDED}`);
    }
    if (s.step === 3 && type === 'cat' && s.catsKilled < CATS_NEEDED) {
      s.catsKilled++;
      this.hooks.message(s.catsKilled >= CATS_NEEDED ? 'The cats are beaten! Talk to Aba.' : `Sabre-tooth cats ${s.catsKilled}/${CATS_NEEDED}`);
    }
    if (type === 'trex' && s.step === 5 && !s.trexDead) {
      s.trexDead = true;
      this.hooks.message('The T-Rex is beaten! Light the campfire with the Spark.');
    }
  }

  onSparkPicked() {
    const s = this.state;
    if (s.step !== 4 || s.hasSpark) return;
    s.hasSpark = true;
    this.hooks.giveCoins(40);
    this.hooks.message('You have the Spark! +40 Lettercoin');
    this.setStep(5);
  }

  onAbaHome() {
    const s = this.state;
    if (s.step === 3 && s.abaRescued && !s.abaHome) {
      s.abaHome = true;
      this.hooks.message('Aba is home! Tell Chief Arok.');
    }
  }

  canLightFire(): boolean {
    const s = this.state;
    return s.step === 5 && s.hasSpark && s.trexDead && !s.fireLit;
  }

  /** The hero stands at the campfire and presses E. */
  lightFire(): boolean {
    if (!this.canLightFire()) return false;
    this.state.fireLit = true;
    this.hooks.lightFire();
    return true;
  }

  /** What a person says, if the quest has something special to say right now. */
  dialogue(npcId: string): string[] | null {
    const s = this.state;
    if (npcId === 'arok') {
      if (s.step === 2 && s.meat >= MEAT_NEEDED) return ['You have the meat! The tribe will eat well tonight.', 'Take 20 Lettercoin for your hunt.'];
      if (s.step === 2) return [`Three wild boars, young letter. The tribe is hungry. You have ${s.meat} of ${MEAT_NEEDED}. Look for them in the Fern Forest to the east.`];
      if (s.step === 3 && s.abaHome) return ['Aba! You are safe! Thank you, young letter.', 'Take 30 Lettercoin. You are a true friend of the tribe.'];
      if (s.step === 5 && s.fireLit && !this.completed) return ['The fire burns again! Our nights will be warm.', 'You are a hero of the A tribe. The letter A is yours! Wear it with pride, and take 100 Lettercoin.'];
      if (s.step === 5 && s.trexDead) return ['You beat the T-Rex! Now stand by the campfire and press E to light it with the Spark.'];
    }
    if (npcId === 'aba' && s.step === 3 && !s.abaHome) {
      if (s.abaRescued) return ['I am right behind you! Let us go home.'];
      if (s.catsKilled < CATS_NEEDED) return [`The sabre-tooth cats are guarding me! Beat ${CATS_NEEDED - s.catsKilled} more of them!`];
      return ['You beat the cats! Thank you, thank you!', 'Take me home! I will follow you.'];
    }
    return null;
  }

  /** The talk with a person ended: this is when promises are kept. */
  onTalkEnded(npcId: string) {
    const s = this.state;
    if (npcId === 'arok') {
      if (s.step === 0 || s.step === 1) { this.setStep(2); this.hooks.message('New quest: Hunt and fire'); return; }
      if (s.step === 2 && s.meat >= MEAT_NEEDED) { this.hooks.giveCoins(20); this.setStep(3); return; }
      if (s.step === 3 && s.abaHome) { this.hooks.giveCoins(30); this.setStep(4); return; }
      if (s.step === 5 && s.fireLit && !this.completed) this.complete();
    }
    if (npcId === 'aba' && s.step === 3 && s.catsKilled >= CATS_NEEDED && !s.abaRescued) {
      s.abaRescued = true;
      this.hooks.message('Aba follows you. Bring her to the village!');
    }
  }

  private complete() {
    this.completed = true;
    this.hooks.giveCoins(100);
    this.hooks.giveLetter('A');
    this.setStep(6);
    this.hooks.celebrate('You won the letter A!');
  }

  /** Jump the quest to a step with everything before it done. For tests and loading a save. */
  jumpTo(step: number) {
    const s = this.state;
    s.step = step;
    s.meat = step >= 3 ? MEAT_NEEDED : s.meat;
    s.catsKilled = step >= 4 ? CATS_NEEDED : s.catsKilled;
    s.abaRescued = step >= 4 || s.abaRescued;
    s.abaHome = step >= 4 || s.abaHome;
    s.hasSpark = step >= 5;
    s.trexDead = step >= 6;
    s.fireLit = step >= 6;
    this.completed = step >= 6;
  }

  /** What the player should do now, and where. For the quest log and the marker. */
  objective(): Objective {
    const s = this.state;
    const chief = { x: PLACES.chief.x, z: PLACES.chief.z, label: 'Chief Arok' };
    switch (s.step) {
      case 0: case 1: return { title: TITLE, text: 'Talk to Chief Arok in the village.', target: chief };
      case 2:
        return s.meat >= MEAT_NEEDED
          ? { title: TITLE, text: 'Bring the boar meat to Chief Arok.', target: chief }
          : { title: TITLE, text: `Hunt wild boars in the Fern Forest (${s.meat}/${MEAT_NEEDED}).`, target: { x: 110, z: 15, label: 'Fern Forest' } };
      case 3:
        if (s.abaHome) return { title: TITLE, text: 'Tell Chief Arok that Aba is home.', target: chief };
        if (s.abaRescued) return { title: TITLE, text: 'Bring Aba home to the village.', target: { x: CAMPFIRE.x, z: CAMPFIRE.z, label: 'Village' } };
        if (s.catsKilled >= CATS_NEEDED) return { title: TITLE, text: 'Talk to Aba at the cave.', target: { x: PLACES.aba.x, z: PLACES.aba.z, label: 'Aba' } };
        return { title: TITLE, text: `Beat the sabre-tooth cats at the cave (${s.catsKilled}/${CATS_NEEDED}).`, target: { x: PLACES.aba.x, z: PLACES.aba.z, label: 'Cave Hills' } };
      case 4: return { title: TITLE, text: 'Climb Fire Mountain and fetch the Spark.', target: { x: PLACES.spark.x, z: PLACES.spark.z, label: 'The Spark' } };
      case 5:
        if (s.fireLit) return { title: TITLE, text: 'Talk to Chief Arok.', target: chief };
        if (s.trexDead) return { title: TITLE, text: 'Light the campfire with the Spark (press E).', target: { x: CAMPFIRE.x, z: CAMPFIRE.z, label: 'Campfire' } };
        return { title: TITLE, text: 'Defeat the T-Rex in the arena.', target: { x: PLACES.arena.x, z: PLACES.arena.z, label: 'T-Rex Arena' } };
      default: return { title: TITLE, text: 'Complete! The letter A is yours.', target: null };
    }
  }
}

export const inVillage = (x: number, z: number) => Math.hypot(x - CAMPFIRE.x, z - CAMPFIRE.z) <= SAFE_RADIUS - 6;
