import { describe, expect, it } from 'vitest';
import { PirateShip, SeaMonster, fleetPlan, stepBall, shipRadius, buyUpgrade, freshShip, hullFactor, sailSpeed, gunDamage, MAX_CREW, nearLand, crewPrice, chooseLook, freshLook, PAINTS, FIGURES, shipScale, SHIP_KINDS, MONSTER_KINDS, type Ball } from '../../src/combat/pirateShips';
import { heightAt, clampToWorld, sailing } from '../../src/world/terrain';
import { landAt, LAND_E_CENTER, LAND_P_CENTER } from '../../src/world/lands';

import { PIRATE_ISLETS, isletHeight } from '../../src/world/isles';
const hero = (x: number, z: number, sailingNow = true) => ({ x, z, hp: 100, sailing: sailingNow });
describe('pirate fleet and sea monsters', () => {
  it('has many ships and monsters, all on real sea, with big ships', () => {
    const plan = fleetPlan();
    expect(plan.ships.length).toBeGreaterThanOrEqual(15); expect(plan.monsters.length).toBeGreaterThanOrEqual(5);
    expect(plan.ships.filter((s) => s.kind === 'galleon').length).toBeGreaterThanOrEqual(3);
    for (const s of plan.ships) for (const p of s.route) expect(heightAt(p.x, p.z), `${s.kind} ${p.x},${p.z}`).toBeLessThan(-1);
    for (const m of plan.monsters) expect(heightAt(m.home.x, m.home.z)).toBeLessThan(-1);
    expect(SHIP_KINDS.sloop.scale).toBeGreaterThanOrEqual(1); expect(shipRadius('galleon')).toBeGreaterThan(shipRadius('brig'));
    expect(plan.monsters.some((m) => m.kind === 'kraken') && plan.monsters.some((m) => m.kind === 'serpent')).toBe(true);
  });
  it('patrol, sink and come back', () => {
    const s = new PirateShip('sloop', fleetPlan().ships[0].route, 0); const x0 = s.x, z0 = s.z;
    for (let i = 0; i < 200; i++) s.update(0.1, hero(0, 0, false), () => { throw new Error('should not fire'); });
    expect(Math.hypot(s.x - x0, s.z - z0)).toBeGreaterThan(30);
    s.hurt(9999); expect(s.dead).toBe(true);
    for (let i = 0; i < 3000 && s.dead; i++) s.update(0.1, hero(0, 0, false), () => {});
    expect(s.dead).toBe(false); expect(s.hp).toBe(s.maxHp);
  });
  it('chase a sailing hero and fire cannonballs (a galleon fires three)', () => {
    for (const kind of ['sloop', 'galleon'] as const) {
      const s = new PirateShip(kind, fleetPlan().ships[0].route, 0); const shots: number[][] = [];
      const h = hero(s.x + 50, s.z);
      for (let i = 0; i < 60; i++) s.update(0.1, h, (x, z, dx, dz, dmg) => shots.push([x, z, dx, dz, dmg]));
      expect(shots.length).toBeGreaterThanOrEqual(SHIP_KINDS[kind].balls);
    }
    let dmg = 0; const target = { x: 10, z: 0, hp: 100, takeDamage: (n: number) => { dmg += n; } };
    const b: Ball = { x: 0, z: 0, dx: 1, dz: 0, speed: 16, damage: 9, friendly: false, travelled: 0, done: false };
    for (let i = 0; i < 60; i++) stepBall(b, 0.1, target, [], () => {}); expect(dmg).toBe(9);
  });
  it('sea monsters bite when close, after a wind-up', () => {
    const m = new SeaMonster('serpent', { x: 0, z: 0 }, 1); let bites = 0;
    for (let i = 0; i < 100; i++) m.update(0.1, hero(14, 0), () => { bites++; });
    expect(bites).toBeGreaterThan(0);
    const far = new SeaMonster('kraken', { x: 0, z: 0 }, 2); let b2 = 0;
    for (let i = 0; i < 100; i++) far.update(0.1, hero(300, 0), () => { b2++; }); expect(b2).toBe(0);
    expect(MONSTER_KINDS.kraken.hp).toBeGreaterThan(MONSTER_KINDS.serpent.hp);
  });
  it('your cannonballs sink ships and kill monsters', () => {
    const s = new PirateShip('sloop', fleetPlan().ships[0].route, 0); let hits = 0;
    for (let k = 0; k < 6 && !s.dead; k++) {
      const b: Ball = { x: s.x - 30, z: s.z, dx: 1, dz: 0, speed: 20, damage: gunDamage(0), friendly: true, travelled: 0, done: false };
      for (let i = 0; i < 40; i++) stepBall(b, 0.1, hero(0, 0) as any, [s], () => { hits++; });
    }
    expect(s.dead).toBe(true); expect(hits).toBeLessThanOrEqual(5);
  });
});

