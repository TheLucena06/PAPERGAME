/* crumble.js  (engine, v3.6) – crumbling floors, holes, falling, and the rope climb back up.
   For the Crumbling Towers (ROADMAP Phase 6). Nothing in a run uses it yet: try it in the Test Dungeon
   (Room tab → Shape: "Crumbling floor" / "Crumbling bridge"; "Fall:" switches room-below / cloud).

   A room opts in with room.crumble = {
     rows: ['..~~~~~~~~~..', ...],    // one string per interior row: '.' solid floor, '~' crumbles, ' ' (space) = hole
     fall: 'pit' | 'cloud',           // pit: drop into a room below and climb a rope back up; cloud: a cloud catches
                                      // you and dashes you RIGHT (forward) to the next floor (the auto-scroller levels)
     damagePct: 0.10                   // PLACEHOLDER (owner: "you take damage", amount not decided)
   }
   - '~' tiles crack when a player stands on them (CRUMBLE_RULES.crackMs, cracks grow as a warning) and then fall.
   - Standing on a hole: you fall (dashing over a hole is fine, as long as the dash ends on floor). In co-op the whole
     team goes down together.
   - Enemies that walk onto a hole fall and are gone (no coins). Ghosts and bosses float.
   - The pit room has a rope: touching it starts the button-mash climb (attack / confirm / click / tap). */

const CRUMBLE_RULES = {
  crackMs: 700,            // PLACEHOLDER: standing on a crumbly tile -> it falls after this long
  fallMs: 450,             // the falling animation
  climbPresses: 14,        // PLACEHOLDER: presses to climb the rope
  climbSlipPerSec: 0.12,   // you slide back down slowly if you stop mashing
  cloudInvulnMs: 1000,
  cloudSpeed: 900          // px/s: the cloud dash to the next floor on the right
};

// Test rooms: the outer two columns are solid ground; 'floor' = all crumbly between them, 'bridge' = a 2-wide crumbly
// bridge across a drop
function crumbleRows(kind) {
  const rows = [];
  for (let r = 0; r < 8; r++) {
    if (kind === 'floor') rows.push('..' + '~'.repeat(9) + '..');
    else rows.push(r === 3 || r === 4 ? '..' + '~'.repeat(9) + '..' : '..' + ' '.repeat(9) + '..');
  }
  return rows;
}

