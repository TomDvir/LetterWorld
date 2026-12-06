import { test, expect } from '@playwright/test';

test('you can travel to a land when you have its letter', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/?f=1&e=1&d=1&b=1&c=1&z=1&empty=1&start=A'); await page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 60000 });
  const open = () => page.evaluate(() => (window as any).__lw.travelLands().filter((l: any) => l.open).map((l: any) => l.id));
  expect(await open()).toEqual(['A']);
  expect(await page.evaluate(() => (window as any).__lw.travelTo('D'))).toBe(false);          // no letter D yet
  await page.evaluate(() => { const l = (window as any).__lw; l.giveLetter('D'); l.giveLetter('F'); });
  expect(await open()).toEqual(['A', 'D', 'F', 'S']);       // three letters also open the Sky Realm
  // the menu shows locked and open lands
  await page.evaluate(() => (window as any).__lw.openPause()); await page.click('#travel');
  await expect(page.locator('[data-land="D"]')).toBeEnabled(); await expect(page.locator('[data-land="B"]')).toBeDisabled();
  await page.click('[data-land="D"]');
  await page.waitForTimeout(1500);
  await page.evaluate(() => (window as any).__lw.advance(1));
  expect(await page.evaluate(() => (window as any).__lw.state().land)).toBe('D');
  expect(await page.evaluate(() => (window as any).__lw.musicLand())).toBe('D');
});

test('the Sky Realm: you need three letters, you can collect star coins, and the ring takes you home', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/?f=1&e=1&d=1&b=1&c=1&z=1&empty=1&start=A'); await page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 60000 });
  expect(await page.evaluate(() => (window as any).__lw.travelTo('S'))).toBe(false);
  await page.evaluate(() => { const l = (window as any).__lw; l.giveLetter('B'); l.giveLetter('C'); });
  expect(await page.evaluate(() => (window as any).__lw.travelTo('S'))).toBe(true);
  await page.waitForTimeout(1500); await page.evaluate(() => (window as any).__lw.advance(1));
  expect(await page.evaluate(() => (window as any).__lw.state().land)).toBe('S');
  expect(await page.evaluate(() => (window as any).__lw.musicLand())).toBe('S');
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.evaluate(() => (window as any).__lw.setCamera(0.4, 0.15));
  await page.waitForTimeout(300); await page.screenshot({ path: 'test-results/sky.png' });
  const c0 = await page.evaluate(() => (window as any).__lw.state().coins);
  await page.evaluate(() => { const l = (window as any).__lw; const s = l.skyStars(); l.teleport(s[0].x, s[0].z); l.advance(0.3); });
  expect(await page.evaluate(() => (window as any).__lw.state().coins)).toBe(c0 + 5);
  await page.evaluate(() => { const l = (window as any).__lw; const p = l.skyPortal(); l.teleport(p.x, p.z); l.advance(0.3); });
  await page.waitForTimeout(1500); await page.evaluate(() => (window as any).__lw.advance(1));
  expect(await page.evaluate(() => (window as any).__lw.state().land)).toBe('A');
});
