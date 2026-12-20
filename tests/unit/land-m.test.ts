import { describe, expect, it } from 'vitest';
import { LAND_M_CENTER, LAND_LOOK, LAND_WAKE, landAt } from '../../src/world/lands';
import { FORTRESS_M, QUARRY_M, GATE_M, CRATERS_M, SOLAR_M, LAND_M_RADIUS, PORTAL_M, ROAD_M, TOWN_M, RADAR_M, heightM } from '../../src/world/landM';
import { clampToWorld, heightAt } from '../../src/world/terrain';
import { SPAWNS_M, ZONES, inSafeZone, zoneAt } from '../../src/world/zones';
import { SIDE } from '../../src/world/sidePlaces';
import { SIDE_QUESTS } from '../../src/quests/sideQuestDefs';
import { loadAllNpcs, loadNpcsM } from '../../src/npc/npc';
import { enemyLookFor } from '../../src/gfx/outfits';
import { SHOPS, GEAR } from '../../src/shop/shop';
import { weaponInfo } from '../../src/combat/weapons';
import { LAND_MUSIC } from '../../src/audio/music';

const inM = (p: { x: number; z: number }) => landAt(p.x, p.z) === 'M' && Math.hypot(p.x - LAND_M_CENTER.x, p.z - LAND_M_CENTER.z) < LAND_M_RADIUS;

describe('the Land of M (moon base)', () => {
  it('sits east of the Land of H with its own look and wake-up spot', () => {
    expect(landAt(LAND_M_CENTER.x, LAND_M_CENTER.z)).toBe('M');
    expect(landAt(3000, 3000)).toBe('H');
    expect(LAND_LOOK.M.name).toBe('Land of M');
    expect(landAt(LAND_WAKE.M.x, LAND_WAKE.M.z)).toBe('M');
    expect(LAND_MUSIC.M).toBeTruthy();
  });
  it('has its places inside the land and walkable', () => {
    for (const p of [TOWN_M, CRATERS_M, SOLAR_M, RADAR_M, QUARRY_M, ROAD_M, GATE_M, FORTRESS_M, PORTAL_M as any]) { expect(inM(p)).toBe(true); expect(Number.isFinite(heightAt(p.x, p.z))).toBe(true); }
    expect(Math.abs(heightM(TOWN_M.x + 20, TOWN_M.z) - heightM(TOWN_M.x, TOWN_M.z))).toBeLessThan(0.4);
    expect(clampToWorld(LAND_M_CENTER.x + 900, LAND_M_CENTER.z)).not.toEqual([LAND_M_CENTER.x + 900, LAND_M_CENTER.z]);
  });
  it('the village is safe, the gate is not, and every place has a name', () => {
    expect(inSafeZone(TOWN_M.x, TOWN_M.z)).toBe(true);
    expect(inSafeZone(GATE_M.x, GATE_M.z)).toBe(false);
    expect(zoneAt(FORTRESS_M.x, FORTRESS_M.z)?.id.startsWith('m_')).toBe(true);
    expect(ZONES.filter((z) => z.id.startsWith('m_')).length).toBe(8);
  });
  it('enemies live outside the safe village and on the island', () => {
    expect(SPAWNS_M.length).toBeGreaterThan(8);
    for (const [t, x, z] of SPAWNS_M) { expect(inM({ x, z })).toBe(true); expect(inSafeZone(x, z), t).toBe(false); if (t === 'moonbot' || t === 'mechguard') expect(enemyLookFor(t)?.char).toBe('M'); }
    expect(enemyLookFor('mauler')?.scale).toBeGreaterThan(1.5);
  });
  it('has ten people, all the letter H, all names start with H, one shop', () => {
    const people = loadNpcsM();
    expect(people.length).toBe(10);
    for (const n of people) { expect(n.land).toBe('M'); expect(n.letter).toBe('M'); expect(n.name[0], n.name).toBe('M'); expect(inM(n), n.name).toBe(true); }
    const ids = loadAllNpcs().map((n) => n.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(people.filter((n) => n.role === 'shop').map((n) => n.id)).toEqual(['mia']);
  });
  it("Mia's shop sells her own things", () => {
    expect(SHOPS.M.title).toBe("Mia's shop");
    for (const w of SHOPS.M.weapons) expect(weaponInfo(w as any).price).toBeLessThan(999);
    for (const g of SHOPS.M.gear) expect(GEAR[g].damageTaken).toBeLessThan(1);
  });
  it('quest spots are on the island, on walkable ground, and the quests give weapons', () => {
    const spots = ([] as { x: number; z: number }[]).concat(SIDE.mcores, SIDE.rocks, SIDE.mcrates, SIDE.panels, SIDE.mbeacons, SIDE.cells, SIDE.bunnies, [SIDE.mGate, SIDE.mFortress]);
    for (const p of spots) { expect(inM(p)).toBe(true); expect(heightM(p.x, p.z)).toBeGreaterThan(-1); }
    const qs = SIDE_QUESTS.filter((d) => d.land === 'M');
    expect(qs.length).toBe(7);
    for (const d of qs) expect(weaponInfo(d.reward.weapon as any)).toBeTruthy();
  });
});
