import * as THREE from 'three';
import { Input } from './core/input';
import { Rng } from './core/rng';
import { Events } from './core/events';
import { HeroBody } from './hero/heroBody';
import { Equipment, type Slot } from './hero/equipment';
import { HeroVisual } from './hero/heroVisual';
import { InventoryUI } from './ui/inventory';
import { Hud } from './ui/hud';
import { AbilityManager } from './abilities/abilities';
import { Target } from './combat/target';
import { Enemy, type EnemyType } from './combat/enemy';
import { Projectile, Weapons, weaponInfo, type WeaponId } from './combat/weapons';
import { coinsAfterDefeat } from './combat/rules';
import { Effects } from './gfx/effects';
import { TargetView } from './gfx/targetView';
import { EnemyView } from './gfx/enemyViews';
import { buildWeapon } from './gfx/weaponMesh';
import { loadNpcs, nearestTalkable, type Npc } from './npc/npc';
import { NpcView } from './gfx/npcViews';
import { DialogueBox } from './ui/dialogueBox';
import { ShopUI } from './ui/shopUi';
import { Shop } from './shop/shop';
import { addCollider } from './world/colliders';
import { CameraRig } from './hero/cameraRig';
import { type Font } from './gfx/letterMesh';
import { blobShadow } from './gfx/world';
import { buildLandA, type LandA } from './gfx/landA';
import { CAMPFIRE, SPAWNS, TELEPORTS, WAKE_POINT, zoneAt } from './world/zones';
import { heightAt } from './world/terrain';
import enemyData from './data/enemies.json';

export const STEP = 1 / 60;
const PICKUP_RADIUS = 2.5;
const PART_CHANCE = 0.6;

class Pickup {
  age = 0;
  constructor(public x: number, public z: number, public value: number) {}
}

export class Game {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(60, 1, 0.1, 900);
  input = new Input();
  rng = new Rng(2024);
  events = new Events();
  hero = new HeroBody(WAKE_POINT.x, WAKE_POINT.z);
  rig = new CameraRig();
  equipment: Equipment;
  weapons = new Weapons();
  visual: HeroVisual;
  inventory: InventoryUI;
  hud = new Hud();
  abilities: AbilityManager;
  effects: Effects;
  targets: Target[] = [];
  views: TargetView[] = [];
  enemyViews: EnemyView[] = [];
  projectiles: { p: Projectile; mesh: THREE.Mesh }[] = [];
  pickups: { p: Pickup; mesh: THREE.Mesh }[] = [];
  coins = 0;
  parts: Record<string, number> = {};
  defeats = 0;
  land: LandA;
  npcs: Npc[] = loadNpcs();
  npcViews: NpcView[] = [];
  dialogue = new DialogueBox();
  shop: Shop;
  shopUi: ShopUI;
  /** 0 = quest not started, 1 to 5 = current step, 6 = finished. The quest engine (M8) sets this. */
  questStep = 0;
  talkingTo: Npc | null = null;
  zoneId = '';
  heroMesh: THREE.Group;
  weaponPivot = new THREE.Group();
  weaponMesh: THREE.Group | null = null;
  shadow = blobShadow();
  private acc = 0;
  private last = performance.now();
  time = 0;
  frames = 0;
  private fpsStart = performance.now();
  private fpsFrames = 0;
  fpsValue = 60;

