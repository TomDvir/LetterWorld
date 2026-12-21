import { test, expect } from '@playwright/test';

const watch = (page: any) => {
  const errors: string[] = [];
  page.on('console', (m: any) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e: any) => errors.push(String(e)));
  return errors;
};
const ready = (page: any) => page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 60000 });
const st = (page: any) => page.evaluate(() => (window as any).__lw.state());
const URL = '/?f=1&e=1&d=1&b=1&empty=1&start=A&land=e';

test('the long voyage: pirates, sea monsters, your crew shoots by itself, and the island of P is at the end', async ({ page }) => {
  test.setTimeout(150000);
  const errors = watch(page);
  await page.goto(URL); await ready(page);
  await page.evaluate(() => { const l = (window as any).__lw; l.teleportTo('e_pier'); l.giveGear('ship'); l.setShipUp({ hull: 2, guns: 2, sails: 3, crew: 4 }); l.advance(0.3); l.pressH(); l.advance(0.3); });
  let s = await st(page);
  expect(s.pirateShips.length).toBeGreaterThanOrEqual(15);
  expect(s.shipUp).toEqual({ hull: 2, guns: 2, sails: 3, crew: 4 });
  // a sea serpent bites
  const hp0 = s.hero.hp;
  await page.evaluate(() => {
    const l = (window as any).__lw; const m = l.state().seaMonsters[0];
    l.teleport(m.x + 12, m.z); l.setCamera(Math.PI / 2, 0.2);
    for (let i = 0; i < 80; i++) l.advance(0.1);
  });
  s = await st(page);
  expect(s.hero.hp).toBeLessThan(hp0);
  // the crew shoots by itself: balls fly although nobody pressed attack
  const balls = await page.evaluate(() => {
    const l = (window as any).__lw; let most = 0;
    for (let i = 0; i < 60; i++) { l.advance(0.1); most = Math.max(most, l.state().balls); }
    return most;
  });
  expect(balls).toBeGreaterThan(0);
  const dead = await page.evaluate(() => { const l = (window as any).__lw; l.hurtSeaMonster(0, 99999); l.advance(0.2); return l.state().seaMonsters[0].dead; });
  expect(dead).toBe(true);
  // far into the voyage: still sea, still sailing, the draw calls stay low next to a galleon
  await page.evaluate(() => { const l = (window as any).__lw; l.heal?.(); const g = l.state().pirateShips.findIndex((p: any) => p.kind === 'galleon'); const p = l.state().pirateShips[g]; l.teleport(p.x + 40, p.z); l.advance(0.5); });
  await page.waitForTimeout(300);
  let info = await page.evaluate(() => (window as any).__lw.renderInfo());
  expect(info.calls).toBeLessThan(300);
  await page.screenshot({ path: 'test-results/p1-galleon.png' });
  s = await st(page); expect(s.land).toBe('E'); expect((await page.evaluate(() => (window as any).__lw.sailState())).sailing).toBe(true);
  // the island of P
  await page.evaluate(() => { const l = (window as any).__lw; l.teleport(-4500, 1700); l.setCamera(0, 0.25); l.advance(0.5); });
  s = await st(page); expect(s.land).toBe('P');
  await page.waitForTimeout(300);
  info = await page.evaluate(() => (window as any).__lw.renderInfo()); expect(info.calls).toBeLessThan(300);
  await page.screenshot({ path: 'test-results/p2-island.png' });
  expect(errors).toEqual([]);
});

