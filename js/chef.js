/* chef.js  (v3.6.9, owner's design: the Castle mid-boss "Royal Chef", ROADMAP Phase 6; reworked Dec 2026 from the
   owner's arena sketch). Test Dungeon -> Bosses -> "Royal Chef" (the Castle isn't built yet).

   THE ROOM is the most dangerous part (normal-sized room, 15x10):
   - The Chef's station: a raised area at the top centre. The Chef never leaves it (he moves around inside it).
   - 4 cooking stations (tables, 2 per side; slightly shorter than 3 tiles so there's a 1-tile gap between them AND
     below the lower ones) make crossing the kitchen hard. Each has an oven on its
     inner side. The ovens take turns (never all at once): a horizontal fire BEAM along their row, or a RING of fire
     around their station that blocks both ways past it.
   - Pans hang from the ceiling over the station. Close-range melee can't reach them: only projectiles (ranged shots,
     melee projectiles). A few hits and a pan drops: if the Chef is under it, he's dazed.
   THE CHEF (the only way to end the fight is to defeat him):
   - Main attack: a barrage of quick knives at medium range, then a short stop (his opening for melee).
   - Anyone inside his station: a flurry of quick MELEE knife slashes instead (much more dangerous up close).
   - Pan block: sometimes he raises a pan and blocks hits from the front. A melee dash-attack into it = parried: dazed.
   - Anger: the longer anyone stands in his station, the angrier he gets and the more his knives hurt (cools down
     when you leave). It keeps melee players from camping next to him.
   - Clap: his crew comes in from 1-2 of the 6 entrances (owner's blue arrows), never all of them at once.
   THE CREW:
   - Knife Thrower: hangs around a cooking station (moves on its own) and throws knives.
   - Waiter: bodyguard. Holds his silver platter up (blocks hits from the front) between you and the Chef / Knife
     Throwers. Only throws it (it doesn't come back) after holding it a long time.
   The Butcher (meat hook) is NOT in this fight (owner); he's a normal enemy: roams, keeps his distance, hooks you in,
   then chases you swinging the hook.
   - Sous Chef: two heavy pans; clap = slowing shockwave, smacked between them up close = big damage + stun.
   All numbers are PLACEHOLDERS for the owner to tune. */

const CHEF_RULES = {
  // the kitchen: interior 13x8, open floor; the tables are added as their own blocks (not whole tiles) so they can be a
  // bit shorter than 3 tiles: gaps of 1 tile between the upper and lower tables AND below the lower ones (owner)
  layout: ['.............', '.............', '.............', '.............', '.............', '.............', '.............', '.............'],
  // tables in interior-tile units: column c (1 tile wide), from y0 to y1; the oven sits in the middle facing in (side)
  stations: [ { c: 2, y0: 0.8, y1: 3.4, side: 1 }, { c: 2, y0: 4.4, y1: 7.0, side: 1 }, { c: 10, y0: 0.8, y1: 3.4, side: -1 }, { c: 10, y0: 4.4, y1: 7.0, side: -1 } ],
  chefArea: { x0: 4, x1: 8, rows: 2, inner: { x0: 5, x1: 7, row: 2 } },           // the raised station (interior tiles)
  entrances: [ { c: 1, r: 0 }, { c: 11, r: 0 }, { c: 0, r: 2 }, { c: 0, r: 6 }, { c: 12, r: 2 }, { c: 12, r: 6 } ],  // blue arrows

  oven: { everyMs: 2200, ovenCdMs: 6500, firstMs: 2500, beamChance: 0.6,
          beam: { tellMs: 900, ms: 800, width: 52, damage: 16, hitCdMs: 500, burnMs: 2000, burnTick: 3 },
          ring: { tellMs: 900, ms: 2000, radius: 112, damage: 12, hitCdMs: 500, burnMs: 2000, burnTick: 3 } },
  pans: { xs: [-1.5, 0, 1.5], hitsToDrop: 3, fallMs: 300, hitRange: 90,   // hits him if he's within 90 px to the side
          damage: 40, stunMs: 2500, respawnMs: 10000 },
  flurry: { tellMs: 300, count: 6, everyMs: 130, arcDeg: 140, radius: 95, damage: 9, stopMs: 800, cdMs: 900 },   // inside his station
  knives: { tellMs: 450, count: 6, everyMs: 140, spreadDeg: 5, speed: 560, range: 430, damage: 10, stopMs: 1300, cdMs: 1200, maxDist: 480 },
  block: { firstMs: 5000, cdMs: 7000, ms: 2200, arcDeg: 140, parryStunMs: 2000 },
  anger: { perSec: 1, coolPerSec: 1.5, max: 10, dmgPer: 0.12 },                    // max = +120% knife damage
  clap: { firstMs: 5000, everyMs: 14000, tellMs: 650, maxCrew: 5,
          waves: [[['knifeThrower', 2], ['waiter', 1]], [['knifeThrower', 1], ['sousChef', 1], ['waiter', 1]], [['knifeThrower', 2], ['sousChef', 1]]] },
  thrower: { tellMs: 450, cdMs: 2600, speed: 480, range: 480, damage: 10, roam: 70 },
  butcher: { hookTellMs: 700, hookSpeed: 760, hookRange: 560, hookDamage: 8, pullSpeed: 900, everyMs: 6000, firstMs: 2000,
             chaseMs: 3500, swing: { range: 74, tellMs: 350, arcDeg: 110, damage: 16, cdMs: 1200 } },
  sous: { range: 210, keep: 110, tellMs: 650, ring: 170, damage: 6, slowPct: 0.4, slowMs: 2000, smackR: 62, smackDamage: 30,
          stunMs: 800, recoverMs: 700, cdMs: 2200 },
  waiter: { guardDist: 70, holdMs: 15000, throwRange: 260, throwChance: 0.25, tellMs: 500, speed: 520, damage: 18, recoverMs: 500, chaseMul: 1.3 }
};

Object.assign(ENEMY_TYPES, {
  royalChef: {
    name: 'The Royal Chef', ai: 'royalChef',
    boss: { arena: [15, 10], defeatCoins: 45, setupRoom: (room) => { room.layoutRows = CHEF_RULES.layout.slice(); room.chefKitchen = true; } },   // tables: chefTables()
    cost: 0, weight: 0, coins: [0, 0],
    maxHp: 2000, speed: 90, speedVariance: 0, size: 40, color: 0xfafafa, mass: 30,
    contactDamage: 0, hitKnockback: 0, hitKnockbackMs: 0, contactPushback: 220, contactPushbackMs: 160
  },
  knifeThrower: {
    name: 'Knife Thrower', ai: 'knifeThrower', chefCrew: true,
    cost: 3, minLevel: 1, postBoss: 1, weight: 0, coins: [2, 3],
    maxHp: 50, speed: 110, speedVariance: 0.1, size: 24, color: 0xeeeeee, mass: 1,
    contactDamage: 0, hitKnockback: 150, hitKnockbackMs: 80, contactPushback: 200, contactPushbackMs: 160,
    preferredMin: 220, preferredMax: 380
  },
  butcher: {
    name: 'Butcher', ai: 'butcher',
    cost: 5, minLevel: 1, postBoss: 1, weight: 0, coins: [5, 6],
    maxHp: 220, speed: 85, speedVariance: 0.05, size: 32, color: 0xd7ccc8, mass: 5,
    contactDamage: 0, hitKnockback: 40, hitKnockbackMs: 40, contactPushback: 200, contactPushbackMs: 160,
    preferredMin: 220, preferredMax: 320
  },
  sousChef: {
    name: 'Sous Chef', ai: 'sousChef', chefCrew: true,
    cost: 4, minLevel: 1, postBoss: 1, weight: 0, coins: [3, 4],
    maxHp: 120, speed: 80, speedVariance: 0.05, size: 30, color: 0xeeeeee, mass: 4,
    contactDamage: 6, hitKnockback: 60, hitKnockbackMs: 40, contactPushback: 200, contactPushbackMs: 160
  },
  waiter: {
    name: 'Waiter', ai: 'waiter', chefCrew: true,
    cost: 3, minLevel: 1, postBoss: 1, weight: 0, coins: [2, 3],
    maxHp: 80, speed: 110, speedVariance: 0.05, size: 26, color: 0x212121, mass: 2,
    contactDamage: 6, hitKnockback: 90, hitKnockbackMs: 50, contactPushback: 200, contactPushbackMs: 160,
    shield: { arcDeg: 130, blockMul: 0, ownSprite: true }    // the platter (drawn by chef.js; gone after he throws it)
  }
});

