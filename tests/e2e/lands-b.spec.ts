import { test, expect } from '@playwright/test';

const watch = (page: any) => {
  const errors: string[] = [];
  page.on('console', (m: any) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e: any) => errors.push(String(e)));
  return errors;
};
const ready = (page: any) => page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 90000 });
const st = (page: any) => page.evaluate(() => (window as any).__lw.state());
const FOG_A = 0xdff1ff, FOG_B = 0xf3ecd2;
const walkInto = (page: any, x: number, z: number, yaw: number) => page.evaluate(([a, b, c]: number[]) => {
  const l = (window as any).__lw; l.teleport(a, b); l.setCamera(c, 0.25); l.setKey('KeyW', true);
  for (let i = 0; i < 400; i++) { l.advance(0.05); if (l.state().travelling) break; }
  l.setKey('KeyW', false); l.advance(1); return l.state();
}, [x, z, yaw]);
const openB = (page: any, extra = '') => page.goto('/?b=1&empty=1&start=A' + extra);

test('the Land of B exists: its places have names, flat ground and its own fog', async ({ page }) => {
  const errors = watch(page);
  await openB(page); await ready(page);
  for (const spot of ['b_moot', 'b_forge', 'b_farms', 'b_woods', 'b_hillfort']) {
    await page.evaluate((n) => { const l = (window as any).__lw; l.teleportTo(n); l.setCamera(-Math.PI / 2, 0.3); l.advance(0.3); }, spot);
    await page.waitForTimeout(250);
    const s = await st(page);
    expect(s.land, spot).toBe('B'); expect(s.zone, spot).toBe(spot); expect(s.fog, spot).toBe(FOG_B);
    if (spot === 'b_moot' || spot === 'b_farms') expect(s.hero.y - s.ground, spot).toBeCloseTo(0, 1);
    if (spot === 'b_moot' || spot === 'b_hillfort') await page.screenshot({ path: `test-results/b1-${spot}.png` });
  }
  await expect(page.locator('#quest-text')).toContainText('Chief Bran');
  expect(errors).toEqual([]);
});

test('the west gate of the Land of A: sealed until the letter A is won, then it opens and leads to the Land of B and back', async ({ page }) => {
  test.setTimeout(120000);
  const errors = watch(page);
  await openB(page); await ready(page);
  const stopped = await page.evaluate(() => {
    const l = (window as any).__lw;
    l.teleportTo('a_gate_west'); l.setCamera(Math.PI / 2, 0.25);
    l.setKey('KeyW', true); l.advance(4); l.setKey('KeyW', false);
    return l.state();
  });
  expect(stopped.gateWestOpen).toBe(false); expect(stopped.land).toBe('A'); expect(stopped.hero.x).toBeGreaterThan(-381);
  await page.evaluate(() => { const l = (window as any).__lw; l.setQuestStep(6); l.teleportTo('a_gate_west'); l.setCamera(Math.PI / 2, 0.25); l.advance(0.3); });
  expect((await st(page)).gateWestOpen).toBe(true);
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'test-results/b1-gate-open.png' });
  let s = await walkInto(page, -373, -27, Math.PI / 2);
  expect(s.land).toBe('B'); expect(s.fog).toBe(FOG_B);
  expect(Math.hypot(s.hero.x - (-1500 + 359 - 25), s.hero.z)).toBeLessThan(2);          // arrives inside the Land of B, away from its gate
  await expect(page.locator('#toast')).toContainText('Land of B');
  await page.evaluate(() => (window as any).__lw.advance(2));
  expect((await st(page)).land).toBe('B');                                                // no bouncing straight back
  await page.evaluate(() => { const l = (window as any).__lw; l.teleportTo('b_gate'); l.setCamera(-Math.PI / 2, 0.25); l.advance(0.3); });
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'test-results/b1-gate-b.png' });
  s = await walkInto(page, -1500 + 359 - 8, 3, -Math.PI / 2);
  expect(s.land).toBe('A'); expect(s.fog).toBe(FOG_A);
  expect(Math.hypot(s.hero.x - (-381 + 25), s.hero.z - (-30))).toBeLessThan(2);          // back in the Land of A, in front of the west gate
  await page.evaluate(() => (window as any).__lw.advance(2));
  expect((await st(page)).land).toBe('A');
  // the east gate of the Land of A to the Land of C still works
  s = await walkInto(page, 373, 27, -Math.PI / 2);
  expect(s.land).toBe('C');
  expect(errors).toEqual([]);
});

