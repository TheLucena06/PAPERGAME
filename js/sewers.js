/* sewers.js  (v3.12, run revamp part 4) – the Ink Sewers, rebuilt as a medieval sewer (owner's references, Dec 2026).
   - Look: brick walls and flagstone walkways in brown / green (level 1); level 2 turns greyer, the way into the Necrotery.
   - WATER CHANNELS run through most rooms: you can't walk or dash on the water (shots fly over it). Plank bridges cross
     them, always in front of the doors, so every room stays open. Grates in the walls pour water into the channels.
   - BATS (new enemy): fly over the water and the gaps, buzzing around you like flies, a little smarter and faster:
     they hover, flash, then dart at you.
   - Sewers -> Necrotery: you arrive in a graveyard, coming out of a big sewer pipe in its wall.
   How it plugs in:
   - Layout chars in room.layoutRows: '~' = water, '=' = bridge (floor). sewerAssign(map, st) (startLevel, after exitsLevel)
     adds the channels; sewerRoom(room) (enterRoom, after the room is built) makes the water solid (rooms.grid = 1 +
     an invisible body in rooms.waterBlocks, which players and walking enemies collide with) and swaps wall textures.
   - drawFloor -> drawSewerFloor(g, W, H, look) (main.js) draws the stones, the water and the bridges.
   - Enemies with def.flying (bats) ignore waterBlocks. */

const SEWER_RULES = {
  channelChance: 0.75,       // chance that a fight room has a water channel
  palettes: [                 // level 1, level 2 (greyer, near the Necrotery)
    { bg: 0x9e9478, stone: 0xa89f84, mortar: 0x6f6650, moss: 0x5f7a32, water: 0x4d5a2c, waterHi: 0x7f8f4a, brick: 0xa88f6c, plank: 0x8d6e4f },
    { bg: 0x8f8d86, stone: 0x9b9890, mortar: 0x5f5d58, moss: 0x55663f, water: 0x45503a, waterHi: 0x707a5e, brick: 0x8f8b84, plank: 0x7d6a58 },
    // the Sewer Depths: dark, blue, overgrown (glowing water, vines, glowing mushrooms)
    { bg: 0x1d2a3f, stone: 0x34445e, mortar: 0x1c2638, moss: 0x2f7a5f, water: 0x17414d, waterHi: 0x5fd3dc, brick: 0x6c82ad, plank: 0x5a5466 }
  ],
  depths: {
    unlock: 'main',            // Story ending needed to open the pipe ('main' = you beat the main route once)
    darkAlpha: 0.78, darkColor: 0x061226,   // darker than the Sewers, lighter than the Necrotery
    mushrooms: [3, 6]          // glowing mushrooms per room
  }
};

/* ---------------- the Sewer Depths (placeholder level: the owner designs its enemies + boss later) ---------------- */
STAGE_TYPES.sewerDepths = {
  name: 'The Sewer Depths', tagline: 'Below the Sewers: dark, blue, overgrown.', subLevelOf: 'sewer',
  altOf: { stage: 'sewer', step: 1 },        // instead of the Sewers' level 2 (through the pipe in level 1)
  look: { style: 'depths', bg: 0x1d2a3f, line: 0x1c2638, accent: 0x5fd3dc, wall: 0x6c82ad, block: 0x6c82ad, door: 0x37474f, dark: true },
  enemies: STAGE_TYPES.sewer.enemies,        // PLACEHOLDER: the Sewers' enemies
  boss: 'kingInkblot',                       // PLACEHOLDER: the Depths will get their own boss
  themes: STAGE_TYPES.sewer.themes,
  champions: STAGE_TYPES.sewer.champions,
  difficulty: STAGE_TYPES.sewer.difficulty
};
STAGE_TYPES.sewer.altLevels = ['sewerDepths'];
function sewerDepthsOpen() { return !!GAME_CONFIG.debug.depthsOpen || Story.endingsCleared().indexOf(SEWER_RULES.depths.unlock) !== -1; }

