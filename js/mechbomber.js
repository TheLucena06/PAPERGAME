/* mechbomber.js  (v3.6.5, owner's design) – Mechanical Bomber, Elite Mechanical Bomber and their bomb heads.
   - Mechanical Bomber: an upgraded Bomber (steampunk contraption with a bomb for a head). Throws 2 bombs at a time.
   - Elite Mechanical Bomber (one per room, like the Pyre Warlock): every bomb leaves fire on the ground; every third
     throw is 4 bombs.
   - When either one is destroyed, its bomb head pops off and chases you very fast, exploding on impact (no fire).
     Melee dash-attack into it (attack during / right after a dash, melee weapon) = parry: the head is batted far away
     toward your aim and explodes there. Or destroy it (20 HP): it fizzles out harmlessly (owner, v3.6.5b).
   Not in any stage yet (where they spawn is up to the owner): spawn them from the Test Dungeon.
   No main.js hooks: enemy fire lives on the HazardManager (update / clear / HUD drawing are wrapped here).
   Numbers marked PLACEHOLDER are for the owner to tune. */

const MECH_BOMB = { flightMs: 600, hitRadius: 26, directDamage: 16, fuseMs: 1400, radius: 80, damage: 20 };   // = the Bomber's
const MECH_RULES = {
  spreadRadius: 85,                                   // extra bombs land this far around you
  fire: { r: 55, ms: 4000, tickMs: 250, burnMs: 2500, burnTick: 3 },   // PLACEHOLDER: elite floor fire (burns while you stand in it)
  eliteBigEvery: 3, eliteBigCount: 4,                 // owner: every third throw = 4 bombs
  head: {
    popMs: 450,          // it pops off the body first (you can see it coming)
    lifeMs: 5000,        // PLACEHOLDER: then it chases for this long and explodes wherever it is
    radius: 75, damage: 28,                           // PLACEHOLDER: the explosion
    parrySpeed: 760, parryMs: 650, parryDamage: 28    // PLACEHOLDER: batted away; explodes on a wall / enemy / after parryMs
  }
};

Object.assign(ENEMY_TYPES, {
  mechBomber: {
    name: 'Mechanical Bomber', ai: 'mechBomber',
    cost: 5, minLevel: 1, postBoss: 1, weight: 0, coins: [5, 6],          // PLACEHOLDER: no stage spawns it yet
    maxHp: 90, speed: 75, speedVariance: 0.1, size: 30, color: 0xb08d57, mass: 3,
    contactDamage: 6, hitKnockback: 80, hitKnockbackMs: 50, contactPushback: 200, contactPushbackMs: 160,
    preferredMin: 200, preferredMax: 360,
    windupMs: 500, recoverMs: 450, attackCooldownMs: 2200,
    bombs: 2, bomb: MECH_BOMB, head: 'bombHead'
  },
  eliteMechBomber: {
    name: 'Elite Mechanical Bomber', ai: 'mechBomber', elite: true,
    cost: 7, minLevel: 1, postBoss: 1, weight: 0, coins: [9, 11],
    maxHp: 200, speed: 75, speedVariance: 0.05, size: 34, color: 0x8d3b1f, mass: 4,
    contactDamage: 8, hitKnockback: 50, hitKnockbackMs: 40, contactPushback: 200, contactPushbackMs: 160,
    preferredMin: 220, preferredMax: 380,
    windupMs: 550, recoverMs: 500, attackCooldownMs: 2200,
    bombs: 2, bomb: Object.assign({}, MECH_BOMB, { fire: MECH_RULES.fire }), head: 'bombHead', bigEvery: MECH_RULES.eliteBigEvery, bigCount: MECH_RULES.eliteBigCount
  },
  bombHead: {
    name: 'Bomb Head', ai: 'bombHead', bombHead: true,
    cost: 0, minLevel: 1, weight: 0, coins: [0, 0],
    maxHp: 20, speed: 270, speedVariance: 0, size: 22, color: 0x263238, mass: 1,  // PLACEHOLDER: 20 HP, faster than you walk
    contactDamage: 0, hitKnockback: 0, hitKnockbackMs: 0, contactPushback: 0, contactPushbackMs: 0
  }
});

