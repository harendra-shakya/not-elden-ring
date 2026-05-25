window.ER = window.ER || {};

// ==================== BOSS BASE ====================
class Boss extends ER.Entity {
  constructor(x, y, w, h, type) {
    super(x, y, w, h);
    this.team = 1;
    this.isEnemy = true;
    this.isBoss = true;
    this.type = type;
    this.phase = 1;
    this.maxPhases = 2;
    this.hasEnteredArena = false;
    this.isIntro = false;
    this.introTimer = 0;
    this.aiState = 'idle';
    this.aiTimer = 0;
    this.attackCooldown = 0;
    this.speed = 120;
    this.attackDamage = 100;
    this.attackRange = 70;
    this.aggroRange = 400;
    this._player = null;
    this._attackPattern = 0;
    this._phaseTransitioning = false;
    this.telegramTimer = 0; // warning before attack
    this.name = 'Boss';
    this.titleName = 'Boss';
    this.subtitle = '';
    this.runeReward = 5000;
  }

  get alive() { return !this.isDead && this.hp > 0; }

  get distToPlayer() {
    if (!this._player) return 9999;
    const dx = this._player.centerX - this.centerX;
    const dy = this._player.centerY - this.centerY;
    return Math.sqrt(dx*dx+dy*dy);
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
    const dist = Math.sqrt(dx*dx+dy*dy);
    if (dist < 3) { this.vx = 0; this.vy = 0; return; }
    const n = ER.utils.normalize(dx, dy);
    this.vx = n.x * speed;
    this.vy = n.y * speed;
    this.facing = ER.utils.getCardinalDir(dx, dy);
  }

  spawnHitbox(opts) {
    const dir = ER.utils.dirToVec(this.facing);
    const cx = this.centerX + dir.x * (opts.offset||35);
    const cy = this.centerY + dir.y * (opts.offset||35);
    const hw = opts.w||65; const hh = opts.h||65;
    this.activeHitboxes.push(new ER.AttackHitbox({
      x: cx - hw/2, y: cy - hh/2, w: hw, h: hh,
      damage: opts.damage || this.attackDamage,
      damageType: opts.damageType || 'standard',
      knockback: {
        x: dir.x * (opts.knockback || 90),
        y: dir.y * (opts.knockback || 90),
      },
      stunTime: opts.stunTime || 0.5,
      poiseDamage: opts.poiseDamage || 30,
      source: this,
      lifetime: opts.lifetime || 0.18,
      critical: opts.critical || false,
    }));
  }

  checkPhaseTransition() {
    const pct = this.hp / this.maxHp;
    if (this.phase === 1 && pct < 0.5 && !this._phaseTransitioning) {
      this._phaseTransitioning = true;
      this.enterPhase2();
    }
  }

  enterPhase2() {
    this.phase = 2;
    this._phaseTransitioning = false;
    this.aiState = 'phase_transition';
    this.aiTimer = 2.0;
    this.vx = 0; this.vy = 0;
    ER.audio.play('boss_roar');
    if (ER.game) ER.game.camera.shake(20, 1.5);
    if (ER.particles) ER.particles.bossEntrance(this.centerX, this.centerY);
  }

  takeDamage(amount, type, source, opts={}) {
    if (this.isDead || this._phaseTransitioning) return 0;
    const dmg = super.takeDamage(amount, type, source, opts);
    if (dmg > 0 && !this.isDead) {
      if (ER.particles) ER.particles.blood(this.centerX, this.centerY);
      this.checkPhaseTransition();
    }
    return dmg;
  }

  die() {
    if (this.isDead) return;
    this.isDead = true;
    this.state = 'dead';
    this.vx = 0; this.vy = 0;
    if (ER.particles) ER.particles.bossEntrance(this.centerX, this.centerY);
    if (ER.game) ER.game.camera.shake(25, 2.0);
    ER.audio.play('boss_roar');
    setTimeout(() => {
      if (ER.particles) ER.particles.deathBurst(this.centerX, this.centerY);
    }, 600);
    if (this.onDeath) this.onDeath(this);
  }

  startIntro() {
    this.isIntro = true;
    this.introTimer = ER.config.TIMINGS.BOSS_INTRO;
    this.aiState = 'idle';
    ER.audio.play('boss_roar');
    if (ER.particles) ER.particles.bossEntrance(this.centerX, this.centerY);
    if (ER.game) ER.game.camera.shake(15, 1.2);
  }

  update(dt, area, player) {
    if (this.isDead) return;
    this._player = player;
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.aiTimer -= dt;
    this.stateTimer -= dt;
    this.updatePoise(dt);
    this.updateHitboxes(dt);

    if (this.isIntro) {
      this.introTimer -= dt;
      if (this.introTimer <= 0) {
        this.isIntro = false;
        this.aiState = 'chase';
      }
      this.vx = 0; this.vy = 0;
      return;
    }

    this.updateBossAI(dt, player);

    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (area) ER.TileMap.resolveCollision(this, area);
  }

