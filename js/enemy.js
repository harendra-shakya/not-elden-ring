window.ER = window.ER || {};

// ==================== ENEMY BASE ====================
class Enemy extends ER.Entity {
  constructor(x, y, w, h, type) {
    super(x, y, w, h);
    this.team = 1;
    this.isEnemy = true;
    this.type = type;
    this.aiState = 'patrol';
    this.aiTimer = 0;
    this.aggroRange = 180;
    this.attackRange = 55;
    this.attackCooldown = 0;
    this.attackWindupTimer = 0;
    this.attackActiveTimer = 0;
    this.isAttacking = false;
    this.patrolAngle = Math.random() * Math.PI * 2;
    this.patrolTimer = ER.utils.randomFloat(1, 3);
    this.speed = 100;
    this.attackDamage = 50;
    this.attackKnockback = 60;
    this.runeReward = 100;
    this.color = '#884422';
    this.outlineColor = '#cc6633';
    this.spawnX = x; this.spawnY = y;
    this.homeRange = 400; // returns home if too far
    this.alerted = false;
    this.alertRange = 250;
  }

  get distToPlayer() {
    if (!this._player) return 9999;
    const dx = this._player.centerX - this.centerX;
    const dy = this._player.centerY - this.centerY;
    return Math.sqrt(dx*dx + dy*dy);
  }

  facePlayer() {
    if (!this._player) return;
    const dx = this._player.centerX - this.centerX;
    const dy = this._player.centerY - this.centerY;
    this.facing = ER.utils.getCardinalDir(dx, dy);
  }

  moveToward(tx, ty, speed, dt) {
    const dx = tx - this.centerX;
    const dy = ty - this.centerY;
    const dist = Math.sqrt(dx*dx + dy*dy);
    if (dist < 2) { this.vx = 0; this.vy = 0; return; }
    const norm = ER.utils.normalize(dx, dy);
    this.vx = norm.x * speed;
    this.vy = norm.y * speed;
    this.facing = ER.utils.getCardinalDir(dx, dy);
  }

  spawnHitbox(opts) {
    const dir = ER.utils.dirToVec(this.facing);
    const cx = this.centerX + dir.x * (opts.offset||30);
    const cy = this.centerY + dir.y * (opts.offset||30);
    const hw = opts.w||50; const hh = opts.h||50;
    this.activeHitboxes.push(new ER.AttackHitbox({
      x: cx - hw/2, y: cy - hh/2, w: hw, h: hh,
      damage: opts.damage || this.attackDamage,
      damageType: opts.damageType || 'standard',
      knockback: {
        x: dir.x * (opts.knockback || this.attackKnockback),
        y: dir.y * (opts.knockback || this.attackKnockback),
      },
      stunTime: opts.stunTime || 0.4,
      poiseDamage: opts.poiseDamage || 20,
      source: this,
      lifetime: opts.lifetime || 0.15,
    }));
  }

  update(dt, area, player) {
    if (this.isDead) return;
    this._player = player;
    this.hitCooldown = Math.max(0, this.hitCooldown - dt);
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.aiTimer -= dt;
    this.stateTimer -= dt;
    this.updateStamina(dt);
    this.updatePoise(dt);
    this.updateHitboxes(dt);

    const dist = this.distToPlayer;

    // Aggro logic
    if (!this.alerted && dist < this.aggroRange && player && player.alive) {
      this.alerted = true;
      this.aiState = 'chase';
    }
    // Return home if too far from spawn
    const dHome = ER.utils.distance(this.centerX, this.centerY, this.spawnX, this.spawnY);
    if (this.alerted && dHome > this.homeRange && dist > this.aggroRange * 1.5) {
      this.alerted = false;
      this.aiState = 'return';
    }

    this.updateAI(dt, player, dist);

    // Move
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (area) ER.TileMap.resolveCollision(this, area);
  }

