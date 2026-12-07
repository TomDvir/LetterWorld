import { GEAR, SELL_PRICES, partName, type Shop } from '../shop/shop';
import { weaponInfo, type Weapons } from '../combat/weapons';

/** Anka's shop screen: buy weapons, sell animal parts. */
export class ShopUI {
  el = document.createElement('div');
  tab: 'buy' | 'sell' = 'buy';
  message = '';

  constructor(private shop: Shop, private weapons: Weapons, private getCoins: () => number, private getParts: () => Record<string, number>, private getGear: () => Set<string>, private onClose: () => void) {
    this.el.id = 'shop';
    this.el.style.cssText = 'position:fixed;inset:0;display:none;place-items:center;background:#1f243366;z-index:13;font-family:system-ui,sans-serif';
    document.body.appendChild(this.el);
  }

  /** Which shop is open (Anka's or Cassia's). */
  use(shop: Shop) { this.shop = shop; }

  get open() { return this.el.style.display !== 'none'; }
  setOpen(v: boolean) { this.el.style.display = v ? 'grid' : 'none'; if (v) { document.exitPointerLock?.(); this.message = ''; this.render(); } }

  say(msg: string) { this.message = msg; this.render(); }

  render() {
    const coins = this.getCoins();
    const parts = this.getParts();
    const rows = this.tab === 'buy'
      ? this.shop.weapons.map((id) => {
          const w = weaponInfo(id), owned = this.weapons.owned.has(id), poor = coins < this.shop.price(id);
          const stat = w.kind === 'ranged' ? `${w.damage} dmg, range ${w.range} m` : `${w.damage} dmg, reach ${w.reach} m, swing ${w.swing}s`;
          return `<div class="row"><div><b>${w.name}</b><br><span class="sub">${stat}</span></div>
            <button data-buy="${id}" ${owned || poor ? 'class="off"' : ''}>${owned ? 'Owned' : `🪙 ${this.shop.price(id)}`}</button></div>`;
        }).join('') + this.shop.gear.map((id) => {
          const g = GEAR[id], owned = this.getGear().has(id), poor = coins < this.shop.gearPrice(id);
          return `<div class="row"><div><b>${g.name}</b><br><span class="sub">${g.text}</span></div>
            <button data-buy="${id}" ${owned || poor ? 'class="off"' : ''}>${owned ? 'Owned' : `🪙 ${this.shop.gearPrice(id)}`}</button></div>`;
        }).join('')
      : Object.keys(SELL_PRICES).map((id) => {
          const n = parts[id] ?? 0;
          return `<div class="row"><div><b>${partName(id)}</b> <span class="sub">× ${n}</span></div>
            <div style="display:flex;gap:6px"><button data-sell="${id}" ${n ? '' : 'class="off"'}>Sell 1 · 🪙 ${SELL_PRICES[id]}</button>
            <button data-sell-all="${id}" ${n > 1 ? '' : 'class="off"'}>All · 🪙 ${SELL_PRICES[id] * n}</button></div></div>`;
        }).join('');
    this.el.innerHTML = `
      <style>
        #shop .box{background:#fffdf6;border:4px solid #1f2433;border-radius:20px;padding:18px 22px;width:min(560px,94vw);max-height:92vh;overflow:auto;color:#1f2433;box-shadow:0 10px 40px #0006}
        #shop h2{margin:0;font-size:24px} #shop .top{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px}
        #shop .tabs{display:flex;gap:8px;margin-bottom:10px}
        #shop button{font:inherit;font-weight:800;cursor:pointer;border:3px solid #1f2433;background:#f5b81b;border-radius:12px;padding:6px 14px;color:#1f2433}
        #shop button.off{opacity:.45;cursor:not-allowed;background:#e3dcc9}
        #shop button.tab{background:#fff} #shop button.tab.on{background:#2f6fed;color:#fff}
        #shop button:focus-visible{outline:3px solid #2f6fed}
        #shop .row{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid #e3dcc9}
        #shop .sub{color:#5b6275;font-size:13px}
        #shop #shop-msg{min-height:22px;margin-top:10px;font-weight:700;color:#c23a2b}
      </style>
      <div class="box" role="dialog" aria-label="${this.shop.title}">
        <div class="top"><h2>${this.shop.title}</h2><div id="shop-coins" style="font-size:20px;font-weight:900">🪙 ${coins}</div></div>
        <div class="tabs"><button class="tab ${this.tab === 'buy' ? 'on' : ''}" data-tab="buy">Buy</button><button class="tab ${this.tab === 'sell' ? 'on' : ''}" data-tab="sell">Sell</button></div>
        ${rows}
        <div id="shop-msg">${this.message}</div>
        <div style="text-align:right;margin-top:8px"><button id="shop-close">Bye! (Esc)</button></div>
      </div>`;
    this.el.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach((b) => b.addEventListener('click', () => { this.tab = b.dataset.tab as 'buy' | 'sell'; this.message = ''; this.render(); }));
    this.el.querySelectorAll<HTMLButtonElement>('[data-buy]').forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.buy!;
      const r = this.shop.buy(id);
      const nm = GEAR[id]?.name ?? weaponInfo(id as any).name;
      this.say(r === 'ok' ? `You bought the ${nm}!` : r === 'owned' ? 'You already have that.' : r === 'poor' ? 'Not enough Lettercoin.' : 'This shop does not sell that.');
    }));
    this.el.querySelectorAll<HTMLButtonElement>('[data-sell]').forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.sell!; const r = this.shop.sell(id, 1);
      this.say(r === 'ok' ? `Sold one ${partName(id).toLowerCase()} for ${SELL_PRICES[id]} Lettercoin.` : 'You have none of those.');
    }));
    this.el.querySelectorAll<HTMLButtonElement>('[data-sell-all]').forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.sellAll!; const n = this.getParts()[id] ?? 0; const r = this.shop.sell(id, n);
      this.say(r === 'ok' ? `Sold ${n} for ${SELL_PRICES[id] * n} Lettercoin.` : 'You have none of those.');
    }));
    this.el.querySelector('#shop-close')!.addEventListener('click', () => this.onClose());
  }
}
