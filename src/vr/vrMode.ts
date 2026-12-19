import * as THREE from 'three';
import type { Game } from '../game';
import { weaponInfo, type WeaponId } from '../combat/weapons';
import { shipScale } from '../combat/pirateShips';
import { Enemy } from '../combat/enemy';
import { PANEL_H, PANEL_W, draw, extractItems, findOverlay, maxScroll, pick, type PanelItem } from './domPanel';
import { QUEST, SnapTurn, SwingTracker, bladeHits, bladeLength, bladePoints, down, keysFor, stick, swingPower, type PadLike } from './vrRules';

interface Hand { grip: THREE.Group; ray: THREE.Group; src: XRInputSource | null }

/** Meta Quest (any WebXR headset) mode: you stand in the world, hold your weapon in your hand and swing it for real. */
export class VrMode {
  active = false;
  private session: XRSession | null = null;
  private rig = new THREE.Group();
  private hands: Record<'left' | 'right', Hand>;
  /** What the player chose in "VR settings" (saved on this device). */
  settings = loadSettings();
  private get main(): 'left' | 'right' { return this.settings.hand; }
  private get off(): 'left' | 'right' { return this.settings.hand === 'right' ? 'left' : 'right'; }
  private held = new Set<string>();
  private snap = new SnapTurn();
  private swing = new SwingTracker();
  private lastHit = new Map<number, number>();
  private triggerWas = false;
  /** The weapon is only in your hand while the right trigger is squeezed. */
  private drawn = false;
  // a small label in front of your face: "B: talk to Alo"
  private tip: THREE.Mesh; private tctx: CanvasRenderingContext2D; private ttex: THREE.CanvasTexture; private tipText = '';
  private hurtWas = 0; private oldNear = 0.5;
  /** The world is built for a 2-unit hero, so the player is made 20% bigger than real life (eyes ~2 units up). */
  private btn = document.createElement('button');
  // menu in the air
  private panel: THREE.Mesh; private pctx: CanvasRenderingContext2D; private ptex: THREE.CanvasTexture;
  private items: PanelItem[] = []; private hits: ReturnType<typeof draw> = []; private hover: PanelItem | null = null;
  private scroll = 0; private overlay: HTMLElement | null = null; private placed = false; private refreshT = 0;
  private beam = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -3)]), new THREE.LineBasicMaterial({ color: 0xffe27a }));
  // the wrist
  private wrist: THREE.Mesh; private wctx: CanvasRenderingContext2D; private wtex: THREE.CanvasTexture; private wristT = 0;
  private tmpA = new THREE.Vector3(); private tmpB = new THREE.Vector3(); private tmpQ = new THREE.Quaternion();
  /** For tests: what the last frame saw. */
  /** For tests: the state of the hands. */
  info() { const p = this.game.weaponPivot; return { hand: this.settings.hand, size: this.settings.size, turn: this.settings.turn, weaponOnLeft: p.parent === this.hands.left.grip, active: this.active, weaponOnRight: p.parent === this.hands[this.main].grip, panel: this.panel.visible, tip: this.tipText, ...this.debug }; }
  debug: { swings: number; hits: number; clicks: number; speed: number; blade?: { x: number; y: number; z: number }; handPos?: { x: number; y: number; z: number } } = { swings: 0, hits: 0, clicks: 0, speed: 0 };

  constructor(private game: Game, private renderer: THREE.WebGLRenderer, private scene: THREE.Scene, private camera: THREE.PerspectiveCamera) {
    const mk = (i: number): Hand => { const grip = renderer.xr.getControllerGrip(i), ray = renderer.xr.getController(i); return { grip, ray, src: null }; };
    const a = mk(0), b = mk(1);
    this.hands = { left: a, right: b };
    for (const h of [a, b]) {
      (h.ray as any).addEventListener('connected', (e: any) => { h.src = e.data; const side = e.data?.handedness; if (side === 'left') this.hands.left = h; else if (side === 'right') this.hands.right = h; });
      (h.ray as any).addEventListener('disconnected', () => { h.src = null; });
      this.rig.add(h.grip, h.ray);
    }
    // the menu in the air
    const cv = document.createElement('canvas'); cv.width = PANEL_W; cv.height = PANEL_H; this.pctx = cv.getContext('2d')!;
    this.ptex = new THREE.CanvasTexture(cv); this.ptex.colorSpace = THREE.SRGBColorSpace;
    this.panel = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.2), new THREE.MeshBasicMaterial({ map: this.ptex, transparent: true, depthTest: false, fog: false }));
    this.panel.renderOrder = 999; this.panel.visible = false; this.panel.frustumCulled = false;
    this.beam.visible = false;
    // the wrist screen
    const wc = document.createElement('canvas'); wc.width = 512; wc.height = 384; this.wctx = wc.getContext('2d')!;
    this.wtex = new THREE.CanvasTexture(wc); this.wtex.colorSpace = THREE.SRGBColorSpace;
    this.wrist = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.15), new THREE.MeshBasicMaterial({ map: this.wtex, transparent: true, fog: false }));
    this.wrist.rotation.x = -Math.PI / 2 - 0.5; this.wrist.position.set(0, 0.04, 0.08);
    this.wrist.frustumCulled = false;
    const tc = document.createElement('canvas'); tc.width = 768; tc.height = 96; this.tctx = tc.getContext('2d')!;
    this.ttex = new THREE.CanvasTexture(tc); this.ttex.colorSpace = THREE.SRGBColorSpace;
    this.tip = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.06), new THREE.MeshBasicMaterial({ map: this.ttex, transparent: true, depthTest: false, fog: false }));
    this.tip.renderOrder = 998; this.tip.position.set(0, -0.2, -0.7); this.tip.visible = false; this.tip.frustumCulled = false;
    this.rig.add(this.panel);
    this.buildButton();
  }

  // ---------- starting and stopping ----------
  private async supported() {
    try { return !!(navigator as any).xr && await (navigator as any).xr.isSessionSupported('immersive-vr'); } catch { return false; }
  }
  private buildButton() {
    // the button is made at page start (title screen) by `makeVrButton`; here we only take it over
    this.btn = (document.getElementById('vrbtn') as HTMLButtonElement) ?? makeVrButton();
    this.btn.onclick = () => { void this.enter(); };
    void this.supported();
  }

  async enter() {
    if (this.active || !(navigator as any).xr) return;
    try {
      const s: XRSession = await (navigator as any).xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor'] });
      this.renderer.xr.enabled = true;
      this.renderer.xr.setReferenceSpaceType('local-floor');
      this.renderer.xr.setFramebufferScaleFactor(0.9);
      try { this.renderer.xr.setFoveation(1); } catch { /* not supported */ }   // cheaper edges, the Quest does the rest          // a bit sharper than half, cheap enough for the Quest
      await this.renderer.xr.setSession(s);
      this.session = s; this.start();
      s.addEventListener('end', () => this.stop());
    } catch (e) { this.game.toast('Could not start VR here.'); console.warn('VR', e); }
  }
  leave() { void this.session?.end(); }

  private start() {
    const g = this.game;
    this.active = true; this.btn.style.display = 'none';
    this.scene.add(this.rig); this.rig.add(this.camera); this.camera.add(this.tip); this.rig.scale.setScalar(this.settings.size);
    this.oldNear = this.camera.near; this.camera.near = 0.05; this.camera.updateProjectionMatrix();   // the weapon is right in front of your face
    this.camera.position.set(0, 0, 0); this.camera.rotation.set(0, 0, 0);
    this.rig.rotation.y = g.rig.yaw;
    // left hand: a glove with the wrist screen; right hand holds the weapon
    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshToonMaterial({ color: 0xffffff }));
    const glove2 = glove.clone();
    this.glove = glove; this.glove2 = glove2;
    this.attachHands();
    document.body.classList.add('vr');
    g.hud.toast('VR! Hold the right trigger to draw your weapon, then swing it for real. Left stick walk, right stick turn, A jump, B talk, Y pause.');
    this.swing.reset();
  }

  private stop() {
    const g = this.game;
    this.active = false; this.session = null; this.rig.scale.setScalar(1);
    this.camera.near = this.oldNear; this.camera.updateProjectionMatrix();
    this.renderer.xr.enabled = false;
    this.rig.remove(this.camera); this.scene.add(this.camera);
    this.scene.remove(this.rig);
    this.panel.visible = false; this.beam.visible = false; this.tip.removeFromParent();
    g.weaponPivot.removeFromParent(); g.heroMesh.add(g.weaponPivot); g.weaponPivot.visible = true;
    for (const k of this.held) g.input.setKey(k, false);
    this.held.clear(); g.input.stickX = 0; g.input.stickY = 0;
    document.body.classList.remove('vr');
    this.btn.style.display = 'block';
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5)); this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  // ---------- every frame ----------
  private glove?: THREE.Object3D; private glove2?: THREE.Object3D;
  /** The weapon hand holds the weapon and points at menus; the other hand wears the screen. */
  private attachHands() {
    if (!this.glove || !this.glove2) return;
    this.hands[this.off].grip.add(this.glove, this.wrist); this.hands[this.main].grip.add(this.glove2); this.hands[this.main].ray.add(this.beam);
  }
  private pad(side: 'left' | 'right'): PadLike | null { return (this.hands[side].src?.gamepad as PadLike | undefined) ?? null; }

  /** Before the game moves: read the head and the hands. */
  update(dt: number) {
    if (!this.active) return;
    const g = this.game, L = this.pad(this.off), R = this.pad(this.main);
    // where the head looks decides which way is forward
    this.camera.getWorldDirection(this.tmpA);
    g.rig.yaw = Math.atan2(-this.tmpA.x, -this.tmpA.z);
    g.hero.yaw = g.rig.yaw;                         // friends on a computer see you looking where you look
    const menuOpen = !!findOverlay();
    // walking and buttons (not while a menu is open: then the hands point at the menu)
    const sL = stick(L), sR = stick(R);
    g.input.stickX = menuOpen ? 0 : sL.x; g.input.stickY = menuOpen ? 0 : sL.y;
    if (this.settings.turn === 'smooth') { if (!menuOpen) this.rig.rotation.y -= sR.x * 2 * dt; }
    else { this.snap.step = (this.settings.turn === 'snap45' ? 45 : 30) * Math.PI / 180; const turn = this.snap.feed(menuOpen ? 0 : sR.x); if (turn) this.rig.rotation.y += turn; }
    const want = keysFor(L, R);
    for (const k of want) if (!this.held.has(k)) g.input.setKey(k, true);
    for (const k of this.held) if (!want.has(k)) g.input.setKey(k, false);
    this.held = want;
    // keep the body under the head (walking around the room does not move the letter)
    this.camera.position.x = this.camera.position.x;   // (three sets it from the headset)
    const cx = this.camera.position.x, cz = this.camera.position.z, c = Math.cos(this.rig.rotation.y), s = Math.sin(this.rig.rotation.y);
    const lift = g.driving ? 2.15 : g.riding ? 1.35 : g.sailingShip ? 3.05 * shipScale(g.shipUp.hull) - 0.25 : 0;
    const k = this.settings.size;
    this.rig.position.set(g.hero.x - k * (cx * c + cz * s), g.hero.y + lift, g.hero.z - k * (-cx * s + cz * c));
    if (g.hero.hurtTimer > 0 && this.hurtWas <= 0) { this.haptic('left', 1, 150); this.haptic(this.main, 1, 150); }   // you feel a hit on you
    this.hurtWas = g.hero.hurtTimer;
    // fighting
    this.drawn = !menuOpen && down(R, QUEST.trigger);
    if (menuOpen) { this.triggerWas = true; this.swing.reset(); } else this.fight(dt, R);
    this.menu(dt, R, menuOpen);
    this.promptTip(menuOpen);
    this.wristHud(dt);
  }

  /** The weapon sits in the right hand (called after the game has drawn its own pose). */
  holdWeapon() {
    const g = this.game, p = g.weaponPivot;
    if (p.parent !== this.hands[this.main].grip) this.hands[this.main].grip.add(p);
    const style = g.weapons.info.kind === 'ranged';
    p.position.set(0, 0, 0.02);
    p.rotation.set(style ? -Math.PI / 2 + 0.1 : -Math.PI / 2 + 0.55, 0, 0);   // a sword is held pointing forward and a little up; a gun points straight
    p.scale.setScalar(1);
    p.visible = this.drawn;
    p.traverse((o) => { o.frustumCulled = false; });   // never let the blade blink out at the edge of the view
  }

  private fight(dt: number, R: PadLike | null) {
    const g = this.game, w = g.weapons.info, wid = g.weapons.held as WeaponId;
    const grip = this.hands[this.main].grip;
    grip.updateWorldMatrix(true, false);
    const p = g.weaponPivot;
    p.updateWorldMatrix(true, false);
    const hand = this.tmpA.setFromMatrixPosition(p.matrixWorld);
    const dir = this.tmpB.set(0, 1, 0).applyQuaternion(p.getWorldQuaternion(this.tmpQ)).normalize();
    const trig = down(R, QUEST.trigger);
    if (w.kind === 'ranged') {
      // point and squeeze: the shot goes where the hand points
      this.swing.reset();
      if (trig && !this.triggerWas) {
        const yaw = g.rig.yaw; g.rig.yaw = Math.atan2(-dir.x, -dir.z);
        g.attack(); g.rig.yaw = yaw; this.haptic(this.main, 0.6, 60);
      }
    } else {
      const len = bladeLength(w.reach ?? 2);
      const pts = bladePoints({ x: hand.x, y: hand.y, z: hand.z }, { x: dir.x, y: dir.y, z: dir.z }, len);
      const mid = pts[1]; this.debug.blade = pts[2]; this.debug.handPos = { x: hand.x, y: hand.y, z: hand.z };
      if (!trig) this.swing.reset();
      else if (this.swing.update(dt, mid)) { this.debug.swings++; g.sfx('swing'); g.hero.combatTimer = 0; g.events.emit('attacked', {}); }
      this.debug.speed = this.swing.speed;
      if (trig && this.swing.swinging) {
        const now = g.time;
        for (const t of g.targets) {
          if (t.dead || this.swing.hitIds.has(t.id)) continue;
          const radius = (t instanceof Enemy ? bodyRadius(t.type) : 0.7), fly = t instanceof Enemy ? t.flyY : 0;
          if (!bladeHits(pts, { x: t.x, y: this.groundY(t.x, t.z) + fly, z: t.z, radius, height: 1.9 })) continue;
          if ((this.lastHit.get(t.id) ?? -9) > now - 0.3) continue;
          this.swing.hitIds.add(t.id); this.lastHit.set(t.id, now);
          const dmg = Math.round(w.damage * swingPower(this.swing.speed));
          t.takeDamage(dmg); t.knock(g.hero.x, g.hero.z, 5);
          if (w.stun) t.tase(w.stun);
          this.debug.hits++; this.haptic(this.main, 1, 90); g.sfx('hit');
        }
      }
    }
    void wid;
    this.triggerWas = trig;
  }

  private groundY(x: number, z: number) { return this.game.groundAt(x, z); }

  private haptic(side: 'left' | 'right', strength: number, ms: number) {
    try { (this.hands[side].src?.gamepad as any)?.hapticActuators?.[0]?.pulse?.(strength, ms); } catch { /* no buzz */ }
  }

  /** VR settings: how you turn, which hand holds the weapon, how big you are. */
  showSettings(ov: HTMLElement) {
    const st = this.settings;
    const row = (label: string, key: 'turn' | 'hand' | 'size', opts: [string | number, string][]) => `<div style="font-weight:800;margin-top:6px">${label}</div><div class="row">${opts.map(([v, t]) => `<button type="button" data-k="${key}" data-v="${v}" class="${String((st as any)[key]) === String(v) ? 'on' : ''}" style="${String((st as any)[key]) === String(v) ? 'background:#18a374;color:#fff' : ''}">${t}</button>`).join('')}</div>`;
    ov.innerHTML = `<div class="box" role="dialog" aria-label="VR settings"><h2>VR settings</h2>
      ${row('Turning', 'turn', [['snap30', 'Steps of 30°'], ['snap45', 'Steps of 45°'], ['smooth', 'Smooth']])}
      ${row('Weapon hand', 'hand', [['right', 'Right hand'], ['left', 'Left hand']])}
      ${row('Your size', 'size', [[1, 'Small'], [1.2, 'Normal'], [1.45, 'Tall']])}
      <div class="keys" style="margin-top:8px">Left stick walks, the other stick turns. Hold the trigger of your weapon hand to draw your weapon and swing it. B talks, A jumps, Y pauses.</div>
      <button id="vrset-back" type="button">Back</button></div>`;
    ov.querySelectorAll<HTMLButtonElement>('[data-k]').forEach((b) => b.addEventListener('click', () => {
      const k = b.dataset.k as 'turn' | 'hand' | 'size', v = b.dataset.v!;
      (st as any)[k] = k === 'size' ? Number(v) : v; saveSettings(st);
      if (k === 'hand') this.attachHands();
      this.showSettings(ov);
    }));
    ov.querySelector('#vrset-back')!.addEventListener('click', () => this.game.openPause());
  }

  // ---------- the menu in the air ----------
  private menu(dt: number, R: PadLike | null, menuOpen: boolean) {
    const ov = menuOpen ? findOverlay() : null;
    if (!ov) { this.panel.visible = false; this.beam.visible = false; this.overlay = null; this.placed = false; return; }
    this.panel.visible = true; this.beam.visible = true;
    if (ov.id === 'pause' && !ov.querySelector('#vrset') && ov.querySelector('#quit')) {
      const sb = document.createElement('button'); sb.id = 'vrset'; sb.type = 'button'; sb.textContent = 'VR settings';
      sb.addEventListener('click', () => this.showSettings(ov)); ov.querySelector('.box')?.insertBefore(sb, ov.querySelector('#quit'));
    }
    if (ov.id === 'pause' && !ov.querySelector('#leavevr') && ov.querySelector('#quit')) {            // a way out of VR
      const b = document.createElement('button'); b.id = 'leavevr'; b.type = 'button'; b.textContent = 'Leave VR';
      b.addEventListener('click', () => this.leave()); ov.querySelector('.box')?.insertBefore(b, ov.querySelector('#quit'));
    }
    if (ov !== this.overlay) { this.overlay = ov; this.scroll = 0; this.refreshT = 9; }
    if (!this.placed) {                                    // hang it in front of the face, once
      this.camera.getWorldPosition(this.tmpA); this.camera.getWorldDirection(this.tmpB);
      this.tmpB.y = 0; this.tmpB.normalize();
      const w = this.panel.parent!.worldToLocal(this.tmpA.clone().addScaledVector(this.tmpB, 1.5));
      this.panel.position.set(w.x, this.camera.position.y - 0.05, w.z);
      this.panel.rotation.set(0, this.rig.rotation.y + Math.atan2(-this.tmpB.x, -this.tmpB.z) - this.rig.rotation.y + Math.PI, 0);
      this.panel.rotation.y = Math.atan2(this.tmpB.x, this.tmpB.z) - this.rig.rotation.y;
      this.placed = true;
    }
    this.refreshT += dt;
    const sc = stick(R).y;
    if (sc) { this.scroll = Math.max(0, Math.min(maxScroll(this.pctx, this.items), this.scroll + sc * 700 * dt)); this.refreshT = 9; }
    if (this.refreshT > 0.25) { this.refreshT = 0; this.items = extractItems(ov); }
    // where does the right hand point?
    const ray = this.hands[this.main].ray; ray.updateWorldMatrix(true, false);
    const o = this.tmpA.setFromMatrixPosition(ray.matrixWorld), d = this.tmpB.set(0, 0, -1).transformDirection(ray.matrixWorld);
    this.panel.updateWorldMatrix(true, false);
    const lo = this.panel.worldToLocal(o.clone()), ld = this.panel.worldToLocal(o.clone().add(d)).sub(lo);
    this.hover = null;
    if (Math.abs(ld.z) > 1e-5) {
      const t = -lo.z / ld.z;
      if (t > 0) {
        const x = lo.x + ld.x * t, y = lo.y + ld.y * t;
        if (Math.abs(x) <= 0.8 && Math.abs(y) <= 0.6) this.hover = pick(this.hits, (x / 1.6 + 0.5) * PANEL_W, (0.5 - y / 1.2) * PANEL_H);
        this.beam.scale.z = Math.min(3, Math.max(0.2, t)) / 3;
      }
    }
    this.hits = draw(this.pctx, this.items, this.scroll, this.hover); this.ptex.needsUpdate = true;
    const trig = down(R, QUEST.trigger);
    if (trig && !this.triggerWas && this.hover && !this.hover.disabled) { this.hover.el?.click(); this.debug.clicks++; this.haptic(this.main, 0.5, 40); this.refreshT = 9; }
    this.triggerWas = trig;
  }

  /** The game's "Press E ..." hint, shown in front of your face with the VR button names. */
  private promptTip(menuOpen: boolean) {
    const el = this.game.hud.promptEl;
    const raw = !menuOpen && el.style.display !== 'none' ? (el.textContent ?? '') : '';
    const text = raw.replace(/\bE\b/g, 'B').replace(/Press B/i, 'Press B');
    this.tip.visible = !!text;
    if (text === this.tipText) return;
    this.tipText = text;
    const c = this.tctx; c.clearRect(0, 0, 768, 96);
    if (!text) return;
    c.fillStyle = '#fffdf6ee'; c.beginPath(); c.roundRect(4, 4, 760, 88, 44); c.fill(); c.lineWidth = 6; c.strokeStyle = '#1f2433'; c.stroke();
    c.fillStyle = '#1f2433'; c.font = '800 44px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text.slice(0, 40), 384, 50);
    this.ttex.needsUpdate = true;
  }

  // ---------- the screen on the left wrist ----------
  private wristHud(dt: number) {
    this.wristT += dt; if (this.wristT < 0.2) return; this.wristT = 0;
    const g = this.game, c = this.wctx, h = g.hero;
    c.clearRect(0, 0, 512, 384);
    c.fillStyle = '#1f2433e6'; c.beginPath(); c.roundRect(4, 4, 504, 376, 28); c.fill();
    c.fillStyle = '#3a4260'; c.fillRect(24, 24, 464, 30); c.fillStyle = h.hp / h.maxHp > 0.3 ? '#2fcf8a' : '#ff6a50'; c.fillRect(24, 24, 464 * Math.max(0, h.hp / h.maxHp), 30);
    c.fillStyle = '#fff'; c.font = '700 30px system-ui,sans-serif'; c.textBaseline = 'top'; c.textAlign = 'left';
    c.fillText(`🪙 ${g.coins}`, 24, 66); c.textAlign = 'right'; c.fillText(weaponInfo(g.weapons.held as WeaponId).name, 488, 66);
    c.textAlign = 'left'; c.font = '600 24px system-ui,sans-serif'; c.fillStyle = '#ffd966';
    const q = g.hud.questEl.innerText.split('\n').filter(Boolean).slice(0, 2).join(' · ');
    wrapText(c, q, 24, 112, 464, 30, 3);
    if (g.hud.toastEl.style.opacity === '1') { c.fillStyle = '#ffe27a'; c.fillRect(24, 214, 464, 40); c.fillStyle = '#1f2433'; c.font = '800 24px system-ui,sans-serif'; c.fillText(g.hud.toastEl.textContent!.slice(0, 34), 32, 220); }
    // letter powers (1 = left trigger, 2 = left grip, 3 = right grip)
    const act = g.equipment.activeLetters().slice(0, 6);
    act.forEach((l, i) => {
      const x = 24 + i * 78, cd = g.abilities.cooldownRemaining(l);
      c.fillStyle = cd > 0 ? '#4a5170' : '#fffdf6'; c.beginPath(); c.roundRect(x, 262, 68, 82, 14); c.fill();
      c.fillStyle = '#1f2433'; c.font = '900 44px system-ui,sans-serif'; c.textAlign = 'center'; c.fillText(l, x + 34, 268);
      c.font = '700 20px system-ui,sans-serif'; c.fillText(cd > 0 ? String(Math.ceil(cd)) : String(i + 1), x + 34, 318);
    });
    const on = g.online; if (on?.online) { c.fillStyle = '#9be7ff'; c.font = '700 22px system-ui,sans-serif'; c.textAlign = 'left'; c.fillText(`🌐 ${on.net.p2p ? 'Friend code' : 'Server'} ${on.net.room} · ${on.count} here`, 24, 352); }
    this.wtex.needsUpdate = true;
    this.wrist.visible = true;
  }
}

