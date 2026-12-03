/* catacombs.js  (v3.5, owner's designs)
   - Bone Thrower / Dark Bone Thrower (Necrotery skeletons): tougher than regular enemies (Isaac-style). They come in
     to about 6 player bodies away and throw spinning bones. Not in the normal room pools: they live in the catacombs.
   - Small catacomb rooms: a rare Necrotery room, ~75% of a normal room (11x8 tiles instead of 15x10).
   - The "Bone Catacomb": a Necrotery ending room (exit theme) full of Bone Throwers.
   - Wind Monk (Test Dungeon only): heavy and slow, hits hard on contact; every few seconds, with NO warning, a gust
     shoves every player in a huge area far away (no damage).
   - Dead Rat (id 'rat'): the Squirt's timing from The Binding of Isaac (see RAT_RULES) with a crisp dash instead of its slide,
     drawn as a dead, rotting rat. Unlike Isaac it does NOT split when it dies (owner). Rat Pups (Isaac's Dips) are their
     own enemy. Neither is in the normal room pools.
   Hooks (main.js): setupCatacomb, catacombAssign (startLevel), catacombRoom (enterRoom), updateCatacomb,
   catacombOnKill (onEnemyKilled), drawCatacombFloor (drawFloor), room.budgetMul (startRoomFight). */

/* ---------------- Isaac numbers for the Rat (= Squirt) and the Rat Pup (= Dip) ----------------
   From the game files (Repentance 1.7.9b): entities2.xml (Squirt 220.0: collisionRadius 13; Dip 217.0: radius 9),
   220.000_Squirt.anm2 (30 fps: Idle 33 frames, Attack01 40 frames with the "Slide" event at frame 36, Slide 6 frames)
   and the Squirt/Dip controllers' constants as measured from the executable by the DeathWard project
   (github.com/kambo-1st/DeathWard: assets/mechanics/dinga.mechanics + src/combat/Dips.cpp).
   Isaac runs these AIs at 30 ticks per second and moves in "native pixels per tick"; one Isaac grid tile is 40 px and
   ours is 64, so speeds are scaled by 64 / 40 = 1.6. Sizes are scaled to the player instead (Isaac 10 px -> ours 13). */
const RAT_RULES = {
  tickMs: 1000 / 30, toPx: 1.6 * 30,                // native px/tick -> our px/s
  rat: {
    idleRetention: 0.7, moveRetention: 0.95,          // per tick: momentum *= 0.95 (x0.7 more while idle)
    chance: 5, checkEvery: 5,                         // idle: every 5th tick, a 1-in-5 roll starts the attack (~0.83 s)
    attackFrames: 40, launchFrame: 36,                // Attack01: squash/stretch for 36 ticks (1.2 s), launch at 36
    impulse: 20,                                      // launch: +20 native px/tick straight at the player (960 px/s here)
    dashTicks: 15, brakeTicks: 3,                     // ours (owner: no slippery slide): 960 px/s for 0.5 s (480 px), stops in 0.1 s
    sustainForce: 0.5, sustainFrames: 10,             // the first 10 slide ticks keep pushing +0.5 along the slide
    stopSpeed: 1, slowSpeed: 3, slowRetention: 0.8,   // below 3: brakes harder (x0.8); below 1: stops -> idle
    collisionFrames: 4, collisionRetention: 0.85      // after 4 ticks scraping a wall: x0.85 more per tick
  },
  pup: {
    idleRetention: 0.8, moveRetention: 0.95, chance: 10,   // idle: 1-in-10 per tick -> a hop in a RANDOM direction
    impulseMin: 5, impulseMax: 10, stopSpeed: 1
  },
  // Attack01 squash and stretch, from the .anm2 (tick -> x scale, y scale)
  attackScale: [[0, 1, 1], [4, 0.9, 1.1], [8, 0.8, 1.2], [14, 1, 1], [16, 1.05, 0.95], [17, 1.1, 0.9], [18, 1, 1],
                [20, 1.1, 0.9], [32, 1.15, 0.85], [34, 1.12, 0.88], [36, 0.94, 1.06], [38, 1, 1]]
};

