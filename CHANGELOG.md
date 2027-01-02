# Changelog

## Mac app 1.10.0 (build 35), 2027-01-02

### Added
- Fights play step by step: each action of a turn by itself, in the order it
  happened, with its number, your health, its log line, and the monsters'
  moves and deaths. The line of the action going on is lit in the log.
  Setting "Each action in a fight": 0.8, 0.6 (the default), 0.4 or 0.2 seconds,
  or Instant, which shows the whole turn at once like the original game.
- A small arrowhead over whoever acts, in the colour of its side, and a nudge
  of the creature towards its target. Setting "Who is acting": Pointer and
  nudge (the default), or Nudge only.
- A key, or a click on the map, while actions are still to come shows the rest
  at once and does nothing else.

### Changed
- In a turn with more than 15 actions each one is shorter, so the turn takes no
  longer than 15 would.
- "-N" over the health bar adds up a whole turn.

### Removed
- The replay of busy turns, its speed, the attack lines and their looks (four
  settings): this replaces them.

## Mac app 1.9.0 (build 34), 2027-01-02

### Added
- The messages are in a floating window, and this is the default. It replaces
  the message area at the bottom, so the map reaches the bottom of the screen.
  Everything the game says is in it, its questions and typing boxes and
  "--more--" too. Every turn is shown in full, one line for each attack.
- Drag the window by its title bar, size it by any edge or corner, and
  double-click the title bar to put it back. Its place and size are kept.
- The mouse wheel over the window goes through earlier turns. `[` and `]` do
  what they do in Ctrl+P while the pointer is over the window; elsewhere they
  keep their usual meaning in the game. New messages don't move the page while
  you read, and your next move returns to the newest.

### Changed
- The "Combat log" setting has three choices: Floating window, At the bottom
  (the log of 1.8.0), and The game's own. Everyone starts with the window.
- Phones and windows up to 700 points wide keep the log at the bottom.
- "You are engulfed in blazing flames" carries its damage on its own line
  instead of under "cloud".

## Mac app 1.8.0 (build 33), 2027-01-02

### Added
- Keys in the full message history (Ctrl+P), listed at its lower edge: `[` goes
  to the start of a fight's turn and then to the one before, `]` to the end of
  it and then to the one after, and `t` switches between the new form and the
  game's own text at the same place.

### Fixed
- In a very crowded turn the combat log could stand one line above the message
  area.
- Damage with a line of its own but no number ("The liquid fire burns you!")
  shows its number on that line instead of under "other damage".

## Mac app 1.7.1 (build 32), 2027-01-02

### Added
- Turn the mouse wheel over the message area to go back through earlier
  turns, every attack on its own line. Scrolling down to the end, or the next
  message from the game, returns to the newest turn.
- The full message history (Ctrl+P) shows fights the way the log does, with
  nothing put together: one line for each attack, however many there are.
  Point at a line for the game's own words. Turns without a fight, and fights
  from before the game was last opened, keep the game's text.

### Changed
- The combat log stays inside the message area at the bottom, with its width,
  font and background. It no longer covers part of the map. A crowded turn
  uses the free right half of the area before any lines are put together.
- The quick-use bar stays where it is during a fight.

## Mac app 1.7.0 (build 31), 2027-01-02

