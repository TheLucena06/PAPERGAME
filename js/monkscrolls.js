/* monkscrolls.js
   Two ★★★ Monk items (owner's designs, Dec 2026). Numbers the design didn't give are PLACEHOLDERS (marked).

   - Scroll of Aura Dashing (skill): for 20 s, every dash costs 10 mana and blasts off: a burst around you that
     deals small-to-moderate damage and knocks back every enemy near you. Not enough mana = a normal dash.
   - Scroll of Failed Anger Management (weapon, blueprint): a literal paper scroll used to hit things. Every hit
     sends paper sheets flying off the enemy; they flutter down and hit whatever they land on.

   Dash blasts + flying sheets: MonkScrollMixin (setupMonkScrolls / updateMonkScrolls).
   The sheets come from one line in WeaponSystem.meleeArc (h.paperSheets). */

SKILL_TYPES.auraDashing = {
  name: 'Scroll of Aura Dashing', short: 'ADSH', kind: 'auraDashing', class: 'melee', sub: 'Monk', price: 140, postBoss: POST_BOSS_2,   // price: PLACEHOLDER
  desc: 'For 20 s, every dash costs 10 mana and\nblasts off: a burst of aura around you\n(16) that knocks back every enemy near\nyou. No mana left: a normal dash.',
  manaCost: 30, cooldownMs: 30000,                // PLACEHOLDER (cooldown counts from the cast)
  durationMs: 20000, dashMana: 10,                // owner
  blast: { radius: 120, damage: 16, knockback: 460, knockbackMs: 200 }   // PLACEHOLDER ("moderate to small damage")
};

SKILL_BEHAVIORS.auraDashing = function (p, d, ctx) {
  p.auraDash = { until: ctx.scene.time.now + d.durationMs, def: d };
  ctx.fx(p.sprite.x, p.sprite.y, 50, 0x4fc3f7, 260);   // spectral light blue (owner)
  return true;
};

WEAPON_TYPES.angerScroll = {
  name: 'Scroll of Failed Anger Management', short: 'ANGR', kind: 'melee', class: 'melee', sub: 'Monk', type: 'scroll',
  price: 140, postBoss: POST_BOSS_2, blueprint: 'angerScroll',                                     // price: PLACEHOLDER
  desc: 'A paper scroll, swung in anger (36).\nEvery hit throws 2 paper sheets up: they\nflutter down onto the enemy (12 each,\nalso hitting anyone next to it).',
  // all numbers PLACEHOLDER
  damage: 36, range: 66, arcDeg: 120, cooldownMs: 400, maxTargets: 3, knockback: 200, knockbackMs: 100, swingFxMs: 120,
  paperSheets: { count: 2, damage: 12, radius: 30, flyMs: 650, minDist: 0, maxDist: 28, max: 24 },   // land on / right next to the enemy
  visual: { style: 'scrollClub', color: 0xfff8e1, shade: 0xd7ccc8, ink: 0x5d4037, ribbon: 0xc62828, swing: 0xffe0b2 }
};
BLUEPRINT_TYPES.angerScroll = { name: 'Scroll of Failed Anger Management', from: ['champion', 'mimic', 'boss'] };

// Bamboo Staff (★ Monk weapon, owner's design, Dec 2026): medium reach, mediocre damage, and it cancels enemy
// charge-ups like the Monk's punches (`interrupts`). Numbers: PLACEHOLDER.
WEAPON_TYPES.bambooStaff = {
  name: 'Bamboo Staff', short: 'BMBO', kind: 'melee', class: 'melee', sub: 'Monk', type: 'staff', price: 40,      // price: PLACEHOLDER
  desc: 'A long bamboo pole (18, up to 2 enemies,\nmedium reach). Hitting an enemy that is\nwinding up an attack cancels it.',
  damage: 18, range: 92, arcDeg: 70, cooldownMs: 420, maxTargets: 2, knockback: 170, knockbackMs: 110, swingFxMs: 140,
  interrupts: true,
  visual: { style: 'bamboo', length: 54, color: 0x9ccc65, dark: 0x558b2f, node: 0x33691e, swing: 0xc5e1a5 }
};

