window.ER = window.ER || {};

class Player extends ER.Entity {
  constructor(x, y, className) {
    super(x, y, ER.config.PLAYER.WIDTH, ER.config.PLAYER.HEIGHT);
    this.team = 0;
    this.isPlayer = true;
    this.name = 'Tarnished';
    this.className = className || 'vagabond';

    // Apply class stats
    const cls = ER.config.CLASSES[this.className];
    this.stats = { ...cls.stats };
    this.level = cls.level;
    this.totalRunes = 0; // total runes ever collected
    this.heldRunes = 0;  // current runes on hand
    this.bloodstain = null; // { x, y, runes } - rune retrieval spot

    // Equipment
    this.equipment = {
      weapon: cls.startWeapon || 'longsword',
      shield: cls.startShield || null,
      head: null, chest: null, arms: null, legs: null, talisman: null,
    };

    // Flask system
    this.crimsonFlasks = ER.config.PLAYER.BASE_CRIMSON_FLASKS;
    this.maxCrimsonFlasks = ER.config.PLAYER.BASE_CRIMSON_FLASKS;
    this.ceruleanFlasks = ER.config.PLAYER.BASE_CERULEAN_FLASKS;
    this.maxCeruleanFlasks = ER.config.PLAYER.BASE_CERULEAN_FLASKS;
    this.currentFlask = 'crimson'; // toggle with Q

    // Spells
    this.equippedSpell = cls.startSpell || cls.startIncantation || null;
    this.spells = [];
    if (cls.startSpell) this.spells.push(cls.startSpell);
    if (cls.startIncantation) this.spells.push(cls.startIncantation);

    // Combat state
    this.attackCombo = 0;       // 0, 1, 2 - combo counter
    this.comboTimer = 0;        // window to chain next hit
    this.attackTimer = 0;       // current attack animation remaining
    this.attackPhase = 'none';  // 'none'|'windup'|'active'|'recovery'
    this.rollTimer = 0;
    this.rollDirX = 0;
    this.rollDirY = 0;
    this.castTimer = 0;

    // Parry state
    this.parryTimer = 0;
    this.riposteTimer = 0;

    // Visual
    this.swordAngle = 0;
    this.targetSwordAngle = 0;
    this.bodyTilt = 0;
    this.walkCycle = 0;

    // Footstep
    this.footstepTimer = 0;

    // Last grace site
    this.lastGrace = null;
    this.lastGraceX = x;
    this.lastGraceY = y;

    // Defeated bosses
    this.defeatedBosses = new Set();

    // Damage numbers (floating text)
    this.floatingTexts = [];

    this.recalcStats();
  }

  recalcStats() {
    const s = this.stats;
    const C = ER.config.PLAYER;
    this.maxHp = C.BASE_HP + s.vig * C.HP_PER_VIGOR;
    this.maxFp = C.BASE_FP + s.mnd * C.FP_PER_MIND;
    this.maxStamina = C.BASE_STAMINA + s.end * C.STAMINA_PER_ENDURANCE;
    this.maxPoise = C.POISE + (s.end - 10) * 2;
    // Clamp to max
    this.hp = Math.min(this.hp, this.maxHp);
    this.fp = Math.min(this.fp, this.maxFp);
    this.stamina = Math.min(this.stamina, this.maxStamina);
    // Starting values (first init - hp == 0 check)
    if (this.hp === 0) {
      this.hp = this.maxHp;
      this.fp = this.maxFp;
      this.stamina = this.maxStamina;
    }
  }

  fullRestore() {
    this.hp = this.maxHp;
    this.fp = this.maxFp;
    this.stamina = this.maxStamina;
    this.crimsonFlasks = this.maxCrimsonFlasks;
    this.ceruleanFlasks = this.maxCeruleanFlasks;
  }

  getWeapon() {
    return ER.items.weapons[this.equipment.weapon] || ER.items.weapons.longsword;
  }

  getShield() {
    return this.equipment.shield ? ER.items.shields[this.equipment.shield] : null;
  }

