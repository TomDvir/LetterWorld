import { LAND_WAKE } from '../world/lands';
import { chooseRide } from '../hero/rides';
import { chooseLook } from '../combat/pirateShips';
import { PORTAL_I } from '../world/landI';
import { PORTAL_J } from '../world/landJ';
import { PORTAL_H } from '../world/landH';
import { PORTAL_K } from '../world/landK';
import { PORTAL_L } from '../world/landL';
import { PORTAL_M } from '../world/landM';
import { PORTAL_N } from '../world/landN';
import { PORTAL_O } from '../world/landO';
import { PORTAL_Q } from '../world/landQ';
import { PORTAL_R } from '../world/landR';
import { PORTAL_S } from '../world/landSafari';
import { PORTAL_T } from '../world/landT';
import { PORTAL_U } from '../world/landU';
import { PORTAL_V } from '../world/landV';
import { PORTAL_W } from '../world/landW';
import { PORTAL_X } from '../world/landX';
import { PORTAL_Y } from '../world/landY';
import * as THREE from 'three';
import type { Game } from '../game';
import { factoryButton } from '../world/cityZ';
import { TELEPORTS } from '../world/zones';
import { houseSitesD } from '../world/placesD';
import { animationCount } from '../gfx/anim';
import { SIDE as SIDE_PLACES } from '../world/sidePlaces';
import { inCrown, overlaps } from '../world/colliders';
import { heightAt as groundAt } from '../world/terrain';
import { HILLFORT_GAP, hutSites } from '../world/placesB';
import { HILLFORT } from '../world/terrain';

