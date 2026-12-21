import { describe, expect, it } from 'vitest';
import { LAND_X_CENTER, LAND_LOOK, LAND_WAKE, landAt } from '../../src/world/lands';
import { SHIP_X, CRASH_X, GATE_X, FIELD_X, LAKE_X, LAND_X_RADIUS, PORTAL_X, ROAD_X, TOWN_X, HILL_X, heightX } from '../../src/world/landX';
import { clampToWorld, heightAt } from '../../src/world/terrain';
import { SPAWNS_X, ZONES, inSafeZone, zoneAt } from '../../src/world/zones';
import { SIDE } from '../../src/world/sidePlaces';
import { SIDE_QUESTS } from '../../src/quests/sideQuestDefs';
import { loadAllNpcs, loadNpcsX } from '../../src/npc/npc';
import { enemyLookFor } from '../../src/gfx/outfits';
import { SHOPS, GEAR } from '../../src/shop/shop';
import { weaponInfo } from '../../src/combat/weapons';
import { LAND_MUSIC } from '../../src/audio/music';

const inX = (p: { x: number; z: number }) => landAt(p.x, p.z) === 'X' && Math.hypot(p.x - LAND_X_CENTER.x, p.z - LAND_X_CENTER.z) < LAND_X_RADIUS;

describe('the Land of X (Area X)', () => {
  it('sits east of the Land of H with its own look and wake-up spot', () => {
    expect(landAt(LAND_X_CENTER.x, LAND_X_CENTER.z)).toBe('X');
    expect(landAt(3000, 3000)).toBe('H');
    expect(LAND_LOOK.X.name).toBe('Land of X');
    expect(landAt(LAND_WAKE.X.x, LAND_WAKE.X.z)).toBe('X');
    expect(LAND_MUSIC.X).toBeTruthy();
  });
  it('has its places inside the land and walkable', () => {
    for (const p of [TOWN_X, FIELD_X, LAKE_X, HILL_X, CRASH_X, ROAD_X, GATE_X, SHIP_X, PORTAL_X as any]) { expect(inX(p)).toBe(true); expect(Number.isFinite(heightAt(p.x, p.z))).toBe(true); }
    expect(Math.abs(heightX(TOWN_X.x + 20, TOWN_X.z) - heightX(TOWN_X.x, TOWN_X.z))).toBeLessThan(0.4);
    expect(clampToWorld(LAND_X_CENTER.x + 900, LAND_X_CENTER.z)).not.toEqual([LAND_X_CENTER.x + 900, LAND_X_CENTER.z]);
  });
  it('the village is safe, the gate is not, and every place has a name', () => {
    expect(inSafeZone(TOWN_X.x, TOWN_X.z)).toBe(true);
    expect(inSafeZone(GATE_X.x, GATE_X.z)).toBe(false);
    expect(zoneAt(SHIP_X.x, SHIP_X.z)?.id.startsWith('x_')).toBe(true);
    expect(ZONES.filter((z) => z.id.startsWith('x_')).length).toBe(8);
  });
  it('enemies live outside the safe village and on the island', () => {
    expect(SPAWNS_X.length).toBeGreaterThan(8);
    for (const [t, x, z] of SPAWNS_X) { expect(inX({ x, z })).toBe(true); expect(inSafeZone(x, z), t).toBe(false); if (t === 'xenodrone' || t === 'xenoguard') expect(enemyLookFor(t)?.char).toBe('X'); }
    expect(enemyLookFor('xarg')?.scale).toBeGreaterThan(1.5);
  });
  it('has ten people, all the letter H, all names start with H, one shop', () => {
    const people = loadNpcsX();
    expect(people.length).toBe(10);
    for (const n of people) { expect(n.land).toBe('X'); expect(n.letter).toBe('X'); expect(n.name[0], n.name).toBe('X'); expect(inX(n), n.name).toBe(true); }
    const ids = loadAllNpcs().map((n) => n.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(people.filter((n) => n.role === 'shop').map((n) => n.id)).toEqual(['xavi']);
  });
  it("Xavi's shop sells her own things", () => {
    expect(SHOPS.X.title).toBe("Xavi's shop");
    for (const w of SHOPS.X.weapons) expect(weaponInfo(w as any).price).toBeLessThan(999);
    for (const g of SHOPS.X.gear) expect(GEAR[g].damageTaken).toBeLessThan(1);
  });
  it('quest spots are on the island, on walkable ground, and the quests give weapons', () => {
    const spots = ([] as { x: number; z: number }[]).concat(SIDE.xcores, SIDE.xcrystals, SIDE.xpods, SIDE.xprobes, SIDE.xgadgets, SIDE.xslimes, SIDE.xsamples, [SIDE.xGate, SIDE.xShip]);
    for (const p of spots) { expect(inX(p)).toBe(true); expect(heightX(p.x, p.z)).toBeGreaterThan(-2.5); }
    const qs = SIDE_QUESTS.filter((d) => d.land === 'X');
    expect(qs.length).toBe(7);
    for (const d of qs) expect(weaponInfo(d.reward.weapon as any)).toBeTruthy();
  });
});
