# Owner playtest feedback

## Round 1 (first play on the owner's Mac, from GitHub Pages)

| Question | Answer |
|---|---|
| Overall | "It works, it's pretty good." |
| Speed | Smooth. No speed problem on the owner's Mac. |
| Best part | What Aba (the little girl) said. The funny talk of the people is liked: write more of it. |
| Most annoying | The fights. |
| What was wrong with the fights | Too hard. Animals too fast or too many. |
| How far they got | Part way through the quest (did not reach the T-Rex or the letter A). |
| What to do first | Make the fights easier. |

## What this means (tasks, in order)

1. **Make the fights easier** so the owner can reach the end of the quest. Keep the T-Rex a real boss, but a first-time player must be able to get there.
   - Fewer animals near the paths and the village side of each zone; fewer at once (spread them out, fewer chasing together).
   - Slower animals (speed and aggro range down), longer wind-ups so hits are easier to dodge.
   - A bit more hero health, and faster healing outside fights.
   - Keep the numbers in `src/data/enemies.json`, `src/world/zones.ts` (`SPAWNS`) and `src/hero/heroBody.ts`; update the unit tests that check numbers, and keep the T-Rex bot test passing.
2. **Write more funny talk** for the people (Aba-style lines). Data is in `src/data/npcs.json`.
3. Then ask the owner to play again.

Not reported as problems: speed, controls, camera, looks, knowing what to do.
