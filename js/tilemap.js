window.ER = window.ER || {};

const TILE = {
  GRASS: 0, DIRT: 1, STONE: 2, WALL: 3, RUINS: 4,
  WATER: 5, DUNGEON: 6, ABYSS: 7, GRACE: 8,
  FOG: 9, BRIDGE: 10, CLIFF: 11
};

const TILE_WALKABLE = {
  0: true, 1: true, 2: true, 3: false, 4: false,
  5: false, 6: true, 7: false, 8: true,
  9: false, 10: true, 11: false
};

// Pseudo-random variation based on tile position
function tileVariation(tx, ty, seed) {
  const n = (tx * 374761393 + ty * 668265263 + seed) | 0;
  return ((n ^ (n >> 13)) * 1274126177) & 0x7fffffff;
}

const TileMap = {
  TILE,
  TILE_WALKABLE,

  draw(ctx, area, camera, time) {
    const ts = ER.config.TILE_SIZE;
    const cx = camera.x - camera.width/2;
    const cy = camera.y - camera.height/2;
    const startX = Math.max(0, Math.floor(cx / ts));
    const startY = Math.max(0, Math.floor(cy / ts));
    const endX = Math.min(area.width - 1, Math.ceil((cx + camera.width) / ts));
    const endY = Math.min(area.height - 1, Math.ceil((cy + camera.height) / ts));

    for (let ty = startY; ty <= endY; ty++) {
      for (let tx = startX; tx <= endX; tx++) {
        const tileType = area.tiles[ty] ? area.tiles[ty][tx] : 0;
        const wx = tx * ts;
        const wy = ty * ts;
        this.drawTile(ctx, tileType, wx, wy, ts, tx, ty, time);
      }
    }
  },

  drawTile(ctx, type, x, y, ts, tx, ty, time) {
    const v = tileVariation(tx, ty, 42);
    const v2 = tileVariation(tx, ty, 137);
    const C = ER.config.COLORS.ENV;

    switch(type) {
      case TILE.GRASS: {
        const colors = [C.GRASS_1, C.GRASS_2, C.GRASS_3];
        ctx.fillStyle = colors[v % 3];
        ctx.fillRect(x, y, ts, ts);
        // Subtle grass tufts
        if (v % 5 === 0) {
          ctx.fillStyle = 'rgba(60,80,30,0.4)';
          const gx = x + (v2 % (ts-8));
          const gy = y + ((v2>>8) % (ts-8));
          ctx.fillRect(gx, gy, 2, 5);
          ctx.fillRect(gx+3, gy+1, 2, 4);
        }
        break;
      }
      case TILE.DIRT: {
        ctx.fillStyle = v%2===0 ? C.DIRT : C.DIRT_2;
        ctx.fillRect(x, y, ts, ts);
        // Pebbles
        if (v % 4 === 0) {
          ctx.fillStyle = 'rgba(80,60,40,0.5)';
          ctx.beginPath();
          ctx.arc(x + (v2%30)+8, y + ((v2>>4)%30)+8, 2, 0, Math.PI*2);
          ctx.fill();
        }
        break;
      }
      case TILE.STONE: {
        ctx.fillStyle = v%2===0 ? C.STONE : C.STONE_2;
        ctx.fillRect(x, y, ts, ts);
        // Stone cracks
        if (v % 3 === 0) {
          ctx.strokeStyle = 'rgba(0,0,0,0.3)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(x + v2%ts, y + ts/2);
          ctx.lineTo(x + (v2+10)%ts, y + ts*0.6);
          ctx.stroke();
        }
        break;
      }
      case TILE.WALL: {
        ctx.fillStyle = v%2===0 ? C.WALL : C.WALL_2;
        ctx.fillRect(x, y, ts, ts);
        // Mortar lines
        ctx.strokeStyle = 'rgba(0,0,0,0.6)';
        ctx.lineWidth = 1;
        const bh = ts/3;
        for (let row=0; row<3; row++) {
          const offset = row%2 === 0 ? 0 : ts/2;
          ctx.strokeRect(x + offset%(ts/2), y + row*bh, ts/2, bh);
        }
        // Dark top for depth
        const grad = ctx.createLinearGradient(x, y, x, y+ts);
        grad.addColorStop(0, 'rgba(0,0,0,0.4)');
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, ts, ts);
        break;
      }
      case TILE.RUINS: {
        ctx.fillStyle = C.RUINS;
        ctx.fillRect(x, y, ts, ts);
        // Rubble texture
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        for (let i=0; i<3; i++) {
          const rx = x + (v2*(i+1)*7)%ts;
          const ry = y + (v2*(i+1)*13)%ts;
          const rw = 4 + (v%8);
          const rh = 3 + (v%6);
          ctx.fillRect(rx, ry, rw, rh);
        }
        break;
      }
      case TILE.WATER: {
        // Animated water
        const wave = Math.sin(time * 1.5 + tx * 0.5 + ty * 0.3) * 0.15;
        ctx.fillStyle = wave > 0 ? C.WATER : C.WATER_2;
        ctx.fillRect(x, y, ts, ts);
        // Shimmer
        const shimAlpha = 0.1 + Math.abs(Math.sin(time * 2 + tx + ty)) * 0.1;
        ctx.fillStyle = `rgba(100,160,200,${shimAlpha})`;
        ctx.fillRect(x + 2, y + ts*0.4, ts-4, 4);
        ctx.fillRect(x + 6, y + ts*0.65, ts-12, 3);
        break;
      }
      case TILE.DUNGEON: {
        ctx.fillStyle = v%2===0 ? C.DUNGEON : C.DUNGEON_2;
        ctx.fillRect(x, y, ts, ts);
        // Grid lines
        ctx.strokeStyle = 'rgba(0,0,0,0.5)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x+0.5, y+0.5, ts-1, ts-1);
        break;
      }
      case TILE.ABYSS: {
        ctx.fillStyle = '#000000';
        ctx.fillRect(x, y, ts, ts);
        break;
      }
      case TILE.GRACE: {
        ctx.fillStyle = C.GRACE_TILE;
        ctx.fillRect(x, y, ts, ts);
        // Golden glow
        const glowAlpha = 0.15 + Math.sin(time * 1.5) * 0.08;
        const glowGrad = ctx.createRadialGradient(x+ts/2, y+ts/2, 0, x+ts/2, y+ts/2, ts);
        glowGrad.addColorStop(0, `rgba(245,220,80,${glowAlpha})`);
        glowGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = glowGrad;
        ctx.fillRect(x-ts, y-ts, ts*3, ts*3);
        // Circle
        ctx.strokeStyle = `rgba(245,220,80,${glowAlpha*2})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(x+ts/2, y+ts/2, ts*0.4, 0, Math.PI*2);
        ctx.stroke();
        break;
      }
      case TILE.FOG: {
        ctx.fillStyle = 'rgba(40,10,50,0.9)';
        ctx.fillRect(x, y, ts, ts);
        // Swirling fog effect
        const fogAlpha = 0.4 + Math.sin(time * 2 + tx * 0.8) * 0.2;
        ctx.fillStyle = `rgba(120,40,160,${fogAlpha})`;
        ctx.fillRect(x+4, y+4, ts-8, ts-8);
        // Shimmer lines
        for (let i=0; i<3; i++) {
          const lineY = y + (ts/4)*(i+1) + Math.sin(time*3+i)*3;
          ctx.fillStyle = `rgba(180,80,220,0.3)`;
          ctx.fillRect(x, lineY, ts, 2);
        }
        break;
      }
      case TILE.BRIDGE: {
        ctx.fillStyle = '#3a2a18';
        ctx.fillRect(x, y, ts, ts);
        // Plank lines
        ctx.strokeStyle = '#2a1a10';
        ctx.lineWidth = 2;
        for (let i=1; i<4; i++) {
          ctx.beginPath();
          ctx.moveTo(x, y + (ts/4)*i);
          ctx.lineTo(x+ts, y + (ts/4)*i);
          ctx.stroke();
        }
        break;
      }
      case TILE.CLIFF: {
        ctx.fillStyle = '#0a0a08';
        ctx.fillRect(x, y, ts, ts);
        // Edge crumble
        ctx.fillStyle = 'rgba(60,50,40,0.6)';
        ctx.fillRect(x, y, ts, 6);
        break;
      }
      default: {
        ctx.fillStyle = '#1a1a1a';
        ctx.fillRect(x, y, ts, ts);
      }
    }
  },

  isWalkable(area, tileX, tileY) {
    if (tileX < 0 || tileY < 0 || tileX >= area.width || tileY >= area.height) return false;
    const row = area.tiles[tileY];
    if (!row) return false;
    const t = row[tileX];
    return TILE_WALKABLE[t] !== false;
  },

  isFogWall(area, tileX, tileY) {
    if (tileX < 0 || tileY < 0 || tileX >= area.width || tileY >= area.height) return false;
    const row = area.tiles[tileY];
    return row && row[tileX] === TILE.FOG;
  },

  getTileAt(area, worldX, worldY) {
    const ts = ER.config.TILE_SIZE;
    const tx = Math.floor(worldX / ts);
    const ty = Math.floor(worldY / ts);
    if (tx < 0 || ty < 0 || tx >= area.width || ty >= area.height) return TILE.ABYSS;
    const row = area.tiles[ty];
    return row ? row[tx] : TILE.ABYSS;
  },

  worldToTile(worldX, worldY) {
    const ts = ER.config.TILE_SIZE;
    return { tx: Math.floor(worldX/ts), ty: Math.floor(worldY/ts) };
  },

  tileToWorld(tx, ty) {
    const ts = ER.config.TILE_SIZE;
    return { x: tx*ts, y: ty*ts };
  },

  // Entity collision resolution against solid tiles
  resolveCollision(entity, area) {
    const ts = ER.config.TILE_SIZE;
    const ex = entity.x, ey = entity.y;
    const ew = entity.width, eh = entity.height;

    // Check surrounding tiles
    const x1 = Math.floor(ex / ts);
    const y1 = Math.floor(ey / ts);
    const x2 = Math.floor((ex+ew) / ts);
    const y2 = Math.floor((ey+eh) / ts);

    for (let ty = y1; ty <= y2; ty++) {
      for (let tx = x1; tx <= x2; tx++) {
        if (!this.isWalkable(area, tx, ty)) {
          const wx = tx * ts, wy = ty * ts;
          // Find overlap and resolve smallest axis
          const overlapL = (ex + ew) - wx;
          const overlapR = (wx + ts) - ex;
          const overlapT = (ey + eh) - wy;
          const overlapB = (wy + ts) - ey;
          const minH = Math.min(overlapL, overlapR);
          const minV = Math.min(overlapT, overlapB);
          if (minH < minV) {
            if (overlapL < overlapR) { entity.x -= overlapL; entity.vx = 0; }
            else { entity.x += overlapR; entity.vx = 0; }
          } else {
            if (overlapT < overlapB) { entity.y -= overlapT; entity.vy = 0; }
            else { entity.y += overlapB; entity.vy = 0; }
          }
        }
      }
    }
  }
};

ER.TileMap = TileMap;
ER.TILE = TILE;
