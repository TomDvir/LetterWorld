import { HORSE_OPTIONS, TANK_OPTIONS, ridePrice, type RideLooks } from '../hero/rides';
import { crewPrice, upgradePrice, lookPrice, LOOK_LISTS, type LookKind, type ShipLook } from '../combat/pirateShips';
import letters from '../data/letters.json';

const LETTER_INFO: Record<string, { name: string; text: string; cd: number; start: string }> = {
  A: { name: 'Stone Smash', text: 'Slam the ground. Enemies close to you are stunned and hurt.', cd: 20, start: 'You begin in the caveman Land of A.' },
  B: { name: 'Bull Rush', text: 'Charge forward like a bull! Everything in your way is hurt and stunned.', cd: 22, start: 'You begin in the Land of A (the Bronze Age land is coming later).' },
  G: { name: 'Rally Cry', text: 'A great shout! Everything near you is pulled in, hurt and held still for a moment.', cd: 28, start: 'You begin in the Land of A (the age of Napoleon is coming later).' },
  F: { name: 'Fast Draw', text: 'Five quick shots in a fan in front of you. Everything in the fan is hit and staggered.', cd: 22, start: 'You begin in the Land of A (the Wild West is coming later).' },
  E: { name: 'Echo Wave', text: 'A ring of sound rolls out from you. Everything near is hurt, stunned and pushed away.', cd: 26, start: 'You begin in the Land of A (the land of the sailing ships is coming later).' },
  D: { name: 'Dragon Breath', text: 'Breathe a blast of fire in front of you. Enemies in the flames are burned and stunned.', cd: 24, start: 'You begin in the Land of A (the dragon kingdom is coming later).' },
  C: { name: 'Roman Shield Wall', text: 'A horn sounds and shields surround you. You take almost no damage for 5 seconds.', cd: 25, start: 'You begin in the Roman Land of C.' },
  P: { name: 'Broadside', text: 'Your cannons fire out of both sides at once. Great at sea against pirate ships and monsters.', cd: 24, start: 'You begin on the pirate island, the Land of P, with your own ship.' },
  Y: { name: "Avalanche", text: "A rush of snow and ice tumbles out all around you. Everything near you is hurt, dazed for a moment and pushed back.", cd: 22, start: "You begin in Yakton Village in the Land of Y, the land of the high mountains." },
  X: { name: "X-Ray Pulse", text: "A pulse of glowing rays bursts out all around you. Everything near you is hurt, dazed for a moment and pushed back.", cd: 22, start: "You begin in Xeno Base in the Land of X, the land of aliens and stars." },
  W: { name: "Arcane Burst", text: "A burst of sparkling magic goes off all around you. Everything near you is hurt, dazed for a moment and pushed back.", cd: 22, start: "You begin in Wandmere Village in the Land of W, the land of wizards." },
  V: { name: "Storm Strike", text: "A storm of lightning and wind bursts out all around you. Everything near you is hurt, dazed for a moment and pushed back.", cd: 22, start: "You begin in Vallen Village in the Land of V, the land of the vikings." },
  U: { name: "Rock Slide", text: "A slide of rocks and gems bursts out all around you. Everything near you is hurt, dazed for a moment and pushed back.", cd: 22, start: "You begin in Underhill Village in the Land of U, the land under the mountain." },
  T: { name: "Toy Tumble", text: "A tumble of toy blocks and balls bursts out all around you. Everything near you is hurt, dazed for a moment and pushed back.", cd: 22, start: "You begin in Tinkerton Village in the Land of T, the land of toys." },
  S: { name: "Thunder Stampede", text: "A thundering stampede of dust bursts out all around you. Everything near you is hurt, stunned for a moment and thrown far back.", cd: 22, start: "You begin in Serengo Village in the Land of S, in the golden savanna." },
  R: { name: "Vine Lash", text: "Thick green vines lash out all around you. Everything near you is hurt, tangled for a moment and pushed back.", cd: 22, start: "You begin in Rootwick Village in the Land of R, deep in the rainforest." },
  Q: { name: "Sand Storm", text: "A storm of golden sand whirls out all around you. Everything near you is hurt, blinded for a moment and pushed back.", cd: 22, start: "You begin in Qadira Village in the Land of Q, the desert land of sun and sand." },
  O: { name: "Leaf Storm", text: "A storm of red and gold leaves swirls out all around you. Everything near you is hurt, dazed for a moment and pushed back.", cd: 22, start: "You begin in Oakhaven Village in the Land of O, the autumn orchard land." },
  N: { name: "Blizzard Blast", text: "A whirling blizzard bursts out all around you. Everything near you is hurt, frozen for a moment and pushed back.", cd: 22, start: "You begin in Nordvik Village in the Land of N, in the far North at the top of the world." },
  M: { name: "Meteor Slam", text: "A meteor slams down all around you. Everything near you is hurt, stunned and knocked back.", cd: 22, start: "You begin in Meridian Base in the Land of M, on a moon base in the far future (about 2300)." },
  L: { name: "Tidal Surge", text: "A great wave of sea water rolls out all around you. Everything near you is hurt, stunned and washed away.", cd: 22, start: "You begin in Lumina City in the Land of L, in the lost city of Atlantis under the sea, long ago." },
  K: { name: 'Knight Bash', text: 'A golden shield slam sends a shockwave out all around you. Everything near you is hurt, stunned and knocked back.', cd: 22, start: 'You begin in Kingsbridge Town in the Land of K, in a kingdom of knights long ago (about 1300).' },
  H: { name: 'Hula Wave', text: 'Rings of blue water and flowers burst out around you. Everything near you is hurt, stunned and pushed back.', cd: 22, start: 'You begin in Hula Village on the island of H, in Hawaii long ago.' },
  J: { name: 'Shuriken Storm', text: 'A fan of sharp throwing stars flies out in front of you. Everything in it is hurt and stunned.', cd: 22, start: 'You begin in Jiro Village in the Land of J, in Japan long ago (about 1600).' },
  I: { name: 'Barrage', text: 'A rain of artillery shells falls on a big circle ahead of you. Everything in it is hurt and stunned.', cd: 26, start: 'You begin in Camp Ivor in the Land of I, in the First World War (1914).' },
  Z: { name: 'Zap Drone', text: 'A little drone zaps the nearest enemies with lightning for 8 seconds.', cd: 30, start: 'You begin in the Land of A (the modern land is coming later).' },
};
const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');
const COLORS = ['#e8452c', '#f5b81b', '#2f6fed', '#18a374', '#8a4fe0', '#e86fa6', '#4aa8ff', '#c9583a'];

