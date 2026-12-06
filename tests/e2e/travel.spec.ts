import { test, expect } from '@playwright/test';

test('you can travel to a land when you have its letter', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/?f=1&e=1&d=1&b=1&c=1&z=1&empty=1&start=A'); await page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 60000 });
  const open = () => page.evaluate(() => (window as any).__lw.travelLands().filter((l: any) => l.open).map((l: any) => l.id));
  expect(await open()).toEqual(['A']);
  expect(await page.evaluate(() => (window as any).__lw.travelTo('D'))).toBe(false);          // no letter D yet
  await page.evaluate(() => { const l = (window as any).__lw; l.giveLetter('D'); l.giveLetter('F'); });
  expect(await open()).toEqual(['A', 'D', 'F']);
  // the menu shows locked and open lands
  await page.evaluate(() => (window as any).__lw.openPause()); await page.click('#travel');
  await expect(page.locator('[data-land="D"]')).toBeEnabled(); await expect(page.locator('[data-land="B"]')).toBeDisabled();
  await page.click('[data-land="D"]');
  await page.waitForTimeout(1500);
  await page.evaluate(() => (window as any).__lw.advance(1));
  expect(await page.evaluate(() => (window as any).__lw.state().land)).toBe('D');
  expect(await page.evaluate(() => (window as any).__lw.musicLand())).toBe('D');
});
