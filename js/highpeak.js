/* highpeak.js  (v3.8) – THE CASTLE, stage 4 (after the Necrotery), level 1. Owner's plan:
     Level 1: castle halls, then a specialised WING on the last 4-5 rooms before the end (less than half the level):
              the ROYAL KITCHEN or the ARMORY (random). After the level comes the wing's boss:
              kitchen -> the Royal Chef, armory -> the Captain of the Guard.
     Level 2 (later): many wings, then the King. Not built yet: for now the run ends after the level-1 boss.
   Rooms: castle halls (pillars / banquet / gallery / study layouts, 30% are big 20x13 halls), kitchen rooms (islands,
   ranges, shelves, sacks) and armory rooms (weapon racks, armour stands, dummies, crates, forge + anvil). 18% of
   Castle levels have the Chess Board as one of their rooms (chess.js, owner's rule).
   Enemies are PLACEHOLDERS (the owner is designing the Castle's): guards, Spear / Mace / Brigade Guards, bombers,
   Mechanical Bombers, warlocks; the kitchen uses the Royal Chef's crew. Looks: highpeak_art.js. */

RUN_PLAN.stages.push(['royalCastle']);

const CASTLE_RULES = {
  wingRooms: [4, 5],                         // the wing = this many rooms right before the end (and less than half)
  largeChance: 0.3, largeCols: 20, largeRows: 13, roomCols: 15, roomRows: 10,
  pools: {                                   // PLACEHOLDER enemy mixes (weights)
    hall: { spearGuard: 3, guard: 2, maceGuard: 1.6, brigadeGuard: 1.6, bomber: 1, mechBomber: 1, eliteMechBomber: 0.4, warlock: 0.8 },
    kitchen: { knifeThrower: 3, sousChef: 2, waiter: 2 },
    armory: { spearGuard: 2.4, maceGuard: 2, brigadeGuard: 2, guard: 2, mechBomber: 1.2, eliteMechBomber: 0.5 }
  }
};

STAGE_TYPES.royalCastle = {
  name: 'The Castle', tagline: 'Marble halls, crimson banners, and a King somewhere above.',
  look: { style: 'highpeak', bg: 0xe6dccb, line: 0xcfc2ab, accent: 0x9b1c1c, wall: null, block: null, door: 0x6d4c41, castlePool: CASTLE_RULES.pools.hall },
  enemies: Object.keys(CASTLE_RULES.pools.hall),
  boss: 'royalChef',                          // set for every level by CastleGen.assign: the wing's boss
  themes: ['servingRush'],                    // replaced by the wing's own ending room
  champions: ['spearGuard', 'maceGuard', 'brigadeGuard'],
  steps: ['level'],                           // the boss room is in the level (exits.js)
  difficulty: { hp: 1.4, dmg: 1.3, count: 1.2 }   // PLACEHOLDER: same as the Necrotery
};

Object.assign(SECTION_TYPES, {
  castleKitchen: { name: 'Royal Kitchen', stageStyle: '-', rooms: [0, 0], chance: 0,
    look: { style: 'royalKitchen', bg: 0xe2cfa4, line: 0xc9b98f, accent: 0xc8733a, wall: null, block: null, door: 0x8d6e63, castlePool: CASTLE_RULES.pools.kitchen } },
  castleArmory: { name: 'Armory', stageStyle: '-', rooms: [0, 0], chance: 0,
    look: { style: 'armory', bg: 0x9e968a, line: 0x8a8276, accent: 0x283593, wall: null, block: null, door: 0x4e342e, castlePool: CASTLE_RULES.pools.armory } },
  castleHall: { name: 'Castle', stageStyle: '-', rooms: [0, 0], chance: 0, look: STAGE_TYPES.royalCastle.look }   // (Test Dungeon)
});

Object.assign(THEMED_ROOMS, {
  servingRush: { name: 'Serving Rush', layout: 0, waves: [[['knifeThrower', 2], ['waiter', 1]], [['sousChef', 2], ['knifeThrower', 2]], [['waiter', 2], ['knifeThrower', 2], ['sousChef', 1]]] },
  armoryRaid:  { name: 'The Armory', layout: 0, waves: [[['spearGuard', 2], ['guard', 2]], [['maceGuard', 1], ['brigadeGuard', 2], ['mechBomber', 1]], [['spearGuard', 3], ['eliteMechBomber', 1]]] }
});