/** window.__lw: lets automatic tests look at and steer the game. */
export function installTestApi(game: Game, extra: Record<string, unknown> = {}) {
  (window as any).__lw = {
    ready: true,
    state: () => game.state(),
    pressT: () => { game.toggleTank(); return { driving: game.driving, riding: game.riding, speedMul: game.hero.speedMul, armor: game.hero.armor }; },
    fireTank: () => game.attack(),
    chooseRide: (ride: 'horse' | 'tank', kind: string, idx: number) => { const r = chooseRide(game.rides, ride, kind, idx, game.coins); if (r.ok) game.coins -= r.cost; if (ride === 'horse') game.makeHorse(); else { (game as any).tankKey = ''; if (game.driving) game.makeTank(); } return r; },
    rides: () => ({ horse: { ...game.rides.horse }, tank: { ...game.rides.tank }, owned: [...game.rides.owned], tankVisible: !!game.tankMesh?.visible }),
    pressH: () => { game.pressH(); return { riding: game.riding, sailing: game.sailingShip }; },
    sailState: () => ({ sailing: game.sailingShip, ship: !!game.shipMesh?.visible }),
    ride: (on: boolean) => { game.toggleRide(on); return game.riding; },
    horseState: () => ({ riding: game.riding, speed: game.hero.speedMul, pos: game.horsePos.map((p: any) => ({ ...p })), visible: game.horseMeshes.map((m: any) => m.visible) }),
    setLook: (p: Record<string, unknown>) => { Object.assign(game.visual.look, p); game.visual.rebuild(); },
    getLook: () => ({ ...game.visual.look }),
    teleport: (x: number, z: number) => { game.hero.teleport(x, z); game.syncVisuals(); },
    advance: (s: number) => game.advance(s),
    giveLetter: (l: string) => game.giveLetter(l),
    equip: (slot: any, l: string) => game.equip(slot, l),
    unequip: (slot: any) => game.unequip(slot),
    spawnDummy: (x: number, z: number) => game.spawnDummy(x, z),
    useAbility: (slot: any) => game.abilities.use(slot),
    useKey: (n: number) => game.abilities.useKey(n),
    damageHero: (n: number) => game.hero.takeDamage(n),
    healHero: () => { game.hero.hp = game.hero.maxHp; },
    spawnEnemy: (type: any, x: number, z: number) => game.spawnEnemy(type, x, z),
    spawnEnemyNear: (type: any, dx: number, dz: number) => game.spawnEnemy(type, game.hero.x + dx, game.hero.z + dz),
    attack: (aimAtNearest = false) => game.attack(aimAtNearest),
    killNearestEnemy: () => game.killNearestEnemy(),
    giveCoins: (n: number) => game.giveCoins(n),
    giveWeapon: (id: any) => game.giveWeapon(id),
    holdWeapon: (id: any) => game.holdWeapon(id),
    teleportTo: (name: string) => game.teleportTo(name),
    renderInfo: () => game.renderInfo(),
    givePart: (part: string, n = 1) => { game.parts[part] = (game.parts[part] ?? 0) + n; },
    standNear: (id: string) => { const n = game.npcs.find((x) => x.id === id)!; game.hero.teleport(n.x + 1.8, n.z + 1.8); game.syncVisuals(); return !!n; },
    setQuestStep: (n: number) => { game.questStep = n; },
    save: () => game.saveGame(),
    toggleMute: () => game.toggleMute(),
    clearSoundLog: () => { game.sounds.log.length = 0; },
    soundCount: (n: string) => game.sounds.count(n as any),
    openPause: () => game.openPause(), closePause: () => game.closePause(false),
    setQuestStepC: (n: number) => { game.questStepC = n; },
    setSideStep: (id: string, n: number) => { game.side[id].jumpTo(n); },
    hurtMammoth: (n: number) => { game.mammoth?.takeDamage(n); },
    baron: () => game.baron ? { hp: game.baron.hp, dead: game.baron.dead, x: game.baron.x, z: game.baron.z } : null,
    shogun: () => game.shogun ? { hp: game.shogun.hp, dead: game.shogun.dead, x: game.shogun.x, z: game.shogun.z } : null,
    hurtShogun: (n: number) => { game.shogun?.takeDamage(n); },
    portalJ: () => PORTAL_J,
    hakoa: () => game.hakoa ? { hp: game.hakoa.hp, dead: game.hakoa.dead, x: game.hakoa.x, z: game.hakoa.z } : null,
    hurtHakoa: (n: number) => { game.hakoa?.takeDamage(n); },
    portalH: () => PORTAL_H,
    portalK: () => PORTAL_K,
    portalL: () => PORTAL_L,
    portalM: () => PORTAL_M,
    portalN: () => PORTAL_N,
    portalO: () => PORTAL_O,
    portalQ: () => PORTAL_Q,
    portalR: () => PORTAL_R,
    portalS: () => PORTAL_S,
    portalT: () => PORTAL_T,
    portalU: () => PORTAL_U,
    portalV: () => PORTAL_V,
    portalW: () => PORTAL_W,
    portalX: () => PORTAL_X,
    portalY: () => PORTAL_Y,
    yarok: () => game.yarok ? { hp: game.yarok.hp, dead: game.yarok.dead, x: game.yarok.x, z: game.yarok.z } : null,
    hurtYarok: (n: number) => { game.yarok?.takeDamage(n); },
    xarg: () => game.xarg ? { hp: game.xarg.hp, dead: game.xarg.dead, x: game.xarg.x, z: game.xarg.z } : null,
    hurtXarg: (n: number) => { game.xarg?.takeDamage(n); },
    wyndrel: () => game.wyndrel ? { hp: game.wyndrel.hp, dead: game.wyndrel.dead, x: game.wyndrel.x, z: game.wyndrel.z } : null,
    hurtWyndrel: (n: number) => { game.wyndrel?.takeDamage(n); },
    valdor: () => game.valdor ? { hp: game.valdor.hp, dead: game.valdor.dead, x: game.valdor.x, z: game.valdor.z } : null,
    hurtValdor: (n: number) => { game.valdor?.takeDamage(n); },
    ulgor: () => game.ulgor ? { hp: game.ulgor.hp, dead: game.ulgor.dead, x: game.ulgor.x, z: game.ulgor.z } : null,
    hurtUlgor: (n: number) => { game.ulgor?.takeDamage(n); },
    tobor: () => game.tobor ? { hp: game.tobor.hp, dead: game.tobor.dead, x: game.tobor.x, z: game.tobor.z } : null,
    hurtTobor: (n: number) => { game.tobor?.takeDamage(n); },
    sabu: () => game.sabu ? { hp: game.sabu.hp, dead: game.sabu.dead, x: game.sabu.x, z: game.sabu.z } : null,
    hurtSabu: (n: number) => { game.sabu?.takeDamage(n); },
    rokko: () => game.rokko ? { hp: game.rokko.hp, dead: game.rokko.dead, x: game.rokko.x, z: game.rokko.z } : null,
    hurtRokko: (n: number) => { game.rokko?.takeDamage(n); },
    qazar: () => game.qazar ? { hp: game.qazar.hp, dead: game.qazar.dead, x: game.qazar.x, z: game.qazar.z } : null,
    hurtQazar: (n: number) => { game.qazar?.takeDamage(n); },
    orrin: () => game.orrin ? { hp: game.orrin.hp, dead: game.orrin.dead, x: game.orrin.x, z: game.orrin.z } : null,
    hurtOrrin: (n: number) => { game.orrin?.takeDamage(n); },
    norgul: () => game.norgul ? { hp: game.norgul.hp, dead: game.norgul.dead, x: game.norgul.x, z: game.norgul.z } : null,
    hurtNorgul: (n: number) => { game.norgul?.takeDamage(n); },
    mauler: () => game.mauler ? { hp: game.mauler.hp, dead: game.mauler.dead, x: game.mauler.x, z: game.mauler.z } : null,
    hurtMauler: (n: number) => { game.mauler?.takeDamage(n); },
    lorcan: () => game.lorcan ? { hp: game.lorcan.hp, dead: game.lorcan.dead, x: game.lorcan.x, z: game.lorcan.z } : null,
    hurtLorcan: (n: number) => { game.lorcan?.takeDamage(n); },
    kragor: () => game.kragor ? { hp: game.kragor.hp, dead: game.kragor.dead, x: game.kragor.x, z: game.kragor.z } : null,
    hurtKragor: (n: number) => { game.kragor?.takeDamage(n); },
    hurtBaron: (n: number) => { game.baron?.takeDamage(n); },
    hurtBull: (n: number) => { game.bull?.takeDamage(n); },
    setQuestStepB: (n: number) => { game.questStepB = n; },
    setQuestStepD: (n: number) => { game.questStepD = n; },
    npcMark: (id: string) => !!game.npcViews.find((n) => n.npc.id === id)?.hasQuestMark,
    sideBoxVisible: () => (document.getElementById('side-text') !== null) && (document.getElementById('side-text')!.parentElement!.style.display !== 'none'),
    animationCount: () => animationCount(),
    heroPose: () => { const m = game.heroMesh; return { rx: m.rotation.x, rz: m.rotation.z, sx: m.scale.x, sy: m.scale.y }; },
    npcPose: (id: string) => { const v = game.npcViews.find((n) => n.npc.id === id); const b = (v as any).body; return { rz: b.rotation.z, y: b.position.y, sy: b.scale.y }; },
    hideHero: (b: boolean) => { game.heroHiddenForPictures = b; game.shadow.visible = !b; },
    npcStats: () => game.npcViews.map((v) => {
      const body = (v as any).body as THREE.Object3D; let meshes = 0, tris = 0, finite = true, minY = 9, maxY = -9;
      const box = new THREE.Box3().setFromObject(body); const gy = groundAt(v.npc.x, v.npc.z); minY = box.min.y - gy; maxY = box.max.y - gy;   // measured from the ground under the person (hills do not count)
      body.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; meshes++; const p = m.geometry.getAttribute('position'); tris += (m.geometry.index ? m.geometry.index.count : p.count) / 3; for (let i = 0; i < p.count; i++) if (!Number.isFinite(p.getX(i) + p.getY(i) + p.getZ(i))) { finite = false; break; } });
      return { id: v.npc.id, meshes, tris: Math.round(tris), finite, minY, maxY };
    }),
    housesD: () => houseSitesD(),
    hasNpc: (id: string) => game.npcs.some((n) => n.id === id),
    sidePlaces: () => SIDE_PLACES,
    waveAlive: () => game.waveCount(),
    killWaveEnemy: () => game.killWaveEnemy(),
    setQuestStepF: (n: number) => { game.questStepF = n; },
    hurtSeaMonster: (i: number, n: number) => { game.seaMonsters[i]?.hurt(n); },
    chooseLook: (kind: any, idx: number) => game.shipLook && (() => { const r = chooseLook(game.shipLook, kind, idx, game.coins); game.coins -= r.cost; (game as any).refreshHeroShip?.(); return r; })(),
    setShipUp: (u: { hull: number; guns: number; sails: number; crew: number }) => { game.shipUp = { ...u }; },
    hurtPirateShip: (i: number, n: number) => { game.pirateShips[i]?.hurt(n, true); },
    setQuestStepG: (n: number) => { game.questStepG = n; },
    hurtNapoleon: (n: number) => { game.napoleonBoss?.takeDamage(n); },
    hurtFargo: (n: number) => { game.outlawBoss?.takeDamage(n); },
    setQuestStepE: (n: number) => { game.questStepE = n; },
    hurtCaptain: (n: number) => { game.captain?.takeDamage(n); },
    hurtDragon: (n: number) => { game.dragon?.takeDamage(n); },
    setQuestStepZ: (n: number) => { game.questStepZ = n; },
    setArenaEnabled: (b: boolean) => { game.arena.enabled = b; },
    resetArena: () => game.arena.reset(),
    spawnChampion: () => { game.spawnChampion(); },
    hurtChampion: (n: number) => { game.champion?.takeDamage(n); },
    interact: () => game.interact(),
    /** Which drawn things are in view right now, grouped by what they are (finding what costs drawing time). */
    visibleMeshes: () => { const out: Record<string, number> = {}; game.scene.traverse((o: any) => { if (o.isMesh && o.visible) { let v = true, p = o.parent; while (p) { if (!p.visible) v = false; p = p.parent; } if (v) { const k = (o.isInstancedMesh ? 'inst:' : '') + (o.material?.map ? 'tex' : o.material?.vertexColors ? 'vc' : 'plain'); out[k] = (out[k] ?? 0) + 1; } } }); return out; },
    teleportNames: () => Object.keys(TELEPORTS),
    /** Is the hero standing inside a tree, building or other solid thing? */
    ensureLand: (id: string) => game.ensureLand(id),
    wakeOf: (id: string) => (LAND_WAKE as any)[id],
    heroStuck: () => overlaps(game.hero.x, game.hero.z, 0.5),
    carCircles: () => game.landZ.carCircles().map((c) => ({ ...c })),
    hutSite: () => hutSites()[0],
    hillfortGate: () => ({ cx: HILLFORT.x, cz: HILLFORT.z, x: HILLFORT.x + Math.cos(HILLFORT_GAP) * 24, z: HILLFORT.z + Math.sin(HILLFORT_GAP) * 24, dx: -Math.cos(HILLFORT_GAP), dz: -Math.sin(HILLFORT_GAP) }),
    spawnKing: () => { game.spawnKing(); },
    hurtKing: (n: number) => { game.king?.takeDamage(n); },
    blockedAt: (x: number, z: number) => overlaps(x, z, 0.5),
    /** Is the camera sitting inside the leaves of a tree right now? */
    cameraInLeaves: () => { const c = game.camera.position; return inCrown(c.x, c.z, c.y - groundAt(c.x, c.z), 0.3); },
    armorPieces: () => game.armorGroup.children.filter((c) => c.userData.piece).length,
    giveGear: (id: string) => { game.gear.add(id); game.refreshArmor(); },
    setWeather: (v: number | null, kind?: string) => { game.weather.force = v; game.weather.forceKind = (kind as any) ?? null; },
    weatherState: () => ({ on: game.weather.lines.visible, intensity: game.weather.intensity, kind: game.weather.kind }),
    trainX: () => game.landZ.train.getX(),
    portalI: () => PORTAL_I,
    travelLands: () => game.travelLands(),
    travelTo: (id: string) => game.travelTo(id as any),
    musicLand: () => (game.synth as any).land,
    spawnMega: () => { game.spawnMega(); },
    hurtMega: (n: number) => { game.mega?.takeDamage(n); },
    pressButton: (i: number) => game.pressFactoryButton(i),
    standNearButton: (i: number) => { const b = factoryButton(i); game.hero.teleport(b.x + 1.5, b.z + 1.5); game.syncVisuals(); },
    spawnTrex: () => { game.spawnTrex(); },
    hurtTrex: (n: number) => { game.trex?.takeDamage(n); },
    setCamera: (yaw: number, pitch: number) => { game.rig.yaw = yaw; game.rig.pitch = pitch; game.syncVisuals(); },
    setKey: (code: string, down: boolean) => game.input.setKey(code, down),
    fps: () => game.fpsValue,
    perf: () => game.perf(),
    resetPerf: () => game.resetPerf(),
    online: () => { const o = game.online; return o ? { status: o.net.status, id: o.net.id, host: o.net.host, room: o.net.room, count: o.count, remotes: [...o.remotes.values()].map((r) => ({ id: r.pid, name: r.name, land: r.land, x: r.x, z: r.z, ride: r.ride, visible: r.root.visible, ready: r.ready })) } : null; },
    sharedEnemy: (netId: string) => { const e = game.enemies.find((x) => x.netId === netId); return e ? { netId: e.netId, type: e.type, x: e.x, z: e.z, hp: e.hp, dead: e.dead, puppet: e.puppet, owner: e.ownerPid } : null; },
    hitSharedEnemy: (netId: string, n: number) => { const e = game.enemies.find((x) => x.netId === netId); if (e) e.takeDamage(n); return !!e; },
    firstEnemyNear: (x: number, z: number) => { let b: any = null, bd = 1e9; for (const e of game.enemies) { if (!e.netId || !e.isDefault || e.dead) continue; const d = Math.hypot(e.x - x, e.z - z); if (d < bd) { bd = d; b = e; } } return b ? { netId: b.netId, x: b.x, z: b.z } : null; },
    sharedBosses: () => game.enemies.filter((e) => e.netId && !e.isDefault).map((e) => ({ netId: e.netId, type: e.type, puppet: e.puppet, hp: e.hp, dead: e.dead })),
    tradeAsk: (id: number) => game.online?.trade.ask(id),
    owned: () => ({ coins: game.coins, weapons: [...game.weapons.owned], held: game.weapons.held, parts: { ...game.parts } }),
    weaponInView: () => game.weaponPivot.parent === game.camera && game.weaponPivot.children.length > 0,
    vr: () => game.vr?.info() ?? null,
    armorWorn: () => [...game.worn()],
    weaponShown: () => game.weaponPivot.visible,
    friendHost: () => game.startOnline().hostFriend(),
    friendJoin: (c: string) => game.startOnline().joinFriend(c),
    vrEnter: () => game.vr?.enter(),
    setFirstPerson: (on: boolean) => game.setFirstPerson(on),
    cameraPos: () => ({ x: game.camera.position.x, y: game.camera.position.y, z: game.camera.position.z, heroVisible: game.heroMesh.visible }),
    chat: (text: string) => game.online?.net.send({ t: 'chat', text }),
    chatLog: () => [...document.querySelectorAll('#chatlog div')].map((d) => d.textContent),
    hitPlayerNearest: (n: number) => { const o = game.online; const r = o && [...o.remotes.values()][0]; if (r) r.takeDamage(n); return !!r; },
    ...extra,
  };
}
