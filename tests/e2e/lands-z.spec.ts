import { test, expect } from '@playwright/test';

const watch = (page: any) => {
  const errors: string[] = [];
  page.on('console', (m: any) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e: any) => errors.push(String(e)));
  return errors;
};
const ready = (page: any) => page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 90000 });
const st = (page: any) => page.evaluate(() => (window as any).__lw.state());
const FOG_C = 0xfff0d8, FOG_Z = 0xd6e6f5;
const walkThrough = (page: any, x: number, z: number, yaw: number) => page.evaluate(([a, b, c]: number[]) => {
  const l = (window as any).__lw;
  l.teleport(a, b); l.setCamera(c, 0.25); l.setKey('KeyW', true);
  for (let i = 0; i < 400; i++) { l.advance(0.05); if (l.state().travelling) break; }
  l.setKey('KeyW', false); l.advance(1);
  return l.state();
}, [x, z, yaw]);
const openZ = (page: any, extra = '') => page.goto('/?z=1&empty=1&start=A' + extra);

test('the Land of Z exists: places with names, flat ground, its own fog; and a placeholder quest log', async ({ page }) => {
  const errors = watch(page);
  await openZ(page); await ready(page);
  for (const spot of ['z_hall', 'z_tower', 'z_factory1', 'z_factory2', 'z_factory3', 'z_park', 'z_station']) {
    await page.evaluate((n) => { const l = (window as any).__lw; l.teleportTo(n); l.setCamera(-Math.PI / 2, 0.3); l.advance(0.3); }, spot);
    await page.waitForTimeout(250);
    const s = await st(page);
    expect(s.land, spot).toBe('Z');
    expect(s.zone, spot).toBe(spot);
    expect(s.fog, spot).toBe(FOG_Z);
    expect(s.hero.y - s.ground, spot).toBeCloseTo(0, 1);
    await expect(page.locator('#zone')).not.toHaveText('');
    if (spot === 'z_hall' || spot === 'z_tower') await page.screenshot({ path: `test-results/z1-${spot}.png` });
  }
  await expect(page.locator('#quest-text')).toContainText('Mayor Zed');
  await page.evaluate(() => { const l = (window as any).__lw; l.teleportTo('village'); l.advance(0.3); });
  const a = await st(page);
  expect(a.land).toBe('A'); expect(a.zone).toBe('village');
  expect(errors).toEqual([]);
});

test('the east gate of the Land of C: sealed until the letter C is won, then it opens and leads to the Land of Z and back', async ({ page }) => {
  test.setTimeout(120000);
  const errors = watch(page);
  await openZ(page); await ready(page);
  const stopped = await page.evaluate(() => {
    const l = (window as any).__lw;
    l.teleportTo('c_gate_east'); l.setCamera(-Math.PI / 2, 0.25);
    l.setKey('KeyW', true); l.advance(4); l.setKey('KeyW', false);
    return l.state();
  });
  expect(stopped.gateCOpen).toBe(false);
  expect(stopped.land).toBe('C');
  expect(stopped.hero.x).toBeLessThan(1859);                       // the wall stops the hero
  await page.evaluate(() => { const l = (window as any).__lw; l.setQuestStepC(6); l.teleportTo('c_gate_east'); l.setCamera(-Math.PI / 2, 0.25); l.advance(0.3); });
  expect((await st(page)).gateCOpen).toBe(true);
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'test-results/z1-gate-open.png' });
  let s = await page.evaluate(() => { const l = (window as any).__lw; l.teleport(1851, 3); l.setCamera(-Math.PI / 2, 0.25); l.setKey('KeyW', true); for (let i = 0; i < 400; i++) { l.advance(0.05); if (l.state().travelling) break; } l.setKey('KeyW', false); l.advance(1); return l.state(); });
  expect(s.land).toBe('Z');
  expect(s.fog).toBe(FOG_Z);
  expect(Math.hypot(s.hero.x - 2666, s.hero.z - 0)).toBeLessThan(2);   // arrives inside the Land of Z, away from its gate
  await expect(page.locator('#toast')).toContainText('Land of Z');
  await page.evaluate(() => (window as any).__lw.advance(2));
  expect((await st(page)).land).toBe('Z');                              // no bouncing straight back
  await page.evaluate(() => { const l = (window as any).__lw; l.teleportTo('z_gate'); l.setCamera(Math.PI / 2, 0.25); l.advance(0.3); });
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'test-results/z1-gate-z.png' });
  s = await walkThrough(page, 2649, 3, Math.PI / 2);
  expect(s.land).toBe('C');
  expect(s.fog).toBe(FOG_C);
  expect(Math.hypot(s.hero.x - 1834, s.hero.z)).toBeLessThan(2);       // back in the Land of C, in front of the east gate
  expect(s.gateCOpen).toBe(true);
  await page.evaluate(() => (window as any).__lw.advance(2));
  expect((await st(page)).land).toBe('C');
  // the first two gates still work
  s = await walkThrough(page, 1149, 0, Math.PI / 2);                   // west gate of C: to the Land of A
  expect(s.land).toBe('A');
  expect(errors).toEqual([]);
});

