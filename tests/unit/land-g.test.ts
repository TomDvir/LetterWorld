import { describe, expect, it } from 'vitest';
import { EmpireQuest, type EmpireHooks } from '../../src/quests/empireQuest';
import { loadNpcsG, nearestTalkable } from '../../src/npc/npc';
import { PLACES_G, SPAWNS_G, inSafeZone, zoneAt } from '../../src/world/zones';
import { SHOPS, GEAR, damageTakenFactor } from '../../src/shop/shop';
import { weaponInfo } from '../../src/combat/weapons';
import enemyData from '../../src/data/enemies.json';
import { ARRIVAL, GATE_F_WEST, GATE_G, LAND_G_CENTER, LAND_G_LIVE, LAND_WAKE, landAt } from '../../src/world/lands';
import { BASE_G, heightAt } from '../../src/world/terrain';
import { DOMES, podSitesG } from '../../src/world/placesG';
import { LAND_MUSIC, stepEvents } from '../../src/audio/music';
import { SIDE_QUESTS } from '../../src/quests/sideQuestDefs';
import letters from '../../src/data/letters.json';

function make() {
  const log = { coins: 0, letters: [] as string[], boss: 0, rides: 0 };
  const hooks: EmpireHooks = { giveCoins: (n) => { log.coins += n; }, giveLetter: (l) => { log.letters.push(l); }, spawnBoss: () => { log.boss++; }, ride: () => { log.rides++; }, celebrate: () => {}, cheer: () => {}, message: () => {} };
  return { q: new EmpireQuest(hooks), log };
}

describe('March on Napoleon (Land of G quest)', () => {
  it('goes from the captain to the letter G: 20 + 30 + 40 + 100 coins, paid once, the rocket flies once', () => {
    const { q, log } = make();
    q.onTalkEnded('gaston'); expect(q.step).toBe(2);
    [0, 1, 2].forEach((i) => q.onCannonFound(i)); expect(q.step).toBe(3); expect(log.coins).toBe(20);
    for (let i = 0; i < 5; i++) q.onEnemyKilled('grenadier');
    q.onTalkEnded('gaspard'); expect(q.step).toBe(3);
    q.onTalkEnded('gaston'); expect(q.step).toBe(4); expect(log.coins).toBe(50);
    q.onTalkEnded('gaspard'); expect(q.step).toBe(5); expect(log.coins).toBe(90); expect(log.rides).toBe(1); expect(log.boss).toBe(1);
    q.onEnemyKilled('napoleon'); expect(q.state.bossDead).toBe(true);
    q.onTalkEnded('gaston'); expect(q.completed).toBe(true); expect(log.coins).toBe(190); expect(log.letters).toEqual(['G']);
    q.onTalkEnded('gaston'); q.onTalkEnded('gaspard'); expect(log.coins).toBe(190); expect(log.rides).toBe(1);
  });
  it('ignores things out of order and has an objective with a place at every step', () => {
    const { q } = make();
    q.onCannonFound(0); expect(q.state.cannons[0]).toBe(false);
    q.jumpTo(3); q.onEnemyKilled('crow'); expect(q.state.soldiers).toBe(0); q.onEnemyKilled('napoleon'); expect(q.state.bossDead).toBe(false);
    for (let s = 0; s <= 6; s++) { q.jumpTo(s); const o = q.objective(); expect(o.text.length).toBeGreaterThan(5); if (s < 6) expect(o.target).not.toBeNull(); }
  });
});

