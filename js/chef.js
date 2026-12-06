/* chef.js  (v3.6.9, owner's design: the Castle mid-boss "Royal Chef", ROADMAP Phase 6)
   A kitchen fight (Test Dungeon "Bosses" for now; the Castle isn't built yet).
   The Chef:
   - Knife: very high close-range damage (a quick double slash). Don't stand next to him for free.
   - Oven fire lines: the oven in the top wall shoots 3 lines of fire at you (the lanes light up first); the floor keeps
     burning where they went.
   - Falling pans: pans drop from the ceiling (a growing shadow shows where). Then they lie on the floor for a moment.
     MELEE: dash-attack a pan (when it lands or while it lies there) and it flies into the Chef: he's stunned (open to
     melee hits) and hurt.
   - Pan guard: sometimes he raises a big pan and blocks attacks from far away (ranged). RANGED: keep shooting the pan;
     after a few shots it's knocked down onto his head: he's stunned.
   - Clap: calls a new wave of his crew.
   His crew (also meant for the Castle's kitchen wing): Kitchen Hand (runs up, stops, knife swing), Sous Chef (two heavy
   pans: clap = slowing shockwave, smacked between them up close = big damage + stun), Waiter (silver platter blocks
   hits from the front; throws it once (it doesn't come back) and is open from then on).
   Not built: the Butcher (needs the owner's design). All numbers are PLACEHOLDERS. */

const CHEF_RULES = {
  knife: { range: 100, tellMs: 330, arcDeg: 120, radius: 88, damage: 34, gapMs: 180, slashes: 2, recoverMs: 600, cdMs: 900 },
  guard: { minDist: 200, ms: 2600, cdMs: 6500, farPx: 150, hitsToDrop: 4, stunMs: 2500 },
  oven: { firstMs: 4000, everyMs: 9000, lanes: 3, spreadDeg: 20, tellMs: 900, width: 56, damage: 18, burnMs: 2500, burnTick: 3,
          burstMs: 280, fireR: 34, fireMs: 3000, fireGap: 100 },
  pans: { firstMs: 2500, everyMs: 7000, count: 3, fallMs: 1000, radius: 42, damage: 16, lieMs: 1800, flySpeed: 760,
          hitDamage: 40, stunMs: 2500 },
  clap: { firstMs: 6000, everyMs: 16000, tellMs: 650, maxCrew: 4,
          waves: [[['kitchenHand', 2], ['sousChef', 1]], [['kitchenHand', 2], ['waiter', 1]], [['waiter', 1], ['sousChef', 1], ['kitchenHand', 1]]] },
  fire: { tickMs: 250 },
  hand: { range: 62, tellMs: 350, arcDeg: 100, radius: 66, damage: 12, recoverMs: 450, cdMs: 900 },
  sous: { range: 210, keep: 110, tellMs: 650, ring: 170, damage: 6, slowPct: 0.4, slowMs: 2000, smackR: 62, smackDamage: 30,
          stunMs: 800, recoverMs: 700, cdMs: 2200 },
  waiter: { keep: 150, throwRange: 320, tellMs: 500, speed: 520, damage: 18, recoverMs: 500, chaseMul: 1.3 }
};

Object.assign(ENEMY_TYPES, {
  royalChef: {
    name: 'The Royal Chef', ai: 'royalChef',
    boss: { arena: [17, 12], defeatCoins: 45 },
    cost: 0, weight: 0, coins: [0, 0],
    maxHp: 2400, speed: 85, speedVariance: 0, size: 44, color: 0xfafafa, mass: 30,
    contactDamage: 0, hitKnockback: 0, hitKnockbackMs: 0, contactPushback: 220, contactPushbackMs: 160
  },
  kitchenHand: {
    name: 'Kitchen Hand', ai: 'kitchenHand', chefCrew: true,
    cost: 2, minLevel: 1, postBoss: 1, weight: 0, coins: [1, 2],
    maxHp: 45, speed: 150, speedVariance: 0.1, size: 24, color: 0xeeeeee, mass: 1,
    contactDamage: 0, hitKnockback: 150, hitKnockbackMs: 80, contactPushback: 200, contactPushbackMs: 160
  },
  sousChef: {
    name: 'Sous Chef', ai: 'sousChef', chefCrew: true,
    cost: 4, minLevel: 1, postBoss: 1, weight: 0, coins: [3, 4],
    maxHp: 120, speed: 80, speedVariance: 0.05, size: 30, color: 0xeeeeee, mass: 4,
    contactDamage: 6, hitKnockback: 60, hitKnockbackMs: 40, contactPushback: 200, contactPushbackMs: 160
  },
  waiter: {
    name: 'Waiter', ai: 'waiter', chefCrew: true,
    cost: 3, minLevel: 1, postBoss: 1, weight: 0, coins: [2, 3],
    maxHp: 80, speed: 100, speedVariance: 0.05, size: 26, color: 0x212121, mass: 2,
    contactDamage: 8, hitKnockback: 90, hitKnockbackMs: 50, contactPushback: 200, contactPushbackMs: 160,
    shield: { arcDeg: 130, blockMul: 0 }                     // the platter (gone after he throws it)
  }
});

