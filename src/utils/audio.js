/**
 * CHRISTMAS 2K26 — ULTIMATE PRO MAX
 * Original Procedural Winter Ambient Soundscape & Interactive Cinematic SFX.
 * Pure Web Audio API synthesis — zero copyright issues, never autoplays without user gesture,
 * full volume & mute control, plus sleigh bells, fireworks, gift opening, and workshop ambience.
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
  277.18, // C#4
  329.63, // E4
  369.99  // F#4
];

export class ChristmasSoundscape {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.ambientGain = null;
    this.sfxGain = null;
    this.windGain = null;
    this.hearthGain = null;
    this.volume = 0.8;
    this.enabled = false;
    this.initialized = false;
    this.chimeTimer = null;
    this.sleighBellTimer = null;
    this.padNodes = [];
    this.noiseNodes = [];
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

      const masterFilter = this.ctx.createBiquadFilter();
      masterFilter.type = 'lowpass';
      masterFilter.frequency.setValueAtTime(5800, this.ctx.currentTime);
      masterFilter.Q.setValueAtTime(0.5, this.ctx.currentTime);
      masterFilter.connect(this.masterGain);

      // Cathedral winter stereo delay reverb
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
      this.sfxGain.gain.value = 0.56;
      this.sfxGain.connect(this.dryBus);
      this.sfxGain.connect(this.reverbSend);

      this._createWarmPad();
      this._createWinterWind();
      this._createWorkshopHearth();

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
      oscB.frequency.setValueAtTime(freq * 1.0035, now);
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

    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.14;

    noise.connect(filter);
    filter.connect(this.windGain);
    this.windGain.connect(this.ambientGain);
    noise.start();
    this.noiseNodes.push(noise);
  }

  _createWorkshopHearth() {
    // Warm crackling fireplace ambience (kept muted until entering North Pole Workshop)
    const bufferSize = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let low = 0;
    for (let i = 0; i < bufferSize; i++) {
      const w = Math.random() * 2 - 1;
      low = 0.98 * low + w * 0.04;
      const crackle = Math.random() > 0.9992 ? (Math.random() * 2 - 1) * 0.55 : 0;
      data[i] = low * 0.35 + crackle;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1600;

    this.hearthGain = this.ctx.createGain();
    this.hearthGain.gain.value = 0.0001;

    src.connect(lp);
    lp.connect(this.hearthGain);
    this.hearthGain.connect(this.dryBus);
    src.start();
    this.noiseNodes.push(src);
  }

  setWorkshopAmbience(active) {
    if (!this.ctx || !this.hearthGain || !this.windGain) return;
    const now = this.ctx.currentTime;
    this.hearthGain.gain.cancelScheduledValues(now);
    this.windGain.gain.cancelScheduledValues(now);
    this.hearthGain.gain.linearRampToValueAtTime(active ? 0.28 : 0.0001, now + 0.8);
    this.windGain.gain.linearRampToValueAtTime(active ? 0.03 : 0.14, now + 0.8);
  }

  _scheduleAmbientChime() {
    if (!this.enabled || this.disposed) return;
    const delayMs = 2400 + Math.random() * 3600;
    this.chimeTimer = window.setTimeout(() => {
      if (this.enabled && !document.hidden) {
        const freq =
          PENTATONIC_WINTER_FREQS[Math.floor(Math.random() * PENTATONIC_WINTER_FREQS.length)];
        this._playCelestaNote(freq, 0.052, 2.8);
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

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, Number(val)));
    if (this.ctx && this.masterGain && this.enabled) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.linearRampToValueAtTime(Math.max(0.0001, this.volume * 0.92), now + 0.12);
    }
  }

  getVolume() {
    return this.volume;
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
    this.masterGain.gain.linearRampToValueAtTime(Math.max(0.0001, this.volume * 0.92), now + 0.85);

    this.playOpeningFlourish();

    if (this.chimeTimer) clearTimeout(this.chimeTimer);
    this._scheduleAmbientChime();
    return true;
  }

  disable() {
    this.enabled = false;
    this.stopSleighBells();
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

  playStarSupernova() {
    if (!this.enabled || !this.ctx) return;
    const notes = [587.33, 880.0, 1174.66, 1479.98, 1760.0, 2349.32];
    notes.forEach((freq, i) => {
      this._playCelestaNote(freq, 0.095, 3.2, i * 0.065);
    });
  }

  playVillageBell() {
    if (!this.enabled || !this.ctx) return;
    const notes = [440.0, 587.33, 739.99, 880.0];
    notes.forEach((freq, i) => {
      this._playCelestaNote(freq, 0.085, 3.0, i * 0.16);
    });
  }

  /**
   * Distant shimmering Christmas sleigh bells burst (metallic high partials + gentle jingle).
   */
  _playSingleSleighJingle(volume = 0.06) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const partials = [2637, 3136, 3951, 4698, 5274];
    partials.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq + (Math.random() - 0.5) * 35, now + i * 0.012);
      gain.gain.setValueAtTime(0.0001, now + i * 0.012);
      gain.gain.linearRampToValueAtTime(volume * (1 - i * 0.14), now + i * 0.012 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.012 + 0.28);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now + i * 0.012);
      osc.stop(now + i * 0.012 + 0.32);
    });
  }

  startSleighBells(durationMs = 11000) {
    if (!this.enabled || !this.ctx) return;
    this.stopSleighBells();
    this.playVillageBell();
    let step = 0;
    const pattern = [0.065, 0.04, 0.055, 0.035];
    const startTime = performance.now();
    const tick = () => {
      if (!this.enabled || performance.now() - startTime > durationMs) {
        this.stopSleighBells();
        return;
      }
      this._playSingleSleighJingle(pattern[step % pattern.length]);
      step += 1;
      this.sleighBellTimer = window.setTimeout(tick, 240);
    };
    tick();
  }

  stopSleighBells() {
    if (this.sleighBellTimer) {
      clearTimeout(this.sleighBellTimer);
      this.sleighBellTimer = null;
    }
  }

  playGiftOpen() {
    if (!this.enabled || !this.ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093.0];
    notes.forEach((freq, i) => {
      this._playCelestaNote(freq, 0.095, 2.5, i * 0.06);
    });
  }

  playWaxSeal() {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    // Soft warm seal thump + crystalline shimmer
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(68, now + 0.14);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.14, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    osc.connect(g);
    g.connect(this.dryBus);
    osc.start(now);
    osc.stop(now + 0.25);

    this._playCelestaNote(1174.66, 0.08, 1.8, 0.1);
    this._playCelestaNote(1479.98, 0.08, 2.1, 0.22);
  }

  playFireworkBurst() {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;

    // Soft muffled aerial boom
    const boomOsc = this.ctx.createOscillator();
    const boomGain = this.ctx.createGain();
    boomOsc.type = 'sine';
    boomOsc.frequency.setValueAtTime(115 + Math.random() * 25, now);
    boomOsc.frequency.exponentialRampToValueAtTime(34, now + 0.45);
    boomGain.gain.setValueAtTime(0.001, now);
    boomGain.gain.linearRampToValueAtTime(0.16, now + 0.015);
    boomGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
    boomOsc.connect(boomGain);
    boomGain.connect(this.dryBus);
    boomOsc.start(now);
    boomOsc.stop(now + 0.6);

    // Filtered shimmering sparkle crackle
    const len = Math.floor(this.ctx.sampleRate * 0.7);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.pow(1 - i / len, 2.2);
      ch[i] = (Math.random() * 2 - 1) * env * 0.28;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2400 + Math.random() * 1400, now);
    bp.Q.value = 1.6;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.22, now);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
  }

  dispose() {
    this.disposed = true;
    this.disable();
    this.padNodes.forEach((node) => {
      try { node.stop(); } catch { /* ignore */ }
    });
    this.noiseNodes.forEach((node) => {
      try { node.stop(); } catch { /* ignore */ }
    });
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
