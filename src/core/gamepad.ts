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
  private idx = 0;
  private menuEl: HTMLElement | null = null;
  /** True while a menu, the shop, the letters screen or a talk box is open (for the game and for tests). */
  inMenu = false;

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
      this.inMenu = menu.length > 0 || this.talking();
      if (menu.length) this.navigate(gp, menu, now);
      else this.prevMenu = { up: false, down: false, a: false };
      for (const [i, keys] of Object.entries(BUTTON_KEYS)) {
        const b = gp.buttons[Number(i)];
        if (!(b && (b.pressed || b.value > 0.6))) continue;
        const n = Number(i);
        if (menu.length && (n === 0 || n === 12 || n === 13 || n === 14 || n === 15 || n === 2 || n === 7 || n === 4 || n === 5 || n === 3)) continue;   // in a menu these only move or press buttons
        if (menu.length && n === 1) { want.add('Escape'); continue; }                                            // B goes back
        if (this.talking() && n === 0) { want.add('KeyE'); continue; }                                           // A moves the talk on
        for (const k of keys) want.add(k);
      }
    }
    for (const k of want) if (!this.held.has(k)) this.input.setKey(k, true);
    for (const k of this.held) if (!want.has(k)) this.input.setKey(k, false);
    this.held = want;
  }

  private talking() { const d = typeof document === 'undefined' ? null : document.getElementById('dialogue'); return !!d && d.style.display !== 'none' && d.style.display !== ''; }

  /** The buttons of whatever is open now: a screen (title, letter pick, pause), the shop or the letters screen. */
  private menuButtons(): HTMLButtonElement[] {
    if (typeof document === 'undefined') return [];
    const open = (e: HTMLElement | null) => !!e && e.style.display !== 'none' && e.style.display !== '';
    const el = Array.from(document.querySelectorAll<HTMLElement>('.screen')).find((e) => e.style.display === 'flex')
      ?? [document.getElementById('shop'), document.getElementById('inventory')].find((e) => open(e)) ?? null;
    if (el !== this.menuEl) { this.menuEl = el; this.idx = 0; }
    return el ? Array.from(el.querySelectorAll<HTMLButtonElement>('button')).filter((b) => !b.disabled && b.offsetParent !== null) : [];
  }

  private navigate(gp: Gamepad, buttons: HTMLButtonElement[], now: number) {
    const up = !!gp.buttons[12]?.pressed || this.ly < -0.6 || !!gp.buttons[14]?.pressed || this.lx < -0.6;
    const down = !!gp.buttons[13]?.pressed || this.ly > 0.6 || !!gp.buttons[15]?.pressed || this.lx > 0.6;
    const a = !!gp.buttons[0]?.pressed;
    this.idx = Math.min(this.idx, buttons.length - 1);
    if ((up || down) && now - this.navAt > 0.22) { this.navAt = now; this.idx = (this.idx + (down ? 1 : -1) + buttons.length) % buttons.length; }
    if (document.activeElement !== buttons[this.idx]) buttons[this.idx].focus();      // also after a screen redraws itself
    if (a && !this.prevMenu.a) buttons[this.idx].click();
    this.prevMenu = { up, down, a };
  }
}
