/* aurasphere.js
   4th Aura Scroll (★★★★ Monk weapon, owner's design, Dec 2026; was "Aura Sphere Scroll"). Numbers the design didn't give are PLACEHOLDERS.

   While you hold attack, an aura sphere floats where you aim (the mouse cursor; on a gamepad / phone, a set
   distance along your aim) and hurts every enemy it touches. Let go and it POPS: an area hit that gets bigger and
   stronger the longer you held. (Like Isaac's Ludovico Technique, but only while attacking.)
   Weapon kind 'auraSphere'. Sphere + pops drawn by AuraSphereMixin. */

WEAPON_TYPES.auraScroll4 = {
  name: 'Aura Combat, Vol. 4', short: 'AUR4', kind: 'auraSphere', class: 'melee', sub: 'Monk', type: 'fist',
  price: 200, postBoss: POST_BOSS_3,                                                                // ★★★★ (owner); price: PLACEHOLDER
  desc: 'Hold attack: an aura sphere floats where\nyou aim, hurting what it touches (8 every\n0.2 s). Drains 15 mana a second. Let go\n(or run out of mana): it pops, an area hit\nthat grows the longer you held (20-130,\nfull after 3 s).',
  // all numbers PLACEHOLDER
  sphere: { manaPerSec: 15, speed: 620, padDist: 170, radius: 16, radiusMax: 28, contactDamage: 8, tickMs: 200,
            popDamage: 20, popDamageMax: 130, popRadius: 60, popRadiusMax: 140, fullMs: 3000, knockback: 380, knockbackMs: 180 },
  damage: 8, cooldownMs: 200,                                                                       // for the balance table (contact hits)
  visual: { style: 'fist', color: 0xfff3e0, outline: 0xe65100, swing: 0xffb74d, aura: 0xffa726 }
};

const AuraSphere = {
  // where the sphere wants to be: the cursor for mouse players, else in front along the aim
  target(p, sc, s) {
    const c = p.controller;
    if (c && c.hasPointer && c.pointer && !c.layout) {
      const wp = c.pointer.positionToCamera(sc.cameras.main);
      return { x: wp.x, y: wp.y };
    }
    return { x: p.sprite.x + p.input.aimX * s.padDist, y: p.sprite.y + p.input.aimY * s.padDist };
  },
  charge(sp, s) { return Math.min(1, sp.holdMs / s.fullMs); },
  pop(p, w, ctx) {
    const sp = w.sphere, s = w.def.sphere, sc = ctx.scene, k = this.charge(sp, s);
    w.sphere = null;
    const r = s.popRadius + (s.popRadiusMax - s.popRadius) * k, dmg = Math.round((s.popDamage + (s.popDamageMax - s.popDamage) * k) * p.stats.damageMul);
    const list = ctx.enemies.targets();
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      if (!e.active || e.state === 'bones' || e.state === 'dust' || (e.isBossPart && !e.surfaced)) continue;
      const dx = e.x - sp.x, dy = e.y - sp.y, rr = r + ((e.def && e.def.size) || 20) / 2;
      if (dx * dx + dy * dy > rr * rr) continue;
      const len = Math.sqrt(dx * dx + dy * dy) || 1;
      ctx.hitEnemy(e, dmg, dx / len, dy / len, s.knockback * (0.4 + 0.6 * k), s.knockbackMs, p);
    }
    if (sc.auraPops) sc.auraPops.push({ x: sp.x, y: sp.y, r: r, k: k, born: sc.time.now });
    if (ctx.shake) ctx.shake(80 + 140 * k, 0.003 + 0.009 * k);
    if (sc.lighting) sc.lighting.lightNear(sp.x, sp.y, r);
  }
};