// Player stun (shared with castleguard.js; whichever file loads first installs it once)
var PlayerStun = window.PlayerStun || (function () {
  const update = Player.prototype.update;
  Player.prototype.update = function (dt, ctx) {
    if (this.stunMs > 0) {
      this.stunMs -= dt;
      const i = this.input;
      i.moveX = 0; i.moveY = 0; i.attack = false; i.attackPressed = false; i.dash = false;
      i.swap = false; i.skill1 = false; i.skill2 = false; i.consumable = false;
      PlayerStun.stars(this, this.stunMs > 0);
    } else if (this.stunStars) PlayerStun.stars(this, false);
    return update.call(this, dt, ctx);
  };
  return {
    stun(p, ms, sc) {
      p.stunMs = Math.max(p.stunMs || 0, ms);
      p.rootMs = Math.max(p.rootMs || 0, ms);
      if (sc && sc.hud) sc.hud.floatText(p.sprite.x, p.sprite.y - 44, 'Stunned!', '#ffd54f');
    },
    stars(p, on) {
      if (!on || !p.alive) { if (p.stunStars) { for (const st of p.stunStars) st.destroy(); p.stunStars = null; } return; }
      const sc = p.sprite.scene, now = sc.time.now;
      if (!p.stunStars) p.stunStars = [0, 1, 2].map(() => sc.add.circle(0, 0, 3.5, 0xffd54f).setDepth(90));
      p.stunStars.forEach((st, k) => { const a = now / 180 + k * 2.09; st.setPosition(p.sprite.x + Math.cos(a) * 16, p.sprite.y - 30 + Math.sin(a) * 5); });
    }
  };
})();

const ChefHit = {
  hurt(m, e, p, dmg) {
    const res = p.takeHit(Math.round(dmg * e.dmgMul), e.x, e.y);
    if (res === 'parry') { if (e.active && m.onParry) m.onParry(p, e); return false; }
    if (m.onPlayerHit) m.onPlayerHit(p, res, e);
    return res === 'hit' || res === 'block';
  },
  arc(m, e, ang, arcDeg, r, dmg, ctx) {
    const out = [], half = arcDeg * Math.PI / 360;
    for (const p of ctx.players) {
      if (!p.alive) continue;
      const dx = p.sprite.x - e.x, dy = p.sprite.y - e.y, d = Math.sqrt(dx * dx + dy * dy);
      if (d > r + p.stats.size / 2) continue;
      let da = Math.atan2(dy, dx) - ang; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
      if (d > p.stats.size && Math.abs(da) > half) continue;
      if (this.hurt(m, e, p, dmg)) out.push(p);
    }
    return out;
  },
  // the designed stun (pans): bosses normally shrug stuns off after 0.25 s, this one is meant to land in full
  daze(m, e, ms) { m.setState(e, 'move', 0); e.stunnedMs = Math.max(e.stunnedMs || 0, ms); e.setVelocity(0, 0); },
  turn(a, b, max) { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + Math.max(-max, Math.min(max, d)); },
  crewAlive(m) { let n = 0; const l = m.group.getChildren(); for (let i = 0; i < l.length; i++) if (l[i].active && l[i].def && l[i].def.chefCrew) n++; return n; }
};

