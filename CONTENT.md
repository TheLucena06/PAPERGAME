# CONTENT – what is in the game, with numbers

(Was SPOILERS.md. No more secrets: the player is part of the design now.)

## Secrets
- Gnome kit: in ONE run, kill a gnome as the first kill of a room 5 times
  (GAME_CONFIG.secrets.gnomeFirsts). Unlocks the Gnome kit: Gnomish Pickaxe + Miner's Helmet
  + Minecart skill (all `blueprint: 'gnome'`: never in shops until the gnome blueprint is found –
  gnome kills drop the blueprint, 7%).
- A small "...n/5" pops over the gnome when it counts.

## Gnome (enemy)
- Rare (weight 0.7, cost 3, max one per room), from level 1, pre-boss too. ~20% of level-1 rooms.
- 55 HP, speed 255, weaves side to side, stab dash (20) when within 95 px, then flees 0.65 s.

## Miner items
- Gnomish Pickaxe: 24 dmg, 0.54 s, 3rd swing in a row = heavy (42, stun 0.4 s). Breaks obstacle blocks:
  1 coin each (the room remembers broken blocks).
- Miner's Helmet: 4% def, broken blocks give 2 coins and heal 1, +10% Miner damage.
- Minecart: 30 mana, 9 s cd. Ride 1.4 s, 22 dmg + big knockback, bounces twice, smashes blocks, invulnerable.
  (Nerfed in v2.1: the kit was far too strong, mining gave 6–12 coins per block.)

## v3.12 – Run revamp, part 5: the Sewer Depths (placeholder level) – js/sewers.js
- The Sewers' level 1 has a HUGE PIPE in the wall of a dead-end room, next to the normal exit ("Continue in the Ink
  Sewers"). It's BARRED (padlock) until you have beaten the main route once (won a run); then it's open, with
  "Go to the Sewer Depths" written by it. Walk in -> free buff -> the Sewer Depths, INSTEAD of the Sewers' level 2.
- The Sewer Depths: a dark (lighter than the Necrotery), blue, overgrown sewer: vines and moss on the walls, glowing
  water, glowing mushrooms that light the dark, wall torches like the Necrotery. Water channels + bridges like the Sewers.
- PLACEHOLDERS until the owner designs them: the Sewers' enemies, and King Inkblot as its boss (its own boss comes
  later). Its boss room leads to the Necrotery like the Sewers' (you arrive out of the pipe in the graveyard).
- Debug menu: "Sewer Depths pipe open" (open it without winning a run); "The Sewer Depths" is a start section and a
  Test Dungeon section.

## v3.12 – Run revamp, part 4: the Sewers rebuilt (owner's references) – js/sewers.js
- A medieval sewer: brick walls and flagstone walkways in brown / green with moss (level 1); level 2 turns greyer,
  on the way into the Necrotery. Stone pillars instead of plain blocks.
- WATER CHANNELS: 75% of the fight rooms (and half of the first rooms) have a 2-tile-wide channel across the room
  (along the top, the bottom, the left or the right side). You can't walk or dash on the water; shots fly over it,
  walking enemies go around it. Plank bridges cross it: always in front of a door on that side, plus 1 more.
  Grates in the walls pour water into the channels.
- NEW ENEMY, the BAT (Ink Sewers, after the Bookworm): flies over the water, buzzes around you like Isaac's flies (a
  bit faster and smarter: it circles you when close), then hovers, flashes red (0.42 s) and darts at you.
  PLACEHOLDER numbers: 14 HP, speed 185, touch 5, dart 9 (470 px/s for 0.3 s, every 2 s), cost 1, weight 2.2, coins 1-2.
- Sewers -> Necrotery: the Necrotery's first room is a graveyard, and you climb out of a big sewer pipe in its wall.

## v3.12 – Run revamp, part 3: the shop is a room (owner's design) – js/shoproom.js
- Every level has ONE SHOP ROOM (a dead end, gold dot on the minimap): the wandering merchant behind his market stall.
  Walk up to him: his shop screen opens. Left: Buy / Sell / Equip / Talk / Exit; right: the merchant (his sprite,
  5x bigger) behind his counter, and a speech box where his words type out.
- A smaller, TARGETED stock: 6 items per player instead of 11 for everyone (4 weapons, 3 armor, 2 skills, 2 items):
  2 for your subclass, 1 for your class, 2 wildcards (each one is for your class at your Personalized Shop %),
  1 item (potion, bomb...). Your subclass / class = what most of your gear is (weapons count double).
  Items you're wearing are never offered. Reroll: 5 coins, +5 each time (in that room). The stock stays when you leave
  the room and come back. PLACEHOLDER split (2 / 1 / 2 / 1): the owner asked for 6, the split is open.
- Sell: your equipped gear (never your last weapon) and the shared inventory, for 30% (unchanged).
  Equip: the inventory screen. Talk: the merchant's lines (PLACEHOLDER lines, the devs write the real ones). Exit / Esc.
