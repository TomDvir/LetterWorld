import { describe, expect, it } from 'vitest';
import { LAND_S_CENTER, LAND_LOOK, LAND_WAKE, landAt } from '../../src/world/lands';
import { KRAAL_S, BAOBAB_S, GATE_S, PLAINS_S, LAKE_S, LAND_S_RADIUS, PORTAL_S, ROAD_S, TOWN_S, ROCK_S, heightS } from '../../src/world/landSafari';
import { clampToWorld, heightAt } from '../../src/world/terrain';
import { SPAWNS_S, ZONES, inSafeZone, zoneAt } from '../../src/world/zones';
import { SIDE } from '../../src/world/sidePlaces';
import { SIDE_QUESTS } from '../../src/quests/sideQuestDefs';
import { loadAllNpcs, loadNpcsS } from '../../src/npc/npc';
import { enemyLookFor } from '../../src/gfx/outfits';
import { SHOPS, GEAR } from '../../src/shop/shop';
import { weaponInfo } from '../../src/combat/weapons';
import { LAND_MUSIC } from '../../src/audio/music';

const inS = (p: { x: number; z: number }) => landAt(p.x, p.z) === 'S' && Math.hypot(p.x - LAND_S_CENTER.x, p.z - LAND_S_CENTER.z) < LAND_S_RADIUS;

describe('the Land of S (Safari)', () => {
  it('sits east of the Land of H with its own look and wake-up spot', () => {
    expect(landAt(LAND_S_CENTER.x, LAND_S_CENTER.z)).toBe('S');
    expect(landAt(3000, 3000)).toBe('H');
    expect(LAND_LOOK.S.name).toBe('Land of S');
    expect(landAt(LAND_WAKE.S.x, LAND_WAKE.S.z)).toBe('S');
    expect(LAND_MUSIC.S).toBeTruthy();
  });
  it('has its places inside the land and walkable', () => {
    for (const p of [TOWN_S, PLAINS_S, LAKE_S, ROCK_S, BAOBAB_S, ROAD_S, GATE_S, KRAAL_S, PORTAL_S as any]) { expect(inS(p)).toBe(true); expect(Number.isFinite(heightAt(p.x, p.z))).toBe(true); }
    expect(Math.abs(heightS(TOWN_S.x + 20, TOWN_S.z) - heightS(TOWN_S.x, TOWN_S.z))).toBeLessThan(0.4);
    expect(clampToWorld(LAND_S_CENTER.x + 900, LAND_S_CENTER.z)).not.toEqual([LAND_S_CENTER.x + 900, LAND_S_CENTER.z]);
  });
  it('the village is safe, the gate is not, and every place has a name', () => {
    expect(inSafeZone(TOWN_S.x, TOWN_S.z)).toBe(true);
    expect(inSafeZone(GATE_S.x, GATE_S.z)).toBe(false);
    expect(zoneAt(KRAAL_S.x, KRAAL_S.z)?.id.startsWith('s_')).toBe(true);
    expect(ZONES.filter((z) => z.id.startsWith('s_')).length).toBe(8);
  });
  it('enemies live outside the safe village and on the island', () => {
    expect(SPAWNS_S.length).toBeGreaterThan(8);
    for (const [t, x, z] of SPAWNS_S) { expect(inS({ x, z })).toBe(true); expect(inSafeZone(x, z), t).toBe(false); if (t === 'dustraider' || t === 'thornguard') expect(enemyLookFor(t)?.char).toBe('S'); }
    expect(enemyLookFor('sabu')?.scale).toBeGreaterThan(1.5);
  });
  it('has ten people, all the letter H, all names start with H, one shop', () => {
    const people = loadNpcsS();
    expect(people.length).toBe(10);
    for (const n of people) { expect(n.land).toBe('S'); expect(n.letter).toBe('S'); expect(n.name[0], n.name).toBe('S'); expect(inS(n), n.name).toBe(true); }
    const ids = loadAllNpcs().map((n) => n.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(people.filter((n) => n.role === 'shop').map((n) => n.id)).toEqual(['saba']);
  });
  it("Saba's shop sells her own things", () => {
    expect(SHOPS.S.title).toBe("Saba's shop");
    for (const w of SHOPS.S.weapons) expect(weaponInfo(w as any).price).toBeLessThan(999);
    for (const g of SHOPS.S.gear) expect(GEAR[g].damageTaken).toBeLessThan(1);
  });
  it('quest spots are on the island, on walkable ground, and the quests give weapons', () => {
    const spots = ([] as { x: number; z: number }[]).concat(SIDE.shorns, SIDE.sgourds, SIDE.sfruits, SIDE.sfeathers, SIDE.sfires, SIDE.sbeads, SIDE.sbabies, [SIDE.sGate, SIDE.sKraal]);
    for (const p of spots) { expect(inS(p)).toBe(true); expect(heightS(p.x, p.z)).toBeGreaterThan(-2.5); }
    const qs = SIDE_QUESTS.filter((d) => d.land === 'S');
    expect(qs.length).toBe(7);
    for (const d of qs) expect(weaponInfo(d.reward.weapon as any)).toBeTruthy();
  });
});
