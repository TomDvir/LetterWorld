import { test, expect } from '@playwright/test';

test('inventory screen: equip letters on body slots and see them on the hero', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/?empty=1&start=Z');
  await page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 30000 });
  const st = () => page.evaluate(() => (window as any).__lw.state());

  let s = await st();
  expect(s.visual.belly).toBe('Z');
  expect(s.visual.head).toBeNull();

  await page.evaluate(() => { const l = (window as any).__lw; l.giveLetter('A'); l.giveLetter('C'); l.giveLetter('S'); });
  await page.keyboard.press('KeyI');
  await expect(page.locator('#inventory')).toBeVisible();
  s = await st();
  expect(s.inventoryOpen).toBe(true);

  // real clicks: pick the head slot, then letter S
  await page.click('[data-slot="head"]');
  await page.click('[data-letter="S"]');
  await page.click('[data-slot="leftArm"]');
  await page.click('[data-letter="C"]');
  await page.click('[data-slot="rightLeg"]');
  await page.click('[data-letter="A"]');
  s = await st();
  expect(s.visual.head).toBe('S');
  expect(s.visual.leftArm).toBe('C');
  expect(s.visual.rightLeg).toBe('A');
  expect(s.active).toEqual(['Z', 'S', 'C', 'A']);

  // game is paused while the inventory is open
  const t0 = (await st()).time;
  await page.evaluate(() => (window as any).__lw.advance(1));
  expect((await st()).time).toBe(t0);

  // take a part off
  await page.click('[data-slot="head"]');
  await page.click('#inv-remove');
  s = await st();
  expect(s.visual.head).toBeNull();
  expect(s.equipment.owned).toContain('S'); // still owned

  // put it back, close, and take a picture from the front
  await page.click('[data-slot="head"]');
  await page.click('[data-letter="S"]');
  await page.keyboard.press('KeyI');
  await expect(page.locator('#inventory')).toBeHidden();
  await page.evaluate(() => { const l = (window as any).__lw; l.equip('rightArm', 'A'); l.equip('leftLeg', 'C'); l.setCamera(2.6, 0.2); });
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'test-results/body.png' });
  expect(errors).toEqual([]);
});
