/* ==========================================================================
   DASARA UTSAV QUEST – THE FESTIVAL ADVENTURE
   Complete HTML5 Canvas 2D Adventure Game (Vanilla JS, Web Audio API)
   ========================================================================== */

(() => {
  'use strict';

  // Logical canvas resolution (responsive via CSS aspect-ratio + DPR scaling)
  const W = 1024;
  const H = 640;

  // LocalStorage keys
  const STORE_KEYS = {
    highScore: 'dasara_utsav_high_score_v1',
    muted: 'dasara_utsav_muted_v1',
    badges: 'dasara_utsav_badges_v1'
  };

  // Achievements catalog
  const BADGE_DEFS = [
    {
      id: 'flower_gatherer',
      icon: '🌼',
      name: 'Flower Gatherer',
      desc: 'Collect all marigold flowers in Level 1.'
    },
    {
      id: 'combo_spark',
      icon: '⚡',
      name: 'Combo Spark',
      desc: 'Reach a 3x collection combo streak.'
    },
    {
      id: 'festival_organizer',
      icon: '🏮',
      name: 'Festival Organizer',
      desc: 'Complete Level 1: Festival Preparation.'
    },
    {
      id: 'master_decorator',
      icon: '🦚',
      name: 'Master Decorator',
      desc: 'Complete all 9 decorations in Level 2.'
    },
    {
      id: 'shami_seeker',
      icon: '🏹',
      name: 'Shami Seeker',
      desc: 'Gather all 5 sacred artifacts in Level 3.'
    },
    {
      id: 'vijayadashami_champion',
      icon: '👑',
      name: 'Utsav Champion',
      desc: 'Unlock the Grand Vijayadashami Celebration.'
    }
  ];

  // Safe localStorage helpers
  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore storage quota/privacy restrictions
    }
  }

  // Clamp / distance helpers
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
  const rand = (min, max) => Math.random() * (max - min) + min;
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  /* ========================================================================
     AUDIO ENGINE – Procedural Indian-Pentatonic Festive Music & SFX
     ======================================================================== */
  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.musicGain = null;
      this.sfxGain = null;
      this.muted = Boolean(loadJSON(STORE_KEYS.muted, false));
      this.musicTimer = null;
      this.musicStep = 0;
      this.mode = 'home'; // 'home' | 'play' | 'finale'
      this.droneOsc = null;
    }

    unlock() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.musicGain = this.ctx.createGain();
        this.sfxGain = this.ctx.createGain();
        this.musicGain.gain.value = 0.2;
        this.sfxGain.gain.value = 0.4;
        this.musicGain.connect(this.masterGain);
        this.sfxGain.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);
        this.applyMute();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this.startMusic();
    }

    applyMute() {
      if (!this.masterGain || !this.ctx) return;
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.85, this.ctx.currentTime, 0.04);
    }

    toggleMute() {
      this.muted = !this.muted;
      saveJSON(STORE_KEYS.muted, this.muted);
      this.unlock();
      this.applyMute();
      return this.muted;
    }

    setMode(mode) {
      this.mode = mode;
    }

    startMusic() {
      if (this.musicTimer || !this.ctx) return;
      // Bhupali-inspired festive pentatonic scale (C D E G A C5 D5 E5)
      const calmPattern = [261.63, 329.63, 392.0, 440.0, 523.25, 440.0, 392.0, 329.63, 293.66, 392.0, 440.0, 392.0, 329.63, 293.66, 261.63, 0];
      const finalePattern = [392.0, 440.0, 523.25, 659.25, 587.33, 523.25, 440.0, 523.25, 659.25, 587.33, 659.25, 783.99, 659.25, 523.25, 440.0, 523.25];

      this.musicTimer = setInterval(() => {
        if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
        const now = this.ctx.currentTime;
        const pattern = this.mode === 'finale' ? finalePattern : calmPattern;
        const freq = pattern[this.musicStep % pattern.length];

        // Gentle drone on beat 0 & 8
        if (this.musicStep % 8 === 0) {
          this.playTone(130.81, 'triangle', 1.7, 0.11, this.musicGain, 0.08);
          this.playTone(196.0, 'sine', 1.7, 0.06, this.musicGain, 0.08);
        }

        // Soft plucked melody note
        if (freq > 0) {
          this.playTone(freq, this.mode === 'finale' ? 'triangle' : 'sine', 0.34, this.mode === 'finale' ? 0.15 : 0.11, this.musicGain, 0.015);
          if (this.mode === 'finale' && this.musicStep % 2 === 0) {
            this.playTone(freq * 1.5, 'sine', 0.18, 0.05, this.musicGain, 0.01);
          }
        }

        // Subtle dholak-like pulse during play & finale
        if (this.mode !== 'home') {
          if (this.musicStep % 4 === 0) {
            this.playDrum(118, 0.14, 0.11);
          } else if (this.musicStep % 4 === 2) {
            this.playDrum(195, 0.08, 0.06);
          }
        }

        this.musicStep++;
      }, 290);
    }

    playTone(freq, type, dur, vol, dest, attack = 0.01) {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    playDrum(freq, dur, vol) {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.45, now + dur);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    click() {
      this.unlock();
      this.playTone(620, 'triangle', 0.08, 0.18, this.sfxGain, 0.005);
      this.playTone(880, 'sine', 0.09, 0.1, this.sfxGain, 0.005);
    }

    collect(combo = 1) {
      this.unlock();
      const base = 523.25 * Math.pow(1.06, Math.min(combo - 1, 6));
      this.playTone(base, 'sine', 0.22, 0.25, this.sfxGain, 0.006);
      setTimeout(() => this.playTone(base * 1.25, 'triangle', 0.28, 0.2, this.sfxGain, 0.006), 65);
    }

    place() {
      this.unlock();
      [440, 554.37, 659.25].forEach((f, i) => {
        setTimeout(() => this.playTone(f, 'triangle', 0.26, 0.2, this.sfxGain, 0.008), i * 55);
      });
    }

    wrong() {
      this.unlock();
      this.playTone(190, 'sawtooth', 0.16, 0.14, this.sfxGain, 0.008);
      setTimeout(() => this.playTone(150, 'sawtooth', 0.2, 0.12, this.sfxGain, 0.008), 80);
    }

    bell() {
      this.unlock();
      this.playTone(587.33, 'sine', 0.9, 0.25, this.sfxGain, 0.004);
      this.playTone(1174.66, 'sine', 0.65, 0.1, this.sfxGain, 0.004);
    }

    levelUp() {
      this.unlock();
      [392, 493.88, 587.33, 783.99].forEach((f, i) => {
        setTimeout(() => this.playTone(f, 'triangle', 0.42, 0.24, this.sfxGain, 0.01), i * 95);
      });
    }

    badge() {
      this.unlock();
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        setTimeout(() => this.playTone(f, 'sine', 0.35, 0.2, this.sfxGain, 0.008), i * 70);
      });
    }

    fireworkBurst() {
      if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const bufferSize = this.ctx.sampleRate * 0.28;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 2.2);
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(rand(900, 1800), now);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      noise.start(now);
    }
  }

  /* ========================================================================
     DOM REFERENCES
     ======================================================================== */
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  const ui = {
    hud: document.getElementById('hud'),
    hudLevelNum: document.getElementById('hudLevelNum'),
    hudLevelName: document.getElementById('hudLevelName'),
    hudProgressLabel: document.getElementById('hudProgressLabel'),
    hudProgressCount: document.getElementById('hudProgressCount'),
    hudProgressFill: document.getElementById('hudProgressFill'),
    scoreStat: document.getElementById('scoreStat'),
    hudScore: document.getElementById('hudScore'),
    comboStat: document.getElementById('comboStat'),
    hudCombo: document.getElementById('hudCombo'),
    hudHighScore: document.getElementById('hudHighScore'),
    badgeCount: document.getElementById('badgeCount'),
    btnBadges: document.getElementById('btnBadges'),
    btnSoundHud: document.getElementById('btnSoundHud'),
    soundIconHud: document.getElementById('soundIconHud'),
    btnPause: document.getElementById('btnPause'),
    btnRestartHud: document.getElementById('btnRestartHud'),

    objectiveStrip: document.getElementById('objectiveStrip'),
    interactPrompt: document.getElementById('interactPrompt'),
    decorPalette: document.getElementById('decorPalette'),
    palFlower: document.getElementById('palFlower'),
    palLight: document.getElementById('palLight'),
    palDecor: document.getElementById('palDecor'),
    palFlowerCount: document.getElementById('palFlowerCount'),
    palLightCount: document.getElementById('palLightCount'),
    palDecorCount: document.getElementById('palDecorCount'),

    touchControls: document.getElementById('touchControls'),
    btnTouchAction: document.getElementById('btnTouchAction'),
    toastStack: document.getElementById('toastStack'),

    homeOverlay: document.getElementById('homeOverlay'),
    homeHighScore: document.getElementById('homeHighScore'),
    btnSoundHome: document.getElementById('btnSoundHome'),
    soundIconHome: document.getElementById('soundIconHome'),
    soundLabelHome: document.getElementById('soundLabelHome'),
    btnStartGame: document.getElementById('btnStartGame'),
    btnHowToPlay: document.getElementById('btnHowToPlay'),

    levelBanner: document.getElementById('levelBanner'),
    bannerKicker: document.getElementById('bannerKicker'),
    bannerTitle: document.getElementById('bannerTitle'),
    bannerSub: document.getElementById('bannerSub'),

    howToModal: document.getElementById('howToModal'),
    btnCloseHowTo: document.getElementById('btnCloseHowTo'),
    btnGotIt: document.getElementById('btnGotIt'),

    badgesModal: document.getElementById('badgesModal'),
    badgesGrid: document.getElementById('badgesGrid'),
    btnCloseBadges: document.getElementById('btnCloseBadges'),
    btnCloseBadgesFooter: document.getElementById('btnCloseBadgesFooter'),

    pauseModal: document.getElementById('pauseModal'),
    pauseLevelInfo: document.getElementById('pauseLevelInfo'),
    btnResume: document.getElementById('btnResume'),
    btnRestartLevel: document.getElementById('btnRestartLevel'),
    btnRestartFull: document.getElementById('btnRestartFull'),
    btnHomeFromPause: document.getElementById('btnHomeFromPause'),

    levelCompleteModal: document.getElementById('levelCompleteModal'),
    lvlDoneIcon: document.getElementById('lvlDoneIcon'),
    lvlDoneKicker: document.getElementById('lvlDoneKicker'),
    lvlDoneTitle: document.getElementById('lvlDoneTitle'),
    lvlDoneDesc: document.getElementById('lvlDoneDesc'),
    lvlDoneStats: document.getElementById('lvlDoneStats'),
    btnNextLevel: document.getElementById('btnNextLevel'),
    btnNextLevelLabel: document.getElementById('btnNextLevelLabel'),

    finaleOverlay: document.getElementById('finaleOverlay'),
    newBestRibbon: document.getElementById('newBestRibbon'),
    finaleFinalScore: document.getElementById('finaleFinalScore'),
    finaleHighScore: document.getElementById('finaleHighScore'),
    finaleTime: document.getElementById('finaleTime'),
    finaleBadgesCount: document.getElementById('finaleBadgesCount'),
    finaleBadgesRow: document.getElementById('finaleBadgesRow'),
    btnPlayAgain: document.getElementById('btnPlayAgain'),
    btnFinaleHome: document.getElementById('btnFinaleHome')
  };

  /* ========================================================================
     GAME STATE
     ======================================================================== */
  const audio = new AudioEngine();
  const isTouchDevice = window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;

  const state = {
    screen: 'home', // 'home' | 'playing' | 'paused' | 'levelComplete' | 'finale'
    level: 1,
    score: 0,
    levelStartScore: 0,
    highScore: Number(loadJSON(STORE_KEYS.highScore, 0)) || 0,
    unlockedBadges: new Set(loadJSON(STORE_KEYS.badges, [])),
    runBadges: new Set(),
    combo: 0,
    comboTimer: 0,
    elapsedTime: 0,
    levelTime: 0,
    globalTime: 0,
    selectedDecor: 'flower',
    bannerTimer: 0,
    screenShake: 0,
    nearPrompt: '',
    hoveredInteractive: false,
    newHighScoreFlag: false,

    player: {
      x: 512,
      y: 440,
      vx: 0,
      vy: 0,
      r: 17,
      speed: 235,
      dir: 'down',
      walkPhase: 0,
      blinkTimer: 2.5,
      blinking: false,
      happyTimer: 0
    },

    // Active dynamic objects
    particles: [],
    floatingTexts: [],
    petals: [],
    fireworks: [],
    rockets: [],
    lanterns: [],
    ambientFireworkTimer: 1.5,

    // Level-specific data
    l1: null,
    l2: null,
    l3: null
  };

  // Input handling
  const keys = new Set();
  const touchDir = { up: false, down: false, left: false, right: false };

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  // Seed drifting marigold petals & floating lanterns
  function seedAmbience() {
    state.petals = [];
    for (let i = 0; i < 28; i++) {
      state.petals.push({
        x: rand(0, W),
        y: rand(0, H),
        vx: rand(-18, 22),
        vy: rand(16, 38),
        size: rand(3.5, 6.5),
        rot: rand(0, Math.PI * 2),
        vrot: rand(-2, 2),
        color: pick(['#ff9800', '#ffb300', '#ff6f00', '#ffd54f', '#e91e63'])
      });
    }
    state.lanterns = [];
    for (let i = 0; i < 12; i++) {
      state.lanterns.push({
        x: rand(40, W - 40),
        y: rand(40, H - 60),
        vy: rand(-26, -12),
        swayOffset: rand(0, Math.PI * 2),
        size: rand(10, 17),
        alpha: rand(0.55, 0.92)
      });
    }
  }
  seedAmbience();

  /* ========================================================================
     LEVEL BUILDERS
     ======================================================================== */
  function buildLevel1() {
    state.level = 1;
    state.levelStartScore = state.score;
    state.levelTime = 0;
    state.combo = 0;
    state.comboTimer = 0;

    state.player.x = 512;
    state.player.y = 435;
    state.player.vx = 0;
    state.player.vy = 0;
    state.player.dir = 'down';

    // Village obstacles (axis-aligned solid rects)
    const obstacles = [
      // Temple gateway north
      { x: 412, y: 18, w: 200, h: 122, kind: 'temple' },
      // Houses
      { x: 58, y: 92, w: 170, h: 112, kind: 'house', roof: '#b71c3e', wall: '#f6d598' },
      { x: 794, y: 96, w: 170, h: 112, kind: 'house', roof: '#c85a17', wall: '#c7e3de' },
      { x: 64, y: 422, w: 158, h: 110, kind: 'house', roof: '#8d2b4c', wall: '#f3d0b5' },
      // Market stall
      { x: 780, y: 274, w: 158, h: 80, kind: 'market' },
      // Lotus pond (two halves leaving wooden bridge walkable in the middle!)
      { x: 660, y: 446, w: 112, h: 128, kind: 'pond_left' },
      { x: 834, y: 446, w: 118, h: 128, kind: 'pond_right' },
      // Trees (circular trunks/canopies)
      { x: 294, y: 132, r: 28, kind: 'tree' },
      { x: 718, y: 132, r: 28, kind: 'tree' },
      { x: 116, y: 312, r: 30, kind: 'tree' },
      { x: 300, y: 534, r: 28, kind: 'tree' },
      { x: 560, y: 548, r: 26, kind: 'tree' },
      { x: 958, y: 400, r: 26, kind: 'tree' }
    ];

    const items = [
      // 4 Marigold Flowers
      { id: 'f1', type: 'flower', x: 256, y: 250, collected: false, bob: 0.2 },
      { id: 'f2', type: 'flower', x: 96, y: 394, collected: false, bob: 1.4 },
      { id: 'f3', type: 'flower', x: 712, y: 224, collected: false, bob: 2.3 },
      { id: 'f4', type: 'flower', x: 408, y: 526, collected: false, bob: 3.1 },
      // 4 Clay Diyas
      { id: 'd1', type: 'diya', x: 356, y: 196, collected: false, bob: 0.8 },
      { id: 'd2', type: 'diya', x: 668, y: 196, collected: false, bob: 1.9 },
      { id: 'd3', type: 'diya', x: 804, y: 408, collected: false, bob: 2.9 },
      { id: 'd4', type: 'diya', x: 248, y: 432, collected: false, bob: 4.0 },
      // 4 Festival Decorations (Torans & Kalash)
      { id: 't1', type: 'decor', x: 170, y: 236, collected: false, bob: 0.5 },
      { id: 't2', type: 'decor', x: 924, y: 242, collected: false, bob: 1.7 },
      { id: 't3', type: 'decor', x: 618, y: 416, collected: false, bob: 2.6 },
      { id: 't4', type: 'decor', x: 266, y: 332, collected: false, bob: 3.7 }
    ];

    const npcs = [
      { x: 392, y: 184, color: '#e91e63', sash: '#ffd54f', phase: 0, tip: 'Welcome!' },
      { x: 848, y: 374, color: '#0e7c7b', sash: '#ff9800', phase: 1.8, tip: 'Chain pickups!' }
    ];

    state.l1 = {
      obstacles,
      items,
      npcs,
      bonusSpawned: false,
      bonusItem: null,
      counts: { flower: 0, diya: 0, decor: 0 },
      totals: { flower: 4, diya: 4, decor: 4 },
      pondRect: { x: 660, y: 446, w: 292, h: 128 },
      bridgeRect: { x: 772, y: 468, w: 62, h: 86 }
    };

    showLevelBanner('LEVEL 1 / 3', 'Festival Preparation', 'Gather 4 Marigolds, 4 Diyas & 4 Decorations across the village!');
    updateHUD();
  }

  function buildLevel2() {
    state.level = 2;
    state.levelStartScore = state.score;
    state.levelTime = 0;
    state.combo = 0;
    state.comboTimer = 0;
    state.selectedDecor = 'flower';

    state.player.x = 512;
    state.player.y = 480;
    state.player.vx = 0;
    state.player.vy = 0;
    state.player.dir = 'up';

    const obstacles = [
      { x: 362, y: 20, w: 300, h: 120, kind: 'mandapa' },
      { x: 210, y: 196, w: 46, h: 60, kind: 'pillar' },
      { x: 768, y: 196, w: 46, h: 60, kind: 'pillar' },
      { x: 210, y: 386, w: 46, h: 60, kind: 'pillar' },
      { x: 768, y: 386, w: 46, h: 60, kind: 'pillar' }
    ];

    // 9 interactive courtyard decoration slots (3 flower, 3 light, 3 decor)
    const slots = [
      // Flower Torans
      { id: 'sf1', type: 'flower', label: 'Temple Arch', x: 512, y: 186, placed: false, shake: 0 },
      { id: 'sf2', type: 'flower', label: 'West Pillar Garland', x: 286, y: 242, placed: false, shake: 0 },
      { id: 'sf3', type: 'flower', label: 'East Pillar Garland', x: 738, y: 242, placed: false, shake: 0 },
      // Festive Lights
      { id: 'sl1', type: 'light', label: 'Mandapa Steps Lamps', x: 512, y: 256, placed: false, shake: 0 },
      { id: 'sl2', type: 'light', label: 'West Diya Arch', x: 156, y: 320, placed: false, shake: 0 },
      { id: 'sl3', type: 'light', label: 'East Diya Arch', x: 868, y: 320, placed: false, shake: 0 },
      // Rangoli & Kalash
      { id: 'sd1', type: 'decor', label: 'Grand Central Rangoli', x: 512, y: 364, placed: false, shake: 0 },
      { id: 'sd2', type: 'decor', label: 'West Brass Kalash', x: 316, y: 422, placed: false, shake: 0 },
      { id: 'sd3', type: 'decor', label: 'East Brass Kalash', x: 708, y: 422, placed: false, shake: 0 }
    ];

    state.l2 = {
      obstacles,
      slots,
      remaining: { flower: 3, light: 3, decor: 3 },
      placedCount: 0,
      totalSlots: 9
    };

    syncPaletteUI();
    showLevelBanner('LEVEL 2 / 3', 'Decorate the Festival', 'Place matching Flowers, Lights & Rangoli on all 9 glowing spots!');
    updateHUD();
  }

  function buildLevel3() {
    state.level = 3;
    state.levelStartScore = state.score;
    state.levelTime = 0;
    state.combo = 0;
    state.comboTimer = 0;

    state.player.x = 512;
    state.player.y = 505;
    state.player.vx = 0;
    state.player.vy = 0;
    state.player.dir = 'up';

    const obstacles = [
      // Victory Altar backdrop (unlocks visually once 5/5 gathered)
      { x: 404, y: 28, w: 216, h: 120, kind: 'victory_gate' },
      // Decorative shrine walls & trees
      { x: 96, y: 120, r: 34, kind: 'tree' },
      { x: 928, y: 124, r: 34, kind: 'tree' },
      { x: 86, y: 492, r: 32, kind: 'tree' },
      { x: 938, y: 486, r: 32, kind: 'tree' },
      { x: 64, y: 290, w: 128, h: 66, kind: 'shrine_base' },
      { x: 832, y: 290, w: 128, h: 66, kind: 'shrine_base' }
    ];

    // 3 hidden artifacts with proximity shimmer hints
    const hiddenItems = [
      { id: 'h_bow', name: 'Golden Bow', icon: '🏹', x: 162, y: 170, found: false, color: '#ffd54f' },
      { id: 'h_scroll', name: 'Shami Leaf Scroll', icon: '📜', x: 856, y: 182, found: false, color: '#81c784' },
      { id: 'h_bell', name: 'Silver Pooja Bell', icon: '🔔', x: 256, y: 522, found: false, color: '#e0f7fa' }
    ];

    // Puzzle 1: West Shrine Diya Sequence (light 1 -> 2 -> 3 -> 4)
    const diyaPuzzle = {
      solved: false,
      progress: 0,
      lamps: [
        { order: 1, x: 224, y: 256, lit: false },
        { order: 2, x: 306, y: 256, lit: false },
        { order: 3, x: 224, y: 348, lit: false },
        { order: 4, x: 306, y: 348, lit: false }
      ],
      shake: 0
    };

    // Puzzle 2: East Pavilion Rangoli Color Alignment
    // Goal palette indices: [0=Saffron, 1=Gold, 2=Crimson]
    const rangoliPuzzle = {
      solved: false,
      palette: [
        { name: 'Saffron', color: '#ff7f11' },
        { name: 'Gold', color: '#ffd54f' },
        { name: 'Crimson', color: '#d81b60' }
      ],
      target: [0, 1, 2],
      tiles: [
        { x: 706, y: 312, colorIdx: 2 },
        { x: 780, y: 312, colorIdx: 0 },
        { x: 854, y: 312, colorIdx: 1 }
      ]
    };

    // Wait—East shrine base overlaps x:832..960 y:290..356! Let's place rangoli tiles cleanly in front of East shrine.
    rangoliPuzzle.tiles = [
      { x: 694, y: 392, colorIdx: 2 },
      { x: 774, y: 392, colorIdx: 0 },
      { x: 854, y: 392, colorIdx: 1 }
    ];
    // Move shrine bases to sit neatly above their puzzle areas
    obstacles[5] = { x: 204, y: 120, w: 122, h: 64, kind: 'shrine_base' };
    obstacles[6] = { x: 710, y: 120, w: 122, h: 64, kind: 'shrine_base' };
    // Shift hidden scroll slightly right to avoid East shrine
    hiddenItems[1].x = 918;
    hiddenItems[1].y = 248;

    state.l3 = {
      obstacles,
      hiddenItems,
      diyaPuzzle,
      rangoliPuzzle,
      artifactsFound: 0,
      totalArtifacts: 5,
      gateOpen: false,
      altarPos: { x: 512, y: 184, r: 46 }
    };

    showLevelBanner('LEVEL 3 / 3', 'Vijayadashami Quest', 'Find 3 hidden artifacts & solve 2 shrine puzzles to open the Victory Gate!');
    updateHUD();
  }

  /* ========================================================================
     UI HELPERS
     ======================================================================== */
  function showToast(title, body, icon = '✨') {
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = `<span style="font-size:1.3rem">${icon}</span><div><strong>${title}</strong>${body}</div>`;
    ui.toastStack.appendChild(el);
    setTimeout(() => {
      el.style.transition = 'opacity 0.35s ease, transform 0.35s ease';
      el.style.opacity = '0';
      el.style.transform = 'translateX(24px)';
      setTimeout(() => el.remove(), 360);
    }, 3200);
  }

  function showLevelBanner(kicker, title, sub) {
    ui.bannerKicker.textContent = kicker;
    ui.bannerTitle.textContent = title;
    ui.bannerSub.textContent = sub;
    ui.levelBanner.classList.remove('hidden');
    state.bannerTimer = 3.0;
  }

  function unlockBadge(badgeId) {
    const def = BADGE_DEFS.find((b) => b.id === badgeId);
    if (!def) return;
    state.runBadges.add(badgeId);
    if (!state.unlockedBadges.has(badgeId)) {
      state.unlockedBadges.add(badgeId);
      saveJSON(STORE_KEYS.badges, Array.from(state.unlockedBadges));
      audio.badge();
      showToast('Badge Unlocked!', def.name, def.icon);
      updateHUD();
    }
  }

  function addScore(points, x, y, label = '') {
    state.score += points;
    if (state.score > state.highScore) {
      state.highScore = state.score;
      state.newHighScoreFlag = true;
      saveJSON(STORE_KEYS.highScore, state.highScore);
    }
    ui.scoreStat.classList.remove('pop');
    void ui.scoreStat.offsetWidth;
    ui.scoreStat.classList.add('pop');
    if (x !== undefined && y !== undefined) {
      state.floatingTexts.push({
        x,
        y,
        text: label || `+${points}`,
        life: 1.0,
        maxLife: 1.0,
        color: '#ffe082'
      });
    }
    updateHUD();
  }

  function spawnBurst(x, y, colors, count = 18, speed = 130) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + rand(-0.22, 0.22);
      const spd = rand(speed * 0.4, speed);
      state.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - rand(15, 45),
        size: rand(3, 6.5),
        life: rand(0.45, 0.9),
        maxLife: 0.9,
        color: pick(colors),
        gravity: 160
      });
    }
  }

  function updateSoundUI() {
    const icon = audio.muted ? '🔇' : '🔊';
    ui.soundIconHud.textContent = icon;
    ui.soundIconHome.textContent = icon;
    ui.soundLabelHome.textContent = audio.muted ? 'Sound Off' : 'Sound On';
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${m}:${String(rem).padStart(2, '0')}`;
  }

  function syncPaletteUI() {
    if (!state.l2) return;
    const { remaining } = state.l2;
    const map = [
      { key: 'flower', btn: ui.palFlower, cnt: ui.palFlowerCount },
      { key: 'light', btn: ui.palLight, cnt: ui.palLightCount },
      { key: 'decor', btn: ui.palDecor, cnt: ui.palDecorCount }
    ];
    map.forEach(({ key, btn, cnt }) => {
      btn.classList.toggle('active', state.selectedDecor === key);
      btn.classList.toggle('depleted', remaining[key] <= 0);
      cnt.textContent = remaining[key] > 0 ? `${remaining[key]} left` : 'Done ✓';
    });
  }

  function updateHUD() {
    ui.hudScore.textContent = state.score.toLocaleString();
    ui.hudHighScore.textContent = state.highScore.toLocaleString();
    ui.homeHighScore.textContent = state.highScore.toLocaleString();
    ui.badgeCount.textContent = String(state.unlockedBadges.size);

    if (state.combo >= 2 && state.comboTimer > 0) {
      ui.comboStat.classList.remove('hidden');
      ui.hudCombo.textContent = `x${state.combo}`;
    } else {
      ui.comboStat.classList.add('hidden');
    }

    if (state.level === 1 && state.l1) {
      const done = state.l1.items.filter((i) => i.collected).length;
      ui.hudLevelNum.textContent = 'LEVEL 1/3';
      ui.hudLevelName.textContent = 'Festival Preparation';
      ui.hudProgressLabel.textContent = 'Items';
      ui.hudProgressCount.textContent = `${done} / 12`;
      ui.hudProgressFill.style.width = `${(done / 12) * 100}%`;

      const { counts, totals } = state.l1;
      ui.objectiveStrip.innerHTML = `
        <span class="obj-chip ${counts.flower >= totals.flower ? 'done' : ''}">🌼 ${counts.flower}/${totals.flower}</span>
        <span class="obj-chip ${counts.diya >= totals.diya ? 'done' : ''}">🪔 ${counts.diya}/${totals.diya}</span>
        <span class="obj-chip ${counts.decor >= totals.decor ? 'done' : ''}">🎊 ${counts.decor}/${totals.decor}</span>
      `;
    } else if (state.level === 2 && state.l2) {
      const done = state.l2.placedCount;
      ui.hudLevelNum.textContent = 'LEVEL 2/3';
      ui.hudLevelName.textContent = 'Decorate the Festival';
      ui.hudProgressLabel.textContent = 'Decorated';
      ui.hudProgressCount.textContent = `${done} / 9`;
      ui.hudProgressFill.style.width = `${(done / 9) * 100}%`;

      const r = state.l2.remaining;
      ui.objectiveStrip.innerHTML = `
        <span class="obj-chip ${r.flower === 0 ? 'done' : ''}">🌼 ${3 - r.flower}/3</span>
        <span class="obj-chip ${r.light === 0 ? 'done' : ''}">🪔 ${3 - r.light}/3</span>
        <span class="obj-chip ${r.decor === 0 ? 'done' : ''}">🦚 ${3 - r.decor}/3</span>
      `;
    } else if (state.level === 3 && state.l3) {
      const done = state.l3.artifactsFound;
      ui.hudLevelNum.textContent = 'LEVEL 3/3';
      ui.hudLevelName.textContent = 'Vijayadashami Quest';
      ui.hudProgressLabel.textContent = 'Artifacts';
      ui.hudProgressCount.textContent = `${done} / 5`;
      ui.hudProgressFill.style.width = `${(done / 5) * 100}%`;

      const hDone = state.l3.hiddenItems.filter((h) => h.found).length;
      ui.objectiveStrip.innerHTML = `
        <span class="obj-chip ${hDone === 3 ? 'done' : ''}">🔍 Hidden ${hDone}/3</span>
        <span class="obj-chip ${state.l3.diyaPuzzle.solved ? 'done' : ''}">🪔 Lamps ${state.l3.diyaPuzzle.solved ? '✓' : state.l3.diyaPuzzle.progress + '/4'}</span>
        <span class="obj-chip ${state.l3.rangoliPuzzle.solved ? 'done' : ''}">🎨 Rangoli ${state.l3.rangoliPuzzle.solved ? '✓' : 'Align'}</span>
      `;
    }
  }

  function renderBadgesModal() {
    ui.badgesGrid.innerHTML = BADGE_DEFS.map((b) => {
      const unlocked = state.unlockedBadges.has(b.id);
      return `
        <div class="badge-card ${unlocked ? 'unlocked' : ''}">
          <div class="badge-icon">${unlocked ? b.icon : '🔒'}</div>
          <div class="badge-meta">
            <strong>${b.name}</strong>
            <span>${b.desc}</span>
          </div>
        </div>
      `;
    }).join('');
  }

  /* ========================================================================
     SCREEN & FLOW CONTROL
     ======================================================================== */
  function startGame() {
    audio.unlock();
    audio.click();
    audio.setMode('play');

    state.score = 0;
    state.elapsedTime = 0;
    state.runBadges.clear();
    state.newHighScoreFlag = false;
    state.particles = [];
    state.floatingTexts = [];
    state.fireworks = [];
    state.rockets = [];

    ui.homeOverlay.classList.add('hidden');
    ui.finaleOverlay.classList.add('hidden');
    ui.pauseModal.classList.add('hidden');
    ui.levelCompleteModal.classList.add('hidden');
    ui.hud.classList.remove('hidden');
    ui.objectiveStrip.classList.remove('hidden');
    ui.decorPalette.classList.add('hidden');
    if (isTouchDevice) ui.touchControls.classList.remove('hidden');

    state.screen = 'playing';
    buildLevel1();
  }

  function startLevel(num) {
    state.particles = [];
    state.floatingTexts = [];
    ui.levelCompleteModal.classList.add('hidden');
    ui.pauseModal.classList.add('hidden');
    ui.hud.classList.remove('hidden');
    ui.objectiveStrip.classList.remove('hidden');
    if (isTouchDevice) ui.touchControls.classList.remove('hidden');

    if (num === 2) {
      ui.decorPalette.classList.remove('hidden');
      buildLevel2();
    } else if (num === 3) {
      ui.decorPalette.classList.add('hidden');
      buildLevel3();
    } else {
      ui.decorPalette.classList.add('hidden');
      buildLevel1();
    }
    state.screen = 'playing';
    audio.setMode('play');
  }

  function goHome() {
    audio.click();
    audio.setMode('home');
    state.screen = 'home';
    ui.homeOverlay.classList.remove('hidden');
    ui.hud.classList.add('hidden');
    ui.objectiveStrip.classList.add('hidden');
    ui.decorPalette.classList.add('hidden');
    ui.interactPrompt.classList.add('hidden');
    ui.touchControls.classList.add('hidden');
    ui.pauseModal.classList.add('hidden');
    ui.levelCompleteModal.classList.add('hidden');
    ui.finaleOverlay.classList.add('hidden');
    ui.levelBanner.classList.add('hidden');
    updateHUD();
  }

  function togglePause() {
    if (state.screen === 'playing') {
      audio.click();
      state.screen = 'paused';
      ui.pauseLevelInfo.textContent = `Level ${state.level}/3 — Score: ${state.score.toLocaleString()}`;
      ui.pauseModal.classList.remove('hidden');
    } else if (state.screen === 'paused') {
      audio.click();
      state.screen = 'playing';
      ui.pauseModal.classList.add('hidden');
    }
  }

  function completeCurrentLevel() {
    audio.levelUp();
    const levelEarned = state.score - state.levelStartScore;
    const speedBonus = Math.max(100, Math.round(500 - state.levelTime * 5));
    addScore(speedBonus);
    state.screen = 'levelComplete';
    ui.interactPrompt.classList.add('hidden');

    if (state.level === 1) {
      unlockBadge('festival_organizer');
      ui.lvlDoneIcon.textContent = '🌼';
      ui.lvlDoneKicker.textContent = 'LEVEL 1 COMPLETE';
      ui.lvlDoneTitle.textContent = 'Village Ready!';
      ui.lvlDoneDesc.textContent = 'Every flower, diya, and decoration is ready for the temple mandapa.';
      ui.btnNextLevelLabel.textContent = 'Continue to Level 2';
    } else if (state.level === 2) {
      unlockBadge('master_decorator');
      ui.lvlDoneIcon.textContent = '🦚';
      ui.lvlDoneKicker.textContent = 'LEVEL 2 COMPLETE';
      ui.lvlDoneTitle.textContent = 'Mandapa Glowing!';
      ui.lvlDoneDesc.textContent = 'The courtyard shines with garlands, rangoli, and festival lamps!';
      ui.btnNextLevelLabel.textContent = 'Begin Level 3 Quest';
    }

    ui.lvlDoneStats.innerHTML = `
      <div class="stat-tile"><span>Level Points</span><strong>+${levelEarned}</strong></div>
      <div class="stat-tile"><span>Speed Bonus</span><strong>+${speedBonus}</strong></div>
      <div class="stat-tile"><span>Total Score</span><strong>${state.score.toLocaleString()}</strong></div>
    `;
    ui.levelCompleteModal.classList.remove('hidden');
  }

  function triggerFinale() {
    unlockBadge('shami_seeker');
    unlockBadge('vijayadashami_champion');
    addScore(1000);
    audio.setMode('finale');
    audio.bell();
    state.screen = 'finale';

    ui.hud.classList.add('hidden');
    ui.objectiveStrip.classList.add('hidden');
    ui.decorPalette.classList.add('hidden');
    ui.interactPrompt.classList.add('hidden');
    ui.touchControls.classList.add('hidden');

    ui.finaleFinalScore.textContent = state.score.toLocaleString();
    ui.finaleHighScore.textContent = state.highScore.toLocaleString();
    ui.finaleTime.textContent = formatTime(state.elapsedTime);
    ui.finaleBadgesCount.textContent = `${state.unlockedBadges.size}/${BADGE_DEFS.length}`;
    ui.newBestRibbon.classList.toggle('hidden', !state.newHighScoreFlag);

    ui.finaleBadgesRow.innerHTML = BADGE_DEFS.filter((b) => state.runBadges.has(b.id))
      .map((b) => `<span class="finale-badge-chip">${b.icon} ${b.name}</span>`)
      .join('');

    ui.finaleOverlay.classList.remove('hidden');
    for (let i = 0; i < 4; i++) {
      setTimeout(() => launchRocket(), i * 320);
    }
  }

  /* ========================================================================
     INTERACTION LOGIC (Level 2 & Level 3)
     ======================================================================== */
  function placeDecorOnSlot(slot, forceAuto = false) {
    if (!state.l2 || slot.placed) return false;
    let chosen = state.selectedDecor;

    // When triggered by keyboard near slot, smartly match if selected type is wrong or depleted
    if (forceAuto && chosen !== slot.type && state.l2.remaining[slot.type] > 0) {
      chosen = slot.type;
      state.selectedDecor = slot.type;
      syncPaletteUI();
    }

    if (chosen !== slot.type) {
      audio.wrong();
      slot.shake = 0.35;
      const hintNames = {
        flower: 'Flower Toran',
        light: 'Festive Lights',
        decor: 'Rangoli & Kalash'
      };
      showToast('Wrong Decoration', `Select ${hintNames[slot.type]} for ${slot.label}!`, '💡');
      return false;
    }

    slot.placed = true;
    state.l2.remaining[slot.type]--;
    state.l2.placedCount++;
    state.player.happyTimer = 0.7;

    state.combo = state.comboTimer > 0 ? Math.min(state.combo + 1, 4) : 1;
    state.comboTimer = 5.0;
    if (state.combo >= 3) unlockBadge('combo_spark');

    const pts = 150 * state.combo;
    audio.place();
    addScore(pts, slot.x, slot.y - 26, state.combo > 1 ? `+${pts} (${state.combo}x)` : `+${pts}`);
    spawnBurst(slot.x, slot.y, ['#ffd54f', '#ff7f11', '#fff59d', '#e91e63', '#26a69a'], 24, 155);
    state.screenShake = 3.5;

    // Auto-switch palette if current category is now complete
    if (state.l2.remaining[state.selectedDecor] <= 0) {
      const next = ['flower', 'light', 'decor'].find((k) => state.l2.remaining[k] > 0);
      if (next) state.selectedDecor = next;
    }
    syncPaletteUI();
    updateHUD();

    if (state.l2.placedCount >= state.l2.totalSlots) {
      setTimeout(() => {
        if (state.screen === 'playing' && state.level === 2) {
          completeCurrentLevel();
        }
      }, 650);
    }
    return true;
  }

  function interactDiyaLamp(lamp) {
    if (!state.l3 || state.l3.diyaPuzzle.solved || lamp.lit) return false;
    const puz = state.l3.diyaPuzzle;
    const expected = puz.progress + 1;

    if (lamp.order === expected) {
      lamp.lit = true;
      puz.progress++;
      audio.collect(puz.progress);
      spawnBurst(lamp.x, lamp.y - 8, ['#fff59d', '#ffb300', '#ff6f00'], 16, 100);
      addScore(75, lamp.x, lamp.y - 24, `Lamp ${lamp.order} ✓`);

      if (puz.progress === 4) {
        puz.solved = true;
        audio.bell();
        state.l3.artifactsFound++;
        addScore(300, 265, 220, 'Flame of Dharma!');
        spawnBurst(265, 300, ['#fff9c4', '#ffd54f', '#ff6f00', '#ff1744'], 34, 190);
        showToast('Puzzle Solved!', 'You received the Flame of Dharma!', '🔥');
        checkLevel3Gate();
      }
      updateHUD();
      return true;
    } else {
      audio.wrong();
      puz.shake = 0.4;
      puz.progress = 0;
      puz.lamps.forEach((l) => (l.lit = false));
      showToast('Out of Order', 'Light the sacred lamps in order: 1 → 2 → 3 → 4', '🪔');
      updateHUD();
      return false;
    }
  }

  function interactRangoliTile(tile) {
    if (!state.l3 || state.l3.rangoliPuzzle.solved) return false;
    const puz = state.l3.rangoliPuzzle;
    tile.colorIdx = (tile.colorIdx + 1) % 3;
    audio.click();
    spawnBurst(tile.x, tile.y, [puz.palette[tile.colorIdx].color, '#fff8e8'], 8, 70);

    const matched = puz.tiles.every((t, i) => t.colorIdx === puz.target[i]);
    if (matched) {
      puz.solved = true;
      audio.bell();
      state.l3.artifactsFound++;
      addScore(300, 774, 355, 'Royal Kalash!');
      spawnBurst(774, 385, ['#ff7f11', '#ffd54f', '#d81b60', '#fff9c4'], 36, 190);
      showToast('Puzzle Solved!', 'You received the Royal Kalash!', '🏺');
      checkLevel3Gate();
      updateHUD();
    }
    return true;
  }

  function checkLevel3Gate() {
    if (state.l3 && state.l3.artifactsFound >= state.l3.totalArtifacts && !state.l3.gateOpen) {
      state.l3.gateOpen = true;
      unlockBadge('shami_seeker');
      showToast('Victory Gate Open!', 'Walk to the golden altar at the north!', '🚪');
      spawnBurst(state.l3.altarPos.x, state.l3.altarPos.y, ['#fff59d', '#ffd54f', '#ff9800'], 40, 210);
      state.screenShake = 5;
    }
  }

  function handleActionTrigger() {
    if (state.screen !== 'playing') return;
    audio.unlock();
    const px = state.player.x;
    const py = state.player.y;

    if (state.level === 2 && state.l2) {
      let best = null;
      let bestD = 76;
      for (const s of state.l2.slots) {
        if (s.placed) continue;
        const d = dist(px, py, s.x, s.y);
        if (d < bestD) {
          bestD = d;
          best = s;
        }
      }
      if (best) placeDecorOnSlot(best, true);
    } else if (state.level === 3 && state.l3) {
      // Hidden items
      for (const h of state.l3.hiddenItems) {
        if (!h.found && dist(px, py, h.x, h.y) < 62) {
          collectHiddenArtifact(h);
          return;
        }
      }
      // Diya lamps
      for (const l of state.l3.diyaPuzzle.lamps) {
        if (!l.lit && dist(px, py, l.x, l.y) < 58) {
          interactDiyaLamp(l);
          return;
        }
      }
      // Rangoli tiles
      for (const t of state.l3.rangoliPuzzle.tiles) {
        if (!state.l3.rangoliPuzzle.solved && dist(px, py, t.x, t.y) < 58) {
          interactRangoliTile(t);
          return;
        }
      }
      // Victory Gate
      if (state.l3.gateOpen && dist(px, py, state.l3.altarPos.x, state.l3.altarPos.y) < 76) {
        triggerFinale();
      }
    }
  }

  function collectHiddenArtifact(h) {
    h.found = true;
    state.l3.artifactsFound++;
    state.player.happyTimer = 0.7;
    audio.collect(4);
    addScore(250, h.x, h.y - 20, `${h.name}!`);
    spawnBurst(h.x, h.y, [h.color, '#fff9c4', '#ff9800'], 24, 150);
    showToast('Artifact Found!', `${h.icon} ${h.name}`, h.icon);
    checkLevel3Gate();
    updateHUD();
  }

  /* ========================================================================
     CANVAS POINTER INTERACTION (Click/Tap slots & puzzles directly!)
     ======================================================================== */
  function canvasCoordsFromEvent(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * W,
      y: ((e.clientY - rect.top) / rect.height) * H
    };
  }

  canvas.addEventListener('pointermove', (e) => {
    if (state.screen !== 'playing') {
      canvas.classList.remove('interactive-cursor');
      return;
    }
    const { x, y } = canvasCoordsFromEvent(e);
    let over = false;
    if (state.level === 2 && state.l2) {
      over = state.l2.slots.some((s) => !s.placed && dist(x, y, s.x, s.y) < 42);
    } else if (state.level === 3 && state.l3) {
      over =
        state.l3.hiddenItems.some((h) => !h.found && dist(x, y, h.x, h.y) < 38) ||
        state.l3.diyaPuzzle.lamps.some((l) => !l.lit && dist(x, y, l.x, l.y) < 34) ||
        (!state.l3.rangoliPuzzle.solved && state.l3.rangoliPuzzle.tiles.some((t) => dist(x, y, t.x, t.y) < 36)) ||
        (state.l3.gateOpen && dist(x, y, state.l3.altarPos.x, state.l3.altarPos.y) < 58);
    }
    canvas.classList.toggle('interactive-cursor', over);
  });

  canvas.addEventListener('pointerdown', (e) => {
    if (state.screen !== 'playing') return;
    audio.unlock();
    const { x, y } = canvasCoordsFromEvent(e);

    if (state.level === 2 && state.l2) {
      for (const s of state.l2.slots) {
        if (!s.placed && dist(x, y, s.x, s.y) < 46) {
          placeDecorOnSlot(s, false);
          return;
        }
      }
    } else if (state.level === 3 && state.l3) {
      for (const h of state.l3.hiddenItems) {
        if (!h.found && dist(x, y, h.x, h.y) < 42) {
          collectHiddenArtifact(h);
          return;
        }
      }
      for (const l of state.l3.diyaPuzzle.lamps) {
        if (!l.lit && dist(x, y, l.x, l.y) < 36) {
          interactDiyaLamp(l);
          return;
        }
      }
      if (!state.l3.rangoliPuzzle.solved) {
        for (const t of state.l3.rangoliPuzzle.tiles) {
          if (dist(x, y, t.x, t.y) < 38) {
            interactRangoliTile(t);
            return;
          }
        }
      }
      if (state.l3.gateOpen && dist(x, y, state.l3.altarPos.x, state.l3.altarPos.y) < 62) {
        triggerFinale();
      }
    }
  });

  /* ========================================================================
     COLLISION DETECTION
     ======================================================================== */
  function resolveCollisions(obstacles) {
    const p = state.player;
    // World bounds
    p.x = clamp(p.x, 34, W - 34);
    p.y = clamp(p.y, 128, H - 34);

    for (const ob of obstacles) {
      if (ob.r) {
        // Circle collision
        const dx = p.x - ob.x;
        const dy = p.y - ob.y;
        const d = Math.hypot(dx, dy);
        const minD = p.r + ob.r;
        if (d < minD && d > 0.001) {
          const push = minD - d;
          p.x += (dx / d) * push;
          p.y += (dy / d) * push;
        }
      } else {
        // Rect collision
        const closestX = clamp(p.x, ob.x, ob.x + ob.w);
        const closestY = clamp(p.y, ob.y, ob.y + ob.h);
        const dx = p.x - closestX;
        const dy = p.y - closestY;
        const d2 = dx * dx + dy * dy;
        if (d2 < p.r * p.r) {
          const d = Math.sqrt(d2);
          if (d > 0.001) {
            const push = p.r - d;
            p.x += (dx / d) * push;
            p.y += (dy / d) * push;
          } else {
            p.y = ob.y + ob.h + p.r;
          }
        }
      }
    }
  }

  /* ========================================================================
     FIREWORKS SYSTEM (Home horizon + Grand Finale)
     ======================================================================== */
  function launchRocket(x = rand(120, W - 120), targetY = rand(80, 235)) {
    state.rockets.push({
      x,
      y: H - 20,
      vx: rand(-22, 22),
      vy: -rand(340, 460),
      targetY,
      color: pick(['#ffd54f', '#ff7043', '#ff4081', '#00e5ff', '#b2ff59', '#ffab40', '#ea80fc'])
    });
  }

  function explodeRocket(r) {
    const style = pick(['chrysanthemum', 'ring', 'double']);
    const palette = [r.color, '#fff9c4', pick(['#ff80ab', '#ffd740', '#40c4ff', '#ff9100'])];
    const count = style === 'ring' ? 36 : 52;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (style === 'ring' ? 0 : rand(-0.1, 0.1));
      const spd = style === 'ring' ? 145 : rand(55, 195);
      state.fireworks.push({
        x: r.x,
        y: r.y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        color: pick(palette),
        life: rand(0.9, 1.55),
        maxLife: 1.55,
        size: rand(2.2, 4.2)
      });
    }
    if (style === 'double') {
      for (let i = 0; i < 20; i++) {
        const ang = (Math.PI * 2 * i) / 20;
        state.fireworks.push({
          x: r.x,
          y: r.y,
          vx: Math.cos(ang) * 78,
          vy: Math.sin(ang) * 78,
          color: '#fffde7',
          life: 0.9,
          maxLife: 0.9,
          size: 3.2
        });
      }
    }
    if (state.screen === 'finale') audio.fireworkBurst();
  }

  /* ========================================================================
     UPDATE LOOP
     ======================================================================== */
  function update(dt) {
    state.globalTime += dt;

    if (state.screenShake > 0) state.screenShake = Math.max(0, state.screenShake - dt * 16);

    // Update drifting marigold petals
    for (const pt of state.petals) {
      pt.x += (pt.vx + Math.sin(state.globalTime * 1.4 + pt.rot) * 14) * dt;
      pt.y += pt.vy * dt;
      pt.rot += pt.vrot * dt;
      if (pt.y > H + 12) {
        pt.y = -12;
        pt.x = rand(0, W);
      }
      if (pt.x > W + 12) pt.x = -12;
      if (pt.x < -12) pt.x = W + 12;
    }

    // Update floating sky lanterns
    for (const l of state.lanterns) {
      l.y += l.vy * dt;
      l.x += Math.sin(state.globalTime * 0.8 + l.swayOffset) * 8 * dt;
      if (l.y < -30) {
        l.y = H + 25;
        l.x = rand(40, W - 40);
      }
    }

    // Update particles & floating text
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.gravity * dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }

    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
      const ft = state.floatingTexts[i];
      ft.life -= dt;
      ft.y -= 38 * dt;
      if (ft.life <= 0) state.floatingTexts.splice(i, 1);
    }

    // Rockets & fireworks (Home & Finale)
    if (state.screen === 'home' || state.screen === 'finale') {
      state.ambientFireworkTimer -= dt;
      if (state.ambientFireworkTimer <= 0) {
        launchRocket();
        if (state.screen === 'finale' && Math.random() < 0.6) launchRocket();
        state.ambientFireworkTimer = state.screen === 'finale' ? rand(0.55, 1.15) : rand(2.2, 4.0);
      }
    }

    for (let i = state.rockets.length - 1; i >= 0; i--) {
      const r = state.rockets[i];
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      r.vy += 120 * dt;
      if (r.y <= r.targetY || r.vy >= -20) {
        explodeRocket(r);
        state.rockets.splice(i, 1);
      }
    }

    for (let i = state.fireworks.length - 1; i >= 0; i--) {
      const f = state.fireworks[i];
      f.life -= dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.vx *= 0.985;
      f.vy = f.vy * 0.985 + 65 * dt;
      if (f.life <= 0) state.fireworks.splice(i, 1);
    }

    // Only simulate gameplay when playing
    if (state.screen !== 'playing') return;

    state.elapsedTime += dt;
    state.levelTime += dt;

    if (state.bannerTimer > 0) {
      state.bannerTimer -= dt;
      if (state.bannerTimer <= 0) ui.levelBanner.classList.add('hidden');
    }

    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) {
        state.combo = 0;
        updateHUD();
      }
    }

    // Player movement
    let ix = 0;
    let iy = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA') || touchDir.left) ix -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD') || touchDir.right) ix += 1;
    if (keys.has('ArrowUp') || keys.has('KeyW') || touchDir.up) iy -= 1;
    if (keys.has('ArrowDown') || keys.has('KeyS') || touchDir.down) iy += 1;

    if (ix !== 0 || iy !== 0) {
      const mag = Math.hypot(ix, iy);
      ix /= mag;
      iy /= mag;
      state.player.vx = ix * state.player.speed;
      state.player.vy = iy * state.player.speed;
      state.player.walkPhase += dt * 11;
      if (Math.abs(ix) > Math.abs(iy)) {
        state.player.dir = ix > 0 ? 'right' : 'left';
      } else {
        state.player.dir = iy > 0 ? 'down' : 'up';
      }
    } else {
      state.player.vx *= 0.72;
      state.player.vy *= 0.72;
    }

    state.player.x += state.player.vx * dt;
    state.player.y += state.player.vy * dt;

    // Blink animation
    state.player.blinkTimer -= dt;
    if (state.player.blinkTimer <= 0) {
      state.player.blinking = !state.player.blinking;
      state.player.blinkTimer = state.player.blinking ? 0.12 : rand(2.2, 4.5);
    }
    if (state.player.happyTimer > 0) state.player.happyTimer -= dt;

    // Level-specific updates
    state.nearPrompt = '';

    if (state.level === 1 && state.l1) {
      resolveCollisions(state.l1.obstacles);

      for (const item of state.l1.items) {
        if (item.collected) continue;
        if (dist(state.player.x, state.player.y, item.x, item.y) < 34) {
          item.collected = true;
          state.l1.counts[item.type]++;
          state.player.happyTimer = 0.55;

          state.combo = state.comboTimer > 0 ? Math.min(state.combo + 1, 4) : 1;
          state.comboTimer = 4.6;
          if (state.combo >= 3) unlockBadge('combo_spark');
          if (state.l1.counts.flower >= state.l1.totals.flower) unlockBadge('flower_gatherer');

          const pts = 100 * state.combo;
          audio.collect(state.combo);
          addScore(pts, item.x, item.y - 20, state.combo > 1 ? `+${pts} (${state.combo}x)` : `+${pts}`);
          const cols =
            item.type === 'flower'
              ? ['#ffb300', '#ff6f00', '#fff59d']
              : item.type === 'diya'
              ? ['#fff176', '#ff9800', '#e65100']
              : ['#e91e63', '#ffd54f', '#26a69a'];
          spawnBurst(item.x, item.y, cols, 18, 125);

          // Spawn golden bonus laddoo after collecting 5 items
          const collectedCount = state.l1.items.filter((i) => i.collected).length;
          if (collectedCount === 5 && !state.l1.bonusSpawned) {
            state.l1.bonusSpawned = true;
            state.l1.bonusItem = { x: 512, y: 298, collected: false };
            showToast('Bonus Laddoo!', 'A golden festival sweet appeared in the plaza!', '🍬');
          }

          if (collectedCount >= 12) {
            setTimeout(() => {
              if (state.screen === 'playing' && state.level === 1) {
                completeCurrentLevel();
              }
            }, 480);
          }
          updateHUD();
        }
      }

      if (state.l1.bonusItem && !state.l1.bonusItem.collected) {
        if (dist(state.player.x, state.player.y, state.l1.bonusItem.x, state.l1.bonusItem.y) < 34) {
          state.l1.bonusItem.collected = true;
          audio.bell();
          addScore(250, state.l1.bonusItem.x, state.l1.bonusItem.y - 22, '+250 BONUS!');
          spawnBurst(state.l1.bonusItem.x, state.l1.bonusItem.y, ['#fff59d', '#ffb300', '#ff7043'], 26, 150);
        }
      }
    } else if (state.level === 2 && state.l2) {
      resolveCollisions(state.l2.obstacles);
      for (const s of state.l2.slots) {
        if (s.shake > 0) s.shake = Math.max(0, s.shake - dt);
        if (!s.placed && dist(state.player.x, state.player.y, s.x, s.y) < 76) {
          state.nearPrompt = `Press Space/E to decorate ${s.label} — or click it!`;
        }
      }
    } else if (state.level === 3 && state.l3) {
      resolveCollisions(state.l3.obstacles);
      if (state.l3.diyaPuzzle.shake > 0) {
        state.l3.diyaPuzzle.shake = Math.max(0, state.l3.diyaPuzzle.shake - dt);
      }

      // Proximity auto-prompts
      for (const h of state.l3.hiddenItems) {
        if (!h.found && dist(state.player.x, state.player.y, h.x, h.y) < 62) {
          state.nearPrompt = `Press Space/E (or click) to claim ${h.name}!`;
        }
      }
      for (const l of state.l3.diyaPuzzle.lamps) {
        if (!l.lit && dist(state.player.x, state.player.y, l.x, l.y) < 58) {
          state.nearPrompt = `Press Space/E to light Lamp ${l.order}`;
        }
      }
      if (!state.l3.rangoliPuzzle.solved) {
        for (const t of state.l3.rangoliPuzzle.tiles) {
          if (dist(state.player.x, state.player.y, t.x, t.y) < 58) {
            state.nearPrompt = 'Press Space/E (or click) to cycle Rangoli color';
          }
        }
      }
      if (state.l3.gateOpen && dist(state.player.x, state.player.y, state.l3.altarPos.x, state.l3.altarPos.y) < 58) {
        triggerFinale();
        return;
      }
    }

    // Show/hide prompt pill
    if (state.nearPrompt && state.level !== 2) {
      ui.interactPrompt.textContent = state.nearPrompt;
      ui.interactPrompt.classList.remove('hidden');
    } else {
      ui.interactPrompt.classList.add('hidden');
    }
  }

  /* ========================================================================
     RICH CANVAS RENDERING HELPERS
     ======================================================================== */
  function drawRoundedRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawRangoli(x, y, radius, time, opacity = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = opacity;

    // Outer deep base
    ctx.fillStyle = '#5c1438';
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();

    // Scalloped saffron ring
    const petals = 12;
    ctx.fillStyle = '#ff7f11';
    for (let i = 0; i < petals; i++) {
      const a = (i / petals) * Math.PI * 2 + time * 0.08;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * radius * 0.72, Math.sin(a) * radius * 0.72, radius * 0.24, 0, Math.PI * 2);
      ctx.fill();
    }

    // Peacock teal star petals
    ctx.fillStyle = '#0e8f8b';
    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.rotate((i / 8) * Math.PI * 2 - time * 0.05);
      ctx.beginPath();
      ctx.moveTo(0, -radius * 0.76);
      ctx.quadraticCurveTo(radius * 0.19, -radius * 0.35, 0, -radius * 0.12);
      ctx.quadraticCurveTo(-radius * 0.19, -radius * 0.35, 0, -radius * 0.76);
      ctx.fill();
      ctx.restore();
    }

    // Crimson lotus ring
    ctx.fillStyle = '#d81b60';
    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.rotate((i / 8) * Math.PI * 2 + Math.PI / 8);
      ctx.beginPath();
      ctx.ellipse(0, -radius * 0.42, radius * 0.12, radius * 0.24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Golden dotted halo
    ctx.fillStyle = '#ffe082';
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * radius * 0.9, Math.sin(a) * radius * 0.9, radius * 0.045, 0, Math.PI * 2);
      ctx.fill();
    }

    // Center lotus jewel
    ctx.fillStyle = '#ffd54f';
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff9c4';
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.11, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawToranLine(x1, y1, x2, y2, sag = 20, lights = false) {
    const cx = (x1 + x2) / 2;
    const cy = (y1 + y2) / 2 + sag;
    ctx.save();

    // Rope
    ctx.strokeStyle = '#6d4c41';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(cx, cy, x2, y2);
    ctx.stroke();

    const steps = 11;
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const px = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * cx + t * t * x2;
      const py = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * cy + t * t * y2;
      const sway = Math.sin(state.globalTime * 2.4 + i * 0.7) * 2.2;

      if (lights) {
        const glowColor = i % 2 === 0 ? '#ffe082' : '#ffab40';
        const grad = ctx.createRadialGradient(px, py + 4, 1, px, py + 4, 16);
        grad.addColorStop(0, 'rgba(255, 224, 130, 0.9)');
        grad.addColorStop(1, 'rgba(255, 143, 0, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(px, py + 4, 16, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = glowColor;
        ctx.beginPath();
        ctx.arc(px, py + 5, 4.8, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Mango leaf
        ctx.fillStyle = '#2e7d32';
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.quadraticCurveTo(px + 6 + sway, py + 11, px + sway, py + 19);
        ctx.quadraticCurveTo(px - 6 + sway, py + 11, px, py);
        ctx.fill();

        // Marigold bud
        ctx.fillStyle = i % 2 === 0 ? '#ff8f00' : '#ffd54f';
        ctx.beginPath();
        ctx.arc(px, py + 2, 5.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawTempleGopuram(x, y, w, h, lit = 0.5) {
    ctx.save();
    // Base shadow
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h + 6, w * 0.54, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    // Main sandstone plinth
    drawRoundedRect(x, y + 36, w, h - 36, 8);
    ctx.fillStyle = '#c86d2d';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#ffd54f';
    ctx.stroke();

    // Striped temple wall bands
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#fff3d6' : '#a82342';
      ctx.fillRect(x + 8, y + 48 + i * 16, w - 16, 7);
    }

    // Tiered gopuram tower roof
    const tiers = 3;
    for (let t = 0; t < tiers; t++) {
      const tw = w - t * 34;
      const tx = x + (w - tw) / 2;
      const ty = y + 30 - t * 18;
      drawRoundedRect(tx, ty, tw, 22, 6);
      ctx.fillStyle = t % 2 === 0 ? '#e65100' : '#f5a623';
      ctx.fill();
      ctx.strokeStyle = '#ffe082';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Golden kalash finials
    const kalashCount = 3;
    for (let k = 0; k < kalashCount; k++) {
      const kx = x + w * (0.3 + k * 0.2);
      ctx.fillStyle = '#ffd54f';
      ctx.beginPath();
      ctx.arc(kx, y - 14, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(kx - 4, y - 16);
      ctx.lineTo(kx, y - 27);
      ctx.lineTo(kx + 4, y - 16);
      ctx.fill();
    }

    // Arched inner sanctum doorway
    const doorW = w * 0.34;
    const doorX = x + (w - doorW) / 2;
    const doorY = y + h - 54;
    ctx.fillStyle = '#2d0c24';
    ctx.beginPath();
    ctx.moveTo(doorX, y + h);
    ctx.lineTo(doorX, doorY + 20);
    ctx.arc(doorX + doorW / 2, doorY + 20, doorW / 2, Math.PI, 0);
    ctx.lineTo(doorX + doorW, y + h);
    ctx.fill();
    ctx.strokeStyle = '#ffd54f';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Warm sanctuary glow inside doorway
    const g = ctx.createRadialGradient(x + w / 2, y + h - 18, 4, x + w / 2, y + h - 18, 52);
    g.addColorStop(0, `rgba(255, 224, 130, ${0.4 + lit * 0.5})`);
    g.addColorStop(1, 'rgba(255, 111, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x + w / 2, y + h - 18, 52, 0, Math.PI * 2);
    ctx.fill();

    // Flanking temple lamps
    drawMiniDiya(x + 26, y + h - 10, 1.0);
    drawMiniDiya(x + w - 26, y + h - 10, 1.0);

    ctx.restore();
  }

  function drawVillageHouse(ob) {
    const { x, y, w, h, roof, wall } = ob;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    drawRoundedRect(x + 8, y + h - 10, w, 24, 10);
    ctx.fill();

    // Plaster walls
    drawRoundedRect(x + 8, y + 34, w - 16, h - 34, 6);
    ctx.fillStyle = wall;
    ctx.fill();
    ctx.strokeStyle = '#5d3420';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Slanted terracotta roof
    ctx.beginPath();
    ctx.moveTo(x - 6, y + 42);
    ctx.lineTo(x + 22, y + 4);
    ctx.lineTo(x + w - 22, y + 4);
    ctx.lineTo(x + w + 6, y + 42);
    ctx.closePath();
    ctx.fillStyle = roof;
    ctx.fill();
    ctx.strokeStyle = '#ffd54f';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Roof tile ridges
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 1.5;
    for (let i = 1; i < 6; i++) {
      const rx = x + (w / 6) * i;
      ctx.beginPath();
      ctx.moveTo(rx, y + 8);
      ctx.lineTo(rx, y + 40);
      ctx.stroke();
    }

    // Wooden door + small glowing windows
    ctx.fillStyle = '#5d2f18';
    drawRoundedRect(x + w / 2 - 18, y + h - 46, 36, 46, 5);
    ctx.fill();
    ctx.strokeStyle = '#f5b62b';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#ffe082';
    ctx.fillRect(x + 24, y + 60, 22, 22);
    ctx.fillRect(x + w - 46, y + 60, 22, 22);
    ctx.strokeStyle = '#5d2f18';
    ctx.strokeRect(x + 24, y + 60, 22, 22);
    ctx.strokeRect(x + w - 46, y + 60, 22, 22);

    // Doorstep mini kolam
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h + 11, 20, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Festive door toran
    drawToranLine(x + 12, y + 44, x + w - 12, y + 44, 10, false);

    ctx.restore();
  }

  function drawMarketStall(ob) {
    const { x, y, w, h } = ob;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    drawRoundedRect(x + 6, y + h - 8, w, 18, 8);
    ctx.fill();

    // Counter
    drawRoundedRect(x + 10, y + 32, w - 20, h - 32, 6);
    ctx.fillStyle = '#8d4c26';
    ctx.fill();
    ctx.strokeStyle = '#ffd54f';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Marigold baskets on counter
    for (let i = 0; i < 4; i++) {
      const bx = x + 28 + i * 33;
      ctx.fillStyle = '#5d2f18';
      ctx.beginPath();
      ctx.arc(bx, y + 46, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = i % 2 === 0 ? '#ff9800' : '#ff4081';
      ctx.beginPath();
      ctx.arc(bx, y + 44, 8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Striped festive awning
    const stripes = 6;
    const sw = (w + 8) / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#d81b60' : '#ffb300';
      ctx.beginPath();
      ctx.moveTo(x - 4 + i * sw, y + 6);
      ctx.lineTo(x - 4 + (i + 1) * sw, y + 6);
      ctx.lineTo(x - 4 + (i + 1) * sw, y + 34);
      ctx.arc(x - 4 + i * sw + sw / 2, y + 34, sw / 2, 0, Math.PI);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawPond(pondRect, bridgeRect) {
    ctx.save();
    // Sandy rim
    drawRoundedRect(pondRect.x - 8, pondRect.y - 8, pondRect.w + 16, pondRect.h + 16, 48);
    ctx.fillStyle = '#c49a6c';
    ctx.fill();

    // Water
    const grad = ctx.createLinearGradient(pondRect.x, pondRect.y, pondRect.x, pondRect.y + pondRect.h);
    grad.addColorStop(0, '#0f6f8a');
    grad.addColorStop(1, '#084c61');
    drawRoundedRect(pondRect.x, pondRect.y, pondRect.w, pondRect.h, 42);
    ctx.fillStyle = grad;
    ctx.fill();

    // Gentle ripples
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.6;
    const rOff = Math.sin(state.globalTime * 1.5) * 4;
    ctx.beginPath();
    ctx.ellipse(pondRect.x + 56, pondRect.y + 44, 18 + rOff, 7, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(pondRect.x + 236, pondRect.y + 82, 20 - rOff, 8, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Lily pads & pink lotus flowers
    const lilies = [
      [pondRect.x + 44, pondRect.y + 78, true],
      [pondRect.x + 84, pondRect.y + 92, false],
      [pondRect.x + 224, pondRect.y + 42, true],
      [pondRect.x + 258, pondRect.y + 88, true]
    ];
    for (const [lx, ly, hasFlower] of lilies) {
      ctx.fillStyle = '#2e7d32';
      ctx.beginPath();
      ctx.arc(lx, ly, 14, 0.25, Math.PI * 2 - 0.25);
      ctx.lineTo(lx, ly);
      ctx.fill();
      if (hasFlower) {
        ctx.fillStyle = '#f48fb1';
        for (let i = 0; i < 6; i++) {
          ctx.save();
          ctx.translate(lx, ly);
          ctx.rotate((i / 6) * Math.PI * 2);
          ctx.beginPath();
          ctx.ellipse(0, -5, 3, 6, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.fillStyle = '#ffd54f';
        ctx.beginPath();
        ctx.arc(lx, ly, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Wooden footbridge across center
    ctx.fillStyle = '#7c4724';
    drawRoundedRect(bridgeRect.x, bridgeRect.y - 26, bridgeRect.w, bridgeRect.h + 52, 6);
    ctx.fill();
    ctx.strokeStyle = '#3e2010';
    ctx.lineWidth = 2;
    ctx.stroke();
    for (let by = bridgeRect.y - 16; by < bridgeRect.y + bridgeRect.h + 24; by += 14) {
      ctx.beginPath();
      ctx.moveTo(bridgeRect.x + 4, by);
      ctx.lineTo(bridgeRect.x + bridgeRect.w - 4, by);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawTree(x, y, r, twilight = false) {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(x + 4, y + r * 0.72, r * 1.1, r * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#5d371e';
    ctx.fillRect(x - 8, y - 4, 16, r * 0.85);

    const c1 = twilight ? '#165b4a' : '#256d3b';
    const c2 = twilight ? '#1f7a62' : '#358f49';
    const c3 = twilight ? '#3fa17f' : '#58b35e';

    ctx.fillStyle = c1;
    ctx.beginPath();
    ctx.arc(x - r * 0.42, y - r * 0.15, r * 0.72, 0, Math.PI * 2);
    ctx.arc(x + r * 0.42, y - r * 0.12, r * 0.68, 0, Math.PI * 2);
    ctx.arc(x, y - r * 0.48, r * 0.78, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = c2;
    ctx.beginPath();
    ctx.arc(x - r * 0.25, y - r * 0.34, r * 0.56, 0, Math.PI * 2);
    ctx.arc(x + r * 0.28, y - r * 0.3, r * 0.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = c3;
    ctx.beginPath();
    ctx.arc(x - r * 0.15, y - r * 0.58, r * 0.34, 0, Math.PI * 2);
    ctx.fill();

    // Small festive lights on twilight trees
    if (twilight) {
      const dots = [
        [-14, -18],
        [12, -24],
        [0, -4],
        [18, -6],
        [-18, -2]
      ];
      dots.forEach(([dx, dy], i) => {
        ctx.fillStyle = i % 2 === 0 ? '#ffe082' : '#ffab40';
        ctx.beginPath();
        ctx.arc(x + dx, y + dy, 3, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    ctx.restore();
  }

  function drawMiniDiya(x, y, scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    const flicker = 1 + Math.sin(state.globalTime * 11 + x) * 0.12;

    const g = ctx.createRadialGradient(0, -10, 2, 0, -10, 24 * flicker);
    g.addColorStop(0, 'rgba(255, 224, 130, 0.85)');
    g.addColorStop(1, 'rgba(255, 111, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, -10, 24 * flicker, 0, Math.PI * 2);
    ctx.fill();

    // Clay bowl
    ctx.fillStyle = '#bf360c';
    ctx.beginPath();
    ctx.ellipse(0, 2, 12, 6.5, 0, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#e65100';
    ctx.beginPath();
    ctx.ellipse(0, 0, 12, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffd54f';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Flame
    ctx.fillStyle = '#ffb300';
    ctx.beginPath();
    ctx.moveTo(0, -16 * flicker);
    ctx.quadraticCurveTo(6, -6, 0, 0);
    ctx.quadraticCurveTo(-6, -6, 0, -16 * flicker);
    ctx.fill();

    ctx.fillStyle = '#fff9c4';
    ctx.beginPath();
    ctx.moveTo(0, -11 * flicker);
    ctx.quadraticCurveTo(3, -5, 0, -1);
    ctx.quadraticCurveTo(-3, -5, 0, -11 * flicker);
    ctx.fill();
    ctx.restore();
  }

  function drawCollectible(item) {
    const bobY = Math.sin(state.globalTime * 3.4 + item.bob) * 4.5;
    ctx.save();
    ctx.translate(item.x, item.y + bobY);

    // Golden pulsing aura
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 26);
    g.addColorStop(0, 'rgba(255, 224, 130, 0.72)');
    g.addColorStop(1, 'rgba(255, 143, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fill();

    if (item.type === 'flower') {
      // Marigold bloom
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.fillStyle = i % 2 === 0 ? '#ff7f11' : '#ffb300';
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 9, Math.sin(a) * 9, 6.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffe082';
      ctx.beginPath();
      ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e65100';
      ctx.beginPath();
      ctx.arc(0, 0, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (item.type === 'diya') {
      drawMiniDiya(0, 5, 1.2);
    } else {
      // Festive Brass Kalash with mango leaves & coconut
      ctx.fillStyle = '#2e7d32';
      [-8, -3, 3, 8].forEach((dx) => {
        ctx.beginPath();
        ctx.ellipse(dx, -9, 3.2, 7.5, dx * 0.08, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillStyle = '#f5b62b';
      ctx.beginPath();
      ctx.arc(0, 4, 11.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff3b0';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#c62828';
      ctx.fillRect(-10, 1, 20, 4);
      ctx.fillStyle = '#8d4c26';
      ctx.beginPath();
      ctx.arc(0, -10, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawBonusLaddoo(b) {
    const bobY = Math.sin(state.globalTime * 4.5) * 5;
    ctx.save();
    ctx.translate(b.x, b.y + bobY);
    const g = ctx.createRadialGradient(0, 0, 5, 0, 0, 32);
    g.addColorStop(0, 'rgba(255, 241, 118, 0.95)');
    g.addColorStop(1, 'rgba(255, 152, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 32, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f5a623';
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff9c4';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#ff6f00';
    ctx.beginPath();
    ctx.arc(-4, -3, 2, 0, Math.PI * 2);
    ctx.arc(4, 2, 2, 0, Math.PI * 2);
    ctx.arc(2, -5, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff9c4';
    ctx.font = 'bold 11px Poppins, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('+250', 0, -20);
    ctx.restore();
  }

  function drawNPC(npc) {
    const sway = Math.sin(state.globalTime * 2.5 + npc.phase) * 2.2;
    ctx.save();
    ctx.translate(npc.x, npc.y + sway);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 18, 13, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Kurta body
    ctx.fillStyle = npc.color;
    drawRoundedRect(-10, -4, 20, 22, 6);
    ctx.fill();
    // Sash
    ctx.strokeStyle = npc.sash;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-8, -2);
    ctx.lineTo(8, 14);
    ctx.stroke();
    // Head
    ctx.fillStyle = '#c88b5a';
    ctx.beginPath();
    ctx.arc(0, -12, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#241410';
    ctx.beginPath();
    ctx.arc(0, -15, 9.5, Math.PI, 0);
    ctx.fill();
    // Smile
    ctx.fillStyle = '#241410';
    ctx.fillRect(-3.5, -13, 2, 2);
    ctx.fillRect(1.5, -13, 2, 2);
    ctx.restore();
  }

  function drawPlayer(cheering = false) {
    const p = state.player;
    const moving = Math.hypot(p.vx, p.vy) > 12;
    const step = moving ? Math.sin(p.walkPhase) : 0;
    const hop = cheering ? Math.abs(Math.sin(state.globalTime * 7.5)) * 10 : p.happyTimer > 0 ? Math.abs(Math.sin(state.globalTime * 14)) * 6 : Math.abs(step) * 2.5;

    ctx.save();
    ctx.translate(p.x, p.y);

    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath();
    ctx.ellipse(0, 19, 16, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Soft golden lantern halo in Level 3
    if (state.level === 3 && state.screen === 'playing') {
      const g = ctx.createRadialGradient(0, -4, 6, 0, -4, 88);
      g.addColorStop(0, 'rgba(255, 224, 130, 0.25)');
      g.addColorStop(1, 'rgba(255, 143, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, -4, 88, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.translate(0, -hop);

    // Animated stepping feet
    ctx.fillStyle = '#5d2f18';
    ctx.beginPath();
    ctx.ellipse(-6, 16 + step * 3.5, 5, 3.2, 0, 0, Math.PI * 2);
    ctx.ellipse(6, 16 - step * 3.5, 5, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Dhoti / festive trousers
    ctx.fillStyle = '#fff5e0';
    drawRoundedRect(-11, 5, 22, 12, 4);
    ctx.fill();
    ctx.strokeStyle = '#f5b62b';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Kurta body (peacock teal & saffron trim)
    ctx.fillStyle = '#0e7c7b';
    drawRoundedRect(-12, -10, 24, 21, 7);
    ctx.fill();
    ctx.strokeStyle = '#ffd54f';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Diagonal marigold sash
    ctx.strokeStyle = '#ff9800';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(-10, -8);
    ctx.lineTo(10, 9);
    ctx.stroke();

    // Arms (swinging or cheering!)
    ctx.strokeStyle = '#d39563';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    if (cheering || p.happyTimer > 0) {
      ctx.beginPath();
      ctx.moveTo(-11, -5);
      ctx.lineTo(-20, -22);
      ctx.moveTo(11, -5);
      ctx.lineTo(20, -22);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-12, -4);
      ctx.lineTo(-16, 6 - step * 4);
      ctx.moveTo(12, -4);
      ctx.lineTo(16, 6 + step * 4);
      ctx.stroke();
    }

    // Head
    ctx.fillStyle = '#d39563';
    ctx.beginPath();
    ctx.arc(0, -19, 12, 0, Math.PI * 2);
    ctx.fill();

    // Hair cap + festive red/gold headband
    ctx.fillStyle = '#241410';
    ctx.beginPath();
    ctx.arc(0, -22, 12, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = '#d81b60';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -22, 11.2, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();

    // Expressive eyes & tilak (shift slightly with facing direction)
    if (p.dir !== 'up') {
      const lookX = p.dir === 'left' ? -3 : p.dir === 'right' ? 3 : 0;
      // Tilak
      ctx.fillStyle = '#d81b60';
      ctx.beginPath();
      ctx.arc(lookX, -22, 1.8, 0, Math.PI * 2);
      ctx.fill();

      if (p.blinking) {
        ctx.strokeStyle = '#241410';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-5.5 + lookX, -18);
        ctx.lineTo(-2 + lookX, -18);
        ctx.moveTo(2 + lookX, -18);
        ctx.lineTo(5.5 + lookX, -18);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#241410';
        ctx.beginPath();
        ctx.arc(-4 + lookX, -18, 1.9, 0, Math.PI * 2);
        ctx.arc(4 + lookX, -18, 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
      // Warm smile
      ctx.strokeStyle = '#5d2f18';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(lookX, -14.5, 3.6, 0.2, Math.PI - 0.2);
      ctx.stroke();
    }

    ctx.restore();
  }

  /* ========================================================================
     SCENE RENDERERS
     ======================================================================== */
  function drawHomeScene() {
    // Rich twilight sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#1c062a');
    sky.addColorStop(0.45, '#4b1248');
    sky.addColorStop(0.75, '#b83b3b');
    sky.addColorStop(1, '#2f141e');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Stars
    for (let i = 0; i < 42; i++) {
      const sx = (i * 197) % W;
      const sy = (i * 89) % 240;
      const tw = 0.4 + Math.sin(state.globalTime * 2.5 + i) * 0.4;
      ctx.fillStyle = `rgba(255, 245, 200, ${tw})`;
      ctx.beginPath();
      ctx.arc(sx, sy, (i % 3) * 0.7 + 1, 0, Math.PI * 2);
      ctx.fill();
    }

    // Golden rising full moon behind temple
    const moonGrad = ctx.createRadialGradient(512, 225, 18, 512, 225, 145);
    moonGrad.addColorStop(0, '#fff7cc');
    moonGrad.addColorStop(0.35, 'rgba(255, 213, 79, 0.55)');
    moonGrad.addColorStop(1, 'rgba(255, 143, 0, 0)');
    ctx.fillStyle = moonGrad;
    ctx.beginPath();
    ctx.arc(512, 225, 145, 0, Math.PI * 2);
    ctx.fill();

    // Horizon fireworks
    drawFireworksAndRockets();

    // Rolling dusk hills
    ctx.fillStyle = '#330c2e';
    ctx.beginPath();
    ctx.moveTo(0, 390);
    ctx.quadraticCurveTo(220, 310, 480, 385);
    ctx.quadraticCurveTo(780, 290, W, 380);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.fill();

    // Temple silhouette & courtyard floor
    const ground = ctx.createLinearGradient(0, 390, 0, H);
    ground.addColorStop(0, '#4f1e2e');
    ground.addColorStop(1, '#260a1b');
    ctx.fillStyle = ground;
    ctx.fillRect(0, 390, W, H - 390);

    drawTempleGopuram(402, 232, 220, 175, 0.9);
    drawRangoli(512, 502, 92, state.globalTime, 0.9);

    // Side trees & glowing diyas
    drawTree(110, 380, 52, true);
    drawTree(914, 382, 50, true);
    for (let dx = 120; dx <= W - 120; dx += 112) {
      drawMiniDiya(dx, 424, 1.0);
    }

    // Swaying festival torans across top corners
    drawToranLine(0, 18, 360, 74, 24, false);
    drawToranLine(W, 18, 664, 74, 24, false);
    drawToranLine(0, 48, 320, 112, 26, true);
    drawToranLine(W, 48, 704, 112, 26, true);

    drawLanternsAndPetals();
  }

  function drawLevel1() {
    // Lush sunlit village grass
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#6db362');
    bg.addColorStop(0.55, '#599d4e');
    bg.addColorStop(1, '#44823d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle meadow stripes
    ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    for (let y = 0; y < H; y += 64) {
      ctx.fillRect(0, y, W, 32);
    }

    // Warm ochre village pathways
    ctx.fillStyle = '#e1b97c';
    ctx.fillRect(442, 116, 140, 524); // North-south temple avenue
    ctx.fillRect(0, 274, W, 110); // East-west village lane
    // Central festival plaza circle
    ctx.beginPath();
    ctx.arc(512, 328, 128, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c58f50';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Decorative central village rangoli
    drawRangoli(512, 328, 64, state.globalTime, 0.96);

    // Lotus pond & wooden bridge
    drawPond(state.l1.pondRect, state.l1.bridgeRect);

    // Overhead festive torans across main lanes
    drawToranLine(218, 165, 420, 152, 22, false);
    drawToranLine(604, 152, 804, 165, 22, false);
    drawToranLine(416, 174, 608, 174, 18, true);

    // Collectibles
    for (const item of state.l1.items) {
      if (!item.collected) drawCollectible(item);
    }
    if (state.l1.bonusItem && !state.l1.bonusItem.collected) {
      drawBonusLaddoo(state.l1.bonusItem);
    }

    // Obstacles & NPCs
    for (const ob of state.l1.obstacles) {
      if (ob.kind === 'temple') drawTempleGopuram(ob.x, ob.y, ob.w, ob.h, 0.75);
      else if (ob.kind === 'house') drawVillageHouse(ob);
      else if (ob.kind === 'market') drawMarketStall(ob);
      else if (ob.kind === 'tree') drawTree(ob.x, ob.y, ob.r, false);
    }

    for (const npc of state.l1.npcs) drawNPC(npc);

    // Player
    drawPlayer(false);

    drawParticlesAndTexts();
    drawPetalsOnly();
  }

  function drawLevel2() {
    const progressRatio = state.l2.placedCount / state.l2.totalSlots;

    // Courtyard gradually grows warmer & brighter as decorations are placed!
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#3a1036');
    bg.addColorStop(0.32, '#5c1a40');
    bg.addColorStop(1, '#2b0e24');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Stone courtyard tiles
    drawRoundedRect(64, 132, W - 128, H - 180, 28);
    ctx.fillStyle = '#c89b6e';
    ctx.fill();
    ctx.strokeStyle = '#f5b62b';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Subtle tile grid
    ctx.strokeStyle = 'rgba(92, 42, 24, 0.16)';
    ctx.lineWidth = 1.5;
    for (let x = 144; x < W - 80; x += 80) {
      ctx.beginPath();
      ctx.moveTo(x, 134);
      ctx.lineTo(x, H - 50);
      ctx.stroke();
    }
    for (let y = 190; y < H - 60; y += 64) {
      ctx.beginPath();
      ctx.moveTo(66, y);
      ctx.lineTo(W - 66, y);
      ctx.stroke();
    }

    // Grand warm lighting overlay as courtyard gets decorated
    if (progressRatio > 0) {
      const g = ctx.createRadialGradient(512, 300, 60, 512, 300, 480);
      g.addColorStop(0, `rgba(255, 224, 130, ${0.14 + progressRatio * 0.25})`);
      g.addColorStop(1, 'rgba(255, 111, 0, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }

    // Temple Mandapa & Pillars
    drawTempleGopuram(362, 16, 300, 128, 0.4 + progressRatio * 0.6);

    for (const ob of state.l2.obstacles) {
      if (ob.kind === 'pillar') {
        ctx.fillStyle = '#a44a2a';
        drawRoundedRect(ob.x, ob.y, ob.w, ob.h, 8);
        ctx.fill();
        ctx.strokeStyle = '#ffd54f';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#ffe082';
        ctx.fillRect(ob.x - 4, ob.y - 6, ob.w + 8, 8);
      }
    }

    // 9 interactive decoration slots
    for (const slot of state.l2.slots) {
      const sx = slot.x + (slot.shake > 0 ? Math.sin(slot.shake * 55) * 6 : 0);
      const sy = slot.y;

      if (!slot.placed) {
        const pulse = 0.65 + Math.sin(state.globalTime * 4 + sx) * 0.25;
        ctx.save();
        ctx.translate(sx, sy);

        // Glowing dashed target ring
        ctx.strokeStyle =
          slot.type === state.selectedDecor
            ? `rgba(255, 241, 118, ${pulse})`
            : `rgba(255, 193, 7, ${pulse * 0.55})`;
        ctx.lineWidth = slot.type === state.selectedDecor ? 3.5 : 2;
        ctx.setLineDash([7, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, 34, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Soft fill
        ctx.fillStyle = 'rgba(42, 12, 42, 0.55)';
        ctx.beginPath();
        ctx.arc(0, 0, 30, 0, Math.PI * 2);
        ctx.fill();

        // Hint icon
        ctx.font = '24px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(slot.type === 'flower' ? '🌼' : slot.type === 'light' ? '🪔' : '🦚', 0, 1);

        // Small label chip
        ctx.font = '600 10px Poppins, sans-serif';
        ctx.fillStyle = '#fff5cc';
        ctx.fillText(slot.type.toUpperCase(), 0, 44);
        ctx.restore();
      } else {
        // Render gorgeous placed decoration!
        if (slot.type === 'flower') {
          drawToranLine(sx - 68, sy - 16, sx + 68, sy - 16, 22, false);
        } else if (slot.type === 'light') {
          drawToranLine(sx - 62, sy - 12, sx + 62, sy - 12, 14, true);
          drawMiniDiya(sx - 24, sy + 12, 1.0);
          drawMiniDiya(sx, sy + 16, 1.15);
          drawMiniDiya(sx + 24, sy + 12, 1.0);
        } else {
          if (slot.id === 'sd1') {
            drawRangoli(sx, sy, 74, state.globalTime, 1);
          } else {
            drawRangoli(sx, sy, 36, state.globalTime, 0.92);
            drawCollectible({ type: 'decor', x: sx, y: sy - 8, bob: 0 });
          }
        }
      }
    }

    drawPlayer(false);
    drawParticlesAndTexts();
    drawPetalsOnly();
  }

  function drawLevel3() {
    // Magical twilight festival grounds
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#190a33');
    sky.addColorStop(0.5, '#301447');
    sky.addColorStop(1, '#1d2d3a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Subtle sacred stone floor
    drawRoundedRect(54, 134, W - 108, H - 170, 32);
    ctx.fillStyle = '#2d1c3d';
    ctx.fill();
    ctx.strokeStyle = 'rgba(245, 182, 43, 0.45)';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Central compass avenue leading to the Victory Altar
    ctx.fillStyle = '#432752';
    ctx.fillRect(466, 138, 92, 466);
    ctx.fillRect(140, 294, 744, 62);

    // Decorative shrine pavilions
    const drawShrinePavilion = (x, y, w, h, title, solved) => {
      drawRoundedRect(x, y, w, h, 10);
      ctx.fillStyle = solved ? '#3b5c4f' : '#4a1d48';
      ctx.fill();
      ctx.strokeStyle = solved ? '#81c784' : '#f5b62b';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = solved ? '#c8e6c9' : '#ffe082';
      ctx.font = 'bold 12px Cinzel, serif';
      ctx.textAlign = 'center';
      ctx.fillText(title, x + w / 2, y + h / 2 + 4);
    };

    drawShrinePavilion(204, 120, 122, 64, 'DIYA SHRINE', state.l3.diyaPuzzle.solved);
    drawShrinePavilion(710, 120, 122, 64, 'RANGOLI PAVILION', state.l3.rangoliPuzzle.solved);

    // Trees
    drawTree(96, 120, 34, true);
    drawTree(928, 124, 34, true);
    drawTree(86, 492, 32, true);
    drawTree(938, 486, 32, true);

    // Central Victory Gate / Altar
    const gate = state.l3.gateOpen;
    drawTempleGopuram(404, 24, 216, 124, gate ? 1.0 : 0.25);

    if (gate) {
      const a = state.l3.altarPos;
      const g = ctx.createRadialGradient(a.x, a.y, 10, a.x, a.y, 82 + Math.sin(state.globalTime * 5) * 10);
      g.addColorStop(0, 'rgba(255, 245, 157, 0.92)');
      g.addColorStop(0.55, 'rgba(255, 152, 0, 0.45)');
      g.addColorStop(1, 'rgba(255, 152, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(a.x, a.y, 86, 0, Math.PI * 2);
      ctx.fill();

      drawRangoli(a.x, a.y, 44, state.globalTime * 2, 1);
      ctx.fillStyle = '#fff9c4';
      ctx.font = 'bold 13px Cinzel, serif';
      ctx.textAlign = 'center';
      ctx.fillText('ENTER VICTORY ALTAR ▲', a.x, a.y + 62);
    } else {
      ctx.fillStyle = 'rgba(255, 224, 130, 0.72)';
      ctx.font = '600 12px Poppins, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Gather ${state.l3.totalArtifacts - state.l3.artifactsFound} more artifacts to unlock`, 512, 178);
    }

    // Puzzle 1: West Shrine Diya Sequence (1 -> 2 -> 3 -> 4)
    const dp = state.l3.diyaPuzzle;
    const dxOff = dp.shake > 0 ? Math.sin(dp.shake * 55) * 6 : 0;
    ctx.save();
    ctx.translate(dxOff, 0);
    ctx.fillStyle = 'rgba(255, 224, 130, 0.1)';
    drawRoundedRect(178, 206, 174, 190, 20);
    ctx.fill();
    ctx.strokeStyle = dp.solved ? '#81c784' : 'rgba(255, 213, 79, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = dp.solved ? '#a5d6a7' : '#ffe082';
    ctx.font = '600 11px Poppins, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(dp.solved ? 'FLAME UNLOCKED ✓' : 'LIGHT ORDER: 1 → 2 → 3 → 4', 265, 226);

    for (const lamp of dp.lamps) {
      ctx.save();
      ctx.translate(lamp.x, lamp.y);
      ctx.fillStyle = lamp.lit ? 'rgba(255, 193, 7, 0.35)' : 'rgba(0, 0, 0, 0.35)';
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = lamp.lit ? '#fff176' : 'rgba(245, 182, 43, 0.55)';
      ctx.lineWidth = 2;
      ctx.stroke();

      if (lamp.lit) {
        drawMiniDiya(0, 6, 1.15);
      } else {
        ctx.fillStyle = '#8d4c26';
        ctx.beginPath();
        ctx.ellipse(0, 6, 11, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffe082';
        ctx.font = 'bold 14px Cinzel, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(lamp.order), 0, -4);
      }
      ctx.restore();
    }
    ctx.restore();

    // Puzzle 2: East Pavilion Rangoli Color Match
    const rp = state.l3.rangoliPuzzle;
    ctx.fillStyle = 'rgba(255, 224, 130, 0.1)';
    drawRoundedRect(646, 260, 256, 182, 20);
    ctx.fill();
    ctx.strokeStyle = rp.solved ? '#81c784' : 'rgba(255, 213, 79, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = rp.solved ? '#a5d6a7' : '#ffe082';
    ctx.font = '600 11px Poppins, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(rp.solved ? 'ROYAL KALASH UNLOCKED ✓' : 'MATCH PATTERN (CLICK TO CYCLE)', 774, 282);

    // Reference target dots
    rp.target.forEach((ci, i) => {
      const rx = 716 + i * 58;
      ctx.fillStyle = rp.palette[ci].color;
      ctx.beginPath();
      ctx.arc(rx, 314, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff9c4';
      ctx.lineWidth = 2;
      ctx.stroke();
    });

    // Interactive Rangoli tiles
    rp.tiles.forEach((t) => {
      const col = rp.palette[t.colorIdx].color;
      ctx.save();
      ctx.translate(t.x, t.y);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(0, 0, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff9c4';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Inner flower star motif
      ctx.fillStyle = 'rgba(255,255,255,0.38)';
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((i / 6) * Math.PI * 2 + (rp.solved ? state.globalTime : 0));
        ctx.beginPath();
        ctx.ellipse(0, -12, 4, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    });

    // 3 Hidden Artifacts (grow brighter & shimmer as player approaches!)
    for (const h of state.l3.hiddenItems) {
      if (h.found) continue;
      const d = dist(state.player.x, state.player.y, h.x, h.y);
      const proximity = clamp(1 - d / 240, 0.25, 1);
      const pulse = 0.7 + Math.sin(state.globalTime * 4.5 + h.x) * 0.3;

      ctx.save();
      ctx.translate(h.x, h.y);
      const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 24 + proximity * 26);
      g.addColorStop(0, `rgba(255, 241, 118, ${proximity * pulse * 0.85})`);
      g.addColorStop(1, 'rgba(255, 143, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 24 + proximity * 26, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = 0.38 + proximity * 0.62;
      ctx.font = '26px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(h.icon, 0, 0);
      if (proximity > 0.6) {
        ctx.font = '600 10px Poppins, sans-serif';
        ctx.fillStyle = '#fff5cc';
        ctx.fillText(h.name, 0, 26);
      }
      ctx.restore();
    }

    drawPlayer(false);
    drawParticlesAndTexts();
    drawLanternsAndPetals();
  }

  function drawFinaleScene() {
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#120320');
    sky.addColorStop(0.52, '#3a0e42');
    sky.addColorStop(1, '#260a1e');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Stars
    for (let i = 0; i < 65; i++) {
      const sx = (i * 173) % W;
      const sy = (i * 71) % 340;
      const tw = 0.4 + Math.sin(state.globalTime * 3 + i) * 0.5;
      ctx.fillStyle = `rgba(255, 250, 220, ${tw})`;
      ctx.beginPath();
      ctx.arc(sx, sy, (i % 2) + 1.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // Spectacular live fireworks behind the temple
    drawFireworksAndRockets();

    // Glowing temple ground
    ctx.fillStyle = '#471a30';
    ctx.fillRect(0, 442, W, H - 442);
    drawTempleGopuram(392, 290, 240, 168, 1.0);
    drawRangoli(512, 540, 96, state.globalTime * 1.4, 1);

    for (let dx = 72; dx <= W - 72; dx += 88) {
      drawMiniDiya(dx, 466, 1.1);
    }

    // Cheering player & villagers
    state.player.x = 512;
    state.player.y = 532;
    state.player.dir = 'down';
    drawPlayer(true);
    drawNPC({ x: 356, y: 518, color: '#e91e63', sash: '#ffd54f', phase: 0.4 });
    drawNPC({ x: 668, y: 518, color: '#ff9800', sash: '#fff59d', phase: 1.5 });

    drawLanternsAndPetals();
  }

  function drawFireworksAndRockets() {
    for (const r of state.rockets) {
      ctx.fillStyle = '#fff9c4';
      ctx.beginPath();
      ctx.arc(r.x, r.y, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(r.x, r.y);
      ctx.lineTo(r.x - r.vx * 0.06, r.y + 18);
      ctx.stroke();
    }

    for (const f of state.fireworks) {
      const a = clamp(f.life / f.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = f.color;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawParticlesAndTexts() {
    for (const p of state.particles) {
      const a = clamp(p.life / p.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    for (const ft of state.floatingTexts) {
      const a = clamp(ft.life / ft.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = 'bold 17px Cinzel, Poppins, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(28, 6, 30, 0.85)';
      ctx.lineWidth = 4;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }

  function drawPetalsOnly() {
    for (const pt of state.petals) {
      ctx.save();
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rot);
      ctx.fillStyle = pt.color;
      ctx.globalAlpha = 0.78;
      ctx.beginPath();
      ctx.ellipse(0, 0, pt.size, pt.size * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawLanternsAndPetals() {
    for (const l of state.lanterns) {
      ctx.save();
      ctx.translate(l.x, l.y);
      ctx.globalAlpha = l.alpha;
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, l.size * 2.2);
      g.addColorStop(0, 'rgba(255, 224, 130, 0.85)');
      g.addColorStop(1, 'rgba(255, 111, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, l.size * 2.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffab40';
      drawRoundedRect(-l.size * 0.45, -l.size * 0.65, l.size * 0.9, l.size * 1.15, 4);
      ctx.fill();
      ctx.fillStyle = '#fff59d';
      ctx.beginPath();
      ctx.arc(0, l.size * 0.1, l.size * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    drawPetalsOnly();
  }

  function render() {
    ctx.save();
    if (state.screenShake > 0) {
      ctx.translate(rand(-state.screenShake, state.screenShake), rand(-state.screenShake, state.screenShake));
    }

    if (state.screen === 'home') {
      drawHomeScene();
    } else if (state.screen === 'finale') {
      drawFinaleScene();
    } else if (state.level === 1 && state.l1) {
      drawLevel1();
    } else if (state.level === 2 && state.l2) {
      drawLevel2();
    } else if (state.level === 3 && state.l3) {
      drawLevel3();
    }
    ctx.restore();
  }

  /* ========================================================================
     EVENT LISTENERS (Keyboard, Buttons, Touch Controls)
     ======================================================================== */
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    keys.add(e.code);

    if (e.code === 'KeyP' || e.code === 'Escape') {
      if (!ui.howToModal.classList.contains('hidden')) {
        ui.howToModal.classList.add('hidden');
      } else if (!ui.badgesModal.classList.contains('hidden')) {
        ui.badgesModal.classList.add('hidden');
      } else if (state.screen === 'playing' || state.screen === 'paused') {
        togglePause();
      }
      return;
    }

    if (e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter') {
      if (state.screen === 'playing') {
        handleActionTrigger();
      }
    }

    if (state.screen === 'playing' && state.level === 2) {
      if (e.code === 'Digit1') { state.selectedDecor = 'flower'; syncPaletteUI(); audio.click(); }
      if (e.code === 'Digit2') { state.selectedDecor = 'light'; syncPaletteUI(); audio.click(); }
      if (e.code === 'Digit3') { state.selectedDecor = 'decor'; syncPaletteUI(); audio.click(); }
    }
  });

  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
  });

  // Mobile D-pad binding
  document.querySelectorAll('.dpad-btn').forEach((btn) => {
    const dir = btn.dataset.dir;
    const start = (ev) => {
      ev.preventDefault();
      audio.unlock();
      touchDir[dir] = true;
      btn.classList.add('pressed');
    };
    const end = (ev) => {
      ev.preventDefault();
      touchDir[dir] = false;
      btn.classList.remove('pressed');
    };
    btn.addEventListener('pointerdown', start);
    btn.addEventListener('pointerup', end);
    btn.addEventListener('pointerleave', end);
    btn.addEventListener('pointercancel', end);
  });

  ui.btnTouchAction.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    handleActionTrigger();
  });

  // Level 2 palette buttons
  document.querySelectorAll('.palette-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.click();
      state.selectedDecor = btn.dataset.decor;
      syncPaletteUI();
    });
  });

  // Navigation & Modal buttons
  ui.btnStartGame.addEventListener('click', startGame);
  ui.btnHowToPlay.addEventListener('click', () => {
    audio.click();
    ui.howToModal.classList.remove('hidden');
  });
  ui.btnCloseHowTo.addEventListener('click', () => {
    audio.click();
    ui.howToModal.classList.add('hidden');
  });
  ui.btnGotIt.addEventListener('click', () => {
    ui.howToModal.classList.add('hidden');
    startGame();
  });

  ui.btnBadges.addEventListener('click', () => {
    audio.click();
    renderBadgesModal();
    ui.badgesModal.classList.remove('hidden');
  });
  ui.btnCloseBadges.addEventListener('click', () => {
    audio.click();
    ui.badgesModal.classList.add('hidden');
  });
  ui.btnCloseBadgesFooter.addEventListener('click', () => {
    audio.click();
    ui.badgesModal.classList.add('hidden');
  });

  const handleToggleSound = () => {
    audio.toggleMute();
    updateSoundUI();
  };
  ui.btnSoundHome.addEventListener('click', handleToggleSound);
  ui.btnSoundHud.addEventListener('click', handleToggleSound);

  ui.btnPause.addEventListener('click', togglePause);
  ui.btnResume.addEventListener('click', togglePause);
  ui.btnRestartLevel.addEventListener('click', () => {
    audio.click();
    startLevel(state.level);
  });
  ui.btnRestartFull.addEventListener('click', startGame);
  ui.btnRestartHud.addEventListener('click', startGame);
  ui.btnHomeFromPause.addEventListener('click', goHome);

  ui.btnNextLevel.addEventListener('click', () => {
    audio.click();
    startLevel(state.level + 1);
  });

  ui.btnPlayAgain.addEventListener('click', startGame);
  ui.btnFinaleHome.addEventListener('click', goHome);

  // Initialize UI & start loop
  updateSoundUI();
  updateHUD();

  let lastTime = performance.now();
  function gameLoop(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    update(dt);
    render();
    requestAnimationFrame(gameLoop);
  }
  requestAnimationFrame(gameLoop);
})();
