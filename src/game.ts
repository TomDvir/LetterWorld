import * as THREE from 'three';
import { Input } from './core/input';
import { HeroBody } from './hero/heroBody';
import { CameraRig } from './hero/cameraRig';
import { buildLetter, type Font } from './gfx/letterMesh';
import { blobShadow, buildTestWorld } from './gfx/world';

export const STEP = 1 / 60;

export class Game {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(60, 1, 0.1, 300);
  input = new Input();
  hero = new HeroBody(0, 0);
  rig = new CameraRig();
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
    this.heroMesh = buildLetter(font, startLetter, { color: 0xe8452c, size: 1.8 });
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
  step(dt = STEP) {
    const i = this.input;
    this.rig.look(i.mouseDX, i.mouseDY);
    if (i.isDown('ArrowLeft')) this.rig.look(-400 * dt, 0);
    if (i.isDown('ArrowRight')) this.rig.look(400 * dt, 0);
    i.mouseDX = 0; i.mouseDY = 0;
    const forward = (i.isDown('KeyW') ? 1 : 0) - (i.isDown('KeyS') ? 1 : 0);
    const right = (i.isDown('KeyD') ? 1 : 0) - (i.isDown('KeyA') ? 1 : 0);
    this.hero.update(dt, { forward, right, jump: i.isDown('Space') }, this.rig.yaw);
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
    this.heroMesh.position.set(h.x, h.y + 0.9, h.z);
    this.heroMesh.rotation.y = h.yaw + Math.PI; // letter front (+z) faces the walking direction
    // little bounce while walking
    if (h.moving && h.grounded) this.heroMesh.position.y += Math.abs(Math.sin(this.time * 12)) * 0.12;
    this.shadow.position.set(h.x, 0.03, h.z);
    const s = Math.max(0.4, 1 - h.y * 0.25);
    this.shadow.scale.set(s, 1, s);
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
      hero: { x: h.x, y: h.y, z: h.z, yaw: h.yaw, grounded: h.grounded, moving: h.moving },
      camera: { yaw: this.rig.yaw, pitch: this.rig.pitch },
      time: this.time,
    };
  }
}