// Player stun (shared with castleguard.js; whichever file loads first installs it once)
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

const ChefHit = {
  // e = the attacker (for parry / thorns); mul = extra damage multiplier (anger)
  hurt(m, e, p, dmg, mul) {
    const res = p.takeHit(Math.round(dmg * (e ? e.dmgMul : 1) * (mul || 1)), e ? e.x : p.sprite.x, e ? e.y : p.sprite.y);
    if (res === 'parry') { if (e && e.active && m.onParry) m.onParry(p, e); return false; }
    if (e && m.onPlayerHit) m.onPlayerHit(p, res, e);
    return res === 'hit' || res === 'block';
  },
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
  arcPlayers(e, ang, arcDeg, r, ctx) {
    const out = [], half = arcDeg * Math.PI / 360;
    for (const p of ctx.players) {
      if (!p.alive) continue;
      const dx = p.sprite.x - e.x, dy = p.sprite.y - e.y, d = Math.sqrt(dx * dx + dy * dy);
      if (d > r + p.stats.size / 2) continue;
      let da = Math.atan2(dy, dx) - ang; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
      if (d > p.stats.size && Math.abs(da) > half) continue;
      out.push(p);
    }
    return out;
  },
  // the designed stun: bosses normally shrug stuns off after 0.25 s, this one is meant to land in full
  daze(m, e, ms) { m.setState(e, 'move', 0); e.stunnedMs = Math.max(e.stunnedMs || 0, ms); e.setVelocity(0, 0); },
  turn(a, b, max) { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + Math.max(-max, Math.min(max, d)); },
  count(m, test) { let n = 0; const l = m.group.getChildren(); for (let i = 0; i < l.length; i++) if (l[i].active && l[i].def && test(l[i])) n++; return n; },
  // interior tile -> world centre
  at(sc, c, r) { const T = sc.rooms.T; return { x: (c + 1.5) * T, y: (r + 1.5) * T }; },
  inKitchen(sc) { return !!(sc.room && sc.room.chefKitchen); },
  // is (x, y) inside the Chef's raised station?
  inStation(sc, x, y) {
    const T = sc.rooms.T, A = CHEF_RULES.chefArea, c = x / T - 1, r = y / T - 1;
    return (c >= A.x0 && c < A.x1 + 1 && r >= 0 && r < A.rows) || (c >= A.inner.x0 && c < A.inner.x1 + 1 && r >= 0 && r < A.inner.row + 1);
  },
  // a table's rectangle in world px, and its oven mouth (middle of the table, on the inner side)
  table(sc, S) { const T = sc.rooms.T; return { x: (S.c + 1) * T + 2, y: (S.y0 + 1) * T, w: T - 4, h: (S.y1 - S.y0) * T }; },
  oven(sc, S) { const T = sc.rooms.T; return { x: (S.c + 1.5) * T, y: ((S.y0 + S.y1) / 2 + 1) * T }; },
  // anyone in the Chef's station? (the nearest one)
  intruder(sc, e) {
    let best = null, bd = Infinity;
    for (const p of sc.players) {
      if (!p.alive || !ChefHit.inStation(sc, p.sprite.x, p.sprite.y)) continue;
      const d = (p.sprite.x - e.x) ** 2 + (p.sprite.y - e.y) ** 2;
      if (d < bd) { bd = d; best = p; }
    }
    return best;
  },
  // walk toward a point (steer needs a target with a sprite)
  goTo(m, e, x, y, spd, rooms) {
    const dx = x - e.x, dy = y - e.y;
    if (dx * dx + dy * dy > 100) m.steer(e, { sprite: { x: x, y: y } }, spd, rooms); else e.setVelocity(0, 0);
  }
};

