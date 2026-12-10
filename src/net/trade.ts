import weaponData from '../data/weapons.json';

/** What one side puts into a trade. */
export interface Offer { coins: number; weapons: string[]; parts: Record<string, number> }
export interface Inventory { coins: number; weapons: Set<string>; parts: Record<string, number> }

export const emptyOffer = (): Offer => ({ coins: 0, weapons: [], parts: {} });
const MAX_COINS = 1_000_000;

/** Makes any message into a safe offer (what the other player sends is never trusted). */
export function cleanOffer(v: any): Offer {
  const o = emptyOffer();
  if (!v || typeof v !== 'object') return o;
  if (Number.isFinite(v.coins)) o.coins = Math.max(0, Math.min(MAX_COINS, Math.floor(v.coins)));
  if (Array.isArray(v.weapons)) for (const w of v.weapons.slice(0, 8)) if (typeof w === 'string' && w !== 'club' && w in weaponData && !o.weapons.includes(w)) o.weapons.push(w);
  if (v.parts && typeof v.parts === 'object') {
    for (const [k, n] of Object.entries(v.parts).slice(0, 12)) if (/^[a-z_]{1,24}$/.test(k) && Number.isFinite(n) && (n as number) >= 1) o.parts[k] = Math.min(99, Math.floor(n as number));
  }
  return o;
}

/** Do I really own what I put in? */
export function offerFits(o: Offer, inv: Inventory): boolean {
  if (o.coins > inv.coins) return false;
  for (const w of o.weapons) if (!inv.weapons.has(w)) return false;
  for (const [k, n] of Object.entries(o.parts)) if ((inv.parts[k] ?? 0) < n) return false;
  return true;
}

export const offerEmpty = (o: Offer) => o.coins === 0 && o.weapons.length === 0 && Object.keys(o.parts).length === 0;

const offerText = (o: Offer) => `${o.coins};${[...o.weapons].sort().join(',')};${Object.entries(o.parts).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, n]) => `${k}=${n}`).join(',')}`;

/** Both players compute the same text for the same deal, whoever asks. */
export function dealKey(myId: number, mine: Offer, theirId: number, theirs: Offer): string {
  return myId < theirId ? `${myId}:${offerText(mine)}|${theirId}:${offerText(theirs)}` : `${theirId}:${offerText(theirs)}|${myId}:${offerText(mine)}`;
}

/** What my things are after the deal. */
export function applyDeal(inv: Inventory, mine: Offer, theirs: Offer): Inventory | null {
  if (!offerFits(mine, inv)) return null;
  const parts = { ...inv.parts };
  for (const [k, n] of Object.entries(mine.parts)) { parts[k] = (parts[k] ?? 0) - n; if (parts[k] <= 0) delete parts[k]; }
  for (const [k, n] of Object.entries(theirs.parts)) parts[k] = (parts[k] ?? 0) + n;
  const weapons = new Set(inv.weapons);
  for (const w of mine.weapons) weapons.delete(w);
  for (const w of theirs.weapons) weapons.add(w);
  return { coins: inv.coins - mine.coins + theirs.coins, weapons, parts };
}

/** One trade between me and one other player. Both must say OK to the very same deal. */
export class TradeSession {
  mine = emptyOffer(); theirs = emptyOffer();
  myOk: string | null = null; theirOk: string | null = null;
  constructor(public myId: number, public partner: number, public partnerName: string) {}

  key() { return dealKey(this.myId, this.mine, this.partner, this.theirs); }
  setMine(o: Offer) { this.mine = o; this.myOk = null; this.theirOk = null; }
  setTheirs(o: Offer) { this.theirs = o; this.myOk = null; this.theirOk = null; }
  accept() { this.myOk = this.key(); return this.myOk; }
  theirAccept(k: unknown) { if (typeof k === 'string') this.theirOk = k; }
  /** True when both said OK to the deal as it stands now (and it is not an empty deal). */
  agreed() { const k = this.key(); return this.myOk === k && this.theirOk === k && !(offerEmpty(this.mine) && offerEmpty(this.theirs)); }
}
