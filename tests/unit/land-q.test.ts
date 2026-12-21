import { describe, expect, it } from 'vitest';
import { LAND_Q_CENTER, LAND_LOOK, LAND_WAKE, landAt } from '../../src/world/lands';
import { TOMB_Q, QUARRY_Q, GATE_Q, DUNES_Q, OASIS_Q, LAND_Q_RADIUS, PORTAL_Q, ROAD_Q, TOWN_Q, PYR_Q, heightQ } from '../../src/world/landQ';
import { clampToWorld, heightAt } from '../../src/world/terrain';
import { SPAWNS_Q, ZONES, inSafeZone, zoneAt } from '../../src/world/zones';
import { SIDE } from '../../src/world/sidePlaces';
import { SIDE_QUESTS } from '../../src/quests/sideQuestDefs';
import { loadAllNpcs, loadNpcsQ } from '../../src/npc/npc';
import { enemyLookFor } from '../../src/gfx/outfits';
import { SHOPS, GEAR } from '../../src/shop/shop';
import { weaponInfo } from '../../src/combat/weapons';
import { LAND_MUSIC } from '../../src/audio/music';

const inQ = (p: { x: number; z: number }) => landAt(p.x, p.z) === 'Q' && Math.hypot(p.x - LAND_Q_CENTER.x, p.z - LAND_Q_CENTER.z) < LAND_Q_RADIUS;

describe('the Land of Q (Desert Land)', () => {
  it('sits east of the Land of H with its own look and wake-up spot', () => {
    expect(landAt(LAND_Q_CENTER.x, LAND_Q_CENTER.z)).toBe('Q');
    expect(landAt(3000, 3000)).toBe('H');
    expect(LAND_LOOK.Q.name).toBe('Land of Q');
    expect(landAt(LAND_WAKE.Q.x, LAND_WAKE.Q.z)).toBe('Q');
    expect(LAND_MUSIC.Q).toBeTruthy();
  });
  it('has its places inside the land and walkable', () => {
    for (const p of [TOWN_Q, DUNES_Q, OASIS_Q, PYR_Q, QUARRY_Q, ROAD_Q, GATE_Q, TOMB_Q, PORTAL_Q as any]) { expect(inQ(p)).toBe(true); expect(Number.isFinite(heightAt(p.x, p.z))).toBe(true); }
    expect(Math.abs(heightQ(TOWN_Q.x + 20, TOWN_Q.z) - heightQ(TOWN_Q.x, TOWN_Q.z))).toBeLessThan(0.4);
    expect(clampToWorld(LAND_Q_CENTER.x + 900, LAND_Q_CENTER.z)).not.toEqual([LAND_Q_CENTER.x + 900, LAND_Q_CENTER.z]);
  });
  it('the village is safe, the gate is not, and every place has a name', () => {
    expect(inSafeZone(TOWN_Q.x, TOWN_Q.z)).toBe(true);
    expect(inSafeZone(GATE_Q.x, GATE_Q.z)).toBe(false);
    expect(zoneAt(TOMB_Q.x, TOMB_Q.z)?.id.startsWith('q_')).toBe(true);
    expect(ZONES.filter((z) => z.id.startsWith('q_')).length).toBe(8);
  });
  it('enemies live outside the safe village and on the island', () => {
    expect(SPAWNS_Q.length).toBeGreaterThan(8);
    for (const [t, x, z] of SPAWNS_Q) { expect(inQ({ x, z })).toBe(true); expect(inSafeZone(x, z), t).toBe(false); if (t === 'tombmummy' || t === 'jackalguard') expect(enemyLookFor(t)?.char).toBe('Q'); }
    expect(enemyLookFor('qazar')?.scale).toBeGreaterThan(1.5);
  });
  it('has ten people, all the letter H, all names start with H, one shop', () => {
    const people = loadNpcsQ();
    expect(people.length).toBe(10);
    for (const n of people) { expect(n.land).toBe('Q'); expect(n.letter).toBe('Q'); expect(n.name[0], n.name).toBe('Q'); expect(inQ(n), n.name).toBe(true); }
    const ids = loadAllNpcs().map((n) => n.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(people.filter((n) => n.role === 'shop').map((n) => n.id)).toEqual(['qalima']);
  });
  it("Qalima's shop sells her own things", () => {
    expect(SHOPS.Q.title).toBe("Qalima's shop");
    for (const w of SHOPS.Q.weapons) expect(weaponInfo(w as any).price).toBeLessThan(999);
    for (const g of SHOPS.Q.gear) expect(GEAR[g].damageTaken).toBeLessThan(1);
  });
  it('quest spots are on the island, on walkable ground, and the quests give weapons', () => {
    const spots = ([] as { x: number; z: number }[]).concat(SIDE.qscarabs, SIDE.qjars, SIDE.qtablets, SIDE.qlotus, SIDE.qtorches, SIDE.qpapyrus, SIDE.qcats, [SIDE.qGate, SIDE.qTomb]);
    for (const p of spots) { expect(inQ(p)).toBe(true); expect(heightQ(p.x, p.z)).toBeGreaterThan(-2.5); }
    const qs = SIDE_QUESTS.filter((d) => d.land === 'Q');
    expect(qs.length).toBe(7);
    for (const d of qs) expect(weaponInfo(d.reward.weapon as any)).toBeTruthy();
  });
});
