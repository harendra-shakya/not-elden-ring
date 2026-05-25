window.ER = window.ER || {};
window.ER.config = {
  CANVAS_WIDTH: 1280,
  CANVAS_HEIGHT: 720,
  TILE_SIZE: 48,

  PLAYER: {
    WIDTH: 28, HEIGHT: 28,
    SPEED: 185,
    ROLL_SPEED: 390,
    ROLL_DURATION: 0.32,
    ROLL_INVINCIBLE_START: 0.04,
    ROLL_INVINCIBLE_END: 0.26,
    BASE_HP: 300, BASE_FP: 50, BASE_STAMINA: 100,
    HP_PER_VIGOR: 20, FP_PER_MIND: 15, STAMINA_PER_ENDURANCE: 5,
    STAMINA_REGEN: 50,
    STAMINA_REGEN_DELAY: 0.9,
    LIGHT_ATK_STAM: 18, HEAVY_ATK_STAM: 30,
    ROLL_STAM: 15, BLOCK_STAM_PER_HIT: 20,
    BASE_POISE: 30,
    FLASK_CRIMSON_HEAL: 0.45,
    FLASK_CERULEAN_RESTORE: 0.45,
    BASE_CRIMSON_FLASKS: 4,
    BASE_CERULEAN_FLASKS: 0,
    EQUIP_LOAD_BASE: 45,
    POISE: 30,
  },

  RUNES: {
    LEVEL_BASE_COST: 673,
    LEVEL_COST_SCALE: 1.12,
  },

  COMBAT: {
    HITSTOP_FRAMES: 3,
    STAGGER_DURATION: 0.5,
    POISE_REGEN_DELAY: 3.0,
    POISE_REGEN_RATE: 10,
    CRITICAL_MULTIPLIER: 1.8,
    PARRY_WINDOW: 0.15,
    RIPOSTE_WINDOW: 1.5,
    COMBO_WINDOW: 0.6,
  },

  CLASSES: {
    vagabond: { name:'Vagabond', level:9, hp:455, fp:95, stats:{vig:15,mnd:10,end:11,str:14,dex:13,int:9,fai:9,arc:7}, startWeapon:'longsword', startShield:'heater_shield', desc:'A tarnished ex-knight, well-versed in close-quarters combat.' },
    warrior:  { name:'Warrior',  level:8, hp:414, fp:110, stats:{vig:11,mnd:12,end:11,str:10,dex:16,int:10,fai:8,arc:9}, startWeapon:'scimitar', startShield:'riveted_wooden_shield', desc:'A nomad warrior who fights with a curved sword.' },
    hero:     { name:'Hero',     level:7, hp:434, fp:80, stats:{vig:14,mnd:9,end:12,str:16,dex:9,int:7,fai:8,arc:11}, startWeapon:'battle_axe', startShield:null, desc:'A stalwart hero, at home with mighty strength.' },
    astrologer:{ name:'Astrologer', level:6, hp:354, fp:165, stats:{vig:9,mnd:15,end:9,str:8,dex:12,int:16,fai:7,arc:9}, startWeapon:'short_sword', startShield:null, startSpell:'glintstone_pebble', desc:'A scholar who reads fate in the stars.' },
    prophet:  { name:'Prophet',  level:7, hp:374, fp:155, stats:{vig:10,mnd:14,end:8,str:11,dex:10,int:7,fai:16,arc:10}, startWeapon:'short_spear', startShield:null, startIncantation:'heal', desc:'A seer ostracised for inauspicious prophecies.' },
    samurai:  { name:'Samurai',  level:9, hp:414, fp:100, stats:{vig:12,mnd:11,end:13,str:12,dex:15,int:9,fai:8,arc:8}, startWeapon:'uchigatana', startShield:null, desc:'A capable fighter from the distant Land of Reeds.' },
    wretch:   { name:'Wretch',   level:1, hp:334, fp:95, stats:{vig:10,mnd:10,end:10,str:10,dex:10,int:10,fai:10,arc:10}, startWeapon:'club', startShield:null, desc:'A poor, purposeless sod, naked as the day they were born.' },
  },

  COLORS: {
    GOLD: '#c8a96e', DARK_GOLD: '#9b7a20', PALE_GOLD: '#e8d4a0',
    HP_FILL: '#aa1100', HP_BG: '#1a0400', HP_BRIGHT: '#ff3300',
    FP_FILL: '#1155aa', FP_BG: '#030c20', FP_BRIGHT: '#3399ff',
    STAM_FILL: '#8a7500', STAM_BG: '#151100', STAM_BRIGHT: '#ddcc00',
    GRACE_GLOW: '#f5e060', GRACE_INNER: '#fff8c0',
    UI_BG: 'rgba(0,0,0,0.82)', UI_BORDER: '#3a3020',
    TEXT_PRIMARY: '#e0d4b8', TEXT_SECONDARY: '#9a8a70', TEXT_GOLD: '#c8a96e',
    TEXT_DAMAGE: '#ff8844', TEXT_CRITICAL: '#ffdd00', TEXT_RUNE: '#60d8f0',
    PLAYER_BODY: '#7080a0', PLAYER_OUTLINE: '#b0c4de', PLAYER_WEAPON: '#c0c8d0',
    RUNE_COLOR: '#60c8e0',
    DEATH_COLOR: '#8b0000',
    BOSS_BAR_BG: '#180000', BOSS_BAR_FILL: '#880000', BOSS_BAR_BORDER: '#550000',
    ENV: {
      GRASS_1: '#243318', GRASS_2: '#1e2e14', GRASS_3: '#2a3a1c',
      DIRT: '#3a2a18', DIRT_2: '#2e2014',
      STONE: '#282830', STONE_2: '#22222a',
      WALL: '#181820', WALL_2: '#101018',
      RUINS: '#28241e', RUINS_2: '#221e18',
      WATER: '#0a1a2a', WATER_2: '#08152a',
      DUNGEON: '#1e1e28', DUNGEON_2: '#18181e',
      GRACE_TILE: '#1e1e10',
      FOG: 'rgba(80,40,80,0.6)',
    }
  },

  TIMINGS: {
    DEATH_SCREEN: 3.2,
    YOU_DIED_FADE_IN: 0.8,
    GRACE_REST_FADE: 1.2,
    AREA_TRANSITION: 0.7,
    BOSS_INTRO: 3.0,
    DAMAGE_NUMBER: 1.4,
    FLOATINGTEXT: 2.0,
  }
};