/* ---------------- AI ---------------- */
Object.assign(ENEMY_AI, {
  royalChef(m, e, t, dt, ctx) {
    const C = CHEF_RULES, sc = m.scene, aim = Math.atan2(e.tdy, e.tdx);
    if (e.chefInit !== true) {
      e.chefInit = true; e.cAng = aim; e.ovenMs = C.oven.firstMs; e.panMs = C.pans.firstMs; e.clapMs = C.clap.firstMs; e.guardCd = 3000; e.panHits = 0;
    }
    e.ovenMs -= dt; e.panMs -= dt; e.clapMs -= dt; e.guardCd -= dt;
    switch (e.state) {
      case 'move':
        e.cAng = ChefHit.turn(e.cAng, aim, 6 * dt / 1000);
        if (e.tdist > 70 || !e.hasLos) m.steer(e, t, e.spd, ctx.rooms); else e.setVelocity(0, 0);
        if (e.clapMs <= 0 && ChefHit.crewAlive(m) < C.clap.maxCrew) { e.setVelocity(0, 0); m.setState(e, 'clap', C.clap.tellMs); return; }
        if (e.ovenMs <= 0) { e.ovenMs = C.oven.everyMs; sc.chefOven(e, t); e.setVelocity(0, 0); m.setState(e, 'point', 500); return; }
        if (e.panMs <= 0) { e.panMs = C.pans.everyMs; sc.chefPanDrop(t, e); }
        if (e.hasLos && e.tdist < C.knife.range && e.attackCdMs <= 0) { e.slash = 0; e.setVelocity(0, 0); m.setState(e, 'ktell', C.knife.tellMs); return; }
        if (e.hasLos && e.tdist > C.guard.minDist && e.guardCd <= 0) { e.panHits = 0; e.setVelocity(0, 0); m.setState(e, 'guard', C.guard.ms); }
        return;
      case 'ktell':
        e.setVelocity(0, 0);
        if (e.stateMs > 90) e.cAng = ChefHit.turn(e.cAng, aim, 9 * dt / 1000);
        if (e.stateMs <= 0) {
          ChefHit.arc(m, e, e.cAng, C.knife.arcDeg, C.knife.radius, C.knife.damage, ctx);
          e.kFx = { ms: 150, ang: e.cAng, dir: e.slash % 2 ? 1 : -1 };
          e.slash++;
          if (e.slash < C.knife.slashes) m.setState(e, 'kgap', C.knife.gapMs);
          else { m.setState(e, 'recover', C.knife.recoverMs); e.attackCdMs = C.knife.cdMs; }
        }
        return;
      case 'kgap':
        e.setVelocity(0, 0);
        if (e.stateMs <= 0) m.setState(e, 'ktell', C.knife.tellMs * 0.7);
        return;
      case 'guard':                                                     // the big pan up: far-away hits bounce off
        e.setVelocity(0, 0);
        e.cAng = ChefHit.turn(e.cAng, aim, 5 * dt / 1000);
        if (e.stateMs <= 0) { e.guardCd = C.guard.cdMs; m.setState(e, 'move', 0); }
        return;
      case 'clap':
        e.setVelocity(0, 0);
        if (e.stateMs <= 0) { e.clapMs = C.clap.everyMs; sc.chefClap(e); m.setState(e, 'recover', 400); }
        return;
      default:
        e.setVelocity(0, 0);
        if (e.stateMs <= 0) m.setState(e, 'move', 0);
    }
  },

  kitchenHand(m, e, t, dt, ctx) {
    const H = CHEF_RULES.hand, aim = Math.atan2(e.tdy, e.tdx);
    if (e.state === 'move') {
      e.kAng = aim;
      m.steer(e, t, e.spd, ctx.rooms);
      if (e.hasLos && e.tdist < H.range && e.attackCdMs <= 0) { e.setVelocity(0, 0); m.setState(e, 'tell', H.tellMs); }   // stops, then swings
      return;
    }
    e.setVelocity(0, 0);
    if (e.state === 'tell') {
      if (e.stateMs > 100) e.kAng = ChefHit.turn(e.kAng, aim, 8 * dt / 1000);
      if (e.stateMs <= 0) {
        ChefHit.arc(m, e, e.kAng, H.arcDeg, H.radius, H.damage, ctx);
        e.kFx = { ms: 140, ang: e.kAng, dir: 1 };
        m.setState(e, 'recover', H.recoverMs); e.attackCdMs = H.cdMs;
      }
      return;
    }
    if (e.stateMs <= 0) m.setState(e, 'move', 0);
  },

  sousChef(m, e, t, dt, ctx) {
    const S = CHEF_RULES.sous, sc = m.scene;
    if (e.state === 'move') {
      if (e.tdist > S.keep || !e.hasLos) m.steer(e, t, e.spd, ctx.rooms); else e.setVelocity(0, 0);
      if (e.hasLos && e.tdist < S.range && e.attackCdMs <= 0) { e.setVelocity(0, 0); m.setState(e, 'tell', S.tellMs); }
      return;
    }
    e.setVelocity(0, 0);
    if (e.state === 'tell' && e.stateMs <= 0) {                         // CLANG: the pans meet
      for (const p of ctx.players) {
        if (!p.alive) continue;
        const dx = p.sprite.x - e.x, dy = p.sprite.y - e.y, d = Math.sqrt(dx * dx + dy * dy);
        if (d <= S.smackR + p.stats.size / 2) {                          // smacked between them
          if (ChefHit.hurt(m, e, p, S.smackDamage)) PlayerStun.stun(p, S.stunMs, sc);
        } else if (d <= S.ring + p.stats.size / 2) {
          if (ChefHit.hurt(m, e, p, S.damage)) { p.chefSlowMs = S.slowMs; if (sc.hud) sc.hud.floatText(p.sprite.x, p.sprite.y - 40, 'Slowed!', '#78909c'); }
        }
      }
      e.clapFx = 320;
      sc.cameras.main.shake(110, 0.005);
      m.setState(e, 'recover', S.recoverMs); e.attackCdMs = S.cdMs;
      return;
    }
    if (e.state !== 'tell' && e.stateMs <= 0) m.setState(e, 'move', 0);
  },

  waiter(m, e, t, dt, ctx) {
    const W = CHEF_RULES.waiter, aim = Math.atan2(e.tdy, e.tdx), sc = m.scene;
    if (e.faceAng === undefined && !e.noPlatter) e.faceAng = aim;
    if (e.noPlatter) {                                                   // no platter: he just comes at you, open to hits
      if (e.state === 'move' || e.stateMs <= 0) { m.setState(e, 'move', 0); m.steer(e, t, e.spd * W.chaseMul, ctx.rooms); }
      else e.setVelocity(0, 0);
      return;
    }
    if (e.state === 'move') {
      e.faceAng = ChefHit.turn(e.faceAng, aim, 4 * dt / 1000);
      if (e.tdist > W.keep || !e.hasLos) m.steer(e, t, e.spd, ctx.rooms); else e.setVelocity(0, 0);
      if (e.hasLos && e.tdist < W.throwRange && e.attackCdMs <= 0) {
        if (Math.random() < 0.5) { e.setVelocity(0, 0); m.setState(e, 'tell', W.tellMs); }
        else e.attackCdMs = 1200;                                         // not this time
      }
      return;
    }
    e.setVelocity(0, 0);
    if (e.state === 'tell') {
      e.faceAng = ChefHit.turn(e.faceAng, aim, 6 * dt / 1000);
      if (e.stateMs <= 0) {
        sc.chefPlatters.push({ x: e.x + Math.cos(e.faceAng) * 20, y: e.y + Math.sin(e.faceAng) * 20, vx: Math.cos(e.faceAng) * W.speed, vy: Math.sin(e.faceAng) * W.speed, spin: 0, owner: e, dmgMul: e.dmgMul });
        e.noPlatter = true; e.faceAng = NaN;                             // the platter is gone: no more blocking
        m.setState(e, 'recover', W.recoverMs);
      }
      return;
    }
    if (e.stateMs <= 0) m.setState(e, 'move', 0);
  }
});

