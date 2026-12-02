// --------------------------------------------------------------------------
// BRANCHING SKILL TREE ENGINE (4 Columns x 3 Phases + 3 Hybrid Bridges)
// Mirrors data/skill_tree.json cleanly for seamless Godot 4 GDScript porting
// --------------------------------------------------------------------------

const SKILL_TREE_BRANCHES = [
  { id: 'combat',  name: 'BOJ',     color: '#f97316', icon: '⚔️' },
  { id: 'agility', name: 'AGILITA', color: '#22c55e', icon: '🏹' },
  { id: 'magic',   name: 'MAGIE',   color: '#a855f7', icon: '🔮' },
  { id: 'build',   name: 'BUILD',   color: '#eab308', icon: '🏰' }
];

const SKILL_TREE_NODES = [
  // PHASE 1 (0/5)
  {
    id: 'combat_base', branch: 'combat', phase: 1, max: 5,
    name: 'Bojový výcvik', icon: '⚔️', img: 'icons/skill_combat_base.jpg',
    desc: '+12 % melee DMG a +10 % síla ultimátky za úroveň.'
  },
  {
    id: 'agility_base', branch: 'agility', phase: 1, max: 5,
    name: 'Výcvik obratnosti', icon: '💨', img: 'icons/skill_agility_base.jpg',
    desc: '-1.2 s cooldown spellu [SHIFT] a +5 % rychlost pohybu za úroveň.'
  },
  {
    id: 'magic_base', branch: 'magic', phase: 1, max: 5,
    name: 'Výcvik magie', icon: '✨', img: 'icons/skill_magic_base.jpg',
    desc: 'Odemyká kouzlo na [RMB]. +18 % DMG kouzel, +20 % regen many a -8 % CD spellů.'
  },
  {
    id: 'build_base', branch: 'build', phase: 1, max: 5,
    name: 'Výcvik stavění', icon: '🔨', img: 'icons/skill_build_base.jpg',
    desc: '+14 % HP bran, +25 % opravy [F] a +12 % zlata. Na 5/5 odemkne Kamenné brány a Rytíře.'
  },

  // HYBRID BRIDGES (0/3)
  {
    id: 'hybrid_power_dash', branch: 'hybrid', between: ['combat', 'agility'], phase: 1.5, max: 3,
    reqAll: { combat_base: 3, agility_base: 3 },
    name: 'Power Dash', icon: '💥', img: 'icons/power_dash.jpg',
    desc: 'HYBRID (Boj 3 + Agilita 3): [SHIFT] prorazí nepřátele za 25/40/60 % DMG a odhodí je (+bleed u dýk / +stun u 2H). Odemkne Drtiče a Akrobata.'
  },
  {
    id: 'hybrid_druid', branch: 'hybrid', between: ['agility', 'magic'], phase: 1.5, max: 3,
    reqAll: { agility_base: 3, magic_base: 3 },
    name: 'Přírodní pouto', icon: '🐺', img: 'icons/skill_hybrid_druid.jpg',
    desc: 'HYBRID (Agilita 3 + Magie 3): [SHIFT] zanechá kořeny (slow + jed); střely/kouzla mají 12/22/32 % šanci vyvolat vlka. Odemkne Mistra kuše a Arcimága.'
  },
  {
    id: 'hybrid_runic_fort', branch: 'hybrid', between: ['magic', 'build'], phase: 1.5, max: 3,
    reqAll: { magic_base: 3, build_base: 3 },
    name: 'Runové opevnění', icon: '💠', img: 'icons/skill_hybrid_runic_fort.jpg',
    desc: 'HYBRID (Magie 3 + Build 3): Kouzlo u brány ji magicky nabije (20/38/60 DPS); pasti +25/50/75 % magic DMG a odemkne Runové miny. Odemkne Runového kováře a Architekta.'
  },

  // PHASE 2 (0/3, EXCLUSIVE Choice A vs B per column!)
  {
    id: 'combat_fencer', branch: 'combat', phase: 2, slot: 'A', exclusiveWith: 'combat_crusher', max: 3,
    reqAny: [{ combat_base: 5 }],
    name: 'Šermíř', icon: '🤺',
    desc: 'VOLBA A (1H / Dýky): +12 % rychlost útoku, +8 % Crit a krvácení při zásahu za úroveň.'
  },
  {
    id: 'combat_crusher', branch: 'combat', phase: 2, slot: 'B', exclusiveWith: 'combat_fencer', max: 3,
    reqAny: [{ combat_base: 5 }, { hybrid_power_dash: 1 }],
    name: 'Drtič', icon: '🪓',
    desc: 'VOLBA B (2H zbraně): +20 % šířka seku (Cleave), +30 % odhození a 12/22/32 % šance na Stun.'
  },
  {
    id: 'agility_acrobat', branch: 'agility', phase: 2, slot: 'A', exclusiveWith: 'agility_marksman', max: 3,
    reqAny: [{ agility_base: 5 }, { hybrid_power_dash: 1 }],
    name: 'Akrobat', icon: '🤸',
    desc: 'VOLBA A: Plná nezranitelnost při [SHIFT] a po dokončení +20/35/50 % rychlost pohybu i útoku na 3 s.'
  },
  {
    id: 'agility_marksman', branch: 'agility', phase: 2, slot: 'B', exclusiveWith: 'agility_acrobat', max: 3,
    reqAny: [{ agility_base: 5 }, { hybrid_druid: 1 }],
    name: 'Mistr kuše', icon: '🎯',
    desc: 'VOLBA B: +15 % rychlost střelby, +15 % ranged DMG a +1 průraz šipek (od 2. úrovně).'
  },
  {
    id: 'magic_archmage', branch: 'magic', phase: 2, slot: 'A', exclusiveWith: 'magic_runesmith', max: 3,
    reqAny: [{ magic_base: 5 }, { hybrid_druid: 1 }],
    name: 'Arcimág', icon: '🔥',
    desc: 'VOLBA A: +25 % plošný dosah (AoE) kouzel za úroveň a přidává popálení (Burn) i zpomalení (Slow).'
  },
  {
    id: 'magic_runesmith', branch: 'magic', phase: 2, slot: 'B', exclusiveWith: 'magic_archmage', max: 3,
    reqAny: [{ magic_base: 5 }, { hybrid_runic_fort: 1 }],
    name: 'Runový kovář', icon: '⚡',
    desc: 'VOLBA B: Přidává +15/30/45 % bonusového magic DMG do útoků zbraní a obnovuje 8/14/20 many za zásah.'
  },
  {
    id: 'build_architect', branch: 'build', phase: 2, slot: 'A', exclusiveWith: 'build_shieldwall', max: 3,
    reqAny: [{ build_base: 5 }, { hybrid_runic_fort: 1 }],
    name: 'Architekt', icon: '⚙️',
    desc: 'VOLBA A: +25 % DMG pastí, -10/18/25 % cena staveb/vojska, +18 % síla posádky. Odemkne Pily, Ocelové brány a Arcimágy.'
  },
  {
    id: 'build_shieldwall', branch: 'build', phase: 2, slot: 'B', exclusiveWith: 'build_architect', max: 3,
    reqAny: [{ build_base: 5 }],
    name: 'Štítová hradba', icon: '🛡️',
    desc: 'VOLBA B: +10/18/25 % blokování, odemkne Shield Bash na [RMB], Ocelové brány (odraz DMG) a jednotku Štítonoš.'
  },

  // PHASE 3 (0/1, CAPSTONE ULTIMATE PERKS)
  {
    id: 'combat_fury', branch: 'combat', phase: 3, max: 1,
    reqAny: [{ combat_fencer: 3 }, { combat_crusher: 3 }],
    name: 'Válečný běs', icon: '🔥',
    desc: 'FINÁLNÍ PERK: Aktivace [R] spustí na 10 s Běs (+45 % attack speed, +25 % Crit a každé zabití léčí 8 % Max HP).'
  },
  {
    id: 'agility_shadow_hunter', branch: 'agility', phase: 3, max: 1,
    reqAny: [{ agility_acrobat: 3 }, { agility_marksman: 3 }],
    name: 'Stínový lovec', icon: '🦅',
    desc: 'FINÁLNÍ PERK: Použití [SHIFT] okamžitě nabije zbraň a příští útok nebo výstřel udělí +150 % bonusového poškození!'
  },
  {
    id: 'magic_cataclysm', branch: 'magic', phase: 3, max: 1,
    reqAny: [{ magic_archmage: 3 }, { magic_runesmith: 3 }],
    name: 'Kataklyzma', icon: '🌌',
    desc: 'FINÁLNÍ PERK: Každé 3. seslané kouzlo je zdarma (0 many, 0 CD) a vyvolá tlakovou vlnu kolem hrdiny!'
  },
  {
    id: 'build_citadel', branch: 'build', phase: 3, max: 1,
    reqAny: [{ build_architect: 3 }, { build_shieldwall: 3 }],
    name: 'Královská citadela', icon: '👑',
    desc: 'FINÁLNÍ PERK: Odemkne Runové brány (Tier 5), brány se samy regenerují (+12 HP/s) a v tvé blízkosti při opravě/štítu berou o 55 % méně DMG!'
  }
];

