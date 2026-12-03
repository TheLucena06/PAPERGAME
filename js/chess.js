/* chess.js  (v3.6, owner's design: the Castle's "Chess Board" mid-boss, ROADMAP Phase 6)
   You are dropped into the middle of a scrambled chess match. The room IS the board (8x8 squares).
   - Pieces follow real chess moves: pawns step forward (two from their start rank) and only take diagonally, knights jump
     in an L, bishops / rooks / queens slide until something blocks them, kings take one step. Pieces never pass
     through each other and never take each other: every piece is after YOU.
   - About 3 pieces move per turn (CHESS_RULES.movers). Before they move, the squares they will land on light up
     (red = the square you're standing on). Still there when the piece lands = you get hit.
   - A pawn that reaches the far rank becomes a queen (real chess promotion).
   - Win: defeat every piece.
   Test Dungeon only for now: Room tab -> Shape: "Chess Board" (the fight starts right away).
   Hooks (main.js): setupChess (create), chessRoom (enterRoom), startChess (startRoomFight), updateChess (view step).
   All numbers in CHESS_RULES / CHESS_HP are PLACEHOLDERS for the owner to tune. */

const CHESS_RULES = {
  movers: 3,              // owner: "about 3 at a time"
  firstTurnMs: 1500,      // PLACEHOLDER: before the first move
  telegraphMs: 1000,      // PLACEHOLDER: squares lit before the pieces move
  slideMs: 300,           // a sliding piece / king / pawn crossing to its square
  hopMs: 450,             // a knight's jump (it's in the air: it can't be hit or block you meanwhile)
  restMs: 600,            // PLACEHOLDER: between turns
  damage: 15,             // PLACEHOLDER: landing on your square
  setup: {                // PLACEHOLDER: which pieces are on the board ("scrambled mid-game")
    w: ['king', 'queen', 'rook', 'knight', 'pawn', 'pawn'],
    b: ['king', 'rook', 'bishop', 'knight', 'pawn', 'pawn']
  }
};
const CHESS_HP = { pawn: 40, knight: 70, bishop: 70, rook: 100, queen: 140, king: 120 };   // PLACEHOLDER
const CHESS_KINDS = ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'];
const CHESS_ID = (kind) => 'chess' + kind[0].toUpperCase() + kind.slice(1);

(function () {
  const BASE = {
    ai: 'chessPiece', debugOnly: true, cost: 99, minLevel: 99, weight: 0, coins: [0, 0],
    speed: 0, speedVariance: 0, size: 40, mass: 50, color: 0xf5efe0,
    contactDamage: 0, hitKnockback: 0, hitKnockbackMs: 0, contactPushback: 0, contactPushbackMs: 0
  };
  for (const k of CHESS_KINDS) ENEMY_TYPES[CHESS_ID(k)] = Object.assign({}, BASE, { name: 'Chess ' + k[0].toUpperCase() + k.slice(1), chess: k, maxHp: CHESS_HP[k] });
  ENEMY_AI.chessPiece = function (m, e) { e.setVelocity(0, 0); };   // the board (ChessMixin) moves them
})();

