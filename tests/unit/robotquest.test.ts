import { describe, expect, it } from 'vitest';
import { RobotQuest, ROBOTS_NEEDED, KEY_RADIUS } from '../../src/quests/robotQuest';
import { CONTROL_ROOM, TOWER_PLAZA, FACTORIES } from '../../src/world/terrain';
import { PLACES_Z, zoneAt, inSafeZone } from '../../src/world/zones';
import { loadNpcsZ } from '../../src/npc/npc';
import { parseSave } from '../../src/core/save';

function make() {
  const log = { coins: 0, letters: [] as string[], mega: 0, door: [] as boolean[], celebrations: [] as string[], cheers: 0, messages: [] as string[] };
  const q = new RobotQuest({
    giveCoins: (n) => { log.coins += n; }, giveLetter: (l) => log.letters.push(l), spawnMega: () => { log.mega++; },
    controlRoom: (o) => log.door.push(o), celebrate: (t) => log.celebrations.push(t), cheer: () => { log.cheers++; }, message: (t) => log.messages.push(t),
  });
  return { q, log };
}
const talk = (q: RobotQuest, id: string) => { q.dialogue(id); q.onTalkEnded(id); };

describe('Robot rebellion: the whole story in order', () => {
  it('pays 20 + 30 + 40 + 100 = 190 coins and gives the letter Z at the end', () => {
    const { q, log } = make();
    expect(q.step).toBe(0);
    talk(q, 'zed'); expect(q.step).toBe(2);
    for (let i = 0; i < ROBOTS_NEEDED; i++) q.onEnemyKilled('smallrobot');
    talk(q, 'zed'); expect(q.step).toBe(3); expect(log.coins).toBe(20);
    expect(q.buttonsWork).toBe(true);
    q.onFactoryRebooted([true, false, false]); q.onFactoryRebooted([true, true, false]);
    expect(q.rebooted).toBe(2); expect(q.controlRoomOpen).toBe(false);
    q.onFactoryRebooted([true, true, true]);
    expect(q.controlRoomOpen).toBe(true);                 // the door opens as soon as the third factory runs
    talk(q, 'zack'); expect(q.step).toBe(4); expect(log.coins).toBe(50);
    expect(q.buttonsWork).toBe(false);
    expect(q.canTakeKey()).toBe(true); q.onKeyTaken();
    expect(q.step).toBe(5); expect(log.coins).toBe(90); expect(log.mega).toBeGreaterThanOrEqual(1);   // the Mega Robot appears when step 5 starts
    q.onEnemyKilled('megarobot'); expect(log.cheers).toBe(1);
    talk(q, 'zed');
    expect(q.step).toBe(6); expect(q.completed).toBe(true); expect(log.coins).toBe(190); expect(log.letters).toEqual(['Z']); expect(log.celebrations.length).toBe(1);
  });
});

describe('promise rules', () => {
  it('things out of order do not count', () => {
    const { q } = make();
    q.onEnemyKilled('smallrobot'); expect(q.state.robots).toBe(0);                 // before the quest
    talk(q, 'zed');
    q.onEnemyKilled('drone'); q.onEnemyKilled('guardrobot'); expect(q.state.robots).toBe(0);   // wrong kind
    q.onFactoryRebooted([true, true, true]); expect(q.rebooted).toBe(0);           // buttons are for step 3
    q.onKeyTaken(); expect(q.state.hasKey).toBe(false);
    q.onEnemyKilled('megarobot'); expect(q.state.megaDead).toBe(false);
    for (let i = 0; i < 5; i++) q.onEnemyKilled('smallrobot'); expect(q.state.robots).toBe(ROBOTS_NEEDED);   // no more than 3
  });
  it('talking to the wrong person, or too early, pays nothing and does not move on', () => {
    const { q, log } = make();
    talk(q, 'zack'); expect(q.step).toBe(0);
    talk(q, 'zed'); q.onEnemyKilled('smallrobot'); talk(q, 'zed'); expect(q.step).toBe(2); expect(log.coins).toBe(0);
    for (let i = 0; i < 2; i++) q.onEnemyKilled('smallrobot');
    talk(q, 'zack'); expect(q.step).toBe(2);                         // Zack is not who the robots are reported to
    talk(q, 'zed'); expect(q.step).toBe(3);
    talk(q, 'zack'); expect(q.step).toBe(3); expect(log.coins).toBe(20);   // factories are not done yet
  });
  it('rewards are paid once', () => {
    const { q, log } = make();
    q.jumpTo(5); q.onEnemyKilled('megarobot'); talk(q, 'zed'); talk(q, 'zed'); talk(q, 'zed');
    expect(log.coins).toBe(100); expect(log.letters).toEqual(['Z']);
    q.onKeyTaken(); expect(log.coins).toBe(100);
  });
  it('the Mega Robot is not counted if it dies in another step', () => {
    const { q } = make(); q.jumpTo(4); q.onEnemyKilled('megarobot'); expect(q.state.megaDead).toBe(false);
  });
  it('the Control Room stays locked until the factories are done', () => {
    const { q, log } = make(); q.jumpTo(3); q.state.factories = [false, false, false]; q.sync();
    expect(log.door[log.door.length - 1]).toBe(false);
    q.jumpTo(4); expect(log.door[log.door.length - 1]).toBe(true);
  });
});