const CATA_RULES = {
  smallChance: 0.15,                                  // rare: each normal Necrotery room (not in a graveyard)
  smallCols: 11, smallRows: 8, smallBudget: 0.75      // ~75% of a 15x10 room; 75% of the enemies
};

/* ---------------- sections, themes ---------------- */
SECTION_TYPES.catacomb = {
  name: 'Catacomb', stageStyle: null,                 // never picked by Graveyard.assign; catacombAssign places them
  look: { style: 'catacomb', dark: true, bg: 0x2b2520, line: 0x3a322b, wall: 0x6d6052, block: 0xffffff, door: 0x4e342e }
};
THEMED_ROOMS.boneCatacomb = {
  name: 'Bone Catacomb', layout: 0,
  waves: [[['boneThrower', 3]], [['boneThrower', 4], ['darkBoneThrower', 2]]]   // owner: 3, then 4 + 2 dark
};
STAGE_TYPES.necrotery.themes.push('boneCatacomb');

/* ---------------- enemies ---------------- */
const BONE_THROWER = {
  ai: 'boneThrower', size: 26, maxHp: 90, speed: 110, contactDamage: 6, coins: [3, 4],
  preferredMin: 130, preferredMax: 175,               // ~6 player bodies (6 x 26 = 156 px) away
  throwRange: 300, windupMs: 450, lockMs: 150, recoverMs: 380, attackCooldownMs: 1500,
  bone: { speed: 360, damage: 12, lifetimeMs: 1700 }, eyeColor: 0xffab40
};
Object.assign(ENEMY_TYPES, {
  boneThrower: Object.assign({}, SKEL_BASE, BONE_THROWER, { name: 'Bone Thrower', cost: 3, weight: 0, color: 0xe0dccf }),
  darkBoneThrower: Object.assign({}, SKEL_BASE, BONE_THROWER, DARK, { name: 'Dark Bone Thrower', cost: 4, weight: 0, color: 0x7e6bc4 }),

  windMonk: {
    name: 'Wind Monk', ai: 'windMonk', debugOnly: true,   // owner: Test Dungeon only for now
    cost: 99, minLevel: 99, weight: 0, coins: [5, 6],
    maxHp: 220, speed: 48, speedVariance: 0.05, size: 40, color: 0x8d6e63, mass: 14,
    contactDamage: 24,                                  // heavy contact hit
    hitKnockback: 20, hitKnockbackMs: 30, contactPushback: 260, contactPushbackMs: 180,
    gust: { radius: 380, speed: 950, ms: 320, cdMs: [6000, 8000] }   // no warning, no damage, players only
  },

  rat: {
    name: 'Dead Rat', ai: 'rat', cost: 3, minLevel: 1, weight: 0, coins: [2, 3],
    maxHp: 80, speed: 1, speedVariance: 0, size: 34, color: 0x6f7560, mass: 3,   // speed unused: it slides (RAT_RULES)
    contactDamage: 8, hitKnockback: 60, hitKnockbackMs: 40, contactPushback: 180, contactPushbackMs: 150
    // owner: no Rat Pups when it dies (Isaac's Squirt splits into Dips); Rat Pups only spawn on their own
  },
  ratPup: {
    name: 'Rat Pup', ai: 'ratPup', cost: 1, minLevel: 1, weight: 0, coins: [0, 1],
    maxHp: 16, speed: 1, speedVariance: 0, size: 22, color: 0xa1887f, mass: 1,
    contactDamage: 8, hitKnockback: 120, hitKnockbackMs: 60, contactPushback: 160, contactPushbackMs: 140
  }
});

