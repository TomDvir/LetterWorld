import { test, expect } from '@playwright/test';

const watch = (page: any) => {
  const errors: string[] = [];
  page.on('console', (m: any) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e: any) => errors.push(String(e)));
  return errors;
};
const ready = (page: any) => page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 60000 });
const st = (page: any) => page.evaluate(() => (window as any).__lw.state());
const URL = '/?empty=1&start=J&land=j';
const talkAll = async (page: any, id: string) => {
  await page.evaluate((i: string) => (window as any).__lw.standNear(i), id);
  await page.keyboard.press('KeyE');
  await expect(page.locator('#dialogue')).toBeVisible();
  for (let i = 0; i < 12 && await page.locator('#dialogue').isVisible(); i++) { await page.keyboard.press('KeyE'); await page.waitForTimeout(110); }
  await expect(page.locator('#dialogue')).toBeHidden();
};

test('start as the letter J: you wake up in Jiro Village, the places are low in draw calls and nobody is stuck', async ({ page }) => {
  test.setTimeout(150000);
  const errors = watch(page);
  await page.goto(URL); await ready(page);
  let s = await st(page);
  expect(s.land).toBe('J'); expect(s.visual.belly).toBe('J');
  let worst = 0;
  for (const spot of ['j_village', 'j_dojo', 'j_paddy', 'j_temple', 'j_bamboo', 'j_cherry', 'j_gate', 'j_castle']) {
    await page.evaluate((n) => { const l = (window as any).__lw; l.teleportTo(n); l.setCamera(Math.PI * 0.95, 0.2); l.advance(0.5); }, spot);
    await page.waitForTimeout(200);
    s = await st(page); expect(s.land, spot).toBe('J');
    const info = await page.evaluate(() => (window as any).__lw.renderInfo()); worst = Math.max(worst, info.calls); expect(info.calls, spot).toBeLessThan(300);
  }
  console.log('Land of J worst draw calls', worst);
  const bad = await page.evaluate(() => {
    const l = (window as any).__lw; const out: string[] = []; const ps = l.sidePlaces();
    for (const name of ['scrolls', 'leaves', 'dojoLanterns', 'pots', 'shrineLamps', 'kites', 'gateFlag', 'jVillageGuard', 'templeGuard', 'dojoGuard', 'paddyGuard', 'kiteGuard', 'teaGuard']) {
      const list = ps[name]; for (const [i, p] of (Array.isArray(list) ? list : [list]).entries()) if (l.blockedAt(p.x, p.z)) out.push(name + i + ' is blocked');
    }
    for (const id of ['jiro', 'jun', 'junko', 'jubei', 'jin', 'jiko', 'jade', 'jomon']) { l.standNear(id); l.advance(0.1); if (l.heroStuck()) out.push('stuck next to ' + id); }
    return out;
  });
  expect(bad).toEqual([]);
  expect(errors).toEqual([]);
});

test("the Shogun's Gate: Jiro gives the story, scrolls, samurai, and the Shogun gives the letter J and the Jade Katana", async ({ page }) => {
  test.setTimeout(150000);
  const errors = watch(page);
  await page.goto(URL); await ready(page);
  let s = await st(page);
  expect(s.side.shogun.step).toBe(0);
  await talkAll(page, 'jiro');
  s = await st(page); expect(s.side.shogun.step).toBe(1);
  await page.evaluate(() => { const l = (window as any).__lw; for (const p of l.sidePlaces().scrolls) { l.teleport(p.x, p.z); l.advance(0.3); } });
  s = await st(page); expect(s.side.shogun.step).toBe(2);
  await page.evaluate(() => { const l = (window as any).__lw; for (let i = 0; i < 6; i++) { l.spawnEnemyNear('samurai', 0, -3); l.killNearestEnemy(); l.advance(0.2); } });
  s = await st(page); expect(s.side.shogun.step).toBe(3);
  await page.evaluate(() => { const l = (window as any).__lw; l.setSideStep('shogun', 7); l.advance(0.5); });
  let b = await page.evaluate(() => (window as any).__lw.shogun()); expect(b).not.toBeNull(); expect(b.dead).toBe(false);
  await page.evaluate(() => { const l = (window as any).__lw; l.hurtShogun(99999); l.advance(0.5); });
  b = await page.evaluate(() => (window as any).__lw.shogun()); expect(b.dead).toBe(true);
  await talkAll(page, 'jiro');
  s = await st(page);
  expect(s.side.shogun.done).toBe(true);
  expect(s.equipment.owned).toContain('J'); expect(s.weapon.owned).toContain('jade_katana');
  expect(errors).toEqual([]);
});

test('the ring in the Land of J takes you home to the Land of A', async ({ page }) => {
  test.setTimeout(100000);
  const errors = watch(page);
  await page.goto(URL); await ready(page);
  await page.evaluate(() => { const l = (window as any).__lw; const p = l.portalJ(); l.teleport(p.x, p.z); l.advance(0.3); });
  await page.waitForTimeout(1500); await page.evaluate(() => (window as any).__lw.advance(1));
  expect((await st(page)).land).toBe('A');
  expect(errors).toEqual([]);
});

test('the Land of J is in the travel list: three letters open it', async ({ page }) => {
  test.setTimeout(100000);
  const errors = watch(page);
  await page.goto('/?empty=1&start=A&land=a'); await ready(page);
  expect(await page.evaluate(() => (window as any).__lw.travelLands().map((l: any) => l.id))).toContain('J');
  expect(await page.evaluate(() => (window as any).__lw.travelTo('J'))).toBe(false);          // only one letter yet
  await page.evaluate(() => { const l = (window as any).__lw; l.giveLetter('B'); l.giveLetter('C'); });
  expect(await page.evaluate(() => (window as any).__lw.travelTo('J'))).toBe(true);
  await page.waitForTimeout(1500); await page.evaluate(() => (window as any).__lw.advance(1));
  expect((await st(page)).land).toBe('J');
  expect(errors).toEqual([]);
});
