# AGENTS.md — Elden Ring (Browser Remake)

## Project Overview

A fully functional Elden Ring-inspired top-down action RPG built with vanilla HTML5 Canvas and JavaScript. No external dependencies. Runs in any modern browser by opening `index.html`.

## Multi-Agent Build Architecture

This project was scaffolded using 6 parallel AI agents, each responsible for a domain of the codebase. The namespace is `window.ER` — every file extends it without overwriting siblings.

```
window.ER = window.ER || {};
window.ER.<domain> = ...;
```

### Agent Assignments

| Agent | Domain | Files |
|-------|--------|-------|
| **foundation** | Core constants & systems | `js/config.js`, `js/utils.js`, `js/input.js`, `js/audio.js` |
| **visuals** | Camera & particle FX | `js/camera.js`, `js/particles.js`, `css/style.css` |
| **world** | Tiles, maps, items | `js/tilemap.js`, `js/map.js`, `js/items.js` |
| **player** | Entity base, player, combat | `js/entity.js`, `js/player.js`, `js/combat.js` |
| **enemies** | Enemy AI & boss fights | `js/enemy.js`, `js/boss.js` |
| **integration** | UI, menus, inventory, game loop | `js/inventory.js`, `js/ui.js`, `js/menu.js`, `js/game.js`, `index.html` |

### Script Load Order (index.html)

```html
config.js → utils.js → input.js → audio.js
→ camera.js → particles.js
→ items.js → tilemap.js → map.js
→ entity.js → combat.js → player.js
→ enemy.js → boss.js
→ inventory.js → ui.js → menu.js
→ game.js
```

---

## Running the Game

```
Open index.html in a browser (Chrome/Firefox/Edge recommended)
```

No build step. No server required. Just open the file.

---

## Game Features

| Feature | Implementation |
|---------|---------------|
| Character creation | 7 starting classes (Vagabond, Warrior, Hero, Astrologer, Prophet, Samurai, Wretch) |
| Stamina system | Dodge, attack, and block all cost stamina; regenerates after delay |
| Dodge roll | Invincibility frames during mid-roll (frames 4–26 of 32) |
| Attack combos | Light (J), Heavy (K) with combo chaining window |
| Block/Guard | L-key; damage reduced by shield stability; stamina guard break |
| Flasks | R to use; Crimson (HP) / Cerulean (FP); replenish at Grace |
| Rune system | Collected from enemies; lost on death; retrievable at bloodstain |
| Grace sites | E to rest; restores HP/FP/Stamina/Flasks; enemies respawn |
| Level up | At Grace: spend runes to raise Vigor, Mind, Endurance, Str, Dex, Int, Fai, Arc |
| World areas | Limgrave → Stormgate → Stormveil Castle |
| Enemy types | Soldier, Knight, Wolf, Troll |
| Boss fights | Margit the Fell Omen (Stormhill), Godrick the Grafted (Stormveil) |
| Inventory | Tab to open; equipment slots: weapon, offhand, head, chest, legs, talisman |
| Save/Load | localStorage auto-save at Grace sites |
| Particle FX | Sparks, blood, runes, grace glow, boss entrance |
| Procedural audio | Web Audio API — all sounds generated, no external files |

---

## Controls

| Key | Action |
|-----|--------|
| WASD / Arrow Keys | Move |
| J | Light Attack |
| K | Heavy Attack |
| Space | Dodge Roll |
| L | Block/Guard |
| R | Use Flask |
| U | Cast Spell |
| E | Interact / Confirm at Grace |
| Tab | Inventory |
| Escape | Pause |
| Enter | Confirm menu selection |

---

## Architecture Deep Dive

### Global Namespace (`window.ER`)

```js
ER.config        // All tuning constants (config.js)
ER.utils         // Math/geometry helpers (utils.js)
ER.input         // InputManager instance (input.js)
ER.audio         // AudioManager instance (audio.js)
ER.Camera        // Camera class (camera.js)
ER.ParticleSystem // Particle class (particles.js)
ER.TileMap       // Tile rendering/collision (tilemap.js)
ER.mapData       // Area definitions (map.js)
ER.items         // Item database (items.js)
ER.Entity        // Base entity class (entity.js)
ER.combat        // Combat resolution (combat.js)
ER.Player        // Player class (player.js)
ER.enemies       // Enemy type map (enemy.js)
ER.bosses        // Boss classes (boss.js)
ER.Inventory     // Inventory class (inventory.js)
ER.ui            // HUD drawing functions (ui.js)
ER.menus         // Menu state machines (menu.js)
ER.game          // Main game instance (game.js)
```

### Entity Base

All characters extend `ER.Entity`:
```js
{
  x, y, width, height,       // world position + size
  vx, vy,                    // velocity
  hp, maxHp, fp, maxFp,
  stamina, maxStamina,
  poise, maxPoise,
  facing: 'up'|'down'|'left'|'right',
  state: 'idle'|'walk'|'attack'|'dodge'|'block'|'hurt'|'dead',
  stats: { vig, mnd, end, str, dex, int, fai, arc },
  activeHitboxes: [],        // AttackHitbox[]
  statusEffects: [],         // poison, bleed, etc.
}
```

### AttackHitbox

```js
{
  x, y, width, height,
  damage: number,
  damageType: 'standard'|'strike'|'slash'|'pierce'|'magic'|'fire'|'lightning'|'holy',
  knockback: { x, y },
  stunTime: number,
  poiseDamage: number,
  source: Entity,
  lifetime: number,          // seconds remaining
  hitEntities: Set,          // prevents double-hitting
}
```

### Area Definition

```js
{
  id: string,
  name: string,
  width: number,             // tiles
  height: number,
  tiles: number[][],         // [row][col]
  graces: [{ id, name, x, y }],
  enemySpawns: [{ type, x, y, id, level, runes }],
  bossSpawn: { type, x, y } | null,
  transitions: [{ x, y, w, h, targetArea, targetX, targetY }],
  fogWalls: [{ x, y, w, h, bossId }],
  npcs: [{ type, x, y, dialogue: string[] }],
  ambientColor: string,
  bgMusic: string,
}
```

---

## Extending the Game

**Add a new area:**
1. Add area definition in `js/map.js` → `ER.mapData.areas`
2. Add transition rectangles in source/target areas
3. Populate with enemy spawns

**Add a new enemy:**
1. Add class in `js/enemy.js` extending `ER.Enemy`
2. Implement `update(dt, player)` state machine
3. Register in `ER.enemies` map

**Add a new boss:**
1. Add class in `js/boss.js` extending `ER.Boss`
2. Implement phases array with attack patterns
3. Add fog wall + spawn in area definition

**Add a new weapon:**
1. Add entry in `js/items.js` → `ER.items.weapons`
2. Define moveset type, damage, scaling, requirements

---

## File Sizes (approx)

| File | Lines |
|------|-------|
| config.js | ~200 |
| utils.js | ~150 |
| input.js | ~100 |
| audio.js | ~200 |
| camera.js | ~120 |
| particles.js | ~250 |
| tilemap.js | ~180 |
| map.js | ~400 |
| items.js | ~300 |
| entity.js | ~200 |
| player.js | ~500 |
| combat.js | ~200 |
| enemy.js | ~500 |
| boss.js | ~600 |
| inventory.js | ~200 |
| ui.js | ~350 |
| menu.js | ~450 |
| game.js | ~400 |
| index.html | ~60 |
| style.css | ~150 |
