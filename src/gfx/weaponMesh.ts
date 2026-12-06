import * as THREE from 'three';
import { weaponInfo, type WeaponId } from '../combat/weapons';

const wood = () => new THREE.MeshToonMaterial({ color: 0x9c6b3a });
const stone = () => new THREE.MeshToonMaterial({ color: 0x9aa3b5 });

/** Weapon models point along +y so one swing animation fits all. */
export function buildWeapon(id: WeaponId): THREE.Group {
  const info = weaponInfo(id);
  if (info.base) {                                       // a special weapon: a normal one with a glowing gem and a glowing ring
    const base = buildWeapon(info.base as WeaponId);
    const box = new THREE.Box3().setFromObject(base);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), new THREE.MeshBasicMaterial({ color: info.gem ?? 0xffffff })); gem.position.set(0, box.max.y + 0.3, 0); gem.scale.y = 1.4; base.add(gem);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.04, 6, 14).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: info.gem ?? 0xffffff })); ring.position.set(0, 0.55, 0); base.add(ring);
    return base;
  }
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
  } else if (id === 'gladius') {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.1, 0.05), new THREE.MeshToonMaterial({ color: 0xcfd5e2 })); blade.position.y = 0.95; g.add(blade);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.25, 4), new THREE.MeshToonMaterial({ color: 0xcfd5e2 })); tip.position.y = 1.62; g.add(tip);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.1, 0.12), new THREE.MeshToonMaterial({ color: 0xe2b23a })); guard.position.y = 0.38; g.add(guard);
    g.add(stick(0.4, 0.06));
  } else if (id === 'pilum') {
    g.add(stick(2.2, 0.045));
    const iron = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 6), new THREE.MeshToonMaterial({ color: 0x8a909c })); iron.position.y = 2.5; g.add(iron);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.35, 4), new THREE.MeshToonMaterial({ color: 0x8a909c })); tip.position.y = 3.1; g.add(tip);
  } else if (id === 'bow') {
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.05, 6, 16, Math.PI).rotateZ(-Math.PI / 2), wood()); arc.position.y = 0.8; g.add(arc);
    const str = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.6, 4), new THREE.MeshToonMaterial({ color: 0xeeeeee })); str.position.y = 0.8; g.add(str);
  } else if (id === 'sling') {
    const cord = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.025, 6, 16), new THREE.MeshToonMaterial({ color: 0xd9b27a }));
    cord.position.y = 0.5; g.add(cord);
    const pouch = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), stone()); pouch.position.y = 0.25; g.add(pouch);
    g.add(stick(0.25, 0.04));
  } else if (id === 'bronze_sword') {
    const bz = new THREE.MeshToonMaterial({ color: 0xd9992f });
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.2, 0.05), bz); blade.position.y = 1.0; g.add(blade);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.3, 4), bz); tip.position.y = 1.75; g.add(tip);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.12, 0.14), new THREE.MeshToonMaterial({ color: 0x8a5a2b })); guard.position.y = 0.4; g.add(guard);
    g.add(stick(0.4, 0.06));
  } else if (id === 'bronze_spear') {
    g.add(stick(2.4, 0.05));
    const bz = new THREE.MeshToonMaterial({ color: 0xd9992f });
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.6, 5), bz); tip.position.y = 2.7; g.add(tip);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.15, 6), bz); ring.position.y = 2.35; g.add(ring);
  } else if (id === 'hunting_bow') {
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.06, 6, 16, Math.PI).rotateZ(-Math.PI / 2), new THREE.MeshToonMaterial({ color: 0x7a4a22 })); arc.position.y = 0.8; g.add(arc);
    const str = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.8, 4), new THREE.MeshToonMaterial({ color: 0xeeeeee })); str.position.y = 0.8; g.add(str);
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.35, 6), new THREE.MeshToonMaterial({ color: 0xd9992f })); grip.position.set(0.9, 0.8, 0); g.add(grip);
  } else if (id === 'longsword' || id === 'dragon_blade') {
    const dr = id === 'dragon_blade';
    const steel = new THREE.MeshToonMaterial({ color: dr ? 0xff7a3a : 0xdfe5f0 });
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.5, 0.05), steel); blade.position.y = 1.15; g.add(blade);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.3, 4), steel); tip.position.y = 2.05; g.add(tip);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.12, 0.14), new THREE.MeshToonMaterial({ color: dr ? 0x7a1f1f : 0x3a4a8a })); guard.position.y = 0.4; g.add(guard);
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshToonMaterial({ color: 0xe2b23a })); pom.position.y = -0.02; g.add(pom);
    g.add(stick(0.4, 0.06));
  } else if (id === 'mace') {
    g.add(stick(1.3, 0.07));
    const iron = new THREE.MeshToonMaterial({ color: 0x59616d });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), iron); head.position.y = 1.4; g.add(head);
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; const sp = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.2, 5), iron); sp.position.set(Math.cos(a) * 0.3, 1.4, Math.sin(a) * 0.3); sp.rotation.z = -Math.cos(a) * Math.PI / 2; sp.rotation.x = Math.sin(a) * Math.PI / 2; g.add(sp); }
  } else if (id === 'crossbow') {
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.05, 6, 14, Math.PI).rotateZ(-Math.PI / 2), new THREE.MeshToonMaterial({ color: 0x3a3a46 })); arc.position.y = 0.8; g.add(arc);
    const str = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.2, 4), new THREE.MeshToonMaterial({ color: 0xeeeeee })); str.position.y = 0.8; g.add(str);
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.9, 0.12), wood()); stock.position.set(0.1, 0.5, 0); g.add(stock);
  } else if (id === 'cutlass' || id === 'golden_cutlass') {
    const gd = id === 'golden_cutlass';
    const steel = new THREE.MeshToonMaterial({ color: gd ? 0xf2c230 : 0xdfe5f0 });
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.3, 0.05), steel); blade.position.set(0.04, 1.05, 0); blade.rotation.z = -0.08; g.add(blade);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.3, 4), steel); tip.position.set(0.15, 1.8, 0); tip.rotation.z = -0.35; g.add(tip);
    const guard = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.04, 6, 14, Math.PI).rotateZ(Math.PI), new THREE.MeshToonMaterial({ color: 0xe2b23a })); guard.position.y = 0.4; g.add(guard);
    g.add(stick(0.4, 0.06));
  } else if (id === 'harpoon') {
    g.add(stick(2.5, 0.05));
    const iron = new THREE.MeshToonMaterial({ color: 0x8a909c });
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.6, 5), iron); tip.position.y = 2.8; g.add(tip);
    [-1, 1].forEach((k) => { const b = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.35, 4), iron); b.position.set(k * 0.14, 2.55, 0); b.rotation.z = k * 2.5; g.add(b); });
    const rope = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 5, 12), new THREE.MeshToonMaterial({ color: 0xc9a46a })); rope.position.y = 1.2; rope.rotation.x = Math.PI / 2; g.add(rope);
  } else if (id === 'musket') {
    const metal = new THREE.MeshToonMaterial({ color: 0x3a4250 });
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.7, 8), metal); barrel.position.y = 1.2; g.add(barrel);
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.9, 0.2), wood()); stock.position.y = 0.35; g.add(stock);
    const lock = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, 0.22), new THREE.MeshToonMaterial({ color: 0xe2b23a })); lock.position.y = 0.75; g.add(lock);
  } else if (id === 'fire_club') {
    g.add(stick(1.3, 0.07));
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), wood()); head.position.y = 1.3; head.scale.y = 1.3; g.add(head);
    const fl = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.6, 7), new THREE.MeshBasicMaterial({ color: 0xff8a2e })); fl.position.y = 1.85; g.add(fl);
    const fl2 = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.4, 7), new THREE.MeshBasicMaterial({ color: 0xffd23a })); fl2.position.y = 1.9; g.add(fl2);
  } else if (id === 'scythe') {
    g.add(stick(2.0, 0.05));
    const steel = new THREE.MeshToonMaterial({ color: 0xdfe5f0 });
    const blade = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.05, 5, 14, Math.PI * 0.9).rotateZ(Math.PI * 0.55), steel); blade.position.set(0.1, 2.1, 0); g.add(blade);
  } else if (id === 'trident') {
    g.add(stick(2.3, 0.05));
    const gold = new THREE.MeshToonMaterial({ color: 0xe2b23a });
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.08, 0.08), gold); bar.position.y = 2.35; g.add(bar);
    [-0.28, 0, 0.28].forEach((x) => { const p = new THREE.Mesh(new THREE.ConeGeometry(0.07, x === 0 ? 0.7 : 0.5, 5), gold); p.position.set(x, x === 0 ? 2.75 : 2.65, 0); g.add(p); });
  } else if (id === 'halberd') {
    g.add(stick(2.3, 0.05));
    const steel = new THREE.MeshToonMaterial({ color: 0xcfd5e2 });
    const axe = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.5, 0.08), steel); axe.position.set(0.3, 2.0, 0); g.add(axe);
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.7, 5), steel); spike.position.y = 2.7; g.add(spike);
    const hook = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.4, 5), steel); hook.position.set(-0.2, 2.0, 0); hook.rotation.z = 1.4; g.add(hook);
  } else if (id === 'laser_sword') {
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.5, 8), new THREE.MeshToonMaterial({ color: 0x2e3744 })); hilt.position.y = 0.25; g.add(hilt);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.7, 8), new THREE.MeshBasicMaterial({ color: 0x4fe0ff })); beam.position.y = 1.35; g.add(beam);
    const glow = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 1.7, 8), new THREE.MeshBasicMaterial({ color: 0x4fe0ff, transparent: true, opacity: 0.3 })); glow.position.y = 1.35; g.add(glow);
  } else if (id === 'revolver') {
    const metal = new THREE.MeshToonMaterial({ color: 0x59616d });
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.5, 0.2), wood()); grip.position.y = 0.25; g.add(grip);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 8), metal); barrel.position.y = 0.95; g.add(barrel);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.3, 8), metal); drum.position.y = 0.55; g.add(drum);
  } else if (id === 'rifle') {
    const metal = new THREE.MeshToonMaterial({ color: 0x3a4250 });
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 1.9, 8), metal); barrel.position.y = 1.2; g.add(barrel);
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.0, 0.2), wood()); stock.position.y = 0.3; g.add(stock);
    const lever = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.03, 5, 10), metal); lever.position.y = 0.7; g.add(lever);
  } else if (id === 'bowie_knife') {
    const steel = new THREE.MeshToonMaterial({ color: 0xdfe5f0 });
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.9, 0.05), steel); blade.position.y = 0.85; g.add(blade);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.25, 4), steel); tip.position.y = 1.43; g.add(tip);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.09, 0.12), new THREE.MeshToonMaterial({ color: 0xb08a40 })); guard.position.y = 0.38; g.add(guard);
    g.add(stick(0.4, 0.06));
  } else if (id === 'flintlock' || id === 'carbine') {
    const long = id === 'carbine';
    const metal = new THREE.MeshToonMaterial({ color: 0x59616d }), brass = new THREE.MeshToonMaterial({ color: 0xc9a040 });
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.16, long ? 0.9 : 0.5, 0.2), wood()); grip.position.y = long ? 0.45 : 0.25; g.add(grip);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, long ? 1.6 : 0.8, 8), metal); barrel.position.y = long ? 1.4 : 0.85; g.add(barrel);
    const hammer = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.08), brass); hammer.position.set(0, long ? 0.95 : 0.58, -0.1); hammer.rotation.x = 0.5; g.add(hammer);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.08, 8), brass); cap.position.y = long ? 2.2 : 1.27; g.add(cap);
  } else if (id === 'saber') {
    const steel = new THREE.MeshToonMaterial({ color: 0xdfe5f0 });
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.5, 0.04), steel); blade.position.set(0, 1.15, 0); blade.rotation.z = -0.08; g.add(blade);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.3, 4), steel); tip.position.set(-0.12, 1.98, 0); tip.rotation.z = 0.25; g.add(tip);
    const guard = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.03, 5, 12, Math.PI), new THREE.MeshToonMaterial({ color: 0xc9a040 })); guard.position.y = 0.4; g.add(guard);
    g.add(stick(0.4, 0.06));
  } else if (id === 'tusk_spear') {
    g.add(stick(2.4, 0.05));
    const t = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.3, 7), new THREE.MeshToonMaterial({ color: 0xfff3d6 })); t.position.y = 3.0; g.add(t);
    const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.3, 6), new THREE.MeshToonMaterial({ color: 0x8a5a3b })); wrap.position.y = 2.4; g.add(wrap);
  } else if (id === 'bull_axe') {
    g.add(stick(1.3, 0.06));
    const gold = new THREE.MeshToonMaterial({ color: 0xe2b23a });
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.45, 0.12), gold); head.position.set(0.28, 1.2, 0); g.add(head);
    [-1, 1].forEach((k) => { const h = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.5, 6), new THREE.MeshToonMaterial({ color: 0xfff3d6 })); h.position.set(0.05 + k * 0.2, 1.55, 0); h.rotation.z = -k * 0.7; g.add(h); });
  } else if (id === 'whip') {
    g.add(stick(0.6, 0.05));
    const cord = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.035, 6, 20, Math.PI * 1.4), new THREE.MeshToonMaterial({ color: 0x5a3a22 })); cord.position.set(0.3, 1.1, 0); g.add(cord);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 5), new THREE.MeshToonMaterial({ color: 0xe2b23a })); tip.position.set(0.8, 0.9, 0); g.add(tip);
  } else if (id === 'stun_baton') {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.3, 8), new THREE.MeshToonMaterial({ color: 0x2e3744 })); body.position.y = 0.9; g.add(body);
    const tipg = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.35, 8), new THREE.MeshBasicMaterial({ color: 0x4fe0ff })); tipg.position.y = 1.7; g.add(tipg);
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.4, 8), new THREE.MeshToonMaterial({ color: 0xffd23a })); grip.position.y = 0.3; g.add(grip);
  } else if (id === 'pistol' || id === 'minigun' || id === 'taser') {
    const metal = new THREE.MeshToonMaterial({ color: 0x3a4250 }), light = new THREE.MeshToonMaterial({ color: id === 'taser' ? 0xffd23a : 0x2fb4ff });
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.5, 0.2), metal); grip.position.y = 0.25; g.add(grip);
    if (id === 'pistol') {
      const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.7, 0.2), metal); barrel.position.set(0, 0.75, 0); g.add(barrel);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.22), light); stripe.position.y = 0.95; g.add(stripe);
    } else if (id === 'taser') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.6, 0.22), new THREE.MeshToonMaterial({ color: 0xffd23a })); body.position.y = 0.75; g.add(body);
      for (const s of [-1, 1]) { const prong = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.35, 5), metal); prong.position.set(s * 0.08, 1.2, 0); g.add(prong); }
      const spark = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 5), light); spark.position.y = 1.4; g.add(spark);
    } else {
      for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.1, 8), metal); b.position.set(Math.cos(k * 2.1) * 0.1, 1.0, Math.sin(k * 2.1) * 0.1); g.add(b); }
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.3, 10), light); drum.position.y = 0.55; g.add(drum);
    }
  }
  return g;
}
