# Dungey: PixelLab prompts for every asset

A checklist of every image the game draws, with a prompt for each, sized for drawing at 1x
(the size you see on screen; no 2x scaling). Work top to bottom: the style anchor first, then the
shared assets, then one floor at a time.

Setting names below are what PixelLab offers in its image tools as far as known when this was
written; if your version names them differently, use the nearest equivalent.

---

## 0. How to keep everything consistent

1. **Make the style anchor first** (section 1, the player). Once you like it, use it as the
   **style reference image** for every other generation.
2. **Lock the palette per floor.** Each floor section lists its colours. Make a small swatch PNG of
   them and use it as PixelLab's colour palette / forced colours input, so every asset of a floor
   shares one palette.
3. **Same settings everywhere** unless a section says otherwise:
   - View: **low top-down (3/4 view)**, the camera above and in front.
   - Characters face **east (right)**. The game mirrors them for facing left, so never draw a west version.
   - Outline: **single-colour black outline** (near-black `#140f1c`).
   - Shading: **medium or detailed**, one light source from the **top left**.
   - Detail: **high**.
   - Background: **transparent / no background**.
   - Leave the bottom row and 1 px around the edge free for the outline. The game adds a soft ground shadow under creatures, so don't draw one.
4. **Paste this style line at the end of every prompt:**

   > `16-bit dark fantasy pixel art, crisp hand-placed pixels, clean black outline, top-left lighting, no anti-aliased blur, no dithering noise, readable silhouette at small size, transparent background`

5. **Animations:** generate the base pose, then use PixelLab's animate-from-text on that image.
   Ask for exactly the frame count listed. Frames are played in order and loop.
6. **Name the files** as listed (`floor/kind_variant_frame.png`). That makes the import step
   simple (section 10).

---

## 1. Style anchor: the player (shown on every floor)

| File | Size | Frames |
|---|---|---|
| `shared/player_walk_0..3.png` | 28x32 (32x32 canvas, figure 28 wide) | 4, walk loop |
| `shared/player_idle_0..1.png` | 28x32 | 2, idle (frame 1 blinks) |

**Prompt:** `young human adventurer hero, chibi proportions with a large head, messy brown hair, big friendly eyes, green tunic with lighter green highlights, brown leather belt with a small gold buckle, brown trousers, dark brown boots, empty hands, standing facing right`

- **Walk animation:** `walk cycle, 4 frames, legs alternate, slight up-and-down bob`
- **Idle animation:** `idle breathing, 2 frames, second frame blinks`
- **Colours:** tunic `#2c824c #5cb456 #b0e07a`, hair `#3a1c18 #6e3622 #a85a30`, skin `#9a5848 #d89474 #ffd0a4`, trousers `#3a2224 #6c4032 #a26a44`, buckle `#f4c542`.

---

## 2. Shared assets (all floors)

### Player shots and weapons (glow, no black outline: use the shot's own darkest shade as its edge)
| File | Size | Frames | Prompt |
|---|---|---|---|
| `shared/bolt_0..1.png` | 12x12 | 2 | `small glowing magic bolt, white-hot core, soft blue-white glow, flickering` |
| `shared/pellet_0..1.png` | 8x8 | 2 | `tiny glowing scatter pellet, warm white core, orange rim` |
| `shared/lance_0..1.png` | 20x10 | 2 | `horizontal piercing energy lance pointing right, bright white tip, cyan tail` |
| `shared/blade_0.png` | 14x14 | 1 (the game rotates it) | `small curved spectral orbiting crescent blade, silver-cyan glow` |

### Enemy shot, pickups, markers
| File | Size | Frames | Prompt |
|---|---|---|---|
| `shared/ebolt_0..1.png` | 12x12 | 2 | `hostile enemy orb projectile with black outline and a white-hot core, pulsing` (recolour per floor if you like: Keep red-orange, Hell sulphur yellow) |
| `shared/gem_small_0..3.png` | 10x12 | 4 | `small faceted experience crystal, teal-green, a glint sliding across it` |
| `shared/gem_big_0..3.png` | 14x16 | 4 | `large faceted experience crystal, bright teal-green, glint sliding across` |
| `shared/arrow_0.png` | 18x14 | 1 | `chunky golden arrow pointing right with a black outline, for an on-screen waypoint` |
| `shared/stairs_locked.png` | 32x32 | 1 | `top-down stone stairwell going down into darkness, sealed by a rune-carved iron grate` |
| `shared/stairs_open_0..3.png` | 32x32 | 4 | `top-down stone stairwell going down, open, warm golden light pulsing up from below` |

