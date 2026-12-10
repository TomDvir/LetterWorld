import { test, expect } from '@playwright/test';

test('you can travel to a land when you have its letter', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/?f=1&e=1&d=1&b=1&c=1&z=1&empty=1&start=A'); await page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 60000 });
  const open = () => page.evaluate(() => (window as any).__lw.travelLands().filter((l: any) => l.open).map((l: any) => l.id));
  expect(await open()).toEqual(['A']);
  expect(await page.evaluate(() => (window as any).__lw.travelTo('D'))).toBe(false);          // no letter D yet
  await page.evaluate(() => { const l = (window as any).__lw; l.giveLetter('D'); l.giveLetter('F'); });
  expect(await open()).toEqual(['A', 'D', 'F', 'I', 'J']);       // three letters also open the Lands of I and J
  // the menu shows locked and open lands
  await page.evaluate(() => (window as any).__lw.openPause()); await page.click('#travel');
  await expect(page.locator('[data-land="D"]')).toBeEnabled(); await expect(page.locator('[data-land="B"]')).toBeDisabled();
  await page.click('[data-land="D"]');
  await page.waitForTimeout(1500);
  await page.evaluate(() => (window as any).__lw.advance(1));
  expect(await page.evaluate(() => (window as any).__lw.state().land)).toBe('D');
  expect(await page.evaluate(() => (window as any).__lw.musicLand())).toBe('D');
});

test('the Land of I: you need three letters, and the ring takes you home', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/?f=1&e=1&d=1&b=1&c=1&z=1&empty=1&start=A'); await page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 60000 });
  expect(await page.evaluate(() => (window as any).__lw.travelTo('I'))).toBe(false);
  await page.evaluate(() => { const l = (window as any).__lw; l.giveLetter('B'); l.giveLetter('C'); });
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
  expect(await page.evaluate(() => (window as any).__lw.travelTo('G'))).toBe(false);          // no letter G yet
  await page.evaluate(() => (window as any).__lw.giveLetter('G'));
  expect(await page.evaluate(() => (window as any).__lw.travelTo('G'))).toBe(true);
  await page.waitForTimeout(1500); await page.evaluate(() => (window as any).__lw.advance(1));
  expect(await page.evaluate(() => (window as any).__lw.state().land)).toBe('G');
});
