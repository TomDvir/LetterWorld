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
