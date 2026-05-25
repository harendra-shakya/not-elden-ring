window.ER = window.ER || {};

// Helper: create a 2D grid filled with a default tile
function makeGrid(w, h, fill=0) {
  return Array.from({length:h}, () => new Array(w).fill(fill));
}

// Helper: fill a rect in a grid
function fillRect(grid, x, y, w, h, tile) {
  for (let ty=y; ty<y+h; ty++)
    for (let tx=x; tx<x+w; tx++)
      if (grid[ty] && grid[ty][tx] !== undefined) grid[ty][tx] = tile;
}

// Helper: draw a border of walls around the whole grid
function borderWalls(grid, w, h) {
  for (let x=0; x<w; x++) { grid[0][x]=3; grid[h-1][x]=3; }
  for (let y=0; y<h; y++) { grid[y][0]=3; grid[y][w-1]=3; }
}

// Helper: pseudo-random noise for natural terrain
function noiseVal(x, y, seed=0) {
  let n = ((x * 374761393) ^ (y * 668265263) ^ seed) | 0;
  n = ((n ^ (n >>> 13)) * 1274126177) | 0;
  return (n & 0x7fffffff) / 0x7fffffff;
}

const T = {G:0, D:1, S:2, W:3, R:4, WA:5, DU:6, AB:7, GR:8, FG:9, BR:10, CL:11};

