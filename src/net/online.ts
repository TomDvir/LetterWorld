import * as THREE from 'three';
import type { Font } from '../gfx/letterMesh';
import { NetClient } from './client';
import { RemotePlayer, type InfoMsg } from './remotePlayer';
import { cleanChat, cleanCode, cleanName } from './protocol';
import { serverUrl } from './config';
import { friendCode } from './p2p';
import { inSafeZone } from '../world/zones';
import type { Target } from '../combat/target';
import { TradeFlow } from './tradeFlow';
import type { Inventory, Offer } from './trade';
import type { Equipment } from '../hero/equipment';
import type { Look } from '../hero/look';
import type { RideLooks } from '../hero/rides';

/** What the online layer needs from the game. */
export interface OnlineHost {
  scene: THREE.Scene;
  font: Font;
  time: number;
  landId: string;
  hero: { x: number; y: number; z: number; yaw: number; moving: boolean; hp: number; takeDamage(n: number): number };
  equipment: Equipment;
  visual: { look: Look };
  rides: RideLooks;
  riding: boolean; driving: boolean; sailingShip: boolean;
  shipUp: object; shipLook: object;
  tradeInv(): Inventory;
  tradeCommit(mine: Offer, theirs: Offer): void;
  addRemoteTarget(t: Target): void;
  removeRemoteTarget(t: Target): void;
  toast(text: string): void;
  popup(x: number, y: number, z: number, text: string, color: string): void;
}

const SEND_EVERY = 0.1;
const MAX_SHOWN = 12;
const SHOW_RANGE = 170;
const PVP_MAX = 60;

/** Everything about playing with others: the connection, the other players, chat, and the room panel. */
export class Online {
  net = new NetClient();
  remotes = new Map<number, RemotePlayer>();
  /** Fired for messages the game itself handles (enemies, fights). */
  onGame: (m: any) => void = () => {};
  /** Fired when a player comes or goes (the shared enemies tell newcomers about bosses). */
  onJoin: (id: number) => void = () => {};
  onLeave: (id: number) => void = () => {};
  private sendT = 0;
  private infoKey = '';
  private infoT = 0;
  private logEl = document.createElement('div');
  private chatEl = document.createElement('input');
  private panel = document.createElement('div');
  private badge = document.createElement('div');
  private base = serverUrl();
  name = 'Letter';
  chatOpen = false;
  trade!: TradeFlow;
  /** Closes the pause menu too (set by the game). */
  closeAll: () => void = () => {};
  /** Key Y: ask the nearest player (within 20 steps) to trade. */
  askNearest() {
    let best: RemotePlayer | null = null, bd = 20;
    for (const r of this.remotes.values()) { const d = Math.hypot(r.tx - this.g.hero.x, r.tz - this.g.hero.z); if (r.land === this.g.landId && d < bd) { bd = d; best = r; } }
    if (best) this.trade.ask(best.pid); else this.g.toast(this.online ? 'Nobody close enough to trade with. Walk up to a player and press Y.' : 'Trading needs an online server.');
  }

  constructor(private g: OnlineHost) {
    this.name = cleanName(g.visual.look.name || `Letter ${g.equipment.slots.belly}`);
    this.trade = new TradeFlow(this.net, g, (id) => this.net.players.get(id) ?? 'Someone');
    this.net.onMessage = (m) => this.handle(m);
    this.net.onStatus = () => this.refreshPanel();
    this.buildUi();
  }

  get enabled() { return !!this.base; }
  get online() { return this.net.status === 'online'; }
  get count() { return this.online ? this.net.players.size : 1; }

