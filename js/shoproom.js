/* shoproom.js  (v3.12, run revamp part 3) – the shop is a ROOM of the level (owner's design, Dec 2026).
   - Every level has one shop room (the wandering merchant's room, a dead end, a gold dot on the minimap).
     He stands behind his counter; walk up to him and his shop screen opens:
       left: Buy / Sell / Equip / Talk / Exit and what you picked; right: the merchant, big, and what he says.
   - A smaller, TARGETED stock: 6 items per player (SHOP_ROOM.stock): 2 for your subclass, 1 for your class,
     2 wildcards (each one is for your class at the Personalized Shop %), 1 item (potion etc.). Reroll like before.
     The stock stays when you leave the room and come back (what you bought stays sold).
   - Co-op: the left side has one section per player (each with their own menu, stock, cursor).
   - Sell: your equipped gear + the shared inventory, for 30% (never your last weapon). Equip: the inventory screen.
   - The shop that opened after every level is gone (levels go straight to the free buff); the wandering merchant's
     orders are gone (he's always the shopkeeper now). Supply Run / debug shops use this screen too.
   Hooks: startLevel -> LevelGenerator merchant: true (runs); specials.js touchMerchant -> openShopRoom(room);
   GameScene.openShop -> ShopScreen (the old ShopMenu is only used for the Test Dungeon's boss loot). */

const SHOP_ROOM = {
  stock: { sub: 2, cls: 1, wild: 2, consumable: 1 },    // = 6 items per player (owner: "6 is the ideal")
  typeMs: 22,                                           // the merchant's words appear one letter at a time
  keeperName: 'Wandering Merchant',
  // PLACEHOLDER lines (the devs write the real ones)
  lines: {
    hello: ['Welcome, welcome! Have a look around.', 'Ah, a customer! Fine wares, fair prices.', 'Back again? I kept the good stuff for you.'],
    buy: ['A fine choice.', 'Pleasure doing business!', 'Use it well, friend.'],
    poor: ['A little short on coins, friend.', 'Come back with a heavier purse.'],
    sell: ['I\'ll find a buyer for this.', 'Hm. I can work with that.'],
    reroll: ['Let me dig through the backpack...', 'Something else, then?'],
    talk: ['I walk these pages from cover to cover. My backpack never gets lighter.',
           'Bosses keep the best gear for themselves. Beat one and see.',
           'The sewers stain everything. Even my boots.',
           'In the Town, watch out for the carts. They don\'t stop for anyone.'],
    bye: ['Come back any time!', 'Safe travels!']
  }
};

