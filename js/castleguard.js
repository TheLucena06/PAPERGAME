/* castleguard.js  (v3.6.7, owner's designs) – the Castle guards.
   - Spear Guard: walks up until a bit CLOSER than its spear needs (so it keeps stabbing after you step back), then
     stabs from afar every 0.9 s (a short pull-back + a thin line warns you).
   - Desert Guard (Test Dungeon only): sword-staff. Close enough: a spear-dash at you, then a wide slash. If anything
     hit you, it combos: dashes again right away and slashes twice; the last slash knocks you far and stuns you briefly.
   - Captain of the Guard (mid-boss idea for the Castle; Test Dungeon "Bosses" for now): a 1v1 duelist with a big
     double-edged greatsword.
       * Dashes in and swings fast; in the middle of the combo comes a heavy LUNGE with more reach (short "!" warning,
         parryable).
       * Charged dash: charges up, dashes at you and hits heavy, knocking you back. Slammed into a wall: more damage,
         stunned and slowed.
       * Sword throw: a spinning boomerang at you that comes back, or a faster spin that bounces off the walls. He's
         unarmed (and slow) until he catches it.
       * Leap (owner): crouches, then jumps onto you, faster than a dash and following you until just before he lands.
         A direct hit hurts a lot; the crash also hurts everyone around.
       * Sword block (owner): holds his sword up like a shield and blocks hits from the front (after taking a few hits
         quickly, or as you walk up to him). Uses the normal shield rules: blasts get through, a melee dash-attack
         knocks it aside.
   Not in any stage yet: the Castle isn't built. Player stun (can't move / attack / dash) is new here: p.stunMs.
   Numbers marked PLACEHOLDER are for the owner to tune. */

const GUARD_RULES = {
  spear: { reach: 125, width: 22, damage: 14, windupMs: 350, lockMs: 120, everyMs: 900, closeIn: 0.65 },   // owner: every 0.9 s
  desert: {
    curseMs: 700,          // owner: Curse of the Sands = for 0.7 s after each of its hits, its next hits ignore your i-frames
    dashRange: 230, dashTellMs: 380, dashMs: 230, dashSpeed: 620, dashDamage: 12,
    slash: { tellMs: 200, arcDeg: 150, radius: 95, damage: 16 },
    combo: { tellMs: 110, dashMs: 160, gapMs: 170, finisherDamage: 20, knockSpeed: 560, knockMs: 220, stunMs: 500 },
    recoverMs: 700, cooldownMs: 1500
  },
  captain: {
    swing: { tellMs: 260, arcDeg: 130, radius: 92, damage: 16 },
    lunge: { tellMs: 380, length: 190, width: 36, damage: 30, step: 110 },   // the heavy one in the middle: parry it
    combo: ['swing', 'swing', 'lunge', 'swing'], gapMs: 130, dashInRange: 120, dashMs: 160, dashSpeed: 760,   // owner: faster dashes
    charge: { chargeMs: 900, lockMs: 250, speed: 1050, maxMs: 430, damage: 32, knockSpeed: 560, knockMs: 320,     // was 680 px/s
              wallDamage: 18, wallStunMs: 900, wallSlowMs: 2000, wallSlowPct: 0.4 },
    leap: { tellMs: 450, ms: 380, lockMs: 120, maxDist: 520, direct: 38, directDamage: 40, area: 130, areaDamage: 16, recoverMs: 700 },
    block: { ms: 1400, hits: 3, windowMs: 1500, nearChance: 0.25, cdMs: 4000 },
    toss: { tellMs: 500, damage: 20, hitCdMs: 450,
            boomerang: { speed: 540, maxDist: 430, back: 600 },
            bounce: { speed: 720, bounces: 3, maxMs: 3000, back: 650 } },
    unarmedSpeed: 0.55, recoverMs: 800, cooldownMs: 700
  }
};

Object.assign(ENEMY_TYPES, {
  spearGuard: {
    name: 'Spear Guard', ai: 'spearGuard',
    cost: 4, minLevel: 1, postBoss: 1, weight: 0, coins: [4, 5],      // PLACEHOLDER: the Castle isn't built yet
    maxHp: 110, speed: 95, speedVariance: 0.05, size: 28, color: 0x1565c0, mass: 4,
    contactDamage: 8, hitKnockback: 60, hitKnockbackMs: 40, contactPushback: 200, contactPushbackMs: 160,
    attackCooldownMs: 0
  },
  desertGuard: {
    name: 'Desert Guard', ai: 'desertGuard', debugOnly: true, sandCurse: true,
    cost: 5, minLevel: 1, postBoss: 1, weight: 0, coins: [5, 6],
    maxHp: 140, speed: 120, speedVariance: 0.05, size: 28, color: 0xc8a165, mass: 3,
    contactDamage: 0,                     // its dash does the damage (touch damage's i-frames would swallow the combo) hitKnockback: 60, hitKnockbackMs: 40, contactPushback: 200, contactPushbackMs: 160
  },
  guardCaptain: {
    name: 'Captain of the Guard', ai: 'guardCaptain',
    boss: { arena: [15, 10], defeatCoins: 40 },                       // a mid-boss in a normal-sized room (owner)
    cost: 0, weight: 0, coins: [0, 0],
    maxHp: 2200, speed: 120, speedVariance: 0, size: 40, color: 0x37474f, mass: 30,
    contactDamage: 0,                                                // no touch damage: his attacks are the threat (and touch
                                                                     // damage would eat the charge's hit via i-frames)
    shield: { arcDeg: 150, blockMul: 0, ownSprite: true },           // the sword block (only while e.faceAng is set; he draws his sword)
    hitKnockback: 0, hitKnockbackMs: 0, contactPushback: 220, contactPushbackMs: 160
  }
});