  updateAI(dt, player, dist) {
    switch(this.aiState) {
      case 'patrol':
        this.patrolTimer -= dt;
        if (this.patrolTimer <= 0) {
          this.patrolAngle = Math.random() * Math.PI * 2;
          this.patrolTimer = ER.utils.randomFloat(1.5, 3.5);
        }
        this.vx = Math.cos(this.patrolAngle) * this.speed * 0.4;
        this.vy = Math.sin(this.patrolAngle) * this.speed * 0.4;
        this.facing = ER.utils.getCardinalDir(this.vx, this.vy);
        break;

      case 'chase':
        if (!player || !player.alive) { this.aiState = 'patrol'; break; }
        if (dist <= this.attackRange && this.attackCooldown <= 0) {
          this.aiState = 'attack_windup';
          this.aiTimer = 0.25;
          this.vx = 0; this.vy = 0;
          this.facePlayer();
        } else if (dist > this.attackRange) {
          this.moveToward(player.centerX, player.centerY, this.speed, 0);
        } else {
          this.vx *= 0.8; this.vy *= 0.8;
        }
        break;

      case 'attack_windup':
        this.vx = 0; this.vy = 0;
        this.facePlayer();
        if (this.aiTimer <= 0) {
          this.aiState = 'attack_active';
          this.aiTimer = 0.15;
          this.performAttack();
        }
        break;

      case 'attack_active':
        this.vx = 0; this.vy = 0;
        if (this.aiTimer <= 0) {
          this.aiState = 'attack_recovery';
          this.aiTimer = 0.4;
        }
        break;

      case 'attack_recovery':
        this.vx = 0; this.vy = 0;
        if (this.aiTimer <= 0) {
          this.attackCooldown = this.getAttackCooldown();
          this.aiState = 'chase';
        }
        break;

      case 'return':
        const dhome = ER.utils.distance(this.centerX, this.centerY, this.spawnX, this.spawnY);
        if (dhome < 20) {
          this.aiState = 'patrol';
          this.vx = 0; this.vy = 0;
          // Heal while returning
          this.heal(this.maxHp * 0.3);
        } else {
          this.moveToward(this.spawnX, this.spawnY, this.speed * 1.2, 0);
        }
        break;

      case 'hurt':
        if (this.stateTimer <= 0) {
          this.aiState = this.alerted ? 'chase' : 'patrol';
        }
        this.vx *= 0.85; this.vy *= 0.85;
        break;
    }
  }

  performAttack() {
    this.facePlayer();
    this.spawnHitbox({});
    ER.audio.play('sword_swing');
  }

  getAttackCooldown() { return ER.utils.randomFloat(1.2, 2.0); }

  die() {
    if (this.isDead) return;
    this.isDead = true;
    this.state = 'dead';
    this.vx = 0; this.vy = 0;
    if (ER.particles) ER.particles.deathBurst(this.centerX, this.centerY);
    ER.audio.play('enemy_death');
    if (this.onDeath) this.onDeath(this);
  }

  takeDamage(amount, type, source, opts={}) {
    const dmg = super.takeDamage(amount, type, source, opts);
    if (dmg > 0 && !this.isDead) {
      this.alerted = true;
      this.aiState = 'hurt';
      this.stateTimer = 0.3;
      if (ER.particles) ER.particles.blood(this.centerX, this.centerY);
    }
    return dmg;
  }

  drawBase(ctx, bodyColor, outlineColor) {
    const x=this.x, y=this.y, w=this.width, h=this.height;
    const cx=this.centerX, cy=this.centerY;
    // Shadow
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.ellipse(cx, y+h-2, w*0.45, 4, 0, 0, Math.PI*2);
    ctx.fill();
    ctx.globalAlpha = 1;
    // Alert indicator
    if (this.alerted && this.aiState === 'chase') {
      ctx.fillStyle = '#ff4400';
      ctx.beginPath();
      ctx.arc(cx, y - 10, 4, 0, Math.PI*2);
      ctx.fill();
    }
    // HP bar
    if (this.hp < this.maxHp) {
      const bw = w+4, bh=3, bx=x-2, by=y-7;
      ctx.fillStyle = ER.config.COLORS.HP_BG;
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = ER.config.COLORS.HP_FILL;
      ctx.fillRect(bx, by, bw*(this.hp/this.maxHp), bh);
    }
  }

  draw(ctx) {
    if (this.isDead) return;
    this.drawBase(ctx, this.color, this.outlineColor);
    // Default body
    ctx.fillStyle = this.color;
    ctx.fillRect(this.x, this.y, this.width, this.height);
    ctx.strokeStyle = this.outlineColor;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(this.x, this.y, this.width, this.height);
  }
}