/* ---------------- the bat ---------------- */
Object.assign(ENEMY_TYPES, {
  bat: {
    name: 'Bat', ai: 'bat', flying: true,
    cost: 1, minLevel: 1, postBoss: 1, weight: 2.2, coins: [1, 2],          // PLACEHOLDER numbers (the owner's design has none)
    maxHp: 14, speed: 185, speedVariance: 0.12, size: 18, color: 0x4e342e, mass: 0.4,
    contactDamage: 5, dashDamage: 9, hitKnockback: 180, hitKnockbackMs: 80, contactPushback: 240, contactPushbackMs: 160,
    attackRange: 190, windupMs: 420, dashSpeed: 470, dashMs: 300, recoverMs: 380, attackCooldownMs: 2000,
    jitterMs: [110, 260]       // how often it changes its buzzing direction
  }
});
STAGE_TYPES.sewer.enemies.push('bat');

ENEMY_AI.bat = function (m, e, t, dt, ctx) {
  const d = e.def;
  e.flapMs = (e.flapMs || 0) + dt;
  if (e.state === 'windup') {                                // hovers in place, wings flared (the telegraph)
    e.setVelocity(e.body.velocity.x * 0.85, e.body.velocity.y * 0.85);
    if (e.stateMs <= 0) { m.aimDash(e); m.setState(e, 'dash', d.dashMs); }
    return;
  }
  if (e.state === 'dash') {
    e.setVelocity(e.dashX * d.dashSpeed, e.dashY * d.dashSpeed);
    if (e.stateMs <= 0) m.endDash(e);
    return;
  }
  if (e.state === 'recover') { e.setVelocity(e.body.velocity.x * 0.9, e.body.velocity.y * 0.9); if (e.stateMs <= 0) m.setState(e, 'move', 0); return; }
  if (e.tdist < d.attackRange && e.attackCdMs <= 0 && ctx.rooms.hasLineOfSight(e.x, e.y, t.sprite.x, t.sprite.y, true)) {
    m.setState(e, 'windup', d.windupMs);
    return;
  }
  // buzzing: a new wobble every so often, mostly toward you, circling when close
  e.jitMs = (e.jitMs || 0) - dt;
  if (e.jitMs <= 0) {
    e.jitMs = d.jitterMs[0] + Math.random() * (d.jitterMs[1] - d.jitterMs[0]);
    e.jitA = (Math.random() - 0.5) * 2.4;
  }
  const len = e.tdist || 1, close = len < 120;
  let ax = e.tdx / len, ay = e.tdy / len;
  if (close) { const s = (e.orbit || (e.orbit = Math.random() < 0.5 ? -1 : 1)); ax = -e.tdy / len * s; ay = e.tdx / len * s; }   // circles you
  const c = Math.cos(e.jitA || 0), s2 = Math.sin(e.jitA || 0);
  const vx = ax * c - ay * s2, vy = ax * s2 + ay * c;
  e.setVelocity(vx * e.spd, vy * e.spd);
};

if (typeof BESTIARY_ENTRIES !== 'undefined') BESTIARY_ENTRIES.push(
  { id: 'bat', enemy: 'bat', tag: 'The Ink Sewers',
    desc: 'Lives under the bridges. Water doesn\'t stop it.',
    abilities: (d) => ['Flies over the water, buzzing around you (' + d.contactDamage + ' on touch).',
                       'Hovers and flashes, then darts at you (' + d.dashDamage + ').'] });