describe('the Land of G: the world', () => {
  it('lies far to the west of the Land of F, with its own sky, music, wake-up place and gates', () => {
    expect(landAt(LAND_G_CENTER.x, 0)).toBe('G'); expect(landAt(-6800, 0)).toBe('G'); expect(landAt(-6600, 0)).toBe('F'); expect(LAND_G_LIVE).toBe(true);
    expect(zoneAt(LAND_WAKE.G.x, LAND_WAKE.G.z)?.id).toBe('g_base'); expect(inSafeZone(LAND_WAKE.G.x, LAND_WAKE.G.z)).toBe(true);
    expect(landAt(GATE_F_WEST.x, 0)).toBe('F'); expect(landAt(GATE_G.x, 0)).toBe('G'); expect(landAt(ARRIVAL.G.x, 0)).toBe('G');
    expect(Math.abs(heightAt(ARRIVAL.G.x, ARRIVAL.G.z))).toBeLessThan(0.4); expect(Math.abs(heightAt(ARRIVAL.F_FROM_G.x, ARRIVAL.F_FROM_G.z))).toBeLessThan(0.4);
    expect(LAND_MUSIC.G.drums).toBe('parade'); expect(stepEvents(0, 'G').kick).toBe(true);
    expect(letters.G.ability?.id).toBe('gravity');
  });
  it('has a flat base with eight domes on the main street, pods off the street, and the ride arrives on flat ground', () => {
    for (let a = 0; a < 6; a++) expect(Math.abs(heightAt(BASE_G.x + Math.cos(a) * 14, BASE_G.z + Math.sin(a) * 14))).toBeLessThan(0.35);
    expect(DOMES.length).toBe(8);
    const pods = podSitesG(); expect(pods.length).toBeGreaterThan(8);
    for (const s of pods) { expect(Math.abs(heightAt(s.x, s.z))).toBeLessThan(5); expect(landAt(s.x, s.z)).toBe('G'); }
    expect(Math.abs(heightAt(PLACES_G.landing.x, PLACES_G.landing.z + 16))).toBeLessThan(0.4);
  });
  it('has nine people, all the letter G, all names start with G; Giselle sells saber, flintlock, carbine, coat and spring_boots', () => {
    const people = loadNpcsG();
    expect(people.length).toBe(9);
    for (const p of people) { expect(p.letter).toBe('G'); expect(p.name.replace('Captain ', '')[0]).toBe('G'); expect(landAt(p.x, p.z)).toBe('G'); if (p.id !== 'gaspard') expect(inSafeZone(p.x, p.z), p.id).toBe(true); }
    const by = (id: string) => people.find((p) => p.id === id)!;
    expect(by('gaston').role).toBe('ruler'); expect(by('giselle').role).toBe('shop');
    expect(nearestTalkable(people, by('gaston').x + 1, by('gaston').z)?.id).toBe('gaston');
    expect(SHOPS.G.weapons).toEqual(['saber', 'flintlock', 'carbine']); expect(SHOPS.G.gear).toEqual(['grenadier_coat', 'spring_boots']);
    expect(weaponInfo('carbine').damage).toBeGreaterThan(weaponInfo('flintlock').damage);
    expect(damageTakenFactor(['grenadier_coat'])).toBeCloseTo(0.65); expect(GEAR.spring_boots.price).toBe(110);
  });
  it('has soldiers, moon bugs, hounds and Napoleon, all in the Land of G, and three extra quests', () => {
    expect(enemyData.napoleon.hp).toBeGreaterThan(enemyData.outlawboss.hp);
    const n = (t: string) => SPAWNS_G.filter(([x]) => x === t).length;
    expect(n('grenadier')).toBeGreaterThanOrEqual(10); expect(n('crow')).toBeGreaterThanOrEqual(4); expect(n('hound')).toBeGreaterThanOrEqual(4);
    for (const [, x, z] of SPAWNS_G) expect(landAt(x, z)).toBe('G');
    expect(SIDE_QUESTS.filter((d) => d.land === 'G').map((d) => d.giver[0])).toEqual(['g', 'g', 'g']);
  });
});

describe('the sailing music', () => {
  it('has its own tune (voyage V): a melody, a bass and waves; not like any land', () => {
    const notes = (l: any) => Array.from({ length: 64 }, (_, i) => stepEvents(i, l).flute).join();
    expect(notes('SEA')).not.toBe(notes('E')); expect(notes('SEA')).not.toBe(notes('P'));
    expect(Array.from({ length: 64 }, (_, i) => stepEvents(i, 'SEA').flute).filter((n) => n !== null).length).toBeGreaterThan(20);
    expect(stepEvents(0, 'SEA').bass).not.toBeNull();
    expect(LAND_MUSIC.SEA.bpm).toBe(92);
  });
});
