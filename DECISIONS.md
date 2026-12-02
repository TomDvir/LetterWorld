# Decisions log (from the interview with the owner)

| # | Topic | Decision |
|---|-------|----------|
| 1 | Main story | None. No main villain. Each land tells its own story. |
| 2 | Camera | Third person, camera behind the hero. |
| 3 | First playable version | One land fully working: Land of A (walk, talk, shop, quest chain, boss, win letter A, equip it). |

Rule: the game is built 100% by AI agents with no human engineering help. Pick simple, testable choices.
| 4 | Platform | Web game, played in Chrome on a Mac. No phone/tablet, no packaged app. |
| 5 | Controls | Keyboard and mouse first (WASD, space, mouse, number keys for abilities). Game controller may be added later. |
| 6 | Art style | Chunky cartoon: bright colours, rounded thick letters, simple shapes built from code. |
| 7 | Violence | Cartoon, no blood. Enemies get knocked back, spin and vanish with a poof. Target age 9+. |
| 8 | World timeline | Time advances through the alphabet. A = most ancient, Z = most modern. Special lands (!, ?, Pirates, Space) sit in between. This replaces the earlier draft where A was a Viking land and B was modern. |
| 9 | Land of A | Caveman world, 10,000 BC: caves, dinosaurs, clubs and stone-tipped spears. People are letter A in animal skins. |
| 10 | Land of A storyline | "Hunt and fire": the tribe's fire went out. Hunt for food, fetch a spark from a volcano, fight a dinosaur boss, the chief gives the letter A. |
| 11 | Starting letter | The player picks any available letter at the start. It becomes the belly and gives its ability right away. |
| 12 | Start-letter rule | The start letter does NOT count as winning that letter. To own it as a spare part (head, arms, legs) the player still finishes that land's storyline. |
| 13 | First-version starter letters | A, C and Z (ancient, middle, modern). |
| 14 | Ability of A | Stone Smash: slam the ground, nearby enemies are stunned for 3 seconds. |
| 15 | Ability of C | Roman Shield Wall (testudo): a horn sounds, and for 5 seconds the hero is surrounded by Roman-style shields (defence). |
| 16 | Ability of Z | Zap Drone: a small drone appears and shoots lightning at the nearest enemies for 8 seconds. |
| 17 | Ability of S (Space) | Give me space!: all nearby enemies fly away and fall to the ground. (From the original idea.) |
| 18 | Starting land | First version: the hero always starts in the Land of A, whatever letter was picked. Later versions: the hero starts in the land of the chosen letter. |
| 19 | Money | One currency in every land: Lettercoin (working name). |
| 20 | Weapon shops | Each land's shop sells weapons from its own era. Land of A sells stone-age weapons only: clubs, stone spears, slings, stone axes. Miniguns etc. appear only in modern lands (e.g. Z). |
| 21 | Size of Land of A (first version) | Medium valley, a few minutes to cross on foot: tribe village, forest, cave area, volcano, dinosaur valley. |
| 22 | Defeat | The hero poofs and wakes up at the tribe's campfire, losing a little Lettercoin. No game-over screen. |
| 23 | Saving | Automatic, in the browser (about every minute and at key moments). No account needed. |
| 24 | Title | Letter World |
| 25 | Land of A quest chain (5 steps) | 1) Meet the chief in the village. 2) Hunt 3 wild boars for food. 3) Find the lost tribe cave and rescue a cave child. 4) Climb the volcano for a spark. 5) Beat the T-Rex boss and bring the fire home. The chief then gives the letter A. |
| 26 | Enemies in Land of A | Small raptors, wild boars, sabre-tooth cats, giant dragonflies. Boss: T-Rex. No enemy tribes: every A person in the village is friendly. |
| 27 | Land of A characters | Chief Arok (wise leader), Anka (shopkeeper), Aba (the cave child you rescue), Alo (hunter who teaches fighting). All names start with A; all are letter A in animal skins. |
| 28 | Economy | Defeated animals drop a few Lettercoin, quests pay bigger rewards, animal parts can be sold to Anka the shopkeeper. Starting prices: club 10, stone spear 25, sling 30, stone axe 40. |
| 29 | Ability cooldowns | Each equipped letter has its own cooldown timer, shown as an icon on screen. More powerful letters have longer cooldowns. A = 20s, C = 25s, Z = 30s, Space = 45s. |
| 30 | Ability power by slot | Full power in every slot (belly, head, arms, legs). Equipped means it works; in the inventory only means it does nothing. |
| 31 | Other letters in first version | C, Z (and S) appear only as starting-letter choices (C and Z). The player can win only the letter A in the first version. Their lands come in later versions. |
| 32 | Opening | Title screen, then a letter-pick screen (A, C or Z). The hero wakes up by the tribe's campfire and Alo the hunter teaches the controls in a short tutorial. |
| 33 | Sound | Simple generated sound: short sound effects and a looping drum-and-flute tune made with code. Mute button everywhere. |
| 34 | Body look | Each equipped part keeps its own letter shape and colour (head, arms, legs) joined to the belly letter. |
| 35 | Definition of done (first version) | Both: agents run an automatic browser checklist (walk, equip A, each ability, all 5 quests, beat T-Rex, save and reload) and everything must pass; then the owner plays it and gives feedback before it counts as done. |
| 36 | After the first playtest | Fights are too hard (animals too fast or too many). Make them easier first, then write more funny talk for the people. See `FEEDBACK.md`. |
| 37 | Land of C: storyline | "Gladiator games". Win in the Colosseum and become the people's hero. |
| 38 | Land of C: quest steps | 1) Talk to Caesar Cato at the forum. 2) Wolves scare the road: beat 3 wolves. 3) Bandits stole the gladiator helmet: beat the bandits and bring it back. 4) The games: win 3 arena rounds in a row against gladiators. 5) Beat Champion Crassus in the Colosseum. Caesar Cato gives the letter C. |
| 39 | Land of C: getting there | Both ways: choosing C on the start screen begins in the Land of C, and the sealed gate in the Land of A opens after winning the letter A and leads to the Land of C. |
| 40 | Land of C: look | Roman town with a Colosseum: marble columns, red-roofed houses, a paved road, an aqueduct, a big round arena in the middle, olive trees, sunny Mediterranean hills. |
| 41 | Land of C: enemies | Wolves outside town, bandits on the roads (letter C, rough clothes), gladiators in the arena. Champion Crassus is the boss. Cartoon fights, no blood. |
| 42 | Land of C: shop | Roman-era weapons only: gladius (short sword), pilum (throwing javelin), bow, and a big Roman shield that gives a little protection. About 40 to 90 Lettercoin each. |
| 43 | Land of C: people | Caesar Cato (ruler, quest giver), Cassia (shopkeeper), Cornelius (gladiator trainer), Clio (small girl with funny talk), Crassus (champion, boss). Villagers: Cleo, Cassius, Cora, Cyrus, Celia, Cato the baker. All names start with C, all are the letter C in Roman clothes. |
| 44 | After the Land of C playtest | Land of C fights a bit harder (done, numbers in `FEEDBACK.md` round 3). Next land to build: the Land of Z (modern day). |
| 45 | Land of Z: storyline | "Robot rebellion". The city's robots have gone wild. |
| 46 | Land of Z: quest steps | 1) Talk to Mayor Zed at City Hall. 2) Beat 3 runaway robots in the streets. 3) Reboot three robot factories: walk into each factory, beat its guard robot, press the big reset button. 4) Fetch the Master Key card from the Control Room. 5) Beat the Mega Robot at the Central Tower. Mayor Zed gives the letter Z. |
| 47 | Land of Z: getting there | Both ways: choosing Z on the start screen begins in the Land of Z; a second gate, in the Land of C, opens after winning the letter C and leads there. |
| 48 | Land of Z: look | Modern city with a tall central tower: skyscrapers, streets with cars, a park, a train station, robot factories on the edge. Bright, a bit neon at dusk. |
| 49 | Land of Z: enemies | Small robots, flying drones that shoot sparks, and big guard robots at the factories. The Mega Robot is the boss. Robots fall apart with a poof (no blood). |
| 50 | Land of Z: shop | Modern things only: pistol, minigun, taser, and a modern vest that takes some damage off. About 80 to 200 Lettercoin. |
| 51 | Land of Z: people | Mayor Zed (ruler, gives the quest), Zara (shopkeeper), Zack (robot engineer, gives the lesson), Zoe (small girl with funny talk), the Mega Robot (boss). Villagers: Zane, Zita, Zeke, Zola, Zippy the courier, Zorba the cook. All names start with Z, all are the letter Z in modern clothes. |
| 52 | Land of B: storyline | "The stolen bronze" (Bronze Age). Thieves stole the village's bronze. |
| 53 | Land of B: quest steps | 1) Talk to Chief Bran. 2) Bears block the trail in the Bear Woods: beat 3 bears. 3) Beat the thieves at the Hillfort, take the Bronze Chest and bring it to Brokk the smith. 4) Collect the three bronze bars the thieves dropped on the farms. 5) Beat the Bandit King on the Hillfort. Chief Bran gives the letter B. |
| 54 | Land of B: look | Golden farmland and green hills: round thatched huts, a stone circle (the Moot Circle) in the middle, a smoking forge, haystacks and wheat fields, a wooden hillfort on a hill, a dark Bear Woods. |
| 55 | Land of B: enemies | Bears (woods), wild boars (farms), masked bronze thieves (letter B) in the Hillfort. The Bandit King is the boss. Cartoon fights, no blood. |
| 56 | Land of B: shop | Bronze Age weapons: bronze sword 30, bronze spear 45, hunting bow 60, and a bronze shield 70 (takes 20% off every hit, stacks with the other armour). The shop buys bear claws. |
| 57 | Land of B: people | Chief Bran (ruler, quest giver), Brea (shopkeeper), Brokk (blacksmith, gives the lesson), Bibi (small girl with funny talk), the Bandit King (boss). Villagers: Bela, Boris, Bo, Bronwen, Barnaby, Bruna. All names start with B, all are the letter B in Bronze Age clothes. |
| 58 | Land of B: getting there | A second gate, on the west edge of the Land of A, opens after winning the letter A and leads to the Land of B (the gate in the Land of B leads back). Choosing B on the start screen begins in the Land of B. The Land of B stands far to the west of the Land of A (centre at x = -1500), like the other lands. |
| 59 | Letter B power (my suggestion, owner said to use suggestions) | Bull Rush: the letter dashes forward 8 metres like a charging bull, hurting and stunning everything in its way. Ready again after 22 seconds. |
| 60 | More things in every land | About double the trees, houses and city blocks; a second village in the Land of A, B and C; a bigger city in the Land of Z. Must still run well (draw calls under 300). |
| 61 | Extra storylines (side quests) | Every land gets at least one more storyline. It can be started right away, next to the main story (both run side by side). Reward: coins at each step and, at the end, a special weapon you cannot buy in the shop. |
| 62 | Land of A extra story: The great mammoth hunt | Atlas the tracker asks for help. 1) Talk to Atlas. 2) Find three giant footprints. 3) Beat three boars for bait and put the bait at the Quiet Meadow. 4) Beat the Mammoth. Reward: Mammoth Tusk Spear. |
| 63 | Land of B extra story: The runaway golden bull | Bertha the cowherd. 1) Talk to Bertha. 2) Find three hoof prints. 3) Collect three sheaves of wheat. 4) Calm the Golden Bull (beat it down to a quarter of its strength: it calms and goes home). Reward: Golden Bull Axe. |
| 64 | Land of C extra story: The great chariot race | Cassian the charioteer. 1) Talk to Cassian. 2) Win the race around the Colosseum: three laps against three rivals, on a chariot (a bit faster). If a rival wins you may try again. Reward: Charioteer's Whip and a golden laurel. |
| 65 | Land of Z extra story: The train station rescue | Zelda the station master. 1) Talk to Zelda. 2) A runaway train: press the three emergency buttons along the track before it reaches the end (75 seconds). If it crashes you may try again. Reward: Stun Baton. |
| 66 | Land of D (owner: "Make length D, no questions", so these are my suggestions) | A medieval dragon kingdom, far to the west of the Land of B (centre x = -3000). Letter D. Name: Land of D, the town is Dragonhold. |
| 67 | Land of D: storyline | "Dragon trouble". A dragon lives on Dragon's Peak, goblins swarm in the Dark Forest and dark knights stole the Royal Crown. |
| 68 | Land of D: quest steps | 1) Talk to King Dorian in the castle. 2) Beat 3 goblins in the Dark Forest. 3) Beat 3 dark knights at their camp, take the Royal Crown and bring it to Dunstan the blacksmith. 4) Collect the three glowing rune stones in the Dark Forest. 5) Beat the Dragon at Dragon's Peak. King Dorian gives the letter D. Coins 20 + 30 + 40 + 100. |
| 69 | Land of D: look | Castle town: a stone castle with four round towers and a keep on a hill, timber-frame houses round a market square with a well, a smithy, windmills and fields, a dark pine forest, the knights' black tents, and Dragon's Peak with a cave. |
| 70 | Land of D: getting there | The west gate of the Land of B opens after winning the letter B and leads to the Land of D (the gate in the Land of D leads back). Choosing D on the start screen begins in the Land of D. |
| 71 | Land of D: enemies | Goblins (small and green), dark knights (letter D in black armour), plus boars and wolves. The Dragon is the boss: claws, a tail sweep you jump over, and goblins to help at half health. Cartoon fights, no blood. |
| 72 | Land of D: shop | Dara's market: longsword 55, iron mace 75 (stuns a little), crossbow 95, knight armour 110 (takes 25% off every hit, stacks with the other armour). The shop buys goblin ears (4). |
| 73 | Land of D: people | King Dorian (ruler, quest giver), Dara (shopkeeper), Dunstan (blacksmith, gives the lesson), Dilly (small girl with funny talk), Duncan (old knight, gives the extra story). Villagers: Dale, Doris, Doug, Dena, Dexter. All names start with D, all are the letter D in medieval clothes. |
| 74 | Letter D power | Dragon Breath: a cone of fire in front of the letter (8 m), burns and stuns for a moment. Ready again after 24 seconds. |
| 75 | Land of D extra story: The knight's lost sword | Duncan the old knight. 1) Talk to Duncan. 2) Find three pieces of the broken Dragon-slayer Blade. 3) Beat four dark knights. 4) Bring the pieces to Dunstan. Reward: Dragon-slayer Blade (the best sword, not for sale). |
| 76 | Round 8 (owner: weapons glitchy, roofs and houses glitchy, sometimes hard, every land very different missions, a Land of E from Columbus time) | Fixes first, then new content. Owner gave no details, so these are my suggestions. |
| 77 | Weapon fixes | Arrows, stones and bullets follow the height of the ground and stop at walls, rocks and tree trunks. Sword blows cannot go through a wall. |
| 78 | Roof and house fixes | Every house roof is one closed gable prism (no gaps, no see-through gable ends). Houses get box-shaped colliders (solid on the walls and corners, no invisible wall at the sides). |
| 79 | Sometimes hard | About 1 in 7 far-away animals is a "tough one": red glow, a bit bigger, 2.2 times the health, 1.5 times the damage, 3 times the coins. Never near the villages. |
| 80 | Land of E: the age of the sailing ships (about 1492, Columbus time) | Far to the west of the Land of D (centre x = -4500). Harbour town Port Estrella with a palace, a fountain, white houses with orange roofs, a chapel, a quay, a pier, three caravels (Santa Maria, Pinta, Nina), a lighthouse, the sea in the south (you cannot walk into it, but along the pier), a palm jungle, a friendly island village on the New Shore, and the Pirate Cove with a wreck. |
| 81 | Land of E: getting there | The west gate of the Land of D opens after winning the letter D and leads to the Land of E (the gate in the Land of E leads back). Card E on the start screen. |
| 82 | Land of E: quest "The new world" | 1) Talk to Queen Elena. 2) Find three lost sailors (20 coins). 3) Beat 5 pirates at the harbour, tell the queen (30 coins). 4) Talk to Esteban on the pier: the ships sail (screen fades, you arrive at the New Shore, 40 coins). 5) Beat Captain Ebon at the Pirate Cove. Chief Elan gives the letter E (100 coins). The island people are friendly and the story is about discovery, not about fighting them. |
| 83 | Land of E: enemies | Pirates (letter E in pirate clothes), giant crabs on the beaches, boars and wolves in the jungle. Captain Ebon is the boss: cutlass, a cannon broadside you jump over, pirates to help at half health. |
| 84 | Land of E: shop and people | Eva's ship supplies: cutlass 50, harpoon 75 (long reach), musket 115 (strong but slow), explorer coat 120 (25% off every hit). Buys pirate coins and crab claws. People: Queen Elena, Eva, Esteban (navigator, gives the lesson), Chief Elan, Elio (child), Ezra, Emilia, Enzo, Ewa, Eduardo (map maker, gives the extra story). All names start with E. |
| 85 | Letter E power | Echo Wave: a ring of sound around the letter (9 m) hurts, stuns and pushes everything away. Ready again after 26 seconds. The music of the Land of E is a Spanish guitar tune with hand claps. |
| 86 | Different kinds of missions | Two new kinds of steps: a timed run (after the giver says go you must walk into all the places before the clock runs out, else try again) and defending a place (walk to the marked place: waves of attackers come, beat them all; if they beat you, try again). Every land gets one new extra mission that uses them (and reward: a special weapon): A The night watch (Ayla, firewood, 3 waves of raptors, Flame Club), B The harvest dash (Boris, 70 s run to three haystacks, then boars, Harvest Scythe), C Caesar's messenger (Cleo, 80 s run to three signal posts, then 2 waves of bandits, Centurion's Trident), D The tournament of knights (Dale, three banners, then 3 rounds of dark knights, Champion Halberd), E Eduardo's treasure map (three map pieces, a 90 s run to three X marks, 2 waves of pirates, Golden Cutlass), Z The bank alarm (Zane, 100 s run to three cameras, then four drones, Laser Sword). |
