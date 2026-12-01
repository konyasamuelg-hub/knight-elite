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

  document.getElementById('hud-melee-name').textContent = getMeleeWeapon().name.split(' ')[0];
  document.getElementById('hud-ranged-name').textContent = getRangedWeapon().name.split(' ')[0];
  document.getElementById('hud-stance').textContent = state.troopStance === 'hold' ? 'Držet brány' : 'Následovat';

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

  // Movement spell info row (upgraded via Skill Tree -> Agilita)
  const agilLvl = typeof getSkillRank === 'function' ? getSkillRank('agility_base') : 0;
  const dashItem = document.createElement('div');
  dashItem.className = `shop-item ${agilLvl >= 5 ? 'owned' : ''}`;
  dashItem.innerHTML = `
    <div class="item-info">
      <div class="item-title">✨ Pohybový spell [SHIFT] (Agilita ${agilLvl} / 5)</div>
      <div class="item-desc">Aktuální cooldown: <strong>${getDashMaxCooldown()} s</strong> | Vylepšuješ ve <strong>Stromu dovedností → AGILITA</strong> (zkracuje CD, přidává i-frames i Power Dash).</div>
    </div>
  `;
  const dashBtn = document.createElement('button');
  dashBtn.className = 'small-buy-btn equip-btn';
  dashBtn.textContent = '⭐ Otevřít Strom';
  dashBtn.onclick = () => {
    const skillTab = document.querySelector('.shop-tab[data-tab="tab-skills"]');
    if (skillTab) skillTab.click();
  };
  dashItem.appendChild(dashBtn);
  armorContainer.appendChild(dashItem);

  for (const a of ARMOR_UPGRADES) {
    const owned = state.ownedArmor.includes(a.id);
    const equipped = a.isShield ? owned : state.equippedArmor === a.id;
    const displayName = (a.id === 'armor_leather' && state.moldyArmorUnlocked)
      ? '🧀 Plesnivý armor (Ex-Kožená)'
      : a.name;
    const item = document.createElement('div');
    item.className = `shop-item ${owned ? 'owned' : ''} ${equipped ? 'equipped' : ''}`;
    item.innerHTML = `
      <div class="item-info">
        <div class="item-title">${displayName}</div>
        <div class="item-desc">${a.desc}</div>
      </div>
    `;
    const btn = document.createElement('button');
    btn.className = 'small-buy-btn';
    if (a.isShield) {
      if (owned) {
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
    } else if (!treeUnlocked) {
      btn.textContent = lockReason;
      btn.disabled = true;
    } else {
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
    } else if (!treeUnlocked) {
      btn.textContent = lockReason;
      btn.disabled = true;
    } else {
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
      <div class="item-info">
        <div class="item-title">${tr.name} (Najato: ${countOfType})</div>
        <div class="item-desc">HP: ${tr.hp} | Útok: ${tr.dmg} | ${tr.desc}</div>
      </div>
    `;
    const btn = document.createElement('button');
    btn.className = 'small-buy-btn';
    if (!treeUnlocked) {
      btn.textContent = lockReason;
      btn.disabled = true;
    } else if (hiredTroops.length >= state.maxTroops) {
      btn.textContent = 'PLNÁ POSÁDKA';
      btn.disabled = true;
    } else {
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
  const spentEl = document.getElementById('tree-spent');
  const respecBtn = document.getElementById('btn-skill-respec');

  if (titleEl) titleEl.textContent = getDynamicHeroTitle();
  if (loadoutEl) loadoutEl.textContent = getLoadoutLabel();
  if (spEl) spEl.textContent = state.skillPoints;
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

  function makeNodeEl(node) {
    const rank = getSkillRank(node.id);
    const maxed = rank >= node.max;
    const exclLocked = isSkillNodeLockedByExclusive(node);
    const unlocked = isSkillNodeUnlocked(node);
    const canBuy = canUpgradeSkillNode(node.id);

    const btn = document.createElement('button');
    btn.type = 'button';
    let cls = `st-node branch-${node.branch}`;
    if (maxed) cls += ' maxed';
    else if (rank > 0) cls += ' invested';
    if (exclLocked) cls += ' exclusive-locked';
    else if (!unlocked) cls += ' locked';
    else if (canBuy) cls += ' available';
    btn.className = cls;
    btn.disabled = !canBuy;

    let statusTxt = '🔒 Zamčeno';
    if (maxed) statusTxt = '✓ MAX';
    else if (exclLocked) statusTxt = '✖ Zvolena druhá cesta';
    else if (canBuy) statusTxt = '⭐ Klikni (+1 bod)';
    else if (unlocked) statusTxt = 'Odemčeno (0 ⭐)';

    btn.innerHTML = `
      <div class="st-node-top">
        <span class="st-node-name">${node.icon} ${node.name}</span>
        <span class="st-node-rank">${rank}/${node.max}</span>
      </div>
      <div class="st-node-desc">${node.desc}</div>
      <div class="st-node-status">${statusTxt}</div>
    `;
    btn.onclick = () => {
      if (upgradeSkillNode(node.id)) {
        renderShopModal();
      }
    };
    return btn;
  }

  board.innerHTML = '';

  // Branch Headers (BOJ - AGILITA - MAGIE - BUILD)
  const heads = document.createElement('div');
  heads.className = 'st-branch-headers';
  for (const br of SKILL_TREE_BRANCHES) {
    const h = document.createElement('div');
    h.className = `st-branch-head st-branch-${br.id}`;
    h.textContent = `${br.icon} ${br.name}`;
    heads.appendChild(h);
  }
  board.appendChild(heads);

  // Phase 1
  const d1 = document.createElement('div');
  d1.className = 'st-phase-divider';
  d1.textContent = '1. FÁZE — Základní výcvik (0/5)';
  board.appendChild(d1);

  const row1 = document.createElement('div');
  row1.className = 'st-row-4';
  for (const id of ['combat_base', 'agility_base', 'magic_base', 'build_base']) {
    row1.appendChild(makeNodeEl(getSkillNodeById(id)));
  }
  board.appendChild(row1);

  // Hybrid Bridges
  const dh = document.createElement('div');
  dh.className = 'st-phase-divider';
  dh.textContent = 'HYBRIDNÍ MOSTY — Vyžadují 3 body v obou sousedních větvích (0/3)';
  board.appendChild(dh);

  const rowH = document.createElement('div');
  rowH.className = 'st-row-hybrids';
  for (const id of ['hybrid_power_dash', 'hybrid_druid', 'hybrid_runic_fort']) {
    rowH.appendChild(makeNodeEl(getSkillNodeById(id)));
  }
  board.appendChild(rowH);

  // Phase 2 (Exclusive A vs B per column)
  const d2 = document.createElement('div');
  d2.className = 'st-phase-divider';
  d2.textContent = '2. FÁZE — Exkluzivní specializace Volba A / Volba B (0/3)';
  board.appendChild(d2);

  const row2 = document.createElement('div');
  row2.className = 'st-row-4';
  const pairs = [
    ['combat_fencer', 'combat_crusher'],
    ['agility_acrobat', 'agility_marksman'],
    ['magic_archmage', 'magic_runesmith'],
    ['build_architect', 'build_shieldwall']
  ];
  for (const [idA, idB] of pairs) {
    const pairDiv = document.createElement('div');
    pairDiv.className = 'st-pair';
    pairDiv.appendChild(makeNodeEl(getSkillNodeById(idA)));
    pairDiv.appendChild(makeNodeEl(getSkillNodeById(idB)));
    row2.appendChild(pairDiv);
  }
  board.appendChild(row2);

  // Phase 3 (Ultimate Capstone Perks)
  const d3 = document.createElement('div');
  d3.className = 'st-phase-divider';
  d3.textContent = '3. FÁZE — Finální Ultimate Perk (0/1)';
  board.appendChild(d3);

  const row3 = document.createElement('div');
  row3.className = 'st-row-4';
  for (const id of ['combat_fury', 'agility_shadow_hunter', 'magic_cataclysm', 'build_citadel']) {
    row3.appendChild(makeNodeEl(getSkillNodeById(id)));
  }
  board.appendChild(row3);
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

function toggleShopModal(forceState) {
  const modal = document.getElementById('shop-modal');
  const isHidden = modal.classList.contains('hidden');
  const shouldOpen = typeof forceState === 'boolean' ? forceState : isHidden;

  if (shouldOpen) {
    state.paused = true;
    if (typeof clearAllInputs === 'function') clearAllInputs();
    renderShopModal();
    modal.classList.remove('hidden');
  } else {
    state.paused = false;
    if (typeof clearAllInputs === 'function') clearAllInputs();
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