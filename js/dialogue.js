/* dialogue.js  (engine, v3.6) – Persona / visual-novel style dialogue boxes.
   For the planned shopkeeper lore, the King's award choice and the heirs (ROADMAP Phase 6). Nothing in a run uses
   it yet; the Test Dungeon has a "Dialogue test" button (Room tab) with placeholder lines.

   scene.openDialogue({
     lines: [ { name: 'Shopkeeper', text: '...', portrait: 'texture_key' (optional), side: 'left' | 'right',
                color: 0x6d4c41 (name tag / placeholder portrait colour) } ],
     choices: [ { label: 'Accept', value: 'accept' }, { label: 'Refuse', value: 'refuse' } ],   // optional
     onDone: (value) => { ... }                // value = the picked choice's value (or null when there are none)
   });
   - The game pauses while it's open (mode 'dialogue').
   - Confirm / attack / dash / click / tap: finish the line that's typing, then go to the next one.
   - Portraits: any texture key (art embedded as data like js/russi_art.js); without one, a drawn silhouette with the
     speaker's initial stands in. Art goes in big: 220 px tall, above the box. */

const DIALOGUE_STYLE = {
  charsPerSec: 45, inputLockMs: 250,
  box: { margin: 30, h: 150 }, portrait: 220
};

class DialogueBox {
  constructor(scene, opts) {
    this.scene = scene;
    this.lines = opts.lines || [];
    this.choices = opts.choices || null;
    this.onDone = opts.onDone || (() => {});
    this.idx = 0; this.chars = 0; this.lockMs = DIALOGUE_STYLE.inputLockMs; this.picking = false;
    this.nav = new MenuNav(1);
    this.build();
    this.showLine();
  }