/* ---------------- AI ---------------- */
Object.assign(ENEMY_AI, {
  royalChef(m, e, t, dt, ctx) {
    const C = CHEF_RULES, sc = m.scene, aim = Math.atan2(e.tdy, e.tdx), T = sc.rooms.T, A = C.chefArea;
    if (e.chefInit !== true) { e.chefInit = true; e.cAng = aim; e.clapMs = C.clap.firstMs; e.blockCd = C.block.firstMs; e.anger = e.anger || 0; }
    e.clapMs -= dt; e.blockCd -= dt;
    const moveInStation = (spd) => {                                     // follows you left / right, never leaves the station
      const tx = Phaser.Math.Clamp(t.sprite.x, (A.x0 + 1.6) * T, (A.x1 + 1.4) * T), ty = 2.4 * T;
      const dx = tx - e.x, dy = ty - e.y, d = Math.sqrt(dx * dx + dy * dy);
      if (d > 8) e.setVelocity(dx / d * spd, dy / d * spd); else e.setVelocity(0, 0);
    };
    switch (e.state) {
      case 'move':
        e.cAng = ChefHit.turn(e.cAng, aim, 6 * dt / 1000);
        moveInStation(e.spd);
        if (e.clapMs <= 0) { e.setVelocity(0, 0); m.setState(e, 'clap', C.clap.tellMs); return; }
        if (e.blockCd <= 0 && e.hasLos) { e.setVelocity(0, 0); m.setState(e, 'block', C.block.ms); return; }
        if (e.attackCdMs <= 0 && ChefHit.intruder(sc, e)) { e.setVelocity(0, 0); e.thrown = 0; m.setState(e, 'ftell', C.flurry.tellMs); return; }   // in HIS station
        if (e.attackCdMs <= 0 && e.hasLos && e.tdist < C.knives.maxDist) { e.setVelocity(0, 0); e.thrown = 0; m.setState(e, 'ktell', C.knives.tellMs); }
        return;
      case 'ftell':
      case 'flurry': {                                                  // quick melee slashes at whoever is in the station
        const who = ChefHit.intruder(sc, e) || t, ang = Math.atan2(who.sprite.y - e.y, who.sprite.x - e.x);
        if (e.state === 'ftell') {
          e.cAng = ChefHit.turn(e.cAng, ang, 10 * dt / 1000);
          const dx = who.sprite.x - e.x, dy = who.sprite.y - e.y, d = Math.sqrt(dx * dx + dy * dy);   // steps toward them
          if (d > 50) e.setVelocity(dx / d * e.spd, dy / d * e.spd); else e.setVelocity(0, 0);
          if (e.stateMs <= 0) m.setState(e, 'flurry', 0);
          return;
        }
        e.setVelocity(0, 0);
        e.cAng = ChefHit.turn(e.cAng, ang, 12 * dt / 1000);
        if (e.stateMs <= 0) {
          const F = C.flurry, mul = 1 + (e.anger || 0) * C.anger.dmgPer;
          for (const p of ChefHit.arcPlayers(e, e.cAng, F.arcDeg, F.radius, ctx)) ChefHit.hurt(m, e, p, F.damage, mul);
          e.fFx = { ms: 110, ang: e.cAng, dir: e.thrown % 2 ? 1 : -1 };
          e.thrown++;
          if (e.thrown >= F.count) { m.setState(e, 'recover', F.stopMs); e.attackCdMs = F.cdMs; }
          else e.stateMs = F.everyMs;
        }
        return;
      }
      case 'ktell':
        e.setVelocity(0, 0);
        e.cAng = ChefHit.turn(e.cAng, aim, 8 * dt / 1000);
        if (e.stateMs <= 0) m.setState(e, 'barrage', 0);
        return;
      case 'barrage':                                                   // quick knives, re-aimed every throw
        e.setVelocity(0, 0);
        e.cAng = ChefHit.turn(e.cAng, aim, 10 * dt / 1000);
        if (e.stateMs <= 0) {
          const K = C.knives, spread = (Math.random() * 2 - 1) * K.spreadDeg * Math.PI / 180;
          sc.chefKnife(e, e.cAng + spread, K.speed, K.range, K.damage, 1 + (e.anger || 0) * C.anger.dmgPer);
          e.thrown++;
          if (e.thrown >= K.count) { m.setState(e, 'recover', K.stopMs); e.attackCdMs = K.cdMs; }   // the short stop: melee's opening
          else e.stateMs = K.everyMs;
        }
        return;
      case 'block':                                                     // pan up (chefOnHit blocks the front)
        e.setVelocity(0, 0);
        e.cAng = ChefHit.turn(e.cAng, aim, 5 * dt / 1000);
        if (e.stateMs <= 0) { e.blockCd = C.block.cdMs; m.setState(e, 'move', 0); }
        return;
      case 'clap':
        e.setVelocity(0, 0);
        if (e.stateMs <= 0) { e.clapMs = C.clap.everyMs; sc.chefClap(e); m.setState(e, 'recover', 400); }
        return;
      default:
        e.setVelocity(0, 0);
        if (e.stateMs <= 0) m.setState(e, 'move', 0);
    }
  },

  knifeThrower(m, e, t, dt, ctx) {
    const K = CHEF_RULES.thrower, sc = m.scene, aim = Math.atan2(e.tdy, e.tdx);
    if (e.state === 'move') {
      e.kAng = aim;
      if (ChefHit.inKitchen(sc)) {                                        // hangs around a cooking station, moving on its own
        if (!e.home || Math.random() < dt / 9000) {
          const S = CHEF_RULES.stations[Math.floor(Math.random() * 4)], o = ChefHit.oven(sc, S);
          e.home = { x: o.x + S.side * sc.rooms.T, y: o.y };
        }
        if (!e.roamTo || Math.random() < dt / 1500) e.roamTo = { x: e.home.x + (Math.random() * 2 - 1) * K.roam * 0.5, y: e.home.y + (Math.random() * 2 - 1) * K.roam * 1.4 };
        ChefHit.goTo(m, e, e.roamTo.x, e.roamTo.y, e.spd, ctx.rooms);
      } else ENEMY_AI.keepDistance(m, e, t, dt, ctx);
      if (e.hasLos && e.tdist < K.range && e.attackCdMs <= 0) { e.setVelocity(0, 0); m.setState(e, 'tell', K.tellMs); }
      return;
    }
    e.setVelocity(0, 0);
    if (e.state === 'tell') {
      if (e.stateMs > 120) e.kAng = ChefHit.turn(e.kAng, aim, 8 * dt / 1000);
      if (e.stateMs <= 0) {
        sc.chefKnife(e, e.kAng, K.speed, K.range, K.damage, 1);
        m.setState(e, 'recover', 300); e.attackCdMs = K.cdMs * (0.85 + Math.random() * 0.3);
      }
      return;
    }
    if (e.stateMs <= 0) m.setState(e, 'move', 0);
  },

  butcher(m, e, t, dt, ctx) {
    const B = CHEF_RULES.butcher, sc = m.scene, aim = Math.atan2(e.tdy, e.tdx);
    if (e.hookCd === undefined) e.hookCd = B.firstMs;
    e.hookCd -= dt;
    switch (e.state) {
      case 'move':
        e.hAng = aim;
        ENEMY_AI.keepDistance(m, e, t, dt, ctx);                        // roams, keeping its distance
        if (e.hasLos && e.hookCd <= 0 && e.tdist < B.hookRange) { e.setVelocity(0, 0); m.setState(e, 'hookTell', B.hookTellMs); return; }
        if (e.hasLos && e.tdist < B.swing.range && e.attackCdMs <= 0) { e.setVelocity(0, 0); m.setState(e, 'swingTell', B.swing.tellMs); }
        return;
      case 'hookTell':
        e.setVelocity(0, 0);
        if (e.stateMs > 150) e.hAng = ChefHit.turn(e.hAng, aim, 8 * dt / 1000);
        if (e.stateMs <= 0) {
          sc.chefHooks.push({ x: e.x, y: e.y, vx: Math.cos(e.hAng) * B.hookSpeed, vy: Math.sin(e.hAng) * B.hookSpeed, dist: 0, back: false, owner: e });
          e.hookCd = B.everyMs;
          e.pulled = false;
          m.setState(e, 'hooking', 1600);
        }
        return;
      case 'hooking':                                                   // waits for the hook to come back
        e.setVelocity(0, 0);
        if (!sc.chefHooks.some((h) => h.owner === e) || e.stateMs <= 0) {
          if (e.pulled) m.setState(e, 'chase', B.chaseMs); else m.setState(e, 'move', 0);
        }
        return;
      case 'chase':                                                     // outside the kitchen: comes at you swinging
        m.steer(e, t, e.spd * 1.3, ctx.rooms);
        e.hAng = aim;
        if (e.hasLos && e.tdist < B.swing.range && e.attackCdMs <= 0) { e.setVelocity(0, 0); e.chaseLeft = e.stateMs; m.setState(e, 'swingTell', B.swing.tellMs); return; }
        if (e.stateMs <= 0) { e.pulled = false; m.setState(e, 'move', 0); }
        return;
      case 'swingTell':
        e.setVelocity(0, 0);
        if (e.stateMs > 100) e.hAng = ChefHit.turn(e.hAng, aim, 8 * dt / 1000);
        if (e.stateMs <= 0) {
          ChefHit.arc(m, e, e.hAng, B.swing.arcDeg, B.swing.range, B.swing.damage, ctx);
          e.swingFx = 160; e.attackCdMs = B.swing.cdMs;
          if (e.pulled && e.chaseLeft > 0) m.setState(e, 'chase', e.chaseLeft); else m.setState(e, 'recover', 400);
        }
        return;
      default:
        e.setVelocity(0, 0);
        if (e.stateMs <= 0) m.setState(e, 'move', 0);
    }
  },

  sousChef(m, e, t, dt, ctx) {
    const S = CHEF_RULES.sous, sc = m.scene;
    if (e.state === 'move') {
      if (e.tdist > S.keep || !e.hasLos) m.steer(e, t, e.spd, ctx.rooms); else e.setVelocity(0, 0);
      if (e.hasLos && e.tdist < S.range && e.attackCdMs <= 0) { e.setVelocity(0, 0); m.setState(e, 'tell', S.tellMs); }
      return;
    }
    e.setVelocity(0, 0);
    if (e.state === 'tell' && e.stateMs <= 0) {                         // CLANG: the pans meet
      for (const p of ctx.players) {
        if (!p.alive) continue;
        const dx = p.sprite.x - e.x, dy = p.sprite.y - e.y, d = Math.sqrt(dx * dx + dy * dy);
        if (d <= S.smackR + p.stats.size / 2) {                          // smacked between them
          if (ChefHit.hurt(m, e, p, S.smackDamage)) PlayerStun.stun(p, S.stunMs, sc);
        } else if (d <= S.ring + p.stats.size / 2) {
          if (ChefHit.hurt(m, e, p, S.damage)) { p.chefSlowMs = S.slowMs; if (sc.hud) sc.hud.floatText(p.sprite.x, p.sprite.y - 40, 'Slowed!', '#78909c'); }
        }
      }
      e.clapFx = 320;
      sc.cameras.main.shake(110, 0.005);
      m.setState(e, 'recover', S.recoverMs); e.attackCdMs = S.cdMs;
      return;
    }
    if (e.state !== 'tell' && e.stateMs <= 0) m.setState(e, 'move', 0);
  },

  // a bodyguard: platter up, standing between you and whoever he protects
  waiter(m, e, t, dt, ctx) {
    const W = CHEF_RULES.waiter, aim = Math.atan2(e.tdy, e.tdx), sc = m.scene;
    if (e.faceAng === undefined && !e.noPlatter) { e.faceAng = aim; e.heldMs = 0; }
    if (e.noPlatter) {                                                   // no platter: he just comes at you, open to hits
      if (e.state === 'move' || e.stateMs <= 0) { m.setState(e, 'move', 0); m.steer(e, t, e.spd * W.chaseMul, ctx.rooms); }
      else e.setVelocity(0, 0);
      return;
    }
    e.heldMs = (e.heldMs || 0) + dt;
    if (e.state === 'move') {
      e.faceAng = ChefHit.turn(e.faceAng, aim, 5 * dt / 1000);
      let ward = null, best = Infinity;                                   // whom to protect: the nearest Chef / Knife Thrower (/ Butcher elsewhere)
      const l = m.group.getChildren();
      for (let i = 0; i < l.length; i++) {
        const o = l[i];
        if (!o.active || !o.def || !(o.def.ai === 'royalChef' || o.def.ai === 'knifeThrower' || o.def.ai === 'butcher')) continue;
        const d = (o.x - e.x) ** 2 + (o.y - e.y) ** 2;
        if (d < best) { best = d; ward = o; }
      }
      let gx = t.sprite.x, gy = t.sprite.y;
      if (ward) {
        const dx = t.sprite.x - ward.x, dy = t.sprite.y - ward.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
        gx = ward.x + dx / d * Math.min(W.guardDist, d * 0.5); gy = ward.y + dy / d * Math.min(W.guardDist, d * 0.5);
      }
      ChefHit.goTo(m, e, gx, gy, e.spd, ctx.rooms);
      if (e.heldMs > W.holdMs && e.hasLos && e.tdist < W.throwRange && e.attackCdMs <= 0) {   // only after holding it a long time
        if (Math.random() < W.throwChance) { e.setVelocity(0, 0); m.setState(e, 'tell', W.tellMs); }
        else e.attackCdMs = 1500;
      }
      return;
    }
    e.setVelocity(0, 0);
    if (e.state === 'tell') {
      e.faceAng = ChefHit.turn(e.faceAng, aim, 6 * dt / 1000);
      if (e.stateMs <= 0) {
        sc.chefPlatters.push({ x: e.x + Math.cos(e.faceAng) * 20, y: e.y + Math.sin(e.faceAng) * 20, vx: Math.cos(e.faceAng) * W.speed, vy: Math.sin(e.faceAng) * W.speed, spin: 0, owner: e });
        e.noPlatter = true; e.faceAng = NaN;                             // the platter is gone: no more blocking
        m.setState(e, 'recover', W.recoverMs);
      }
      return;
    }
    if (e.stateMs <= 0) m.setState(e, 'move', 0);
  }
});

