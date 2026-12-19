import { test, expect } from '@playwright/test';

const noName = { storageState: { cookies: [], origins: [] } };

test.describe('username', () => {
  test.use(noName);

  test('you must type a name; the same name works twice; ggooaatt starts with everything', async ({ page }) => {
    test.setTimeout(120000);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto('/');
    await expect(page.locator('#username')).toBeVisible();
    await page.click('#new-game');                                         // no name: blocked
    await expect(page.locator('#name-msg')).toContainText('name');
    await expect(page.locator('#letter-pick')).toBeHidden();
    await page.fill('#username', 'Sam'); await page.click('#new-game');
    await expect(page.locator('#letter-pick')).toBeVisible();
    // the same name again in a second game is fine
    await page.goto('/');
    expect(await page.inputValue('#username')).toBe('Sam');                  // remembered
    await page.click('#new-game'); await expect(page.locator('#letter-pick')).toBeVisible();
    // the special name
    await page.goto('/'); await page.fill('#username', 'ggooaatt'); await page.click('#new-game');
    await page.click('[data-pick="A"]');
    await page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 60000 });
    const o = await page.evaluate(() => (window as any).__lw.owned());
    expect(o.coins).toBeGreaterThanOrEqual(1000000);
    expect(o.weapons.length).toBeGreaterThan(20);
    const inv = await page.evaluate(() => (window as any).__lw.state().letters ?? null);
    void inv;
    expect(errors).toEqual([]);
  });
});

test('a normal name does not give anything extra', async ({ page }) => {
  await page.goto('/?empty=1&start=A'); await page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 60000 });
  const o = await page.evaluate(() => (window as any).__lw.owned());
  expect(o.coins).toBeLessThan(1000);
});
