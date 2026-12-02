# Land of D build plan (all stages done)

Owner request: "Make length D, no questions." All choices are decisions 66 to 75 in `DECISIONS.md`.

- D1: world: terrain, fog, music, zones, gates (west gate of B, east gate of D), Dragon Breath.
- D2: castle town scenery (`src/gfx/sceneryD.ts`, `src/world/placesD.ts`).
- D3: people (`src/data/npcs-d.json`) and Dara's market.
- D4: goblins, dark knights and the Dragon (`src/combat/boss.ts`, `src/gfx/enemyViews.ts`).
- D5: the quest "Dragon trouble" (`src/quests/dragonQuest.ts`) and the extra story "The knight's lost sword" (`src/quests/sideQuestDefs.ts`).
- D6: going live (`LAND_D_LIVE = true` in `src/world/lands.ts`), docs, tests.