  /** Press Play: join a room with space. Never blocks the game: if the server is away you play alone. */
  async autoJoin() {
    if (!this.base) return false;
    this.name = cleanName(this.g.visual.look.name || `Letter ${this.g.equipment.slots.belly}`);
    const ok = await this.net.autoJoin(this.base, this.name);
    if (ok) this.afterJoin();
    return ok;
  }
  async joinCode(code: string) {
    const c = cleanCode(code);
    if (!this.base || c.length < 3) return false;
    this.leave();
    const ok = await this.net.connect(this.base, c, this.name);
    if (ok) this.afterJoin(); else if (this.net.status === 'full') this.g.toast('That server is full.'); else this.g.toast('Could not reach the server.');
    return ok;
  }
  /** Make a game for a friend: you get a short code, your friend types it (or opens the link). No server needed. */
  async hostFriend() {
    this.leave();
    this.name = cleanName(this.g.visual.look.name || `Letter ${this.g.equipment.slots.belly}`);
    for (let i = 0; i < 4; i++) {
      if (await this.net.connect('p2p:host', friendCode(), this.name, 15000)) { this.afterJoin(); return true; }
    }
    this.g.toast('Could not start a game for a friend. Is the internet working?');
    return false;
  }
  async joinFriend(code: string) {
    const c = cleanCode(code);
    if (c.length < 3) return false;
    this.leave();
    this.name = cleanName(this.g.visual.look.name || `Letter ${this.g.equipment.slots.belly}`);
    const ok = await this.net.connect('p2p:join', c, this.name, 15000);
    if (ok) this.afterJoin(); else this.g.toast(this.net.status === 'full' ? 'That game is full.' : 'Could not find that friend code.');
    return ok;
  }
  /** A link a friend can click to join. */
  inviteLink() { return `${location.origin}${location.pathname}?friend=${this.net.room}`; }
  private afterJoin() {
    this.infoKey = ''; this.sendInfo(true);
    for (const [id, name] of this.net.players) if (id !== this.net.id) this.ensure(id, name);
    this.g.toast(`You are in server ${this.net.room}. ${this.net.players.size} player${this.net.players.size === 1 ? '' : 's'} here. Press Enter to chat.`);
    this.refreshPanel();
  }
  leave() {
    if (this.trade.open) this.trade.cancel();
    for (const r of this.remotes.values()) { r.dispose(); this.g.removeRemoteTarget(r); }
    this.remotes.clear();
    this.net.close();
    this.refreshPanel();
  }

  private ensure(id: number, name: string) {
    let r = this.remotes.get(id);
    if (!r) {
      r = new RemotePlayer(id, name, this.g.font);
      const rp = r;
      rp.onHit = (n) => this.hitPlayer(rp, n);
      rp.onDamage = (n) => this.g.popup(rp.x, rp.y + 2.6, rp.z, String(Math.round(n)), '#ff8a7a');
      this.remotes.set(id, rp); this.g.scene.add(rp.root); this.g.addRemoteTarget(rp);
    }
    r.name = name;
    return r;
  }

  /** My sword reached another player: tell them (they decide if it hurts). */
  private hitPlayer(r: RemotePlayer, n: number) {
    if (r.land !== this.g.landId) return;
    this.net.send({ t: 'hit', to: r.pid, dmg: Math.min(PVP_MAX, Math.max(1, Math.round(n))) });
  }

  private handle(m: any) {
    switch (m.t) {
      case 'welcome': break;
      case 'join': this.ensure(m.id, cleanName(m.name)); this.say('', `${cleanName(m.name)} joined`); this.sendInfo(true, m.id); this.onJoin(m.id); break;
      case 'leave': { const r = this.remotes.get(m.id); if (r) { this.say('', `${r.name} left`); r.dispose(); this.g.removeRemoteTarget(r); this.remotes.delete(m.id); } this.trade.playerLeft(m.id); this.onLeave(m.id); break; }
      case 's': { const r = this.remotes.get(m.from) ?? this.ensure(m.from, this.net.players.get(m.from) ?? 'Letter'); r.setState(m); break; }
      case 'info': { const r = this.remotes.get(m.from) ?? this.ensure(m.from, this.net.players.get(m.from) ?? 'Letter'); r.setInfo(m); break; }
      case 'chat': this.say(cleanName(m.name), cleanChat(m.text)); break;
      case 'tr': this.trade.handle(m); break;
      case 'hit': if (m.e !== undefined) this.onGame(m); else this.hurtMe(m); break;
      case 'closed': this.g.toast('Lost the connection. You play alone now.'); this.leave(); break;
      default: this.onGame(m);
    }
  }

  /** Another player hit me. It only counts away from safe places and in the same land. */
  private hurtMe(m: any) {
    const r = this.remotes.get(m.from), g = this.g;
    if (!r || r.land !== g.landId || typeof m.dmg !== 'number') return;
    if (inSafeZone(g.hero.x, g.hero.z) || inSafeZone(r.tx, r.tz)) return;
    const d = Math.min(PVP_MAX, Math.max(0, m.dmg));
    if (Math.hypot(r.tx - g.hero.x, r.tz - g.hero.z) > 40) return;     // too far away to be true
    g.hero.takeDamage(d);
  }

