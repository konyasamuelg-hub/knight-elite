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
  if (p.bloodPoolTimer > 0) return; // Blood Pool deals AoE damage instead of swinging

  p.angle = Math.atan2(getMouseWorldY() - p.y, getMouseWorldX() - p.x);
  const m = getBlessingStatMultipliers();
  const combos = getActiveCombos();

  // Blood Lord cards HP cost on attack
  if (!devConfig.godMode) {
    let hpCost = 0;
    if (m.bloodCostPct > 0) hpCost += Math.round(p.hp * m.bloodCostPct);
    if (m.bloodFlatCost > 0) hpCost += m.bloodFlatCost;
    if (hpCost > 0 && p.hp > hpCost + 1) {
      p.hp -= hpCost;
    }
  }

  const activeWeapon = state.activeSlot === 'melee' ? getMeleeWeapon() : getRangedWeapon();
  const stm = typeof getSkillTreeMultipliers === 'function'
    ? getSkillTreeMultipliers()
    : { meleeDmgMult: 1, meleeSpeedMult: 1, meleeArcBonus: 0, meleeKnockbackMult: 1, meleeCritBonus: 0, fencerBleedLvl: 0, crusherStunChance: 0, rangedDmgMult: 1, rangedSpeedMult: 1, rangedPierceBonus: 0, runesmithMagicPct: 0, runesmithManaOnHit: 0 };

  const shadowMult = p.shadowHunterBuff ? 2.5 : 1;
  if (p.shadowHunterBuff) {
    p.shadowHunterBuff = false;
    addFloatingText(p.x, p.y - 34, '🦅 +150 % STÍNOVÝ ZÁSAH!', '#4ade80');
  }

  const critChance = m.critChance + (activeWeapon.critChance || 0) + (state.activeSlot === 'melee' ? stm.meleeCritBonus : 0);
  const isCrit = Math.random() < critChance;

  if (state.activeSlot === 'melee') {
    const weapon = getMeleeWeapon();
    let baseDmg = Math.round(weapon.dmg * stm.meleeDmgMult * m.dmgMult * shadowMult);
    let dmg = isCrit ? baseDmg * 2 : baseDmg;

    p.meleeCd = Math.max(0.08, weapon.cd / (m.attackSpeedMult * stm.meleeSpeedMult));
    p.swingDuration = Math.min(0.26, Math.max(0.13, p.meleeCd * 0.78));
    p.swingTimer = p.swingDuration;
    p.swingCombo = (p.swingCombo || 1) * -1; // Alternate left-to-right & right-to-left swings!
    p.swingDir = p.angle;
    playSfx('swing');

    const effArc = weapon.arc + stm.meleeArcBonus;
    const effKb = (weapon.knockback || 10) * stm.meleeKnockbackMult;

    for (const e of state.enemies) {
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= weapon.range + e.r) {
        let angleDiff = Math.atan2(dy, dx) - p.angle;
        while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
        while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;

        if (Math.abs(angleDiff) <= effArc / 2 || dist < p.r + e.r + 6) {
          damageEnemy(
            e,
            dmg,
            Math.cos(p.angle) * effKb,
            Math.sin(p.angle) * effKb,
            { source: 'melee', isCrit }
          );

          // Fencer: Bleed on fast weapon hit
          if (stm.fencerBleedLvl > 0 && e.hp > 0) {
            applyEnemyStatus(e, 'bleed', 3.5, Math.max(6, Math.round(dmg * 0.16 * stm.fencerBleedLvl)));
          }
          // Crusher: Stun chance on heavy 2H hit
          if (stm.crusherStunChance > 0 && e.hp > 0 && Math.random() < stm.crusherStunChance) {
            applyEnemyStatus(e, 'stun', 1.4);
            addFloatingText(e.x, e.y - e.r - 18, '💫 STUN!', '#facc15');
          }
          // Runesmith: Bonus Magic DMG + Mana restore on weapon hit
          if (stm.runesmithMagicPct > 0 && e.hp > 0) {
            const mDmg = Math.max(4, Math.round(dmg * stm.runesmithMagicPct));
            damageEnemy(e, mDmg, 0, 0, { source: 'melee', color: '#c084fc', silent: true });
            p.mana = Math.min(p.maxMana || 100, (p.mana || 0) + stm.runesmithManaOnHit);
          }

          // Paladin Set (No Crossbow): Bonus Holy DMG on melee hits
          if (combos.holyEnhance && e.hp > 0) {
            const holyBonus = Math.max(4, Math.round(dmg * 0.35));
            damageEnemy(e, holyBonus, 0, 0, { source: 'melee', color: '#fde047', silent: true });
            spawnParticles(e.x, e.y, '#fde047', 4);
          }

          // Frost weapon slow (+ Frost Touch stacks)
          if (weapon.isFrost && e.hp > 0) {
            applyEnemyStatus(e, 'slow', 3.0, combos.frostTouch ? 0.45 : 0.25);
          }
        }
      }
    }

    // Blessing of the Lord: Every autoattack sends a burning Fire Wave (20% base DMG)
    if (combos.blessingLord) {
      spawnLordFireWave(p.x, p.y, p.angle, baseDmg);
    }
  } else {
    const weapon = getRangedWeapon();
    const baseDmg = Math.round(weapon.dmg * stm.rangedDmgMult * m.dmgMult * shadowMult);
    const dmg = isCrit ? baseDmg * 2 : baseDmg;

    p.rangedCd = Math.max(0.08, weapon.cd / (m.attackSpeedMult * stm.rangedSpeedMult));
    p.recoilTimer = 0.16;
    p.muzzleFlashTimer = weapon.splash ? 0.12 : 0.06;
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
        pierce: (weapon.pierce || 1) + stm.rangedPierceBonus,
        splash: weapon.splash || 0,
        color: isCrit ? '#facc15' : weapon.color,
        isFrost: !!weapon.isFrost,
        isCrit: isCrit,
        runesmithMagicPct: stm.runesmithMagicPct,
        runesmithManaOnHit: stm.runesmithManaOnHit,
        source: 'ranged',
        fromEnemy: false,
        fromTroop: false,
        hitIds: new Set(),
        life: 1.5
      });
    }

    // Druid Hybrid: Ranged shots have a chance to summon a Nature Wolf ally!
    if (typeof getSkillRank === 'function') {
      const dLvl = getSkillRank('hybrid_druid');
      if (dLvl > 0 && Math.random() < ([0, 0.10, 0.18, 0.28][dLvl] || 0.28)) {
        summonDruidWolf(p.x, p.y);
      }
    }

    if (combos.blessingLord) {
      spawnLordFireWave(p.x, p.y, p.angle, baseDmg);
    }
  }
}

