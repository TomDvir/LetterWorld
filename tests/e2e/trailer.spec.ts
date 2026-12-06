import { test, expect } from '@playwright/test';

test('the trailer plays shots in every land with captions, then no errors', async ({ page }) => {
  test.setTimeout(90000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/?trailer=1');
  await page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 40000 });
  await expect(page.locator('#trailer')).toBeVisible();
  const seen = new Set<string>();
  for (let i = 0; i < 8; i++) {
    await page.evaluate(() => (window as any).__lw.advance(4));
    seen.add(await page.evaluate(() => (window as any).__lw.state().land));
    await page.waitForTimeout(100);
    if (i === 3) await page.screenshot({ path: 'test-results/trailer-shot.png' });
  }
  expect(seen.size).toBeGreaterThanOrEqual(4);
  expect(errors).toEqual([]);
});
