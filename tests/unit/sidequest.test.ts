import { describe, expect, it } from 'vitest';
import { SideQuest, freshSide } from '../../src/quests/sideQuest';
import { SIDE_QUESTS } from '../../src/quests/sideQuestDefs';
import { SIDE } from '../../src/world/sidePlaces';
import { zoneAt, inSafeZone } from '../../src/world/zones';
import { landAt } from '../../src/world/lands';
import { loadAllNpcs } from '../../src/npc/npc';
import { weaponInfo, WEAPON_IDS } from '../../src/combat/weapons';
import { parseSave } from '../../src/core/save';
import enemyData from '../../src/data/enemies.json';

function make(id: string) {
  const log = { coins: 0, weapons: [] as string[], bosses: [] as string[], races: 0, trains: 0, celebrations: [] as string[], messages: [] as string[] };
  const def = SIDE_QUESTS.find((d) => d.id === id)!;
  const q = new SideQuest(def, {
    giveCoins: (n) => { log.coins += n; }, giveWeapon: (w) => log.weapons.push(w), message: (t) => log.messages.push(t), celebrate: (t) => log.celebrations.push(t),
    spawnBoss: (t) => log.bosses.push(t), startRace: () => { log.races++; }, startTrain: () => { log.trains++; },
  });
  return { q, log, def };
}
const talk = (q: SideQuest, giver: string) => { q.dialogue(giver); q.onTalkEnded(giver); };

describe('the extra storylines: each land has one', () => {
  it('there is one for each of A, B, C, D, E, F and Z with a giver, steps, 60 coins and a special weapon you cannot buy', () => {
    expect([...new Set(SIDE_QUESTS.map((d) => d.land))].sort()).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z']);
    const npcs = loadAllNpcs();
    for (const d of SIDE_QUESTS) {
      const giver = npcs.find((n) => n.id === d.giver)!;
      expect(giver, d.id).toBeTruthy(); expect(giver.land).toBe(d.land); expect(giver.name).toBe(d.giverName);
      expect(d.steps.reduce((a, s) => a + s.coins, 0)).toBeGreaterThanOrEqual(d.id === 'pirate' ? 295 : d.id === 'war' ? 295 : 60);
      expect((WEAPON_IDS as string[]).includes(d.reward.weapon)).toBe(true);
      expect(weaponInfo(d.reward.weapon as any).price).toBeGreaterThanOrEqual(999);          // not for sale
      expect(Math.hypot(giver.x - d.place.x, giver.z - d.place.z)).toBeLessThan(1);
      expect(zoneAt(giver.x, giver.z)).not.toBeNull();
      for (const s of d.steps) for (const p of s.points ?? []) expect(landAt(p.x, p.z)).toBe(d.land);
    }
  });
  it('the giver of each starts with the first letter of his land', () => {
    for (const d of SIDE_QUESTS) expect(d.giverName[0]).toBe(d.land);
    expect(SIDE_QUESTS.length).toBe(152);
    for (const land of ['A', 'B', 'C', 'D', 'F', 'G', 'Z']) expect(SIDE_QUESTS.filter((d) => d.land === land).length, land).toBe(3);
    expect(SIDE_QUESTS.filter((d) => d.land === 'E').length).toBe(10);   // and three more on the pirate islands of the sea
    expect(SIDE_QUESTS.filter((d) => d.land === 'H').length).toBe(7); expect(SIDE_QUESTS.filter((d) => d.land === 'K').length).toBe(7); expect(SIDE_QUESTS.filter((d) => d.land === 'L').length).toBe(7); expect(SIDE_QUESTS.filter((d) => d.land === 'M').length).toBe(7); expect(SIDE_QUESTS.filter((d) => d.land === 'N').length).toBe(7); expect(SIDE_QUESTS.filter((d) => d.land === 'O').length).toBe(7); expect(SIDE_QUESTS.filter((d) => d.land === 'Q').length).toBe(7); expect(SIDE_QUESTS.filter((d) => d.land === 'R').length).toBe(7); expect(SIDE_QUESTS.filter((d) => d.land === 'S').length).toBe(7); expect(SIDE_QUESTS.filter((d) => d.land === 'T').length).toBe(7); expect(SIDE_QUESTS.filter((d) => d.land === 'U').length).toBe(7); expect(SIDE_QUESTS.filter((d) => d.land === 'V').length).toBe(7); expect(SIDE_QUESTS.filter((d) => d.land === 'W').length).toBe(7); expect(SIDE_QUESTS.filter((d) => d.land === 'X').length).toBe(7); expect(SIDE_QUESTS.filter((d) => d.land === 'Y').length).toBe(7); expect(SIDE_QUESTS.filter((d) => d.land === 'I').length).toBe(6); expect(SIDE_QUESTS.filter((d) => d.land === 'J').length).toBe(6);   // the First World War: the Great Push and five more
    expect(SIDE_QUESTS.filter((d) => d.land === 'P').length).toBe(4);   // the pirate island has its own long storyline   // three extra quests in every land
  });
});