  /** Called every frame. */
  update(dt: number) {
    if (!this.online) return;
    const g = this.g;
    this.sendT += dt; this.infoT += dt;
    if (this.sendT >= SEND_EVERY) {
      this.sendT = 0;
      const h = g.hero, r2 = (v: number) => Math.round(v * 100) / 100;
      this.net.send({ t: 's', x: r2(h.x), y: r2(h.y), z: r2(h.z), yaw: r2(h.yaw), land: g.landId, mv: h.moving ? 1 : 0, ride: g.sailingShip ? 3 : g.driving ? 2 : g.riding ? 1 : 0 });
    }
    if (this.infoT > 2) { this.infoT = 0; this.sendInfo(false); }
    // show the nearest ones in this land (the drawing budget stays small)
    const near: { r: RemotePlayer; d: number }[] = [];
    for (const r of this.remotes.values()) {
      r.step(dt, g.time);
      const d = Math.hypot(r.x - g.hero.x, r.z - g.hero.z);
      if (r.ready && r.land === g.landId && d < SHOW_RANGE) near.push({ r, d }); else r.root.visible = false;
    }
    near.sort((a, b) => a.d - b.d);
    near.forEach((n, i) => { n.r.root.visible = i < MAX_SHOWN; });
    this.fadeLog(dt);
  }

  private sendInfo(force: boolean, to?: number) {
    const g = this.g, l = g.visual.look;
    const info: InfoMsg = { slots: { ...g.equipment.slots }, look: { color: l.color, flip: l.flip, face: l.face, hat: l.hat, gloves: l.gloves, boots: l.boots, body: l.body, horse: l.horse }, rides: { horse: { ...g.rides.horse }, tank: { ...g.rides.tank }, owned: [] }, ship: { ...g.shipUp }, shipLook: { ...g.shipLook, owned: [] } };
    const key = JSON.stringify(info);
    if (!force && !to && key === this.infoKey) return;
    this.infoKey = key;
    this.net.send({ t: 'info', ...info, ...(to ? { to } : {}) });
  }

