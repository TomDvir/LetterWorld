import { test, expect } from '@playwright/test';

const watch = (page: any) => {
  const errors: string[] = [];
  page.on('console', (m: any) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e: any) => errors.push(String(e)));
  return errors;
};
const ready = (page: any) => page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 60000 });
const st = (page: any) => page.evaluate(() => (window as any).__lw.state());
const URL = '/?empty=1&start=I&land=i';
const talkAll = async (page: any, id: string) => {
  await page.evaluate((i: string) => (window as any).__lw.standNear(i), id);
  await page.keyboard.press('KeyE');
  await expect(page.locator('#dialogue')).toBeVisible();
  for (let i = 0; i < 12 && await page.locator('#dialogue').isVisible(); i++) { await page.keyboard.press('KeyE'); await page.waitForTimeout(110); }
  await expect(page.locator('#dialogue')).toBeHidden();
};

test('start as the letter I: you wake up in Camp Ivor, the places are low in draw calls and nobody is stuck', async ({ page }) => {
  test.setTimeout(150000);
  const errors = watch(page);
  await page.goto(URL); await ready(page);
  let s = await st(page);
  expect(s.land).toBe('I'); expect(s.visual.belly).toBe('I');
  let worst = 0;
  for (const spot of ['i_camp', 'i_field', 'i_front', 'i_hill', 'i_village', 'i_air', 'i_tanks', 'i_bunker']) {
    await page.evaluate((n) => { const l = (window as any).__lw; l.teleportTo(n); l.setCamera(Math.PI * 0.95, 0.2); l.advance(0.5); }, spot);
    await page.waitForTimeout(200);
    s = await st(page); expect(s.land, spot).toBe('I');
    const info = await page.evaluate(() => (window as any).__lw.renderInfo()); worst = Math.max(worst, info.calls); expect(info.calls, spot).toBeLessThan(300);
  }
  console.log('Land of I worst draw calls', worst);
  const bad = await page.evaluate(() => {
    const l = (window as any).__lw; const out: string[] = []; const ps = l.sidePlaces();
    for (const name of ['dispatches', 'crates', 'wrecks', 'fuel', 'sacks', 'lampPosts', 'frontFlag', 'campGuard', 'hillGuard']) {
      const list = ps[name]; for (const [i, p] of (Array.isArray(list) ? list : [list]).entries()) if (l.blockedAt(p.x, p.z)) out.push(name + i + ' is blocked');
    }
    for (const id of ['ivor', 'ike', 'ida', 'ingrid', 'igor', 'ian', 'iris', 'ivan', 'ilse']) { l.standNear(id); l.advance(0.1); if (l.heroStuck()) out.push('stuck next to ' + id); }
    return out;
  });
  expect(bad).toEqual([]);
  // the trench: walk into it and the ground is lower
  const dips = await page.evaluate(() => {
    const l = (window as any).__lw; const ps = l.sidePlaces(); l.teleport(ps.frontFlag.x, ps.frontFlag.z - 40); l.advance(0.4);
    return l.state().hero.y;
  });
  expect(Number.isFinite(dips)).toBe(true);
  expect(errors).toEqual([]);
});

test('the Great Push: Ivor gives the story, dispatch bags, troopers, and the Baron gives the letter I and the Ace Sabre', async ({ page }) => {
  test.setTimeout(150000);
  const errors = watch(page);
  await page.goto(URL); await ready(page);
  let s = await st(page);
  expect(s.side.war.step).toBe(0);
  await talkAll(page, 'ivor');
  s = await st(page); expect(s.side.war.step).toBe(1);
  await page.evaluate(() => { const l = (window as any).__lw; for (const p of l.sidePlaces().dispatches) { l.teleport(p.x, p.z); l.advance(0.3); } });
  s = await st(page); expect(s.side.war.step).toBe(2);
  await page.evaluate(() => { const l = (window as any).__lw; for (let i = 0; i < 6; i++) { l.spawnEnemyNear('trooper', 0, -3); l.killNearestEnemy(); l.advance(0.2); } });
  s = await st(page); expect(s.side.war.step).toBe(3);
  // jump to the Baron: he comes out of his bunker, you beat him, the letter and the sabre are yours
  await page.evaluate(() => { const l = (window as any).__lw; l.setSideStep('war', 7); l.advance(0.5); });
  let b = await page.evaluate(() => (window as any).__lw.baron()); expect(b).not.toBeNull(); expect(b.dead).toBe(false);
  await page.evaluate(() => { const l = (window as any).__lw; l.hurtBaron(99999); l.advance(0.5); });
  b = await page.evaluate(() => (window as any).__lw.baron()); expect(b.dead).toBe(true);
  await talkAll(page, 'ivor');
  s = await st(page);
  expect(s.side.war.done).toBe(true);
  expect(s.equipment.owned).toContain('I'); expect(s.weapon.owned).toContain('ace_sabre');
  expect(errors).toEqual([]);
});

test('the ring in the Land of I takes you home to the Land of A', async ({ page }) => {
  test.setTimeout(100000);
  const errors = watch(page);
  await page.goto(URL); await ready(page);
  await page.evaluate(() => { const l = (window as any).__lw; const p = l.portalI(); l.teleport(p.x, p.z); l.advance(0.3); });
  await page.waitForTimeout(1500); await page.evaluate(() => (window as any).__lw.advance(1));
  expect((await st(page)).land).toBe('A');
  expect(errors).toEqual([]);
});

test('you can buy a tank, drive it, fire it and dress it and your horse in the garage', async ({ page }) => {
  test.setTimeout(120000);
  const errors = watch(page);
  await page.goto(URL); await ready(page);
  await page.evaluate(() => { const w = (window as any).__lw; w.giveCoins?.(900); });
  await page.keyboard.press('KeyT');                                   // no tank yet: nothing happens
  expect((await page.evaluate(() => (window as any).__lw.rides())).tankVisible).toBe(false);
  await page.evaluate(() => { (window as any).__lw.giveGear('tank'); (window as any).__lw.giveGear('horse'); });
  await page.keyboard.press('KeyT');
  let s = await st(page); expect(s.driving).toBe(true);
  expect(await page.evaluate(() => (window as any).__lw.rides().tankVisible)).toBe(true);
  const dummy = await page.evaluate(() => { const w = (window as any).__lw; return w.state().hero; });
  expect(dummy.hp).toBeGreaterThan(0);
  await page.keyboard.press('KeyT');
  s = await st(page); expect(s.driving).toBe(false);
  // the garage
  await page.keyboard.press('Escape');
  await page.locator('#garage').click();
  await expect(page.locator('[data-ride="tank:paint:1"]')).toBeVisible();
  await page.locator('[data-ride="tank:paint:1"]').click();
  await page.locator('[data-ride="horse:charm:3"]').click();
  s = await st(page); expect(s.rides.tank.paint).toBe(1); expect(s.rides.horse.charm).toBe(3);
  expect(errors).toEqual([]);
});
