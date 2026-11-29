import letters from '../data/letters.json';

export const SLOTS = ['belly', 'head', 'leftArm', 'rightArm', 'leftLeg', 'rightLeg'] as const;
export type Slot = (typeof SLOTS)[number];
export type LetterId = keyof typeof letters;

export function letterColor(ch: string): number {
  return (letters as Record<string, { color: number }>)[ch]?.color ?? 0x8c93a8;
}

/**
 * Which letters the hero wears and owns.
 * - The belly holds the start letter and cannot be changed.
 * - The start letter is NOT owned as a spare (owner decision 12): to wear it on another slot,
 *   the hero must win it in its land.
 * - Only owned letters can be put on head, arms and legs.
 */
export class Equipment {
  slots: Record<Slot, string | null> = {
    belly: null, head: null, leftArm: null, rightArm: null, leftLeg: null, rightLeg: null,
  };
  owned = new Set<string>();

  constructor(startLetter: string) {
    this.slots.belly = startLetter;
  }

  give(letter: string) { this.owned.add(letter); }

  equip(slot: Slot, letter: string): boolean {
    if (slot === 'belly') return false;
    if (!this.owned.has(letter)) return false;
    this.slots[slot] = letter;
    return true;
  }

  unequip(slot: Slot): boolean {
    if (slot === 'belly' || this.slots[slot] === null) return false;
    this.slots[slot] = null;
    return true;
  }

  /** Letters whose ability is active: every equipped letter, each counted once. In slot order. */
  activeLetters(): string[] {
    const out: string[] = [];
    for (const s of SLOTS) {
      const l = this.slots[s];
      if (l && !out.includes(l)) out.push(l);
    }
    return out;
  }

  isEquipped(letter: string): boolean { return this.activeLetters().includes(letter); }

  snapshot() {
    return { ...this.slots, owned: [...this.owned].sort() };
  }
}
