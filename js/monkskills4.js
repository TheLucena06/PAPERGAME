/* monkskills4.js
   Two ★★★★ Monk skills (owner's designs, Dec 2026). Numbers the design didn't give are PLACEHOLDERS (marked).
   - Cardiac Strike Scroll: for 5 s, every close-range Monk hit (not the Aura Scrolls) marks the enemy: a heart that
     beats faster and faster, then stops: heavy damage a few seconds later. (WeaponSystem.meleeArc is wrapped.)
   - Karma Scroll: for 7 s, every enemy that dies (anyone's kill) heals you 7.5% of your max HP. (EnemyManager.die.)
   Marks, detonations and the karma wheel are drawn by MonkSkill4Mixin. */

Object.assign(SKILL_TYPES, {
  cardiacStrike: {
    name: 'Cardiac Strike: Single Volume', short: 'CRDC', kind: 'cardiacStrike', class: 'melee', sub: 'Monk', price: 200, postBoss: POST_BOSS_3,   // price: PLACEHOLDER
    desc: 'For 5 s, every close-range Monk hit (not\nAura Combat) marks the enemy\'s heart:\n2.5 s later it stops: 90 damage. One mark\nper enemy at a time.',
    manaCost: 50, cooldownMs: 18000,              // PLACEHOLDER
    durationMs: 5000,                             // owner
    markMs: 2500, damage: 90                      // PLACEHOLDER ("heavy damage after a few seconds")
  },
  karmaScroll: {
    name: 'Karma: Single Volume', short: 'KRMA', kind: 'karma', class: 'melee', sub: 'Monk', price: 200, postBoss: POST_BOSS_3,               // price: PLACEHOLDER
    desc: 'For 7 s, every enemy that dies heals you\n7.5% of your max HP.',
    manaCost: 40, cooldownMs: 22000,              // PLACEHOLDER
    durationMs: 7000, healPct: 7.5                // owner
  }
});

SKILL_BEHAVIORS.cardiacStrike = function (p, d, ctx) {
  p.cardiac = { until: ctx.scene.time.now + d.durationMs, def: d };
  ctx.fx(p.sprite.x, p.sprite.y, 40, 0xe53935, 220);
  return true;
};
SKILL_BEHAVIORS.karma = function (p, d, ctx) {
  p.karma = { until: ctx.scene.time.now + d.durationMs, def: d };
  ctx.fx(p.sprite.x, p.sprite.y, 40, 0xffd54f, 220);
  return true;
};

const MonkSkills4 = {
  closeRange(wd) { return wd && wd.sub === 'Monk' && !wd.auraShot && wd.kind !== 'auraSphere'; }
};

(function () {
  // Cardiac Strike: Monk melee hits during the 5 s mark what they hit
  const arc = WeaponSystem.meleeArc;
  WeaponSystem.meleeArc = function (p, h, ctx, parry, w) {
    const c = p.cardiac, sc = ctx.scene;
    if (!c || sc.time.now >= c.until || !MonkSkills4.closeRange(w && w.def)) return arc.apply(this, arguments);
    const hit = ctx.hitEnemy, struck = [];
    ctx.hitEnemy = function (e) { struck.push(e); return hit.apply(this, arguments); };
    try { return arc.apply(this, arguments); }
    finally {
      ctx.hitEnemy = hit;
      for (const e of struck) {
        if (!e.active || e.heartMark || e.state === 'bones' || e.state === 'dust') continue;
        e.heartMark = { at: sc.time.now + c.def.markMs, total: c.def.markMs, dmg: c.def.damage, owner: p };
      }
    }
  };
  // Karma: deaths heal whoever has it running
  const die = EnemyManager.prototype.die;
  EnemyManager.prototype.die = function (e) {
    const sc = this.scene, now = sc.time.now;
    if (e && !e.isBossPart) for (const p of sc.players || []) {
      if (!p || !p.alive || !p.karma || now >= p.karma.until) continue;
      const before = p.hp;
      p.heal(p.karma.def.healPct);
      if (p.hp > before) sc.hud.floatText(p.sprite.x, p.sprite.y - 30, '+' + (p.hp - before), '#43a047');
      if (sc.karmaFx) sc.karmaFx.push({ x0: e.x, y0: e.y, p: p, born: now });
    }
    return die.apply(this, arguments);
  };
  // pooled sprites: no leftover mark
  const spawn = EnemyManager.prototype.spawn;
  EnemyManager.prototype.spawn = function () {
    const e = spawn.apply(this, arguments);
    if (e) e.heartMark = null;
    return e;
  };
})();