function createEmptySkillTree() {
  const map = {};
  for (const n of SKILL_TREE_NODES) map[n.id] = 0;
  return map;
}

function getSkillRank(nodeId) {
  if (!state || !state.skills) return 0;
  return state.skills[nodeId] || 0;
}

function getTotalSkillPointsSpent() {
  if (!state || !state.skills) return 0;
  let total = 0;
  for (const n of SKILL_TREE_NODES) total += (state.skills[n.id] || 0);
  return total;
}

function getSkillNodeById(nodeId) {
  return SKILL_TREE_NODES.find(n => n.id === nodeId) || null;
}

function isSkillNodeLockedByExclusive(node) {
  if (!node || !node.exclusiveWith) return false;
  return getSkillRank(node.exclusiveWith) > 0;
}

function isSkillNodeUnlocked(node) {
  if (!node || !state) return false;
  if (isSkillNodeLockedByExclusive(node)) return false;

  if (node.reqAll) {
    for (const [reqId, reqLvl] of Object.entries(node.reqAll)) {
      if (getSkillRank(reqId) < reqLvl) return false;
    }
    return true;
  }

  if (node.reqAny && node.reqAny.length > 0) {
    for (const group of node.reqAny) {
      let ok = true;
      for (const [reqId, reqLvl] of Object.entries(group)) {
        if (getSkillRank(reqId) < reqLvl) { ok = false; break; }
      }
      if (ok) return true;
    }
    return false;
  }

  return true;
}

