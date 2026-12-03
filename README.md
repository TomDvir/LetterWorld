# Letter World

A 3D open-world adventure for ages 9+, where everyone is a letter. Each land belongs to one letter. Finish a land's story, win its letter, and wear it on your head, arms or legs to gain its power.

**Two lands so far, built entirely by AI agents:**
- **The Land of A**: a caveman valley, 10,000 BC, with a tribe, dinosaurs, a volcano and a T-Rex.
- **Extra stories:** every land has a second storyline you can start right away: the great mammoth hunt (A, Atlas), the runaway golden bull (B, Bertha), the great chariot race (C, Cassian) and the train station rescue (Z, Zelda). Each pays coins and a special weapon you cannot buy.
- **The Land of B**: a Bronze Age farmland between the cavemen and the Romans: a stone circle, round huts, a smoking forge, wheat fields, a wooden hillfort and a dark bear woods. Thieves stole the village's bronze: the quest is "The stolen bronze". Weapons: bronze sword, bronze spear, hunting bow and a bronze shield from Brea's market.
- **The Land of D**: a medieval dragon kingdom: a stone castle with four towers, timber houses, a market, a smithy, windmills, a dark pine forest and Dragon's Peak. The quest is "Dragon trouble". Weapons: longsword, mace, crossbow and knight armour from Dara's market. Power: Dragon Breath.
- **The Land of E**: the age of the sailing ships (around 1492): a harbour town with a palace, a pier, three caravels, a lighthouse, the sea, a palm jungle, an island village and a pirate cove. The quest is "The new world". Weapons: cutlass, harpoon, musket and an explorer coat from Eva's ship supplies. Power: Echo Wave.
- **The Land of F**: the Wild West: a dusty frontier town with a saloon, a sheriff, a railway station with a train, a corral, an old mine and a gold canyon with an outlaw hideout. The quest is "Gold rush". Weapons: bowie knife, revolver, rifle and a poncho from Fiona's store. Power: Fast Draw.
- **The Land of Z**: a bright modern city with skyscrapers, streets and cars, City Hall, a park, a train station, three robot factories and a giant Central Tower. The robots have gone wild: the quest is "Robot rebellion". Weapons: pistol, taser, minigun and a vest from Zara's Z-Mart.
- **The Land of C**: a sunny Roman town with a forum, a Colosseum, an aqueduct, a bandit camp and wolf hills. The time moves on from land to land: A is the oldest, Z is the newest.

## Play it

Open the game in **Chrome** on a computer with a keyboard and mouse. After GitHub Pages is switched on (see below) the link is:

**https://tomdvir.github.io/LetterWorld/**

Nothing to install. The game saves by itself in your browser (press Continue on the title screen).

### Controls

| Key | What it does |
|---|---|
| `W` `A` `S` `D` | Walk |
| Mouse | Look around (click the game once so it can hold the mouse) |
| Left click | Swing your weapon or shoot the sling |
| `Space` | Jump |
| `1` to `6` | Use the power of the letter on your belly, head, left arm, right arm, left leg, right leg |
| `E` | Talk, light the fire, read signs |
| `I` | Your letters and weapons |
| `M` | Sound on or off |
| `Esc` | Pause, save, quit to title |

### What to do

1. Pick A, C or Z as your first letter. It is your belly and gives you its power. A begins in the Land of A, B in the Land of B, C in the Land of C, Z in the Land of Z.
2. Alo (in the Land of A), Brokk (in the Land of B), Cornelius (in the Land of C) or Zack (in the Land of Z) wakes you up and teaches you the basics.
3. **Land of A, "Hunt and fire":** talk to Chief Arok. Hunt boars, rescue Aba from the sabre-tooth cats, fetch the Spark from Fire Mountain, beat the T-Rex, light the campfire and win the letter **A**.
4. **The gate:** the sealed stone gate at the east edge of the Land of A opens when you have won the letter A. Walk through it to the Land of C (the gate in the Land of C leads back).
5. **Land of C, "Gladiator games":** talk to Caesar Cato. Beat 3 wolves, beat the bandits and take back the gladiator helmet, win three rounds in the Colosseum, beat Champion Crassus, and win the letter **C**.
6. **The second gate:** the east gate of the Land of C opens when you have won the letter C. The gate in the Land of Z leads back.
7. **Land of Z, "Robot rebellion":** talk to Mayor Zed. Beat 3 runaway robots, reboot the three factories (beat the guard robot, press E at the red button), tell Zack, take the Master Key card from the Control Room, beat the Mega Robot on the Tower Plaza, and win the letter **Z**.
8. **The west gate and the Land of B, "The stolen bronze":** the west gate of the Land of A opens when you have won the letter A and leads to the Land of B. Talk to Chief Bran, beat 3 bears, beat the thieves at the Hillfort and bring the Bronze Chest to Brokk, collect three bronze bars on the farms, beat the Bandit King, and win the letter **B** (power: Bull Rush). The gate in the Land of B leads back.
6. Spend Lettercoin at Anka's shop (stone-age things) or Cassia's market (gladius, pilum, bow and the big Roman shield). Sell animal parts and wolf pelts.

