// --------------------------------------------------------------------------
// BLESSINGS, ARCHETYPE COMBOS, STATUS EFFECTS, SPECIAL DASHES & ULTIMATES
// --------------------------------------------------------------------------

const BLESSING_CARDS = [
  {
    id: 'smelly_feet',
    name: 'Smelly Feet',
    icon: '☣️',
    img: 'icons/smelly_feet.jpg',
    tag: 'ENHANCED • JED',
    theme: 'poison',
    desc: 'Za chůze vytváříš toxický mrak, který zraňuje nepřátele a stackuje Jed (Singed styl). Funguje naplno s Plesnivým armorem!',
    isEligible: () => state.moldyArmorUnlocked || state.equippedArmor === 'armor_leather'
  },
  {
    id: 'frost_touch',
    name: 'Ledový dotek',
    icon: '❄️',
    img: 'icons/frost_touch.jpg',
    tag: 'BLESSING • LED',
    theme: 'frost',
    desc: 'Přidává +20 % zpomalení jakékoliv tvé zbrani, spellu nebo plošnému efektu (funguje i pro Smelly Feet mraky!).',
    isEligible: () => true
  },
  {
    id: 'archer_card',
    name: 'Karta Lučištník (Archer)',
    icon: '🏹',
    img: 'icons/archer_card.jpg',
    tag: 'ARCHETYP • LUK',
    theme: 'archer',
    desc: '+30 % šance na kritický zásah (2× DMG), +22 % rychlost pohybu, Kotoul (nezranitelný Roll) místo Dashe a Ultimátka: Salva 20 šípů (250 % DMG + Slow pole)!',
    isEligible: () => {
      const total = (state.stats.meleeDmg || 0) + (state.stats.rangedDmg || 0);
      return total > 0 && (state.stats.rangedDmg / total) >= 0.8;
    }
  },
  {
    id: 'warrior_mastery',
    name: 'Cesta Válečníka',
    icon: '🪓',
    img: 'icons/warrior_mastery.jpg',
    tag: 'ARCHETYP • WARRIOR',
    theme: 'warrior',
    desc: 'Zůstáváš u Řevu: přidává Silence (4 s) a zvyšuje DMG Řevu na 125. Místo Dashe získáš Power Dash (odhodí nepřátele a dá 15 % base DMG).',
    isEligible: () => {
      const armor = getEquippedArmorObj();
      return !armor || armor.weight !== 'heavy';
    }
  },
  {
    id: 'blood_pact',
    name: 'Krvavý pakt',
    icon: '🩸',
    img: 'icons/blood_pact.jpg',
    tag: 'BLOOD LORD',
    theme: 'blood',
    desc: 'Útoky a schopnosti stojí 2.5 % aktuálního HP, ale léčíš se za 25 % z veškerého uděleného poškození!',
    isEligible: () => getActiveCombos().bloodLord
  },
  {
    id: 'blood_frenzy',
    name: 'Krvavá extáze',
    icon: '🦇',
    img: 'icons/blood_frenzy.jpg',
    tag: 'BLOOD LORD',
    theme: 'blood',
    desc: '+45 % rychlost útoku a +30 % DMG. Každý útok tě stojí 3 HP, ale přidává +15 % lifesteal.',
    isEligible: () => getActiveCombos().bloodLord
  },
  {
    id: 'madness_power',
    name: 'Šílená síla',
    icon: '🔮',
    img: 'icons/madness_power.jpg',
    tag: 'MADNESS • BOHYNĚ',
    theme: 'madness',
    desc: 'BOHYNĚ ŠÍLENSTVÍ: +100 % ke všemu poškození! Daň: -35 % maximálního zdraví.',
    isEligible: () => getActiveCombos().madness
  },
  {
    id: 'madness_haste',
    name: 'Šílený spěch',
    icon: '⚡',
    img: 'icons/madness_haste.jpg',
    tag: 'MADNESS • BOHYNĚ',
    theme: 'madness',
    desc: 'BOHYNĚ ŠÍLENSTVÍ: +80 % rychlost útoku a +30 % rychlost pohybu! Daň: Hradní brány dostávají o +35 % větší poškození.',
    isEligible: () => getActiveCombos().madness
  },
  {
    id: 'madness_greed',
    name: 'Zlaté šílenství',
    icon: '👁️',
    img: 'icons/madness_greed.jpg',
    tag: 'MADNESS • BOHYNĚ',
    theme: 'madness',
    desc: 'BOHYNĚ ŠÍLENSTVÍ: +150 % zlata ze všech zabitých skřetů! Daň: -25 % k obraně hráče.',
    isEligible: () => getActiveCombos().madness
  },
  {
    id: 'blessing_lord',
    name: '👑 Blessing of the Lord',
    icon: '🔥',
    img: 'icons/blessing_lord.jpg',
    tag: 'TAJNÁ • LEGENDÁRNÍ',
    theme: 'lord',
    desc: '+300 % ke všem statům! Každý autoattack vysílá Ohnivou vlnu (20 % base DMG + popálení) a Ultimátka spustí 3 ohnivé vlny všemi směry!',
    isEligible: () => isLordBlessingEligible()
  },
  // General fallback blessings so 3 choices are always available
  {
    id: 'battle_vigor',
    name: 'Požehnání výdrže',
    icon: '🛡️',
    tag: 'BLESSING',
    theme: 'general',
    desc: '+35 % Max HP a +6 HP/s pasivní regenerace zdraví.',
    isEligible: () => true
  },
  {
    id: 'keen_edge',
    name: 'Ostří rytíře',
    icon: '⚔️',
    tag: 'BLESSING',
    theme: 'general',
    desc: '+28 % ke všemu poškození a +15 % šance na kritický zásah.',
    isEligible: () => true
  },
  {
    id: 'swift_wind',
    name: 'Požehnání větru',
    icon: '💨',
    tag: 'BLESSING',
    theme: 'general',
    desc: '+20 % rychlost pohybu a +20 % rychlost útoku.',
    isEligible: () => true
  }
];

const MADNESS_WAVE_BUFFS = [
  { id: 'mad_dmg', name: 'Šílený hněv (+55 % DMG)', dmgMult: 1.55 },
  { id: 'mad_as', name: 'Zběsilost (+45 % Rychlost útoku)', attackSpeedMult: 1.45 },
  { id: 'mad_gold', name: 'Zlatý vír (+80 % Zlata)', goldMult: 1.8 },
  { id: 'mad_def', name: 'Kámen šílenství (+25 % Obrana)', defBonus: 0.25 },
  { id: 'mad_life', name: 'Krvavý trans (+20 % Lifesteal)', lifesteal: 0.20 }
];

