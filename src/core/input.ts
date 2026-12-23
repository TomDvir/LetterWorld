/** Ask for the mouse; the browser may refuse (already locked, window not in front), which is fine. */
export function lockPointer(el: HTMLElement) {
  try { (el.requestPointerLock?.() as unknown as Promise<void> | undefined)?.catch?.(() => {}); } catch { /* refused */ }
}
/** Keyboard and mouse state. Tests can also set keys directly. */
export class Input {
  private down = new Set<string>();
  private pressed = new Set<string>();
  mouseDX = 0;
  mouseDY = 0;
  /** Walk stick of the touch controls (-1 to 1). */
  stickX = 0;
  stickY = 0;
  locked = false;
  /** Called when the mouse is let go (the player pressed Esc). */
  onLockLost?: () => void;

  attach(el: HTMLElement) {
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      const tg = e.target as HTMLElement | null;
      if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA')) return;   // typing a chat line or a code
      this.setKey(e.code, true);
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => this.setKey(e.code, false));
    window.addEventListener('blur', () => this.down.clear());
    el.addEventListener('click', () => { if (!this.locked) lockPointer(el); });
    document.addEventListener('pointerlockchange', () => {
      const was = this.locked;
      this.locked = document.pointerLockElement === el;
      if (was && !this.locked) this.onLockLost?.();
    });
    window.addEventListener('mousedown', (e) => { if (this.locked && e.button === 0) this.setKey('Mouse0', true); });
    window.addEventListener('mouseup', (e) => { if (e.button === 0) this.setKey('Mouse0', false); });
    window.addEventListener('mousemove', (e) => {
      if (!this.locked) return;
      this.mouseDX += e.movementX;
      this.mouseDY += e.movementY;
    });
  }

  setKey(code: string, isDown: boolean) {
    if (isDown && !this.down.has(code)) this.pressed.add(code);
    if (isDown) this.down.add(code); else this.down.delete(code);
  }
  isDown(code: string) { return this.down.has(code); }
  /** True once per key press. */
  wasPressed(code: string) { return this.pressed.has(code); }
  endFrame() { this.pressed.clear(); this.mouseDX = 0; this.mouseDY = 0; }
}