  // ---------- chat and the panel ----------
  private buildUi() {
    const css = document.createElement('style');
    css.textContent = `#chatlog{position:fixed;left:12px;bottom:150px;width:min(360px,60vw);display:flex;flex-direction:column;gap:2px;pointer-events:none;z-index:6;font:700 14px system-ui,sans-serif}
#chatlog div{background:#1f2433aa;color:#fff;border-radius:8px;padding:3px 8px;text-shadow:0 1px 0 #0008;transition:opacity .6s}#chatlog b{color:#ffd966}
#chatin{position:fixed;left:12px;bottom:120px;width:min(360px,60vw);z-index:7;display:none;font:700 15px system-ui,sans-serif;border:3px solid #1f2433;border-radius:10px;padding:5px 9px}
#onlinebadge{position:fixed;right:12px;top:78px;z-index:6;background:#1f2433cc;color:#fff;border-radius:10px;padding:3px 9px;font:700 13px system-ui,sans-serif;display:none}
#onlinepanel .row{display:flex;gap:6px;align-items:center;justify-content:center}#onlinepanel input{font:inherit;font-weight:800;text-transform:uppercase;border:3px solid #1f2433;border-radius:10px;padding:4px 10px;width:130px;text-align:center}
#onlinepanel .names{font-weight:700;color:#3d4660;font-size:14px;max-width:320px}`;
    document.head.appendChild(css);
    this.logEl.id = 'chatlog';
    this.chatEl.id = 'chatin'; this.chatEl.maxLength = 120; this.chatEl.placeholder = 'Say something… (Enter sends, Esc closes)'; this.chatEl.autocomplete = 'off';
    this.badge.id = 'onlinebadge';
    this.panel.id = 'onlinepanel'; this.panel.className = 'screen';
    this.panel.style.cssText = 'display:none;z-index:35';
    document.body.append(this.logEl, this.chatEl, this.badge, this.panel);
    this.chatEl.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') { const t = cleanChat(this.chatEl.value); if (t) this.net.send({ t: 'chat', text: t }); this.closeChat(); }
      else if (e.key === 'Escape') this.closeChat();
    });
    this.chatEl.addEventListener('keyup', (e) => e.stopPropagation());
  }

  openChat() {
    if (!this.online) return;
    this.chatOpen = true; this.chatEl.style.display = 'block'; this.chatEl.value = ''; this.chatEl.focus();
    if (document.pointerLockElement) document.exitPointerLock?.();
  }
  closeChat() { this.chatOpen = false; this.chatEl.style.display = 'none'; this.chatEl.blur(); }

  say(who: string, text: string) {
    const d = document.createElement('div');
    if (who) { const b = document.createElement('b'); b.textContent = who + ':'; d.append(b, ' ' + text); } else { const i = document.createElement('i'); i.textContent = text; d.append(i); }
    (d as any)._t = 9;
    this.logEl.appendChild(d);
    while (this.logEl.children.length > 7) this.logEl.firstElementChild!.remove();
  }
  private fadeLog(dt: number) {
    for (const c of [...this.logEl.children] as HTMLElement[]) {
      const t = ((c as any)._t -= dt);
      if (t < 1) c.style.opacity = '0';
      if (t < 0) c.remove();
    }
  }

  /** The "Online" box in the pause menu. */
  showPanel(onClose: () => void) {
    this.panelClose = onClose;
    this.panel.style.display = 'flex';
    this.refreshPanel();
  }
  private panelClose: () => void = () => {};
  hidePanel() { this.panel.style.display = 'none'; }
  get panelOpen() { return this.panel.style.display === 'flex'; }
  refreshPanel() {
    const n = this.count;
    this.badge.style.display = this.online ? 'block' : 'none';
    document.body.classList.toggle('online', this.online);
    this.badge.textContent = this.online ? `${this.net.p2p ? 'Friend code' : 'Server'} ${this.net.room} · ${n} online` : '';
    if (!this.panelOpen) return;
    const names = [...this.net.players].map(([, nm]) => nm).join(', ');
    this.panel.innerHTML = `<div class="box" role="dialog" aria-label="Online">
      <h2>Online</h2>
      ${!this.enabled || this.net.p2p ? ''
        : this.online ? `<div>Server code: <b style="font-size:26px;letter-spacing:3px">${this.net.room}</b></div><div class="names">${n} player${n === 1 ? '' : 's'}: <span id="onl-names"></span></div><div class="names">Tell your friends this code. They type it below to join you.</div><div id="onl-trade" class="row" style="flex-wrap:wrap"></div>`
        : `<div class="names">${this.net.status === 'connecting' ? 'Connecting…' : 'You are not in a server.'}</div>`}
      ${this.enabled ? `<div class="row"><input id="onl-code" maxlength="12" placeholder="CODE" autocomplete="off"><button id="onl-join" type="button">Join</button></div>
      <button id="onl-auto" type="button">Join any server with space</button>` : ''}
      ${this.online && this.net.p2p ? `<div>Friend code: <b style="font-size:30px;letter-spacing:4px">${this.net.room}</b></div><div class="names">${n} player${n === 1 ? '' : 's'}: <span id="onl-names"></span></div><div class="names">Your friend opens the game, pauses, taps Online and types this code. Or send this link:<br><span style="user-select:all">${this.inviteLink()}</span></div>` : ''}
      ${!this.online ? `<button id="onl-host" type="button">Start a game for my friend</button><div class="row"><input id="onl-fcode" maxlength="6" placeholder="FRIEND CODE" autocomplete="off"><button id="onl-fjoin" type="button">Join my friend</button></div>` : ''}
      ${this.online ? '<button id="onl-leave" type="button">Leave this game</button>' : ''}
      <button id="onl-back" type="button">Back</button><div id="onl-msg" style="min-height:18px;font-weight:700;color:#18a374"></div></div>`;
    const q = (s: string) => this.panel.querySelector(s) as HTMLElement | null;
    if (q('#onl-names')) q('#onl-names')!.textContent = names;
    const tr = q('#onl-trade');
    if (tr) for (const [id, nm] of this.net.players) { if (id === this.net.id) continue; const b = document.createElement('button'); b.type = 'button'; b.textContent = `Trade with ${nm}`; b.onclick = () => { this.hidePanel(); this.closeAll(); this.trade.ask(id); }; tr.appendChild(b); }
    const code = q('#onl-code') as HTMLInputElement | null;
    code?.addEventListener('keydown', (e) => e.stopPropagation());
    code?.addEventListener('keyup', (e) => e.stopPropagation());
    q('#onl-join')?.addEventListener('click', async () => { q('#onl-msg')!.textContent = 'Joining…'; const ok = await this.joinCode(code!.value); if (!ok && this.panelOpen) q('#onl-msg')!.textContent = this.net.status === 'full' ? 'That server is full.' : 'Could not join that server.'; });
    q('#onl-auto')?.addEventListener('click', async () => { this.leave(); q('#onl-msg')!.textContent = 'Looking for a server…'; await this.autoJoin(); this.refreshPanel(); });
    const fc = q('#onl-fcode') as HTMLInputElement | null;
    fc?.addEventListener('keydown', (e) => e.stopPropagation()); fc?.addEventListener('keyup', (e) => e.stopPropagation());
    q('#onl-host')?.addEventListener('click', async () => { q('#onl-msg')!.textContent = 'Making your game…'; await this.hostFriend(); this.refreshPanel(); });
    q('#onl-fjoin')?.addEventListener('click', async () => { q('#onl-msg')!.textContent = 'Looking for your friend…'; const ok = await this.joinFriend(fc!.value); if (!ok && this.panelOpen) q('#onl-msg')!.textContent = 'Could not find that code. Check it and try again.'; else this.refreshPanel(); });
    q('#onl-leave')?.addEventListener('click', () => { this.leave(); });
    q('#onl-back')?.addEventListener('click', () => { this.hidePanel(); this.panelClose(); });
  }
}
