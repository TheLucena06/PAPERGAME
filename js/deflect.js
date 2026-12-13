/* deflect.js
   Deflecting Scroll (★★ Monk skill, owner's design, Dec 2026).
   For 5 s you absorb every enemy projectile that reaches you (no damage): shots, bombs, the Chef crew's knives /
   platters / hooks, the Captain's thrown sword. Then what you caught is released into the enemies with your next attack. 50 mana, 18 s cooldown (owner). Other numbers: PLACEHOLDER (marked).
   main.js onEnemyBulletHitsPlayer asks deflectAbsorb() first. Release + visuals: DeflectMixin. */

SKILL_TYPES.deflectScroll = {
  name: 'Deflection: Single Volume', short: 'DFLC', kind: 'deflect', class: 'melee', sub: 'Monk', price: 80, postBoss: POST_BOSS_1,   // price: PLACEHOLDER
  desc: 'For 5 s you catch every enemy projectile\nthat reaches you (shots, bombs, knives...):\nno damage. Then your next attack throws\nthem all back into the enemies (x1.5).',
  manaCost: 50, cooldownMs: 18000, durationMs: 5000,          // owner
  maxStored: 30, releaseMul: 1.5, releaseSpeed: 660            // PLACEHOLDER (x1.5 like a parry reflect)
};

SKILL_BEHAVIORS.deflect = function (p, d, ctx) {
  const now = ctx.scene.time.now;
  p.deflect = { until: now + d.durationMs, def: d, stored: [], ready: false };
  p.deflectHeld = !!p.input.attack;            // an attack already held when casting doesn't count as "the next attack"
  ctx.fx(p.sprite.x, p.sprite.y, 44, 0xfff8e1, 240);
  return true;
};

