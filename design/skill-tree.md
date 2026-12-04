# Dungey 0.2.0 skill tree (draft for review)

Format per node: NAME, the effect, then the quip (italics here; in game the pixel font has no
italics, so the quip is drawn slanted in a muted colour). ASCII only: the pixel font has no em dash
or curly quotes. Costs are first guesses; phase 7 tunes them with the sim.

Start of every save: a 20 s run, one floor, chasers only, the Bolt, four cards (Heavy Rounds, Quick
Hands, Vitality, Fleet Foot). Death and the timer both keep every ember earned.

The Sanctum draws the tree as a web: SKILL TREE in the centre, a spoke to each branch. Every node
that lists no needs below needs SKILL TREE. Lines starting "Detail:" are design notes, not game text.

---

## ROOT

**SKILL TREE** (5)
Opens every branch.
*Every legend starts somewhere. Yours starts with five embers.*

---

## TIME

**HOURGLASS** (9 ranks: 10 / 25 / 50 / 90 / 150 / 250 / 400 / 650 / 1000)
Longer runs, up to 10:00.
1. *Ten more seconds. Use them to reflect on your choices.*
2. *You can now die at a more leisurely pace.*
3. *A full minute. Some heroes never get one.*
4. *Long enough to make a plan. Not long enough to follow it.*
5. *Two minutes. Enough time to learn what the boss is for.*
6. *Three minutes in a dungeon is roughly a lifetime. Several, statistically.*
7. *Five minutes. Bring a snack.*
8. *Seven and a half minutes. The dungeon is starting to take this personally.*
9. *Ten minutes. The full shift. The monsters have unionised and they want overtime pay.*
Detail: 20 s > 30 s > 45 s > 1:00 > 1:30 > 2:00 > 3:00 > 5:00 > 7:30 > 10:00.

**OVERTIME** (1500, needs Hourglass IX)
Runs go on past 0:00. Harder every second, x2 embers.
*You have refused to leave the party. The party has been informed.*
Detail: the run no longer ends at 0:00; difficulty climbs without limit; only death ends it.

---

## HORDE

**SHOOTERS** (20)
Adds shooters. Worth more embers.
*They have ranged attacks now. You may wish to stop standing still. Just a thought.*

**SWARMERS** (40, needs Shooters)
Adds swarmers: small, fast, in packs.
*Individually harmless. Collectively, a very bad afternoon.*

**TANKS** (120, needs Swarmers)
Adds tanks: slow, armoured, worth a lot.
*It will not dodge. It will not hurry. It will simply arrive.*

**SUMMONERS** (300, needs Tanks)
Adds summoners. They raise minions.
*Middle management, but with necromancy.*

**SPAWN RATE** (3 ranks: 30 / 100 / 300)
+25% spawn rate and enemy cap per rank.
*More monsters means more embers. It also means more monsters. Read that twice.*

---

## DEPTHS

**MAP** (15)
The corner map, and the full map on Tab.
*Turns out the dungeon had a layout all along.*
Detail: without it there is no map at all (owner, 0.2.0).

**BOSS LAIR** (60, needs Hourglass III)
A boss sleeps on every floor. Kill it for a pick and embers.
*Congratulations on poking the bear. The bear has a sword.*
Detail: it wakes when you enter its lair (no 2:00 spawn).

**TROPHIES** (150, needs Boss Lair)
Bosses drop a big XP orb. Boss embers x2.
*Mount the head above the fireplace. You do not have a fireplace. Mount it anyway.*

**STAIRS** (200, needs Boss Lair)
Stairs open when the boss dies.
*Congratulations. You have found the exit. It goes further in.*

**FLOOR 2** (300, needs Stairs)
Stairs go down to floor 2: the Sunken Halls.
*Mind the step. It is wet. Everything down here is wet.*

**FLOOR 3** (600, needs Floor 2)
Stairs go down to floor 3: the Crypt.
*The decor has gone goth. Do not comment on it. It is sensitive.*

**FLOOR 4** (900, needs Floor 3)
Stairs go down to floor 4: the Fungal Caverns.
*Population: fewer every time you visit.*

**FLOOR 5** (1300, needs Floor 4)
Stairs go down to floor 5: the Ember Forge.
*You are now deeper than anyone who wrote a guidebook. Write one. Make it short.*

**FLOOR 6** (1800, needs Floor 5)
Stairs go down to floor 6: the Abyss.
*You looked into it. It is still making up its mind about you.*

**FLOOR 7** (2400, needs Floor 6)
Stairs go down to floor 7: Hell.
*The heating bill down here is somebody else's problem.*

**ENDLESS DEPTHS** (3200, needs Floor 7 and Hourglass IX)
No bottom floor. Hell goes on, each floor harder.
*There is no bottom. Gravity sends its regards.*
Detail: the stairs never stop.

---

## ARSENAL: WEAPONS AND CARDS

