import { test, expect } from '@playwright/test';

test('a PS5 controller: it is noticed, the left stick walks, the right stick turns, Cross jumps, Options pauses', async ({ page }) => {
  test.setTimeout(100000);
  await page.addInitScript(() => {
    (window as any).__padState = { axes: [0, 0, 0, 0], pressed: [] as number[], on: false };
    navigator.getGamepads = () => {
      const s = (window as any).__padState;
      return s.on ? [{ id: 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)', connected: true, axes: s.axes, buttons: Array.from({ length: 18 }, (_, i) => ({ pressed: s.pressed.includes(i), value: s.pressed.includes(i) ? 1 : 0 })) } as any] : [];
    };
  });
  await page.goto('/?empty=1&start=A'); await page.waitForFunction(() => (window as any).__lw?.ready === true, null, { timeout: 60000 });
  const set = (axes: number[], pressed: number[] = []) => page.evaluate(([a, p]: any) => { const s = (window as any).__padState; s.on = true; s.axes = a; s.pressed = p; }, [axes, pressed]);
  const lw = (f: string, ...a: any[]) => page.evaluate(([fn, args]: any) => (window as any).__lw[fn](...args), [f, a]);
  await set([0, 0, 0, 0]); await lw('advance', 0.2);
  await expect(page.locator('#toast')).toContainText('PS5 controller ready');
  const p0 = (await lw('state')).hero, yaw0 = (await lw('state')).camera.yaw;
  await set([0, -1, 0, 0]); await lw('advance', 1);
  const p1 = (await lw('state')).hero; expect(Math.hypot(p1.x - p0.x, p1.z - p0.z)).toBeGreaterThan(2);
  await set([0, 0, 1, 0]); await lw('advance', 0.5);
  expect(Math.abs((await lw('state')).camera.yaw - yaw0)).toBeGreaterThan(0.3);
  await set([0, 0, 0, 0], [0]); await lw('advance', 0.15);
  expect((await lw('state')).hero.grounded).toBe(false);               // Cross jumped
  await set([0, 0, 0, 0], []); await lw('advance', 1);
  await set([0, 0, 0, 0], [9]); await lw('advance', 0.1);
  await expect(page.locator('#pause')).toBeVisible();
});