// the bosses' arenas get the wing's look
(function () {
  const chef = ENEMY_TYPES.royalChef && ENEMY_TYPES.royalChef.boss;
  if (chef) { const s = chef.setupRoom; chef.setupRoom = (room) => { if (s) s(room); room.section = 'castleKitchen'; }; }
  const cap = ENEMY_TYPES.guardCaptain && ENEMY_TYPES.guardCaptain.boss;
  if (cap) { const s = cap.setupRoom; cap.setupRoom = (room) => { if (s) s(room); room.section = 'castleArmory'; }; }
  // a room's look can bring its own enemy mix (castlePool): the wing rooms fight with the wing's enemies
  const build = EnemyManager.prototype.buildWave;
  EnemyManager.prototype.buildWave = function (level, budget, maxCount) {
    const look = this.scene && this.scene.rooms && this.scene.rooms.look, P = look && look.castlePool;
    if (!P || this.scene.testMode) return build.call(this, level, budget, maxCount);
    const pool = this.pool, saved = {};
    this.pool = Object.keys(P);
    for (const id of this.pool) if (ENEMY_TYPES[id]) { saved[id] = ENEMY_TYPES[id].weight; ENEMY_TYPES[id].weight = P[id]; }
    try { return build.call(this, level, budget, maxCount); }
    finally { this.pool = pool; for (const id in saved) ENEMY_TYPES[id].weight = saved[id]; }
  };
})();

