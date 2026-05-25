window.ER = window.ER || {};

class InputManager {
  constructor() {
    this._keys = {};
    this._pressed = {};
    this._released = {};
    this.mouse = { x:0, y:0, worldX:0, worldY:0, left:false, right:false, middle:false };
    this._mousePressed = {};
    this._mouseReleased = {};

    this.bindings = {
      moveUp:    ['w','ArrowUp'],
      moveDown:  ['s','ArrowDown'],
      moveLeft:  ['a','ArrowLeft'],
      moveRight: ['d','ArrowRight'],
      lightAtk:  ['j', '__mouseLightAtk'],   // J or Left-click
      heavyAtk:  ['k', '__mouseHeavyAtk'],   // K or Shift+Left-click
      dodge:     [' '],
      block:     ['l', '__mouseBlock'],       // L or Right-click (held)
      useFlask:  ['r'],
      castSpell: ['u'],
      interact:  ['e'],
      inventory: ['Tab'],
      pause:     ['Escape'],
      confirm:   ['Enter'],
      switchFlask:['q'],
    };

    window.addEventListener('keydown', e => {
      if (!this._keys[e.key]) this._pressed[e.key] = true;
      this._keys[e.key] = true;
      if (['Tab','Space',' '].includes(e.key)) e.preventDefault();
    });
    window.addEventListener('keyup', e => {
      this._keys[e.key] = false;
      this._released[e.key] = true;
    });

    window.addEventListener('mousemove', e => {
      const canvas = document.getElementById('gameCanvas');
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = e.clientX - rect.left;
      this.mouse.y = e.clientY - rect.top;
    });
    window.addEventListener('mousedown', e => {
      if (e.button===0) {
        this.mouse.left = true;
        this._mousePressed['left'] = true;
        // Shift+click → heavy attack; plain click → light attack
        const action = e.shiftKey ? '__mouseHeavyAtk' : '__mouseLightAtk';
        if (!this._keys[action]) this._pressed[action] = true;
        this._keys[action] = true;
      }
      if (e.button===1) { this.mouse.middle=true; this._mousePressed['middle']=true; }
      if (e.button===2) {
        this.mouse.right = true;
        this._mousePressed['right'] = true;
        // Right-click held → block
        if (!this._keys['__mouseBlock']) this._pressed['__mouseBlock'] = true;
        this._keys['__mouseBlock'] = true;
      }
    });
    window.addEventListener('mouseup', e => {
      if (e.button===0) {
        this.mouse.left = false;
        this._mouseReleased['left'] = true;
        this._keys['__mouseLightAtk'] = false;
        this._keys['__mouseHeavyAtk'] = false;
      }
      if (e.button===1) { this.mouse.middle=false; }
      if (e.button===2) {
        this.mouse.right = false;
        this._mouseReleased['right'] = true;
        this._keys['__mouseBlock'] = false;
      }
    });
    window.addEventListener('contextmenu', e => e.preventDefault());
  }

  isDown(action) {
    const keys = this.bindings[action];
    if (!keys) return this._keys[action] || false;
    return keys.some(k => this._keys[k]);
  }

  isPressed(action) {
    const keys = this.bindings[action];
    if (!keys) return this._pressed[action] || false;
    return keys.some(k => this._pressed[k]);
  }

  isReleased(action) {
    const keys = this.bindings[action];
    if (!keys) return this._released[action] || false;
    return keys.some(k => this._released[k]);
  }

  isKeyDown(key) { return !!this._keys[key]; }
  isKeyPressed(key) { return !!this._pressed[key]; }

  isMousePressed(btn) { return !!this._mousePressed[btn]; }
  isMouseDown(btn) { return !!this.mouse[btn]; }

  getMoveVector() {
    let x = 0, y = 0;
    if (this.isDown('moveLeft'))  x -= 1;
    if (this.isDown('moveRight')) x += 1;
    if (this.isDown('moveUp'))    y -= 1;
    if (this.isDown('moveDown'))  y += 1;
    if (x !== 0 || y !== 0) {
      const len = Math.sqrt(x*x+y*y);
      x /= len; y /= len;
    }
    return { x, y };
  }

  getMenuDir() {
    if (this.isPressed('moveUp'))    return 'up';
    if (this.isPressed('moveDown'))  return 'down';
    if (this.isPressed('moveLeft'))  return 'left';
    if (this.isPressed('moveRight')) return 'right';
    return null;
  }

  update() {
    this._pressed = {};
    this._released = {};
    this._mousePressed = {};
    this._mouseReleased = {};
  }
}

ER.input = new InputManager();