// ==================== SOLDIER ====================
class Soldier extends Enemy {
  constructor(x, y, level=1, runes=60) {
    super(x, y, 26, 26, 'soldier');
    this.level = level;
    this.maxHp = this.hp = 80 + level * 25;
    this.maxStamina = this.stamina = 80;
    this.speed = 95 + level * 5;
    this.attackDamage = 40 + level * 10;
    this.attackRange = 52;
    this.aggroRange = 200;
    this.runeReward = runes;
    this.color = '#4a5060';
    this.outlineColor = '#8090a0';
    this.name = 'Godrick Soldier';
    // Sword visual angle
    this._swingAngle = 0;
  }

  performAttack() {
    this.facePlayer();
    this.spawnHitbox({ damage: this.attackDamage, w:48, h:48, knockback:55 });
    ER.audio.play('sword_swing');
    this._swingAngle = Math.PI * 0.6;
  }

  draw(ctx) {
    if (this.isDead) return;
    const x=this.x,y=this.y,w=this.width,h=this.height;
    const cx=this.centerX,cy=this.centerY;
    this.drawBase(ctx);
    // Legs
    ctx.fillStyle = '#383840';
    ctx.fillRect(x+3, y+h*0.55, w*0.36, h*0.45);
    ctx.fillRect(x+w*0.4, y+h*0.55, w*0.36, h*0.45);
    // Body armor
    ctx.fillStyle = '#4a5060';
    ctx.fillRect(x+2, y+h*0.18, w-4, h*0.52);
    // Helmet
    ctx.fillStyle = '#606878';
    ctx.fillRect(x+w*0.18, y, w*0.64, h*0.28);
    // Eye slit
    ctx.fillStyle = '#ff3300';
    ctx.fillRect(x+w*0.25, y+h*0.08, w*0.5, 3);
    // Outline
    ctx.strokeStyle = '#8090a0';
    ctx.lineWidth = 1;
    ctx.strokeRect(x+2, y+h*0.18, w-4, h*0.52);
    // Sword
    this._swingAngle *= 0.75;
    const dir = ER.utils.dirToVec(this.facing);
    const ang = Math.atan2(dir.y, dir.x) - this._swingAngle;
    ctx.save();
    ctx.translate(cx + dir.x*8, cy + dir.y*8);
    ctx.rotate(ang);
    ctx.fillStyle = '#c0c8d0';
    ctx.fillRect(0, -3, 36, 6);
    ctx.fillStyle = '#888898';
    ctx.fillRect(8, -5, 3, 10);
    ctx.restore();
  }
}

// ==================== KNIGHT ====================
class Knight extends Enemy {
  constructor(x, y, level=4, runes=300) {
    super(x, y, 30, 30, 'knight');
    this.level = level;
    this.maxHp = this.hp = 180 + level * 40;
    this.maxStamina = this.stamina = 120;
    this.speed = 85 + level * 4;
    this.attackDamage = 65 + level * 15;
    this.attackRange = 58;
    this.aggroRange = 220;
    this.runeReward = runes;
    this.color = '#303848';
    this.outlineColor = '#6878a0';
    this.name = 'Stormveil Knight';
    this.isBlocking = false;
    this._blockCooldown = 0;
    this._comboCount = 0;
  }

  getAttackCooldown() { return ER.utils.randomFloat(1.5, 2.5); }

  performAttack() {
    this.facePlayer();
    this._comboCount++;
    if (this._comboCount >= 3) {
      // Heavy combo finisher
      this._comboCount = 0;
      this.spawnHitbox({ damage: this.attackDamage * 1.6, w:62, h:62, knockback:90, stunTime:0.7, poiseDamage:35 });
      ER.audio.play('sword_hit_heavy');
    } else {
      this.spawnHitbox({ damage: this.attackDamage, w:55, h:55, knockback:65 });
      ER.audio.play('sword_swing');
    }
  }

  takeDamage(amount, type, source, opts={}) {
    // Knights occasionally block
    if (!this.isBlocking && this._blockCooldown <= 0 && Math.random() < 0.3) {
      this.isBlocking = true;
      this._blockCooldown = 3.0;
      this.aiState = 'attack_recovery';
      this.aiTimer = 0.8;
      amount = Math.ceil(amount * 0.35);
      ER.audio.play('block');
    }
    return super.takeDamage(amount, type, source, opts);
  }

  update(dt, area, player) {
    this._blockCooldown = Math.max(0, this._blockCooldown - dt);
    if (this._blockCooldown <= 0) this.isBlocking = false;
    super.update(dt, area, player);
  }

