import { describe, expect, it } from 'vitest';
import { BANDITS_NEEDED, GladiatorQuest, WOLVES_NEEDED } from '../../src/quests/gladiatorQuest';
import { loadNpcsC } from '../../src/npc/npc';
import { BANDIT_CAMP, COLOSSEUM, WOLF_HILLS } from '../../src/world/terrain';
import { PLACES_C, inSafeZone, zoneAt } from '../../src/world/zones';

function setup() {
  const log = { coins: 0, letters: [] as string[], champion: 0, arena: [] as boolean[], celebrate: [] as string[], cheers: 0, messages: [] as string[] };
  const q = new GladiatorQuest({
    giveCoins: (n) => { log.coins += n; },
    giveLetter: (l) => log.letters.push(l),
    spawnChampion: () => { log.champion++; },
    enableArena: (on) => log.arena.push(on),
    celebrate: (t) => log.celebrate.push(t),
    cheer: () => { log.cheers++; },
    message: (t) => log.messages.push(t),
  });
  return { q, log };
}

describe('quest: Gladiator games', () => {
  it('plays through all five steps in order and pays 20 + 30 + 40 + 100 coins and the letter C once', () => {
    const { q, log } = setup();
    expect(q.step).toBe(0);
    q.onTalkEnded('caesar');                                   // 1: talk to Caesar Cato
    expect(q.step).toBe(2);
    for (let i = 0; i < WOLVES_NEEDED; i++) q.onEnemyKilled('wolf');   // 2: three wolves
    q.onTalkEnded('caesar');
    expect(q.step).toBe(3); expect(log.coins).toBe(20);
    for (let i = 0; i < BANDITS_NEEDED; i++) q.onEnemyKilled('bandit'); // 3: bandits, helmet, Cornelius
    q.onHelmetTaken();
    expect(q.state.hasHelmet).toBe(true);
    q.onTalkEnded('cornelius');
    expect(q.step).toBe(4); expect(log.coins).toBe(50);
    expect(log.arena.at(-1)).toBe(true);                       // the arena games are switched on
    q.onGamesWon();                                            // 4: three rounds
    expect(q.step).toBe(5); expect(log.coins).toBe(90);
    expect(log.arena.at(-1)).toBe(false);                      // and off again
    expect(log.champion).toBe(1);                              // Crassus walks onto the sand
    q.onEnemyKilled('crassus');                                // 5: the champion
    expect(q.state.championDead).toBe(true); expect(log.cheers).toBe(1);
    expect(log.letters).toEqual([]);                           // the letter comes from Caesar, not from the fight
    q.onTalkEnded('caesar');
    expect(q.step).toBe(6); expect(q.completed).toBe(true);
    expect(log.coins).toBe(190);
    expect(log.letters).toEqual(['C']);
    expect(log.celebrate).toEqual(['You won the letter C!']);
    q.onTalkEnded('caesar'); q.onTalkEnded('cornelius'); q.onGamesWon();
    expect(log.coins).toBe(190); expect(log.letters).toEqual(['C']);
  });

  it('things done out of order do not count', () => {
    const { q, log } = setup();
    q.onEnemyKilled('wolf'); q.onEnemyKilled('bandit'); q.onEnemyKilled('crassus'); q.onGamesWon(); q.onHelmetTaken();
    expect(q.state).toMatchObject({ wolves: 0, bandits: 0, championDead: false, gamesWon: false, hasHelmet: false });
    q.onTalkEnded('caesar');                                    // step 2
    for (let i = 0; i < 6; i++) q.onEnemyKilled('wolf');
    expect(q.state.wolves).toBe(WOLVES_NEEDED);                 // never more than needed
    q.onEnemyKilled('bandit'); expect(q.state.bandits).toBe(0); // bandits count only in step 3
    q.onTalkEnded('cornelius'); q.onGamesWon();
    expect(q.step).toBe(2);
    expect(log.coins).toBe(0);
  });

  it('Caesar does not pay until the wolves are beaten; the helmet cannot be taken before the bandits are beaten; Cornelius needs the helmet', () => {
    const { q, log } = setup();
    q.onTalkEnded('caesar');
    q.onEnemyKilled('wolf'); q.onEnemyKilled('wolf');
    q.onTalkEnded('caesar');
    expect(q.step).toBe(2); expect(log.coins).toBe(0);
    q.onEnemyKilled('wolf'); q.onTalkEnded('caesar');
    expect(q.step).toBe(3);
    q.onEnemyKilled('bandit'); q.onEnemyKilled('bandit');
    expect(q.canTakeHelmet()).toBe(false);
    q.onHelmetTaken(); expect(q.state.hasHelmet).toBe(false);
    q.onTalkEnded('cornelius'); expect(q.step).toBe(3);
    q.onEnemyKilled('bandit'); expect(q.canTakeHelmet()).toBe(true);
    q.onTalkEnded('cornelius'); expect(q.step).toBe(3);         // still needs the helmet in hand
    q.onHelmetTaken(); q.onHelmetTaken();
    q.onTalkEnded('cornelius'); expect(q.step).toBe(4);
    expect(log.coins).toBe(50);
  });

  it('the arena games are on only in step 4, and Crassus appears once, only if he is not already beaten', () => {
    const { q, log } = setup();
    q.jumpTo(3); expect(log.arena.at(-1)).toBe(false);
    q.jumpTo(4); expect(log.arena.at(-1)).toBe(true); expect(log.champion).toBe(0);
    q.jumpTo(5); expect(log.arena.at(-1)).toBe(false); expect(log.champion).toBe(1);
    q.jumpTo(6); expect(log.champion).toBe(1);                  // finished: no champion
  });

  it('what people say follows the quest: Caesar counts the wolves, praises the helmet, and gives the letter; Cornelius thanks you', () => {
    const { q } = setup();
    expect(q.dialogue('caesar')).toBeNull();                     // the intro comes from the data file
    q.onTalkEnded('caesar');
    expect(q.dialogue('caesar')![0]).toContain('0 of 3');
    q.onEnemyKilled('wolf'); expect(q.dialogue('caesar')![0]).toContain('1 of 3');
    q.onEnemyKilled('wolf'); q.onEnemyKilled('wolf');
    expect(q.dialogue('caesar')![0]).toContain('beat the wolves');
    q.onTalkEnded('caesar');
    expect(q.dialogue('caesar')).toBeNull();                     // default: the bandits and the helmet
    expect(q.dialogue('cornelius')).toBeNull();
    for (let i = 0; i < 3; i++) q.onEnemyKilled('bandit');
    q.onHelmetTaken();
    expect(q.dialogue('caesar')![0]).toContain('helmet');
    expect(q.dialogue('cornelius')![0]).toContain('found the helmet');
    q.jumpTo(5); q.onEnemyKilled('crassus');
    expect(q.dialogue('caesar')!.join(' ')).toContain('letter C');
  });

  it('the log always says what to do next and where, and the places are real', () => {
    const { q } = setup();
    expect(q.objective().target!.label).toBe('Caesar Cato');
    q.onTalkEnded('caesar');
    expect(q.objective().text).toContain('0/3');
    expect(q.objective().target).toMatchObject(PLACES_C.hills);
    q.jumpTo(3); q.state.hasHelmet = false; q.state.bandits = 0;
    expect(q.objective().target).toMatchObject(PLACES_C.camp);
    q.state.bandits = 3;
    expect(q.objective().target).toMatchObject(PLACES_C.helmet);
    q.state.hasHelmet = true;
    expect(q.objective().target).toMatchObject(PLACES_C.cornelius);
    q.jumpTo(4); expect(q.objective().target).toMatchObject(PLACES_C.arena);
    q.jumpTo(5); expect(q.objective().text).toContain('Crassus');
    q.state.championDead = true; expect(q.objective().target!.label).toBe('Caesar Cato');
    q.jumpTo(6); expect(q.objective().target).toBeNull();
  });

  it('the places of the story match the people and the land', () => {
    const npcs = loadNpcsC();
    expect(npcs.find((n) => n.id === 'caesar')).toMatchObject(PLACES_C.caesar);
    expect(npcs.find((n) => n.id === 'cornelius')).toMatchObject(PLACES_C.cornelius);
    expect(zoneAt(PLACES_C.hills.x, PLACES_C.hills.z)?.id).toBe('c_hills');
    expect(zoneAt(PLACES_C.camp.x, PLACES_C.camp.z)?.id).toBe('c_camp');
    expect(Math.hypot(PLACES_C.helmet.x - BANDIT_CAMP.x, PLACES_C.helmet.z - BANDIT_CAMP.z)).toBeLessThan(BANDIT_CAMP.r - 10);   // inside the camp, in the open
    expect(inSafeZone(PLACES_C.helmet.x, PLACES_C.helmet.z)).toBe(false);
    expect(Math.hypot(PLACES_C.arena.x - COLOSSEUM.x, PLACES_C.arena.z - COLOSSEUM.z)).toBeGreaterThan(40);
    expect(Math.hypot(PLACES_C.hills.x - WOLF_HILLS.x, PLACES_C.hills.z - WOLF_HILLS.z)).toBe(0);
  });
});
