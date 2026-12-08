/* irradiated.js  (v3.7, owner's designs) – The Irradiated and the Rotten Irradiated.
   - The Irradiated: a glowing, shambling zombie. After a long charge-up (it shakes and glows; a ring shows where it
     will land, following you until just before it jumps) it LEAPS at you. Up close it slashes.
   - Rotten Irradiated: the same, with bubbling, rotting skin. When it dies it bursts into a HUGE cloud of noxious gas
     that poisons you while you stand in it.
   New player effect: POISON (like burn: damage every 0.5 s, reduced by armor; green bubbles over you).
   Not in any stage yet: spawn them in the Test Dungeon. All numbers are PLACEHOLDERS for the owner. */

const IRRAD_RULES = {
  leap: { minDist: 110, maxDist: 360, chargeMs: 1000, lockMs: 250, ms: 420, hitR: 36, damage: 18, recoverMs: 650, cdMs: 2600 },
  slash: { range: 60, tellMs: 350, arcDeg: 120, radius: 64, damage: 12, recoverMs: 450, cdMs: 1100 },
  gas: { radius: 150, ms: 6000, growMs: 500, tickMs: 300, poisonMs: 3000, poisonTick: 3 },
  poisonEveryMs: 500
};

Object.assign(ENEMY_TYPES, {
  irradiated: {
    name: 'The Irradiated', ai: 'irradiated',
    cost: 3, minLevel: 1, weight: 0, coins: [3, 4],                    // PLACEHOLDER: no stage spawns it yet
    maxHp: 70, speed: 70, speedVariance: 0.1, size: 28, color: 0x9ccc65, mass: 2,
    contactDamage: 0, hitKnockback: 120, hitKnockbackMs: 70, contactPushback: 200, contactPushbackMs: 160
  },
  rottenIrradiated: {
    name: 'Rotten Irradiated', ai: 'irradiated', gasOnDeath: true,
    cost: 4, minLevel: 1, weight: 0, coins: [4, 5],
    maxHp: 90, speed: 65, speedVariance: 0.1, size: 30, color: 0x827717, mass: 2,
    contactDamage: 0, hitKnockback: 100, hitKnockbackMs: 70, contactPushback: 200, contactPushbackMs: 160
  }
});

const IrradHit = {
  hurt(m, e, p, dmg) {
    const res = p.takeHit(Math.round(dmg * e.dmgMul), e.x, e.y);
    if (res === 'parry') { if (m.onParry) m.onParry(p, e); return false; }
    if (m.onPlayerHit) m.onPlayerHit(p, res, e);
    return res === 'hit' || res === 'block';
  },
  turn(a, b, max) { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + Math.max(-max, Math.min(max, d)); }
};

