/* highpeak_art.js  (v3.8) – the look of THE CASTLE (stage 4). Owner: "a top-down High Peak Castle (Dead Cells): same
   colours and materials, LOTS of details and banners, realistic objects as obstacles".
   - Castle halls: cream ashlar walls, polished marble floors, crimson carpets with gold trim, tall arched windows
     throwing light shafts, crimson + gold banners, candle sconces, chandeliers. Obstacles: marble pillars, suits of
     armour, knight statues, urns with topiaries, banquet tables, bookcases.
   - Royal kitchen (reference: Buckingham Palace's kitchen): white glazed walls, a cream / slate checker floor, copper
     pans hanging on rails and copper pots on shelves, an arched hearth, steel-topped oak islands, iron ranges,
     butcher blocks, flour sacks.
   - Armory (Dead Cells-like, less luxurious): rough grey stone, plank walkways, mounted shields + crossed blades,
     plain navy banners, torches; weapon racks, armour stands, training dummies, crates, arrow barrels, anvil, forge.
   Everything is drawn with Phaser Graphics (no image files). */

const HP_COL = {
  stone: 0xe8dcc6, stone2: 0xdccfb5, stone3: 0xf0e6d2, mortar: 0xb3a385, shadow: 0x8c7b62,
  crimson: 0x9b1c1c, crimsonD: 0x6d1010, crimsonL: 0xc62828, gold: 0xd4a83a, goldL: 0xf2d478, goldD: 0x9c7a22,
  marble: 0xf1ece2, marble2: 0xe6dfd1, vein: 0xcfc5b3, grout: 0xcabfa9,
  wood: 0x6d4c41, woodD: 0x4e342e, woodL: 0x8d6e63, steel: 0xb0bec5, steelD: 0x78909c, steelL: 0xe3e9ec, sky: 0x9ec9e8, skyL: 0xd5ecfa,
  copper: 0xc8733a, copperL: 0xeaa36c, copperD: 0x8e4a1f, checkA: 0xe2cfa4, checkB: 0x5f6662, plaster: 0xf4f0e8, tileLine: 0xd9d4c9,
  oak: 0xc49a6c, oakD: 0x9a7348, stainless: 0xd5dde1,
  grey: 0x8f877b, greyD: 0x6a6259, greyL: 0xa69e91, plank: 0x8d6e4f, plankD: 0x6b5139, iron: 0x546e7a, ironD: 0x37474f, navy: 0x283593, navyD: 0x1a237e
};

