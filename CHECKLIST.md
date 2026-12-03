# Version 1 acceptance checklist

From `BUILD_SPEC.md` section 8. Every automatic item is proved by a browser test (Playwright against the built game). The last step is the owner playing it.

Last full run: all unit tests and all browser tests passing.

| # | Item | Proved by |
|---|---|---|
| 1 | Page loads with no console errors | every browser test fails on any console error; `checklist.spec.ts` item 1 and 2 |
| 2 | Letter pick shows A, C, Z; each starts in the Land of A with that belly letter | `checklist.spec.ts` item 1 and 2, `menus.spec.ts` |
| 3 | Walk, jump, look around | `walk.spec.ts` |
| 4 | `I` opens the inventory; an owned letter goes on every slot and shows on the hero | `checklist.spec.ts` item 4, `equip.spec.ts`, `equipment.test.ts` |
| 5 | A letter in the bag does nothing; worn, it works; cooldowns 20 / 25 / 30 s | `checklist.spec.ts` item 5, `abilities.spec.ts`, `abilities.test.ts` |
| 6 | Each of the four animals can be fought and defeated; coins drop; weapon damage matches the table | `combat.spec.ts`, `checklist.spec.ts` item 6, `combat.test.ts` |
| 7 | Defeat wakes at the campfire with 10% fewer coins | `combat.spec.ts`, `combat.test.ts` |
| 8 | Shop: buy each weapon, cannot buy when too poor, sell animal parts | `checklist.spec.ts` item 8, `npc.spec.ts`, `npc-shop.test.ts` |
| 9 | All five quest steps in order; the chief gives the letter A; it is in the inventory | `quest.spec.ts` (whole quest), `quest.test.ts` |
| 10 | The T-Rex fight can be won, and is not skipped by the test API in the real fight | `quest.spec.ts` "the T-Rex fight can be won, for real" (a bot fights with no damage shortcuts) |
| 11 | Autosave: reload and Continue restores position, coins, letters, quests | `menus.spec.ts`, `save-audio.test.ts` |
| 12 | Mute works and is remembered | `menus.spec.ts` "sound", `save-audio.test.ts` |
| 13 | Smooth: no frame freeze over 1 s, and a fast enough frame rate | `checklist.spec.ts` item 13 (see the note below) |

## Note on item 13 (frame rate)

The spec asked for an average of at least 25 frames per second in the headless browser. That cannot be shown here: a headless browser draws with the CPU, and even a bare page of 28 letters runs at only about 8 to 10 frames per second in it. So the test compares the village with that bare page (it must run at least half as fast), checks that no frame takes over one second, and checks the draw calls (under 300) and triangles (under 250,000). The game also lowers its own picture sharpness when the computer is slow.

**The owner must check the real speed on their Mac.** If it feels slow, see "Known rough spots" in `PROGRESS.md`.

## Still needs a human (the last step of "done")

- Play it: is it clear, fun, too easy or too hard? Is the T-Rex fair? Is anything ugly or broken?
- Listen to the sound and music: volume, taste.
- Check how the mouse look and `Esc` feel in a real browser.


# Land of C checklist

Every automatic item is proved by a browser or unit test. The Land of C is open for everybody (`LAND_C_LIVE = true`). `?lands=0` in a link switches it off (used by two tests).