/* ---------------- hit helpers ---------------- */
const GuardHit = {
  // an arc in front of e; returns the players hurt (hit / block)
  arc(m, e, ang, arcDeg, r, dmg, ctx) {
    const out = [], half = arcDeg * Math.PI / 360;
    for (const p of ctx.players) {
      if (!p.alive) continue;
      const dx = p.sprite.x - e.x, dy = p.sprite.y - e.y, d = Math.sqrt(dx * dx + dy * dy);
      if (d > r + p.stats.size / 2) continue;
      let da = Math.atan2(dy, dx) - ang; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
      if (d > p.stats.size && Math.abs(da) > half) continue;
      if (this.hurt(m, e, p, dmg)) out.push(p);
    }
    return out;
  },
  // a straight thrust from e
  line(m, e, ang, len, width, dmg, ctx) {
    const out = [], cx = Math.cos(ang), cy = Math.sin(ang);
    for (const p of ctx.players) {
      if (!p.alive) continue;
      const px = p.sprite.x - e.x, py = p.sprite.y - e.y, along = px * cx + py * cy, side = Math.abs(-px * cy + py * cx);
      if (along < -10 || along > len + p.stats.size / 2 || side > width / 2 + p.stats.size / 2) continue;
      if (this.hurt(m, e, p, dmg)) out.push(p);
    }
    return out;
  },
  near(m, e, r, dmg, ctx) {
    const out = [];
    for (const p of ctx.players) {
      if (!p.alive) continue;
      const dx = p.sprite.x - e.x, dy = p.sprite.y - e.y, rr = r + p.stats.size / 2;
      if (dx * dx + dy * dy <= rr * rr && this.hurt(m, e, p, dmg)) out.push(p);
    }
    return out;
  },
  hurt(m, e, p, dmg) {
    const sands = e.def && e.def.sandCurse;
    if (sands && p.sandCurseMs > 0) p.invulnMs = 0;                    // Curse of the Sands: no i-frames against it (dashing still works)
    const res = p.takeHit(Math.round(dmg * e.dmgMul), e.x, e.y);
    if (res === 'parry') { if (m.onParry) m.onParry(p, e); return false; }
    if (m.onPlayerHit) m.onPlayerHit(p, res, e);
    const hurt = res === 'hit' || res === 'block';
    if (hurt && sands) {
      if (!(p.sandCurseMs > 0) && m.scene && m.scene.hud) m.scene.hud.floatText(p.sprite.x, p.sprite.y - 56, 'Curse of the Sands', '#d7b98a');
      p.sandCurseMs = GUARD_RULES.desert.curseMs;
    }
    return hurt;
  },
  knock(p, fromX, fromY, speed, ms, wall) {
    const dx = p.sprite.x - fromX, dy = p.sprite.y - fromY, len = Math.sqrt(dx * dx + dy * dy) || 1;
    p.shoveX = dx / len; p.shoveY = dy / len; p.shoveSpeed = speed; p.shoveMs = ms; p.shoveWall = wall || 0;
  },
  stun(p, ms, sc) { PlayerStun.stun(p, ms, sc); },
  slow(p, ms, pct) { p.guardSlowMs = Math.max(p.guardSlowMs || 0, ms); p.guardSlowPct = pct; },
  turn(a, b, max) { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + Math.max(-max, Math.min(max, d)); }
};

// Player stun: no moving, attacking, dashing, skills or items while p.stunMs > 0; stars spin over your head.
// Shared with chef.js (whichever file loads first installs it once).
var PlayerStun = window.PlayerStun || (function () {
  const update = Player.prototype.update;
  Player.prototype.update = function (dt, ctx) {
    if (this.stunMs > 0) {
      this.stunMs -= dt;
      const i = this.input;
      i.moveX = 0; i.moveY = 0; i.attack = false; i.attackPressed = false; i.dash = false;
      i.swap = false; i.skill1 = false; i.skill2 = false; i.consumable = false;
      PlayerStun.stars(this, this.stunMs > 0);
    } else if (this.stunStars) PlayerStun.stars(this, false);
    return update.call(this, dt, ctx);
  };
  return {
    stun(p, ms, sc) {
      p.stunMs = Math.max(p.stunMs || 0, ms);
      p.rootMs = Math.max(p.rootMs || 0, ms);
      if (sc && sc.hud) sc.hud.floatText(p.sprite.x, p.sprite.y - 44, 'Stunned!', '#ffd54f');
    },
    stars(p, on) {
      if (!on || !p.alive) { if (p.stunStars) { for (const st of p.stunStars) st.destroy(); p.stunStars = null; } return; }
      const sc = p.sprite.scene, now = sc.time.now;
      if (!p.stunStars) p.stunStars = [0, 1, 2].map(() => sc.add.circle(0, 0, 3.5, 0xffd54f).setDepth(90));
      p.stunStars.forEach((st, k) => { const a = now / 180 + k * 2.09; st.setPosition(p.sprite.x + Math.cos(a) * 16, p.sprite.y - 30 + Math.sin(a) * 5); });
    }
  };
})();