const ShopStock = {
  // The subclass most of a player's gear belongs to (weapons count double).
  playerSub(p) {
    const n = {};
    const add = (cat, id, w) => { const d = id && Catalog.get(cat, id); if (d && d.sub) n[d.sub] = (n[d.sub] || 0) + w; };
    for (let i = 0; i < (p.weapons || []).length; i++) add('weapon', p.weapons[i], 2);
    add('armor', p.armor, 1);
    for (let i = 0; i < (p.skills || []).length; i++) add('skill', p.skills[i], 1);
    let best = null;
    for (const k in n) if (!best || n[k] > n[best]) best = k;
    return best;
  },

  // 6 offers for one player: [{ cat, id, sold }]
  generate(p, level, bossesBeaten) {
    const S = SHOP_ROOM.stock, out = [], have = {};
    for (let i = 0; i < (p.weapons || []).length; i++) if (p.weapons[i]) have['weapon:' + p.weapons[i]] = 1;
    if (p.armor) have['armor:' + p.armor] = 1;
    for (let i = 0; i < (p.skills || []).length; i++) if (p.skills[i]) have['skill:' + p.skills[i]] = 1;
    const sub = this.playerSub(p), cls = ShopLogic.playerClass(p);
    const gear = ['weapon', 'armor', 'skill'];
    const pool = (test) => {                      // every unlocked gear item passing test, as 'cat:id' -> def
      const t = {};
      for (let c = 0; c < gear.length; c++) {
        const tb = Catalog.table(gear[c]);
        for (const id in tb) {
          const k = gear[c] + ':' + id;
          if (have[k] || out.some((o) => o.cat + ':' + o.id === k)) continue;
          if (!ShopLogic.unlocked(tb[id], level, bossesBeaten) || !test(tb[id])) continue;
          t[k] = tb[id];
        }
      }
      return t;
    };
    const take = (test, n) => {
      const got = ShopLogic.pickRandom(pool(test), n, undefined, bossesBeaten);
      for (let i = 0; i < got.length; i++) { const s = got[i].split(':'); out.push({ cat: s[0], id: s[1], sold: false }); }
      return got.length;
    };
    const personal = Meta.personalShopPct();
    if (sub) take((d) => d.sub === sub, S.sub);
    if (cls) take((d) => d.class === cls, S.cls);
    for (let i = 0; i < S.wild; i++) { const forClass = cls && Math.random() < personal; take((d) => !forClass || d.class === cls, 1); }
    const gearWant = S.sub + S.cls + S.wild;
    if (out.length < gearWant && cls) take((d) => d.class === cls, gearWant - out.length);   // a small subclass: more of the class
    if (out.length < gearWant) take(() => true, gearWant - out.length);
    if (out.length < gearWant) {                   // early levels have few unlocked items: the next ones to unlock
      const ids = [];
      for (let c = 0; c < gear.length && out.length + ids.length < gearWant; c++) {
        const tb = Catalog.table(gear[c]), list = out.filter((o) => o.cat === gear[c]).map((o) => o.id);
        ShopLogic.fillUp(tb, list, list.length + gearWant - out.length - ids.length, bossesBeaten);
        for (let i = 0; i < list.length; i++) if (!out.some((o) => o.cat === gear[c] && o.id === list[i]) && !ids.some((x) => x[1] === list[i])) ids.push([gear[c], list[i]]);
      }
      for (let i = 0; i < ids.length && out.length < gearWant; i++) out.push({ cat: ids[i][0], id: ids[i][1], sold: false });
    }
    const cons = ShopLogic.pickRandom(CONSUMABLE_TYPES, S.consumable, level, bossesBeaten);
    for (let i = 0; i < cons.length; i++) out.push({ cat: 'consumable', id: cons[i], sold: false });
    return out;
  }
};

/* ---------------- the shop screen ---------------- */
class ShopScreen {
  // opts: { stock: [per player offers] (kept by the room), rerolls: [per player], subtitle, freeReroll }
  constructor(scene, players, team, level, callbacks, opts) {
    this.scene = scene;
    this.players = players;
    this.team = team;
    this.level = level;
    this.cb = callbacks;                                  // { onInventory(), onDone() }
    this.opts = opts || {};
    this.bossesBeaten = scene.bossesBeaten || 0;
    this.stock = this.opts.stock || players.map((p) => ShopStock.generate(p, level, this.bossesBeaten));
    this.rerolls = this.opts.rerolls || players.map(() => 0);
    this.view = players.map(() => 'buy');
    this.page = players.map(() => 0);
    this.done = players.map(() => false);
    this.talkIdx = Math.floor(Math.random() * SHOP_ROOM.lines.talk.length);
    this.nav = new MenuNav(players.length);
    this.lastPi = 0;
    this.root = null;
    this.say(this.line('hello'));
    this.build();
  }

  get offers() { return this.stock[0]; }                // (bots / old callers)

  line(kind) { const l = SHOP_ROOM.lines[kind]; return l[Math.floor(Math.random() * l.length)]; }

  say(text) { this.speech = text; this.speechMs = 0; this.shown = 0; }

  rerollCost(pi) {
    const n = this.rerolls[pi];
    if (n === 0 && this.opts.freeReroll) return 0;                   // Lucky Dice (Pencil Case)
    return SHOP_SETTINGS.rerollBase + (this.opts.freeReroll ? n - 1 : n) * SHOP_SETTINGS.rerollStep;
  }

  // What a player can sell: equipped gear (not the last weapon) + the shared inventory.
  sellList(p) {
    const out = [];
    const weapons = p.weapons.filter((w) => w).length;
    for (let i = 0; i < SLOT_LIST.length; i++) {
      const s = SLOT_LIST[i], id = Loadout.get(p, s);
      if (!id || (s.cat === 'weapon' && weapons <= 1)) continue;
      out.push({ from: 'slot', slot: s, cat: s.cat, id: id });
    }
    const st = this.team.stash;
    for (const cat of ['weapon', 'armor', 'skill']) for (let i = 0; i < st[cat].length; i++) out.push({ from: 'stash', cat: cat, id: st[cat][i] });
    for (const id in this.team.consumables) if (this.team.consumables[id] > 0) out.push({ from: 'stash', cat: 'consumable', id: id });
    return out;
  }

