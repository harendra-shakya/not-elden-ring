# Not Elden Ring

A fan-made browser tribute to FromSoftware's _Elden Ring_, built entirely with vanilla JavaScript and the HTML5 Canvas API — no external libraries, no assets, everything procedurally generated.

---

## 🎬 Screenshots

### 🏠 Main Menu & Class Select

|              Main Menu               |             Choose Your Class              |
| :----------------------------------: | :----------------------------------------: |
| ![Main Menu](media/01_main_menu.png) | ![Class Select](media/02_class_select.png) |

---

### 🌍 World — Limgrave

![Limgrave](media/03_limgrave_world.png)

> Open grasslands with HP/FP/Stamina bars, flask counter, rune display, and a Site of Grace nearby.

---

### ⚔️ Combat

![Combat](media/04_combat_attack.png)

> Light attacks with hit sparks, blood particles, and floating damage numbers. 2.4K runes on display.

---

### 🗿 Dungeon — Fringefolk Catacombs

![Dungeon gauntlet](media/15_dungeon_gauntlet.png)

> Hidden underground dungeon. Narrow dark corridors packed with soldiers, knights, archers, and wolves guarding every passage.

---

### 👑 Boss Fights

|         Godrick the Grafted — Name Intro          |              Godrick — Phase 2 Fight              |
| :-----------------------------------------------: | :-----------------------------------------------: |
| ![Godrick intro](media/13_boss_godrick_intro.png) | ![Godrick fight](media/14_boss_godrick_fight.png) |

|         Erdtree Burial Watchdog         |
| :-------------------------------------: |
| ![Watchdog](media/16_boss_watchdog.png) |

---

### 💀 YOU DIED

![You Died](media/17_you_died.png)

> Drop your runes as a bloodstain. Recover them by reaching the spot before dying again.

---

### 📈 Level Up & 🛒 Shop

|    Level Up at a Site of Grace     |   Merchant Kalé's Wares    |
| :--------------------------------: | :------------------------: |
| ![Level up](media/08_level_up.png) | ![Shop](media/09_shop.png) |

---

### 🔥 Site of Grace & 📦 Inventory

|            Grace Menu             |              Inventory               |
| :-------------------------------: | :----------------------------------: |
| ![Grace](media/07_grace_menu.png) | ![Inventory](media/10_inventory.png) |

---

## Play

Open `index.html` in any modern browser, or serve locally:

```bash
npx serve -l 3000 .
# Then visit http://localhost:3000
```

---

## Controls

| Input                         | Action                            |
| ----------------------------- | --------------------------------- |
| `W / A / S / D` or Arrow Keys | Move                              |
| `J` or **Left Click**         | Light Attack                      |
| `K` or **Shift + Left Click** | Heavy Attack                      |
| `Space`                       | Dodge Roll (i-frames during roll) |
| `L` or **Right Click (hold)** | Block / Guard                     |
| `R`                           | Use Flask                         |
| `Q`                           | Switch Flask type                 |
| `U`                           | Cast Spell / Incantation          |
| `E`                           | Interact (Grace, NPC, Bloodstain) |
| `Tab`                         | Inventory                         |
| `Escape`                      | Pause                             |
| `Enter`                       | Confirm                           |

---

## Features

### World

- **3 overworld areas** — Limgrave (open grasslands), Stormgate (fortified gatehouse), Stormveil Castle (legacy dungeon)
- **1 underground dungeon** — Fringefolk Catacombs, accessible via a hidden entrance in southern Limgrave
- Procedurally rendered tile-based maps with terrain variation (grass, stone, water, ruins, dungeon floors)
- Area transitions with fade effects
- **Sites of Grace** — rest to restore HP/FP/Stamina and flasks, respawning enemies

### Combat

