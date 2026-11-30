// audio.js — procedural sound with WebAudio. No audio files: every effect
// is an oscillator or filtered noise burst built in code.
export class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicTimer = null;
  }

  /** ensure creates the audio context on the first user gesture. */
  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
      } catch (e) {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  /** toggleMute flips sound on and off, and reports the new state. */
  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  /** blip plays a short oscillator tone with a pitch slide. */
  blip(freqFrom, freqTo, duration, type, volume) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freqFrom, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), t + duration);
    gain.gain.setValueAtTime(volume || 0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  /** noiseBurst plays a short burst of filtered noise for impacts. */
  noiseBurst(duration, volume, cutoff) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff || 1200;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume || 0.2, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(t);
  }

  /** hit plays the punch impact: a low thud plus a noise crack. */
  hit(heavy) {
    this.noiseBurst(heavy ? 0.16 : 0.09, heavy ? 0.3 : 0.2, heavy ? 900 : 1600);
    this.blip(heavy ? 160 : 220, 55, heavy ? 0.18 : 0.1, 'triangle', 0.22);
  }

  /** blockTick plays the short metallic tick of a blocked hit. */
  blockTick() {
    this.blip(1400, 900, 0.06, 'square', 0.08);
  }

  /** specialWhoosh plays the rising sweep of a special move. */
  specialWhoosh() {
    this.blip(220, 980, 0.28, 'sawtooth', 0.1);
    this.noiseBurst(0.3, 0.12, 2400);
  }

  /** koBoom plays the deep boom of a knockout. */
  koBoom() {
    this.noiseBurst(0.5, 0.4, 500);
    this.blip(120, 28, 0.5, 'sine', 0.35);
  }

  /** roundBell plays the bell that opens a round. */
  roundBell() {
    this.blip(880, 880, 0.35, 'sine', 0.16);
    this.blip(1320, 1320, 0.3, 'sine', 0.08);
  }

  /** jumpSound plays a small rising hop. */
  jumpSound() {
    this.blip(300, 520, 0.12, 'sine', 0.06);
  }
}
