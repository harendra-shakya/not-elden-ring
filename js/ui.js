window.ER = window.ER || {};

ER.ui = {
  // === BARS (bottom-left) ===
  drawHUD(ctx, player, bossEnemy) {
    if (!player) return;
    const C = ER.config.COLORS;
    const CW = ER.config.CANVAS_WIDTH;
    const CH = ER.config.CANVAS_HEIGHT;

    // --- Status Bars (bottom left) ---
    const barX = 28;
    const barBaseY = CH - 110;
    const barW = 220;
    const barH = 12;
    const barGap = 20;

    // HP
    this._drawBar(ctx, barX, barBaseY, barW, barH, player.hp/player.maxHp, C.HP_BG, C.HP_FILL, C.HP_BRIGHT);
    // FP
    this._drawBar(ctx, barX, barBaseY + barGap, barW * 0.7, barH - 2, player.fp/player.maxFp, C.FP_BG, C.FP_FILL, C.FP_BRIGHT);
    // Stamina
    this._drawBar(ctx, barX, barBaseY + barGap*2, barW * 0.85, barH - 1, player.stamina/player.maxStamina, C.STAM_BG, C.STAM_FILL, C.STAM_BRIGHT);

    // HP/FP/Stamina stat labels
    ctx.font = '10px "Palatino Linotype", serif';
    ctx.fillStyle = C.TEXT_SECONDARY;
    ctx.textAlign = 'left';
    ctx.fillText(`HP  ${Math.ceil(player.hp)} / ${player.maxHp}`, barX + 4, barBaseY - 3);

    // --- Flask display ---
    const flaskX = barX;
    const flaskY = CH - 58;
    this._drawFlasks(ctx, player, flaskX, flaskY);

    // --- Rune counter (bottom right) ---
    this._drawRunes(ctx, player, CW - 180, CH - 65);

    // --- Boss HP bar ---
    if (bossEnemy && bossEnemy.alive && bossEnemy.hasEnteredArena) {
      this._drawBossBar(ctx, bossEnemy, CW);
    }

    // --- Equip info (bottom right upper) ---
    this._drawEquipInfo(ctx, player, CW - 180, CH - 120);
  },

  _drawBar(ctx, x, y, w, h, pct, bgCol, fillCol, brightCol) {
    const p = Math.max(0, Math.min(1, pct));
    // Background
    ctx.fillStyle = bgCol;
    ER.utils.drawRoundRect(ctx, x-1, y-1, w+2, h+2, 2);
    ctx.fill();
    // Fill
    if (p > 0) {
      ctx.fillStyle = fillCol;
      ER.utils.drawRoundRect(ctx, x, y, w*p, h, 2);
      ctx.fill();
      // Bright edge
      if (p > 0.05) {
        ctx.fillStyle = brightCol;
        ER.utils.drawRoundRect(ctx, x, y, w*p, 3, 1);
        ctx.fill();
      }
    }
    // Border
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    ER.utils.drawRoundRect(ctx, x-1, y-1, w+2, h+2, 2);
    ctx.stroke();
  },

  _drawFlasks(ctx, player, x, y) {
    const C = ER.config.COLORS;
    const w = 36, h = 46, gap = 42;

    // Crimson flask
    const isActiveCrimson = player.currentFlask === 'crimson';
    ctx.globalAlpha = player.crimsonFlasks > 0 ? 1.0 : 0.35;
    ctx.fillStyle = isActiveCrimson ? 'rgba(180,20,0,0.5)' : 'rgba(80,10,0,0.3)';
    ER.utils.drawRoundRect(ctx, x, y, w, h, 5);
    ctx.fill();
    // Flask shape
    ctx.fillStyle = '#cc2200';
    ctx.beginPath();
    ctx.arc(x+w/2, y+h*0.58, w*0.34, 0, Math.PI*2);
    ctx.fill();
    ctx.fillStyle = '#884400';
    ctx.fillRect(x+w*0.35, y+8, w*0.3, 10);
    // Count
    ctx.globalAlpha = 1;
    ctx.font = `bold 14px serif`;
    ctx.fillStyle = '#ff8866';
    ctx.textAlign = 'center';
    ctx.fillText(player.crimsonFlasks, x+w/2, y+h-6);
    if (isActiveCrimson) {
      ctx.strokeStyle = '#cc4422';
      ctx.lineWidth = 2;
      ER.utils.drawRoundRect(ctx, x, y, w, h, 5);
      ctx.stroke();
    }

    // Cerulean flask
    const cx2 = x + gap + 4;
    const isActiveCerulean = player.currentFlask === 'cerulean';
    ctx.globalAlpha = player.ceruleanFlasks > 0 ? 1.0 : 0.35;
    ctx.fillStyle = isActiveCerulean ? 'rgba(0,40,150,0.5)' : 'rgba(0,15,60,0.3)';
    ER.utils.drawRoundRect(ctx, cx2, y, w, h, 5);
    ctx.fill();
    ctx.fillStyle = '#1155aa';
    ctx.beginPath();
    ctx.arc(cx2+w/2, y+h*0.58, w*0.34, 0, Math.PI*2);
    ctx.fill();
    ctx.fillStyle = '#224488';
    ctx.fillRect(cx2+w*0.35, y+8, w*0.3, 10);
    ctx.globalAlpha = 1;
    ctx.font = `bold 14px serif`;
    ctx.fillStyle = '#6699ff';
    ctx.textAlign = 'center';
    ctx.fillText(player.ceruleanFlasks, cx2+w/2, y+h-6);
    if (isActiveCerulean) {
      ctx.strokeStyle = '#2244cc';
      ctx.lineWidth = 2;
      ER.utils.drawRoundRect(ctx, cx2, y, w, h, 5);
      ctx.stroke();
    }

    // Flask label
    ctx.fillStyle = C.TEXT_SECONDARY;
    ctx.font = '9px serif';
    ctx.textAlign = 'center';
    ctx.fillText('[R]', x+w/2, y+h+12);
    ctx.fillText('[Q]', cx2+w/2, y+h+12);
  },

  _drawRunes(ctx, player, x, y) {
    const C = ER.config.COLORS;
    // Rune icon background
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ER.utils.drawRoundRect(ctx, x, y, 150, 38, 4);
    ctx.fill();
    // Rune icon (diamond)
    ctx.fillStyle = C.RUNE_COLOR;
    ctx.shadowBlur = 8; ctx.shadowColor = C.RUNE_COLOR;
    ctx.beginPath();
    ctx.moveTo(x+16, y+6);
    ctx.lineTo(x+26, y+19);
    ctx.lineTo(x+16, y+32);
    ctx.lineTo(x+6, y+19);
    ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0;
    // Amount
    ctx.font = 'bold 18px "Palatino Linotype", serif';
    ctx.fillStyle = C.RUNE_COLOR;
    ctx.textAlign = 'left';
    ctx.fillText(ER.utils.formatNumber(player.heldRunes), x+34, y+25);
    // Level
    ctx.font = '11px serif';
    ctx.fillStyle = C.TEXT_SECONDARY;
    ctx.fillText(`Lv. ${player.level}`, x+34, y+36);
  },

  _drawBossBar(ctx, boss, CW) {
    const C = ER.config.COLORS;
    const CH = ER.config.CANVAS_HEIGHT;
    const bw = 550;
    const bh = 16;
    const bx = (CW - bw) / 2;
    const by = CH - 58;
    const pct = boss.hp / boss.maxHp;

    // Background
    ctx.fillStyle = C.BOSS_BAR_BG;
    ER.utils.drawRoundRect(ctx, bx-2, by-2, bw+4, bh+4, 4);
    ctx.fill();
    ctx.strokeStyle = C.BOSS_BAR_BORDER;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // HP fill
    if (pct > 0) {
      ctx.fillStyle = C.BOSS_BAR_FILL;
      ER.utils.drawRoundRect(ctx, bx, by, bw*pct, bh, 3);
      ctx.fill();
      ctx.fillStyle = '#cc2200';
      ER.utils.drawRoundRect(ctx, bx, by, bw*pct, 4, 2);
      ctx.fill();
    }

    // Phase 2 indicator
    if (boss.maxPhases >= 2) {
      const midX = bx + bw * 0.5;
      ctx.strokeStyle = '#ffffff44';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(midX, by-2);
      ctx.lineTo(midX, by+bh+2);
      ctx.stroke();
    }

    // Name
    ctx.font = 'bold 14px "Palatino Linotype", serif';
    ctx.fillStyle = C.TEXT_PRIMARY;
    ctx.textAlign = 'center';
    ctx.fillText(boss.titleName, CW/2, by - 8);
    ctx.font = '11px serif';
    ctx.fillStyle = C.GOLD;
    ctx.fillText(boss.subtitle, CW/2, by - 22);
  },

  _drawEquipInfo(ctx, player, x, y) {
    const C = ER.config.COLORS;
    const weapon = ER.items.weapons[player.equipment.weapon];
    if (!weapon) return;
    ctx.font = '11px serif';
    ctx.fillStyle = C.TEXT_SECONDARY;
    ctx.textAlign = 'right';
    ctx.fillText(weapon.name, x+148, y);
    if (player.equippedSpell) {
      const spell = ER.items.spells[player.equippedSpell];
      if (spell) {
        ctx.fillStyle = '#4488ff';
        ctx.fillText('[U] ' + spell.name, x+148, y+15);
      }
    }
  },

  // === AREA NOTIFICATION ===
  drawAreaNotification(ctx, text, subtitle, alpha) {
    const C = ER.config.COLORS;
    const CW = ER.config.CANVAS_WIDTH;
    const CH = ER.config.CANVAS_HEIGHT;
    ctx.save();
    ctx.globalAlpha = alpha;
    // Divider lines
    const lineW = 320;
    ctx.strokeStyle = C.GOLD;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(CW/2 - lineW/2, CH*0.36); ctx.lineTo(CW/2 + lineW/2, CH*0.36); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(CW/2 - lineW/2, CH*0.36+56); ctx.lineTo(CW/2 + lineW/2, CH*0.36+56); ctx.stroke();
    // Main title
    ctx.font = '28px "Palatino Linotype", serif';
    ctx.fillStyle = C.TEXT_PRIMARY;
    ctx.textAlign = 'center';
    ctx.fillText(text, CW/2, CH*0.36 + 32);
    // Subtitle
    if (subtitle) {
      ctx.font = '13px "Palatino Linotype", serif';
      ctx.fillStyle = C.GOLD;
      ctx.fillText(subtitle, CW/2, CH*0.36 + 50);
    }
    ctx.restore();
  },

  // === GRACE PROMPT ===
  drawGracePrompt(ctx, graceName) {
    const CW = ER.config.CANVAS_WIDTH;
    const CH = ER.config.CANVAS_HEIGHT;
    const C = ER.config.COLORS;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ER.utils.drawRoundRect(ctx, CW/2-130, CH*0.72, 260, 36, 5);
    ctx.fill();
    ctx.font = '13px "Palatino Linotype", serif';
    ctx.fillStyle = C.GRACE_GLOW;
    ctx.textAlign = 'center';
    ctx.fillText(`[E]  ${graceName}  — Site of Grace`, CW/2, CH*0.72+22);
    ctx.restore();
  },

  // === INTERACT PROMPT ===
  drawInteractPrompt(ctx, text) {
    const CW = ER.config.CANVAS_WIDTH;
    const CH = ER.config.CANVAS_HEIGHT;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ER.utils.drawRoundRect(ctx, CW/2-110, CH*0.72, 220, 34, 5);
    ctx.fill();
    ctx.font = '12px "Palatino Linotype", serif';
    ctx.fillStyle = ER.config.COLORS.TEXT_PRIMARY;
    ctx.textAlign = 'center';
    ctx.fillText(`[E]  ${text}`, CW/2, CH*0.72+21);
    ctx.restore();
  },

  // === BLOODSTAIN PROMPT ===
  drawBloodstainPrompt(ctx, runes) {
    const CW = ER.config.CANVAS_WIDTH;
    const CH = ER.config.CANVAS_HEIGHT;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ER.utils.drawRoundRect(ctx, CW/2-150, CH*0.72, 300, 34, 5);
    ctx.fill();
    ctx.font = '12px "Palatino Linotype", serif';
    ctx.fillStyle = ER.config.COLORS.RUNE_COLOR;
    ctx.textAlign = 'center';
    ctx.fillText(`[E]  Retrieve ${ER.utils.formatNumber(runes)} Runes`, CW/2, CH*0.72+21);
    ctx.restore();
  },

  // === DIALOGUE BOX ===
  drawDialogue(ctx, npcName, text, lineIdx, totalLines) {
    const C = ER.config.COLORS;
    const CW = ER.config.CANVAS_WIDTH;
    const CH = ER.config.CANVAS_HEIGHT;
    const bx = 80, by = CH - 160, bw = CW-160, bh = 120;
    ctx.fillStyle = 'rgba(0,0,0,0.85)';
    ER.utils.drawRoundRect(ctx, bx, by, bw, bh, 8);
    ctx.fill();
    ctx.strokeStyle = C.GOLD;
    ctx.lineWidth = 1;
    ER.utils.drawRoundRect(ctx, bx, by, bw, bh, 8);
    ctx.stroke();
    // NPC name
    ctx.font = 'bold 14px "Palatino Linotype", serif';
    ctx.fillStyle = C.GOLD;
    ctx.textAlign = 'left';
    ctx.fillText(npcName, bx+20, by+22);
    // Dialogue text
    ctx.font = '13px "Palatino Linotype", serif';
    ctx.fillStyle = C.TEXT_PRIMARY;
    this._wrapText(ctx, text, bx+20, by+46, bw-40, 20);
    // Continue hint
    ctx.font = '11px serif';
    ctx.fillStyle = C.TEXT_SECONDARY;
    ctx.textAlign = 'right';
    ctx.fillText(`[E] Continue  (${lineIdx+1}/${totalLines})`, bx+bw-12, by+bh-8);
  },

  _wrapText(ctx, text, x, y, maxW, lineH) {
    const words = text.split(' ');
    let line = '';
    let cy = y;
    for (const word of words) {
      const test = line + word + ' ';
      if (ctx.measureText(test).width > maxW && line !== '') {
        ctx.fillText(line, x, cy);
        line = word + ' ';
        cy += lineH;
      } else { line = test; }
    }
    ctx.fillText(line, x, cy);
  },

  drawFade(ctx, alpha, color='#000') {
    const CW = ER.config.CANVAS_WIDTH;
    const CH = ER.config.CANVAS_HEIGHT;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, CW, CH);
    ctx.restore();
  },

  // === BLOODSTAIN marker in world ===
  drawBloodstain(ctx, x, y) {
    ctx.save();
    ctx.fillStyle = 'rgba(180,0,0,0.6)';
    ctx.shadowBlur = 10; ctx.shadowColor = '#cc0000';
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI*2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#ff2200';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(x, y, 12, 0, Math.PI*2); ctx.stroke();
    ctx.restore();
  },
};
