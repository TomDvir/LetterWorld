import type * as THREE from 'three';
import { weaponInfo, type WeaponId } from '../combat/weapons';

/**
 * How each weapon is held and how it moves when you use it. Weapon models point along +y; the pivot sits at the hero's right hand.
 *  swing  : swords, clubs, axes: raised, then an arc over the front
 *  thrust : spears and batons: held pointing forward, jabbed ahead
 *  bow    : held upright in front, pulled back when it shoots
 *  throw  : the javelin: held forward and thrown with a flick
 *  sling  : whirled round
 *  gun    : barrel forward, kicks back when it fires
 *  whip   : swept sideways
 */
export type HoldStyle = 'swing' | 'thrust' | 'bow' | 'throw' | 'sling' | 'gun' | 'whip';
export const HOLD_STYLE: Partial<Record<WeaponId, HoldStyle>> = {
  club: 'swing', club_plus: 'swing', axe: 'swing', gladius: 'swing', bronze_sword: 'swing', bull_axe: 'swing', longsword: 'swing', mace: 'swing', dragon_blade: 'swing', cutlass: 'swing', golden_cutlass: 'swing', harpoon: 'thrust', musket: 'gun', revolver: 'gun', laser_pistol: 'gun', plasma_rifle: 'gun', ray_gun: 'gun', star_blade: 'swing', rifle: 'gun', bowie_knife: 'swing', fire_club: 'swing', scythe: 'swing', halberd: 'swing', laser_sword: 'swing', trident: 'thrust',
  spear: 'thrust', bronze_spear: 'thrust', tusk_spear: 'thrust', taser: 'thrust', stun_baton: 'thrust',
  bow: 'bow', hunting_bow: 'bow', crossbow: 'bow', pilum: 'throw', sling: 'sling', pistol: 'gun', minigun: 'gun', whip: 'whip',
};
export const HAND = { x: -0.8, y: 1.2, z: 0.4 };
/** Where the arm leaves the body (the right shoulder). */
export const SHOULDER = { x: -0.4, y: 1.05, z: 0.1 };

/** Put the weapon in the hand. `p` goes from 0 to 1 during a swing (or null when idle); `time` makes it sway a little. */
export function poseWeapon(pivot: THREE.Group, id: WeaponId, p: number | null, time: number) {
  const style = HOLD_STYLE[id] ?? HOLD_STYLE[weaponInfo(id).base as WeaponId] ?? 'swing';
  const sway = Math.sin(time * 2.1) * 0.03;
  let x = HAND.x, y = HAND.y, z = HAND.z, rx = 0.35, ry = 0, rz = sway;
  const k = p === null ? 0 : Math.sin(p * Math.PI);                  // 0 -> 1 -> 0 over the move
  switch (style) {
    case 'swing': rx = p === null ? 0.35 : -1.0 + p * 2.6; break;
    case 'thrust': rx = 1.05 + (p === null ? 0 : 0.25 * k); z = HAND.z + 0.25 + (p === null ? 0 : 1.5 * k); y = HAND.y - 0.1; break;
    case 'bow': rx = 0.1; z = HAND.z + 0.45 - (p === null ? 0 : 0.35 * k); x = HAND.x + 0.15; rz = sway + (p === null ? 0 : 0.1 * k); break;
    case 'throw': rx = p === null ? 1.0 : 0.6 + p * 0.9; z = HAND.z + 0.2 + (p === null ? 0 : 0.7 * k); break;
    case 'sling': rx = 0.5; ry = p === null ? time * 1.2 : p * Math.PI * 4; z = HAND.z + 0.2; break;
    case 'gun': rx = 1.45 + (p === null ? 0 : -0.45 * (1 - p)); z = HAND.z + 0.3 - (p === null ? 0 : 0.28 * (1 - p)); y = HAND.y - 0.15; x = HAND.x + 0.2; rz = sway + (id === 'minigun' && p !== null ? Math.sin(time * 90) * 0.06 : 0); break;
    case 'whip': rx = 1.1; ry = p === null ? 0 : -0.9 + p * 2.1; z = HAND.z + 0.15; break;
  }
  pivot.position.set(x, y, z);
  pivot.rotation.set(rx, ry, rz);
  pivot.scale.setScalar(style === 'gun' ? 1.5 : id === 'taser' || id === 'stun_baton' ? 1.25 : 1);   // small things are made bigger so they can be seen
}
