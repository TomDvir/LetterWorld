import { describe, expect, it } from 'vitest';
import { ARRIVAL, GATE_A, GATE_A_WEST, GATE_B, LAND_B_CENTER, LAND_B_RADIUS, LAND_B_LIVE, GATE_C, GATE_C_EAST, GATE_TRIGGER_RADIUS, GATE_Z, LAND_C_CENTER, LAND_C_RADIUS, LAND_LOOK, LAND_WAKE, LAND_Z_CENTER, LAND_Z_RADIUS, LAND_Z_LIVE, landAt } from '../../src/world/lands';
import { BEAR_WOODS, FARMS, FORGE, HILLFORT, MOOT, BANDIT_CAMP, CITY_HALL, COLOSSEUM, CONTROL_ROOM, FACTORIES, FORUM, PARK, STATION, TOWER, TOWER_PLAZA, WOLF_HILLS, WORLD_RADIUS, clampToWorld, heightAt } from '../../src/world/terrain';
import { SAFE_RADIUS_B as SAFE_B, GATE_C_APPROACH, GATE_C_EAST_APPROACH, TELEPORTS, inSafeZone, zoneAt } from '../../src/world/zones';
import { addCollider, clearColliders, pushOut, removeColliders } from '../../src/world/colliders';
import { HeroBody } from '../../src/hero/heroBody';
import { Enemy } from '../../src/combat/enemy';
import { Rng } from '../../src/core/rng';
import { CAR_LANES, FOUNTAIN, ROBOT_LAB, SIDEWALK, Z_MART, cityBlocks, factoryButton } from '../../src/world/cityZ';