describe('the long voyage and your ship', () => {
  it('has a long sea lane from the Land of E to the Land of P, and the island belongs to P', () => {
    expect(landAt(LAND_P_CENTER.x, LAND_P_CENTER.z)).toBe('P'); expect(landAt(LAND_E_CENTER.x, 800)).toBe('E');
    expect(LAND_P_CENTER.z - 380).toBeGreaterThan(1000);
    for (const z of [300, 600, 1000, 1400]) expect(heightAt(LAND_E_CENTER.x, z)).toBeLessThan(-1);
    sailing.on = true;
    try { const [x, z] = clampToWorld(LAND_E_CENTER.x + 700, 900); expect(x).toBeLessThanOrEqual(LAND_E_CENTER.x + 340); expect(z).toBe(900); expect(clampToWorld(LAND_E_CENTER.x, 99999)[1]).toBeLessThan(LAND_P_CENTER.z + 400); } finally { sailing.on = false; }
  });
  it('upgrades cost coins, make the ship better, and stop at the best', () => {
    const s = freshShip();
    expect(buyUpgrade(s, 'hull', 10).ok).toBe(false);
    expect(buyUpgrade(s, 'hull', 100).ok).toBe(true); expect(s.hull).toBe(1);
    expect(hullFactor(3)).toBeLessThan(hullFactor(1)); expect(sailSpeed(3)).toBeGreaterThan(sailSpeed(0)); expect(gunDamage(3)).toBeGreaterThan(gunDamage(0));
    for (let i = 0; i < 10; i++) buyUpgrade(s, 'crew', 999); expect(s.crew).toBe(MAX_CREW);
    for (let i = 0; i < 5; i++) { buyUpgrade(s, 'guns', 9999); buyUpgrade(s, 'sails', 9999); buyUpgrade(s, 'hull', 9999); }
    expect(s).toEqual({ hull: 3, guns: 3, sails: 3, crew: 6 });
    expect(buyUpgrade(s, 'hull', 9999).ok).toBe(false);
  });
});

describe('guard ships and the pirate islands', () => {
  const far = { x: 99999, z: 99999, hp: 100, sailing: true };
  it('guard ships fight pirate ships, and pirate ships fight them', () => {
    const Ex = LAND_E_CENTER.x, g = new PirateShip('cutter', [{ x: Ex, z: 1000 }], 1), p = new PirateShip('sloop', [{ x: Ex + 60, z: 1000 }], 2);
    let shotsG = 0, shotsP = 0;
    for (let i = 0; i < 300; i++) { g.update(0.1, far, () => { shotsG++; }, p); p.update(0.1, far, () => { shotsP++; }, g); }
    expect(shotsG).toBeGreaterThan(0); expect(shotsP).toBeGreaterThan(0);
  });
  it('a guard ship ignores you until you shoot it; then it fights you for a while', () => {
    const g = new PirateShip('cutter', [{ x: 0, z: 0 }], 1), hero = { x: 40, z: 0, hp: 100, sailing: true };
    let atHero = 0;
    for (let i = 0; i < 100; i++) g.update(0.1, hero, (_x, _z, _dx, _dz, _d, h) => { if (h) atHero++; });
    expect(atHero).toBe(0);
    g.hurt(5, true); expect(g.angry).toBeGreaterThan(0);
    for (let i = 0; i < 100; i++) g.update(0.1, hero, (_x, _z, _dx, _dz, _d, h) => { if (h) atHero++; });
    expect(atHero).toBeGreaterThan(0);
  });
  it('the ships are big, the monsters are hard, and the three pirate islands are on the voyage', () => {
    expect(SHIP_KINDS.galleon.scale).toBeGreaterThanOrEqual(3); expect(shipScale(0)).toBeGreaterThanOrEqual(1.2);
    expect(MONSTER_KINDS.kraken.hp).toBeGreaterThanOrEqual(2000);
    expect(PIRATE_ISLETS.length).toBe(3);
    for (const i of PIRATE_ISLETS) { expect(isletHeight(i.x, i.z)).toBeGreaterThan(1); expect(heightAt(i.x, i.z)).toBeGreaterThan(1); }
  });
});

