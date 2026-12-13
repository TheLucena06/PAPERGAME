/* exits.js  (v3.12) – the run without hatches (owner's design, Dec 2026).
   - Every biome is 2 levels (no arena). A level ends at a DOOR IN A WALL of its last room, with its
     name written next to it ("Continue in the Notebook", "Go to the Prison"). The door opens when the
     room is cleared; walking through it = the next level (after the free buff, like before).
   - The boss room is PART of the biome's 2nd level: one more room on the map, next to the last room.
     Its door locks while the boss is alive. After the kill its EXITS open: one door per next biome
     ("Go to the Ink Sewers" / "Go to the Town"), or "Finish the run" after the last boss.
     The Notebook's boss room (a tutorial) gets lit doors, with pencil writing and a pencil arrow.
   - The old hatch is only used in the Test Dungeon now; "Choose your path" is gone.
   How it plugs in:
   - room.exits = [{ dir, kind: 'level' | 'stage' | 'win', to, label, style, locked }], room.exitDirs[dir] = true
     for open-able ones: RoomManager.buildRoom leaves a gap there and closeDoors() shuts it (level.js).
   - startLevel -> exitsLevel(map, st); enterRoom -> exitsPrepare(room) before building, exitsRoom(room, viaDir)
     after; checkTransitions -> takeExit(dir); onBossDefeated -> exitsBossDefeated(); view: updateExits(dt). */

const EXIT_RULES = {
  promptRange: 150,          // px from the doorway: its name shows at the bottom of the screen
  labelInset: 1.25           // tiles from the wall: where the name is written
};

const EXIT_ARROWS = { up: '↑', down: '↓', left: '←', right: '→' };

// 'The Ink Sewers' -> 'the Ink Sewers'
function exitPlaceName(id) { const st = STAGE_TYPES[id]; return st ? st.name.replace(/^The /, 'the ') : id; }

