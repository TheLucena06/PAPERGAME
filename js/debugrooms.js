/* debugrooms.js  (Test Dungeon add-on, owner's request)
   Room tab, "Rooms from other levels":
   - Shape: every special room shape the levels can make (Necrotery halls / galleries / crosses, small catacomb,
     Bone Catacomb, Market rooms + brawl, each Prison layout + big + brawl). Picking one also switches the section
     so the room has the right look and enemies. Brawls start right away.
   - Ending room: any themed ending room (its waves), started right away.
   Loaded after debug.js (it adds to TestPanel.buildRoom) and before main.js (DebugRoomsMixin). */

const TEST_SHAPES = [
  { id: '', name: 'Standard' },
  { id: 'necroHall', name: 'Necrotery hall', sec: 'necrotery', make: (r) => NecroRooms.hall(r) },
  { id: 'necroGallery', name: 'Necrotery gallery', sec: 'necrotery', make: (r) => NecroRooms.gallery(r) },
  { id: 'necroCross', name: 'Necrotery cross', sec: 'necrotery', make: (r) => NecroRooms.cross(r) },
  { id: 'smallCatacomb', name: 'Small catacomb', sec: 'necrotery', make: (r) => { CatacombGen.layout(r, CATA_RULES.smallCols, CATA_RULES.smallRows); r.small = true; r.budgetMul = CATA_RULES.smallBudget; } },
  { id: 'boneCatacomb', name: 'Bone Catacomb room', sec: 'necrotery', make: (r) => CatacombGen.layout(r, 15, 10) },
  { id: 'market', name: 'Market room', sec: 'town', make: (r) => TownGen.market(r, TOWN_RULES.roomCols, TOWN_RULES.roomRows, false) },
  { id: 'marketBig', name: 'Market room (big)', sec: 'town', make: (r) => TownGen.market(r, TOWN_RULES.largeCols, TOWN_RULES.largeRows, false) },
  { id: 'marketBrawl', name: 'Market brawl', sec: 'town', make: (r) => { TownGen.market(r, BRAWL_TYPES.market.cols, BRAWL_TYPES.market.rows, true); r.brawl = 'market'; r.testFight = true; } },
  { id: 'prisonTB', name: 'Prison: cells top/bottom', sec: 'prison', make: (r) => TownGen.prison(r, 15, 10, false, 'cellsTB') },
  { id: 'prisonLR', name: 'Prison: cells left/right', sec: 'prison', make: (r) => TownGen.prison(r, 15, 10, false, 'cellsLR') },
  { id: 'prisonHall', name: 'Prison: pillar hall', sec: 'prison', make: (r) => TownGen.prison(r, 15, 10, false, 'hall') },
  { id: 'prisonPens', name: 'Prison: pens', sec: 'prison', make: (r) => TownGen.prison(r, 15, 10, false, 'pens') },
  { id: 'prisonBlock', name: 'Prison: cells + pillars', sec: 'prison', make: (r) => TownGen.prison(r, 15, 10, false, 'block') },
  { id: 'prisonBig', name: 'Prison room (big)', sec: 'prison', make: (r) => TownGen.prison(r, TOWN_RULES.largeCols, TOWN_RULES.largeRows, false) },
  // crumble.js engine tests (Crumbling Towers): crumbly floor; a crumbly bridge over a drop
  { id: 'crumbleFloor', name: 'Crumbling floor', make: (r) => { r.crumble = { rows: crumbleRows('floor'), fall: currentFallMode() }; } },
  { id: 'crumbleBridge', name: 'Crumbling bridge', make: (r) => { r.crumble = { rows: crumbleRows('bridge'), fall: currentFallMode() }; } },
  { id: 'prisonBrawl', name: 'Prison brawl', sec: 'prison', make: (r) => { TownGen.prison(r, BRAWL_TYPES.prison.cols, BRAWL_TYPES.prison.rows, true); r.brawl = 'prison'; r.testFight = true; } }
];

