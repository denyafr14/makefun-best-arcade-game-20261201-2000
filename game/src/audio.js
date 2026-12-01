// Synthesized sound effects for LUMEN SWARM. No audio files: every sound
// is an oscillator or a noise buffer shaped by the Web Audio API.

export class Sfx {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.16;
    this.master.connect(this.ctx.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.16;
    return this.muted;
  }

  tone({ type = 'square', from = 440, to = 440, seconds = 0.08, volume = 1, delay = 0 }) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + seconds);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  noise({ seconds = 0.2, volume = 1, lowpass = 1200, delay = 0 }) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * seconds));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t0);
  }

  shoot() {
    this.tone({ type: 'square', from: 880, to: 520, seconds: 0.06, volume: 0.35 });
  }

  enemyPop() {
    this.noise({ seconds: 0.14, volume: 0.7, lowpass: 2400 });
    this.tone({ type: 'triangle', from: 320, to: 60, seconds: 0.16, volume: 0.6 });
  }

  playerHit() {
    this.noise({ seconds: 0.4, volume: 1, lowpass: 900 });
    this.tone({ type: 'sawtooth', from: 220, to: 40, seconds: 0.4, volume: 0.8 });
  }

  powerUp() {
    [523, 659, 784, 1047].forEach((f, i) =>
      this.tone({ type: 'sine', from: f, to: f, seconds: 0.1, volume: 0.5, delay: i * 0.06 }),
    );
  }

  waveStart() {
    this.tone({ type: 'sawtooth', from: 196, to: 392, seconds: 0.25, volume: 0.5 });
    this.tone({ type: 'sawtooth', from: 294, to: 588, seconds: 0.25, volume: 0.4, delay: 0.12 });
  }

  bomb() {
    this.noise({ seconds: 0.5, volume: 1, lowpass: 600 });
    this.tone({ type: 'sine', from: 160, to: 30, seconds: 0.5, volume: 0.9 });
  }

  gameOver() {
    [392, 330, 262, 196].forEach((f, i) =>
      this.tone({ type: 'triangle', from: f, to: f * 0.94, seconds: 0.28, volume: 0.6, delay: i * 0.22 }),
    );
  }

  click() {
    this.tone({ type: 'sine', from: 660, to: 660, seconds: 0.05, volume: 0.4 });
  }
}
