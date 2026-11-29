import { SLOTS, letterColor, type Equipment, type Slot } from '../hero/equipment';
import { abilityOf, type AbilityManager } from '../abilities/abilities';

const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');

/** Bottom bar: one icon per body slot with its key number, ability name and cooldown timer. */
export class Hud {
  el = document.createElement('div');
  private cells = new Map<Slot, { root: HTMLElement; letter: HTMLElement; name: HTMLElement; sweep: HTMLElement; cd: HTMLElement }>();
  hpBar = document.createElement('div');
  hpFill = document.createElement('div');
  info = document.createElement('div');
  zoneEl = document.createElement('div');
  promptEl = document.createElement('div');
  private zoneTimer = 0 as unknown as number;

  constructor() {
    this.el.id = 'hud';
    this.el.style.cssText = 'position:fixed;left:12px;bottom:12px;display:flex;gap:8px;font-family:system-ui,sans-serif;pointer-events:none;z-index:5;flex-wrap:wrap;max-width:60vw';
    SLOTS.forEach((slot, i) => {
      const root = document.createElement('div');
      root.dataset.hudSlot = slot;
      root.style.cssText = 'position:relative;width:74px;height:74px;border-radius:14px;background:#fffdf6dd;border:3px solid #1f2433;overflow:hidden;text-align:center';
      root.innerHTML = `<div class="key" style="position:absolute;left:5px;top:2px;font-size:12px;font-weight:800;color:#5b6275">${i + 1}</div>
        <div class="l" style="font-size:36px;font-weight:900;line-height:50px;-webkit-text-stroke:1.5px #1f2433"></div>
        <div class="n" style="font-size:10px;font-weight:700;color:#1f2433;line-height:11px;padding:0 2px"></div>
        <div class="sweep" style="position:absolute;left:0;right:0;bottom:0;background:#1f2433aa;height:0"></div>
        <div class="cd" style="position:absolute;inset:0;display:grid;place-items:center;font-size:22px;font-weight:900;color:#fff;text-shadow:0 0 4px #000"></div>`;
      this.el.appendChild(root);
      this.cells.set(slot, {
        root, letter: root.querySelector('.l')!, name: root.querySelector('.n')!,
        sweep: root.querySelector('.sweep')!, cd: root.querySelector('.cd')!,
      });
    });
    // health bar (filled in more by combat in M5)
    this.hpBar.id = 'hp';
    this.hpBar.style.cssText = 'position:fixed;left:12px;top:12px;width:220px;height:18px;border-radius:9px;background:#fffdf6dd;border:3px solid #1f2433;overflow:hidden;pointer-events:none;z-index:5';
    this.hpFill.style.cssText = 'height:100%;background:#18a374;width:100%';
    this.hpBar.appendChild(this.hpFill);
    this.info.id = 'info';
    this.info.style.cssText = 'position:fixed;right:12px;top:12px;font-family:system-ui,sans-serif;text-align:right;pointer-events:none;z-index:5;font-weight:800;color:#1f2433;text-shadow:0 0 4px #fff,0 0 4px #fff';
    this.zoneEl.id = 'zone';
    this.zoneEl.style.cssText = 'position:fixed;left:50%;top:70px;transform:translateX(-50%);font-family:system-ui,sans-serif;font-size:30px;font-weight:900;color:#fff;-webkit-text-stroke:2px #1f2433;paint-order:stroke fill;pointer-events:none;z-index:5;opacity:0;transition:opacity .4s;text-align:center;letter-spacing:.02em';
    this.promptEl.id = 'prompt';
    this.promptEl.style.cssText = 'position:fixed;left:50%;bottom:110px;transform:translateX(-50%);font-family:system-ui,sans-serif;font-size:18px;font-weight:800;color:#1f2433;background:#fffdf6ee;border:3px solid #1f2433;border-radius:999px;padding:4px 18px;pointer-events:none;z-index:6;display:none';
    document.body.append(this.el, this.hpBar, this.info, this.zoneEl, this.promptEl);
  }

  /** "E  Talk to Anka" while standing near someone. */
  setPrompt(text: string | null) {
    this.promptEl.style.display = text ? 'block' : 'none';
    if (text) this.promptEl.textContent = text;
  }

  /** Show the name of the place the hero just entered. */
  showZone(name: string) {
    if (!name) return;
    this.zoneEl.textContent = name;
    this.zoneEl.style.opacity = '1';
    clearTimeout(this.zoneTimer);
    this.zoneTimer = window.setTimeout(() => { this.zoneEl.style.opacity = '0'; }, 3000);
  }

  update(eq: Equipment, abilities: AbilityManager, hp: number, maxHp: number, extra?: { coins: number; weapon: string }) {
    for (const slot of SLOTS) {
      const c = this.cells.get(slot)!;
      const l = eq.slots[slot];
      const ab = l ? abilityOf(l) : null;
      c.letter.textContent = l ?? '';
      c.letter.style.color = l ? hex(letterColor(l)) : '#8c93a8';
      c.name.textContent = ab ? ab.name : '';
      c.root.style.opacity = l ? '1' : '0.45';
      const rem = l ? abilities.cooldownRemaining(l) : 0;
      const total = ab?.cooldown ?? 1;
      c.sweep.style.height = rem > 0 ? `${Math.round((rem / total) * 100)}%` : '0';
      c.cd.textContent = rem > 0 ? String(Math.ceil(rem)) : '';
    }
    if (extra) this.info.innerHTML = `<div id="coins" style="font-size:22px">🪙 ${extra.coins}</div><div style="font-size:14px">${extra.weapon}</div>`;
    this.hpFill.style.width = `${Math.max(0, (hp / maxHp) * 100)}%`;
  }
}