function wrapText(c: CanvasRenderingContext2D, text: string, x: number, y: number, w: number, lh: number, maxLines: number) {
  const words = text.split(' '); let line = '', n = 0;
  for (const word of words) {
    const t = line ? line + ' ' + word : word;
    if (c.measureText(t).width > w && line) { c.fillText(line, x, y + n * lh); n++; line = word; if (n >= maxLines) return; } else line = t;
  }
  if (line && n < maxLines) c.fillText(line, x, y + n * lh);
}

const RADII: Record<string, number> = { shogun: 1.3, samurai: 0.6, ronin: 0.7, ninja: 0.55, baron: 1.3, napoleon: 1.2, outlawboss: 1.2, blackbeard: 1.3, piratecaptain: 1.2, dragon: 1.8, mammoth: 1.6, goldbull: 0.9, banditking: 1.2, bear: 1.4, megarobot: 1.4, trex: 1.4, crassus: 1.0, guardrobot: 1.0 };
const bodyRadius = (type: string) => RADII[type] ?? 0.65;

/** The "Enter VR" button: shown on the title screen too, when the headset browser supports VR (or with ?vr=1). */
export function makeVrButton(): HTMLButtonElement {
  const old = document.getElementById('vrbtn') as HTMLButtonElement | null; if (old) return old;
  const b = document.createElement('button'); b.id = 'vrbtn'; b.type = 'button'; b.textContent = '🥽 Enter VR';
  b.style.cssText = 'position:fixed;right:12px;top:12px;z-index:60;display:none;font:800 20px system-ui,sans-serif;border:3px solid #1f2433;border-radius:12px;padding:10px 16px;background:#f5b81b;color:#1f2433;cursor:pointer';
  b.onclick = () => { b.textContent = '🥽 Pick your letter first, then press me again'; setTimeout(() => { b.textContent = '🥽 Enter VR'; }, 3500); };
  document.body.appendChild(b);
  const xr = (navigator as any).xr;
  const force = new URLSearchParams(location.search).get('vr') === '1';
  if (force) b.style.display = 'block';
  else if (xr?.isSessionSupported) xr.isSessionSupported('immersive-vr').then((ok: boolean) => { if (ok) b.style.display = 'block'; }).catch(() => { /* no VR here */ });
  return b;
}

export interface VrSettings { turn: 'snap30' | 'snap45' | 'smooth'; hand: 'right' | 'left'; size: number }
function loadSettings(): VrSettings {
  const d: VrSettings = { turn: 'snap30', hand: 'right', size: 1.2 };
  try {
    const j = JSON.parse(localStorage.getItem('lw-vr') ?? '{}');
    if (['snap30', 'snap45', 'smooth'].includes(j.turn)) d.turn = j.turn;
    if (j.hand === 'left') d.hand = 'left';
    if ([1, 1.2, 1.45].includes(j.size)) d.size = j.size;
  } catch { /* defaults */ }
  return d;
}
function saveSettings(s: VrSettings) { try { localStorage.setItem('lw-vr', JSON.stringify(s)); } catch { /* not saved */ } }