  updateBossAI(dt, player) { /* override in subclass */ }

  drawBase(ctx) {
    const x=this.x, y=this.y, w=this.width, h=this.height;
    const cx=this.centerX, cy=this.centerY;
    // Shadow
    ctx.globalAlpha = 0.4;
    ctx.fillStyle='#000';
    ctx.beginPath();
    ctx.ellipse(cx, y+h-2, w*0.5, 7, 0, 0, Math.PI*2);
    ctx.fill();
    ctx.globalAlpha = 1;
    // Phase transition flash
    if (this._phaseTransitioning) {
      ctx.globalAlpha = 0.6;
      ctx.fillStyle = '#ff4400';
      ctx.fillRect(x-4, y-4, w+8, h+8);
      ctx.globalAlpha = 1;
    }
  }
}

// ==================== MARGIT ====================
class Margit extends Boss {
  constructor(x, y) {
    super(x, y, 44, 50, 'margit');
    this.name = 'Margit';
    this.titleName = 'Margit, the Fell Omen';
    this.subtitle = 'Shardbearer';
    this.maxHp = this.hp = 3500;
    this.maxPoise = 60;
    this.poise = 60;
    this.speed = 105;
    this.attackDamage = 110;
    this.attackRange = 80;
    this.runeReward = 12000;
    this.color = '#4a3828';
    // Attack patterns
    this._patterns = ['slash', 'slash', 'lunge', 'staff_throw', 'hammer_smash'];
    this._patternIdx = 0;
    this._tailTimer = 0;
    this._floatHeight = 0;
    this._floatTimer = 0;
    this._tailStrikes = 0; // phase 2 extra tails
  }

  updateBossAI(dt, player) {
    this._floatTimer += dt;
    this._floatHeight = Math.sin(this._floatTimer * 1.2) * 4;
    this._tailTimer += dt * (this.phase === 2 ? 1.5 : 1);

    switch(this.aiState) {
      case 'idle':
        if (player && player.alive) {
          this.aiState = 'chase';
        }
        break;

      case 'chase':
        this.facePlayer();
        const dist = this.distToPlayer;
        if (dist <= this.attackRange && this.attackCooldown <= 0) {
          this.aiState = 'attack_telegraph';
          this.aiTimer = this.phase === 2 ? 0.15 : 0.25;
          this.vx = 0; this.vy = 0;
        } else if (dist > this.attackRange * 1.5) {
          this.moveToward(player.centerX, player.centerY, this.speed, dt);
        } else {
          // Strafe
          const perp = { x: -(player.centerY - this.centerY), y: player.centerX - this.centerX };
          const n = ER.utils.normalize(perp.x, perp.y);
          this.vx = n.x * this.speed * 0.5;
          this.vy = n.y * this.speed * 0.5;
        }
        break;

      case 'attack_telegraph':
        this.vx = 0; this.vy = 0;
        this.facePlayer();
        if (this.aiTimer <= 0) {
          this.aiState = 'attack_execute';
          this.aiTimer = 0.18;
          this._executeNextAttack();
        }
        break;

      case 'attack_execute':
        if (this.aiTimer <= 0) {
          this.aiState = 'attack_recovery';
          this.aiTimer = this.phase === 2 ? 0.5 : 0.8;
          // Phase 2: chain extra attack
          if (this.phase === 2 && Math.random() < 0.5) {
            this.aiTimer = 0.3;
            this.aiState = 'attack_telegraph';
          }
        }
        break;

      case 'attack_recovery':
        this.vx = 0; this.vy = 0;
        if (this.aiTimer <= 0) {
          this.attackCooldown = this.phase === 2 ? ER.utils.randomFloat(0.4, 0.9) : ER.utils.randomFloat(0.8, 1.6);
          this.aiState = 'chase';
        }
        break;

      case 'phase_transition':
        this.vx = 0; this.vy = 0;
        if (this.aiTimer <= 0) {
          this.aiState = 'chase';
          this.attackCooldown = 0.5;
        }
        break;
    }
  }

