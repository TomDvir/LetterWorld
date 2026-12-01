# Land of B: build plan for agents

Read `BUILD_SPEC.md`, `DECISIONS.md` (decisions 52 to 59 are this land), `LAND_C_SPEC.md`, `LAND_Z_SPEC.md` and `PROGRESS.md` first. Same recipe as the Land of C and the Land of Z: stages, each ending with passing unit and browser tests, a commit and a push; update `PROGRESS.md`; send the owner pictures. Simple, testable, built from code, cartoon fights, kids 9+, all lands keep working, old saves keep loading.

## The land in one paragraph

The Bronze Age (between the cavemen and the Romans). Golden farmland and green hills, round thatched huts, a stone circle in the middle, a forge, wheat fields, a wooden hillfort, a dark Bear Woods. Every person is the letter **B** in bronze-age clothes and every name starts with B. The quest is **The stolen bronze**. The letter you win is **B**, with the power *Bull Rush*.

## Places (centre of the land is (-1500, 0), radius 387, like the other lands)

Moot Circle (village centre, safe zone r 70, flat), Forge (Brokk, next to the circle), Farms (south-east, wheat fields, haystacks, boars), Bear Woods (south-west, dense trees, bears), Hillfort (north-east, a raised hill with a wooden palisade: the thieves and the Bandit King), the gate (east edge, leads back to the west gate of the Land of A).

## Quest "The stolen bronze" (reuse `src/quests/gladiatorQuest.ts`)

| Step | Goal | Reward |
|---|---|---|
| 1 | Talk to Chief Bran (all his lines, not Esc). | nothing |
| 2 | Beat 3 bears in the Bear Woods. Tell Chief Bran. | 20 coins |
| 3 | Beat 3 thieves at the Hillfort, take the Bronze Chest (walk into it), bring it to Brokk. | 30 coins |
| 4 | Collect the three bronze bars the thieves dropped on the farms (walk into each). | 40 coins |
| 5 | The Bandit King appears on the Hillfort when this step starts. Beat him. Chief Bran gives the letter **B** (+100 coins). | 100 coins and the letter B |

Same promise rules: out-of-order events do not count, rewards once, promises kept only after the person finished talking.

## People (all names start with B)

Chief Bran (ruler), Brea (shopkeeper), Brokk (blacksmith, lesson giver), Bibi (small girl, funny talk). Villagers: Bela, Boris, Bo, Bronwen, Barnaby, Bruna.

## Enemies

| Enemy | HP | Damage | Speed | Notices | Notes |
|---|---|---|---|---|---|
| Bear | 70 | 12 | 5 | 9 m | Woods. Big, slow wind-up 0.7 s. Drops a bear claw (sells for 6). |
| Boar | (the Land of A boar) | | | | The farms. |
| Thief | 55 | 10 | 5.5 | 10 m | Hillfort and the road. Masked letter B. Coins 3 to 5. |
| Bandit King (boss) | 420 | 13 | 4.8 | arena | Club slam (13 after 1.2 s), a ground smash (8 damage and 1 s stun within 6.5 m, 1.3 s warning, every 9 s), at half health he calls 2 thieves. Never respawns, heals if the hero falls, stays on the Hillfort. |

## Shop (Brea's market). Prices in Lettercoin

Bronze sword 30 (damage 16, reach 2.4, swing 0.45), bronze spear 45 (damage 18, reach 3.8, swing 0.55), hunting bow 60 (damage 11, range 32, swing 0.65), bronze shield 70 (damage taken x0.8, stacks). Brea buys bear claws (6).

## Letter B

Power Bull Rush (22 s): a dash of 8 m forward; everything within 2 m of the path takes 12 damage and is stunned 1.5 s.

## Getting there

`LandId` becomes `'A' | 'B' | 'C' | 'Z'`. `landAt`: x < -750 is the Land of B. A second gate on the west edge of the Land of A at (-381, -30), sealed until the letter A is won, leads to the Land of B (arrival about 25 m inside its east gate at (-1141, 0)); the gate in the Land of B leads back. `?lands=0` switches B off with the other new lands; `?b=1` forces it on. `LAND_B_LIVE` stays false until stage B6.

## Stages

- **B1 Four lands.** Terrain, zones, gates both ways, walls, sky and fog, start in B, saves, letter B power, start-screen card, tests.
- **B2 Scenery.** Moot Circle, huts, forge, farms, fields, hillfort, woods, trees. Pictures. Draw calls under 300.
- **B3 People, dialogue and shop.** Names, funny talk, Brea's shop, bronze weapons and shield, bear claws, Brokk's lesson.
- **B4 Enemies.** Bears, thieves, the Bandit King, spawns.
- **B5 The quest.** "The stolen bronze" engine (pure, tested), chest, bars, markers, quest log, letter B.
- **B6 Polish.** Checklist, README, a bot that beats the Bandit King, turn the Land of B on, docs build.

## Status
- [x] B1 Four lands
- [x] B2 Scenery
- [x] B3 People, dialogue, shop
- [x] B4 Enemies
- [x] B5 Quest
- [x] B6 Polish and going live

## Questions for the owner
None yet.
