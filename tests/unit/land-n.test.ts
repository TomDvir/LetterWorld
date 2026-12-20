import { describe, expect, it } from 'vitest';
import { LAND_N_CENTER, LAND_LOOK, LAND_WAKE, landAt } from '../../src/world/lands';
import { ICEPAL_N, PINES_N, ICEGATE_N, SNOW_N, LAKE_N, LAND_N_RADIUS, PORTAL_N, SLED_N, TOWN_N, AURORA_N, heightN } from '../../src/world/landN';
import { clampToWorld, heightAt } from '../../src/world/terrain';
import { SPAWNS_N, ZONES, inSafeZone, zoneAt } from '../../src/world/zones';
import { SIDE } from '../../src/world/sidePlaces';
import { SIDE_QUESTS } from '../../src/quests/sideQuestDefs';
import { loadAllNpcs, loadNpcsN } from '../../src/npc/npc';
import { enemyLookFor } from '../../src/gfx/outfits';
import { SHOPS, GEAR } from '../../src/shop/shop';
import { weaponInfo } from '../../src/combat/weapons';
import { LAND_MUSIC } from '../../src/audio/music';

const inN = (p: { x: number; z: number }) => landAt(p.x, p.z) === 'N' && Math.hypot(p.x - LAND_N_CENTER.x, p.z - LAND_N_CENTER.z) < LAND_N_RADIUS;

describe('the Land of N (North Pole)', () => {
  it('sits east of the Land of H with its own look and wake-up spot', () => {
    expect(landAt(LAND_N_CENTER.x, LAND_N_CENTER.z)).toBe('N');
    expect(landAt(3000, 3000)).toBe('H');
    expect(LAND_LOOK.N.name).toBe('Land of N');
    expect(landAt(LAND_WAKE.N.x, LAND_WAKE.N.z)).toBe('N');
    expect(LAND_MUSIC.N).toBeTruthy();
  });
  it('has its places inside the land and walkable', () => {
    for (const p of [TOWN_N, SNOW_N, LAKE_N, AURORA_N, PINES_N, SLED_N, ICEGATE_N, ICEPAL_N, PORTAL_N as any]) { expect(inN(p)).toBe(true); expect(Number.isFinite(heightAt(p.x, p.z))).toBe(true); }
    expect(Math.abs(heightN(TOWN_N.x + 20, TOWN_N.z) - heightN(TOWN_N.x, TOWN_N.z))).toBeLessThan(0.4);
    expect(clampToWorld(LAND_N_CENTER.x + 900, LAND_N_CENTER.z)).not.toEqual([LAND_N_CENTER.x + 900, LAND_N_CENTER.z]);
  });
  it('the village is safe, the gate is not, and every place has a name', () => {
    expect(inSafeZone(TOWN_N.x, TOWN_N.z)).toBe(true);
    expect(inSafeZone(ICEGATE_N.x, ICEGATE_N.z)).toBe(false);
    expect(zoneAt(ICEPAL_N.x, ICEPAL_N.z)?.id.startsWith('n_')).toBe(true);
    expect(ZONES.filter((z) => z.id.startsWith('n_')).length).toBe(8);
  });
  it('enemies live outside the safe village and on the island', () => {
    expect(SPAWNS_N.length).toBeGreaterThan(8);
    for (const [t, x, z] of SPAWNS_N) { expect(inN({ x, z })).toBe(true); expect(inSafeZone(x, z), t).toBe(false); if (t === 'snowbrute' || t === 'frostguard') expect(enemyLookFor(t)?.char).toBe('N'); }
    expect(enemyLookFor('norgul')?.scale).toBeGreaterThan(1.5);
  });
  it('has ten people, all the letter H, all names start with H, one shop', () => {
    const people = loadNpcsN();
    expect(people.length).toBe(10);
    for (const n of people) { expect(n.land).toBe('N'); expect(n.letter).toBe('N'); expect(n.name[0], n.name).toBe('N'); expect(inN(n), n.name).toBe(true); }
    const ids = loadAllNpcs().map((n) => n.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(people.filter((n) => n.role === 'shop').map((n) => n.id)).toEqual(['nina']);
  });
  it("Nina's shop sells her own things", () => {
    expect(SHOPS.N.title).toBe("Nina's shop");
    for (const w of SHOPS.N.weapons) expect(weaponInfo(w as any).price).toBeLessThan(999);
    for (const g of SHOPS.N.gear) expect(GEAR[g].damageTaken).toBeLessThan(1);
  });
  it('quest spots are on the island, on walkable ground, and the quests give weapons', () => {
    const spots = ([] as { x: number; z: number }[]).concat(SIDE.nstars, SIDE.sleds, SIDE.nlogs, SIDE.holes, SIDE.nlanterns, SIDE.mittens, SIDE.pups, [SIDE.nGate, SIDE.nPalace]);
    for (const p of spots) { expect(inN(p)).toBe(true); expect(heightN(p.x, p.z)).toBeGreaterThan(-2.5); }
    const qs = SIDE_QUESTS.filter((d) => d.land === 'N');
    expect(qs.length).toBe(7);
    for (const d of qs) expect(weaponInfo(d.reward.weapon as any)).toBeTruthy();
  });
});
