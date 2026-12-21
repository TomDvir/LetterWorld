import type { RobotState } from '../quests/robotQuest';
import type { BronzeState } from '../quests/bronzeQuest';
import type { DragonState } from '../quests/dragonQuest';
import type { VoyageState } from '../quests/voyageQuest';
import type { GoldState } from '../quests/goldQuest';
import type { EmpireState } from '../quests/empireQuest';
import { freshSide, type SideState } from '../quests/sideQuest';
import { cleanLook, type Look } from '../hero/look';
import { cleanRides, type RideLooks } from '../hero/rides';
import type { QuestState } from '../quests/questEngine';
import type { GladiatorState } from '../quests/gladiatorQuest';

export const SAVE_KEY = 'letterworld.save.v1';
export const MUTE_KEY = 'letterworld.muted';
const SLOT_NAMES = ['belly', 'head', 'leftArm', 'rightArm', 'leftLeg', 'rightLeg'] as const;

export interface SaveData {
  version: 1;
  savedAt: number;
  startLetter: string;
  /** Which land the hero is in. Old saves have none: that means the Land of A. */
  land: 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'P' | 'Z' | 'I' | 'J' | 'H' | 'K' | 'L' | 'M' | 'N' | 'O' | 'Q' | 'R' | 'S' | 'T' | 'U' | 'V' | 'W' | 'X' | 'Y';
  /** Armour worn all the time (the big Roman shield). Old saves have none. */
  gear: string[];
  /** Armour you own but switched off. Old saves have none: everything is worn. */
  gearOff?: string[];
  /** Name, colour, hat and so on. Old saves have none. */
  look?: Look;
  owned: string[];
  slots: Record<(typeof SLOT_NAMES)[number], string | null>;
  weapons: { owned: string[]; held: string };
  coins: number;
  parts: Record<string, number>;
  quest: QuestState;
  questCompleted: boolean;
  /** The quest of the Land of C. Old saves have none: not started. */
  questC: GladiatorState;
  questCCompleted: boolean;
  /** The quest of the Land of Z. Old saves have none: not started. */
  questZ?: RobotState;
  questZCompleted?: boolean;
  /** The quest of the Land of B. Old saves have none: not started. */
  questB?: BronzeState;
  questBCompleted?: boolean;
  /** The quest of the Land of D. Old saves have none: not started. */
  questD?: DragonState;
  questDCompleted?: boolean;
  /** The quest of the Land of E. Old saves have none: not started. */
  questE?: VoyageState;
  questECompleted?: boolean;
  /** The quest of the Land of F. Old saves have none: not started. */
  questF?: GoldState;
  questFCompleted?: boolean;
  /** The quest of the Land of G. Old saves have none: not started. */
  questG?: EmpireState;
  questGCompleted?: boolean;
  /** The extra storylines, by id (`mammoth`, `bull`, `race`, `train`). Old saves have none: not started. */
  sideQuests?: Record<string, SideState>;
  /** Your own ship: hull, cannons, sails (0 to 3) and how many crewmates (0 to 6). Old saves have none. */
  ship?: { hull: number; guns: number; sails: number; crew: number };
  /** How your ship looks: paint, sails, flag, figurehead (choices) and what you bought. */
  rides?: RideLooks;
  /** Where you last stood in each land (so a trip back puts you there). */
  landSpots?: Record<string, { x: number; z: number }>;
  shipLook?: { paint: number; sail: number; flag: number; figure: number; owned: string[] };
  hero: { x: number; z: number; hp: number };
  aba: { x: number; z: number };
  defeated: { i: number; respawnIn: number }[];
  /** Which factories of the Land of Z are rebooted. Old saves have none. */
  factories?: boolean[];
  tutorialDone: boolean;
  muted: boolean;
  playTime: number;
  defeats: number;
}

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isStr = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length < 40;
const strList = (v: unknown): string[] | null => (Array.isArray(v) && v.every(isStr) ? (v as string[]) : null);

