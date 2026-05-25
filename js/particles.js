window.ER = window.ER || {};

class Particle {
  constructor(x, y, opts) {
    this.x = x; this.y = y;
    this.vx = opts.vx || 0;
    this.vy = opts.vy || 0;
    this.life = opts.life || 0.5;
    this.maxLife = this.life;
    this.size = opts.size || 3;
    this.endSize = opts.endSize !== undefined ? opts.endSize : 0;
    this.color = opts.color || '#ffffff';
    this.endColor = opts.endColor || null;
    this.gravity = opts.gravity || 0;
    this.friction = opts.friction !== undefined ? opts.friction : 0.98;
    this.shape = opts.shape || 'circle'; // 'circle', 'square', 'spark', 'star'
    this.rotation = opts.rotation || 0;
    this.rotSpeed = opts.rotSpeed || 0;
    this.alpha = opts.alpha !== undefined ? opts.alpha : 1;
    this.fadeOut = opts.fadeOut !== undefined ? opts.fadeOut : true;
    this.glow = opts.glow || false;
    this.glowColor = opts.glowColor || this.color;
  }

  update(dt) {
    this.vy += this.gravity * dt;
    this.vx *= Math.pow(this.friction, dt * 60);
    this.vy *= Math.pow(this.friction, dt * 60);
    this.x += this.vx * dt * 60;
    this.y += this.vy * dt * 60;
    this.life -= dt;
    this.rotation += this.rotSpeed * dt;
  }

  draw(ctx) {
    const t = 1 - this.life / this.maxLife;
    const currentSize = ER.utils.lerp(this.size, this.endSize, t);
    let currentColor = this.color;
    if (this.endColor) currentColor = ER.utils.lerpColor(this.color, this.endColor, t);
    const alpha = this.fadeOut ? this.alpha * (this.life / this.maxLife) : this.alpha;

    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);

    if (this.glow) {
      ctx.shadowBlur = currentSize * 3;
      ctx.shadowColor = this.glowColor;
    }

    ctx.fillStyle = currentColor;
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rotation);

    if (this.shape === 'square') {
      ctx.fillRect(-currentSize/2, -currentSize/2, currentSize, currentSize);
    } else if (this.shape === 'spark') {
      ctx.beginPath();
      ctx.moveTo(0, -currentSize);
      ctx.lineTo(currentSize*0.2, 0);
      ctx.lineTo(0, currentSize*0.5);
      ctx.lineTo(-currentSize*0.2, 0);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(0.1, currentSize/2), 0, Math.PI*2);
      ctx.fill();
    }

    ctx.restore();
  }

  get isDead() { return this.life <= 0; }
}

class ParticleSystem {
  constructor() {
    this.particles = [];
    this.maxParticles = 800;
  }

  emit(x, y, opts) {
    const count = opts.count || 1;
    for (let i=0; i<count; i++) {
      if (this.particles.length >= this.maxParticles) break;
      const speed = ER.utils.randomFloat(opts.speedMin||0, opts.speedMax||100);
      const angle = opts.angle !== undefined
        ? opts.angle + ER.utils.randomFloat(-(opts.spread||Math.PI), opts.spread||Math.PI)
        : Math.random() * Math.PI * 2;
      const vx = Math.cos(angle) * speed + (opts.baseVx||0);
      const vy = Math.sin(angle) * speed + (opts.baseVy||0);
      this.particles.push(new Particle(
        x + ER.utils.randomFloat(-(opts.jitter||0), opts.jitter||0),
        y + ER.utils.randomFloat(-(opts.jitter||0), opts.jitter||0),
        { ...opts, vx, vy }
      ));
    }
  }

  update(dt) {
    for (let i = this.particles.length-1; i>=0; i--) {
      this.particles[i].update(dt);
      if (this.particles[i].isDead) this.particles.splice(i, 1);
    }
  }

  draw(ctx) {
    for (const p of this.particles) p.draw(ctx);
  }

  clear() { this.particles = []; }

  // === Preset Effects ===

  spark(x, y, dir) {
    const angle = dir !== undefined ? dir : Math.random()*Math.PI*2;
    this.emit(x, y, {
      count: 12, shape: 'spark',
      color: '#ffdd44', endColor: '#ff4400',
      speedMin: 60, speedMax: 200,
      angle, spread: 0.8,
      life: 0.4, gravity: 200, friction: 0.92,
      size: 4, endSize: 0, glow: true, glowColor: '#ffaa00'
    });
    this.emit(x, y, {
      count: 6, shape: 'circle',
      color: '#ff8800', endColor: '#442200',
      speedMin: 20, speedMax: 80,
      life: 0.6, gravity: 60, friction: 0.95,
      size: 3, endSize: 0
    });
  }

