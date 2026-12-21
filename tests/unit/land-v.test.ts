import { describe, expect, it } from 'vitest';
import { LAND_V_CENTER, LAND_LOOK, LAND_WAKE, landAt } from '../../src/world/lands';
import { HALL_V, FOREST_V, GATE_V, FARM_V, FJORD_V, LAND_V_RADIUS, PORTAL_V, ROAD_V, TOWN_V, HILL_V, heightV } from '../../src/world/landV';
import { clampToWorld, heightAt } from '../../src/world/terrain';
import { SPAWNS_V, ZONES, inSafeZone, zoneAt } from '../../src/world/zones';
import { SIDE } from '../../src/world/sidePlaces';
import { SIDE_QUESTS } from '../../src/quests/sideQuestDefs';
import { loadAllNpcs, loadNpcsV } from '../../src/npc/npc';
import { enemyLookFor } from '../../src/gfx/outfits';
import { SHOPS, GEAR } from '../../src/shop/shop';
import { weaponInfo } from '../../src/combat/weapons';
import { LAND_MUSIC } from '../../src/audio/music';

const inV = (p: { x: number; z: number }) => landAt(p.x, p.z) === 'V' && Math.hypot(p.x - LAND_V_CENTER.x, p.z - LAND_V_CENTER.z) < LAND_V_RADIUS;

describe('the Land of V (Viking North)', () => {
  it('sits east of the Land of H with its own look and wake-up spot', () => {
    expect(landAt(LAND_V_CENTER.x, LAND_V_CENTER.z)).toBe('V');
    expect(landAt(3000, 3000)).toBe('H');
    expect(LAND_LOOK.V.name).toBe('Land of V');
    expect(landAt(LAND_WAKE.V.x, LAND_WAKE.V.z)).toBe('V');
    expect(LAND_MUSIC.V).toBeTruthy();
  });
  it('has its places inside the land and walkable', () => {
    for (const p of [TOWN_V, FARM_V, FJORD_V, HILL_V, FOREST_V, ROAD_V, GATE_V, HALL_V, PORTAL_V as any]) { expect(inV(p)).toBe(true); expect(Number.isFinite(heightAt(p.x, p.z))).toBe(true); }
    expect(Math.abs(heightV(TOWN_V.x + 20, TOWN_V.z) - heightV(TOWN_V.x, TOWN_V.z))).toBeLessThan(0.4);
    expect(clampToWorld(LAND_V_CENTER.x + 900, LAND_V_CENTER.z)).not.toEqual([LAND_V_CENTER.x + 900, LAND_V_CENTER.z]);
  });
  it('the village is safe, the gate is not, and every place has a name', () => {
    expect(inSafeZone(TOWN_V.x, TOWN_V.z)).toBe(true);
    expect(inSafeZone(GATE_V.x, GATE_V.z)).toBe(false);
    expect(zoneAt(HALL_V.x, HALL_V.z)?.id.startsWith('v_')).toBe(true);
    expect(ZONES.filter((z) => z.id.startsWith('v_')).length).toBe(8);
  });
  it('enemies live outside the safe village and on the island', () => {
    expect(SPAWNS_V.length).toBeGreaterThan(8);
    for (const [t, x, z] of SPAWNS_V) { expect(inV({ x, z })).toBe(true); expect(inSafeZone(x, z), t).toBe(false); if (t === 'vikingraider' || t === 'berserker') expect(enemyLookFor(t)?.char).toBe('V'); }
    expect(enemyLookFor('valdor')?.scale).toBeGreaterThan(1.5);
  });
  it('has ten people, all the letter H, all names start with H, one shop', () => {
    const people = loadNpcsV();
    expect(people.length).toBe(10);
    for (const n of people) { expect(n.land).toBe('V'); expect(n.letter).toBe('V'); expect(n.name[0], n.name).toBe('V'); expect(inV(n), n.name).toBe(true); }
    const ids = loadAllNpcs().map((n) => n.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(people.filter((n) => n.role === 'shop').map((n) => n.id)).toEqual(['vida']);
  });
  it("Vida's shop sells her own things", () => {
    expect(SHOPS.V.title).toBe("Vida's shop");
    for (const w of SHOPS.V.weapons) expect(weaponInfo(w as any).price).toBeLessThan(999);
    for (const g of SHOPS.V.gear) expect(GEAR[g].damageTaken).toBeLessThan(1);
  });
  it('quest spots are on the island, on walkable ground, and the quests give weapons', () => {
    const spots = ([] as { x: number; z: number }[]).concat(SIDE.vrunes, SIDE.vsheep, SIDE.vhorns, SIDE.vboats, SIDE.vshields, SIDE.vamber, SIDE.vravens, [SIDE.vGate, SIDE.vHall]);
    for (const p of spots) { expect(inV(p)).toBe(true); expect(heightV(p.x, p.z)).toBeGreaterThan(-2.5); }
    const qs = SIDE_QUESTS.filter((d) => d.land === 'V');
    expect(qs.length).toBe(7);
    for (const d of qs) expect(weaponInfo(d.reward.weapon as any)).toBeTruthy();
  });
});
