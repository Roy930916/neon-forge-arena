// audio.js — Complete Web Audio API Synthesized Skill SFX + Dynamic Street-Funk Comic BGM Engine (Zero External Assets!)

class SynthAudio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.bgmEnabled = true;
    this.masterGain = null;
    this.sfxGain = null;
    this.bgmGain = null;

    // Dynamic BGM sequencer state
    this.bgmMode = 'workshop'; // 'title' | 'workshop' | 'battle' | 'intense'
    this.bgmTimer = null;
    this.bgmStep = 0;
    this.userUnlocked = false;
  }

  ensureContext() {
    if (!this.enabled && !this.bgmEnabled) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.45;
      this.masterGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.enabled ? 0.9 : 0;
      this.sfxGain.connect(this.masterGain);

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = this.bgmEnabled ? 0.28 : 0;
      this.bgmGain.connect(this.masterGain);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.userUnlocked = true;
    if (this.bgmEnabled && !this.bgmTimer) {
      this.startBgmLoop();
    }
    return this.ctx;
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(this.enabled ? 0.9 : 0, this.ctx.currentTime, 0.02);
    }
    return this.enabled;
  }

  toggleBgm() {
    this.bgmEnabled = !this.bgmEnabled;
    if (this.bgmEnabled) {
      this.ensureContext();
      if (this.bgmGain && this.ctx) {
        this.bgmGain.gain.setTargetAtTime(0.28, this.ctx.currentTime, 0.04);
      }
      this.startBgmLoop();
    } else {
      if (this.bgmGain && this.ctx) {
        this.bgmGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04);
      }
      this.stopBgmLoop();
    }
    return this.bgmEnabled;
  }

  setBgmMode(mode) {
    if (this.bgmMode === mode) return;
    this.bgmMode = mode;
    if (this.bgmEnabled && this.userUnlocked) {
      this.stopBgmLoop();
      this.startBgmLoop();
    }
  }

  // ===== DYNAMIC STREET-FUNK / COMIC BGM SEQUENCER =====
  getBgmBpm() {
    if (this.bgmMode === 'intense') return 138;
    if (this.bgmMode === 'battle') return 124;
    return 104; // title / workshop chill street funk
  }

  startBgmLoop() {
    if (this.bgmTimer || !this.bgmEnabled || !this.ctx) return;
    const stepMs = (60 / this.getBgmBpm() / 4) * 1000; // 16th-note groove
    this.bgmTimer = setInterval(() => this.tickBgmStep(), Math.round(stepMs));
  }

  stopBgmLoop() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  tickBgmStep() {
    if (!this.bgmEnabled || !this.ctx || this.ctx.state !== 'running') return;
    const step = this.bgmStep % 16;
    const bar = Math.floor(this.bgmStep / 16) % 4;
    this.bgmStep += 1;

    const now = this.ctx.currentTime;
    const isBattle = this.bgmMode === 'battle' || this.bgmMode === 'intense';
    const isIntense = this.bgmMode === 'intense';

    // 1. Punchy Street Kick
    const kickPattern = isBattle ? [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0] : [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0];
    if (kickPattern[step]) {
      this.playBgmKick(now, isBattle ? 0.52 : 0.38);
    }

    // 2. Crisp Funk Snare / Clap on 4 & 12
    if (step === 4 || step === 12) {
      this.playBgmSnare(now, isBattle ? 0.3 : 0.2);
    }

    // 3. Hi-hat groove (double-time in intense mode)
    if (isIntense || step % 2 === 0 || (isBattle && step % 4 === 3)) {
      this.playBgmHat(now, step % 4 === 2 ? 0.14 : 0.08);
    }

    // 4. Bouncy Minor Pentatonic Bassline (E minor / G major street-comic vibe)
    const bassRoots = [82.41, 98.0, 110.0, 92.5]; // E2, G2, A2, F#2
    const root = bassRoots[bar];
    const bassPattern = isBattle
      ? [1, 0, 1.5, 0, 0, 1, 0, 1.189, 1, 0, 2, 0, 1.5, 0, 1.335, 0]
      : [1, 0, 0, 1.5, 0, 0, 1.189, 0, 1, 0, 0, 1.335, 0, 0, 1.5, 0];
    const bMult = bassPattern[step];
    if (bMult) {
      this.playBgmNote(now, root * bMult, isBattle ? 'sawtooth' : 'triangle', 0.14, isBattle ? 0.24 : 0.22, 620);
    }

    // 5. Catchy Comic Lead Synth Riff (battle & intense) or Chill Chord Stab (workshop)
    if (isBattle) {
      const leadNotes = [329.63, 0, 392.0, 440.0, 0, 493.88, 440.0, 392.0, 329.63, 0, 523.25, 0, 493.88, 440.0, 392.0, 0];
      const lf = leadNotes[step];
      if (lf && (bar % 2 === 0 || isIntense)) {
        this.playBgmNote(now, lf * (bar === 3 ? 1.122 : 1), 'square', 0.11, isIntense ? 0.13 : 0.1, 1600);
      }
    } else if (step === 0 || step === 6 || step === 10) {
      // Chill comic Rhodes stab
      const chord = [root * 4, root * 4.756, root * 5.993];
      chord.forEach((f) => this.playBgmNote(now, f, 'triangle', 0.22, 0.065, 1100));
    }
  }

  playBgmKick(t, vol) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, t);
    osc.frequency.exponentialRampToValueAtTime(38, t + 0.11);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    osc.connect(g);
    g.connect(this.bgmGain);
    osc.start(t);
    osc.stop(t + 0.14);
  }

  playBgmSnare(t, vol) {
    const dur = 0.09;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const flt = this.ctx.createBiquadFilter();
    flt.type = 'highpass';
    flt.frequency.value = 1400;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(this.bgmGain);
    src.start(t);
    src.stop(t + dur + 0.01);
  }

  playBgmHat(t, vol) {
    const dur = 0.035;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const flt = this.ctx.createBiquadFilter();
    flt.type = 'highpass';
    flt.frequency.value = 6500;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(this.bgmGain);
    src.start(t);
    src.stop(t + dur + 0.005);
  }

  playBgmNote(t, freq, type, dur, vol, cutoff = 1200) {
    const osc = this.ctx.createOscillator();
    const flt = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(cutoff, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(flt);
    flt.connect(g);
    g.connect(this.bgmGain);
    osc.start(t);
    osc.stop(t + dur + 0.015);
  }

  // ===== CORE SFX PRIMITIVES =====
  playTone({ type = 'sine', freqStart = 440, freqEnd = 220, duration = 0.12, volume = 0.3, delay = 0 }) {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freqStart), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playNoise({ duration = 0.15, volume = 0.25, filterFreq = 1200, filterType = 'bandpass', delay = 0 }) {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    source.start(now);
    source.stop(now + duration + 0.02);
  }

  // ===== UI & FEEDBACK SFX =====
  playUiClick() {
    this.playTone({ type: 'triangle', freqStart: 780, freqEnd: 1120, duration: 0.045, volume: 0.16 });
  }

  playWarning() {
    this.playTone({ type: 'sawtooth', freqStart: 220, freqEnd: 140, duration: 0.11, volume: 0.2 });
    this.playTone({ type: 'sawtooth', freqStart: 180, freqEnd: 110, duration: 0.12, volume: 0.18, delay: 0.07 });
  }

  playSlotRoll() {
    const notes = [520, 660, 784, 1046];
    notes.forEach((f, i) => {
      this.playTone({ type: 'square', freqStart: f, freqEnd: f * 1.12, duration: 0.045, volume: 0.14, delay: i * 0.032 });
    });
  }

  playCdReject() {
    this.playTone({ type: 'square', freqStart: 240, freqEnd: 150, duration: 0.055, volume: 0.18 });
    this.playTone({ type: 'square', freqStart: 190, freqEnd: 120, duration: 0.055, volume: 0.16, delay: 0.045 });
  }

  playReadyTick() {
    this.playTone({ type: 'square', freqStart: 523, freqEnd: 523, duration: 0.07, volume: 0.2 });
  }

  playFightStart() {
    this.playTone({ type: 'sawtooth', freqStart: 587, freqEnd: 880, duration: 0.14, volume: 0.28 });
    this.playTone({ type: 'square', freqStart: 880, freqEnd: 1175, duration: 0.2, volume: 0.24, delay: 0.06 });
  }

  // ===== ALL 5 SKILL CATEGORIES + MODIFIER SFX =====
  playProjectile(power = 0.5) {
    const base = 760 - power * 280;
    this.playTone({ type: 'sawtooth', freqStart: base, freqEnd: base * 0.34, duration: 0.1, volume: 0.24 });
    this.playTone({ type: 'triangle', freqStart: base * 1.5, freqEnd: base * 0.7, duration: 0.06, volume: 0.14 });
  }

  playRicochet() {
    this.playTone({ type: 'triangle', freqStart: 1180, freqEnd: 1920, duration: 0.065, volume: 0.2 });
  }

  playGrenadeThrow() {
    this.playTone({ type: 'sine', freqStart: 310, freqEnd: 690, duration: 0.14, volume: 0.2 });
    this.playNoise({ duration: 0.09, volume: 0.14, filterFreq: 1900, filterType: 'bandpass' });
  }

  playAoeCharge() {
    this.playTone({ type: 'sine', freqStart: 220, freqEnd: 560, duration: 0.22, volume: 0.18 });
  }

  playAoeBlast(sizeFactor = 0.5) {
    this.playTone({ type: 'sawtooth', freqStart: 190 - sizeFactor * 55, freqEnd: 36, duration: 0.26 + sizeFactor * 0.12, volume: 0.38 });
    this.playNoise({ duration: 0.24 + sizeFactor * 0.12, volume: 0.34, filterFreq: 650, filterType: 'lowpass' });
  }

  playDash() {
    this.playNoise({ duration: 0.12, volume: 0.24, filterFreq: 2200, filterType: 'bandpass' });
    this.playTone({ type: 'triangle', freqStart: 380, freqEnd: 1020, duration: 0.1, volume: 0.22 });
  }

  playDashSlash() {
    this.playNoise({ duration: 0.14, volume: 0.32, filterFreq: 3100, filterType: 'highpass' });
    this.playTone({ type: 'sawtooth', freqStart: 940, freqEnd: 240, duration: 0.13, volume: 0.28 });
  }

  playShieldUp() {
    this.playTone({ type: 'sine', freqStart: 320, freqEnd: 840, duration: 0.18, volume: 0.26 });
    this.playTone({ type: 'triangle', freqStart: 640, freqEnd: 1280, duration: 0.16, volume: 0.2, delay: 0.03 });
  }

  playSummon() {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((f, i) => {
      this.playTone({ type: 'triangle', freqStart: f, freqEnd: f * 1.05, duration: 0.08, volume: 0.18, delay: i * 0.035 });
    });
  }

  playMinionShot() {
    this.playTone({ type: 'square', freqStart: 980, freqEnd: 460, duration: 0.055, volume: 0.12 });
  }

  // ===== IMPACT, COMBO, PROPS & MATCH SFX =====
  playHit(damage = 25) {
    const heavy = Math.min(1, damage / 65);
    this.playTone({ type: 'square', freqStart: 540 - heavy * 180, freqEnd: 88, duration: 0.065 + heavy * 0.055, volume: 0.28 + heavy * 0.16 });
    this.playTone({ type: 'triangle', freqStart: 1200, freqEnd: 260, duration: 0.035, volume: 0.22 });
    this.playNoise({ duration: 0.05 + heavy * 0.04, volume: 0.22 + heavy * 0.16, filterFreq: 2600, filterType: 'highpass' });
  }

  playKill() {
    this.playNoise({ duration: 0.28, volume: 0.44, filterFreq: 1100, filterType: 'lowpass' });
    this.playTone({ type: 'sawtooth', freqStart: 280, freqEnd: 42, duration: 0.3, volume: 0.4 });
    this.playTone({ type: 'square', freqStart: 587, freqEnd: 1174, duration: 0.14, volume: 0.22, delay: 0.06 });
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      this.playTone({ type: 'triangle', freqStart: f, freqEnd: f * 1.01, duration: 0.24, volume: 0.25, delay: i * 0.09 });
    });
  }

  playDefeat() {
    const notes = [392, 349.23, 311.13, 261.63];
    notes.forEach((f, i) => {
      this.playTone({ type: 'sawtooth', freqStart: f, freqEnd: f * 0.96, duration: 0.28, volume: 0.2, delay: i * 0.11 });
    });
  }

  playCombo() {
    this.playTone({ type: 'square', freqStart: 587, freqEnd: 1175, duration: 0.09, volume: 0.26 });
    this.playTone({ type: 'triangle', freqStart: 880, freqEnd: 1568, duration: 0.14, volume: 0.24, delay: 0.055 });
  }

  playParry() {
    this.playTone({ type: 'square', freqStart: 1320, freqEnd: 2200, duration: 0.09, volume: 0.3 });
    this.playNoise({ duration: 0.07, volume: 0.22, filterFreq: 3400, filterType: 'highpass' });
  }

  playBarrelBoom() {
    this.playTone({ type: 'sawtooth', freqStart: 150, freqEnd: 32, duration: 0.36, volume: 0.44 });
    this.playNoise({ duration: 0.32, volume: 0.42, filterFreq: 540, filterType: 'lowpass' });
  }

  playBoostPad() {
    this.playTone({ type: 'triangle', freqStart: 320, freqEnd: 1240, duration: 0.16, volume: 0.24 });
    this.playNoise({ duration: 0.12, volume: 0.16, filterFreq: 2400, filterType: 'bandpass' });
  }

  playAirdrop() {
    const notes = [523, 784, 1046];
    notes.forEach((f, i) => {
      this.playTone({ type: 'triangle', freqStart: f, freqEnd: f * 1.04, duration: 0.12, volume: 0.22, delay: i * 0.05 });
    });
  }

  playFinishSlowmo() {
    this.playTone({ type: 'sawtooth', freqStart: 420, freqEnd: 58, duration: 0.42, volume: 0.36 });
    this.playNoise({ duration: 0.28, volume: 0.32, filterFreq: 780, filterType: 'lowpass' });
  }

  // ===== 5 ANIME SIGNATURE MECHANIC SFX =====
  playBeamFire() {
    this.playTone({ type: 'sawtooth', freqStart: 140, freqEnd: 680, duration: 0.24, volume: 0.36 });
    this.playTone({ type: 'square', freqStart: 880, freqEnd: 220, duration: 0.34, volume: 0.26, delay: 0.04 });
    this.playNoise({ duration: 0.3, volume: 0.3, filterFreq: 1600, filterType: 'bandpass' });
  }

  playTimeStop() {
    // Classic bass drop + inverted time-halt ring!
    this.playTone({ type: 'sawtooth', freqStart: 460, freqEnd: 36, duration: 0.45, volume: 0.44 });
    this.playTone({ type: 'sine', freqStart: 920, freqEnd: 140, duration: 0.38, volume: 0.24, delay: 0.03 });
  }

  playIaidoSnap() {
    // Crisp metallic sheath-click + triple slash burst!
    this.playTone({ type: 'triangle', freqStart: 2200, freqEnd: 3400, duration: 0.05, volume: 0.28 });
    this.playNoise({ duration: 0.14, volume: 0.34, filterFreq: 3800, filterType: 'highpass', delay: 0.03 });
    this.playTone({ type: 'sawtooth', freqStart: 1200, freqEnd: 260, duration: 0.14, volume: 0.28, delay: 0.04 });
  }

  playVortex() {
    this.playTone({ type: 'sine', freqStart: 260, freqEnd: 95, duration: 0.32, volume: 0.26 });
    this.playTone({ type: 'triangle', freqStart: 180, freqEnd: 390, duration: 0.26, volume: 0.18, delay: 0.05 });
  }

  // ===== ULTIMATE (Q) SFX =====
  playUltReady() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      this.playTone({ type: 'square', freqStart: f, freqEnd: f * 1.03, duration: 0.11, volume: 0.2, delay: i * 0.045 });
    });
  }

  playUltCutIn() {
    // Dramatic anime slash whoosh + sub-bass impact!
    this.playTone({ type: 'sawtooth', freqStart: 160, freqEnd: 46, duration: 0.36, volume: 0.44 });
    this.playTone({ type: 'square', freqStart: 980, freqEnd: 260, duration: 0.22, volume: 0.24, delay: 0.02 });
    this.playNoise({ duration: 0.26, volume: 0.34, filterFreq: 1800, filterType: 'bandpass' });
  }

  playUltMeteor() {
    this.playTone({ type: 'sawtooth', freqStart: 120, freqEnd: 28, duration: 0.52, volume: 0.48 });
    this.playNoise({ duration: 0.45, volume: 0.46, filterFreq: 480, filterType: 'lowpass' });
  }

  playUltAwaken() {
    const notes = [220, 330, 440, 659.25, 880];
    notes.forEach((f, i) => {
      this.playTone({ type: 'sawtooth', freqStart: f, freqEnd: f * 1.15, duration: 0.18, volume: 0.22, delay: i * 0.05 });
    });
    this.playNoise({ duration: 0.32, volume: 0.28, filterFreq: 1400, filterType: 'bandpass' });
  }

  // ===== S-TIER SKILLS: MELEE SLASH & TETHER CHAIN SFX =====
  playMeleeSlash(heavy = 0.5) {
    this.playNoise({ duration: 0.13 + heavy * 0.06, volume: 0.32, filterFreq: 2400 - heavy * 700, filterType: 'bandpass' });
    this.playTone({ type: 'sawtooth', freqStart: 560 - heavy * 140, freqEnd: 130, duration: 0.14, volume: 0.24 });
  }

  playMeleeDeflect() {
    // Razor-sharp metallic katana clang!
    this.playTone({ type: 'triangle', freqStart: 1900, freqEnd: 3100, duration: 0.09, volume: 0.34 });
    this.playTone({ type: 'square', freqStart: 1180, freqEnd: 1760, duration: 0.14, volume: 0.22, delay: 0.02 });
    this.playNoise({ duration: 0.08, volume: 0.24, filterFreq: 4200, filterType: 'highpass' });
  }

  playChainFire() {
    // Rattling metallic chain launch!
    this.playTone({ type: 'square', freqStart: 780, freqEnd: 420, duration: 0.1, volume: 0.22 });
    this.playNoise({ duration: 0.12, volume: 0.26, filterFreq: 3100, filterType: 'highpass' });
    this.playTone({ type: 'triangle', freqStart: 1320, freqEnd: 940, duration: 0.07, volume: 0.18, delay: 0.04 });
  }

  playChainLatch() {
    // Heavy anchor clank + pull zip!
    this.playTone({ type: 'sawtooth', freqStart: 320, freqEnd: 880, duration: 0.16, volume: 0.32 });
    this.playTone({ type: 'square', freqStart: 1450, freqEnd: 620, duration: 0.08, volume: 0.24 });
  }

  playClapSwap() {
    // Iconic crisp palm CLAP + space-warp chime (Boogie Woogie!)
    this.playNoise({ duration: 0.07, volume: 0.44, filterFreq: 1900, filterType: 'bandpass' });
    this.playTone({ type: 'sine', freqStart: 660, freqEnd: 1480, duration: 0.14, volume: 0.26, delay: 0.02 });
    this.playTone({ type: 'triangle', freqStart: 1480, freqEnd: 520, duration: 0.14, volume: 0.22, delay: 0.06 });
  }

  playChainSnap() {
    this.playTone({ type: 'sawtooth', freqStart: 420, freqEnd: 80, duration: 0.22, volume: 0.38 });
    this.playNoise({ duration: 0.18, volume: 0.35, filterFreq: 1200, filterType: 'bandpass' });
  }
}

export const audio = new SynthAudio();
