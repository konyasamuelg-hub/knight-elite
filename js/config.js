const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d', { alpha: false });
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

// Map / Floor Background Image + Offscreen 1920x1200 Cache (avoids scaling every frame)
const mapBgImage = new Image();
let mapBgLoaded = false;
let mapCacheCanvas = null;
mapBgImage.onload = () => {
  mapBgLoaded = true;
  const off = document.createElement('canvas');
  off.width = W;
  off.height = H;
  const octx = off.getContext('2d', { alpha: false });
  octx.drawImage(mapBgImage, 0, 0, W, H);
  mapCacheCanvas = off;
  if (typeof pausedDrawn !== 'undefined') pausedDrawn = false;
};
mapBgImage.src = 'map.jpg';

// Main Hero 4-Directional Armor Sprite Sheets (cols: 0=down, 1=up, 2=right, 3=left; rows: 0..3 walk frames)
const heroArmorSprites = {};
Object.entries({
  none: 'hero_none_sheet.png',
  armor_leather: 'hero_sheet.png',
  moldy: 'hero_moldy_sheet.png',
  armor_2: 'hero_armor_2_sheet.png',
  armor_thorns: 'hero_armor_thorns_sheet.png',
  armor_blood_coat: 'hero_armor_blood_coat_sheet.png',
  armor_paladin: 'hero_armor_paladin_sheet.png',
  armor_4: 'hero_armor_4_sheet.png'
}).forEach(([key, src]) => {
  const obj = { img: new Image(), loaded: false, cellSize: 128, frames: 4 };
  obj.img.onload = () => {
    obj.loaded = true;
  };
  obj.img.src = src;
  heroArmorSprites[key] = obj;
});

const heroSprite = heroArmorSprites.armor_leather;
const heroMoldySprite = heroArmorSprites.moldy;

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
// GAME DATA: WEAPONS, ARMOR, BARRICADES, TRAPS, TROOPS, SKILLS (+40% Economy)
// --------------------------------------------------------------------------
const MELEE_WEAPONS = [
  { id: 'rusty_sword', name: 'Rezavý meč', handType: '1h', cost: 0, dmg: 22, range: 52, cd: 0.45, arc: 1.35, color: '#a8a29e', desc: '[1H] Základní železný meč (lze kombinovat se štítem).' },
  { id: 'steel_broad', name: 'Ocelový široký meč', handType: '1h', cost: 180, dmg: 38, range: 58, cd: 0.34, arc: 1.45, color: '#e2e8f0', desc: '[1H] Vyvážený rytířský meč (+38 poškození, lze se štítem).' },
  { id: 'daggers', name: 'Stínové dýky', handType: 'dagger', cost: 240, dmg: 28, range: 64, cd: 0.21, arc: 1.50, critChance: 0.15, isDaggers: true, color: '#94a3b8', desc: '[Dýky] Rychlé dvojité dýky (15 % Crit, +20 % rychlost). Bez zbroje aktivují Rogue kombo!' },
  { id: 'frost_blade', name: 'Ledová čepel', handType: '1h', cost: 420, dmg: 54, range: 60, cd: 0.34, arc: 1.55, isFrost: true, color: '#38bdf8', desc: '[1H] Mrazivý meč zpomalující nepřátele o 25 % (lze se štítem).' },
  { id: 'battle_axe', name: 'Trpasličí válečná sekera', handType: '2h', cost: 480, dmg: 64, range: 62, cd: 0.40, arc: 1.75, color: '#cbd5e1', desc: '[2H] Široký sek zasahující více skřetů (těžká obouruční zbraň).' },
  { id: 'blood_knife', name: 'Blood Thirst Knife', handType: 'dagger', cost: 680, dmg: 76, range: 66, cd: 0.27, arc: 1.55, isBlood: true, lifesteal: 0.12, color: '#dc2626', desc: '[Dýka] Krvavá čepel (12 % lifesteal). S Blood Coatem odemyká Blood Lorda!' },
  { id: 'paladin_hammer', name: 'Paladinské kladivo', handType: '2h', cost: 1010, dmg: 105, range: 64, cd: 0.42, arc: 1.85, knockback: 18, isPaladin: true, color: '#fde047', desc: '[2H] Silné odhození (Drtič bonusy). Skvělé s Paladin Setem.' },
  { id: 'staff_madness', name: 'Staff of Madness', handType: '2h', isStaff: true, cost: 1250, dmg: 98, range: 74, cd: 0.34, arc: 1.95, isMadness: true, color: '#c084fc', desc: '[2H Hůl] Hůl bohyně šílenství: náhodný buff každé kolo, kouzla [RMB] a Madness karty!' },
  { id: 'orcbane', name: 'ORCBANE (Zhouba skřetů)', handType: '1h', cost: 2170, dmg: 195, range: 74, cd: 0.28, arc: 2.1, knockback: 22, color: '#38bdf8', desc: '[1H] Legendární zářící čepel (lze kombinovat se štítem)!' },
  { id: 'royal_halberd', name: 'Královská halapartna', handType: '2h', cost: 3920, dmg: 310, range: 86, cd: 0.25, arc: 2.3, knockback: 26, isTopTier: true, color: '#f43f5e', desc: '[2H] Nejdražší obouruční zbraň. Nutná pro tajnou kartu Blessing of the Lord.' }
];