### Effects
| File | Size | Frames | Prompt |
|---|---|---|---|
| `shared/spark_0..3.png` | 16x16 | 4 | `hit spark burst, white and yellow star flash expanding and fading` |
| `shared/puff_0..5.png` | 20x16 | 6 | `enemy death puff, grey-white smoke cloud expanding then dissolving` |
| `shared/tg_hatch.png` | 16x16 seamless | 1 | `seamless diagonal red warning hatch pattern, semi-transparent stripes` |
| `shared/tg_chevron.png` | 16x16 | 1 | `red warning chevron arrow pointing right` |
| `shared/tg_dot.png` | 8x8 | 1 | `small red warning dot` |
| `shared/tg_rune_0..1.png` | 12x12 | 2 | `glowing red summoning rune circle, pulsing` |

### Cursor and UI
| File | Size | Prompt |
|---|---|---|
| `shared/cursor.png` | 26x26 | `aiming reticle crosshair, thin white ring with four ticks and a black outline, readable on dark and light floors` |
| `shared/panel.png` | 24x24 (9-slice: 8 px corners) | `dark stone UI panel frame, bevelled border with small gold corner studs, dark fill` |
| `shared/socket.png` | 24x24 | `square inventory slot, sunken dark stone socket with a thin gold rim` |

### HUD and card icons (16x16 each, also used at 32x32 by scaling 2x; strong silhouette, black outline)
| File | Prompt |
|---|---|
| `icons/heart.png` | `red heart, health` |
| `icons/heart_empty.png` | `empty heart outline, dark interior` |
| `icons/clock.png` | `small brass pocket clock` |
| `icons/skull.png` | `small white skull` |
| `icons/coin.png` | `gold coin` |
| `icons/ember.png` | `glowing orange ember flame` |
| `icons/stairs.png` | `stairs going down` |
| `icons/w_bolt.png` | `magic bolt weapon, white-blue orb` |
| `icons/w_scatter.png` | `three small pellets fanning out` |
| `icons/w_lance.png` | `piercing beam lance` |
| `icons/w_orbit.png` | `crescent blade circling a dot` |
| `icons/u_power.png` | `clenched fist with a spark (damage up)` |
| `icons/u_haste.png` | `lightning bolt (attack speed)` |
| `icons/u_multishot.png` | `three arrows side by side` |
| `icons/u_pierce.png` | `arrow passing through a ring` |
| `icons/u_velocity.png` | `streaking projectile with speed lines` |
| `icons/u_heavy.png` | `heavy iron cannonball` |
| `icons/u_crit.png` | `red target with a star (critical hit)` |
| `icons/u_stagger.png` | `cracked shield with a shock mark (knockback)` |
| `icons/u_scholar.png` | `open book with a glowing page (more experience)` |
| `icons/u_whirl.png` | `swirling vortex` |
| `icons/u_vigor.png` | `heart with a plus sign (max health)` |
| `icons/u_fleet.png` | `winged boot (move speed)` |
| `icons/u_regen.png` | `green leaf with a heart (regeneration)` |
| `icons/u_ward.png` | `round blue magic ward circle` |
| `icons/u_barrier.png` | `kite shield` |
| `icons/u_siphon.png` | `red droplet flowing into a heart (life steal)` |

---

## 3. What every floor needs (the template)

Repeat this for each of the 7 floors in sections 4 to 9 (Keep, Sunken Halls, Crypt, Fungal Caverns,
Ember Forge, The Abyss, Hell; floor 8 and deeper reuse Hell).