const MADNESS_ULTS = [
  { id: 'chaos_meteor', name: 'Meteor', icon: '☄️', img: 'icons/chaos_meteor.jpg', desc: 'Madness Ult: Shodí meteorit na kurzor (320 DMG + Popálení + Odhození).' },
  { id: 'chaos_vortex', name: 'Vír', icon: '🌀', img: 'icons/chaos_vortex.jpg', desc: 'Madness Ult: Stáhne blízké nepřátele do víru, dá Confusion a 210 DMG.' },
  { id: 'time_freeze', name: 'Čas', icon: '⏳', img: 'icons/time_freeze.jpg', desc: 'Madness Ult: Zpomalí všechny skřety o 85 % a dá Silence na 5 s.' }
];

function hasAllTopTierItems() {
  if (!state) return false;
  return (
    state.ownedMelee.includes('royal_halberd') &&
    state.ownedRanged.includes('dragon_cannon') &&
    state.ownedArmor.includes('armor_4')
  );
}

function isLordBlessingEligible() {
  if (!state) return false;
  return hasAllTopTierItems() && state.declinedBlessings >= 2 && state.blessings.length === 0;
}

function getActiveCombos() {
  if (!state) {
    return {
      moldyArmor: false,
      smellyFeet: false,
      holyEnhance: false,
      thornsTank: false,
      frostWeapon: false,
      frostTouch: false,
      rogue: false,
      archer: false,
      blessingLord: false,
      madness: false,
      bloodLord: false,
      warrior: false
    };
  }

  const worn = getEquippedArmorObj();
  const melee = getMeleeWeapon();
  const ranged = getRangedWeapon();

  const moldyArmor = !!state.moldyArmorUnlocked && state.equippedArmor === 'armor_leather';
  const smellyFeet = state.blessings.includes('smelly_feet') && (moldyArmor || state.equippedArmor === 'armor_leather');
  const holyEnhance = state.equippedArmor === 'armor_paladin' && !state.everBoughtCrossbow;
  const thornsTank = state.equippedArmor === 'armor_thorns' && state.ownedArmor.includes('shield_battle');
  const frostWeapon = !!(melee.isFrost || ranged.isFrost);
  const frostTouch = state.blessings.includes('frost_touch');
  const rogue = state.equippedMelee === 'daggers' && !state.equippedArmor;
  const archer = state.blessings.includes('archer_card');
  const blessingLord = state.blessings.includes('blessing_lord');
  const madness = state.equippedMelee === 'staff_madness' || state.ownedMelee.includes('staff_madness');
  const bloodLord = (state.equippedMelee === 'blood_knife' || state.ownedMelee.includes('blood_knife')) && state.equippedArmor === 'armor_blood_coat';

  const hasOverridingUlt = blessingLord || bloodLord || archer || holyEnhance || rogue || madness;
  const isLightOrNoArmor = !worn || worn.weight !== 'heavy';
  const warrior = state.blessings.includes('warrior_mastery') || (isLightOrNoArmor && !hasOverridingUlt);

  return {
    moldyArmor,
    smellyFeet,
    holyEnhance,
    thornsTank,
    frostWeapon,
    frostTouch,
    rogue,
    archer,
    blessingLord,
    madness,
    bloodLord,
    warrior
  };
}

function getBlessingStatMultipliers() {
  const m = {
    hpMult: 1,
    dmgMult: 1,
    attackSpeedMult: 1,
    speedMult: 1,
    critChance: 0,
    defBonus: 0,
    goldMult: 1,
    gateDmgTakenMult: 1,
    lifesteal: 0,
    hpRegenBonus: 0,
    bloodCostPct: 0,
    bloodFlatCost: 0
  };
  if (!state) return m;

  const b = state.blessings || [];
  if (b.includes('archer_card')) {
    m.critChance += 0.30;
    m.speedMult *= 1.22;
  }
  if (b.includes('blood_pact')) {
    m.lifesteal += 0.25;
    m.bloodCostPct += 0.025;
  }
  if (b.includes('blood_frenzy')) {
    m.attackSpeedMult *= 1.45;
    m.dmgMult *= 1.30;
    m.lifesteal += 0.15;
    m.bloodFlatCost += 3;
  }
  if (b.includes('madness_power')) {
    m.dmgMult *= 2.0;
    m.hpMult *= 0.65;
  }
  if (b.includes('madness_haste')) {
    m.attackSpeedMult *= 1.80;
    m.speedMult *= 1.30;
    m.gateDmgTakenMult *= 1.35;
  }
  if (b.includes('madness_greed')) {
    m.goldMult *= 2.5;
    m.defBonus -= 0.25;
  }
  if (b.includes('blessing_lord')) {
    // +300% all stats (4x HP & DMG, huge speed/attack boost)
    m.hpMult *= 4.0;
    m.dmgMult *= 4.0;
    m.speedMult *= 1.55;
    m.attackSpeedMult *= 1.65;
    m.critChance += 0.25;
  }
  if (b.includes('battle_vigor')) {
    m.hpMult *= 1.35;
    m.hpRegenBonus += 6;
  }
  if (b.includes('keen_edge')) {
    m.dmgMult *= 1.28;
    m.critChance += 0.15;
  }
  if (b.includes('swift_wind')) {
    m.speedMult *= 1.20;
    m.attackSpeedMult *= 1.20;
  }

  // Staff of Madness per-wave buff
  const combos = getActiveCombos();
  if (combos.madness && state.madnessWaveBuff) {
    const buff = state.madnessWaveBuff;
    if (buff.dmgMult) m.dmgMult *= buff.dmgMult;
    if (buff.attackSpeedMult) m.attackSpeedMult *= buff.attackSpeedMult;
    if (buff.goldMult) m.goldMult *= buff.goldMult;
    if (buff.defBonus) m.defBonus += buff.defBonus;
    if (buff.lifesteal) m.lifesteal += buff.lifesteal;
  }

  // Blood Thirst Knife base lifesteal
  const melee = getMeleeWeapon();
  if (melee && melee.lifesteal) {
    m.lifesteal += melee.lifesteal;
  }

  // Paladin Holy Buff temporary attack speed
  if (state.player && state.player.holyBuffTimer > 0) {
    m.attackSpeedMult *= 1.40;
  }

  return m;
}