/* ---------------- the mixin: the kitchen (ovens, hanging pans), knives, hooks, platters, anger, drawing ---------------- */
const ChefMixin = {
  setupChef() {
    this.chefG = this.add.graphics().setDepth(6);
    this.chefFloorG = this.add.graphics().setDepth(-8.5);
    this.chefKitchenG = this.add.graphics().setDepth(0.5);
    this.chefRoomRef = null;
    this.chefReset();
  },
  chefReset() {
    this.chefOvens = []; this.chefHangPans = []; this.chefKnives = []; this.chefHooks = []; this.chefPlatters = [];
    this.chefOvenMs = CHEF_RULES.oven.firstMs; this.chefLastOven = -1;
  },

  chefKnife(e, ang, speed, range, dmg, mul) {
    this.chefKnives.push({ x: e.x + Math.cos(ang) * 20, y: e.y + Math.sin(ang) * 20, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, ang: ang, left: range, dmg: dmg, mul: mul, owner: e });
  },

  chefClap(e) {
    const C = CHEF_RULES, wave = C.clap.waves[(e.claps = (e.claps || 0) + 1) % C.clap.waves.length];
    this.hud.floatText(e.x, e.y - 56, '*CLAP*', '#ffffff');
    this.hud.addFx(e.x, e.y - 20, 40, 0xffffff, 260);
    const doors = Phaser.Utils.Array.Shuffle(C.entrances.slice()).slice(0, Math.random() < 0.5 ? 1 : 2);   // 1-2 entrances, never all
    let k = 0, room = C.clap.maxCrew - ChefHit.count(this.enemies, (o) => o.def.chefCrew);
    const spawnAt = (id) => {
      const d = doors[k++ % doors.length], p = ChefHit.at(this, d.c, d.r);
      const c = this.enemies.spawn(id, p.x + (Math.random() - 0.5) * 20, p.y + (Math.random() - 0.5) * 20);
      if (c) this.hud.addFx(c.x, c.y, 26, 0xeeeeee, 240);
    };
    for (const [id, n] of wave) for (let i = 0; i < n && room > 0; i++, room--) spawnAt(id);
  },

  // From hitEnemy: the pan block. Front hits do nothing; a melee dash-attack parries it (dazed).
  chefOnHit(e, dmg, owner, source) {
    if (!e.def || e.def.ai !== 'royalChef' || e.state !== 'block' || !owner || !owner.sprite) return dmg;
    if (source === 'dot' || source === 'reflect' || source === 'fire') return dmg;
    const B = CHEF_RULES.block, dx = owner.sprite.x - e.x, dy = owner.sprite.y - e.y;
    let da = Math.atan2(dy, dx) - e.cAng; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
    if (Math.abs(da) > B.arcDeg * Math.PI / 360) return dmg;           // from behind / the side: lands
    const wd = owner.weapon && owner.weapon.def;
    if (wd && wd.class === 'melee' && owner.reflectMs > 0 && source !== 'aoe') {   // PARRIED
      e.blockCd = B.cdMs;
      ChefHit.daze(this.enemies, e, B.parryStunMs);
      this.hud.floatText(e.x, e.y - 50, 'Parried!', '#ffd54f');
      this.hud.addFx(e.x + Math.cos(e.cAng) * 26, e.y + Math.sin(e.cAng) * 26, 34, 0xffd54f, 260);
      this.cameras.main.shake(120, 0.006);
      return dmg;
    }
    this.hud.addFx(e.x + Math.cos(e.cAng) * 26, e.y + Math.sin(e.cAng) * 26, 16, 0xcfd8dc, 140);
    return 0;
  },

  updateChef(dt) {
    const g = this.chefG, fg = this.chefFloorG, kg = this.chefKitchenG, playing = this.mode === 'play', now = this.time.now;
    g.clear(); fg.clear(); kg.clear();
    if (this.chefRoomRef !== this.room) {
      this.chefRoomRef = this.room; this.chefReset();
      this.rooms.extraSolids = null;
      if (this.room && this.room.chefKitchen) { this.chefTables(); for (const x of CHEF_RULES.pans.xs) this.chefHangPans.push({ dx: x, hits: 0, state: 'hang', ms: 0 }); }
    }
    for (const p of this.players) if (p.chefSlowMs > 0) { if (playing) p.chefSlowMs -= dt; p.extraSlow += CHEF_RULES.sous.slowPct; }
    let chef = null;
    const list = this.enemies.group.getChildren();
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      if (!e.active || !e.def) continue;
      const ai = e.def.ai;
      if (ai === 'royalChef') { chef = e; this.drawChef(g, e, dt); }
      else if (ai === 'knifeThrower') this.drawThrower(g, e);
      else if (ai === 'butcher') this.drawButcher(g, e, dt);
      else if (ai === 'sousChef') this.drawSous(g, e, dt);
      else if (ai === 'waiter') this.drawWaiter(g, e);
    }
    const kitchen = this.room && this.room.chefKitchen;
    if (kitchen) this.drawKitchen(fg, kg, chef);
    if (playing) {
      if (kitchen && chef) { this.updateOvens(dt, chef); this.updateAnger(dt, chef); }
      if (kitchen) this.updateHangPans(dt, chef);
      this.updateKnives(dt); this.updateHooks(dt); this.updatePlatters(dt);
    }
    if (kitchen) { this.drawOvens(fg, g, now); this.drawHangPans(g, now); }
    this.drawKnives(g); this.drawHooks(g); this.drawPlatters(g);
  },

  /* ---- the room ---- */
  // The tables: their own static blocks (sized exactly), the nav grid marks the tiles whose centre they cover, and
  // rooms.solidAt also checks the exact rectangles (knives, beams, line of sight).
  chefTables() {
    const R = this.rooms, T = R.T, rects = [];
    for (const S of CHEF_RULES.stations) {
      const t = ChefHit.table(this, S);
      const b = R.blocks.create(t.x + t.w / 2, t.y + t.h / 2, 'block');
      b.setDisplaySize(t.w, t.h).refreshBody(); b.setVisible(false);
      rects.push(t);
      for (let r = 0; r < R.rows; r++) {
        const cy = (r + 0.5) * T;
        if (cy > t.y && cy < t.y + t.h) R.grid[r * R.cols + S.c + 1] = 1;
      }
    }
    R.extraSolids = rects;
    R.flowKey = -1;
  },

  updateOvens(dt, chef) {
    const O = CHEF_RULES.oven;
    this.chefOvenMs -= dt;
    if (this.chefOvenMs <= 0) {                                           // one oven at a time, never the same twice in a row
      this.chefOvenMs = O.everyMs;
      const busy = (i) => this.chefOvens.some((o) => o.i === i && (o.phase !== 'done' || this.time.now < o.readyAt));
      const free = [0, 1, 2, 3].filter((i) => !busy(i) && i !== this.chefLastOven);
      if (free.length) {
        const i = free[Math.floor(Math.random() * free.length)], kind = Math.random() < O.beamChance ? 'beam' : 'ring';
        this.chefOvens = this.chefOvens.filter((o) => o.i !== i);
        this.chefOvens.push({ i: i, kind: kind, phase: 'tell', ms: O[kind].tellMs, readyAt: this.time.now + O.ovenCdMs, hit: {}, owner: chef });
        this.chefLastOven = i;
      }
    }
    for (const o of this.chefOvens) {
      if (o.phase === 'done') continue;
      o.ms -= dt;
      const K = O[o.kind];
      if (o.phase === 'tell' && o.ms <= 0) { o.phase = 'fire'; o.ms = K.ms; o.t = 0; this.cameras.main.shake(90, 0.003); }
      else if (o.phase === 'fire') {
        o.t += dt;
        for (let j = 0; j < this.players.length; j++) {
          const p = this.players[j];
          if (!p.alive || (o.hit[j] || 0) > o.t || !this.ovenHits(o, p)) continue;
          o.hit[j] = o.t + K.hitCdMs;
          if (ChefHit.hurt(this.enemies, o.owner, p, K.damage)) p.applyBurn(K.burnMs, K.burnTick);
        }
        if (o.ms <= 0) o.phase = 'done';
      }
    }
  },
  ovenGeom(o) {
    const S = CHEF_RULES.stations[o.i], T = this.rooms.T, mouth = ChefHit.oven(this, S);
    const x0 = mouth.x + S.side * T / 2;
    let x1 = x0;                                                          // the beam runs along the row to the first block / wall
    while (!this.rooms.solidAt(x1 + S.side * 8, mouth.y) && Math.abs(x1 - x0) < 20 * T) x1 += S.side * 8;
    return { S: S, mouth: mouth, x0: x0, x1: x1, y: mouth.y };
  },
  ovenHits(o, p) {
    const G = this.ovenGeom(o), x = p.sprite.x, y = p.sprite.y, r = p.stats.size / 2;
    if (o.kind === 'beam') {
      const lo = Math.min(G.x0, G.x1), hi = Math.max(G.x0, G.x1);
      return x + r > lo && x - r < hi && Math.abs(y - G.y) < CHEF_RULES.oven.beam.width / 2 + r;
    }
    const dx = x - G.mouth.x, dy = y - G.mouth.y;                          // ring: everything around the station
    return dx * dx + dy * dy < (CHEF_RULES.oven.ring.radius + r) ** 2;
  },

  updateAnger(dt, chef) {
    const A = CHEF_RULES.anger, before = chef.anger || 0;
    const inside = this.players.some((p) => p.alive && ChefHit.inStation(this, p.sprite.x, p.sprite.y));
    chef.anger = Phaser.Math.Clamp(before + (inside ? A.perSec : -A.coolPerSec) * dt / 1000, 0, A.max);
    if (before < A.max / 2 && chef.anger >= A.max / 2) this.hud.floatText(chef.x, chef.y - 60, 'Get out of my kitchen.', '#ff7043');
    if (before < A.max && chef.anger >= A.max) this.hud.floatText(chef.x, chef.y - 60, 'OUT.', '#d50000');
  },

  updateHangPans(dt, chef) {
    const P = CHEF_RULES.pans, T = this.rooms.T, cx = this.rooms.W / 2, y = T * 1.65;   // low enough that shots don't clip the top wall
    const bl = this.playerBullets.group.getChildren();
    for (const q of this.chefHangPans) {
      q.x = cx + q.dx * T; q.y = y;
      if (q.state === 'gone') { q.ms -= dt; if (q.ms <= 0) { q.state = 'hang'; q.hits = 0; } continue; }
      if (q.state === 'fall') {
        q.ms -= dt;
        if (q.ms <= 0) {
          q.state = 'gone'; q.ms = P.respawnMs;
          this.hud.addFx(q.x, q.y + 40, 30, 0x9e9e9e, 220);
          if (chef && chef.active && Math.abs(chef.x - q.x) < P.hitRange && chef.y - q.y < 110) {   // on his head (he's always just below the rack)
            this.hitEnemy(chef, P.damage, 0, 1, 0, 0, q.owner, 'reflect');
            if (chef.active) ChefHit.daze(this.enemies, chef, P.stunMs);
            this.hud.floatText(chef.x, chef.y - 50, 'BONK!', '#ffd54f');
            this.cameras.main.shake(140, 0.007);
          }
        }
        continue;
      }
      for (let i = 0; i < bl.length; i++) {                               // only projectiles reach the ceiling
        const b = bl[i];
        if (!b.active) continue;
        const dx = b.x - q.x, dy = b.y - q.y;
        if (dx * dx + dy * dy > 26 * 26) continue;
        q.owner = b.owner || q.owner || this.players[0];
        this.playerBullets.kill(b);
        q.hits++;
        this.hud.addFx(q.x, q.y, 14, 0xcfd8dc, 120);
        if (q.hits >= P.hitsToDrop) { q.state = 'fall'; q.ms = P.fallMs; break; }
      }
    }
  },

  /* ---- projectiles ---- */
  updateKnives(dt) {
    for (let i = this.chefKnives.length - 1; i >= 0; i--) {
      const k = this.chefKnives[i], step = Math.sqrt(k.vx * k.vx + k.vy * k.vy) * dt / 1000;
      k.x += k.vx * dt / 1000; k.y += k.vy * dt / 1000; k.left -= step;
      if (k.left <= 0 || this.rooms.solidAt(k.x, k.y)) { this.chefKnives.splice(i, 1); continue; }
      for (const p of this.players) {
        if (!p.alive) continue;
        const dx = p.sprite.x - k.x, dy = p.sprite.y - k.y, r = 8 + p.stats.size / 2;
        if (dx * dx + dy * dy > r * r) continue;
        ChefHit.hurt(this.enemies, k.owner, p, k.dmg, k.mul);
        this.chefKnives.splice(i, 1);
        break;
      }
    }
  },

  updateHooks(dt) {
    const B = CHEF_RULES.butcher;
    for (let i = this.chefHooks.length - 1; i >= 0; i--) {
      const h = this.chefHooks[i], e = h.owner;
      if (!e || !e.active) { this.chefHooks.splice(i, 1); continue; }
      if (h.back) {
        const dx = e.x - h.x, dy = e.y - h.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
        if (d < 24) { this.chefHooks.splice(i, 1); continue; }
        h.x += dx / d * B.hookSpeed * dt / 1000; h.y += dy / d * B.hookSpeed * dt / 1000;
        continue;
      }
      h.x += h.vx * dt / 1000; h.y += h.vy * dt / 1000; h.dist += B.hookSpeed * dt / 1000;
      if (h.dist > B.hookRange || this.rooms.solidAt(h.x, h.y)) { h.back = true; continue; }
      for (const p of this.players) {
        if (!p.alive) continue;
        const dx = p.sprite.x - h.x, dy = p.sprite.y - h.y, r = 12 + p.stats.size / 2;
        if (dx * dx + dy * dy > r * r) continue;
        if (!ChefHit.hurt(this.enemies, e, p, B.hookDamage)) { h.back = true; break; }   // dodged / parried: it comes back empty
        // HOOKED: yanked to the Butcher
        const tx = e.x - p.sprite.x, ty = e.y - p.sprite.y, d = Math.sqrt(tx * tx + ty * ty) || 1;
        p.shoveX = tx / d; p.shoveY = ty / d; p.shoveSpeed = B.pullSpeed; p.shoveWall = 0;
        p.shoveMs = Math.max(0, (d - 40) / B.pullSpeed * 1000);
        e.pulled = true;
        this.hud.floatText(p.sprite.x, p.sprite.y - 40, 'Hooked!', '#c62828');
        this.cameras.main.shake(100, 0.005);
        this.chefHooks.splice(i, 1);
        break;
      }
    }
  },

  updatePlatters(dt) {
    const W = CHEF_RULES.waiter;
    for (let i = this.chefPlatters.length - 1; i >= 0; i--) {
      const s = this.chefPlatters[i];
      s.x += s.vx * dt / 1000; s.y += s.vy * dt / 1000; s.spin += dt * 0.03;
      if (this.rooms.solidAt(s.x, s.y)) { this.hud.addFx(s.x, s.y, 20, 0xcfd8dc, 160); this.chefPlatters.splice(i, 1); continue; }
      for (const p of this.players) {
        if (!p.alive) continue;
        const dx = p.sprite.x - s.x, dy = p.sprite.y - s.y, r = 18 + p.stats.size / 2;
        if (dx * dx + dy * dy > r * r) continue;
        ChefHit.hurt(this.enemies, s.owner, p, W.damage);
        this.chefPlatters.splice(i, 1);
        break;
      }
    }
  },

  /* ---- drawing ---- */
  drawKitchen(fg, kg, chef) {
    const T = this.rooms.T, A = CHEF_RULES.chefArea;
    // the raised station: lighter tiles with a dark lip
    const pts = [{ x: (A.x0 + 1) * T, y: T }, { x: (A.x1 + 2) * T, y: T }, { x: (A.x1 + 2) * T, y: (A.rows + 1) * T },
                 { x: (A.inner.x1 + 2) * T, y: (A.rows + 1) * T }, { x: (A.inner.x1 + 2) * T - 20, y: (A.inner.row + 2) * T },
                 { x: (A.inner.x0 + 1) * T + 20, y: (A.inner.row + 2) * T }, { x: (A.inner.x0 + 1) * T, y: (A.rows + 1) * T }, { x: (A.x0 + 1) * T, y: (A.rows + 1) * T }];
    fg.fillStyle(0xd7ccc8, 0.75); fg.fillPoints(pts, true);
    fg.lineStyle(6, 0x5d4037, 0.9); fg.strokePoints(pts, true);
    fg.lineStyle(1, 0x8d6e63, 0.4);
    for (let x = (A.x0 + 1) * T + 32; x < (A.x1 + 2) * T; x += 32) fg.lineBetween(x, T, x, (A.rows + 1) * T);
    if (chef && chef.anger > 0) { fg.fillStyle(0xff1744, 0.04 * chef.anger); fg.fillPoints(pts, true); }   // the station glows with his anger
    for (const S of CHEF_RULES.stations) {                                // steel counters, chopping boards, an oven facing in
      const t = ChefHit.table(this, S), o = ChefHit.oven(this, S);
      kg.fillStyle(0x90a4ae, 1); kg.fillRect(t.x, t.y, t.w, t.h);
      kg.lineStyle(3, 0x37474f, 1); kg.strokeRect(t.x, t.y, t.w, t.h);
      kg.fillStyle(0xcfd8dc, 1); kg.fillRect(t.x + 6, t.y + 6, t.w - 12, T * 0.6); kg.fillRect(t.x + 6, t.y + t.h - 6 - T * 0.6, t.w - 12, T * 0.6);
      const mx = S.side > 0 ? t.x + t.w - 20 : t.x + 2;
      kg.fillStyle(0x3e2723, 1); kg.fillRoundedRect(mx, o.y - T / 2 + 8, 18, T - 16, 4);
    }
  },

  drawOvens(fg, g, now) {
    const O = CHEF_RULES.oven, T = this.rooms.T;
    for (const S of CHEF_RULES.stations) {                                // idle glow in each oven mouth
      const m = ChefHit.oven(this, S), x = S.side > 0 ? m.x + T / 2 - 20 : m.x - T / 2 + 6;
      g.fillStyle(0xff8f00, 0.35 + 0.15 * Math.sin(now / 200 + S.r)); g.fillRect(x, m.y - T / 2 + 14, 14, T - 28);
    }
    for (const o of this.chefOvens) {
      if (o.phase === 'done') continue;
      const G = this.ovenGeom(o), K = O[o.kind];
      const k = o.phase === 'tell' ? 1 - Math.max(0, o.ms) / K.tellMs : 1;
      if (o.kind === 'beam') {
        const lo = Math.min(G.x0, G.x1), w = Math.abs(G.x1 - G.x0), h = O.beam.width;
        if (o.phase === 'tell') {
          fg.fillStyle(0xff3d00, 0.08 + 0.25 * k); fg.fillRect(lo, G.y - h / 2, w, h);
          fg.lineStyle(2, 0xff3d00, 0.3 + 0.5 * k); fg.strokeRect(lo, G.y - h / 2, w, h);
        } else {
          g.fillStyle(0xff6d00, 0.75); g.fillRect(lo, G.y - h / 2, w, h);
          g.fillStyle(0xffd180, 0.9); g.fillRect(lo, G.y - h / 5 + 3 * Math.sin(now / 40), w, h * 0.4);
        }
      } else {
        const r = O.ring.radius;
        if (o.phase === 'tell') {
          fg.fillStyle(0xff3d00, 0.06 + 0.2 * k); fg.fillCircle(G.mouth.x, G.mouth.y, r);
          fg.lineStyle(3, 0xff3d00, 0.3 + 0.5 * k); fg.strokeCircle(G.mouth.x, G.mouth.y, r);
        } else {
          fg.fillStyle(0xff3d00, 0.3); fg.fillCircle(G.mouth.x, G.mouth.y, r);
          for (let j = 0; j < 14; j++) {                                    // flames all around the station
            const a = j * 0.449 + now / 600, rr = r * (0.45 + 0.5 * ((j * 7) % 10) / 10);
            const x = G.mouth.x + Math.cos(a) * rr, y = G.mouth.y + Math.sin(a) * rr, h = 12 + 6 * Math.sin(now / 80 + j);
            g.fillStyle(j % 2 ? 0xff6d00 : 0xffd180, 0.85); g.fillTriangle(x - 6, y + 4, x + 6, y + 4, x, y - h);
          }
        }
      }
    }
  },

  drawPan(g, x, y, ang, s) {
    g.lineStyle(5 * s, 0x5d4037, 1); g.lineBetween(x + Math.cos(ang) * 14 * s, y + Math.sin(ang) * 14 * s, x + Math.cos(ang) * 30 * s, y + Math.sin(ang) * 30 * s);
    g.fillStyle(0x37474f, 1); g.fillCircle(x, y, 15 * s);
    g.fillStyle(0x546e7a, 1); g.fillCircle(x, y, 11 * s);
    g.lineStyle(2, 0x212121, 1); g.strokeCircle(x, y, 15 * s);
  },

  drawHangPans(g, now) {
    const P = CHEF_RULES.pans, T = this.rooms.T;
    g.lineStyle(3, 0x5d4037, 1); g.lineBetween(this.rooms.W / 2 - 2 * T, T * 1.05, this.rooms.W / 2 + 2 * T, T * 1.05);   // the rack
    for (const q of this.chefHangPans) {
      if (q.state === 'gone' || q.x === undefined) continue;
      const fall = q.state === 'fall' ? 1 - Math.max(0, q.ms) / P.fallMs : 0, sway = Math.sin(now / 400 + q.dx) * 0.15;
      const y = q.y + fall * 40;
      if (!fall) { g.lineStyle(2, 0x5d4037, 1); g.lineBetween(q.x, T * 1.05, q.x, y - 14); }
      this.drawPan(g, q.x, y, -Math.PI / 2 + sway + fall * 3, 0.85);
      for (let i = 0; i < P.hitsToDrop; i++) { g.fillStyle(i < q.hits ? 0xffd54f : 0x455a64, 1); g.fillCircle(q.x - 8 + i * 8, y + 20, 2.5); }
    }
  },

  drawKnives(g) {
    for (const k of this.chefKnives) {
      const cx = Math.cos(k.ang), cy = Math.sin(k.ang);
      g.lineStyle(4, 0xcfd8dc, 1); g.lineBetween(k.x - cx * 4, k.y - cy * 4, k.x + cx * 10, k.y + cy * 10);
      g.lineStyle(3, 0x3e2723, 1); g.lineBetween(k.x - cx * 12, k.y - cy * 12, k.x - cx * 4, k.y - cy * 4);
    }
  },

  drawHooks(g) {
    for (const h of this.chefHooks) {
      const e = h.owner;
      if (!e || !e.active) continue;
      g.lineStyle(2, 0x795548, 1); g.lineBetween(e.x, e.y, h.x, h.y);                                    // chain
      g.lineStyle(4, 0x90a4ae, 1); g.beginPath(); g.arc(h.x, h.y, 9, 0.3, Math.PI + 1.2, false); g.strokePath();   // the hook
    }
  },

  drawPlatters(g) {
    for (const s of this.chefPlatters) {
      g.fillStyle(0xeceff1, 1); g.fillEllipse(s.x, s.y, 30, 30 * Math.abs(Math.cos(s.spin)) + 6);
      g.lineStyle(2, 0x90a4ae, 1); g.strokeEllipse(s.x, s.y, 30, 30 * Math.abs(Math.cos(s.spin)) + 6);
    }
  },

  drawChef(g, e, dt) {
    const C = CHEF_RULES, st = e.state, a = e.cAng === undefined ? 0 : e.cAng;
    if (st === 'ktell') {                                                 // knives fanned in his hand + where they'll go
      const k = 1 - Math.max(0, e.stateMs) / C.knives.tellMs;
      for (let i = -2; i <= 2; i++) {
        const b = a + i * 0.18, x = e.x + Math.cos(b) * 26, y = e.y + Math.sin(b) * 26;
        g.lineStyle(3, 0xcfd8dc, 0.5 + 0.5 * k); g.lineBetween(x, y, x + Math.cos(b) * 12, y + Math.sin(b) * 12);
      }
      g.lineStyle(2, 0xff1744, 0.2 + 0.4 * k); g.lineBetween(e.x, e.y, e.x + Math.cos(a) * C.knives.range, e.y + Math.sin(a) * C.knives.range);
    }
    if (st === 'ftell') {                                                 // two knives raised, red arc
      const k = 1 - Math.max(0, e.stateMs) / C.flurry.tellMs, half = C.flurry.arcDeg * Math.PI / 360;
      g.fillStyle(0xff1744, 0.15 + 0.3 * k); g.slice(e.x, e.y, C.flurry.radius, a - half, a + half, false); g.fillPath();
    }
    if (st === 'flurry') { const half = C.flurry.arcDeg * Math.PI / 360; g.fillStyle(0xff1744, 0.18); g.slice(e.x, e.y, C.flurry.radius, a - half, a + half, false); g.fillPath(); }
    if (e.fFx && e.fFx.ms > 0) {
      e.fFx.ms -= dt; const half = C.flurry.arcDeg * Math.PI / 360;
      g.lineStyle(5, 0xffffff, 0.8 * e.fFx.ms / 110); g.beginPath(); g.arc(e.x, e.y, C.flurry.radius - 10, e.fFx.ang - half, e.fFx.ang + half, false); g.strokePath();
    }
    if (st === 'block') this.drawPan(g, e.x + Math.cos(a) * 28, e.y + Math.sin(a) * 28, a + Math.PI, 1.5);
    if (st === 'recover') { g.lineStyle(2, 0xffd54f, 0.6); g.strokeCircle(e.x, e.y, 30); }              // open for a moment
    if (e.stunnedMs > 0) for (let k = 0; k < 4; k++) { const an = this.time.now / 150 + k * 1.57; g.fillStyle(0xffd54f, 1); g.fillCircle(e.x + Math.cos(an) * 24, e.y - 44 + Math.sin(an) * 6, 4); }
    if (st === 'clap') { g.lineStyle(3, 0xffffff, 0.8); g.strokeCircle(e.x, e.y - 20, 20 + 20 * (1 - Math.max(0, e.stateMs) / C.clap.tellMs)); }
    const an = (e.anger || 0) / C.anger.max;                              // anger meter + steam
    if (an > 0.02) {
      g.fillStyle(0x263238, 0.8); g.fillRect(e.x - 24, e.y + 30, 48, 5);
      g.fillStyle(an >= 1 ? 0xd50000 : 0xff7043, 1); g.fillRect(e.x - 24, e.y + 30, 48 * an, 5);
      if (an > 0.5) { g.fillStyle(0xffffff, 0.5); const t = this.time.now / 300; g.fillCircle(e.x - 10, e.y - 34 - (t % 1) * 12, 3); g.fillCircle(e.x + 10, e.y - 34 - ((t + 0.5) % 1) * 12, 3); }
      e.setTint(Phaser.Display.Color.GetColor(255, Math.round(255 - 90 * an), Math.round(255 - 90 * an)));
    } else e.clearTint();
  },

  drawThrower(g, e) {
    const a = e.kAng === undefined ? 0 : e.kAng;
    if (e.state === 'tell') { const k = 1 - Math.max(0, e.stateMs) / CHEF_RULES.thrower.tellMs; g.lineStyle(2, 0xff9100, 0.2 + 0.5 * k); g.lineBetween(e.x, e.y, e.x + Math.cos(a) * 220, e.y + Math.sin(a) * 220); }
    const x = e.x + Math.cos(a + 0.7) * 16, y = e.y + Math.sin(a + 0.7) * 16;
    g.lineStyle(3, 0xcfd8dc, 1); g.lineBetween(x, y, x + Math.cos(a) * 12, y + Math.sin(a) * 12);
  },

  drawButcher(g, e, dt) {
    const B = CHEF_RULES.butcher, a = e.hAng === undefined ? 0 : e.hAng;
    if (e.state === 'hookTell') {                                         // swinging the hook + aim line
      const k = 1 - Math.max(0, e.stateMs) / B.hookTellMs, s = this.time.now / 60;
      g.lineStyle(2, 0x795548, 1); g.lineBetween(e.x, e.y, e.x + Math.cos(s) * 26, e.y + Math.sin(s) * 26);
      g.lineStyle(4, 0x90a4ae, 1); g.strokeCircle(e.x + Math.cos(s) * 26, e.y + Math.sin(s) * 26, 6);
      g.lineStyle(2, 0xd50000, 0.2 + 0.5 * k); g.lineBetween(e.x, e.y, e.x + Math.cos(a) * B.hookRange, e.y + Math.sin(a) * B.hookRange);
      return;
    }
    if (e.state === 'swingTell') { const k = 1 - Math.max(0, e.stateMs) / B.swing.tellMs, half = B.swing.arcDeg * Math.PI / 360; g.fillStyle(0xff1744, 0.12 + 0.3 * k); g.slice(e.x, e.y, B.swing.range, a - half, a + half, false); g.fillPath(); }
    if (e.swingFx > 0) { e.swingFx -= dt; const half = B.swing.arcDeg * Math.PI / 360; g.lineStyle(5, 0xffffff, 0.6 * e.swingFx / 160); g.beginPath(); g.arc(e.x, e.y, B.swing.range - 8, a - half, a + half, false); g.strokePath(); }
    if (this.chefHooks.some((h) => h.owner === e)) return;               // the hook is out
    const x = e.x + Math.cos(a + 0.6) * 20, y = e.y + Math.sin(a + 0.6) * 20;
    g.lineStyle(2, 0x795548, 1); g.lineBetween(e.x + Math.cos(a + 0.6) * 10, e.y + Math.sin(a + 0.6) * 10, x, y);
    g.lineStyle(4, 0x90a4ae, 1); g.beginPath(); g.arc(x, y + 6, 7, 0.3, Math.PI + 1.2, false); g.strokePath();
  },

  drawSous(g, e, dt) {
    const S = CHEF_RULES.sous;
    let gap = 26;
    if (e.state === 'tell') {
      const k = 1 - Math.max(0, e.stateMs) / S.tellMs;
      gap = 26 + 18 * k;                                                  // pans pulled apart...
      g.lineStyle(2, 0x78909c, 0.25 + 0.4 * k); g.strokeCircle(e.x, e.y, S.ring);
      g.fillStyle(0xd50000, 0.12 + 0.25 * k); g.fillCircle(e.x, e.y, S.smackR);
    }
    if (e.clapFx > 0) {
      e.clapFx -= dt; const k = 1 - e.clapFx / 320;
      g.lineStyle(5, 0xb0bec5, 0.8 * (1 - k)); g.strokeCircle(e.x, e.y, S.smackR + (S.ring - S.smackR) * k);
      gap = 12;                                                           // ...and CLANG
    }
    this.drawPan(g, e.x - gap, e.y + 4, Math.PI, 0.9);
    this.drawPan(g, e.x + gap, e.y + 4, 0, 0.9);
  },

  drawWaiter(g, e) {
    if (e.noPlatter || isNaN(e.faceAng) || e.faceAng === undefined) return;
    const a = e.faceAng, x = e.x + Math.cos(a) * 20, y = e.y + Math.sin(a) * 20;
    g.fillStyle(0xeceff1, 1); g.fillEllipse(x, y, 34, 34);
    g.lineStyle(2, 0x90a4ae, 1); g.strokeEllipse(x, y, 34, 34);
    g.fillStyle(0xffffff, 0.6); g.fillEllipse(x - 5, y - 5, 12, 8);
    if (e.state === 'tell') { g.lineStyle(2, 0xff9100, 0.8); g.lineBetween(x, y, x + Math.cos(a) * 220, y + Math.sin(a) * 220); }
  }
};