| # | Item | Proved by |
|---|---|---|
| C1 | The start screen says where each letter begins; A and Z begin in the Land of A, C in the Land of C | `checklist.spec.ts` item 1 and 2, `landc-journey.spec.ts` |
| C2 | The gate in the Land of A is sealed until the letter A is won, then opens with a glow and a fade; the gate in the Land of C leads back; no bouncing | `lands.spec.ts`, `landc-journey.spec.ts` |
| C3 | Old saves (no land, no gear, no Land of C quest) still load; a Land of C save brings you back there | `lands.spec.ts`, `landc-journey.spec.ts`, `save-audio.test.ts` |
| C4 | The Land of C has a town, Colosseum with a crowd, aqueduct, camp, roads and trees; roads are free, buildings are solid, the arena can be entered; light to draw | `landc-scenery.spec.ts`, `lands.test.ts` |
| C5 | Ten people, all the letter C with names starting with C, funny talk, lines for every step of the quest | `npc-shop.test.ts`, `landc-people.spec.ts` |
| C6 | Cassia sells gladius 40, pilum 55, bow 70 and the big shield 90; refuses stone-age things; buys wolf pelts; the shield takes a quarter off every hit; kept in saves | `npc-shop.test.ts`, `landc-people.spec.ts` |
| C7 | Wolves, bandits and gladiators hurt and can be beaten with the starting club; wolves drop pelts; bandits drop coins | `landc-combat.spec.ts`, `arena.test.ts` |
| C8 | Arena games: three rounds, heal between, fail on defeat or leaving the sand, then try again; only in quest step 4 | `landc-combat.spec.ts`, `landc-quest.spec.ts`, `arena.test.ts` |
| C9 | Champion Crassus can be beaten for real (a bot, no damage shortcuts) | `landc-combat.spec.ts`, `arena.test.ts` |
| C10 | The whole Gladiator games quest in order, rewards 20 + 30 + 40 + 100 once, the letter C is won and can be worn; out-of-order things do not count; saved at every step | `landc-quest.spec.ts`, `gladiator.test.ts` |
| C11 | A new game in the Land of C starts with Cornelius' lesson | `landc-quest.spec.ts` |
| C12 | Land of C scenes stay under 300 draw calls and 250,000 triangles | `landc-scenery.spec.ts`, `landc-combat.spec.ts` |
| C13 | The whole journey with a plain link: new game, win A, gate, Land of C, back | `landc-journey.spec.ts` |

Still needs a human: play the Land of C. Is the quest clear? Are the fights fair (the numbers started gentle)? Is the Colosseum fun? Do the funny lines make you smile? How does it run on the Mac?


# Land of Z checklist

Every automatic item is proved by a browser or unit test. The Land of Z is open for everybody (`LAND_Z_LIVE = true`). `?lands=0` in a link switches the new lands off (the Land of C and the Land of Z).

| # | Item | Proved by |
|---|---|---|
| Z1 | The start screen says where each letter begins: A in the caveman village, C in the Roman forum, Z on City Hall Plaza (with `?lands=0`, C and Z begin in the Land of A) | `checklist.spec.ts`, `lands-z.spec.ts`, `landc-journey.spec.ts` |
| Z2 | The east gate of the Land of C is sealed until the letter C is won, then opens; the gate in the Land of Z leads back; no bouncing; with `?lands=0` it stays sealed | `lands-z.spec.ts`, `lands-z-journey.spec.ts` |
| Z3 | Old saves (no Land of Z quest, no factories) still load; a save made in the Land of Z brings you back there | `lands-z.spec.ts`, `lands-z-quest.spec.ts`, `save-audio.test.ts`, `robotquest.test.ts` |
| Z4 | The city has skyscrapers, City Hall, fountain, shops, a tower, three factories, a park, a station and cars; streets are free, buildings are solid; light to draw | `lands-z-scenery.spec.ts`, `lands.test.ts` |
| Z5 | Ten people, all the letter Z with names starting with Z, funny talk, lines for every step of the quest; all can be reached | `people-z.test.ts`, `lands-z-people.spec.ts` |
| Z6 | Zara sells pistol 80, taser 100, minigun 200 and the modern vest 150; buys circuit chips, drone rotors and robot gears; the vest takes 30% off and stacks with the Roman shield | `people-z.test.ts`, `lands-z-people.spec.ts` |
| Z7 | Small robots, drones (slow sparks that can be dodged), guard robots hurt and can be beaten; no robot attacks on City Hall Plaza | `robots.test.ts`, `lands-z-combat.spec.ts` |
| Z8 | The taser stuns (with a rest, no stun-lock); the minigun fires while the button is held | `robots.test.ts`, `lands-z-combat.spec.ts` |
| Z9 | The factory buttons: the guard must be beaten first; a rebooted factory stays rebooted, also after saving | `robots.test.ts`, `lands-z-combat.spec.ts`, `lands-z-quest.spec.ts` |
| Z10 | The Mega Robot can be beaten for real (a bot with the pistol, no damage shortcuts) | `lands-z-combat.spec.ts`, `robots.test.ts` |
| Z11 | The whole Robot rebellion quest in order, rewards 20 + 30 + 40 + 100 once, the letter Z is won and can be worn; out-of-order things do not count; the Control Room stays locked until the factories are done; saved at every step | `lands-z-quest.spec.ts`, `robotquest.test.ts` |
| Z12 | A new game in the Land of Z starts with Zack's lesson | `lands-z-people.spec.ts` |
| Z13 | Land of Z scenes stay under 300 draw calls and 250,000 triangles | `lands-z-scenery.spec.ts`, `lands-z-combat.spec.ts` |
| Z14 | The whole journey with a plain link: new game, gate to C, gate to Z, back | `lands-z-journey.spec.ts` |