function canUpgradeSkillNode(nodeId) {
  const node = getSkillNodeById(nodeId);
  if (!node || !state) return false;
  if (state.skillPoints <= 0) return false;
  if (getSkillRank(nodeId) >= node.max) return false;
  return isSkillNodeUnlocked(node);
}

function upgradeSkillNode(nodeId) {
  if (!canUpgradeSkillNode(nodeId)) return false;
  state.skillPoints--;
  state.skills[nodeId] = (state.skills[nodeId] || 0) + 1;
  recalcStats();
  playSfx('levelup');
  updateHud();
  return true;
}

function getRespecCost() {
  const spent = getTotalSkillPointsSpent();
  if (spent <= 0) return 0;
  return 150 + spent * 45;
}

function respecSkillTree() {
  const spent = getTotalSkillPointsSpent();
  const cost = getRespecCost();
  if (spent <= 0 || state.gold < cost) return false;
  state.gold -= cost;
  state.skillPoints += spent;
  state.skills = createEmptySkillTree();
  recalcStats();
  playSfx('levelup');
  addFloatingText(state.player.x, state.player.y - 36, `🔄 RESPEC! (+${spent} ⭐)`, '#38bdf8');
  updateHud();
  return true;
}

// --------------------------------------------------------------------------
// DYNAMIC HERO TITLE (Classless identity based on invested branches)
// --------------------------------------------------------------------------
function getBranchPoints() {
  const pts = { combat: 0, agility: 0, magic: 0, build: 0 };
  if (!state || !state.skills) return pts;
  for (const n of SKILL_TREE_NODES) {
    const r = state.skills[n.id] || 0;
    if (r <= 0) continue;
    if (n.branch === 'hybrid' && n.between) {
      pts[n.between[0]] += r * 0.6;
      pts[n.between[1]] += r * 0.6;
    } else if (pts[n.branch] !== undefined) {
      pts[n.branch] += r;
    }
  }
  return pts;
}