## Turn on GitHub Pages (once)

1. Open the repository on GitHub, then **Settings**, then **Pages**.
2. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
3. Choose branch **main** and folder **/docs**, then **Save**.
4. After a minute or two the game is live at the link above.

The game in `docs/` is built from the source by `npm run build`. After changing the game, run the build and commit `docs/` again.

## Run it on your computer

You need Node.js 20 or newer.

```bash
npm install
npm run dev
```

Then open the address it prints (usually http://localhost:5173).

Other commands:

```bash
npm test          # unit tests (rules: combat, quest, shop, saving, sound, world)
npm run build     # checks the code and builds the game into docs/
npm run e2e       # browser tests (build first; uses Chromium)
```

9. **The west gate of the Land of B and the Land of D, "Dragon trouble":** the west gate of the Land of B opens when you have won the letter B. Talk to King Dorian, beat 3 goblins, beat the dark knights and bring the Royal Crown to Dunstan, collect three rune stones, beat the Dragon, and win the letter **D** (power: Dragon Breath).

10. **The west gate of the Land of D and the Land of E, "The new world":** the west gate of the Land of D opens when you have won the letter D. Talk to Queen Elena, find three lost sailors, beat 5 pirates at the harbour, talk to Esteban on the pier (the voyage!), beat Captain Ebon at the Pirate Cove, and win the letter **E** from Chief Elan (power: Echo Wave).
11. **Extra missions:** every land has two extra storylines. The newer ones are timed runs (talk to the giver to start the clock) and defending a place (walk to the marked place and beat the waves).

12. **The west gate of the Land of E and the Land of F, "Gold rush":** the west gate of the Land of E opens when you have won the letter E. Talk to Sheriff Flint, find three runaway horses, beat 5 outlaws near the saloon, ride the train with Finn, beat Big Fargo in the hideout, and win the letter **F** (power: Fast Draw).
13. **Three extra quests in every land:** you have to find them! A bouncing golden **!** shows over a person who has one. Talk to them and the quest shows in your quest log.

Handy test links: `/?start=A` (skip the menus), `/?start=A&land=c` (start in the Land of C), `/?empty=1` (no animals), `/?lands=0` (switch the Land of C and the Land of Z off), `/?start=A&land=z` (start in the Land of Z), `/?start=A&land=b` (start in the Land of B), `/?start=A&land=d` (start in the Land of D), `/?start=A&land=e` (start in the Land of E), `/?start=A&land=f` (start in the Land of F), `/?debug=letters` (the letter sheet).

## Where things are

| Path | What is in it |
|---|---|
| `BUILD_SPEC.md` | The plan every agent follows: rules, numbers, tasks |
| `LAND_C_SPEC.md` | The build plan of the Land of C (stages C1 to C6, all done) |
| `LAND_Z_SPEC.md` | The build plan of the Land of Z (stages Z1 to Z6, all done) |
| `LAND_F_SPEC.md` | The build plan of the Land of F (all done) |
| `LAND_E_SPEC.md` | The build plan of the Land of E (all done) |
| `LAND_D_SPEC.md` | The build plan of the Land of D (stages D1 to D6, all done) |
| `LAND_B_SPEC.md` | The build plan of the Land of B (stages B1 to B6, all done) |
| `LAND_MORE_SPEC.md` | The plan for more things and the extra storylines (stages M1 to M6, all done) |
| `DECISIONS.md` | The owner's decisions (they win over everything) |
| `PROGRESS.md` | What is done, what to know, rough spots |
| `CHECKLIST.md` | The finished-version checklist and which test proves each item |
| `src/` | The game (TypeScript, Three.js). Pure rules are separate from graphics |
| `src/data/` | Numbers and text: letters, abilities, weapons, enemies, people, shop |
| `tests/` | Unit tests and browser tests |
| `screenshots/` | Pictures taken during the build |
| `docs/` | The built game for GitHub Pages |

## Adding the next land

Use the Land of A and the Land of C as the recipe (`LAND_C_SPEC.md` shows how a land was added: terrain and gates, scenery, people and shop, enemies, quest, polish): a new era and look (`src/gfx/`, `src/world/`), people whose names start with the land's letter (`src/data/npcs.json`), animals (`src/data/enemies.json`), weapons for that era in the shop (`src/data/weapons.json`, `src/data/shop.json`), a storyline (`src/quests/`), and a letter with its power (`src/data/letters.json`, `src/data/abilities.json`, `src/abilities/`). Suggested order: the Pirate Isles (P and your ship), Space Land (S), then B, T, D, E, F and on to Z (modern).
