window.ER = window.ER || {};

class AttackHitbox {
  constructor(opts) {
    this.x = opts.x; this.y = opts.y;
    this.width = opts.w || opts.width || 40;
    this.height = opts.h || opts.height || 40;
    this.damage = opts.damage || 10;
    this.damageType = opts.damageType || 'standard';
    this.knockback = opts.knockback || { x: 0, y: 0 };
    this.stunTime = opts.stunTime || 0.35;
    this.poiseDamage = opts.poiseDamage || 15;
    this.source = opts.source;
    this.lifetime = opts.lifetime || 0.1;
    this.hitEntities = new Set();
    this.critical = opts.critical || false;
  }
  get alive() { return this.lifetime > 0; }
}

class Entity {
  constructor(x, y, w, h) {
    this.x = x; this.y = y;
    this.width = w || 28; this.height = h || 28;
    this.vx = 0; this.vy = 0;
    this.hp = 100; this.maxHp = 100;
    this.fp = 0; this.maxFp = 0;
    this.stamina = 100; this.maxStamina = 100;
    this.staminaRegenTimer = 0;
    this.poise = 30; this.maxPoise = 30;
    this.poiseTimer = 0;
    this.facing = 'down';
    this.state = 'idle';
    this.stateTimer = 0;
    this.stats = { vig:10, mnd:10, end:10, str:10, dex:10, int:10, fai:10, arc:10 };
    this.level = 1;
    this.runes = 0;
    this.activeHitboxes = [];
    this.hitCooldown = 0;
    this.isInvincible = false;
    this.isBlocking = false;
    this.team = 1; // 0=player, 1=enemy
    this.isPlayer = false;
    this.isEnemy = false;
    this.isBoss = false;
    this.isDead = false;
    this.statusEffects = [];
    this.onDeath = null;
    this.onHit = null;
    this.lastDamageDir = { x: 0, y: 0 };
    this._animFrame = 0;
    this._animTimer = 0;
    this.name = 'Entity';
  }

  get centerX() { return this.x + this.width/2; }
  get centerY() { return this.y + this.height/2; }
  get rect() { return { x:this.x, y:this.y, width:this.width, height:this.height }; }
  get alive() { return !this.isDead && this.hp > 0; }

  takeDamage(amount, damageType, source, opts={}) {
    if (this.isDead || this.isInvincible) return 0;
    // Guard reduction
    let dmg = amount;
    if (this.isBlocking && this.equipment && this.equipment.shield) {
      const shield = ER.items.shields[this.equipment.shield];
      if (shield) {
        dmg = Math.ceil(dmg * (1 - shield.guardBoost));
        this.stamina -= ER.config.PLAYER.BLOCK_STAM_PER_HIT * (1 - shield.stability/100);
        if (this.stamina < 0) {
          // Guard break!
          this.state = 'hurt';
          this.stateTimer = 0.8;
          this.stamina = 0;
          this.isBlocking = false;
        }
        ER.audio.play('block');
      }
    }
    // Poise damage
    if (!opts.noPoise && !this.isBlocking) {
      this.poise -= (opts.poiseDamage || 15);
      this.poiseTimer = 3.0;
      if (this.poise <= 0) {
        this.poise = this.maxPoise;
        this.state = 'hurt';
        this.stateTimer = ER.config.COMBAT.STAGGER_DURATION;
      }
    }
    this.hp = Math.max(0, this.hp - dmg);
    if (source) {
      const dx = this.centerX - source.centerX;
      const dy = this.centerY - source.centerY;
      const len = Math.sqrt(dx*dx+dy*dy)||1;
      this.lastDamageDir = { x: dx/len, y: dy/len };
    }
    if (this.onHit) this.onHit(dmg, damageType, source);
    if (this.hp <= 0) this.die();
    return dmg;
  }

  heal(amount) {
    this.hp = Math.min(this.maxHp, this.hp + amount);
  }

  restoreFP(amount) {
    this.fp = Math.min(this.maxFp, this.fp + amount);
  }

  restoreStamina(amount) {
    this.stamina = Math.min(this.maxStamina, this.stamina + amount);
  }

  die() {
    if (this.isDead) return;
    this.isDead = true;
    this.state = 'dead';
    this.vx = 0; this.vy = 0;
    if (this.onDeath) this.onDeath(this);
  }

  updateStamina(dt) {
    const C = ER.config.PLAYER;
    if (this.staminaRegenTimer > 0) {
      this.staminaRegenTimer -= dt;
    } else if (this.stamina < this.maxStamina) {
      let rate = C.STAMINA_REGEN;
      // Bonus from talisman
      if (this.talismans && this.talismans.includes('green_turtle_talisman')) rate *= 1.2;
      this.stamina = Math.min(this.maxStamina, this.stamina + rate * dt);
    }
  }

  updatePoise(dt) {
    if (this.poiseTimer > 0) {
      this.poiseTimer -= dt;
      if (this.poiseTimer <= 0) this.poise = this.maxPoise;
    }
  }

  updateHitboxes(dt) {
    for (let i = this.activeHitboxes.length - 1; i >= 0; i--) {
      this.activeHitboxes[i].lifetime -= dt;
      if (!this.activeHitboxes[i].alive) this.activeHitboxes.splice(i, 1);
    }
  }

  updateStatusEffects(dt) {
    for (let i = this.statusEffects.length - 1; i >= 0; i--) {
      const se = this.statusEffects[i];
      se.timer -= dt;
      if (se.type === 'poison' && se.active) {
        se.tickTimer = (se.tickTimer||0) - dt;
        if (se.tickTimer <= 0) {
          se.tickTimer = 1.5;
          this.takeDamage(this.maxHp * 0.02, 'poison', null, {noPoise:true});
        }
      }
      if (se.timer <= 0) this.statusEffects.splice(i, 1);
    }
  }

  update(dt, area) {
    if (this.isDead) return;
    this.stateTimer -= dt;
    this.hitCooldown = Math.max(0, this.hitCooldown - dt);
    this.updateStamina(dt);
    this.updatePoise(dt);
    this.updateHitboxes(dt);
    this.updateStatusEffects(dt);
    // Apply velocity
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    // Tile collision
    if (area) ER.TileMap.resolveCollision(this, area);
  }

  draw(ctx) {
    if (this.isDead) return;
    const C = ER.config.COLORS;
    // Default box representation
    ctx.fillStyle = '#888';
    ctx.fillRect(this.x, this.y, this.width, this.height);
    // HP bar above
    const bw = this.width + 4;
    const bh = 4;
    const bx = this.x - 2;
    const by = this.y - 8;
    ctx.fillStyle = C.HP_BG;
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = C.HP_FILL;
    ctx.fillRect(bx, by, bw * (this.hp/this.maxHp), bh);
  }
}

ER.Entity = Entity;
ER.AttackHitbox = AttackHitbox;
