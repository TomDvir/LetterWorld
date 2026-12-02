# More things and more stories: build plan for agents

Read `BUILD_SPEC.md`, `DECISIONS.md` (decisions 60 to 65 are this part) and `PROGRESS.md` first. Same recipe as before: stages, each ending with passing unit and browser tests, a commit and a push; update `PROGRESS.md`; send the owner pictures. Cartoon fights, kids 9+, old saves keep loading, draw calls under 300.

## Stage M1: more things
About double the trees, houses and city blocks. A second village in each of A, B and C (huts with people-free streets; safe: animals do not spawn there). A bigger city in Z (more block rows, a second plaza with fountain, more parked cars) without breaking the 300 draw calls limit.

## Stage M2: the side quest framework
A generic pure engine `src/quests/sideQuest.ts`: a list of steps of a few kinds (`talk` to a person, `visit` points, `kill` some animals, `boss` (spawn and beat a boss, or calm it), `race`, `buttons`), coins per step, final reward (coins and a weapon), promise rules like the main quests. State in the save (`sideQuests`: one state per land). The quest log shows the main quest and the side quest; the marker follows the main quest until it is complete, then the side quest. New people give each side quest.

## Stages M3 to M6: one side quest each (in the order A, B, C, Z)
- **A The great mammoth hunt** (Atlas the tracker): footprints, bait (3 boars) at the Quiet Meadow, Mammoth boss (360 HP). Reward 60 coins + Mammoth Tusk Spear.
- **B The runaway golden bull** (Bertha the cowherd): hoof prints, 3 sheaves of wheat, calm the Golden Bull. Reward 60 coins + Golden Bull Axe.
- **C The great chariot race** (Cassian the charioteer): race 3 laps against 3 rivals on a chariot. Reward 60 coins + Charioteer's Whip + golden laurel.
- **Z The train station rescue** (Zelda the station master): runaway train, three emergency buttons in 75 s. Reward 60 coins + Stun Baton.

## Status
- [ ] M1 More things
- [ ] M2 Side quest framework
- [ ] M3 Mammoth hunt (A)
- [ ] M4 Golden bull (B)
- [ ] M5 Chariot race (C)
- [ ] M6 Train rescue (Z)