  _executeNextAttack() {
    const pattern = this._patterns[this._patternIdx % this._patterns.length];
    this._patternIdx++;
    this.facePlayer();
    const dmg = this.attackDamage * (this.phase === 2 ? 1.25 : 1.0);

    switch(pattern) {
      case 'slash':
        this.spawnHitbox({ damage: dmg, w:75, h:65, knockback:85, stunTime:0.5, offset:45 });
        ER.audio.play('sword_swing');
        break;
      case 'lunge':
        const dir = ER.utils.dirToVec(this.facing);
        this.vx = dir.x * 400; this.vy = dir.y * 400;
        setTimeout(() => { this.vx *= 0.1; this.vy *= 0.1; }, 150);
        this.spawnHitbox({ damage: dmg * 1.3, w:65, h:65, knockback:120, stunTime:0.7, offset:35, lifetime:0.25 });
        ER.audio.play('sword_hit_heavy');
        if (ER.game) ER.game.camera.shake(14, 0.5);
        break;
      case 'staff_throw':
        if (this._player && ER.game) {
          const sdir = ER.utils.normalize(
            this._player.centerX - this.centerX,
            this._player.centerY - this.centerY
          );
          ER.game.spawnProjectile({
            x: this.centerX, y: this.centerY,
            vx: sdir.x * 320, vy: sdir.y * 320,
            damage: dmg * 1.1, damageType: 'magic',
            color: '#cc8800', source: this, range: 600,
          });
          // Second projectile in phase 2
          if (this.phase === 2) {
            setTimeout(() => {
              if (!this.isDead && this._player && ER.game) {
                const d2 = ER.utils.normalize(
                  this._player.centerX - this.centerX,
                  this._player.centerY - this.centerY
                );
                ER.game.spawnProjectile({
                  x: this.centerX, y: this.centerY,
                  vx: d2.x * 280, vy: d2.y * 280,
                  damage: dmg * 0.9, damageType: 'magic',
                  color: '#cc8800', source: this, range: 600,
                });
              }
            }, 300);
          }
        }
        ER.audio.play('sword_swing');
        break;
      case 'hammer_smash':
        // Delayed slam - warn player first
        if (ER.particles) ER.particles.dustPuff(this.centerX, this.centerY);
        setTimeout(() => {
          if (!this.isDead) {
            this.spawnHitbox({ damage: dmg * 1.8, w:90, h:90, knockback:150, stunTime:0.9, poiseDamage:70, offset:40, lifetime:0.25 });
            if (ER.game) ER.game.camera.shake(18, 0.7);
            if (ER.particles) ER.particles.bossEntrance(this.centerX, this.centerY);
            ER.audio.play('boss_roar');
          }
        }, 400);
        break;
    }

    // Phase 2: extra tail slam
    if (this.phase === 2 && Math.random() < 0.4) {
      setTimeout(() => {
        if (!this.isDead && this._player) {
          this.activeHitboxes.push(new ER.AttackHitbox({
            x: this._player.x - 20, y: this._player.y - 20, w: 40, h: 40,
            damage: dmg * 0.7, damageType: 'standard',
            knockback: { x: 0, y: -80 }, stunTime: 0.5, poiseDamage: 20,
            source: this, lifetime: 0.2,
          }));
          if (ER.game) ER.game.camera.shake(8, 0.3);
        }
      }, 600);
    }
  }

  enterPhase2() {
    super.enterPhase2();
    this.speed = 130;
    this._patterns = ['slash', 'lunge', 'staff_throw', 'slash', 'hammer_smash', 'slash', 'lunge'];
  }

  draw(ctx) {
    if (this.isDead) return;
    const x=this.x, y=this.y+this._floatHeight, w=this.width, h=this.height;
    const cx=this.centerX, cy=this.centerY+this._floatHeight;
    this.drawBase(ctx);

    // Robe/cloak
    ctx.fillStyle = this.phase === 2 ? '#3a2010' : '#4a3020';
    ctx.beginPath();
    ctx.moveTo(cx-w*0.4, y+h*0.3);
    ctx.lineTo(cx+w*0.4, y+h*0.3);
    ctx.lineTo(cx+w*0.55, y+h);
    ctx.lineTo(cx-w*0.55, y+h);
    ctx.closePath(); ctx.fill();

    // Torso
    ctx.fillStyle = '#3a2818';
    ctx.fillRect(cx-w*0.38, y+h*0.15, w*0.76, h*0.45);

    // Horns
    ctx.strokeStyle = '#a08060';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx-12, y+5); ctx.lineTo(cx-18, y-20); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx+12, y+5); ctx.lineTo(cx+18, y-20); ctx.stroke();

    // Head
    ctx.fillStyle = '#5a4030';
    ctx.beginPath();
    ctx.arc(cx, y+h*0.14, w*0.28, 0, Math.PI*2);
    ctx.fill();

    // Eyes
    const eyeColor = this.phase === 2 ? '#ff4400' : '#ffcc00';
    ctx.fillStyle = eyeColor;
    ctx.shadowBlur = this.phase === 2 ? 14 : 8;
    ctx.shadowColor = eyeColor;
    ctx.beginPath(); ctx.arc(cx-7, y+h*0.12, 4, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx+7, y+h*0.12, 4, 0, Math.PI*2); ctx.fill();
    ctx.shadowBlur = 0;

    // Staff weapon (right hand)
    const dir = ER.utils.dirToVec(this.facing);
    ctx.save();
    ctx.translate(cx+w*0.4, y+h*0.3);
    ctx.rotate(Math.atan2(dir.y, dir.x));
    ctx.strokeStyle = '#a08040';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(50, 0); ctx.stroke();
    ctx.fillStyle = '#c8a840';
    ctx.shadowBlur = 8; ctx.shadowColor = '#ffcc44';
    ctx.beginPath(); ctx.arc(52, 0, 6, 0, Math.PI*2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.restore();

    // Phase 2 wings
    if (this.phase === 2) {
      const wFlap = Math.sin(this._tailTimer * 3) * 0.3;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = 'rgba(80,30,10,0.7)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-w*1.2-wFlap*30, -h*0.5);
      ctx.lineTo(-w*1.5, h*0.2);
      ctx.lineTo(-w*0.5, h*0.3);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(w*1.2+wFlap*30, -h*0.5);
      ctx.lineTo(w*1.5, h*0.2);
      ctx.lineTo(w*0.5, h*0.3);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    // Tail (always)
    ctx.strokeStyle = this.phase === 2 ? '#aa4400' : '#6a4020';
    ctx.lineWidth = this.phase === 2 ? 5 : 4;
    const tailSwing = Math.sin(this._tailTimer * 2) * 20;
    ctx.beginPath();
    ctx.moveTo(cx - dir.x*18, cy + h*0.3);
    ctx.quadraticCurveTo(cx - dir.x*35 + tailSwing, cy+h*0.5, cx - dir.x*50, cy+h*0.1+tailSwing);
    ctx.stroke();

    // Subtle glow outline in phase 2
    if (this.phase === 2) {
      ctx.strokeStyle = 'rgba(255,80,0,0.3)';
      ctx.lineWidth = 3;
      ctx.strokeRect(x-2, y, w+4, h);
    }
  }
}