test('with the new lands switched off (?lands=0) the east gate stays sealed even after winning C', async ({ page }) => {
  const errors = watch(page);
  await page.goto('/?lands=0&empty=1&start=A');
  await ready(page);
  const s = await page.evaluate(() => {
    const l = (window as any).__lw;
    l.setQuestStepC(6); l.teleportTo('c_gate_east'); l.setCamera(-Math.PI / 2, 0.25);
    l.setKey('KeyW', true); l.advance(5); l.setKey('KeyW', false);
    return l.state();
  });
  expect(s.landZEnabled).toBe(false); expect(s.gateCOpen).toBe(false); expect(s.land).toBe('C'); expect(s.hero.x).toBeLessThan(1859);
  await page.goto('/?lands=0&z=1&empty=1&start=A');                    // ?lands=0 switches every new land off
  await ready(page);
  expect((await st(page)).landZEnabled).toBe(false);
  expect(errors).toEqual([]);
});

test('starting in the Land of Z (choosing Z): wakes up in the city hall plaza; only when the land is open', async ({ page }) => {
  const errors = watch(page);
  await page.goto('/?z=1&empty=1&start=Z&land=z');
  await ready(page);
  await page.evaluate(() => (window as any).__lw.advance(0.3));
  let s = await st(page);
  expect(s.land).toBe('Z'); expect(s.zone).toBe('z_hall'); expect(s.visual.belly).toBe('Z'); expect(s.equipment.owned).toEqual([]);
  expect(Math.hypot(s.hero.x - 3000, s.hero.z - 9)).toBeLessThan(2);
  await page.goto('/?lands=0&empty=1&start=Z&land=z');                 // switched off: starts in the Land of A
  await ready(page);
  await page.evaluate(() => (window as any).__lw.advance(0.3));
  expect((await st(page)).land).toBe('A');
  expect(errors).toEqual([]);
});

test('in the Land of Z: defeat wakes you at city hall; saving and Continue bring you back; the start screen says where Z begins', async ({ page }) => {
  const errors = watch(page);
  await page.goto('/?z=1&empty=1&start=A');
  await ready(page);
  await page.evaluate(() => { const l = (window as any).__lw; l.teleportTo('z_factory2'); l.giveCoins(50); l.advance(0.2); l.damageHero(9999); l.advance(0.2); });
  let s = await st(page);
  expect(s.land).toBe('Z'); expect(s.zone).toBe('z_hall'); expect(s.hero.hp).toBe(100); expect(s.coins).toBe(45);
  await page.evaluate(() => { const l = (window as any).__lw; l.teleportTo('z_park'); l.advance(0.2); l.save(); });
  await page.goto('/');                                                 // a plain link: the Land of Z is open, a save inside it loads
  await page.click('#continue'); await ready(page);
  await page.waitForFunction(() => (window as any).__lw.state().zone === 'z_park');
  s = await st(page);
  expect(s.land).toBe('Z'); expect(s.fog).toBe(FOG_Z); expect(s.coins).toBe(45);
  // the start screen
  await page.goto('/?z=1');
  await page.evaluate(() => localStorage.clear());
  await page.goto('/?z=1');
  await page.fill('#username', 'Tester'); await page.click('#new-game');
  await expect(page.locator('[data-pick="Z"]')).toContainText('modern Land of Z');
  await page.goto('/?lands=0');
  await page.fill('#username', 'Tester'); await page.click('#new-game');
  await expect(page.locator('[data-pick="Z"]')).toContainText('Land of A');
  expect(errors).toEqual([]);
});
