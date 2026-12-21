import { test, expect } from '@playwright/test';

const watch = (page: any) => {
  const errors: string[] = [];
  page.on('console', (m: any) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e: any) => errors.push(String(e)));
  return errors;
};
const ready = (page: any) => page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 90000 });
const st = (page: any) => page.evaluate(() => (window as any).__lw.state());
const walkThrough = (page: any, x: number, z: number, yaw: number) => page.evaluate(([a, b, c]: number[]) => {
  const l = (window as any).__lw;
  l.teleport(a, b); l.setCamera(c, 0.25); l.setKey('KeyW', true);
  for (let i = 0; i < 400; i++) { l.advance(0.05); if (l.state().travelling) break; }
  l.setKey('KeyW', false); l.advance(1);
  return l.state();
}, [x, z, yaw]);

test('the real journey with a plain link: new game in the Land of A, win the letter A, walk through the gate, meet Caesar, come back', async ({ page }) => {
  test.setTimeout(150000);
  const errors = watch(page);
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.goto('/');
  await page.fill('#username', 'Tester'); await page.click('#new-game');
  // the start screen says where each letter begins
  await expect(page.locator('[data-pick="A"]')).toContainText('caveman Land of A');
  await expect(page.locator('[data-pick="C"]')).toContainText('Roman Land of C');
  await expect(page.locator('[data-pick="Z"]')).toContainText('modern Land of Z');
  await page.click('[data-pick="A"]');
  await ready(page);
  let s = await st(page);
  expect(s.landCEnabled).toBe(true);                       // the Land of C is open for everybody
  expect(s.gateOpen).toBe(false);                          // but the gate waits for the letter A
  await page.waitForFunction(() => (window as any).__lw.state().dialogue.open, null, { timeout: 10000 });    // Alo wakes you up after a moment
  await page.keyboard.press('Escape'); await page.waitForTimeout(200);
  await page.evaluate(() => { const l = (window as any).__lw; l.setQuestStep(6); l.giveLetter('A'); l.advance(0.3); });
  expect((await st(page)).gateOpen).toBe(true);
  // through the gate (the winning of the letter A is a shortcut here, the quest itself is tested elsewhere)
  s = await walkThrough(page, 369, 27, -Math.PI / 2);
  expect(s.land).toBe('C');
  await expect(page.locator('#toast')).toContainText('Land of C');
  // in the Land of C: talk to Caesar Cato, the quest starts
  await page.evaluate(() => { const l = (window as any).__lw; l.standNear('caesar'); l.advance(0.2); });
  await page.keyboard.press('KeyE');
  for (let i = 0; i < 3; i++) { await page.waitForTimeout(130); await page.keyboard.press('KeyE'); }
  await page.waitForTimeout(200);
  s = await st(page);
  expect(s.questC.step).toBe(2);
  expect(s.quest.completed).toBe(true);                    // the Land of A quest is still finished
  // the game remembers: close the page, come back with Continue: still in the Land of C
  await page.evaluate(() => (window as any).__lw.save());
  await page.goto('/'); await page.click('#continue'); await ready(page);
  await page.evaluate(() => (window as any).__lw.advance(0.3));
  s = await st(page);
  expect(s.land).toBe('C'); expect(s.questC.step).toBe(2); expect(s.gateOpen).toBe(true);
  // and the way back
  await page.evaluate(() => { const l = (window as any).__lw; l.teleportTo('c_gate'); l.advance(0.2); });
  s = await walkThrough(page, 1149, 0, Math.PI / 2);
  expect(s.land).toBe('A');
  expect(errors).toEqual([]);
});

test('choosing C on the start screen begins in the Land of C (and with ?lands=0 it begins in the Land of A)', async ({ page }) => {
  test.setTimeout(120000);
  const errors = watch(page);
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.goto('/');
  await page.fill('#username', 'Tester'); await page.click('#new-game'); await page.click('[data-pick="C"]'); await ready(page);
  await page.waitForFunction(() => (window as any).__lw.state().zone === 'c_forum');
  expect((await st(page)).land).toBe('C');
  await page.goto('/?lands=0');
  await page.evaluate(() => localStorage.clear());
  await page.goto('/?lands=0');
  await page.fill('#username', 'Tester'); await page.click('#new-game'); await page.click('[data-pick="C"]'); await ready(page);
  await page.waitForFunction(() => (window as any).__lw.state().zone === 'village');
  const s = await st(page);
  expect(s.land).toBe('A'); expect(s.visual.belly).toBe('C'); expect(s.landCEnabled).toBe(false);
  expect(errors).toEqual([]);
});

test('a save from before the Land of C existed (the letter A already won) loads, and its gate opens', async ({ page }) => {
  const errors = watch(page);
  await page.goto('/?empty=1&start=A');
  await ready(page);
  await page.evaluate(() => { const l = (window as any).__lw; l.setQuestStep(6); l.giveLetter('A'); l.advance(0.2); l.save(); });
  await page.evaluate(() => {
    const d = JSON.parse(localStorage.getItem('letterworld.save.v1')!);
    for (const k of ['land', 'gear', 'questC', 'questCCompleted']) delete d[k];     // what a save looked like before
    localStorage.setItem('letterworld.save.v1', JSON.stringify(d));
  });
  await page.goto('/'); await page.click('#continue'); await ready(page);
  await page.evaluate(() => (window as any).__lw.advance(0.3));
  const s = await st(page);
  expect(s.land).toBe('A');
  expect(s.quest.completed).toBe(true);
  expect(s.gateOpen).toBe(true);
  expect(s.questC.step).toBe(0);
  expect(s.gear).toEqual([]);
  expect(errors).toEqual([]);
});