Object.assign(ENEMY_AI, {
  boneThrower(m, e, t, dt, ctx) {
    if (necroBones(m, e, dt)) return;
    const d = e.def;
    if (e.state === 'move') {
      ENEMY_AI.keepDistance(m, e, t, dt, ctx);
      if (e.hasLos && e.tdist < d.throwRange && e.attackCdMs <= 0) {
        m.setState(e, 'windup', d.windupMs); e.setVelocity(0, 0); e.fireAng = Math.atan2(e.tdy, e.tdx);
      }
      return;
    }
    e.setVelocity(0, 0);
    if (e.state === 'windup') {
      if (e.stateMs > d.lockMs) e.fireAng = Math.atan2(e.tdy, e.tdx);
      e.faceAng = e.fireAng;
      if (e.stateMs <= 0) {
        const b = d.bone, cx = Math.cos(e.fireAng), cy = Math.sin(e.fireAng);
        ctx.enemyBullets.fire(e.x + cx * 16, e.y + cy * 16, cx, cy, b.speed, Math.round(b.damage * e.dmgMul), b.lifetimeMs, e, 'bone_proj');
        m.setState(e, 'recover', d.recoverMs); e.attackCdMs = d.attackCooldownMs * (0.85 + Math.random() * 0.3);
      }
    } else if (e.state === 'recover' && e.stateMs <= 0) m.setState(e, 'move', 0);
  },

  windMonk(m, e, t, dt, ctx) {
    const G = e.def.gust;
    if (e.gustCdMs === undefined) e.gustCdMs = G.cdMs[0] * 0.5 + Math.random() * G.cdMs[0] * 0.5;
    e.gustCdMs -= dt;
    m.steer(e, t, e.spd, ctx.rooms);
    if (e.gustCdMs > 0) return;
    let any = false;
    for (let i = 0; i < ctx.players.length; i++) {
      const p = ctx.players[i];
      if (!p.alive) continue;
      const dx = p.sprite.x - e.x, dy = p.sprite.y - e.y, dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > G.radius) continue;
      any = true;
      const len = dist || 1;
      p.shoveMs = G.ms; p.shoveX = dx / len; p.shoveY = dy / len; p.shoveSpeed = G.speed; p.shoveWall = 0;
    }
    if (!any) return;                                  // waits until someone is in range
    e.gustCdMs = G.cdMs[0] + Math.random() * (G.cdMs[1] - G.cdMs[0]);
    e.gustFxMs = 420;
    if (m.scene) m.scene.cameras.main.shake(120, 0.004);
  },

  // The Squirt, tick for tick (RAT_RULES). Momentum is in Isaac units; the body moves at momentum x toPx.
  rat(m, e, t, dt, ctx) { ratTicks(m, e, dt, ctx, false, t); },
  ratPup(m, e, t, dt, ctx) { ratTicks(m, e, dt, ctx, true, t); }
});

function ratTicks(m, e, dt, ctx, pup, t) {
  const RR = RAT_RULES, P = pup ? RR.pup : RR.rat, K = RR.toPx;
  if (!e.rt) {
    e.rt = { phase: 0, frame: 0, ticks: 0, clock: 0, slide: 0, coll: 0, id: Math.floor(Math.random() * 1000) };
    e.ratBase = e.scaleX || 1;
  }
  const r = e.rt;
  // Rat Pups: knockback / pushes feed the momentum (like Isaac's external velocity). The Dead Rat ignores them.
  let mx = e.body.velocity.x / K, my = e.body.velocity.y / K;
  const bl = e.body.blocked;
  if ((bl.left && mx < 0) || (bl.right && mx > 0)) mx = 0;
  if ((bl.up && my < 0) || (bl.down && my > 0)) my = 0;
  const scraping = !bl.none;
  r.clock += dt;
  let guard = 0;
  while (r.clock >= RR.tickMs && guard++ < 6) {
    r.clock -= RR.tickMs;
    r.ticks++;
    let ret = P.moveRetention;
    if (pup) {
      if (r.phase === 0) {
        if (Math.random() < 1 / P.chance) {
          const a = Math.random() * Math.PI * 2, imp = P.impulseMin + Math.random() * (P.impulseMax - P.impulseMin);
          mx += Math.cos(a) * imp; my += Math.sin(a) * imp; r.phase = 2;
        }
        mx *= P.idleRetention; my *= P.idleRetention;
        continue;
      }
      if (Math.sqrt(mx * mx + my * my) < P.stopSpeed) r.phase = 0;
      mx *= ret; my *= ret;
      continue;
    }
    // The Dead Rat keeps Isaac's TIMING (idle roll, 36-tick swell, launch) but not its slippery slide (owner):
    // a straight dash at launch speed, a hard stop, no sliding along walls, no knockback drift.
    if (r.phase === 0) {
      if (Math.random() < 1 / P.chance && (r.ticks + r.id) % P.checkEvery === 0) { r.phase = 1; r.frame = 0; }
      mx = 0; my = 0;
    } else if (r.phase === 1) {
      r.frame++;
      mx = 0; my = 0;
      if (r.frame === P.launchFrame && t) {
        const dx = t.sprite.x - e.x, dy = t.sprite.y - e.y, len = Math.sqrt(dx * dx + dy * dy) || 1;
        r.dx = dx / len; r.dy = dy / len; r.phase = 2; r.slide = 0;
      }
    } else {
      r.slide++;
      const k = r.slide <= P.dashTicks ? 1 : 1 - (r.slide - P.dashTicks) / (P.brakeTicks + 1);
      if (k <= 0 || (r.slide > 1 && scraping)) { r.phase = 0; r.frame = 0; mx = 0; my = 0; }   // done, or hit a wall: stop
      else { mx = r.dx * P.impulse * k; my = r.dy * P.impulse * k; }
    }
    continue;
    mx *= ret; my *= ret;
  }
  e.setVelocity(mx * K, my * K);
  e.state = r.phase === 1 ? 'windup' : 'move';         // windup: flashes like every other enemy's wind-up
  // squash and stretch (Attack01 for the rat; a little wobble otherwise)
  let sx = 1, sy = 1;
  if (!pup && r.phase === 1) {
    const T = RR.attackScale;
    for (let i = 0; i < T.length; i++) if (r.frame >= T[i][0]) { sx = T[i][1]; sy = T[i][2]; }
  } else {
    const w = Math.sin((r.ticks / 33) * Math.PI * 2) * 0.03;
    sx = 1 + w; sy = 1 - w;
  }
  e.setScale(e.ratBase * sx, e.ratBase * sy);
}

