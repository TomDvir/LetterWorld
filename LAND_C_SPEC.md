# Land of C: build plan for agents

Read `BUILD_SPEC.md` and `DECISIONS.md` (decisions 37 to 43 are this land) first. Same rules as before: simple, testable, built from code, cartoon fights, kids 9+, everything checked by tests. Land of A is the recipe.

## The land in one paragraph

Roman times. A sunny town with marble columns, red roofs, a paved road, an aqueduct and a big round Colosseum in the middle. Every person is the letter **C** in Roman clothes and every name starts with C. The quest is **Gladiator games**. The letter you win is **C**, with the power you already know: *Roman Shield Wall*.

## Quest "Gladiator games" (reuse the quest engine ideas from `src/quests/questEngine.ts`)

| Step | Goal | Reward |
|---|---|---|
| 1 | Talk to Caesar Cato at the forum (all his lines, not Esc). | nothing |
| 2 | Wolves are scaring the road: beat 3 wolves. Tell Caesar Cato. | 20 coins |
| 3 | Bandits stole the gladiator helmet: beat the bandits at their camp, pick up the helmet, bring it to Cornelius the trainer. | 30 coins |
| 4 | The games: win 3 arena rounds in a row against gladiators (round 1: 1 gladiator, round 2: 2, round 3: 2 tougher). Losing a round sends you out of the arena; try again. | 40 coins |
| 5 | Beat Champion Crassus in the Colosseum. The crowd cheers. Caesar Cato gives you the letter **C** (+100 coins) after he has said all his lines. | 100 coins and the letter C |

Same promise rules as the Land of A: out-of-order events do not count; rewards are paid once; promises are kept only when a person has finished talking.

## People (all names start with C)

Caesar Cato (ruler, quest giver, forum), Cassia (shopkeeper), Cornelius (gladiator trainer, next to the arena), Clio (small girl, funny talk, about 3 lines in every state), Crassus (champion, the boss, appears when step 5 starts). Villagers: Cleo, Cassius, Cora, Cyrus, Celia, Cato the baker (3 funny lines each). Quest lines are kept short; jokes go after them.

## Enemies (numbers start gentle; owner said the Land of A was too hard at first)

| Enemy | HP | Damage | Speed | Notices | Wind-up | Drops | Notes |
|---|---|---|---|---|---|---|---|
| Wolf | 40 | 10 | 6.5 | 10 m | 0.45 s | 2 to 4 coins, wolf pelt | Outside the town, in the hills. Circles then lunges (like the raptor). |
| Bandit | 55 | 10 | 5 | 10 m | 0.6 s | 3 to 5 coins | On the roads and at the camp. Letter C in rough clothes. Melee club. |
| Gladiator | 75 | 12 | 5.2 | arena only | 0.7 s | 0 (the quest pays) | Only in the arena rounds. |
| Champion Crassus (boss) | 300 | bite 10, big swing: 5 area + 1 s stun | 4.5 | arena | 1.1 s | 0 (the quest pays) | Like the T-Rex, one new trick instead of a roar: he calls 1 gladiator at half health. Never respawns. Heals if the hero is defeated. |

Wolves and bandits respawn after 90 s. Cartoon poof when defeated, no blood.

*(Numbers above were made a bit harder after playtest 3: Champion Crassus now has 400 HP, sword swing 12 after 1 s, sweep 8 every 9 s, speed 5, and calls two gladiators at half health. See `FEEDBACK.md`.)*

## Shop (Cassia). Prices in Lettercoin

Gladius (short sword, damage 14, reach 2.4, swing 0.4 s): 40. Pilum (thrown javelin, damage 16, range 18, swing 0.9 s): 55. Bow (damage 10, range 30, swing 0.7 s): 70. Big Roman shield (armour: damage taken x0.75, bought once, always on): 90. Cassia buys wolf pelts for 4.

## Two lands in one game: how

- Land of C lives far away in the same world: centre **(1500, 0)**. Land of A stays at the origin. Everything uses world coordinates.
- Terrain: `heightAt(x, z)` picks the land by position (A near the origin, C near its centre). World wall per land (`clampToWorld` uses the land the hero is in). Zones, spawns, places per land in `src/world/`.
- The sky sphere, fog and light follow the hero; each land has its own sky colour and fog.
- The gate in the Land of A opens (the wall obstacles are removed and the hero can walk through) when the letter A is won; walking into the gate area teleports the hero to the Land of C entry with a short fade. A matching gate in the Land of C leads back. Choosing C on the start screen starts in the Land of C (wake-up spot next to the forum, Alo is replaced by **Cornelius** giving the lesson).
- Save file: add the current land and the quest state of C. Old saves (version 1, no C data) must still load.
- Letters: winning C gives the letter C. The start letter C is still not a spare (decision 12).
- Teleport test names: `c_forum`, `c_arena`, `c_gate`, `c_camp`, `c_hills`.

## Stages (do one at a time; each ends with passing unit + browser tests, a commit and a push; update `PROGRESS.md`)

- **C1 Two lands.** Terrain dispatch, per-land world wall, zones, sky/fog per land, gate teleport both ways, start in the chosen land, save/load of the land. Tests: heights flat at the forum, hero can cross through the opened gate, cannot before, saves load.
- **C2 The Land of C scenery.** Town, forum, Colosseum, aqueduct, road, olive trees, bandit camp, hills. Pictures.
- **C3 People, dialogue and shop.** Names, funny talk, Cassia's shop with the new weapons and the shield armour.
- **C4 Enemies, weapons and the arena.** Wolf, bandit, gladiator, Crassus; gladius, pilum, bow; arena rounds.
- **C5 The quest.** "Gladiator games" engine (pure, tested), markers, quest log, letter C reward, celebration, Cornelius' lesson for a start in C.
- **C6 Polish.** Full checklist for C (`CHECKLIST.md` gets a Land of C section), a bot that wins the Champion fight, README, build to `docs/`, pictures.

## Status
- [x] C1 Two lands (done): see "Built in C1" in `PROGRESS.md`.
- [x] C2 Scenery (done)
- [x] C3 People, dialogue, shop (done)
- [x] C4 Enemies, weapons, arena (done)
- [x] C5 Quest (done)
- [x] C6 Polish (done; `LAND_C_LIVE = true` in `src/world/lands.ts`)

## Questions for the owner
None yet.