const HPArt = {
  // a deterministic random from a number (so textures look hand-made but stay the same)
  rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; },

  /* ================= textures (64 x 64 tiles) ================= */
  make(scene) {
    if (scene.textures.exists('hp_wall')) return;
    const T = 64, C = HP_COL;
    const tex = (key, fn) => TextureFactory.withGraphics(scene, key, T, T, (g) => fn(g, HPArt.rng(key.length * 977 + key.charCodeAt(3) * 131)));

    /* ---- walls ---- */
    tex('hp_wall', (g, r) => {                               // cream ashlar
      g.fillStyle(C.mortar, 1); g.fillRect(0, 0, T, T);
      for (let y = 0, row = 0; y < T; y += 16, row++) for (let x = (row % 2) * -16; x < T; x += 32) {
        const v = r();
        g.fillStyle(v < 0.33 ? C.stone : v < 0.66 ? C.stone2 : C.stone3, 1); g.fillRect(x + 1, y + 1, 30, 14);
        g.fillStyle(0xffffff, 0.25); g.fillRect(x + 1, y + 1, 30, 2);
        g.fillStyle(C.shadow, 0.18); g.fillRect(x + 1, y + 13, 30, 2);
      }
    });
    tex('hpk_wall', (g) => {                                  // glazed white kitchen tiles
      g.fillStyle(C.plaster, 1); g.fillRect(0, 0, T, T);
      g.lineStyle(1, C.tileLine, 1);
      for (let k = 0; k <= T; k += 16) { g.lineBetween(k, 0, k, T); g.lineBetween(0, k, T, k); }
      g.fillStyle(0xffffff, 0.6); for (let y = 2; y < T; y += 16) for (let x = 2; x < T; x += 16) g.fillRect(x, y, 5, 2);
    });
    tex('hpa_wall', (g, r) => {                               // rough grey armory stone
      g.fillStyle(C.greyD, 1); g.fillRect(0, 0, T, T);
      const rows = [0, 22, 42, 64];
      for (let i = 0; i < 3; i++) {
        let x = -r() * 20;
        while (x < T) {
          const w = 22 + r() * 22, v = r();
          g.fillStyle(v < 0.5 ? C.grey : C.greyL, 1); g.fillRoundedRect(x + 2, rows[i] + 2, w - 3, rows[i + 1] - rows[i] - 3, 3);
          g.fillStyle(0x000000, 0.12); g.fillRect(x + 2, rows[i + 1] - 5, w - 3, 3);
          x += w;
        }
      }
    });

    /* ---- castle hall obstacles ---- */
    tex('hp_pillar', (g) => {                                  // marble column from above: square plinth, round shaft (lit from the top-left), gold capital
      g.fillStyle(0x000000, 0.22); g.fillEllipse(38, 40, 54, 48);                                   // shadow falls bottom-right
      g.fillStyle(C.stone2, 1); g.fillRect(5, 5, 54, 54); g.lineStyle(2, C.shadow, 1); g.strokeRect(5, 5, 54, 54);
      g.fillStyle(C.stone3, 1); g.fillRect(5, 5, 54, 4); g.fillRect(5, 5, 4, 54);
      g.fillStyle(C.gold, 1); g.fillCircle(32, 32, 24); g.fillStyle(C.goldD, 1); g.fillCircle(34, 34, 22);   // gold capital ring
      g.fillStyle(C.marble2, 1); g.fillCircle(32, 32, 20);
      g.fillStyle(C.marble, 1); g.fillCircle(29, 29, 16);
      g.fillStyle(0xffffff, 0.55); g.fillCircle(25, 25, 8);                                         // shine
      g.lineStyle(1, C.vein, 0.9); g.beginPath(); g.arc(32, 32, 14, 0.2, 1.9, false); g.strokePath();
      g.beginPath(); g.arc(32, 32, 9, 2.4, 3.6, false); g.strokePath();
    });
    tex('hp_armor', (g) => {                                   // suit of armour on a pedestal, with a halberd
      g.fillStyle(0x000000, 0.18); g.fillEllipse(34, 52, 50, 16);
      g.fillStyle(C.crimsonD, 1); g.fillRect(8, 40, 48, 18); g.fillStyle(C.gold, 1); g.fillRect(8, 40, 48, 3); g.fillRect(8, 55, 48, 3);
      g.lineStyle(3, C.woodD, 1); g.lineBetween(50, 6, 50, 50);                                  // halberd pole
      g.fillStyle(C.steelL, 1); g.fillTriangle(50, 2, 58, 12, 50, 14); g.fillTriangle(50, 8, 42, 14, 50, 18);
      g.fillStyle(C.steel, 1); g.fillRoundedRect(18, 22, 26, 22, 6);                              // breastplate
      g.fillStyle(C.steelD, 1); g.fillRect(30, 22, 2, 22); g.fillRoundedRect(12, 22, 8, 16, 4); g.fillRoundedRect(42, 22, 8, 16, 4);   // pauldrons
      g.fillStyle(C.steelL, 1); g.fillCircle(31, 15, 10);                                         // helm
      g.fillStyle(C.ironD, 1); g.fillRect(25, 14, 12, 3);                                         // visor slit
      g.fillStyle(C.crimsonL, 1); g.fillEllipse(31, 5, 8, 12);                                    // plume
      g.lineStyle(1.5, C.ironD, 1); g.strokeCircle(31, 15, 10); g.strokeRoundedRect(18, 22, 26, 22, 6);
    });
    tex('hp_statue', (g) => {                                  // marble knight on a pedestal: helm, pauldrons, shield + sword
      g.fillStyle(0x000000, 0.22); g.fillEllipse(37, 40, 58, 50);
      g.fillStyle(C.stone2, 1); g.fillRect(6, 6, 52, 52); g.lineStyle(2, C.shadow, 1); g.strokeRect(6, 6, 52, 52);
      g.fillStyle(C.gold, 1); g.fillRect(6, 6, 52, 3); g.fillRect(6, 55, 52, 3); g.fillRect(6, 6, 3, 52); g.fillRect(55, 6, 3, 52);
      g.fillStyle(C.marble2, 1); g.fillRoundedRect(16, 22, 32, 22, 8);                              // shoulders / cloak
      g.fillStyle(C.marble, 1); g.fillRoundedRect(18, 22, 28, 18, 8);
      g.fillStyle(C.marble2, 1); g.fillPoints([{ x: 12, y: 28 }, { x: 24, y: 28 }, { x: 24, y: 40 }, { x: 18, y: 48 }, { x: 12, y: 40 }], true);   // heater shield
      g.lineStyle(1.5, C.vein, 1); g.strokePoints([{ x: 12, y: 28 }, { x: 24, y: 28 }, { x: 24, y: 40 }, { x: 18, y: 48 }, { x: 12, y: 40 }], true);
      g.lineStyle(3, C.marble2, 1); g.lineBetween(44, 14, 44, 50); g.lineStyle(4, C.marble2, 1); g.lineBetween(39, 22, 49, 22);   // sword raised
      g.fillStyle(C.marble, 1); g.fillCircle(32, 20, 9);                                            // helm
      g.fillStyle(C.vein, 1); g.fillRect(27, 19, 10, 2);
      g.fillStyle(0xffffff, 0.5); g.fillCircle(29, 17, 4);
      g.lineStyle(1.5, C.vein, 1); g.strokeCircle(32, 20, 9);
    });
    tex('hp_urn', (g) => {                                     // gold-rimmed urn with a clipped topiary
      g.fillStyle(0x000000, 0.18); g.fillEllipse(34, 40, 52, 44);
      g.fillStyle(C.stone3, 1); g.fillCircle(32, 34, 22); g.lineStyle(3, C.gold, 1); g.strokeCircle(32, 34, 22);
      g.fillStyle(0x2e7d32, 1); g.fillCircle(32, 30, 17);
      g.fillStyle(0x388e3c, 1); for (const [x, y] of [[24, 24], [38, 22], [30, 36], [40, 34], [22, 34]]) g.fillCircle(x, y, 7);
      g.fillStyle(0x66bb6a, 1); g.fillCircle(27, 22, 5); g.fillCircle(36, 28, 3);
      g.fillStyle(C.crimsonL, 1); g.fillCircle(40, 24, 2.5); g.fillCircle(25, 34, 2.5);           // little red blossoms
    });
    const table = (g, part) => {                                // banquet table: oak edge, white cloth, crimson runner, settings
      g.fillStyle(0x000000, 0.18); g.fillRect(part === 0 ? 6 : 0, 14, part === 2 ? 56 : 64, 46);
      g.fillStyle(C.woodD, 1); g.fillRect(part === 0 ? 4 : 0, 10, part === 0 ? 60 : part === 2 ? 60 : 64, 44);
      g.fillStyle(0xfafafa, 1); g.fillRect(part === 0 ? 7 : 0, 13, part === 0 ? 57 : part === 2 ? 57 : 64, 38);
      g.fillStyle(C.crimson, 1); g.fillRect(part === 0 ? 7 : 0, 27, part === 0 ? 57 : part === 2 ? 57 : 64, 10);
      g.fillStyle(C.gold, 1); g.fillRect(part === 0 ? 7 : 0, 27, part === 0 ? 57 : part === 2 ? 57 : 64, 1.5); g.fillRect(part === 0 ? 7 : 0, 35.5, part === 0 ? 57 : part === 2 ? 57 : 64, 1.5);
      for (const x of [20, 46]) for (const y of [19, 45]) {                                        // plates + goblets
        g.fillStyle(0xffffff, 1); g.fillCircle(x, y, 6); g.lineStyle(1, C.vein, 1); g.strokeCircle(x, y, 6);
        g.fillStyle(C.gold, 1); g.fillCircle(x + 9, y, 2.5);
      }
      if (part === 1) {                                                                            // candelabra + a roast
        g.fillStyle(C.gold, 1); g.fillCircle(20, 32, 5); for (const dx of [-5, 0, 5]) { g.fillStyle(0xfff8e1, 1); g.fillRect(20 + dx - 1, 25, 2, 6); }
        g.fillStyle(0xb0bec5, 1); g.fillEllipse(44, 32, 22, 13); g.fillStyle(0x8d4a1f, 1); g.fillEllipse(44, 32, 15, 8);
      } else { g.fillStyle(0xc62828, 1); g.fillCircle(32, 32, 3); g.fillCircle(36, 31, 3); g.fillStyle(0x7cb342, 1); g.fillCircle(34, 34, 2.5); }   // a fruit bowl
      // chairs (backs) poking out above and below
      for (const x of [20, 46]) { g.fillStyle(C.crimsonD, 1); g.fillRoundedRect(x - 7, 1, 14, 8, 2); g.fillRoundedRect(x - 7, 55, 14, 8, 2); g.fillStyle(C.gold, 1); g.fillRect(x - 7, 1, 14, 1.5); g.fillRect(x - 7, 61.5, 14, 1.5); }
    };
    tex('hp_tab0', (g) => table(g, 0)); tex('hp_tab1', (g) => table(g, 1)); tex('hp_tab2', (g) => table(g, 2));
    tex('hp_books', (g, r) => {                                 // bookcase against the wall
      g.fillStyle(0x000000, 0.2); g.fillRect(4, 8, 60, 56);
      g.fillStyle(C.woodD, 1); g.fillRect(2, 2, 60, 58); g.fillStyle(C.wood, 1); g.fillRect(5, 5, 54, 52);
      for (const y of [6, 24, 42]) {
        let x = 7;
        while (x < 56) {
          const w = 3 + Math.floor(r() * 4), cols = [C.crimson, C.navy, 0x2e7d32, C.goldD, 0x5d4037, 0x6a1b9a];
          g.fillStyle(cols[Math.floor(r() * cols.length)], 1); g.fillRect(x, y + 2 + r() * 3, w, 14);
          g.fillStyle(C.gold, 0.8); g.fillRect(x, y + 6, w, 1);
          x += w + 1;
        }
        g.fillStyle(C.woodD, 1); g.fillRect(5, y + 16, 54, 2);
      }
    });

    /* ---- kitchen obstacles ---- */
    const island = (g, part) => {                                  // oak island with a stainless steel top
      const x0 = part === 0 ? 4 : 0, x1 = part === 2 ? 60 : 64;
      g.fillStyle(0x000000, 0.18); g.fillRect(x0 + 3, 12, x1 - x0, 50);
      g.fillStyle(C.oakD, 1); g.fillRect(x0, 8, x1 - x0, 50);
      g.fillStyle(C.stainless, 1); g.fillRect(x0 + 2, 6, x1 - x0 - 4, 44);
      g.fillStyle(0xffffff, 0.45); g.fillRect(x0 + 2, 6, x1 - x0 - 4, 4);
      g.lineStyle(1, 0x90a4ae, 1); g.strokeRect(x0 + 2, 6, x1 - x0 - 4, 44);
      g.fillStyle(C.oak, 1); g.fillRect(x0, 50, x1 - x0, 8);                                       // oak front
      if (part === 0) {                                                                            // chopping board + veg
        g.fillStyle(0xd7a96b, 1); g.fillRoundedRect(14, 14, 34, 24, 3); g.lineStyle(1, 0xa47a44, 1); g.strokeRoundedRect(14, 14, 34, 24, 3);
        g.fillStyle(0xff7043, 1); g.fillRect(20, 20, 12, 4); g.fillRect(22, 27, 10, 4);            // carrots
        g.fillStyle(0x7cb342, 1); g.fillCircle(40, 24, 5);
        g.lineStyle(2, C.steelD, 1); g.lineBetween(30, 34, 44, 30);                                // knife
      } else if (part === 1) {                                                                     // copper pot + mixing bowl
        g.fillStyle(C.copperD, 1); g.fillCircle(22, 27, 13); g.fillStyle(C.copper, 1); g.fillCircle(22, 27, 11); g.fillStyle(C.copperL, 1); g.fillCircle(18, 23, 4);
        g.lineStyle(3, C.copperD, 1); g.lineBetween(33, 27, 42, 27);
        g.fillStyle(0xeceff1, 1); g.fillCircle(46, 22, 9); g.fillStyle(0xfff3e0, 1); g.fillCircle(46, 22, 6);
      } else {                                                                                     // bread + plates stack
        g.fillStyle(0xd7a35a, 1); g.fillEllipse(22, 24, 24, 13); g.lineStyle(1, 0xa1702d, 1); for (const dx of [-6, 0, 6]) g.lineBetween(22 + dx - 2, 19, 22 + dx + 2, 29);
        g.fillStyle(0xffffff, 1); g.fillCircle(42, 28, 9); g.lineStyle(1, C.vein, 1); g.strokeCircle(42, 28, 9); g.strokeCircle(42, 28, 6);
      }
    };
    tex('kt_isl0', (g) => island(g, 0)); tex('kt_isl1', (g) => island(g, 1)); tex('kt_isl2', (g) => island(g, 2));
    tex('kt_stove', (g) => {                                     // iron range: 4 burners, a pot, a steel rail
      g.fillStyle(0x000000, 0.2); g.fillRect(4, 8, 60, 56);
      g.fillStyle(0x263238, 1); g.fillRoundedRect(2, 2, 60, 58, 4);
      g.fillStyle(C.steel, 1); g.fillRect(2, 50, 60, 10); g.lineStyle(2, C.steelL, 1); g.lineBetween(6, 55, 58, 55);
      for (const [x, y] of [[18, 16], [44, 16], [18, 38], [44, 38]]) { g.lineStyle(2, 0x546e7a, 1); g.strokeCircle(x, y, 9); g.strokeCircle(x, y, 5); }
      g.fillStyle(0xff6d00, 0.5); g.fillCircle(18, 38, 7);
      g.fillStyle(C.copperD, 1); g.fillCircle(44, 16, 11); g.fillStyle(C.copper, 1); g.fillCircle(44, 16, 9); g.fillStyle(0xfff8e1, 0.6); g.fillCircle(44, 16, 5);
    });
    tex('kt_shelf', (g) => {                                     // oak shelf of copper pots
      g.fillStyle(0x000000, 0.18); g.fillRect(4, 8, 60, 54);
      g.fillStyle(C.oakD, 1); g.fillRect(2, 4, 60, 56); g.fillStyle(C.oak, 1); g.fillRect(5, 7, 54, 50);
      for (const y of [10, 34]) {
        for (const [x, w] of [[8, 14], [25, 12], [40, 16]]) { g.fillStyle(C.copperD, 1); g.fillRoundedRect(x, y + 2, w, 18, 3); g.fillStyle(C.copper, 1); g.fillRoundedRect(x + 1, y + 2, w - 2, 15, 3); g.fillStyle(C.copperL, 1); g.fillRect(x + 2, y + 4, 3, 10); }
        g.fillStyle(C.oakD, 1); g.fillRect(5, y + 21, 54, 3);
      }
    });
    tex('kt_sacks', (g) => {                                     // flour sacks
      g.fillStyle(0x000000, 0.15); g.fillEllipse(34, 40, 58, 44);
      for (const [x, y, s] of [[22, 26, 15], [42, 30, 14], [30, 44, 14]]) {
        g.fillStyle(0xe6dcc3, 1); g.fillCircle(x, y, s); g.lineStyle(1.5, 0xb5a582, 1); g.strokeCircle(x, y, s);
        g.fillStyle(0xb5a582, 1); g.fillRect(x - 4, y - s - 1, 8, 5);
        g.fillStyle(0x6d4c41, 0.6); g.fillRect(x - 6, y - 2, 12, 3);
      }
      g.fillStyle(0xffffff, 0.8); g.fillEllipse(48, 52, 14, 6);                                   // a little spilled flour
    });
    tex('kt_block', (g) => {                                     // butcher block with a cleaver and a ham
      g.fillStyle(0x000000, 0.2); g.fillRect(6, 10, 56, 52);
      g.fillStyle(0xa47a44, 1); g.fillRect(4, 6, 56, 52);
      g.lineStyle(1, 0x8a6235, 1); for (let x = 10; x < 60; x += 8) g.lineBetween(x, 6, x, 58);
      g.fillStyle(0xd84315, 1); g.fillEllipse(26, 30, 26, 18); g.fillStyle(0xffccbc, 1); g.fillEllipse(22, 28, 10, 8);
      g.fillStyle(0xeceff1, 1); g.fillRect(38, 16, 14, 12); g.fillStyle(0x4e342e, 1); g.fillRect(44, 28, 3, 14);
    });
    tex('kt_barrel', (g) => {                                    // barrel of apples
      g.fillStyle(0x000000, 0.18); g.fillEllipse(34, 38, 52, 46);
      g.fillStyle(C.wood, 1); g.fillCircle(32, 32, 22); g.lineStyle(3, C.ironD, 1); g.strokeCircle(32, 32, 22); g.strokeCircle(32, 32, 16);
      for (const [x, y] of [[26, 26], [36, 27], [30, 36], [40, 35], [24, 36], [33, 31]]) { g.fillStyle(0xc62828, 1); g.fillCircle(x, y, 5); g.fillStyle(0xff8a80, 1); g.fillCircle(x - 1.5, y - 1.5, 1.5); }
    });

    /* ---- armory obstacles ---- */
    tex('ar_rackS', (g) => {                                     // sword rack
      g.fillStyle(0x000000, 0.18); g.fillRect(4, 10, 60, 50);
      g.fillStyle(C.plankD, 1); g.fillRect(4, 8, 56, 8); g.fillRect(4, 46, 56, 8);
      g.fillStyle(C.plank, 1); g.fillRect(4, 8, 56, 5); g.fillRect(4, 46, 56, 5);
      for (let x = 12; x < 58; x += 12) {
        g.fillStyle(C.steelL, 1); g.fillRect(x - 2, 14, 4, 30); g.fillTriangle(x - 2, 14, x + 2, 14, x, 8);
        g.fillStyle(C.goldD, 1); g.fillRect(x - 6, 44, 12, 3); g.fillStyle(C.woodD, 1); g.fillRect(x - 1.5, 47, 3, 8);
      }
    });
    tex('ar_rackP', (g) => {                                     // spear / halberd rack
      g.fillStyle(0x000000, 0.18); g.fillRect(6, 8, 56, 54);
      g.fillStyle(C.plankD, 1); g.fillRect(4, 26, 56, 10); g.fillStyle(C.plank, 1); g.fillRect(4, 26, 56, 6);
      for (let x = 10; x < 60; x += 11) {
        g.lineStyle(3, C.woodL, 1); g.lineBetween(x, 6, x, 58);
        g.fillStyle(C.steelL, 1); g.fillTriangle(x - 4, 10, x + 4, 10, x, 0);
        if (x % 2) { g.fillStyle(C.steel, 1); g.fillTriangle(x, 10, x + 7, 14, x, 18); }
      }
    });
    tex('ar_armor', (g) => {                                     // plain armour stand (no pedestal finery)
      g.fillStyle(0x000000, 0.18); g.fillEllipse(34, 50, 44, 16);
      g.lineStyle(3, C.woodD, 1); g.lineBetween(32, 10, 32, 56); g.lineBetween(18, 56, 46, 56);
      g.fillStyle(C.iron, 1); g.fillRoundedRect(19, 22, 26, 22, 5); g.fillStyle(C.ironD, 1); g.fillRect(31, 22, 2, 22);
      g.fillStyle(C.steel, 1); g.fillCircle(32, 16, 9); g.fillStyle(C.ironD, 1); g.fillRect(26, 15, 12, 3);
      g.lineStyle(1.5, C.ironD, 1); g.strokeRoundedRect(19, 22, 26, 22, 5);
    });
    tex('ar_dummy', (g) => {                                     // straw training dummy with a target
      g.fillStyle(0x000000, 0.18); g.fillEllipse(34, 52, 40, 14);
      g.lineStyle(4, C.woodD, 1); g.lineBetween(32, 14, 32, 58); g.lineBetween(14, 26, 50, 26);
      g.fillStyle(0xd4b24c, 1); g.fillEllipse(32, 34, 26, 30); g.fillCircle(32, 12, 9);
      g.lineStyle(1, 0xa88a2a, 1); for (let k = 0; k < 6; k++) g.lineBetween(22 + k * 4, 22, 20 + k * 4, 46);
      g.fillStyle(0xffffff, 1); g.fillCircle(32, 34, 8); g.fillStyle(C.crimson, 1); g.fillCircle(32, 34, 5); g.fillStyle(0xffffff, 1); g.fillCircle(32, 34, 2);
      g.lineStyle(2, C.steelD, 1); g.lineBetween(40, 28, 48, 18);                                  // an arrow stuck in it
    });
    tex('ar_crate', (g) => {
      g.fillStyle(0x000000, 0.18); g.fillRect(8, 12, 54, 50);
      g.fillStyle(C.plank, 1); g.fillRect(4, 6, 54, 52); g.lineStyle(3, C.plankD, 1); g.strokeRect(4, 6, 54, 52);
      g.lineBetween(4, 6, 58, 58); g.lineBetween(58, 6, 4, 58);
      g.fillStyle(C.ironD, 1); for (const [x, y] of [[7, 9], [55, 9], [7, 55], [55, 55]]) g.fillCircle(x, y, 2);
    });
    tex('ar_barrel', (g) => {                                    // barrel of arrows
      g.fillStyle(0x000000, 0.18); g.fillEllipse(34, 38, 52, 46);
      g.fillStyle(C.plank, 1); g.fillCircle(32, 32, 22); g.lineStyle(3, C.ironD, 1); g.strokeCircle(32, 32, 22); g.strokeCircle(32, 32, 15);
      for (let k = 0; k < 9; k++) { const a = k * 0.7, x = 32 + Math.cos(a) * (k % 3) * 5, y = 32 + Math.sin(a) * (k % 3) * 5; g.fillStyle(0xffffff, 1); g.fillTriangle(x - 3, y, x + 3, y, x, y - 6); g.fillStyle(C.crimson, 1); g.fillCircle(x, y + 1, 1.5); }
    });
    tex('ar_anvil', (g) => {
      g.fillStyle(0x000000, 0.2); g.fillEllipse(34, 44, 56, 26);
      g.fillStyle(C.woodD, 1); g.fillRect(16, 30, 32, 26);                                        // stump
      g.fillStyle(C.ironD, 1); g.fillRect(12, 18, 36, 14); g.fillTriangle(48, 18, 60, 22, 48, 28); g.fillRect(22, 30, 16, 6);
      g.fillStyle(C.iron, 1); g.fillRect(12, 18, 36, 5);
      g.lineStyle(3, C.woodL, 1); g.lineBetween(10, 50, 26, 40); g.fillStyle(C.ironD, 1); g.fillRect(6, 46, 10, 8);   // hammer
    });
    tex('ar_forge', (g) => {                                     // stone forge with glowing coals
      g.fillStyle(0x000000, 0.22); g.fillRect(4, 8, 60, 56);
      g.fillStyle(C.greyD, 1); g.fillRoundedRect(2, 2, 60, 60, 8); g.fillStyle(C.grey, 1); g.fillRoundedRect(6, 6, 52, 52, 6);
      g.fillStyle(0x3e2723, 1); g.fillRoundedRect(14, 14, 36, 36, 5);
      g.fillStyle(0xff6d00, 1); g.fillCircle(26, 28, 7); g.fillCircle(38, 34, 6); g.fillStyle(0xffd180, 1); g.fillCircle(30, 32, 5); g.fillCircle(36, 26, 3);
      g.lineStyle(3, C.ironD, 1); g.lineBetween(46, 44, 58, 56);                                  // tongs
    });
    tex('ar_shields', (g) => {                                   // a pile of shields
      g.fillStyle(0x000000, 0.18); g.fillEllipse(34, 40, 56, 46);
      for (const [x, y, c] of [[24, 26, C.navy], [42, 30, C.crimson], [30, 44, C.iron]]) {
        g.fillStyle(c, 1); g.fillCircle(x, y, 13); g.lineStyle(3, C.steelD, 1); g.strokeCircle(x, y, 13);
        g.fillStyle(C.steel, 1); g.fillCircle(x, y, 4);
      }
    });
  },

  /* ================= floors ================= */
  // carpet lanes: the cross through the doors that this room actually has
  carpets(room, W, H, T) {
    const d = (room && room.doors) || {}, out = [];
    if (d.left || d.right || !(d.up || d.down)) out.push({ horiz: true, x: 0, y: H / 2 - T, w: W, h: T * 2 - 8 });
    if (d.up || d.down) out.push({ horiz: false, x: W / 2 - T + 4, y: 0, w: T * 2 - 8, h: H });
    return out;
  },

  hallFloor(scene, g, W, H, room) {
    const C = HP_COL, T = 64, rnd = scene.floorRandom(W, H);
    for (let y = 0, row = 0; y < H; y += T, row++) for (let x = 0, col = 0; x < W; x += T, col++) {   // polished marble slabs
      g.fillStyle((row + col) % 2 ? C.marble : C.marble2, 1); g.fillRect(x, y, T, T);
      g.lineStyle(1, C.vein, 0.7);                                                                    // veins
      const vx = x + rnd() * T, vy = y + rnd() * T;
      g.beginPath(); g.moveTo(vx, vy); g.lineTo(vx + 14 - rnd() * 10, vy + 10 + rnd() * 8); g.lineTo(vx + 22 - rnd() * 16, vy + 24 + rnd() * 6); g.strokePath();
    }
    g.lineStyle(1.5, C.grout, 1);
    for (let y = 0; y <= H; y += T) g.lineBetween(0, y, W, y);
    for (let x = 0; x <= W; x += T) g.lineBetween(x, 0, x, H);
    g.fillStyle(C.gold, 0.5); for (let y = T; y < H; y += T) for (let x = T; x < W; x += T) g.fillRect(x - 3, y - 3, 6, 6);   // little gold inlays
    if (room && room.chess) return;                                                                 // the Chess Board: plain marble under the board
    // light shafts from the tall windows (top wall)
    for (const wx of HPArt.windowXs(W, T, room)) {
      g.fillStyle(0xfff6d5, 0.22);
      g.fillPoints([{ x: wx - 16, y: T }, { x: wx + 16, y: T }, { x: wx + 46, y: T + T * 3.4 }, { x: wx - 4, y: T + T * 3.4 }], true);
      g.fillStyle(0xfff6d5, 0.11);
      g.fillPoints([{ x: wx - 22, y: T }, { x: wx + 22, y: T }, { x: wx + 70, y: T + T * 4.6 }, { x: wx - 10, y: T + T * 4.6 }], true);
    }
    // crimson carpets with gold trim and a diamond pattern
    for (const c of HPArt.carpets(room, W, H, T)) {
      g.fillStyle(C.crimsonD, 1); g.fillRect(c.x, c.y, c.w, c.h);
      g.fillStyle(C.crimson, 1); g.fillRect(c.x + (c.horiz ? 0 : 6), c.y + (c.horiz ? 6 : 0), c.w - (c.horiz ? 0 : 12), c.h - (c.horiz ? 12 : 0));
      g.fillStyle(C.gold, 1);
      if (c.horiz) { g.fillRect(c.x, c.y + 8, c.w, 3); g.fillRect(c.x, c.y + c.h - 11, c.w, 3); }
      else { g.fillRect(c.x + 8, c.y, 3, c.h); g.fillRect(c.x + c.w - 11, c.y, 3, c.h); }
      g.fillStyle(C.goldD, 0.55);
      const len = c.horiz ? c.w : c.h, mid = c.horiz ? c.y + c.h / 2 : c.x + c.w / 2;
      for (let k = 24; k < len; k += 48) {
        const p = (c.horiz ? c.x : c.y) + k;
        if (c.horiz) g.fillPoints([{ x: p, y: mid - 14 }, { x: p + 12, y: mid }, { x: p, y: mid + 14 }, { x: p - 12, y: mid }], true);
        else g.fillPoints([{ x: mid - 14, y: p }, { x: mid, y: p + 12 }, { x: mid + 14, y: p }, { x: mid, y: p - 12 }], true);
      }
    }
    // the crest where the carpets cross (or in the middle)
    g.fillStyle(C.gold, 1); g.fillCircle(W / 2, H / 2, 30); g.fillStyle(C.crimsonD, 1); g.fillCircle(W / 2, H / 2, 25);
    g.fillStyle(C.goldL, 1);
    const crown = [[-14, 8], [-14, -4], [-8, 2], [0, -12], [8, 2], [14, -4], [14, 8]].map(([x, y]) => ({ x: W / 2 + x, y: H / 2 + y }));
    g.fillPoints(crown, true);
    g.lineStyle(2, C.gold, 1); g.strokeCircle(W / 2, H / 2, 20);
  },

  kitchenFloor(scene, g, W, H, room) {
    const C = HP_COL, rnd = scene.floorRandom(W, H), S = 32;
    for (let y = 0, r = 0; y < H; y += S, r++) for (let x = 0, c = 0; x < W; x += S, c++) {          // cream / slate checker
      g.fillStyle((r + c) % 2 ? C.checkA : C.checkB, 1); g.fillRect(x, y, S, S);
    }
    g.lineStyle(1, 0x4a4f4c, 0.35);
    for (let y = 0; y <= H; y += S) g.lineBetween(0, y, W, y);
    for (let x = 0; x <= W; x += S) g.lineBetween(x, 0, x, H);
    g.fillStyle(0xffffff, 0.06); for (let y = 0; y < H; y += S) for (let x = 0; x < W; x += S) g.fillRect(x + 2, y + 2, S - 4, 4);   // shine
    for (let k = 0; k < Math.floor(W * H / 30000); k++) {                                             // flour, peelings, a puddle
      const x = rnd() * W, y = rnd() * H, v = rnd();
      if (v < 0.4) { g.fillStyle(0xffffff, 0.5); g.fillEllipse(x, y, 20 + rnd() * 20, 8 + rnd() * 6); }
      else if (v < 0.7) { g.fillStyle(0xff7043, 0.8); g.fillRect(x, y, 6, 2); g.fillStyle(0x7cb342, 0.8); g.fillRect(x + 8, y + 3, 5, 2); }
      else { g.fillStyle(0x90a4ae, 0.25); g.fillEllipse(x, y, 40, 16); }
    }
    // rubber mats in front of the hearth
    g.fillStyle(0x3e2723, 0.55); for (const hx of HPArt.hearthXs(W, 64, room)) g.fillRect(hx - 44, 64 + 4, 88, 22);
  },

  armoryFloor(scene, g, W, H, room) {
    const C = HP_COL, rnd = scene.floorRandom(W, H), T = 64;
    for (let y = 0; y < H; y += 40) {                                                                 // uneven flagstones
      let x = -rnd() * 30;
      while (x < W) {
        const w = 40 + rnd() * 40, v = rnd();
        g.fillStyle(v < 0.4 ? 0x9e968a : v < 0.75 ? 0x958d81 : 0xa8a094, 1); g.fillRoundedRect(x + 2, y + 2, w - 4, 36, 4);
        g.fillStyle(0x000000, 0.08); g.fillRect(x + 2, y + 32, w - 4, 4);
        x += w;
      }
    }
    // a plank walkway along the lanes
    for (const c of HPArt.carpets(room, W, H, T)) {
      g.fillStyle(C.plankD, 1); g.fillRect(c.x, c.y, c.w, c.h);
      g.fillStyle(C.plank, 1);
      if (c.horiz) for (let y = c.y + 2; y < c.y + c.h - 4; y += 15) g.fillRect(c.x, y, c.w, 13);
      else for (let x = c.x + 2; x < c.x + c.w - 4; x += 15) g.fillRect(x, c.y, 13, c.h);
      g.fillStyle(C.ironD, 0.8);
      if (c.horiz) for (let x = 20; x < c.w; x += 64) for (let y = c.y + 8; y < c.y + c.h; y += 15) g.fillCircle(c.x + x, y, 1.5);
      else for (let y = 20; y < c.h; y += 64) for (let x = c.x + 8; x < c.x + c.w; x += 15) g.fillCircle(x, c.y + y, 1.5);
    }
    for (let k = 0; k < Math.floor(W * H / 14000); k++) {                                             // straw, filings, soot
      const x = rnd() * W, y = rnd() * H, v = rnd();
      if (v < 0.45) { g.lineStyle(1.5, 0xc9a94a, 0.7); g.lineBetween(x, y, x + 8, y - 2); g.lineBetween(x + 2, y + 3, x + 9, y + 2); }
      else if (v < 0.7) { g.fillStyle(0x37474f, 0.5); g.fillCircle(x, y, 1.5); g.fillCircle(x + 4, y + 2, 1); }
      else { g.fillStyle(0x263238, 0.12); g.fillEllipse(x, y, 40 + rnd() * 30, 18); }
    }
  },

  /* ================= wall decorations (static, over the walls) ================= */
  // where the tall windows / banners / hearths go on the top wall (skipping the door gap)
  topSlots(W, T, room, every) {
    const out = [], up = room && room.doors && room.doors.up;
    for (let x = T * 1.5; x < W - T; x += every) { if (up && Math.abs(x - W / 2) < T * 1.9) continue; out.push(x); }
    return out;
  },
  windowXs(W, T, room) { return HPArt.topSlots(W, T, room, T * 2).filter((x, i) => i % 2 === 0); },
  hearthXs(W, T, room) {
    const up = room && room.doors && room.doors.up;
    return up ? [W / 2 - T * 3.5, W / 2 + T * 3.5].filter((x) => x > T * 2 && x < W - T * 2) : [W / 2];
  },

  // returns the flame spots (for the flicker layer)
  hallDeco(g, top, W, H, T, room) {
    const C = HP_COL, flames = [];
    // a darker lip where the walls meet the floor
    g.lineStyle(4, C.shadow, 0.5); g.strokeRect(T - 2, T - 2, W - 2 * T + 4, H - 2 * T + 4);
    g.lineStyle(1.5, C.gold, 0.8); g.strokeRect(T - 5, T - 5, W - 2 * T + 10, H - 2 * T + 10);
    const slots = HPArt.topSlots(W, T, room, T * 2);
    slots.forEach((x, i) => {
      if (i % 2 === 0) {                                                                          // tall arched window
        g.fillStyle(C.goldD, 1); g.fillRoundedRect(x - 19, 3, 38, T + 2, { tl: 19, tr: 19, bl: 2, br: 2 });
        g.fillStyle(C.sky, 1); g.fillRoundedRect(x - 15, 7, 30, T - 4, { tl: 15, tr: 15, bl: 0, br: 0 });
        g.fillStyle(C.skyL, 1); g.fillRoundedRect(x - 15, 7, 30, (T - 4) * 0.45, { tl: 15, tr: 15, bl: 0, br: 0 });
        g.lineStyle(2, C.goldD, 1); g.lineBetween(x, 8, x, T + 2); g.lineBetween(x - 15, T * 0.55, x + 15, T * 0.55);
        g.fillStyle(0xffffff, 0.45); g.fillTriangle(x - 12, 14, x - 4, 14, x - 12, 30);
        g.fillStyle(C.stone3, 1); g.fillRect(x - 21, T + 1, 42, 5);                               // sill
      } else {                                                                                    // crimson + gold banner
        g.fillStyle(C.goldD, 1); g.fillRect(x - 20, 4, 40, 5); g.fillCircle(x - 21, 6.5, 3.5); g.fillCircle(x + 21, 6.5, 3.5);
        g.fillStyle(C.crimsonD, 1); g.fillRect(x - 16, 9, 32, T + 16);
        g.fillStyle(C.crimson, 1); g.fillRect(x - 14, 9, 28, T + 16);
        g.fillTriangle(x - 16, T + 25, x, T + 25, x - 16, T + 40); g.fillTriangle(x + 16, T + 25, x, T + 25, x + 16, T + 40);   // swallowtail
        g.fillStyle(C.crimsonD, 1); g.fillTriangle(x - 16, T + 25, x - 16, T + 40, x - 12, T + 25); g.fillTriangle(x + 16, T + 25, x + 16, T + 40, x + 12, T + 25);
        g.fillStyle(C.gold, 1); g.fillRect(x - 14, 11, 2, T + 14); g.fillRect(x + 12, 11, 2, T + 14);
        const cy = T * 0.55;                                                                      // crown + shield emblem
        g.fillStyle(C.goldL, 1); g.fillPoints([{ x: x - 8, y: cy - 2 }, { x: x - 8, y: cy - 10 }, { x: x - 4, y: cy - 6 }, { x: x, y: cy - 13 }, { x: x + 4, y: cy - 6 }, { x: x + 8, y: cy - 10 }, { x: x + 8, y: cy - 2 }], true);
        g.fillStyle(C.gold, 1); g.fillPoints([{ x: x - 7, y: cy + 1 }, { x: x + 7, y: cy + 1 }, { x: x + 7, y: cy + 10 }, { x: x, y: cy + 17 }, { x: x - 7, y: cy + 10 }], true);
        g.fillStyle(C.crimsonD, 1); g.fillRect(x - 1, cy + 3, 2, 11); g.fillRect(x - 5, cy + 7, 10, 2);
      }
    });
    // side walls: pilasters, small crimson tapestries and candle sconces
    const doorSide = (x, y) => room && room.doors && ((x < W / 2 && room.doors.left) || (x > W / 2 && room.doors.right)) && Math.abs(y - H / 2) < T * 1.4;
    for (const x of [T * 0.5, W - T * 0.5]) {
      for (let y = T * 1.25; y < H - T; y += T * 2.2) {                                          // pilasters
        if (doorSide(x, y)) continue;
        g.fillStyle(C.shadow, 0.35); g.fillRect(x - 13, y - 9, 28, 20);
        g.fillStyle(C.stone3, 1); g.fillRect(x - 14, y - 10, 28, 20); g.fillStyle(C.gold, 1); g.fillRect(x - 14, y - 10, 28, 3); g.fillRect(x - 14, y + 7, 28, 3);
        g.lineStyle(1, C.vein, 1); for (let k = -8; k <= 8; k += 4) g.lineBetween(x + k, y - 7, x + k, y + 7);
      }
      for (let y = T * 2.35; y < H - T * 1.2; y += T * 2.2) {                                    // sconces / tapestries alternate
        if (doorSide(x, y)) continue;
        if (Math.round(y / T) % 2) {
          g.fillStyle(C.goldD, 1); g.fillRect(x - 10, y - 2, 20, 4); g.fillCircle(x, y + 4, 5);
          for (const dx of [-8, 0, 8]) { g.fillStyle(0xfff8e1, 1); g.fillRect(x + dx - 2, y - 12, 4, 10); flames.push({ x: x + dx, y: y - 14, s: 0.8 }); }
        } else {
          g.fillStyle(C.goldD, 1); g.fillRect(x - 12, y - 22, 24, 3);
          g.fillStyle(C.crimson, 1); g.fillRect(x - 9, y - 19, 18, 34); g.fillTriangle(x - 9, y + 15, x + 9, y + 15, x, y + 23);
          g.fillStyle(C.gold, 1); g.fillCircle(x, y - 4, 4); g.fillRect(x - 9, y - 19, 18, 2);
        }
      }
    }
    // the bottom wall: a gold dentil trim, little shields between the windows' columns
    for (let x = T; x < W - T; x += 12) { g.fillStyle(C.gold, 0.9); g.fillRect(x, H - T + 3, 6, 4); }
    for (const x of HPArt.topSlots(W, T, { doors: { up: room && room.doors && room.doors.down } }, T * 3)) {
      const y = H - T * 0.45;
      g.fillStyle(C.crimson, 1); g.fillPoints([{ x: x - 9, y: y - 10 }, { x: x + 9, y: y - 10 }, { x: x + 9, y: y + 2 }, { x: x, y: y + 10 }, { x: x - 9, y: y + 2 }], true);
      g.lineStyle(2, C.gold, 1); g.strokePoints([{ x: x - 9, y: y - 10 }, { x: x + 9, y: y - 10 }, { x: x + 9, y: y + 2 }, { x: x, y: y + 10 }, { x: x - 9, y: y + 2 }], true);
      g.fillStyle(C.goldL, 1); g.fillCircle(x, y - 2, 3);
    }
    // chandeliers (thin, on top: they never hide a fight)
    const chand = W > 16 * T ? [[W / 2 - T * 3, H / 2 - T * 1.2], [W / 2 + T * 3, H / 2 + T * 1.2]] : [[W / 2, H / 2 - T * 1.4]];
    for (const [cx, cy] of chand) {
      top.fillStyle(0xffe082, 0.1); top.fillCircle(cx, cy, 70);
      top.lineStyle(3, C.gold, 0.85); top.strokeCircle(cx, cy, 24);
      top.lineStyle(1.5, C.goldD, 0.85); top.strokeCircle(cx, cy, 12);
      for (let k = 0; k < 8; k++) {
        const a = k * Math.PI / 4, x = cx + Math.cos(a) * 24, y = cy + Math.sin(a) * 24;
        top.lineStyle(1.5, C.goldD, 0.85); top.lineBetween(cx + Math.cos(a) * 12, cy + Math.sin(a) * 12, x, y);
        top.fillStyle(0xfff8e1, 0.95); top.fillRect(x - 1.5, y - 5, 3, 5);
        flames.push({ x: x, y: y - 7, s: 0.6, top: true });
      }
      top.fillStyle(C.gold, 0.9); top.fillCircle(cx, cy, 5);
    }
    return flames;
  },

  kitchenDeco(g, top, W, H, T, room) {
    const C = HP_COL, flames = [];
    g.lineStyle(4, 0xbdb6a8, 0.6); g.strokeRect(T - 2, T - 2, W - 2 * T + 4, H - 2 * T + 4);
    // the copper rail along the top wall, pans of every size hanging from it
    g.lineStyle(3, C.copperD, 1); g.lineBetween(T * 0.6, 14, W - T * 0.6, 14);
    const up = room && room.doors && room.doors.up;
    for (let x = T * 0.9, k = 0; x < W - T * 0.8; x += 30 + (k % 3) * 8, k++) {
      if (up && Math.abs(x - W / 2) < T * 1.7) continue;
      const r = 9 + (k * 7) % 8, y = 22 + r;
      g.lineStyle(2, C.copperD, 1); g.lineBetween(x, 14, x, y - r - 4);
      g.fillStyle(C.copperD, 1); g.fillRect(x - 2, y - r - 8, 4, 8);
      g.fillStyle(C.copperD, 1); g.fillCircle(x, y, r + 1.5); g.fillStyle(C.copper, 1); g.fillCircle(x, y, r);
      g.fillStyle(C.copperL, 1); g.fillCircle(x - r * 0.35, y - r * 0.35, r * 0.35);
    }
    // the arched hearth(s): stone arch, hood, fire
    for (const hx of HPArt.hearthXs(W, T, room)) {
      g.fillStyle(0xd6cdbd, 1); g.fillRoundedRect(hx - 52, 0, 104, T + 6, { tl: 0, tr: 0, bl: 4, br: 4 });
      g.fillStyle(0x2b2420, 1); g.fillRoundedRect(hx - 40, 10, 80, T - 4, { tl: 40, tr: 40, bl: 0, br: 0 });
      g.lineStyle(1, 0x5d5348, 1); for (let x = hx - 34; x < hx + 34; x += 8) g.lineBetween(x, 14, x, 28);   // the extractor grille
      g.fillStyle(C.steel, 1); g.fillRect(hx - 36, T - 12, 72, 10);                                // a steel range under the hood
      g.fillStyle(0xff6d00, 0.5); g.fillEllipse(hx, T - 16, 50, 12);
      flames.push({ x: hx - 14, y: T - 18, s: 1.2 }, { x: hx + 2, y: T - 19, s: 1.4 }, { x: hx + 16, y: T - 18, s: 1.1 });
    }
    // shelves of copper pots + jars on the side walls
    for (const x of [T * 0.5, W - T * 0.5]) for (let y = T * 1.6; y < H - T; y += T * 1.8) {
      if (room && room.doors && ((x < W / 2 && room.doors.left) || (x > W / 2 && room.doors.right)) && Math.abs(y - H / 2) < T * 1.4) continue;
      g.fillStyle(C.oakD, 1); g.fillRect(x - 12, y - 26, 24, 52);
      for (let k = 0; k < 4; k++) {
        const yy = y - 22 + k * 12;
        if (k % 2) { g.fillStyle(C.copper, 1); g.fillRoundedRect(x - 9, yy, 18, 9, 2); g.fillStyle(C.copperL, 1); g.fillRect(x - 7, yy + 1, 3, 6); }
        else { for (const [dx, c] of [[-6, 0x8bc34a], [0, 0xffb300], [6, 0xe53935]]) { g.fillStyle(c, 0.9); g.fillRect(x + dx - 2, yy + 1, 4, 8); } }
      }
    }
    // a station clock on the top wall
    const cx = W - T * 2.2;
    g.fillStyle(0xd6cdbd, 1); g.fillRoundedRect(cx - 14, 2, 28, 34, 4); g.fillStyle(0xffffff, 1); g.fillCircle(cx, 18, 11);
    g.lineStyle(1.5, 0x263238, 1); g.strokeCircle(cx, 18, 11); g.lineBetween(cx, 18, cx, 10); g.lineBetween(cx, 18, cx + 6, 20);
    // a couple of hanging lamps
    for (const lx of [W * 0.3, W * 0.7]) { top.lineStyle(1, 0x37474f, 0.6); top.lineBetween(lx, T, lx, H * 0.35); top.fillStyle(0xfff3c4, 0.14); top.fillCircle(lx, H * 0.35 + 6, 46); top.fillStyle(0x37474f, 0.8); top.fillTriangle(lx - 10, H * 0.35 + 8, lx + 10, H * 0.35 + 8, lx, H * 0.35 - 4); }
    return flames;
  },

  armoryDeco(g, top, W, H, T, room) {
    const C = HP_COL, flames = [];
    g.lineStyle(4, 0x3e3a35, 0.6); g.strokeRect(T - 2, T - 2, W - 2 * T + 4, H - 2 * T + 4);
    const slots = HPArt.topSlots(W, T, room, T * 1.6);
    slots.forEach((x, i) => {
      const k = i % 3;
      if (k === 0) {                                                                              // mounted round shield + crossed swords
        g.lineStyle(3, C.steelL, 1); g.lineBetween(x - 20, 6, x + 20, T - 4); g.lineBetween(x + 20, 6, x - 20, T - 4);
        g.fillStyle(C.goldD, 1); g.fillRect(x - 24, T - 10, 8, 4); g.fillRect(x + 16, T - 10, 8, 4);
        g.fillStyle(C.navy, 1); g.fillCircle(x, T * 0.45, 16); g.lineStyle(3, C.steelD, 1); g.strokeCircle(x, T * 0.45, 16);
        g.fillStyle(C.steel, 1); g.fillCircle(x, T * 0.45, 5);
      } else if (k === 1) {                                                                       // plain navy banner (no gold finery)
        g.fillStyle(C.woodD, 1); g.fillRect(x - 18, 4, 36, 4);
        g.fillStyle(C.navyD, 1); g.fillRect(x - 14, 8, 28, T + 6); g.fillTriangle(x - 14, T + 14, x + 14, T + 14, x, T + 26);
        g.fillStyle(0xcfd8dc, 1); g.fillPoints([{ x: x - 6, y: T * 0.35 }, { x: x + 6, y: T * 0.35 }, { x: x + 6, y: T * 0.65 }, { x: x, y: T * 0.8 }, { x: x - 6, y: T * 0.65 }], true);
      } else {                                                                                    // heater shield + a spear
        g.lineStyle(3, C.woodL, 1); g.lineBetween(x - 22, T - 2, x + 22, 6); g.fillStyle(C.steelL, 1); g.fillTriangle(x + 22, 6, x + 16, 12, x + 26, 12);
        g.fillStyle(C.crimsonD, 1); g.fillPoints([{ x: x - 12, y: 10 }, { x: x + 12, y: 10 }, { x: x + 12, y: 30 }, { x: x, y: 42 }, { x: x - 12, y: 30 }], true);
        g.lineStyle(2, C.steelD, 1); g.strokePoints([{ x: x - 12, y: 10 }, { x: x + 12, y: 10 }, { x: x + 12, y: 30 }, { x: x, y: 42 }, { x: x - 12, y: 30 }], true);
      }
    });
    // torches on the side walls + hanging chains
    for (const x of [T * 0.5, W - T * 0.5]) for (let y = T * 1.8; y < H - T; y += T * 2.4) {
      if (room && room.doors && ((x < W / 2 && room.doors.left) || (x > W / 2 && room.doors.right)) && Math.abs(y - H / 2) < T * 1.4) continue;
      g.fillStyle(C.woodD, 1); g.fillRect(x - 3, y - 4, 6, 16); g.fillStyle(C.ironD, 1); g.fillRect(x - 6, y - 6, 12, 4);
      flames.push({ x: x, y: y - 10, s: 1.3 });
    }
    for (const x of [W * 0.25, W * 0.75]) { top.lineStyle(2, C.ironD, 0.55); for (let k = 0; k < 7; k++) top.strokeEllipse(x, T + k * 7, k % 2 ? 3 : 5, k % 2 ? 5 : 3); }
    return flames;
  },

  // doorways: stone columns + a gold arch (halls), a tiled frame (kitchen), heavy timber (armory)
  doorFrames(g, W, H, T, room, style) {
    const C = HP_COL, d = (room && room.doors) || {}, mc = Math.floor(W / T / 2), mr = Math.floor(H / T / 2);
    const post = (x, y, vert) => {
      if (style === 'armory') { g.fillStyle(C.plankD, 1); g.fillRect(x - 7, y - 7, 14, 14); g.fillStyle(C.ironD, 1); g.fillCircle(x, y, 3); return; }
      if (style === 'royalKitchen') { g.fillStyle(0xd6cdbd, 1); g.fillRect(x - 8, y - 8, 16, 16); g.lineStyle(1.5, 0xa89f8e, 1); g.strokeRect(x - 8, y - 8, 16, 16); return; }
      g.fillStyle(C.shadow, 0.4); g.fillCircle(x + 2, y + 2, 11);
      g.fillStyle(C.stone3, 1); g.fillCircle(x, y, 11); g.lineStyle(3, C.gold, 1); g.strokeCircle(x, y, 11); g.fillStyle(0xffffff, 0.5); g.fillCircle(x - 3, y - 3, 4);
    };
    const beam = (x1, y1, x2, y2) => {
      const col = style === 'armory' ? C.plank : style === 'royalKitchen' ? 0xd6cdbd : C.goldD;
      g.lineStyle(style === 'highpeak' ? 4 : 6, col, 1); g.lineBetween(x1, y1, x2, y2);
      if (style === 'highpeak') { g.lineStyle(1.5, C.goldL, 1); g.lineBetween(x1, y1, x2, y2); }
    };
    if (d.up)    { const x0 = (mc - 1) * T, x1 = (mc + 2) * T; beam(x0, 6, x1, 6); post(x0, T - 6); post(x1, T - 6); }
    if (d.down)  { const x0 = (mc - 1) * T, x1 = (mc + 2) * T; beam(x0, H - 6, x1, H - 6); post(x0, H - T + 6); post(x1, H - T + 6); }
    if (d.left)  { const y0 = (mr - 1) * T, y1 = (mr + 1) * T; beam(6, y0, 6, y1); post(T - 6, y0); post(T - 6, y1); }
    if (d.right) { const y0 = (mr - 1) * T, y1 = (mr + 1) * T; beam(W - 6, y0, W - 6, y1); post(W - T + 6, y0); post(W - T + 6, y1); }
  },

  // per frame: dust motes in the light shafts, steam over the ranges, sparks from the forge
  drawAnim(g, A, now) {
    if (!A) return;
    const T = 64;
    for (const wx of A.shafts) for (let k = 0; k < 9; k++) {
      const ph = ((now / 9000) + k * 0.113 + (wx % 97) / 97) % 1, depth = (k * 37 % 10) / 10;
      const y = T + 10 + ph * T * 3.2, x = wx + (y - T) * 0.38 + Math.sin(now / 1300 + k) * 10 - 10 + depth * 20;
      g.fillStyle(0xfff8e1, 0.55 * Math.sin(ph * Math.PI)); g.fillCircle(x, y, 1.2 + depth);
    }
    for (const st of A.steam) for (let k = 0; k < 3; k++) {
      const ph = ((now / 1800) + k / 3 + st.seed) % 1;
      g.fillStyle(0xffffff, 0.35 * (1 - ph)); g.fillCircle(st.x + Math.sin(now / 400 + k + st.seed * 6) * 5, st.y - ph * 34, 5 + ph * 9);
    }
    for (const f of A.sparks) for (let k = 0; k < 6; k++) {
      const ph = ((now / 700) + k / 6 + f.seed) % 1, a = -Math.PI / 2 + (k - 2.5) * 0.35;
      g.fillStyle(k % 2 ? 0xffd180 : 0xff6d00, 1 - ph); g.fillCircle(f.x + Math.cos(a) * ph * 30, f.y + Math.sin(a) * ph * 34 + ph * ph * 16, 1.8);
    }
  },

  // per frame: flames flicker
  drawFlames(g, flames, now) {
    for (let i = 0; i < flames.length; i++) {
      const f = flames[i], k = 0.8 + 0.2 * Math.sin(now / 70 + i * 1.7), s = f.s * k;
      g.fillStyle(0xffb300, 0.22); g.fillCircle(f.x, f.y, 9 * s);
      g.fillStyle(0xff8f00, 0.95); g.fillTriangle(f.x - 3.5 * s, f.y + 2, f.x + 3.5 * s, f.y + 2, f.x, f.y - 9 * s);
      g.fillStyle(0xfff59d, 1); g.fillTriangle(f.x - 1.6 * s, f.y + 2, f.x + 1.6 * s, f.y + 2, f.x, f.y - 4.5 * s);
    }
  }
};
