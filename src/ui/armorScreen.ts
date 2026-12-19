/** Things you own that are not worn on the body. */
export const NOT_WORN = new Set(['ship', 'tank', 'horse']);

export interface ArmorHost {
  items: () => { id: string; name: string; text: string; on: boolean }[];
  toggle: (id: string) => void;
  close: () => void;
}

/** The Armour screen: switch every piece you own on or off (see how it looks, run faster without it, jump high with the boots). */
export function showArmor(screen: HTMLElement, host: ArmorHost) {
  const render = () => {
    const list = host.items();
    screen.innerHTML = `<div class="box dress" role="dialog" aria-label="Your armour"><h2>Your armour</h2>
      <div class="dmsg">${list.length ? 'Tap a piece to wear it or take it off.' : 'You have no armour yet. Buy some in the shops.'}</div>
      <div class="dsec">${list.map((it) => `<button type="button" data-g="${it.id}" class="${it.on ? 'on' : ''}">${it.on ? '✔ Wearing' : '✖ Off'}: ${it.name}<br><small>${it.text}</small></button>`).join('')}</div>
      <button id="adone" type="button">Done</button></div>`;
    screen.querySelectorAll<HTMLButtonElement>('[data-g]').forEach((b) => b.addEventListener('click', () => { host.toggle(b.dataset.g!); render(); }));
    screen.querySelector('#adone')!.addEventListener('click', () => host.close());
  };
  render();
}
