import { describe, expect, it } from 'vitest';
import { LAND_H_CENTER, LAND_LOOK, LAND_WAKE, landAt } from '../../src/world/lands';
import { BEACH_H, GATE_H, JUNGLE_H, LAGOON_H, LAND_H_RADIUS, PORTAL_H, TIKI_H, TRAIL_H, VILLAGE_H, VOLCANO_H, heightH } from '../../src/world/landH';
import { clampToWorld, heightAt } from '../../src/world/terrain';
import { SPAWNS_H, ZONES, inSafeZone, zoneAt } from '../../src/world/zones';
import { SIDE } from '../../src/world/sidePlaces';
import { SIDE_QUESTS } from '../../src/quests/sideQuestDefs';
import { loadAllNpcs, loadNpcsH } from '../../src/npc/npc';
import { enemyLookFor } from '../../src/gfx/outfits';
import { SHOPS, GEAR } from '../../src/shop/shop';
import { weaponInfo } from '../../src/combat/weapons';
import { LAND_MUSIC } from '../../src/audio/music';

const inH = (p: { x: number; z: number }) => landAt(p.x, p.z) === 'H' && Math.hypot(p.x - LAND_H_CENTER.x, p.z - LAND_H_CENTER.z) < LAND_H_RADIUS;

describe('the Land of H (Hawaii)', () => {
  it('sits east of the Land of J with its own look and wake-up spot', () => {
    expect(landAt(LAND_H_CENTER.x, LAND_H_CENTER.z)).toBe('H');
    expect(landAt(1500, 3000)).toBe('J');
    expect(LAND_LOOK.H.name).toBe('Land of H');
    expect(landAt(LAND_WAKE.H.x, LAND_WAKE.H.z)).toBe('H');
    expect(LAND_MUSIC.H).toBeTruthy();
  });
  it('has its places inside the land and walkable', () => {
    for (const p of [VILLAGE_H, BEACH_H, LAGOON_H, TIKI_H, JUNGLE_H, TRAIL_H, GATE_H, VOLCANO_H, PORTAL_H as any]) { expect(inH(p)).toBe(true); expect(Number.isFinite(heightAt(p.x, p.z))).toBe(true); }
    expect(Math.abs(heightH(VILLAGE_H.x + 20, VILLAGE_H.z) - heightH(VILLAGE_H.x, VILLAGE_H.z))).toBeLessThan(0.4);
    expect(clampToWorld(LAND_H_CENTER.x + 900, LAND_H_CENTER.z)).not.toEqual([LAND_H_CENTER.x + 900, LAND_H_CENTER.z]);
  });
  it('the village is safe, the gate is not, and every place has a name', () => {
    expect(inSafeZone(VILLAGE_H.x, VILLAGE_H.z)).toBe(true);
    expect(inSafeZone(GATE_H.x, GATE_H.z)).toBe(false);
    expect(zoneAt(VOLCANO_H.x, VOLCANO_H.z)?.id.startsWith('h_')).toBe(true);
    expect(ZONES.filter((z) => z.id.startsWith('h_')).length).toBe(8);
  });
  it('enemies live outside the safe village and on the island', () => {
    expect(SPAWNS_H.length).toBeGreaterThan(8);
    for (const [t, x, z] of SPAWNS_H) { expect(inH({ x, z })).toBe(true); expect(inSafeZone(x, z), t).toBe(false); if (t === 'islander' || t === 'firedancer') expect(enemyLookFor(t)?.char).toBe('H'); }
    expect(enemyLookFor('hakoa')?.scale).toBeGreaterThan(1.5);
  });
  it('has ten people, all the letter H, all names start with H, one shop', () => {
    const people = loadNpcsH();
    expect(people.length).toBe(10);
    for (const n of people) { expect(n.land).toBe('H'); expect(n.letter).toBe('H'); expect(n.name[0], n.name).toBe('H'); expect(inH(n), n.name).toBe(true); }
    const ids = loadAllNpcs().map((n) => n.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(people.filter((n) => n.role === 'shop').map((n) => n.id)).toEqual(['hana']);
  });
  it("Hana's shop sells her own things", () => {
    expect(SHOPS.H.title).toBe("Hana's shop");
    for (const w of SHOPS.H.weapons) expect(weaponInfo(w as any).price).toBeLessThan(999);
    for (const g of SHOPS.H.gear) expect(GEAR[g].damageTaken).toBeLessThan(1);
  });
  it('quest spots are on the island, on walkable ground, and the quests give weapons', () => {
    const spots = ([] as { x: number; z: number }[]).concat(SIDE.conchs, SIDE.flowers, SIDE.boards, SIDE.paddles, SIDE.torches, SIDE.nets, SIDE.turtles, [SIDE.hGate, SIDE.volcano]);
    for (const p of spots) { expect(inH(p)).toBe(true); expect(heightH(p.x, p.z)).toBeGreaterThan(-1); }
    const qs = SIDE_QUESTS.filter((d) => d.land === 'H');
    expect(qs.length).toBe(7);
    for (const d of qs) expect(weaponInfo(d.reward.weapon as any)).toBeTruthy();
  });
});