describe('customizing your ship, and the island shop', () => {
  it('a new look costs coins once; things you own are free to switch back to', () => {
    const l = freshLook();
    expect(chooseLook(l, 'paint', 1, 5).ok).toBe(false);
    const r = chooseLook(l, 'paint', 1, 100); expect(r).toMatchObject({ ok: true, cost: PAINTS[1].price }); expect(l.paint).toBe(1);
    expect(chooseLook(l, 'paint', 0, 0)).toMatchObject({ ok: true, cost: 0 });                 // the plain wood is free
    expect(chooseLook(l, 'paint', 1, 0)).toMatchObject({ ok: true, cost: 0 }); expect(l.paint).toBe(1);   // already bought
    expect(chooseLook(l, 'figure', 3, FIGURES[3].price).ok).toBe(true); expect(l.owned).toContain('figure3');
  });
  it('the island traders sell weapons and the captain coat; erik, edda and egon have a shop', async () => {
    const { SHOPS, GEAR, damageTakenFactor } = await import('../../src/shop/shop');
    const { loadAllNpcs } = await import('../../src/npc/npc');
    expect(SHOPS.I.gear).toContain('captain_coat'); expect(damageTakenFactor(['captain_coat'])).toBeCloseTo(0.8); expect(GEAR.captain_coat.price).toBe(140);
    for (const id of ['erik', 'edda', 'egon']) expect(loadAllNpcs().find((n) => n.id === id)!.dialogueFor(0).shop, id).toBe(true);
  });
});

describe('crewmates cost more and more', () => {
  it('the first costs 100, then 160, 220 ... and you pay it', () => {
    expect([0, 1, 2, 5].map(crewPrice)).toEqual([100, 160, 220, 400]);
    const s = freshShip();
    expect(buyUpgrade(s, 'crew', 99).ok).toBe(false);
    expect(buyUpgrade(s, 'crew', 100)).toMatchObject({ ok: true, cost: 100 });
    expect(buyUpgrade(s, 'crew', 159).ok).toBe(false);
    expect(buyUpgrade(s, 'crew', 160)).toMatchObject({ ok: true, cost: 160 });
  });
  it('weapons from side quests are strong', async () => {
    const { weaponInfo, WEAPON_IDS } = await import('../../src/combat/weapons');
    for (const id of WEAPON_IDS) if (weaponInfo(id).price >= 999) expect(weaponInfo(id).damage, id).toBeGreaterThanOrEqual(25);
    expect(weaponInfo('kraken_blade' as any).damage).toBeGreaterThan(60);
  });
});

describe('more sorts of sea monsters', () => {
  it('there are six kinds: serpent, kraken, shark, jellyfish, crab and the Leviathan; all of them live in the plan on real sea', () => {
    expect(Object.keys(MONSTER_KINDS).sort()).toEqual(['crab', 'jellyfish', 'kraken', 'leviathan', 'serpent', 'shark']);
    const plan = fleetPlan();
    for (const k of Object.keys(MONSTER_KINDS)) expect(plan.monsters.some((m) => m.kind === k), k).toBe(true);
    for (const m of plan.monsters) expect(heightAt(m.home.x, m.home.z), `${m.kind} ${m.home.x},${m.home.z}`).toBeLessThan(-1);
    expect(MONSTER_KINDS.leviathan.hp).toBeGreaterThan(MONSTER_KINDS.kraken.hp);
    expect(MONSTER_KINDS.shark.speed).toBeGreaterThan(MONSTER_KINDS.serpent.speed);
  });
  it('every kind attacks a hero who sails close', () => {
    for (const k of Object.keys(MONSTER_KINDS) as (keyof typeof MONSTER_KINDS)[]) {
      const m = new SeaMonster(k, { x: 0, z: 0 }, 1); let hits = 0;
      for (let i = 0; i < 600; i++) m.update(0.1, { x: MONSTER_KINDS[k].reach * 0.6, z: 0, hp: 100, sailing: true }, () => { hits++; });
      expect(hits, k).toBeGreaterThan(0);
    }
  });
});

describe('guards and pirates: no money for you when a guard wins; no fighting near land', () => {
  const far = { x: 99999, z: 99999, hp: 100, sailing: true };
  it('only your own hits count as your kill', () => {
    const p = new PirateShip('sloop', [{ x: 0, z: 0 }], 1);
    p.hurt(1000, false); expect(p.dead).toBe(true); expect(p.byHero).toBe(false);      // a guard sank it
    const q = new PirateShip('sloop', [{ x: 0, z: 0 }], 2);
    q.hurt(10, false); q.hurt(1000, true); expect(q.byHero).toBe(true);                 // you gave the last hit
  });
  it('near land the ships do not fight each other, in open sea they do', () => {
    const E = LAND_E_CENTER;
    const shots = (x: number, z: number) => {
      const g = new PirateShip('cutter', [{ x, z }], 1), p = new PirateShip('sloop', [{ x: x + 50, z }], 2); let n = 0;
      for (let i = 0; i < 200; i++) { g.update(0.1, far, () => { n++; }, p); p.update(0.1, far, () => { n++; }, g); }
      return n;
    };
    expect(nearLand(E.x, 150)).toBe(true); expect(nearLand(E.x, 1000)).toBe(false);
    expect(shots(E.x, 200)).toBe(0);
    expect(shots(E.x, 1000)).toBeGreaterThan(0);
  });
});
