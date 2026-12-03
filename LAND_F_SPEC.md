# Land of F build plan (all done)

Owner request: "make world F, no questions". Choices are decisions 90 to 93 in `DECISIONS.md`.

- World: `src/world/lands.ts`, `terrain.ts` (dunes, flat town, canyon), `placesF.ts` (main street lots, roads, shacks), `zones.ts`.
- Look: `src/gfx/landF.ts` (ground, gate), `src/gfx/sceneryF.ts` (town, station and train, ranch, mine, canyon, hideout, cacti, tumbleweeds).
- People, shop, enemies: `src/data/npcs-f.json`, `shop.json`, `enemies.json`, `src/gfx/enemyViews.ts`, `src/combat/boss.ts` (Big Fargo).
- Quest: `src/quests/goldQuest.ts`; extra quests in `sideQuestDefs.ts` (`cattle`, `lostmine`, `robbery`).
- Letter F power Fast Draw: `src/abilities/abilities.ts`; music: `src/audio/music.ts`.