| Group | Files | Size | Count |
|---|---|---|---|
| Floor tiles | `<floor>/floor_0..15.png` | 32x32, **seamless/tileable** | 16 variants that tile with each other (or one 128x128 seamless texture, cut into 16) |
| Floor decals | `<floor>/decal_<name>.png` | 32x32, transparent overlay | about 12 (listed per floor) |
| Wall shadow | none, the game draws it | | |
| Wall face (the front of a wall, seen from the south) | `<floor>/wallface_0..4.png` | 32x32, **tiles horizontally** | 5: 2 plain, 1 growth/decay, 1 light source, 1 special |
| Wall face end caps | `<floor>/wallface_cap_left.png`, `_right.png` | 32x32 overlay | 2 (an outlined edge where the wall ends) |
| Wall top (the dark top of a wall seen from above) | `<floor>/walltop_fill.png` | 32x32 **seamless** | 1 |
| Wall top edges | `<floor>/walltop_edge_n/e/w.png`, `walltop_corner_ne/nw.png`, `walltop_inner_ne/nw.png` | 32x32 overlays | 7 (black outline plus a lit rim where the wall meets floor) |
| Props (room clutter) | `<floor>/prop_<kind>_<variant>_<frame>.png` | 32x40 (one tile wide, a little taller) | each kind x 4 variants; animated kinds x 4 frames |
| Enemies | `<floor>/<type>_walk_0..3.png`, `<type>_tell_0..1.png` | per type below | 5 types |

**Enemy sizes (same on every floor; hitboxes never change):**

| Type | Sprite box | Walk | Tell (wind-up before attacking) |
|---|---|---|---|
| chaser | 28x32 | 4 frames, run cycle | none |
| shooter | 24x30 | 4 frames, hover bob | 2 frames: its eye or core flares bright white |
| swarmer | 20x20 | 4 frames, fast wing flap | none |
| tank | 36x34 | 4 frames, heavy stomp | 2 frames: head drops forward to charge |
| summoner | 28x36 | 4 frames, slow sway | 2 frames: staff raised, glowing burst at the top |

Rules that keep the game readable:
- **Shape:** each type keeps the same size and rough shape on every floor, so the player learns it once. The chaser is small and quick, the tank is big and wide, and the shooter floats with its eye or core as the focus.
- **Colours:** the five enemies on a floor must not share a main colour (use the colours given).
- **Props:** a prop's base fills the bottom 32x32. It may rise 8 px above that into the tile behind.
- **Animated props:** fire, liquid, plants and hanging things loop over 4 frames. Each prop should have 4 visibly different variants (a different shape, contents or damage), not just a recolour.

**Template prompts** (fill in the bracketed parts from each floor section):
- Floor: `seamless tileable top-down dungeon floor, [floor description], 32x32 tile, subtle variation, no strong features that repeat obviously`
- Decal: `small top-down floor decal overlay, [decal], transparent background, sits on a [floor colour] floor`
- Wall face: `front-facing dungeon wall segment seen from the south, [wall description], lit coping along the top edge, dark plinth at the bottom, tiles seamlessly left and right, 32x32`
- Wall top: `seamless top-down view of the top of a thick dungeon wall, very dark [wall top description], faint masonry joints, 32x32`
- Wall top edge: `top-down wall top edge overlay, black outline along the [north / east / west] side with a 2-3 px lit [rim colour] rim inside it, rest transparent, 32x32`
- Prop: `top-down 3/4 view dungeon prop, [prop description], fits one tile with the base at the bottom, transparent background, 32x40`
- Enemy: `[creature description], facing right, low top-down 3/4 view game sprite, [colours], fits a [size] box`

---

## 4. Floor 1: The Keep

**Mood:** old castle keep; cool blue-grey stone floor, warm brown brick walls, torchlight.
**Palette:**
- floor `#272d3e #363e52 #3c4559 #465068 #5a6682`
- walls `#2e1e26 #6e4a3e #9c704c #c49464 #e6c08a`
- wall top `#16121a #1e1a24 #2a2430`, rim `#5e4232 #a8784e #dcac72`

**Tiles**
- **Floor:** `irregular blue-grey flagstones (crazy paving), thin dark mortar seams, lit top-left stone edges, a few chips and hairline cracks`
- **Decals:** moss patch, second moss patch, grass tuft, pebbles, small blood splat, blood drip, scattered bones, small skull, crack, chalk cross mark, second crack, second pebbles.
- **Wall face:** `three courses of small warm brown bricks with dark mortar`
  - variants: plain A, plain B, ivy and moss creeping up, a lit wall torch in an iron sconce, a hanging red heraldic banner with a gold trim
- **Wall top:** `very dark plum-grey stone cap`, rim warm brown-gold

