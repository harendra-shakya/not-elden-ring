window.ER = window.ER || {};

ER.menus = {
  // Selection indices per menu
  mainMenuIdx: 0,
  graceMenuIdx: 0,
  pauseMenuIdx: 0,
  charClassIdx: 0,
  levelUpStatIdx: 0,
  inventoryTabIdx: 0,
  inventoryItemIdx: 0,
  dialogueLineIdx: 0,
  activeDialogue: null, // {npcName, lines}
  activeGrace: null,   // grace object
  activeShop: null,    // merchant npc
  shopItemIdx: 0,
  levelUpDirty: false,

  // === MAIN MENU ===
  drawMainMenu(ctx) {
    const C = ER.config.COLORS;
    const CW = ER.config.CANVAS_WIDTH;
    const CH = ER.config.CANVAS_HEIGHT;

    // Full dark background
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, CW, CH);

    // Atmospheric gradient
    const grad = ctx.createRadialGradient(CW/2, CH*0.4, 0, CW/2, CH*0.4, 500);
    grad.addColorStop(0, 'rgba(60,30,0,0.3)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CW, CH);

    // Title
    ctx.font = `bold 62px "Palatino Linotype", serif`;
    ctx.textAlign = 'center';
    ctx.shadowBlur = 30; ctx.shadowColor = 'rgba(200,169,110,0.4)';
    ctx.fillStyle = C.GOLD;
    ctx.fillText('NOT ELDEN RING', CW/2, CH*0.32);
    ctx.shadowBlur = 0;

    // Subtitle
    ctx.font = '15px "Palatino Linotype", serif';
    ctx.fillStyle = C.TEXT_SECONDARY;
    ctx.fillText('A FAN-MADE BROWSER TRIBUTE', CW/2, CH*0.32 + 36);

    // Divider
    ctx.strokeStyle = C.DARK_GOLD;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(CW/2-120, CH*0.32+52); ctx.lineTo(CW/2+120, CH*0.32+52); ctx.stroke();

    // Menu options
    const options = ['New Game', 'Continue', 'Controls', 'Quit'];
    for (let i=0; i<options.length; i++) {
      const oy = CH*0.52 + i * 48;
      const selected = i === this.mainMenuIdx;
      if (selected) {
        ctx.fillStyle = 'rgba(200,169,110,0.12)';
        ER.utils.drawRoundRect(ctx, CW/2-110, oy-26, 220, 38, 4);
        ctx.fill();
        ctx.strokeStyle = C.DARK_GOLD;
        ctx.lineWidth = 1;
        ctx.stroke();
        // Arrow
        ctx.font = '16px serif';
        ctx.fillStyle = C.GOLD;
        ctx.textAlign = 'right';
        ctx.fillText('>', CW/2-85, oy);
        ctx.textAlign = 'left';
        ctx.fillText('<', CW/2+88, oy);
      }
      ctx.font = `${selected ? 'bold' : ''} 18px "Palatino Linotype", serif`;
      ctx.fillStyle = selected ? C.GOLD : C.TEXT_SECONDARY;
      ctx.textAlign = 'center';
      ctx.fillText(options[i], CW/2, oy);
    }

    // Footer
    ctx.font = '11px serif';
    ctx.fillStyle = '#555';
    ctx.textAlign = 'center';
    ctx.fillText('W/S — Navigate   Enter — Select', CW/2, CH - 24);
    ctx.fillText('Not affiliated with FromSoftware or Bandai Namco', CW/2, CH - 10);
  },

  handleMainMenu(dt) {
    const dir = ER.input.getMenuDir();
    const opts = ['newgame', 'continue', 'controls', 'quit'];
    if (dir === 'up') { this.mainMenuIdx = Math.max(0, this.mainMenuIdx-1); ER.audio.play('menu_select'); }
    if (dir === 'down') { this.mainMenuIdx = Math.min(opts.length-1, this.mainMenuIdx+1); ER.audio.play('menu_select'); }
    if (ER.input.isPressed('confirm')) {
      ER.audio.play('menu_confirm');
      return opts[this.mainMenuIdx];
    }
    return null;
  },

  // === CHARACTER CREATION ===
  drawCharCreate(ctx) {
    const C = ER.config.COLORS;
    const CW = ER.config.CANVAS_WIDTH;
    const CH = ER.config.CANVAS_HEIGHT;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, CW, CH);

    ctx.font = 'bold 24px "Palatino Linotype", serif';
    ctx.fillStyle = C.GOLD;
    ctx.textAlign = 'center';
    ctx.fillText('CHOOSE YOUR CLASS', CW/2, 60);

    ctx.strokeStyle = C.DARK_GOLD;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(CW/2-200, 72); ctx.lineTo(CW/2+200, 72); ctx.stroke();

    const classKeys = Object.keys(ER.config.CLASSES);
    const cls = ER.config.CLASSES[classKeys[this.charClassIdx]];

    // Class list (left)
    for (let i=0; i<classKeys.length; i++) {
      const cy = 110 + i * 42;
      const selected = i === this.charClassIdx;
      const c = ER.config.CLASSES[classKeys[i]];
      if (selected) {
        ctx.fillStyle = 'rgba(200,169,110,0.15)';
        ER.utils.drawRoundRect(ctx, 60, cy-22, 250, 36, 4);
        ctx.fill();
      }
      ctx.font = `${selected?'bold':''} 16px "Palatino Linotype", serif`;
      ctx.fillStyle = selected ? C.GOLD : C.TEXT_SECONDARY;
      ctx.textAlign = 'left';
      ctx.fillText(c.name, 80, cy);
      ctx.font = '11px serif';
      ctx.fillStyle = '#666';
      ctx.fillText(`Lv. ${c.level}`, 200, cy);
    }

    // Class details (right)
    if (cls) {
      const rx = 380;
      // Description
      ctx.font = 'italic 13px "Palatino Linotype", serif';
      ctx.fillStyle = C.TEXT_SECONDARY;
      ctx.textAlign = 'left';
      ER.ui._wrapText(ctx, cls.desc, rx, 120, 420, 18);

      // Stats
      const stats = [
        ['Vigor', cls.stats.vig, C.HP_BRIGHT],
        ['Mind', cls.stats.mnd, C.FP_BRIGHT],
        ['Endurance', cls.stats.end, C.STAM_BRIGHT],
        ['Strength', cls.stats.str, '#c8a070'],
        ['Dexterity', cls.stats.dex, '#b8c870'],
        ['Intelligence', cls.stats.int, '#70a8c8'],
        ['Faith', cls.stats.fai, '#c8c070'],
        ['Arcane', cls.stats.arc, '#c070c8'],
      ];
      ctx.font = '12px "Palatino Linotype", serif';
      ctx.fillStyle = C.TEXT_SECONDARY;
      ctx.fillText('Starting Stats:', rx, 180);
      for (let i=0; i<stats.length; i++) {
        const [name, val, col] = stats[i];
        const sy = 200 + i * 22;
        ctx.font = '13px serif';
        ctx.fillStyle = C.TEXT_SECONDARY;
        ctx.textAlign = 'left';
        ctx.fillText(name, rx+10, sy);
        // Stat bar
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fillRect(rx+110, sy-11, 160, 12);
        ctx.fillStyle = col;
        ctx.fillRect(rx+110, sy-11, 160*(val/30), 12);
        ctx.fillStyle = C.TEXT_PRIMARY;
        ctx.textAlign = 'right';
        ctx.fillText(val, rx+280, sy);
      }

      // Starting equipment
      ctx.font = '12px serif';
      ctx.fillStyle = C.TEXT_SECONDARY;
      ctx.textAlign = 'left';
      ctx.fillText(`Weapon: ${cls.startWeapon ? ER.items.weapons[cls.startWeapon]?.name || cls.startWeapon : 'None'}`, rx, 390);
      ctx.fillText(`Shield: ${cls.startShield ? ER.items.shields[cls.startShield]?.name || cls.startShield : 'None'}`, rx, 408);

      // HP / FP preview
      const pHP = ER.config.PLAYER.BASE_HP + cls.stats.vig * ER.config.PLAYER.HP_PER_VIGOR;
      const pFP = ER.config.PLAYER.BASE_FP + cls.stats.mnd * ER.config.PLAYER.FP_PER_MIND;
      ctx.fillStyle = C.HP_BRIGHT;
      ctx.fillText(`HP: ${pHP}`, rx, 430);
      ctx.fillStyle = C.FP_BRIGHT;
      ctx.fillText(`FP: ${pFP}`, rx+80, 430);
    }

    // Confirm button
    ctx.font = 'bold 16px "Palatino Linotype", serif';
    ctx.fillStyle = C.GOLD;
    ctx.textAlign = 'center';
    ctx.fillText('[Enter]  Begin Journey', CW/2, CH - 40);
    ctx.font = '12px serif';
    ctx.fillStyle = C.TEXT_SECONDARY;
    ctx.fillText('W/S — Scroll Classes', CW/2, CH - 20);
  },

  handleCharCreate(dt) {
    const keys = Object.keys(ER.config.CLASSES);
    const dir = ER.input.getMenuDir();
    if (dir === 'up') { this.charClassIdx = (this.charClassIdx - 1 + keys.length) % keys.length; ER.audio.play('menu_select'); }
    if (dir === 'down') { this.charClassIdx = (this.charClassIdx + 1) % keys.length; ER.audio.play('menu_select'); }
    if (ER.input.isPressed('confirm')) {
      ER.audio.play('menu_confirm');
      return keys[this.charClassIdx];
    }
    return null;
  },

  // === DEATH SCREEN ===
  drawDeathScreen(ctx, alpha) {
    const CW = ER.config.CANVAS_WIDTH;
    const CH = ER.config.CANVAS_HEIGHT;
    ctx.save();
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.font = `bold 68px "Palatino Linotype", serif`;
    ctx.textAlign = 'center';
    ctx.shadowBlur = 40; ctx.shadowColor = '#8b0000';
    ctx.fillStyle = `rgba(180, 0, 0, ${Math.min(1,alpha)})`;
    ctx.fillText('YOU DIED', CW/2, CH/2 + 20);
    ctx.shadowBlur = 0;
    ctx.font = '16px serif';
    ctx.fillStyle = `rgba(150,120,90,${Math.min(1,alpha)})`;
    ctx.fillText('Runes lost. Return to last Site of Grace.', CW/2, CH/2 + 60);
    ctx.restore();
  },

  // === GRACE MENU ===
  drawGraceMenu(ctx, player) {
    const C = ER.config.COLORS;
    const CW = ER.config.CANVAS_WIDTH;
    const CH = ER.config.CANVAS_HEIGHT;

    // Dark overlay
    ctx.fillStyle = 'rgba(0,0,0,0.75)';
    ctx.fillRect(0, 0, CW, CH);

    const panelW = 280, panelH = 380;
    const panelX = CW/2 - 380, panelY = (CH - panelH)/2;

    // Left panel - menu options
    ctx.fillStyle = 'rgba(10,8,6,0.9)';
    ER.utils.drawRoundRect(ctx, panelX, panelY, panelW, panelH, 8);
    ctx.fill();
    ctx.strokeStyle = C.DARK_GOLD;
    ctx.lineWidth = 1; ctx.stroke();

    // Grace name
    const graceName = this.activeGrace ? this.activeGrace.name : 'Site of Grace';
    ctx.font = 'bold 14px "Palatino Linotype", serif';
    ctx.fillStyle = C.GRACE_GLOW;
    ctx.textAlign = 'center';
    ctx.fillText(graceName, panelX + panelW/2, panelY + 28);
    ctx.strokeStyle = C.DARK_GOLD; ctx.lineWidth=1;
    ctx.beginPath(); ctx.moveTo(panelX+20,panelY+36); ctx.lineTo(panelX+panelW-20,panelY+36); ctx.stroke();

    const options = ['Rest', 'Level Up', 'Inventory', 'Return to Menu'];
    for (let i=0; i<options.length; i++) {
      const oy = panelY + 68 + i*52;
      const selected = i === this.graceMenuIdx;
      if (selected) {
        ctx.fillStyle = 'rgba(200,169,110,0.15)';
        ER.utils.drawRoundRect(ctx, panelX+10, oy-22, panelW-20, 38, 4);
        ctx.fill();
      }
      ctx.font = `${selected?'bold':''} 16px "Palatino Linotype", serif`;
      ctx.fillStyle = selected ? C.GOLD : C.TEXT_SECONDARY;
      ctx.textAlign = 'center';
      ctx.fillText(options[i], panelX+panelW/2, oy);
    }

    // Right panel - player status
    const rpx = CW/2 - 80, rpy = panelY, rpw = 460, rph = panelH;
    ctx.fillStyle = 'rgba(10,8,6,0.8)';
    ER.utils.drawRoundRect(ctx, rpx, rpy, rpw, rph, 8);
    ctx.fill();
    ctx.strokeStyle = C.DARK_GOLD; ctx.lineWidth=1; ctx.stroke();

    ctx.font = 'bold 13px serif';
    ctx.fillStyle = C.GOLD;
    ctx.textAlign = 'left';
    ctx.fillText(`${player.name || 'Tarnished'}  (${ER.config.CLASSES[player.className]?.name || ''})`, rpx+16, rpy+28);
    ctx.font = '12px serif';
    ctx.fillStyle = C.TEXT_SECONDARY;
    ctx.fillText(`Level ${player.level}`, rpx+16, rpy+46);

    // Stat bars
    const stats = [
      ['Vigor', player.stats.vig, C.HP_BRIGHT],
      ['Mind', player.stats.mnd, C.FP_BRIGHT],
      ['Endurance', player.stats.end, C.STAM_BRIGHT],
      ['Strength', player.stats.str, '#c8a070'],
      ['Dexterity', player.stats.dex, '#b8c870'],
      ['Intelligence', player.stats.int, '#70a8c8'],
      ['Faith', player.stats.fai, '#c8c070'],
      ['Arcane', player.stats.arc, '#c070c8'],
    ];
    for (let i=0; i<stats.length; i++) {
      const [nm, val, col] = stats[i];
      const sy = rpy+72+i*28;
      ctx.font='12px serif'; ctx.fillStyle=C.TEXT_SECONDARY; ctx.textAlign='left';
      ctx.fillText(nm, rpx+16, sy);
      ctx.fillStyle='rgba(255,255,255,0.07)'; ctx.fillRect(rpx+110,sy-11,200,12);
      ctx.fillStyle=col; ctx.fillRect(rpx+110,sy-11,200*(Math.min(val,30)/30),12);
      ctx.fillStyle=C.TEXT_PRIMARY; ctx.textAlign='right';
      ctx.fillText(val, rpx+320, sy);
    }

    // Runes
    ctx.font='13px serif'; ctx.fillStyle=C.RUNE_COLOR; ctx.textAlign='left';
    ctx.fillText(`Runes: ${ER.utils.formatNumber(player.heldRunes)}`, rpx+16, rpy+panelH-20);

    // Close hint
    ctx.font='11px serif'; ctx.fillStyle=C.TEXT_SECONDARY; ctx.textAlign='center';
    ctx.fillText('[Esc] Close', panelX+panelW/2, panelY+panelH-12);
  },

  handleGraceMenu(dt, player) {
    const dir = ER.input.getMenuDir();
    if (dir === 'up') { this.graceMenuIdx = Math.max(0, this.graceMenuIdx-1); ER.audio.play('menu_select'); }
    if (dir === 'down') { this.graceMenuIdx = Math.min(3, this.graceMenuIdx+1); ER.audio.play('menu_select'); }
    if (ER.input.isPressed('pause') || ER.input.isPressed('interact')) return 'close';
    if (ER.input.isPressed('confirm')) {
      ER.audio.play('menu_confirm');
      switch(this.graceMenuIdx) {
        case 0: return 'rest';
        case 1: return 'levelup';
        case 2: return 'inventory';
        case 3: return 'mainmenu';
      }
    }
    return null;
  },

  // === LEVEL UP SCREEN ===
  drawLevelUp(ctx, player) {
    const C = ER.config.COLORS;
    const CW = ER.config.CANVAS_WIDTH;
    const CH = ER.config.CANVAS_HEIGHT;
    ctx.fillStyle = 'rgba(0,0,0,0.82)';
    ctx.fillRect(0, 0, CW, CH);

    ctx.font = 'bold 22px "Palatino Linotype", serif';
    ctx.fillStyle = C.GOLD;
    ctx.textAlign = 'center';
    ctx.fillText('LEVEL UP', CW/2, 56);

    const cost = player.getNextLevelCost();
    const canAfford = player.heldRunes >= cost;

    ctx.font = '14px serif';
    ctx.fillStyle = canAfford ? C.RUNE_COLOR : '#aa4444';
    ctx.fillText(`Cost: ${ER.utils.formatNumber(cost)} Runes  (Have: ${ER.utils.formatNumber(player.heldRunes)})`, CW/2, 82);
    ctx.fillStyle = C.TEXT_SECONDARY;
    ctx.fillText(`Current Level: ${player.level}  →  ${player.level+1}`, CW/2, 102);

    const statKeys = ['vig','mnd','end','str','dex','int','fai','arc'];
    const statNames = ['Vigor','Mind','Endurance','Strength','Dexterity','Intelligence','Faith','Arcane'];
    const statColors = [C.HP_BRIGHT, C.FP_BRIGHT, C.STAM_BRIGHT, '#c8a070','#b8c870','#70a8c8','#c8c070','#c070c8'];
    const statDescs = [
      'Raises max HP',
      'Raises max FP (mana)',
      'Raises max Stamina',
      'Scales strength weapons',
      'Scales dex weapons',
      'Scales sorceries',
      'Scales incantations',
      'Raises discovery & status',
    ];

    for (let i=0; i<statKeys.length; i++) {
      const sy = 140 + i*54;
      const selected = i === this.levelUpStatIdx;
      if (selected) {
        ctx.fillStyle = 'rgba(200,169,110,0.12)';
        ER.utils.drawRoundRect(ctx, CW/2-260, sy-30, 520, 46, 5);
        ctx.fill();
        ctx.strokeStyle = C.DARK_GOLD; ctx.lineWidth=1; ctx.stroke();
      }
      ctx.font = `${selected?'bold':''} 16px "Palatino Linotype", serif`;
      ctx.fillStyle = selected ? statColors[i] : C.TEXT_SECONDARY;
      ctx.textAlign = 'left';
      ctx.fillText(statNames[i], CW/2-240, sy-8);
      ctx.font='11px serif'; ctx.fillStyle=C.TEXT_SECONDARY;
      ctx.fillText(statDescs[i], CW/2-240, sy+8);
      ctx.font='bold 16px serif'; ctx.fillStyle=selected?C.TEXT_PRIMARY:C.TEXT_SECONDARY;
      ctx.textAlign='right';
      ctx.fillText(`${player.stats[statKeys[i]]}  →  ${player.stats[statKeys[i]]+1}`, CW/2+240, sy-8);
    }

    ctx.font='12px serif'; ctx.fillStyle=C.TEXT_SECONDARY; ctx.textAlign='center';
    ctx.fillText('[W/S] Select Stat   [Enter] Level Up   [Esc] Back', CW/2, CH-20);
  },

  handleLevelUp(dt, player) {
    const dir = ER.input.getMenuDir();
    const statKeys = ['vig','mnd','end','str','dex','int','fai','arc'];
    if (dir === 'up') { this.levelUpStatIdx = Math.max(0, this.levelUpStatIdx-1); ER.audio.play('menu_select'); }
    if (dir === 'down') { this.levelUpStatIdx = Math.min(statKeys.length-1, this.levelUpStatIdx+1); ER.audio.play('menu_select'); }
    if (ER.input.isPressed('pause')) return 'back';
    if (ER.input.isPressed('confirm')) {
      if (player.levelUp(statKeys[this.levelUpStatIdx])) {
        ER.audio.play('level_up');
        return 'leveled';
      }
    }
    return null;
  },

  // === PAUSE MENU ===
  drawPause(ctx) {
    const C = ER.config.COLORS;
    const CW = ER.config.CANVAS_WIDTH;
    const CH = ER.config.CANVAS_HEIGHT;
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(0, 0, CW, CH);
    const pw=280, ph=280, px=(CW-pw)/2, py=(CH-ph)/2;
    ctx.fillStyle='rgba(8,6,4,0.95)';
    ER.utils.drawRoundRect(ctx, px, py, pw, ph, 8); ctx.fill();
    ctx.strokeStyle=C.DARK_GOLD; ctx.lineWidth=1; ctx.stroke();
    ctx.font='bold 18px "Palatino Linotype", serif'; ctx.fillStyle=C.GOLD; ctx.textAlign='center';
    ctx.fillText('PAUSED', CW/2, py+34);
    ctx.strokeStyle=C.DARK_GOLD;
    ctx.beginPath(); ctx.moveTo(px+20,py+44); ctx.lineTo(px+pw-20,py+44); ctx.stroke();
    const opts=['Resume','Inventory','Return to Menu'];
    for (let i=0; i<opts.length; i++) {
      const oy=py+82+i*54;
      const sel=i===this.pauseMenuIdx;
      if (sel) {
        ctx.fillStyle='rgba(200,169,110,0.12)';
        ER.utils.drawRoundRect(ctx,px+15,oy-24,pw-30,38,4); ctx.fill();
      }
      ctx.font=`${sel?'bold':''} 16px "Palatino Linotype", serif`;
      ctx.fillStyle=sel?C.GOLD:C.TEXT_SECONDARY; ctx.textAlign='center';
      ctx.fillText(opts[i],CW/2,oy);
    }
    ctx.font='10px serif'; ctx.fillStyle='#555'; ctx.textAlign='center';
    ctx.fillText('[Esc] Resume  [Tab] Inventory', CW/2, py+ph-14);
  },

  handlePause(dt) {
    const dir = ER.input.getMenuDir();
    if (dir==='up') { this.pauseMenuIdx=Math.max(0,this.pauseMenuIdx-1); ER.audio.play('menu_select'); }
    if (dir==='down') { this.pauseMenuIdx=Math.min(2,this.pauseMenuIdx+1); ER.audio.play('menu_select'); }
    if (ER.input.isPressed('pause')) return 'resume';
    if (ER.input.isPressed('confirm')) {
      ER.audio.play('menu_confirm');
      switch(this.pauseMenuIdx) {
        case 0: return 'resume';
        case 1: return 'inventory';
        case 2: return 'mainmenu';
      }
    }
    return null;
  },

  // === INVENTORY ===
  drawInventory(ctx, player) {
    const C = ER.config.COLORS;
    const CW = ER.config.CANVAS_WIDTH;
    const CH = ER.config.CANVAS_HEIGHT;
    ctx.fillStyle='rgba(0,0,0,0.88)'; ctx.fillRect(0,0,CW,CH);
    ctx.font='bold 20px "Palatino Linotype", serif'; ctx.fillStyle=C.GOLD; ctx.textAlign='center';
    ctx.fillText('EQUIPMENT & INVENTORY', CW/2, 44);
    ctx.strokeStyle=C.DARK_GOLD; ctx.lineWidth=1;
    ctx.beginPath(); ctx.moveTo(CW/2-200,55); ctx.lineTo(CW/2+200,55); ctx.stroke();

    // Equipment slots (left)
    const slots = [
      ['Weapon', player.equipment.weapon, ER.items.weapons],
      ['Shield', player.equipment.shield, ER.items.shields],
      ['Head', player.equipment.head, ER.items.armor],
      ['Chest', player.equipment.chest, ER.items.armor],
      ['Arms', player.equipment.arms, ER.items.armor],
      ['Legs', player.equipment.legs, ER.items.armor],
      ['Talisman', player.equipment.talisman, ER.items.talismans],
    ];
    ctx.textAlign='left'; ctx.font='11px serif'; ctx.fillStyle=C.TEXT_SECONDARY;
    ctx.fillText('EQUIPPED', 60, 80);
    for (let i=0; i<slots.length; i++) {
      const [slotName, equipped, src] = slots[i];
      const sy = 98 + i*48;
      ctx.fillStyle='rgba(255,255,255,0.04)';
      ER.utils.drawRoundRect(ctx,60,sy,280,36,4); ctx.fill();
      ctx.strokeStyle='rgba(255,255,255,0.08)'; ctx.lineWidth=1; ctx.stroke();
      ctx.font='10px serif'; ctx.fillStyle=C.TEXT_SECONDARY; ctx.textAlign='left';
      ctx.fillText(slotName.toUpperCase(), 68, sy+12);
      const item = equipped && src ? src[equipped] : null;
      ctx.font='13px "Palatino Linotype", serif';
      ctx.fillStyle = item ? C.TEXT_PRIMARY : '#444';
      ctx.fillText(item ? item.name : '—', 68, sy+28);
    }

    // Inventory list (right)
    ctx.textAlign='left'; ctx.font='11px serif'; ctx.fillStyle=C.TEXT_SECONDARY;
    ctx.fillText('INVENTORY', 400, 80);
    const invItems = ER.game ? ER.game.inventory.items : [];
    for (let i=0; i<Math.min(invItems.length, 14); i++) {
      const item = ER.items.getItem(invItems[i].itemId);
      const sy = 98 + i*36;
      const sel = i === this.inventoryItemIdx;
      if (sel) {
        ctx.fillStyle='rgba(200,169,110,0.12)';
        ER.utils.drawRoundRect(ctx,396,sy-2,420,30,3); ctx.fill();
      }
      ctx.font=`${sel?'bold':''} 13px "Palatino Linotype", serif`;
      ctx.fillStyle=sel?C.TEXT_PRIMARY:C.TEXT_SECONDARY; ctx.textAlign='left';
      ctx.fillText(item ? item.name : invItems[i].itemId, 404, sy+16);
      ctx.font='11px serif'; ctx.fillStyle=C.TEXT_SECONDARY;
      ctx.textAlign='right';
      ctx.fillText(`x${invItems[i].quantity}`, 800, sy+16);
    }
    if (invItems.length === 0) {
      ctx.font='13px serif'; ctx.fillStyle='#444'; ctx.textAlign='center';
      ctx.fillText('No items', 600, 200);
    }

    ctx.font='11px serif'; ctx.fillStyle=C.TEXT_SECONDARY; ctx.textAlign='center';
    ctx.fillText('[Tab / Esc] Close', CW/2, CH-16);
  },

  handleInventory(dt, player) {
    const invItems = ER.game ? ER.game.inventory.items : [];
    const dir = ER.input.getMenuDir();
    if (dir==='up') { this.inventoryItemIdx=Math.max(0,this.inventoryItemIdx-1); ER.audio.play('menu_select'); }
    if (dir==='down') { this.inventoryItemIdx=Math.min(Math.max(0,invItems.length-1),this.inventoryItemIdx+1); ER.audio.play('menu_select'); }
    if (ER.input.isPressed('inventory') || ER.input.isPressed('pause')) return 'close';
    return null;
  },

  // === SHOP ===
  drawShop(ctx, merchant, player) {
    const C  = ER.config.COLORS;
    const CW = ER.config.CANVAS_WIDTH;
    const CH = ER.config.CANVAS_HEIGHT;

    // Darkened overlay
    ctx.fillStyle = 'rgba(0,0,0,0.80)';
    ctx.fillRect(0, 0, CW, CH);

    const pw = 700, ph = 480;
    const px = (CW - pw) / 2, py = (CH - ph) / 2;

    // Panel background
    ctx.fillStyle = 'rgba(8,6,4,0.96)';
    ER.utils.drawRoundRect(ctx, px, py, pw, ph, 10);
    ctx.fill();
    ctx.strokeStyle = C.DARK_GOLD; ctx.lineWidth = 1.5; ctx.stroke();

    // Title bar
    const npcName = merchant.type.replace(/_/g,' ').replace(/\b\w/g, c => c.toUpperCase());
    ctx.font = 'bold 18px "Palatino Linotype", serif';
    ctx.fillStyle = C.GOLD; ctx.textAlign = 'center';
    ctx.fillText(npcName + "'s Wares", px + pw / 2, py + 30);
    ctx.strokeStyle = C.DARK_GOLD; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(px + 24, py + 40); ctx.lineTo(px + pw - 24, py + 40); ctx.stroke();

    // Rune balance (top right)
    ctx.font = '14px "Palatino Linotype", serif';
    ctx.fillStyle = C.RUNE_COLOR; ctx.textAlign = 'right';
    ctx.fillText(`Runes: ${ER.utils.formatNumber(player.heldRunes)}`, px + pw - 20, py + 30);

    const items = merchant.shopItems || [];
    const prices = merchant.prices || {};
    const colLeft = px + 28, colRight = px + pw - 28;
    const rowH = 56;

    for (let i = 0; i < items.length; i++) {
      const itemId = items[i];
      const item   = ER.items.getItem(itemId);
      const price  = prices[itemId] || 999;
      const ry     = py + 60 + i * rowH;
      const sel    = i === this.shopItemIdx;
      const canBuy = player.heldRunes >= price;

      // Row background
      if (sel) {
        ctx.fillStyle = 'rgba(200,169,110,0.14)';
        ER.utils.drawRoundRect(ctx, px + 12, ry, pw - 24, rowH - 4, 5);
        ctx.fill();
        ctx.strokeStyle = C.DARK_GOLD; ctx.lineWidth = 1; ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.03)';
        ER.utils.drawRoundRect(ctx, px + 12, ry, pw - 24, rowH - 4, 5);
        ctx.fill();
      }

      // Item icon placeholder
      ctx.fillStyle = sel ? C.GOLD : '#4a4030';
      ctx.beginPath();
      ctx.arc(colLeft + 20, ry + rowH/2 - 2, 14, 0, Math.PI * 2);
      ctx.fill();
      const icon = item ? (item.icon || (item.type === 'weapon' ? '⚔' : item.type === 'shield' ? '🛡' : '●')) : '?';
      ctx.font = '14px serif'; ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
      ctx.fillText(icon, colLeft + 20, ry + rowH/2 + 3);

      // Item name
      ctx.font = `${sel ? 'bold' : ''} 15px "Palatino Linotype", serif`;
      ctx.fillStyle = sel ? C.TEXT_PRIMARY : C.TEXT_SECONDARY;
      ctx.textAlign = 'left';
      ctx.fillText(item ? item.name : itemId, colLeft + 46, ry + rowH * 0.38);

      // Item description
      if (item && item.desc) {
        ctx.font = '11px serif';
        ctx.fillStyle = '#6a6050';
        ctx.fillText(item.desc.substring(0, 60) + (item.desc.length > 60 ? '…' : ''), colLeft + 46, ry + rowH * 0.68);
      }

      // Price
      ctx.font = `bold 14px "Palatino Linotype", serif`;
      ctx.fillStyle = canBuy ? C.RUNE_COLOR : '#aa4444';
      ctx.textAlign = 'right';
      ctx.fillText(`${ER.utils.formatNumber(price)} ꜩ`, colRight, ry + rowH * 0.38);
    }

    if (items.length === 0) {
      ctx.font = '14px serif'; ctx.fillStyle = C.TEXT_SECONDARY; ctx.textAlign = 'center';
      ctx.fillText('Nothing for sale.', px + pw / 2, py + ph / 2);
    }

    // Footer hints
    ctx.font = '12px serif'; ctx.fillStyle = C.TEXT_SECONDARY; ctx.textAlign = 'center';
    ctx.fillText('[W/S] Browse   [Enter] Buy   [Esc] Leave', px + pw / 2, py + ph - 14);
  },

  handleShop(dt, player) {
    const merchant = this.activeShop;
    if (!merchant) return 'close';
    const items = merchant.shopItems || [];
    const dir   = ER.input.getMenuDir();
    if (dir === 'up')   { this.shopItemIdx = Math.max(0, this.shopItemIdx - 1); ER.audio.play('menu_select'); }
    if (dir === 'down') { this.shopItemIdx = Math.min(Math.max(0, items.length - 1), this.shopItemIdx + 1); ER.audio.play('menu_select'); }
    if (ER.input.isPressed('pause') || ER.input.isPressed('interact')) return 'close';
    if (ER.input.isPressed('confirm') && items.length > 0) {
      const itemId = items[this.shopItemIdx];
      const price  = (merchant.prices || {})[itemId] || 999;
      if (player.heldRunes >= price) {
        player.heldRunes -= price;
        if (ER.game) ER.game.inventory.addItem(itemId);
        ER.audio.play('rune_collect');
      } else {
        ER.audio.play('stamina_empty');
      }
    }
    return null;
  },

  // === CONTROLS SCREEN ===
  drawControls(ctx) {
    const C = ER.config.COLORS;
    const CW = ER.config.CANVAS_WIDTH;
    const CH = ER.config.CANVAS_HEIGHT;
    ctx.fillStyle='#000'; ctx.fillRect(0,0,CW,CH);
    ctx.font='bold 22px "Palatino Linotype", serif'; ctx.fillStyle=C.GOLD; ctx.textAlign='center';
    ctx.fillText('CONTROLS', CW/2, 50);
    const controls = [
      ['W / A / S / D', 'Move'],
      ['J  or  Left Click', 'Light Attack'],
      ['K  or  Shift + Left Click', 'Heavy Attack'],
      ['Space', 'Dodge Roll'],
      ['L  or  Right Click (hold)', 'Block / Guard'],
      ['R', 'Use Flask'],
      ['Q', 'Switch Flask'],
      ['U', 'Cast Spell'],
      ['E', 'Interact / Use Grace'],
      ['Tab', 'Inventory'],
      ['Escape', 'Pause'],
    ];
    for (let i=0; i<controls.length; i++) {
      const [key, action] = controls[i];
      const sy = 90 + i*40;
      ctx.fillStyle='rgba(200,169,110,0.07)';
      ER.utils.drawRoundRect(ctx,CW/2-260,sy-20,520,32,4); ctx.fill();
      ctx.font='bold 13px "Palatino Linotype", serif';
      ctx.fillStyle=C.GOLD; ctx.textAlign='left';
      ctx.fillText(key, CW/2-240, sy);
      ctx.font='13px "Palatino Linotype", serif';
      ctx.fillStyle=C.TEXT_PRIMARY; ctx.textAlign='right';
      ctx.fillText(action, CW/2+240, sy);
    }
    ctx.font='13px serif'; ctx.fillStyle=C.TEXT_SECONDARY; ctx.textAlign='center';
    ctx.fillText('[Enter] or [Esc] — Back', CW/2, CH-24);
  },
};
