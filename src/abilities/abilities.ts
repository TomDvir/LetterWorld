import letters from '../data/letters.json';
import params from '../data/abilities.json';
import { SLOTS, type Equipment, type Slot } from '../hero/equipment';
import type { HeroBody } from '../hero/heroBody';
import type { Target } from '../combat/target';

export type FxEvent =
  | { type: 'smash'; x: number; z: number; radius: number }
  | { type: 'horn' }
  | { type: 'shield_start'; duration: number }
  | { type: 'drone_start'; duration: number }
  | { type: 'zap'; fromX: number; fromZ: number; toX: number; toZ: number };

export interface AbilityContext {
  hero: HeroBody;
  targets: () => Target[];
  fx: (e: FxEvent) => void;
}

export interface UseResult { ok: boolean; reason?: 'empty' | 'no_ability' | 'cooldown' | 'not_implemented'; letter?: string }

const L = letters as Record<string, { ability: { id: string; name: string; cooldown: number } | null }>;

export function abilityOf(letter: string) { return L[letter]?.ability ?? null; }

/**
 * Abilities of the equipped letters.
 * Rules: an ability works only while its letter is equipped (it must sit in a slot);
 * every letter has its own cooldown; the same letter in two slots shares one cooldown.
 */
export class AbilityManager {
  cooldowns: Record<string, number> = {};
  drone: { left: number; zapIn: number } | null = null;

  constructor(private eq: Equipment, private ctx: AbilityContext) {}

  cooldownRemaining(letter: string) { return this.cooldowns[letter] ?? 0; }

  /** Use the ability of the letter worn on `slot`. */
  use(slot: Slot): UseResult {
    const letter = this.eq.slots[slot];
    if (!letter) return { ok: false, reason: 'empty' };
    const ab = abilityOf(letter);
    if (!ab) return { ok: false, reason: 'no_ability', letter };
    if (this.cooldownRemaining(letter) > 0) return { ok: false, reason: 'cooldown', letter };
    if (!this.run(ab.id)) return { ok: false, reason: 'not_implemented', letter };
    this.cooldowns[letter] = ab.cooldown;
    return { ok: true, letter };
  }

  /** Key 1 to 6 = slot order: belly, head, left arm, right arm, left leg, right leg. */
  useKey(n: number): UseResult {
    const slot = SLOTS[n - 1];
    return slot ? this.use(slot) : { ok: false, reason: 'empty' };
  }

  private run(id: string): boolean {
    const { hero } = this.ctx;
    if (id === 'stone_smash') {
      const p = params.stone_smash;
      this.ctx.fx({ type: 'smash', x: hero.x, z: hero.z, radius: p.radius });
      for (const t of this.ctx.targets()) {
        if (!t.dead && t.distanceTo(hero.x, hero.z) <= p.radius) { t.stun(p.stun); t.takeDamage(p.damage); }
      }
      return true;
    }
    if (id === 'shield_wall') {
      const p = params.shield_wall;
      hero.shieldTime = p.duration;
      this.ctx.fx({ type: 'horn' });
      this.ctx.fx({ type: 'shield_start', duration: p.duration });
      return true;
    }
    if (id === 'zap_drone') {
      const p = params.zap_drone;
      this.drone = { left: p.duration, zapIn: 0 }; // first zap right away
      this.ctx.fx({ type: 'drone_start', duration: p.duration });
      return true;
    }
    return false; // "space" is data only in version 1
  }

  update(dt: number) {
    for (const k of Object.keys(this.cooldowns)) {
      this.cooldowns[k] = Math.max(0, this.cooldowns[k] - dt);
    }
    if (this.drone) {
      const p = params.zap_drone;
      const d = this.drone;
      let remaining = dt;
      // step in small pieces so zaps land on time even for large dt
      while (remaining > 1e-9 && this.drone) {
        const slice = Math.min(remaining, d.zapIn > 0 ? d.zapIn : remaining, d.left);
        d.zapIn -= slice; d.left -= slice; remaining -= slice;
        if (d.zapIn <= 1e-9 && d.left > 1e-9 - 0) {
          if (this.zap(p.range, p.damage)) { /* zapped */ }
          d.zapIn = p.interval;
        }
        if (d.left <= 1e-9) this.drone = null;
        if (slice <= 0) break;
      }
    }
  }

  private zap(range: number, damage: number): boolean {
    const { hero } = this.ctx;
    let best: Target | null = null;
    let bestD = Infinity;
    for (const t of this.ctx.targets()) {
      if (t.dead) continue;
      const d = t.distanceTo(hero.x, hero.z);
      if (d <= range && d < bestD) { best = t; bestD = d; }
    }
    if (!best) return false;
    best.takeDamage(damage);
    this.ctx.fx({ type: 'zap', fromX: hero.x, fromZ: hero.z, toX: best.x, toZ: best.z });
    return true;
  }

  snapshot() {
    return {
      cooldowns: { ...this.cooldowns },
      drone: this.drone ? { left: this.drone.left } : null,
      shield: this.ctx.hero.shieldTime,
    };
  }
}