const RANGED_WEAPONS = [
  { id: 'light_xbow', name: 'Lehká kuše', cost: 0, dmg: 18, cd: 1.82, speed: 540, shots: 1, pierce: 1, isStarterRanged: true, color: '#d6d3d1', desc: 'Základní záložní kuše s delším přebíjením (1.82 s).' },
  { id: 'hunting_bow', name: 'Lovecký luk', cost: 190, dmg: 32, cd: 0.36, speed: 640, shots: 1, pierce: 1, isBow: true, color: '#a3e635', desc: 'Rychlý luk pro Archer build (neporušuje Paladin bez-kuše podmínku).' },
  { id: 'heavy_arbalest', name: 'Těžká arbalesta', cost: 225, dmg: 38, cd: 0.46, speed: 640, shots: 1, pierce: 2, isCrossbow: true, color: '#93c5fd', desc: 'Silné šipky pronikající 2 nepřáteli.' },
  { id: 'frost_bow', name: 'Ledový luk', cost: 520, dmg: 48, cd: 0.33, speed: 670, shots: 1, pierce: 2, isBow: true, isFrost: true, color: '#67e8f9', desc: 'Ledové šípy zpomalující nepřátele o 25 %.' },
  { id: 'repeater_xbow', name: 'Opakovací kuše', cost: 590, dmg: 34, cd: 0.19, speed: 620, shots: 1, pierce: 2, isCrossbow: true, color: '#fcd34d', desc: 'Velmi vysoká rychlost střelby.' },
  { id: 'multi_ballista', name: 'Trojitá kuše (rozptyl)', cost: 1290, dmg: 52, cd: 0.34, speed: 650, shots: 3, pierce: 2, isCrossbow: true, color: '#4ade80', desc: 'Vystřelí 3 průrazné šipky najednou.' },
  { id: 'dragon_cannon', name: 'Dračí ruční dělo', cost: 2730, dmg: 165, cd: 0.44, speed: 580, shots: 1, pierce: 1, splash: 68, isTopTier: true, color: '#fb7185', desc: 'Nejdražší střelná zbraň s výbuchem. Nutná pro Blessing of the Lord.' }
];

