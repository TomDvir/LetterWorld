import * as THREE from 'three';

export type WeatherKind = 'rain' | 'dust' | 'none';
/** Which weather each land gets now and then: rain over the green lands, dusty wind in the Wild West, sunshine all the time in Rome. */
export const LAND_WEATHER: Record<string, WeatherKind> = { A: 'rain', B: 'rain', C: 'none', D: 'rain', E: 'rain', F: 'dust', Z: 'rain' };

/**
 * Weather that comes and goes: streaks of rain or blowing dust around the camera (one draw call).
 * Each land has its own rhythm. `force` (for tests) makes it happen now.
 */
export class Weather {
  readonly lines: THREE.LineSegments;
  private pos: Float32Array;
  private seeds: Float32Array;
  private mat = new THREE.LineBasicMaterial({ transparent: true, depthWrite: false, fog: false });
  /** 0 = clear, 1 = full weather. */
  intensity = 0;
  kind: WeatherKind = 'none';
  force: number | null = null;
  private static N = 1400;
  /** Lightning: 1 right at a flash, fading to 0. `thunder` becomes true a moment after (the game plays the rumble). */
  flash = 0; thunder = false; private nextBolt = 6; private thunderAt = -1;

  constructor(scene: THREE.Scene) {
    const n = Weather.N;
    this.pos = new Float32Array(n * 6);
    this.seeds = new Float32Array(n * 3);
    for (let i = 0; i < n * 3; i++) this.seeds[i] = Math.random();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    this.lines = new THREE.LineSegments(g, this.mat);
    this.lines.frustumCulled = false; this.lines.visible = false; this.lines.renderOrder = 20;
    scene.add(this.lines);
  }

  /** How much weather this land has at time t (seconds): a gentle wave, with a different rhythm per land. */
  static target(land: string, t: number): number {
    if (LAND_WEATHER[land] === 'none' || !LAND_WEATHER[land]) return 0;
    const phase = land.charCodeAt(0) * 37;
    const x = ((t + phase) % 170) / 170;                 // one weather in every 170 seconds
    return x < 0.3 ? Math.sin((x / 0.3) * Math.PI) ** 0.5 : 0;   // lasts about 50 seconds, fades in and out
  }

  update(dt: number, t: number, cam: THREE.Vector3, land: string) {
    const want = this.force !== null ? this.force : Weather.target(land, t);
    this.kind = this.force !== null && LAND_WEATHER[land] === 'none' ? 'rain' : (LAND_WEATHER[land] ?? 'none');
    this.intensity += (want - this.intensity) * Math.min(1, dt * 1.5);
    this.flash = Math.max(0, this.flash - dt * 3.5);
    if (this.kind === 'rain' && this.intensity > 0.7) {
      if (t >= this.nextBolt) { this.flash = 1; this.thunderAt = t + 0.5 + Math.random() * 1.2; this.nextBolt = t + 5 + Math.random() * 12; }
    } else this.nextBolt = Math.max(this.nextBolt, t + 4);
    if (this.thunderAt > 0 && t >= this.thunderAt) { this.thunder = true; this.thunderAt = -1; }
    const on = this.intensity > 0.03 && this.kind !== 'none';
    this.lines.visible = on;
    if (!on) return;
    const dust = this.kind === 'dust';
    this.mat.color.set(dust ? 0xd8b98a : 0xcfe0f5);
    this.mat.opacity = (dust ? 0.5 : 0.85) * Math.min(1, this.intensity * 1.4);
    const n = Math.floor(Weather.N * Math.min(1, this.intensity)), W = 44, H = 26;
    this.lines.geometry.setDrawRange(0, n * 2);
    const fall = dust ? 0 : 26, wind = dust ? 22 : 4, len = dust ? 1.6 : 1.5;
    for (let i = 0; i < n; i++) {
      const sx = this.seeds[i * 3], sy = this.seeds[i * 3 + 1], sz = this.seeds[i * 3 + 2];
      const cyc = (sy + t * (fall ? fall / H : 0.2 + sx * 0.15) * (0.8 + sz * 0.4)) % 1;
      let x = ((sx * W + t * wind * 0.5 * (0.7 + sz * 0.6)) % W + W) % W - W / 2;
      const z = (sz * W) - W / 2;
      const y = dust ? sy * 6 + 0.3 : H * (1 - cyc);
      if (dust) x = ((sx * W * 2 + t * wind * (0.6 + sz)) % (W * 2)) - W;
      const b = i * 6;
      this.pos[b] = cam.x + x; this.pos[b + 1] = (dust ? cam.y - 1.5 : cam.y - 8) + y; this.pos[b + 2] = cam.z + z;
      this.pos[b + 3] = this.pos[b] + wind * 0.04 * len; this.pos[b + 4] = this.pos[b + 1] - (dust ? 0 : len); this.pos[b + 5] = this.pos[b + 2];
    }
    this.lines.geometry.getAttribute('position').needsUpdate = true;
  }
}
