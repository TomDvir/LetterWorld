import { test, expect } from '@playwright/test';
import fs from 'node:fs';

// A pretend Meta Quest 3 (Meta's own emulator, IWER) is put into the page before the game starts.
const iwer = fs.readFileSync('node_modules/iwer/build/iwer.min.js', 'utf8');

test('VR: the sword is in the right hand and a real swing hurts an enemy', async ({ page }) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript(iwer);
  await page.addInitScript(() => {
    const IW = (window as any).IWER;
    const d = new IW.XRDevice(IW.metaQuest3); d.installRuntime({ forceInstall: true }); (window as any).__dev = d;
  });
  await page.goto('/?empty=1&start=A&vr=1'); await page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 60000 });
  await expect(page.locator('#vrbtn')).toBeVisible();
  await page.click('#vrbtn');
  await page.waitForFunction(() => (window as any).__lw.vr()?.active === true, null, { timeout: 20000 });
  await page.waitForTimeout(500);
  const info = await page.evaluate(() => (window as any).__lw.vr());
  expect(info.weaponOnRight).toBe(true);
  expect(await page.evaluate(() => (window as any).__lw.cameraPos().heroVisible)).toBe(false);   // you do not see your own body
  // put an enemy straight in front of the head and swing the right hand through it
  const st = await page.evaluate(() => (window as any).__lw.state());
  await page.evaluate(() => {
    const d = (window as any).__dev; d.position.set(0, 1.6, 0); d.quaternion.set(0, 0, 0, 1);
    d.controllers.right.position.set(0.25, 1.1, -0.3); d.controllers.right.quaternion.set(0, 0, 0, 1);
  });
  await page.waitForTimeout(300);
  await page.evaluate(() => { (window as any).__dev.controllers.right.position.set(0, 1.2, -0.7); });
  expect(await page.evaluate(() => (window as any).__lw.weaponShown())).toBe(false);   // sheathed until you squeeze the trigger
  await page.evaluate(() => { (window as any).__dev.controllers.right.updateButtonValue('trigger', 1); });
  await page.waitForTimeout(400);
  const b0 = await page.evaluate(() => (window as any).__lw.vr());
  await page.evaluate(([x, z]) => (window as any).__lw.spawnEnemy('ronin', x, z), [b0.blade.x, b0.blade.z]);
  const before = await page.evaluate(() => (window as any).__lw.vr());
  // sweep the hand left across the enemy fast, a few times
  for (let k = 0; k < 6; k++) {
    await page.evaluate(async (k) => {
      const d = (window as any).__dev, c = d.controllers.right;
      for (let i = 0; i <= 10; i++) { const t = i / 10; c.position.set(0.5 - t * 1.0, 1.3, -0.9); await new Promise((r) => setTimeout(r, 16)); }
      for (let i = 0; i <= 10; i++) { c.position.set(-0.5 + i * 0.1, 1.2, -0.3); await new Promise((r) => setTimeout(r, 40)); }
    }, k);
  }
  const after = await page.evaluate(() => (window as any).__lw.vr());
  expect(after.swings).toBeGreaterThan(before.swings);
  expect(after.hits).toBeGreaterThan(0);
  // a menu hangs in the air, and the Leave VR button is in the pause menu
  await page.evaluate(() => (window as any).__lw.openPause()); await page.waitForTimeout(500);
  expect((await page.evaluate(() => (window as any).__lw.vr())).panel).toBe(true);
  await expect(page.locator('#leavevr')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('VR: button B talks to a person, and the talk box shows in the air', async ({ page }) => {
  test.setTimeout(100000);
  await page.addInitScript(iwer);
  await page.addInitScript(() => { const IW = (window as any).IWER; const d = new IW.XRDevice(IW.metaQuest3); d.installRuntime({ forceInstall: true }); (window as any).__dev = d; });
  await page.goto('/?empty=1&start=A&vr=1'); await page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 60000 });
  await page.click('#vrbtn');
  await page.waitForFunction(() => (window as any).__lw.vr()?.active === true, null, { timeout: 20000 });
  await page.evaluate(() => (window as any).__lw.standNear('alo'));
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => (window as any).__lw.vr().tip)).toMatch(/^B\s+Talk to/);   // the hint says B, not E
  await page.evaluate(() => (window as any).__dev.controllers.right.updateButtonValue('b-button', 1));
  await page.waitForTimeout(400);
  await page.evaluate(() => (window as any).__dev.controllers.right.updateButtonValue('b-button', 0));
  await page.waitForTimeout(600);
  expect(await page.evaluate(() => getComputedStyle(document.getElementById('dialogue')!).display)).toBe('block');
  expect((await page.evaluate(() => (window as any).__lw.vr())).panel).toBe(true);
});
