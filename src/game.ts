import * as THREE from 'three';
import { Input } from './core/input';
import { HeroBody } from './hero/heroBody';
import { Equipment, type Slot } from './hero/equipment';
import { HeroVisual } from './hero/heroVisual';
import { InventoryUI } from './ui/inventory';
import { Hud } from './ui/hud';
import { AbilityManager } from './abilities/abilities';
import { Target } from './combat/target';
import { Effects } from './gfx/effects';
import { TargetView } from './gfx/targetView';
import { CameraRig } from './hero/cameraRig';
import { type Font } from './gfx/letterMesh';
import { blobShadow, buildTestWorld } from './gfx/world';

export const STEP = 1 / 60;

export class Game {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(60, 1, 0.1, 300);
  input = new Input();
  hero = new HeroBody(0, 0);
  rig = new CameraRig();
  equipment: Equipment;
  visual: HeroVisual;
  inventory: InventoryUI;
  hud = new Hud();
  abilities: AbilityManager;
  effects: Effects;
  targets: Target[] = [];
  views: TargetView[] = [];
  heroMesh: THREE.Group;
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
    buildTestWorld(this.scene);
    this.equipment = new Equipment(startLetter);
    this.visual = new HeroVisual(font, this.equipment);
    this.heroMesh = this.visual.root;
    this.inventory = new InventoryUI(this.equipment, () => this.visual.rebuild());
    this.effects = new Effects(this.scene);
    this.abilities = new AbilityManager(this.equipment, {
      hero: this.hero,
      targets: () => this.targets,
      fx: (e) => this.effects.handle(e, this.hero),
    });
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

  /** One fixed simulation step. */
  get paused() { return this.inventory.open; }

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
  spawnDummy(x: number, z: number) {
    const t = new Target('dummy', x, z, 100);
    const v = new TargetView(t);
    this.targets.push(t);
    this.views.push(v);
    this.scene.add(v.root);
    return t.id;
  }

  giveLetter(letter: string) { this.equipment.give(letter); this.inventory.render(); }

  step(dt = STEP) {
    const i = this.input;
    if (i.wasPressed('KeyI')) this.inventory.toggle();
    if (this.paused) { i.endFrame(); return; }
    this.rig.look(i.mouseDX, i.mouseDY);
    if (i.isDown('ArrowLeft')) this.rig.look(-400 * dt, 0);
    if (i.isDown('ArrowRight')) this.rig.look(400 * dt, 0);
    i.mouseDX = 0; i.mouseDY = 0;
    const forward = (i.isDown('KeyW') ? 1 : 0) - (i.isDown('KeyS') ? 1 : 0);
    const right = (i.isDown('KeyD') ? 1 : 0) - (i.isDown('KeyA') ? 1 : 0);
    this.hero.update(dt, { forward, right, jump: i.isDown('Space') }, this.rig.yaw);
    for (let n = 1; n <= 6; n++) if (i.wasPressed('Digit' + n)) this.abilities.useKey(n);
    this.abilities.update(dt);
    this.targets.forEach((t) => t.update(dt));
    this.effects.update(dt, this.hero, this.time);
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
    // little bounce while walking
    if (h.moving && h.grounded) this.heroMesh.position.y += Math.abs(Math.sin(this.time * 12)) * 0.1;
    this.shadow.position.set(h.x, 0.03, h.z);
    const s = Math.max(0.4, 1 - h.y * 0.25);
    this.shadow.scale.set(s, 1, s);
    this.views.forEach((v) => v.sync(this.time));
    this.hud.update(this.equipment, this.abilities, h.hp, h.maxHp);
    const c = this.rig.compute(h.x, h.y, h.z);
    this.camera.position.set(...c.pos);
    this.camera.lookAt(...c.target);
  }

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
      targets: this.targets.map((t) => ({ id: t.id, x: t.x, z: t.z, hp: t.hp, stunned: t.stunned, stun: t.stunTimer, dead: t.dead })),
    };
  }
}
