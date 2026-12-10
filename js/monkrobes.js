/* monkrobes.js
   Two ★★★★ Monk robes (owner's designs, Dec 2026; "upgrades" of the Monk robes). Numbers the design didn't give are
   PLACEHOLDERS (marked).
   - Spiritual Robe: more mana, more mana regen, shorter skill cooldowns, and every punch that lands with a Monk weapon
     (not the Aura Scrolls) gives mana back. (WeaponSystem.meleeArc is wrapped.)
   - Focus Robe: faster, very high dodge, high attack speed, enemies that hit you are stunned for longer, and every
     dodge takes 4 s off your skill cooldowns. (main.js onPlayerHit: MonkRobes.onDodge; stunOnHit > 1 = longer stun.) */

Object.assign(ARMOR_TYPES, {
  spiritualRobe: {
    name: 'Spiritual Robe', short: 'SPRT', class: 'melee', sub: 'Monk', price: 200, postBoss: POST_BOSS_3,   // price: PLACEHOLDER
    desc: 'Def 20%, +40 mana, +80% regen, skill\ncooldowns -25%. Monk punches that land\ngive back 3 mana (not Aura Scrolls).\nSPIRIT BURST: every 100 mana you spend\nblasts the enemies around you (40).',
    mods: { defense: 0.20, maxMana: 40, manaRegenMul: 0.80, skillCooldownMul: -0.25 },                                   // PLACEHOLDER
    manaOnPunch: 3,                                                                                        // PLACEHOLDER
    spiritBurst: { every: 100, radius: 150, damage: 40, knockback: 480, knockbackMs: 200 }                  // every 100: owner; rest PLACEHOLDER
  },
  focusRobe: {
    name: 'Focus Robe', short: 'FOCS', class: 'melee', sub: 'Monk', price: 200, postBoss: POST_BOSS_3,      // price: PLACEHOLDER
    desc: 'Def 15%, +15% speed, dodge 35%, +35% atk\nspeed. Enemies that hit you are stunned\n60% longer. A dodge takes 4 s off your\nskill cooldowns, and COUNTER: your next\nmelee hit is a sure crit and stuns (1 s).',
    mods: { defense: 0.15, moveSpeedMul: 0.15, dodgeChance: 0.35, attackSpeedMul: 0.35, stunOnHit: 1.6 },               // PLACEHOLDER (but the stun + 4 s)
    dodgeCdMs: 4000,                                                                                       // owner
    counter: { stunMs: 1000, keepMs: 4000 }                                                                // PLACEHOLDER (how long the stun / how long the counter waits)
  }
});

const MonkRobes = {
  armor(p) { return p && Catalog.get('armor', p.armor); },
  // Focus Robe: a dodge takes time off both skill cooldowns
  onDodge(scene, p) {
    const a = this.armor(p);
    if (a && a.counter) p.counterUntil = scene.time.now + a.counter.keepMs;   // COUNTER ready
    if (!a || !a.dodgeCdMs || !p.skillCdMs) return;
    let cut = false;
    for (let i = 0; i < p.skillCdMs.length; i++) if (p.skillCdMs[i] > 0) { p.skillCdMs[i] = Math.max(0, p.skillCdMs[i] - a.dodgeCdMs); cut = true; }
    if (cut) scene.hud.floatText(p.sprite.x, p.sprite.y - 40, '-' + Math.round(a.dodgeCdMs / 1000) + 's', '#00897b');
  }
};

// meleeArc wrapper: Spiritual Robe mana on a landed Monk punch; Focus Robe COUNTER (sure crit + stun) on the next hit
(function () {
  const arc = WeaponSystem.meleeArc;
  WeaponSystem.meleeArc = function (p, h, ctx, parry, w) {
    const a = MonkRobes.armor(p), wd = w && w.def;
    const mana = a && a.manaOnPunch && wd && wd.sub === 'Monk' && !wd.auraShot && wd.kind !== 'auraSphere';
    const counter = a && a.counter && p.counterUntil > ctx.scene.time.now;
    if (!mana && !counter) return arc.apply(this, arguments);
    const hit = ctx.hitEnemy, struck = [], crit0 = p.stats.critChance;
    ctx.hitEnemy = function (e) { struck.push(e); return hit.apply(this, arguments); };
    if (counter) p.stats.critChance = 1;
    try { return arc.apply(this, arguments); }
    finally {
      ctx.hitEnemy = hit; p.stats.critChance = crit0;
      if (struck.length && mana) p.mana = Math.min(p.stats.maxMana, p.mana + a.manaOnPunch);
      if (struck.length && counter) {
        p.counterUntil = 0;
        for (const e of struck) if (e.active) ctx.enemies.stun(e, a.counter.stunMs);
        const sc = ctx.scene;
        sc.hud.floatText(struck[0].x, struck[0].y - 30, 'Counter!', '#00897b');
        if (sc.cameras) sc.cameras.main.shake(110, 0.006);
        if (sc.monkRobeFx) sc.monkRobeFx.push({ kind: 'counter', x: struck[0].x, y: struck[0].y, born: sc.time.now, r: 34 });
      }
    }
  };
})();

