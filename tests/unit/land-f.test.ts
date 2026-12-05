import { describe, expect, it } from 'vitest';
import { GoldQuest, type GoldHooks } from '../../src/quests/goldQuest';
import { loadNpcsF, nearestTalkable } from '../../src/npc/npc';
import { PLACES_F, SPAWNS_F, inSafeZone, zoneAt } from '../../src/world/zones';
import { SHOPS, GEAR, damageTakenFactor } from '../../src/shop/shop';
import { weaponInfo } from '../../src/combat/weapons';
import enemyData from '../../src/data/enemies.json';
import { ARRIVAL, GATE_E_WEST, GATE_F, LAND_F_CENTER, LAND_F_LIVE, LAND_WAKE, landAt } from '../../src/world/lands';
import { TOWN_F, heightAt } from '../../src/world/terrain';
import { LOTS, roadDistanceF, shackSitesF } from '../../src/world/placesF';
import { LAND_MUSIC, stepEvents } from '../../src/audio/music';

function make() {
  const log = { coins: 0, letters: [] as string[], boss: 0, rides: 0 };
  const hooks: GoldHooks = { giveCoins: (n) => { log.coins += n; }, giveLetter: (l) => { log.letters.push(l); }, spawnBoss: () => { log.boss++; }, ride: () => { log.rides++; }, celebrate: () => {}, cheer: () => {}, message: () => {} };
  return { q: new GoldQuest(hooks), log };
}

describe('Gold rush (Land of F quest)', () => {
  it('goes from the sheriff to the letter F: 20 + 30 + 40 + 100 coins, paid once, the train rides once', () => {
    const { q, log } = make();
    q.onTalkEnded('flint'); expect(q.step).toBe(2);
    [0, 1, 2].forEach((i) => q.onHorseFound(i)); expect(q.step).toBe(3); expect(log.coins).toBe(20);
    for (let i = 0; i < 5; i++) q.onEnemyKilled('outlaw');
    q.onTalkEnded('finn'); expect(q.step).toBe(3);
    q.onTalkEnded('flint'); expect(q.step).toBe(4); expect(log.coins).toBe(50);
    q.onTalkEnded('finn'); expect(q.step).toBe(5); expect(log.coins).toBe(90); expect(log.rides).toBe(1); expect(log.boss).toBe(1);
    q.onEnemyKilled('outlawboss'); expect(q.state.bossDead).toBe(true);
    q.onTalkEnded('flint'); expect(q.completed).toBe(true); expect(log.coins).toBe(190); expect(log.letters).toEqual(['F']);
    q.onTalkEnded('flint'); q.onTalkEnded('finn'); expect(log.coins).toBe(190); expect(log.rides).toBe(1);
  });
  it('ignores things out of order and has an objective with a place at every step', () => {
    const { q } = make();
    q.onHorseFound(0); expect(q.state.horses[0]).toBe(false);
    q.jumpTo(3); q.onEnemyKilled('snake'); expect(q.state.outlaws).toBe(0); q.onEnemyKilled('outlawboss'); expect(q.state.bossDead).toBe(false);
    for (let s = 0; s <= 6; s++) { q.jumpTo(s); const o = q.objective(); expect(o.text.length).toBeGreaterThan(5); if (s < 6) expect(o.target).not.toBeNull(); }
  });
});

describe('the Land of F: the world', () => {
  it('lies far to the west of the Land of E, with its own sky, music, wake-up place and gates', () => {
    expect(landAt(LAND_F_CENTER.x, 0)).toBe('F'); expect(landAt(-5200, 0)).toBe('E'); expect(landAt(-5300, 0)).toBe('F'); expect(LAND_F_LIVE).toBe(true);
    expect(zoneAt(LAND_WAKE.F.x, LAND_WAKE.F.z)?.id).toBe('f_town'); expect(inSafeZone(LAND_WAKE.F.x, LAND_WAKE.F.z)).toBe(true);
    expect(landAt(GATE_E_WEST.x, 0)).toBe('E'); expect(landAt(GATE_F.x, 0)).toBe('F'); expect(landAt(ARRIVAL.F.x, 0)).toBe('F');
    expect(Math.abs(heightAt(ARRIVAL.F.x, ARRIVAL.F.z))).toBeLessThan(0.4); expect(Math.abs(heightAt(ARRIVAL.E_FROM_F.x, ARRIVAL.E_FROM_F.z))).toBeLessThan(0.4);
    expect(LAND_MUSIC.F.drums).toBe('gallop'); expect(stepEvents(0, 'F').tom).toBe('low');
  });
  it('has a flat town with eight buildings on the main street, shacks off the roads, and the ride arrives on flat ground', () => {
    for (let a = 0; a < 6; a++) expect(Math.abs(heightAt(TOWN_F.x + Math.cos(a) * 14, TOWN_F.z + Math.sin(a) * 14))).toBeLessThan(0.35);
    expect(LOTS.length).toBe(8);
    const shacks = shackSitesF(); expect(shacks.length).toBeGreaterThan(10);
    for (const s of shacks) { expect(roadDistanceF(s.x, s.z)).toBeGreaterThanOrEqual(12); expect(Math.abs(heightAt(s.x, s.z))).toBeLessThan(1.5); expect(landAt(s.x, s.z)).toBe('F'); }
    expect(Math.abs(heightAt(PLACES_F.gulch.x, PLACES_F.gulch.z + 16))).toBeLessThan(0.4);
  });
  it('has nine people, all the letter F, all names start with F; Fiona sells knife, revolver, rifle and the poncho', () => {
    const people = loadNpcsF().filter((n) => !['fay', 'floyd', 'flora'].includes(n.id) || true);
    expect(people.length).toBe(9);
    for (const p of people) { expect(p.letter).toBe('F'); expect(p.name.replace('Sheriff ', '')[0]).toBe('F'); expect(landAt(p.x, p.z)).toBe('F'); if (p.id !== 'finn') expect(inSafeZone(p.x, p.z), p.id).toBe(true); for (let s = 0; s <= 6; s++) expect(p.dialogueFor(s).lines.length).toBeGreaterThan(0); }
    const by = (id: string) => people.find((p) => p.id === id)!;
    expect(by('flint').role).toBe('ruler'); expect(by('fiona').role).toBe('shop'); expect(by('finn').dialogueFor(0).lines.join(' ')).toContain('W A S D');
    expect(nearestTalkable(people, by('flint').x + 1, by('flint').z)?.id).toBe('flint');
    expect(SHOPS.F.weapons).toEqual(['bowie_knife', 'revolver', 'rifle']); expect(SHOPS.F.gear).toEqual(['cowboy_poncho', 'horse']);
    expect(weaponInfo('rifle').damage).toBeGreaterThan(weaponInfo('revolver').damage); expect(weaponInfo('revolver').swing).toBeLessThan(weaponInfo('rifle').swing);
    expect(damageTakenFactor(['cowboy_poncho'])).toBeCloseTo(0.75); expect(GEAR.cowboy_poncho.price).toBe(120);
  });
  it('has outlaws, snakes, coyotes and Big Fargo, all in the Land of F', () => {
    expect(enemyData.outlawboss.hp).toBeGreaterThan(enemyData.piratecaptain.hp);
    const n = (t: string) => SPAWNS_F.filter(([x]) => x === t).length;
    expect(n('outlaw')).toBeGreaterThanOrEqual(10); expect(n('snake')).toBeGreaterThanOrEqual(4); expect(n('coyote')).toBeGreaterThanOrEqual(4);
    for (const [, x, z] of SPAWNS_F) expect(landAt(x, z)).toBe('F');
  });
});