  // Damage output including stat scaling
  calcDamage(weapon, isHeavy) {
    const w = weapon || this.getWeapon();
    let base = w.damage * (isHeavy ? 1.6 : 1.0);
    const s = this.stats;
    // Scaling (simplified)
    const scaleLookup = {'S':1.4,'A':1.2,'B':1.0,'C':0.8,'D':0.6,'E':0.4,'-':0};
    const strScale = scaleLookup[w.scaling.str] || 0;
    const dexScale = scaleLookup[w.scaling.dex] || 0;
    const intScale = scaleLookup[w.scaling.int] || 0;
    const faiScale = scaleLookup[w.scaling.fai] || 0;
    base *= (1 + strScale*(s.str-10)/100 + dexScale*(s.dex-10)/100
               + intScale*(s.int-10)/100 + faiScale*(s.fai-10)/100);
    return Math.round(base);
  }

  // === ACTIONS ===

  tryLightAttack() {
    if (this.state === 'dead' || this.state === 'dodge') return false;
    if (this.state === 'hurt') return false;
    const weapon = this.getWeapon();
    const stam = weapon.stamCost || ER.config.PLAYER.LIGHT_ATK_STAM;
    if (this.stamina < stam) { ER.audio.play('stamina_empty'); return false; }
    this.stamina -= stam;
    this.staminaRegenTimer = ER.config.PLAYER.STAMINA_REGEN_DELAY;
    this.isBlocking = false;
    // Advance combo
    if (this.comboTimer > 0 && this.attackCombo < 2) {
      this.attackCombo++;
    } else {
      this.attackCombo = 0;
    }
    this.comboTimer = ER.config.COMBAT.COMBO_WINDOW;
    this._startAttack(false);
    return true;
  }

  tryHeavyAttack() {
    if (this.state === 'dead' || this.state === 'dodge') return false;
    if (this.state === 'hurt') return false;
    const weapon = this.getWeapon();
    const stam = weapon.heavyStamCost || ER.config.PLAYER.HEAVY_ATK_STAM;
    if (this.stamina < stam) { ER.audio.play('stamina_empty'); return false; }
    this.stamina -= stam;
    this.staminaRegenTimer = ER.config.PLAYER.STAMINA_REGEN_DELAY;
    this.isBlocking = false;
    this.attackCombo = 0;
    this._startAttack(true);
    return true;
  }

  _startAttack(isHeavy) {
    const weapon = this.getWeapon();
    const speed = weapon.attackSpeed || 1.0;
    const windupTime = isHeavy ? 0.22/speed : 0.12/speed;
    const activeTime = 0.1;
    const recovTime = isHeavy ? 0.35/speed : 0.20/speed;
    this.attackTimer = windupTime + activeTime + recovTime;
    this.attackPhase = 'windup';
    this.state = 'attack';
    this._attackIsHeavy = isHeavy;
    this._attackWindup = windupTime;
    this._attackActive = activeTime;
    this._attackRecov = recovTime;
    this._attackTotal = this.attackTimer;
    ER.audio.play('sword_swing');
    // Spawn hitbox on active frame via timer
    this._spawnHitboxTimer = windupTime;
    this._hitboxSpawned = false;
  }

  _spawnAttackHitbox() {
    const weapon = this.getWeapon();
    const isHeavy = this._attackIsHeavy;
    const damage = this.calcDamage(weapon, isHeavy);
    const dir = ER.utils.dirToVec(this.facing);
    const cx = this.centerX + dir.x * 30;
    const cy = this.centerY + dir.y * 30;
    const range = weapon.range || 50;
    const hw = this.facing === 'left' || this.facing === 'right' ? range : 44;
    const hh = this.facing === 'up' || this.facing === 'down' ? range : 44;
    const hx = cx - hw/2;
    const hy = cy - hh/2;
    const knockX = dir.x * (isHeavy ? 80 : 50);
    const knockY = dir.y * (isHeavy ? 80 : 50);
    this.activeHitboxes.push(new ER.AttackHitbox({
      x: hx, y: hy, w: hw, h: hh,
      damage, damageType: weapon.damageType,
      knockback: { x: knockX, y: knockY },
      stunTime: isHeavy ? 0.5 : 0.3,
      poiseDamage: isHeavy ? ER.config.COMBAT.POISE_DAMAGE_HEAVY || 25 : 15,
      source: this,
      lifetime: 0.12,
    }));

    // Visual spark at hit point
    if (window.ER.particles) {
      const ang = Math.atan2(dir.y, dir.x);
      ER.particles.swordSlash(cx, cy, ang);
    }
    ER.audio.play(isHeavy ? 'sword_hit_heavy' : 'sword_hit');
  }

