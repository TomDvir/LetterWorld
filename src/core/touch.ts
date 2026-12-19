import type { Input } from './input';

/** Is this a phone or tablet (a finger is the main pointer)? `?touch=1` forces it on, for tests. */
export function isTouchDevice(): boolean {
  try {
    if (new URLSearchParams(location.search).get('touch') === '1') return true;
    return !!window.matchMedia?.('(pointer: coarse)').matches && (navigator.maxTouchPoints ?? 0) > 0;
  } catch { return false; }
}

/**
 * Touch controls for phones: a walk stick on the left, drag anywhere on the right half to look,
 * and big round buttons (jump, swing, talk, ride, tank, letters, pause) plus the six letter powers.
 * Everything becomes the same key presses the keyboard makes, so the game does not know the difference.
 */
const cap = (el: HTMLElement, id: number) => { try { el.setPointerCapture(id); } catch { /* the finger is already gone */ } };

export function attachTouchControls(input: Input) {
  if (document.getElementById('touch-ui')) return;
  document.body.classList.add('touch');
  const css = document.createElement('style');
  css.textContent = `
  #touch-ui{position:fixed;inset:0;z-index:5;pointer-events:none;user-select:none;-webkit-user-select:none;touch-action:none;-webkit-touch-callout:none}
  #touch-ui *{touch-action:none;-webkit-tap-highlight-color:transparent}
  #t-stick{position:absolute;left:max(18px,env(safe-area-inset-left));bottom:max(18px,env(safe-area-inset-bottom));width:min(34vmin,150px);height:min(34vmin,150px);border-radius:50%;background:#ffffff40;border:3px solid #ffffff90;pointer-events:auto}
  #t-knob{position:absolute;left:50%;top:50%;width:46%;height:46%;margin:-23% 0 0 -23%;border-radius:50%;background:#ffffffc0;box-shadow:0 2px 6px #0005}
  #t-look{position:absolute;right:0;top:0;width:55%;height:100%;pointer-events:auto}
  .t-btn{position:absolute;pointer-events:auto;border-radius:50%;border:3px solid #fff;background:#1f2433a8;color:#fff;font:800 15px system-ui,sans-serif;display:grid;place-items:center;text-align:center;line-height:1.05}
  .t-btn.on{background:#f5b81bd0;color:#1f2433}
  #t-top{position:absolute;left:50%;transform:translateX(-50%);top:max(8px,env(safe-area-inset-top));display:flex;gap:8px;pointer-events:none}
  #t-top .t-btn{position:static;width:44px;height:44px;font-size:13px}
  #t-pow{position:absolute;left:50%;bottom:max(6px,env(safe-area-inset-bottom));transform:translateX(-50%);display:flex;gap:6px;pointer-events:none}
  #t-pow .t-btn{position:static;width:44px;height:44px;border-radius:12px;font-size:16px}
  #t-top .t-chat{display:none}body.online #t-top .t-chat{display:grid}
  body.touch #hint,body.touch #hud{display:none!important}
  body.touch #mute{display:none!important}
  body.touch #tutorial{top:120px}
  `;
  document.head.appendChild(css);
  const ui = document.createElement('div'); ui.id = 'touch-ui';
  ui.innerHTML = `<div id="t-look"></div><div id="t-stick"><div id="t-knob"></div></div><div id="t-top"></div><div id="t-pow"></div>`;
  document.body.appendChild(ui);
  for (const e of ['contextmenu', 'gesturestart']) document.addEventListener(e, (ev) => ev.preventDefault());

  const sz = 'min(17vmin,78px)', gap = 'min(19vmin,86px)';
  const button = (parent: HTMLElement, label: string, key: string, style = '', hold = false) => {
    const b = document.createElement('div'); b.className = 't-btn'; b.textContent = label; b.style.cssText = style; b.setAttribute('role', 'button'); b.setAttribute('aria-label', label);
    let id = -1;
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); id = e.pointerId; cap(b, id); b.classList.add('on'); input.setKey(key, true); if (!hold) setTimeout(() => { input.setKey(key, false); }, 60); });
    const up = (e: PointerEvent) => { if (e.pointerId !== id) return; id = -1; b.classList.remove('on'); input.setKey(key, false); };
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
    parent.appendChild(b); return b;
  };
  const R = 'max(16px,env(safe-area-inset-right))', B = 'max(16px,env(safe-area-inset-bottom))';
  const big = `width:${sz};height:${sz};`;
  button(ui, 'JUMP', 'Space', `${big}right:${R};bottom:${B};`, true);
  button(ui, 'HIT', 'Mouse0', `${big}right:calc(${R} + ${gap});bottom:calc(${B} + 10px);background:#d23a2ad0;`, true);
  button(ui, 'TALK', 'KeyE', `${big}right:${R};bottom:calc(${B} + ${gap});background:#18a374d0;`);
  button(ui, 'RIDE', 'KeyH', `width:56px;height:56px;right:calc(${R} + ${gap} + 6px);bottom:calc(${B} + ${gap} + 24px);`);
  button(ui, 'TANK', 'KeyT', `width:56px;height:56px;right:calc(${R} + ${gap} * 2 - 6px);bottom:calc(${B} + 24px + ${gap} * 0.5);`);
  const top = ui.querySelector<HTMLElement>('#t-top')!;
  button(top, '❚❚', 'Escape'); button(top, 'ABC', 'KeyI'); button(top, 'VIEW', 'KeyV'); button(top, 'CHAT', 'Enter').classList.add('t-chat');
  const pow = ui.querySelector<HTMLElement>('#t-pow')!;
  for (let n = 1; n <= 6; n++) button(pow, String(n), 'Digit' + n);

  // walk stick
  const stick = ui.querySelector<HTMLElement>('#t-stick')!, knob = ui.querySelector<HTMLElement>('#t-knob')!;
  let sid = -1;
  const move = (e: PointerEvent) => {
    const r = stick.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, R0 = r.width / 2;
    let dx = (e.clientX - cx) / R0, dy = (e.clientY - cy) / R0; const m = Math.hypot(dx, dy);
    if (m > 1) { dx /= m; dy /= m; }
    knob.style.transform = `translate(${dx * R0 * 0.6}px,${dy * R0 * 0.6}px)`;
    const k = m < 0.15 ? 0 : 1;
    input.stickX = dx * k; input.stickY = dy * k;
  };
  stick.addEventListener('pointerdown', (e) => { e.preventDefault(); sid = e.pointerId; cap(stick, sid); move(e); });
  stick.addEventListener('pointermove', (e) => { if (e.pointerId === sid) move(e); });
  const end = (e: PointerEvent) => { if (e.pointerId !== sid) return; sid = -1; knob.style.transform = ''; input.stickX = input.stickY = 0; };
  stick.addEventListener('pointerup', end); stick.addEventListener('pointercancel', end);

  // look: drag a finger on the right half
  const look = ui.querySelector<HTMLElement>('#t-look')!;
  let lid = -1, lx = 0, ly = 0;
  look.addEventListener('pointerdown', (e) => { lid = e.pointerId; cap(look, lid); lx = e.clientX; ly = e.clientY; });
  look.addEventListener('pointermove', (e) => { if (e.pointerId !== lid) return; input.mouseDX += (e.clientX - lx) * 1.6; input.mouseDY += (e.clientY - ly) * 1.6; lx = e.clientX; ly = e.clientY; });
  const lend = (e: PointerEvent) => { if (e.pointerId === lid) lid = -1; };
  look.addEventListener('pointerup', lend); look.addEventListener('pointercancel', lend);
}
