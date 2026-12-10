import { test, expect } from '@playwright/test';

test('you can travel to any land at any time (no letters needed)', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/?f=1&e=1&d=1&b=1&c=1&z=1&empty=1&start=A'); await page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 60000 });
  const open = () => page.evaluate(() => (window as any).__lw.travelLands().filter((l: any) => l.open).map((l: any) => l.id));
  expect(await open()).toEqual(expect.arrayContaining(['A', 'B', 'C', 'D', 'E', 'F', 'I', 'J', 'Z']));     // every land that is switched on is open from the start
  await page.evaluate(() => (window as any).__lw.openPause()); await page.click('#travel');
  await expect(page.locator('[data-land="D"]')).toBeEnabled(); await expect(page.locator('[data-land="B"]')).toBeEnabled();
  await page.click('[data-land="D"]');
  await page.waitForTimeout(1500);
  await page.evaluate(() => (window as any).__lw.advance(1));
  expect(await page.evaluate(() => (window as any).__lw.state().land)).toBe('D');
  expect(await page.evaluate(() => (window as any).__lw.musicLand())).toBe('D');
});

test('the Land of I: open at once, and the ring takes you home', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/?f=1&e=1&d=1&b=1&c=1&z=1&empty=1&start=A'); await page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 60000 });
  expect(await page.evaluate(() => (window as any).__lw.travelTo('I'))).toBe(true);
  await page.waitForTimeout(1500); await page.evaluate(() => (window as any).__lw.advance(1));
  expect(await page.evaluate(() => (window as any).__lw.state().land)).toBe('I');
  expect(await page.evaluate(() => (window as any).__lw.musicLand())).toBe('I');
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.evaluate(() => (window as any).__lw.setCamera(0.4, 0.15));
  await page.waitForTimeout(300); await page.screenshot({ path: 'test-results/land-i.png' });
  await page.evaluate(() => { const l = (window as any).__lw; const p = l.portalI(); l.teleport(p.x, p.z); l.advance(0.3); });
  await page.waitForTimeout(1500); await page.evaluate(() => (window as any).__lw.advance(1));
  expect(await page.evaluate(() => (window as any).__lw.state().land)).toBe('A');
});

test('the Land of G is in the travel list: you can go there once you have the letter G', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/?f=1&e=1&d=1&b=1&c=1&z=1&g=1&empty=1&start=A'); await page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 60000 });
  expect(await page.evaluate(() => (window as any).__lw.travelLands().map((l: any) => l.id))).toContain('G');
  expect(await page.evaluate(() => (window as any).__lw.travelTo('G'))).toBe(true);
  await page.waitForTimeout(1500); await page.evaluate(() => (window as any).__lw.advance(1));
  expect(await page.evaluate(() => (window as any).__lw.state().land)).toBe('G');
});

test('the game remembers where you stood in each land and puts you back there', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/?f=1&e=1&d=1&b=1&c=1&z=1&empty=1&start=A'); await page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 60000 });
  const go = async (id: string) => { expect(await page.evaluate((i) => (window as any).__lw.travelTo(i), id)).toBe(true); await page.waitForTimeout(1500); await page.evaluate(() => (window as any).__lw.advance(1)); };
  await go('D');
  const here = await page.evaluate(() => { const l = (window as any).__lw; const s = l.state(); l.teleport(s.hero.x + 25, s.hero.z + 10); l.advance(0.3); const t = l.state(); return { x: t.hero.x, z: t.hero.z }; });
  await go('A'); await go('D');
  const back = await page.evaluate(() => { const s = (window as any).__lw.state(); return { x: s.hero.x, z: s.hero.z }; });
  expect(Math.hypot(back.x - here.x, back.z - here.z)).toBeLessThan(4);
  // and it is in the save
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('letterworld-save') ?? localStorage.getItem(Object.keys(localStorage).find((k) => k.includes('save')) ?? '') ?? '{}'));
  expect(saved.landSpots?.D).toBeTruthy();
});
