/* roperobe.js
   Rope Robe (★★★ Monk armor, owner's design, Dec 2026) and its KNOT effect.
   Numbers the design didn't give are PLACEHOLDERS (marked).

   Enemies that hit you get stunned (like the Amulet Robe) and get a KNOT: a stack (up to 6) that lasts 40 s and
   refreshes with each new knot. Per stack the knotted enemy:
     - attacks slower (main effect): its attack cooldowns tick slower,
     - deals less damage,
     - moves a bit slower,
     - and you dodge ITS hits more often (on top of your normal dodge).
   enemies.js: e.knotCdMul (attack cooldowns) and e.knotSpdMul (speed) in EnemyManager.update.
   main.js onPlayerHit: knotHitCheck (stun + knot) and knotDodgeCheck (the extra dodge, before anything else). */

ARMOR_TYPES.ropeRobe = {
  name: 'Rope Robe', short: 'ROPE', class: 'melee', sub: 'Monk', price: 140, postBoss: POST_BOSS_2,   // price: PLACEHOLDER
  desc: 'Def 15%, dodge 20%, +20 mana, +40% regen.\n+20% atk speed (Monk: +40%, +30% dmg).\nEnemies that hit you get stunned and\nKNOTTED (up to 6, 40 s): they attack\nslower, hit softer, move a bit slower,\nand you dodge them more.',
  mods: { defense: 0.15, dodgeChance: 0.20, maxMana: 20, manaRegenMul: 0.40, attackSpeedMul: 0.20, stunOnHit: 1 },
  classMods: [{ sub: 'Monk', mods: { attackSpeedMul: 0.20, damageMul: 0.30 } }],
  knot: {
    max: 6, ms: 40000,                            // owner
    // per stack: PLACEHOLDER (at 6 stacks: attacks 72% slower, -30% damage, -18% speed, +24% dodge vs it)
    cdPerStack: 0.12, dmgPerStack: 0.05, spdPerStack: 0.03, dodgePerStack: 0.04
  }
};

const Knot = {
  def(p) { const a = p && Catalog.get('armor', p.armor); return a && a.knot ? a.knot : null; },
  // add one knot to an enemy (refreshes the 40 s)
  add(scene, e, k) {
    if (!e || !e.active || e.isBossPart) return;
    const now = scene.time.now, old = e.knots || 0, n = Math.min(k.max, old + 1);
    const oldDmg = 1 - old * k.dmgPerStack, newDmg = 1 - n * k.dmgPerStack;
    if (e.dmgMul !== undefined && oldDmg > 0) e.dmgMul = e.dmgMul / oldDmg * newDmg;
    e.knots = n; e.knotDef = k; e.knotUntil = now + k.ms;
    e.knotCdMul = 1 / (1 + n * k.cdPerStack);
    e.knotSpdMul = 1 - n * k.spdPerStack;
  },
  clear(e) {
    if (!e.knots) return;
    const k = e.knotDef, f = 1 - e.knots * k.dmgPerStack;
    if (e.dmgMul !== undefined && f > 0) e.dmgMul = e.dmgMul / f;
    e.knots = 0; e.knotUntil = 0; e.knotCdMul = 1; e.knotSpdMul = 1;
  }
};

(function () {
  // pooled sprites: a fresh enemy has no knots (spawn sets dmgMul again, so just zero the rest)
  const spawn = EnemyManager.prototype.spawn;
  EnemyManager.prototype.spawn = function () {
    const e = spawn.apply(this, arguments);
    if (e) { e.knots = 0; e.knotUntil = 0; e.knotCdMul = 1; e.knotSpdMul = 1; }
    return e;
  };
  // remember the HP before each hit, so a knot-dodge can give it back
  const takeHit = Player.prototype.takeHit;
  Player.prototype.takeHit = function (amount, srcX, srcY) {
    this.hpBeforeHit = this.hp; this.burnBeforeHit = this.burnMs;
    return takeHit.call(this, amount, srcX, srcY);
  };
})();

const RopeMixin = {
  setupRope() { this.ropeG = this.add.graphics().setDepth(9.3); },
  // the extra dodge against a knotted enemy: the hit already landed, so undo it. Returns the new result.
  knotDodgeCheck(p, res, attacker) {
    if (res !== 'hit' || !attacker || !attacker.knots || !p.alive) return res;
    const k = attacker.knotDef;
    if (Math.random() >= attacker.knots * k.dodgePerStack) return res;
    if (p.hpBeforeHit !== undefined) p.hp = Math.max(p.hp, p.hpBeforeHit);
    if (p.burnBeforeHit !== undefined) p.burnMs = p.burnBeforeHit;
    p.invulnMs = Math.max(p.invulnMs, 300);
    return 'dodge';
  },
  // Rope Robe: whoever hits you gets a knot (the stun is the Amulet Robe's stunOnHit)
  knotHitCheck(p, res, attacker) {
    const k = Knot.def(p);
    if (!k || !attacker || !attacker.active || !attacker.isEnemy) return;
    Knot.add(this, attacker, k);
  },
  updateRope() {
    if (!this.ropeG) return;
    const g = this.ropeG, now = this.time.now;
    g.clear();
    const list = this.enemies ? this.enemies.targets() : [];
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      if (!e.knots) continue;
      if (!e.active || now >= e.knotUntil) { Knot.clear(e); continue; }
      // a rope tied around the enemy + one little knot per stack above it
      const s = (e.def && e.def.size) || 20, flick = e.knotUntil - now < 3000 ? 0.45 + 0.4 * Math.sin(now / 80) : 0.9;
      g.lineStyle(3, 0x8d6e63, flick); g.lineBetween(e.x - s * 0.5, e.y + s * 0.05, e.x + s * 0.5, e.y - s * 0.05);
      g.lineStyle(1.5, 0x5d4037, flick); g.lineBetween(e.x - s * 0.5, e.y + s * 0.05 + 2, e.x + s * 0.5, e.y - s * 0.05 + 2);
      const n = e.knots, y = e.y - s / 2 - 16, x0 = e.x - (n - 1) * 4.5;
      for (let k = 0; k < n; k++) {
        const x = x0 + k * 9;
        g.fillStyle(0xa1887f, flick); g.fillCircle(x, y, 3.6);
        g.lineStyle(1.2, 0x4e342e, flick); g.strokeCircle(x, y, 3.6); g.lineBetween(x - 2.5, y - 2.5, x + 2.5, y + 2.5);
      }
    }
  }
};
