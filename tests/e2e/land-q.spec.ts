import { test, expect } from '@playwright/test';

const watch = (page: any) => {
  const errors: string[] = [];
  page.on('console', (m: any) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e: any) => errors.push(String(e)));
  return errors;
};
const ready = (page: any) => page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 60000 });
const st = (page: any) => page.evaluate(() => (window as any).__lw.state());
const URL = '/?empty=1&start=Q&land=q';
const talkAll = async (page: any, id: string) => {
  await page.evaluate((i: string) => (window as any).__lw.standNear(i), id);
  await page.keyboard.press('KeyE');
  await expect(page.locator('#dialogue')).toBeVisible();
  for (let i = 0; i < 12 && await page.locator('#dialogue').isVisible(); i++) { await page.keyboard.press('KeyE'); await page.waitForTimeout(110); }
  await expect(page.locator('#dialogue')).toBeHidden();
};

test('start as the letter Q: you wake up in Qadira Village, the places are low in draw calls and nobody is stuck', async ({ page }) => {
  test.setTimeout(150000);
  const errors = watch(page);
  await page.goto(URL); await ready(page);
  let s = await st(page);
  expect(s.land).toBe('Q'); expect(s.visual.belly).toBe('Q');
  let worst = 0;
  for (const spot of ['q_town', 'q_dunes', 'q_oasis', 'q_pyramid', 'q_quarry', 'q_road', 'q_gate', 'q_tomb']) {
    await page.evaluate((n) => { const l = (window as any).__lw; l.teleportTo(n); l.setCamera(Math.PI * 0.95, 0.2); l.advance(0.5); }, spot);
    await page.waitForTimeout(200);
    s = await st(page); expect(s.land, spot).toBe('Q');
    const info = await page.evaluate(() => (window as any).__lw.renderInfo()); worst = Math.max(worst, info.calls); expect(info.calls, spot).toBeLessThan(300);
  }
  console.log('Land of Q worst draw calls', worst);
  const bad = await page.evaluate(() => {
    const l = (window as any).__lw; const out: string[] = []; const ps = l.sidePlaces();
    for (const name of ['qscarabs', 'qjars', 'qtablets', 'qlotus', 'qtorches', 'qpapyrus', 'qcats', 'qGate', 'qTownGuard', 'pyrGuard', 'jarGuard', 'tabletGuard', 'lotusGuard', 'scrollGuard', 'catGuard']) {
      const list = ps[name]; for (const [i, p] of (Array.isArray(list) ? list : [list]).entries()) if (l.blockedAt(p.x, p.z)) out.push(name + i + ' is blocked');
    }
    for (const id of ['qira', 'qalima', 'qadir', 'qasim', 'qamar', 'qetu', 'qiana', 'quentin', 'quico', 'qorin']) { l.standNear(id); l.advance(0.1); if (l.heroStuck()) out.push('stuck next to ' + id); }
    return out;
  });
  expect(bad).toEqual([]);
  expect(errors).toEqual([]);
});

test("Qazar's Tomb: Qira gives the story, the golden scarabs, tomb mummies, and Qazar gives the letter Q and the Scarab Blade", async ({ page }) => {
  test.setTimeout(150000);
  const errors = watch(page);
  await page.goto(URL); await ready(page);
  let s = await st(page);
  expect(s.side.qazar.step).toBe(0);
  await talkAll(page, 'qira');
  s = await st(page); expect(s.side.qazar.step).toBe(1);
  await page.evaluate(() => { const l = (window as any).__lw; for (const p of l.sidePlaces().qscarabs) { l.teleport(p.x, p.z); l.advance(0.3); } });
  s = await st(page); expect(s.side.qazar.step).toBe(2);
  await page.evaluate(() => { const l = (window as any).__lw; for (let i = 0; i < 6; i++) { l.spawnEnemyNear('tombmummy', 0, -3); l.killNearestEnemy(); l.advance(0.2); } });
  s = await st(page); expect(s.side.qazar.step).toBe(3);
  await page.evaluate(() => { const l = (window as any).__lw; l.setSideStep('qazar', 7); l.advance(0.5); });
  let b = await page.evaluate(() => (window as any).__lw.qazar()); expect(b).not.toBeNull(); expect(b.dead).toBe(false);
  await page.evaluate(() => { const l = (window as any).__lw; l.hurtQazar(99999); l.advance(0.5); });
  b = await page.evaluate(() => (window as any).__lw.qazar()); expect(b.dead).toBe(true);
  await talkAll(page, 'qira');
  s = await st(page);
  expect(s.side.qazar.done).toBe(true);
  expect(s.equipment.owned).toContain('Q'); expect(s.weapon.owned).toContain('scarab_blade');
  expect(errors).toEqual([]);
});

test('the ring in the Land of Q takes you home to the Land of A', async ({ page }) => {
  test.setTimeout(100000);
  const errors = watch(page);
  await page.goto(URL); await ready(page);
  await page.evaluate(() => { const l = (window as any).__lw; const p = l.portalQ(); l.teleport(p.x, p.z); l.advance(0.3); });
  await page.waitForTimeout(1500); await page.evaluate(() => (window as any).__lw.advance(1));
  expect((await st(page)).land).toBe('A');
  expect(errors).toEqual([]);
});

test('the Land of Q is in the travel list: three letters open it', async ({ page }) => {
  test.setTimeout(100000);
  const errors = watch(page);
  await page.goto('/?empty=1&start=A&land=a'); await ready(page);
  expect(await page.evaluate(() => (window as any).__lw.travelLands().map((l: any) => l.id))).toContain('Q');
  expect(await page.evaluate(() => (window as any).__lw.travelTo('Q'))).toBe(true);
  await page.waitForTimeout(1500); await page.evaluate(() => (window as any).__lw.advance(1));
  expect((await st(page)).land).toBe('Q');
  expect(errors).toEqual([]);
});
