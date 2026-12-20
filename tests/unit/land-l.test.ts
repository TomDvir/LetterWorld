import { describe, expect, it } from 'vitest';
import { LAND_L_CENTER, LAND_LOOK, LAND_WAKE, landAt } from '../../src/world/lands';
import { PALACE_L, KELP_L, GATE_L, CORAL_L, LAGOON_L, LAND_L_RADIUS, PORTAL_L, ROAD_L, TOWN_L, TEMPLE_L, heightL } from '../../src/world/landL';
import { clampToWorld, heightAt } from '../../src/world/terrain';
import { SPAWNS_L, ZONES, inSafeZone, zoneAt } from '../../src/world/zones';
import { SIDE } from '../../src/world/sidePlaces';
import { SIDE_QUESTS } from '../../src/quests/sideQuestDefs';
import { loadAllNpcs, loadNpcsL } from '../../src/npc/npc';
import { enemyLookFor } from '../../src/gfx/outfits';
import { SHOPS, GEAR } from '../../src/shop/shop';
import { weaponInfo } from '../../src/combat/weapons';
import { LAND_MUSIC } from '../../src/audio/music';

const inL = (p: { x: number; z: number }) => landAt(p.x, p.z) === 'L' && Math.hypot(p.x - LAND_L_CENTER.x, p.z - LAND_L_CENTER.z) < LAND_L_RADIUS;

describe('the Land of L (lost Atlantis)', () => {
  it('sits east of the Land of H with its own look and wake-up spot', () => {
    expect(landAt(LAND_L_CENTER.x, LAND_L_CENTER.z)).toBe('L');
    expect(landAt(3000, 3000)).toBe('H');
    expect(LAND_LOOK.L.name).toBe('Land of L');
    expect(landAt(LAND_WAKE.L.x, LAND_WAKE.L.z)).toBe('L');
    expect(LAND_MUSIC.L).toBeTruthy();
  });
  it('has its places inside the land and walkable', () => {
    for (const p of [TOWN_L, CORAL_L, LAGOON_L, TEMPLE_L, KELP_L, ROAD_L, GATE_L, PALACE_L, PORTAL_L as any]) { expect(inL(p)).toBe(true); expect(Number.isFinite(heightAt(p.x, p.z))).toBe(true); }
    expect(Math.abs(heightL(TOWN_L.x + 20, TOWN_L.z) - heightL(TOWN_L.x, TOWN_L.z))).toBeLessThan(0.4);
    expect(clampToWorld(LAND_L_CENTER.x + 900, LAND_L_CENTER.z)).not.toEqual([LAND_L_CENTER.x + 900, LAND_L_CENTER.z]);
  });
  it('the village is safe, the gate is not, and every place has a name', () => {
    expect(inSafeZone(TOWN_L.x, TOWN_L.z)).toBe(true);
    expect(inSafeZone(GATE_L.x, GATE_L.z)).toBe(false);
    expect(zoneAt(PALACE_L.x, PALACE_L.z)?.id.startsWith('l_')).toBe(true);
    expect(ZONES.filter((z) => z.id.startsWith('l_')).length).toBe(8);
  });
  it('enemies live outside the safe village and on the island', () => {
    expect(SPAWNS_L.length).toBeGreaterThan(8);
    for (const [t, x, z] of SPAWNS_L) { expect(inL({ x, z })).toBe(true); expect(inSafeZone(x, z), t).toBe(false); if (t === 'coralguard' || t === 'shellknight') expect(enemyLookFor(t)?.char).toBe('L'); }
    expect(enemyLookFor('lorcan')?.scale).toBeGreaterThan(1.5);
  });
  it('has ten people, all the letter H, all names start with H, one shop', () => {
    const people = loadNpcsL();
    expect(people.length).toBe(10);
    for (const n of people) { expect(n.land).toBe('L'); expect(n.letter).toBe('L'); expect(n.name[0], n.name).toBe('L'); expect(inL(n), n.name).toBe(true); }
    const ids = loadAllNpcs().map((n) => n.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(people.filter((n) => n.role === 'shop').map((n) => n.id)).toEqual(['lani']);
  });
  it("Lani's shop sells her own things", () => {
    expect(SHOPS.L.title).toBe("Lani's shop");
    for (const w of SHOPS.L.weapons) expect(weaponInfo(w as any).price).toBeLessThan(999);
    for (const g of SHOPS.L.gear) expect(GEAR[g].damageTaken).toBeLessThan(1);
  });
  it('quest spots are on the island, on walkable ground, and the quests give weapons', () => {
    const spots = ([] as { x: number; z: number }[]).concat(SIDE.lbanners, SIDE.lpearls, SIDE.kelps, SIDE.bubbles, SIDE.lamps, SIDE.lshells, SIDE.fishes, [SIDE.lGate, SIDE.lPalace]);
    for (const p of spots) { expect(inL(p)).toBe(true); expect(heightL(p.x, p.z)).toBeGreaterThan(-1); }
    const qs = SIDE_QUESTS.filter((d) => d.land === 'L');
    expect(qs.length).toBe(7);
    for (const d of qs) expect(weaponInfo(d.reward.weapon as any)).toBeTruthy();
  });
});
