import letters from '../data/letters.json';

/**
 * The trailer: a short film of the whole game. Every shot is a place, a camera move (orbit, crane, push-in or fly-by),
 * a tune of that land and a lower-third caption with the land's big letter. Shots dip through black like in a real trailer.
 */
export type Move = 'orbit' | 'crane' | 'push' | 'flyby';
export interface Shot {
  spot: string; seconds: number; dist: number; height: number; spin: number; move: Move;
  /** The letter badge in the caption (its colour comes from the letter). */
  letter?: string;
  caption: string; sub?: string;
  /** Which land's tune plays during the shot. */
  music: string;
  /** A title card (big logo) instead of a lower third. */
  card?: 'title' | 'end';
}

export const SHOTS: Shot[] = [
  { spot: 'village', seconds: 7, dist: 12, height: 3.4, spin: 0.2, move: 'crane', music: 'A', card: 'title', caption: 'LETTER WORLD', sub: 'A big world where everyone is a letter' },
  { spot: 'volcano', seconds: 4.8, dist: 22, height: 7, spin: -0.3, move: 'orbit', music: 'A', letter: 'A', caption: 'Cavemen, dinosaurs and a T-Rex', sub: 'The Land of A · 10,000 BC' },
  { spot: 'b_hillfort', seconds: 4.8, dist: 26, height: 6, spin: 0.2, move: 'push', music: 'B', letter: 'B', caption: 'Bronze, bandits and a hillfort', sub: 'The Land of B · the Bronze Age' },
  { spot: 'c_arena', seconds: 4.8, dist: 26, height: 10, spin: -0.3, move: 'crane', music: 'C', letter: 'C', caption: 'Gladiators in the Colosseum', sub: 'The Land of C · ancient Rome' },
  { spot: 'd_castle', seconds: 4.8, dist: 24, height: 8, spin: 0.3, move: 'orbit', music: 'D', letter: 'D', caption: 'Castles and a fire-breathing dragon', sub: 'The Land of D · the Middle Ages' },
  { spot: 'e_harbour', seconds: 4.8, dist: 34, height: 11, spin: -0.2, move: 'flyby', music: 'E', letter: 'E', caption: 'Sail the seas in your own ship', sub: 'The Land of E · the age of discovery' },
  { spot: 'f_station', seconds: 4.8, dist: 30, height: 8, spin: 0.2, move: 'flyby', music: 'F', letter: 'F', caption: 'Outlaws, trains and the Wild West', sub: 'The Land of F · 1880' },
  { spot: 'g_base', seconds: 4.8, dist: 28, height: 8, spin: 0.3, move: 'push', music: 'G', letter: 'G', caption: "Napoleon's army marches", sub: 'The Land of G · 1805' },
  { spot: 'p_town', seconds: 5.2, dist: 32, height: 9, spin: 0.3, move: 'crane', music: 'P', letter: 'P', caption: 'Pirates, sea monsters and treasure', sub: 'The Land of P · reached only by ship' },
  { spot: 'p_pier', seconds: 4.4, dist: 34, height: 8, spin: -0.25, move: 'orbit', music: 'SEA', letter: 'P', caption: 'Fight at sea with your own crew', sub: 'Upgrade your ship. Hire your crew.' },
  { spot: 'z_tower', seconds: 4.8, dist: 28, height: 10, spin: -0.3, move: 'crane', music: 'Z', letter: 'Z', caption: 'Robots in a city of tomorrow', sub: 'The Land of Z · the future' },
  { spot: 'i_air', seconds: 4.8, dist: 30, height: 8, spin: 0.3, move: 'push', music: 'I', letter: 'I', caption: 'Trenches, tanks and biplanes', sub: 'The Land of I · the First World War' },
  { spot: 'village', seconds: 7, dist: 10, height: 2.4, spin: 0.2, move: 'push', music: 'A', card: 'end', caption: 'LETTER WORLD', sub: 'Pick your letter. Win them all.' },
];
export const TRAILER_SECONDS = SHOTS.reduce((a, s) => a + s.seconds, 0);

