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
  const camX = Math.round(camera.x);
  const camY = Math.round(camera.y);

  ctx.save();
  ctx.translate(-camX, -camY);

  // 1. Blit only the visible 1280x780 slice from pre-scaled 1920x1200 map cache
  if (mapCacheCanvas) {
    ctx.drawImage(mapCacheCanvas, camX, camY, VIEW_W, VIEW_H, camX, camY, VIEW_W, VIEW_H);
  } else if (mapBgLoaded) {
    ctx.drawImage(mapBgImage, 0, 0, W, H);
  } else {
    ctx.fillStyle = '#24301c';
    ctx.fillRect(camX, camY, VIEW_W, VIEW_H);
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
      if (g.runicTimer > 0) {
        ctx.strokeStyle = 'rgba(192, 132, 252, 0.88)';
        ctx.lineWidth = 4;
        ctx.strokeRect(rx - 3, ry - 3, g.w + 6, g.h + 6);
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

  // 6.5 Ground Zones (Poison Clouds, Smoke Bomb, Arrow Slow Field, Lord Fire Waves)
  if (state.groundZones && state.groundZones.length > 0) {
    for (const z of state.groundZones) {
      if (z.delay && z.delay > 0) continue;
      const alpha = Math.max(0, Math.min(1, z.life / z.maxLife));
      ctx.save();
      if (z.type === 'poison_cloud') {
        ctx.fillStyle = `rgba(101, 163, 13, ${0.22 * alpha})`;
        ctx.beginPath();
        ctx.arc(z.x, z.y, z.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(132, 204, 22, ${0.28 * alpha})`;
        ctx.beginPath();
        ctx.arc(z.x, z.y, z.r * 0.58, 0, Math.PI * 2);
        ctx.fill();
      } else if (z.type === 'smoke_bomb') {
        const grad = ctx.createRadialGradient(z.x, z.y, 18, z.x, z.y, z.r);
        grad.addColorStop(0, `rgba(51, 65, 85, ${0.65 * alpha})`);
        grad.addColorStop(0.7, `rgba(100, 116, 139, ${0.42 * alpha})`);
        grad.addColorStop(1, `rgba(148, 163, 184, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(z.x, z.y, z.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = `rgba(203, 213, 225, ${0.45 * alpha})`;
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (z.type === 'thorny_roots') {
        ctx.fillStyle = `rgba(22, 101, 52, ${0.28 * alpha})`;
        ctx.beginPath();
        ctx.arc(z.x, z.y, z.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = `rgba(74, 222, 128, ${0.75 * alpha})`;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (z.type === 'arcane_burst') {
        const prog = 1 - alpha;
        const curR = 16 + prog * (z.r - 16);
        ctx.fillStyle = `rgba(168, 85, 247, ${0.26 * alpha})`;
        ctx.beginPath();
        ctx.arc(z.x, z.y, curR, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = `rgba(216, 180, 254, ${0.9 * alpha})`;
        ctx.lineWidth = 3.5;
        ctx.stroke();
      } else if (z.type === 'arrow_slow') {
        ctx.fillStyle = `rgba(56, 189, 248, ${0.18 * alpha})`;
        ctx.beginPath();
        ctx.arc(z.x, z.y, z.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = `rgba(163, 230, 53, ${0.6 * alpha})`;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([8, 6]);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (z.type === 'fire_wave') {
        ctx.translate(z.x, z.y);
        ctx.rotate(z.angle);
        ctx.strokeStyle = `rgba(249, 115, 22, ${0.9 * alpha})`;
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.arc(-8, 0, z.r, -0.85, 0.85);
        ctx.stroke();
        ctx.strokeStyle = `rgba(253, 224, 71, ${0.85 * alpha})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(-4, 0, z.r - 4, -0.7, 0.7);
        ctx.stroke();
      } else if (z.type === 'lord_fire_ring') {
        ctx.strokeStyle = `rgba(249, 115, 22, ${0.88 * alpha})`;
        ctx.lineWidth = 10 * alpha + 3;
        ctx.beginPath();
        ctx.arc(z.x, z.y, z.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = `rgba(253, 224, 71, ${0.75 * alpha})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(z.x, z.y, Math.max(4, z.r - 8), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // 7. Allied Troops (with walk bob & attack lunge animation)
  for (const t of state.troops) {
    const tBob = Math.sin(t.walkPhase || 0) * 1.8;
    const tAtk = t.attackAnimTimer > 0 ? Math.sin((t.attackAnimTimer / 0.22) * Math.PI) : 0;
    const tLunge = t.ranged ? -tAtk * 3.5 : tAtk * 7;

    ctx.save();
    ctx.translate(t.x + Math.cos(t.angle) * tLunge, t.y + Math.sin(t.angle) * tLunge + tBob);
    if (state.player.holyBuffTimer > 0) {
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.rotate(t.angle + (t.ranged ? 0 : tAtk * 0.45));

    // Weapon/Bow indicator
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(6, 6);
    ctx.lineTo(18 + (t.ranged ? 0 : tAtk * 5), 6 - (t.ranged ? 0 : tAtk * 6));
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

  // 8. Enemies (Animated Walk/Run, Attack Lunges, Recoil, Flinch & Death Tumbles)
  const viewLeft = camera.x - 90;
  const viewRight = camera.x + VIEW_W + 90;
  const viewTop = camera.y - 90;
  const viewBottom = camera.y + VIEW_H + 90;

  // 8a. Dying enemies tumble & fade out smoothly
  if (state.dyingEnemies && state.dyingEnemies.length > 0) {
    for (const de of state.dyingEnemies) {
      if (de.x < viewLeft || de.x > viewRight || de.y < viewTop || de.y > viewBottom) continue;
      const prog = 1 - de.life / de.maxLife;
      const alpha = Math.max(0, 1 - prog);
      const shrink = 1 - prog * 0.48;
      ctx.save();
      ctx.globalAlpha = alpha * 0.85;
      ctx.translate(de.x, de.y);
      ctx.rotate(de.angle - Math.PI / 2 + de.spinDir * prog * 2.1);
      ctx.scale(shrink, shrink);
      const spObj = enemySprites[de.spriteKey] || enemySprites.basic_orc;
      if (spObj && spObj.loaded) {
        const sz = de.drawSize || de.r * 3.8;
        ctx.drawImage(spObj.img, -sz / 2, -sz / 2, sz, sz);
      } else {
        ctx.fillStyle = de.armorColor || '#44403c';
        ctx.beginPath();
        ctx.arc(0, 0, de.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // 8b. Live Enemies with rich procedural animation
  for (const e of state.enemies) {
    if (e.x < viewLeft || e.x > viewRight || e.y < viewTop || e.y > viewBottom) continue;

    // 1) Compute walk/run waddle, hop bounce, and idle breathing
    const wp = e.walkPhase || 0;
    const at = e.animTime || 0;
    let waddle = 0;
    let hop = 0;
    let scaleX = 1;
    let scaleY = 1;

    if (e.isMoving) {
      const waddleAmp = e.isBoss ? 0.11 : (e.type === 'berserker' ? 0.21 : (e.type === 'rogue' || e.type === 'goblin' ? 0.18 : 0.14));
      const hopAmp = e.isBoss ? 3.2 : (e.type === 'ogre' ? 2.8 : (e.type === 'rogue' || e.type === 'goblin' ? 5.2 : 3.8));
      const climbBoost = e.isClimbing ? 1.45 : 1;
      waddle = Math.sin(wp) * waddleAmp * climbBoost;
      hop = Math.abs(Math.sin(wp)) * hopAmp;
      const squash = Math.cos(wp * 2) * (e.isBoss ? 0.055 : 0.07);
      scaleX = 1 + squash;
      scaleY = 1 - squash;
    } else {
      // Subtle rhythmic idle breathing
      const breath = Math.sin(at * 3.8) * 0.035;
      scaleX = 1 + breath;
      scaleY = 1 - breath;
    }

    // 2) Melee attack lunge + swing torso twist
    let lungeOffset = 0;
    let atkTwist = 0;
    let atkSlashProg = 0;
    if (e.attackAnimTimer > 0) {
      const dur = e.attackAnimDur || 0.28;
      const prog = 1 - (e.attackAnimTimer / dur); // 0 -> 1
      const swingSign = e.attackSwingDir || 1;
      if (prog < 0.28) {
        // Quick wind-up pullback
        const w = prog / 0.28;
        lungeOffset = -5 * w;
        atkTwist = -swingSign * 0.34 * w;
        scaleX *= (1 + 0.06 * w);
        scaleY *= (1 - 0.06 * w);
      } else {
        // Explosive forward strike + follow-through
        const s = (prog - 0.28) / 0.72;
        const strikeCurve = Math.sin(s * Math.PI);
        lungeOffset = (e.type === 'berserker' ? 15 : 11) * strikeCurve;
        atkTwist = swingSign * (e.type === 'berserker' ? 0.56 : 0.40) * strikeCurve;
        scaleY *= (1 + 0.12 * strikeCurve);
        scaleX *= (1 - 0.08 * strikeCurve);
        atkSlashProg = s;
      }
    }

    // 3) Crossbowman ranged recoil kickback
    if (e.recoilTimer > 0) {
      const rProg = e.recoilTimer / 0.22;
      lungeOffset -= 8 * rProg;
      scaleX *= (1 + 0.08 * rProg);
      scaleY *= (1 - 0.08 * rProg);
    }

    // 4) Boss Shield-Slam lift & ground smash
    let slamLift = 0;
    if (e.slamAnimTimer > 0) {
      const sp = 1 - (e.slamAnimTimer / 0.32);
      if (sp < 0.45) {
        const up = sp / 0.45;
        slamLift = up * 12;
        scaleX *= (1 + 0.18 * up);
        scaleY *= (1 + 0.18 * up);
      } else {
        const dn = (sp - 0.45) / 0.55;
        const impact = Math.sin(dn * Math.PI);
        scaleX *= (1 + 0.22 * impact);
        scaleY *= (1 - 0.14 * impact);
      }
    }

    // 5) Hit flinch squash & micro-shake
    let shakeX = 0;
    let shakeY = 0;
    if (e.hitAnimTimer > 0) {
      const hp = e.hitAnimTimer / 0.14;
      shakeX = (Math.random() - 0.5) * 5 * hp;
      shakeY = (Math.random() - 0.5) * 5 * hp;
      scaleX *= (1 + 0.16 * hp);
      scaleY *= (1 - 0.14 * hp);
    }

    const drawX = e.x + Math.cos(e.angle) * lungeOffset + shakeX;
    const drawY = e.y + Math.sin(e.angle) * lungeOffset + shakeY;

    ctx.save();
    ctx.translate(e.x, e.y);

    // Dynamic ground shadow (shrinks slightly when hopping, climbing, or boss slamming!)
    const elevFactor = Math.max(0.68, 1 - (hop + slamLift) * 0.028 - (e.isClimbing ? 0.14 : 0));
    ctx.fillStyle = e.isBoss ? 'rgba(220, 38, 38, 0.34)' : 'rgba(0, 0, 0, 0.34)';
    ctx.beginPath();
    ctx.ellipse(0, 4, e.r * 1.08 * elevFactor, e.r * 0.78 * elevFactor, 0, 0, Math.PI * 2);
    ctx.fill();

    // Boss glowing aura ring
    if (e.isBoss) {
      const bossPulse = Math.sin(at * 5) * 2.5;
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.75)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, e.r + 6 + bossPulse, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // Enemy sprite transformed with lunge, hop lift, waddle, twist & squash-stretch
    ctx.save();
    ctx.translate(drawX, drawY - hop - slamLift);
    ctx.rotate(e.angle - Math.PI / 2 + waddle + atkTwist);
    ctx.scale(scaleX, scaleY);

    const spObj = enemySprites[e.spriteKey] || enemySprites.basic_orc;
    if (spObj && spObj.loaded) {
      const climbScale = e.isClimbing ? 1.14 : 1;
      const sz = (e.drawSize || e.r * 3.8) * climbScale;
      if (e.hitFlash > 0) {
        ctx.globalAlpha = 0.68;
      }
      ctx.drawImage(spObj.img, -sz / 2, -sz / 2, sz, sz);
      ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : e.armorColor;
      ctx.beginPath();
      ctx.arc(0, 0, e.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Crisp enemy melee slash arc flash during strike!
    if (atkSlashProg > 0.05 && atkSlashProg < 0.78) {
      const slashAlpha = Math.sin(((atkSlashProg - 0.05) / 0.73) * Math.PI);
      const swingSign = e.attackSwingDir || 1;
      ctx.save();
      ctx.translate(drawX, drawY);
      ctx.rotate(e.angle);
      ctx.strokeStyle = e.type === 'berserker'
        ? `rgba(248, 113, 113, ${0.85 * slashAlpha})`
        : `rgba(254, 240, 138, ${0.75 * slashAlpha})`;
      ctx.lineWidth = e.type === 'ogre' ? 5 : 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, e.r + 12, -0.75 * swingSign, 0.75 * swingSign, swingSign < 0);
      ctx.stroke();
      ctx.restore();
    }

    // Fast hit flash ring instead of expensive ctx.filter
    if (e.hitFlash > 0) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r + 3, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Enemy status rings & indicators (Poison, Slow, Bleed, Burn, Blind, Silence, Debuff)
    if (e.statuses) {
      const st = e.statuses;
      let statusColor = null;
      if (st.poison) statusColor = '#84cc16';
      else if (st.bleed) statusColor = '#dc2626';
      else if (st.burn) statusColor = '#fb923c';
      else if (st.slow) statusColor = '#38bdf8';

      if (statusColor) {
        ctx.strokeStyle = statusColor;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.r + 4, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Lightweight colored status dots (avoids slow Canvas 2D emoji rasterization)
      const dots = [];
      if (st.blind) dots.push('#e2e8f0');
      if (st.silence) dots.push('#a855f7');
      if (st.poison) dots.push('#84cc16');
      if (st.bleed) dots.push('#dc2626');
      if (st.burn) dots.push('#fb923c');
      if (st.slow) dots.push('#38bdf8');
      if (st.statDebuff) dots.push('#f43f5e');
      if (st.stun) dots.push('#facc15');
      if (dots.length > 0) {
        const startX = e.x - ((dots.length - 1) * 7) / 2;
        const dotY = e.y - e.r - 20;
        for (let di = 0; di < dots.length; di++) {
          ctx.fillStyle = dots[di];
          ctx.beginPath();
          ctx.arc(startX + di * 7, dotY, 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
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

  // Blood Lord: Blood Pool transformation (3.5s invulnerable bubbling blood puddle)
  if (p.bloodPoolTimer > 0) {
    const grad = ctx.createRadialGradient(0, 0, 8, 0, 0, 56);
    grad.addColorStop(0, 'rgba(185, 28, 28, 0.92)');
    grad.addColorStop(0.7, 'rgba(153, 27, 27, 0.72)');
    grad.addColorStop(1, 'rgba(127, 29, 29, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else {
  const activeCombos = typeof getActiveCombos === 'function' ? getActiveCombos() : {};
  if (p.invisTimer > 0) {
    ctx.globalAlpha = 0.30;
  }

  // Paladin Holy Enhance Aura
  if (p.holyBuffTimer > 0) {
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, p.r + 9, 0, Math.PI * 2);
    ctx.stroke();
  }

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

  // Subtle ground shadow & archetype aura ring under hero
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.beginPath();
  ctx.ellipse(0, 6, 18, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  let auraColor = null;
  if (activeCombos.blessingLord) auraColor = 'rgba(249, 115, 22, 0.85)';
  else if (activeCombos.moldyArmor) auraColor = 'rgba(132, 204, 22, 0.8)';
  else if (activeCombos.bloodLord) auraColor = 'rgba(220, 38, 38, 0.85)';
  else if (activeCombos.thornsTank) auraColor = 'rgba(244, 63, 94, 0.8)';
  else if (activeCombos.holyEnhance) auraColor = 'rgba(250, 204, 21, 0.78)';
  if (auraColor) {
    ctx.strokeStyle = auraColor;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 4, 22, 16, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Render new modular hand-drawn top-down hero (body + articulated arms + weapons in hands)
  if (isModularHeroReady()) {
    drawModularHero(ctx, p, activeCombos);
  } else {
    // Fallback procedural knight if sprites are still loading
    ctx.save();
    ctx.rotate(p.angle);
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(0, 0, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  }

  // Luminous Animated Melee Slash Trail (always rendered crisp on top!)
  if (p.swingTimer > 0 && state.activeSlot === 'melee') {
    drawMeleeSlashTrail(ctx, p, activeCombos);
  }

  ctx.restore();
  }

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

// --------------------------------------------------------------------------
// MODULAR TOP-DOWN HAND-DRAWN HERO RIG (Body + Left/Right Arms + 1H/2H Grips)
// --------------------------------------------------------------------------
const MODULAR_HERO_SPRITES = {};
(function preloadModularHero() {
  const map = {
    body: 'sprites/hero_body.png',
    // Top-down facing +X: top (-Y) shoulder uses the sleeve curving down-right;
    // bottom (+Y) shoulder uses the sleeve curving up-right.
    armUpper: 'sprites/hero_arm_right.png',
    armLower: 'sprites/hero_arm_left.png'
  };
  for (const [k, src] of Object.entries(map)) {
    const img = new Image();
    img.src = src;
    MODULAR_HERO_SPRITES[k] = img;
  }
})();

function isModularHeroReady() {
  const b = MODULAR_HERO_SPRITES.body;
  const u = MODULAR_HERO_SPRITES.armUpper;
  const l = MODULAR_HERO_SPRITES.armLower;
  return !!(b && u && l && b.complete && u.complete && l.complete && b.naturalWidth > 0);
}

function getModularHandPos(sh, vec, rot) {
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  return {
    x: sh.x + vec.x * c - vec.y * s,
    y: sh.y + vec.x * s + vec.y * c
  };
}

function drawTopDownCape(ctx, p, walkSwing) {
  const armor = state.equippedArmor;
  let capeColor = null;
  let trimColor = null;
  if (armor === 'armor_blood_coat') { capeColor = '#7f1d1d'; trimColor = '#ef4444'; }
  else if (armor === 'armor_paladin') { capeColor = '#e2e8f0'; trimColor = '#facc15'; }
  else if (armor === 'armor_4') { capeColor = '#991b1b'; trimColor = '#f59e0b'; }
  if (!capeColor) return;

  ctx.save();
  ctx.fillStyle = capeColor;
  ctx.strokeStyle = trimColor;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-4, -15);
  ctx.quadraticCurveTo(-18, -18 + walkSwing * 2.5, -24, -10 + walkSwing * 3);
  ctx.lineTo(-27 - Math.abs(walkSwing) * 2, walkSwing * 2.2);
  ctx.lineTo(-24, 10 + walkSwing * 3);
  ctx.quadraticCurveTo(-18, 18 + walkSwing * 2.5, -4, 15);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawShieldAtHand(ctx, handPos, shieldRot, p, activeCombos) {
  ctx.save();
  ctx.translate(handPos.x, handPos.y);
  ctx.rotate(shieldRot);

  if (p.isBlocking) {
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.9)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(4, 0, 17, -1.05, 1.05);
    ctx.stroke();
  }

  ctx.fillStyle = activeCombos.thornsTank ? '#334155' : '#991b1b';
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-4, -11);
  ctx.lineTo(4, -9);
  ctx.lineTo(7, 0);
  ctx.lineTo(4, 9);
  ctx.lineTo(-4, 11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(1, 0, 2.8, 0, Math.PI * 2);
  ctx.fill();

  if (activeCombos.thornsTank) {
    ctx.fillStyle = '#e2e8f0';
    for (const sy of [-7, 0, 7]) {
      ctx.beginPath();
      ctx.moveTo(6, sy - 2);
      ctx.lineTo(12, sy);
      ctx.lineTo(6, sy + 2);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawModularHero(ctx, p, activeCombos) {
  // Uniform 1.5x pixel scale across 48x48 body, 32x32 arms, and 32x32 weapon sprites
  const S = 1.5;
  const walkSwing = p.isMoving ? Math.sin((p.walkTimer || 0) * Math.PI) : 0;
  const breathe = Math.sin(performance.now() * 0.004) * 0.03;

  // Shoulder sockets in hero-local coords (+X = facing direction, -Y = left side, +Y = right side)
  const L_SH = { x: 0.5 * S, y: -12.5 * S };
  const R_SH = { x: 0.5 * S, y: 12.5 * S };
  // Vector from shoulder pivot pixel to peach fist center pixel (at armRot = 0)
  const L_VEC = { x: 14.0 * S, y: 5.0 * S };
  const R_VEC = { x: 14.0 * S, y: -5.0 * S };

  const mw = getMeleeWeapon();
  const rw = getRangedWeapon();
  const isRanged = state.activeSlot === 'ranged';
  const handType = mw.handType || '1h';
  const shieldOk = !isRanged && (typeof isShieldActiveInLoadout === 'function'
    ? isShieldActiveInLoadout()
    : (handType !== '2h' && state.ownedArmor.includes('shield_battle')));

  const combo = p.swingCombo || 1;
  let swingT = 0;
  let swingEase = 0;
  let isSwinging = !isRanged && p.swingTimer > 0;
  if (isSwinging) {
    const dur = p.swingDuration || 0.2;
    swingT = Math.max(0, Math.min(1, 1 - p.swingTimer / dur));
    swingEase = 1 - Math.pow(1 - swingT, 3);
  }

  // Compute body twist, shoulder offsets, and left/right arm rotations per weapon grip!
  let bodyTwist = walkSwing * 0.07;
  let lSh = { x: L_SH.x, y: L_SH.y };
  let rSh = { x: R_SH.x, y: R_SH.y };
  let lArmRot = -0.52 - walkSwing * 0.24;
  let rArmRot = 0.20 + walkSwing * 0.14 + breathe;
  let weaponAngle = 0;
  let weaponMode = isRanged ? 'ranged' : handType;

  if (weaponMode === 'ranged') {
    // Two-handed aiming stance: left arm forward supporting bow/stock, right arm drawing string/trigger
    const recoil = p.recoilTimer > 0 ? (p.recoilTimer / 0.16) * 4.5 : 0;
    lSh = { x: L_SH.x + 2.5 - recoil * 0.5, y: L_SH.y + 1.5 };
    rSh = { x: R_SH.x - 1.5 - recoil * 0.7, y: R_SH.y - 2.0 };
    lArmRot = 0.34 + breathe * 0.5;
    rArmRot = -0.56 - breathe * 0.5;
    bodyTwist = -0.10 + walkSwing * 0.04;
  } else if (weaponMode === '2h') {
    // TWO-HANDED GRIP: Both arms angle inward onto the heavy shaft & cleave together with torso twist!
    if (isSwinging) {
      const halfArc = Math.min(1.42, (mw.arc || 2.2) * 0.54);
      const swingDelta = -combo * halfArc + combo * (halfArc * 2) * swingEase;
      bodyTwist = swingDelta * 0.62;
      const localSwing = swingDelta - bodyTwist;
      lSh = { x: L_SH.x + 5.5, y: L_SH.y + 1.5 };
      rSh = { x: R_SH.x + 2.5, y: R_SH.y - 1.5 };
      lArmRot = 0.34 + localSwing * 0.55;
      rArmRot = -0.58 + localSwing * 0.55;
      weaponAngle = localSwing;
    } else {
      // Ready 2H guard: heavy shaft gripped cleanly in front of chest by both hands
      bodyTwist = 0.14 + walkSwing * 0.06;
      lSh = { x: L_SH.x + 5.5, y: L_SH.y + 1.5 };
      rSh = { x: R_SH.x + 2.5, y: R_SH.y - 1.5 };
      lArmRot = 0.34 + breathe;
      rArmRot = -0.58 - breathe;
    }
  } else if (weaponMode === 'dagger') {
    // DUAL DAGGERS: Both arms forward (left arm offset slightly outward to the left); alternating combo thrusts
    const thrust = isSwinging ? Math.sin(swingT * Math.PI) : 0;
    const rThrust = combo > 0 ? thrust : -thrust * 0.25;
    const lThrust = combo < 0 ? thrust : -thrust * 0.25;
    lSh = { x: L_SH.x + lThrust * 7, y: L_SH.y - 3.0 };
    rSh = { x: R_SH.x + rThrust * 7, y: R_SH.y };
    lArmRot = -0.14 + lThrust * 0.28 - walkSwing * 0.12;
    rArmRot = 0.12 - rThrust * 0.28 + walkSwing * 0.12;
    bodyTwist = (rThrust - lThrust) * 0.16 + walkSwing * 0.06;
  } else {
    // ONE-HANDED GRIP: Right arm wields & swings weapon solo; left arm only shown when holding Battle Shield
    if (isSwinging) {
      const halfArc = Math.min(1.25, (mw.arc || 1.7) * 0.56);
      const swingDelta = -combo * halfArc + combo * (halfArc * 2) * swingEase;
      bodyTwist = swingDelta * 0.16;
      const localSwing = swingDelta - bodyTwist;
      rArmRot = Math.max(-1.05, Math.min(1.05, localSwing * 0.72));
      weaponAngle = localSwing;
      if (shieldOk) {
        lSh = { x: L_SH.x, y: L_SH.y - 2.5 };
        lArmRot = p.isBlocking ? 0.42 : 0.14;
      }
    } else {
      rArmRot = 0.22 + walkSwing * 0.14 + breathe;
      weaponAngle = rArmRot + 0.16;
      if (shieldOk) {
        lSh = { x: L_SH.x, y: L_SH.y - 2.5 };
        lArmRot = p.isBlocking ? 0.46 : 0.14 - walkSwing * 0.08;
      }
    }
  }

  const showLeftArm = (weaponMode === '2h' || weaponMode === 'dagger' || weaponMode === 'ranged' || shieldOk);
  const lHand = getModularHandPos(lSh, L_VEC, lArmRot);
  const rHand = getModularHandPos(rSh, R_VEC, rArmRot);

  // Rotate whole hero assembly toward aim direction (or swingDir mid-swing) + torso twist
  ctx.save();
  const baseFacing = isSwinging ? p.swingDir : p.angle;
  ctx.rotate(baseFacing + bodyTwist);

  const prevSmooth = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;

  // 1. Subtle animated top-down walking boots peeking beneath shoulders during strides
  if (p.isMoving) {
    ctx.fillStyle = '#3b2414';
    ctx.strokeStyle = '#140c06';
    ctx.lineWidth = 1.2;
    const stride = walkSwing * 7;
    ctx.beginPath();
    ctx.ellipse(stride, -8, 5.5, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(-stride, 8, 5.5, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // 2. Flowing cape behind hero for heavy/royal armors
  drawTopDownCape(ctx, p, walkSwing);

  // 3. Draw Left Arm (only when holding a 2H weapon, second weapon, ranged, or shield) & Right Arm
  if (showLeftArm) {
    ctx.save();
    ctx.translate(lSh.x, lSh.y);
    ctx.rotate(lArmRot);
    ctx.drawImage(MODULAR_HERO_SPRITES.armUpper, -8.5 * S, -11.5 * S, 32 * S, 32 * S);
    ctx.restore();
  }

  ctx.save();
  ctx.translate(rSh.x, rSh.y);
  ctx.rotate(rArmRot);
  ctx.drawImage(MODULAR_HERO_SPRITES.armLower, -8.5 * S, -18.5 * S, 32 * S, 32 * S);
  ctx.restore();

  // 4. Draw Hero Body on top of shoulder seams so sleeves blend seamlessly into tunic!
  ctx.drawImage(MODULAR_HERO_SPRITES.body, -23.5 * S, -23.5 * S, 48 * S, 48 * S);

  // 5. Draw Weapons & Shield directly in the exact peach hand coordinates!
  const drawWeaponEnchant = () => {
    if (activeCombos.blessingLord) {
      ctx.shadowColor = '#f97316';
      ctx.shadowBlur = 12;
    } else if (activeCombos.holyEnhance) {
      ctx.shadowColor = '#fde047';
      ctx.shadowBlur = 10;
    }
  };

  if (weaponMode === 'ranged') {
    // Ranged weapon anchored cleanly between supporting left hand and trigger right hand
    ctx.save();
    const midX = (lHand.x + rHand.x) * 0.5;
    const midY = (lHand.y + rHand.y) * 0.5;
    ctx.translate(midX - 10, midY - 2);
    drawRangedWeaponSprite(ctx, rw, p);
    ctx.restore();
  } else if (weaponMode === '2h') {
    // TWO-HANDED: Shaft anchored at rear (right) fist and aligned straight through lead (left) fist!
    const gripAngle = Math.atan2(lHand.y - rHand.y, lHand.x - rHand.x);
    ctx.save();
    drawWeaponEnchant();
    ctx.translate(rHand.x + Math.cos(gripAngle) * 4, rHand.y + Math.sin(gripAngle) * 4);
    ctx.rotate(gripAngle);
    drawSingleMeleeSprite(ctx, mw);
    ctx.restore();

    // Crisp pixel-art finger wrap over shaft at both fists
    for (const hPos of [rHand, lHand]) {
      ctx.save();
      ctx.translate(hPos.x, hPos.y);
      ctx.rotate(gripAngle);
      ctx.fillStyle = '#c88b55';
      ctx.fillRect(-3.5, -3.5, 7, 7);
      ctx.fillStyle = '#f2be8c';
      ctx.fillRect(-2.5, -2.5, 5, 5);
      ctx.restore();
    }
  } else if (weaponMode === 'dagger') {
    // DUAL DAGGERS: One in right fist, one in left fist!
    ctx.save();
    drawWeaponEnchant();
    ctx.translate(rHand.x, rHand.y);
    ctx.rotate(rArmRot + 0.14);
    drawSingleMeleeSprite(ctx, mw);
    ctx.restore();

    ctx.save();
    drawWeaponEnchant();
    ctx.translate(lHand.x, lHand.y);
    ctx.rotate(lArmRot - 0.14);
    drawSingleMeleeSprite(ctx, mw);
    ctx.restore();
  } else {
    // ONE-HANDED: Weapon held solo in right fist + optional Battle Shield in left fist!
    if (shieldOk) {
      drawShieldAtHand(ctx, lHand, p.isBlocking ? 0.08 : (lArmRot - 0.35), p, activeCombos);
    }
    ctx.save();
    drawWeaponEnchant();
    ctx.translate(rHand.x, rHand.y);
    ctx.rotate(weaponAngle);
    drawSingleMeleeSprite(ctx, mw);
    ctx.restore();
  }

  ctx.imageSmoothingEnabled = prevSmooth;
  ctx.restore();
}

// --------------------------------------------------------------------------
// HERO ARMOR SWITCHER, ANIMATED WEAPONS & BATTLE SHIELD RENDERING
// --------------------------------------------------------------------------
function getActiveHeroArmorSprite(activeCombos) {
  if (typeof heroArmorSprites === 'undefined') return heroSprite;
  if (activeCombos && activeCombos.moldyArmor && heroArmorSprites.moldy && heroArmorSprites.moldy.loaded) {
    return heroArmorSprites.moldy;
  }
  const key = state.equippedArmor || 'none';
  if (heroArmorSprites[key] && heroArmorSprites[key].loaded) {
    return heroArmorSprites[key];
  }
  return heroArmorSprites.armor_leather || heroSprite;
}

function drawHeroCape(ctx, p, col, walkBob) {
  const armor = state.equippedArmor;
  let capeColor = null;
  let trimColor = null;
  if (armor === 'armor_blood_coat') {
    capeColor = '#7f1d1d';
    trimColor = '#ef4444';
  } else if (armor === 'armor_paladin') {
    capeColor = '#e2e8f0';
    trimColor = '#facc15';
  } else if (armor === 'armor_4') {
    capeColor = '#991b1b';
    trimColor = '#f59e0b';
  }
  if (!capeColor) return;

  ctx.save();
  const sway = Math.sin((p.walkTimer || 0) * Math.PI) * 3.5;
  ctx.fillStyle = capeColor;
  ctx.strokeStyle = trimColor;
  ctx.lineWidth = 1.5;

  if (col === 0) {
    // Facing down: cape peeks from behind shoulders
    ctx.beginPath();
    ctx.moveTo(-15, -6);
    ctx.lineTo(15, -6);
    ctx.lineTo(19 + sway * 0.4, 21 + walkBob * 0.5);
    ctx.lineTo(-19 + sway * 0.4, 21 + walkBob * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (col === 2) {
    // Facing right: cape streams to the left
    ctx.beginPath();
    ctx.moveTo(-4, -8);
    ctx.lineTo(-20 - Math.abs(sway) * 0.5, 16 + walkBob * 0.4);
    ctx.lineTo(-7, 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (col === 3) {
    // Facing left: cape streams to the right
    ctx.beginPath();
    ctx.moveTo(4, -8);
    ctx.lineTo(20 + Math.abs(sway) * 0.5, 16 + walkBob * 0.4);
    ctx.lineTo(7, 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawHeroShield(ctx, p, activeCombos, walkBob) {
  const shieldOk = typeof isShieldActiveInLoadout === 'function'
    ? isShieldActiveInLoadout()
    : state.ownedArmor.includes('shield_battle');
  if (!shieldOk) return;

  ctx.save();
  const shieldAngle = p.isBlocking ? p.angle : (p.angle - 0.92);
  ctx.rotate(shieldAngle);
  ctx.translate(p.isBlocking ? 23 : 18, walkBob * 0.4);

  if (p.isBlocking) {
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, 18, -1.0, 1.0);
    ctx.stroke();
  }

  // Kite shield silhouette
  ctx.fillStyle = activeCombos.thornsTank ? '#334155' : '#991b1b';
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-5, -10);
  ctx.lineTo(5, -8);
  ctx.lineTo(7, 0);
  ctx.lineTo(5, 8);
  ctx.lineTo(-5, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Steel center boss
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(1, 0, 3, 0, Math.PI * 2);
  ctx.fill();

  // Extra steel spikes on shield when paired with Thorns Armor
  if (activeCombos.thornsTank) {
    ctx.fillStyle = '#e2e8f0';
    for (const sy of [-7, 0, 7]) {
      ctx.beginPath();
      ctx.moveTo(6, sy - 2);
      ctx.lineTo(12, sy);
      ctx.lineTo(6, sy + 2);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawMeleeSlashTrail(ctx, p, activeCombos) {
  const weapon = getMeleeWeapon();
  const dur = p.swingDuration || 0.2;
  const t = Math.max(0, Math.min(1, 1 - p.swingTimer / dur));
  const alpha = Math.max(0, 1 - t * 0.92);
  const combo = p.swingCombo || 1;
  const halfArc = weapon.arc * 0.56;
  const startA = p.swingDir - combo * halfArc;
  const ease = 1 - Math.pow(1 - t, 3);
  const curA = startA + combo * (halfArc * 2) * ease;
  const trailStart = startA + combo * (halfArc * 2) * Math.max(0, ease - 0.58);

  let trailColor = weapon.color || '#e2e8f0';
  if (activeCombos.blessingLord) trailColor = '#f97316';
  else if (activeCombos.holyEnhance) trailColor = '#fde047';

  ctx.save();
  const rOuter = Math.max(30, weapon.range - 4);
  const rInner = Math.max(16, weapon.range - 22);

  // Soft outer glow crescent
  ctx.strokeStyle = trailColor;
  ctx.globalAlpha = alpha * 0.45;
  ctx.lineWidth = rOuter - rInner;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, (rOuter + rInner) / 2, Math.min(trailStart, curA), Math.max(trailStart, curA));
  ctx.stroke();

  // Bright core cutting edge
  ctx.strokeStyle = '#ffffff';
  ctx.globalAlpha = alpha * 0.85;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(0, 0, rOuter - 2, Math.min(trailStart, curA), Math.max(trailStart, curA));
  ctx.stroke();
  ctx.restore();
}

// Custom hand-drawn weapon sprites (32x32 diagonal bottom-left grip -> top-right tip)
const WEAPON_SPRITES = {};
(function preloadWeaponSprites() {
  const map = {
    rusty_sword: 'icons/rusty_sword.png'
  };
  for (const [id, src] of Object.entries(map)) {
    const img = new Image();
    img.src = src;
    WEAPON_SPRITES[id] = img;
  }
})();

function drawSingleMeleeSprite(ctx, w) {
  const id = w.id;
  // Use custom hand-drawn weapon sprite if available (same 1.5x pixel scale = 48px for 32x32 art!)
  const customImg = WEAPON_SPRITES[id];
  if (customImg && customImg.complete && customImg.naturalWidth > 0) {
    ctx.save();
    const prevSmooth = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = false;
    const sz = 48;
    ctx.rotate(Math.PI / 4);
    ctx.drawImage(customImg, -sz * 0.22, -sz * 0.78, sz, sz);
    ctx.imageSmoothingEnabled = prevSmooth;
    ctx.restore();
    return;
  }

  // Drawn pointing right (+X) from grip at (0,0)
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (id === 'daggers') {
    // Sleek shadow dagger (extended reach)
    ctx.fillStyle = '#334155';
    ctx.fillRect(-5, -2, 7, 4);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(1, -5, 3, 10);
    ctx.fillStyle = '#cbd5e1';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(4, -3.5);
    ctx.lineTo(31, 0);
    ctx.lineTo(4, 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    return;
  }

  if (id === 'blood_knife') {
    // Wicked curved crimson blood blade
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(-6, -2.5, 8, 5);
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(1, -6, 3, 12);
    ctx.fillStyle = '#dc2626';
    ctx.strokeStyle = '#450a0a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(4, -4);
    ctx.quadraticCurveTo(18, -7, 30, -1);
    ctx.quadraticCurveTo(18, 4, 4, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Bright blood edge
    ctx.strokeStyle = '#fca5a5';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(6, -3);
    ctx.quadraticCurveTo(18, -5.5, 27, -1);
    ctx.stroke();
    return;
  }

  if (id === 'battle_axe') {
    // Dwarven double-headed battle axe
    ctx.fillStyle = '#78350f';
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 1.3;
    ctx.fillRect(-6, -2.5, 34, 5);
    ctx.strokeRect(-6, -2.5, 34, 5);
    ctx.fillStyle = '#cbd5e1';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.6;
    // Top & bottom crescent blades
    ctx.beginPath();
    ctx.moveTo(16, -3);
    ctx.quadraticCurveTo(24, -17, 32, -11);
    ctx.quadraticCurveTo(28, -4, 28, 0);
    ctx.quadraticCurveTo(28, 4, 32, 11);
    ctx.quadraticCurveTo(24, 17, 16, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    return;
  }

  if (id === 'paladin_hammer') {
    // Massive golden holy warhammer
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-8, -2.5, 34, 5);
    ctx.fillStyle = '#eab308';
    ctx.strokeStyle = '#713f12';
    ctx.lineWidth = 1.8;
    ctx.fillRect(21, -13, 14, 26);
    ctx.strokeRect(21, -13, 14, 26);
    // Glowing rune core
    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(25, -8, 6, 16);
    return;
  }

  if (id === 'staff_madness') {
    // Arcane gnarled staff + pulsing chaos orb
    ctx.fillStyle = '#3b0764';
    ctx.strokeStyle = '#1e1b4b';
    ctx.lineWidth = 1.4;
    ctx.fillRect(-10, -2.5, 38, 5);
    ctx.strokeRect(-10, -2.5, 38, 5);
    const pulse = 7 + Math.sin(performance.now() * 0.01) * 1.5;
    ctx.fillStyle = 'rgba(192, 132, 252, 0.35)';
    ctx.beginPath();
    ctx.arc(32, 0, pulse + 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d946ef';
    ctx.strokeStyle = '#f5d0fe';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(32, 0, pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    return;
  }

  if (id === 'royal_halberd') {
    // Long royal halberd with gold pole + crimson/steel axe blade + spear tip
    ctx.fillStyle = '#92400e';
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 1.3;
    ctx.fillRect(-12, -2, 54, 4);
    ctx.strokeRect(-12, -2, 54, 4);
    // Spear point
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(38, -4);
    ctx.lineTo(54, 0);
    ctx.lineTo(38, 4);
    ctx.closePath();
    ctx.fill();
    // Ornate axe head
    ctx.fillStyle = '#f43f5e';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(25, -2);
    ctx.quadraticCurveTo(34, -18, 42, -10);
    ctx.lineTo(38, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Back spike
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.moveTo(28, 2);
    ctx.lineTo(32, 11);
    ctx.lineTo(36, 2);
    ctx.closePath();
    ctx.fill();
    return;
  }

  if (id === 'frost_blade') {
    // Jagged ice crystal sword
    ctx.fillStyle = '#0c4a6e';
    ctx.fillRect(-6, -2.5, 8, 5);
    ctx.fillStyle = '#7dd3fc';
    ctx.fillRect(1, -8, 4, 16);
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(5, -5);
    ctx.lineTo(16, -6.5);
    ctx.lineTo(24, -4);
    ctx.lineTo(38, 0);
    ctx.lineTo(24, 4);
    ctx.lineTo(16, 6.5);
    ctx.lineTo(5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    return;
  }

  if (id === 'orcbane') {
    // Iconic glowing cyan-white runic broadsword!
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(-7, -2.5, 9, 5);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(1, -10, 4, 20);
    // Glow aura
    ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.beginPath();
    ctx.moveTo(4, -9);
    ctx.lineTo(44, 0);
    ctx.lineTo(4, 9);
    ctx.closePath();
    ctx.fill();
    // Runic blade
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#f0f9ff';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(5, -5.5);
    ctx.lineTo(35, -4);
    ctx.lineTo(44, 0);
    ctx.lineTo(35, 4);
    ctx.lineTo(5, 5.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    return;
  }

  // Default / Rusty Sword / Steel Broadsword
  const isSteel = id === 'steel_broad';
  const len = isSteel ? 34 : 28;
  ctx.fillStyle = '#78350f';
  ctx.fillRect(-6, -2.2, 8, 4.4);
  ctx.fillStyle = isSteel ? '#eab308' : '#78716c';
  ctx.fillRect(1, -7.5, 3.5, 15);
  ctx.fillStyle = isSteel ? '#e2e8f0' : '#a8a29e';
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(4.5, -4);
  ctx.lineTo(len - 5, -3.5);
  ctx.lineTo(len, 0);
  ctx.lineTo(len - 5, 3.5);
  ctx.lineTo(4.5, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawRangedWeaponSprite(ctx, rw, p) {
  const recoil = p.recoilTimer > 0 ? (p.recoilTimer / 0.16) * 7 : 0;
  ctx.translate(14 - recoil, 2);

  if (rw.isBow) {
    // Curved bow (Hunting Bow or Frost Bow)
    const isFrost = !!rw.isFrost;
    ctx.strokeStyle = isFrost ? '#38bdf8' : '#92400e';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(-4, 0, 16, -Math.PI * 0.42, Math.PI * 0.42);
    ctx.stroke();

    // Bowstring (pulls back when ready to fire)
    const pull = p.recoilTimer > 0 ? 0 : 5;
    ctx.strokeStyle = isFrost ? '#e0f2fe' : '#e7e5e4';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, -15);
    ctx.lineTo(-4 - pull, 0);
    ctx.lineTo(0, 15);
    ctx.stroke();

    // Nocked arrow
    if (p.recoilTimer <= 0.04) {
      ctx.strokeStyle = isFrost ? '#67e8f9' : '#d6d3d1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-4 - pull, 0);
      ctx.lineTo(17, 0);
      ctx.stroke();
      ctx.fillStyle = isFrost ? '#e0f2fe' : '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(15, -3);
      ctx.lineTo(22, 0);
      ctx.lineTo(15, 3);
      ctx.closePath();
      ctx.fill();
    }
    return;
  }

  if (rw.id === 'dragon_cannon') {
    // Heavy Dragon Hand Cannon + fiery muzzle flash!
    ctx.fillStyle = '#451a03';
    ctx.fillRect(-6, -3.5, 10, 7);
    ctx.fillStyle = '#7f1d1d';
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2;
    ctx.fillRect(2, -6, 22, 12);
    ctx.strokeRect(2, -6, 22, 12);
    // Flared dragon barrel ring
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(21, -7.5, 5, 15);

    if (p.muzzleFlashTimer > 0) {
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(31, 0, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(26, -7);
      ctx.lineTo(44, 0);
      ctx.lineTo(26, 7);
      ctx.closePath();
      ctx.fill();
    }
    return;
  }

  // Crossbows (Light, Heavy Arbalest, Repeater, Multi-Ballista)
  const isMulti = rw.id === 'multi_ballista';
  const limbSpan = isMulti ? 17 : 13;
  // Wooden/metal stock
  ctx.fillStyle = '#78350f';
  ctx.strokeStyle = '#1c1917';
  ctx.lineWidth = 1.2;
  ctx.fillRect(-6, -2.5, 22, 5);
  ctx.strokeRect(-6, -2.5, 22, 5);
  // Bow prod
  ctx.strokeStyle = rw.color || '#cbd5e1';
  ctx.lineWidth = isMulti ? 3.5 : 2.8;
  ctx.beginPath();
  ctx.moveTo(12, -limbSpan);
  ctx.quadraticCurveTo(18, 0, 12, limbSpan);
  ctx.stroke();
  // String
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(12, -limbSpan);
  ctx.lineTo(3, 0);
  ctx.lineTo(12, limbSpan);
  ctx.stroke();
  // Loaded bolt
  ctx.strokeStyle = rw.color || '#fef08a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(4, 0);
  ctx.lineTo(21, 0);
  ctx.stroke();
}

function drawHeroEquippedWeapon(ctx, p, activeCombos, walkBob) {
  if (state.activeSlot === 'melee') {
    const mw = getMeleeWeapon();
    const combo = p.swingCombo || 1;

    if (mw.id === 'daggers') {
      // Dual Shadow Daggers (both hands, rapid alternating thrusts!)
      const dur = p.swingDuration || 0.16;
      const t = p.swingTimer > 0 ? (1 - p.swingTimer / dur) : 0;
      const thrust = p.swingTimer > 0 ? Math.sin(t * Math.PI) * 16 : 0;

      // Right-hand dagger
      ctx.save();
      ctx.rotate(p.angle + 0.18);
      ctx.translate(15 + (combo > 0 ? thrust : -thrust * 0.25), 9 + walkBob * 0.5);
      drawSingleMeleeSprite(ctx, mw);
      ctx.restore();

      // Left-hand dagger
      ctx.save();
      ctx.rotate(p.angle - 0.18);
      ctx.translate(15 + (combo < 0 ? thrust : -thrust * 0.25), -9 - walkBob * 0.5);
      drawSingleMeleeSprite(ctx, mw);
      ctx.restore();
      return;
    }

    // Full animated melee swing arc!
    let weaponAngle;
    let handDist = 16;
    if (p.swingTimer > 0) {
      const dur = p.swingDuration || 0.2;
      const t = Math.max(0, Math.min(1, 1 - p.swingTimer / dur));
      const ease = 1 - Math.pow(1 - t, 3);
      const halfArc = mw.arc * 0.58;
      weaponAngle = (p.swingDir - combo * halfArc) + combo * (halfArc * 2) * ease;
      handDist = 18 + Math.sin(t * Math.PI) * 6;
    } else {
      // Idle ready pose angled nicely to the side with subtle walk bob
      weaponAngle = p.angle + combo * 0.48 + walkBob * 0.03;
    }

    ctx.save();
    ctx.rotate(weaponAngle);
    ctx.translate(handDist, combo > 0 ? 5 : -5);
    drawSingleMeleeSprite(ctx, mw);
    ctx.restore();
  } else {
    const rw = getRangedWeapon();
    ctx.save();
    ctx.rotate(p.angle);
    drawRangedWeaponSprite(ctx, rw, p);
    ctx.restore();
  }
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