/* ---------------- AI ---------------- */
Object.assign(ENEMY_AI, {
  spearGuard(m, e, t, dt, ctx) {
    const S = GUARD_RULES.spear, aim = Math.atan2(e.tdy, e.tdx);
    if (e.spAng === undefined) e.spAng = aim;
    const want = S.reach * S.closeIn;                                    // owner: it comes a bit closer than it needs to
    if (e.state === 'move') {
      e.spAng = GuardHit.turn(e.spAng, aim, 6 * dt / 1000);
      if (!e.hasLos || e.tdist > want) m.steer(e, t, e.spd, ctx.rooms); else e.setVelocity(0, 0);
      if (e.hasLos && e.tdist <= S.reach + 8 && e.attackCdMs <= 0) { m.setState(e, 'windup', S.windupMs); e.tongueHit = 0; }
      return;
    }
    if (e.state === 'windup') {
      if (e.stateMs > S.lockMs) e.spAng = GuardHit.turn(e.spAng, aim, 8 * dt / 1000);
      if (e.tdist > want && e.hasLos) { const k = e.spd * 0.35 / (e.tdist || 1); e.setVelocity(e.tdx * k, e.tdy * k); } else e.setVelocity(0, 0);
      if (e.stateMs <= 0) {
        GuardHit.line(m, e, e.spAng, S.reach, S.width, S.damage, ctx);
        e.stabMs = 170;
        e.attackCdMs = S.everyMs - S.windupMs;
        m.setState(e, 'move', 0);
      }
      return;
    }
    if (e.stateMs <= 0) m.setState(e, 'move', 0);
  },

  desertGuard(m, e, t, dt, ctx) {
    const D = GUARD_RULES.desert, aim = Math.atan2(e.tdy, e.tdx);
    if (e.dAng === undefined) e.dAng = aim;
    const startDash = (tell, ms, next) => { e.dNext = next; e.dDashMs = ms; m.setState(e, tell, D.dashTellMs); };
    switch (e.state) {
      case 'move':
        e.dAng = aim;
        m.steer(e, t, e.spd, ctx.rooms);
        if (e.hasLos && e.tdist < D.dashRange && e.attackCdMs <= 0) { e.dHit = false; e.dStep = 0; e.setVelocity(0, 0); startDash('dtell', D.dashMs, 'slash'); }
        return;
      case 'dtell': case 'ctell':                                        // the dash's warning (the combo's is short)
        e.setVelocity(0, 0);
        if (e.state === 'dtell' || e.stateMs > 40) e.dAng = GuardHit.turn(e.dAng, aim, 9 * dt / 1000);
        if (e.state === 'ctell' && e.stateMs > D.combo.tellMs) e.stateMs = D.combo.tellMs;
        if (e.stateMs <= 0) { e.dashHitDone = false; m.setState(e, 'ddash', e.dDashMs); }
        return;
      case 'ddash': {
        e.setVelocity(Math.cos(e.dAng) * D.dashSpeed, Math.sin(e.dAng) * D.dashSpeed);
        if (!e.dashHitDone && GuardHit.near(m, e, e.def.size / 2 + 6, D.dashDamage, ctx).length) { e.dashHitDone = true; e.dHit = true; }
        if (e.stateMs <= 0 || !e.body.blocked.none || e.tdist < 40) { e.setVelocity(0, 0); m.setState(e, 'stell', e.dStep ? D.combo.gapMs : D.slash.tellMs); }
        return;
      }
      case 'stell':                                                      // wide slash warning
        e.setVelocity(0, 0);
        if (e.stateMs > 60) e.dAng = GuardHit.turn(e.dAng, aim, 9 * dt / 1000);
        if (e.stateMs <= 0) {
          const fin = e.dStep === 2, sl = D.slash;
          const hit = GuardHit.arc(m, e, e.dAng, sl.arcDeg, sl.radius, fin ? D.combo.finisherDamage : sl.damage, ctx);
          e.slashFx = { ms: 160, ang: e.dAng, fin: fin };
          if (hit.length) e.dHit = true;
          if (fin) for (const p of hit) { GuardHit.knock(p, e.x, e.y, D.combo.knockSpeed, D.combo.knockMs); GuardHit.stun(p, D.combo.stunMs, m.scene); }
          if (e.dStep === 0 && e.dHit) { e.dStep = 1; startDash('ctell', D.combo.dashMs, 'slash'); e.stateMs = D.combo.tellMs; return; }   // combo!
          if (e.dStep === 1) { e.dStep = 2; m.setState(e, 'stell', D.combo.gapMs); return; }                                           // second slash
          m.setState(e, 'recover', D.recoverMs); e.attackCdMs = D.cooldownMs;
        }
        return;
      default:
        e.setVelocity(0, 0);
        if (e.stateMs <= 0) m.setState(e, 'move', 0);
    }
  },

  guardCaptain(m, e, t, dt, ctx) {
    const C = GUARD_RULES.captain, aim = Math.atan2(e.tdy, e.tdx), sc = m.scene;
    if (e.cAng === undefined) { e.cAng = aim; e.cAttacks = 0; e.cHits = []; e.cPrevHp = e.hp; e.blockCd = 0; }
    const armed = !e.cSword;
    e.faceAng = e.state === 'cblock' ? e.cAng : NaN;                    // the sword only blocks while he holds it up
    e.blockCd -= dt;
    if (e.hp < e.cPrevHp) e.cHits.push(sc.time.now);                     // remember recent hits (to block a beating)
    e.cPrevHp = e.hp;
    while (e.cHits.length && sc.time.now - e.cHits[0] > C.block.windowMs) e.cHits.shift();
    const canBlock = armed && e.blockCd <= 0 && (e.state === 'move' || e.state === 'cgap' || e.state === 'recover');
    if (canBlock && e.cHits.length >= C.block.hits) { e.cHits.length = 0; e.setVelocity(0, 0); m.setState(e, 'cblock', C.block.ms); return; }
    const pick = () => {
      e.cAttacks++;
      const far = e.tdist > 300, r = Math.random();
      if (e.tdist > 140 && e.tdist < C.leap.maxDist && (far ? r < 0.35 : r < 0.2)) { e.leapTo = { x: t.sprite.x, y: t.sprite.y }; m.setState(e, 'leapTell', C.leap.tellMs); return; }
      if (far ? r < 0.7 : r < 0.35) { m.setState(e, 'charge', C.charge.chargeMs); e.chargeHit = false; return; }
      if (far || r < 0.5) { m.setState(e, 'toss', C.toss.tellMs); e.cTossKind = Math.random() < 0.5 ? 'boomerang' : 'bounce'; return; }
      e.cCombo = 0;
      if (e.tdist > C.dashInRange) m.setState(e, 'dashIn', C.dashMs); else m.setState(e, 'ctell', CaptainFx.tellOf(e));
    };
    switch (e.state) {
      case 'move':
        e.cAng = GuardHit.turn(e.cAng, aim, 7 * dt / 1000);
        if (!armed) { m.steer(e, t, e.spd * C.unarmedSpeed, ctx.rooms); return; }   // unarmed: walks after you slowly
        if (e.tdist > 110 || !e.hasLos) m.steer(e, t, e.spd, ctx.rooms); else e.setVelocity(0, 0);
        if (e.blockCd <= 0 && e.tdist < 160 && e.hasLos && Math.random() < C.block.nearChance * dt / 1000 * 4) { e.setVelocity(0, 0); m.setState(e, 'cblock', C.block.ms); return; }
        if (e.hasLos && e.attackCdMs <= 0) pick();
        return;
      case 'cblock':                                                    // sword up like a shield, turning to face you
        e.setVelocity(0, 0);
        e.cAng = GuardHit.turn(e.cAng, aim, 6 * dt / 1000);
        e.faceAng = e.cAng;
        if (e.stateMs <= 0) { e.blockCd = C.block.cdMs; m.setState(e, 'move', 0); }
        return;
      case 'leapTell':                                                  // crouches; the landing spot follows you
        e.setVelocity(0, 0);
        e.leapTo.x = t.sprite.x; e.leapTo.y = t.sprite.y;
        if (e.stateMs <= 0) { e.leapFrom = { x: e.x, y: e.y }; m.setState(e, 'leap', C.leap.ms); }
        return;
      case 'leap': {                                                    // in the air: faster than a dash, still homing
        const L = C.leap, k = 1 - Math.max(0, e.stateMs) / L.ms;
        if (e.stateMs > L.lockMs) { e.leapTo.x = t.sprite.x; e.leapTo.y = t.sprite.y; }
        const dx = e.leapTo.x - e.leapFrom.x, dy = e.leapTo.y - e.leapFrom.y, d = Math.sqrt(dx * dx + dy * dy);
        if (d > L.maxDist) { e.leapTo.x = e.leapFrom.x + dx / d * L.maxDist; e.leapTo.y = e.leapFrom.y + dy / d * L.maxDist; }
        e.body.reset(e.leapFrom.x + (e.leapTo.x - e.leapFrom.x) * k, e.leapFrom.y + (e.leapTo.y - e.leapFrom.y) * k);
        e.setScale(1 + 0.45 * Math.sin(Math.PI * k));
        e.setDepth(6);
        if (e.stateMs <= 0) {                                           // CRASH
          e.setScale(1); e.setDepth(0);
          if (sc.rooms.solidAt(e.x, e.y)) e.body.reset(e.leapFrom.x, e.leapFrom.y);
          for (const p of ctx.players) {
            if (!p.alive) continue;
            const pdx = p.sprite.x - e.x, pdy = p.sprite.y - e.y, pd = Math.sqrt(pdx * pdx + pdy * pdy);
            if (pd <= L.direct + p.stats.size / 2) GuardHit.hurt(m, e, p, L.directDamage);
            else if (pd <= L.area + p.stats.size / 2) GuardHit.hurt(m, e, p, L.areaDamage);
          }
          e.cFx = { kind: 'crash', ms: 300, ang: e.cAng };
          sc.cameras.main.shake(180, 0.01);
          m.setState(e, 'recover', L.recoverMs); e.attackCdMs = C.cooldownMs;
        }
        return;
      }
      case 'dashIn':
        e.cAng = GuardHit.turn(e.cAng, aim, 10 * dt / 1000);
        e.setVelocity(Math.cos(e.cAng) * C.dashSpeed, Math.sin(e.cAng) * C.dashSpeed);
        if (e.stateMs <= 0 || e.tdist < 80 || !e.body.blocked.none) { e.setVelocity(0, 0); m.setState(e, 'ctell', CaptainFx.tellOf(e)); }
        return;
      case 'ctell': {                                                    // a combo step's warning
        const kind = C.combo[e.cCombo];
        e.setVelocity(0, 0);
        if (e.stateMs > 90) e.cAng = GuardHit.turn(e.cAng, aim, 9 * dt / 1000);
        if (e.stateMs > 0) return;
        if (kind === 'lunge') {
          const L = C.lunge;
          e.body.reset(e.x + Math.cos(e.cAng) * Math.min(L.step, Math.max(0, e.tdist - 60)), e.y + Math.sin(e.cAng) * Math.min(L.step, Math.max(0, e.tdist - 60)));
          if (sc.rooms.solidAt(e.x, e.y)) e.body.reset(e.x - Math.cos(e.cAng) * L.step, e.y - Math.sin(e.cAng) * L.step);
          GuardHit.line(m, e, e.cAng, L.length, L.width, L.damage, ctx);
          e.cFx = { kind: 'lunge', ms: 200, ang: e.cAng };
          sc.cameras.main.shake(90, 0.005);
        } else {
          const S = C.swing;
          GuardHit.arc(m, e, e.cAng, S.arcDeg, S.radius, S.damage, ctx);
          e.cFx = { kind: 'swing', ms: 150, ang: e.cAng, dir: (e.cCombo % 2) ? 1 : -1 };
          e.setVelocity(Math.cos(e.cAng) * 180, Math.sin(e.cAng) * 180);   // steps into each swing
        }
        e.cCombo++;
        if (e.cCombo >= C.combo.length) { m.setState(e, 'recover', C.recoverMs); e.attackCdMs = C.cooldownMs; }
        else m.setState(e, 'cgap', C.gapMs);
        return;
      }
      case 'cgap':
        if (e.stateMs <= 0) { e.setVelocity(0, 0); m.setState(e, 'ctell', CaptainFx.tellOf(e)); }
        return;
      case 'charge': {
        const H = C.charge;
        e.setVelocity(0, 0);
        if (e.stateMs > H.lockMs) e.cAng = GuardHit.turn(e.cAng, aim, 8 * dt / 1000);
        if (e.stateMs <= 0) m.setState(e, 'chargeDash', H.maxMs);
        return;
      }
      case 'chargeDash': {
        const H = C.charge;
        e.setVelocity(Math.cos(e.cAng) * H.speed, Math.sin(e.cAng) * H.speed);
        if (!e.chargeHit) {
          const hit = GuardHit.near(m, e, e.def.size / 2 + 34, H.damage, ctx);   // reaches before his body touches you
          if (hit.length) {
            e.chargeHit = true;
            sc.cameras.main.shake(140, 0.008);
            for (const p of hit) {
              GuardHit.knock(p, e.x, e.y, H.knockSpeed, H.knockMs, H.wallDamage);
              p.onShoveWall = (q) => { GuardHit.stun(q, H.wallStunMs, sc); GuardHit.slow(q, H.wallSlowMs, H.wallSlowPct); };
            }
          }
        }
        if (e.stateMs <= 0 || !e.body.blocked.none) { e.setVelocity(0, 0); m.setState(e, 'recover', C.recoverMs + 200); e.attackCdMs = C.cooldownMs; }
        return;
      }
      case 'toss':
        e.setVelocity(0, 0);
        e.cAng = GuardHit.turn(e.cAng, aim, 9 * dt / 1000);
        if (e.stateMs <= 0) {
          const T = C.toss[e.cTossKind];
          e.cSword = { x: e.x, y: e.y, vx: Math.cos(aim) * T.speed, vy: Math.sin(aim) * T.speed, kind: e.cTossKind, ms: 0, dist: 0,
                       bounces: 0, back: false, spin: 0, hitCd: {} };
          m.setState(e, 'move', 0);
          e.attackCdMs = 99999;                                          // no attacks until he has it back
        }
        return;
      default:
        e.setVelocity(0, 0);
        if (e.stateMs <= 0) m.setState(e, 'move', 0);
    }
  }
});

