import { describe, expect, it } from 'vitest';
import { VoyageQuest, type VoyageHooks } from '../../src/quests/voyageQuest';
import { loadNpcsE, nearestTalkable } from '../../src/npc/npc';
import { PLACES_E, SPAWNS_E, inSafeZone, zoneAt } from '../../src/world/zones';
import { SHOPS, GEAR, damageTakenFactor } from '../../src/shop/shop';
import { weaponInfo } from '../../src/combat/weapons';
import enemyData from '../../src/data/enemies.json';
import { ARRIVAL, GATE_D_WEST, GATE_E, LAND_E_CENTER, LAND_E_LIVE, LAND_LOOK, LAND_WAKE, landAt } from '../../src/world/lands';
import { PIER, PIER_DECK, TOWN_E, clampToWorld, coastE, heightAt } from '../../src/world/terrain';
import { houseSitesE, roadDistanceE, SHIPS } from '../../src/world/placesE';
import { LAND_MUSIC, stepEvents } from '../../src/audio/music';

function make() {
  const log = { coins: 0, letters: [] as string[], captain: 0, sails: 0 };
  const hooks: VoyageHooks = { giveCoins: (n) => { log.coins += n; }, giveLetter: (l) => { log.letters.push(l); }, spawnCaptain: () => { log.captain++; }, sail: () => { log.sails++; }, celebrate: () => {}, cheer: () => {}, message: () => {} };
  return { q: new VoyageQuest(hooks), log };
}

describe('The new world (Land of E quest)', () => {
  it('goes from the queen to the letter E: 20 + 30 + 40 + 100 coins, paid once, and the ships sail once', () => {
    const { q, log } = make();
    q.onTalkEnded('elena'); expect(q.step).toBe(2);
    [0, 1, 2].forEach((i) => q.onSailorFound(i)); expect(q.step).toBe(3); expect(log.coins).toBe(20);
    for (let i = 0; i < 5; i++) q.onEnemyKilled('pirate');
    q.onTalkEnded('esteban'); expect(q.step).toBe(3);                             // the queen first
    q.onTalkEnded('elena'); expect(q.step).toBe(4); expect(log.coins).toBe(50);
    q.onTalkEnded('esteban'); expect(q.step).toBe(5); expect(log.coins).toBe(90); expect(log.sails).toBe(1); expect(log.captain).toBe(1);
    q.onEnemyKilled('piratecaptain'); expect(q.state.captainDead).toBe(true);
    q.onTalkEnded('elena'); expect(q.completed).toBe(false);                      // the chief gives the letter, not the queen
    q.onTalkEnded('elan'); expect(q.completed).toBe(true); expect(log.coins).toBe(190); expect(log.letters).toEqual(['E']);
    q.onTalkEnded('elan'); q.onTalkEnded('esteban'); expect(log.coins).toBe(190); expect(log.sails).toBe(1);
  });
  it('ignores things out of order', () => {
    const { q } = make();
    q.onSailorFound(0); expect(q.state.sailors[0]).toBe(false);
    q.jumpTo(3); q.onEnemyKilled('crab'); expect(q.state.pirates).toBe(0);
    q.onEnemyKilled('piratecaptain'); expect(q.state.captainDead).toBe(false);
    q.jumpTo(2); q.onEnemyKilled('pirate'); expect(q.state.pirates).toBe(0);
  });
  it('has an objective with a place for every step', () => {
    const { q } = make();
    for (let s = 0; s <= 6; s++) { q.jumpTo(s); const o = q.objective(); expect(o.text.length).toBeGreaterThan(5); if (s < 6) expect(o.target).not.toBeNull(); }
  });
});