/* ---------------- textures ---------------- */
const SewerTextures = {
  make(scene) {
    const W = (k, w, h, fn) => TextureFactory.withGraphics(scene, k, w, h, fn);
    // bricks in light neutral tones: rooms tint them (brown, grey, blue)
    const bricks = (key, seed) => W(key, 64, 64, (g) => {
      let s = seed;
      const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
      g.fillStyle(0x7a756c, 1); g.fillRect(0, 0, 64, 64);
      for (let r = 0; r < 4; r++) for (let c = -1; c < 3; c++) {
        const x = c * 32 + (r % 2) * 16, y = r * 16, v = 0.86 + rnd() * 0.14;
        const col = Phaser.Display.Color.GetColor(Math.round(255 * v), Math.round(250 * v), Math.round(240 * v));
        g.fillStyle(col, 1); g.fillRect(x + 1, y + 1, 30, 14);
        g.fillStyle(0xffffff, 0.18); g.fillRect(x + 1, y + 1, 30, 3);
        if (rnd() < 0.2) { g.fillStyle(0x6b8e3a, 0.55); g.fillRect(x + 1 + rnd() * 20, y + 11, 10, 4); }   // moss
      }
    });
    bricks('sw_wall_a', 11); bricks('sw_wall_b', 29);
    W('sw_block', 64, 64, (g) => {                            // a stone pillar block
      g.fillStyle(0x6f6a62, 1); g.fillRect(0, 0, 64, 64);
      g.fillStyle(0xd9d3c6, 1); g.fillRect(4, 4, 56, 56);
      g.fillStyle(0xeee9de, 1); g.fillRect(4, 4, 56, 8);
      g.fillStyle(0xb5ae9f, 1); g.fillRect(4, 50, 56, 10);
      g.lineStyle(2, 0x8a8478, 1); g.lineBetween(4, 32, 60, 32); g.lineBetween(32, 4, 32, 32); g.lineBetween(18, 32, 18, 60); g.lineBetween(46, 32, 46, 60);
      g.fillStyle(0x6b8e3a, 0.6); g.fillRect(6, 52, 18, 6); g.fillRect(40, 54, 14, 5);
    });
  }
};
(function () {                                               // the bat's texture, made with the other enemies (main.js loop)
  const fm = FoeTextures.make;
  FoeTextures.make = function (scene, id, def) {
    if (!scene.textures.exists('sw_wall_a')) SewerTextures.make(scene);
    if (def.ai !== 'bat') return fm.apply(this, arguments);
    TextureFactory.withGraphics(scene, 'enemy_' + id, 40, 26, (g) => {
      g.fillStyle(0x3e2723, 1);
      g.fillTriangle(20, 12, 2, 4, 6, 18); g.fillTriangle(20, 12, 38, 4, 34, 18);     // wings
      g.fillTriangle(6, 18, 2, 4, 10, 14); g.fillTriangle(34, 18, 38, 4, 30, 14);
      g.fillStyle(0x5d4037, 1); g.fillEllipse(20, 14, 12, 16);                          // body
      g.fillTriangle(15, 8, 17, 2, 19, 8); g.fillTriangle(21, 8, 23, 2, 25, 8);          // ears
      g.fillStyle(0xff5252, 1); g.fillCircle(17.5, 12, 1.8); g.fillCircle(22.5, 12, 1.8);
      g.fillStyle(0xfdf6e3, 1); g.fillTriangle(18, 17, 19, 17, 18.5, 20); g.fillTriangle(21, 17, 22, 17, 21.5, 20);
    });
    return true;
  };
})();

