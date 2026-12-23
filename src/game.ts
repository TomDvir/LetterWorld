import * as THREE from 'three';
import { Input, lockPointer } from './core/input';
import { Rng } from './core/rng';
import { Events } from './core/events';
import { HeroBody } from './hero/heroBody';
import { Online } from './net/online';
import { SharedEnemies } from './net/shared';
import { pokiPlay, pokiBreak } from './core/poki';
import { VrMode } from './vr/vrMode';
import { applyDeal, type Offer } from './net/trade';
import { Equipment, type Slot } from './hero/equipment';
import { HeroVisual } from './hero/heroVisual';
import { buildLandI, type LandI } from './gfx/landI';
import { PORTAL_I } from './world/landI';
import { buildLandJ, type LandJ } from './gfx/landJ';
import { buildLandH, type LandH } from './gfx/landH';
import { buildLandK, type LandK } from './gfx/landK';
import { buildLandL, type LandL } from './gfx/landL';
import { buildLandM, type LandM } from './gfx/landM';
import { buildLandN, type LandN } from './gfx/landN';
import { buildLandO, type LandO } from './gfx/landO';
import { buildLandQ, type LandQ } from './gfx/landQ';
import { buildLandR, type LandR } from './gfx/landR';
import { buildLandS, type LandS } from './gfx/landSafari';
import { buildLandT, type LandT } from './gfx/landT';
import { buildLandU, type LandU } from './gfx/landU';
import { buildLandV, type LandV } from './gfx/landV';
import { buildLandW, type LandW } from './gfx/landW';
import { buildLandX, type LandX } from './gfx/landX';
import { buildLandY, type LandY } from './gfx/landY';
import { PORTAL_H } from './world/landH';
import { PORTAL_K } from './world/landK';
import { PORTAL_L } from './world/landL';
import { PORTAL_M } from './world/landM';
import { PORTAL_N } from './world/landN';
import { PORTAL_O } from './world/landO';
import { PORTAL_Q } from './world/landQ';
import { PORTAL_R } from './world/landR';
import { PORTAL_S } from './world/landSafari';
import { PORTAL_T } from './world/landT';
import { PORTAL_U } from './world/landU';
import { PORTAL_V } from './world/landV';
import { PORTAL_W } from './world/landW';
import { PORTAL_X } from './world/landX';
import { PORTAL_Y } from './world/landY';
import { PORTAL_J } from './world/landJ';
import { GamepadInput } from './core/gamepad';
import { Weather } from './gfx/weather';
import { buildHorse } from './gfx/horse';
import { buildTank } from './gfx/tank';
import { HORSE_OPTIONS, TANK_OPTIONS, freshRides, chooseRide, type RideLooks } from './hero/rides';
import { buildShip } from './gfx/sceneryE';
import { mergeStatic } from './gfx/mergeStatic';
import { scaledDamage } from './core/balance';
import { chooseLook, freshLook, type ShipLook, type LookKind, PirateShip, SeaMonster, fleetPlan, stepBall, buyUpgrade, freshShip, hullFactor, gunDamage, gunCooldown, sailSpeed, shipScale, crewDamage, BALL_SPEED, CREW_COOLDOWN, CREW_RANGE, SLEEP_DISTANCE, type Ball, type SeaTarget, type ShipUpgrades } from './combat/pirateShips';
import { buildHeroShip, buildMonster, buildPirateShip, crewSpots, type MonsterView } from './gfx/seaGfx';
import { HORSE_COATS } from './hero/look';
import { showDressing } from './ui/dressing';
import { cleanLook } from './hero/look';
import { InventoryUI } from './ui/inventory';
import { Hud } from './ui/hud';
import { AbilityManager } from './abilities/abilities';
import { Target } from './combat/target';
import { Enemy, Spark, type EnemyType } from './combat/enemy';
import { Projectile, Weapons, weaponInfo, type WeaponId } from './combat/weapons';
import { coinsAfterDefeat } from './combat/rules';
import { Effects } from './gfx/effects';
import { TargetView } from './gfx/targetView';
import { EnemyView } from './gfx/enemyViews';
import { buildWeapon } from './gfx/weaponMesh';
import { loadAllNpcs, nearestTalkable, type Npc } from './npc/npc';
import { NpcView } from './gfx/npcViews';
import { DialogueBox } from './ui/dialogueBox';
import { ShopUI } from './ui/shopUi';
import { GEAR, SELL_PRICES, Shop, damageTakenFactor } from './shop/shop';
import lettersData from './data/letters.json';
import { showArmor, NOT_WORN } from './ui/armorScreen';
import { addCollider, freeSpot, overlaps, pushOut } from './world/colliders';
import { QuestEngine, ABA_HOME, SPARK_RADIUS, FIRE_RADIUS } from './quests/questEngine';
import { Baron, Shogun, Hakoa, Kragor, Lorcan, Mauler, Norgul, Orrin, Qazar, Rokko, Sabu, Tobor, Ulgor, Valdor, Wyndrel, Xarg, Yarok, Blackbeard, BanditKing, Champion, Dragon, OutlawBoss, NapoleonBoss, PirateCaptain, Mammoth, MegaRobot, Trex, SPECIAL_INFO } from './combat/boss';
import { Factories, BUTTON_RADIUS } from './quests/factories';
import { factoryButton } from './world/cityZ';
import { ArenaRounds } from './quests/arenaRounds';
import { GladiatorQuest, HELMET_RADIUS } from './quests/gladiatorQuest';
import { RobotQuest, KEY_RADIUS } from './quests/robotQuest';
import { DragonQuest, PICKUP_RADIUS_D } from './quests/dragonQuest';
import { VoyageQuest, PICKUP_RADIUS_E } from './quests/voyageQuest';
import { GoldQuest, PICKUP_RADIUS_F } from './quests/goldQuest';
import { BronzeQuest, PICKUP_RADIUS_B } from './quests/bronzeQuest';
import { setEnemyFont } from './gfx/enemyViews';
import { QuestMarker } from './gfx/questMarker';
import { ARENA, COLOSSEUM, STATION } from './world/terrain';
import { CameraRig } from './hero/cameraRig';
import { type Font } from './gfx/letterMesh';
import { blobShadow } from './gfx/world';
import { buildLandA, type LandA } from './gfx/landA';
import { CAMPFIRE, GATE, GATE_READ_RADIUS, PLACES, PLACES_B, PLACES_C, PLACES_D, PLACES_E, PLACES_F, PLACES_G, PLACES_Z, SAFE_RADIUS, SPAWNS, SPAWNS_C, SPAWNS_B, SPAWNS_D, SPAWNS_E, SPAWNS_F, SPAWNS_G, SPAWNS_I, SPAWNS_J, SPAWNS_H, SPAWNS_K, SPAWNS_L, SPAWNS_M, SPAWNS_N, SPAWNS_O, SPAWNS_Q, SPAWNS_R, SPAWNS_S, SPAWNS_T, SPAWNS_U, SPAWNS_V, SPAWNS_W, SPAWNS_X, SPAWNS_Y, SPAWNS_P, SPAWNS_FAR, SPAWNS_Z, TELEPORTS, WAKE_POINT, wakePointFor, zoneAt } from './world/zones';
import { buildLandC, type LandC } from './gfx/landC';
import { buildLandZ, type LandZ } from './gfx/landZ';
import { buildLandB, type LandB } from './gfx/landB';
import { buildLandD, type LandD } from './gfx/landD';
import { runAnimations } from './gfx/anim';
import { buildHeroGear } from './gfx/outfits';
import { buildLandE, type LandE } from './gfx/landE';
import { SHOTS, TRAILER_SECONDS, TrailerOverlay, shotAt, trailerCamera } from './ui/trailer';
import { buildLandF, type LandF } from './gfx/landF';
import { buildLandG, type LandG } from './gfx/landG';
import { buildLandP, type LandP } from './gfx/landP';
import { EmpireQuest, PICKUP_RADIUS_G } from './quests/empireQuest';
import { buildExtras, buildChariot, type Extras } from './gfx/extras';
import { buildLife, type Life } from './gfx/life';
import { SideQuest, freshSide } from './quests/sideQuest';
import { poseWeapon, SHOULDER } from './gfx/weaponHold';
import { SIDE_QUESTS } from './quests/sideQuestDefs';
import { SIDE } from './world/sidePlaces';
import { RaceEngine, RACE_DEFAULT, CHARIOT_SPEED } from './quests/race';
import { LAND_I_CENTER, GATE_F_WEST, GATE_G, GATE_E_WEST, GATE_F, GATE_B_WEST, GATE_D_WEST, GATE_E, GATE_D, ARRIVAL, GATE_A, GATE_A_WEST, GATE_B, GATE_C, GATE_C_EAST, GATE_TRIGGER_RADIUS, GATE_Z, LAND_B_CENTER, LAND_C_CENTER, LAND_D_CENTER, LAND_Z_CENTER, LAND_LOOK, LAND_WAKE, landAt, type Arrival, type LandId } from './world/lands';
import { clampToWorld, heightAt, sailing, standHeight, SEA_LEVEL_E } from './world/terrain';
import enemyData from './data/enemies.json';
import { Menus } from './ui/menus';
import { Synth } from './audio/synth';
import { SoundBoard, type SfxName } from './audio/soundboard';
import { Tutorial } from './core/tutorial';
import { readMuted, writeMuted, writeSave, type SaveData } from './core/save';
import { SLOTS } from './hero/equipment';
import { WEAPON_IDS } from './combat/weapons';

/** Colour of the sunlight in each land (the sky tint, the sun, the sky light and the bounce light from the ground). */
const LAND_LIGHT: Partial<Record<LandId, { sky?: number; sun: number; hemi: number; ground: number }>> = {
  F: { sky: 0xffe6c8, sun: 0xffd9a0, hemi: 0xfff0dc, ground: 0xc8905a },
  H: { sun: 0xfff2c8, hemi: 0xfffbe8, ground: 0x9ac8a0 },
  L: { sky: 0xc8f0ff, sun: 0xc8f4ff, hemi: 0xd8f8ff, ground: 0x4a9ab8 },
  N: { sky: 0xe6f0ff, sun: 0xe6eeff, hemi: 0xeef4ff, ground: 0x9ab0d0 },
  Q: { sky: 0xffe8b8, sun: 0xffdc90, hemi: 0xfff2d8, ground: 0xc8a060 },
  R: { sky: 0xd8f4dc, sun: 0xf0ffd8, hemi: 0xe8fff0, ground: 0x4a8a50 },
  U: { sky: 0x8a8296, sun: 0xffd8a0, hemi: 0xd8c8e0, ground: 0x5a4a5a },
  V: { sky: 0xdceaf8, sun: 0xfff0d8, hemi: 0xe8f0ff, ground: 0x5a7a6a },
  W: { sky: 0xb8a8e0, sun: 0xe0d0ff, hemi: 0xd8ccff, ground: 0x4a3a7a },
  X: { sky: 0x88d8c8, sun: 0xc8ffe8, hemi: 0xb8f8e8, ground: 0x2a5a5a },
  Y: { sky: 0xdfe8ff, sun: 0xfff0e0, hemi: 0xe8f0ff, ground: 0x8a9ab8 },
  S: { sky: 0xffe4b0, sun: 0xffd890, hemi: 0xfff0d0, ground: 0xb8985a },
  O: { sky: 0xffe0b0, sun: 0xffd890, hemi: 0xfff0d0, ground: 0xb08a4a },
  K: { sun: 0xfff0d8, hemi: 0xffffff, ground: 0x8a9aa0 },
  E: { sun: 0xfff6e0, hemi: 0xf0fbff, ground: 0x7ab0c0 },
  B: { sun: 0xfff4dc, hemi: 0xffffff, ground: 0x8a9a7a },
  C: { sun: 0xffe8c0, hemi: 0xfff6e8, ground: 0xb09a7a },
};

/** A sun and a few soft clouds that ride on the sky dome (so they follow the camera and are always far away). */
function addSkyDecor(sky: THREE.Mesh) {
  const sun = new THREE.Mesh(new THREE.SphereGeometry(26, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff4c8, fog: false }));
  sun.position.set(300, 380, 260); sun.userData.keep = true; sky.add(sun);
  const glow = new THREE.Mesh(new THREE.SphereGeometry(48, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff4c8, transparent: true, opacity: 0.25, fog: false, depthWrite: false }));
  glow.position.copy(sun.position); glow.userData.keep = true; sky.add(glow);
  const n = 16, clouds = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, transparent: true, opacity: 0.9 }), n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), sc = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.sin(i * 7.3) * 0.3, el = 0.28 + ((i * 37) % 10) / 40, r = 560, w = 40 + ((i * 53) % 30);
    p.set(Math.cos(a) * r * Math.cos(el), r * Math.sin(el), Math.sin(a) * r * Math.cos(el)); sc.set(w, w * 0.28, w * 0.45);
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -a); clouds.setMatrixAt(i, m.compose(p, q, sc));
  }
  clouds.frustumCulled = false; clouds.userData.keep = true; sky.add(clouds);
}


export interface GameOptions {
  startLetter: string;
  menus: Menus;
  /** Alo's lesson and the wake-up scene (a new game from the title screen). */
  tutorial?: boolean;
  save?: SaveData | null;
  /** Animals in the world (turn off for tests). Default: on. */
  enemies?: boolean;
  /** Which land to start in (a new game). Default: the Land of A. */
  startLand?: LandId;
  /** Is the Land of C open (the gate in the Land of A can open, starting in C works)? */
  landC?: boolean;
  /** Is the Land of Z open (the east gate of the Land of C can open, starting in Z works)? */
  landZ?: boolean;
  landB?: boolean;
  landD?: boolean;
  landE?: boolean;
  landF?: boolean;
  landG?: boolean;
  landP?: boolean;
}

export const STEP = 1 / 60;
const PICKUP_RADIUS = 2.5;
const PART_CHANCE = 0.6;
/** How wide each kind of animal or robot is (they cannot stand inside the hero). Kept smaller than the reach of the club, so every weapon can still hit them. */
const BODY_RADIUS: Record<string, number> = { hakoa: 1.4, islander: 0.6, firedancer: 0.7, yarok: 1.4, yeticub: 0.6, yetiwarrior: 0.7, xarg: 1.4, xenodrone: 0.6, xenoguard: 0.7, wyndrel: 1.4, darkapprentice: 0.6, warlock: 0.7, valdor: 1.4, vikingraider: 0.6, berserker: 0.7, ulgor: 1.4, tunnelgoblin: 0.6, rockgolem: 0.7, tobor: 1.4, windupsoldier: 0.6, tincaptain: 0.7, sabu: 1.4, dustraider: 0.6, thornguard: 0.7, rokko: 1.4, vinecreeper: 0.6, junglestalker: 0.7, qazar: 1.4, tombmummy: 0.6, jackalguard: 0.7, orrin: 1.4, strawfiend: 0.6, gourdknight: 0.7, norgul: 1.4, snowbrute: 0.6, frostguard: 0.7, mauler: 1.4, moonbot: 0.6, mechguard: 0.7, lorcan: 1.4, coralguard: 0.6, shellknight: 0.7, kragor: 1.4, footman: 0.6, blackknight: 0.7, shogun: 1.3, samurai: 0.6, ronin: 0.7, ninja: 0.55, baron: 1.3, trooper: 0.6, shocktrooper: 0.7, napoleon: 1.2, grenadier: 0.6, crow: 0.6, hound: 0.7, outlawboss: 1.2, outlaw: 0.6, snake: 0.6, coyote: 0.6, blackbeard: 1.3, piratecaptain: 1.2, pirate: 0.6, crab: 0.7, dragon: 1.8, goblin: 0.5, darkknight: 0.6, mammoth: 1.6, goldbull: 0.9, banditking: 1.2, bear: 1.4, thief: 0.6, megarobot: 1.4, trex: 1.4, crassus: 1.0, guardrobot: 1.0, boar: 0.6, cat: 0.6, wolf: 0.6, gladiator: 0.6, bandit: 0.6 };

class Pickup {
  age = 0;
  constructor(public x: number, public z: number, public value: number) {}
}

