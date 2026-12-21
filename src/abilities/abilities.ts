import letters from '../data/letters.json';
import params from '../data/abilities.json';
import { SLOTS, type Equipment, type Slot } from '../hero/equipment';
import type { HeroBody } from '../hero/heroBody';
import type { Target } from '../combat/target';
import { clampToWorld, heightAt } from '../world/terrain';
import { pushOut } from '../world/colliders';

export type FxEvent =
  | { type: 'smash'; x: number; z: number; radius: number }
  | { type: 'horn' }
  | { type: 'shield_start'; duration: number }
  | { type: 'drone_start'; duration: number }
  | { type: 'fan'; x: number; z: number; dx: number; dz: number; range: number }
  | { type: 'gravity'; x: number; z: number; radius: number }
  | { type: 'broadside'; x: number; z: number; dx: number; dz: number; range: number; halfAngle: number; damage: number }
  | { type: 'hula'; x: number; z: number; radius: number }
  | { type: 'bash'; x: number; z: number; radius: number }
  | { type: 'surge'; x: number; z: number; radius: number }
  | { type: 'meteor'; x: number; z: number; radius: number }
  | { type: 'blizzard'; x: number; z: number; radius: number }
  | { type: 'leafstorm'; x: number; z: number; radius: number }
  | { type: 'sandstorm'; x: number; z: number; radius: number }
  | { type: 'vinelash'; x: number; z: number; radius: number }
  | { type: 'stampede'; x: number; z: number; radius: number }
  | { type: 'toytumble'; x: number; z: number; radius: number }
  | { type: 'rockslide'; x: number; z: number; radius: number }
  | { type: 'stormstrike'; x: number; z: number; radius: number }
  | { type: 'arcaneburst'; x: number; z: number; radius: number }
  | { type: 'xraypulse'; x: number; z: number; radius: number }
  | { type: 'avalanche'; x: number; z: number; radius: number }
  | { type: 'shuriken'; x: number; z: number; dx: number; dz: number; range: number; halfAngle: number }
  | { type: 'barrage'; x: number; z: number; radius: number }
  | { type: 'echo'; x: number; z: number; radius: number }
  | { type: 'breath'; x: number; z: number; dx: number; dz: number; range: number }
  | { type: 'dash'; fromX: number; fromZ: number; toX: number; toZ: number }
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
    if (id === 'fast_draw') {
      // five quick shots in a fan in front of the hero: everything in the fan is hit and staggered
      const p = params.fast_draw;
      const dx = -Math.sin(hero.yaw), dz = -Math.cos(hero.yaw);
      this.ctx.fx({ type: 'fan', x: hero.x, z: hero.z, dx, dz, range: p.range });
      for (const t of this.ctx.targets()) {
        if (t.dead) continue;
        const tx = t.x - hero.x, tz = t.z - hero.z, d = Math.hypot(tx, tz);
        if (d > p.range || d < 0.01) continue;
        if (Math.acos(Math.min(1, Math.max(-1, (tx * dx + tz * dz) / d))) > p.halfAngle) continue;
        t.takeDamage(p.damage); t.stun(p.stun); t.knock(hero.x, hero.z, 3);
      }
      return true;
    }
    if (id === 'hula') {
      // the Hula Wave: a ring of sea water rolls out all around the hero; everything in it is hurt, stunned and washed away
      const p = params.hula;
      this.ctx.fx({ type: 'hula', x: hero.x, z: hero.z, radius: p.radius });
      for (const t of this.ctx.targets()) {
        if (t.dead) continue;
        const d = Math.hypot(t.x - hero.x, t.z - hero.z);
        if (d > p.radius) continue;
        t.takeDamage(p.damage); t.stun(p.stun); t.knock(hero.x, hero.z, p.push);
      }
      return true;
    }
    if (id === 'bash') {
      // the Knight Bash: a shield slam sends a golden shockwave all around the hero; everything in it is hurt, stunned and knocked back
      const p = params.bash;
      this.ctx.fx({ type: 'bash', x: hero.x, z: hero.z, radius: p.radius });
      for (const t of this.ctx.targets()) {
        if (t.dead) continue;
        const d = Math.hypot(t.x - hero.x, t.z - hero.z);
        if (d > p.radius) continue;
        t.takeDamage(p.damage); t.stun(p.stun); t.knock(hero.x, hero.z, p.push);
      }
      return true;
    }
    if (id === 'surge') {
      // the Tidal Surge: a great wave of sea water rolls out all around the hero; everything in it is hurt, stunned and washed away
      const p = params.surge;
      this.ctx.fx({ type: 'surge', x: hero.x, z: hero.z, radius: p.radius });
      for (const t of this.ctx.targets()) {
        if (t.dead) continue;
        const d = Math.hypot(t.x - hero.x, t.z - hero.z);
        if (d > p.radius) continue;
        t.takeDamage(p.damage); t.stun(p.stun); t.knock(hero.x, hero.z, p.push);
      }
      return true;
    }
    if (id === 'meteor') {
      // the Meteor Slam: a meteor crashes down around the hero; everything near is hurt, stunned and knocked back
      const p = params.meteor;
      this.ctx.fx({ type: 'meteor', x: hero.x, z: hero.z, radius: p.radius });
      for (const t of this.ctx.targets()) {
        if (t.dead) continue;
        const d = Math.hypot(t.x - hero.x, t.z - hero.z);
        if (d > p.radius) continue;
        t.takeDamage(p.damage); t.stun(p.stun); t.knock(hero.x, hero.z, p.push);
      }
      return true;
    }
    if (id === 'blizzard') {
      // the Blizzard Blast: a whirling blizzard bursts out around the hero; everything near is hurt, frozen in place and pushed back
      const p = params.blizzard;
      this.ctx.fx({ type: 'blizzard', x: hero.x, z: hero.z, radius: p.radius });
      for (const t of this.ctx.targets()) {
        if (t.dead) continue;
        const d = Math.hypot(t.x - hero.x, t.z - hero.z);
        if (d > p.radius) continue;
        t.takeDamage(p.damage); t.stun(p.stun); t.knock(hero.x, hero.z, p.push);
      }
      return true;
    }
    if (id === 'leafstorm') {
      // the Leaf Storm: a whirl of autumn leaves bursts out around the hero; everything near is hurt, dazed and pushed back
      const p = params.leafstorm;
      this.ctx.fx({ type: 'leafstorm', x: hero.x, z: hero.z, radius: p.radius });
      for (const t of this.ctx.targets()) {
        if (t.dead) continue;
        const d = Math.hypot(t.x - hero.x, t.z - hero.z);
        if (d > p.radius) continue;
        t.takeDamage(p.damage); t.stun(p.stun); t.knock(hero.x, hero.z, p.push);
      }
      return true;
    }
    if (id === 'sandstorm') {
      // the Sand Storm: a whirl of golden sand bursts out around the hero; everything near is hurt, blinded and pushed back
      const p = params.sandstorm;
      this.ctx.fx({ type: 'sandstorm', x: hero.x, z: hero.z, radius: p.radius });
      for (const t of this.ctx.targets()) {
        if (t.dead) continue;
        const d = Math.hypot(t.x - hero.x, t.z - hero.z);
        if (d > p.radius) continue;
        t.takeDamage(p.damage); t.stun(p.stun); t.knock(hero.x, hero.z, p.push);
      }
      return true;
    }
    if (id === 'vinelash') {
      // the Vine Lash: green vines whip out around the hero; everything near is hurt, tangled and pushed back
      const p = params.vinelash;
      this.ctx.fx({ type: 'vinelash', x: hero.x, z: hero.z, radius: p.radius });
      for (const t of this.ctx.targets()) {
        if (t.dead) continue;
        const d = Math.hypot(t.x - hero.x, t.z - hero.z);
        if (d > p.radius) continue;
        t.takeDamage(p.damage); t.stun(p.stun); t.knock(hero.x, hero.z, p.push);
      }
      return true;
    }
    if (id === 'stampede') {
      // the Thunder Stampede: a thundering cloud of dust bursts out around the hero; everything near is hurt, stunned and thrown back
      const p = params.stampede;
      this.ctx.fx({ type: 'stampede', x: hero.x, z: hero.z, radius: p.radius });
      for (const t of this.ctx.targets()) {
        if (t.dead) continue;
        const d = Math.hypot(t.x - hero.x, t.z - hero.z);
        if (d > p.radius) continue;
        t.takeDamage(p.damage); t.stun(p.stun); t.knock(hero.x, hero.z, p.push);
      }
      return true;
    }
    if (id === 'toytumble') {
      // the Toy Tumble: a tumble of toy blocks and balls bursts out around the hero; everything near is hurt, dazed and pushed back
      const p = params.toytumble;
      this.ctx.fx({ type: 'toytumble', x: hero.x, z: hero.z, radius: p.radius });
      for (const t of this.ctx.targets()) {
        if (t.dead) continue;
        const d = Math.hypot(t.x - hero.x, t.z - hero.z);
        if (d > p.radius) continue;
        t.takeDamage(p.damage); t.stun(p.stun); t.knock(hero.x, hero.z, p.push);
      }
      return true;
    }
    if (id === 'rockslide') {
      // the Rock Slide: a slide of rocks and gems bursts out around the hero; everything near is hurt, dazed and pushed back
      const p = params.rockslide;
      this.ctx.fx({ type: 'rockslide', x: hero.x, z: hero.z, radius: p.radius });
      for (const t of this.ctx.targets()) {
        if (t.dead) continue;
        const d = Math.hypot(t.x - hero.x, t.z - hero.z);
        if (d > p.radius) continue;
        t.takeDamage(p.damage); t.stun(p.stun); t.knock(hero.x, hero.z, p.push);
      }
      return true;
    }
    if (id === 'stormstrike') {
      // the Storm Strike: a storm of lightning and wind bursts out around the hero; everything near is hurt, dazed and pushed back
      const p = params.stormstrike;
      this.ctx.fx({ type: 'stormstrike', x: hero.x, z: hero.z, radius: p.radius });
      for (const t of this.ctx.targets()) {
        if (t.dead) continue;
        const d = Math.hypot(t.x - hero.x, t.z - hero.z);
        if (d > p.radius) continue;
        t.takeDamage(p.damage); t.stun(p.stun); t.knock(hero.x, hero.z, p.push);
      }
      return true;
    }
    if (id === 'arcaneburst') {
      // the Arcane Burst: a burst of sparkling magic goes off around the hero; everything near is hurt, dazed and pushed back
      const p = params.arcaneburst;
      this.ctx.fx({ type: 'arcaneburst', x: hero.x, z: hero.z, radius: p.radius });
      for (const t of this.ctx.targets()) {
        if (t.dead) continue;
        const d = Math.hypot(t.x - hero.x, t.z - hero.z);
        if (d > p.radius) continue;
        t.takeDamage(p.damage); t.stun(p.stun); t.knock(hero.x, hero.z, p.push);
      }
      return true;
    }
    if (id === 'xraypulse') {
      // the X-Ray Pulse: a pulse of glowing rays bursts out around the hero; everything near is hurt, dazed and pushed back
      const p = params.xraypulse;
      this.ctx.fx({ type: 'xraypulse', x: hero.x, z: hero.z, radius: p.radius });
      for (const t of this.ctx.targets()) {
        if (t.dead) continue;
        const d = Math.hypot(t.x - hero.x, t.z - hero.z);
        if (d > p.radius) continue;
        t.takeDamage(p.damage); t.stun(p.stun); t.knock(hero.x, hero.z, p.push);
      }
      return true;
    }
    if (id === 'avalanche') {
      // the Avalanche: a rush of snow and ice tumbles out around the hero; everything near is hurt, dazed and pushed back
      const p = params.avalanche;
      this.ctx.fx({ type: 'avalanche', x: hero.x, z: hero.z, radius: p.radius });
      for (const t of this.ctx.targets()) {
        if (t.dead) continue;
        const d = Math.hypot(t.x - hero.x, t.z - hero.z);
        if (d > p.radius) continue;
        t.takeDamage(p.damage); t.stun(p.stun); t.knock(hero.x, hero.z, p.push);
      }
      return true;
    }
    if (id === 'shuriken') {
      // a storm of throwing stars: a wide fan ahead of the hero hurts and stuns everything in it
      const p = params.shuriken;
      const fx = -Math.sin(hero.yaw), fz = -Math.cos(hero.yaw);
      this.ctx.fx({ type: 'shuriken', x: hero.x, z: hero.z, dx: fx, dz: fz, range: p.range, halfAngle: p.halfAngle });
      for (const t of this.ctx.targets()) {
        if (t.dead) continue;
        const tx = t.x - hero.x, tz = t.z - hero.z, d = Math.hypot(tx, tz);
        if (d > p.range || d < 0.01) continue;
        if (Math.acos(Math.min(1, Math.max(-1, (tx * fx + tz * fz) / d))) > p.halfAngle + 1.2 / Math.max(3, d)) continue;
        t.takeDamage(p.damage); t.stun(p.stun);
      }
      return true;
    }
    if (id === 'barrage') {
      // an artillery barrage: shells fall on a big circle ahead of the hero, hurting and stunning everything in it
      const p = params.barrage;
      const cx = hero.x - Math.sin(hero.yaw) * p.ahead, cz = hero.z - Math.cos(hero.yaw) * p.ahead;
      this.ctx.fx({ type: 'barrage', x: cx, z: cz, radius: p.radius });
      for (const t of this.ctx.targets()) {
        if (t.dead) continue;
        const d = Math.hypot(t.x - cx, t.z - cz);
        if (d > p.radius) continue;
        t.takeDamage(p.damage); t.stun(p.stun); t.knock(cx, cz, p.push);
      }
      return true;
    }
    if (id === 'broadside') {
      // a ship's broadside: cannons fire out of both sides at once, hurting and stunning everything in the two cones
      const p = params.broadside;
      const fx = -Math.sin(hero.yaw), fz = -Math.cos(hero.yaw);
      this.ctx.fx({ type: 'broadside', x: hero.x, z: hero.z, dx: fx, dz: fz, range: p.range, halfAngle: p.halfAngle, damage: p.damage });
      for (const side of [-1, 1]) {
        const dx = -fz * side, dz = fx * side;
        for (const t of this.ctx.targets()) {
          if (t.dead) continue;
          const tx = t.x - hero.x, tz = t.z - hero.z, d = Math.hypot(tx, tz);
          if (d > p.range || d < 0.01) continue;
          if (Math.acos(Math.min(1, Math.max(-1, (tx * dx + tz * dz) / d))) > p.halfAngle) continue;
          t.takeDamage(p.damage); t.stun(p.stun); t.knock(hero.x, hero.z, p.push);
        }
      }
      return true;
    }
    if (id === 'gravity') {
      // a gravity well: everything near is pulled in towards the hero, hurt and held still for a moment
      const p = params.gravity;
      this.ctx.fx({ type: 'gravity', x: hero.x, z: hero.z, radius: p.radius });
      for (const t of this.ctx.targets()) {
        if (t.dead) continue;
        const d = t.distanceTo(hero.x, hero.z);
        if (d > p.radius) continue;
        t.takeDamage(p.damage); t.stun(p.stun); t.knock(hero.x, hero.z, -Math.max(0, Math.min(p.pull, d - 2.2)));
      }
      return true;
    }
    if (id === 'echo_wave') {
      // a ring of sound rolls out from the hero: hurts, stuns and pushes away everything within the radius
      const p = params.echo_wave;
      this.ctx.fx({ type: 'echo', x: hero.x, z: hero.z, radius: p.radius });
      for (const t of this.ctx.targets()) {
        if (t.dead || t.distanceTo(hero.x, hero.z) > p.radius) continue;
        t.takeDamage(p.damage); t.stun(p.stun); t.knock(hero.x, hero.z, p.push);
      }
      return true;
    }
    if (id === 'dragon_breath') {
      // a cone of fire in front of the hero: burns and stuns everything in it
      const p = params.dragon_breath;
      const dx = -Math.sin(hero.yaw), dz = -Math.cos(hero.yaw);
      this.ctx.fx({ type: 'breath', x: hero.x, z: hero.z, dx, dz, range: p.range });
      for (const t of this.ctx.targets()) {
        if (t.dead) continue;
        const tx = t.x - hero.x, tz = t.z - hero.z, d = Math.hypot(tx, tz);
        if (d > p.range || d < 0.01) continue;
        if (Math.acos(Math.min(1, Math.max(-1, (tx * dx + tz * dz) / d))) > p.halfAngle) continue;
        t.takeDamage(p.damage); t.stun(p.stun); t.knock(hero.x, hero.z, 5);
      }
      return true;
    }
    if (id === 'bull_rush') {
      // charge forward like a bull: hurts and stuns everything within 2 m of the path; walls and trees stop it
      const p = params.bull_rush;
      const dx = -Math.sin(hero.yaw), dz = -Math.cos(hero.yaw), startX = hero.x, startZ = hero.z;
      const hit = new Set<Target>();
      const steps = 16;
      for (let i = 0; i < steps; i++) {
        const nx = hero.x + dx * (p.distance / steps), nz = hero.z + dz * (p.distance / steps);
        let [x, z] = pushOut(nx, nz);
        [x, z] = clampToWorld(x, z);
        hero.x = x; hero.z = z;
        for (const t of this.ctx.targets()) {
          if (t.dead || hit.has(t) || t.distanceTo(x, z) > p.radius) continue;
          hit.add(t); t.takeDamage(p.damage); t.stun(p.stun); t.knock(startX, startZ, 8);
        }
      }
      hero.y = Math.max(heightAt(hero.x, hero.z), hero.y);
      this.ctx.fx({ type: 'dash', fromX: startX, fromZ: startZ, toX: hero.x, toZ: hero.z });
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