function getDynamicHeroTitle() {
  const spent = getTotalSkillPointsSpent();
  if (spent <= 0) return 'Dobrodruh';

  // Capstone titles take top billing if solo-focused
  const pts = getBranchPoints();
  const sorted = Object.entries(pts).sort((a, b) => b[1] - a[1]);
  const [topBranch, topVal] = sorted[0];
  const [secBranch, secVal] = sorted[1];

  const isHybrid = secVal >= 3 && secVal >= topVal * 0.55;
  if (isHybrid) {
    const pair = [topBranch, secBranch].sort().join('+');
    const hybridTitles = {
      'agility+combat': 'Válečný akrobat',
      'agility+magic':  'Druid',
      'build+magic':    'Runový Paladin',
      'build+combat':   'Paladin Strážce',
      'combat+magic':   'Čarodějný rytíř',
      'agility+build':  'Hraničář pevnosti'
    };
    return hybridTitles[pair] || 'Mistr hybrid';
  }

  // Pure specialization titles
  if (getSkillRank('combat_fury') > 0) return 'Berserker Válečník';
  if (getSkillRank('agility_shadow_hunter') > 0) return 'Stínový lovec';
  if (getSkillRank('magic_cataclysm') > 0) return 'Pán Kataklyzmatu';
  if (getSkillRank('build_citadel') > 0) return 'Velitel Citadely';

  if (getSkillRank('combat_fencer') > 0) return 'Šermíř';
  if (getSkillRank('combat_crusher') > 0) return 'Drtič';
  if (getSkillRank('agility_acrobat') > 0) return 'Akrobat';
  if (getSkillRank('agility_marksman') > 0) return 'Ostrostřelec';
  if (getSkillRank('magic_archmage') > 0) return 'Arcimág';
  if (getSkillRank('magic_runesmith') > 0) return 'Runový kovář';
  if (getSkillRank('build_architect') > 0) return 'Královský architekt';
  if (getSkillRank('build_shieldwall') > 0) return 'Štítový strážce';

  const baseTitles = {
    combat:  'Válečník',
    agility: 'Lovec',
    magic:   'Mág',
    build:   'Stavitel'
  };
  return baseTitles[topBranch] || 'Rytíř';
}

// --------------------------------------------------------------------------
// LOADOUT & PROGRESSION GATING HELPERS
// --------------------------------------------------------------------------
function isShieldActiveInLoadout() {
  if (!state || !state.ownedArmor.includes('shield_battle')) return false;
  const mw = getMeleeWeapon();
  // Shield only pairs with 1H weapons (not 2H weapons or Dual Daggers)
  return mw && mw.handType === '1h';
}

function getLoadoutLabel() {
  if (!state) return '1H + Střelná';
  const mw = getMeleeWeapon();
  if (mw.handType === '2h') return '2H + Střelná';
  if (mw.handType === 'dagger') return 'Dýky + Střelná';
  return isShieldActiveInLoadout() ? '1H + Štít + Střelná' : '1H + Střelná';
}

