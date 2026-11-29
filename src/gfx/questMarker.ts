import * as THREE from 'three';
import { heightAt } from '../world/terrain';

/** A tall yellow beam with a bouncing arrow over the place the quest wants you to go. */
export class QuestMarker {
  group = new THREE.Group();
  private arrow: THREE.Mesh;

  constructor() {
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 60, 12, 1, true).translate(0, 30, 0), new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    this.arrow = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.8, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: 0xffd23a, fog: false }));
    this.group.add(beam, this.arrow);
    this.group.visible = false;
  }

  setTarget(t: { x: number; z: number } | null) {
    this.group.visible = !!t;
    if (t) this.group.position.set(t.x, heightAt(t.x, t.z), t.z);
  }

  update(time: number, heroX: number, heroZ: number) {
    if (!this.group.visible) return;
    const d = Math.hypot(this.group.position.x - heroX, this.group.position.z - heroZ);
    this.arrow.position.y = 7 + Math.sin(time * 3) * 0.5;
    this.arrow.rotation.y = time * 2;
    this.group.visible = d > 4; // gone once you are there
  }
}
