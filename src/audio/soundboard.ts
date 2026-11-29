export type SfxName =
  | 'swing' | 'sling' | 'hit' | 'hurt' | 'poof' | 'coin' | 'smash' | 'horn' | 'drone' | 'zap' | 'stomp_warn' | 'stomp' | 'roar'
  | 'jump' | 'blip' | 'buy' | 'fire' | 'fanfare' | 'quest' | 'defeat' | 'click' | 'nope' | 'spark';

export const ALL_SFX: SfxName[] = ['swing', 'sling', 'hit', 'hurt', 'poof', 'coin', 'smash', 'horn', 'drone', 'zap', 'stomp_warn', 'stomp', 'roar', 'jump', 'blip', 'buy', 'fire', 'fanfare', 'quest', 'defeat', 'click', 'nope', 'spark'];
/** The same sound is not started again within this many milliseconds (stops rattling when many things happen at once). */
const MIN_GAP_MS: Partial<Record<SfxName, number>> = { hit: 70, hurt: 150, coin: 60, zap: 120, blip: 40, poof: 80 };
const DEFAULT_GAP_MS = 40;

export interface LogEntry { name: SfxName; t: number; played: boolean }

/** Decides which sounds actually play (mute, no spam) and keeps a log. The real sound-making is passed in. */
export class SoundBoard {
  muted = false;
  log: LogEntry[] = [];
  private last = new Map<SfxName, number>();

  constructor(private synth: (name: SfxName) => void, private now: () => number = () => Date.now()) {}

  play(name: SfxName): boolean {
    const t = this.now();
    const prev = this.last.get(name);
    if (prev !== undefined && t - prev < (MIN_GAP_MS[name] ?? DEFAULT_GAP_MS)) return false;
    this.last.set(name, t);
    const played = !this.muted;
    this.log.push({ name, t, played });
    if (this.log.length > 200) this.log.shift();
    if (played) { try { this.synth(name); } catch { /* sound must never break the game */ } }
    return played;
  }

  setMuted(m: boolean) { this.muted = m; }
  toggleMute(): boolean { this.muted = !this.muted; return this.muted; }
  count(name: SfxName, playedOnly = true) { return this.log.filter((e) => e.name === name && (!playedOnly || e.played)).length; }
}