function getActiveUltInfo() {
  const c = getActiveCombos();
  if (c.blessingLord) {
    return { id: 'lord_fire', name: '3× Oheň', icon: '🔥', img: 'icons/lord_fire.jpg', desc: 'Blessing of the Lord [R]: 3 vlny ohně do všech směrů!' };
  }
  if (c.bloodLord) {
    return { id: 'suck_u_dry', name: 'Suck Dry', icon: '🩸', img: 'icons/suck_u_dry.jpg', desc: 'Blood Lord [R]: Vysaje cíli u kurzoru 50 % HP bez omezení a oslabí mu staty!' };
  }
  if (c.archer) {
    return { id: 'arrow_volley', name: 'Salva', icon: '🏹', img: 'icons/arrow_volley.jpg', desc: 'Archer [R]: Vystřelí 20 šípů na kurzor (250 % DMG + Slow pole)!' };
  }
  if (c.holyEnhance) {
    return { id: 'holy_enhance', name: 'Holy Buff', icon: '✨', img: 'icons/holy_enhance.jpg', desc: 'Paladin [R]: Vyléčí hráče i pěšáky o 30 % a posílí rychlost, útok a obranu!' };
  }
  if (c.rogue) {
    return { id: 'smoke_bomb', name: 'Smoke', icon: '💨', img: 'icons/smoke_bomb.jpg', desc: 'Rogue [R]: Kouřová bomba způsobující nepřátelům Blind, Confusion a Silence!' };
  }
  if (c.madness) {
    const mu = MADNESS_ULTS[(state.madnessUltIndex || 0) % MADNESS_ULTS.length];
    return { id: mu.id, name: mu.name, icon: mu.icon, img: mu.img, desc: mu.desc };
  }
  if (c.warrior) {
    return { id: 'warrior_roar', name: 'Řev+', icon: '🦁', img: 'icons/warrior_roar.jpg', desc: 'Warrior [R]: Zesílený Bojový řev (125 DMG + Silence 4 s + Odhození)!' };
  }
  return { id: 'roar', name: 'Řev', icon: '🦁', img: 'icons/roar.jpg', desc: 'Bojový řev [R]: 90 DMG a odhození nepřátel před rytířem.' };
}

function getActiveDashInfo() {
  const c = getActiveCombos();
  const hasHybridPowerDash = typeof getSkillRank === 'function' && getSkillRank('hybrid_power_dash') > 0;
  if (c.bloodLord) {
    return { id: 'blood_pool', name: 'Kaluž', icon: '🩸', img: 'icons/blood_pool.jpg', desc: 'Blood Pool [SHIFT]: Proměníš se na 3.5 s v nezranitelnou kaluž krve (15 % base DMG)!' };
  }
  if (c.archer) {
    return { id: 'archer_roll', name: 'Roll', icon: '🤸', img: 'icons/archer_roll.jpg', desc: 'Archer Roll [SHIFT]: Delší nezranitelný kotoul!' };
  }
  if (hasHybridPowerDash || c.warrior) {
    return { id: 'power_dash', name: 'P-Dash', icon: '💥', img: 'icons/power_dash.jpg', desc: 'Power Dash [SHIFT]: Prorazí a odhodí nepřátele se zbraňovým poškozením!' };
  }
  return { id: 'dash', name: 'Dash', icon: '💨', img: 'icons/dash.jpg', desc: 'Pohybový spell [SHIFT]' };
}

function getPlayerBaseDamage() {
  const w = state.activeSlot === 'ranged' ? getRangedWeapon() : getMeleeWeapon();
  const stm = typeof getSkillTreeMultipliers === 'function'
    ? getSkillTreeMultipliers()
    : { meleeDmgMult: 1, rangedDmgMult: 1 };
  const skillMult = state.activeSlot === 'ranged' ? stm.rangedDmgMult : stm.meleeDmgMult;
  return Math.max(10, Math.round(w.dmg * skillMult * getBlessingStatMultipliers().dmgMult));
}

// --------------------------------------------------------------------------
// ENEMY STATUS EFFECTS (Poison, Bleed, Slow, Burn, Silence, Blind, Debuff)
// --------------------------------------------------------------------------
function applyEnemyStatus(e, type, duration, power = 0) {
  if (!e || e.hp <= 0) return;
  if (!e.statuses) e.statuses = {};

  if (type === 'poison') {
    const prev = e.statuses.poison || { stacks: 0, timer: 0, dps: 0, tickCd: 0.45 };
    prev.stacks = Math.min(12, prev.stacks + 1);
    prev.timer = Math.max(prev.timer, duration);
    prev.dps = Math.max(prev.dps, power);
    e.statuses.poison = prev;
  } else if (type === 'bleed') {
    const prev = e.statuses.bleed || { stacks: 0, timer: 0, dps: 0, tickCd: 0.5 };
    prev.stacks = Math.min(8, prev.stacks + 1);
    prev.timer = Math.max(prev.timer, duration);
    prev.dps = Math.max(prev.dps, power);
    e.statuses.bleed = prev;
  } else if (type === 'burn') {
    const prev = e.statuses.burn || { timer: 0, dps: 0, tickCd: 0.45 };
    prev.timer = Math.max(prev.timer, duration);
    prev.dps = Math.max(prev.dps, power);
    e.statuses.burn = prev;
  } else if (type === 'slow') {
    const prev = e.statuses.slow || { timer: 0, amount: 0 };
    prev.timer = Math.max(prev.timer, duration);
    prev.amount = Math.min(0.85, Math.max(prev.amount, power));
    e.statuses.slow = prev;
  } else if (type === 'silence') {
    const prev = e.statuses.silence || { timer: 0 };
    prev.timer = Math.max(prev.timer, duration);
    e.statuses.silence = prev;
  } else if (type === 'blind') {
    const prev = e.statuses.blind || { timer: 0, wanderAngle: Math.random() * Math.PI * 2, wanderCd: 0.4 };
    prev.timer = Math.max(prev.timer, duration);
    e.statuses.blind = prev;
  } else if (type === 'statDebuff') {
    const prev = e.statuses.statDebuff || { timer: 0, amount: 0.35 };
    prev.timer = Math.max(prev.timer, duration);
    prev.amount = Math.max(prev.amount, power || 0.35);
    e.statuses.statDebuff = prev;
  } else if (type === 'stun') {
    const prev = e.statuses.stun || { timer: 0 };
    prev.timer = Math.max(prev.timer, duration);
    e.statuses.stun = prev;
  }
}

