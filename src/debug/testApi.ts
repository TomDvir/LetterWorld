import type { Game } from '../game';

/** window.__lw: lets automatic tests look at and steer the game. */
export function installTestApi(game: Game, extra: Record<string, unknown> = {}) {
  (window as any).__lw = {
    ready: true,
    state: () => game.state(),
    teleport: (x: number, z: number) => { game.hero.teleport(x, z); game.syncVisuals(); },
    advance: (s: number) => game.advance(s),
    giveLetter: (l: string) => game.giveLetter(l),
    equip: (slot: any, l: string) => game.equip(slot, l),
    unequip: (slot: any) => game.unequip(slot),
    spawnDummy: (x: number, z: number) => game.spawnDummy(x, z),
    useAbility: (slot: any) => game.abilities.use(slot),
    useKey: (n: number) => game.abilities.useKey(n),
    damageHero: (n: number) => game.hero.takeDamage(n),
    setCamera: (yaw: number, pitch: number) => { game.rig.yaw = yaw; game.rig.pitch = pitch; game.syncVisuals(); },
    setKey: (code: string, down: boolean) => game.input.setKey(code, down),
    fps: () => game.fpsValue,
    ...extra,
  };
}