ENEMY_AI.irradiated = function (m, e, t, dt, ctx) {
  const L = IRRAD_RULES.leap, S = IRRAD_RULES.slash, sc = m.scene, aim = Math.atan2(e.tdy, e.tdx);
  if (e.leapCd === undefined) e.leapCd = 800 + Math.random() * 1200;
  e.leapCd -= dt;
  switch (e.state) {
    case 'move':
      e.iAng = aim;
      m.steer(e, t, e.spd, ctx.rooms);
      if (e.hasLos && e.tdist < S.range && e.attackCdMs <= 0) { e.setVelocity(0, 0); m.setState(e, 'slashTell', S.tellMs); return; }
      if (e.hasLos && e.leapCd <= 0 && e.tdist > L.minDist && e.tdist < L.maxDist) {
        e.setVelocity(0, 0); e.leapTo = { x: t.sprite.x, y: t.sprite.y }; m.setState(e, 'leapCharge', L.chargeMs);
      }
      return;
    case 'leapCharge':                                                   // long charge: shakes, the landing ring follows you
      e.setVelocity(0, 0);
      if (e.stateMs > L.lockMs) { e.leapTo.x = t.sprite.x; e.leapTo.y = t.sprite.y; }
      if (e.stateMs <= 0) {
        const dx = e.leapTo.x - e.x, dy = e.leapTo.y - e.y, d = Math.sqrt(dx * dx + dy * dy);
        if (d > L.maxDist + 40) { e.leapTo.x = e.x + dx / d * (L.maxDist + 40); e.leapTo.y = e.y + dy / d * (L.maxDist + 40); }
        e.leapFrom = { x: e.x, y: e.y };
        m.setState(e, 'leap', L.ms);
      }
      return;
    case 'leap': {
      const k = 1 - Math.max(0, e.stateMs) / L.ms;
      e.body.reset(e.leapFrom.x + (e.leapTo.x - e.leapFrom.x) * k, e.leapFrom.y + (e.leapTo.y - e.leapFrom.y) * k);
      e.setScale(1 + 0.4 * Math.sin(Math.PI * k));
      if (e.stateMs <= 0) {
        e.setScale(1);
        if (sc.rooms.solidAt(e.x, e.y)) e.body.reset(e.leapFrom.x, e.leapFrom.y);
        for (const p of ctx.players) {
          if (!p.alive) continue;
          const dx = p.sprite.x - e.x, dy = p.sprite.y - e.y, r = L.hitR + p.stats.size / 2;
          if (dx * dx + dy * dy <= r * r) IrradHit.hurt(m, e, p, L.damage);
        }
        if (sc.hud) sc.hud.addFx(e.x, e.y, L.hitR + 10, 0x9ccc65, 220);
        e.leapCd = L.cdMs * (0.8 + Math.random() * 0.4);
        m.setState(e, 'recover', L.recoverMs);
      }
      return;
    }
    case 'slashTell':
      e.setVelocity(0, 0);
      if (e.stateMs > 100) e.iAng = IrradHit.turn(e.iAng, aim, 8 * dt / 1000);
      if (e.stateMs <= 0) {
        const half = S.arcDeg * Math.PI / 360;
        for (const p of ctx.players) {
          if (!p.alive) continue;
          const dx = p.sprite.x - e.x, dy = p.sprite.y - e.y, d = Math.sqrt(dx * dx + dy * dy);
          if (d > S.radius + p.stats.size / 2) continue;
          let da = Math.atan2(dy, dx) - e.iAng; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
          if (d > p.stats.size && Math.abs(da) > half) continue;
          IrradHit.hurt(m, e, p, S.damage);
        }
        e.slashFx = 140;
        e.attackCdMs = S.cdMs;
        m.setState(e, 'recover', S.recoverMs);
      }
      return;
    default:
      e.setVelocity(0, 0);
      if (e.stateMs <= 0) m.setState(e, 'move', 0);
  }
};

