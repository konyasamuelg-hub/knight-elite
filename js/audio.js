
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

const SFX_FILES = {
  wave_roar: ['sfx/orc_cry_1.mp3', 'sfx/orc_cry_2.mp3', 'sfx/orc_cry_3.mp3'],
  boss_wave: ['sfx/warlord_roar.mp3'],
  boss_spawn: ['sfx/boss_spawn.mp3'],
  boss_slam: ['sfx/boss_slam.mp3'],
  ogre_spawn: ['sfx/ogre_roar.mp3'],
  boss_death: ['sfx/monster_death.mp3']
};

const sfxClipCache = {};
const sfxClipLastPlayed = {};

// Preload MP3 clips cleanly
Object.values(SFX_FILES).flat().forEach((src) => {
  if (!sfxClipCache[src]) {
    const a = new Audio(src);
    a.preload = 'auto';
    sfxClipCache[src] = a;
  }
});

function playAudioClip(type, minGapMs = 120) {
  if (!soundEnabled || audioSettings.main <= 0 || audioSettings.effects <= 0) return false;
  const list = SFX_FILES[type];
  if (!list || list.length === 0) return false;

  const tNow = performance.now();
  if (tNow - (sfxClipLastPlayed[type] || 0) < minGapMs) return true;
  sfxClipLastPlayed[type] = tNow;

  const src = list[Math.floor(Math.random() * list.length)];
  const vol = Math.max(0, Math.min(1, audioSettings.main * audioSettings.effects));
  try {
    const base = sfxClipCache[src];
    const clip = base ? base.cloneNode() : new Audio(src);
    clip.volume = vol;
    const p = clip.play();
    if (p && typeof p.catch === 'function') p.catch(() => {});
    return true;
  } catch (e) {
    return false;
  }
}

let lastHitSfxAt = 0;

function playSfx(type) {
  if (!soundEnabled || audioSettings.main <= 0 || audioSettings.effects <= 0) return;

  if (SFX_FILES[type]) {
    const gap = type === 'ogre_spawn' ? 3500 : (type === 'boss_slam' ? 400 : 120);
    playAudioClip(type, gap);
    if (type !== 'boss_slam') return; // Layer synth thud with boss_slam bellow!
  }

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
    } else if (type === 'slam' || type === 'boss_slam') {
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