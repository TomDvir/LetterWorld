import { test, expect } from '@playwright/test';

test('on a phone: touch buttons show, the stick walks, the pause button opens the pause menu', async ({ browser }) => {
  test.setTimeout(90000);
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/?start=A&touch=1&empty=1');
  await page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 60000 });
  await expect(page.locator('#touch-ui')).toBeVisible();
  for (const l of ['JUMP', 'HIT', 'TALK', 'RIDE', 'TANK']) await expect(page.locator(`.t-btn[aria-label="${l}"]`)).toBeVisible();
  const z0 = await page.evaluate(() => (window as any).__lw.state().hero.z);
  const box = (await page.locator('#t-stick').boundingBox())!;
  const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
  await page.locator('#t-stick').dispatchEvent('pointerdown', { pointerId: 7, clientX: cx, clientY: cy, bubbles: true });
  await page.locator('#t-stick').dispatchEvent('pointermove', { pointerId: 7, clientX: cx, clientY: cy - 50, bubbles: true });
  await page.waitForTimeout(900);
  await page.locator('#t-stick').dispatchEvent('pointerup', { pointerId: 7, bubbles: true });
  const z1 = await page.evaluate(() => (window as any).__lw.state().hero.z);
  expect(Math.abs(z1 - z0)).toBeGreaterThan(1);
  await page.locator('.t-btn[aria-label="❚❚"]').dispatchEvent('pointerdown', { pointerId: 8, bubbles: true });
  await expect(page.locator('[aria-label="Paused"]')).toBeVisible();
  expect(errors).toEqual([]);
  await ctx.close();
});
