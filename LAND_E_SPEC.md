# Land of E build plan (all done)

Owner request: "make land E that is like Columbus time". Choices are decisions 80 to 85 in `DECISIONS.md`.

- World: `src/world/lands.ts`, `terrain.ts` (coast, sea, pier deck), `placesE.ts`, `zones.ts`.
- Look: `src/gfx/landE.ts` (ground, sea, gates), `src/gfx/sceneryE.ts` (palace, houses, ships, lighthouse, island village, cove, palms).
- People, shop, enemies: `src/data/npcs-e.json`, `shop.json`, `enemies.json`, `src/gfx/enemyViews.ts`, `src/combat/boss.ts` (Captain Ebon).
- Quest: `src/quests/voyageQuest.ts`; extra mission: `sideQuestDefs.ts` (`treasure`).
- Letter E power Echo Wave: `src/abilities/abilities.ts`; music: `src/audio/music.ts`.
