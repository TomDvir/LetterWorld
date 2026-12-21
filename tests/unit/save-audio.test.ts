import { freshLook } from '../../src/hero/look';
import { describe, expect, it } from 'vitest';
import { parseSave, type SaveData } from '../../src/core/save';
import { Tutorial } from '../../src/core/tutorial';
import { ALL_SFX, SoundBoard } from '../../src/audio/soundboard';
import { BARS, LOOP_STEPS, SCALE, STEPS_PER_BAR, STEP_SECONDS, TEMPO_BPM, stepEvents } from '../../src/audio/music';

const good: SaveData = {
  version: 1, savedAt: 123, startLetter: 'Z', land: 'A', gear: [], gearOff: [], factories: [true, false, false], owned: ['A', 'C'],
  slots: { belly: 'Z', head: 'A', leftArm: null, rightArm: 'C', leftLeg: null, rightLeg: null },
  weapons: { owned: ['club', 'spear'], held: 'spear' }, coins: 42, parts: { boar_tusk: 2 },
  quest: { step: 3, meat: 3, catsKilled: 1, abaRescued: false, abaHome: false, hasSpark: false, trexDead: false, fireLit: false },
  questCompleted: false, questC: { step: 0, wolves: 0, bandits: 0, hasHelmet: false, gamesWon: false, championDead: false }, questCCompleted: false, questZ: { step: 3, robots: 3, factories: [true, false, false], hasKey: false, megaDead: false }, questZCompleted: false, questB: { step: 4, bears: 3, thieves: 3, hasChest: true, bars: [true, false, false], kingDead: false }, questBCompleted: false, questD: { step: 4, goblins: 3, knights: 3, hasCrown: true, runes: [true, false, false], dragonDead: false }, questDCompleted: false, questE: { step: 4, sailors: [true, true, true], pirates: 5, captainDead: false }, questECompleted: false, questF: { step: 4, horses: [true, true, true], outlaws: 5, bossDead: false }, questFCompleted: false, questG: { step: 0, cannons: [false, false, false], soldiers: 0, bossDead: false }, questGCompleted: false, sideQuests: { mammoth: { step: 0, progress: 0, visited: [false, false, false], done: false }, sword: { step: 0, progress: 0, visited: [false, false, false], done: false }, watch: { step: 0, progress: 0, visited: [false, false, false], done: false }, harvest: { step: 0, progress: 0, visited: [false, false, false], done: false }, messenger: { step: 0, progress: 0, visited: [false, false, false], done: false }, tournament: { step: 0, progress: 0, visited: [false, false, false], done: false }, treasure: { step: 0, progress: 0, visited: [false, false, false], done: false }, alarm: { step: 0, progress: 0, visited: [false, false, false], done: false }, cub: { step: 0, progress: 0, visited: [false, false, false], done: false }, bridge: { step: 0, progress: 0, visited: [false, false, false], done: false }, aqueduct: { step: 0, progress: 0, visited: [false, false, false], done: false }, feast: { step: 0, progress: 0, visited: [false, false, false], done: false }, robodog: { step: 0, progress: 0, visited: [false, false, false], done: false }, bread: { step: 0, progress: 0, visited: [false, false, false], done: false }, parrot: { step: 0, progress: 0, visited: [false, false, false], done: false }, cattle: { step: 0, progress: 0, visited: [false, false, false], done: false }, lostmine: { step: 0, progress: 0, visited: [false, false, false], done: false }, robbery: { step: 0, progress: 0, visited: [false, false, false], done: false }, pirate: { step: 0, progress: 0, visited: [false, false, false], done: false }, p_parrot: { step: 0, progress: 0, visited: [false, false, false], done: false }, p_ghost: { step: 0, progress: 0, visited: [false, false, false], done: false }, p_pearls: { step: 0, progress: 0, visited: [false, false, false], done: false }, isle_skull: { step: 0, progress: 0, visited: [false, false, false], done: false }, isle_serpent: { step: 0, progress: 0, visited: [false, false, false], done: false }, isle_kraken: { step: 0, progress: 0, visited: [false, false, false], done: false }, isle_fires: { step: 0, progress: 0, visited: [false, false, false], done: false }, isle_shells: { step: 0, progress: 0, visited: [false, false, false], done: false }, isle_anchor: { step: 0, progress: 0, visited: [false, false, false], done: false }, isle_captain: { step: 0, progress: 0, visited: [false, false, false], done: false }, garden: { step: 0, progress: 0, visited: [false, false, false], done: false }, stargazer: { step: 0, progress: 0, visited: [false, false, false], done: false }, beacons: { step: 0, progress: 0, visited: [false, false, false], done: false }, bull: { step: 0, progress: 0, visited: [false, false, false], done: false }, race: { step: 0, progress: 0, visited: [false, false, false], done: false }, train: { step: 0, progress: 0, visited: [false, false, false], done: false }, war: { step: 0, progress: 0, visited: [false, false, false], done: false }, i_nurse: { step: 0, progress: 0, visited: [false, false, false], done: false }, i_pilot: { step: 0, progress: 0, visited: [false, false, false], done: false }, i_tank: { step: 0, progress: 0, visited: [false, false, false], done: false }, i_cook: { step: 0, progress: 0, visited: [false, false, false], done: false }, i_lookout: { step: 0, progress: 0, visited: [false, false, false], done: false }, shogun: { step: 0, progress: 0, visited: [false, false, false], done: false }, j_tea: { step: 0, progress: 0, visited: [false, false, false], done: false }, j_dojo: { step: 0, progress: 0, visited: [false, false, false], done: false }, j_pots: { step: 0, progress: 0, visited: [false, false, false], done: false }, j_lamps: { step: 0, progress: 0, visited: [false, false, false], done: false }, j_kite: { step: 0, progress: 0, visited: [false, false, false], done: false }, hakoa: { step: 0, progress: 0, visited: [false, false, false], done: false }, h_surf: { step: 0, progress: 0, visited: [false, false, false], done: false }, h_flowers: { step: 0, progress: 0, visited: [false, false, false], done: false }, h_canoe: { step: 0, progress: 0, visited: [false, false, false], done: false }, h_tiki: { step: 0, progress: 0, visited: [false, false, false], done: false }, h_nets: { step: 0, progress: 0, visited: [false, false, false], done: false }, h_turtles: { step: 0, progress: 0, visited: [false, false, false], done: false }, kragor: { step: 0, progress: 0, visited: [false, false, false], done: false }, k_joust: { step: 0, progress: 0, visited: [false, false, false], done: false }, k_forge: { step: 0, progress: 0, visited: [false, false, false], done: false }, k_fish: { step: 0, progress: 0, visited: [false, false, false], done: false }, k_watch: { step: 0, progress: 0, visited: [false, false, false], done: false }, k_bread: { step: 0, progress: 0, visited: [false, false, false], done: false }, k_sheep: { step: 0, progress: 0, visited: [false, false, false], done: false }, lorcan: { step: 0, progress: 0, visited: [false, false, false], done: false }, l_pearls: { step: 0, progress: 0, visited: [false, false, false], done: false }, l_kelp: { step: 0, progress: 0, visited: [false, false, false], done: false }, l_bubbles: { step: 0, progress: 0, visited: [false, false, false], done: false }, l_lamps: { step: 0, progress: 0, visited: [false, false, false], done: false }, l_shells: { step: 0, progress: 0, visited: [false, false, false], done: false }, l_fish: { step: 0, progress: 0, visited: [false, false, false], done: false }, mauler: { step: 0, progress: 0, visited: [false, false, false], done: false }, m_rocks: { step: 0, progress: 0, visited: [false, false, false], done: false }, m_ore: { step: 0, progress: 0, visited: [false, false, false], done: false }, m_solar: { step: 0, progress: 0, visited: [false, false, false], done: false }, m_radar: { step: 0, progress: 0, visited: [false, false, false], done: false }, m_fuel: { step: 0, progress: 0, visited: [false, false, false], done: false }, m_bunnies: { step: 0, progress: 0, visited: [false, false, false], done: false }, norgul: { step: 0, progress: 0, visited: [false, false, false], done: false }, n_sleds: { step: 0, progress: 0, visited: [false, false, false], done: false }, n_logs: { step: 0, progress: 0, visited: [false, false, false], done: false }, n_fishing: { step: 0, progress: 0, visited: [false, false, false], done: false }, n_lights: { step: 0, progress: 0, visited: [false, false, false], done: false }, n_mittens: { step: 0, progress: 0, visited: [false, false, false], done: false }, n_pups: { step: 0, progress: 0, visited: [false, false, false], done: false }, orrin: { step: 0, progress: 0, visited: [false, false, false], done: false }, o_baskets: { step: 0, progress: 0, visited: [false, false, false], done: false }, o_pumpkins: { step: 0, progress: 0, visited: [false, false, false], done: false }, o_ducks: { step: 0, progress: 0, visited: [false, false, false], done: false }, o_candles: { step: 0, progress: 0, visited: [false, false, false], done: false }, o_honey: { step: 0, progress: 0, visited: [false, false, false], done: false }, o_owlets: { step: 0, progress: 0, visited: [false, false, false], done: false }, qazar: { step: 0, progress: 0, visited: [false, false, false], done: false }, q_jars: { step: 0, progress: 0, visited: [false, false, false], done: false }, q_tablets: { step: 0, progress: 0, visited: [false, false, false], done: false }, q_lotus: { step: 0, progress: 0, visited: [false, false, false], done: false }, q_torches: { step: 0, progress: 0, visited: [false, false, false], done: false }, q_scrolls: { step: 0, progress: 0, visited: [false, false, false], done: false }, q_cats: { step: 0, progress: 0, visited: [false, false, false], done: false }, rokko: { step: 0, progress: 0, visited: [false, false, false], done: false }, r_fruit: { step: 0, progress: 0, visited: [false, false, false], done: false }, r_orchids: { step: 0, progress: 0, visited: [false, false, false], done: false }, r_paddles: { step: 0, progress: 0, visited: [false, false, false], done: false }, r_crystals: { step: 0, progress: 0, visited: [false, false, false], done: false }, r_frogs: { step: 0, progress: 0, visited: [false, false, false], done: false }, r_monkeys: { step: 0, progress: 0, visited: [false, false, false], done: false }, sabu: { step: 0, progress: 0, visited: [false, false, false], done: false }, s_gourds: { step: 0, progress: 0, visited: [false, false, false], done: false }, s_fruit: { step: 0, progress: 0, visited: [false, false, false], done: false }, s_feathers: { step: 0, progress: 0, visited: [false, false, false], done: false }, s_fires: { step: 0, progress: 0, visited: [false, false, false], done: false }, s_beads: { step: 0, progress: 0, visited: [false, false, false], done: false }, s_giraffes: { step: 0, progress: 0, visited: [false, false, false], done: false }, tobor: { step: 0, progress: 0, visited: [false, false, false], done: false }, t_teddies: { step: 0, progress: 0, visited: [false, false, false], done: false }, t_carriages: { step: 0, progress: 0, visited: [false, false, false], done: false }, t_ducks: { step: 0, progress: 0, visited: [false, false, false], done: false }, t_keys: { step: 0, progress: 0, visited: [false, false, false], done: false }, t_puzzles: { step: 0, progress: 0, visited: [false, false, false], done: false }, t_cars: { step: 0, progress: 0, visited: [false, false, false], done: false }, ulgor: { step: 0, progress: 0, visited: [false, false, false], done: false }, u_rubies: { step: 0, progress: 0, visited: [false, false, false], done: false }, u_lanterns: { step: 0, progress: 0, visited: [false, false, false], done: false }, u_carts: { step: 0, progress: 0, visited: [false, false, false], done: false }, u_picks: { step: 0, progress: 0, visited: [false, false, false], done: false }, u_mushrooms: { step: 0, progress: 0, visited: [false, false, false], done: false }, u_nuggets: { step: 0, progress: 0, visited: [false, false, false], done: false }, valdor: { step: 0, progress: 0, visited: [false, false, false], done: false }, v_sheep: { step: 0, progress: 0, visited: [false, false, false], done: false }, v_horns: { step: 0, progress: 0, visited: [false, false, false], done: false }, v_boats: { step: 0, progress: 0, visited: [false, false, false], done: false }, v_shields: { step: 0, progress: 0, visited: [false, false, false], done: false }, v_amber: { step: 0, progress: 0, visited: [false, false, false], done: false }, v_ravens: { step: 0, progress: 0, visited: [false, false, false], done: false }, wyndrel: { step: 0, progress: 0, visited: [false, false, false], done: false }, w_toads: { step: 0, progress: 0, visited: [false, false, false], done: false }, w_books: { step: 0, progress: 0, visited: [false, false, false], done: false }, w_brooms: { step: 0, progress: 0, visited: [false, false, false], done: false }, w_wands: { step: 0, progress: 0, visited: [false, false, false], done: false }, w_cats: { step: 0, progress: 0, visited: [false, false, false], done: false }, w_balls: { step: 0, progress: 0, visited: [false, false, false], done: false }, xarg: { step: 0, progress: 0, visited: [false, false, false], done: false }, x_crystals: { step: 0, progress: 0, visited: [false, false, false], done: false }, x_pods: { step: 0, progress: 0, visited: [false, false, false], done: false }, x_probes: { step: 0, progress: 0, visited: [false, false, false], done: false }, x_gadgets: { step: 0, progress: 0, visited: [false, false, false], done: false }, x_slimes: { step: 0, progress: 0, visited: [false, false, false], done: false }, x_samples: { step: 0, progress: 0, visited: [false, false, false], done: false }, yarok: { step: 0, progress: 0, visited: [false, false, false], done: false }, y_yaks: { step: 0, progress: 0, visited: [false, false, false], done: false }, y_scarves: { step: 0, progress: 0, visited: [false, false, false], done: false }, y_sleds: { step: 0, progress: 0, visited: [false, false, false], done: false }, y_ropes: { step: 0, progress: 0, visited: [false, false, false], done: false }, y_kettles: { step: 0, progress: 0, visited: [false, false, false], done: false }, y_dumplings: { step: 0, progress: 0, visited: [false, false, false], done: false } }, ship: { hull: 1, guns: 2, sails: 0, crew: 3 }, shipLook: { paint: 2, sail: 3, flag: 1, figure: 1, owned: ['paint2', 'sail3', 'flag1', 'figure1'] }, rides: { horse: { mane: 1, blanket: 2, saddle: 0, charm: 3 }, tank: { paint: 7, stripe: 0, flag: 0, gun: 0, tracks: 0 }, owned: ['horse.mane1', 'horse.blanket2', 'horse.charm3', 'tank.paint7'] }, landSpots: { D: { x: 12.5, z: -40 } }, hero: { x: 10.5, z: -3, hp: 80 }, aba: { x: -45, z: 146 }, defeated: [{ i: 2, respawnIn: 31.5 }],
  tutorialDone: true, muted: true, playTime: 300, defeats: 1,
};