function damageEnemy(e, dmg, kx = 0, ky = 0, opts = {}) {
  if (e.hp <= 0) return;
  const dealt = Math.max(1, Math.round(dmg));
  e.hp -= dealt;
  e.hitFlash = 0.12;
  e.hitAnimTimer = 0.14;
  e.x += kx;
  e.y += ky;

  // Track melee vs ranged damage for Archer 80%+ unlock
  if (opts.source === 'melee') state.stats.meleeDmg = (state.stats.meleeDmg || 0) + dealt;
  if (opts.source === 'ranged') state.stats.rangedDmg = (state.stats.rangedDmg || 0) + dealt;

  // Player Lifesteal & Frost Touch on hits
  if (!opts.fromTroop) {
    const m = getBlessingStatMultipliers();
    if (m.lifesteal > 0 && !opts.isDot) {
      const heal = Math.max(1, Math.round(dealt * m.lifesteal));
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + heal);
    }
    if (!opts.isDot && getActiveCombos().frostTouch && e.hp > 0) {
      applyEnemyStatus(e, 'slow', 2.5, 0.20);
    }
  }

  if (!opts.silent) playSfx('hit');
  spawnParticles(e.x, e.y, opts.color || '#ef4444', opts.isDot ? 2 : 5);
  const txtColor = opts.color || (opts.isCrit ? '#facc15' : '#fef08a');
  const label = opts.isCrit ? `💥 -${dealt}!` : `-${dealt}`;
  addFloatingText(e.x + (Math.random() - 0.5) * 16, e.y - e.r - 4, label, txtColor);

  if (e.hp <= 0) {
    killEnemy(e);
  }
}

function applyDamageToPlayer(rawDmg, attacker = null) {
  const p = state.player;
  if (devConfig.godMode || p.dashActiveTimer > 0 || p.bloodPoolTimer > 0 || p.invisTimer > 0) {
    return;
  }
  const playerDef = getPlayerDamageReduction();
  const finalDmg = Math.max(1, Math.round(rawDmg * (1 - playerDef)));
  p.hp -= finalDmg;
  playSfx('hit');
  addFloatingText(p.x, p.y - 20, `-${finalDmg}`, '#f87171');
  spawnParticles(p.x, p.y, '#ef4444', 5);

  const combos = getActiveCombos();

  // Thorns Armor + Battle Shield: Every hit on player inflicts stacking Bleed on attacker!
  if (combos.thornsTank && attacker && attacker.hp > 0) {
    const bleedDps = Math.max(12, Math.round(rawDmg * 0.45));
    applyEnemyStatus(attacker, 'bleed', 5.5, bleedDps);
    damageEnemy(attacker, Math.max(6, Math.round(rawDmg * 0.25)), 0, 0, { color: '#dc2626', silent: true });
    addFloatingText(attacker.x, attacker.y - attacker.r - 16, '🩸 KRVÁCENÍ!', '#dc2626');
  }

  // Rogue (Daggers + No Armor): Auto-Invisibility when HP drops to critical (<30%)
  if (combos.rogue && p.hp > 0 && p.hp <= p.maxHp * 0.30 && p.invisCd <= 0) {
    p.invisTimer = 4.5;
    p.invisCd = 18.0;
    playSfx('dash');
    addFloatingText(p.x, p.y - 36, '👻 KRITICKÉ HP: NEVIDITELNOST (4.5s)!', '#a78bfa');
    spawnParticles(p.x, p.y, '#a78bfa', 18);
  }
}

