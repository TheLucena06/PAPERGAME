/* pedestals.js  (v3.12, run revamp part 2) – boss loot on pedestals (owner's pick, Dec 2026).
   - When a boss dies, 2 of its own items rise on pedestals in its room. Each player takes ONE for free
     (walk onto it); once everyone has taken one, the others sink away.
   - SKILL PAYS: a no-hit kill (no player was hit while the boss was alive) adds a 3rd pedestal.
     Bosses with only 2 items of their own: the 3rd is an item of the newest unlocked tier instead.
   - Walking near a pedestal shows the item's description; it can be taken 0.9 s after it rose,
     and not while you were standing on its spot when it rose (step off first).
   - The boss loot shop is gone (exits.js leaves straight for the free buff now).
   Hooks: exitsRoom -> pedestalsBossStart(room); exitsBossDefeated -> pedestalsBossDefeated(room);
   enterRoom -> pedestalsRoom(room) (via exitsRoom); view: updatePedestals(dt).
   "Hit" = Player.takeHit gave 'hit' or 'block', or a dotHit (leeches, curses) landed. */

const PEDESTAL_RULES = {
  picks: 2,               // pedestals after any kill
  noHitBonus: 1,          // + this many after a no-hit kill
  spacing: 170,           // px between pedestals
  riseMs: 900,            // can't be taken while it rises
  takeRadius: 30,
  infoRadius: 115         // the description shows this close
};

(function () {
  const th = Player.prototype.takeHit;
  Player.prototype.takeHit = function () {
    const r = th.apply(this, arguments);
    if (r === 'hit' || r === 'block') this.hitsTaken = (this.hitsTaken || 0) + 1;
    return r;
  };
  const dh = Player.prototype.dotHit;
  Player.prototype.dotHit = function () {
    const before = this.hp;
    dh.apply(this, arguments);
    if (this.hp < before) this.hitsTaken = (this.hitsTaken || 0) + 1;
  };
})();

