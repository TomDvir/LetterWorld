import { describe, expect, it } from 'vitest';
import { DragonQuest, type DragonHooks } from '../../src/quests/dragonQuest';
import { loadNpcsD, nearestTalkable } from '../../src/npc/npc';
import { PLACES_D, SPAWNS_D, inSafeZone } from '../../src/world/zones';
import { SHOPS, GEAR, damageTakenFactor } from '../../src/shop/shop';
import { weaponInfo } from '../../src/combat/weapons';
import enemyData from '../../src/data/enemies.json';
import { landAt } from '../../src/world/lands';

function make() {
  const log = { coins: 0, letters: [] as string[], king: 0, cheers: 0 };
  const hooks: DragonHooks = { giveCoins: (n) => { log.coins += n; }, giveLetter: (l) => { log.letters.push(l); }, spawnDragon: () => { log.king++; }, celebrate: () => {}, cheer: () => { log.cheers++; }, message: () => {} };
  return { q: new DragonQuest(hooks), log };
}

describe('Dragon trouble (Land of D quest)', () => {
  it('goes from the king to the letter D, paying 20 + 30 + 40 + 100 once', () => {
    const { q, log } = make();
    q.onTalkEnded('dorian'); expect(q.step).toBe(2);
    for (let i = 0; i < 3; i++) q.onEnemyKilled('goblin');
    q.onTalkEnded('dorian'); expect(q.step).toBe(3); expect(log.coins).toBe(20);
    for (let i = 0; i < 3; i++) q.onEnemyKilled('darkknight');
    q.onCrownTaken(); expect(q.state.hasCrown).toBe(true);
    q.onTalkEnded('dunstan'); expect(q.step).toBe(4); expect(log.coins).toBe(50);
    [0, 1, 2].forEach((i) => q.onRuneTaken(i)); expect(q.step).toBe(5); expect(log.coins).toBe(90); expect(log.king).toBe(1);
    q.onEnemyKilled('dragon'); expect(q.state.dragonDead).toBe(true);
    q.onTalkEnded('dorian'); expect(q.completed).toBe(true); expect(log.coins).toBe(190); expect(log.letters).toEqual(['D']);
    q.onTalkEnded('dorian'); expect(log.coins).toBe(190); expect(log.letters).toEqual(['D']);
  });
  it('ignores things out of order: no crown before the knights, no rune before step 4, no dragon before step 5', () => {
    const { q } = make();
    q.jumpTo(3); q.onCrownTaken(); expect(q.state.hasCrown).toBe(false);
    q.onRuneTaken(0); expect(q.state.runes[0]).toBe(false);
    q.onEnemyKilled('dragon'); expect(q.state.dragonDead).toBe(false);
    q.jumpTo(2); q.onEnemyKilled('darkknight'); expect(q.state.knights).toBe(0);
  });
  it('has an objective with a place for every step', () => {
    const { q } = make();
    for (let s = 0; s <= 6; s++) { q.jumpTo(s); const o = q.objective(); expect(o.text.length).toBeGreaterThan(5); if (s < 6) expect(o.target).not.toBeNull(); }
  });
});

describe('the Land of D: people, shop, creatures', () => {
  const people = loadNpcsD().filter((n) => n.id !== 'duncan');   // Duncan gives the extra story
  it('has nine people, all the letter D, all names start with D, all in the Land of D', () => {
    expect(people.length).toBe(9);
    for (const p of people) { expect(p.letter).toBe('D'); expect(p.name.replace('King ', '')[0]).toBe('D'); expect(landAt(p.x, p.z)).toBe('D'); expect(inSafeZone(p.x, p.z), p.id).toBe(true); for (let s = 0; s <= 6; s++) expect(p.dialogueFor(s).lines.length).toBeGreaterThan(0); }
    const king = people.find((p) => p.id === 'dorian')!;
    expect(Math.hypot(king.x - PLACES_D.dorian.x, king.z - PLACES_D.dorian.z)).toBeLessThan(3);
    expect(nearestTalkable(people, king.x + 1, king.z)?.id).toBe('dorian');
    expect(people.find((p) => p.id === 'dara')!.dialogueFor(0).shop).toBe(true);
    expect(people.find((p) => p.id === 'dunstan')!.dialogueFor(0).lines.join(' ')).toContain('W A S D');
  });
  it("Dara's market sells longsword, mace, crossbow and knight armour", () => {
    expect(SHOPS.D.weapons).toEqual(['longsword', 'mace', 'crossbow']); expect(SHOPS.D.gear).toEqual(['knight_armor']);
    expect(weaponInfo('longsword').damage).toBe(21); expect(weaponInfo('crossbow').kind).toBe('ranged');
    expect(damageTakenFactor(['knight_armor'])).toBeCloseTo(0.75); expect(GEAR.knight_armor.price).toBe(110);
  });
  it('has goblins, dark knights and a dragon, and enough of them placed', () => {
    expect(enemyData.dragon.hp).toBeGreaterThan(enemyData.banditking.hp);
    const types = (t: string) => SPAWNS_D.filter(([x]) => x === t).length;
    expect(types('goblin')).toBeGreaterThanOrEqual(6); expect(types('darkknight')).toBeGreaterThanOrEqual(6);
    for (const [, x, z] of SPAWNS_D) expect(landAt(x, z)).toBe('D');
  });
});
