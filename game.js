// ============================================================================
// KNIGHT ELITE - FLASH REMAKE (Complete 50-Wave Top-Down Castle Defense Engine)
// ============================================================================

(() => {
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const VIEW_W = canvas.width;   // 1280 (Viewport width)
  const VIEW_H = canvas.height;  // 780  (Viewport height)
  const W = 1920;                // Expanded World Map Width (2x larger!)
  const H = 1200;                // Expanded World Map Height (2x larger!)

  const camera = {
    x: (W - VIEW_W) / 2,
    y: (H - VIEW_H) / 2
  };

  function updateCamera() {
    if (!state || !state.player) return;
    const targetX = Math.max(0, Math.min(W - VIEW_W, state.player.x - VIEW_W / 2));
    const targetY = Math.max(0, Math.min(H - VIEW_H, state.player.y - VIEW_H / 2));
    camera.x += (targetX - camera.x) * 0.18;
    camera.y += (targetY - camera.y) * 0.18;
  }

  // Map / Floor Background Image
  const mapBgImage = new Image();
  let mapBgLoaded = false;
  mapBgImage.onload = () => {
    mapBgLoaded = true;
  };
  mapBgImage.src = 'map.jpg';

  // Enemy Top-Down Sprites (Extracted from uploaded sprite sheet)
  const enemySprites = {
    basic_orc: { img: new Image(), loaded: false },
    crossbowman: { img: new Image(), loaded: false },
    berserker: { img: new Image(), loaded: false },
    armored_orc: { img: new Image(), loaded: false },
    orc_boss: { img: new Image(), loaded: false },
    orc_rogue: { img: new Image(), loaded: false }
  };

  Object.entries({
    basic_orc: 'enemy_basic_orc.png',
    crossbowman: 'enemy_crossbowman.png',
    berserker: 'enemy_berserker.png',
    armored_orc: 'enemy_armored_orc.png',
    orc_boss: 'enemy_orc_boss.png',
    orc_rogue: 'enemy_orc_rogue.png'
  }).forEach(([key, src]) => {
    enemySprites[key].img.onload = () => {
      enemySprites[key].loaded = true;
    };
    enemySprites[key].img.src = src;
  });

  // --------------------------------------------------------------------------
  // SOUND ENGINE & BATTLE MUSIC (Main, Music, Effects Channels + MP3 Loop)
  // --------------------------------------------------------------------------
  const AUDIO_SETTINGS_KEY = 'knight_elite_audio_v1';
  const audioSettings = {
    main: 1.0,
    music: 0.45,
    effects: 0.85,
    prevMain: 1.0,
    prevMusic: 0.45,
    prevEffects: 0.85
  };

  try {
    const savedAudio = localStorage.getItem(AUDIO_SETTINGS_KEY);
    if (savedAudio) {
      Object.assign(audioSettings, JSON.parse(savedAudio));
    }
  } catch (e) {}

  let soundEnabled = true;
  let audioCtx = null;
  let sfxMasterGain = null;

  const battleMusic = new Audio('battle_music.mp3');
  battleMusic.loop = true;

  const prepMusic = new Audio('prep_music.mp3');
  prepMusic.loop = true;

  function applyAudioVolumes() {
    const musicVol = soundEnabled ? Math.max(0, Math.min(1, audioSettings.main * audioSettings.music)) : 0;
    battleMusic.volume = musicVol;
    prepMusic.volume = musicVol;

    if (sfxMasterGain && audioCtx) {
      const sfxVol = soundEnabled ? Math.max(0, Math.min(1, audioSettings.main * audioSettings.effects)) : 0;
      sfxMasterGain.gain.setValueAtTime(sfxVol, audioCtx.currentTime);
    }

    try {
      localStorage.setItem(AUDIO_SETTINGS_KEY, JSON.stringify(audioSettings));
    } catch (e) {}
  }

  applyAudioVolumes();

  function startBattleMusic() {
    stopPrepMusic();
    if (!soundEnabled || audioSettings.main <= 0 || audioSettings.music <= 0) return;
    try {
      applyAudioVolumes();
      battleMusic.currentTime = 0;
      const playPromise = battleMusic.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {});
      }
    } catch (e) {}
  }

  function stopBattleMusic() {
    try {
      battleMusic.pause();
      battleMusic.currentTime = 0;
    } catch (e) {}
  }

  function startPrepMusic() {
    stopBattleMusic();
    if (!soundEnabled || audioSettings.main <= 0 || audioSettings.music <= 0) return;
    try {
      applyAudioVolumes();
      if (prepMusic.paused) {
        const playPromise = prepMusic.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {});
        }
      }
    } catch (e) {}
  }

  function stopPrepMusic() {
    try {
      prepMusic.pause();
      prepMusic.currentTime = 0;
    } catch (e) {}
  }

  function syncBattleMusicState() {
    try {
      applyAudioVolumes();
      if (!soundEnabled || audioSettings.main <= 0 || audioSettings.music <= 0 || !state || !state.running) {
        stopBattleMusic();
        stopPrepMusic();
        return;
      }

      if (state.waveActive) {
        stopPrepMusic();
        if (state.paused) {
          battleMusic.pause();
        } else {
          const playPromise = battleMusic.play();
          if (playPromise && typeof playPromise.catch === 'function') {
            playPromise.catch(() => {});
          }
        }
      } else {
        stopBattleMusic();
        const playPromise = prepMusic.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {});
        }
      }
    } catch (e) {}
  }

  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        audioCtx = new AC();
        sfxMasterGain = audioCtx.createGain();
        sfxMasterGain.connect(audioCtx.destination);
        applyAudioVolumes();
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
  }

  let lastHitSfxAt = 0;

  function playSfx(type) {
    if (!soundEnabled || audioSettings.main <= 0 || audioSettings.effects <= 0) return;
    if (type === 'hit') {
      const tNow = performance.now();
      if (tNow - lastHitSfxAt < 45) return; // Throttle hit sfx for large AoE hordes
      lastHitSfxAt = tNow;
    }
    try {
      ensureAudio();
      if (!audioCtx || !sfxMasterGain) return;
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(sfxMasterGain);

      if (type === 'swing') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.exponentialRampToValueAtTime(75, now + 0.11);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.11);
        osc.start(now);
        osc.stop(now + 0.11);
      } else if (type === 'shoot') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(140, now + 0.09);
        gain.gain.setValueAtTime(0.11, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.09);
        osc.start(now);
        osc.stop(now + 0.09);
      } else if (type === 'hit') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(135, now);
        osc.frequency.exponentialRampToValueAtTime(55, now + 0.08);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.08);
        osc.start(now);
        osc.stop(now + 0.08);
      } else if (type === 'coin') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, now);
        osc.frequency.setValueAtTime(1180, now + 0.05);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.13);
        osc.start(now);
        osc.stop(now + 0.13);
      } else if (type === 'repair') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.setValueAtTime(440, now + 0.04);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.08);
        osc.start(now);
        osc.stop(now + 0.08);
      } else if (type === 'horn') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(165, now);
        osc.frequency.exponentialRampToValueAtTime(220, now + 0.35);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.55);
        osc.start(now);
        osc.stop(now + 0.55);
      } else if (type === 'levelup') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.setValueAtTime(554, now + 0.09);
        osc.frequency.setValueAtTime(659, now + 0.18);
        osc.frequency.setValueAtTime(880, now + 0.27);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.45);
        osc.start(now);
        osc.stop(now + 0.45);
      } else if (type === 'roar') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(145, now);
        osc.frequency.exponentialRampToValueAtTime(48, now + 0.48);
        gain.gain.setValueAtTime(0.24, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.5);
        osc.start(now);
        osc.stop(now + 0.5);
      } else if (type === 'dash') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(360, now);
        osc.frequency.exponentialRampToValueAtTime(110, now + 0.14);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.15);
        osc.start(now);
        osc.stop(now + 0.15);
      } else if (type === 'slam') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(125, now);
        osc.frequency.exponentialRampToValueAtTime(34, now + 0.35);
        gain.gain.setValueAtTime(0.28, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.38);
        osc.start(now);
        osc.stop(now + 0.38);
      }
    } catch (e) {
      // Ignore audio issues
    }
  }

  // --------------------------------------------------------------------------
  // GAME DATA: WEAPONS, ARMOR, BARRICADES, TRAPS, TROOPS, SKILLS
  // --------------------------------------------------------------------------
  const MELEE_WEAPONS = [
    { id: 'rusty_sword', name: 'Rezavý meč', cost: 0, dmg: 22, range: 52, cd: 0.36, arc: 1.35, color: '#a8a29e', desc: 'Základní železný meč.' },
    { id: 'steel_broad', name: 'Ocelový široký meč', cost: 130, dmg: 38, range: 58, cd: 0.34, arc: 1.45, color: '#e2e8f0', desc: 'Vyvážený rytířský meč (+38 poškození).' },
    { id: 'battle_axe', name: 'Trpasličí válečná sekera', cost: 340, dmg: 64, range: 62, cd: 0.40, arc: 1.75, color: '#cbd5e1', desc: 'Široký sek zasahující více skřetů.' },
    { id: 'paladin_hammer', name: 'Paladinské kladivo', cost: 720, dmg: 105, range: 64, cd: 0.42, arc: 1.85, knockback: 18, color: '#fde047', desc: 'Drží hordy zpátky silným odhozením.' },
    { id: 'orcbane', name: 'ORCBANE (Zhouba skřetů)', cost: 1550, dmg: 195, range: 74, cd: 0.28, arc: 2.1, knockback: 22, color: '#38bdf8', desc: 'Legendární zářící čepel z původní hry!' },
    { id: 'royal_halberd', name: 'Královská halapartna', cost: 2800, dmg: 310, range: 86, cd: 0.25, arc: 2.3, knockback: 26, color: '#f43f5e', desc: 'Maximální dosah a ničivá síla proti Ogrům.' }
  ];

  const RANGED_WEAPONS = [
    { id: 'light_xbow', name: 'Lehká kuše', cost: 0, dmg: 18, cd: 0.42, speed: 540, shots: 1, pierce: 1, color: '#d6d3d1', desc: 'Základní kuše pro střelbu přes hradby.' },
    { id: 'heavy_arbalest', name: 'Těžká arbalesta', cost: 160, dmg: 38, cd: 0.46, speed: 640, shots: 1, pierce: 2, color: '#93c5fd', desc: 'Silné šipky pronikající 2 nepřáteli.' },
    { id: 'repeater_xbow', name: 'Opakovací kuše', cost: 420, dmg: 34, cd: 0.19, speed: 620, shots: 1, pierce: 2, color: '#fcd34d', desc: 'Velmi vysoká rychlost střelby.' },
    { id: 'multi_ballista', name: 'Trojitá kuše (rozptyl)', cost: 920, dmg: 52, cd: 0.34, speed: 650, shots: 3, pierce: 2, color: '#4ade80', desc: 'Vystřelí 3 průrazné šipky najednou.' },
    { id: 'dragon_cannon', name: 'Dračí ruční dělo', cost: 1950, dmg: 165, cd: 0.44, speed: 580, shots: 1, pierce: 1, splash: 68, color: '#fb7185', desc: 'Explozivní střely ničící celé skupiny skřetů!' }
  ];

  const ARMOR_UPGRADES = [
    { id: 'armor_1', name: 'Kožená zbroj & Pukléř', cost: 120, hpBonus: 60, defBonus: 0.12, desc: '+60 Max HP, -12 % poškození od nepřátel' },
    { id: 'armor_2', name: 'Kroužková zbroj & Štít', cost: 320, hpBonus: 130, defBonus: 0.25, desc: '+130 Max HP, -25 % poškození' },
    { id: 'armor_3', name: 'Rytířská plátová zbroj', cost: 750, hpBonus: 250, defBonus: 0.40, desc: '+250 Max HP, -40 % poškození' },
    { id: 'armor_4', name: 'Královská zbroj Elite', cost: 1600, hpBonus: 450, defBonus: 0.58, desc: '+450 Max HP, -58 % poškození + regenerace' }
  ];

  const BARRICADE_TIERS = [
    { level: 1, name: 'Dřevěné barikády', cost: 0, maxHp: 350, color: '#854d0e', desc: 'Základní dřevěné barikády ve všech 4 vchodech.' },
    { level: 2, name: 'Dubové kované brány', cost: 180, maxHp: 650, color: '#713f12', desc: 'Zvyšuje výdrž všech 4 bran na 650 HP.' },
    { level: 3, name: 'Kamenné zesílené brány', cost: 450, maxHp: 1150, color: '#64748b', desc: 'Zvyšuje výdrž všech 4 bran na 1150 HP.' },
    { level: 4, name: 'Ocelové pevnostní brány', cost: 950, maxHp: 1900, color: '#475569', desc: 'Zvyšuje výdrž všech 4 bran na 1900 HP.' },
    { level: 5, name: 'Runové trpasličí brány', cost: 1850, maxHp: 3200, color: '#0ea5e9', desc: 'Extrémní výdrž 3200 HP + automatická regenerace!' }
  ];

  const TRAP_UPGRADES = [
    { id: 'minimap', name: '🗺️ Taktická minimapa pevnosti', cost: 400, desc: 'Odemkne kruhovou minimapu v levém dolním rohu (ukazuje nepřátele, vojsko a stav bran).' },
    { id: 'spikes_1', name: 'Dřevěné kůly u bran (Úr. 1)', cost: 150, spikeDmg: 14, desc: 'Zraňuje skřety útočící na barikády (14 DPS).' },
    { id: 'spikes_2', name: 'Ocelové bodce u bran (Úr. 2)', cost: 420, spikeDmg: 34, req: 'spikes_1', desc: 'Ostré ocelové bodce u všech 4 bran (34 DPS).' },
    { id: 'spikes_3', name: 'Krvavé hroty zkázy (Úr. 3)', cost: 980, spikeDmg: 75, req: 'spikes_2', desc: 'Masivní bodce drtící útočníky u bran (75 DPS).' },
    { id: 'sawmill_1', name: 'Parní cirkulárky u bran', cost: 620, sawDmg: 60, desc: 'Nainstaluje rotující pilové kotouče před 4 brány!' },
    { id: 'sawmill_2', name: 'Dvojité diamantové pily', cost: 1350, sawDmg: 135, req: 'sawmill_1', desc: 'Zdvojnásobí výkon pilových kotoučů u bran.' },
    { id: 'castle_banners', name: 'Královské válečné prapory', cost: 500, auraBonus: 0.2, desc: 'Zvyšuje útok všech tvých vojáků o +20 %.' }
  ];

  const TROOP_TYPES = [
    {
      id: 'soldier',
      name: 'Hradní pěšák (Meč)',
      baseCost: 75,
      hp: 160,
      dmg: 20,
      range: 34,
      cd: 0.55,
      speed: 115,
      ranged: false,
      color: '#60a5fa',
      desc: 'Drží linii za branami a seká skřety, kteří proniknou.'
    },
    {
      id: 'archer',
      name: 'Elitní lučištník',
      baseCost: 110,
      hp: 110,
      dmg: 22,
      range: 270,
      cd: 0.65,
      speed: 110,
      ranged: true,
      projColor: '#fde047',
      color: '#22c55e',
      desc: 'Střílí šípy z bezpečí nádvoří přímo přes hradby a brány!'
    },
    {
      id: 'knight',
      name: 'Těžký královský rytíř',
      baseCost: 240,
      hp: 390,
      dmg: 48,
      range: 42,
      cd: 0.50,
      speed: 105,
      ranged: false,
      color: '#f59e0b',
      desc: 'Těžkooděnec s obrovskou výdrží a silným útokem nablízko.'
    },
    {
      id: 'wizard',
      name: 'Hradní arcimág',
      baseCost: 380,
      hp: 150,
      dmg: 68,
      range: 290,
      cd: 0.95,
      speed: 100,
      ranged: true,
      splash: 55,
      projColor: '#c084fc',
      color: '#a855f7',
      desc: 'Metá ohnivé a magické koule přes hradby s plošným výbuchem!'
    }
  ];

  const SKILLS = [
    { id: 'melee_mastery', name: 'Mistr meče', max: 5, desc: '+15 % poškození zbraní nablízko za úroveň.' },
    { id: 'ranged_mastery', name: 'Ostrostřelec', max: 5, desc: '+15 % poškození střelných zbraní za úroveň.' },
    { id: 'dash_mastery', name: 'Rytířský úskok (Dash [SHIFT])', max: 5, desc: '-1.5 s cooldown Dashe za úroveň (z 10 s až na 2.5 s) a +15 % délka úskoku.' },
    { id: 'engineer', name: 'Královský stavitel', max: 5, desc: '+30 % rychlost opravování bran [F] a +10 % HP bran.' },
    { id: 'warlord', name: 'Velitel posádky', max: 5, desc: '+18 % zdraví a poškození tvých najatých vojáků.' },
    { id: 'greed', name: 'Válečná kořist', max: 5, desc: '+15 % získaného zlata ze všech zabitých skřetů.' },
    { id: 'vitality', name: 'Rytířská odolnost', max: 5, desc: '+40 Max HP rytíře a +3 HP/s regenerace zdraví.' }
  ];

  const DASH_BASE_CD = 10.0; // 10 seconds base cooldown
  const DASH_BASE_DIST = 165; // Base dash distance in pixels

  // --------------------------------------------------------------------------
  // CASTLE GEOMETRY & 4 BARRICADE DOORS (Aligned with map.jpg at 1920x1200)
  // --------------------------------------------------------------------------
  // Courtyard box aligned with painted stone walls & towers in map.jpg (2x scale)
  const CASTLE = {
    x: 336,
    y: 236,
    w: 1088,
    h: 736,
    wallThick: 72
  };

  // 4 Entrances matching the 4 openings in map.jpg: Top, Bottom, Left, Right
  function createInitialGates() {
    const cx = CASTLE.x;
    const cy = CASTLE.y;
    const cw = CASTLE.w;
    const ch = CASTLE.h;
    return [
      { id: 0, name: 'Severní brána',  side: 'top',    x: 890,      y: cy,       w: 252, h: 52, hp: 350, maxHp: 350, postX: 890,          postY: cy + 88,      sawAngle: 0 },
      { id: 1, name: 'Jižní brána',    side: 'bottom', x: 908,      y: cy + ch,  w: 216, h: 52, hp: 350, maxHp: 350, postX: 908,          postY: cy + ch - 88, sawAngle: 0 },
      { id: 2, name: 'Západní brána',  side: 'left',   x: cx,       y: 608,      w: 52,  h: 144, hp: 350, maxHp: 350, postX: cx + 88,      postY: 608,          sawAngle: 0 },
      { id: 3, name: 'Východní brána', side: 'right',  x: cx + cw,  y: 608,      w: 52,  h: 144, hp: 350, maxHp: 350, postX: cx + cw - 88, postY: 608,          sawAngle: 0 }
    ];
  }

  // Solid wall segments around the courtyard (aligned to painted walls & corner towers on map.jpg)
  function getWallSegments() {
    const cx = CASTLE.x;
    const cy = CASTLE.y;
    const cw = CASTLE.w;
    const ch = CASTLE.h;
    const t = CASTLE.wallThick;
    const halfT = t / 2;

    return [
      // Top wall (split by North Gate: x = 764..1016)
      { x: cx - halfT, y: cy - halfT, w: 764 - (cx - halfT), h: t },
      { x: 1016, y: cy - halfT, w: (cx + cw + halfT) - 1016, h: t },

      // Bottom wall (split by South Gate: x = 800..1016)
      { x: cx - halfT, y: cy + ch - halfT, w: 800 - (cx - halfT), h: t },
      { x: 1016, y: cy + ch - halfT, w: (cx + cw + halfT) - 1016, h: t },

      // Left wall (split by West Gate: y = 536..680)
      { x: cx - halfT, y: cy - halfT, w: t, h: 536 - (cy - halfT) },
      { x: cx - halfT, y: 680, w: t, h: (cy + ch + halfT) - 680 },

      // Right wall (split by East Gate: y = 536..680)
      { x: cx + cw - halfT, y: cy - halfT, w: t, h: 536 - (cy - halfT) },
      { x: cx + cw - halfT, y: 680, w: t, h: (cy + ch + halfT) - 680 },

      // 4 Corner Tower collision boxes matching the big round stone towers on map.jpg
      { x: 220, y: 90,  w: 210, h: 230 }, // Top-left tower
      { x: 1310, y: 90,  w: 210, h: 230 }, // Top-right tower
      { x: 230, y: 810, w: 210, h: 230 }, // Bottom-left tower
      { x: 1310, y: 810, w: 210, h: 230 }  // Bottom-right tower
    ];
  }

  const WALL_SEGMENTS = getWallSegments();

  // --------------------------------------------------------------------------
  // GAME STATE & DEV CONFIG
  // --------------------------------------------------------------------------
  let state = null;
  let waveSnapshot = null; // Snapshot at start of wave so player can retry wave
  const devConfig = {
    godMode: false,
    speedMult: 1
  };

  function createNewGameState() {
    return {
      running: false,
      paused: false,
      wave: 1,
      maxWaves: 50,
      waveActive: false,
      enemiesToSpawn: [],
      spawnTimer: 0,
      gold: 120,
      potions: 2,
      potionCost: 45,
      score: 0,
      kills: 0,

      // Player RPG stats
      level: 1,
      xp: 0,
      xpNext: 100,
      skillPoints: 1,
      skills: {
        melee_mastery: 0,
        ranged_mastery: 0,
        dash_mastery: 0,
        engineer: 0,
        warlord: 0,
        greed: 0,
        vitality: 0
      },

      // Equipment ownership
      ownedMelee: ['rusty_sword'],
      equippedMelee: 'rusty_sword',
      ownedRanged: ['light_xbow'],
      equippedRanged: 'light_xbow',
      activeSlot: 'melee', // 'melee' | 'ranged'
      ownedArmor: [],
      barricadeTier: 1,
      ownedTraps: [],

      // Player entity
      player: {
        x: CASTLE.x + CASTLE.w / 2,
        y: CASTLE.y + CASTLE.h / 2,
        r: 16,
        hp: 160,
        maxHp: 160,
        speed: 225,
        angle: 0,
        attackCd: 0,
        swingTimer: 0,
        swingDir: 0,
        repairSoundCd: 0,
        ultReady: true,
        roarTimer: 0,
        roarDir: 0,
        dashCd: 0,
        dashTimer: 0,
        dashTrail: []
      },

      // Troop command stance: 'hold' (guard gates) or 'follow' (group around knight)
      troopStance: 'hold',
      maxTroops: 16,
      troops: [],

      gates: createInitialGates(),
      enemies: [],
      projectiles: [],
      bossShockwaves: [],
      particles: [],
      floatingTexts: [],
      lootCoins: []
    };
  }

  // --------------------------------------------------------------------------
  // DERIVED STATS & HELPERS
  // --------------------------------------------------------------------------
  function getMeleeWeapon() {
    return MELEE_WEAPONS.find(w => w.id === state.equippedMelee) || MELEE_WEAPONS[0];
  }

  function getRangedWeapon() {
    return RANGED_WEAPONS.find(w => w.id === state.equippedRanged) || RANGED_WEAPONS[0];
  }

  function getPlayerMaxHp() {
    let hp = 160;
    for (const aId of state.ownedArmor) {
      const a = ARMOR_UPGRADES.find(x => x.id === aId);
      if (a) hp += a.hpBonus;
    }
    hp += state.skills.vitality * 45;
    return hp;
  }

  function getPlayerDamageReduction() {
    let def = 0;
    for (const aId of state.ownedArmor) {
      const a = ARMOR_UPGRADES.find(x => x.id === aId);
      if (a && a.defBonus > def) def = a.defBonus;
    }
    return def;
  }

  function getSpikeDps() {
    let dps = 0;
    for (const tId of state.ownedTraps) {
      const t = TRAP_UPGRADES.find(x => x.id === tId);
      if (t && t.spikeDmg && t.spikeDmg > dps) dps = t.spikeDmg;
    }
    return dps;
  }

  function getSawDps() {
    let dps = 0;
    for (const tId of state.ownedTraps) {
      const t = TRAP_UPGRADES.find(x => x.id === tId);
      if (t && t.sawDmg && t.sawDmg > dps) dps = t.sawDmg;
    }
    return dps;
  }

  function getGateMaxHp() {
    const tierObj = BARRICADE_TIERS.find(t => t.level === state.barricadeTier) || BARRICADE_TIERS[0];
    const mult = 1 + state.skills.engineer * 0.12;
    return Math.round(tierObj.maxHp * mult);
  }

  function getDashMaxCooldown() {
    const lvl = (state && state.skills && state.skills.dash_mastery) || 0;
    return Math.max(2.5, Number((DASH_BASE_CD - lvl * 1.5).toFixed(1)));
  }

  function getDashDistance() {
    const lvl = (state && state.skills && state.skills.dash_mastery) || 0;
    return Math.round(DASH_BASE_DIST * (1 + lvl * 0.15));
  }

  function getNextDashUpgradeCost() {
    const lvl = (state && state.skills && state.skills.dash_mastery) || 0;
    const costs = [110, 220, 380, 580, 850];
    return costs[lvl] || 850;
  }

  function recalcStats() {
    const oldMax = state.player.maxHp;
    const newMax = getPlayerMaxHp();
    state.player.maxHp = newMax;
    if (newMax > oldMax) {
      state.player.hp += (newMax - oldMax);
    }
    state.player.hp = Math.min(state.player.hp, state.player.maxHp);

    const gateMax = getGateMaxHp();
    for (const g of state.gates) {
      const diff = gateMax - g.maxHp;
      g.maxHp = gateMax;
      if (diff > 0) g.hp = Math.min(g.maxHp, g.hp + diff);
    }
  }

  // --------------------------------------------------------------------------
  // WAVE GENERATOR (Waves 1 to 50)
  // --------------------------------------------------------------------------
  const ENEMY_ARCHETYPES = {
    goblin: {
      name: 'Mladý skřet (Basic Orc)',
      spriteKey: 'basic_orc',
      drawSize: 54,
      hp: 42,
      dmg: 9,
      speed: 96,
      r: 14,
      gold: 8,
      xp: 10,
      color: '#65a30d',
      armorColor: '#3f6212'
    },
    orc: {
      name: 'Skřetí válečník (Basic Orc)',
      spriteKey: 'basic_orc',
      drawSize: 66,
      hp: 95,
      dmg: 16,
      speed: 74,
      r: 17,
      gold: 14,
      xp: 18,
      color: '#15803d',
      armorColor: '#44403c'
    },
    crossbow_orc: {
      name: 'Skřetí kušostřelec (Crossbowman)',
      spriteKey: 'crossbowman',
      drawSize: 64,
      hp: 75,
      dmg: 14,
      speed: 68,
      r: 16,
      gold: 16,
      xp: 20,
      ranged: true,
      range: 195,
      color: '#0d9488',
      armorColor: '#1e293b'
    },
    berserker: {
      name: 'Skřetí Berserker',
      spriteKey: 'berserker',
      drawSize: 92,
      hp: 210,
      dmg: 32,
      speed: 88,
      r: 20,
      gold: 26,
      xp: 32,
      color: '#991b1b',
      armorColor: '#1c1917'
    },
    rogue: {
      name: 'Orc Rogue',
      spriteKey: 'orc_rogue',
      drawSize: 64,
      hp: 52,
      dmg: 36,
      speed: 132,
      r: 14,
      gold: 18,
      xp: 24,
      canClimbWalls: true,
      color: '#166534',
      armorColor: '#1f2937'
    },
    ogre: {
      name: 'Obrněný skřet (Armored Orc)',
      spriteKey: 'armored_orc',
      drawSize: 88,
      hp: 580,
      dmg: 58,
      speed: 52,
      r: 24,
      gold: 60,
      xp: 75,
      color: '#854d0e',
      armorColor: '#27272a'
    },
    warlord_boss: {
      name: 'SKŘETÍ VOJEVŮDCE (BOSS)',
      spriteKey: 'orc_boss',
      drawSize: 126,
      hp: 1650,
      dmg: 95,
      speed: 48,
      r: 30,
      gold: 220,
      xp: 260,
      isBoss: true,
      slamRadius: 165,
      slamCd: 2.0,
      color: '#dc2626',
      armorColor: '#facc15'
    }
  };

  function buildWaveQueue(waveNum) {
    const queue = [];
    const totalCount = Math.min(260, 18 + Math.floor(waveNum * 6.2));
    const hpScale = 1 + Math.pow(waveNum - 1, 1.28) * 0.14;
    const dmgScale = 1 + (waveNum - 1) * 0.075;

    // Determine which gates are active in early waves so player learns rhythm
    let activeGates = [2, 3]; // Left & Right
    if (waveNum >= 3) activeGates = [0, 2, 3];
    if (waveNum >= 5) activeGates = [0, 1, 2, 3]; // All 4 doors

    for (let i = 0; i < totalCount; i++) {
      let type = 'goblin';
      const roll = Math.random();
      if (waveNum >= 25 && roll < 0.14) {
        type = 'ogre';
      } else if (waveNum >= 14 && roll < 0.30) {
        type = 'berserker';
      } else if (waveNum >= 6 && roll < 0.44) {
        type = 'rogue';
      } else if (waveNum >= 8 && roll < 0.56) {
        type = 'crossbow_orc';
      } else if (waveNum >= 3 && roll < 0.80) {
        type = 'orc';
      }

      // Every 10th wave features Ogres early
      if (waveNum % 5 === 0 && i < Math.ceil(waveNum / 5)) {
        type = 'ogre';
      }

      const gateId = activeGates[Math.floor(Math.random() * activeGates.length)];
      queue.push({ type, gateId, hpScale, dmgScale });
    }

    // Milestone Boss every 10 waves (and 2 bosses on Wave 50!)
    if (waveNum % 10 === 0) {
      const bossCount = waveNum === 50 ? 3 : (waveNum >= 30 ? 2 : 1);
      for (let b = 0; b < bossCount; b++) {
        queue.push({
          type: 'warlord_boss',
          gateId: activeGates[b % activeGates.length],
          hpScale: hpScale * 1.15,
          dmgScale: dmgScale
        });
      }
    }

    return queue;
  }

  function getWaveSubtitle(w) {
    if (w === 1) return 'První skřetí průzkumníci zkouší západní a východní bránu!';
    if (w === 3) return 'Skřeti útočí už ze tří směrů! Drž [F] u poškozených bran.';
    if (w === 5) return 'Pozor! Všechny 4 brány jsou pod útokem a blíží se první Ogr!';
    if (w % 10 === 0 && w < 50) return `BOSS VLNA ${w}! Skřetí Vojevůdce vede elitní gardu!`;
    if (w === 50) return 'FINÁLNÍ 50. VLNA! Poslední nápor celé skřetí armády!';
    return `Horda sílí! Ubraň 4 brány pevnosti (Vlna ${w} z 50).`;
  }

  function startNextWave() {
    if (state.waveActive) return;

    // Save snapshot so player can retry current wave if overwhelmed
    waveSnapshot = JSON.stringify({
      wave: state.wave,
      gold: state.gold,
      potions: state.potions,
      score: state.score,
      kills: state.kills,
      level: state.level,
      xp: state.xp,
      xpNext: state.xpNext,
      skillPoints: state.skillPoints,
      skills: state.skills,
      ownedMelee: state.ownedMelee,
      equippedMelee: state.equippedMelee,
      ownedRanged: state.ownedRanged,
      equippedRanged: state.equippedRanged,
      ownedArmor: state.ownedArmor,
      barricadeTier: state.barricadeTier,
      ownedTraps: state.ownedTraps,
      troops: state.troops.map(t => ({ ...t, hp: t.maxHp })),
      gates: state.gates.map(g => ({ ...g }))
    });

    state.waveActive = true;
    state.player.ultReady = true;
    state.enemiesToSpawn = buildWaveQueue(state.wave);
    state.spawnTimer = 0.2;
    playSfx('horn');
    startBattleMusic();

    showWaveBanner(`VLNA ${state.wave} / 50`, getWaveSubtitle(state.wave));
    updateHud();
  }

  function spawnEnemyFromSpec(spec) {
    const arch = ENEMY_ARCHETYPES[spec.type];
    const gate = state.gates[spec.gateId] || state.gates[0];

    let sx = gate.x;
    let sy = gate.y;
    const spread = (Math.random() - 0.5) * 140;

    if (gate.side === 'top') {
      sx = gate.x + spread;
      sy = -28;
    } else if (gate.side === 'bottom') {
      sx = gate.x + spread;
      sy = H + 28;
    } else if (gate.side === 'left') {
      sx = -28;
      sy = gate.y + spread;
    } else if (gate.side === 'right') {
      sx = W + 28;
      sy = gate.y + spread;
    }

    const maxHp = Math.round(arch.hp * spec.hpScale);
    const dmg = Math.round(arch.dmg * spec.dmgScale);

    state.enemies.push({
      type: spec.type,
      name: arch.name,
      spriteKey: arch.spriteKey || 'basic_orc',
      drawSize: arch.drawSize || 64,
      x: sx,
      y: sy,
      r: arch.r,
      hp: maxHp,
      maxHp: maxHp,
      dmg: dmg,
      speed: arch.speed * (0.92 + Math.random() * 0.16),
      gold: arch.gold,
      xp: arch.xp,
      ranged: !!arch.ranged,
      range: arch.range || 30,
      isBoss: !!arch.isBoss,
      canClimbWalls: !!arch.canClimbWalls,
      isClimbing: false,
      slamRadius: arch.slamRadius || 165,
      slamCd: arch.slamCd || 2.0,
      slamAnimTimer: 0,
      color: arch.color,
      armorColor: arch.armorColor,
      targetGateId: gate.id,
      attackCd: 0,
      hitFlash: 0,
      angle: 0
    });
  }

  // --------------------------------------------------------------------------
  // INPUT HANDLING
  // --------------------------------------------------------------------------
  const keys = {};
  const mouse = { x: VIEW_W / 2, y: VIEW_H / 2, worldX: W / 2, worldY: H / 2, down: false };

  function getMouseWorldX() {
    return mouse.x + camera.x;
  }

  function getMouseWorldY() {
    return mouse.y + camera.y;
  }

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    keys[k] = true;

    if (e.key === '§' || e.code === 'Quote' || e.key === 'F9') {
      e.preventDefault();
      toggleDevPanel();
      return;
    }

    if (!state || !state.running) return;
    if (document.activeElement && document.activeElement.tagName === 'INPUT') return;

    if (k === 'q' || k === 'e') {
      toggleWeaponSlot();
    } else if (k === '1') {
      setWeaponSlot('melee');
    } else if (k === '2') {
      setWeaponSlot('ranged');
    } else if (k === 'g') {
      state.troopStance = state.troopStance === 'hold' ? 'follow' : 'hold';
      addFloatingText(
        state.player.x,
        state.player.y - 30,
        state.troopStance === 'hold' ? 'ROZKAZ: BRÁNIT BRÁNY!' : 'ROZKAZ: NÁSLEDOVAT RYTÍŘE!',
        '#60a5fa'
      );
      updateHud();
    } else if (k === 'h') {
      useHealingPotion();
    } else if (k === 'r') {
      useUltimateRoar();
    } else if (e.key === 'Shift') {
      e.preventDefault();
      usePlayerDash();
    } else if (e.code === 'Space' || e.key === 'Escape') {
      e.preventDefault();
      toggleShopModal();
    }
  });

  window.addEventListener('keyup', (e) => {
    keys[e.key.toLowerCase()] = false;
  });

  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - rect.left) / rect.width) * VIEW_W;
    mouse.y = ((e.clientY - rect.top) / rect.height) * VIEW_H;
  });

  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 0) {
      mouse.down = true;
      ensureAudio();
    }
  });

  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) mouse.down = false;
  });

  function setWeaponSlot(slot) {
    state.activeSlot = slot;
    document.getElementById('slot-melee').classList.toggle('active', slot === 'melee');
    document.getElementById('slot-ranged').classList.toggle('active', slot === 'ranged');
  }

  function toggleWeaponSlot() {
    setWeaponSlot(state.activeSlot === 'melee' ? 'ranged' : 'melee');
  }

  function useHealingPotion() {
    if (state.potions <= 0) {
      addFloatingText(state.player.x, state.player.y - 26, 'Žádné lektvary!', '#f87171');
      return;
    }
    if (state.player.hp >= state.player.maxHp) {
      addFloatingText(state.player.x, state.player.y - 26, 'Plné zdraví!', '#fde047');
      return;
    }
    state.potions--;
    const heal = Math.round(state.player.maxHp * 0.6);
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + heal);
    playSfx('levelup');
    addFloatingText(state.player.x, state.player.y - 28, `+${heal} HP`, '#4ade80');
    spawnParticles(state.player.x, state.player.y, '#4ade80', 14);
    updateHud();
  }

  // Dash Ability on [Shift] (10s base cooldown, upgradable down to 2.5s)
  function usePlayerDash() {
    const p = state.player;
    if (p.dashCd > 0) {
      addFloatingText(p.x, p.y - 28, `Dash se nabíjí (${p.dashCd.toFixed(1)}s)`, '#94a3b8');
      return;
    }

    // Determine dash direction: current WASD movement direction, or towards mouse cursor if standing still
    let dx = 0;
    let dy = 0;
    if (keys['w'] || keys['arrowup']) dy -= 1;
    if (keys['s'] || keys['arrowdown']) dy += 1;
    if (keys['a'] || keys['arrowleft']) dx -= 1;
    if (keys['d'] || keys['arrowright']) dx += 1;

    let dashAngle = p.angle;
    if (dx !== 0 || dy !== 0) {
      dashAngle = Math.atan2(dy, dx);
    } else {
      dashAngle = Math.atan2(getMouseWorldY() - p.y, getMouseWorldX() - p.x);
    }

    const dist = getDashDistance();
    const maxCd = getDashMaxCooldown();
    p.dashCd = maxCd;
    p.dashTimer = 0.22;
    p.dashTrail = [];

    playSfx('dash');

    // Step movement in small increments so wall and barricade collisions are never bypassed
    const steps = 10;
    const stepX = (Math.cos(dashAngle) * dist) / steps;
    const stepY = (Math.sin(dashAngle) * dist) / steps;

    for (let s = 0; s < steps; s++) {
      if (s % 2 === 0) {
        p.dashTrail.push({ x: p.x, y: p.y, alpha: 0.55 - s * 0.04 });
      }
      p.x += stepX;
      p.y += stepY;
      resolveWallCollisions(p, true);
    }

    spawnParticles(p.x, p.y, '#38bdf8', 12);
    updateCamera();
    updateHud();
  }

  // Ultimate Ability: Battle Roar (Once per wave, 3m / 180px frontal cone, 90 DMG)
  const ULT_ROAR_RANGE = 180; // ~3 meters in front of knight
  const ULT_ROAR_ARC = 1.65;  // ~95 degree frontal cone
  const ULT_ROAR_DMG = 90;

  function useUltimateRoar() {
    const p = state.player;
    if (!p.ultReady) {
      addFloatingText(p.x, p.y - 30, 'Řev už byl v tomto kole použit!', '#f87171');
      return;
    }

    p.ultReady = false;
    p.angle = Math.atan2(getMouseWorldY() - p.y, getMouseWorldX() - p.x);
    p.roarDir = p.angle;
    p.roarTimer = 0.42;

    playSfx('roar');
    addFloatingText(p.x, p.y - 36, '🦁 BOJOVÝ ŘEV! (90 DMG)', '#fb923c');

    // Spawn shockwave particles in the 3m frontal cone
    for (let i = 0; i < 28; i++) {
      const a = p.roarDir + (Math.random() - 0.5) * ULT_ROAR_ARC;
      const sp = 180 + Math.random() * 240;
      const life = 0.25 + Math.random() * 0.2;
      state.particles.push({
        x: p.x + Math.cos(a) * 18,
        y: p.y + Math.sin(a) * 18,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        r: 3 + Math.random() * 3,
        color: i % 2 === 0 ? '#fb923c' : '#fde047',
        life,
        maxLife: life
      });
    }

    // Damage all enemies within 3 meters (180px) in front of the player
    for (const e of state.enemies) {
      if (e.hp <= 0) continue;
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= ULT_ROAR_RANGE + e.r) {
        let angleDiff = Math.atan2(dy, dx) - p.roarDir;
        while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
        while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;

        if (Math.abs(angleDiff) <= ULT_ROAR_ARC / 2 || dist <= p.r + e.r + 10) {
          const knockback = 38;
          damageEnemy(
            e,
            ULT_ROAR_DMG,
            Math.cos(p.roarDir) * knockback,
            Math.sin(p.roarDir) * knockback
          );
          resolveWallCollisions(e, true);
        }
      }
    }

    updateHud();
  }

  // --------------------------------------------------------------------------
  // COMBAT, COLLISIONS & REPAIRING
  // --------------------------------------------------------------------------
  function circleRectCollide(cx, cy, cr, rx, ry, rw, rh) {
    const closestX = Math.max(rx, Math.min(cx, rx + rw));
    const closestY = Math.max(ry, Math.min(cy, ry + rh));
    const dx = cx - closestX;
    const dy = cy - closestY;
    const distSq = dx * dx + dy * dy;
    if (distSq < cr * cr && distSq > 0.0001) {
      const dist = Math.sqrt(distSq);
      const overlap = cr - dist;
      return {
        hit: true,
        nx: dx / dist,
        ny: dy / dist,
        overlap
      };
    }
    return { hit: false };
  }

  function resolveWallCollisions(entity, blockIntactGates = true) {
    // World bounds
    entity.x = Math.max(entity.r, Math.min(W - entity.r, entity.x));
    entity.y = Math.max(entity.r, Math.min(H - entity.r, entity.y));

    for (const seg of WALL_SEGMENTS) {
      const col = circleRectCollide(entity.x, entity.y, entity.r, seg.x, seg.y, seg.w, seg.h);
      if (col.hit) {
        entity.x += col.nx * col.overlap;
        entity.y += col.ny * col.overlap;
      }
    }

    if (blockIntactGates) {
      for (const g of state.gates) {
        if (g.hp > 0) {
          const rx = g.x - g.w / 2;
          const ry = g.y - g.h / 2;
          const col = circleRectCollide(entity.x, entity.y, entity.r, rx, ry, g.w, g.h);
          if (col.hit) {
            entity.x += col.nx * col.overlap;
            entity.y += col.ny * col.overlap;
          }
        }
      }
    }
  }

  function pushEntityInsideCourtyard(entity) {
    const pad = CASTLE.wallThick / 2 + entity.r + 2;
    const minX = CASTLE.x + pad;
    const maxX = CASTLE.x + CASTLE.w - pad;
    const minY = CASTLE.y + pad;
    const maxY = CASTLE.y + CASTLE.h - pad;
    if (entity.x < minX || entity.x > maxX || entity.y < minY || entity.y > maxY) {
      entity.x = Math.max(minX, Math.min(maxX, entity.x));
      entity.y = Math.max(minY, Math.min(maxY, entity.y));
    }
  }

  function performPlayerAttack() {
    const p = state.player;
    p.angle = Math.atan2(getMouseWorldY() - p.y, getMouseWorldX() - p.x);

    if (state.activeSlot === 'melee') {
      const weapon = getMeleeWeapon();
      const dmgMult = 1 + state.skills.melee_mastery * 0.15;
      const dmg = Math.round(weapon.dmg * dmgMult);

      p.attackCd = weapon.cd;
      p.swingTimer = 0.16;
      p.swingDir = p.angle;
      playSfx('swing');

      for (const e of state.enemies) {
        const dx = e.x - p.x;
        const dy = e.y - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= weapon.range + e.r) {
          let angleDiff = Math.atan2(dy, dx) - p.angle;
          while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
          while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;

          if (Math.abs(angleDiff) <= weapon.arc / 2 || dist < p.r + e.r + 6) {
            damageEnemy(e, dmg, Math.cos(p.angle) * (weapon.knockback || 10), Math.sin(p.angle) * (weapon.knockback || 10));
          }
        }
      }
    } else {
      const weapon = getRangedWeapon();
      const dmgMult = 1 + state.skills.ranged_mastery * 0.15;
      const dmg = Math.round(weapon.dmg * dmgMult);

      p.attackCd = weapon.cd;
      playSfx('shoot');

      const count = weapon.shots || 1;
      const spreadStep = 0.13;
      const startAngle = p.angle - ((count - 1) * spreadStep) / 2;

      for (let i = 0; i < count; i++) {
        const a = startAngle + i * spreadStep;
        state.projectiles.push({
          x: p.x + Math.cos(a) * 18,
          y: p.y + Math.sin(a) * 18,
          vx: Math.cos(a) * weapon.speed,
          vy: Math.sin(a) * weapon.speed,
          r: weapon.splash ? 6 : 4,
          dmg: dmg,
          pierce: weapon.pierce || 1,
          splash: weapon.splash || 0,
          color: weapon.color,
          fromEnemy: false,
          hitIds: new Set(),
          life: 1.5
        });
      }
    }
  }

  function damageEnemy(e, dmg, kx = 0, ky = 0) {
    if (e.hp <= 0) return;
    e.hp -= dmg;
    e.hitFlash = 0.12;
    e.x += kx;
    e.y += ky;
    playSfx('hit');
    spawnParticles(e.x, e.y, '#ef4444', 5);
    addFloatingText(e.x + (Math.random() - 0.5) * 16, e.y - e.r - 4, `-${dmg}`, '#fef08a');

    if (e.hp <= 0) {
      killEnemy(e);
    }
  }

  function killEnemy(e) {
    state.kills++;
    const goldMult = 1 + state.skills.greed * 0.15;
    const goldEarned = Math.round(e.gold * goldMult);

    // Drop interactive gold coin on ground (auto-collected or picked up)
    state.lootCoins.push({
      x: e.x,
      y: e.y,
      val: goldEarned,
      life: 10
    });

    state.score += goldEarned * 10;
    gainXp(e.xp);
    spawnParticles(e.x, e.y, '#991b1b', 14);
  }

  function gainXp(amount) {
    state.xp += amount;
    while (state.xp >= state.xpNext) {
      state.xp -= state.xpNext;
      state.level++;
      state.skillPoints++;
      state.xpNext = Math.round(state.xpNext * 1.32);
      state.player.hp = state.player.maxHp;
      playSfx('levelup');
      addFloatingText(state.player.x, state.player.y - 40, `ÚROVEŇ ${state.level}! (+1 ⭐)`, '#38bdf8');
      spawnParticles(state.player.x, state.player.y, '#38bdf8', 22);
    }
    updateHud();
  }

  // --------------------------------------------------------------------------
  // MAIN UPDATE LOOP
  // --------------------------------------------------------------------------
  function updateGame(dt) {
    if (!state || !state.running || state.paused) return;

    const p = state.player;

    // Passive HP regeneration from armor_4 or vitality skill (or Dev God Mode)
    if (devConfig.godMode) {
      p.hp = p.maxHp;
    } else {
      const regen = (state.skills.vitality * 3) + (state.ownedArmor.includes('armor_4') ? 6 : 0);
      if (regen > 0 && p.hp < p.maxHp) {
        p.hp = Math.min(p.maxHp, p.hp + regen * dt);
      }
    }

    // Runic gate regeneration (Tier 5)
    if (state.barricadeTier >= 5) {
      for (const g of state.gates) {
        if (g.hp > 0 && g.hp < g.maxHp) {
          g.hp = Math.min(g.maxHp, g.hp + 15 * dt);
        }
      }
    }

    // Player movement (WASD / Arrows)
    let mx = 0;
    let my = 0;
    if (keys['w'] || keys['arrowup']) my -= 1;
    if (keys['s'] || keys['arrowdown']) my += 1;
    if (keys['a'] || keys['arrowleft']) mx -= 1;
    if (keys['d'] || keys['arrowright']) mx += 1;

    if (mx !== 0 || my !== 0) {
      const len = Math.hypot(mx, my);
      p.x += (mx / len) * p.speed * dt;
      p.y += (my / len) * p.speed * dt;
      resolveWallCollisions(p, true); // Player cannot pass through intact barricades
    }

    updateCamera();
    p.angle = Math.atan2(getMouseWorldY() - p.y, getMouseWorldX() - p.x);
    if (p.attackCd > 0) p.attackCd -= dt;
    if (p.swingTimer > 0) p.swingTimer -= dt;
    if (p.roarTimer > 0) p.roarTimer -= dt;
    if (p.dashCd > 0) p.dashCd = Math.max(0, p.dashCd - dt);
    if (p.dashTimer > 0) p.dashTimer -= dt;
    if (p.repairSoundCd > 0) p.repairSoundCd -= dt;

    if (mouse.down && p.attackCd <= 0) {
      performPlayerAttack();
    }

    // Check nearest gate for Repair [F] prompt
    let nearestDamagedGate = null;
    let bestGateDist = 85;
    for (const g of state.gates) {
      const d = getDistanceToGateBox(p.x, p.y, g);
      if (d < bestGateDist && g.hp < g.maxHp) {
        bestGateDist = d;
        nearestDamagedGate = g;
      }
    }

    const promptEl = document.getElementById('context-prompt');
    if (nearestDamagedGate) {
      promptEl.classList.remove('hidden');
      promptEl.textContent = `Drž [F] pro opravu: ${nearestDamagedGate.name} (${Math.ceil(nearestDamagedGate.hp)}/${nearestDamagedGate.maxHp} HP)`;
      if (keys['f']) {
        const wasBroken = nearestDamagedGate.hp <= 0;
        const repairRate = 115 * (1 + state.skills.engineer * 0.30);
        nearestDamagedGate.hp = Math.min(nearestDamagedGate.maxHp, nearestDamagedGate.hp + repairRate * dt);
        if (wasBroken && nearestDamagedGate.hp > 0) {
          resolveWallCollisions(p, true);
          for (const t of state.troops) resolveWallCollisions(t, true);
        }
        if (p.repairSoundCd <= 0) {
          playSfx('repair');
          p.repairSoundCd = 0.16;
          spawnParticles(nearestDamagedGate.x, nearestDamagedGate.y, '#fbbf24', 3);
        }
      }
    } else {
      promptEl.classList.add('hidden');
    }

    // Rotate saw traps & damage enemies near gates
    const sawDps = getSawDps();
    const spikeDps = getSpikeDps();
    for (const g of state.gates) {
      g.sawAngle += dt * 7;
      if (sawDps > 0) {
        const sawPos = getGateSawPosition(g);
        for (const e of state.enemies) {
          if (Math.hypot(e.x - sawPos.x, e.y - sawPos.y) <= e.r + 22) {
            e.hp -= sawDps * dt;
            if (Math.random() < 0.25) spawnParticles(e.x, e.y, '#f87171', 1);
            if (e.hp <= 0) killEnemy(e);
          }
        }
      }
    }

    // Wave spawning
    if (state.waveActive && state.enemiesToSpawn.length > 0) {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        const spec = state.enemiesToSpawn.shift();
        spawnEnemyFromSpec(spec);
        // Extended spawn pace (+30% duration & +30% enemy count)
        state.spawnTimer = Math.max(0.14, 0.70 - state.wave * 0.010);
      }
    }

    // Update Allied Troops
    updateTroops(dt);

    // Update Enemies
    updateEnemies(dt, spikeDps);
    state.enemies = state.enemies.filter(e => e.hp > 0);

    // Update Projectiles
    updateProjectiles(dt);

    // Update Loot Coins (magnet towards knight + auto-collect)
    for (let i = state.lootCoins.length - 1; i >= 0; i--) {
      const c = state.lootCoins[i];
      c.life -= dt;
      const dist = Math.hypot(p.x - c.x, p.y - c.y);
      if (dist < 135) {
        c.x += ((p.x - c.x) / Math.max(1, dist)) * 340 * dt;
        c.y += ((p.y - c.y) / Math.max(1, dist)) * 340 * dt;
      }
      if (dist < p.r + 14 || c.life <= 0) {
        state.gold += c.val;
        playSfx('coin');
        addFloatingText(p.x, p.y - 22, `+${c.val} 🪙`, '#ffd452');
        state.lootCoins.splice(i, 1);
      }
    }

    // Update Particles, Boss Shockwaves & Floating Texts
    if (!state.bossShockwaves) state.bossShockwaves = [];
    for (let i = state.bossShockwaves.length - 1; i >= 0; i--) {
      const sw = state.bossShockwaves[i];
      sw.life -= dt;
      if (sw.life <= 0) state.bossShockwaves.splice(i, 1);
    }

    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }

    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
      const ft = state.floatingTexts[i];
      ft.y -= 28 * dt;
      ft.life -= dt;
      if (ft.life <= 0) state.floatingTexts.splice(i, 1);
    }

    // Check Wave Clear
    if (state.waveActive && state.enemiesToSpawn.length === 0 && state.enemies.length === 0) {
      completeCurrentWave();
    }

    // Check Player Death
    if (p.hp <= 0) {
      p.hp = 0;
      triggerEndModal(false);
    }

    updateHud();
  }

  function updateTroops(dt) {
    const warlordMult = (1 + state.skills.warlord * 0.18) * (state.ownedTraps.includes('castle_banners') ? 1.2 : 1);

    for (let i = state.troops.length - 1; i >= 0; i--) {
      const t = state.troops[i];
      if (t.hp <= 0) {
        spawnParticles(t.x, t.y, '#60a5fa', 10);
        state.troops.splice(i, 1);
        continue;
      }

      if (t.attackCd > 0) t.attackCd -= dt;

      // Find nearest enemy
      let nearestEnemy = null;
      let minDist = Infinity;
      for (const e of state.enemies) {
        const d = Math.hypot(e.x - t.x, e.y - t.y);
        if (d < minDist) {
          minDist = d;
          nearestEnemy = e;
        }
      }

      // Movement target based on stance ('hold' gate post vs 'follow' player)
      const gate = state.gates[t.gateId % state.gates.length];
      let anchorX = gate.postX;
      let anchorY = gate.postY;
      if (state.troopStance === 'follow') {
        const angleOffset = (i / Math.max(1, state.troops.length)) * Math.PI * 2;
        anchorX = state.player.x + Math.cos(angleOffset) * 48;
        anchorY = state.player.y + Math.sin(angleOffset) * 48;
      }

      // Keep troop anchor points inside the castle courtyard
      const courtyardPad = CASTLE.wallThick / 2 + t.r + 6;
      anchorX = Math.max(CASTLE.x + courtyardPad, Math.min(CASTLE.x + CASTLE.w - courtyardPad, anchorX));
      anchorY = Math.max(CASTLE.y + courtyardPad, Math.min(CASTLE.y + CASTLE.h - courtyardPad, anchorY));

      if (nearestEnemy && minDist <= t.range) {
        t.angle = Math.atan2(nearestEnemy.y - t.y, nearestEnemy.x - t.x);
        if (t.attackCd <= 0) {
          t.attackCd = t.cd;
          const dmg = Math.round(t.dmg * warlordMult);
          if (t.ranged) {
            state.projectiles.push({
              x: t.x,
              y: t.y,
              vx: Math.cos(t.angle) * 520,
              vy: Math.sin(t.angle) * 520,
              r: t.splash ? 5 : 3,
              dmg: dmg,
              pierce: 1,
              splash: t.splash || 0,
              color: t.projColor || '#fde047',
              fromEnemy: false,
              hitIds: new Set(),
              life: 1.4
            });
          } else {
            damageEnemy(nearestEnemy, dmg, Math.cos(t.angle) * 6, Math.sin(t.angle) * 6);
          }
        }
      } else if (!t.ranged && nearestEnemy && minDist < 130 && isInsideCourtyard(nearestEnemy.x, nearestEnemy.y)) {
        // Melee troops engage nearby enemies that breached into the courtyard
        const dx = nearestEnemy.x - t.x;
        const dy = nearestEnemy.y - t.y;
        const d = Math.hypot(dx, dy);
        t.angle = Math.atan2(dy, dx);
        t.x += (dx / d) * t.speed * dt;
        t.y += (dy / d) * t.speed * dt;
      } else {
        // Move toward assigned post inside courtyard
        const dx = anchorX - t.x;
        const dy = anchorY - t.y;
        const d = Math.hypot(dx, dy);
        if (d > 8) {
          t.angle = Math.atan2(dy, dx);
          t.x += (dx / d) * t.speed * dt;
          t.y += (dy / d) * t.speed * dt;
        }
      }

      // Soft boundary keeping allied troops inside the castle courtyard
      const innerMinX = CASTLE.x + CASTLE.wallThick / 2 + t.r + 2;
      const innerMaxX = CASTLE.x + CASTLE.w - CASTLE.wallThick / 2 - t.r - 2;
      const innerMinY = CASTLE.y + CASTLE.wallThick / 2 + t.r + 2;
      const innerMaxY = CASTLE.y + CASTLE.h - CASTLE.wallThick / 2 - t.r - 2;
      t.x = Math.max(innerMinX, Math.min(innerMaxX, t.x));
      t.y = Math.max(innerMinY, Math.min(innerMaxY, t.y));

      resolveWallCollisions(t, true);
    }
  }

  function getDistanceToGateBox(x, y, g) {
    const rx = g.x - g.w / 2;
    const ry = g.y - g.h / 2;
    const closestX = Math.max(rx, Math.min(x, rx + g.w));
    const closestY = Math.max(ry, Math.min(y, ry + g.h));
    return Math.hypot(x - closestX, y - closestY);
  }

  function isInsideCourtyard(x, y) {
    const pad = CASTLE.wallThick / 2;
    return (
      x > CASTLE.x + pad &&
      x < CASTLE.x + CASTLE.w - pad &&
      y > CASTLE.y + pad &&
      y < CASTLE.y + CASTLE.h - pad
    );
  }

  function triggerBossShieldSlam(boss) {
    const p = state.player;
    const playerDef = getPlayerDamageReduction();
    const radius = boss.slamRadius || 165;

    boss.attackCd = boss.slamCd || 2.0;
    boss.slamAnimTimer = 0.32;

    if (!state.bossShockwaves) state.bossShockwaves = [];
    state.bossShockwaves.push({
      x: boss.x,
      y: boss.y,
      maxR: radius,
      life: 0.45,
      maxLife: 0.45
    });

    playSfx('slam');
    addFloatingText(boss.x, boss.y - boss.r - 22, '💥 ÚDER ŠTÍTEM!', '#fb923c');

    // Ring of dust & fire particles around the boss
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const sp = 140 + Math.random() * 140;
      const life = 0.28 + Math.random() * 0.2;
      state.particles.push({
        x: boss.x + Math.cos(a) * (boss.r * 0.6),
        y: boss.y + Math.sin(a) * (boss.r * 0.6),
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        r: 3 + Math.random() * 3,
        color: i % 2 === 0 ? '#ef4444' : '#f59e0b',
        life,
        maxLife: life
      });
    }

    // Damage & knockback player if inside shockwave radius
    const pDist = Math.hypot(p.x - boss.x, p.y - boss.y);
    if (pDist <= radius + p.r) {
      if (!devConfig.godMode) {
        const finalDmg = Math.max(1, Math.round(boss.dmg * (1 - playerDef)));
        p.hp -= finalDmg;
        addFloatingText(p.x, p.y - 22, `-${finalDmg}`, '#f87171');
        spawnParticles(p.x, p.y, '#ef4444', 6);
      }
      if (pDist > 1) {
        p.x += ((p.x - boss.x) / pDist) * 24;
        p.y += ((p.y - boss.y) / pDist) * 24;
        resolveWallCollisions(p, true);
      }
    }

    // Damage & knockback allied troops inside shockwave radius
    for (const t of state.troops) {
      const tDist = Math.hypot(t.x - boss.x, t.y - boss.y);
      if (tDist <= radius + t.r) {
        t.hp -= boss.dmg;
        spawnParticles(t.x, t.y, '#f87171', 5);
        if (tDist > 1) {
          t.x += ((t.x - boss.x) / tDist) * 20;
          t.y += ((t.y - boss.y) / tDist) * 20;
          resolveWallCollisions(t, true);
        }
      }
    }

    // Damage intact barricades inside shockwave radius
    for (const g of state.gates) {
      if (g.hp > 0 && getDistanceToGateBox(boss.x, boss.y, g) <= radius) {
        g.hp = Math.max(0, g.hp - boss.dmg);
        spawnParticles(g.x, g.y, '#a16207', 6);
      }
    }
  }

  function isEntityOnWallOrGate(entity) {
    for (const seg of WALL_SEGMENTS) {
      if (circleRectCollide(entity.x, entity.y, entity.r, seg.x, seg.y, seg.w, seg.h).hit) {
        return true;
      }
    }
    for (const g of state.gates) {
      if (g.hp > 0) {
        if (circleRectCollide(entity.x, entity.y, entity.r, g.x - g.w / 2, g.y - g.h / 2, g.w, g.h).hit) {
          return true;
        }
      }
    }
    return false;
  }

  function updateEnemies(dt, spikeDps) {
    const p = state.player;
    const playerDef = getPlayerDamageReduction();

    for (const e of state.enemies) {
      if (e.hitFlash > 0) e.hitFlash -= dt;
      if (e.attackCd > 0) e.attackCd -= dt;
      if (e.slamAnimTimer > 0) e.slamAnimTimer -= dt;

      const gate = state.gates[e.targetGateId] || state.gates[0];
      const inside = isInsideCourtyard(e.x, e.y);

      // If outside and gate is still intact, march to the gate and smash it
      const distToPlayer = Math.hypot(p.x - e.x, p.y - e.y);
      const distToGateCenter = Math.hypot(gate.x - e.x, gate.y - e.y);
      const distToGateEdge = getDistanceToGateBox(e.x, e.y, gate);

      // Check if an allied troop is closer than player
      let nearestTroop = null;
      let troopDist = Infinity;
      for (const t of state.troops) {
        const d = Math.hypot(t.x - e.x, t.y - e.y);
        if (d < troopDist) {
          troopDist = d;
          nearestTroop = t;
        }
      }

      // Priority 1: If player or troop is within immediate attack range
      if (distToPlayer <= e.r + p.r + 8) {
        e.angle = Math.atan2(p.y - e.y, p.x - e.x);
        if (e.attackCd <= 0) {
          if (e.isBoss) {
            triggerBossShieldSlam(e);
          } else {
            e.attackCd = 0.75;
            if (!devConfig.godMode) {
              const finalDmg = Math.max(1, Math.round(e.dmg * (1 - playerDef)));
              p.hp -= finalDmg;
              playSfx('hit');
              addFloatingText(p.x, p.y - 20, `-${finalDmg}`, '#f87171');
              spawnParticles(p.x, p.y, '#ef4444', 5);
            }
          }
        }
      } else if (nearestTroop && troopDist <= e.r + 14 + 8) {
        e.angle = Math.atan2(nearestTroop.y - e.y, nearestTroop.x - e.x);
        if (e.attackCd <= 0) {
          if (e.isBoss) {
            triggerBossShieldSlam(e);
          } else {
            e.attackCd = 0.75;
            nearestTroop.hp -= e.dmg;
            spawnParticles(nearestTroop.x, nearestTroop.y, '#f87171', 4);
          }
        }
      } else if (!e.canClimbWalls && !inside && gate.hp > 0) {
        // March toward target gate barricade
        if (distToGateEdge <= e.r + 14) {
          // Bash the barricade!
          e.angle = Math.atan2(gate.y - e.y, gate.x - e.x);
          if (e.attackCd <= 0) {
            if (e.isBoss) {
              triggerBossShieldSlam(e);
            } else {
              e.attackCd = 0.75;
              gate.hp = Math.max(0, gate.hp - e.dmg);
              playSfx('hit');
              spawnParticles(e.x + Math.cos(e.angle) * e.r, e.y + Math.sin(e.angle) * e.r, '#a16207', 4);
            }
          }
          // Spikes hurt enemies bashing the gate
          if (spikeDps > 0) {
            e.hp -= spikeDps * dt;
            if (e.hp <= 0) {
              killEnemy(e);
              continue;
            }
          }
        } else {
          const dx = gate.x - e.x;
          const dy = gate.y - e.y;
          e.angle = Math.atan2(dy, dx);
          e.x += (dx / Math.max(1, distToGateCenter)) * e.speed * dt;
          e.y += (dy / Math.max(1, distToGateCenter)) * e.speed * dt;
        }
      } else {
        // Gate is broken OR enemy is inside courtyard -> chase nearest target (player or troop)
        let targetX = p.x;
        let targetY = p.y;
        let targetDist = distToPlayer;

        if (nearestTroop && troopDist < distToPlayer * 0.85) {
          targetX = nearestTroop.x;
          targetY = nearestTroop.y;
          targetDist = troopDist;
        }

        // If gate was broken from outside, walk through gate doorway into courtyard first (wall-climbers go straight over!)
        if (!inside && !e.canClimbWalls) {
          targetX = gate.postX;
          targetY = gate.postY;
          targetDist = Math.hypot(targetX - e.x, targetY - e.y);
        }

        const dx = targetX - e.x;
        const dy = targetY - e.y;
        e.angle = Math.atan2(dy, dx);

        e.isClimbing = e.canClimbWalls && isEntityOnWallOrGate(e);
        const moveSpeed = e.isClimbing ? e.speed * 0.68 : e.speed;

        if (e.ranged && targetDist <= e.range && inside) {
          if (e.attackCd <= 0) {
            e.attackCd = 1.25;
            state.projectiles.push({
              x: e.x,
              y: e.y,
              vx: Math.cos(e.angle) * 340,
              vy: Math.sin(e.angle) * 340,
              r: 4,
              dmg: e.dmg,
              pierce: 1,
              splash: 0,
              color: '#f97316',
              fromEnemy: true,
              hitIds: new Set(),
              life: 1.5
            });
          }
        } else if (targetDist > 4) {
          e.x += (dx / targetDist) * moveSpeed * dt;
          e.y += (dy / targetDist) * moveSpeed * dt;
        }
      }

      if (e.canClimbWalls) {
        e.x = Math.max(e.r, Math.min(W - e.r, e.x));
        e.y = Math.max(e.r, Math.min(H - e.r, e.y));
        e.isClimbing = isEntityOnWallOrGate(e);
      } else {
        resolveWallCollisions(e, true);
      }
    }
  }

  function updateProjectiles(dt) {
    const p = state.player;
    const playerDef = getPlayerDamageReduction();

    for (let i = state.projectiles.length - 1; i >= 0; i--) {
      const pr = state.projectiles[i];
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      pr.life -= dt;

      if (pr.life <= 0 || pr.x < -20 || pr.x > W + 20 || pr.y < -20 || pr.y > H + 20) {
        state.projectiles.splice(i, 1);
        continue;
      }

      if (pr.fromEnemy) {
        // Check hit on player
        if (Math.hypot(pr.x - p.x, pr.y - p.y) <= p.r + pr.r) {
          if (!devConfig.godMode) {
            const finalDmg = Math.max(1, Math.round(pr.dmg * (1 - playerDef)));
            p.hp -= finalDmg;
            addFloatingText(p.x, p.y - 20, `-${finalDmg}`, '#f87171');
            spawnParticles(p.x, p.y, '#ef4444', 5);
          }
          state.projectiles.splice(i, 1);
          continue;
        }
        // Check hit on allied troops
        let hitTroop = false;
        for (const t of state.troops) {
          if (Math.hypot(pr.x - t.x, pr.y - t.y) <= 13 + pr.r) {
            t.hp -= pr.dmg;
            spawnParticles(t.x, t.y, '#f87171', 4);
            hitTroop = true;
            break;
          }
        }
        if (hitTroop) {
          state.projectiles.splice(i, 1);
        }
      } else {
        // Friendly bolt / spell hitting enemies
        for (const e of state.enemies) {
          if (e.hp <= 0 || pr.hitIds.has(e)) continue;
          if (Math.hypot(pr.x - e.x, pr.y - e.y) <= e.r + pr.r) {
            pr.hitIds.add(e);
            if (pr.splash > 0) {
              // Area of effect explosion (Dragon Cannon / Archmage)
              spawnParticles(pr.x, pr.y, pr.color, 18);
              for (const other of state.enemies) {
                if (Math.hypot(pr.x - other.x, pr.y - other.y) <= pr.splash + other.r) {
                  damageEnemy(other, pr.dmg, 0, 0);
                }
              }
              pr.pierce = 0;
            } else {
              damageEnemy(e, pr.dmg, (pr.vx / 600) * 6, (pr.vy / 600) * 6);
              pr.pierce--;
            }
            if (pr.pierce <= 0) break;
          }
        }
        if (pr.pierce <= 0) {
          state.projectiles.splice(i, 1);
        }
      }
    }
  }

  function completeCurrentWave() {
    state.waveActive = false;
    stopBattleMusic();
    state.player.ultReady = true;
    const waveBonus = 45 + state.wave * 15;
    state.gold += waveBonus;
    playSfx('levelup');
    saveProgressToLocal();

    if (state.wave >= state.maxWaves) {
      triggerEndModal(true);
      return;
    }

    startPrepMusic();
    showWaveBanner(`VLNA ${state.wave} UBRÁNĚNA!`, `Bonus za obranu pevnosti: +${waveBonus} 🪙. Otevři Zbrojnici [SPACE]!`);
    state.wave++;
    updateHud();
  }

  // --------------------------------------------------------------------------
  // RENDERING (Top-Down Castle, 6 Gates, Traps, Knight, Troops, Orcs)
  // --------------------------------------------------------------------------
  function getGateSawPosition(g) {
    if (g.side === 'top') return { x: g.x, y: g.y - 38 };
    if (g.side === 'bottom') return { x: g.x, y: g.y + 38 };
    if (g.side === 'left') return { x: g.x - 38, y: g.y };
    return { x: g.x + 38, y: g.y };
  }

  function drawGame() {
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);
    updateCamera();

    ctx.save();
    ctx.translate(-camera.x, -camera.y);

    // 1. Draw Custom Map / Floor Background Image across the huge 1920x1200 world
    if (mapBgLoaded) {
      ctx.drawImage(mapBgImage, 0, 0, W, H);
    } else {
      ctx.fillStyle = '#24301c';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#3c3834';
      ctx.fillRect(CASTLE.x, CASTLE.y, CASTLE.w, CASTLE.h);
    }

    if (!state) {
      ctx.restore();
      return;
    }

    // Subtle Royal Banner Aura ring in center when upgraded
    if (state.ownedTraps.includes('castle_banners')) {
      ctx.save();
      ctx.translate(CASTLE.x + CASTLE.w / 2, CASTLE.y + CASTLE.h / 2);
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.35)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 52, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 2. Spikes & Sawmill Traps outside the 4 Gates
    const hasSpikes = getSpikeDps() > 0;
    const hasSaws = getSawDps() > 0;

    for (const g of state.gates) {
      if (hasSpikes) {
        ctx.fillStyle = state.ownedTraps.includes('spikes_3') ? '#f43f5e' : '#94a3b8';
        const count = 7;
        for (let s = 0; s < count; s++) {
          let sx = g.x;
          let sy = g.y;
          const offset = (s - 3) * 22;
          if (g.side === 'top') { sx += offset; sy -= 32; }
          if (g.side === 'bottom') { sx += offset; sy += 32; }
          if (g.side === 'left') { sx -= 32; sy += offset; }
          if (g.side === 'right') { sx += 32; sy += offset; }
          ctx.beginPath();
          ctx.arc(sx, sy, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (hasSaws) {
        const sp = getGateSawPosition(g);
        ctx.save();
        ctx.translate(sp.x, sp.y);
        ctx.rotate(g.sawAngle);
        ctx.fillStyle = '#cbd5e1';
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 2;
        ctx.beginPath();
        const teeth = 8;
        for (let t = 0; t < teeth * 2; t++) {
          const r = t % 2 === 0 ? 19 : 12;
          const a = (t / (teeth * 2)) * Math.PI * 2;
          if (t === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // 3. The 4 Barricade Doors & their Health Bars
    const tierObj = BARRICADE_TIERS.find(t => t.level === state.barricadeTier) || BARRICADE_TIERS[0];
    for (const g of state.gates) {
      const rx = g.x - g.w / 2;
      const ry = g.y - g.h / 2;

      if (g.hp > 0) {
        ctx.fillStyle = tierObj.color;
        ctx.fillRect(rx, ry, g.w, g.h);
        ctx.strokeStyle = '#1c1917';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(rx, ry, g.w, g.h);

        // Wooden / Metal planks detail on barricade
        ctx.strokeStyle = 'rgba(0,0,0,0.35)';
        ctx.lineWidth = 1.5;
        if (g.w > g.h) {
          for (let px = rx + 18; px < rx + g.w; px += 18) {
            ctx.beginPath();
            ctx.moveTo(px, ry);
            ctx.lineTo(px, ry + g.h);
            ctx.stroke();
          }
        } else {
          for (let py = ry + 16; py < ry + g.h; py += 16) {
            ctx.beginPath();
            ctx.moveTo(rx, py);
            ctx.lineTo(rx + g.w, py);
            ctx.stroke();
          }
        }
      } else {
        // Broken gate rubble
        ctx.fillStyle = 'rgba(60, 40, 25, 0.55)';
        ctx.fillRect(rx, ry, g.w, g.h);
      }

      // Gate HP bar
      const pct = Math.max(0, g.hp / g.maxHp);
      const bw = 58;
      const bh = 6;
      const bx = g.x - bw / 2;
      const by = g.y - (g.side === 'left' || g.side === 'right' ? 46 : 22);

      ctx.fillStyle = 'rgba(0,0,0,0.75)';
      ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      ctx.fillStyle = pct > 0.5 ? '#22c55e' : (pct > 0.25 ? '#f59e0b' : '#ef4444');
      ctx.fillRect(bx, by, bw * pct, bh);
    }

    // 6. Dropped Loot Coins
    for (const c of state.lootCoins) {
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(c.x, c.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#854d0e';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // 7. Allied Troops
    for (const t of state.troops) {
      ctx.save();
      ctx.translate(t.x, t.y);
      ctx.rotate(t.angle);

      // Weapon/Bow indicator
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(6, 6);
      ctx.lineTo(18, 6);
      ctx.stroke();

      // Body
      ctx.fillStyle = t.color;
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.restore();

      // Troop HP bar
      if (t.hp < t.maxHp) {
        const bw = 24;
        ctx.fillStyle = '#000';
        ctx.fillRect(t.x - bw / 2, t.y - 19, bw, 4);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(t.x - bw / 2, t.y - 19, bw * (t.hp / t.maxHp), 4);
      }
    }

    // 7.5 Boss Shield-Slam Shockwave Rings (around the boss)
    if (state.bossShockwaves) {
      for (const sw of state.bossShockwaves) {
        const progress = 1 - sw.life / sw.maxLife;
        const curR = 22 + progress * (sw.maxR - 22);
        const alpha = Math.max(0, 1 - progress);

        ctx.save();
        // Expanding fiery ground pulse
        const grad = ctx.createRadialGradient(sw.x, sw.y, curR * 0.45, sw.x, sw.y, curR);
        grad.addColorStop(0, 'rgba(239, 68, 68, 0)');
        grad.addColorStop(0.75, `rgba(249, 115, 22, ${0.38 * alpha})`);
        grad.addColorStop(1, `rgba(250, 204, 21, ${0.55 * alpha})`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, curR, 0, Math.PI * 2);
        ctx.fill();

        // Outer shockwave rim
        ctx.strokeStyle = `rgba(251, 146, 60, ${0.9 * alpha})`;
        ctx.lineWidth = 5 * alpha + 1.5;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, curR, 0, Math.PI * 2);
        ctx.stroke();

        // Inner secondary wave
        if (progress > 0.15) {
          ctx.strokeStyle = `rgba(254, 240, 138, ${0.7 * alpha})`;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(sw.x, sw.y, curR * 0.72, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // 8. Enemies (Basic Orc, Crossbowman, Berserker, Armored Orc, Bosses) with viewport culling
    const viewLeft = camera.x - 90;
    const viewRight = camera.x + VIEW_W + 90;
    const viewTop = camera.y - 90;
    const viewBottom = camera.y + VIEW_H + 90;

    for (const e of state.enemies) {
      if (e.x < viewLeft || e.x > viewRight || e.y < viewTop || e.y > viewBottom) continue;

      ctx.save();
      ctx.translate(e.x, e.y);

      // Subtle ground shadow under enemy
      ctx.fillStyle = e.isBoss ? 'rgba(220, 38, 38, 0.32)' : 'rgba(0, 0, 0, 0.32)';
      ctx.beginPath();
      ctx.arc(0, 3, e.r * 1.05, 0, Math.PI * 2);
      ctx.fill();

      // Boss glowing aura ring
      if (e.isBoss) {
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.75)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, e.r + 6, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Rotate so the sprite (which faces DOWN/+Y in the artwork) faces e.angle
      ctx.rotate(e.angle - Math.PI / 2);

      const spObj = enemySprites[e.spriteKey] || enemySprites.basic_orc;
      if (spObj && spObj.loaded) {
        const slamScale = e.slamAnimTimer > 0 ? 1 + Math.sin((e.slamAnimTimer / 0.32) * Math.PI) * 0.16 : 1;
        const climbScale = e.isClimbing ? 1.12 : 1;
        const sz = (e.drawSize || e.r * 3.8) * slamScale * climbScale;
        if (e.hitFlash > 0) {
          ctx.globalAlpha = 0.65;
        }
        ctx.drawImage(spObj.img, -sz / 2, -sz / 2, sz, sz);
        ctx.globalAlpha = 1;
      } else {
        // Fallback procedural circle if image still loading
        ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : e.armorColor;
        ctx.beginPath();
        ctx.arc(0, 0, e.r, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();

      // Fast hit flash ring instead of expensive ctx.filter
      if (e.hitFlash > 0) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.r + 3, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Enemy HP Bar
      if (e.hp < e.maxHp || e.isBoss) {
        const bw = e.isBoss ? 56 : 32;
        ctx.fillStyle = 'rgba(0,0,0,0.8)';
        ctx.fillRect(e.x - bw / 2, e.y - e.r - 14, bw, 5);
        ctx.fillStyle = e.isBoss ? '#f43f5e' : '#ef4444';
        ctx.fillRect(e.x - bw / 2, e.y - e.r - 14, bw * Math.max(0, e.hp / e.maxHp), 5);
      }
    }

    // 9. The Player (Knight Elite)
    const p = state.player;

    // Dash afterimage trail
    if (p.dashTimer > 0 && p.dashTrail && p.dashTrail.length > 0) {
      const trailFade = Math.max(0, p.dashTimer / 0.22);
      for (const tr of p.dashTrail) {
        ctx.save();
        ctx.globalAlpha = tr.alpha * trailFade;
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(tr.x, tr.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    ctx.save();
    ctx.translate(p.x, p.y);

    // Ultimate Battle Roar Shockwave Cone Animation (3m / 180px in front)
    if (p.roarTimer > 0) {
      const progress = 1 - p.roarTimer / 0.42;
      ctx.save();
      ctx.rotate(p.roarDir);

      // Filled sonic cone
      const grad = ctx.createRadialGradient(0, 0, 16, 0, 0, ULT_ROAR_RANGE);
      grad.addColorStop(0, `rgba(251, 146, 60, ${0.45 * (1 - progress)})`);
      grad.addColorStop(0.7, `rgba(253, 224, 71, ${0.32 * (1 - progress)})`);
      grad.addColorStop(1, 'rgba(251, 146, 60, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, ULT_ROAR_RANGE, -ULT_ROAR_ARC / 2, ULT_ROAR_ARC / 2);
      ctx.closePath();
      ctx.fill();

      // Expanding sonic rings inside the cone
      for (let ring = 0; ring < 3; ring++) {
        const rProgress = Math.min(1, Math.max(0, progress * 1.3 - ring * 0.22));
        if (rProgress <= 0) continue;
        const radius = 24 + rProgress * (ULT_ROAR_RANGE - 24);
        ctx.strokeStyle = ring % 2 === 0
          ? `rgba(253, 224, 71, ${(1 - rProgress) * 0.9})`
          : `rgba(251, 146, 60, ${(1 - rProgress) * 0.85})`;
        ctx.lineWidth = 5 - ring;
        ctx.beginPath();
        ctx.arc(0, 0, radius, -ULT_ROAR_ARC / 2, ULT_ROAR_ARC / 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Melee Swing Arc Animation
    if (p.swingTimer > 0) {
      const weapon = getMeleeWeapon();
      ctx.save();
      ctx.rotate(p.swingDir);
      ctx.strokeStyle = weapon.color;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, 0, weapon.range - 6, -weapon.arc / 2, weapon.arc / 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.rotate(p.angle);

    // Held Weapon (Sword or Crossbow)
    if (state.activeSlot === 'melee') {
      const mw = getMeleeWeapon();
      ctx.strokeStyle = mw.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(10, 9);
      ctx.lineTo(30, 9);
      ctx.stroke();
    } else {
      const rw = getRangedWeapon();
      ctx.strokeStyle = rw.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(8, 0);
      ctx.lineTo(24, 0);
      ctx.moveTo(18, -9);
      ctx.lineTo(18, 9);
      ctx.stroke();
    }

    // Knight Shield on left arm
    ctx.fillStyle = '#1d4ed8';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.fillRect(4, -16, 10, 12);
    ctx.strokeRect(4, -16, 10, 12);

    // Knight Armored Torso & Plumage Helmet
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(0, 0, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Golden visor & red crest
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(3, 0, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-12, -3, 9, 6);

    ctx.restore();

    // 10. Projectiles
    for (const pr of state.projectiles) {
      ctx.fillStyle = pr.color;
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, pr.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 11. Particles (with viewport culling)
    for (const pt of state.particles) {
      if (pt.x < viewLeft || pt.x > viewRight || pt.y < viewTop || pt.y > viewBottom) continue;
      ctx.fillStyle = pt.color;
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 12. Floating Combat Texts (with viewport culling)
    ctx.font = 'bold 12px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    for (const ft of state.floatingTexts) {
      if (ft.x < viewLeft || ft.x > viewRight || ft.y < viewTop || ft.y > viewBottom) continue;
      ctx.fillStyle = '#000';
      ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }

    ctx.restore();
  }

  function spawnParticles(x, y, color, count) {
    if (state.particles.length >= 300) return;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 25 + Math.random() * 90;
      const life = 0.25 + Math.random() * 0.25;
      state.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        r: 2 + Math.random() * 2.5,
        color,
        life,
        maxLife: life
      });
    }
  }

  function addFloatingText(x, y, text, color) {
    if (state.floatingTexts.length >= 80) state.floatingTexts.shift();
    state.floatingTexts.push({ x, y, text, color, life: 0.85 });
  }

  // --------------------------------------------------------------------------
  // HUD & SHOP UI UPDATES
  // --------------------------------------------------------------------------
  let bannerTimeout = null;
  function showWaveBanner(title, sub) {
    const banner = document.getElementById('wave-banner');
    document.getElementById('wave-banner-title').textContent = title;
    document.getElementById('wave-banner-sub').textContent = sub;
    banner.classList.remove('hidden');
    if (bannerTimeout) clearTimeout(bannerTimeout);
    bannerTimeout = setTimeout(() => {
      banner.classList.add('hidden');
    }, 3400);
  }

  function updateHud() {
    if (!state) return;
    const p = state.player;

    const hpPct = Math.max(0, Math.min(100, (p.hp / p.maxHp) * 100));
    document.getElementById('hud-hp-bar').style.width = `${hpPct}%`;
    document.getElementById('hud-hp-text').textContent = `HP ${Math.ceil(p.hp)} / ${p.maxHp}`;
    const hpOrb = document.getElementById('hud-hp-orb-fill');
    if (hpOrb) hpOrb.style.height = `${hpPct}%`;

    const xpPct = Math.max(0, Math.min(100, (state.xp / state.xpNext) * 100));
    document.getElementById('hud-xp-bar').style.width = `${xpPct}%`;
    document.getElementById('hud-lvl-text').textContent = `Úroveň ${state.level} (${state.xp}/${state.xpNext} XP)`;
    const xpOrb = document.getElementById('hud-xp-orb-fill');
    if (xpOrb) xpOrb.style.height = `${xpPct}%`;

    const remaining = state.enemiesToSpawn.length + state.enemies.length;
    document.getElementById('hud-wave-title').textContent = `VLNA ${state.wave} / ${state.maxWaves}`;
    document.getElementById('hud-wave-sub').textContent = state.waveActive
      ? `Zbývá skřetů: ${remaining}`
      : 'Pevnost v klidu – připrav se!';

    document.getElementById('hud-gold').textContent = state.gold;
    document.getElementById('hud-potions').textContent = state.potions;

    const spBadge = document.getElementById('hud-sp-badge');
    if (state.skillPoints > 0) {
      spBadge.style.display = 'inline-block';
      document.getElementById('hud-sp').textContent = state.skillPoints;
    } else {
      spBadge.style.display = 'none';
    }

    document.getElementById('hud-melee-name').textContent = getMeleeWeapon().name.split(' ')[0];
    document.getElementById('hud-ranged-name').textContent = getRangedWeapon().name.split(' ')[0];
    document.getElementById('hud-stance').textContent = state.troopStance === 'hold' ? 'Držet brány' : 'Následovat';

    const ultSlot = document.getElementById('slot-ult');
    const ultStatus = document.getElementById('hud-ult-status');
    if (ultSlot && ultStatus) {
      ultSlot.classList.toggle('ult-ready', !!p.ultReady);
      ultSlot.classList.toggle('ult-used', !p.ultReady);
      ultStatus.textContent = p.ultReady ? 'Řev' : 'Použito';
    }

    const dashSlot = document.getElementById('slot-dash');
    const dashStatus = document.getElementById('hud-dash-status');
    if (dashSlot && dashStatus) {
      const dashReady = (p.dashCd || 0) <= 0;
      dashSlot.classList.toggle('dash-ready', dashReady);
      dashSlot.classList.toggle('dash-cd', !dashReady);
      dashStatus.textContent = dashReady
        ? `${getDashMaxCooldown()}s`
        : `${p.dashCd.toFixed(1)}s`;
    }

    const minimapWrap = document.getElementById('minimap-wrap');
    if (minimapWrap) {
      minimapWrap.classList.toggle('hidden', !state.ownedTraps.includes('minimap'));
    }

    const nextWaveBtn = document.getElementById('btn-next-wave');
    if (state.waveActive) {
      nextWaveBtn.disabled = true;
      nextWaveBtn.textContent = `⚔️ PROBÍHÁ VLNA ${state.wave} (${remaining})`;
    } else {
      nextWaveBtn.disabled = false;
      nextWaveBtn.textContent = `⚔️ SPUSTIT VLNU ${state.wave}`;
    }
  }

  function renderShopModal() {
    if (!state) return;
    document.getElementById('shop-gold').textContent = state.gold;
    document.getElementById('shop-sp').textContent = state.skillPoints;
    document.getElementById('shop-wave-status').textContent = state.waveActive
      ? `Hra pozastavena (Vlna ${state.wave} z 50)`
      : `Příprava před vlnou ${state.wave} z 50`;

    // 1. Melee weapons
    const meleeContainer = document.getElementById('list-melee');
    meleeContainer.innerHTML = '';
    for (const w of MELEE_WEAPONS) {
      const owned = state.ownedMelee.includes(w.id);
      const equipped = state.equippedMelee === w.id;
      const item = document.createElement('div');
      item.className = `shop-item ${owned ? 'owned' : ''} ${equipped ? 'equipped' : ''}`;
      item.innerHTML = `
        <div class="item-info">
          <div class="item-title">${w.name}</div>
          <div class="item-desc">Útok: <strong>${w.dmg}</strong> | Dosah: ${w.range} | ${w.desc}</div>
        </div>
      `;
      const btn = document.createElement('button');
      btn.className = `small-buy-btn ${owned && !equipped ? 'equip-btn' : ''}`;
      if (equipped) {
        btn.textContent = '✓ VYBAVENO';
        btn.disabled = true;
      } else if (owned) {
        btn.textContent = 'VYBAVIT';
        btn.onclick = () => {
          state.equippedMelee = w.id;
          setWeaponSlot('melee');
          updateHud();
          renderShopModal();
        };
      } else {
        btn.textContent = `Koupit (${w.cost} 🪙)`;
        btn.disabled = state.gold < w.cost;
        btn.onclick = () => {
          if (state.gold >= w.cost) {
            state.gold -= w.cost;
            state.ownedMelee.push(w.id);
            state.equippedMelee = w.id;
            setWeaponSlot('melee');
            playSfx('coin');
            updateHud();
            renderShopModal();
          }
        };
      }
      item.appendChild(btn);
      meleeContainer.appendChild(item);
    }

    // 2. Ranged weapons
    const rangedContainer = document.getElementById('list-ranged');
    rangedContainer.innerHTML = '';
    for (const w of RANGED_WEAPONS) {
      const owned = state.ownedRanged.includes(w.id);
      const equipped = state.equippedRanged === w.id;
      const item = document.createElement('div');
      item.className = `shop-item ${owned ? 'owned' : ''} ${equipped ? 'equipped' : ''}`;
      item.innerHTML = `
        <div class="item-info">
          <div class="item-title">${w.name}</div>
          <div class="item-desc">Útok: <strong>${w.dmg}x${w.shots}</strong> | ${w.desc}</div>
        </div>
      `;
      const btn = document.createElement('button');
      btn.className = `small-buy-btn ${owned && !equipped ? 'equip-btn' : ''}`;
      if (equipped) {
        btn.textContent = '✓ VYBAVENO';
        btn.disabled = true;
      } else if (owned) {
        btn.textContent = 'VYBAVIT';
        btn.onclick = () => {
          state.equippedRanged = w.id;
          setWeaponSlot('ranged');
          updateHud();
          renderShopModal();
        };
      } else {
        btn.textContent = `Koupit (${w.cost} 🪙)`;
        btn.disabled = state.gold < w.cost;
        btn.onclick = () => {
          if (state.gold >= w.cost) {
            state.gold -= w.cost;
            state.ownedRanged.push(w.id);
            state.equippedRanged = w.id;
            setWeaponSlot('ranged');
            playSfx('coin');
            updateHud();
            renderShopModal();
          }
        };
      }
      item.appendChild(btn);
      rangedContainer.appendChild(item);
    }

    // 3. Armor & Potions
    const armorContainer = document.getElementById('list-armor');
    armorContainer.innerHTML = '';

    // Potion purchase row
    const potItem = document.createElement('div');
    potItem.className = 'shop-item';
    potItem.innerHTML = `
      <div class="item-info">
        <div class="item-title">🧪 Léčivý lektvar [Klávesa H] (Máš: ${state.potions})</div>
        <div class="item-desc">Okamžitě vyléčí 60 % maximálního zdraví rytíře v boji.</div>
      </div>
    `;
    const potBtn = document.createElement('button');
    potBtn.className = 'small-buy-btn';
    potBtn.textContent = `Koupit (${state.potionCost} 🪙)`;
    potBtn.disabled = state.gold < state.potionCost;
    potBtn.onclick = () => {
      if (state.gold >= state.potionCost) {
        state.gold -= state.potionCost;
        state.potions++;
        playSfx('coin');
        updateHud();
        renderShopModal();
      }
    };
    potItem.appendChild(potBtn);
    armorContainer.appendChild(potItem);

    // Dash upgrade purchase row (upgradable with Gold or in Skill Tree)
    const dashLvl = state.skills.dash_mastery || 0;
    const dashMaxed = dashLvl >= 5;
    const dashCost = getNextDashUpgradeCost();
    const dashItem = document.createElement('div');
    dashItem.className = `shop-item ${dashMaxed ? 'owned' : ''}`;
    dashItem.innerHTML = `
      <div class="item-info">
        <div class="item-title">💨 Rytířský Dash [SHIFT] (Úroveň ${dashLvl} / 5)</div>
        <div class="item-desc">Aktuální cooldown: <strong>${getDashMaxCooldown()} s</strong> | Zkracuje cooldown o 1.5 s (z 10 s až na 2.5 s) a prodlužuje skok.</div>
      </div>
    `;
    const dashBtn = document.createElement('button');
    dashBtn.className = 'small-buy-btn';
    if (dashMaxed) {
      dashBtn.textContent = '✓ MAX (2.5s CD)';
      dashBtn.disabled = true;
    } else {
      dashBtn.textContent = `Vylepšit (${dashCost} 🪙)`;
      dashBtn.disabled = state.gold < dashCost;
      dashBtn.onclick = () => {
        if (state.gold >= dashCost && (state.skills.dash_mastery || 0) < 5) {
          state.gold -= dashCost;
          state.skills.dash_mastery = (state.skills.dash_mastery || 0) + 1;
          playSfx('levelup');
          updateHud();
          renderShopModal();
        }
      };
    }
    dashItem.appendChild(dashBtn);
    armorContainer.appendChild(dashItem);

    for (const a of ARMOR_UPGRADES) {
      const owned = state.ownedArmor.includes(a.id);
      const item = document.createElement('div');
      item.className = `shop-item ${owned ? 'owned' : ''}`;
      item.innerHTML = `
        <div class="item-info">
          <div class="item-title">${a.name}</div>
          <div class="item-desc">${a.desc}</div>
        </div>
      `;
      const btn = document.createElement('button');
      btn.className = 'small-buy-btn';
      if (owned) {
        btn.textContent = '✓ ZAKOUPENO';
        btn.disabled = true;
      } else {
        btn.textContent = `Koupit (${a.cost} 🪙)`;
        btn.disabled = state.gold < a.cost;
        btn.onclick = () => {
          if (state.gold >= a.cost) {
            state.gold -= a.cost;
            state.ownedArmor.push(a.id);
            recalcStats();
            playSfx('coin');
            updateHud();
            renderShopModal();
          }
        };
      }
      item.appendChild(btn);
      armorContainer.appendChild(item);
    }

    // 4. Barricades & Quick Repair All
    const barContainer = document.getElementById('list-barricades');
    barContainer.innerHTML = '';

    const missingGateHp = state.gates.reduce((acc, g) => acc + (g.maxHp - g.hp), 0);
    const repairCost = Math.max(10, Math.round(missingGateHp * 0.05));
    const repItem = document.createElement('div');
    repItem.className = 'shop-item';
    repItem.innerHTML = `
      <div class="item-info">
        <div class="item-title">🔨 Okamžitě opravit všechny 4 brány</div>
        <div class="item-desc">Opraví všechny poškozené nebo prolomené brány na 100 % (nebo drž [F] u brány zdarma).</div>
      </div>
    `;
    const repBtn = document.createElement('button');
    repBtn.className = 'small-buy-btn';
    if (missingGateHp <= 1) {
      repBtn.textContent = '✓ BRÁNY JSOU 100%';
      repBtn.disabled = true;
    } else {
      repBtn.textContent = `Opravit (${repairCost} 🪙)`;
      repBtn.disabled = state.gold < repairCost;
      repBtn.onclick = () => {
        if (state.gold >= repairCost) {
          state.gold -= repairCost;
          for (const g of state.gates) g.hp = g.maxHp;
          pushEntityInsideCourtyard(state.player);
          for (const t of state.troops) pushEntityInsideCourtyard(t);
          playSfx('repair');
          updateHud();
          renderShopModal();
        }
      };
    }
    repItem.appendChild(repBtn);
    barContainer.appendChild(repItem);

    for (const b of BARRICADE_TIERS) {
      if (b.level === 1) continue;
      const owned = state.barricadeTier >= b.level;
      const canBuy = state.barricadeTier === b.level - 1;
      const item = document.createElement('div');
      item.className = `shop-item ${owned ? 'owned' : ''}`;
      item.innerHTML = `
        <div class="item-info">
          <div class="item-title">Úroveň ${b.level}: ${b.name}</div>
          <div class="item-desc">${b.desc}</div>
        </div>
      `;
      const btn = document.createElement('button');
      btn.className = 'small-buy-btn';
      if (owned) {
        btn.textContent = '✓ POSTAVENO';
        btn.disabled = true;
      } else {
        btn.textContent = canBuy ? `Vylepšit (${b.cost} 🪙)` : `Vyžaduje Úr. ${b.level - 1}`;
        btn.disabled = !canBuy || state.gold < b.cost;
        btn.onclick = () => {
          if (canBuy && state.gold >= b.cost) {
            state.gold -= b.cost;
            state.barricadeTier = b.level;
            recalcStats();
            for (const g of state.gates) g.hp = g.maxHp;
            pushEntityInsideCourtyard(state.player);
            for (const t of state.troops) pushEntityInsideCourtyard(t);
            playSfx('repair');
            updateHud();
            renderShopModal();
          }
        };
      }
      item.appendChild(btn);
      barContainer.appendChild(item);
    }

    // 5. Traps
    const trapContainer = document.getElementById('list-traps');
    trapContainer.innerHTML = '';
    for (const t of TRAP_UPGRADES) {
      const owned = state.ownedTraps.includes(t.id);
      const reqMet = !t.req || state.ownedTraps.includes(t.req);
      const item = document.createElement('div');
      item.className = `shop-item ${owned ? 'owned' : ''}`;
      item.innerHTML = `
        <div class="item-info">
          <div class="item-title">${t.name}</div>
          <div class="item-desc">${t.desc}</div>
        </div>
      `;
      const btn = document.createElement('button');
      btn.className = 'small-buy-btn';
      if (owned) {
        btn.textContent = '✓ INSTALOVÁNO';
        btn.disabled = true;
      } else {
        btn.textContent = reqMet ? `Koupit (${t.cost} 🪙)` : 'Vyžaduje předchozí';
        btn.disabled = !reqMet || state.gold < t.cost;
        btn.onclick = () => {
          if (reqMet && state.gold >= t.cost) {
            state.gold -= t.cost;
            state.ownedTraps.push(t.id);
            playSfx('repair');
            updateHud();
            renderShopModal();
          }
        };
      }
      item.appendChild(btn);
      trapContainer.appendChild(item);
    }

    // 6. Troops
    document.getElementById('troop-count-text').textContent = `${state.troops.length} / ${state.maxTroops}`;
    const healTroopsBtn = document.getElementById('btn-heal-troops');
    const troopsNeedHeal = state.troops.some(t => t.hp < t.maxHp);
    healTroopsBtn.disabled = !troopsNeedHeal || state.gold < 40;
    healTroopsBtn.onclick = () => {
      if (state.gold >= 40) {
        state.gold -= 40;
        for (const t of state.troops) t.hp = t.maxHp;
        playSfx('levelup');
        updateHud();
        renderShopModal();
      }
    };

    const troopContainer = document.getElementById('list-troops');
    troopContainer.innerHTML = '';
    for (const tr of TROOP_TYPES) {
      const countOfType = state.troops.filter(x => x.type === tr.id).length;
      const discount = 1 - Math.min(0.35, state.skills.warlord * 0.05);
      const cost = Math.round(tr.baseCost * discount);
      const item = document.createElement('div');
      item.className = 'shop-item';
      item.innerHTML = `
        <div class="item-info">
          <div class="item-title">${tr.name} (Najato: ${countOfType})</div>
          <div class="item-desc">HP: ${tr.hp} | Útok: ${tr.dmg} | ${tr.desc}</div>
        </div>
      `;
      const btn = document.createElement('button');
      btn.className = 'small-buy-btn';
      if (state.troops.length >= state.maxTroops) {
        btn.textContent = 'PLNÁ POSÁDKA';
        btn.disabled = true;
      } else {
        btn.textContent = `Najmout (${cost} 🪙)`;
        btn.disabled = state.gold < cost;
        btn.onclick = () => {
          if (state.gold >= cost && state.troops.length < state.maxTroops) {
            state.gold -= cost;
            hireTroop(tr);
            playSfx('coin');
            updateHud();
            renderShopModal();
          }
        };
      }
      item.appendChild(btn);
      troopContainer.appendChild(item);
    }

    // 7. RPG Skill Tree
    const skillContainer = document.getElementById('list-skills');
    skillContainer.innerHTML = '';
    for (const sk of SKILLS) {
      const lvl = state.skills[sk.id] || 0;
      const maxed = lvl >= sk.max;
      const item = document.createElement('div');
      item.className = `shop-item ${maxed ? 'owned' : ''}`;
      item.innerHTML = `
        <div class="item-info">
          <div class="item-title">${sk.name} (Úroveň ${lvl} / ${sk.max})</div>
          <div class="item-desc">${sk.desc}</div>
        </div>
      `;
      const btn = document.createElement('button');
      btn.className = 'small-buy-btn';
      if (maxed) {
        btn.textContent = '✓ MAXIMUM';
        btn.disabled = true;
      } else {
        btn.textContent = 'Zlepšit (1 ⭐)';
        btn.disabled = state.skillPoints <= 0;
        btn.onclick = () => {
          if (state.skillPoints > 0 && state.skills[sk.id] < sk.max) {
            state.skillPoints--;
            state.skills[sk.id]++;
            recalcStats();
            playSfx('levelup');
            updateHud();
            renderShopModal();
          }
        };
      }
      item.appendChild(btn);
      skillContainer.appendChild(item);
    }
  }

  function hireTroop(tr) {
    const gateId = state.troops.length % state.gates.length;
    const gate = state.gates[gateId];
    const hpBonus = 1 + state.skills.warlord * 0.18;
    const maxHp = Math.round(tr.hp * hpBonus);
    state.troops.push({
      type: tr.id,
      name: tr.name,
      x: gate.postX + (Math.random() - 0.5) * 24,
      y: gate.postY + (Math.random() - 0.5) * 24,
      r: 12,
      hp: maxHp,
      maxHp: maxHp,
      dmg: tr.dmg,
      range: tr.range,
      cd: tr.cd,
      attackCd: 0,
      speed: tr.speed,
      ranged: tr.ranged,
      splash: tr.splash || 0,
      projColor: tr.projColor,
      color: tr.color,
      gateId: gateId,
      angle: 0
    });
  }

  // --------------------------------------------------------------------------
  // MODALS, SAVE/LOAD & UI EVENT LISTENERS
  // --------------------------------------------------------------------------
  const SAVE_KEY = 'knight_elite_flash_save_v1';

  function saveProgressToLocal() {
    try {
      if (!state) return;
      const data = {
        wave: state.wave,
        gold: state.gold,
        potions: state.potions,
        score: state.score,
        kills: state.kills,
        level: state.level,
        xp: state.xp,
        xpNext: state.xpNext,
        skillPoints: state.skillPoints,
        skills: state.skills,
        ownedMelee: state.ownedMelee,
        equippedMelee: state.equippedMelee,
        ownedRanged: state.ownedRanged,
        equippedRanged: state.equippedRanged,
        ownedArmor: state.ownedArmor,
        barricadeTier: state.barricadeTier,
        ownedTraps: state.ownedTraps,
        troops: state.troops
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    } catch (e) {
      // ignore storage errors
    }
  }

  function loadProgressFromLocal() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const data = JSON.parse(raw);
      state = createNewGameState();
      Object.assign(state, data);
      state.gates = createInitialGates();
      recalcStats();
      state.player.hp = state.player.maxHp;
      for (const g of state.gates) g.hp = g.maxHp;
      for (let i = 0; i < state.troops.length; i++) {
        state.troops[i].gateId = i % state.gates.length;
        pushEntityInsideCourtyard(state.troops[i]);
      }
      return true;
    } catch (e) {
      return false;
    }
  }

  function toggleShopModal(forceState) {
    const modal = document.getElementById('shop-modal');
    const isHidden = modal.classList.contains('hidden');
    const shouldOpen = typeof forceState === 'boolean' ? forceState : isHidden;

    if (shouldOpen) {
      state.paused = true;
      renderShopModal();
      modal.classList.remove('hidden');
    } else {
      state.paused = false;
      modal.classList.add('hidden');
    }
    syncBattleMusicState();
  }

  function triggerEndModal(victory) {
    state.running = false;
    stopBattleMusic();
    stopPrepMusic();
    const modal = document.getElementById('end-modal');
    const title = document.getElementById('end-title');
    const desc = document.getElementById('end-desc');
    const stats = document.getElementById('end-stats');
    const retryBtn = document.getElementById('btn-retry-wave');

    if (victory) {
      title.textContent = '🏆 VÍTĚZSTVÍ! PEVNOST UBRÁNĚNA!';
      title.style.color = '#4ade80';
      desc.textContent = 'Přežil jsi všech 50 vln skřetů, goblinů a ogrů! Království je zachráněno!';
      retryBtn.style.display = 'none';
    } else {
      title.textContent = '💀 RYTÍŘ PADL V BOJI!';
      title.style.color = '#f87171';
      desc.textContent = `Horda prorazila obranu pevnosti ve vlně ${state.wave} z 50.`;
      retryBtn.style.display = waveSnapshot ? 'inline-block' : 'none';
    }

    stats.innerHTML = `
      <div>Dosažená vlna: <strong>${state.wave} / 50</strong></div>
      <div>Úroveň rytíře: <strong>${state.level}</strong></div>
      <div>Poražených skřetů: <strong>${state.kills}</strong></div>
      <div>Celkové skóre: <strong>${state.score}</strong></div>
    `;
    modal.classList.remove('hidden');
  }

  // Wire up UI Buttons
  document.getElementById('btn-start-game').addEventListener('click', () => {
    ensureAudio();
    state = createNewGameState();
    state.running = true;
    document.getElementById('title-screen').classList.add('hidden');
    updateHud();
    startPrepMusic();
    showWaveBanner('KNIGHT ELITE', 'Připrav se nebo klikni na SPUSTIT VLNU 1!');
  });

  document.getElementById('btn-continue-game').addEventListener('click', () => {
    ensureAudio();
    if (loadProgressFromLocal()) {
      state.running = true;
      document.getElementById('title-screen').classList.add('hidden');
      updateHud();
      startPrepMusic();
      showWaveBanner(`POKRAČOVÁNÍ (VLNA ${state.wave})`, 'Pevnost je připravena na další obranu!');
    }
  });

  document.getElementById('btn-next-wave').addEventListener('click', () => {
    ensureAudio();
    startNextWave();
  });

  document.getElementById('slot-melee').addEventListener('click', () => setWeaponSlot('melee'));
  document.getElementById('slot-ranged').addEventListener('click', () => setWeaponSlot('ranged'));
  const ultSlotBtn = document.getElementById('slot-ult');
  if (ultSlotBtn) {
    ultSlotBtn.addEventListener('click', () => {
      if (state && state.running) useUltimateRoar();
    });
  }
  const dashSlotBtn = document.getElementById('slot-dash');
  if (dashSlotBtn) {
    dashSlotBtn.addEventListener('click', () => {
      if (state && state.running) usePlayerDash();
    });
  }
  const potionSlotBtn = document.getElementById('slot-potion');
  if (potionSlotBtn) {
    potionSlotBtn.addEventListener('click', () => {
      if (state && state.running) useHealingPotion();
    });
  }

  document.getElementById('btn-shop-open').addEventListener('click', () => {
    if (state && state.running) toggleShopModal(true);
  });
  document.getElementById('btn-shop-close').addEventListener('click', () => toggleShopModal(false));
  document.getElementById('btn-shop-resume').addEventListener('click', () => toggleShopModal(false));

  document.querySelectorAll('.shop-tab').forEach(tabBtn => {
    tabBtn.addEventListener('click', () => {
      document.querySelectorAll('.shop-tab').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
      tabBtn.classList.add('active');
      document.getElementById(tabBtn.dataset.tab).classList.add('active');
    });
  });

  document.getElementById('btn-help').addEventListener('click', () => {
    if (state) state.paused = true;
    syncBattleMusicState();
    document.getElementById('help-modal').classList.remove('hidden');
  });

  document.getElementById('btn-help-close').addEventListener('click', () => {
    document.getElementById('help-modal').classList.add('hidden');
    if (state && document.getElementById('shop-modal').classList.contains('hidden') && document.getElementById('settings-modal').classList.contains('hidden')) {
      state.paused = false;
      syncBattleMusicState();
    }
  });

  function syncSettingsUI() {
    const mainPct = Math.round(audioSettings.main * 100);
    const musicPct = Math.round(audioSettings.music * 100);
    const effectsPct = Math.round(audioSettings.effects * 100);

    document.getElementById('vol-main').value = mainPct;
    document.getElementById('val-main').textContent = `${mainPct} %`;
    const mMain = document.getElementById('mute-main');
    mMain.textContent = mainPct === 0 ? '🔇' : '🔊';
    mMain.classList.toggle('muted', mainPct === 0);

    document.getElementById('vol-music').value = musicPct;
    document.getElementById('val-music').textContent = `${musicPct} %`;
    const mMusic = document.getElementById('mute-music');
    mMusic.textContent = musicPct === 0 ? '🔇' : '🔊';
    mMusic.classList.toggle('muted', musicPct === 0);

    document.getElementById('vol-effects').value = effectsPct;
    document.getElementById('val-effects').textContent = `${effectsPct} %`;
    const mEffects = document.getElementById('mute-effects');
    mEffects.textContent = effectsPct === 0 ? '🔇' : '🔊';
    mEffects.classList.toggle('muted', effectsPct === 0);
  }

  syncSettingsUI();

  document.getElementById('btn-settings').addEventListener('click', () => {
    if (state) state.paused = true;
    syncBattleMusicState();
    syncSettingsUI();
    document.getElementById('settings-modal').classList.remove('hidden');
  });

  document.getElementById('btn-settings-close').addEventListener('click', () => {
    document.getElementById('settings-modal').classList.add('hidden');
    if (state && document.getElementById('shop-modal').classList.contains('hidden') && document.getElementById('help-modal').classList.contains('hidden')) {
      state.paused = false;
      syncBattleMusicState();
    }
  });

  document.getElementById('vol-main').addEventListener('input', (e) => {
    audioSettings.main = Number(e.target.value) / 100;
    if (audioSettings.main > 0) audioSettings.prevMain = audioSettings.main;
    syncSettingsUI();
    syncBattleMusicState();
  });

  document.getElementById('vol-music').addEventListener('input', (e) => {
    audioSettings.music = Number(e.target.value) / 100;
    if (audioSettings.music > 0) audioSettings.prevMusic = audioSettings.music;
    syncSettingsUI();
    syncBattleMusicState();
  });

  document.getElementById('vol-effects').addEventListener('input', (e) => {
    audioSettings.effects = Number(e.target.value) / 100;
    if (audioSettings.effects > 0) audioSettings.prevEffects = audioSettings.effects;
    syncSettingsUI();
    applyAudioVolumes();
  });

  document.getElementById('mute-main').addEventListener('click', () => {
    if (audioSettings.main > 0) {
      audioSettings.prevMain = audioSettings.main;
      audioSettings.main = 0;
    } else {
      audioSettings.main = audioSettings.prevMain || 1.0;
    }
    syncSettingsUI();
    syncBattleMusicState();
  });

  document.getElementById('mute-music').addEventListener('click', () => {
    if (audioSettings.music > 0) {
      audioSettings.prevMusic = audioSettings.music;
      audioSettings.music = 0;
    } else {
      audioSettings.music = audioSettings.prevMusic || 0.45;
    }
    syncSettingsUI();
    syncBattleMusicState();
  });

  document.getElementById('mute-effects').addEventListener('click', () => {
    if (audioSettings.effects > 0) {
      audioSettings.prevEffects = audioSettings.effects;
      audioSettings.effects = 0;
    } else {
      audioSettings.effects = audioSettings.prevEffects || 0.85;
    }
    syncSettingsUI();
    applyAudioVolumes();
  });

  document.getElementById('btn-sound').addEventListener('click', (e) => {
    soundEnabled = !soundEnabled;
    e.currentTarget.textContent = soundEnabled ? '🔊 Zvuk: ZAP' : '🔇 Zvuk: VYP';
    syncBattleMusicState();
  });

  document.getElementById('btn-retry-wave').addEventListener('click', () => {
    if (!waveSnapshot) return;
    stopBattleMusic();
    const snap = JSON.parse(waveSnapshot);
    state = createNewGameState();
    Object.assign(state, snap);
    recalcStats();
    state.player.hp = state.player.maxHp;
    state.player.x = CASTLE.x + CASTLE.w / 2;
    state.player.y = CASTLE.y + CASTLE.h / 2;
    for (const g of state.gates) g.hp = g.maxHp;
    state.running = true;
    document.getElementById('end-modal').classList.add('hidden');
    updateHud();
    startPrepMusic();
    showWaveBanner(`OPAKOVÁNÍ VLNY ${state.wave}`, 'Otevři Zbrojnici [SPACE] a vylepši výbavu!');
  });

  document.getElementById('btn-restart-all').addEventListener('click', () => {
    stopBattleMusic();
    state = createNewGameState();
    state.running = true;
    document.getElementById('end-modal').classList.add('hidden');
    updateHud();
    startPrepMusic();
  });

  // Check if saved game exists on load
  try {
    if (localStorage.getItem(SAVE_KEY)) {
      document.getElementById('btn-continue-game').style.display = 'inline-block';
    }
  } catch (e) {}

  // Initialize background preview state for title screen
  state = createNewGameState();

  // --------------------------------------------------------------------------
  // DEVELOPER / TESTING PANEL LOGIC
  // --------------------------------------------------------------------------
  function toggleDevPanel(forceState) {
    const panel = document.getElementById('dev-panel');
    if (!panel) return;
    const isHidden = panel.classList.contains('hidden');
    const shouldOpen = typeof forceState === 'boolean' ? forceState : isHidden;
    panel.classList.toggle('hidden', !shouldOpen);
  }

  function devSpawnOne(type) {
    if (!state) return;
    if (!state.running) {
      state.running = true;
      document.getElementById('title-screen').classList.add('hidden');
    }
    const gateId = Math.floor(Math.random() * state.gates.length);
    const hpScale = 1 + Math.pow(state.wave - 1, 1.28) * 0.14;
    const dmgScale = 1 + (state.wave - 1) * 0.075;
    spawnEnemyFromSpec({ type, gateId, hpScale, dmgScale });
    updateHud();
  }

  document.getElementById('btn-dev-toggle').addEventListener('click', () => toggleDevPanel());
  document.getElementById('btn-dev-close').addEventListener('click', () => toggleDevPanel(false));

  document.getElementById('dev-gold').addEventListener('click', () => {
    if (!state) return;
    state.gold += 5000;
    playSfx('coin');
    addFloatingText(state.player.x, state.player.y - 30, '+5000 🪙 (DEV)', '#ffd452');
    updateHud();
    if (!document.getElementById('shop-modal').classList.contains('hidden')) renderShopModal();
  });

  document.getElementById('dev-sp').addEventListener('click', () => {
    if (!state) return;
    state.skillPoints += 10;
    playSfx('levelup');
    addFloatingText(state.player.x, state.player.y - 30, '+10 ⭐ (DEV)', '#38bdf8');
    updateHud();
    if (!document.getElementById('shop-modal').classList.contains('hidden')) renderShopModal();
  });

  document.getElementById('dev-god').addEventListener('click', (e) => {
    devConfig.godMode = !devConfig.godMode;
    e.currentTarget.textContent = devConfig.godMode ? '🛡️ God Mode: ZAP' : '🛡️ God Mode: VYP';
    e.currentTarget.classList.toggle('active-dev', devConfig.godMode);
    if (state && devConfig.godMode) state.player.hp = state.player.maxHp;
    updateHud();
  });

  document.getElementById('dev-cd').addEventListener('click', () => {
    if (!state) return;
    state.player.dashCd = 0;
    state.player.ultReady = true;
    state.player.attackCd = 0;
    addFloatingText(state.player.x, state.player.y - 30, '⚡ COOLDOWNY RESET!', '#38bdf8');
    updateHud();
  });

  document.getElementById('dev-max').addEventListener('click', () => {
    if (!state) return;
    state.gold += 10000;
    state.potions = Math.max(state.potions, 10);
    state.ownedMelee = MELEE_WEAPONS.map(w => w.id);
    state.equippedMelee = MELEE_WEAPONS[MELEE_WEAPONS.length - 1].id;
    state.ownedRanged = RANGED_WEAPONS.map(w => w.id);
    state.equippedRanged = RANGED_WEAPONS[RANGED_WEAPONS.length - 1].id;
    state.ownedArmor = ARMOR_UPGRADES.map(a => a.id);
    state.barricadeTier = BARRICADE_TIERS[BARRICADE_TIERS.length - 1].level;
    state.ownedTraps = TRAP_UPGRADES.map(t => t.id);
    for (const sk of SKILLS) state.skills[sk.id] = sk.max;
    recalcStats();
    state.player.hp = state.player.maxHp;
    for (const g of state.gates) g.hp = g.maxHp;
    playSfx('levelup');
    addFloatingText(state.player.x, state.player.y - 35, '👑 MAX VÝBAVA ODEMČENA!', '#facc15');
    updateHud();
    if (!document.getElementById('shop-modal').classList.contains('hidden')) renderShopModal();
  });

  document.getElementById('dev-heal-all').addEventListener('click', () => {
    if (!state) return;
    state.player.hp = state.player.maxHp;
    for (const g of state.gates) g.hp = g.maxHp;
    for (const t of state.troops) t.hp = t.maxHp;
    pushEntityInsideCourtyard(state.player);
    playSfx('repair');
    addFloatingText(state.player.x, state.player.y - 30, '❤️ VŠE VYLÉČENO & OPRAVENO', '#4ade80');
    updateHud();
  });

  document.getElementById('dev-set-wave').addEventListener('click', () => {
    if (!state) return;
    const inp = document.getElementById('dev-wave-input');
    const targetWave = Math.max(1, Math.min(state.maxWaves, parseInt(inp.value, 10) || 1));
    if (!state.running) {
      state.running = true;
      document.getElementById('title-screen').classList.add('hidden');
    }
    state.enemies = [];
    state.enemiesToSpawn = [];
    state.projectiles = [];
    state.wave = targetWave;
    state.waveActive = false;
    state.player.ultReady = true;
    startNextWave();
  });

  document.getElementById('dev-kill-all').addEventListener('click', () => {
    if (!state) return;
    state.enemiesToSpawn = [];
    for (const e of state.enemies) {
      e.hp = 0;
      spawnParticles(e.x, e.y, '#ef4444', 8);
    }
    state.enemies = [];
    updateHud();
  });

  document.getElementById('dev-break-gates').addEventListener('click', () => {
    if (!state) return;
    for (const g of state.gates) g.hp = 0;
    addFloatingText(state.player.x, state.player.y - 30, '💥 BRÁNY ZNIČENY (DEV)', '#f87171');
    updateHud();
  });

  document.getElementById('dev-speed').addEventListener('click', (e) => {
    devConfig.speedMult = devConfig.speedMult === 1 ? 2 : (devConfig.speedMult === 2 ? 3 : 1);
    e.currentTarget.textContent = `⏩ Rychlost: ${devConfig.speedMult}x`;
    e.currentTarget.classList.toggle('active-dev', devConfig.speedMult > 1);
  });

  document.querySelectorAll('.dev-spawn-btn').forEach(btn => {
    btn.addEventListener('click', () => devSpawnOne(btn.dataset.type));
  });

  document.getElementById('dev-spawn-squad').addEventListener('click', () => {
    ['orc', 'crossbow_orc', 'rogue', 'berserker', 'ogre'].forEach(t => devSpawnOne(t));
  });

  function drawMinimap() {
    if (!state || !state.ownedTraps.includes('minimap')) return;
    const mmCanvas = document.getElementById('minimap-canvas');
    if (!mmCanvas) return;
    const mctx = mmCanvas.getContext('2d');
    const mw = mmCanvas.width;
    const mh = mmCanvas.height;

    mctx.clearRect(0, 0, mw, mh);

    if (mapBgLoaded) {
      mctx.drawImage(mapBgImage, 0, 0, mw, mh);
    } else {
      mctx.fillStyle = '#1f291a';
      mctx.fillRect(0, 0, mw, mh);
    }

    // Subtle dark overlay for better dot contrast
    mctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    mctx.fillRect(0, 0, mw, mh);

    const sx = mw / W;
    const sy = mh / H;

    // Gates status
    for (const g of state.gates) {
      mctx.fillStyle = g.hp > 0 ? '#f59e0b' : '#ef4444';
      mctx.fillRect(
        (g.x - g.w / 2) * sx,
        (g.y - g.h / 2) * sy,
        Math.max(3, g.w * sx),
        Math.max(3, g.h * sy)
      );
    }

    // Allied troops (blue dots)
    mctx.fillStyle = '#38bdf8';
    for (const t of state.troops) {
      mctx.beginPath();
      mctx.arc(t.x * sx, t.y * sy, 2.2, 0, Math.PI * 2);
      mctx.fill();
    }

    // Enemies (red dots, boss gold-red)
    for (const e of state.enemies) {
      mctx.fillStyle = e.isBoss ? '#facc15' : '#ef4444';
      mctx.beginPath();
      mctx.arc(e.x * sx, e.y * sy, e.isBoss ? 4.2 : 2.3, 0, Math.PI * 2);
      mctx.fill();
    }

    // Player (bright white/cyan dot)
    mctx.fillStyle = '#ffffff';
    mctx.strokeStyle = '#0ea5e9';
    mctx.lineWidth = 1.5;
    mctx.beginPath();
    mctx.arc(state.player.x * sx, state.player.y * sy, 3.6, 0, Math.PI * 2);
    mctx.fill();
    mctx.stroke();

    // Camera viewport frame
    mctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    mctx.lineWidth = 1;
    mctx.strokeRect(camera.x * sx, camera.y * sy, VIEW_W * sx, VIEW_H * sy);
  }

  // Main Animation Loop
  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000) * devConfig.speedMult;
    lastTime = now;

    updateGame(dt);
    drawGame();
    drawMinimap();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