describe('save files', () => {
  it('a save survives writing and reading unchanged', () => {
    expect(parseSave(JSON.stringify(good))).toEqual({ ...good, look: freshLook() });
  });
  it('rejects empty, broken, old and made-up saves instead of crashing', () => {
    expect(parseSave(null)).toBeNull();
    expect(parseSave('')).toBeNull();
    expect(parseSave('{not json')).toBeNull();
    expect(parseSave('[]')).toBeNull();
    expect(parseSave(JSON.stringify({ ...good, version: 2 }))).toBeNull();
    expect(parseSave(JSON.stringify({ ...good, version: undefined }))).toBeNull();
  });
  it('rejects saves with wrong or missing parts', () => {
    const bad = (patch: any) => parseSave(JSON.stringify({ ...good, ...patch }));
    expect(bad({ coins: -5 })).toBeNull();
    expect(bad({ coins: 'lots' })).toBeNull();
    expect(bad({ hero: { x: NaN, z: 0, hp: 1 } })).toBeNull();
    expect(bad({ hero: { x: null, z: 0, hp: 1 } })).toBeNull();
    expect(bad({ weapons: { owned: ['club'], held: 'axe' } })).toBeNull();   // holds a weapon it does not own
    expect(bad({ slots: { ...good.slots, head: 42 } })).toBeNull();
    expect(bad({ quest: { ...good.quest, step: 9 } })).toBeNull();
    expect(bad({ quest: { ...good.quest, trexDead: 'yes' } })).toBeNull();
    expect(bad({ owned: 'A' })).toBeNull();
    expect(bad({ startLetter: '' })).toBeNull();
  });
  it('is forgiving about extras: unknown parts are dropped, missing optional bits get defaults', () => {
    const s = parseSave(JSON.stringify({ ...good, parts: { boar_tusk: 2, junk: -1, bad: 'x' }, aba: undefined, defeated: [{ i: 1 }, { i: 2, respawnIn: 5 }], extra: 1 }))!;
    expect(s.parts).toEqual({ boar_tusk: 2 });
    expect(s.aba).toEqual({ x: -45, z: 146 });
    expect(s.defeated).toEqual([{ i: 2, respawnIn: 5 }]);
  });
});