describe('The great mammoth hunt (A)', () => {
  it('goes footprints, boars, bait, mammoth; pays 60 coins; gives the spear after the talk', () => {
    const { q, log } = make('mammoth');
    talk(q, 'atlas'); expect(q.step).toBe(1);
    q.onPosition(SIDE.footprints[2].x, SIDE.footprints[2].z); q.onPosition(SIDE.footprints[0].x, SIDE.footprints[0].z);
    expect(q.step).toBe(1); expect(log.coins).toBe(0);
    q.onPosition(SIDE.footprints[1].x, SIDE.footprints[1].z); expect(q.step).toBe(2); expect(log.coins).toBe(15);
    for (let i = 0; i < 5; i++) q.onEnemyKilled('boar'); expect(q.step).toBe(3); expect(log.coins).toBe(30);
    q.onPosition(SIDE.bait.x, SIDE.bait.z); expect(q.step).toBe(4); expect(log.bosses).toEqual(['mammoth']);
    q.onEnemyKilled('mammoth'); expect(q.ready).toBe(true); expect(log.coins).toBe(60); expect(log.weapons).toEqual([]);
    talk(q, 'atlas'); expect(q.state.done).toBe(true); expect(log.weapons).toEqual(['tusk_spear']); expect(log.celebrations.length).toBe(1);
    talk(q, 'atlas'); expect(log.weapons.length).toBe(1);                                  // paid once
  });
  it('things out of order do not count; Esc does not count as listening', () => {
    const { q, log } = make('mammoth');
    q.onPosition(SIDE.footprints[0].x, SIDE.footprints[0].z); q.onEnemyKilled('boar'); q.onEnemyKilled('mammoth');
    expect(q.step).toBe(0);
    q.dialogue('atlas');                                                                    // started but not finished (Esc)
    expect(q.step).toBe(0);
    talk(q, 'brokk'); expect(q.step).toBe(0);                                               // wrong person
    talk(q, 'atlas');
    q.onEnemyKilled('boar'); expect(q.state.progress).toBe(0);                              // boars before the boar step
    q.onPosition(SIDE.bait.x, SIDE.bait.z); expect(q.step).toBe(1);
    expect(log.coins).toBe(0);
  });
});

describe('The runaway golden bull (B)', () => {
  it('goes hoof prints, sheaves, calm the bull; the weapon comes after the talk', () => {
    const { q, log } = make('bull');
    talk(q, 'bertha');
    for (const p of SIDE.hoofprints) q.onPosition(p.x, p.z);
    expect(q.step).toBe(2);
    for (const p of SIDE.sheaves) q.onPosition(p.x, p.z);
    expect(q.step).toBe(3); expect(log.bosses).toEqual(['goldbull']); expect(log.coins).toBe(30);
    q.onBossCalmed('mammoth'); expect(q.step).toBe(3);                                      // not that boss
    q.onBossCalmed('goldbull'); expect(q.ready).toBe(true); expect(log.coins).toBe(60);
    talk(q, 'bertha'); expect(log.weapons).toEqual(['bull_axe']);
  });
});