function getFortUnlockState() {
  if (!state) return { unlockedAll: false };
  const unlockedAll = !!state.devUnlockedAll;
  const bBase = getSkillRank('build_base');
  const arch = getSkillRank('build_architect');
  const shield = getSkillRank('build_shieldwall');
  const citadel = getSkillRank('build_citadel');
  const runic = getSkillRank('hybrid_runic_fort');
  return {
    unlockedAll,
    stoneGates: unlockedAll || bBase >= 5,
    steelGates: unlockedAll || arch >= 1 || shield >= 1,
    runicGates: unlockedAll || citadel >= 1,
    spikes2: unlockedAll || bBase >= 5,
    spikes3: unlockedAll || arch >= 1,
    saws: unlockedAll || arch >= 1,
    runicMines: unlockedAll || runic >= 1,
    banners: unlockedAll || bBase >= 5,
    knightTroop: unlockedAll || bBase >= 5,
    wizardTroop: unlockedAll || arch >= 1,
    shieldbearerTroop: unlockedAll || shield >= 1
  };
}

function getSkillTreeMultipliers() {
  const m = {
    meleeDmgMult: 1,
    meleeSpeedMult: 1,
    meleeArcBonus: 0,
    meleeKnockbackMult: 1,
    meleeCritBonus: 0,
    fencerBleedLvl: 0,
    crusherStunChance: 0,
    rangedDmgMult: 1,
    rangedSpeedMult: 1,
    rangedPierceBonus: 0,
    moveSpeedMult: 1,
    dashCdReduction: 0,
    spellDmgMult: 1,
    spellCdMult: 1,
    spellAoeMult: 1,
    manaRegenMult: 1,
    runesmithMagicPct: 0,
    runesmithManaOnHit: 0,
    gateHpMult: 1,
    repairRateMult: 1,
    goldMult: 1,
    trapDmgMult: 1,
    trapMagicBonus: 0,
    fortDiscount: 1,
    troopPowerMult: 1,
    blockDrBonus: 0,
    blockStaminaMult: 1,
    ultPowerMult: 1
  };
  if (!state || !state.skills) return m;

  const mw = getMeleeWeapon();
  const isFast = mw && (mw.handType === '1h' || mw.handType === 'dagger');
  const isHeavy = mw && mw.handType === '2h';

  const cBase = getSkillRank('combat_base');
  const aBase = getSkillRank('agility_base');
  const mBase = getSkillRank('magic_base');
  const bBase = getSkillRank('build_base');

  m.meleeDmgMult *= (1 + cBase * 0.12);
  m.ultPowerMult *= (1 + cBase * 0.10);

  m.dashCdReduction += aBase * 1.2;
  m.moveSpeedMult *= (1 + aBase * 0.05);

  m.spellDmgMult *= (1 + mBase * 0.18);
  m.manaRegenMult *= (1 + mBase * 0.20);
  m.spellCdMult *= Math.max(0.55, 1 - mBase * 0.08);

  m.gateHpMult *= (1 + bBase * 0.14);
  m.repairRateMult *= (1 + bBase * 0.25);
  m.goldMult *= (1 + bBase * 0.12);

  // Phase 2 Specializations
  const fencer = getSkillRank('combat_fencer');
  if (fencer > 0 && isFast) {
    m.meleeSpeedMult *= (1 + fencer * 0.12);
    m.meleeCritBonus += fencer * 0.08;
    m.fencerBleedLvl = fencer;
  }

  const crusher = getSkillRank('combat_crusher');
  if (crusher > 0 && isHeavy) {
    m.meleeArcBonus += crusher * 0.20;
    m.meleeKnockbackMult *= (1 + crusher * 0.30);
    m.crusherStunChance = [0, 0.12, 0.22, 0.32][crusher] || 0.32;
  }

  const marksman = getSkillRank('agility_marksman');
  if (marksman > 0) {
    m.rangedSpeedMult *= (1 + marksman * 0.15);
    m.rangedDmgMult *= (1 + marksman * 0.15);
    if (marksman >= 2) m.rangedPierceBonus += (marksman >= 3 ? 2 : 1);
  }

  const archmage = getSkillRank('magic_archmage');
  if (archmage > 0) {
    m.spellAoeMult *= (1 + archmage * 0.25);
  }

  const runesmith = getSkillRank('magic_runesmith');
  if (runesmith > 0) {
    m.runesmithMagicPct = runesmith * 0.15;
    m.runesmithManaOnHit = [0, 8, 14, 20][runesmith] || 20;
  }

  const architect = getSkillRank('build_architect');
  if (architect > 0) {
    m.trapDmgMult *= (1 + architect * 0.25);
    m.fortDiscount = [1, 0.90, 0.82, 0.75][architect] || 0.75;
    m.troopPowerMult *= (1 + architect * 0.18);
  }

  const shieldwall = getSkillRank('build_shieldwall');
  if (shieldwall > 0) {
    m.blockDrBonus = [0, 0.10, 0.18, 0.25][shieldwall] || 0.25;
    m.blockStaminaMult = Math.max(0.4, 1 - shieldwall * 0.20);
  }

  const runicFort = getSkillRank('hybrid_runic_fort');
  if (runicFort > 0) {
    m.trapMagicBonus = runicFort * 0.25;
  }

  // Active Temporary Skill Tree Buffs
  if (state.player) {
    if (state.player.postDashBuffTimer > 0) {
      const acrobat = getSkillRank('agility_acrobat');
      const bonus = [0, 0.20, 0.35, 0.50][acrobat] || 0.20;
      m.moveSpeedMult *= (1 + bonus);
      m.meleeSpeedMult *= (1 + bonus);
      m.rangedSpeedMult *= (1 + bonus);
    }
    if (state.player.battleFrenzyTimer > 0) {
      m.meleeSpeedMult *= 1.45;
      m.rangedSpeedMult *= 1.45;
      m.meleeCritBonus += 0.25;
    }
  }

  return m;
}

