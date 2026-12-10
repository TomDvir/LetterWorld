/** The messages players send each other. The server only passes them on (it knows nothing about the game). */
export const MAX_PLAYERS = 20;
export const MAX_MESSAGE = 4096;
export const CHAT_MAX = 120;
export const NAME_MAX = 14;
/** Message kinds a client may send. The server adds `from` and passes them on (to one player when `to` is set). */
export const RELAY_TYPES = new Set([
  's',      // my position, every 0.1 s
  'info',   // how I look (letters, clothes, horse, tank)
  'chat',   // a line of text
  'en',     // enemies I look after: where they are now
  'ens',    // enemies I just made (a boss, a gladiator...)
  'hit',    // I hit your enemy / your letter
  'hurt',   // an enemy of mine hurt you
  'ek',     // an enemy of mine was killed (and who gets the coins)
  'fx',     // a power was used (so others see it)
  'tr',     // trading: ask, offer, OK, cancel (always to one player)
]);

export interface Player { id: number; name: string }

export interface Welcome { t: 'welcome'; id: number; host: number; room: string; players: Player[] }
export type ToClient =
  | Welcome
  | { t: 'join'; id: number; name: string }
  | { t: 'leave'; id: number }
  | { t: 'host'; id: number }
  | { t: 'full' }
  | { t: string; from: number; [k: string]: unknown };

/** Make a name safe to show: letters, numbers, spaces, 14 characters. */
export function cleanName(v: unknown): string {
  const s = String(v ?? '').replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, NAME_MAX);
  return s || 'Letter';
}
export function cleanChat(v: unknown): string {
  return String(v ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, CHAT_MAX);
}
/** Room codes: 3 to 12 letters or digits, upper case. */
export function cleanCode(v: unknown): string {
  return String(v ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
}