  tryDodge() {
    if (this.state === 'dodge' || this.state === 'dead') return false;
    if (this.stamina < ER.config.PLAYER.ROLL_STAM) { ER.audio.play('stamina_empty'); return false; }
    this.stamina -= ER.config.PLAYER.ROLL_STAM;
    this.staminaRegenTimer = ER.config.PLAYER.STAMINA_REGEN_DELAY;
    this.state = 'dodge';
    this.rollTimer = ER.config.PLAYER.ROLL_DURATION;
    const mv = ER.input.getMoveVector();
    if (mv.x !== 0 || mv.y !== 0) {
      this.rollDirX = mv.x; this.rollDirY = mv.y;
    } else {
      const d = ER.utils.dirToVec(this.facing);
      this.rollDirX = d.x; this.rollDirY = d.y;
    }
    this.isBlocking = false;
    this.isInvincible = false;
    ER.audio.play('dodge');
    if (ER.particles) ER.particles.dustPuff(this.centerX, this.centerY);
    return true;
  }

  tryBlock() {
    if (this.state === 'dodge' || this.state === 'dead' || this.state === 'attack') return;
    if (!this.getShield() && !this.getWeapon()) return;
    this.isBlocking = true;
  }

  tryUseFlask() {
    if (this.state === 'dead' || this.state === 'dodge') return false;
    if (this.currentFlask === 'crimson') {
      if (this.crimsonFlasks <= 0) return false;
      this.crimsonFlasks--;
      const heal = this.maxHp * ER.config.PLAYER.FLASK_CRIMSON_HEAL;
      this.heal(heal);
      ER.audio.play('flask_use');
      this.addFloatingText('+' + Math.round(heal) + ' HP', ER.config.COLORS.HP_BRIGHT);
      return true;
    } else {
      if (this.ceruleanFlasks <= 0) return false;
      this.ceruleanFlasks--;
      const restore = this.maxFp * ER.config.PLAYER.FLASK_CERULEAN_RESTORE;
      this.restoreFP(restore);
      ER.audio.play('flask_use');
      this.addFloatingText('+' + Math.round(restore) + ' FP', ER.config.COLORS.FP_BRIGHT);
      return true;
    }
  }

  tryCastSpell() {
    if (!this.equippedSpell || this.state === 'dead' || this.state === 'dodge') return false;
    if (this.state === 'attack' || this.state === 'casting') return false;
    const spell = ER.items.spells[this.equippedSpell];
    if (!spell) return false;
    if (this.fp < spell.fpCost) { ER.audio.play('stamina_empty'); return false; }
    this.fp -= spell.fpCost;
    this.staminaRegenTimer = 0.3;
    this.state = 'casting';
    this.castTimer = spell.castTime;
    this._pendingSpell = this.equippedSpell;
    return true;
  }

  collectRunes(amount) {
    this.heldRunes += amount;
    this.totalRunes += amount;
    ER.audio.play('rune_collect');
    this.addFloatingText('+' + ER.utils.formatNumber(amount) + ' Runes', ER.config.COLORS.RUNE_COLOR);
  }

  addFloatingText(text, color, size=16) {
    this.floatingTexts.push({
      text, color: color||'#ffffff', size,
      x: this.centerX + ER.utils.randomFloat(-20, 20),
      y: this.y - 10,
      vy: -60,
      life: ER.config.TIMINGS.DAMAGE_NUMBER,
      maxLife: ER.config.TIMINGS.DAMAGE_NUMBER,
    });
  }