// --------------------------------------------------------------------------
// RIGHT-CLICK [RMB] SECONDARY ABILITY (Shield Bash / Arcane Spell / Heavy Strike)
// --------------------------------------------------------------------------
function getActiveRmbInfo() {
  if (!state) return { id: 'heavy', name: 'Úder', icon: '💥', desc: 'Sekundární akce [RMB]' };
  const hasMagic = getSkillRank('magic_base') > 0 || state.equippedMelee === 'staff_madness';
  const hasShield = isShieldActiveInLoadout();

  if (hasShield && getSkillRank('build_shieldwall') > 0) {
    return {
      id: 'shield_bash',
      name: 'Štít',
      icon: '🛡️',
      desc: 'Štítová hradba [RMB]: Drž pro blok (snižuje DMG), kliknutí spustí Shield Bash (Stun + odhození)!'
    };
  }
  if (hasMagic) {
    return {
      id: 'arcane_blast',
      name: 'Kouzlo',
      icon: '🔮',
      desc: 'Magický výboj [RMB] (25 Many): Plošná magická exploze u kurzoru (škáluje s Magií & Arcimágem).'
    };
  }
  if (hasShield) {
    return {
      id: 'shield_block',
      name: 'Blok',
      icon: '🛡️',
      desc: 'Blokování štítem [RMB]: Drž pravé tlačítko pro krytí štítem (spotřebovává výdrž).'
    };
  }
  return {
    id: 'heavy_cleave',
    name: 'Těžký',
    icon: '⚔️',
    desc: 'Těžký úder [RMB] (35 Výdrže): Silný 165 % útok s odhozením!'
  };
}