function updateEnemyStatuses(e, dt) {
  if (!e.statuses) return;
  const st = e.statuses;

  if (st.poison) {
    st.poison.timer -= dt;
    st.poison.tickCd -= dt;
    if (st.poison.tickCd <= 0) {
      st.poison.tickCd = 0.5;
      const dmg = Math.max(2, Math.round(st.poison.dps * st.poison.stacks * 0.5));
      damageEnemy(e, dmg, 0, 0, { color: '#84cc16', silent: true, isDot: true });
    }
    if (st.poison.timer <= 0) delete st.poison;
  }

  if (e.hp <= 0) return;

  if (st.bleed) {
    st.bleed.timer -= dt;
    st.bleed.tickCd -= dt;
    if (st.bleed.tickCd <= 0) {
      st.bleed.tickCd = 0.5;
      const dmg = Math.max(3, Math.round(st.bleed.dps * st.bleed.stacks * 0.5));
      damageEnemy(e, dmg, 0, 0, { color: '#dc2626', silent: true, isDot: true });
    }
    if (st.bleed.timer <= 0) delete st.bleed;
  }

  if (e.hp <= 0) return;

  if (st.burn) {
    st.burn.timer -= dt;
    st.burn.tickCd -= dt;
    if (st.burn.tickCd <= 0) {
      st.burn.tickCd = 0.5;
      const dmg = Math.max(3, Math.round(st.burn.dps * 0.5));
      damageEnemy(e, dmg, 0, 0, { color: '#fb923c', silent: true, isDot: true });
    }
    if (st.burn.timer <= 0) delete st.burn;
  }

  if (st.slow) {
    st.slow.timer -= dt;
    if (st.slow.timer <= 0) delete st.slow;
  }
  if (st.silence) {
    st.silence.timer -= dt;
    if (st.silence.timer <= 0) delete st.silence;
  }
  if (st.blind) {
    st.blind.timer -= dt;
    st.blind.wanderCd -= dt;
    if (st.blind.wanderCd <= 0) {
      st.blind.wanderCd = 0.45;
      st.blind.wanderAngle = Math.random() * Math.PI * 2;
    }
    if (st.blind.timer <= 0) delete st.blind;
  }
  if (st.statDebuff) {
    st.statDebuff.timer -= dt;
    if (st.statDebuff.timer <= 0) delete st.statDebuff;
  }
  if (st.stun) {
    st.stun.timer -= dt;
    if (st.stun.timer <= 0) delete st.stun;
  }
}

function getEnemySpeedMult(e) {
  let mult = 1;
  if (e.statuses) {
    if (e.statuses.slow) mult *= (1 - e.statuses.slow.amount);
    if (e.statuses.statDebuff) mult *= (1 - e.statuses.statDebuff.amount);
  }
  return Math.max(0.15, mult);
}

function getEnemyDamageMult(e) {
  let mult = 1;
  if (e.statuses && e.statuses.statDebuff) {
    mult *= (1 - e.statuses.statDebuff.amount);
  }
  return Math.max(0.3, mult);
}

// --------------------------------------------------------------------------
// WAVE MILESTONES, MOLDY ARMOR & MADNESS BUFF ROTATION
// --------------------------------------------------------------------------
function checkWaveMilestonesAndBuffs() {
  if (!state) return;

  // Wave 20 Moldy Armor transformation if starter leather armor was never replaced!
  if (state.wave >= 20 && !state.moldyArmorUnlocked && !state.everReplacedLeather && state.equippedArmor === 'armor_leather') {
    state.moldyArmorUnlocked = true;
    playSfx('levelup');
    addFloatingText(state.player.x, state.player.y - 45, '🧀 PLESNIVÝ ARMOR ODEMČEN!', '#84cc16');
    showWaveBanner('🧀 PLESNIVÝ ARMOR!', 'Tvá základní kožená zbroj vydržela do 20. kola a splesnivěla! Vezmi si kartu Smelly Feet!');
  }

  // Staff of Madness: random buff & rotating ultimate every wave
  const combos = getActiveCombos();
  if (combos.madness) {
    const pick = MADNESS_WAVE_BUFFS[Math.floor(Math.random() * MADNESS_WAVE_BUFFS.length)];
    state.madnessWaveBuff = pick;
    state.madnessUltIndex = ((state.madnessUltIndex || 0) + 1) % MADNESS_ULTS.length;
    const nextUlt = MADNESS_ULTS[state.madnessUltIndex];
    addFloatingText(state.player.x, state.player.y - 48, `🔮 ŠÍLENSTVÍ: ${pick.name}`, '#c084fc');
    addFloatingText(state.player.x, state.player.y - 26, `Ult: ${nextUlt.icon} ${nextUlt.name}`, '#e879f9');
  } else {
    state.madnessWaveBuff = null;
  }
  recalcStats();
}

