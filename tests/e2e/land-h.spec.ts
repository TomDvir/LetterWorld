import { test, expect } from '@playwright/test';

const watch = (page: any) => {
  const errors: string[] = [];
  page.on('console', (m: any) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e: any) => errors.push(String(e)));
  return errors;
};
const ready = (page: any) => page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 60000 });
const st = (page: any) => page.evaluate(() => (window as any).__lw.state());
const URL = '/?empty=1&start=H&land=h';
const talkAll = async (page: any, id: string) => {
  await page.evaluate((i: string) => (window as any).__lw.standNear(i), id);
  await page.keyboard.press('KeyE');
  await expect(page.locator('#dialogue')).toBeVisible();
  for (let i = 0; i < 12 && await page.locator('#dialogue').isVisible(); i++) { await page.keyboard.press('KeyE'); await page.waitForTimeout(110); }
  await expect(page.locator('#dialogue')).toBeHidden();
};

test('start as the letter H: you wake up in Hula Village, the places are low in draw calls and nobody is stuck', async ({ page }) => {
  test.setTimeout(150000);
  const errors = watch(page);
  await page.goto(URL); await ready(page);
  let s = await st(page);
  expect(s.land).toBe('H'); expect(s.visual.belly).toBe('H');
  let worst = 0;
  for (const spot of ['h_village', 'h_beach', 'h_lagoon', 'h_tiki', 'h_jungle', 'h_trail', 'h_gate', 'h_volcano']) {
    await page.evaluate((n) => { const l = (window as any).__lw; l.teleportTo(n); l.setCamera(Math.PI * 0.95, 0.2); l.advance(0.5); }, spot);
    await page.waitForTimeout(200);
    s = await st(page); expect(s.land, spot).toBe('H');
    const info = await page.evaluate(() => (window as any).__lw.renderInfo()); worst = Math.max(worst, info.calls); expect(info.calls, spot).toBeLessThan(300);
  }
  console.log('Land of H worst draw calls', worst);
  const bad = await page.evaluate(() => {
    const l = (window as any).__lw; const out: string[] = []; const ps = l.sidePlaces();
    for (const name of ['conchs', 'flowers', 'boards', 'paddles', 'torches', 'nets', 'turtles', 'hGate', 'hVillageGuard', 'tikiGuard', 'flowerGuard', 'hBeachGuard', 'lagoonGuard', 'netGuard', 'turtleGuard']) {
      const list = ps[name]; for (const [i, p] of (Array.isArray(list) ? list : [list]).entries()) if (l.blockedAt(p.x, p.z)) out.push(name + i + ' is blocked');
    }
    for (const id of ['hoku', 'hana', 'halia', 'haku', 'hau', 'hiko', 'hina', 'hale', 'hulu', 'hemi']) { l.standNear(id); l.advance(0.1); if (l.heroStuck()) out.push('stuck next to ' + id); }
    return out;
  });
  expect(bad).toEqual([]);
  expect(errors).toEqual([]);
});

test("the Hakoa's volcano: Jiro gives the story, scrolls, samurai, and the Shogun gives the letter H and the Obsidian Blade", async ({ page }) => {
  test.setTimeout(150000);
  const errors = watch(page);
  await page.goto(URL); await ready(page);
  let s = await st(page);
  expect(s.side.hakoa.step).toBe(0);
  await talkAll(page, 'hoku');
  s = await st(page); expect(s.side.hakoa.step).toBe(1);
  await page.evaluate(() => { const l = (window as any).__lw; for (const p of l.sidePlaces().conchs) { l.teleport(p.x, p.z); l.advance(0.3); } });
  s = await st(page); expect(s.side.hakoa.step).toBe(2);
  await page.evaluate(() => { const l = (window as any).__lw; for (let i = 0; i < 6; i++) { l.spawnEnemyNear('islander', 0, -3); l.killNearestEnemy(); l.advance(0.2); } });
  s = await st(page); expect(s.side.hakoa.step).toBe(3);
  await page.evaluate(() => { const l = (window as any).__lw; l.setSideStep('hakoa', 7); l.advance(0.5); });
  let b = await page.evaluate(() => (window as any).__lw.hakoa()); expect(b).not.toBeNull(); expect(b.dead).toBe(false);
  await page.evaluate(() => { const l = (window as any).__lw; l.hurtHakoa(99999); l.advance(0.5); });
  b = await page.evaluate(() => (window as any).__lw.hakoa()); expect(b.dead).toBe(true);
  await talkAll(page, 'hoku');
  s = await st(page);
  expect(s.side.hakoa.done).toBe(true);
  expect(s.equipment.owned).toContain('H'); expect(s.weapon.owned).toContain('obsidian_blade');
  expect(errors).toEqual([]);
});

test('the ring in the Land of H takes you home to the Land of A', async ({ page }) => {
  test.setTimeout(100000);
  const errors = watch(page);
  await page.goto(URL); await ready(page);
  await page.evaluate(() => { const l = (window as any).__lw; const p = l.portalH(); l.teleport(p.x, p.z); l.advance(0.3); });
  await page.waitForTimeout(1500); await page.evaluate(() => (window as any).__lw.advance(1));
  expect((await st(page)).land).toBe('A');
  expect(errors).toEqual([]);
});

test('the Land of H is in the travel list: three letters open it', async ({ page }) => {
  test.setTimeout(100000);
  const errors = watch(page);
  await page.goto('/?empty=1&start=A&land=a'); await ready(page);
  expect(await page.evaluate(() => (window as any).__lw.travelLands().map((l: any) => l.id))).toContain('H');
  expect(await page.evaluate(() => (window as any).__lw.travelTo('H'))).toBe(true);
  await page.waitForTimeout(1500); await page.evaluate(() => (window as any).__lw.advance(1));
  expect((await st(page)).land).toBe('H');
  expect(errors).toEqual([]);
});