### Added
- The message log is grouped by turn while you fight. A top line has the turn,
  the damage you took and the damage you dealt. Under it every attack is a
  line with the monster's picture, in the order it happened, with what came of
  it stepped in below ("killed", "You are poisoned."). Spells show the game's
  icon and name in the colour of their school, for enemies and allies too. A
  number of at least a quarter of your maximum health stands in a red block.
  Level-ups, skills and new enemies appear where they happened. The two turns
  before shrink to a grey line each. The log grows to 13 lines in a fight and
  goes back to its usual size afterwards. Lines that aren't part of a fight
  stay in the game's own words. Setting: "Combat log" on the Interface tab
  (Grouped by turn, The game's own). Phones and windows up to 700 pixels wide
  keep the game's own log.

### Changed
- The quick-use bar moves to the right of the open combat log, or above it
  where there is no room beside it.

### Fixed
- An arrow or other missile that hit was reported to the page as a miss, so
  its damage number could come with a "MISS".

## Mac app 1.6.2 (build 30), 2026-12-31

### Fixed
- "The WebSocket connection failed" in the middle of a game, after which
  nothing in the game answered and reloading gave the same error. It happened
  when a wand or other evocable item was picked up while already carrying 37
  or more different potions, scrolls and evocable items. Games saved in that
  state open normally again.
- The phone layout's menu around your character uses the right inventory
  letters for evocable items, so choosing a wand there evokes that wand.
- Text from the game that a browser can't read no longer cuts the connection:
  the Mac app replaces the unreadable part with "?" and notes it in
  sdc-page.log.

## Mac app 1.6.1 (build 29), 2026-12-31

### Changed
- God popups, in all three looks and as the plain banner, stay until you press
  a key or click, like the cards for dangerous enemies and timed portals. The
  map still gets its colours back after about two and a half seconds.

## Mac app 1.6.0 (build 28), 2026-12-31

### Added
- A setting for how god popups look: "Look of god popups" in the settings
  panel's Interface tab. Fullscreen is the two-colour takeover, as before and
  still the default. Round picture shows the altar as a round mosaic beside a
  panel with the words; Broken piece is one slab of mosaic with rough edges.
  Both leave the map alone. In wrath stones fall out and the picture shakes;
  in penance it goes dark. Small windows keep the plain banner.

### Changed
- The cards for a dangerous enemy and for a timed portal stay until you press
  a key or click, instead of 4.5 and 9 seconds. Keys and clicks in the first
  five seconds don't close them, so one already on its way in a fight doesn't
  wipe the card; Escape or a click on the card closes it at once. The key or
  click still does what it always does. Other banners wait their turn. The
  plain banners for the same events in small windows do the same.

## Mac app 1.5.0 (build 27), 2026-12-31

### Changed
- A god's gift, new power, offer, help, penance or wrath takes over the whole
  map for a moment: everything drops to that god's two colours, rays turn
  behind its altar, and a black band names the god and says what happened.
  Wrath flashes and shakes; in penance the light goes out. All 26 gods have
  colours of their own. The map gets its colours back after about two and a
  half seconds, or as soon as you act, and the band stays as long as the old
  banner did. Under penance it also shows what the god says. Small windows
  keep the plain banner. This look is provisional. Settings as before:
  "Banner for god powers and mutations" and "Banners and popups for rare
  events".

### Fixed
- The Shining One, Fedhas, Gozag and Wu Jian didn't get their own colour on
  the plain banner.

## Mac app 1.4.0 (build 26), 2026-12-31

### Changed
- The banner for a dangerous enemy has the timed portal card's look: the
  enemy's picture, gear and all, rebuilt from small shifting characters; its
  name on a bar that crumbles away; the game's own sentences and its threat;
  and eyes over the top edge, an angry red glare for a Nasty enemy. The
  card's colours come from the enemy's picture. It is smaller than the
  portal card, so an enemy a few tiles away stays in sight under it. When
  several dangerous enemies appear at once it says how many more there are.
  It shows for the same enemies and as long as before; small windows keep
  the plain banner. Setting, as before: "Banner for dangerous enemies".

## Mac app 1.3.0 (build 25), 2026-12-31

### Changed
- A timed portal opening on the level gets a card of its own instead of the
  plain banner: the portal's picture rebuilt from small shifting characters,
  its name on a bar that crumbles away, the game's own three sentences, and
  something that swells up behind the top edge, looks around and blinks. All
  eleven portals have their own colours, characters and eyes. The card has no
  border; its edge breaks up into the same characters. It stays nine seconds,
  or until you click it, or take a few turns after the first five seconds.
  Windows too small for it keep the plain banner, and so does the warning
  that a portal is about to close. Setting, as before: "Banners and popups
  for rare events".

## Mac app 1.2.0 (build 24), 2026-12-30

### Added
- Spells and abilities say over your character how they went: the spell's
  icon and name with what it cost; MISCAST in red with what it did to you
  (HP lost, slowed, locked in place, ...); or why it wasn't cast ("You don't
  have enough magic..."). An enemy that resists a spell or wand gets
  "resisted" ("barely", "easily") over it, and so do you when you resist one.
  Setting: "Popup for your spells and abilities" (On, Only when they fail,
  Off).
- The name of a spell shows over the enemy casting it ("Name the spells
  enemies cast").
- A banner with its picture, threat and weapon when a dangerous enemy first
  comes into view: every unique, enemies the game rates Nasty for you, and
  those with unusual gear ("Banner for dangerous enemies").
- Banners for a timed portal opening on the level and about to close, Zot
  drawing nearer, Zot traps and alarms, banes, penance, a god's wrath, gifts,
  offers, a god saving your life, losing your religion, and an extra life.
  Short popups for enchanted and branded gear, spells added to your library,
  an ally's death, lost piety and god powers, a bane lifted, enough gold for
  your shopping list, and what auto-explore ended with ("Banners and popups
  for rare events").

### Changed
- When several banners come at once, each stays at least two seconds; before,
  the last one replaced the others.
- "HP -12" splashes no longer cover the spell popup.

### Fixed
- Skill screen: skills in training now show their aptitude and cost beside
  their level, target and share; in the list on the left their numbers no
  longer fade. With "Selected skill" the list shows aptitude, cost and
  targets for every skill too. The share bars moved under the rows, so long
  skill names aren't cut.

## Mac app 1.1.1 (build 23), 2026-12-30

### Fixed
- Five on/off settings were missing from the settings panel (Option+O), so
  they couldn't be turned off: "Headstone when you kill", "Show what a
  scroll affected" and "Replay busy turns in order" (Effects tab), "Mark
  monsters that noticed you" and "Card when an item is identified"
  (Interface tab). All five stay on until you change them.

## Mac app 1.1.0 (build 22), 2026-12-30

### Added
- The skill screen (m) has the drop menu's look: your skills in groups with
  their pictures, levels, aptitudes and costs on the left, and on the right
  what your experience goes to, with shares and targets. Tab, or a click,
  switches the right side to the selected skill: a level bar with its
  target and the skill your weapon needs for its minimum delay, when you
  will reach the target, what one more level changes, and the game's text.
  Training, cost and targets no longer take turns in one column. All the
  screen's keys work as before; new are a cursor for the arrow keys and the
  mouse, and - clears all targets from any view. Also for the potion of
  experience. The tutorial keeps the game's own screen. Setting: "Skill
  screen with training and selected skill columns".

## Mac app 1.0.1 (build 21), 2026-12-29

### Fixed
- With more items than fit on the screen, the inventory's Worn page and the
  drop menu ran out through the bottom of their frame and couldn't be
  scrolled. Both now stay inside the frame and their lists scroll: with the
  mouse wheel, and by themselves to keep the cursor in view (arrow keys,
  Page Up/Down, Home/End, a jump to a section). The stats row, the item
  panel, the page tabs and the key hints stay in place.
- On those two screens Page Down went to the last item; it now moves by one
  screen.
- Worn page: the LAYOUT hint no longer sticks out at the right, and gear
  with many properties lists them on a line of their own instead of in a
  tall narrow column. The Selected Item panel keeps its height from one
  carried item to the next, so the list under it no longer jumps.

## Mac app 1.0.0 (build 20), 2026-12-20

The first version under the Mac app's own version numbers (see "Versions of
the Mac app" in the README). It contains everything below, which came in
builds `1.7.1-mac.1` to `1.7.1-mac.19` on top of Super Dungeon Crawl 1.7.1;
from here on each version gets its own section.

### Changed in 1.0.0 itself
- The main menu's last line reads "Super Dungeon Crawl for Mac 1.0.0
  (build 20) · based on SDC 1.7.1 · Stone Soup 0.35.0" (was
  "1.7.1-mac.19 · Stone Soup 0.35.0"), and it sits at the end of the menu
  instead of floating in the window's corner. Finder shows 1.0.0 and build
  20. Kept disk images are named like "Super Dungeon Crawl 1.0.0 build 20
  abc1234.dmg".

### Up to build mac.19

#### Added
- The drop menu (d) shows your pack on the left and what you've picked on
  the right, under On the floor, grouped by the page it came from (each
  page has its own letters: letters put back items from the page you're
  on, a click puts back any). Picked items fade in the pack; part of a
  stack shows how many stay; the page tabs show how many are picked on
  each page. Setting: "Drop menu with pack and floor columns".

- `build-earlier-version.command` goes back to an earlier version of the
  Mac app if a new build is broken: pick one from the list of recent
  versions; one built on this Mac before opens at once (every build now
  keeps a copy of its disk image in `dist/kept/`), others are built first.
  The checkout stays on the newest code.
- A small headstone marked RIP rises beside a monster you kill, as its
  number pops, then fades. Setting: "Headstone when you kill".
- A Worn page at the front of the inventory (i), in the style of Caves of
  Qud: what each of your slots holds, under teal group headings (Weapons;
  Armour from head to feet; Jewellery; a two-handed weapon shows in
  Offhand too, melded items dimmed, eight rings for an Octopode, floating
  armour for a Poltergeist), the gear you carry but aren't wearing, a
  stats row in four groups (health, defence, attributes with what your
  gear adds, what your gear grants), and a Selected Item panel with the
  item's numbers (damage rating, attack delay, base AC, encumbrance...),
  what taking it off would change and its other properties. Keys: 1 folds
  the panel, 2 the inventory list, 3 switches to the layout with the item
  in a box at the bottom; remembered. Keys, letters and clicks work as on
  the other pages. Setting: "Body view on the inventory's Worn page" (off:
  a plain list).
- Save backups in the Mac app: every save the game writes (changing floor,
  every 10 minutes of play, saving and quitting) is copied to a Backups
  folder, per character. The main menu's Backups section lists each
  character's restore points, also after death, and restores one with a
  click; the save it replaces is kept. App menu: Open Backups Folder.
  - A trip through floors you've already been on, with no enemies near and
    health above half, keeps updating one backup ("trip from D:8") instead
    of adding one per floor. Quitting within 2 minutes of loading, or
    without taking a turn, makes none.
  - A backup is set aside before buying from a shop, joining or leaving a
    god, and drinking a potion of mutation, and kept only if you go through
    with it ("before buying"; plus "after buying" with what you bought).
  - Notes under each backup: in red when enemies were near or health was
    low ("near Sigmund and 2 orc warriors, health 34%, poisoned"), in grey
    for trips, buying, gods and runes.
  - A dead character's card shows their level, species, background, what
    killed them and where, god, runes and time played.
  - Pinning: click a backup's star (on the row you're on) or press P,
    with an optional note;
    pinned backups are never tidied away. Ctrl+V in the game ("Back up
    now", also in the game menu) makes a named, pinned backup.
  - "Quit without saving" (Ctrl-Q twice, or the game menu): back to the
    main menu, with the character as it was when you loaded it. Abandoning
    the character moved to the game menu only.
  - Tidying keeps the newest 40 backups per character (was 30), plus pinned
    ones. A save already in the backups isn't kept again as "before
    restore".
- A macOS app for Apple silicon Macs (M1 and later):
  `super-dungeon-crawl-macos-arm64.dmg`. Like the Windows exe it runs
  everything on your Mac, in its own window, and saves when you close it.
  Build it with `scripts/build-macos.sh`.
- The from-source route (`scripts/setup.sh`, `scripts/run.sh`) runs on a Mac
  too, with only the Xcode Command Line Tools installed.
- "Stats panel" (Alt+O, Interface): the HP/MP and stats panel sits top-right
  and the minimap column top-left, or the other way round. Top-right is now
  the default on desktop; the mobile UI is unchanged.
- "Keep HUD sharp with CRT" (Alt+O, Effects): when on, the default, the CRT
  filter's scanlines, vignette and flicker cover the picture and the message
  log but not the HUD panels, the quick-use bar or menus.
- Search in the help: press `?` then `/`, type a word, and pick from the
  places it appears (manual, aptitudes, key help, FAQ, species, backgrounds,
  monsters, spells and other descriptions). A page opens at that spot with
  the match marked; a monster, spell or item opens its full Lookup page.
- A small badge in the minimap's top-left corner shows where you are, with
  crawl's short branch names: `D:1`, `Lair:3`, `Orc:2`.
- Combat readability (ideas from Cogmind and Caves of Qud):
  - Blocks, reflections, hits that do no damage and full resists show a
    small picture and word on the map instead of nothing: a flashing shield
    with "blocked", a glinting armour plate with "absorbed", and a ring in
    the element's colour with "resisted" ("fire resisted" when the element
    is known). Placed on the far side of the monster from you.
  - A red "!" marks every hostile monster that has noticed you; it pops
    in when a monster first spots you. Option: Interface > "Mark monsters
    that noticed you".
  - The monster's health word ("HEAVILY WOUNDED") appears under it when
    you hurt it. Option: Effects > "Health words on hit".
  - The message log colours combat lines by what they mean for you (green
    good, orange and red hits on you, grey low-value lines) and sets damage
    numbers in bold. Option: Interface > "Combat log colours".
  - Hovering a monster shows a card: its threat, health, whether it is
    hunting you, and both hit chances ("You hit 55% · It hits you 64%").
    Option: Interface > "Monster hover card".
  - More damage numbers: weapon brands (flaming, freezing...), spells that
    printed none (Freeze, Airstrike, Shatter...), and damage you take with
    no attack line (poison, clouds).
  - A number cut by resistance says RESISTED under it; one raised by a
    vulnerability says VULNERABLE. The log line says "(resisted)" too.

- A new background, the **Clown**: starts with the Rubber Chicken (a
  squeaking club that confuses) and a polka-dot Clown Suit, and fights with
  slapstick tricks from the ability menu, powered by Evocations: Honk Nose
  (knockback), Throw Pie (blinds), Squirting Flower (knockback), Banana Peel
  (a trap that leaves whoever slips helpless), then Juggle and the Cotton
  Candy Gun (cocoons a foe in a web) at level 3, the Whoopee Cushion (scares
  foes away) at 5 and the Clown Car at 7 (a troupe of clowns piles out to
  fight for you; with no enemies around you drive it, moving faster). Big
  shoes cost a pip of stealth, and every trick is loud.
- A new species, the **Leprechaun**: tiny, lucky and greedy. Gold heals them
  and they smell every level's gold on arrival; Fey Luck makes attacks miss
  them outright (5% / 10% / 15%); a heavy purse makes them less stealthy.
  Abilities: Fool's Gold (greedy foes stop to scramble for coins), Bribe
  (pay a foe to fight for you for a while) and, from level 4, Rainbow Leap.
- Large pixel-art portraits of the two beside the new-game menu.
- Busy turns are easier to follow (Alt+O, Effects, "Busy turns"):
  - A turn with three or more attacks replays them in the order they
    happened, about a quarter-second apart, with their numbers and labels.
    Any key skips to the end; the game itself never waits.
  - Attack lines: a short streak from attacker to target, gold for you,
    teal for allies, red for enemies; dashed for a miss, ending in a bar
    for a block. Fights between your allies and monsters get them too.
  - Numbers on fights between monsters ("-6", "miss", "blocked", "†" for
    a kill).
- Hovering a line in the message log outlines the monsters it is about on
  the map (dashed where one was last seen) (Alt+O, Interface).
- The HP bar shows the damage taken this turn in a small "-N" badge, and
  the lost cells stay lit until the replay of the turn ends.
- When using an item tells you what it was, a banner across the top of the
  map names it: "POTION OF" small, "HASTE" large in gold, and the effect
  line ("You feel yourself speed up.") under it. Hover it for the old look
  ("was: bubbling potion") and the item's description; click to keep it.
- A status badge that just switched on pulses for a moment.
- Picking up gold floats "+N gold" and the new total up from your character.
  A Leprechaun also sees the HP and MP its Pot of Gold restored.
- Weapon and armour descriptions open as a stat sheet: warnings first, then
  Damage, Swing time, Fastest, Accuracy and Skill (weapons) or AC, EV, SH,
  Encumbrance, Resist and Stealth (armour), each next to what you have now
  with the difference marked (green ▲ better, red ▼ worse); properties
  gained (+) and lost (−); the game's quote in full at the end, then the
  game's full text under More (M). Option: Interface > "Stat sheet for weapons and armour".
- Reading a scroll that affects the map shows what it did: the area it
  covered, faint marks on the monsters it affected (dotted grey on those it
  didn't) and a count ("Scroll of fear · 5 scared, 1 unaffected"). Option:
  Effects > "Show what a scroll affected".
- A help page, "Super Dungeon Crawl additions" (`?` then `S`), lists every
  key, feature and setting added here; the `?/` search finds it too.
- Escape closes the settings panel (Alt+O).
- Things that were only in the message log now show on screen (each has an
  on/off switch in Alt+O):
  - A level-up banner with what the level gave ("+7 HP · +2 MP · +1 Dex"),
    and a small toast under the stats panel for each skill gain
    ("▲ Long Blades 8").
  - A small word above a monster when its status changes ("slowed",
    "confused", "paralysed", grey "no longer confused").
  - A buff about to expire blinks with "ending" and says so over you; when
    it ends, its name shows struck through.
  - Picking up an item floats its name and letter; standing on a pile shows
    "3 items here".
  - A new piety rank shows a banner in the god's colour with its altar,
    piety and new powers; a new mutation shows its name and what it does.
  The older splash text no longer repeats the level-up and piety messages
  while these banners are on.
- While you aim a spell, a banner at the top of the map shows which one:
  the game's own icon for it, its name in its school's colour, its schools,
  and its MP cost, chance to fail, range and power. "Show the spell you are
  aiming" (Alt+O, Interface) can instead put a small tag beside the target
  square, which follows it, with the icon over your character; or turn it
  off.
- Picking up gold and an item at once no longer hides "+N gold" under the
  item's name: the two popups stack.
- The weapon and armour stat sheet is paired with its popup by the game's
  own popup number, retries if the popup opens first, and comes back if the
  plain text is put back. If it still can't show, a grey line under the
  item's name says why. The Mac app writes `sdc-page.log` in the saves
  folder: when the game sent item data and description popups, and what the
  page did with each (for tracking down a sheet that showed only some of
  the time on a Mac).
- The "Identified" banner only shows an effect line when you used the item
  (drank, read or put it on). An item identified by picking it up, seeing
  it or by elimination shows what it does instead ("Increases the power of
  ice spells..." under STAFF OF COLD: the description's first sentence
  without "A staff that"), so unrelated log lines ("There is an open door
  here.") no longer appear under its name. Wands now get this line too. Lines about your surroundings are also
  left out after using an item.
- Rings, amulets and talismans get a stat sheet too. A ring or amulet
  shows your stats now and with it on; with both ring hands full, a column
  for each ring it could replace ("vs +3 ring of strength"); a worn one,
  what taking it off would change. A talisman shows your stats now and
  transformed at your Shapeshifting skill (worked out by the game, so a
  melded item's bonuses are counted), what the form adds, what stops
  working, and how the form grows with skill. The game's numbers come from
  the same preview behind its "If you switch" lines.

#### Changed
- The main menu shows the character you played last on a wide card at the
  top of Continue, with where it is and when you played, and the keyboard
  starts on it (Enter continues it). The others follow newest first, each
  with when it was last played. Before, they were sorted by name. (Mac and
  Windows apps; the play-from-source server keeps the old order.)
- The last-played card shows the character's own map sprite, with its gear,
  at four times its size, standing on the card and rising above its top
  edge. The game screen keeps the picture up to date while you play (Mac
  app; a character shows it once played after this change).
- In the drop menu, `[ ) " = ! ?` and the other item symbols jump to their
  section (switching page if needed) instead of picking every item of that
  kind, worn ones included. Space then picks the section except what you're
  wearing. `-` clears the picks on every page, not just the one shown.
- Attack lines show only while a busy turn replays (Effects > "Attack
  lines": Only during replays / Always / Off), in a thin, quiet style
  ("Attack line look": Thin / Dotted / Chevron at target / Bold), and the
  replay is slower by default ("Replay speed": Fast / Normal / Slow / Very
  slow).
- The identify banner shows a ring's real plus, and no longer picks up the
  log line about an item moving to another inventory letter.
- Shorter Leprechaun and Clown descriptions on the new-character screens,
  and a new hand-drawn pixel-art Leprechaun portrait.
- Lookup (describe a monster, spell, item...) moves from `?/` to `?\`, to
  make room for the search; the manual, FAQ, game menu and mobile tools
  menu say so.
- The `G` (travel) prompt shows `<` - floor above, `>` - floor below. The
  keys already worked; they were only listed in its help.
- macOS test builds carry a build number from `macos/VERSION` (for example
  1.7.1-mac.3) instead of "dev"; Finder shows 1.7.1.
- The stats panel labels its icons: AC, EV, SH, STR, INT, DEX under each
  value, and NOISE, SPEED or TURN under the meters above them. The six values
  are now evenly spaced.

#### Fixed
- A status badge's description (Fast, Drain, Fly...) opened above and to
  the left of the pointer, mostly off screen for the badges under the stats
  panel at the top of the window. It now opens just under the badge, kept
  inside the window.
- Damage numbers went missing on big hits and kills: crawl has dozens of
  words for a heavy blow ("You eviscerate the orc", "You open the kobold
  like a pillowcase") and lines with an unknown one showed no number, so a
  monster you killed often just vanished. Numbers now come from the game's
  own record of each attack, so every hit and kill gets one, also during
  slow turn replays. The number is the whole blow from the log line ("for
  157"), even when the monster had less health left.
- A line could show its number twice when a prompt's text cursor came and
  went on it; a stab's announcement ("You pounce on the unaware orc!") no
  longer counts as a hit; up to 14 numbers can share the screen (was 10,
  counting ones still waiting in a replay).
- With a kick, headbutt or bite after your main attack, the main attack's
  number is no longer replaced by the extra attack's.
- A Mac app built on a Mac with only Apple's tools stayed on the game's
  loading screen after picking a character: the build left out the tile
  pictures the game page needs. It now builds them and stops if they're
  missing.
- Mac builds no longer fetch Stone Soup again when the pinned version
  (0.35.0) is already in the build folder: builds after the first need no
  network.
- Building the Mac app a second time in the same build folder stopped at the
  patches ("patch does not apply ... zz-clown-leprechaun.patch"): the files
  the patches add were left behind when the source was refreshed.
- The Mac build (`build-mac-app.command`, `scripts/build-macos.sh`) shows
  clearer progress: steps with a ✓ and their time, a coloured progress bar
  with a time estimate and the file being compiled, the actual error lines
  when something fails, and a clean stop on Ctrl+C.
- Stat sheets showed only at random (and without the grey reason line) after
  saving to the main menu and resuming, or starting a new game, in the same
  window: the page kept watching the old game screen's popups.
- Damage numbers for spells whose log lines carry none (Freeze, Airstrike,
  Shatter...) appear on the monster: they were sent with raw map positions,
  which the page numbers differently, so they landed off target.
- The page no longer freezes when a popup opens over another one (for
  example a description opened from Lookup) or when a guarded click lands
  outside a popup: the click-outside guard in `mobile.js` called itself
  endlessly. In a desktop browser this showed as a console error; in the Mac
  app's window it froze the page, so even Command+Q did nothing.
- The Alt+letter shortcuts (Alt+M minimap, Alt+C CRT filter, Alt+P 2.5D view
  and the rest) work with the Option key on a Mac, which types a symbol
  instead of the letter.

## v1.7.1 (2026-11-24)

A phone-focused fix-up: aiming from the item menus works again, the torch and
lava glow can be toned down, and saving no longer needs the keyboard.

### Added
- An Environment light slider in Settings > Effects (0-200 %, 0 turns it off)
  that tones down or boosts the glow from torches, lava, fire and spells.
  ([#116](https://github.com/vimuston/super-dungeon-crawl/issues/116))
- Save and Quit in the tools menu, so you can save and exit without opening
  the keyboard. Controls (still in Settings) and Look leave the menu.
  ([#114](https://github.com/vimuston/super-dungeon-crawl/issues/114))

### Fixed
- Quaffing, evoking or reading something that needs a target from the Items
  list or an item's description no longer hides the on-screen controls, and
  tapping a monster or Confirm no longer cancels it (Phantom Mirror, wand of
  digging, scroll of immolation and more). ([#115](https://github.com/vimuston/super-dungeon-crawl/issues/115))
- In 2.5D view, walls stay lined up with the tiles on phones with unusual
  screen scaling, instead of smearing the sprites below them.
- The HP and MP bars are the same length again, and the phone minimap sits
  below the top buttons instead of behind them. ([#116](https://github.com/vimuston/super-dungeon-crawl/issues/116))

## v1.7.0 (2026-11-22)

A big update for phone players: an always-on d-pad for careful step-by-step
play, a lobby that keeps several characters (seeded games too) going side by
side, and a one-tap character dump. Settings are sorted into Game, Controls,
Effects and Interface tabs, and the game has a new torch-lit icon.

### Added
- Always-on d-pad, a third touch control scheme next to Tap to move and
  Thumbstick. Press a direction to step, hold it to run; the centre waits a
  turn, rests when held, and confirms while aiming. Its size and position
  (left, middle, right) are adjustable, and Fight, Explore, the quick-use bar
  and pinned macros move to fit around it.
  ([#102](https://github.com/vimuston/super-dungeon-crawl/issues/102))
- A Controls settings tab (also Tools > Controls) with the control scheme, the
  d-pad options, an opacity slider for the on-screen controls, and show/hide
  switches for Fight, Explore and the quick-use bar.
- Several saved characters on every build. The lobby lists every saved
  character to continue and a New game card per mode (normal, seeded, sprint,
  descent) that asks for a name, on the web server, the Windows app and the
  Android app alike.
  ([#103](https://github.com/vimuston/super-dungeon-crawl/issues/103))
- Dump # on the phone % sheet writes your morgue file and copies the character
  dump to the clipboard, ready to paste anywhere. If the copy is blocked, the
  text is shown with a Copy button.
  ([#103](https://github.com/vimuston/super-dungeon-crawl/issues/103))
- A new Torchlight icon, an amber @ in a torch glow, for the Android launcher
  (themed icons included), the browser tab and the Windows app.

### Changed
- Settings now have Game, Controls, Effects and Interface tabs. Screen, 2.5D
  and Effects are merged into Effects; auto-explore delay and empty-slot pickup
  moved to Game. The CRT filter is simply On or Off; chroma bleed and the
  perspective slider are gone (drag or swipe sets perspective in game). Your
  old settings carry over.
- "Hotbar: select first" is now "Quick-use bar: select first".
- Android: Tools > Saves export/import is gone; the lobby's saved characters
  replace it.
- Android: the app targets Android 16, and Back works on Android 13 and newer.

### Fixed
- In the Android app the HP/MP bars line up with the Items / Spells / Skills
  buttons instead of sitting above them.

## v1.6.2 (2026-11-22)

A small fix release for phone play. The explored map is readable again,
targeting Confirm / Cancel works with the thumbstick, Drop is in the menus, and
the spell Learn tab says why there's nothing to learn.

### Fixed
- The remembered map is readable again. Explored ground outside your sight was
  darkened, tinted blue and fogged on top of crawl's own dimming, which left it
  nearly black on a zoomed-out phone. It now looks like stock crawl's
  remembered map; the lantern-lit view and the warm rim at the edge of sight
  stay. ([#81](https://github.com/vimuston/super-dungeon-crawl/issues/81))
- Confirm / Cancel stay up while you aim with the thumbstick. Aiming a wand of
  digging, Phantom Mirror and other targeted actions could hide the buttons,
  and Confirm could look like it cancelled.
  ([#92](https://github.com/vimuston/super-dungeon-crawl/issues/92))
- Learn explains an empty spell library: once you know every spell in it,
  Learn shows crawl's reason under the tabs instead of closing the list.
  ([#93](https://github.com/vimuston/super-dungeon-crawl/issues/93))
- Drop sits next to Pick up in the Tools menu and can be added to the orb menu.
  Switching category in the drop or inventory menu after scrolling a long list
  no longer throws an error.
  ([#97](https://github.com/vimuston/super-dungeon-crawl/issues/97))

## v1.6.1 (2026-11-22)

A small fix release. Chain Lightning looks like chain lightning, torches go out
on walls you freeze, and god descriptions fit on a phone screen.

### Fixed
- Chain Lightning arcs from you to the nearest monster and then on to monsters
  next to each one it hits, instead of bolts dropping from the top of the
  screen. Electric damage numbers crackle with small arcs around the target.
- A torch on a wall iced over by Frozen Ramparts goes dark and frosts over
  instead of flickering for the whole spell.
- God descriptions, powers and wrath text no longer run off the right edge of
  a phone screen.

## v1.6.0 (2026-11-22)

More control on phones. You can move with a thumbstick, hide the buttons you
don't use, buy several shop items at once, and see your Doom and weapon damage
on the stats card. Poison clouds no longer drown out the monsters inside them.

### Added
- Thumbstick movement (Interface > Mobile): a swipe moves you one step in any
  of 8 directions. A d-pad appears where your finger lands and lights up the
  direction; change direction until you lift, slide back to the centre to
  cancel. With the option off, swipes no longer move your character.
- Settings to hide the Fight button, the Explore button and the quick-use bar.
  Hiding Fight or Explore gives the quick-use bar the extra room.
- Buy several shop items at once: tap Buy on one item, then on another without
  answering, and the game asks again with the new total. Marked items get an
  Unmark button.
- The stats card shows your Doom level, each carried weapon's damage and your
  attack delay.

### Changed
- Going to a shop from the shopping list walks you into the shop, not just onto
  its square.
- A faded altar that could belong to several gods shows a button for each god
  (tap to read about them), plus Pray and Cancel.

### Fixed
- Monsters inside a poison cloud or any other big cloud are readable again;
  the cloud's glow no longer washes them out.
- Berserk's red screen, embers and shaking stop when the rage ends, not after
  the cooldown.
- Reading a scroll of blinking shows the blink effect, even for a short jump.
- Taps work again: in 1.5.0, tapping a blink target cancelled the scroll,
  swipes didn't move you and tapping didn't answer --more--.

## v1.5.0 (2026-11-14)

A bigger update for phones. The lobby is new, macro buttons can show game
tiles, abilities can be pinned, and tapping anything on the character sheet
tells you what it does. Invisibility finally looks like invisibility.

### Added
- New lobby that fits phones and desktops. Each game is a card that shows
  whether you can Continue, start New, or whether the slot is full or in play.
- Game tiles on macro buttons: a tile picker with categories (actions, your
  spells and abilities, skills, weapons, armour, items, dungeon features,
  mutations and more), a search box and a button preview. Old emoji macros
  keep their emoji.
- Pin abilities: every ability in the ability menu (`a`) has a Pin button, like
  spells. Pins sit with your macros and belong to the character that made them.
- Tap any passive effect, status or mutation on the character sheet (`%`) to
  read what it does; mutations also show your level and what it gives.
- Invisibility: your character is faint and shimmers like heat haze instead of
  the old blinking square, and flickers when invisibility falters.

### Changed
- The ability menu has Use ability and Describe ability buttons instead of one
  cut-off toggle.
- Picking a blink target highlights the squares you can land on; a tap
  elsewhere buzzes and keeps the prompt open instead of wasting the scroll.

### Fixed
- Aim and confirm prompts get Confirm and Cancel buttons (before, a phone had
  no way to confirm, e.g. quaffing invisibility with monsters in view).
- The level-up stat picker stays on screen until you choose.
- Tapping yourself on a transporter uses it instead of trying to pick up.
- Android: ghosts work. The app never saved or loaded ghost files.
- The character sheet no longer drops mutations that wrap onto a second line.
- On phones, water and other living tiles no longer start to stutter a few
  minutes into a game.
- Android: no more stray error pop-ups when opening the character sheet,
  scrolling, or before your first tap.

## v1.4.0 (2026-11-12)

A smaller update. More god powers work by touch, Find works on phones again,
and big monsters look right next to walls in 2.5D.

### Added
- Big buttons for lettered choices in the message area: Gozag's Call Merchant
  and Potion Petition (with prices; unaffordable ones dimmed), Nemelex's Draw
  Three (with a button to read about the cards), ally orders, and choosing
  your ancestor's gender for Hepliaklqana.
- A typing dialog for text prompts (such as naming your ancestor) with
  Keyboard, Clear, Cancel and OK buttons.

### Changed
- Macros stay when you start a new character. Pinned spells still belong to
  the character that pinned them.

### Fixed
- Find (Tools menu) works again. It used to give up without searching, and
  sometimes typed your search as game commands.
- Two-tile monsters (Pandemonium lords, hell lords, the Lernaean hydra) no
  longer look broken next to walls in 2.5D, and move as one with Living tiles.
- In 2.5D, your character's head is no longer smeared up the wall behind you.

## v1.3.0 (2026-11-11)

Mostly about playing on a phone: shops, altars and the shopping list work by
touch, the most used menus are one tap away, and the quick-use bar no longer
uses things by accident.

### Added
- Shops by touch: each item gets a card with its price (in a different colour
  when you can't afford it); tap to buy, read about it or add it to your
  shopping list. Stand on a shop and tap your character to enter.
- Shopping list in the Tools menu; tap an entry to travel to that shop or read
  about the item.
- Altars by touch: stand on an altar and tap your character to kneel. The god's
  page has Overview, Powers and Wrath tabs and a Join button that shows any
  gold the god asks for.
- Items, Spells and Skills buttons in the top-right corner. The Spells menu has
  Known and Learn tabs; pin a spell for a one-tap cast button.
- Red arrows at the screen edge point to hostile monsters in sight but off
  screen or behind the HUD (can be turned off).
- Tap twice to use quick-use items: the first tap picks, the second uses. On by
  default.
- Setting to auto-pick up armour for empty slots, optionally including shields
  and body armour.
- Setting to lock the 2.5D camera rotation (zoom still works).
- Auto-explore speed slider.

### Changed
- Tap the HP/MP bars for your full stats, tap again for the character sheet.
- The Tools menu is shorter, better ordered and has the shopping list.
- Zoom and rotation are gesture-only (pinch and twist on a phone, middle mouse
  drag on a computer); their sliders are gone.
- New players start with the CRT filter off, the camera straight on and the
  turn counter showing your speed.
- On a computer, the phone layout only turns on when you choose it.
- The skills screen picks its column view with one button that cycles views.

### Fixed
- The quick-use bar can use the items at its far right: slide along the bar
  and lift on the item you want.
- Shop purchases and other yes/no questions get Yes and No buttons.
- A new character starts without the previous character's macros and pinned
  spells.
- With the CRT filter off, the screen no longer flickers or shows grain.
- Tall sprite parts (weapons, helmets, big monsters) no longer stretch up
  walls in 2.5D.
- The message log's close button is on the log, with smaller text on phones.
- Android: Save and Quit closes the app, and settings and macros are kept
  between launches.
- The phone layout never shows the desktop toolbar, and Tools and crawl's own
  menus can't be open at the same time.

## v1.2.2 (2026-11-10)

### Fixed
- The quick-use bar is cropped between the Fight and Explore buttons on phones.

### Changed
- The README leads with spell effects and the mobile layout.

## v1.2.1 (2026-11-06)

### Fixed
- Turning the CRT filter off keeps 2.5D and the effects, and the 2.5D view uses
  real perspective.

## v1.2.0 (2026-11-06)

### Added
- Empty equipment slots in the `%` sheet (mobile).
- Stairs finders on the map; tap yourself to take stairs.
- Touch layout for innate abilities (`A`) and a Tools button for them.

### Changed
- The quick-use bar sits at the very bottom and the message bubble bottom-left.
- The mobile Zoom buttons are gone.

### Fixed
- Tap the map to travel to a Find result.
- Uppercase-only confirms get proper Yes / No buttons.
- Effects follow mobile zoom and 2.5D rotation.

## v1.1.0 (2026-11-06)

### Added
- Orb menu (mobile): long-press your character for a ring of orbs. Spells,
  Evoke and Abilities fan out your spells, evocable items and abilities (slide
  or tap, lift to use); the other orbs are your own actions. Long-press an orb
  in the ring to replace it; the + orb adds, moves and removes them.
- `webtiles-spells.patch`: the `player` message carries `spells`, `talents`
  (every ability) and `evokables` for the orb menu.
- Touch-first layouts for crawl's menus (skills, spells, character selection,
  the `%` sheet, number keypad) and mobile macros.
- Loading screen with the title art and a progress bar.
- Unexplored edge (`fogedge.js`): soft, blurred dark tendrils curl and sway
  along the border between explored ground and never-seen black.
- `api.hold`: modules can claim a mobile long-press before the stock describe.

### Changed
- HP/MP bars look like Afterglow's terminal bars: 10 glowing block cells with
  damage trails, poison and drained-max cells, and a low-HP flicker.
- Stats & HP always sit top-left and the quick-use bar always bottom centre
  with its names; the orb menu is always on. The four settings are gone.
- The Interface and Mobile settings are one "Interface" tab.

## v1.0.0 (2026-11-05)

### Added
- Windows standalone: one self-contained `super-dungeon-crawl.exe` (C# launcher
  with WebView2, Cygwin crawl and crawlhost). See `scripts/build-windows.ps1`
  and the README.
- Uskayaw Grand Finale spotlight is made of light-map emitters, through the new
  `api.light_extra` hook.
- Ranged firing feel (`rangedfx.js`): bow draw and release, crossbow thunk,
  hand-cannon recoil, sling whirl and throw lunges on your character, tinted by
  brand. The sprite moves through alive.js's new `player_kick` event.
- GitHub Actions release builds (`release.yml`): Windows exe, Android APK and
  Linux server packages (x86-64, arm64) from one pinned crawl commit.
- `fxkit.on_merge`, `fxkit.spawn`, `fxkit.nearest_monster`, `fxkit.brand_of`,
  `api.warn` and `api.reduced_motion`: shared helpers for the effect modules.

### Security
- The Android app's and Windows exe's loopback servers require a per-launch
  token in the page URL and a loopback `Host`/`Origin` on the WebSocket, so
  other apps and web pages can't drive the game; WebSocket messages and header
  lines are size-capped.
- The server package listens on loopback by default and no longer overwrites
  `config.yml` on update.
- Pinned checksums for the build downloads (Android tools, Gradle, ncurses,
  Cygwin installer + signature) and commit-pinned GitHub Actions.

### Changed
- One message-log observer (fxkit) and one `map_knowledge.merge` wrapper for
  all effect modules, instead of one per module.
- All builds share `apply_patches.sh` (a patch that no longer applies now stops
  every build alike) and the standalone builds share `stage_client.sh`.
- The Android app is local-only (no server mode); its version code grows with
  every CI build.
- `setup.sh` no longer installs SDL, FreeType or fonts (local-tiles only).
- Effects follow the 2.5D view: `api.depth_map` maps map positions through the
  view's rotation, keystone and zoom, and `fxkit.anchor_of` uses it. Summons,
  coins and marks now stay on their tiles.
- Berserk covers the whole screen, remembered map and unexplored dark included,
  and is gentler: less contrast, a lighter vignette, less chromatic smear. The
  game's own line-of-sight-only red flash is suppressed.
- Uskayaw Stomp is a short screen shake instead of floor pulses.
- Damage numbers mode no longer shows onomatopoeia when the damage is unknown.

### Removed
- Statue form, Tremorstone and Condenser Vane effects.
- Uskayaw Line Pass effect.
- The settings fallback to the pre-rename `dcss-crt-settings` storage key, and
  the empty `beamfx.css`.

## 2026-11 effects update (ba8fd8e)

- Gozag coins: instant on kill, shorter, glimmering, follow the tile, and work
  for Orb of Destruction kills.
- Silence is a soft round purple light-map aura (like the Shining One halo).
- Ozo's Armour is an icy glow with frost twinkles on the player tile.
- Summon effects follow the summoned creature.
- Branded weapons: an element effect on the target, and damage numbers in the
  element's colour with a gold underline.
- Damage numbers land on the right monster among similar ones; axe cleave
  shows every hit.
- Scroll overlays only fire when a scroll is read. Call Merchant and Bribe
  Branch triggers fixed.
- Removed beam streaks (only the Orb of Destruction trail stays), fire storm
  scorch decals, Gell's gravitambourine and phial of floods overlays.

## 2026-10 effects pack (1d4d497)

- New modules: status auras (haste, slow, invisibility, Ozo, Death's Door,
  Sublimation of Blood), summon circles and necromancy wisps, terrain effects
  (passwall, apportation, digging), wand marks, scroll, potion and rune
  effects, HP/MP bar pulses, and effects for 20+ gods.
- Shared `fxkit` and the `api.grade` screen-grade channel.

## Earlier

- Renamed to Super Dungeon Crawl (543c3b7).
- Android app with offline on-device crawl and save import/export (02e2160).
- Mobile touch layout (c3f7bb1).
