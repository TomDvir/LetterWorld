import * as THREE from 'three';

export type WeatherKind = 'rain' | 'storm' | 'snow' | 'ash' | 'fog' | 'dust' | 'sandstorm' | 'none';
/** Which weather each land gets now and then: rain over the green lands, dusty wind in the Wild West, sunshine all the time in Rome. */
export const LAND_WEATHER: Record<string, WeatherKind> = { A: 'rain', B: 'rain', C: 'none', D: 'rain', E: 'rain', F: 'dust', Z: 'rain' };
/** What can happen in each land. Every episode picks one of these, so the weather is often different. */
export const LAND_EPISODES: Record<string, WeatherKind[]> = {
  A: ['rain', 'storm', 'ash', 'fog', 'none'],
  B: ['rain', 'fog', 'storm', 'snow', 'none'],
  C: ['none', 'rain', 'none', 'fog', 'none'],
  D: ['rain', 'snow', 'fog', 'storm', 'none'],
  E: ['rain', 'storm', 'fog', 'none', 'rain'],
  F: ['dust', 'sandstorm', 'none', 'dust', 'rain'],
  Z: ['rain', 'fog', 'snow', 'storm', 'none'],
};
/** How each kind looks: colour and look of the streaks, fall speed, sideways wind, length, how many, and the dark layer over the picture. */
const LOOK: Record<WeatherKind, { color: number; fall: number; wind: number; len: number; n: number; opacity: number; dark: number; tint: number; lightning: boolean }> = {
  rain: { color: 0xcfe0f5, fall: 26, wind: 4, len: 1.5, n: 1.0, opacity: 0.85, dark: 0.28, tint: 0x1c2433, lightning: false },
  storm: { color: 0xdbe8fa, fall: 36, wind: 14, len: 2.0, n: 1.0, opacity: 0.9, dark: 0.45, tint: 0x10141f, lightning: true },
  snow: { color: 0xffffff, fall: 3.2, wind: 3, len: 0.45, n: 1.0, opacity: 1, dark: 0.1, tint: 0xdfe8f5, lightning: false },
  ash: { color: 0x4a4540, fall: 2.6, wind: 4, len: 0.25, n: 0.8, opacity: 0.9, dark: 0.2, tint: 0x3a2a24, lightning: false },
  fog: { color: 0xffffff, fall: 0, wind: 0, len: 0, n: 0, opacity: 0, dark: 0.36, tint: 0xdfe5ea, lightning: false },
  dust: { color: 0xd8b98a, fall: 0, wind: 22, len: 1.6, n: 0.7, opacity: 0.5, dark: 0.12, tint: 0x8a6a3a, lightning: false },
  sandstorm: { color: 0xc89a5a, fall: 0, wind: 38, len: 3.2, n: 1.0, opacity: 0.75, dark: 0.3, tint: 0x8a5a2a, lightning: false },
  none: { color: 0xffffff, fall: 0, wind: 0, len: 0, n: 0, opacity: 0, dark: 0, tint: 0x000000, lightning: false },
};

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
  /** For tests: makes this kind of weather happen now. */
  forceKind: WeatherKind | null = null;
  /** The see-through layer over the picture: colour and how strong. */
  tint = 0x000000; dark = 0;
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

  /** Which weather is the episode at time t (a new one every 170 seconds), and how strong it is now. */
  static episode(land: string, t: number): { kind: WeatherKind; level: number } {
    const list = LAND_EPISODES[land];
    if (!list) return { kind: 'none', level: 0 };
    const phase = land.charCodeAt(0) * 37, idx = Math.floor((t + phase) / 170), x = ((t + phase) % 170) / 170;
    const kind = list[(idx * 7 + land.charCodeAt(0)) % list.length];
    return { kind, level: kind !== 'none' && x < 0.3 ? Math.sin((x / 0.3) * Math.PI) ** 0.5 : 0 };
  }
  /** How much weather this land has at time t (seconds). */
  static target(land: string, t: number): number { return Weather.episode(land, t).level; }

  update(dt: number, t: number, cam: THREE.Vector3, land: string) {
    const ep = Weather.episode(land, t);
    const want = this.force !== null ? this.force : ep.level;
    const kind: WeatherKind = this.force !== null ? (this.forceKind ?? (LAND_WEATHER[land] === 'none' ? 'rain' : LAND_WEATHER[land]) ?? 'rain') : ep.kind;
    if (kind !== 'none') this.kind = kind;                          // keep the old kind while it fades away
    else if (this.intensity < 0.03) this.kind = 'none';
    this.intensity += (want - this.intensity) * Math.min(1, dt * 1.5);
    const L = LOOK[this.kind];
    this.dark = L.dark * Math.min(1, this.intensity); this.tint = L.tint;
    this.flash = Math.max(0, this.flash - dt * 3.5);
    if (L.lightning && this.intensity > 0.7) {
      if (t >= this.nextBolt) { this.flash = 1; this.thunderAt = t + 0.5 + Math.random() * 1.2; this.nextBolt = t + 4 + Math.random() * 9; }
    } else this.nextBolt = Math.max(this.nextBolt, t + 4);
    if (this.thunderAt > 0 && t >= this.thunderAt) { this.thunder = true; this.thunderAt = -1; }
    const on = this.intensity > 0.03 && L.n > 0;
    this.lines.visible = on;
    if (!on) return;
    const falling = L.fall > 0;
    this.mat.color.set(L.color);
    this.mat.opacity = L.opacity * Math.min(1, this.intensity * 1.4);
    const n = Math.floor(Weather.N * L.n * Math.min(1, this.intensity)), W = 44, H = 26;
    this.lines.geometry.setDrawRange(0, n * 2);
    for (let i = 0; i < n; i++) {
      const sx = this.seeds[i * 3], sy = this.seeds[i * 3 + 1], sz = this.seeds[i * 3 + 2];
      const z = sz * W - W / 2;
      let x: number, y: number;
      if (falling) {
        const cyc = (sy + t * (L.fall / H) * (0.8 + sz * 0.4)) % 1;
        x = ((sx * W + t * L.wind * 0.5 * (0.7 + sz * 0.6) + Math.sin(t * 0.8 + i) * (L.fall < 6 ? 1.5 : 0)) % W + W) % W - W / 2;
        y = H * (1 - cyc) - 8;
      } else {
        x = ((sx * W * 2 + t * L.wind * (0.6 + sz)) % (W * 2)) - W;
        y = sy * 6 - 1.2;
      }
      const b = i * 6;
      this.pos[b] = cam.x + x; this.pos[b + 1] = cam.y + y; this.pos[b + 2] = cam.z + z;
      this.pos[b + 3] = this.pos[b] + L.wind * 0.04 * (falling ? L.len : L.len); this.pos[b + 4] = this.pos[b + 1] - (falling ? L.len : 0); this.pos[b + 5] = this.pos[b + 2];
    }
    this.lines.geometry.getAttribute('position').needsUpdate = true;
  }
}
