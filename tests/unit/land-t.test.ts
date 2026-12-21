import { describe, expect, it } from 'vitest';
import { LAND_T_CENTER, LAND_LOOK, LAND_WAKE, landAt } from '../../src/world/lands';
import { CASTLE_T, YARD_T, GATE_T, MEADOW_T, LAKE_T, LAND_T_RADIUS, PORTAL_T, ROAD_T, TOWN_T, HILL_T, heightT } from '../../src/world/landT';
import { clampToWorld, heightAt } from '../../src/world/terrain';
import { SPAWNS_T, ZONES, inSafeZone, zoneAt } from '../../src/world/zones';
import { SIDE } from '../../src/world/sidePlaces';
import { SIDE_QUESTS } from '../../src/quests/sideQuestDefs';
import { loadAllNpcs, loadNpcsT } from '../../src/npc/npc';
import { enemyLookFor } from '../../src/gfx/outfits';
import { SHOPS, GEAR } from '../../src/shop/shop';
import { weaponInfo } from '../../src/combat/weapons';
import { LAND_MUSIC } from '../../src/audio/music';

const inT = (p: { x: number; z: number }) => landAt(p.x, p.z) === 'T' && Math.hypot(p.x - LAND_T_CENTER.x, p.z - LAND_T_CENTER.z) < LAND_T_RADIUS;

describe('the Land of T (Toy Town)', () => {
  it('sits east of the Land of H with its own look and wake-up spot', () => {
    expect(landAt(LAND_T_CENTER.x, LAND_T_CENTER.z)).toBe('T');
    expect(landAt(3000, 3000)).toBe('H');
    expect(LAND_LOOK.T.name).toBe('Land of T');
    expect(landAt(LAND_WAKE.T.x, LAND_WAKE.T.z)).toBe('T');
    expect(LAND_MUSIC.T).toBeTruthy();
  });
  it('has its places inside the land and walkable', () => {
    for (const p of [TOWN_T, MEADOW_T, LAKE_T, HILL_T, YARD_T, ROAD_T, GATE_T, CASTLE_T, PORTAL_T as any]) { expect(inT(p)).toBe(true); expect(Number.isFinite(heightAt(p.x, p.z))).toBe(true); }
    expect(Math.abs(heightT(TOWN_T.x + 20, TOWN_T.z) - heightT(TOWN_T.x, TOWN_T.z))).toBeLessThan(0.4);
    expect(clampToWorld(LAND_T_CENTER.x + 900, LAND_T_CENTER.z)).not.toEqual([LAND_T_CENTER.x + 900, LAND_T_CENTER.z]);
  });
  it('the village is safe, the gate is not, and every place has a name', () => {
    expect(inSafeZone(TOWN_T.x, TOWN_T.z)).toBe(true);
    expect(inSafeZone(GATE_T.x, GATE_T.z)).toBe(false);
    expect(zoneAt(CASTLE_T.x, CASTLE_T.z)?.id.startsWith('t_')).toBe(true);
    expect(ZONES.filter((z) => z.id.startsWith('t_')).length).toBe(8);
  });
  it('enemies live outside the safe village and on the island', () => {
    expect(SPAWNS_T.length).toBeGreaterThan(8);
    for (const [t, x, z] of SPAWNS_T) { expect(inT({ x, z })).toBe(true); expect(inSafeZone(x, z), t).toBe(false); if (t === 'windupsoldier' || t === 'tincaptain') expect(enemyLookFor(t)?.char).toBe('T'); }
    expect(enemyLookFor('tobor')?.scale).toBeGreaterThan(1.5);
  });
  it('has ten people, all the letter H, all names start with H, one shop', () => {
    const people = loadNpcsT();
    expect(people.length).toBe(10);
    for (const n of people) { expect(n.land).toBe('T'); expect(n.letter).toBe('T'); expect(n.name[0], n.name).toBe('T'); expect(inT(n), n.name).toBe(true); }
    const ids = loadAllNpcs().map((n) => n.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(people.filter((n) => n.role === 'shop').map((n) => n.id)).toEqual(['tara']);
  });
  it("Tara's shop sells her own things", () => {
    expect(SHOPS.T.title).toBe("Tara's shop");
    for (const w of SHOPS.T.weapons) expect(weaponInfo(w as any).price).toBeLessThan(999);
    for (const g of SHOPS.T.gear) expect(GEAR[g].damageTaken).toBeLessThan(1);
  });
  it('quest spots are on the island, on walkable ground, and the quests give weapons', () => {
    const spots = ([] as { x: number; z: number }[]).concat(SIDE.tcogs, SIDE.tteddies, SIDE.tcarriages, SIDE.tducks, SIDE.tkeys, SIDE.tpuzzles, SIDE.tcars, [SIDE.tGate, SIDE.tCastle]);
    for (const p of spots) { expect(inT(p)).toBe(true); expect(heightT(p.x, p.z)).toBeGreaterThan(-2.5); }
    const qs = SIDE_QUESTS.filter((d) => d.land === 'T');
    expect(qs.length).toBe(7);
    for (const d of qs) expect(weaponInfo(d.reward.weapon as any)).toBeTruthy();
  });
});
