/** When the hero is defeated: lose 10% of Lettercoin, rounded down. */
export function coinsAfterDefeat(coins: number): number {
  return coins - Math.floor(coins * 0.1);
}
