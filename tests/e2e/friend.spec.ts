import { test, expect } from '@playwright/test';

const ready = (page: any) => page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 60000 });
const on = (page: any) => page.evaluate(() => (window as any).__lw.online());

test('play with a friend without any server: one starts a game, the other types the code', async ({ browser }) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  const ctx = await browser.newContext();
  const a = await ctx.newPage(), b = await ctx.newPage();
  a.on('pageerror', (e) => errors.push(String(e))); b.on('pageerror', (e) => errors.push(String(e)));
  await a.goto('/?empty=1&start=A&peer=localhost:9000&offline=1'); await ready(a);
  await b.goto('/?empty=1&start=B&peer=localhost:9000&offline=1'); await ready(b);
  expect(await a.evaluate(() => (window as any).__lw.friendHost())).toBe(true);
  const code: string = (await on(a)).room;
  expect(code).toMatch(/^[A-Z]{4}$/);
  // through the real panel: the friend types the code
  await b.evaluate(() => (window as any).__lw.openPause());
  await b.click('#online'); await b.fill('#onl-fcode', code); await b.click('#onl-fjoin');
  await expect.poll(async () => (await on(a))?.count, { timeout: 20000 }).toBe(2);
  await expect.poll(async () => (await on(b))?.count, { timeout: 20000 }).toBe(2);
  // they see each other move and chat
  await a.evaluate(() => { const l = (window as any).__lw; l.teleport(12, -12); l.advance(0.3); });
  await expect.poll(async () => { const r = (await on(b)).remotes[0]; return r && Math.abs(r.x - 12) < 3; }, { timeout: 15000 }).toBeTruthy();
  await b.evaluate(() => (window as any).__lw.chat('hi friend'));
  await expect.poll(async () => (await a.evaluate(() => (window as any).__lw.chatLog())).join('|'), { timeout: 10000 }).toContain('hi friend');
  // a wrong code does not crash
  const c = await ctx.newPage(); await c.goto('/?empty=1&start=A&peer=localhost:9000&offline=1'); await ready(c);
  expect(await c.evaluate(() => (window as any).__lw.friendJoin('ZZZZ'))).toBe(false);
  expect(errors).toEqual([]);
  await ctx.close();
});

test('a friend link joins by itself', async ({ browser }) => {
  test.setTimeout(120000);
  const ctx = await browser.newContext();
  const a = await ctx.newPage(), b = await ctx.newPage();
  await a.goto('/?empty=1&start=A&peer=localhost:9000&offline=1'); await ready(a);
  await a.evaluate(() => (window as any).__lw.friendHost());
  const code: string = (await on(a)).room;
  await b.goto(`/?empty=1&start=B&peer=localhost:9000&offline=1&friend=${code}`); await ready(b);
  await expect.poll(async () => (await on(b))?.count, { timeout: 20000 }).toBe(2);
  await ctx.close();
});
