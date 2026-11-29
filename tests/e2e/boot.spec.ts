import { test, expect } from '@playwright/test';

test('page loads with a canvas, no console errors, and letters built', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/?debug=letters&still=1');
  await expect(page.locator('canvas')).toHaveCount(1);
  await page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 30000 });
  const n = await page.evaluate(() => (window as any).__lw.state().letters);
  expect(n).toBe(28);
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'test-results/letters.png' });
  expect(errors).toEqual([]);
});