const CrumbleMixin = {
  setupCrumble() {
    this.crumbleG = this.add.graphics().setDepth(-9);   // over the floor, under walls / blocks / players
    this.crumbleFxG = this.add.graphics().setDepth(1.5);
    this.crumbleFalling = null;
    this.cloudRides = [];
    this.crumbleTestTools();
  },

  // Test Dungeon: two room shapes + a "Fall:" switch at the end of the Room tab (added here, not in debugrooms.js)
  crumbleTestTools() {
    if (typeof TEST_SHAPES === 'undefined' || TEST_SHAPES.some((s) => s.id === 'crumbleFloor')) return;
    const fall = () => this.testFall || 'pit';
    TEST_SHAPES.push(
      { id: 'crumbleFloor', name: 'Crumbling floor', make: (r) => { r.crumble = { rows: crumbleRows('floor'), fall: fall() }; } },
      { id: 'crumbleBridge', name: 'Crumbling bridge', make: (r) => { r.crumble = { rows: crumbleRows('bridge'), fall: fall() }; } });
    if (typeof TestPanel === 'undefined') return;
    const buildRoom = TestPanel.prototype.buildRoom;
    TestPanel.prototype.buildRoom = function (y) {
      y = buildRoom.call(this, y);
      const sc = this.scene;
      this.B(this.x + 8, y, 'Fall: ' + (sc.testFall === 'cloud' ? 'cloud hop' : 'room below'), () => {
        sc.testFall = sc.testFall === 'cloud' ? 'pit' : 'cloud';
        this.clear(); sc.startTestRoom(); this.build();
      }, '#455a64', this.w - 16, 11);
      return y + 22;
    };
  },

  // After a room is built: read its crumble rows into a state grid (kept on the room, so holes stay holes).
  crumbleRoom(room) {
    this.crumbleG.clear(); this.crumbleFxG.clear();
    this.crumbleFalling = null;
    this.cloudRides = [];
    this.ropeAt = null;
    if (room && room.pit) {
      this.ropeAt = { x: this.rooms.W / 2, y: this.rooms.T * 2.2 };
      this.drawRope();
    }
    if (!room || !room.crumble) return;
    const C = room.crumble;
    if (!C.state) {
      C.state = [];
      for (let r = 0; r < C.rows.length; r++) {
        const row = [];
        for (let c = 0; c < C.rows[r].length; c++) { const ch = C.rows[r][c]; row.push(ch === ' ' ? 'hole' : ch === '~' ? 'crumble' : 'solid'); }
        C.state.push(row);
      }
      C.crack = {};
    }
  },

  crumbleCell(x, y) {
    const C = this.room && this.room.crumble, T = this.rooms.T;
    if (!C || !C.state) return null;
    const c = Math.floor(x / T) - 1, r = Math.floor(y / T) - 1;
    if (r < 0 || r >= C.state.length || c < 0 || c >= C.state[r].length) return null;
    return { c: c, r: r, s: C.state[r][c] };
  },

  updateCrumble(dt) {
    const room = this.room, playing = this.mode === 'play';
    if (room && room.pit && this.ropeAt && playing) {                 // touch the rope -> climb
      for (const p of this.players) {
        if (!p.alive) continue;
        const dx = p.sprite.x - this.ropeAt.x, dy = p.sprite.y - this.ropeAt.y;
        if (dx * dx + dy * dy < 46 * 46) { this.startClimb(room); return; }
      }
    }
    if (!room || !room.crumble || !room.crumble.state) return;
    const C = room.crumble, T = this.rooms.T, R = CRUMBLE_RULES;
    if (this.crumbleFalling) { this.updateFall(dt); this.drawCrumble(); return; }
    if (!playing) { this.drawCrumble(); return; }
    this.updateCloudRides(dt);
    // players: crack what they stand on, fall into holes
    for (const p of this.players) {
      if (!p.alive || this.cloudRides.some((q) => q.p === p)) continue;
      const cell = this.crumbleCell(p.sprite.x, p.sprite.y);
      if (!cell) continue;
      if (cell.s === 'crumble') { const k = cell.c + ',' + cell.r; if (!(k in C.crack)) C.crack[k] = R.crackMs; }
      if (cell.s === 'hole' && !p.isDashing()) { this.startFall(p, cell); return; }
    }
    // cracking tiles fall
    for (const k in C.crack) {
      C.crack[k] -= dt;
      if (C.crack[k] <= 0) {
        delete C.crack[k];
        const [c, r] = k.split(',').map(Number);
        C.state[r][c] = 'hole';
        this.hud.addFx((c + 1.5) * T, (r + 1.5) * T, 26, 0x8d8478, 260);
      }
    }
    // enemies fall too (not ghosts / bosses)
    const list = this.enemies.group.getChildren();
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      if (!e.active || !e.def || e.def.ghost || e.def.boss || e.def.miniBoss || e.isBossPart || e.state === 'air') continue;
      const cell = this.crumbleCell(e.x, e.y);
      if (cell && cell.s === 'hole') { this.hud.addFx(e.x, e.y, 22, 0x2b2420, 300); this.enemies.kill(e); }
    }
    this.drawCrumble();
  },

  startFall(p, cell) {
    const C = this.room.crumble;
    p.fellAt = { x: p.sprite.x, y: p.sprite.y, c: cell.c, r: cell.r };
    this.crumbleFalling = { ms: CRUMBLE_RULES.fallMs, mode: C.fall || 'pit', who: C.fall === 'cloud' ? [p] : this.players.filter((q) => q.alive) };
    if (this.crumbleFalling.mode === 'pit') {                         // the whole room pauses while you drop
      this.menu = { update: (dt) => { this.updateFall(dt); this.drawCrumble(); } };
      this.setMode('fall');
    }
    for (const q of this.crumbleFalling.who) { q.sprite.body.setVelocity(0, 0); q.baseScale = q.sprite.scaleX; }
  },

  updateFall(dt) {
    const F = this.crumbleFalling;
    F.ms -= dt;
    const k = Math.max(0, F.ms / CRUMBLE_RULES.fallMs);
    for (const p of F.who) { p.sprite.setScale((p.baseScale || 1) * (0.2 + 0.8 * k)); p.sprite.body.setVelocity(0, 0); }
    if (F.ms > 0) return;
    this.crumbleFalling = null;
    if (F.mode === 'pit') this.menu = null;
    const pct = (this.room.crumble && this.room.crumble.damagePct) || 0.1;
    for (const p of F.who) {
      p.sprite.setScale(p.baseScale || 1);
      p.dotHit(Math.max(1, Math.round(p.stats.maxHp * pct)));
    }
    if (F.mode === 'cloud') {                                         // a cloud catches you and dashes you forward
      for (const p of F.who) {
        const f = p.fellAt, to = this.cloudTarget(f.c, f.r), d = Math.hypot(to.x - f.x, to.y - f.y);
        p.sprite.body.reset(f.x, f.y);
        const dur = Math.max(250, d / CRUMBLE_RULES.cloudSpeed * 1000);
        this.cloudRides.push({ p: p, fx: f.x, fy: f.y, tx: to.x, ty: to.y, ms: dur, dur: dur });
        p.invulnMs = Math.max(p.invulnMs || 0, dur + CRUMBLE_RULES.cloudInvulnMs);
        this.hud.addFx(f.x, f.y + 10, 34, 0xffffff, 400);
        this.hud.floatText(f.x, f.y - 40, 'Cloud hop!', '#90caf9');
      }
      return;
    }
    this.enterPit(this.room);
  },

  // Where the cloud drops you: the first floor to the RIGHT of the hole (same row first, then the nearest rows).
  // Solid floor is best; an intact crumbly tile will do. Nothing to the right: the nearest solid tile anywhere.
  cloudTarget(c0, r0) {
    const S = this.room.crumble.state, crack = this.room.crumble.crack, rows = S.length, cols = S[0].length;
    const ok = (c, r, solidOnly) => S[r][c] === 'solid' || (!solidOnly && S[r][c] === 'crumble' && !((c + ',' + r) in crack));
    const at = (c, r) => ({ x: (c + 1.5) * this.rooms.T, y: (r + 1.5) * this.rooms.T });
    for (const solidOnly of [true, false]) for (let c = c0 + 1; c < cols; c++) for (let dr = 0; dr < rows; dr++) {
      for (const r of dr ? [r0 - dr, r0 + dr] : [r0]) if (r >= 0 && r < rows && ok(c, r, solidOnly)) return at(c, r);
    }
    let best = null, bd = Infinity;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (ok(c, r, true)) {
      const d = (c - c0) * (c - c0) + (r - r0) * (r - r0);
      if (d < bd) { bd = d; best = at(c, r); }
    }
    return best || { x: this.rooms.T * 1.5, y: this.rooms.H / 2 };
  },

  updateCloudRides(dt) {
    const g = this.crumbleFxG;
    g.clear();
    for (let i = this.cloudRides.length - 1; i >= 0; i--) {
      const q = this.cloudRides[i], p = q.p;
      q.ms -= dt;
      const k = Math.min(1, 1 - Math.max(0, q.ms) / q.dur), ek = 1 - (1 - k) * (1 - k);
      const x = q.fx + (q.tx - q.fx) * ek, y = q.fy + (q.ty - q.fy) * ek;
      p.sprite.body.reset(x, y);
      const puffs = [[0, 16, 58, 20], [-18, 9, 28, 20], [14, 7, 32, 22]];  // the cloud under you
      g.lineStyle(5, 0x42a5f5, 0.9); for (const [dx, dy, w, h] of puffs) g.strokeEllipse(x + dx, y + dy, w, h);
      g.fillStyle(0xe3f2fd, 1); for (const [dx, dy, w, h] of puffs) g.fillEllipse(x + dx, y + dy, w, h);
      if (q.ms <= 0) { this.cloudRides.splice(i, 1); this.hud.addFx(q.tx, q.ty + 10, 30, 0xffffff, 300); }
    }
  },

  // The room below: an ordinary room with a rope back up.
  enterPit(origin) {
    const pit = { gx: 0, gy: 0, doors: { up: false, down: false, left: false, right: false }, layout: 0, type: origin.type === 'test' ? 'test' : 'normal',
                  depth: origin.depth || 0, visited: true, cleared: true, fightStarted: true, pit: true, pitOf: origin };
    this.setMode('play');
    this.enterRoom(pit, null);
    for (const p of this.players) if (p.alive) p.sprite.body.reset(this.rooms.W / 2, this.rooms.H * 0.62);
    this.hud.showBanner('You fell!');
    this.hud.floatText(this.rooms.W / 2, this.rooms.H * 0.62 - 50, 'Climb the rope!', '#6d4c41');
  },

  drawRope() {
    const g = this.crumbleFxG, R = this.ropeAt, T = this.rooms.T;
    g.clear();
    g.lineStyle(5, 0x8d6e63, 1); g.lineBetween(R.x, T, R.x, R.y + 26);
    g.lineStyle(2, 0x5d4037, 1);
    for (let y = T + 6; y < R.y + 26; y += 10) g.lineBetween(R.x - 3, y, R.x + 3, y + 5);
    g.fillStyle(0x5d4037, 1); g.fillCircle(R.x, R.y + 30, 6);
    g.fillStyle(0xffffff, 0.12); g.fillCircle(R.x, R.y + 10, 40);
  },

  startClimb(pit) {
    const sc = this;
    this.menu = new ClimbBox(this, () => {
      sc.menu = null;
      sc.setMode('play');
      const back = pit.pitOf;
      sc.enterRoom(back, null);
      // back on the first solid tile, nearest the left edge
      const C = back.crumble, T = sc.rooms.T;
      let spot = { x: T * 1.5, y: sc.rooms.H / 2 };
      if (C && C.state) {
        outer: for (let c = 0; c < C.state[0].length; c++) for (let r = 0; r < C.state.length; r++) if (C.state[r][c] === 'solid') { spot = { x: (c + 1.5) * T, y: (r + 1.5) * T }; break outer; }
      }
      for (const p of sc.players) if (p.alive) { p.sprite.body.reset(spot.x, spot.y); p.invulnMs = Math.max(p.invulnMs || 0, 800); }
    });
    this.setMode('climb');
  },

  drawCrumble() {
    const C = this.room && this.room.crumble, g = this.crumbleG, T = this.rooms.T;
    g.clear();
    if (!C || !C.state) return;
    const now = this.time.now;
    for (let r = 0; r < C.state.length; r++) for (let c = 0; c < C.state[r].length; c++) {
      const s = C.state[r][c], x = (c + 1) * T, y = (r + 1) * T;
      if (s === 'hole') {
        g.fillStyle(0x1b1512, 1); g.fillRect(x, y, T, T);                       // the drop
        g.fillStyle(0x3e3530, 1); g.fillRect(x, y, T, 6);                        // a lip of broken edge on top
        continue;
      }
      if (s !== 'crumble') continue;
      const k = C.crack[c + ',' + r], t = k !== undefined ? 1 - k / CRUMBLE_RULES.crackMs : 0;
      g.lineStyle(1.5, 0x6d5f52, 0.55);                                           // fragile: hairline cracks
      g.lineBetween(x + 10, y + 14, x + 26, y + 22); g.lineBetween(x + 40, y + 44, x + 54, y + 36);
      if (k === undefined) continue;
      const shake = Math.sin(now / 25 + c) * 1.5 * t;                            // cracking: grows + shakes
      g.lineStyle(2 + t * 2, 0x2b2420, 0.5 + t * 0.5);
      g.lineBetween(x + 32 + shake, y + 32, x + 32 - 26 * t, y + 32 - 22 * t);
      g.lineBetween(x + 32 + shake, y + 32, x + 32 + 24 * t, y + 32 - 18 * t);
      g.lineBetween(x + 32 + shake, y + 32, x + 32 + 6 * t, y + 32 + 28 * t);
      g.lineBetween(x + 32 + shake, y + 32, x + 32 - 20 * t, y + 32 + 20 * t);
    }
  }
};