Object.assign(ENEMY_AI, {
  mechBomber(m, e, t, dt, ctx) {
    const d = e.def;
    if (e.state === 'move') {
      const inRange = ENEMY_AI.keepDistance(m, e, t, dt, ctx);
      if (inRange && e.attackCdMs <= 0) { m.setState(e, 'windup', d.windupMs); e.setVelocity(0, 0); }
      return;
    }
    e.setVelocity(0, 0);
    if (e.state === 'windup' && e.stateMs <= 0) {
      e.mechThrows = (e.mechThrows || 0) + 1;
      const n = d.bigEvery && e.mechThrows % d.bigEvery === 0 ? d.bigCount : d.bombs;
      const tx = t.sprite.x, ty = t.sprite.y, b = t.sprite.body;
      const moving = b && (Math.abs(b.velocity.x) + Math.abs(b.velocity.y) > 30);
      const a0 = moving ? Math.atan2(b.velocity.y, b.velocity.x) : Math.random() * Math.PI * 2;   // the 2nd bomb leads you
      if (ctx.hazards) for (let i = 0; i < n; i++) {
        const a = a0 + (i - 1) * (Math.PI * 2 / Math.max(1, n - 1)), r = i === 0 ? 0 : MECH_RULES.spreadRadius;
        ctx.hazards.lobBomb(e.x, e.y, tx + Math.cos(a) * r, ty + Math.sin(a) * r, d.bomb, e.dmgMul, e);
      }
      m.setState(e, 'recover', d.recoverMs);
      e.attackCdMs = d.attackCooldownMs * (0.8 + Math.random() * 0.4);
    } else if (e.state === 'recover' && e.stateMs <= 0) {
      m.setState(e, 'move', 0);
    }
  },

  // The head: pops off, chases, explodes on you. Parried: flies off toward your aim and explodes there.
  bombHead(m, e, t, dt, ctx) {
    const H = MECH_RULES.head, sc = m.scene, now = sc.time.now;
    if (e.state === 'move') { m.setState(e, 'pop', H.popMs); e.headEnd = now + H.popMs + H.lifeMs; }
    if (e.state === 'pop') {
      e.setVelocity(0, 0);
      e.setScale(1 + 0.35 * Math.sin(Math.PI * (1 - Math.max(0, e.stateMs) / H.popMs)));
      if (e.stateMs <= 0) { e.setScale(1); m.setState(e, 'chase', 0); }
      return;
    }
    if (e.state === 'flung') {
      const blocked = !e.body.blocked.none;
      let hitFoe = false;
      const list = m.targets();
      for (let i = 0; i < list.length && !hitFoe; i++) {
        const o = list[i];
        if (o === e || !o.active || !o.def || o.def.bombHead) continue;
        const dx = o.x - e.x, dy = o.y - e.y, r = (o.def.size || 24) / 2 + 12;
        if (dx * dx + dy * dy < r * r) hitFoe = true;
      }
      if (blocked || hitFoe || e.stateMs <= 0) MechBomb.explodeHead(m, e, true);
      return;
    }
    // chase
    if (now >= e.headEnd) { MechBomb.explodeHead(m, e, false); return; }
    e.setTint(Math.floor(now / (e.headEnd - now < 1500 ? 70 : 160)) % 2 ? 0xff5252 : 0xffffff);
    for (let i = 0; i < ctx.players.length; i++) {
      const p = ctx.players[i];
      if (!p.alive) continue;
      const dx = p.sprite.x - e.x, dy = p.sprite.y - e.y, r = e.def.size / 2 + p.stats.size / 2 + 4;
      if (dx * dx + dy * dy > r * r) continue;
      if (MechBomb.canParry(p)) { MechBomb.parry(m, e, p); return; }            // PARRY
      MechBomb.explodeHead(m, e, false);
      return;
    }
    m.steer(e, t, e.spd, ctx.rooms);
  }
});