**Props** (11 kinds)
- `barrel`: wooden barrel with iron hoops; variants upright, lidded, cracked, stacked
- `books`: stacked old books and scrolls
- `table`: small wooden table with a candle or a jug
- `wardrobe`: tall wooden wardrobe or cupboard
- `weaponrack`: wooden rack with swords and spears
- `brazier`: iron brazier with burning coals, **animated fire**
- `cauldron`: black iron cauldron with green bubbling brew, **animated liquid**
- `mushrooms`: cluster of small brown mushrooms, **animated sway**
- `fern`: leafy dungeon fern in a crack, **animated sway**
- `banner`: torn hanging cloth on a pole, **animated sway**
- `rubble`: pile of broken masonry

**Enemies** (the originals)
- **chaser:** `small red horned imp, big head, angry slanted brows, glowing eyes, wide toothy grin, little claws, hooves, a thin tail`. Red `#a62834 #de4e38 #ff985a`, horns `#bea482 #f2e4c0`.
- **shooter:** `floating round orange gazer with one huge eye, teal iris, fanged mouth below, short pink tentacles dangling`. Orange `#c66224 #f09a32 #ffd478`, tentacles `#8a3058 #d26c7c`. Tell: the eye flares white.
- **swarmer:** `small yellow and black striped wasp, glassy pale blue wings, stinger`, side view facing right. Yellow `#d2aa18 #f6dc40 #fff7a8`, wings `#88b8dc #d8f0ff`.
- **tank:** `hulking red-skinned brute in a horned iron helm with one glowing eye slit, steel pauldrons and gauntlets, belt with a gold buckle`. Red `#823030 #b0503c #da8a60`, steel `#555c74 #9aa4bc`. Tell: lowers the horned head to charge.
- **summoner:** `hooded purple-robed cultist with a shadowed face and two glowing eyes, gold clasp, holding a bone staff topped with green witchfire`. Purple `#6034a6 #8e58dc #c49aff`, fire `#2e9a6a #9cf0b0`. Tell: staff raised, green fire bursts.

---

## 5. Floor 2: Sunken Halls

**Mood:** flooded ancient halls; teal and green, wet stone, puddles, algae.
**Palette:**
- floor `#0a2420 #18443a #1f5046 #30685a #8ad0b8`
- walls `#0c1a1a #24403a #3c6254 #58846c #82aa8a`
- wall top `#07110f #0d1916 #152420`, rim `#1e3a34 #3e6c5a #70a68e`

**Tiles**
- **Floor:** `worn square teal-green stone tiles with grout lines, a few larger slabs, wet sheen, damp dark patches`
- **Decals:** puddle, second puddle, algae patch, second algae patch, water drip, drips, barnacle, barnacle cluster, small shell, seaweed strand, wet footprint smear, crack.
- **Wall face:** `four courses of small green-stained bricks, algae streaks running down from the joints, a slimy band at the old waterline`
  - variants: plain A, plain B, thick hanging algae, a glowing sea-glass lantern, a rusted drain grate leaking water
- **Wall top:** `very dark wet green-black stone`, rim teal

**Props** (10 kinds)
- `crate`: waterlogged wooden crate
- `pier`: broken wooden pier posts
- `well`: old stone well with dark water, **animated ripple**
- `kelp`: tall kelp fronds, **animated sway**
- `statue`: drowned sea-god statue covered in barnacles
- `pillar`: broken mossy pillar
- `chains`: rusted chains hanging from above, **animated swing**
- `clams`: giant clam shells, some open with a pearl
- `coral`: pink and orange coral growth, **animated sway**
- `lantern`: sea-glass lantern on a post, **animated glow**

**Enemies** (signed off by the owner)
- **chaser:** `angry pink fish-man, swept back spined fin on its head, bulging fish eyes under slanted scowling brows, open mouth full of needle fangs, gill slits, pale belly, webbed claws and webbed feet`. Pink `#c03d8b #dc6f97 #f79ea9`, belly and fins `#cfadab #fcf5f3`.
- **shooter:** `floating red jellyfish with one eye inside its glassy bell, glowing spots round the rim, ribbon arms and long purple stinging threads`. Red `#d2182e #fe2e24 #ff9178`, threads `#91298b #da64b1`. Tell: the eye and rim flare white.
- **swarmer:** `fanged orange piranha swimming through the air, dark orange back, pale belly, big underbite of teeth, pale blue forked tail fin`, side view facing right. Orange `#d87934 #edae71 #fceddc`, fins `#aedee1 #f1fefe`.
- **tank:** `great crab, glossy domed mauve-pink shell, eyes on stalks, two heavy claws held high, spindly grey-blue legs`. Shell `#903f5d #b95568 #da888a`, legs `#657783 #b6c4cb`. Tell: crouches low and lowers its claws to charge.
- **summoner:** `drowned priest in blue hooded robes hung with green seaweed, shadowed face with glowing sea-green eyes and a weed beard, holding a gold trident with a glowing pearl`. Blue `#4772bd #87a5e0 #d9e5fd`, weed `#55b33e #e4f6d2`. Tell: trident raised, the pearl blazes.

