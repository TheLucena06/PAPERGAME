/* berserker4.js
   ★★★★ Berserker gear (designed by the owner, Dec 2026). Numbers the design didn't give are
   PLACEHOLDERS (marked below) until the owner sets them.

   - Boulder Armor (armor): +30 max HP, defense 25%, -25% speed. The slower your held weapon
     attacks, the more damage you deal: up to +30%, on an exponential curve (fast weapons get
     little). The bonus follows the weapon in your hands (it changes when you swap).
   - Incandescent Boulder (weapon): a stronger Boulder. When it rolls it sets enemies on fire and
     leaves a trail of fire behind it (each patch burns for 1.5 s).
   - Unnecessarily Large Sword (weapon): a very long sword. Combo: a wide slash, then a narrow,
     much stronger downward slash, and so on.
   - Crashdown (skill): leap into the air and crash down: a very large earthquake where you land.

   Crashdown is a 'leap' mode of the dash skills (SkillSystem.updateDash is wrapped). The fire
   trail and the quakes are drawn by Berserker4Mixin (setupBerserker4 / updateBerserker4). */

/* ---------------- Boulder Armor ---------------- */
ARMOR_TYPES.boulderArmor = {
  name: 'Boulder Armor', short: 'BLDA', class: 'melee', sub: 'Berserker', price: 200, postBoss: POST_BOSS_3,   // price: PLACEHOLDER
  desc: '+30 max HP, defense 25%, -25% speed.\nThe slower your weapon attacks, the\nharder you hit: up to +30% damage\n(fast weapons get only a little).',
  mods: { maxHp: 30, defense: 0.25, moveSpeedMul: -0.25 },
  // the curve (PLACEHOLDER shape): 0 at fastMs or faster, max at slowMs or slower, exponential between
  slowBonus: { max: 0.30, fastMs: 200, slowMs: 1250, curve: 2 }
};

const Berserker4 = {
  // how long one attack of this weapon takes (ms): swing cooldown, or a bow's full charge, or a crossbow's load
  attackMs(w) {
    if (!w || !w.def) return 0;
    const d = w.def;
    if (w.thrown && d.punch) return d.punch.cooldownMs;      // Boulder rolled away: fast punches
    return d.cooldownMs || d.fullChargeMs || d.chargeMs || d.loadMs || 0;
  },
  slowBonus(sb, w) {
    const ms = this.attackMs(w);
    if (!ms) return 0;
    const t = Math.max(0, Math.min(1, (ms - sb.fastMs) / (sb.slowMs - sb.fastMs)));
    return sb.max * (Math.exp(sb.curve * t) - 1) / (Math.exp(sb.curve) - 1);
  }
};

(function () {
  const build = Stats.build;
  Stats.build = function (player) {
    const s = build.call(this, player);
    const a = Catalog.get('armor', player.armor);
    if (a && a.slowBonus) s.damageMul += Berserker4.slowBonus(a.slowBonus, player.weapon);
    return s;
  };
})();

/* ---------------- Incandescent Boulder ---------------- */
WEAPON_TYPES.incandescentBoulder = Object.assign({}, WEAPON_TYPES.boulder, {
  name: 'Incandescent Boulder', short: 'IBLD', price: 210, postBoss: POST_BOSS_3,                    // price: PLACEHOLDER
  desc: 'A red-hot Boulder. Very slow, huge\nsmashes (125). Hits slow enemies (40%).\nDash-attack: it rolls off, piercing\n(95) and setting enemies on fire, and\nleaves a trail of fire (1.5 s).\nUntil you pick it up: fast punches (18).\nHeavy: -10% speed.',
  damage: 125,                                                                                      // PLACEHOLDER (Boulder: 95)
  roll: Object.assign({}, WEAPON_TYPES.boulder.roll, { damage: 95 }),                               // PLACEHOLDER (Boulder: 70)
  punch: Object.assign({}, WEAPON_TYPES.boulder.punch, { damage: 18 }),                             // PLACEHOLDER (Boulder: 14)
  rollIgnite: { ms: 3000, tick: 5 },                                                                // PLACEHOLDER: burning from a rolling hit
  fireTrail: { spacing: 24, radius: 20, ms: 1500, tickMs: 300, ignite: { ms: 2000, tick: 4 } },     // 1.5 s from the design; the rest PLACEHOLDER
  visual: { style: 'boulder', color: 0x4e342e, dark: 0x3e2723, light: 0xff8a65, glow: 0xff6d00, swing: 0xffab40 }
});