- **Light & Heavy attacks** with stamina cost, hitbox timing, and wind-up/recovery frames
- **Dodge roll** with true i-frames (invincibility window matches the animation)
- **Guard/Block** reduces damage and costs stamina
- **Poise system** — absorb hits without staggering until poise breaks
- **Critical hits** with visual flash and bonus damage
- **Projectile spells** with tile and entity collision
- Hitstop (brief freeze) on impactful hits
- Camera shake on heavy blows
- Floating damage numbers

### Enemies

- **6 enemy types** — Soldier, Archer, Knight, Wolf, Troll, Gargoyle
- Each with unique stats, aggro ranges, and patrol/chase/attack AI
- Enemies respawn when resting at a Grace

### Bosses

- **Margit, the Fell Omen** — multi-phase fight with staff throws, hammer slam, and phase 2 wings
- **Godrick the Grafted** — fire breath, multi-arm slams, grafted dragon arm in phase 2
- **Erdtree Burial Watchdog** — stone quadruped dungeon guardian with orb laser eye in phase 2
- Boss intro sequence with name display (full title + subtitle)
- Fog wall triggers boss music

### Music & Sound

- **Procedural BGM** — three looping tracks generated with the Web Audio API
  - _Explore_ — slow, melancholic D-minor ambience (60 BPM)
  - _Boss_ — intense, dissonant, 96 BPM with percussion
  - _Dungeon_ — dark, atmospheric drone at 50 BPM
- BGM transitions: explore → boss on fog wall enter, boss → explore after kill (3-second fade)
- 20+ procedural sound effects (sword swing, hit impact, dodge, block, hurt, death, grace, level up, …)

### Characters & Progression

- **7 starting classes** — Vagabond, Warrior, Hero, Astrologer, Prophet, Samurai, Wretch
- Level up system spending Runes on 8 stats (Vigor, Mind, Endurance, Strength, Dexterity, Intelligence, Faith, Arcane)
- Bloodstain mechanic — runes dropped at death location, recover by touching your bloodstain
- Equipment system: weapon, shield, head, chest, arms, legs, talisman slots
- Flask of Crimson Tears (HP) and Flask of Cerulean Tears (FP)

### Merchants & NPCs

- **Merchant Kalé** in Limgrave — fully working shop with item browser and rune transactions
- **Melina** — story dialogue NPC at the starting grace
- **Knight Bernahl** — NPC in Stormveil Castle

### UI

- Elden Ring-style HUD: HP/FP/Stamina bars, flask counter, rune display
- Boss HP bar with name
- Grace menu, Inventory, Level Up, Pause, Controls screens
- Area notification banners (name + subtitle) on entering new zones
- "YOU DIED" screen with rune loss message

---

## Tech Stack

- **Vanilla JavaScript (ES6 classes)** — no frameworks
- **HTML5 Canvas 2D** — all rendering
- **Web Audio API** — all sound (procedural synthesis, no audio files)
- **localStorage** — save / load game state

---

## Project Structure

```
js/
  config.js     — Constants, colors, class definitions
  utils.js      — Math helpers, drawing utilities
  input.js      — Keyboard + mouse input manager
  audio.js      — Sound effects + BGM system
  camera.js     — Scrolling camera with shake
  particles.js  — Particle system
  items.js      — All item definitions
  tilemap.js    — Tile rendering + collision
  map.js        — World area definitions (Limgrave, Stormgate, Stormveil, Catacombs)
  entity.js     — Base entity class
  combat.js     — Hitbox processing, projectiles
  player.js     — Player controller, attacks, stats
  enemy.js      — Enemy AI and types
  boss.js       — Boss classes (Margit, Godrick, Watchdog)
  inventory.js  — Inventory management
  ui.js         — HUD rendering
  menu.js       — All menu screens (main menu, grace, level up, shop, …)
  game.js       — Main game loop and state machine
```

---

## Disclaimer

_Not Elden Ring_ is a non-commercial fan tribute created for educational and personal purposes.  
**Not affiliated with or endorsed by FromSoftware, Inc. or Bandai Namco Entertainment.**  
All original game concepts, names, and IP belong to their respective owners.  
No assets from the original game are used — all graphics and audio are procedurally generated.
