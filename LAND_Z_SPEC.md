# Land of Z: build plan for agents

Read `BUILD_SPEC.md`, `DECISIONS.md` (decisions 44 to 51 are this land), `LAND_C_SPEC.md` and `PROGRESS.md` first. The Land of C is the recipe: it was added in stages C1 to C6 and each stage ended with passing tests, a commit and a push. Do the same here. Same rules as always: simple, testable, built from code, cartoon fights (robots fall apart with a poof), kids 9+, all lands keep working, old saves keep loading.

## The land in one paragraph

The modern day, the newest land (time moves on from A to Z). A bright city with skyscrapers, streets with cars, a park, a train station, three robot factories on the edges, and a giant Central Tower. Every person is the letter **Z** in modern clothes and every name starts with Z. The quest is **Robot rebellion**. The letter you win is **Z**, with the power you know: *Zap Drone*.

## Quest "Robot rebellion" (reuse the ideas of `src/quests/gladiatorQuest.ts`)

| Step | Goal | Reward |
|---|---|---|
| 1 | Talk to Mayor Zed at City Hall (all his lines, not Esc). | nothing |
| 2 | Beat 3 runaway robots in the streets. Tell Mayor Zed. | 20 coins |
| 3 | Reboot three robot factories: in each, beat the guard robot, then press the big reset button (press E at it). When all three are rebooted, tell Zack the engineer. | 30 coins |
| 4 | Fetch the Master Key card from the Control Room (walk into it; the Control Room opens when the three factories are rebooted). | 40 coins |
| 5 | The Mega Robot appears on the Central Tower Plaza when this step starts. Beat it. Mayor Zed gives the letter **Z** (+100 coins) after he has said all his lines. | 100 coins and the letter Z |

Same promise rules as before: out-of-order events do not count, rewards are paid once, promises are kept only when a person has finished talking. Each step has quest-log text and a yellow marker.

*Decision of the plan:* the Mega Robot is fought on the **Tower Plaza at the foot of the Central Tower** (a flat arena with the giant tower rising behind it), not on a rooftop. A rooftop would need a second floor level that the game does not have. Tell the owner in the report.

## People (all names start with Z)

Mayor Zed (ruler, quest giver, City Hall), Zara (shopkeeper, Z-Mart), Zack (robot engineer, near the Robot Lab; gives the lesson when a new game starts in the Land of Z; congratulates in step 3), Zoe (small girl, funny talk, 3 lines in every state). Villagers: Zane, Zita, Zeke, Zola, Zippy the courier, Zorba the cook (3 funny lines each). Quest lines short, jokes after them. The Mega Robot is the boss, not a person to talk to.

## Enemies (start at the level the Land of C has now; the owner said the Land of C was too easy at first, the Land of A too hard at first)

| Enemy | HP | Damage | Speed | Notices | Notes |
|---|---|---|---|---|---|
| Small robot | 40 | 10 | 6 | 10 m | Runaway robots in the streets and park. Melee, quick. Drops a circuit chip (sells for coins). |
| Drone | 30 | 8 | 5 (flies) | 14 m | Shoots a slow spark (a small ball that can be dodged) from up to 12 m, every 2.5 s. Drops a drone rotor. |
| Guard robot | 110 | 14 | 3.5 | 12 m | One at each factory. Big, slow, long wind-up (1 s). Drops a robot gear. |
| Mega Robot (boss) | 450 | 14 | 4.5 | arena | Fist slam (14 after a 1.1 s warning), a stomp wave (8 damage and 1 s stun within 7 m, 1.4 s warning, every 10 s; jump over it) and at half health it calls 2 small robots. Never respawns, heals if the hero is defeated, stays on the plaza. |

Robots respawn after 90 s (not the Mega Robot). Poof when defeated, no blood.

## Shop (Zara's Z-Mart). Prices in Lettercoin

Pistol (damage 12, range 35, swing 0.4 s, fast shot): 80. Taser (damage 8, reach 2.2, swing 0.5 s, stuns the target for 1.5 s): 100. Minigun (damage 5, range 28, swing 0.12 s, hold the button to keep firing, a bit wild): 200. Modern vest (armour: damage taken x0.7, bought once, always on, stacks with the Roman shield): 150. Zara buys circuit chips (6), drone rotors (4), robot gears (5).

## Three lands in one game: how

- Land of Z lives at world centre **(3000, 0)**, wall radius 258. `landAt`: x > 750 and x <= 2250 is the Land of C; x > 2250 is the Land of Z. `LandId` becomes `'A' | 'C' | 'Z'`. Fog and sky per land (Z: bright blue-grey with a hint of neon).
- Gates: the Land of C gets a second gate at its **east edge** (1730, 0): sealed until the letter C is won, then opens (golden glow, new sign "Land of Z this way!") and leads to the Land of Z arrival (about 12 m inside the Land of Z gate). The Land of Z has a gate at its **west edge** (2770, 0), always open, leading back to the Land of C (arrival about 12 m inside the east gate of C). `GATE_C` becomes two gates (west and east); keep all current A and C gate behaviour.
- Choosing Z on the start screen begins in the Land of Z (forum equivalent: City Hall plaza at (3000, 9)), with Zack's lesson. Defeat wakes in the land you are in.
- Saves: add the quest of the Land of Z and any new gear. Old saves (without them) must still load.
- New game rules needed: enemies that shoot (drones), a hold-to-fire weapon (minigun), a stun-on-hit weapon (taser), a second armour piece (vest), interactive buttons (factory reset, press E), pickups (Master Key card), factory guard robots that matter to the quest.
- Teleport test names: `z_plaza`, `z_hall`, `z_factory1`, `z_factory2`, `z_factory3`, `z_tower`, `z_gate`.
- `LAND_Z_LIVE` switch in `src/world/lands.ts` stays false until stage Z6 (tests use `?lands=1` or `?z=1`; decide in Z1 and keep `?lands=0` working).

## Stages (one at a time; each ends with passing unit and browser tests, a commit and a push; update `PROGRESS.md`; send the owner pictures)

- **Z1 Three lands.** Terrain, zones, gates both ways (C east gate sealed until the letter C), per-land walls, sky and fog, start in Z, saves, tests.
- **Z2 Scenery.** City, City Hall, skyscrapers, streets, cars, park, station, three factories, Control Room, Central Tower and plaza. Pictures. Draw calls under 300.
- **Z3 People, dialogue and shop.** Names, funny talk, Zara's shop, pistol, taser, minigun, vest.
- **Z4 Enemies and mechanics.** Small robots, drones that shoot, guard robots, the Mega Robot, the factory reset buttons.
- **Z5 The quest.** "Robot rebellion" engine (pure, tested), markers, quest log, Master Key card, letter Z, Zack's lesson.
- **Z6 Polish.** Checklist for the Land of Z in `CHECKLIST.md`, README, a bot that beats the Mega Robot for real, turn the Land of Z on for everyone, docs build.

## Status
- [x] Z1 Three lands
- [x] Z2 Scenery
- [x] Z3 People, dialogue, shop
- [x] Z4 Enemies and mechanics
- [x] Z5 Quest
- [ ] Z6 Polish and going live

## Questions for the owner
None yet.