/* ---------------- textures: 6 pieces x white / black ---------------- */
const ChessArt = {
  draw(g, kind, fill, line) {
    const P = (pts) => { const p = pts.map(([x, y]) => ({ x: x, y: y })); g.fillStyle(fill, 1); g.fillPoints(p, true); g.lineStyle(2, line, 1); g.strokePoints(p, true); };
    const C = (x, y, r) => { g.fillStyle(fill, 1); g.fillCircle(x, y, r); g.lineStyle(2, line, 1); g.strokeCircle(x, y, r); };
    const body = (topW, topY) => P([[13, 45], [35, 45], [24 + topW, topY], [24 - topW, topY]]);
    if (kind === 'pawn') { body(5, 30); P([[15, 32], [33, 32], [31, 28], [17, 28]]); C(24, 21, 8); }
    else if (kind === 'rook') {
      P([[15, 45], [33, 45], [32, 18], [16, 18]]);
      P([[13, 19], [35, 19], [35, 9], [31, 9], [31, 13], [27, 13], [27, 9], [21, 9], [21, 13], [17, 13], [17, 9], [13, 9]]);
    } else if (kind === 'bishop') {
      body(5, 28); P([[16, 30], [32, 30], [30, 27], [18, 27]]);
      g.fillStyle(fill, 1); g.fillEllipse(24, 18, 16, 22); g.lineStyle(2, line, 1); g.strokeEllipse(24, 18, 16, 22);
      g.lineBetween(26, 11, 21, 19); C(24, 6, 3);
    } else if (kind === 'knight') {
      P([[14, 45], [34, 45], [33, 31], [31, 18], [25, 8], [21, 6], [19, 10], [12, 18], [11, 24], [15, 26], [21, 22], [23, 27], [16, 37]]);
      g.fillStyle(line, 1); g.fillCircle(22, 14, 1.8);
      g.lineStyle(1.5, line, 1); g.lineBetween(29, 12, 32, 30);
    } else if (kind === 'queen') {
      body(8, 20);
      P([[14, 21], [34, 21], [36, 9], [30, 15], [27, 6], [24, 14], [21, 6], [18, 15], [12, 9]]);
      for (const x of [12, 21, 27, 36]) C(x, 8, 2.5); C(24, 5, 2.8);
    } else {   // king
      body(8, 20);
      P([[14, 21], [34, 21], [35, 12], [13, 12]]);
      P([[22, 13], [26, 13], [26, 8], [30, 8], [30, 4], [26, 4], [26, 0.5], [22, 0.5], [22, 4], [18, 4], [18, 8], [22, 8]]);
    }
    P([[8, 45], [40, 45], [40, 53], [8, 53]]);   // the base
  }
};
(function () {
  const foe = FoeTextures.make;
  FoeTextures.make = function (scene, id, def) {
    if (def && def.chess) {
      const W = (k, fill, line) => { if (!scene.textures.exists(k)) TextureFactory.withGraphics(scene, k, 48, 56, (g) => ChessArt.draw(g, def.chess, fill, line)); };
      W('enemy_' + id, 0xf5efe0, 0x3e2723);                  // white (also the Bestiary picture)
      W('chess_' + def.chess + '_b', 0x2b2420, 0xbcaaa4);    // black, with a light outline so it reads on dark squares
      return true;
    }
    return foe.call(this, scene, id, def);
  };
  // pieces are solid (you can't stand on their square); every other enemy keeps the normal pushable body
  const spawn = EnemyManager.prototype.spawn;
  EnemyManager.prototype.spawn = function (typeId, x, y) {
    const e = spawn.call(this, typeId, x, y);
    if (e && e.body) { e.body.setImmovable(!!(e.def && e.def.chess)); e.chess = null; }
    return e;
  };
})();

/* ---------------- the room ---------------- */
const ChessGen = {
  layout(room) {
    room.cols = 10; room.rows = 10; room.shape = null;       // 8x8 inside the walls: the room is the board
    room.layoutRows = []; for (let r = 0; r < 8; r++) room.layoutRows.push('........');
    room.chess = true;
  }
};