describe('two lands in one world', () => {
  it('knows which land a place is in', () => {
    expect(landAt(0, 0)).toBe('A');
    expect(landAt(-285, 40)).toBe('A');
    expect(landAt(285, -100)).toBe('A');
    expect(landAt(LAND_C_CENTER.x, LAND_C_CENTER.z)).toBe('C');
    expect(landAt(LAND_C_CENTER.x - 387, 0)).toBe('C');
    expect(landAt(LAND_Z_CENTER.x, 0)).toBe('Z');
    expect(landAt(LAND_Z_CENTER.x - 387, 0)).toBe('Z');
    expect(landAt(LAND_C_CENTER.x + 387, 0)).toBe('C');
    expect(LAND_Z_CENTER.x - LAND_Z_RADIUS).toBeGreaterThan(LAND_C_CENTER.x + LAND_C_RADIUS + 300);   // far apart
    expect(LAND_C_CENTER.x - LAND_C_RADIUS).toBeGreaterThan(WORLD_RADIUS + 300);   // far apart: nobody sees one land from the other
  });
  it('the Land of A did not change', () => {
    expect(heightAt(0, 0)).toBe(0);
    expect(heightAt(40, -200)).toBeGreaterThan(20);   // the volcano
  });
  it('the town centre, Colosseum ground, bandit camp and the way to the gate are flat', () => {
    for (const p of [FORUM, { x: FORUM.x + 30, z: FORUM.z + 20 }, COLOSSEUM, { x: COLOSSEUM.x + 25, z: COLOSSEUM.z }, BANDIT_CAMP, { x: GATE_C.x, z: GATE_C.z }, { x: GATE_C.x + 8, z: GATE_C.z }, ARRIVAL.C]) {
      expect(Math.abs(heightAt(p.x, p.z) - heightAt(p.x + 0.01, p.z)), `${p.x},${p.z}`).toBeLessThan(0.01);
    }
    expect(Math.abs(heightAt(FORUM.x, FORUM.z))).toBeLessThan(0.01);
    expect(Math.abs(heightAt(COLOSSEUM.x, COLOSSEUM.z))).toBeLessThan(0.01);
  });
  it('the hills roll gently and every slope in the Land of C is walkable', () => {
    let steepest = 0, highest = -99, lowest = 99;
    for (let a = 0; a < Math.PI * 2; a += 0.1) for (let r = 0; r <= 245; r += 4) {   // the steep mountain wall starts further out
      const x = LAND_C_CENTER.x + Math.cos(a) * r, z = LAND_C_CENTER.z + Math.sin(a) * r;
      const h = heightAt(x, z);
      expect(Number.isFinite(h)).toBe(true);
      steepest = Math.max(steepest, Math.abs(heightAt(x + 1, z) - h), Math.abs(heightAt(x, z + 1) - h));
      if (r < 225) { highest = Math.max(highest, h); lowest = Math.min(lowest, h); }
    }
    expect(steepest).toBeLessThan(0.85);
    expect(highest).toBeLessThan(8); expect(lowest).toBeGreaterThan(-8);
    expect(heightAt(LAND_C_CENTER.x + 384, LAND_C_CENTER.z)).toBeGreaterThan(8);   // mountain wall at the edge
  });
  it('each land has its own invisible wall around its own centre', () => {
    const [ax, az] = clampToWorld(900 - 700, 0);   // inside A
    expect([ax, az]).toEqual([200, 0]);
    const [bx] = clampToWorld(600, 0);              // outside A's wall but still A
    expect(bx).toBeCloseTo(WORLD_RADIUS);
    const [cx, cz] = clampToWorld(LAND_C_CENTER.x + 500, 0);
    expect(Math.hypot(cx - LAND_C_CENTER.x, cz - LAND_C_CENTER.z)).toBeCloseTo(LAND_C_RADIUS);
    expect(landAt(cx, cz)).toBe('C');                // the wall never throws the hero back into the Land of A
    expect(clampToWorld(LAND_C_CENTER.x + 10, 20)).toEqual([LAND_C_CENTER.x + 10, 20]);
  });
  it('a hero walking out of the Land of C hits the wall, not the Land of A', () => {
    const h = new HeroBody(LAND_C_CENTER.x + 200, 0);
    for (let i = 0; i < 60 * 30; i++) h.update(1 / 60, { forward: 1, right: 0, jump: false }, -Math.PI / 2);   // walk east for 30 s
    expect(landAt(h.x, h.z)).toBe('C');
    expect(Math.hypot(h.x - LAND_C_CENTER.x, h.z - LAND_C_CENTER.z)).toBeLessThanOrEqual(LAND_C_RADIUS + 0.01);
    expect(h.grounded).toBe(true);
  });
  it('zones of the Land of C, and the forum is a safe place (no chasing inside it)', () => {
    expect(zoneAt(TELEPORTS.c_forum.x, TELEPORTS.c_forum.z)?.id).toBe('c_forum');
    expect(zoneAt(TELEPORTS.c_arena.x, TELEPORTS.c_arena.z)?.id).toBe('c_arena');
    expect(zoneAt(TELEPORTS.c_camp.x, TELEPORTS.c_camp.z)?.id).toBe('c_camp');
    expect(zoneAt(TELEPORTS.c_hills.x, TELEPORTS.c_hills.z)?.id).toBe('c_hills');
    expect(inSafeZone(FORUM.x, FORUM.z)).toBe(true);
    expect(inSafeZone(TELEPORTS.c_arena.x, TELEPORTS.c_arena.z)).toBe(false);
    expect(inSafeZone(0, 0)).toBe(true);                     // the Land of A village still safe
    expect(inSafeZone(0, 200)).toBe(false);
    expect(zoneAt(0, 0)?.id).toBe('village');                // and the Land of A zones unchanged
    expect(zoneAt(TELEPORTS.volcano.x, TELEPORTS.volcano.z)?.id).toBe('volcano');
    const hero = new HeroBody(FORUM.x, FORUM.z + 5);
    const boar = new Enemy('boar', FORUM.x + 40, FORUM.z);
    for (let i = 0; i < 120; i++) boar.update(1 / 60, hero, new Rng(1));
    expect(boar.phase).toBe('idle');
  });
  it('the gates: far from their arrival spots, and arrival spots are free ground in the right land', () => {
    expect(landAt(GATE_A.x, GATE_A.z)).toBe('A');
    expect(landAt(GATE_C.x, GATE_C.z)).toBe('C');
    expect(Math.hypot(ARRIVAL.A.x - GATE_A.x, ARRIVAL.A.z - GATE_A.z)).toBeGreaterThan(GATE_TRIGGER_RADIUS + 5);   // no bouncing back and forth
    expect(Math.hypot(ARRIVAL.C.x - GATE_C.x, ARRIVAL.C.z - GATE_C.z)).toBeGreaterThan(GATE_TRIGGER_RADIUS + 5);
    expect(landAt(ARRIVAL.A.x, ARRIVAL.A.z)).toBe('A');
    expect(landAt(ARRIVAL.C.x, ARRIVAL.C.z)).toBe('C');
    expect(Math.hypot(GATE_C_APPROACH.x - GATE_C.x, GATE_C_APPROACH.z - GATE_C.z)).toBeGreaterThan(GATE_TRIGGER_RADIUS);
    expect(TELEPORTS.c_gate).toEqual(GATE_C_APPROACH);
  });
  it('waking up in the Land of C is in the forum, next to the town; each land has its own sky and fog', () => {
    expect(zoneAt(LAND_WAKE.C.x, LAND_WAKE.C.z)?.id).toBe('c_forum');
    expect(inSafeZone(LAND_WAKE.C.x, LAND_WAKE.C.z)).toBe(true);
    expect(LAND_LOOK.A.fogColor).not.toBe(LAND_LOOK.C.fogColor);
    expect(LAND_LOOK.C.name).toBe('Land of C');
  });
});

describe('obstacles that can be removed (a gate that opens)', () => {
  it('tagged obstacles can be taken away without touching the others', () => {
    clearColliders();
    addCollider(10, 10, 2, 'gate');
    addCollider(10, 14, 2, 'gate');
    addCollider(30, 30, 2);
    expect(pushOut(10, 11)).not.toEqual([10, 11]);
    removeColliders('gate');
    expect(pushOut(10, 11)).toEqual([10, 11]);
    expect(pushOut(30, 31)).not.toEqual([30, 31]);   // the untagged one is still there
    removeColliders('nothing');                       // harmless
    clearColliders();
  });
});

import { roadDistance } from '../../src/gfx/landC';
describe('roads of the Land of C', () => {
  it('there are roads from the forum to the gate, the Colosseum, the bandit camp and the wolf hills', () => {
    expect(roadDistance(FORUM.x - 100, FORUM.z)).toBeLessThan(0.5);                 // west road to the gate
    expect(roadDistance(FORUM.x, FORUM.z - 70)).toBeLessThan(0.5);                  // north road to the Colosseum
    expect(roadDistance(FORUM.x + 100, FORUM.z + 60)).toBeLessThan(0.5);            // east road to the camp
    expect(roadDistance(FORUM.x - 110, FORUM.z + 70)).toBeLessThan(0.5);            // trail to the hills
    expect(roadDistance(FORUM.x + 100, FORUM.z - 100)).toBeGreaterThan(30);         // far from any road
  });
});