// ==================== GODRICK ====================
class Godrick extends Boss {
  constructor(x, y) {
    super(x, y, 52, 58, 'godrick');
    this.name = 'Godrick';
    this.titleName = 'Godrick the Grafted';
    this.subtitle = 'Shardbearer';
    this.maxHp = this.hp = 7500;
    this.maxPoise = 80;
    this.poise = 80;
    this.speed = 90;
    this.attackDamage = 130;
    this.attackRange = 90;
    this.runeReward = 20000;
    this.color = '#506040';
    this._armCount = 6; // grafted arms
    this._armAngles = Array.from({length:6}, (_,i) => i * Math.PI / 3);
    this._armTimer = 0;
    this._fireBreathTimer = 0;
    this._isBreathing = false;
    this._breathDir = { x:1, y:0 };
    this._patterns1 = ['swing', 'swing', 'graft_slam', 'grab', 'swing_wide'];
    this._patterns2 = ['swing', 'dragon_arm_slam', 'fire_breath', 'swing', 'grab', 'dragon_roar'];
    this._patternIdx = 0;
    this._breathParticleTimer = 0;
    this._wobble = 0;
  }

  updateBossAI(dt, player) {
    this._armTimer += dt * (this.phase === 2 ? 2.5 : 1.8);
    this._wobble += dt;
    for (let i=0; i<this._armAngles.length; i++) {
      this._armAngles[i] += dt * (0.8 + i * 0.15) * (this.phase===2 ? 1.5 : 1);
    }
    if (this._isBreathing) {
      this._fireBreathTimer -= dt;
      this._breathParticleTimer -= dt;
      if (this._breathParticleTimer <= 0) {
        this._breathParticleTimer = 0.04;
        const bx = this.centerX + this._breathDir.x * 50;
        const by = this.centerY + this._breathDir.y * 50;
        if (ER.particles) ER.particles.emit(bx, by, {
          count: 5, shape:'circle',
          color:'#ff6600', endColor:'#441100',
          speedMin:50, speedMax:200,
          angle: Math.atan2(this._breathDir.y, this._breathDir.x),
          spread: 0.5,
          life:0.4, gravity:20, friction:0.92,
          size:10, endSize:2, glow:true, glowColor:'#ff4400',
        });
        // Damage player in breath path
        if (player && player.alive && !player.isInvincible) {
          const bpx = bx + this._breathDir.x * ER.utils.randomFloat(20, 200);
          const bpy = by + this._breathDir.y * ER.utils.randomFloat(20, 200);
          if (ER.utils.distance(bpx, bpy, player.centerX, player.centerY) < 45) {
            player.takeDamage(this.attackDamage * 0.15 * dt * 25, 'fire', this, {noPoise:true});
          }
        }
      }
      if (this._fireBreathTimer <= 0) this._isBreathing = false;
    }

    switch(this.aiState) {
      case 'idle':
        if (player && player.alive) this.aiState = 'chase';
        break;

      case 'chase':
        this.facePlayer();
        const dist = this.distToPlayer;
        if (dist <= this.attackRange && this.attackCooldown <= 0) {
          this.aiState = 'attack_telegraph';
          this.aiTimer = this.phase === 2 ? 0.12 : 0.22;
          this.vx = 0; this.vy = 0;
        } else if (dist > this.attackRange * 1.2) {
          this.moveToward(player.centerX, player.centerY, this.speed, dt);
        } else {
          this.vx *= 0.7; this.vy *= 0.7;
        }
        break;

      case 'attack_telegraph':
        this.vx = 0; this.vy = 0;
        this.facePlayer();
        if (this.aiTimer <= 0) {
          this.aiState = 'attack_execute';
          this.aiTimer = 0.2;
          this._executeGodrickAttack();
        }
        break;

      case 'attack_execute':
        if (this.aiTimer <= 0) {
          this.aiState = 'attack_recovery';
          this.aiTimer = this.phase === 2 ? 0.4 : 0.7;
          if (this.phase === 2 && Math.random() < 0.6) {
            this.aiTimer = 0.25;
            this.aiState = 'attack_telegraph';
          }
        }
        break;

      case 'attack_recovery':
        this.vx *= 0.7; this.vy *= 0.7;
        if (this.aiTimer <= 0) {
          this.attackCooldown = this.phase === 2 ? ER.utils.randomFloat(0.3, 0.7) : ER.utils.randomFloat(0.6, 1.2);
          this.aiState = 'chase';
        }
        break;

      case 'phase_transition':
        this.vx = 0; this.vy = 0;
        if (this.aiTimer <= 0) {
          this.aiState = 'chase';
        }
        break;
    }
  }

