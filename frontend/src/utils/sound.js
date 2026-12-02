const COLLISION_SLICES = {
  deflector: [
    { offset: 0.53, dur: 0.115 },
    { offset: 0.955, dur: 0.095 },
  ],
  hop: [
    { offset: 1.055, dur: 0.13 },
    { offset: 1.23, dur: 0.09 },
    { offset: 1.335, dur: 0.095 },
  ],
  rattle: [
    { offset: 0.68, dur: 0.1 },
    { offset: 1.455, dur: 0.09 },
    { offset: 1.56, dur: 0.12 },
  ],
};

class CasinoAudio {
  constructor() {
    this.ctx = null;
    this._muted = false;
    this.noiseBuffer = null;
    this.collisionBuffer = null;
    this.clickBuffer = null;
    this.winBuffer = null;
    this.launchBuffer = null;
    this.soundsLoading = false;
    this.activeSources = new Set();
  }

  get muted() {
    return this._muted;
  }

  set muted(value) {
    this._muted = Boolean(value);
    if (this._muted) {
      this._stopActiveAudio();
    }
  }

  _stopActiveAudio() {
    for (const src of this.activeSources) {
      try {
        src.stop();
      } catch {
        // ignore if already stopped
      }
    }
    this.activeSources.clear();
  }