/* ---------------- textures ---------------- */
(function () {
  const foe = FoeTextures.make;
  FoeTextures.make = function (scene, id, def) {
    const W = (k, w, h, fn) => { TextureFactory.withGraphics(scene, k, w, h, fn); return true; };
    if (!scene.textures.exists('bone_proj')) TextureFactory.withGraphics(scene, 'bone_proj', 26, 12, (g) => {
      g.fillStyle(0xf5f0e1, 1); g.fillRect(6, 4, 14, 4);
      g.fillCircle(5, 3.5, 3.2); g.fillCircle(5, 8.5, 3.2); g.fillCircle(21, 3.5, 3.2); g.fillCircle(21, 8.5, 3.2);
      g.lineStyle(1, 0x8d8270, 1); g.strokeRect(6, 4, 14, 4);
    });
    if (def && def.ai === 'boneThrower') return W('enemy_' + id, def.size + 12, def.size + 8, (g) => {
      NecroTextures.skeleton(g, def.size, def.dark ? 0x9b8fe0 : 0xece6d6, !!def.dark, 'none');
      const c = (def.size + 8) / 2;                     // a bone in its hand
      g.fillStyle(0xf5f0e1, 1); g.fillRect(c + 8, c - 12, 4, 12); g.fillCircle(c + 8, c - 13, 2.4); g.fillCircle(c + 12, c - 13, 2.4);
    });
    if (id === 'windMonk') return W('enemy_windMonk', 46, 46, (g) => {
      g.fillStyle(0x6d4c41, 1); g.fillCircle(23, 25, 20);                       // robe
      g.fillStyle(0xffcc80, 1); g.fillCircle(23, 17, 9);                        // bald head
      g.lineStyle(2, 0x3e2723, 1); g.strokeCircle(23, 25, 20);
      g.lineStyle(2, 0xb0bec5, 0.9); g.beginPath(); g.arc(23, 27, 13, 0.3, 2.8); g.strokePath();   // a wind swirl
    });
    if (id === 'rat') {                                // the Dead Rat: bloated, rotting, X-ed out eye
      const sz = def.size, w = sz + 18, h = sz + 8;
      return W('enemy_rat', w, h, (g) => {
        const cx = w / 2 + 3, cy = h / 2;
        g.lineStyle(2.5, 0x9e7b7b, 1); g.beginPath(); g.moveTo(cx - sz * 0.45, cy + 3);            // limp, ragged tail
        g.lineTo(cx - sz * 0.6, cy + sz * 0.22); g.lineTo(cx - sz * 0.72, cy + sz * 0.1); g.lineTo(cx - sz * 0.82, cy + sz * 0.3); g.strokePath();
        g.fillStyle(0x6f7560, 1); g.fillEllipse(cx, cy, sz, sz * 0.8);                             // grey-green fur
        g.fillStyle(0x59604c, 1); g.fillEllipse(cx - sz * 0.15, cy + sz * 0.12, sz * 0.35, sz * 0.22);   // dark mottling
        g.fillStyle(0x7d8468, 1); g.fillEllipse(cx + sz * 0.12, cy - sz * 0.18, sz * 0.3, sz * 0.16);
        g.fillStyle(0xb5545c, 1); g.fillEllipse(cx - sz * 0.05, cy + sz * 0.02, sz * 0.42, sz * 0.3);    // the rotten-open side
        g.lineStyle(1.5, 0xf0e6d2, 1);                                                                    // ribs showing
        for (let k = -1; k <= 1; k++) { g.beginPath(); g.arc(cx - sz * 0.05 + k * sz * 0.1, cy + sz * 0.02, sz * 0.1, -1.2, 1.2); g.strokePath(); }
        g.fillStyle(0x8bc34a, 0.55); g.fillCircle(cx - sz * 0.32, cy - sz * 0.05, sz * 0.07); g.fillCircle(cx + sz * 0.2, cy + sz * 0.26, sz * 0.06);   // mould
        g.fillStyle(0x7a6a6a, 1); g.fillCircle(cx + sz * 0.18, cy - sz * 0.33, sz * 0.12);           // the one ear left
        g.lineStyle(1.8, 0x1b1512, 1);                                                                     // X eye
        const ex = cx + sz * 0.3, ey = cy - sz * 0.08, r = Math.max(2, sz * 0.06);
        g.lineBetween(ex - r, ey - r, ex + r, ey + r); g.lineBetween(ex - r, ey + r, ex + r, ey - r);
        g.fillStyle(0xd9c7a0, 1); g.fillTriangle(cx + sz * 0.48, cy + 2, cx + sz * 0.42, cy + 5, cx + sz * 0.46, cy + 7);   // a tooth
        g.lineStyle(1.5, 0x3e3a30, 1); g.strokeEllipse(cx, cy, sz, sz * 0.8);
      });
    }
    if (id === 'ratPup') {
      const s = def.size, w = s + 14, h = s + 6;
      return W('enemy_' + id, w, h, (g) => {
        const cx = w / 2 + 2, cy = h / 2;
        g.lineStyle(2, 0xe8a0a8, 1); g.beginPath(); g.moveTo(cx - s * 0.45, cy + 2); g.lineTo(cx - s * 0.62, cy + s * 0.3); g.lineTo(cx - s * 0.75, cy + s * 0.12); g.strokePath();   // tail
        g.fillStyle(def.color, 1); g.fillEllipse(cx, cy, s, s * 0.78);                             // body
        g.fillStyle(0xe8a0a8, 1); g.fillCircle(cx + s * 0.18, cy - s * 0.32, s * 0.13); g.fillCircle(cx + s * 0.36, cy - s * 0.26, s * 0.13);   // ears
        g.fillStyle(0x1b1512, 1); g.fillCircle(cx + s * 0.3, cy - s * 0.08, Math.max(1.5, s * 0.06));                                          // eye
        g.fillStyle(0xe8a0a8, 1); g.fillCircle(cx + s * 0.5, cy + 1, Math.max(1.5, s * 0.06));                                                  // nose
        g.lineStyle(1.5, 0x4e342e, 1); g.strokeEllipse(cx, cy, s, s * 0.78);
      });
    }
    return foe.call(this, scene, id, def);
  };
  const make = Arcane3bTextures.make;
  Arcane3bTextures.make = function (scene) {
    make.call(this, scene);
    TextureFactory.withGraphics(scene, 'cata_pillar', 64, 64, (g) => {
      g.fillStyle(0x5d5246, 1); g.fillRect(6, 6, 52, 52);
      g.lineStyle(2, 0x3e362e, 1); g.strokeRect(6, 6, 52, 52);
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {            // skulls stacked in the pillar
        const x = 16 + c * 16, y = 17 + r * 15;
        g.fillStyle(0xe8e0cc, 1); g.fillCircle(x, y, 6); g.fillRect(x - 3.5, y + 2, 7, 5);
        g.fillStyle(0x2b2520, 1); g.fillCircle(x - 2.3, y, 1.6); g.fillCircle(x + 2.3, y, 1.6);
      }
    });
  };
  if (typeof BESTIARY_ENTRIES !== 'undefined') BESTIARY_ENTRIES.push(
    { id: 'boneThrower', enemy: 'boneThrower', tag: 'The Necrotery (catacombs)',
      desc: 'It kept the bones of everyone it ever hit. It wants to give them back.',
      abilities: (d) => ['Comes in close (about 6 bodies away) and throws spinning bones: ' + d.bone.damage + '.', 'Tougher than a normal skeleton: ' + d.maxHp + ' HP.'] },
    { id: 'darkBoneThrower', enemy: 'darkBoneThrower', tag: 'The Necrotery (catacombs)',
      desc: 'Purple bones, still throwing.',
      abilities: (d) => ['Throws spinning bones: ' + d.bone.damage + '.', 'Falls into a pile of bones and gets back up.'] },
    { id: 'rat', enemy: 'rat', tag: 'Rare',
      desc: 'Bloated and rotten. It puffs itself up... then it\'s on top of you.',
      abilities: (d) => ['Swells for about a second, then slides straight at you, fast.', 'Slows to a stop, rests, and does it again.'] },
    { id: 'ratPup', enemy: 'ratPup', tag: 'Rare',
      desc: 'Small, twitchy, everywhere.',
      abilities: (d) => ['Darts around in random directions.'] }
  );
})();

