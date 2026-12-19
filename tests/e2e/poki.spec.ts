import { test, expect } from '@playwright/test';

const FAKE = `window.__poki = []; window.PokiSDK = { init: () => { window.__poki.push('init'); return Promise.resolve(); }, gameLoadingFinished: () => window.__poki.push('loaded'), gameplayStart: () => window.__poki.push('start'), gameplayStop: () => window.__poki.push('stop'), commercialBreak: (cb) => { window.__poki.push('ad'); cb && cb(); return new Promise((r) => setTimeout(r, 300)); } };`;

test('on Poki: the script loads, the game says loaded, play starts and stops, and an ad runs when you travel', async ({ page }) => {
  test.setTimeout(100000);
  await page.route('https://game-cdn.poki.com/**', (r) => r.fulfill({ contentType: 'text/javascript', body: FAKE }));
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/?poki=1&empty=1&start=A'); await page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 60000 });
  await page.evaluate(() => (window as any).__lw.advance(0.5)); await page.waitForTimeout(500);
  let log: string[] = await page.evaluate(() => (window as any).__poki);
  expect(log.slice(0, 2)).toEqual(['init', 'loaded']);
  expect(log).toContain('start');
  await page.evaluate(() => (window as any).__lw.openPause()); await page.waitForTimeout(400);
  log = await page.evaluate(() => (window as any).__poki); expect(log[log.length - 1]).toBe('stop');
  await page.evaluate(() => { (window as any).__lw.closePause?.(); (window as any).__lw.travelTo('B'); });
  await page.waitForTimeout(1500); await page.evaluate(() => (window as any).__lw.advance(1)); await page.waitForTimeout(800);
  log = await page.evaluate(() => (window as any).__poki); expect(log).toContain('ad');
  expect(errors).toEqual([]);
});

test('off Poki nothing is loaded from Poki', async ({ page }) => {
  let asked = false;
  await page.route('https://game-cdn.poki.com/**', (r) => { asked = true; r.abort(); });
  await page.goto('/?empty=1&start=A'); await page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 60000 });
  expect(asked).toBe(false);
});