  restAtGrace(graceId, graceX, graceY) {
    this.fullRestore();
    this.lastGrace = graceId;
    this.lastGraceX = graceX;
    this.lastGraceY = graceY;
    this.bloodstain = null;
    ER.audio.play('grace_activate');
    if (ER.particles) ER.particles.graceActivate(graceX, graceY);
  }

  die() {
    if (this.isDead) return;
    this.isDead = true;
    this.state = 'dead';
    // Drop runes as bloodstain
    if (this.heldRunes > 0) {
      this.bloodstain = { x: this.centerX, y: this.centerY, runes: this.heldRunes };
      this.heldRunes = 0;
    }
    ER.audio.play('death');
    if (ER.particles) ER.particles.deathBurst(this.centerX, this.centerY);
    if (this.onDeath) this.onDeath(this);
  }

  levelUp(stat) {
    const cost = this.getNextLevelCost();
    if (this.heldRunes < cost) return false;
    this.heldRunes -= cost;
    this.stats[stat]++;
    this.level++;
    this.recalcStats();
    ER.audio.play('level_up');
    return true;
  }

  getNextLevelCost() {
    const C = ER.config.RUNES;
    return Math.round(C.LEVEL_BASE_COST * Math.pow(C.LEVEL_COST_SCALE, this.level - 1));
  }

  update(dt, area) {
    if (this.isDead) {
      this._updateFloatingTexts(dt);
      return;
    }

    const C = ER.config.PLAYER;
    const inp = ER.input;

    // Update timers
    this.stateTimer -= dt;
    this.comboTimer = Math.max(0, this.comboTimer - dt);
    this.hitCooldown = Math.max(0, this.hitCooldown - dt);
    this.updateStamina(dt);
    this.updatePoise(dt);
    this.updateHitboxes(dt);
    this.updateStatusEffects(dt);

    // State machine
    switch(this.state) {
      case 'idle':
      case 'walk':
        this._handleMovement(dt, C, area);
        this._handleCombatInput();
        if (!this.isBlocking || !this.getShield()) this.isBlocking = false;
        break;

      case 'attack':
        // Allow movement during recovery
        this.attackTimer -= dt;
        if (this._spawnHitboxTimer > 0) {
          this._spawnHitboxTimer -= dt;
          if (this._spawnHitboxTimer <= 0 && !this._hitboxSpawned) {
            this._hitboxSpawned = true;
            this._spawnAttackHitbox();
          }
        }
        // Determine phase
        const elapsed = this._attackTotal - this.attackTimer;
        if (elapsed < this._attackWindup) this.attackPhase = 'windup';
        else if (elapsed < this._attackWindup + this._attackActive) this.attackPhase = 'active';
        else this.attackPhase = 'recovery';
        // During recovery, can chain another attack or cancel with dodge
        if (this.attackPhase === 'recovery') {
          if (inp.isPressed('dodge')) { this.state = 'idle'; this.tryDodge(); break; }
          if (inp.isPressed('lightAtk') && this.comboTimer > 0) { this.tryLightAttack(); break; }
        }
        if (this.attackTimer <= 0) {
          this.state = 'idle';
          this.attackPhase = 'none';
          this.vx = 0; this.vy = 0;
        }
        // Slide forward slightly during active
        if (this.attackPhase === 'active') {
          const d = ER.utils.dirToVec(this.facing);
          this.vx = d.x * 60; this.vy = d.y * 60;
        } else { this.vx = 0; this.vy = 0; }
        break;

      case 'casting':
        this.castTimer -= dt;
        this.vx = 0; this.vy = 0;
        if (this.castTimer <= 0) {
          this._firePendingSpell();
          this.state = 'idle';
        }
        break;

      case 'dodge':
        this.rollTimer -= dt;
        const spd = C.ROLL_SPEED;
        this.vx = this.rollDirX * spd;
        this.vy = this.rollDirY * spd;
        // Update facing from roll dir
        if (this.rollDirX !== 0 || this.rollDirY !== 0) {
          this.facing = ER.utils.getCardinalDir(this.rollDirX, this.rollDirY);
        }
        // I-frames
        const rollProgress = 1 - this.rollTimer / C.ROLL_DURATION;
        this.isInvincible = rollProgress >= C.ROLL_INVINCIBLE_START && rollProgress <= C.ROLL_INVINCIBLE_END;
        if (this.rollTimer <= 0) {
          this.state = 'idle';
          this.isInvincible = false;
          this.vx = 0; this.vy = 0;
        }
        break;

      case 'hurt':
        if (this.stateTimer <= 0) this.state = 'idle';
        // Knockback sliding
        this.vx = this.lastDamageDir.x * 80;
        this.vy = this.lastDamageDir.y * 80;
        break;

      case 'dead':
        this.vx = 0; this.vy = 0;
        break;
    }

    // Apply velocity & resolve collisions
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (area) ER.TileMap.resolveCollision(this, area);

    // Update walk cycle
    if (this.state === 'walk') {
      this.walkCycle += dt * 8;
      this.footstepTimer -= dt;
      if (this.footstepTimer <= 0) {
        this.footstepTimer = 0.35;
        ER.audio.play('footstep');
      }
    }

    // Update weapon angle
    this._updateWeaponAngle(dt);
    this._updateFloatingTexts(dt);
  }

