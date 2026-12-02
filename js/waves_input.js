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
    equippedArmor: state.equippedArmor,
    everBoughtArmor: state.everBoughtArmor,
    everReplacedLeather: state.everReplacedLeather,
    everBoughtCrossbow: state.everBoughtCrossbow,
    moldyArmorUnlocked: state.moldyArmorUnlocked,
    declinedBlessings: state.declinedBlessings,
    blessings: state.blessings,
    blessingMilestonesDone: state.blessingMilestonesDone,
    madnessUltIndex: state.madnessUltIndex,
    stats: state.stats,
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
  if (state.wave % 10 === 0) {
    playSfx('boss_wave');
  } else {
    playSfx('wave_roar');
  }
  startBattleMusic();

  showWaveBanner(`VLNA ${state.wave} / 50`, getWaveSubtitle(state.wave));
  if (typeof checkWaveMilestonesAndBuffs === 'function') {
    checkWaveMilestonesAndBuffs();
  }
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

  if (spec.type === 'warlord_boss') {
    playSfx('boss_spawn');
  } else if (spec.type === 'ogre') {
    playSfx('ogre_spawn');
  }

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
    angle: 0,
    statuses: {},
    animTime: Math.random() * 10,
    walkPhase: Math.random() * Math.PI * 2,
    isMoving: false,
    attackAnimTimer: 0,
    attackAnimDur: 0.28,
    attackSwingDir: Math.random() < 0.5 ? 1 : -1,
    recoilTimer: 0,
    hitAnimTimer: 0,
    stepDustCd: 0.15 + Math.random() * 0.25
  });
}

// --------------------------------------------------------------------------
// INPUT HANDLING
// --------------------------------------------------------------------------
const keys = {};
const mouse = { x: VIEW_W / 2, y: VIEW_H / 2, worldX: W / 2, worldY: H / 2, down: false };

function clearAllInputs() {
  mouse.down = false;
  if (state && state.player) state.player.isBlocking = false;
  for (const k in keys) {
    keys[k] = false;
  }
}

function getMouseWorldX() {
  return mouse.x + camera.x;
}

function getMouseWorldY() {
  return mouse.y + camera.y;
}

window.addEventListener('blur', clearAllInputs);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) clearAllInputs();
});
window.addEventListener('dragstart', (e) => {
  if (!e.target || e.target.tagName !== 'INPUT') {
    e.preventDefault();
  }
  clearAllInputs();
});
window.addEventListener('selectstart', (e) => {
  if (!e.target || e.target.tagName !== 'INPUT') {
    e.preventDefault();
  }
});
canvas.addEventListener('contextmenu', (e) => {
  e.preventDefault();
});

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  keys[k] = true;
  if (e.code === 'KeyW') keys['w'] = true;
  if (e.code === 'KeyA') keys['a'] = true;
  if (e.code === 'KeyS') keys['s'] = true;
  if (e.code === 'KeyD') keys['d'] = true;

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
  } else if (k === 'k') {
    if (typeof toggleSkillTreeModal === 'function') toggleSkillTreeModal();
  } else if (k === 'r') {
    useUltimateRoar();
  } else if (e.key === 'Shift') {
    e.preventDefault();
    usePlayerDash();
  } else if (e.code === 'Space' || e.key === 'Escape') {
    e.preventDefault();
    const stModal = document.getElementById('skill-tree-modal');
    if (stModal && !stModal.classList.contains('hidden')) {
      if (typeof toggleSkillTreeModal === 'function') toggleSkillTreeModal(false);
      return;
    }
    const bModal = document.getElementById('blessing-modal');
    if (bModal && !bModal.classList.contains('hidden')) {
      if (typeof devBlessingSandboxMode !== 'undefined' && devBlessingSandboxMode) {
        closeBlessingModal();
      }
      return;
    }
    toggleShopModal();
  }
});

window.addEventListener('keyup', (e) => {
  keys[e.key.toLowerCase()] = false;
  if (e.code === 'KeyW') keys['w'] = false;
  if (e.code === 'KeyA') keys['a'] = false;
  if (e.code === 'KeyS') keys['s'] = false;
  if (e.code === 'KeyD') keys['d'] = false;
});

window.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  mouse.x = ((e.clientX - rect.left) / rect.width) * VIEW_W;
  mouse.y = ((e.clientY - rect.top) / rect.height) * VIEW_H;
  // Failsafe: if left button is not physically held, never stay stuck firing
  if (mouse.down && (e.buttons & 1) === 0) {
    mouse.down = false;
  }
});

canvas.addEventListener('mousedown', (e) => {
  if (e.button === 0) {
    e.preventDefault();
    mouse.down = true;
    ensureAudio();
  } else if (e.button === 2) {
    e.preventDefault();
    ensureAudio();
    if (typeof executeRightClickAbility === 'function') {
      executeRightClickAbility();
    }
  }
});

window.addEventListener('mouseup', (e) => {
  if (e.button === 0) mouse.down = false;
  if (e.button === 2 && state && state.player) state.player.isBlocking = false;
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

// Knight's Dodge Lunge / Special Dash on [Shift]
function usePlayerDash() {
  if (typeof executeActiveDash === 'function') {
    executeActiveDash();
    return;
  }
}

// Ultimate Ability on [R] (Dispatches archetype ultimate or default Battle Roar)
const ULT_ROAR_RANGE = 180; // ~3 meters in front of knight
const ULT_ROAR_ARC = 1.65;  // ~95 degree frontal cone
const ULT_ROAR_DMG = 90;

function useUltimateRoar() {
  if (typeof executeActiveUltimate === 'function') {
    executeActiveUltimate();
    return;
  }
}
