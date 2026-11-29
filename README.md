# Letter World

A 3D open-world adventure for ages 9+, where everyone is a letter. Each land belongs to one letter. Finish a land's story, win its letter, and wear it on your head, arms or legs to gain its power.

**Version 1 is the Land of A**: a caveman valley, 10,000 BC, with a tribe, dinosaurs, a volcano and a T-Rex. It was built entirely by AI agents.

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

1. Pick A, C or Z as your first letter. It is your belly and gives you its power.
2. Alo wakes you by the campfire and teaches you the basics.
3. Talk to Chief Arok. The quest is **Hunt and fire**: hunt boars, rescue Aba from the sabre-tooth cats, fetch the Spark from Fire Mountain, beat the T-Rex, light the campfire and win the letter **A**.
4. Spend Lettercoin at Anka's shop on a better club, a spear, a sling or a stone axe. Sell her animal parts.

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

Handy test links: `/?start=A` (skip the menus), `/?empty=1` (no animals), `/?debug=letters` (the letter sheet).

## Where things are

| Path | What is in it |
|---|---|
| `BUILD_SPEC.md` | The plan every agent follows: rules, numbers, tasks |
| `DECISIONS.md` | The owner's decisions (they win over everything) |
| `PROGRESS.md` | What is done, what to know, rough spots |
| `CHECKLIST.md` | The finished-version checklist and which test proves each item |
| `src/` | The game (TypeScript, Three.js). Pure rules are separate from graphics |
| `src/data/` | Numbers and text: letters, abilities, weapons, enemies, people, shop |
| `tests/` | Unit tests and browser tests |
| `screenshots/` | Pictures taken during the build |
| `docs/` | The built game for GitHub Pages |

## Adding the next land

Use the Land of A as the recipe: a new era and look (`src/gfx/`, `src/world/`), people whose names start with the land's letter (`src/data/npcs.json`), animals (`src/data/enemies.json`), weapons for that era in the shop (`src/data/weapons.json`, `src/data/shop.json`), a storyline (`src/quests/`), and a letter with its power (`src/data/letters.json`, `src/data/abilities.json`, `src/abilities/`). Suggested order: C (Roman), the Pirate Isles (P and your ship), Space Land (S), then B, T, F, E and on to Z (modern).
