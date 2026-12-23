# Progress

Last updated: M0 to M10 finished and pushed. Version 1 is complete and waiting for the owner's playtest.

## Status
- [x] Interview with the owner (35 decisions in `DECISIONS.md`)
- [x] Build spec written (`BUILD_SPEC.md`)
- [x] M0 Project setup (Vite, TypeScript, Three.js, Vitest, Playwright; build goes to `docs/`)
- [x] M1 A letter on the screen (all A-Z, ! and ?; see `screenshots/m1-letters.png`)
- [x] M2 Walk around (WASD, jump, third-person camera, fixed-step simulation, see `screenshots/m2-walk.png`)
- [x] M3 Body slots and the equipment screen (six slots drawn as letters, `I` inventory, see `screenshots/m3-body.png`)
- [x] M4 Abilities and cooldowns (Stone Smash, Roman Shield Wall, Zap Drone, HUD icons, see `screenshots/m4-abilities.png`)
- [x] M5 Combat (four animals, five weapons, hero health, coins, defeat, see `screenshots/m5-animals.png`)
- [x] M6 The Land of A (valley, village, forest, cave, volcano, arena; pictures in `screenshots/m6-*.png`)
- [x] M7 People, dialogue, shop (10 people, `E` to talk, Anka's shop, see `screenshots/m7-*.png`)
- [x] M8 The quest chain and the T-Rex (all 5 steps, three-attack boss, letter A won; pictures `screenshots/m8-*.png`)
- [x] M9 Opening, menus, saving, sound (title, letter pick, wake-up and Alo's lesson, pause, autosave and Continue, generated sound and music, mute; pictures `screenshots/m9-*.png`)
- [x] M10 Polish and full checklist (see `CHECKLIST.md`, `README.md`)

## Known bugs
None yet.

## Notes for the next session
- The owner played version 1 (round 1, see `FEEDBACK.md`): speed is fine, the fights are too hard, Aba's funny talk was the best part. DONE after round 1: fights made easier, more funny talk written (see the end of `FEEDBACK.md`). NEXT: the owner plays again. (Older note: the owner turns on GitHub Pages (see `README.md`), plays it, and reports what is confusing, boring, ugly or broken in plain words. Turn that feedback into tasks. After that, add the next land (see the end of `README.md`).
- Commands: `npm test` (unit), `npm run build` (type check + build to `docs/`), `npm run e2e` (browser tests; needs a build first; uses Chromium at `/opt/pw-browsers/chromium`).
- Letter debug page: `?debug=letters` (add `&still=1` to freeze, `&letters=ACZ` to show only some).
- Test API `window.__lw` has: `ready`, `state()`, `teleport(x,z)`, `advance(seconds)`, `setKey(code,bool)`, `setCamera(yaw,pitch)`, `fps()`, `giveLetter(l)`, `equip(slot,l)`, `unequip(slot)`. `state()` also returns `equipment`, `active` (letters whose ability is on), `visual` (letter per slot), `inventoryOpen`. Grow it as the spec says.
- Simulation runs on a fixed 1/60 s step (`src/game.ts`). Hero physics is pure (`src/hero/heroBody.ts`) so it can be unit tested.
- Arrow Left/Right also turn the camera (fallback when the mouse is not locked).
- Design note for the owner to review: the hero faces the way it walks, so from behind the player sees the back of the letter (mirrored for letters like C). Eyes are on the head (or the belly when there is no head).
- The design page (`letter-world-game-bible.html`) is the older picture-book version of the design; `BUILD_SPEC.md` and `DECISIONS.md` win where they differ.

## Questions for the owner
None yet.

## Rules built in M3 (see `src/hero/equipment.ts`)
- Belly is the start letter and cannot be changed. Start letter is not a spare: it is not owned until won (decision 12).
- Only owned letters go on head, arms, legs. Same letter on two slots counts once for abilities (`activeLetters()`).
- The game is paused while the inventory is open.
- Start letter for testing: `/?start=A|C|Z`. The real letter-pick screen comes in M9.
- Letter colours and ability names/cooldowns: `src/data/letters.json`.

## Built in M4
- `src/abilities/abilities.ts`: `AbilityManager` (pure logic). Keys 1 to 6 = slot order. One cooldown per letter. Values in `src/data/abilities.json` and `src/data/letters.json`. Effects are sent as `FxEvent`s and drawn by `src/gfx/effects.ts` (the horn sound is an event, `horn`, ready for M9 audio).
- `src/combat/target.ts`: anything that can be hit (dummy now). Has `hp`, `stun`, `takeDamage`. Enemies in M5 should extend or reuse it.
- `HeroBody` now has `hp`, `maxHp`, `shieldTime`, `takeDamage()` (shield cuts 90%).
- HUD (`src/ui/hud.ts`): six ability icons with cooldown sweep and seconds, and a health bar (top left).
- Space ("Give me space!") is data only: using it returns `not_implemented`.
- Test API additions: `spawnDummy(x,z)`, `useAbility(slot)`, `useKey(n)`, `damageHero(n)`. `state()` has `abilities`, `targets`, `hero.hp`, `hero.shield`.
- Test dummies are for tests only; the real game has none (remove from the world in M6 if they show up).

## Built in M5
- `src/combat/enemy.ts`: `Enemy` (pure logic) for boar, raptor (circles then dashes), cat (leaps), dragonfly (flies, dives). Wind-up before hits, 90 s respawn, coin drops (`dropCoins`). Numbers in `src/data/enemies.json`. `respawns = false` is ready for the T-Rex boss (M8).
- `src/combat/weapons.ts`: `Weapons` (owned, held, swing timers, melee cone and reach, sling `Projectile`). Numbers in `src/data/weapons.json` (club 10, better club 12, spear 14, sling 8, axe 18). Hero attacks toward where the camera looks. Left mouse button attacks (once the mouse is locked).
- Hero: invulnerable 0.5 s after a hit, heals 2 HP/s after 5 s out of combat, defeat wakes at the campfire (`Game.defeat()`), loses 10% coins (`src/combat/rules.ts`).
- Drops: coins appear as pickups that are collected within 2.5 m. 60% chance of an animal part (`boar_tusk`, `raptor_claw`, `cat_tooth`, `dragonfly_wing`), stored in `Game.parts` for the shop (M7).
- Events bus (`src/core/events.ts`): `enemyKilled {type,id}`, `heroDefeated`. Quests (M8) should listen to these.
- Weapons are switched in the inventory screen (`I`). The shop (M7) should call `Game.giveWeapon(id)` and take coins.
- HUD: coins and held weapon top right.
- Test API additions: `spawnEnemy(type,x,z)`, `attack(aimAtNearest)`, `killNearestEnemy()`, `giveCoins(n)`, `giveWeapon(id)`, `holdWeapon(id)`. `state()` has `coins`, `parts`, `weapon`, `defeats`, `pickups`, `targets[].kind/phase`.
- Browser tests use `/?empty=1` to turn off the default animals; the normal game has six default animals in the test field until M6.
- Seeded random numbers: `src/core/rng.ts`.
- Not done yet in M5: no safe zone around the village (M6), the T-Rex boss (M8).

## Built in M6 (the Land of A)
- Terrain is a pure function: `src/world/terrain.ts` (`heightAt`, flat village / arena / meadow, cave mound, volcano 48 m, mountain wall, `clampToWorld` at radius 285). Hero stays on the ground on slopes.
- Zones and places: `src/world/zones.ts` (`zoneAt`, `ZONES`, `PLACES` for chief/anka/alo/aba/spark/arena, `TELEPORTS`, `SPAWNS` for 18 animals, `WAKE_POINT`, `CAMPFIRE`, safe village radius 34: animals never chase inside it).
- Scenery: `src/gfx/landA.ts` (terrain with vertex colours, sky, 10 huts incl. chief hut at (-19,-14) and shop hut at (19,-13), animated campfire, totems, 600 instanced trees + scattered trees, rocks, cave dome, volcano lava and smoke, 26 path posts spiralling up the volcano, T-Rex arena with rock spikes and bones, mountains, clouds).
- Obstacles: `src/world/colliders.ts` (huts, tree trunks, big rocks, campfire). The hero cannot walk through them; animals ignore them.
- HUD shows the zone name for 3 s when entering a new zone.
- Test API additions: `teleportTo(name)` (village, forest, cave, volcano, valley, arena, meadow), `spawnEnemyNear(type,dx,dz)`, `renderInfo()`. `state()` has `zone` and `ground`.
- Browser tests should teleport to the meadow (an empty flat clearing at (80,80)) for fights and walking, because the village is a safe zone and has obstacles.
- Performance: worst case 240 draw calls (limit 300). Headless software rendering reached about 11 fps; this is not representative of a real GPU, but the owner should check the speed on their Mac. If it is slow: cut tree count in `buildLandA`, lower `setPixelRatio`, or draw fewer enemies (`cull` distance in `Game.syncVisuals`).
- Not done: NPCs (M7), the Spark pickup and quest markers (M8), T-Rex (M8), the sealed gate sign "More lands soon" (M10 polish). The cave is a dome with a dark mouth (no interior): Aba should stand in front of it at `PLACES.aba`.

## Built in M7 (people, talking, shop)
- People: `src/data/npcs.json` (Chief Arok, Anka, Aba, Alo plus villagers Ari, Ana, Atta, Ambo, Ayla, Ando) and `src/npc/npc.ts`. Dialogue is chosen by quest step (`dialogueFor(step)`). All names start with A (tested). Aba stands at the cave (`PLACES.aba`) and now says her "lost" line for steps 0 to 3 and her "thank you" line from step 4. The quest engine must move her to the village if wanted (M8 decides).
- Models: `src/gfx/npcViews.ts` (letter A in fur, with a feather crown and beard for the chief, apron and pouch for Anka, spear for Alo, bone in hair for villagers; floating name tags). `src/gfx/mergeStatic.ts` merges fixed meshes by material to keep draw calls low (use it for anything new that never moves).
- Talking: `E` near someone (within 3.8 m) opens the dialogue box (`src/ui/dialogueBox.ts`); `E` goes to the next line; `Esc` closes. Anka's last line shows Shop / Bye buttons. The game is paused while talking and shopping.
- Shop: `src/shop/shop.ts` (pure rules, tested) + `src/ui/shopUi.ts`. Buys: better club 10, spear 25, sling 30, axe 40 (a bought weapon is held at once). Sells animal parts: tusk 3, claw 3, tooth 5, wing 2 (one or all). Prices in `src/data/shop.json` and `src/data/weapons.json`.
- Events emitted: `talked {id}`, `talkEnded {id}`, `boughtWeapon {id}`, `soldPart {id}`.
- HUD prompt "E Talk to X" appears near people.
- Test API additions: `givePart(part,n)`, `standNear(npcId)`, `setQuestStep(n)`. `state()` has `npcs`, `dialogue {open,speaker,line}`, `shopOpen`, `questStep`.
- Performance: after merging, the worst draw-call count is 136 (limit 300).
- Not done yet: the quest engine (M8).

## Built in M8 (quest and boss)
- Quest engine (pure, tested): `src/quests/questEngine.ts`. Steps: 0 not started, 1 to 5, 6 finished. Rewards 20 + 30 + 40 + 100 Lettercoin and the letter A, paid once. Things done out of order do not count. Objective text and target for the quest log and marker come from `objective()`. Special dialogue (progress, rescue, fire) comes from `dialogue(npcId)`. `jumpTo(step)` sets a consistent state (for tests and saves).
- How a promise is kept: only when a person has said all their lines (`talkFinished` event). Closing with Esc does not count.
- Step 2: kill 3 boars (only counted during step 2), bring the meat to the chief. Step 3: kill 3 cats, talk to Aba at the cave, she follows the hero (`Game.stepQuestWorld`), enters the village, goes to `ABA_HOME` next to the chief, tell the chief. Step 4: walk into the Spark at the crater (`PLACES.spark`, glowing ball). Step 5: the T-Rex appears in the arena when the step starts; after it is beaten, press E at the campfire to light it; the chief speaks on his own 1.2 s later and gives the letter A.
- The campfire starts cold (ashes only). `land.setFireLit(true)` lights it.
- Boss: `src/combat/boss.ts` (`Trex extends Enemy`, pure, tested). 400 HP, bite 25 after 0.8 s (step back), stomp 15 + 1.5 s stun in 9 m after a 1 s ring (jump), roar at half health calls two raptors, stays in the arena, never respawns, heals if the hero is defeated (`resetFight`). Hero can now be stunned (`HeroBody.stun`): no moving, jumping, attacks or abilities.
- Visuals: T-Rex model in `src/gfx/enemyViews.ts`, quest marker beam (`src/gfx/questMarker.ts`), telegraph ring and confetti (`src/gfx/effects.ts`), HUD quest log, toasts, boss bar, big celebration (`src/ui/hud.ts`).
- Test API additions: `interact()`, `spawnTrex()`, `hurtTrex(n)`, `setQuestStep(n)` now moves the whole quest state (and spawns the T-Rex for 5). `state()` has `quest {...state, completed, objective}`, `trex`, `aba`, `stunned`, `fireLit`.
- Browser tests: full quest played through (`tests/e2e/quest.spec.ts`), and a bot that beats the T-Rex for real (about 39 s of game time, bot ends with 92 HP using the shield wall, back-stepping and a jump over the stomp). Note: the live game loop keeps running between test commands, so do checks and changes in one `page.evaluate` when timing matters.
- Not done yet: sound (M9), saving (M9), title and letter-pick screens (M9).

## Built in M9 (opening, menus, saving, sound)
- Entry (`src/main.ts`): `/` shows the title screen. New game, then pick A, C or Z, then the world loads, the screen fades in, and Alo wakes the hero with his lesson. Continue loads the autosave. Links with `?start=A|C|Z` or `?empty=1` skip the menus (tests use these; `?empty=1` also removes the animals). `?debug=letters` shows the letter sheet.
- Menus: `src/ui/menus.ts` (title, letter pick, pause, fade, mute button, lesson panel). Pause: Esc (also when the mouse is released). It pauses the game, can save, mute and quit to title.
- Lesson: `src/core/tutorial.ts` (pure): walk 5 m, jump, attack, use the power (key 1), talk to someone other than Alo. Panel on the left; toast when done.
- Saving: `src/core/save.ts` (`parseSave` checks everything and returns null for bad data), `Game.serialize()/applySave()/saveGame()`, key `letterworld.save.v1`. Autosave every 60 s of play and at: quest step change, letter won, shop buy or sell, equip or unequip, weapon change, losing focus or closing the page. Saved: start letter, owned letters, slots, weapons, coins, parts, quest state, position and health, Aba, defeated animals with respawn timers, lesson done, mute, play time. The T-Rex is created again when the quest is at step 5 and it was not beaten. Mute is also stored on its own (`letterworld.muted`).
- Sound (`src/audio/`): `soundboard.ts` (pure: mute, no repeat spam, log), `synth.ts` (Web Audio: every effect and the music, no files), `music.ts` (pure: 8-bar drum and flute loop in A minor pentatonic at 100 bpm). Key M and the speaker button mute. Sounds exist for: swing, sling, hit, hurt, animal poof, coin, smash, horn, drone, zap, stomp warning, stomp, roar, jump, dialogue blip, buy, fire, fanfare, quest, defeat, click, nope (power not ready), spark.
- Test API additions: `save()`, `toggleMute()`, `soundCount(name)`, `clearSoundLog()`, `openPause()`. `state()` has `muted`, `paused`, `pauseOpen`, `playTime`, `tutorial`, `introPending`, `sounds {played, suppressed}`.
- Tests: `tests/e2e/menus.spec.ts` (title, new game flow, lesson, continue, quest progress kept, broken save ignored, defeated animals kept, pause, sound and mute), `tests/unit/save-audio.test.ts`.
- Not tested for real: how the sounds and music actually sound, the pointer-lock Esc behaviour in a real browser (headless cannot lock the mouse), and real-GPU speed. The owner must check these.

## Known rough spots (for M10 and for the owner's playtest)
- Empty body slots show as small grey balls around the hero (spec says a small plain stub).
- The cave is a dome with a dark mouth, no interior. Volcano looks like a long slope from some angles.
- People are small at a distance; the fur tunic hides much of the letter A.
- Forest trees can block the camera (no camera collision with trees).
- Sound, T-Rex difficulty and animal speeds have never been judged by a human.

## Built in M10 (polish)
- Checklist: `CHECKLIST.md` maps each acceptance item to its test; new `tests/e2e/checklist.spec.ts` covers items 1, 2, 4, 5, 6, 8, 13 and the gate.
- Speed: the game lowers its picture sharpness by itself when slow (`Game.adaptQuality`, 0.35 to 1) and raises it again; `Game.perf()` reports fps, longest frame and sharpness. Lighter tree shapes. Draw calls stay under about 150, triangles under 140,000. Headless frame rate cannot reach 25 fps (even a bare letter page is about 8 to 10 fps there), so item 13 compares against that baseline. The owner must check real speed.
- Sealed gate: `GATE` in `src/world/zones.ts`, built in `src/gfx/landA.ts`, a stone wall with a sign "More lands soon!" at the east edge. `E` near it shows a message. It blocks the way (obstacles).
- The camera is pushed out of trees, huts and rocks (`CameraRig.compute` uses `pushOut`).
- People are 20% bigger; empty body slots show smaller stubs.
- `README.md` (how to play, how to run, how to turn on GitHub Pages), `public/.nojekyll`, built game in `docs/`.
- Rough spots still open: the cave has no interior; the volcano can look like a long slope from some angles; fur tunics hide much of the letter A on people; sound, T-Rex difficulty and animal speeds were never judged by a human; real GPU speed unknown.

## Round 2 (playtest 2)
- The T-Rex was too hard, so it was made much easier (numbers in `BUILD_SPEC.md` section 5.5, `src/data/enemies.json` and `src/combat/boss.ts`; see `FEEDBACK.md` round 2). Tests: `tests/unit/quest.test.ts` ("how hard the T-Rex is for a first-time player") and the bot in `tests/e2e/quest.spec.ts` (jumps 0.85 s after the stomp warning starts).
- NEXT: the owner plays again and reports.
- Owner asked for T-Rex damage 10 and 5: bite 10, stomp 5 (see `FEEDBACK.md`).

## Land of C (planned, nothing built yet)
- Interview done (decisions 37 to 43 in `DECISIONS.md`). The build plan and stages C1 to C6 are in `LAND_C_SPEC.md`. The Land of C is finished and OPEN for everyone (C1 to C6, below). NEXT: the owner plays the Land of C and reports in plain words (see `FEEDBACK.md` for how earlier rounds went).

## Built in C1 (two lands in one game)
- `src/world/lands.ts`: `landAt(x,z)` (everything east of x = 750 is the Land of C), land centres and walls (C centre (1500, 0), wall radius 258), per-land fog and sky colour (`LAND_LOOK`), wake points (`LAND_WAKE`), the two gates (`GATE_A` at (238, 30), `GATE_C` at (1270, 0)), arrival spots (`ARRIVAL`) and the switch `LAND_C_LIVE` (false for now: the normal game shows only the Land of A; `?lands=1` in the link switches the Land of C on for testing; C6 turns it on for everyone).
- Terrain: `heightAt` picks the land by position. Land of C: flat forum (55 m), flat Colosseum ground (45 m, centre (1500,-130)), flat bandit camp ((1650,120), 26 m), flat way to the gate, gentle hills, mountain wall at the edge. `clampToWorld` uses the wall of the land the hero is in.
- Zones in the Land of C (`src/world/zones.ts`): `c_forum` (a safe place, nobody chases you inside it), `c_arena`, `c_camp`, `c_hills`. Test teleports: `c_forum`, `c_arena`, `c_camp`, `c_hills`, `c_gate`. `inSafeZone` knows both lands.
- Gates: the gate in the Land of A opens (wall obstacles removed, golden glow, the sign says "Land of C this way!") when the letter A is won and the Land of C is open (`Game.refreshGate`). Walking into the gate area fades to black, moves the hero to the other land and fades back (`Game.startTravel/finishTravel`). The gate in the Land of C is always open and leads back. `removeColliders(tag)` in `src/world/colliders.ts` takes obstacles away.
- Sky: one sky that follows the camera; fog and background change by land (`Game.applyLandLook`).
- Choosing C at the start (when the land is open) starts in the Land of C (forum). No lesson there yet (it comes with C5: Cornelius). Defeat wakes the hero in the land he is in. Saves have `land` (old saves without it load in the Land of A).
- The Land of C ground is `src/gfx/landC.ts` (terrain colours, the return gate). The town, Colosseum and aqueduct come in C2.
- Quest log in the Land of C is a placeholder until C5.
- Tests: `tests/unit/lands.test.ts`, `tests/e2e/lands.spec.ts` (test links need `?lands=1`).

## Built in C2 (scenery of the Land of C)
- Everything is in `src/gfx/landC.ts` (`buildLandC(scene, font)`, the font is for the marble C statue). Fixed pieces are merged by material (`mergeStatic`), trees and the crowd are instanced: only about 45 draw calls and 110,000 triangles in the Land of C.
- Layout (world coordinates, forum centre (1500, 0)): the **forum** (paved, 55 m) with a giant marble **C** on a pedestal facing south (toward where the hero wakes up, (1500, 9)) and a ring of marble columns; **26 houses** with red tile roofs, doors toward the forum (some with porches); the **town hall** of Caesar Cato south of the forum at (1500, 50) (columns, gold frieze, pediment); the **Colosseum** at (1500, -130): three tiers of arches (84 bays), stepped seats with a coloured **crowd** (about 330 spectators), the entrance in the south at (1500, -88) with two columns, an arch, a gold sign and two red flags, sand floor 29 m wide; an **aqueduct** along z = -85 from x = 1295 to 1430 (arches, water channel); the **bandit camp** at (1650, 120): palisade (opening toward the road in the north-west), 5 tents, barrels, crates, fire pit with flames, a watchtower and a dark flag; **roads**: paved from the forum west to the gate and north to the Colosseum, dirt east to the camp and south-west to the wolf hills; 260 olive trees (silver-green crowns), about 110 cypresses (many along the roads), rocks (most in the hills), distant hills and clouds.
- Obstacles: all buildings, columns, seats, palisade, tents, trees and big rocks. The hero can walk the roads, enter the Colosseum through the south entrance and fight on the sand; the seats stop him.
- Anchors for later stages: `landC.anchors` (`colosseumEntrance`, `campCenter`, `statue`). Free spots for people: the forum around (1500, ±15), the arena entrance area (1500, -80), the camp centre (1650, 120) (fire pit in the middle, obstacle radius 1.8).
- `renderInfo()` now has `landC` counts (`buildings`, `trees`, `bays`, `crowd`).
- Tests: `tests/e2e/landc-scenery.spec.ts` (counts, a picture of each view with draw-call and triangle limits, walking: roads free, statue and town hall solid, arena can be entered, seats solid, palisade solid), `roadDistance` in `tests/unit/lands.test.ts`.
- Not done: the people, the shop (C3), enemies and the arena rounds (C4), the quest (C5).

## Built in C3 (people, talk and Cassia's market in the Land of C)
- People: `src/data/npcs-c.json` (loaded by `loadNpcsC()` in `src/npc/npc.ts`; `loadNpcs()` is still only the Land of A). Every person now has `letter` (A or C) and `land`. Cast: Caesar Cato (forum, (1512,-14)), Cassia (behind her stall, (1526.6, 12)), Cornelius (trainer, by the Colosseum entrance, (1490,-76)), Clio (little girl, funny talk, (1483, 13)), villagers Cleo, Cassius, Cora, Cyrus, Celia, Cato the Baker. All names start with C and all are the letter C. Dialogue text exists for every step 0 to 6 of the Gladiator games (Caesar: intro of 3 lines, wolves, helmet, games, champion, done; Cornelius: lesson, helmet, games, champion, done). `Game.questStepC` holds the step for now (the C5 quest engine will take it over); `__lw.setQuestStepC(n)` sets it.
- Roman clothes in `src/gfx/npcViews.ts`: cream tunic with red hem, gold belt and sash; laurel wreath, purple cape and staff for Caesar; helmet with red crest, gladius and round shield for Cornelius; apron and pouch for Cassia; gold hair pin for villagers.
- Cassia's market stall (`src/gfx/landC.ts`): counter, striped awning, shields and swords on show, in the forum east of the statue.
- Shops: `src/data/shop.json` now has `shops.A` (Anka: club_plus, spear, sling, axe) and `shops.C` (Cassia: gladius, pilum, bow, plus the shield), `gear.shield`, and one `sell` table for animal parts (added `wolf_pelt` 4). `Shop` takes a shop id (`'A'` or `'C'`); the shop screen (`src/ui/shopUi.ts`) shows the right list and title. Each shop refuses the other's goods.
- New weapons (`src/data/weapons.json`): gladius (14 damage, reach 2.4, swing 0.4 s, 40 coins), pilum (16 damage, range 18, swing 0.9 s, thrown, 55), bow (10 damage, range 30, swing 0.7 s, 70). Models in `src/gfx/weaponMesh.ts`; arrows and javelins fly as long thin shapes.
- Armour: the big Roman shield (90 coins) is gear worn all the time: `HeroBody.armor` = 0.75, every hit hurts a quarter less (also with the shield wall power: 100 damage becomes 7.5). `Game.gear`, `Game.refreshArmor()`. Saved in the save file (`gear`, old saves have none).
- Fix: when the picture sharpness changes the game draws again at once (it used to show one blank frame).
- Test API additions: `setQuestStepC(n)`; `state()` has `gear`, `armor`, `questStepC`, and every person has `land` and `letter`.
- Tests: `tests/unit/npc-shop.test.ts` (people of C, shops, gear), `tests/e2e/landc-people.spec.ts` (the cast, talking, Cassia's shop, weapons hit, saving the shield).
- Not done: wolves, bandits, gladiators and the champion (C4), the arena rounds (C4), the Gladiator games quest (C5), Cornelius' lesson for a start in the Land of C (C5), wolf pelt drops (C4).

## Built in C4 (enemies, arena rounds, the champion)
- New fighters (`src/data/enemies.json`, models in `src/gfx/enemyViews.ts`): **wolf** (35 HP, 8 damage, speed 6, notices you at 10 m, circles then lunges, drops a wolf pelt about 60% of the time and 2 to 4 coins), **bandit** (a letter C in rough clothes with a red bandana, mask and club: 45 HP, 8 damage, speed 4.5, 3 to 5 coins), **gladiator** (letter C with helmet, shield and sword: 60 HP, 10 damage, speed 4.5, no drops), **Champion Crassus** (boss, 300 HP, bigger, gold helmet with a tall red crest, red cape, big shield and sword). All numbers start gentle.
- Where they live (`SPAWNS_C` in `src/world/zones.ts`): 5 wolves in the Wolf Hills, 6 bandits (4 in the camp, 2 on the east road), none in the forum. `Game.spawnDefaultEnemies()` spawns both lands' animals (the Land of A list first, so old saves' defeated-animal numbers still match).
- Arena games: `src/quests/arenaRounds.ts` (pure, tested). Three rounds on the sand (hero within 28 m of the Colosseum centre): round 1 one gladiator, round 2 two, round 3 two with 30% more health (78 HP). 3 s countdown, horn, a 3 s breather with +30 health between rounds, no coins (the quest pays). Defeat or leaving the sand for more than 2 s ends the games and the gladiators go away; the hero can try again from round 1 after 3 s. It does nothing until switched on: `Game.arena.enabled` (C5 will switch it on at quest step 4; tests use `__lw.setArenaEnabled(true)`).
- Boss code is now shared: `src/combat/boss.ts` has `BossMoves`; the T-Rex uses `TREX_MOVES`, `Champion` uses `CHAMPION_MOVES` (sword swing 10 damage after 1.1 s; a sweep along the ground within 6 m after a 1.2 s warning ring: 5 damage and 1 s stun, jump over it; at half health he calls one gladiator; stays on the sand; never respawns; heals if the hero is defeated). A first-timer with only the club wins with 25 to 90 health left (tested).
- Arena fighters and summoned helpers are `temporary` (removed from the world after their goodbye) and never give up the chase (`Enemy.leash`).
- `Game.spawnChampion()` puts Crassus on the sand (C5 calls it when step 5 starts). HUD: boss bar shows the Champion, round panel "Round 2 of 3 . gladiators left: 2".
- Test API additions: `setArenaEnabled(b)`, `resetArena()`, `spawnChampion()`, `hurtChampion(n)`. `state()` has `arena {enabled, phase, round, alive}` and `champion`.
- Tests: `tests/unit/arena.test.ts` (rounds, champion, how hard the fights are, leash), `tests/e2e/landc-combat.spec.ts` (each fighter, pelts and coins, the Land of C is lived in, three arena rounds start to finish, defeat and leaving, a bot that beats Crassus for real in about 17 s of game time with 90 HP left, pictures, draw calls).
- Not done: the Gladiator games quest itself (C5), the stolen helmet to pick up in the bandit camp (C5), Cornelius' lesson for a start in the Land of C (C5), setting `LAND_C_LIVE = true` (C6).

## Built in C5 (the quest "Gladiator games")
- Quest rules: `src/quests/gladiatorQuest.ts` (pure, tested in `tests/unit/gladiator.test.ts`). Steps: 0 not started, 1 to 5, 6 finished. (1) hear all of Caesar Cato's intro (Esc does not count) then (2) beat 3 wolves (counted only in step 2), tell Caesar: 20 coins; (3) beat 3 bandits (counted only in step 3), take the gladiator helmet from its stand in the bandit camp at `PLACES_C.helmet` (walk into it; before three bandits are beaten it says "The bandits are guarding it"), bring it to Cornelius: 30 coins; (4) win the three arena rounds: 40 coins, the arena games are switched on only in step 4; (5) Crassus appears when step 5 starts; after he falls the crowd cheers, then Caesar Cato says everything and gives the letter C and 100 coins (the celebration shows a big green C). Rewards are paid once. Totals: 20 + 30 + 40 + 100 = 190 and the letter C.
- In the game: `Game.questC` (the engine), `Game.questStepC` (getter/setter, `jumpTo`), `Game.helmetMesh` (gold helmet with red crest on a stand with a glowing ring; visible only in step 3 before it is taken). People's special lines come from `GladiatorQuest.dialogue(id)` (Caesar counts wolves, praises the helmet, gives the letter; Cornelius thanks you). The quest log and the yellow marker show the Land of C quest while the hero is in the Land of C, and the Land of A quest in the Land of A. Both quests run side by side and do not affect each other.
- Saves: `questC` and `questCCompleted` in the save file (old saves load as "not started"); loading re-creates the arena switch (step 4) and Crassus (step 5, not yet beaten).
- Lesson in the Land of C: a new game that starts in the Land of C is woken by **Cornelius** (not Alo): "Wake up, little letter! You fell asleep in the forum." plus his controls lines; the lesson panel says "Cornelius' lesson"; talking to Cornelius himself does not count for "talk to someone" (`Tutorial.giver`). `Game.introGiver` is `'alo'` or `'cornelius'`.
- Test API / state: `setQuestStepC(n)` jumps the quest (and switches the arena or spawns Crassus accordingly); `state()` has `questC {...state, completed, objective}`, `helmetVisible`, `introGiver`.
- Tests: `tests/e2e/landc-quest.spec.ts` (the whole quest with real talking, out-of-order things, saving at each step, the lesson in the Land of C). Crassus is beaten for real by a bot in `tests/e2e/landc-combat.spec.ts`.
- Not done: C6 (final checklist for the Land of C, README, turning the Land of C on for everyone).

## Built in C6 (polish and going live)
- `LAND_C_LIVE = true` in `src/world/lands.ts`: the Land of C is open. `?lands=0` in a link switches it off, `?lands=1` forces it on. With it on: the gate in the Land of A opens when the letter A is won, and choosing C on the start screen begins in the Land of C.
- The start screen tells each letter's starting place ("You begin in the caveman Land of A." / "Roman Land of C." / Z begins in the Land of A). The sign at the sealed gate says "Sealed gate, Win the letter A, More lands soon!". `E` at the gate says what to do.
- `CHECKLIST.md` has a Land of C section (items C1 to C13 with the tests that prove them). `README.md` describes both lands, the journey and the test links. `docs/` is built from this version.
- Tests changed for the switch: the "off" tests use `?lands=0`; the start-screen test expects C to begin in the forum. New: `tests/e2e/landc-journey.spec.ts` (real journey with a plain link, choosing C, a pre-Land-of-C save).
- Known rough spots in the Land of C (for the owner's playtest): the numbers of the fights, the speed on the real Mac, NPC name tags can overlap when people stand close, trees can hide small details on the hills, and the sound has no special Roman music yet (the village tune is used everywhere).

## Round 3 (playtest of the Land of C)
- The owner won the letter C. Fights were too easy, so the Land of C fights are a bit harder (numbers in `FEEDBACK.md` round 3 and `LAND_C_SPEC.md`). Speed is smooth, the quest was clear, best parts: the look, the funny talk, the shop and weapons.
- NEXT: the owner chose the **Land of Z** (modern). Interview first (one question at a time), then a plan like `LAND_C_SPEC.md`, then build in stages.

## Land of Z (all stages Z1 to Z6 done, live)
- Interview done (decisions 45 to 51 in `DECISIONS.md`). The build plan and stages Z1 to Z6 are in `LAND_Z_SPEC.md`. NEXT: the owner plays the Land of Z (a playtest round like round 3). Note for the owner: the Mega Robot is fought on the Tower Plaza at the foot of the Central Tower, not on a rooftop (the game has one floor level).

## Built in Z1 (three lands)
- The Land of Z has its own ground (flat city, hills and mountain wall outside it), places (`CITY_HALL`, `TOWER`, `TOWER_PLAZA`, `FACTORIES`, `CONTROL_ROOM`, `PARK`, `STATION` in `terrain.ts`), zones and safe zone (city hall, radius 75), a light-blue sky and fog, and teleports `z_hall`, `z_tower`, `z_factory1-3`, `z_park`, `z_station`, `z_gate`, `c_gate_east`. Ground and the modern gate are in `src/gfx/landZ.ts`. The city buildings come in Z2.
- Second gate: the Land of C has an east gate (`GATE_C_EAST`), sealed with marble until the letter C is won, then open. It leads to the Land of Z (arrive at about x 2795) and the Z gate leads back (arrive at about x 1705). Travel uses `ARRIVAL` (A, C, Z, C_FROM_Z) so there is no bouncing.
- Switch: `LAND_Z_LIVE = false`. `?z=1` turns the Land of Z on for testing, `?lands=0` turns every new land off. While off, the east gate stays sealed and choosing Z starts in the Land of A. A save made in Z still loads (`land: 'Z'`).
- Starting in Z (`&land=z`) wakes the hero at the City Hall plaza; Zack's lesson is not built yet, so the tutorial is skipped there until Z5. Quest log in Z says "The adventure is coming soon!".
- Tests: `tests/unit/lands.test.ts` (Z world rules), `tests/e2e/lands-z.spec.ts` (5 tests). Totals: 164 unit, 79 browser, all passing. Pictures: `screenshots/z1-*.png`.
- Not done: city scenery (Z2), people and shop (Z3), robots and weapons (Z4), the quest (Z5), checklist and going live (Z6).

## Built in Z2 (the city)
- Pure layout (tested): `src/world/cityZ.ts`. Streets form a grid (street centres every 36 m from the land centre; the main street z=0 from the gate to City Hall and the street x=0 stay free). `cityBlocks()` gives about 30 skyscraper blocks (box, two-tier, round; heights 18 to 70; window tint; some neon strips; some antennas) that never touch a special place. Also `FOUNTAIN`, `HALL_BUILDING`, `Z_MART` and `ROBOT_LAB` (the two shops on the City Hall plaza, where Zara and Zack will stand in Z3), `factoryFront(i)`, `factoryButton(i)` (the big reset button for stage Z4/Z5), `CAR_LANES`.
- Graphics: `src/gfx/cityZ.ts` (`buildCity`), merged by `mergeStatic` in `landZ.ts`. Window textures repeat once per 4 m. Contains: City Hall (columns, clock tower, flags), fountain, benches, Z-Mart, Robot Lab, a welcome arch over the main street, the Central Tower (180 m, glowing rings, observation deck, Z sign) with a ringed plaza, the Control Room (red door, dish), three factories (each with a coloured stripe and sign, chimneys with smoke, tanks, crates, robot arm, and a red reset-button pedestal in the front yard), the park (pond, 30 trees, flowers, benches, playground), Zeta Station (building, platform, canopy, rails, a three-car train) and cars (12 drive on three streets, about 40 parked) drawn as instanced meshes, plus clouds.
- Hooks for later: `landZ.setFactoryRebooted(i, done)` (button turns green, smoke stops), `landZ.setControlRoomOpen(open)` (door turns green). Not called yet.
- Solid things use round colliders around the edges (buildings, City Hall, shops, tower, fountain, train, trees, parked cars). Moving cars are not solid (they are only for show, on streets away from the main street).
- Cost: worst view 92 draw calls and about 150 000 triangles (limit 300 calls). Tests: `tests/e2e/lands-z-scenery.spec.ts` (pictures `screenshots/z2-*.png`, counts, walking), unit tests for the layout in `tests/unit/lands.test.ts`. Totals: 169 unit, 81 browser, all passing.
- Not done: people and shop (Z3), robots and weapons (Z4), the quest (Z5), checklist and going live (Z6).

## Built in Z3 (people, talk and the Z-Mart)
- Ten people in `src/data/npcs-z.json` (all the letter Z, names start with Z): Mayor Zed (ruler, in front of City Hall), Zara (shop, at the Z-Mart), Zack (engineer, at the Robot Lab; gives the lesson), Zoe (child), and villagers Zane, Zita, Zeke (park), Zola (station), Zippy (courier), Zorba (cook). Quest lines exist for every step 0 to 6 (Zed has a different line at each step); villagers have two funny lines. `Game.questStepZ` is a placeholder that returns 0 until the quest exists (Z5).
- Modern look in `src/gfx/npcViews.ts`: hoodie and white sneakers on everybody, plus a top hat and tie (Zed), cap and apron (Zara), yellow hard hat with lamp and wrench (Zack), backpack and bow (Zoe), chef hat (Zorba), courier cap and parcel (Zippy), headphones (the rest).
- Z-Mart (`shop.json`, shop id `Z`): pistol 80 (12 dmg, range 35, swing 0.4, shoots like the bow), taser 100 (8 dmg, reach 2.2, swing 0.5, has `stun: 1.5` in the data but the stun is built in Z4), minigun 200 (5 dmg, range 28, swing 0.12, hold-to-fire comes in Z4), Modern vest 150 (x0.7 damage, stacks with the Roman shield: 0.525). Zara buys circuit chips 6, drone rotors 4, robot gears 5 (the sell tab shows all parts in every shop, like before). Weapon models for the three guns are in `weaponMesh.ts`; bullets are small yellow balls.
- Zack's lesson is already switched on for a new game that starts in the Land of Z ("Zack's lesson", the tutorial skips Zack himself for "talk to someone"). The temporary rule in `main.ts` (no lesson in Z) is removed.
- Tests: `tests/unit/people-z.test.ts` (people, dialogue steps, positions, shop prices, vest stacking, pistol shot), `tests/e2e/lands-z-people.spec.ts` (everybody reachable, talk, buy pistol and vest, lesson, pictures `screenshots/z3-*.png`). Two old unit tests now expect the three new parts and ten new people. Totals: 179 unit, 85 browser, all passing.
- Not done: robots and weapon mechanics (Z4), quest (Z5), checklist and going live (Z6).

## Built in Z4 (robots, weapons and buttons)
- New enemies in `enemies.json`: small robot (40 HP, 10 dmg, speed 6, notices 10 m, drops circuit chip), drone (30 HP, 8 dmg, flies at 2.4 m, notices 14 m, shoots a spark from up to 12 m every 2.5 s after a 0.5 s warning, keeps 5 to 9 m away, drops drone rotor), guard robot (110 HP, 14 dmg, speed 3.5, 1 s wind-up, drops robot gear, coins 8 to 12), Mega Robot (450 HP). All respawn after 90 s except the Mega Robot. Models in `enemyViews.ts` (`buildRobot`; drone rotors spin).
- Drone sparks: `Spark` in `combat/enemy.ts` (slow, 9 m/s; walking sideways or jumping dodges it). `Enemy.onShoot`; `Game.fireSpark`, `Game.sparks`. Robots never attack a hero on City Hall Plaza (safe zone).
- Mega Robot: `MegaRobot` and `MEGA_MOVES` in `combat/boss.ts` (slam 14 after 1.1 s, stomp wave 8 dmg + 1 s stun within 7 m after a 1.4 s warning every 10 s, two small robots at half health, stays within 24 m of its place south of the Central Tower, heals if the hero falls). `Game.spawnMega()` (the quest in Z5 will call it), boss bar says "Mega Robot".
- Weapons: the minigun fires every 0.12 s while the button is held (all weapons already repeat while held) and is a bit wild (`wild` 0.12 rad). The taser stuns for 1.5 s (`Target.tase`); after a stun the target cannot be tased again for 1.2 s (bosses: 4 s), so no stun-lock. Pistol bullets and minigun bullets are small yellow balls.
- Robots live in `SPAWNS_Z` (`zones.ts`): 8 small robots in the streets and the park, 4 drones, one guard robot in the front yard of each factory. They are appended after the other spawns so old saves still match.
- Factory reset buttons: `Factories` in `src/quests/factories.ts` (pure). Press E at the red button (3 m): if the guard robot is still standing "The guard robot is in the way!", else the factory is rebooted (button turns green, smoke stops, the guard never comes back), event `factoryRebooted`. `Factories.unlocked` (true for now) is for the quest to lock the buttons until step 3. Saved in the save file (`factories`, old saves have none).
- Test API: `spawnMega`, `hurtMega`, `pressButton(i)`, `standNearButton(i)`; state has `factories`, `mega`, `sparks`.
- Tests: `tests/unit/robots.test.ts` (numbers, behaviour, sparks, Mega Robot, taser, minigun, factories, save, spawns), `tests/e2e/lands-z-combat.spec.ts` (each robot, drone sparks and pistol, taser and minigun, buttons and saving, a bot that beats the Mega Robot with the pistol in about 19 s of game time without being hit, pictures `screenshots/z4-*.png`, draw calls). Totals: 199 unit, 92 browser, all passing.
- Known: the Mega Robot is slower than the hero, so a careful player with the pistol wins without a scratch (same as Crassus). To make it harder later: give it a faster slam or a longer-range attack. Moving cars do not block the hero. Not done: the quest (Z5), checklist and going live (Z6).

## Built in Z5 (the quest "Robot rebellion")
- Rules: `src/quests/robotQuest.ts` (pure, tested in `tests/unit/robotquest.test.ts`). Steps: 0 not started, 1 to 5, 6 finished. (1) hear all of Mayor Zed's intro (Esc does not count) then (2) beat 3 small robots (counted only in step 2), tell Zed: 20 coins; (3) reboot the three factories (the red buttons work only in step 3; beat the guard first), then tell Zack: 30 coins; the Control Room door turns green when the third factory runs; (4) take the Master Key card floating in front of the Control Room (walk into it; before the factories are done it says the room is locked, and it must be after Zack is told): 40 coins; (5) the Mega Robot wakes up on the Tower Plaza when step 5 starts; after it falls the city cheers, then Mayor Zed says everything and gives the letter Z and 100 coins (green-blue big Z celebration). Rewards are paid once. Totals: 20 + 30 + 40 + 100 = 190 and the letter Z.
- In the game: `Game.questZ`, `Game.questStepZ` (getter/setter, `jumpTo`), `Game.keycardMesh`, `PLACES_Z` in `zones.ts` (Zed, Zack, streets, key card, tower). Quest log and marker show the Robot rebellion quest while the hero is in the Land of Z. `Factories.unlocked` follows the quest (only step 3).
- Saves: `questZ` and `questZCompleted` (old saves: not started). Loading re-creates the door state and the Mega Robot in step 5.
- Lesson: Zack's lesson (already from Z3) works with this quest.
- Test API / state: `setQuestStepZ(n)`, state has `questStepZ`, `questZ {...state, completed, objective, controlRoomOpen}`, `keycardVisible`.
- Tests: `tests/e2e/lands-z-quest.spec.ts` (the whole quest with real talking, out-of-order things, Esc, the locked Control Room, saving at every step) and the Z4 tests set quest step 3 before using buttons. Pictures `screenshots/z5-*.png`. Totals: 209 unit, 95 browser, all passing.
- Not done: Z6 (checklist for the Land of Z, README, a final look at fight difficulty, turning the Land of Z on for everyone and the docs build).

## Built in Z6 (polish and going live)
- `LAND_Z_LIVE = true` in `src/world/lands.ts`: the Land of Z is open. The east gate of the Land of C opens after the letter C, and choosing Z on the start screen begins in the Land of Z with Zack's lesson. `?lands=0` switches the Land of C and the Land of Z off (tests), `?z=1` forces the Land of Z on.
- The Mega Robot is a bit harder (speed 5.2 instead of 4.5, slam every 2.4 s instead of 3, stomp wave every 8 s instead of 10). The test bot (perfect kiting with the pistol) still beats it in about 19 s without a scratch, so a careful human will too. Watch the owner's playtest and tune the numbers in `enemies.json` and `MEGA_MOVES` (`boss.ts`).
- `CHECKLIST.md` has a Land of Z section (Z1 to Z14 with the tests that prove them). `README.md` describes the three lands, the second gate and the Robot rebellion. `docs/` is built from this version.
- Tests changed for the switch: the "off" tests use `?lands=0`; the start-screen tests expect Z to begin on City Hall Plaza; `menus.spec.ts` uses `?lands=0` (so Z begins in the village with Alo). New: `tests/e2e/lands-z-journey.spec.ts` (the journey with a plain link).
- Known rough spots in the Land of Z (for the owner's playtest): the fights may be too easy or too hard, the driving cars are not solid, the speed on the real Mac (about 90 draw calls and 150,000 triangles in the busiest view), name tags can overlap, the Mega Robot fight happens on the ground (the tower plaza) not on a rooftop, and there is no special modern music yet (the village tune is used everywhere).

## Round 4: bigger lands (the owner asked: "make all the lands bigger")
- Every land is 1.5 times as wide: the wall radius of the Land of A went 285 to 428, the Land of C and the Land of Z 258 to 387 (`WORLD_RADIUS`, `LAND_C_RADIUS`, `LAND_Z_RADIUS`). The old places stay where they were; the new ring around them is filled in. The gates moved out to the new edges (`GATE_A` x 381, `GATE_C`, `GATE_C_EAST`, `GATE_Z` 359 from the land centre) with their arrival spots 25 m inside. Terrain meshes are bigger (cells of 6 m), mountain walls, ground colours, far mountains, clouds and fog distance moved out.
- More to find: more trees and rocks in all lands; `SPAWNS_FAR` (zones.ts) puts more animals, wolves and bandits, and robots and drones in the outer parts (appended last so old saves still match). The city of Z grew from about 35 to about 150 skyscraper blocks (`CITY_RADIUS` 300) with more lamps, lines and parked cars; `z_city` zone is 400 m wide.
- Speed work: the city blocks are built in 200 m chunks (`chunks` in `cityZ.ts`) so far chunks are skipped, and all plain coloured meshes of the city share two vertex-colour materials (`paintVertexColors`), so the city needs few draw calls (worst view 214, limit 300). `mergeStatic` keeps vertex colours now. Triangle limit in the scenery tests is 400 000 (it was 250 000).
- Tests: hard-coded gate numbers changed in the unit and browser tests (A gate 381, arrival 369; C west gate 1141, arrival 1166; C east gate 1859, arrival 1834; Z gate 2641, arrival 2666). `visibleMeshes()` in the test API shows what is drawn.

### Round 4: glitch fixes (the owner saw: walking through things, stuck or falling, things that look wrong)
- Stuck: `pushOut` now tries five times and then steps to the nearest free spot (`freeSpot`, `overlaps` in `colliders.ts`); `HeroBody.teleport` lands on a free spot, so a teleport, a wake-up or an arrival can never put the hero inside a camp tent, a factory tank or a person. `tests/e2e/glitches.spec.ts` checks every teleport name, wake-up spot, gate arrival and every person.
- Walking through things: people are solid for the hero (`Game.separateBodies`), driving cars in the city are solid (`LandZ.carCircles`), street lamps and cones have colliders, and animals and robots are pushed out of the hero (body sizes in `BODY_RADIUS` are smaller than the club's reach so every weapon still hits).
- Looks wrong: the camera's near plane is 0.5 instead of 0.1, so flat things on the ground (road lines, sidewalks) do not flicker in the distance; the lines and sidewalks are a little higher; name tags now fade out beyond 26 m (they used to shine through buildings from far away and overlap in crowds).
- Still unknown: the owner did not say exactly which things were walked through or where the hero got stuck; if it happens again, ask for the place and the thing.

## Land of B (stage B1 done: four lands)
- Plan in `LAND_B_SPEC.md` (decisions 52 to 59). The Land of B (Bronze Age) stands far to the west: centre (-1500, 0), radius 387. `LandId` is `'A' | 'B' | 'C' | 'Z'`; `landAt` says B for x < -750. Terrain `heightB`, places `MOOT`, `FORGE`, `FARMS`, `BEAR_WOODS`, `HILLFORT` in `terrain.ts`, zones `b_*` and safe zone (Moot Circle, r 70) in `zones.ts`, teleports `b_moot/forge/farms/woods/hillfort/gate` and `a_gate_west`.
- Gates: a second gate on the west edge of the Land of A (`GATE_A_WEST` (-381, -30), sealed with stone slabs until the letter A is won, sign "Land of B this way!") leads to the Land of B (`ARRIVAL.B`); the wooden bronze-trimmed gate at the east edge of the Land of B (`GATE_B`) leads back (`ARRIVAL.A_FROM_B`). Both built in `src/gfx/landB.ts` (also the B ground). `Game.gateWestOpen`, `Game.landBEnabled`, `LandB.setAGateOpen`. The Land of A keeps trees away from the west gate. The east gate of the Land of A still leads to the Land of C.
- Switch: `LAND_B_LIVE = false`. `?b=1` turns the Land of B on for testing, `?lands=0` turns every new land off, `&start=B&land=b` starts in B. The start screen shows a B card only when the land is open.
- Letter B power **Bull Rush** (`bull_rush` in `abilities.json`, `abilities.ts`): a dash of 8 m forward; everything within 2 m of the path takes 12 damage and is stunned 1.5 s; walls and trees stop it; 22 s cooldown. Effect: poofs along the path.
- Tests: unit (`lands.test.ts` Land of B part), browser `tests/e2e/lands-b.spec.ts` (places, gates both ways, switch off, Bull Rush, start screen, defeat and saving). Totals: 216 unit, 103 browser, all passing. Pictures `screenshots/b1-*.png`.
- Not done: scenery (B2), people and shop (B3), enemies (B4), quest (B5), polish and going live (B6). Until B3, the lesson for a new game in B is given by Alo (B1 placeholder).

## Land of B (stage B2 done: scenery)
- Layout (pure, tested): `src/world/placesB.ts`: `CHIEF_HALL`, `MARKET`, `STONE_RING`, dirt roads `ROADS_B` and `roadDistanceB`, `hutSites()` (about 17 round huts on two rings, none on a road), `HILLFORT_GAP` (the entrance of the hillfort faces the village).
- Graphics: `src/gfx/sceneryB.ts` (`buildSceneryB`), merged in `landB.ts` with the shared vertex-colour trick (`paintVertexColors`). Contains: the Moot Circle (12 standing stones with bronze bands, fire pit, seats, banners), the chief's long hall (straw roof, gable horns, sign), Brea's market stall (striped awning, wares, sign), the forge (furnace, chimney, glow, anvil, bellows, sword rack), round huts with fences and haystacks, the farms (fence, haystacks, round barn, ox carts, 1500 wheat tufts), the hillfort (palisade with an entrance gap, bronze gate posts, watchtower, three tents, camp fire), the dark Bear Woods (about 270 trees), scattered trees and rocks, far green hills, clouds, and dirt roads painted on the ground.
- Solid: stones, fire pit, hall, stall, forge, huts, haystacks, barn, carts, palisade, tents, tower, trees, rocks (round colliders). The road from the gate to the village is free.
- Cost: worst view 54 draw calls and about 300 000 triangles (most are the instanced trees and wheat, which are drawn even when off screen). Test API: `hutSite()`, `hillfortGate()`.
- Tests: `tests/e2e/lands-b-scenery.spec.ts` (counts, 10 pictures `screenshots/b2-*.png`, draw calls, walking) and a unit test for the layout in `lands.test.ts`.
- Not done: people and shop (B3), enemies (B4), quest (B5), polish (B6).

## Land of B (stage B3 done: people, talk and Brea's market)
- Ten people in `src/data/npcs-b.json` (all the letter B, names start with B): Chief Bran (ruler, in front of the chief's hall), Brea (shop, at the market stall), Brokk (blacksmith, at the forge, gives the lesson), Bibi (child), villagers Bela, Boris, Bo, Bronwen (on the road), Barnaby (farms), Bruna (road to the woods). Lines for every quest step 0 to 6 (Bran has a different line at each step); `Game.questStepB` is a placeholder (0) until the quest in B5.
- Bronze Age look in `npcViews.ts`: wool tunic in the person's colour, leather belt with a bronze buckle, leather shoes; Bran: bronze neck ring and circlet, cloak, staff; Brea: straw hat, apron, pouch; Brokk: sooty headband, apron, hammer; Bibi: braids and a ribbon; the rest: headband with a feather.
- Brea's market (`shop.json`, shop id `B`): bronze sword 30 (16 dmg, reach 2.4, swing 0.45), bronze spear 45 (18 dmg, reach 3.8, swing 0.55), hunting bow 60 (11 dmg, range 32, swing 0.65, shoots arrows), bronze shield 70 (x0.8 damage taken, stacks with shield and vest). Brea buys bear claws (6; the sell tab shows all parts in every shop). Models for the three weapons in `weaponMesh.ts`.
- Brokk's lesson is on for a new game that starts in the Land of B ("Brokk's lesson").
- Tests: `tests/unit/people-b.test.ts`, `tests/e2e/lands-b-people.spec.ts` (everybody reachable, talk, buy sword and shield, lesson, pictures `screenshots/b3-*.png`). Old tests that count people (40 now) or the sell list (bear claw) were updated.
- Not done: enemies (B4), quest (B5), polish and going live (B6).

## Land of B (stage B4 done: enemies)
- New enemies in `enemies.json`: bear (70 HP, 12 dmg, speed 5, notices 9 m, wind-up 0.7 s, drops a bear claw, coins 4 to 6), thief (55 HP, 10 dmg, speed 5.5, notices 10 m, coins 3 to 5), Bandit King (420 HP). Models in `enemyViews.ts` (bear: brown, big; thief: masked hooded letter B with a dagger and a loot sack; king: a big letter B with a horned bronze helmet, bronze breastplate and shield, red cape and a club).
- Bandit King: `BanditKing` and `KING_MOVES` in `combat/boss.ts` (club slam 13 after 1.2 s, ground smash 8 dmg + 1 s stun within 6.5 m after a 1.3 s warning every 9 s, two thieves at half health, stays within 20 m of the top of the Hillfort, never respawns, heals if the hero falls, cannot be taser-locked). `Game.spawnKing()` (the quest in B5 will call it), boss bar "Bandit King". Test API: `spawnKing`, `hurtKing`; state has `king`.
- Where they live: `SPAWNS_B` in `zones.ts` (6 bears in the woods, 4 boars on the farms, thieves in the hillfort and on the road, and more in the outer parts), appended last so old saves still match.
- Fixed a glitch for all lands: animals, robots, coins and floating numbers were drawn at height 0 even on hills (the Hillfort is 12 m high, so its thieves stood under the ground). They now follow the ground (`heightAt`).
- Tests: `tests/unit/bronze-enemies.test.ts`, `tests/e2e/lands-b-combat.spec.ts` (each enemy, the land is lived in, a bot that beats the Bandit King with the bronze sword in about 24 s of game time with 80 HP left, pictures `screenshots/b4-*.png`, draw calls).
- Not done: the quest (B5), checklist, README and going live (B6).

## Land of B (stage B5 done: the quest "The stolen bronze")
- Rules: `src/quests/bronzeQuest.ts` (pure, tested in `tests/unit/bronzequest.test.ts`). Steps: 0 not started, 1 to 5, 6 finished. (1) hear all of Chief Bran's intro (Esc does not count) then (2) beat 3 bears (step 2 only), tell Bran: 20 coins; (3) beat 3 thieves at the Hillfort (step 3 only), take the Bronze Chest (walk into it; before the thieves are beaten it says "The thieves are guarding it"), bring it to Brokk (not Bran): 30 coins; (4) walk into the three bronze bars lying in the wheat of the farms: 40 coins when the third is taken; (5) the Bandit King appears when step 5 starts; after he falls the village cheers, then Chief Bran says everything and gives the letter B and 100 coins (a big golden B). Rewards are paid once. Totals 20 + 30 + 40 + 100 = 190 and the letter B.
- In the game: `Game.questB`, `Game.questStepB` (getter/setter, `jumpTo`), `Game.chestMesh` (a chest with bronze bands and a ring, visible only in step 3 before it is taken), `Game.barMeshes` (three floating bronze bar stacks visible in step 4), `PLACES_B` in `zones.ts` (Bran, Brokk, woods, hillfort, chest, bars). Quest log and marker show this quest while the hero is in the Land of B.
- Saves: `questB` and `questBCompleted` (old saves: not started). Loading re-creates the Bandit King in step 5.
- Test API / state: `setQuestStepB(n)`, state has `questStepB`, `questB {...state, completed, objective}`, `chestVisible`, `barsVisible`.
- Tests: `tests/e2e/lands-b-quest.spec.ts` (the whole quest with real talking, out-of-order things, Esc, the guarded chest, saving at every step, nobody stuck at the chest and bars). Pictures `screenshots/b5-*.png`. Totals: 243 unit and the browser tests, all passing.
- Not done: B6 (checklist, README, final difficulty look, turning the Land of B on for everyone).

## Land of B (stage B6 done: polish and going live)
- `LAND_B_LIVE = true` in `src/world/lands.ts`: the Land of B is open. The west gate of the Land of A opens when the letter A is won, and choosing B on the start screen begins in the Land of B with Brokk's lesson. `?lands=0` switches the Land of B, the Land of C and the Land of Z off, `?b=1` forces the Land of B on.
- `CHECKLIST.md` has a Land of B section (B1 to B13 with the tests that prove them). `README.md` describes the four lands and the second gate on the west of the Land of A. `docs/` is built from this version.
- Tests changed for the switch: the "off" tests use `?lands=0`; new `tests/e2e/lands-b-journey.spec.ts`. Totals: 243 unit, 118 browser, all passing.
- Known rough spots in the Land of B (for the owner's playtest): the fight numbers (the Bandit King is slower than the hero, so a careful player wins easily; the bot test beats him in about 24 s with 80 HP left), the speed on the real Mac (the lands are bigger and have many trees), name tags can overlap, the village tune is used everywhere, the forge fire and camp fires do not flicker, and the thieves have no special hideout inside (just tents and a fire).
- NEXT: the owner plays the Land of B (and the bigger lands) and gives feedback; then the next land (Pirate Isles P, Space Land S, D, E, F ...).

## Round 4b: glitches in the Wolf Hills (owner report)
- Found and fixed: (1) the hero's round shadow stayed at height 0.03 and shrank with the absolute height, so on hills (the Wolf Hills and every hilly land) it was buried under the ground or showed up in the wrong place; it now lies on the ground (`heightAt + 0.04`) and shrinks only with the height above the ground. (2) Animals, robots and thieves walked through trees, rocks and buildings (1 in 100 samples was inside something solid); now ground animals are pushed out of solid things every step, and are born on a free spot (`freeSpot` in `addEnemy`). Flying ones (dragonflies, drones) still fly over.
- Checked and fine: the Wolf Hills have no pockets the hero cannot reach (flood fill over 44 000 spots), and walking through them in 40 directions has no jumps.
- Test: the last test of `tests/e2e/glitches.spec.ts` (shadow on the ground; animals inside solid things under 0.2%). Test API: `blockedAt(x, z)`; state has `shadowY`.
- Still unknown: if the owner meant something else in the Wolf Hills, ask for what and where.

## Round 4c: glitches with the bears (owner report)
- Checked and fine: the Bear Woods have no pockets the hero cannot reach (flood fill over 32 000 spots), bears chase through the trees without freezing, jumping or standing inside trees, and the bear keeps its size after respawning.
- Fixed: (1) the camera sat inside the leaves of trees in the dense woods (a tree crown filled the screen). Trees now have crowns for the camera (`addCrown`, `inCrown`, `pushOutCrowns` in `colliders.ts`, used by `CameraRig`): the camera keeps 1.4 m from the leaves, moves closer to the hero when the woods are too dense, and goes under the leaves when the hero stands under a tree. Crowns exist for the trees of the Land of A, B and C olives (not the thin cypresses, not the Land of Z park). (2) The bear is a big animal (model scale 1.25) but was pushed out of the hero only to 1.3 m, so its body overlapped the hero; bears now keep 1.9 m (still inside the reach of every weapon).
- Test: the last test of `tests/e2e/glitches.spec.ts` (240 camera spots in four places: never inside leaves). Test API: `cameraInLeaves()`.
- Still unknown: if the owner meant something else with the bears (for example how they move or look), ask.

## More things and more stories (owner request: decisions 60 to 65, plan in `LAND_MORE_SPEC.md`)
### M1 done: more things
- About double the trees: Land of A about 2100 (forest 1000), Land of C about 1100 olives and 480 cypresses, Land of B about 1180 trees. Trees and rocks are instanced in 120 m chunks (`src/gfx/chunkInstanced.ts`), so the trees far away are not drawn.
- Second villages ("hamlets"), pure layout in `src/world/hamlets.ts` (`HAMLETS`, `hamletHouses`, `suburbHouses`): Land of A: River Camp and Sunrise Camp (fur huts, fire pit, fence); Land of B: North Farm and South Farm (clay huts with thatch, haystacks); Land of C: Villa Rustica and Ostia Hamlet (white houses with red roofs and columns, a well). Each stands on a flat clearing (`flatHamlets` in `terrain.ts`), has a zone with its name and solid houses. Built in `src/gfx/extras.ts`.
- Bigger city of Z: a suburb of about 118 small houses with lawns on two rings outside the skyscrapers (the street to the gate stays free) and a street tree at most block corners.
- Cost: worst view 242 draw calls and about 310 000 triangles (limits 300 and 450 000). Tests: `tests/e2e/more-things.spec.ts` (counts, 12 pictures, draw calls, nobody stuck, walking into the villages) and a unit test for the layout in `lands.test.ts`.

### M2, M3, M4 done: the extra storylines framework, the mammoth hunt (A) and the golden bull (B)
- Generic pure engine `src/quests/sideQuest.ts` (`SideQuest`): step kinds `visit` (walk into places), `kill`, `boss`, `race`, `buttons`; coins at each step (60 per story); the giver's promises (starting, the weapon at the end) are kept only after all his lines were said; out-of-order things do not count; a race or train can be run again. Definitions in `src/quests/sideQuestDefs.ts`, places in `src/world/sidePlaces.ts` (`SIDE`). One story per land: `mammoth` (A), `bull` (B), `race` (C), `train` (Z).
- Game: `Game.side` (one `SideQuest` per id), the quest log shows a second box "Extra story" under the main quest (`Hud.setSide`), the marker follows the main quest until it is complete and then the extra story, glowing rings on "visit" places (`updateSideMarks`), saved as `sideQuests` (old saves: not started). Test API: `setSideStep(id, n)`, `hurtMammoth`, `hurtBull`; state has `side`, `mammoth`, `bull`.
- New people (names start with their land's letter): Atlas (A, in the village), Bertha (B, at the farms), Cassian (C, at the chariot track), Zelda (Z, on the station platform). New zone "The Chariot Track". New special weapons (price 999, not in any shop): Mammoth Tusk Spear (22 dmg, reach 4.2), Golden Bull Axe (20 dmg, reach 2.4), Charioteer's Whip (11 dmg, reach 3.4, swing 0.3), Stun Baton (10 dmg, reach 2.4, stun 1 s).
- **A, The great mammoth hunt** (Atlas): find three giant footprints (15 coins), beat three boars for bait (15), put the bait at the Quiet Meadow (10), beat the Mammoth (20; `Mammoth`/`MAMMOTH_MOVES` in `boss.ts`: 360 HP, slam 12, stomp 7 within 7 m, two boars at half health); tell Atlas to get the Mammoth Tusk Spear.
- **B, The runaway golden bull** (Bertha): follow three hoof prints (15), collect three wheat sheaves (15), calm the Golden Bull (30; 240 HP, circles and charges; when beaten down to 25% it calms with "MOO! Calm now." and goes home, no drops); tell Bertha to get the Golden Bull Axe.
- Trees keep out of the new villages and the chariot track.
- Tests: `tests/unit/sidequest.test.ts` (all four stories, promise rules, places, save), `tests/e2e/side-quests.spec.ts` (places reachable, the whole mammoth hunt and golden bull with real talking, saving mid-way, pictures `screenshots/m3-*.png`, `m4-bull.png`).
- Not done: the chariot race (C, M5) and the train rescue (Z, M6): their hooks `startRace` and `startTrain` only show a message for now.

### M5 and M6 done: the great chariot race (C) and the train station rescue (Z)
- **C, The great chariot race** (Cassian, at the chariot track east of the forum; track `RACE` in `terrain.ts`, flat, trees keep out): pure rules in `src/quests/race.ts` (`RaceEngine`: countdown 3, 2, 1, GO; three laps; eight checkpoints round the circle that must be passed in order; three rivals with their own speeds (a little different each race); a rival first over the line, 150 s, or leaving the track means you lost and may race again). The race starts when Cassian has finished his lines (the second talk): the hero is put at the start line, climbs on a chariot (`buildChariot`, 1.4 times faster: `HeroBody.speedMul`), rivals have chariots with a horse. Win: 60 coins, then Cassian gives the Charioteer's Whip (and a golden laurel in the message). The track (dirt ring, chequered line, banners, flags) is built in `extras.ts`.
- **Z, The train station rescue** (Zelda, on the platform): the train (`CityZ.train`, its own moving group, solid when parked) rolls away after Zelda's second talk (accelerating, crashes into the buffers after 75 s); three red emergency buttons on the platform (E, 3 m): all three stop it (60 coins; the train stays and later goes back); a crash resets the buttons and the train returns, talk to Zelda to try again. Reward: Stun Baton. Game: `startTrain`, `pressTrainButton`, `stepTrain`; state `train`.
- Tests: `tests/unit/race.test.ts` (the rules and the track), `tests/e2e/side-quests.spec.ts` (all four stories: the race lost once and then won by a driving bot in about 67 s of game time, the train crashed once and then stopped with real key presses; pictures `screenshots/m5-*.png`, `m6-*.png`).
- Known rough spots for the owner's playtest: the extra stories use the quest log box under the main quest; the chariot is a simple model; the train rolls slowly at first; rivals are not smart (they drive round in circles); no special music.

## Round 5: better weapons and shields (owner: "make all the weapons and shields better, good and not glitchy")
- Every weapon has its own way of being held and used (`src/gfx/weaponHold.ts`, `poseWeapon`): swords, clubs and axes swing in an arc; spears, the taser and the stun baton are held forward and jabbed; bows are held upright and pulled back when they shoot; the javelin is held forward and thrown with a flick; the sling whirls; guns are held with the barrel forward and kick back (the minigun shakes); the whip sweeps sideways. Small things (guns, taser, baton) are drawn bigger so they can be seen. Before, the guns pointed up like clubs.
- The hand: a white arm reaches from the shoulder to the weapon (and to the shield) and a white glove holds it, so nothing floats in the air any more. The weapon and the shield sit closer to the body.
- Shields: the Roman shield, bronze shield and the vest (see the earlier round) now have an arm and glove too.
- Pictures: `screenshots/weapons-1.png`, `weapons-2.png` (every weapon at rest and in use).

## Round 6: all the lands better (owner: "make all the lands better, no questions")
- Each land has its own music (`LAND_MUSIC` in `src/audio/music.ts`, `Synth.setLand`): A slow flute and drum in A minor; B a brighter major tune with a triangle flute (112 bpm); C a plucked lyre (92 bpm); Z a quick square-wave arpeggio with a hi-hat on every step (124 bpm). The tune changes when you cross a gate.
- Fires flicker: the stone circle, the forge glow, the hillfort camp fire and the fire pits of the villages (`src/gfx/life.ts`: it finds every glowing kept flame and animates it).
- Ponds: a shallow pond with reeds in each of A (Mirror Pond), B (Reed Pond) and C (Lily Pond), `PONDS` and `WATER_Y` in `hamlets.ts`: a bowl 0.9 m deep with a dry rim, water that gently moves, a zone name; you can wade through them.
- Birds: a flock of 18 birds circles over the land you are in, flapping.
- Tests: music test in `save-audio.test.ts`, pond test in `lands.test.ts`, `tests/e2e/life.spec.ts` (fires, birds, wading, the tune follows the land, pictures).

## Land of D (owner: "Make length D, no questions") - done and live
- Built in stages like B and Z: D1 world (terrain, gates, Dragon Breath), D2 castle town scenery, D3 people and Dara's market, D4 goblins, dark knights and the Dragon, D5 the quest "Dragon trouble" and the extra story "The knight's lost sword", D6 going live (`LAND_D_LIVE = true`). All design choices are my own suggestions: decisions 66 to 75.
- The west gate of the Land of B opens after winning the letter B; the east gate of the Land of D leads back. Card D on the start screen. Save files stay compatible (old saves load, `questD` is optional).
- New tests: `dragon-quest.test.ts`, `lands.test.ts` (D blocks), `lands-d.spec.ts`, `lands-d-scenery.spec.ts`, `lands-d-quest.spec.ts`.
- Questions for the owner: none new. Please play the Land of D: is it clear and fair? Dragon is slower than you; goblins are fast but weak.

## Round 7: very different music per land, and the right name on the loading screen (owner request)
- Music: five very different tunes (A soft flute and toms; B fast folk fiddle with drone and tambourine; C Roman march with lyre, marching drum and horn bass; D slow dark organ with long drone and war drums; Z fast techno with kick, claps, hi-hats and pumping bass). Test: `save-audio.test.ts`.
- The loading screen says "Loading the Land of X…" for the land you are really starting in (also for Continue).

## Round 8a: glitchy weapons, roofs and houses; sometimes hard (owner request)
- Weapons: arrows and stones now follow the ground height and stop at walls, rocks and tree trunks; sword blows cannot go through a wall. (`weapons.ts`, `game.ts`.)
- Roofs: loose tilted slabs (gaps at the ridge, see-through gable ends) are replaced by one closed gable prism (`src/gfx/roofs.ts`) on the Land D houses and smithy, the Land B hall and the Land Z suburb. Houses in D and Z get box-shaped colliders (`addRectCollider`) instead of one big circle.
- Sometimes hard: about 1 in 7 far-away animals is a "tough one" (red glow, a bit bigger, 2.2x health, 1.5x damage, 3x coins). Not near the villages.
- Tests: `round8.test.ts`.

## Round 8b: the Land of E (Columbus time) and very different missions (owner request)
- Land of E built in one go (world, scenery, people, shop, enemies, boss, quest, music, ability): decisions 80 to 85. Live: `LAND_E_LIVE = true`; the west gate of the Land of D opens after the letter D.
- New mission kinds (decision 86): timed runs and defending a place, one new extra mission per land. All land `SideStep`s now: visit, kill, boss, race, buttons, timed, defend.
- The quest log box now shows the quest you are on (a started one first) when a land has two extra missions.
- New tests: `land-e.test.ts`, `sidequest.test.ts` (new kinds), `lands-e.spec.ts`, `lands-e-quest.spec.ts`, `missions.spec.ts`.
- Questions for the owner: none. Please play the Land of E (the voyage, the pier, the pirates) and the new missions. Are the timed runs fair? Is the defence clear?

## Round 9: animation for everything (owner: "make for everything a animation")
- New `src/gfx/anim.ts`: one registry (`registerAnimation`, run once per picture) plus helpers: wind in the trees (a shader on instanced tree crowns, every tree has its own timing), waving flags, chimney smoke (one draw call), flickering flames, merged-but-movable groups.
- World: trees and wheat sway in all lands; windmills in D turn; flags wave (D castle, E palace, pirate flag); chimneys smoke (D, E, the forge); ships in E rock on the waves and the sea ripples; the lighthouse beam turns; the fountain sprays; gates glow and breathe; forge glow and camp fires flicker.
- Characters: the hero leans into a run, waddles, breathes when standing, stretches in the air and squashes when landing; people breathe, sway and hop and wave when the hero is near; animals waddle when they run and sway when they wait.
- Tests: `anim.test.ts`, `animation.spec.ts` (Land of E stays under 300 draw calls: 203).

## Round 10: better everything, the Land of F (Wild West) and three quests per land that must be found (owner request)
- Quests: every land now has three extra storylines (21 in all). They have to be found: the golden "!" over a person (`NpcView.setQuestMark`), the quest log shows only quests you started. (Decisions 88, 89.)
- Land of F, the Wild West, live (`LAND_F_LIVE`): decisions 90 to 93. The west gate of the Land of E opens after the letter E.
- More life: butterflies, jumping fish, tumbleweeds (decision 94). A walking sweep through every land (16 rays each) found no real traps.
- New tests: `land-f.test.ts`, `lands-f.spec.ts`, `lands-f-quest.spec.ts`, `quests-found.spec.ts`.
- Questions for the owner: none. Please play the Wild West and look for the golden "!" in every land: is it easy enough to find the quests?

## Round 12: better roofs in the Land of D (owner request)
- `src/gfx/roofs.ts` has `detailedRoof` and `gableEnd`: curved slopes covered in drawn shingles (clay tile, slate, wooden shakes, thatch), a flare at the eaves, ridge cap, barge boards with finials, rafter ends, a fascia, optional dormer window; the open gable ends are filled with half-timbered walls. The houses, the smithy, the tower caps, the keep, the well and the windmills of the Land of D use them. Houses get stone chimneys with caps, real corner posts and framed end walls.

## Round 13: better lands A, B, C, D, E and Z (owner request)
- Wildflower and grass-tuft patches in A, B, C, D, E (instanced, wind sway, kept cheap: world test stays under the triangle limit); street lamps in Z.
- Build, 301 unit tests and the full e2e suite pass.

## Round 14: owner's big list (dressing room, horses, rails)
- Done: dressing room (name, colour, flip, face hair, hats/gloves/boots/body pieces), real chaseable horses, rideable bought horse, ranch upgrade, long railways in F and Z.
- Not yet done from the list (needs more rounds): checking every quest text uses the right NPC name, more different boss powers and storylines per land, more different music per land.

## Round 15: weather and trains that move (owner request)
- Weather (rain / dust) and trains that roll out and back by themselves in F and Z. Tests in `tests/e2e/weather-train.spec.ts`.

## Round 16: signal lamps, better weather, better powers (owner request)
- Signal lamps on the railways of F and Z; storms with lightning; stronger power effects. Dressing room was done in round 14.

## Round 17: different weathers (owner request)
- Rain, storm, snow, ash, fog, dust and sandstorm, picked per land and per episode. Unit test `tests/unit/weather.test.ts`.

## Round 18: music and travel (owner request)
- Chords and air sounds per land; Travel menu in the pause menu. Tests: `tests/e2e/travel.spec.ts`, music unit test.

## Round 19: the Sky Realm (owner request: "teleport also to a higher world")
- New land S (see decision 101). Tests in `tests/e2e/travel.spec.ts`.

## Round 20: every boss has its own power (owner request)
- Eight bosses, eight powers (see decision 102). Tests: `tests/unit/boss-powers.test.ts`. The "first-timer can win" arena test runs without the special power.

## Round 21: controller, ship, better horse (owner request)
- Gamepad support, ship to buy in the Land of E (there is no sea in F, so the horse is F's ride), horse upgrades. Tests: `tests/unit/gamepad.test.ts`, `tests/e2e/look-horse.spec.ts`.

## Round 22: controller menus, trailer (owner request)
- Controller menu navigation finished (decision 104). Trailer added (decision 105), test `tests/e2e/trailer.spec.ts`.
- Land G moon base was rejected (kept on branch `wip-land-g-moon`, unreleased).

## Round 23: Land G, the age of Napoleon (owner request: "napoleon")
- Land G is live (decisions 106, 107): French town, battery with balloon, windmill hill, vineyard, battlefield, Napoleon's camp; quest, shop, side quests, boss, music. Tests: `tests/unit/land-g.test.ts`, `tests/e2e/lands-g*.spec.ts`. Worst draw calls 88.

## Round 24: pirates on the sea (owner request)
- Pirate ships in the Land of E (decision 108). Tests: `tests/unit/pirateships.test.ts`, `tests/e2e/pirate-ships.spec.ts`. Land of E worst draw calls 183.

## Round 25: pirates, ships, sea monsters, the Land of P (owner request)
- Decisions 109 to 112. Tests: `tests/unit/pirateships.test.ts`, `tests/e2e/pirate-ships.spec.ts`, `tests/e2e/land-p.spec.ts`. Land of P worst draw calls 92.
- Not done / ideas: a shop in Port Skull, music while sailing, the hero ship camera could sit further back.

## Round 26: the letter P with its own power (owner request)
- Letter P, power "Broadside": cannons to both sides, big damage to ships and sea monsters. Won from Pip at the end of Blackbeard's treasure (decision 113).
- Tests: unit (abilities, sidequest), e2e in land-p.spec.ts. Build and all unit tests pass.

## Round 27: big ships, guard ships, pirate islands (owner request)
- Camera far back at sea; ships much bigger (hero ship and pirates).
- Guard ships fight pirates, and you if you shoot them.
- Harder monsters; three pirate islands with quests (decisions 114-116).
- Not done / ideas: a shop on the islands, music while sailing.

## Round 28: island shop and ship customizing (owner request)
- Stalls on the pirate islands, Captain's coat, Pirate sabre (decision 117).
- Ship paint, sails, flag and figurehead (decision 118).
- Not done / ideas: music while sailing.

## Round 29: music while sailing (owner request)
- A voyage tune plays at sea, the land tune returns on shore (decision 119).
- Not done / ideas: none open.

## Round 30: music quality, letter style, no AI traces (owner request)
- Decision 120. The game and the README show no AI mention.

## Round 31: crews on ships, prices, quest weapons, start on P (owner request)
- Decision 121.

## Round 32: more storylines for the Land of P (owner request)
- Decision 122.

## Round 33: more sorts of monsters (owner request)
- Decision 123.

## Round 34: dearer, harder, longer (owner request)
- Decision 124. The main land stories are unchanged (they have many tests); the extra stories are longer.

## Round 35: ship 1000, horse 200 (owner request)
- Decision 125.

## Round 36: guards and pirates (owner request)
- Decision 126.

## Round 37: scroll the letter pick screen (owner request)
- Decision 127.

## Round 38: more storylines for the pirate islands (owner request)
- Decision 128.

## Round 39: professional trailer (owner request)
- Decision 129.

## Round 40: delete the Sky Realm, make the Land of I (owner request)
- Decision 130. New: `src/world/landI.ts` (ground, trenches, craters, places), `src/gfx/landI.ts` (scenery, merged to a few draw calls: at most 91 in the land), `src/data/npcs-i.json`, six stories in `sideQuestDefs.ts`, enemies `trooper`, `stormtrooper`, `baron` (boss class `Baron`), letter power Barrage, shop W, music for the land 'I'. Removed: `skyRealm.ts`, `landS.ts`, star coins. Tests: `tests/unit/land-i.test.ts`, `tests/e2e/land-i.spec.ts`; travel, side-quest, NPC and save tests updated.
- The trailer's last land shot now shows the airfield of the Land of I.

## Round 41: the Land of I, better (owner request)
- Decision 131 (all in `src/gfx/landI.ts`, still at most 111 draw calls).

## Round 42: travel to G, a pure First World War (owner request)
- Decision 132.

## Round 43: a tank to buy and dress, and a horse to dress (owner request)
- Decision 133. New: `src/hero/rides.ts` (options, prices, `chooseRide`, `cleanRides`), `src/gfx/tank.ts`, horse extras in `src/gfx/horse.ts`, `Game.toggleTank/fireTank/openGarage`, `Menus.showGarage`, tank gear in shop W, `rides` in the save. Tests: `tests/unit/rides.test.ts`, one e2e in `tests/e2e/land-i.spec.ts`.

## Round 44: phones (owner request)
- Decision 134. New `src/core/touch.ts`, `Input.stickX/stickY`, `tests/e2e/touch.spec.ts`. Not done yet: a portrait-phone layout (landscape is best), a "turn your phone sideways" hint.

## Round 45: World J, the Land of J (owner request)
- Decision 135. New: `src/world/landJ.ts`, `src/gfx/landJ.ts` (merged scenery), `src/data/npcs-j.json`, `Shogun` in `src/combat/boss.ts`, six stories in `sideQuestDefs.ts` (+ places in `sidePlaces.ts`), enemies samurai/ronin/ninja/shogun, shop J, letter J power `shuriken` (abilities, effects), music J, save ids, travel + letter pick. Tests: `tests/unit/land-j.test.ts`, `tests/e2e/land-j.spec.ts`.

## Round 46: online play (owner request)
- Decision 136, `ONLINE.md` (how it works, how the owner switches it on). New: `src/net/` (`protocol.ts`, `room.ts` the pure room rules, `client.ts` the connection, `online.ts` the game side with chat and the Online box, `remotePlayer.ts` the other letters, `shared.ts` shared enemies and bosses, `config.ts` the server address), `server/` (`worker.ts` for Cloudflare, `dev.ts` for testing, `wrangler.toml`), enemy fields for puppets in `src/combat/enemy.ts`, Online button in the pause menu, CHAT button on touch, typing in a text box no longer presses game keys. Tests: `tests/unit/room.test.ts`, `tests/e2e/online.spec.ts` (two real browsers against a real server: see each other, chat, a hit counts, a different code is another server, shared animals with coins, shared boss).
- NOT done: the server is not deployed (needs the owner's free Cloudflare account, see `ONLINE.md`), so the live game still plays alone. Not tested with real internet delay or more than two players. Not done: showing a friend's boss health bar, sharing arena fights, sharing sea fights (ships, sea monsters) and trains, seeing friends' ships.

## Round 47: trading, P online, every land open, a place in each land (owner request)
- Decision 137. New: `src/net/trade.ts` (pure rules), `src/net/tradeFlow.ts` (window and messages), ships for friends in `remotePlayer.ts`, `landSpots` in the save, travel list always open. Tests: `tests/unit/trade.test.ts`, trade and P tests in `tests/e2e/online.spec.ts`, travel tests rewritten.
- Limits: a trade is made of two messages, so if the internet breaks at the very last moment one side could keep both (rare). Nobody checks a cheater's inventory on the other side.

## Questions for the owner
- Online: send me the server address after the Cloudflare step (see `ONLINE.md`), then I switch it on in the game and for Poki.

## Round 48: Poki and first person (owner request)
- Decision 138. New `src/core/poki.ts`, `scripts/zip.mjs`, `tests/e2e/poki.spec.ts`, `tests/e2e/first-person.spec.ts`. Not tested with the real Poki script (only a stand-in). The online server still needs the owner's Cloudflare token to be deployed.

## Round 49: PS5 controller (owner request)
- Decision 139. `src/core/gamepad.ts` (extra buttons, curve, rumble, kind), `tests/unit/gamepad.test.ts`, `tests/e2e/ps5-pad.spec.ts`.


## Round 50: Meta Quest 3 / VR (owner request)
- Decision 140 (+ weapon only drawn while the right trigger is held; 20% bigger player, foveation, forgiving hits). New `src/vr/vrRules.ts`, `src/vr/domPanel.ts`, `src/vr/vrMode.ts`; VR hooks in `game.ts`/`main.ts`/`testApi.ts`. Tested only with the IWER Quest 3 emulator (swing hurts an enemy, weapon on right hand, menu panel), NOT on a real headset. Not done: hand tracking (controllers only), real-device performance check, sound/haptics tuning. VR needs https (the live page is). Speed/size of swing may need tuning after the owner tries it.

## Round 51: usernames and the ggooaatt name (owner request)
- Decision 141. `menus.ts` (name box), `game.ts` (`setPlayerName`, `giveEverything`), `main.ts`, `playwright.config.ts`, `tests/e2e/username.spec.ts`. Note: the name is not a password, so anyone who types ggooaatt gets everything. It is only stored on the device (no server accounts).

## Round 52: choose your armour (owner request)
- Decision 142. `src/ui/armorScreen.ts`, `game.ts` (`gearOff`, `worn()`), `save.ts`. Armour is still worn by default when bought.

## Round 53: VR + computer together (owner request)
- Decision 143. Works locally; the real server is NOT online yet: owner must click through Render (see ONLINE.md) and give me the address so I can make it the default.
- Question for the owner: send me the Render address and I set it as the default so nobody needs `?server=`.

## Round 54: easy play together (owner request)
- Decision 144. `src/net/p2p.ts`, `client.ts`, `online.ts`, `server/peer-dev.ts`. Tested on one computer with a local matchmaker; NOT yet tried over the real internet (uses the free `0.peerjs.com`).

## Round 55: VR settings (owner request)
- Decision 145. `src/vr/vrMode.ts` (`showSettings`, left-handed mode).

## Round 56: Land of H (Hawaii) (owner request: a land for every letter)
- Decision 146. `src/world/landH.ts`, `src/gfx/landH.ts`, `npcs-h.json`, boss `Hakoa`, power Hula Wave. Tests: `tests/unit/land-h.test.ts`, `tests/e2e/land-h.spec.ts` (draw calls worst 141).
- Next lands in order: K, L, M, N, O, Q, R, S, T, U, V, W, X, Y. Then a glitch-hunt pass.

## Round 57: Land of K (kingdom of knights)
- Decision 147. `src/world/landK.ts`, `src/gfx/landK.ts`, `npcs-k.json`, boss `Kragor`, power Knight Bash. Tests: `tests/unit/land-k.test.ts`, `tests/e2e/land-k.spec.ts` (worst draw calls 128). 414 unit tests pass.
- Next lands: L, M, N, O, Q, R, S, T, U, V, W, X, Y.

## Round 58: Land of L (lost Atlantis)
- Decision 148. Built with a helper script for the repeating wiring; scenery in `src/gfx/landL.ts` (merged meshes, only 14 kelp sway, worst draw calls 161). Tests: `tests/unit/land-l.test.ts`, `tests/e2e/land-l.spec.ts`.
- Next lands: M, N, O, Q, R, S, T, U, V, W, X, Y.

## Round 59: Land of M (moon base)
- Decision 149. `src/gfx/landM.ts` (stars + Earth are single meshes; worst draw calls 143). Tests: `tests/unit/land-m.test.ts`, `tests/e2e/land-m.spec.ts`. Generator fixes done for the later lands.
- Next lands: N, O, Q, R, S, T, U, V, W, X, Y.

## Round 60: Land of N (North Pole)
- Decision 150. `src/gfx/landN.ts` (aurora ribbons, falling snow as one Points object; draw calls under 300 at all 8 places). Tests: `tests/unit/land-n.test.ts`, `tests/e2e/land-n.spec.ts`. Quest sleds/igloos had colliders on quest spots; fixed.
- Next lands: O, Q, R, S, T, U, V, W, X, Y.

## Round 61: Land of O (autumn orchard)
- Decision 151. `src/gfx/landO.ts` (worst draw calls 104). Tests added. Owner then asked to make all the lands prettier: next round.
- Next lands: Q, R, S, T, U, V, W, X, Y.

## Round 62: prettier skies and light for all lands
- Decision 152. Sun, clouds and per-land light colour. Next: per-land detail passes (more trees, flowers, houses, animals) for the older lands, one land per round.

## Round 63: ground detail for the older lands
- Decision 153. `src/gfx/groundDetail.ts` (`addLandDetail`). Triangle budget checked with the land scenery e2e tests (B 397k/400k, so B has only a little).
- Next: more detail ideas per old land (buildings, animals), then lands Q to Y.

## Round 64: Land of Q (desert)
- Decision 154. `src/gfx/landQ.ts` (worst draw calls 101). Tests added.
- Next lands: R, S, T, U, V, W, X, Y.

## Round 65: Land of R (rainforest)
- Decision 155. `src/gfx/landR.ts` (worst draw calls 104). Tests added.
- Next lands: S, T, U, V, W, X, Y.

## Round 66: Land of S (safari)
- Decision 156. `src/gfx/landSafari.ts` (worst draw calls 102). Tests added.
- Next lands: T, U, V, W, X, Y.

## Round 67: Land of T (Toy Town)
- Decision 157. `src/gfx/landT.ts`. Tests added. Quest-spot teddies are not solid.
- Next lands: U, V, W, X, Y.

## Round 68: Land of U (underground mines)
- Decision 158. `src/gfx/landU.ts` (worst draw calls 98). Tests added (477 unit tests pass).
- Next lands: V, W, X, Y.

## Round 69: Land of V (Vikings)
- Decision 159. `src/gfx/landV.ts` (worst draw calls 98). Tests added (484 unit tests pass). The sailing music key `V` is now `SEA`.
- Next lands: W, X, Y.

## Round 70: Land of W (wizards)
- Decision 160. `src/gfx/landW.ts` (worst draw calls 98). Tests added (491 unit tests pass). Ike's shop id `W` is now `WW`.
- Next lands: X, Y.

## Round 71: Land of X (Area X)
- Decision 161. `src/gfx/landX.ts` (worst draw calls 100). Tests added (498 unit tests pass).
- Next land: Y (Yeti mountains), the last one.

## Round 72: Land of Y (yeti mountains) - the last new land
- Decision 162. `src/gfx/landY.ts` (worst draw calls 95). Tests added (505 unit tests pass).
- Every letter now has a land. Next: the glitch-hunt pass across the whole game.

## Round 73: Glitch hunt
- Decision 163. Full e2e sweep fixed stale tests, a triangle-budget overrun in Land C, and a per-step cost that grew with every land (now only nearby NPCs/enemies are processed).
- Known: start-up is about 15 s in the slow test browser (all 26 lands built at load). Lazy building of far lands is the next performance step.

## Round 74: Faster start
- Decision 164. Lazy land building (`ensureLand`, `stepLazyLands` in game.ts) and lazy enemy models (`pendingViews`). Full e2e run: 262 of 263 passed; the one failure was an old triangle limit, now aligned. 505 unit tests pass.
- Next idea: make the 9 older lands lazy too (about 2.5 s more).

## Round 75: Faster start, part 2
- Decision 165. All lands except A are lazy now (`ensureLand`). Full e2e: 261 of 263 passed; the two failures (pirate start inside a house, an old fire count) are fixed and pass.

## Round 76: Glitch hunt 2
- Decision 166. Full e2e: 260 of 263 passed before the fixes; the 3 failures (A west gate, pirate coins) fixed and re-run green. 505 unit tests pass.

## Round 77: Detail in the old lands
- Decision 167. `src/gfx/groundDetail.ts`: stones, stumps, logs, mushrooms per land. Tests pass (505 unit; more-things, world, lands, scenery e2e).

## Round 78: Detail in the new lands
- Decision 168. Full e2e: 262 of 263 passed; the one failure (Land B triangle limit) fixed by trimming B's props, then re-run green. 505 unit tests pass.

## Round 79: Glitch hunt 3
- Decision 169. Full e2e: 262 of 263 passed; the one failure (wolves inside trees) was a real lazy-load bug, fixed; related specs re-run green. 505 unit tests pass.