// ==================== AREA 1: LIMGRAVE ====================
function buildLimgrave() {
  const W=60, H=50;
  const tiles = makeGrid(W, H, T.G); // Start with grass

  // Natural terrain variation: dirt paths and stone outcroppings
  for (let y=0; y<H; y++) for (let x=0; x<W; x++) {
    const n = noiseVal(x, y, 1);
    const n2 = noiseVal(x, y, 42);
    if (n > 0.82) tiles[y][x] = T.S;        // Stone patches
    else if (n2 > 0.88) tiles[y][x] = T.D;  // Dirt patches
  }

  // Main dirt road from start (5,5) going east
  for (let x=5; x<55; x++) { tiles[24][x]=T.D; tiles[25][x]=T.D; tiles[26][x]=T.D; }
  // North road
  for (let y=5; y<25; y++) { tiles[y][10]=T.D; tiles[y][11]=T.D; }
  for (let y=5; y<20; y++) { tiles[y][35]=T.D; tiles[y][36]=T.D; }

  // Lake in center-right
  fillRect(tiles, 38, 28, 10, 8, T.WA);
  // Shore (soft edge)
  for (let x=37; x<=48; x++) for (let y=27; y<=36; y++) {
    const dx = Math.min(x-37, 48-x, y-27, 36-y);
    if (dx === 0) tiles[y][x] = T.D;
  }

  // Ruins cluster in northwest
  fillRect(tiles, 8, 5, 12, 10, T.D);
  // Ruin walls
  fillRect(tiles, 8, 5, 12, 1, T.R);
  fillRect(tiles, 8, 14, 12, 1, T.R);
  fillRect(tiles, 8, 5, 1, 10, T.R);
  fillRect(tiles, 19, 5, 1, 10, T.R);
  // Interior broken walls
  fillRect(tiles, 10, 8, 5, 1, T.R);
  fillRect(tiles, 16, 10, 1, 4, T.R);
  tiles[8][13] = T.G; tiles[14][8] = T.G; // Broken sections

  // Second ruins in southeast
  fillRect(tiles, 40, 35, 8, 8, T.D);
  fillRect(tiles, 40, 35, 8, 1, T.R);
  fillRect(tiles, 40, 42, 8, 1, T.R);
  fillRect(tiles, 40, 35, 1, 8, T.R);
  fillRect(tiles, 47, 35, 1, 8, T.R);
  tiles[35][43] = T.G; tiles[38][40] = T.G; tiles[42][47] = T.G;

  // Stormhill with grace site
  fillRect(tiles, 32, 5, 8, 6, T.S);
  tiles[7][36] = T.GR; // Grace tile: "Stormhill Shack"

  // Starting grace tile
  tiles[5][5] = T.GR; // Grace tile: "First Step"

  // Cliff edge on north border
  for (let x=0; x<W; x++) { tiles[0][x]=T.CL; tiles[1][x]=T.CL; }

  // Border walls (south and sides, not east - that's transition)
  for (let y=0; y<H; y++) { tiles[y][0]=T.W; }
  for (let x=0; x<W; x++) { tiles[H-1][x]=T.W; }

  // Right edge is open (transition to stormgate at x=59, y=23-27)
  // Make the area around the transition clear
  for (let y=22; y<=28; y++) { tiles[y][57]=T.D; tiles[y][58]=T.D; }

  // Dungeon entrance (south, x=9-14)
  for (let x=9; x<=14; x++) { tiles[H-1][x]=T.DU; }
  for (let y=43; y<H-1; y++) for (let x=9; x<=14; x++) tiles[y][x] = T.DU;
  // Stone archway markers at dungeon entrance
  tiles[43][9]=T.S; tiles[43][14]=T.S;
  // A short path north leading to the entrance
  for (let y=40; y<43; y++) { tiles[y][10]=T.D; tiles[y][11]=T.D; tiles[y][12]=T.D; tiles[y][13]=T.D; }

  return {
    id: 'limgrave', name: 'Limgrave',
    subtitle: 'A vast land of grace',
    width: W, height: H, tiles,
    bgm: 'explore',
    ambientColor: 'rgba(20,30,10,0.15)',
    graces: [
      { id: 'first_step', name: 'First Step', x: 5*48+12, y: 5*48+12 },
      { id: 'stormhill_shack', name: 'Stormhill Shack', x: 36*48+12, y: 7*48+12 },
    ],
    enemySpawns: [
      { type: 'soldier',  x: 14*48, y: 22*48, id:'sg1', level:1, runes:50 },
      { type: 'soldier',  x: 18*48, y: 26*48, id:'sg2', level:1, runes:50 },
      { type: 'soldier',  x: 22*48, y: 24*48, id:'sg3', level:2, runes:75 },
      { type: 'soldier',  x: 28*48, y: 22*48, id:'sg4', level:2, runes:75 },
      { type: 'soldier',  x: 12*48, y: 15*48, id:'sg5', level:1, runes:50 },
      { type: 'wolf',     x: 32*48, y: 30*48, id:'wf1', level:2, runes:120 },
      { type: 'wolf',     x: 35*48, y: 33*48, id:'wf2', level:2, runes:120 },
      { type: 'wolf',     x: 29*48, y: 35*48, id:'wf3', level:2, runes:120 },
      { type: 'knight',   x: 42*48, y: 38*48, id:'kn1', level:4, runes:300 },
      { type: 'troll',    x: 48*48, y: 40*48, id:'tr1', level:5, runes:800 },
    ],
    bossSpawn: { type: 'margit', x: 36*48, y: 7*48+100, id: 'margit' },
    fogWalls: [{ x: 33*48, y: 6*48, w: 2*48, h: 48, bossId: 'margit' }],
    transitions: [
      { x: 58*48, y: 22*48, w: 48, h: 6*48, targetArea: 'stormgate', targetX: 3*48, targetY: 14*48 },
      { x: 9*48, y: 46*48, w: 6*48, h: 3*48, targetArea: 'catacombs', targetX: 13*48, targetY: 2*48 }
    ],
    npcs: [
      { type: 'melina', x: 6*48, y: 5*48, dialogue: [
        'I offer you an accord.',
        'Let me be your maiden, and in turn...',
        'I will take you to the Erdtree.',
        'Give me your hand. And let us go together.',
      ]},
      { type: 'merchant', x: 15*48, y: 23*48,
        dialogue: [
          "Ah, a customer! Welcome, welcome.",
          "Fine wares for a fine Tarnished.",
          "Choose what you need.",
        ],
        shopItems: ['crimson_flask','cerulean_flask','rowa_raisin','short_sword','heater_shield','riveted_wooden_shield'],
        prices: {
          crimson_flask: 300,
          cerulean_flask: 300,
          rowa_raisin: 150,
          short_sword: 800,
          heater_shield: 1200,
          riveted_wooden_shield: 600,
        }
      }
    ],
    playerStart: { x: 5*48+8, y: 5*48+8, grace: 'first_step' }
  };
}

