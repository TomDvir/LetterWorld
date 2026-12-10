import type { NetClient } from './client';
import { TradeSession, applyDeal, cleanOffer, emptyOffer, offerFits, type Inventory, type Offer } from './trade';
import weaponData from '../data/weapons.json';

export interface TradeHost {
  tradeInv(): Inventory;
  tradeCommit(mine: Offer, theirs: Offer): void;
  toast(text: string): void;
}

const partName = (k: string) => k.replace(/_/g, ' ');
const wName = (id: string) => (weaponData as Record<string, { name: string }>)[id]?.name ?? id;

/** Trading with another player: asking, the trade window, and the swap when both said OK. */
export class TradeFlow {
  session: TradeSession | null = null;
  private box = document.createElement('div');
  private asking = 0;               // the player I asked (waiting for yes)
  private incoming = 0;             // the player who asked me
  private names = new Map<number, string>();

  constructor(private net: NetClient, private host: TradeHost, private nameOf: (id: number) => string) {
    this.box.id = 'trade'; this.box.className = 'screen'; this.box.style.cssText = 'display:none;z-index:25';
    const css = document.createElement('style');
    css.textContent = `#trade .box{background:#fffdf6;border:4px solid #1f2433;border-radius:20px;padding:16px 22px;display:flex;flex-direction:column;gap:10px;min-width:min(560px,94vw);max-height:92vh;overflow:auto;box-shadow:0 10px 40px #0006;text-align:left;font:700 14px system-ui,sans-serif;color:#1f2433}
#trade h2{margin:0;font-family:'Lilita One',sans-serif;font-weight:400;font-size:30px}#trade .cols{display:flex;gap:14px;flex-wrap:wrap}#trade .col{flex:1;min-width:210px;border:3px solid #1f2433;border-radius:12px;padding:8px 10px;display:flex;flex-direction:column;gap:6px}
#trade .col.ok{background:#d9f5e6}#trade button{font:inherit;font-weight:800;border:3px solid #1f2433;border-radius:10px;padding:3px 10px;background:#fffdf6;cursor:pointer;color:#1f2433}#trade button.on{background:#f5b81b}
#trade .row{display:flex;gap:6px;align-items:center;flex-wrap:wrap}#trade .big{font-size:17px;padding:6px 16px}`;
    document.head.appendChild(css); document.body.appendChild(this.box);
  }

  get open() { return !!this.session; }

  /** Ask somebody to trade. */
  ask(id: number) {
    if (this.session || !this.net.players.has(id) || id === this.net.id) return;
    this.asking = id; this.net.send({ t: 'tr', a: 'req', to: id });
    this.host.toast(`Asked ${this.nameOf(id)} to trade…`);
    window.setTimeout(() => { if (this.asking === id && !this.session) { this.asking = 0; this.host.toast('No answer.'); } }, 15000);
  }

  handle(m: any) {
    const from = m.from as number;
    switch (m.a) {
      case 'req':
        if (this.session || this.incoming) { this.net.send({ t: 'tr', a: 'no', to: from }); return; }
        this.incoming = from; this.showRequest(from); return;
      case 'yes': if (this.asking === from && !this.session) { this.asking = 0; this.start(from); } return;
      case 'no': if (this.asking === from) { this.asking = 0; this.host.toast(`${this.nameOf(from)} does not want to trade now.`); } return;
      case 'cancel': if (this.incoming === from) { this.incoming = 0; this.hideRequest(); } if (this.session?.partner === from) this.end(`${this.nameOf(from)} stopped the trade.`); return;
      case 'offer': if (this.session?.partner === from) { this.session.setTheirs(cleanOffer(m.o)); this.render(); } return;
      case 'ok': if (this.session?.partner === from) { this.session.theirAccept(m.k); this.render(); this.check(); } return;
    }
  }
  playerLeft(id: number) { if (this.session?.partner === id) this.end(`${this.nameOf(id)} left.`); if (this.incoming === id) { this.incoming = 0; this.hideRequest(); } }

  private start(id: number) {
    this.session = new TradeSession(this.net.id, id, this.nameOf(id));
    if (document.pointerLockElement) document.exitPointerLock?.();
    this.box.style.display = 'flex'; this.render();
  }

  private showRequest(from: number) {
    this.box.style.display = 'flex';
    this.box.innerHTML = `<div class="box" role="dialog" aria-label="Trade request"><h2></h2><div class="row"><button id="tr-yes" class="big" type="button">Accept</button><button id="tr-no" class="big" type="button">Refuse</button></div></div>`;
    this.box.querySelector('h2')!.textContent = `${this.nameOf(from)} wants to trade`;
    this.box.querySelector('#tr-yes')!.addEventListener('click', () => { this.incoming = 0; this.net.send({ t: 'tr', a: 'yes', to: from }); this.start(from); });
    this.box.querySelector('#tr-no')!.addEventListener('click', () => { this.incoming = 0; this.net.send({ t: 'tr', a: 'no', to: from }); this.hideRequest(); });
    if (document.pointerLockElement) document.exitPointerLock?.();
  }
  private hideRequest() { if (!this.session) this.box.style.display = 'none'; }