const MonkSkill4Mixin = {
  setupMonkSkills4() { this.karmaFx = []; this.heartFx = []; this.monk4G = this.add.graphics().setDepth(9.55); },
  monkSkills4Room() {
    this.karmaFx.length = 0; this.heartFx.length = 0;   // the buffs themselves carry on into the next room
  },
  updateMonkSkills4() {
    if (!this.monk4G) return;
    const g = this.monk4G, now = this.time.now, ctx = this.combatContext;
    g.clear();
    const heart = (x, y, s, col, a) => {
      g.fillStyle(col, a);
      g.fillCircle(x - s * 0.5, y - s * 0.2, s * 0.55); g.fillCircle(x + s * 0.5, y - s * 0.2, s * 0.55);
      g.fillTriangle(x - s * 1.02, y, x + s * 1.02, y, x, y + s * 1.2);
    };
    // heart marks: beat faster as the time runs out, then the heart stops (heavy hit)
    const list = this.enemies ? this.enemies.targets() : [];
    for (let i = 0; i < list.length; i++) {
      const e = list[i], m = e.heartMark;
      if (!m) continue;
      if (!e.active) { e.heartMark = null; continue; }
      const left = m.at - now;
      if (left <= 0) {
        e.heartMark = null;
        if (this.mode === 'play') {
          const p = m.owner, dmg = Math.round(m.dmg * (p && p.stats ? p.stats.damageMul : 1));
          ctx.hitEnemy(e, dmg, 0, 0, 0, 0, p);
          this.hud.floatText(e.x, e.y - 34, 'Cardiac arrest!', '#c62828');
          this.heartFx.push({ x: e.x, y: e.y, born: now });
          if (this.cameras) this.cameras.main.shake(90, 0.004);
        }
        continue;
      }
      const k = 1 - left / m.total, rate = 260 - 190 * k;                      // ms per beat: 260 → 70
      const beat = Math.max(0, Math.sin((now / rate) * Math.PI)) ** 4;
      const s = 4.5 + beat * 2.2, y = e.y - ((e.def && e.def.size) || 20) / 2 - 14;
      heart(e.x, y, s + 1.5, 0x4a0000, 0.5);
      heart(e.x, y, s, 0xe53935, 0.95);
    }
    // the heart stopping: a flat ECG line flash across the enemy
    const H = this.heartFx;
    for (let i = H.length - 1; i >= 0; i--) {
      const f = H[i], t = (now - f.born) / 450;
      if (t >= 1) { H.splice(i, 1); continue; }
      g.lineStyle(3, 0xff5252, 1 - t);
      g.beginPath(); g.moveTo(f.x - 34, f.y); g.lineTo(f.x - 10, f.y); g.lineTo(f.x - 5, f.y - 16); g.lineTo(f.x + 2, f.y + 14);
      g.lineTo(f.x + 7, f.y); g.lineTo(f.x + 34, f.y); g.strokePath();
      g.lineStyle(2, 0xffffff, 0.7 * (1 - t)); g.strokeCircle(f.x, f.y, 10 + 30 * t);
    }
    // active buffs on players: a red pulse (Cardiac) / a turning golden wheel (Karma)
    const ps = this.players || [];
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i];
      if (!p || !p.sprite || !p.alive) continue;
      const x = p.sprite.x, y = p.sprite.y;
      if (p.cardiac && now < p.cardiac.until) {
        const b = Math.max(0, Math.sin(now / 140 * Math.PI)) ** 4;
        g.lineStyle(2, 0xe53935, 0.4 + 0.5 * b); g.strokeCircle(x, y, 20 + 3 * b);
      } else if (p.cardiac) p.cardiac = null;
      if (p.karma && now < p.karma.until) {
        const a0 = now / 600, flick = p.karma.until - now < 1500 ? 0.5 + 0.5 * Math.sin(now / 60) : 1;
        g.lineStyle(2, 0xffd54f, 0.8 * flick); g.strokeCircle(x, y, 27);
        for (let k = 0; k < 8; k++) { const a = a0 + k * Math.PI / 4; g.lineBetween(x + Math.cos(a) * 9, y + Math.sin(a) * 9, x + Math.cos(a) * 27, y + Math.sin(a) * 27); }
        g.lineStyle(2, 0xffd54f, 0.8 * flick); g.strokeCircle(x, y, 9);
      } else if (p.karma) p.karma = null;
    }
    // karma: a golden spark flies from the fallen enemy into you
    const K = this.karmaFx;
    for (let i = K.length - 1; i >= 0; i--) {
      const f = K[i], t = (now - f.born) / 420;
      if (t >= 1 || !f.p.sprite) { K.splice(i, 1); continue; }
      const x = f.x0 + (f.p.sprite.x - f.x0) * t, y = f.y0 + (f.p.sprite.y - f.y0) * t - Math.sin(t * Math.PI) * 30;
      g.fillStyle(0xfff59d, 0.5); g.fillCircle(x, y, 7); g.fillStyle(0xffd54f, 1); g.fillCircle(x, y, 3.5);
    }
  }
};
