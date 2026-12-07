/** The trailer: a short film of the whole game. A shot is a place, a camera that slowly circles it, and a caption. */
export interface Shot { spot: string; seconds: number; dist: number; height: number; spin: number; caption: string; sub?: string }

export const SHOTS: Shot[] = [
  { spot: 'village', seconds: 5, dist: 11, height: 3.2, spin: 0.35, caption: 'Welcome to Letter World', sub: 'A big world where everyone is a letter' },
  { spot: 'volcano', seconds: 4.5, dist: 20, height: 7, spin: -0.3, caption: 'A: cavemen, dinosaurs and a T-Rex' },
  { spot: 'b_hillfort', seconds: 4.5, dist: 22, height: 8, spin: 0.3, caption: 'B: the Bronze Age and the Bandit King' },
  { spot: 'c_arena', seconds: 4.5, dist: 24, height: 9, spin: -0.3, caption: 'C: Romans, gladiators and a Colosseum' },
  { spot: 'd_castle', seconds: 4.5, dist: 22, height: 8, spin: 0.3, caption: 'D: a dragon kingdom with castles' },
  { spot: 'e_harbour', seconds: 4.5, dist: 20, height: 7, spin: -0.3, caption: 'E: sailing ships and pirates' },
  { spot: 'f_station', seconds: 4.5, dist: 22, height: 6, spin: 0.3, caption: 'F: the Wild West with a real train' },
  { spot: 'g_base', seconds: 4.5, dist: 26, height: 8, spin: 0.3, caption: "G: Napoleon's army and a hot air balloon" },
  { spot: 'p_town', seconds: 4.5, dist: 30, height: 9, spin: 0.3, caption: 'P: pirates, big ships and sea monsters' },
  { spot: 'z_tower', seconds: 4.5, dist: 26, height: 10, spin: -0.3, caption: 'Z: a modern city full of robots' },
  { spot: 'sky', seconds: 4.5, dist: 16, height: 5, spin: 0.3, caption: 'The Sky Realm above the clouds' },
  { spot: 'village', seconds: 5, dist: 9, height: 2.4, spin: 0.25, caption: 'Pick your letter. Win them all.', sub: 'LETTER WORLD' },
];
export const TRAILER_SECONDS = SHOTS.reduce((a, s) => a + s.seconds, 0);

/** Which shot is playing at time t, and how far (0 to 1) into it. */
export function shotAt(t: number): { index: number; k: number } | null {
  let a = 0;
  for (let i = 0; i < SHOTS.length; i++) { if (t < a + SHOTS[i].seconds) return { index: i, k: (t - a) / SHOTS[i].seconds }; a += SHOTS[i].seconds; }
  return null;
}

/** The black bars and the captions on top of the picture. */
export class TrailerOverlay {
  private el = document.createElement('div');
  private cap = document.createElement('div');
  private sub = document.createElement('div');
  constructor() {
    this.el.id = 'trailer';
    this.el.innerHTML = '<div class="bar top"></div><div class="bar bottom"></div>';
    this.cap.className = 'cap'; this.sub.className = 'sub2';
    this.el.append(this.cap, this.sub);
    const st = document.createElement('style');
    st.textContent = `#trailer{position:fixed;inset:0;z-index:60;pointer-events:none;font-family:"Lilita One",system-ui,sans-serif;color:#fff;text-align:center}
#trailer .bar{position:absolute;left:0;right:0;height:11vh;background:#000}#trailer .top{top:0}#trailer .bottom{bottom:0}
#trailer .cap{position:absolute;left:0;right:0;bottom:15vh;font-size:clamp(26px,5vw,58px);text-shadow:0 4px 0 #1f2433,0 0 18px #000;transition:opacity .5s}
#trailer .sub2{position:absolute;left:0;right:0;bottom:12.5vh;font-size:clamp(14px,2.2vw,24px);text-shadow:0 2px 0 #1f2433;opacity:.9}
#trailer .skip{position:absolute;right:16px;top:12.5vh;font-size:14px;opacity:.7}
body.trailer>*:not(canvas):not(#trailer){display:none!important}`;
    document.head.appendChild(st);
    const skip = document.createElement('div'); skip.className = 'skip'; skip.textContent = 'Press any key to stop';
    this.el.appendChild(skip);
    document.body.classList.add('trailer');
    document.body.appendChild(this.el);
  }
  show(caption: string, sub: string | undefined, k: number) {
    this.cap.textContent = caption; this.sub.textContent = sub ?? '';
    this.cap.style.opacity = String(Math.min(1, k * 6, (1 - k) * 6));
  }
  remove() { this.el.remove(); document.body.classList.remove('trailer'); }
}