describe('tutorial (Alo\'s lesson)', () => {
  it('needs all five things: walk 5 m, jump, attack, use a power, talk to someone else', () => {
    const t = new Tutorial(); t.start();
    for (let i = 0; i < 40; i++) t.onMove(i * 0.1, 0); // 4 m
    expect(t.done.walk).toBe(false);
    for (let i = 40; i < 60; i++) t.onMove(i * 0.1, 0);
    expect(t.done.walk).toBe(true);
    t.onJump(); t.onAttack(); t.onAbility();
    expect(t.complete).toBe(false);
    t.onTalk('alo');
    expect(t.complete).toBe(false);                              // talking to Alo himself does not count
    t.onTalk('anka');
    expect(t.complete).toBe(true);
  });
  it('does nothing before it starts, and teleports do not count as walking', () => {
    const t = new Tutorial();
    t.onJump(); t.onAttack(); expect(t.done.jump).toBe(false);
    t.start();
    t.onMove(0, 0); t.onMove(50, 50); t.onMove(100, 100);
    expect(t.done.walk).toBe(false);
    expect(t.tasks.length).toBe(5);
  });
});

describe('sound rules', () => {
  const make = () => { let now = 1000; const played: string[] = []; const sb = new SoundBoard((n) => played.push(n), () => now); return { sb, played, tick: (ms: number) => { now += ms; } }; };
  it('plays sounds, and a muted board plays nothing but still keeps a log', () => {
    const { sb, played, tick } = make();
    expect(sb.play('coin')).toBe(true);
    tick(200);
    sb.setMuted(true);
    expect(sb.play('coin')).toBe(false);
    expect(played).toEqual(['coin']);
    expect(sb.count('coin')).toBe(1);
    expect(sb.count('coin', false)).toBe(2);
    tick(200);
    sb.setMuted(false);
    expect(sb.play('coin')).toBe(true);
    expect(played).toEqual(['coin', 'coin']);
  });
  it('the same sound is not repeated too fast', () => {
    const { sb, played, tick } = make();
    sb.play('hit'); tick(30); sb.play('hit'); tick(30); sb.play('hit');
    expect(played).toEqual(['hit']);
    tick(100); sb.play('hit');
    expect(played).toEqual(['hit', 'hit']);
    sb.play('swing'); // a different sound is not blocked
    expect(played).toEqual(['hit', 'hit', 'swing']);
  });
  it('toggling mute works, and a broken sound never breaks the game', () => {
    const sb = new SoundBoard(() => { throw new Error('no audio'); }, () => 0);
    expect(sb.toggleMute()).toBe(true);
    expect(sb.toggleMute()).toBe(false);
    expect(() => sb.play('click')).not.toThrow();
  });
  it('there is a sound name for every event we need', () => {
    for (const n of ['swing', 'hit', 'hurt', 'poof', 'coin', 'smash', 'horn', 'zap', 'stomp', 'roar', 'jump', 'blip', 'buy', 'fire', 'fanfare', 'defeat']) expect(ALL_SFX).toContain(n);
  });
});