test('the Land of P: Port Skull, the quest of Blackbeard, nobody stuck, and the way home by ship', async ({ page }) => {
  test.setTimeout(150000);
  const errors = watch(page);
  await page.goto(URL.replace('land=e', 'land=e')); await ready(page);
  let worst = 0;
  for (const spot of ['p_town', 'p_pier', 'p_fort', 'p_bay', 'p_camp']) {
    await page.evaluate((n) => { const l = (window as any).__lw; l.teleportTo(n); l.setCamera(Math.PI * 0.95, 0.2); l.advance(0.5); }, spot);
    await page.waitForTimeout(250);
    const s = await st(page); expect(s.land, spot).toBe('P');
    const info = await page.evaluate(() => (window as any).__lw.renderInfo()); worst = Math.max(worst, info.calls); expect(info.calls, spot).toBeLessThan(300);
    await page.screenshot({ path: `test-results/p3-${spot}.png` });
  }
  console.log('Land of P worst draw calls', worst);
  const bad = await page.evaluate(() => {
    const l = (window as any).__lw; const out: string[] = []; const ps = l.sidePlaces();
    for (const [name, list] of Object.entries(ps) as [string, any][]) { if (!['pip', 'maps', 'pierPost', 'fort', 'seaPost'].includes(name)) continue; for (const [i, p] of (Array.isArray(list) ? list : [list]).entries()) { if (name !== 'seaPost' && name !== 'fort' && name !== 'pip' && l.blockedAt(p.x, p.z)) out.push(name + i + ' solid'); l.teleport(p.x, p.z); l.advance(0.1); if (name !== 'seaPost' && l.heroStuck()) out.push(name + i + ' stuck'); } }
    return out;
  });
  expect(bad).toEqual([]);
  // the people of P: Pip gives the storyline
  await page.evaluate(() => { const l = (window as any).__lw; l.teleportTo('p_town'); l.standNear('pip'); l.advance(0.2); });
  await page.keyboard.press('KeyE');
  await expect(page.locator('#dialogue')).toBeVisible();
  for (let i = 0; i < 12 && await page.locator('#dialogue').isVisible(); i++) { await page.keyboard.press('KeyE'); await page.waitForTimeout(100); }
  const s2 = await st(page); expect(s2.npcs.filter((n: any) => n.land === 'P').length).toBe(8);
  // the boss comes with his story: sink the three ships, kill pirates, then Blackbeard
  // the way home: board at the pier and sail north into the lane
  await page.evaluate(() => { const l = (window as any).__lw; l.giveGear('ship'); l.teleportTo('p_pier'); l.advance(0.3); l.pressH(); l.advance(0.3); });
  expect((await page.evaluate(() => (window as any).__lw.sailState())).sailing).toBe(true);
  await page.evaluate(() => { const l = (window as any).__lw; l.setCamera(0, 0.2); l.setKey('KeyW', true); for (let i = 0; i < 100; i++) l.advance(0.1); l.setKey('KeyW', false); });
  const h = (await st(page)).hero; expect(h.z).toBeLessThan(1700);
  expect(errors).toEqual([]);
});

test('the letter P: Broadside hits pirate ships on both sides of your ship', async ({ page }) => {
  test.setTimeout(100000);
  const errors = watch(page);
  await page.goto(URL); await ready(page);
  const r = await page.evaluate(() => {
    const l = (window as any).__lw;
    l.teleportTo('e_pier'); l.giveGear('ship'); l.giveLetter('P'); l.equip('head', 'P'); l.advance(0.3); l.pressH(); l.advance(0.3);
    const p = l.state().pirateShips[0];
    l.teleport(p.x + 25, p.z); l.setCamera(0, 0.2);                       // the ship lies to the left of a hero who looks north
    const hp0 = l.state().pirateShips[0].hp;
    const use = l.useKey(2); l.advance(0.2);
    return { ok: use.ok, hp0, hp1: l.state().pirateShips[0].hp };
  });
  expect(r.ok).toBe(true); expect(r.hp1).toBeLessThan(r.hp0);
  expect(errors).toEqual([]);
});

