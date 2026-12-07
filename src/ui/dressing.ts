import { scaledPrice } from '../core/balance';
import { HORSE_COATS, FACES, LOOK_COLORS, LOOK_ITEMS, cleanLook, type Look } from '../hero/look';

const FACE_NAMES: Record<Look['face'], string> = { none: 'Clean face', moustache: 'Moustache', goatee: 'Goatee', beard: 'Beard', bigbeard: 'Big beard' };
const KIND_NAMES = { hat: 'Hats', gloves: 'Gloves', boots: 'Boots', body: 'Body' } as const;

export interface DressingHost { look: Look; coins: () => number; spend: (n: number) => void; changed: () => void; close: () => void }

/** The dressing room: name, colour, flip, face hair and the things you can buy. Draws into the given screen element. */
export function showDressing(screen: HTMLElement, host: DressingHost) {
  const render = () => {
    const l = host.look;
    const sec = (kind: keyof typeof LOOK_ITEMS) => `<div class="dsec"><b>${KIND_NAMES[kind]}</b><div class="drow">
      <button type="button" data-k="${kind}" data-id="none" class="${l[kind] === 'none' ? 'on' : ''}">None</button>
      ${LOOK_ITEMS[kind].map((it) => { const own = l.owned.includes(`${kind}:${it.id}`); return `<button type="button" data-k="${kind}" data-id="${it.id}" class="${l[kind] === it.id ? 'on' : ''}">${it.label}<small>${own ? 'yours' : scaledPrice(it.price) + ' coins'}</small></button>`; }).join('')}</div></div>`;
    screen.innerHTML = `<div class="box dress" role="dialog" aria-label="Dressing room">
      <h2>Dressing room</h2><div class="dmsg" id="dmsg">You have ${host.coins()} coins.</div>
      <div class="dsec"><b>Your name</b><input id="dname" maxlength="12" placeholder="Type a name" value="${l.name.replace(/"/g, '')}"></div>
      <div class="dsec"><b>Letter colour</b><div class="drow"><button type="button" data-c="" class="${l.color === null ? 'on' : ''}">Own colours</button>
        ${LOOK_COLORS.map((c) => `<button type="button" data-c="${c}" class="sw ${l.color === c ? 'on' : ''}" style="background:${c}" aria-label="${c}"></button>`).join('')}</div></div>
      <div class="dsec"><b>Letters</b><div class="drow"><button type="button" id="dflip" class="${l.flip ? 'on' : ''}">Flip letters</button></div></div>
      <div class="dsec"><b>Face</b><div class="drow">${FACES.map((f) => `<button type="button" data-f="${f}" class="${l.face === f ? 'on' : ''}">${FACE_NAMES[f]}</button>`).join('')}</div></div>
      ${(['hat', 'gloves', 'boots', 'body'] as const).map(sec).join('')}
      <div class="dsec"><b>Your horse's colour</b><div class="drow">${Object.entries(HORSE_COATS).map(([id, c]) => `<button type="button" data-h="${id}" class="${l.horse === id ? 'on' : ''}">${c.label}</button>`).join('')}</div></div>
      <button id="ddone" type="button">Done</button></div>`;
    const msg = screen.querySelector<HTMLElement>('#dmsg')!;
    screen.querySelector<HTMLInputElement>('#dname')!.addEventListener('input', (e) => { l.name = (e.target as HTMLInputElement).value.slice(0, 12); host.changed(); });
    screen.querySelector('#dflip')!.addEventListener('click', () => { l.flip = !l.flip; host.changed(); render(); });
    screen.querySelectorAll<HTMLButtonElement>('[data-c]').forEach((b) => b.addEventListener('click', () => { l.color = b.dataset.c || null; host.changed(); render(); }));
    screen.querySelectorAll<HTMLButtonElement>('[data-h]').forEach((b) => b.addEventListener('click', () => { l.horse = b.dataset.h!; host.changed(); render(); }));
    screen.querySelectorAll<HTMLButtonElement>('[data-f]').forEach((b) => b.addEventListener('click', () => { l.face = b.dataset.f as Look['face']; host.changed(); render(); }));
    screen.querySelectorAll<HTMLButtonElement>('[data-k]').forEach((b) => b.addEventListener('click', () => {
      const kind = b.dataset.k as keyof typeof LOOK_ITEMS, id = b.dataset.id!;
      if (id !== 'none' && !l.owned.includes(`${kind}:${id}`)) {
        const it = LOOK_ITEMS[kind].find((i) => i.id === id)!;
        if (host.coins() < scaledPrice(it.price)) { msg.textContent = `You need ${scaledPrice(it.price)} coins for that. You have ${host.coins()}.`; msg.style.color = '#c23a2b'; return; }
        host.spend(scaledPrice(it.price)); l.owned.push(`${kind}:${id}`);
      }
      l[kind] = id; host.changed(); render();
    }));
    screen.querySelector('#ddone')!.addEventListener('click', () => host.close());
  };
  screen.style.display = 'flex';
  render();
}
export { cleanLook };