function parseQuestC(q: any): GladiatorState {
  const none: GladiatorState = { step: 0, wolves: 0, bandits: 0, hasHelmet: false, gamesWon: false, championDead: false };
  if (!q || typeof q !== 'object' || !Number.isInteger(q.step) || q.step < 0 || q.step > 6 || !isNum(q.wolves) || !isNum(q.bandits)) return none;
  for (const k of ['hasHelmet', 'gamesWon', 'championDead']) if (typeof q[k] !== 'boolean') return none;
  return { step: q.step, wolves: Math.min(3, Math.max(0, Math.floor(q.wolves))), bandits: Math.min(3, Math.max(0, Math.floor(q.bandits))), hasHelmet: q.hasHelmet, gamesWon: q.gamesWon, championDead: q.championDead };
}

function parseQuestZ(q: any): RobotState {
  const none: RobotState = { step: 0, robots: 0, factories: [false, false, false], hasKey: false, megaDead: false };
  if (!q || typeof q !== 'object' || !Number.isInteger(q.step) || q.step < 0 || q.step > 6 || !isNum(q.robots)) return none;
  return { step: q.step, robots: Math.min(3, Math.max(0, Math.floor(q.robots))), factories: [0, 1, 2].map((i) => Array.isArray(q.factories) && q.factories[i] === true), hasKey: q.hasKey === true, megaDead: q.megaDead === true };
}

function parseQuestB(q: any): BronzeState {
  const none: BronzeState = { step: 0, bears: 0, thieves: 0, hasChest: false, bars: [false, false, false], kingDead: false };
  if (!q || typeof q !== 'object' || !Number.isInteger(q.step) || q.step < 0 || q.step > 6 || !isNum(q.bears) || !isNum(q.thieves)) return none;
  return { step: q.step, bears: Math.min(3, Math.max(0, Math.floor(q.bears))), thieves: Math.min(3, Math.max(0, Math.floor(q.thieves))), hasChest: q.hasChest === true, bars: [0, 1, 2].map((i) => Array.isArray(q.bars) && q.bars[i] === true), kingDead: q.kingDead === true };
}

function parseQuestD(q: any): DragonState {
  const none: DragonState = { step: 0, goblins: 0, knights: 0, hasCrown: false, runes: [false, false, false], dragonDead: false };
  if (!q || typeof q !== 'object' || !Number.isInteger(q.step) || q.step < 0 || q.step > 6 || !isNum(q.goblins) || !isNum(q.knights)) return none;
  return { step: q.step, goblins: Math.min(3, Math.max(0, Math.floor(q.goblins))), knights: Math.min(3, Math.max(0, Math.floor(q.knights))), hasCrown: q.hasCrown === true, runes: [0, 1, 2].map((i) => Array.isArray(q.runes) && q.runes[i] === true), dragonDead: q.dragonDead === true };
}

function parseQuestE(q: any): VoyageState {
  const none: VoyageState = { step: 0, sailors: [false, false, false], pirates: 0, captainDead: false };
  if (!q || typeof q !== 'object' || !Number.isInteger(q.step) || q.step < 0 || q.step > 6 || !isNum(q.pirates)) return none;
  return { step: q.step, sailors: [0, 1, 2].map((i) => Array.isArray(q.sailors) && q.sailors[i] === true), pirates: Math.min(5, Math.max(0, Math.floor(q.pirates))), captainDead: q.captainDead === true };
}

function parseQuestF(q: any): GoldState {
  const none: GoldState = { step: 0, horses: [false, false, false], outlaws: 0, bossDead: false };
  if (!q || typeof q !== 'object' || !Number.isInteger(q.step) || q.step < 0 || q.step > 6 || !isNum(q.outlaws)) return none;
  return { step: q.step, horses: [0, 1, 2].map((i) => Array.isArray(q.horses) && q.horses[i] === true), outlaws: Math.min(5, Math.max(0, Math.floor(q.outlaws))), bossDead: q.bossDead === true };
}