  draw(ctx) {
    if (this.isDead) return;
    const x=this.x,y=this.y,w=this.width,h=this.height;
    const cx=this.centerX,cy=this.centerY;
    this.drawBase(ctx);
    // Plate legs
    ctx.fillStyle = '#282830';
    ctx.fillRect(x+2, y+h*0.55, w*0.4, h*0.45);
    ctx.fillRect(x+w*0.42, y+h*0.55, w*0.4, h*0.45);
    // Full plate torso
    ctx.fillStyle = '#303848';
    ctx.fillRect(x+1, y+h*0.15, w-2, h*0.55);
    // Pauldrons
    ctx.fillStyle = '#404858';
    ctx.fillRect(x-3, y+h*0.15, 8, 12);
    ctx.fillRect(x+w-5, y+h*0.15, 8, 12);
    // Great helm
    ctx.fillStyle = '#484858';
    ctx.fillRect(x+w*0.12, y, w*0.76, h*0.3);
    // T-visor
    ctx.fillStyle = '#181820';
    ctx.fillRect(x+w*0.2, y+h*0.06, w*0.6, 5);
    ctx.fillRect(x+w*0.36, y+h*0.06, 5, h*0.14);
    // Outline
    ctx.strokeStyle = '#6878a0';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x+1, y+h*0.15, w-2, h*0.55);
    // Shield
    if (this.isBlocking) {
      ctx.fillStyle = '#556688';
      ctx.fillRect(cx+12, cy-14, 14, 28);
      ctx.strokeStyle = '#8899cc';
      ctx.lineWidth = 1;
      ctx.strokeRect(cx+12, cy-14, 14, 28);
    }
    // Greatsword
    const dir = ER.utils.dirToVec(this.facing);
    const ang = Math.atan2(dir.y, dir.x);
    ctx.save();
    ctx.translate(cx + dir.x*10, cy + dir.y*10);
    ctx.rotate(ang);
    ctx.fillStyle = '#a8b8c8';
    ctx.fillRect(0, -5, 52, 10);
    ctx.fillStyle = '#606878';
    ctx.fillRect(12, -8, 4, 16);
    ctx.restore();
  }
}

// ==================== WOLF ====================
class Wolf extends Enemy {
  constructor(x, y, level=2, runes=120) {
    super(x, y, 24, 18, 'wolf');
    this.level = level;
    this.maxHp = this.hp = 60 + level * 15;
    this.maxStamina = this.stamina = 60;
    this.speed = 145 + level * 8;
    this.attackDamage = 30 + level * 8;
    this.attackRange = 45;
    this.aggroRange = 250;
    this.runeReward = runes;
    this.color = '#5a4a3a';
    this.outlineColor = '#887060';
    this.name = 'Tarnished Wolf';
    this._lungeTimer = 0;
    this._tailWag = 0;
  }

  performAttack() {
    this.facePlayer();
    // Lunge bite
    const dir = ER.utils.dirToVec(this.facing);
    this.vx += dir.x * 200;
    this.vy += dir.y * 200;
    this.spawnHitbox({ damage: this.attackDamage, w:40, h:40, knockback:70, stunTime:0.3, offset:25 });
    ER.audio.play('sword_swing');
    this._lungeTimer = 0.2;
  }

  getAttackCooldown() { return ER.utils.randomFloat(0.8, 1.5); }

  draw(ctx) {
    if (this.isDead) return;
    const x=this.x,y=this.y,w=this.width,h=this.height;
    const cx=this.centerX,cy=this.centerY;
    this.drawBase(ctx);
    this._tailWag += 0.1;
    // Body
    ctx.fillStyle = '#5a4a3a';
    ctx.beginPath();
    ctx.ellipse(cx, cy+2, w*0.5, h*0.42, 0, 0, Math.PI*2);
    ctx.fill();
    // Head
    ctx.fillStyle = '#6a5a48';
    const dir = ER.utils.dirToVec(this.facing);
    ctx.beginPath();
    ctx.ellipse(cx+dir.x*10, cy+dir.y*8-2, w*0.28, h*0.35, Math.atan2(dir.y,dir.x), 0, Math.PI*2);
    ctx.fill();
    // Eyes - red glowing
    ctx.fillStyle = '#ff2200';
    ctx.shadowBlur = 6; ctx.shadowColor='#ff2200';
    ctx.beginPath();
    ctx.arc(cx+dir.x*13+dir.y*4, cy+dir.y*10-3, 2, 0, Math.PI*2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx+dir.x*13-dir.y*4, cy+dir.y*10-3, 2, 0, Math.PI*2);
    ctx.fill();
    ctx.shadowBlur = 0;
    // Legs (4 of them)
    ctx.fillStyle = '#48382a';
    for (let i=0; i<2; i++) {
      const off = Math.sin(this._tailWag + i*Math.PI) * 3;
      ctx.fillRect(cx-w*0.35+i*w*0.5, cy+h*0.3+off, 6, h*0.4);
    }
    // Tail
    ctx.strokeStyle = '#887060';
    ctx.lineWidth = 3;
    const tx = Math.sin(this._tailWag*2)*8;
    ctx.beginPath();
    ctx.moveTo(cx-dir.x*12, cy-dir.y*8);
    ctx.quadraticCurveTo(cx-dir.x*20+tx, cy-dir.y*20, cx-dir.x*28+tx*1.5, cy-dir.y*30);
    ctx.stroke();
  }
}