WEAPON_BEHAVIORS.auraSphere = function (p, w, dt, ctx) {
  const s = w.def.sphere, sc = ctx.scene;
  if (!p.input.attack) { if (w.sphere) AuraSphere.pop(p, w, ctx); return; }
  // it lives on mana: drains while held; out of mana = it pops (and a new one needs some mana to start)
  if (!w.sphere && p.mana < s.manaPerSec * 0.2) return;
  if (w.sphere) {
    const cost = s.manaPerSec * dt / 1000;
    if (p.mana < cost) { AuraSphere.pop(p, w, ctx); return; }
    p.mana -= cost; p.manaIdleMs = 0;
  }
  if (!w.sphere) {
    w.sphere = { x: p.sprite.x + p.input.aimX * 24, y: p.sprite.y + p.input.aimY * 24, holdMs: 0, tickMs: 0, owner: p };
    if (sc.auraSpheres) sc.auraSpheres.push(w.sphere);
  }
  const sp = w.sphere;
  sp.holdMs += dt;
  // float toward the target, never into a wall
  const t = AuraSphere.target(p, sc, s), dx = t.x - sp.x, dy = t.y - sp.y, d = Math.sqrt(dx * dx + dy * dy), step = s.speed * dt / 1000;
  if (d > 1) {
    const m = Math.min(1, step / d), nx = sp.x + dx * m, ny = sp.y + dy * m;
    if (!sc.rooms.solidAt(nx, ny)) { sp.x = nx; sp.y = ny; }
    else if (!sc.rooms.solidAt(nx, sp.y)) sp.x = nx;
    else if (!sc.rooms.solidAt(sp.x, ny)) sp.y = ny;
  }
  // hurt what it touches
  sp.tickMs -= dt;
  if (sp.tickMs > 0) return;
  sp.tickMs += s.tickMs;
  const r = s.radius + (s.radiusMax - s.radius) * AuraSphere.charge(sp, s), list = ctx.enemies.targets(), dmg = Math.round(s.contactDamage * p.stats.damageMul);
  for (let i = 0; i < list.length; i++) {
    const e = list[i];
    if (!e.active || e.state === 'bones' || e.state === 'dust' || (e.isBossPart && !e.surfaced)) continue;
    const ex = e.x - sp.x, ey = e.y - sp.y, rr = r + ((e.def && e.def.size) || 20) / 2;
    if (ex * ex + ey * ey > rr * rr) continue;
    const len = Math.sqrt(ex * ex + ey * ey) || 1;
    ctx.hitEnemy(e, dmg, ex / len, ey / len, 60, 50, p);
  }
};

const AuraSphereMixin = {
  setupAuraSphere() { this.auraSpheres = []; this.auraPops = []; this.auraSphereG = this.add.graphics().setDepth(9.1); },
  auraSphereRoom() {
    for (const p of this.players || []) for (const w of (p.weaponStates || [])) if (w) w.sphere = null;
    this.auraSpheres.length = 0; this.auraPops.length = 0;
  },
  updateAuraSphere() {
    if (!this.auraSphereG) return;
    const g = this.auraSphereG, now = this.time.now;
    g.clear();
    // live spheres (a sphere whose weapon is no longer in hand just fades out: no pop)
    const S = this.auraSpheres;
    for (let i = S.length - 1; i >= 0; i--) {
      const sp = S[i], p = sp.owner, w = p && p.weapon;
      if (!w || w.sphere !== sp || !p.alive) { if (w && w.sphere === sp) w.sphere = null; S.splice(i, 1); continue; }
      const s = w.def.sphere, k = AuraSphere.charge(sp, s), r = s.radius + (s.radiusMax - s.radius) * k;
      g.fillStyle(0xffa726, 0.18 + 0.1 * k); g.fillCircle(sp.x, sp.y, r + 8 + 3 * Math.sin(now / 90));
      g.fillStyle(0xffb74d, 0.85); g.fillCircle(sp.x, sp.y, r);
      g.fillStyle(0xfff3e0, 0.9); g.fillCircle(sp.x - r * 0.25, sp.y - r * 0.25, r * 0.45);
      g.lineStyle(2, 0xe65100, 0.9);
      for (let q = 0; q < 3; q++) {                    // swirls
        const a0 = now / 200 + q * 2.09;
        g.beginPath(); g.arc(sp.x, sp.y, r * 0.75, a0, a0 + 1.2); g.strokePath();
      }
      // charge: a ring that closes, glowing once full
      if (k < 1) { g.lineStyle(2.5, 0xffe0b2, 0.9); g.beginPath(); g.arc(sp.x, sp.y, r + 6, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); g.strokePath(); }
      else { g.lineStyle(3, 0xffffff, 0.6 + 0.4 * Math.sin(now / 60)); g.strokeCircle(sp.x, sp.y, r + 6); }
      // a faint tether back to the monk
      g.lineStyle(1.5, 0xffcc80, 0.35); g.lineBetween(p.sprite.x, p.sprite.y, sp.x, sp.y);
      if (this.lighting && this.lighting.add) this.lighting.add(sp.x, sp.y, r + 40);
    }
    // pops
    const P = this.auraPops;
    for (let i = P.length - 1; i >= 0; i--) {
      const q = P[i], t = (now - q.born) / 360;
      if (t >= 1) { P.splice(i, 1); continue; }
      const rr = q.r * (0.35 + 0.65 * t);
      g.fillStyle(0xffb74d, 0.35 * (1 - t)); g.fillCircle(q.x, q.y, rr);
      g.lineStyle(4 + 5 * q.k, 0xffa726, 0.9 * (1 - t)); g.strokeCircle(q.x, q.y, rr);
      g.lineStyle(2, 0xfff3e0, 0.9 * (1 - t)); g.strokeCircle(q.x, q.y, rr * 0.75);
      for (let k = 0; k < 10; k++) {
        const a = k * Math.PI / 5, r0 = rr * 0.6, r1 = rr * 1.08;
        g.lineStyle(2, 0xffe0b2, 0.8 * (1 - t)); g.lineBetween(q.x + Math.cos(a) * r0, q.y + Math.sin(a) * r0, q.x + Math.cos(a) * r1, q.y + Math.sin(a) * r1);
      }
    }
  }
};
