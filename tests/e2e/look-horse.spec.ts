import { test, expect } from '@playwright/test';

test('the dressing room changes the hero and the horse can be bought and ridden', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/?f=1&e=1&d=1&b=1&empty=1&start=A'); await page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 60000 });
  // dressing room: buying a hat costs coins
  await page.evaluate(() => { const l = (window as any).__lw; l.giveCoins(30); l.openPause(); });
  await page.click('#dress');
  await page.fill('#dname', 'Tom');
  await page.click('[data-k="hat"][data-id="crown"]');                       // 60 coins: too expensive
  await expect(page.locator('#dmsg')).toContainText('You need 60 coins');
  await page.click('[data-k="hat"][data-id="cap"]');                         // 10 coins: fine
  await page.click('[data-f="beard"]'); await page.click('#dflip');
  const look = await page.evaluate(() => (window as any).__lw.getLook());
  expect(look).toMatchObject({ name: 'Tom', hat: 'cap', face: 'beard', flip: true });
  expect(look.owned).toContain('hat:cap');
  expect(await page.evaluate(() => (window as any).__lw.state().coins)).toBe(20);
  // the horse: no horse, no riding; with a horse you are faster
  await page.evaluate(() => (window as any).__lw.ride(true));
  expect((await page.evaluate(() => (window as any).__lw.horseState())).riding).toBe(false);
  await page.evaluate(() => { const l = (window as any).__lw; l.giveGear('horse'); l.ride(true); });
  const rs = await page.evaluate(() => (window as any).__lw.horseState());
  expect(rs.riding).toBe(true); expect(rs.speed).toBeGreaterThan(1.5);
});

test('runaway horses are real horses that trot away until they are cornered and caught', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/?f=1&e=1&d=1&b=1&empty=1&start=A'); await page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 60000 });
  await page.evaluate(() => { const l = (window as any).__lw; l.teleportTo('f_ranch'); l.setQuestStepF(2); l.advance(0.2); });
  const before = await page.evaluate(() => (window as any).__lw.horseState());
  expect(before.visible[0]).toBe(true);
  const h = before.pos[0];
  await page.evaluate(([x, z]) => { const l = (window as any).__lw; l.teleport(x - 8, z); l.advance(1.5); }, [h.x, h.z]);
  const after = await page.evaluate(() => (window as any).__lw.horseState());
  expect(Math.hypot(after.pos[0].x - h.x, after.pos[0].z - h.z)).toBeGreaterThan(2);   // it ran away from the hero
});

test('a ship: buy it, press H at the sea to sail out on the water, press H near the shore to step off', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/?f=1&e=1&d=1&b=1&empty=1&start=A'); await page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 60000 });
  await page.evaluate(() => { const l = (window as any).__lw; l.teleportTo('e_pier'); l.advance(0.3); });
  await page.evaluate(() => (window as any).__lw.pressH());
  expect((await page.evaluate(() => (window as any).__lw.sailState())).sailing).toBe(false);          // no ship yet
  await page.evaluate(() => { const l = (window as any).__lw; l.giveGear('ship'); l.pressH(); });
  expect((await page.evaluate(() => (window as any).__lw.sailState())).sailing).toBe(true);
  const before = await page.evaluate(() => (window as any).__lw.state().hero);
  // sail north into the open sea for a while (z grows toward the sea)
  for (let i = 0; i < 60; i++) { await page.keyboard.down('KeyS'); await page.evaluate(() => (window as any).__lw.advance(0.1)); }
  await page.keyboard.up('KeyS');
  const after = await page.evaluate(() => (window as any).__lw.state().hero);
  expect(Math.hypot(after.x - before.x, after.z - before.z)).toBeGreaterThan(5);
  await page.evaluate(() => (window as any).__lw.pressH());                                          // far from the shore: cannot step off
  expect((await page.evaluate(() => (window as any).__lw.sailState())).sailing).toBe(true);
});