function killEnemy(e) {
  state.kills++;
  const stm = typeof getSkillTreeMultipliers === 'function' ? getSkillTreeMultipliers() : { goldMult: 1 };
  const goldMult = stm.goldMult * getBlessingStatMultipliers().goldMult;
  const goldEarned = Math.round(e.gold * goldMult);

  // Válečný běs (Combat Phase 3): kills during Battle Frenzy heal 8% Max HP!
  if (state.player && state.player.battleFrenzyTimer > 0) {
    const heal = Math.max(4, Math.round(state.player.maxHp * 0.08));
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + heal);
  }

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
  if (e.isBoss) {
    playSfx('boss_death');
  }

  // Spawn death tumble/fade animation
  if (!state.dyingEnemies) state.dyingEnemies = [];
  if (state.dyingEnemies.length < 40) {
    const pushA = e.angle + Math.PI + (Math.random() - 0.5) * 0.8;
    state.dyingEnemies.push({
      x: e.x,
      y: e.y,
      vx: Math.cos(pushA) * (55 + Math.random() * 45),
      vy: Math.sin(pushA) * (55 + Math.random() * 45),
      angle: e.angle,
      spinDir: Math.random() < 0.5 ? 1 : -1,
      spriteKey: e.spriteKey,
      drawSize: e.drawSize || e.r * 3.8,
      r: e.r,
      armorColor: e.armorColor,
      life: 0.34,
      maxLife: 0.34
    });
  }
}

