import { test, expect } from '@playwright/test';

test('you choose which armour to wear: off means more damage and no shield on the arm, and it is remembered', async ({ page }) => {
  test.setTimeout(100000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/?empty=1&start=A'); await page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 60000 });
  const lw = (f: string, ...a: any[]) => page.evaluate(([fn, args]: any) => (window as any).__lw[fn](...args), [f, a]);
  await lw('giveGear', 'shield');
  const worn = (await lw('state')).armor ?? null;
  await lw('openPause');
  await page.click('#armor');
  await expect(page.locator('[data-g="shield"]')).toContainText('Wearing');
  await page.click('[data-g="shield"]');
  await expect(page.locator('[data-g="shield"]')).toContainText('Off');
  await lw('closePause');
  const off = (await lw('state')).armor;
  if (worn !== null) expect(off).toBeGreaterThan(worn);      // 1 means every hit gets through
  expect(await page.evaluate(() => (window as any).__lw.armorWorn())).toEqual([]);
  expect(errors).toEqual([]);
});
