# Progress

Last updated: M0 to M4 finished and pushed.

## Status
- [x] Interview with the owner (35 decisions in `DECISIONS.md`)
- [x] Build spec written (`BUILD_SPEC.md`)
- [x] M0 Project setup (Vite, TypeScript, Three.js, Vitest, Playwright; build goes to `docs/`)
- [x] M1 A letter on the screen (all A-Z, ! and ?; see `screenshots/m1-letters.png`)
- [x] M2 Walk around (WASD, jump, third-person camera, fixed-step simulation, see `screenshots/m2-walk.png`)
- [x] M3 Body slots and the equipment screen (six slots drawn as letters, `I` inventory, see `screenshots/m3-body.png`)
- [x] M4 Abilities and cooldowns (Stone Smash, Roman Shield Wall, Zap Drone, HUD icons, see `screenshots/m4-abilities.png`)
- [ ] M5 Combat
- [ ] M6 The Land of A
- [ ] M7 People, dialogue, shop
- [ ] M8 The quest chain and the T-Rex
- [ ] M9 Opening, menus, saving, sound
- [ ] M10 Polish and full checklist

## Known bugs
None yet.

## Notes for the next session
- Start with M5 (combat): enemies, weapons, hero health, defeat and wake-up, coin drops. Build enemies on top of `src/combat/target.ts` (pure logic) with views like `src/gfx/targetView.ts`.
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
