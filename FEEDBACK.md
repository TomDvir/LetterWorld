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

## Done after round 1

- Fights made easier (animals slower, fewer, spread out, longer warnings; hero safe 0.8 s after a hit, heals faster, 12 HP/s in the village). Details in `BUILD_SPEC.md` section 5.5. A test now plays "walk up and swing, never dodge" and checks the cost per animal (one animal: 10 to 30 HP at most; two together: 50 HP at most; the T-Rex bot still wins).
- More funny talk written for Aba and the six villagers (`src/data/npcs.json`). Quest lines unchanged.
- Next: the owner plays again (round 2).

## Round 2

- Owner reached the T-Rex and said it was **not easier** (I had left it unchanged in round 1).
- Done: T-Rex made much easier. 300 HP (was 400), bite 15 (was 25) with a 1.1 s warning (was 0.8), stomp 10 damage and 1 s stun (was 15 and 1.5) with a 1.5 s warning (was 1.0), every 12 s (was 8), 8 m radius (was 9), speed 4.5 so the hero can always walk away (was 6), calls 1 raptor (was 2).
- A test plays a first-time player (only the club, no powers, no dodging): wins in about 18 s with about 56 HP left. The T-Rex bot test still wins.
- Next: owner plays again (round 3).

## Round 2, follow-up (owner's words: "make the damage 10 and 5")
- Understood as the T-Rex: **bite 10, stomp 5** (was 15 and 10). Set in `src/data/enemies.json` and `STOMP_DAMAGE` in `src/combat/boss.ts`; tests updated. If the owner meant something else, ask.

## Round 3 (first playtest of the Land of C)

| Question | Answer |
|---|---|
| How far | Won the letter C (the whole quest). |
| Fights | **Too easy**: the wolves and bandits, the arena rounds and Champion Crassus. |
| How much harder | **A bit harder** (not back to the first, too-hard version of the Land of A). |
| Was the quest clear | Yes, very clear. |
| Best part | The look, the funny talk, the shop and weapons. |
| Speed | Smooth. |
| What next | **The Land of Z** (the modern land). |

Done after round 3: the Land of C fights are a bit harder. Wolf 40 HP / 10 damage / speed 6.5 / 1.6 s between attacks; bandit 55 / 10 / 5 / 1.9 s; gladiator 75 / 12 / 5.2 / 2.0 s (round 3 gladiators 98 HP); Champion Crassus 400 HP, sword swing 12 after a 1 s warning, sweep 8 damage every 9 s, speed 5, calls two gladiators at half health. A first-timer with only the club and no dodging still wins, with about 15 to 80 health left; the bot that dodges and uses the shield wall still wins with about 90 left.
Next: the Land of Z (interview first).