function triggerCataclysmCheck() {
  if (getSkillRank('magic_cataclysm') <= 0) return false;
  const p = state.player;
  p.spellCastCount = (p.spellCastCount || 0) + 1;
  if (p.spellCastCount >= 3) {
    p.spellCastCount = 0;
    const stm = getSkillTreeMultipliers();
    const waveDmg = Math.round(95 * stm.spellDmgMult * getBlessingStatMultipliers().dmgMult);
    const radius = Math.round(195 * stm.spellAoeMult);
    state.groundZones.push({
      type: 'lord_fire_ring',
      x: p.x,
      y: p.y,
      r: 22,
      maxR: radius,
      delay: 0,
      life: 0.48,
      maxLife: 0.48,
      dmg: waveDmg,
      burnDps: Math.round(waveDmg * 0.25),
      hitIds: new Set()
    });
    playSfx('roar');
    addFloatingText(p.x, p.y - 44, '🌌 KATAKLYZMA! (ZDARMA + VLNA)', '#c084fc');
    spawnParticles(p.x, p.y, '#c084fc', 24);
    return true;
  }
  return false;
}

function tryChargeNearbyGateRunes() {
  const rLvl = getSkillRank('hybrid_runic_fort');
  if (rLvl <= 0 || !state) return;
  const p = state.player;
  for (const g of state.gates) {
    if (g.hp > 0 && getDistanceToGateBox(p.x, p.y, g) <= 210) {
      g.runicTimer = 8.0;
      g.runicDps = [0, 20, 38, 60][rLvl] || 60;
      addFloatingText(g.x, g.y - 26, '💠 RUNOVÁ BRÁNA NABITA!', '#a855f7');
      spawnParticles(g.x, g.y, '#a855f7', 12);
    }
  }
}

function summonDruidWolf(x, y) {
  if (!state) return;
  const wolves = state.troops.filter(t => t.isWolf);
  if (wolves.length >= 3) return;
  const maxHp = 130 + state.level * 12;
  state.troops.push({
    type: 'wolf',
    name: 'Přírodní vlk',
    isWolf: true,
    lifeTimer: 16.0,
    x: x,
    y: y,
    r: 11,
    hp: maxHp,
    maxHp: maxHp,
    dmg: 26 + state.level * 4,
    range: 34,
    cd: 0.42,
    attackCd: 0,
    speed: 175,
    ranged: false,
    splash: 0,
    color: '#4ade80',
    gateId: 0,
    angle: 0
  });
  addFloatingText(x, y - 24, '🐺 PŘÍRODNÍ VLK!', '#4ade80');
  spawnParticles(x, y, '#4ade80', 12);
}