  _ensureCtx() {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.ctx && !this.noiseBuffer) {
      const sampleRate = this.ctx.sampleRate;
      const length = sampleRate * 3;
      const buffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.05 * white) / 1.05;
        data[i] = lastOut * 3.4;
      }
      this.noiseBuffer = buffer;
    }
    if (
      this.ctx &&
      (!this.collisionBuffer || !this.clickBuffer || !this.winBuffer || !this.launchBuffer) &&
      !this.soundsLoading
    ) {
      this.preloadCollisionSound();
    }
    return this.ctx;
  }

  _loadAudioBuffer(ctx, url) {
    return fetch(url)
      .then((res) => (res.ok ? res.arrayBuffer() : Promise.reject(new Error(`Fetch failed: ${url}`))))
      .then((buf) => ctx.decodeAudioData(buf));
  }

  preloadCollisionSound() {
    if (typeof window === 'undefined' || this.soundsLoading) return;
    if (this.collisionBuffer && this.clickBuffer && this.winBuffer && this.launchBuffer) return;

    const ctx =
      this.ctx ||
      (() => {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
        return this.ctx;
      })();
    if (!ctx) return;

    this.soundsLoading = true;
    Promise.all([
      this.collisionBuffer
        ? Promise.resolve(this.collisionBuffer)
        : this._loadAudioBuffer(ctx, '/audio/roulette-ball-collision.mp3').then((d) => {
            this.collisionBuffer = d;
          }),
      this.clickBuffer
        ? Promise.resolve(this.clickBuffer)
        : this._loadAudioBuffer(ctx, '/audio/click-sound.mp3').then((d) => {
            this.clickBuffer = d;
          }),
      this.winBuffer
        ? Promise.resolve(this.winBuffer)
        : this._loadAudioBuffer(ctx, '/audio/win-sound.m4a').then((d) => {
            this.winBuffer = d;
          }),
      this.launchBuffer
        ? Promise.resolve(this.launchBuffer)
        : this._loadAudioBuffer(ctx, '/audio/ball-launch.m4a').then((d) => {
            this.launchBuffer = d;
          }),
    ])
      .catch(() => {
        // Fallback synthesizers remain active if decode fails
      })
      .finally(() => {
        this.soundsLoading = false;
      });
  }

  _playBufferSlice(buffer, offsetSec, durSec, peakGain = 0.85) {
    const ctx = this._ensureCtx();
    if (!ctx || !buffer) return false;

    const now = ctx.currentTime;
    const safeOffset = Math.max(0, Math.min(offsetSec, Math.max(0, buffer.duration - 0.02)));
    const safeDur = Math.max(0.03, Math.min(durSec, buffer.duration - safeOffset));

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.003);
    gain.gain.setValueAtTime(peakGain, now + Math.max(0.005, safeDur - 0.015));
    gain.gain.exponentialRampToValueAtTime(0.001, now + safeDur);

    src.connect(gain);
    gain.connect(ctx.destination);
    this.activeSources.add(src);
    src.onended = () => {
      this.activeSources.delete(src);
    };
    src.start(now, safeOffset, safeDur);
    return true;
  }

  /**
   * Plays a recorded real-wheel ball collision slice matched to the exact impact event.
   */
  playCollisionHit(kind = 'hop', intensity = 0.85, hitIdx = 0) {
    if (this.muted || typeof window === 'undefined') return;
    const list = COLLISION_SLICES[kind] || COLLISION_SLICES.hop;
    const slice = list[hitIdx % list.length];
    const peakGain = Math.max(0.18, Math.min(0.95, 0.9 * intensity));
    if (this._playBufferSlice(this.collisionBuffer, slice.offset, slice.dur, peakGain)) {
      return;
    }
    if (kind === 'deflector') {
      this._synthDeflectorClack(intensity);
    } else {
      this._synthFretBounce(intensity);
    }
  }

  playChipClick() {
    // Active click transient in click-sound.mp3 starts at 0.122s and ends by 0.312s
    if (this._playBufferSlice(this.clickBuffer, 0.122, 0.19, 0.72)) {
      return;
    }
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(2100, now);
    osc.frequency.exponentialRampToValueAtTime(720, now + 0.038);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  /**
   * Continuous wooden track rolling hum + rotor spin friction across the track phase.
   */
  playWheelAndBallRoll(durationSec = 8.8) {
    const ctx = this._ensureCtx();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    // 1. Heavy wooden rotor friction rumble
    const rotorSrc = ctx.createBufferSource();
    rotorSrc.buffer = this.noiseBuffer;
    rotorSrc.loop = true;

    const rotorFilter = ctx.createBiquadFilter();
    rotorFilter.type = 'lowpass';
    rotorFilter.frequency.setValueAtTime(240, now);
    rotorFilter.frequency.exponentialRampToValueAtTime(90, now + durationSec);

    const rotorGain = ctx.createGain();
    rotorGain.gain.setValueAtTime(0.001, now);
    rotorGain.gain.linearRampToValueAtTime(0.055, now + 0.45);
    rotorGain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

    rotorSrc.connect(rotorFilter);
    rotorFilter.connect(rotorGain);
    rotorGain.connect(ctx.destination);
    rotorSrc.start(now);
    rotorSrc.stop(now + durationSec + 0.05);

    // 2. Ivory ball rolling friction on polished mahogany track
    const ballSrc = ctx.createBufferSource();
    ballSrc.buffer = this.noiseBuffer;
    ballSrc.loop = true;

    const ballFilter = ctx.createBiquadFilter();
    ballFilter.type = 'bandpass';
    ballFilter.frequency.setValueAtTime(780, now);
    ballFilter.frequency.exponentialRampToValueAtTime(290, now + durationSec * 0.92);
    ballFilter.Q.value = 3.2;

    const ballGain = ctx.createGain();
    ballGain.gain.setValueAtTime(0.001, now);
    ballGain.gain.linearRampToValueAtTime(0.075, now + 0.25);
    ballGain.gain.setValueAtTime(0.065, now + durationSec * 0.6);
    ballGain.gain.exponentialRampToValueAtTime(0.001, now + durationSec * 0.95);

    ballSrc.connect(ballFilter);
    ballFilter.connect(ballGain);
    ballGain.connect(ctx.destination);
    ballSrc.start(now);
    ballSrc.stop(now + durationSec);
  }

  /**
   * Subtle wood-grain click as the ball crosses track seams at speed.
   */
  playBallTick(volume = 0.032, speedRatio = 1) {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const baseFreq = 900 + speedRatio * 720;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.02);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.026);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.03);
  }

  /**
   * Metallic/wood impact when ball strikes a chrome diamond deflector.
   */
  playDeflectorClack(intensity = 1.0, hitIdx = 0) {
    this.playCollisionHit('deflector', intensity, hitIdx);
  }

  _synthDeflectorClack(intensity = 1.0) {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const metalOsc = ctx.createOscillator();
    const metalGain = ctx.createGain();
    metalOsc.type = 'triangle';
    metalOsc.frequency.setValueAtTime(3100, now);
    metalOsc.frequency.exponentialRampToValueAtTime(1150, now + 0.032);
    metalGain.gain.setValueAtTime(0.075 * intensity, now);
    metalGain.gain.exponentialRampToValueAtTime(0.001, now + 0.042);
    metalOsc.connect(metalGain);
    metalGain.connect(ctx.destination);
    metalOsc.start(now);
    metalOsc.stop(now + 0.045);

    const knockOsc = ctx.createOscillator();
    const knockGain = ctx.createGain();
    knockOsc.type = 'sine';
    knockOsc.frequency.setValueAtTime(520, now);
    knockOsc.frequency.exponentialRampToValueAtTime(180, now + 0.04);
    knockGain.gain.setValueAtTime(0.085 * intensity, now);
    knockGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    knockOsc.connect(knockGain);
    knockGain.connect(ctx.destination);
    knockOsc.start(now);
    knockOsc.stop(now + 0.055);
  }

  /**
   * Single crisp metallic/wood fret bounce click triggered at exact simulated fret impacts.
   */
  playFretBounce(intensity = 0.7, kind = 'hop', hitIdx = 0) {
    this.playCollisionHit(kind, intensity, hitIdx);
  }

  _synthFretBounce(intensity = 0.7) {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const vol = Math.max(0.015, Math.min(0.11, 0.085 * intensity));

    const fretOsc = ctx.createOscillator();
    const fretGain = ctx.createGain();
    fretOsc.type = 'triangle';
    fretOsc.frequency.setValueAtTime(1750 + intensity * 650, now);
    fretOsc.frequency.exponentialRampToValueAtTime(580, now + 0.034);
    fretGain.gain.setValueAtTime(vol, now);
    fretGain.gain.exponentialRampToValueAtTime(0.001, now + 0.042);
    fretOsc.connect(fretGain);
    fretGain.connect(ctx.destination);
    fretOsc.start(now);
    fretOsc.stop(now + 0.048);

    const thudOsc = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thudOsc.type = 'sine';
    thudOsc.frequency.setValueAtTime(320, now);
    thudOsc.frequency.exponentialRampToValueAtTime(105, now + 0.036);
    thudGain.gain.setValueAtTime(vol * 0.85, now);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.044);
    thudOsc.connect(thudGain);
    thudGain.connect(ctx.destination);
    thudOsc.start(now);
    thudOsc.stop(now + 0.05);
  }

  /**
   * Realistic multi-bounce chrome fret collision series as the ball lands inside the pocket well.
   */
  playPocketCollision() {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const hits = [
      { delay: 0.0, freq: 2450, vol: 0.095 },
      { delay: 0.095, freq: 2100, vol: 0.07 },
      { delay: 0.19, freq: 1820, vol: 0.048 },
      { delay: 0.285, freq: 1560, vol: 0.028 },
    ];
    hits.forEach(({ delay, freq, vol }) => {
      const now = ctx.currentTime + delay;

      const fretOsc = ctx.createOscillator();
      const fretGain = ctx.createGain();
      fretOsc.type = 'triangle';
      fretOsc.frequency.setValueAtTime(freq, now);
      fretOsc.frequency.exponentialRampToValueAtTime(640, now + 0.036);
      fretGain.gain.setValueAtTime(vol, now);
      fretGain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      fretOsc.connect(fretGain);
      fretGain.connect(ctx.destination);
      fretOsc.start(now);
      fretOsc.stop(now + 0.05);

      const thudOsc = ctx.createOscillator();
      const thudGain = ctx.createGain();
      thudOsc.type = 'sine';
      thudOsc.frequency.setValueAtTime(340, now);
      thudOsc.frequency.exponentialRampToValueAtTime(110, now + 0.04);
      thudGain.gain.setValueAtTime(vol * 0.9, now);
      thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.048);
      thudOsc.connect(thudGain);
      thudGain.connect(ctx.destination);
      thudOsc.start(now);
      thudOsc.stop(now + 0.055);
    });
  }

  /**
   * Subtle luxury studio mic chime before authoritative dealer voice calls.
   */
  playDealerCue(type = 'call') {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const notes =
      type === 'win'
        ? [
            { freq: 392.0, delay: 0, dur: 0.28, gain: 0.055 },
            { freq: 523.25, delay: 0.055, dur: 0.34, gain: 0.05 },
          ]
        : [
            { freq: 293.66, delay: 0, dur: 0.2, gain: 0.045 },
            { freq: 440.0, delay: 0.05, dur: 0.24, gain: 0.038 },
          ];

    notes.forEach(({ freq, delay, dur, gain: peak }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + delay);
      gain.gain.setValueAtTime(0.001, now + delay);
      gain.gain.linearRampToValueAtTime(peak, now + delay + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + delay + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + dur + 0.02);
    });
  }

  playBallLaunch() {
    if (this.muted || typeof window === 'undefined') return;
    // Active drop-to-track sound in ball-launch.m4a starts at 0.185s after leading silence
    if (this._playBufferSlice(this.launchBuffer, 0.185, 1.48, 0.82)) {
      return;
    }
    try {
      const audio = new Audio('/audio/ball-launch.m4a');
      audio.volume = 0.8;
      audio.play().catch(() => {});
    } catch {
      // ignore playback restrictions
    }
  }

  playWinFanfare() {
    if (this.muted || typeof window === 'undefined') return;
    // Active winning audio in win-sound.m4a starts immediately (0.02s..1.75s)
    if (this._playBufferSlice(this.winBuffer, 0.02, 1.85, 0.72)) {
      return;
    }

    try {
      const audio = new Audio('/audio/win-sound.m4a');
      audio.volume = 0.7;
      audio.play().catch(() => {});
      return;
    } catch {
      // Fall through to synthesized fanfare if HTMLAudio fails
    }

    const ctx = this._ensureCtx();
    if (!ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const now = ctx.currentTime + idx * 0.085;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.065, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.48);
    });
  }
}

export const casinoAudio = new CasinoAudio();