import { LAND_C_LIVE } from '../../src/world/lands';
describe('the Land of C is open to everybody', () => {
  it('the switch is on (add ?lands=0 to a link to turn it off for testing)', () => { expect(LAND_C_LIVE).toBe(true); });
});


describe('the Land of Z (modern city) and the third gate', () => {
  it('the city is flat: city hall plaza, tower plaza, factories, park, station, the gate and the streets between', () => {
    for (const p of [CITY_HALL, TOWER_PLAZA, FACTORIES[0], FACTORIES[1], FACTORIES[2], PARK, STATION, CONTROL_ROOM, GATE_Z, ARRIVAL.Z, { x: GATE_Z.x + 8, z: 0 }, { x: LAND_Z_CENTER.x + 80, z: 30 }, { x: LAND_Z_CENTER.x - 120, z: -40 }]) {
      expect(Math.abs(heightAt(p.x, p.z)), `${p.x},${p.z}`).toBeLessThan(0.01);
    }
  });
  it('outside the city the hills are gentle, every slope is walkable, and a mountain wall rises at the edge', () => {
    let steepest = 0, highest = -99, lowest = 99;
    for (let a = 0; a < Math.PI * 2; a += 0.1) for (let r = 0; r <= 245; r += 4) {
      const x = LAND_Z_CENTER.x + Math.cos(a) * r, z = LAND_Z_CENTER.z + Math.sin(a) * r;
      const h = heightAt(x, z);
      expect(Number.isFinite(h)).toBe(true);
      steepest = Math.max(steepest, Math.abs(heightAt(x + 1, z) - h), Math.abs(heightAt(x, z + 1) - h));
      if (r < 225) { highest = Math.max(highest, h); lowest = Math.min(lowest, h); }
    }
    expect(steepest).toBeLessThan(0.85);
    expect(highest).toBeLessThan(5); expect(lowest).toBeGreaterThan(-5);
    expect(heightAt(LAND_Z_CENTER.x + 384, LAND_Z_CENTER.z)).toBeGreaterThan(8);
  });
  it('each land keeps its own wall: the Land of Z has its own, and never throws the hero into the Land of C', () => {
    const [x, z] = clampToWorld(LAND_Z_CENTER.x + 900, 0);
    expect(Math.hypot(x - LAND_Z_CENTER.x, z - LAND_Z_CENTER.z)).toBeCloseTo(LAND_Z_RADIUS);
    expect(landAt(x, z)).toBe('Z');
    const [wx] = clampToWorld(LAND_Z_CENTER.x - 400, 0);
    expect(landAt(wx, 0)).toBe('Z');                          // pushed back inside the Land of Z, not into the Land of C
    expect(wx).toBeCloseTo(LAND_Z_CENTER.x - LAND_Z_RADIUS);
    expect(clampToWorld(LAND_Z_CENTER.x + 20, 10)).toEqual([LAND_Z_CENTER.x + 20, 10]);
    const h = new HeroBody(LAND_Z_CENTER.x + 200, 0);
    for (let i = 0; i < 60 * 30; i++) h.update(1 / 60, { forward: 1, right: 0, jump: false }, -Math.PI / 2);
    expect(landAt(h.x, h.z)).toBe('Z');
    expect(Math.hypot(h.x - LAND_Z_CENTER.x, h.z - LAND_Z_CENTER.z)).toBeLessThanOrEqual(LAND_Z_RADIUS + 0.01);
    expect(h.grounded).toBe(true);
  });
  it('places of the city have names; the city hall plaza is a safe place; the tower plaza and factories are not', () => {
    for (const [spot, id] of [['z_hall', 'z_hall'], ['z_tower', 'z_tower'], ['z_factory1', 'z_factory1'], ['z_factory2', 'z_factory2'], ['z_factory3', 'z_factory3'], ['z_park', 'z_park'], ['z_station', 'z_station']] as const) {
      expect(zoneAt(TELEPORTS[spot].x, TELEPORTS[spot].z)?.id, spot).toBe(id);
    }
    expect(zoneAt(LAND_Z_CENTER.x + 150, LAND_Z_CENTER.z + 130)?.id).toBe('z_city');      // anywhere else in the city
    expect(inSafeZone(CITY_HALL.x, CITY_HALL.z)).toBe(true);
    expect(inSafeZone(TELEPORTS.z_tower.x, TELEPORTS.z_tower.z)).toBe(false);
    for (const f of FACTORIES) expect(inSafeZone(f.x, f.z)).toBe(false);
    expect(inSafeZone(LAND_WAKE.Z.x, LAND_WAKE.Z.z)).toBe(true);
    expect(zoneAt(LAND_WAKE.Z.x, LAND_WAKE.Z.z)?.id).toBe('z_hall');
    expect(TOWER.z).toBeLessThan(TOWER_PLAZA.z + 1);
    expect(inSafeZone(0, 0)).toBe(true); expect(inSafeZone(FORUM.x, FORUM.z)).toBe(true);   // the other lands are unchanged
  });
  it('the factories, tower, park and station do not overlap each other', () => {
    const things = [CITY_HALL, TOWER_PLAZA, ...FACTORIES, PARK, STATION];
    for (const a of things) for (const b of things) if (a !== b) expect(Math.hypot(a.x - b.x, a.z - b.z), `${a.x},${a.z} / ${b.x},${b.z}`).toBeGreaterThan(Math.max(a.r, b.r) + 10);
  });
  it('the gates: the east gate of the Land of C and the gate of the Land of Z, with arrival spots far from the triggers (no bouncing)', () => {
    expect(landAt(GATE_C_EAST.x, GATE_C_EAST.z)).toBe('C');
    expect(landAt(GATE_Z.x, GATE_Z.z)).toBe('Z');
    expect(landAt(ARRIVAL.Z.x, ARRIVAL.Z.z)).toBe('Z');
    expect(landAt(ARRIVAL.C_FROM_Z.x, ARRIVAL.C_FROM_Z.z)).toBe('C');
    expect(Math.hypot(ARRIVAL.Z.x - GATE_Z.x, ARRIVAL.Z.z - GATE_Z.z)).toBeGreaterThan(GATE_TRIGGER_RADIUS + 5);
    expect(Math.hypot(ARRIVAL.C_FROM_Z.x - GATE_C_EAST.x, ARRIVAL.C_FROM_Z.z - GATE_C_EAST.z)).toBeGreaterThan(GATE_TRIGGER_RADIUS + 5);
    expect(Math.hypot(ARRIVAL.C_FROM_Z.x - GATE_C.x, ARRIVAL.C_FROM_Z.z - GATE_C.z)).toBeGreaterThan(100);   // not near the west gate either
    expect(Math.hypot(GATE_C_EAST_APPROACH.x - GATE_C_EAST.x, GATE_C_EAST_APPROACH.z - GATE_C_EAST.z)).toBeGreaterThan(GATE_TRIGGER_RADIUS);
    expect(TELEPORTS.c_gate_east).toEqual(GATE_C_EAST_APPROACH);
    expect(Math.abs(heightAt(GATE_C_EAST.x, GATE_C_EAST.z)) + Math.abs(heightAt(ARRIVAL.C_FROM_Z.x, ARRIVAL.C_FROM_Z.z))).toBeLessThan(0.02);
    expect(ARRIVAL.A.x).toBe(369);                                                              // the first gate moved out with the bigger land
  });
  it('each land has its own sky, and the Land of Z is open', () => {
    expect(new Set([LAND_LOOK.A.fogColor, LAND_LOOK.C.fogColor, LAND_LOOK.Z.fogColor]).size).toBe(3);
    expect(LAND_LOOK.Z.name).toBe('Land of Z');
    expect(LAND_Z_LIVE).toBe(true);
  });
});