const MechBomb = {
  canParry(p) { const wd = p.weapon && p.weapon.def; return !!(p.alive && wd && wd.class === 'melee' && p.reflectMs > 0 && p.input.attack); },
  parry(m, e, p) {
    const H = MECH_RULES.head, sc = m.scene, ax = p.input.aimX, ay = p.input.aimY, len = Math.sqrt(ax * ax + ay * ay) || 1;
    e.setVelocity(ax / len * H.parrySpeed, ay / len * H.parrySpeed);
    e.parriedBy = p;
    m.setState(e, 'flung', H.parryMs);
    e.clearTint();
    if (sc.hud) { sc.hud.floatText(e.x, e.y - 30, 'Parry!', '#ffd54f'); sc.hud.addFx(e.x, e.y, 30, 0xffd54f, 220); }
    sc.cameras.main.shake(80, 0.005);
  },
  // parried = it hurts enemies (not you); otherwise it hurts players
  explodeHead(m, e, parried) {
    const H = MECH_RULES.head, sc = m.scene, x = e.x, y = e.y;
    e.state = 'boom';                                                    // (not "defused")
    m.kill(e);
    if (sc.hud) sc.hud.addFx(x, y, H.radius, 0xff7043, 320);
    sc.cameras.main.shake(130, 0.005);
    if (!parried) { if (sc.hazards) sc.hazards.damagePlayers(x, y, H.radius, Math.round(H.damage * e.dmgMul), e); return; }
    const list = m.targets(), p = e.parriedBy;
    for (let i = 0; i < list.length; i++) {
      const o = list[i];
      if (!o.active || !o.def || o.def.bombHead) continue;
      const dx = o.x - x, dy = o.y - y, r = H.radius + (o.def.size || 24) / 2;
      if (dx * dx + dy * dy > r * r) continue;
      const len = Math.sqrt(dx * dx + dy * dy) || 1;
      sc.hitEnemy(o, H.parryDamage, dx / len, dy / len, 200, 120, p, 'aoe');
    }
  },

  // Elite fire on the floor (kept on the HazardManager: hz.efires)
  addFire(hz, x, y, f) {
    if (hz.scene.rooms && hz.scene.rooms.solidAt(x, y)) return;
    hz.efires.push({ x: x, y: y, r: f.r, ms: f.ms, total: f.ms, tick: 0, f: f, seed: Math.random() * 10 });
    if (hz.efires.length > 16) hz.efires.shift();
  },
  updateFires(hz, dt) {
    for (let i = hz.efires.length - 1; i >= 0; i--) {
      const q = hz.efires[i];
      q.ms -= dt;
      if (q.ms <= 0) { hz.efires.splice(i, 1); continue; }
      q.tick -= dt;
      if (q.tick > 0) continue;
      q.tick += q.f.tickMs;
      for (let k = 0; k < hz.players.length; k++) {
        const p = hz.players[k];
        if (!p.alive || p.isDashing()) continue;
        const dx = p.sprite.x - q.x, dy = p.sprite.y - q.y, rr = q.r + p.stats.size / 2;
        if (dx * dx + dy * dy <= rr * rr) p.applyBurn(q.f.burnMs, q.f.burnTick);
      }
    }
  },
  drawFires(hz, fg, now) {
    for (let i = 0; i < hz.efires.length; i++) {
      const q = hz.efires[i], k = Math.min(1, q.ms / 500, (q.total - q.ms) / 200 + 0.2);
      fg.fillStyle(0xff3d00, 0.22 * k); fg.fillCircle(q.x, q.y, q.r);
      fg.fillStyle(0xffab40, 0.3 * k); fg.fillCircle(q.x, q.y, q.r * 0.55);
      for (let j = 0; j < 6; j++) {                                  // flickering flames
        const a = q.seed + j * 1.05, rr = q.r * (0.35 + 0.45 * ((j * 37) % 10) / 10);
        const fx = q.x + Math.cos(a) * rr, fy = q.y + Math.sin(a) * rr, h = 10 + 6 * Math.sin(now / 90 + j + q.seed);
        fg.fillStyle(j % 2 ? 0xff6d00 : 0xffd180, 0.8 * k);
        fg.fillTriangle(fx - 5, fy + 3, fx + 5, fy + 3, fx, fy - h);
      }
    }
  }
};