describe('the Land of E: the world', () => {
  it('lies far to the west of the Land of D, with its own sky, wake-up place, gates and music', () => {
    expect(landAt(LAND_E_CENTER.x, 0)).toBe('E'); expect(landAt(-3700, 0)).toBe('D'); expect(landAt(-3800, 0)).toBe('E');
    expect(LAND_E_LIVE).toBe(true);
    expect(new Set(['A', 'B', 'C', 'D', 'E', 'F', 'Z'].map((l) => (LAND_LOOK as any)[l].fogColor)).size).toBe(7);
    expect(zoneAt(LAND_WAKE.E.x, LAND_WAKE.E.z)?.id).toBe('e_town'); expect(inSafeZone(LAND_WAKE.E.x, LAND_WAKE.E.z)).toBe(true);
    expect(landAt(GATE_D_WEST.x, 0)).toBe('D'); expect(landAt(GATE_E.x, 0)).toBe('E');
    expect(landAt(ARRIVAL.E.x, 0)).toBe('E'); expect(landAt(ARRIVAL.D_FROM_E.x, 0)).toBe('D');
    expect(Math.abs(heightAt(ARRIVAL.E.x, ARRIVAL.E.z))).toBeLessThan(0.4); expect(Math.abs(heightAt(ARRIVAL.D_FROM_E.x, ARRIVAL.D_FROM_E.z))).toBeLessThan(0.4);
    expect(LAND_MUSIC.E.drums).toBe('flamenco'); expect(stepEvents(3, 'E').snare).toBe(true);
  });
  it('has the sea in the south: nobody walks into it, except along the pier, and the pier deck is above the water', () => {
    const [x1, z1] = clampToWorld(TOWN_E.x - 60, TOWN_E.z + 300);
    expect(z1).toBeLessThan(coastE(x1)); expect(heightAt(x1, z1)).toBeGreaterThan(-0.45);
    const [x2, z2] = clampToWorld(PIER.x, PIER.z + 100);
    expect(z2).toBeGreaterThan(PIER.z + PIER.len / 2 - 3); expect(x2).toBe(PIER.x);
    expect(heightAt(PIER.x, PIER.z)).toBeCloseTo(PIER_DECK, 2); expect(heightAt(PIER.x + 12, PIER.z)).toBeLessThan(-1);
  });
  it('has a flat town square, houses off the roads, three ships, and the people are in the safe zone', () => {
    for (let a = 0; a < 6; a++) expect(Math.abs(heightAt(TOWN_E.x + Math.cos(a) * 14, TOWN_E.z + Math.sin(a) * 14))).toBeLessThan(0.35);
    const houses = houseSitesE(); expect(houses.length).toBeGreaterThan(18);
    for (const h of houses) { expect(roadDistanceE(h.x, h.z)).toBeGreaterThanOrEqual(11); expect(Math.abs(heightAt(h.x, h.z))).toBeLessThan(1.0); expect(landAt(h.x, h.z)).toBe('E'); }
    expect(SHIPS.length).toBe(3);
  });
  it('has seventeen people, all the letter E, all names start with E; the king-like roles are there; Eva sells cutlass, harpoon, musket and the coat', () => {
    const people = loadNpcsE();
    expect(people.length).toBe(17);
    for (const p of people) { expect(p.letter).toBe('E'); expect(p.name.replace(/^(Queen|Chief) /, '')[0]).toBe('E'); expect(landAt(p.x, p.z)).toBe('E'); for (let s = 0; s <= 6; s++) expect(p.dialogueFor(s).lines.length).toBeGreaterThan(0); }
    const by = (id: string) => people.find((p) => p.id === id)!;
    expect(by('elena').role).toBe('ruler'); expect(by('eva').role).toBe('shop'); expect(by('esteban').role).toBe('sailor'); expect(by('elan').role).toBe('chief');
    expect(by('eva').dialogueFor(0).shop).toBe(true); expect(by('esteban').dialogueFor(0).lines.join(' ')).toContain('W A S D');
    expect(Math.hypot(by('elena').x - PLACES_E.elena.x, by('elena').z - PLACES_E.elena.z)).toBeLessThan(3);
    expect(nearestTalkable(people, by('elena').x + 1, by('elena').z)?.id).toBe('elena');
    expect(SHOPS.E.weapons).toEqual(['cutlass', 'harpoon', 'musket']); expect(SHOPS.E.gear).toEqual(['explorer_coat', 'ship']);
    expect(weaponInfo('musket').damage).toBeGreaterThan(weaponInfo('crossbow').damage); expect(weaponInfo('musket').swing).toBeGreaterThan(1);
    expect(damageTakenFactor(['explorer_coat'])).toBeCloseTo(0.75); expect(GEAR.explorer_coat.price).toBe(120);
  });
  it('has pirates, crabs and a pirate captain, all in the Land of E', () => {
    expect(enemyData.piratecaptain.hp).toBeGreaterThan(enemyData.banditking.hp);
    const n = (t: string) => SPAWNS_E.filter(([x]) => x === t).length;
    expect(n('pirate')).toBeGreaterThanOrEqual(10); expect(n('crab')).toBeGreaterThanOrEqual(4);
    for (const [, x, z] of SPAWNS_E) { expect(landAt(x, z)).toBe('E'); expect(z).toBeLessThan(coastE(x)); }
  });
});