Still needs a human: play the Land of Z. Is the quest clear? Are the fights fair (the Mega Robot is slower than you, so a careful player with a pistol wins without a scratch)? Are the robots funny? Do the cars driving through you bother you? How does it run on the Mac (the city has many buildings)?


# Land of B checklist

Every automatic item is proved by a browser or unit test. The Land of B is open for everybody (`LAND_B_LIVE = true`). `?lands=0` in a link switches the new lands off (the Land of B, the Land of C and the Land of Z).

| # | Item | Proved by |
|---|---|---|
| B1 | The start screen offers the letter B (Bull Rush) and B begins on the Moot Circle; with `?lands=0` there is no B card and B is not a start place | `lands-b.spec.ts`, `lands-b-people.spec.ts` |
| B2 | The west gate of the Land of A is sealed until the letter A is won, then opens and leads to the Land of B; the gate in the Land of B leads back; no bouncing; the east gate of the Land of A still leads to the Land of C | `lands-b.spec.ts`, `lands-b-journey.spec.ts` |
| B3 | Old saves (no Land of B quest) still load; a save made in the Land of B brings you back there | `lands-b.spec.ts`, `lands-b-quest.spec.ts`, `save-audio.test.ts`, `bronzequest.test.ts` |
| B4 | The Land of B has a Moot Circle with standing stones, huts, a chief's hall, a market, a forge, farms with wheat, a hillfort with a palisade and a dark woods; roads are free, buildings are solid; light to draw | `lands-b-scenery.spec.ts`, `lands.test.ts` |
| B5 | Ten people, all the letter B with names starting with B, funny talk, lines for every quest step; all can be reached | `people-b.test.ts`, `lands-b-people.spec.ts` |
| B6 | Brea sells the bronze sword 30, bronze spear 45, hunting bow 60 and the bronze shield 70; buys bear claws; the shield takes 20% off and stacks with the other armour | `people-b.test.ts`, `lands-b-people.spec.ts` |
| B7 | Bears and thieves hurt and can be beaten with the starting club; bears drop claws; the animals and thieves stand on the ground, also on the hill | `bronze-enemies.test.ts`, `lands-b-combat.spec.ts` |
| B8 | The Bandit King can be beaten for real (a bot with the bronze sword, no damage shortcuts) | `lands-b-combat.spec.ts`, `bronze-enemies.test.ts` |
| B9 | The whole stolen bronze quest in order, rewards 20 + 30 + 40 + 100 once, the letter B is won and can be worn; out-of-order things do not count; the chest is guarded; saved at every step | `lands-b-quest.spec.ts`, `bronzequest.test.ts` |
| B10 | Bull Rush dashes forward, hurts and stuns everything in the way | `lands-b.spec.ts` |
| B11 | A new game in the Land of B starts with Brokk's lesson | `lands-b-people.spec.ts` |
| B12 | Land of B scenes stay under 300 draw calls and 400,000 triangles | `lands-b-scenery.spec.ts`, `lands-b-combat.spec.ts` |
| B13 | The whole journey with a plain link: new game, win A, west gate, Land of B, back | `lands-b-journey.spec.ts` |

Still needs a human: play the Land of B. Is the quest clear? Are the fights fair (the Bandit King is slower than you, so a careful player wins easily)? Do the funny lines make you smile? How does it run on the Mac (the lands are bigger now and have many trees)?


# Extra storylines and more things checklist