const ARMOR_UPGRADES = [
  { id: 'armor_leather', name: 'Základní kožená zbroj', cost: 0, hpBonus: 40, defBonus: 0.08, weight: 'light', isStarterLeather: true, desc: '+40 HP, -8 % DMG. Necháš-li si ji bez výměny do 20. kola, splesniví!' },
  { id: 'armor_2', name: 'Kroužková zbroj', cost: 450, hpBonus: 130, defBonus: 0.24, weight: 'light', desc: '+130 Max HP, -24 % DMG (lehká zbroj – vhodná pro Warriora).' },
  { id: 'shield_battle', name: '🛡️ Bitevní štít (Doplněk)', cost: 560, hpBonus: 120, defBonus: 0.20, isShield: true, desc: '+120 Max HP, -20 % DMG. S Trnovým armorem blokuje téměř vše a dává krvácení!' },
  { id: 'armor_thorns', name: 'Trnový armor', cost: 690, hpBonus: 180, defBonus: 0.34, weight: 'heavy', isThorns: true, desc: '+180 Max HP, -34 % DMG. S Bitevním štítem redukuje DMG na minimum + způsobuje krvácení!' },
  { id: 'armor_blood_coat', name: 'Blood Coat', cost: 820, hpBonus: 160, defBonus: 0.22, weight: 'light', isBlood: true, desc: '+160 Max HP, -22 % DMG. S Blood Thirst Knife odemyká Blood Lorda!' },
  { id: 'armor_paladin', name: 'Paladin Set', cost: 1050, hpBonus: 280, defBonus: 0.42, weight: 'heavy', isPaladin: true, desc: '+280 Max HP, -42 % DMG. Pokud jsi nikdy nekoupil kuši, aktivuje The Holy Enhance!' },
  { id: 'armor_4', name: 'Královská zbroj Elite', cost: 2240, hpBonus: 450, defBonus: 0.58, weight: 'heavy', isTopTier: true, desc: '+450 Max HP, -58 % DMG + regenerace. Nutná pro Blessing of the Lord.' }
];

const BARRICADE_TIERS = [
  { level: 1, name: 'Dřevěné barikády', cost: 0, maxHp: 350, color: '#854d0e', desc: 'Základní dřevěné barikády ve všech 4 vchodech.' },
  { level: 2, name: 'Dubové kované brány', cost: 250, maxHp: 650, color: '#713f12', desc: 'Zvyšuje výdrž všech 4 bran na 650 HP.' },
  { level: 3, name: 'Kamenné zesílené brány', cost: 630, maxHp: 1150, color: '#64748b', desc: 'Zvyšuje výdrž všech 4 bran na 1150 HP.' },
  { level: 4, name: 'Ocelové pevnostní brány', cost: 1330, maxHp: 1900, color: '#475569', desc: 'Zvyšuje výdrž všech 4 bran na 1900 HP.' },
  { level: 5, name: 'Runové trpasličí brány', cost: 2590, maxHp: 3200, color: '#0ea5e9', desc: 'Extrémní výdrž 3200 HP + automatická regenerace!' }
];

const TRAP_UPGRADES = [
  { id: 'minimap', name: '🗺️ Taktická minimapa pevnosti', cost: 400, desc: 'Odemkne kruhovou minimapu v levém dolním rohu (ukazuje nepřátele, vojsko a stav bran).' },
  { id: 'spikes_1', name: 'Dřevěné kůly u bran (Úr. 1)', cost: 210, spikeDmg: 14, desc: 'Zraňuje skřety útočící na barikády (14 DPS).' },
  { id: 'spikes_2', name: 'Ocelové bodce u bran (Úr. 2)', cost: 590, spikeDmg: 34, req: 'spikes_1', desc: 'Ostré ocelové bodce u všech 4 bran (34 DPS).' },
  { id: 'spikes_3', name: 'Krvavé hroty zkázy (Úr. 3)', cost: 1370, spikeDmg: 75, req: 'spikes_2', desc: 'Masivní bodce drtící útočníky u bran (75 DPS).' },
  { id: 'sawmill_1', name: 'Parní cirkulárky u bran', cost: 870, sawDmg: 60, desc: 'Nainstaluje rotující pilové kotouče před 4 brány!' },
  { id: 'sawmill_2', name: 'Dvojité diamantové pily', cost: 1890, sawDmg: 135, req: 'sawmill_1', desc: 'Zdvojnásobí výkon pilových kotoučů u bran.' },
  { id: 'runic_mines', name: '💠 Runové miny u bran (Hybrid)', cost: 640, runicMineDmg: 48, desc: 'Vyžaduje Runové opevnění. Magicky zraňuje a zpomaluje nepřátele u všech 4 bran (48 magic DPS).' },
  { id: 'castle_banners', name: 'Královské válečné prapory', cost: 700, auraBonus: 0.2, desc: 'Zvyšuje útok všech tvých vojáků o +20 %.' }
];

