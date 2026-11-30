import { test, expect } from '@playwright/test';

async function boot(page: any) {
  const errors: string[] = [];
  page.on('console', (m: any) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e: any) => errors.push(String(e)));
  await page.goto('/?empty=1');
  await page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 30000 });
  return errors;
}
const st = (page: any) => page.evaluate(() => (window as any).__lw.state());
const stand = (page: any, id: string) => page.evaluate((i: string) => { const l = (window as any).__lw; l.standNear(i); l.advance(0.2); }, id);

test('the A tribe: story characters and villagers are all there, and every name starts with A', async ({ page }) => {
  const errors = await boot(page);
  const s = await st(page);
  const mine = s.npcs.filter((n: any) => n.land === 'A');
  const names = mine.map((n: any) => n.name);
  for (const n of ['Chief Arok', 'Anka', 'Aba', 'Alo']) expect(names).toContain(n);
  expect(mine.length).toBeGreaterThanOrEqual(8);
  for (const n of names) expect(n.replace(/^Chief /, '')[0]).toBe('A');
  expect(errors).toEqual([]);
});

test('E talks to the nearest person; Escape closes; nobody to talk to far away', async ({ page }) => {
  const errors = await boot(page);
  await page.evaluate(() => (window as any).__lw.teleportTo('meadow'));
  await page.keyboard.press('KeyE');
  await page.waitForTimeout(150);
  expect((await st(page)).dialogue.open).toBe(false); // nobody here
  await stand(page, 'alo');
  await expect(page.locator('#prompt')).toBeVisible();
  await expect(page.locator('#prompt')).toContainText('Alo');
  await page.keyboard.press('KeyE');
  await expect(page.locator('#dialogue')).toBeVisible();
  let s = await st(page);
  expect(s.dialogue.speaker).toBe('Alo');
  expect(s.dialogue.line).toContain('hunter');
  // the game is paused while talking
  const t0 = s.time;
  await page.evaluate(() => (window as any).__lw.advance(1));
  expect((await st(page)).time).toBe(t0);
  // go through all 4 lines with E, then the box closes
  for (let i = 0; i < 3; i++) { await page.keyboard.press('KeyE'); await page.waitForTimeout(120); }
  expect((await st(page)).dialogue.line).toContain('Press E');
  await page.keyboard.press('KeyE');
  await page.waitForTimeout(150);
  expect((await st(page)).dialogue.open).toBe(false);
  // Escape also closes
  await page.keyboard.press('KeyE');
  await expect(page.locator('#dialogue')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.waitForTimeout(150);
  expect((await st(page)).dialogue.open).toBe(false);
  expect(errors).toEqual([]);
});

test('the chief and Aba say different things as the quest moves on', async ({ page }) => {
  const errors = await boot(page);
  await stand(page, 'arok');
  await page.keyboard.press('KeyE');
  await expect(page.locator('#dialogue-text')).toContainText('Welcome');
  await page.keyboard.press('Escape');
  await page.evaluate(() => (window as any).__lw.setQuestStep(2));
  await page.keyboard.press('KeyE');
  await expect(page.locator('#dialogue-text')).toContainText('boars');
  await page.keyboard.press('Escape');
  await stand(page, 'aba');
  await page.keyboard.press('KeyE');
  await expect(page.locator('#dialogue-text')).toContainText('lost');
  await page.keyboard.press('Escape');
  await page.evaluate(() => (window as any).__lw.setQuestStep(4));
  await page.keyboard.press('KeyE');
  await expect(page.locator('#dialogue-text')).toContainText('Thank you');
  expect(errors).toEqual([]);
});

test('Anka: buy weapons with Lettercoin, cannot afford or double-buy, sell animal parts', async ({ page }) => {
  const errors = await boot(page);
  await stand(page, 'anka');
  await page.evaluate(() => (window as any).__lw.setCamera(0.6, 0.3));
  await page.waitForTimeout(250);
  await page.screenshot({ path: 'test-results/npc-village.png' });
  await page.keyboard.press('KeyE');
  await expect(page.locator('#dialogue')).toBeVisible();
  await page.keyboard.press('KeyE'); // line 2
  await page.waitForTimeout(150);
  await page.keyboard.press('KeyE'); // choices appear
  await page.waitForTimeout(150);
  await page.screenshot({ path: 'test-results/npc-dialogue.png' });
  await page.click('[data-choice="shop"]');
  await expect(page.locator('#shop')).toBeVisible();
  expect((await st(page)).shopOpen).toBe(true);

  // too poor
  await page.click('[data-buy="spear"]');
  await expect(page.locator('#shop-msg')).toContainText('Not enough');
  let s = await st(page);
  expect(s.weapon.owned).not.toContain('spear');
  expect(s.coins).toBe(0);

  // with money
  await page.evaluate(() => (window as any).__lw.giveCoins(100));
  await page.click('[data-buy="spear"]');
  await expect(page.locator('#shop-msg')).toContainText('bought');
  s = await st(page);
  expect(s.coins).toBe(75);
  expect(s.weapon.owned).toContain('spear');
  expect(s.weapon.held).toBe('spear');
  await expect(page.locator('#shop-coins')).toContainText('75');
  await page.screenshot({ path: 'test-results/npc-shop.png' });

  // not twice
  await page.click('[data-buy="spear"]');
  await expect(page.locator('#shop-msg')).toContainText('already');
  expect((await st(page)).coins).toBe(75);

  // sell animal parts
  await page.evaluate(() => { const l = (window as any).__lw; l.givePart('boar_tusk', 2); l.givePart('cat_tooth', 1); });
  await page.click('[data-tab="sell"]');
  await page.click('[data-sell="boar_tusk"]');
  s = await st(page);
  expect(s.coins).toBe(78);
  expect(s.parts.boar_tusk).toBe(1);
  await page.click('[data-sell-all="cat_tooth"]');
  await page.click('[data-sell="boar_tusk"]');
  s = await st(page);
  expect(s.coins).toBe(78 + 5 + 3);
  expect(s.parts.boar_tusk).toBeUndefined();

  // close with Escape: game runs again
  await page.keyboard.press('Escape');
  await page.waitForTimeout(150);
  s = await st(page);
  expect(s.shopOpen).toBe(false);
  expect(s.dialogue.open).toBe(false);
  const t0 = s.time;
  await page.evaluate(() => (window as any).__lw.advance(0.5));
  expect((await st(page)).time).toBeGreaterThan(t0);
  expect(errors).toEqual([]);
});

test('picture: the chief talks', async ({ page }) => {
  const errors = await boot(page);
  await stand(page, 'arok');
  await page.evaluate(() => (window as any).__lw.setCamera(0.9, 0.25));
  await page.keyboard.press('KeyE');
  await page.keyboard.press('KeyE');
  await page.waitForTimeout(350);
  await page.screenshot({ path: 'test-results/npc-chief.png' });
  expect(errors).toEqual([]);
});