export class Game {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(60, 1, 0.5, 900);
  input = new Input();
  pad = new GamepadInput(this.input);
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
  pendingViews: Enemy[] = [];
  projectiles: { p: Projectile; mesh: THREE.Mesh }[] = [];
  pickups: { p: Pickup; mesh: THREE.Mesh }[] = [];
  coins = 0;
  parts: Record<string, number> = {};
  defeats = 0;
  land: LandA;
  npcs: Npc[] = loadAllNpcs();
  /** Gear worn all the time (the big Roman shield). */
  gear = new Set<string>();
  /** Armour you own but chose NOT to wear (the Armour screen in the pause menu). */
  gearOff = new Set<string>();
  /** What you really wear: owned armour that is switched on (the ship, horse and tank are not worn). */
  worn() { const w = new Set<string>(); for (const id of this.gear) if (!this.gearOff.has(id) && !NOT_WORN.has(id)) w.add(id); return w; }
  /** Step of the Land of C quest (0 not started .. 6 finished). The quest engine (C5) will take this over. */
  questC!: GladiatorQuest;
  questZ!: RobotQuest;
  questB!: BronzeQuest;
  questD!: DragonQuest;
  questE!: VoyageQuest;
  trailer: { t: number; shot: number; overlay: TrailerOverlay } | null = null;
  questF!: GoldQuest;
  questG!: EmpireQuest;
  cannonMeshes: THREE.Group[] = [];
  napoleonBoss: NapoleonBoss | null = null;
  weather!: Weather; private weatherAt = 0; private stormLayer?: HTMLDivElement;
  horseMeshes: THREE.Group[] = [];
  /** Where each runaway horse is now (they trot away when you come close) and your own horse to ride. */
  horsePos = PLACES_F.horses.map((p) => ({ x: p.x, z: p.z, yaw: 0 }));
  rideMesh?: ReturnType<typeof buildHorse>;
  horseCoat = 'brown';
  /** Your tank (key T), and how you dressed your horse and tank. */
  driving = false; tankMesh?: ReturnType<typeof buildTank>; rides: RideLooks = freshRides(); private tankKey = ''; private tankCd = 0; private tankDustT = 0;
  riding = false; rideBob = 0; private dustT = 0; private rearT = 0;
  sailingShip = false; shipMesh?: THREE.Group; private shoreSpot = { x: 0, z: 0 };
  outlawBoss: OutlawBoss | null = null;
  sailorMeshes: THREE.Group[] = [];
  captain: PirateCaptain | null = null;
  crownMesh = new THREE.Group();
  runeMeshes: THREE.Group[] = [];
  private crownHintAt = -99;
  dragon: Dragon | null = null;
  chestMesh = new THREE.Group();
  barMeshes: THREE.Group[] = [];
  private chestHintAt = -99;
  keycardMesh = new THREE.Group();
  private keyHintAt = -99;
  helmetMesh = new THREE.Group();
  private helmetHintAt = -99;
  /** Who gives the first lesson: Alo in the Land of A, Cornelius in the Land of C. */
  introGiver = 'alo';
  get questStepB() { return this.questB.step; }
  set questStepB(n: number) { this.questB.jumpTo(n); this.refreshGate(); }
  get questStepD() { return this.questD.step; }
  set questStepD(n: number) { this.questD.jumpTo(n); this.refreshGate(); }
  get questStepE() { return this.questE.step; }
  set questStepE(n: number) { this.questE.jumpTo(n); this.refreshGate(); }
  get questStepF() { return this.questF.step; }
  set questStepF(n: number) { this.questF.jumpTo(n); this.refreshGate(); }
  get questStepG() { return this.questG.step; }
  set questStepG(n: number) { this.questG.jumpTo(n); }
  get questStepZ() { return this.questZ.step; }
  set questStepZ(n: number) { this.questZ.jumpTo(n); if (n >= 4) { this.factories.rebooted = [true, true, true]; this.applyAllFactories(); } this.updateFactoryLock(); }
  get questStepC() { return this.questC.step; }
  set questStepC(n: number) { this.questC.jumpTo(n); this.refreshGate(); }
  /** Playing with others (null until the server is reached). */
  /** Where you last stood in each land. */
  landSpots: Record<string, { x: number; z: number }> = {};
  /** Camera in the letter's eyes (key V, or the pause menu). Remembered on this computer. */
  firstPerson = (() => { try { return localStorage.getItem('lw-first-person') === '1'; } catch { return false; } })();
  setFirstPerson(on: boolean) {
    this.firstPerson = on;
    try { localStorage.setItem('lw-first-person', on ? '1' : '0'); } catch { /* not saved */ }
    this.shadow.visible = !on;
    if (!on && this.rig.pitch < -0.2) this.rig.pitch = 0.2;
    this.hud.toast(on ? 'First person. Press V to go back.' : 'Third person.');
  }
  /** Meta Quest / VR mode (null until the page offers it). */
  vr: VrMode | null = null;
  groundAt(x: number, z: number) { return heightAt(x, z); }
  online: Online | null = null;
  shared: SharedEnemies | null = null;
  npcViews: NpcView[] = [];
  dialogue = new DialogueBox();
  shop: Shop;
  shopC!: Shop;
  shopZ!: Shop;
  shopB!: Shop;
  shopD!: Shop;
  shopE!: Shop; shopI!: Shop; shopWW!: Shop; shopJ!: Shop; shopH!: Shop; shopK!: Shop; shopL!: Shop; shopM!: Shop; shopN!: Shop; shopO!: Shop; shopQ!: Shop; shopR!: Shop; shopS!: Shop; shopT!: Shop; shopU!: Shop; shopV!: Shop; shopW!: Shop; shopX!: Shop; shopY!: Shop;
  shopF!: Shop;
  shopG!: Shop;
  shopUi: ShopUI;
  quest!: QuestEngine;
  marker = new QuestMarker();
  trex: Trex | null = null;
  champion: Champion | null = null;
  mega: MegaRobot | null = null;
  king: BanditKing | null = null;
  mammoth: Mammoth | null = null;
  blackbeard: Blackbeard | null = null;
  baron: Baron | null = null;
  shogun: Shogun | null = null;
  hakoa: Hakoa | null = null;
  kragor: Kragor | null = null;
  lorcan: Lorcan | null = null;
  mauler: Mauler | null = null;
  norgul: Norgul | null = null;
  orrin: Orrin | null = null;
  qazar: Qazar | null = null;
  rokko: Rokko | null = null;
  sabu: Sabu | null = null;
  tobor: Tobor | null = null;
  ulgor: Ulgor | null = null;
  valdor: Valdor | null = null;
  wyndrel: Wyndrel | null = null;
  xarg: Xarg | null = null;
  yarok: Yarok | null = null;
  bull: Enemy | null = null;
  /** The extra storylines (side quests), by id. */
  side: Record<string, SideQuest> = {};
  sideMarks: THREE.Mesh[] = [];
  race!: RaceEngine;
  trainOn = false;
  trainT = 0;
  trainPressed = [false, false, false];
  private trainResetAt = -1; private zTrainMoving = false; private zTrainMoved = false;
  heroChariot: THREE.Group | null = null;
  rivalChariots: THREE.Group[] = [];
  /** Sparks shot by drones. */
  sparks: { s: Spark; mesh: THREE.Mesh }[] = [];
  /** Pirate ships on the sea of the Land of E, their cannonballs, and the cannon of your own ship. */
  pirateShips: PirateShip[] = []; seaMonsters: SeaMonster[] = []; shipViews: (THREE.Group | null)[] = []; monsterViews: (MonsterView | null)[] = []; balls: { b: Ball; mesh: THREE.Mesh }[] = []; private cannonCd = 0; crewCd: number[] = [];
  /** Your own ship's hull, cannons, sails and crew. */
  private musicSailing = false;
  shipUp: ShipUpgrades = freshShip(); shipLook: ShipLook = freshLook(); private heroShipKey = '';
  /** The three robot factories of the Land of Z. */
  factories = new Factories();
  arena!: ArenaRounds;
  sparkMesh = new THREE.Group();
  /** Seconds until the chief speaks after the fire is lit (0 = nothing waiting). */
  private chiefTalkIn = 0;
  talkingTo: Npc | null = null;
  /** 0 = quest not started, 1 to 5 = current step, 6 = finished. */
  get questStep() { return this.quest.step; }
  set questStep(n: number) { this.quest.jumpTo(n); if (n === 5) this.spawnTrex(); this.land.setFireLit(n >= 6); this.refreshGate(); }
  zoneId = '';
  get landC(): LandC { this.ensureLand('C'); return this.lazyLands.get('C') as unknown as LandC; }
  landId: LandId = 'A';
  get landZ(): LandZ { this.ensureLand('Z'); return this.lazyLands.get('Z') as unknown as LandZ; }
  landI!: LandI;
  landJ!: LandJ;
  landH!: LandH;
  landK!: LandK;
  landL!: LandL;
  landM!: LandM;
  landN!: LandN;
  landO!: LandO;
  landQ!: LandQ;
  landR!: LandR;
  landS!: LandS;
  landT!: LandT;
  landU!: LandU;
  landV!: LandV;
  landW!: LandW;
  landX!: LandX;
  landY!: LandY;
  landZEnabled = false;
  get landB(): LandB { this.ensureLand('B'); return this.lazyLands.get('B') as unknown as LandB; }
  extras!: Extras;
  life!: Life;
  landBEnabled = false;
  gateWestOpen = false;
  get landD(): LandD { this.ensureLand('D'); return this.lazyLands.get('D') as unknown as LandD; }
  landDEnabled = false;
  get landE(): LandE { this.ensureLand('E'); return this.lazyLands.get('E') as unknown as LandE; }
  landEEnabled = false;
  get landF(): LandF { this.ensureLand('F'); return this.lazyLands.get('F') as unknown as LandF; }
  landFEnabled = false;
  get landG(): LandG { this.ensureLand('G'); return this.lazyLands.get('G') as unknown as LandG; }
  get landP(): LandP { this.ensureLand('P'); return this.lazyLands.get('P') as unknown as LandP; }
  landGEnabled = false;
  landPEnabled = false;
  gateFWestOpen = false;
  gateEWestOpen = false;
  gateDWestOpen = false;
  gateBWestOpen = false;
  gateCOpen = false;
  landCEnabled = false;
  gateOpen = false;
  private travel: { arrival: Arrival; t: number; message?: string } | null = null;
  heroMesh: THREE.Group;
  weaponPivot = new THREE.Group();
  /** The armour you can see on the hero: shields on the arm and back, the vest on the chest. */
  armorGroup = new THREE.Group();
  /** The arm that holds the weapon: stretches from the shoulder to the hand while the weapon moves. */
  heroArm = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 1, 7), new THREE.MeshToonMaterial({ color: 0xf4f4f4 }));
  weaponMesh: THREE.Group | null = null;
  shadow = blobShadow();
  private hemiLight = new THREE.HemisphereLight(0xffffff, 0x8899aa, 1.6);
  private sunLight = new THREE.DirectionalLight(0xffffff, 2);
  private acc = 0;
  private last = performance.now();
  time = 0;
  frames = 0;
  private fpsStart = performance.now();
  private fpsFrames = 0;
  fpsValue = 60;

  menus: Menus;
  synth = new Synth();
  sounds: SoundBoard;
  tutorial = new Tutorial();
  tutorialDone = true;
  introPending = false;
  playTime = 0;
  private autosaveT = 0;
  private lastStep = 0;
  private wasGrounded = true;
  defaultEnemies: Enemy[] = [];
  lastSaveOk = false;

  constructor(public renderer: THREE.WebGLRenderer, private font: Font, opts: GameOptions) {
    const startLetter = opts.startLetter;
    this.menus = opts.menus;
    this.sounds = new SoundBoard((n) => this.synth.sfx(n));
    const muted = opts.save ? opts.save.muted : readMuted();
    this.sounds.setMuted(muted); this.synth.setMuted(muted);
    this.menus.setMute(muted); this.menus.showMute();
    this.menus.muteBtn.tabIndex = -1;
    this.menus.muteBtn.onclick = () => { this.toggleMute(); this.menus.muteBtn.blur(); };
    this.scene.background = new THREE.Color(0xbfe3ff);
    this.scene.add(this.hemiLight);
    const sun = this.sunLight;
    sun.position.set(30, 60, 20);
    this.scene.add(sun);
    this.land = buildLandA(this.scene);
    addSkyDecor(this.land.sky);
    this.lazyBuilders['C'] = () => buildLandC(this.scene, font);
    this.lazyBuilders['Z'] = () => buildLandZ(this.scene);
    this.lazyBuilders['B'] = () => buildLandB(this.scene);
    this.lazyBuilders['D'] = () => buildLandD(this.scene);
    this.lazyBuilders['E'] = () => buildLandE(this.scene);
    this.lazyBuilders['F'] = () => buildLandF(this.scene);
    this.lazyBuilders['G'] = () => buildLandG(this.scene);
    this.lazyBuilders['P'] = () => buildLandP(this.scene);
    this.lazyNext = performance.now() + 5000;
    this.lazyBuilders['I'] = () => buildLandI(this.scene);
    this.lazyBuilders['J'] = () => buildLandJ(this.scene);
    this.lazyBuilders['H'] = () => buildLandH(this.scene);
    this.lazyBuilders['K'] = () => buildLandK(this.scene);
    this.lazyBuilders['L'] = () => buildLandL(this.scene);
    this.lazyBuilders['M'] = () => buildLandM(this.scene);
    this.lazyBuilders['N'] = () => buildLandN(this.scene);
    this.lazyBuilders['O'] = () => buildLandO(this.scene);
    this.lazyBuilders['Q'] = () => buildLandQ(this.scene);
    this.lazyBuilders['R'] = () => buildLandR(this.scene);
    this.lazyBuilders['S'] = () => buildLandS(this.scene);
    this.lazyBuilders['T'] = () => buildLandT(this.scene);
    this.lazyBuilders['U'] = () => buildLandU(this.scene);
    this.lazyBuilders['V'] = () => buildLandV(this.scene);
    this.lazyBuilders['W'] = () => buildLandW(this.scene);
    this.lazyBuilders['X'] = () => buildLandX(this.scene);
    this.lazyBuilders['Y'] = () => buildLandY(this.scene);
    this.extras = buildExtras(this.scene);
    this.life = buildLife(this.scene);
    this.landCEnabled = !!opts.landC;
    this.landZEnabled = !!opts.landZ;
    this.landBEnabled = !!opts.landB;
    this.landDEnabled = !!opts.landD;
    this.landEEnabled = !!opts.landE;
    this.landFEnabled = !!opts.landF;
    this.landGEnabled = !!opts.landG;
    this.landPEnabled = !!opts.landP;
    this.equipment = new Equipment(startLetter);
    this.visual = new HeroVisual(font, this.equipment);
    this.heroMesh = this.visual.root;
    this.heroMesh.rotation.order = 'YXZ';
    this.weaponPivot.position.set(-0.95, 1.2, 0.4);
    this.heroMesh.add(this.weaponPivot);
    this.heroMesh.add(this.armorGroup, this.heroArm);
    { const glove = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), new THREE.MeshToonMaterial({ color: 0xffffff })); this.weaponPivot.add(glove); }
    this.refreshWeaponMesh();
    this.inventory = new InventoryUI(this.equipment, this.weapons, () => this.visual.rebuild(), () => this.refreshWeaponMesh());
    this.effects = new Effects(this.scene);
    const onShop = (what: 'buy' | 'sell', id: string) => {
      if (what === 'buy') { this.refreshWeaponMesh(); this.refreshArmor(); this.inventory.render(); this.events.emit('boughtWeapon', { id }); }
      else this.events.emit('soldPart', { id });
    };
    this.shop = new Shop(this.wallet(), onShop, 'A');
    this.shopC = new Shop(this.wallet(), onShop, 'C');
    this.shopZ = new Shop(this.wallet(), onShop, 'Z');
    this.shopB = new Shop(this.wallet(), onShop, 'B');
    this.shopD = new Shop(this.wallet(), onShop, 'D');
    this.shopE = new Shop(this.wallet(), onShop, 'E'); this.shopI = new Shop(this.wallet(), onShop, 'I'); this.shopWW = new Shop(this.wallet(), onShop, 'WW'); this.shopJ = new Shop(this.wallet(), onShop, 'J'); this.shopH = new Shop(this.wallet(), onShop, 'H'); this.shopK = new Shop(this.wallet(), onShop, 'K'); this.shopL = new Shop(this.wallet(), onShop, 'L'); this.shopM = new Shop(this.wallet(), onShop, 'M'); this.shopN = new Shop(this.wallet(), onShop, 'N'); this.shopO = new Shop(this.wallet(), onShop, 'O'); this.shopQ = new Shop(this.wallet(), onShop, 'Q'); this.shopR = new Shop(this.wallet(), onShop, 'R'); this.shopS = new Shop(this.wallet(), onShop, 'S'); this.shopT = new Shop(this.wallet(), onShop, 'T'); this.shopU = new Shop(this.wallet(), onShop, 'U'); this.shopV = new Shop(this.wallet(), onShop, 'V'); this.shopW = new Shop(this.wallet(), onShop, 'W'); this.shopX = new Shop(this.wallet(), onShop, 'X'); this.shopY = new Shop(this.wallet(), onShop, 'Y');
    this.shopF = new Shop(this.wallet(), onShop, 'F');
    this.shopG = new Shop(this.wallet(), onShop, 'G');
    this.shopUi = new ShopUI(this.shop, this.weapons, () => this.coins, () => this.parts, () => this.gear, () => this.closeShop());
    for (const n of this.npcs) {
      const v = new NpcView(font, n);
      this.npcViews.push(v);
      this.scene.add(v.root);
      if (n.id !== 'aba') addCollider(n.x, n.z, 0.8 * n.scale * 1.2); // Aba walks around, so she has no fixed obstacle
    }
    this.abilities = new AbilityManager(this.equipment, {
      hero: this.hero,
      targets: () => this.targets,
      fx: (e) => {
        this.effects.handle(e, this.hero);
        if (e.type === 'broadside') this.seaBroadside(e);
        const snd: Partial<Record<string, SfxName>> = { smash: 'smash', horn: 'horn', drone_start: 'drone', zap: 'zap', dash: 'smash', breath: 'fire', broadside: 'stomp', barrage: 'stomp' };
        if (snd[e.type]) this.sfx(snd[e.type]!);
      },
    });
    this.hero.onDamage = (n) => { this.pad.rumble(Math.min(1, 0.35 + n / 40), 0.6, 220); this.effects.damageNumber(this.hero.x, this.hero.y + 3.2, this.hero.z, `-${Math.round(n)}`, '#ff6a50'); this.sfx('hurt'); };
    this.quest = new QuestEngine({
      giveCoins: (n) => { this.coins += n; this.effects.damageNumber(this.hero.x, this.hero.y + 3.4, this.hero.z, `+${n}`, '#f5b81b'); },
      giveLetter: (l) => this.giveLetter(l),
      spawnTrex: () => this.spawnTrex(),
      lightFire: () => { this.land.setFireLit(true); this.effects.confetti(CAMPFIRE.x, 2, CAMPFIRE.z); this.chiefTalkIn = 1.2; this.hud.toast('The fire burns again!'); this.events.emit('fireLit', {}); },
      celebrate: (t) => { this.hud.celebrate(t, 'A'); this.effects.confetti(this.hero.x, this.hero.y + 2, this.hero.z); this.events.emit('letterWon', { letter: 'A' }); },
      message: (t) => { this.hud.toast(t); this.sfx('quest'); },
    });
    this.questC = new GladiatorQuest({
      giveCoins: (n) => { this.coins += n; this.effects.damageNumber(this.hero.x, this.hero.y + 3.4, this.hero.z, `+${n}`, '#f5b81b'); },
      giveLetter: (l) => this.giveLetter(l),
      spawnChampion: () => { this.spawnChampion(); },
      enableArena: (on) => { this.arena.enabled = on; },
      celebrate: (t) => { this.hud.celebrate(t, 'C', '#18a374'); this.effects.confetti(this.hero.x, this.hero.y + 2, this.hero.z); this.events.emit('letterWon', { letter: 'C' }); },
      cheer: () => { this.sfx('fanfare'); this.effects.confetti(COLOSSEUM.x, 8, COLOSSEUM.z); this.hud.toast('The crowd cheers!'); },
      message: (t) => { this.hud.toast(t); this.sfx('quest'); },
    });
    this.questZ = new RobotQuest({
      giveCoins: (n) => { this.coins += n; this.effects.damageNumber(this.hero.x, this.hero.y + 3.4, this.hero.z, `+${n}`, '#f5b81b'); },
      giveLetter: (l) => this.giveLetter(l),
      spawnMega: () => { this.spawnMega(); },
      controlRoom: (open) => this.landZ.setControlRoomOpen(open),
      celebrate: (t) => { this.hud.celebrate(t, 'Z', '#2f9bdc'); this.effects.confetti(this.hero.x, this.hero.y + 2, this.hero.z); this.events.emit('letterWon', { letter: 'Z' }); },
      cheer: () => { this.sfx('fanfare'); this.effects.confetti(PLACES_Z.tower.x, 8, PLACES_Z.tower.z); this.hud.toast('The whole city cheers!'); },
      message: (t) => { this.hud.toast(t); this.sfx('quest'); },
    });
    this.questB = new BronzeQuest({
      giveCoins: (n) => { this.coins += n; this.effects.damageNumber(this.hero.x, this.hero.y + 3.4, this.hero.z, `+${n}`, '#f5b81b'); },
      giveLetter: (l) => this.giveLetter(l),
      spawnKing: () => { this.spawnKing(); },
      celebrate: (t) => { this.hud.celebrate(t, 'B', '#c98a2e'); this.effects.confetti(this.hero.x, this.hero.y + 2, this.hero.z); this.events.emit('letterWon', { letter: 'B' }); },
      cheer: () => { this.sfx('fanfare'); this.effects.confetti(PLACES_B.hillfort.x, heightAt(PLACES_B.hillfort.x, PLACES_B.hillfort.z) + 8, PLACES_B.hillfort.z); this.hud.toast('The whole village cheers!'); },
      message: (t) => { this.hud.toast(t); this.sfx('quest'); },
    });
    this.questD = new DragonQuest({
      giveCoins: (n) => { this.coins += n; this.effects.damageNumber(this.hero.x, this.hero.y + 3.4, this.hero.z, `+${n}`, '#f5b81b'); },
      giveLetter: (l) => this.giveLetter(l),
      spawnDragon: () => { this.spawnDragon(); },
      celebrate: (t) => { this.hud.celebrate(t, 'D', '#6a3fb0'); this.effects.confetti(this.hero.x, this.hero.y + 2, this.hero.z); this.events.emit('letterWon', { letter: 'D' }); },
      cheer: () => { this.sfx('fanfare'); this.effects.confetti(PLACES_D.lair.x, heightAt(PLACES_D.lair.x, PLACES_D.lair.z) + 8, PLACES_D.lair.z); this.hud.toast('The whole kingdom cheers!'); },
      message: (t) => { this.hud.toast(t); this.sfx('quest'); },
    });
    this.questE = new VoyageQuest({
      giveCoins: (n) => { this.coins += n; this.effects.damageNumber(this.hero.x, this.hero.y + 3.4, this.hero.z, `+${n}`, '#f5b81b'); },
      giveLetter: (l) => this.giveLetter(l),
      spawnCaptain: () => { this.spawnCaptain(); },
      sail: () => { this.startTravel({ x: PLACES_E.elan.x - 12, z: PLACES_E.elan.z + 52, yaw: Math.PI }, 'Land ahoy! The new world!'); },
      celebrate: (t) => { this.hud.celebrate(t, 'E', '#e8a02a'); this.effects.confetti(this.hero.x, this.hero.y + 2, this.hero.z); this.events.emit('letterWon', { letter: 'E' }); },
      cheer: () => { this.sfx('fanfare'); this.effects.confetti(PLACES_E.captain.x, heightAt(PLACES_E.captain.x, PLACES_E.captain.z) + 8, PLACES_E.captain.z); this.hud.toast('The whole shore cheers!'); },
      message: (t) => { this.hud.toast(t); this.sfx('quest'); },
    });
    this.questF = new GoldQuest({
      giveCoins: (n) => { this.coins += n; this.effects.damageNumber(this.hero.x, this.hero.y + 3.4, this.hero.z, `+${n}`, '#f5b81b'); },
      giveLetter: (l) => this.giveLetter(l),
      spawnBoss: () => { this.spawnOutlawBoss(); },
      ride: () => { this.startTravel({ x: PLACES_F.gulch.x - 4, z: PLACES_F.gulch.z + 16, yaw: 0 }, 'All aboard the Gold Rush Express! Dry Gulch!'); },
      celebrate: (t) => { this.hud.celebrate(t, 'F', '#c4622a'); this.effects.confetti(this.hero.x, this.hero.y + 2, this.hero.z); this.events.emit('letterWon', { letter: 'F' }); },
      cheer: () => { this.sfx('fanfare'); this.effects.confetti(PLACES_F.hideout.x, heightAt(PLACES_F.hideout.x, PLACES_F.hideout.z) + 8, PLACES_F.hideout.z); this.hud.toast('The whole town cheers!'); },
      message: (t) => { this.hud.toast(t); this.sfx('quest'); },
    });
    this.questG = new EmpireQuest({
      giveCoins: (n) => { this.coins += n; this.effects.damageNumber(this.hero.x, this.hero.y + 3.4, this.hero.z, `+${n}`, '#f5b81b'); },
      giveLetter: (l) => this.giveLetter(l),
      spawnBoss: () => { this.spawnNapoleonBoss(); },
      ride: () => { this.startTravel({ x: PLACES_G.landing.x - 4, z: PLACES_G.landing.z + 16, yaw: 0 }, 'Whoosh! Up we go in the balloon! The Hill of Glory!'); },
      celebrate: (t) => { this.hud.celebrate(t, 'G', '#2f5fd0'); this.effects.confetti(this.hero.x, this.hero.y + 2, this.hero.z); this.events.emit('letterWon', { letter: 'G' }); },
      cheer: () => { this.sfx('fanfare'); this.effects.confetti(PLACES_G.nest.x, heightAt(PLACES_G.nest.x, PLACES_G.nest.z) + 8, PLACES_G.nest.z); this.hud.toast('All of Grandville cheers!'); },
      message: (t) => { this.hud.toast(t); this.sfx('quest'); },
    });
    const sideLetter: Record<string, [string, string]> = { P: ['P', '#b02a2a'], G: ['G', '#2f5fd0'], F: ['F', '#c4622a'], E: ['E', '#e8a02a'], A: ['A', '#e8452c'], B: ['B', '#c98a2e'], C: ['C', '#18a374'], D: ['D', '#6a3fb0'], Z: ['Z', '#2f9bdc'], I: ['I', '#d03a4a'], J: ['J', '#3b9a6b'], H: ['H', '#e8a02a'], K: ['K', '#6a3fb0'], L: ['L', '#2ab0d0'], M: ['M', '#4ac0ff'], N: ['N', '#3a8ad0'], O: ['O', '#e8862a'], Q: ['Q', '#e8a030'], R: ['R', '#2fa84a'], S: ['S', '#e8862a'], T: ['T', '#e84a4a'], U: ['U', '#c87a2a'], V: ['V', '#4a6a9a'], W: ['W', '#7a4ac8'], X: ['X', '#2ac8a0'], Y: ['Y', '#4a8ad8'] };
    for (const def of SIDE_QUESTS) {
      this.side[def.id] = new SideQuest(def, {
        giveCoins: (n) => { this.coins += n; this.effects.damageNumber(this.hero.x, this.hero.y + 3.4, this.hero.z, `+${n}`, '#f5b81b'); },
        giveWeapon: (id) => { this.giveWeapon(id as WeaponId); this.holdWeapon(id as WeaponId); },
        giveLetter: (l) => this.giveLetter(l),
        message: (t) => { this.hud.toast(t); this.sfx('quest'); },
        celebrate: (t) => { this.hud.celebrate(t, sideLetter[def.land][0], sideLetter[def.land][1]); this.effects.confetti(this.hero.x, this.hero.y + 2, this.hero.z); this.sfx('fanfare'); this.saveGame(); },
        spawnBoss: (type) => this.spawnSideBoss(type),
        startRace: () => this.startRace(),
        startTrain: () => this.startTrain(),
        spawnWave: (type, n, place, wave) => this.spawnWave(type as EnemyType, n, place, wave),
        clearWave: () => this.clearWave(),
      });
    }
    this.race = new RaceEngine({ cx: SIDE.race.x, cz: SIDE.race.z, r: SIDE.race.r, ...RACE_DEFAULT }, {
      count: (n) => { this.hud.toast(String(n)); this.sfx('blip'); },
      go: () => { this.hero.stunTimer = 0; this.hud.toast('GO!'); this.sfx('horn'); },
      finish: (won, why) => { this.endRace(won, why); },
    });
    setEnemyFont(font);
    this.arena = new ArenaRounds({
      spawn: (types, mult) => this.spawnGladiators(types, mult),
      clear: () => this.clearGladiators(),
      aliveCount: () => this.enemies.filter((e) => e.temporary && !e.dead).length,
      message: (t) => { this.hud.toast(t); },
      heal: (n) => { this.hero.hp = Math.min(this.hero.maxHp, this.hero.hp + n); this.effects.damageNumber(this.hero.x, this.hero.y + 3.4, this.hero.z, `+${n}`, '#6fe0a0'); },
      horn: () => this.sfx('horn'),
      won: () => { this.sfx('fanfare'); this.effects.confetti(this.hero.x, this.hero.y + 2, this.hero.z); this.events.emit('arenaWon', {}); },
    });
    this.events.on('enemyKilled', (e) => { this.quest.onEnemyKilled(e.type); this.questC.onEnemyKilled(e.type); this.questZ.onEnemyKilled(e.type); this.questB.onEnemyKilled(e.type); this.questD.onEnemyKilled(e.type); this.questE.onEnemyKilled(e.type); this.questF.onEnemyKilled(e.type); this.questG.onEnemyKilled(e.type); for (const q of Object.values(this.side)) q.onEnemyKilled(e.type); });
    this.pad.onConnect = (kind) => {
      const ps = kind === 'ps';
      this.hud.toast(ps ? 'PS5 controller ready! ✕ jump · □ hit · ○ talk · △ ride · Options pause' : 'Controller ready! A jump · X hit · B talk · Y ride · Start pause');
      const hint = document.getElementById('hint'); if (hint) hint.remove();
    };
    this.events.on('arenaWon', () => this.questC.onGamesWon());
    this.events.on('talkFinished', (e) => { this.quest.onTalkEnded(e.id); this.questC.onTalkEnded(e.id); this.questZ.onTalkEnded(e.id); this.questB.onTalkEnded(e.id); this.questD.onTalkEnded(e.id); this.questE.onTalkEnded(e.id); this.questF.onTalkEnded(e.id); this.questG.onTalkEnded(e.id); for (const q of Object.values(this.side)) q.onTalkEnded(e.id); this.updateFactoryLock(); });
    this.events.on('heroDefeated', () => { for (const q of Object.values(this.side)) q.onHeroDefeated(); this.trex?.resetFight(); this.champion?.resetFight(); this.mega?.resetFight(); this.king?.resetFight(); this.mammoth?.resetFight(); this.blackbeard?.resetFight(); this.baron?.resetFight(); this.shogun?.resetFight(); this.hakoa?.resetFight(); this.kragor?.resetFight(); this.lorcan?.resetFight(); this.mauler?.resetFight(); this.norgul?.resetFight(); this.orrin?.resetFight(); this.qazar?.resetFight(); this.rokko?.resetFight(); this.sabu?.resetFight(); this.tobor?.resetFight(); this.ulgor?.resetFight(); this.valdor?.resetFight(); this.wyndrel?.resetFight(); this.xarg?.resetFight(); this.yarok?.resetFight(); this.arena.onHeroDefeated(); });
    this.events.on('boughtWeapon', () => { this.sfx('buy'); this.saveGame(); });
    this.events.on('soldPart', () => { this.sfx('coin'); this.saveGame(); });
    this.events.on('fireLit', () => this.sfx('fire'));
    this.events.on('letterWon', () => { this.sfx('fanfare'); this.refreshGate(); this.saveGame(); });
    this.events.on('talked', (e) => { this.sfx('blip'); this.tutorial.onTalk(e.id); });
    this.events.on('attacked', () => this.tutorial.onAttack());
    this.events.on('abilityUsed', () => this.tutorial.onAbility());
    this.events.on('jumped', () => { this.tutorial.onJump(); this.sfx('jump'); });
    this.events.on('talkFinished', (e) => { if (e.id === this.introGiver && !this.tutorialDone && !this.tutorial.active) this.tutorial.start(this.introGiver); });
    // the Spark: a glowing ball in the crater of Fire Mountain
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffd23a }));
    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.95, 14, 10), new THREE.MeshBasicMaterial({ color: 0xff8a2e, transparent: true, opacity: 0.35, depthWrite: false }));
    this.sparkMesh.add(core, halo);
    this.sparkMesh.position.set(PLACES.spark.x, heightAt(PLACES.spark.x, PLACES.spark.z) + 1.6, PLACES.spark.z);
    this.sparkMesh.visible = false;
    {
      const gold = new THREE.MeshToonMaterial({ color: 0xe2b23a }), steel = new THREE.MeshToonMaterial({ color: 0xaab2c2 }), red = new THREE.MeshToonMaterial({ color: 0xb02a2a });
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 1.3, 6), new THREE.MeshToonMaterial({ color: 0x7a5a3a })); stand.position.y = 0.65;
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), steel); dome.position.y = 1.3;
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.06, 6, 14).rotateX(Math.PI / 2), gold); band.position.y = 1.3;
      const crest = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.6, 0.9), red); crest.position.y = 1.95;
      const halo = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.05, 6, 24).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.6 })); halo.position.y = 0.15;
      this.helmetMesh.add(stand, dome, band, crest, halo);
      this.helmetMesh.position.set(PLACES_C.helmet.x, heightAt(PLACES_C.helmet.x, PLACES_C.helmet.z), PLACES_C.helmet.z);
      this.helmetMesh.visible = false;
      this.scene.add(this.helmetMesh);
    }
    {
      const card = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.65, 0.06), new THREE.MeshToonMaterial({ color: 0x2f9bdc, emissive: new THREE.Color(0x103a5a) }));
      const chip = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.08), new THREE.MeshToonMaterial({ color: 0xffd23a }));
      chip.position.set(-0.3, 0.12, 0.01);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.1, 0.08), new THREE.MeshToonMaterial({ color: 0x1f2433 }));
      stripe.position.set(0, -0.18, 0.01);
      const halo = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.05, 6, 24).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x4fe0ff, transparent: true, opacity: 0.6 }));
      halo.position.y = -1.2;
      card.position.y = 0; const holder = new THREE.Group(); holder.add(card, chip, stripe); this.keycardMesh.add(holder, halo);
      this.keycardMesh.position.set(PLACES_Z.keycard.x, heightAt(PLACES_Z.keycard.x, PLACES_Z.keycard.z) + 1.6, PLACES_Z.keycard.z);
      this.keycardMesh.visible = false;
      this.scene.add(this.keycardMesh);
    }
    {
      const wood = new THREE.MeshToonMaterial({ color: 0x7a5230 }), bz = new THREE.MeshToonMaterial({ color: 0xd9992f, emissive: new THREE.Color(0x4a2f08) });
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.8, 0.9), wood); body.position.y = 0.4;
      const lid = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.35, 1.0), wood); lid.position.y = 0.97;
      const band1 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.0, 1.04), bz); band1.position.set(-0.5, 0.55, 0);
      const band2 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.0, 1.04), bz); band2.position.set(0.5, 0.55, 0);
      const lock = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.1), bz); lock.position.set(0, 0.8, 0.5);
      const halo = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.05, 6, 24).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.6 })); halo.position.y = 0.1;
      this.chestMesh.add(body, lid, band1, band2, lock, halo);
      const cy = heightAt(PLACES_B.chest.x, PLACES_B.chest.z);
      this.chestMesh.position.set(PLACES_B.chest.x, cy, PLACES_B.chest.z);
      this.chestMesh.visible = false;
      this.scene.add(this.chestMesh);
      PLACES_B.bars.forEach((p) => {
        const g = new THREE.Group();
        for (let k = 0; k < 3; k++) { const bar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.28, 0.5), bz); bar.position.set((k % 2 - 0.5) * 0.1, 0.2 + k * 0.3, 0); bar.rotation.y = k * 0.35; g.add(bar); }
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.05, 6, 24).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.6 })); ring.position.y = 0.08; g.add(ring);
        g.position.set(p.x, heightAt(p.x, p.z) + 1.2, p.z);
        g.visible = false;
        this.scene.add(g);
        this.barMeshes.push(g);
      });
    }
    {
      const gold = new THREE.MeshToonMaterial({ color: 0xf2c230, emissive: new THREE.Color(0x5a4208) });
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.8, 0.5, 12), gold); band.position.y = 0.3;
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const sp = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.6, 5), gold); sp.position.set(Math.cos(a) * 0.68, 0.85, Math.sin(a) * 0.68); this.crownMesh.add(sp); }
      const gem = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshToonMaterial({ color: 0xe8453c })); gem.position.set(0, 0.35, 0.78);
      const halo = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.05, 6, 24).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.6 })); halo.position.y = 0.1;
      this.crownMesh.add(band, gem, halo);
      this.crownMesh.position.set(PLACES_D.crown.x, heightAt(PLACES_D.crown.x, PLACES_D.crown.z) + 0.8, PLACES_D.crown.z);
      this.crownMesh.visible = false;
      this.scene.add(this.crownMesh);
      PLACES_D.runes.forEach((p) => {
        const g = new THREE.Group();
        const stone = new THREE.Mesh(new THREE.OctahedronGeometry(0.6, 0), new THREE.MeshBasicMaterial({ color: 0x6af0ff })); stone.scale.y = 1.5; g.add(stone);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.05, 6, 24).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x6af0ff, transparent: true, opacity: 0.55 })); ring.position.y = -1.2; g.add(ring);
        g.position.set(p.x, heightAt(p.x, p.z) + 1.4, p.z);
        g.visible = false;
        this.scene.add(g);
        this.runeMeshes.push(g);
      });
    }
    PLACES_G.cannons.forEach((p) => {
      const g = new THREE.Group();
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.7, 0), new THREE.MeshBasicMaterial({ color: 0x6ad8ff })); gem.scale.y = 1.6; g.add(gem);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.05, 6, 24).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x9a6aff, transparent: true, opacity: 0.55 })); ring.position.y = -1.2; g.add(ring);
      g.position.set(p.x, heightAt(p.x, p.z) + 1.4, p.z); g.visible = false; this.scene.add(g); this.cannonMeshes.push(g);
    });
    PLACES_F.horses.forEach((p, i) => {
      const g = buildHorse([0x8a5a2b, 0xd9c8a8, 0x3a2a22][i % 3], [0x2a1a10, 0x8a6a40, 0xe8e0d0][i % 3]);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.06, 6, 24).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffb84a, transparent: true, opacity: 0.55 })); ring.position.y = 0.1; g.add(ring);
      g.position.set(p.x, heightAt(p.x, p.z), p.z); g.visible = false; this.scene.add(g); this.horseMeshes.push(g);
    });
    PLACES_E.sailors.forEach((p) => {
      const g = new THREE.Group();
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.6, 0), new THREE.MeshBasicMaterial({ color: 0xffd23a })); gem.scale.y = 1.5; g.add(gem);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.05, 6, 24).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.55 })); ring.position.y = -1.2; g.add(ring);
      g.position.set(p.x, heightAt(p.x, p.z) + 1.4, p.z); g.visible = false; this.scene.add(g); this.sailorMeshes.push(g);
    });
    this.scene.add(this.sparkMesh, this.marker.group);
    this.scene.add(this.heroMesh, this.shadow);
    this.weather = new Weather(this.scene);
    this.input.attach(renderer.domElement);
    this.input.onLockLost = () => { if (!this.paused) this.openPause(); };
    // browsers allow sound only after a click or key press
    const wake = () => { this.synth.resume(); };
    window.addEventListener('pointerdown', wake); window.addEventListener('keydown', wake);
    this.synth.startMusic();
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.saveGame(); });
    window.addEventListener('beforeunload', () => this.saveGame());
    if (opts.enemies !== false) this.spawnDefaultEnemies();
    if (opts.startLand === 'P' && this.landPEnabled && !opts.save) { this.hero.teleport(LAND_WAKE.P.x, LAND_WAKE.P.z); this.rig.yaw = -Math.PI / 2; this.gear.add('ship'); }   // a pirate starts with a ship
    if (opts.startLand === 'Y' && !opts.save) { this.hero.teleport(LAND_WAKE.Y.x, LAND_WAKE.Y.z); this.rig.yaw = Math.PI; }
    if (opts.startLand === 'X' && !opts.save) { this.hero.teleport(LAND_WAKE.X.x, LAND_WAKE.X.z); this.rig.yaw = Math.PI; }
    if (opts.startLand === 'W' && !opts.save) { this.hero.teleport(LAND_WAKE.W.x, LAND_WAKE.W.z); this.rig.yaw = Math.PI; }
    if (opts.startLand === 'V' && !opts.save) { this.hero.teleport(LAND_WAKE.V.x, LAND_WAKE.V.z); this.rig.yaw = Math.PI; }
    if (opts.startLand === 'U' && !opts.save) { this.hero.teleport(LAND_WAKE.U.x, LAND_WAKE.U.z); this.rig.yaw = Math.PI; }
    if (opts.startLand === 'T' && !opts.save) { this.hero.teleport(LAND_WAKE.T.x, LAND_WAKE.T.z); this.rig.yaw = Math.PI; }
    if (opts.startLand === 'S' && !opts.save) { this.hero.teleport(LAND_WAKE.S.x, LAND_WAKE.S.z); this.rig.yaw = Math.PI; }
    if (opts.startLand === 'R' && !opts.save) { this.hero.teleport(LAND_WAKE.R.x, LAND_WAKE.R.z); this.rig.yaw = Math.PI; }
    if (opts.startLand === 'Q' && !opts.save) { this.hero.teleport(LAND_WAKE.Q.x, LAND_WAKE.Q.z); this.rig.yaw = Math.PI; }
    if (opts.startLand === 'O' && !opts.save) { this.hero.teleport(LAND_WAKE.O.x, LAND_WAKE.O.z); this.rig.yaw = Math.PI; }
    if (opts.startLand === 'N' && !opts.save) { this.hero.teleport(LAND_WAKE.N.x, LAND_WAKE.N.z); this.rig.yaw = Math.PI; }
    if (opts.startLand === 'M' && !opts.save) { this.hero.teleport(LAND_WAKE.M.x, LAND_WAKE.M.z); this.rig.yaw = Math.PI; }
    if (opts.startLand === 'L' && !opts.save) { this.hero.teleport(LAND_WAKE.L.x, LAND_WAKE.L.z); this.rig.yaw = Math.PI; }
    if (opts.startLand === 'K' && !opts.save) { this.hero.teleport(LAND_WAKE.K.x, LAND_WAKE.K.z); this.rig.yaw = Math.PI; }
    if (opts.startLand === 'H' && !opts.save) { this.hero.teleport(LAND_WAKE.H.x, LAND_WAKE.H.z); this.rig.yaw = Math.PI; }
    if (opts.startLand === 'J' && !opts.save) { this.hero.teleport(LAND_WAKE.J.x, LAND_WAKE.J.z); this.rig.yaw = Math.PI; }
    if (opts.startLand === 'I' && !opts.save) { this.hero.teleport(LAND_WAKE.I.x, LAND_WAKE.I.z); this.rig.yaw = Math.PI; }
    if (opts.startLand === 'C' && this.landCEnabled && !opts.save) { this.hero.teleport(LAND_WAKE.C.x, LAND_WAKE.C.z); this.rig.yaw = -Math.PI / 2; }
    if (opts.startLand === 'G' && this.landGEnabled && !opts.save) { this.hero.teleport(LAND_WAKE.G.x, LAND_WAKE.G.z); this.rig.yaw = -Math.PI / 2; }
    if (opts.startLand === 'F' && this.landFEnabled && !opts.save) { this.hero.teleport(LAND_WAKE.F.x, LAND_WAKE.F.z); this.rig.yaw = -Math.PI / 2; }
    if (opts.startLand === 'E' && this.landEEnabled && !opts.save) { this.hero.teleport(LAND_WAKE.E.x, LAND_WAKE.E.z); this.rig.yaw = -Math.PI / 2; }
    if (opts.startLand === 'D' && this.landDEnabled && !opts.save) { this.hero.teleport(LAND_WAKE.D.x, LAND_WAKE.D.z); this.rig.yaw = -Math.PI / 2; }
    if (opts.startLand === 'B' && this.landBEnabled && !opts.save) { this.hero.teleport(LAND_WAKE.B.x, LAND_WAKE.B.z); this.rig.yaw = -Math.PI / 2; }
    if (opts.startLand === 'Z' && this.landZEnabled && !opts.save) { this.hero.teleport(LAND_WAKE.Z.x, LAND_WAKE.Z.z); this.rig.yaw = -Math.PI / 2; }
    if (opts.save) this.applySave(opts.save);
    this.landId = landAt(this.hero.x, this.hero.z); this.ensureLand(this.landId); this.ensureGateKeepers(this.landId);
    this.applyLandLook(this.landId);
    this.refreshGate();
    this.lastStep = this.quest.step;
    this.tutorialDone = opts.save ? opts.save.tutorialDone : !opts.tutorial;
    this.introPending = !!opts.tutorial && !opts.save;
    this.introGiver = this.landId === 'C' ? 'cornelius' : this.landId === 'Z' ? 'zack' : this.landId === 'B' ? 'brokk' : this.landId === 'D' ? 'dunstan' : this.landId === 'E' ? 'esteban' : this.landId === 'G' ? 'gizmo' : this.landId === 'F' ? 'finn' : 'alo';
    if (opts.save) { this.questC.sync(); this.questZ.sync(); this.questB.sync(); this.questD.sync(); this.questE.sync(); this.questF.sync(); this.questG.sync(); for (const q of Object.values(this.side)) q.sync(); }
    this.updateFactoryLock();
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
      get gear() { return g.gear; },
    };
  }

  get paused() { return this.inventory.open || this.dialogue.open || this.shopUi.open || this.menus.pauseOpen || !!this.online?.trade.open; }

  sfx(name: SfxName) { this.sounds.play(name); }

  private muteBeforeAd = false;
  /** Sound off while an ad plays, then back to what the player had. */
  adMute(on: boolean) {
    if (on) { this.muteBeforeAd = this.sounds.muted; this.sounds.setMuted(true); this.synth.setMuted(true); }
    else { this.sounds.setMuted(this.muteBeforeAd); this.synth.setMuted(this.muteBeforeAd); }
  }

  toggleMute() {
    const m = this.sounds.toggleMute();
    this.synth.setMuted(m);
    writeMuted(m);
    this.menus.setMute(m);
    return m;
  }

  // ---------- lands, gates and travel ----------
  /** Sky colour and fog of the land the hero is in. */
  private applyLandLook(land: LandId) {
    const look = LAND_LOOK[land];
    this.scene.background = new THREE.Color(look.background);
    (this.land.sky.material as THREE.MeshBasicMaterial).color.setHex(land === 'I' ? 0xa9a59a : land === 'J' ? 0xf4e2ea : land === 'M' ? 0x2a2a58 : (LAND_LIGHT[land]?.sky ?? 0xffffff));   // a grey, smoky sky over the front line
    const lt = LAND_LIGHT[land];                                                              // each land has its own colour of sunlight
    this.sunLight.color.setHex(lt?.sun ?? 0xffffff); this.hemiLight.color.setHex(lt?.hemi ?? 0xffffff); this.hemiLight.groundColor.setHex(lt?.ground ?? 0x8899aa);
    this.land.sky.children.forEach((c) => { c.visible = land !== 'M' && land !== 'I'; });
    const far = this.sailingShip && (land === 'E' || land === 'P') ? 850 : look.fogFar;      // at sea you see far, so the ships and monsters show
    this.scene.fog = new THREE.Fog(look.fogColor, look.fogNear, far);
    if (!this.trailer) this.synth.setLand(this.sailingShip ? 'SEA' : land);       // (the trailer chooses its own tunes)
  }

  /** The gate in the Land of A opens when the letter A is won (and the Land of C is open to players). */
  refreshGate() {
    this.gateOpen = this.landCEnabled && this.quest.completed;
    this.land.setGateOpen(this.gateOpen);
    // the east gate of the Land of C opens when the letter C is won (and the Land of Z is open to players)
    this.gateBWestOpen = this.landDEnabled && this.questB.completed;
    (this.lazyLands.get('B') as any)?.setBGateOpen(this.gateBWestOpen);
    this.gateDWestOpen = this.landEEnabled && this.questD.completed;
    (this.lazyLands.get('D') as any)?.setDGateOpen(this.gateDWestOpen);
    this.gateEWestOpen = this.landFEnabled && this.questE.completed;
    (this.lazyLands.get('E') as any)?.setEGateOpen(this.gateEWestOpen);
    this.gateFWestOpen = this.landGEnabled && this.questF.completed;
    (this.lazyLands.get('F') as any)?.setFGateOpen(this.gateFWestOpen);
    this.gateWestOpen = this.landBEnabled && this.quest.completed;
    (this.lazyLands.get('B') as any)?.setAGateOpen(this.gateWestOpen);
    this.gateCOpen = this.landZEnabled && this.questC.completed;
    this.updateFactoryLock();
    (this.lazyLands.get('C') as any)?.setEastGateOpen(this.gateCOpen);
  }

  /** Walk through a gate: fade to black, appear at the other gate, fade back. */
  startTravel(arrival: Arrival, message?: string) {
    if (this.travel) return;
    this.rememberSpot();
    this.travel = { arrival, t: 0.55, message };
    this.menus.fadeToBlack(0.5);
    this.sfx('quest');
  }

  /** Remember where I stand in this land (for coming back, and for the save). */
  private rememberSpot() {
    const id = landAt(this.hero.x, this.hero.z);
    if (this.sailingShip || this.hero.hp <= 0) return;
    this.landSpots[id] = { x: Math.round(this.hero.x * 10) / 10, z: Math.round(this.hero.z * 10) / 10 };
  }

  private finishTravel() {
    const t = this.travel!;
    const a = t.arrival;
    this.travel = null;
    this.hero.teleport(a.x, a.z);
    this.hero.hurtTimer = 1.2;
    this.rig.yaw = a.yaw;
    this.landId = landAt(a.x, a.z); this.ensureLand(this.landId); this.ensureGateKeepers(this.landId);
    this.applyLandLook(this.landId);
    this.menus.fadeFromBlack();
    this.hud.toast(t.message ?? `Welcome to the ${LAND_LOOK[this.landId].name}!`);
    this.events.emit('travelled', { to: this.landId });
    this.saveGame();
    void pokiBreak((m) => this.adMute(m));      // on Poki: an ad at this calm moment
  }

  /** In the Land of Y: the glowing ring that leads home. */
  private stepPortalY() {
    if (this.landId !== 'Y' || this.travel) return;
    const h = this.hero;
    if (Math.hypot(h.x - PORTAL_Y.x, h.z - PORTAL_Y.z) < 3.2) this.startTravel({ x: 0, z: 4.5, yaw: 0 }, 'Welcome home to the Land of A!');
  }
  /** In the Land of X: the glowing ring that leads home. */
  private stepPortalX() {
    if (this.landId !== 'X' || this.travel) return;
    const h = this.hero;
    if (Math.hypot(h.x - PORTAL_X.x, h.z - PORTAL_X.z) < 3.2) this.startTravel({ x: 0, z: 4.5, yaw: 0 }, 'Welcome home to the Land of A!');
  }
  /** In the Land of W: the glowing ring that leads home. */
  private stepPortalW() {
    if (this.landId !== 'W' || this.travel) return;
    const h = this.hero;
    if (Math.hypot(h.x - PORTAL_W.x, h.z - PORTAL_W.z) < 3.2) this.startTravel({ x: 0, z: 4.5, yaw: 0 }, 'Welcome home to the Land of A!');
  }
  /** In the Land of V: the glowing ring that leads home. */
  private stepPortalV() {
    if (this.landId !== 'V' || this.travel) return;
    const h = this.hero;
    if (Math.hypot(h.x - PORTAL_V.x, h.z - PORTAL_V.z) < 3.2) this.startTravel({ x: 0, z: 4.5, yaw: 0 }, 'Welcome home to the Land of A!');
  }
  /** In the Land of U: the glowing ring that leads home. */
  private stepPortalU() {
    if (this.landId !== 'U' || this.travel) return;
    const h = this.hero;
    if (Math.hypot(h.x - PORTAL_U.x, h.z - PORTAL_U.z) < 3.2) this.startTravel({ x: 0, z: 4.5, yaw: 0 }, 'Welcome home to the Land of A!');
  }
  /** In the Land of T: the glowing ring that leads home. */
  private stepPortalT() {
    if (this.landId !== 'T' || this.travel) return;
    const h = this.hero;
    if (Math.hypot(h.x - PORTAL_T.x, h.z - PORTAL_T.z) < 3.2) this.startTravel({ x: 0, z: 4.5, yaw: 0 }, 'Welcome home to the Land of A!');
  }
  /** In the Land of S: the glowing ring that leads home. */
  private stepPortalS() {
    if (this.landId !== 'S' || this.travel) return;
    const h = this.hero;
    if (Math.hypot(h.x - PORTAL_S.x, h.z - PORTAL_S.z) < 3.2) this.startTravel({ x: 0, z: 4.5, yaw: 0 }, 'Welcome home to the Land of A!');
  }
  /** In the Land of R: the glowing ring that leads home. */
  private stepPortalR() {
    if (this.landId !== 'R' || this.travel) return;
    const h = this.hero;
    if (Math.hypot(h.x - PORTAL_R.x, h.z - PORTAL_R.z) < 3.2) this.startTravel({ x: 0, z: 4.5, yaw: 0 }, 'Welcome home to the Land of A!');
  }
  /** In the Land of Q: the glowing ring that leads home. */
  private stepPortalQ() {
    if (this.landId !== 'Q' || this.travel) return;
    const h = this.hero;
    if (Math.hypot(h.x - PORTAL_Q.x, h.z - PORTAL_Q.z) < 3.2) this.startTravel({ x: 0, z: 4.5, yaw: 0 }, 'Welcome home to the Land of A!');
  }
  /** In the Land of O: the glowing ring that leads home. */
  private stepPortalO() {
    if (this.landId !== 'O' || this.travel) return;
    const h = this.hero;
    if (Math.hypot(h.x - PORTAL_O.x, h.z - PORTAL_O.z) < 3.2) this.startTravel({ x: 0, z: 4.5, yaw: 0 }, 'Welcome home to the Land of A!');
  }
  /** In the Land of N: the glowing ring that leads home. */
  private stepPortalN() {
    if (this.landId !== 'N' || this.travel) return;
    const h = this.hero;
    if (Math.hypot(h.x - PORTAL_N.x, h.z - PORTAL_N.z) < 3.2) this.startTravel({ x: 0, z: 4.5, yaw: 0 }, 'Welcome home to the Land of A!');
  }
  /** In the Land of M: the glowing ring that leads home. */
  private stepPortalM() {
    if (this.landId !== 'M' || this.travel) return;
    const h = this.hero;
    if (Math.hypot(h.x - PORTAL_M.x, h.z - PORTAL_M.z) < 3.2) this.startTravel({ x: 0, z: 4.5, yaw: 0 }, 'Welcome home to the Land of A!');
  }
  /** In the Land of L: the glowing ring that leads home. */
  private stepPortalL() {
    if (this.landId !== 'L' || this.travel) return;
    const h = this.hero;
    if (Math.hypot(h.x - PORTAL_L.x, h.z - PORTAL_L.z) < 3.2) this.startTravel({ x: 0, z: 4.5, yaw: 0 }, 'Welcome home to the Land of A!');
  }
  /** In the Land of K: the glowing ring that leads home. */
  private stepPortalK() {
    if (this.landId !== 'K' || this.travel) return;
    const h = this.hero;
    if (Math.hypot(h.x - PORTAL_K.x, h.z - PORTAL_K.z) < 3.2) this.startTravel({ x: 0, z: 4.5, yaw: 0 }, 'Welcome home to the Land of A!');
  }
  /** In the Land of H: the glowing ring that leads home. */
  private stepPortalH() {
    if (this.landId !== 'H' || this.travel) return;
    const h = this.hero;
    if (Math.hypot(h.x - PORTAL_H.x, h.z - PORTAL_H.z) < 3.2) this.startTravel({ x: 0, z: 4.5, yaw: 0 }, 'Welcome home to the Land of A!');
  }
  /** In the Land of J: the glowing ring that leads home. */
  private stepPortalJ() {
    if (this.landId !== 'J' || this.travel) return;
    const h = this.hero;
    if (Math.hypot(h.x - PORTAL_J.x, h.z - PORTAL_J.z) < 3.2) this.startTravel({ x: 0, z: 4.5, yaw: 0 }, 'Welcome home to the Land of A!');
  }
  /** In the Land of I: the glowing ring that leads home. */
  private stepPortalI() {
    if (this.landId !== 'I' || this.travel) return;
    const h = this.hero;
    if (Math.hypot(h.x - PORTAL_I.x, h.z - PORTAL_I.z) < 3.2) this.startTravel({ x: 0, z: 4.5, yaw: 0 }, 'Welcome home to the Land of A!');
  }

  private stepGates() {
    if (this.travel) return;
    const h = this.hero;
    const near = (g: { x: number; z: number }) => Math.hypot(h.x - g.x, h.z - g.z) < GATE_TRIGGER_RADIUS;
    if (this.landId === 'A' && this.gateOpen && near(GATE_A)) this.startTravel(ARRIVAL.C);
    else if (this.landId === 'C' && near(GATE_C)) this.startTravel(ARRIVAL.A);
    else if (this.landId === 'C' && this.gateCOpen && near(GATE_C_EAST)) this.startTravel(ARRIVAL.Z);
    else if (this.landId === 'Z' && near(GATE_Z)) this.startTravel(ARRIVAL.C_FROM_Z);
    else if (this.landId === 'A' && this.gateWestOpen && near(GATE_A_WEST)) this.startTravel(ARRIVAL.B);
    else if (this.landId === 'B' && near(GATE_B)) this.startTravel(ARRIVAL.A_FROM_B);
    else if (this.landId === 'B' && this.gateBWestOpen && near(GATE_B_WEST)) this.startTravel(ARRIVAL.D);
    else if (this.landId === 'D' && this.gateDWestOpen && near(GATE_D_WEST)) this.startTravel(ARRIVAL.E);
    else if (this.landId === 'E' && this.gateEWestOpen && near(GATE_E_WEST)) this.startTravel(ARRIVAL.F);
    else if (this.landId === 'F' && this.gateFWestOpen && near(GATE_F_WEST)) this.startTravel(ARRIVAL.G);
    else if (this.landId === 'G' && near(GATE_G)) this.startTravel(ARRIVAL.F_FROM_G);
    else if (this.landId === 'F' && near(GATE_F)) this.startTravel(ARRIVAL.E_FROM_F);
    else if (this.landId === 'E' && near(GATE_E)) this.startTravel(ARRIVAL.D_FROM_E);
    else if (this.landId === 'D' && near(GATE_D)) this.startTravel(ARRIVAL.B_FROM_D);
  }

  // ---------- pause menu ----------
  openPause() {
    this.menus.showPause(this.sounds.muted, {
      onResume: () => this.closePause(true),
      onSave: () => (this.saveGame() ? 'Game saved!' : 'Could not save (is the browser blocking storage?)'),
      onMute: () => this.toggleMute(),
      onTravel: () => this.openTravel(),
      onShip: () => this.openShipyard(),
      onGarage: () => this.openGarage(),
      firstPerson: () => this.firstPerson, onView: (on) => this.setFirstPerson(on),
      onOnline: () => this.startOnline().showPanel(() => this.openPause()),
      onArmor: () => showArmor(this.menus.pause, { items: () => [...this.gear].filter((id) => !NOT_WORN.has(id) && id in GEAR).map((id) => ({ id, name: GEAR[id].name, text: GEAR[id].text, on: !this.gearOff.has(id) })), toggle: (id) => { if (this.gearOff.has(id)) this.gearOff.delete(id); else this.gearOff.add(id); this.refreshArmor(); this.saveGame(); }, close: () => this.openPause() }),
      onDress: () => showDressing(this.menus.pause, { look: this.visual.look, coins: () => this.coins, spend: (n) => { this.coins -= n; }, changed: () => { this.visual.rebuild(); if (this.rideMesh && this.visual.look.horse !== this.horseCoat) this.makeHorse(); this.horseCoat = this.visual.look.horse; this.saveGame(); }, close: () => this.openPause() }),
      onQuit: () => { this.saveGame(); location.href = location.pathname; },
    });
    document.exitPointerLock?.();
  }
  /** The lands you may travel to: you need the letter (your belly letter, or one you won), and the land must be open. */
  travelLands(): { id: LandId; name: string; open: boolean; here: boolean }[] {
    const enabled: Record<LandId, boolean> = { A: true, B: this.landBEnabled, C: this.landCEnabled, D: this.landDEnabled, E: this.landEEnabled, F: this.landFEnabled, G: this.landGEnabled, P: this.landPEnabled, Z: this.landZEnabled, I: true, J: true, H: true, K: true, L: true, M: true, N: true, O: true, Q: true, R: true, S: true, T: true, U: true, V: true, W: true, X: true, Y: true };
    return (['A', 'B', 'C', 'D', 'E', 'F', 'G', 'Z', 'I', 'J', 'H', 'K', 'L', 'M', 'N', 'O', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'P'] as LandId[]).map((id) => ({
      id, name: LAND_LOOK[id].name, here: this.landId === id,
      open: enabled[id],   // every land is always open: travel any time
    }));
  }
  /** How many letters you have: the belly letter and every letter you won. */
  lettersWon() { return new Set([this.equipment.slots.belly, ...this.equipment.owned].filter(Boolean)).size; }
  openTravel() {
    this.menus.showTravel(this.travelLands(), (id) => {
      if (!this.travelTo(id as LandId)) return;
      this.closePause(true);
    }, () => this.openPause());
  }
  /** Fly to a land you have the letter of (fade, arrive in its middle). */
  travelTo(id: LandId): boolean {
    const l = this.travelLands().find((x) => x.id === id);
    if (!l || !l.open || this.travel) return false;
    const w = LAND_WAKE[id], spot = this.landSpots[id];
    const back = spot && landAt(spot.x, spot.z) === id ? spot : null;     // where you left off in that land
    this.startTravel({ x: back?.x ?? w.x, z: back?.z ?? w.z, yaw: id === 'A' ? 0 : -Math.PI / 2 });
    return true;
  }
  closePause(relock = false) {
    this.menus.hidePause();
    if (relock) lockPointer(this.renderer.domElement);
  }

  // ---------- wake-up scene and lesson ----------
  // The 17 far lands are built only when needed (saves ~10 s at start-up).
  private lazyLands = new Map<string, { group: THREE.Object3D; update(t: number): void }>();
  private lazyBuilders: Record<string, () => { group: THREE.Object3D; update(t: number): void }> = {};
  private lazyNext = 0;
  ensureLand(id: string) {
    if (this.lazyLands.has(id) || !this.lazyBuilders[id]) return;
    const l = this.lazyBuilders[id]();
    this.lazyLands.set(id, l);
    this.freeEnemiesIn(id);
    if (id === 'B' || id === 'D' || id === 'E' || id === 'F' || id === 'C') this.refreshGate();
  }
  /** Gate walls are built by the neighbouring land, so the neighbours of the old lands are built at once. */
  private ensureGateKeepers(id: string) {
    const nb: Record<string, string[]> = { A: ['B', 'C'], C: ['A', 'Z'], B: ['A', 'D'], D: ['B', 'E'], E: ['D', 'F', 'P'], F: ['E', 'G'], G: ['F'], Z: ['C'], P: ['E'] };
    for (const n of nb[id] ?? []) this.ensureLand(n);
  }
  /** Animals were placed before this land's trees and houses existed: move any that are inside one. */
  private freeEnemiesIn(id: string) {
    for (const e of [...this.enemyViews.map((v) => v.enemy), ...this.pendingViews]) {
      if ((e.cfg as any).flying || landAt(e.x, e.z) !== id || !overlaps(e.x, e.z, 0.5)) continue;
      const [x, z] = freeSpot(e.x, e.z, 0.5);
      e.x = x; e.z = z; e.homeX = x; e.homeZ = z;
    }
  }
  private stepLazyLands() {
    this.ensureLand(this.landId); this.ensureGateKeepers(this.landId);
    // after the first few seconds, quietly build the neighbours of the current land, one at a time
    const now = performance.now();
    if (now > this.lazyNext) {
      const row = 'HIJKLMNOQRSTUVWXY'.split('');
      const at = row.indexOf(this.landId);
      const old: Record<string, string[]> = { A: ['B', 'C'], C: ['A', 'Z'], B: ['D'], D: ['E'], E: ['F'], F: ['G'], Z: ['C'], G: ['F'], P: ['E'] };
      const cand = at < 0 ? (old[this.landId] ?? []) : [row[at + 1], row[at - 1]];
      const near = cand.filter((x) => x && !this.lazyLands.has(x));
      if (near.length) { this.ensureLand(near[0]); this.lazyNext = now + 4000; } else this.lazyNext = now + 1000;
    }
    this.lazyLands.forEach((l, id) => { if ('CZBDEFGP'.includes(id)) return; l.group.visible = this.landId === id; if (l.group.visible) l.update(this.time); });
  }

  startIntro() {
    this.menus.fadeFromBlack();
    window.setTimeout(() => {
      const teacher = this.npcs.find((n) => n.id === this.introGiver)!;
      if (this.introPending && !this.paused) this.talk(teacher);
    }, 1600);
  }

  // ---------- saving ----------
  serialize(): SaveData {
    this.rememberSpot();
    const aba = this.npcs.find((n) => n.id === 'aba')!;
    const h = this.hero;
    return {
      landSpots: { ...this.landSpots },
      version: 1, savedAt: Date.now(), startLetter: this.equipment.slots.belly!, land: landAt(this.hero.x, this.hero.z),
      owned: [...this.equipment.owned], slots: { ...this.equipment.slots },
      weapons: { owned: [...this.weapons.owned], held: this.weapons.held }, factories: [...this.factories.rebooted],
      coins: this.coins, parts: { ...this.parts }, gear: [...this.gear], gearOff: [...this.gearOff], look: { ...this.visual.look, owned: [...this.visual.look.owned] },
      quest: { ...this.quest.state }, questCompleted: this.quest.completed,
      questC: { ...this.questC.state }, questCCompleted: this.questC.completed,
      questZ: { ...this.questZ.state, factories: [...this.questZ.state.factories] }, questZCompleted: this.questZ.completed,
      questB: { ...this.questB.state, bars: [...this.questB.state.bars] }, questBCompleted: this.questB.completed,
      questD: { ...this.questD.state, runes: [...this.questD.state.runes] }, questDCompleted: this.questD.completed,
      questE: { ...this.questE.state, sailors: [...this.questE.state.sailors] }, questECompleted: this.questE.completed,
      questF: { ...this.questF.state, horses: [...this.questF.state.horses] }, questFCompleted: this.questF.completed,
      questG: { ...this.questG.state, cannons: [...this.questG.state.cannons] }, questGCompleted: this.questG.completed,
      sideQuests: Object.fromEntries(Object.entries(this.side).map(([id, q]) => [id, { ...q.state, visited: [...q.state.visited] }])),
      ship: { ...this.shipUp }, shipLook: { ...this.shipLook, owned: [...this.shipLook.owned] }, rides: { horse: { ...this.rides.horse }, tank: { ...this.rides.tank }, owned: [...this.rides.owned] },
      hero: { x: this.sailingShip ? this.shoreSpot.x : h.x, z: this.sailingShip ? this.shoreSpot.z : h.z, hp: h.hp },
      aba: { x: aba.x, z: aba.z },
      defeated: this.defaultEnemies.map((e, i) => ({ e, i })).filter(({ e }) => e.dead).map(({ e, i }) => ({ i, respawnIn: Math.max(0, e.respawnTimer) })),
      tutorialDone: this.tutorialDone || this.tutorial.complete, muted: this.sounds.muted, playTime: this.playTime, defeats: this.defeats,
    };
  }

  saveGame(): boolean {
    this.lastSaveOk = writeSave(this.serialize());
    this.autosaveT = 0;
    return this.lastSaveOk;
  }

  applySave(s: SaveData) {
    this.landSpots = { ...(s.landSpots ?? {}) };
    for (const l of s.owned) this.equipment.give(l);
    for (const slot of SLOTS) {
      if (slot === 'belly') continue;
      const l = s.slots[slot];
      if (l) { this.equipment.give(l); this.equipment.slots[slot] = l; }
    }
    this.visual.look = cleanLook(s.look);
    this.visual.rebuild();
    for (const id of s.weapons.owned) if ((WEAPON_IDS as string[]).includes(id)) this.weapons.give(id as WeaponId);
    this.weapons.hold(s.weapons.held as WeaponId);
    this.refreshWeaponMesh();
    this.inventory.render();
    this.coins = s.coins; this.parts = { ...s.parts };
    if (s.ship) this.shipUp = { ...s.ship };
    if (s.shipLook) this.shipLook = { ...s.shipLook, owned: [...s.shipLook.owned] };
    if (s.rides) { this.rides = { horse: { ...s.rides.horse }, tank: { ...s.rides.tank }, owned: [...s.rides.owned] }; this.rideMesh = undefined; this.tankKey = ''; }
    this.gear = new Set(s.gear.filter((g) => g in GEAR));
    this.gearOff = new Set((s.gearOff ?? []).filter((g) => g in GEAR));
    this.refreshArmor();
    Object.assign(this.quest.state, s.quest);
    this.quest.completed = s.questCompleted;
    Object.assign(this.questC.state, s.questC);
    this.questC.completed = s.questCCompleted;
    if (s.questZ) Object.assign(this.questZ.state, s.questZ);
    this.questZ.completed = !!s.questZCompleted;
    if (s.questB) Object.assign(this.questB.state, s.questB);
    this.questB.completed = !!s.questBCompleted;
    if (s.questD) Object.assign(this.questD.state, s.questD);
    this.questD.completed = !!s.questDCompleted;
    if (s.questE) Object.assign(this.questE.state, s.questE);
    this.questE.completed = !!s.questECompleted;
    if (s.questF) Object.assign(this.questF.state, s.questF);
    this.questF.completed = !!s.questFCompleted;
    if (s.questG) Object.assign(this.questG.state, s.questG);
    this.questG.completed = !!s.questGCompleted;
    for (const [id, st] of Object.entries(s.sideQuests ?? {})) if (this.side[id]) this.side[id].state = { ...freshSide(), ...st };
    if (s.quest.step === 5 && !s.quest.trexDead) { this.spawnTrex(); }
    this.land.setFireLit(s.quest.fireLit);
    this.hero.teleport(s.hero.x, s.hero.z);
    this.hero.hp = s.hero.hp > 0 ? Math.min(s.hero.hp, this.hero.maxHp) : this.hero.maxHp;
    const aba = this.npcs.find((n) => n.id === 'aba')!;
    aba.x = s.aba.x; aba.z = s.aba.z;
    for (const d of s.defeated) {
      const e = this.defaultEnemies[d.i];
      if (e) { e.hp = 0; e.dead = true; e.deathHandled = true; e.respawnTimer = d.respawnIn; }
    }
    this.factories.load(s.factories);
    this.factories.rebooted.forEach((done, i) => { if (done) this.applyFactory(i); });
    this.playTime = s.playTime; this.defeats = s.defeats;
  }

  // ---------- talking and shopping ----------
  talk(npc: Npc) {
    const d = npc.dialogueFor(npc.land === 'Z' ? this.questStepZ : npc.land === 'B' ? this.questStepB : npc.land === 'D' ? this.questStepD : npc.land === 'E' ? this.questStepE : npc.land === 'G' ? this.questStepG : npc.land === 'F' ? this.questStepF : npc.land === 'C' ? this.questStepC : this.questStep);
    let lines = this.quest.dialogue(npc.id) ?? this.questC.dialogue(npc.id) ?? this.questZ.dialogue(npc.id) ?? this.questB.dialogue(npc.id) ?? this.questD.dialogue(npc.id) ?? this.questE.dialogue(npc.id) ?? this.questF.dialogue(npc.id) ?? this.questG.dialogue(npc.id) ?? Object.values(this.side).map((q) => q.dialogue(npc.id)).find((l) => l) ?? d.lines; // the quest may have something special to say
    if (npc.id === this.introGiver && this.introPending) {
      this.introPending = false;
      lines = [npc.id === 'cornelius' ? 'Wake up, little letter! You fell asleep in the forum.' : npc.id === 'zack' ? 'Wake up, little letter! You fell asleep on the plaza.' : npc.id === 'brokk' ? 'Wake up, little letter! You fell asleep by the stone circle.' : npc.id === 'dunstan' ? 'Wake up, little letter! You fell asleep by the well.' : npc.id === 'esteban' ? 'Wake up, little letter! You fell asleep on the quay.' : npc.id === 'finn' ? 'Wake up, little letter! You fell asleep on the station bench.' : npc.id === 'gizmo' ? 'Wake up, little letter! You fell asleep on the cobblestones by the balloon.' : 'Wake up, little letter! You fell asleep by the campfire.', ...lines];
    }
    this.talkingTo = npc;
    const choices = d.shop ? [{ label: 'Shop', id: 'shop' }, { label: 'Bye', id: 'close' }] : [];
    this.dialogue.start(npc.name, lines, choices, (id) => {
      this.dialogue.close();
      if (id === 'shop') { this.shopUi.use(npc.id === 'cassia' ? this.shopC : npc.id === 'zara' ? this.shopZ : npc.id === 'brea' ? this.shopB : npc.id === 'dara' ? this.shopD : npc.id === 'eva' ? this.shopE : npc.id === 'gwen' ? this.shopG : npc.id === 'fiona' ? this.shopF : (npc.id === 'erik' || npc.id === 'edda' || npc.id === 'egon') ? this.shopI : npc.id === 'ike' ? this.shopWW : npc.id === 'jun' ? this.shopJ : npc.id === 'yuki' ? this.shopY : npc.id === 'xavi' ? this.shopX : npc.id === 'wren' ? this.shopW : npc.id === 'vida' ? this.shopV : npc.id === 'uma' ? this.shopU : npc.id === 'tara' ? this.shopT : npc.id === 'saba' ? this.shopS : npc.id === 'rita' ? this.shopR : npc.id === 'qalima' ? this.shopQ : npc.id === 'olga' ? this.shopO : npc.id === 'nina' ? this.shopN : npc.id === 'mia' ? this.shopM : npc.id === 'lani' ? this.shopL : npc.id === 'kira' ? this.shopK : npc.id === 'hana' ? this.shopH : this.shop); this.shopUi.setOpen(true); }
      else this.endTalk(true);
    });
    this.events.emit('talked', { id: npc.id });
  }
  /** `finished` = the person said everything (not just closed with Esc). Promises of the quest are kept only then. */
  private endTalk(finished: boolean) {
    const n = this.talkingTo; this.talkingTo = null;
    if (!n) return;
    this.events.emit('talkEnded', { id: n.id });
    if (finished) this.events.emit('talkFinished', { id: n.id });
  }
  closeShop() { this.shopUi.setOpen(false); this.endTalk(true); }

  /** Nobody walks through anybody: people and driving cars push the hero out, and animals and robots are pushed out of the hero. */
  private separateBodies() {
    const h = this.hero;
    let moved = false;
    const push = (bx: number, bz: number, r: number) => {
      let dx = h.x - bx, dz = h.z - bz, d = Math.hypot(dx, dz);
      const min = r + 0.5;
      if (d >= min) return;
      if (d < 1e-3) { dx = 1; dz = 0; d = 1; }
      h.x = bx + (dx / d) * min; h.z = bz + (dz / d) * min; moved = true;
    };
    for (const n of this.npcs) if (Math.abs(n.x - h.x) < 3 && Math.abs(n.z - h.z) < 3) push(n.x, n.z, 0.75);
    if (this.landId === 'Z') for (const c of this.landZ.carCircles()) if (Math.abs(c.x - h.x) < 4 && Math.abs(c.z - h.z) < 4) push(c.x, c.z, c.r);
    if (moved) { [h.x, h.z] = pushOut(h.x, h.z); [h.x, h.z] = clampToWorld(h.x, h.z); }
    for (const e of this.enemies) {
      if (e.dead || e.flyY > 1.2) continue;
      const dx = e.x - h.x, dz = e.z - h.z, d = Math.hypot(dx, dz);
      const min = (BODY_RADIUS[e.type] ?? 0.6) + 0.5;
      if (d >= min || d > 6) continue;
      const k = d < 1e-3 ? 0 : 1 / d;
      e.x = h.x + (d < 1e-3 ? min : dx * k * min); e.z = h.z + (d < 1e-3 ? 0 : dz * k * min);
    }
  }

  /** The E key. */
  interact() {
    if (this.shopUi.open) return;
    if (this.dialogue.open) { if (!this.dialogue.advance()) this.endTalk(true); return; }
    if (this.inventory.open) return;
    if (this.quest.canLightFire() && Math.hypot(this.hero.x - CAMPFIRE.x, this.hero.z - CAMPFIRE.z) <= FIRE_RADIUS) { this.quest.lightFire(); return; }
    const n = nearestTalkable(this.npcs, this.hero.x, this.hero.z);
    if (n) { this.talk(n); return; }
    const fb = this.nearFactoryButton();
    if (fb >= 0) { this.pressFactoryButton(fb); return; }
    const tb = this.nearTrainButton();
    if (tb >= 0) { this.pressTrainButton(tb); return; }
    if (this.nearGate()) {
      if (Math.hypot(this.hero.x - GATE_A_WEST.x, this.hero.z - GATE_A_WEST.z) <= GATE_READ_RADIUS) { this.hud.toast(this.gateWestOpen ? 'The gate is open: walk through to the Land of B!' : this.landBEnabled ? 'A sealed stone gate. Win the letter A to open the way to the Land of B.' : 'A sealed stone gate. The sign says: "More lands soon!"'); this.sfx('click'); return; }
      this.hud.toast(this.gateOpen ? 'The gate is open: walk through to the Land of C!' : this.landCEnabled ? 'A sealed stone gate. Win the letter A to open the way to the Land of C. More lands soon!' : 'A sealed stone gate. The sign says: "More lands soon!"');
      this.sfx('click');
    }
  }

  /** Which factory button is within reach (or -1). Only in the Land of Z. */
  nearFactoryButton(): number {
    if (this.landId !== 'Z') return -1;
    for (let i = 0; i < 3; i++) { const b = factoryButton(i); if (Math.hypot(this.hero.x - b.x, this.hero.z - b.z) <= BUTTON_RADIUS) return i; }
    return -1;
  }
  /** The guard robot of factory `i` (the guards are the last three default enemies). */
  private guardOf(i: number): Enemy | undefined { return this.defaultEnemies.filter((e) => e.type === 'guardrobot')[i]; }
  /** E at a big red button: reboot the factory if its guard robot is beaten. */
  pressFactoryButton(i: number) {
    const g = this.guardOf(i);
    const r = this.factories.press(i, !g || g.dead);
    if (r === 'ok') { this.applyFactory(i); this.hud.toast(`Factory ${i + 1} rebooted! The robots there calm down.`); this.sfx('quest'); this.questZ.onFactoryRebooted(this.factories.rebooted); this.events.emit('factoryRebooted', { i, count: this.factories.count }); this.saveGame(); }
    else if (r === 'guard') { this.hud.toast('The guard robot is in the way! Beat it first.'); this.sfx('nope'); }
    else if (r === 'done') { this.hud.toast(`Factory ${i + 1} is already running smoothly.`); this.sfx('click'); }
    else { this.hud.toast(this.questZ.step >= 4 ? 'The factory is already rebooted.' : 'The button does nothing yet. Talk to Mayor Zed first.'); this.sfx('nope'); }
  }
  /** The red buttons work only while the quest is at its factory step. */
  private updateFactoryLock() { this.factories.unlocked = this.questZ.buttonsWork; }
  private applyAllFactories() { this.factories.rebooted.forEach((done, i) => { if (done) this.applyFactory(i); }); }
  /** Shows a rebooted factory: green button, no more smoke, and its guard robot stays away. */
  private applyFactory(i: number) {
    this.landZ.setFactoryRebooted(i, true);
    const g = this.guardOf(i); if (g) g.respawns = false;
  }

  private nearGate() { return Math.hypot(this.hero.x - GATE.x, this.hero.z - GATE.z) <= GATE_READ_RADIUS || (this.landId === 'A' && Math.hypot(this.hero.x - GATE_A_WEST.x, this.hero.z - GATE_A_WEST.z) <= GATE_READ_RADIUS); }

  /** Escape: close whatever is open. */
  cancel() {
    if (this.shopUi.open) this.closeShop();
    else if (this.dialogue.open) { this.dialogue.close(); this.endTalk(false); }
    else if (this.inventory.open) this.inventory.setOpen(false);
    else if (this.menus.pauseOpen) this.closePause(true);
    else this.openPause();
  }

  // ---------- equipment and weapons ----------
  equip(slot: Slot, letter: string) {
    const ok = this.equipment.equip(slot, letter);
    if (ok) { this.visual.rebuild(); this.inventory.render(); this.saveGame(); }
    return ok;
  }
  unequip(slot: Slot) {
    const ok = this.equipment.unequip(slot);
    if (ok) { this.visual.rebuild(); this.inventory.render(); this.saveGame(); }
    return ok;
  }
  /** The name typed on the title screen: shown over the head and online. The special name "ggooaatt" starts with everything. */
  setPlayerName(name: string) {
    const n = name.trim().slice(0, 12); if (!n) return;
    this.visual.look.name = n; this.visual.rebuild();
    if (n.toLowerCase() === 'ggooaatt') this.giveEverything();
  }
  /** Every letter, 1,000,000 Lettercoin, every weapon, all gear, every animal part, a full ship. */
  giveEverything() {
    for (const l of Object.keys(lettersData)) this.equipment.give(l);
    for (const w of WEAPON_IDS) this.weapons.give(w);
    for (const k of Object.keys(GEAR)) this.gear.add(k);
    this.coins = Math.max(this.coins, 1_000_000);
    for (const p of Object.keys(SELL_PRICES)) this.parts[p] = Math.max(this.parts[p] ?? 0, 99);
    this.shipUp = { hull: 3, guns: 3, sails: 3, crew: 6 };
    this.refreshArmor(); this.inventory.render(); this.saveGame();
    this.hud.toast('Welcome back, ggooaatt! You have everything.');
  }
  giveLetter(letter: string) { this.equipment.give(letter); this.inventory.render(); }

  giveWeapon(id: WeaponId) { this.weapons.give(id); this.inventory.render(); }
  holdWeapon(id: WeaponId) {
    const ok = this.weapons.hold(id);
    if (ok) { this.refreshWeaponMesh(); this.inventory.render(); this.saveGame(); }
    return ok;
  }
  refreshWeaponMesh() {
    if (this.weaponMesh) this.weaponPivot.remove(this.weaponMesh);
    this.weaponMesh = buildWeapon(this.weapons.held);
    this.weaponPivot.add(this.weaponMesh);
  }

  giveCoins(n: number) { this.coins += n; }

  /** The big Roman shield takes a quarter off every hit. */
  refreshArmor() {
    const worn = this.worn();
    this.hero.armor = damageTakenFactor(worn) * (this.driving ? 0.5 : 1);
    this.hero.jumpScale = (worn.has('spring_boots') ? 1.4 : 1);
    // show what you wear
    const g = this.armorGroup; g.clear();
    const mat = (c: number) => new THREE.MeshToonMaterial({ color: c });
    const roman = () => {                                               // the big Roman shield: a red rectangle with a gold boss and gold edge
      const s = new THREE.Group();
      s.add(new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.5, 1.0), mat(0xb02a2a)));
      const edge = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.6, 1.1), mat(0xe2b23a)); edge.scale.set(0.8, 1, 1); s.add(edge);
      s.add(new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.5, 1.0), mat(0xb02a2a)));
      const boss = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), mat(0xffd23a)); boss.position.x = -0.12; s.add(boss);
      return s;
    };
    const bronze = () => {                                              // the bronze shield: a round disc with rings and a boss
      const s = new THREE.Group();
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.12, 20).rotateZ(Math.PI / 2), mat(0xd9992f)); s.add(disc);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.04, 6, 20).rotateY(Math.PI / 2), mat(0x8a5a1c)); ring.position.x = -0.07; s.add(ring);
      const boss = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), mat(0xf2c25a)); boss.position.x = -0.1; s.add(boss);
      return s;
    };
    const hasRoman = worn.has('shield'), hasBronze = worn.has('bronze_shield');
    const arm = hasRoman ? roman() : hasBronze ? bronze() : null;
    if (arm) {
      arm.userData.piece = true; arm.position.set(0.85, 1.2, 0.35); arm.rotation.y = 0; arm.scale.setScalar(0.95); g.add(arm);
      const white = mat(0xffffff);                                      // an arm and a glove hold the shield
      const a = new THREE.Vector3(0.4, 1.05, 0.1), b = new THREE.Vector3(0.78, 1.2, 0.35), d = new THREE.Vector3().subVectors(b, a);
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, d.length(), 7), white); tube.position.copy(a).addScaledVector(d, 0.5); tube.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()); g.add(tube);
      const glove = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), white); glove.position.copy(b); g.add(glove);
    }
    if (hasRoman && hasBronze) { const back = bronze(); back.userData.piece = true; back.scale.setScalar(0.8); back.rotation.y = Math.PI / 2; back.position.set(0, 1.3, -0.55); g.add(back); }
    // the bought armour is cut to the shape of the belly letter (see outfits.ts)
    const belly = this.equipment.slots.belly;
    if (belly) for (const id of ['knight_armor', 'explorer_coat', 'vest', 'cowboy_poncho']) {
      if (!worn.has(id)) continue;
      const gr = buildHeroGear(this.font, belly, id); gr.userData.piece = true; g.add(gr);
    }
  }

  /** The runaway horses trot away when you come close (but never far from home, so you can corner them). */
  private stepHorses(dt: number) {
    const h = this.hero;
    this.horsePos.forEach((p, i) => {
      const m = this.horseMeshes[i] as any;
      if (!m?.visible) return;
      const home = PLACES_F.horses[i], dx = p.x - h.x, dz = p.z - h.z, d = Math.hypot(dx, dz);
      let sp = 0;
      if (d < 16) {
        const ex = dx / (d || 1), ez = dz / (d || 1), mx = ex + (home.x - p.x) * 0.012, mz = ez + (home.z - p.z) * 0.012, ml = Math.hypot(mx, mz) || 1;
        const nx = p.x + (mx / ml) * 5.2 * dt, nz = p.z + (mz / ml) * 5.2 * dt;
        if (Math.hypot(nx - home.x, nz - home.z) < 26) { p.x = nx; p.z = nz; sp = 1; p.yaw = Math.atan2(mx, mz); }
        else sp = 0.15;                                   // cornered: it stops and snorts, you can catch it
      }
      m.gallop(this.time + i, sp);
    });
    if (this.riding) {
      if (!this.gear.has('horse') || this.race?.active) { this.toggleRide(false); return; }
      const mv = this.hero.moving;
      this.rideMesh?.gallop(this.time, mv ? 1 : 0);
      this.rideBob = mv ? Math.abs(Math.sin(this.time * 10)) * 0.14 : 0;
      this.dustT -= dt;
      if (mv && this.dustT <= 0) { this.dustT = 0.11; const fx = Math.sin(this.hero.yaw), fz = Math.cos(this.hero.yaw); this.effects.dust(this.hero.x + fx * 1.4, this.hero.z + fz * 1.4, this.landId === 'F' ? 0xd8b98a : this.landId === 'Z' ? 0xb0b4ba : 0xc9d6a8); }
      if (this.rearT > 0) { this.rearT -= dt; if (this.rideMesh) this.rideMesh.rotation.x = -0.55 * Math.sin(Math.min(1, (0.7 - this.rearT) / 0.7) * Math.PI); }
      else if (this.rideMesh) this.rideMesh.rotation.x = 0;
    } else this.rideBob = 0;
    this.stepTank(dt);
    this.stepSailing(dt);
    this.stepPirates(dt);
  }
  /** Builds your horse in the colour you chose in the dressing room. */
  makeHorse() {
    if (this.rideMesh) this.scene.remove(this.rideMesh);
    const c = HORSE_COATS[this.visual.look.horse] ?? HORSE_COATS.brown;
    const hl = this.rides.horse, mane = HORSE_OPTIONS.mane[hl.mane].color || c.mane;
    this.rideMesh = buildHorse(c.coat, mane, { blanket: HORSE_OPTIONS.blanket[hl.blanket].color, saddle: HORSE_OPTIONS.saddle[hl.saddle].color, charm: hl.charm }); this.rideMesh.scale.setScalar(0.85); this.rideMesh.rotation.order = 'YXZ'; this.rideMesh.visible = this.riding; this.scene.add(this.rideMesh);
  }
  /** Key H: get off the ship or the horse, or get on the ship (by the sea) or the horse. */
  pressH() {
    if (this.driving) { this.toggleTank(false); return; }
    if (this.sailingShip) { this.disembark(); return; }
    if (this.riding) { this.toggleRide(false); return; }
    if ((this.landId === 'E' || this.landId === 'P') && this.gear.has('ship') && this.board()) return;
    this.toggleRide();
  }
  /** Step onto your ship from the shore. */
  board(): boolean {
    const h = this.hero;
    let best: { x: number; z: number; d: number } | null = null;
    for (let a = 0; a < 16; a++) for (const r of [5, 8, 12, 16, 22, 28]) {
      const x = h.x + Math.cos(a * Math.PI / 8) * r, z = h.z + Math.sin(a * Math.PI / 8) * r;
      if (heightAt(x, z) < SEA_LEVEL_E - 0.3 && (!best || r < best.d)) best = { x, z, d: r };
    }
    if (!best) { this.hud.toast('Stand close to the sea to sail out.'); return false; }
    this.shoreSpot = { x: h.x, z: h.z };
    this.riding = false; if (this.rideMesh) this.rideMesh.visible = false;
    sailing.on = true; this.sailingShip = true;
    h.teleport(best.x, best.z); h.y = standHeight(best.x, best.z);
    h.speedMul = sailSpeed(this.shipUp.sails);
    this.refreshHeroShip(); this.shipMesh!.visible = true;
    this.hud.toast('Anchors up! Press H near the shore to step off.'); this.sfx('horn');
    return true;
  }
  disembark(force = false) {
    const h = this.hero;
    let best: { x: number; z: number; d: number } | null = null;
    if (!force) for (let a = 0; a < 16; a++) for (const r of [3, 5, 8, 12, 18, 26]) {
      const x = h.x + Math.cos(a * Math.PI / 8) * r, z = h.z + Math.sin(a * Math.PI / 8) * r;
      if (heightAt(x, z) > 0.4 && (!best || r < best.d)) best = { x, z, d: r };
    }
    if (!best && !force) { this.hud.toast('Sail closer to the shore to step off.'); return; }
    sailing.on = false; this.sailingShip = false; this.hero.speedMul = 1;
    if (this.shipMesh) this.shipMesh.visible = false;
    if (best) h.teleport(best.x, best.z);
  }
  private shootBall(x: number, z: number, dx: number, dz: number, friendly: boolean, damage: number, team: 'hero' | 'pirate' | 'guard' = friendly ? 'hero' : 'pirate', atHero = true) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(friendly ? 0.6 : 0.9, 8, 6), new THREE.MeshBasicMaterial({ color: friendly ? 0xffe27a : team === 'guard' ? 0x66aaff : 0x222228 }));
    mesh.position.set(x, SEA_LEVEL_E + 2.4, z); this.scene.add(mesh);
    this.balls.push({ b: { x, z, dx, dz, speed: BALL_SPEED * (friendly ? 1.5 : 1), damage, friendly, travelled: 0, done: false, team, hitsHero: team === 'guard' ? atHero : true }, mesh });
    this.sfx('stomp');
  }
  /** Where a crewmate (or a cannon) of your ship stands in the world. */
  private deckPoint(lx: number, lz: number) {
    const ry = this.hero.yaw + Math.PI / 2, s = shipScale(this.shipUp.hull), c = Math.cos(ry), sn = Math.sin(ry);
    return { x: this.hero.x + (lx * c + lz * sn) * s, z: this.hero.z + (-lx * sn + lz * c) * s };
  }
  /** Your ship fires cannonballs where you look (attack key while sailing). */
  private fireHeroCannon(): boolean {
    if (this.cannonCd > 0) return true;
    this.cannonCd = gunCooldown(this.shipUp.guns);
    const dx = -Math.sin(this.rig.yaw), dz = -Math.cos(this.rig.yaw), n = 1 + (this.shipUp.guns >= 2 ? 1 : 0) + (this.shipUp.guns >= 3 ? 1 : 0);
    this.hero.yaw = this.rig.yaw;
    for (let k = 0; k < n; k++) { const a = Math.atan2(dz, dx) + (k - (n - 1) / 2) * 0.12; this.shootBall(this.hero.x + dx * 4 * shipScale(this.shipUp.hull) * 1.5, this.hero.z + dz * 4 * shipScale(this.shipUp.hull) * 1.5, Math.cos(a), Math.sin(a), true, gunDamage(this.shipUp.guns)); }
    this.hero.combatTimer = 0; this.events.emit('attacked', {});
    return true;
  }
  /** A hit on your ship: the stronger hull lets less through. */
  private hurtAtSea(n: number) { this.hero.takeDamage(Math.max(1, Math.round(n * hullFactor(this.shipUp.hull)))); }
  /** The letter P's power at sea: both sides of your ship hit every pirate ship and sea monster in the two cones. */
  private seaBroadside(e: { x: number; z: number; dx: number; dz: number; range: number; halfAngle: number; damage: number }) {
    for (const side of [-1, 1]) {
      const dx = -e.dz * side, dz = e.dx * side;
      for (const t of this.seaTargets()) {
        if (t.dead) continue;
        const tx = t.x - e.x, tz = t.z - e.z, d = Math.hypot(tx, tz) - t.radius;
        if (d > e.range * 2.2 || d < -t.radius) continue;
        if (Math.acos(Math.min(1, Math.max(-1, (tx * dx + tz * dz) / (Math.hypot(tx, tz) || 1)))) > e.halfAngle + t.radius / Math.max(10, Math.hypot(tx, tz))) continue;
        t.hurt(e.damage * 3, true); this.effects.damageNumber(t.x, 8, t.z, String(e.damage * 3), '#ffe27a'); this.effects.poof(t.x, SEA_LEVEL_E + 1.5, t.z);
      }
    }
  }
  private seaTargets(): SeaTarget[] { return [...this.pirateShips, ...this.seaMonsters]; }
  /** Pirate ships and sea monsters (the sea of the Land of E, the long voyage, the waters of the Land of P). */
  private stepPirates(dt: number) {
    this.cannonCd -= dt;
    if (this.landId !== 'E' && this.landId !== 'P') return;
    if (!this.pirateShips.length) {
      const plan = fleetPlan();
      plan.ships.forEach((p, i) => { this.pirateShips.push(new PirateShip(p.kind, p.route, i)); this.shipViews.push(null); });
      plan.monsters.forEach((m, i) => { this.seaMonsters.push(new SeaMonster(m.kind, m.home, i)); this.monsterViews.push(null); });
    }
    const h = this.hero;
    const hh = { x: h.x, z: h.z, hp: h.hp, sailing: this.sailingShip };
    this.pirateShips.forEach((sh, i) => {
      const d = Math.hypot(sh.x - h.x, sh.z - h.z);
      if (d < SLEEP_DISTANCE) {
        let foe: SeaTarget | null = null, fd = Infinity;                                  // pirates fight guards, guards fight pirates
        for (const o of this.pirateShips) if (o !== sh && !o.dead && o.guard !== sh.guard) { const dd = Math.hypot(o.x - sh.x, o.z - sh.z); if (dd < fd) { foe = o; fd = dd; } }
        sh.update(dt, hh, (x, z, dx, dz, dmg, atHero) => this.shootBall(x, z, dx, dz, false, dmg, sh.guard ? 'guard' : 'pirate', atHero), foe);
      }
      let v = this.shipViews[i];
      if (!v && d < (this.sailingShip ? 780 : 480)) { v = buildPirateShip(sh.kind, sh.info.hull, sh.info.scale, sh.guard); this.scene.add(v); this.shipViews[i] = v; }
      if (!v) return;
      v.visible = d < (this.sailingShip ? 820 : 500) && (!sh.dead || sh.sinkT < 3);
      const sink = sh.dead ? Math.min(1, sh.sinkT / 3) : 0;
      v.position.set(sh.x, SEA_LEVEL_E - 0.3 - sink * 8 + Math.sin(this.time * 1.3 + i) * 0.12, sh.z);
      v.rotation.set(Math.sin(this.time * 1.1 + i) * 0.03 + sink * 0.4, sh.yaw + Math.PI / 2, Math.sin(this.time * 1.5 + i) * 0.03);
      if (sh.dead && !sh.paid) { if (sh.guard || !sh.byHero) { sh.paid = true; this.effects.poof(sh.x, SEA_LEVEL_E + 2, sh.z); if (sh.guard && sh.angry > 0) this.hud.toast('You sank a guard ship! The guards are angry.'); } else this.seaKill(sh, 'pirateship'); }
    });
    this.seaMonsters.forEach((m, i) => {
      const d = Math.hypot(m.x - h.x, m.z - h.z);
      if (d < SLEEP_DISTANCE) m.update(dt, hh, (mm) => { this.hurtAtSea(scaledDamage(mm.info.damage)); this.effects.damageNumber(h.x, 6, h.z, ({ kraken: 'SLAM!', jellyfish: 'ZAP!', crab: 'SNIP!', shark: 'CHOMP!', leviathan: 'CRUSH!', serpent: 'CHOMP!' } as Record<string, string>)[mm.kind] ?? 'CHOMP!', '#ff6a50'); this.sfx('stomp'); });
      let v = this.monsterViews[i];
      if (!v && d < 600) { v = buildMonster(m.kind); this.scene.add(v.group); this.monsterViews[i] = v; }
      if (!v) return;
      v.group.visible = d < 640 && (!m.dead || m.sinkT < 3);
      const sink = m.dead ? Math.min(1, m.sinkT / 3) : 0;
      v.group.position.set(m.x, SEA_LEVEL_E - sink * 14, m.z); v.group.rotation.y = m.yaw - Math.PI / 2;
      v.animate(this.time + i * 3, m.windup, m.hitFlash);
      if (m.dead && !m.paid) this.seaKill(m, 'seamonster');
    });
    // the crew of your ship shoots all by itself
    if (this.sailingShip && this.shipUp.crew > 0) {
      while (this.crewCd.length < this.shipUp.crew) this.crewCd.push(1 + this.crewCd.length * 0.5);
      const spots = crewSpots(this.shipUp.crew);
      this.crewCd.forEach((cd, i) => {
        if (i >= spots.length) return;
        this.crewCd[i] = cd - dt; if (this.crewCd[i] > 0) return;
        let best: SeaTarget | null = null, bd = CREW_RANGE;
        for (const t of this.seaTargets()) { if (t.dead || (t instanceof PirateShip && t.guard && t.angry <= 0)) continue; const d = Math.hypot(t.x - h.x, t.z - h.z) - t.radius; if (d < bd) { best = t; bd = d; } }
        if (!best) { this.crewCd[i] = 0.5; return; }
        const p = this.deckPoint(spots[i].x, spots[i].z), dx = best.x - p.x, dz = best.z - p.z, dd = Math.hypot(dx, dz) || 1;
        this.shootBall(p.x, p.z, dx / dd, dz / dd, true, crewDamage(this.shipUp.guns));
        this.crewCd[i] = CREW_COOLDOWN * (0.85 + (i % 3) * 0.12);
      });
    }
    const target = { x: h.x, z: h.z, hp: h.hp, radius: 3 + shipScale(this.shipUp.hull) * 4, takeDamage: (n: number) => this.hurtAtSea(n) };
    for (const o of this.balls) {
      stepBall(o.b, dt, target, this.seaTargets(), (t) => { this.effects.damageNumber(t.x, 8, t.z, String(Math.round(o.b.damage)), '#ffe27a'); this.effects.poof(o.b.x, SEA_LEVEL_E + 1.5, o.b.z); });
      o.mesh.position.set(o.b.x, SEA_LEVEL_E + 2.4, o.b.z);
    }
    this.balls = this.balls.filter((o) => { if (o.b.done) { this.scene.remove(o.mesh); return false; } return true; });
  }
  /** A pirate ship or a sea monster went down: coins, a message, and the quests hear about it. */
  private seaKill(t: PirateShip | SeaMonster, type: 'pirateship' | 'seamonster') {
    t.paid = true;
    const coins = t.info.coins;
    this.effects.poof(t.x, SEA_LEVEL_E + 2, t.z); this.coins += coins;
    this.effects.damageNumber(t.x, 9, t.z, `${t.info.name} down! +${coins}`, '#f5b81b');
    this.hud.toast(`You beat a ${t.info.name.toLowerCase()}! +${coins} coins`); this.sfx('coin');
    this.events.emit('enemyKilled', { type, id: -1 });
  }
  /** Make your ship picture match the upgrades (hull, cannons, crew). */
  private refreshHeroShip() {
    const L = this.shipLook, key = `${this.shipUp.hull}.${this.shipUp.guns}.${this.shipUp.crew}.${L.paint}.${L.sail}.${L.flag}.${L.figure}`;
    if (this.shipMesh && key === this.heroShipKey) return;
    const was = this.shipMesh?.visible ?? false;
    if (this.shipMesh) this.scene.remove(this.shipMesh);
    this.shipMesh = buildHeroShip(this.shipUp.hull, this.shipUp.guns, this.shipUp.crew, this.shipLook); this.shipMesh.visible = was; this.heroShipKey = key; this.scene.add(this.shipMesh);
  }
  private stepSailing(dt: number) {
    if (this.sailingShip !== this.musicSailing) { this.musicSailing = this.sailingShip; this.applyLandLook(this.landId); }   // sailing music
    if (!this.sailingShip) return;
    const h = this.hero;
    const here = landAt(h.x, h.z);
    if ((here !== 'E' && here !== 'P') || heightAt(h.x, h.z) >= 0 || h.hp <= 0) { sailing.on = false; this.sailingShip = false; h.speedMul = 1; if (this.shipMesh) this.shipMesh.visible = false; return; }   // teleported, ran aground or defeated: the ship is gone
    if (h.moving && Math.floor(this.time * 8) !== Math.floor((this.time - dt) * 8)) this.effects.dust(h.x - Math.sin(h.yaw) * 2.5 * shipScale(this.shipUp.hull) * 2, h.z - Math.cos(h.yaw) * 2.5 * shipScale(this.shipUp.hull) * 2, 0xe8f6ff, SEA_LEVEL_E + 0.2);   // foam behind the ship
  }
  // ---------- your ship: upgrades and crew ----------
  /** The shipyard menu (pause menu, "Your ship"). */
  openShipyard() {
    const render = () => this.menus.showShipyard({
      coins: this.coins, ship: { ...this.shipUp }, hasShip: this.gear.has('ship'),
      buy: (what) => {
        const r = buyUpgrade(this.shipUp, what, this.coins);
        if (r.ok) { this.coins -= r.cost; this.sfx('buy'); this.refreshHeroShip(); if (this.sailingShip) this.hero.speedMul = sailSpeed(this.shipUp.sails); this.saveGame(); }
        else this.sfx('nope');
        render(); return r.ok ? 'Bought!' : (r.why ?? '');
      },
      look: { ...this.shipLook, owned: [...this.shipLook.owned] },
      choose: (kind, idx) => {
        const r = chooseLook(this.shipLook, kind, idx, this.coins);
        if (r.ok) { this.coins -= r.cost; this.sfx(r.cost ? 'buy' : 'click'); this.refreshHeroShip(); this.saveGame(); } else this.sfx('nope');
        render(); return r.ok ? (r.cost ? 'Bought and painted!' : 'Done!') : (r.why ?? '');
      },
      back: () => this.openPause(),
    });
    render();
  }
  // ---------- your own tank ----------
  /** Builds your tank in the paint you chose in the garage. */
  makeTank() {
    const L = this.rides.tank, key = `${L.paint}.${L.stripe}.${L.flag}.${L.gun}.${L.tracks}`;
    if (this.tankMesh && key === this.tankKey) return;
    if (this.tankMesh) this.scene.remove(this.tankMesh);
    this.tankMesh = buildTank(L); this.tankMesh.scale.setScalar(0.9); this.tankMesh.rotation.order = 'YXZ'; this.tankMesh.visible = this.driving; this.scene.add(this.tankMesh); this.tankKey = key;
  }
  /** Key T: climb into your tank or out of it. Faster than a horse, takes half the damage, and fires big shells. */
  toggleTank(on = !this.driving) {
    if (on && !this.gear.has('tank')) { this.hud.toast('You need a tank! Buy one at Ike\'s store in the Land of I.'); return; }
    if (on && (this.sailingShip || this.race?.active)) return;
    if (on && this.riding) this.toggleRide(false);
    this.driving = on;
    if (on) this.makeTank();
    if (this.tankMesh) this.tankMesh.visible = on;
    this.hero.speedMul = on ? 1.5 : 1;
    this.refreshArmor();
    if (on) { this.hud.toast('Rumble! You are in your tank. Click to fire. Press T to climb out.'); this.sfx('stomp'); }
  }
  private stepTank(dt: number) {
    if (this.tankCd > 0) this.tankCd -= dt;
    if (!this.driving) return;
    if (!this.gear.has('tank') || this.sailingShip || this.race?.active || this.hero.hp <= 0) { this.toggleTank(false); return; }
    const mv = this.hero.moving;
    this.tankMesh?.roll(this.time, mv ? 1 : 0);
    this.tankDustT -= dt;
    if (mv && this.tankDustT <= 0) { this.tankDustT = 0.14; this.effects.dust(this.hero.x + Math.sin(this.hero.yaw) * 2.6, this.hero.z + Math.cos(this.hero.yaw) * 2.6, 0xb8aa8a); }
  }
  /** The tank gun: a big shell that hurts everything in a short line ahead. */
  private fireTank(): boolean {
    if (this.tankCd > 0) return true;
    this.tankCd = 1.1;
    const h = this.hero, dx = -Math.sin(this.rig.yaw), dz = -Math.cos(this.rig.yaw);
    h.yaw = this.rig.yaw;
    const reach = 30, long = this.rides.tank.gun === 1 ? 8 : 0, two = this.rides.tank.gun === 3;
    const sx = h.x + dx * 4, sz = h.z + dz * 4;
    this.effects.poof(sx, heightAt(sx, sz) + 2.2, sz); this.sfx('stomp');
    for (const t of this.targets) {
      if (t.dead) continue;
      const tx = t.x - h.x, tz = t.z - h.z, along = tx * dx + tz * dz, side = Math.abs(tx * dz - tz * dx);
      if (along < 0 || along > reach + long || side > 2.6) continue;
      t.takeDamage(two ? 70 : 55); t.knock(h.x, h.z, 3); this.effects.damageNumber(t.x, heightAt(t.x, t.z) + 3, t.z, String(two ? 70 : 55), '#ffe27a'); this.effects.poof(t.x, heightAt(t.x, t.z) + 1.5, t.z);
    }
    h.combatTimer = 0; this.events.emit('attacked', {});
    return true;
  }
  /** The garage (pause menu): dress your horse and your tank. */
  openGarage() {
    const render = () => this.menus.showGarage({
      coins: this.coins, hasHorse: this.gear.has('horse'), hasTank: this.gear.has('tank'),
      look: { horse: { ...this.rides.horse }, tank: { ...this.rides.tank }, owned: [...this.rides.owned] },
      choose: (ride, kind, idx) => {
        const r = chooseRide(this.rides, ride, kind, idx, this.coins);
        if (r.ok) { this.coins -= r.cost; this.sfx(r.cost ? 'buy' : 'click'); if (ride === 'horse') { this.makeHorse(); } else { this.tankKey = ''; if (this.driving) this.makeTank(); } this.saveGame(); } else this.sfx('nope');
        render(); return r.ok ? (r.cost ? 'Bought and fitted!' : 'Done!') : (r.why ?? '');
      },
      back: () => this.openPause(),
    });
    render();
  }
  /** Get on or off your own horse (key H): faster over the ground. */
  toggleRide(on = !this.riding) {
    if (on && !this.gear.has('horse')) { this.hud.toast('You need a horse! Buy one at Fiona\'s store in the Land of F.'); return; }
    this.riding = on;
    if (on && (this.sailingShip || this.driving)) { this.riding = false; return; }
    if (on && !this.rideMesh) this.makeHorse();
    if (this.rideMesh) this.rideMesh.visible = on;
    if (on) this.rearT = 0.7;                                          // the horse rears up when you get on
    this.hero.speedMul = on ? 1.75 : 1;
  }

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

  spawnEnemy(type: EnemyType, x: number, z: number) { return this.addEnemy(new Enemy(type, x, z)).id; }

  private addEnemy<T extends Enemy>(e: T): T {
    if (!((e.cfg as any).flying)) {   // nobody is born inside a tree, a rock or a building
      const [fx, fz] = freeSpot(e.x, e.z, 0.5);
      if (fx !== e.x || fz !== e.z) { e.x = fx; e.z = fz; e.homeX = fx; e.homeZ = fz; }
    }
    if (Math.abs(e.x - this.hero.x) < 160 && Math.abs(e.z - this.hero.z) < 160) { const v = new EnemyView(e); v.addTo(this.scene); this.enemyViews.push(v); }
    else this.pendingViews.push(e);   // far away: the model is made when the hero gets near (faster start)
    this.registerTarget(e);
    e.onShoot = (x, z, dx, dz, dmg, speed) => this.fireSpark(x, z, dx, dz, dmg, speed, e.flyY);
    return e;
  }

  /** The boss appears in the arena when the quest reaches step 5. */
  /** Callbacks every boss needs: warning ring, sounds, floating words, helpers that arrive. */
  private setupBoss(t: Trex) {
    t.onStompStart = (x, z, r) => { this.effects.telegraphRing(x, z, r, t.moves.stompWindup); this.sfx('stomp_warn'); };
    t.onStompHit = (x, z, r) => { this.sfx('stomp'); this.effects.handle({ type: 'smash', x, z, radius: r }, this.hero); this.effects.damageNumber(x, 8, z, t.type === 'crassus' ? 'SWEEP!' : t.type === 'megarobot' ? 'SLAM!' : t.type === 'banditking' ? 'SMASH!' : t.type === 'dragon' ? 'TAIL SWEEP!' : t.type === 'piratecaptain' || t.type === 'blackbeard' ? 'BROADSIDE!' : t.type === 'baron' ? 'IRON FIST!' : t.type === 'shogun' ? 'KATANA SLAM!' : t.type === 'outlawboss' ? 'DYNAMITE!' : t.type === 'napoleon' ? 'CANNON SLAM!' : t.type === 'mammoth' ? 'THUD!' : 'STOMP!', '#ff6a50'); };
    t.onWarn = (x, z, r, sec) => { this.effects.telegraphRing(x, z, r, sec); };
    t.onBlast = (x, z, r) => { this.sfx('stomp'); this.effects.handle({ type: 'smash', x, z, radius: r }, this.hero); };
    t.onSpecial = (kind, x, z, dx, dz, range, stage) => {
      const info = SPECIAL_INFO[kind];
      if (stage === 'tell') {
        this.effects.damageNumber(x, 10, z, info.text, info.color); this.sfx('stomp_warn');
        const lenMap: Record<string, [number, number, number]> = { charge: [16, 2.6, 0.9], fire: [13, 9, 0.9], quickdraw: [22, 1.6, 0.5], laser: [24, 3, 1.2] };
        const l = lenMap[kind];
        if (l) this.effects.telegraphLine(x, z, dx, dz, l[0], l[1], l[2]);
        return;
      }
      const fx = this.effects;
      if (kind === 'fire') { fx.handle({ type: 'breath', x, z, dx, dz, range }, this.hero); this.sfx('roar'); }
      else if (kind === 'quickdraw') { fx.handle({ type: 'fan', x, z, dx, dz, range }, this.hero); this.sfx('horn'); }
      else if (kind === 'laser') { for (let i = 1; i <= 3; i++) fx.handle({ type: 'zap', fromX: x, fromZ: z, toX: x + dx * range * (i / 3), toZ: z + dz * range * (i / 3) }, this.hero); this.sfx('stomp'); }
      else if (kind === 'charge') { fx.handle({ type: 'dash', fromX: x, fromZ: z, toX: x + dx * range, toZ: z + dz * range }, this.hero); this.sfx('roar'); }
      else if (kind === 'guard') { fx.powerBurst(x, 1.4, z, 0x9ad0ff, 4); this.sfx('horn'); }
      else if (kind === 'volley') { fx.handle({ type: 'smash', x, z, radius: 13 }, this.hero); fx.powerBurst(x, 2, z, 0xffa040, 6); this.sfx('stomp'); }
      else { fx.powerBurst(x, 3, z, kind === 'coinshower' ? 0xffd23a : kind === 'quake' ? 0xd9b88a : 0xcfd6e2, 5); this.sfx('horn'); }
    };
    t.onRoar = () => { this.effects.damageNumber(t.x, 10, t.z, t.moves.callText, '#ffe27a'); this.sfx(t.type === 'crassus' || t.type === 'banditking' ? 'horn' : 'roar'); };
    t.onSummon = (type, x, z) => {
      const r = this.addEnemy(new Enemy(type, x, z)); r.respawns = false; r.temporary = true;
      if (type === 'gladiator') r.leash = 500;
      this.effects.poof(x, 0, z);
    };
  }

  /** A drone shoots a slow spark at the hero. */
  private fireSpark(x: number, z: number, dx: number, dz: number, damage: number, speed: number, fromY: number) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshBasicMaterial({ color: 0x4fe0ff }));
    mesh.position.set(x, Math.max(1.2, fromY), z);
    this.scene.add(mesh);
    this.sparks.push({ s: new Spark(x, z, dx, dz, damage, speed), mesh });
    this.sfx('spark');
  }

  /** The boss of an extra storyline appears. */
  spawnSideBoss(type: string) {
    if (type === 'mammoth' && !this.mammoth) {
      const m = this.addEnemy(new Mammoth()); this.setupBoss(m); this.mammoth = m;
      this.poofAt(m.x, heightAt(m.x, m.z), m.z); this.sfx('roar');
    } else if (type === 'blackbeard' && !this.blackbeard) {
      const b = this.addEnemy(new Blackbeard()); this.setupBoss(b); this.blackbeard = b;
      this.poofAt(b.x, heightAt(b.x, b.z), b.z); this.sfx('horn');
    } else if (type === 'yarok' && !this.yarok) {
      const b = this.addEnemy(new Yarok()); this.setupBoss(b); this.yarok = b;
      this.poofAt(b.x, heightAt(b.x, b.z), b.z); this.sfx('horn');
    } else if (type === 'xarg' && !this.xarg) {
      const b = this.addEnemy(new Xarg()); this.setupBoss(b); this.xarg = b;
      this.poofAt(b.x, heightAt(b.x, b.z), b.z); this.sfx('horn');
    } else if (type === 'wyndrel' && !this.wyndrel) {
      const b = this.addEnemy(new Wyndrel()); this.setupBoss(b); this.wyndrel = b;
      this.poofAt(b.x, heightAt(b.x, b.z), b.z); this.sfx('horn');
    } else if (type === 'valdor' && !this.valdor) {
      const b = this.addEnemy(new Valdor()); this.setupBoss(b); this.valdor = b;
      this.poofAt(b.x, heightAt(b.x, b.z), b.z); this.sfx('horn');
    } else if (type === 'ulgor' && !this.ulgor) {
      const b = this.addEnemy(new Ulgor()); this.setupBoss(b); this.ulgor = b;
      this.poofAt(b.x, heightAt(b.x, b.z), b.z); this.sfx('horn');
    } else if (type === 'tobor' && !this.tobor) {
      const b = this.addEnemy(new Tobor()); this.setupBoss(b); this.tobor = b;
      this.poofAt(b.x, heightAt(b.x, b.z), b.z); this.sfx('horn');
    } else if (type === 'sabu' && !this.sabu) {
      const b = this.addEnemy(new Sabu()); this.setupBoss(b); this.sabu = b;
      this.poofAt(b.x, heightAt(b.x, b.z), b.z); this.sfx('horn');
    } else if (type === 'rokko' && !this.rokko) {
      const b = this.addEnemy(new Rokko()); this.setupBoss(b); this.rokko = b;
      this.poofAt(b.x, heightAt(b.x, b.z), b.z); this.sfx('horn');
    } else if (type === 'qazar' && !this.qazar) {
      const b = this.addEnemy(new Qazar()); this.setupBoss(b); this.qazar = b;
      this.poofAt(b.x, heightAt(b.x, b.z), b.z); this.sfx('horn');
    } else if (type === 'orrin' && !this.orrin) {
      const b = this.addEnemy(new Orrin()); this.setupBoss(b); this.orrin = b;
      this.poofAt(b.x, heightAt(b.x, b.z), b.z); this.sfx('horn');
    } else if (type === 'norgul' && !this.norgul) {
      const b = this.addEnemy(new Norgul()); this.setupBoss(b); this.norgul = b;
      this.poofAt(b.x, heightAt(b.x, b.z), b.z); this.sfx('horn');
    } else if (type === 'mauler' && !this.mauler) {
      const b = this.addEnemy(new Mauler()); this.setupBoss(b); this.mauler = b;
      this.poofAt(b.x, heightAt(b.x, b.z), b.z); this.sfx('horn');
    } else if (type === 'lorcan' && !this.lorcan) {
      const b = this.addEnemy(new Lorcan()); this.setupBoss(b); this.lorcan = b;
      this.poofAt(b.x, heightAt(b.x, b.z), b.z); this.sfx('horn');
    } else if (type === 'kragor' && !this.kragor) {
      const b = this.addEnemy(new Kragor()); this.setupBoss(b); this.kragor = b;
      this.poofAt(b.x, heightAt(b.x, b.z), b.z); this.sfx('horn');
    } else if (type === 'hakoa' && !this.hakoa) {
      const b = this.addEnemy(new Hakoa()); this.setupBoss(b); this.hakoa = b;
      this.poofAt(b.x, heightAt(b.x, b.z), b.z); this.sfx('horn');
    } else if (type === 'shogun' && !this.shogun) {
      const b = this.addEnemy(new Shogun()); this.setupBoss(b); this.shogun = b;
      this.poofAt(b.x, heightAt(b.x, b.z), b.z); this.sfx('horn');
    } else if (type === 'baron' && !this.baron) {
      const b = this.addEnemy(new Baron()); this.setupBoss(b); this.baron = b;
      this.poofAt(b.x, heightAt(b.x, b.z), b.z); this.sfx('horn');
    } else if (type === 'goldbull' && !this.bull) {
      const b = this.addEnemy(new Enemy('goldbull', SIDE.bull.x, SIDE.bull.z)); b.respawns = false; b.leash = 70; this.bull = b;
      this.poofAt(b.x, heightAt(b.x, b.z), b.z); this.sfx('horn');
    }
  }
  private sideBullCalmed() { this.side.bull.onBossCalmed('goldbull'); }
  /** The race and the train are built in their own stages. */
  /** Cassian has talked: the hero climbs on a chariot and the three rivals line up. A countdown, then GO. */
  startRace() {
    const sp = this.race.startPlace();
    this.hero.teleport(sp.x, sp.z); this.rig.yaw = sp.yaw + Math.PI; this.hero.yaw = sp.yaw;
    this.hero.speedMul = CHARIOT_SPEED; this.hero.stunTimer = this.race.cfg.countdown + 0.1;
    this.race.start(this.time * 0.37 % 1);
    if (!this.heroChariot) { this.heroChariot = buildChariot(0xe8452c); this.scene.add(this.heroChariot); }
    this.heroChariot.visible = true;
    if (!this.rivalChariots.length) for (const c of [0x2f6fed, 0x18a374, 0xb36cff]) { const g = buildChariot(c); this.scene.add(g); this.rivalChariots.push(g); }
    this.rivalChariots.forEach((g) => { g.visible = true; });
    this.hud.toast('Get ready!');
  }
  private endRace(won: boolean, why: string) {
    this.hero.speedMul = 1; this.hero.stunTimer = 0;
    this.heroChariot && (this.heroChariot.visible = false);
    this.rivalChariots.forEach((g) => { g.visible = false; });
    this.hud.toast(why); this.sfx(won ? 'fanfare' : 'nope');
    this.side.race.onRaceResult(won);
  }
  /** Zelda has talked: the train rolls away. Three emergency buttons on the platform stop it (75 seconds). */
  startTrain() {
    this.trainOn = true; this.trainT = 0; this.trainPressed = [false, false, false]; this.trainResetAt = -1;
    this.landZ.train.setSolid(false);
    [0, 1, 2].forEach((i) => this.landZ.train.setButton(i, false));
    this.hud.toast('The train is rolling away! Press the three red buttons!'); this.sfx('horn');
  }
  /** The platform buttons: which one is within reach (or -1). */
  nearTrainButton(): number {
    if (this.landId !== 'Z') return -1;
    for (let i = 0; i < 3; i++) { const b = SIDE.buttons[i]; if (Math.hypot(this.hero.x - b.x, this.hero.z - b.z) <= 3) return i; }
    return -1;
  }
  pressTrainButton(i: number) {
    if (!this.trainOn) { this.hud.toast('The train is parked. Nothing to stop!'); this.sfx('click'); return; }
    if (this.trainPressed[i]) { this.hud.toast('This button is already pressed.'); return; }
    this.trainPressed[i] = true; this.landZ.train.setButton(i, true); this.sfx('quest');
    this.side.train.onButton();
  }
  private stepTrain(dt: number) {
    const tr = this.landZ.train;
    if (this.trainOn) {
      this.trainT += dt;
      const k = Math.min(1, this.trainT / 75);
      tr.setX(tr.idle + (tr.crashAt - tr.idle) * k * k);
      if (!this.side.train.running) { this.trainOn = false; this.trainResetAt = this.time + 6; }                    // the three buttons were pressed: it stops
      else if (this.trainT >= 75) {
        this.trainOn = false; this.trainResetAt = this.time + 4; this.sfx('stomp'); this.effects.poof(STATION.x + 50, 2, STATION.z + 4.6);
        this.side.train.onTrainCrashed();
      }
    } else if (this.trainResetAt < 0) {                                       // now and then the train rolls out and comes back by itself
      const c = this.time % 90, k = c < 45 ? 0 : c < 65 ? (c - 45) / 20 : c < 85 ? 1 - (c - 65) / 20 : 0, e = k * k * (3 - 2 * k);
      const moving = k > 0;
      if (moving !== this.zTrainMoving) { this.zTrainMoving = moving; tr.setSolid(!moving); if (moving && this.landId === 'Z') this.sfx('horn'); }
      if (moving || this.zTrainMoved) { tr.setX(tr.idle + 90 * e); this.zTrainMoved = moving; }
    } else if (this.trainResetAt > 0 && this.time >= this.trainResetAt) {
      this.trainResetAt = -1; tr.setX(tr.idle); tr.setSolid(true); [0, 1, 2].forEach((i) => tr.setButton(i, false));
    }
  }

  /** The Bandit King steps out on top of the Hillfort. */
  spawnKing() {
    if (this.king) return this.king;
    const k = this.addEnemy(new BanditKing());
    this.setupBoss(k);
    this.king = k;
    this.poofAt(k.x, heightAt(k.x, k.z), k.z);
    this.sfx('horn');
    this.hud.toast('The Bandit King steps out on the Hillfort!');
    return k;
  }

  /** Big Fargo steps out at the end of the Gold Canyon. */
  spawnOutlawBoss() {
    if (this.outlawBoss) return this.outlawBoss;
    const k = this.addEnemy(new OutlawBoss());
    this.setupBoss(k);
    this.outlawBoss = k;
    this.poofAt(k.x, heightAt(k.x, k.z), k.z);
    this.sfx('horn');
    this.hud.toast('Big Fargo steps out in the outlaw hideout!');
    return k;
  }

  /** Napoleon steps out of the grenadier nest at the end of the Big Crater. */
  spawnNapoleonBoss() {
    if (this.napoleonBoss) return this.napoleonBoss;
    const k = this.addEnemy(new NapoleonBoss());
    this.setupBoss(k);
    this.napoleonBoss = k;
    this.poofAt(k.x, heightAt(k.x, k.z), k.z);
    this.sfx('horn');
    this.hud.toast('Emperor Napoleon steps out of his camp!');
    return k;
  }

  /** Captain Ebon steps out at the Pirate Cove. */
  spawnCaptain() {
    if (this.captain) return this.captain;
    const k = this.addEnemy(new PirateCaptain());
    this.setupBoss(k);
    this.captain = k;
    this.poofAt(k.x, heightAt(k.x, k.z), k.z);
    this.sfx('horn');
    this.hud.toast('Captain Ebon steps out at the Pirate Cove!');
    return k;
  }

  /** The Dragon wakes up in front of his cave at Dragon's Peak. */
  spawnDragon() {
    if (this.dragon) return this.dragon;
    const k = this.addEnemy(new Dragon());
    this.setupBoss(k);
    this.dragon = k;
    this.poofAt(k.x, heightAt(k.x, k.z), k.z);
    this.sfx('roar');
    this.hud.toast("The Dragon wakes up at Dragon's Peak!");
    return k;
  }

  /** The Mega Robot wakes up on the Tower Plaza. */
  spawnMega() {
    if (this.mega) return this.mega;
    const m = this.addEnemy(new MegaRobot());
    this.setupBoss(m);
    this.mega = m;
    this.poofAt(m.x, heightAt(m.x, m.z), m.z);
    this.sfx('roar');
    this.hud.toast('The Mega Robot wakes up on the Tower Plaza!');
    return m;
  }

  spawnTrex() {
    if (this.trex) return this.trex;
    const t = this.addEnemy(new Trex(ARENA.x, ARENA.z));
    this.setupBoss(t);
    this.trex = t;
    this.poofAt(ARENA.x, 0, ARENA.z);
    this.hud.toast('A T-Rex stomps into the arena!');
    return t;
  }

  /** Champion Crassus walks onto the sand. */
  spawnChampion() {
    if (this.champion) return this.champion;
    const c = this.addEnemy(new Champion(COLOSSEUM.x, COLOSSEUM.z - 6));
    this.setupBoss(c);
    this.champion = c;
    this.poofAt(c.x, 0, c.z);
    this.sfx('horn');
    this.hud.toast('Champion Crassus enters the arena!');
    return c;
  }

  // ---------- the arena games ----------
  private spawnGladiators(types: EnemyType[], hpMult: number) {
    const spots: [number, number][] = types.length === 1 ? [[0, -12]] : [[-9, -10], [9, -10]];
    types.forEach((t, i) => {
      const e = this.addEnemy(new Enemy(t, COLOSSEUM.x + spots[i][0], COLOSSEUM.z + spots[i][1]));
      e.respawns = false; e.temporary = true; e.leash = 500;
      e.maxHp = Math.round(e.maxHp * hpMult); e.hp = e.maxHp;
      this.effects.poof(e.x, 0, e.z);
    });
  }

  // ---------- waves for the "defend" missions ----------
  private waveEnemies: Enemy[] = [];
  /** A wave of attackers comes at a place: they surround it and go for the hero (they do not give up, and they ignore safe places). */
  private spawnWave(type: EnemyType, n: number, place: { x: number; z: number }, wave: number) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + wave * 0.9, r = 17 + (i % 2) * 3;
      const [x, z] = freeSpot(place.x + Math.cos(a) * r, place.z + Math.sin(a) * r, 0.8);
      const e = new Enemy(type, x, z);
      e.respawns = false; e.temporary = true; e.leash = 500;
      e.cfg = { ...(e.cfg as any), aggro: 90 } as any;
      this.addEnemy(e); this.waveEnemies.push(e);
      this.effects.poof(x, heightAt(x, z), z);
    }
    this.sfx('horn');
  }
  waveCount() { return this.waveEnemies.filter((e) => !e.dead).length; }
  killWaveEnemy() { const e = this.waveEnemies.find((x) => !x.dead); if (e) e.takeDamage(99999); }
  /** The attackers go away (no coins, no story points). */
  private clearWave() {
    for (const e of this.waveEnemies) {
      if (e.dead) continue;
      this.effects.poof(e.x, heightAt(e.x, e.z), e.z);
      e.hp = 0; e.dead = true; e.deathHandled = true; e.removeAt = this.time + 0.2;
    }
    this.waveEnemies = [];
  }

  /** The games stop: every gladiator still standing goes away (no coins, no story points). */
  private clearGladiators() {
    for (const e of this.enemies) {
      if (!e.temporary || e.dead) continue;
      this.effects.poof(e.x, 0, e.z);
      e.hp = 0; e.dead = true; e.deathHandled = true; e.removeAt = this.time + 0.2;
    }
  }

  /** Take enemies made for one fight out of the world after their goodbye animation. */
  private dropFinishedTemporaries() {
    for (const e of this.enemies) {
      if (!e.temporary || !e.dead || !e.deathHandled) continue;
      if (!e.removeAt) e.removeAt = this.time + 1.2;
      if (this.time < e.removeAt) continue;
      const i = this.targets.indexOf(e); if (i >= 0) this.targets.splice(i, 1);
      const j = this.enemyViews.findIndex((v) => v.enemy === e);
      if (j >= 0) { this.enemyViews[j].removeFrom(this.scene); this.enemyViews.splice(j, 1); }
      const pj = this.pendingViews.indexOf(e); if (pj >= 0) this.pendingViews.splice(pj, 1);
    }
  }
  private poofAt(x: number, y: number, z: number) { this.effects.poof(x, y, z); }

  spawnDefaultEnemies() {
    [...SPAWNS, ...SPAWNS_C, ...SPAWNS_Z, ...SPAWNS_FAR, ...SPAWNS_B, ...SPAWNS_D, ...SPAWNS_E, ...SPAWNS_F, ...SPAWNS_G, ...SPAWNS_P, ...SPAWNS_I, ...SPAWNS_J, ...SPAWNS_H, ...SPAWNS_K, ...SPAWNS_L, ...SPAWNS_M, ...SPAWNS_N, ...SPAWNS_O, ...SPAWNS_Q, ...SPAWNS_R, ...SPAWNS_S, ...SPAWNS_T, ...SPAWNS_U, ...SPAWNS_V, ...SPAWNS_W, ...SPAWNS_X, ...SPAWNS_Y].forEach(([t, x, z], i) => {
      const e = new Enemy(t, x, z);
      const far = [LAND_B_CENTER, LAND_C_CENTER, LAND_Z_CENTER, LAND_D_CENTER, { x: 0, z: 0 }].every((c) => Math.hypot(x - c.x, z - c.z) > 110);
      if (far && e.maxHp <= 200 && ((i * 2654435761) >>> 0) % 100 < 14) e.makeElite();   // now and then a tough one (red glow)
      this.defaultEnemies.push(this.addEnemy(e));
    });
  }

  // ---------- playing online ----------
  addRemoteTarget(t: Target) { this.targets.push(t); }
  removeRemoteTarget(t: Target) { const i = this.targets.indexOf(t); if (i >= 0) this.targets.splice(i, 1); }
  toast(text: string) { this.hud.toast(text); }
  popup(x: number, y: number, z: number, text: string, color: string) { this.effects.damageNumber(x, y, z, text, color); }
  /** Make the online layer and look for a server (never blocks: with no server you simply play alone). */
  startOnline() {
    if (this.online) return this.online;
    this.online = new Online(this as any);
    this.shared = new SharedEnemies(this as any, this.online);
    this.shared.registerDefault(this.defaultEnemies);
    this.online.closeAll = () => this.closePause(false);
    this.online.onJoin = (id) => this.shared?.welcomeNewcomer(id);
    this.online.onLeave = (id) => this.shared?.playerLeft(id);
    const friend = new URLSearchParams(location.search).get('friend');
    if (friend) void this.online.joinFriend(friend);                      // a friend sent a link
    else if (this.online.enabled) {
      const code = new URLSearchParams(location.search).get('room');
      if (code) void this.online.joinCode(code); else void this.online.autoJoin();
    }
    return this.online;
  }

  /** What I may put into a trade. */
  tradeInv() { return { coins: this.coins, weapons: new Set<string>(this.weapons.owned), parts: { ...this.parts } }; }
  /** The deal is done: give away my side, take the other side. */
  tradeCommit(mine: Offer, theirs: Offer) {
    const r = applyDeal(this.tradeInv(), mine, theirs);
    if (!r) return;
    this.coins = r.coins; this.parts = r.parts;
    for (const w of mine.weapons) this.weapons.owned.delete(w as WeaponId);
    if (!this.weapons.owned.has(this.weapons.held)) this.holdWeapon('club');
    for (const w of theirs.weapons) this.giveWeapon(w as WeaponId);
    this.inventory.render(); this.sfx('quest'); this.saveGame();
  }

  /** An enemy that another player looks after, shown here. */
  spawnPuppet(netId: string, type: EnemyType, x: number, z: number): Enemy {
    const e = new Enemy(type, x, z); e.netId = netId; e.puppet = true; e.respawns = false;
    const v = new EnemyView(e); v.addTo(this.scene); this.enemyViews.push(v);
    this.registerTarget(e);
    return e;
  }
  dropEnemy(e: Enemy) {
    const i = this.targets.indexOf(e); if (i >= 0) this.targets.splice(i, 1);
    const j = this.enemyViews.findIndex((v) => v.enemy === e);
    if (j >= 0) { this.enemyViews[j].removeFrom(this.scene); this.enemyViews.splice(j, 1); }
  }
  /** A friend's enemy that I helped to beat: the coins and the story point are mine too. */
  creditKill(e: Enemy) { if (!e.deathHandled) this.handleKill(e); }

  private registerTarget(t: Target) {
    t.onDamage = (n) => { this.effects.damageNumber(t.x, heightAt(t.x, t.z) + (t instanceof Enemy ? t.flyY : 0) + 2.4, t.z, String(Math.round(n)), '#ffffff'); this.sfx('hit'); };
    this.targets.push(t);
  }

  get enemies() { return this.targets.filter((t): t is Enemy => t instanceof Enemy); }

  // ---------- fighting ----------
  /** Swing or shoot toward where the camera looks. */
  attack(aimAtNearest = false) {
    if (this.sailingShip) return this.fireHeroCannon();
    if (this.driving) return this.fireTank();
    if (aimAtNearest) {
      let best: Target | null = null, bd = Infinity;
      for (const t of this.targets) { if (t.dead) continue; const d = t.distanceTo(this.hero.x, this.hero.z); if (d < bd) { best = t; bd = d; } }
      if (best) this.rig.yaw = Math.atan2(this.hero.x - best.x, this.hero.z - best.z);
    }
    const aimX = -Math.sin(this.rig.yaw), aimZ = -Math.cos(this.rig.yaw);
    this.hero.yaw = this.rig.yaw;
    const r = this.weapons.attack({
      x: this.hero.x, z: this.hero.z, aimX, aimZ, targets: this.targets,
      blocked: (x1, z1, x2, z2) => { const n = Math.max(2, Math.ceil(Math.hypot(x2 - x1, z2 - z1) / 0.6)); for (let i = 1; i < n; i++) { const f = i / n; if (overlaps(x1 + (x2 - x1) * f, z1 + (z2 - z1) * f, 0.05)) return true; } return false; },
      spawnProjectile: (p) => {
        const held = this.weapons.held;
        const arrow = held === 'bow' || held === 'pilum' || held === 'hunting_bow' || held === 'crossbow', bullet = held === 'pistol' || held === 'minigun' || held === 'musket' || held === 'revolver' || held === 'rifle' || held === 'flintlock' || held === 'carbine' || held === 'musketoon';
        const mesh = arrow
          ? new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, held === 'pilum' ? 1.6 : 1.1, 5).rotateX(Math.PI / 2), new THREE.MeshToonMaterial({ color: held === 'pilum' ? 0x7a5a3a : 0xc9b48a }))
          : bullet ? new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffe14a }))
          : new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), new THREE.MeshToonMaterial({ color: 0x9aa3b5 }));
        if (arrow) mesh.rotation.y = Math.atan2(p.dx, p.dz);
        mesh.position.set(p.x, heightAt(p.x, p.z) + 1.6, p.z);
        this.scene.add(mesh);
        this.projectiles.push({ p, mesh });
      },
    });
    if (r.ok) { this.pad.rumble(0.15, 0.35, 70); this.hero.combatTimer = 0; this.sfx(this.weapons.held === 'taser' ? 'zap' : this.weapons.held === 'minigun' ? 'click' : this.weapons.info.kind === 'ranged' ? 'sling' : 'swing'); this.events.emit('attacked', {}); }
    return r.ok;
  }

  killNearestEnemy() {
    let best: Enemy | null = null, bd = Infinity;
    for (const e of this.enemies) { if (e.dead) continue; const d = e.distanceTo(this.hero.x, this.hero.z); if (d < bd) { best = e; bd = d; } }
    if (best) best.takeDamage(99999);
  }

  private handleKill(e: Enemy) {
    e.deathHandled = true;
    this.effects.poof(e.x, heightAt(e.x, e.z) + e.flyY, e.z);
    this.sfx('poof');
    const value = e.dropCoins(this.rng);
    if (value > 0) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 14).rotateX(Math.PI / 2), new THREE.MeshToonMaterial({ color: 0xf5b81b, emissive: new THREE.Color(0x553d00) }));
    mesh.position.set(e.x, heightAt(e.x, e.z) + 0.7, e.z);
    this.scene.add(mesh);
    this.pickups.push({ p: new Pickup(e.x, e.z, value), mesh });
    }
    if (e.cfg.part && this.rng.next() < PART_CHANCE) {
      const part = e.cfg.part;
      this.parts[part] = (this.parts[part] ?? 0) + 1;
      this.effects.damageNumber(e.x, heightAt(e.x, e.z) + 3.2, e.z, '+' + part.replace('_', ' '), '#ffe27a');
    }
    this.events.emit('enemyKilled', { type: e.type, id: e.id });
  }

  private defeat() {
    this.defeats++;
    this.sfx('defeat');
    this.effects.poof(this.hero.x, this.hero.y, this.hero.z);
    this.coins = coinsAfterDefeat(this.coins);
    const wake = wakePointFor(landAt(this.hero.x, this.hero.z));
    this.hero.teleport(wake.x, wake.z);
    this.hero.hp = this.hero.maxHp;
    this.hero.shieldTime = 0;
    this.hero.hurtTimer = 1.5; // a moment of safety after waking up
    this.hero.combatTimer = 99;
    this.events.emit('heroDefeated', {});
  }

  // ---------- quest in the world ----------
  /** Aba following the hero, the Spark, the chief's words after the fire is lit. */
  private stepQuestWorld(dt: number) {
    const q = this.quest.state;
    const h = this.hero;
    if (this.landId === 'B') {
      const c = PLACES_B.chest;
      if (this.questB.step === 3 && !this.questB.state.hasChest && Math.hypot(h.x - c.x, h.z - c.z) <= PICKUP_RADIUS_B) {
        if (this.questB.canTakeChest()) { this.effects.confetti(c.x, 2, c.z); this.sfx('spark'); this.questB.onChestTaken(); }
        else if (this.time - this.chestHintAt > 6) { this.chestHintAt = this.time; this.hud.toast('The thieves are guarding it. Beat them first!'); }
      }
      PLACES_B.bars.forEach((p, i) => {
        if (this.questB.canTakeBar(i) && Math.hypot(h.x - p.x, h.z - p.z) <= PICKUP_RADIUS_B) { this.effects.confetti(p.x, 2, p.z); this.sfx('spark'); this.questB.onBarTaken(i); }
      });
    }
    if (this.landId === 'G') {
      PLACES_G.cannons.forEach((p, i) => {
        if (this.questG.canFindCannon(i) && Math.hypot(h.x - p.x, h.z - p.z) <= PICKUP_RADIUS_G) { this.effects.confetti(p.x, 2, p.z); this.sfx('spark'); this.questG.onCannonFound(i); }
      });
    }
    if (this.landId === 'F') {
      this.horsePos.forEach((p, i) => {
        if (this.questF.canFindHorse(i) && Math.hypot(h.x - p.x, h.z - p.z) <= 2.6) { this.effects.confetti(p.x, 2, p.z); this.sfx('spark'); this.questF.onHorseFound(i); }
      });
    }
    if (this.landId === 'E') {
      PLACES_E.sailors.forEach((p, i) => {
        if (this.questE.canFindSailor(i) && Math.hypot(h.x - p.x, h.z - p.z) <= PICKUP_RADIUS_E) { this.effects.confetti(p.x, 2, p.z); this.sfx('spark'); this.questE.onSailorFound(i); }
      });
    }
    if (this.landId === 'D') {
      const c = PLACES_D.crown;
      if (this.questD.step === 3 && !this.questD.state.hasCrown && Math.hypot(h.x - c.x, h.z - c.z) <= PICKUP_RADIUS_D) {
        if (this.questD.canTakeCrown()) { this.effects.confetti(c.x, 2, c.z); this.sfx('spark'); this.questD.onCrownTaken(); }
        else if (this.time - this.crownHintAt > 6) { this.crownHintAt = this.time; this.hud.toast('The dark knights are guarding it. Beat them first!'); }
      }
      PLACES_D.runes.forEach((p, i) => {
        if (this.questD.canTakeRune(i) && Math.hypot(h.x - p.x, h.z - p.z) <= PICKUP_RADIUS_D) { this.effects.confetti(p.x, 2, p.z); this.sfx('spark'); this.questD.onRuneTaken(i); }
      });
    }
    if (this.landId === 'Z' && this.questZ.step <= 4 && !this.questZ.state.hasKey && Math.hypot(h.x - PLACES_Z.keycard.x, h.z - PLACES_Z.keycard.z) <= KEY_RADIUS) {
      if (this.questZ.canTakeKey()) { this.effects.confetti(PLACES_Z.keycard.x, 2, PLACES_Z.keycard.z); this.sfx('spark'); this.questZ.onKeyTaken(); }
      else if (this.time - this.keyHintAt > 6 && this.questZ.step >= 1) { this.keyHintAt = this.time; this.hud.toast(this.questZ.step === 3 && this.questZ.rebooted >= 3 ? 'Tell Zack the factories are rebooted first!' : 'The Control Room is locked. Reboot the three factories first!'); }
    }
    if (this.landId === 'C' && this.questC.step === 3 && !this.questC.state.hasHelmet && Math.hypot(h.x - PLACES_C.helmet.x, h.z - PLACES_C.helmet.z) <= HELMET_RADIUS) {
      if (this.questC.canTakeHelmet()) { this.effects.confetti(PLACES_C.helmet.x, 2, PLACES_C.helmet.z); this.sfx('spark'); this.questC.onHelmetTaken(); }
      else if (this.time - this.helmetHintAt > 6) { this.helmetHintAt = this.time; this.hud.toast('The bandits are guarding it. Beat them first!'); }
    }
    const aba = this.npcs.find((n) => n.id === 'aba')!;
    const walkTo = (tx: number, tz: number, stop: number) => {
      const dx = tx - aba.x, dz = tz - aba.z, d = Math.hypot(dx, dz);
      if (d > stop) { aba.x += (dx / d) * 7 * dt; aba.z += (dz / d) * 7 * dt; }
      return d;
    };
    if (q.abaRescued && !q.abaHome) {
      walkTo(h.x, h.z, 2.6); // follows the hero
      if (Math.hypot(aba.x - CAMPFIRE.x, aba.z - CAMPFIRE.z) <= SAFE_RADIUS - 10) this.quest.onAbaHome();
    } else if (q.abaHome && this.quest.step >= 3) {
      walkTo(ABA_HOME.x, ABA_HOME.z, 0.3); // goes to wait next to the chief
    }
    if (this.quest.step === 4 && !q.hasSpark && Math.hypot(h.x - PLACES.spark.x, h.z - PLACES.spark.z) <= SPARK_RADIUS) {
      this.effects.confetti(PLACES.spark.x, this.sparkMesh.position.y, PLACES.spark.z);
      this.sfx('spark');
      this.quest.onSparkPicked();
    }
    if (this.chiefTalkIn > 0) {
      this.chiefTalkIn -= dt;
      if (this.chiefTalkIn <= 0 && !this.paused) this.talk(this.npcs.find((n) => n.id === 'arok')!);
    }
  }

  // ---------- simulation ----------
  step(dt = STEP) {
    const i = this.input;
    this.pad.poll(performance.now() / 1000);
    if (this.trailer) this.trailer.t += dt;
    if (i.wasPressed('Escape')) this.cancel();
    if (i.wasPressed('KeyM')) this.toggleMute();
    if (i.wasPressed('KeyV') && !this.paused) this.setFirstPerson(!this.firstPerson);
    if (i.wasPressed('KeyY') && !this.paused) this.online?.askNearest();
    if (i.wasPressed('Enter') && !this.paused && !this.online?.chatOpen) this.online?.openChat();
    this.stepHorses(dt);
    if (i.wasPressed('KeyH')) this.pressH();
    if (i.wasPressed('KeyT')) this.toggleTank();
    if (i.wasPressed('KeyE')) this.interact();
    if (i.wasPressed('KeyI') && !this.dialogue.open && !this.shopUi.open && !this.menus.pauseOpen) { this.inventory.toggle(); this.sfx('click'); }
    if (this.paused) { i.endFrame(); return; }
    if (this.travel) {            // walking through a gate: the screen fades, nothing else happens
      this.travel.t -= dt;
      if (this.travel.t <= 0) this.finishTravel();
      i.endFrame();
      return;
    }
    this.rig.look(i.mouseDX, i.mouseDY);
    if (i.isDown('ArrowLeft')) this.rig.look(-400 * dt, 0);
    if (i.isDown('ArrowRight')) this.rig.look(400 * dt, 0);
    if (this.pad.connected) this.rig.look(GamepadInput.curve(this.pad.rx) * 640 * dt, GamepadInput.curve(this.pad.ry) * 430 * dt);    // right stick: look around
    i.mouseDX = 0; i.mouseDY = 0;
    const clamp1 = (v: number) => Math.max(-1, Math.min(1, v));
    const forward = clamp1((i.isDown('KeyW') ? 1 : 0) - (i.isDown('KeyS') ? 1 : 0) - this.pad.ly - i.stickY);
    const right = clamp1((i.isDown('KeyD') ? 1 : 0) - (i.isDown('KeyA') ? 1 : 0) + this.pad.lx + i.stickX);
    this.wasGrounded = this.hero.grounded;
    this.hero.update(dt, { forward, right, jump: i.isDown('Space') }, this.rig.yaw);
    this.separateBodies();
    if (this.wasGrounded && !this.hero.grounded && this.hero.vy > 0) this.events.emit('jumped', {});
    if (this.tutorial.active) this.tutorial.onMove(this.hero.x, this.hero.z);
    this.weapons.update(dt);
    if (!this.hero.stunned) {
      if (i.isDown('Mouse0')) this.attack();
      for (let n = 1; n <= 6; n++) if (i.wasPressed('Digit' + n)) {
        const r = this.abilities.useKey(n);
        if (r.ok) this.events.emit('abilityUsed', { letter: r.letter });
        else if (r.reason === 'cooldown') this.sfx('nope');
      }
    }
    this.abilities.update(dt);
    for (const t of this.targets) {
      if (t instanceof Enemy) { if (t.puppet) t.glide(dt); else t.update(dt, this.shared ? this.shared.targetFor(t) as any : this.hero, this.rng); } else t.update(dt);
    }
    // stones from the sling
    for (const pr of this.projectiles) {
      pr.p.update(dt, this.targets, undefined, (x, z) => overlaps(x, z, 0.05));
      pr.mesh.position.set(pr.p.x, heightAt(pr.p.x, pr.p.z) + 1.6, pr.p.z);
    }
    this.projectiles = this.projectiles.filter((pr) => { if (pr.p.done) { this.scene.remove(pr.mesh); return false; } return true; });
    // animals and robots walk around trees, rocks and buildings instead of through them (flying ones fly over)
    for (const e of this.enemies) {
      if (e.dead || e.flyY > 1.2) continue;
      if (Math.abs(e.x - this.hero.x) > 200 || Math.abs(e.z - this.hero.z) > 200) continue;      // far away: nobody sees them bump into things
      [e.x, e.z] = pushOut(e.x, e.z, 0.5);
    }
    this.stepTrain(dt);
    if (this.race.active) {
      this.race.update(dt, this.hero.x, this.hero.z);
      if (this.race.phase === 'countdown' || this.race.phase === 'running') { /* the chariots are moved when the picture is drawn */ }
    }
    // the extra storylines: walking into places; the golden bull calms down when it is beaten to a quarter
    for (const q of Object.values(this.side)) { q.onPosition(this.hero.x, this.hero.z); q.tick(dt); }
    if (this.bull && !this.bull.dead && this.bull.hp <= this.bull.maxHp * 0.25) {
      const b = this.bull; this.effects.poof(b.x, heightAt(b.x, b.z) + 1, b.z); this.effects.damageNumber(b.x, heightAt(b.x, b.z) + 4, b.z, 'MOO! Calm now.', '#ffe27a');
      b.hp = 0; b.dead = true; b.deathHandled = true; b.respawns = false; this.bull = null; this.sideBullCalmed();
    }
    // sparks from drones
    for (const sp of this.sparks) { sp.s.update(dt, this.hero); sp.mesh.position.set(sp.s.x, 1.5, sp.s.z); }
    this.sparks = this.sparks.filter((sp) => { if (sp.s.done) { this.scene.remove(sp.mesh); return false; } return true; });
    // defeated animals
    for (const e of this.enemies) if (e.dead && !e.deathHandled) { if (this.shared?.active && e.isDefault && !e.puppet && !e.localDamaged) e.deathHandled = true; else this.handleKill(e); }   // online: a friend's kill pays the friend
    this.dropFinishedTemporaries();
    this.arena.update(dt, this.landId === 'C' && Math.hypot(this.hero.x - COLOSSEUM.x, this.hero.z - COLOSSEUM.z) <= 28);
    // coins on the ground
    for (const pk of this.pickups) {
      pk.p.age += dt;
      if (Math.hypot(pk.p.x - this.hero.x, pk.p.z - this.hero.z) <= PICKUP_RADIUS) {
        this.coins += pk.p.value;
        this.sfx('coin');
        this.effects.damageNumber(pk.p.x, 2, pk.p.z, '+' + pk.p.value, '#f5b81b');
        pk.p.value = 0; pk.p.age = -1;
        this.scene.remove(pk.mesh);
      }
    }
    this.pickups = this.pickups.filter((pk) => pk.p.age >= 0);
    this.stepQuestWorld(dt);
    // saving, play time, the lesson
    this.playTime += dt;
    this.autosaveT += dt;
    if (this.autosaveT >= 60 || this.quest.step !== this.lastStep) { this.lastStep = this.quest.step; this.saveGame(); }
    if (this.tutorial.active && !this.tutorialDone && this.tutorial.complete) {
      this.tutorialDone = true;
      this.hud.toast('Lesson done! Chief Arok has a job for you.');
      this.sfx('quest');
      this.saveGame();
    }
    if (this.hero.hp <= 0) this.defeat();
    this.effects.update(dt, this.hero, this.time);
    this.land.update(this.time);
    for (const id of 'CZBDEFGP') (this.lazyLands.get(id) as any)?.update(this.time);
    runAnimations(this.time);
    { const P = this.lazyLands.get('P') as any; if (P) { P.ocean.visible = this.landId === 'E' || this.landId === 'P'; P.isles.visible = P.ocean.visible; } }
    this.life.update(this.time, this.hero.x, this.hero.z);
    const nowLand = landAt(this.hero.x, this.hero.z);
    if (nowLand !== this.landId) { this.landId = nowLand; this.applyLandLook(nowLand); }
    this.stepGates();
    this.stepPortalH();
    this.stepPortalK();
    this.stepPortalL();
    this.stepPortalM();
    this.stepPortalN();
    this.stepPortalO();
    this.stepPortalQ();
    this.stepPortalR();
    this.stepPortalS();
    this.stepPortalT();
    this.stepPortalU();
    this.stepPortalV();
    this.stepPortalW();
    this.stepPortalX();
    this.stepPortalY();
    this.stepLazyLands();
    this.stepPortalJ();
    this.stepPortalI();
    const zn = zoneAt(this.hero.x, this.hero.z);
    const z = zn?.id ?? '';
    if (z !== this.zoneId) { this.zoneId = z; this.hud.showZone(zn?.name ?? ''); }
    this.time += dt;
    i.endFrame();
  }

  /** Run the simulation faster than real time (for tests). */
  advance(seconds: number) {
    const n = Math.round(seconds / STEP);
    for (let k = 0; k < n; k++) { this.step(STEP); this.online?.update(STEP); this.shared?.update(STEP); }
    this.syncVisuals();
  }

  heroHiddenForPictures = false;
  private heroLean = 0; private heroTilt = 0; private wasAir = false; private landSquash = 0; private lastVisT = 0;
  syncVisuals() {
    const h = this.hero;
    this.heroMesh.position.set(h.x, h.y + (this.driving ? 2.15 : 0) + (this.riding ? 1.35 + this.rideBob : 0) + (this.sailingShip ? 3.05 * shipScale(this.shipUp.hull) - 0.25 : 0), h.z);
    if (this.tankMesh && this.driving) { this.tankMesh.position.set(h.x, h.y, h.z); this.tankMesh.rotation.y = h.yaw + Math.PI; }
    if (this.rideMesh) { this.rideMesh.position.set(h.x, h.y + this.rideBob, h.z); this.rideMesh.rotation.y = h.yaw + Math.PI; }
    if (this.shipMesh && this.sailingShip) { this.shipMesh.position.set(h.x, SEA_LEVEL_E - 0.25 + Math.sin(this.time * 1.6) * 0.1, h.z); this.shipMesh.rotation.set(Math.sin(this.time * 1.2) * 0.03, h.yaw + Math.PI / 2, Math.sin(this.time * 1.4) * 0.025); }
    this.heroMesh.rotation.y = h.yaw + Math.PI; // letter front (+z) faces the walking direction
    if (h.moving && h.grounded) this.heroMesh.position.y += Math.abs(Math.sin(this.time * 12)) * 0.1;
    // the letter is alive: it leans into the run and waddles, breathes when it stands, stretches in the air, squashes when it lands
    {
      const air = !h.grounded, run = h.moving && h.grounded;
      const lean = run ? 0.1 : 0, tilt = run ? Math.sin(this.time * 12) * 0.08 : Math.sin(this.time * 1.3) * 0.015;
      const dtv = Math.min(0.2, Math.max(0.001, this.time - this.lastVisT)); this.lastVisT = this.time;
      this.heroLean += (lean - this.heroLean) * (1 - Math.exp(-dtv * 14)); this.heroTilt += (tilt - this.heroTilt) * (1 - Math.exp(-dtv * 22));
      this.heroMesh.rotation.x = this.heroLean; this.heroMesh.rotation.z = this.heroTilt;
      if (this.wasAir && !air) this.landSquash = 0.22; this.wasAir = air; this.landSquash *= Math.exp(-dtv * 11);
      const breathe = air || run ? 0 : Math.sin(this.time * 2.4) * 0.018;
      const sy = 1 + (air ? 0.1 : 0) - this.landSquash + breathe, sxz = 1 - (air ? 0.05 : 0) + this.landSquash * 0.6 - breathe * 0.5;
      this.heroMesh.scale.set(sxz, sy, sxz);
    }
    // weapon swing
    const w = this.weapons;
    poseWeapon(this.weaponPivot, w.held, w.swingT > 0 ? 1 - w.swingT / w.info.swing : null, this.time);
    { // the arm reaches from the shoulder to the hand
      const a = new THREE.Vector3(SHOULDER.x, SHOULDER.y, SHOULDER.z), b = this.weaponPivot.position, d = new THREE.Vector3().subVectors(b, a), len = d.length();
      this.heroArm.position.copy(a).addScaledVector(d, 0.5); this.heroArm.scale.set(1, Math.max(0.01, len), 1);
      this.heroArm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    }
    // first person: the weapon hangs in front of the camera, lower right, and moves the same way as when seen from outside
    if (this.vr?.active) this.vr.holdWeapon();
    else if (this.firstPerson) {
      if (this.weaponPivot.parent !== this.camera) { if (!this.camera.parent) this.scene.add(this.camera); this.camera.add(this.weaponPivot); }
      const wp = this.weaponPivot.position, wr = this.weaponPivot.rotation;
      this.weaponPivot.position.set(-wp.x * 0.75, (wp.y - 2.05) * 0.8, -(wp.z + 1.0));
      this.weaponPivot.rotation.set(-wr.x, wr.y, -wr.z);
    } else if (this.weaponPivot.parent !== this.heroMesh) this.heroMesh.add(this.weaponPivot);
    // blink while safe after a hit
    this.heroMesh.visible = !this.heroHiddenForPictures && !this.firstPerson && !this.vr?.active && !(h.hurtTimer > 0 && Math.floor(this.time * 20) % 2 === 0);
    const ground = heightAt(h.x, h.z);   // the shadow lies on the ground, also on a hill (it used to stay at height 0)
    this.shadow.position.set(h.x, ground + 0.04, h.z);
    this.shadow.visible = !this.firstPerson && !this.vr?.active;
    const s = Math.max(0.4, 1 - (h.y - ground) * 0.25);
    this.shadow.scale.set(s, 1, s);
    this.views.forEach((v) => v.sync(this.time));
    const waiting = new Set<string>(); for (const q of Object.values(this.side)) if (!q.started) waiting.add(q.def.giver);      // who has a story to tell (worked out once, not once per person)
    this.npcViews.forEach((v) => {
      if (v.placed && (Math.abs(v.npc.x - h.x) > 300 || Math.abs(v.npc.z - h.z) > 300)) return;                   // people far away are out of sight: leave them alone
      v.setQuestMarkIfChanged(waiting.has(v.npc.id)); v.sync(this.time, h.x, h.z, heightAt(v.npc.x, v.npc.z));
    });
    const near = this.paused ? null : nearestTalkable(this.npcs, h.x, h.z);
    const atFire = !this.paused && this.quest.canLightFire() && Math.hypot(h.x - CAMPFIRE.x, h.z - CAMPFIRE.z) <= FIRE_RADIUS;
    const atGate = !this.paused && !near && this.nearGate();
    const tbi = this.paused || near ? -1 : this.nearTrainButton();
    const fbi = this.paused || near ? -1 : this.nearFactoryButton();
    this.hud.setPrompt(atFire ? 'E  Light the fire with the Spark' : near ? `E  Talk to ${near.name}` : tbi >= 0 ? (this.trainOn ? (this.trainPressed[tbi] ? 'Button pressed!' : 'E  Press the emergency button!') : 'Emergency button') : fbi >= 0 ? (this.factories.rebooted[fbi] ? 'Factory running smoothly' : 'E  Press the reset button') : atGate ? 'E  Read the sign' : null);
    // quest log, marker, Spark, boss bar
    const hereLand = landAt(h.x, h.z);
    const pq = this.side.pirate;
    const wq = this.side.war, sgq = this.side.shogun, hkq = this.side.hakoa, krq = this.side.kragor, lq = this.side.lorcan, mq = this.side.mauler, nq = this.side.norgul, oq = this.side.orrin, qq = this.side.qazar, rq = this.side.rokko, sfq = this.side.sabu, tq = this.side.tobor, uq = this.side.ulgor, vq = this.side.valdor, wzq = this.side.wyndrel, xrq = this.side.xarg, yyq = this.side.yarok;
    const obj = hereLand === 'P' ? { title: 'The Pirate Island', text: pq?.state.done ? 'Blackbeard is beaten! Sail home when you are ready: press H at the pier, then sail north.' : 'Talk to Pip in Port Skull (the golden !).', target: pq && !pq.started ? { x: SIDE.pip.x, z: SIDE.pip.z, label: 'Pip' } : undefined as { x: number; z: number; label: string } | undefined } : hereLand === 'G' ? this.questG.objective() : hereLand === 'Y' ? { title: "Yeti Mountains", text: yyq?.state.done ? "Yarok is beaten and the mountains are quiet! The glowing ring near the village takes you home." : "Talk to Chief Yara in Yakton Village (the golden !).", target: yyq && !yyq.started ? { x: SIDE.yara.x, z: SIDE.yara.z, label: "Yara" } : undefined as { x: number; z: number; label: string } | undefined } : hereLand === 'X' ? { title: "Area X", text: xrq?.state.done ? "Xarg is beaten and the base is quiet! The glowing ring near the base takes you home." : "Talk to Commander Xena in Xeno Base (the golden !).", target: xrq && !xrq.started ? { x: SIDE.xena.x, z: SIDE.xena.z, label: "Xena" } : undefined as { x: number; z: number; label: string } | undefined } : hereLand === 'W' ? { title: "Wizard Realm", text: wzq?.state.done ? "Wyndrel is beaten and the realm is quiet! The glowing ring near the village takes you home." : "Talk to Archmage Willa in Wandmere Village (the golden !).", target: wzq && !wzq.started ? { x: SIDE.willa.x, z: SIDE.willa.z, label: "Willa" } : undefined as { x: number; z: number; label: string } | undefined } : hereLand === 'V' ? { title: "Viking North", text: vq?.state.done ? "Valdor is beaten and the north is quiet! The glowing ring near the village takes you home." : "Talk to Jarl Vera in Vallen Village (the golden !).", target: vq && !vq.started ? { x: SIDE.vera.x, z: SIDE.vera.z, label: "Vera" } : undefined as { x: number; z: number; label: string } | undefined } : hereLand === 'U' ? { title: "Underground Mines", text: uq?.state.done ? "Ulgor is beaten and the mines are quiet! The glowing ring near the village takes you home." : "Talk to Foreman Ulla in Underhill Village (the golden !).", target: uq && !uq.started ? { x: SIDE.ulla.x, z: SIDE.ulla.z, label: "Ulla" } : undefined as { x: number; z: number; label: string } | undefined } : hereLand === 'T' ? { title: "Toy Town", text: tq?.state.done ? "Tobor is beaten and the village is quiet! The glowing ring near the village takes you home." : "Talk to Mayor Tilly in Tinkerton Village (the golden !).", target: tq && !tq.started ? { x: SIDE.tilly.x, z: SIDE.tilly.z, label: "Tilly" } : undefined as { x: number; z: number; label: string } | undefined } : hereLand === 'S' ? { title: "The golden savanna", text: sfq?.state.done ? "Sabu is beaten and the village is quiet! The glowing ring near the village takes you home." : "Talk to Chief Sana in Serengo Village (the golden !).", target: sfq && !sfq.started ? { x: SIDE.sana.x, z: SIDE.sana.z, label: "Sana" } : undefined as { x: number; z: number; label: string } | undefined } : hereLand === 'R' ? { title: "The rainforest", text: rq?.state.done ? "Rokko is beaten and the village is quiet! The glowing ring near the village takes you home." : "Talk to Chief Raya in Rootwick Village (the golden !).", target: rq && !rq.started ? { x: SIDE.raya.x, z: SIDE.raya.z, label: "Raya" } : undefined as { x: number; z: number; label: string } | undefined } : hereLand === 'Q' ? { title: "The desert land", text: qq?.state.done ? "Qazar is beaten and the village is quiet! The glowing ring near the village takes you home." : "Talk to Queen Qira in Qadira Village (the golden !).", target: qq && !qq.started ? { x: SIDE.qira.x, z: SIDE.qira.z, label: "Qira" } : undefined as { x: number; z: number; label: string } | undefined } : hereLand === 'O' ? { title: "The autumn orchard", text: oq?.state.done ? "Orrin is beaten and the village is quiet! The glowing ring near the village takes you home." : "Talk to Mayor Olive in Oakhaven Village (the golden !).", target: oq && !oq.started ? { x: SIDE.olive.x, z: SIDE.olive.z, label: "Olive" } : undefined as { x: number; z: number; label: string } | undefined } : hereLand === 'N' ? { title: "The far North", text: nq?.state.done ? "Norgul is beaten and the village is quiet! The glowing ring near the village takes you home." : "Talk to Elder Nora in Nordvik Village (the golden !).", target: nq && !nq.started ? { x: SIDE.nora.x, z: SIDE.nora.z, label: "Nora" } : undefined as { x: number; z: number; label: string } | undefined } : hereLand === 'M' ? { title: "The Moon, far future", text: mq?.state.done ? "Mauler is beaten and the base is quiet! The glowing ring near the base takes you home." : "Talk to Commander Mira in Meridian Base (the golden !).", target: mq && !mq.started ? { x: SIDE.mira.x, z: SIDE.mira.z, label: "Mira" } : undefined as { x: number; z: number; label: string } | undefined } : hereLand === 'L' ? { title: "Atlantis long ago", text: lq?.state.done ? "Lorcan is beaten and the city is quiet! The glowing ring near the city takes you home." : "Talk to Queen Lyra in Lumina City (the golden !).", target: lq && !lq.started ? { x: SIDE.lyra.x, z: SIDE.lyra.z, label: "Lyra" } : undefined as { x: number; z: number; label: string } | undefined } : hereLand === 'K' ? { title: 'Knights long ago', text: krq?.state.done ? 'Kragor is beaten and the kingdom is quiet! The glowing ring near the town takes you home.' : 'Talk to King Kaspar in Kingsbridge Town (the golden !).', target: krq && !krq.started ? { x: SIDE.kaspar.x, z: SIDE.kaspar.z, label: 'Kaspar' } : undefined as { x: number; z: number; label: string } | undefined } : hereLand === 'H' ? { title: 'Hawaii long ago', text: hkq?.state.done ? 'Hakoa is beaten and the island is quiet! The glowing ring near the village takes you home.' : 'Talk to Elder Hoku in Hula Village (the golden !).', target: hkq && !hkq.started ? { x: SIDE.hoku.x, z: SIDE.hoku.z, label: 'Hoku' } : undefined as { x: number; z: number; label: string } | undefined } : hereLand === 'J' ? { title: 'Japan long ago', text: sgq?.state.done ? 'The Shogun is beaten and the valley is quiet! The glowing ring near the village takes you home.' : "Talk to Elder Jiro in Jiro Village (the golden !).", target: sgq && !sgq.started ? { x: SIDE.jiro.x, z: SIDE.jiro.z, label: 'Jiro' } : undefined as { x: number; z: number; label: string } | undefined } : hereLand === 'I' ? { title: 'The Great War', text: wq?.state.done ? 'The Baron is beaten and the guns are quiet! The glowing ring near the camp takes you home.' : 'Talk to Captain Ivor in Camp Ivor (the golden !).', target: wq && !wq.started ? { x: SIDE.ivor.x, z: SIDE.ivor.z, label: 'Captain Ivor' } : undefined as { x: number; z: number; label: string } | undefined } : hereLand === 'F' ? this.questF.objective() : hereLand === 'E' ? this.questE.objective() : hereLand === 'D' ? this.questD.objective() : hereLand === 'B' ? this.questB.objective() : hereLand === 'Z' ? this.questZ.objective() : hereLand === 'C' ? this.questC.objective() : this.quest.objective();
    this.hud.setQuest(obj.title, obj.text, obj.target?.label ?? null, obj.target ? Math.hypot(obj.target.x - h.x, obj.target.z - h.z) : null);
    const landQuests = Object.values(this.side).filter((q) => q.def.land === hereLand);
    const sq = landQuests.find((q) => q.started && !q.state.done);   // an extra quest only shows once you have found it (a golden ! over the person)
    const so = sq ? sq.objective() : null;
    const mainDone = hereLand === 'P' || hereLand === 'I' || hereLand === 'J' || hereLand === 'H' || hereLand === 'K' || hereLand === 'L' || hereLand === 'M' || hereLand === 'N' || hereLand === 'O' || hereLand === 'Q' || hereLand === 'R' || hereLand === 'S' || hereLand === 'T' || hereLand === 'U' || hereLand === 'V' || hereLand === 'W' || hereLand === 'X' || hereLand === 'Y' ? true : hereLand === 'G' ? this.questG.completed : hereLand === 'F' ? this.questF.completed : hereLand === 'E' ? this.questE.completed : hereLand === 'D' ? this.questD.completed : hereLand === 'B' ? this.questB.completed : hereLand === 'Z' ? this.questZ.completed : hereLand === 'C' ? this.questC.completed : this.quest.completed;
    this.hud.setSide(sq && so ? so.title : null, so?.text ?? '', so?.target ? Math.hypot(so.target.x - h.x, so.target.z - h.z) : null);
    this.marker.setTarget(mainDone && so ? so.target : (obj.target ?? null));
    this.updateSideMarks(sq);
    if (this.heroChariot && this.heroChariot.visible) {
      this.heroChariot.position.set(h.x, heightAt(h.x, h.z), h.z); this.heroChariot.rotation.y = h.yaw;
      this.heroMesh.position.y += 0.55;
      this.race.rivals.forEach((_, i) => { const p = this.race.rivalPlace(i), g = this.rivalChariots[i]; g.position.set(p.x, heightAt(p.x, p.z), p.z); g.rotation.y = p.yaw; });
    }
    this.marker.update(this.time, h.x, h.z);
    this.menus.setTutorial(this.tutorial.active && !this.tutorialDone ? this.tutorial.tasks : null, this.introGiver === 'cornelius' ? "Cornelius' lesson" : this.introGiver === 'zack' ? "Zack's lesson" : this.introGiver === 'brokk' ? "Brokk's lesson" : this.introGiver === 'dunstan' ? "Dunstan's lesson" : this.introGiver === 'esteban' ? "Esteban's lesson" : this.introGiver === 'finn' ? "Finn's lesson" : this.introGiver === 'gizmo' ? "Gizmo's lesson" : "Alo's lesson");
    this.chestMesh.visible = this.questB.step === 3 && !this.questB.state.hasChest;
    this.chestMesh.rotation.y = this.time * 1.2;
    this.barMeshes.forEach((m, i) => { m.visible = this.questB.step === 4 && !this.questB.state.bars[i]; m.rotation.y = this.time * 1.5; m.position.y = heightAt(PLACES_B.bars[i].x, PLACES_B.bars[i].z) + 1.2 + Math.sin(this.time * 3 + i) * 0.2; });
    { const wdt = Math.min(0.1, Math.max(0, this.time - this.weatherAt)); this.weatherAt = this.time; this.weather.update(wdt, this.time, this.camera.position, this.landId);
      // a storm darkens the picture; lightning flashes it white (a see-through layer over the 3D view, under the buttons)
      if (!this.stormLayer) { const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:1;opacity:0'; document.body.appendChild(d); this.stormLayer = d; }
      this.stormLayer.style.background = this.weather.flash > 0.05 ? '#ffffff' : '#' + this.weather.tint.toString(16).padStart(6, '0');
      this.stormLayer.style.opacity = String(this.weather.flash > 0.05 ? this.weather.flash * 0.55 : this.weather.dark);
      if (this.weather.thunder) { this.weather.thunder = false; this.sfx('stomp'); } }
    this.cannonMeshes.forEach((m, i) => { m.visible = this.questG.step === 2 && !this.questG.state.cannons[i]; m.rotation.y = this.time * 1.5; m.position.y = heightAt(PLACES_G.cannons[i].x, PLACES_G.cannons[i].z) + 1.4 + Math.sin(this.time * 3 + i) * 0.2; });
    this.horseMeshes.forEach((m, i) => { const p = this.horsePos[i]; m.visible = this.questF.step === 2 && !this.questF.state.horses[i]; m.position.set(p.x, heightAt(p.x, p.z), p.z); m.rotation.y = p.yaw; });
    this.sailorMeshes.forEach((m, i) => { m.visible = this.questE.step === 2 && !this.questE.state.sailors[i]; m.rotation.y = this.time * 1.5; m.position.y = heightAt(PLACES_E.sailors[i].x, PLACES_E.sailors[i].z) + 1.4 + Math.sin(this.time * 3 + i) * 0.2; });
    this.crownMesh.visible = this.questD.step === 3 && !this.questD.state.hasCrown;
    this.crownMesh.rotation.y = this.time * 1.2;
    this.runeMeshes.forEach((m, i) => { m.visible = this.questD.step === 4 && !this.questD.state.runes[i]; m.rotation.y = this.time * 1.5; m.position.y = heightAt(PLACES_D.runes[i].x, PLACES_D.runes[i].z) + 1.4 + Math.sin(this.time * 3 + i) * 0.2; });
    this.keycardMesh.visible = this.questZ.step === 4 && !this.questZ.state.hasKey;
    this.keycardMesh.rotation.y = this.time * 1.5;
    this.keycardMesh.position.y = heightAt(PLACES_Z.keycard.x, PLACES_Z.keycard.z) + 1.6 + Math.sin(this.time * 3) * 0.2;
    this.helmetMesh.visible = this.questC.step === 3 && !this.questC.state.hasHelmet;
    this.helmetMesh.rotation.y = this.time * 1.5;
    this.sparkMesh.visible = this.quest.step === 4 && !this.quest.state.hasSpark;
    this.sparkMesh.position.y = heightAt(PLACES.spark.x, PLACES.spark.z) + 1.6 + Math.sin(this.time * 3) * 0.25;
    this.sparkMesh.rotation.y = this.time * 2;
    const bosses = [this.trex, this.champion, this.mega, this.king, this.dragon, this.captain, this.outlawBoss, this.napoleonBoss, this.mammoth, this.blackbeard, this.baron, this.shogun, this.hakoa, this.kragor, this.lorcan, this.mauler, this.norgul, this.orrin, this.qazar, this.rokko, this.sabu, this.tobor, this.ulgor, this.valdor, this.wyndrel, this.xarg, this.yarok].filter((b): b is Trex => !!b && !b.dead && Math.hypot(b.x - h.x, b.z - h.z) < 50);
    const tx = bosses[0] ?? null;
    this.hud.setBoss(tx ? (tx.type === 'crassus' ? 'Champion Crassus' : tx.type === 'megarobot' ? 'Mega Robot' : tx.type === 'banditking' ? 'Bandit King' : tx.type === 'dragon' ? 'Dragon' : tx.type === 'blackbeard' ? 'Blackbeard' : tx.type === 'baron' ? 'Baron Ironwing' : tx.type === 'shogun' ? 'Shogun Jakuro' : tx.type === 'yarok' ? "Yarok the Yeti King" : tx.type === 'xarg' ? "Xarg the Alien Overlord" : tx.type === 'wyndrel' ? "Wyndrel the Dark Wizard" : tx.type === 'valdor' ? "Valdor the Storm Jarl" : tx.type === 'ulgor' ? "Ulgor the Mole King" : tx.type === 'tobor' ? "Tobor the Toy King" : tx.type === 'sabu' ? "Sabu the Savanna King" : tx.type === 'rokko' ? "Rokko the Jungle King" : tx.type === 'qazar' ? "Qazar the Scorpion King" : tx.type === 'orrin' ? "Orrin the Owl King" : tx.type === 'norgul' ? "Norgul the Frost King" : tx.type === 'mauler' ? "Major Mauler" : tx.type === 'lorcan' ? "Lorcan the Drowned King" : tx.type === 'kragor' ? 'Kragor the Black Knight' : tx.type === 'hakoa' ? 'Hakoa the Lava Giant' : tx.type === 'piratecaptain' ? 'Captain Ebon' : tx.type === 'outlawboss' ? 'Big Fargo' : tx.type === 'napoleon' ? 'Napoleon' : tx.type === 'mammoth' ? 'Mammoth' : 'T-Rex') : null, tx ? tx.hp / tx.maxHp : 1);
    this.hud.setRound(this.arena.active ? `Round ${this.arena.round} of 3  ·  gladiators left: ${this.enemies.filter((e) => e.temporary && !e.dead).length}` : null);
    if (this.pendingViews.length) {
      const keep: Enemy[] = []; let made = 0;
      for (const e of this.pendingViews) {
        if (made < 12 && Math.abs(e.x - h.x) < 160 && Math.abs(e.z - h.z) < 160) { const v = new EnemyView(e); v.addTo(this.scene); this.enemyViews.push(v); made++; }
        else keep.push(e);
      }
      this.pendingViews = keep;
    }
    this.enemyViews.forEach((v) => { const e = v.enemy; const near = Math.hypot(e.x - h.x, e.z - h.z) < 120; v.cull(near); if (near) v.sync(this.time, STEP); });
    for (const pk of this.pickups) { pk.mesh.rotation.y = this.time * 4; pk.mesh.position.y = heightAt(pk.p.x, pk.p.z) + 0.7 + Math.sin(this.time * 3) * 0.1; }
    this.hud.update(this.equipment, this.abilities, h.hp, h.maxHp, { coins: this.coins, weapon: weaponInfo(this.weapons.held).name });
    { const sh = shipScale(this.shipUp.hull), wantD = this.sailingShip ? sh * 3.2 : 1, wantL = this.sailingShip ? sh * 3.0 : 0; this.rig.distMul += (wantD - this.rig.distMul) * 0.06; this.rig.lift += (wantL - this.rig.lift) * 0.06; }   // on the big ship the camera sits far back
    this.rig.first = this.firstPerson;
    const c = this.firstPerson ? this.rig.computeFirst(h.x, this.heroMesh.position.y + 2.05, h.z) : this.rig.compute(h.x, h.y, h.z);
    if (this.vr?.active) { this.land.sky.position.set(h.x, 0, h.z); return; }   // in VR the headset is the camera
    this.camera.position.set(...c.pos);
    this.camera.lookAt(...c.target);
    if (this.trailer) this.cameraForTrailer();
    this.land.sky.position.set(c.pos[0], 0, c.pos[2]);   // the sky always surrounds the camera, in every land
  }

  /** Play the trailer: a film of every land. Any key (or a click) stops it and goes back to the title. */
  startTrailer() {
    this.trailer = { t: 0, shot: -1, overlay: new TrailerOverlay() };
    this.weather.force = 0;                                                       // a trailer always has fine weather
    const stop = () => { location.href = location.pathname; };
    window.addEventListener('keydown', stop, { once: true }); window.addEventListener('pointerdown', stop, { once: true });
  }
  private cameraForTrailer() {
    const tr = this.trailer!;
    const at = shotAt(tr.t);
    if (!at) { location.href = location.pathname; return; }
    const sh = SHOTS[at.index];
    if (at.index !== tr.shot) {
      tr.shot = at.index;
      this.teleportTo(sh.spot);
      this.hero.hp = this.hero.maxHp;
      this.synth.setLand(sh.music as any);                                              // every shot has the tune of its land
      this.musicSailing = false;
    }
    this.hero.hp = this.hero.maxHp;
    const h = this.hero, c = trailerCamera(sh, at.k, at.index, tr.t);
    this.camera.position.set(h.x + Math.sin(c.angle) * c.dist, h.y + c.height + Math.sin(tr.t * 0.7) * 0.15, h.z + Math.cos(c.angle) * c.dist);
    this.camera.lookAt(h.x, h.y + c.lookY, h.z);
    this.camera.rotation.z += c.sway;
    this.land.sky.position.set(this.camera.position.x, 0, this.camera.position.z);
    tr.overlay.show(sh, at.index, at.k, Math.min(1, tr.t / TRAILER_SECONDS));
  }

  /** Glowing rings on the places of a "visit" step of the extra storyline. */
  private updateSideMarks(sq: SideQuest | undefined) {
    const s = sq?.current;
    const pts = s && s.kind === 'visit' && s.points ? s.points : [];
    while (this.sideMarks.length < 3) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.12, 6, 24).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.8 }));
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 3, 6), new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.45 })); post.position.y = 1.5; ring.add(post);
      ring.visible = false; this.scene.add(ring); this.sideMarks.push(ring);
    }
    this.sideMarks.forEach((m, i) => {
      const p = pts[i], show = !!sq && !!p && !sq.state.visited[i];
      m.visible = show;
      if (show) { m.position.set(p.x, heightAt(p.x, p.z) + 0.3 + Math.sin(this.time * 3 + i) * 0.1, p.z); m.rotation.y = this.time; }
    });
  }

  renderInfo() { return { calls: this.renderer.info.render.calls, triangles: this.renderer.info.render.triangles, trees: this.land.counts.trees, huts: this.land.counts.huts, landC: this.landC.counts, landZ: this.landZ.counts, landB: this.landB.counts, landD: this.landD.counts, landE: this.landE.counts, landF: this.landF.counts, landG: this.landG.counts, extras: this.extras.counts, life: this.life.counts }; }

  /** Picture sharpness (1 = full). The game lowers it by itself when the computer is slow and raises it again when there is room. */
  quality = 1;
  private basePixelRatio = 1;
  private worstFrameMs = 0;
  private windowWorst = 0;
  private lastFrameAt = 0;
  private qualityCheckAt = 0;
  private recentFps: number[] = [];
  msStep = 0; msSync = 0; msRender = 0;

  /** How the game is running (also for tests): average fps over the last few seconds, longest frame, sharpness. */
  perf() {
    const f = this.recentFps;
    const avg = f.length ? f.reduce((a, b) => a + b, 0) / f.length : this.fpsValue;
    return { fps: this.fpsValue, avgFps: avg, worstFrameMs: this.worstFrameMs, quality: this.quality, pixelRatio: this.renderer.getPixelRatio(), msStep: this.msStep, msSync: this.msSync, msRender: this.msRender };
  }
  resetPerf() { this.recentFps = []; this.worstFrameMs = 0; this.windowWorst = 0; }

  private adaptQuality(now: number) {
    if (now - this.qualityCheckAt < 1500 || this.fpsValue <= 0) return;
    this.qualityCheckAt = now;
    this.recentFps.push(this.fpsValue);
    if (this.recentFps.length > 6) this.recentFps.shift();
    const q = this.quality;
    if (this.fpsValue < 30 && q > 0.35) this.quality = Math.max(0.35, q - 0.15);
    else if (this.fpsValue > 58 && q < 1) this.quality = Math.min(1, q + 0.1);
    if (this.quality !== q) {
      this.renderer.setPixelRatio(this.basePixelRatio * this.quality);
      this.resize();
      this.renderer.render(this.scene, this.camera);   // changing the size clears the canvas: draw again at once so nothing flickers
    }
  }

  private lastOnlineAt = performance.now();
  private lastVrAt = performance.now();
  frame() {
    const now = performance.now();
    if (this.basePixelRatio === 1) this.basePixelRatio = this.renderer.getPixelRatio();
    if (this.lastFrameAt) {
      const ms = now - this.lastFrameAt;
      if (ms > this.worstFrameMs) this.worstFrameMs = ms;
    }
    this.lastFrameAt = now;
    pokiPlay(!this.paused && !this.trailer && !this.travel);
    this.acc += Math.min(0.25, (now - this.last) / 1000);
    this.last = now;
    this.vr?.update(Math.min(0.1, (now - this.lastVrAt) / 1000)); this.lastVrAt = now;
    const t0 = performance.now();
    while (this.acc >= STEP) { this.step(STEP); this.acc -= STEP; }
    const t1 = performance.now();
    { const odt = Math.min(0.1, (now - this.lastOnlineAt) / 1000); this.lastOnlineAt = now; this.online?.update(odt); this.shared?.update(odt); }
    this.syncVisuals();
    const t2 = performance.now();
    this.renderer.render(this.scene, this.camera);
    const t3 = performance.now();
    this.msStep = this.msStep * 0.9 + (t1 - t0) * 0.1; this.msSync = this.msSync * 0.9 + (t2 - t1) * 0.1; this.msRender = this.msRender * 0.9 + (t3 - t2) * 0.1;
    this.frames++;
    this.fpsFrames++;
    if (now - this.fpsStart >= 1000) {
      this.fpsValue = (this.fpsFrames * 1000) / (now - this.fpsStart);
      this.fpsFrames = 0; this.fpsStart = now;
    }
    this.adaptQuality(now);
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
      land: landAt(h.x, h.z),
      gateOpen: this.gateOpen,
      fog: this.scene.fog ? (this.scene.fog as THREE.Fog).color.getHex() : 0,
      travelling: this.travel !== null,
      landCEnabled: this.landCEnabled,
      landZEnabled: this.landZEnabled,
      landBEnabled: this.landBEnabled,
      landDEnabled: this.landDEnabled,
      landEEnabled: this.landEEnabled,
      landFEnabled: this.landFEnabled,
      landGEnabled: this.landGEnabled,
      gateFWestOpen: this.gateFWestOpen,
      gateEWestOpen: this.gateEWestOpen,
      gateDWestOpen: this.gateDWestOpen,
      gateBWestOpen: this.gateBWestOpen,
      gateWestOpen: this.gateWestOpen,
      gateCOpen: this.gateCOpen,
      questStep: this.questStep,
      quest: { ...this.quest.state, completed: this.quest.completed, objective: this.quest.objective().text },
      factories: { rebooted: [...this.factories.rebooted], count: this.factories.count },
      outlawBoss: this.outlawBoss ? { hp: this.outlawBoss.hp, maxHp: this.outlawBoss.maxHp, phase: this.outlawBoss.phase, x: this.outlawBoss.x, z: this.outlawBoss.z, dead: this.outlawBoss.dead, roared: this.outlawBoss.roared } : null,
      captain: this.captain ? { hp: this.captain.hp, maxHp: this.captain.maxHp, phase: this.captain.phase, x: this.captain.x, z: this.captain.z, dead: this.captain.dead, roared: this.captain.roared } : null,
      dragon: this.dragon ? { hp: this.dragon.hp, maxHp: this.dragon.maxHp, phase: this.dragon.phase, x: this.dragon.x, z: this.dragon.z, dead: this.dragon.dead, roared: this.dragon.roared } : null,
      king: this.king ? { hp: this.king.hp, maxHp: this.king.maxHp, phase: this.king.phase, x: this.king.x, z: this.king.z, dead: this.king.dead, roared: this.king.roared } : null,
      mega: this.mega ? { hp: this.mega.hp, maxHp: this.mega.maxHp, phase: this.mega.phase, x: this.mega.x, z: this.mega.z, dead: this.mega.dead, roared: this.mega.roared } : null,
      sparks: this.sparks.length,
      pirateShips: this.pirateShips.map((p) => ({ kind: p.kind, angry: p.angry, x: p.x, z: p.z, hp: p.hp, dead: p.dead })),
      seaMonsters: this.seaMonsters.map((m) => ({ kind: m.kind, x: m.x, z: m.z, hp: m.hp, dead: m.dead })),
      shipUp: { ...this.shipUp }, shipLook: { ...this.shipLook }, rides: { horse: { ...this.rides.horse }, tank: { ...this.rides.tank }, owned: [...this.rides.owned] }, driving: this.driving,
      balls: this.balls.length,
      champion: this.champion ? { hp: this.champion.hp, maxHp: this.champion.maxHp, phase: this.champion.phase, x: this.champion.x, z: this.champion.z, dead: this.champion.dead, roared: this.champion.roared } : null,
      arena: { enabled: this.arena.enabled, phase: this.arena.phase, round: this.arena.round, alive: this.enemies.filter((e) => e.temporary && !e.dead).length },
      trex: this.trex ? { hp: this.trex.hp, maxHp: this.trex.maxHp, phase: this.trex.phase, x: this.trex.x, z: this.trex.z, dead: this.trex.dead, roared: this.trex.roared } : null,
      aba: (() => { const a = this.npcs.find((n) => n.id === 'aba')!; return { x: a.x, z: a.z }; })(),
      stunned: this.hero.stunned,
      muted: this.sounds.muted,
      paused: this.paused,
      pauseOpen: this.menus.pauseOpen,
      playTime: this.playTime,
      tutorial: { active: this.tutorial.active, done: this.tutorialDone, tasks: this.tutorial.tasks },
      introPending: this.introPending,
      sounds: { played: this.sounds.log.filter((e) => e.played).map((e) => e.name), suppressed: this.sounds.log.filter((e) => !e.played).map((e) => e.name) },
      fireLit: this.quest.state.fireLit,
      npcs: this.npcs.map((n) => ({ id: n.id, name: n.name, role: n.role, x: n.x, z: n.z, land: n.land, letter: n.letter })),
      gear: [...this.gear],
      armor: this.hero.armor,
      questStepC: this.questStepC,
      questStepZ: this.questStepZ,
      train: { on: this.trainOn, t: this.trainT, pressed: [...this.trainPressed] },
      race: { phase: this.race.phase, passed: this.race.passed, total: this.race.total, t: this.race.t, rivals: this.race.rivals.map((_, i) => this.race.rivalPlace(i)) },
      side: Object.fromEntries(Object.entries(this.side).map(([id, q]) => [id, { ...q.state, running: q.running, objective: q.objective().text }])),
      mammoth: this.mammoth ? { hp: this.mammoth.hp, maxHp: this.mammoth.maxHp, dead: this.mammoth.dead, x: this.mammoth.x, z: this.mammoth.z, phase: this.mammoth.phase } : null,
      bull: this.bull ? { hp: this.bull.hp, maxHp: this.bull.maxHp, x: this.bull.x, z: this.bull.z } : null,
      questStepB: this.questStepB,
      questB: { ...this.questB.state, completed: this.questB.completed, objective: this.questB.objective().text },
      questD: { ...this.questD.state, completed: this.questD.completed, objective: this.questD.objective().text },
      questE: { ...this.questE.state, completed: this.questE.completed, objective: this.questE.objective().text },
      questF: { ...this.questF.state, completed: this.questF.completed, objective: this.questF.objective().text },
      questG: { ...this.questG.state, completed: this.questG.completed, objective: this.questG.objective().text },
      cannonsVisible: this.cannonMeshes.map((m) => m.visible),
      napoleonBoss: this.napoleonBoss ? { hp: this.napoleonBoss.hp, maxHp: this.napoleonBoss.maxHp, phase: this.napoleonBoss.phase, x: this.napoleonBoss.x, z: this.napoleonBoss.z, dead: this.napoleonBoss.dead, roared: this.napoleonBoss.roared } : null,
      horsesVisible: this.horseMeshes.map((m) => m.visible),
      sailorsVisible: this.sailorMeshes.map((m) => m.visible),
      crownVisible: this.crownMesh.visible,
      runesVisible: this.runeMeshes.map((m) => m.visible),
      chestVisible: this.chestMesh.visible,
      barsVisible: this.barMeshes.map((m) => m.visible),
      questZ: { ...this.questZ.state, completed: this.questZ.completed, objective: this.questZ.objective().text, controlRoomOpen: this.questZ.controlRoomOpen },
      keycardVisible: this.keycardMesh.visible,
      helmetVisible: this.helmetMesh.visible,
      introGiver: this.introGiver,
      questC: { ...this.questC.state, completed: this.questC.completed, objective: this.questC.objective().text },
      dialogue: { open: this.dialogue.open, speaker: this.dialogue.speaker, line: this.dialogue.currentLine },
      shopOpen: this.shopUi.open,
      ground: heightAt(h.x, h.z),
      shadowY: this.shadow.position.y,
      pickups: this.pickups.map((pk) => ({ x: pk.p.x, z: pk.p.z, value: pk.p.value })),
      targets: this.targets.map((t) => ({
        id: t.id, kind: t.kind, x: t.x, z: t.z, hp: t.hp, stunned: t.stunned, stun: t.stunTimer, dead: t.dead,
        phase: t instanceof Enemy ? t.phase : undefined,
      })),
    };
  }
}

export { enemyData };