/* ---------------- the mixin: oven lanes, pans, fires, platters, guard blocks, drawing ---------------- */
const ChefMixin = {
  setupChef() {
    this.chefG = this.add.graphics().setDepth(6);
    this.chefFloorG = this.add.graphics().setDepth(-8.5);
    this.chefLanes = []; this.chefPansList = []; this.chefFires = []; this.chefPlatters = [];
    this.chefRoomRef = null;
  },

  ovenAt() { return { x: this.rooms.W / 2, y: this.rooms.T * 1.15 }; },

  chefOven(e, t) {
    const O = CHEF_RULES.oven, o = this.ovenAt(), base = Math.atan2(t.sprite.y - o.y, t.sprite.x - o.x);
    for (let i = 0; i < O.lanes; i++) {
      const ang = base + (i - (O.lanes - 1) / 2) * O.spreadDeg * Math.PI / 180;
      this.chefLanes.push({ x: o.x, y: o.y, ang: ang, len: 1400, ms: O.tellMs, phase: 'tell', owner: e });
    }
    this.hud.floatText(e.x, e.y - 50, 'Fire!', '#ff6d00');
  },

  chefPanDrop(t, chef) {
    const P = CHEF_RULES.pans, T = this.rooms.T;
    for (let i = 0; i < P.count; i++) {
      let x = t.sprite.x, y = t.sprite.y;
      if (i > 0) { x = T * 2 + Math.random() * (this.rooms.W - T * 4); y = T * 2 + Math.random() * (this.rooms.H - T * 4); }
      if (this.rooms.solidAt(x, y)) continue;
      this.chefPansList.push({ x: x, y: y, state: 'fall', ms: P.fallMs + i * 180, total: P.fallMs + i * 180, spin: 0, chef: chef });
    }
  },

  chefClap(e) {
    const C = CHEF_RULES.clap, T = this.rooms.T, wave = C.waves[(e.claps = (e.claps || 0) + 1) % C.waves.length];
    this.hud.floatText(e.x, e.y - 56, '*CLAP* Service!', '#ffffff');
    this.hud.addFx(e.x, e.y - 20, 40, 0xffffff, 260);
    let k = 0, room = C.maxCrew - ChefHit.crewAlive(this.enemies);      // never more than maxCrew at once
    for (const [id, n] of wave) for (let i = 0; i < n && room > 0; i++, room--) {
      const side = (k++ % 2) ? 1 : -1, x = side < 0 ? T * 1.7 : this.rooms.W - T * 1.7, y = T * 2.5 + Math.random() * (this.rooms.H - T * 5);
      const c = this.enemies.spawn(id, x, y);
      if (c) this.hud.addFx(x, y, 26, 0xeeeeee, 240);
    }
  },

  // From hitEnemy: the pan guard blocks hits from far away; enough of them knock the pan onto his head.
  chefOnHit(e, dmg, owner, source) {
    if (!e.def || e.def.ai !== 'royalChef' || e.state !== 'guard' || !owner || !owner.sprite) return dmg;
    if (source === 'dot' || source === 'reflect' || source === 'fire') return dmg;
    const G = CHEF_RULES.guard, dx = owner.sprite.x - e.x, dy = owner.sprite.y - e.y;
    if (dx * dx + dy * dy < G.farPx * G.farPx) return dmg;               // up close: the pan doesn't help him
    e.panHits = (e.panHits || 0) + 1;
    const px = e.x + Math.cos(e.cAng) * 30, py = e.y + Math.sin(e.cAng) * 30;
    this.hud.addFx(px, py, 18, 0xcfd8dc, 140);
    if (e.panHits >= G.hitsToDrop) {
      e.panHits = 0; e.guardCd = G.cdMs;
      ChefHit.daze(this.enemies, e, G.stunMs);
      this.hud.floatText(e.x, e.y - 50, 'BONK!', '#ffd54f');
      this.hud.addFx(e.x, e.y - 20, 34, 0xffd54f, 260);
      this.cameras.main.shake(120, 0.006);
    } else this.hud.floatText(px, py - 20, 'Blocked ' + e.panHits + '/' + G.hitsToDrop, '#cfd8dc');
    return 0;
  },

  updateChef(dt) {
    const g = this.chefG, fg = this.chefFloorG, playing = this.mode === 'play', now = this.time.now;
    g.clear(); fg.clear();
    if (this.chefRoomRef !== this.room) { this.chefRoomRef = this.room; this.chefLanes = []; this.chefPansList = []; this.chefFires = []; this.chefPlatters = []; }
    for (const p of this.players) if (p.chefSlowMs > 0) { if (playing) p.chefSlowMs -= dt; p.extraSlow += CHEF_RULES.sous.slowPct; }
    let chef = null;
    const list = this.enemies.group.getChildren();
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      if (!e.active || !e.def) continue;
      const ai = e.def.ai;
      if (ai === 'royalChef') { chef = e; this.drawChef(g, e, dt); }
      else if (ai === 'kitchenHand') this.drawHand(g, e, dt);
      else if (ai === 'sousChef') this.drawSous(g, e, dt);
      else if (ai === 'waiter') this.drawWaiter(g, e);
    }
    if (chef || this.chefLanes.length) this.drawOven(g, now);
    if (playing) { this.updateLanes(dt); this.updatePans(dt, chef); this.updateChefFires(dt); this.updatePlatters(dt); }
    this.drawLanes(fg, g, now); this.drawPans(g, fg, now); this.drawChefFires(fg, now); this.drawPlatters(g);
  },

  updateLanes(dt) {
    const O = CHEF_RULES.oven;
    for (let i = this.chefLanes.length - 1; i >= 0; i--) {
      const L = this.chefLanes[i];
      L.ms -= dt;
      if (L.phase === 'tell' && L.ms <= 0) {
        // where the lane stops: the first wall
        const cx = Math.cos(L.ang), cy = Math.sin(L.ang);
        let len = 40;
        while (len < L.len && !this.rooms.solidAt(L.x + cx * len, L.y + cy * len)) len += 16;
        L.len = len; L.phase = 'burst'; L.ms = O.burstMs;
        for (const p of this.players) {
          if (!p.alive) continue;
          const px = p.sprite.x - L.x, py = p.sprite.y - L.y, along = px * cx + py * cy, side = Math.abs(-px * cy + py * cx);
          if (along < 0 || along > len || side > O.width / 2 + p.stats.size / 2) continue;
          if (ChefHit.hurt(this.enemies, L.owner, p, O.damage)) p.applyBurn(O.burnMs, O.burnTick);
        }
        for (let d = 60; d < len; d += O.fireGap) this.chefFires.push({ x: L.x + cx * d, y: L.y + cy * d, r: O.fireR, ms: O.fireMs, total: O.fireMs, tick: 0, seed: Math.random() * 10 });
        if (this.chefFires.length > 40) this.chefFires.splice(0, this.chefFires.length - 40);
        this.cameras.main.shake(100, 0.004);
      } else if (L.phase === 'burst' && L.ms <= 0) this.chefLanes.splice(i, 1);
    }
  },

  updateChefFires(dt) {
    const O = CHEF_RULES.oven;
    for (let i = this.chefFires.length - 1; i >= 0; i--) {
      const f = this.chefFires[i];
      f.ms -= dt;
      if (f.ms <= 0) { this.chefFires.splice(i, 1); continue; }
      f.tick -= dt;
      if (f.tick > 0) continue;
      f.tick += CHEF_RULES.fire.tickMs;
      for (const p of this.players) {
        if (!p.alive || p.isDashing()) continue;
        const dx = p.sprite.x - f.x, dy = p.sprite.y - f.y, rr = f.r + p.stats.size / 2;
        if (dx * dx + dy * dy <= rr * rr) p.applyBurn(O.burnMs, O.burnTick);
      }
    }
  },

  updatePans(dt, chef) {
    const P = CHEF_RULES.pans;
    for (let i = this.chefPansList.length - 1; i >= 0; i--) {
      const q = this.chefPansList[i];
      q.spin += dt * 0.02;
      if (q.state === 'fly') {
        if (!chef) { this.chefPansList.splice(i, 1); continue; }
        const dx = chef.x - q.x, dy = chef.y - q.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
        q.x += dx / d * P.flySpeed * dt / 1000; q.y += dy / d * P.flySpeed * dt / 1000;
        if (d < chef.def.size / 2 + 14) {                                 // BONK: into the Chef
          this.hitEnemy(chef, P.hitDamage, dx / d, dy / d, 0, 0, q.owner, 'reflect');
          if (chef.active) ChefHit.daze(this.enemies, chef, P.stunMs);
          this.hud.floatText(chef.x, chef.y - 50, 'BONK!', '#ffd54f');
          this.hud.addFx(chef.x, chef.y - 10, 36, 0xffd54f, 260);
          this.cameras.main.shake(140, 0.007);
          this.chefPansList.splice(i, 1);
        }
        continue;
      }
      q.ms -= dt;
      // melee dash-attack into it (it's landing or on the floor): it flies into the Chef
      if (chef && (q.state === 'lie' || q.ms < 250)) {
        for (const p of this.players) {
          const wd = p.weapon && p.weapon.def;
          if (!p.alive || !wd || wd.class !== 'melee' || !(p.reflectMs > 0) || !p.input.attack) continue;
          const dx = p.sprite.x - q.x, dy = p.sprite.y - q.y, r = P.radius + p.stats.size / 2;
          if (dx * dx + dy * dy > r * r) continue;
          q.state = 'fly'; q.owner = p;
          this.hud.floatText(q.x, q.y - 30, 'Parry!', '#ffd54f');
          break;
        }
        if (q.state === 'fly') continue;
      }
      if (q.state === 'fall' && q.ms <= 0) {
        q.state = 'lie'; q.ms = P.lieMs;
        for (const p of this.players) {
          if (!p.alive) continue;
          const dx = p.sprite.x - q.x, dy = p.sprite.y - q.y, r = P.radius + p.stats.size / 2;
          if (dx * dx + dy * dy <= r * r) ChefHit.hurt(this.enemies, q.chef, p, P.damage);
        }
        this.hud.addFx(q.x, q.y, P.radius, 0x9e9e9e, 200);
      } else if (q.state === 'lie' && q.ms <= 0) this.chefPansList.splice(i, 1);
    }
  },

  updatePlatters(dt) {
    const W = CHEF_RULES.waiter;
    for (let i = this.chefPlatters.length - 1; i >= 0; i--) {
      const s = this.chefPlatters[i];
      s.x += s.vx * dt / 1000; s.y += s.vy * dt / 1000; s.spin += dt * 0.03;
      if (this.rooms.solidAt(s.x, s.y)) { this.hud.addFx(s.x, s.y, 20, 0xcfd8dc, 160); this.chefPlatters.splice(i, 1); continue; }
      for (const p of this.players) {
        if (!p.alive) continue;
        const dx = p.sprite.x - s.x, dy = p.sprite.y - s.y, r = 18 + p.stats.size / 2;
        if (dx * dx + dy * dy > r * r) continue;
        ChefHit.hurt(this.enemies, s.owner, p, W.damage);
        this.chefPlatters.splice(i, 1);
        break;
      }
    }
  },

  /* ---- drawing ---- */
  drawOven(g, now) {
    const o = this.ovenAt(), T = this.rooms.T, x = o.x, y = T * 0.5;
    g.fillStyle(0x8d4a32, 1); g.fillRoundedRect(x - 80, y - 30, 160, 62, 10);                       // bricks
    g.lineStyle(2, 0x4e2a1d, 1); g.strokeRoundedRect(x - 80, y - 30, 160, 62, 10);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) g.strokeRect(x - 80 + c * 32 + (r % 2) * 16, y - 30 + r * 20, 32, 20);
    const hot = this.chefLanes.some((L) => L.phase === 'tell');
    g.fillStyle(0x1b0f0a, 1); g.fillRoundedRect(x - 36, y - 6, 72, 40, { tl: 30, tr: 30, bl: 0, br: 0 });   // mouth
    g.fillStyle(hot ? 0xff3d00 : 0xff8f00, 0.6 + 0.3 * Math.sin(now / (hot ? 50 : 160)));
    g.fillRoundedRect(x - 28, y + 6, 56, 26, { tl: 20, tr: 20, bl: 0, br: 0 });
  },

  drawLanes(fg, g, now) {
    const O = CHEF_RULES.oven;
    for (const L of this.chefLanes) {
      const cx = Math.cos(L.ang), cy = Math.sin(L.ang), len = L.phase === 'tell' ? 1400 : L.len, w = O.width / 2;
      const pts = [{ x: L.x - cy * w, y: L.y + cx * w }, { x: L.x + cx * len - cy * w, y: L.y + cy * len + cx * w },
                   { x: L.x + cx * len + cy * w, y: L.y + cy * len - cx * w }, { x: L.x + cy * w, y: L.y - cx * w }];
      if (L.phase === 'tell') {
        const k = 1 - Math.max(0, L.ms) / O.tellMs;
        fg.fillStyle(0xff3d00, 0.08 + 0.22 * k); fg.fillPoints(pts, true);
        fg.lineStyle(2, 0xff3d00, 0.3 + 0.5 * k); fg.strokePoints(pts, true);
      } else {
        const k = Math.max(0, L.ms) / O.burstMs;
        g.fillStyle(0xff6d00, 0.75 * k); g.fillPoints(pts, true);
        g.lineStyle(6, 0xffd180, 0.8 * k); g.lineBetween(L.x, L.y, L.x + cx * len, L.y + cy * len);
      }
    }
  },

  drawChefFires(fg, now) {
    for (const f of this.chefFires) {
      const k = Math.min(1, f.ms / 500);
      fg.fillStyle(0xff3d00, 0.22 * k); fg.fillCircle(f.x, f.y, f.r);
      fg.fillStyle(0xffab40, 0.3 * k); fg.fillCircle(f.x, f.y, f.r * 0.55);
      for (let j = 0; j < 4; j++) {
        const a = f.seed + j * 1.57, rr = f.r * 0.45, x = f.x + Math.cos(a) * rr, y = f.y + Math.sin(a) * rr, h = 9 + 5 * Math.sin(now / 90 + j + f.seed);
        fg.fillStyle(j % 2 ? 0xff6d00 : 0xffd180, 0.8 * k); fg.fillTriangle(x - 4, y + 3, x + 4, y + 3, x, y - h);
      }
    }
  },

  drawPan(g, x, y, ang, s) {
    g.fillStyle(0x5d4037, 1);
    g.fillRect(x + Math.cos(ang) * 14 * s - 3, y + Math.sin(ang) * 14 * s - 3, 6, 6);
    g.lineStyle(5 * s, 0x5d4037, 1); g.lineBetween(x + Math.cos(ang) * 14 * s, y + Math.sin(ang) * 14 * s, x + Math.cos(ang) * 30 * s, y + Math.sin(ang) * 30 * s);
    g.fillStyle(0x37474f, 1); g.fillCircle(x, y, 15 * s);
    g.fillStyle(0x546e7a, 1); g.fillCircle(x, y, 11 * s);
    g.lineStyle(2, 0x212121, 1); g.strokeCircle(x, y, 15 * s);
  },

  drawPans(g, fg, now) {
    const P = CHEF_RULES.pans;
    for (const q of this.chefPansList) {
      if (q.state === 'fall') {
        const k = 1 - Math.max(0, q.ms) / q.total;
        fg.fillStyle(0x000000, 0.12 + 0.25 * k); fg.fillEllipse(q.x, q.y, P.radius * 2 * (0.4 + 0.6 * k), P.radius * (0.4 + 0.6 * k));
        fg.lineStyle(2, 0xd84315, 0.3 + 0.5 * k); fg.strokeCircle(q.x, q.y, P.radius);
        this.drawPan(g, q.x, q.y - 260 * (1 - k), q.spin, 1);
      } else if (q.state === 'lie') {
        const blink = q.ms < 500 && Math.floor(now / 90) % 2;
        if (!blink) this.drawPan(g, q.x, q.y, 0.6, 1);
        g.lineStyle(2, 0xffd54f, 0.4 + 0.3 * Math.sin(now / 120)); g.strokeCircle(q.x, q.y, 22);     // melee: dash-attack me
      } else this.drawPan(g, q.x, q.y, q.spin, 1);
    }
  },

  drawPlatters(g) {
    for (const s of this.chefPlatters) {
      g.fillStyle(0xeceff1, 1); g.fillEllipse(s.x, s.y, 30, 30 * Math.abs(Math.cos(s.spin)) + 6);
      g.lineStyle(2, 0x90a4ae, 1); g.strokeEllipse(s.x, s.y, 30, 30 * Math.abs(Math.cos(s.spin)) + 6);
    }
  },

  // knife (cleaver) + the big pan while guarding
  drawChef(g, e, dt) {
    const C = CHEF_RULES, st = e.state, a = e.cAng === undefined ? 0 : e.cAng;
    if (st === 'ktell') {
      const k = 1 - Math.max(0, e.stateMs) / C.knife.tellMs, half = C.knife.arcDeg * Math.PI / 360;
      g.fillStyle(0xff1744, 0.12 + 0.3 * k); g.slice(e.x, e.y, C.knife.radius, a - half, a + half, false); g.fillPath();
    }
    if (e.kFx && e.kFx.ms > 0) {
      e.kFx.ms -= dt;
      const half = C.knife.arcDeg * Math.PI / 360;
      g.lineStyle(6, 0xffffff, 0.7 * e.kFx.ms / 150); g.beginPath(); g.arc(e.x, e.y, C.knife.radius - 8, e.kFx.ang - half, e.kFx.ang + half, false); g.strokePath();
    }
    if (st === 'guard') {                                                // big pan held up toward you
      this.drawPan(g, e.x + Math.cos(a) * 30, e.y + Math.sin(a) * 30, a + Math.PI, 1.5);
      for (let i = 0; i < CHEF_RULES.guard.hitsToDrop; i++) {
        g.fillStyle(i < (e.panHits || 0) ? 0xffd54f : 0x455a64, 1); g.fillCircle(e.x - 18 + i * 12, e.y - 44, 4);
      }
    } else {                                                             // the cleaver
      const ka = st === 'ktell' ? a - 1.4 : a + 0.8, x = e.x + Math.cos(ka) * 30, y = e.y + Math.sin(ka) * 30;
      g.lineStyle(4, 0x4e342e, 1); g.lineBetween(e.x + Math.cos(ka) * 18, e.y + Math.sin(ka) * 18, x, y);
      g.fillStyle(0xcfd8dc, 1); g.fillRect(x - 8, y - 8, 16, 16); g.lineStyle(1.5, 0x455a64, 1); g.strokeRect(x - 8, y - 8, 16, 16);
    }
    if (e.stunnedMs > 0) {                                                // dazed: stars + a dented pan
      for (let k = 0; k < 4; k++) { const an = this.time.now / 150 + k * 1.57; g.fillStyle(0xffd54f, 1); g.fillCircle(e.x + Math.cos(an) * 24, e.y - 44 + Math.sin(an) * 6, 4); }
    }
    if (st === 'clap') { g.lineStyle(3, 0xffffff, 0.8); g.strokeCircle(e.x, e.y - 20, 20 + 20 * (1 - Math.max(0, e.stateMs) / C.clap.tellMs)); }
    if (st === 'point') { g.lineStyle(3, 0xff6d00, 0.8); g.lineBetween(e.x, e.y - 10, e.x, e.y - 60); }
  },

  drawHand(g, e, dt) {
    const H = CHEF_RULES.hand, a = e.kAng === undefined ? 0 : e.kAng;
    if (e.state === 'tell') {
      const k = 1 - Math.max(0, e.stateMs) / H.tellMs, half = H.arcDeg * Math.PI / 360;
      g.fillStyle(0xff9100, 0.12 + 0.3 * k); g.slice(e.x, e.y, H.radius, a - half, a + half, false); g.fillPath();
    }
    if (e.kFx && e.kFx.ms > 0) {
      e.kFx.ms -= dt; const half = H.arcDeg * Math.PI / 360;
      g.lineStyle(4, 0xffffff, 0.7 * e.kFx.ms / 140); g.beginPath(); g.arc(e.x, e.y, H.radius - 8, e.kFx.ang - half, e.kFx.ang + half, false); g.strokePath();
    }
    const x = e.x + Math.cos(a + 0.7) * 18, y = e.y + Math.sin(a + 0.7) * 18;                        // a kitchen knife
    g.lineStyle(3, 0xcfd8dc, 1); g.lineBetween(x, y, x + Math.cos(a) * 14, y + Math.sin(a) * 14);
  },

  drawSous(g, e, dt) {
    const S = CHEF_RULES.sous;
    let gap = 26;
    if (e.state === 'tell') {
      const k = 1 - Math.max(0, e.stateMs) / S.tellMs;
      gap = 26 + 18 * k;                                                // pans pulled apart...
      g.lineStyle(2, 0x78909c, 0.25 + 0.4 * k); g.strokeCircle(e.x, e.y, S.ring);
      g.fillStyle(0xd50000, 0.12 + 0.25 * k); g.fillCircle(e.x, e.y, S.smackR);
    }
    if (e.clapFx > 0) {
      e.clapFx -= dt; const k = 1 - e.clapFx / 320;
      g.lineStyle(5, 0xb0bec5, 0.8 * (1 - k)); g.strokeCircle(e.x, e.y, S.smackR + (S.ring - S.smackR) * k);
      gap = 12;                                                         // ...and CLANG
    }
    this.drawPan(g, e.x - gap, e.y + 4, Math.PI, 0.9);
    this.drawPan(g, e.x + gap, e.y + 4, 0, 0.9);
  },

  drawWaiter(g, e) {
    if (e.noPlatter || isNaN(e.faceAng) || e.faceAng === undefined) return;
    const a = e.faceAng, x = e.x + Math.cos(a) * 20, y = e.y + Math.sin(a) * 20;
    g.fillStyle(0xeceff1, 1); g.fillEllipse(x, y, 34, 34);
    g.lineStyle(2, 0x90a4ae, 1); g.strokeEllipse(x, y, 34, 34);
    g.fillStyle(0xffffff, 0.6); g.fillEllipse(x - 5, y - 5, 12, 8);
    if (e.state === 'tell') { g.lineStyle(2, 0xff9100, 0.8); g.lineBetween(x, y, x + Math.cos(a) * 220, y + Math.sin(a) * 220); }
  }
};

