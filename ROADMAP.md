# PaperGame roadmap

Top-down roguelike: Dead Cells run structure + class builds, Terraria / Deltarune /
Binding of Isaac inspiration. Built for school lab PCs: one folder, opens from
`index.html`, fully offline. Claude keeps developing it phase by phase; every phase
ships as a playable zip. Content details with numbers: CONTENT.md.

## Phase 0 – Foundations  ✅
- Rooms can be bigger than the screen; the camera follows the players (co-op: keeps both in view).
- Every player picks their controls in solo and co-op: keyboard + mouse, gamepad (right stick aims),
  or keyboard-only with auto-aim (co-op only, left or right side of the keyboard).
- Controller setup screen for cheap / knockoff USB adapters (asks for each button and stick).
- Blueprints (items that only enter the shops after you find them).
- A small, rude new enemy and a secret.

## Phase 1 – The run (Dead Cells style)  ✅ (first 2 stages; the rest comes in Phase 6)
- ~5 stages per run, each visually different, with its own enemies, hazards and boss.
- After each boss, choose one of two paths. The last stage is full of mini-bosses, then the final boss.
- Special rooms: treasure rooms (often a mimic), a wandering merchant (buy now, or pay to reserve an item
  for the next shop), challenge rooms, risk/reward rooms.
- Every level ends in a special themed room. Between bosses: a big scrolling arena (survival waves or a mini-boss).
- Built so far: stage 1, a path choice, two different stage-2 paths (each with its own boss), merchant,
  treasure rooms, a risk/reward shrine, themed exit rooms, big arenas. Winning stage 2 = win the run (for now).

## Phase 2 – The Pencil Case  ✅
- A currency you keep between runs (shavings), and a tree of permanent upgrades (3 branches) that change how runs play.
- Blueprint drops add new items to the shops forever.
- Gear tiers: every boss beaten makes a stronger tier of weapons show up in the shops, for every sub class.
  (Tier 2 is in; tiers 3–4 arrive with stages 3–5. Arcane tiers come with the Arcane rework.)

## v2.1 – Playtest fixes  ✅
- Harder game (more/tougher enemies per level), harder + faster stage-2 bosses in smaller arenas, debug tuning.
- Gnome kit nerfed, Double Tomahawk moved to tier 2, Bone Tomahawks Test-Dungeon only, Flamberge replaces Paper Cutter.
- HUD fades when something is behind it. Tier stars instead of the "NEW TIER" banner.
- New inventory: numbers for every item, actions (equip/unequip/swap/sell), empty slots allowed.
- Controls: Arrows + mouse type (co-op default for P2), every keyboard key can be rebound (Controls menu).
- Camo Cloak can't be cheesed (hit enemies know where you are for 10 s). Throws near walls fixed.

