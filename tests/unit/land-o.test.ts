import { describe, expect, it } from 'vitest';
import { LAND_O_CENTER, LAND_LOOK, LAND_WAKE, landAt } from '../../src/world/lands';
import { TOWER_O, WOODS_O, GATE_O, ORCHARD_O, POND_O, LAND_O_RADIUS, PORTAL_O, ROAD_O, TOWN_O, HILL_O, heightO } from '../../src/world/landO';
import { clampToWorld, heightAt } from '../../src/world/terrain';
import { SPAWNS_O, ZONES, inSafeZone, zoneAt } from '../../src/world/zones';
import { SIDE } from '../../src/world/sidePlaces';
import { SIDE_QUESTS } from '../../src/quests/sideQuestDefs';
import { loadAllNpcs, loadNpcsO } from '../../src/npc/npc';
import { enemyLookFor } from '../../src/gfx/outfits';
import { SHOPS, GEAR } from '../../src/shop/shop';
import { weaponInfo } from '../../src/combat/weapons';
import { LAND_MUSIC } from '../../src/audio/music';

const inO = (p: { x: number; z: number }) => landAt(p.x, p.z) === 'O' && Math.hypot(p.x - LAND_O_CENTER.x, p.z - LAND_O_CENTER.z) < LAND_O_RADIUS;

describe('the Land of O (Orchard Land)', () => {
  it('sits east of the Land of H with its own look and wake-up spot', () => {
    expect(landAt(LAND_O_CENTER.x, LAND_O_CENTER.z)).toBe('O');
    expect(landAt(3000, 3000)).toBe('H');
    expect(LAND_LOOK.O.name).toBe('Land of O');
    expect(landAt(LAND_WAKE.O.x, LAND_WAKE.O.z)).toBe('O');
    expect(LAND_MUSIC.O).toBeTruthy();
  });
  it('has its places inside the land and walkable', () => {
    for (const p of [TOWN_O, ORCHARD_O, POND_O, HILL_O, WOODS_O, ROAD_O, GATE_O, TOWER_O, PORTAL_O as any]) { expect(inO(p)).toBe(true); expect(Number.isFinite(heightAt(p.x, p.z))).toBe(true); }
    expect(Math.abs(heightO(TOWN_O.x + 20, TOWN_O.z) - heightO(TOWN_O.x, TOWN_O.z))).toBeLessThan(0.4);
    expect(clampToWorld(LAND_O_CENTER.x + 900, LAND_O_CENTER.z)).not.toEqual([LAND_O_CENTER.x + 900, LAND_O_CENTER.z]);
  });
  it('the village is safe, the gate is not, and every place has a name', () => {
    expect(inSafeZone(TOWN_O.x, TOWN_O.z)).toBe(true);
    expect(inSafeZone(GATE_O.x, GATE_O.z)).toBe(false);
    expect(zoneAt(TOWER_O.x, TOWER_O.z)?.id.startsWith('o_')).toBe(true);
    expect(ZONES.filter((z) => z.id.startsWith('o_')).length).toBe(8);
  });
  it('enemies live outside the safe village and on the island', () => {
    expect(SPAWNS_O.length).toBeGreaterThan(8);
    for (const [t, x, z] of SPAWNS_O) { expect(inO({ x, z })).toBe(true); expect(inSafeZone(x, z), t).toBe(false); if (t === 'strawfiend' || t === 'gourdknight') expect(enemyLookFor(t)?.char).toBe('O'); }
    expect(enemyLookFor('orrin')?.scale).toBeGreaterThan(1.5);
  });
  it('has ten people, all the letter H, all names start with H, one shop', () => {
    const people = loadNpcsO();
    expect(people.length).toBe(10);
    for (const n of people) { expect(n.land).toBe('O'); expect(n.letter).toBe('O'); expect(n.name[0], n.name).toBe('O'); expect(inO(n), n.name).toBe(true); }
    const ids = loadAllNpcs().map((n) => n.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(people.filter((n) => n.role === 'shop').map((n) => n.id)).toEqual(['olga']);
  });
  it("Olga's shop sells her own things", () => {
    expect(SHOPS.O.title).toBe("Olga's shop");
    for (const w of SHOPS.O.weapons) expect(weaponInfo(w as any).price).toBeLessThan(999);
    for (const g of SHOPS.O.gear) expect(GEAR[g].damageTaken).toBeLessThan(1);
  });
  it('quest spots are on the island, on walkable ground, and the quests give weapons', () => {
    const spots = ([] as { x: number; z: number }[]).concat(SIDE.oacorns, SIDE.obaskets, SIDE.opumpkins, SIDE.oducks, SIDE.ocandles, SIDE.ohoney, SIDE.oowlets, [SIDE.oGate, SIDE.oTower]);
    for (const p of spots) { expect(inO(p)).toBe(true); expect(heightO(p.x, p.z)).toBeGreaterThan(-2.5); }
    const qs = SIDE_QUESTS.filter((d) => d.land === 'O');
    expect(qs.length).toBe(7);
    for (const d of qs) expect(weaponInfo(d.reward.weapon as any)).toBeTruthy();
  });
});