  _handleMovement(dt, C, area) {
    const mv = ER.input.getMoveVector();
    const inp = ER.input;

    if (mv.x !== 0 || mv.y !== 0) {
      this.state = 'walk';
      this.vx = mv.x * C.SPEED;
      this.vy = mv.y * C.SPEED;
      this.facing = ER.utils.getCardinalDir(mv.x, mv.y);
    } else {
      this.state = 'idle';
      this.vx = 0; this.vy = 0;
    }

    // Block
    if (inp.isDown('block') && this.getShield()) {
      this.isBlocking = true;
      this.vx *= 0.5; this.vy *= 0.5; // Slow while blocking
    } else {
      this.isBlocking = false;
    }
  }

  _handleCombatInput() {
    const inp = ER.input;
    if (inp.isPressed('lightAtk')) this.tryLightAttack();
    else if (inp.isPressed('heavyAtk')) this.tryHeavyAttack();
    else if (inp.isPressed('dodge')) this.tryDodge();
    else if (inp.isPressed('useFlask')) this.tryUseFlask();
    else if (inp.isPressed('castSpell')) this.tryCastSpell();
    else if (inp.isPressed('switchFlask')) {
      this.currentFlask = this.currentFlask === 'crimson' ? 'cerulean' : 'crimson';
    }
  }

  _firePendingSpell() {
    if (!this._pendingSpell || !ER.game) return;
    const spell = ER.items.spells[this._pendingSpell];
    if (!spell) return;
    const dir = ER.utils.dirToVec(this.facing);
    if (spell.projectileSpeed) {
      ER.game.spawnProjectile({
        x: this.centerX, y: this.centerY,
        vx: dir.x * spell.projectileSpeed,
        vy: dir.y * spell.projectileSpeed,
        damage: spell.damage,
        damageType: spell.damageType,
        color: spell.color,
        source: this,
        range: spell.range || 500,
        spell: spell.id,
      });
    }
    if (spell.healAmount) {
      this.heal(this.maxHp * spell.healAmount);
      this.addFloatingText('+' + Math.round(this.maxHp * spell.healAmount) + ' HP', '#ffcc44');
      if (ER.particles) ER.particles.graceActivate(this.centerX, this.centerY);
    }
    if (spell.isSlash) {
      const cx = this.centerX + dir.x * 40;
      const cy = this.centerY + dir.y * 40;
      this.activeHitboxes.push(new ER.AttackHitbox({
        x: cx - 30, y: cy - 30, w: 60, h: 60,
        damage: spell.damage,
        damageType: spell.damageType,
        knockback: { x: dir.x*60, y: dir.y*60 },
        stunTime: 0.4, source: this, lifetime: 0.15,
      }));
      if (ER.particles) ER.particles.magicBolt(cx, cy);
    }
    ER.audio.play('sword_swing');
  }

