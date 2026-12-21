import { VrMode, makeVrButton } from './vr/vrMode';
import { isTouchDevice, attachTouchControls } from './core/touch';
import { setHard } from './core/balance';
import { initPoki, pokiLoaded } from './core/poki';
import '@fontsource/lilita-one/latin-400.css';
import * as THREE from 'three';
import fontUrl from '@fontsource/lilita-one/files/lilita-one-latin-400-normal.woff?url';
import { LETTERS, buildLetter, parseFont } from './gfx/letterMesh';
import { Game } from './game';
import { installTestApi } from './debug/testApi';
import { Menus } from './ui/menus';
import { LAND_B_LIVE, LAND_C_LIVE, LAND_D_LIVE, LAND_E_LIVE, LAND_F_LIVE, LAND_G_LIVE, LAND_P_LIVE, LAND_Z_LIVE } from './world/lands';
import { clearSave, readSave, type SaveData } from './core/save';

const PALETTE = [0xe8452c, 0x2f6fed, 0x18a374, 0x8a4fe0, 0xf5b81b, 0xe86fa6, 0x4aa8ff, 0xc9583a];

declare global {
  interface Window { __lw?: Record<string, unknown>; }
}

async function start() {
  void initPoki();       // on Poki: load their script (does nothing anywhere else)
  const msg = document.getElementById('msg')!;
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true });
  } catch {
    msg.style.display = 'grid';
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
  document.body.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xbfe3ff);
  const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 200);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8899aa, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 2);
  sun.position.set(3, 6, 5);
  scene.add(sun);

  const font = parseFont(await (await fetch(fontUrl)).arrayBuffer());

  const params = new URLSearchParams(location.search);
  makeVrButton();
  let wantTrailer = false;
  const debug = params.get('debug');
  if (debug !== 'letters') {
    const menus = new Menus();
    const nextFrame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));

    const landC = params.get('lands') === '0' ? false : params.get('lands') === '1' || LAND_C_LIVE;
    const landD = params.get('lands') === '0' ? false : params.get('d') === '1' || LAND_D_LIVE;
    const landE = params.get('lands') === '0' ? false : params.get('e') === '1' || LAND_E_LIVE;
    const landF = params.get('lands') === '0' ? false : params.get('f') === '1' || LAND_F_LIVE;
    const landG = params.get('lands') === '0' ? false : params.get('g') === '1' || LAND_G_LIVE;
    const landP = params.get('lands') === '0' ? false : params.get('p') === '1' || LAND_P_LIVE;
    const landB = params.get('lands') === '0' ? false : params.get('b') === '1' || LAND_B_LIVE;
    const landZ = params.get('lands') === '0' ? false : params.get('z') === '1' || LAND_Z_LIVE;
    setHard(!(navigator as any).webdriver || params.get('hard') === '1');   // the real game is harder and dearer; the robot tests use the base numbers
    const begin = async (letter: string, tutorial: boolean, save: SaveData | null, enemies: boolean, startLand: 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'P' | 'Z' | 'I' | 'J' | 'H' | 'K' | 'L' | 'M' | 'N' | 'O' | 'Q' | 'R' | 'S' | 'T' | 'U' | 'V' | 'W' | 'X' | 'Y' = 'A') => {
      const names: Record<string, string> = { P: 'the Land of P', G: 'the Land of G', F: 'the Land of F', E: 'the Land of E', A: 'the Land of A', B: 'the Land of B', C: 'the Land of C', D: 'the Land of D', Z: 'the Land of Z', I: 'the Land of I' };
      menus.showLoading(`Loading ${names[save ? save.land : startLand] ?? 'the world'}…`);
      await nextFrame(); await nextFrame(); // let the loading text show before the world is built
      const game = new Game(renderer, font, { startLetter: letter, menus, tutorial, save, enemies, startLand, landC, landZ, landB, landD, landE, landF, landG, landP });
      menus.hideTitle();
      if (menus.username) game.setPlayerName(menus.username);
      installTestApi(game);
      if (params.get('trailer') === '1' || wantTrailer) game.startTrailer();
      game.vr = new VrMode(game, renderer, game.scene, game.camera);
      renderer.setAnimationLoop(() => game.frame());
      const hint = document.createElement('div');
      hint.id = 'hint';
      hint.textContent = 'Click to look around. W A S D to walk, Space to jump, I for your letters. Esc pauses.';
      hint.style.cssText = 'position:fixed;left:50%;top:12px;transform:translateX(-50%);background:#fffc;border-radius:999px;padding:6px 16px;font-size:14px;color:#1f2433;pointer-events:none';
      document.body.appendChild(hint);
      if (isTouchDevice()) attachTouchControls(game.input);
      game.startOnline();
      pokiLoaded();
      document.addEventListener('pointerlockchange', () => { hint.style.display = document.pointerLockElement ? 'none' : 'block'; });
      if (tutorial) game.startIntro();
    };

    // Test and debug links (?start=A, ?empty=1) go straight into the game. Everyone else sees the title screen.
    if (params.get('trailer') === '1') { await begin('A', false, null, false); return; }
    if (params.has('start') || params.has('empty')) {
      const start = (params.get('start') ?? 'A').toUpperCase();
      await begin(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'P', 'Z', 'I', 'J', 'H', 'K', 'L', 'M', 'N', 'O', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y'].includes(start) ? start : 'A', false, null, params.get('empty') !== '1', params.get('land') === 'c' ? 'C' : params.get('land') === 'z' ? 'Z' : params.get('land') === 'b' ? 'B' : params.get('land') === 'd' ? 'D' : params.get('land') === 'e' ? 'E' : params.get('land') === 'g' ? 'G' : params.get('land') === 'p' ? 'P' : params.get('land') === 'i' ? 'I' : params.get('land') === 'j' ? 'J' : params.get('land') === 'h' ? 'H' : params.get('land') === 'k' ? 'K' : params.get('land') === 'l' ? 'L' : params.get('land') === 'm' ? 'M' : params.get('land') === 'n' ? 'N' : params.get('land') === 'o' ? 'O' : params.get('land') === 'q' ? 'Q' : params.get('land') === 'r' ? 'R' : params.get('land') === 's' ? 'S' : params.get('land') === 't' ? 'T' : params.get('land') === 'u' ? 'U' : params.get('land') === 'v' ? 'V' : params.get('land') === 'w' ? 'W' : params.get('land') === 'x' ? 'X' : params.get('land') === 'y' ? 'Y' : params.get('land') === 'f' ? 'F' : 'A');
      return;
    }
    const showTitle = () => {
      const saved = readSave();
      menus.hidePick();
      menus.showTitle(saved !== null, {
        onNew: () => menus.showLetterPick(landZ, (letter) => { clearSave(); void begin(letter, letter !== 'P' && letter !== 'I' && letter !== 'J' && letter !== 'H' && letter !== 'K' && letter !== 'L' && letter !== 'M' && letter !== 'N' && letter !== 'O' && letter !== 'Q' && letter !== 'R' && letter !== 'S' && letter !== 'T' && letter !== 'U' && letter !== 'V' && letter !== 'W' && letter !== 'X' && letter !== 'Y', null, true, letter === 'Y' ? 'Y' : letter === 'X' ? 'X' : letter === 'W' ? 'W' : letter === 'V' ? 'V' : letter === 'U' ? 'U' : letter === 'T' ? 'T' : letter === 'S' ? 'S' : letter === 'R' ? 'R' : letter === 'Q' ? 'Q' : letter === 'O' ? 'O' : letter === 'N' ? 'N' : letter === 'M' ? 'M' : letter === 'L' ? 'L' : letter === 'K' ? 'K' : letter === 'H' ? 'H' : letter === 'J' ? 'J' : letter === 'I' ? 'I' : letter === 'P' && landP ? 'P' : letter === 'Z' && landZ ? 'Z' : letter === 'C' && landC ? 'C' : letter === 'B' && landB ? 'B' : letter === 'D' && landD ? 'D' : letter === 'E' && landE ? 'E' : letter === 'G' && landG ? 'G' : letter === 'F' && landF ? 'F' : 'A'); }, () => { menus.hidePick(); showTitle(); }, landB, landD, landE, landF, landG, landP, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true),
        onTrailer: () => { wantTrailer = true; void begin('A', false, null, false); },
        onContinue: () => { const s = readSave(); if (s) void begin(s.startLetter, false, s, true); },
      });
    };
    menus.hidePick();
    showTitle();
    window.__lw = { ready: false, menu: true };
    return;
  }
  const only = (params.get('letters') ?? '').toUpperCase();
  const list = only ? only.split('').filter((c) => LETTERS.includes(c)) : LETTERS;

  const spinners: THREE.Object3D[] = [];
  const cols = Math.min(list.length, 10);
  list.forEach((ch, i) => {
    const m = buildLetter(font, ch, { color: PALETTE[i % PALETTE.length], size: 1 });
    m.position.set((i % cols - (cols - 1) / 2) * 1.3, -Math.floor(i / cols) * 1.4, 0);
    scene.add(m);
    spinners.push(m);
  });
  const rows = Math.ceil(list.length / cols);
  camera.position.set(0, -(rows - 1) * 0.7, Math.max(6, cols * 1.1));
  camera.lookAt(0, -(rows - 1) * 0.7, 0);

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  let t = 0;
  const frozen = debug === 'letters' && params.get('still') === '1';
  renderer.setAnimationLoop(() => {
    t += 0.016;
    spinners.forEach((s, i) => { s.rotation.y = frozen ? 0.5 : Math.sin(t + i * 0.3) * 0.6; });
    renderer.render(scene, camera);
  });

  window.__lw = { ready: true, letters: list, state: () => ({ letters: list.length }) };
}

start();