const ExitsMixin = {
  setupExits() {
    this.exitG = this.add.graphics().setDepth(2);          // door frames + doorways (on the walls)
    this.exitTopG = this.add.graphics().setDepth(82);      // lights of lit doors (above the darkness)
    this.exitTexts = [];
    this.exitPrompt = this.add.text(0, 0, '', {                // over the head of the player next to an open exit
      fontFamily: 'Arial, sans-serif', fontSize: '18px', color: '#fdf6e3', fontStyle: 'bold',
      stroke: '#3e2f25', strokeThickness: 5 }).setOrigin(0.5, 1).setDepth(103).setVisible(false);
    this.exitTaken = false;
    this.exitMs = 0;
  },

  /* ---------- building a level ---------- */
  // After a level is generated (and every stage's own room assigns ran).
  exitsLevel(map, st) {
    this.exitTaken = false;
    if (!this.run) return;
    const steps = this.runSteps();
    if (this.run.step < steps.length - 1) {
      const next = this.nextLevelStageId();
      const label = next === this.currentLevelStageId() ? 'Continue in ' + exitPlaceName(next) : 'Go to ' + exitPlaceName(next);
      this.addExit(map, map.exit, { kind: 'level', to: next, label: label, style: st.look && st.look.style === 'town' ? 'gate' : 'door' });
    } else {
      this.attachBossRoom(map, st);
    }
  },

  // The STAGE_TYPES id of this level / the next level of the stage (Castle: 'town' -> 'prison').
  currentLevelStageId() {
    const base = STAGE_TYPES[this.run.stageId];
    return base.levels ? base.levels[Math.min(base.levels.length - 1, this.stageLevelIdx())] : this.run.stageId;
  },
  nextLevelStageId() {
    const base = STAGE_TYPES[this.run.stageId];
    return base.levels ? base.levels[Math.min(base.levels.length - 1, this.stageLevelIdx() + 1)] : this.run.stageId;
  },

  // A wall exit on a free wall of this room (a wall without a door). prefer: list of dirs to try first.
  addExit(map, room, ex, prefer) {
    if (!room) return null;
    const order = (prefer || []).concat(['up', 'right', 'left', 'down']);
    room.exits = room.exits || [];
    room.exitDirs = room.exitDirs || {};
    let dir = null;
    for (let i = 0; i < order.length && !dir; i++) {
      const d = order[i];
      if (room.doors[d] || room.exits.some((x) => x.dir === d)) continue;
      dir = d;
    }
    if (!dir) return null;
    ex.dir = dir;
    room.exits.push(ex);
    if (!ex.locked) room.exitDirs[dir] = true;
    this.clearExitApproach(room, dir);
    return ex;
  },

  // Nothing may stand in front of a wall exit: clears the 2 inside tiles in front of its gap.
  clearExitApproach(room, dir) {
    const cols = room.cols || this.rooms.screenCols, rows = room.rows || this.rooms.screenRows;
    const src = room.layoutRows || ROOM_LAYOUTS[room.layout].rows;
    const g = src.map((row) => row.split(''));
    const mc = Math.floor(cols / 2), mr = Math.floor(rows / 2);
    const tiles = [];                                        // inside coords (layout rows have no walls)
    if (dir === 'up' || dir === 'down') {
      const r0 = dir === 'up' ? 0 : rows - 3;
      for (let c = mc - 1; c <= mc + 1; c++) { tiles.push([c - 1, r0]); tiles.push([c - 1, r0 + 1]); }
    } else {
      const c0 = dir === 'left' ? 0 : cols - 3;
      for (let r = mr - 1; r <= mr; r++) { tiles.push([c0, r - 1]); tiles.push([c0 + 1, r - 1]); }
    }
    for (let i = 0; i < tiles.length; i++) {
      const c = tiles[i][0], r = tiles[i][1];
      if (!g[r] || g[r][c] === undefined) continue;
      g[r][c] = '.';
      if (room.townTiles) delete room.townTiles[c + ',' + r];
      if (room.castleTiles) delete room.castleTiles[c + ',' + r];
    }
    room.layoutRows = g.map((row) => row.join(''));
  },

  // The boss room: one more room next to the level's last room (on top of it if that cell is free).
  attachBossRoom(map, st) {
    let exit = map.exit;
    if (!exit) return;
    const pick = () => {
      const order = ['up', 'left', 'right', 'down'];
      for (let i = 0; i < order.length; i++) {
        const d = DIRS[order[i]], x = exit.gx + d.dx, y = exit.gy + d.dy;
        if (x < 0 || y < 0 || x >= map.gridSize || y >= map.gridSize || map.byKey[x + ',' + y]) continue;
        return order[i];
      }
      return null;
    };
    let dir = pick();
    if (!dir) {                                               // no free cell inside the grid: grow it by one on each side
      map.byKey = {};
      for (let i = 0; i < map.rooms.length; i++) { const r = map.rooms[i]; r.gx++; r.gy++; map.byKey[r.gx + ',' + r.gy] = r; }
      map.gridSize += 2;
      dir = pick();
    }
    const d = DIRS[dir];
    const room = { gx: exit.gx + d.dx, gy: exit.gy + d.dy, doors: { up: false, down: false, left: false, right: false },
                   layout: 0, type: 'boss', bossId: st.boss, depth: exit.depth + 1, visited: false, cleared: false, fightStarted: false };
    room.doors[d.opposite] = true;
    exit.doors[dir] = true;
    map.rooms.push(room);
    map.byKey[room.gx + ',' + room.gy] = room;
    map.bossRoom = room;
    map.bossDir = dir;                                        // walk this way from the last room to get in
    // its exits: one per next biome (sides first), or the end of the run
    const next = RUN_PLAN.stages[this.run.stageNum] || [];
    const entry = d.opposite, ahead = dir;
    const sides = (dir === 'up' || dir === 'down') ? ['left', 'right'] : ['up', 'down'];
    const walls = next.length === 1 ? [ahead] : (next.length === 2 ? sides : [sides[0], ahead, sides[1]]);
    room.exits = []; room.exitDirs = {};
    const tutorial = STAGE_TYPES[this.run.stageId].look.style === 'notebook';
    if (!next.length) {
      this.addExit(map, room, { kind: 'win', label: 'Finish the run', style: 'door' }, [ahead]);
    } else {
      for (let i = 0; i < next.length; i++) {
        this.addExit(map, room, { kind: 'stage', to: next[i], label: 'Go to ' + exitPlaceName(next[i]), style: tutorial ? 'lit' : 'door' }, [walls[i] || ahead]);
      }
    }
    room.exits = room.exits.filter((x) => x.dir !== entry);
  },

  /* ---------- entering rooms ---------- */
  // Before the room is built: the boss room takes the size of its boss's arena.
  exitsPrepare(room) {
    if (room.type !== 'boss' || !room.bossId || room.prepared) return;
    room.prepared = true;
    room.bossId = this.russiBossId(room.bossId);
    const id = room.bossId, def = ENEMY_TYPES[id];
    if (!BOSS_TYPES[id] && def && def.boss) {
      const pct = (GAME_CONFIG.debug.bossArenaPct || 100) / 100;
      const cols = Phaser.Math.Clamp(Math.round(def.boss.arena[0] * pct), 15, ROOM_MAX_COLS);
      const rows = Phaser.Math.Clamp(Math.round(def.boss.arena[1] * pct), 10, ROOM_MAX_ROWS);
      const inside = [];
      for (let r = 0; r < rows - 2; r++) inside.push('.'.repeat(cols - 2));
      room.cols = cols; room.rows = rows; room.layoutRows = inside;
      if (def.boss.setupRoom) def.boss.setupRoom(room);
    }
    for (let i = 0; i < (room.exits || []).length; i++) this.clearExitApproach(room, room.exits[i].dir);
  },

  // After the room is built: draw its exits; walking into a boss room starts the fight (and locks it).
  exitsRoom(room, viaDir) {
    this.drawExits(room);
    this.pedestalsRoom(room);                                 // boss loot left on its pedestals (pedestals.js)
    if (room.type === 'boss' && room.bossId && !room.fightStarted && !this.testMode) {
      room.fightStarted = true;
      this.pedestalsBossStart(room);
      this.rooms.closeDoors();
      this.startBoss(room.bossId, room, viaDir);
    }
  },

  exitsBossDefeated() {
    this.rooms.openDoors();
    this.drawExits(this.room);
    this.pedestalsBossDefeated(this.room);                    // its loot rises on pedestals (pedestals.js)
    const ex = this.room.exits || [];
    if (ex.length > 1) this.hud.floatText(this.rooms.W / 2, this.rooms.H / 2 - 90, 'Choose your way', '#5d4037');
  },

  /* ---------- drawing ---------- */
  // Center of a wall exit's gap + the inward direction.
  exitSpot(dir, out) {
    const R = this.rooms, T = R.T;
    out = out || {};
    out.x = R.W / 2; out.y = R.H / 2; out.nx = 0; out.ny = 0;
    const mr = Math.floor(R.rows / 2);
    if (dir === 'up') { out.y = T / 2; out.ny = 1; }
    else if (dir === 'down') { out.y = R.H - T / 2; out.ny = -1; }
    else if (dir === 'left') { out.x = T / 2; out.y = mr * T; out.nx = 1; }
    else { out.x = R.W - T / 2; out.y = mr * T; out.nx = -1; }
    return out;
  },

  drawExits(room) {
    const g = this.exitG;
    g.clear();
    this.exitTopG.clear();
    for (let i = 0; i < this.exitTexts.length; i++) this.exitTexts[i].destroy();
    this.exitTexts.length = 0;
    if (!room) return;
    const T = this.rooms.T, look = this.rooms.look || {};
    const open = room.cleared;
    // the door into the boss room gets a red frame
    for (let i = 0; i < 4; i++) {
      const dir = DIR_NAMES[i];
      if (!room.doors[dir] || !this.map) continue;
      const n = LevelGenerator.neighbor(this.map, room, dir);
      if (n && n.type === 'boss' && n !== room) this.drawBossDoor(g, dir, n.cleared);
    }
    const ex = room.exits || [];
    for (let i = 0; i < ex.length; i++) {
      const e = ex[i], s = this.exitSpot(e.dir), wide = e.dir === 'up' || e.dir === 'down';
      const hw = (wide ? 1.5 : 1) * T, hh = T / 2;           // half size of the gap along / across the wall
      const w = wide ? hw * 2 : hh * 2, h = wide ? hh * 2 : hw * 2;
      const x0 = s.x - w / 2, y0 = s.y - h / 2;
      const isOpen = open && !e.locked;
      if (e.style === 'lit') this.drawLitExit(g, e, s, x0, y0, w, h, isOpen);
      else if (e.style === 'pipe') this.drawPipeExit(g, e, s, isOpen, wide);
      else if (e.style === 'gate') this.drawGateExit(g, e, s, x0, y0, w, h, isOpen, wide);
      else this.drawDoorExit(g, e, s, x0, y0, w, h, isOpen, wide, look);
      // its name, written next to it
      const pencil = e.style === 'lit';
      let lx = s.x + s.nx * T * EXIT_RULES.labelInset, ly = s.y + s.ny * T * EXIT_RULES.labelInset + (wide ? 0 : -T * 0.9);
      if (pencil) { const a = this.litArrow(e, s); lx = a.tx; ly = a.ty; }
      const t = this.add.text(lx, ly, e.label, {
        fontFamily: pencil ? '"Comic Sans MS", "Segoe Print", "Bradley Hand", cursive' : 'Arial, sans-serif',
        fontSize: pencil ? '20px' : '15px', color: pencil ? '#4a4e52' : '#fdf6e3', fontStyle: pencil ? 'italic' : 'bold',
        stroke: pencil ? '#f3ead8' : '#3e2f25', strokeThickness: pencil ? 2 : 4 }).setOrigin(0.5).setDepth(83);
      if (!isOpen && !pencil) t.setAlpha(0.55);
      if (e.locked) t.setText('(barred)').setAlpha(0.7);
      if (pencil) t.setVisible(isOpen).setAngle(e.dir === 'left' ? -4 : 4);
      e.text = t;
      this.exitTexts.push(t);
    }
  },

  drawBossDoor(g, dir, beaten) {
    const s = this.exitSpot(dir), T = this.rooms.T, wide = dir === 'up' || dir === 'down';
    const w = wide ? T * 3 : T, h = wide ? T : T * 2;
    g.lineStyle(6, beaten ? 0x8d6e63 : 0xb71c1c, 1);
    g.strokeRect(s.x - w / 2 - 4, s.y - h / 2 - 4, w + 8, h + 8);
    if (beaten) return;
    // a small skull over the door
    const kx = s.x + s.nx * T * 0.95, ky = s.y + s.ny * T * 0.95;
    g.fillStyle(0xfdf6e3, 1); g.fillCircle(kx, ky - 3, 11); g.fillRect(kx - 6, ky + 4, 12, 8);
    g.fillStyle(0x3e2723, 1); g.fillCircle(kx - 4, ky - 3, 3); g.fillCircle(kx + 4, ky - 3, 3); g.fillRect(kx - 1, ky + 3, 2, 4);
  },

  // A plain door in the wall: a dark doorway with a frame (closed: the door blocks sit in it).
  drawDoorExit(g, e, s, x0, y0, w, h, isOpen, wide, look) {
    const frame = look.door || 0x6d4c41;
    if (isOpen) {
      g.fillStyle(0x1f1a17, 1); g.fillRect(x0, y0, w, h);
      g.fillStyle(0x3e3530, 1);                               // light from the next place, at the inside edge
      if (wide) g.fillRect(x0, s.ny > 0 ? y0 + h - 10 : y0, w, 10); else g.fillRect(s.nx > 0 ? x0 + w - 10 : x0, y0, 10, h);
    }
    g.lineStyle(8, frame, 1);
    g.strokeRect(x0 - 4, y0 - 4, w + 8, h + 8);
    g.lineStyle(2, 0x3e2723, 0.8);
    g.strokeRect(x0 - 8, y0 - 8, w + 16, h + 16);
    if (e.locked) {                                           // bars
      g.lineStyle(5, 0x455a64, 1);
      if (wide) for (let x = x0 + 12; x < x0 + w; x += 18) g.lineBetween(x, y0, x, y0 + h);
      else for (let y = y0 + 12; y < y0 + h; y += 18) g.lineBetween(x0, y, x0 + w, y);
    }
  },

  // The Town's way into the Prison: a gate with a raised portcullis.
  drawGateExit(g, e, s, x0, y0, w, h, isOpen, wide) {
    if (isOpen) { g.fillStyle(0x2b2622, 1); g.fillRect(x0, y0, w, h); }
    g.fillStyle(0x6d6259, 1);
    if (wide) { g.fillRect(x0 - 18, y0 - 6, 18, h + 12); g.fillRect(x0 + w, y0 - 6, 18, h + 12); }
    else { g.fillRect(x0 - 6, y0 - 18, w + 12, 18); g.fillRect(x0 - 6, y0 + h, w + 12, 18); }
    g.lineStyle(2, 0x3e3830, 1);
    g.strokeRect(x0 - 2, y0 - 2, w + 4, h + 4);
    if (!isOpen) return;
    g.fillStyle(0x546e7a, 1);                                 // the raised portcullis: spikes along the wall side
    if (wide) {
      const yb = s.ny > 0 ? y0 : y0 + h - 6;
      g.fillRect(x0, yb, w, 6);
      for (let x = x0 + 8; x < x0 + w - 4; x += 14) g.fillTriangle(x - 3, yb + (s.ny > 0 ? 6 : 0), x + 3, yb + (s.ny > 0 ? 6 : 0), x, yb + (s.ny > 0 ? 14 : -8));
    } else {
      const xb = s.nx > 0 ? x0 : x0 + w - 6;
      g.fillRect(xb, y0, 6, h);
      for (let y = y0 + 8; y < y0 + h - 4; y += 14) g.fillTriangle(xb + (s.nx > 0 ? 6 : 0), y - 3, xb + (s.nx > 0 ? 6 : 0), y + 3, xb + (s.nx > 0 ? 14 : -8), y);
    }
  },

  // A huge sewer pipe in the wall (the way down to the Sewer Depths). Locked: bars and a padlock.
  drawPipeExit(g, e, s, isOpen, wide) {
    const T = this.rooms.T, r = wide ? T * 1.45 : T * 1.05;
    g.fillStyle(0x3e3a33, 1); g.fillCircle(s.x, s.y, r + 12);
    g.fillStyle(0x7d776c, 1); g.fillCircle(s.x, s.y, r + 4);
    g.fillStyle(isOpen ? 0x0b0f14 : 0x14120f, 1); g.fillCircle(s.x, s.y, r - 6);
    g.lineStyle(4, 0x5c574e, 1); g.strokeCircle(s.x, s.y, r + 4);
    for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5; g.fillStyle(0x9e978a, 1); g.fillCircle(s.x + Math.cos(a) * (r + 7), s.y + Math.sin(a) * (r + 7), 3.5); }
    if (isOpen) {                                             // blue light from far below, a trickle of water
      g.fillStyle(0x1f4f5c, 0.9); g.fillCircle(s.x - s.nx * 8, s.y - s.ny * 8, r * 0.55);
      g.fillStyle(0x4fb3bf, 0.35); g.fillCircle(s.x - s.nx * 12, s.y - s.ny * 12, r * 0.3);
      return;
    }
    g.lineStyle(6, 0x546e7a, 1);                              // bars
    for (let k = -2; k <= 2; k++) {
      if (wide) g.lineBetween(s.x + k * r * 0.36, s.y - r + 8, s.x + k * r * 0.36, s.y + r - 8);
      else g.lineBetween(s.x - r + 8, s.y + k * r * 0.36, s.x + r - 8, s.y + k * r * 0.36);
    }
    g.fillStyle(0xffca28, 1); g.fillRect(s.x + s.nx * r * 0.6 - 8, s.y + s.ny * r * 0.6 - 6, 16, 13);   // padlock
    g.lineStyle(3, 0xffca28, 1); g.beginPath(); g.arc(s.x + s.nx * r * 0.6, s.y + s.ny * r * 0.6 - 6, 5, Math.PI, 0); g.strokePath();
  },

  // The Notebook's boss room: a lit doorway, a pencil frame, a pencil arrow pointing at it (lights in updateExits).
  drawLitExit(g, e, s, x0, y0, w, h, isOpen) {
    if (!isOpen) return;                                      // the lights only show up once the Bookworm is beaten
    g.fillStyle(0xfff3c4, 1); g.fillRect(x0, y0, w, h);
    g.lineStyle(2, 0x5f6368, 0.9);                             // a sketchy pencil frame (two loose strokes)
    g.strokeRect(x0 - 5, y0 - 5, w + 10, h + 10);
    g.lineStyle(1, 0x5f6368, 0.6);
    g.strokeRect(x0 - 8, y0 - 3, w + 14, h + 7);
    // the arrow: from the writing to the door
    const a = this.litArrow(e, s), ax = a.ax, ay = a.ay, bx = a.bx, by = a.by;
    g.lineStyle(3, 0x4a4e52, 0.9);
    g.beginPath(); g.moveTo(ax, ay); g.lineTo((ax + bx) / 2 + 4, (ay + by) / 2 - 3); g.lineTo(bx, by); g.strokePath();
    const ang = Math.atan2(by - ay, bx - ax);
    for (const k of [-1, 1]) g.lineBetween(bx, by, bx - Math.cos(ang + k * 0.5) * 16, by - Math.sin(ang + k * 0.5) * 16);
  },

  // Where the pencil writing goes (tx, ty) and its arrow (a -> b, b next to the door).
  litArrow(e, s) {
    const T = this.rooms.T, wide = e.dir === 'up' || e.dir === 'down';
    if (wide) {                                               // writing beside the door, arrow curving up / down into it
      const ty = s.y + s.ny * T * 1.9;
      return { tx: s.x - T * 1.2, ty: ty, ax: s.x + T * 0.35, ay: ty, bx: s.x + T * 0.55, by: s.y + s.ny * T * 0.8 };
    }
    const tx = s.x + s.nx * T * 2.6;                          // writing under the door, arrow pointing at it
    return { tx: tx, ty: s.y + T * 1.45, ax: tx, ay: s.y + T * 1.1, bx: s.x + s.nx * T * 0.85, by: s.y + T * 0.15 };
  },

  /* ---------- every frame ---------- */
  updateExits(dt) {
    this.exitMs += dt;
    const room = this.room, ex = (room && room.exits) || [];
    let prompt = '', who = null;
    if (room && room.cleared && ex.length && this.mode === 'play') {
      // lights of lit doors (pulse)
      const top = this.exitTopG;
      top.clear();
      for (let i = 0; i < ex.length; i++) {
        const e = ex[i];
        if (e.locked) continue;
        const s = this.exitSpot(e.dir, this._exitPt || (this._exitPt = {}));
        if (e.style === 'lit') {
          const k = 0.75 + 0.25 * Math.sin(this.exitMs / 380 + i);
          for (let r = 4; r >= 1; r--) { top.fillStyle(0xfff59d, 0.07 * k * (5 - r)); top.fillCircle(s.x + s.nx * 30, s.y + s.ny * 30, 36 * r); }
          // beams of light falling into the room
          top.fillStyle(0xfffde7, 0.12 * k);
          const L = 190;
          if (e.dir === 'up' || e.dir === 'down') top.fillTriangle(s.x - 90, s.y, s.x + 90, s.y, s.x, s.y + s.ny * L);
          else top.fillTriangle(s.x, s.y - 60, s.x, s.y + 60, s.x + s.nx * L, s.y);
        }
        for (let k2 = 0; k2 < this.players.length; k2++) {
          const p = this.players[k2];
          if (!p.alive) continue;
          const dx = p.sprite.x - s.x, dy = p.sprite.y - s.y;
          if (dx * dx + dy * dy < EXIT_RULES.promptRange * EXIT_RULES.promptRange) { prompt = EXIT_ARROWS[e.dir] + '  ' + e.label; who = p; }
        }
      }
    } else if (this.exitTopG) this.exitTopG.clear();
    if (prompt !== this.exitPrompt.text) this.exitPrompt.setText(prompt);
    if (who) this.exitPrompt.setPosition(Phaser.Math.Clamp(who.sprite.x, 120, this.rooms.W - 120), who.sprite.y - 34);
    this.exitPrompt.setVisible(!!prompt && this.mode === 'play');
  },

  /* ---------- leaving ---------- */
  // A player walked out through a wall exit.
  takeExit(dir) {
    const ex = (this.room.exits || []).find((x) => x.dir === dir && !x.locked);
    if (!ex || this.exitTaken) return false;
    this.exitTaken = true;
    this.exitPrompt.setVisible(false);
    this.collectAllBlueprints();
    this.coins.collectAll(this.team);
    if (ex.kind === 'alt') {                                  // the pipe: the stage's next level is another place (sewers.js)
      this.openBuffs(() => { this.run.alt = { step: this.run.step + 1, id: ex.to }; this.advanceRun(); });
    } else if (ex.kind === 'level') {
      if (ex.style === 'gate') this.hud.showBanner('Through the gate...');
      this.openBuffs(() => this.advanceRun());               // (the shop is a room of the level now, shoproom.js)
    } else if (ex.kind === 'stage') {
      this.openBuffs(() => this.goStage(ex.to));             // (boss loot: on pedestals in the room, pedestals.js)
    } else {
      this.winRun();
    }
    return true;
  },

  // Into the first level of the next biome.
  goStage(id) {
    this.merchantStepEnd();
    this.run.path.push(this.run.stageId);
    this.run.stageNum++; this.run.stageId = id; this.run.step = 0; this.run.alt = null;
    this.applyStage();
    this.menu = null; this.setMode('play');
    this.runStep();
  }
};