// --------------------------------------------------------------------------
// BLESSING MODAL LOGIC (After Waves 10, 25, 40 or DEV Trigger)
// --------------------------------------------------------------------------
function shuffleArray(arr) {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function getBlessingOfferCards() {
  const owned = new Set(state.blessings || []);
  const lastOffered = new Set(state.lastOfferedBlessings || []);
  const available = BLESSING_CARDS.filter(c => !owned.has(c.id) && c.isEligible());

  const chosen = [];
  // Prioritize Blessing of the Lord if secret condition met!
  const lordCard = available.find(c => c.id === 'blessing_lord');
  if (lordCard) chosen.push(lordCard);

  // Prefer cards not shown in the previous declined offer so declining rerolls!
  const freshPool = shuffleArray(available.filter(c => !chosen.includes(c) && !lastOffered.has(c.id)));
  const repeatPool = shuffleArray(available.filter(c => !chosen.includes(c) && lastOffered.has(c.id)));

  const priorityIds = new Set(['smelly_feet', 'archer_card', 'blood_pact', 'blood_frenzy', 'madness_power', 'madness_haste', 'madness_greed', 'frost_touch', 'warrior_mastery']);

  // 1) Fresh archetype/combo cards first, then fresh general cards
  for (const c of freshPool.filter(x => priorityIds.has(x.id))) {
    if (chosen.length >= 3) break;
    chosen.push(c);
  }
  for (const c of freshPool.filter(x => !priorityIds.has(x.id))) {
    if (chosen.length >= 3) break;
    chosen.push(c);
  }
  // 2) Fallback to shuffled repeats only if fewer than 3 fresh cards exist
  for (const c of repeatPool) {
    if (chosen.length >= 3) break;
    chosen.push(c);
  }

  return chosen.slice(0, 3);
}

let devBlessingSandboxMode = false;

function openBlessingModal(milestoneWave = null) {
  if (!state) return;
  devBlessingSandboxMode = false;
  const modal = document.getElementById('blessing-modal');
  const grid = document.getElementById('blessing-cards');
  const sub = document.getElementById('blessing-subtitle');
  const decBtn = document.getElementById('btn-blessing-decline');
  if (!modal || !grid) return;
  if (decBtn) decBtn.textContent = '✖ Odmítnout požehnání';

  if (milestoneWave && !state.blessingMilestonesDone.includes(milestoneWave)) {
    state.blessingMilestonesDone.push(milestoneWave);
  }

  state.paused = true;
  if (typeof clearAllInputs === 'function') clearAllInputs();
  syncBattleMusicState();

  const cards = getBlessingOfferCards();
  state.lastOfferedBlessings = cards.map(c => c.id);
  const combos = getActiveCombos();
  if (isLordBlessingEligible()) {
    sub.textContent = '👑 Splnil jsi tajnou podmínku! Bohové ti nabízejí BLESSING OF THE LORD!';
  } else if (combos.madness) {
    sub.textContent = '🔮 Bohyně šílenství ti šeptá – vyber si kartu s velkou mocí i daní, nebo odmítni!';
  } else if (combos.bloodLord) {
    sub.textContent = '🩸 Cesta Blood Lorda je otevřena – zvol si krvavé požehnání!';
  } else {
    sub.textContent = 'Vyber si 1 ze 3 karet požehnání (odmítnutí příště nabídne jiné karty a přiblíží tajnou kartu).';
  }

  grid.classList.remove('dev-all-grid');
  grid.innerHTML = '';
  for (const card of cards) {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = `blessing-card theme-${card.theme}`;
    const iconHtml = card.img
      ? `<img src="${card.img}" alt="${card.name}" class="blessing-icon-img" />`
      : card.icon;
    el.innerHTML = `
      <div class="blessing-tag">${card.tag}</div>
      <div class="blessing-icon">${iconHtml}</div>
      <div class="blessing-name">${card.name}</div>
      <div class="blessing-desc">${card.desc}</div>
      <div class="blessing-pick-cta">ZVOLIT KARTU</div>
    `;
    el.onclick = () => chooseBlessing(card.id);
    grid.appendChild(el);
  }

  const declineInfo = document.getElementById('blessing-decline-info');
  if (declineInfo) {
    declineInfo.textContent = `Odmítnutých požehnání: ${state.declinedBlessings} (Pro tajný Blessing of the Lord odmítni první 2 a kup 3 nejdražší itemy)`;
  }

  modal.classList.remove('hidden');
}

function openDevAllBlessingsModal() {
  if (!state) return;
  devBlessingSandboxMode = true;
  const modal = document.getElementById('blessing-modal');
  const grid = document.getElementById('blessing-cards');
  const sub = document.getElementById('blessing-subtitle');
  const decBtn = document.getElementById('btn-blessing-decline');
  if (!modal || !grid) return;
  if (decBtn) decBtn.textContent = '✓ HOTOVO / ZAVŘÍT [ESC]';

  state.paused = true;
  if (typeof clearAllInputs === 'function') clearAllInputs();
  syncBattleMusicState();

  sub.textContent = '🛠️ DEV SANDBOX: Kliknutím libovolné požehnání zapneš nebo vypneš!';
  grid.classList.add('dev-all-grid');
  grid.innerHTML = '';

  for (const card of BLESSING_CARDS) {
    const active = state.blessings.includes(card.id);
    const el = document.createElement('button');
    el.type = 'button';
    el.className = `blessing-card theme-${card.theme} ${active ? 'dev-card-active' : ''}`;
    const iconHtml = card.img
      ? `<img src="${card.img}" alt="${card.name}" class="blessing-icon-img" />`
      : card.icon;
    el.innerHTML = `
      <div class="blessing-tag">${card.tag}</div>
      <div class="blessing-icon">${iconHtml}</div>
      <div class="blessing-name">${card.name}</div>
      <div class="blessing-desc">${card.desc}</div>
      <div class="blessing-pick-cta">${active ? '✓ AKTIVNÍ (VYPNOUT)' : 'ZAPNOUT KARTU'}</div>
    `;
    el.onclick = () => {
      const idx = state.blessings.indexOf(card.id);
      if (idx >= 0) {
        state.blessings.splice(idx, 1);
      } else {
        state.blessings.push(card.id);
      }
      recalcStats();
      state.player.hp = state.player.maxHp;
      playSfx('levelup');
      updateHud();
      openDevAllBlessingsModal();
    };
    grid.appendChild(el);
  }

  const declineInfo = document.getElementById('blessing-decline-info');
  if (declineInfo) {
    declineInfo.textContent = `Aktivní požehnání: ${state.blessings.length} / ${BLESSING_CARDS.length}`;
  }

  modal.classList.remove('hidden');
}

function chooseBlessing(cardId) {
  if (!state) return;
  if (!state.blessings.includes(cardId)) {
    state.blessings.push(cardId);
  }
  const card = BLESSING_CARDS.find(c => c.id === cardId);
  recalcStats();
  state.player.hp = state.player.maxHp;
  playSfx('levelup');
  addFloatingText(state.player.x, state.player.y - 45, `✨ ${card ? card.name : cardId}!`, '#facc15');
  spawnParticles(state.player.x, state.player.y, '#facc15', 24);
  closeBlessingModal();
}

function declineBlessing() {
  if (!state) return;
  if (devBlessingSandboxMode) {
    closeBlessingModal();
    return;
  }
  state.declinedBlessings = (state.declinedBlessings || 0) + 1;
  addFloatingText(state.player.x, state.player.y - 40, `Požehnání odmítnuto (${state.declinedBlessings})`, '#94a3b8');
  closeBlessingModal();
}

function closeBlessingModal() {
  devBlessingSandboxMode = false;
  const modal = document.getElementById('blessing-modal');
  if (modal) modal.classList.add('hidden');
  if (state) {
    state.paused = false;
    syncBattleMusicState();
    saveProgressToLocal();
    updateHud();
  }
}

// --------------------------------------------------------------------------
// SPECIAL DASHES [SHIFT]
// --------------------------------------------------------------------------
function executeActiveDash() {
  const p = state.player;
  const dashInfo = getActiveDashInfo();

  if (p.dashActiveTimer > 0 || p.bloodPoolTimer > 0) return;
  if (p.dashCd > 0) {
    addFloatingText(p.x, p.y - 28, `${dashInfo.name} se nabíjí (${p.dashCd.toFixed(1)}s)`, '#94a3b8');
    return;
  }

  // Blood Lord: Blood Pool (3.5s invulnerability + 15% base DMG ticks to enemies inside)
  if (dashInfo.id === 'blood_pool') {
    p.dashCd = getDashMaxCooldown();
    p.bloodPoolTimer = 3.5;
    p.bloodPoolTickCd = 0.05;
    playSfx('dash');
    addFloatingText(p.x, p.y - 34, '🩸 KALUŽ KRVE (3.5s NEZRANITELNÝ)', '#ef4444');
    spawnParticles(p.x, p.y, '#dc2626', 18);
    updateHud();
    return;
  }

  // Movement direction or cursor direction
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

  const duration = dashInfo.id === 'archer_roll' ? 0.24 : 0.18;
  p.dashCd = getDashMaxCooldown();
  p.dashDuration = duration;
  p.dashActiveTimer = duration;
  p.dashTimer = duration + 0.1;
  p.dashDirX = Math.cos(dashAngle);
  p.dashDirY = Math.sin(dashAngle);
  p.dashDist = getDashDistance();
  p.dashTrail = [];
  p.dashType = dashInfo.id;
  p.dashHitSet = new Set();

  // Skill Tree [SHIFT] Synergies: Acrobat burst, Shadow Hunter empower, Druid thorny roots, Runic Gate & Cataclysm!
  if (typeof getSkillRank === 'function') {
    if (getSkillRank('agility_acrobat') > 0) {
      p.postDashBuffTimer = 3.0;
    }
    if (getSkillRank('agility_shadow_hunter') > 0) {
      p.meleeCd = 0;
      p.rangedCd = 0;
      p.shadowHunterBuff = true;
      addFloatingText(p.x, p.y - 44, '🦅 STÍNOVÝ LOVEC (+150% DMG)!', '#4ade80');
    }
    const druidLvl = getSkillRank('hybrid_druid');
    if (druidLvl > 0) {
      state.groundZones.push({
        type: 'thorny_roots',
        x: p.x,
        y: p.y,
        r: 72,
        life: 4.5,
        maxLife: 4.5,
        tickCd: 0.1,
        poisonDps: [0, 12, 22, 34][druidLvl] || 34
      });
    }
    if (typeof tryChargeNearbyGateRunes === 'function') tryChargeNearbyGateRunes();
    if (typeof triggerCataclysmCheck === 'function') {
      if (triggerCataclysmCheck()) p.dashCd = 0.25;
    }
  }

  if (dashInfo.id === 'archer_roll') {
    playSfx('dash');
    addFloatingText(p.x, p.y - 28, '🤸 KOTOUL!', '#a3e635');
    spawnParticles(p.x, p.y, '#a3e635', 10);
  } else if (dashInfo.id === 'power_dash') {
    playSfx('dash');
    addFloatingText(p.x, p.y - 28, '💥 POWER DASH!', '#fb923c');
    spawnParticles(p.x, p.y, '#fb923c', 12);
  } else {
    playSfx('dash');
    spawnParticles(p.x, p.y, '#cbd5e1', 7);
  }
  updateHud();
}

// --------------------------------------------------------------------------
// SPECIAL ULTIMATES [R]
// --------------------------------------------------------------------------
function executeActiveUltimate() {
  const p = state.player;
  const ult = getActiveUltInfo();
  if (!p.ultReady) {
    addFloatingText(p.x, p.y - 30, `${ult.name} už byla v tomto kole použita!`, '#f87171');
    return;
  }

  p.ultReady = false;
  p.angle = Math.atan2(getMouseWorldY() - p.y, getMouseWorldX() - p.x);

  const combos = getActiveCombos();
  const stm = typeof getSkillTreeMultipliers === 'function' ? getSkillTreeMultipliers() : { ultPowerMult: 1 };
  const baseDmg = Math.round(getPlayerBaseDamage() * stm.ultPowerMult);

  // Combat Capstone: Válečný běs (10s Battle Frenzy on Ultimate activation!)
  if (typeof getSkillRank === 'function' && getSkillRank('combat_fury') > 0) {
    p.battleFrenzyTimer = 10.0;
    addFloatingText(p.x, p.y - 54, '🔥 VÁLEČNÝ BĚS! (+45% AS, +25% CRIT, HEAL)', '#f97316');
  }
  if (typeof tryChargeNearbyGateRunes === 'function') tryChargeNearbyGateRunes();
  if (typeof triggerCataclysmCheck === 'function') triggerCataclysmCheck();

  // Blood Pact spell HP cost
  if (state.blessings.includes('blood_pact') && !devConfig.godMode) {
    p.hp = Math.max(1, p.hp - Math.round(p.maxHp * 0.05));
  }

  if (ult.id === 'holy_enhance') {
    // Paladin: Buff player + all troops (move speed, attack speed, defense) & heal 30%
    p.holyBuffTimer = 10.0;
    const pHeal = Math.round(p.maxHp * 0.30);
    p.hp = Math.min(p.maxHp, p.hp + pHeal);
    for (const t of state.troops) {
      t.hp = Math.min(t.maxHp, t.hp + Math.round(t.maxHp * 0.30));
      spawnParticles(t.x, t.y, '#fde047', 10);
    }
    playSfx('levelup');
    addFloatingText(p.x, p.y - 42, `✨ THE HOLY ENHANCE! (+${pHeal} HP & BUFF)`, '#fde047');
    spawnParticles(p.x, p.y, '#fde047', 28);
    updateHud();
    return;
  }

  if (ult.id === 'smoke_bomb') {
    // Rogue: Smoke Bomb at cursor (clamped to 240px) applying Blind, Confusion & Silence
    const mx = getMouseWorldX();
    const my = getMouseWorldY();
    const d = Math.hypot(mx - p.x, my - p.y);
    const tx = d > 240 ? p.x + ((mx - p.x) / d) * 240 : mx;
    const ty = d > 240 ? p.y + ((my - p.y) / d) * 240 : my;

    state.groundZones.push({
      type: 'smoke_bomb',
      x: tx,
      y: ty,
      r: 155,
      life: 6.0,
      maxLife: 6.0,
      tickCd: 0
    });
    playSfx('dash');
    addFloatingText(tx, ty - 28, '💨 SMOKE BOMB! (BLIND + SILENCE)', '#cbd5e1');
    spawnParticles(tx, ty, '#94a3b8', 26);
    updateHud();
    return;
  }

  if (ult.id === 'arrow_volley') {
    // Archer: 20 arrows arcing to cursor area -> 250% base ranged DMG + Slow field
    const rw = getRangedWeapon();
    const rangedBase = Math.round(rw.dmg * (1 + state.skills.ranged_mastery * 0.15) * getBlessingStatMultipliers().dmgMult);
    const volleyDmg = Math.round(rangedBase * 2.5);
    const tx = getMouseWorldX();
    const ty = getMouseWorldY();

    playSfx('shoot');
    addFloatingText(p.x, p.y - 40, `🏹 SALVA 20 ŠÍPŮ! (${volleyDmg} DMG)`, '#a3e635');

    // Visual arcing arrows
    for (let i = 0; i < 20; i++) {
      const a = Math.random() * Math.PI * 2;
      const rr = Math.random() * 145;
      const ax = tx + Math.cos(a) * rr;
      const ay = ty + Math.sin(a) * rr;
      spawnParticles(ax, ay, '#a3e635', 3);
    }

    // Immediate heavy impact on enemies in target zone
    for (const e of state.enemies) {
      if (e.hp <= 0) continue;
      if (Math.hypot(e.x - tx, e.y - ty) <= 155 + e.r) {
        damageEnemy(e, volleyDmg, 0, 0, { color: '#a3e635', source: 'ranged' });
        applyEnemyStatus(e, 'slow', 5.0, combos.frostTouch ? 0.55 : 0.35);
      }
    }

    // Leave persistent Slow Field
    state.groundZones.push({
      type: 'arrow_slow',
      x: tx,
      y: ty,
      r: 155,
      life: 5.5,
      maxLife: 5.5,
      slowAmt: combos.frostTouch ? 0.55 : 0.35,
      tickCd: 0
    });
    updateHud();
    return;
  }

  if (ult.id === 'lord_fire') {
    // Blessing of the Lord: 3 expanding waves of fire in all directions!
    playSfx('roar');
    addFloatingText(p.x, p.y - 44, '🔥 3× VLNY OHNĚ PÁNA!', '#f97316');
    for (let w = 0; w < 3; w++) {
      state.groundZones.push({
        type: 'lord_fire_ring',
        x: p.x,
        y: p.y,
        r: 20,
        maxR: 420,
        delay: w * 0.28,
        life: 0.75,
        maxLife: 0.75,
        dmg: Math.round(baseDmg * 0.85),
        burnDps: Math.round(baseDmg * 0.35),
        hitIds: new Set()
      });
    }
    updateHud();
    return;
  }

  if (ult.id === 'suck_u_dry') {
    // Blood Lord: Drain 50% current HP of target enemy near cursor (NO CAP!) + base stat debuff
    const mx = getMouseWorldX();
    const my = getMouseWorldY();
    let best = null;
    let bestDist = Infinity;
    for (const e of state.enemies) {
      if (e.hp <= 0) continue;
      const d = Math.hypot(e.x - mx, e.y - my);
      if (d < bestDist) {
        bestDist = d;
        best = e;
      }
    }
    if (!best) {
      p.ultReady = true;
      addFloatingText(p.x, p.y - 32, 'Žádný nepřítel na zaměření!', '#f87171');
      return;
    }

    const drainDmg = Math.max(1, Math.round(best.hp * 0.50));
    const healAmt = Math.min(Math.round(p.maxHp * 0.45), drainDmg);
    p.hp = Math.min(p.maxHp, p.hp + healAmt);
    damageEnemy(best, drainDmg, 0, 0, { color: '#dc2626', isSpell: true });
    applyEnemyStatus(best, 'statDebuff', 10.0, 0.35);
    if (combos.frostTouch) applyEnemyStatus(best, 'slow', 4.0, 0.20);

    playSfx('roar');
    addFloatingText(best.x, best.y - best.r - 22, `🩸 SUCK U DRY! -${drainDmg} HP (50%)`, '#ef4444');
    addFloatingText(p.x, p.y - 34, `+${healAmt} HP`, '#4ade80');
    spawnParticles(best.x, best.y, '#dc2626', 28);
    spawnParticles(p.x, p.y, '#ef4444', 18);
    updateHud();
    return;
  }

  if (ult.id === 'chaos_meteor') {
    const tx = getMouseWorldX();
    const ty = getMouseWorldY();
    const dmg = Math.round(Math.max(320, baseDmg * 2.2));
    state.groundZones.push({
      type: 'lord_fire_ring',
      x: tx,
      y: ty,
      r: 24,
      maxR: 210,
      delay: 0,
      life: 0.55,
      maxLife: 0.55,
      dmg: dmg,
      burnDps: Math.round(dmg * 0.25),
      hitIds: new Set()
    });
    playSfx('slam');
    addFloatingText(tx, ty - 30, `☄️ METEOR ŠÍLENSTVÍ! (${dmg} DMG)`, '#c084fc');
    spawnParticles(tx, ty, '#c084fc', 32);
    updateHud();
    return;
  }

  if (ult.id === 'chaos_vortex') {
    const tx = getMouseWorldX();
    const ty = getMouseWorldY();
    const dmg = Math.round(Math.max(210, baseDmg * 1.6));
    for (const e of state.enemies) {
      if (e.hp <= 0) continue;
      const d = Math.hypot(e.x - tx, e.y - ty);
      if (d <= 270) {
        e.x = tx + (e.x - tx) * 0.25;
        e.y = ty + (e.y - ty) * 0.25;
        resolveWallCollisions(e, true);
        damageEnemy(e, dmg, 0, 0, { color: '#c084fc', isSpell: true });
        applyEnemyStatus(e, 'blind', 4.0);
        if (combos.frostTouch) applyEnemyStatus(e, 'slow', 4.0, 0.20);
      }
    }
    playSfx('roar');
    addFloatingText(tx, ty - 30, `🌀 VÍR CHAOSU!`, '#c084fc');
    spawnParticles(tx, ty, '#a855f7', 30);
    updateHud();
    return;
  }

  if (ult.id === 'time_freeze') {
    for (const e of state.enemies) {
      if (e.hp <= 0) continue;
      applyEnemyStatus(e, 'slow', 5.0, 0.85);
      applyEnemyStatus(e, 'silence', 5.0);
    }
    playSfx('levelup');
    addFloatingText(p.x, p.y - 40, '⏳ ZLOMENÍ ČASU! (85% SLOW + SILENCE)', '#38bdf8');
    spawnParticles(p.x, p.y, '#38bdf8', 28);
    updateHud();
    return;
  }

  // Default Battle Roar OR Warrior Enhanced Roar (Silence + higher DMG)
  const isWarrior = ult.id === 'warrior_roar';
  const roarDmg = Math.round((isWarrior ? 125 : ULT_ROAR_DMG) * getBlessingStatMultipliers().dmgMult);
  p.roarDir = p.angle;
  p.roarTimer = 0.42;

  playSfx('roar');
  addFloatingText(
    p.x,
    p.y - 36,
    isWarrior ? `🦁 VÁLEČNÝ ŘEV! (${roarDmg} DMG + SILENCE)` : `🦁 BOJOVÝ ŘEV! (${roarDmg} DMG)`,
    '#fb923c'
  );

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
        const knockback = isWarrior ? 52 : 38;
        damageEnemy(e, roarDmg, Math.cos(p.roarDir) * knockback, Math.sin(p.roarDir) * knockback, { isSpell: true });
        if (isWarrior) applyEnemyStatus(e, 'silence', 4.0);
        if (combos.frostTouch) applyEnemyStatus(e, 'slow', 3.5, 0.20);
        resolveWallCollisions(e, true);
      }
    }
  }

  updateHud();
}