/* ---------------- rooms ---------------- */
const SewerGen = {
  // Water channels in the fight rooms of a sewer level. A channel is 2 tiles wide, across the whole room,
  // off-center (the left / right doors' lane stays dry), with plank bridges in front of the doors.
  assign(map, scene) {
    for (let i = 0; i < map.rooms.length; i++) {
      const room = map.rooms[i];
      if (room.type !== 'normal' && room.type !== 'exit' && room.type !== 'start') continue;
      if (room.cols && room.cols !== 15) continue;           // normal-size rooms only
      if (room.type !== 'start' && Math.random() >= SEWER_RULES.channelChance) continue;
      if (room.type === 'start' && Math.random() < 0.5) continue;
      this.channel(room);
    }
  },

  open(room, dir) { return room.doors[dir] || !!(room.exits && room.exits.some((x) => x.dir === dir)); },

  channel(room) {
    const src = room.layoutRows || ROOM_LAYOUTS[room.layout].rows;
    const iw = src[0].length, ih = src.length;              // 13 x 8
    const shapes = ['top', 'bottom', 'left', 'right'];
    for (let tries = 0; tries < 4; tries++) {
      const shape = shapes[Math.floor(Math.random() * shapes.length)];
      const g = src.map((r) => r.split(''));
      const water = [];
      if (shape === 'top' || shape === 'bottom') {
        const r0 = shape === 'top' ? 1 : ih - 3;
        for (let r = r0; r < r0 + 2; r++) for (let c = 0; c < iw; c++) water.push([c, r]);
      } else {
        const c0 = shape === 'left' ? 2 : iw - 4;
        for (let c = c0; c < c0 + 2; c++) for (let r = 0; r < ih; r++) water.push([c, r]);
      }
      for (let k = 0; k < water.length; k++) g[water[k][1]][water[k][0]] = '~';
      // bridges: in front of the door on that side of the channel (if any), and at least one more
      const mc = Math.floor(iw / 2), mr = Math.floor(ih / 2);
      const bridge = (at) => {                                 // at = column (h channel) or row (v channel)
        for (let k = 0; k < water.length; k++) {
          const c = water[k][0], r = water[k][1];
          if ((shape === 'top' || shape === 'bottom') ? c === at : r === at) g[r][c] = '=';
        }
      };
      if (shape === 'top' || shape === 'bottom') {
        const side = shape === 'top' ? 'up' : 'down';
        if (this.open(room, side)) { bridge(mc - 1); bridge(mc); bridge(mc + 1); }
        let extra = Math.random() < 0.5 ? 2 + Math.floor(Math.random() * 2) : iw - 3 - Math.floor(Math.random() * 2);
        bridge(extra); bridge(extra + 1);
      } else {
        const side = shape === 'left' ? 'left' : 'right';
        if (this.open(room, side)) { bridge(mr - 1); bridge(mr); }
        const up = this.open(room, 'up') || this.open(room, 'down');
        bridge(up ? (Math.random() < 0.5 ? 1 : ih - 2) : mr - 1); if (!up) bridge(mr);
      }
      // blocks in the channel go; everything must stay reachable from the room's middle
      for (let r = 0; r < ih; r++) for (let c = 0; c < iw; c++) if (g[r][c] === '#' && water.some((w) => w[0] === c && w[1] === r)) g[r][c] = '~';
      if (!this.connected(g, room)) continue;
      room.layoutRows = g.map((r) => r.join(''));
      room.water = shape;
      return true;
    }
    return false;
  },

  // Every floor tile (and every door's inside tile) can be reached from the others.
  connected(g, room) {
    const ih = g.length, iw = g[0].length, seen = [], q = [];
    const walk = (c, r) => c >= 0 && r >= 0 && c < iw && r < ih && (g[r][c] === '.' || g[r][c] === '=');
    let start = null, total = 0;
    for (let r = 0; r < ih; r++) for (let c = 0; c < iw; c++) if (walk(c, r)) { total++; if (!start) start = [c, r]; }
    if (!start) return false;
    seen[start[1] * iw + start[0]] = true; q.push(start);
    let n = 0;
    while (q.length) {
      const [c, r] = q.shift(); n++;
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nc = c + dc, nr = r + dr;
        if (!walk(nc, nr) || seen[nr * iw + nc]) continue;
        seen[nr * iw + nc] = true; q.push([nc, nr]);
      }
    }
    if (n !== total) return false;
    const mc = Math.floor(iw / 2), mr = Math.floor(ih / 2);   // the tiles inside every door / exit must be dry
    const inside = { up: [mc, 0], down: [mc, ih - 1], left: [0, mr - 1], right: [iw - 1, mr - 1] };
    for (const dir in inside) if (this.open(room, dir) && !walk(inside[dir][0], inside[dir][1])) return false;
    return true;
  }
};

