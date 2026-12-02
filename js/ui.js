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
  document.getElementById('hud-hp-text').textContent = '';
  const hpWrap = document.getElementById('hud-hp-wrap');
  if (hpWrap) hpWrap.title = `HP ${Math.ceil(p.hp)} / ${p.maxHp}`;
  const hpOrb = document.getElementById('hud-hp-orb-fill');
  if (hpOrb) hpOrb.style.height = `${hpPct}%`;

  const xpPct = Math.max(0, Math.min(100, (state.xp / state.xpNext) * 100));
  document.getElementById('hud-xp-bar').style.width = `${xpPct}%`;
  document.getElementById('hud-lvl-text').textContent = `Úroveň ${state.level}`;
  const xpWrap = document.getElementById('hud-xp-wrap');
  if (xpWrap) xpWrap.title = `XP ${state.xp} / ${state.xpNext}`;
  const xpOrb = document.getElementById('hud-xp-orb-fill');
  if (xpOrb) xpOrb.style.height = `${xpPct}%`;

  const stBar = document.getElementById('hud-stamina-bar');
  if (stBar) stBar.style.width = `${Math.max(0, Math.min(100, ((p.stamina || 0) / (p.maxStamina || 100)) * 100))}%`;
  const mnBar = document.getElementById('hud-mana-bar');
  if (mnBar) mnBar.style.width = `${Math.max(0, Math.min(100, ((p.mana || 0) / (p.maxMana || 100)) * 100))}%`;

  const titleEl = document.getElementById('hud-hero-title');
  if (titleEl && typeof getDynamicHeroTitle === 'function') {
    const tName = getDynamicHeroTitle();
    if (titleEl.textContent !== tName) titleEl.textContent = tName;
  }

  const rmbLabel = document.getElementById('hud-rmb-label');
  if (rmbLabel && typeof getActiveRmbInfo === 'function') {
    const rInfo = getActiveRmbInfo();
    if (rmbLabel.textContent !== rInfo.name) rmbLabel.textContent = rInfo.name;
  }

  const remaining = state.enemiesToSpawn.length + state.enemies.length;
  document.getElementById('hud-wave-title').textContent = `VLNA ${state.wave} / ${state.maxWaves}`;
  document.getElementById('hud-wave-sub').textContent = state.waveActive
    ? `Zbývá skřetů: ${remaining}`
    : 'Pevnost v klidu – připrav se!';

  document.getElementById('hud-gold').textContent = state.gold;
  const killsEl = document.getElementById('hud-kills');
  if (killsEl) killsEl.textContent = state.kills;
  document.getElementById('hud-potions').textContent = state.potions;

  const spBadge = document.getElementById('hud-sp-badge');
  if (state.skillPoints > 0) {
    spBadge.style.display = 'inline-block';
    document.getElementById('hud-sp').textContent = state.skillPoints;
  } else {
    spBadge.style.display = 'none';
  }

  const meleeW = getMeleeWeapon();
  const rangedW = getRangedWeapon();
  document.getElementById('hud-melee-name').textContent = meleeW.name.split(' ')[0];
  document.getElementById('hud-ranged-name').textContent = rangedW.name.split(' ')[0];
  document.getElementById('hud-stance').textContent = state.troopStance === 'hold' ? 'Držet brány' : 'Následovat';

  const meleeIconEl = document.querySelector('#slot-melee .slot-icon');
  if (meleeIconEl && typeof SHOP_ITEM_ICONS !== 'undefined') {
    const mSpec = SHOP_ITEM_ICONS[meleeW.id];
    const mSig = (mSpec && mSpec.img) ? mSpec.img : '⚔️';
    if (meleeIconEl.dataset.sig !== mSig) {
      meleeIconEl.dataset.sig = mSig;
      meleeIconEl.innerHTML = (mSpec && mSpec.img)
        ? `<img src="${mSpec.img}" alt="${meleeW.name}" class="slot-icon-img pixel-art-contain" />`
        : '⚔️';
    }
  }

  const ultSlot = document.getElementById('slot-ult');
  const ultStatus = document.getElementById('hud-ult-status');
  const ultIcon = document.getElementById('hud-ult-icon');
  if (ultSlot && ultStatus) {
    const uInfo = typeof getActiveUltInfo === 'function' ? getActiveUltInfo() : { icon: '🦁', name: 'Řev', desc: 'Bojový řev [R]' };
    ultSlot.classList.toggle('ult-ready', !!p.ultReady);
    ultSlot.classList.toggle('ult-used', !p.ultReady);
    ultSlot.title = uInfo.desc;
    if (ultIcon) {
      const sig = uInfo.img || uInfo.icon;
      if (ultIcon.dataset.sig !== sig) {
        ultIcon.dataset.sig = sig;
        ultIcon.innerHTML = uInfo.img
          ? `<img src="${uInfo.img}" alt="${uInfo.name}" class="slot-icon-img" />`
          : uInfo.icon;
      }
    }
    ultStatus.textContent = p.ultReady ? uInfo.name : 'Použito';
  }

  const dashSlot = document.getElementById('slot-dash');
  const dashStatus = document.getElementById('hud-dash-status');
  const dashIcon = document.getElementById('hud-dash-icon');
  if (dashSlot && dashStatus) {
    const dInfo = typeof getActiveDashInfo === 'function' ? getActiveDashInfo() : { icon: '💨', name: 'Dash', desc: 'Rytířský úskok [SHIFT]' };
    const dashReady = (p.dashCd || 0) <= 0;
    dashSlot.classList.toggle('dash-ready', dashReady);
    dashSlot.classList.toggle('dash-cd', !dashReady);
    dashSlot.title = dInfo.desc;
    if (dashIcon) {
      const sig = dInfo.img || dInfo.icon;
      if (dashIcon.dataset.sig !== sig) {
        dashIcon.dataset.sig = sig;
        dashIcon.innerHTML = dInfo.img
          ? `<img src="${dInfo.img}" alt="${dInfo.name}" class="slot-icon-img" />`
          : dInfo.icon;
      }
    }
    dashStatus.textContent = p.bloodPoolTimer > 0
      ? `${p.bloodPoolTimer.toFixed(1)}s`
      : (dashReady ? dInfo.name : `${p.dashCd.toFixed(1)}s`);
  }

  // Render active combo badges bar (only rebuild DOM if changed)
  const comboBar = document.getElementById('active-combos-bar');
  if (comboBar && typeof getActiveComboBadges === 'function') {
    const badges = getActiveComboBadges();
    const sig = badges.map(b => b.label).join('|');
    if (comboBar.dataset.sig !== sig) {
      comboBar.dataset.sig = sig;
      comboBar.innerHTML = badges.map(b => `<div class="combo-pill ${b.cls}">${b.label}</div>`).join('');
    }
  }

  const minimapWrap = document.getElementById('minimap-wrap');
  if (minimapWrap) {
    minimapWrap.classList.toggle('hidden', !state.ownedTraps.includes('minimap'));
  }

  const promptEl = document.getElementById('context-prompt');
  if (promptEl) {
    if (state.repairPrompt) {
      promptEl.classList.remove('hidden');
      promptEl.textContent = state.repairPrompt;
    } else {
      promptEl.classList.add('hidden');
    }
  }

  const bossWrap = document.getElementById('boss-hp-wrap');
  const bossFill = document.getElementById('boss-hp-fill');
  if (bossWrap && bossFill) {
    const boss = state.enemies.find(e => e.isBoss && e.hp > 0);
    if (boss) {
      bossWrap.classList.remove('hidden');
      bossFill.style.width = `${Math.max(0, Math.min(100, (boss.hp / boss.maxHp) * 100))}%`;
    } else {
      bossWrap.classList.add('hidden');
    }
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

// Shop item icon map (supports pixel-art img paths when available + crisp emoji fallbacks)
const SHOP_ITEM_ICONS = {
  // Melee
  rusty_sword:    { img: 'icons/rusty_sword.png' },
  steel_broad:    { emoji: '⚔️', tint: '#cbd5e1' },
  daggers:        { emoji: '🔪', tint: '#a78bfa' },
  frost_blade:    { emoji: '❄️', tint: '#38bdf8' },
  battle_axe:     { emoji: '🪓', tint: '#f97316' },
  blood_knife:    { emoji: '🩸', tint: '#ef4444' },
  paladin_hammer: { emoji: '🔨', tint: '#facc15' },
  staff_madness:  { emoji: '🪄', tint: '#c084fc' },
  orcbane:        { emoji: '⚔️', tint: '#4ade80' },
  royal_halberd:  { emoji: '🔱', tint: '#fbbf24' },
  // Ranged
  light_xbow:     { emoji: '🏹', tint: '#d6b482' },
  hunting_bow:    { emoji: '🏹', tint: '#4ade80' },
  heavy_arbalest: { emoji: '🎯', tint: '#94a3b8' },
  frost_bow:      { emoji: '❄️', tint: '#60a5fa' },
  repeater_xbow:  { emoji: '⚡', tint: '#fbbf24' },
  multi_ballista: { emoji: '🏹', tint: '#f97316' },
  dragon_cannon:  { emoji: '🔥', tint: '#ef4444' },
  // Armor & Utility
  potion:         { img: 'icons/potion.jpg' },
  armor_leather:  { emoji: '🦺', tint: '#a17449' },
  armor_2:        { emoji: '⛓️', tint: '#cbd5e1' },
  shield_battle:  { emoji: '🛡️', tint: '#60a5fa' },
  armor_thorns:   { emoji: '🌿', tint: '#84cc16' },
  armor_blood_coat: { emoji: '🧥', tint: '#ef4444' },
  armor_paladin:  { emoji: '⚜️', tint: '#fde047' },
  armor_4:        { emoji: '👑', tint: '#fbbf24' },
  // Barricades & Traps
  repair_gates:   { img: 'icons/skill_build_base.jpg' },
  barricade_2:    { emoji: '🪵', tint: '#b45309' },
  barricade_3:    { emoji: '🧱', tint: '#94a3b8' },
  barricade_4:    { emoji: '🛡️', tint: '#cbd5e1' },
  barricade_5:    { img: 'icons/skill_hybrid_runic_fort.jpg' },
  minimap:        { emoji: '🗺️', tint: '#38bdf8' },
  spikes_1:       { emoji: '🪵', tint: '#d97706' },
  spikes_2:       { emoji: '🔷', tint: '#93c5fd' },
  spikes_3:       { emoji: '🩸', tint: '#ef4444' },
  sawmill_1:      { emoji: '⚙️', tint: '#cbd5e1' },
  sawmill_2:      { emoji: '💎', tint: '#38bdf8' },
  runic_mines:    { img: 'icons/skill_hybrid_runic_fort.jpg' },
  castle_banners: { emoji: '🚩', tint: '#f59e0b' },
  // Troops
  soldier:        { emoji: '⚔️', tint: '#60a5fa' },
  archer:         { emoji: '🏹', tint: '#4ade80' },
  shieldbearer:   { emoji: '🛡️', tint: '#38bdf8' },
  knight:         { emoji: '🏇', tint: '#f87171' },
  wizard:         { emoji: '🔮', tint: '#c084fc' }
};

function renderShopIconHtml(iconKey, overrideImg) {
  const spec = SHOP_ITEM_ICONS[iconKey] || {};
  const img = overrideImg || spec.img;
  if (img) {
    return `<div class="shop-item-icon"><img class="shop-item-icon-img" src="${img}" alt="" draggable="false" /></div>`;
  }
  const style = spec.tint ? ` style="color:${spec.tint}"` : '';
  return `<div class="shop-item-icon"><span class="shop-item-emoji"${style}>${spec.emoji || '⚔️'}</span></div>`;
}

function getShopTooltipEl() {
  let tip = document.getElementById('shop-tooltip');
  if (!tip) {
    const win = document.querySelector('.shop-window');
    if (!win) return null;
    tip = document.createElement('div');
    tip.id = 'shop-tooltip';
    tip.className = 'shop-tooltip ornate-panel hidden';
    win.appendChild(tip);
  }
  return tip;
}

function showShopTooltip(info, anchorEl) {
  const tip = getShopTooltipEl();
  const win = document.querySelector('.shop-window');
  if (!tip || !win || !anchorEl) return;

  const iconHtml = info.img
    ? `<img src="${info.img}" alt="" class="st-tip-icon" />`
    : `<span class="st-tip-icon st-tip-emoji">${info.emoji || '⚔️'}</span>`;
  const statsHtml = (info.stats && info.stats.length)
    ? `<div class="shop-tip-stats">${info.stats.map(s => `<span class="shop-stat-chip">${s}</span>`).join('')}</div>`
    : '';
  const statusHtml = info.status
    ? `<div class="st-tip-status ${info.statusCls || 'nopts'}">${info.status}</div>`
    : '';

  tip.className = 'shop-tooltip ornate-panel';
  tip.innerHTML = `
    <div class="st-tip-head">
      ${iconHtml}
      <div class="st-tip-titles">
        <div class="st-tip-name">${info.title}</div>
        <div class="st-tip-tag">${info.tag || ''}</div>
      </div>
    </div>
    ${statsHtml}
    <div class="st-tip-desc">${info.desc || ''}</div>
    ${statusHtml}
  `;

  const wRect = win.getBoundingClientRect();
  const aRect = anchorEl.getBoundingClientRect();
  const tW = tip.offsetWidth;
  const tH = tip.offsetHeight;
  const gap = 10;
  let left = aRect.right - wRect.left + gap;
  if (left + tW > wRect.width - 12) left = aRect.left - wRect.left - gap - tW;
  if (left < 12) left = Math.max(12, Math.min(wRect.width - tW - 12, aRect.left - wRect.left + aRect.width / 2 - tW / 2));
  let top = aRect.top - wRect.top + aRect.height / 2 - tH / 2;
  top = Math.max(52, Math.min(wRect.height - tH - 52, top));
  tip.style.left = `${Math.round(left)}px`;
  tip.style.top = `${Math.round(top)}px`;
}

function hideShopTooltip() {
  const tip = document.getElementById('shop-tooltip');
  if (tip) tip.classList.add('hidden');
}

function bindShopItemTooltip(el, info) {
  el.addEventListener('mouseenter', () => showShopTooltip(info, el));
  el.addEventListener('mouseleave', hideShopTooltip);
}

function renderShopModal() {
  if (!state) return;
  hideShopTooltip();
  document.getElementById('shop-gold').textContent = state.gold;
  document.getElementById('shop-sp').textContent = state.skillPoints;
  document.getElementById('shop-wave-status').textContent = state.waveActive
    ? `Hra pozastavena (Vlna ${state.wave} z 50)`
    : `Příprava před vlnou ${state.wave} z 50`;

  const handNames = { '1h': '1H Zbraň', '2h': '2H Obouruční', 'dagger': 'Dýky' };

  // 1. Melee weapons (clean icon + title rows, full stats on hover tooltip)
  const meleeContainer = document.getElementById('list-melee');
  meleeContainer.innerHTML = '';
  for (const w of MELEE_WEAPONS) {
    const owned = state.ownedMelee.includes(w.id);
    const equipped = state.equippedMelee === w.id;
    const item = document.createElement('div');
    item.className = `shop-item shop-item-compact ${owned ? 'owned' : ''} ${equipped ? 'equipped' : ''}`;
    item.innerHTML = `
      ${renderShopIconHtml(w.id, w.img)}
      <div class="item-info">
        <div class="item-title">${w.name}</div>
      </div>
    `;
    const spec = SHOP_ITEM_ICONS[w.id] || {};
    bindShopItemTooltip(item, {
      title: w.name,
      tag: `ZBRAŇ NABLÍZKO • ${handNames[w.handType] || '1H'}`,
      img: w.img || spec.img,
      emoji: spec.emoji || '⚔️',
      stats: [`⚔️ Útok: ${w.dmg}`, `📏 Dosah: ${w.range}`, `⚡ Rychlost: ${(1 / w.cd).toFixed(1)}/s`],
      desc: w.desc,
      status: equipped ? '✓ Aktuálně vybaveno' : (owned ? 'Vlastněno – klikni VYBAVIT' : `Cena: ${w.cost} 🪙`),
      statusCls: equipped ? 'maxed' : (owned ? 'buy' : (state.gold >= w.cost ? 'nopts' : 'locked'))
    });

    const btn = document.createElement('button');
    if (equipped) {
      btn.className = 'small-buy-btn btn-state-ok';
      btn.textContent = '✓ VYBAVENO';
      btn.disabled = true;
    } else if (owned) {
      btn.className = 'small-buy-btn equip-btn';
      btn.textContent = 'VYBAVIT';
      btn.onclick = () => {
        state.equippedMelee = w.id;
        setWeaponSlot('melee');
        updateHud();
        renderShopModal();
      };
    } else {
      btn.className = 'small-buy-btn';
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

  // 2. Ranged weapons (clean icon + title rows, full stats on hover tooltip)
  const rangedContainer = document.getElementById('list-ranged');
  rangedContainer.innerHTML = '';
  for (const w of RANGED_WEAPONS) {
    const owned = state.ownedRanged.includes(w.id);
    const equipped = state.equippedRanged === w.id;
    const item = document.createElement('div');
    item.className = `shop-item shop-item-compact ${owned ? 'owned' : ''} ${equipped ? 'equipped' : ''}`;
    item.innerHTML = `
      ${renderShopIconHtml(w.id, w.img)}
      <div class="item-info">
        <div class="item-title">${w.name}</div>
      </div>
    `;
    const spec = SHOP_ITEM_ICONS[w.id] || {};
    const stats = [`🏹 Útok: ${w.dmg}${w.shots > 1 ? ` × ${w.shots}` : ''}`, `⚡ Kadence: ${(1 / w.cd).toFixed(1)}/s`];
    if (w.pierce > 1) stats.push(`🎯 Průraz: ${w.pierce}`);
    bindShopItemTooltip(item, {
      title: w.name,
      tag: w.isCrossbow ? 'STŘELNÁ ZBRAŇ • KUŠE' : 'STŘELNÁ ZBRAŇ • LUK / DĚLO',
      img: w.img || spec.img,
      emoji: spec.emoji || '🏹',
      stats,
      desc: w.desc,
      status: equipped ? '✓ Aktuálně vybaveno' : (owned ? 'Vlastněno – klikni VYBAVIT' : `Cena: ${w.cost} 🪙`),
      statusCls: equipped ? 'maxed' : (owned ? 'buy' : (state.gold >= w.cost ? 'nopts' : 'locked'))
    });

    const btn = document.createElement('button');
    if (equipped) {
      btn.className = 'small-buy-btn btn-state-ok';
      btn.textContent = '✓ VYBAVENO';
      btn.disabled = true;
    } else if (owned) {
      btn.className = 'small-buy-btn equip-btn';
      btn.textContent = 'VYBAVIT';
      btn.onclick = () => {
        state.equippedRanged = w.id;
        setWeaponSlot('ranged');
        updateHud();
        renderShopModal();
      };
    } else {
      btn.className = 'small-buy-btn';
      btn.textContent = `Koupit (${w.cost} 🪙)`;
      btn.disabled = state.gold < w.cost;
      btn.onclick = () => {
        if (state.gold >= w.cost) {
          state.gold -= w.cost;
          state.ownedRanged.push(w.id);
          state.equippedRanged = w.id;
          if (w.isCrossbow) state.everBoughtCrossbow = true;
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

  // 3. Armor, Shield, Potion & Movement Spell
  const armorContainer = document.getElementById('list-armor');
  armorContainer.innerHTML = '';

  // Potion purchase row
  const potItem = document.createElement('div');
  potItem.className = 'shop-item';
  potItem.innerHTML = `
    ${renderShopIconHtml('potion')}
    <div class="item-info">
      <div class="item-title">Léčivý lektvar [H] (Máš: ${state.potions})</div>
      <div class="item-desc">Okamžitě vyléčí 60 % maximálního zdraví rytíře.</div>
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

  // Movement spell info row (upgraded via Skill Tree -> Agilita)
  const agilLvl = typeof getSkillRank === 'function' ? getSkillRank('agility_base') : 0;
  const dashInfo = typeof getActiveDashInfo === 'function' ? getActiveDashInfo() : null;
  const dashIconImg = (dashInfo && dashInfo.img) ? dashInfo.img : 'icons/dash.jpg';
  const dashItem = document.createElement('div');
  dashItem.className = `shop-item ${agilLvl >= 5 ? 'owned' : ''}`;
  dashItem.innerHTML = `
    ${renderShopIconHtml('dash', dashIconImg)}
    <div class="item-info">
      <div class="item-title">Pohybový spell [SHIFT] (Agilita ${agilLvl}/5)</div>
      <div class="item-desc">CD: <strong>${getDashMaxCooldown()} s</strong> • Vylepšuj ve Stromu schopností.</div>
    </div>
  `;
  const dashBtn = document.createElement('button');
  dashBtn.className = 'small-buy-btn equip-btn';
  dashBtn.textContent = '⭐ Otevřít Strom';
  dashBtn.onclick = () => {
    if (typeof toggleSkillTreeModal === 'function') toggleSkillTreeModal(true);
  };
  dashItem.appendChild(dashBtn);
  armorContainer.appendChild(dashItem);

  for (const a of ARMOR_UPGRADES) {
    const owned = state.ownedArmor.includes(a.id);
    const equipped = a.isShield ? owned : state.equippedArmor === a.id;
    const displayName = (a.id === 'armor_leather' && state.moldyArmorUnlocked)
      ? '🧀 Plesnivý armor (Ex-Kožená)'
      : a.name.replace(/^🛡️\s*/, '');
    const showInlineHint = a.id === 'armor_leather' && equipped;
    const item = document.createElement('div');
    item.className = `shop-item ${showInlineHint ? '' : 'shop-item-compact'} ${owned ? 'owned' : ''} ${equipped ? 'equipped' : ''}`;
    item.innerHTML = `
      ${renderShopIconHtml(a.id, a.img)}
      <div class="item-info">
        <div class="item-title">${displayName}</div>
        ${showInlineHint ? `<div class="item-desc">+${a.hpBonus} HP, -${Math.round(a.defBonus * 100)} % DMG</div>` : ''}
      </div>
    `;
    const spec = SHOP_ITEM_ICONS[a.id] || {};
    const armorStats = [];
    if (a.hpBonus) armorStats.push(`❤️ +${a.hpBonus} Max HP`);
    if (a.defBonus) armorStats.push(`🛡️ -${Math.round(a.defBonus * 100)} % DMG`);
    if (a.weight) armorStats.push(a.weight === 'heavy' ? '⚖️ Těžká' : '🪶 Lehká');
    bindShopItemTooltip(item, {
      title: displayName,
      tag: a.isShield ? 'DOPLNĚK • ŠTÍT' : 'ZBROJ',
      img: a.img || spec.img,
      emoji: spec.emoji || '🛡️',
      stats: armorStats,
      desc: a.desc,
      status: equipped ? '✓ Aktuálně vybaveno' : (owned ? 'Vlastněno – klikni VYBAVIT' : `Cena: ${a.cost} 🪙`),
      statusCls: equipped ? 'maxed' : (owned ? 'buy' : (state.gold >= a.cost ? 'nopts' : 'locked'))
    });

    const btn = document.createElement('button');
    btn.className = 'small-buy-btn';
    if (a.isShield) {
      if (owned) {
        btn.className = 'small-buy-btn btn-state-ok';
        btn.textContent = '✓ VYBAVENO';
        btn.disabled = true;
      } else {
        btn.textContent = `Koupit (${a.cost} 🪙)`;
        btn.disabled = state.gold < a.cost;
        btn.onclick = () => {
          if (state.gold >= a.cost) {
            state.gold -= a.cost;
            state.ownedArmor.push(a.id);
            state.everBoughtArmor = true;
            recalcStats();
            playSfx('coin');
            updateHud();
            renderShopModal();
          }
        };
      }
    } else if (equipped) {
      btn.textContent = 'SUNDAT';
      btn.className = 'small-buy-btn unequip-btn';
      btn.onclick = () => {
        if (a.isStarterLeather) state.everReplacedLeather = true;
        state.equippedArmor = null;
        recalcStats();
        updateHud();
        renderShopModal();
      };
    } else if (owned) {
      btn.textContent = 'VYBAVIT';
      btn.className = 'small-buy-btn equip-btn';
      btn.onclick = () => {
        if (!a.isStarterLeather) state.everReplacedLeather = true;
        state.equippedArmor = a.id;
        recalcStats();
        updateHud();
        renderShopModal();
      };
    } else {
      btn.textContent = `Koupit (${a.cost} 🪙)`;
      btn.disabled = state.gold < a.cost;
      btn.onclick = () => {
        if (state.gold >= a.cost) {
          state.gold -= a.cost;
          state.ownedArmor.push(a.id);
          state.equippedArmor = a.id;
          state.everBoughtArmor = true;
          if (!a.isStarterLeather) state.everReplacedLeather = true;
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
    ${renderShopIconHtml('repair_gates')}
    <div class="item-info">
      <div class="item-title">Okamžitě opravit všechny 4 brány</div>
      <div class="item-desc">Opraví všechny poškozené nebo prolomené brány na 100 % (nebo drž [F] u brány zdarma).</div>
    </div>
  `;
  const repBtn = document.createElement('button');
  if (missingGateHp <= 1) {
    repBtn.className = 'small-buy-btn btn-state-ok';
    repBtn.textContent = '✓ BRÁNY JSOU 100%';
    repBtn.disabled = true;
  } else {
    repBtn.className = 'small-buy-btn';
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

  const fortUnlocks = typeof getFortUnlockState === 'function' ? getFortUnlockState() : { stoneGates: true, steelGates: true, runicGates: true, spikes2: true, spikes3: true, saws: true, runicMines: true, banners: true, knightTroop: true, wizardTroop: true, shieldbearerTroop: true };
  const fortDiscount = typeof getSkillTreeMultipliers === 'function' ? getSkillTreeMultipliers().fortDiscount : 1;

  for (const b of BARRICADE_TIERS) {
    if (b.level === 1) continue;
    const owned = state.barricadeTier >= b.level;
    const canBuyTier = state.barricadeTier === b.level - 1;
    let treeUnlocked = true;
    let lockReason = '';
    if (b.level === 3 && !fortUnlocks.stoneGates) { treeUnlocked = false; lockReason = '🔒 Vyžaduje BUILD 5/5'; }
    if (b.level === 4 && !fortUnlocks.steelGates) { treeUnlocked = false; lockReason = '🔒 Vyžaduje Architekt / Štít. hradba'; }
    if (b.level === 5 && !fortUnlocks.runicGates) { treeUnlocked = false; lockReason = '🔒 Vyžaduje Královskou citadelu'; }
    const cost = Math.round(b.cost * fortDiscount);

    const item = document.createElement('div');
    item.className = `shop-item ${owned ? 'owned' : ''}`;
    item.innerHTML = `
      ${renderShopIconHtml('barricade_' + b.level)}
      <div class="item-info">
        <div class="item-title">Úroveň ${b.level}: ${b.name}</div>
        <div class="item-desc">${b.desc}</div>
      </div>
    `;
    const btn = document.createElement('button');
    if (owned) {
      btn.className = 'small-buy-btn btn-state-ok';
      btn.textContent = '✓ POSTAVENO';
      btn.disabled = true;
    } else if (!treeUnlocked) {
      btn.className = 'small-buy-btn btn-state-locked';
      btn.textContent = lockReason;
      btn.disabled = true;
    } else {
      btn.className = 'small-buy-btn';
      btn.textContent = canBuyTier ? `Vylepšit (${cost} 🪙)` : `Vyžaduje Úr. ${b.level - 1}`;
      btn.disabled = !canBuyTier || state.gold < cost;
      btn.onclick = () => {
        if (canBuyTier && state.gold >= cost) {
          state.gold -= cost;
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

  // 5. Traps (Gated by BUILD / Runic Fortification)
  const trapContainer = document.getElementById('list-traps');
  trapContainer.innerHTML = '';
  for (const t of TRAP_UPGRADES) {
    const owned = state.ownedTraps.includes(t.id);
    const reqMet = !t.req || state.ownedTraps.includes(t.req);
    let treeUnlocked = true;
    let lockReason = '';
    if ((t.id === 'spikes_2' || t.id === 'castle_banners') && !fortUnlocks.spikes2) { treeUnlocked = false; lockReason = '🔒 BUILD 5/5'; }
    if ((t.id === 'spikes_3' || t.id === 'sawmill_1' || t.id === 'sawmill_2') && !fortUnlocks.saws) { treeUnlocked = false; lockReason = '🔒 Architekt'; }
    if (t.id === 'runic_mines' && !fortUnlocks.runicMines) { treeUnlocked = false; lockReason = '🔒 Runové opevnění'; }
    const cost = t.id === 'minimap' ? t.cost : Math.round(t.cost * fortDiscount);

    const cleanName = t.name.replace(/^(🗺️|💠)\s*/, '');
    const item = document.createElement('div');
    item.className = `shop-item ${owned ? 'owned' : ''}`;
    item.innerHTML = `
      ${renderShopIconHtml(t.id)}
      <div class="item-info">
        <div class="item-title">${cleanName}</div>
        <div class="item-desc">${t.desc}</div>
      </div>
    `;
    const btn = document.createElement('button');
    if (owned) {
      btn.className = 'small-buy-btn btn-state-ok';
      btn.textContent = '✓ INSTALOVÁNO';
      btn.disabled = true;
    } else if (!treeUnlocked) {
      btn.className = 'small-buy-btn btn-state-locked';
      btn.textContent = lockReason;
      btn.disabled = true;
    } else {
      btn.className = 'small-buy-btn';
      btn.textContent = reqMet ? `Koupit (${cost} 🪙)` : 'Vyžaduje předchozí';
      btn.disabled = !reqMet || state.gold < cost;
      btn.onclick = () => {
        if (reqMet && state.gold >= cost) {
          state.gold -= cost;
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

  // 6. Troops (Gated by BUILD: Base 0 -> Soldier/Archer; 5/5 -> Knight; Shieldwall -> Shieldbearer; Architect -> Wizard)
  const hiredTroops = state.troops.filter(t => !t.isWolf);
  document.getElementById('troop-count-text').textContent = `${hiredTroops.length} / ${state.maxTroops}`;
  const healTroopsBtn = document.getElementById('btn-heal-troops');
  healTroopsBtn.className = 'small-buy-btn heal-troops-btn';
  const troopsNeedHeal = state.troops.some(t => t.hp < t.maxHp);
  healTroopsBtn.disabled = !troopsNeedHeal || state.gold < 55;
  healTroopsBtn.onclick = () => {
    if (state.gold >= 55) {
      state.gold -= 55;
      for (const t of state.troops) t.hp = t.maxHp;
      playSfx('levelup');
      updateHud();
      renderShopModal();
    }
  };

  const troopContainer = document.getElementById('list-troops');
  troopContainer.innerHTML = '';
  for (const tr of TROOP_TYPES) {
    const countOfType = hiredTroops.filter(x => x.type === tr.id).length;
    const cost = Math.round(tr.baseCost * fortDiscount);
    let treeUnlocked = true;
    let lockReason = '';
    if (tr.id === 'knight' && !fortUnlocks.knightTroop) { treeUnlocked = false; lockReason = '🔒 BUILD 5/5'; }
    if (tr.id === 'shieldbearer' && !fortUnlocks.shieldbearerTroop) { treeUnlocked = false; lockReason = '🔒 Štítová hradba'; }
    if (tr.id === 'wizard' && !fortUnlocks.wizardTroop) { treeUnlocked = false; lockReason = '🔒 Architekt'; }

    const item = document.createElement('div');
    item.className = 'shop-item';
    item.innerHTML = `
      ${renderShopIconHtml(tr.id)}
      <div class="item-info">
        <div class="item-title">${tr.name} (Najato: ${countOfType})</div>
        <div class="item-desc">HP: ${tr.hp} | Útok: ${tr.dmg} | ${tr.desc}</div>
      </div>
    `;
    const btn = document.createElement('button');
    if (!treeUnlocked) {
      btn.className = 'small-buy-btn btn-state-locked';
      btn.textContent = lockReason;
      btn.disabled = true;
    } else if (hiredTroops.length >= state.maxTroops) {
      btn.className = 'small-buy-btn btn-state-locked';
      btn.textContent = 'PLNÁ POSÁDKA';
      btn.disabled = true;
    } else {
      btn.className = 'small-buy-btn';
      btn.textContent = `Najmout (${cost} 🪙)`;
      btn.disabled = state.gold < cost;
      btn.onclick = () => {
        if (state.gold >= cost && hiredTroops.length < state.maxTroops) {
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

  // 7. Visual Branching RPG Skill Tree (4 Columns x 3 Phases + 3 Hybrid Bridges + Respec)
  renderSkillTreeUI();
}

function renderSkillTreeUI() {
  const board = document.getElementById('skill-tree-board');
  if (!board || typeof SKILL_TREE_NODES === 'undefined') return;

  const titleEl = document.getElementById('tree-hero-title');
  const loadoutEl = document.getElementById('tree-loadout-label');
  const spEl = document.getElementById('tree-sp');
  const shopSpEl = document.getElementById('shop-sp');
  const shopGoldEl = document.getElementById('shop-gold');
  const lvlEl = document.getElementById('tree-lvl');
  const spentEl = document.getElementById('tree-spent');
  const respecBtn = document.getElementById('btn-skill-respec');

  if (titleEl) titleEl.textContent = getDynamicHeroTitle();
  if (loadoutEl) loadoutEl.textContent = getLoadoutLabel();
  if (spEl) spEl.textContent = state.skillPoints;
  if (shopSpEl) shopSpEl.textContent = state.skillPoints;
  if (shopGoldEl) shopGoldEl.textContent = state.gold;
  if (lvlEl) lvlEl.textContent = state.level;
  const spent = getTotalSkillPointsSpent();
  if (spentEl) spentEl.textContent = spent;

  if (respecBtn) {
    const cost = getRespecCost();
    respecBtn.textContent = spent > 0 ? `🔄 Respec (${cost} 🪙)` : '🔄 Respec';
    respecBtn.disabled = spent <= 0 || state.gold < cost;
    respecBtn.onclick = () => {
      if (respecSkillTree()) renderShopModal();
    };
  }

  // Grid placement (8 sub-columns: each branch owns 2, hybrids sit between branches)
  const TIERS = [
    { cls: 'st-tier-p1', label: '1. FÁZE', nodes: [
      ['combat_base', '1 / 3'], ['agility_base', '3 / 5'], ['magic_base', '5 / 7'], ['build_base', '7 / 9']
    ] },
    { cls: 'st-tier-hy', label: 'HYBRID', nodes: [
      ['hybrid_power_dash', '2 / 4'], ['hybrid_druid', '4 / 6'], ['hybrid_runic_fort', '6 / 8']
    ] },
    { cls: 'st-tier-p2', label: '2. FÁZE', nodes: [
      ['combat_fencer', '1 / 2'], ['combat_crusher', '2 / 3'],
      ['agility_acrobat', '3 / 4'], ['agility_marksman', '4 / 5'],
      ['magic_archmage', '5 / 6'], ['magic_runesmith', '6 / 7'],
      ['build_architect', '7 / 8'], ['build_shieldwall', '8 / 9']
    ] },
    { cls: 'st-tier-p3', label: '3. FÁZE', nodes: [
      ['combat_fury', '1 / 3'], ['agility_shadow_hunter', '3 / 5'], ['magic_cataclysm', '5 / 7'], ['build_citadel', '7 / 9']
    ] }
  ];

  function getNodeState(node) {
    const rank = getSkillRank(node.id);
    const maxed = rank >= node.max;
    const exclLocked = isSkillNodeLockedByExclusive(node);
    const unlocked = isSkillNodeUnlocked(node);
    const canBuy = canUpgradeSkillNode(node.id);
    return { rank, maxed, exclLocked, unlocked, canBuy };
  }

  function makeNodeEl(node, gridCol) {
    const st = getNodeState(node);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.id = node.id;
    let cls = `st-node branch-${node.branch} phase-${String(node.phase).replace('.', '-')}`;
    if (st.maxed) cls += ' maxed';
    else if (st.rank > 0) cls += ' invested';
    if (st.exclLocked) cls += ' exclusive-locked';
    else if (!st.unlocked) cls += ' locked';
    else if (st.canBuy) cls += ' available';
    btn.className = cls;
    btn.style.gridColumn = gridCol;
    btn.setAttribute('aria-label', `${node.name} ${st.rank}/${node.max}`);
    if (!st.canBuy) btn.setAttribute('aria-disabled', 'true');

    const iconHtml = node.img
      ? `<img class="st-node-img" src="${node.img}" alt="" draggable="false" />`
      : `<span class="st-node-emoji">${node.icon}</span>`;
    btn.innerHTML = `
      <span class="st-node-frame">${iconHtml}</span>
      <span class="st-node-rank">${st.rank}/${node.max}</span>
      ${st.canBuy ? '<span class="st-node-plus">+</span>' : ''}
    `;

    btn.addEventListener('mouseenter', () => showSkillTooltip(node.id, btn));
    btn.addEventListener('focus', () => showSkillTooltip(node.id, btn));
    btn.addEventListener('mouseleave', hideSkillTooltip);
    btn.addEventListener('blur', hideSkillTooltip);
    btn.onclick = () => {
      if (!canUpgradeSkillNode(node.id)) return;
      if (upgradeSkillNode(node.id)) {
        renderShopModal();
        const fresh = board.querySelector(`.st-node[data-id="${node.id}"]`);
        if (fresh) showSkillTooltip(node.id, fresh);
      }
    };
    return btn;
  }

  board.innerHTML = '';

  // SVG layer for prerequisite connector lines
  const svgNS = 'http://www.w3.org/2000/svg';
  const linkSvg = document.createElementNS(svgNS, 'svg');
  linkSvg.setAttribute('class', 'st-links');
  board.appendChild(linkSvg);

  // Branch headers (BOJ / AGILITA / MAGIE / BUILD)
  const heads = document.createElement('div');
  heads.className = 'st-branch-headers';
  SKILL_TREE_BRANCHES.forEach((br, i) => {
    const h = document.createElement('div');
    h.className = `st-branch-head st-branch-${br.id}`;
    h.style.gridColumn = `${i * 2 + 1} / ${i * 2 + 3}`;
    h.textContent = `${br.icon} ${br.name}`;
    heads.appendChild(h);
  });
  board.appendChild(heads);

  for (const tier of TIERS) {
    const row = document.createElement('div');
    row.className = `st-tier ${tier.cls}`;
    for (const [id, col] of tier.nodes) {
      const node = getSkillNodeById(id);
      if (node) row.appendChild(makeNodeEl(node, col));
    }
    const lbl = document.createElement('div');
    lbl.className = 'st-tier-label';
    lbl.textContent = tier.label;
    row.appendChild(lbl);
    board.appendChild(row);
  }

  // ---- Connector lines between prerequisite nodes ----
  function collectLinks() {
    const links = [];
    for (const node of SKILL_TREE_NODES) {
      if (node.reqAll) {
        for (const [reqId, need] of Object.entries(node.reqAll)) links.push({ from: reqId, to: node.id, need });
      }
      if (node.reqAny) {
        for (const group of node.reqAny) {
          for (const [reqId, need] of Object.entries(group)) links.push({ from: reqId, to: node.id, need });
        }
      }
    }
    return links;
  }

  function drawLinks() {
    if (!board.isConnected) return;
    const bRect = board.getBoundingClientRect();
    if (bRect.width < 10) return;
    linkSvg.setAttribute('width', bRect.width);
    linkSvg.setAttribute('height', bRect.height);
    linkSvg.setAttribute('viewBox', `0 0 ${bRect.width} ${bRect.height}`);
    let paths = '';
    for (const l of collectLinks()) {
      const a = board.querySelector(`.st-node[data-id="${l.from}"]`);
      const b = board.querySelector(`.st-node[data-id="${l.to}"]`);
      if (!a || !b) continue;
      const ra = a.getBoundingClientRect();
      const rb = b.getBoundingClientRect();
      const x1 = ra.left + ra.width / 2 - bRect.left;
      const y1 = ra.bottom - bRect.top + 6;
      const x2 = rb.left + rb.width / 2 - bRect.left;
      const y2 = rb.top - bRect.top - 3;
      const midY = (y1 + y2) / 2;
      const have = getSkillRank(l.from);
      const targetNode = getSkillNodeById(l.to);
      const targetBlocked = targetNode && isSkillNodeLockedByExclusive(targetNode);
      let cls = 'st-link';
      if (targetBlocked) cls += ' blocked';
      else if (have >= l.need) cls += ' met';
      else if (have > 0) cls += ' partial';
      const branch = targetNode ? targetNode.branch : 'hybrid';
      paths += `<path class="${cls} link-${branch}" d="M${x1},${y1} C${x1},${midY} ${x2},${midY} ${x2},${y2}" />`;
      if (cls.includes('met')) {
        paths += `<path class="st-link-arrow met" d="M${x2 - 5},${y2 - 7} L${x2},${y2} L${x2 + 5},${y2 - 7}" />`;
      }
    }
    linkSvg.innerHTML = paths;
  }

  requestAnimationFrame(drawLinks);
  if (typeof ResizeObserver !== 'undefined') {
    if (board._stResizeObs) board._stResizeObs.disconnect();
    board._stResizeObs = new ResizeObserver(() => requestAnimationFrame(drawLinks));
    board._stResizeObs.observe(board);
  }
}

// ---- Skill tree hover tooltip (icon-only nodes) ----
function getSkillTooltipEl() {
  let tip = document.getElementById('st-tooltip');
  if (!tip) {
    const wrap = document.querySelector('.shop-window');
    if (!wrap) return null;
    tip = document.createElement('div');
    tip.id = 'st-tooltip';
    tip.className = 'st-tooltip ornate-panel hidden';
    wrap.appendChild(tip);
  }
  return tip;
}

function describeSkillReqs(node) {
  const lines = [];
  const reqItem = (id, need) => {
    const rn = getSkillNodeById(id);
    const have = getSkillRank(id);
    const ok = have >= need;
    return `<span class="st-req ${ok ? 'ok' : 'no'}">${ok ? '✓' : '✗'} ${rn ? rn.name : id} ${Math.min(have, need)}/${need}</span>`;
  };
  if (node.reqAll) {
    const items = Object.entries(node.reqAll).map(([id, need]) => reqItem(id, need)).join('');
    lines.push(`<div class="st-tip-req"><em>Vyžaduje vše:</em>${items}</div>`);
  }
  if (node.reqAny && node.reqAny.length) {
    const items = node.reqAny.map(group => Object.entries(group).map(([id, need]) => reqItem(id, need)).join('')).join('');
    const label = node.reqAny.length > 1 ? 'Vyžaduje jedno z:' : 'Vyžaduje:';
    lines.push(`<div class="st-tip-req"><em>${label}</em>${items}</div>`);
  }
  if (node.exclusiveWith) {
    const ex = getSkillNodeById(node.exclusiveWith);
    lines.push(`<div class="st-tip-excl">⚔ Vylučuje se s: <strong>${ex ? ex.name : node.exclusiveWith}</strong></div>`);
  }
  return lines.join('');
}

function showSkillTooltip(nodeId, anchorEl) {
  const node = getSkillNodeById(nodeId);
  const tip = getSkillTooltipEl();
  const wrap = document.querySelector('.shop-window');
  if (!node || !tip || !wrap || !anchorEl) return;

  const rank = getSkillRank(node.id);
  const maxed = rank >= node.max;
  const exclLocked = isSkillNodeLockedByExclusive(node);
  const unlocked = isSkillNodeUnlocked(node);
  const canBuy = canUpgradeSkillNode(node.id);

  let phaseTxt = `${node.phase}. FÁZE`;
  if (node.phase === 1.5) phaseTxt = 'HYBRIDNÍ MOST';
  if (node.phase === 2 && node.slot) phaseTxt = `2. FÁZE • VOLBA ${node.slot}`;
  if (node.phase === 3) phaseTxt = '3. FÁZE • FINÁLNÍ PERK';
  const branchTxt = node.branch === 'hybrid' && node.between
    ? node.between.map(b => ({ combat: 'BOJ', agility: 'AGILITA', magic: 'MAGIE', build: 'BUILD' })[b] || b).join(' + ')
    : ({ combat: 'BOJ', agility: 'AGILITA', magic: 'MAGIE', build: 'BUILD' })[node.branch] || node.branch;

  let statusCls = 'locked';
  let statusTxt = '🔒 Zamčeno – splň požadavky';
  if (maxed) { statusCls = 'maxed'; statusTxt = '✓ Maximální úroveň'; }
  else if (exclLocked) { statusCls = 'excl'; statusTxt = '✖ Zvolena druhá cesta'; }
  else if (canBuy) { statusCls = 'buy'; statusTxt = '⭐ Klikni pro vylepšení (−1 bod)'; }
  else if (unlocked) { statusCls = 'nopts'; statusTxt = 'Odemčeno – chybí body schopností'; }

  const pips = Array.from({ length: node.max }, (_, i) => `<span class="st-pip ${i < rank ? 'on' : ''}"></span>`).join('');
  const iconHtml = node.img
    ? `<img src="${node.img}" alt="" class="st-tip-icon" />`
    : `<span class="st-tip-icon st-tip-emoji">${node.icon}</span>`;

  tip.className = `st-tooltip ornate-panel branch-${node.branch}`;
  tip.innerHTML = `
    <div class="st-tip-head">
      ${iconHtml}
      <div class="st-tip-titles">
        <div class="st-tip-name">${node.name}</div>
        <div class="st-tip-tag">${branchTxt} • ${phaseTxt}</div>
      </div>
    </div>
    <div class="st-tip-rankrow"><div class="st-pips">${pips}</div><span class="st-tip-rank">${rank}/${node.max}</span></div>
    <div class="st-tip-desc">${node.desc}</div>
    ${describeSkillReqs(node)}
    <div class="st-tip-status ${statusCls}">${statusTxt}</div>
  `;

  // Position next to the hovered icon, clamped inside the Armory window
  const wRect = wrap.getBoundingClientRect();
  const aRect = anchorEl.getBoundingClientRect();
  const tW = tip.offsetWidth;
  const tH = tip.offsetHeight;
  const gap = 14;
  let left = aRect.right - wRect.left + gap;
  if (left + tW > wRect.width - 14) left = aRect.left - wRect.left - gap - tW;
  if (left < 14) left = Math.max(14, Math.min(wRect.width - tW - 14, aRect.left - wRect.left + aRect.width / 2 - tW / 2));
  let top = aRect.top - wRect.top + aRect.height / 2 - tH / 2;
  top = Math.max(58, Math.min(wRect.height - tH - 58, top));
  tip.style.left = `${Math.round(left)}px`;
  tip.style.top = `${Math.round(top)}px`;
}

function hideSkillTooltip() {
  const tip = document.getElementById('st-tooltip');
  if (tip) tip.classList.add('hidden');
}

function hireTroop(tr) {
  const gateId = state.troops.length % state.gates.length;
  const gate = state.gates[gateId];
  const hpBonus = typeof getSkillTreeMultipliers === 'function' ? getSkillTreeMultipliers().troopPowerMult : 1;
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
    // Ensure new branching skill tree keys exist when loading an older save
    if (typeof createEmptySkillTree === 'function') {
      state.skills = Object.assign(createEmptySkillTree(), state.skills || {});
    }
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

function activateShopTab(tabId) {
  hideShopTooltip();
  hideSkillTooltip();
  document.querySelectorAll('.shop-tab').forEach(b => b.classList.toggle('active', b.dataset.tab === tabId));
  document.querySelectorAll('.tab-pane').forEach(p => p.classList.toggle('active', p.id === tabId));
  if (tabId === 'tab-skills') {
    renderSkillTreeUI();
  }
}

function toggleShopModal(forceState) {
  const modal = document.getElementById('shop-modal');
  const isHidden = modal.classList.contains('hidden');
  const shouldOpen = typeof forceState === 'boolean' ? forceState : isHidden;

  if (shouldOpen) {
    state.paused = true;
    if (typeof clearAllInputs === 'function') clearAllInputs();
    modal.classList.remove('hidden');
    renderShopModal();
  } else {
    state.paused = false;
    if (typeof clearAllInputs === 'function') clearAllInputs();
    hideShopTooltip();
    hideSkillTooltip();
    modal.classList.add('hidden');
  }
  syncBattleMusicState();
}

function toggleSkillTreeModal(forceState) {
  const modal = document.getElementById('shop-modal');
  if (!modal) return;
  const isHidden = modal.classList.contains('hidden');
  const skillPane = document.getElementById('tab-skills');
  const onSkills = skillPane && skillPane.classList.contains('active');

  if (forceState === true) {
    if (isHidden) toggleShopModal(true);
    activateShopTab('tab-skills');
    return;
  }
  if (forceState === false) {
    if (!isHidden) toggleShopModal(false);
    return;
  }
  // Default toggle [K]: open directly onto Skill Tree tab, or close if already viewing it
  if (isHidden) {
    toggleShopModal(true);
    activateShopTab('tab-skills');
  } else if (!onSkills) {
    activateShopTab('tab-skills');
  } else {
    toggleShopModal(false);
  }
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
  showWaveBanner("KNIGHT'S PATH", 'Připrav se nebo klikni na SPUSTIT VLNU 1!');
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
const stOpenBtn = document.getElementById('btn-skill-tree-open');
if (stOpenBtn) {
  stOpenBtn.addEventListener('click', () => {
    if (state && state.running) toggleSkillTreeModal(true);
  });
}
const stShopBtn = document.getElementById('btn-open-tree-from-shop');
if (stShopBtn) {
  stShopBtn.addEventListener('click', () => {
    if (state && state.running) toggleSkillTreeModal(true);
  });
}
const stCloseBtn = document.getElementById('btn-skill-tree-close');
if (stCloseBtn) {
  stCloseBtn.addEventListener('click', () => toggleSkillTreeModal(false));
}
const hudSpBadge = document.getElementById('hud-sp-badge');
if (hudSpBadge) {
  hudSpBadge.style.cursor = 'pointer';
  hudSpBadge.addEventListener('click', () => {
    if (state && state.running) toggleSkillTreeModal(true);
  });
}
document.getElementById('btn-shop-close').addEventListener('click', () => toggleShopModal(false));
document.getElementById('btn-shop-resume').addEventListener('click', () => toggleShopModal(false));

document.querySelectorAll('.shop-tab').forEach(tabBtn => {
  tabBtn.addEventListener('click', () => {
    activateShopTab(tabBtn.dataset.tab);
  });
});

document.getElementById('btn-help').addEventListener('click', () => {
  if (state) state.paused = true;
  syncBattleMusicState();
  document.getElementById('help-modal').classList.remove('hidden');
});

document.getElementById('btn-help-close').addEventListener('click', () => {
  document.getElementById('help-modal').classList.add('hidden');
  if (
    state &&
    document.getElementById('shop-modal').classList.contains('hidden') &&
    document.getElementById('settings-modal').classList.contains('hidden') &&
    document.getElementById('blessing-modal').classList.contains('hidden')
  ) {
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
  if (
    state &&
    document.getElementById('shop-modal').classList.contains('hidden') &&
    document.getElementById('help-modal').classList.contains('hidden') &&
    document.getElementById('blessing-modal').classList.contains('hidden')
  ) {
    state.paused = false;
    syncBattleMusicState();
  }
});

const blessingDeclineBtn = document.getElementById('btn-blessing-decline');
if (blessingDeclineBtn) {
  blessingDeclineBtn.addEventListener('click', () => {
    if (typeof declineBlessing === 'function') declineBlessing();
  });
}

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
  state.player.meleeCd = 0;
  state.player.rangedCd = 0;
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
  state.equippedArmor = 'armor_4';
  state.barricadeTier = BARRICADE_TIERS[BARRICADE_TIERS.length - 1].level;
  state.ownedTraps = TRAP_UPGRADES.map(t => t.id);
  state.devUnlockedAll = true;
  state.skillPoints += 25;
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

const devBlessingBtn = document.getElementById('dev-blessing');
if (devBlessingBtn) {
  devBlessingBtn.addEventListener('click', () => {
    if (!state) return;
    if (!state.running) {
      state.running = true;
      document.getElementById('title-screen').classList.add('hidden');
    }
    if (typeof openBlessingModal === 'function') openBlessingModal();
  });
}

const devAllBlessingsBtn = document.getElementById('dev-all-blessings');
if (devAllBlessingsBtn) {
  devAllBlessingsBtn.addEventListener('click', () => {
    if (!state) return;
    if (!state.running) {
      state.running = true;
      document.getElementById('title-screen').classList.add('hidden');
    }
    if (typeof openDevAllBlessingsModal === 'function') openDevAllBlessingsModal();
  });
}

const devLordBtn = document.getElementById('dev-lord');
if (devLordBtn) {
  devLordBtn.addEventListener('click', () => {
    if (!state) return;
    if (!state.running) {
      state.running = true;
      document.getElementById('title-screen').classList.add('hidden');
    }
    ['royal_halberd'].forEach(id => { if (!state.ownedMelee.includes(id)) state.ownedMelee.push(id); });
    ['dragon_cannon'].forEach(id => { if (!state.ownedRanged.includes(id)) state.ownedRanged.push(id); });
    ['armor_4'].forEach(id => { if (!state.ownedArmor.includes(id)) state.ownedArmor.push(id); });
    state.equippedMelee = 'royal_halberd';
    state.equippedRanged = 'dragon_cannon';
    state.equippedArmor = 'armor_4';
    state.declinedBlessings = Math.max(2, state.declinedBlessings || 0);
    if (!state.blessings.includes('blessing_lord')) state.blessings.push('blessing_lord');
    recalcStats();
    state.player.hp = state.player.maxHp;
    state.player.ultReady = true;
    playSfx('levelup');
    addFloatingText(state.player.x, state.player.y - 42, '👑 BLESSING OF THE LORD AKTIVOVÁN!', '#f97316');
    spawnParticles(state.player.x, state.player.y, '#f97316', 28);
    updateHud();
    if (!document.getElementById('shop-modal').classList.contains('hidden')) renderShopModal();
  });
}

const devMoldyBtn = document.getElementById('dev-moldy');
if (devMoldyBtn) {
  devMoldyBtn.addEventListener('click', () => {
    if (!state) return;
    state.moldyArmorUnlocked = true;
    state.everReplacedLeather = false;
    state.equippedArmor = 'armor_leather';
    recalcStats();
    playSfx('levelup');
    addFloatingText(state.player.x, state.player.y - 36, '🧀 PLESNIVÝ ARMOR ODEMČEN (DEV)!', '#84cc16');
    updateHud();
    if (!document.getElementById('shop-modal').classList.contains('hidden')) renderShopModal();
  });
}

const devArcherBtn = document.getElementById('dev-archer-stat');
if (devArcherBtn) {
  devArcherBtn.addEventListener('click', () => {
    if (!state) return;
    state.stats.rangedDmg = Math.max(10000, (state.stats.meleeDmg || 0) * 9 + 1000);
    playSfx('levelup');
    addFloatingText(state.player.x, state.player.y - 36, '🏹 RANGED DMG > 85% (DEV)!', '#a3e635');
    updateHud();
  });
}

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

let lastTime = performance.now();
let minimapSkip = 0;
let pausedDrawn = false;
function loop(now) {
  const rawDt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (state && state.running && !state.paused) {
    pausedDrawn = false;
    const dt = rawDt * devConfig.speedMult;
    updateGame(dt);
    drawGame();
    minimapSkip = (minimapSkip + 1) % 4;
    if (minimapSkip === 0) drawMinimap();
  } else if (!pausedDrawn) {
    pausedDrawn = true;
    drawGame();
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
