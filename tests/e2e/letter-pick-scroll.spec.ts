import { test, expect } from '@playwright/test';
test('letter pick scrolls from the top', async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 420 });
  await await page.goto('/'); await page.waitForSelector('text=New game'); await page.click('text=New game');
  const r = await page.evaluate(() => { const els = [...document.querySelectorAll('.screen')] as HTMLElement[]; const el = els.find((e) => e.querySelector('[data-pick]') && e.style.display === 'flex')!; const h1 = el.querySelector('h1')!.getBoundingClientRect().top; return { scrollable: el.scrollHeight > el.clientHeight, top: h1, scrollTop: el.scrollTop }; });
  expect(r.scrollable).toBe(true); expect(r.top).toBeGreaterThanOrEqual(0);
  await page.evaluate(() => { const el = document.querySelector('#letter-pick') as HTMLElement; el.scrollTop = el.scrollHeight; });
  const r2 = await page.evaluate(() => (document.querySelector('#letter-pick') as HTMLElement).scrollTop);
  expect(r2).toBeGreaterThan(0);
  await page.evaluate(() => { const el = document.querySelector('#letter-pick') as HTMLElement; el.scrollTop = 0; });
  expect(await page.evaluate(() => document.querySelector('#letter-pick h1')!.getBoundingClientRect().top)).toBeGreaterThanOrEqual(0);
});