  _executeGodrickAttack() {
    const patterns = this.phase === 2 ? this._patterns2 : this._patterns1;
    const pattern = patterns[this._patternIdx % patterns.length];
    this._patternIdx++;
    this.facePlayer();
    const dmg = this.attackDamage * (this.phase === 2 ? 1.3 : 1.0);

    switch(pattern) {
      case 'swing':
        this.spawnHitbox({ damage: dmg, w:85, h:80, knockback:100, stunTime:0.5, offset:55 });
        ER.audio.play('sword_hit_heavy');
        if (ER.game) ER.game.camera.shake(10, 0.35);
        break;
      case 'swing_wide':
        // Sweep both sides
        this.spawnHitbox({ damage: dmg, w:100, h:90, knockback:110, stunTime:0.6, offset:45 });
        setTimeout(() => {
          if (!this.isDead) {
            this.spawnHitbox({ damage: dmg*0.8, w:90, h:80, knockback:90, stunTime:0.5, offset:45 });
          }
        }, 250);
        ER.audio.play('sword_hit_heavy');
        if (ER.game) ER.game.camera.shake(12, 0.5);
        break;
      case 'graft_slam':
        // Multiple arms slam
        for (let i=0; i<3; i++) {
          setTimeout(() => {
            if (!this.isDead && this._player) {
              const offX = ER.utils.randomFloat(-60, 60);
              const offY = ER.utils.randomFloat(-60, 60);
              this.activeHitboxes.push(new ER.AttackHitbox({
                x: this._player.x + offX - 35,
                y: this._player.y + offY - 35,
                w: 70, h: 70,
                damage: dmg * 0.9, damageType: 'strike',
                knockback: { x: offX*0.8, y: offY*0.8 },
                stunTime: 0.6, poiseDamage: 40,
                source: this, lifetime: 0.2,
              }));
              if (ER.game) ER.game.camera.shake(12, 0.4);
              if (ER.particles) ER.particles.dustPuff(this._player.centerX + offX, this._player.centerY + offY);
            }
          }, i * 180);
        }
        ER.audio.play('boss_roar');
        break;
      case 'grab':
        if (this._player && this.distToPlayer < 110) {
          this.spawnHitbox({ damage: dmg * 2.2, w:70, h:70, knockback:180, stunTime:1.2, poiseDamage:100, offset:45, critical:true, lifetime:0.25 });
          ER.audio.play('boss_roar');
          if (ER.game) ER.game.camera.shake(20, 0.8);
        }
        break;
      case 'dragon_arm_slam':
        // Phase 2: grafted dragon arm
        const dir = ER.utils.dirToVec(this.facing);
        this.vx = dir.x * 250; this.vy = dir.y * 250;
        setTimeout(() => { this.vx *= 0.1; this.vy *= 0.1; }, 200);
        this.spawnHitbox({ damage: dmg * 1.6, w:100, h:95, knockback:140, stunTime:0.8, poiseDamage:60, offset:55, lifetime:0.3 });
        if (ER.particles) {
          for (let i=0; i<10; i++) {
            setTimeout(() => {
              if (!this.isDead && ER.particles)
                ER.particles.emit(this.centerX+dir.x*i*15, this.centerY+dir.y*i*15, {
                  count:3, shape:'circle', color:'#ff6600', endColor:'#440000',
                  speedMin:30, speedMax:120, life:0.5, gravity:50, size:8, endSize:0, glow:true, glowColor:'#ff4400'
                });
            }, i*20);
          }
        }
        ER.audio.play('sword_hit_heavy');
        if (ER.game) ER.game.camera.shake(18, 0.7);
        break;
      case 'fire_breath':
        if (this._player) {
          this._breathDir = ER.utils.normalize(
            this._player.centerX - this.centerX,
            this._player.centerY - this.centerY
          );
          this._isBreathing = true;
          this._fireBreathTimer = 2.5;
          this._breathParticleTimer = 0;
          ER.audio.play('boss_roar');
        }
        break;
      case 'dragon_roar':
        ER.audio.play('boss_roar');
        if (ER.game) ER.game.camera.shake(25, 1.5);
        if (ER.particles) ER.particles.bossEntrance(this.centerX, this.centerY);
        // Massive AOE
        setTimeout(() => {
          if (!this.isDead) {
            this.activeHitboxes.push(new ER.AttackHitbox({
              x: this.x - 80, y: this.y - 80, w: this.width+160, h: this.height+160,
              damage: dmg * 1.0, damageType: 'fire',
              knockback: { x: 0, y: 0 }, stunTime: 0.7, poiseDamage: 50,
              source: this, lifetime: 0.4,
            }));
          }
        }, 800);
        break;
    }
  }