| # | Item | Proved by |
|---|---|---|
| X1 | About double the trees; a second village in each of A, B and C; a suburb and street trees in Z; light to draw (under 300 draw calls) | `more-things.spec.ts`, `lands.test.ts` |
| X2 | Every land has an extra storyline with its own giver (Atlas, Bertha, Cassian, Zelda), a quest log box, a marker and glowing places; promises only after the giver has finished talking; 60 coins and a special weapon not for sale; saved | `sidequest.test.ts`, `side-quests.spec.ts` |
| X3 | The great mammoth hunt (A): footprints, boars, bait, Mammoth, spear | `side-quests.spec.ts` |
| X4 | The runaway golden bull (B): hoof prints, wheat, calming the bull, axe | `side-quests.spec.ts` |
| X5 | The great chariot race (C): a lost race can be run again, a bot wins, whip | `race.test.ts`, `side-quests.spec.ts` |
| X6 | The train station rescue (Z): a crash can be tried again, three buttons stop it, baton | `side-quests.spec.ts` |

Still needs a human: play the four extra stories. Are they clear and fun? Is the race fair (rivals are 6.2 to 7.2 m/s, the chariot 8.4 m/s)? Is the train fun with 75 seconds? Does the game still run well with all the new trees and houses?


# Land of D checklist

| # | Item | Proved by |
|---|---|---|
| D1 | The Land of D exists far to the west of B with its own fog, music, places and gates (B west gate opens after letter B, D gate leads back) | `lands.test.ts`, `lands-d.spec.ts` |
| D2 | Castle town scenery: castle with 4 towers, houses, market, smithy, windmills, forest; under 300 draw calls; solid | `lands-d-scenery.spec.ts` |
| D3 | Nine people plus Duncan, all the letter D; Dara's market (longsword, mace, crossbow, knight armour) | `dragon-quest.test.ts` |
| D4 | Goblins, dark knights and the Dragon boss | `dragon-quest.test.ts`, `lands-d-quest.spec.ts` |
| D5 | "Dragon trouble" from the king to the letter D; saved at every step | `dragon-quest.test.ts`, `lands-d-quest.spec.ts` |
| D6 | Dragon Breath cone attack; the extra story "The knight's lost sword" with the Dragon-slayer Blade | `lands-d.spec.ts`, `lands-d-quest.spec.ts` |

Still needs a human: play the Land of D. Is the Dragon fight fair? Are the funny lines funny? How does it run on the Mac?


# Land of E and new missions checklist

| # | Item | Proved by |
|---|---|---|
| E1 | The Land of E: harbour, pier, three ships, sea you cannot walk into, lighthouse, jungle, island village, pirate cove; under 300 draw calls | `lands-e.spec.ts`, `land-e.test.ts` |
| E2 | The west gate of D opens after letter D; the gate in E leads back | `lands-e.spec.ts` |
| E3 | "The new world" from the queen to the letter E, with the voyage fade; saved at every step | `land-e.test.ts`, `lands-e-quest.spec.ts` |
| E4 | Echo Wave ring; Eva's shop; pirates, crabs and Captain Ebon | `land-e.test.ts`, `lands-e-quest.spec.ts` |
| M1 | Timed runs and defending a place work, fail and can be tried again; one new mission in every land | `sidequest.test.ts`, `missions.spec.ts` |
| M2 | Arrows stop at walls; blows cannot go through walls; closed roofs; box colliders for houses; tough red-glow enemies | `round8.test.ts` |

Still needs a human: play the Land of E and the new missions on the Mac.


# Land of F, found quests and more life checklist

| # | Item | Proved by |
|---|---|---|
| F1 | The Land of F: main street, station with train, corral, mine, canyon, hideout, tumbleweeds; under 300 draw calls | `lands-f.spec.ts`, `land-f.test.ts` |
| F2 | The west gate of E opens after letter E; the gate in F leads back | `lands-f.spec.ts` |
| F3 | "Gold rush" from the sheriff to the letter F with the train ride; saved at every step; Fast Draw; Fiona's store | `land-f.test.ts`, `lands-f-quest.spec.ts` |
| Q1 | Every land has three extra quests; they are hidden until found; a golden ! shows who has one | `sidequest.test.ts`, `quests-found.spec.ts` |
| Q2 | Special weapons (gem and ring) for all the new quests | `sidequest.test.ts` |
| L1 | Butterflies, jumping fish; everything still under 300 draw calls | `animation.spec.ts`, `lands-e.spec.ts` |

Still needs a human: play the Wild West and hunt for the golden "!" everywhere.
