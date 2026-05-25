window.ER = window.ER || {};

class AudioManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.masterVolume = 0.4;
    this.isMuted = false;
    this._unlocked = false;
    this._pendingPlay = [];
    // BGM
    this._bgmPlaying = false;
    this._bgmType = null;
    this._bgmGain = null;
    this._bgmNextStart = 0;
    this._bgmLoopTimer = null;
    this._pendingBgm = null;

    // Unlock on first interaction
    const unlock = () => {
      if (this._unlocked) return;
      this._init();
      this._unlocked = true;
      document.removeEventListener('keydown', unlock);
      document.removeEventListener('mousedown', unlock);
      document.removeEventListener('touchstart', unlock);
      this._pendingPlay.forEach(fn => fn());
      this._pendingPlay = [];
      if (this._pendingBgm) { const pb = this._pendingBgm; this._pendingBgm = null; this.startBgm(pb); }
    };
    document.addEventListener('keydown', unlock);
    document.addEventListener('mousedown', unlock);
    document.addEventListener('touchstart', unlock);
  }

  _init() {
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.isMuted ? 0 : this.masterVolume;
    this.masterGain.connect(this.ctx.destination);
  }

  _gain(value, time) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(value, time);
    g.connect(this.masterGain);
    return g;
  }

  _osc(type, freq, start, end, gainVal, gainDecay) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t + start);
    gain.gain.setValueAtTime(gainVal, t + start);
    gain.gain.exponentialRampToValueAtTime(0.001, t + start + gainDecay);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t + start);
    osc.stop(t + start + gainDecay + 0.05);
  }

  _noise(duration, cutoff, gainVal) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const bufLen = this.ctx.sampleRate * duration;
    const buf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i=0; i<bufLen; i++) data[i] = Math.random()*2-1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(gainVal, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(t);
    src.stop(t + duration);
  }

  play(name) {
    if (!this._unlocked) {
      this._pendingPlay.push(() => this.play(name));
      return;
    }
    if (!this.ctx) return;
    try {
      switch(name) {
        case 'sword_swing':   this._swordSwing(); break;
        case 'sword_hit':     this._swordHit(false); break;
        case 'sword_hit_heavy': this._swordHit(true); break;
        case 'block':         this._block(); break;
        case 'dodge':         this._dodge(); break;
        case 'hurt':          this._hurt(); break;
        case 'death':         this._death(); break;
        case 'grace_activate': this._graceActivate(); break;
        case 'flask_use':     this._flaskUse(); break;
        case 'rune_collect':  this._runeCollect(); break;
        case 'enemy_death':   this._enemyDeath(); break;
        case 'boss_roar':     this._bossRoar(); break;
        case 'level_up':      this._levelUp(); break;
        case 'footstep':      this._footstep(); break;
        case 'menu_select':   this._menuSelect(); break;
        case 'menu_confirm':  this._menuConfirm(); break;
        case 'parry':         this._parry(); break;
        case 'critical':      this._critical(); break;
        case 'fog_wall':      this._fogWall(); break;
        case 'stamina_empty': this._staminaEmpty(); break;
      }
    } catch(e) {}
  }

  _swordSwing() {
    this._noise(0.15, 3000, 0.3);
    this._osc('sawtooth', 200, 0, 0.1, 0.1, 0.12);
  }
  _swordHit(heavy) {
    this._noise(heavy?0.2:0.12, heavy?800:1500, heavy?0.5:0.35);
    this._osc('square', heavy?60:80, 0, 0, heavy?0.25:0.15, heavy?0.25:0.15);
  }
  _block() {
    this._osc('square', 220, 0, 0, 0.3, 0.08);
    this._osc('square', 330, 0, 0, 0.2, 0.06);
    this._noise(0.1, 5000, 0.2);
  }
  _dodge() {
    this._noise(0.12, 2000, 0.15);
    this._osc('sine', 150, 0, 0, 0.1, 0.1);
  }
  _hurt() {
    this._noise(0.15, 500, 0.4);
    this._osc('sawtooth', 120, 0, 0, 0.2, 0.18);
  }
  _death() {
    this._osc('sine', 80, 0, 0, 0.3, 2.0);
    this._osc('sine', 60, 0.1, 0, 0.2, 1.8);
    this._noise(0.4, 300, 0.2);
  }
  _graceActivate() {
    [0, 0.08, 0.16, 0.24].forEach((delay, i) => {
      const freq = [523, 659, 784, 1047][i];
      this._osc('sine', freq, delay, 0, 0.25, 0.8);
    });
  }
  _flaskUse() {
    this._noise(0.08, 4000, 0.2);
    this._osc('sine', 440, 0, 0, 0.15, 0.3);
    this._osc('sine', 880, 0.05, 0, 0.1, 0.25);
  }
  _runeCollect() {
    this._osc('sine', 880, 0, 0, 0.2, 0.15);
    this._osc('sine', 1320, 0.05, 0, 0.15, 0.12);
    this._osc('sine', 1760, 0.1, 0, 0.1, 0.1);
  }
  _enemyDeath() {
    this._noise(0.25, 400, 0.35);
    this._osc('sawtooth', 80, 0, 0, 0.2, 0.3);
  }
  _bossRoar() {
    for (let i=0; i<3; i++) {
      this._osc('sawtooth', 60+i*20, i*0.05, 0, 0.3, 0.6);
    }
    this._noise(0.5, 200, 0.4);
  }
  _levelUp() {
    [0, 0.1, 0.2, 0.35].forEach((delay, i) => {
      const freq = [392, 494, 587, 784][i];
      this._osc('sine', freq, delay, 0, 0.2, 0.5);
    });
  }
  _footstep() {
    this._noise(0.06, 600, 0.12);
  }
  _menuSelect() {
    this._osc('sine', 440, 0, 0, 0.1, 0.08);
  }
  _menuConfirm() {
    this._osc('sine', 587, 0, 0, 0.12, 0.1);
    this._osc('sine', 880, 0.04, 0, 0.1, 0.08);
  }
  _parry() {
    this._osc('square', 660, 0, 0, 0.35, 0.05);
    this._osc('square', 990, 0, 0, 0.25, 0.04);
    this._noise(0.08, 8000, 0.3);
  }
  _critical() {
    this._noise(0.08, 2000, 0.2);
    this._osc('sawtooth', 110, 0, 0, 0.3, 0.12);
    this._osc('sine', 220, 0.02, 0, 0.2, 0.2);
  }
  _fogWall() {
    for (let i=0; i<5; i++) {
      this._osc('sine', 200+i*30, i*0.08, 0, 0.2, 0.5);
    }
    this._noise(0.6, 300, 0.25);
  }
  _staminaEmpty() {
    this._osc('square', 100, 0, 0, 0.2, 0.15);
  }

  // ==================== BGM SYSTEM ====================

  startBgm(type) {
    if (!this._unlocked) { this._pendingBgm = type; return; }
    if (!this.ctx) return;
    if (this._bgmType === type && this._bgmPlaying) return;
    this._stopBgmNow();
    this._bgmType = type;
    this._bgmPlaying = true;
    this._bgmGain = this.ctx.createGain();
    this._bgmGain.connect(this.masterGain);
    const now = this.ctx.currentTime;
    this._bgmGain.gain.setValueAtTime(0, now);
    this._bgmGain.gain.linearRampToValueAtTime(0.18, now + 2.0);
    this._bgmNextStart = now + 0.05;
    this._bgmScheduleLoop();
  }

  stopBgm(fadeTime = 1.0) {
    if (!this._bgmPlaying) return;
    this._bgmPlaying = false;
    if (this._bgmLoopTimer) { clearTimeout(this._bgmLoopTimer); this._bgmLoopTimer = null; }
    if (this._bgmGain && this.ctx) {
      const now = this.ctx.currentTime;
      this._bgmGain.gain.cancelScheduledValues(now);
      this._bgmGain.gain.setValueAtTime(this._bgmGain.gain.value, now);
      this._bgmGain.gain.linearRampToValueAtTime(0, now + fadeTime);
      const g = this._bgmGain;
      setTimeout(() => { try { g.disconnect(); } catch(e) {} }, (fadeTime + 0.3) * 1000);
    }
    this._bgmGain = null;
    this._bgmType = null;
  }

  _stopBgmNow() {
    if (this._bgmLoopTimer) { clearTimeout(this._bgmLoopTimer); this._bgmLoopTimer = null; }
    if (this._bgmGain) { try { this._bgmGain.disconnect(); } catch(e) {} this._bgmGain = null; }
    this._bgmPlaying = false;
    this._bgmType = null;
  }

  _bgmScheduleLoop() {
    if (!this._bgmPlaying || !this._bgmGain) return;
    const now = this.ctx.currentTime;
    const phraseLen = this._bgmGetPhraseLen();
    while (this._bgmNextStart < now + 2.5) {
      this._bgmSchedulePhrase(this._bgmNextStart);
      this._bgmNextStart += phraseLen;
    }
    const delay = Math.max(100, (phraseLen / 2) * 1000);
    this._bgmLoopTimer = setTimeout(() => this._bgmScheduleLoop(), delay);
  }

  _bgmGetPhraseLen() {
    if (this._bgmType === 'boss')    return 2.5;
    if (this._bgmType === 'dungeon') return 9.6;
    return 8.0;
  }

  _bgmSchedulePhrase(startTime) {
    switch(this._bgmType) {
      case 'explore': this._bgmPhraseExplore(startTime); break;
      case 'boss':    this._bgmPhraseBoss(startTime);    break;
      case 'dungeon': this._bgmPhraseDungeon(startTime); break;
    }
  }

  _bgmNote(freq, start, duration, gain, type = 'triangle') {
    if (!this._bgmGain || !this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const g   = this.ctx.createGain();
      osc.type  = type;
      osc.frequency.setValueAtTime(freq, start);
      g.gain.setValueAtTime(0, start);
      g.gain.linearRampToValueAtTime(gain, start + Math.min(0.08, duration * 0.15));
      g.gain.setValueAtTime(gain, start + duration * 0.75);
      g.gain.linearRampToValueAtTime(0, start + duration);
      osc.connect(g);
      g.connect(this._bgmGain);
      osc.start(start);
      osc.stop(start + duration + 0.05);
    } catch(e) {}
  }

  _bgmNoiseHit(start, duration, gain, cutoff) {
    if (!this._bgmGain || !this.ctx) return;
    try {
      const bufLen = Math.ceil(this.ctx.sampleRate * duration);
      const buf    = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
      const data   = buf.getChannelData(0);
      for (let i = 0; i < bufLen; i++) data[i] = Math.random() * 2 - 1;
      const src    = this.ctx.createBufferSource();
      src.buffer   = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type  = 'lowpass';
      filter.frequency.value = cutoff;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(gain, start);
      g.gain.exponentialRampToValueAtTime(0.001, start + duration);
      src.connect(filter); filter.connect(g); g.connect(this._bgmGain);
      src.start(start);
      src.stop(start + duration + 0.02);
    } catch(e) {}
  }

  // Explore BGM — slow, melancholic, 60 BPM, D minor
  _bgmPhraseExplore(t) {
    const B = 1.0;
    this._bgmNote(73.4,  t,         4*B,   0.18, 'sine');
    this._bgmNote(65.4,  t + 4*B,   4*B,   0.15, 'sine');
    this._bgmNote(147.0, t,         3.5*B, 0.07, 'triangle');
    this._bgmNote(175.0, t,         3.5*B, 0.05, 'triangle');
    this._bgmNote(220.0, t,         3.5*B, 0.04, 'triangle');
    this._bgmNote(131.0, t + 4*B,   3.5*B, 0.07, 'triangle');
    this._bgmNote(165.0, t + 4*B,   3.5*B, 0.05, 'triangle');
    this._bgmNote(196.0, t + 4*B,   3.5*B, 0.04, 'triangle');
    this._bgmNote(220.0, t + 0.5*B, 0.8*B, 0.11, 'triangle');
    this._bgmNote(196.0, t + 1.5*B, 0.7*B, 0.09, 'triangle');
    this._bgmNote(175.0, t + 2.2*B, 1.0*B, 0.12, 'triangle');
    this._bgmNote(147.0, t + 3.5*B, 1.5*B, 0.13, 'triangle');
    this._bgmNote(131.0, t + 5.2*B, 0.6*B, 0.09, 'triangle');
    this._bgmNote(147.0, t + 6.0*B, 0.8*B, 0.11, 'triangle');
    this._bgmNote(175.0, t + 7.0*B, 1.0*B, 0.11, 'triangle');
  }

  // Boss BGM — intense, 96 BPM, dissonant chords + percussion
  _bgmPhraseBoss(t) {
    const B = 60 / 96;
    this._bgmNote(55.0,  t,          0.25*B, 0.30, 'sawtooth');
    this._bgmNote(55.0,  t + B,      0.25*B, 0.30, 'sawtooth');
    this._bgmNote(55.0,  t + 1.5*B,  0.22*B, 0.25, 'sawtooth');
    this._bgmNote(49.0,  t + 2*B,    0.45*B, 0.32, 'sawtooth');
    this._bgmNote(55.0,  t + 3*B,    0.22*B, 0.28, 'sawtooth');
    this._bgmNote(41.2,  t + 3.5*B,  0.35*B, 0.28, 'sawtooth');
    this._bgmNote(110.0, t,          1.8*B,  0.05, 'sawtooth');
    this._bgmNote(138.6, t,          1.8*B,  0.04, 'sawtooth');
    this._bgmNote(164.8, t,          1.8*B,  0.03, 'sawtooth');
    this._bgmNote(98.0,  t + 2*B,    1.8*B,  0.05, 'sawtooth');
    this._bgmNote(123.5, t + 2*B,    1.8*B,  0.04, 'sawtooth');
    this._bgmNote(155.6, t + 2*B,    1.8*B,  0.03, 'sawtooth');
    this._bgmNoiseHit(t,          0.12, 0.28, 120);
    this._bgmNoiseHit(t + B,      0.08, 0.18, 4500);
    this._bgmNoiseHit(t + 1.5*B,  0.06, 0.12, 2000);
    this._bgmNoiseHit(t + 2*B,    0.12, 0.28, 120);
    this._bgmNoiseHit(t + 3*B,    0.08, 0.18, 4500);
  }

  // Dungeon BGM — dark, atmospheric, 50 BPM
  _bgmPhraseDungeon(t) {
    const B = 1.2;
    this._bgmNote(41.2,  t,           4*B,   0.20, 'sine');
    this._bgmNote(36.7,  t + 4*B,     4*B,   0.15, 'sine');
    this._bgmNote(20.6,  t,           8*B,   0.10, 'sine');
    this._bgmNote(82.4,  t,           3.8*B, 0.06, 'triangle');
    this._bgmNote(73.4,  t + 4*B,     3.8*B, 0.06, 'triangle');
    this._bgmNote(164.8, t + 1*B,     1.5*B, 0.07, 'triangle');
    this._bgmNote(155.6, t + 3*B,     1.0*B, 0.06, 'triangle');
    this._bgmNote(146.8, t + 5*B,     0.8*B, 0.07, 'triangle');
    this._bgmNote(130.8, t + 6.5*B,   1.5*B, 0.08, 'triangle');
    this._bgmNoiseHit(t + 2*B, 0.5, 0.10, 180);
    this._bgmNoiseHit(t + 6*B, 0.6, 0.12, 140);
  }

  setMasterVolume(v) {
    this.masterVolume = v;
    if (this.masterGain) this.masterGain.gain.value = this.isMuted ? 0 : v;
  }
  toggleMute() {
    this.isMuted = !this.isMuted;
    if (this.masterGain) this.masterGain.gain.value = this.isMuted ? 0 : this.masterVolume;
  }
}

ER.audio = new AudioManager();
