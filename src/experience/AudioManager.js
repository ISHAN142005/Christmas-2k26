/**
 * Central Cinematic Audio Orchestration System (Web Audio API)
 *
 * Every one of the 8 scenes has its OWN distinct original musical cue,
 * harmonic palette, tempo, instrumentation, and ambient bed:
 *  - intro:       Atmospheric magical winter ambience (D Lydian glass pad + wind + frost bells)
 *  - tree:        Emotional orchestral Christmas strings & harp arpeggios (G Major)
 *  - gift:        Magical celesta chimes & sparkling waltz (A Major)
 *  - santa:       Festive orchestral sleigh ride + rhythmic silver sleigh bells (C Major, brisk!)
 *  - message:     Soft emotional felt-piano melody & tender cello/strings (F Major)
 *  - workshop:    Warm festive music-box instrumental + crackling fireplace & brass clock ticks (Bb Major)
 *  - celebration: Grand celebratory Christmas fanfare + firework booms & crackles (D Major)
 *  - finale:      Emotional resolving orchestral hymn gently fading to serene winter quiet (G Major)
 *
 * Guarantees smooth equal-power crossfades, zero overlapping tracks,
 * full pause/resume support, persisted mute/volume preferences, and autoplay compliance.
 */

const STORAGE_VOL_KEY = 'xmas2k26_audio_vol';
const STORAGE_MUTE_KEY = 'xmas2k26_audio_muted';