/** Which shot is playing at time t, and how far (0 to 1) into it. */
export function shotAt(t: number): { index: number; k: number } | null {
  let a = 0;
  for (let i = 0; i < SHOTS.length; i++) { if (t < a + SHOTS[i].seconds) return { index: i, k: (t - a) / SHOTS[i].seconds }; a += SHOTS[i].seconds; }
  return null;
}

const ease = (k: number) => k * k * (3 - 2 * k);
/** Where the camera is for a shot: an angle round the hero, a distance, a height and the height it looks at. A little hand-held sway on top. */
export function trailerCamera(sh: Shot, k: number, index: number, t: number): { angle: number; dist: number; height: number; lookY: number; sway: number } {
  const e = ease(k), base = index * 1.3, sway = Math.sin(t * 0.9) * 0.012;
  switch (sh.move) {
    case 'crane': return { angle: base + sh.spin * sh.seconds * k * 0.5, dist: sh.dist, height: sh.height * (0.35 + 1.25 * e), lookY: 1.8 + 2.4 * e, sway };
    case 'push': return { angle: base + sh.spin * sh.seconds * k * 0.4, dist: sh.dist * (1.35 - 0.7 * e), height: sh.height * (1.1 - 0.4 * e), lookY: 2.3, sway };
    case 'flyby': return { angle: base - 0.9 + 1.8 * e * Math.sign(sh.spin || 1), dist: sh.dist * 0.9, height: sh.height, lookY: 2.4, sway };
    default: return { angle: base + sh.spin * sh.seconds * k, dist: sh.dist * (1.12 - 0.26 * e), height: sh.height * (0.9 + 0.3 * e), lookY: 2.2, sway };
  }
}

/** How black the picture is (0 to 1): each shot dips in and out of black; the first one fades up slowly and the last one fades out. */
export function dip(index: number, k: number, seconds: number): number {
  const inT = index === 0 ? 1.4 : 0.35, outT = index === SHOTS.length - 1 ? 1.2 : 0.3;
  return Math.max(0, 1 - k * seconds / inT, 1 - (1 - k) * seconds / outT);
}

const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');
const TITLE_COLOURS = ['#e8452c', '#f5b81b', '#2f6fed', '#18a374', '#8a4fe0', '#e86fa6', '#4aa8ff', '#c9583a', '#f5b81b', '#2f6fed', '#18a374'];