function parseQuestG(q: any): EmpireState {
  const none: EmpireState = { step: 0, cannons: [false, false, false], soldiers: 0, bossDead: false };
  if (!q || typeof q !== 'object' || !Number.isInteger(q.step) || q.step < 0 || q.step > 6 || !isNum(q.soldiers)) return none;
  return { step: q.step, cannons: [0, 1, 2].map((i) => Array.isArray(q.cannons) && q.cannons[i] === true), soldiers: Math.min(5, Math.max(0, Math.floor(q.soldiers))), bossDead: q.bossDead === true };
}

function parseShip(q: any): { hull: number; guns: number; sails: number; crew: number } {
  const lv = (v: any, max: number) => Number.isInteger(v) ? Math.max(0, Math.min(max, v)) : 0;
  return { hull: lv(q?.hull, 3), guns: lv(q?.guns, 3), sails: lv(q?.sails, 3), crew: lv(q?.crew, 6) };
}

function parseLook(q: any): { paint: number; sail: number; flag: number; figure: number; owned: string[] } {
  const ix = (v: any, n: number) => Number.isInteger(v) && v >= 0 && v < n ? v : 0;
  return { paint: ix(q?.paint, 7), sail: ix(q?.sail, 6), flag: ix(q?.flag, 4), figure: ix(q?.figure, 4), owned: Array.isArray(q?.owned) ? q.owned.filter((k: any) => typeof k === 'string' && /^(paint|sail|flag|figure)\d$/.test(k)).slice(0, 30) : [] };
}

function parseSide(q: any): Record<string, SideState> {
  const out: Record<string, SideState> = {};
  if (q && typeof q === 'object') for (const id of ['mammoth', 'bull', 'sword', 'watch', 'harvest', 'messenger', 'tournament', 'treasure', 'alarm', 'cub', 'bridge', 'aqueduct', 'feast', 'robodog', 'bread', 'parrot', 'cattle', 'lostmine', 'robbery', 'pirate', 'p_parrot', 'p_ghost', 'p_pearls', 'isle_skull', 'isle_serpent', 'isle_kraken', 'isle_fires', 'isle_shells', 'isle_anchor', 'isle_captain', 'garden', 'stargazer', 'beacons', 'race', 'train', 'war', 'i_nurse', 'i_pilot', 'i_tank', 'i_cook', 'i_lookout', 'shogun', 'j_tea', 'j_dojo', 'j_pots', 'j_lamps', 'j_kite', 'hakoa', 'h_surf', 'h_flowers', 'h_canoe', 'h_tiki', 'h_nets', 'h_turtles', 'kragor', 'k_joust', 'k_forge', 'k_fish', 'k_watch', 'k_bread', 'k_sheep', 'lorcan', 'l_pearls', 'l_kelp', 'l_bubbles', 'l_lamps', 'l_shells', 'l_fish', 'mauler', 'm_rocks', 'm_ore', 'm_solar', 'm_radar', 'm_fuel', 'm_bunnies', 'norgul', 'n_sleds', 'n_logs', 'n_fishing', 'n_lights', 'n_mittens', 'n_pups', 'orrin', 'o_baskets', 'o_pumpkins', 'o_ducks', 'o_candles', 'o_honey', 'o_owlets', 'qazar', 'q_jars', 'q_tablets', 'q_lotus', 'q_torches', 'q_scrolls', 'q_cats', 'rokko', 'r_fruit', 'r_orchids', 'r_paddles', 'r_crystals', 'r_frogs', 'r_monkeys', 'sabu', 's_gourds', 's_fruit', 's_feathers', 's_fires', 's_beads', 's_giraffes', 'tobor', 't_teddies', 't_carriages', 't_ducks', 't_keys', 't_puzzles', 't_cars', 'ulgor', 'u_rubies', 'u_lanterns', 'u_carts', 'u_picks', 'u_mushrooms', 'u_nuggets', 'valdor', 'v_sheep', 'v_horns', 'v_boats', 'v_shields', 'v_amber', 'v_ravens', 'wyndrel', 'w_toads', 'w_books', 'w_brooms', 'w_wands', 'w_cats', 'w_balls', 'xarg', 'x_crystals', 'x_pods', 'x_probes', 'x_gadgets', 'x_slimes', 'x_samples', 'yarok', 'y_yaks', 'y_scarves', 'y_sleds', 'y_ropes', 'y_kettles', 'y_dumplings']) {
    const s = q[id]; if (!s || typeof s !== 'object' || !Number.isInteger(s.step) || s.step < 0 || s.step > 12) { out[id] = freshSide(); continue; }
    out[id] = { step: s.step, progress: isNum(s.progress) ? Math.max(0, Math.min(9, Math.floor(s.progress))) : 0, visited: [0, 1, 2].map((i) => Array.isArray(s.visited) && s.visited[i] === true), done: s.done === true };
  }
  for (const id of ['mammoth', 'bull', 'sword', 'watch', 'harvest', 'messenger', 'tournament', 'treasure', 'alarm', 'cub', 'bridge', 'aqueduct', 'feast', 'robodog', 'bread', 'parrot', 'cattle', 'lostmine', 'robbery', 'pirate', 'p_parrot', 'p_ghost', 'p_pearls', 'isle_skull', 'isle_serpent', 'isle_kraken', 'isle_fires', 'isle_shells', 'isle_anchor', 'isle_captain', 'garden', 'stargazer', 'beacons', 'race', 'train', 'war', 'i_nurse', 'i_pilot', 'i_tank', 'i_cook', 'i_lookout']) out[id] ??= freshSide();
  return out;
}

