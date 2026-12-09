import * as THREE from 'three';
import { TANK_OPTIONS, type TankLook } from '../hero/rides';

const cache = new Map<number, THREE.MeshToonMaterial>();
const mat = (c: number) => { let m = cache.get(c); if (!m) { m = new THREE.MeshToonMaterial({ color: c }); cache.set(c, m); } return m; };
const box = (w: number, h: number, d: number, c: number, x: number, y: number, z: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c)); m.position.set(x, y, z); return m; };
const cyl = (r: number, len: number, c: number, x: number, y: number, z: number) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), mat(c)); m.rotation.z = Math.PI / 2; m.position.set(x, y, z); return m; };

/**
 * Your tank: two caterpillar tracks, a hull, a turret with a gun and a hatch for the hero. Faces +z, wheels touch y = 0.
 * `roll(t, speed)` turns the wheels and shakes the gun a little; `userData.hatchY` is where the hero's body goes.
 */
export function buildTank(look: TankLook): THREE.Group & { roll: (t: number, speed: number) => void } {
  const g = new THREE.Group() as THREE.Group & { roll: (t: number, speed: number) => void };
  const paint = TANK_OPTIONS.paint[look.paint]?.color ?? 0x5a6b3a;
  const dark = new THREE.Color(paint).multiplyScalar(0.7).getHex();
  const track = TANK_OPTIONS.tracks[look.tracks]?.color ?? 0x1c1c20;
  const wheels: THREE.Mesh[] = [];
  for (const sx of [1, -1]) {
    g.add(box(0.9, 1.0, 5.0, track, 1.45 * sx, 0.7, 0));
    for (let i = 0; i < 5; i++) { const w = cyl(0.42, 0.95, 0x55585e, 1.45 * sx, 0.55, -2 + i); g.add(w); wheels.push(w); const hub = cyl(0.18, 1.05, 0xb0b4ba, 1.45 * sx, 0.55, -2 + i); g.add(hub); wheels.push(hub); }
    g.add(box(1.0, 0.18, 5.4, dark, 1.45 * sx, 1.28, 0));            // mudguard
  }
  g.add(box(2.4, 0.9, 4.6, paint, 0, 1.35, 0), box(2.0, 0.35, 1.4, dark, 0, 1.9, 1.9), box(1.9, 0.5, 1.2, dark, 0, 1.2, -2.55));
  const st = look.stripe;
  if (st === 1 || st === 2 || st === 3) g.add(box(0.4, 0.06, 4.0, TANK_OPTIONS.stripe[st].color, 0, 1.82, -0.1));
  if (st === 4) for (let i = 0; i < 8; i++) g.add(box(0.4, 0.06, 0.5, i % 2 ? 0xf4f4f4 : 0x202020, 0, 1.82, -1.8 + i * 0.5));
  const turret = new THREE.Group(); turret.position.set(0, 2.2, -0.2);
  turret.add(box(1.9, 0.8, 2.0, paint, 0, 0, 0), box(1.6, 0.25, 1.7, dark, 0, 0.5, 0), box(0.5, 0.2, 0.5, 0x2a2c30, -0.5, 0.65, -0.3));
  const gun = look.gun, gc = TANK_OPTIONS.gun[gun]?.color ?? 0x3a3d44;
  const barrel = (x: number, len: number, w: number) => { const b = box(w, w, len, gc, x, 0.1, 1.0 + len / 2); turret.add(b, box(w * 1.5, w * 1.5, 0.25, 0x2a2c30, x, 0.1, 1.0 + len)); };
  if (gun === 1) barrel(0, 3.8, 0.28); else if (gun === 2) barrel(0, 2.0, 0.55); else if (gun === 3) { barrel(-0.5, 2.6, 0.22); barrel(0.5, 2.6, 0.22); } else barrel(0, 2.6, 0.3);
  const fl = look.flag;
  if (fl !== 4) { turret.add(box(0.06, 1.3, 0.06, 0x888888, 0.75, 1.15, -0.8)); const c = TANK_OPTIONS.flag[fl].color; turret.add(box(0.05, 0.4, 0.7, c, 0.75, 1.65, -1.2)); if (fl === 3) turret.add(box(0.05, 0.15, 0.7, 0xffe45a, 0.75, 1.5, -1.2), box(0.05, 0.15, 0.7, 0x66ccff, 0.75, 1.35, -1.2)); }
  g.add(turret);
  g.userData.hatchY = 3.0; g.userData.turret = turret;
  g.roll = (t, speed) => {
    for (const w of wheels) w.rotation.x = t * 6 * Math.min(1, speed);
    g.position.y += 0;                                          // the game sets the position
    turret.rotation.z = Math.sin(t * 14) * 0.008 * Math.min(1, speed);
  };
  return g;
}
