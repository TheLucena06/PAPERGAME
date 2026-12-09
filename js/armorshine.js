/* armorshine.js
   Armor Shine (★★★ Knight skill, owner's design, Dec 2026): your armor flashes and blinds every enemy in a
   medium circle around you (4.5 tiles). The higher your defense %, the longer they stay blinded.
   Numbers the design didn't give are PLACEHOLDERS (marked).

   Blinded: the enemy can't see anyone and forgets where you were: it wanders around (what enemies do when nobody
   is in the room) until it can see again. Bosses aren't blinded.
   Done by wrapping EnemyManager.findNearestAlive. Flash + blinded marks: ShineMixin (setupShine / updateShine). */

SKILL_TYPES.armorShine = {
  name: 'Armor Shine', short: 'SHNE', kind: 'armorShine', class: 'melee', sub: 'Knight', price: 140, postBoss: POST_BOSS_2,   // price: PLACEHOLDER
  desc: 'Your armor flashes: every enemy around\nyou (4.5 tiles) is blinded and loses track\nof you. 1.5 s + 0.1 s per 1% of your\ndefense (25% defense = 4 s). Not bosses.',
  manaCost: 35, cooldownMs: 10000,               // PLACEHOLDER
  radius: 288,                                    // 4.5 tiles (owner)
  baseMs: 1500, msPerDefense: 10000               // PLACEHOLDER: 1.5 s + 0.1 s per 1% defense (defense is 0..0.6)
};

const ArmorShine = {
  blindMs(p, d) { return Math.round(d.baseMs + d.msPerDefense * Math.max(0, Math.min(DEFENSE_CAP, p.stats.defense || 0))); },
  canBlind(e) { return e && e.active && !(e.def && (e.def.boss || e.def.miniBoss)) && !e.isBossPart && e.state !== 'bones' && e.state !== 'dust'; }
};

SKILL_BEHAVIORS.armorShine = function (p, d, ctx) {
  const sc = ctx.scene, now = sc.time.now, x = p.sprite.x, y = p.sprite.y, ms = ArmorShine.blindMs(p, d), list = ctx.enemies.targets();
  let n = 0;
  for (let i = 0; i < list.length; i++) {
    const e = list[i];
    if (!ArmorShine.canBlind(e)) continue;
    const dx = e.x - x, dy = e.y - y, r = d.radius + ((e.def && e.def.size) || 20) / 2;
    if (dx * dx + dy * dy > r * r) continue;
    e.blindUntil = Math.max(e.blindUntil || 0, now + ms);
    e.blindMs = ms;
    e.seen = false;                               // forgets where you were: it wanders instead of walking to that spot
    n++;
  }
  if (sc.shineFlashes) sc.shineFlashes.push({ p: p, x: x, y: y, r: d.radius, born: now });
  if (sc.lighting) sc.lighting.lightNear(x, y, d.radius);
  if (ctx.fx) ctx.fx(x, y, 40, 0xffffff, 220);
  return true;
};

// blinded enemies can't see anybody
(function () {
  const find = EnemyManager.prototype.findNearestAlive;
  EnemyManager.prototype.findNearestAlive = function (players, x, y, e) {
    if (e && e.blindUntil && e.blindUntil > this.scene.time.now) return null;
    return find.call(this, players, x, y, e);
  };
  const spawn = EnemyManager.prototype.spawn;      // pooled sprites: a new enemy isn't blind
  EnemyManager.prototype.spawn = function () {
    const e = spawn.apply(this, arguments);
    if (e) { e.blindUntil = 0; e.blindMs = 0; }
    return e;
  };
})();

const ShineMixin = {
  setupShine() {
    this.shineFlashes = [];
    this.shineG = this.add.graphics().setDepth(9.6);
  },
  updateShine() {
    if (!this.shineG) return;
    const g = this.shineG, now = this.time.now;
    g.clear();
    // the flash: rays and a ring sweeping out to the edge of the circle
    const F = this.shineFlashes;
    for (let i = F.length - 1; i >= 0; i--) {
      const f = F[i], t = (now - f.born) / 450;
      if (t >= 1) { F.splice(i, 1); continue; }
      const x = f.p && f.p.sprite ? f.p.sprite.x : f.x, y = f.p && f.p.sprite ? f.p.sprite.y : f.y;
      g.fillStyle(0xffffff, 0.55 * (1 - t)); g.fillCircle(x, y, f.r * (0.15 + 0.85 * t));
      g.lineStyle(5, 0xfff59d, 0.9 * (1 - t)); g.strokeCircle(x, y, f.r * (0.2 + 0.8 * t));
      g.lineStyle(3, 0xffffff, 0.9 * (1 - t));
      for (let k = 0; k < 12; k++) {
        const a = k * Math.PI / 6 + t * 0.6, r0 = 18, r1 = 18 + f.r * t * (k % 2 ? 0.7 : 1);
        g.lineBetween(x + Math.cos(a) * r0, y + Math.sin(a) * r0, x + Math.cos(a) * r1, y + Math.sin(a) * r1);
      }
    }
    // blinded enemies: dazzle sparkles circling over the head + a white glare over the eyes
    const list = this.enemies ? this.enemies.targets() : [];
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      if (!e.active || !(e.blindUntil > now)) continue;
      const s = (e.def && e.def.size) || 20, hy = e.y - s / 2 - 8, left = e.blindUntil - now;
      const a = left < 600 ? 0.4 + 0.4 * Math.sin(now / 50) : 1;          // flickers when it's about to see again
      g.fillStyle(0xffffff, 0.7 * a); g.fillRect(e.x - s * 0.35, e.y - s * 0.18, s * 0.7, 4);
      for (let k = 0; k < 3; k++) {
        const ang = now / 260 + k * 2.09, sx = e.x + Math.cos(ang) * s * 0.45, sy = hy + Math.sin(ang) * 4, r = 4;
        g.fillStyle(k === 1 ? 0xfff59d : 0xffffff, a);
        g.fillTriangle(sx - r, sy, sx + r, sy, sx, sy - r * 1.6); g.fillTriangle(sx - r, sy, sx + r, sy, sx, sy + r * 1.6);
      }
    }
  }
};