  enterPhase2() {
    super.enterPhase2();
    this.speed = 115;
    this.attackDamage *= 1.2;
    this._armCount = 8;
    this._armAngles = Array.from({length:8}, (_,i) => i * Math.PI / 4);
  }

  draw(ctx) {
    if (this.isDead) return;
    const x=this.x, y=this.y, w=this.width, h=this.height;
    const cx=this.centerX, cy=this.centerY;
    const wobble = Math.sin(this._wobble * 1.8) * 1.5;
    this.drawBase(ctx);

    // Grafted arms (radiating from body)
    ctx.strokeStyle = this.phase === 2 ? '#c84a20' : '#887060';
    ctx.lineWidth = this.phase === 2 ? 5 : 4;
    for (let i=0; i<this._armAngles.length; i++) {
      const ang = this._armAngles[i];
      const armLen = 28 + Math.sin(ang * 2 + this._armTimer) * 8;
      const ex = cx + Math.cos(ang) * armLen;
      const ey = cy + Math.sin(ang) * armLen;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      // Hand
      ctx.fillStyle = this.phase === 2 ? '#aa3010' : '#605040';
      ctx.beginPath();
      ctx.arc(ex, ey, 4, 0, Math.PI*2);
      ctx.fill();
    }

    // Main body - grafted texture
    const bodyCol = this.phase === 2 ? '#5a4020' : '#506040';
    ctx.fillStyle = bodyCol;
    ctx.beginPath();
    ctx.moveTo(cx, y+wobble);
    ctx.lineTo(cx+w*0.45, y+h*0.25);
    ctx.lineTo(cx+w*0.4, y+h*0.85);
    ctx.lineTo(cx, y+h);
    ctx.lineTo(cx-w*0.4, y+h*0.85);
    ctx.lineTo(cx-w*0.45, y+h*0.25);
    ctx.closePath(); ctx.fill();

    // Cape
    ctx.fillStyle = '#302010';
    for (let i=0; i<3; i++) {
      ctx.fillRect(cx-w*0.35+i*w*0.2, y+h*0.3, w*0.15, h*0.5);
    }

    // Head
    ctx.fillStyle = '#7a6040';
    ctx.beginPath();
    ctx.arc(cx, y+h*0.14+wobble, w*0.3, 0, Math.PI*2);
    ctx.fill();

    // Crown (grafted)
    ctx.strokeStyle = '#c8a040';
    ctx.lineWidth = 3;
    for (let i=-2; i<=2; i++) {
      ctx.beginPath();
      ctx.moveTo(cx+i*9, y+h*0.02+wobble);
      ctx.lineTo(cx+i*9, y-12+wobble);
      ctx.stroke();
    }

    // Eyes - multiple (grafted)
    const eyeGlow = this.phase === 2 ? '#ff2200' : '#ffaa00';
    ctx.fillStyle = eyeGlow;
    ctx.shadowBlur = 12; ctx.shadowColor = eyeGlow;
    ctx.beginPath(); ctx.arc(cx-9, y+h*0.12+wobble, 4, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx+9, y+h*0.12+wobble, 4, 0, Math.PI*2); ctx.fill();
    ctx.shadowBlur = 4;
    ctx.beginPath(); ctx.arc(cx-16, y+h*0.18+wobble, 2.5, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx+16, y+h*0.18+wobble, 2.5, 0, Math.PI*2); ctx.fill();
    ctx.shadowBlur = 0;

    // Phase 2: Dragon arm (right)
    if (this.phase === 2) {
      ctx.fillStyle = '#c84a00';
      ctx.beginPath();
      ctx.moveTo(cx+w*0.4, y+h*0.25);
      ctx.lineTo(cx+w*1.1, y+h*0.1);
      ctx.lineTo(cx+w*1.2, y+h*0.5);
      ctx.lineTo(cx+w*0.6, y+h*0.65);
      ctx.closePath(); ctx.fill();
      // Dragon claws
      ctx.strokeStyle = '#ff6600'; ctx.lineWidth=3;
      ctx.beginPath(); ctx.moveTo(cx+w*1.2, y+h*0.5); ctx.lineTo(cx+w*1.4, y+h*0.35); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx+w*1.2, y+h*0.5); ctx.lineTo(cx+w*1.45, y+h*0.55); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx+w*1.2, y+h*0.5); ctx.lineTo(cx+w*1.35, y+h*0.7); ctx.stroke();
      // Breath glow
      if (this._isBreathing) {
        ctx.fillStyle = 'rgba(255,100,0,0.15)';
        ctx.beginPath();
        ctx.arc(cx + this._breathDir.x*40, cy + this._breathDir.y*40, 60, 0, Math.PI*2);
        ctx.fill();
      }
    }

    // Outline
    ctx.strokeStyle = this.phase===2 ? '#c84a20' : '#a09070';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
  }
}