## v2.2 – Boss rooms  ✅
- Every boss fights in a single-screen room (the player's call: tighter = harder). Survival arenas shrink to 18×12.

## Phase 3 – Arcane rework + new Arcane classes
- Slower, more deliberate Arcane combat; attack speeds become more varied the deeper you go.
- New subclasses (Mage, North Wizard, Druid, Necromancer, Witch, orb/tome casters...), mega spells (100+ mana),
  class set bonuses (more items of one subclass = stronger bonuses).

### Phase 3a (done)
- Arcane is slower at first and speeds up with tiers. Orbs and tomes are new Arcane weapon types.
- One big Mage class with 3 build directions (arcane bolts, storm, fire) + the new North Wizard.
- Mega spells (Starfall, Thunderstorm, Inferno, Snowgrave) and set bonuses for every sub class.
- Every existing sub class can now fill every slot (Berserker got a full set).
- Melee is stronger against bosses: bonus damage, projectile swords, and the Warden's ball can be knocked back.

### Phase 3b (done)
- Necromancer, Druid and Witch, each with a full set and mega spells; the Monk's Aura Dragon.
- Plain bolt weapons leave the shops at ★★★; hidden element reactions between items.

### Phase 3c – Mobile (done)
- Phones and tablets (Android + iPhone), landscape: floating move/aim sticks (Brawl Stars style),
  dash / skill / item buttons, double-tap the aim stick to swap weapons, editable touch layout.
- Same files as the PC version; hostable for free on GitHub Pages (HOSTING.md). Installable to the home screen.
- Later: co-op on phones.

## Alpha 3 – The Necrotery (stage 3)  ✅
- A dark graveyard crypt: the room is almost black except around you, your shots (magic glows more), lit torches,
  burning floors and explosions. Enemy eyes glow so you always see threats. Brightness setting on the main menu.
- Torches on the walls: hit them with anything to light them. Light every torch in a room for a small reward.
- New room shapes: long vertical halls and side galleries (the camera scrolls), cross-shaped crypts.
- Skeletons (sword, archer, shield guard) + Dark Skeletons that get back up 1–2 times (burn the bones to stop it),
  the Necromancer, Candle Wisps (fly through walls, blow out torches) and Phantoms (drift through walls, then lunge).
- Boss: THE DEAD TITAN. Skull in the wall; wall-bursting punches, fist slam + shockwave ring (dash through it),
  ribcage traps, spinning beams from the middle, summons, and a roar that blows out every torch. Phase 2 at half HP.
- Boss loot: Titan's Wrath (mega spell) and the Titan Ribcage (armor). Fire attacks now leave the floor burning.
- The run ends after the Dead Titan (for now). Next: ★★★★ gear tier for after boss 3.
## v3.3 – Castle path rebuilt  ✅ (PR: lucena/castle-town-prison)
- Market Town level (shop carts, market brawl) → prison gate → Prison level (Mace Guard, Brigade Guard, prison brawl)
  → quick shop → the Warden (new "Jailer" look). Sewer path unchanged.
- Ideas for later: town NPCs / shopkeepers fleeing, a cart you can ride, prisoners you can free for a reward.

## v3.12 – Run revamp (owner's design, Dec 2026)
- [x] 2 levels per biome, no arena; the level ends at a door in a wall with its name; the boss room is in the level
      and its exits replace "Choose your path" (the Notebook's: lit doors + pencil arrows). (part 1, js/exits.js)
- [x] Boss loot on pedestals in the boss room: 1 free pick out of 2, a 3rd pedestal for a no-hit kill. (part 2, js/pedestals.js)
- [x] Shop rooms: the wandering merchant's room is a guaranteed shop in every level, Deltarune-style screen
      (Buy / Sell / Equip / Talk / Exit, keeper on the right), 6 targeted items, one section per player. (part 3, js/shoproom.js)
- [ ] Shop: the real merchant lines (Talk / buy / sell...), the final 6-item split, maybe Pencil Case upgrades for more items.
- [x] Sewer revamp: medieval brick (brown / green, greyer in level 2), water channels you can't walk on (planks and
      bridges), bats that fly over the water; Sewers -> Necrotery: you come out of a pipe in the graveyard. (part 4, js/sewers.js)
- [x] Sewer Depths: a barred giant pipe in the Sewers' level 1 (opens after beating the main route) -> the Sewer Depths
      (dark blue, overgrown) instead of level 2. (part 5, js/sewers.js)
- [ ] Sewer Depths: its own enemies and boss (now: the Sewers' enemies + King Inkblot, placeholders).
- Later: more bosses / champions inside levels to break up the loop (the arena champions have no place to show up now).

## Phase 4 – Melee: Paladin, Heavy, Samurai, more shields, late-game sword projectiles.
- Heavy is MERGED into Berserker (owner, Alpha 3.2). Berserker = big, slow, hits hard; only axes get the low-HP boost.
- Started early: Tower Shield (Berserker). Raise to block 60% (walk slower), hold 0.7 s and let go to slam it into
  the ground (area damage + stun), dash-attack = shield bash. More Heavy: big swords, huge hammers, lava/rock.
- Full list of what the original brief still asks for: VISION.md ("Not built yet").

## Phase 5 – Precision: Ninja, a throwable shield, Outlaw (pirates, cangaceiros, cowboys, desperados, bushrangers).

## Phase 6 – Endgame plan (owner's brainstorm, Dec 2026). NOT built yet: designs still being written.
Rule for every Claude: build only what's written here or what the devs describe later; ask about anything missing.
Naming: the stage-2 Castle path (Market Town + Prison) is now called **"The Town"**; **"The Castle"** is the endgame stage.

### Three storylines
1. **Main story** (from the first run): Notebook → Sewer or The Town → Necrotery (Dead Titan) → **The Castle**
   (one random mid-boss) → the King offers you an award → **reject it** → King boss fight → **The Crumbling Towers**
   (the heirs Julius & Geta) → **sky-bridge finale** → ending diorama: you fall, take the crown and sit on a beach
   watching the sunset.
2. **Cult story** (unlocked after the first run): in the first Necrotery level, the graveyard has an alternate exit →
   a different kind of level → cultists and a minor cult leader as the boss (instead of the Dead Titan). This unlocks
   **accepting the award** at the Castle: a huge dragon sweeps in, destroys the castle and defeats the King → you fight
   the dragon → a completely different path (a cave system or a slaughterhouse; nothing to do with the Crumbling
   Towers) → final boss: **the Cult Queen** (a very hard bullet hell).
3. **Secret: the Author's Hand**: unlocked by clearing the other endings + going through the levels REALLY fast + other
   criteria (TBD). You run too fast for the stages to be drawn. The final boss is the author's real hand (real photos):
   really fast, full control of the arena and the player, sometimes uses a pen, other times an eraser, deals tons of
   damage, acts like a god. Maybe the cultists worship it.
   - Tech note: real photos must be embedded in a .js file as data (like js/russi_art.js), because `file://` blocks
     loading image files. A stop-motion set of photos is fine; real video would make the phone file huge.

### The Castle (endgame stage)
**Level 1 BUILT (v3.8, Dec 2026):** castle halls + a random wing on the last 4-5 rooms (Royal Kitchen → Royal Chef,
Armory → Captain of the Guard), High Peak look, Buckingham-style kitchen, Dead Cells-style armory, chess room in 18%
of levels. Placeholder enemies until the owner designs the Castle's own. **Level 2 (not built):** many wings, then the
King. Until then the run ends after the level-1 boss.
- Very detailed, Dead Cells style: tons of room, enemy and boss variety; "wings" with their own look (a kitchen wing
  with the Chef's crew is decided; other wings TBD).
- **Mid-boss: one per run, drawn at random from:**
  - **Royal Chef** (inspired by the film *The Menu*) — **built for the Test Dungeon (v3.6.9, js/chef.js), reworked from the owner's arena sketch: kitchen hazards, anger, Butcher hook, bodyguard Waiters**: fire lines from the oven, falling pans from the ceiling, fire on
    the ground, knives thrown around by the assistants. Very high close-range knife damage, so melee players parry
    falling pans into the Chef: that stuns him and opens him to melee hits. He sometimes blocks ranged attacks with a
    pan, so ranged players shoot the pans above him to bring them down (several shots per pan).
    **The Chef's clap calls a new wave of assistants.** His crew (they also appear in the Castle's kitchen wing):
    - Butcher (shared with the Slaughterhouse path).
    - Sous chef with two heavy pans: claps them together for a slowing shockwave; getting smacked between them up
      close deals tons of damage and stuns.
    - Waiter: blocks attacks with a silver platter; sometimes throws it at you (it does NOT come back), and after the
      throw he is vulnerable.
    - Runner-like assistants that get near you, stop, then swing a knife.
  - **Captain of the Guard** (owner, Dec 2026): a 1v1 duelist with a big double-edged greatsword: dash-in combos with
    a parryable lunge in the middle, a charged dash that slams you into walls (stun + slow), a boomerang / wall-bouncing
    sword throw. Built for the Test Dungeon (PR: lucena/castle-guards).
  - ~~Chess Board~~ → **no longer a mid-boss** (owner, Dec 2026): it's a **rare Castle room, in 18% of Castle levels**
    (CHESS_RULES.castleLevelChance; hook it up when the Castle stage is built). Original design kept below:
  - **Chess Board**: you are dropped in the middle of a scrambled chess match. Pieces follow real chess rules and move
    about 3 at a time; every piece aims for you (they don't fight each other). The squares a piece will land on light
    up first. Win by defeating all the pieces.
  - **Aelius** (the youngest heir): twin flails.
    - Throws the flails out in separate directions, then smashes them together: damage from the chains and the balls.
    - When they hit: a shockwave (if you're outside chain range) or a special effect.
    - Chases melee-style and hits up close with a sequence of dynamic, martial-arts swings, hopping toward the player
      as he swings (like a meteor hammer).
    - Orbit: both flails spin around him like a shield.
    - Chain lasso: the chain wraps you and pulls you in.
- **The King**: at the end of the Castle he rewards you for defeating the Necrotery. The award is class-wide:
  one for Melee, one for Arcane, one for Precision (Precision: a strong armor that increases attack speed; the others
  TBD by the owner). Accept = dragon path (once unlocked); reject = King boss fight. **King fight: the owner is
  writing it** (ideas discussed: royal decrees that change the rules, wax-seal stamps, the royal guard, using the
  refused award himself in the last phase, calling for his sons who never come).

### The Crumbling Towers (final level, main story)
- Crumbling castle towers at sunset; the two heirs fight you across several encounters, with calmer segments
  between them. Spiral tower you climb, many bridges that crumble, floors that fall.
- **Falling**: you take damage and land in another room (it can have enemies, simpler and easier ones) and have to
  get back up: **a rope with a button-mashing segment**.
- **Julius**: melee, Roaring Knight-like (Deltarune).
- **Geta**: a high-mobility mage prince. Fly-throughs that deal damage and leave a hazard; summons light beams like
  Isaac's boss fight in The Binding of Isaac; enraged: a room-wide light-beam barrage + spiral magic. His patterns
  change across the encounters.
- **The four encounters:**
  1. **Rivals**: they fight each other and hurt you as a stage hazard. You can't damage them: get through.
  2. **Spiral tower (they cooperate)**: Julius chases you up from below while Geta flies above shooting magic,
     with you between them.
  3. **Rivals again**: a quick, regular-sized arena with both of them fighting each other.
  4. **Finale, both against you**: running across the crumbling tower bridge in the sky, extremely hard-to-dodge
     attacks (like the Roaring Knight). If you fall here you don't go to another room: you hop back from a cloud and
     keep running. When one of them is defeated, the other gets stronger.
- Win: the crown + beach-at-sunset diorama.

### Engine pieces this needs (to build later)
- Story flags / unlocks saved between runs (endings cleared, cult path, dragon option, the Hand).
- A run timer (the Hand's speed condition).
- Dialogue boxes with portraits (Persona / visual-novel style): shopkeepers with lore, the King's choice, the heirs.
- Dioramas (short scenes like Yoshi's Island / GBA Pokémon before a cave or forest; the beach ending).
- A "mid-level boss" step in a stage (the Castle's random mid-boss).
- Crumbling floor tiles + falling into the room below + the rope / button-mash climb.
- A climbing (spiral tower) room and a forward-running bridge with cloud respawns.
- Bullet-hell pattern tools (Geta's beams and spirals, the Cult Queen, the finale).
- Photo-based boss support (the Hand).
- The ★★★★ gear tier (after the Dead Titan) for the endgame.

### Owner reminders
- **Add a "Captain's bedroom" or "Royal Chef's bedroom" room for lore reasons** (owner, Dec 2026).
- **Much later: SEWER DEPTHS**, an unlockable harder version of the Sewer that replaces the sewer level (level 4 of a
  run): way harder and less "clean", huge water-dumping areas with big falls (like in the movies) and some really
  nasty stuff (owner, Dec 2026).
- **Add a melee armor that drastically reduces the dodge (dash) wait time** (owner asked to be reminded, Dec 2026).
- **Later Berserker weapons should feel genuinely HEAVY and impactful**, like Dead Cells' Flint or heavy hammers
  (owner, Dec 2026): big wind-ups, huge hits, screen shake / hit-stop, real weight.
  (v3.9: the ★★★★ Unnecessarily Large Sword / Crashdown got screen shake + floor cracks; still to do: hit-stop, heavier wind-ups.)
- Castle enemies so far: Spear Guard, Captain of the Guard (mid-boss), Mechanical Bomber + Elite (stage TBD),
  Desert Guard (Test Dungeon only).

### Open questions (owner)
- Castle wings besides the kitchen; Castle enemies.
- The King fight (being written) and the Melee / Arcane awards.
- Dragon path details (cave system or slaughterhouse?), the cult level, the cult leader / Cult Queen designs.
- The Hand's exact unlock criteria.
- How exactly you get back up after a fall (the rope mash is the current idea).

## Phase 7 – Bug hunt (automated playthroughs + fixes).

## Phase 8 – Menu polish (clearer, more satisfying menus; gamepad-friendly menus everywhere).

## Friend classes (designed by the owner's friends, in Portuguese; built in English for now)
- Cupid (Arcane) by Nicolas: DONE in Alpha 3.2 dev. Has no armor yet (set bonus stops at 4) - ask Nicolas for one.