// ==================== AREA 2: STORMGATE ====================
function buildStormgate() {
  const W=35, H=30;
  const tiles = makeGrid(W, H, T.S);

  // Gatehouse structure
  fillRect(tiles, 0, 0, W, H, T.D); // Base dirt
  // Main path
  fillRect(tiles, 0, 12, W, 6, T.S); // Stone road
  // Walls of the gatehouse
  fillRect(tiles, 10, 0, 1, 12, T.W);
  fillRect(tiles, 10, 18, 1, 12, T.W);
  fillRect(tiles, 24, 0, 1, 12, T.W);
  fillRect(tiles, 24, 18, 1, 12, T.W);
  // Battlements
  fillRect(tiles, 10, 4, 14, 2, T.W);
  // Gate archway area
  fillRect(tiles, 10, 11, 15, 8, T.D);
  fillRect(tiles, 15, 12, 5, 6, T.S); // Gate floor
  // Towers
  fillRect(tiles, 6, 0, 6, 6, T.W);
  fillRect(tiles, 6, 24, 6, 6, T.W);
  fillRect(tiles, 23, 0, 6, 6, T.W);
  fillRect(tiles, 23, 24, 6, 6, T.W);
  // Tower interiors
  fillRect(tiles, 7, 1, 4, 4, T.DU);
  fillRect(tiles, 7, 25, 4, 4, T.DU);
  fillRect(tiles, 24, 1, 4, 4, T.DU);
  fillRect(tiles, 24, 25, 4, 4, T.DU);
  // Grace location
  tiles[15][3] = T.GR;

  // Border
  borderWalls(tiles, W, H);
  // Openings for transitions (left and right)
  for (let y=13; y<=17; y++) { tiles[y][0]=T.S; tiles[y][W-1]=T.S; }

  return {
    id: 'stormgate', name: 'Stormgate',
    subtitle: 'Threshold of the storm',
    width: W, height: H, tiles,
    bgm: 'explore',
    ambientColor: 'rgba(10,10,20,0.25)',
    graces: [
      { id: 'stormgate_grace', name: 'Stormgate', x: 3*48+12, y: 15*48+12 }
    ],
    enemySpawns: [
      { type: 'soldier',  x: 16*48, y: 15*48, id:'gsg1', level:3, runes:120 },
      { type: 'knight',   x: 20*48, y: 14*48, id:'gkn1', level:4, runes:300 },
      { type: 'knight',   x: 22*48, y: 16*48, id:'gkn2', level:4, runes:300 },
      { type: 'soldier',  x: 8*48,  y: 13*48, id:'gsg2', level:3, runes:120 },
      { type: 'archer',   x: 7*48,  y: 2*48,  id:'gar1', level:3, runes:180 },
      { type: 'archer',   x: 24*48, y: 2*48,  id:'gar2', level:3, runes:180 },
    ],
    bossSpawn: null,
    fogWalls: [],
    transitions: [
      { x: 0, y: 13*48, w: 48, h: 6*48, targetArea: 'limgrave', targetX: 55*48, targetY: 22*48 },
      { x: (W-1)*48, y: 13*48, w: 48, h: 6*48, targetArea: 'stormveil', targetX: 2*48, targetY: 19*48 }
    ],
    npcs: [],
    playerStart: { x: 3*48+8, y: 14*48+8, grace: 'stormgate_grace' }
  };
}