(function () {
  const BM = BoulderManager.prototype;
  const hitEnemies = BM.hitEnemies, update = BM.update, draw = BM.draw, recallAll = BM.recallAll;
  // rolling hits set enemies on fire
  BM.hitEnemies = function (b, d, ctx, sp) {
    const n = b.hit.length;
    hitEnemies.call(this, b, d, ctx, sp);
    const ig = b.weapon.def.rollIgnite;
    if (!ig) return;
    for (let i = n; i < b.hit.length; i++) if (b.hit[i].active) GearFx.ignite(ctx.enemies, b.hit[i], ig, b.owner);
  };
  // a trail of fire behind a rolling red-hot boulder
  BM.update = function (dt, ctx) {
    update.call(this, dt, ctx);
    const sc = this.scene, now = sc.time.now;
    for (let i = 0; i < this.list.length; i++) {
      const b = this.list[i], ft = b.weapon.def.fireTrail;
      if (!ft) continue;
      if (b.trailX === undefined) { b.trailX = b.x; b.trailY = b.y; }
      const dx = b.x - b.trailX, dy = b.y - b.trailY;
      if (dx * dx + dy * dy >= ft.spacing * ft.spacing && (b.vx || b.vy)) {
        b.trailX = b.x; b.trailY = b.y;
        sc.boulderFires.push({ x: b.x, y: b.y, until: now + ft.ms, ms: ft.ms, ft: ft, owner: b.owner, tick: 0, seed: Math.random() * 6 });
        if (sc.lighting) sc.lighting.lightNear(b.x, b.y, ft.radius + 20);
      }
    }
  };
  BM.draw = function (now) {
    draw.call(this, now);
    const g = this.g;
    for (let i = 0; i < this.list.length; i++) {          // glowing cracks on the red-hot rock
      const b = this.list[i], v = b.weapon.def.visual, r = b.weapon.def.roll.radius;
      if (!v.glow) continue;
      g.fillStyle(v.glow, 0.22 + 0.1 * Math.sin(now / 90)); g.fillCircle(b.x, b.y, r + 6);
      g.lineStyle(2.5, v.light, 0.95);
      for (let k = 0; k < 3; k++) {
        const a = b.rot + k * 2.1;
        g.lineBetween(b.x + Math.cos(a) * r * 0.2, b.y + Math.sin(a) * r * 0.2, b.x + Math.cos(a + 0.4) * r * 0.85, b.y + Math.sin(a + 0.4) * r * 0.85);
      }
    }
  };
  BM.recallAll = function () {
    recallAll.call(this);
    if (this.scene.boulderFires) this.scene.boulderFires.length = 0;
  };
})();

/* ---------------- Unnecessarily Large Sword ---------------- */
WEAPON_TYPES.largeSword = {
  name: 'Unnecessarily Large Sword', short: 'LRGE', kind: 'melee', class: 'melee', sub: 'Berserker', type: 'greatsword',
  price: 210, postBoss: POST_BOSS_3,                                                                // price: PLACEHOLDER
  desc: 'A very long sword. Combo: a wide slash\n(80), then a narrow downward slash\n(175, longer reach), and again.\nVery heavy: -15% speed while held.',
  // all numbers PLACEHOLDER (Ragnarok, ★★★: 66 / heavy 150, range 98, 680 ms)
  damage: 80, range: 124, arcDeg: 170, cooldownMs: 820, knockback: 340, knockbackMs: 150, swingFxMs: 190, bossMul: 1.4,
  heavyEvery: 2, comboResetMs: 1500,
  heavy: { damage: 175, rangeMul: 1.2, arcDeg: 50, knockback: 560, knockbackMs: 200 },
  mods: { moveSpeedMul: -0.15 },
  slamFx: true,
  visual: { style: 'greatsword', length: 50, width: 14, color: 0x90a4ae, edge: 0xeceff1, fuller: 0x546e7a, guard: 0x37474f,
            grip: 0x4e342e, pommel: 0x37474f, swing: 0xcfd8dc, heavySwing: 0xffab91 }
};

