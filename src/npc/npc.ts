import npcData from '../data/npcs.json';
import npcDataC from '../data/npcs-c.json';
import npcDataZ from '../data/npcs-z.json';
import npcDataB from '../data/npcs-b.json';
import npcDataD from '../data/npcs-d.json';
import npcDataE from '../data/npcs-e.json';
import npcDataF from '../data/npcs-f.json';
import npcDataG from '../data/npcs-g.json';
import npcDataP from '../data/npcs-p.json';
import npcDataI from '../data/npcs-i.json';
import npcDataJ from '../data/npcs-j.json';
import npcDataH from '../data/npcs-h.json';
import npcDataK from '../data/npcs-k.json';
import npcDataL from '../data/npcs-l.json';
import npcDataM from '../data/npcs-m.json';
import npcDataN from '../data/npcs-n.json';
import npcDataO from '../data/npcs-o.json';
import npcDataQ from '../data/npcs-q.json';
import npcDataR from '../data/npcs-r.json';
import npcDataS from '../data/npcs-s.json';
import npcDataT from '../data/npcs-t.json';
import npcDataU from '../data/npcs-u.json';
import npcDataV from '../data/npcs-v.json';
import npcDataW from '../data/npcs-w.json';
import npcDataX from '../data/npcs-x.json';
import npcDataY from '../data/npcs-y.json';
import { landAt, type LandId } from '../world/lands';

export interface Dialogue { steps: number[]; lines: string[]; shop?: boolean }
export interface NpcData { id: string; name: string; role: string; x: number; z: number; color: number; scale: number; dialogues: Dialogue[]; letter?: string }

export const TALK_RADIUS = 3.8;

/** A person in the world. All people in the Land of A are the letter A and have names that start with A. */
export class Npc {
  id: string; name: string; role: string; x: number; z: number; color: number; scale: number;
  dialogues: Dialogue[];
  /** The letter this person is (everyone in a land is that land's letter). */
  letter: string;
  land: LandId;

  constructor(d: NpcData) {
    this.id = d.id; this.name = d.name; this.role = d.role; this.x = d.x; this.z = d.z;
    this.color = d.color; this.scale = d.scale; this.dialogues = d.dialogues;
    this.letter = d.letter ?? 'A';
    this.land = landAt(d.x, d.z);
  }

  /** What this person says for the current quest step (0 = quest not started, 6 = finished). */
  dialogueFor(questStep: number): Dialogue {
    return this.dialogues.find((d) => questStep >= d.steps[0] && questStep <= d.steps[1]) ?? this.dialogues[0];
  }

  canTalk(x: number, z: number) { return Math.hypot(x - this.x, z - this.z) <= TALK_RADIUS; }
}