/** Reads and checks save text. Returns null for anything that is not a valid version 1 save (never throws). */
export function parseSave(text: string | null): SaveData | null {
  if (!text) return null;
  let d: any;
  try { d = JSON.parse(text); } catch { return null; }
  if (!d || typeof d !== 'object' || d.version !== 1) return null;
  const owned = strList(d.owned), wOwned = strList(d.weapons?.owned);
  if (!isStr(d.startLetter) || !owned || !wOwned || !isStr(d.weapons?.held) || !wOwned.includes(d.weapons.held)) return null;
  if (!isNum(d.coins) || d.coins < 0 || !isNum(d.hero?.x) || !isNum(d.hero?.z) || !isNum(d.hero?.hp)) return null;
  if (!d.slots || typeof d.slots !== 'object') return null;
  const slots: any = {};
  for (const s of SLOT_NAMES) {
    const v = d.slots[s];
    if (v !== null && !isStr(v)) return null;
    slots[s] = v ?? null;
  }
  const q = d.quest;
  if (!q || !Number.isInteger(q.step) || q.step < 0 || q.step > 6 || !isNum(q.meat) || !isNum(q.catsKilled)) return null;
  for (const k of ['abaRescued', 'abaHome', 'hasSpark', 'trexDead', 'fireLit']) if (typeof q[k] !== 'boolean') return null;
  const parts: Record<string, number> = {};
  if (d.parts && typeof d.parts === 'object') for (const [k, v] of Object.entries(d.parts)) if (isNum(v) && v > 0) parts[k] = Math.floor(v as number);
  const defeated = Array.isArray(d.defeated) ? d.defeated.filter((e: any) => Number.isInteger(e?.i) && isNum(e?.respawnIn)) : [];
  return {
    version: 1, savedAt: isNum(d.savedAt) ? d.savedAt : 0, factories: [0, 1, 2].map((i) => Array.isArray(d.factories) && d.factories[i] === true), startLetter: d.startLetter, land: d.land === 'Y' ? 'Y' : d.land === 'X' ? 'X' : d.land === 'W' ? 'W' : d.land === 'V' ? 'V' : d.land === 'U' ? 'U' : d.land === 'T' ? 'T' : d.land === 'S' ? 'S' : d.land === 'R' ? 'R' : d.land === 'Q' ? 'Q' : d.land === 'O' ? 'O' : d.land === 'N' ? 'N' : d.land === 'M' ? 'M' : d.land === 'L' ? 'L' : d.land === 'K' ? 'K' : d.land === 'H' ? 'H' : d.land === 'J' ? 'J' : d.land === 'I' ? 'I' : d.land === 'C' ? 'C' : d.land === 'Z' ? 'Z' : d.land === 'B' ? 'B' : d.land === 'D' ? 'D' : d.land === 'E' ? 'E' : d.land === 'G' ? 'G' : d.land === 'P' ? 'P' : d.land === 'F' ? 'F' : 'A', gear: Array.isArray(d.gear) ? d.gear.filter(isStr) : [], gearOff: Array.isArray(d.gearOff) ? d.gearOff.filter(isStr) : [], look: cleanLook(d.look), owned, slots, weapons: { owned: wOwned, held: d.weapons.held },
    coins: Math.floor(d.coins), parts,
    quest: { step: q.step, meat: q.meat, catsKilled: q.catsKilled, abaRescued: q.abaRescued, abaHome: q.abaHome, hasSpark: q.hasSpark, trexDead: q.trexDead, fireLit: q.fireLit },
    questCompleted: !!d.questCompleted,
    questC: parseQuestC(d.questC), questCCompleted: !!d.questCCompleted, questZ: parseQuestZ(d.questZ), questZCompleted: !!d.questZCompleted, questB: parseQuestB(d.questB), questBCompleted: !!d.questBCompleted, questD: parseQuestD(d.questD), questDCompleted: !!d.questDCompleted, questE: parseQuestE(d.questE), questECompleted: !!d.questECompleted, questF: parseQuestF(d.questF), questFCompleted: !!d.questFCompleted, questG: parseQuestG(d.questG), questGCompleted: !!d.questGCompleted, sideQuests: parseSide(d.sideQuests), ship: parseShip(d.ship), shipLook: parseLook(d.shipLook), rides: cleanRides(d.rides), landSpots: parseSpots(d.landSpots),
    hero: { x: d.hero.x, z: d.hero.z, hp: d.hero.hp },
    aba: isNum(d.aba?.x) && isNum(d.aba?.z) ? { x: d.aba.x, z: d.aba.z } : { x: -45, z: 146 },
    defeated, tutorialDone: !!d.tutorialDone, muted: !!d.muted, playTime: isNum(d.playTime) ? d.playTime : 0, defeats: isNum(d.defeats) ? d.defeats : 0,
  };
}

// ----- browser storage (every access is protected: private windows can refuse it) -----
export function readSave(): SaveData | null {
  try { return parseSave(localStorage.getItem(SAVE_KEY)); } catch { return null; }
}
export function writeSave(d: SaveData): boolean {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(d)); return true; } catch { return false; }
}
export function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch { /* nothing to do */ } }
export const hasSave = () => readSave() !== null;
export function readMuted(): boolean { try { return localStorage.getItem(MUTE_KEY) === '1'; } catch { return false; } }
export function writeMuted(m: boolean) { try { localStorage.setItem(MUTE_KEY, m ? '1' : '0'); } catch { /* nothing to do */ } }

/** Where you last stood in each land. Anything odd is dropped. */
function parseSpots(v: unknown): Record<string, { x: number; z: number }> {
  const out: Record<string, { x: number; z: number }> = {};
  if (!v || typeof v !== 'object') return out;
  for (const [k, p] of Object.entries(v as Record<string, any>)) {
    if (/^[A-Z]$/.test(k) && Number.isFinite(p?.x) && Number.isFinite(p?.z) && Math.abs(p.x) < 1e5 && Math.abs(p.z) < 1e5) out[k] = { x: p.x, z: p.z };
  }
  return out;
}