  constructor(public renderer: THREE.WebGLRenderer, font: Font, startLetter = 'A') {
    this.scene.background = new THREE.Color(0xbfe3ff);
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x8899aa, 1.6));
    const sun = new THREE.DirectionalLight(0xffffff, 2);
    sun.position.set(30, 60, 20);
    this.scene.add(sun);
    this.land = buildLandA(this.scene);
    this.equipment = new Equipment(startLetter);
    this.visual = new HeroVisual(font, this.equipment);
    this.heroMesh = this.visual.root;
    this.weaponPivot.position.set(-0.95, 1.2, 0.4);
    this.heroMesh.add(this.weaponPivot);
    this.refreshWeaponMesh();
    this.inventory = new InventoryUI(this.equipment, this.weapons, () => this.visual.rebuild(), () => this.refreshWeaponMesh());
    this.effects = new Effects(this.scene);
    this.shop = new Shop(this.wallet(), (what, id) => {
      if (what === 'buy') { this.refreshWeaponMesh(); this.inventory.render(); this.events.emit('boughtWeapon', { id }); }
      else this.events.emit('soldPart', { id });
    });
    this.shopUi = new ShopUI(this.shop, this.weapons, () => this.coins, () => this.parts, () => this.closeShop());
    for (const n of this.npcs) {
      const v = new NpcView(font, n);
      this.npcViews.push(v);
      this.scene.add(v.root);
      addCollider(n.x, n.z, 0.8 * n.scale);
    }
    this.abilities = new AbilityManager(this.equipment, {
      hero: this.hero,
      targets: () => this.targets,
      fx: (e) => this.effects.handle(e, this.hero),
    });
    this.hero.onDamage = (n) => this.effects.damageNumber(this.hero.x, this.hero.y + 3.2, this.hero.z, `-${Math.round(n)}`, '#ff6a50');
    this.scene.add(this.heroMesh, this.shadow);
    this.input.attach(renderer.domElement);
    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.syncVisuals();
  }

  resize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  /** The shop works on these live values of the game. */
  private wallet() {
    const g = this;
    return {
      get coins() { return g.coins; }, set coins(v: number) { g.coins = v; },
      get parts() { return g.parts; }, set parts(v: Record<string, number>) { g.parts = v; },
      get weapons() { return g.weapons; },
    };
  }

  get paused() { return this.inventory.open || this.dialogue.open || this.shopUi.open; }

  // ---------- talking and shopping ----------
  talk(npc: Npc) {
    const d = npc.dialogueFor(this.questStep);
    this.talkingTo = npc;
    const choices = d.shop ? [{ label: 'Shop', id: 'shop' }, { label: 'Bye', id: 'close' }] : [];
    this.dialogue.start(npc.name, d.lines, choices, (id) => {
      this.dialogue.close();
      if (id === 'shop') this.shopUi.setOpen(true);
      else this.endTalk();
    });
    this.events.emit('talked', { id: npc.id });
  }
  private endTalk() { const n = this.talkingTo; this.talkingTo = null; if (n) this.events.emit('talkEnded', { id: n.id }); }
  closeShop() { this.shopUi.setOpen(false); this.endTalk(); }

  /** The E key. */
  interact() {
    if (this.shopUi.open) return;
    if (this.dialogue.open) { if (!this.dialogue.advance()) this.endTalk(); return; }
    if (this.inventory.open) return;
    const n = nearestTalkable(this.npcs, this.hero.x, this.hero.z);
    if (n) this.talk(n);
  }

  /** Escape: close whatever is open. */
  cancel() {
    if (this.shopUi.open) this.closeShop();
    else if (this.dialogue.open) { this.dialogue.close(); this.endTalk(); }
    else if (this.inventory.open) this.inventory.setOpen(false);
  }

  // ---------- equipment and weapons ----------
  equip(slot: Slot, letter: string) {
    const ok = this.equipment.equip(slot, letter);
    if (ok) { this.visual.rebuild(); this.inventory.render(); }
    return ok;
  }
  unequip(slot: Slot) {
    const ok = this.equipment.unequip(slot);
    if (ok) { this.visual.rebuild(); this.inventory.render(); }
    return ok;
  }
  giveLetter(letter: string) { this.equipment.give(letter); this.inventory.render(); }

  giveWeapon(id: WeaponId) { this.weapons.give(id); this.inventory.render(); }
  holdWeapon(id: WeaponId) {
    const ok = this.weapons.hold(id);
    if (ok) { this.refreshWeaponMesh(); this.inventory.render(); }
    return ok;
  }
  refreshWeaponMesh() {
    if (this.weaponMesh) this.weaponPivot.remove(this.weaponMesh);
    this.weaponMesh = buildWeapon(this.weapons.held);
    this.weaponPivot.add(this.weaponMesh);
  }

  giveCoins(n: number) { this.coins += n; }

  teleportTo(name: string) {
    const p = TELEPORTS[name];
    if (!p) return false;
    this.hero.teleport(p.x, p.z);
    this.rig.yaw = 0;
    this.syncVisuals();
    return true;
  }

  // ---------- spawning ----------
  spawnDummy(x: number, z: number) {
    const t = new Target('dummy', x, z, 100);
    const v = new TargetView(t);
    this.registerTarget(t);
    this.views.push(v);
    this.scene.add(v.root);
    return t.id;
  }

  spawnEnemy(type: EnemyType, x: number, z: number) {
    const e = new Enemy(type, x, z);
    const v = new EnemyView(e);
    v.addTo(this.scene);
    this.enemyViews.push(v);
    this.registerTarget(e);
    return e.id;
  }

  spawnDefaultEnemies() {
    SPAWNS.forEach(([t, x, z]) => this.spawnEnemy(t, x, z));
  }

  private registerTarget(t: Target) {
    t.onDamage = (n) => this.effects.damageNumber(t.x, (t instanceof Enemy ? t.flyY : 0) + 2.4, t.z, String(Math.round(n)), '#ffffff');
    this.targets.push(t);
  }

  get enemies() { return this.targets.filter((t): t is Enemy => t instanceof Enemy); }

  // ---------- fighting ----------
  /** Swing or shoot toward where the camera looks. */
  attack(aimAtNearest = false) {
    if (aimAtNearest) {
      let best: Target | null = null, bd = Infinity;
      for (const t of this.targets) { if (t.dead) continue; const d = t.distanceTo(this.hero.x, this.hero.z); if (d < bd) { best = t; bd = d; } }
      if (best) this.rig.yaw = Math.atan2(this.hero.x - best.x, this.hero.z - best.z);
    }
    const aimX = -Math.sin(this.rig.yaw), aimZ = -Math.cos(this.rig.yaw);
    this.hero.yaw = this.rig.yaw;
    const r = this.weapons.attack({
      x: this.hero.x, z: this.hero.z, aimX, aimZ, targets: this.targets,
      spawnProjectile: (p) => {
        const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), new THREE.MeshToonMaterial({ color: 0x9aa3b5 }));
        mesh.position.set(p.x, 1.6, p.z);
        this.scene.add(mesh);
        this.projectiles.push({ p, mesh });
      },
    });
    if (r.ok) this.hero.combatTimer = 0;
    return r.ok;
  }

  killNearestEnemy() {
    let best: Enemy | null = null, bd = Infinity;
    for (const e of this.enemies) { if (e.dead) continue; const d = e.distanceTo(this.hero.x, this.hero.z); if (d < bd) { best = e; bd = d; } }
    if (best) best.takeDamage(99999);
  }

  private handleKill(e: Enemy) {
    e.deathHandled = true;
    this.effects.poof(e.x, e.flyY, e.z);
    const value = e.dropCoins(this.rng);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 14).rotateX(Math.PI / 2), new THREE.MeshToonMaterial({ color: 0xf5b81b, emissive: new THREE.Color(0x553d00) }));
    mesh.position.set(e.x, 0.7, e.z);
    this.scene.add(mesh);
    this.pickups.push({ p: new Pickup(e.x, e.z, value), mesh });
    if (this.rng.next() < PART_CHANCE) {
      const part = e.cfg.part;
      this.parts[part] = (this.parts[part] ?? 0) + 1;
      this.effects.damageNumber(e.x, 3.2, e.z, '+' + part.replace('_', ' '), '#ffe27a');
    }
    this.events.emit('enemyKilled', { type: e.type, id: e.id });
  }

  private defeat() {
    this.defeats++;
    this.effects.poof(this.hero.x, this.hero.y, this.hero.z);
    this.coins = coinsAfterDefeat(this.coins);
    this.hero.teleport(WAKE_POINT.x, WAKE_POINT.z);
    this.hero.hp = this.hero.maxHp;
    this.hero.shieldTime = 0;
    this.hero.hurtTimer = 1.5; // a moment of safety after waking up
    this.hero.combatTimer = 99;
    this.events.emit('heroDefeated', {});
  }

  // ---------- simulation ----------
  step(dt = STEP) {
    const i = this.input;
    if (i.wasPressed('Escape')) this.cancel();
    if (i.wasPressed('KeyE')) this.interact();
    if (i.wasPressed('KeyI') && !this.dialogue.open && !this.shopUi.open) this.inventory.toggle();
    if (this.paused) { i.endFrame(); return; }
    this.rig.look(i.mouseDX, i.mouseDY);
    if (i.isDown('ArrowLeft')) this.rig.look(-400 * dt, 0);
    if (i.isDown('ArrowRight')) this.rig.look(400 * dt, 0);
    i.mouseDX = 0; i.mouseDY = 0;
    const forward = (i.isDown('KeyW') ? 1 : 0) - (i.isDown('KeyS') ? 1 : 0);
    const right = (i.isDown('KeyD') ? 1 : 0) - (i.isDown('KeyA') ? 1 : 0);
    this.hero.update(dt, { forward, right, jump: i.isDown('Space') }, this.rig.yaw);
    this.weapons.update(dt);
    if (i.isDown('Mouse0')) this.attack();
    for (let n = 1; n <= 6; n++) if (i.wasPressed('Digit' + n)) this.abilities.useKey(n);
    this.abilities.update(dt);
    for (const t of this.targets) {
      if (t instanceof Enemy) t.update(dt, this.hero, this.rng); else t.update(dt);
    }
    // stones from the sling
    for (const pr of this.projectiles) {
      pr.p.update(dt, this.targets);
      pr.mesh.position.set(pr.p.x, 1.6, pr.p.z);
    }
    this.projectiles = this.projectiles.filter((pr) => { if (pr.p.done) { this.scene.remove(pr.mesh); return false; } return true; });
    // defeated animals
    for (const e of this.enemies) if (e.dead && !e.deathHandled) this.handleKill(e);
    // coins on the ground
    for (const pk of this.pickups) {
      pk.p.age += dt;
      if (Math.hypot(pk.p.x - this.hero.x, pk.p.z - this.hero.z) <= PICKUP_RADIUS) {
        this.coins += pk.p.value;
        this.effects.damageNumber(pk.p.x, 2, pk.p.z, '+' + pk.p.value, '#f5b81b');
        pk.p.value = 0; pk.p.age = -1;
        this.scene.remove(pk.mesh);
      }
    }
    this.pickups = this.pickups.filter((pk) => pk.p.age >= 0);
    if (this.hero.hp <= 0) this.defeat();
    this.effects.update(dt, this.hero, this.time);
    this.land.update(this.time);
    const z = zoneAt(this.hero.x, this.hero.z)?.id ?? '';
    if (z !== this.zoneId) { this.zoneId = z; this.hud.showZone(zoneAt(this.hero.x, this.hero.z)?.name ?? ''); }
    this.time += dt;
    i.endFrame();
  }

  /** Run the simulation faster than real time (for tests). */
  advance(seconds: number) {
    const n = Math.round(seconds / STEP);
    for (let k = 0; k < n; k++) this.step(STEP);
    this.syncVisuals();
  }

  syncVisuals() {
    const h = this.hero;
    this.heroMesh.position.set(h.x, h.y, h.z);
    this.heroMesh.rotation.y = h.yaw + Math.PI; // letter front (+z) faces the walking direction
    if (h.moving && h.grounded) this.heroMesh.position.y += Math.abs(Math.sin(this.time * 12)) * 0.1;
    // weapon swing
    const w = this.weapons;
    if (w.swingT > 0) { const p = 1 - w.swingT / w.info.swing; this.weaponPivot.rotation.x = -1.0 + p * 2.6; }
    else this.weaponPivot.rotation.x = 0.35;
    // blink while safe after a hit
    this.heroMesh.visible = !(h.hurtTimer > 0 && Math.floor(this.time * 20) % 2 === 0);
    this.shadow.position.set(h.x, 0.03, h.z);
    const s = Math.max(0.4, 1 - h.y * 0.25);
    this.shadow.scale.set(s, 1, s);
    this.views.forEach((v) => v.sync(this.time));
    this.npcViews.forEach((v) => v.sync(this.time, h.x, h.z, heightAt(v.npc.x, v.npc.z)));
    const near = this.paused ? null : nearestTalkable(this.npcs, h.x, h.z);
    this.hud.setPrompt(near ? `E  Talk to ${near.name}` : null);
    this.enemyViews.forEach((v) => { const e = v.enemy; const near = Math.hypot(e.x - h.x, e.z - h.z) < 120; v.cull(near); if (near) v.sync(this.time, STEP); });
    for (const pk of this.pickups) { pk.mesh.rotation.y = this.time * 4; pk.mesh.position.y = 0.7 + Math.sin(this.time * 3) * 0.1; }
    this.hud.update(this.equipment, this.abilities, h.hp, h.maxHp, { coins: this.coins, weapon: weaponInfo(this.weapons.held).name });
    const c = this.rig.compute(h.x, h.y, h.z);
    this.camera.position.set(...c.pos);
    this.camera.lookAt(...c.target);
  }

  renderInfo() { return { calls: this.renderer.info.render.calls, triangles: this.renderer.info.render.triangles, trees: this.land.counts.trees, huts: this.land.counts.huts }; }

  frame() {
    const now = performance.now();
    this.acc += Math.min(0.25, (now - this.last) / 1000);
    this.last = now;
    while (this.acc >= STEP) { this.step(STEP); this.acc -= STEP; }
    this.syncVisuals();
    this.renderer.render(this.scene, this.camera);
    this.frames++;
    this.fpsFrames++;
    if (now - this.fpsStart >= 1000) {
      this.fpsValue = (this.fpsFrames * 1000) / (now - this.fpsStart);
      this.fpsFrames = 0; this.fpsStart = now;
    }
  }

  state() {
    const h = this.hero;
    return {
      hero: { x: h.x, y: h.y, z: h.z, yaw: h.yaw, grounded: h.grounded, moving: h.moving, hp: h.hp, shield: h.shieldTime },
      camera: { yaw: this.rig.yaw, pitch: this.rig.pitch },
      time: this.time,
      equipment: this.equipment.snapshot(),
      active: this.equipment.activeLetters(),
      visual: this.visual.lettersBySlot(),
      inventoryOpen: this.inventory.open,
      abilities: this.abilities.snapshot(),
      coins: this.coins,
      parts: { ...this.parts },
      weapon: { held: this.weapons.held, owned: [...this.weapons.owned] },
      defeats: this.defeats,
      zone: this.zoneId,
      questStep: this.questStep,
      npcs: this.npcs.map((n) => ({ id: n.id, name: n.name, role: n.role, x: n.x, z: n.z })),
      dialogue: { open: this.dialogue.open, speaker: this.dialogue.speaker, line: this.dialogue.currentLine },
      shopOpen: this.shopUi.open,
      ground: heightAt(h.x, h.z),
      pickups: this.pickups.map((pk) => ({ x: pk.p.x, z: pk.p.z, value: pk.p.value })),
      targets: this.targets.map((t) => ({
        id: t.id, kind: t.kind, x: t.x, z: t.z, hp: t.hp, stunned: t.stunned, stun: t.stunTimer, dead: t.dead,
        phase: t instanceof Enemy ? t.phase : undefined,
      })),
    };
  }
}

export { enemyData };