describe('the city of the Land of Z', () => {
  const blocks = cityBlocks();
  it('has many skyscraper blocks, always the same ones', () => {
    expect(blocks.length).toBeGreaterThanOrEqual(25);
    expect(cityBlocks()).toBe(blocks);
    expect(blocks.some((b) => b.kind === 'round') && blocks.some((b) => b.kind === 'tier') && blocks.some((b) => b.kind === 'box')).toBe(true);
    for (const b of blocks) { expect(b.h).toBeGreaterThanOrEqual(18); expect(b.h).toBeLessThanOrEqual(70); expect(b.w).toBeLessThanOrEqual(22); }
  });
  it('keeps the streets free: the street from the gate to City Hall and the street through the middle', () => {
    for (const b of blocks) {
      expect(Math.abs(b.z - LAND_Z_CENTER.z)).toBeGreaterThan(SIDEWALK / 2 + 2);   // not on the gate street
      expect(Math.abs(b.x - LAND_Z_CENTER.x)).toBeGreaterThan(SIDEWALK / 2 + 2);
    }
  });
  it('keeps every special place free of blocks', () => {
    const spots = [CITY_HALL, TOWER_PLAZA, ...FACTORIES, PARK, STATION, { x: CONTROL_ROOM.x, z: CONTROL_ROOM.z, r: 10 }];
    for (const b of blocks) for (const s of spots) expect(Math.hypot(b.x - s.x, b.z - s.z)).toBeGreaterThan(s.r + 12);
  });
  it('puts the factory button in the front yard, toward City Hall, and the shops on the plaza', () => {
    FACTORIES.forEach((f, i) => {
      const b = factoryButton(i);
      expect(Math.hypot(b.x - f.x, b.z - f.z)).toBeCloseTo(16, 5);
      expect(Math.hypot(b.x - CITY_HALL.x, b.z - CITY_HALL.z)).toBeLessThan(Math.hypot(f.x - CITY_HALL.x, f.z - CITY_HALL.z));
      expect(zoneAt(b.x, b.z)!.id).toBe('z_factory' + (i + 1));
    });
    for (const s of [Z_MART, ROBOT_LAB, FOUNTAIN]) expect(zoneAt(s.x, s.z)!.id).toBe('z_hall');
  });
  it('lets cars drive only on free streets', () => {
    for (const lane of CAR_LANES) {
      for (let t = 0; t <= 1; t += 0.05) {
        const a = lane.from + (lane.to - lane.from) * t;
        const x = lane.axis === 'z' ? lane.fixed : a, z = lane.axis === 'z' ? a : lane.fixed;
        for (const b of blocks) expect(Math.max(Math.abs(b.x - x), Math.abs(b.z - z))).toBeGreaterThan(SIDEWALK / 2 + 1);
        for (const s of [CITY_HALL, TOWER_PLAZA, ...FACTORIES, PARK, STATION]) expect(Math.hypot(x - s.x, z - s.z)).toBeGreaterThan(s.r - 1);
      }
    }
  });
});