// ==================== AREA 3: STORMVEIL CASTLE ====================
function buildStormveil() {
  const W=65, H=45;
  const tiles = makeGrid(W, H, T.DU); // All dungeon floor

  // Outer walls
  fillRect(tiles, 0, 0, W, 2, T.W);
  fillRect(tiles, 0, H-2, W, 2, T.W);
  fillRect(tiles, 0, 0, 2, H, T.W);
  fillRect(tiles, W-2, 0, 2, H, T.W);

  // Entrance hall (left side)
  fillRect(tiles, 2, 18, 18, 9, T.DU);
  // Entrance walls
  fillRect(tiles, 8, 16, 12, 2, T.W);
  fillRect(tiles, 8, 27, 12, 2, T.W);
  fillRect(tiles, 8, 16, 2, 13, T.W);
  fillRect(tiles, 18, 16, 2, 13, T.W);

  // Courtyard
  fillRect(tiles, 20, 10, 20, 25, T.S);
  // Rubble in courtyard
  fillRect(tiles, 22, 12, 4, 4, T.R);
  fillRect(tiles, 30, 28, 5, 4, T.R);
  fillRect(tiles, 26, 20, 3, 3, T.R);

  // North wing
  fillRect(tiles, 20, 2, 20, 10, T.DU);
  fillRect(tiles, 22, 2, 1, 10, T.W);
  fillRect(tiles, 38, 2, 1, 10, T.W);
  // Cells
  for (let i=0; i<3; i++) {
    fillRect(tiles, 24+i*5, 3, 4, 6, T.DU);
    fillRect(tiles, 24+i*5, 3, 4, 1, T.W);
    fillRect(tiles, 24+i*5, 3, 1, 6, T.W);
  }

  // Bridge section
  fillRect(tiles, 40, 15, 15, 5, T.W); // Walls
  fillRect(tiles, 40, 17, 15, 1, T.BR); // Bridge planks
  fillRect(tiles, 40, 18, 15, 1, T.BR);

  // Boss arena (right side)
  fillRect(tiles, 48, 10, 14, 22, T.S); // Stone arena floor
  fillRect(tiles, 48, 10, 14, 2, T.W);  // North wall
  fillRect(tiles, 48, 30, 14, 2, T.W);  // South wall
  fillRect(tiles, 60, 10, 2, 22, T.W);  // East wall
  // Arena detail: pillars
  tiles[12][50]=T.W; tiles[12][59]=T.W;
  tiles[29][50]=T.W; tiles[29][59]=T.W;
  tiles[20][50]=T.W; tiles[20][59]=T.W;

  // Grace tile
  tiles[22][3] = T.GR;

  // Fog wall before boss arena
  fillRect(tiles, 47, 17, 1, 7, T.FG);

  // Opening for transition (left side)
  for (let y=19; y<=24; y++) tiles[y][2]=T.DU;

  return {
    id: 'stormveil', name: 'Stormveil Castle',
    subtitle: 'Legacy Dungeon — Site of Grace within',
    width: W, height: H, tiles,
    bgm: 'dungeon',
    ambientColor: 'rgba(10,5,15,0.4)',
    graces: [
      { id: 'stormveil_entrance', name: 'Stormveil - Entrance', x: 3*48+12, y: 22*48+12 }
    ],
    enemySpawns: [
      { type: 'soldier',  x: 10*48, y: 22*48, id:'sv1', level:5, runes:200 },
      { type: 'soldier',  x: 14*48, y: 20*48, id:'sv2', level:5, runes:200 },
      { type: 'soldier',  x: 14*48, y: 24*48, id:'sv3', level:5, runes:200 },
      { type: 'knight',   x: 22*48, y: 16*48, id:'svk1', level:6, runes:450 },
      { type: 'knight',   x: 28*48, y: 20*48, id:'svk2', level:6, runes:450 },
      { type: 'knight',   x: 32*48, y: 26*48, id:'svk3', level:7, runes:500 },
      { type: 'gargoyle', x: 25*48, y: 3*48,  id:'svg1', level:7, runes:600 },
      { type: 'gargoyle', x: 34*48, y: 3*48,  id:'svg2', level:7, runes:600 },
      { type: 'troll',    x: 40*48, y: 18*48, id:'svt1', level:8, runes:1200 },
    ],
    bossSpawn: { type: 'godrick', x: 54*48, y: 19*48, id: 'godrick' },
    fogWalls: [{ x: 47*48, y: 17*48, w: 48, h: 7*48, bossId: 'godrick' }],
    transitions: [
      { x: 2*48, y: 19*48, w: 48, h: 6*48, targetArea: 'stormgate', targetX: (35-2)*48, targetY: 13*48 }
    ],
    npcs: [
      { type: 'knight_bernahl', x: 6*48, y: 22*48, dialogue: [
        'So you seek to brave the castle as well.',
        'Very well. Show them the strength of the Tarnished.',
        'Move carefully. Soldiers lurk around every corner.',
      ]}
    ],
    playerStart: { x: 3*48+8, y: 22*48+8, grace: 'stormveil_entrance' }
  };
}