/* ---------------- gas clouds, poison, drawing ---------------- */
const IrradMixin = {
  setupIrradiated() {
    this.irradG = this.add.graphics().setDepth(5.5);
    this.irradFloorG = this.add.graphics().setDepth(-8.4);
    this.gasClouds = [];
    this.irradRoomRef = null;
  },

  addGasCloud(x, y) {
    const G = IRRAD_RULES.gas;
    this.gasClouds.push({ x: x, y: y, ms: G.ms, total: G.ms, tick: 0, seed: Math.random() * 10 });
    if (this.hud) this.hud.floatText(x, y - 40, '*BLORP*', '#9ccc65');
  },

  updateIrradiated(dt) {
    const g = this.irradG, fg = this.irradFloorG, playing = this.mode === 'play', now = this.time.now, G = IRRAD_RULES.gas;
    g.clear(); fg.clear();
    if (this.irradRoomRef !== this.room) { this.irradRoomRef = this.room; this.gasClouds = []; }
    // gas: poisons whoever stands in it
    for (let i = this.gasClouds.length - 1; i >= 0; i--) {
      const c = this.gasClouds[i];
      if (playing) {
        c.ms -= dt;
        if (c.ms <= 0) { this.gasClouds.splice(i, 1); continue; }
        c.tick -= dt;
        if (c.tick <= 0) {
          c.tick += G.tickMs;
          const r = G.radius * Math.min(1, (c.total - c.ms) / G.growMs);
          for (const p of this.players) {
            if (!p.alive) continue;
            const dx = p.sprite.x - c.x, dy = p.sprite.y - c.y, rr = r + p.stats.size / 2;
            if (dx * dx + dy * dy <= rr * rr) this.poisonPlayer(p, G.poisonMs, G.poisonTick);
          }
        }
      }
      const r = G.radius * Math.min(1, (c.total - c.ms) / G.growMs), fade = Math.min(1, c.ms / 800);
      g.fillStyle(0x7cb342, 0.16 * fade); g.fillCircle(c.x, c.y, r);
      for (let j = 0; j < 9; j++) {                                      // drifting puffs
        const a = c.seed + j * 0.7 + now / 2200, rr = r * (0.25 + 0.55 * ((j * 37) % 10) / 10);
        g.fillStyle(j % 2 ? 0x9ccc65 : 0x558b2f, 0.18 * fade);
        g.fillCircle(c.x + Math.cos(a) * rr, c.y + Math.sin(a) * rr * 0.8, r * 0.38);
      }
    }
    // poison on players: damage every 0.5 s (armor reduces it), green bubbles over you
    for (const p of this.players) {
      if (!(p.poisonMs > 0)) continue;
      if (!p.alive) { p.poisonMs = 0; continue; }
      if (playing) {
        p.poisonMs -= dt; p.poisonTickMs -= dt;
        if (p.poisonTickMs <= 0) {
          p.poisonTickMs += IRRAD_RULES.poisonEveryMs;
          const dmg = Math.max(1, Math.round(p.poisonTick * (1 - p.stats.defense)));
          p.dotHit(dmg);
        }
        if (p.poisonMs <= 0) { p.poisonTick = 0; p.poisonTickMs = 0; }
      }
      for (let k = 0; k < 3; k++) {
        const ph = ((now / 600) + k / 3) % 1;
        g.fillStyle(0x9ccc65, 0.9 * (1 - ph)); g.fillCircle(p.sprite.x - 10 + k * 10, p.sprite.y - 26 - ph * 16, 3);
      }
    }
    // the Irradiated: charge glow + landing ring, slash arcs, rotten bubbles
    const list = this.enemies.group.getChildren(), L = IRRAD_RULES.leap, S = IRRAD_RULES.slash;
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      if (!e.active || !e.def || e.def.ai !== 'irradiated') continue;
      if (e.state === 'leapCharge' && e.leapTo) {
        const k = 1 - Math.max(0, e.stateMs) / L.chargeMs;
        g.lineStyle(3, 0xc6ff00, 0.3 + 0.6 * k); g.strokeCircle(e.x, e.y, e.def.size / 2 + 6 + 6 * Math.sin(now / 40));   // glowing, shaking
        fg.fillStyle(0x000000, 0.12 + 0.2 * k); fg.fillEllipse(e.leapTo.x, e.leapTo.y + 6, L.hitR * 2.2, L.hitR * 1.2);
        g.lineStyle(3, 0xd50000, 0.3 + 0.6 * k); g.strokeCircle(e.leapTo.x, e.leapTo.y, L.hitR);
        e.setX(e.x + (Math.random() - 0.5) * 3 * k);
      } else if (e.state === 'leap' && e.leapTo) {
        g.lineStyle(3, 0xd50000, 0.9); g.strokeCircle(e.leapTo.x, e.leapTo.y, L.hitR);
      } else if (e.state === 'slashTell') {
        const k = 1 - Math.max(0, e.stateMs) / S.tellMs, half = S.arcDeg * Math.PI / 360;
        g.fillStyle(0xff1744, 0.12 + 0.3 * k); g.slice(e.x, e.y, S.radius, e.iAng - half, e.iAng + half, false); g.fillPath();
      }
      if (e.slashFx > 0) {
        e.slashFx -= dt; const half = S.arcDeg * Math.PI / 360;
        g.lineStyle(4, 0xc6ff00, 0.8 * e.slashFx / 140); g.beginPath(); g.arc(e.x, e.y, S.radius - 8, e.iAng - half, e.iAng + half, false); g.strokePath();
      }
      if (e.def.gasOnDeath) for (let k = 0; k < 3; k++) {                // bubbles swelling and popping on the skin
        const ph = ((now / 700) + k * 0.37 + (e.x % 7) / 7) % 1, bx = e.x + [-8, 7, -2][k], by = e.y + [2, -4, 9][k];
        g.lineStyle(1.5, 0xd4e157, 0.9 * (1 - ph)); g.strokeCircle(bx, by, 1.5 + 4 * ph);
      }
    }
  },

  poisonPlayer(p, ms, tick) {
    if (!(p.poisonMs > 0) && this.hud) this.hud.floatText(p.sprite.x, p.sprite.y - 44, 'Poisoned!', '#9ccc65');
    p.poisonMs = Math.max(p.poisonMs || 0, ms);
    p.poisonTick = Math.max(p.poisonTick || 0, tick);
    if (!(p.poisonTickMs > 0)) p.poisonTickMs = IRRAD_RULES.poisonEveryMs;
  }
};

