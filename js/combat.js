window.ER = window.ER || {};

ER.combat = {
  // Call each frame to process hitboxes from player/enemies
  processAll(player, enemies, projectiles) {
    // Player hitboxes → enemies
    if (player && player.activeHitboxes.length > 0) {
      for (const enemy of enemies) {
        if (!enemy.alive) continue;
        for (const hb of player.activeHitboxes) {
          if (hb.hitEntities.has(enemy)) continue;
          if (ER.utils.rectOverlap(hb.x, hb.y, hb.width, hb.height,
              enemy.x, enemy.y, enemy.width, enemy.height)) {
            hb.hitEntities.add(enemy);
            const dmg = enemy.takeDamage(hb.damage, hb.damageType, player, {
              poiseDamage: hb.poiseDamage,
            });
            if (dmg > 0) {
              enemy.vx += hb.knockback.x;
              enemy.vy += hb.knockback.y;
              // Floating damage number
              if (player.addFloatingText) {
                player.addFloatingText(
                  hb.critical ? '⚡' + dmg : String(dmg),
                  hb.critical ? ER.config.COLORS.TEXT_CRITICAL : ER.config.COLORS.TEXT_DAMAGE,
                  hb.critical ? 20 : 16
                );
              }
              if (ER.particles) ER.particles.hitEffect(enemy.centerX, enemy.centerY);
              if (ER.game) ER.game.hitstop = ER.config.COMBAT.HITSTOP_FRAMES / 60;
            }
          }
        }
      }
    }

    // Enemy hitboxes → player
    if (player && player.alive) {
      for (const enemy of enemies) {
        if (!enemy.alive) continue;
        for (const hb of enemy.activeHitboxes) {
          if (hb.hitEntities.has(player)) continue;
          if (player.isInvincible) continue;
          if (ER.utils.rectOverlap(hb.x, hb.y, hb.width, hb.height,
              player.x, player.y, player.width, player.height)) {
            hb.hitEntities.add(player);
            const dmg = player.takeDamage(hb.damage, hb.damageType, enemy, {
              poiseDamage: hb.poiseDamage,
            });
            if (dmg > 0) {
              player.vx += hb.knockback.x;
              player.vy += hb.knockback.y;
              if (!player.isBlocking && !player.isDead) {
                player.state = 'hurt';
                player.stateTimer = hb.stunTime;
                ER.audio.play('hurt');
                if (ER.game) ER.game.hitstop = ER.config.COMBAT.HITSTOP_FRAMES / 60;
                if (ER.game) ER.game.camera.shake(8, 0.3);
              }
              // Show damage number near player
              player.addFloatingText(String(dmg), ER.config.COLORS.TEXT_DAMAGE);
            }
          }
        }
      }
    }

    // Projectiles
    if (projectiles) {
      for (let i = projectiles.length - 1; i >= 0; i--) {
        const proj = projectiles[i];
        this._updateProjectile(proj, player, enemies);
        if (proj.dead) projectiles.splice(i, 1);
      }
    }
  },

  _updateProjectile(proj, player, enemies) {
    const dt = ER.game ? ER.game.dt : 0.016;
    proj.x += proj.vx * dt;
    proj.y += proj.vy * dt;
    proj.distTraveled = (proj.distTraveled||0) + Math.sqrt(proj.vx*proj.vx + proj.vy*proj.vy) * dt;
    if (proj.distTraveled > proj.range) { proj.dead = true; return; }

    // Hit check
    const targets = proj.source && proj.source.isPlayer ? enemies : (player ? [player] : []);
    for (const t of targets) {
      if (!t.alive) continue;
      if (ER.utils.rectOverlap(proj.x-6, proj.y-6, 12, 12, t.x, t.y, t.width, t.height)) {
        const dmg = t.takeDamage(proj.damage, proj.damageType, proj.source, {poiseDamage:10});
        if (ER.particles) ER.particles.magicBolt(proj.x, proj.y);
        proj.dead = true;
        if (proj.source && proj.source.isPlayer) {
          if (proj.source.addFloatingText)
            proj.source.addFloatingText(String(dmg), ER.config.COLORS.TEXT_DAMAGE);
        }
        break;
      }
    }

    // Tile collision
    if (ER.game && ER.game.currentArea) {
      const t = ER.TileMap.getTileAt(ER.game.currentArea, proj.x, proj.y);
      if (!ER.TileMap.TILE_WALKABLE[t]) {
        if (ER.particles) ER.particles.spark(proj.x, proj.y);
        proj.dead = true;
      }
    }
  },

  drawProjectiles(ctx, projectiles) {
    for (const proj of projectiles) {
      ctx.save();
      ctx.shadowBlur = 12;
      ctx.shadowColor = proj.color || '#4488ff';
      ctx.fillStyle = proj.color || '#4488ff';
      ctx.beginPath();
      ctx.arc(proj.x, proj.y, 5, 0, Math.PI*2);
      ctx.fill();
      // Trail
      ctx.globalAlpha = 0.4;
      ctx.beginPath();
      ctx.arc(proj.x - proj.vx * 0.03, proj.y - proj.vy * 0.03, 3, 0, Math.PI*2);
      ctx.fill();
      ctx.restore();
    }
  }
};
