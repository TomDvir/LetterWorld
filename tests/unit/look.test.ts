import { describe, expect, it } from 'vitest';
import { cleanLook, freshLook, lookItem } from '../../src/hero/look';

describe('the hero look', () => {
  it('starts plain and repairs broken saves', () => {
    expect(cleanLook(undefined)).toEqual(freshLook());
    const l = cleanLook({ name: 'A very very long name', color: 'red', face: 'wizard', hat: 'crown', owned: ['hat:cap'] });
    expect(l.name.length).toBe(12); expect(l.color).toBeNull(); expect(l.face).toBe('none'); expect(l.hat).toBe('none');   // the crown was never bought
  });
  it('keeps a bought hat and a good colour', () => {
    const l = cleanLook({ color: '#2f6fed', hat: 'cap', owned: ['hat:cap'], flip: true, face: 'beard' });
    expect(l.hat).toBe('cap'); expect(l.color).toBe('#2f6fed'); expect(l.flip).toBe(true); expect(l.face).toBe('beard');
    expect(lookItem('hat', 'crown')!.price).toBeGreaterThan(lookItem('hat', 'cap')!.price);
  });
});