  build() {
    const keep = [];
    for (let pi = 0; pi < this.players.length; pi++) { const n = this.nav.current(pi); keep.push(n ? (n.kind + ':' + (n.idx === undefined ? n.id : n.idx)) : ''); }
    if (this.root) this.root.destroy(true);
    const sc = this.scene, W = GAME_CONFIG.width, H = GAME_CONFIG.height, np = this.players.length;
    const root = sc.add.container(0, 0).setDepth(300).setScrollFactor(0);
    this.root = root;
    MenuDraw.panel(sc, root, W, H);
    const T = (x, y, s, size, color, bold) => MenuDraw.text(sc, root, x, y, s, size, color, bold);
    const g = sc.add.graphics();
    root.add(g);
    this.drawKeeper(sc, root, g);
    T(28, 18, 'Shop', 28, null, true);
    if (this.opts.subtitle) T(110, 30, this.opts.subtitle, 13, '#8d6e63');
    MenuDraw.coin(g, 478, 26, 18);
    this.coinText = T(502, 22, '' + this.team.coins, 22, null, true);

    const nodes = [];
    const LX = 26, RX = 584, top = 62, secH = (H - 24 - top) / np;
    this.details = [];
    for (let pi = 0; pi < np; pi++) {
      const p = this.players[pi], y0 = top + pi * secH, small = np > 1;
      if (small) {
        g.lineStyle(2, PLAYER_CURSOR_COLORS[pi], 0.7); g.strokeRoundedRect(LX - 6, y0 - 4, RX - LX + 6, secH - 8, 6);
        T(LX + 26, y0, 'Player ' + (pi + 1) + (this.done[pi] ? '  ·  done' : ''), 13, '#' + PLAYER_CURSOR_COLORS[pi].toString(16).padStart(6, '0'), true);
      }
      // the menu
      const menu = ['buy', 'sell', 'equip', 'talk', 'exit'], names = { buy: 'Buy', sell: 'Sell', equip: 'Equip', talk: 'Talk', exit: this.done[pi] ? 'Waiting...' : 'Exit' };
      const mh = small ? 34 : 46, my = y0 + (small ? 22 : 6);
      for (let i = 0; i < menu.length; i++) {
        const n = { kind: 'menu', id: menu[i], owner: pi, x: LX, y: my + i * (mh + 6), w: 120, h: mh };
        nodes.push(n);
        const on = this.view[pi] === menu[i];
        g.fillStyle(on ? 0x37474f : 0xffffff, 1); g.fillRoundedRect(n.x, n.y, n.w, n.h, 5);
        g.lineStyle(1, 0x37474f, 0.4); g.strokeRoundedRect(n.x, n.y, n.w, n.h, 5);
        T(n.x + 14, n.y + n.h / 2 - (small ? 9 : 11), (on ? '> ' : '') + names[menu[i]], small ? 15 : 18, on ? '#fdf6e3' : '#37474f', true);
      }
      // the content
      const CX = LX + 134, CW = RX - CX, cy = y0 + (small ? 22 : 6);
      const rowH = small ? 27 : 38, maxRows = small ? 7 : 8;
      const d = { pi: pi, key: null };
      if (this.view[pi] === 'buy' || this.view[pi] === 'talk' || this.view[pi] === 'exit') {
        const list = this.stock[pi];
        for (let i = 0; i < list.length; i++) {
          const o = list[i], def = Catalog.get(o.cat, o.id);
          const n = { kind: 'offer', idx: i, offer: o, owner: pi, x: CX, y: cy + i * rowH, w: CW, h: rowH - 4 };
          nodes.push(n);
          this.drawRow(g, T, n, def, o.sold ? 'SOLD' : '' + def.price, o.sold ? '#9e9e9e' : (this.team.coins >= def.price ? '#37474f' : '#c62828'), small, o.sold);
        }
        const rn = { kind: 'reroll', owner: pi, x: CX, y: cy + list.length * rowH, w: CW, h: rowH - 4 };
        nodes.push(rn);
        g.fillStyle(0xeceff1, 1); g.fillRoundedRect(rn.x, rn.y, rn.w, rn.h, 4);
        T(rn.x + 12, rn.y + rn.h / 2 - 8, 'Reroll the stock', small ? 13 : 15, '#37474f', true);
        T(rn.x + rn.w - 12, rn.y + rn.h / 2 - 8, this.rerollCost(pi) + ' coins', small ? 13 : 15, this.team.coins >= this.rerollCost(pi) ? '#37474f' : '#c62828', true).setOrigin(1, 0);
        if (!small) {                                  // solo: the details panel under the list
          const dy = rn.y + rn.h + 14;
          g.fillStyle(0xffffff, 1); g.fillRoundedRect(CX, dy, CW, H - 26 - dy, 6);
          g.lineStyle(1, 0x37474f, 0.3); g.strokeRoundedRect(CX, dy, CW, H - 26 - dy, 6);
          d.name = T(CX + 12, dy + 8, '', 18, null, true);
          d.cls = T(CX + 12, dy + 32, '', 12, '#8d6e63', true);
          d.desc = T(CX + 12, dy + 52, '', 13, '#4e342e');
          d.desc.setWordWrapWidth(CW - 24).setLineSpacing(3);
        }
      } else if (this.view[pi] === 'sell') {
        const list = this.sellList(this.players[pi]);
        const pages = Math.max(1, Math.ceil(list.length / maxRows));
        if (this.page[pi] >= pages) this.page[pi] = pages - 1;
        const from = this.page[pi] * maxRows, shown = list.slice(from, from + maxRows);
        if (!list.length) T(CX + 8, cy + 8, 'Nothing to sell.', 15, '#8d6e63', true);
        for (let i = 0; i < shown.length; i++) {
          const s = shown[i], def = Catalog.get(s.cat, s.id);
          const n = { kind: 'sell', idx: from + i, item: s, owner: pi, x: CX, y: cy + i * rowH, w: CW, h: rowH - 4 };
          nodes.push(n);
          this.drawRow(g, T, n, def, '+' + Selling.value(s.cat, s.id), '#2e7d32', small, false, s.from === 'slot' ? 'equipped' : (s.cat === 'consumable' ? 'x' + this.team.consumables[s.id] : 'inventory'));
        }
        if (pages > 1) {
          const pn = { kind: 'page', owner: pi, x: CX, y: cy + maxRows * rowH, w: CW, h: rowH - 4 };
          nodes.push(pn);
          g.fillStyle(0xeceff1, 1); g.fillRoundedRect(pn.x, pn.y, pn.w, pn.h, 4);
          T(pn.x + 12, pn.y + pn.h / 2 - 8, 'Next page (' + (this.page[pi] + 1) + ' / ' + pages + ')', small ? 13 : 15, '#37474f', true);
        }
        if (!small) T(CX + 4, H - 52, 'Sells for 30% of the price. Pick an item to sell it.', 13, '#8d6e63');
      }
      this.details.push(d);
    }
    this.cursorG = sc.add.graphics();
    root.add(this.cursorG);
    // the merchant's words (typed out in update)
    this.speechText = T(616, 488, '', 16, '#3e2723');
    this.speechText.setWordWrapWidth(310).setLineSpacing(4);
    this.speechText.setText(this.speech.slice(0, this.shown));
    this.nav.setNodes(nodes);
    for (let pi = 0; pi < keep.length; pi++) {
      const n = nodes.find((q) => q.owner === pi && keep[pi] === q.kind + ':' + (q.idx === undefined ? q.id : q.idx));
      if (n) this.nav.setCurrent(pi, n);
    }
  }

