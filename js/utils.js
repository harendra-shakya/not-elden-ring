window.ER = window.ER || {};
window.ER.utils = {
  lerp(a, b, t) { return a + (b - a) * t; },
  clamp(v, min, max) { return Math.max(min, Math.min(max, v)); },
  distance(ax, ay, bx, by) { const dx=bx-ax, dy=by-ay; return Math.sqrt(dx*dx+dy*dy); },
  distanceSq(ax, ay, bx, by) { const dx=bx-ax, dy=by-ay; return dx*dx+dy*dy; },
  normalize(x, y) {
    const len = Math.sqrt(x*x+y*y);
    if (len === 0) return { x: 0, y: 0 };
    return { x: x/len, y: y/len };
  },
  angle(ax, ay, bx, by) { return Math.atan2(by-ay, bx-ax); },
  rectOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
    return ax < bx+bw && ax+aw > bx && ay < by+bh && ay+ah > by;
  },
  rectIntersect(r1, r2) {
    return r1.x < r2.x+r2.width && r1.x+r1.width > r2.x &&
           r1.y < r2.y+r2.height && r1.y+r1.height > r2.y;
  },
  circleRect(cx, cy, cr, rx, ry, rw, rh) {
    const nearX = Math.max(rx, Math.min(cx, rx+rw));
    const nearY = Math.max(ry, Math.min(cy, ry+rh));
    const dx = cx-nearX, dy = cy-nearY;
    return dx*dx+dy*dy < cr*cr;
  },
  getCardinalDir(dx, dy) {
    if (Math.abs(dx) >= Math.abs(dy)) return dx > 0 ? 'right' : 'left';
    return dy > 0 ? 'down' : 'up';
  },
  dirToVec(dir) {
    switch(dir) {
      case 'up': return {x:0,y:-1};
      case 'down': return {x:0,y:1};
      case 'left': return {x:-1,y:0};
      case 'right': return {x:1,y:0};
    }
    return {x:0,y:0};
  },
  randomInt(min, max) { return Math.floor(Math.random()*(max-min+1))+min; },
  randomFloat(min, max) { return min+Math.random()*(max-min); },
  randomChoice(arr) { return arr[Math.floor(Math.random()*arr.length)]; },
  formatNumber(n) {
    if (n >= 1000000) return (n/1000000).toFixed(1)+'M';
    if (n >= 1000) return (n/1000).toFixed(1)+'K';
    return Math.floor(n).toString();
  },
  hexToRgb(hex) {
    const r = parseInt(hex.slice(1,3),16);
    const g = parseInt(hex.slice(3,5),16);
    const b = parseInt(hex.slice(5,7),16);
    return {r,g,b};
  },
  rgbToHex(r,g,b) {
    return '#'+ [r,g,b].map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');
  },
  lerpColor(c1, c2, t) {
    const a = this.hexToRgb(c1), b = this.hexToRgb(c2);
    return this.rgbToHex(
      this.lerp(a.r,b.r,t),
      this.lerp(a.g,b.g,t),
      this.lerp(a.b,b.b,t)
    );
  },
  ease: {
    in(t) { return t*t; },
    out(t) { return t*(2-t); },
    inOut(t) { return t<0.5 ? 2*t*t : -1+(4-2*t)*t; },
    elastic(t) {
      if (t===0||t===1) return t;
      return Math.pow(2,-10*t)*Math.sin((t-0.075)*(2*Math.PI)/0.3)+1;
    }
  },
  deepClone(obj) { return JSON.parse(JSON.stringify(obj)); },
  drawRoundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x+r,y);
    ctx.lineTo(x+w-r,y); ctx.arcTo(x+w,y,x+w,y+r,r);
    ctx.lineTo(x+w,y+h-r); ctx.arcTo(x+w,y+h,x+w-r,y+h,r);
    ctx.lineTo(x+r,y+h); ctx.arcTo(x,y+h,x,y+h-r,r);
    ctx.lineTo(x,y+r); ctx.arcTo(x,y,x+r,y,r);
    ctx.closePath();
  },
  screenShake: { x:0, y:0, intensity:0, duration:0, timer:0 },
  addScreenShake(intensity, duration) {
    this.screenShake.intensity = Math.max(this.screenShake.intensity, intensity);
    this.screenShake.duration = duration;
    this.screenShake.timer = duration;
  },
  updateScreenShake(dt) {
    const ss = this.screenShake;
    if (ss.timer > 0) {
      ss.timer -= dt;
      const t = ss.timer/ss.duration;
      ss.x = (Math.random()-0.5)*2*ss.intensity*t;
      ss.y = (Math.random()-0.5)*2*ss.intensity*t;
      if (ss.timer <= 0) { ss.x=0; ss.y=0; ss.intensity=0; }
    }
  }
};
