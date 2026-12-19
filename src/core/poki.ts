/** Poki: the game portal. On Poki the game must load Poki's script, tell it when loading is done and when play starts or stops,
 *  and show an ad between moments of play (never during play). Off Poki everything here does nothing. */
declare global { interface Window { PokiSDK?: any } }

const SDK = 'https://game-cdn.poki.com/scripts/v2/poki-sdk.js';

export function onPoki(): boolean {
  try {
    const p = new URLSearchParams(location.search);
    if (p.get('poki') === '0') return false;
    return p.get('poki') === '1' || import.meta.env?.VITE_POKI === '1' || /(^|\.)poki(-gdn)?\.com$/.test(location.hostname);
  } catch { return false; }
}

let ready: Promise<boolean> | null = null;
let playing = false;
let sdkOk = false;
let loadedWanted = false;

/** Load and start the Poki script (once). Resolves false when it cannot load: the game just goes on without it. */
export function initPoki(): Promise<boolean> {
  if (!onPoki()) return Promise.resolve(false);
  if (ready) return ready;
  ready = new Promise<boolean>((resolve) => {
    const done = (ok: boolean) => resolve(ok);
    const s = document.createElement('script');
    s.src = SDK; s.async = true;
    s.onload = () => { try { window.PokiSDK.init().then(() => { sdkOk = true; if (loadedWanted) call('gameLoadingFinished'); if (playing) call('gameplayStart'); done(true); }).catch(() => done(false)); } catch { done(false); } };
    s.onerror = () => done(false);
    document.head.appendChild(s);
    window.setTimeout(() => done(false), 8000);
  });
  return ready;
}

const call = (fn: string, ...a: unknown[]) => { try { return window.PokiSDK?.[fn]?.(...a); } catch { return undefined; } };

export const pokiLoaded = () => { if (!onPoki()) return; loadedWanted = true; if (sdkOk) call('gameLoadingFinished'); };
export function pokiPlay(on: boolean) {
  if (!onPoki() || on === playing) return;
  playing = on;
  if (sdkOk) call(on ? 'gameplayStart' : 'gameplayStop');
}

/** An ad break at a calm moment (travelling to another land). The sound is off while it runs. */
export async function pokiBreak(mute: (m: boolean) => void): Promise<void> {
  if (!onPoki() || !sdkOk) return;
  const was = playing;
  if (was) pokiPlay(false);
  try {
    await window.PokiSDK.commercialBreak(() => mute(true));
  } catch { /* no ad: carry on */ }
  mute(false);
  if (was) pokiPlay(true);
}
