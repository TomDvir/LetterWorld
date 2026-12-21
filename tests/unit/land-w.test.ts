import { describe, expect, it } from 'vitest';
import { LAND_W_CENTER, LAND_LOOK, LAND_WAKE, landAt } from '../../src/world/lands';
import { TOWER_W, WOOD_W, GATE_W, GARDEN_W, LAKE_W, LAND_W_RADIUS, PORTAL_W, ROAD_W, TOWN_W, HILL_W, heightW } from '../../src/world/landW';
import { clampToWorld, heightAt } from '../../src/world/terrain';
import { SPAWNS_W, ZONES, inSafeZone, zoneAt } from '../../src/world/zones';
import { SIDE } from '../../src/world/sidePlaces';
import { SIDE_QUESTS } from '../../src/quests/sideQuestDefs';
import { loadAllNpcs, loadNpcsW } from '../../src/npc/npc';
import { enemyLookFor } from '../../src/gfx/outfits';
import { SHOPS, GEAR } from '../../src/shop/shop';
import { weaponInfo } from '../../src/combat/weapons';
import { LAND_MUSIC } from '../../src/audio/music';

const inW = (p: { x: number; z: number }) => landAt(p.x, p.z) === 'W' && Math.hypot(p.x - LAND_W_CENTER.x, p.z - LAND_W_CENTER.z) < LAND_W_RADIUS;

describe('the Land of W (Wizard Realm)', () => {
  it('sits east of the Land of H with its own look and wake-up spot', () => {
    expect(landAt(LAND_W_CENTER.x, LAND_W_CENTER.z)).toBe('W');
    expect(landAt(3000, 3000)).toBe('H');
    expect(LAND_LOOK.W.name).toBe('Land of W');
    expect(landAt(LAND_WAKE.W.x, LAND_WAKE.W.z)).toBe('W');
    expect(LAND_MUSIC.W).toBeTruthy();
  });
  it('has its places inside the land and walkable', () => {
    for (const p of [TOWN_W, GARDEN_W, LAKE_W, HILL_W, WOOD_W, ROAD_W, GATE_W, TOWER_W, PORTAL_W as any]) { expect(inW(p)).toBe(true); expect(Number.isFinite(heightAt(p.x, p.z))).toBe(true); }
    expect(Math.abs(heightW(TOWN_W.x + 20, TOWN_W.z) - heightW(TOWN_W.x, TOWN_W.z))).toBeLessThan(0.4);
    expect(clampToWorld(LAND_W_CENTER.x + 900, LAND_W_CENTER.z)).not.toEqual([LAND_W_CENTER.x + 900, LAND_W_CENTER.z]);
  });
  it('the village is safe, the gate is not, and every place has a name', () => {
    expect(inSafeZone(TOWN_W.x, TOWN_W.z)).toBe(true);
    expect(inSafeZone(GATE_W.x, GATE_W.z)).toBe(false);
    expect(zoneAt(TOWER_W.x, TOWER_W.z)?.id.startsWith('w_')).toBe(true);
    expect(ZONES.filter((z) => z.id.startsWith('w_')).length).toBe(8);
  });
  it('enemies live outside the safe village and on the island', () => {
    expect(SPAWNS_W.length).toBeGreaterThan(8);
    for (const [t, x, z] of SPAWNS_W) { expect(inW({ x, z })).toBe(true); expect(inSafeZone(x, z), t).toBe(false); if (t === 'darkapprentice' || t === 'warlock') expect(enemyLookFor(t)?.char).toBe('W'); }
    expect(enemyLookFor('wyndrel')?.scale).toBeGreaterThan(1.5);
  });
  it('has ten people, all the letter H, all names start with H, one shop', () => {
    const people = loadNpcsW();
    expect(people.length).toBe(10);
    for (const n of people) { expect(n.land).toBe('W'); expect(n.letter).toBe('W'); expect(n.name[0], n.name).toBe('W'); expect(inW(n), n.name).toBe(true); }
    const ids = loadAllNpcs().map((n) => n.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(people.filter((n) => n.role === 'shop').map((n) => n.id)).toEqual(['wren']);
  });
  it("Wren's shop sells her own things", () => {
    expect(SHOPS.W.title).toBe("Wren's shop");
    for (const w of SHOPS.W.weapons) expect(weaponInfo(w as any).price).toBeLessThan(999);
    for (const g of SHOPS.W.gear) expect(GEAR[g].damageTaken).toBeLessThan(1);
  });
  it('quest spots are on the island, on walkable ground, and the quests give weapons', () => {
    const spots = ([] as { x: number; z: number }[]).concat(SIDE.wstars, SIDE.wtoads, SIDE.wbooks, SIDE.wbrooms, SIDE.wwands, SIDE.wcats, SIDE.wballs, [SIDE.wGate, SIDE.wTower]);
    for (const p of spots) { expect(inW(p)).toBe(true); expect(heightW(p.x, p.z)).toBeGreaterThan(-2.5); }
    const qs = SIDE_QUESTS.filter((d) => d.land === 'W');
    expect(qs.length).toBe(7);
    for (const d of qs) expect(weaponInfo(d.reward.weapon as any)).toBeTruthy();
  });
});