**SCATTER** (40)
Scatter in level-up picks: short spread shot.
*For when aiming feels like a commitment.*

**LANCE** (80, needs Scatter)
Lance in level-up picks: slow piercing bolt.
*Line them up. They will cooperate. They always do.*

**ORBIT** (150, needs Lance)
Orbiting Blades in level-up picks.
*Hug a monster. Just once. See what happens.*

**MARKSMAN CARDS** (60)
Cards: Twin Shot, Piercing, Swift Bolts, Big Shot, Keen Eye.
*Chapter one: point the dangerous end at them.*

**GUARDIAN CARDS** (60)
Cards: Second Wind, Ward, Barrier, Siphon.
*Surviving is a skill. Here are several.*

**TACTICIAN CARDS** (100, needs Marksman or Guardian)
Cards: Stagger, Scholar, Whirlwind.
*Nerd. Effective nerd, though.*

---

## ARSENAL: ABILITIES
Passive abilities trigger by themselves. Active abilities fire on Space or left click.
All of them appear as level-up cards once unlocked.

**AWAKENING** (120)
Abilities in level-up picks. Unlocks Nova: a burst every 6 s.
*You now have a "power". Please do not let it go to your head. It will anyway.*
Detail: Nova is passive.

**FROST AURA** (150, needs Awakening, passive)
Nearby enemies are 30% slower.
*Chill out. No, really. Everything near you has to.*

**CHAIN SPARK** (250, needs Awakening, passive)
Every 4th hit arcs to 2 enemies.
*Sharing is caring. Electrocution is also caring, in a way.*

**BORROWED TIME** (400, needs Awakening and Hourglass III, passive)
Tank, summoner and boss kills add time.
*Time is a loan. You are paying it back with interest, and the interest is murder.*

**ACTIVE SLOT** (150, needs Awakening)
Active ability on Space or left click. Unlocks Dash (3 s).
*Running away is a valid strategy. Nobody saw. Probably.*
Detail: Dash is a quick invulnerable dash, 3 s cooldown.

**BOMB** (200, needs Active Slot, active)
Throw a bomb at the cursor. Area damage, 8 s cooldown.
*Throw it at them, not near you. This advice has a 60% success rate.*

**WARD PULSE** (300, needs Active Slot, active)
Knock enemies back, clear their bolts. 12 s cooldown.
*Personal space, but louder.*

**TIME STOP** (600, needs Ward Pulse, active)
Freeze enemies for 2 s. The timer keeps going. 25 s cooldown.
*Everyone freeze! Except the clock. The clock is not a team player.*

**SECOND SLOT** (800, needs Active Slot)
Second active ability, on right click.
*Why have one panic button when you can have two?*

---

## BODY
Applied once at the start of a run. Stats never change with depth or time.

**TOUGHNESS** (3 ranks: 30 / 80 / 200)
+1 max HP per rank.
*You are now slightly harder to kill. Slightly.*

**WHETSTONE** (5 ranks: 20 / 50 / 100 / 200 / 400)
+8% damage per rank.
*Sharper bolts. Same aim. Work on the aim.*

**LIGHT STEP** (3 ranks: 40 / 100 / 250)
+4% move speed per rank.
*Nobody is impressed by speed until something is chasing them.*

**LORE** (3 ranks: 40 / 100 / 250)
+10% XP per rank.
*Learning from your mistakes is good. Learning from theirs is better.*

**MAGNET** (2 ranks: 30 / 80)
XP orbs drift to you. Rank 2: from further away.
Detail: without it you collect XP only by touching it (owner, 0.2.0). Pull radius 140 px, then 210 px.
*Wisdom comes to those who wait. Now it comes a bit faster.*

**HEAD START** (2 ranks: 300 / 800)
Start at level 2, then 3.
*Skipping the tutorial. Bold.*

**KINDLING** (3 ranks: 50 / 200 / 600)
+10% embers per rank.
*Greed is a sin. Luckily, nobody down here is keeping score. Except you. Constantly.*

---

## PLUNDER

**BREAKABLES** (50)
Shots break wooden clutter. Drops a little XP.
*The previous tenants left their furniture. They will not be needing it.*
Detail: wooden clutter is barrels, bookcases, tables, wardrobes, racks, urns, cauldrons, mushrooms.

**EMBER CACHES** (120, needs Breakables)
Broken clutter can drop embers.
*Every barrel is a lottery ticket. Most of them lose. Smash them anyway.*

**STONE BREAKER** (250, needs Breakables)
Stone clutter breaks too. Takes more hits.
*The statue had it coming. Look at its smug little face.*
Detail: stone clutter is statues, braziers, altars, tombs, rubble, bones.

**RELIC FINDS** (300, needs Ember Caches and Awakening)
Clutter can drop a relic: a heal or a free pick.
*You found a relic in a bookcase. The librarian's ghost would like a word.*
Detail: rare. The free pick may include abilities.
