import { heightAt } from '../world/terrain';
import { pushOut } from '../world/colliders';

export const CAM_DISTANCE = 7.5;
export const CAM_MIN_PITCH = -0.2;
export const CAM_MAX_PITCH = 1.2;

export class CameraRig {
  yaw = 0;
  pitch = 0.35;

  look(dx: number, dy: number) {
    this.yaw -= dx * 0.0025;
    this.pitch = Math.min(CAM_MAX_PITCH, Math.max(CAM_MIN_PITCH, this.pitch + dy * 0.0025));
  }

  /** Position of the camera and the point it looks at, for a hero at (hx, hy, hz). */
  compute(hx: number, hy: number, hz: number) {
    const tx = hx, ty = hy + 1.6, tz = hz;
    const cp = Math.cos(this.pitch);
    let cx = tx + Math.sin(this.yaw) * cp * CAM_DISTANCE;
    let cy = ty + Math.sin(this.pitch) * CAM_DISTANCE;
    let cz = tz + Math.cos(this.yaw) * cp * CAM_DISTANCE;
    [cx, cz] = pushOut(cx, cz, 1.0); // never inside a tree trunk, hut or rock
    const minY = heightAt(cx, cz) + 0.4; // stay above the ground
    if (cy < minY) cy = minY;
    return { pos: [cx, cy, cz] as const, target: [tx, ty, tz] as const };
  }
}
