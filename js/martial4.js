/* martial4.js
   4th Martial Arts Scroll (★★★★ Monk weapon, owner's design, Dec 2026). Numbers the design didn't give are
   PLACEHOLDERS (marked).

   Hold attack: a barrage of very quick close-range punches. Kept it up for 2.5 s? Letting go throws a kick that
   knocks enemies back hard and stuns them. (A melee weapon with `barrage`: WEAPON_BEHAVIORS.melee is wrapped.)
   The charge ring + punch flashes: Martial4Mixin. */

WEAPON_TYPES.martialScroll4 = {
  name: '4th Martial Arts Scroll', short: 'MAS4', kind: 'melee', class: 'melee', sub: 'Monk', type: 'fist',
  price: 200, postBoss: POST_BOSS_3,                                                                // tier + price: PLACEHOLDER
  desc: 'Hold attack: a barrage of very quick\npunches (12 each, up to 3 enemies, very\nclose). Held for 2.5 s? Let go for a\nkick: 120, huge knockback, stun 1.6 s.',
  // all numbers PLACEHOLDER (3rd Martial Arts Scroll: 36 every 340 ms)
  damage: 12, range: 54, arcDeg: 85, cooldownMs: 80, maxTargets: 3, knockback: 40, knockbackMs: 40, swingFxMs: 60,
  barrage: {
    finisherMs: 2500,                                                                               // owner
    finisher: { damage: 120, range: 84, arcDeg: 150, maxTargets: 6, knockback: 820, knockbackMs: 260, stunMs: 1600 }
  },
  visual: { style: 'fist', color: 0xffe0b2, outline: 0x3e2723, swing: 0xffab40, wrap: 0x1565c0 }
};

const Martial4 = {
  update(p, w, dt, ctx) {
    const d = w.def, b = d.barrage, sc = ctx.scene;
    if (w.cooldownMs > 0) w.cooldownMs -= dt;
    if (p.input.attack) {
      w.holdMs = (w.holdMs || 0) + dt;
      if (w.cooldownMs > 0) return;
      w.cooldownMs = d.cooldownMs / p.stats.attackSpeedMul;
      const a = Math.atan2(p.input.aimY, p.input.aimX);
      w.swingAngle = a + (Math.random() - 0.5) * 0.6;               // the fists land all over the place
      w.swingKind = 'normal'; w.swingRange = d.range; w.swingArc = d.arcDeg; w.swingFxMs = d.swingFxMs; w.swingParry = false;
      WeaponSystem.meleeArc(p, d, ctx, false, w);
      if (sc.barrageFx) {
        const ja = a + (Math.random() - 0.5) * 1.1, r = d.range * (0.45 + Math.random() * 0.5);
        sc.barrageFx.push({ x: p.sprite.x + Math.cos(ja) * r, y: p.sprite.y + Math.sin(ja) * r, a: ja, born: sc.time.now });
      }
      if (ctx.lightArc) ctx.lightArc(p, d.range);
      return;
    }
    if (!w.holdMs) return;
    const ready = w.holdMs >= b.finisherMs;
    w.holdMs = 0;
    if (!ready) return;
    // the kick
    const f = b.finisher;
    w.swingAngle = Math.atan2(p.input.aimY, p.input.aimX);
    w.swingKind = 'heavy'; w.swingRange = f.range; w.swingArc = f.arcDeg; w.swingFxMs = 260; w.swingParry = false;
    WeaponSystem.meleeArc(p, f, ctx, false, w);
    w.cooldownMs = 350;
    if (ctx.shake) ctx.shake(200, 0.012);
    if (sc.barrageKicks) sc.barrageKicks.push({ x: p.sprite.x, y: p.sprite.y, a: w.swingAngle, r: f.range, born: sc.time.now });
    if (ctx.fx) ctx.fx(p.sprite.x + p.input.aimX * f.range * 0.6, p.sprite.y + p.input.aimY * f.range * 0.6, 36, 0xffab40, 260);
  }
};

(function () {
  const melee = WEAPON_BEHAVIORS.melee;
  WEAPON_BEHAVIORS.melee = function (p, w, dt, ctx) {
    if (w.def.barrage) return Martial4.update(p, w, dt, ctx);
    return melee(p, w, dt, ctx);
  };
})();

const Martial4Mixin = {
  setupMartial4() { this.barrageFx = []; this.barrageKicks = []; this.martial4G = this.add.graphics().setDepth(9.2); },
  martial4Room() { this.barrageFx.length = 0; this.barrageKicks.length = 0; },
  updateMartial4() {
    if (!this.martial4G) return;
    const g = this.martial4G, now = this.time.now;
    g.clear();
    // the charge ring: fills over 2.5 s of barrage, then glows (let go = kick)
    const ps = this.players || [];
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i], w = p && p.weapon;
      if (!w || !w.def.barrage || !w.holdMs || !p.alive) continue;
      const k = Math.min(1, w.holdMs / w.def.barrage.finisherMs), x = p.sprite.x, y = p.sprite.y;
      g.lineStyle(3, 0x000000, 0.15); g.strokeCircle(x, y, 26);
      if (k < 1) {
        g.lineStyle(3, 0xffab40, 0.9); g.beginPath(); g.arc(x, y, 26, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); g.strokePath();
      } else {
        const pulse = 0.6 + 0.4 * Math.sin(now / 50);
        g.lineStyle(4, 0xffd740, pulse); g.strokeCircle(x, y, 26);
        g.lineStyle(2, 0xffffff, pulse * 0.8); g.strokeCircle(x, y, 30 + 2 * Math.sin(now / 70));
      }
    }
    // punch flashes: a small burst + speed lines where each fist lands
    const F = this.barrageFx;
    for (let i = F.length - 1; i >= 0; i--) {
      const f = F[i], t = (now - f.born) / 140;
      if (t >= 1) { F.splice(i, 1); continue; }
      g.fillStyle(0xffe0b2, 0.9 * (1 - t)); g.fillCircle(f.x, f.y, 5 + 6 * t);
      g.lineStyle(2, 0xffab40, 0.8 * (1 - t));
      for (let k = -1; k <= 1; k++) {
        const a = f.a + k * 0.5, r0 = 6 + 8 * t, r1 = r0 + 7;
        g.lineBetween(f.x + Math.cos(a) * r0, f.y + Math.sin(a) * r0, f.x + Math.cos(a) * r1, f.y + Math.sin(a) * r1);
      }
    }
    // the kick: a big sweeping arc + a shock ring
    const K = this.barrageKicks;
    for (let i = K.length - 1; i >= 0; i--) {
      const q = K[i], t = (now - q.born) / 320;
      if (t >= 1) { K.splice(i, 1); continue; }
      g.lineStyle(10 * (1 - t) + 2, 0xffab40, 0.85 * (1 - t));
      g.beginPath(); g.arc(q.x, q.y, q.r * (0.8 + 0.3 * t), q.a - 1.3, q.a + 1.3); g.strokePath();
      g.lineStyle(3, 0xfff3e0, 0.8 * (1 - t)); g.strokeCircle(q.x + Math.cos(q.a) * q.r * 0.7, q.y + Math.sin(q.a) * q.r * 0.7, 10 + 40 * t);
    }
  }
};