describe('the village tune', () => {
  it('loops after 8 bars at 100 bpm', () => {
    expect(LOOP_STEPS).toBe(BARS * STEPS_PER_BAR);
    expect(stepEvents(5)).toEqual(stepEvents(5 + LOOP_STEPS));
    expect(TEMPO_BPM).toBe(100);
    expect(STEP_SECONDS).toBeCloseTo(0.3, 5);
  });
  it('only plays notes of the scale, and has a drum on the first beat of every bar', () => {
    let notes = 0;
    for (let i = 0; i < LOOP_STEPS; i++) {
      const e = stepEvents(i);
      if (e.flute !== null) { expect(SCALE).toContain(e.flute); notes++; }
      if (i % STEPS_PER_BAR === 0) expect(e.tom).toBe('low');
    }
    expect(notes).toBeGreaterThan(30);
    expect(notes).toBeLessThan(LOOP_STEPS);
  });
});

describe('saves and lands', () => {
  it('gear (the shield) is saved; an old save without gear means none', () => {
    expect(parseSave(JSON.stringify({ ...good, gear: ['shield'] }))!.gear).toEqual(['shield']);
    const old: any = { ...good }; delete old.gear;
    expect(parseSave(JSON.stringify(old))!.gear).toEqual([]);
    expect(parseSave(JSON.stringify({ ...good, gear: ['shield', 5, ''] }))!.gear).toEqual(['shield']);
  });
  it('a save remembers the land, and an old save without one means the Land of A', () => {
    expect(parseSave(JSON.stringify({ ...good, land: 'C' }))!.land).toBe('C');
    const old: any = { ...good }; delete old.land;
    expect(parseSave(JSON.stringify(old))!.land).toBe('A');
    expect(parseSave(JSON.stringify({ ...good, land: 'not a land' }))!.land).toBe('A');
  });
});


