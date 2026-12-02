import { test, expect } from '@playwright/test';

const watch = (page: any) => {
  const errors: string[] = [];
  page.on('console', (m: any) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e: any) => errors.push(String(e)));
  return errors;
};
const ready = (page: any) => page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 40000 });
const st = (page: any) => page.evaluate(() => (window as any).__lw.state());
const stand = (page: any, id: string) => page.evaluate((i: string) => { const l = (window as any).__lw; l.standNear(i); l.advance(0.2); }, id);
const E = async (page: any) => { await page.keyboard.press('KeyE'); await page.waitForTimeout(130); };
const open = (page: any) => page.goto('/?lands=1&empty=1&start=A');

test('the people of the Land of C: the cast is there, everyone is a letter C with a name starting with C', async ({ page }) => {
  const errors = watch(page);
  await open(page); await ready(page);
  const s = await st(page);
  const c = s.npcs.filter((n: any) => n.land === 'C');
  expect(c.map((n: any) => n.name).sort()).toEqual(['Caesar Cato', 'Cassia', 'Cassian', 'Cassius', 'Cato the Baker', 'Celia', 'Cleo', 'Clio', 'Cora', 'Cornelius', 'Cyrus']);
  for (const n of c) { expect(n.name[0], n.name).toBe('C'); expect(n.letter).toBe('C'); }
  for (const n of s.npcs.filter((n: any) => n.land === 'A')) { expect(n.name.replace(/^Chief /, '')[0]).toBe('A'); expect(n.letter).toBe('A'); }
  expect(errors).toEqual([]);
});

test('talking: Caesar Cato says his words and they change as the story goes on; Clio is funny', async ({ page }) => {
  const errors = watch(page);
  await open(page); await ready(page);
  await stand(page, 'caesar');
  await expect(page.locator('#prompt')).toContainText('Caesar Cato');
  await page.keyboard.press('KeyE');
  await expect(page.locator('#dialogue-text')).toContainText('Salve');
  await E(page); await expect(page.locator('#dialogue-text')).toContainText('Great Games');
  await E(page); await expect(page.locator('#dialogue-text')).toContainText('letter C');
  await E(page);
  await expect(page.locator('#dialogue')).toBeHidden();
  for (const [step, word] of [[2, 'wolves'], [3, 'helmet'], [4, 'three rounds'], [5, 'Crassus'], [6, 'hero']] as const) {
    await page.evaluate((n) => (window as any).__lw.setQuestStepC(n), step);
    await page.keyboard.press('KeyE');
    await expect(page.locator('#dialogue-text')).toContainText(word);
    await page.keyboard.press('Escape'); await page.waitForTimeout(100);
  }
  await page.evaluate(() => (window as any).__lw.setQuestStepC(0));
  await stand(page, 'clio');
  await page.keyboard.press('KeyE');
  await expect(page.locator('#dialogue-text')).toContainText('snail');
  await page.screenshot({ path: 'test-results/c3-clio.png' });
  await page.keyboard.press('Escape');
  // the Land of A people still talk about the Land of A story
  await page.evaluate(() => (window as any).__lw.standNear('arok'));
  await page.keyboard.press('KeyE');
  await expect(page.locator('#dialogue-text')).toContainText('Welcome');
  expect(errors).toEqual([]);
});

test("Cassia's market: buy the gladius, pilum, bow and the big shield; wolf pelts sell; her list is Roman, not stone-age", async ({ page }) => {
  const errors = watch(page);
  await open(page); await ready(page);
  await page.evaluate(() => { const l = (window as any).__lw; l.giveCoins(300); l.standNear('cassia'); l.setCamera(Math.PI / 2 + 0.2, 0.25); l.advance(0.2); });
  await page.keyboard.press('KeyE'); await expect(page.locator('#dialogue-text')).toContainText('Welcome to Cassia');
  await E(page); await E(page);
  await page.waitForTimeout(150);
  await page.click('[data-choice="shop"]');
  await expect(page.locator('#shop')).toBeVisible();
  await expect(page.locator('#shop')).toContainText("Cassia's market");
  for (const id of ['gladius', 'pilum', 'bow', 'shield']) await expect(page.locator(`[data-buy="${id}"]`)).toBeVisible();
  for (const id of ['spear', 'sling', 'axe', 'club_plus']) await expect(page.locator(`[data-buy="${id}"]`)).toHaveCount(0);   // Land of A things are not sold here
  await page.screenshot({ path: 'test-results/c3-shop.png' });
  let coins = 300;
  for (const [id, price] of [['gladius', 40], ['pilum', 55], ['bow', 70], ['shield', 90]] as const) {
    await page.click(`[data-buy="${id}"]`);
    coins -= price;
    const s = await st(page);
    expect(s.coins, id).toBe(coins);
    if (id === 'shield') expect(s.gear).toContain('shield'); else { expect(s.weapon.owned, id).toContain(id); expect(s.weapon.held, id).toBe(id); }
  }
  await expect(page.locator('#shop-msg')).toContainText('Big Roman shield');
  await page.click('[data-buy="bow"]');
  await expect(page.locator('#shop-msg')).toContainText('already');
  expect((await st(page)).coins).toBe(coins);
  // the shield works: a hit of 20 hurts 15
  expect((await st(page)).armor).toBe(0.75);
  // selling wolf pelts
  await page.evaluate(() => (window as any).__lw.givePart('wolf_pelt', 3));
  await page.click('[data-tab="sell"]');
  await page.click('[data-sell="wolf_pelt"]');
  expect((await st(page)).coins).toBe(coins + 4);
  await page.click('[data-sell-all="wolf_pelt"]');
  expect((await st(page)).coins).toBe(coins + 12);
  await page.keyboard.press('Escape');
  const dealt = await page.evaluate(() => (window as any).__lw.damageHero(20));
  expect(dealt).toBe(15);
  expect(errors).toEqual([]);
});

