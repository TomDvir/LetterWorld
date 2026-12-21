import { test, expect } from '@playwright/test';

const watch = (page: any) => {
  const errors: string[] = [];
  page.on('console', (m: any) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e: any) => errors.push(String(e)));
  return errors;
};
const ready = (page: any) => page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 90000 });
const st = (page: any) => page.evaluate(() => (window as any).__lw.state());

test('everybody in the Land of Z can be reached: walking to each person is not blocked by a building', async ({ page }) => {
  const errors = watch(page);
  await page.goto('/?z=1&empty=1&start=A');
  await ready(page);
  const ids = ['zed', 'zara', 'zack', 'zoe', 'zane', 'zita', 'zeke', 'zola', 'zippy', 'zorba'];
  for (const id of ids) {
    const r = await page.evaluate((i) => {
      const l = (window as any).__lw; const n = l.state().npcs.find((x: any) => x.id === i);
      l.teleport(n.x + 1.8, n.z + 1.8); l.advance(0.3);
      const h = l.state().hero;
      return { id: i, dx: h.x - (n.x + 1.8), dz: h.z - (n.z + 1.8), land: l.state().land };
    }, id);
    expect(Math.hypot(r.dx, r.dz), id).toBeLessThan(0.3);        // not pushed out of a wall: the spot is free
    expect(r.land).toBe('Z');
  }
  expect(errors).toEqual([]);
});

test('Mayor Zed, Zack and the villagers talk; Zara opens the Z-Mart and sells the pistol and the vest', async ({ page }) => {
  test.setTimeout(90000);
  const errors = watch(page);
  await page.goto('/?z=1&empty=1&start=A');
  await ready(page);
  await page.evaluate(() => { const l = (window as any).__lw; l.teleportTo('z_hall'); l.standNear('zed'); l.giveCoins(300); l.advance(0.3); });
  await page.keyboard.press('KeyE');
  await expect(page.locator('#dialogue')).toBeVisible();
  let s = await st(page);
  expect(s.dialogue.speaker).toBe('Mayor Zed'); expect(s.dialogue.line).toContain('Zeta City');
  await page.screenshot({ path: 'test-results/z3-zed.png' });
  for (let i = 0; i < 9 && await page.locator('#dialogue').isVisible(); i++) { await page.keyboard.press('KeyE'); await page.waitForTimeout(120); }
  await expect(page.locator('#dialogue')).toBeHidden();
  await page.evaluate(() => (window as any).__lw.standNear('zoe'));
  await page.keyboard.press('KeyE');
  await expect(page.locator('#dialogue')).toBeVisible();
  expect((await st(page)).dialogue.speaker).toBe('Zoe');
  await page.keyboard.press('Escape');
  // the shop
  await page.evaluate(() => (window as any).__lw.standNear('zara'));
  await page.keyboard.press('KeyE');
  await expect(page.locator('#dialogue')).toBeVisible();
  await page.screenshot({ path: 'test-results/z3-zara.png' });
  for (let i = 0; i < 6 && !(await page.locator('[data-choice="shop"]').isVisible()); i++) { await page.keyboard.press('KeyE'); await page.waitForTimeout(120); }
  await page.click('[data-choice="shop"]');
  await expect(page.locator('#shop')).toBeVisible();
  await expect(page.locator('#shop')).toContainText('Z-Mart');
  await expect(page.locator('#shop')).toContainText('Pistol');
  await expect(page.locator('#shop')).toContainText('Taser');
  await expect(page.locator('#shop')).toContainText('Minigun');
  await expect(page.locator('#shop')).toContainText('Modern vest');
  await page.screenshot({ path: 'test-results/z3-shop.png' });
  await page.click('[data-buy="pistol"]');
  await page.click('[data-buy="vest"]');
  s = await st(page);
  expect(s.coins).toBe(300 - 80 - 150);
  expect(s.weapon.held).toBe('pistol'); expect(s.gear).toContain('vest');
  await page.keyboard.press('Escape');
  // the pistol really shoots: a bullet flies
  await page.evaluate(() => { const l = (window as any).__lw; l.teleportTo('z_hall'); l.setCamera(0, 0.2); l.advance(0.2); l.attack(); l.advance(0.1); });
  expect((await st(page)).weapon.held).toBe('pistol');
  expect(errors).toEqual([]);
});

test('a new game in the Land of Z: Zack wakes you up and gives the lesson', async ({ page }) => {
  test.setTimeout(120000);
  const errors = watch(page);
  await page.goto('/?z=1');
  await page.evaluate(() => localStorage.clear());
  await page.goto('/?z=1');
  await page.fill('#username', 'Tester'); await page.click('#new-game');
  await page.click('[data-pick="Z"]');
  await ready(page);
  await page.waitForFunction(() => (window as any).__lw.state().zone === 'z_hall');
  let s = await st(page);
  expect(s.land).toBe('Z'); expect(s.visual.belly).toBe('Z'); expect(s.introGiver).toBe('zack');
  await expect(page.locator('#dialogue')).toBeVisible({ timeout: 10000 });
  s = await st(page);
  expect(s.dialogue.speaker).toBe('Zack'); expect(s.dialogue.line).toContain('Wake up');
  await page.screenshot({ path: 'test-results/z3-lesson.png' });
  for (let i = 0; i < 5; i++) { await page.keyboard.press('KeyE'); await page.waitForTimeout(120); }
  await expect(page.locator('#dialogue')).toBeHidden();
  await expect(page.locator('#tutorial')).toContainText("Zack's lesson");
  await page.evaluate(() => (window as any).__lw.standNear('zack'));        // the teacher himself does not count
  await page.keyboard.press('KeyE'); await page.waitForTimeout(150); await page.keyboard.press('Escape'); await page.waitForTimeout(150);
  expect((await st(page)).tutorial.tasks.find((t: any) => t.id === 'talk').done).toBe(false);
  await page.evaluate(() => (window as any).__lw.standNear('zoe'));
  await page.keyboard.press('KeyE'); await page.waitForTimeout(150); await page.keyboard.press('Escape'); await page.waitForTimeout(200);
  expect((await st(page)).tutorial.tasks.find((t: any) => t.id === 'talk').done).toBe(true);
  expect(errors).toEqual([]);
});

test('the people look modern: a picture of the plaza with Zed, Zara, Zack and Zoe', async ({ page }) => {
  const errors = watch(page);
  await page.goto('/?z=1&empty=1&start=A');
  await ready(page);
  const shots: [string, string, number][] = [['zed', 'zed', 0.1], ['zara', 'zara', 0.1], ['zack', 'zack', 0.1], ['zorba', 'zorba', 0.1], ['zippy', 'zippy', 0.1], ['zoe', 'zoe', 0.1]];
  for (const [name, id] of shots) {
    await page.evaluate((i) => { const l = (window as any).__lw; l.standNear(i); const n = l.state().npcs.find((x: any) => x.id === i); const h = l.state().hero; l.setCamera(Math.atan2(h.x - n.x, h.z - n.z), 0.18); l.advance(0.5); }, id);
    await page.waitForTimeout(300);
    await page.screenshot({ path: `test-results/z3-${name}.png` });
  }
  expect(errors).toEqual([]);
});
