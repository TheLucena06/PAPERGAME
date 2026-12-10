/* incense.js
   Incense (★★ Monk skill, owner's design, Dec 2026). Numbers the design didn't give are PLACEHOLDERS (marked).
   Put down a burning incense stick: a medium circle of smoke. While you're inside it you dodge more and get +10% crit
   chance; enemies inside are slowed (moving AND attacking: EnemyManager slowMul covers both), so punches land easier.
   Players' bonuses: Stats.build is wrapped (p.inIncense, recalculated when it changes). Drawn by IncenseMixin. */

SKILL_TYPES.incense = {
  name: 'Incense', short: 'INCS', kind: 'incense', class: 'melee', sub: 'Monk', price: 80, postBoss: POST_BOSS_1,   // price: PLACEHOLDER
  desc: 'Light an incense stick for 8 s: a circle of\nsmoke (3 tiles). Inside it you get +15%\ndodge and +10% crit; enemies inside move\nand attack 35% slower.',
  manaCost: 30, cooldownMs: 14000,                 // PLACEHOLDER
  radius: 190, durationMs: 8000,                   // PLACEHOLDER ("medium range")
  dodge: 0.15, crit: 0.10, enemySlow: 0.35         // crit 10%: owner; the rest PLACEHOLDER
};

SKILL_BEHAVIORS.incense = function (p, d, ctx) {
  const sc = ctx.scene;
  if (!sc.incenses) return false;
  // one incense per player: a new one replaces the old
  for (let i = sc.incenses.length - 1; i >= 0; i--) if (sc.incenses[i].owner === p) sc.incenses.splice(i, 1);
  sc.incenses.push({ x: p.sprite.x, y: p.sprite.y + 6, def: d, owner: p, born: sc.time.now, until: sc.time.now + d.durationMs, puffs: [] });
  ctx.fx(p.sprite.x, p.sprite.y, 30, 0xd7ccc8, 220);
  return true;
};

(function () {
  const build = Stats.build;
  Stats.build = function (player) {
    const s = build.call(this, player);
    const d = player && player.inIncense;
    if (d) { s.dodgeChance += d.dodge; s.critChance += d.crit; }
    return s;
  };
})();

const IncenseMixin = {
  setupIncense() { this.incenses = []; this.incenseG = this.add.graphics().setDepth(2.7); this.incenseTopG = this.add.graphics().setDepth(9.25); },
  incenseRoom() {
    this.incenses.length = 0;
    for (const p of this.players || []) if (p && p.inIncense) { p.inIncense = null; p.recalcStats(); }
  },
  updateIncense(dt) {
    if (!this.incenseG) return;
    const g = this.incenseG, top = this.incenseTopG, now = this.time.now, L = this.incenses;
    g.clear(); top.clear();
    for (let i = L.length - 1; i >= 0; i--) if (now >= L[i].until) L.splice(i, 1);
    // players inside: dodge + crit (stats rebuilt only when that changes)
    const ps = this.players || [];
    for (let k = 0; k < ps.length; k++) {
      const p = ps[k];
      if (!p || !p.sprite) continue;
      let inside = null;
      for (let i = 0; i < L.length; i++) {
        const c = L[i], dx = p.sprite.x - c.x, dy = p.sprite.y - c.y;
        if (dx * dx + dy * dy <= c.def.radius * c.def.radius) { inside = c.def; break; }
      }
      if (inside !== (p.inIncense || null)) { p.inIncense = inside; p.recalcStats(); }
    }
    if (!L.length) return;
    // enemies inside: slowed (refreshed every frame while they stay)
    const list = this.enemies.targets();
    for (let i = 0; i < L.length; i++) {
      const c = L[i], r = c.def.radius, left = (c.until - now) / c.def.durationMs;
      if (this.mode === 'play') for (let k = 0; k < list.length; k++) {
        const e = list[k];
        if (!e.active || e.isBossPart) continue;
        const dx = e.x - c.x, dy = e.y - c.y, rr = r + ((e.def && e.def.size) || 20) / 2;
        if (dx * dx + dy * dy <= rr * rr) this.enemies.slow(e, 250, c.def.enemySlow);
      }
      // the smoke circle: a soft haze, a wavy rim of smoke
      const fade = Math.min(1, (c.until - now) / 600, (now - c.born) / 300);
      g.fillStyle(0xd7ccc8, 0.14 * fade); g.fillCircle(c.x, c.y, r);
      for (let k = 0; k < 28; k++) {
        const a = k / 28 * Math.PI * 2 + now / 4000, wob = Math.sin(now / 500 + k * 1.7) * 6;
        g.fillStyle(0xbcaaa4, 0.25 * fade); g.fillCircle(c.x + Math.cos(a) * (r + wob), c.y + Math.sin(a) * (r + wob), 9 + 3 * Math.sin(now / 300 + k));
      }
      // the burner: a little bronze bowl, a stick burning down (a red ember on top)
      g.fillStyle(0x000000, 0.2); g.fillEllipse(c.x, c.y + 7, 22, 7);
      g.fillStyle(0x8d6e63, 1); g.fillEllipse(c.x, c.y + 3, 18, 9);
      g.fillStyle(0xa1887f, 1); g.fillEllipse(c.x, c.y + 1, 18, 6);
      g.fillStyle(0x6d4c41, 1); g.fillEllipse(c.x, c.y + 1, 12, 3.5);
      const h = 6 + 16 * left;
      top.lineStyle(2, 0x5d4037, fade); top.lineBetween(c.x, c.y, c.x + 2, c.y - h);
      top.fillStyle(0xff7043, 0.6 + 0.4 * Math.sin(now / 90)); top.fillCircle(c.x + 2, c.y - h, 2);
      // smoke curling up from the tip
      for (let k = 0; k < 6; k++) {
        const ph = ((now / 2200) + k / 6) % 1, sx = c.x + 2 + Math.sin(ph * 7 + k) * (4 + ph * 10), sy = c.y - h - ph * 46;
        top.fillStyle(0xd7ccc8, 0.5 * (1 - ph) * fade); top.fillCircle(sx, sy, 3 + ph * 7);
      }
    }
  }
};