const MonkScrolls = {
  // a melee hit with a paperSheets weapon: sheets pop off the enemy and flutter down around it
  sheets(ctx, e, p, ps) {
    const sc = ctx.scene, list = sc.paperSheets;
    if (!list) return;
    for (let i = 0; i < ps.count && list.length < ps.max; i++) {
      const a = Math.random() * Math.PI * 2, dist = ps.minDist + Math.random() * (ps.maxDist - ps.minDist);
      let tx = e.x + Math.cos(a) * dist, ty = e.y + Math.sin(a) * dist;
      if (sc.rooms.solidAt(tx, ty)) { tx = e.x + Math.cos(a) * 20; ty = e.y + Math.sin(a) * 20; }
      list.push({ x0: e.x, y0: e.y, x1: tx, y1: ty, born: sc.time.now, ps: ps, owner: p, landed: false, rot: Math.random() * 6, spin: (Math.random() < 0.5 ? -1 : 1) * (4 + Math.random() * 4) });
    }
  },
  // Monk punches cancel charge-up attacks (windups, tells, casts) of regular enemies: a short stun cancels the attack,
  // and it can't start again right away (PLACEHOLDER: 0.2 s stun, 0.7 s before it may attack again)
  CHARGE_UP: /^(windup|cast|summon|charge)$|Wind$|[Tt]ell$/,
  interrupt(ctx, e, p) {
    if (!e.state || !this.CHARGE_UP.test(e.state) || e.isBossPart || (e.def && (e.def.boss || e.def.bossPart || e.def.miniBoss))) return;
    ctx.enemies.stun(e, 200);
    e.attackCdMs = Math.max(e.attackCdMs || 0, 700);
    const sc = ctx.scene;
    if (sc.hud && sc.hud.floatText) sc.hud.floatText(e.x, e.y - ((e.def && e.def.size) || 20) / 2 - 12, 'Interrupted', '#ef6c00');
  },
  blast(p, d, ctx) {
    const b = d.blast, x = p.sprite.x, y = p.sprite.y, list = ctx.enemies.targets(), dmg = Math.round(b.damage * p.stats.damageMul);
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      if (!e.active || e.state === 'bones' || e.state === 'dust' || (e.isBossPart && !e.surfaced)) continue;
      const dx = e.x - x, dy = e.y - y, r = b.radius + ((e.def && e.def.size) || 20) / 2;
      if (dx * dx + dy * dy > r * r) continue;
      const len = Math.sqrt(dx * dx + dy * dy) || 1;
      ctx.hitEnemy(e, dmg, dx / len, dy / len, b.knockback, b.knockbackMs, p);
    }
    const sc = ctx.scene;
    if (sc.auraBlasts) sc.auraBlasts.push({ x: x, y: y, r: b.radius, born: sc.time.now, dx: p.dashX || 0, dy: p.dashY || 0 });
    if (ctx.shake) ctx.shake(90, 0.004);
  }
};