function executeRightClickAbility() {
  if (!state || !state.running || state.paused) return;
  const p = state.player;
  if (p.bloodPoolTimer > 0) return;

  const info = getActiveRmbInfo();
  const stm = getSkillTreeMultipliers();
  const combos = getActiveCombos();

  if (info.id === 'shield_block') {
    p.isBlocking = true;
    return;
  }

  if (info.id === 'shield_bash') {
    p.isBlocking = true;
    if ((p.rmbCd || 0) > 0) return;
    const cost = Math.round(22 * stm.blockStaminaMult);
    if ((p.stamina || 0) < cost) return;
    p.stamina -= cost;
    p.rmbCd = 2.6 * stm.spellCdMult;
    p.angle = Math.atan2(getMouseWorldY() - p.y, getMouseWorldX() - p.x);

    const dmg = Math.round(getPlayerBaseDamage() * 0.95);
    playSfx('slam');
    addFloatingText(p.x, p.y - 32, '🛡️ SHIELD BASH! (STUN)', '#fbbf24');
    spawnParticles(p.x + Math.cos(p.angle) * 26, p.y + Math.sin(p.angle) * 26, '#fbbf24', 14);

    for (const e of state.enemies) {
      if (e.hp <= 0) continue;
      const d = Math.hypot(e.x - p.x, e.y - p.y);
      if (d <= 88 + e.r) {
        let diff = Math.atan2(e.y - p.y, e.x - p.x) - p.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        if (Math.abs(diff) <= 1.1 || d <= p.r + e.r + 12) {
          damageEnemy(e, dmg, Math.cos(p.angle) * 48, Math.sin(p.angle) * 48, { color: '#fbbf24' });
          applyEnemyStatus(e, 'stun', 2.0);
          resolveWallCollisions(e, true);
        }
      }
    }
    return;
  }

  if (info.id === 'arcane_blast') {
    if ((p.rmbCd || 0) > 0) return;
    const freeCast = getSkillRank('magic_cataclysm') > 0 && ((p.spellCastCount || 0) >= 2);
    const manaCost = freeCast ? 0 : 25;
    if ((p.mana || 0) < manaCost) {
      addFloatingText(p.x, p.y - 26, 'Nedostatek many!', '#a855f7');
      return;
    }
    p.mana -= manaCost;
    const wasCataclysm = triggerCataclysmCheck();
    p.rmbCd = wasCataclysm ? 0.15 : (1.35 * stm.spellCdMult);
    tryChargeNearbyGateRunes();

    const tx = getMouseWorldX();
    const ty = getMouseWorldY();
    const radius = Math.round(88 * stm.spellAoeMult);
    const dmg = Math.round(58 * stm.spellDmgMult * getBlessingStatMultipliers().dmgMult);
    const archLvl = getSkillRank('magic_archmage');

    playSfx('shoot');
    spawnParticles(tx, ty, '#c084fc', 18);
    state.groundZones.push({
      type: 'arcane_burst',
      x: tx,
      y: ty,
      r: radius,
      life: 0.32,
      maxLife: 0.32
    });

    for (const e of state.enemies) {
      if (e.hp <= 0) continue;
      if (Math.hypot(e.x - tx, e.y - ty) <= radius + e.r) {
        damageEnemy(e, dmg, 0, 0, { color: '#c084fc', isSpell: true });
        if (archLvl > 0 && e.hp > 0) {
          applyEnemyStatus(e, 'burn', 3.5, Math.round(dmg * 0.25));
          applyEnemyStatus(e, 'slow', 3.0, 0.25);
        } else if (combos.frostTouch && e.hp > 0) {
          applyEnemyStatus(e, 'slow', 2.5, 0.20);
        }
      }
    }

    // Druid wolf proc on spell cast
    const dLvl = getSkillRank('hybrid_druid');
    if (dLvl > 0 && Math.random() < ([0, 0.12, 0.22, 0.32][dLvl] || 0.32)) {
      summonDruidWolf(p.x, p.y);
    }
    return;
  }

  // Default Heavy Cleave on [RMB] (costs 35 Stamina)
  if ((p.rmbCd || 0) > 0) return;
  if ((p.stamina || 0) < 35) {
    addFloatingText(p.x, p.y - 26, 'Nedostatek výdrže!', '#94a3b8');
    return;
  }
  p.stamina -= 35;
  p.rmbCd = 1.8 * stm.spellCdMult;
  p.angle = Math.atan2(getMouseWorldY() - p.y, getMouseWorldX() - p.x);
  p.swingDuration = 0.22;
  p.swingTimer = 0.22;
  p.swingCombo = (p.swingCombo || 1) * -1;
  p.swingDir = p.angle;
  playSfx('swing');

  const mw = getMeleeWeapon();
  const dmg = Math.round(getPlayerBaseDamage() * 1.65);
  const range = (mw.range || 58) + 18;
  addFloatingText(p.x, p.y - 30, '💥 TĚŽKÝ ÚDER!', '#fb923c');

  for (const e of state.enemies) {
    if (e.hp <= 0) continue;
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d <= range + e.r) {
      let diff = Math.atan2(e.y - p.y, e.x - p.x) - p.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      if (Math.abs(diff) <= 1.25 || d <= p.r + e.r + 10) {
        damageEnemy(e, dmg, Math.cos(p.angle) * 32, Math.sin(p.angle) * 32, { source: 'melee', color: '#fb923c' });
        if (stm.crusherStunChance > 0 && Math.random() < stm.crusherStunChance) {
          applyEnemyStatus(e, 'stun', 1.6);
        }
      }
    }
  }
}
