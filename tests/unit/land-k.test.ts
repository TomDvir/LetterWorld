import { describe, expect, it } from 'vitest';
import { LAND_K_CENTER, LAND_LOOK, LAND_WAKE, landAt } from '../../src/world/lands';
import { CASTLE_K, FOREST_K, GATE_K, JOUST_K, LAKE_K, LAND_K_RADIUS, PORTAL_K, ROAD_K, TOWN_K, WATCH_K, heightK } from '../../src/world/landK';
import { clampToWorld, heightAt } from '../../src/world/terrain';
import { SPAWNS_K, ZONES, inSafeZone, zoneAt } from '../../src/world/zones';
import { SIDE } from '../../src/world/sidePlaces';
import { SIDE_QUESTS } from '../../src/quests/sideQuestDefs';
import { loadAllNpcs, loadNpcsK } from '../../src/npc/npc';
import { enemyLookFor } from '../../src/gfx/outfits';
import { SHOPS, GEAR } from '../../src/shop/shop';
import { weaponInfo } from '../../src/combat/weapons';
import { LAND_MUSIC } from '../../src/audio/music';

const inK = (p: { x: number; z: number }) => landAt(p.x, p.z) === 'K' && Math.hypot(p.x - LAND_K_CENTER.x, p.z - LAND_K_CENTER.z) < LAND_K_RADIUS;

describe('the Land of K (kingdom of knights)', () => {
  it('sits east of the Land of H with its own look and wake-up spot', () => {
    expect(landAt(LAND_K_CENTER.x, LAND_K_CENTER.z)).toBe('K');
    expect(landAt(3000, 3000)).toBe('H');
    expect(LAND_LOOK.K.name).toBe('Land of K');
    expect(landAt(LAND_WAKE.K.x, LAND_WAKE.K.z)).toBe('K');
    expect(LAND_MUSIC.K).toBeTruthy();
  });
  it('has its places inside the land and walkable', () => {
    for (const p of [TOWN_K, JOUST_K, LAKE_K, WATCH_K, FOREST_K, ROAD_K, GATE_K, CASTLE_K, PORTAL_K as any]) { expect(inK(p)).toBe(true); expect(Number.isFinite(heightAt(p.x, p.z))).toBe(true); }
    expect(Math.abs(heightK(TOWN_K.x + 20, TOWN_K.z) - heightK(TOWN_K.x, TOWN_K.z))).toBeLessThan(0.4);
    expect(clampToWorld(LAND_K_CENTER.x + 900, LAND_K_CENTER.z)).not.toEqual([LAND_K_CENTER.x + 900, LAND_K_CENTER.z]);
  });
  it('the village is safe, the gate is not, and every place has a name', () => {
    expect(inSafeZone(TOWN_K.x, TOWN_K.z)).toBe(true);
    expect(inSafeZone(GATE_K.x, GATE_K.z)).toBe(false);
    expect(zoneAt(CASTLE_K.x, CASTLE_K.z)?.id.startsWith('k_')).toBe(true);
    expect(ZONES.filter((z) => z.id.startsWith('k_')).length).toBe(8);
  });
  it('enemies live outside the safe village and on the island', () => {
    expect(SPAWNS_K.length).toBeGreaterThan(8);
    for (const [t, x, z] of SPAWNS_K) { expect(inK({ x, z })).toBe(true); expect(inSafeZone(x, z), t).toBe(false); if (t === 'footman' || t === 'blackknight') expect(enemyLookFor(t)?.char).toBe('K'); }
    expect(enemyLookFor('kragor')?.scale).toBeGreaterThan(1.5);
  });
  it('has ten people, all the letter H, all names start with H, one shop', () => {
    const people = loadNpcsK();
    expect(people.length).toBe(10);
    for (const n of people) { expect(n.land).toBe('K'); expect(n.letter).toBe('K'); expect(n.name[0], n.name).toBe('K'); expect(inK(n), n.name).toBe(true); }
    const ids = loadAllNpcs().map((n) => n.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(people.filter((n) => n.role === 'shop').map((n) => n.id)).toEqual(['kira']);
  });
  it("Kira's shop sells her own things", () => {
    expect(SHOPS.K.title).toBe("Kira's shop");
    for (const w of SHOPS.K.weapons) expect(weaponInfo(w as any).price).toBeLessThan(999);
    for (const g of SHOPS.K.gear) expect(GEAR[g].damageTaken).toBeLessThan(1);
  });
  it('quest spots are on the island, on walkable ground, and the quests give weapons', () => {
    const spots = ([] as { x: number; z: number }[]).concat(SIDE.kbanners, SIDE.lances, SIDE.ingots, SIDE.rods, SIDE.kbeacons, SIDE.flour, SIDE.sheep, [SIDE.kGate, SIDE.kcastle]);
    for (const p of spots) { expect(inK(p)).toBe(true); expect(heightK(p.x, p.z)).toBeGreaterThan(-1); }
    const qs = SIDE_QUESTS.filter((d) => d.land === 'K');
    expect(qs.length).toBe(7);
    for (const d of qs) expect(weaponInfo(d.reward.weapon as any)).toBeTruthy();
  });
});
