import type { Input } from './input';

/**
 * Game controller support (Xbox, PlayStation, Switch Pro and other pads that Chrome on a Mac knows).
 *  Left stick walk · right stick look · A jump · X or right trigger swing · B talk or use · Y get on or off the horse or ship
 *  D-pad up, right, down, left and the two bumpers = letter powers 1 to 6 · Start pause · Back (Select) your letters
 * In menus (title, letter pick, pause) the D-pad or left stick moves between buttons and A presses the button.
 */
const BUTTON_KEYS: Record<number, string[]> = {
  0: ['Space'], 1: ['KeyE'], 2: ['Mouse0'], 3: ['KeyH'], 4: ['Digit5'], 5: ['Digit6'], 7: ['Mouse0'], 8: ['KeyI'], 9: ['Escape'],
  12: ['Digit1'], 15: ['Digit2'], 13: ['Digit3'], 14: ['Digit4'],
};
const DEAD = 0.2;

export class GamepadInput {
  lx = 0; ly = 0; rx = 0; ry = 0;
  connected = false;
  private held = new Set<string>();
  private prevMenu = { up: false, down: false, a: false };
  private navAt = 0;

  constructor(private input: Input) {}

  private static dead(x: number, y: number): [number, number] {
    const m = Math.hypot(x, y);
    if (m < DEAD) return [0, 0];
    const k = (m - DEAD) / (1 - DEAD) / m;
    return [x * k, y * k];
  }

  /** Reads the pad once per step and turns its buttons into key presses. `now` is in seconds. */
  poll(now: number) {
    const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? Array.from(navigator.getGamepads()) : [];
    const gp = pads.find((p) => p && p.connected) ?? null;
    const want = new Set<string>();
    if (!gp) {
      this.lx = this.ly = this.rx = this.ry = 0; this.connected = false;
    } else {
      this.connected = true;
      [this.lx, this.ly] = GamepadInput.dead(gp.axes[0] ?? 0, gp.axes[1] ?? 0);
      [this.rx, this.ry] = GamepadInput.dead(gp.axes[2] ?? 0, gp.axes[3] ?? 0);
      const menu = this.menuButtons();
      if (menu.length) this.navigate(gp, menu, now);
      else this.prevMenu = { up: false, down: false, a: false };
      for (const [i, keys] of Object.entries(BUTTON_KEYS)) {
        const b = gp.buttons[Number(i)];
        if (b && (b.pressed || b.value > 0.6)) for (const k of keys) want.add(k);
      }
      if (this.ly < -0.6 || this.ly > 0.6) { /* stick walks; handled by the game */ }
    }
    for (const k of want) if (!this.held.has(k)) this.input.setKey(k, true);
    for (const k of this.held) if (!want.has(k)) this.input.setKey(k, false);
    this.held = want;
  }

  /** The buttons of the screen that is open now (title, letter pick or pause), if any. */
  private menuButtons(): HTMLButtonElement[] {
    if (typeof document === 'undefined') return [];
    const screen = Array.from(document.querySelectorAll<HTMLElement>('.screen')).find((e) => e.style.display === 'flex');
    return screen ? Array.from(screen.querySelectorAll<HTMLButtonElement>('button')).filter((b) => !b.disabled && b.offsetParent !== null) : [];
  }

  private navigate(gp: Gamepad, buttons: HTMLButtonElement[], now: number) {
    const up = !!gp.buttons[12]?.pressed || this.ly < -0.6 || !!gp.buttons[14]?.pressed || this.lx < -0.6;
    const down = !!gp.buttons[13]?.pressed || this.ly > 0.6 || !!gp.buttons[15]?.pressed || this.lx > 0.6;
    const a = !!gp.buttons[0]?.pressed;
    let i = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (i < 0) { i = 0; buttons[0].focus(); }
    if ((up || down) && now - this.navAt > 0.22) {
      this.navAt = now;
      i = (i + (down ? 1 : -1) + buttons.length) % buttons.length;
      buttons[i].focus();
    }
    if (a && !this.prevMenu.a) buttons[i].click();
    this.prevMenu = { up, down, a };
  }
}