  drawRow(g, T, n, def, right, rightCol, small, dim, tag) {
    const col = def.class ? Phaser.Display.Color.HexStringToColor(CLASS_COLORS[def.class]).color : 0x8d6e63;
    g.fillStyle(dim ? 0xeeeeee : 0xffffff, 1); g.fillRoundedRect(n.x, n.y, n.w, n.h, 4);
    g.lineStyle(1, 0x37474f, 0.3); g.strokeRoundedRect(n.x, n.y, n.w, n.h, 4);
    g.fillStyle(col, 1); g.fillRect(n.x, n.y + 2, 5, n.h - 4);
    const nm = T(n.x + 14, n.y + n.h / 2 - (small ? 8 : 9), def.name, small ? 13 : 15, dim ? '#9e9e9e' : null, true);
    nm.setFontStyle(Catalog.nameStyle(def));
    if (tag) T(n.x + 14 + nm.width + 8, n.y + n.h / 2 - 7, tag, 11, '#8d6e63');
    else if (!dim && n.offer) TierStars.draw(g, n.x + n.w - 70, n.y + n.h / 2 + 5, n.offer.cat, def, this.bossesBeaten, 4);
    if (!dim && right !== 'SOLD' && rightCol !== '#2e7d32') MenuDraw.coin(g, n.x + n.w - 52, n.y + n.h / 2 - 6, 11);
    T(n.x + n.w - 10, n.y + n.h / 2 - (small ? 8 : 9), right, small ? 13 : 15, rightCol, true).setOrigin(1, 0);
  }