// textures (+ reset the per-enemy fields when a pooled sprite is reused)
(function () {
  const spawn = EnemyManager.prototype.spawn;
  EnemyManager.prototype.spawn = function (typeId, x, y) {
    const e = spawn.call(this, typeId, x, y);
    if (e) { e.chefInit = false; e.noPlatter = false; e.kFx = null; e.clapFx = 0; e.panHits = 0; if (e.def && e.def.ai === 'waiter') e.faceAng = undefined; }
    return e;
  };
  const foe = FoeTextures.make;
  FoeTextures.make = function (scene, id, def) {
    const W = (k, w, h, fn) => { TextureFactory.withGraphics(scene, k, w, h, fn); return true; };
    if (id === 'royalChef') return W('enemy_royalChef', 64, 76, (g) => {
      g.fillStyle(0xfafafa, 1); g.fillRoundedRect(10, 34, 44, 38, 10);                               // chef jacket
      g.fillStyle(0x212121, 1); for (const y of [42, 52, 62]) { g.fillCircle(26, y, 2); g.fillCircle(38, y, 2); }   // double buttons
      g.fillStyle(0xc62828, 1); g.fillTriangle(22, 34, 42, 34, 32, 44);                               // red neckerchief
      g.fillStyle(0xffcc80, 1); g.fillCircle(32, 26, 12);                                              // face
      g.fillStyle(0x5d4037, 1); g.fillEllipse(26, 31, 12, 5); g.fillEllipse(38, 31, 12, 5);          // big moustache
      g.fillStyle(0x212121, 1); g.fillCircle(27, 23, 1.8); g.fillCircle(37, 23, 1.8);
      g.fillStyle(0xffffff, 1); g.fillRoundedRect(20, 2, 24, 16, 6);                                   // tall toque
      g.fillCircle(22, 6, 7); g.fillCircle(32, 3, 8); g.fillCircle(42, 6, 7);
      g.lineStyle(2, 0x9e9e9e, 1); g.strokeRoundedRect(10, 34, 44, 38, 10); g.strokeRoundedRect(20, 2, 24, 16, 6);
    });
    if (id === 'kitchenHand') return W('enemy_kitchenHand', 32, 36, (g) => {
      g.fillStyle(0xf5f5f5, 1); g.fillRoundedRect(6, 14, 20, 18, 5);
      g.fillStyle(0x8d6e63, 1); g.fillRect(8, 24, 16, 8);                                              // apron
      g.fillStyle(0xffcc80, 1); g.fillCircle(16, 10, 7);
      g.fillStyle(0xffffff, 1); g.fillRoundedRect(10, 1, 12, 6, 3);                                    // little cap
      g.fillStyle(0x212121, 1); g.fillCircle(13, 10, 1.3); g.fillCircle(19, 10, 1.3);
      g.lineStyle(1.5, 0x9e9e9e, 1); g.strokeRoundedRect(6, 14, 20, 18, 5);
    });
    if (id === 'sousChef') return W('enemy_sousChef', 40, 44, (g) => {
      g.fillStyle(0xf5f5f5, 1); g.fillRoundedRect(6, 18, 28, 24, 7);
      g.fillStyle(0x1565c0, 1); g.fillRect(6, 30, 28, 4);                                              // blue apron strap
      g.fillStyle(0xffcc80, 1); g.fillCircle(20, 13, 9);
      g.fillStyle(0xffffff, 1); g.fillRoundedRect(12, 0, 16, 8, 4);
      g.fillStyle(0x212121, 1); g.fillCircle(16, 13, 1.5); g.fillCircle(24, 13, 1.5); g.fillRect(15, 17, 10, 2);
      g.lineStyle(2, 0x9e9e9e, 1); g.strokeRoundedRect(6, 18, 28, 24, 7);
    });
    if (id === 'waiter') return W('enemy_waiter', 32, 38, (g) => {
      g.fillStyle(0x212121, 1); g.fillRoundedRect(6, 14, 20, 22, 5);                                  // tux
      g.fillStyle(0xffffff, 1); g.fillTriangle(12, 14, 20, 14, 16, 28);                                // shirt
      g.fillStyle(0xc62828, 1); g.fillTriangle(12, 15, 16, 17, 12, 19); g.fillTriangle(20, 15, 16, 17, 20, 19);   // bow tie
      g.fillStyle(0xffcc80, 1); g.fillCircle(16, 9, 7);
      g.fillStyle(0x3e2723, 1); g.fillRect(9, 2, 14, 4);                                               // slick hair
      g.fillStyle(0x212121, 1); g.fillCircle(13, 9, 1.3); g.fillCircle(19, 9, 1.3);
    });
    return foe.call(this, scene, id, def);
  };
})();