// the downward slash slams the floor at its tip
(function () {
  const melee = WEAPON_BEHAVIORS.melee;
  WEAPON_BEHAVIORS.melee = function (p, w, dt, ctx) {
    const cd = w.cooldownMs;
    melee(p, w, dt, ctx);
    if (!w.def.slamFx || w.swingKind !== 'heavy' || w.cooldownMs <= cd) return;
    const r = w.swingRange || w.def.range;
    const x = p.sprite.x + p.input.aimX * r * 0.85, y = p.sprite.y + p.input.aimY * r * 0.85;
    const sc = ctx.scene || null;
    if (sc && sc.quakes) sc.quakes.push({ x: x, y: y, r: 46, born: sc.time.now, ms: 650, cracks: 5, seed: Math.random() * 6, small: true });
    if (ctx.shake) ctx.shake(170, 0.010);
    if (ctx.fx) ctx.fx(x, y, 30, 0xbcaaa4, 260);
  };
})();

/* ---------------- Crashdown ---------------- */
SKILL_TYPES.crashdown = {
  name: 'Crashdown', short: 'CRSH', kind: 'crashdown', class: 'melee', sub: 'Berserker', price: 200, postBoss: POST_BOSS_3,   // price: PLACEHOLDER
  desc: 'Leap into the air toward your aim and\ncrash down: a huge earthquake where\nyou land. It hits for 150% of your\nmelee weapon\'s damage (other weapons:\n24), stuns and throws enemies back.',
  // all numbers PLACEHOLDER (Earthsplitter, ★★★: 30 mana, 7 s)
  manaCost: 40, cooldownMs: 9000,
  distance: 200, airMs: 560, radius: 210, weaponMul: 1.5, baseDamage: 24,
  stunMs: 800, knockback: 440, knockbackMs: 190
};

SKILL_BEHAVIORS.crashdown = function (p, d, ctx) {
  const rooms = ctx.scene.rooms, x0 = p.sprite.x, y0 = p.sprite.y;
  // land as far as the aim allows, never inside a wall
  let x1 = x0, y1 = y0;
  for (let s = 8; s <= d.distance; s += 8) {
    const x = x0 + p.input.aimX * s, y = y0 + p.input.aimY * s;
    if (rooms.solidAt(x, y) || rooms.solidAt(x + 12, y) || rooms.solidAt(x - 12, y) || rooms.solidAt(x, y + 12) || rooms.solidAt(x, y - 12)) break;
    x1 = x; y1 = y;
  }
  const wd = p.weapon ? p.weapon.def : null;
  const melee = wd && wd.class === 'melee' && wd.damage;
  const dmg = melee ? Math.round(wd.damage * d.weaponMul * p.stats.damageMul) : Math.round(d.baseDamage * p.stats.damageMul);
  SkillSystem.startDash(p, { mode: 'leap', vulnerable: false, def: d, x0: x0, y0: y0, x1: x1, y1: y1, ms: 0, totalMs: d.airMs + 200, damage: dmg });
  ctx.fx(x0, y0, 22, 0xbcaaa4, 200);
  return true;
};

(function () {
  const updateDash = SkillSystem.updateDash;
  SkillSystem.updateDash = function (p, dt, ctx) {
    const s = p.skillDash;
    if (!s || s.mode !== 'leap') return updateDash.call(this, p, dt, ctx);
    const d = s.def;
    s.ms += dt;
    const t = Math.min(1, s.ms / d.airMs), e = t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t);   // slow up, fast down
    p.sprite.body.reset(s.x0 + (s.x1 - s.x0) * e, s.y0 + (s.y1 - s.y0) * e);
    p.sprite.setScale(1 + 0.45 * Math.sin(t * Math.PI));
    p.leapT = t;
    if (t < 1) return true;
    p.sprite.setScale(1); p.leapT = 0;
    this.endDash(p);
    Berserker4.crash(p, s, ctx);
    return false;
  };
})();