/* ---------------- hooks into existing systems ---------------- */
(function () {
  // the head pops off when the body is destroyed
  const die = EnemyManager.prototype.die;
  EnemyManager.prototype.die = function (e) {
    const head = e.def && e.def.head, x = e.x, y = e.y - 10;
    die.call(this, e);
    if (head) this.spawn(head, x, y);
  };
  // a melee DASH-ATTACK that hits the head = the parry (not damage); any other hit hurts it
  const damage = EnemyManager.prototype.damage;
  EnemyManager.prototype.damage = function (e, amount, dirX, dirY, kb, kbMs) {
    if (e.def && e.def.bombHead) {
      if (e.state === 'flung') return false;
      const ps = this.scene ? this.scene.players : [];
      for (const p of ps) {
        if (!MechBomb.canParry(p)) continue;
        const dx = p.sprite.x - e.x, dy = p.sprite.y - e.y;
        if (dx * dx + dy * dy < 120 * 120) { MechBomb.parry(this, e, p); return false; }
      }
    }
    return damage.call(this, e, amount, dirX, dirY, kb, kbMs);
  };
  // destroying the head defuses it: a harmless puff of smoke (no coins: def.coins [0, 0])
  const kill = EnemyManager.prototype.kill;
  EnemyManager.prototype.kill = function (e) {
    if (e.def && e.def.bombHead && e.state !== 'boom' && e.active && e.hp <= 0 && this.scene && this.scene.hud) {
      this.scene.hud.addFx(e.x, e.y, 26, 0x9e9e9e, 260);
      this.scene.hud.floatText(e.x, e.y - 24, 'Defused', '#9e9e9e');
    }
    if (e.def && e.def.bombHead) { e.clearTint(); e.setScale(1); }
    return kill.call(this, e);
  };
  // elite fire: bombs with def.fire leave a fire where they explode
  const hzInit = HazardManager.prototype.clear;
  HazardManager.prototype.clear = function () { hzInit.call(this); this.efires = []; };
  const explode = HazardManager.prototype.explode;
  HazardManager.prototype.explode = function (h) {
    const f = h.def && h.def.fire, x = h.x, y = h.y;
    explode.call(this, h);
    if (f) { if (!this.efires) this.efires = []; MechBomb.addFire(this, x, y, f); }
  };
  const update = HazardManager.prototype.update;
  HazardManager.prototype.update = function (dt) {
    update.call(this, dt);
    if (this.efires && this.efires.length) MechBomb.updateFires(this, dt);
  };
  const draw = Hud.prototype.drawHazards;
  Hud.prototype.drawHazards = function (hz, fg, g, now) {
    if (hz.efires && hz.efires.length) MechBomb.drawFires(hz, fg, now);
    draw.call(this, hz, fg, g, now);
  };

  // textures
  const foe = FoeTextures.make;
  FoeTextures.make = function (scene, id, def) {
    const W = (k, w, h, fn) => { TextureFactory.withGraphics(scene, k, w, h, fn); return true; };
    if (id === 'mechBomber') return W('enemy_mechBomber', 44, 50, (g) => MechArt.body(g, 0xb08d57, 0x6d4c41, 0x4fc3f7, false));
    if (id === 'eliteMechBomber') return W('enemy_eliteMechBomber', 48, 54, (g) => MechArt.body(g, 0x8d3b1f, 0x3e2723, 0xff6d00, true));
    if (id === 'bombHead') return W('enemy_bombHead', 30, 32, (g) => MechArt.head(g, 15, 18, 11, false));
    return foe.call(this, scene, id, def);
  };
})();

