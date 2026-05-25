window.ER = window.ER || {};

ER.items = {
  weapons: {
    longsword: {
      id:'longsword', name:'Longsword', type:'weapon',
      weight:4.5, damage:110, damageType:'standard',
      scaling:{str:'D', dex:'D', int:'-', fai:'-', arc:'-'},
      requirements:{str:10, dex:10},
      attackSpeed:1.0, range:52, stamCost:18, heavyStamCost:30,
      moveset:'straight_sword',
      desc:'A dependable straight sword with a slightly longer blade.',
      color:'#c0c8d0', width:44, height:8,
    },
    scimitar: {
      id:'scimitar', name:'Scimitar', type:'weapon',
      weight:3.0, damage:95, damageType:'slash',
      scaling:{str:'E', dex:'D', int:'-', fai:'-', arc:'-'},
      requirements:{str:7, dex:13},
      attackSpeed:1.3, range:45, stamCost:14, heavyStamCost:24,
      moveset:'curved_sword',
      desc:'A lightweight curved sword for rapid cuts.',
      color:'#d0c870', width:40, height:6,
    },
    battle_axe: {
      id:'battle_axe', name:'Battle Axe', type:'weapon',
      weight:5.5, damage:125, damageType:'strike',
      scaling:{str:'C', dex:'E', int:'-', fai:'-', arc:'-'},
      requirements:{str:14, dex:8},
      attackSpeed:0.85, range:48, stamCost:22, heavyStamCost:36,
      moveset:'axe',
      desc:'A sturdy axe used by warriors and soldiers.',
      color:'#a0a8c0', width:36, height:12,
    },
    short_sword: {
      id:'short_sword', name:'Short Sword', type:'weapon',
      weight:2.5, damage:85, damageType:'standard',
      scaling:{str:'D', dex:'D', int:'-', fai:'-', arc:'-'},
      requirements:{str:8, dex:10},
      attackSpeed:1.2, range:38, stamCost:14, heavyStamCost:22,
      moveset:'straight_sword',
      desc:'A short sword, ideal for tight spaces.',
      color:'#b0b8c0', width:32, height:6,
    },
    short_spear: {
      id:'short_spear', name:'Short Spear', type:'weapon',
      weight:3.5, damage:105, damageType:'pierce',
      scaling:{str:'E', dex:'D', int:'-', fai:'-', arc:'-'},
      requirements:{str:8, dex:12},
      attackSpeed:1.1, range:65, stamCost:15, heavyStamCost:26,
      moveset:'spear',
      desc:'A simple spear with impressive reach.',
      color:'#b0c0b0', width:58, height:5,
    },
    uchigatana: {
      id:'uchigatana', name:'Uchigatana', type:'weapon',
      weight:5.0, damage:115, damageType:'slash',
      scaling:{str:'D', dex:'C', int:'-', fai:'-', arc:'-'},
      requirements:{str:11, dex:15},
      attackSpeed:1.15, range:50, stamCost:17, heavyStamCost:28,
      moveset:'katana',
      desc:'A katana of unique craft. Causes blood loss.',
      color:'#e0e8f0', width:48, height:5,
      statusBuild:{type:'bleed', amount:50},
    },
    club: {
      id:'club', name:'Club', type:'weapon',
      weight:3.0, damage:100, damageType:'strike',
      scaling:{str:'C', dex:'E', int:'-', fai:'-', arc:'-'},
      requirements:{str:10, dex:6},
      attackSpeed:0.9, range:40, stamCost:20, heavyStamCost:32,
      moveset:'hammer',
      desc:'A simple but effective blunt weapon.',
      color:'#806050', width:36, height:10,
    },
    greatsword: {
      id:'greatsword', name:'Greatsword', type:'weapon',
      weight:9.0, damage:155, damageType:'standard',
      scaling:{str:'B', dex:'E', int:'-', fai:'-', arc:'-'},
      requirements:{str:31, dex:12},
      attackSpeed:0.7, range:62, stamCost:28, heavyStamCost:46,
      moveset:'greatsword',
      desc:'A colossal sword that requires immense strength.',
      color:'#a8b8c8', width:58, height:10,
    },
    iron_greatsword: {
      id:'iron_greatsword', name:'Iron Greatsword', type:'weapon',
      weight:11.0, damage:165, damageType:'standard',
      scaling:{str:'B', dex:'E', int:'-', fai:'-', arc:'-'},
      requirements:{str:34, dex:8},
      attackSpeed:0.65, range:64, stamCost:30, heavyStamCost:50,
      moveset:'greatsword',
      desc:'A massive iron sword favored by seasoned warriors.',
      color:'#888898', width:60, height:11,
    },
    grafted_dragon: {
      id:'grafted_dragon', name:'Grafted Dragon', type:'weapon',
      weight:14.0, damage:198, damageType:'fire',
      scaling:{str:'B', dex:'E', int:'-', fai:'-', arc:'D'},
      requirements:{str:20, dex:14, arc:16},
      attackSpeed:0.8, range:55, stamCost:25, heavyStamCost:42,
      moveset:'fist',
      desc:"Godrick's own arm. Breathes fire on heavy attack.",
      color:'#c84a00', width:50, height:14,
    },
  },

  armor: {
    vagabond_helm: { id:'vagabond_helm', name:'Vagabond Knight Helm', type:'armor', slot:'head', weight:6.0, defense:7, color:'#606878' },
    vagabond_chest: { id:'vagabond_chest', name:'Vagabond Knight Armor', type:'armor', slot:'chest', weight:12.5, defense:16, color:'#607080' },
    vagabond_gauntlets: { id:'vagabond_gauntlets', name:'Vagabond Knight Gauntlets', type:'armor', slot:'arms', weight:5.0, defense:6, color:'#606878' },
    vagabond_greaves: { id:'vagabond_greaves', name:'Vagabond Knight Greaves', type:'armor', slot:'legs', weight:9.5, defense:11, color:'#607080' },
    warrior_chest: { id:'warrior_chest', name:"Warrior's Leather Armor", type:'armor', slot:'chest', weight:5.5, defense:10, color:'#704030' },
    tattered_robe: { id:'tattered_robe', name:'Tattered Robe', type:'armor', slot:'chest', weight:2.0, defense:5, color:'#504038' },
    astrologer_robe: { id:'astrologer_robe', name:'Astrologer Robe', type:'armor', slot:'chest', weight:3.0, defense:6, pFp:10, color:'#203050' },
    prophet_robe: { id:'prophet_robe', name:"Prophet's Robe", type:'armor', slot:'chest', weight:3.5, defense:6, color:'#403020' },
    samurai_armor: { id:'samurai_armor', name:'Land of Reeds Armor', type:'armor', slot:'chest', weight:10.0, defense:14, color:'#303830' },
  },

  shields: {
    heater_shield: {
      id:'heater_shield', name:'Heater Shield', type:'shield',
      weight:3.0, stability:55, guardBoost:0.65,
      defense:4, color:'#8090a0',
      desc:'A standard steel heater shield with solid stability.',
    },
    riveted_wooden_shield: {
      id:'riveted_wooden_shield', name:'Riveted Wooden Shield', type:'shield',
      weight:4.5, stability:42, guardBoost:0.55,
      defense:3, color:'#704830',
      desc:'A wooden shield reinforced with iron rivets.',
    },
    large_leather_shield: {
      id:'large_leather_shield', name:'Large Leather Shield', type:'shield',
      weight:5.0, stability:48, guardBoost:0.60,
      defense:4, color:'#604828',
    },
  },

  consumables: {
    crimson_flask: {
      id:'crimson_flask', name:"Flask of Crimson Tears", type:'consumable',
      effect:'heal', value:0.45, desc:'Restores HP. Replenishes at Sites of Grace.',
      color:'#cc2200', icon:'♥',
    },
    cerulean_flask: {
      id:'cerulean_flask', name:"Flask of Cerulean Tears", type:'consumable',
      effect:'restoreFP', value:0.45, desc:'Restores FP. Replenishes at Sites of Grace.',
      color:'#1155aa', icon:'✦',
    },
    rowa_raisin: {
      id:'rowa_raisin', name:'Rowa Raisin', type:'consumable',
      effect:'heal', value:0.15, desc:"Restores a small amount of HP.",
      color:'#804020', icon:'●',
    },
  },

  spells: {
    glintstone_pebble: {
      id:'glintstone_pebble', name:'Glintstone Pebble', type:'spell', school:'sorcery',
      fpCost:7, damage:85, damageType:'magic',
      castTime:0.5, projectileSpeed:450, range:600,
      requirements:{int:14},
      color:'#4488ff',
      desc:'Hurls a glintstone pebble as a projectile.',
    },
    carian_slicer: {
      id:'carian_slicer', name:'Carian Slicer', type:'spell', school:'sorcery',
      fpCost:8, damage:125, damageType:'magic',
      castTime:0.3, range:55, isSlash:true,
      requirements:{int:14},
      color:'#88aaff',
      desc:'Creates a magical sword of blue light.',
    },
    heal: {
      id:'heal', name:'Heal', type:'spell', school:'incantation',
      fpCost:24, healAmount:0.30,
      castTime:1.2,
      requirements:{fai:12},
      color:'#ffcc44',
      desc:"Channels the Erdtree's power to restore HP.",
    },
    flame_sling: {
      id:'flame_sling', name:'Flame Sling', type:'spell', school:'incantation',
      fpCost:10, damage:95, damageType:'fire',
      castTime:0.55, projectileSpeed:380, range:500,
      requirements:{fai:10},
      color:'#ff6600',
      desc:'Hurls a ball of fire.',
    },
  },

  talismans: {
    erdtree_favor: {
      id:'erdtree_favor', name:"Erdtree's Favor", type:'talisman',
      bonus:{maxHpPct:0.03, maxStamina:0.065, equipLoad:0.05},
      weight:0.9,
      desc:'Raises max HP, stamina, and equip load.',
      color:'#c8a040',
    },
    green_turtle_talisman: {
      id:'green_turtle_talisman', name:'Green Turtle Talisman', type:'talisman',
      bonus:{staminaRegen:0.20},
      weight:0.7,
      desc:'Raises stamina recovery speed.',
      color:'#408040',
    },
  },

  getItem(id) {
    for (const cat of [this.weapons, this.armor, this.shields, this.consumables, this.spells, this.talismans]) {
      if (cat[id]) return cat[id];
    }
    return null;
  }
};
