# NOTES — Paper-craft roguelike

## Current progress
- Phase 1: DONE (player, aim, shooting, chaser, HP, game over, restart).
- Phase 2: DONE. Multi-room levels (5–8 rooms, minimap), locked doors until cleared, exit hatch, 4 enemies (Runner, Shooter, Charger, Tank) with telegraphs, cover blocks, scaling, 15% heal per cleared room.
- Phase 3a: DONE. Weapon select, Bow/Sword/Staff, dash, mana, HUD, coins.
- Phase 3b-1: DONE (fix: consumable stacks / duplicates). New controls, loadout slots, shared inventory (Tab, pauses), consumables, 4 skills, 4 armors, 13 passive buffs, shop after every level (menu with per-player cursors, reroll, inventory), free buff pick, melee parry, basic shield (Buckler), 7 weapons.
- Phase 3b-2 BETA: BUILT, waiting for confirmation. Melee remake (Knight + Monk items), new systems: defense, crits, dodge, timed effects, coin bonus, homing shots, dash skills, combo inputs (double-tap spin kick, every-3rd heavy), shop level gating, unique weapon visuals. Mana fast regen 20/s, Wand = arcane starter, room-clear heal popup.
- Phase 3c (boss 1): BUILT, waiting for confirmation. The Bookworm after level 3.
- Post-boss enemies + Precision class: BUILT, waiting for confirmation. 6 post-boss enemies, Archer + Hunter item sets, shop redesign, selling, perf patch (F8 overlay).
- Save data + meta: BUILT, waiting for confirmation. Main menu "PaperGame", Pencil Case (kits; permanent upgrades later), Bestiary, starter kits (Knight/Monk/Archer/Hunter), localStorage save + export/import file, debug save tools. Removed: Dagger, Iron Plate, Shield class (Guardian Mail, Paper Barrier). Buckler = Melee · Knight · Shield.
- Local co-op (keyboard share, 2 players): BUILT, waiting for confirmation.
- AUTONOMOUS DEVELOPMENT from here (user asked Claude to keep building). Plan: ROADMAP.md (spoiler-free). Content details: CONTENT.md (no more spoiler hiding: the user asked to be part of the design again).
- Phase 0 (foundations): BUILT.
- Roadmap Phase 1 (run structure): BUILT. 2 stages (stage 2 = path choice).
- Roadmap Phase 2 (Pencil Case, blueprints, gear tiers): BUILT.
- v2.1 playtest fixes: BUILT.
- v2.2: boss arenas = one screen (15x10), survival 18x12.
- Phase 3a + 3b: BUILT, waiting for feedback. Next: Phase 4 (Melee: Paladin, Heavy, Samurai, shields).
- Phase 3a: BUILT. Sorcerer + Pyromancer merged into Mage (user: fewer arcane classes, more builds per class). Next: Phase 3b (Necromancer, Druid, Witch, Monk mega). Next: discuss boss mechanics with the user, then stage 3 / Phase 3.

## Co-op (2 players, one keyboard)
- Main menu: Play (always starts as 1 player). The start select has a 1 Player / 2 Players switch at the top right; only an explicit 2 makes a co-op run. Start select: P1 picks (mouse or number keys), then P2 (arrows + K/L/Enter, or number keys).
- P1 = keyboard + mouse (unchanged). P2 = keyboard only, AUTO-AIM (nearest enemy it can see within 520 px, sticky; otherwise the way it walks; ring marker on the target). P2 keys (CONTROL_LAYOUTS.p2 in controls.js): arrows move · K attack (hold) · L dash · J swap · I / O skills · U item · P inventory · Backspace back. Numpad alternatives: 0 attack, 1 dash, 2 swap, 4/5 skills, 6 item, + inventory.
- Shared coins and stash (as before). Shop/inventory/buffs already had one cursor per player.
- A player who dies is "knocked out" (panel dimmed) and comes back with 35% HP when the room is cleared or the boss dies. Game over only when both are down.
- Balance (GAME_CONFIG.coop): room enemy budget x1.6, max enemies per room x1.5, coins per enemy x1.4, boss coins x1.4 x1.6. Measured gold per room: 2.1x (level 1) to 2.3x (level 8) of solo. Boss HP was already +60% per extra player.
- HUD: P1 panel top-left, P2 panel top-right (orange), colored ring under each player.
- Risk: some cheap keyboards can't register many keys at once ("ghosting"). Arrows + K/L + WASD + Space is usually fine.

## Controls (keyboard + mouse player)
- WASD move · mouse aim · LMB attack · RMB swap weapon · Space dash (movement, NOT a skill)
- Q skill 1 · E skill 2 · F consumable · Tab inventory (pauses)
- Menus: WASD cursor · Space/Enter/click confirm · Esc/RMB back · Tab inventory (in shop)

## Design decisions
- Combat-focused, not pure bullet hell. Readable wind-ups, punish windows.
- Goal: local co-op on one PC. Player 2 will need keyboard aim / auto-aim / gamepad (decide in co-op phase).
- Slots per player: weapon 1, weapon 2, armor, skill 1, skill 2, consumable. Passive buffs = unlimited, not a slot.
- Inventory and coins are SHARED by the team. During a level, Tab can only change the consumable; everything else is equipped in the shop.
- Consumables: the F slot holds a real stack (e.g. Bomb x4). That stack is NOT also in the shared inventory: every item is in exactly one place. Used up = slot empties. Buying an item: goes into your F slot if it's empty or the same item, else into the shared inventory. Picking another item in the inventory swaps the stacks.
- Items have a main class (Arcane, Melee, Precision, Shield) + sub class (Knight, Monk, ...) + weapon type tag (Sword, Fist, ...). Monk is a Melee subclass. Bonuses can target class, sub or type (classMods).
- Starters: Bow, Blacksmith's First Sword, Wand (no scroll starter).
- POST_BOSS_1 items show up from the shop after level 3 (where boss 1 will be).
- Defense: % damage blocked, total capped at 60% (Low 5% · Medium 12% · High 20% · Very high 28%+). Crit = 2x damage. Dodge only works on hits up to 25% of max HP.
- NO tag-threshold synergies: every bonus is written on the specific item/armor/weapon/buff (e.g. "Arcane weapons cost 25% less mana").
- Shop: after every level for now (later: after bosses). Menu browsed by every player at once (own cursor). Solo stock: 3 weapons, 2 consumables, 2 skills, 2 armors. Co-op: 5 weapons. Reroll cost 5, +5 per reroll in the same visit. Bought items go to the buyer's empty slot, else the shared inventory. Then each player picks 1 free buff out of 3 (separate choices).
- Mana belongs to every player; upgradable via armor/buffs.
- Bow: taps weak; 1 s = heavy fast arrow; 2 s = pierces.
- Staff: nothing at 0 mana; short delay between bolts; mana always regenerates, faster after 1 s without spending.
- Melee parry (all Swords, Dagger): attack during a dash (or up to 0.15 s after) = reflect enemy bullets in the arc (1.5× damage) and 2× damage to charging enemies.
- Shields: hold attack to raise. Basic shield (Buckler): covers 180° in front, blocks 40% when raised, no slowdown, no bash. Raising within 0.2 s before a hit = parry: no damage, attacker stunned 2 s + tiny damage. Re-raise delay 0.35 s (no spam-parry). Future shields will each be unique (bash, slow, etc.).

