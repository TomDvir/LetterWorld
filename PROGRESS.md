# Progress

Last updated: M0 to M7 finished and pushed.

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
- [ ] M8 The quest chain and the T-Rex
- [ ] M9 Opening, menus, saving, sound
- [ ] M10 Polish and full checklist

## Known bugs
None yet.

## Notes for the next session
- Start with M8 (quest chain and the T-Rex). Set `Game.questStep` (0 = not started, 1 to 5 = current step, 6 = finished); NPC dialogue already changes with it (`src/data/npcs.json`). Listen to `Game.events`: `enemyKilled {type}`, `talkEnded {id}`, `heroDefeated`. Spark spot is `PLACES.spark`, Aba is at `PLACES.aba`, T-Rex arena at `PLACES.arena`.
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