/* ---------------- room layouts ---------------- */
const CatacombGen = {
  // pillars of skulls, keeping the cross through the doors clear
  layout(room, cols, rows) {
    const iw = cols - 2, ih = rows - 2, mcI = Math.floor(cols / 2) - 1, mrI = Math.floor(rows / 2) - 1, g = [];
    for (let r = 0; r < ih; r++) g.push(new Array(iw).fill('.'));
    const clear = (c, r) => (r >= mrI - 1 && r <= mrI) || (c >= mcI - 1 && c <= mcI + 1);
    const spots = cols <= 11 ? [[1, 1], [iw - 2, 1], [1, ih - 2], [iw - 2, ih - 2]]
                             : [[2, 1], [iw - 3, 1], [2, ih - 2], [iw - 3, ih - 2], [Math.floor(iw / 4), mrI + 2], [iw - 1 - Math.floor(iw / 4), mrI - 3]];
    for (const [c, r] of spots) if (c >= 0 && r >= 0 && c < iw && r < ih && !clear(c, r)) g[r][c] = '#';
    room.cols = cols; room.rows = rows; room.shape = null;
    room.layoutRows = g.map((x) => x.join(''));
    room.section = 'catacomb';
  },
  assign(map, scene, st) {
    if (!st.look || st.look.style !== 'necro') return;
    for (let i = 0; i < map.rooms.length; i++) {
      const r = map.rooms[i];
      if (r.type === 'exit' && r.theme === 'boneCatacomb') { this.layout(r, 15, 10); continue; }
      if (r.type !== 'normal' || r.section || Math.random() >= CATA_RULES.smallChance) continue;
      this.layout(r, CATA_RULES.smallCols, CATA_RULES.smallRows);
      r.small = true; r.budgetMul = CATA_RULES.smallBudget;
    }
  }
};

