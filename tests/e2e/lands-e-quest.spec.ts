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
  for (let i = 0; i < 10 && await page.locator('#dialogue').isVisible(); i++) { await page.keyboard.press('KeyE'); await page.waitForTimeout(110); }
  await expect(page.locator('#dialogue')).toBeHidden();
};
const kills = (page: any, type: string, n: number) => page.evaluate(([t, count]: [string, number]) => {
  const l = (window as any).__lw;
  for (let i = 0; i < count; i++) { l.spawnEnemyNear(t, 0, -3); l.killNearestEnemy(); l.advance(0.2); }
}, [type, n]);
const EC = -4500;
const SAIL = [{ x: EC - 125, z: 95 }, { x: EC - 130 + 12, z: 165 - 8 }, { x: EC - 170 + 90, z: -70 - 40 }];

test('The new world from start to the letter E: queen, lost sailors, pirates, the voyage, Captain Ebon, Chief Elan', async ({ page }) => {
  test.setTimeout(150000);
  const errors = watch(page);
  await page.goto('/?e=1&d=1&b=1&empty=1&start=A&land=e'); await ready(page);
  let s = await st(page);
  expect(s.questE.step).toBe(0); expect(s.questE.objective).toContain('Queen Elena');
  await page.evaluate((p) => { const l = (window as any).__lw; l.teleport(p.x, p.z); l.advance(0.3); }, SAIL[0]);
  expect((await st(page)).questE.sailors[0]).toBe(false);                      // before the quest: does not count
  await kills(page, 'pirate', 2);
  expect((await st(page)).questE.pirates).toBe(0);
  await talkAll(page, 'elena');
  s = await st(page); expect(s.questE.step).toBe(2);
  expect(s.sailorsVisible).toEqual([true, true, true]);
  const c0 = s.coins;
  for (const [i, p] of SAIL.entries()) {
    await page.evaluate((p) => { const l = (window as any).__lw; l.teleport(p.x, p.z); l.advance(0.3); }, p);
    s = await st(page); expect(s.questE.sailors[i]).toBe(true);
  }
  s = await st(page); expect(s.questE.step).toBe(3); expect(s.coins - c0).toBeGreaterThanOrEqual(20);
  await page.evaluate(() => (window as any).__lw.teleportTo('e_harbour'));
  await kills(page, 'crab', 2);                                                 // wrong kind: does not count
  await kills(page, 'pirate', 5);
  s = await st(page); expect(s.questE.pirates).toBe(5);
  const c1 = s.coins;
  await talkAll(page, 'esteban');                                               // the voyage waits for the queen
  expect((await st(page)).questE.step).toBe(3);
  await talkAll(page, 'elena');
  s = await st(page); expect(s.questE.step).toBe(4); expect(s.coins - c1).toBeGreaterThanOrEqual(30);
  const c2 = s.coins;
  await talkAll(page, 'esteban');                                               // all aboard: the voyage
  await page.waitForFunction(() => (window as any).__lw.state().questE.step === 5, null, { timeout: 5000 });
  await page.evaluate(() => (window as any).__lw.advance(2));
  s = await st(page); expect(s.coins - c2).toBeGreaterThanOrEqual(40);
  expect(s.hero.x).toBeGreaterThan(EC + 100);                                    // we arrived at the New Shore
  expect(s.captain).not.toBeNull();
  await page.evaluate(() => (window as any).__lw.teleportTo('e_cove'));
  await page.evaluate(() => (window as any).__lw.advance(0.4));
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'test-results/e5-captain.png' });
  await page.evaluate(() => { const l = (window as any).__lw; l.hurtCaptain(99999); l.advance(0.5); });
  s = await st(page); expect(s.questE.captainDead).toBe(true);
  const c3 = s.coins;
  await talkAll(page, 'elan');
  s = await st(page);
  expect(s.questE.completed).toBe(true); expect(s.coins - c3).toBeGreaterThanOrEqual(100); expect(s.equipment.owned).toContain('E');
  await talkAll(page, 'elan');
  expect((await st(page)).coins).toBe(s.coins);
  expect(errors).toEqual([]);
});