  blood(x, y, dir) {
    const angle = dir !== undefined ? dir : -Math.PI/2;
    this.emit(x, y, {
      count: 10, shape: 'circle',
      color: '#cc0000', endColor: '#440000',
      speedMin: 30, speedMax: 150,
      angle, spread: 0.9,
      life: 0.6, gravity: 250, friction: 0.94,
      size: 4, endSize: 1
    });
    this.emit(x, y, {
      count: 5, shape: 'square',
      color: '#aa0000',
      speedMin: 10, speedMax: 50,
      life: 0.8, gravity: 300, friction: 0.9,
      size: 3, endSize: 2
    });
  }

  runeCollect(x, y) {
    this.emit(x, y, {
      count: 14, shape: 'circle',
      color: '#60c8e0', endColor: '#c0f0ff',
      speedMin: 30, speedMax: 120,
      life: 0.7, gravity: -60, friction: 0.96,
      size: 5, endSize: 0, glow: true, glowColor: '#60c8e0'
    });
    this.emit(x, y, {
      count: 6, shape: 'spark',
      color: '#ffffff',
      speedMin: 50, speedMax: 150,
      life: 0.4, gravity: 0, friction: 0.95,
      size: 3, endSize: 0, glow: true, glowColor: '#aaeeff'
    });
  }

  graceActivate(x, y) {
    // Gold rays upward
    for (let i=0; i<20; i++) {
      const angle = -Math.PI/2 + ER.utils.randomFloat(-0.5, 0.5);
      this.emit(x, y, {
        count: 1, shape: 'spark',
        color: '#f5e060', endColor: '#c8a020',
        speedMin: 80, speedMax: 200,
        angle, spread: 0,
        life: ER.utils.randomFloat(0.8, 1.4),
        gravity: -50, friction: 0.97,
        size: 5, endSize: 0, glow: true, glowColor: '#f5e060'
      });
    }
    // Ambient glow
    this.emit(x, y, {
      count: 30, shape: 'circle',
      color: '#fff8c0', endColor: '#c8a96e',
      speedMin: 10, speedMax: 60,
      life: 1.5, gravity: -30, friction: 0.98,
      size: 4, endSize: 0, glow: true, glowColor: '#f5e060'
    });
  }

  swordSlash(x, y, dir) {
    const angle = dir || 0;
    this.emit(x, y, {
      count: 8, shape: 'spark',
      color: '#ffffff', endColor: '#aaccff',
      speedMin: 100, speedMax: 300,
      angle, spread: 0.4,
      life: 0.25, gravity: 0, friction: 0.88,
      size: 5, endSize: 0, glow: true, glowColor: '#ffffff'
    });
  }

  deathBurst(x, y) {
    this.emit(x, y, {
      count: 25, shape: 'circle',
      color: '#60c8e0', endColor: '#1a3a4a',
      speedMin: 50, speedMax: 300,
      life: 1.2, gravity: -30, friction: 0.93,
      size: 8, endSize: 0, glow: true, glowColor: '#60c8e0'
    });
    this.emit(x, y, {
      count: 15, shape: 'spark',
      color: '#ffffff',
      speedMin: 100, speedMax: 400,
      life: 0.6, gravity: 0, friction: 0.9,
      size: 4, endSize: 0
    });
  }

  bossEntrance(x, y) {
    for (let i=0; i<40; i++) {
      const angle = (i/40) * Math.PI * 2;
      this.emit(x, y, {
        count: 1, shape: 'spark',
        color: '#cc4400', endColor: '#220000',
        speedMin: 150, speedMax: 350,
        angle, spread: 0,
        life: 1.5, gravity: 100, friction: 0.95,
        size: 6, endSize: 0, glow: true, glowColor: '#ff4400'
      });
    }
    this.emit(x, y, {
      count: 50, shape: 'circle',
      color: '#440000', endColor: '#000000',
      speedMin: 10, speedMax: 100,
      life: 2.0, gravity: 50, friction: 0.97,
      size: 10, endSize: 0
    });
  }

  hitEffect(x, y) {
    this.spark(x, y);
    this.blood(x, y);
  }

  dustPuff(x, y) {
    this.emit(x, y, {
      count: 5, shape: 'circle',
      color: '#4a3a28', endColor: '#1a1410',
      speedMin: 10, speedMax: 50,
      life: 0.5, gravity: -20, friction: 0.95,
      size: 8, endSize: 0, alpha: 0.6, jitter: 4
    });
  }

  magicBolt(x, y) {
    this.emit(x, y, {
      count: 8, shape: 'circle',
      color: '#4488ff', endColor: '#002288',
      speedMin: 20, speedMax: 100,
      life: 0.4, gravity: 0, friction: 0.9,
      size: 5, endSize: 0, glow: true, glowColor: '#6699ff'
    });
  }
}

ER.ParticleSystem = ParticleSystem;
