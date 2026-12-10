import * as THREE from 'three';
import type { Font } from '../gfx/letterMesh';
import { Equipment, SLOTS, type Slot } from '../hero/equipment';
import { HeroVisual } from '../hero/heroVisual';
import { cleanLook, freshLook } from '../hero/look';
import { HORSE_COATS } from '../hero/look';
import { HORSE_OPTIONS, freshRides, type RideLooks } from '../hero/rides';
import { buildHorse } from '../gfx/horse';
import { buildTank } from '../gfx/tank';
import { buildHeroShip } from '../gfx/seaGfx';
import { shipScale } from '../combat/pirateShips';
import { SEA_LEVEL_E } from '../world/terrain';
import { Target } from '../combat/target';

/** How I look, sent to the others. */
export interface InfoMsg { slots: Record<string, string | null>; look: Record<string, unknown>; rides: RideLooks; ship?: object; shipLook?: object }

const num = (v: unknown, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d);

/** Another player. A Target (so your sword, powers and shells hit it) and a letter body that glides to where they are. */
export class RemotePlayer extends Target {
  readonly pid: number;
  name: string;
  land = 'A';
  ride = 0;               // 0 walking, 1 horse, 2 tank
  moving = false;
  tx = 0; ty = 0; tz = 0; tyaw = 0;
  yaw = 0;
  root = new THREE.Group();
  private visual?: HeroVisual;
  private horse?: ReturnType<typeof buildHorse>;
  private tank?: ReturnType<typeof buildTank>;
  private ship?: THREE.Group;
  private shipHull = 0;
  private infoKey = '';
  private spawned = false;
  /** Called when someone swings at this player. The game decides whether it hurts (safe zones, same land). */
  onHit?: (n: number) => void;

  constructor(pid: number, name: string, private font: Font) {
    super('player', 0, 0, 100);
    this.pid = pid; this.name = name;
    this.root.visible = false;
    this.root.rotation.order = 'YXZ';
  }

  /** Hits do not take health here: they are sent to that player, who decides. */
  override takeDamage(n: number) {
    if (n <= 0) return;
    this.hitFlash = 0.15;
    this.onDamage?.(n);
    this.onHit?.(n);
  }
  override stun() { /* the other player moves on their own */ }
  override tase() { /* nothing */ }
  override knock() { /* nothing */ }

  setState(m: any) {
    this.tx = num(m.x); this.ty = num(m.y); this.tz = num(m.z); this.tyaw = num(m.yaw);
    this.land = typeof m.land === 'string' ? m.land.slice(0, 2) : 'A';
    this.moving = !!m.mv; const r = num(m.ride); this.ride = r >= 1 && r <= 3 ? r : 0;
    if (!this.spawned) { this.x = this.tx; this.y = this.ty; this.z = this.tz; this.yaw = this.tyaw; this.spawned = true; }
  }

  setInfo(m: any) {
    const key = JSON.stringify(m);
    if (key === this.infoKey) return;
    this.infoKey = key;
    const eq = new Equipment(typeof m?.slots?.belly === 'string' ? m.slots.belly.slice(0, 1) : 'A');
    for (const s of SLOTS as readonly Slot[]) { const l = m?.slots?.[s]; if (s !== 'belly') eq.slots[s] = typeof l === 'string' && /^[A-Z!?]$/.test(l) ? l : null; }
    if (this.visual) this.root.remove(this.visual.root);
    this.visual = new HeroVisual(this.font, eq);
    const raw: any = { ...freshLook(), ...(m?.look ?? {}), name: this.name };
    raw.owned = ['hat', 'gloves', 'boots', 'body'].map((k) => `${k}:${raw[k]}`);
    const look = cleanLook(raw);
    this.visual.look = look; this.visual.rebuild();
    this.visual.root.rotation.order = 'YXZ';
    this.root.add(this.visual.root);
    const rd: RideLooks = { ...freshRides(), ...(m?.rides ?? {}) };
    if (this.horse) this.root.remove(this.horse);
    if (this.tank) this.root.remove(this.tank);
    const c = HORSE_COATS[look.horse] ?? HORSE_COATS.brown, h = rd.horse ?? freshRides().horse;
    const opt = (k: keyof typeof HORSE_OPTIONS, i: number) => HORSE_OPTIONS[k][Math.max(0, Math.min(HORSE_OPTIONS[k].length - 1, num(i)))].color;
    this.horse = buildHorse(c.coat, opt('mane', h.mane) || c.mane, { blanket: opt('blanket', h.blanket), saddle: opt('saddle', h.saddle), charm: Math.max(0, Math.min(4, num(h.charm))) });
    this.horse.scale.setScalar(0.85); this.horse.visible = false; this.root.add(this.horse);
    const t = rd.tank ?? freshRides().tank;
    this.tank = buildTank({ paint: num(t.paint), stripe: num(t.stripe), flag: num(t.flag), gun: num(t.gun), tracks: num(t.tracks) });
    this.tank.scale.setScalar(0.9); this.tank.visible = false; this.root.add(this.tank);
    if (this.ship) this.root.remove(this.ship);
    const sh = m?.ship ?? {}, lvl = (v: unknown, hi: number) => Math.max(0, Math.min(hi, Math.floor(num(v))));
    this.shipHull = lvl(sh.hull, 3);
    const sl = m?.shipLook ?? {};
    this.ship = buildHeroShip(this.shipHull, lvl(sh.guns, 3), lvl(sh.crew, 6), { paint: lvl(sl.paint, 20), sail: lvl(sl.sail, 20), flag: lvl(sl.flag, 20), figure: lvl(sl.figure, 20), owned: [] } as any);
    this.ship.visible = false; this.root.add(this.ship);
  }

  /** Glide to the last known spot and show the right mount. */
  step(dt: number, time: number) {
    const k = 1 - Math.exp(-dt * 12);
    this.x += (this.tx - this.x) * k; this.z += (this.tz - this.z) * k; this.y += (this.ty - this.y) * k;
    let d = this.tyaw - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); this.yaw += d * k;
    this.root.position.set(this.x, this.y, this.z);
    const v = this.visual;
    if (v) {
      v.root.rotation.y = this.yaw + Math.PI;
      v.root.position.y = this.ride === 1 ? 1.35 : this.ride === 2 ? 2.15 : this.ride === 3 ? 3.05 * shipScale(this.shipHull) - 0.25 : this.moving ? Math.abs(Math.sin(time * 12 + this.pid)) * 0.1 : 0;
      v.root.rotation.z = this.moving && !this.ride ? Math.sin(time * 12 + this.pid) * 0.08 : 0;
    }
    if (this.horse) { this.horse.visible = this.ride === 1; this.horse.rotation.y = this.yaw + Math.PI; if (this.ride === 1) this.horse.gallop(time, this.moving ? 1 : 0); }
    if (this.ship) { this.ship.visible = this.ride === 3; this.ship.rotation.y = this.yaw + Math.PI / 2; this.ship.position.y = this.ride === 3 ? SEA_LEVEL_E - 0.25 - this.y + Math.sin(time * 1.6) * 0.1 : 0; }
    if (this.tank) { this.tank.visible = this.ride === 2; this.tank.rotation.y = this.yaw + Math.PI; if (this.ride === 2) this.tank.roll(time, this.moving ? 1 : 0); }
    super.update(dt);
  }

  get ready() { return !!this.visual; }
  dispose() { this.root.parent?.remove(this.root); }
}