const DeflectMixin = {
  setupDeflect() { this.deflectG = this.add.graphics().setDepth(9.35); },
  // an enemy shot reaches a deflecting player: catch it (true = handled, no damage)
  deflectAbsorb(p, bullet) {
    const df = p.deflect;
    if (!df || df.ready || this.time.now >= df.until) return false;
    if (df.stored.length < df.def.maxStored) df.stored.push({ damage: bullet.damage, a: Math.random() * 6.28 });
    this.enemyBullets.kill(bullet);
    this.hud.addFx(bullet.x, bullet.y, 12, 0xfff3c4, 140);
    return true;
  },
  // every other kind of enemy projectile (owner: "every type"): bombs in the air or on the floor next to you, the
  // Chef crew's knives / platters / hooks, the Captain's thrown sword. Bullets are caught in deflectAbsorb.
  deflectCatchOthers(p) {
    const df = p.deflect, x = p.sprite.x, y = p.sprite.y, R = p.stats.size / 2;
    const keep = (dmg, fx, fy) => {
      if (df.stored.length < df.def.maxStored) df.stored.push({ damage: Math.max(1, Math.round(dmg)), a: Math.random() * 6.28 });
      this.hud.addFx(fx, fy, 14, 0xfff3c4, 160);
    };
    const near = (ox, oy, r) => { const dx = ox - x, dy = oy - y; return dx * dx + dy * dy <= (r + R) * (r + R); };
    const H = this.hazards && this.hazards.list;
    if (H) for (let i = 0; i < H.length; i++) {
      const h = H[i];
      if (!h.active || (h.kind !== 'lob' && h.kind !== 'bomb') || !h.def) continue;
      if (!near(h.x, h.y, h.kind === 'lob' ? 30 : 40)) continue;
      h.active = false;
      keep((h.def.damage || 10) * (h.dmgMul || 1), h.x, h.y);
    }
    const lists = [['chefKnives', 12, (k) => (k.dmg || 10) * (k.mul || 1) * (k.owner && k.owner.dmgMul ? k.owner.dmgMul : 1)],
                   ['chefPlatters', 22, (q) => CHEF_RULES.waiter.damage * (q.owner && q.owner.dmgMul ? q.owner.dmgMul : 1)],
                   ['chefHooks', 16, () => 8]];
    for (const [key, r, dmgOf] of lists) {
      const L = this[key];
      if (!L) continue;
      for (let i = L.length - 1; i >= 0; i--) {
        const o = L[i];
        // fast things (knives): also catch the ones that will reach you next frame
        if (!near(o.x, o.y, r) && !(o.vx !== undefined && near(o.x + o.vx * 0.06, o.y + o.vy * 0.06, r))) continue;
        L.splice(i, 1);
        keep(dmgOf(o), o.x, o.y);
      }
    }
    // the Captain's sword has to fly back to him: it just can't cut you this pass (caught once per pass)
    const es = this.enemies.targets();
    for (let i = 0; i < es.length; i++) {
      const e = es[i], sw = e.active && e.cSword;
      if (!sw || !sw.hitCd || !near(sw.x, sw.y, 30)) continue;
      const pi = this.players.indexOf(p);
      if ((sw.hitCd[pi] || 0) > sw.ms + 60000) continue;
      sw.hitCd[pi] = sw.ms + 1e9;
      keep(GUARD_RULES.captain.toss.damage * e.dmgMul, sw.x, sw.y);
    }
  },

  // throw the caught shots at the enemies (nearest first, shared out), or along the aim if there are none
  deflectRelease(p) {
    const df = p.deflect, d = df.def, px = p.sprite.x, py = p.sprite.y;
    const list = this.enemies.targets().filter((e) => e.active && e.state !== 'bones' && e.state !== 'dust' && !(e.isBossPart && !e.surfaced));
    list.sort((a, b) => ((a.x - px) * (a.x - px) + (a.y - py) * (a.y - py)) - ((b.x - px) * (b.x - px) + (b.y - py) * (b.y - py)));
    const n = df.stored.length, base = Math.atan2(p.input.aimY, p.input.aimX);
    for (let i = 0; i < n; i++) {
      let ang;
      if (list.length) { const t = list[i % Math.min(list.length, 6)]; ang = Math.atan2(t.y - py, t.x - px) + (Math.random() - 0.5) * 0.12; }
      else ang = base + (i - (n - 1) / 2) * 0.12;
      const dmg = Math.max(1, Math.round(df.stored[i].damage * d.releaseMul * p.stats.damageMul));
      const sx = px + Math.cos(ang) * 16, sy = py + Math.sin(ang) * 16;
      const b = this.playerBullets.fire(sx, sy, Math.cos(ang), Math.sin(ang), d.releaseSpeed, dmg, 1400, p, 'reflect');
      if (b) b.reflected = true;
    }
    this.hud.addFx(px, py, 40, 0xfff3c4, 260);
    if (this.cameras && n >= 5) this.cameras.main.shake(120, 0.004);
    p.deflect = null;
  },
  updateDeflect() {
    if (!this.deflectG) return;
    const g = this.deflectG, now = this.time.now;
    g.clear();
    const ps = this.players || [];
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i], df = p && p.deflect;
      if (!df) continue;
      if (!p.alive) { p.deflect = null; continue; }
      const atk = !!p.input.attack;
      if (!df.ready && now >= df.until) {
        if (!df.stored.length) { p.deflect = null; continue; }
        df.ready = true;
      }
      if (df.ready && atk && !p.deflectHeld && this.mode === 'play') { this.deflectRelease(p); p.deflectHeld = atk; continue; }
      p.deflectHeld = atk;
      if (!df.ready && this.mode === 'play') this.deflectCatchOthers(p);
      const x = p.sprite.x, y = p.sprite.y;
      if (!df.ready) {
        // catching: a spinning paper seal around you
        const left = (df.until - now) / df.def.durationMs;
        g.lineStyle(3, 0xfff8e1, 0.85); g.strokeCircle(x, y, 28);
        g.lineStyle(2, 0xffcc80, 0.9); g.beginPath(); g.arc(x, y, 32, -Math.PI / 2, -Math.PI / 2 + left * Math.PI * 2); g.strokePath();
        for (let k = 0; k < 6; k++) {
          const a = now / 260 + k * Math.PI / 3, rx = x + Math.cos(a) * 28, ry = y + Math.sin(a) * 28;
          g.fillStyle(0xfffdf5, 0.95); g.fillRect(rx - 3, ry - 4, 6, 8);
          g.lineStyle(1, 0xc62828, 0.8); g.lineBetween(rx - 2, ry, rx + 2, ry);
        }
      }
      // the caught shots circling you (pulsing once they're ready to go)
      const pulse = df.ready ? 0.6 + 0.4 * Math.sin(now / 70) : 0.85;
      for (let k = 0; k < df.stored.length; k++) {
        const st = df.stored[k], a = st.a + now / 400, r = 18 + (k % 3) * 5;
        const sx = x + Math.cos(a) * r, sy = y + Math.sin(a) * r;
        g.fillStyle(0xffb300, 0.3 * pulse); g.fillCircle(sx, sy, 6);
        g.fillStyle(0xffca28, pulse); g.fillCircle(sx, sy, 3.4);
        g.lineStyle(1, 0xe65100, pulse); g.strokeCircle(sx, sy, 3.4);
      }
    }
  }
};
