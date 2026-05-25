window.ER = window.ER || {};

class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = ER.config.CANVAS_WIDTH;
    this.height = ER.config.CANVAS_HEIGHT;
    canvas.width = this.width;
    canvas.height = this.height;

    // Core systems (instantiated here)
    this.camera = new ER.Camera();
    this.particles = new ER.ParticleSystem();
    ER.particles = this.particles; // expose globally

    // Game state
    this.state = 'main_menu'; // main_menu | char_create | playing | paused | grace_menu | level_up | inventory | dialogue | death | transition | controls | shop
    this.prevState = null;

    // World
    this.currentAreaId = 'limgrave';
    this.currentArea = null;
    this.enemies = [];
    this.projectiles = [];
    this.defeatedEnemyIds = new Set();
    this.defeatedBossIds = new Set();
    this.currentBoss = null;

    // Player
    this.player = null;
    this.inventory = new ER.Inventory();

    // Timing
    this.lastTime = 0;
    this.dt = 0;
    this.time = 0;
    this.hitstop = 0;

    // UI state
    this.areaNotifTimer = 0;
    this.areaNotifText = '';
    this.areaNotifSubtitle = '';
    this.fadeAlpha = 0;
    this.fadingIn = false;
    this.fadingOut = false;
    this.fadeTimer = 0;
    this.fadeCallback = null;
    this.deathTimer = 0;
    this.nearGrace = null;
    this.nearNPC = null;
    this.nearBloodstain = null;
    this.bossIntroTimer = 0;

    // Save data
    this.saveSlot = 'er_save_1';
  }

  // ==================== INIT ====================
  init() {
    ER.game = this;
    this.loop(0);
  }

  // ==================== GAME LOOP ====================
  loop(timestamp) {
    const rawDt = Math.min((timestamp - this.lastTime) / 1000, 0.05);
    this.lastTime = timestamp;
    this.time += rawDt;

    // Hitstop: pause game briefly on impact
    if (this.hitstop > 0) {
      this.hitstop -= rawDt;
      this.dt = 0;
    } else {
      this.dt = rawDt;
    }

    this.update(this.dt);
    this.draw();
    ER.input.update();

    requestAnimationFrame(t => this.loop(t));
  }

  // ==================== UPDATE ====================
  update(dt) {
    // Fade transitions
    if (this.fadingOut) {
      this.fadeTimer -= dt;
      this.fadeAlpha = 1 - (this.fadeTimer / ER.config.TIMINGS.AREA_TRANSITION);
      if (this.fadeTimer <= 0) {
        this.fadingOut = false;
        this.fadeAlpha = 1;
        if (this.fadeCallback) { this.fadeCallback(); this.fadeCallback = null; }
        this.fadingIn = true;
        this.fadeTimer = ER.config.TIMINGS.AREA_TRANSITION;
      }
    } else if (this.fadingIn) {
      this.fadeTimer -= dt;
      this.fadeAlpha = this.fadeTimer / ER.config.TIMINGS.AREA_TRANSITION;
      if (this.fadeTimer <= 0) { this.fadingIn = false; this.fadeAlpha = 0; }
    }

    // Area notification countdown
    if (this.areaNotifTimer > 0) this.areaNotifTimer -= dt;

    switch(this.state) {
      case 'main_menu': this._updateMainMenu(dt); break;
      case 'char_create': this._updateCharCreate(dt); break;
      case 'playing': this._updatePlaying(dt); break;
      case 'paused': this._updatePaused(dt); break;
      case 'grace_menu': this._updateGraceMenu(dt); break;
      case 'level_up': this._updateLevelUp(dt); break;
      case 'inventory': this._updateInventory(dt); break;
      case 'dialogue': this._updateDialogue(dt); break;
      case 'death': this._updateDeath(dt); break;
      case 'controls': this._updateControls(dt); break;
      case 'shop':     this._updateShop(dt); break;
    }
  }

  _updateMainMenu(dt) {
    const result = ER.menus.handleMainMenu(dt);
    if (result === 'newgame') {
      this.state = 'char_create';
    } else if (result === 'continue') {
      if (this._hasSave()) {
        this._loadGame();
      } else {
        this.state = 'char_create';
      }
    } else if (result === 'controls') {
      this.state = 'controls';
    } else if (result === 'quit') {
      // Can't truly quit in browser, go back to menu
    }
  }

  _updateCharCreate(dt) {
    const className = ER.menus.handleCharCreate(dt);
    if (className) {
      this._startNewGame(className);
    }
  }

  _updatePlaying(dt) {
    if (!this.player || !this.player.alive && this.state !== 'death') return;

    const player = this.player;

    // Pause / inventory
    if (ER.input.isPressed('pause')) {
      this.state = 'paused';
      ER.menus.pauseMenuIdx = 0;
      return;
    }
    if (ER.input.isPressed('inventory')) {
      this.state = 'inventory';
      return;
    }

    // Update player
    player.update(dt, this.currentArea);

    // Check interact
    this._checkProximity(player);
    if (ER.input.isPressed('interact')) {
      if (this.nearGrace) {
        this._enterGraceMenu(this.nearGrace);
        return;
      }
      if (this.nearNPC) {
        if (this.nearNPC.shopItems) {
          this._startShop(this.nearNPC);
        } else {
          this._startDialogue(this.nearNPC);
        }
        return;
      }
      if (this.nearBloodstain) {
        player.collectRunes(this.nearBloodstain.runes);
        player.bloodstain = null;
        this.nearBloodstain = null;
        ER.audio.play('rune_collect');
        this.particles.runeCollect(player.centerX, player.centerY);
        return;
      }
    }

    // Check fog wall
    this._checkFogWall(player);

    // Update enemies
    for (const e of this.enemies) {
      if (e.alive) e.update(dt, this.currentArea, player);
    }

    // Update boss
    if (this.currentBoss && this.currentBoss.alive) {
      this.currentBoss.update(dt, this.currentArea, player);
    }

    // Combat resolution
    const allEnemies = this.currentBoss ? [...this.enemies, this.currentBoss] : this.enemies;
    ER.combat.processAll(player, allEnemies, this.projectiles);

    // Collect runes from dead enemies
    for (let i = this.enemies.length-1; i>=0; i--) {
      const e = this.enemies[i];
      if (e.isDead && !this.defeatedEnemyIds.has(e.id)) {
        this.defeatedEnemyIds.add(e.id);
        player.collectRunes(e.runeReward);
        this.particles.runeCollect(e.centerX, e.centerY);
      }
    }

    // Boss death
    if (this.currentBoss && this.currentBoss.isDead && !this.defeatedBossIds.has(this.currentBoss.id)) {
      this.defeatedBossIds.add(this.currentBoss.id);
      player.defeatedBosses.add(this.currentBoss.type);
      player.collectRunes(this.currentBoss.runeReward);
      this.particles.runeCollect(this.currentBoss.centerX, this.currentBoss.centerY);
      this._showAreaNotification('GREAT ENEMY FELLED', 'Runes obtained', 4.0);
      this.currentBoss = null;
      // Restore area BGM after boss music
      ER.audio.stopBgm(3.0);
      const areaBgm = this.currentArea.bgm || 'explore';
      setTimeout(() => { if (this.state === 'playing') ER.audio.startBgm(areaBgm); }, 3500);
      // Open fog wall
      this._clearFogWalls();
    }

    // Player death
    if (!player.alive) {
      this.state = 'death';
      this.deathTimer = 0;
      this._saveGame();
      return;
    }

    // Area transitions
    this._checkTransitions(player);

    // Update particles
    this.particles.update(dt);
    this.camera.follow(player, dt);
    this.camera.update(dt);

    // Auto-save occasionally
    this._autoSaveTimer = (this._autoSaveTimer||0) + dt;
    if (this._autoSaveTimer > 60) { this._autoSaveTimer = 0; this._saveGame(); }
  }

  _updatePaused(dt) {
    const result = ER.menus.handlePause(dt);
    if (result === 'resume') this.state = 'playing';
    else if (result === 'inventory') this.state = 'inventory';
    else if (result === 'mainmenu') { this._saveGame(); this.state = 'main_menu'; }
  }

  _updateGraceMenu(dt) {
    const result = ER.menus.handleGraceMenu(dt, this.player);
    if (result === 'close') { this.state = 'playing'; }
    else if (result === 'rest') {
      this.player.restAtGrace(ER.menus.activeGrace.id, ER.menus.activeGrace.x, ER.menus.activeGrace.y);
      this._respawnEnemies();
      this._saveGame();
      this._showAreaNotification(ER.menus.activeGrace.name, 'Site of Grace', 2.5);
      this.state = 'playing';
    }
    else if (result === 'levelup') { this.state = 'level_up'; ER.menus.levelUpStatIdx=0; }
    else if (result === 'inventory') { this.state = 'inventory'; }
    else if (result === 'mainmenu') { this._saveGame(); this.state = 'main_menu'; }
  }

  _updateLevelUp(dt) {
    const result = ER.menus.handleLevelUp(dt, this.player);
    if (result === 'back') this.state = 'grace_menu';
    // 'leveled' — stay in level up screen so player can keep spending
  }

  _updateInventory(dt) {
    const result = ER.menus.handleInventory(dt, this.player);
    if (result === 'close') {
      this.state = this.prevState === 'grace_menu' ? 'grace_menu' : 'playing';
    }
  }

  _updateDialogue(dt) {
    if (ER.input.isPressed('interact') || ER.input.isPressed('confirm')) {
      ER.audio.play('menu_confirm');
      ER.menus.dialogueLineIdx++;
      if (!ER.menus.activeDialogue || ER.menus.dialogueLineIdx >= ER.menus.activeDialogue.lines.length) {
        ER.menus.activeDialogue = null;
        ER.menus.dialogueLineIdx = 0;
        this.state = 'playing';
      }
    }
    if (ER.input.isPressed('pause')) {
      ER.menus.activeDialogue = null;
      this.state = 'playing';
    }
  }

  _updateDeath(dt) {
    this.deathTimer += dt;
    if (this.deathTimer > ER.config.TIMINGS.DEATH_SCREEN && ER.input.isPressed('confirm')) {
      this._respawnPlayer();
    }
  }

  _updateControls(dt) {
    if (ER.input.isPressed('confirm') || ER.input.isPressed('pause')) {
      this.state = 'main_menu';
    }
  }

  // ==================== DRAW ====================
  draw() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, this.width, this.height);

    switch(this.state) {
      case 'main_menu': ER.menus.drawMainMenu(ctx); break;
      case 'char_create': ER.menus.drawCharCreate(ctx); break;
      case 'controls': ER.menus.drawControls(ctx); break;
      case 'playing':
      case 'paused':
      case 'grace_menu':
      case 'level_up':
      case 'inventory':
      case 'dialogue':
      case 'death':
      case 'shop':
        this._drawWorld(ctx);
        break;
    }
  }

  _drawWorld(ctx) {
    if (!this.currentArea || !this.player) return;

    // Camera transform
    this.camera.apply(ctx);

    // Tiles
    ER.TileMap.draw(ctx, this.currentArea, this.camera, this.time);

    // Bloodstain in world
    if (this.player.bloodstain) {
      ER.ui.drawBloodstain(ctx, this.player.bloodstain.x, this.player.bloodstain.y);
    }

    // NPCs
    this._drawNPCs(ctx);

    // Enemies
    for (const e of this.enemies) if (e.alive) e.draw(ctx);
    if (this.currentBoss && this.currentBoss.alive) this.currentBoss.draw(ctx);

    // Particles (behind player)
    this.particles.draw(ctx);

    // Player
    this.player.draw(ctx);

    // Projectiles
    ER.combat.drawProjectiles(ctx, this.projectiles);

    this.camera.restore(ctx);

    // HUD (screen space)
    if (this.state === 'playing') {
      ER.ui.drawHUD(ctx, this.player, this.currentBoss);
      if (this.nearGrace) ER.ui.drawGracePrompt(ctx, this.nearGrace.name);
      else if (this.nearNPC) ER.ui.drawInteractPrompt(ctx, this.nearNPC.type.replace(/_/g,' ').replace(/\b\w/g,c=>c.toUpperCase()));
      else if (this.nearBloodstain) ER.ui.drawBloodstainPrompt(ctx, this.player.bloodstain.runes);
      if (this.areaNotifTimer > 0) {
        const t = Math.min(1, this.areaNotifTimer / 1.0);
        const alpha = t < 0.3 ? t/0.3 : t > 0.7 ? (1-t)/0.3 : 1;
        ER.ui.drawAreaNotification(ctx, this.areaNotifText, this.areaNotifSubtitle, alpha);
      }
    }
    if (this.state === 'paused') ER.menus.drawPause(ctx);
    if (this.state === 'grace_menu') ER.menus.drawGraceMenu(ctx, this.player);
    if (this.state === 'level_up') ER.menus.drawLevelUp(ctx, this.player);
    if (this.state === 'inventory') ER.menus.drawInventory(ctx, this.player);
    if (this.state === 'shop' && ER.menus.activeShop) {
      ER.menus.drawShop(ctx, ER.menus.activeShop, this.player);
    }
    if (this.state === 'dialogue' && ER.menus.activeDialogue) {
      const d = ER.menus.activeDialogue;
      ER.ui.drawDialogue(ctx, d.npcName, d.lines[ER.menus.dialogueLineIdx], ER.menus.dialogueLineIdx, d.lines.length);
    }
    if (this.state === 'death') {
      const alpha = Math.min(1, this.deathTimer / ER.config.TIMINGS.YOU_DIED_FADE_IN);
      ER.ui.drawFade(ctx, Math.min(0.7, alpha * 0.7));
      if (this.deathTimer > 0.5) ER.menus.drawDeathScreen(ctx, Math.min(1, (this.deathTimer - 0.5) / 0.8));
      if (this.deathTimer > ER.config.TIMINGS.DEATH_SCREEN) {
        const C = ER.config.COLORS;
        ctx.font='14px serif'; ctx.fillStyle=C.TEXT_SECONDARY; ctx.textAlign='center';
        ctx.fillText('[Enter] to continue', this.width/2, this.height*0.65);
      }
    }
    // Fade overlay
    if (this.fadeAlpha > 0.01) ER.ui.drawFade(ctx, this.fadeAlpha);
  }

  _drawNPCs(ctx) {
    if (!this.currentArea) return;
    for (const npc of (this.currentArea.npcs||[])) {
      const C = ER.config.COLORS;
      // Simple NPC: golden figure
      ctx.fillStyle = '#806040';
      ctx.fillRect(npc.x+4, npc.y+4, 20, 28);
      ctx.fillStyle = '#a08060';
      ctx.beginPath(); ctx.arc(npc.x+14, npc.y+4, 8, 0, Math.PI*2); ctx.fill();
      // Glow if nearby
      const pd = ER.utils.distance(npc.x+14, npc.y+16, this.player.centerX, this.player.centerY);
      if (pd < 80) {
        ctx.strokeStyle = C.GRACE_GLOW;
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(npc.x+14, npc.y, 5, 0, Math.PI*2); ctx.stroke();
      }
    }
  }

  // ==================== WORLD MANAGEMENT ====================
  loadArea(areaId, startX, startY) {
    this.currentAreaId = areaId;
    this.currentArea = ER.mapData.getArea(areaId);
    if (!this.currentArea) { console.error('Area not found:', areaId); return; }

    // Camera bounds
    const ts = ER.config.TILE_SIZE;
    this.camera.setWorldBounds(this.currentArea.width * ts, this.currentArea.height * ts);

    // Position player
    if (this.player && startX !== undefined) {
      this.player.x = startX;
      this.player.y = startY;
      this.player.vx = 0; this.player.vy = 0;
    }

    // Center camera immediately
    if (this.player) {
      this.camera.x = this.player.centerX;
      this.camera.y = this.player.centerY;
    }

    // Spawn enemies
    this.enemies = [];
    this.currentBoss = null;
    for (const spawn of (this.currentArea.enemySpawns||[])) {
      if (this.defeatedEnemyIds.has(spawn.id)) continue;
      const e = ER.enemies.createEnemy(spawn.type, spawn.x, spawn.y, spawn.level, spawn.runes);
      e.id = spawn.id;
      e.onDeath = (enemy) => {};
      this.enemies.push(e);
    }

    // Boss
    const bs = this.currentArea.bossSpawn;
    if (bs && !this.defeatedBossIds.has(bs.id) && !this.player.defeatedBosses.has(bs.type)) {
      this.currentBoss = ER.bosses.createBoss(bs.type, bs.x, bs.y);
      if (this.currentBoss) {
        this.currentBoss.id = bs.id;
        this.currentBoss.hasEnteredArena = false;
        this.currentBoss.onDeath = (b) => {};
      }
    }

    // Start area BGM
    ER.audio.startBgm(this.currentArea.bgm || 'explore');

    // Area notification
    this._showAreaNotification(this.currentArea.name, this.currentArea.subtitle);
    this.particles.clear();
  }

  _checkTransitions(player) {
    for (const tr of (this.currentArea.transitions||[])) {
      if (ER.utils.rectOverlap(player.x, player.y, player.width, player.height, tr.x, tr.y, tr.w, tr.h)) {
        this._transitionToArea(tr.targetArea, tr.targetX, tr.targetY);
        return;
      }
    }
  }

  _transitionToArea(areaId, tx, ty) {
    if (this.fadingOut || this.fadingIn) return;
    this.fadingOut = true;
    this.fadeTimer = ER.config.TIMINGS.AREA_TRANSITION;
    this.fadeAlpha = 0;
    this.fadeCallback = () => {
      this.loadArea(areaId, tx, ty);
      this._saveGame();
    };
  }

  _checkFogWall(player) {
    const BUF = 10; // px buffer so trigger fires when player touches the wall edge
    for (const fw of (this.currentArea.fogWalls||[])) {
      if (ER.utils.rectOverlap(
        player.x - BUF, player.y - BUF, player.width + BUF*2, player.height + BUF*2,
        fw.x, fw.y, fw.w, fw.h
      )) {
        if (this.currentBoss && !this.currentBoss.hasEnteredArena) {
          this.currentBoss.hasEnteredArena = true;
          this.currentBoss.startIntro();
          ER.audio.play('fog_wall');
          ER.audio.startBgm('boss');
          this._showAreaNotification(this.currentBoss.titleName, this.currentBoss.subtitle, 4.0);
        }
        // Push player back
        player.x -= player.vx * this.dt * 2;
        player.y -= player.vy * this.dt * 2;
        if (this.currentBoss && !this.currentBoss.hasEnteredArena) {
          player.x = Math.min(player.x, fw.x - player.width - 4);
        }
        return;
      }
    }
  }

  _clearFogWalls() {
    if (!this.currentArea) return;
    for (const fw of (this.currentArea.fogWalls||[])) {
      // Replace FOG tiles with DUNGEON
      const ts = ER.config.TILE_SIZE;
      const x1 = Math.floor(fw.x/ts);
      const y1 = Math.floor(fw.y/ts);
      const x2 = Math.floor((fw.x+fw.w)/ts);
      const y2 = Math.floor((fw.y+fw.h)/ts);
      for (let ty=y1; ty<=y2; ty++) {
        for (let tx=x1; tx<=x2; tx++) {
          if (this.currentArea.tiles[ty] && this.currentArea.tiles[ty][tx] === ER.TILE.FOG) {
            this.currentArea.tiles[ty][tx] = ER.TILE.DUNGEON;
          }
        }
      }
    }
    this.currentArea.fogWalls = [];
  }

  _checkProximity(player) {
    this.nearGrace = null;
    this.nearNPC = null;
    this.nearBloodstain = null;
    const range = 64;
    for (const grace of (this.currentArea.graces||[])) {
      if (ER.utils.distance(player.centerX, player.centerY, grace.x, grace.y) < range) {
        this.nearGrace = grace; break;
      }
    }
    if (!this.nearGrace) {
      for (const npc of (this.currentArea.npcs||[])) {
        if (ER.utils.distance(player.centerX, player.centerY, npc.x+14, npc.y+14) < 60) {
          this.nearNPC = npc; break;
        }
      }
    }
    if (!this.nearGrace && !this.nearNPC && player.bloodstain) {
      if (ER.utils.distance(player.centerX, player.centerY, player.bloodstain.x, player.bloodstain.y) < 48) {
        this.nearBloodstain = player.bloodstain;
      }
    }
  }

  _respawnEnemies() {
    this.defeatedEnemyIds.clear();
    this.loadArea(this.currentAreaId, this.player.x, this.player.y);
  }

  spawnProjectile(opts) {
    this.projectiles.push({
      x: opts.x, y: opts.y,
      vx: opts.vx, vy: opts.vy,
      damage: opts.damage,
      damageType: opts.damageType || 'magic',
      color: opts.color || '#4488ff',
      source: opts.source,
      range: opts.range || 500,
      distTraveled: 0,
      dead: false,
    });
  }

  // ==================== GAME START/LOAD ====================
  _startNewGame(className) {
    const area = ER.mapData.getArea('limgrave');
    const start = area.playerStart;
    this.player = new ER.Player(start.x, start.y, className);
    this.player.fullRestore();
    this.inventory = new ER.Inventory();
    this.inventory.addItem('crimson_flask', 4);
    // Give some starting items based on class
    const cls = ER.config.CLASSES[className];
    if (cls.startWeapon) this.inventory.addItem(cls.startWeapon);
    if (cls.startShield) this.inventory.addItem(cls.startShield);
    this.defeatedEnemyIds.clear();
    this.defeatedBossIds.clear();
    this.currentAreaId = 'limgrave';
    this.loadArea('limgrave', start.x, start.y);
    this.player.restAtGrace(start.grace, area.graces[0].x, area.graces[0].y);
    this._showAreaNotification('Limgrave', 'A vast land of grace');
    this.state = 'playing';
  }

  _respawnPlayer() {
    if (!this.player) return;
    const lx = this.player.lastGraceX || this.player.x;
    const ly = this.player.lastGraceY || this.player.y;
    const areaId = this._findGraceArea(this.player.lastGrace) || 'limgrave';
    this.player.isDead = false;
    this.player.state = 'idle';
    this.player.hp = this.player.maxHp;
    this.player.fp = this.player.maxFp;
    this.player.stamina = this.player.maxStamina;
    this.player.crimsonFlasks = this.player.maxCrimsonFlasks;
    this.player.ceruleanFlasks = this.player.maxCeruleanFlasks;
    this.player.vx = 0; this.player.vy = 0;
    this.player.activeHitboxes = [];
    this.player.floatingTexts = [];
    this.defeatedEnemyIds.clear();
    this.loadArea(areaId, lx, ly);
    this._showAreaNotification(this.currentArea.name, 'Returned to Grace', 2.5);
    this.state = 'playing';
  }

  _findGraceArea(graceId) {
    if (!graceId) return 'limgrave';
    for (const [id, area] of Object.entries(ER.mapData.areas)) {
      if ((area.graces||[]).some(g => g.id === graceId)) return id;
    }
    return 'limgrave';
  }

  _enterGraceMenu(grace) {
    ER.menus.activeGrace = grace;
    ER.menus.graceMenuIdx = 0;
    this.state = 'grace_menu';
  }

  _startShop(npc) {
    ER.menus.activeShop = npc;
    ER.menus.shopItemIdx = 0;
    this.state = 'shop';
    ER.audio.play('menu_confirm');
  }

  _updateShop(dt) {
    const result = ER.menus.handleShop(dt, this.player);
    if (result === 'close') {
      this.state = 'playing';
      ER.menus.activeShop = null;
    }
  }

  _startDialogue(npc) {
    ER.menus.activeDialogue = {
      npcName: npc.type.replace(/_/g,' ').replace(/\b\w/g,c=>c.toUpperCase()),
      lines: npc.dialogue || ['...'],
    };
    ER.menus.dialogueLineIdx = 0;
    this.state = 'dialogue';
  }

  _showAreaNotification(text, subtitle='', duration=3.0) {
    this.areaNotifText = text;
    this.areaNotifSubtitle = subtitle;
    this.areaNotifTimer = duration;
  }

  // ==================== SAVE / LOAD ====================
  _saveGame() {
    if (!this.player) return;
    const data = {
      player: this.player.serialize(),
      inventory: this.inventory.serialize(),
      currentAreaId: this.currentAreaId,
      defeatedEnemyIds: [...this.defeatedEnemyIds],
      defeatedBossIds: [...this.defeatedBossIds],
    };
    try { localStorage.setItem(this.saveSlot, JSON.stringify(data)); } catch(e) {}
  }

  _hasSave() {
    return !!localStorage.getItem(this.saveSlot);
  }

  _loadGame() {
    const raw = localStorage.getItem(this.saveSlot);
    if (!raw) { this.state = 'char_create'; return; }
    try {
      const data = JSON.parse(raw);
      this.player = ER.Player.deserialize(data.player);
      this.inventory = new ER.Inventory();
      this.inventory.deserialize(data.inventory || []);
      this.defeatedEnemyIds = new Set(data.defeatedEnemyIds || []);
      this.defeatedBossIds = new Set(data.defeatedBossIds || []);
      this.player.defeatedBosses = new Set(data.player.defeatedBosses || []);
      const areaId = data.currentAreaId || 'limgrave';
      this.loadArea(areaId, this.player.x, this.player.y);
      this.state = 'playing';
    } catch(e) {
      console.error('Save load failed:', e);
      this.state = 'char_create';
    }
  }
}

// ==================== BOOT ====================
window.addEventListener('load', () => {
  const canvas = document.getElementById('gameCanvas');
  if (!canvas) { console.error('Canvas not found'); return; }
  const game = new Game(canvas);
  game.init();
});
