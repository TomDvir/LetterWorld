import type { SfxName } from './soundboard';
import { LAND_MUSIC, LOOP_STEPS, PAD, stepEvents, stepSecondsOf, type MusicLand } from './music';

/** Makes every sound and the music with Web Audio. No sound files. */
export class Synth {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  /** The music goes through here: a little echo and a roomy reverb make it sound full and warm, not thin. */
  private musicBus: GainNode | null = null;
  private outNode: AudioNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private musicTimer = 0 as unknown as number;
  private nextTime = 0;
  private step = 0;
  private wantMusic = false;
  muted = false;

  /** The browser only allows sound after the player did something (key, click). */
  private ensure(): AudioContext | null {
    if (!this.ctx) {
      try {
        const C = (window as any).AudioContext || (window as any).webkitAudioContext;
        if (!C) return null;
        this.ctx = new C() as AudioContext;
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.55;
        const comp = this.ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; comp.attack.value = 0.01; comp.release.value = 0.25;   // never harsh or too loud
        this.master.connect(comp); comp.connect(this.ctx.destination);
        this.outNode = this.master;
        this.musicBus = this.ctx.createGain(); this.musicBus.gain.value = 1;
        this.musicBus.connect(this.master);                                                                                  // dry
        const conv = this.ctx.createConvolver(), irLen = Math.floor(this.ctx.sampleRate * 1.9), ir = this.ctx.createBuffer(2, irLen, this.ctx.sampleRate);
        for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let r = 7 + ch * 13; for (let i = 0; i < irLen; i++) { r = (r * 16807) % 2147483647; d[i] = (r / 1073741823 - 1) * Math.pow(1 - i / irLen, 2.6); } }
        conv.buffer = ir; const wet = this.ctx.createGain(); wet.gain.value = 0.34; this.musicBus.connect(conv); conv.connect(wet); wet.connect(this.master);   // reverb
        const dl = this.ctx.createDelay(1); dl.delayTime.value = 0.31; const fb = this.ctx.createGain(); fb.gain.value = 0.3; const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400;
        const ew = this.ctx.createGain(); ew.gain.value = 0.2; this.musicBus.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(ew); ew.connect(this.master);   // a soft echo
        const len = this.ctx.sampleRate;
        this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const d = this.noiseBuf.getChannelData(0);
        let s = 1; for (let i = 0; i < len; i++) { s = (s * 16807) % 2147483647; d[i] = s / 1073741823 - 1; }
      } catch { return null; }
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  /** Call from a click or key press so the browser allows sound. */
  resume() { this.ensure(); }

  get running() { return !!this.ctx && this.ctx.state === 'running'; }

  setMuted(m: boolean) {
    this.muted = m;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.55, this.ctx.currentTime, 0.02);
  }

  private tone(freq: number, dur: number, type: OscillatorType, vol: number, opts: { slideTo?: number; delay?: number; out?: AudioNode; detune?: number } = {}) {
    const c = this.ensure(); if (!c || !this.master) return;
    const t0 = c.currentTime + (opts.delay ?? 0);
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0); if (opts.detune) o.detune.value = opts.detune;
    if (opts.slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, opts.slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(opts.out ?? this.outNode ?? this.master);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }

  private noise(dur: number, vol: number, kind: BiquadFilterType, f0: number, f1?: number, delay = 0) {
    const c = this.ensure(); if (!c || !this.master || !this.noiseBuf) return;
    const t0 = c.currentTime + delay;
    const src = c.createBufferSource(); src.buffer = this.noiseBuf;
    const f = c.createBiquadFilter(); f.type = kind; f.frequency.setValueAtTime(f0, t0);
    if (f1) f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(this.outNode ?? this.master);
    src.start(t0); src.stop(t0 + dur + 0.05);
  }