(function () {
  // the Rotten one bursts into gas when it dies
  const die = EnemyManager.prototype.die;
  EnemyManager.prototype.die = function (e) {
    const gas = e.def && e.def.gasOnDeath, x = e.x, y = e.y;
    die.call(this, e);
    if (gas && this.scene && this.scene.addGasCloud) this.scene.addGasCloud(x, y);
  };
  // reset per-enemy fields when a pooled sprite is reused
  const spawn = EnemyManager.prototype.spawn;
  EnemyManager.prototype.spawn = function (typeId, x, y) {
    const e = spawn.call(this, typeId, x, y);
    if (e) { e.leapCd = undefined; e.leapTo = null; e.iAng = 0; e.slashFx = 0; e.setScale(1); }
    return e;
  };
  // textures: a hunched, glowing green zombie in rags; the rotten one is browner, with blisters
  const foe = FoeTextures.make;
  FoeTextures.make = function (scene, id, def) {
    const W = (k, fn) => { TextureFactory.withGraphics(scene, k, 40, 42, fn); return true; };
    const body = (g, skin, rag, eye, rotten) => {
      g.fillStyle(0xc6ff00, 0.25); g.fillCircle(20, 22, 19);                                    // radiation glow
      g.fillStyle(rag, 1); g.fillRoundedRect(8, 18, 24, 20, 6);                                   // rags
      g.fillStyle(skin, 1); g.fillRect(4, 20, 6, 14); g.fillRect(30, 20, 6, 14);                  // long arms
      g.fillStyle(0x263238, 1); g.fillTriangle(4, 34, 7, 40, 10, 34); g.fillTriangle(30, 34, 33, 40, 36, 34);   // claws
      g.fillStyle(skin, 1); g.fillCircle(18, 13, 10);                                              // head, hunched to one side
      g.fillStyle(eye, 1); g.fillCircle(14, 12, 2.4); g.fillCircle(21, 11, 2.4);                  // glowing eyes
      g.fillStyle(0x1b1b1b, 1); g.fillRect(13, 17, 9, 2);
      g.lineStyle(1.5, 0x33691e, 1); g.lineBetween(10, 26, 30, 30); g.lineBetween(12, 33, 26, 36);   // torn rag lines
      if (rotten) {
        g.fillStyle(0xd4e157, 1); for (const [x, y, r] of [[11, 8, 2.5], [24, 16, 2], [15, 26, 3], [27, 23, 2.5], [6, 27, 2]]) g.fillCircle(x, y, r);
        g.fillStyle(0x5d4037, 0.6); g.fillCircle(22, 30, 3); g.fillCircle(25, 9, 2);              // rot spots
      }
      g.lineStyle(2, 0x1b5e20, 1); g.strokeCircle(18, 13, 10); g.strokeRoundedRect(8, 18, 24, 20, 6);
    };
    if (id === 'irradiated') return W('enemy_irradiated', (g) => body(g, 0xaed581, 0x4e5b31, 0xeeff41, false));
    if (id === 'rottenIrradiated') return W('enemy_rottenIrradiated', (g) => body(g, 0x9e9d24, 0x3e3a1d, 0xffea00, true));
    return foe.call(this, scene, id, def);
  };
})();