// --------------------------------------------------------------------------
// GROUND ZONES (Poison Clouds, Smoke Bomb, Arrow Slow Field, Fire Waves)
// --------------------------------------------------------------------------
function spawnLordFireWave(x, y, angle, baseDmg) {
  const dmg = Math.max(8, Math.round(baseDmg * 0.20));
  state.groundZones.push({
    type: 'fire_wave',
    x: x + Math.cos(angle) * 20,
    y: y + Math.sin(angle) * 20,
    vx: Math.cos(angle) * 420,
    vy: Math.sin(angle) * 420,
    angle: angle,
    r: 34,
    life: 0.72,
    maxLife: 0.72,
    dmg: dmg,
    burnDps: Math.max(6, Math.round(baseDmg * 0.14)),
    hitIds: new Set()
  });
}

function updateGroundZones(dt) {
  if (!state || !state.groundZones) return;
  const combos = getActiveCombos();

  for (let i = state.groundZones.length - 1; i >= 0; i--) {
    const z = state.groundZones[i];

    if (z.delay && z.delay > 0) {
      z.delay -= dt;
      continue;
    }

    z.life -= dt;
    if (z.life <= 0) {
      state.groundZones.splice(i, 1);
      continue;
    }

    if (z.type === 'poison_cloud') {
      z.tickCd -= dt;
      if (z.tickCd <= 0) {
        z.tickCd = 0.42;
        for (const e of state.enemies) {
          if (e.hp <= 0) continue;
          if (Math.hypot(e.x - z.x, e.y - z.y) <= z.r + e.r) {
            damageEnemy(e, z.tickDmg, 0, 0, { color: '#84cc16', silent: true, isDot: true });
            applyEnemyStatus(e, 'poison', 4.5, z.poisonDps);
            if (combos.frostTouch) {
              applyEnemyStatus(e, 'slow', 2.5, 0.20);
            }
          }
        }
      }
    } else if (z.type === 'smoke_bomb') {
      z.tickCd -= dt;
      if (z.tickCd <= 0) {
        z.tickCd = 0.35;
        for (const e of state.enemies) {
          if (e.hp <= 0) continue;
          if (Math.hypot(e.x - z.x, e.y - z.y) <= z.r + e.r) {
            applyEnemyStatus(e, 'blind', 1.8);
            applyEnemyStatus(e, 'silence', 2.0);
            if (combos.frostTouch) applyEnemyStatus(e, 'slow', 2.0, 0.20);
          }
        }
      }
    } else if (z.type === 'thorny_roots') {
      z.tickCd -= dt;
      if (z.tickCd <= 0) {
        z.tickCd = 0.45;
        for (const e of state.enemies) {
          if (e.hp <= 0) continue;
          if (Math.hypot(e.x - z.x, e.y - z.y) <= z.r + e.r) {
            applyEnemyStatus(e, 'slow', 1.4, 0.58);
            applyEnemyStatus(e, 'poison', 3.5, z.poisonDps || 14);
          }
        }
      }
    } else if (z.type === 'arcane_burst') {
      // Visual-only ring burst; damage already applied on cast
    } else if (z.type === 'arrow_slow') {
      z.tickCd -= dt;
      if (z.tickCd <= 0) {
        z.tickCd = 0.3;
        for (const e of state.enemies) {
          if (e.hp <= 0) continue;
          if (Math.hypot(e.x - z.x, e.y - z.y) <= z.r + e.r) {
            applyEnemyStatus(e, 'slow', 1.2, z.slowAmt || 0.35);
          }
        }
      }
    } else if (z.type === 'fire_wave') {
      z.x += z.vx * dt;
      z.y += z.vy * dt;
      for (const e of state.enemies) {
        if (e.hp <= 0 || z.hitIds.has(e)) continue;
        if (Math.hypot(e.x - z.x, e.y - z.y) <= z.r + e.r) {
          z.hitIds.add(e);
          damageEnemy(e, z.dmg, 0, 0, { color: '#fb923c', silent: true });
          applyEnemyStatus(e, 'burn', 4.0, z.burnDps);
          if (combos.frostTouch) applyEnemyStatus(e, 'slow', 2.5, 0.20);
        }
      }
    } else if (z.type === 'lord_fire_ring') {
      const prog = 1 - (z.life / z.maxLife);
      z.r = 24 + prog * (z.maxR - 24);
      for (const e of state.enemies) {
        if (e.hp <= 0 || z.hitIds.has(e)) continue;
        const d = Math.hypot(e.x - z.x, e.y - z.y);
        if (Math.abs(d - z.r) <= 38 + e.r) {
          z.hitIds.add(e);
          damageEnemy(e, z.dmg, 0, 0, { color: '#f97316', isSpell: true });
          applyEnemyStatus(e, 'burn', 5.0, z.burnDps);
          if (combos.frostTouch) applyEnemyStatus(e, 'slow', 3.0, 0.20);
        }
      }
    }
  }
}