## Bosses
- Flow: a boss after every 3rd level (GAME_CONFIG.bosses: every 3, order ['bookworm'], repeats with level scaling). Level 3's exit hatch → SHOP (no buff pick) → boss arena (one open room, no doors) → boss dies → heal 50%, big coin drop, hatch → LOOT SHOP (normal stock incl. post-boss items + ALL of that boss's loot at once, purple "BOSS LOOT" cards) + free buff → level 4. Normal levels: shop + buff as before.
- Post-boss gating: items with postBoss: POST_BOSS_1 (=1) only appear once 1 boss is beaten (scene.bossesBeaten). bossItem: 'bookworm' = only in that boss's loot shop (beat it again on a rematch = offered again).
- Warning fix: the worm stops under the warning spot and bursts out exactly there.
- Boss 1 — The Bookworm (top-down Eater of Worlds): 28 segments (head 160 HP, body 100, tail 80 at level 1; × enemy level HP scaling; +60% per extra player). Burrows under the floor and inside the walls (can't be hit; you see moving dirt), shows a red crack warning (0.75 s) where it will burst out (60% floor near the player, 40% out of the wall nearest the player), lunges at the player 1.2–1.7 s, flies straight 0.5 s, then dives back (leaves holes). Hitting a wall while surfaced = digs into it.
- Killing a body segment SPLITS it: the segment behind becomes a new head (new worm). Killing a head = next segment becomes the head. Shorter worms are up to 35% faster. Surfaced body segments drop slow ink spit (9 dmg). Contact: head 22, body 12, tail 8. Each segment drops 1 coin, defeat drops 40.
- Boss parts can't be stunned (they only "count" as stunned briefly so Kaan Sai can target them). A surfaced lunging head counts as "dashing" → sword dash-parry does 2x.
- Test: GAME_CONFIG.debug.bossNow = true (with startLevel 3 for correct scaling).
- Bookworm loot (95 / 95 / 90 coins):
  - Devourer Sword (Melee · Bookworm · Sword): 36 dmg, 0.5 s, 135°, parry. Each kill while holding it: 30% chance to summon a wormling (max 3 alive, 10 s, 40 HP, bites for 8 every 0.4 s ≈ 20 dps each; wormling kills don't summon more). Enemies and the boss target wormlings; touch damage and enemy bullets hurt them.
  - Dorsal Bow (Precision · Bookworm · Bow): homing arrows; 0.65 s full shot (30 dmg), 1.4 s pierces 2.
  - Burrow (skill, Boss · Bookworm): 45 mana, 9 s cd. 2 s underground (invulnerable, free movement at 130% speed, no attacks); press again to come up early. Coming up: 35 dmg + big knockback around you.

## Post-boss enemies (all postBoss: 1 → only after beating boss 1)
- Bomber: keeps distance, lobs a bomb over walls to where you stand (red circle = landing spot). Direct hit 16 + blast; if it misses, the bomb sits on the floor blinking (2.2 s fuse), then explodes (80 radius, 20).
- Chained Prisoners: a fast pair (speed 180) joined by a chain (rope physics, wraps around walls/blocks, never passes through). Pair attack "clothesline": they line up side by side in front of you with the chain tight, flash (red lane shown), then run THROUGH you so the chain sweeps across you, rest, repeat. A MOVING chain hurts (12); a still chain is harmless. When one dies, the other swings the chain like a flail (wind-up arc shown, 200° swing, 16).
- Big Inkblob → 2 Inkblobs → 2 Inkdrops each (7 enemies total). They hop toward you.
- Gale (whirlwind): starts a whirl from up to 560 px away, then pulls players in for 2.4 s (no damage). Pull: 80 at 380 px, 205 near the middle (you walk at 220), and a weak 65 anywhere further it can see you. Walking out is slow, a dash gets you out.
- Pyre Acolyte (id 'warlock'): hooded caster with a flame on its robe (own texture, so it doesn't look like a Runner). Close range. Shows a 120° cone, locks aim 0.25 s before casting, then breathes fire (12 + Burning 3 s, 3 per 0.5 s, reduced by defense).
- Pyre Warlock (ELITE, id 'fireWarlock'): 170 HP, gold frame + crown. From far away shoots 2 arcs of 9 fire bolts (14 + Burning; the 2nd arc's gaps are shifted). Up close (< 150) breathes a stronger fire cone (18). Max one elite per room (def.elite).
- All enemies: if they lose you (out of reach / Camo Cloak), an attack that already started finishes (aimed at where they last saw you), then they wander around slowly.
- Small Worm: a 7-segment mini Bookworm (same burrow/warn/surface behavior, splits too, no spit). The room is not cleared until every small worm is dead.

## Precision item sheet (beta values)
Archer:
- NO aim assist on Precision weapons (Dorsal Bow is still homing: that's its boss-loot identity). Arrows/bolts have a slightly bigger hitbox (ARROW_HIT_RADIUS 7 in weapons.js).
- Short Bow (starter, 30): taps weak; 1 s = 60; 2 s pierces 4.
- Long Bow (L2, 40): 1.4 s = 95; 2.4 s pierces 6.
- Mana Bow (post-boss, 95): 1.2 s = 105; full shots also spend 14 mana on a 2nd arrow fired 0.14 s AFTER the first, on the same line: a mana arrow (55) that explodes (75 radius).
- Crossbow (post-boss, 90): works like a gun. Hold attack (when empty) to load up to 3 bolts (0.45 s each); letting go KEEPS them (also through swaps and rooms). A click fires ALL loaded bolts at once (4° spread), 45 each.
- Extra Loaded (skill, L2, 40): 70 mana, 18 s cd. 10 s: every shot fires 3 arrows.
- Prop Target (skill, post-boss, 45): 35 mana, 12 s cd. Decoy (90 HP, 8 s) that enemies target first and can break.
- Mercury Dip (item, 14): 60 s: Precision +12% damage, arrows/bolts slow enemy movement and attacks.
- Training Archer Robes (L2, 40): def 12%, loading +25%, Precision +15% dmg.
- Agility Cloak (post-boss, 85): def 8%, dash -30% / skills -25% cd, +30 mana, +15% atk speed, Precision +20% dmg.
- Dragon Hide Cloak (post-boss, 110): dodge 25%, def 22%, +20% dmg with everything.
Hunter:
- Hunter Knife (L1, 30): short sword (melee kind): 20 dmg, 0.3 s, reach 78 (= starter sword), 110°. 50% chance to Injure: bleed 4 per 0.5 s for 3 s + 30% slow 1.5 s. While held: +15% move speed, dash cooldown -35%.
- Tomahawk (L2, 40): throw (40), pierces, knockback; enemies knocked into a wall are stunned 1.2 s. Sticks briefly, then flies back (or walk over it to pick it up).
- Double Tomahawk (post-boss, 90): 2 axes, 36 each.
- Winchester (post-boss, 100): 2 shots, 75, pierce 8, knockback, slow, Injured (bleed 4 per tick, 4 s). Empty: hold attack 1.6 s to reload.
- Crippling Crossbow (post-boss, 95): same loading as the Crossbow. A bolt hitting an enemy you haven't marked: 28 + mark (6 s) + slow. Hitting a marked enemy: 50 +60%. So a 3-bolt volley = 28 + 80 + 80.
- Hog Call (skill, post-boss, 50): 50 mana, 20 s cd. 1 hog per Hunter item equipped (max 5), 12 s, bite 14 + big knockback.
- Bear Trap (item, 16, x2): placed at your feet, arms in 0.5 s. 90 dmg (× your damage), stun 1.8 s, then slowed 35% for 4 s.
- Apprentice Hunting Gear (L2, 40): def 10%, Hunter +20% dmg, tomahawks return almost instantly.
- Camo Cloak (post-boss, 90): enemies notice you only within 240 px, def 15%, +10% speed, Hunter +20% dmg, +30% more while standing still.
- Solo Hunting Gear (post-boss, 95): def 22%, loading/reload +30%, Hunter +30% dmg, fast tomahawk return.
Removed: Leather Vest, Volley (replaced by the new Precision items).

## Phase 0 tech (camera, controls, blueprints)
- Rooms: RoomManager.setSize(cols, rows) per room (room.cols/rows, default 15x10 = one screen; max 48x32). room.layoutRows = generated inside (RoomGen.arena). GameScene.applyRoomSize() sets physics bounds, floor, coin area, camera bounds. updateCamera(): fixed for one-screen rooms; else smooth follow of the living players' midpoint; co-op players are held inside the view.
- Screen-space objects (HUD, menus, test panel) use setScrollFactor(0). Container children that take clicks need it too (TestPanel does this).
- Mouse aim converts the pointer to world coordinates every frame (camera may scroll).
- Controls: CONTROL_TYPES (kbm, keysLeft, keysRight, pad0, pad1), Controls.fix/next/clash/make (controls.js). Solo can't pick keyboard-only (auto-aim). Choice per player on the start screen, saved in SaveData.settings.controls.{solo,coop}.
- Gamepads: GamepadController reads navigator.getGamepads() (no Phaser plugin). PadBindings: per controller id map {buttons{attack,dash,swap,skill1,skill2,consumable,inventory,back}, moveX/moveY/aimX/aimY {axis, sign}, dpad}. Standard-mapping default (R2 attack, X dash, Tri swap, L1/R1 skills, Sq item, Start inventory, O back). PadSetupScene asks for every stick/button (duplicate check, S skip, Backspace redo) and saves to SaveData.settings.pads. SaveData.reset keeps settings.
- Blueprints: SaveData.blueprints; items with `blueprint: '<id>'` never appear in shops until SaveData.unlockBlueprint(id).
- Kits can include a skill (kit.skill). Secret kits (kit.secret) don't unlock from gear and show as "???" with a hint.
- Mining: weapon def `mines: true` -> ctx.mineAt(); RoomManager.breakBlockAt() (blockAt[] per tile, room.mined remembers). Stats mineCoins / mineHeal.
- Minecart = skill kind 'minecart' -> SkillSystem dash mode 'cart' (bounces, rehit cooldown, invulnerable).

## Phase 1 tech (run structure)
- js/stages.js = data: RUN_PLAN, STAGE_TYPES (look, enemy pool, boss, themes, champions), THEMED_ROOMS,
  ARENA_TYPES, CHAMPION, SPECIAL_ROOMS. Add a stage = add an entry + list it in RUN_PLAN.stages.
- GameScene.run = {stageNum, stageId, step, levelNum, path, reserved}. startRun → runStep → (hatch) → advanceRun.
  stage() falls back to the notebook when there's no run (Test Dungeon).
- js/specials.js = RunRoomsMixin (merchant/chest/shrine props, themed waves, arenas, enemy bosses, shared boss bar).
- js/foes2.js = stage-2 enemies + bosses (normal ENEMY_TYPES with def.boss / miniBoss / bossPart) and their textures.
- js/runmenus.js = PathMenu + MerchantMenu.
- Enemy bosses use the same bar as the worm boss through an adapter (startBar / endBar). The fight ends when every
  enemy with the bar's tag is dead.
- Hatch: must be stepped OFF once before it works (hatchArmed) and onHatch ignores repeats → no instant or double exits.
- Arena/boss rooms are generated on the fly (map with one room). Players start near the bottom, camera snaps.
- Projectile pools are removed only outside the ROOM (setArea in applyRoomSize). Before: hard-coded 960x640 → shots died instantly in big rooms.
- RELEASES: "publish" = one-file phone build: python3 tools/make_phone_file.py "Alpha N" ->
  "papergame alpha N.html" (all scripts + Phaser inlined, no manifest/service worker, build name on the main menu).
  Published so far: Alpha 2 (Nov 2026, = v3c.2), Alpha 3 (Nov 2026, The Necrotery), Alpha 3.1 (Nov 2026, balance + Titan redesign). Next publish = Alpha 4. Dev updates = the zipped folder (shows "dev build").
- Alpha 3: The Necrotery (stage 3, Dead Titan). Files: lighting.js (Lighting: darkness RenderTexture at half resolution,
  one erase() per light (erasing an array doesn't work in this Phaser); torches; burning floors), necrotery.js (stage data,
  room shapes NecroRooms, skeleton family / necromancer / wisp / phantom AI, EnemyManager patches: bones revive, ghosts,
  NecroMixin on GameScene), titan.js (Dead Titan AI + drawing, Titan's Wrath, Titan Ribcage, bestiary entries).
  Floors are now baked into a RenderTexture once per room (bakeFloor) = much cheaper every frame on every stage.
  Ghost enemies: def.ghost (the enemy-wall collider skips them). Test Dungeon: "Dark" button.
- js/berserker.js: Earthbreaker, Earthsplitter (RockLineManager scene.rockLines), Thorn/Brotherhood armor
  (stats thornsChance/thornsPct in GameScene.thornsCheck via onPlayerHit; brotherhood wraps Player.takeHit, p.lastHitRaw).
- js/cupid.js: LoveFx (e.loveUntil/loveBoss/loveBar/loveOwner; step() from EnemyManager.update skips AI for charmed
  non-bosses, decoy() retargets bosses, splash() + charmedBullets make boss hits land on enemies), CupidManager
  (scene.cupid: flights p.cupidFlight, trails, hearts drawn at depth 83). Bullet field b.love {chance, charge}.
  Weapon def.hybrid {class, sub}: Stats.matches also tries the hybrid. def.cupidScale: per other item of its sub.
- Enemies: e.wallDmg / e.wallDmgOwner = extra damage when a wall stun triggers (Wing Flap).
- js/miner.js: POST_BOSS_3 (★★★★), CoalFx (e.coalUntil; ProjectileManager.fire wrapper jitters enemy shots; GearFx.ignite
  wrapper doubles burn; applyAll wrapper doubles fire hits), FireSpread, Mine Train (MinerManager scene.miner, lane coords
  u/v so everything is axis-aligned), MINER_RARE (ShopLogic.tierWeight wrapper; generate(..., players); rollLoot filter).
- SECRET (js/russi_art.js + js/russi.js, don't advertise): typing "russi" on the main menu (phones: tap the title 5x,
  then type it) sets SaveData.data.secret.russiBoss + unlocks the secret Cupid kit (Harp, no armor yet).
  Next run: GameScene.russiBossId swaps the Bookworm for ENEMY_TYPES.russiHead (bullet-hell boss, RussiBoss patterns,
  3 phases, drops the Bookworm's loot via def.lootAs). Starting that fight sets secret.russiFaces: the run after,
  scene.facesRun swaps normal enemies' textures for same-size canvas textures of the face (flinch face when hurt).
  Photos are WebP data URIs drawn into canvas textures (RussiArt). Enemy bullet pool raised to 260.
  balance_data.py skips ENEMY_TYPES with secret: true.
- SECTIONS (js/graveyard.js): SECTION_TYPES {stageStyle, rooms, look, ...}; Graveyard.assign(map) runs in startLevel
  (runs only), marks room.section + its own layout; GameScene.sectionLook(room) swaps rooms.look before buildRoom
  (baseLook keeps the stage look). graveRoom() turns blocks into tombs (b.tomb, b.tombHp); tombs break via tombHit
  (bullets in onBulletHitsWall, melee via a WeaponSystem.meleeArc wrapper, pickaxes via a breakBlockAt wrapper).
  Statue: room.gargoyle 'statue' -> 'awake' -> 'dead'; scene.run.gargoyles counts statues per run (max 2).
  Player hex: p.hexMs (Player.takeHit wrapper x1.25), set in hexCheck from attacker.def.hexOnHit.
- MENU_CODES (menus.js): typed codes on the main menu / start select; phones tap the title 5x. russi.js adds 'russi'.
- Melee: WeaponSystem.meleeArc stores w.swingLive {until, ang, hitOne...}; WeaponSystem.swingTick (called from update)
  hits enemies entering the arc until it ends. inArc(..., radius) widens the angle by the target's body.
- Touch: TouchSync (mobile.js) frees Phaser pointers the browser lost; TouchController.wasIdent spots a reused slot.
- VISION.md = the owner's original brief, word for word, plus a built / not-built checklist. Keep the checklist updated.
- Shields: def.slam (release after chargeMs = 360° meleeArc), def.bash (dash-attack meleeArc), def.raisedSpeedMul (player.js movement).
- Boulder (js/boulder.js, loaded after hunter.js): weapon kind 'boulder' (WEAPON_BEHAVIORS.boulder wraps melee), BoulderManager (scene.boulders, ctx.boulders), BoulderMixin setupBoulder/updateBoulder/boulderRoom. w.thrown = weight-off mode: Stats.build adds def.weightOff; HUD draws punchVisual.
- meleeArc hit options: h.slowHit {ms,pct}, h.wallStun (ms). Whirlwind uses weaponMul (1.5x held weapon damage).
- Allies: def.ignite (burn on bite), def.lifePerSub {sub, ms} (+life per item of that subclass).
- Bone piles (state 'bones'/'dust') are skipped by allies, homing shots and auto-aim.
- Shields: main.js shieldFacing(e,dx,dy) stops piercing bullets on a frontal shield (damage still applies).
- Crossbow: releasing attack clears blockLoadUntilRelease (weapons.js).
- Lighting: thrown axes (sc.throws) light torches + emit light.
- LIVE BALANCE SHEET (every update, dev or publish): python3 tools/balance_data.py "<build name>" → tools/balance/data.json
  (the previous build is kept in previous.json for the Changes tab), then republish tools/balance/index.html + data.json
  to the same artifact: https://claude.ai/artifact/FCgyqUqXJ15bRq9pwaPd5H
- Aimed spells (atAim) land on the mouse cursor (up to SKILL_AIM_MAX 520 px); gamepad / keys / touch keep atAim.
- Debug: debug menu has Start section (GAME_CONFIG.debug.startSection); Test Dungeon panel has tabs Spawn / Gear / Room,
  a GearPicker (class + subclass filters), section picker (Scene.testStage), no game over in the Test Dungeon
  (revive with the same gear) and the test gear is remembered per session (debug.testLoadout).
- Alpha 3.1: shields, Personalized Shop (meta.js PERSONAL_SHOP, ShopLogic.playerClass / generate(..., classes)),
  room potions (pickups.js), Hunter skills + marks (hunter.js), Titan redesign (titan.js TITAN_PLATES / TITAN_SEAMS).
- v3c.2: playtest balance (Hurricane, mimic, early swords, Wave/worms, money ×0.8). See CONTENT.md.
- Phase 3c (mobile): BUILT. Touch controls, layout editor, magnifier, PWA files, HOSTING.md. Next: Phase 4.

## v3.11 tech: Monk ★★★★ skills (js/monkskills4.js)
- Cardiac: p.cardiac = { until, def }; a WeaponSystem.meleeArc wrapper sets e.heartMark = { at, dmg, owner } on what a
  Monk (non-aura) swing hit; MonkSkill4Mixin detonates it (ctx.hitEnemy). Karma: p.karma; EnemyManager.die wrapper
  heals (p.heal(percent)) every player with karma running.

## v3.10.8 tech: Incense
- scene.incenses[{ x, y, def, owner, until }]. IncenseMixin: players inside get p.inIncense = def (Stats.build wrapped:
  +dodge / +crit; recalcStats only when it changes); enemies inside get enemies.slow(e, 250, pct) every frame
  (slowMul also slows their attack timers).
## v3.10.7 tech: ★★★★ Monk robes
- armor.manaOnPunch: WeaponSystem.meleeArc is wrapped (ctx.hitEnemy swapped for the call to see if anything got hit).
- armor.spiritBurst: MonkRobeMixin.updateMonkRobes counts every drop of p.mana (p.lastManaSeen) and bursts per 100.
- armor.counter: onDodge sets p.counterUntil; the meleeArc wrapper sets critChance 1 for that call, stuns what it hit.
- armor.dodgeCdMs: main.js onPlayerHit → MonkRobes.onDodge on 'dodge'. stats.stunOnHit above 1 multiplies the
  stun-on-hit time (Focus Robe 1.6).
## v3.10.6 tech: Deflecting Scroll
- p.deflect = { until, stored[], ready }. main.js onEnemyBulletHitsPlayer → this.deflectAbsorb(player, bullet) before
  takeHit; every other projectile is caught by deflectCatchOthers each frame (hazards 'lob'/'bomb', chefKnives /
  chefPlatters / chefHooks with a one-frame lookahead, the Captain's e.cSword via its hitCd). After `until` → ready; the next attack press (rising edge) → deflectRelease
  (player bullets with texture 'reflect', marked reflected).
## v3.10.5 tech: Bamboo Staff
- Any melee def with `interrupts: true` gets MonkScrolls.interrupt on hit (like type 'fist'). Held look: hud style 'bamboo'.

## v3.10.4 tech: hover allies
- ALLY_TYPES[x].hover (Aura Dragon): with no target the goal is a point behind the owner (opposite their aim) with a
  slow bob, and speed scales down near the goal (min ×0.08 idle, ×0.45 near a target). allies.js.
## v3.10.3 tech: Monk interrupt
- WeaponSystem.meleeArc → MonkScrolls.interrupt for weapons with type 'fist': enemy state matching
  MonkScrolls.CHARGE_UP (windup / cast / summon / charge / *Wind / *Tell) → enemies.stun(e, 200) (drops the attack) +
  attackCdMs ≥ 700. Bosses, boss parts and mini-bosses are skipped.
## v3.10.2 tech: 4th Aura Scroll (js/aurasphere.js, id auraScroll4)
- Weapon kind 'auraSphere': w.sphere = { x, y, holdMs, tickMs, owner } while attack is held (also in
  scene.auraSpheres for drawing); AuraSphere.target = mouse world point (controller.pointer.positionToCamera) for
  mouse players, else player + aim × padDist. Release or out of mana (sphere.manaPerSec) → AuraSphere.pop.
## v3.10.1 tech: barrage (js/martial4.js)
- A melee def with `barrage` takes Martial4.update instead of WEAPON_BEHAVIORS.melee (wrapped): w.holdMs counts the
  hold; each punch is a WeaponSystem.meleeArc with the def; on release after barrage.finisherMs, meleeArc with the
  finisher (stunMs goes through ctx.stunEnemy). Visuals: Martial4Mixin.
## v3.10 tech: knots (js/roperobe.js)
- Knot.add(scene, e, knotDef): e.knots, e.knotUntil, e.knotCdMul (EnemyManager.update: attackCdMs ticks × it),
  e.knotSpdMul (e.spd × it); damage = e.dmgMul scaled in place (undone by Knot.clear). RopeMixin.updateRope clears
  expired knots and draws them.
- onPlayerHit: knotDodgeCheck runs first (the extra dodge vs a knotted attacker: Player.takeHit is wrapped to save
  hp/burn before the hit, so a "dodge" gives them back), then knotHitCheck adds a knot. The stun = stats.stunOnHit.

## v3.9.3 tech: blind (js/armorshine.js)
- `e.blindUntil` (scene time): EnemyManager.findNearestAlive is wrapped to return null for a blinded enemy, so it
  takes the "nobody to chase" path (ENEMY_AI.idle). The skill also sets e.seen = false so it doesn't walk to your
  last spot. Reset on spawn (pooled sprites). Any other effect can blind by setting blindUntil.
## v3.9.5 tech: Monk scrolls (js/monkscrolls.js)
- Aura Dashing: p.auraDash = { until, def }. MonkScrollMixin.updateMonkScrolls watches each player's dashMs going
  above 0 (a new dash) and, while the buff lasts, spends dashMana and calls MonkScrolls.blast.
- Paper sheets: a melee hit def with `paperSheets` (one line in WeaponSystem.meleeArc) → MonkScrolls.sheets; they
  live in scene.paperSheets (max 24) and hit on landing. Held look: hud.js style 'scrollClub'.
## v3.9.2 tech: after-dash i-frames
- A skill dash can carry `afterInvulnMs` (SkillSystem.endDash; default 150). Lunge passes its def's afterInvulnMs (600).
## v3.9.1 tech: debug-only items
- `debugOnly: true` keeps an item out of every shop / loot roll (ShopLogic.unlocked), but the Test Dungeon has it.
  The balance page (tools/balance/index.html) leaves rows flagged "debug only" out of all its counts.
## v3.9 tech: ★★★★ Berserker gear (js/berserker4.js)
- Boulder Armor: armor field `slowBonus`; Stats.build is wrapped and adds the bonus to damageMul from the held
  weapon's attack time (Berserker4.attackMs: cooldownMs, else fullChargeMs / chargeMs / loadMs; a thrown Boulder
  = its punch). recalcStats already runs on every swap / pick-up, so it follows the weapon.
- Incandescent Boulder: a copy of WEAPON_TYPES.boulder + rollIgnite + fireTrail. BoulderManager hitEnemies / update /
  draw / recallAll are wrapped; trail patches live in scene.boulderFires (NOT the lighting fire pool, which only has 14).
- Large Sword: plain melee with heavyEvery 2 (the heavy = the downward slash) + `slamFx` (WEAPON_BEHAVIORS.melee is
  wrapped to add a small quake at the tip). Visual style 'greatsword' in hud.js.
- Crashdown: a 'leap' mode of p.skillDash (vulnerable: false = i-frames); SkillSystem.updateDash is wrapped. The
  player sprite is scaled up mid-air (reset if the leap is cut short). Quakes / shadow / landing mark: Berserker4Mixin.

## v3.8.2 tech: Demonic Gargoyle lock
- graveyard.js awakenStatue: room.fightStarted stays false until the delayed spawn (checkRoomState needs it to clear
  a room). graveRoom turns a left-behind 'awake' room back into 'statue' + cleared.
## v3.8.1 tech: storm targets
- ZoneManager storm strikes (gear3.js) pick from enemies.targets() minus 'bones' / 'dust' / hp <= 0. Auto-aim
  (main.autoAimTarget) already skipped those. enemies.targets() itself still returns piles on purpose (fire burns them).
## v3.8 tech: The Castle (js/highpeak.js, js/highpeak_art.js)
- RUN_PLAN gets a 4th stage, STAGE_TYPES.royalCastle (look.style 'highpeak', steps ['level', 'boss']). Its `boss` is
  rewritten for every level by CastleGen.assign (the wing's boss); run.castleWing remembers which.
- Sections castleKitchen / castleArmory (and castleHall for the Test Dungeon) are SECTION_TYPES with chance 0 (never
  auto-assigned): CastleGen.assign walks the start → exit path and gives the last rooms the wing.
- A look can carry `castlePool` ({ enemyId: weight }): EnemyManager.buildWave is wrapped to use it (weights swapped
  for that one call), so wing rooms fight with the wing's enemies. Not used in the Test Dungeon.
- Layouts = TownGen helpers (lanes / corridor / fillPockets); obstacles are '#' tiles + room.castleTiles (texture per
  tile), retextured in castleRoom (walls too: hp_wall / hpk_wall / hpa_wall). Floors: drawCastleFloor (main.js
  drawFloor branch). Wall decorations: HPArt.hallDeco / kitchenDeco / armoryDeco return flame spots that
  updateCastle flickers. Boss arenas: royalChef / guardCaptain boss.setupRoom set the wing section.
## v3.7 tech: the Irradiated (js/irradiated.js)
- ENEMY_AI.irradiated (both kinds): move → leapCharge (e.leapTo follows the player until lockMs) → leap → recover;
  slashTell when close. IrradMixin (setupIrradiated / updateIrradiated): gas clouds (this.gasClouds, added by the
  wrapped EnemyManager.die for def.gasOnDeath), player poison (p.poisonMs / poisonTick / poisonTickMs, dotHit every
  0.5 s, armor applies) via scene.poisonPlayer(p, ms, tick), and all the warnings / bubbles.

## v3.6.9 tech: the Royal Chef (js/chef.js)
- The kitchen: def.boss.setupRoom (new hook in startEnemyBoss, specials.js) sets room.layoutRows (CHEF_RULES.layout)
  and room.chefKitchen. The tables aren't '#' tiles (they're 2.6 tiles tall): chefTables() adds sized static
  blocks to rooms.blocks, marks the nav grid (tiles whose centre they cover) and sets rooms.extraSolids, which the
  wrapped RoomManager.solidAt also checks. ChefMixin: setupChef / updateChef run the ovens (chefOvens, ovenGeom / ovenHits), the hanging
  pans (chefHangPans: player bullets near a pan are killed and counted), knives / meat hooks / platters (own lists),
  anger (chef.anger) and all drawing. chefOnHit (called in hitEnemy) = the pan block + its parry.
  ChefHit.daze sets stunnedMs directly (EnemyManager.stun caps bosses at 0.25 s). Waiter's platter = def.shield.
  PlayerStun is shared with castleguard.js (var, installed once). The hook pull uses the castletown shove.
## v3.6.7 tech: Castle guards (js/castleguard.js)
- GuardMixin (setupGuards / updateGuards) draws spears, the sword-staff, the Captain's greatsword + warnings, and moves
  the Captain's thrown sword (e.cSword). GuardHit: arc / line / near hit helpers (parry-aware), knock (uses the
  castletown shove), stun (p.stunMs: Player.update is wrapped to blank the inputs) and slow (p.guardSlowMs).
  castletown's wall slam calls p.onShoveWall(p) if set (the Captain's stun + slow).
## v3.6.5 tech: Mechanical Bombers (js/mechbomber.js)
- No main.js hooks. EnemyManager.die is wrapped (def.head -> spawn the head), EnemyManager.damage too (def.bombHead
  takes no damage). Elite floor fire = HazardManager.efires (explode / update / clear and Hud.drawHazards wrapped);
  it burns players (p.applyBurn), unlike lighting.addFire which only burns enemies. Parry = the usual melee
  dash-attack check (weapon class melee, p.reflectMs > 0, p.input.attack) on contact.

## v3.6 tech: the Chess Board (js/chess.js)
- room.chess (ChessGen.layout: 10x10 room = 8x8 board). startRoomFight -> startChess places pieces (enemies
  chessPawn ... chessKing, ai 'chessPiece' does nothing). ChessMixin owns their positions: e.chess {kind, color, c, r,
  dest, ms, hop}. chessState phases rest -> tell (lit squares) -> move -> rest; chessPlan picks the movers,
  chessMoves = real chess moves (the target player's square counts as a capture). EnemyManager.spawn is wrapped to
  make chess pieces immovable (and reset it for every other enemy); a player/piece collider makes them solid.
  The TEST_SHAPES entry is pushed in setupChess (no edit to debugrooms.js).
  v3.6.2: per-piece numbers in CHESS_PIECES (hp, dmg, moveMs). chessPlan adds King stomps (plan entry stomp:true,
  hits the 5x5 in chessLand) and CHESS_RULES.pawnMarch extra pawn steps. Rook slow: p.chessSlowMs -> p.extraSlow.
## v3.6 tech: crumbling floors (js/crumble.js)
- room.crumble = { rows: ['..~~ ..'] ('.' floor, '~' crumbles, ' ' hole), fall: 'pit' | 'cloud', damagePct }.
  crumbleRoom builds room.crumble.state once (kept on the room). Pit: a temporary room { pit: true, pitOf: origin }
  with a rope; ClimbBox is a scene.menu (mode 'climb'). CRUMBLE_RULES has the placeholder numbers.
  The Test Dungeon shapes + the "Fall:" button are added at runtime by crumbleTestTools (no edit to debugrooms.js).
  Cloud mode: cloudTarget(c, r) picks the floor to the right; this.cloudRides animates the dash (holes ignored meanwhile).
## v3.6 tech: dialogue (js/dialogue.js)
- scene.openDialogue({ lines: [{ name, text, portrait, side, color, flip }], choices: [{ label, value }], onDone(value) }).
  It's a scene.menu (mode 'dialogue'), so GameScene.update calls its update(dt) while the game is paused.
## v3.6 tech: story (js/story.js)
- Story.has/set/clear(flag), Story.ending(id, ms), Story.endingsCleared(), Story.splitAt(scene, stageId).
  Saved in SaveData.data.story (save.js blank/clean keep it). runStep → storyStep (scene.run.splits), winRun → storyWin.

## v3.5 tech (js/catacombs.js)
- Rat / Rat Pup run Isaac's Squirt / Dip controllers tick by tick (ratTicks, 30 ticks/s, momentum in Isaac px/tick,
  x1.6 x30 to our px/s). Sources for every number are in the RAT_RULES comment.
- js/debugrooms.js (after debug.js): TEST_SHAPES + DebugRoomsMixin.testShapeRoom(room) (called in startTestRoom);
  room.testFight makes a test room start its fight and clear (checkRoomState). TownGen.prison(..., forceKind).
- SECTION_TYPES.catacomb has stageStyle null (Graveyard.assign never picks it); CatacombGen.assign marks rooms.
  room.budgetMul scales a fight's budget (startRoomFight). applyRoomSize/updateCamera centre rooms smaller than the screen.
## Test bots (tools/bots, Playwright)
- runbot.py <sewer|castle> <weapon> [mobile]: plays a whole run (kills enemies, uses hatches, shops, buffs, paths,
  bosses) and reports page errors, stuck rooms and how far it got.
- hunt.py [weapons|skills|armor|enemies|bosses|all]: uses every weapon / skill / armor / consumable, spawns and kills
  every enemy, starts and kills every boss; prints any page error with what caused it.
- stuck.py: enters every room of two levels per stage and reports enemies or players inside walls.

## v3.4.2 tech
- STAGE_TYPES.x.difficulty = {hp, dmg, count}: EnemyManager.setLevel reads it from scene.stage() (stageHp/stageDmg,
  applied in spawn except bosses / boss parts); startRoomFight multiplies budget + maxCount by count.

## v3.4 tech (js/knightgear.js)
- KnightMixin: knightOnHit(e, dmg, owner, source) is called in hitEnemy (restrained = more damage; restrainChance
  procs; gargoyle bash). knightHitCheck runs at the TOP of onPlayerHit (before the 'none' early return): the Knight Shield
  reflect is recorded in Player.takeHit (wrapper) as p.shieldReflect while dashing with attack held.
- Knight Shield guard rides on p.barrierHp inside takeHit (added before, taken back after). p.guardHp / guardCdMs / guardIdleMs.
- ENEMY_SPEED_MUL (enemies.js) multiplies every spawned enemy's speed except bosses, boss parts and the gnome.
- Gargoyle AI sets e.gTell during the end of its cruise phase (tellFrac).

## v3.3 tech: Castle path (js/castletown.js)
- A stage can have its own `steps` (STAGE_TYPES.castle.steps = ['level','level','boss']) and `levels`
  (['town','prison']: STAGE_TYPES entries with `subLevelOf: 'castle'`). Use `this.runSteps()` instead of RUN_PLAN.steps,
  and `this.stage()` returns the CURRENT level's entry (runStep calls applyStage every step). `this.run.stageId` stays 'castle'.
  `runStageIndex(id)` / `runStageParent(id)` find where 'town' / 'prison' live (debug start section, Test Dungeon).
- Levels per stage are still counted from RUN_PLAN.steps (2): the castle also has 2 levels, keep it that way or fix startRun.
- TownGen.assign (after LevelGenerator) gives normal/start/exit rooms a 20×13 layout (`room.townTiles` = block texture per
  interior tile, `room.prisonCells` for the floor) and picks the brawl room (`room.brawl`). townRoom() re-textures blocks.
- Room sizes: TOWN_RULES roomCols/Rows (15×10) + largeChance (25%) of largeCols/Rows (20×13). Prison layouts:
  TownGen.PRISON_LAYOUTS; cells are {c0,c1,r0,r1,dc,dr,dir}. TownGen.corridor keeps the cross through the doors
  clear; fillPockets fills any tile not reachable from the room centre.
- Lighting.setRoom makes a NEW torches array (room.torches is shared with the room: clearing it in place wiped it).
- LoveFx.step refreshes e.tdx/tdy/hasLos (steer() reads them) and drops the love when the enemy is a bone pile.
- Lanes: the street through the side doors (tile rows mr-2..mr+1 interior) and through the up/down doors (mc±2) are kept
  clear; carts only run on a lane that is fully clear (setupCartLanes). Carts are drawn on `cartG` at depth −1 so they slide
  out from under the walls.
- Brawls reuse the survival arena code: `this.arena = {kind:'survival', cfg: BRAWL_TYPES.x, label}`; updateArena reads
  `a.cfg`; checkRoomState skips any survival timer; onRoomCleared → brawlReward (arenaReward).
- Shoves: `p.shoveMs/shoveX/shoveY/shoveSpeed/shoveWall` add to `p.pullX/pullY` in updateTown; a wall ahead with
  shoveWall > 0 = "Slammed!" (dotHit). Restrain: `p.restrainN/restrainMs` (slow via p.extraSlow, damage via a takeHit wrapper).
- buildWave wrapper: `stage.boost` (swap picks to prisoners/bombers) and `stage.squads` (guard squads).

## Phase 3c tech (mobile)
- js/mobile.js (after controls.js): IS_TOUCH (pointer: coarse + touch points, or ?touch), CONTROL_TYPES.touch
  (solo only; default on touch devices; Controls.allowed / fix / make wrapped), TOUCH_LAYOUT_DEFAULT
  (960x640 coords), TouchLayout (SaveData.settings.touch[id] = {x,y,s}), TouchController (poll() over
  scene.input.manager.pointers; same state/menu shape as KeyboardController), Magnifier (DOM canvas copy of the
  game canvas, needs render.preserveDrawingBuffer = IS_TOUCH), touchHoldGuard(fn) (no click after a hold),
  MobileScreen (Android fullscreen + landscape lock on first touch), TouchLayoutScene.
- main.js config: input.activePointers 4. Service worker (sw.js, network-first, cache papergame-v1) only on http(s),
  so file:// on lab PCs is untouched. Bump the cache name only if old files get stuck.
- index.html: viewport no-zoom, manifest, apple tags, #rotate overlay for portrait.
- Tests: CDP Input.dispatchTouchEvent (scratchpad tmob2.py). Double tap: tap < 350 ms, gap < 420 ms.

## Phase 3b tech
- js/arcane3b.js (after allies.js): textures (Arcane3bTextures in Boot), ally types skeleton + auraDragon
  (ALLY_TYPES tailTex/scale; AllyManager pool 16; allyDamage stat), Necromancer/Druid/Witch data, set bonuses.
- Reactions: GearFx.applyAll(scene, e, shotOrArea, owner, dmg) = react() first (needs e.burnUntil / chillUntil,
  set by GearFx.ignite / GearFx.chill with scene.time.now), then statuses. Tags: ignite=fire, chill=ice,
  chain|shock=shock, wind. Hex (e.hexUntil, x1.25 in hitEnemy), poison (bleed, no element).
- New stats: allyDamage, raiseChance (GameScene.onEnemyKilled), hexTime, hexChance. GameScene.roomKills.
- Skill kinds raiseArmy, harvest; tome page types summon / point / nova (+ heal); zone heal; burst drain.
- def.phaseOut (ShopLogic.unlocked), def.borrow (Archmage Staff, GearFx.borrowed).

## v3a.2 tech
- Merchant: run.merchant = {stage, state unseen/met/ordered/done, order[{cat,id,player,paid}], step}.
  GameScene.runStep -> planMerchant() sets this.merchantHere ('sell' | 'deliver' | null; 'gone' after delivery);
  advanceRun -> merchantStepEnd(). The merchant is its own sprite (this.mprop), so it can stand in a level room
  (room.type merchant, opts.merchant in LevelGenerator) or in a cleared arena next to the reward chest.
- Reflect: WeaponSystem.reflectShots (parry swings + every frame of the melee dash-attack window, Player.reflectMs).
  Reflected bullets have b.reflected; enemy def.reflectWeak multiplies their damage (King Inkblot / Princes x4).

## Phase 3a tech
- js/gear3.js (after skills.js): WeaponSystem.castShot(p, ctx, shot, angle) = one call for count/spread/pierce/
  homing/aoe/knockback/ignite/chill/chain/stun shots (GearFx.applyShot; effects on hit: GearFx.onBulletHit).
  GearFx.burst = circle hit (skills, tome novas). Weapon kinds orbit + tome. Skill kinds shot, burst, blink,
  zone, storm, freezeAll (+ d.mega -> SkillFx.mega banner/flash). ZoneManager (GameScene.zones; cleared on room change).
  SET_BONUSES + Stats.sets; Stats.build wrapped to add set mods. Stats.countSub now counts the item slot too.
  New stats: bossDamage, lifeSteal (GameScene.hitEnemy).
- js/arcane.js: textures (ArcaneTextures.make in Boot), reworks of staff/wand/fireball, all new gear data.
- Projectile weapons now go through castShot (weapon def = shot def; one shot: spreadDeg = random wobble).
- Bullets have ignite/chill/chain/stunHit (reset in ProjectileManager.fire). Careful: a killed bullet can be
  re-used by the next fire() in the same call, so copy its fields first (see GearFx.onBulletHit).
- Melee: wd.bossMul (default 1.25 for class melee), wd.rage; projectileEvery uses castShot (count/homing...).
- Warden reflect: Player.reflectMs (450 ms after a dash); melee behavior calls EnemyManager.reflectBall every
  frame while attack is held in that window; warden AI state 'ballBack' -> hit (reflect.hpPct) + stunnedMs.
- Enemy frozenMs (Snowgrave) = icy tint while stunned.

## v2.1 tech
- controls.js: KEY_SCHEMES (kbm, arrowsMouse, keysLeft, keysRight) + KeyBinds (saved overrides in
  SaveData.settings.keys) + one KeyboardController for all of them (mouse aim or auto-aim). Controls.clash =
  shared keys or both need the mouse. Controls.hint(type) builds help text from the real keys.
  ControlsScene (menus.js) = rebinding screen (main menu "Controls", start screen "Keyboard keys").
- inventory.js: TierStars (stars = tier+1, gold = newest), ItemStats.lines (numbers per weapon kind / armor / skill),
  InventoryMenu rewritten: select -> details + action buttons. Loadout.swapSlots. Empty weapon slots are allowed.
- hud.js: each player panel has its own graphics + objs list; Hud.covered(rect) fades panels/minimap to 22%
  when a player, enemy, enemy shot or worm segment is behind them.
- Debug menu is 2 columns: enemyHpPct, enemyDmgPct, bossArenaPct (GAME_CONFIG.debug), used by
  EnemyManager.setLevel and startEnemyBoss.
- Items can have debugOnly: true (only in the Test Dungeon, where Meta.off is true).
- TestPanel.contains(pointer) only blocks attacks over its real buttons.

## Phase 2 tech (Pencil Case, blueprints, tiers)
- js/meta.js: SHAVINGS_EARN, UPGRADE_TYPES (+ UPGRADE_BRANCHES), BLUEPRINT_TYPES, BLUEPRINT_DROP, Meta (rank/earn/buy/
  refundAll, effect helpers, rollBlueprint). Stored in SaveData.data.meta = {shavings, total, upgrades}.
- Meta.off = true in the Test Dungeon (no upgrades, no shavings, no blueprint drops there).
- Upgrade hooks: Player.metaMods (Stats.build), Player.erasers (die()), GameScene create (coins, potions), openShop
  (Piggy Bank, freeReroll), startRun (Supply Run), onRoomCleared (Second Wind), Meta.merchant*/shrineHpPct/treasure*.
- Blueprint drops: specials.js dropBlueprint/updateBlueprints/collectAllBlueprints (auto-collected on room change,
  hatch and game over, so they are never lost).
- Tiers: item postBoss N = shop tier N. ShopLogic.tierWeight favors the newest tier; shop cards show "★ NEW TIER".
  ShopLogic.maxTier() = Test Dungeon shop tier. Debug menu: "Bosses beaten (tiers)", "+200 shavings", "All blueprints".
- New weapon features: execute, bleedBonus (melee), heavyWave, spinKick.ring, auraShot.count/spreadDeg,
  fullFan (bows), injure + flyTexture (throws). WeaponSystem.fan() = n shots spread over an angle.

## v3.12 tech: wall exits + boss room in the level (js/exits.js)
- RUN_PLAN.steps = ['level', 'level'] (Castle: same, royalCastle: ['level']). No 'arena' / 'boss' steps any more
  (runStep still knows them; startArena / the hatch are only used by the Test Dungeon now).
- room.exits = [{ dir, kind: 'level' | 'stage' | 'win', to, label, style: 'door' | 'gate' | 'lit', locked }] and
  room.exitDirs[dir] = true: RoomManager.buildRoom leaves a gap in that wall, closeDoors() shuts it like a door
  (the room's fight / the boss), openDoors() opens it. clearExitApproach() empties the 2 tiles in front of it
  (and drops townTiles / castleTiles props there).
- startLevel -> exitsLevel(map, st) (after every *Assign): not the last level -> a 'level' exit on a free wall of
  map.exit; last level -> attachBossRoom(): a 'boss' room (room.bossId) next to map.exit (up first; grows the grid
  by 1 on every side if no cell is free), map.bossRoom / map.bossDir. Its exits: RUN_PLAN.stages[stageNum] (one door
  each; 1 = the far wall, 2 = the side walls, 3 = all), or a 'win' exit after the last stage.
- enterRoom -> exitsPrepare(room) BEFORE building (russiBossId + the enemy boss's arena size + setupRoom) and
  exitsRoom(room, viaDir) after (draws exits; first visit of a boss room: closeDoors + startBoss(id, room, viaDir)).
  startBoss / startEnemyBoss take (id, inRoom, viaDir): with inRoom they use that room (enemy bosses spawn across
  from the door); without it (Test Dungeon / debug buttons) they still build a room of their own.
- onBossDefeated: room.bossId -> exitsBossDefeated() (openDoors + redraw), else the old hatch.
- checkTransitions: walking out through an exitDirs gap -> takeExit(dir): 'level' -> shop -> buffs -> advanceRun;
  'stage' -> boss loot shop -> buffs -> goStage(id); 'win' -> boss loot shop -> winRun.
- updateExits: lit doors' lights (exitTopG, depth 82, above the darkness) + the exit's name over the head of a player
  near it. Labels are Text objects rebuilt by drawExits() on every room change.
- Bots: tools/bots/runbot.py walks out through exits (the path's biome after a boss).

## v3.12 tech: boss pedestals (js/pedestals.js)
- PEDESTAL_RULES (picks 2, noHitBonus 1, ...). Player.prototype.takeHit / dotHit are wrapped: p.hitsTaken counts
  'hit' / 'block' results and dot damage. exitsRoom -> pedestalsBossStart(room) zeroes it when the fight starts;
  exitsBossDefeated -> pedestalsBossDefeated(room) builds room.pedestals [{cat, id, bonus, x, y, ms, state, blocked}]
  from ShopLogic.bossLoot(currentBossId) (+ a newest-tier item when the boss has too few). room.pedPicked[playerIdx].
- pedestalsRoom(room) (from exitsRoom) rebuilds the name labels; updatePedestals draws (pedG, depth 4), shows the
  description (pedInfo) and gives the item with ShopLogic.give (empty slot, else the shared inventory).

## v3.12 tech: shop rooms (js/shoproom.js)
- specials.js planMerchant: runs set merchantHere = 'shop' (no more sell / deliver orders; MerchantMenu / openMerchant
  are unused now) -> startLevel asks LevelGenerator for a merchant room every level. enterSpecialRoom ->
  shopRoomEnter(room) draws the stall (shopStallG) and puts mprop (the merchant) at its middle; touchMerchant ->
  openShopRoom(room): room.shopStock / room.shopRerolls (per player) are created once and kept.
- GameScene.openShop(opts): ShopScreen (opts.stock / rerolls / subtitle / after) unless opts.bossLoot (Test Dungeon
  boss hatch: the old ShopMenu). ShopScreen has the same hide / show / close / cb.onInventory / cb.onDone as ShopMenu,
  and an `offers` getter (player 1's stock) for the bots.
- ShopStock.generate(p, level, bossesBeaten): SHOP_ROOM.stock { sub, cls, wild, consumable }; never items p wears;
  falls back to the class, any class, then the next items to unlock (ShopLogic.fillUp).
- ShopScreen nodes: menu buttons (owner = player) + offer / reroll rows (buy view) or sell rows + 'page' (sell view).
  Solo: a details panel under the list; co-op: the speech box reads out the last-moving player's item.

## v3.12 tech: the Sewers (js/sewers.js)
- Layout chars: '~' water, '=' bridge (floor). SewerGen.assign (startLevel -> sewerAssign, AFTER exitsLevel so exits get
  bridges too) gives 15x10 rooms a channel; SewerGen.connected() checks every floor tile + every door's inside tile.
- sewerRoom(room) (enterRoom, after players are placed): water tiles -> rooms.grid = 1 (walkers path around, nothing
  spawns there) + rooms.water[i] = 1 + an invisible static body in rooms.waterBlocks (players and enemies collide with it,
  except def.ghost / def.flying). Shots only overlap blocks / doorBlocks, so they fly over the water.
  rooms.hasLineOfSight(x1, y1, x2, y2, overWater): overWater = true ignores water (bats).
- Sewer look: walls -> 'sw_wall_a' / 'sw_wall_b', blocks -> 'sw_block', tinted by SEWER_RULES.palettes[level in stage].
  drawSewerFloor (main.js drawFloor) draws stones, moss, water, curbs and planks. updateSewers animates falling water.
- Bat: ENEMY_TYPES.bat (flying), ENEMY_AI.bat, texture through a FoeTextures.make wrapper; sewerView flaps / flashes it.
- Necrotery arrival: sewerAssign makes map.start a graveyard (Graveyard.layout) with room.pipeArrival = a free wall;
  sewerRoom draws the pipe and, on the first visit, puts the players in front of it.

## v3.12 tech: the Sewer Depths (js/sewers.js + exits.js)
- STAGE_TYPES.sewerDepths { subLevelOf: 'sewer', altOf: { stage, step: 1 } }; STAGE_TYPES.sewer.altLevels = ['sewerDepths']
  (debugSections + runStageIndex know altLevels). run.alt = { step, id }: GameScene.stage() returns that stage for that
  step (goStage clears it). startRun: dbg.startSection = an altOf stage starts at its step with run.alt set.
- The pipe: sewerAssign (Sewers' level 1) adds an exit { kind: 'alt', to: 'sewerDepths', style: 'pipe', locked } to the
  dead end with the fewest doors (deepest). locked = !sewerDepthsOpen() (Story ending 'main' or debug.depthsOpen):
  a locked exit has no gap (no exitDirs). takeExit 'alt' -> buffs -> run.alt = { step + 1 } -> advanceRun.
- Look 'depths' (dark: true): SEWER_RULES.palettes[2]; Lighting.alphaMul / darkColor (lighting.js fill) make the
  darkness lighter and blue; drawOvergrowth (vines, moss, mushrooms) + updateSewers adds the mushrooms' lights.

## Save data (js/save.js)
- localStorage key 'papergame.save.v1': { version 1, kits: {id: true}, bestiary: {id: {seen, kills}}, stats: {runs, bestLevel} }. Works on file:// (Chrome/Edge) but only in that browser on that PC → main menu has Export save (downloads papergame-save.json) / Import save (file picker). All offline.
- Writes: right away for new kits / new bestiary pages; kill counts every ~2 s, on room clear, boss, game over, and when the tab is closed/hidden. Test Dungeon never records anything.
- Starter kits (KIT_TYPES): Knight = Blacksmith's First Sword + Knight Armor · Monk = Martial Arts, Vol. 1 + Monk Robe · Archer = Short Bow + Training Archer Cloak · Hunter = Hunter Knife + Apprentice Hunting Gear.
- Unlock (Kits.check, every 0.5 s in a run): every slot holds items of that sub class ("Any" items of the same main class count, e.g. Sharpening Stone for Knight/Monk). If the sub class has fewer items of a kind than slots (Hunter: 1 skill), only that many are needed and the other slot must be empty. Adding items later updates this automatically. Boss loot never counts.
- Bestiary (js/bestiary.js): BESTIARY_ENTRIES in page order; known after first seen (spawn). Stats/abilities read from ENEMY_TYPES/BOSS_TYPES. Unknown = dark silhouette + "(unknown)".
- Screens (js/menus.js): MainMenuScene → WeaponSelectScene ("Choose your start": one row. An unlocked kit REPLACES its basic starter (Short Bow → Archer, Sword → Knight); Monk/Hunter kits are added once unlocked; locked kits are not shown) → GameScene → GameOverScene (R = again, M = menu). PencilCaseScene, BestiaryScene (A/D turn pages).

## Debug menu + Test Dungeon
- Type "debug" on the main menu or the start select. Save tools: Unlock all kits, Reveal bestiary, Delete save (click twice).
- Type "debug" (old note: on the weapon select screen). Settings (start level, coins, start in shop, boss now, count skipped bosses, post-boss only, god mode) last until the page is reloaded.
- TEST DUNGEON: one closed room, nothing spawns on its own. Side panel ([T] hides it): spawn any enemy (x1/x3), clear, boss, god, level ±, +500 coins, shop, room layout, cycle player 1's weapons/armor/skills/item. Code: js/debug.js (DebugMenu, TestPanel) + GameScene.startTestDungeon / startTestRoom.

## Shop / selling
- Shop stock is always 4 weapons, 3 armor, 2 skills, 2 items (solo and co-op). If a level has fewer unlocked items (level 1 has 1 armor), the next items to unlock fill the gap. Boss loot is shown on top of that.
- Shop: small cards (name, class, price) on the left, big detail panel on the right (one per player in co-op), Reroll / Inventory / Ready buttons under it.
- Selling: only in the shop's inventory ("Sell items" toggle, per player). 30% of price (SELL_RATE 0.3 in inventory.js). Consumables sell one at a time for 30% of one unit's price. Coin drops scale by GAME_CONFIG coinIncome (0.64). You can't sell your last weapon.

## Performance
- Profiled: no leaks (object count, memory and step time stay flat over many rooms). The slowdowns came from text: every setText re-uploads a texture to the GPU, and MP text changed every frame during regen. HUD text now refreshes max 5×/s.
- F8 = performance overlay (FPS, worst frame, objects, enemies, memory, renderer).
- If a lab PC is still slow: open index.html?canvas to force the Canvas renderer (bad GPU drivers).
- Below 20 FPS the game runs in slow motion on purpose (maxFrameMs 50) instead of teleporting.

## Melee item sheet (beta values)
Shared: Sharpening Stone (item, L1, 15): 60 s melee +20% dmg, 10% crit.
Knight:
- Blacksmith's First Sword (starter, 30): 24 dmg, 0.38 s, 120°, parry.
- Longsword (L2, 40): 34 dmg, 0.55 s, longer reach, 150°, parry.
- Knight Armor (L2, 40): def 20%; holding Melee: +12% speed, +15% dmg.
- Lunge (skill, L3, 40): 25 mana, 5 s. Homes through 2 + Knight items (max 6) enemies; 2.5x weapon hit with a Knight weapon, else 15.
- Onslaught (skill, L2, 40): 20 mana, 5 s. FLURRY: plant your feet, 5 slashes in front over ~0.8 s, each 0.6x your sword hit (6 without a sword), last one big knockback; -30% damage taken meanwhile.
- Dragonsteel Longsword (post-boss, 90): 46 dmg; every 3rd swing in a row = heavy slash 110, stun 1.5 s.
- Enchanted Sword (post-boss, 85): 40 dmg, 130°; every 2nd swing fires a spectral sword (30, pierces 3).
- Blacksmith Armor (post-boss, 85): def 28%, skills -20% cooldown, Sword +20% dmg, Knight weapons +20% attack speed.
- Noble Armor (id princeArmor; post-boss, 110): def 28%, +50% coins. (Was "Prince Armor", def 35%.)
Monk:
- 1st Martial Arts Scroll (L1, 30): punches 24, max 2 targets, very close. Double-tap: spin kick 270°, 40, stun 1 s, big knockback, 2 s cd.
- 2nd Martial Arts Scroll (post-boss, 80): 30 dmg, more reach; same target again = +8%/hit up to +80%. Spin kick 55.
- 1st Aura Scroll (L3, 40): punches + 5 mana per punch for an aura fist (18, pierces 3, short range).
- 2nd Aura Scroll (post-boss, 85): punches 28 + 6 mana per punch for a homing aura sphere (24).
- Monk Robe (was Monk Vest; L2, 35): def 5%, +20% atk speed (+35% Monk), 15% dodge, +25 mana, +30% regen.
- Amulet Robe (post-boss, 95): def 15%, dodge 20%, +40 mana, +60% regen, +20% atk speed (+35% Monk), Monk +20% dmg. Dash → 3 s Amulet Rush (+20% speed, +15% dodge, +20% atk speed). Enemies that hit you get stunned: 800 ms × 35 / their max HP (0.15–1 s). TODO sound: special hit sound.
- Aura Push (skill, L2, 30): 25 mana, 6 s. Radius ~2 tiles: 8 dmg, stun 1 s, huge knockback (tanks don't move).
- Kaan Sai (skill, italic, L3, 40): 30 mana, 6 s. Dashes into every stunned enemy nearby (max 6), 30 each; none stunned = kick nearest.
- Pocket Sand (item, L1, 14, x2): stuns the 3 nearest enemies for 4 s.
- Mana Candle (item, L1, 14): 60 s mana costs -30% Monk / -20% others.
Old Arcane items (Wand, Mage Staff, Mage Robe, Fireball) and Whirlwind = placeholders until remade. Dagger, Iron Plate, Guardian Mail, Paper Barrier were REMOVED. Buckler is now Melee · Knight · Shield.

## Files
- index.html — loads phaser.min.js, then: controls, mobile, menu, items, weapons, skills, gear3, arcane, player, projectiles, coins, enemies, foes2, bosses, allies, arcane3b, hazards, chains, throwables, rooms, level, hud, inventory, shop, stages, save, meta, menus, bestiary, runmenus, specials, lighting, necrotery, titan, pickups, hunter, debug, main.
- phaser.min.js — Phaser 3.90.0, local copy. Never use a CDN.
- js/controls.js — KeyboardMouseController: poll() once per frame → controller.state (gameplay buttons) and controller.menu (menu input). Only place that reads keyboard/mouse.
- js/mobile.js — touch controls, layout editor, magnifier (Phase 3c tech).
- manifest.json, sw.js, icon-*.png — phone install / offline (website only). HOSTING.md = how to put it online.
- js/menu.js — MenuNav: per-player cursors over menu "nodes" (keys + mouse hover/click).
- js/items.js — POST_BOSS_1, STAT_DEFAULTS, ARMOR_TYPES, EFFECT_TYPES (timed buffs), CONSUMABLE_TYPES, PASSIVE_BUFFS, Catalog, Stats (final stats; classMods match class/sub/type; countSub).
- js/weapons.js — WEAPON_TYPES (incl. visual), WEAPON_BEHAVIORS (charge / melee / projectile / shield), WeaponSystem (arc hits with max targets, ramp, heavy combo, spin kick, spectral/aura shots, parry, shield check).
- js/skills.js — SKILL_TYPES, SKILL_BEHAVIORS (incl. homingDash, lineDash, push), SkillSystem (tryUse, dash-skill movement).
- js/player.js — PLAYER_BASE_STATS + Player (loadout, effects, stats, hp/mana, dash, takeHit with shield/defense/dodge/barrier).
- js/projectiles.js — ProjectileManager (pools; pierce, explode-on-hit, bomb fuse, homing).
- js/coins.js — CoinManager (coins go to team.coins).
- js/enemies.js — ENEMY_TYPES, ENEMY_AI, EnemyManager (pool, stun, parry hook, targets() = enemies + surfaced boss parts for all weapons/skills).
- js/bosses.js — BOSS_TYPES (bookworm, smallWorm) + BossManager (worm trail/path, burrow-warn-surface states, splitting, spit, holes). A second BossManager (scene.minorWorms, minor mode) runs the Small Worms.
- js/allies.js — ALLY_TYPES (wormling, hog, decoy) + AllyManager (pooled helpers that hunt enemies; enemies target them via EnemyManager.allies; taunt = preferred target).
- js/hazards.js — HazardManager: enemy bombs (lob → direct hit or ground bomb with fuse) and bear traps. Pooled.
- js/chains.js — ChainManager: Chained Prisoners' chain (verlet rope, wall push-out, tether, flail, speed-gated damage). Pooled.
- js/throwables.js — ThrowManager: tomahawks (fly → stuck → return / pick up, wall stun).
- js/rooms.js — ROOM_LAYOUTS (8 layouts; rules at the top of the file).
- js/level.js — LevelGenerator + RoomManager.
- js/hud.js — Hud: panel (HP/MP + slot bar + effect timers), minimap, enemy bars/stun dots, held-weapon visuals, swings, shield, barrier, explosions, warnings, float text. Drawing only.
- js/inventory.js — Team (shared coins + stash), SLOT_LIST, Loadout (equip rules), Selling, InventoryMenu (Tab screen, sell mode in the shop).
- js/shop.js — SHOP_SETTINGS, ShopLogic, ShopMenu, BuffMenu.
- js/save.js — SaveData (localStorage + export/import), KIT_TYPES, Kits (unlock check).
- js/menus.js — MenuUI helpers, MainMenuScene, PencilCaseScene, KitCard, WeaponSelectScene (start select).
- js/bestiary.js — BESTIARY_ENTRIES + BestiaryScene.
- js/stages.js — run/stage data (see Phase 1 tech).
- js/foes2.js — stage-2 enemies + enemy bosses (AI mixed into ENEMY_AI / EnemyManager).
- js/runmenus.js — PathMenu, MerchantMenu.
- js/meta.js — Pencil Case upgrades, shavings, blueprints (see Phase 2 tech).
- js/specials.js — RunRoomsMixin: special rooms, arenas, enemy bosses, shared boss bar.
- js/debug.js — DebugMenu (select screen) + TestPanel (Test Dungeon side menu).
- js/main.js — GAME_CONFIG, TextureFactory, BootScene, WeaponSelectScene, GameScene (modes play/inventory/shop/buffs, rooms/levels, collisions, hitEnemy (crits), onEnemyKilled (coin bonus), onPlayerHit (dodge text, Amulet stun), explode, onParry, useConsumable), GameOverScene.

## Art (sprite sheet)
- art/papergame-sprite-template.svg: Inkscape template, everything at 2x game size. Layers: 1 Guides (locked), 2 Current art (locked, 35%), 3 YOUR ART. Export: hide 1+2, File > Export > Page, PNG, 96 dpi.
- Players: 32x32 sprite box (hitbox stays 26). One look per armor (armor_<id>), shared by both players; P1/P2 'no armor' looks are separate. Weapons: only the weapon; charge rings, ammo pips, swing arcs stay code-drawn. Weapon red dot = player center (rotation point), at (24, 28) in the 96x56 box.
- art/sprite_map.json: where every sprite box is (x, y, w, h in the 2x sheet, game size, hand point for weapons). Used to slice the finished sheet.
- art/make_template.py + grab_textures.py: tools that rebuilt the template (dev only, not used by the game).
- Plan when the art comes back: slice the PNG by sprite_map.json, embed it as base64 in js/assets.js (file:// can't load .png files into WebGL), and swap TextureFactory textures for the drawn ones. Room = one background image + door / wall patch pieces on the door gaps + random obstacle variant per block tile.

## Rules
- Runs from file:// offline. Classic <script> tags only. No modules, npm, build step, CDN or network.
- No image/audio files yet; shapes only. Later: assets.js with embedded data.
- `players` array always (even with 1). Each player has its own controller.
- Game loop: poll controllers → (menu open? update menu, game paused) → input → logic with delta time → view.
- Content = data objects (ENEMY_TYPES, WEAPON_TYPES, SKILL_TYPES, ARMOR_TYPES, CONSUMABLE_TYPES, PASSIVE_BUFFS, ROOM_LAYOUTS).
- Anything that hits "all enemies" loops over EnemyManager.targets() (never enemies.group directly), so bosses are included.
- Every hit on an enemy → GameScene.hitEnemy() (boss parts are routed to BossManager.damage); every kill → onEnemyKilled(); every hit on a player → Player.takeHit(amount, fromX, fromY).
- Stats are rebuilt (Stats.build) only when gear changes, never per frame.
- Pools for enemies, bullets, coins, effects, hazards, chains, axes, allies. Caps in GAME_CONFIG. No per-frame allocations.
- Text objects: only setText when the value changed, and throttle anything that changes every frame.
- Menus are built once when opened/changed (not every frame).

## Tuning quick reference
- Rooms, enemy budget, scaling, heal per room: GAME_CONFIG (main.js)
- Test helpers: GAME_CONFIG.debug (main.js): startLevel, startCoins, bossNow, startInShop (start in the shop before startLevel), skippedBossesCount (starting at level 4+ counts skipped bosses as beaten → post-boss items/enemies), postBossShopOnly.
- Shops favor post-boss items after a boss: SHOP_SETTINGS.postBossWeight (2.5x).
- Enemy stats, coin drops: ENEMY_TYPES (enemies.js)
- Player base stats, dash: PLAYER_BASE_STATS (player.js)
- Weapons / skills / armor / consumables / buffs: their *_TYPES tables (prices are there too)
- Shop stock counts, reroll price, buff choices: SHOP_SETTINGS (shop.js)