const CaptainFx = {
  tellOf(e) { const k = GUARD_RULES.captain.combo[e.cCombo]; return GUARD_RULES.captain[k].tellMs; }
};

/* ---------------- the mixin: thrown sword, slows, stun stars, drawing ---------------- */
const GuardMixin = {
  setupGuards() {
    this.guardG = this.add.graphics().setDepth(6);
  },

  updateGuards(dt) {
    const g = this.guardG, playing = this.mode === 'play', now = this.time.now;
    g.clear();
    for (const p of this.players) {
      if (p.guardSlowMs > 0) { if (playing) p.guardSlowMs -= dt; p.extraSlow += p.guardSlowPct || 0; }
      if (!(p.shoveMs > 0)) p.onShoveWall = null;
      if (p.sandCurseMs > 0) {                                           // Curse of the Sands: swirling sand around you
        if (playing) p.sandCurseMs -= dt;
        if (p.alive) for (let k = 0; k < 5; k++) {
          const a = now / 120 + k * 1.26, r = 20 + 4 * Math.sin(now / 70 + k);
          g.fillStyle(0xd7b98a, 0.85); g.fillCircle(p.sprite.x + Math.cos(a) * r, p.sprite.y + Math.sin(a) * r * 0.6, 2.5);
        }
      }
    }
    const list = this.enemies.group.getChildren();
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      if (!e.def) continue;
      const ai = e.def.ai;
      if (ai === 'guardCaptain' && e.cSword) { if (!e.active) { e.cSword = null; continue; } if (playing) this.updateCaptainSword(e, dt); if (e.cSword) this.drawCaptainSword(g, e.cSword.x, e.cSword.y, e.cSword.spin, 1); }
      if (!e.active) continue;
      if (ai === 'spearGuard') this.drawSpear(g, e, dt);
      else if (ai === 'desertGuard') this.drawDesert(g, e, dt);
      else if (ai === 'guardCaptain') this.drawCaptain(g, e, dt);
    }
  },

  updateCaptainSword(e, dt) {
    const s = e.cSword, C = GUARD_RULES.captain, T = C.toss[s.kind], R = this.rooms;
    s.ms += dt; s.spin += dt * (s.kind === 'bounce' ? 0.03 : 0.018);
    if (s.back) {                                                        // flies home
      const dx = e.x - s.x, dy = e.y - s.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
      s.vx = dx / d * T.back; s.vy = dy / d * T.back;
      if (d < 34) { e.cSword = null; e.attackCdMs = C.cooldownMs; this.hud.addFx(e.x, e.y, 24, 0xcfd8dc, 160); return; }
    }
    const nx = s.x + s.vx * dt / 1000, ny = s.y + s.vy * dt / 1000;
    if (R.solidAt(nx, ny) && !s.back) {
      if (s.kind === 'bounce' && s.bounces < T.bounces) {
        if (R.solidAt(nx, s.y)) s.vx = -s.vx;
        if (R.solidAt(s.x, ny)) s.vy = -s.vy;
        if (!R.solidAt(nx, s.y) && !R.solidAt(s.x, ny)) { s.vx = -s.vx; s.vy = -s.vy; }
        s.bounces++;
        this.hud.addFx(s.x, s.y, 18, 0xffffff, 140);
      } else s.back = true;
    } else { s.dist += Math.sqrt((nx - s.x) ** 2 + (ny - s.y) ** 2); s.x = nx; s.y = ny; }
    if (!s.back && ((s.kind === 'boomerang' && s.dist >= T.maxDist) || (s.kind === 'bounce' && s.ms >= T.maxMs))) s.back = true;
    for (let i = 0; i < this.players.length; i++) {                     // it cuts whoever it passes
      const p = this.players[i];
      if (!p.alive || (s.hitCd[i] || 0) > s.ms) continue;
      const dx = p.sprite.x - s.x, dy = p.sprite.y - s.y, r = 30 + p.stats.size / 2;
      if (dx * dx + dy * dy > r * r) continue;
      s.hitCd[i] = s.ms + C.toss.hitCdMs;
      const res = p.takeHit(Math.round(C.toss.damage * e.dmgMul), s.x, s.y);
      if (res === 'parry') { if (this.enemies.onParry) this.enemies.onParry(p, e); }
      else if (this.enemies.onPlayerHit) this.enemies.onPlayerHit(p, res, e);
    }
  },

  // the double-sided greatsword (owner): a long blade on BOTH ends of a central grip, gold guards, red gems.
  // (x, y) = the grip in the middle.
  drawCaptainSword(g, x, y, ang, a) {
    const cx = Math.cos(ang), cy = Math.sin(ang), px = -cy, py = cx;
    const P = (al, si) => ({ x: x + cx * al + px * si, y: y + cy * al + py * si });
    for (const s of [1, -1]) {
      const B = (al, si) => P(al * s, si);
      const blade = [B(16, -6), B(58, -6), B(72, 0), B(58, 6), B(16, 6)];
      g.fillStyle(0xeceff1, a); g.fillPoints(blade, true);
      g.lineStyle(2, 0x455a64, a); g.strokePoints(blade, true);
      g.lineStyle(1.5, 0x90a4ae, a); g.lineBetween(B(18, 0).x, B(18, 0).y, B(62, 0).x, B(62, 0).y);
      g.lineStyle(5, 0xffb300, a); g.lineBetween(B(14, -12).x, B(14, -12).y, B(14, 12).x, B(14, 12).y);   // guard
      g.fillStyle(0xc62828, a); g.fillCircle(B(14, 0).x, B(14, 0).y, 3);
    }
    g.lineStyle(5, 0x4e342e, a); g.lineBetween(P(-12, 0).x, P(-12, 0).y, P(12, 0).x, P(12, 0).y);        // grip
  },

  drawCaptain(g, e, dt) {
    const C = GUARD_RULES.captain, st = e.state;
    if (e.cFx && e.cFx.ms > 0) e.cFx.ms -= dt;
    // warnings
    if (st === 'ctell') {
      const kind = C.combo[e.cCombo], k = 1 - Math.max(0, e.stateMs) / C[kind].tellMs;
      if (kind === 'lunge') {
        const L = C.lunge, cx = Math.cos(e.cAng), cy = Math.sin(e.cAng);
        g.fillStyle(0xff1744, 0.12 + 0.25 * k);
        g.fillPoints([{ x: e.x - cy * L.width / 2, y: e.y + cx * L.width / 2 }, { x: e.x + cx * L.length - cy * L.width / 2, y: e.y + cy * L.length + cx * L.width / 2 },
                      { x: e.x + cx * L.length + cy * L.width / 2, y: e.y + cy * L.length - cx * L.width / 2 }, { x: e.x + cy * L.width / 2, y: e.y - cx * L.width / 2 }], true);
        if (k < 0.45) { g.fillStyle(0xffeb3b, 1); g.fillRect(e.x - 3, e.y - 52, 6, 14); g.fillCircle(e.x, e.y - 33, 3.5); }     // "!"
      } else {
        const S = C.swing, half = S.arcDeg * Math.PI / 360;
        g.fillStyle(0xff9100, 0.1 + 0.25 * k);
        g.slice(e.x, e.y, S.radius, e.cAng - half, e.cAng + half, false); g.fillPath();
      }
    } else if (st === 'charge') {
      const H = C.charge, k = 1 - Math.max(0, e.stateMs) / H.chargeMs, len = H.speed * H.maxMs / 1000;
      g.lineStyle(4 + 6 * k, 0xff1744, 0.2 + 0.5 * k);
      g.lineBetween(e.x, e.y, e.x + Math.cos(e.cAng) * len, e.y + Math.sin(e.cAng) * len);
      g.lineStyle(3, 0xffd54f, 0.5 + 0.5 * Math.sin(this.time.now / 40)); g.strokeCircle(e.x, e.y, 30 + 10 * k);
    } else if (st === 'toss') {
      this.drawCaptainSword(g, e.x, e.y - 30, this.time.now / 50, 1);
      return;
    } else if ((st === 'leapTell' || st === 'leap') && e.leapTo) {     // where he'll land: shadow + red rings
      const L = C.leap, k = st === 'leapTell' ? 1 - Math.max(0, e.stateMs) / L.tellMs : 1;
      g.fillStyle(0x000000, 0.15 + 0.2 * k); g.fillEllipse(e.leapTo.x, e.leapTo.y + 6, L.direct * 2.2, L.direct * 1.2);
      g.lineStyle(3, 0xd50000, 0.4 + 0.5 * k); g.strokeCircle(e.leapTo.x, e.leapTo.y, L.direct);
      g.lineStyle(2, 0xff6d00, 0.25 + 0.4 * k); g.strokeCircle(e.leapTo.x, e.leapTo.y, L.area);
      if (st === 'leapTell') { g.lineStyle(3, 0xffd54f, 0.6); g.strokeEllipse(e.x, e.y + 18, 50 - 14 * k, 14); }   // crouch
      this.drawCaptainSword(g, e.x, e.y - 34, -0.2, 1);                  // sword raised overhead
      return;
    } else if (st === 'cblock') {                                       // sword held across, like a shield
      const a = e.cAng, px = e.x + Math.cos(a) * 26, py = e.y + Math.sin(a) * 26;
      this.drawCaptainSword(g, px, py, a + Math.PI / 2, 1);
      g.lineStyle(3, 0xcfd8dc, 0.35 + 0.2 * Math.sin(this.time.now / 80)); g.beginPath(); g.arc(e.x, e.y, 40, a - 1.3, a + 1.3, false); g.strokePath();
      return;
    }
    if (e.cFx && e.cFx.kind === 'crash' && e.cFx.ms > 0) {
      const k = 1 - e.cFx.ms / 300;
      g.lineStyle(6, 0xffb74d, 0.8 * (1 - k)); g.strokeCircle(e.x, e.y, 30 + C.leap.area * k);
    }
    if (e.cSword) return;                                                // unarmed
    let ang = e.cAng + 0.9, off = 26;
    if (st === 'ctell') ang = e.cAng + (C.combo[e.cCombo] === 'lunge' ? Math.PI : 1.6 * ((e.cCombo % 2) ? -1 : 1));
    if (e.cFx && e.cFx.ms > 0 && e.cFx.kind !== 'crash') {
      const k = 1 - e.cFx.ms / (e.cFx.kind === 'lunge' ? 200 : 150);
      if (e.cFx.kind === 'lunge') { ang = e.cFx.ang; off = 26 + 60 * Math.sin(Math.PI * k); }
      else ang = e.cFx.ang + e.cFx.dir * (1.1 - 2.2 * k);
      if (e.cFx.kind === 'swing') { const S = C.swing, half = S.arcDeg * Math.PI / 360; g.lineStyle(6, 0xffffff, 0.5 * (1 - k)); g.beginPath(); g.arc(e.x, e.y, S.radius - 8, e.cFx.ang - half, e.cFx.ang + half, false); g.strokePath(); }
    }
    if (st === 'chargeDash') ang = e.cAng;
    this.drawCaptainSword(g, e.x + Math.cos(ang) * off, e.y + Math.sin(ang) * off, ang, 1);
  },

  drawSpear(g, e, dt) {
    const S = GUARD_RULES.spear, a = e.spAng === undefined ? 0 : e.spAng, cx = Math.cos(a), cy = Math.sin(a);
    let back = 0, ext = 0;
    if (e.state === 'windup') {
      const k = 1 - Math.max(0, e.stateMs) / S.windupMs;
      back = 14 * k;
      g.lineStyle(2, 0xff1744, 0.25 + 0.5 * k); g.lineBetween(e.x + cx * 20, e.y + cy * 20, e.x + cx * S.reach, e.y + cy * S.reach);
    }
    if (e.stabMs > 0) { e.stabMs -= dt; ext = (S.reach - 72) * Math.sin(Math.PI * Math.min(1, e.stabMs / 170)); }
    const x0 = e.x + cx * (-18 - back + ext), y0 = e.y + cy * (-18 - back + ext), x1 = e.x + cx * (54 - back + ext), y1 = e.y + cy * (54 - back + ext);
    g.lineStyle(4, 0x6d4c41, 1); g.lineBetween(x0, y0, x1, y1);
    g.fillStyle(0xcfd8dc, 1); g.fillTriangle(x1 + cx * 16, y1 + cy * 16, x1 - cy * 6, y1 + cx * 6, x1 + cy * 6, y1 - cx * 6);
    g.lineStyle(1.5, 0x455a64, 1); g.strokeTriangle(x1 + cx * 16, y1 + cy * 16, x1 - cy * 6, y1 + cx * 6, x1 + cy * 6, y1 - cx * 6);
  },

  drawDesert(g, e, dt) {
    const D = GUARD_RULES.desert, a = e.dAng === undefined ? 0 : e.dAng, cx = Math.cos(a), cy = Math.sin(a);
    if (e.state === 'dtell' || e.state === 'ctell') {
      const tot = e.state === 'dtell' ? D.dashTellMs : D.combo.tellMs, k = 1 - Math.max(0, e.stateMs) / tot, len = D.dashSpeed * e.dDashMs / 1000;
      g.lineStyle(3 + 3 * k, 0xff6d00, 0.25 + 0.5 * k); g.lineBetween(e.x, e.y, e.x + cx * len, e.y + cy * len);
    } else if (e.state === 'stell') {
      const S = D.slash, half = S.arcDeg * Math.PI / 360;
      g.fillStyle(e.dStep === 2 ? 0xd50000 : 0xff9100, 0.3); g.slice(e.x, e.y, S.radius, a - half, a + half, false); g.fillPath();
    }
    let spin = 0;
    if (e.slashFx && e.slashFx.ms > 0) {
      e.slashFx.ms -= dt; spin = (1 - e.slashFx.ms / 160) * Math.PI;
      const S = D.slash, half = S.arcDeg * Math.PI / 360;
      g.lineStyle(e.slashFx.fin ? 8 : 5, 0xfff3e0, 0.7 * e.slashFx.ms / 160); g.beginPath(); g.arc(e.x, e.y, S.radius - 10, e.slashFx.ang - half, e.slashFx.ang + half, false); g.strokePath();
    }
    // the sword-staff: blades on both ends
    const b = a + Math.PI / 2 + spin, bx = Math.cos(b), by = Math.sin(b), mx = e.x + cx * 14, my = e.y + cy * 14;
    g.lineStyle(4, 0x5d4037, 1); g.lineBetween(mx - bx * 26, my - by * 26, mx + bx * 26, my + by * 26);
    g.fillStyle(0xeceff1, 1);
    for (const s of [-1, 1]) {
      const tx = mx + bx * 26 * s, ty = my + by * 26 * s;
      g.fillTriangle(tx + bx * 22 * s, ty + by * 22 * s, tx - by * 5, ty + bx * 5, tx + by * 5, ty - bx * 5);
    }
  }
};

