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
const URL = '/?g=1&f=1&e=1&d=1&b=1&empty=1&start=A&land=g';
const CRYSTALS = [{ x: -7640, z: -60 }, { x: -7390, z: 70 }, { x: -7460, z: -125 }];

test('March on Napoleon from start to the letter G: captain, cannons, soldiers, the balloon ride, Napoleon', async ({ page }) => {
  test.setTimeout(150000);
  const errors = watch(page);
  await page.goto(URL); await ready(page);
  let s = await st(page);
  expect(s.questG.step).toBe(0); expect(s.questG.objective).toContain('General Gaston');
  await page.evaluate((p) => { const l = (window as any).__lw; l.teleport(p.x, p.z); l.advance(0.3); }, CRYSTALS[0]);
  expect((await st(page)).questG.cannons[0]).toBe(false);
  await talkAll(page, 'gaston');
  s = await st(page); expect(s.questG.step).toBe(2); expect(s.cannonsVisible).toEqual([true, true, true]);
  const c0 = s.coins;
  for (const [i, p] of CRYSTALS.entries()) {
    await page.evaluate((p) => { const l = (window as any).__lw; l.teleport(p.x, p.z); l.advance(0.3); }, p);
    s = await st(page); expect(s.questG.cannons[i]).toBe(true);
  }
  s = await st(page); expect(s.questG.step).toBe(3); expect(s.coins - c0).toBeGreaterThanOrEqual(20);
  await page.evaluate(() => (window as any).__lw.teleportTo('g_base'));
  await kills(page, 'crow', 2);
  await kills(page, 'grenadier', 5);
  s = await st(page); expect(s.questG.soldiers).toBe(5);
  const c1 = s.coins;
  await talkAll(page, 'gaspard');
  expect((await st(page)).questG.step).toBe(3);
  await talkAll(page, 'gaston');
  s = await st(page); expect(s.questG.step).toBe(4); expect(s.coins - c1).toBeGreaterThanOrEqual(30);
  const c2 = s.coins;
  await talkAll(page, 'gaspard');
  await page.waitForFunction(() => (window as any).__lw.state().questG.step === 5, null, { timeout: 5000 });
  await page.evaluate(() => (window as any).__lw.advance(2));
  s = await st(page); expect(s.coins - c2).toBeGreaterThanOrEqual(40);
  expect(s.hero.x).toBeGreaterThan(-7400); expect(s.napoleonBoss).not.toBeNull();
  await page.evaluate(() => { const l = (window as any).__lw; l.teleportTo('g_nest'); l.advance(0.4); });
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'test-results/g5-napoleon.png' });
  await page.evaluate(() => { const l = (window as any).__lw; l.hurtNapoleon(99999); l.advance(0.5); });
  s = await st(page); expect(s.questG.bossDead).toBe(true);
  const c3 = s.coins;
  await talkAll(page, 'gaston');
  s = await st(page);
  expect(s.questG.completed).toBe(true); expect(s.coins - c3).toBeGreaterThanOrEqual(100); expect(s.equipment.owned).toContain('G');
  await talkAll(page, 'gaston');
  expect((await st(page)).coins).toBe(s.coins);
  expect(errors).toEqual([]);
});

test('Rally Cry, the army shop weapons, saving, and nobody stuck at the places of the story', async ({ page }) => {
  test.setTimeout(150000);
  const errors = watch(page);
  await page.goto('/?g=1&f=1&e=1&d=1&b=1&empty=1&start=G&land=g'); await ready(page);
  const stuck = await page.evaluate((hs: { x: number; z: number }[]) => {
    const l = (window as any).__lw; const bad: string[] = [];
    const spots: [string, number, number][] = [...hs.map((p, i) => ['horse' + i, p.x, p.z] as [string, number, number]), ['gaston', -7524, -6], ['giselle', -7546, 9], ['gaspard', -7586, 105], ['boss', -7335, -190]];
    for (const [name, x, z] of spots) { l.teleport(x, z); l.advance(0.1); if (l.heroStuck()) bad.push(name); }
    return bad;
  }, CRYSTALS);
  expect(stuck).toEqual([]);
  const r = await page.evaluate(() => {
    const l = (window as any).__lw; l.teleportTo('g_base'); l.advance(0.3);
    l.spawnEnemyNear('crow', 0, -6); l.advance(0.1); return l.useKey(1);
  });
  expect(r.ok).toBe(true);
  for (const step of [2, 4, 5, 6]) {
    await page.evaluate((n) => { const l = (window as any).__lw; l.teleportTo('g_base'); l.setQuestStepG(n); l.advance(0.3); l.save(); }, step);
    await page.goto('/?g=1&f=1&e=1&d=1&b=1'); await page.click('#continue'); await ready(page);
    const s = await st(page);
    expect(s.questG.step).toBe(step); expect(s.land).toBe('G');
  }
  expect(errors).toEqual([]);
});