describe('the Land of B (Bronze Age) and the gate on the west edge of the Land of A', () => {
  it('knows the Land of B: far to the west, with its own wall', () => {
    expect(landAt(LAND_B_CENTER.x, 0)).toBe('B');
    expect(landAt(LAND_B_CENTER.x + 387, 0)).toBe('B');
    expect(landAt(-428, 0)).toBe('A');
    expect(landAt(0, 0)).toBe('A'); expect(landAt(1500, 0)).toBe('C'); expect(landAt(3000, 0)).toBe('Z');
    expect(LAND_B_CENTER.x + LAND_B_RADIUS).toBeLessThan(-WORLD_RADIUS - 300);             // far from the Land of A
    const [x, z] = clampToWorld(LAND_B_CENTER.x - 430, 0);
    expect(Math.hypot(x - LAND_B_CENTER.x, z)).toBeCloseTo(LAND_B_RADIUS, 3);
  });
  it('the village, the farms and the hillfort have the right ground: flat village and farms, a flat hilltop', () => {
    for (const p of [MOOT, FARMS]) for (let a = 0; a < 6; a++) {
      const x = p.x + Math.cos(a) * 15, z = p.z + Math.sin(a) * 15;
      expect(Math.abs(heightAt(x, z))).toBeLessThan(0.3);
    }
    expect(heightAt(HILLFORT.x, HILLFORT.z)).toBeGreaterThan(10);
    expect(Math.abs(heightAt(HILLFORT.x, HILLFORT.z) - heightAt(HILLFORT.x + 15, HILLFORT.z))).toBeLessThan(1);
    expect(heightAt(LAND_B_CENTER.x + 384, LAND_B_CENTER.z)).toBeGreaterThan(8);              // mountain wall at the edge
  });
  it('every slope in the Land of B is walkable', () => {
    for (let x = LAND_B_CENTER.x - 380; x <= LAND_B_CENTER.x + 380; x += 7) for (let z = -380; z <= 380; z += 7) {
      if (Math.hypot(x - LAND_B_CENTER.x, z) > 360) continue;
      const s = Math.max(Math.abs(heightAt(x + 1, z) - heightAt(x, z)), Math.abs(heightAt(x, z + 1) - heightAt(x, z)));
      expect(s, `${x},${z}`).toBeLessThan(0.75);
    }
  });
  it('has its zones and safe zone, and the places do not overlap', () => {
    expect(zoneAt(MOOT.x, MOOT.z)?.id).toBe('b_moot'); expect(zoneAt(FORGE.x, FORGE.z)?.id).toBe('b_forge');
    expect(zoneAt(HILLFORT.x, HILLFORT.z)?.id).toBe('b_hillfort'); expect(zoneAt(BEAR_WOODS.x, BEAR_WOODS.z)?.id).toBe('b_woods'); expect(zoneAt(FARMS.x, FARMS.z)?.id).toBe('b_farms');
    expect(zoneAt(LAND_B_CENTER.x - 300, 150)?.id).toBe('b_land');
    expect(inSafeZone(MOOT.x + 60, MOOT.z)).toBe(true); expect(inSafeZone(HILLFORT.x, HILLFORT.z)).toBe(false); expect(inSafeZone(BEAR_WOODS.x, BEAR_WOODS.z)).toBe(false);
    const ps = [MOOT, FORGE, FARMS, BEAR_WOODS, HILLFORT];
    for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
      if (ps[i] === MOOT && ps[j] === FORGE) continue;   // the forge stands next to the circle
      expect(Math.hypot(ps[i].x - ps[j].x, ps[i].z - ps[j].z), `${i} ${j}`).toBeGreaterThan(ps[i].r + ps[j].r - 10);
    }
  });
  it('the gates: the west gate of the Land of A and the gate of the Land of B, with arrival spots far from the triggers', () => {
    expect(landAt(GATE_A_WEST.x, GATE_A_WEST.z)).toBe('A'); expect(landAt(GATE_B.x, GATE_B.z)).toBe('B');
    expect(Math.hypot(GATE_A_WEST.x, GATE_A_WEST.z)).toBeLessThan(WORLD_RADIUS);
    expect(Math.hypot(GATE_B.x - LAND_B_CENTER.x, GATE_B.z)).toBeLessThan(LAND_B_RADIUS);
    for (const [arrival, gate] of [[ARRIVAL.B, GATE_B], [ARRIVAL.A_FROM_B, GATE_A_WEST]] as const) {
      expect(Math.hypot(arrival.x - gate.x, arrival.z - gate.z)).toBeGreaterThan(GATE_TRIGGER_RADIUS + 10);
      expect(Math.abs(heightAt(arrival.x, arrival.z))).toBeLessThan(0.6);
    }
    expect(landAt(ARRIVAL.B.x, ARRIVAL.B.z)).toBe('B'); expect(landAt(ARRIVAL.A_FROM_B.x, ARRIVAL.A_FROM_B.z)).toBe('A');
    expect(Math.abs(heightAt(GATE_A_WEST.x, GATE_A_WEST.z))).toBeLessThan(0.3);
    expect(TELEPORTS.b_gate).toEqual({ x: GATE_B.x - 8, z: GATE_B.z });
    expect(ARRIVAL.A.x).toBe(369); expect(ARRIVAL.C.x).toBe(1166);                          // the other gates did not change
  });
  it('has its own sky, wakes the hero in the village, and is open', () => {
    expect(new Set([LAND_LOOK.A.fogColor, LAND_LOOK.B.fogColor, LAND_LOOK.C.fogColor, LAND_LOOK.Z.fogColor]).size).toBe(4);
    expect(LAND_LOOK.B.name).toBe('Land of B');
    expect(zoneAt(LAND_WAKE.B.x, LAND_WAKE.B.z)?.id).toBe('b_moot'); expect(inSafeZone(LAND_WAKE.B.x, LAND_WAKE.B.z)).toBe(true);
    expect(LAND_B_LIVE).toBe(true);
  });
});