  /** Anything on the screen changed: send my side. */
  private offerChanged(o: Offer) {
    const s = this.session!;
    const inv = this.host.tradeInv();
    if (!offerFits(o, inv)) return;
    s.setMine(o); this.net.send({ t: 'tr', a: 'offer', to: s.partner, o });
    this.render();
  }

  private check() {
    const s = this.session;
    if (!s || !s.agreed()) return;
    const inv = this.host.tradeInv();
    if (!applyDeal(inv, s.mine, s.theirs)) { this.cancel('Something you offered is gone.'); return; }
    this.host.tradeCommit(s.mine, s.theirs);
    this.end('Trade done!');
  }

  cancel(msg = 'Trade stopped.') {
    if (this.session) this.net.send({ t: 'tr', a: 'cancel', to: this.session.partner });
    this.end(msg);
  }
  private end(msg: string) { this.session = null; this.box.style.display = 'none'; this.box.innerHTML = ''; this.host.toast(msg); }

  private render() {
    const s = this.session; if (!s) return;
    const inv = this.host.tradeInv(), me = s.mine;
    const list = (o: Offer) => {
      const bits = [o.coins ? `${o.coins} coins` : '', ...o.weapons.map(wName), ...Object.entries(o.parts).map(([k, n]) => `${n} × ${partName(k)}`)].filter(Boolean);
      return bits.length ? bits.join(', ') : 'nothing yet';
    };
    const myWeapons = [...inv.weapons].filter((w) => w !== 'club');
    this.box.innerHTML = `<div class="box" role="dialog" aria-label="Trade"><h2></h2>
      <div class="cols">
        <div class="col${s.myOk === s.key() ? ' ok' : ''}"><b>You give</b>
          <div class="row">Coins: <button id="c-minus" type="button">−10</button><span id="c-n" style="min-width:56px;text-align:center"></span><button id="c-plus" type="button">+10</button><button id="c-all" type="button">all</button></div>
          <div class="row" id="w-row"></div><div class="row" id="p-row"></div>
        </div>
        <div class="col${s.theirOk === s.key() ? ' ok' : ''}"><b id="th-h"></b><div id="th-l"></div><div id="th-s" style="color:#18a374"></div></div>
      </div>
      <div class="row"><button id="t-ok" class="big${s.myOk === s.key() ? ' on' : ''}" type="button"></button><button id="t-no" class="big" type="button">Cancel</button></div></div>`;
    const q = <T extends HTMLElement>(sel: string) => this.box.querySelector(sel) as T;
    q('h2').textContent = `Trade with ${s.partnerName}`;
    q('#c-n').textContent = String(me.coins);
    q('#th-h').textContent = `${s.partnerName} gives`; q('#th-l').textContent = list(s.theirs);
    q('#th-s').textContent = s.theirOk === s.key() ? `${s.partnerName} said OK` : '';
    q('#t-ok').textContent = s.myOk === s.key() ? 'You said OK (waiting)' : 'OK, trade!';
    const setCoins = (n: number) => this.offerChanged({ ...me, coins: Math.max(0, Math.min(inv.coins, n)) });
    q('#c-minus').onclick = () => setCoins(me.coins - 10); q('#c-plus').onclick = () => setCoins(me.coins + 10); q('#c-all').onclick = () => setCoins(inv.coins);
    const wr = q('#w-row');
    if (!myWeapons.length) wr.textContent = 'No spare weapons.';
    for (const w of myWeapons) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = wName(w); if (me.weapons.includes(w)) b.className = 'on';
      b.onclick = () => this.offerChanged({ ...me, weapons: me.weapons.includes(w) ? me.weapons.filter((x) => x !== w) : [...me.weapons, w] });
      wr.appendChild(b);
    }
    const pr = q('#p-row');
    for (const [k, have] of Object.entries(inv.parts)) {
      if (have <= 0) continue;
      const cur = me.parts[k] ?? 0, wrap = document.createElement('span'); wrap.className = 'row';
      const minus = document.createElement('button'), plus = document.createElement('button'), lab = document.createElement('span');
      minus.type = plus.type = 'button'; minus.textContent = '−'; plus.textContent = '+'; lab.textContent = `${partName(k)} ${cur}/${have}`;
      const set = (n: number) => { const parts = { ...me.parts }; if (n <= 0) delete parts[k]; else parts[k] = Math.min(have, n); this.offerChanged({ ...me, parts }); };
      minus.onclick = () => set(cur - 1); plus.onclick = () => set(cur + 1);
      wrap.append(minus, lab, plus); pr.appendChild(wrap);
    }
    q('#t-ok').onclick = () => { if (s.myOk === s.key()) return; const k = s.accept(); this.net.send({ t: 'tr', a: 'ok', to: s.partner, k }); this.render(); this.check(); };
    q('#t-no').onclick = () => this.cancel();
  }
}
export { emptyOffer };