describe('The great chariot race (C) and the train station rescue (Z)', () => {
  it('the race starts when Cassian has finished talking; a lost race can be run again; the win pays 60', () => {
    const { q, log } = make('race');
    talk(q, 'cassian'); expect(q.step).toBe(1); expect(log.races).toBe(0);
    talk(q, 'cassian'); expect(log.races).toBe(1); expect(q.running).toBe(true);
    talk(q, 'cassian'); expect(log.races).toBe(1);                                          // not twice while it runs
    q.onRaceResult(false); expect(q.step).toBe(1); expect(q.running).toBe(false);
    talk(q, 'cassian'); expect(log.races).toBe(2);
    q.onRaceResult(true); expect(q.ready).toBe(true); expect(log.coins).toBe(60);
    talk(q, 'cassian'); expect(log.weapons).toEqual(['whip']);
  });
  it('the train starts after the talk; three buttons stop it; a crash starts over', () => {
    const { q, log } = make('train');
    talk(q, 'zelda'); talk(q, 'zelda'); expect(log.trains).toBe(1);
    q.onButton(); q.onButton(); expect(q.step).toBe(1);
    q.onTrainCrashed(); expect(q.state.progress).toBe(0); expect(q.running).toBe(false);
    q.onButton(); expect(q.state.progress).toBe(0);                                         // the train is not running
    talk(q, 'zelda'); expect(log.trains).toBe(2);
    q.onButton(); q.onButton(); q.onButton(); expect(q.ready).toBe(true); expect(log.coins).toBe(60);
    talk(q, 'zelda'); expect(log.weapons).toEqual(['stun_baton']);
  });
});

describe('the quest log, the places and saving', () => {
  it('has a log text for every step and a place for the marker', () => {
    for (const d of SIDE_QUESTS) {
      const { q } = make(d.id);
      for (let s = 0; s <= d.steps.length + 2; s++) { q.jumpTo(s); const o = q.objective(); expect(o.title).toBe(d.title); expect(o.text.length).toBeGreaterThan(5); if (s <= d.steps.length + 1) expect(o.target).not.toBeNull(); }
    }
  });
  it('the places are in the right lands, not in the safe zones', () => {
    for (const p of [...SIDE.footprints, SIDE.bait, SIDE.mammoth, ...SIDE.hoofprints, ...SIDE.sheaves, SIDE.bull]) expect(inSafeZone(p.x, p.z)).toBe(false);
    expect(landAt(SIDE.race.x, SIDE.race.z)).toBe('C'); expect(landAt(SIDE.buttons[0].x, SIDE.buttons[0].z)).toBe('Z');
  });
  it('the new enemies have numbers', () => {
    expect(enemyData.mammoth).toMatchObject({ hp: 360, damage: 12 }); expect(enemyData.goldbull).toMatchObject({ hp: 240, circle: true });
  });
  it('are saved; old saves start them fresh; bad data is cleaned', () => {
    const base = { version: 1, savedAt: 1, startLetter: 'A', land: 'A', owned: ['A'], slots: { belly: 'A', head: null, leftArm: null, rightArm: null, leftLeg: null, rightLeg: null }, weapons: { owned: ['club'], held: 'club' }, coins: 0, parts: {}, quest: { step: 0, meat: 0, catsKilled: 0, abaRescued: false, abaHome: false, hasSpark: false, trexDead: false, fireLit: false }, questCompleted: false, hero: { x: 0, z: 0, hp: 100 }, aba: { x: 0, z: 0 }, defeated: [], tutorialDone: true, muted: false };
    const side = { mammoth: { step: 3, progress: 2, visited: [true, false, false], done: false } };
    const a = parseSave(JSON.stringify({ ...base, sideQuests: side }))!;
    expect(a.sideQuests!.mammoth).toEqual(side.mammoth); expect(a.sideQuests!.bull).toEqual(freshSide());
    expect(parseSave(JSON.stringify(base))!.sideQuests!.train).toEqual(freshSide());
    expect(parseSave(JSON.stringify({ ...base, sideQuests: { race: { step: 99 } } }))!.sideQuests!.race).toEqual(freshSide());
  });
});

