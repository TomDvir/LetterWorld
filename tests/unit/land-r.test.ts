import { describe, expect, it } from 'vitest';
import { LAND_R_CENTER, LAND_LOOK, LAND_WAKE, landAt } from '../../src/world/lands';
import { FORT_R, RUINS_R, GATE_R, FERN_R, RIVER_R, LAND_R_RADIUS, PORTAL_R, ROAD_R, TOWN_R, FALLS_R, heightR } from '../../src/world/landR';
import { clampToWorld, heightAt } from '../../src/world/terrain';
import { SPAWNS_R, ZONES, inSafeZone, zoneAt } from '../../src/world/zones';
import { SIDE } from '../../src/world/sidePlaces';
import { SIDE_QUESTS } from '../../src/quests/sideQuestDefs';
import { loadAllNpcs, loadNpcsR } from '../../src/npc/npc';
import { enemyLookFor } from '../../src/gfx/outfits';
import { SHOPS, GEAR } from '../../src/shop/shop';
import { weaponInfo } from '../../src/combat/weapons';
import { LAND_MUSIC } from '../../src/audio/music';

const inR = (p: { x: number; z: number }) => landAt(p.x, p.z) === 'R' && Math.hypot(p.x - LAND_R_CENTER.x, p.z - LAND_R_CENTER.z) < LAND_R_RADIUS;

describe('the Land of R (Rainforest)', () => {
  it('sits east of the Land of H with its own look and wake-up spot', () => {
    expect(landAt(LAND_R_CENTER.x, LAND_R_CENTER.z)).toBe('R');
    expect(landAt(3000, 3000)).toBe('H');
    expect(LAND_LOOK.R.name).toBe('Land of R');
    expect(landAt(LAND_WAKE.R.x, LAND_WAKE.R.z)).toBe('R');
    expect(LAND_MUSIC.R).toBeTruthy();
  });
  it('has its places inside the land and walkable', () => {
    for (const p of [TOWN_R, FERN_R, RIVER_R, FALLS_R, RUINS_R, ROAD_R, GATE_R, FORT_R, PORTAL_R as any]) { expect(inR(p)).toBe(true); expect(Number.isFinite(heightAt(p.x, p.z))).toBe(true); }
    expect(Math.abs(heightR(TOWN_R.x + 20, TOWN_R.z) - heightR(TOWN_R.x, TOWN_R.z))).toBeLessThan(0.4);
    expect(clampToWorld(LAND_R_CENTER.x + 900, LAND_R_CENTER.z)).not.toEqual([LAND_R_CENTER.x + 900, LAND_R_CENTER.z]);
  });
  it('the village is safe, the gate is not, and every place has a name', () => {
    expect(inSafeZone(TOWN_R.x, TOWN_R.z)).toBe(true);
    expect(inSafeZone(GATE_R.x, GATE_R.z)).toBe(false);
    expect(zoneAt(FORT_R.x, FORT_R.z)?.id.startsWith('r_')).toBe(true);
    expect(ZONES.filter((z) => z.id.startsWith('r_')).length).toBe(8);
  });
  it('enemies live outside the safe village and on the island', () => {
    expect(SPAWNS_R.length).toBeGreaterThan(8);
    for (const [t, x, z] of SPAWNS_R) { expect(inR({ x, z })).toBe(true); expect(inSafeZone(x, z), t).toBe(false); if (t === 'vinecreeper' || t === 'junglestalker') expect(enemyLookFor(t)?.char).toBe('R'); }
    expect(enemyLookFor('rokko')?.scale).toBeGreaterThan(1.5);
  });
  it('has ten people, all the letter H, all names start with H, one shop', () => {
    const people = loadNpcsR();
    expect(people.length).toBe(10);
    for (const n of people) { expect(n.land).toBe('R'); expect(n.letter).toBe('R'); expect(n.name[0], n.name).toBe('R'); expect(inR(n), n.name).toBe(true); }
    const ids = loadAllNpcs().map((n) => n.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(people.filter((n) => n.role === 'shop').map((n) => n.id)).toEqual(['rita']);
  });
  it("Rita's shop sells her own things", () => {
    expect(SHOPS.R.title).toBe("Rita's shop");
    for (const w of SHOPS.R.weapons) expect(weaponInfo(w as any).price).toBeLessThan(999);
    for (const g of SHOPS.R.gear) expect(GEAR[g].damageTaken).toBeLessThan(1);
  });
  it('quest spots are on the island, on walkable ground, and the quests give weapons', () => {
    const spots = ([] as { x: number; z: number }[]).concat(SIDE.ridols, SIDE.rbaskets, SIDE.rorchids, SIDE.rpaddles, SIDE.rcrystals, SIDE.rfrogs, SIDE.rmonkeys, [SIDE.rGate, SIDE.rFortress]);
    for (const p of spots) { expect(inR(p)).toBe(true); expect(heightR(p.x, p.z)).toBeGreaterThan(-2.5); }
    const qs = SIDE_QUESTS.filter((d) => d.land === 'R');
    expect(qs.length).toBe(7);
    for (const d of qs) expect(weaponInfo(d.reward.weapon as any)).toBeTruthy();
  });
});