// ==================== TROLL ====================
class Troll extends Enemy {
  constructor(x, y, level=5, runes=800) {
    super(x, y, 48, 52, 'troll');
    this.level = level;
    this.maxHp = this.hp = 550 + level * 80;
    this.maxStamina = this.stamina = 200;
    this.speed = 65 + level * 3;
    this.attackDamage = 100 + level * 20;
    this.attackRange = 80;
    this.aggroRange = 200;
    this.homeRange = 600;
    this.runeReward = runes;
    this.color = '#5a5040';
    this.outlineColor = '#887870';
    this.name = 'Stormveil Troll';
    this._slamTimer = 0;
    this._breatheTimer = 0;
  }

  performAttack() {
    this.facePlayer();
    if (Math.random() < 0.4) {
      // Slam AOE
      this._doGroundSlam();
    } else {
      // Sweep
      this.spawnHitbox({ damage: this.attackDamage, w:80, h:70, knockback:140, stunTime:0.8, poiseDamage:50, offset:50 });
      ER.audio.play('sword_hit_heavy');
      if (ER.game) ER.game.camera.shake(12, 0.5);
    }
  }

  _doGroundSlam() {
    // Creates 3 hitboxes for a shockwave
    const dir = ER.utils.dirToVec(this.facing);
    for (let i=1; i<=3; i++) {
      setTimeout(() => {
        if (!this.isDead) {
          this.activeHitboxes.push(new ER.AttackHitbox({
            x: this.centerX + dir.x*i*40 - 40,
            y: this.centerY + dir.y*i*40 - 40,
            w: 80, h: 80,
            damage: this.attackDamage * 0.8,
            damageType: 'strike',
            knockback: { x: dir.x*80, y: dir.y*80 },
            stunTime: 0.9, poiseDamage: 60,
            source: this, lifetime: 0.2,
          }));
          if (ER.game) ER.game.camera.shake(15, 0.6);
          if (ER.particles) ER.particles.dustPuff(this.centerX+dir.x*i*40, this.centerY+dir.y*i*40);
        }
      }, i * 120);
    }
    ER.audio.play('boss_roar');
  }

  getAttackCooldown() { return ER.utils.randomFloat(2.5, 4.0); }

  draw(ctx) {
    if (this.isDead) return;
    const x=this.x,y=this.y,w=this.width,h=this.height;
    const cx=this.centerX,cy=this.centerY;
    this.drawBase(ctx);
    this._breatheTimer += 0.05;
    const breathe = Math.sin(this._breatheTimer) * 1.5;
    // Massive legs
    ctx.fillStyle = '#484038';
    ctx.fillRect(x+4, y+h*0.55+breathe, w*0.35, h*0.45);
    ctx.fillRect(x+w*0.45, y+h*0.55-breathe, w*0.35, h*0.45);
    // Rock-like body
    ctx.fillStyle = '#5a5040';
    ctx.beginPath();
    ctx.moveTo(x+6, y+h*0.5);
    ctx.lineTo(x+w*0.15, y+h*0.15);
    ctx.lineTo(x+w*0.5, y+h*0.05);
    ctx.lineTo(x+w*0.85, y+h*0.15);
    ctx.lineTo(x+w-6, y+h*0.5);
    ctx.lineTo(x+w-2, y+h*0.65);
    ctx.lineTo(x+2, y+h*0.65);
    ctx.closePath();
    ctx.fill();
    // Arms
    ctx.fillStyle = '#504838';
    ctx.fillRect(x-8, y+h*0.2, 14, h*0.45);
    ctx.fillRect(x+w-6, y+h*0.2, 14, h*0.45);
    // Head - beady eyes
    ctx.fillStyle = '#6a5a48';
    ctx.beginPath();
    ctx.arc(cx, y+h*0.16, w*0.28, 0, Math.PI*2);
    ctx.fill();
    // Stone plate on chest
    ctx.fillStyle = '#3a3428';
    ctx.fillRect(x+w*0.25, y+h*0.3, w*0.5, h*0.25);
    // Eyes
    ctx.fillStyle = '#ffaa00';
    ctx.shadowBlur=8; ctx.shadowColor='#ff6600';
    ctx.beginPath(); ctx.arc(cx-8, y+h*0.14, 4, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx+8, y+h*0.14, 4, 0, Math.PI*2); ctx.fill();
    ctx.shadowBlur=0;
    // Outline
    ctx.strokeStyle = '#887870';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y+h*0.1, w, h*0.6);
  }
}