  // The merchant (the same drawing as his sprite, much bigger) behind his counter, shelves behind him.
  drawKeeper(sc, root, g) {
    const X = 598, Y = 22, Wd = 340, Hd = 596;
    g.fillStyle(0xefe2c6, 1); g.fillRoundedRect(X, Y, Wd, Hd, 8);
    g.fillStyle(0x8d6e63, 1);
    for (let k = 0; k < 3; k++) g.fillRect(X + 10, Y + 70 + k * 105, Wd - 20, 8);          // shelves
    const jar = [0xef9a9a, 0x90caf9, 0xa5d6a7, 0xffe082, 0xce93d8];
    for (let k = 0; k < 3; k++) for (let j = 0; j < 7; j++) {
      const x = X + 26 + j * 45, y = Y + 70 + k * 105;
      if ((j + k) % 3 === 1) { g.fillStyle(0xd7ccc8, 1); g.fillRect(x - 8, y - 30, 16, 30); g.lineStyle(1, 0x6d4c41, 1); g.strokeRect(x - 8, y - 30, 16, 30); }
      else { g.fillStyle(jar[(j * 2 + k) % jar.length], 1); g.fillRoundedRect(x - 10, y - 26, 20, 26, 5); g.fillStyle(0x795548, 1); g.fillRect(x - 7, y - 31, 14, 5); }
    }
    // him: the 'merchant' sprite (foes2.js) drawn at 5x
    const k = 5.2, ox = X + Wd / 2 - 20 * k, oy = Y + 150;
    const R = (x, y, w, h, r) => g.fillRoundedRect(ox + x * k, oy + y * k, w * k, h * k, r * k);
    g.fillStyle(0x6d4c41, 1); R(22, 12, 16, 22, 3);                                           // big backpack
    g.fillStyle(0x5d4037, 1); g.fillTriangle(ox + 8 * k, oy + 46 * k, ox + 32 * k, oy + 46 * k, ox + 20 * k, oy + 10 * k);   // cloak
    g.fillStyle(0x3e2723, 1); g.fillCircle(ox + 20 * k, oy + 12 * k, 9 * k);                    // hood
    g.fillStyle(0xffcc80, 1); g.fillCircle(ox + 20 * k, oy + 14 * k, 5 * k);
    g.fillStyle(0x212121, 1); g.fillRect(ox + 17 * k, oy + 13 * k, 2 * k, 2 * k); g.fillRect(ox + 22 * k, oy + 13 * k, 2 * k, 2 * k);
    g.fillStyle(0xffd54f, 1); g.fillCircle(ox + 6 * k, oy + 30 * k, 4 * k);                    // lantern
    g.lineStyle(k, 0x212121, 1); g.lineBetween(ox + 6 * k, oy + 22 * k, ox + 6 * k, oy + 26 * k);
    // the counter
    g.fillStyle(0x8d6e63, 1); g.fillRect(X, Y + 380, Wd, 70);
    g.fillStyle(0xa1887f, 1); g.fillRect(X, Y + 380, Wd, 14);
    g.lineStyle(2, 0x5d4037, 1); g.strokeRect(X, Y + 380, Wd, 70);
    // his speech box
    g.fillStyle(0xffffff, 1); g.fillRoundedRect(X + 8, Y + 438, Wd - 16, Hd - 446, 6);
    g.lineStyle(2, 0x3e2723, 0.8); g.strokeRoundedRect(X + 8, Y + 438, Wd - 16, Hd - 446, 6);
    MenuDraw.text(sc, root, X + 18, Y + 444, SHOP_ROOM.keeperName, 13, '#8d6e63', true);
  }

