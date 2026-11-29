import { describe, expect, it } from 'vitest';
import { Equipment } from '../../src/hero/equipment';

describe('equipment rules', () => {
  it('starts with only the belly filled and nothing owned (start letter is not a spare)', () => {
    const e = new Equipment('Z');
    expect(e.slots.belly).toBe('Z');
    expect(e.slots.head).toBeNull();
    expect(e.owned.size).toBe(0);
    expect(e.equip('head', 'Z')).toBe(false); // must win Z in its land first
  });

  it('only owned letters can be equipped', () => {
    const e = new Equipment('A');
    expect(e.equip('head', 'C')).toBe(false);
    e.give('C');
    expect(e.equip('head', 'C')).toBe(true);
    expect(e.slots.head).toBe('C');
  });

  it('belly cannot be changed or removed', () => {
    const e = new Equipment('A');
    e.give('C');
    expect(e.equip('belly', 'C')).toBe(false);
    expect(e.unequip('belly')).toBe(false);
    expect(e.slots.belly).toBe('A');
  });

  it('unequip empties a slot but keeps the letter owned', () => {
    const e = new Equipment('A');
    e.give('C');
    e.equip('leftArm', 'C');
    expect(e.unequip('leftArm')).toBe(true);
    expect(e.slots.leftArm).toBeNull();
    expect(e.owned.has('C')).toBe(true);
    expect(e.unequip('leftArm')).toBe(false);
  });

  it('same letter in two slots counts once; only equipped letters are active', () => {
    const e = new Equipment('A');
    e.give('C'); e.give('S');
    e.equip('head', 'C'); e.equip('leftArm', 'C');
    expect(e.activeLetters()).toEqual(['A', 'C']);
    expect(e.isEquipped('S')).toBe(false); // owned but not worn: no ability
    e.equip('rightLeg', 'S');
    expect(e.isEquipped('S')).toBe(true);
    expect(e.activeLetters()).toEqual(['A', 'C', 'S']);
  });
});
