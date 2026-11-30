import type { EnemyType } from '../combat/enemy';

export const COUNTDOWN_FIRST = 3;     // seconds of "get ready" before round 1
export const COUNTDOWN_NEXT = 2;
export const BREAK_SECONDS = 3;       // a breather between rounds
export const HEAL_BETWEEN_ROUNDS = 30;
export const LEAVE_GRACE = 2;         // seconds the hero may be outside the sand before the games are over
export const RESTART_COOLDOWN = 3;

export interface Round { types: EnemyType[]; hpMult: number }
/** Round 1: one gladiator. Round 2: two. Round 3: two tougher ones (30% more health). */
export const ROUNDS: Round[] = [
  { types: ['gladiator'], hpMult: 1 },
  { types: ['gladiator', 'gladiator'], hpMult: 1 },
  { types: ['gladiator', 'gladiator'], hpMult: 1.3 },
];

export interface ArenaHooks {
  spawn(types: EnemyType[], hpMult: number): void;
  clear(): void;
  aliveCount(): number;
  message(text: string): void;
  heal(amount: number): void;
  horn(): void;
  won(): void;
}

export type ArenaPhase = 'idle' | 'countdown' | 'fight' | 'break' | 'won';

/**
 * The arena games: three rounds against gladiators, one after the other (pure rules, no graphics).
 * The rounds start when the hero steps onto the sand (only while they are switched on).
 * If the hero is defeated or leaves the sand for more than 2 seconds, the games stop, the gladiators go
 * away, and the hero can try again from round 1.
 */
export class ArenaRounds {
  enabled = false;
  phase: ArenaPhase = 'idle';
  round = 0;                 // 1 to 3 while playing
  private t = 0;
  private away = 0;
  private cooldown = 0;

  constructor(private hooks: ArenaHooks) {}

  get active() { return this.phase === 'countdown' || this.phase === 'fight' || this.phase === 'break'; }

  private begin(round: number, seconds: number) {
    this.round = round;
    this.phase = 'countdown';
    this.t = seconds;
    this.away = 0;
    this.hooks.message(`Round ${round} of ${ROUNDS.length}: get ready!`);
  }

  private fail(text: string) {
    this.hooks.clear();
    this.hooks.message(text);
    this.phase = 'idle';
    this.round = 0;
    this.cooldown = RESTART_COOLDOWN;
  }

  /** The hero was defeated. */
  onHeroDefeated() {
    if (this.active) this.fail('You were defeated. Try the games again from round 1!');
  }

  reset() { this.hooks.clear(); this.phase = 'idle'; this.round = 0; this.cooldown = 0; this.away = 0; }

  update(dt: number, heroOnSand: boolean) {
    if (!this.enabled || this.phase === 'won') return;
    if (this.phase === 'idle') {
      this.cooldown = Math.max(0, this.cooldown - dt);
      if (heroOnSand && this.cooldown <= 0) this.begin(1, COUNTDOWN_FIRST);
      return;
    }
    // leaving the sand ends the games (after a short grace time)
    this.away = heroOnSand ? 0 : this.away + dt;
    if (this.away > LEAVE_GRACE) { this.fail('You left the arena. The games are over, for now.'); return; }

    if (this.phase === 'countdown') {
      this.t -= dt;
      if (this.t <= 0) {
        const r = ROUNDS[this.round - 1];
        this.hooks.spawn(r.types, r.hpMult);
        this.hooks.horn();
        this.hooks.message(`Round ${this.round}: fight!`);
        this.phase = 'fight';
      }
    } else if (this.phase === 'fight') {
      if (this.hooks.aliveCount() === 0) {
        if (this.round >= ROUNDS.length) {
          this.phase = 'won';
          this.hooks.message('You won all three rounds! The crowd goes wild!');
          this.hooks.won();
        } else {
          this.hooks.heal(HEAL_BETWEEN_ROUNDS);
          this.hooks.message(`Round ${this.round} won! Catch your breath.`);
          this.phase = 'break';
          this.t = BREAK_SECONDS;
        }
      }
    } else if (this.phase === 'break') {
      this.t -= dt;
      if (this.t <= 0) this.begin(this.round + 1, COUNTDOWN_NEXT);
    }
  }
}