test('with the new lands switched off (?lands=0) the west gate stays sealed even after winning A; starting in B only works when it is open', async ({ page }) => {
  const errors = watch(page);
  for (const link of ['/?lands=0&empty=1&start=A', '/?lands=0&b=1&empty=1&start=A']) {
    await page.goto(link); await ready(page);
    const s = await page.evaluate(() => {
      const l = (window as any).__lw;
      l.setQuestStep(6); l.teleportTo('a_gate_west'); l.setCamera(Math.PI / 2, 0.25);
      l.setKey('KeyW', true); l.advance(5); l.setKey('KeyW', false);
      return l.state();
    });
    expect(s.landBEnabled).toBe(false); expect(s.gateWestOpen).toBe(false); expect(s.land).toBe('A'); expect(s.hero.x).toBeGreaterThan(-381);
  }
  await page.goto('/?b=1&empty=1&start=B&land=b'); await ready(page);
  await page.evaluate(() => (window as any).__lw.advance(0.3));
  let s = await st(page);
  expect(s.land).toBe('B'); expect(s.zone).toBe('b_moot'); expect(s.visual.belly).toBe('B'); expect(s.equipment.owned).toEqual([]);
  await page.goto('/?lands=0&empty=1&start=B&land=b'); await ready(page);
  await page.evaluate(() => (window as any).__lw.advance(0.3));
  expect((await st(page)).land).toBe('A');
  expect(errors).toEqual([]);
});

test('letter B has its power Bull Rush: a dash that hurts and stuns; the start screen offers B when the land is open', async ({ page }) => {
  const errors = watch(page);
  await openB(page); await ready(page);
  const r = await page.evaluate(() => {
    const l = (window as any).__lw;
    l.teleportTo('b_farms'); l.giveLetter('B'); l.equip('head', 'B'); l.setCamera(0, 0.25); l.advance(0.2);
    const before = l.state().hero;
    l.spawnEnemyNear('boar', 0, -4);
    l.useKey(2); l.advance(0.1);
    const s = l.state(); const boar = s.targets.find((t: any) => t.kind === 'boar');
    return { moved: Math.hypot(s.hero.x - before.x, s.hero.z - before.z), hp: boar.hp, stunned: boar.stunned, cd: s.abilities.cooldowns.B };
  });
  expect(r.moved).toBeGreaterThan(6); expect(r.hp).toBeLessThan(40); expect(r.stunned).toBe(true); expect(r.cd).toBeGreaterThan(20);
  await page.goto('/?b=1');
  await page.evaluate(() => localStorage.clear());
  await page.goto('/?b=1'); await page.fill('#username', 'Tester'); await page.click('#new-game');
  await expect(page.locator('[data-pick="B"]')).toContainText('Bull Rush');
  await page.goto('/?lands=0'); await page.fill('#username', 'Tester'); await page.click('#new-game');
  await expect(page.locator('[data-pick="B"]')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('in the Land of B: defeat wakes you at the Moot Circle; saving and Continue bring you back', async ({ page }) => {
  const errors = watch(page);
  await openB(page); await ready(page);
  await page.evaluate(() => { const l = (window as any).__lw; l.teleportTo('b_farms'); l.giveCoins(50); l.advance(0.2); l.damageHero(9999); l.advance(0.2); });
  let s = await st(page);
  expect(s.land).toBe('B'); expect(s.zone).toBe('b_moot'); expect(s.hero.hp).toBe(100); expect(s.coins).toBe(45);
  await page.evaluate(() => { const l = (window as any).__lw; l.teleportTo('b_woods'); l.advance(0.2); l.save(); });
  await page.goto('/'); await page.click('#continue'); await ready(page);
  await page.waitForFunction(() => (window as any).__lw.state().zone === 'b_woods');
  s = await st(page);
  expect(s.land).toBe('B'); expect(s.fog).toBe(FOG_B); expect(s.coins).toBe(45);
  expect(errors).toEqual([]);
});