const MonkRobeMixin = {
  setupMonkRobes() { this.monkRobeFx = []; this.monkRobeG = this.add.graphics().setDepth(9.45); },
  monkRobesRoom() { this.monkRobeFx.length = 0; for (const p of this.players || []) if (p) { p.counterUntil = 0; p.lastManaSeen = undefined; } },
  updateMonkRobes() {
    if (!this.monkRobeG) return;
    const g = this.monkRobeG, now = this.time.now, ctx = this.combatContext;
    g.clear();
    const ps = this.players || [];
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i];
      if (!p || !p.sprite) continue;
      const a = MonkRobes.armor(p);
      // SPIRIT BURST: count every drop of mana (spells, aura shots, drains...), burst at each 100
      if (a && a.spiritBurst && p.alive) {
        if (p.lastManaSeen !== undefined && p.mana < p.lastManaSeen) p.spiritSpent = (p.spiritSpent || 0) + (p.lastManaSeen - p.mana);
        while ((p.spiritSpent || 0) >= a.spiritBurst.every) { p.spiritSpent -= a.spiritBurst.every; if (this.mode === 'play') this.spiritBurst(p, a.spiritBurst, ctx); }
        // a ring of little spirit flames that fills up toward the next burst
        const k = (p.spiritSpent || 0) / a.spiritBurst.every, n = Math.floor(k * 8);
        for (let j = 0; j < n; j++) {
          const ang = now / 900 + j * Math.PI / 4, fx = p.sprite.x + Math.cos(ang) * 24, fy = p.sprite.y + Math.sin(ang) * 24;
          g.fillStyle(0x80deea, 0.7); g.fillCircle(fx, fy, 2.4);
        }
      } else p.spiritSpent = 0;
      p.lastManaSeen = p.mana;
      // COUNTER ready: a teal glint circling you
      if (p.counterUntil > now && p.alive) {
        const pulse = 0.6 + 0.4 * Math.sin(now / 70);
        g.lineStyle(2, 0x26a69a, pulse); g.strokeCircle(p.sprite.x, p.sprite.y, 22);
        const ang = now / 120; g.fillStyle(0xe0f2f1, pulse); g.fillCircle(p.sprite.x + Math.cos(ang) * 22, p.sprite.y + Math.sin(ang) * 22, 3);
      }
    }
    const F = this.monkRobeFx;
    for (let i = F.length - 1; i >= 0; i--) {
      const f = F[i], t = (now - f.born) / (f.kind === 'burst' ? 420 : 260);
      if (t >= 1) { F.splice(i, 1); continue; }
      if (f.kind === 'burst') {
        const rr = f.r * (0.25 + 0.75 * t);
        g.fillStyle(0x80deea, 0.25 * (1 - t)); g.fillCircle(f.x, f.y, rr);
        g.lineStyle(5, 0x4dd0e1, 0.85 * (1 - t)); g.strokeCircle(f.x, f.y, rr);
        g.lineStyle(2, 0xe0f7fa, 0.9 * (1 - t)); g.strokeCircle(f.x, f.y, rr * 0.82);
      } else {
        g.lineStyle(4 * (1 - t) + 1, 0x26a69a, 0.9 * (1 - t)); g.strokeCircle(f.x, f.y, f.r * (0.5 + t));
        for (let k = 0; k < 6; k++) { const ang = k * Math.PI / 3, r0 = f.r * 0.4, r1 = f.r * (0.6 + t * 0.8); g.lineBetween(f.x + Math.cos(ang) * r0, f.y + Math.sin(ang) * r0, f.x + Math.cos(ang) * r1, f.y + Math.sin(ang) * r1); }
      }
    }
  },
  spiritBurst(p, b, ctx) {
    const x = p.sprite.x, y = p.sprite.y, list = this.enemies.targets(), dmg = Math.round(b.damage * p.stats.damageMul);
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      if (!e.active || e.state === 'bones' || e.state === 'dust' || (e.isBossPart && !e.surfaced)) continue;
      const dx = e.x - x, dy = e.y - y, r = b.radius + ((e.def && e.def.size) || 20) / 2;
      if (dx * dx + dy * dy > r * r) continue;
      const len = Math.sqrt(dx * dx + dy * dy) || 1;
      ctx.hitEnemy(e, dmg, dx / len, dy / len, b.knockback, b.knockbackMs, p);
    }
    this.monkRobeFx.push({ kind: 'burst', x: x, y: y, r: b.radius, born: this.time.now });
    this.hud.floatText(x, y - 34, 'Spirit Burst', '#00acc1');
    if (this.cameras) this.cameras.main.shake(120, 0.005);
  }
};