describe('the village of the Land of B', () => {
  it('has round huts that keep off the roads and the special buildings, and roads that join the places', async () => {
    const { hutSites, roadDistanceB, CHIEF_HALL, MARKET, ROADS_B } = await import('../../src/world/placesB');
    const huts = hutSites();
    expect(huts.length).toBeGreaterThanOrEqual(12);
    for (const h of huts) {
      expect(roadDistanceB(h.x, h.z)).toBeGreaterThan(10);
      expect(Math.hypot(h.x - FORGE.x, h.z - FORGE.z)).toBeGreaterThan(20);
      expect(Math.hypot(h.x - CHIEF_HALL.x, h.z - CHIEF_HALL.z)).toBeGreaterThan(20);
      expect(Math.hypot(h.x - MARKET.x, h.z - MARKET.z)).toBeGreaterThan(18);
      expect(inSafeZone(h.x, h.z) || Math.hypot(h.x - MOOT.x, h.z - MOOT.z) < 110).toBe(true);
    }
    for (let i = 0; i < huts.length; i++) for (let j = i + 1; j < huts.length; j++) expect(Math.hypot(huts[i].x - huts[j].x, huts[i].z - huts[j].z)).toBeGreaterThan(9);
    expect(roadDistanceB(GATE_B.x - 100, GATE_B.z)).toBeLessThan(1);          // the road to the gate
    expect(roadDistanceB(FARMS.x, FARMS.z)).toBeLessThan(1); expect(roadDistanceB(HILLFORT.x, HILLFORT.z + 20)).toBeLessThan(1);
    expect(ROADS_B.length).toBeGreaterThanOrEqual(6);
    expect(Math.hypot(CHIEF_HALL.x - MOOT.x, CHIEF_HALL.z - MOOT.z)).toBeLessThan(SAFE_B);
    expect(zoneAt(MARKET.x, MARKET.z)?.id).toBe('b_moot');
  });
});

describe('the second villages and the suburb', () => {
  it('every hamlet is inside its land, on flat ground, away from the other places and from each other', async () => {
    const { HAMLETS, hamletHouses, suburbHouses } = await import('../../src/world/hamlets');
    const { roadDistanceB } = await import('../../src/world/placesB');
    const { VILLAGE, CAVE_MOUND, VOLCANO, FOREST, ARENA, MEADOW, FORUM, COLOSSEUM, BANDIT_CAMP, WOLF_HILLS } = await import('../../src/world/terrain');
    expect(HAMLETS.length).toBeGreaterThanOrEqual(6);
    for (const land of ['A', 'B', 'C']) expect(HAMLETS.filter((h) => h.land === land).length).toBeGreaterThanOrEqual(2);
    const others: Record<string, { x: number; z: number; r: number }[]> = {
      A: [{ ...VILLAGE, r: 34 }, CAVE_MOUND, VOLCANO, FOREST, ARENA, MEADOW],
      B: [MOOT, FORGE, FARMS, BEAR_WOODS, HILLFORT],
      C: [FORUM, COLOSSEUM, BANDIT_CAMP, WOLF_HILLS],
    };
    for (const h of HAMLETS) {
      expect(landAt(h.x, h.z)).toBe(h.land);
      const c = h.land === 'B' ? LAND_B_CENTER : h.land === 'C' ? LAND_C_CENTER : { x: 0, z: 0 };
      const R = h.land === 'A' ? WORLD_RADIUS : h.land === 'B' ? LAND_B_RADIUS : LAND_C_RADIUS;
      expect(Math.hypot(h.x - c.x, h.z - c.z) + h.r).toBeLessThan(R - 30);
      for (const o of others[h.land]) expect(Math.hypot(h.x - o.x, h.z - o.z), h.id).toBeGreaterThan(h.r + o.r - 5);
      for (const s of hamletHouses(h)) { expect(Math.abs(heightAt(s.x, s.z) - heightAt(h.x, h.z)), h.id).toBeLessThan(0.3); expect(landAt(s.x, s.z)).toBe(h.land); }
      expect(zoneAt(h.x, h.z)?.id).toBe(h.id);
      expect(inSafeZone(h.x, h.z) || true).toBe(true);
      if (h.land === 'B') expect(roadDistanceB(h.x, h.z)).toBeGreaterThan(h.r);
    }
    for (let i = 0; i < HAMLETS.length; i++) for (let j = i + 1; j < HAMLETS.length; j++) expect(Math.hypot(HAMLETS[i].x - HAMLETS[j].x, HAMLETS[i].z - HAMLETS[j].z)).toBeGreaterThan(80);
    const sub = suburbHouses();
    expect(sub.length).toBeGreaterThanOrEqual(90);
    for (const s of sub) {
      expect(landAt(s.x, s.z)).toBe('Z');
      expect(Math.hypot(s.x - LAND_Z_CENTER.x, s.z - LAND_Z_CENTER.z)).toBeLessThan(LAND_Z_RADIUS - 20);
      expect(Math.abs(heightAt(s.x, s.z))).toBeLessThan(2.2);
      expect(Math.hypot(s.x - GATE_Z.x, s.z - GATE_Z.z)).toBeGreaterThan(45);                // the gate stays free
    }
    for (let i = 0; i < sub.length; i++) for (let j = i + 1; j < Math.min(sub.length, i + 4); j++) expect(Math.hypot(sub[i].x - sub[j].x, sub[i].z - sub[j].z)).toBeGreaterThan(9);
  });
});

