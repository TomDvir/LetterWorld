import { describe, expect, it } from 'vitest';
import { LAND_U_CENTER, LAND_LOOK, LAND_WAKE, landAt } from '../../src/world/lands';
import { HOLD_U, QUARRY_U, GATE_U, CAVERN_U, LAKE_U, LAND_U_RADIUS, PORTAL_U, ROAD_U, TOWN_U, RIDGE_U, heightU } from '../../src/world/landU';
import { clampToWorld, heightAt } from '../../src/world/terrain';
import { SPAWNS_U, ZONES, inSafeZone, zoneAt } from '../../src/world/zones';
import { SIDE } from '../../src/world/sidePlaces';
import { SIDE_QUESTS } from '../../src/quests/sideQuestDefs';
import { loadAllNpcs, loadNpcsU } from '../../src/npc/npc';
import { enemyLookFor } from '../../src/gfx/outfits';
import { SHOPS, GEAR } from '../../src/shop/shop';
import { weaponInfo } from '../../src/combat/weapons';
import { LAND_MUSIC } from '../../src/audio/music';

const inU = (p: { x: number; z: number }) => landAt(p.x, p.z) === 'U' && Math.hypot(p.x - LAND_U_CENTER.x, p.z - LAND_U_CENTER.z) < LAND_U_RADIUS;

describe('the Land of U (Underground Mines)', () => {
  it('sits east of the Land of H with its own look and wake-up spot', () => {
    expect(landAt(LAND_U_CENTER.x, LAND_U_CENTER.z)).toBe('U');
    expect(landAt(3000, 3000)).toBe('H');
    expect(LAND_LOOK.U.name).toBe('Land of U');
    expect(landAt(LAND_WAKE.U.x, LAND_WAKE.U.z)).toBe('U');
    expect(LAND_MUSIC.U).toBeTruthy();
  });
  it('has its places inside the land and walkable', () => {
    for (const p of [TOWN_U, CAVERN_U, LAKE_U, RIDGE_U, QUARRY_U, ROAD_U, GATE_U, HOLD_U, PORTAL_U as any]) { expect(inU(p)).toBe(true); expect(Number.isFinite(heightAt(p.x, p.z))).toBe(true); }
    expect(Math.abs(heightU(TOWN_U.x + 20, TOWN_U.z) - heightU(TOWN_U.x, TOWN_U.z))).toBeLessThan(0.4);
    expect(clampToWorld(LAND_U_CENTER.x + 900, LAND_U_CENTER.z)).not.toEqual([LAND_U_CENTER.x + 900, LAND_U_CENTER.z]);
  });
  it('the village is safe, the gate is not, and every place has a name', () => {
    expect(inSafeZone(TOWN_U.x, TOWN_U.z)).toBe(true);
    expect(inSafeZone(GATE_U.x, GATE_U.z)).toBe(false);
    expect(zoneAt(HOLD_U.x, HOLD_U.z)?.id.startsWith('u_')).toBe(true);
    expect(ZONES.filter((z) => z.id.startsWith('u_')).length).toBe(8);
  });
  it('enemies live outside the safe village and on the island', () => {
    expect(SPAWNS_U.length).toBeGreaterThan(8);
    for (const [t, x, z] of SPAWNS_U) { expect(inU({ x, z })).toBe(true); expect(inSafeZone(x, z), t).toBe(false); if (t === 'tunnelgoblin' || t === 'rockgolem') expect(enemyLookFor(t)?.char).toBe('U'); }
    expect(enemyLookFor('ulgor')?.scale).toBeGreaterThan(1.5);
  });
  it('has ten people, all the letter H, all names start with H, one shop', () => {
    const people = loadNpcsU();
    expect(people.length).toBe(10);
    for (const n of people) { expect(n.land).toBe('U'); expect(n.letter).toBe('U'); expect(n.name[0], n.name).toBe('U'); expect(inU(n), n.name).toBe(true); }
    const ids = loadAllNpcs().map((n) => n.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(people.filter((n) => n.role === 'shop').map((n) => n.id)).toEqual(['uma']);
  });
  it("Uma's shop sells her own things", () => {
    expect(SHOPS.U.title).toBe("Uma's shop");
    for (const w of SHOPS.U.weapons) expect(weaponInfo(w as any).price).toBeLessThan(999);
    for (const g of SHOPS.U.gear) expect(GEAR[g].damageTaken).toBeLessThan(1);
  });
  it('quest spots are on the island, on walkable ground, and the quests give weapons', () => {
    const spots = ([] as { x: number; z: number }[]).concat(SIDE.ucrystals, SIDE.urubies, SIDE.ulanterns, SIDE.ucarts, SIDE.upicks, SIDE.umushrooms, SIDE.unuggets, [SIDE.uGate, SIDE.uHold]);
    for (const p of spots) { expect(inU(p)).toBe(true); expect(heightU(p.x, p.z)).toBeGreaterThan(-2.5); }
    const qs = SIDE_QUESTS.filter((d) => d.land === 'U');
    expect(qs.length).toBe(7);
    for (const d of qs) expect(weaponInfo(d.reward.weapon as any)).toBeTruthy();
  });
});
