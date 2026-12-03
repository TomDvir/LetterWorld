import { test, expect } from '@playwright/test';

const watch = (page: any) => {
  const errors: string[] = [];
  page.on('console', (m: any) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e: any) => errors.push(String(e)));
  return errors;
};
const ready = (page: any) => page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 40000 });
const st = (page: any) => page.evaluate(() => (window as any).__lw.state());
const talkAll = async (page: any, id: string) => {
  await page.evaluate((i: string) => (window as any).__lw.standNear(i), id);
  await page.keyboard.press('KeyE');
  await expect(page.locator('#dialogue')).toBeVisible();
  for (let i = 0; i < 12 && await page.locator('#dialogue').isVisible(); i++) { await page.keyboard.press('KeyE'); await page.waitForTimeout(100); }
  await expect(page.locator('#dialogue')).toBeHidden();
};
const kills = (page: any, type: string, n: number) => page.evaluate(([t, count]: [string, number]) => {
  const l = (window as any).__lw;
  for (let i = 0; i < count; i++) { l.spawnEnemyNear(t, 0, -3); l.killNearestEnemy(); l.advance(0.2); }
}, [type, n]);
const URL = '/?f=1&e=1&d=1&b=1&empty=1&start=A&land=f';
const HORSES = [{ x: -6140, z: -60 }, { x: -5890, z: 70 }, { x: -5960, z: -125 }];

test('Gold rush from start to the letter F: sheriff, horses, outlaws, the train ride, Big Fargo', async ({ page }) => {
  test.setTimeout(150000);
  const errors = watch(page);
  await page.goto(URL); await ready(page);
  let s = await st(page);
  expect(s.questF.step).toBe(0); expect(s.questF.objective).toContain('Sheriff Flint');
  await page.evaluate((p) => { const l = (window as any).__lw; l.teleport(p.x, p.z); l.advance(0.3); }, HORSES[0]);
  expect((await st(page)).questF.horses[0]).toBe(false);
  await talkAll(page, 'flint');
  s = await st(page); expect(s.questF.step).toBe(2); expect(s.horsesVisible).toEqual([true, true, true]);
  const c0 = s.coins;
  for (const [i, p] of HORSES.entries()) {
    await page.evaluate((p) => { const l = (window as any).__lw; l.teleport(p.x, p.z); l.advance(0.3); }, p);
    s = await st(page); expect(s.questF.horses[i]).toBe(true);
  }
  s = await st(page); expect(s.questF.step).toBe(3); expect(s.coins - c0).toBeGreaterThanOrEqual(20);
  await page.evaluate(() => (window as any).__lw.teleportTo('f_town'));
  await kills(page, 'snake', 2);
  await kills(page, 'outlaw', 5);
  s = await st(page); expect(s.questF.outlaws).toBe(5);
  const c1 = s.coins;
  await talkAll(page, 'finn');
  expect((await st(page)).questF.step).toBe(3);
  await talkAll(page, 'flint');
  s = await st(page); expect(s.questF.step).toBe(4); expect(s.coins - c1).toBeGreaterThanOrEqual(30);
  const c2 = s.coins;
  await talkAll(page, 'finn');
  await page.waitForFunction(() => (window as any).__lw.state().questF.step === 5, null, { timeout: 5000 });
  await page.evaluate(() => (window as any).__lw.advance(2));
  s = await st(page); expect(s.coins - c2).toBeGreaterThanOrEqual(40);
  expect(s.hero.x).toBeGreaterThan(-5900); expect(s.outlawBoss).not.toBeNull();
  await page.evaluate(() => { const l = (window as any).__lw; l.teleportTo('f_hideout'); l.advance(0.4); });
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'test-results/f5-fargo.png' });
  await page.evaluate(() => { const l = (window as any).__lw; l.hurtFargo(99999); l.advance(0.5); });
  s = await st(page); expect(s.questF.bossDead).toBe(true);
  const c3 = s.coins;
  await talkAll(page, 'flint');
  s = await st(page);
  expect(s.questF.completed).toBe(true); expect(s.coins - c3).toBeGreaterThanOrEqual(100); expect(s.equipment.owned).toContain('F');
  await talkAll(page, 'flint');
  expect((await st(page)).coins).toBe(s.coins);
  expect(errors).toEqual([]);
});

test('Fast Draw, the Wild West shop weapons, saving, and nobody stuck at the places of the story', async ({ page }) => {
  test.setTimeout(150000);
  const errors = watch(page);
  await page.goto('/?f=1&e=1&d=1&b=1&empty=1&start=F&land=f'); await ready(page);
  const stuck = await page.evaluate((hs: { x: number; z: number }[]) => {
    const l = (window as any).__lw; const bad: string[] = [];
    const spots: [string, number, number][] = [...hs.map((p, i) => ['horse' + i, p.x, p.z] as [string, number, number]), ['flint', -6024, -6], ['fiona', -6046, 9], ['finn', -6086, 105], ['boss', -5835, -190]];
    for (const [name, x, z] of spots) { l.teleport(x, z); l.advance(0.1); if (l.heroStuck()) bad.push(name); }
    return bad;
  }, HORSES);
  expect(stuck).toEqual([]);
  const r = await page.evaluate(() => {
    const l = (window as any).__lw; l.teleportTo('f_town'); l.advance(0.3);
    l.spawnEnemyNear('snake', 0, -6); l.advance(0.1); return l.useKey(1);
  });
  expect(r.ok).toBe(true);
  for (const step of [2, 4, 5, 6]) {
    await page.evaluate((n) => { const l = (window as any).__lw; l.teleportTo('f_town'); l.setQuestStepF(n); l.advance(0.3); l.save(); }, step);
    await page.goto('/?f=1&e=1&d=1&b=1'); await page.click('#continue'); await ready(page);
    const s = await st(page);
    expect(s.questF.step).toBe(step); expect(s.land).toBe('F');
  }
  expect(errors).toEqual([]);
});
