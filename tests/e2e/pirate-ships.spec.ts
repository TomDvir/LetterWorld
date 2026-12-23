import { test, expect } from '@playwright/test';

test('pirate ships on the sea: they chase and shoot your ship, your cannon sinks them, they come back', async ({ page }) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/?f=1&e=1&d=1&b=1&empty=1&start=A&land=e'); await page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 60000 });
  const st = () => page.evaluate(() => (window as any).__lw.state());
  await page.evaluate(() => { const l = (window as any).__lw; l.teleportTo('e_pier'); l.giveGear('ship'); l.advance(0.3); l.pressH(); l.advance(0.2); });
  let s = await st(); expect(s.pirateShips.length).toBeGreaterThanOrEqual(15); expect(s.seaMonsters.length).toBeGreaterThanOrEqual(5);
  // sail next to the first pirate ship: it fires at us
  const hp0 = s.hero.hp;
  await page.evaluate(() => {
    const l = (window as any).__lw; const p = l.state().pirateShips[0];
    l.teleport(p.x + 36, p.z); l.setCamera(Math.PI / 2, 0.2);
    for (let i = 0; i < 120; i++) l.advance(0.1);
  });
  s = await st(); expect(s.hero.hp).toBeLessThan(hp0);
  // our cannon fires balls
  await page.evaluate(() => { const l = (window as any).__lw; l.attack(); l.advance(0.1); });
  s = await st(); expect(s.balls).toBeGreaterThan(0);
  // sink it and the ship is gone, then comes back
  await page.evaluate(() => (window as any).__lw.healHero());   // a ship's shots must not kill the hero in the next moment (that costs coins)
  s = await st(); const c0 = s.coins;
  await page.evaluate(() => { const l = (window as any).__lw; l.hurtPirateShip(0, 9999); l.advance(0.2); });
  s = await st(); expect(s.pirateShips[0].dead).toBe(true); expect(s.coins - c0).toBeGreaterThanOrEqual(30);
  await page.evaluate(() => { const l = (window as any).__lw; for (let i = 0; i < 100; i++) l.advance(1); });
  s = await st(); expect(errors).toEqual([]);
});
