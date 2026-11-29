export interface Choice { label: string; id: string }

/** Talk box at the bottom of the screen. Press E (or click Next) for the next line. */
export class DialogueBox {
  el = document.createElement('div');
  private lines: string[] = [];
  private i = 0;
  private name = '';
  private choices: Choice[] = [];
  private onChoice: (id: string) => void = () => {};

  constructor() {
    this.el.id = 'dialogue';
    this.el.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);width:min(680px,94vw);display:none;z-index:12;font-family:system-ui,sans-serif';
    document.body.appendChild(this.el);
  }

  get open() { return this.el.style.display !== 'none'; }
  get currentLine() { return this.lines[this.i] ?? ''; }
  get speaker() { return this.name; }

  start(name: string, lines: string[], choices: Choice[], onChoice: (id: string) => void) {
    this.name = name; this.lines = lines; this.i = 0; this.choices = choices; this.onChoice = onChoice;
    this.el.style.display = 'block';
    document.exitPointerLock?.();
    this.render();
  }

  close() { this.el.style.display = 'none'; }

  /** Next line. After the last line: show choices if there are some, else close. Returns false when it closed. */
  advance(): boolean {
    if (this.i < this.lines.length - 1) { this.i++; this.render(); return true; }
    if (this.choices.length && !this.atChoices) { this.atChoices = true; this.render(); return true; }
    if (this.atChoices) return true; // wait for a click on a choice
    this.close();
    return false;
  }

  private atChoices = false;

  private render() {
    const last = this.i >= this.lines.length - 1;
    if (!this.choices.length || !last) this.atChoices = false;
    const choiceButtons = this.atChoices
      ? this.choices.map((c) => `<button data-choice="${c.id}">${c.label}</button>`).join('')
      : `<button data-next="1">${last ? (this.choices.length ? 'Next' : 'Bye') : 'Next'} (E)</button>`;
    this.el.innerHTML = `
      <div style="background:#fffdf6;border:4px solid #1f2433;border-radius:18px;padding:14px 18px 14px;box-shadow:0 8px 30px #0006;position:relative;color:#1f2433">
        <div style="position:absolute;left:18px;top:-18px;background:#e8452c;color:#fff;font-weight:900;padding:2px 14px;border-radius:999px;border:3px solid #1f2433;font-size:16px">${this.name}</div>
        <div id="dialogue-text" style="font-size:20px;line-height:1.4;margin-top:8px;min-height:56px">${this.currentLine}</div>
        <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:8px">${choiceButtons}</div>
      </div>
      <style>#dialogue button{font:inherit;font-weight:800;cursor:pointer;border:3px solid #1f2433;background:#f5b81b;border-radius:12px;padding:6px 16px;color:#1f2433}#dialogue button:focus-visible{outline:3px solid #2f6fed}</style>`;
    this.el.querySelector<HTMLButtonElement>('[data-next]')?.addEventListener('click', () => { if (!this.advance()) this.onChoice('close'); });
    this.el.querySelectorAll<HTMLButtonElement>('[data-choice]').forEach((b) => b.addEventListener('click', () => this.onChoice(b.dataset.choice!)));
  }
}