const CSS = `
.screen{position:fixed;inset:0;z-index:30;display:none;flex-direction:column;align-items:center;justify-content:center;justify-content:safe center;gap:18px;padding:16px;text-align:center;font-family:system-ui,-apple-system,'Segoe UI',sans-serif;background:linear-gradient(#8fd0ff,#dff1ff 60%,#bfe9b0);color:#1f2433;overflow:auto}
.screen h1{font-family:'Lilita One','Trebuchet MS',sans-serif;font-weight:400;font-size:clamp(44px,11vw,110px);margin:0;line-height:1;letter-spacing:.02em}
.screen h1 span{display:inline-block;-webkit-text-stroke:5px #1f2433;paint-order:stroke fill;animation:bob 2.4s ease-in-out infinite}
@keyframes bob{50%{transform:translateY(-8px) rotate(2deg)}}
.screen .sub{font-size:20px;font-weight:700;margin:0}
.screen button{font:inherit;font-weight:900;font-size:22px;cursor:pointer;border:4px solid #1f2433;background:#f5b81b;color:#1f2433;border-radius:16px;padding:10px 30px;box-shadow:0 5px 0 #1f2433}
.screen button:hover:not(:disabled){transform:translateY(-2px)}
.screen button:disabled{opacity:.45;cursor:not-allowed}
.screen button:focus{outline:4px solid #2f6fed}
#shop button:focus,#inventory button:focus,.dress button:focus,#dialogue button:focus,.screen .pick:focus{outline:4px solid #2f6fed;outline-offset:2px}
.screen .row{display:flex;flex-wrap:wrap;gap:14px;justify-content:center}
.screen .hint{font-size:14px;color:#3d4660}
.pick{background:#fffdf6 !important;display:flex;flex-direction:column;align-items:center;gap:6px;width:min(260px,86vw);padding:14px 12px 16px !important;font-size:16px !important}
.pick .big{font-family:'Lilita One',sans-serif;font-size:120px;line-height:1;-webkit-text-stroke:5px #1f2433;paint-order:stroke fill}
.pick b{font-size:20px}.pick small{font-weight:600;line-height:1.3;font-size:14px}
#pause{background:#1f2433aa}
#pause .box{background:#fffdf6;border:4px solid #1f2433;border-radius:20px;padding:20px 28px;display:flex;flex-direction:column;gap:12px;align-items:stretch;min-width:min(340px,90vw);box-shadow:0 10px 40px #0006}
#pause h2{margin:0;font-family:'Lilita One',sans-serif;font-weight:400;font-size:34px}
#pause .keys{font-size:14px;text-align:left;color:#3d4660;line-height:1.5}
#pause .dress{max-height:92vh;overflow:auto;gap:8px}.dsec{display:flex;flex-direction:column;gap:4px;text-align:left}.drow{display:flex;flex-wrap:wrap;gap:6px}.dress button,.dress input{font:inherit;font-weight:800;font-size:14px;border:3px solid #1f2433;border-radius:10px;padding:4px 10px;background:#fffdf6;cursor:pointer;box-shadow:none;color:#1f2433}.dress button small{display:block;font-size:11px;font-weight:600}.dress button.on{background:#f5b81b}.dress .sw{width:30px;height:30px;padding:0}.dress input{cursor:text;width:90%}.dmsg{font-weight:700;color:#18a374;font-size:14px}
#fade{position:fixed;inset:0;background:#000;z-index:40;opacity:0;pointer-events:none;transition:opacity 1.4s}
#mute{position:fixed;right:12px;bottom:12px;z-index:20;font-size:24px;line-height:1;width:46px;height:46px;border-radius:50%;border:3px solid #1f2433;background:#fffdf6dd;cursor:pointer}
#mute:focus-visible{outline:4px solid #2f6fed}
#tutorial{position:fixed;left:12px;top:150px;z-index:5;background:#fffdf6dd;border:3px solid #1f2433;border-radius:14px;padding:6px 12px;font-family:system-ui,sans-serif;font-size:14px;font-weight:700;color:#1f2433;display:none;pointer-events:none}
#tutorial .t{display:flex;gap:6px;align-items:center;line-height:1.5}#tutorial .t.done{color:#18a374;text-decoration:line-through}
`;