- Co-op: one section per player on the left (own menu, own 6 items, own cursor); the screen closes when both pick Exit.
- No more shop screen after every level: levels end at the exit -> free buff. The wandering merchant's ORDERS are
  gone (he's always the shopkeeper now). Supply Run (Pencil Case) and the debug shops use the new screen.

## v3.12 – Run revamp, part 2: boss loot on pedestals (owner's pick) – js/pedestals.js
- When a boss dies, 2 of its own items (random, out of its loot list) rise on stone pedestals in its room.
  Each player takes ONE for FREE by walking onto it; when everyone has taken one, the rest sink away.
  (Before: every boss item was offered in a boss loot shop, for its price.)
- SKILL PAYS: a NO-HIT kill (no player hit, blocked hits and leech / curse damage count too) adds a 3rd pedestal.
  The Bookworm has 4 items of its own; bosses with only 2 (King Inkblot, the Warden, the Dead Titan) put an item of the
  newest unlocked tier on the 3rd pedestal instead (gold ring). The Castle bosses have no loot (the run ends there).
- Walk near a pedestal to read the item. An item can be taken once it has risen (0.9 s), and not by standing on its
  spot when it rose (step off first). The boss loot shop is gone: boss exits go straight to the free buff.

## v3.12 – Run revamp, part 1: wall exits, the boss room in the level (owner's design) – js/exits.js
- Every biome is 2 levels. The 60 s survival / champion ARENA between them is gone (the timed brawls inside the Town
  and the Prison stay). The arena paid shavings (SHAVINGS_EARN.arena) + a reward chest: those are gone with it.
- No more hatch: a level ends at a DOOR IN A WALL of its last room, with its name written next to it
  ("Continue in the Notebook", "Continue in the Ink Sewers", "Go to the Prison": the Town's is a gate). It opens when
  the last room is cleared; walk through it -> shop -> free buff -> next level (same as the hatch did).
  Level shavings are now paid when the last room is cleared (same amount).
- The BOSS ROOM is part of the biome's 2nd level: one more room on the map, next to the last room (red frame and a
  skull over its door, a red dot on the minimap). Its door locks while the boss is alive; the boss appears across
  the room from the door. You can walk back into the level after the kill.
- After the boss, the boss room's EXITS open, one per next biome: the old "Choose your path" screen is gone.
  The Notebook's boss room (tutorial) gets two lit doorways with pencil writing and a pencil arrow:
  "Go to the Ink Sewers" / "Go to the Town". The other bosses: one door ("Go to the Necrotery", "Go to the Castle"),
  the last boss: "Finish the run". Walk through -> boss loot shop -> free buff -> next biome (for now: part 2 puts
  the boss loot on pedestals in the room).
- The quick shop right before the boss is gone (part 3 puts a shop room in every level).
- Debug: "Boss now" starts the biome's 2nd level and walks you into its boss room.

## v3.11.1 – Monk names regularized (owner) – a library of volumes
- Numbered books are a series: 1st-4th Martial Arts Scroll → Martial Arts, Vol. 1-4; 1st-4th Aura Scroll → Aura
  Combat, Vol. 1-4. Scroll of Failed Anger Management → Failed Anger Management: Vol. 1 (a Vol. 2 is planned).
- One-off books: Scroll of Aura Dashing → Aura Dash: Single Volume; Deflecting Scroll → Deflection: Single Volume.
- Garments: Monk = Robe, Archer = Cloak (Training Archer Robes → Training Archer Cloak).
- Same items, same numbers, same ids (saves keep them). Portuguese names: see the text sheet.
## v3.11 – Cardiac Strike: Single Volume + Karma: Single Volume (new ★★★★ Monk skills, owner's designs) – js/monkskills4.js
- Cardiac Strike: Single Volume: for 5 s, every close-range Monk hit (any Monk weapon but the Aura Scrolls) marks the enemy's
  heart. The heart beats faster and faster and 2.5 s later it stops: 90 damage ("Cardiac arrest!"). One mark per
  enemy at a time. 50 mana, 18 s cooldown, 200 coins (PLACEHOLDERS but the 5 s).
- Karma: Single Volume: for 7 s, every enemy that dies (anyone's kill) heals you 7.5% of your max HP; a golden spark flies
  from it into you. 40 mana, 22 s cooldown, 200 coins (PLACEHOLDERS but the 7 s and 7.5%).
## v3.10.9 – balance (owner)
- Longsword: slower, 550 → 650 ms per swing (PLACEHOLDER amount).
- 1st Martial Arts Scroll: slightly longer reach, 46 → 52 px (PLACEHOLDER amount).
- Gargoyles (graveyard enemy, not the Demonic Gargoyle): 10% slower, so you can outrun them: walk 150 → 135,
  dive 440 → 396.

## v3.10.8 – Incense (new ★★ Monk skill, owner's design) – js/incense.js
- Light an incense stick where you stand: a circle of smoke (190 px, about 3 tiles) for 8 s. While you're inside:
  +15% dodge and +10% crit chance. Enemies inside move AND attack 35% slower (easier to land punches). One incense
  per player (a new one replaces the old). Bosses' body parts aren't slowed.
- 30 mana, 14 s cooldown, 80 coins. Crit +10% is the owner's; everything else PLACEHOLDER.
## v3.10.7 – Spiritual Robe + Focus Robe (new ★★★★ Monk armors, owner's designs) – js/monkrobes.js
- Spiritual Robe: def 20%, +40 max mana, +80% mana regen, skill cooldowns -25%. Every punch that lands with a Monk weapon
  gives 3 mana back (not the Aura Scrolls: they spend mana).
- Focus Robe: def 15%, +15% speed, dodge 35%, +35% attack speed. Enemies that hit you are stunned like with the Amulet / Rope
  Robe, but 60% longer. Every dodge takes 4 s off both skill cooldowns ("-4s").
- SPIRIT BURST (Spiritual Robe, owner's pick): every 100 mana you spend, any way (spells, aura shots, the 4th Aura
  Scroll's drain...), releases a pulse around you: 40 damage, 150 px, big push (PLACEHOLDER). Little cyan flames
  around you fill up toward the next one.
- COUNTER (Focus Robe, owner's pick): after a dodge, your next melee hit (within 4 s) is a sure crit (x2) and stuns
  for 1 s ("Counter!"; PLACEHOLDER times). A teal glint circles you while it's ready.
- 200 coins each; every number but the 4 s is a PLACEHOLDER.
## v3.10.6 – Deflecting Scroll (new ★★ Monk skill, owner's design) – js/deflect.js
- For 5 s you CATCH every enemy projectile that reaches you, with no damage: shots of every kind (burning ones
  don't burn), Bomber / Mechanical Bomber bombs (in the air or on the floor next to you), the Chef crew's knives,
  platters and hooks, and the Captain's thrown sword (it still flies back to him, it just can't cut you). A paper seal spins
  around you; the caught shots circle you. When the 5 s are up, your next attack throws them all back into the
  enemies (shared out among the nearest, x1.5 damage each, PLACEHOLDER). Caught nothing = nothing happens.
- 50 mana, 18 s cooldown (owner). Up to 30 shots, 80 coins (PLACEHOLDERS).
## v3.10.5 – Bamboo Staff (new ★ Monk weapon, owner's design)
- A long bamboo pole: 18 per hit, up to 2 enemies, medium reach (92 px; fists reach 46-62), 420 ms. Like the Monk's
  punches, hitting an enemy that is winding up / telegraphing an attack cancels it (0.2 s stun, 0.7 s before it may
  attack again; not bosses). 40 coins. All numbers PLACEHOLDERS ("medium range, mediocre damage").

## v3.10.4 – Aura Dragon + Aura Dashing: spectral light blue, calmer dragon (owner)
- Aura Dragon: now a pale light-blue spectral dragon (was fiery orange), and WAY slower: 280 speed (was 540), turns
  about half as fast. When there's nothing to hunt it hovers behind your shoulder, drifting gently up and down and
  looking where you look (it used to circle you at full speed). It also eases off near enemies instead of looping
  around them. Same bites (30 + the small burn), same duration. Mega-spell flash: light blue.
- Scroll of Aura Dashing: its aura, flames and dash blasts are spectral light blue too. The Aura Scrolls keep their
  yellow / orange.
## v3.10.3 – Monk close-range pass (owner)
- Monk punches CANCEL charge-ups: hitting a regular enemy with a Monk fist weapon while it winds up / telegraphs / casts
  an attack stuns it 0.2 s (the attack is lost) and it can't attack again for 0.7 s ("Interrupted"). Not bosses or
  mini-bosses (PLACEHOLDER times).
- Aura Scrolls nerfed (they were melee + free ranged damage): punches -25% (1st 24 → 18, 2nd 28 → 21, 3rd 32 → 24),
  mana per aura shot +40% (5 → 7, 6 → 8, 7 → 10). The shots themselves are unchanged. (PLACEHOLDER amounts.)
- Scroll of Failed Anger Management fixed: swings 26 → 36 (★★★ level, like the 3rd Martial Arts Scroll) and its
  paper sheets now fall ONTO the enemy you hit (0-28 px instead of 45-95 px away, where they mostly missed).
## v3.10.2 – 4th Aura Scroll (new ★★★★ Monk weapon, owner's design) – js/aurasphere.js
- Hold attack: an aura sphere floats where you aim (the mouse cursor; gamepad / phone: 170 px along your aim) and
  hits every enemy it touches (8 every 0.2 s). Let go: it POPS, an area hit that grows the longer you held: from
  20 damage / 60 px to 130 / 140 px at 3 s (a ring on the sphere fills up; full = it glows). It grows while charging.
- It lives on mana: 15 mana a second while held; out of mana = it pops. ★★★★, 200 coins; all numbers but the tier
  PLACEHOLDERS. Swapping weapons or leaving the room drops the sphere without a pop.
## v3.10.1 – 4th Martial Arts Scroll (new Monk weapon, owner's design) – js/martial4.js
- Hold attack: a barrage of very quick close-range punches (12 each, one every 80 ms = 150 per second before attack
  speed, up to 3 enemies, reach 54). A ring around you fills while you keep it up.
- Kept it up for 2.5 s (the ring glows)? Let go: a kick in front of you (120, up to 6 enemies, huge knockback,
  stun 1.6 s). Let go earlier: nothing.
- ★★★★, 200 coins; all numbers but the 2.5 s are PLACEHOLDERS.
## v3.10 – Rope Robe (new ★★★ Monk armor, owner's design) – js/roperobe.js
- Def 15%, dodge 20%, +20 max mana, +40% mana regen, +20% attack speed (Monk weapons: +40% and +30% damage).
- Enemies that hit you get stunned (like the Amulet Robe) and KNOTTED: a stack, up to 6, lasting 40 s (each new knot
  refreshes it). Per knot (PLACEHOLDER values; at 6 knots in brackets): the enemy attacks slower (attack cooldowns
  tick 12% slower per knot [x0.58]), deals 5% less damage [-30%], moves 3% slower [-18%], and you dodge ITS hits 4%
  more often [+24%, on top of your dodge]. Knots show as a rope around the enemy + one little knot each.
- 140 coins (PLACEHOLDER). Not on bosses' body parts.

## v3.9.3 – Armor Shine (new ★★★ Knight skill, owner's design) – js/armorshine.js
- Your armor flashes: every enemy within 4.5 tiles (288 px) of you is BLINDED. A blinded enemy can't see you and
  forgets where you were: it wanders around and doesn't attack until it can see again.
- How long: 1.5 s + 0.1 s per 1% of your defense (0% = 1.5 s, 25% = 4 s, 40% = 5.5 s, the 60% cap = 7.5 s).
- Bosses and mini-bosses aren't blinded. 35 mana, 10 s cooldown, 140 coins (PLACEHOLDERS, like the duration rule).
- Blinded enemies: a white glare over the eyes + sparkles over the head (they flicker just before it wears off).
## v3.9.5 – two ★★★ Monk items (owner's designs) – js/monkscrolls.js
- Scroll of Aura Dashing (skill, 140 PH): for 20 s, every dash costs 10 mana and blasts off: a burst of aura
  around you (120 px, 16 damage, PH) that knocks back every enemy near you. Not enough mana = a normal dash.
  30 mana, 30 s cooldown from the cast (PH). An aura circles you while it lasts (flickers in the last 2 s).
- Scroll of Failed Anger Management (weapon, BLUEPRINT, 140 PH): a paper scroll used as a club. Swings 26, up to 3
  enemies, 400 ms (PH). Every hit sends 2 paper sheets flying off the enemy: they flutter down 45-95 px away and hit
  whatever they land on (12 each, 30 px, PH). Its blueprint drops from champions, mimics and bosses.
## v3.9.4 – renames (owner)
- Iron Knuckles → Iron Straps (Monk weapon, blueprint too; HUD label STRP). Monk Vest → Monk Robe (Monk starter
  armor; HUD label ROBE). Same items, same numbers; saves keep them.
## v3.9.2 – Lunge: more i-frames (owner)
- Lunge (Knight skill): after the dash you stay unhittable for 0.6 s (was 0.15 s, like every dash skill; PLACEHOLDER
  value). You're still unhittable during the dash itself. Kaan Sai and the other dash skills are unchanged.
## v3.9.1 – Starfury Saber + Onslaught are Test Dungeon only (owner)
- Starfury Saber (Knight weapon, ★★): overlaps the Enchanted Sword and the Paper Crane Blade → debug only for now.
- Onslaught (Knight skill): unusable as it is → debug only for now. Both stay in the Test Dungeon; no shop, chest or
  merchant offers them. A save that already has them keeps them.
- Balance table: debug-only items are shown dimmed and are not counted (tab counts, "shown" count, subclass coverage).
## v3.9 – ★★★★ Berserker gear (owner's designs) – js/berserker4.js
- All four are ★★★★ (in shops after the 3rd boss, so from the Castle on). Prices and every number the design didn't
  give are PLACEHOLDERS until the owner sets them (marked "PH").
- Boulder Armor (200 PH): +30 max HP, defense 25%, -25% speed. The slower your held weapon attacks, the more damage
  you deal: up to +30%, on an exponential curve (from 200 ms per attack = +0% to 1250 ms = +30%, curve PH):
  Sword +1.9%, Battle Axe +5.8%, Unnecessarily Large Sword +10.6%, Earthbreaker +13.1%, Boulder +30%.
  It follows the weapon in your hands (swapping changes it; a rolled-away Boulder's fast punches get almost nothing).
- Incandescent Boulder (210 PH): a red-hot Boulder. Smashes 125 (PH, Boulder 95), rolling hits 95 (PH, 70), punches
  18 (PH, 14). Rolling hits set enemies on fire (3 s, PH) and the rolling rock leaves a trail of fire: a patch every
  24 px, each burns for 1.5 s and sets enemies standing in it on fire.
- Unnecessarily Large Sword (210 PH): very long (reach 124). Combo: a wide slash (80, 170°), then a narrow downward
  slash (175, 50°, reach 149) that cracks the floor, and again. 820 ms per swing, -15% speed while held (all PH).
- Crashdown (skill, 200 PH): leap toward your aim (200 px, 0.56 s in the air, you can't be hit while in the air)
  and crash down: an earthquake in a 210 px radius, 150% of your melee weapon's damage (other weapons: 24), stun 0.8 s,
  big knockback. 40 mana, 9 s cooldown (all PH). The landing spot is marked while you're in the air.

## v3.8.2 – fix: you can't walk out on the Demonic Gargoyle
- The Demonic Gargoyle's room counted as "cleared" during its 0.4 s wake-up (no enemy existed yet), so the doors
  opened again and you could leave; coming back, the boss was gone (and its loot with it). The doors now stay shut
  until it dies. Safety net: if the room is ever left while it lives, its statue is back when you return.
## v3.8.1 – fix: storm mega spells don't waste strikes on bone piles
- Starfall, Thunderstorm and Toil and Trouble strike random enemies: they now skip Dark Skeletons lying as a pile
  of bones (about to get back up). Piles only get struck when nothing else is left in the room.
## v3.8 – THE CASTLE, level 1 (stage 4, after the Necrotery) – js/highpeak.js + js/highpeak_art.js
- Runs now go Notebook → Sewer / The Town → Necrotery → THE CASTLE. The Castle (for now) = one level, then the
  boss of its wing; beating it wins the run (level 2 + the King come later, owner).
- The level: castle halls, then a WING on the rooms right before the end: 4-5 rooms, always less than half of the
  level's fights (incl. the end room). The wing is random: the ROYAL KITCHEN (boss: the Royal Chef) or the ARMORY
  (boss: the Captain of the Guard). The end room is the wing's own fight: "Serving Rush" (kitchen crew, 3 waves) or
  "The Armory" (guards + Mechanical Bombers, 3 waves). 18% of Castle levels have the Chess Board as a room.
- Castle halls (look: Dead Cells' High Peak Castle): cream ashlar walls, polished marble floors with gold inlays,
  crimson carpets with gold trim through the doors and a crown crest in the middle, tall arched windows throwing
  light shafts, crimson + gold banners, pilasters, small tapestries, candle sconces and chandeliers (flames flicker).
  Layouts: pillar hall, banquet hall (long laid tables), gallery (marble knight statues), study (bookcases + reading
  tables); the start room is a foyer. 30% of halls are big (20x13, the camera scrolls).
- Royal kitchen rooms (Buckingham Palace's kitchen): cream / slate checker floor, white glazed walls, copper pans
  hanging from a rail along the whole top wall, an arched hearth with a steel range, shelves of copper pots and jars,
  a clock, hanging lamps. Obstacles: steel-topped oak islands (chopping boards, copper pots, bread), iron ranges,
  copper shelves, flour sacks, apple barrels, butcher blocks. Enemies: the Royal Chef's crew (Knife Throwers, Sous
  Chefs, Waiters).
- Armory rooms (Dead Cells-like, less luxurious): rough grey stone, plank walkways, mounted shields + crossed swords,
  plain navy banners, torches, hanging chains. Obstacles: sword and spear racks, armour stands, training dummies,
  crates, arrow barrels, piles of shields, a forge (glowing) + anvil. Enemies: guards, Spear / Mace / Brigade
  Guards, Mechanical Bombers (+ elite). 25% of armory rooms are big.
- Halls' enemies (PLACEHOLDERS until the owner designs the Castle's own): Spear Guards, guards, Mace / Brigade
  Guards, bombers, Mechanical Bombers (+ elite), warlocks.
- The boss arenas match: the Royal Chef fights in the royal kitchen look, the Captain in the armory look.
- Doorways get frames (gold-capped columns in halls, tiled frames in the kitchen, timber in the armory). Ambient
  motion: dust motes drifting in the window light, steam over kitchen ranges and hearths, sparks from armory forges.
- Stage difficulty: enemy HP x1.4, damage x1.3, +20% enemies (PLACEHOLDER: same as the Necrotery).
- Test Dungeon → Room tab → Shape: "Castle hall", "Castle banquet hall", "Castle gallery (big)", "Castle study",
  "Royal kitchen room", "Armory room", "Armory room (big)". Debug menu: start at "The Castle".
## v3.7 – The Irradiated + Rotten Irradiated (owner's designs) – js/irradiated.js
- Not in any stage yet (Test Dungeon → Spawn → All enemies). All numbers are placeholders.
- The Irradiated: 70 HP, speed 70, a glowing shambling zombie. Leap (110-360 px away, every ~2.6 s): a long 1 s
  charge (shakes and glows green; a red ring + shadow show the landing spot and follow you until 0.25 s before it
  jumps), then a 0.42 s leap: 18 if you're in the 36 px ring, then 0.65 s recovery. Up close (60 px): 0.35 s red arc,
  claw slash (120°, 64 px, 12). No touch damage. Coins 3-4.
- Rotten Irradiated: 90 HP, speed 65, rotting skin with bubbles that swell and pop. Same attacks. When it dies it
  bursts ("*BLORP*") into a HUGE gas cloud (150 px, grows in 0.5 s, lasts 6 s): standing in it poisons you. Coins 4-5.
- NEW: Poison on the player: 3 damage every 0.5 s (reduced by armor) for 3 s after you leave the gas; green bubbles
  rise over you.

## v3.6.9 – The Royal Chef (Castle mid-boss, owner's design + arena sketch) – js/chef.js
- Test Dungeon → Bosses → "Royal Chef" (the Castle isn't built yet). All numbers are placeholders.
- The room is the most dangerous part (normal-sized room, 15x10):
  - The Chef's station: a raised area at the top centre. He never leaves it (follows you left/right inside it).
  - 4 cooking stations (tables, 2 per side, 2.6 tiles tall) with 1-tile gaps between the upper and lower ones AND
    below the lower ones (owner), each with an oven facing in. One oven fires every 2.2 s
    (never the same one twice in a row, each rests 6.5 s): a horizontal BEAM along its row up to the next block
    (0.9 s warning, 0.8 s, 16 + burn) or a RING of fire around its station blocking both ways past it (radius 112,
    0.9 s warning, 2 s, 12 + burn).
  - 3 pans hang from a rack over the station. Only projectiles reach them (ranged shots, melee projectiles), not
    close-range swings. 3 hits drop one: if the Chef is within 90 px to the side, 40 damage + dazed 2.5 s. The pan is
    back 10 s later.
- The Royal Chef (2,000 HP, no touch damage; defeating him is the only way to end the fight):
  - Knife flurry (only when someone is inside his station; owner): 0.3 s warning (red arc, he steps toward you), then
    6 quick melee slashes (every 0.13 s, 140°, 95 px, 9 each + anger), then a 0.8 s stop.
  - Knife barrage (otherwise): 0.45 s warning (knives fanned + red line), then 6 quick knives (every 0.14 s, re-aimed, ±5°,
    560 px/s, 430 px range, 10 each), then a 1.3 s stop (yellow ring = open for melee).
  - Pan block (every 7 s, 2.2 s): blocks hits from the front (140°). A melee dash-attack into it = parried: dazed 2 s.
  - Anger: +1 per second while anyone stands in his station (up to 10), -1.5/s when nobody does. Each point = +12%
    knife damage (max +120%). Meter under him, steam, a redder face; "Get out of my kitchen." at half.
  - Clap (every 14 s): his crew walks in from 1 or 2 of the 6 entrances (never all), max 5 crew at once.
- Knife Thrower: 50 HP. Hangs around a cooking station (moves on its own, sometimes changes station). 0.45 s
  warning line, throws a knife (480 px/s, 10) every ~2.6 s.
- Butcher (NOT in the Chef's fight, owner; a normal enemy for later): 220 HP. Keeps his distance, every 6 s throws a
  meat hook (0.7 s warning: hook spinning + red line; 760 px/s, 560 px, 8) that yanks you to him (900 px/s), then
  chases you for 3.5 s swinging the hook (110°, 74 px, 16).
- Waiter: 80 HP. A bodyguard: stands between you and the nearest Chef / Knife Thrower, silver platter up
  (blocks front hits). Only after holding it 15 s does he sometimes throw it (25% per try, 18); it doesn't come back
  and from then on he chases you, open to every hit.
- Sous Chef: 120 HP, two heavy pans. Within 210 px: 0.65 s pulling them apart, CLANG: up to 170 px = 6 and 40% slower
  for 2 s; within 62 px (smacked between the pans) = 30 and stunned 0.8 s.
- The Chef's look: a stern head chef, close-cropped grey hair, plain white jacket, charcoal apron (no tall hat).
## v3.6.8 – Plans (ROADMAP)
- Chess Board is no longer a mid-boss: it becomes a rare Castle room in 18% of Castle levels (when the Castle exists).
- Captain of the Guard joins the Castle mid-boss pool. Reminder noted: a melee armor that greatly cuts the dash cooldown.
  And: later Berserker weapons should feel very heavy and impactful (like Dead Cells' Flint / heavy hammers).
## v3.6.7 – Castle guards (owner's designs) – js/castleguard.js
- Not in any stage yet (the Castle isn't built): Test Dungeon only. All numbers are placeholders.
- Spear Guard: 110 HP, speed 95. Walks up until it's closer than its spear needs (65% of its 125 px reach), so it keeps
  stabbing when you step back. Stabs every 0.9 s: 0.35 s pull-back + red line, then a 125 px thrust (14, 22 px wide).
- Desert Guard (Test Dungeon only): 140 HP, speed 120, sword-staff, no touch damage. Curse of the Sands (owner): for 0.7 s
  after each of its hits, its next hits ignore your i-frames (dashing still dodges), so the combo really lands. Within 230 px: dash warning (0.38 s, orange line),
  spear-dash (620 px/s, 12 on contact), wide slash (0.2 s warning, 150°, 95 px, 16). If the dash or slash hit you: it
  dashes again at once (0.11 s warning) and slashes twice; the last slash (20, darker red warning) knocks you back hard
  and stuns you 0.5 s. Then 0.7 s recovery, 1.5 s cooldown.
- Captain of the Guard (Castle mid-boss idea; Test Dungeon "Bosses"): 2,200 HP, no touch damage, a DOUBLE-SIDED greatsword
  (a blade on both ends of the grip). Normal-sized room (15x10).
  - Dashes in (760 px/s) if you're more than 120 px away, then a 4-hit combo: swing, swing, LUNGE, swing. Swings: 0.26 s
    warning (orange arc), 130°, 92 px, 16. Lunge: 0.38 s warning with a short "!" flash, 190 px thrust (36 wide), 30,
    he steps in 110 px; parryable (dash into it).
  - Charged dash: 0.9 s charge (red line + glowing ring, aim locks 0.25 s before), dash 1,050 px/s (owner: was too easy), 32 + knocked back.
    Knocked into a wall: +18, stunned 0.9 s, 40% slower for 2 s.
  - Sword throw (0.5 s warning, sword spinning over his head), half the time each: boomerang (540 px/s, 430 px out,
    then flies back to him) or a fast spin (720 px/s) that bounces off walls 3 times (or 3 s) and comes back. 20 per
    hit. Until he catches it he's unarmed: no attacks, walks at 55% speed.
  - Leap (owner): 0.45 s crouch while the landing spot (shadow + red ring) follows you, then a 0.38 s jump (up to
    520 px) that keeps following you until 0.12 s before landing. Direct hit (38 px) = 40; the crash hits everyone
    else within 130 px for 16.
  - Sword block (owner): holds the sword across like a shield for 1.4 s (after taking 3 hits within 1.5 s, or
    sometimes as you walk up to him; 4 s cooldown). Front hits (150°) are blocked; blasts get through; a melee
    dash-attack knocks it aside (normal shield rules).
- NEW: player stun (can't move, attack, dash or use skills/items; yellow stars over your head).
## v3.6.6 – Test Dungeon: enemy list pages
- The Spawn tab's enemy list was cut off when there were too many (Bone Thrower, Dead Rat, Wind Monk... couldn't be
  spawned from "All enemies"). It now has pages (◀ ▶ next to "Enemies (n) · page 1/2"). Secret enemies stay hidden.
## v3.6.5 – Mechanical Bomber + Elite Mechanical Bomber (owner's design) – js/mechbomber.js
- Not in any stage yet (spawn them in the Test Dungeon, "All enemies"). Numbers are placeholders.
- Mechanical Bomber: steampunk boiler on piston legs with a bomb for a head. 90 HP, speed 75, keeps its distance like
  the Bomber. Throws 2 bombs at once (one at you, one 85 px away where you're heading), every 2.2 s (±20%).
  Bombs = the Bomber's (16 direct + 20 blast, 0.6 s flight, 1.4 s fuse). Coins 5-6.
- Elite Mechanical Bomber (★, one per room): 200 HP. Every bomb leaves fire on the ground (55 px, 4 s; standing in
  it burns you: 3 per tick for 2.5 s). Every third throw is 4 bombs (one at you + 3 around). Coins 9-11.
- The bomb head: when either one is destroyed, its head pops off (0.45 s), then chases you at 270 (faster than you
  walk), blinking faster near the end, and explodes on impact: 28 in 75 px. After 5 s it explodes wherever it is.
  It has 40 HP; destroying it makes it explode where it dies (owner). Parry: a melee dash-attack into it
  (touching it or hitting it) bats it toward your aim (760 px/s); it explodes on a wall, an enemy or after 0.65 s,
  hurting enemies (28) instead of you. No fire from the head.
## v3.6.4 – Bomber buff (owner)
- Bombers throw more often: 1.9 s between throws (was 2.6 s, ±20% as before).
- Bombs fly faster: 0.6 s in the air (was 0.8 s).
- Missed bombs explode sooner: 1.4 s fuse on the floor (was 2.2 s). Damage unchanged (16 direct + 20 blast).
## v3.6.3 – Mega spells lock your other skill
- Casting any mega spell also starts your OTHER skill's full cooldown (as if you had just used it; a longer cooldown it
  already had is kept). All 11: Starfall, Thunderstorm, Inferno, Snowgrave, Army of the Dead, Soul Harvest, Wild Growth,
  Toil and Trouble, Aura Dragon, Titan's Wrath, Mine Train. Using a normal skill doesn't lock a mega.

## v3.6.2 – Chess Board: harder, piece roles (Test Dungeon)
- Owner: too easy. The board now has the full set: per colour 1 King, 1 Queen, 2 Rooks, 2 Bishops, 2 Knights, 4 Pawns
  (24 pieces), still scattered.
- Less reaction time: squares lit 0.55 s (was 1 s), 0.35 s between turns (was 0.6 s), first move after 1.2 s.
- Pieces (HP / damage / time to reach the square):
  - Pawn 60 / 15 / 0.22 s.
  - Knight 110 / 40 (the most) / 0.3 s jump.
  - Bishop 90 / 20 / 0.11 s (very fast).
  - Rook 220 / 22 / 0.45 s (tanky, slow), and a rook hit slows you 40% for 2 s.
  - Queen 280 / 32 / 0.2 s.
  - King 340 / 34 / 0.24 s.
  - Was: all 15 damage, 0.3 s, HP 40-140.
- King's Royal Stomp: when you're within 2 squares of a King (at most once per 4 turns), he lights the 5x5 around
  himself purple, jumps and stomps it for his damage (34).
- Pawn fix: pawns now march to their far rank even when you're far away: 1 pawn steps each turn on top of the 3
  movers (taking you diagonally if it can). Reaching the far rank still makes it a Queen.
## v3.6.1 – Cloud hop fix (crumbling floors, Test Dungeon)
- Bug: Cloud hop put you back where you last stood. That was often a tile that had just crumbled, so you fell again
  and again until you died.
- Now a cloud catches you where you fell and dashes you RIGHT (forward, for the auto-scroller levels) to the next floor:
  the first solid tile to the right on your row (then the nearest rows), else an intact crumbly tile, else the nearest
  solid tile. The dash moves at 900 px/s (at least 0.25 s); you're invulnerable during it + 1 s. Still -10% max HP.

## v3.6 – The Chess Board fight (Test Dungeon only) – js/chess.js
- Owner's design for a Castle mid-boss. The room is an 8x8 board in a scrambled mid-game: white King, Queen, Rook,
  Knight, 2 Pawns + black King, Rook, Bishop, Knight, 2 Pawns (placeholder set), randomly placed on the top 6 ranks.
- Real chess moves: pawns step forward (2 from their start rank) and only take diagonally, knights jump (in the air:
  can't be hit), bishops / rooks / queens slide until blocked, kings step. Pieces never pass through or take each other:
  every piece is after you. A pawn reaching the far rank becomes a queen.
- Each turn up to 3 pieces move: their landing squares light up 1 s first (orange; red = your square), the move takes
  0.3 s (knight 0.45 s), then 0.6 s rest. Still on the square when it lands = 15 damage and you're knocked onto the
  nearest free square. Pieces are solid (you can't stand on their square) and don't get knocked back.
- Piece HP: pawn 40, knight 70, bishop 70, rook 100, queen 140, king 120. No contact damage, no coins (placeholders).
- Win: defeat every piece ("Checkmate!"). Test Dungeon → Room tab → Shape: "Chess Board".
## v3.6 – Engine: crumbling floors, falling, rope climb – js/crumble.js
- Nothing changes in a run yet (for the Crumbling Towers). Rooms can have crumbly tiles (hairline cracks), holes and
  normal floor. Standing on a crumbly tile cracks it (0.7 s, the cracks grow and shake) and then it falls.
- Standing on a hole: you fall (dashing across is fine if the dash ends on floor) and lose 10% max HP (placeholder).
  "Room below" mode: the team drops into a room with a rope; touch it and mash attack / tap (14 presses, you slip back
  slowly) to climb back up to where you fell from (holes stay holes). "Cloud hop" mode (the sky-bridge finale): you
  pop back where you last stood, 1 s invulnerable.
- Enemies that walk onto a hole fall and are gone (no coins); ghosts and bosses float.
- Test Dungeon → Room tab → Shape: "Crumbling floor" / "Crumbling bridge"; "Fall:" switches room below / cloud hop.
## v3.6 – Engine: dialogue boxes – js/dialogue.js
- Nothing changes in a run yet. New Persona / visual-novel style dialogue box: big portrait above a notebook-paper box,
  name tag, typewriter text (45 letters/s), confirm / attack / dash / click / tap to finish a line and go on, and an
  optional choice list at the end (for the King's award). Pauses the game while open. Without art, a silhouette with
  the speaker's initial stands in for the portrait.
- Test Dungeon → Room tab → "Dialogue test" (placeholder lines only).
## v3.6 – Engine: story flags, endings, run splits – js/story.js
- Nothing changes in play yet. The save now keeps story flags (unlocks like a future cult path) and cleared endings
  with their best time; beating the last boss records the ending 'main'. Each run keeps split times per stage.
- Debug menu → Save data: "Story flags" shows them, "Reset story" clears them.
## v3.5.3 – The Town
- The stage-2 Castle path is now called THE TOWN in game (path choice, stage banner, bestiary). "The Castle" is the
  endgame stage (see ROADMAP Phase 6). Code ids stay 'castle' / 'town' / 'prison' so saves keep working.

## v3.5.2 – Dead Rat: crisp dash
- Dead Rat keeps the Squirt's timing (idle roll, 1.2 s swell, launch at frame 36) but no longer slides or drifts:
  it dashes straight at you at 960 px/s for 0.5 s (480 px), stops in 0.1 s, stops at once if it hits a wall,
  and isn't pushed around by hits. (Before: Isaac's slippery slide, ~700 px over 1.6 s.)

## v3.5 – Bone Throwers, catacombs, Rat, Wind Monk – js/catacombs.js
- BONE THROWER (Necrotery skeleton, not in the normal room pools): 90 HP (tougher than normal enemies, Isaac-style),
  speed 110. Comes in to ~6 player bodies (130–175 px) and throws a spinning bone: 12 dmg, 360 px/s, 0.45 s windup
  (aim line, locks 0.15 s before), every ~1.5 s. DARK BONE THROWER: the same + falls into bones and gets back up (1–2x).
- SMALL CATACOMB ROOMS (rare, Necrotery): 15% of normal rooms outside the graveyard are 11×8 tiles (~75% of 15×10),
  dark, skull pillars and skull niches, 75% of the enemies. Rooms smaller than the screen now sit in its middle.
- BONE CATACOMB (new Necrotery ending room, one of its exit themes): wave 1: 3 Bone Throwers; wave 2: 4 Bone Throwers
  + 2 Dark Bone Throwers.
- WIND MONK (Test Dungeon only): 220 HP, speed 48, contact 24. Every 6–8 s, with no warning, a gust shoves every player
  within 380 px away (950 px/s for 0.32 s). No damage, players only.
- DEAD RAT (= Isaac's Squirt, drawn as a dead, rotting rat with flies; not in the normal room pools): 80 HP, contact 8.
  Uses the Squirt's own numbers at Isaac's 30 ticks/s: idles, every 5th tick a 1-in-5 roll starts the attack; swells
  for 36 ticks (1.2 s), then launches straight at you at 960 px/s, keeps pushing for 10 ticks, then slides to a stop
  (x0.95 per tick, harder below 3, harder when scraping a wall). It does NOT split when it dies (owner).
  RAT PUP (= Isaac's Dip, its own enemy, not in the pools): 16 HP, random darts of 5–10 native px/tick.
- TEST DUNGEON, Room tab, "Rooms from other levels": Shape (Necrotery hall / gallery / cross, small catacomb,
  Bone Catacomb room, Market room / big / brawl, each Prison layout / big / brawl; picks the right section) and
  Ending (any ending room's waves, started right away; the room clears wave by wave like in a run).
## v3.5.1 – Overnight bug hunt
- Game Over / victory screen now works with a gamepad: X (dash) / attack / Start = play again, O (back) = main menu
  (buttons must be let go first). Before, only the mouse and R / M worked, so a pad-only player was stuck there.

## v3.4.4 – Noble Armor
- Prince Armor is now NOBLE ARMOR, and its defense matches the Blacksmith Armor: 35% → 28%. Still +50% coins, ★★, 110 coins.

## v3.4.3 – Mimic hop fix, arena gold
- Mimic hops: the time in the air now follows the distance (760 px/s, between 0.2 s and 0.52 s, ×0.7 under half HP).
  It used to take 0.52 s for every hop, so short hops floated in slow motion.
- Survival arenas and brawls no longer drop a coin pile (20 + 4×level) when the timer ends: the gold you get there
  is only what the enemies you KILL drop (owner: running around paid as much as fighting). The reward chest and
  arena shavings stay. The champion arena still drops its coins.

## v3.4.2 – Stage difficulty (the Necrotery felt easy)
- Stages now have their own difficulty on top of the level scaling (normal enemies only, not bosses):
  Ink Sewers / Paper Castle (Market Town + Prison): enemy HP ×1.15, damage ×1.1.
  The Necrotery: enemy HP ×1.4, damage ×1.3, and +20% enemies per room (room budget and max enemies ×1.2).
- Necromancer casts more: cooldown 1.5 → 1.1 s, recover 0.5 → 0.42 s, summons every 7 s (was 9).

## v3.4 – Arrow Volley, Brigade Armor, Knight Shield, faster enemies – js/knightgear.js
- Recurve Bow: Test Dungeon only now (owner: few use cases). Its blueprint is gone.
- ENEMIES +10% speed (every enemy except bosses and the Gnome). On top of that: Skeleton 120→145, Dark Skeleton
  130→155, Skeleton Guard / Dark Skeleton Guard 85→100, Mace Guard 72→88 (all before the +10%).
- Restrained (Brigade Guard) is stronger: per stack −18% speed (was 12%) and +15% damage taken (was 10%), 5 s (was 4).
- Gargoyles: right before each swoop they hover (35% speed) with flaring red eyes for ~0.2 s: raise a shield then to
  parry. A melee dash-attack that hits a gargoyle bashes it: stun 1.2 s.
- ARROW VOLLEY (★★★ Archer skill, 150 coins, 70 mana, 9 s): a RECTANGLE of arrows flies where you aim: 5 side by side
  (about 4 player bodies wide, 104 px) × 3 rows deep (30 px apart), pierce 3. Messy on purpose: each arrow is up to
  17 px ahead/behind, 5 px to the side, ±1.5° and ±6% speed, like many archers shooting at once.
  Each = 40% of the held bow's full shot (min 30). Copies the bow, smaller: Composite +1 row, Mana Bow every 3rd
  arrow pops (half radius), Dorsal Bow half homing, Cupid's Bow 35% love, extra pierce from the bow.
  No bow / crossbow in hand: 11 damage per arrow. (v3.4.1: was a 64° fan.)
- BRIGADE ARMOR (★★★ Knight armor, 140 coins): +25 max HP, defense 26%. Your hits: 15% chance to RESTRAIN the enemy
  for 4 s (stacks 3×): −15% speed and +10% damage taken per stack. Chain links show over restrained enemies.
- KNIGHT SHIELD (new ★★ Knight shield, 90 coins; the Buckler is unchanged): blocks 45% from the front (170°), parry
  window 0.18 s (stun 1.8 s, 6 dmg). Raising it gives a 15 HP guard that soaks hits first (bar under you). Broken: back
  after 4 s; otherwise regenerates 6/s after 1.5 s without being hit. Dash INTO an enemy attack while holding it up:
  80% of that damage goes back to the attacker + knockback + stun 0.9 s.

## v3.3.1 fixes
- Market Town / Prison rooms: mostly regular size again (15×10); 25% are bigger (20×13); brawl rooms stay 24×15.
  Levels keep their +2 rooms.
- Prison rooms now use 5 layouts: cells on the top/bottom walls, cells on the left/right walls, pillar hall,
  free-standing pens, and cells on one wall + pillars. Any spot you can't walk to is filled in (nothing spawns there).
- Lovestruck: a charmed enemy now follows where you ARE (it was steering toward where you stood when it got charmed,
  so it walked into walls). A charmed Dark Skeleton that falls into bones stops being lovestruck (no Heartbreak) and
  gets back up as normal (the bones used to be dragged around).
- Dark rooms: torches you lit stay lit when you come back (they were wiped when you left the room).

## Castle path rebuilt: Market Town → Prison → Warden (v3.3) – js/castletown.js
- Stage 2 "The Paper Castle" now has its OWN steps: Market Town level → Prison level → quick shop → Warden.
  No arena on this path (each level has a brawl room instead). The Sewer path is unchanged (level, arena, level, boss).
- Both levels have +2 rooms, and their normal/start/exit rooms are 20×13 tiles (they scroll).
- MARKET TOWN: cobblestone streets, booths (3 awning colours), wells, crates, barrels, banners, lanterns, bunting.
  Enemies: Shield Guard, Bomber, Warlock, Pyre Warlock, Charger, Tank, Gnome. Last-room themes: Market Riot (new), Siege, Pyre Ritual.
  - SHOP CARTS roll along the street lanes (through the side doors, and the up/down doors), every 4.5–7.5 s, max 2 at once,
    165–205 px/s. Red arrows blink 1 s where a cart will come in. A cart blocks every shot (yours and theirs).
    Players it runs over are shoved aside and take 6 (× the level's enemy damage × 0.8, min ×1) – once per 0.8 s;
    enemies take 22 and get knocked back (bosses / mini-bosses ignore carts). They stop once the exit gate opens.
  - The level's exit hatch is the PRISON GATE.
- THE PRISON: flagstones, cell blocks along the top and bottom walls (every cell door is broken open), torches, chains.
  Enemies: Prisoners, Bomber, Shield Guard, Mace Guard (new), Brigade Guard (new), Warlock, Gnome.
  30% of other picks become Prisoners or Bombers. Guard squads: a Brigade Guard brings a Shield Guard (75%),
  a Shield Guard brings a Brigade Guard (40%) – at most 2 extra per room. Themes: Prison Break, Riot Squad (new), Siege.
- MACE GUARD: 130 HP, speed 72, cost 4. Overhead smash: 22 dmg, radius 68, 58 px in front, 0.72 s windup (red circle,
  stops aiming 0.22 s before it lands), recover 0.85 s, cooldown 1.5 s. Contact 10.
- BRIGADE GUARD: 70 HP, speed 128, cost 3. Shield (100° front, takes 30%). Shield charge 12 (contact 8), quicker than the
  Shield Guard (0.32 s windup, 500 px/s). Every hit shoves you (330 px/s for 0.26 s); hitting a wall while shoved: +14.
  Every hit RESTRAINS you (max 3 stacks, 4 s): −12% speed and +10% damage taken per stack.
- BRAWLS (one per level, a 24×15 room away from the start): a timed fight like the old survival arena.
  Market Brawl 35 s (spawn every 2.2 s, max 10 alive, carts every 2.6–4.2 s, up to 3), Prison Brawl 40 s (every 2.0 s,
  max 11 alive). Reward = the arena reward: coins (20 + 4×level) + a reward chest + arena shavings.
- THE WARDEN: new look, "The Jailer" (owner's pick): plate barrel armor, spiked pauldrons, bucket helm, giant key ring;
  the ball is now a spiked ball on a chain. Same fight and numbers. The boss arena has the prison look.

## Run structure (Phase 1) – js/stages.js
- RUN_PLAN: stage 1 = notebook, then path choice: sewer OR castle. Steps per stage: level, arena, level, boss.
  Run is won after the stage-2 boss (more stages in Phase 6). Debug startLevel maps 2 levels per stage.
- Shop after every level (+ buff unless the boss is next). Arena → straight to next step. Boss → loot shop + buff → path.
- Arena: survival 60 s in a tight 18×12 room (v2.2, was 36×24; max 12 alive), champion 32×22 (camera follows) (waves, timer bar) / champion (scale 1.9, ×9 HP, ×1.4 dmg, + escorts).
  Reward: coins + a real chest (never a mimic).
- Special rooms (dead ends, generated each level): merchant always; treasure 60% (of those 70% are MIMICS);
  shrine 35% (pay 25% max HP → pick a buff).
- Merchant (v3a.2): per stage section (level 1, arena, level 2) he SELLS at most once: step 1 50%, else step 2 60%,
  never first on the last step. You ORDER (pay now, ×1.3; Merchant's Friend ×1.15 / ×1.0; click again = cancel/refund)
  and he DELIVERS on the very next step (his room is on the minimap; in the arena he shows up after it's cleared).
  No order = gone for the section. Missed delivery = the items wait in the next shop (RESERVED).
- Themed exit rooms (waves): notebook wormNest/paperTigers/tankWall/crossfire; sewer flood/leechNest/whirlpool;
  castle prisonBreak/pyreRitual/siege.

## Stage 2 enemies
- Ink Leech (sewer): 26 HP, no contact damage; latches on: 3 dmg/0.5 s, −4 mana, −30% speed, up to 3.5 s.
  Hitting it knocks it off.
- Shield Guard (castle): 80 HP, shield arc 120° in front takes only 15% damage, turns slowly (2.6 rad/s) → flank.
  Bash dash 16.
- Mimic (treasure rooms, mini-boss): 420 HP, touch 9, hop slam (18) then stuck 1 s (dizzy dots), tongue lash (16), spit fan
  (5×9, its coins parried back hurt it ×3). Melee dash-attack into the tongue: it bites itself (6% max HP, 2 s stunned). Faster under 50%.
  Drops a better-than-average item + 20 coins.

## Stage 2 bosses (v2.2: every boss fights in a single-room arena, 15×10; debug "Boss arena size %" can enlarge it)
- King Inkblot (sewer): 2900 HP, hops (windup 0.52 s, landing 26 + ink drops), every 3rd landing a
  ring of 16 shots (2 rings under 50%). At 50% splits into 2 Inkblot Princes (800 HP each, faster).
  Weak spot: its ink shots reflected back (melee dash-attack window / parry) deal ×4 to the King and Princes. Loot: Blot Staff (orbs burst into 4 drops),
  Inkblot Crown (+20 HP, 8% def, 30% on kill: friendly ink drop for 9 s, max 4).
- The Warden (castle): 3000 HP, speed 105, ball-and-chain spin (3.2 s, r175, walks 100),
  ball throw (windup 0.46 s, 26 impact, range 560) + reel; enraged (<50%): 3 throws in a row.
  Cell trap: on you + 2 cells around you (4 when enraged), root 1.3 s, 12 dmg. At 50% releases chained prisoners.
  Loot: Warden's Flail (360° swing, 38), Lockdown skill (12 dmg + 1.8 s lock in 230 px).

## Phase 2: Pencil Case
- Shavings: level 2, arena 4, champion 3, mimic 4, boss 10+5×stage, win 20. Saved instantly (Meta.earn).
- Upgrades (meta.js UPGRADE_TYPES), total cost ~1175: Survival (Thick Paper +8 HP ×3, Spare Potion ×2, Second Wind +5% room
  heal ×2, Eraser = survive one knockout at 30%), Wealth (Pocket Money +15 coins ×3, Lucky Dice free first reroll,
  Piggy Bank interest, Merchant's Friend, Supply Run = shop before level 1), Discovery (Tracing Paper +25% blueprint
  drops ×2, Treasure Sense 85% treasure / 50% mimic, Graphite Pact shrine 15%, Bigger Menu 4 buff choices).
- Blueprints: Flamberge (Knight T0, replaced Paper Cutter), Recurve Bow (Archer T0), Boomerang (Hunter T0), Iron Knuckles (Monk T1)
  from champions 35% / mimics 50% / bosses 100% (if any left). Gnome Gear (pickaxe, helmet, minecart, Mithril
  Pickaxe T2) from gnome kills 7%.
- Tier 2 weapons (postBoss 2): Sunsteel Greatsword (heavy = 3 sun waves), Executioner's Blade (x2 under 35% HP),
  3rd Martial Arts Scroll (ramp +120%, spin kick ring of 8 fists), 3rd Aura Scroll (2 homing orbs), Composite Bow
  (150 + 2 side arrows), Repeating Crossbow (5 bolts), Double Tomahawk (moved here from tier 1), Machete
  (+40% vs bleeding), Mithril Pickaxe (gnome blueprint). Bone Tomahawks = debugOnly (Test Dungeon), maybe final stage. Shops: newest tier ×2.5, older tiers ×1.2, tier 0 ×0.6 after 2 bosses.

## v2.1 balance
- Level scaling: budget 5 + 1.9/level, enemy HP +22%/level, damage +15%/level (was 4 / 1.5 / 15% / 10%).
- Camo Cloak: an enemy you hit knows where you are for 10 s (e.awareOf / awareMs).
- Debug tuning: Enemy HP %, Enemy damage %, Boss arena size %.

## Phase 3a: Arcane rework, full sub classes, melee vs bosses
- Arcane only: tier-1 weapons are slow (Mage Staff 0.45 s, Wand 0.26 s, Ember Staff 0.52 s, Frost Wand 0.36 s);
  higher tiers faster (Archmage Staff 0.21 s, Chain Wand 0.15 s); slow heavy ones stay (Meteor Staff 0.9 s, 70 + area).
- Weapon types: staff / wand (hold = keep casting), ORB (kind orbit: hold = orbs circle you, drain mana/s; let go
  after 0.4 s = throw them), TOME (kind tome: every cast = next page/spell; pages: bolt, fan, nova).
- MAGE (v3a.1: Sorcerer and Pyromancer merged in; Twin Wands, Spark Orb, Ember Staff, Mana Surge, Static Charm removed).
  Three build directions inside one class:
  · Arcane bolts: Mage Staff → Runed Staff★★ → Archmage Staff★★★ / Meteor Staff★★★ · Crystal Orb★★ · Mage Robe,
    Archmage Mantle★★★ · Arcane Barrier, Blink★★, STARFALL★★★ · Focus Crystal.
  · Storm (fast sparks, chains, crits): Wand → Chain Wand★★★ · Storm Sash★★ (+1 chain jump, crit, attack speed)
    · Spark Nova, THUNDERSTORM★★★.
  · Fire (explosions, burning): Apprentice Tome → Flame Tome★★ → Phoenix Orb★★★ / Grimoire of Stars★★★ ·
    Ashen Robe★★ (burn +40% dmg, +30% time) · Fireball, Fire Pillar★★, INFERNO★★★ · Lamp Oil (burn +50%/+50%).
  New stats: burnDamage, burnTime, chainBonus. Mage set: 2 = +20 mana, 4 = +20% regen + 5% crit, 6 = +15% dmg, -10% cost.
- North Wizard: Frost Wand, Tide Tome★★ (Flood page), Glacier Orb★★★, Gale Staff★★★ · Snow Coat, NOELLE'S CLOAK★★
  (+70 mana, NW costs -20%) · Wave (skill id flood; worms resist it: endless-pierce shots hit one segment, ×0.75), Hurricane★★ (pulls in 170,
  holds, 3 dmg/tick; enemies inside take +40% from piercing shots — hidden), SNOWGRAVE★★★ (mega 150: freeze all on screen,
  shatter after 1.4 s for 80 + 35% max HP; bosses 160 + short freeze) · Hot Cocoa.
- Mega spells cost >100 mana: max mana from Noelle's Cloak, Archmage Mantle, Grimoire (+20 held), set bonuses, Deep Inkwell.
- Berserker (new full set): Battle Axe, Bloodletter★★ (4% life steal held), Ragnarok★★★ (rage = up to +100% at low HP)
  · Berserker Hide · Whirlwind, War Cry★★ · Grog.
- Fills: Knight Holy Oil (+30% boss damage 60 s), Miner Dynamite + Miner's Lunch (gnome blueprint), Hunter's Net.
- Set bonuses (gear3.js SET_BONUSES): 2 / 4 / 6 items of one sub class (2 weapons, armor, 2 skills, item).
- Melee vs bosses: every melee weapon +25% vs bosses/champions/mini-bosses; swords +35–60% (bossMul).
  Projectile swords: Starfury Saber★★ (homing star every swing), Paper Crane Blade★★ (2 cranes every 2nd),
  Verdant Blade★★★ (beam every swing, pierce 4), Dusk Edge★★★ (3 shadow shards every swing).
- Warden weak spot: with a melee weapon, dash then hold attack into his ball (throw/spin/reel; it glows) within
  0.45 s of the dash: the ball flies back into him: 7% of his max HP + 2.2 s real stun.
- Every melee weapon reflects enemy shots in that same dash-attack window (not only parry swords).

## Phase 3b
- Builds are not labelled in item texts (user's wish): items just interact.
- Plain bolt weapons leave the shops at ★★★ (phaseOut: Mage Staff, Wand, Frost Wand, Runed Staff, Thorn Staff).
  Archmage Staff★★★: its bolts borrow the effects of your OTHER weapon (burn/slow/chain/hex/poison/wind).
- Hidden element reactions (GearFx.react), on an enemy that already has the other element:
  fire → chilled = Thermal shock (+80% hit) · ice → burning = Steam (blast 75 px, 70%, knockback, puts fire out)
  · shock (chain sparks, Thunderstorm) → chilled = Conducted (0.7 s stun) · shock → burning = Wildfire (fire jumps
  to 2 enemies) · wind (Gale Staff, Hurricane) → burning = Firestorm (fire spreads to all within 120).
  A word pops up the first time (max once per 2 s per kind).
- Necromancer: Grave Staff (35% raise while held), Soul Lantern★★ (6% life steal held), Book of the Dead★★★
  (bone spear, raise skeleton, hex nova) · Gravecloth · Raise Dead, Soul Siphon★★ (heal 40%), ARMY OF THE DEAD★★★
  (mega 130: room's kills rise, 3–8), SOUL HARVEST★★★ (mega 140) · Bone Dust. Skeleton ally: 50 HP, 12 bite, 15 s, max 10.
- Druid: Thorn Staff, Bramble Orb★★, Tome of the Wilds★★★ (thorns, roots, heal bloom) · Bark Armor · Vine Snare,
  Healing Grove★★, Bear Form★★, WILD GROWTH★★★ (mega 120) · Herbal Tea.
- Witch: Hex Wand (hex = +25% damage taken from everything), Bubbling Cauldron★★ (poison, hex potions), Witch's
  Grimoire★★★ · Witch Hat (hexes +50% time) · Broom Dash, Curse of Frailty★★, TOIL AND TROUBLE★★★ (mega 120) · Eye of Newt.
- Monk: AURA DRAGON★★★ (mega, all 100 mana): an invulnerable dragon ally, 30 per bite, 12 s.

## Phase 3c: Mobile controls (js/mobile.js)
- Turns on by itself on phones/tablets (touch screen with a coarse pointer). Add ?touch to the link to test on PC.
- Left 45% of the screen: move stick appears under the thumb. Right side: aim stick. Dragging it aims + attacks
  (spam weapons keep firing, charge weapons fire when you let go). Double-tap it = swap weapon. No auto-aim.
- Buttons: DASH, skill 1, skill 2 (cooldown pie + name), item (name + count), pause (opens the inventory).
- Menus: tap = click. Hold still for ~0.5 s = magnifier (a hold never clicks).
- Main menu → Touch layout: drag buttons, − / + size (60–180%), Reset to default. Saved per device.
- Solo only for now (co-op on phones later). No vibration.

## v3c.2 playtest balance
- Money: every coin source in a run ×0.8 (GAME_CONFIG.coinIncome, inside GameScene.coinMul). Selling is unchanged.
- Early swords +25%: Blacksmith's First Sword 30, Longsword 42, Flamberge 37 (heavy 78).

## Alpha 3: The Necrotery (stage 3; lighting.js, necrotery.js, titan.js)
Darkness: alpha 0.96 / 0.92 / 0.82 (brightness Dark / Normal / Bright). Light radius: player 175, magic shot 100,
other shot 58, enemy shot 46, lit torch 215, burning floor 125+, explosions 1.5x their size, the Titan's eyes 165.
Torches: start lit in start / special / arena / boss rooms, unlit in fight rooms. Lit by: a shot passing within 30 px or
hitting the wall next to it, a melee swing, any blast. All torches of a room lit (3+): 8+ coins, +10% HP, full mana (once per room).
Burning floor: exploding fire shots (fireball texture or ignite) 2.6 s, Inferno 7 patches 3.5–5 s. Ignites enemies in it.
| Enemy | HP | Hits | Notes |
|---|---|---|---|
| Skeleton | 46 | slash 15 (110° arc) | red slice = warning |
| Skeleton Archer | 34 | arrow 13 | aim line locks 0.22 s before the shot |
| Skeleton Guard | 95 | bash 17 | shield: front hits ×0.15 |
| Dark versions | same | same | fall into bones 2.6 s and get up at 60% HP, 1–2 times; bones in fire = dead for good |
| Necromancer | 90 | 3 shadow bolts 11 | raises 2 skeletons (max 5), wakes bone piles at once; 1 per room |
| Candle Wisp | 18 | touch 6 | ghost (through walls); blows out lit torches |
| Phantom | 64 | lunge 18 | ghost; see-through = half damage, no touch damage |
The Dead Titan: 3800 HP (×level, ×co-op). Punch 26 (dazed 1 s after: +50% damage), slam 28 + ring 20 (dash through),
ribcage 30 + stuck 1 s, beams 16 every 0.5 s (exposed: +25%), summons 2–3 skeletons (max 5), roar every 16 s if 3+ torches lit.
Phase 2 at 50%: faster windups, punch→slam combos, 3 beams, 2 extra cages, dark skeletons in summons.
Boss loot: Titan's Wrath (MEGA, 110 mana, 18 s): fist 80 + stun 1.5 s (r130), ring 35, ribcages on up to 4 enemies 40 + stun 2 s.
Titan Ribcage (armor): +30 HP, 12% defense, 30% chance an enemy that hits you is caged (25, stun 1.5 s).

## Alpha 3.1 balance
- Shield enemies (Shield Guard, Skeleton Guards): front hits ×0.15 as before, but area attacks / blasts do ×0.75,
  a melee dash-attack into the shield = full damage + guard stunned 1.8 s ("Shield bash!"), and after its own dash
  the shield is stuck facing that way for 2.5 s (spinning dots). SHIELD_RULES in main.js.
- Pencil Case: Piggy Bank → PERSONALIZED SHOP (Wealth, needs Pocket Money 1, 4 ranks: 40/60/90/120).
  Shops always guarantee 35% of the weapon / armor / skill / item cards for your class (most of your gear),
  +10% per rank → 75%. Co-op: the share is split between the players' classes. Old Piggy Bank ranks are refunded.
- Clearing a fight room: 3% chance (+2% per level; level 6 = 13%) of a Health Potion on the floor (pickups.js).
- New Hunter skills (hunter.js): Bear Trap ★ (35, stuck 2.5 s, 2 traps), Tomahawk Volley ★ (5 × 22),
  Hawk Strike ★★ (4 dives × 26 + MARK), Apex Predator ★★★ (8 s: +25% dmg, +20% speed, +15% crit, hits MARK).
  Marked enemies take +25% damage from everyone for 5 s.
- Dead Titan: new look ("Shattered Sentinel": cracked bone plates with glowing seams, skeletal arms, bony fists).
  Slam: windup 1.15 s (phase 2: 0.88 s), aim locks at half of it; ring 420 px/s (phase 2: 510). Punch fist radius 62.

## Alpha 3.2 (dev)
- Shop: universal items (no class: Health Potion...) count toward your class's guaranteed share (potions ~10% → ~19% of shops).
- Aimed spells (Fire Pillar, Vine Snare, Hurricane, Curse of Frailty, Drain...) land on the mouse cursor.
- Druid: Bear Form now +10% speed (was −10%). NEW Vine Armor ★★ (85): +20 max HP, +20 max mana, 7% defense, +10% mana regen.
- Crossbows: holding again right after a shot always starts a new load (releasing the button clears the block).
- Shielded enemies: a frontal shield stops piercing shots (the shot still deals its pierce-bonus damage, then ends).
- Tomahawks light torches and give a little light while flying. Tomahawk is now ★★ (price 80, after boss 1).
- Economy: items sell for 30% of their price (was 50%); coin income ×0.8 again (coinIncome 0.64).
- Live balance table: new "By subclass" tab with a coverage matrix and a full per-subclass list.
- Berserker pass:
  - Whirlwind: 1.5x your held weapon's damage (26 with no weapon), knockback 380; knocked into a wall = 0.8 s stun.
  - War Cry: +30% attack speed / +20% damage with a melee weapon, only +10% / +10% with any other weapon.
  - Heavy weapons: Battle Axe and Bloodletter -10% move speed while held, Ragnarok -15%.
  - Berserker Hide: lifesteal removed (+15 max HP, 4% defense).
  - NEW Boulder ★★ (90, after boss 1; boulder.js): smash 95, cooldown 1.25 s, range 66, every hit slows 40% for 1.5 s, -10% speed.
    Dash-attack: it rolls off (580 px/s, slows down, bounces off walls) piercing enemies for 70 (+slow, wall stun).
    Until you walk over it: "weight off" punches (14, 0.23 s, 170° arc, range 58, knockback 470) and +25% speed.
    Off screen: a small faint arrow at the screen edge; on the floor: a faint ring above the darkness. Comes back on room change.
- Blacksmith's First Sword: 30 → 26 damage (no longer one-shots level 3 runners, 29 HP).
- Aura Dragon: now a fire dragon (new sprite), bites also burn (3/tick for 2 s); lasts 5 s + 1 s per Monk item equipped (was 12 s).
- NEW Wizard kit (Arcane · Mage): Wand + Mage Robe. Unlocks like the others (one run with only Mage gear).
- NEW Tower Shield (Melee · Berserker, ★, 45, from level 2): blocks 60% in a 160° front, parry stun 1.5 s, 60% walk speed while raised,
  -10% speed held. Hold 0.7 s + let go = slam (44 all around, range 120, knockback 420, stun 0.7 s, cooldown 2.2 s).
  Dash-attack = bash (30, 120° front, knockback 560, wall stun 0.9 s).
- Heavy merged into Berserker. Low-HP damage boost stays only on the axes (Battle Axe, Bloodletter, Ragnarok).
- NEW Earthbreaker ★★★ hammer (145): 72 dmg, cooldown 0.9 s, range 92; every 3rd hit in a row: 150 + stun 1.2 s; -15% speed.
- NEW Earthsplitter ★★★ skill (140; 30 mana, 7 s): 4 spiky rocks in a line, 140 ms apart, 54 px apart; each enemy hit once
  for 90% of your melee weapon's damage (other weapons: 16), stun 0.45 s. Stops at walls.
- NEW Thorn Armor ★★ (85): +15 HP, 20% defense; 30% of hits taken bounce 50% of the damage back + small knockback.
- NEW Brotherhood Armor ★★★ (135): +40 HP, 25% defense; co-op: takes half of the ally's hits while above 50% HP.
- NEW subclass Cupid (Arcane, by Nicolas):
  - Lovestruck: can't hurt you, follows you, stops attacking, 5-10 s; then Heartbreak (30 + 20% max HP).
    Bosses / mini-bosses / champions: half as long, they chase and hit OTHER enemies (or a far spot if alone);
    Heartbreak 4% max HP. Worm bosses immune. Love bar: fills from some hits, drains after 3 s.
  - Harp ★ (35): sound waves 24, pierce all, short range, 0.76 s, 5 mana.
  - Heart Wand ★★ (85): hearts 9, 0.46 s, 3 mana, 12% Lovestruck.
  - Cupid's Bow "My Pretty Valentine" ★★★ (150): charge bow, full 85, love bar +34% per hit; counts as Archer/precision
    for item bonuses; +15% dmg, +10% charge speed, +10% love per other Cupid item.
  - Wing Flap ★ (35; 15 mana, 5 s): push 120 radius, 6 dmg; wall hit: +22 and stun 1.2 s.
  - Cupid's Flight ★★ (85; 20 mana, 6 s): 300 px flight through walls/enemies, pink trail 4 s (+25% love per 0.4 s).
  - Cupid's Book ★★★ (145; 75 mana, 16 s): everything within 240 Lovestruck + 12 dmg.
  - Set: 2 = +20 mana, love +15%; 4 = Lovestruck +25% longer, Heartbreak +50%.
- Miner (secret class, gnome blueprint) is rare unless someone already uses Miner gear: shop weight x0.2,
  chests keep Miner loot in their pool only 25% of the time.
- NEW tier ★★★★ (POST_BOSS_3 = after the 3rd boss; shows in shops once stage 4 exists, usable in the Test Dungeon now).
- Coal dirty (status): slowed, enemy shots go +-28° wild, fire x2 (burn ticks double, fire hits deal double).
- NEW Coal Lump ★★ (80): thrown 14, 0.52 s, no mana; coal dirty 4 s, slow 30%.
- NEW Hot Coal Lump ★★★★ (210): thrown 26, 0.48 s; coal dirty 5 s (slow 35%) + burn 4/tick (so 8 while dirty).
- NEW Cafézin ★★ skill (80; 50 mana, 32 s): 10 s of +25% attack speed, +20% damage, +20% speed.
- NEW Torch ★★ skill (75; 25 mana, 7 s): torch 30 + burn; fire jumps between enemies within 85 px of a burning one (max 12).
- NEW Mine Train ★★★ MEGA (150; 100 mana, 26 s): tracks laid wall to wall in 0.9 s (axis closest to your aim, no diagonals),
  0.35 s rumble, train (loco + 3 ore cars) crosses at 1500 px/s: 170 + stun 0.9 s to everything in the lane (84 px wide),
  thrown sideways out of the lane.
- SECRET (see NOTES.md): code "russi" -> Cupid kit + BIG RUSSI replaces the Bookworm next run (1900 HP, 15x10 arena,
  teeth spirals, laughing rings, hair curtains with a gap, double headbutts, mini heads, cross, phase-3 flower),
  then a run where every normal enemy has his face. Drops the Bookworm's loot.
- Aura Dragon: speed 330 -> 540, turn 6 -> 11 (it catches fleeing enemies now).
- Harp reworked: close-range strum (kind 'harp'): 34 dmg (was 24) to everything in a 150° arc, range 96, 0.68 s, 5 mana;
  pink smear + white streaks + music notes.
- Debug on phones: tap the main-menu title 5x and type "debug" (all menu codes work this way). Test Dungeon panel:
  tap "hide", a TEST tab brings it back; taps on the panel don't aim/attack.
- NEW SECTIONS (graveyard.js): a level can have a cluster of connected rooms with their own look and rules.
  Necrotery GRAVEYARD (85% of Necrotery levels, 2-4 connected rooms, 20x13): outside, dark, heavy rain, lightning
  flashes + thunder. Tombstones break in 3 hits (melee, shots, pickaxes): 50% 1-3 coins, 5% a weapon.
  Each graveyard fight adds 1-2 Gargoyles.
- NEW Gargoyle: 40 HP, fast, surges every 0.76 s (440 speed) while it keeps moving and turning; hits hex you.
- Gargoyles are the graveyard's common enemy: 2-3 join EVERY graveyard fight (statue or not).
- Demonic Gargoyle loot: like a Mimic (good item, coins, shavings) + always the GARGOYLE EYE (exclusive consumable:
  90 s, your light is 2.6x bigger in the dark) + 60% a blueprint:
  - Gargoyle Claw ★★ (Melee · Knight, 95): short quick slashes 24, range 70, 0.34 s, every hit hexes 3 s.
  - Hex Lightning ★★★ (Arcane · Witch, 140; 35 mana, 7 s): strike where you aim (50, radius 60, hexes 4 s); from each
    enemy hit it jumps to enemies within 95 px for 80% (each enemy once, max 14 hits, stops below 8 damage).
- Phones: a stick whose finger is gone lets go by itself (the attack stick could get stuck and block attacking);
  a quick tap on the attack side = one attack at the nearest enemy; the Test Dungeon panel starts hidden (tap TEST).
- Phones (2): fingers the browser "lost" are freed on every touch event (TouchSync), and a reused finger slot counts as a
  new touch - fixes sticks stuck in place and taps/menus stuck on the previous touch.
- MELEE HIT FIX: (1) a swing stays live while its slash is on screen (up to 0.26 s): enemies that move into it, or
  that you move onto, still get hit (once per swing); before, only the first frame counted. (2) the arc counts the
  enemy's body, not only its center, so big enemies at the edge of a slash get hit.
- NEW Hex on players: take 25% more damage (4-5 s). Purple mark over your head.
- NEW mini-boss DEMONIC GARGOYLE (max 2 per Necrotery, 70% per graveyard section): a statue in the middle of a
  graveyard room; get within 170 px -> lightning strikes it, room locks. 950 HP. Lightning storms (5 strikes, 7 when
  furious, one after another, 20 dmg, no hex), dashes (2 in a row when furious), slashes (118 range, parryable),
  summons 2 Gargoyles (max 4). Physical hits hex. Drops good loot + 24 coins + shavings like a mimic.
- Pets, homing shots and auto-aim ignore bone piles (dark skeletons that will get back up).

## Future content plans
(filled in as phases are built)