Berserker4.crash = function (p, s, ctx) {
  const d = s.def, sc = ctx.scene, x = p.sprite.x, y = p.sprite.y, list = ctx.enemies.targets();
  for (let i = 0; i < list.length; i++) {
    const e = list[i];
    if (!e.active || e.state === 'bones' || e.state === 'dust' || (e.isBossPart && !e.surfaced)) continue;
    const dx = e.x - x, dy = e.y - y, r = d.radius + e.def.size / 2;
    if (dx * dx + dy * dy > r * r) continue;
    const len = Math.sqrt(dx * dx + dy * dy) || 1;
    ctx.hitEnemy(e, s.damage, dx / len, dy / len, d.knockback, d.knockbackMs, p);
    if (e.active) ctx.enemies.stun(e, d.stunMs);           // bosses: enemies.stun keeps it short
  }
  if (sc.quakes) sc.quakes.push({ x: x, y: y, r: d.radius, born: sc.time.now, ms: 1300, cracks: 11, seed: Math.random() * 6 });
  if (ctx.shake) ctx.shake(300, 0.016);
  ctx.fx(x, y, d.radius, 0x8d6e63, 380);
  if (sc.lighting) sc.lighting.lightNear(x, y, d.radius);
  p.invulnMs = Math.max(p.invulnMs, 250);
};