test("too poor at Cassia's market; Anka's shop in the Land of A still sells her own things", async ({ page }) => {
  const errors = watch(page);
  await open(page); await ready(page);
  await stand(page, 'cassia');
  await page.keyboard.press('KeyE'); await E(page); await E(page); await page.waitForTimeout(150);
  await page.click('[data-choice="shop"]');
  await page.click('[data-buy="shield"]');
  await expect(page.locator('#shop-msg')).toContainText('Not enough');
  expect((await st(page)).gear).toEqual([]);
  await page.keyboard.press('Escape');
  await page.evaluate(() => { const l = (window as any).__lw; l.giveCoins(100); l.standNear('anka'); l.advance(0.1); });
  await page.keyboard.press('KeyE'); await E(page); await E(page); await page.waitForTimeout(150);
  await page.click('[data-choice="shop"]');
  await expect(page.locator('#shop')).toContainText("Anka's shop");
  for (const id of ['club_plus', 'spear', 'sling', 'axe']) await expect(page.locator(`[data-buy="${id}"]`)).toBeVisible();
  for (const id of ['gladius', 'pilum', 'bow', 'shield']) await expect(page.locator(`[data-buy="${id}"]`)).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('the Roman weapons really hit: gladius 14 close up, pilum 16 and bow 10 from afar, nothing beyond their range', async ({ page }) => {
  const errors = watch(page);
  await open(page); await ready(page);
  let shot = 0;
  const hit = (weapon: string, dist: number) => page.evaluate(([w, d, n]: any) => {
    const l = (window as any).__lw;
    l.teleportTo('meadow'); l.giveWeapon(w); l.holdWeapon(w);
    const yaw = n * 1.0;                       // every shot goes in its own direction, so old dummies are never in the way
    l.setCamera(yaw, 0.3); l.advance(1.2);
    const h = l.state().hero;
    l.spawnDummy(h.x - Math.sin(yaw) * d, h.z - Math.cos(yaw) * d);
    l.attack(); l.advance(2);
    const t = l.state().targets.filter((x: any) => x.kind === 'dummy').pop();
    return 100 - t.hp;
  }, [weapon, dist, shot++]);
  expect(await hit('gladius', 1.8)).toBe(14);
  expect(await hit('gladius', 4.5)).toBe(0);             // out of reach
  expect(await hit('pilum', 15)).toBe(16);
  expect(await hit('pilum', 22)).toBe(0);                // beyond 18 m
  expect(await hit('bow', 26)).toBe(10);
  expect(await hit('bow', 34)).toBe(0);                  // beyond 30 m
  expect(errors).toEqual([]);
});

test('the shield and the new weapons are kept when you save and come back', async ({ page }) => {
  const errors = watch(page);
  await open(page); await ready(page);
  await page.evaluate(() => { const l = (window as any).__lw; l.giveCoins(400); l.standNear('cassia'); l.advance(0.1); });
  await page.keyboard.press('KeyE'); await E(page); await E(page); await page.waitForTimeout(150);
  await page.click('[data-choice="shop"]');
  await page.click('[data-buy="gladius"]'); await page.click('[data-buy="shield"]');
  await page.keyboard.press('Escape');
  await page.evaluate(() => (window as any).__lw.save());
  await page.goto('/'); await page.click('#continue'); await ready(page);
  const s = await st(page);
  expect(s.gear).toEqual(['shield']);
  expect(s.armor).toBe(0.75);
  expect(s.weapon.owned).toContain('gladius');
  expect(s.weapon.held).toBe('gladius');
  expect(s.land).toBe('C');
  expect(errors).toEqual([]);
});

test('pictures of the people', async ({ page }) => {
  const errors = watch(page);
  await open(page); await ready(page);
  await page.evaluate(() => { const l = (window as any).__lw; l.teleport(1500, 24); l.setCamera(0, 0.28); l.advance(0.5); });
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'test-results/c3-forum-people.png' });
  await page.evaluate(() => { const l = (window as any).__lw; l.standNear('cassia'); l.setCamera(Math.PI / 2 + 0.3, 0.25); l.advance(0.3); });
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'test-results/c3-stall.png' });
  await page.evaluate(() => { const l = (window as any).__lw; l.standNear('cornelius'); l.setCamera(0.4, 0.22); l.advance(0.3); });
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'test-results/c3-cornelius.png' });
  await page.evaluate(() => { const l = (window as any).__lw; l.standNear('caesar'); l.setCamera(0.5, 0.22); l.advance(0.3); });
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'test-results/c3-caesar.png' });
  expect(errors).toEqual([]);
});