  // A detail panel (solo) / the speech box (co-op) shows what the cursor is on.
  showDetail(pi) {
    const n = this.nav.current(pi);
    if (!n) return;
    const key = n.kind + ':' + (n.idx === undefined ? n.id : n.idx) + ':' + this.team.coins;
    const d = this.details[pi];
    if (d.key === key) return;
    d.key = key;
    let name = '', cls = '', desc = '';
    if (n.kind === 'offer' || n.kind === 'sell') {
      const o = n.offer || n.item, def = Catalog.get(o.cat, o.id);
      name = def.name;
      cls = (def.class ? Catalog.classLine(def) : 'Item');
      const tt = TierStars.text(o.cat, def, this.bossesBeaten);
      if (tt) cls += '  ·  ' + tt;
      desc = def.desc.replace(/\n/g, ' ');
      const sl = ItemStats.lines(o.cat, def, this.players[pi]);
      if (sl.length) desc += '\n\n' + sl.join('\n');
      if (o.cat === 'consumable' && def.amount > 1 && n.kind === 'offer') desc += '\n(' + def.amount + ' per purchase)';
    } else if (n.kind === 'reroll') { name = 'Reroll'; desc = 'New stock for you (' + this.rerollCost(pi) + ' coins). Each reroll here costs ' + SHOP_SETTINGS.rerollStep + ' more.'; }
    else if (n.kind === 'menu') {
      name = { buy: 'Buy', sell: 'Sell', equip: 'Equip', talk: 'Talk', exit: 'Exit' }[n.id];
      desc = { buy: 'Items picked for you: your subclass, your class, two wildcards and an item.',
               sell: 'Sell your gear or the shared inventory for 30% of the price.',
               equip: 'Open the inventory: equip, swap, or sell.',
               talk: 'Have a word with the merchant.',
               exit: this.players.length > 1 ? 'Done here (the shop closes when everyone is done).' : 'Leave the shop.' }[n.id];
    }
    if (d.name) { d.name.setText(name); d.cls.setText(cls); d.desc.setText(desc); if (n.kind === 'offer' || n.kind === 'sell') d.name.setFontStyle(Catalog.nameStyle(Catalog.get((n.offer || n.item).cat, (n.offer || n.item).id))); }
    else if ((n.kind === 'offer' || n.kind === 'sell') && pi === this.lastPi) {   // co-op: the merchant reads it out
      this.speech = name + ' (' + cls + '): ' + desc.split('\n\n')[0]; this.shown = this.speech.length; this.speechText.setText(this.speech);
    }
  }

  update(dt) {
    if (this.shown < this.speech.length) {
      this.speechMs += dt;
      const n = Math.min(this.speech.length, Math.floor(this.speechMs / SHOP_ROOM.typeMs));
      if (n !== this.shown) { this.shown = n; this.speechText.setText(this.speech.slice(0, n)); }
    }
    for (let pi = 0; pi < this.players.length; pi++) {
      const c = this.players[pi].controller;
      if (this.done[pi]) continue;
      if (c.state.inventory) { this.cb.onInventory(); return; }
      const m = c.menu;
      if (m.dx || m.dy || m.click || m.confirm) this.lastPi = pi;
      if (m.back) { if (this.pick(pi, { kind: 'menu', id: 'exit' })) return; continue; }
      const node = this.nav.handle(pi, m);
      if (node && this.pick(pi, node)) return;
    }
    this.cursorG.clear();
    this.nav.drawCursors(this.cursorG);
    for (let pi = 0; pi < this.players.length; pi++) this.showDetail(pi);
    if (this.coinText.text !== '' + this.team.coins) this.coinText.setText('' + this.team.coins);
  }