  build() {
    const sc = this.scene, W = GAME_CONFIG.width, H = GAME_CONFIG.height, S = DIALOGUE_STYLE, M = S.box.margin;
    this.root = sc.add.container(0, 0).setScrollFactor(0).setDepth(5000);
    this.root.add(sc.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.28));
    this.portraitG = sc.add.graphics(); this.root.add(this.portraitG);
    this.portraitImg = null;
    const bx = M, by = H - S.box.h - M, bw = W - M * 2, bh = S.box.h;
    this.boxRect = { x: bx, y: by, w: bw, h: bh };
    const g = sc.add.graphics();
    g.fillStyle(0x000000, 0.25); g.fillRoundedRect(bx + 5, by + 6, bw, bh, 10);
    g.fillStyle(0xfdf6e3, 1); g.fillRoundedRect(bx, by, bw, bh, 10);
    g.lineStyle(1, 0xb9d0ea, 0.9); for (let y = by + 30; y < by + bh - 8; y += 26) g.lineBetween(bx + 12, y, bx + bw - 12, y);
    g.lineStyle(1.5, 0xe8a3a3, 0.9); g.lineBetween(bx + 44, by + 6, bx + 44, by + bh - 6);
    g.lineStyle(3, 0x2b2420, 1); g.strokeRoundedRect(bx, by, bw, bh, 10);
    this.root.add(g);
    this.nameBg = sc.add.graphics(); this.root.add(this.nameBg);
    this.nameText = sc.add.text(0, by - 30, '', { fontFamily: 'Kalam, Comic Sans MS, sans-serif', fontSize: '20px', color: '#fdf6e3', fontStyle: 'bold' });
    this.root.add(this.nameText);
    this.body = sc.add.text(bx + 58, by + 14, '', { fontFamily: 'Kalam, Comic Sans MS, sans-serif', fontSize: '20px', color: '#2b2420',
      wordWrap: { width: bw - 80 }, lineSpacing: 2 });
    this.root.add(this.body);
    this.more = sc.add.text(bx + bw - 30, by + bh - 30, '▼', { fontSize: '18px', color: '#c62828' });
    this.root.add(this.more);
    this.choiceRoot = sc.add.container(0, 0); this.root.add(this.choiceRoot);
    this.cursorG = sc.add.graphics(); this.root.add(this.cursorG);
  }

  showLine() {
    const sc = this.scene, L = this.lines[this.idx] || { name: '', text: '' }, S = DIALOGUE_STYLE, H = GAME_CONFIG.height, W = GAME_CONFIG.width;
    const B = this.boxRect, left = L.side !== 'right', col = L.color !== undefined ? L.color : 0x37474f;
    this.full = L.text || ''; this.chars = 0;
    this.body.setText('');
    // name tag
    this.nameText.setText(L.name || '');
    const nx = left ? B.x + 16 : B.x + B.w - 16 - this.nameText.width - 24;
    this.nameText.setPosition(nx + 12, B.y - 32);
    this.nameBg.clear();
    if (L.name) { this.nameBg.fillStyle(col, 1); this.nameBg.fillRoundedRect(nx, B.y - 36, this.nameText.width + 24, 34, 6); }
    // portrait: art if there is a texture, otherwise a silhouette placeholder
    const P = S.portrait, px = left ? B.x + 10 : B.x + B.w - P - 10, py = B.y - P - 40;
    this.portraitG.clear();
    if (this.portraitImg) { this.portraitImg.destroy(); this.portraitImg = null; }
    if (L.portrait && sc.textures.exists(L.portrait)) {
      this.portraitImg = sc.add.image(px + P / 2, py + P / 2, L.portrait);
      const k = P / Math.max(this.portraitImg.width, this.portraitImg.height);
      this.portraitImg.setScale(k).setFlipX(!left && !!L.flip);
      this.root.addAt(this.portraitImg, 2);
    } else if (L.name) {
      const g = this.portraitG, cx = px + P / 2;
      g.fillStyle(0xfdf6e3, 0.95); g.fillRoundedRect(px, py, P, P, 12);
      g.lineStyle(3, 0x2b2420, 1); g.strokeRoundedRect(px, py, P, P, 12);
      g.fillStyle(col, 0.85); g.fillCircle(cx, py + P * 0.38, P * 0.18); g.fillEllipse(cx, py + P * 0.9, P * 0.7, P * 0.55);
      if (!this.initial) { this.initial = sc.add.text(0, 0, '', { fontFamily: 'Kalam, Comic Sans MS, sans-serif', fontSize: '44px', color: '#fdf6e3', fontStyle: 'bold' }).setOrigin(0.5); this.root.add(this.initial); }
      this.initial.setText(L.name[0]).setPosition(cx, py + P * 0.38).setVisible(true);
    }
    if (this.initial && (!L.name || (L.portrait && sc.textures.exists(L.portrait)))) this.initial.setVisible(false);
  }

  typing() { return this.chars < this.full.length; }

  next() {
    if (this.idx < this.lines.length - 1) { this.idx++; this.showLine(); return; }
    if (this.choices && this.choices.length) { this.showChoices(); return; }
    this.finish(null);
  }

  showChoices() {
    const sc = this.scene, B = this.boxRect, nodes = [];
    this.picking = true;
    this.more.setVisible(false);
    const w = 260, h = 40, gap = 10, x = B.x + B.w - w - 20;
    let y = B.y - (h + gap) * this.choices.length - 12;
    this.choiceRoot.removeAll(true);
    for (let i = 0; i < this.choices.length; i++) {
      const c = this.choices[i];
      const bg = sc.add.graphics();
      bg.fillStyle(0xfdf6e3, 1); bg.fillRoundedRect(x, y, w, h, 8);
      bg.lineStyle(2.5, 0x2b2420, 1); bg.strokeRoundedRect(x, y, w, h, 8);
      const t = sc.add.text(x + 16, y + 7, c.label, { fontFamily: 'Kalam, Comic Sans MS, sans-serif', fontSize: '20px', color: '#2b2420', fontStyle: 'bold' });
      this.choiceRoot.add([bg, t]);
      nodes.push({ x: x, y: y, w: w, h: h, value: c.value });
      y += h + gap;
    }
    this.nav.setNodes(nodes);
  }

  finish(value) {
    this.root.destroy(true);
    this.root = null;
    this.onDone(value);
  }

  update(dt) {
    if (!this.root) return;
    if (this.lockMs > 0) { this.lockMs -= dt; for (const p of this.scene.players) p.controller.menu.confirm = false; }
    if (this.typing()) {
      this.chars = Math.min(this.full.length, this.chars + DIALOGUE_STYLE.charsPerSec * dt / 1000);
      this.body.setText(this.full.slice(0, Math.floor(this.chars)));
    }
    this.more.setVisible(!this.picking && !this.typing() && Math.floor(this.scene.time.now / 300) % 2 === 0);
    if (this.lockMs > 0) return;
    if (this.picking) {
      this.cursorG.clear();
      const node = this.nav.handle(0, this.scene.players[0].controller.menu);
      this.nav.drawCursors(this.cursorG);
      if (node) this.finish(node.value);
      return;
    }
    let go = false;
    for (const p of this.scene.players) { const m = p.controller.menu; if (m.confirm || m.click) go = true; }
    if (!go) return;
    if (this.typing()) { this.chars = this.full.length; this.body.setText(this.full); }
    else this.next();
  }
}

const DialogueMixin = {
  openDialogue(opts) {
    if (this.dialogue) return;
    const back = this.mode;
    this.dialogue = new DialogueBox(this, Object.assign({}, opts, {
      onDone: (v) => {
        this.dialogue = null; this.menu = null;
        this.setMode(back === 'dialogue' ? 'play' : back || 'play');
        if (opts.onDone) opts.onDone(v);
      }
    }));
    this.menu = this.dialogue;
    this.setMode('dialogue');
  }
};
