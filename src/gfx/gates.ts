import * as THREE from 'three';
import { mergeStatic } from './mergeStatic';
import { addCollider, removeColliders } from '../world/colliders';
import { heightAt } from '../world/terrain';
import { registerAnimation } from './anim';

const mats = new Map<number, THREE.MeshToonMaterial>();
const m = (c: number) => { let x = mats.get(c); if (!x) { x = new THREE.MeshToonMaterial({ color: c }); mats.set(c, x); } return x; };

export function signTexture(lines: [string, string, string], bg: string, border: string, ink: string, accent: string): THREE.CanvasTexture {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256;
  const g = cv.getContext('2d')!;
  g.fillStyle = bg; g.fillRect(0, 0, 512, 256);
  g.strokeStyle = border; g.lineWidth = 14; g.strokeRect(7, 7, 498, 242);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = ink; g.font = '900 62px "Lilita One", system-ui, sans-serif';
  g.fillText(lines[0], 256, 78); g.fillText(lines[1], 256, 150);
  g.fillStyle = accent; g.font = '900 34px "Lilita One", system-ui, sans-serif'; g.fillText(lines[2], 256, 218);
  return new THREE.CanvasTexture(cv);
}

export interface GateOptions {
  x: number; z: number;
  /** The way the front faces (radians round y; +z is the front). */
  yaw: number;
  /** A stone gate (true) or a castle gate with towers (false)? */
  closed?: [string, string, string];
  open: [string, string, string];
  tag: string;
}

/**
 * A big stone gate between two pillars. With `closed` it starts sealed by stone slabs (with a sign) and `setOpen(true)` opens it with a glow;
 * without it it is always open. The obstacles that block the way carry the `tag` and go away when it opens.
 */
export function buildGate(o: GateOptions): { group: THREE.Group; setOpen: (open: boolean) => void } {
  const stone = m(0x8b8176), stoneDk = m(0x6f6a60), wood = m(0x8a5a2b), gold = m(0xd9a82f);
  const g = new THREE.Group();
  for (const x of [-4.2, 4.2]) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(2.6, 10, 2.6), stone); pil.position.set(x, 5, 0); g.add(pil);
    for (let k = -1; k <= 1; k += 2) { const cren = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.9, 0.8), stoneDk); cren.position.set(x + k * 0.9, 10.45, 0); g.add(cren); }
    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.4, 2.0), x < 0 ? m(0xb02a2a) : m(0x2f4fb0)); flag.position.set(x, 11.8, 0); g.add(flag);
  }
  const top = new THREE.Mesh(new THREE.BoxGeometry(11.6, 1.6, 2.4), stone); top.position.set(0, 9, 0); g.add(top);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(11.7, 0.3, 2.5), gold); trim.position.set(0, 8.1, 0); g.add(trim);
  const slabs: THREE.Mesh[] = [];
  if (o.closed) for (let i = 0; i < 5; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(1.7, 7.6 - (i % 2) * 0.4, 1.2), i % 2 ? stoneDk : stone); s.position.set(-3.4 + i * 1.7, 3.8, 0); s.userData.keep = true; s.userData.part = 'slab'; g.add(s); slabs.push(s); }
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 2.6, 6), wood); post.position.set(0, 1.3, 4.5); g.add(post);
  const closedTex = o.closed ? signTexture(o.closed, '#c9985a', '#5e3b25', '#2b1d14', '#c23a2b') : null;
  const openTex = signTexture(o.open, '#f0e2c0', '#a2362b', '#2b1d14', '#a2362b');
  const boardMat = new THREE.MeshBasicMaterial({ map: closedTex ?? openTex });
  const board = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.1, 0.2), boardMat); board.position.set(0, 3.3, 4.6); board.userData.keep = true; board.userData.part = 'board'; g.add(board);
  const portal = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 8.6), new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false }));
  portal.position.set(0, 4.3, 0); portal.visible = !o.closed; portal.userData.keep = true; portal.userData.part = 'portal'; g.add(portal);
  g.position.set(o.x, heightAt(o.x, o.z), o.z); g.rotation.y = o.yaw;
  const merged = mergeStatic(g);
  merged.position.copy(g.position); merged.rotation.copy(g.rotation);
  const slabMeshes = merged.children.filter((c) => c.userData.part === 'slab') as THREE.Mesh[];
  const portalMesh = merged.children.find((c) => c.userData.part === 'portal') as THREE.Mesh;
  const boardMesh = merged.children.find((c) => c.userData.part === 'board') as THREE.Mesh;
  registerAnimation((tm) => { if (portalMesh?.visible) { (portalMesh.material as THREE.MeshBasicMaterial).opacity = 0.28 + Math.sin(tm * 2.4) * 0.1; portalMesh.scale.set(1 + Math.sin(tm * 1.7) * 0.03, 1 + Math.sin(tm * 2.1) * 0.03, 1); } });   // the open gate glows and breathes
  const fx = Math.cos(o.yaw), fz = -Math.sin(o.yaw);
  if (o.closed) [-5, -3, -1, 1, 3, 5].forEach((off) => addCollider(o.x + fx * off, o.z + fz * off, 1.4, o.tag));
  for (const off of [-4.2, 4.2]) addCollider(o.x + fx * off, o.z + fz * off, 1.5);
  addCollider(o.x + Math.sin(o.yaw) * 4.5, o.z + Math.cos(o.yaw) * 4.5, 0.5);
  let isOpen = !o.closed;
  const setOpen = (open: boolean) => {
    if (open === isOpen) return;
    isOpen = open;
    slabMeshes.forEach((s) => { s.visible = !open; });
    portalMesh.visible = open;
    (boardMesh.material as THREE.MeshBasicMaterial).map = open ? openTex : closedTex; (boardMesh.material as THREE.MeshBasicMaterial).needsUpdate = true;
    if (open) removeColliders(o.tag);
  };
  return { group: merged, setOpen };
}