export interface TitleHandlers { onNew: () => void; onContinue: () => void; onTrailer?: () => void }

/** Title screen, letter pick, pause menu, fade, mute button and the tutorial panel. */
export class Menus {
  /** The name the player typed on the title screen (remembered). Not unique: two players may use the same name. */
  username = (() => { try { return localStorage.getItem('lw-username') ?? ''; } catch { return ''; } })();
  title = document.createElement('div');
  pick = document.createElement('div');
  pause = document.createElement('div');
  fade = document.createElement('div');
  muteBtn = document.createElement('button');
  tutorial = document.createElement('div');

  constructor() {
    const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);
    this.title.id = 'title'; this.title.className = 'screen';
    this.pick.id = 'letter-pick'; this.pick.className = 'screen';
    this.pause.id = 'pause'; this.pause.className = 'screen';
    this.fade.id = 'fade';
    this.muteBtn.id = 'mute'; this.muteBtn.type = 'button'; this.muteBtn.setAttribute('aria-label', 'Sound on or off');
    this.tutorial.id = 'tutorial';
    document.body.append(this.title, this.pick, this.pause, this.fade, this.muteBtn, this.tutorial);
    this.muteBtn.style.display = 'none';
  }

  // ----- title -----
  showTitle(hasSave: boolean, h: TitleHandlers) {
    const word = 'LETTER WORLD'.split('').map((c, i) => c === ' ' ? '<span style="width:.35em"></span>' : `<span style="color:${COLORS[i % COLORS.length]};animation-delay:${i * 0.12}s">${c}</span>`).join('');
    this.title.innerHTML = `<h1 aria-label="Letter World">${word}</h1>
      <p class="sub">A big world where everyone is a letter</p>
      <div class="row"><label style="font-weight:800;font-size:18px">Your name: <input id="username" type="text" maxlength="12" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="type a name" value="${this.username.replace(/"/g, '')}" style="font:inherit;font-weight:800;padding:6px 12px;border:3px solid #1f2433;border-radius:12px;width:11em"></label></div>
      <div id="name-msg" style="min-height:22px;font-weight:800;color:#c0392b"></div>
      <div class="row"><button id="new-game" type="button">New game</button><button id="continue" type="button" ${hasSave ? '' : 'disabled'}>Continue</button></div>
      <div class="row"><button id="trailer-btn" type="button" style="font-size:16px;padding:6px 18px">Watch the trailer</button></div>
      <p class="hint">Keyboard and mouse · best in Chrome · your game saves by itself</p>`;
    this.title.style.display = 'flex';
    const box = this.title.querySelector<HTMLInputElement>('#username')!;
    const named = () => {                                   // every player needs a name (the same name can be used again and again)
      const n = box.value.replace(/\s+/g, ' ').trim().slice(0, 12);
      if (!n) { this.title.querySelector('#name-msg')!.textContent = 'Please type your name first.'; box.focus(); return false; }
      this.username = n; try { localStorage.setItem('lw-username', n); } catch { /* not saved */ }
      return true;
    };
    this.title.querySelector('#new-game')!.addEventListener('click', () => { if (named()) h.onNew(); });
    this.title.querySelector('#trailer-btn')!.addEventListener('click', () => h.onTrailer?.());
    this.title.querySelector('#continue')!.addEventListener('click', () => { if (hasSave && named()) h.onContinue(); });
    this.title.querySelector('#trailer-btn')!.addEventListener('click', () => h.onTrailer?.());
  }
  hideTitle() { this.title.style.display = 'none'; }

  // ----- letter pick -----
  showLetterPick(landZ: boolean, onPick: (letter: string) => void, onBack: () => void, landB = false, landD = false, landE = false, landF = false, landG = false, landP = false, landI = false, landJ = false, landH = false, landK = false, landL = false, landM = false, landN = false, landO = false, landQ = false, landR = false, landS = false, landT = false, landU = false, landV = false, landW = false, landX = false, landY = false) {
    const cards = ['A', ...(landB ? ['B'] : []), 'C', ...(landD ? ['D'] : []), ...(landE ? ['E'] : []), ...(landF ? ['F'] : []), ...(landG ? ['G'] : []), ...(landP ? ['P'] : []), ...(landI ? ['I'] : []), ...(landJ ? ['J'] : []), ...(landH ? ['H'] : []), ...(landK ? ['K'] : []), ...(landL ? ['L'] : []), ...(landM ? ['M'] : []), ...(landN ? ['N'] : []), ...(landO ? ['O'] : []), ...(landQ ? ['Q'] : []), ...(landR ? ['R'] : []), ...(landS ? ['S'] : []), ...(landT ? ['T'] : []), ...(landU ? ['U'] : []), ...(landV ? ['V'] : []), ...(landW ? ['W'] : []), ...(landX ? ['X'] : []), ...(landY ? ['Y'] : []), 'Z'].map((l) => {
      const i = { ...LETTER_INFO[l] };
      if (l === 'B') i.start = 'You begin in the Bronze Age Land of B.';
      if (l === 'G') i.start = 'You begin in the French town of Grandville in the Land of G, in the age of Napoleon (1805).';
      if (l === 'F') i.start = 'You begin in the dusty frontier town of the Land of F, in the Wild West.';
      if (l === 'E') i.start = 'You begin in the harbour town of the Land of E, in the age of the sailing ships.';
      if (l === 'D') i.start = 'You begin in the dragon kingdom, the Land of D.';
      if (l === 'Z' && landZ) i.start = 'You begin in the modern Land of Z.';
      return `<button class="pick" data-pick="${l}" type="button"><span class="big" style="color:${hex((letters as any)[l].color)}">${l}</span><b>${i.name}</b><small>${i.text}</small><small>Ready again after ${i.cd} seconds</small><small style="color:#18a374">${i.start}</small></button>`;
    }).join('');
    this.pick.innerHTML = `<h1 style="font-size:clamp(34px,7vw,64px)">Pick your first letter</h1>
      <p class="sub">It becomes your belly. Win more letters to wear on your head, arms and legs.</p>
      <div class="row">${cards}</div><div class="row"><button id="pick-back" type="button" style="font-size:16px;padding:6px 18px">Back</button></div>`;
    this.pick.style.display = 'flex'; this.pick.scrollTop = 0;
    this.pick.querySelectorAll<HTMLButtonElement>('[data-pick]').forEach((b) => b.addEventListener('click', () => onPick(b.dataset.pick!)));
    this.pick.querySelector('#pick-back')!.addEventListener('click', () => onBack());
  }
  hidePick() { this.pick.style.display = 'none'; }

  showLoading(text = 'Loading the Land of A…') {
    this.hideTitle(); this.hidePick();
    this.title.innerHTML = `<h1 style="font-size:clamp(30px,6vw,56px)">${text}</h1>`;
    this.title.style.display = 'flex';
  }

  // ----- pause -----
  get pauseOpen() { return this.pause.style.display !== 'none' && this.pause.style.display !== ''; }
  showPause(muted: boolean, h: { onResume: () => void; onSave: () => string; onMute: () => boolean; onQuit: () => void; onDress?: () => void; onArmor?: () => void; onTravel?: () => void; onShip?: () => void; onGarage?: () => void; onOnline?: () => void; firstPerson?: () => boolean; onView?: (on: boolean) => void }) {
    this.pause.innerHTML = `<div class="box" role="dialog" aria-label="Paused">
      <h2>Paused</h2>
      <button id="resume" type="button">Back to the game</button>
      <button id="save-now" type="button">Save now</button>
      <button id="travel" type="button">Travel to a land</button>
      <button id="ship" type="button">Your ship</button>
      <button id="garage" type="button">Tank and horse</button>
      <button id="view" type="button">${h.firstPerson?.() ? 'View: first person' : 'View: third person'}</button>
      <button id="online" type="button">Play with a friend (online)</button>
      <button id="armor" type="button">Choose your armour</button>
      <button id="dress" type="button">Dressing room</button>
      <button id="pause-mute" type="button">${muted ? 'Sound: off' : 'Sound: on'}</button>
      <button id="quit" type="button">Quit to title</button>
      <div id="pause-msg" style="min-height:20px;font-weight:700;color:#18a374"></div>
      <div class="keys"><b>Keys:</b> W A S D walk · Space jump · mouse look and swing · 1 to 6 letter powers · E talk · I your letters · M sound · Esc pause<br><b>Controller (PS5; Xbox buttons in brackets):</b> left stick walk · right stick look · ✕ (A) jump · □ (X) or R2 hit · ○ (B) talk, and back in menus · △ (Y) horse or ship · D-pad up, right, down, left and L1, R1 letter powers 1 to 6 · L2 tank · R3 first person · Options (Start) pause · Create (Back) your letters · touchpad trade</div></div>`;
    this.pause.style.display = 'flex';
    this.pause.querySelector('#resume')!.addEventListener('click', () => h.onResume());
    this.pause.querySelector('#save-now')!.addEventListener('click', () => { this.pause.querySelector('#pause-msg')!.textContent = h.onSave(); });
    this.pause.querySelector('#pause-mute')!.addEventListener('click', (e) => { (e.target as HTMLElement).textContent = h.onMute() ? 'Sound: off' : 'Sound: on'; });
    this.pause.querySelector('#travel')!.addEventListener('click', () => h.onTravel?.());
    this.pause.querySelector('#ship')!.addEventListener('click', () => h.onShip?.());
    this.pause.querySelector('#garage')!.addEventListener('click', () => h.onGarage?.());
    this.pause.querySelector('#view')!.addEventListener('click', (e) => { const on = !(h.firstPerson?.() ?? false); h.onView?.(on); (e.target as HTMLElement).textContent = on ? 'View: first person' : 'View: third person'; });
    this.pause.querySelector('#online')!.addEventListener('click', () => h.onOnline?.());
    this.pause.querySelector('#armor')!.addEventListener('click', () => h.onArmor?.());
    this.pause.querySelector('#dress')!.addEventListener('click', () => h.onDress?.());
    this.pause.querySelector('#quit')!.addEventListener('click', () => h.onQuit());
  }
  /** The travel list: every land is a button; lands whose letter you do not have yet are locked. */
  showTravel(lands: { id: string; name: string; open: boolean; here: boolean }[], onPick: (id: string) => void, onBack: () => void) {
    this.pause.innerHTML = `<div class="box dress" role="dialog" aria-label="Travel"><h2>Travel to a land</h2>
      <div class="dmsg">You can go to a land when you have its letter. The Land of I needs three letters.</div>
      <div class="drow" style="flex-direction:column">${lands.map((l) => `<button type="button" data-land="${l.id}" ${l.open ? '' : 'disabled'} class="${l.here ? 'on' : ''}" style="font-size:18px;padding:8px 14px;text-align:left"><b style="font-family:'Lilita One',sans-serif;font-size:24px;margin-right:8px">${l.id}</b>${l.name}<small>${l.here ? 'you are here' : l.open ? 'go there now' : l.id === 'I' ? 'locked: you need 3 letters' : 'locked: win the letter ' + l.id}</small></button>`).join('')}</div>
      <button id="travel-back" type="button">Back</button></div>`;
    this.pause.style.display = 'flex';
    this.pause.querySelectorAll<HTMLButtonElement>('[data-land]').forEach((b) => b.addEventListener('click', () => { if (!b.disabled) onPick(b.dataset.land!); }));
    this.pause.querySelector('#travel-back')!.addEventListener('click', () => onBack());
  }
  /** Your ship: make the hull, cannons and sails better, and hire crewmates who shoot by themselves. */
  showShipyard(h: { coins: number; ship: { hull: number; guns: number; sails: number; crew: number }; hasShip: boolean; buy: (what: 'hull' | 'guns' | 'sails' | 'crew') => string; look: ShipLook; choose: (kind: LookKind, idx: number) => string; back: () => void }, message = '') {
    const rows: { id: 'hull' | 'guns' | 'sails' | 'crew'; name: string; what: string; lvl: number; max: number; price: string }[] = [
      { id: 'hull', name: 'Stronger hull', what: 'a bigger ship that takes less damage', lvl: h.ship.hull, max: 3, price: upgradePrice('hull', h.ship.hull) + '' },
      { id: 'guns', name: 'More cannons', what: 'more damage, faster, more cannonballs', lvl: h.ship.guns, max: 3, price: upgradePrice('guns', h.ship.guns) + '' },
      { id: 'sails', name: 'Bigger sails', what: 'sail much faster', lvl: h.ship.sails, max: 3, price: upgradePrice('sails', h.ship.sails) + '' },
      { id: 'crew', name: 'Hire a crewmate', what: 'shoots at pirates and monsters by himself', lvl: h.ship.crew, max: 6, price: String(crewPrice(h.ship.crew)) },
    ];
    this.pause.innerHTML = `<div class="box dress" role="dialog" aria-label="Your ship"><h2>Your ship</h2>
      <div class="dmsg">${h.hasShip ? `You have ${h.coins} Lettercoin.` : 'You need a ship first: Eva sells one in the Land of E.'}</div>
      <div class="drow" style="flex-direction:column">${rows.map((r) => `<button type="button" data-up="${r.id}" ${h.hasShip && r.lvl < r.max ? '' : 'disabled'} style="font-size:17px;padding:8px 14px;text-align:left"><b>${r.name}</b> &nbsp;${'★'.repeat(r.lvl)}${'☆'.repeat(r.max - r.lvl)}<small>${r.lvl >= r.max ? 'the best!' : `${r.what} · ${r.price} coins`}</small></button>`).join('')}</div>
      <h3 style="margin:10px 0 4px">Make it yours</h3>
      ${(['paint', 'sail', 'flag', 'figure'] as LookKind[]).map((k) => `<div class="dmsg" style="margin-top:4px">${{ paint: 'Hull paint', sail: 'Sails', flag: 'Flag', figure: 'Figurehead' }[k]}</div><div class="drow" style="flex-wrap:wrap;gap:4px">${LOOK_LISTS[k].map((o, i) => { const own = o.price === 0 || h.look.owned.includes(k + i); return `<button type="button" data-look="${k}:${i}" ${h.hasShip ? '' : 'disabled'} style="font-size:14px;padding:5px 9px;${h.look[k] === i ? 'outline:3px solid #f5b81b;' : ''}${o.color ? `border-left:10px solid #${o.color.toString(16).padStart(6, '0')};` : ''}">${o.name}${own ? '' : ` · ${lookPrice(o)}`}</button>`; }).join('')}</div>`).join('')}
      <div id="ship-msg" class="dmsg" style="min-height:20px">${message}</div>
      <button id="ship-back" type="button">Back</button></div>`;
    this.pause.style.display = 'flex';
    this.pause.querySelectorAll<HTMLButtonElement>('[data-up]').forEach((b) => b.addEventListener('click', () => { if (!b.disabled) { const m = h.buy(b.dataset.up as 'hull'); const el = this.pause.querySelector('#ship-msg'); if (el) el.textContent = m; } }));
    this.pause.querySelectorAll<HTMLButtonElement>('[data-look]').forEach((b) => b.addEventListener('click', () => { if (!b.disabled) { const [k, i] = b.dataset.look!.split(':'); const m = h.choose(k as LookKind, Number(i)); const el = this.pause.querySelector('#ship-msg'); if (el) el.textContent = m; } }));
    this.pause.querySelector('#ship-back')!.addEventListener('click', () => h.back());
  }
  /** The garage: make your horse and your tank look the way you like. */
  showGarage(h: { coins: number; hasHorse: boolean; hasTank: boolean; look: RideLooks; choose: (ride: 'horse' | 'tank', kind: string, idx: number) => string; back: () => void }, message = '') {
    const names: Record<string, string> = { mane: 'Mane and tail', blanket: 'Blanket', saddle: 'Saddle', charm: 'Special', paint: 'Paint', stripe: 'Stripe', flag: 'Flag', gun: 'Gun', tracks: 'Tracks' };
    const part = (ride: 'horse' | 'tank', has: boolean, opts: Record<string, readonly { name: string; color: number; price: number }[]>) => Object.keys(opts).map((k) => `<div class="dmsg" style="margin-top:4px">${names[k]}</div><div class="drow" style="flex-wrap:wrap;gap:4px">${opts[k].map((o, i) => { const own = o.price === 0 || h.look.owned.includes(`${ride}.${k}${i}`); const on = (h.look[ride] as unknown as Record<string, number>)[k] === i; return `<button type="button" data-ride="${ride}:${k}:${i}" ${has ? '' : 'disabled'} style="font-size:14px;padding:5px 9px;${on ? 'outline:3px solid #f5b81b;' : ''}${o.color ? `border-left:10px solid #${o.color.toString(16).padStart(6, '0')};` : ''}">${o.name}${own ? '' : ` · ${ridePrice(o)}`}</button>`; }).join('')}</div>`).join('');
    this.pause.innerHTML = `<div class="box dress" role="dialog" aria-label="Tank and horse"><h2>Your tank and your horse</h2>
      <div class="dmsg">You have ${h.coins} Lettercoin. ${h.hasTank ? 'Press T to drive your tank.' : 'You need a tank first: Ike sells one in the Land of I.'} ${h.hasHorse ? 'Press H to ride your horse.' : 'You need a horse first: Fiona sells one in the Land of F.'}</div>
      <h3 style="margin:10px 0 4px">Your tank</h3>${part('tank', h.hasTank, TANK_OPTIONS)}
      <h3 style="margin:10px 0 4px">Your horse</h3>${part('horse', h.hasHorse, HORSE_OPTIONS)}
      <div id="garage-msg" class="dmsg" style="min-height:20px">${message}</div>
      <button id="garage-back" type="button">Back</button></div>`;
    this.pause.style.display = 'flex';
    this.pause.querySelectorAll<HTMLButtonElement>('[data-ride]').forEach((b) => b.addEventListener('click', () => { if (!b.disabled) { const [r, k, i] = b.dataset.ride!.split(':'); const m = h.choose(r as 'horse' | 'tank', k, Number(i)); const el = this.pause.querySelector('#garage-msg'); if (el) el.textContent = m; } }));
    this.pause.querySelector('#garage-back')!.addEventListener('click', () => h.back());
  }
  hidePause() { this.pause.style.display = 'none'; }

  // ----- small things -----
  fadeFromBlack() {
    this.fade.style.transition = 'none'; this.fade.style.opacity = '1';
    void this.fade.offsetWidth;
    this.fade.style.transition = 'opacity 1.4s'; this.fade.style.opacity = '0';
  }
  /** Fade to black (for travelling between lands). */
  fadeToBlack(seconds = 0.5) {
    this.fade.style.transition = `opacity ${seconds}s`; this.fade.style.opacity = '1';
  }
  setMute(muted: boolean) { this.muteBtn.textContent = muted ? '🔇' : '🔊'; this.muteBtn.title = muted ? 'Sound is off (M)' : 'Sound is on (M)'; }
  showMute() { this.muteBtn.style.display = 'block'; }

  setTutorial(tasks: { label: string; done: boolean }[] | null, title = "Alo's lesson") {
    if (!tasks) { this.tutorial.style.display = 'none'; return; }
    this.tutorial.style.display = 'block';
    this.tutorial.innerHTML = `<div style="font-size:12px;color:#c23a2b;letter-spacing:.06em;text-transform:uppercase">${title}</div>` + tasks.map((t) => `<div class="t ${t.done ? 'done' : ''}"><span>${t.done ? '✔' : '○'}</span>${t.label}</div>`).join('');
  }
}