  sfx(name: SfxName) {
    switch (name) {
      case 'swing': this.noise(0.16, 0.22, 'bandpass', 600, 2400); break;
      case 'sling': this.noise(0.1, 0.2, 'highpass', 1500); this.tone(520, 0.12, 'triangle', 0.12, { slideTo: 220 }); break;
      case 'hit': this.tone(180, 0.12, 'square', 0.22, { slideTo: 70 }); this.noise(0.06, 0.2, 'lowpass', 900); break;
      case 'hurt': this.tone(330, 0.28, 'sawtooth', 0.2, { slideTo: 110 }); break;
      case 'poof': this.noise(0.4, 0.28, 'lowpass', 2500, 300); this.tone(600, 0.25, 'sine', 0.1, { slideTo: 200 }); break;
      case 'coin': this.tone(988, 0.08, 'square', 0.12); this.tone(1319, 0.2, 'square', 0.12, { delay: 0.07 }); break;
      case 'smash': this.tone(110, 0.5, 'sine', 0.5, { slideTo: 35 }); this.noise(0.45, 0.35, 'lowpass', 1400, 120); break;
      case 'horn': this.tone(196, 0.35, 'sawtooth', 0.22); this.tone(196, 0.1, 'square', 0.1); this.tone(262, 0.6, 'sawtooth', 0.22, { delay: 0.4 }); break;
      case 'drone': this.tone(700, 0.25, 'triangle', 0.14, { slideTo: 1200 }); break;
      case 'zap': this.tone(1800, 0.18, 'sawtooth', 0.14, { slideTo: 300 }); this.noise(0.15, 0.18, 'highpass', 3000); break;
      case 'stomp_warn': this.tone(90, 0.9, 'sine', 0.3, { slideTo: 60 }); this.tone(420, 0.8, 'triangle', 0.08, { slideTo: 700 }); break;
      case 'stomp': this.tone(70, 0.7, 'sine', 0.7, { slideTo: 28 }); this.noise(0.6, 0.45, 'lowpass', 900, 80); break;
      case 'roar': this.tone(140, 1.2, 'sawtooth', 0.28, { slideTo: 70 }); this.noise(1.2, 0.3, 'bandpass', 400, 160); break;
      case 'jump': this.tone(300, 0.14, 'sine', 0.16, { slideTo: 620 }); break;
      case 'blip': this.tone(640 + Math.random() * 120, 0.05, 'square', 0.07); break;
      case 'buy': this.tone(784, 0.07, 'square', 0.12); this.tone(988, 0.07, 'square', 0.12, { delay: 0.07 }); this.tone(1319, 0.22, 'square', 0.12, { delay: 0.14 }); break;
      case 'fire': this.noise(1.2, 0.3, 'bandpass', 500, 2500); this.tone(220, 0.8, 'triangle', 0.12, { slideTo: 440 }); break;
      case 'fanfare': [523, 659, 784, 1047, 784, 1047].forEach((f, i) => this.tone(f, i === 5 ? 0.9 : 0.22, 'square', 0.14, { delay: i * 0.17 })); break;
      case 'quest': this.tone(659, 0.14, 'triangle', 0.16); this.tone(880, 0.3, 'triangle', 0.16, { delay: 0.13 }); break;
      case 'defeat': this.tone(392, 0.25, 'triangle', 0.2); this.tone(330, 0.25, 'triangle', 0.2, { delay: 0.22 }); this.tone(262, 0.5, 'triangle', 0.2, { delay: 0.44 }); break;
      case 'click': this.tone(900, 0.04, 'square', 0.08); break;
      case 'nope': this.tone(200, 0.12, 'square', 0.1); break;
      case 'spark': this.tone(880, 0.5, 'sine', 0.18, { slideTo: 1760 }); this.tone(1320, 0.5, 'sine', 0.12, { slideTo: 2640, delay: 0.1 }); break;
    }
  }

  // ----- music: a hand drum and a flute -----
  private land: MusicLand = 'A';
  /** Change the tune to the one of the land you are in. */
  setLand(land: MusicLand) { this.land = land; }

  startMusic() {
    this.wantMusic = true;
    const c = this.ensure(); if (!c || this.musicTimer) return;
    this.nextTime = c.currentTime + 0.1;
    this.musicTimer = window.setInterval(() => this.scheduleMusic(), 80);
  }

  stopMusic() {
    this.wantMusic = false;
    if (this.musicTimer) { clearInterval(this.musicTimer); this.musicTimer = 0 as unknown as number; }
  }

  private scheduleMusic() {
    const c = this.ctx; if (!c || !this.wantMusic) return;
    if (this.nextTime < c.currentTime - 1) this.nextTime = c.currentTime + 0.05; // tab was in the background
    while (this.nextTime < c.currentTime + 0.3) {
      this.playStep(this.step, this.nextTime - c.currentTime);
      this.nextTime += stepSecondsOf(this.land);
      this.step = (this.step + 1) % LOOP_STEPS;
    }
  }

  private playStep(step: number, delay: number) {
    this.outNode = this.musicBus ?? this.master;
    try { this.playStepInner(step, delay); } finally { this.outNode = this.master; }
  }