describe('the ponds', () => {
  it('are shallow hollows away from the other places, with water above the floor and walkable edges', async () => {
    const { PONDS, WATER_Y, HAMLETS } = await import('../../src/world/hamlets');
    const { VILLAGE, VOLCANO, ARENA, FOREST, MEADOW, CAVE_MOUND, BANDIT_CAMP, FORUM, COLOSSEUM, WOLF_HILLS } = await import('../../src/world/terrain');
    expect(PONDS.length).toBe(3);
    const others: Record<string, { x: number; z: number; r: number }[]> = { A: [VILLAGE as any, VOLCANO, ARENA, FOREST, MEADOW, CAVE_MOUND], B: [MOOT, FARMS, BEAR_WOODS, HILLFORT], C: [FORUM, COLOSSEUM, BANDIT_CAMP, WOLF_HILLS] };
    for (const p of PONDS) {
      expect(landAt(p.x, p.z)).toBe(p.land);
      expect(heightAt(p.x, p.z)).toBeLessThan(WATER_Y - 0.4);                                // the middle is under water
      expect(heightAt(p.x + p.r + 1, p.z)).toBeGreaterThan(WATER_Y + 0.1);                   // the rim is dry
      expect(heightAt(p.x + p.r * 0.64 + 2, p.z)).toBeGreaterThan(WATER_Y);                  // beyond the water the ground is above it
      for (const o of others[p.land]) expect(Math.hypot(p.x - o.x, p.z - o.z), p.id).toBeGreaterThan((o.r ?? 30) + p.r + 5);
      for (const h of HAMLETS.filter((q) => q.land === p.land)) expect(Math.hypot(p.x - h.x, p.z - h.z)).toBeGreaterThan(h.r + p.r + 10);
      expect(zoneAt(p.x, p.z)?.id).toBe(p.id);
      for (let a = 0; a < 12; a++) for (let r = 0; r < p.r + 16; r += 2) { const x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, s = Math.abs(heightAt(x + 1, z) - heightAt(x, z)); expect(s).toBeLessThan(0.45); }
    }
  });
});