// ==================== GARGOYLE ====================
class Gargoyle extends Enemy {
  constructor(x, y, level=7, runes=600) {
    super(x, y, 32, 36, 'gargoyle');
    this.level = level;
    this.maxHp = this.hp = 280 + level * 50;
    this.maxStamina = this.stamina = 100;
    this.speed = 110 + level * 6;
    this.attackDamage = 75 + level * 18;
    this.attackRange = 65;
    this.aggroRange = 280;
    this.runeReward = runes;
    this.color = '#4a3828';
    this.outlineColor = '#887060';
    this.name = 'Cemetery Shade';
    this._wingFlap = 0;
    this._diveCooldown = 0;
  }

  update(dt, area, player) {
    this._wingFlap += dt * 4;
    this._diveCooldown = Math.max(0, this._diveCooldown - dt);
    super.update(dt, area, player);
  }

  performAttack() {
    this.facePlayer();
    if (this._diveCooldown <= 0 && this.distToPlayer < 150) {
      // Dive bomb
      this._diveCooldown = 6.0;
      const dir = ER.utils.normalize(
        this._player.centerX - this.centerX,
        this._player.centerY - this.centerY
      );
      this.vx = dir.x * 350; this.vy = dir.y * 350;
      this.spawnHitbox({ damage: this.attackDamage*1.4, w:60, h:60, knockback:100, stunTime:0.6, offset:20, lifetime:0.3 });
      if (ER.game) ER.game.camera.shake(10, 0.4);
    } else {
      this.spawnHitbox({ damage: this.attackDamage, w:58, h:58, knockback:70, offset:30 });
    }
    ER.audio.play('sword_swing');
  }

  draw(ctx) {
    if (this.isDead) return;
    const x=this.x,y=this.y,w=this.width,h=this.height;
    const cx=this.centerX,cy=this.centerY;
    this.drawBase(ctx);
    // Wings (animated)
    const flapOff = Math.sin(this._wingFlap) * 12;
    ctx.fillStyle = 'rgba(60,45,35,0.85)';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx-w*0.6-flapOff, cy-h*0.5);
    ctx.lineTo(cx-w*1.0, cy+flapOff);
    ctx.lineTo(cx-w*0.4, cy+h*0.2);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx+w*0.6+flapOff, cy-h*0.5);
    ctx.lineTo(cx+w*1.0, cy+flapOff);
    ctx.lineTo(cx+w*0.4, cy+h*0.2);
    ctx.closePath(); ctx.fill();
    // Stone body
    ctx.fillStyle = '#4a3828';
    ctx.beginPath();
    ctx.moveTo(cx, y);
    ctx.lineTo(cx+w*0.4, y+h*0.3);
    ctx.lineTo(cx+w*0.35, y+h*0.8);
    ctx.lineTo(cx-w*0.35, y+h*0.8);
    ctx.lineTo(cx-w*0.4, y+h*0.3);
    ctx.closePath(); ctx.fill();
    // Head/mask
    ctx.fillStyle = '#6a5040';
    ctx.beginPath();
    ctx.arc(cx, y+h*0.15, w*0.25, 0, Math.PI*2);
    ctx.fill();
    // Glowing eyes
    ctx.fillStyle = '#00ffaa';
    ctx.shadowBlur=10; ctx.shadowColor='#00ffaa';
    ctx.beginPath(); ctx.arc(cx-6, y+h*0.13, 3, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx+6, y+h*0.13, 3, 0, Math.PI*2); ctx.fill();
    ctx.shadowBlur=0;
  }
}