// The rope: mash to climb. Works as a scene.menu (the game is paused meanwhile).
class ClimbBox {
  constructor(scene, onDone) {
    this.scene = scene; this.onDone = onDone; this.k = 0; this.lockMs = 200;
    const W = GAME_CONFIG.width, H = GAME_CONFIG.height;
    this.root = scene.add.container(0, 0).setScrollFactor(0).setDepth(5000);
    this.root.add(scene.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.35));
    this.g = scene.add.graphics(); this.root.add(this.g);
    this.label = scene.add.text(W / 2, H - 70, 'Mash ATTACK (or tap) to climb!', { fontFamily: 'Kalam, Comic Sans MS, sans-serif', fontSize: '26px', color: '#fdf6e3', fontStyle: 'bold' }).setOrigin(0.5);
    this.root.add(this.label);
  }
  update(dt) {
    const R = CRUMBLE_RULES, W = GAME_CONFIG.width, H = GAME_CONFIG.height;
    if (this.lockMs > 0) this.lockMs -= dt;
    else {
      let n = 0;
      for (const p of this.scene.players) { const m = p.controller.menu; if (m.confirm || m.click) n++; }
      if (n) this.k = Math.min(1, this.k + n / R.climbPresses);
    }
    if (this.k >= 1) { this.root.destroy(true); this.onDone(); return; }
    this.k = Math.max(0, this.k - R.climbSlipPerSec * dt / 1000);
    // the rope and you on it
    const g = this.g, x = W / 2, top = 70, bot = H - 120, y = bot - (bot - top) * this.k;
    g.clear();
    g.lineStyle(8, 0x8d6e63, 1); g.lineBetween(x, top - 30, x, bot + 20);
    g.lineStyle(2, 0x5d4037, 1); for (let yy = top - 30; yy < bot + 20; yy += 14) g.lineBetween(x - 4, yy, x + 4, yy + 7);
    g.fillStyle(0x37474f, 1); g.fillRoundedRect(x - 14, y - 16, 28, 32, 6);
    g.fillStyle(0xffcc80, 1); g.fillCircle(x - 12, y - 10, 5); g.fillCircle(x + 12, y - 4, 5);   // hands on the rope
    g.fillStyle(0x263238, 0.8); g.fillRect(x + 60, top, 14, bot - top);
    g.fillStyle(0x66bb6a, 1); g.fillRect(x + 60, bot - (bot - top) * this.k, 14, (bot - top) * this.k);
    g.lineStyle(2, 0xfdf6e3, 1); g.strokeRect(x + 60, top, 14, bot - top);
  }
}