const TROOP_TYPES = [
  {
    id: 'soldier',
    name: 'Hradní pěšák (Meč)',
    baseCost: 105,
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
    baseCost: 155,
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
    id: 'shieldbearer',
    name: 'Hradní štítonoš (Tank)',
    baseCost: 245,
    hp: 540,
    dmg: 26,
    range: 36,
    cd: 0.62,
    speed: 98,
    ranged: false,
    color: '#38bdf8',
    desc: 'Vyžaduje Štítovou hradbu. Extrémně odolný obránce držící linii před prolomenou bránou.'
  },
  {
    id: 'knight',
    name: 'Těžký královský rytíř',
    baseCost: 335,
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
    baseCost: 530,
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
  { id: 'melee_mastery', name: 'Mistr boje zblízka', max: 5, desc: '+15 % poškození všemi zbraněmi nablízko za úroveň.' },
  { id: 'ranged_mastery', name: 'Mistr střelby', max: 5, desc: '+15 % poškození všemi střelnými zbraněmi za úroveň.' },
  { id: 'dash_mastery', name: 'Mistr pohybového spellu [SHIFT]', max: 5, desc: '-1.5 s cooldown spellu na [SHIFT] za úroveň (Dash, Roll, Power Dash, Kaluž krve) a +15 % dosah pohybu.' },
  { id: 'engineer', name: 'Královský stavitel', max: 5, desc: '+30 % rychlost opravování bran [F] a +12 % HP bran.' },
  { id: 'warlord', name: 'Velitel posádky', max: 5, desc: '+18 % zdraví a poškození tvých najatých vojáků.' },
  { id: 'greed', name: 'Válečná kořist', max: 5, desc: '+15 % získaného zlata ze všech zabitých skřetů.' },
  { id: 'vitality', name: 'Odolnost hrdiny', max: 5, desc: '+45 Max HP hrdiny a +3 HP/s regenerace zdraví.' }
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
    potionCost: 65,
    score: 0,
    kills: 0,

    // Player RPG stats
    level: 1,
    xp: 0,
    xpNext: 120,
    skillPoints: 1,
    skills: typeof createEmptySkillTree === 'function' ? createEmptySkillTree() : {},
    devUnlockedAll: false,
    repairPrompt: '',

    // Equipment ownership
    ownedMelee: ['rusty_sword'],
    equippedMelee: 'rusty_sword',
    ownedRanged: ['light_xbow'],
    equippedRanged: 'light_xbow',
    activeSlot: 'melee', // 'melee' | 'ranged'
    ownedArmor: ['armor_leather'],
    equippedArmor: 'armor_leather', // null = no armor worn
    barricadeTier: 1,
    ownedTraps: [],

    // Build / Combo / Blessing Tracking
    everBoughtArmor: false,
    everReplacedLeather: false,
    everBoughtCrossbow: false,
    moldyArmorUnlocked: false,
    declinedBlessings: 0,
    blessings: [], // Selected blessing card IDs
    blessingMilestonesDone: [], // [10, 25, 40]
    madnessWaveBuff: null, // Active random buff from Staff of Madness
    madnessUltIndex: 0,    // Rotates each wave (0, 1, 2)
    stats: {
      meleeDmg: 0,
      rangedDmg: 0
    },

    // Player entity
    player: {
      x: CASTLE.x + CASTLE.w / 2,
      y: CASTLE.y + CASTLE.h / 2,
      r: 16,
      hp: 200,
      maxHp: 200,
      speed: 225,
      angle: 0,
      meleeCd: 0,
      rangedCd: 0,
      swingTimer: 0,
      swingDuration: 0.22,
      swingCombo: 1,
      swingDir: 0,
      recoilTimer: 0,
      muzzleFlashTimer: 0,
      repairSoundCd: 0,
      ultReady: true,
      roarTimer: 0,
      roarDir: 0,
      dashCd: 0,
      dashTimer: 0,
      dashActiveTimer: 0,
      dashDuration: 0.18,
      dashDirX: 0,
      dashDirY: 0,
      dashDist: 0,
      dashTrail: [],
      holyBuffTimer: 0,
      invisTimer: 0,
      invisCd: 0,
      bloodPoolTimer: 0,
      bloodPoolTickCd: 0,
      smellyCloudCd: 0,
      mana: 100,
      maxMana: 100,
      stamina: 100,
      maxStamina: 100,
      isBlocking: false,
      rmbCd: 0,
      battleFrenzyTimer: 0,
      shadowHunterBuff: false,
      postDashBuffTimer: 0,
      spellCastCount: 0,
      walkTimer: 0,
      isMoving: false
    },

    // Troop command stance: 'hold' (guard gates) or 'follow' (group around knight)
    troopStance: 'hold',
    maxTroops: 16,
    troops: [],

    gates: createInitialGates(),
    enemies: [],
    dyingEnemies: [],
    projectiles: [],
    bossShockwaves: [],
    groundZones: [], // Poison clouds, Smoke bombs, Arrow slow fields, Fire waves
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

function getEquippedArmorObj() {
  if (!state || !state.equippedArmor) return null;
  return ARMOR_UPGRADES.find(x => x.id === state.equippedArmor) || null;
}

function getPlayerMaxHp() {
  let hp = 160;
  const worn = getEquippedArmorObj();
  if (worn) hp += worn.hpBonus;
  const shieldOk = typeof isShieldActiveInLoadout === 'function'
    ? isShieldActiveInLoadout()
    : state.ownedArmor.includes('shield_battle');
  if (shieldOk) {
    const sh = ARMOR_UPGRADES.find(x => x.id === 'shield_battle');
    if (sh) hp += sh.hpBonus;
  }
  const cBase = typeof getSkillRank === 'function' ? getSkillRank('combat_base') : 0;
  const bBase = typeof getSkillRank === 'function' ? getSkillRank('build_base') : 0;
  hp += (cBase + bBase) * 18;
  if (typeof getBlessingStatMultipliers === 'function') {
    const m = getBlessingStatMultipliers();
    hp = Math.round(hp * m.hpMult);
  }
  return Math.max(60, hp);
}

function getPlayerDamageReduction() {
  let def = 0;
  const worn = getEquippedArmorObj();
  if (worn) def += worn.defBonus;
  const shieldOk = typeof isShieldActiveInLoadout === 'function'
    ? isShieldActiveInLoadout()
    : state.ownedArmor.includes('shield_battle');
  if (shieldOk) {
    const sh = ARMOR_UPGRADES.find(x => x.id === 'shield_battle');
    if (sh) def += sh.defBonus;
  }
  if (state.player && state.player.holyBuffTimer > 0) {
    def += 0.25;
  }
  if (state.player && state.player.isBlocking && shieldOk) {
    const stm = typeof getSkillTreeMultipliers === 'function' ? getSkillTreeMultipliers() : { blockDrBonus: 0 };
    def += 0.50 + (stm.blockDrBonus || 0);
  }
  if (typeof getActiveCombos === 'function') {
    const combos = getActiveCombos();
    if (combos.thornsTank) return 0.88; // Thorns Armor + Battle Shield = minimal damage taken
  }
  if (typeof getBlessingStatMultipliers === 'function') {
    const m = getBlessingStatMultipliers();
    def += m.defBonus;
  }
  return Math.max(0, Math.min(0.90, def));
}

function getPlayerMoveSpeed() {
  let sp = 225;
  if (state.ownedMelee && state.ownedMelee.includes('daggers')) sp *= 1.20;
  if (state.player && state.player.holyBuffTimer > 0) sp *= 1.35;
  if (state.player && state.player.bloodPoolTimer > 0) sp *= 0.85;
  if (state.player && state.player.isBlocking) sp *= 0.65;
  if (typeof getSkillTreeMultipliers === 'function') {
    sp *= getSkillTreeMultipliers().moveSpeedMult;
  }
  if (typeof getBlessingStatMultipliers === 'function') {
    sp *= getBlessingStatMultipliers().speedMult;
  }
  return sp;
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
  const stm = typeof getSkillTreeMultipliers === 'function' ? getSkillTreeMultipliers() : { gateHpMult: 1 };
  return Math.round(tierObj.maxHp * stm.gateHpMult);
}

function getDashMaxCooldown() {
  const stm = typeof getSkillTreeMultipliers === 'function' ? getSkillTreeMultipliers() : { dashCdReduction: 0, spellCdMult: 1 };
  let cd = Math.max(2.5, Number(((DASH_BASE_CD - stm.dashCdReduction) * stm.spellCdMult).toFixed(1)));
  if (typeof getActiveCombos === 'function' && getActiveCombos().bloodLord) {
    cd = Math.max(6.0, cd); // Blood Pool (3.5s invuln) has a balanced minimum cooldown
  }
  return cd;
}

function getDashDistance() {
  const aBase = typeof getSkillRank === 'function' ? getSkillRank('agility_base') : 0;
  let dist = Math.round(DASH_BASE_DIST * (1 + aBase * 0.12));
  if (state && state.blessings && state.blessings.includes('archer_card')) {
    dist = Math.round(dist * 1.25); // Archer Roll travels farther
  }
  return dist;
}

function getNextDashUpgradeCost() {
  const lvl = typeof getSkillRank === 'function' ? getSkillRank('agility_base') : 0;
  const costs = [155, 310, 530, 810, 1190];
  return costs[lvl] || 1190;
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
    drawSize: 65,
    hp: 42,
    dmg: 9,
    speed: 96,
    r: 17,
    gold: 8,
    xp: 10,
    color: '#65a30d',
    armorColor: '#3f6212'
  },
  orc: {
    name: 'Skřetí válečník (Basic Orc)',
    spriteKey: 'basic_orc',
    drawSize: 79,
    hp: 95,
    dmg: 16,
    speed: 74,
    r: 20,
    gold: 14,
    xp: 18,
    color: '#15803d',
    armorColor: '#44403c'
  },
  crossbow_orc: {
    name: 'Skřetí kušostřelec (Crossbowman)',
    spriteKey: 'crossbowman',
    drawSize: 77,
    hp: 75,
    dmg: 14,
    speed: 68,
    r: 19,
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
    drawSize: 110,
    hp: 210,
    dmg: 32,
    speed: 88,
    r: 24,
    gold: 26,
    xp: 32,
    color: '#991b1b',
    armorColor: '#1c1917'
  },
  rogue: {
    name: 'Orc Rogue',
    spriteKey: 'orc_rogue',
    drawSize: 77,
    hp: 52,
    dmg: 36,
    speed: 132,
    r: 17,
    gold: 18,
    xp: 24,
    canClimbWalls: true,
    color: '#166534',
    armorColor: '#1f2937'
  },
  ogre: {
    name: 'Obrněný skřet (Armored Orc)',
    spriteKey: 'armored_orc',
    drawSize: 106,
    hp: 580,
    dmg: 58,
    speed: 52,
    r: 29,
    gold: 60,
    xp: 75,
    color: '#854d0e',
    armorColor: '#27272a'
  },
  warlord_boss: {
    name: 'SKŘETÍ VOJEVŮDCE (BOSS)',
    spriteKey: 'orc_boss',
    drawSize: 151,
    hp: 1650,
    dmg: 95,
    speed: 48,
    r: 36,
    gold: 220,
    xp: 260,
    isBoss: true,
    slamRadius: 165,
    slamCd: 2.0,
    color: '#dc2626',
    armorColor: '#facc15'
  }
};