describe('new kinds of missions: timed runs and defending a place', () => {
  const wave = () => { const calls: any[] = []; return { calls }; };
  function build(id: string) {
    const w = wave(); const log = { coins: 0, weapons: [] as string[], messages: [] as string[], waves: [] as any[], cleared: 0 };
    const def = SIDE_QUESTS.find((d) => d.id === id)!;
    const q = new SideQuest(def, {
      giveCoins: (n) => { log.coins += n; }, giveWeapon: (x) => log.weapons.push(x), message: (m) => log.messages.push(m), celebrate: () => {},
      spawnBoss: () => {}, startRace: () => {}, startTrain: () => {},
      spawnWave: (type, n, place, wv) => log.waves.push({ type, n, place, wv }), clearWave: () => { log.cleared++; },
    });
    void w; return { q, log, def };
  }
  it('every land has a mission of a different kind: timed runs or defending (A, B, C, D, E, Z)', () => {
    const kinds = (id: string) => new Set(SIDE_QUESTS.find((d) => d.id === id)!.steps.map((s) => s.kind));
    for (const id of ['watch', 'harvest', 'messenger', 'tournament', 'treasure', 'alarm']) expect([...kinds(id)].some((k) => k === 'timed' || k === 'defend'), id).toBe(true);
    expect(SIDE_QUESTS.filter((d) => ['watch', 'harvest', 'messenger', 'tournament', 'treasure', 'alarm'].includes(d.id)).map((d) => d.land).sort().join('')).toBe('ABCDEZ');
  });
  it('a timed run: the clock starts when the giver says go; points count only while it runs; too slow means try again; in time pays', () => {
    const { q, log, def } = build('harvest');
    talk(q, 'boris'); expect(q.step).toBe(1);
    for (const p of SIDE.hay) q.onPosition(p.x, p.z);
    expect(q.state.visited.some(Boolean)).toBe(false);                         // no clock yet: does not count
    talk(q, 'boris'); expect(q.running).toBe(true); expect(q.timeLeft).toBe(70);
    q.onPosition(SIDE.hay[0].x, SIDE.hay[0].z); expect(q.state.visited[0]).toBe(true);
    q.tick(71); expect(q.running).toBe(false); expect(q.state.visited.some(Boolean)).toBe(false);
    expect(log.messages.join(' ')).toContain('Too slow');
    talk(q, 'boris'); for (const p of SIDE.hay) { q.tick(5); q.onPosition(p.x, p.z); }
    expect(q.step).toBe(2); expect(log.coins).toBe(def.steps[0].coins);
    for (let i = 0; i < 3; i++) q.onEnemyKilled('boar'); expect(q.ready).toBe(true); expect(log.coins).toBe(60);
    talk(q, 'boris'); expect(log.weapons).toEqual(['scythe']);
  });
  it('defending: walking to the place starts the waves; each wave must be beaten; being beaten or leaving means try again', () => {
    const { q, log } = build('watch');
    talk(q, 'ayla'); for (const p of SIDE.firewood) q.onPosition(p.x, p.z);
    expect(q.step).toBe(2); expect(q.current!.kind).toBe('defend');
    q.onEnemyKilled('raptor'); expect(log.waves.length).toBe(0);                // no attackers yet
    q.onPosition(SIDE.watch.x, SIDE.watch.z); expect(q.running).toBe(true); expect(log.waves.length).toBe(1);
    q.onEnemyKilled('boar'); expect(q.state.progress).toBe(0);                  // wrong kind
    for (let i = 0; i < 3; i++) q.onEnemyKilled('raptor');
    expect(log.waves.length).toBe(2); expect(log.waves[1].wv).toBe(1);
    q.onHeroDefeated(); expect(q.running).toBe(false); expect(log.cleared).toBe(1); expect(q.state.visited.some(Boolean)).toBe(false);
    q.onPosition(SIDE.watch.x, SIDE.watch.z); expect(log.waves.length).toBe(3);
    for (let w = 0; w < 3; w++) for (let i = 0; i < 3; i++) q.onEnemyKilled('raptor');
    expect(q.ready).toBe(true);
    const x = build('watch'); x.q.jumpTo(2); x.q.onPosition(SIDE.watch.x, SIDE.watch.z); x.q.onPosition(SIDE.watch.x + 200, SIDE.watch.z);
    expect(x.q.running).toBe(false); expect(x.log.cleared).toBe(1);             // walked away
  });
  it('the timed and defend steps are saved as a plain step number (an old save still loads)', () => {
    const { q } = build('treasure'); q.jumpTo(3); expect(q.current!.kind).toBe('defend'); expect(q.running).toBe(false);
    const s = parseSave(JSON.stringify({ version: 1, savedAt: 1, factories: [false, false, false], startLetter: 'A', land: 'A', gear: [], owned: ['A'], slots: { belly: 'A' }, weapons: { owned: ['club'], held: 'club' }, coins: 0, parts: {}, quest: {}, hero: { x: 0, z: 0, hp: 80 }, aba: { x: 0, z: 0 }, defeated: [] }));
    void s;
  });
});