---

## 6. Floor 3: Crypt

**Mood:** gothic crypt; dark purple-black ashlar, cobwebs, old blood, candlelight.
**Palette:**
- floor `#0c0a12 #1f1b2c #28223a #2f2a42 #3b3452`
- walls `#0a0810 #2a2642 #443e60 #5e5882 #857ea6`
- wall top `#07060b #0e0c14 #16131e`, rim `#2a2640 #4e486a #787198`

**Tiles**
- **Floor:** `large dark purple-grey chamfered flagstones, worn, cold, subtle cracks`
- **Decals:** cobweb corner, blood pool, blood drip, scattered bones, skull, cracked slab, candle wax puddle, chalk ritual circle fragment, rat bones, dust, crack, second blood splat.
- **Wall face:** `two courses of large chamfered purple-grey ashlar blocks`
  - variants: plain A, plain B, cobwebs and decay, an iron candle sconce with a lit candle, a burial niche with a skull
- **Wall top:** `very dark purple-black stone`, rim cold violet

**Props** (10 kinds)
- `coffin`: wooden coffin, some cracked open
- `books`: rotting tomes
- `tomb`: stone sarcophagus
- `statue`: weeping angel statue
- `altar`: stone altar with candles, **animated candle flames**
- `brazier`: iron brazier, **animated fire**
- `cage`: hanging iron gibbet cage, **animated swing**
- `ooze`: pool of green grave ooze, **animated bubbling**
- `thorns`: dead black thorn bush
- `bones`: pile of bones and skulls

**Enemies** (signed off by the owner)
- **chaser:** `gaunt crimson ghoul, pointed ears, scowling brows over red pinpoint eyes in deep sockets, jagged fanged snarl, narrow jaw, bare ribs, long thin arms dragging bone claws, digitigrade legs`. Crimson `#8c1e48 #c0345e #ee7092`, claws `#8a8480 #d4ccc0`.
- **shooter:** `floating cracked tan skull, red sparks burning deep in its eye sockets, wisp of purple smoke trailing below`. Bone `#9a5a30 #c88a48 #eec27e`, wisp `#542642 #8c4e70`. Tell: flames blaze up out of both sockets.
- **swarmer:** `olive plague bat, pricked ears, red eyes, fangs, grey-violet wings stretched on finger bones`. Body `#7c782a #aca644 #dcd884`, wings `#6a6480 #b0a8c0`.
- **tank:** `death knight, great helm with a burning red eye slit, grey plated pauldrons, crimson tabard with a bone-white sword sigil, gauntlets`. Tabard `#682234 #9a3a42 #c46a62`, plate `#4c4e68 #9094ae`. Tell: sinks its helm into its shoulders to charge.
- **summoner:** `necromancer, skull face with red eyes under a peaked purple hood, robes in rags, holding a skull-topped staff burning with teal witchfire`. Purple `#4e2e8a #7a50c0 #b290f0`, fire `#2aa894 #b0fff0`. Tell: staff raised, teal fire bursts.

---

## 7. Floor 4: Fungal Caverns

**Mood:** dark cave, glowing cyan and magenta fungi on near-black rock.
**Palette:**
- floor `#020203 #06070a #0a0c10 #141a22`, glow `#1e5058`
- walls `#07060c #211c2e #3a3350 #544a6e #766a94`
- wall top `#2a2636 #2d2939 #3e3650`, rim `#4a4064 #6c5e92 #a090cc`

**Tiles**
- **Floor:** `near-black uneven cave rock floor, faint cyan glowing specks of spores`
- **Decals:** glowing mushroom cap, cluster of caps, glowing spores, second spores, roots, second roots, cyan glow puddle, magenta glow puddle, pebbles, crack, moss, bone.
- **Wall face:** `raw cave rock, rounded boulders with dark crevices between them`
  - variants: plain A, plain B, glowing fungus shelf, a cluster of glowing crystals, hanging glowing moss
