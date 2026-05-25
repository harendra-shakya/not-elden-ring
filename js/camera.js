window.ER = window.ER || {};

class Camera {
  constructor() {
    this.x = 0;           // world position of camera CENTER
    this.y = 0;
    this.targetX = 0;
    this.targetY = 0;
    this.smoothing = 6.0; // lerp speed
    this.shakeX = 0;
    this.shakeY = 0;
    this.shakeIntensity = 0;
    this.shakeDuration = 0;
    this.shakeTimer = 0;
    this.width = ER.config.CANVAS_WIDTH;
    this.height = ER.config.CANVAS_HEIGHT;
    // World bounds (set when loading area)
    this.minX = 0;
    this.minY = 0;
    this.maxX = 0;
    this.maxY = 0;
  }

  setWorldBounds(w, h) {
    this.maxX = w;
    this.maxY = h;
  }

  follow(entity, dt) {
    this.targetX = entity.x + entity.width/2;
    this.targetY = entity.y + entity.height/2;
    const spd = this.smoothing * dt;
    this.x = ER.utils.lerp(this.x, this.targetX, Math.min(1, spd));
    this.y = ER.utils.lerp(this.y, this.targetY, Math.min(1, spd));
    // Clamp to world bounds
    const hw = this.width/2, hh = this.height/2;
    this.x = ER.utils.clamp(this.x, this.minX + hw, Math.max(this.minX+hw, this.maxX - hw));
    this.y = ER.utils.clamp(this.y, this.minY + hh, Math.max(this.minY+hh, this.maxY - hh));
  }

  shake(intensity, duration) {
    if (intensity > this.shakeIntensity) {
      this.shakeIntensity = intensity;
      this.shakeDuration = duration;
      this.shakeTimer = duration;
    }
  }

  update(dt) {
    if (this.shakeTimer > 0) {
      this.shakeTimer -= dt;
      const t = this.shakeTimer / this.shakeDuration;
      this.shakeX = (Math.random()-0.5) * 2 * this.shakeIntensity * t;
      this.shakeY = (Math.random()-0.5) * 2 * this.shakeIntensity * t;
      if (this.shakeTimer <= 0) {
        this.shakeX = 0; this.shakeY = 0; this.shakeIntensity = 0;
      }
    }
  }

  apply(ctx) {
    ctx.save();
    const drawX = Math.round(-this.x + this.width/2 + this.shakeX);
    const drawY = Math.round(-this.y + this.height/2 + this.shakeY);
    ctx.translate(drawX, drawY);
  }

  restore(ctx) {
    ctx.restore();
  }

  worldToScreen(wx, wy) {
    return {
      x: wx - this.x + this.width/2 + this.shakeX,
      y: wy - this.y + this.height/2 + this.shakeY
    };
  }

  screenToWorld(sx, sy) {
    return {
      x: sx + this.x - this.width/2 - this.shakeX,
      y: sy + this.y - this.height/2 - this.shakeY
    };
  }

  // Check if a world rect is visible
  isVisible(x, y, w, h, margin=48) {
    const sx = x - this.x + this.width/2;
    const sy = y - this.y + this.height/2;
    return sx + w + margin > 0 && sx - margin < this.width &&
           sy + h + margin > 0 && sy - margin < this.height;
  }
}

ER.Camera = Camera;
