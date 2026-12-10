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
    desc: 'Def 20%, +40 max mana, +80% mana regen,\nskill cooldowns -25%. Every punch that\nlands with a Monk weapon gives back\n3 mana (not the Aura Scrolls).',
    mods: { defense: 0.20, maxMana: 40, manaRegenMul: 0.80, skillCooldownMul: -0.25 },                                   // PLACEHOLDER
    manaOnPunch: 3                                                                                         // PLACEHOLDER
  },
  focusRobe: {
    name: 'Focus Robe', short: 'FOCS', class: 'melee', sub: 'Monk', price: 200, postBoss: POST_BOSS_3,      // price: PLACEHOLDER
    desc: 'Def 15%, +15% speed, dodge 35%, +35% atk\nspeed. Enemies that hit you are stunned,\n60% longer than with other robes. Every\ndodge takes 4 s off your skill cooldowns.',
    mods: { defense: 0.15, moveSpeedMul: 0.15, dodgeChance: 0.35, attackSpeedMul: 0.35, stunOnHit: 1.6 },               // PLACEHOLDER (but the stun + 4 s)
    dodgeCdMs: 4000                                                                                        // owner
  }
});

const MonkRobes = {
  armor(p) { return p && Catalog.get('armor', p.armor); },
  // Focus Robe: a dodge takes time off both skill cooldowns
  onDodge(scene, p) {
    const a = this.armor(p);
    if (!a || !a.dodgeCdMs || !p.skillCdMs) return;
    let cut = false;
    for (let i = 0; i < p.skillCdMs.length; i++) if (p.skillCdMs[i] > 0) { p.skillCdMs[i] = Math.max(0, p.skillCdMs[i] - a.dodgeCdMs); cut = true; }
    if (cut) scene.hud.floatText(p.sprite.x, p.sprite.y - 40, '-' + Math.round(a.dodgeCdMs / 1000) + 's', '#00897b');
  }
};

// Spiritual Robe: a Monk punch that lands (any enemy hit by that swing) gives mana back
(function () {
  const arc = WeaponSystem.meleeArc;
  WeaponSystem.meleeArc = function (p, h, ctx, parry, w) {
    const a = MonkRobes.armor(p), wd = w && w.def;
    if (!a || !a.manaOnPunch || !wd || wd.sub !== 'Monk' || wd.auraShot || wd.kind === 'auraSphere') return arc.apply(this, arguments);
    const hit = ctx.hitEnemy;
    let landed = false;
    ctx.hitEnemy = function () { landed = true; return hit.apply(this, arguments); };
    try { return arc.apply(this, arguments); }
    finally {
      ctx.hitEnemy = hit;
      if (landed) p.mana = Math.min(p.stats.maxMana, p.mana + a.manaOnPunch);
    }
  };
})();
