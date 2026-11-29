# Progress

Last updated: M0, M1, M2 finished and pushed.

## Status
- [x] Interview with the owner (35 decisions in `DECISIONS.md`)
- [x] Build spec written (`BUILD_SPEC.md`)
- [x] M0 Project setup (Vite, TypeScript, Three.js, Vitest, Playwright; build goes to `docs/`)
- [x] M1 A letter on the screen (all A-Z, ! and ?; see `screenshots/m1-letters.png`)
- [x] M2 Walk around (WASD, jump, third-person camera, fixed-step simulation, see `screenshots/m2-walk.png`)
- [ ] M3 Body slots and the equipment screen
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
- Start with M3 (body slots and equipment screen).
- Commands: `npm test` (unit), `npm run build` (type check + build to `docs/`), `npm run e2e` (browser tests; needs a build first; uses Chromium at `/opt/pw-browsers/chromium`).
- Letter debug page: `?debug=letters` (add `&still=1` to freeze, `&letters=ACZ` to show only some).
- Test API `window.__lw` has: `ready`, `state()`, `teleport(x,z)`, `advance(seconds)`, `setKey(code,bool)`, `setCamera(yaw,pitch)`, `fps()`. Grow it as the spec says.
- Simulation runs on a fixed 1/60 s step (`src/game.ts`). Hero physics is pure (`src/hero/heroBody.ts`) so it can be unit tested.
- Arrow Left/Right also turn the camera (fallback when the mouse is not locked).
- Design note for the owner to review: the hero faces the way it walks, so from behind the player sees the back of the letter (mirrored for letters like C). Eyes will go on the front in M3.
- The design page (`letter-world-game-bible.html`) is the older picture-book version of the design; `BUILD_SPEC.md` and `DECISIONS.md` win where they differ.

## Questions for the owner
None yet.