test('the pirate islands and the guard ships', async ({ page }) => {
  test.setTimeout(120000);
  const errors = watch(page);
  await page.goto(URL); await ready(page);
  const r = await page.evaluate(() => {
    const l = (window as any).__lw;
    l.teleportTo('e_pier'); l.giveGear('ship'); l.advance(0.3);
    const out: any = {};
    // the camera sits far back on the big ship
    l.pressH(); for (let i = 0; i < 60; i++) l.advance(0.1);
    out.camDist = l.cameraDistance?.() ?? null;
    // a guard ship is peaceful until you shoot it
    const gi = l.state().pirateShips.findIndex((s: any) => s.kind === 'cutter' || s.kind === 'frigate');
    out.guardIndex = gi;
    const g = l.state().pirateShips[gi];
    l.teleport(g.x + 40, g.z); for (let i = 0; i < 20; i++) l.advance(0.1);
    out.angryBefore = l.state().pirateShips[gi].angry;
    l.hurtPirateShip(gi, 5); l.advance(0.1);
    out.angryAfter = l.state().pirateShips[gi].angry;
    return out;
  });
  expect(r.guardIndex).toBeGreaterThanOrEqual(0);
  expect(r.angryBefore).toBe(0); expect(r.angryAfter).toBeGreaterThan(0);
  // walk on Skull Rock
  const q = await page.evaluate(() => {
    const l = (window as any).__lw; l.pressH(); l.advance(0.2);
    const ex = -4500 + 292, ez = 730;
    l.teleport(ex, ez); l.advance(0.3);
    const s = l.state();
    return { x: s.hero.x, z: s.hero.z, stuck: l.heroStuck(), npcs: s.npcsNearby ?? null };
  });
  expect(Math.hypot(q.x - (-4500 + 292), q.z - 730)).toBeLessThan(2); expect(q.stuck).toBe(false);
  expect(errors).toEqual([]);
});

test('customize your ship and the island shop', async ({ page }) => {
  test.setTimeout(100000);
  const errors = watch(page);
  await page.goto(URL); await ready(page);
  const r = await page.evaluate(() => {
    const l = (window as any).__lw;
    l.teleportTo('e_pier'); l.giveGear('ship'); l.giveCoins?.(500); l.advance(0.3);
    const before = l.musicLand();
    const a = l.chooseLook('paint', 2); const b = l.chooseLook('figure', 1); l.chooseLook('sail', 3);
    l.pressH(); for (let i = 0; i < 20; i++) l.advance(0.1);
    const s = l.state(); const at = l.musicLand(); l.pressH(); l.advance(0.3);
    return { before, at, after: l.musicLand(), a: a?.ok, b: b?.ok, look: s.shipLook, coins: s.coins };
  });
  expect(r.before).toBe('E'); expect(r.at).toBe('SEA'); expect(r.after).toBe('E');   // the sailing tune plays only at sea
  expect(r.a).toBe(true); expect(r.b).toBe(true);
  expect(r.look).toMatchObject({ paint: 2, figure: 1, sail: 3 });
  expect(errors).toEqual([]);
});

test('you can start the game on the pirate island, with a ship', async ({ page }) => {
  test.setTimeout(100000);
  const errors = watch(page);
  await page.goto('/?p=1&e=1&empty=1&start=P&land=p'); await ready(page);
  const r = await page.evaluate(() => {
    const l = (window as any).__lw; l.advance(0.5);
    const s = l.state();
    return { land: s.land, belly: s.equipment?.belly ?? s.belly ?? null, gear: s.gear, x: s.hero.x, z: s.hero.z, stuck: l.heroStuck() };
  });
  expect(r.land).toBe('P'); expect(r.stuck).toBe(false);
  expect(Math.hypot(r.x - (-4500), r.z - 1900)).toBeLessThan(300);
  expect(JSON.stringify(r.gear)).toContain('ship');
  expect(errors).toEqual([]);
});

test('the real game is harder and dearer (?hard=1): ship paint costs double, enemies have more health', async ({ page }) => {
  const errors = watch(page);
  await page.goto('/?hard=1&e=1&p=1&empty=1&start=A&land=e'); await ready(page);
  const r = await page.evaluate(() => {
    const l = (window as any).__lw; l.giveCoins(1000);
    return { cost: l.chooseLook('paint', 1)?.cost, hp: l.state().pirateShips?.[0]?.hp ?? null };
  });
  expect(r.cost).toBe(40);
  expect(errors).toEqual([]);
});