describe('saves and the quest of the Land of C', () => {
  it('the Gladiator games progress is saved; an old save or a broken one means "not started"', () => {
    const c = { step: 4, wolves: 3, bandits: 3, hasHelmet: true, gamesWon: false, championDead: false };
    expect(parseSave(JSON.stringify({ ...good, questC: c, questCCompleted: false }))!.questC).toEqual(c);
    const old: any = { ...good }; delete old.questC; delete old.questCCompleted;
    expect(parseSave(JSON.stringify(old))!.questC.step).toBe(0);
    expect(parseSave(JSON.stringify({ ...good, questC: { ...c, step: 9 } }))!.questC.step).toBe(0);
    expect(parseSave(JSON.stringify({ ...good, questC: { ...c, hasHelmet: 'yes' } }))!.questC.step).toBe(0);
    expect(parseSave(JSON.stringify({ ...good, questC: { ...c, wolves: 99 } }))!.questC.wolves).toBe(3);
  });
});

describe('every land has its own music', () => {
  it('seven very different tunes: own notes, speed, instrument and drums, all loop', async () => {
    const { stepEvents: ev, LAND_MUSIC, stepSecondsOf, LOOP_STEPS: L } = await import('../../src/audio/music');
    const lands = ['A', 'B', 'C', 'D', 'E', 'F', 'Z'] as const;
    expect(new Set(lands.map((l) => LAND_MUSIC[l].bpm)).size).toBe(7);
    const tunes = lands.map((l) => Array.from({ length: L }, (_, i) => ev(i, l).flute ?? 0).join(','));
    expect(new Set(tunes).size).toBe(7);
    for (const l of lands) { expect(ev(7, l)).toEqual(ev(7 + L, l)); expect(stepSecondsOf(l)).toBeGreaterThan(0.2); expect(tunes[lands.indexOf(l)].split(',').filter((x) => x !== '0').length).toBeGreaterThan(10); }
    expect(ev(5)).toEqual(ev(5, 'A'));                                                     // the old tune is the Land of A
    expect(ev(3, 'Z').shaker).toBe(true);
    expect(new Set(lands.map((l) => LAND_MUSIC[l].drums)).size).toBe(7);                    // five different drum styles
    expect(new Set(lands.map((l) => LAND_MUSIC[l].wave + LAND_MUSIC[l].oct)).size).toBeGreaterThanOrEqual(4);
    const kicks = (l: 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'Z') => Array.from({ length: 8 }, (_, i) => ev(i, l).kick).filter(Boolean).length;
    expect(kicks('Z')).toBe(4); expect(kicks('A')).toBe(0);                                   // techno: four on the floor
    expect(Array.from({ length: 8 }, (_, i) => ev(i, 'Z').bass).filter((b) => b !== null).length).toBeGreaterThan(2);
    expect(ev(0, 'D').bass).not.toBeNull();                                                    // a long low drone
  });
});