// ==================== AREA 4: FRINGEFOLK CATACOMBS ====================
function buildCatacombs() {
  const W=30, H=40;
  const tiles = makeGrid(W, H, T.W); // All walls

  function carve(x, y, w, h) { fillRect(tiles, x, y, w, h, T.DU); }

  // Entry shaft (open top for Limgrave transition)
  carve(13, 0, 4, 4);
  // Entry hall
  carve(9, 2, 12, 7);
  // Grace
  tiles[3][14] = T.GR;

  // East wing (separate chamber off entry hall)
  carve(18, 0, 8, 9);

  // West corridor (narrow, heading south — guards block this passage)
  carve(7, 9, 4, 8);
  // Left sub-chamber
  carve(2, 13, 7, 7);

  // East corridor (heading south)
  carve(20, 9, 4, 9);

  // Mid junction chamber (both corridors converge)
  carve(8, 17, 14, 6);
  // Small alcove rooms (enemy ambush spots)
  carve(3, 18, 6, 4);
  carve(21, 17, 6, 5);

  // Final narrow corridor (the gauntlet before the boss)
  carve(12, 23, 4, 9);

  // Pre-boss antechamber
  carve(7, 32, 16, 3);
  // Fog wall row
  for (let x = 7; x < 23; x++) tiles[32][x] = T.FG;

  // Boss arena
  carve(4, 33, 22, 6);
  // Pillars in boss arena
  tiles[35][6]  = T.W; tiles[35][11] = T.W;
  tiles[35][18] = T.W; tiles[35][23] = T.W;

  // Ensure border walls
  for (let x = 0; x < W; x++) { tiles[0][x] = T.W; tiles[H-1][x] = T.W; }
  for (let y = 0; y < H; y++) { tiles[y][0] = T.W; tiles[y][W-1] = T.W; }
  // Keep entry shaft open at top
  for (let x = 13; x <= 16; x++) tiles[0][x] = T.DU;

  return {
    id: 'catacombs', name: 'Fringefolk Catacombs',
    subtitle: 'Ancient burial grounds',
    width: W, height: H, tiles,
    bgm: 'dungeon',
    ambientColor: 'rgba(5,5,15,0.65)',
    graces: [
      { id: 'catacombs_entrance', name: 'Catacombs — Entrance', x: 14*48+12, y: 3*48+12 }
    ],
    enemySpawns: [
      // East wing — 3 guards
      { type:'soldier', x:19*48, y:2*48,  id:'csg1',  level:3, runes:150 },
      { type:'soldier', x:22*48, y:5*48,  id:'csg2',  level:3, runes:150 },
      { type:'knight',  x:20*48, y:7*48,  id:'ckn1',  level:4, runes:300 },
      // West corridor — 4 soldiers blocking the narrow passage
      { type:'soldier', x:7*48,  y:10*48, id:'csg3',  level:3, runes:150 },
      { type:'soldier', x:8*48,  y:12*48, id:'csg4',  level:3, runes:150 },
      { type:'soldier', x:7*48,  y:14*48, id:'csg5',  level:3, runes:150 },
      { type:'soldier', x:9*48,  y:11*48, id:'csg6',  level:3, runes:150 },
      // Left sub-chamber — ambush
      { type:'soldier', x:3*48,  y:14*48, id:'csg7',  level:3, runes:150 },
      { type:'soldier', x:5*48,  y:16*48, id:'csg8',  level:3, runes:150 },
      // East corridor — 3 guards + knight
      { type:'soldier', x:21*48, y:10*48, id:'csg9',  level:3, runes:150 },
      { type:'soldier', x:20*48, y:13*48, id:'csg10', level:3, runes:150 },
      { type:'knight',  x:21*48, y:15*48, id:'ckn2',  level:4, runes:300 },
      // Right alcove — ambush
      { type:'soldier', x:22*48, y:18*48, id:'csg11', level:4, runes:200 },
      { type:'soldier', x:24*48, y:19*48, id:'csg12', level:4, runes:200 },
      // Mid junction — knights guarding the convergence point
      { type:'knight',  x:10*48, y:19*48, id:'ckn3',  level:5, runes:400 },
      { type:'knight',  x:16*48, y:20*48, id:'ckn4',  level:5, runes:400 },
      { type:'soldier', x:13*48, y:18*48, id:'csg13', level:4, runes:200 },
      // Final corridor — 4 soldiers in a gauntlet
      { type:'soldier', x:13*48, y:24*48, id:'csg14', level:5, runes:250 },
      { type:'soldier', x:12*48, y:26*48, id:'csg15', level:5, runes:250 },
      { type:'soldier', x:13*48, y:28*48, id:'csg16', level:5, runes:250 },
      { type:'soldier', x:12*48, y:30*48, id:'csg17', level:5, runes:250 },
      // Pre-boss hall — 2 knights and a soldier
      { type:'knight',  x: 9*48, y:33*48, id:'ckn5',  level:6, runes:450 },
      { type:'soldier', x:14*48, y:33*48, id:'csg18', level:5, runes:250 },
      { type:'knight',  x:19*48, y:33*48, id:'ckn6',  level:6, runes:450 },
    ],
    bossSpawn: { type:'watchdog', x:14*48, y:36*48, id:'watchdog_cat' },
    fogWalls:  [{ x:7*48, y:32*48-6, w:16*48, h:54, bossId:'watchdog_cat' }],
    transitions: [
      { x:13*48, y:0, w:4*48, h:48, targetArea:'limgrave', targetX:11*48, targetY:45*48 }
    ],
    npcs: [],
    playerStart: { x: 14*48+4, y: 3*48+8, grace: 'catacombs_entrance' }
  };
}

ER.mapData = {
  areas: {
    limgrave:   buildLimgrave(),
    stormgate:  buildStormgate(),
    stormveil:  buildStormveil(),
    catacombs:  buildCatacombs(),
  },
  getArea(id) { return this.areas[id] || this.areas.limgrave; }
};