/* ---------------- room layouts ---------------- */
const CastleGen = {
  start(cols, rows) {
    const L = TownGen.lanes(cols, rows), iw = cols - 2, ih = rows - 2, g = TownGen.blank(iw, ih), tiles = {};
    const put = (c, r, k) => {
      if (c < 0 || r < 0 || c >= iw || r >= ih || TownGen.corridor(L, c, r) || g[r][c] !== '.') return false;
      g[r][c] = '#'; tiles[c + ',' + r] = k; return true;
    };
    const putRow = (c, r, keys) => { for (let i = 0; i < keys.length; i++) if (!(c + i < iw && !TownGen.corridor(L, c + i, r) && g[r][c + i] === '.')) return false; keys.forEach((k, i) => put(c + i, r, k)); return true; };
    return { L: L, iw: iw, ih: ih, g: g, tiles: tiles, put: put, putRow: putRow };
  },
  finish(room, cols, rows, S, filler) { TownGen.fillPockets(S.g, S.tiles, S.L, filler); room.cols = cols; room.rows = rows; room.shape = null; room.layoutRows = S.g.map((row) => row.join('')); room.castleTiles = S.tiles; },

  // castle halls
  hall(room, cols, rows, kind) {
    const S = this.start(cols, rows), iw = S.iw, ih = S.ih, mcI = S.L.mcI;
    kind = kind || ['pillars', 'banquet', 'gallery', 'study'][Math.floor(Math.random() * 4)];
    room.castleKind = kind;
    const rowsOut = ih >= 10 ? [1, 3, ih - 4, ih - 2] : [1, ih - 2];
    if (kind === 'pillars' || kind === 'foyer') {
      for (const r of rowsOut) for (let c = 1; c < iw - 1; c += 3) S.put(c, r, 'hp_pillar');
      for (const c of [0, iw - 1]) for (const r of [0, ih - 1]) S.put(c, r, kind === 'foyer' ? 'hp_urn' : 'hp_armor');
      if (kind === 'pillars') for (let c = 2; c < iw - 2; c += 4) if (Math.random() < 0.6) S.put(c, 0, 'hp_armor');
    } else if (kind === 'banquet') {
      for (const r of (ih >= 10 ? [1, 4, ih - 5, ih - 2] : [1, ih - 2])) {
        S.putRow(1, r, ['hp_tab0', 'hp_tab1', 'hp_tab2']);
        S.putRow(mcI + 3, r, ['hp_tab0', 'hp_tab1', 'hp_tab2']);
        if (iw >= 18) S.putRow(iw - 4, r, ['hp_tab0', 'hp_tab1', 'hp_tab2']);
      }
      for (const c of [0, iw - 1]) for (const r of [0, ih - 1]) S.put(c, r, 'hp_urn');
    } else if (kind === 'gallery') {
      for (const r of rowsOut) for (const c of [1, mcI - 3, mcI + 3, iw - 2]) S.put(c, r, 'hp_statue');
      for (const c of [0, iw - 1]) for (let r = 1; r < ih - 1; r += 3) S.put(c, r, 'hp_urn');
      for (let c = 3; c < iw - 3; c += 5) S.put(c, 0, 'hp_armor');
    } else {                                                                           // study: bookcases + a reading table
      for (let c = 0; c < iw; c++) if (Math.random() < 0.8) S.put(c, 0, 'hp_books');
      for (let c = 0; c < iw; c++) if (Math.random() < 0.5) S.put(c, ih - 1, 'hp_books');
      S.putRow(1, ih >= 10 ? 4 : 2, ['hp_tab0', 'hp_tab1', 'hp_tab2']);
      S.putRow(iw - 4, ih >= 10 ? ih - 5 : ih - 3, ['hp_tab0', 'hp_tab1', 'hp_tab2']);
      S.put(mcI - 3, ih - 3, 'hp_statue'); S.put(mcI + 3, 2, 'hp_statue');
    }
    this.finish(room, cols, rows, S, 'hp_urn');
  },

  // royal kitchen rooms
  kitchen(room, cols, rows) {
    const S = this.start(cols, rows), iw = S.iw, ih = S.ih, mcI = S.L.mcI;
    room.castleKind = 'kitchen';
    for (let c = 0; c < iw; c++) if (Math.random() < 0.55) S.put(c, 0, Math.random() < 0.65 ? 'kt_stove' : 'kt_shelf');   // ranges + shelves on the top wall
    const islandRows = ih >= 10 ? [2, 5, ih - 3] : [2, ih - 3];
    for (const r of islandRows) {
      S.putRow(1, r, ['kt_isl0', 'kt_isl1', 'kt_isl2']);
      S.putRow(mcI + 3, r, ['kt_isl0', 'kt_isl1', 'kt_isl2']);
      if (iw >= 18) S.putRow(iw - 4, r, ['kt_isl0', 'kt_isl1', 'kt_isl2']);
    }
    for (const c of [0, iw - 1]) if (Math.random() < 0.7) S.put(c, ih - 1, 'kt_shelf');
    const clutter = ['kt_sacks', 'kt_barrel', 'kt_block', 'kt_sacks'];
    for (let i = 0; i < 3; i++) {
      const c = Math.floor(Math.random() * iw), r = Math.random() < 0.5 ? ih - 1 : 1 + Math.floor(Math.random() * (ih - 2));
      S.put(c, r, clutter[Math.floor(Math.random() * clutter.length)]);
    }
    this.finish(room, cols, rows, S, 'kt_sacks');
  },

  // armory rooms
  armory(room, cols, rows) {
    const S = this.start(cols, rows), iw = S.iw, ih = S.ih, mcI = S.L.mcI;
    room.castleKind = 'armory';
    for (const r of [0, ih - 1]) for (let c = 0; c < iw; c++) if (Math.random() < 0.6) S.put(c, r, Math.random() < 0.5 ? 'ar_rackS' : 'ar_rackP');
    const mid = ih >= 10 ? [2, 4, ih - 5, ih - 3] : [2, ih - 3];
    for (const r of mid) for (let c = 1; c < iw - 1; c += 2) if (Math.random() < 0.45) S.put(c, r, Math.random() < 0.6 ? 'ar_armor' : 'ar_dummy');
    const side = Math.random() < 0.5 ? 1 : mcI + 3;                                    // the smithy corner: forge + anvil
    if (!S.putRow(side, ih >= 10 ? ih - 2 : ih - 2, ['ar_forge', 'ar_anvil'])) S.putRow(side, 1, ['ar_forge', 'ar_anvil']);
    const clutter = ['ar_crate', 'ar_barrel', 'ar_shields', 'ar_crate'];
    for (const [c, r] of [[0, 1], [iw - 1, 1], [0, ih - 2], [iw - 1, ih - 2]]) if (Math.random() < 0.7) S.put(c, r, clutter[Math.floor(Math.random() * clutter.length)]);
    this.finish(room, cols, rows, S, 'ar_crate');
  },

  /* The level: castle halls everywhere, the wing on the rooms right before the end, the matching boss after. */
  assign(map, scene, st) {
    if (!st.look || st.look.style !== 'highpeak') return;
    const R = CASTLE_RULES, wing = Math.random() < 0.5 ? 'kitchen' : 'armory';
    STAGE_TYPES.royalCastle.boss = wing === 'kitchen' ? 'royalChef' : 'guardCaptain';
    if (scene.run) scene.run.castleWing = wing;
    const fights = map.rooms.filter((r) => r.type === 'normal' || r.type === 'exit');
    const want = Math.max(2, Math.min(R.wingRooms[0] + (Math.random() < 0.5 ? 1 : 0), Math.ceil(fights.length / 2) - 1));
    // the path start -> exit; the wing = the last rooms on it (then neighbours of the end if the path is short)
    const key = (r) => r.gx + ',' + r.gy, prev = {}, seen = {}, q = [map.start];
    seen[key(map.start)] = true;
    while (q.length) {
      const r = q.shift();
      for (const dn of DIR_NAMES) {
        if (!r.doors[dn]) continue;
        const n = LevelGenerator.neighbor(map, r, dn);
        if (!n || seen[key(n)]) continue;
        seen[key(n)] = true; prev[key(n)] = r; q.push(n);
      }
    }
    const wingRooms = [];
    for (let r = map.exit; r && r !== map.start && wingRooms.length < want; r = prev[key(r)]) if (r.type === 'normal' || r.type === 'exit') wingRooms.push(r);
    for (let i = 0; i < wingRooms.length && wingRooms.length < want; i++) {
      for (const dn of DIR_NAMES) {
        if (wingRooms.length >= want || !wingRooms[i].doors[dn]) continue;
        const n = LevelGenerator.neighbor(map, wingRooms[i], dn);
        if (n && n.type === 'normal' && wingRooms.indexOf(n) === -1) wingRooms.push(n);
      }
    }
    for (const r of map.rooms) {
      if (r.type !== 'normal' && r.type !== 'start' && r.type !== 'exit') continue;
      if (wingRooms.indexOf(r) !== -1) {
        r.section = wing === 'kitchen' ? 'castleKitchen' : 'castleArmory';
        const big = wing === 'armory' && r.type !== 'exit' && Math.random() < 0.25;
        if (wing === 'kitchen') this.kitchen(r, R.roomCols, R.roomRows); else this.armory(r, big ? R.largeCols : R.roomCols, big ? R.largeRows : R.roomRows);
        continue;
      }
      const big = r.type !== 'start' && Math.random() < R.largeChance;
      this.hall(r, big ? R.largeCols : R.roomCols, big ? R.largeRows : R.roomRows, r.type === 'start' ? 'foyer' : null);
    }
    if (map.exit) map.exit.theme = wing === 'kitchen' ? 'servingRush' : 'armoryRaid';
    // the Chess Board: a rare Castle room (18% of Castle levels)
    const chance = (typeof CHESS_RULES !== 'undefined' && CHESS_RULES.castleLevelChance) || 0.18;
    if (typeof ChessGen !== 'undefined' && Math.random() < chance) {
      const cand = map.rooms.filter((r) => r.type === 'normal' && !r.section && r.depth >= 1);
      if (cand.length) { const r = cand[Math.floor(Math.random() * cand.length)]; ChessGen.layout(r); r.castleTiles = null; r.castleKind = 'chess'; }
    }
  }
};

