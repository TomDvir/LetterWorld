import { Enemy, type EnemyType, type HeroLike } from '../combat/enemy';
import type { Online } from './online';
import type { RemotePlayer } from './remotePlayer';
import { inSafeZone } from '../world/zones';
import enemyData from '../data/enemies.json';

/** What the shared enemies need from the game. */
export interface SharedHost {
  enemies: Enemy[];
  hero: { x: number; z: number; hp: number; stun(s: number): void; takeDamage(n: number): number };
  landId: string;
  spawnPuppet(netId: string, type: EnemyType, x: number, z: number): Enemy;
  dropEnemy(e: Enemy): void;
  creditKill(e: Enemy): void;
}

const SEND_EVERY = 0.2;
const NEAR = 110;          // only tell about enemies this close to someone else
const MAX_PER_MESSAGE = 40;
const MAX_HIT = 300;
const PHASES = ['idle', 'chase', 'windup', 'circle', 'dash', 'leap', 'stomp', 'roar', 'special'];
const r1 = (v: number) => Math.round(v * 10) / 10;

/** Enemies and bosses that every player in a server sees. The owner (the server's host for the world's animals, or the player whose story made a boss)
 *  runs the enemy; everybody else sees a puppet and sends the owner their hits. */
export class SharedEnemies {
  private byId = new Map<string, Enemy>();
  private sent = new Map<string, string>();
  private t = 0;
  private counter = 0;
  private proxies = new Map<number, HeroLike & { airHeight: number; stun(s: number): void }>();
  private lingering: { e: Enemy; at: number }[] = [];

  constructor(private g: SharedHost, private o: Online) {
    o.onGame = (m) => this.handle(m);
  }

  get active() { return this.o.online; }
  private me() { return this.o.net.id; }
  private ownerOf(e: Enemy) { return e.ownerPid || this.o.net.host; }
  isMine(e: Enemy) { return !this.active || this.ownerOf(e) === this.me(); }

  /** Called once for each enemy of the world's start, in the same order on every screen. */
  registerDefault(list: Enemy[]) {
    list.forEach((e, i) => { e.netId = 'd' + i; e.isDefault = true; this.byId.set(e.netId, e); this.wire(e); });
  }
  private wire(e: Enemy) {
    e.onPuppetHit = (n) => { const owner = this.ownerOf(e); if (owner && owner !== this.me()) this.o.net.send({ t: 'hit', to: owner, e: e.netId, dmg: Math.min(MAX_HIT, Math.max(1, Math.round(n))) }); };
    e.onPuppetStun = (s) => { const owner = this.ownerOf(e); if (owner && owner !== this.me()) this.o.net.send({ t: 'hit', to: owner, e: e.netId, dmg: 0, stun: Math.min(3, s) }); };
  }

  /** Who the enemy should go after: me, or a player it is closer to. */
  targetFor(e: Enemy): HeroLike & { airHeight?: number; stun?(s: number): void } {
    if (!this.active || this.o.remotes.size === 0) return this.g.hero as any;
    const h = this.g.hero;
    let best: any = this.g.hero, bd = Math.hypot(e.x - h.x, e.z - h.z);
    for (const r of this.o.remotes.values()) {
      if (r.land !== this.g.landId && Math.hypot(r.tx - e.x, r.tz - e.z) > 400) continue;
      const d = Math.hypot(r.tx - e.x, r.tz - e.z);
      if (d < bd && !inSafeZone(r.tx, r.tz)) { bd = d; best = this.proxy(r); }
    }
    return best;
  }
  private proxy(r: RemotePlayer) {
    let p = this.proxies.get(r.pid);
    if (!p) {
      const net = this.o.net;
      p = {
        get x() { return r.tx; }, get z() { return r.tz; }, hp: 100, airHeight: 0,
        takeDamage: (n: number) => { net.send({ t: 'hurt', to: r.pid, dmg: Math.round(n) }); return n; },
        stun: (s: number) => { net.send({ t: 'hurt', to: r.pid, dmg: 0, stun: s }); },
      } as any;
      this.proxies.set(r.pid, p!);
    }
    return p!;
  }

  /** Every frame (even while paused): who is a puppet, who gets announced, what changed. */
  update(dt: number) {
    if (!this.active) { for (const e of this.g.enemies) e.puppet = false; return; }
    const me = this.me();
    for (const e of this.g.enemies) {
      if (!e.netId) {
        if (e.temporary) continue;               // arena fighters belong to one player
        e.netId = `p${me}-${++this.counter}`; e.ownerPid = me; this.byId.set(e.netId, e); this.wire(e); this.announce(e);
      }
      const was = e.puppet;
      e.puppet = this.ownerOf(e) !== me;
      if (was && !e.puppet) { e.phase = 'idle'; if (e.dead) e.respawnTimer = 8; }
      if (!was && e.puppet && !e.dead) e.tx = e.x, e.tz = e.z, e.tyaw = e.yaw, e.tfly = e.flyY;
      if (!e.puppet && e.dead && !e.killSent) {
        e.killSent = true;
        this.o.net.send({ t: 'ek', e: e.netId, by: [...e.hitters] });
      }
      if (!e.puppet && !e.dead && e.killSent) { e.killSent = false; e.hitters.clear(); e.localDamaged = false; }
    }
    for (let i = this.lingering.length - 1; i >= 0; i--) if (performance.now() > this.lingering[i].at) { this.g.dropEnemy(this.lingering[i].e); this.byId.delete(this.lingering[i].e.netId); this.lingering.splice(i, 1); }
    this.t += dt;
    if (this.t < SEND_EVERY) return;
    this.t = 0;
    this.sendSnapshot();
  }

