/**
 * Original Procedural Winter Ambient Soundscape & Interactive Crystalline SFX
 * Synthesized cleanly with Web Audio API — zero copyright issues, instant startup,
 * never autoplays without explicit user gesture.
 */

const PENTATONIC_WINTER_FREQS = [
  587.33, // D5
  659.25, // E5
  739.99, // F#5
  880.0,  // A5
  987.77, // B5
  1174.66, // D6
  1318.51, // E6
  1479.98  // F#6
];

const PAD_CHORD_FREQS = [
  146.83, // D3
  220.0,  // A3
  277.18, // C#4 (maj7 shimmer)
  329.63, // E4 (9th warmth)
  369.99  // F#4 (major 3rd)
];

export class ChristmasSoundscape {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.ambientGain = null;
    this.sfxGain = null;
    this.enabled = false;
    this.initialized = false;
    this.chimeTimer = null;
    this.padNodes = [];
    this.windNode = null;
    this.disposed = false;
  }

  _init() {
    if (this.initialized || this.disposed) return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    try {
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      // Gentle master warmth filter
      const masterFilter = this.ctx.createBiquadFilter();
      masterFilter.type = 'lowpass';
      masterFilter.frequency.setValueAtTime(5200, this.ctx.currentTime);
      masterFilter.Q.setValueAtTime(0.5, this.ctx.currentTime);
      masterFilter.connect(this.masterGain);

      // Subtle algorithmic stereo delay for dreamy cathedral winter air
      const delayL = this.ctx.createDelay(1.0);
      const delayR = this.ctx.createDelay(1.0);
      delayL.delayTime.value = 0.34;
      delayR.delayTime.value = 0.49;

      const fbL = this.ctx.createGain();
      const fbR = this.ctx.createGain();
      fbL.gain.value = 0.28;
      fbR.gain.value = 0.26;

      const wetGain = this.ctx.createGain();
      wetGain.gain.value = 0.32;

      delayL.connect(fbL);
      fbL.connect(delayR);
      delayR.connect(fbR);
      fbR.connect(delayL);
      delayL.connect(wetGain);
      delayR.connect(wetGain);
      wetGain.connect(masterFilter);

      this.reverbSend = delayL;
      this.dryBus = masterFilter;

      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.value = 0.36;
      this.ambientGain.connect(this.dryBus);
      this.ambientGain.connect(this.reverbSend);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.52;
      this.sfxGain.connect(this.dryBus);
      this.sfxGain.connect(this.reverbSend);

      this._createWarmPad();
      this._createWinterWind();

      this.initialized = true;
      return true;
    } catch {
      return false;
    }
  }

  _createWarmPad() {
    const now = this.ctx.currentTime;
    const padFilter = this.ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(680, now);
    padFilter.Q.setValueAtTime(0.8, now);
    padFilter.connect(this.ambientGain);

    // Slow breathing LFO on pad filter
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(0.08, now);
    lfoGain.gain.setValueAtTime(240, now);
    lfo.connect(lfoGain);
    lfoGain.connect(padFilter.frequency);
    lfo.start(now);
    this.padNodes.push(lfo);

    PAD_CHORD_FREQS.forEach((freq, idx) => {
      const oscA = this.ctx.createOscillator();
      const oscB = this.ctx.createOscillator();
      const voiceGain = this.ctx.createGain();

      oscA.type = idx === 0 ? 'sine' : 'triangle';
      oscB.type = 'sine';

      oscA.frequency.setValueAtTime(freq, now);
      oscB.frequency.setValueAtTime(freq * 1.0035, now); // lush subtle chorus detune

      voiceGain.gain.setValueAtTime(idx === 0 ? 0.14 : 0.065, now);

      oscA.connect(voiceGain);
      oscB.connect(voiceGain);
      voiceGain.connect(padFilter);

      oscA.start(now);
      oscB.start(now);
      this.padNodes.push(oscA, oscB);
    });
  }

  _createWinterWind() {
    // Soft filtered pink-ish winter night breeze
    const bufferSize = this.ctx.sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2) * 0.12;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 420;
    filter.Q.value = 1.4;

    const windGain = this.ctx.createGain();
    windGain.gain.value = 0.14;

    noise.connect(filter);
    filter.connect(windGain);
    windGain.connect(this.ambientGain);
    noise.start();
    this.windNode = noise;
  }

  _scheduleAmbientChime() {
    if (!this.enabled || this.disposed) return;
    const delayMs = 2200 + Math.random() * 3400;
    this.chimeTimer = window.setTimeout(() => {
      if (this.enabled && !document.hidden) {
        const freq =
          PENTATONIC_WINTER_FREQS[Math.floor(Math.random() * PENTATONIC_WINTER_FREQS.length)];
        this._playCelestaNote(freq, 0.055, 2.8);
      }
      this._scheduleAmbientChime();
    }, delayMs);
  }

  _playCelestaNote(freq, volume = 0.12, duration = 2.0, delay = 0) {
    if (!this.ctx || !this.enabled) return;
    const start = this.ctx.currentTime + delay;

    const osc = this.ctx.createOscillator();
    const harmonic = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, start);

    harmonic.type = 'sine';
    harmonic.frequency.setValueAtTime(freq * 2.0, start);

    const harmGain = this.ctx.createGain();
    harmGain.gain.setValueAtTime(0.18, start);
    harmGain.gain.exponentialRampToValueAtTime(0.001, start + duration * 0.45);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(gain);
    harmonic.connect(harmGain);
    harmGain.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(start);
    harmonic.start(start);
    osc.stop(start + duration + 0.05);
    harmonic.stop(start + duration + 0.05);
  }

  async toggle() {
    if (this.enabled) {
      this.disable();
      return false;
    }
    return this.enable();
  }

  async enable() {
    if (this.disposed) return false;
    if (!this._init()) return false;

    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }

    this.enabled = true;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(this.masterGain.gain.value, 0.0001), now);
    this.masterGain.gain.linearRampToValueAtTime(0.85, now + 0.9);

    this.playOpeningFlourish();

    if (this.chimeTimer) clearTimeout(this.chimeTimer);
    this._scheduleAmbientChime();
    return true;
  }

  disable() {
    this.enabled = false;
    if (this.chimeTimer) {
      clearTimeout(this.chimeTimer);
      this.chimeTimer = null;
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.45);
    }
  }

  setPaused(paused) {
    if (!this.ctx || !this.enabled) return;
    if (paused) {
      this.ctx.suspend().catch(() => {});
    } else {
      this.ctx.resume().catch(() => {});
    }
  }

  playOpeningFlourish() {
    if (!this.enabled || !this.ctx) return;
    const notes = [587.33, 739.99, 880.0, 1174.66, 1479.98];
    notes.forEach((freq, i) => {
      this._playCelestaNote(freq, 0.085, 2.6, i * 0.11);
    });
  }

  playTreeBurst() {
    if (!this.enabled || !this.ctx) return;
    const chord = [739.99, 880.0, 1174.66, 1318.51, 1760.0];
    chord.forEach((freq, i) => {
      this._playCelestaNote(freq, 0.095, 2.2, i * 0.045);
    });
  }

  playShootingStar() {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(2200, now);
    osc.frequency.exponentialRampToValueAtTime(660, now + 0.85);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.07, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.95);

    this._playCelestaNote(1760, 0.075, 1.6, 0.06);
  }

  playParticleMagic(expanding = true) {
    if (!this.enabled || !this.ctx) return;
    const notes = expanding
      ? [440.0, 587.33, 739.99, 987.77, 1318.51]
      : [1318.51, 1174.66, 880.0, 739.99, 587.33];
    notes.forEach((freq, i) => {
      this._playCelestaNote(freq, 0.08, 2.4, i * 0.085);
    });
  }

  playUiTap() {
    if (!this.enabled || !this.ctx) return;
    this._playCelestaNote(1174.66, 0.045, 0.45, 0);
  }

  dispose() {
    this.disposed = true;
    this.disable();
    this.padNodes.forEach((node) => {
      try {
        node.stop();
      } catch {
        // Ignore already stopped nodes
      }
    });
    if (this.windNode) {
      try {
        this.windNode.stop();
      } catch {
        // Ignore
      }
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