const PedestalMixin = {
  setupPedestals() {
    this.pedG = this.add.graphics().setDepth(4);
    this.pedTexts = [];
    this.pedInfo = this.add.text(0, 0, '', { fontFamily: 'Arial, sans-serif', fontSize: '13px', color: '#3e2723',
      backgroundColor: '#fdf6e3', padding: { x: 8, y: 6 }, lineSpacing: 2, wordWrap: { width: 260 } })
      .setOrigin(0.5, 1).setDepth(104).setVisible(false);
  },

  pedestalsBossStart(room) {
    for (let i = 0; i < this.players.length; i++) this.players[i].hitsTaken = 0;
    room.pedestals = null;
  },

  // The boss is dead: its loot rises.
  pedestalsBossDefeated(room) {
    let hit = false;
    for (let i = 0; i < this.players.length; i++) if (this.players[i].hitsTaken) hit = true;
    const loot = ShopLogic.bossLoot(this.currentBossId);
    for (let i = loot.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = loot[i]; loot[i] = loot[j]; loot[j] = t; }
    const want = PEDESTAL_RULES.picks + (hit ? 0 : PEDESTAL_RULES.noHitBonus);
    const items = loot.slice(0, want).map((o) => ({ cat: o.cat, id: o.id }));
    if (items.length && items.length < want) {                // a no-hit bonus for a boss with only 2 items of its own
      const cats = ['weapon', 'armor', 'skill'], cat = cats[Math.floor(Math.random() * cats.length)];
      const tb = Catalog.table(cat), newest = {};
      for (const id in tb) if ((tb[id].postBoss || 0) === Math.min(this.bossesBeaten, ShopLogic.maxTier())) newest[id] = tb[id];
      const got = ShopLogic.pickRandom(Object.keys(newest).length ? newest : tb, 1, this.level, this.bossesBeaten);
      if (got.length) items.push({ cat: cat, id: got[0], bonus: true });
    }
    if (!items.length) return;
    const W = this.rooms.W, H = this.rooms.H, n = items.length;
    room.pedestals = items.map((it, i) => ({ cat: it.cat, id: it.id, bonus: !!it.bonus,
      x: W / 2 + (i - (n - 1) / 2) * PEDESTAL_RULES.spacing, y: H / 2 + 20, ms: 0, state: 'up', blocked: [] }));
    room.pedPicked = [];
    // nobody takes an item by just standing there when it rises
    for (let k = 0; k < room.pedestals.length; k++) {
      const pd = room.pedestals[k];
      for (let i = 0; i < this.players.length; i++) {
        const p = this.players[i], dx = p.sprite.x - pd.x, dy = p.sprite.y - pd.y;
        if (dx * dx + dy * dy < 60 * 60) pd.blocked.push(i);
      }
    }
    if (!hit && n > PEDESTAL_RULES.picks) {
      this.time.delayedCall(1300, () => { if (!this.gameOver) this.hud.showBanner('No hit! A third pedestal'); });
    }
    this.hud.floatText(W / 2, H / 2 - 60, this.players.length > 1 ? 'Boss loot: one each, free' : 'Boss loot: take one', '#6a1b9a');
    this.pedestalsRoom(room);
  },

  // Entering a room (again): its pedestals' names.
  pedestalsRoom(room) {
    for (let i = 0; i < this.pedTexts.length; i++) this.pedTexts[i].destroy();
    this.pedTexts.length = 0;
    this.pedG.clear();
    this.pedInfo.setVisible(false);
    const list = room && room.pedestals;
    if (!list) return;
    for (let i = 0; i < list.length; i++) {
      const pd = list[i];
      if (pd.state === 'gone') continue;
      const def = Catalog.get(pd.cat, pd.id);
      const t = this.add.text(pd.x, pd.y - 74, def.name, { fontFamily: 'Arial, sans-serif', fontSize: '14px',
        color: pd.bonus ? '#8d6e00' : '#4a148c', fontStyle: Catalog.nameStyle(def), stroke: '#fdf6e3', strokeThickness: 4 })
        .setOrigin(0.5).setDepth(83);
      pd.text = t;
      this.pedTexts.push(t);
    }
  },

  updatePedestals(dt) {
    const room = this.room, list = room && room.pedestals;
    const g = this.pedG;
    if (!list) { if (this.pedInfo.visible) this.pedInfo.setVisible(false); return; }
    g.clear();
    let info = null, infoPd = null;
    for (let i = 0; i < list.length; i++) {
      const pd = list[i];
      if (pd.state === 'gone') continue;
      pd.ms += dt;
      const def = Catalog.get(pd.cat, pd.id);
      if (pd.state === 'sink') {
        const k = Math.max(0, 1 - pd.ms / 500);
        this.drawPedestal(g, pd, def, k, 0);
        if (pd.text) pd.text.setAlpha(k);
        if (k <= 0) { pd.state = 'gone'; if (pd.text) pd.text.setVisible(false); }
        continue;
      }
      const rise = Math.min(1, pd.ms / PEDESTAL_RULES.riseMs);
      this.drawPedestal(g, pd, def, rise, Math.sin(pd.ms / 260) * 4);
      if (pd.text) pd.text.setAlpha(rise);
      if (this.mode !== 'play') continue;
      for (let k = 0; k < this.players.length; k++) {
        const p = this.players[k];
        if (!p.alive) continue;
        const dx = p.sprite.x - pd.x, dy = p.sprite.y - pd.y, d2 = dx * dx + dy * dy;
        const bi = pd.blocked.indexOf(k);
        if (bi !== -1) { if (d2 > 70 * 70) pd.blocked.splice(bi, 1); continue; }
        if (room.pedPicked[k]) continue;
        if (d2 < PEDESTAL_RULES.infoRadius * PEDESTAL_RULES.infoRadius) { info = def; infoPd = pd; }
        if (rise >= 1 && d2 < PEDESTAL_RULES.takeRadius * PEDESTAL_RULES.takeRadius) { this.takePedestal(room, pd, k); return; }
      }
    }
    if (info) {
      const txt = info.name + '\n' + (info.class ? Catalog.classLine(info) : 'Item') + '\n\n' + info.desc.replace(/\n/g, ' ');
      if (this.pedInfo.text !== txt) this.pedInfo.setText(txt);
      this.pedInfo.setPosition(Phaser.Math.Clamp(infoPd.x, 140, this.rooms.W - 140), infoPd.y - 92).setVisible(true);
    } else if (this.pedInfo.visible) this.pedInfo.setVisible(false);
  },

  // A stone pedestal with the item's card floating over it. k: 0..1 risen, bob: px.
  drawPedestal(g, pd, def, k, bob) {
    const x = pd.x, y = pd.y;
    g.fillStyle(0x000000, 0.18 * k); g.fillEllipse(x, y + 20, 70, 20);
    g.fillStyle(0x8d8478, k); g.fillRect(x - 26, y - 6 + (1 - k) * 20, 52, 26 * k);
    g.fillStyle(0xb0a798, k); g.fillRect(x - 31, y - 14 + (1 - k) * 20, 62, 12);
    g.lineStyle(2, 0x5d5448, k); g.strokeRect(x - 31, y - 14 + (1 - k) * 20, 62, 12); g.strokeRect(x - 26, y - 2 + (1 - k) * 20, 52, 22 * k);
    if (k < 0.3) return;
    const cy = y - 40 + bob + (1 - k) * 30, col = def.class ? Phaser.Display.Color.HexStringToColor(CLASS_COLORS[def.class]).color : 0x8d6e63;
    g.fillStyle(pd.bonus ? 0xffd54f : 0xce93d8, 0.35 * k); g.fillCircle(x, cy, 30);
    g.fillStyle(0xffffff, k); g.fillRect(x - 17, cy - 22, 34, 44);
    g.fillStyle(col, k); g.fillRect(x - 17, cy - 22, 34, 8);
    g.lineStyle(2, pd.bonus ? 0xc9a227 : BOSS_LOOT_COLOR, k); g.strokeRect(x - 17, cy - 22, 34, 44);
    // category mark: a blade, a shirt, a star, a bottle
    g.lineStyle(3, 0x37474f, k);
    if (pd.cat === 'weapon') { g.lineBetween(x - 8, cy + 14, x + 8, cy - 8); g.lineBetween(x - 9, cy + 6, x - 1, cy + 14); }
    else if (pd.cat === 'armor') { g.strokeRect(x - 8, cy - 6, 16, 18); g.lineBetween(x - 13, cy - 6, x + 13, cy - 6); }
    else if (pd.cat === 'skill') { g.strokeCircle(x, cy + 3, 9); g.lineBetween(x, cy - 6, x, cy + 12); g.lineBetween(x - 9, cy + 3, x + 9, cy + 3); }
    else { g.strokeRect(x - 6, cy - 4, 12, 16); g.lineBetween(x - 3, cy - 8, x + 3, cy - 8); }
  },

  takePedestal(room, pd, pi) {
    const p = this.players[pi], def = Catalog.get(pd.cat, pd.id);
    ShopLogic.give(this.team, p, pd.cat, pd.id);
    pd.state = 'gone';
    if (pd.text) pd.text.setVisible(false);
    room.pedPicked[pi] = true;
    this.hud.showBanner(def.name);
    let where = 'went to the shared inventory [Tab]';
    if (pd.cat !== 'consumable' && Loadout.get(p, Loadout.autoSlot(p, pd.cat)) === pd.id) where = 'equipped';
    this.hud.floatText(p.sprite.x, p.sprite.y - 44, where, '#6a1b9a');
    this.hud.addFx(pd.x, pd.y - 30, 40, 0xce93d8, 300);
    // everyone (alive) has taken one: the rest sink away
    let all = true;
    for (let i = 0; i < this.players.length; i++) if (this.players[i].alive && !room.pedPicked[i]) all = false;
    if (all) for (let i = 0; i < room.pedestals.length; i++) { const q = room.pedestals[i]; if (q.state === 'up') { q.state = 'sink'; q.ms = 0; } }
  }
};