// ==================== ARCHER ====================
class Archer extends Enemy {
  constructor(x, y, level=3, runes=180) {
    super(x, y, 24, 26, 'archer');
    this.level = level;
    this.maxHp = this.hp = 100 + level * 20;
    this.maxStamina = this.stamina = 80;
    this.speed = 90;
    this.attackDamage = 55 + level * 12;
    this.attackRange = 280; // Ranged!
    this.aggroRange = 300;
    this.runeReward = runes;
    this.color = '#4a4030';
    this.outlineColor = '#887858';
    this.name = 'Stormveil Archer';
    this.preferredRange = 180;
    this._arrows = [];
  }

  updateAI(dt, player, dist) {
    // Maintain preferred distance
    if (!this.alerted || !player || !player.alive) {
      super.updateAI(dt, player, dist);
      return;
    }
    if (dist < this.preferredRange * 0.7) {
      // Retreat
      const dx = this.centerX - player.centerX;
      const dy = this.centerY - player.centerY;
      const n = ER.utils.normalize(dx, dy);
      this.vx = n.x * this.speed * 1.2; this.vy = n.y * this.speed * 1.2;
      this.facing = ER.utils.getCardinalDir(-dx, -dy);
    } else if (dist < this.attackRange && this.attackCooldown <= 0) {
      this.vx = 0; this.vy = 0;
      this.aiState = 'attack_windup';
      this.aiTimer = 0.4;
      this.facePlayer();
    } else {
      this.moveToward(player.centerX, player.centerY, this.speed * 0.5, dt);
    }
  }

  performAttack() {
    this.facePlayer();
    if (!this._player) return;
    const dir = ER.utils.normalize(
      this._player.centerX - this.centerX,
      this._player.centerY - this.centerY
    );
    // Spawn arrow projectile via game
    if (ER.game) {
      ER.game.spawnProjectile({
        x: this.centerX, y: this.centerY,
        vx: dir.x * 300, vy: dir.y * 300,
        damage: this.attackDamage,
        damageType: 'pierce',
        color: '#c8a060',
        source: this,
        range: 350,
      });
    }
    ER.audio.play('sword_swing');
  }

  getAttackCooldown() { return ER.utils.randomFloat(2.0, 3.5); }

  draw(ctx) {
    if (this.isDead) return;
    const x=this.x,y=this.y,w=this.width,h=this.height;
    const cx=this.centerX,cy=this.centerY;
    this.drawBase(ctx);
    // Body (leathers)
    ctx.fillStyle = '#4a4030';
    ctx.fillRect(x+2, y+h*0.18, w-4, h*0.52);
    // Hood
    ctx.fillStyle = '#3a3020';
    ctx.beginPath();
    ctx.arc(cx, y+h*0.14, w*0.28, 0, Math.PI*2);
    ctx.fill();
    // Eyes
    ctx.fillStyle = '#ffcc44';
    ctx.beginPath(); ctx.arc(cx-4, y+h*0.1, 2, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx+4, y+h*0.1, 2, 0, Math.PI*2); ctx.fill();
    // Bow
    const dir = ER.utils.dirToVec(this.facing);
    const ang = Math.atan2(dir.y, dir.x);
    ctx.save();
    ctx.translate(cx+dir.x*8, cy+dir.y*8);
    ctx.rotate(ang);
    ctx.strokeStyle = '#8a6a30';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 14, -Math.PI/3, Math.PI/3);
    ctx.stroke();
    ctx.strokeStyle = '#d4b870';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-14*Math.cos(Math.PI/3),-14*Math.sin(Math.PI/3));
    ctx.lineTo(-14*Math.cos(Math.PI/3), 14*Math.sin(Math.PI/3)); ctx.stroke();
    ctx.restore();
  }
}

// ==================== FACTORY ====================
ER.enemies = {
  soldier: Soldier, knight: Knight, wolf: Wolf,
  troll: Troll, gargoyle: Gargoyle, archer: Archer,
  createEnemy(type, x, y, level, runes) {
    const Cls = this[type] || Soldier;
    return new Cls(x, y, level, runes);
  }
};