function crumbleRows(kind) {
  const rows = [];
  for (let r = 0; r < 8; r++) {
    if (kind === 'floor') rows.push('..' + '~'.repeat(9) + '..');
    else rows.push(r === 3 || r === 4 ? '..' + '~'.repeat(9) + '..' : '..' + ' '.repeat(9) + '..');
  }
  return rows;
}
function currentFallMode() { const sc = typeof game !== 'undefined' && game.scene.getScene('GameScene'); return (sc && sc.testFall) || 'pit'; }

// Which section an ending room belongs to (for its look); the first stage that lists it.
function themeSection(id) {
  const order = ['notebook', 'sewer', 'town', 'prison', 'castle', 'necrotery'];
  for (let i = 0; i < order.length; i++) if ((STAGE_TYPES[order[i]].themes || []).indexOf(id) !== -1) return order[i];
  return null;
}

const DebugRoomsMixin = {
  // Called by startTestRoom before the room is built.
  testShapeRoom(room) {
    const sh = TEST_SHAPES.find((q) => q.id === (this.testShape || ''));
    if (sh && sh.make) { room.section = null; sh.make(room); }
    if (this.testTheme) {                                  // one ending room fight, then back to normal test rooms
      const th = THEMED_ROOMS[this.testTheme];
      room.theme = this.testTheme;
      if (!sh || !sh.make) {
        if (this.testTheme === 'boneCatacomb') CatacombGen.layout(room, 15, 10);
        else room.layout = th.layout || 0;
      }
      room.testFight = true;
      this.testTheme = null;
    }
  }
};

(function () {
  if (typeof TestPanel === 'undefined') return;
  const buildRoom = TestPanel.prototype.buildRoom;
  TestPanel.prototype.buildRoom = function (y) {
    y = buildRoom.call(this, y);
    const sc = this.scene, x = this.x, C = DEBUG_COLORS, B = this.B;
    y += 6;
    y = this.head(y, 'Rooms from other levels');
    const i = Math.max(0, TEST_SHAPES.findIndex((q) => q.id === (sc.testShape || '')));
    B(x + 8, y, 'Shape: ' + TEST_SHAPES[i].name, () => {
      const nx = TEST_SHAPES[(i + 1) % TEST_SHAPES.length];
      sc.testShape = nx.id; sc.testGrave = false;
      if (nx.sec && nx.sec !== sc.testStage) this.setSection(nx.sec);
      else { this.clear(); sc.startTestRoom(); this.build(); }
    }, '#4e342e', this.w - 16, 11);
    y += 22;
    const ids = Object.keys(THEMED_ROOMS);
    if (!this.themePick || !THEMED_ROOMS[this.themePick]) this.themePick = ids[0];
    const ti = ids.indexOf(this.themePick), th = THEMED_ROOMS[this.themePick], where = themeSection(this.themePick);
    B(x + 8, y, 'Ending: ' + th.name, () => { this.themePick = ids[(ti + 1) % ids.length]; this.build(); }, C.btn, 140, 11);
    B(x + 152, y, 'Fight it', () => {
      sc.testTheme = this.themePick;
      if (where && where !== sc.testStage) this.setSection(where);   // setSection builds the room (and the fight)
      else { this.clear(); sc.startTestRoom(); this.build(); }
    }, C.danger, this.w - 160, 11);
    y += 18;
    this.T(x + 10, y, (where ? STAGE_TYPES[where].name : 'any section') + ' · ' + th.waves.length + ' waves', 10, C.quiet, false);
    y += 18;
    B(x + 8, y, 'Fall: ' + (sc.testFall === 'cloud' ? 'cloud hop' : 'room below'), () => {      // crumble.js
      sc.testFall = sc.testFall === 'cloud' ? 'pit' : 'cloud';
      this.clear(); sc.startTestRoom(); this.build();
    }, '#455a64', this.w - 16, 11);
    return y + 22;
  };
})();