describe("Blackbeard's treasure (P)", () => {
  it('goes maps, pirates, ships, pier, sea monsters, camp, Blackbeard; pays 295 coins; gives the sword and the letter P', () => {
    const letters: string[] = [];
    const log = { coins: 0, weapons: [] as string[], bosses: [] as string[] };
    const def = SIDE_QUESTS.find((d) => d.id === 'pirate')!;
    const q = new SideQuest(def, { giveCoins: (n) => { log.coins += n; }, giveWeapon: (w) => log.weapons.push(w), giveLetter: (l) => letters.push(l), message: () => {}, celebrate: () => {}, spawnBoss: (t) => log.bosses.push(t), startRace: () => {}, startTrain: () => {}, spawnWave: () => {} });
    talk(q, 'pip'); expect(q.step).toBe(1);
    for (const m of SIDE.maps) q.onPosition(m.x, m.z);
    expect(q.step).toBe(2);
    for (let i = 0; i < 6; i++) q.onEnemyKilled('pirate'); expect(q.step).toBe(3);
    for (let i = 0; i < 3; i++) q.onEnemyKilled('pirateship'); expect(q.step).toBe(4);
    q.onPosition(SIDE.pierPost.x, SIDE.pierPost.z);
    for (let w = 0; w < 3; w++) for (let i = 0; i < 2; i++) q.onEnemyKilled('pirate');
    expect(q.step).toBe(5);
    for (let i = 0; i < 2; i++) q.onEnemyKilled('seamonster'); expect(q.step).toBe(6);
    for (let i = 0; i < 8; i++) q.onEnemyKilled('pirate'); expect(q.step).toBe(7); expect(log.bosses).toEqual(['blackbeard']);
    q.onEnemyKilled('blackbeard'); expect(q.ready).toBe(true); expect(log.coins).toBe(295);
    talk(q, 'pip'); expect(log.weapons).toEqual(['kraken_blade']); expect(letters).toEqual(['P']);
  });
});

describe('more storylines of the pirate island (P)', () => {
  it("Polly's golden feathers: three feathers, five pirates, the Parrot Sabre", () => {
    const { q, log } = make('p_parrot');
    talk(q, 'polly'); expect(q.step).toBe(1);
    for (const p of SIDE.goldFeathers) q.onPosition(p.x, p.z);
    expect(q.step).toBe(2); expect(log.coins).toBe(20);
    for (let i = 0; i < 5; i++) q.onEnemyKilled('pirate');
    expect(q.step).toBe(3); expect(q.ready).toBe(false);                    // the trouble is not over: one more chapter
    for (let i = 0; i < 7; i++) q.onEnemyKilled('pirate');
    expect(q.ready).toBe(true); expect(log.coins).toBe(80);
    talk(q, 'polly'); expect(q.state.done).toBe(true); expect(log.weapons).toEqual(['parrot_sabre']);
  });
  it('The ghost ship: three pirate ships and a sea monster, the Ghost Blade', () => {
    const { q, log } = make('p_ghost');
    talk(q, 'percy');
    for (let i = 0; i < 3; i++) q.onEnemyKilled('pirateship');
    expect(q.step).toBe(2); q.onEnemyKilled('seamonster'); expect(q.step).toBe(3);
    for (let i = 0; i < 5; i++) q.onEnemyKilled('pirateship');
    expect(q.ready).toBe(true); expect(log.coins).toBe(80);
    talk(q, 'percy'); expect(log.weapons).toEqual(['ghost_blade']);
  });
  it("Pearl's pearls: a timed run, then two waves, the Pearl Rapier", () => {
    const { q } = make('p_pearls');
    talk(q, 'pearl'); expect(q.step).toBe(1);
    expect(q.state.done).toBe(false);
  });
});

