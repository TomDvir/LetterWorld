# Letter World: Build Spec for AI Agents

Read this whole file before writing code. Then read `DECISIONS.md` (the owner's decisions, they win over anything here) and `PROGRESS.md` (what is already done).

**Who builds this:** AI agents only. No human engineer, no human artist. The owner answers questions in chat and plays the game at the end. Every choice must be simple, testable and doable from a terminal.

**Where you work:** a cloud container that is wiped when the session ends. Anything not committed and pushed to GitHub (`TomDvir/LetterWorld`, branch `main`) is lost. Commit and push after every finished task.

---

## 1. The game in one paragraph

Letter World is a 3D open-world action-adventure for ages 9+. Every character is a letter wearing clothes. Each land belongs to one letter and everyone there has a name starting with it. Time advances through the alphabet: A is 10,000 BC caveman, Z is modern. The hero is a letter too: a belly letter plus head, two arms and two legs, each of which can be any letter the hero owns. Each equipped letter gives its own ability. Letters are won by finishing a land's storyline.

**Version 1 scope (the only thing to build now):** the Land of A, fully working. Nothing else.

## 2. Hard rules from the owner (do not change)

1. Third-person camera, behind the hero.
2. Web game for Chrome on a Mac (an older Mac: keep it light). Keyboard and mouse. No touch, no installer.
3. Chunky cartoon look. Bright colours, rounded thick letters, simple shapes, all made from code.
4. Cartoon fighting, no blood. Defeated enemies spin and vanish with a poof.
5. No main story or villain. Each land has its own story.
6. Ability works only while its letter is equipped. A letter that is only in the inventory does nothing.
7. Ability power is the same in every slot. More powerful letters have longer cooldowns.
8. In V1 the hero always starts in the Land of A, whatever start letter is chosen.
9. Start letter does not count as winning that letter. The player still finishes the land's storyline to own a spare copy.
10. One currency everywhere: Lettercoin.
11. Every land's shop sells weapons from its own era. Land of A sells stone-age weapons only.
12. Defeat: the hero poofs, wakes at the tribe campfire, loses 10% of Lettercoin (rounded down). No game-over screen.
13. Autosave in the browser (localStorage) about every 60 seconds and at key moments (quest done, letter won, shop purchase, equip change).
14. Sound is generated with the Web Audio API. Mute button on screen and key `M`.
15. Game title: **Letter World**.

## 3. Tech stack (fixed, do not swap)

- **Vite + TypeScript + Three.js.** No game editor, no GUI tools.
- **Letters:** glyph outlines from the bundled open-source font **Lilita One** (`@fontsource/lilita-one`, parsed with `opentype.js`), turned into `THREE.Shape`s and extruded with a bevel (`src/gfx/letterMesh.ts`). Current Three.js no longer ships typeface fonts, so do not use `TextGeometry`. Coloured with `MeshToonMaterial`. A dark inverted-hull mesh gives the cartoon outline.
- **Everything else is primitives:** boxes, cylinders, cones, spheres, low-poly noise terrain. No downloaded models, no images, no texture files. Colours are constants.
- **Audio:** Web Audio oscillators and noise. No sound files.
- **Tests:** Vitest for logic. Playwright (Chromium) for browser tests. Chromium is installed in the cloud container at `/opt/pw-browsers/chromium`: do not run `playwright install`. Run Playwright with `--trace off`.
- **Hosting:** build output is committed to `docs/` on `main`. The owner enables GitHub Pages from `main` / `docs` (one setting, no Actions workflow needed).
- **Performance:** cap pixel ratio at 1.5, no real-time shadows (use blob shadows: a dark circle under each character), keep under 300 draw calls, fog to hide the far plane. Target 30+ fps on an old Mac. If WebGL is unavailable show a plain message.

## 4. Repository layout

```
/ BUILD_SPEC.md   DECISIONS.md   PROGRESS.md   README.md   CLAUDE.md
/ package.json  vite.config.ts  tsconfig.json
/ src/
    main.ts                 entry, game loop
    core/    loop.ts input.ts state.ts save.ts rng.ts events.ts
    data/    letters.json abilities.json weapons.json enemies.json npcs.json quests.json shop.json
    gfx/     letterMesh.ts outfits.ts outline.ts terrain.ts props.ts sky.ts particles.ts
    hero/    hero.ts equipment.ts controller.ts camera.ts
    world/   landA.ts zones.ts spawner.ts
    npc/     npc.ts dialogue.ts
    combat/  weapons.ts enemy.ts boss.ts damage.ts
    abilities/ abilities.ts stoneSmash.ts shieldWall.ts zapDrone.ts (spaceGiveMeSpace.ts is data-only in V1)
    quests/  questEngine.ts
    shop/    shop.ts
    ui/      hud.ts menu.ts inventory.ts dialogueBox.ts shopUi.ts
    audio/   audio.ts sfx.ts music.ts
    debug/   testApi.ts      (see section 6)
/ tests/
    unit/    *.test.ts
    e2e/     *.spec.ts
/ docs/                    built game for GitHub Pages (generated)
```

Keep gameplay numbers in `src/data/*.json`, not hard-coded, so lands and letters can be added later without code changes.

## 5. Game data (starting values, tune freely if a test says so)

### 5.1 Controls
| Input | Action |
|---|---|
| `W A S D` | Move |
| Mouse | Look (pointer lock after clicking the canvas) |
| `Space` | Jump |
| Left click | Attack with the held weapon |
| `1`..`6` | Use ability in slot order: belly, head, left arm, right arm, left leg, right leg |
| `E` | Talk / pick up / use |
| `I` | Inventory and equipment screen |
| `Esc` | Pause menu |
| `M` | Mute |

If the same letter is equipped in two slots it counts as one ability (no stacking).

### 5.2 Hero
- Health 100. No regeneration in combat; regenerates 2 HP/s after 5 s out of combat.
- Walk 6 m/s, jump height about 1.5 m. Third-person camera 6 m behind and 2.5 m above, collides with terrain.
- Body: belly letter in the centre. Head, left arm, right arm, left leg, right leg are the equipped letters, each drawn as its own coloured letter mesh and attached at the right place. Empty slot = a small plain stub. Slot letters keep their shape (owner decision).
- Start: title screen, then a letter-pick screen with A, C, Z. Then wake up at the campfire; Alo teaches controls (move, jump, attack, ability, talk).

### 5.3 Letters and abilities (V1 playable: A, C, Z)
| Letter | Ability | Effect | Cooldown |
|---|---|---|---|
| A | Stone Smash | Slam the ground. Enemies within 6 m are stunned 3 s and take 10 damage. Ring and dust effect. | 20 s |
| C | Roman Shield Wall | A horn sound, then 5 s of shields around the hero (testudo). Incoming damage is reduced by 90% during that time. | 25 s |
| Z | Zap Drone | A small drone appears and zaps the nearest enemy within 15 m once per second for 8 damage, for 8 s. | 30 s |
| S (data only in V1) | Give me space! | All enemies within 10 m fly away and fall to the ground. Not obtainable in V1. | 45 s |

Each equipped letter has its own cooldown, shown as an icon with a sweep timer in the HUD.

### 5.4 Weapons (Land of A shop)
| Item | Price | Damage | Notes |
|---|---|---|---|
| Wooden club (hero starts with this) | 0 | 10 | Short reach 2 m |
| Club upgrade bought from shop | 10 | 12 | Short reach 2 m |
| Stone spear | 25 | 14 | Reach 3.5 m |
| Sling | 30 | 8 | Ranged, 25 m, stone projectile |
| Stone axe | 40 | 18 | Reach 2 m, slower swing |

Only one weapon is held at a time; switch from the inventory. Attack has a 0.5 s swing (axe 0.8 s).

### 5.5 Enemies (tuned after playtest 1: the owner found the fights too hard, so the animals are slower, fewer and warn longer; damage and health are unchanged)
| Enemy | HP | Damage | Speed (m/s) | Notices you within | Wind-up | Drops | Behaviour |
|---|---|---|---|---|---|---|---|
| Wild boar | 40 | 10 | 6.5 | 9 m | 0.6 s | 2 to 4 coins | Charges when it notices you |
| Small raptor | 30 | 8 | 6 | 10 m | 0.45 s | 2 to 4 coins | Circles at about 3.5 m, then dashes |
| Sabre-tooth cat | 60 | 14 | 5.5 | 10 m | 0.6 s | 4 to 6 coins | Leaps from 3 to 7 m (every 6 s) |
| Giant dragonfly | 20 | 5 | 4 | 10 m | 0.5 s | 1 to 3 coins | Flies low, dives at you |
| T-Rex (boss) | 300 | 15 | 4.5 (slower than the hero) | 45 m | 1.1 s | 100 coins (via quest) | Bite (15), stomp (10 damage and 1 s stun within 8 m, after a 1.5 s warning ring, every 12 s; jump to dodge), roar at half health (calls 1 raptor). Tuned twice after playtests: a first-time player with only the club and no dodging wins with about half health left |

The hero is safe for 0.8 s after a hit, heals 5 HP per second after 3 s out of a fight, and 12 HP per second when resting in the village. There are 13 animals in the valley, spread out at least 25 m apart (4 boars, 3 raptors, 3 cats, 3 dragonflies; see `SPAWNS` in `src/world/zones.ts`). Enemies respawn 90 s after defeat, except the boss. Defeat effect: spin and poof, no blood.

### 5.6 The Land of A (medium valley, a few minutes to cross)
Zones, roughly: **Tribe village** (centre, campfire, huts, shop), **Forest** (boars, raptors), **Cave area** (sabre-tooth cats, the lost cave), **Volcano** (climb path, spark), **Dinosaur valley** (T-Rex arena, dragonflies). Invisible-wall edge, with a sealed stone gate sign saying "More lands soon" is allowed.

NPCs, all the letter **A** in animal skins, all names start with A:
- **Chief Arok**, wise leader, quest giver and final reward.
- **Anka**, shopkeeper. Buys animal parts. Sells weapons.
- **Aba**, the cave child you rescue.
- **Alo**, hunter, teaches controls and the first fight.

Other villagers: generated names starting with A (for example Ari, Ana, Atta, Ambo). They have one or two lines of chat each.

### 5.7 Quest chain: "Hunt and fire"
| Step | Goal | Reward |
|---|---|---|
| 1 | Talk to Chief Arok in the village. He says the tribe's fire went out. | Nothing |
| 2 | Hunt 3 wild boars and bring the meat. | 20 coins |
| 3 | Find the lost cave, defeat the cats guarding it, rescue Aba, bring Aba home. | 30 coins |
| 4 | Climb the volcano and pick up the Spark. | 40 coins |
| 5 | Defeat the T-Rex. Bring the Spark to the campfire. Chief Arok gives you the letter A. | 100 coins, **letter A in inventory** |

Winning the letter shows a short celebration, then the letter appears in the inventory and can be equipped in any slot. After step 5 the player keeps exploring (open world); a few leftover roaming enemies remain.

### 5.8 Currency and shop
Lettercoin. Enemies drop coins. Quests pay coins. Anka buys animal parts (boar tusk 3, raptor claw 3, cat tooth 5, dragonfly wing 2). Selling happens at the shop UI. Coins show in the HUD.

### 5.9 Save data (localStorage key `letterworld.save.v1`)
Hero start letter, owned letters, equipped slots, held weapon, owned weapons, coins, quest state, position, enemy defeat timers, settings (muted), play time. Include a `version` field. Provide "New game" and "Continue".

## 6. Test API (required, makes the game testable by agents)

Expose `window.__lw` in every build (it is harmless) from `src/debug/testApi.ts`:

```
__lw.state()                    -> JSON snapshot of hero, inventory, quests, enemies near hero, cooldowns
__lw.teleport(x, z)             -> move the hero
__lw.teleportTo('village'|'forest'|'cave'|'volcano'|'valley')
__lw.giveCoins(n)  __lw.giveLetter('A')  __lw.setStartLetter('A'|'C'|'Z')
__lw.equip(slot, letter)        -> same as the UI
__lw.useAbility(slot)
__lw.damageHero(n)  __lw.killNearestEnemy()  __lw.spawnEnemy(type)
__lw.setQuestStep(n)            -> jump quest state (for tests only)
__lw.advance(seconds)           -> run the simulation faster than real time with a fixed step
__lw.save() __lw.load() __lw.resetSave()
__lw.fps()
```

Use a fixed time step and a seeded random generator (`core/rng.ts`) so tests are repeatable.

## 7. Task list (do them in order; every task ends with a passing test, a commit and a push)

For each task: write the code, write the tests, run the tests, run a headless Playwright screenshot where visual, commit with a clear message, push, then tick the task in `PROGRESS.md`.

**M0. Project setup**
- Vite + TypeScript + Three.js, Vitest, Playwright. `npm run dev`, `npm run build` (outputs to `docs/`), `npm test`, `npm run e2e`.
- Test: `npm run build` succeeds; e2e opens the page and sees a canvas.

**M1. A letter on the screen**
- `letterMesh.ts` builds any letter A to Z, plus `!` and `?`, with outline and bevel. A turntable debug page `?debug=letters` shows A..Z.
- Test: unit test that every letter builds a non-empty geometry. Screenshot of A, C, Z.

**M2. Walk around**
- Flat test terrain, hero (belly letter only), WASD, jump, third-person camera with pointer lock and terrain collision.
- Test: e2e moves the hero with key presses and checks `__lw.state()` position changed; jump leaves the ground and returns.

**M3. Body slots and the equipment screen**
- Six slots drawn as separate letter meshes. Inventory screen on `I`. Equip and unequip.
- Test: unit test for equipment rules (only owned letters can be equipped; same letter in two slots counts once). e2e equips C on the head and sees it in state.

**M4. Abilities and cooldowns**
- Stone Smash, Roman Shield Wall, Zap Drone. HUD cooldown icons, keys 1 to 6. Only equipped letters work.
- Test: unit tests for cooldown timing (20, 25, 30 s) and for "not equipped means no ability". e2e: equip A, press 1, enemy stunned.

**M5. Combat**
- Enemy base class and the four animals, hero health, weapons (club, spear, sling, axe), damage numbers, poof defeat, coin drops, defeat and wake-up at the campfire with 10% coin loss.
- Test: unit tests for damage and drops. e2e: kill a boar, coins increase; kill hero, wakes at campfire.

**M6. The Land of A**
- Valley terrain with the five zones, village huts, campfire, trees, rocks, cave, volcano with climb path, dinosaur valley arena. Sky, fog, day colours.
- Test: e2e teleports to each zone and checks a zone name; screenshot of each zone; average fps above 25 in headless run.

**M7. People, dialogue, shop**
- NPCs (Arok, Anka, Aba, Alo plus villagers, all A letters in animal skins), `E` to talk, dialogue box, shop UI with buying and selling, Lettercoin HUD.
- Test: e2e buys a stone spear with enough coins and it appears in the inventory; cannot buy without coins; sells a tusk.

**M8. The quest chain and the T-Rex**
- Quest engine, quest log, markers, all five steps, boss fight with three attacks, spark and campfire, winning the letter A.
- Test: e2e plays the whole chain using the test API to speed it up (for example `setQuestStep`, `teleportTo`, `killNearestEnemy`) and ends with letter A in the inventory. Separate test that plays step 5's boss fight for real with `advance`.

**M9. Opening, menus, saving, sound**
- Title screen, letter-pick screen (A, C, Z), wake-up and Alo's tutorial, pause menu, autosave and Continue, Web Audio effects and looping drum-and-flute music, mute.
- Test: e2e picks Z, plays 10 s, reloads the page, presses Continue, and state matches. Mute persists.

**M10. Polish and full checklist**
- Run the whole acceptance checklist (section 8). Fix every failure. Update `README.md` with how to play and how to run. Build to `docs/`. Tell the owner the Pages link steps.

## 8. Acceptance checklist for V1 (agents run all of it; then the owner plays)

Automatic (Playwright against the built game):
1. The page loads with no console errors.
2. Letter pick shows A, C, Z. Choosing each starts the hero in the Land of A with that belly letter.
3. Hero can walk, jump, and look around.
4. `I` opens the inventory; an owned letter can be equipped to every slot and shows on the hero.
5. A not-equipped letter's ability does nothing; equipped, it works. Cooldowns are 20/25/30 s.
6. Each of the four animals can be fought and defeated; coins drop; weapon damage matches the table.
7. Hero defeat wakes at the campfire with 10% coins lost.
8. Shop: buy each weapon, cannot buy when too poor, sell animal parts.
9. All five quest steps complete in order; the chief gives the letter A; it appears in the inventory.
10. T-Rex fight can be won, and cannot be skipped by the test API in the "real fight" test.
11. Autosave: reload and Continue restores position, coins, letters, quests.
12. Mute works and persists.
13. Headless frame rate average at least 25 fps; no single frame freeze longer than 1 s. *(Changed during the build: a headless browser draws with the CPU and even a bare page of letters runs at about 8 to 10 fps there, so the test compares the village with a bare page, checks draw calls and triangles, and checks for freezes. The real frame rate must be checked by the owner on a real computer. See `CHECKLIST.md`.)*

Manual (the owner): plays it on their Mac and reports what is confusing, boring, ugly or broken, in plain words. Agents turn that feedback into tasks.

## 9. Working rules for agents

- **Small steps.** One task at a time. Never leave `main` broken: `npm run build` and `npm test` must pass before you push.
- **Commit and push** after every task. Messages say what changed.
- **`PROGRESS.md`** is the single source of truth for status. Update it at the end of every task: done, in progress, next, known bugs, anything a new session must know.
- **Never change a rule in section 2 or `DECISIONS.md`.** If something seems wrong, add a note in `PROGRESS.md` under "Questions for the owner" and carry on with the safest choice.
- **No downloaded assets**, no copyrighted characters, music or fonts beyond what ships with Three.js.
- **Keep it kid-safe** (9+): no blood, no swearing, no real-world brands.
- **Test what you build.** If you cannot test it, simplify it until you can.
- **If a test fails and you can't fix it in a reasonable number of tries,** write the failure into `PROGRESS.md` and move to the next independent task rather than loop.

## 10. Suggested agent roles (when several agents run at once)

| Role | Owns |
|---|---|
| Lead / integrator | `PROGRESS.md`, merging, build and tests on `main` |
| Engine and hero | M0, M2, M3, camera, input, save |
| Art (code art) | M1, outfits, terrain look, effects, sky |
| World | M6, zones, props, spawn points |
| Gameplay | M4, M5, M7, M8: abilities, combat, shop, quests |
| Audio and UI | M9: menus, HUD, sound |
| Tester | M10 and every e2e test; plays the build and files bugs in `PROGRESS.md` |

Agents working in parallel use separate branches and merge into `main` through the lead. Two agents never edit the same file at once.

## 11. Defaults chosen by the spec author (the owner has not decided these; change in `DECISIONS.md` if wanted)

- Hero health 100 and regeneration rule; walk speed; damage numbers; enemy HP; respawn time 90 s.
- Same letter equipped twice counts as one ability.
- Meat and animal-part selling prices.
- Villager names (Ari, Ana, Atta, Ambo).
- Hero starts with a wooden club.
- Sealed gate sign "More lands soon".

## 12. After V1 (not now, for the plan only)

Add one land at a time using the Land of A as the recipe: new era, new weapons in the shop, a storyline, a letter ability. Order suggestion: C (Roman), then Pirate Isles (P and the ship), Space Land (S), then B, T, F, E and so on up to Z (modern). When the player picks a letter, they start in that letter's land.
