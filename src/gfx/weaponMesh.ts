import * as THREE from 'three';
import type { WeaponId } from '../combat/weapons';

const wood = () => new THREE.MeshToonMaterial({ color: 0x9c6b3a });
const stone = () => new THREE.MeshToonMaterial({ color: 0x9aa3b5 });

/** Weapon models point along +y so one swing animation fits all. */
export function buildWeapon(id: WeaponId): THREE.Group {
  const g = new THREE.Group();
  const stick = (len: number, r = 0.07) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.2, len, 8), wood()); m.position.y = len / 2; return m; };
  if (id === 'club' || id === 'club_plus') {
    const len = id === 'club' ? 1.1 : 1.3;
    g.add(stick(len, 0.07));
    const head = new THREE.Mesh(new THREE.SphereGeometry(id === 'club' ? 0.2 : 0.26, 10, 8), wood());
    head.position.y = len; head.scale.y = 1.3; g.add(head);
    if (id === 'club_plus') [0.1, 0.22].forEach((a) => { const s = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.12, 6), stone()); s.position.set(0.24, len + a - 0.1, 0); s.rotation.z = -Math.PI / 2; g.add(s); });
  } else if (id === 'spear') {
    g.add(stick(2.2, 0.05));
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.45, 6), stone()); tip.position.y = 2.4; g.add(tip);
  } else if (id === 'axe') {
    g.add(stick(1.2, 0.06));
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.4, 0.12), stone()); head.position.set(0.25, 1.1, 0); g.add(head);
  } else if (id === 'sling') {
    const cord = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.025, 6, 16), new THREE.MeshToonMaterial({ color: 0xd9b27a }));
    cord.position.y = 0.5; g.add(cord);
    const pouch = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), stone()); pouch.position.y = 0.25; g.add(pouch);
    g.add(stick(0.25, 0.04));
  }
  return g;
}