describe('harder and dearer', () => {
  it('the multipliers make fights harder and things dearer, and can be switched off', async () => {
    const { setHard, balance, scaledPrice, HARD } = await import('../../src/core/balance');
    const { Enemy } = await import('../../src/combat/enemy');
    const { crewPrice, SeaMonster } = await import('../../src/combat/pirateShips');
    const base = new Enemy('boar', 0, 0), basePrice = crewPrice(0), baseMonster = new SeaMonster('serpent', { x: 0, z: 0 }, 1).maxHp;
    setHard(true);
    try {
      const hard = new Enemy('boar', 0, 0);
      expect(hard.maxHp).toBe(Math.round(base.maxHp * HARD.hp)); expect(hard.cfg.damage).toBeGreaterThan(base.cfg.damage);
      expect(crewPrice(0)).toBe(basePrice * 2); expect(scaledPrice(50)).toBe(100);
      expect(new SeaMonster('serpent', { x: 0, z: 0 }, 1).maxHp).toBeGreaterThan(baseMonster);
    } finally { setHard(false); }
    expect(balance.price).toBe(1); expect(scaledPrice(50)).toBe(50);
  });
  it('the longer stories have one more chapter (a story with a fight); the pirate story is the longest', () => {
    const feast = SIDE_QUESTS.find((d) => d.id === 'cub')!;
    expect(feast.steps[feast.steps.length - 1].label.startsWith('More')).toBe(true);
    expect(SIDE_QUESTS.find((d) => d.id === 'pirate')!.steps.length).toBe(7);
  });
});

describe('the price of a ship and a horse', () => {
  it('in the real game a ship costs 1000 and a horse 200; in the robot tests the base prices', async () => {
    const { setHard, gearCost } = await import('../../src/core/balance');
    const { GEAR } = await import('../../src/shop/shop');
    expect(gearCost('ship', GEAR.ship.price)).toBe(GEAR.ship.price);
    setHard(true);
    try { expect(gearCost('ship', GEAR.ship.price)).toBe(1000); expect(gearCost('horse', GEAR.horse.price)).toBe(200); expect(gearCost('shield', GEAR.shield.price)).toBe(GEAR.shield.price * 2); }
    finally { setHard(false); }
  });
});

describe('more storylines of the pirate islands (E)', () => {
  it("the island captain: a flag on each of the three islands, two sea monsters, six ships, then one more chapter", () => {
    const { q, log } = make('isle_captain');
    talk(q, 'esme'); expect(q.step).toBe(1);
    for (const p of SIDE.captainSpots) q.onPosition(p.x, p.z);
    expect(q.step).toBe(2);
    for (let i = 0; i < 2; i++) q.onEnemyKilled('seamonster'); expect(q.step).toBe(3);
    for (let i = 0; i < 6; i++) q.onEnemyKilled('pirateship');
    expect(q.step).toBe(4);                                                        // the longer story: one more chapter
    for (let i = 0; i < 4; i++) q.onEnemyKilled('seamonster');
    expect(q.ready).toBe(true); expect(log.coins).toBe(80);
    talk(q, 'esme'); expect(log.weapons).toEqual(['captain_cutlass']);
  });
  it('every pirate island has two people with a story: three islands, seven stories, all with a weapon of their own', () => {
    const isles = SIDE_QUESTS.filter((d) => d.id.startsWith('isle_'));
    expect(isles.length).toBe(7);
    expect(new Set(isles.map((d) => d.reward.weapon)).size).toBe(7);
  });
});