/** The black bars, the captions, the title cards, the vignette and the dip to black on top of the picture. */
export class TrailerOverlay {
  private el = document.createElement('div');
  private shade = document.createElement('div');
  private lower = document.createElement('div');
  private card = document.createElement('div');
  private bar = document.createElement('div');
  private shown = -1;
  constructor() {
    this.el.id = 'trailer';
    this.el.innerHTML = '<div class="vig"></div><div class="bar top"></div><div class="bar bottom"></div>';
    this.shade.className = 'shade'; this.lower.className = 'lower'; this.card.className = 'card'; this.bar.className = 'prog';
    this.el.append(this.lower, this.card, this.shade, this.bar);
    const st = document.createElement('style');
    st.textContent = `#trailer{position:fixed;inset:0;z-index:60;pointer-events:none;font-family:"Lilita One",system-ui,sans-serif;color:#fff;overflow:hidden}
#trailer .vig{position:absolute;inset:0;background:radial-gradient(ellipse at center,transparent 55%,rgba(0,0,0,.45) 100%)}
#trailer .bar{position:absolute;left:0;right:0;height:11vh;background:#000;z-index:2}#trailer .top{top:0}#trailer .bottom{bottom:0}
#trailer .shade{position:absolute;inset:0;background:#000;opacity:1;z-index:3}
#trailer .prog{position:absolute;left:0;bottom:0;height:3px;width:0;background:#f5b81b;z-index:4}
#trailer .lower{position:absolute;left:7vw;bottom:15vh;display:flex;align-items:center;gap:18px;opacity:0;transition:none;z-index:1}
#trailer .badge{font-size:clamp(64px,13vh,120px);line-height:1;-webkit-text-stroke:6px #1f2433;paint-order:stroke fill;filter:drop-shadow(0 6px 0 rgba(0,0,0,.45))}
#trailer .t1{font-size:clamp(24px,4.6vh,50px);text-shadow:0 4px 0 #1f2433,0 0 22px rgba(0,0,0,.7);line-height:1.05}
#trailer .t2{font-size:clamp(14px,2.2vh,24px);opacity:.92;margin-top:6px;text-shadow:0 2px 0 #1f2433;letter-spacing:.04em}
#trailer .card{position:absolute;left:0;right:0;top:0;bottom:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2vh;opacity:0;z-index:1;text-align:center}
#trailer .logo{font-size:clamp(46px,15vw,170px);line-height:1;letter-spacing:.02em}
#trailer .logo span{display:inline-block;-webkit-text-stroke:7px #1f2433;paint-order:stroke fill;filter:drop-shadow(0 8px 0 rgba(0,0,0,.4))}
#trailer .tag{font-size:clamp(16px,3.2vw,38px);text-shadow:0 3px 0 #1f2433,0 0 20px #000;letter-spacing:.05em}
#trailer .skip{position:absolute;right:16px;top:12.5vh;font-size:14px;opacity:.55;z-index:4}
body.trailer>*:not(canvas):not(#trailer){display:none!important}`;
    document.head.appendChild(st);
    const skip = document.createElement('div'); skip.className = 'skip'; skip.textContent = 'Press any key to stop';
    this.el.appendChild(skip);
    document.body.classList.add('trailer');
    document.body.appendChild(this.el);
  }
  /** Draw the overlay for shot `index` at `k` (0 to 1 through the shot). */
  show(sh: Shot, index: number, k: number, totalK: number) {
    if (this.shown !== index) {
      this.shown = index;
      const c = sh.letter ? hex((letters as any)[sh.letter]?.color ?? 0xffffff) : '#9fd0ff';
      this.lower.innerHTML = sh.card ? '' : `<div class="badge" style="color:${c}">${sh.letter ?? '☁'}</div><div><div class="t1">${sh.caption}</div><div class="t2">${sh.sub ?? ''}</div></div>`;
      this.card.innerHTML = sh.card ? `<div class="logo">${[...sh.caption].map((ch, i) => ch === ' ' ? ' ' : `<span style="color:${TITLE_COLOURS[i % TITLE_COLOURS.length]};animation:none;transform:translateY(0)">${ch}</span>`).join('')}</div><div class="tag">${sh.sub ?? ''}</div>` : '';
    }
    const fadeIn = Math.min(1, k * sh.seconds / 0.7), fadeOut = Math.min(1, (1 - k) * sh.seconds / 0.5), a = Math.min(fadeIn, fadeOut);
    if (sh.card) {
      const logo = this.card.firstElementChild as HTMLElement | null;
      this.card.style.opacity = String(sh.card === 'title' ? Math.min(1, Math.max(0, (k * sh.seconds - 1.2) / 0.9), fadeOut) : Math.min(1, Math.max(0, (k * sh.seconds - 0.6) / 0.8)));
      if (logo) logo.style.transform = `scale(${1 + 0.05 * k})`;
      this.lower.style.opacity = '0';
    } else {
      this.card.style.opacity = '0';
      this.lower.style.opacity = String(Math.max(0, Math.min(1, (k * sh.seconds - 0.4) / 0.5, fadeOut)));
      this.lower.style.transform = `translateX(${(1 - Math.min(1, Math.max(0, (k * sh.seconds - 0.4) / 0.6))) * -40}px)`;
    }
    void a;
    this.shade.style.opacity = String(dip(index, k, sh.seconds));
    this.bar.style.width = (totalK * 100).toFixed(1) + '%';
  }
  remove() { this.el.remove(); document.body.classList.remove('trailer'); }
}