  _updateWeaponAngle(dt) {
    const dirAngles = { right:0, down:Math.PI/2, left:Math.PI, up:-Math.PI/2 };
    let target = dirAngles[this.facing] || 0;
    if (this.state === 'attack') {
      if (this.attackPhase === 'windup') target -= 0.8;
      else if (this.attackPhase === 'active') target += 0.5;
    }
    this.swordAngle = ER.utils.lerp(this.swordAngle, target, Math.min(1, dt * 18));
  }

  _updateFloatingTexts(dt) {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const t = this.floatingTexts[i];
      t.y += t.vy * dt;
      t.vy *= 0.94;
      t.life -= dt;
      if (t.life <= 0) this.floatingTexts.splice(i, 1);
    }
  }

  draw(ctx) {
    if (this.isDead) {
      this._drawDead(ctx);
      this._drawFloatingTexts(ctx);
      return;
    }
    const C = ER.config.COLORS;
    const x = this.x, y = this.y;
    const w = this.width, h = this.height;
    const cx = this.centerX, cy = this.centerY;

    ctx.save();

    // Body lean during walk
    const lean = this.state === 'walk' ? Math.sin(this.walkCycle) * 0.08 : 0;
    ctx.translate(cx, cy + h*0.3);
    ctx.rotate(lean);
    ctx.translate(-cx, -(cy + h*0.3));

    // Shadow
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.ellipse(cx, y+h-2, w*0.45, 5, 0, 0, Math.PI*2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // I-frame glow during dodge
    if (this.isInvincible) {
      ctx.shadowBlur = 14;
      ctx.shadowColor = '#60a8ff';
    }

    // Legs
    const legOff = this.state === 'walk' ? Math.sin(this.walkCycle) * 4 : 0;
    ctx.fillStyle = '#404858';
    ctx.fillRect(x+3, y+h*0.55+legOff, w*0.35, h*0.45);
    ctx.fillRect(x+w*0.38, y+h*0.55-legOff, w*0.35, h*0.45);

    // Torso / armor
    ctx.fillStyle = C.PLAYER_BODY;
    ctx.fillRect(x+2, y+h*0.2, w-4, h*0.5);

    // Cape / cloak back
    const dirVec = ER.utils.dirToVec(this.facing);
    if (this.facing !== 'down') {
      ctx.fillStyle = '#303848';
      ctx.beginPath();
      ctx.moveTo(x+4, y+h*0.25);
      ctx.lineTo(x+w-4, y+h*0.25);
      ctx.lineTo(x+w-2, y+h*0.7 + (this.state==='walk'?lean*8:0));
      ctx.lineTo(x+2, y+h*0.7 + (this.state==='walk'?-lean*8:0));
      ctx.closePath();
      ctx.fill();
    }

    // Head
    ctx.fillStyle = C.PLAYER_OUTLINE;
    ctx.fillRect(x+w*0.22, y, w*0.56, h*0.32);
    // Helmet visor
    ctx.fillStyle = '#1a2030';
    ctx.fillRect(x+w*0.25, y+h*0.08, w*0.5, h*0.1);

    // Arms
    ctx.fillStyle = '#505868';
    const armSwing = this.state === 'walk' ? Math.sin(this.walkCycle + Math.PI) * 5 : 0;
    ctx.fillRect(x-2, y+h*0.22+armSwing, 6, h*0.3);
    ctx.fillRect(x+w-4, y+h*0.22-armSwing, 6, h*0.3);

    // Outline
    ctx.strokeStyle = C.PLAYER_OUTLINE;
    ctx.lineWidth = 1;
    ctx.strokeRect(x+2, y+h*0.2, w-4, h*0.5);

    ctx.shadowBlur = 0;
    ctx.restore();

    // Draw weapon
    this._drawWeapon(ctx);

    // Shield
    if (this.isBlocking && this.getShield()) this._drawShield(ctx);

    // HP bar above
    this._drawHpBar(ctx);
    this._drawFloatingTexts(ctx);
  }

  _drawWeapon(ctx) {
    const weapon = this.getWeapon();
    if (!weapon) return;
    const cx = this.centerX, cy = this.centerY;
    const dir = ER.utils.dirToVec(this.facing);
    const px = cx + dir.x * 10;
    const py = cy + dir.y * 10;

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(this.swordAngle);

    const wl = weapon.width || 44;
    const wh = weapon.height || 7;
    ctx.fillStyle = weapon.color || '#c0c8d0';
    ctx.fillRect(0, -wh/2, wl, wh);
    // Crossguard
    if (weapon.moveset !== 'hammer' && weapon.moveset !== 'fist') {
      ctx.fillStyle = '#888898';
      ctx.fillRect(wl*0.25 - 2, -wh*1.5, 4, wh*3);
    }
    // Blade shine
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(wl*0.3, -wh/2+1, wl*0.6, 2);

    ctx.restore();
  }

  _drawShield(ctx) {
    const shield = this.getShield();
    const dir = ER.utils.dirToVec(this.facing);
    const px = this.centerX + dir.x * 14;
    const py = this.centerY + dir.y * 14;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(Math.atan2(dir.y, dir.x));
    ctx.fillStyle = shield.color || '#8090a0';
    ctx.fillRect(-8, -14, 16, 28);
    ctx.strokeStyle = '#c0c8d0';
    ctx.lineWidth = 1;
    ctx.strokeRect(-8, -14, 16, 28);
    ctx.restore();
  }

  _drawHpBar(ctx) { /* skip for player - shown in HUD */ }

  _drawDead(ctx) {
    ctx.save();
    ctx.globalAlpha = 0.4;
    ctx.fillStyle = '#8b0000';
    ctx.translate(this.centerX, this.centerY);
    ctx.rotate(Math.PI/2);
    ctx.fillRect(-this.height/2, -this.width/2, this.height, this.width);
    ctx.restore();
  }

  _drawFloatingTexts(ctx) {
    for (const ft of this.floatingTexts) {
      const t = ft.life / ft.maxLife;
      ctx.save();
      ctx.globalAlpha = t;
      ctx.font = `bold ${ft.size}px "Palatino Linotype", serif`;
      ctx.fillStyle = ft.color;
      ctx.textAlign = 'center';
      ctx.shadowBlur = 4;
      ctx.shadowColor = 'rgba(0,0,0,0.8)';
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }

  // Save/load data
  serialize() {
    return {
      x: this.x, y: this.y,
      className: this.className,
      stats: {...this.stats},
      level: this.level,
      heldRunes: this.heldRunes,
      totalRunes: this.totalRunes,
      hp: this.hp, fp: this.fp, stamina: this.stamina,
      equipment: {...this.equipment},
      spells: [...this.spells],
      equippedSpell: this.equippedSpell,
      crimsonFlasks: this.crimsonFlasks,
      maxCrimsonFlasks: this.maxCrimsonFlasks,
      ceruleanFlasks: this.ceruleanFlasks,
      maxCeruleanFlasks: this.maxCeruleanFlasks,
      lastGrace: this.lastGrace,
      lastGraceX: this.lastGraceX,
      lastGraceY: this.lastGraceY,
      defeatedBosses: [...this.defeatedBosses],
      bloodstain: this.bloodstain,
    };
  }

  static deserialize(data) {
    const p = new Player(data.x, data.y, data.className);
    Object.assign(p.stats, data.stats);
    p.level = data.level;
    p.heldRunes = data.heldRunes || 0;
    p.totalRunes = data.totalRunes || 0;
    p.equipment = {...data.equipment};
    p.spells = [...(data.spells||[])];
    p.equippedSpell = data.equippedSpell;
    p.crimsonFlasks = data.crimsonFlasks;
    p.maxCrimsonFlasks = data.maxCrimsonFlasks;
    p.ceruleanFlasks = data.ceruleanFlasks || 0;
    p.maxCeruleanFlasks = data.maxCeruleanFlasks || 0;
    p.lastGrace = data.lastGrace;
    p.lastGraceX = data.lastGraceX || data.x;
    p.lastGraceY = data.lastGraceY || data.y;
    p.defeatedBosses = new Set(data.defeatedBosses || []);
    p.bloodstain = data.bloodstain || null;
    p.recalcStats();
    p.hp = data.hp; p.fp = data.fp; p.stamina = data.stamina;
    return p;
  }
}

ER.Player = Player;