  // Returns true if the screen closed (or another one opened).
  pick(pi, n) {
    const p = this.players[pi];
    if (n.kind === 'menu') {
      if (n.id === 'buy' || n.id === 'sell') { this.view[pi] = n.id; this.build(); return false; }
      if (n.id === 'equip') { this.cb.onInventory(); return true; }
      if (n.id === 'talk') { this.view[pi] = 'talk'; this.say(SHOP_ROOM.lines.talk[this.talkIdx++ % SHOP_ROOM.lines.talk.length]); this.build(); return false; }
      if (n.id === 'exit') {
        this.done[pi] = true;
        if (this.done.every((x) => x)) { this.close(); this.cb.onDone(); return true; }
        this.build();
        return false;
      }
    }
    if (n.kind === 'offer') {
      const why = ShopLogic.buy(this.team, p, n.offer);
      if (why) { this.say(why === 'Not enough coins.' ? this.line('poor') : why); this.build(); return false; }
      const def = Catalog.get(n.offer.cat, n.offer.id);
      let where = ' (it went to the shared inventory)';
      if (n.offer.cat === 'consumable') where = p.consumableId === n.offer.id ? ' (your item slot)' : where;
      else if (Loadout.get(p, Loadout.autoSlot(p, n.offer.cat)) === n.offer.id) where = ' (equipped)';
      this.say(this.line('buy') + ' ' + def.name + where + '.');
      this.build();
      return false;
    }
    if (n.kind === 'reroll') {
      const cost = this.rerollCost(pi);
      if (this.team.coins < cost) { this.say(this.line('poor')); return false; }
      this.team.coins -= cost;
      this.rerolls[pi]++;
      this.stock[pi].length = 0;
      Array.prototype.push.apply(this.stock[pi], ShopStock.generate(p, this.level, this.bossesBeaten));
      this.say(this.line('reroll'));
      this.build();
      return false;
    }
    if (n.kind === 'sell') {
      const s = n.item, def = Catalog.get(s.cat, s.id);
      const why = s.from === 'slot' ? Selling.fromSlot(this.team, p, s.slot) : Selling.fromStash(this.team, s.cat, s.id);
      this.say(why || (this.line('sell') + ' +' + Selling.value(s.cat, s.id) + ' coins for ' + def.name + '.'));
      this.build();
      return false;
    }
    if (n.kind === 'page') { this.page[pi]++; this.build(); return false; }
    return false;
  }

  hide() { if (this.root) this.root.setVisible(false); }
  show() { if (this.root) { this.build(); this.root.setVisible(true); } }
  close() { if (this.root) { this.root.destroy(true); this.root = null; } }
}

const ShopRoomMixin = {
  // Entering any room: the merchant's stall (his room in a run), or nothing.
  shopRoomEnter(room) {
    if (!this.shopStallG) this.shopStallG = this.add.graphics().setDepth(3);
    const g = this.shopStallG;
    g.clear();
    if (!room || room.type !== 'merchant' || this.merchantHere !== 'shop') return false;
    const cx = this.rooms.W / 2, cy = this.rooms.H / 2 - 40;
    // a market stall: two tables with wares beside him, a striped awning over him
    const jar = [0xef9a9a, 0x90caf9, 0xa5d6a7, 0xffe082, 0xce93d8];
    for (const sx of [-1, 1]) {
      const x0 = sx < 0 ? cx - 150 : cx + 42;
      g.fillStyle(0x000000, 0.15); g.fillRect(x0 + 4, cy + 8, 108, 34);
      g.fillStyle(0x8d6e63, 1); g.fillRect(x0, cy - 4, 108, 40);
      g.fillStyle(0xa1887f, 1); g.fillRect(x0, cy - 4, 108, 8);
      g.lineStyle(2, 0x5d4037, 1); g.strokeRect(x0, cy - 4, 108, 40);
      for (let j = 0; j < 4; j++) { g.fillStyle(jar[(j + (sx > 0 ? 2 : 0)) % jar.length], 1); g.fillRoundedRect(x0 + 10 + j * 25, cy + 4, 16, 20, 4); }
    }
    for (let k = 0; k < 8; k++) { g.fillStyle(k % 2 ? 0xfdf6e3 : 0xc62828, 1); g.fillRect(cx - 160 + k * 40, cy - 118, 40, 26); }
    g.lineStyle(2, 0x5d4037, 1); g.strokeRect(cx - 160, cy - 118, 320, 26);
    g.fillStyle(0x6d4c41, 1); g.fillRect(cx - 160, cy - 92, 6, 70); g.fillRect(cx + 154, cy - 92, 6, 70);
    this.mprop.setPosition(cx, cy - 20).setVisible(true);
    this.hud.floatText(cx, cy - 140, 'Shop', '#5d4037');
    return true;
  },


  // Walked up to the merchant in his room: his shop screen, with this room's stock.
  openShopRoom(room) {
    if (!room.shopStock) { room.shopStock = this.players.map((p) => ShopStock.generate(p, this.level, this.bossesBeaten)); room.shopRerolls = this.players.map(() => 0); }
    this.openShop({ stock: room.shopStock, rerolls: room.shopRerolls });
  }
};