const SewerMixin = {
  setupSewers() {
    this.rooms.waterBlocks = this.physics.add.staticGroup();
    this.rooms.water = new Uint8Array(ROOM_MAX_COLS * ROOM_MAX_ROWS);
    this.physics.add.collider(this.playerSprites, this.rooms.waterBlocks);
    this.physics.add.collider(this.enemies.group, this.rooms.waterBlocks, null, (a, b) => { const e = a.def ? a : b; return !(e.def && (e.def.ghost || e.def.flying)); }, this);
    this.sewerG = this.add.graphics().setDepth(2);          // wall grates, the arrival pipe
    this.sewerFxG = this.add.graphics().setDepth(5);        // falling water
  },

  sewerLevelIdx() { return this.run ? Math.min(1, this.stageLevelIdx()) : 0; },
  sewerPalette() { return SEWER_RULES.palettes[(this.rooms.look && this.rooms.look.style === 'depths') ? 2 : this.sewerLevelIdx()]; },

  // After a level is generated (and its exits placed).
  sewerAssign(map, st) {
    // the Sewers' level 1: a huge barred pipe in a dead end (open once the main route is beaten): the way to the Depths
    if (st.look && st.look.style === 'sewer' && this.run.step === 0 && this.runSteps().length > 1) {
      const doorsOf = (r) => DIR_NAMES.filter((d) => r.doors[d]).length;
      const cand = map.rooms.filter((r) => r.type === 'normal' && !r.exits && (!r.cols || r.cols === 15)).sort((a, b) => doorsOf(a) - doorsOf(b) || b.depth - a.depth);
      if (cand.length) {
        const open = sewerDepthsOpen();
        this.addExit(map, cand[0], { kind: 'alt', to: 'sewerDepths', label: 'Go to the Sewer Depths', style: 'pipe', locked: !open });
        if (open) cand[0].revealedPipe = true;
      }
    }
    if (st.look && (st.look.style === 'sewer' || st.look.style === 'depths')) SewerGen.assign(map, this);
    // coming out of the sewers into the Necrotery: the first room is a graveyard with a pipe in its wall
    const from = this.run && this.run.path[this.run.path.length - 1];
    if (st.look && st.look.style === 'necro' && this.run.step === 0 && (from === 'sewer' || from === 'sewerDepths')) {
      const room = map.start;
      room.section = 'graveyard';
      Graveyard.layout(room, SECTION_TYPES.graveyard);
      room.torches = null;
      const dir = ['up', 'left', 'right', 'down'].find((d) => !room.doors[d]);
      if (dir) { room.pipeArrival = dir; this.clearExitApproach(room, dir); }
    }
  },

  // After a room is built: water bodies, brick walls, grates; arriving players come out of the pipe.
  sewerRoom(room) {
    const R = this.rooms, T = R.T;
    R.waterBlocks.clear(true, true);
    R.water.fill(0);
    this.sewerG.clear(); this.sewerFxG.clear();
    this.sewerFalls = null;
    const look = R.look || {};
    const rows = room.layoutRows;
    if (rows) {
      for (let r = 0; r < rows.length; r++) for (let c = 0; c < rows[r].length; c++) {
        if (rows[r].charAt(c) !== '~') continue;
        const i = (r + 1) * R.cols + (c + 1);
        R.grid[i] = 1; R.water[i] = 1;
        const b = R.waterBlocks.create((c + 1) * T + T / 2, (r + 1) * T + T / 2, 'block');
        b.setVisible(false);
      }
      R.flowKey = -1;
    }
    this.lighting.alphaMul = look.style === 'depths' ? SEWER_RULES.depths.darkAlpha / 0.92 : 1;
    this.lighting.darkColor = look.style === 'depths' ? SEWER_RULES.depths.darkColor : null;
    this.sewerShrooms = null;
    if (look.style === 'sewer' || look.style === 'depths') {
      const pal = this.sewerPalette();
      const list = R.blocks.getChildren();
      for (let i = 0; i < list.length; i++) {
        const b = list[i];
        if (b.texture.key === 'wall') b.setTexture(((Math.round(b.x / T) + Math.round(b.y / T)) % 3) ? 'sw_wall_a' : 'sw_wall_b').setTint(pal.brick);
        else if (b.texture.key === 'block') b.setTexture('sw_block').setTint(pal.brick);
      }
      this.drawSewerWalls(room, pal);
      if (look.style === 'depths') this.drawOvergrowth(room);
    }
    if (room.pipeArrival) this.drawArrivalPipe(room);
  },

  // Grates where a channel meets a wall (water pours out of them), and a few dry ones.
  drawSewerWalls(room, pal) {
    const R = this.rooms, T = R.T, g = this.sewerG, rows = room.layoutRows;
    const grate = (x, y, vertical) => {
      g.fillStyle(0x1f1b16, 1);
      if (vertical) g.fillRoundedRect(x - 12, y - 22, 24, 44, 10); else g.fillRoundedRect(x - 22, y - 12, 44, 24, 10);
      g.lineStyle(3, 0x4e4a43, 1);
      if (vertical) { for (let k = -14; k <= 14; k += 9) g.lineBetween(x - 12, y + k, x + 12, y + k); g.strokeRoundedRect(x - 12, y - 22, 24, 44, 10); }
      else { for (let k = -14; k <= 14; k += 9) g.lineBetween(x + k, y - 12, x + k, y + 12); g.strokeRoundedRect(x - 22, y - 12, 44, 24, 10); }
    };
    this.sewerFalls = [];
    if (rows && room.water) {
      const ih = rows.length, iw = rows[0].length;
      if (room.water === 'top' || room.water === 'bottom') {
        const r0 = room.water === 'top' ? 2 : ih - 1;          // room rows of the channel: r0, r0 + 1 (inner r0 - 1, r0)
        const y = r0 * T + T;                                  // between the two water rows
        grate(T * 0.5, y, true); grate(R.W - T * 0.5, y, true);
        this.sewerFalls.push({ x: T, y: y, nx: 1, ny: 0 }, { x: R.W - T, y: y, nx: -1, ny: 0 });
      } else {
        const c0 = room.water === 'left' ? 3 : iw - 3;
        const x = c0 * T + T;
        grate(x, T * 0.5, false); grate(x, R.H - T * 0.5, false);
        this.sewerFalls.push({ x: x, y: T, nx: 0, ny: 1 }, { x: x, y: R.H - T, nx: 0, ny: -1 });
      }
    }
  },

  // The pipe you come out of when the Sewers lead into the Necrotery.
  drawArrivalPipe(room) {
    const s = this.exitSpot(room.pipeArrival), g = this.sewerG, T = this.rooms.T;
    const wide = room.pipeArrival === 'up' || room.pipeArrival === 'down';
    g.fillStyle(0x3e2a1c, 1); g.fillCircle(s.x, s.y, T * 0.95);
    g.fillStyle(0x6d4c41, 1); g.fillCircle(s.x, s.y, T * 0.8);
    g.fillStyle(0x140f0b, 1); g.fillCircle(s.x, s.y, T * 0.62);
    g.lineStyle(4, 0x8d6e63, 1); g.strokeCircle(s.x, s.y, T * 0.8);
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; g.fillStyle(0xa1887f, 1); g.fillCircle(s.x + Math.cos(a) * T * 0.88, s.y + Math.sin(a) * T * 0.88, 4); }   // rivets
    g.fillStyle(0x4d5a2c, 0.75);                               // a puddle of sewer water in front of it
    g.fillEllipse(s.x + s.nx * T * 1.4, s.y + s.ny * T * 1.4, wide ? T * 2.4 : T * 1.4, wide ? T * 1.2 : T * 2.2);
    this.sewerFalls = (this.sewerFalls || []).concat([{ x: s.x + s.nx * T * 0.6, y: s.y + s.ny * T * 0.6, nx: s.nx, ny: s.ny, pipe: true }]);
    if (!room.arrived) {                                       // first time in: out of the pipe you come
      room.arrived = true;
      for (let i = 0; i < this.players.length; i++) {
        const p = this.players[i];
        if (p.alive) p.sprite.body.reset(s.x + s.nx * T * 1.6 + (wide ? (i - 0.5) * 40 : 0), s.y + s.ny * T * 1.6 + (wide ? 0 : (i - 0.5) * 40));
      }
      this.hud.addFx(s.x + s.nx * T * 1.4, s.y + s.ny * T * 1.4, 60, 0x7f8f4a, 400);
      this.camSnap = true;
    }
  },

  // The Depths: vines hanging from the walls, glowing mushrooms by the walls (they light up the dark).
  drawOvergrowth(room) {
    const R = this.rooms, T = R.T, g = this.sewerG, rnd = this.floorRandom(R.W, R.H + 3);
    for (let x = T * 0.6; x < R.W - T * 0.6; x += 26 + rnd() * 40) {       // vines from the top wall
      const len = 30 + rnd() * 70;
      g.lineStyle(3, 0x1f5c48, 1); g.beginPath(); g.moveTo(x, T * 0.7);
      for (let k = 1; k <= 4; k++) g.lineTo(x + Math.sin(k * 1.7 + x) * 5, T * 0.7 + len * k / 4);
      g.strokePath();
      for (let k = 1; k <= 4; k++) { g.fillStyle(k % 2 ? 0x2f7a5f : 0x3f9a74, 1); g.fillEllipse(x + Math.sin(k * 1.7 + x) * 5 + (k % 2 ? 5 : -5), T * 0.7 + len * k / 4, 9, 5); }
    }
    for (let y = T * 1.2; y < R.H - T; y += 50 + rnd() * 60) {             // moss down the side walls
      for (const x of [T * 0.85, R.W - T * 0.85]) { g.fillStyle(0x2f7a5f, 0.85); g.fillEllipse(x, y, 14, 30 + rnd() * 30); }
    }
    const M = SEWER_RULES.depths.mushrooms, n = M[0] + Math.floor(rnd() * (M[1] - M[0] + 1));
    this.sewerShrooms = [];
    for (let k = 0, tries = 0; k < n && tries < 60; tries++) {
      const c = 1 + Math.floor(rnd() * (R.cols - 2)), r = 1 + Math.floor(rnd() * (R.rows - 2));
      if (R.grid[r * R.cols + c] === 1) continue;
      const nearWall = c === 1 || r === 1 || c === R.cols - 2 || r === R.rows - 2;
      if (!nearWall) continue;
      const x = c * T + T / 2 + (rnd() - 0.5) * 30, y = r * T + T / 2 + (rnd() - 0.5) * 30;
      for (let j = 0; j < 3; j++) {
        const mx = x + (j - 1) * 9, my = y + (j % 2) * 6, s = 5 + j % 2 * 3;
        g.fillStyle(0xd7f5f2, 1); g.fillRect(mx - 1.5, my, 3, 7);
        g.fillStyle(0x5fd3dc, 1); g.fillEllipse(mx, my, s * 2, s * 1.2);
        g.fillStyle(0xe0fbfc, 0.8); g.fillCircle(mx - 2, my - 1, 1.5);
      }
      this.sewerShrooms.push({ x: x, y: y });
      k++;
    }
  },

  // Falling water out of the grates / the pipe (animated). The Depths' mushrooms give light.
  updateSewers(dt) {
    const sh = this.sewerShrooms;
    if (sh && this.lighting.active) for (let i = 0; i < sh.length; i++) this.lighting.add(sh[i].x, sh[i].y, 70 + Math.sin(this.time.now / 500 + i) * 8);
    const f = this.sewerFalls;
    const g = this.sewerFxG;
    if (!f || !f.length) return;
    g.clear();
    const t = this.time.now / 90;
    for (let i = 0; i < f.length; i++) {
      const w = f[i], len = w.pipe ? 26 : 40;
      const px = -w.ny, py = w.nx;                           // across the stream
      for (let k = -2; k <= 2; k++) {
        const o = ((t + k * 3 + i * 7) % 10) / 10;
        g.fillStyle(0xcfd8c0, 0.55 - Math.abs(k) * 0.1);
        g.fillRect(w.x + w.nx * len * o + px * k * 5 - 2, w.y + w.ny * len * o + py * k * 5 - 2, 4, 4);
      }
      g.fillStyle(0xeef2e6, 0.5);                            // foam where it lands
      g.fillEllipse(w.x + w.nx * len, w.y + w.ny * len, 30 + Math.sin(t + i) * 4, 14);
    }
  },

  // The sewer floor: flagstones, moss, the water channels and their bridges (baked once per room, main.js).
  drawSewerFloor(g, W, H, look) {
    const pal = this.sewerPalette(), T = this.rooms.T, rnd = this.floorRandom(W, H);
    g.fillStyle(pal.stone, 1); g.fillRect(0, 0, W, H);
    g.lineStyle(2, pal.mortar, 0.7);
    for (let y = 0, row = 0; y < H; y += 32, row++) {
      g.lineBetween(0, y, W, y);
      for (let x = (row % 2) * 32; x < W; x += 64) g.lineBetween(x, y, x, y + 32);
    }
    for (let k = 0; k < Math.floor(W * H / 30000); k++) {     // stones a bit lighter / darker
      g.fillStyle(rnd() < 0.5 ? 0xffffff : 0x000000, 0.04 + rnd() * 0.04);
      g.fillRect(Math.floor(rnd() * W / 64) * 64 + (rnd() < 0.5 ? 0 : 32), Math.floor(rnd() * H / 32) * 32, 62, 30);
    }
    for (let k = 0; k < Math.floor(W * H / 70000); k++) {     // moss + damp patches
      g.fillStyle(pal.moss, 0.18 + rnd() * 0.15);
      g.fillEllipse(rnd() * W, rnd() * H, 24 + rnd() * 50, 10 + rnd() * 20);
    }
    const room = this.room, rows = room && room.layoutRows;
    if (!rows) return;
    const at = (c, r) => (rows[r] || '').charAt(c);
    for (let r = 0; r < rows.length; r++) for (let c = 0; c < rows[r].length; c++) {
      const ch = at(c, r);
      if (ch !== '~' && ch !== '=') continue;
      const x = (c + 1) * T, y = (r + 1) * T;
      g.fillStyle(pal.water, 1); g.fillRect(x, y, T, T);
      for (let k = 0; k < 3; k++) {                            // slow ripples along the flow
        g.fillStyle(pal.waterHi, 0.35);
        if (room.water === 'top' || room.water === 'bottom') g.fillRect(x + rnd() * 40, y + 8 + k * 18 + rnd() * 6, 18 + rnd() * 16, 2);
        else g.fillRect(x + 8 + k * 18 + rnd() * 6, y + rnd() * 40, 2, 18 + rnd() * 16);
      }
      // stone curbs where the water meets the walkway
      g.fillStyle(0x5e574a, 1);
      const dry = (cc, rr) => { const q = at(cc, rr); return q === '.' || q === '#'; };
      if (dry(c, r - 1)) g.fillRect(x, y, T, 6);
      if (dry(c, r + 1)) g.fillRect(x, y + T - 6, T, 6);
      if (dry(c - 1, r)) g.fillRect(x, y, 6, T);
      if (dry(c + 1, r)) g.fillRect(x + T - 6, y, 6, T);
      if (ch === '=') {                                        // planks across the channel
        const across = room.water === 'top' || room.water === 'bottom';
        g.fillStyle(0x000000, 0.25); g.fillRect(x + 4, y + 4, T - 4, T - 4);
        for (let k = 0; k < 4; k++) {
          g.fillStyle(k % 2 ? pal.plank : Phaser.Display.Color.ValueToColor(pal.plank).darken(8).color, 1);
          if (across) g.fillRect(x + k * 16 + 1, y - 4, 14, T + 8); else g.fillRect(x - 4, y + k * 16 + 1, T + 8, 14);
        }
        g.fillStyle(0x3e2723, 1);
        if (across) { for (let k = 0; k < 4; k++) { g.fillCircle(x + k * 16 + 8, y + 2, 1.5); g.fillCircle(x + k * 16 + 8, y + T - 2, 1.5); } }
        else { for (let k = 0; k < 4; k++) { g.fillCircle(x + 2, y + k * 16 + 8, 1.5); g.fillCircle(x + T - 2, y + k * 16 + 8, 1.5); } }
      }
    }
  },

  // Telegraph: a hovering bat about to dart flashes red.
  sewerView() {
    const list = this.enemies.group.getChildren();
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      if (!e.active || !e.def || e.def.ai !== 'bat') continue;
      if (e.batBase === undefined) e.batBase = e.scaleX;
      e.setScale(e.batBase * (1 + Math.sin((e.flapMs || 0) / 45) * 0.18), e.scaleY);   // flapping
      if (e.state === 'windup') { e.setTint(Math.floor(e.stateMs / 70) % 2 ? 0xff5252 : 0xffffff); e.batRed = true; }
      else if (e.batRed) { e.clearTint(); e.batRed = false; }
    }
  }
};