// textures (+ reset the per-enemy fields when a pooled sprite is reused) + exact table rectangles in solidAt
(function () {
  const solidAt = RoomManager.prototype.solidAt;
  RoomManager.prototype.solidAt = function (x, y) {
    if (solidAt.call(this, x, y)) return true;
    const X = this.extraSolids;
    if (X) for (let i = 0; i < X.length; i++) { const r = X[i]; if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return true; }
    return false;
  };
  const spawn = EnemyManager.prototype.spawn;
  EnemyManager.prototype.spawn = function (typeId, x, y) {
    const e = spawn.call(this, typeId, x, y);
    if (e) {
      e.chefInit = false; e.noPlatter = false; e.clapFx = 0; e.anger = 0; e.home = null; e.roamTo = null; e.post = null;
      e.hookCd = undefined; e.pulled = false; e.swingFx = 0; e.heldMs = 0; e.fFx = null;
      if (e.def && e.def.ai === 'waiter') e.faceAng = undefined;
      if (e.def && e.def.ai === 'royalChef') e.clearTint();
    }
    return e;
  };
  const foe = FoeTextures.make;
  FoeTextures.make = function (scene, id, def) {
    const W = (k, w, h, fn) => { TextureFactory.withGraphics(scene, k, w, h, fn); return true; };
    if (id === 'royalChef') return W('enemy_royalChef', 56, 68, (g) => {
      // a stern head chef: close-cropped grey hair, plain white jacket, charcoal apron (no tall hat)
      g.fillStyle(0xfafafa, 1); g.fillRoundedRect(8, 26, 40, 40, 8);
      g.fillStyle(0x37474f, 1); g.fillRoundedRect(14, 40, 28, 26, 4);
      g.lineStyle(2, 0x263238, 1); g.lineBetween(18, 40, 14, 28); g.lineBetween(38, 40, 42, 28);
      g.fillStyle(0x9e9e9e, 1); for (const y of [30, 35]) g.fillCircle(28, y, 1.4);
      g.fillStyle(0xe0b48c, 1); g.fillCircle(28, 16, 11);
      g.fillStyle(0x9e9e9e, 1); g.fillRoundedRect(17, 3, 22, 8, { tl: 8, tr: 8, bl: 2, br: 2 });
      g.lineStyle(2, 0x3e2723, 1); g.lineBetween(21, 13, 26, 14); g.lineBetween(30, 14, 35, 13);
      g.fillStyle(0x212121, 1); g.fillCircle(24, 16, 1.5); g.fillCircle(32, 16, 1.5);
      g.lineStyle(1.5, 0x5d4037, 1); g.lineBetween(25, 22, 31, 22);
      g.lineStyle(2, 0x9e9e9e, 1); g.strokeRoundedRect(8, 26, 40, 40, 8);
    });
    if (id === 'knifeThrower') return W('enemy_knifeThrower', 32, 36, (g) => {
      g.fillStyle(0xf5f5f5, 1); g.fillRoundedRect(6, 14, 20, 18, 5);
      g.fillStyle(0x37474f, 1); g.fillRect(8, 24, 16, 8);
      g.fillStyle(0xe0b48c, 1); g.fillCircle(16, 10, 7);
      g.fillStyle(0x212121, 1); g.fillRect(10, 2, 12, 4);
      g.fillCircle(13, 10, 1.3); g.fillCircle(19, 10, 1.3);
      g.lineStyle(1.5, 0x9e9e9e, 1); g.strokeRoundedRect(6, 14, 20, 18, 5);
    });
    if (id === 'butcher') return W('enemy_butcher', 44, 48, (g) => {
      g.fillStyle(0xd7ccc8, 1); g.fillRoundedRect(6, 18, 32, 28, 9);
      g.fillStyle(0xfafafa, 1); g.fillRoundedRect(11, 24, 22, 22, 4);
      g.fillStyle(0xb71c1c, 0.8); g.fillCircle(17, 34, 3); g.fillCircle(26, 40, 2.5); g.fillCircle(24, 30, 1.8);
      g.fillStyle(0xe0b48c, 1); g.fillCircle(22, 12, 11);
      g.fillStyle(0x4e342e, 1); g.fillRect(13, 2, 18, 5);
      g.fillStyle(0x212121, 1); g.fillCircle(18, 12, 1.6); g.fillCircle(26, 12, 1.6); g.fillRect(17, 17, 10, 2);
      g.lineStyle(2, 0x6d4c41, 1); g.strokeRoundedRect(6, 18, 32, 28, 9);
    });
    if (id === 'sousChef') return W('enemy_sousChef', 40, 44, (g) => {
      g.fillStyle(0xf5f5f5, 1); g.fillRoundedRect(6, 18, 28, 24, 7);
      g.fillStyle(0x1565c0, 1); g.fillRect(6, 30, 28, 4);
      g.fillStyle(0xe0b48c, 1); g.fillCircle(20, 13, 9);
      g.fillStyle(0xffffff, 1); g.fillRoundedRect(12, 0, 16, 8, 4);
      g.fillStyle(0x212121, 1); g.fillCircle(16, 13, 1.5); g.fillCircle(24, 13, 1.5); g.fillRect(15, 17, 10, 2);
      g.lineStyle(2, 0x9e9e9e, 1); g.strokeRoundedRect(6, 18, 28, 24, 7);
    });
    if (id === 'waiter') return W('enemy_waiter', 32, 38, (g) => {
      g.fillStyle(0x212121, 1); g.fillRoundedRect(6, 14, 20, 22, 5);
      g.fillStyle(0xffffff, 1); g.fillTriangle(12, 14, 20, 14, 16, 28);
      g.fillStyle(0x212121, 1); g.fillTriangle(12, 15, 16, 17, 12, 19); g.fillTriangle(20, 15, 16, 17, 20, 19);
      g.fillStyle(0xe0b48c, 1); g.fillCircle(16, 9, 7);
      g.fillStyle(0x3e2723, 1); g.fillRect(9, 2, 14, 4);
      g.fillStyle(0x212121, 1); g.fillCircle(13, 9, 1.3); g.fillCircle(19, 9, 1.3);
    });
    return foe.call(this, scene, id, def);
  };
})();