// castle guard textures (+ reset the guards' per-enemy fields when a pooled sprite is reused: other files use
// some of the same names, e.g. the Royal Chef's cAng)
(function () {
  const spawn = EnemyManager.prototype.spawn;
  EnemyManager.prototype.spawn = function (typeId, x, y) {
    const e = spawn.call(this, typeId, x, y);
    if (e) {
      e.spAng = undefined; e.dAng = undefined; e.cAng = undefined; e.cSword = null; e.cHits = undefined; e.leapTo = null;
      e.cFx = null; e.slashFx = null; e.stabMs = 0; e.sandCurse = 0;
      if (e.def && e.def.ai === 'guardCaptain') e.faceAng = NaN;
    }
    return e;
  };
  const foe = FoeTextures.make;
  FoeTextures.make = function (scene, id, def) {
    const W = (k, w, h, fn) => { TextureFactory.withGraphics(scene, k, w, h, fn); return true; };
    if (id === 'spearGuard') return W('enemy_spearGuard', 36, 40, (g) => {
      g.fillStyle(0x1565c0, 1); g.fillRoundedRect(6, 14, 24, 22, 5);                                 // blue tabard
      g.fillStyle(0xffd54f, 1); g.fillRect(16, 16, 4, 18); g.fillRect(11, 22, 14, 4);                // gold cross
      g.fillStyle(0x90a4ae, 1); g.fillRoundedRect(9, 2, 18, 15, 5);                                  // helmet
      g.fillStyle(0x263238, 1); g.fillRect(12, 9, 12, 3);                                            // visor slit
      g.lineStyle(2, 0x1c1c1c, 1); g.strokeRoundedRect(6, 14, 24, 22, 5); g.strokeRoundedRect(9, 2, 18, 15, 5);
    });
    if (id === 'desertGuard') return W('enemy_desertGuard', 36, 40, (g) => {
      g.fillStyle(0xd7b98a, 1); g.fillRoundedRect(6, 14, 24, 23, 6);                                 // sand robes
      g.fillStyle(0xb71c1c, 1); g.fillRect(6, 24, 24, 4);                                            // sash
      g.fillStyle(0xf5e6c8, 1); g.fillCircle(18, 11, 10);                                            // head wrap
      g.fillStyle(0x6d4c41, 1); g.fillRect(11, 9, 14, 5);                                            // face gap
      g.fillStyle(0xffffff, 1); g.fillCircle(15, 11, 1.5); g.fillCircle(21, 11, 1.5);
      g.lineStyle(2, 0x5d4037, 1); g.strokeRoundedRect(6, 14, 24, 23, 6); g.strokeCircle(18, 11, 10);
    });
    if (id === 'guardCaptain') return W('enemy_guardCaptain', 56, 60, (g) => {
      g.fillStyle(0x8e0000, 1); g.fillTriangle(8, 20, 48, 20, 28, 58);                                // red cape
      g.fillStyle(0x546e7a, 1); g.fillRoundedRect(10, 18, 36, 32, 7);                                // plate armour
      g.fillStyle(0xffb300, 1); g.fillRect(10, 30, 36, 4);                                           // gold belt
      g.fillStyle(0x78909c, 1); g.fillCircle(12, 22, 7); g.fillCircle(44, 22, 7);                    // pauldrons
      g.fillStyle(0x90a4ae, 1); g.fillRoundedRect(16, 2, 24, 20, 6);                                 // helm
      g.fillStyle(0xc62828, 1); g.fillTriangle(24, 2, 32, 2, 28, -6 + 8);                            // plume
      g.fillStyle(0x263238, 1); g.fillRect(20, 10, 16, 4);
      g.lineStyle(2, 0x1c1c1c, 1); g.strokeRoundedRect(10, 18, 36, 32, 7); g.strokeRoundedRect(16, 2, 24, 20, 6);
    });
    return foe.call(this, scene, id, def);
  };
})();