- **Wall top:** `dark violet-grey rock`, rim pale violet

**Props** (10 kinds)
- `caps`: giant glowing mushroom caps, **animated pulse**
- `puffball`: puffball releasing spores, **animated puff**
- `geode`: split geode with crystals
- `minecart`: abandoned wooden minecart
- `roots`: twisted roots
- `pool`: glowing cyan pool, **animated ripple**
- `stalagmite`: rock stalagmite
- `log`: rotting log with fungus
- `hangmoss`: hanging glowing moss, **animated sway**
- `boneheap`: bones overgrown with fungus

**Enemies** (redrawn, awaiting the owner's sign-off)
- **chaser:** `angry sporeling: domed hot-magenta mushroom cap with pale spots over a scowling pale stalk face with red eyes, stubby arms and legs`. Cap `#f004b4 #f35dc1 #ffd5f0`, stalk `#bab1b1 #faf6f5`.
- **shooter:** `floating coral-red spore puffball with one big eye under an angry slanted lid, purple spots, trailing root threads`. Coral `#e73a34 #f29281 #ffece7`, spots `#8f288d #c46bbc`. Tell: the eye flares and spores burst out.
- **swarmer:** `glow moth, furry amber body, feathered feelers, red eyes, glowing pale pink wings with magenta eye spots`. Body `#cf861f #e0ae6b #fceedb`, wings pale pink glow.
- **tank:** `horned rhinoceros beetle, tall steel horn, red eyes, mandibles, a domed magenta shell dotted with small glowing spots, steel-blue legs`. Shell `#b31879 #dd4b8d #eda1b7`, horn and legs `#627c9d #ccd6e0`. Tell: lowers its horn to charge.
- **summoner:** `myconid shaman, broad blue mushroom cap with glowing green spots, pale stalk body with glowing green eyes, root feet, holding a staff topped with a glowing mushroom`. Cap `#2528e0 #8988eb #f0f0ff`, glow `#31f48e #f0fff6`. Tell: staff raised, glowing burst.

---

## 8. Floor 5: Ember Forge

**Mood:** volcanic forge; black basalt, glowing lava cracks, iron.
**Palette:**
- floor `#1a0f0a #36241c #4c2a18 #4e3428 #5e4234`, lava glow orange-red
- walls `#100806 #3c2620 #5c4036 #74524a #966c5e`
- wall top `#0a0707 #120c0c #1e1412`, rim `#4a2a1e #8a4a28 #d07a3a`

**Tiles**
- **Floor:** `dark red-brown columnar basalt hexagonal columns seen from above, a few joints glowing with thin lava`
- **Decals:** ember crack, glowing crack, soot smear, second soot smear, slag lump, cooled lava, scorch mark, iron filings, chain link, coal pieces, crack, ash.
- **Wall face:** `two courses of big basalt blocks between two riveted black iron bands, soot at the bottom`
  - variants: plain A, plain B, glowing lava seep through a crack, furnace mouth behind an iron grate with fire, hanging tongs and hammer
- **Wall top:** `near-black basalt`, rim glowing orange

**Props** (11 kinds)
- `anvil`: anvil throwing sparks, **animated sparks**
- `bellows`: leather and wood bellows
- `brazier`: **animated fire**
- `weaponrack`: rack of fresh-forged blades
- `quench`: wooden quench trough with steaming water, **animated steam**
- `crucible`: crucible of molten metal, **animated glow**
- `ingots`: stacked iron, gold and copper ingots
- `slag`: glowing slag heap, **animated pulse**
- `chains`: heavy hanging chains, **animated swing**
- `grindstone`: wooden grindstone wheel
- `orecrate`: wooden crate of ore

**Enemies** (first pass; redesign welcome)
- **chaser:** `pale pink-orange salamander lizard running upright, spined back, fanged jaw, pale belly, splayed clawed feet, curling tail`. Pink `#de565a #f3ad9b #fff0e3`, claws `#cdc593 #fbfbe2`.
- **shooter:** `floating magma orb, cracked dark crust over a molten golden core that is an eye, molten drips falling below`. Gold `#e5a51c #fee141 #fffd9e`, drips `#9f2d3e #e08c7e`. Tell: the core goes white-hot.
- **swarmer:** `spark-fly, dark head, glowing acid-yellow abdomen, quick glassy pale wings`. Yellow `#e1f40d #e4ff56 #f6ffd2`, wings `#9fb3e9 #f0f5ff`.
- **tank:** `iron golem, riveted black iron head with glowing eyes and a grated furnace mouth, hot pink-red metal body with a white-hot heart, huge iron fists`. Body `#b73867 #d36178 #f0a3a4`, iron `#5e5b82 #adadcc`. Tell: drops its head to charge.
- **summoner:** `forge cultist, violet hood over a black iron mask with burning eye slits, leather apron, iron rod crowned with pale fire`. Violet `#9330c0 #c469ea #eec3ff`, fire `#2ab29f #baf9dc`. Tell: rod raised, fire bursts.

---

## 9. Floor 6: The Abyss

**Mood:** broken pale stone hanging over a violet void; washed-out grey, bone.
**Palette:**
- floor `#2c2634 #5a5060 #645a68 #706676 #807688`, void glow violet
- walls `#0c0b14 #221f30 #302c44 #423d58 #5a5470`
- wall top `#0a090e #100f16 #1a1822`, rim `#4a4658 #7a7690 #b0aac4`

**Tiles**
- **Floor:** `pale mauve-grey broken stone slabs with narrow dark gaps where a faint violet void glows through`
- **Decals:** void crack, glowing void crack, scattered bones, skull, rib cage, dust, crack, broken slab edge, violet motes, ash, second bones, chain.
- **Wall face:** `dark crumbling violet-grey ashlar, chunks broken off the foot`
  - variants: plain A, plain B, a long crack, a pale violet soul-flame sconce, a torn void rift glowing violet
- **Wall top:** `near-black violet stone`, rim pale lilac

**Props** (10 kinds)
- `statue`: faceless statue
- `bones`: bone pile
- `urn`: urn with a pale soul flame, **animated flame**
- `tomb`: cracked tomb
- `pillar`: floating broken pillar
- `voidpool`: pool of violet void, **animated swirl**
- `candles`: three candles, **animated flames**
- `cage`: hanging cage, **animated swing**
- `deadtree`: dead grey tree, **animated sway**
- `coffin`: grey coffin

**Enemies** (first pass; redesign welcome)
- **chaser:** `void hound on four legs, spined back, raised tail, red eye, long toothed jaw`. Magenta `#d5036f #f23b8c #ffa8cc`, claws `#b19a95 #f7f1ee`.
- **shooter:** `watcher: floating orange flesh orb with a crown of three eyes on stalks over one great eye and a toothed mouth, green feelers below`. Orange `#ed862e #f5c37d #fff7e5`, feelers `#264919 #6eb45b`. Tell: every eye flares.
- **swarmer:** `eye-bat: a yellow eyeball with a violet iris flying on bony bat wings`. Yellow `#a8bb19 #cddd4b #f0f9b0`, wings `#866fac #d9cde5`.
- **tank:** `hollow colossus: horned bone mask, pale lavender plate armour around an empty chest where a violet void light burns, crimson pauldrons`. Crimson `#630c2f #dc2d59 #e97d89`, plate `#4e4f95 #aeb0d4`. Tell: drops its head to charge.
- **summoner:** `lantern wraith: blue hooded robe trailing into nothing, a void face with cyan eyes, holding a lantern on a staff`. Blue `#3963e9 #a2b3f2 #ebefff`, light `#12ebf4 #e5ffff`. Tell: lantern raised and blazing.

---

## 10. Floor 7 and deeper: Hell

**Mood:** crimson brimstone, black iron, sulphur-yellow fire, chains and spikes. No red enemies: they would vanish into the floor.
**Palette:**
- floor `#360a0e #6c141c #781820 #842026 #902a2c`, sulphur `#f0c420`
- walls `#060203 #140506 #1e0708 #2e0c0c #4a1816`
- wall top `#080203 #0e0405 #180708`, rim `#4a0c10 #8a1a1c #d0402e`

**Tiles**
- **Floor:** `cracked crimson brimstone plates with crimson-black cracks, a few joints glowing sulphur yellow`
- **Decals:** blood pool, second blood pool, drips, sulphur crust, second sulphur crust, scorch mark, second scorch mark, bone, bones, skull, chain, glowing blood rune.
- **Wall face:** `blood-black rough rock above a riveted iron band with two iron spikes`
  - variants: plain A, plain B, shackles on chains, a hellfire cradle burning sulphur flame, a skull on a spike beside a glowing sulphur rift
- **Wall top:** `near-black red rock`, rim crimson

**Props** (11 kinds)
- `brazier`: sulphur fire bowl, **animated fire**
- `chains`: hanging chains with a meat hook, **animated swing**
- `bloodpit`: bubbling blood pit, **animated**
- `vent`: brimstone vent with sulphur flame, **animated**
- `spikes`: iron and bone spikes
- `bones`: bone pile
- `totem`: skulls on a pole with candles, **animated flames**
- `gibbet`: hanging cage, **animated swing**
- `rack`: torture rack
- `stakes`: wooden stakes
- `pyre`: burning wood pyre, **animated fire**

**Enemies** (first pass; redesign welcome)
- **chaser:** `lesser demon, sulphur-yellow skin, bone horns, red eyes, fangs, little dark bat wings, cloven hooves`. Yellow `#c89a18 #f0d040 #fff8b0`, wings `#4a3a3c #8a7a7a`.
- **shooter:** `violet demon mask hanging in the air on teal chains, horns, a third eye in the brow, fangs`. Violet `#8a3ab0 #c070e8 #f0c8ff`, chains `#1a6a62 #5ac8b0`. Tell: the third eye and mouth blaze.
- **swarmer:** `fat ash-white hell-fly, striped body, small red compound eyes, sulphur-gold wings`. Ash `#9a9298 #d0c8cc #fffaf8`, wings `#c8a040 #fff0c0`.
- **tank:** `demon brute, tan bone-coloured hide, great forward horns, fangs, spiked shoulders under blackened iron plates, clawed fists, hooves`. Hide `#9a7050 #c8a07a #f0dcc0`, plates `#3e3640 #8a8090`. Tell: drops its horns to charge.
- **summoner:** `demon priest, cyan robes marked with burning sulphur sigils, horns through a tall mitre, void face with sulphur eyes, goat-skull staff in sulphur fire`. Cyan `#1890a0 #50d0d8 #c8fcff`, fire `#e0c020 #fff8c0`. Tell: staff raised, sulphur fire bursts.

---

## 11. Bosses

**Today's boss (until T7):**

| File | Size | Frames | Prompt |
|---|---|---|---|
| `shared/boss_walk_0..3.png` | 36x44 | 4 | `the Warden: a crowned, horned knight in steel-blue plate with a dark red cape and a glowing eye slit, carrying a spiked mace` |
| `shared/boss_tell_0..1.png` | 36x44 | 2 | same, mace raised overhead |

Colours: steel `#55629a #889ccc #d4e2ff`, cape `#781a3a #b8344a`.

**T7 arena bosses** (planned, one per floor, about 64 to 80 px; each needs walk plus 3 to 4 attack wind-ups and a phase-change pose):
- **Keep:** armoured warden with a sweeping blade, shield slam and crossbow volleys
- **Sunken Halls:** sea hag with tidal waves, whirlpools and eel bolts
- **Crypt:** lich with grave hands rising from the floor, soul bolts, raising the dead
- **Fungal Caverns:** mother cap with spore clouds, root spikes and puffball bursts
- **Ember Forge:** forge golem with lava pours, hammer quakes and slag shots
- **The Abyss:** a vast eye in the dark with lights-out, gaze beams and tentacles from the edge
- **Hell:** demon lord with fire rain, chain whips and a tritone roar

---

## 12. Getting the images into the game

The game today draws every sprite from text grids in code and ships no image files. PNGs from
PixelLab need a small loader:
- load the PNGs at start-up
- pack them into the same atlas the renderer already uses, under the same keys
- list every file in `assets/ORIGINS.md`, because a test fails on unlisted files

Keep the sizes and file names above and the swap is mechanical. Animated props and enemies need
exactly the frame counts listed. Ask Claude to build the loader once the first floor's images
exist.

**Count to generate (not counting the T7 bosses):**
- shared: about 75 images
- each floor:
  - 16 floor tiles
  - about 12 decals
  - 7 wall images
  - 8 wall-top pieces
  - props: about 40 to 44 images, plus extra frames for the animated kinds
  - enemies: 22 frames
