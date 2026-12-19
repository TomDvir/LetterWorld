import { heightAt } from '../world/terrain';
import { inCrown, overlaps, pushOut, pushOutCrowns } from '../world/colliders';

export const CAM_DISTANCE = 7.5;
export const CAM_MIN_PITCH = -0.2;
export const CAM_MAX_PITCH = 1.2;

export class CameraRig {
  yaw = 0;
  pitch = 0.35;
  /** How far back the camera sits (1 on foot; much more on a big ship) and how high it looks. */
  distMul = 1; lift = 0;
  /** First person: the camera sits in the letter's eyes. */
  first = false;

  look(dx: number, dy: number) {
    this.yaw -= dx * 0.0025;
    this.pitch = Math.min(CAM_MAX_PITCH, Math.max(this.first ? -1.2 : CAM_MIN_PITCH, this.pitch + dy * 0.0025));
  }

  /** First person: the eyes are at (hx, hy, hz) and it looks where the hero aims (up is negative pitch, like the mouse feels). */
  computeFirst(hx: number, hy: number, hz: number) {
    const cp = Math.cos(this.pitch), fx = -Math.sin(this.yaw) * cp, fz = -Math.cos(this.yaw) * cp;
    const ex = hx + fx * 0.25, ez = hz + fz * 0.25;
    return { pos: [ex, hy, ez] as const, target: [ex + fx * 10, hy - Math.sin(this.pitch) * 10, ez + fz * 10] as const };
  }

  /** Position of the camera and the point it looks at, for a hero at (hx, hy, hz). */
  compute(hx: number, hy: number, hz: number) {
    const tx = hx, ty = hy + 1.6 + this.lift, tz = hz;
    const cp = Math.cos(this.pitch);
    let cx = 0, cy = 0, cz = 0;
    // Try the usual distance first. If trees or rocks leave no clean spot, move the camera closer to the hero (never inside leaves).
    for (const k of [1, 0.75, 0.5, 0.3]) {
      const dist = CAM_DISTANCE * this.distMul * k;
      cx = tx + Math.sin(this.yaw) * cp * dist;
      cy = ty + Math.sin(this.pitch) * dist;
      cz = tz + Math.cos(this.yaw) * cp * dist;
      for (let i = 0; i < 3; i++) {
        [cx, cz] = pushOutCrowns(cx, cz, cy - heightAt(cx, cz), 1.6);   // not inside the leaves of a tree
        [cx, cz] = pushOut(cx, cz, 1.0);                           // never inside a tree trunk, hut or rock
      }
      if (!inCrown(cx, cz, cy - heightAt(cx, cz), 1.4) && !overlaps(cx, cz, 0.9)) break;
    }
    if (inCrown(cx, cz, cy - heightAt(cx, cz), 1.4)) cy = heightAt(cx, cz) + 0.5;   // standing under a tree: the camera goes below the leaves
    const minY = heightAt(cx, cz) + 0.4; // stay above the ground
    if (cy < minY) cy = minY;
    return { pos: [cx, cy, cz] as const, target: [tx, ty, tz] as const };
  }
}