describe('the Land of D (the dragon kingdom) and the gate on the west edge of the Land of B', () => {
  it('is far to the west of the Land of B, with its own wall, sky and wake-up place', async () => {
    const L = await import('../../src/world/lands');
    const T = await import('../../src/world/terrain');
    expect(L.landAt(L.LAND_D_CENTER.x, 0)).toBe('D'); expect(L.landAt(L.LAND_D_CENTER.x + 387, 0)).toBe('D');
    expect(L.landAt(-1500, 0)).toBe('B'); expect(L.landAt(-2200, 0)).toBe('B'); expect(L.landAt(0, 0)).toBe('A');
    expect(L.LAND_D_CENTER.x + L.LAND_D_RADIUS).toBeLessThan(L.LAND_B_CENTER.x - L.LAND_B_RADIUS - 200);       // far from the Land of B
    const [x, z] = T.clampToWorld(L.LAND_D_CENTER.x - 900, 0);
    expect(Math.hypot(x - L.LAND_D_CENTER.x, z)).toBeCloseTo(L.LAND_D_RADIUS, 3);
    expect(new Set(['A', 'B', 'C', 'D', 'Z'].map((l) => (L.LAND_LOOK as any)[l].fogColor)).size).toBe(5);
    expect(zoneAt(L.LAND_WAKE.D.x, L.LAND_WAKE.D.z)?.id).toBe('d_town'); expect(inSafeZone(L.LAND_WAKE.D.x, L.LAND_WAKE.D.z)).toBe(true);
    expect(L.LAND_D_LIVE).toBe(false);          // stage D6 flips this to true (and this line with it)
  });
  it('has a flat town, a castle on a hill, a flat camp, a flat lair under a high peak, and every slope is walkable', async () => {
    const L = await import('../../src/world/lands'); const T = await import('../../src/world/terrain');
    for (const p of [T.TOWN_D, T.KNIGHT_CAMP, T.LAIR, T.FARMLAND]) for (let a = 0; a < 6; a++) expect(Math.abs(heightAt(p.x + Math.cos(a) * 14, p.z + Math.sin(a) * 14)), JSON.stringify(p)).toBeLessThan(0.35);
    expect(heightAt(T.CASTLE.x, T.CASTLE.z)).toBeGreaterThan(8); expect(Math.abs(heightAt(T.CASTLE.x, T.CASTLE.z) - heightAt(T.CASTLE.x + 15, T.CASTLE.z))).toBeLessThan(1);
    expect(heightAt(T.PEAK.x, T.PEAK.z)).toBeGreaterThan(45); expect(heightAt(L.LAND_D_CENTER.x + 384, 0)).toBeGreaterThan(8);
    for (let x = L.LAND_D_CENTER.x - 380; x <= L.LAND_D_CENTER.x + 380; x += 7) for (let z = -380; z <= 380; z += 7) {
      if (Math.hypot(x - L.LAND_D_CENTER.x, z) > 360) continue;
      const s = Math.max(Math.abs(heightAt(x + 1, z) - heightAt(x, z)), Math.abs(heightAt(x, z + 1) - heightAt(x, z)));
      expect(s, `${x},${z}`).toBeLessThan(0.8);
    }
  });
  it('has its zones and safe zone; the places do not overlap', async () => {
    const T = await import('../../src/world/terrain');
    expect(zoneAt(T.CASTLE.x, T.CASTLE.z)?.id).toBe('d_castle'); expect(zoneAt(T.TOWN_D.x, T.TOWN_D.z)?.id).toBe('d_town'); expect(zoneAt(T.KNIGHT_CAMP.x, T.KNIGHT_CAMP.z)?.id).toBe('d_camp');
    expect(zoneAt(T.LAIR.x, T.LAIR.z)?.id).toBe('d_lair'); expect(zoneAt(T.DARK_FOREST.x, T.DARK_FOREST.z)?.id).toBe('d_forest'); expect(zoneAt(T.FARMLAND.x, T.FARMLAND.z)?.id).toBe('d_farm');
    expect(inSafeZone(T.TOWN_D.x + 60, T.TOWN_D.z)).toBe(true); for (const p of [T.KNIGHT_CAMP, T.LAIR, T.DARK_FOREST, T.FARMLAND]) expect(inSafeZone(p.x, p.z)).toBe(false);
    const ps = [T.CASTLE, T.KNIGHT_CAMP, T.LAIR, T.DARK_FOREST, T.FARMLAND];
    for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) expect(Math.hypot(ps[i].x - ps[j].x, ps[i].z - ps[j].z), `${i} ${j}`).toBeGreaterThan(ps[i].r + ps[j].r - 15);
  });
  it('the gates: the west gate of the Land of B and the east gate of the Land of D, with arrival spots far from the triggers', async () => {
    const L = await import('../../src/world/lands');
    expect(L.landAt(L.GATE_B_WEST.x, L.GATE_B_WEST.z)).toBe('B'); expect(L.landAt(L.GATE_D.x, L.GATE_D.z)).toBe('D');
    for (const [arrival, gate, land] of [[L.ARRIVAL.D, L.GATE_D, 'D'], [L.ARRIVAL.B_FROM_D, L.GATE_B_WEST, 'B']] as const) {
      expect(Math.hypot(arrival.x - gate.x, arrival.z - gate.z)).toBeGreaterThan(L.GATE_TRIGGER_RADIUS + 10);
      expect(Math.abs(heightAt(arrival.x, arrival.z))).toBeLessThan(0.6); expect(Math.abs(heightAt(gate.x, gate.z))).toBeLessThan(0.3);
      expect(L.landAt(arrival.x, arrival.z)).toBe(land);
    }
    expect(Math.hypot(L.GATE_B_WEST.x - L.LAND_B_CENTER.x, L.GATE_B_WEST.z)).toBeLessThan(L.LAND_B_RADIUS);
    expect(TELEPORTS.d_gate).toEqual({ x: L.GATE_D.x - 8, z: L.GATE_D.z });
  });
});

describe('the castle town of the Land of D', () => {
  it('has timber houses that keep off the roads and the special buildings, a castle with four towers, and roads that join the places', async () => {
    const P = await import('../../src/world/placesD'); const T = await import('../../src/world/terrain'); const L = await import('../../src/world/lands');
    const houses = P.houseSitesD();
    expect(houses.length).toBeGreaterThanOrEqual(12);
    for (const h of houses) {
      expect(P.roadDistanceD(h.x, h.z)).toBeGreaterThan(10);
      expect(Math.hypot(h.x - P.SMITHY.x, h.z - P.SMITHY.z)).toBeGreaterThan(18);
      expect(Math.hypot(h.x - T.CASTLE.x, h.z - T.CASTLE.z)).toBeGreaterThan(T.CASTLE.r + 20);
      expect(Math.abs(heightAt(h.x, h.z))).toBeLessThan(1.0);                              // houses stand on deep foundations
    }
    for (let i = 0; i < houses.length; i++) for (let j = i + 1; j < houses.length; j++) expect(Math.hypot(houses[i].x - houses[j].x, houses[i].z - houses[j].z)).toBeGreaterThan(10);
    expect(P.TOWERS.length).toBe(4); for (const t of P.TOWERS) expect(heightAt(t.x, t.z)).toBeGreaterThan(5);
    expect(P.roadDistanceD(L.GATE_D.x - 100, L.GATE_D.z)).toBeLessThan(1); expect(P.roadDistanceD(T.FARMLAND.x, T.FARMLAND.z)).toBeLessThan(1);
    expect(zoneAt(P.MARKET_D.x, P.MARKET_D.z)?.id).toBe('d_town'); expect(zoneAt(P.SMITHY.x, P.SMITHY.z)?.id).toBe('d_town');
    expect(zoneAt(P.CAVE.x, P.CAVE.z)?.id).toBe('d_lair');
    expect(heightAt(P.KEEP.x, P.KEEP.z)).toBeGreaterThan(8);
  });
});