/** The people of the Land of A. */
export function loadNpcs(): Npc[] { return (npcData as NpcData[]).map((d) => new Npc(d)); }
/** The people of the Land of C (every name starts with C). */
export function loadNpcsC(): Npc[] { return (npcDataC as NpcData[]).map((d) => new Npc(d)); }
/** The people of the Land of Z (every name starts with Z). */
export function loadNpcsZ(): Npc[] { return (npcDataZ as NpcData[]).map((d) => new Npc(d)); }
/** The people of the Land of B (every name starts with B). */
export function loadNpcsB(): Npc[] { return (npcDataB as NpcData[]).map((d) => new Npc(d)); }
/** The people of the Land of D (every name starts with D). */
export function loadNpcsD(): Npc[] { return (npcDataD as NpcData[]).map((d) => new Npc(d)); }
/** The people of the Land of E (every name starts with E). */
export function loadNpcsE(): Npc[] { return (npcDataE as NpcData[]).map((d) => new Npc(d)); }
/** The people of the Land of F (every name starts with F). */
export function loadNpcsF(): Npc[] { return (npcDataF as NpcData[]).map((d) => new Npc(d)); }
/** The people of the Land of G (every name starts with G). */
export function loadNpcsG(): Npc[] { return (npcDataG as NpcData[]).map((d) => new Npc(d)); }
/** The people of the Land of P (every name starts with P). */
export function loadNpcsP(): Npc[] { return (npcDataP as NpcData[]).map((d) => new Npc(d)); }
/** The people of the Land of I (every name starts with I). */
/** The people of the Land of H (every name starts with H). */
export function loadNpcsH(): Npc[] { return (npcDataH as NpcData[]).map((d) => new Npc(d)); }
export function loadNpcsJ(): Npc[] { return (npcDataJ as NpcData[]).map((d) => new Npc(d)); }
export function loadNpcsI(): Npc[] { return (npcDataI as NpcData[]).map((d) => new Npc(d)); }
/** The people of the Land of K (every name starts with K). */
export function loadNpcsK(): Npc[] { return (npcDataK as NpcData[]).map((d) => new Npc(d)); }
/** The people of the Land of L (every name starts with L). */
export function loadNpcsL(): Npc[] { return (npcDataL as NpcData[]).map((d) => new Npc(d)); }
/** The people of the Land of M (every name starts with M). */
export function loadNpcsM(): Npc[] { return (npcDataM as NpcData[]).map((d) => new Npc(d)); }
/** The people of the Land of N (every name starts with N). */
export function loadNpcsN(): Npc[] { return (npcDataN as NpcData[]).map((d) => new Npc(d)); }
/** The people of the Land of O (every name starts with O). */
export function loadNpcsO(): Npc[] { return (npcDataO as NpcData[]).map((d) => new Npc(d)); }
/** The people of the Land of Q (every name starts with Q). */
export function loadNpcsQ(): Npc[] { return (npcDataQ as NpcData[]).map((d) => new Npc(d)); }
/** The people of the Land of R (every name starts with R). */
export function loadNpcsR(): Npc[] { return (npcDataR as NpcData[]).map((d) => new Npc(d)); }
/** The people of the Land of S (every name starts with S). */
export function loadNpcsS(): Npc[] { return (npcDataS as NpcData[]).map((d) => new Npc(d)); }
/** The people of the Land of T (every name starts with T). */
export function loadNpcsT(): Npc[] { return (npcDataT as NpcData[]).map((d) => new Npc(d)); }
/** The people of the Land of U (every name starts with U). */
export function loadNpcsU(): Npc[] { return (npcDataU as NpcData[]).map((d) => new Npc(d)); }
/** The people of the Land of V (every name starts with V). */
export function loadNpcsV(): Npc[] { return (npcDataV as NpcData[]).map((d) => new Npc(d)); }
/** The people of the Land of W (every name starts with W). */
export function loadNpcsW(): Npc[] { return (npcDataW as NpcData[]).map((d) => new Npc(d)); }
/** The people of the Land of X (every name starts with X). */
export function loadNpcsX(): Npc[] { return (npcDataX as NpcData[]).map((d) => new Npc(d)); }
/** The people of the Land of Y (every name starts with Y). */
export function loadNpcsY(): Npc[] { return (npcDataY as NpcData[]).map((d) => new Npc(d)); }
export function loadAllNpcs(): Npc[] { return [...loadNpcs(), ...loadNpcsC(), ...loadNpcsZ(), ...loadNpcsB(), ...loadNpcsD(), ...loadNpcsE(), ...loadNpcsF(), ...loadNpcsG(), ...loadNpcsP(), ...loadNpcsI(), ...loadNpcsJ(), ...loadNpcsH(), ...loadNpcsK(), ...loadNpcsL(), ...loadNpcsM(), ...loadNpcsN(), ...loadNpcsO(), ...loadNpcsQ(), ...loadNpcsR(), ...loadNpcsS(), ...loadNpcsT(), ...loadNpcsU(), ...loadNpcsV(), ...loadNpcsW(), ...loadNpcsX(), ...loadNpcsY()]; }

/** The nearest person within talking distance, if any. */
export function nearestTalkable(npcs: Npc[], x: number, z: number): Npc | null {
  let best: Npc | null = null, bd = Infinity;
  for (const n of npcs) {
    if (!n.canTalk(x, z)) continue;
    const d = Math.hypot(x - n.x, z - n.z);
    if (d < bd) { best = n; bd = d; }
  }
  return best;
}