  private playStepInner(step: number, delay: number) {
    const e = stepEvents(step, this.land);
    const L = LAND_MUSIC[this.land], sec = stepSecondsOf(this.land);
    const P = PAD[this.land];
    if (e.pad) e.pad.forEach((fr) => { this.tone(fr, sec * 8 * P.bars * 0.95, P.wave, P.vol * 0.7, { delay, detune: -7 }); this.tone(fr, sec * 8 * P.bars * 0.95, P.wave, P.vol * 0.7, { delay, detune: 7 }); });   // two slightly different voices sound wide and warm
    if (e.swell) {
      if (P.swell === 'waves') this.noise(sec * 7, 0.07, 'lowpass', 300, 1400, delay);       // a wave rolls in
      else if (P.swell === 'wind') this.noise(sec * 7, 0.045, 'bandpass', 500, 900, delay);   // wind in the air
      else this.noise(sec * 6, 0.03, 'lowpass', 220, 220, delay);                             // the hum of the city
    }
    if (e.tom) this.noise(0.02, 0.05, 'lowpass', 1800, undefined, delay);
    if (e.tom) this.tone(e.tom === 'low' ? 130 : 190, 0.22, 'sine', e.tom === 'low' ? (L.drums === 'war' ? 0.42 : 0.3) : 0.2, { slideTo: e.tom === 'low' ? 60 : 90, delay });
    if (e.kick) this.tone(L.drums === 'techno' ? 150 : 110, L.drums === 'techno' ? 0.16 : 0.2, 'sine', L.drums === 'techno' ? 0.4 : 0.3, { slideTo: 42, delay });
    if (e.snare) this.noise(L.drums === 'techno' ? 0.09 : 0.07, L.drums === 'techno' ? 0.1 : L.drums === 'flamenco' ? 0.16 : 0.12, 'bandpass', L.drums === 'techno' ? 2500 : 1800, undefined, delay);
    if (e.hat) this.noise(0.03, 0.05, 'highpass', 8000, undefined, delay);
    if (e.shaker) this.noise(0.05, 0.05, 'highpass', 6000, undefined, delay);
    if (e.bass) this.bassNote(e.bass, sec * (L.drums === 'war' ? 7 : L.drums === 'techno' ? 0.9 : L.drums === 'march' ? 3.2 : 3.8), delay);
    if (e.flute) this.flute(e.flute, sec * (L.pluck ? 1.1 : L.drums === 'war' ? 3.2 : L.drums === 'folk' ? 1.1 : 1.7), delay);
  }

  private bassNote(freq: number, dur: number, delay: number) {
    const c = this.ensure(); if (!c || !this.master) return;
    const t0 = c.currentTime + delay;
    const o = c.createOscillator(), g = c.createGain();
    const L = LAND_MUSIC[this.land];
    o.type = L.drums === 'techno' ? 'sawtooth' : L.drums === 'war' ? 'sawtooth' : 'triangle'; o.frequency.value = freq;
    const vol = L.drums === 'techno' ? 0.12 : L.drums === 'war' ? 0.08 : 0.1;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    const lpb = c.createBiquadFilter(); lpb.type = 'lowpass'; lpb.frequency.value = 700;       // a round bass, no buzz
    o.connect(lpb); lpb.connect(g); g.connect(this.outNode ?? this.master);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }

  private flute(freq: number, dur: number, delay: number) {
    const c = this.ensure(); if (!c || !this.master) return;
    const t0 = c.currentTime + delay;
    const o = c.createOscillator(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
    const L = LAND_MUSIC[this.land];
    o.type = L.wave; o.frequency.value = freq * L.oct;
    lfo.frequency.value = L.vibrato ? 5.5 : 0.01; lg.gain.value = L.vibrato; lfo.connect(lg); lg.connect(o.frequency);
    g.gain.setValueAtTime(0.0001, t0);
    const vol = (L.wave === 'square' ? 0.035 : L.wave === 'sawtooth' ? 0.04 : 0.09) / 1.5;
    g.gain.exponentialRampToValueAtTime(vol, t0 + (L.pluck ? 0.01 : L.drums === 'war' ? 0.25 : 0.05));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + (L.pluck ? dur * 0.8 : dur));
    // a second voice a little out of tune (a chorus) and a soft fifth above give the tune body; a gentle filter takes the harshness off buzzy waves
    const o2 = c.createOscillator(), g2 = c.createGain(), o3 = c.createOscillator(), g3 = c.createGain(), lp = c.createBiquadFilter();
    o2.type = L.wave; o2.frequency.value = freq * L.oct; o2.detune.value = 8; g2.gain.value = 0.55; lg.connect(o2.frequency);
    o3.type = 'sine'; o3.frequency.value = freq * L.oct * 1.5; g3.gain.value = 0.2;
    lp.type = 'lowpass'; lp.frequency.value = L.wave === 'sine' || L.wave === 'triangle' ? 5000 : 2600; lp.Q.value = 0.5;
    o.connect(g); o2.connect(g2); g2.connect(g); o3.connect(g3); g3.connect(g); g.connect(lp); lp.connect(this.outNode ?? this.master);
    o.start(t0); o2.start(t0); o3.start(t0); lfo.start(t0);
    for (const x of [o, o2, o3, lfo]) x.stop(t0 + dur + 0.05);
  }
}