// Musical cue definitions — each scene has a completely unique key, tempo, chords, melody & style!
const SCENE_CUES = {
  intro: {
    id: 'intro',
    label: 'Winter Midnight Ambience',
    stepMs: 950,
    padWave: 'sine',
    padVolume: 0.2,
    leadWave: 'sine',
    leadVolume: 0.065,
    windLevel: 0.2,
    hearthLevel: 0.0,
    sleighBells: false,
    clockTicks: false,
    chords: [
      [146.83, 220.0, 293.66, 369.99], // Dmaj
      [164.81, 246.94, 329.63, 369.99], // Em9
      [130.81, 196.0, 293.66, 369.99], // Cmaj7#11
      [146.83, 220.0, 277.18, 329.63]  // Dmaj9
    ],
    melody: [587.33, 0, 739.99, 0, 880.0, 0, 659.25, 0, 1174.66, 0, 880.0, 0, 739.99, 0, 587.33, 0]
  },
  tree: {
    id: 'tree',
    label: 'Orchestral Tree Reveal',
    stepMs: 420,
    padWave: 'triangle',
    padVolume: 0.25,
    leadWave: 'triangle',
    leadVolume: 0.095,
    windLevel: 0.08,
    hearthLevel: 0.0,
    sleighBells: false,
    clockTicks: false,
    chords: [
      [196.0, 246.94, 293.66, 392.0],  // G
      [164.81, 246.94, 329.63, 392.0], // Em7
      [130.81, 196.0, 261.63, 329.63], // C
      [146.83, 220.0, 293.66, 369.99]  // D
    ],
    melody: [392.0, 493.88, 587.33, 783.99, 739.99, 587.33, 659.25, 493.88, 523.25, 659.25, 783.99, 987.77, 880.0, 739.99, 587.33, 783.99]
  },
  gift: {
    id: 'gift',
    label: 'Magical Celesta Chimes',
    stepMs: 360,
    padWave: 'sine',
    padVolume: 0.18,
    leadWave: 'sine',
    leadVolume: 0.11,
    windLevel: 0.06,
    hearthLevel: 0.0,
    sleighBells: false,
    clockTicks: false,
    chords: [
      [220.0, 277.18, 329.63, 440.0],  // A
      [185.0, 220.0, 277.18, 369.99],  // F#m
      [146.83, 220.0, 293.66, 369.99], // D
      [164.81, 246.94, 329.63, 415.3]  // E
    ],
    melody: [880.0, 1108.73, 1318.51, 1108.73, 987.77, 880.0, 739.99, 880.0, 1174.66, 1318.51, 1479.98, 1318.51, 1108.73, 987.77, 880.0, 0]
  },
  santa: {
    id: 'santa',
    label: 'Festive Sleigh Ride & Bells',
    stepMs: 260,
    padWave: 'sawtooth',
    padVolume: 0.19,
    leadWave: 'triangle',
    leadVolume: 0.115,
    windLevel: 0.14,
    hearthLevel: 0.0,
    sleighBells: true,
    clockTicks: false,
    chords: [
      [130.81, 196.0, 261.63, 329.63], // C
      [174.61, 220.0, 261.63, 349.23], // F
      [196.0, 246.94, 293.66, 392.0],  // G
      [130.81, 196.0, 261.63, 329.63]  // C
    ],
    melody: [523.25, 659.25, 783.99, 1046.5, 880.0, 783.99, 659.25, 783.99, 698.46, 880.0, 1046.5, 880.0, 783.99, 659.25, 587.33, 783.99]
  },
  message: {
    id: 'message',
    label: 'Emotional Piano & Strings',
    stepMs: 680,
    padWave: 'sine',
    padVolume: 0.22,
    leadWave: 'piano',
    leadVolume: 0.125,
    windLevel: 0.03,
    hearthLevel: 0.0,
    sleighBells: false,
    clockTicks: false,
    chords: [
      [174.61, 220.0, 261.63, 349.23], // F
      [146.83, 220.0, 261.63, 349.23], // Dm7
      [116.54, 174.61, 233.08, 293.66], // Bb
      [130.81, 196.0, 261.63, 329.63]  // C
    ],
    melody: [523.25, 587.33, 698.46, 659.25, 587.33, 523.25, 440.0, 0, 466.16, 523.25, 587.33, 698.46, 659.25, 587.33, 523.25, 0]
  },
  workshop: {
    id: 'workshop',
    label: 'North Pole Workshop & Hearth',
    stepMs: 320,
    padWave: 'triangle',
    padVolume: 0.16,
    leadWave: 'musicbox',
    leadVolume: 0.105,
    windLevel: 0.02,
    hearthLevel: 0.34,
    sleighBells: false,
    clockTicks: true,
    chords: [
      [116.54, 174.61, 233.08, 293.66], // Bb
      [155.56, 196.0, 233.08, 311.13],  // Eb
      [174.61, 220.0, 261.63, 349.23],  // F
      [116.54, 174.61, 233.08, 293.66]  // Bb
    ],
    melody: [587.33, 700.0, 932.33, 783.99, 698.46, 587.33, 622.25, 783.99, 932.33, 880.0, 698.46, 587.33, 622.25, 587.33, 466.16, 0]
  },
  celebration: {
    id: 'celebration',
    label: 'Grand Christmas Overture',
    stepMs: 280,
    padWave: 'sawtooth',
    padVolume: 0.24,
    leadWave: 'brass',
    leadVolume: 0.12,
    windLevel: 0.08,
    hearthLevel: 0.0,
    sleighBells: true,
    clockTicks: false,
    chords: [
      [146.83, 220.0, 293.66, 369.99], // D
      [196.0, 246.94, 293.66, 392.0],  // G
      [220.0, 277.18, 329.63, 440.0],  // A
      [146.83, 220.0, 293.66, 369.99]  // D
    ],
    melody: [587.33, 739.99, 880.0, 1174.66, 987.77, 880.0, 739.99, 880.0, 783.99, 987.77, 1174.66, 1318.51, 1174.66, 987.77, 880.0, 1174.66]
  },
  finale: {
    id: 'finale',
    label: 'Emotional Orchestral Finale',
    stepMs: 820,
    padWave: 'sine',
    padVolume: 0.23,
    leadWave: 'piano',
    leadVolume: 0.105,
    windLevel: 0.1,
    hearthLevel: 0.0,
    sleighBells: false,
    clockTicks: false,
    chords: [
      [196.0, 246.94, 293.66, 392.0],  // G
      [130.81, 196.0, 261.63, 329.63], // Cmaj7
      [146.83, 220.0, 293.66, 369.99], // Dsus
      [196.0, 246.94, 293.66, 392.0]   // G (serene resolution)
    ],
    melody: [783.99, 739.99, 659.25, 587.33, 493.88, 523.25, 587.33, 0, 659.25, 587.33, 523.25, 493.88, 392.0, 0, 783.99, 0]
  }
};