/* ---------------- the mixin ---------------- */
const CastleMixin = {
  setupCastle() {
    HPArt.make(this);
    this.castleDecoG = this.add.graphics().setDepth(1);       // banners, windows, sconces, hearths (static per room)
    this.castleTopG = this.add.graphics().setDepth(11);       // chandeliers / lamps / chains (static, thin)
    this.castleFxG = this.add.graphics().setDepth(2);         // flames
    this.castleTopFxG = this.add.graphics().setDepth(11.5);
    this.castleFlames = [];
    if (typeof TEST_SHAPES !== 'undefined' && !TEST_SHAPES.some((s) => s.id === 'castleHall')) {
      const mk = (id, name, fn) => TEST_SHAPES.push({ id: id, name: name, make: fn });
      mk('castleHall', 'Castle hall', (r) => { CastleGen.hall(r, 15, 10, 'pillars'); r.section = 'castleHall'; });
      mk('castleBanquet', 'Castle banquet hall', (r) => { CastleGen.hall(r, 15, 10, 'banquet'); r.section = 'castleHall'; });
      mk('castleGallery', 'Castle gallery (big)', (r) => { CastleGen.hall(r, 20, 13, 'gallery'); r.section = 'castleHall'; });
      mk('castleStudy', 'Castle study', (r) => { CastleGen.hall(r, 15, 10, 'study'); r.section = 'castleHall'; });
      mk('castleKitchen', 'Royal kitchen room', (r) => { CastleGen.kitchen(r, 15, 10); r.section = 'castleKitchen'; });
      mk('castleArmory', 'Armory room', (r) => { CastleGen.armory(r, 15, 10); r.section = 'castleArmory'; });
      mk('castleArmoryBig', 'Armory room (big)', (r) => { CastleGen.armory(r, 20, 13); r.section = 'castleArmory'; });
    }
  },

  castleAssign(map, st) { CastleGen.assign(map, this, st); },

  castleStyle() { const s = this.rooms.look && this.rooms.look.style; return s === 'highpeak' || s === 'royalKitchen' || s === 'armory' ? s : null; },

  // after a room is built: castle walls + obstacles, wall decorations
  castleRoom(room) {
    this.castleDecoG.clear(); this.castleTopG.clear(); this.castleFxG.clear(); this.castleTopFxG.clear();
    this.castleFlames = []; this.castleAnim = null;
    const style = this.castleStyle();
    if (!style) return;
    const T = this.rooms.T, W = this.rooms.W, H = this.rooms.H;
    const wallKey = style === 'royalKitchen' ? 'hpk_wall' : style === 'armory' ? 'hpa_wall' : 'hp_wall';
    const fallback = style === 'royalKitchen' ? ['kt_barrel', 'kt_sacks'] : style === 'armory' ? ['ar_crate', 'ar_barrel'] : ['hp_urn', 'hp_pillar'];
    const list = this.rooms.blocks.getChildren();
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (!b.visible) continue;                                   // (invisible helper blocks, e.g. the Chef's tables)
      if (b.texture.key === 'wall') { b.setTexture(wallKey); b.clearTint(); continue; }
      if (b.texture.key !== 'block') continue;
      const c = Math.round((b.x - T / 2) / T) - 1, r = Math.round((b.y - T / 2) / T) - 1;
      const k = (room.castleTiles && room.castleTiles[c + ',' + r]) || fallback[(c + r) % 2];
      b.setTexture(k); b.clearTint();
    }
    const deco = style === 'royalKitchen' ? HPArt.kitchenDeco : style === 'armory' ? HPArt.armoryDeco : HPArt.hallDeco;
    this.castleFlames = deco(this.castleDecoG, this.castleTopG, W, H, T, room);
    HPArt.doorFrames(this.castleDecoG, W, H, T, room, style);
    // animated bits: dust motes in the window light, steam over the ranges, forge sparks
    const A = this.castleAnim = { shafts: style === 'highpeak' && !room.chess ? HPArt.windowXs(W, T, room) : [], steam: [], sparks: [] };
    for (let i = 0; i < list.length; i++) {
      const k = list[i].texture.key, x = list[i].x, y = list[i].y;
      if (k === 'kt_stove') A.steam.push({ x: x + 12, y: y - 18, seed: (x * 7 + y) % 13 / 13 });
      if (k === 'ar_forge') A.sparks.push({ x: x, y: y - 4, seed: (x * 3 + y) % 11 / 11 });
    }
    if (style === 'royalKitchen') for (const hx of HPArt.hearthXs(W, T, room)) A.steam.push({ x: hx, y: T - 20, seed: 0.3 });
    // the forges glow
    for (let i = 0; i < list.length; i++) if (list[i].texture.key === 'ar_forge') this.castleFlames.push({ x: list[i].x - 4, y: list[i].y, s: 1.5 }, { x: list[i].x + 7, y: list[i].y + 4, s: 1.2 });
  },

  drawCastleFloor(g, W, H, look) {
    const room = this.room;
    if (look.style === 'royalKitchen') HPArt.kitchenFloor(this, g, W, H, room);
    else if (look.style === 'armory') HPArt.armoryFloor(this, g, W, H, room);
    else HPArt.hallFloor(this, g, W, H, room);
  },

  updateCastle(dt) {
    const f = this.castleFlames;
    this.castleFxG.clear(); this.castleTopFxG.clear();
    if (this.castleAnim) HPArt.drawAnim(this.castleFxG, this.castleAnim, this.time.now);
    if (!f || !f.length) return;
    const now = this.time.now, low = [], high = [];
    for (let i = 0; i < f.length; i++) (f[i].top ? high : low).push(f[i]);
    HPArt.drawFlames(this.castleFxG, low, now);
    HPArt.drawFlames(this.castleTopFxG, high, now);
  }
};