function getActiveComboBadges() {
  const c = getActiveCombos();
  const list = [];
  if (c.blessingLord) list.push({ label: '👑 Blessing of the Lord (+300%)', cls: 'pill-lord' });
  if (c.moldyArmor) list.push({ label: '🧀 Plesnivý Armor', cls: 'pill-poison' });
  if (c.smellyFeet) list.push({ label: '☣️ Smelly Feet', cls: 'pill-poison' });
  if (c.holyEnhance) list.push({ label: '✨ Holy Enhance (Paladin)', cls: 'pill-holy' });
  if (c.thornsTank) list.push({ label: '🌵 Trnový Tank (Krvácení)', cls: 'pill-blood' });
  if (c.frostTouch) list.push({ label: '❄️ Ledový dotek (+20% Slow)', cls: 'pill-frost' });
  if (c.rogue) list.push({ label: '🗡️ Rogue (Invis + Smoke)', cls: 'pill-rogue' });
  if (c.archer) list.push({ label: '🏹 Archer (30% Crit + Roll)', cls: 'pill-archer' });
  if (c.bloodLord) list.push({ label: '🩸 Blood Lord (Kaluž + Suck Dry)', cls: 'pill-blood' });
  if (c.madness) {
    const buffTxt = state.madnessWaveBuff ? `: ${state.madnessWaveBuff.name}` : '';
    list.push({ label: `🔮 Šílenství${buffTxt}`, cls: 'pill-madness' });
  }
  if (c.warrior) list.push({ label: '🪓 Warrior (Řev+ & Power Dash)', cls: 'pill-warrior' });
  return list;
}