/* ---------------- the mixin ---------------- */
const CatacombMixin = {
  setupCatacomb() {
    this.cataDecoG = this.add.graphics().setDepth(1);
    this.cataFxG = this.add.graphics().setDepth(84);
  },
  catacombAssign(map, st) { CatacombGen.assign(map, this, st); },

  catacombRoom(room) {
    this.cataDecoG.clear();
    if (!room || room.section !== 'catacomb') return;
    this.rooms.blocks.getChildren().forEach((b) => { if (b.texture.key !== 'wall') { b.setTexture('cata_pillar'); b.clearTint(); } });
    // skulls in niches along the top and bottom walls
    const g = this.cataDecoG, W = this.rooms.W, H = this.rooms.H, T = this.rooms.T;
    for (let x = T * 1.5; x < W - T; x += T) {
      if (Math.abs(x - W / 2) < T * 1.6) continue;
      for (const y of [T * 0.5, H - T * 0.5]) {
        g.fillStyle(0x1b1512, 0.9); g.fillRoundedRect(x - 14, y - 12, 28, 24, 8);
        g.fillStyle(0xe8e0cc, 1); g.fillCircle(x, y - 1, 7); g.fillRect(x - 4, y + 3, 8, 5);
        g.fillStyle(0x1b1512, 1); g.fillCircle(x - 2.6, y - 1, 1.8); g.fillCircle(x + 2.6, y - 1, 1.8);
      }
    }
  },

  drawCatacombFloor(g, W, H, look) {
    const rnd = this.floorRandom(W, H);
    for (let y = 0, row = 0; y < H; y += 40, row++) for (let x = (row % 2) * 30 - 30; x < W; x += 60) {
      g.fillStyle(rnd() < 0.5 ? 0x352d27 : 0x3a312a, 1); g.fillRect(x + 2, y + 2, 56, 36);
    }
    for (let k = 0; k < Math.floor(W * H / 9000); k++) {              // scattered bones and skull fragments
      const x = rnd() * W, y = rnd() * H, a = rnd() * Math.PI;
      g.lineStyle(3, 0xcfc6b0, 0.55); g.lineBetween(x - Math.cos(a) * 7, y - Math.sin(a) * 7, x + Math.cos(a) * 7, y + Math.sin(a) * 7);
      if (rnd() < 0.25) { g.fillStyle(0xd7cfb8, 0.5); g.fillCircle(x + 10, y + 6, 4); }
    }
  },

  // the Rat splits when it dies
  catacombOnKill(e) {
    const d = e.def;
    if (!d || !d.splitInto) return;
    const off = 16;
    for (const s of [-1, 1]) {
      const c = this.enemies.spawn(d.splitInto, e.x + s * off, e.y);
      if (c) { c.attackCdMs = 0; }
    }
  },

  updateCatacomb(dt) {
    const g = this.cataFxG;
    g.clear();
    // spinning bones
    const bl = this.enemyBullets.group.getChildren();
    for (let i = 0; i < bl.length; i++) { const b = bl[i]; if (b.active && b.texture.key === 'bone_proj') b.rotation += dt * 0.022; }
    const list = this.enemies.group.getChildren();
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      if (!e.active || !e.def) continue;
      if (e.def.ai === 'boneThrower' && e.state === 'windup') {       // telegraph: bone raised + aim line
        const locked = e.stateMs <= e.def.lockMs;
        g.lineStyle(locked ? 3 : 1.5, 0xffab40, locked ? 0.8 : 0.45);
        g.lineBetween(e.x, e.y, e.x + Math.cos(e.fireAng) * 120, e.y + Math.sin(e.fireAng) * 120);
        g.fillStyle(0xf5f0e1, 1); g.fillRect(e.x + 8, e.y - 26, 4, 12);
      }
      if (e.typeId === 'rat') {                                          // flies buzzing around the Dead Rat
        const t = this.time.now / 1000;
        g.fillStyle(0x212121, 0.9);
        for (let k = 0; k < 3; k++) { const a = t * (3 + k) + k * 2.1; g.fillCircle(e.x + Math.cos(a) * (16 + k * 4), e.y - 8 + Math.sin(a * 1.3) * (10 + k * 3), 1.6); }
      }
      if (e.typeId === 'windMonk' && e.gustFxMs > 0) {                // the gust (after the fact: no warning by design)
        e.gustFxMs -= dt;
        const k = 1 - e.gustFxMs / 420, R = e.def.gust.radius * k;
        g.lineStyle(4, 0xcfd8dc, 0.7 * (1 - k)); g.strokeCircle(e.x, e.y, R);
        for (let a = 0; a < 12; a++) { const an = a * Math.PI / 6 + k; g.lineBetween(e.x + Math.cos(an) * R * 0.7, e.y + Math.sin(an) * R * 0.7, e.x + Math.cos(an) * R, e.y + Math.sin(an) * R); }
      }
    }
  }
};