const MonkScrollMixin = {
  setupMonkScrolls() {
    this.paperSheets = [];
    this.auraBlasts = [];
    this.monkFloorG = this.add.graphics().setDepth(2.6);
    this.monkTopG = this.add.graphics().setDepth(9.4);
  },
  monkScrollsRoom() {
    this.paperSheets.length = 0; this.auraBlasts.length = 0;   // the 20 s of Aura Dashing carry on into the next room
  },
  updateMonkScrolls(dt) {
    if (!this.monkTopG) return;
    const now = this.time.now, g = this.monkFloorG, top = this.monkTopG, ctx = this.combatContext;
    g.clear(); top.clear();
    // Scroll of Aura Dashing: a blast at the start of every dash while it lasts
    const ps = this.players || [];
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i];
      if (!p || !p.sprite) continue;
      const dashing = p.dashMs > 0;
      const ad = p.auraDash;
      if (ad && now >= ad.until) p.auraDash = null;
      if (dashing && !p.wasDashing && p.auraDash && this.mode === 'play' && p.spendMana(p.auraDash.def.dashMana)) MonkScrolls.blast(p, p.auraDash.def, ctx);
      p.wasDashing = dashing;
      if (p.auraDash && p.alive !== false) {                     // the aura while it lasts (flickers in the last 2 s)
        const left = p.auraDash.until - now, a = left < 2000 ? 0.5 + 0.5 * Math.sin(now / 60) : 1;
        top.lineStyle(2, 0x4fc3f7, 0.6 * a); top.strokeCircle(p.sprite.x, p.sprite.y, 20 + 2 * Math.sin(now / 120));
        for (let k = 0; k < 4; k++) {
          const ang = now / 300 + k * Math.PI / 2, fx = p.sprite.x + Math.cos(ang) * 20, fy = p.sprite.y + Math.sin(ang) * 20;
          top.fillStyle(0xb3e5fc, 0.8 * a); top.fillTriangle(fx - 3, fy + 2, fx + 3, fy + 2, fx, fy - 7);
        }
      }
    }
    // blasts: an aura ring bursting out + streaks thrown backwards from the dash
    const B = this.auraBlasts;
    for (let i = B.length - 1; i >= 0; i--) {
      const b = B[i], t = (now - b.born) / 380;
      if (t >= 1) { B.splice(i, 1); continue; }
      const rr = b.r * (0.3 + 0.7 * t);
      g.fillStyle(0x80d8ff, 0.22 * (1 - t)); g.fillCircle(b.x, b.y, rr);
      top.lineStyle(5, 0x4fc3f7, 0.85 * (1 - t)); top.strokeCircle(b.x, b.y, rr);
      top.lineStyle(2, 0xe1f5fe, 0.9 * (1 - t)); top.strokeCircle(b.x, b.y, rr * 0.8);
      for (let k = 0; k < 8; k++) {
        const ang = k * Math.PI / 4 + 0.2, r0 = rr * 0.55, r1 = rr * 1.05;
        top.lineStyle(2, 0xb3e5fc, 0.8 * (1 - t));
        top.lineBetween(b.x + Math.cos(ang) * r0, b.y + Math.sin(ang) * r0, b.x + Math.cos(ang) * r1, b.y + Math.sin(ang) * r1);
      }
    }
    // paper sheets: fly out in an arc, flutter, land (hitting what's there), then lie on the floor for a moment
    const S = this.paperSheets;
    let list = null;
    for (let i = S.length - 1; i >= 0; i--) {
      const s = S[i], ps = s.ps, t = (now - s.born) / ps.flyMs;
      if (t >= 2.2) { S.splice(i, 1); continue; }
      const k = Math.min(1, t), e2 = 1 - (1 - k) * (1 - k);
      const x = s.x0 + (s.x1 - s.x0) * e2 + (k < 1 ? Math.sin(t * 9 + s.rot) * 7 * (1 - k) : 0);
      const gy = s.y0 + (s.y1 - s.y0) * e2, h = k < 1 ? Math.sin(k * Math.PI) * 34 : 0;
      if (k >= 1 && !s.landed) {
        s.landed = true;
        if (this.mode === 'play') {
          list = list || this.enemies.targets();
          const dmg = Math.round(ps.damage * (s.owner && s.owner.stats ? s.owner.stats.damageMul : 1));
          for (let j = 0; j < list.length; j++) {
            const e = list[j];
            if (!e.active || e.state === 'bones' || e.state === 'dust' || (e.isBossPart && !e.surfaced)) continue;
            const dx = e.x - s.x1, dy = e.y - s.y1, r = ps.radius + ((e.def && e.def.size) || 20) / 2;
            if (dx * dx + dy * dy > r * r) continue;
            const len = Math.sqrt(dx * dx + dy * dy) || 1;
            ctx.hitEnemy(e, dmg, dx / len, dy / len, 120, 80, s.owner);
          }
        }
        if (ctx.fx) ctx.fx(s.x1, s.y1, ps.radius, 0xfff8e1, 160);
      }
      const fade = t > 1.6 ? 1 - (t - 1.6) / 0.6 : 1;
      if (h > 0) { g.fillStyle(0x000000, 0.15); g.fillEllipse(x, gy + 3, 14, 5); }
      const rot = k < 1 ? s.rot + t * s.spin : s.rot + s.spin, sq = k < 1 ? Math.abs(Math.cos(t * 7 + s.rot)) * 0.7 + 0.3 : 1;   // flutter: it turns as it falls
      const cx = x, cy = gy - h, w = 9, hh = 11 * sq, c = Math.cos(rot), sn = Math.sin(rot);
      const P = (u, v) => ({ x: cx + u * c - v * sn, y: cy + u * sn + v * c });
      const G = k < 1 ? top : g;
      G.fillStyle(0xfffdf5, fade); G.fillPoints([P(-w, -hh), P(w, -hh), P(w, hh), P(-w, hh)], true);
      G.lineStyle(1, 0x90a4ae, 0.8 * fade); G.strokePoints([P(-w, -hh), P(w, -hh), P(w, hh), P(-w, hh)], true);
      G.lineStyle(1, 0x9fc5e8, 0.8 * fade);
      for (let r2 = -1; r2 <= 1; r2++) { const a1 = P(-w + 2, r2 * hh * 0.45), a2 = P(w - 2, r2 * hh * 0.45); G.lineBetween(a1.x, a1.y, a2.x, a2.y); }
      G.lineStyle(1, 0xe57373, 0.8 * fade); { const m1 = P(-w + 3, -hh), m2 = P(-w + 3, hh); G.lineBetween(m1.x, m1.y, m2.x, m2.y); }
    }
  }
};
