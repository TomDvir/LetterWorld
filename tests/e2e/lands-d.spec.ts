import { test, expect } from '@playwright/test';

const watch = (page: any) => {
  const errors: string[] = [];
  page.on('console', (m: any) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e: any) => errors.push(String(e)));
  return errors;
};
const ready = (page: any) => page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 90000 });
const st = (page: any) => page.evaluate(() => (window as any).__lw.state());
const FOG_B = 0xf3ecd2, FOG_D = 0xcfd6e2;
const walkInto = (page: any, x: number, z: number, yaw: number) => page.evaluate(([a, b, c]: number[]) => {
  const l = (window as any).__lw; l.teleport(a, b); l.setCamera(c, 0.25); l.setKey('KeyW', true);
  for (let i = 0; i < 400; i++) { l.advance(0.05); if (l.state().travelling) break; }
  l.setKey('KeyW', false); l.advance(1); return l.state();
}, [x, z, yaw]);
const openD = (page: any, extra = '') => page.goto('/?b=1&d=1&empty=1&start=A' + extra);

test('the Land of D exists: places with names, flat ground where it should be, its own fog', async ({ page }) => {
  const errors = watch(page);
  await openD(page); await ready(page);
  for (const spot of ['d_town', 'd_castle', 'd_camp', 'd_lair', 'd_forest', 'd_farm']) {
    await page.evaluate((n) => { const l = (window as any).__lw; l.teleportTo(n); l.setCamera(-Math.PI / 2, 0.3); l.advance(0.3); }, spot);
    await page.waitForTimeout(250);
    const s = await st(page);
    expect(s.land, spot).toBe('D'); expect(s.zone, spot).toBe(spot); expect(s.fog, spot).toBe(FOG_D);
    if (spot === 'd_town' || spot === 'd_lair') await page.screenshot({ path: `test-results/d1-${spot}.png` });
  }
  expect(errors).toEqual([]);
});

test('the west gate of the Land of B: sealed until the letter B is won, then it opens and leads to the Land of D and back', async ({ page }) => {
  test.setTimeout(120000);
  const errors = watch(page);
  await openD(page); await ready(page);
  const stopped = await page.evaluate(() => {
    const l = (window as any).__lw;
    l.teleportTo('b_gate_west'); l.setCamera(Math.PI / 2, 0.25);
    l.setKey('KeyW', true); l.advance(4); l.setKey('KeyW', false);
    return l.state();
  });
  expect(stopped.gateBWestOpen).toBe(false); expect(stopped.land).toBe('B'); expect(stopped.hero.x).toBeGreaterThan(-1859);
  await page.evaluate(() => { const l = (window as any).__lw; l.setQuestStepB(6); l.teleportTo('b_gate_west'); l.advance(0.3); });
  expect((await st(page)).gateBWestOpen).toBe(true);
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'test-results/d1-gate-open.png' });
  let s = await walkInto(page, -1851, 3, Math.PI / 2);
  expect(s.land).toBe('D'); expect(s.fog).toBe(FOG_D);
  expect(Math.hypot(s.hero.x - (-3000 + 359 - 25), s.hero.z)).toBeLessThan(2);
  await page.evaluate(() => (window as any).__lw.advance(2));
  expect((await st(page)).land).toBe('D');
  await page.evaluate(() => { const l = (window as any).__lw; l.teleportTo('d_gate'); l.setCamera(-Math.PI / 2, 0.25); l.advance(0.3); });
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'test-results/d1-gate-d.png' });
  s = await walkInto(page, -3000 + 359 - 8, 3, -Math.PI / 2);
  expect(s.land).toBe('B'); expect(s.fog).toBe(FOG_B);
  expect(Math.hypot(s.hero.x - (-1859 + 25), s.hero.z)).toBeLessThan(2);
  await page.evaluate(() => (window as any).__lw.advance(2));
  expect((await st(page)).land).toBe('B');
  s = await walkInto(page, -1500 + 359 - 8, 3, -Math.PI / 2);                     // the other gates still work
  expect(s.land).toBe('A');
  expect(errors).toEqual([]);
});

test('with the new lands switched off the west gate of B stays sealed; starting in D works only when it is open', async ({ page }) => {
  const errors = watch(page);
  await page.goto('/?lands=0&d=1&b=1&empty=1&start=A'); await ready(page);
  const s = await page.evaluate(() => {
    const l = (window as any).__lw; l.setQuestStepB(6); l.teleportTo('b_gate_west'); l.setCamera(Math.PI / 2, 0.25);
    l.setKey('KeyW', true); l.advance(5); l.setKey('KeyW', false); return l.state();
  });
  expect(s.landDEnabled).toBe(false); expect(s.gateBWestOpen).toBe(false); expect(s.hero.x).toBeGreaterThan(-1859);
  await page.goto('/?d=1&empty=1&start=D&land=d'); await ready(page);
  await page.evaluate(() => (window as any).__lw.advance(0.3));
  const d = await st(page);
  expect(d.land).toBe('D'); expect(d.zone).toBe('d_town'); expect(d.visual.belly).toBe('D'); expect(d.equipment.owned).toEqual([]);
  await page.goto('/?lands=0&empty=1&start=D&land=d'); await ready(page);
  await page.evaluate(() => (window as any).__lw.advance(0.3));
  expect((await st(page)).land).toBe('A');
  expect(errors).toEqual([]);
});

test('letter D has Dragon Breath: a cone of fire that burns and stuns; the start screen shows D when the land is open; defeat and saving work in D', async ({ page }) => {
  test.setTimeout(120000);
  const errors = watch(page);
  await openD(page); await ready(page);
  const r = await page.evaluate(() => {
    const l = (window as any).__lw;
    l.teleportTo('d_farm'); l.giveLetter('D'); l.equip('head', 'D'); l.setCamera(0, 0.25); l.advance(0.2);
    l.spawnEnemyNear('boar', 0, -4); l.spawnEnemyNear('boar', 6, 5);                   // one in front, one behind
    l.useKey(2); l.advance(0.1);
    const s = l.state(); const ts = s.targets.filter((t: any) => t.kind === 'boar');
    return { front: ts[0].hp, behind: ts[1].hp, stunned: ts[0].stunned, cd: s.abilities.cooldowns.D };
  });
  expect(r.front).toBeLessThan(40); expect(r.behind).toBe(40); expect(r.stunned).toBe(true); expect(r.cd).toBeGreaterThan(20);
  await page.evaluate(() => { const l = (window as any).__lw; l.teleportTo('d_forest'); l.giveCoins(50); l.advance(0.2); l.damageHero(9999); l.advance(0.2); });
  let s = await st(page);
  expect(s.land).toBe('D'); expect(s.zone).toBe('d_town'); expect(s.hero.hp).toBe(100);
  await page.evaluate(() => { const l = (window as any).__lw; l.teleportTo('d_camp'); l.advance(0.2); l.save(); });
  await page.goto('/'); await page.click('#continue'); await ready(page);
  await page.waitForFunction(() => (window as any).__lw.state().zone === 'd_camp');
  s = await st(page); expect(s.land).toBe('D'); expect(s.fog).toBe(FOG_D);
  await page.goto('/?d=1'); await page.evaluate(() => localStorage.clear()); await page.goto('/?d=1'); await page.fill('#username', 'Tester'); await page.click('#new-game');
  await expect(page.locator('[data-pick="D"]')).toContainText('Dragon Breath');
  await page.goto('/?lands=0'); await page.fill('#username', 'Tester'); await page.click('#new-game');
  await expect(page.locator('[data-pick="D"]')).toHaveCount(0);
  expect(errors).toEqual([]);
});