function gainXp(amount) {
  state.xp += amount;
  while (state.xp >= state.xpNext) {
    state.xp -= state.xpNext;
    state.level++;
    state.skillPoints++;
    // Tuned 50-wave XP curve -> ~18-22 skill points across a full 50-wave run
    state.xpNext = Math.round(95 + state.level * 60 + state.level * state.level * 14);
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
  const m = getBlessingStatMultipliers();
  const combos = getActiveCombos();
  const stm = typeof getSkillTreeMultipliers === 'function'
    ? getSkillTreeMultipliers()
    : { manaRegenMult: 1, blockStaminaMult: 1, repairRateMult: 1, trapDmgMult: 1, trapMagicBonus: 0 };

  // Mana & Stamina regeneration
  p.mana = Math.min(p.maxMana || 100, (p.mana || 0) + (8 * stm.manaRegenMult) * dt);
  if (p.isBlocking) {
    p.stamina = Math.max(0, (p.stamina || 0) - (16 * stm.blockStaminaMult) * dt);
    if (p.stamina <= 0) p.isBlocking = false;
  } else {
    p.stamina = Math.min(p.maxStamina || 100, (p.stamina || 0) + 7 * dt);
  }

  // Passive HP regeneration from armor_4 or blessings (or Dev God Mode)
  if (devConfig.godMode) {
    p.hp = p.maxHp;
  } else {
    const regen = (state.equippedArmor === 'armor_4' ? 6 : 0) + (m.hpRegenBonus || 0);
    if (regen > 0 && p.hp < p.maxHp) {
      p.hp = Math.min(p.maxHp, p.hp + regen * dt);
    }
  }

  // Gate regeneration (Tier 5 Runic Gates OR Build Phase 3: Královská citadela) + Runic Fortification aura timer
  const gateRegen = (state.barricadeTier >= 5 ? 15 : 0) + (typeof getSkillRank === 'function' && getSkillRank('build_citadel') > 0 ? 12 : 0);
  for (const g of state.gates) {
    if (gateRegen > 0 && g.hp > 0 && g.hp < g.maxHp) {
      g.hp = Math.min(g.maxHp, g.hp + gateRegen * dt);
    }
    if (g.runicTimer > 0) g.runicTimer = Math.max(0, g.runicTimer - dt);
  }

  // Player movement: physical Knight Dodge Lunge vs normal WASD movement
  let playerMoved = false;
  if (p.dashActiveTimer > 0) {
    playerMoved = true;
    const dur = p.dashDuration || 0.18;
    const prevFrac = 1 - p.dashActiveTimer / dur;
    p.dashActiveTimer = Math.max(0, p.dashActiveTimer - dt);
    const nextFrac = 1 - p.dashActiveTimer / dur;

    // Ease-out quadratic curve: strong initial burst, smooth deceleration at landing
    const easePrev = 1 - (1 - prevFrac) * (1 - prevFrac);
    const easeNext = 1 - (1 - nextFrac) * (1 - nextFrac);
    const stepDist = (easeNext - easePrev) * (p.dashDist || getDashDistance());

    p.dashTrail.push({ x: p.x, y: p.y, alpha: 0.45 });
    if (p.dashTrail.length > 6) p.dashTrail.shift();

    p.x += p.dashDirX * stepDist;
    p.y += p.dashDirY * stepDist;
    resolveWallCollisions(p, true);

    // Power Dash (Warrior OR Hybrid Boj+Agilita): knock back enemies and deal scaled weapon DMG
    if (p.dashType === 'power_dash') {
      const pdLvl = typeof getSkillRank === 'function' ? getSkillRank('hybrid_power_dash') : 0;
      const dmgRatio = pdLvl > 0 ? ([0.15, 0.25, 0.40, 0.60][pdLvl] || 0.60) : 0.15;
      const dashDmg = Math.max(6, Math.round(getPlayerBaseDamage() * dmgRatio));
      const mw = getMeleeWeapon();
      for (const e of state.enemies) {
        if (e.hp <= 0 || (p.dashHitSet && p.dashHitSet.has(e))) continue;
        const d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d <= p.r + e.r + 24) {
          if (p.dashHitSet) p.dashHitSet.add(e);
          const nx = d > 1 ? (e.x - p.x) / d : p.dashDirX;
          const ny = d > 1 ? (e.y - p.y) / d : p.dashDirY;
          damageEnemy(e, dashDmg, nx * 68, ny * 68, { color: '#fb923c' });
          if (pdLvl > 0 && e.hp > 0) {
            if (mw && mw.handType === 'dagger') applyEnemyStatus(e, 'bleed', 4.0, Math.max(8, Math.round(dashDmg * 0.4)));
            if (mw && mw.handType === '2h') applyEnemyStatus(e, 'stun', 1.3);
          }
          resolveWallCollisions(e, true);
        }
      }
    }

    if (Math.random() < 0.6) {
      spawnParticles(p.x, p.y, p.dashType === 'power_dash' ? '#fb923c' : '#94a3b8', 1);
    }
  } else {
    let mx = 0;
    let my = 0;
    if (keys['w'] || keys['arrowup']) my -= 1;
    if (keys['s'] || keys['arrowdown']) my += 1;
    if (keys['a'] || keys['arrowleft']) mx -= 1;
    if (keys['d'] || keys['arrowright']) mx += 1;

    if (mx !== 0 || my !== 0) {
      playerMoved = true;
      const len = Math.hypot(mx, my);
      const moveSpd = getPlayerMoveSpeed();
      p.x += (mx / len) * moveSpd * dt;
      p.y += (my / len) * moveSpd * dt;
      resolveWallCollisions(p, true); // Player cannot pass through intact barricades
    }
  }

  // Smelly Feet (Moldy Armor + Smelly Feet card): Leave stacking poison cloud trail!
  p.isMoving = playerMoved;
  if (playerMoved) {
    p.walkTimer = (p.walkTimer || 0) + dt * 7.5;
  } else {
    p.walkTimer = 0;
  }

  if (p.smellyCloudCd > 0) p.smellyCloudCd -= dt;
  if (combos.smellyFeet && playerMoved && p.smellyCloudCd <= 0) {
    p.smellyCloudCd = 0.28;
    const baseDmg = getPlayerBaseDamage();
    state.groundZones.push({
      type: 'poison_cloud',
      x: p.x,
      y: p.y,
      r: 46,
      life: 4.2,
      maxLife: 4.2,
      tickCd: 0.08,
      tickDmg: Math.max(4, Math.round(baseDmg * 0.16)),
      poisonDps: Math.max(6, Math.round(baseDmg * 0.22))
    });
  }

  // Blood Lord Blood Pool: Invulnerable for 3.5s, deals 15% base DMG ticks to enemies in pool!
  if (p.bloodPoolTimer > 0) {
    p.bloodPoolTimer = Math.max(0, p.bloodPoolTimer - dt);
    p.bloodPoolTickCd -= dt;
    if (p.bloodPoolTickCd <= 0) {
      p.bloodPoolTickCd = 0.35;
      const poolDmg = Math.max(5, Math.round(getPlayerBaseDamage() * 0.15));
      for (const e of state.enemies) {
        if (e.hp <= 0) continue;
        if (Math.hypot(e.x - p.x, e.y - p.y) <= 56 + e.r) {
          damageEnemy(e, poolDmg, 0, 0, { color: '#dc2626', silent: true });
        }
      }
      spawnParticles(p.x + (Math.random() - 0.5) * 32, p.y + (Math.random() - 0.5) * 32, '#dc2626', 2);
    }
  }

  updateCamera();
  p.angle = Math.atan2(getMouseWorldY() - p.y, getMouseWorldX() - p.x);
  if (p.meleeCd > 0) p.meleeCd = Math.max(0, p.meleeCd - dt);
  if (p.rangedCd > 0) p.rangedCd = Math.max(0, p.rangedCd - dt);
  if (p.swingTimer > 0) p.swingTimer = Math.max(0, p.swingTimer - dt);
  if (p.recoilTimer > 0) p.recoilTimer = Math.max(0, p.recoilTimer - dt);
  if (p.muzzleFlashTimer > 0) p.muzzleFlashTimer = Math.max(0, p.muzzleFlashTimer - dt);
  if (p.roarTimer > 0) p.roarTimer -= dt;
  if (p.dashCd > 0) p.dashCd = Math.max(0, p.dashCd - dt);
  if (p.dashTimer > 0) p.dashTimer -= dt;
  if (p.repairSoundCd > 0) p.repairSoundCd -= dt;
  if (p.holyBuffTimer > 0) p.holyBuffTimer = Math.max(0, p.holyBuffTimer - dt);
  if (p.invisTimer > 0) p.invisTimer = Math.max(0, p.invisTimer - dt);
  if (p.invisCd > 0) p.invisCd = Math.max(0, p.invisCd - dt);
  if (p.rmbCd > 0) p.rmbCd = Math.max(0, p.rmbCd - dt);
  if (p.battleFrenzyTimer > 0) p.battleFrenzyTimer = Math.max(0, p.battleFrenzyTimer - dt);
  if (p.postDashBuffTimer > 0) p.postDashBuffTimer = Math.max(0, p.postDashBuffTimer - dt);

  const curSlotCd = state.activeSlot === 'ranged' ? (p.rangedCd || 0) : (p.meleeCd || 0);
  if (mouse.down && curSlotCd <= 0 && p.bloodPoolTimer <= 0) {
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

  if (nearestDamagedGate) {
    state.repairPrompt = `Drž [F] pro opravu: ${nearestDamagedGate.name} (${Math.ceil(nearestDamagedGate.hp)}/${nearestDamagedGate.maxHp} HP)`;
    if (keys['f']) {
      const wasBroken = nearestDamagedGate.hp <= 0;
      const repairRate = 115 * stm.repairRateMult;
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
    state.repairPrompt = '';
  }

  // Rotate saw traps & damage enemies near gates (scaled by Architect + Runic Fortification!)
  const trapScale = stm.trapDmgMult * (1 + stm.trapMagicBonus);
  const sawDps = getSawDps() * trapScale;
  const spikeDps = getSpikeDps() * trapScale;
  const hasRunicMines = state.ownedTraps.includes('runic_mines');
  const runicMineDps = hasRunicMines ? 48 * trapScale : 0;
  for (const g of state.gates) {
    g.sawAngle += dt * 7;
    if (sawDps > 0 || runicMineDps > 0) {
      const sawPos = getGateSawPosition(g);
      for (const e of state.enemies) {
        if (Math.hypot(e.x - sawPos.x, e.y - sawPos.y) <= e.r + 28) {
          if (sawDps > 0) {
            e.hp -= sawDps * dt;
            if (Math.random() < 0.25) spawnParticles(e.x, e.y, '#f87171', 1);
          }
          if (runicMineDps > 0 && e.hp > 0) {
            e.hp -= runicMineDps * dt;
            applyEnemyStatus(e, 'slow', 1.2, 0.30);
            if (Math.random() < 0.2) spawnParticles(e.x, e.y, '#a855f7', 1);
          }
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

  // Update Ground Zones (Poison Clouds, Smoke Bomb, Arrow Slow, Fire Waves)
  updateGroundZones(dt);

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

  // Update Particles, Dying Enemies, Boss Shockwaves & Floating Texts
  if (!state.dyingEnemies) state.dyingEnemies = [];
  for (let i = state.dyingEnemies.length - 1; i >= 0; i--) {
    const de = state.dyingEnemies[i];
    de.x += de.vx * dt;
    de.y += de.vy * dt;
    de.vx *= Math.pow(0.08, dt);
    de.vy *= Math.pow(0.08, dt);
    de.life -= dt;
    if (de.life <= 0) state.dyingEnemies.splice(i, 1);
  }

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

  // Throttle per-frame HUD DOM updates to ~12 Hz to prevent layout stuttering
  state._hudTimer = (state._hudTimer || 0) - dt;
  if (state._hudTimer <= 0) {
    state._hudTimer = 0.08;
    updateHud();
  }
}

function updateTroops(dt) {
  const stm = typeof getSkillTreeMultipliers === 'function' ? getSkillTreeMultipliers() : { troopPowerMult: 1 };
  const warlordMult = stm.troopPowerMult * (state.ownedTraps.includes('castle_banners') ? 1.2 : 1);
  const holyActive = state.player.holyBuffTimer > 0;
  const holySpeedMult = holyActive ? 1.35 : 1;
  const holyAtkSpeedMult = holyActive ? 1.40 : 1;

  for (let i = state.troops.length - 1; i >= 0; i--) {
    const t = state.troops[i];
    if (t.isWolf) {
      t.lifeTimer = (t.lifeTimer || 0) - dt;
      if (t.lifeTimer <= 0) {
        spawnParticles(t.x, t.y, '#4ade80', 8);
        state.troops.splice(i, 1);
        continue;
      }
    }
    if (t.hp <= 0) {
      spawnParticles(t.x, t.y, '#60a5fa', 10);
      state.troops.splice(i, 1);
      continue;
    }

    if (t.attackCd > 0) t.attackCd -= dt;
    if (t.attackAnimTimer > 0) t.attackAnimTimer = Math.max(0, t.attackAnimTimer - dt);
    const prevTx = t.x;
    const prevTy = t.y;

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
        t.attackCd = t.cd / holyAtkSpeedMult;
        t.attackAnimTimer = 0.22;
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
            fromTroop: true,
            hitIds: new Set(),
            life: 1.4
          });
        } else {
          damageEnemy(nearestEnemy, dmg, Math.cos(t.angle) * 6, Math.sin(t.angle) * 6, { fromTroop: true });
        }
      }
    } else if (!t.ranged && nearestEnemy && minDist < 130 && isInsideCourtyard(nearestEnemy.x, nearestEnemy.y)) {
      // Melee troops engage nearby enemies that breached into the courtyard
      const dx = nearestEnemy.x - t.x;
      const dy = nearestEnemy.y - t.y;
      const d = Math.hypot(dx, dy);
      t.angle = Math.atan2(dy, dx);
      t.x += (dx / d) * t.speed * holySpeedMult * dt;
      t.y += (dy / d) * t.speed * holySpeedMult * dt;
    } else {
      // Move toward assigned post inside courtyard
      const dx = anchorX - t.x;
      const dy = anchorY - t.y;
      const d = Math.hypot(dx, dy);
      if (d > 8) {
        t.angle = Math.atan2(dy, dx);
        t.x += (dx / d) * t.speed * holySpeedMult * dt;
        t.y += (dy / d) * t.speed * holySpeedMult * dt;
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
    const tMoved = Math.hypot(t.x - prevTx, t.y - prevTy);
    if (tMoved > 0.2) {
      t.walkPhase = (t.walkPhase || 0) + tMoved * 0.22;
    }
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

  playSfx('boss_slam');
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

  // Damage & knockback player if inside shockwave radius (unless mid-dodge / invuln)
  const bossDmg = Math.round(boss.dmg * getEnemyDamageMult(boss));
  const troopDmgMult = p.holyBuffTimer > 0 ? 0.65 : 1.0;
  const gateDmgMult = getBlessingStatMultipliers().gateDmgTakenMult;
  const pDist = Math.hypot(p.x - boss.x, p.y - boss.y);
  if (pDist <= radius + p.r && p.dashActiveTimer <= 0 && p.bloodPoolTimer <= 0 && p.invisTimer <= 0) {
    applyDamageToPlayer(bossDmg, boss);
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
      t.hp -= Math.round(bossDmg * troopDmgMult);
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
      g.hp = Math.max(0, g.hp - Math.round(bossDmg * gateDmgMult));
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
  const playerUntargetable = p.invisTimer > 0 || p.bloodPoolTimer > 0;
  const troopDmgMult = p.holyBuffTimer > 0 ? 0.65 : 1.0;
  const gateDmgMult = getBlessingStatMultipliers().gateDmgTakenMult;

  for (const e of state.enemies) {
    if (e.hp <= 0) continue;
    const prevX = e.x;
    const prevY = e.y;
    e.animTime = (e.animTime || 0) + dt;
    if (e.hitFlash > 0) e.hitFlash -= dt;
    if (e.hitAnimTimer > 0) e.hitAnimTimer = Math.max(0, e.hitAnimTimer - dt);
    if (e.attackCd > 0) e.attackCd -= dt;
    if (e.attackAnimTimer > 0) e.attackAnimTimer = Math.max(0, e.attackAnimTimer - dt);
    if (e.recoilTimer > 0) e.recoilTimer = Math.max(0, e.recoilTimer - dt);
    if (e.slamAnimTimer > 0) e.slamAnimTimer -= dt;
    if (e.stepDustCd > 0) e.stepDustCd -= dt;

    updateEnemyStatuses(e, dt);
    if (e.hp <= 0) continue;

    const spdMult = getEnemySpeedMult(e);
    const dmgMult = getEnemyDamageMult(e);
    const effSpeed = e.speed * spdMult;
    const effDmg = Math.max(1, Math.round(e.dmg * dmgMult));
    const isSilenced = !!(e.statuses && e.statuses.silence);
    const isBlinded = !!(e.statuses && e.statuses.blind);
    const isStunned = !!(e.statuses && e.statuses.stun);

    // Stunned (Crusher 2H / Shield Bash / Power Dash): completely immobilized!
    if (isStunned) {
      e.isMoving = false;
      continue;
    }

    // Blind & Confusion (Rogue Smoke Bomb / Chaos Vortex): wander aimlessly and cannot attack!
    if (isBlinded) {
      const wa = e.statuses.blind.wanderAngle;
      e.angle = wa;
      e.x += Math.cos(wa) * effSpeed * 0.55 * dt;
      e.y += Math.sin(wa) * effSpeed * 0.55 * dt;
      resolveWallCollisions(e, true);
      continue;
    }

    const gate = state.gates[e.targetGateId] || state.gates[0];
    const inside = isInsideCourtyard(e.x, e.y);

    // If outside and gate is still intact, march to the gate and smash it
    const distToPlayer = playerUntargetable ? Infinity : Math.hypot(p.x - e.x, p.y - e.y);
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
    if (!playerUntargetable && distToPlayer <= e.r + p.r + 8) {
      e.angle = Math.atan2(p.y - e.y, p.x - e.x);
      if (e.attackCd <= 0) {
        if (e.isBoss && !isSilenced) {
          triggerBossShieldSlam(e);
        } else {
          e.attackCd = 0.75;
          e.attackAnimDur = 0.28;
          e.attackAnimTimer = 0.28;
          e.attackSwingDir = (e.attackSwingDir || 1) * -1;
          applyDamageToPlayer(effDmg, e);
        }
      }
    } else if (nearestTroop && troopDist <= e.r + 14 + 8) {
      e.angle = Math.atan2(nearestTroop.y - e.y, nearestTroop.x - e.x);
      if (e.attackCd <= 0) {
        if (e.isBoss && !isSilenced) {
          triggerBossShieldSlam(e);
        } else {
          e.attackCd = 0.75;
          e.attackAnimDur = 0.28;
          e.attackAnimTimer = 0.28;
          e.attackSwingDir = (e.attackSwingDir || 1) * -1;
          nearestTroop.hp -= Math.round(effDmg * troopDmgMult);
          spawnParticles(nearestTroop.x, nearestTroop.y, '#f87171', 4);
        }
      }
    } else if (!e.canClimbWalls && !inside && gate.hp > 0) {
      // March toward target gate barricade
      if (distToGateEdge <= e.r + 14) {
        // Bash the barricade!
        e.angle = Math.atan2(gate.y - e.y, gate.x - e.x);
        if (e.attackCd <= 0) {
          if (e.isBoss && !isSilenced) {
            triggerBossShieldSlam(e);
          } else {
            e.attackCd = 0.75;
            e.attackAnimDur = 0.28;
            e.attackAnimTimer = 0.28;
            e.attackSwingDir = (e.attackSwingDir || 1) * -1;
            let citadelDr = 1.0;
            if (typeof getSkillRank === 'function' && getSkillRank('build_citadel') > 0 && getDistanceToGateBox(p.x, p.y, gate) <= 150 && (keys['f'] || p.isBlocking || isShieldActiveInLoadout())) {
              citadelDr = 0.45;
            }
            const gDmg = Math.max(1, Math.round(effDmg * gateDmgMult * citadelDr));
            gate.hp = Math.max(0, gate.hp - gDmg);
            playSfx('hit');
            spawnParticles(e.x + Math.cos(e.angle) * e.r, e.y + Math.sin(e.angle) * e.r, '#a16207', 4);
            // Iron/Steel gate reflection when Build Shieldwall is unlocked
            if (state.barricadeTier >= 4 && typeof getSkillRank === 'function' && getSkillRank('build_shieldwall') > 0) {
              damageEnemy(e, Math.max(4, Math.round(gDmg * 0.25)), 0, 0, { color: '#94a3b8', silent: true });
            }
          }
        }
        // Spikes & Runic Fortification hurt enemies bashing the gate
        const gateAuraDps = spikeDps + (gate.runicTimer > 0 ? (gate.runicDps || 20) : 0);
        if (gateAuraDps > 0) {
          e.hp -= gateAuraDps * dt;
          if (gate.runicTimer > 0 && Math.random() < 0.2) spawnParticles(e.x, e.y, '#a855f7', 1);
          if (e.hp <= 0) {
            killEnemy(e);
            continue;
          }
        }
      } else {
        const dx = gate.x - e.x;
        const dy = gate.y - e.y;
        e.angle = Math.atan2(dy, dx);
        e.x += (dx / Math.max(1, distToGateCenter)) * effSpeed * dt;
        e.y += (dy / Math.max(1, distToGateCenter)) * effSpeed * dt;
      }
    } else {
      // Gate is broken OR enemy is inside courtyard -> chase nearest target (player or troop)
      let targetX = p.x;
      let targetY = p.y;
      let targetDist = distToPlayer;

      if (nearestTroop && (playerUntargetable || troopDist < distToPlayer * 0.85)) {
        targetX = nearestTroop.x;
        targetY = nearestTroop.y;
        targetDist = troopDist;
      } else if (playerUntargetable) {
        // Player is invisible / Blood Pool & no troops -> roam toward courtyard center
        targetX = CASTLE.x + CASTLE.w / 2;
        targetY = CASTLE.y + CASTLE.h / 2;
        targetDist = Math.hypot(targetX - e.x, targetY - e.y);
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
      const moveSpeed = e.isClimbing ? effSpeed * 0.68 : effSpeed;

      if (e.ranged && !isSilenced && targetDist <= e.range && inside && (!playerUntargetable || nearestTroop)) {
        if (e.attackCd <= 0) {
          e.attackCd = 1.25;
          e.recoilTimer = 0.22;
          state.projectiles.push({
            x: e.x,
            y: e.y,
            vx: Math.cos(e.angle) * 340,
            vy: Math.sin(e.angle) * 340,
            r: 4,
            dmg: effDmg,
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

    // Update procedural walk animation phase & footstep dust
    const moved = Math.hypot(e.x - prevX, e.y - prevY);
    e.isMoving = moved > 0.2;
    if (e.isMoving) {
      const strideRate = e.isBoss ? 0.11 : (e.type === 'ogre' ? 0.13 : (e.type === 'rogue' || e.type === 'goblin' ? 0.22 : 0.17));
      e.walkPhase = (e.walkPhase || 0) + moved * strideRate;
      if ((e.isBoss || e.type === 'ogre' || e.type === 'berserker' || e.isClimbing) && (e.stepDustCd || 0) <= 0) {
        e.stepDustCd = e.isBoss ? 0.22 : 0.34;
        if (state.particles.length < 260) {
          state.particles.push({
            x: e.x + (Math.random() - 0.5) * e.r * 0.9,
            y: e.y + e.r * 0.4,
            vx: (Math.random() - 0.5) * 18,
            vy: (Math.random() - 0.5) * 18,
            r: e.isBoss ? 4.2 : 2.6,
            color: e.isClimbing ? '#94a3b8' : '#78716c',
            life: 0.26,
            maxLife: 0.26
          });
        }
      }
    }
  }
}

function updateProjectiles(dt) {
  const p = state.player;
  const troopDmgMult = p.holyBuffTimer > 0 ? 0.65 : 1.0;
  const combos = getActiveCombos();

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
      // Check hit on player (dodging, blood pool, or invisibility ignores projectiles)
      if (p.dashActiveTimer <= 0 && p.bloodPoolTimer <= 0 && p.invisTimer <= 0 && Math.hypot(pr.x - p.x, pr.y - p.y) <= p.r + pr.r) {
        applyDamageToPlayer(pr.dmg, null);
        state.projectiles.splice(i, 1);
        continue;
      }
      // Check hit on allied troops
      let hitTroop = false;
      for (const t of state.troops) {
        if (Math.hypot(pr.x - t.x, pr.y - t.y) <= 13 + pr.r) {
          t.hp -= Math.round(pr.dmg * troopDmgMult);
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
          const dmgOpts = { source: pr.source, isCrit: pr.isCrit, fromTroop: pr.fromTroop };
          if (pr.splash > 0) {
            // Area of effect explosion (Dragon Cannon / Archmage)
            spawnParticles(pr.x, pr.y, pr.color, 18);
            for (const other of state.enemies) {
              if (Math.hypot(pr.x - other.x, pr.y - other.y) <= pr.splash + other.r) {
                damageEnemy(other, pr.dmg, 0, 0, dmgOpts);
                if (pr.isFrost && other.hp > 0) applyEnemyStatus(other, 'slow', 3.0, combos.frostTouch ? 0.45 : 0.25);
              }
            }
            pr.pierce = 0;
          } else {
            damageEnemy(e, pr.dmg, (pr.vx / 600) * 6, (pr.vy / 600) * 6, dmgOpts);
            if (pr.runesmithMagicPct > 0 && e.hp > 0) {
              damageEnemy(e, Math.max(3, Math.round(pr.dmg * pr.runesmithMagicPct)), 0, 0, { source: 'ranged', color: '#c084fc', silent: true });
              p.mana = Math.min(p.maxMana || 100, (p.mana || 0) + (pr.runesmithManaOnHit || 0));
            }
            if (pr.isFrost && e.hp > 0) applyEnemyStatus(e, 'slow', 3.0, combos.frostTouch ? 0.45 : 0.25);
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
  const completedWave = state.wave;
  state.waveActive = false;
  stopBattleMusic();
  state.player.ultReady = true;
  const waveBonus = 45 + completedWave * 15;
  state.gold += waveBonus;
  playSfx('levelup');
  saveProgressToLocal();

  if (completedWave >= state.maxWaves) {
    triggerEndModal(true);
    return;
  }

  startPrepMusic();
  showWaveBanner(`VLNA ${completedWave} UBRÁNĚNA!`, `Bonus za obranu pevnosti: +${waveBonus} 🪙. Otevři Zbrojnici [SPACE]!`);
  state.wave++;
  updateHud();

  // Offer Blessing cards after Wave 10, 25, and 40!
  if ((completedWave === 10 || completedWave === 25 || completedWave === 40) && !state.blessingMilestonesDone.includes(completedWave)) {
    openBlessingModal(completedWave);
  }
}