// ==================== WATCHDOG ====================
class Watchdog extends Boss {
  constructor(x, y) {
    super(x, y, 50, 44, 'watchdog');
    this.name = 'Watchdog';
    this.titleName = 'Erdtree Burial Watchdog';
    this.subtitle = 'Guardian of the Catacombs';
    this.maxHp = this.hp = 1500;
    this.maxPoise = 50;
    this.poise = 50;
    this.speed = 80;
    this.attackDamage = 90;
    this.attackRange = 70;
    this.aggroRange = 350;
    this.runeReward = 3000;
    this.color = '#5a5a6a';
    this._orbGlow = 0;
    this._walkTimer = 0;
    this._patterns = ['slam', 'slam', 'rush', 'slam'];
    this._patternIdx = 0;
  }

  updateBossAI(dt, player) {
    this._orbGlow  += dt * 2.2;
    this._walkTimer += dt;

    switch(this.aiState) {
      case 'idle':
        this.vx *= 0.85; this.vy *= 0.85;
        if (player && player.alive && this.distToPlayer < this.aggroRange) {
          this.aiState = 'chase';
        }
        break;

      case 'chase':
        this.facePlayer();
        if (this.distToPlayer <= this.attackRange && this.attackCooldown <= 0) {
          this.aiState = 'attack_telegraph';
          this.aiTimer = this.phase === 2 ? 0.22 : 0.38;
          this.vx = 0; this.vy = 0;
        } else if (this.distToPlayer > this.attackRange * 1.2) {
          this.moveToward(player.centerX, player.centerY, this.speed, dt);
        } else {
          this.vx *= 0.7; this.vy *= 0.7;
        }
        break;

      case 'attack_telegraph':
        this.vx = 0; this.vy = 0;
        this.facePlayer();
        if (this.aiTimer <= 0) {
          this.aiState = 'attack_execute';
          this.aiTimer = 0.22;
          this._executeWatchdogAttack();
        }
        break;

      case 'attack_execute':
        if (this.aiTimer <= 0) {
          this.aiState = 'attack_recovery';
          this.aiTimer = this.phase === 2 ? 0.45 : 0.85;
        }
        break;

      case 'attack_recovery':
        this.vx *= 0.82; this.vy *= 0.82;
        if (this.aiTimer <= 0) {
          this.attackCooldown = this.phase === 2
            ? ER.utils.randomFloat(0.3, 0.7)
            : ER.utils.randomFloat(0.6, 1.3);
          this.aiState = 'chase';
        }
        break;

      case 'phase_transition':
        this.vx = 0; this.vy = 0;
        if (this.aiTimer <= 0) { this.aiState = 'chase'; this.attackCooldown = 0.5; }
        break;
    }
  }

