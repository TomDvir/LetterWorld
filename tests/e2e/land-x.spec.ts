import { test, expect } from '@playwright/test';

const watch = (page: any) => {
  const errors: string[] = [];
  page.on('console', (m: any) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e: any) => errors.push(String(e)));
  return errors;
};
const ready = (page: any) => page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 60000 });
const st = (page: any) => page.evaluate(() => (window as any).__lw.state());
const URL = '/?empty=1&start=X&land=x';
const talkAll = async (page: any, id: string) => {
  await page.evaluate((i: string) => (window as any).__lw.standNear(i), id);
  await page.keyboard.press('KeyE');
  await expect(page.locator('#dialogue')).toBeVisible();
  for (let i = 0; i < 12 && await page.locator('#dialogue').isVisible(); i++) { await page.keyboard.press('KeyE'); await page.waitForTimeout(110); }
  await expect(page.locator('#dialogue')).toBeHidden();
};

test('start as the letter X: you wake up in Xeno Base, the places are low in draw calls and nobody is stuck', async ({ page }) => {
  test.setTimeout(150000);
  const errors = watch(page);
  await page.goto(URL); await ready(page);
  let s = await st(page);
  expect(s.land).toBe('X'); expect(s.visual.belly).toBe('X');
  let worst = 0;
  for (const spot of ['x_town', 'x_field', 'x_lake', 'x_hill', 'x_crash', 'x_road', 'x_gate', 'x_ship']) {
    await page.evaluate((n) => { const l = (window as any).__lw; l.teleportTo(n); l.setCamera(Math.PI * 0.95, 0.2); l.advance(0.5); }, spot);
    await page.waitForTimeout(200);
    s = await st(page); expect(s.land, spot).toBe('X');
    const info = await page.evaluate(() => (window as any).__lw.renderInfo()); worst = Math.max(worst, info.calls); expect(info.calls, spot).toBeLessThan(300);
  }
  console.log('Land of X worst draw calls', worst);
  const bad = await page.evaluate(() => {
    const l = (window as any).__lw; const out: string[] = []; const ps = l.sidePlaces();
    for (const name of ['xcores', 'xcrystals', 'xpods', 'xprobes', 'xgadgets', 'xslimes', 'xsamples', 'xGate', 'xTownGuard', 'xrayGuard', 'crystalGuard', 'podGuard', 'probeGuard', 'slimeGuard', 'sampleGuard']) {
      const list = ps[name]; for (const [i, p] of (Array.isArray(list) ? list : [list]).entries()) if (l.blockedAt(p.x, p.z)) out.push(name + i + ' is blocked');
    }
    for (const id of ['xena', 'xavi', 'xander', 'xia', 'xan', 'xiu', 'xyla', 'xerxes', 'xixi', 'xolo']) { l.standNear(id); l.advance(0.1); if (l.heroStuck()) out.push('stuck next to ' + id); }
    return out;
  });
  expect(bad).toEqual([]);
  expect(errors).toEqual([]);
});

test("Xarg's Mothership: Xena gives the story, the power cores, xeno drones, and Xarg gives the letter X and the Quantum Blade", async ({ page }) => {
  test.setTimeout(150000);
  const errors = watch(page);
  await page.goto(URL); await ready(page);
  let s = await st(page);
  expect(s.side.xarg.step).toBe(0);
  await talkAll(page, 'xena');
  s = await st(page); expect(s.side.xarg.step).toBe(1);
  await page.evaluate(() => { const l = (window as any).__lw; for (const p of l.sidePlaces().xcores) { l.teleport(p.x, p.z); l.advance(0.3); } });
  s = await st(page); expect(s.side.xarg.step).toBe(2);
  await page.evaluate(() => { const l = (window as any).__lw; for (let i = 0; i < 6; i++) { l.spawnEnemyNear('xenodrone', 0, -3); l.killNearestEnemy(); l.advance(0.2); } });
  s = await st(page); expect(s.side.xarg.step).toBe(3);
  await page.evaluate(() => { const l = (window as any).__lw; l.setSideStep('xarg', 7); l.advance(0.5); });
  let b = await page.evaluate(() => (window as any).__lw.xarg()); expect(b).not.toBeNull(); expect(b.dead).toBe(false);
  await page.evaluate(() => { const l = (window as any).__lw; l.hurtXarg(99999); l.advance(0.5); });
  b = await page.evaluate(() => (window as any).__lw.xarg()); expect(b.dead).toBe(true);
  await talkAll(page, 'xena');
  s = await st(page);
  expect(s.side.xarg.done).toBe(true);
  expect(s.equipment.owned).toContain('X'); expect(s.weapon.owned).toContain('quantum_blade');
  expect(errors).toEqual([]);
});

test('the ring in the Land of X takes you home to the Land of A', async ({ page }) => {
  test.setTimeout(100000);
  const errors = watch(page);
  await page.goto(URL); await ready(page);
  await page.evaluate(() => { const l = (window as any).__lw; const p = l.portalX(); l.teleport(p.x, p.z); l.advance(0.3); });
  await page.waitForTimeout(1500); await page.evaluate(() => (window as any).__lw.advance(1));
  expect((await st(page)).land).toBe('A');
  expect(errors).toEqual([]);
});

test('the Land of X is in the travel list: three letters open it', async ({ page }) => {
  test.setTimeout(100000);
  const errors = watch(page);
  await page.goto('/?empty=1&start=A&land=a'); await ready(page);
  expect(await page.evaluate(() => (window as any).__lw.travelLands().map((l: any) => l.id))).toContain('X');
  expect(await page.evaluate(() => (window as any).__lw.travelTo('X'))).toBe(true);
  await page.waitForTimeout(1500); await page.evaluate(() => (window as any).__lw.advance(1));
  expect((await st(page)).land).toBe('X');
  expect(errors).toEqual([]);
});