/* ---------------- the mixin ---------------- */
const ChessMixin = {
  setupChess() {
    this.chessG = this.add.graphics().setDepth(-9.5);          // the board (over the paper floor)
    this.chessFxG = this.add.graphics().setDepth(-8.8);        // lit squares (under the pieces)
    this.chessState = null;
    this.physics.add.collider(this.playerSprites, this.enemies.group, null, (a, b) => {
      const e = a.def ? a : b;
      return !!(e.def && e.def.chess && e.chess && !(e.chess.hop && e.chess.ms > 0));
    }, this);
    if (typeof TEST_SHAPES !== 'undefined' && !TEST_SHAPES.some((s) => s.id === 'chess'))
      TEST_SHAPES.push({ id: 'chess', name: 'Chess Board', make: (r) => { ChessGen.layout(r); r.testFight = true; } });
  },

  chessSq(c, r) { const T = this.rooms.T; return { x: (c + 1.5) * T, y: (r + 1.5) * T }; },
  chessCellOf(x, y) {
    const T = this.rooms.T, cl = (v) => Math.max(0, Math.min(7, v));
    return { c: cl(Math.floor(x / T) - 1), r: cl(Math.floor(y / T) - 1) };
  },

  chessRoom(room) {
    this.chessG.clear(); this.chessFxG.clear();
    this.chessState = null;
    if (!room || !room.chess) return;
    const g = this.chessG, T = this.rooms.T;
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const dark = (c + r) % 2 === 1;
      g.fillStyle(dark ? 0x6d5a4a : 0xf6eedf, dark ? 0.55 : 0.35);
      g.fillRect((c + 1) * T, (r + 1) * T, T, T);
    }
    g.lineStyle(4, 0x3e2723, 0.9); g.strokeRect(T, T, 8 * T, 8 * T);
  },

  // Called by startRoomFight: set up the scrambled position.
  startChess(room) {
    const S = CHESS_RULES.setup;
    const start = [{ c: 3, r: 7 }, { c: 4, r: 7 }, { c: 2, r: 7 }, { c: 5, r: 7 }];
    let i = 0;
    for (const p of this.players) if (p.alive) { const s = start[i++ % 4], q = this.chessSq(s.c, s.r); p.sprite.body.reset(q.x, q.y); }
    const taken = {};
    for (const s of start) taken[s.c + ',' + s.r] = true;
    const free = (kind, color) => {
      for (let tries = 0; tries < 200; tries++) {
        const c = Math.floor(Math.random() * 8), r = Math.floor(Math.random() * 6);   // top 6 ranks, away from you
        if (taken[c + ',' + r]) continue;
        if (kind === 'pawn' && (r === 0 || r === 7)) continue;                       // never already promoted
        if (kind === 'pawn' && color === 'w' && r <= 1) continue;
        if (r >= 5 && Math.abs(c - 3.5) < 2) continue;                                // not right next to you
        taken[c + ',' + r] = true; return { c: c, r: r };
      }
      return null;
    };
    for (const color of ['w', 'b']) for (const kind of S[color]) {
      const sq = free(kind, color);
      if (sq) this.chessPlace(kind, color, sq.c, sq.r);
    }
    this.chessState = { phase: 'rest', ms: CHESS_RULES.firstTurnMs, plan: [] };
    room.fightStarted = true;
    this.hud.showBanner('Chess Board');
  },

  chessPlace(kind, color, c, r) {
    const q = this.chessSq(c, r), e = this.enemies.spawn(CHESS_ID(kind), q.x, q.y);
    if (!e) return null;
    if (color === 'b') e.setTexture('chess_' + kind + '_b');
    e.chess = { kind: kind, color: color, c: c, r: r, ms: 0, dur: 0, fx: q.x, fy: q.y, tx: q.x, ty: q.y, hop: false, dest: null };
    return e;
  },

  chessPieces() {
    const out = [], list = this.enemies.group.getChildren();
    for (let i = 0; i < list.length; i++) { const e = list[i]; if (e.active && e.chess) out.push(e); }
    return out;
  },

  // Real chess moves for e. occ: "c,r" -> piece. (pc, pr): the square of the player it's after.
  chessMoves(e, occ, pc, pr) {
    const K = e.chess, out = [], inB = (c, r) => c >= 0 && c < 8 && r >= 0 && r < 8;
    const busy = (c, r) => { const o = occ[c + ',' + r]; return o && o !== e; };
    const add = (c, r) => out.push({ c: c, r: r, cap: c === pc && r === pr });
    if (K.kind === 'pawn') {
      const d = K.color === 'w' ? -1 : 1, r1 = K.r + d;
      const blocked = (c, r) => busy(c, r) || (c === pc && r === pr);                // a pawn can't take straight ahead
      if (inB(K.c, r1) && !blocked(K.c, r1)) {
        add(K.c, r1);
        const r2 = K.r + 2 * d;
        if (K.r === (K.color === 'w' ? 6 : 1) && inB(K.c, r2) && !blocked(K.c, r2)) add(K.c, r2);
      }
      for (const dc of [-1, 1]) if (K.c + dc === pc && r1 === pr && !busy(pc, pr)) add(pc, pr);   // takes diagonally
      return out;
    }
    const steps = {
      knight: [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]],
      king: [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]],
      rook: [[1, 0], [-1, 0], [0, 1], [0, -1]],
      bishop: [[1, 1], [1, -1], [-1, 1], [-1, -1]]
    };
    steps.queen = steps.rook.concat(steps.bishop);
    const slide = K.kind === 'rook' || K.kind === 'bishop' || K.kind === 'queen';
    for (const [dc, dr] of steps[K.kind]) {
      let c = K.c + dc, r = K.r + dr;
      while (inB(c, r) && !busy(c, r)) {
        add(c, r);
        if (!slide || (c === pc && r === pr)) break;
        c += dc; r += dr;
      }
    }
    return out;
  },

  // Pick up to CHESS_RULES.movers pieces: a piece that can land on you always wants to; the others get closer.
  chessPlan(pieces) {
    const occ = {};
    for (const e of pieces) { const K = e.chess; occ[(K.dest ? K.dest.c : K.c) + ',' + (K.dest ? K.dest.r : K.r)] = e; }
    const cands = [];
    for (const e of pieces) {
      const K = e.chess;
      if (K.ms > 0 || e.stunnedMs > 0 || e.loveUntil > 0) continue;
      const t = this.enemies.findNearestAlive(this.players, e.x, e.y, e);
      if (!t || !t.sprite) continue;
      const P = this.chessCellOf(t.sprite.x, t.sprite.y);
      const dist = (c, r) => (c - P.c) * (c - P.c) + (r - P.r) * (r - P.r);
      const here = dist(K.c, K.r);
      const moves = this.chessMoves(e, occ, P.c, P.r).map((m) => ({ m: m, s: m.cap ? 1000 : here - dist(m.c, m.r) + Math.random() * 0.8 }));
      moves.sort((a, b) => b.s - a.s);
      const good = moves.filter((x) => x.s > 0.5);
      if (good.length) cands.push({ e: e, moves: good, best: good[0].s + Math.random() });
    }
    cands.sort((a, b) => b.best - a.best);
    const plan = [], reserved = {};
    for (const cd of cands) {
      if (plan.length >= CHESS_RULES.movers) break;
      const pick = cd.moves.find((x) => !reserved[x.m.c + ',' + x.m.r]);
      if (!pick) continue;
      reserved[pick.m.c + ',' + pick.m.r] = true;
      plan.push({ e: cd.e, c: pick.m.c, r: pick.m.r, cap: pick.m.cap });
    }
    return plan;
  },

  updateChess(dt) {
    const room = this.room, S = this.chessState;
    if (!room || !room.chess || !S) return;
    const playing = this.mode === 'play', R = CHESS_RULES, T = this.rooms.T;
    const pieces = this.chessPieces();
    // pieces sit on their squares, or travel to the next one
    for (const e of pieces) {
      const K = e.chess;
      if (K.ms > 0) {
        if (playing) K.ms -= dt;
        const k = Math.min(1, 1 - Math.max(0, K.ms) / K.dur), ek = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        e.body.reset(K.fx + (K.tx - K.fx) * ek, K.fy + (K.ty - K.fy) * ek);
        e.setScale(K.hop ? 1 + 0.4 * Math.sin(Math.PI * k) : 1);
        e.setDepth(K.hop ? 6 : 0);
        if (K.ms <= 0) this.chessLand(e);
      } else {
        const q = this.chessSq(K.c, K.r);
        if (Math.abs(e.x - q.x) > 0.5 || Math.abs(e.y - q.y) > 0.5) e.body.reset(q.x, q.y);
        e.setVelocity(0, 0);
      }
    }
    if (room.fightStarted && !pieces.length && !room.chessWon) { room.chessWon = true; this.hud.showBanner('Checkmate!'); }
    // the turn
    if (playing) {
      S.ms -= dt;
      if (S.phase === 'rest' && S.ms <= 0) {
        S.plan = this.chessPlan(pieces);
        if (S.plan.length) { S.phase = 'tell'; S.ms = R.telegraphMs; } else S.ms = 300;
      } else if (S.phase === 'tell' && S.ms <= 0) {
        let longest = 0;
        for (const p of S.plan) {
          const e = p.e, K = e.chess;
          if (!e.active || !K || e.stunnedMs > 0) { p.gone = true; continue; }       // killed / stunned while lit: no move
          const q = this.chessSq(p.c, p.r);
          K.hop = K.kind === 'knight'; K.dur = K.ms = K.hop ? R.hopMs : R.slideMs;
          K.fx = e.x; K.fy = e.y; K.tx = q.x; K.ty = q.y; K.dest = { c: p.c, r: p.r };
          longest = Math.max(longest, K.dur);
        }
        S.phase = 'move'; S.ms = longest + 30;
      } else if (S.phase === 'move' && S.ms <= 0) { S.phase = 'rest'; S.ms = R.restMs; S.plan = []; }
    }
    // lit squares
    const g = this.chessFxG;
    g.clear();
    if (S.phase === 'tell' || S.phase === 'move') {
      const pulse = 0.35 + 0.2 * Math.sin(this.time.now / 90);
      for (const p of S.plan) {
        if (p.gone || !p.e.active || !p.e.chess || (S.phase === 'move' && !(p.e.chess.ms > 0))) continue;
        const x = (p.c + 1) * T, y = (p.r + 1) * T, col = p.cap ? 0xe53935 : 0xffa726;
        g.fillStyle(col, p.cap ? pulse + 0.15 : pulse); g.fillRect(x + 3, y + 3, T - 6, T - 6);
        g.lineStyle(3, col, 0.95); g.strokeRect(x + 3, y + 3, T - 6, T - 6);
        if (S.phase === 'tell') { g.lineStyle(2, col, 0.35); g.lineBetween(p.e.x, p.e.y, x + T / 2, y + T / 2); }
      }
    }
  },

  // A piece lands: anyone still on that square is hit. Pawns on the far rank become queens.
  chessLand(e) {
    const K = e.chess, q = this.chessSq(K.dest.c, K.dest.r), T = this.rooms.T;
    K.c = K.dest.c; K.r = K.dest.r; K.dest = null; K.ms = 0; K.hop = false;
    e.body.reset(q.x, q.y); e.setScale(1); e.setDepth(0);
    this.hud.addFx(q.x, q.y, 30, K.color === 'w' ? 0xf5efe0 : 0x3e2723, 220);
    const half = T / 2 + 6;
    for (const p of this.players) {
      if (!p.alive || Math.abs(p.sprite.x - q.x) > half || Math.abs(p.sprite.y - q.y) > half) continue;
      const res = p.takeHit(Math.round(CHESS_RULES.damage * e.dmgMul), q.x, q.y);
      if (res === 'parry' && this.enemies.onParry) this.enemies.onParry(p, e);
      else if (this.enemies.onPlayerHit) this.enemies.onPlayerHit(p, res, e);
      // knocked onto the nearest free square (the piece is solid); surrounded = nowhere to go
      const occ = {};
      for (const o of this.chessPieces()) occ[o.chess.c + ',' + o.chess.r] = true;
      let best = null, bd = Infinity;
      for (let dc = -1; dc <= 1; dc++) for (let dr = -1; dr <= 1; dr++) {
        const c = K.c + dc, r = K.r + dr;
        if ((!dc && !dr) || c < 0 || c > 7 || r < 0 || r > 7 || occ[c + ',' + r]) continue;
        const z = this.chessSq(c, r), d = (z.x - p.sprite.x) ** 2 + (z.y - p.sprite.y) ** 2;
        if (d < bd) { bd = d; best = z; }
      }
      if (best) {
        const dx = best.x - p.sprite.x, dy = best.y - p.sprite.y, len = Math.sqrt(dx * dx + dy * dy) || 1;
        p.shoveMs = Math.min(260, len / 420 * 1000); p.shoveX = dx / len; p.shoveY = dy / len; p.shoveSpeed = 420; p.shoveWall = 0;
      }
      this.cameras.main.shake(90, 0.004);
    }
    if (K.kind === 'pawn' && K.r === (K.color === 'w' ? 0 : 7)) {                    // promotion
      const color = K.color, c = K.c, r = K.r;
      const n = this.chessPlace('queen', color, c, r);
      if (n) { this.enemies.kill(e); this.hud.floatText(q.x, q.y - 40, 'Promoted!', '#ffd54f'); }
    }
  }
};