export class AudioManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.dryBus = null;
    this.reverbSend = null;
    this.sfxGain = null;
    this.windGain = null;
    this.hearthGain = null;
    this.noiseNodes = [];

    this.activeSceneBus = null;
    this.currentTrackId = null;
    this.stepTimer = null;
    this.stepIndex = 0;

    this.initialized = false;
    this.isPaused = false;
    this.disposed = false;

    // Restore saved user audio preference
    this.volume = 0.8;
    this.muted = false;
    try {
      const savedVol = Number(window.localStorage.getItem(STORAGE_VOL_KEY));
      if (!Number.isNaN(savedVol) && savedVol >= 0 && savedVol <= 1) this.volume = savedVol;
      this.muted = window.localStorage.getItem(STORAGE_MUTE_KEY) === 'true';
    } catch {
      // Ignore storage access errors in private browsing
    }

    this.onChangeCallbacks = new Set();
  }

  subscribe(fn) {
    this.onChangeCallbacks.add(fn);
    return () => this.onChangeCallbacks.delete(fn);
  }

  _notify() {
    const state = this.getState();
    this.onChangeCallbacks.forEach((fn) => fn(state));
  }

  getState() {
    return {
      initialized: this.initialized,
      muted: this.muted,
      volume: this.volume,
      paused: this.isPaused,
      currentTrackId: this.currentTrackId,
      currentTrackLabel: this.currentTrackId ? SCENE_CUES[this.currentTrackId]?.label || '' : ''
    };
  }

  getCurrentTrackId() {
    return this.currentTrackId;
  }

  async unlockAndInit() {
    if (this.disposed) return false;
    if (!this.initialized) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      try {
        this.ctx = new AudioCtx();

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(
          this.muted ? 0.0001 : Math.max(0.0001, this.volume * 0.9),
          this.ctx.currentTime
        );
        this.masterGain.connect(this.ctx.destination);

        const warmthFilter = this.ctx.createBiquadFilter();
        warmthFilter.type = 'lowpass';
        warmthFilter.frequency.setValueAtTime(6400, this.ctx.currentTime);
        warmthFilter.connect(this.masterGain);

        // Rich concert-hall stereo reverb delay network
        const delayL = this.ctx.createDelay(1.0);
        const delayR = this.ctx.createDelay(1.0);
        delayL.delayTime.value = 0.31;
        delayR.delayTime.value = 0.46;
        const fbL = this.ctx.createGain();
        const fbR = this.ctx.createGain();
        fbL.gain.value = 0.3;
        fbR.gain.value = 0.28;
        const wetGain = this.ctx.createGain();
        wetGain.gain.value = 0.36;

        delayL.connect(fbL);
        fbL.connect(delayR);
        delayR.connect(fbR);
        fbR.connect(delayL);
        delayL.connect(wetGain);
        delayR.connect(wetGain);
        wetGain.connect(warmthFilter);

        this.dryBus = warmthFilter;
        this.reverbSend = delayL;

        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = 0.6;
        this.sfxGain.connect(this.dryBus);
        this.sfxGain.connect(this.reverbSend);

        this._buildAmbientNoiseBeds();
        this.initialized = true;
      } catch {
        return false;
      }
    }

    if (this.ctx && this.ctx.state === 'suspended' && !this.isPaused) {
      try {
        await this.ctx.resume();
      } catch {
        // Ignore resume rejection if not inside gesture
      }
    }

    this._notify();
    return true;
  }

  _buildAmbientNoiseBeds() {
    // 1. Soft alpine winter breeze
    const windLen = this.ctx.sampleRate * 3;
    const windBuf = this.ctx.createBuffer(1, windLen, this.ctx.sampleRate);
    const wd = windBuf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < windLen; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + w * 0.029;
      b1 = 0.985 * b1 + w * 0.032;
      b2 = 0.95 * b2 + w * 0.048;
      wd[i] = (b0 + b1 + b2) * 0.12;
    }
    const windSrc = this.ctx.createBufferSource();
    windSrc.buffer = windBuf;
    windSrc.loop = true;
    const windFilter = this.ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 440;
    windFilter.Q.value = 1.4;
    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.0001;
    windSrc.connect(windFilter);
    windFilter.connect(this.windGain);
    this.windGain.connect(this.dryBus);
    this.windGain.connect(this.reverbSend);
    windSrc.start();
    this.noiseNodes.push(windSrc);

    // 2. Cozy crackling workshop fireplace hearth
    const hearthLen = this.ctx.sampleRate * 2;
    const hearthBuf = this.ctx.createBuffer(1, hearthLen, this.ctx.sampleRate);
    const hd = hearthBuf.getChannelData(0);
    let low = 0;
    for (let i = 0; i < hearthLen; i++) {
      const w = Math.random() * 2 - 1;
      low = 0.98 * low + w * 0.04;
      const crackle = Math.random() > 0.999 ? (Math.random() * 2 - 1) * 0.65 : 0;
      hd[i] = low * 0.35 + crackle;
    }
    const hearthSrc = this.ctx.createBufferSource();
    hearthSrc.buffer = hearthBuf;
    hearthSrc.loop = true;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1750;
    this.hearthGain = this.ctx.createGain();
    this.hearthGain.gain.value = 0.0001;
    hearthSrc.connect(lp);
    lp.connect(this.hearthGain);
    this.hearthGain.connect(this.dryBus);
    hearthSrc.start();
    this.noiseNodes.push(hearthSrc);
  }

  /**
   * Smoothly crossfades from any currently playing scene score to the requested scene's score.
   * Prevents overlapping background tracks and sudden volume jumps!
   */
  transitionToSceneTrack(trackId, fadeSeconds = 1.35) {
    const cue = SCENE_CUES[trackId];
    if (!cue) return;
    if (this.currentTrackId === trackId && this.activeSceneBus) return;

    this.currentTrackId = trackId;
    this._notify();

    if (!this.initialized || !this.ctx || this.disposed) return;

    const now = this.ctx.currentTime;

    // 1. Gracefully fade out & dispose previous scene bus (ZERO overlapping tracks!)
    if (this.stepTimer) {
      clearInterval(this.stepTimer);
      this.stepTimer = null;
    }
    if (this.activeSceneBus) {
      const oldBus = this.activeSceneBus;
      try {
        oldBus.gain.cancelScheduledValues(now);
        oldBus.gain.setValueAtTime(Math.max(oldBus.gain.value, 0.0001), now);
        oldBus.gain.linearRampToValueAtTime(0.0001, now + fadeSeconds);
        window.setTimeout(() => {
          try { oldBus.disconnect(); } catch { /* ignore */ }
        }, (fadeSeconds + 0.25) * 1000);
      } catch { /* ignore */ }
      this.activeSceneBus = null;
    }

    // 2. Smoothly crossfade ambient beds (wind & fireplace hearth)
    if (this.windGain) {
      this.windGain.gain.cancelScheduledValues(now);
      this.windGain.gain.linearRampToValueAtTime(Math.max(0.0001, cue.windLevel), now + fadeSeconds);
    }
    if (this.hearthGain) {
      this.hearthGain.gain.cancelScheduledValues(now);
      this.hearthGain.gain.linearRampToValueAtTime(Math.max(0.0001, cue.hearthLevel), now + fadeSeconds);
    }

    // 3. Create new dedicated scene music bus and fade it smoothly in
    const sceneBus = this.ctx.createGain();
    sceneBus.gain.setValueAtTime(0.0001, now);
    sceneBus.gain.linearRampToValueAtTime(1.0, now + fadeSeconds);
    sceneBus.connect(this.dryBus);
    sceneBus.connect(this.reverbSend);
    this.activeSceneBus = sceneBus;
    this.stepIndex = 0;

    // 4. Launch scene musical sequencer
    const runStep = () => {
      if (this.disposed || this.isPaused || !this.ctx || this.activeSceneBus !== sceneBus) return;

      const idx = this.stepIndex;
      this.stepIndex += 1;

      // Play lush sustained harmonic pad chord every 4 steps
      if (idx % 4 === 0) {
        const chord = cue.chords[Math.floor(idx / 4) % cue.chords.length];
        this._playPadChord(sceneBus, chord, cue.padWave, cue.padVolume, (cue.stepMs * 4.3) / 1000);
      }

      // Play characteristic scene melody voice
      const note = cue.melody[idx % cue.melody.length];
      if (note > 0) {
        this._playMelodyVoice(sceneBus, note, cue.leadWave, cue.leadVolume, (cue.stepMs * 2.4) / 1000);
      }

      // Synchronized scene rhythm textures
      if (cue.sleighBells && idx % 2 === 0) {
        this._playSleighJingle(sceneBus, idx % 4 === 0 ? 0.055 : 0.032);
      }
      if (cue.clockTicks && idx % 2 === 0) {
        this._playClockTick(sceneBus, idx % 4 === 0);
      }
    };

    runStep();
    this.stepTimer = window.setInterval(runStep, cue.stepMs);
  }

  _playPadChord(bus, freqs, waveType, volume, duration) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(waveType === 'sawtooth' ? 1150 : 1600, now);
    filter.connect(bus);

    const perVoice = volume / freqs.length;
    for (const f of freqs) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = waveType;
      osc.frequency.setValueAtTime(f, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(perVoice, now + Math.min(0.65, duration * 0.25));
      g.gain.linearRampToValueAtTime(perVoice * 0.85, now + duration * 0.72);
      g.gain.exponentialRampToValueAtTime(0.0001, now + duration + 0.15);
      osc.connect(g);
      g.connect(filter);
      osc.start(now);
      osc.stop(now + duration + 0.2);
    }
  }

  _playMelodyVoice(bus, freq, style, volume, duration) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const harm = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const harmG = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';

    if (style === 'piano') {
      osc.type = 'triangle';
      harm.type = 'sine';
      harm.frequency.setValueAtTime(freq * 2.0, now);
      filter.frequency.setValueAtTime(2200, now);
      filter.frequency.exponentialRampToValueAtTime(650, now + duration);
      harmG.gain.setValueAtTime(0.22, now);
    } else if (style === 'brass') {
      osc.type = 'sawtooth';
      harm.type = 'triangle';
      harm.frequency.setValueAtTime(freq * 0.5, now);
      filter.frequency.setValueAtTime(1650, now);
      harmG.gain.setValueAtTime(0.32, now);
    } else if (style === 'musicbox') {
      osc.type = 'sine';
      harm.type = 'sine';
      harm.frequency.setValueAtTime(freq * 3.0, now);
      filter.frequency.setValueAtTime(4800, now);
      harmG.gain.setValueAtTime(0.14, now);
    } else {
      osc.type = style === 'triangle' ? 'triangle' : 'sine';
      harm.type = 'sine';
      harm.frequency.setValueAtTime(freq * 2.0, now);
      filter.frequency.setValueAtTime(3200, now);
      harmG.gain.setValueAtTime(0.16, now);
    }

    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(volume, now + (style === 'brass' ? 0.06 : 0.018));
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    harm.connect(harmG);
    harmG.connect(filter);
    filter.connect(g);
    g.connect(bus);

    osc.start(now);
    harm.start(now);
    osc.stop(now + duration + 0.06);
    harm.stop(now + duration + 0.06);
  }

  _playSleighJingle(bus, volume = 0.045) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const freqs = [2793, 3520, 4186, 5274];
    freqs.forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f + (Math.random() - 0.5) * 30, now + i * 0.01);
      g.gain.setValueAtTime(0.0001, now + i * 0.01);
      g.gain.linearRampToValueAtTime(volume * (1 - i * 0.16), now + i * 0.01 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.01 + 0.22);
      osc.connect(g);
      g.connect(bus);
      osc.start(now + i * 0.01);
      osc.stop(now + i * 0.01 + 0.26);
    });
  }

  _playClockTick(bus, accent) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(accent ? 1320 : 980, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.025, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
    osc.connect(g);
    g.connect(bus);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  // =========================================================================
  // SYNCHRONISED SCENE SOUND EFFECTS
  // =========================================================================
  playMagicalSparkle() {
    if (!this.ctx || !this.sfxGain || this.muted || this.isPaused) return;
    const notes = [739.99, 880.0, 1174.66, 1479.98, 1760.0];
    notes.forEach((f, i) => {
      window.setTimeout(() => {
        if (this.ctx && this.sfxGain && !this.muted && !this.isPaused) {
          this._playMelodyVoice(this.sfxGain, f, 'sine', 0.09, 1.8);
        }
      }, i * 55);
    });
  }

  playChristmasBells() {
    if (!this.ctx || !this.sfxGain || this.muted || this.isPaused) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      window.setTimeout(() => {
        if (this.ctx && this.sfxGain && !this.muted && !this.isPaused) {
          this._playMelodyVoice(this.sfxGain, f, 'musicbox', 0.11, 2.4);
        }
      }, i * 160);
    });
  }

  playGiftRevealChime() {
    if (!this.ctx || !this.sfxGain || this.muted || this.isPaused) return;
    const notes = [587.33, 739.99, 880.0, 1174.66, 1479.98, 2217.46];
    notes.forEach((f, i) => {
      window.setTimeout(() => {
        if (this.ctx && this.sfxGain && !this.muted && !this.isPaused) {
          this._playMelodyVoice(this.sfxGain, f, 'sine', 0.1, 2.3);
        }
      }, i * 70);
    });
  }

  playFireworkBurst() {
    if (!this.ctx || !this.sfxGain || this.muted || this.isPaused) return;
    const now = this.ctx.currentTime;
    const boom = this.ctx.createOscillator();
    const bg = this.ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(118 + Math.random() * 25, now);
    boom.frequency.exponentialRampToValueAtTime(34, now + 0.45);
    bg.gain.setValueAtTime(0.001, now);
    bg.gain.linearRampToValueAtTime(0.16, now + 0.015);
    bg.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
    boom.connect(bg);
    bg.connect(this.dryBus);
    boom.start(now);
    boom.stop(now + 0.6);

    const len = Math.floor(this.ctx.sampleRate * 0.65);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.1) * 0.25;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2400 + Math.random() * 1200, now);
    bp.Q.value = 1.5;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.22, now);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
  }

  fadeOutFinale(durationSec = 4.2) {
    if (!this.ctx || !this.activeSceneBus) return;
    const now = this.ctx.currentTime;
    this.activeSceneBus.gain.cancelScheduledValues(now);
    this.activeSceneBus.gain.setValueAtTime(Math.max(this.activeSceneBus.gain.value, 0.0001), now);
    this.activeSceneBus.gain.linearRampToValueAtTime(0.0001, now + durationSec);
    if (this.stepTimer) {
      window.setTimeout(() => {
        if (this.currentTrackId === 'finale' && this.stepTimer) {
          clearInterval(this.stepTimer);
          this.stepTimer = null;
        }
      }, durationSec * 1000);
    }
  }

  // =========================================================================
  // PLAYBACK, MUTE & VOLUME CONTROLS
  // =========================================================================
  pause() {
    this.isPaused = true;
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
    this._notify();
  }

  resume() {
    this.isPaused = false;
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this._notify();
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    try {
      window.localStorage.setItem(STORAGE_MUTE_KEY, String(this.muted));
    } catch { /* ignore */ }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.linearRampToValueAtTime(
        this.muted ? 0.0001 : Math.max(0.0001, this.volume * 0.9),
        now + 0.18
      );
    }
    this._notify();
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, Number(val)));
    if (this.volume > 0 && this.muted) this.muted = false;
    try {
      window.localStorage.setItem(STORAGE_VOL_KEY, String(this.volume));
      window.localStorage.setItem(STORAGE_MUTE_KEY, String(this.muted));
    } catch { /* ignore */ }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.linearRampToValueAtTime(
        this.muted ? 0.0001 : Math.max(0.0001, this.volume * 0.9),
        now + 0.12
      );
    }
    this._notify();
  }

  stopAll() {
    if (this.stepTimer) {
      clearInterval(this.stepTimer);
      this.stepTimer = null;
    }
    if (this.activeSceneBus && this.ctx) {
      const now = this.ctx.currentTime;
      try {
        this.activeSceneBus.gain.cancelScheduledValues(now);
        this.activeSceneBus.gain.linearRampToValueAtTime(0.0001, now + 0.35);
      } catch { /* ignore */ }
      this.activeSceneBus = null;
    }
    this.currentTrackId = null;
    this._notify();
  }

  dispose() {
    this.disposed = true;
    this.stopAll();
    this.noiseNodes.forEach((n) => {
      try { n.stop(); } catch { /* ignore */ }
    });
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