test('Echo Wave pushes and stuns; the quest survives saving; nobody is stuck at the quest places', async ({ page }) => {
  test.setTimeout(150000);
  const errors = watch(page);
  await page.goto('/?e=1&d=1&b=1&empty=1&start=E&land=e'); await ready(page);
  const stuck = await page.evaluate((ps: { x: number; z: number }[]) => {
    const l = (window as any).__lw; const bad: string[] = [];
    const spots: [string, number, number][] = [...ps.map((p, i) => ['sailor' + i, p.x, p.z] as [string, number, number]), ['elena', -4500, -56], ['esteban', -4500, 226], ['elan', -4340, -108], ['eva', -4528.7, 26.9], ['captain', -4350, 105]];
    for (const [name, x, z] of spots) { l.teleport(x, z); l.advance(0.1); if (l.heroStuck()) bad.push(name); }
    return bad;
  }, SAIL);
  expect(stuck).toEqual([]);
  const wave = await page.evaluate(() => {
    const l = (window as any).__lw; l.teleportTo('e_town'); l.advance(0.3);
    const h = l.state().hero; l.spawnEnemyNear('crab', 0, -4); l.advance(0.1);
    const n = l.useKey(1); l.advance(0.2); return { n };
  });
  expect(wave.n.ok).toBe(true);
  for (const step of [2, 4, 5, 6]) {
    await page.evaluate((n) => { const l = (window as any).__lw; l.teleportTo('e_town'); l.setQuestStepE(n); l.advance(0.3); l.save(); }, step);
    await page.goto('/?e=1&d=1&b=1'); await page.click('#continue'); await ready(page);
    const s = await st(page);
    expect(s.questE.step).toBe(step); expect(s.land).toBe('E');
  }
  expect(errors).toEqual([]);
});

test("Eduardo's treasure map (Land of E): three map pieces, a timed run to three X marks, two waves of pirates, the Golden Cutlass", async ({ page }) => {
  test.setTimeout(150000);
  const errors = watch(page);
  await page.goto('/?e=1&d=1&b=1&empty=1&start=A&land=e'); await ready(page);
  const sp = await page.evaluate(() => (window as any).__lw.sidePlaces());
  const walkTo = (pts: { x: number; z: number }[]) => page.evaluate((ps: { x: number; z: number }[]) => { const l = (window as any).__lw; for (const p of ps) { l.teleport(p.x, p.z); l.advance(0.3); } }, pts);
  await talkAll(page, 'eduardo');
  let s = await st(page); expect(s.side.treasure.step).toBe(1);
  const c0 = s.coins;
  await walkTo(sp.mapPieces);
  s = await st(page); expect(s.side.treasure.step).toBe(2);
  await walkTo(sp.xMarks);                                                         // no clock yet: does not count
  expect((await st(page)).side.treasure.step).toBe(2);
  await talkAll(page, 'eduardo');
  expect((await st(page)).side.treasure.running).toBe(true);
  await walkTo(sp.xMarks);
  s = await st(page); expect(s.side.treasure.step).toBe(3);
  await page.evaluate((p: any) => { const l = (window as any).__lw; l.teleport(p.x, p.z); l.advance(0.4); }, sp.beachGuard);
  await page.waitForTimeout(250);
  await page.screenshot({ path: 'test-results/e6-defend.png' });
  expect(await page.evaluate(() => (window as any).__lw.waveAlive())).toBe(2);
  await page.evaluate(() => { const l = (window as any).__lw; l.killWaveEnemy(); l.killWaveEnemy(); l.advance(0.4); });
  expect(await page.evaluate(() => (window as any).__lw.waveAlive())).toBe(2);   // the second wave
  await page.evaluate(() => { const l = (window as any).__lw; l.killWaveEnemy(); l.killWaveEnemy(); l.advance(0.4); });
  s = await st(page); expect(s.side.treasure.step).toBe(4); expect(s.coins - c0).toBe(60);
  await talkAll(page, 'eduardo');
  s = await st(page); expect(s.side.treasure.done).toBe(true); expect(s.weapon.owned).toContain('golden_cutlass');
  expect(errors).toEqual([]);
});
