import { describe, expect, it } from 'vitest';
import { BronzeQuest, BEARS_NEEDED, THIEVES_NEEDED } from '../../src/quests/bronzeQuest';
import { FARMS, HILLFORT } from '../../src/world/terrain';
import { PLACES_B, zoneAt, inSafeZone } from '../../src/world/zones';
import { loadNpcsB } from '../../src/npc/npc';
import { parseSave } from '../../src/core/save';

function make() {
  const log = { coins: 0, letters: [] as string[], king: 0, celebrations: [] as string[], cheers: 0, messages: [] as string[] };
  const q = new BronzeQuest({
    giveCoins: (n) => { log.coins += n; }, giveLetter: (l) => log.letters.push(l), spawnKing: () => { log.king++; },
    celebrate: (t) => log.celebrations.push(t), cheer: () => { log.cheers++; }, message: (t) => log.messages.push(t),
  });
  return { q, log };
}
const talk = (q: BronzeQuest, id: string) => { q.dialogue(id); q.onTalkEnded(id); };

describe('The stolen bronze: the whole story in order', () => {
  it('pays 20 + 30 + 40 + 100 = 190 coins and gives the letter B at the end', () => {
    const { q, log } = make();
    talk(q, 'bran'); expect(q.step).toBe(2);
    for (let i = 0; i < BEARS_NEEDED; i++) q.onEnemyKilled('bear');
    talk(q, 'bran'); expect(q.step).toBe(3); expect(log.coins).toBe(20);
    for (let i = 0; i < THIEVES_NEEDED; i++) q.onEnemyKilled('thief');
    expect(q.canTakeChest()).toBe(true); q.onChestTaken();
    talk(q, 'brokk'); expect(q.step).toBe(4); expect(log.coins).toBe(50);
    q.onBarTaken(1); q.onBarTaken(0); expect(q.step).toBe(4); expect(log.coins).toBe(50);
    q.onBarTaken(2); expect(q.step).toBe(5); expect(log.coins).toBe(90); expect(log.king).toBeGreaterThanOrEqual(1);   // the Bandit King appears when step 5 starts
    q.onEnemyKilled('banditking'); expect(log.cheers).toBe(1);
    talk(q, 'bran');
    expect(q.step).toBe(6); expect(q.completed).toBe(true); expect(log.coins).toBe(190); expect(log.letters).toEqual(['B']); expect(log.celebrations.length).toBe(1);
  });
});

describe('promise rules', () => {
  it('things out of order do not count', () => {
    const { q } = make();
    q.onEnemyKilled('bear'); expect(q.state.bears).toBe(0);                        // before the quest
    talk(q, 'bran');
    q.onEnemyKilled('thief'); q.onEnemyKilled('boar'); expect(q.state.bears).toBe(0); expect(q.state.thieves).toBe(0);
    q.onBarTaken(0); q.onChestTaken(); expect(q.barCount).toBe(0); expect(q.state.hasChest).toBe(false);
    q.onEnemyKilled('banditking'); expect(q.state.kingDead).toBe(false);
    for (let i = 0; i < 6; i++) q.onEnemyKilled('bear'); expect(q.state.bears).toBe(BEARS_NEEDED);
  });
  it('the chest cannot be taken before the thieves are beaten', () => {
    const { q } = make(); q.jumpTo(3); q.state.thieves = 1; q.state.hasChest = false;
    expect(q.canTakeChest()).toBe(false); q.onChestTaken(); expect(q.state.hasChest).toBe(false);
    q.state.thieves = 3; expect(q.canTakeChest()).toBe(true);
  });
  it('talking to the wrong person, or too early, pays nothing and does not move on', () => {
    const { q, log } = make();
    talk(q, 'brokk'); expect(q.step).toBe(0);
    talk(q, 'bran'); q.onEnemyKilled('bear'); talk(q, 'bran'); expect(q.step).toBe(2); expect(log.coins).toBe(0);
    for (let i = 0; i < 2; i++) q.onEnemyKilled('bear');
    talk(q, 'brokk'); expect(q.step).toBe(2);
    talk(q, 'bran'); expect(q.step).toBe(3);
    for (let i = 0; i < 3; i++) q.onEnemyKilled('thief');
    talk(q, 'brokk'); expect(q.step).toBe(3);                                    // no chest yet
    talk(q, 'bran'); expect(q.step).toBe(3);                                    // the chest goes to Brokk, not to Bran
  });
  it('rewards are paid once; each bar only once', () => {
    const { q, log } = make();
    q.jumpTo(5); q.onEnemyKilled('banditking'); talk(q, 'bran'); talk(q, 'bran'); talk(q, 'bran');
    expect(log.coins).toBe(100); expect(log.letters).toEqual(['B']);
    const b = make(); b.q.jumpTo(4); b.q.state.bars = [false, false, false];
    b.q.onBarTaken(0); b.q.onBarTaken(0); expect(b.q.barCount).toBe(1);
  });
  it('the Bandit King does not count in another step', () => {
    const { q } = make(); q.jumpTo(4); q.onEnemyKilled('banditking'); expect(q.state.kingDead).toBe(false);
  });
});

