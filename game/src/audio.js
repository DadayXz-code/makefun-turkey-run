// audio.js — all sound in Gobble Run is synthesized with WebAudio.
// No audio files are shipped: every gobble, thud and jingle below is built
// from oscillators and filtered noise at run time, so the game stays offline
// and silent until the player first interacts with the page.
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
    this.master = null;
  }

  // Browsers only allow audio after a user gesture; call from a key/click.
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  // Master volume 0..1 (kept separate from mute, which is a toggle).
  setVolume(v) {
    if (this.master) this.master.gain.value = this.muted ? 0 : Math.max(0, Math.min(1, v));
  }

  // One short oscillator blip with a pitch slide.
  blip(freqA, freqB, dur, type, vol) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freqA, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqB), t + dur);
    gain.gain.setValueAtTime(vol || 0.2, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  // A burst of filtered noise, for thuds, flaps and footsteps.
  noise(dur, cutoff, vol) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff || 800;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol || 0.25, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t);
  }

  // The turkey's signature sound: three quick descending gobbles.
  gobble() {
    if (!this.ctx || this.muted) return;
    const base = this.ctx.currentTime;
    [0, 0.11, 0.22].forEach((off, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(320 - i * 40, base + off);
      osc.frequency.exponentialRampToValueAtTime(140, base + off + 0.09);
      gain.gain.setValueAtTime(0.12, base + off);
      gain.gain.exponentialRampToValueAtTime(0.001, base + off + 0.1);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(base + off);
      osc.stop(base + off + 0.11);
    });
  }

  jump() {
    this.blip(280, 620, 0.16, 'sine', 0.22);
  }

  land() {
    this.noise(0.08, 500, 0.12);
  }

  pickup(golden) {
    this.blip(golden ? 880 : 660, golden ? 1320 : 990, 0.14, 'triangle', 0.22);
    if (golden) setTimeout(() => this.blip(1320, 1760, 0.16, 'triangle', 0.18), 90);
  }

  stumble() {
    this.noise(0.22, 350, 0.35);
    this.blip(180, 70, 0.25, 'sawtooth', 0.2);
  }

  // The farmer's angry shout when he closes in.
  farmerYell() {
    this.blip(160, 320, 0.28, 'sawtooth', 0.22);
    this.blip(120, 240, 0.22, 'sawtooth', 0.16);
  }

  caught() {
    [392, 330, 262, 196].forEach((f, i) => {
      setTimeout(() => this.blip(f, f * 0.94, 0.3, 'triangle', 0.22), i * 170);
    });
  }

  escaped() {
    [523, 659, 784, 1047, 1319].forEach((f, i) => {
      setTimeout(() => this.blip(f, f, 0.28, 'triangle', 0.22), i * 130);
    });
  }

  click() {
    this.blip(700, 500, 0.06, 'sine', 0.14);
  }

  // A cheerful plucked banjo-ish loop: A major pentatonic, 8 steps.
  startMusic() {
    if (!this.ctx || this.musicTimer) return;
    const notes = [220, 277, 330, 370, 440, 370, 330, 277];
    this.musicTimer = setInterval(() => {
      if (this.muted) return;
      const f = notes[this.musicStep % notes.length];
      this.blip(f, f, 0.22, 'triangle', 0.07);
      if (this.musicStep % 4 === 2) this.blip(f / 2, f / 2, 0.2, 'sine', 0.05);
      this.musicStep++;
    }, 240);
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
