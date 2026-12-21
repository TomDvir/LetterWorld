import { describe, expect, it } from 'vitest';
import { LAND_Y_CENTER, LAND_LOOK, LAND_WAKE, landAt } from '../../src/world/lands';
import { DEN_Y, VALLEY_Y, GATE_Y, PASTURE_Y, LAKE_Y, LAND_Y_RADIUS, PORTAL_Y, ROAD_Y, TOWN_Y, PEAK_Y, heightY } from '../../src/world/landY';
import { clampToWorld, heightAt } from '../../src/world/terrain';
import { SPAWNS_Y, ZONES, inSafeZone, zoneAt } from '../../src/world/zones';
import { SIDE } from '../../src/world/sidePlaces';
import { SIDE_QUESTS } from '../../src/quests/sideQuestDefs';
import { loadAllNpcs, loadNpcsY } from '../../src/npc/npc';
import { enemyLookFor } from '../../src/gfx/outfits';
import { SHOPS, GEAR } from '../../src/shop/shop';
import { weaponInfo } from '../../src/combat/weapons';
import { LAND_MUSIC } from '../../src/audio/music';

const inY = (p: { x: number; z: number }) => landAt(p.x, p.z) === 'Y' && Math.hypot(p.x - LAND_Y_CENTER.x, p.z - LAND_Y_CENTER.z) < LAND_Y_RADIUS;

describe('the Land of Y (Yeti Mountains)', () => {
  it('sits east of the Land of H with its own look and wake-up spot', () => {
    expect(landAt(LAND_Y_CENTER.x, LAND_Y_CENTER.z)).toBe('Y');
    expect(landAt(3000, 3000)).toBe('H');
    expect(LAND_LOOK.Y.name).toBe('Land of Y');
    expect(landAt(LAND_WAKE.Y.x, LAND_WAKE.Y.z)).toBe('Y');
    expect(LAND_MUSIC.Y).toBeTruthy();
  });
  it('has its places inside the land and walkable', () => {
    for (const p of [TOWN_Y, PASTURE_Y, LAKE_Y, PEAK_Y, VALLEY_Y, ROAD_Y, GATE_Y, DEN_Y, PORTAL_Y as any]) { expect(inY(p)).toBe(true); expect(Number.isFinite(heightAt(p.x, p.z))).toBe(true); }
    expect(Math.abs(heightY(TOWN_Y.x + 20, TOWN_Y.z) - heightY(TOWN_Y.x, TOWN_Y.z))).toBeLessThan(0.4);
    expect(clampToWorld(LAND_Y_CENTER.x + 900, LAND_Y_CENTER.z)).not.toEqual([LAND_Y_CENTER.x + 900, LAND_Y_CENTER.z]);
  });
  it('the village is safe, the gate is not, and every place has a name', () => {
    expect(inSafeZone(TOWN_Y.x, TOWN_Y.z)).toBe(true);
    expect(inSafeZone(GATE_Y.x, GATE_Y.z)).toBe(false);
    expect(zoneAt(DEN_Y.x, DEN_Y.z)?.id.startsWith('y_')).toBe(true);
    expect(ZONES.filter((z) => z.id.startsWith('y_')).length).toBe(8);
  });
  it('enemies live outside the safe village and on the island', () => {
    expect(SPAWNS_Y.length).toBeGreaterThan(8);
    for (const [t, x, z] of SPAWNS_Y) { expect(inY({ x, z })).toBe(true); expect(inSafeZone(x, z), t).toBe(false); if (t === 'yeticub' || t === 'yetiwarrior') expect(enemyLookFor(t)?.char).toBe('Y'); }
    expect(enemyLookFor('yarok')?.scale).toBeGreaterThan(1.5);
  });
  it('has ten people, all the letter H, all names start with H, one shop', () => {
    const people = loadNpcsY();
    expect(people.length).toBe(10);
    for (const n of people) { expect(n.land).toBe('Y'); expect(n.letter).toBe('Y'); expect(n.name[0], n.name).toBe('Y'); expect(inY(n), n.name).toBe(true); }
    const ids = loadAllNpcs().map((n) => n.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(people.filter((n) => n.role === 'shop').map((n) => n.id)).toEqual(['yuki']);
  });
  it("Yuki's shop sells her own things", () => {
    expect(SHOPS.Y.title).toBe("Yuki's shop");
    for (const w of SHOPS.Y.weapons) expect(weaponInfo(w as any).price).toBeLessThan(999);
    for (const g of SHOPS.Y.gear) expect(GEAR[g].damageTaken).toBeLessThan(1);
  });
  it('quest spots are on the island, on walkable ground, and the quests give weapons', () => {
    const spots = ([] as { x: number; z: number }[]).concat(SIDE.ybells, SIDE.yyaks, SIDE.yscarves, SIDE.ysleds, SIDE.yropes, SIDE.ykettles, SIDE.ydumplings, [SIDE.yGate, SIDE.yDen]);
    for (const p of spots) { expect(inY(p)).toBe(true); expect(heightY(p.x, p.z)).toBeGreaterThan(-2.5); }
    const qs = SIDE_QUESTS.filter((d) => d.land === 'Y');
    expect(qs.length).toBe(7);
    for (const d of qs) expect(weaponInfo(d.reward.weapon as any)).toBeTruthy();
  });
});