describe('what people say and the quest log', () => {
  it('Chief Bran and Brokk have special words for the moments that matter', () => {
    const { q } = make(); q.jumpTo(2); q.state.bears = 1;
    expect(q.dialogue('bran')![0]).toContain('1 of 3');
    q.state.bears = 3; expect(q.dialogue('bran')!.join(' ')).toContain('20 Lettercoin');
    q.jumpTo(3); q.state.hasChest = true; expect(q.dialogue('brokk')!.join(' ')).toContain('30 Lettercoin');
    q.jumpTo(4); q.state.bars = [true, false, false]; expect(q.dialogue('bran')![0]).toContain('1 of 3'); expect(q.dialogue('brokk')![0]).toContain('1 of 3');
    q.jumpTo(5); q.state.kingDead = true; expect(q.dialogue('bran')!.join(' ')).toContain('letter B');
    expect(q.dialogue('brea')).toBeNull();
  });
  it('has a quest log text and a place for every step', () => {
    const { q } = make();
    for (let s = 0; s <= 6; s++) { q.jumpTo(s); const o = q.objective(); expect(o.title).toBe('The stolen bronze'); expect(o.text.length).toBeGreaterThan(5); if (s < 6) expect(o.target).not.toBeNull(); }
    q.jumpTo(4); q.state.bars = [true, false, false]; expect(q.objective().target).toMatchObject(PLACES_B.bars[1]);
    q.jumpTo(5); expect(q.objective().text).toContain('Bandit King');
  });
  it('the places of the story are in sensible spots', () => {
    expect(Math.hypot(PLACES_B.chest.x - HILLFORT.x, PLACES_B.chest.z - HILLFORT.z)).toBeLessThan(20);
    expect(inSafeZone(PLACES_B.chest.x, PLACES_B.chest.z)).toBe(false);
    expect(PLACES_B.bars.length).toBe(3);
    for (const b of PLACES_B.bars) { expect(Math.hypot(b.x - FARMS.x, b.z - FARMS.z)).toBeLessThan(FARMS.r - 20); expect(zoneAt(b.x, b.z)?.id).toBe('b_farms'); }
    const bran = loadNpcsB().find((n) => n.id === 'bran')!, brokk = loadNpcsB().find((n) => n.id === 'brokk')!;
    expect(Math.hypot(bran.x - PLACES_B.bran.x, bran.z - PLACES_B.bran.z)).toBeLessThan(1);
    expect(Math.hypot(brokk.x - PLACES_B.brokk.x, brokk.z - PLACES_B.brokk.z)).toBeLessThan(1);
  });
});

describe('saving the quest', () => {
  const base = { version: 1, savedAt: 1, startLetter: 'A', land: 'B', owned: ['A'], slots: { belly: 'A', head: null, leftArm: null, rightArm: null, leftLeg: null, rightLeg: null }, weapons: { owned: ['club'], held: 'club' }, coins: 0, parts: {}, quest: { step: 0, meat: 0, catsKilled: 0, abaRescued: false, abaHome: false, hasSpark: false, trexDead: false, fireLit: false }, questCompleted: false, hero: { x: -1500, z: 9, hp: 100 }, aba: { x: 0, z: 0 }, defeated: [], tutorialDone: true, muted: false };
  it('is kept in the save file; old saves start it fresh; bad data is cleaned up', () => {
    const b = { step: 4, bears: 3, thieves: 3, hasChest: true, bars: [true, false, true], kingDead: false };
    expect(parseSave(JSON.stringify({ ...base, questB: b, questBCompleted: false }))?.questB).toEqual(b);
    expect(parseSave(JSON.stringify(base))?.questB).toEqual({ step: 0, bears: 0, thieves: 0, hasChest: false, bars: [false, false, false], kingDead: false });
    expect(parseSave(JSON.stringify({ ...base, questB: { step: 99, bears: 1, thieves: 1 } }))?.questB?.step).toBe(0);
    expect(parseSave(JSON.stringify({ ...base, questB: { step: 2, bears: 77, thieves: 0 } }))?.questB?.bears).toBe(3);
    expect(parseSave(JSON.stringify({ ...base, land: 'B' }))?.land).toBe('B');
  });
});