const MechArt = {
  // a brass (or copper) boiler on two piston legs, gear on the side, chimney, bomb for a head
  body(g, metal, dark, glow, elite) {
    const s = elite ? 1.08 : 1, X = (v) => v * s, Y = (v) => v * s;
    g.fillStyle(dark, 1); g.fillRect(X(12), Y(40), X(5), Y(8)); g.fillRect(X(27), Y(40), X(5), Y(8));       // piston legs
    g.fillStyle(0x424242, 1); g.fillRoundedRect(X(8), Y(46), X(11), Y(4), 2); g.fillRoundedRect(X(25), Y(46), X(11), Y(4), 2);
    g.fillStyle(metal, 1); g.fillRoundedRect(X(6), Y(20), X(32), Y(22), 5);                                 // boiler
    g.lineStyle(2, dark, 1); g.strokeRoundedRect(X(6), Y(20), X(32), Y(22), 5);
    g.fillStyle(dark, 1); for (const x of [10, 16, 22, 28, 34]) g.fillCircle(X(x), Y(23), 1.3);          // rivets
    g.fillStyle(glow, elite ? 1 : 0.9); g.fillRoundedRect(X(14), Y(29), X(16), Y(7), 2);                   // gauge / vents
    g.lineStyle(1.5, dark, 1); g.strokeRoundedRect(X(14), Y(29), X(16), Y(7), 2);
    if (elite) { g.lineStyle(1.5, 0x3e2723, 1); for (const x of [18, 22, 26]) g.lineBetween(X(x), Y(29), X(x), Y(36)); }
    g.fillStyle(0x9e9e9e, 1); g.fillCircle(X(38), Y(32), X(5));                                             // gear
    g.fillStyle(0x616161, 1); for (let k = 0; k < 6; k++) { const a = k * 1.047; g.fillCircle(X(38) + Math.cos(a) * X(5.5), Y(32) + Math.sin(a) * X(5.5), 1.6); }
    g.fillStyle(dark, 1); g.fillCircle(X(38), Y(32), 1.8);
    g.fillStyle(dark, 1); g.fillRect(X(31), Y(12), X(4), Y(9));                                             // chimney
    g.fillStyle(0x9e9e9e, 0.7); g.fillCircle(X(34), Y(9), 2.5); g.fillCircle(X(37), Y(6), 2);
    this.head(g, X(19), Y(13), X(10), elite);
  },
  head(g, x, y, r, elite) {
    g.fillStyle(0x263238, 1); g.fillCircle(x, y, r);                                                         // the bomb
    g.fillStyle(0x546e7a, 1); g.fillCircle(x - r * 0.35, y - r * 0.35, r * 0.28);                          // shine
    g.fillStyle(elite ? 0xd32f2f : 0x8d6e63, 1); g.fillRect(x - r, y - 1.5, r * 2, 3);                     // band
    g.fillStyle(0xffd54f, 1); g.fillCircle(x - r * 0.38, y + r * 0.3, 2); g.fillCircle(x + r * 0.38, y + r * 0.3, 2);   // goggle eyes
    g.lineStyle(2, 0x5d4037, 1); g.lineBetween(x + r * 0.5, y - r * 0.85, x + r * 0.9, y - r * 1.4);        // fuse
    g.fillStyle(0xff7043, 1); g.fillCircle(x + r * 0.95, y - r * 1.45, 2.6);
    g.fillStyle(0xffeb3b, 1); g.fillCircle(x + r * 0.95, y - r * 1.45, 1.2);
  }
};