  private sendSnapshot() {
    if (this.o.remotes.size === 0) return;
    const me = this.me(), list: unknown[][] = [];
    for (const e of this.g.enemies) {
      if (!e.netId || e.puppet || this.ownerOf(e) !== me) continue;
      let close = false;
      for (const r of this.o.remotes.values()) if (Math.hypot(r.tx - e.x, r.tz - e.z) < NEAR) { close = true; break; }
      if (!close) continue;
      const row = [e.netId, r1(e.x), r1(e.z), Math.round(e.hp), e.dead ? 1 : 0, Math.round(e.yaw * 100) / 100, Math.max(0, PHASES.indexOf(e.phase)), r1(e.flyY)];
      const key = row.slice(1).join(',');
      if (this.sent.get(e.netId) === key) continue;
      this.sent.set(e.netId, key); list.push(row);
      if (list.length >= MAX_PER_MESSAGE) break;
    }
    if (list.length) this.o.net.send({ t: 'en', list });
  }

  private announce(e: Enemy, to?: number) {
    this.o.net.send({ t: 'ens', e: e.netId, type: e.type, x: r1(e.x), z: r1(e.z), hp: Math.round(e.hp), max: Math.round(e.maxHp), ...(to ? { to } : {}) });
  }

  /** Someone new came in: tell them about the bosses I made that are still around. */
  welcomeNewcomer(id: number) {
    const me = this.me();
    for (const e of this.g.enemies) if (e.netId && !e.isDefault && !e.puppet && e.ownerPid === me && !e.dead) this.announce(e, id);
  }
  /** Someone left: their bosses go with them. */
  playerLeft(id: number) {
    for (const e of this.g.enemies) if (e.ownerPid === id && !e.isDefault) { this.g.dropEnemy(e); this.byId.delete(e.netId); }
    this.proxies.delete(id);
  }

  private handle(m: any) {
    const from = m.from as number;
    switch (m.t) {
      case 'en': {
        if (!Array.isArray(m.list)) return;
        for (const row of m.list.slice(0, 80)) {
          if (!Array.isArray(row)) continue;
          const e = this.byId.get(String(row[0]));
          if (!e || !e.puppet || this.ownerOf(e) !== from) continue;
          const n = (i: number) => (typeof row[i] === 'number' && Number.isFinite(row[i]) ? row[i] as number : 0);
          e.tx = n(1); e.tz = n(2); e.tyaw = n(5); e.tfly = n(7);
          if (Math.hypot(e.tx - e.x, e.tz - e.z) > 25) { e.x = e.tx; e.z = e.tz; }
          e.phase = (PHASES[n(6)] ?? 'idle') as Enemy['phase'];
          const dead = n(4) === 1;
          if (dead && !e.dead) { e.hp = 0; e.dead = true; if (!e.localDamaged) e.deathHandled = true; }
          else if (!dead) {
            if (e.dead) { e.dead = false; e.deathHandled = false; e.localDamaged = false; e.stunTimer = 0; }
            e.hp = n(3);
          }
        }
        return;
      }
      case 'ens': {
        const id = String(m.e ?? '');
        if (!id || this.byId.has(id) || !(m.type in enemyData)) return;
        const e = this.g.spawnPuppet(id, m.type as EnemyType, +m.x || 0, +m.z || 0);
        e.ownerPid = from; e.puppet = true; e.isDefault = false;
        if (typeof m.max === 'number' && m.max > 0) e.maxHp = m.max;
        if (typeof m.hp === 'number') e.hp = m.hp;
        e.tx = e.x; e.tz = e.z;
        this.byId.set(id, e); this.wire(e);
        return;
      }
      case 'hit': {
        const e = this.byId.get(String(m.e ?? ''));
        if (!e || e.puppet || this.ownerOf(e) !== this.me() || e.dead) return;
        const dmg = typeof m.dmg === 'number' ? Math.min(MAX_HIT, Math.max(0, m.dmg)) : 0;
        if (dmg > 0) { e.hitters.add(from); e.netDamage = true; e.takeDamage(dmg); e.netDamage = false; }
        if (typeof m.stun === 'number' && m.stun > 0) e.stun(Math.min(3, m.stun));
        return;
      }
      case 'ek': {
        const e = this.byId.get(String(m.e ?? ''));
        if (!e || !e.puppet) return;
        e.hp = 0; e.dead = true;
        const by: unknown = m.by;
        if (Array.isArray(by) && by.includes(this.me()) && !e.deathHandled) this.g.creditKill(e); else e.deathHandled = true;
        if (!e.isDefault) this.lingering.push({ e, at: performance.now() + 1500 });
        return;
      }
      case 'hurt': {
        const h = this.g.hero, r = this.o.remotes.get(from);
        if (!r || r.land !== this.g.landId) return;
        if (typeof m.dmg === 'number' && m.dmg > 0) h.takeDamage(Math.min(100, m.dmg));
        if (typeof m.stun === 'number' && m.stun > 0) h.stun(Math.min(2, m.stun));
        return;
      }
    }
  }
}