  _executeWatchdogAttack() {
    const pattern = this._patterns[this._patternIdx % this._patterns.length];
    this._patternIdx++;
    const dmg = this.attackDamage * (this.phase === 2 ? 1.3 : 1.0);

    switch(pattern) {
      case 'slam':
        this.spawnHitbox({ damage: dmg, w:72, h:66, knockback:100, stunTime:0.55, offset:42 });
        ER.audio.play('sword_hit_heavy');
        if (ER.game) ER.game.camera.shake(10, 0.4);
        if (ER.particles) ER.particles.dustPuff(this.centerX, this.centerY + 20);
        break;

      case 'rush': {
        const dir2 = ER.utils.dirToVec(this.facing);
        this.vx = dir2.x * 360; this.vy = dir2.y * 360;
        setTimeout(() => { this.vx *= 0.12; this.vy *= 0.12; }, 230);
        this.spawnHitbox({ damage: dmg * 1.2, w:68, h:62, knockback:130, stunTime:0.65, offset:36, lifetime:0.3 });
        ER.audio.play('sword_hit_heavy');
        if (ER.game) ER.game.camera.shake(12, 0.45);
        break;
      }
    }

    // Phase 2: orb laser beam
    if (this.phase === 2 && Math.random() < 0.45 && this._player && ER.game) {
      setTimeout(() => {
        if (!this.isDead && this._player && ER.game) {
          const ld = ER.utils.normalize(
            this._player.centerX - this.centerX,
            this._player.centerY - this.centerY
          );
          ER.game.spawnProjectile({
            x: this.centerX, y: this.centerY,
            vx: ld.x * 380, vy: ld.y * 380,
            damage: dmg * 0.85, damageType: 'magic',
            color: '#88ff44', source: this, range: 520,
          });
        }
      }, 200);
    }
  }

  enterPhase2() {
    super.enterPhase2();
    this.speed = 110;
    this._patterns = ['slam', 'rush', 'slam', 'rush', 'slam'];
  }

  draw(ctx) {
    if (this.isDead) return;
    const x=this.x, y=this.y, w=this.width, h=this.height;
    const cx=this.centerX, cy=this.centerY;
    const bob = Math.sin(this._walkTimer * (this.aiState === 'chase' ? 5 : 0.8)) * 2.5;
    const glow = 0.55 + Math.abs(Math.sin(this._orbGlow)) * 0.45;
    this.drawBase(ctx);

    // Main stone body
    ctx.fillStyle = this.phase === 2 ? '#484858' : '#5a5a6a';
    ctx.fillRect(x + 4, y + h * 0.3 + bob, w - 8, h * 0.52);

    // Head block
    ctx.fillStyle = this.phase === 2 ? '#404050' : '#505060';
    ctx.fillRect(x + w*0.1, y + bob, w * 0.8, h * 0.36);

    // Orb eye (glowing)
    const orbR = this.phase === 2 ? 10 : 8;
    const orbColor = this.phase === 2 ? '#88ff44' : '#aaffaa';
    ctx.fillStyle = orbColor;
    ctx.shadowBlur = 16 + glow * 10; ctx.shadowColor = orbColor;
    ctx.beginPath();
    ctx.arc(cx, y + h * 0.18 + bob, orbR, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, y + h * 0.18 + bob, orbR * 0.38, 0, Math.PI * 2);
    ctx.fill();

    // Stone legs (4)
    ctx.fillStyle = '#4a4a5a';
    const legY = y + h * 0.78 + bob;
    ctx.fillRect(x + 5,      legY, 10, h * 0.28);
    ctx.fillRect(x + w - 15, legY, 10, h * 0.28);
    ctx.fillStyle = '#3e3e4e';
    ctx.fillRect(x + 8,      legY + 2, 7, h * 0.24);
    ctx.fillRect(x + w - 15, legY + 2, 7, h * 0.24);

    // Stone texture
    ctx.strokeStyle = 'rgba(200,200,220,0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x+10, y+h*0.38+bob); ctx.lineTo(x+10, y+h*0.72+bob); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x+w-10, y+h*0.38+bob); ctx.lineTo(x+w-10, y+h*0.72+bob); ctx.stroke();

    // Phase 2 cracks with glow
    if (this.phase === 2) {
      ctx.strokeStyle = `rgba(136,255,68,${glow * 0.65})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx - 14, y + h*0.35 + bob);
      ctx.lineTo(cx -  7, y + h*0.52 + bob);
      ctx.lineTo(cx - 11, y + h*0.68 + bob);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx + 11, y + h*0.40 + bob);
      ctx.lineTo(cx +  5, y + h*0.56 + bob);
      ctx.lineTo(cx + 13, y + h*0.72 + bob);
      ctx.stroke();
    }

    // Telegraph warning glow
    if (this.aiState === 'attack_telegraph') {
      ctx.strokeStyle = `rgba(255,200,50,${0.3 + glow * 0.45})`;
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 3, y - 3, w + 6, h + 6);
    }
  }
}

// ==================== BOSS REGISTRY ====================
ER.bosses = {
  margit: Margit,
  godrick: Godrick,
  watchdog: Watchdog,
  createBoss(type, x, y) {
    const Cls = this[type];
    if (!Cls) return null;
    return new Cls(x, y);
  }
};
