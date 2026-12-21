import { test, expect } from '@playwright/test';

const watch = (page: any) => {
  const errors: string[] = [];
  page.on('console', (m: any) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e: any) => errors.push(String(e)));
  return errors;
};
const ready = (page: any) => page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 90000 });
const st = (page: any) => page.evaluate(() => (window as any).__lw.state());

test('everybody in the Land of B can be reached: walking to each person is not blocked by anything solid', async ({ page }) => {
  const errors = watch(page);
  await page.goto('/?b=1&empty=1&start=A'); await ready(page);
  const ids = ['bran', 'brea', 'brokk', 'bibi', 'bela', 'boris', 'bo', 'bronwen', 'barnaby', 'bruna'];
  for (const id of ids) {
    const r = await page.evaluate((i) => {
      const l = (window as any).__lw; const n = l.state().npcs.find((x: any) => x.id === i);
      l.teleport(n.x + 1.8, n.z + 1.8); l.advance(0.3);
      const h = l.state().hero;
      return { dx: h.x - (n.x + 1.8), dz: h.z - (n.z + 1.8), land: l.state().land, stuck: l.heroStuck() };
    }, id);
    expect(Math.hypot(r.dx, r.dz), id).toBeLessThan(0.3);
    expect(r.land).toBe('B'); expect(r.stuck, id).toBe(false);
  }
  expect(errors).toEqual([]);
});

test("Chief Bran and the villagers talk; Brea opens her market and sells the bronze sword and shield", async ({ page }) => {
  test.setTimeout(90000);
  const errors = watch(page);
  await page.goto('/?b=1&empty=1&start=A'); await ready(page);
  await page.evaluate(() => { const l = (window as any).__lw; l.teleportTo('b_moot'); l.standNear('bran'); l.giveCoins(300); l.advance(0.3); });
  await page.keyboard.press('KeyE');
  await expect(page.locator('#dialogue')).toBeVisible();
  let s = await st(page);
  expect(s.dialogue.speaker).toBe('Chief Bran'); expect(s.dialogue.line).toContain('Chief Bran');
  await page.screenshot({ path: 'test-results/b3-bran.png' });
  for (let i = 0; i < 9 && await page.locator('#dialogue').isVisible(); i++) { await page.keyboard.press('KeyE'); await page.waitForTimeout(120); }
  await expect(page.locator('#dialogue')).toBeHidden();
  await page.evaluate(() => (window as any).__lw.standNear('bibi'));
  await page.keyboard.press('KeyE');
  await expect(page.locator('#dialogue')).toBeVisible();
  expect((await st(page)).dialogue.speaker).toBe('Bibi');
  await page.keyboard.press('Escape');
  await page.evaluate(() => (window as any).__lw.standNear('brea'));
  await page.keyboard.press('KeyE');
  await expect(page.locator('#dialogue')).toBeVisible();
  await page.screenshot({ path: 'test-results/b3-brea.png' });
  for (let i = 0; i < 6 && !(await page.locator('[data-choice="shop"]').isVisible()); i++) { await page.keyboard.press('KeyE'); await page.waitForTimeout(120); }
  await page.click('[data-choice="shop"]');
  await expect(page.locator('#shop')).toBeVisible();
  for (const t of ["Brea's market", 'Bronze sword', 'Bronze spear', 'Hunting bow', 'Bronze shield']) await expect(page.locator('#shop')).toContainText(t);
  await page.screenshot({ path: 'test-results/b3-shop.png' });
  await page.click('[data-buy="bronze_sword"]');
  await page.click('[data-buy="bronze_shield"]');
  s = await st(page);
  expect(s.coins).toBe(300 - 30 - 70);
  expect(s.weapon.held).toBe('bronze_sword'); expect(s.gear).toContain('bronze_shield');
  await page.keyboard.press('Escape');
  expect(errors).toEqual([]);
});

test('a new game in the Land of B: Brokk wakes you up and gives the lesson', async ({ page }) => {
  test.setTimeout(120000);
  const errors = watch(page);
  await page.goto('/?b=1');
  await page.evaluate(() => localStorage.clear());
  await page.goto('/?b=1');
  await page.fill('#username', 'Tester'); await page.click('#new-game');
  await page.click('[data-pick="B"]');
  await ready(page);
  await page.waitForFunction(() => (window as any).__lw.state().zone === 'b_moot');
  let s = await st(page);
  expect(s.land).toBe('B'); expect(s.visual.belly).toBe('B'); expect(s.introGiver).toBe('brokk');
  await expect(page.locator('#dialogue')).toBeVisible({ timeout: 10000 });
  s = await st(page);
  expect(s.dialogue.speaker).toBe('Brokk'); expect(s.dialogue.line).toContain('Wake up');
  await page.screenshot({ path: 'test-results/b3-lesson.png' });
  for (let i = 0; i < 6; i++) { await page.keyboard.press('KeyE'); await page.waitForTimeout(120); }
  await expect(page.locator('#dialogue')).toBeHidden();
  await expect(page.locator('#tutorial')).toContainText("Brokk's lesson");
  await page.evaluate(() => (window as any).__lw.standNear('brokk'));        // the teacher himself does not count
  await page.keyboard.press('KeyE'); await page.waitForTimeout(150); await page.keyboard.press('Escape'); await page.waitForTimeout(150);
  expect((await st(page)).tutorial.tasks.find((t: any) => t.id === 'talk').done).toBe(false);
  await page.evaluate(() => (window as any).__lw.standNear('bibi'));
  await page.keyboard.press('KeyE'); await page.waitForTimeout(150); await page.keyboard.press('Escape'); await page.waitForTimeout(200);
  expect((await st(page)).tutorial.tasks.find((t: any) => t.id === 'talk').done).toBe(true);
  expect(errors).toEqual([]);
});

test('the people look Bronze Age: pictures of Bran, Brea, Brokk and Bibi', async ({ page }) => {
  const errors = watch(page);
  await page.goto('/?b=1&empty=1&start=A'); await ready(page);
  for (const id of ['brokk', 'bibi', 'bela']) {
    await page.evaluate((i) => { const l = (window as any).__lw; l.standNear(i); const n = l.state().npcs.find((x: any) => x.id === i); const h = l.state().hero; l.setCamera(Math.atan2(h.x - n.x, h.z - n.z), 0.18); l.advance(0.5); }, id);
    await page.waitForTimeout(300);
    await page.screenshot({ path: `test-results/b3-${id}.png` });
  }
  expect(errors).toEqual([]);
});
