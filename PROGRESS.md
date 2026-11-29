# Progress

Last updated: M0 to M3 finished and pushed.

## Status
- [x] Interview with the owner (35 decisions in `DECISIONS.md`)
- [x] Build spec written (`BUILD_SPEC.md`)
- [x] M0 Project setup (Vite, TypeScript, Three.js, Vitest, Playwright; build goes to `docs/`)
- [x] M1 A letter on the screen (all A-Z, ! and ?; see `screenshots/m1-letters.png`)
- [x] M2 Walk around (WASD, jump, third-person camera, fixed-step simulation, see `screenshots/m2-walk.png`)
- [x] M3 Body slots and the equipment screen (six slots drawn as letters, `I` inventory, see `screenshots/m3-body.png`)
- [ ] M4 Abilities and cooldowns
- [ ] M5 Combat
- [ ] M6 The Land of A
- [ ] M7 People, dialogue, shop
- [ ] M8 The quest chain and the T-Rex
- [ ] M9 Opening, menus, saving, sound
- [ ] M10 Polish and full checklist

## Known bugs
None yet.

## Notes for the next session
- Start with M4 (abilities and cooldowns).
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