describe('what people say and the quest log', () => {
  it('Mayor Zed and Zack have special words for the moments that matter', () => {
    const { q } = make(); q.jumpTo(2); q.state.robots = 1;
    expect(q.dialogue('zed')![0]).toContain('1 of 3');
    q.state.robots = 3; expect(q.dialogue('zed')!.join(' ')).toContain('20 Lettercoin');
    q.jumpTo(3); q.state.factories = [true, false, false]; expect(q.dialogue('zack')![0]).toContain('1 of 3');
    q.state.factories = [true, true, true]; expect(q.dialogue('zack')!.join(' ')).toContain('30 Lettercoin');
    q.jumpTo(5); q.state.megaDead = true; expect(q.dialogue('zed')!.join(' ')).toContain('letter Z');
    expect(q.dialogue('zara')).toBeNull();
  });
  it('has a quest log text and a place for every step', () => {
    const { q } = make();
    for (let s = 0; s <= 6; s++) { q.jumpTo(s); const o = q.objective(); expect(o.title).toBe('Robot rebellion'); expect(o.text.length).toBeGreaterThan(5); if (s < 6) expect(o.target).not.toBeNull(); }
    q.jumpTo(3); q.state.factories = [true, false, false]; expect(q.objective().target?.label).toBe('Factory 2');
    q.jumpTo(5); expect(q.objective().text).toContain('Mega Robot');
  });
  it('the places of the story are in sensible spots', () => {
    expect(Math.hypot(PLACES_Z.keycard.x - CONTROL_ROOM.x, PLACES_Z.keycard.z - CONTROL_ROOM.z)).toBeLessThan(14);
    expect(inSafeZone(PLACES_Z.keycard.x, PLACES_Z.keycard.z)).toBe(false);
    expect(Math.hypot(PLACES_Z.tower.x - TOWER_PLAZA.x, PLACES_Z.tower.z - TOWER_PLAZA.z)).toBeLessThan(TOWER_PLAZA.r);
    expect(zoneAt(PLACES_Z.zed.x, PLACES_Z.zed.z)?.id).toBe('z_hall');
    expect(KEY_RADIUS).toBeLessThan(4);
    const zed = loadNpcsZ().find((n) => n.id === 'zed')!, zack = loadNpcsZ().find((n) => n.id === 'zack')!;
    expect(Math.hypot(zed.x - PLACES_Z.zed.x, zed.z - PLACES_Z.zed.z)).toBeLessThan(1);
    expect(Math.hypot(zack.x - PLACES_Z.zack.x, zack.z - PLACES_Z.zack.z)).toBeLessThan(1);
    expect(FACTORIES.length).toBe(3);
  });
});

describe('saving the quest', () => {
  const base = { version: 1, savedAt: 1, startLetter: 'A', land: 'Z', owned: ['A'], slots: { belly: 'A', head: null, leftArm: null, rightArm: null, leftLeg: null, rightLeg: null }, weapons: { owned: ['club'], held: 'club' }, coins: 0, parts: {}, quest: { step: 0, meat: 0, catsKilled: 0, abaRescued: false, abaHome: false, hasSpark: false, trexDead: false, fireLit: false }, questCompleted: false, hero: { x: 3000, z: 9, hp: 100 }, aba: { x: 0, z: 0 }, defeated: [], tutorialDone: true, muted: false };
  it('is kept in the save file; old saves start it fresh; bad data is cleaned up', () => {
    const z = { step: 3, robots: 3, factories: [true, false, true], hasKey: false, megaDead: false };
    expect(parseSave(JSON.stringify({ ...base, questZ: z, questZCompleted: false }))?.questZ).toEqual(z);
    expect(parseSave(JSON.stringify(base))?.questZ).toEqual({ step: 0, robots: 0, factories: [false, false, false], hasKey: false, megaDead: false });
    expect(parseSave(JSON.stringify({ ...base, questZ: { step: 99, robots: 1 } }))?.questZ?.step).toBe(0);
    expect(parseSave(JSON.stringify({ ...base, questZ: { step: 2, robots: 77 } }))?.questZ?.robots).toBe(3);
  });
});
