# Progress

Last updated: M0 to M5 finished and pushed.

## Status
- [x] Interview with the owner (35 decisions in `DECISIONS.md`)
- [x] Build spec written (`BUILD_SPEC.md`)
- [x] M0 Project setup (Vite, TypeScript, Three.js, Vitest, Playwright; build goes to `docs/`)
- [x] M1 A letter on the screen (all A-Z, ! and ?; see `screenshots/m1-letters.png`)
- [x] M2 Walk around (WASD, jump, third-person camera, fixed-step simulation, see `screenshots/m2-walk.png`)
- [x] M3 Body slots and the equipment screen (six slots drawn as letters, `I` inventory, see `screenshots/m3-body.png`)
- [x] M4 Abilities and cooldowns (Stone Smash, Roman Shield Wall, Zap Drone, HUD icons, see `screenshots/m4-abilities.png`)
- [x] M5 Combat (four animals, five weapons, hero health, coins, defeat, see `screenshots/m5-animals.png`)
- [ ] M6 The Land of A
- [ ] M7 People, dialogue, shop
- [ ] M8 The quest chain and the T-Rex
- [ ] M9 Opening, menus, saving, sound
- [ ] M10 Polish and full checklist

## Known bugs
None yet.

## Notes for the next session
- Start with M6 (the Land of A): valley terrain, five zones, village, campfire, cave, volcano, T-Rex arena. Replace `src/world/terrain.ts` (`heightAt`) and `src/gfx/world.ts` (test field). Put animals at zone spawn points instead of `Game.spawnDefaultEnemies()`. Keep the campfire in `src/world/zones.ts`.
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