/* ---------------- scene system: fire trail patches + quake marks ---------------- */
const Berserker4Mixin = {
  setupBerserker4() {
    this.boulderFires = [];
    this.quakes = [];
    this.b4FloorG = this.add.graphics().setDepth(2.5);    // under the actors
    this.b4TopG = this.add.graphics().setDepth(9.5);      // leap shadow + landing mark
  },
  berserker4Room() { this.boulderFires.length = 0; this.quakes.length = 0; },
  updateBerserker4(dt) {
    if (!this.b4FloorG) return;
    const now = this.time.now, g = this.b4FloorG, top = this.b4TopG;
    g.clear(); top.clear();
    // fire patches: burn enemies standing in them, then go out
    const F = this.boulderFires;
    let list = null;
    for (let i = F.length - 1; i >= 0; i--) {
      const f = F[i];
      if (now >= f.until) { F.splice(i, 1); continue; }
      if (this.mode === 'play') {
        f.tick -= dt;
        if (f.tick <= 0) {
          f.tick += f.ft.tickMs;
          list = list || this.enemies.targets();
          for (let k = 0; k < list.length; k++) {
            const e = list[k];
            if (!e.active || (e.def && e.def.ghost)) continue;
            const dx = e.x - f.x, dy = e.y - f.y, rr = f.ft.radius + ((e.def && e.def.size) || 20) / 2;
            if (dx * dx + dy * dy > rr * rr) continue;
            if (e.state === 'bones') { e.burnBones = true; e.burnOwner = f.owner || null; continue; }
            if (!e.isBossPart && e.burnUntil > now + 400) continue;       // already burning: don't stack
            GearFx.ignite(this.enemies, e, f.ft.ignite, f.owner && f.owner.stats ? f.owner : null);
          }
        }
      }
      const k = Math.min(1, (f.until - now) / 400), r = f.ft.radius;
      g.fillStyle(0xff6d00, 0.18 * k); g.fillCircle(f.x, f.y, r);
      g.fillStyle(0xffab40, 0.25 * k); g.fillCircle(f.x, f.y, r * 0.5);
      for (let j = 0; j < 3; j++) {
        const a = f.seed + j * 2.1, fx = f.x + Math.cos(a) * r * 0.45, fy = f.y + Math.sin(a) * r * 0.45, h = 6 + 4 * Math.sin(now / 80 + j * 2 + f.seed);
        g.fillStyle(0xff9800, 0.85 * k); g.fillTriangle(fx - 3.5, fy + 3, fx + 3.5, fy + 3, fx, fy - h);
        g.fillStyle(0xffeb3b, 0.9 * k); g.fillTriangle(fx - 1.8, fy + 2, fx + 1.8, fy + 2, fx, fy - h * 0.5);
      }
      if (this.lighting && this.lighting.add) this.lighting.add(f.x, f.y, r + 26);
    }
    // quakes: an expanding shockwave, cracks in the floor, flying chunks; then the cracks fade
    const Q = this.quakes;
    for (let i = Q.length - 1; i >= 0; i--) {
      const q = Q[i], t = (now - q.born) / q.ms;
      if (t >= 1) { Q.splice(i, 1); continue; }
      const fade = t < 0.6 ? 1 : 1 - (t - 0.6) / 0.4;
      // cracks: jagged lines from the centre
      g.lineStyle(q.small ? 2 : 3, 0x3e2723, 0.75 * fade);
      for (let c = 0; c < q.cracks; c++) {
        let a = q.seed + c * (Math.PI * 2 / q.cracks), cx = q.x, cy = q.y;
        const len = q.r * (q.small ? 0.8 : 0.55 + 0.35 * ((c * 37 % 10) / 10)), seg = q.small ? 3 : 5;
        g.beginPath(); g.moveTo(cx, cy);
        for (let s2 = 1; s2 <= seg; s2++) {
          a += ((c * 13 + s2 * 7) % 5 - 2) * 0.12;
          cx += Math.cos(a) * len / seg; cy += Math.sin(a) * len / seg;
          g.lineTo(cx, cy);
        }
        g.strokePath();
      }
      if (!q.small) { g.fillStyle(0x3e2723, 0.35 * fade); g.fillCircle(q.x, q.y, 26); }
      // shockwave ring + chunks of floor in the first part
      if (t < 0.45) {
        const w = t / 0.45, rr = q.r * (0.25 + 0.85 * w);
        top.lineStyle(q.small ? 3 : 7, 0xd7ccc8, 0.7 * (1 - w)); top.strokeCircle(q.x, q.y, rr);
        top.lineStyle(q.small ? 1.5 : 3, 0x6d4c41, 0.8 * (1 - w)); top.strokeCircle(q.x, q.y, rr * 0.9);
        const n = q.small ? 5 : 12;
        for (let c = 0; c < n; c++) {
          const a = q.seed * 2 + c * (Math.PI * 2 / n), dist = rr * (0.6 + 0.3 * ((c * 7) % 3) / 2), hgt = Math.sin(w * Math.PI) * (q.small ? 10 : 26);
          top.fillStyle(c % 2 ? 0x8d6e63 : 0xa1887f, 1 - w);
          top.fillRect(q.x + Math.cos(a) * dist - 3, q.y + Math.sin(a) * dist - hgt - 3, 6, 5);
        }
      }
    }
    // Crashdown in the air: a shadow on the floor and the landing mark
    const ps = this.players || [];
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i], s = p && p.skillDash;
      if (p && p.leapT && (!s || s.mode !== 'leap')) { p.sprite.setScale(1); p.leapT = 0; }   // leap cut short (room change, knocked out)
      if (!s || s.mode !== 'leap') continue;
      const t = p.leapT || 0, sh = 1 - 0.45 * Math.sin(t * Math.PI);
      g.fillStyle(0x000000, 0.25); g.fillEllipse(p.sprite.x, p.sprite.y + 14, 26 * sh, 10 * sh);
      const pulse = 0.5 + 0.5 * Math.sin(now / 60);
      g.lineStyle(2, 0xff7043, 0.35 + 0.3 * pulse); g.strokeCircle(s.x1, s.y1, s.def.radius * (0.3 + 0.7 * t));
      g.lineStyle(2, 0xff7043, 0.5); g.lineBetween(s.x1 - 8, s.y1, s.x1 + 8, s.y1); g.lineBetween(s.x1, s.y1 - 8, s.x1, s.y1 + 8);
    }
  }
};
