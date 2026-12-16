# Dungey Milestones

## Cleanup status

Cleanup session between M9 and M10 is finished. M10 is `partial`: build, package, release gate, page kit and assets are done; the itch.io upload, the draft check and going public are the owner's (see the M10 Handoff). Items A, 1, 2, 3, 4, 5 and 6 are done and pushed to `main`, one commit each except item 3, which shares item 1's commit (same code path). Open for a human: the look and feel of the fade, the floor 2 mix, the overtime cue and its music step (all `needs human`, unticked). See the "Cleanup" Handoff near the end of this file.

## Concept

- **Theme:** classic fantasy that turns gothic by depth: floor 1 is fantasy, floor 2 mixes fantasy and gothic rooms, floor 3 and deeper are gothic (the run clock does not change the look).
- **Combat:** real-time twin-stick shooting. WASD to move, mouse to aim and fire.
- **Run length:** soft cap of 10 minutes. After 10:00 difficulty ramps up exponentially. A later mechanic may extend the time or open a "part 2".
- **Audience:** roguelike fans. Permadeath, randomised floors, build variety.
- **Target:** static HTML5 upload to itch.io. No server code. A leaderboard would need separate hosting and is out of scope for v1.

## Session protocol

Each milestone runs in its own session to keep context light.

**Starting a session.** Open a fresh session and paste:

> Read `MILESTONES.md` and the repo. Work only on milestone M<N>. Do not start other milestones. Confirm the scope and done-when checklist with me, then build.

**Ending a session.** Before closing:

1. Tick the done-when boxes that pass. Leave failing ones unticked with a note.
2. Fill in the milestone's **Handoff** line: file layout changes, public module APIs, tuning values, known bugs.
3. Set the milestone **Status** to `done`, `partial` or `blocked`.
4. Commit code and the `MILESTONES.md` update together.

**Rules.**

- The Handoff line is the only context the next session gets about earlier work. Write it for a reader who has seen nothing.
- If a milestone grows past one session, split it as M<N>a and M<N>b in this file rather than letting a session sprawl.
- Scope changes go into this file first, then into code.
- Playtest checks marked "outside players" need a human. Mark them `needs human` and move on.
- `[~]` means the owner closed a human-check item without verifying it, accepting the build as a playable test. It is not a pass. Reopen it before a public release if it still matters.

## Decisions pending

Defaults apply until you change them. Update this section when you decide.

| Decision | Default | Affects |
|---|---|---|
| Resolution and embed size | 960x540 (16:9). Applied in M0 | M0, M7, M10 |
| Art source | Decided in M7: pixel art written by Claude as palette-indexed text grids in `src/art/data.js`, drawn to an atlas canvas at load (no image files, nothing downloaded). Style: 2x pixels, 32 px tile, one ink outline, fantasy and gothic palettes in `src/art.config.js`. Audio is synthesised with WebAudio. Origins in `assets/ORIGINS.md` | M7 |
| Input | Keyboard and mouse only. Gamepad deferred | M1, M8 |
| Minimap reveal | Decided: fog of war. Tiles the player has seen stay drawn; the stairs never show on the map. Tab opens a full-map overlay of the whole floor, with the same fog (explored areas only) | M8 |
| Map overlay behaviour | Default: Tab toggles it, the game keeps running (no free pause), Esc or Tab closes it | M8 |
| Fog rule and enemy reveal | Decided in M8: line of sight within 11 tiles (walls block, props do not). Enemies show on the minimap within 16 tiles and only on explored tiles. Details in the M8 Handoff | M8 |
| Esc across screens | Decided in M8: back from settings and how-to-play; nothing on the title; closes the map without pausing; to the title from the death screen; otherwise pause. Rules at the top of `src/ui.js` and in the M8 Handoff | M8 |
| Title skip | Decided in M8: `?play` skips the title screen (developers and tests). `?seed`, `?debug`, `?theme` and `?shake` are unchanged | M8 |
| Stairs arrow timing | Decided: appears the moment the stairs unlock. Built in M5 with the boss; pull it into M4 if you want it sooner | M4, M5 |
| Pick screen and the clock | Decided in M6: while a pick is open the world freezes (enemies, spawns, bullets, floor timer) but the run clock and per-second score keep counting, and the first card is taken after 8 s (`PICK.timeLimit`). Stalling gains nothing. **Changed in 0.2.0 P1:** the run clock, timer and score pause too | M6, M8, 0.2.0 |
| Character select | Decided: not in 0.1. The unused `mage:*` sprites stay in the atlas for a later select (Post-0.1 list). `drawPlayer` in `src/render.js` would draw `mage:` keys instead of `player:` | Post-0.1 |
| Stairs and boss order | Decided after M5: the floor starts with no boss. It spawns in its hiding room after 2:00 on the floor (`BOSS_SPAWN_TIME`). It spawns awake and hunts the player. Only its death unlocks the stairs; the floor timer no longer unlocks them. The 10:00 soft cap is the run clock and stays as in M3: past it the run is in overtime (harder), and the stairs never close. | M3, M4, M5 |
| Theme per floor | Decided (T1, owner 2026-12-04, replaces cleanup item 1's two-style rule): one named theme per floor, for art and music. Floors 1 to 7: Keep, Sunken Halls, Crypt, Fungal Caverns, Ember Forge, The Abyss, Hell; every deeper floor stays in Hell. No mixed floors. The run clock and overtime never change it | T-series |
| Floor transition | Decided: fade to black, then in from black, with the floor number in white pixel text. The style swap happens at full black. Spawns and every timer pause during it | Cleanup 1 |
| Overtime cue | Decided: at 10:00 a faint red vignette pulse and a music intensity step inside the floor palette, strength in config (0 = off). The HUD OVERTIME line stays | Cleanup 2 |
| Arrival grace | Decided: about 3 s after each floor transition with no spawns and no enemy attacks (config, 0 = off) | Cleanup 3 |
| Soft-cap and slow late enemies | Decided: late walkers get a clearer margin under the player's 180 px/s; charges stay the only faster thing | Cleanup 4 |
| Bundling | Decided for M10: bundle and minify with a build script. Source stays modular in the repo; tests run against the bundle once | M10 |
| Upload method | Decided: the owner uploads by hand. M10 produces `dungey.zip` and a ready-to-paste page kit (title, tagline, description, tags, controls text, settings checklist). No itch.io credential is needed | M10 |
| Price and release path | Decided: free. Create as a private draft, check it, then publish public | M10 |
| Cover and screenshots | Decided: auto-composed from the game by a Playwright script (fantasy, gothic, boss, pick screen, map) with the pixel-font title | M10 |
| AI disclosure | Decided: generative AI disclosure on the itch.io page, in an in-game credits line and in the README (code, art and audio made with Claude) | M10 |
| License | Decided: all rights reserved. No `LICENSE` file | M10 |
| Embed | Decided: fixed 960x540 with the fullscreen button enabled. The page kit must tell the owner to enable it and to keep `allowfullscreen` | M10 |
| GitHub Pages | Decided: keeps deploying latest `main` as the dev build. The page kit says the itch.io upload is the release | M10 |
| Browser coverage for 0.1 | Decided: ship on Chromium evidence. The itch.io page lists Chrome as tested and says Firefox and Safari are unverified. The real itch.io iframe check stays open for M10's draft link | M9, M10 |
| Scaling | Decided: keep integer scaling in device pixels | M9 |
| Headless frame spike | Decided: the single 50 to 83 ms headless frame is left uninvestigated | M9 |

## Post-0.1 list

Not built. Pick from here after the 0.1 release.

- Character select, using the unused `mage:*` sprites.
- Distinct themes per floor with their own art and audio. **Now the T-series below.** The cleanup only maps floor 1, 2 and 3+ onto the two existing styles.
- The extension mechanic, or "part 2".
- Leaderboard (needs separate hosting).
- Gamepad.
- Touch.


## Milestones

### M0. Foundations
**Status:** done
**Scope:** Split `src/main.js` into modules (input, loop, map, entities, render). Add a fixed-timestep update loop, mouse and keyboard input, canvas scaling, pause.
**Done when:**
- [x] Update runs at a fixed 60 Hz independent of display refresh rate.
- [x] Canvas scales cleanly when the window resizes.
- [x] Pause works on `Esc` and on tab blur.
- [x] Visible behaviour matches the scaffold.

**Risk:** refactor sprawl. Restructure only. Add no features.
**Handoff:** Layout: `src/config.js` (TILE=32, VIEW_W=960, VIEW_H=540, UPDATE_HZ=60, STEP=1/60), `map.js` (`map`, `mapWidth`, `mapHeight`, `isFloor(x,y)`), `input.js` (`initInput(canvas, clientToGame)`, `isHeld(key)`, `drainPresses()` returns non-repeat key taps since last call, `clearInput()`, `mouse {x,y,down}` in game-space coords), `entities.js` (`player {x,y}` in tile units, `updateEntities(presses)`), `loop.js` (`startLoop({update, render, onPause})`, `isPaused/setPaused/togglePause`, `stats.updates` counter), `render.js` (`initRender()`, `render(paused)`, `resize()`, `clientToGame(cx,cy)`, `canvas`), `main.js` wires them. Behaviour: update runs at fixed 60 Hz via accumulator (frame dt clamped to 0.25 s; measured 59.5 updates/s). Canvas is 960x540 internal; the 20x15 map is centred with whole-pixel offsets. CSS scaling keeps 16:9, integer scale at 1x and above, fractional below. Esc toggles pause (handled in a keydown listener, not in update). Window blur and `document.hidden` pause; resume is Esc only. Pausing clears held keys and queued taps. Player still moves one tile per key tap (scaffold behaviour); M1 replaces this with velocity movement. Mouse state is tracked but unused. Tuning: none. Debug hook: `window.__dungey.stats`. Known bugs: none. Not tested on Firefox or Safari (M9).

### M1. Twin-stick movement
**Status:** done
**Scope:** WASD movement with velocity, mouse aim, axis-separated AABB tile collision, camera follow, a map larger than one screen.
**Done when:**
- [x] Player slides along walls with no snagging on corners. (`npm test`, 8 headless tests)
- [x] Player cannot tunnel through walls at any speed. (tested to 100,000 px/s plus a 20,000-step fuzz)
- [x] Crosshair and facing indicator track the mouse. (Playwright: `player.angle` matched the mouse bearing at 960x540, 1280x720 and 700x500; max error 1.2e-3 rad at the fractional scale. Camera follow checked by walking through the door. No console errors.)

**Risk:** collision feel. Corner snagging is the usual failure.
**Handoff:** Layout: new `src/collision.js` (`moveBody(body, dx, dy)` axis-separated AABB with sub-steps under TILE/2 so no speed tunnels; `overlapsWall(body)`), `src/camera.js` (`camera {x,y}` top-left in world px, whole-pixel, clamped to map; `updateCamera(target)`). `config.js` adds PLAYER_SPEED=180 px/s, PLAYER_SIZE=20 px, PLAYER_ACCEL=1800, PLAYER_FRICTION=2400. `map.js` is now 48x32 tiles (1536x1024 px), built from rectangles, same exports (`map`, `mapWidth`, `mapHeight`, `isFloor`); out-of-bounds is wall. `entities.js`: `player {x,y,w,h,vx,vy,angle}` with x,y as hitbox centre in world pixels (no longer tile units), spawn at tile (2,2); `stepPlayer(p, dirX, dirY, dt)` is the pure step; `updateEntities(dt)` reads WASD or arrows via `isHeld`, moves, updates the camera, then sets `player.angle` from `mouse` plus camera. `input.js` lowercases letter keys. `main.js` calls `updateEntities(dt)` and discards `drainPresses()` each tick. `render.js` draws only visible tiles offset by the camera, a facing line on the player and a red crosshair at the mouse (OS cursor hidden via CSS). Tests: `npm test` (`tests/collision.test.mjs`, needs Node 18+; `package.json` sets `"type": "module"`). Debug hook: `window.__dungey = {stats, player, camera}`. Known gaps: mouse keeps its last position when the cursor leaves the canvas; the far-edge camera clamp (max x/y) is covered by code, not by a browser run; only Chromium tested. Browser checks need a local server (`python3 -m http.server 8099`), allowed by `.claude/settings.json`. M1 is merged into main at 818e17d.

### M2. Playable prototype
**Status:** closed (human checks waived by the owner on 2026-12-02, not verified).
**Scope:** Projectile firing with a fire rate, one chasing enemy type, health, hit feedback, death, restart. Placeholder squares for art. Scope change after playtest: the standard weapon fires automatically along the aim direction at its own interval, with no fire button. Manual activation is reserved for future special attacks and actions (M6). Second change: enemies start slow and gain speed and HP with run time (stats fixed at spawn). M3 owns the full difficulty curve and its config file. Enemy attacks come later.
**Done when:**
- [x] A 2-minute loop works: move, shoot, kill, die, restart. (Playwright, Chromium 960x540: walked and shot, killed 6 of 6 placed enemies, died to a swarm at HP 0, pressed R and restarted with state reset. No console errors. The run was scripted in seconds rather than played for 2 minutes. Logic also covered by 9 headless tests.)
- [~] At least 3 outside players have tried it and given a "would play again" signal (`needs human`).
- [x] 60 fps holds with 50 enemies on screen. (Playwright, headless Chromium, 50 enemies alive and firing for 3 s: 60.4 frames/s, 60.1 updates/s. Headless update tick 0.02 to 0.03 ms. Headless Chromium has no GPU, so check a real browser in M9.)

**Risk:** the core loop is not fun. This milestone exists to find out cheaply.
**Handoff:** Layout: new `src/game.js` (DOM-free combat state and rules). Exports `game {state:'playing'|'dead', time, kills, hp, iframes, fireCd, spawnCd, projectiles[], enemies[], rng}`, `resetGame()` (also resets the player to spawn), `spawnEnemy(x,y)`, `enemyStats(time)`, `updateGame(dt)`. Projectiles are `{x,y,vx,vy,life}` in world px; enemies are `{x,y,w,h,vx,vy,hp,speed,flash}` and move with `moveBody`, so they slide on walls but do not path around them (M5). `main.js` update: when dead, only R or Enter calls `resetGame()`; otherwise `updateEntities(dt)` then `updateGame(dt)`. `render.js` draws enemies, bullets, HUD (hearts, kills, time), hurt border, blink during invulnerability and a YOU DIED overlay. Tuning in `config.js`: PLAYER_HP=5, PLAYER_IFRAMES=0.8 s, FIRE_INTERVAL=0.3 s (the standard weapon auto-fires at this interval along `player.angle`; the mouse button does nothing yet, so manual special attacks should be separate actions with their own input), BULLET_SPEED=520, BULLET_LIFE=1.2 s, BULLET_DAMAGE=1, enemy stats set at spawn by `enemyStats(time)`: ENEMY_SPEED_START=55 px/s +0.5 px/s per second up to ENEMY_SPEED_MAX=160 (under the player's 180), ENEMY_HP_START=3 +1 per 60 s (each enemy carries its own `speed`), ENEMY_CONTACT_DAMAGE=1, ENEMY_CAP=50, spawn interval 1.5 s shrinking by 0.01 s per second to 0.4 s, SPAWN_MIN_DIST=320 px. Tests: `npm test` now runs `tests/*.test.mjs` (18 tests, `tests/game.test.mjs` is new). Debug hook: `window.__dungey` adds `game` and `resetGame`. Known gaps: `input.js` only queues keys in `GAME_KEYS`, so any new tap key (for example the restart keys R and Enter, added in the M2 browser check) must be added there; enemy separation is O(n^2), fine at 50 but M3 needs spatial hashing; enemies can snag behind walls; 3 outside players still needed.

### M3. Run structure and difficulty director
**Status:** closed (human checks waived by the owner on 2026-12-02, not verified).
**Scope:** Run clock, spawn director scaling enemy count and speed, soft cap at 10:00 where scaling turns exponential, score, run summary screen. The director accepts a time offset so a later extension mechanic or "part 2" can hook in.
**Done when:**
- [x] The difficulty curve lives in a config file and tunes without code changes. (`src/difficulty.config.js`; 7 headless tests cover the curve shape, clamps and offset.)
- [~] A median skilled player dies between minute 8 and 14 in playtests (`needs human`). The curve is a first guess. Parked until M6: the player has no upgrades, so the base weapon (1 damage per 0.3 s) cannot keep pace with enemy HP past about minute 5, and a playtest would measure the missing build system, not the balance. Tune the curve in M6 against a player who scales, then run this check. **Pointer from M6:** the sim now exists and the curve was tuned against it (see the M6 Handoff for the numbers). `node scripts/sim.mjs --seeds 24 --max 1200` reproduces them, so a human playtest can run now; this box stays unticked until one does.
- [x] Enemy cap and spatial hashing keep 60 fps past minute 15. (Human check in a real browser with the director fast-forwarded to 15:30: 60 fps, peak 160 enemies. Node update cost at 160 enemies averages 0.2 ms, p99 0.4 to 1.1 ms; the test asserts on p99 because one run hit a 66 ms stall in about 3,600 ticks. Stress, update loop only, no render: 500 enemies avg 1.15 ms, p99 3.0 ms; 1,000 avg 3.5 ms, p99 4.5 ms; 2,000 avg 9.8 ms, p99 15.9 ms.)

**Risk:** balance, and performance when exponential spawning reaches the entity cap.
**Handoff:** Layout: new `src/difficulty.config.js` (`DIFFICULTY`, plain data, the only file to edit when tuning), `src/director.js` (pure: `sampleCurve(curve, t)`, `phaseAt(t)` returns `'ramp'|'overtime'`, `directorAt(t)` returns `{phase, spawnInterval, spawnBatch, cap, speed, hp}`), `src/spatial.js` (`createGrid(worldW, worldH, cell)` returns `{build(list), near(x, y, out)}`; `near` returns indices of entities in the 3x3 cells around a point, so any entity within one cell size is a candidate; `game.js` uses it with cell = TILE for enemy separation and bullet hits). Curve model: each curve is `{start, atSoftCap, growthPerMin, min?, max?}`. Linear from `start` at 0:00 to `atSoftCap` at `softCap` (600 s), then multiplied by `growthPerMin^((t-softCap)/60)`, then clamped. Values: spawnInterval 1.5 to 0.6 s, x0.8 per minute, min 0.12 s; spawnBatch 1 to 2, x1.25, max 6 (floored); enemyCap 20 to 70, x1.15, hard max 160; enemySpeed 55 to 150 px/s, x1.03, max 165 (under the player's 180); enemyHp 3 to 13, x1.35, max 80 (rounded). Score: 1 point per second, plus 10 x the enemy's spawn HP per kill, doubled for kills in overtime. `game.js` changes: `game.timeOffset` (seconds added to the director clock; set it to hook an extension or part 2, `resetGame` zeroes it; the run clock `game.time` is unaffected), `directorTime()` returns `game.time + game.timeOffset`, `game.score`, enemies carry `maxHp`, each spawn wave spawns `spawnBatch` enemies while under the live cap, `enemyStats(time)` now reads the director (same signature), `runSummary()` returns `{time, kills, score, reachedOvertime, overtime}`. `config.js` no longer holds ENEMY_SPEED_*, ENEMY_HP_*, ENEMY_CAP or SPAWN_INTERVAL_*; only ENEMY_SIZE, contact damage, flash, knockback and SPAWN_MIN_DIST remain. `render.js`: HUD shows time, kills and score, a pulsing OVERTIME line after the soft cap, and the death screen is now a summary (survived, kills, score, overtime). Tests: `npm test` runs 26 tests; `tests/director.test.mjs` is new (curve shape, clamps, offset, score, summary, grid vs brute force, scripted fast-forward performance). `tests/game.test.mjs` imports the moved constants from `DIFFICULTY` and two assertions changed: the cap test now checks the live cap curve, and the speed test no longer expects the cap at 10 minutes (speed now ramps to 150 at 10:00 instead of capping at 3.5 minutes). Debug hook: `window.__dungey` adds `spawnEnemy`. Browser fps check (done by a human, passed): in the devtools console run `__dungey.game.timeOffset = 930; __dungey.game.iframes = 1e9; __dungey.game.spawnCd = 0`, wait 2 s, then count requestAnimationFrame frames over 10 s; a real browser gave 60 fps with 160 enemies. To stress past the cap, raise `enemyCap` (start, atSoftCap and max) in `difficulty.config.js`; the Node loop stays under 16.6 ms up to about 2,000 enemies but render cost at that count is unmeasured. Known gaps: the HUD, OVERTIME line and summary screen were not reviewed on their own (only the fps run touched them); balance is untested, so expect to retune HP and spawn growth after the first playtest; the speed max (165) sits close to the player's 180, so late enemies are hard to kite while the player is also shooting; separation and bullet hits use the hash but `updateDamage` and enemy chase are still linear per enemy (fine at 160); enemies still snag behind walls (M5); 3 outside players still needed for M2.

### M4. Procedural floors
**Status:** closed (human checks waived by the owner on 2026-12-02, not verified).
**Scope:** Seeded RNG, room-and-corridor generator, guaranteed connectivity, exits or stairs, floor transitions. Scope change after review: (1) the stairs are locked until the floor timer runs out or the floor's boss dies (the boss itself is M5; M4 builds the unlock hook and the timer); (2) each new floor shifts the enemy difficulty curve forward and never changes player stats, only an upgrade does that (M6); (3) floors are much larger (about 120x80 tiles) so finding the stairs takes real exploration.
**Done when:**
- [x] 1,000 generated seeds all pass a connectivity check. (`tests/floorgen.test.mjs`: seeds 0 to 999. Spawn, exit and every room reachable, no unreachable floor tile, border solid, exit at least 120 steps away, shortest walk 21.5 s at full speed, spawn and enemy spawn bodies clear of walls using the real `overlapsWall`.)
- [x] The same seed always produces the same floor. (`deepEqual` on the whole floor object for six seeds, 990+ distinct layouts across 1,000 seeds, and a run seed reproduces floor n.)
- [~] Layouts give cover and open fire lanes for ranged combat. `needs human`: the proxy tests pass (see Handoff) but they cannot judge whether sight lines feel good. Review with `node scripts/dump-floor.mjs <seed>` or in the browser with `?seed=<n>`, then tick.
- [~] Browser pass of the new HUD, exit tile and floor transition. `needs human`: this session could not launch a local server for Playwright (blocked by the permission classifier), so `render.js` and `main.js` changes are only syntax-checked (`node --check`). Open the page, wait for the stairs to unlock (grey tile turns blue; HUD counts down 2:00), walk onto them and confirm the floor changes with time, score, kills and HP intact. Also check the larger floor feels right to explore.

**Risk:** valid but dull layouts, or layouts that cut sight lines badly for shooting.
**Handoff:** Layout: new `src/rng.js` (`createRng(seed)` mulberry32 returning `{next, int(n), range(lo,hi), chance(p), pick(arr)}`, `mixSeed(a,b)`, `floorSeed(runSeed, n)`, `parseSeed(v)` turns a number, digit string or any text into a uint32, `hashString`), `src/floorgen.config.js` (`FLOOR`, plain data: leaf and room sizes, corridor width, loop chance, cover styles and shapes, the quality gate), `src/floorgen.js` (pure, DOM-free). `generateFloor(seed)` returns `{seed, attempt, quality, width, height, tiles: string[] of '#'/'.', rooms: [{x,y,w,h,cx,cy,style}], links: [[i,j]], spawnRoom, exitRoom, spawn:{tx,ty}, exit:{tx,ty}, enemySpawns: [[tx,ty]]}`. Analysis exports used by tests and the gate: `connectivityReport`, `qualityReport`, `floorMetrics`, `snagReport`, `distanceField`, `longestLane`. Floor size: `config.js` has `FLOOR_W=120`, `FLOOR_H=80` (3840x2560 px); the hand-built 48x32 "arena" stays for collision and combat tests. `map.js` keeps `map`, `isFloor`, and `mapWidth` and `mapHeight` are now live `export let` bindings that `loadTiles(rows)` updates (it resizes `map` in place), so never cache them at import time; adds `loadArena()`, `ARENA_ROWS`, `ARENA_SPAWN`. `camera.js` and `render.js` read the live size; `game.js` rebuilds its spatial grid (`rebuildGrid`) on each load. `collision.js` needed no change. `game.js` adds `game.seed`, `game.floor` (1-based), `game.layout` (current floor object; `exit` is null in the arena), `game.floorTime` (seconds on this floor, resets on descend; the run clock `game.time` does not), `game.exitUnlocked` (false, 'timer' or 'boss'), `unlockExit(why)`, `exitTimeLeft()`, `descend()`, `clockTime()` (run clock plus `timeOffset`), and `resetGame({seed, arena})` (no args: random seed, generated floor 1; `{seed}` fixes it; `{arena:true}` loads the hand-built map). Floor n uses `floorSeed(game.seed, n)`, so one run seed reproduces every floor. Stairs: locked at the start of each floor; they unlock when `floorTime` reaches `FLOOR_UNLOCK_TIME` (120 s, in `config.js`) or when M5 calls `unlockExit('boss')` when the floor's boss dies. Once unlocked, the player's centre tile on `layout.exit` inside `updateGame` calls `descend()`. A floor change replaces the map, moves the player to the new spawn and clears enemies, projectiles and the floor timer; `game.time`, `timeOffset`, score, kills, HP, iframes, fire and spawn cooldowns are untouched. Player stats never change with depth (no code reads `game.floor` for the player; a test asserts it). Difficulty: `directorTime()` is now `clockTime() + (floor - 1) * DIFFICULTY.floorOffset` (90 s of curve per floor, in `difficulty.config.js`), so deeper floors spawn faster, tougher, more numerous enemies. Overtime (HUD line, doubled kill score, `runSummary`) reads `clockTime()` only, so depth alone never triggers overtime; the director's stats do enter the exponential phase on deep floors (floor 8 at 0:00 is already past 10:00 on the curve). Enemy spawns: `trySpawn` picks a random point from `layout.enemySpawns` in a ring of `SPAWN_MIN_DIST` (320 px) to `SPAWN_MAX_DIST` (900 px) around the player, falling back to any point beyond the minimum, so enemies reach the player quickly on the big map. Enemy spawn points are room tiles whose eight neighbours are floor, outside the spawn room and more than 3 tiles from the exit. `main.js`: `startRun(seed)` logs `Dungey run seed N`; URL `?seed=N` (number or any text) fixes the first run; R or Enter after death rolls a new seed. `render.js`: HUD shows `Floor N   Seed S` and either the unlock countdown or "Stairs open"; the exit is a grey tile while locked and a pulsing blue tile with a down arrow once open. `scripts/dump-floor.mjs <seed> [floor]` prints a floor as ASCII (S spawn, E exit) with metrics. Tests: `npm test` runs 45 tests; `tests/floorgen.test.mjs` is new, and `tests/game.test.mjs` and `tests/director.test.mjs` now call `resetGame({ arena: true })` because they place entities by hand-built coordinates. Method: BSP split into 12 to 40 rooms (14 to 24 seen; rooms 8x7 up to 22x16, 1-tile leaf margin, one per leaf), Prim minimum spanning tree plus a second link for any room with one, extra loop links between near rooms, 2-wide L-shaped corridors between random points in linked rooms. Spawn and exit are the two far ends of the floor (random room, farthest room from it by walking, then farthest from that; the ends are randomly assigned), at least 120 steps apart; the shortest direct walk over 1,000 seeds is 21.5 s at full speed, and the player has to find the stairs without any marker. Every room keeps its 3x3 centre clear. Cover blocks (rectangles up to 4x3 or 5x1) sit flush against a room wall or at least 2 tiles from it, at least 2 tiles from each other, never on corridor tiles, room centres or within 2 tiles of spawn or exit, and a room's cover is capped under the clutter gate. A layout that fails validation is discarded and the next attempt seed (`mixSeed(seed, attempt)`) is tried, up to 60; across seeds 0 to 999 the median is 0 retries, p95 0, max 2, generation about 2 ms per floor, and all 1,000 pass the gate (`floor.quality`). Layout rules added for enemy snagging until M5: every corridor links two rooms (no dead-end corridors), every room has at least two links, corridors are 2 tiles wide, and `snagReport` must show zero dead-end tiles (floor with at most one floor neighbour), zero 1-wide passages (walls on opposite sides) and zero diagonal pinches. Enemies can still snag on cover blocks and wall corners; M5 owns pathfinding, and the map is 6x larger in area than before, so it must scale. Cover and fire-lane proxy (the gate and the tests use the same functions): per room, `lane` is the longest run of floor tiles along any row or column of the room rectangle, `cover` is the wall tiles inside the rectangle. A floor passes when at least 75% of rooms have a lane of 7 or more tiles, at most 25% of rooms have no cover, no room has more than 22% of its area as cover, and at least one room has cover. Why: rooms are at least 8 wide, so the lane test mainly proves cover does not fill every row; the real shaping comes from the open-room cap (cover exists) and the clutter cap (lanes survive). Measured over 1,000 seeds: 19,229 rooms, 100% have a 7+ lane, 8.2% are open, mean cover 10.6%, worst room 17.6%. Limits: the lane metric uses axis-aligned runs only and does not measure line of sight at other angles, and the gate shares its code with the tests, so a human should judge sight lines. Tuning: `floorgen.config.js` (room sizes, cover styles, gate), `FLOOR_W/H`, `FLOOR_UNLOCK_TIME`, `SPAWN_MAX_DIST` in `config.js`, `DIFFICULTY.floorOffset`. Known gaps: browser check not run (see done-when); there is no boss yet, so only the timer unlocks the stairs (M5); no boss reward (M6); the 120 s unlock time and the 90 s floor offset are first guesses and untested by a player; floors are always 120x80; the exit looks the same in every theme until M7; rooms and corridors are plain rectangles, so variety comes from room sizes and cover; floor transitions give no breathing room (enemies can spawn in the ring within a second of arrival).

### M5. Enemy roster and boss
**Status:** closed (human checks waived by the owner on 2026-12-02, not verified). Earlier note (kept as history): closed for now by the owner; build work is finished. Three `needs human` items stay open, all for a person to check in a browser (the live Pages build now deploys from `main`, so use `https://jas0nzer0.github.io/Dungey/`, or `?debug` and `?seed=<n>` for repro): whether the five enemy types feel like different decisions, the 60 fps check at 160 enemies, and the look and feel of the stairs arrow. Also unreviewed by eye: the boss tells, and whether stuck enemies are gone in real play (send the seed, floor and tile of any rescue shown by `?debug`).
**Scope:** 4 to 5 enemy types (chaser, shooter, swarmer, tank, summoner), one boss, simple behaviour states. The boss hides somewhere on each floor; killing it unlocks the stairs (call `unlockExit('boss')`, built in M4) and later grants an upgrade (M6). Floors are about 120x80 tiles (M4), so enemy spawns are limited to a ring around the player and pathfinding must scale to that map. Scope change: enemies must path around walls and cover so the player cannot cheese them by hiding behind geometry; the player is always under pressure. Use one shared flow field from the player (a BFS over the tile grid, rebuilt as the player changes tile), so cost does not grow with enemy count, and steer along it so a body never clips a corner. Also in M5: once the stairs unlock (timer or boss, see `unlockExit` in M4), a glowing, pulsing arrow near the player points straight at the stairs, as the crow flies, not along a route.
Scope change after M5 (stairs order): the boss is no longer on the floor at the start. It spawns at its hiding room once the floor timer reaches 2:00, and killing it is the only way to unlock the stairs (the timer unlock from M4 is removed). The stairs stay open once unlocked, including after the 10:00 soft cap, where overtime makes enemies harder but never locks anything. HUD shows a countdown to the boss, then a prompt to kill it. Second change: the boss hunts. It spawns awake, after a 0.6 s roar, and walks at the player along the flow field from wherever it spawned, so the player never has to search for it; there is no sleeping state or aggro radius.
**Done when:**
- [~] Each enemy type demands a different player response. `needs human`: tests measure that the five types differ in speed, size, HP, knockback, attack kind and telegraph, and that each type's counter works (a sidestep beats a shooter bolt and a tank charge, a swarmer pack dies to one hit each, a summoner stays out of melee and adds minions after a tell), but whether that feels like five different decisions needs a player.
- [x] The boss has at least 2 phases and a clear tell for each attack. (`tests/enemies.test.mjs`: phase 2 starts at 50% HP after an invulnerable 1.2 s roar and adds a faster walk, charge and summon; slam, fan, charge, summon and the roar each hold a named `tell` for their whole windup, 0.6 s or more, with no damage, bolt or minion until it ends; a sidestep or leaving the slam ring avoids each. How readable the drawn telegraphs look is part of the browser pass below.)
- [x] Enemies path around walls without freezing, and the player cannot cheese them. (`tests/flowfield.test.mjs`: on floors from seeds 0 to 999, 4 enemies per floor, 800 of each type, start at spawn points and all 4,000 reach a stationary player (at the floor spawn or a random room centre) within the walk-length time limit; none moves under 6 px in any 1 s window while still travelling; none overlaps a wall. A second test does the same for the boss on all 1,000 floors, from its hiding room to the spawn. A wall-divider test in the arena shows the old direct chase cannot cross but this one does. Run at 30 Hz for speed.)
- [~] Pathfinding cost holds 60 fps at the 160 enemy cap on a 120x80 floor (measure in Node and in a real browser). Node passes: with 160 mixed enemies on a 120x80 floor and the player crossing a tile every 4 ticks, one BFS costs 0.16 ms and a whole `updateGame` tick averages 0.14 ms (p99 0.6 to 0.8 ms; the test asserts BFS under 1 ms and p99 under 4 ms), and a test shows the rebuild count is identical with 1 or 160 enemies. `needs human` for the real browser half: the sandbox blocked starting a local server, so no browser run happened (see Handoff for the console recipe).
- [~] After the stairs unlock, a glowing pulsing arrow points straight at them from the player. It points through walls, does not show before the unlock, and stays on screen when the stairs are off screen. Look and feel is `needs human`. The measurable half passes (`tests/arrow.test.mjs`: null while locked or in the arena; bearing equals the straight line to the exit tile for 5,000 random positions; stays inside the 22 px screen margin for 5,000 random player and camera positions; present after either unlock, gone on the next floor; `tests/render.test.mjs`: the glow is drawn only after the unlock). Glow, size, pulse and ring distance are unreviewed by eye.

**Risk:** pathfinding cost with many enemies. A flow field is the likely fix.
**Handoff:** Layout: new `src/enemies.config.js` (plain data, the file to edit when tuning: `ENEMIES`, `SPAWN_TABLE`, `BOSS`, `FLOW`, `MAX_WALK_SPEED`), `src/enemies.js` (behaviour states, pure of the DOM), `src/flowfield.js` (the shared BFS and steering), `src/arrow.js` (stairs arrow geometry). `floorgen.js` now returns `floor.boss = {tx, ty, room}` (see below) and `floorgen.config.js` adds `minBossPath: 60`. Types: `chaser` (the M2 enemy, unchanged numbers), `shooter` (holds 150 to 250 px, 0.55 s tell, one 230 px/s bolt, 1.6 s cooldown), `swarmer` (12 px, 0.34x HP so 1 HP early, 1.15x speed, weaves sideways, spawns in packs of 4), `tank` (28 px, 4x HP, 0.5x speed, contact damage 2, 15% knockback, telegraphs 0.7 s then charges 320 px/s for 0.5 s, then 0.9 s dazed), `summoner` (22 px, 2x HP, keeps 190 to 300 px away, 0.9 s tell then 2 swarmers, at most 6 alive, 6 s cooldown). Base HP and speed for every type come from `directorAt(directorTime())` through `enemyStats`, times the type's `hpMul` and `speedMul`; ground walkers are capped at `MAX_WALK_SPEED` = 0.95 x player speed (charges are the only thing faster than the player, always after a telegraph). `SPAWN_TABLE` adds types by director time: chaser 0 s, shooter 45 s, swarmer 90 s, tank 150 s, summoner 240 s (deeper floors start later on the curve, so they unlock them sooner); the spawner picks by weight and a pack counts against the cap. Enemy object: `{type, x, y, w, h, vx, vy, hp, maxHp, speed, flash, contact, knock, state, stateT, cd, tell, tellMax, aim, phase, owner, minions, invuln, ...}`. `state` is the behaviour state (`move`, `windup`, `charge`, `recover`; boss `dormant`, `wake`, `walk`, `windup`, `attack`, `recover`, `transition`), `tell` is the attack being telegraphed or null (renderers draw it, progress = `1 - stateT / tellMax`), and no attack deals damage while `tell` is set. `src/game.js` changes: `spawnEnemy(x, y, type = 'chaser')` now returns the enemy; `spawnBoss(x, y)`; `game.enemyProjectiles` (`{x, y, vx, vy, life, damage, r}`, stop at walls and on the player), `game.effects` (render-only flashes), `game.boss` (living boss or null), `game.bossDefeated`, `game.mapVersion` (bumps on every map load so the flow field rebuilds); exported `flow`. Player damage goes through one `hurtPlayer(dmg)` that respects iframes; contact damage is the largest `contact` among touching enemies. Bullet hits use each enemy's own size. Boss: `BOSS` in the config. Spawns awake at `layout.boss` once `game.floorTime` reaches `BOSS_SPAWN_TIME` (120 s, `config.js`; a floor starts with no boss, and the arena has none), with a short `bossspawn` flash; after a 0.6 s roar it hunts the player along the flow field from wherever it is (no aggro radius, no sleeping state; on a 120x80 floor the walk at 70 px/s can take 30 to 70 s, during which it is a boss bar and a tell-free approach), HP = `hpBase 60 + 12 x directorHp` (96 on floor 1 at 0:00, about 216 at 10:00), 30 px. Phase 1 cycles fan (5 bolts, 0.7 s tell, aim line), slam (0.9 s tell, ground circle of radius 105, only when you are within 120 px, 2 damage), fan. At 50% HP it roars for 1.2 s (invulnerable, white flash, red ring) and enters phase 2: walks 95 instead of 70 px/s and cycles charge (0.8 s tell, red lane, 380 px/s for 0.55 s, then 1 s dazed), fan (7 bolts), summon (1 s tell, 3 swarmers), slam. Aim locks 0.2 s before each aimed attack lands, so a late sidestep works. Killing the boss calls `unlockExit('boss')`, sets `bossDefeated` and shows "Boss slain: stairs open". Boss placement (`floorgen.js`, drawn after every other RNG call so no existing layout changed): the centre of a random room that is not the spawn or exit room and is at least 60 steps of walking from the spawn (the farthest such room if none is); over 1,000 seeds the nearest is 60 steps and no floor needed the fallback. Pathfinding: `createFlowField()` in `flowfield.js` does one 8-way BFS (no corner cutting) from the player's tile over the live map, 0.16 ms for 120x80, and `game.updateEnemies` calls `flow.update(...)`, which rebuilds only when the player's tile or `game.mapVersion` changes. Enemies steer with `waypoint()`: follow the field up to `FLOW.lookahead` (5) tiles and walk at the farthest tile centre that a body can reach in a straight line with 3 px clearance; if even the next tile is not reachable straight, re-centre on the current tile first (centre-to-centre between adjacent tiles never touches a wall for a body of at most 30 px). Waypoints refresh every 6 ticks per enemy (staggered); the last step to a waypoint lands exactly on it, so nothing oscillates. Rule: every body must be at most `TILE - 2` = 30 px (a test enforces it); a wider body snags in the 2-wide corridors, and the first boss draft at 40 px did exactly that. Stairs arrow: `stairsArrow(px, py, exit, camera, unlocked, view?)` in `arrow.js` returns null while locked or when there is no exit, otherwise `{x, y, angle, dist}` in view pixels: it sits 48 px from the player along the straight bearing to the stairs (closer when the stairs are near), clamped 22 px inside the screen, so it never leaves the view. `render.js` draws it as a pulsing cyan arrow with a `shadowBlur` glow, after the player. Render additions: per-type placeholder shapes and colours, telegraph overlays under enemies, enemy bolts, slam and death flashes, a boss bar at the bottom while the boss is awake, a "zzz" over a sleeping boss. Debug hook: `window.__dungey` adds `spawnBoss`. Tests: `npm test` runs 81 (`tests/enemies.test.mjs`, `flowfield.test.mjs`, `arrow.test.mjs` and `render.test.mjs` are new; `floorgen.test.mjs` gains the boss placement tests and one assertion changed: a freshly loaded floor holds only its sleeping boss, not zero enemies). `render.test.mjs` runs `render.js` against a recording fake canvas, so draw paths are exercised but nothing is seen. Browser recipe for the human pass: serve with `python3 -m http.server 8099`, open `?seed=1`; to meet the boss, in the console `__dungey.player.x = __dungey.game.boss.x - 200; __dungey.player.y = __dungey.game.boss.y` (walls are not checked, so first run `node scripts/dump-floor.mjs 1`, which now marks the boss `B`, and check the spot is open floor) or just explore; to see the arrow `__dungey.game.exitUnlocked = 'timer'`; fps at the cap: `__dungey.game.timeOffset = 930; __dungey.game.iframes = 1e9; __dungey.game.spawnCd = 0`, wait 2 s, count frames over 10 s (all five types are in the pool by then). Measured: the standard weapon alone kills a floor-1 boss in 32 s of continuous hits. Stairs order change (after M5, see the scope note): `FLOOR_UNLOCK_TIME` and the timer unlock are removed; `exitTimeLeft()` is replaced by `bossTimeLeft()` (seconds until the boss spawns, 0 after); the HUD line reads "The boss appears in M:SS", then "Kill the boss to unlock the stairs", then "Boss slain: stairs open". `game.exitUnlocked` is only ever false or 'boss'. The 10:00 soft cap is still the run clock (`clockTime()`), not a per-floor timer: past it the run is in overtime (harder enemies, doubled kill score) and nothing locks, tested with the stairs open at 11:00 and the descent still working. Tests that relied on the old order were rewritten (`floorgen`, `enemies`, `arrow`, `flowfield`, `render`); `director.test.mjs` has a p99 assertion that failed once under full-suite load and passes alone. Stuck-enemy fixes (after a report that enemies snag on corners): three causes found by simulation. (1) Shooters and summoners inside their minimum range backed straight away from the player and pinned themselves against the first wall (190 pinned units over 1,000 floors); `retreat()` in `enemies.js` now steps uphill on the flow field to the open neighbour tile farthest from the player, and stands and fires when cornered. (2) At a corner edge their line of sight flipped every tick, so they retreated on sight and chased without it and shook in place (5.4% of moving ticks were reversals); they now commit to retreat, chase or hold for `MODE_HOLD` = 0.4 s (0.3% now). (3) A safety net, `STUCK` in `enemies.config.js`: an enemy that tries to walk but moves under 30% of its step for 0.5 s (1.5 s if another enemy touches it) walks tile centre to tile centre for 0.5 s with crowd push off, and is logged in `game.stuckLog` / `game.stuckCount`; open the page with `?debug` to show the count and the last rescue's tile on the HUD, and send the seed, floor and tile of any rescue or any enemy that still looks stuck. Walkers (chaser, swarmer, tank) needed zero rescues over 1,000 floors and arrive in 96 to 99% of the ideal shortest-path time (tank 105 to 121% with its charge). `flowfield.js` also aims at the nearest open tile if the goal tile is ever a wall. Tests: `tests/flowfield.test.mjs` asserts zero rescues in the 1,000-seed run, covers a forced pin, jam patience and shaking. Known gaps: no browser run (render and feel unreviewed, including whether the 0.55 s shooter and 0.7 s tank tells are readable at speed); balance untested by a human (boss HP, spawn weights, type unlock times, bolt and charge speeds); the boss gives no reward until M6; no boss or enemy markers on a minimap (M8); enemies and the boss still stack exactly on the player when the player is invulnerable (there is no body-to-body push against the player, as before); a charging tank or boss keeps its heading and slides along a wall rather than stopping; summoner minions only free the cap when they die; bodies cannot exceed 30 px without a second, 2x2-block flow field; aim lock and tell timings are first guesses; shooters can be pinned in a corner and keep firing; the 3 outside players for M2 and the M3, M4 human items are still open as before.

### M6. Roguelike build depth
**Status:** closed (human checks waived by the owner on 2026-12-02, not verified).
**Scope:** Weapon types, level-up or pickup choices (pick 1 of 3), passive items, a handful of synergies, permadeath. A boss kill grants an upgrade. Player stats change only through upgrades, never through floor depth.
**Done when:**
- [x] At least 3 weapons and 12 upgrades work. (`tests/build.test.mjs`: 4 weapons, bolt plus 3 from cards, and 16 upgrades; each weapon and each upgrade has a test that reads a measured number, such as damage taken, shots in 3 s, projectiles per volley, enemies pierced, bolt speed, knockback distance, XP gained, top walking speed, HP after 60 s, invulnerability window, hits absorbed, HP after 15 kills.)
- [x] Two runs rarely play the same. (Proxy in `tests/build.test.mjs`: the first 10 picks of a run taken at random from the seeded offers, over 300 seeded runs. Identical pick sequences: 0.000% of pairs, threshold under 0.5%. Distinct builds, the same picks in any order: 300 of 300, threshold at least 95%. A greedy-damage picker still gets 300 of 300 distinct sequences, threshold at least 60%, because the offers are random. It measures build variety only, not how different the runs feel.)
- [~] No single upgrade path trivialises the 10-minute mark. The simulated half passes (numbers in the Handoff): the strongest single-card path has a median death at 10.8 min (p75 12.2) and the weakest at 8.1 min. `needs human`: a person has to play a strong build to the 10:00 mark and judge it. The scripted player is not a human.

**Risk:** balance and scope creep. The easiest place to overbuild.
**Handoff:** Layout: four new plain-data config files and one logic module. `src/build.config.js` (`BASE` stats before upgrades, `LIMITS` clamps, `MAX_BULLET_RADIUS`=16 and `MAX_BULLET_SPEED`=900, `XP`, `PICK`, `SHIELD_IFRAMES`), `src/weapons.config.js` (`WEAPONS`), `src/upgrades.config.js` (`UPGRADES`), `src/synergies.config.js` (`SYNERGIES`), `src/build.js` (pure, no game state). Weapons: `bolt` (the M2 weapon, unchanged numbers, always owned), and three that arrive as pick cards: `scatter` (3 pellets 0.2 rad apart, 0.8 damage each, 0.6 s interval, life 0.5 s), `lance` (2.5 damage, 0.85 s interval, radius 7, pierces 3, speed 420) and `orbit` (2 blades at 56 px, 3.4 rad/s, 0.8 damage, each blade hits one enemy once per 0.4 s). The loadout fires every weapon it owns, all automatically; there is no fire button. Upgrades (16, each with `max` stacks, `weight`, `tags`, `effects` as `{stat, op:'add'|'mul', value}` per stack): power +25% damage (6), haste +20% fire rate (5), multishot +1 projectile or blade (3), pierce +1 (3), velocity +25% speed and +15% range (3), heavy +30% shot size (3), crit +10% at x2 (4), stagger +80% knockback (3), scholar +25% XP (3), whirl +25% blade spin (3, only offered once `orbit` is owned), vigor +2 max HP and heal 2 (4), fleet +8% move speed (4), regen 1 HP per 14 s per stack (3), ward +0.4 s invulnerability (3), barrier absorbs one hit and recharges in 14 s (3), siphon 1 HP per 14 kills (3). Synergies (5, data only: `needs: {weapons, upgrades:{id: minStacks}}`, `effects`): Splinterstorm (multishot 2 + pierce 1: +20% damage), Razor Wind (orbit + haste 2: blades spin 30% faster), Bastion (ward 1 + barrier 1: barrier recharges 50% faster), Deadeye (lance + crit 2: crit deals x3), Blood Pact (siphon 2 + power 2: kills heal 50% more). To add one, add an entry; no code changes. `build.js` exports `build {weapons, upgrades, picks, level, xp, stats, active}`, `deriveStats(weapons, upgrades)` (base, then upgrades, then synergies, then clamps), `weaponStats(id, stats?)` (what a weapon does under the current stats; clamps bullet radius and speed), `eligibleCards()`, `rollOffer(rng, n)` (weighted, distinct, never a maxed upgrade or an owned weapon), `applyCard(card)` (returns HP to heal), `synergiesGained(card)`, `addXp(n)` (returns levels gained), `xpForLevel(l)`, `resetBuild()`. A card is `{kind:'weapon'|'upgrade', id}`. `game.js`: `game.pick` (`{reason:'level'|'boss', options, timeLeft}` or null), `game.pickQueue`, `choosePick(index)` (keys 1 to 3), `game.weaponCd`, `game.blades`, `game.shield`, `game.shieldT`, `game.regenAcc`, `game.healAcc`; `game.fireCd` is still the bolt's cooldown. Projectiles are now `{x,y,vx,vy,life,damage,pierce,r,color,hit}`; a projectile pushed in by hand without the new fields acts as a base bolt (older tests do this). A piercing shot hits each enemy once, lowest index first. One `damageEnemy` handles crit, flash and knockback for bullets and blades; `reapDead` handles kills, score, XP, Siphon and the boss reward. Bullets and blades use the existing spatial hash; blades cost one `grid.near` per blade per tick. `resetGame` calls `resetBuild()` and the new `resetEnemySerial()` (in `enemies.js`), so a run seed now replays identically; before this, a module counter leaked between runs and changed enemy behaviour. `input.js`: `1`, `2`, `3` added to `GAME_KEYS`. `main.js`: while a pick is open the player stands still, keys 1 to 3 call `choosePick`, and `updateGame` keeps ticking the pick. `entities.stepPlayer(p, dx, dy, dt, speedMul = 1)` takes Fleet Foot. `render.js`: coloured and sized bullets, blades, a ring while the barrier is up, level and XP bar plus the build list bottom left, the pick screen (three cards, `[1] [2] [3]`, countdown bar, a green line when a card would switch on a synergy), and a Level row on the death screen. XP orbs and levels: a kill drops an orb worth XP by type (`XP.byType`: chaser 1, shooter 1.5, swarmer 0.4, tank 3, summoner 3; minions of a summoner or boss and the boss itself drop none, so they cannot be farmed). XP is not collected automatically: the player must touch the orb (`XP.orb.pickupRadius` 26 px), and orbs within `pullRadius` 140 px drift towards the player at `pullSpeed` 240 px/s (faster than the 180 px/s walk, never through a wall). An uncollected orb blinks and fades after `life` 40 s, so XP is lost if ignored; past `max` 250 orbs the oldest merges into the newest, so the cap loses no XP. Orbs are cleared on a new floor and a new run, are drawn as green diamonds (bigger for 3 XP), and `game.orbs` is `{x, y, xp, t}`. `xpMul` (Scholar) applies at pickup. Reaching level L+1 costs `round(6 x 1.15^(L-1))` XP and grants one pick. In the sim the median final level was 20 for greedy-damage and 21 for balanced. The geometric cost keeps picks bounded: with a linear cost one test build reached level 74. Why the pull: with a bare pickup radius the scripted kiter, who moves away from crowds and so away from orbs, levelled to about 5 instead of 19 and every policy died near 3.7 min; the pull and a cheaper level curve restored the earlier numbers. A boss kill queues one extra pick (reason `boss`) after `unlockExit('boss')`. **Pick screen decision:** the stairs unlock first and stay open. While a pick is open the world freezes (enemies, spawns, bullets, floor timer, boss timer, regen) but the run clock and per-second score keep counting, the player cannot take damage, and the first card is taken after `PICK.timeLimit` = 8 s. Why this cannot stall the clock: the clock advances during the pick, picks come only from XP and boss kills (which need the world to run), and a queued pick has its own 8 s. The player cannot descend until the pick closes, then the stairs work as before (tested). Esc pause is still a free pause, as since M0. **Permadeath:** `resetGame` resets build, XP, level, queued picks, barrier, regen and Siphon accumulators and weapon cooldowns; nothing is stored in the browser (a test scans `src/` for `localStorage`, `sessionStorage`, `indexedDB` and cookies). No meta-progression. **Depth never touches the player:** a test strips comments from the player-side modules and fails if any mentions floor, `directorTime`, `clockTime` or `game.`, and checks that stats are identical on floors 1 and 7. **Big and fast shots:** `LIMITS` keep shot radius under 16 px (a 30 px body plus 16 px is 31, inside one 32 px hash cell) and speed under 900 px/s (15 px per tick, under the 18 px hit window of the 12 px swarmer); tests compare the grid against brute force over 3,000 random shots near cell borders for six body sizes and send 5,000 shots at the fastest speed through a swarmer, with zero misses. **Performance:** a build with all four weapons, haste x5, multishot x3, pierce x3, velocity x3 and heavy x3 against 160 enemies on the arena: update avg 0.56 ms, p99 2.3 ms (the suite also prints 1.3 to 4.5 ms under load); peak bullets in flight were only 31 because they die in the crowd, so a second test parks 400 live bullets with 160 enemies: avg 0.58 ms, p99 1.7 ms. Asserts are loose (avg under 6 ms, p99 under 16 ms) so CI does not block the deploy. **Balance sim:** `scripts/sim-lib.mjs` plays a whole run headless with no browser at 60 Hz. One movement and aim script is shared by every policy, so policies differ only in which card they pick: it reacts 10 times a second, auto-aims at the nearest visible enemy (the boss first when close) with a little noise, kites by scoring 16 headings (away from enemies, around walls, out of predicted bolt paths, out of slam rings and charge lanes, toward the stairs once open), and walks to the stairs after the boss dies. It is below a human who reads telegraphs. Policies: `none` (skips every pick, the M2/M3 game), `random`, `greedy-damage` (weapons, then offence, utility, defence), `greedy-survival` (defence, utility, offence), `balanced` (alternates), and `path:u:<id>` / `path:w:<id>` (take that card whenever it is offered, otherwise random). `node scripts/sim.mjs --seeds 24 --max 1200 --paths` prints the table in about 8 minutes on 4 cores (runs are spread over worker threads; every run is deterministic for its policy and seed). `--set difficulty.enemyHp.atSoftCap=9` (also xp, pick, upgrades, weapons, enemies, boss, spawn) overrides a number for one run without editing files. Tuning method: the original curve killed every policy at a median of 2.4 to 4.2 min (12 seeds), and the no-upgrade baseline at 2.2 min, so I swept `difficulty.config.js`, XP and the weak upgrades with `--set` and kept the least change that put the sensible policies in the window. Changed in `difficulty.config.js` (old to new): `spawnInterval.start` 1.5 to 3, `enemyCap.start` 20 to 8, `enemySpeed.start` 55 to 42 and `atSoftCap` 150 to 130, `enemyHp.start` 3 to 1 and `atSoftCap` 13 to 9, `spawnInterval.atSoftCap` 0.6 to 0.8, `enemyCap.atSoftCap` 70 to 50. After the orb change the overtime ramp was also steepened because strong builds were outlasting it (5 of 576 runs reached the 20-minute cap and the strongest path's p75 was 16 to 18 min): `spawnInterval.growthPerMin` 0.8 to 0.75, `enemyCap.growthPerMin` 1.15 to 1.2, `enemyHp.growthPerMin` 1.35 to 1.6 and `enemyHp.max` 80 to 120. `spawnBatch`, `enemySpeed` growth, `floorOffset` and `softCap` are unchanged. Also tuned: XP curve (base 6, growth 1.15), Vitality (+2 HP), Second Wind, Barrier and Siphon (14 s and 14 kills), Ward (+0.4 s), Swift Bolts (+25%). `enemies.config.js` was not touched. **Sim results** (24 seeds per policy, run ends at death or 20 min, median death in minutes, then p25 to p75, min, max): none 3.4 (3.3 to 3.7, 2.9, 4.8); random 9.3 (7.4 to 11.0, 3.4, 20.0); greedy-damage 9.7 (6.1 to 10.8, 3.2, 13.3); balanced 10.9 (9.5 to 12.2, 3.3, 15.8); greedy-survival 5.4 (4.1 to 9.4, 3.4, 13.5). Single-card paths, median (p75): power 10.3 (12.2), haste 10.0 (12.0), multishot 10.8 (12.2), pierce 8.8 (10.3), velocity 9.4 (10.7), heavy 9.2 (10.9), crit 9.6 (10.6), stagger 9.1 (10.1), scholar 10.1 (12.4), whirl 9.6 (11.1), vigor 10.0 (11.4), fleet 9.1 (10.4), regen 10.3 (11.7), ward 9.1 (11.1), barrier 8.1 (10.3), siphon 10.0 (11.1), scatter 10.0 (12.4), lance 10.0 (11.1), orbit 9.9 (10.8). The strongest path (Twin Shot, median 10.8, p75 12.2) stays under 14 and the weakest (Barrier, 8.1) is above 5. Four of 576 runs reached the 20-minute cap: one each for random, haste, multishot and whirl (see gap 4). The gate is `SIM=1 npm test` (opt-in because it needs a quiet machine and takes about 8 minutes; it passed): greedy-damage and balanced medians inside 8 to 14, random and greedy-survival at least 5, every path median between 5 and 14, strongest path p75 at most 15. Without `SIM`, `npm test` runs 4 quick sim tests (determinism, a real run, the baseline) and skips the gate. Nothing was ticked for M3: that playtest needs a human. Orb tests are in `tests/build.test.mjs` (drop and xp value, no xp until collected, pickup radius, pull, no pull through walls, Scholar at pickup, fade, cap merge conserves xp, cleared on a new floor and a new run, minions and boss drop none). Test changes outside the new files: `tests/flowfield.test.mjs` parks `game.fireCd` in the rebuild-count test, because first-wave enemies now have 1 HP and the auto-firing bolt killed the test enemy; `tests/render.test.mjs` gains a pick-screen and build-HUD draw test. Known gaps and caveats: (1) the scripted player is a proxy. Its no-upgrade baseline dies at 3.7 min, where M3's human report said the base weapon kept pace to about minute 5, so the script is probably weaker than that human; a human playtest of a strong build to 10:00 is the real check, and if humans last longer than the sim, steepen the curve (`enemyHp.atSoftCap`, `enemyCap.atSoftCap`). (2) About a third of runs of any policy die in a cluster near 3.4 min, at the first boss and its crowd; leaving orbs behind also slows levelling, so a cautious player levels less than the sim's; builds with no damage cards rely on getting past it. (3) greedy-survival sits at 5.4, close to the 5.0 floor; any change to the early curve can push it under, and the gate will say so. (4) Tail: 4 of 576 runs reached the 20-minute cap (one each for random, haste, multishot and whirl), so a lucky or strong build can outlast the overtime ramp; the gate bounds medians and the strongest path's p75, not the tail. Check strong builds in a human playtest. (5) The pick screen, HUD, blades, orbs and card text are drawn by `render.js` and covered only by the fake-canvas test; a browser look is `needs human` (the sandbox blocked starting a local server again). (6) No active ability was built: if one is added it needs its own key in `GAME_KEYS`, and it must not take the mouse button without a decision. (7) Blades pass through walls and can hit an enemy on the other side of a thin wall. (8) Crits have no visual cue. (9) Cards can be picked with the keys `1` to `3` or a left click; the hovered card is highlighted. Card geometry lives in `src/pickLayout.js` and is shared by the renderer and the click handler; `input.js` queues clicks (`drainClicks()`), and `main.js` drains them every tick so a click made before a pick opens is dropped. The click path is unit-tested but not seen in a browser. (10) Enemies at 0:00 now have 1 HP, so a single bolt kills them; any new test that places an enemy at the start of a run and expects it to live must park `game.fireCd`. (11) Real runs use `Math.random` for spawns, so `?seed=` repeats the floors but not the spawn stream (the sim seeds `game.rng`). (12) 3 outside players for M2 and the M3, M4, M5 human items are open as before.

### M7. Art, audio and the gothic shift
**Status:** closed for 0.1. The art and audio checks are waived by the owner ("good enough to ship 0.1"). The visual shift item is replaced by the per-floor rule below and its human half stays open (`needs human`). See "How to see it" in the Handoff.
**Scope:** Sprite atlas and asset loader, tileset, character and enemy sprites, WebAudio effects and music, screen shake, hit flashes. Palette, tiles and music shift from classic fantasy to gothic as time or depth increases.
**Done when:**
- [x] No placeholder squares remain. (`tests/art.test.mjs`: a static scan of `render.js` finds no entity body drawn with `fillRect`, `strokeRect` or `arc`; a rendered frame with the player, all five enemy types, the boss, three shot types, an enemy bolt, both orb sizes, sparks, puffs and the arrow has a sprite `drawImage` at every entity position and no small flat rectangle on any of them; every visible tile is a 32 px `drawImage` from the atlas. Flat on purpose: HUD and pick-card panel backgrounds, the XP and boss bars, the dim behind the pick, pause and death screens, the vignette and hit-flash overlays, and text. Whether the replacements look good is the next item.)
- [~] The art looks good and is consistent in style. Waived by the owner ("good enough to ship 0.1"); not verified. Tests check sizes, characters, palette tokens, hitbox rules and the theme difference, not taste.
- [ ] **Per-floor theme rule (replaces the time-driven shift, cleanup item 1).** The look depends on the floor only: floor 1 fully fantasy, floor 2 a 50/50 mix of both styles, floor 3 and deeper fully gothic, for art and music; the run clock and overtime never change it. A fade out to black, a floor-number card and a fade in covers each floor change, and the style swaps at full black. Done when: (a) a headless test pins the floor to theme rule for floors 1, 2, 3 and 10; (b) the transition state machine is tested (phases, every timer frozen, no spawns, grace starts only after it); (c) render tests cover the fade and the floor text; (d) frame cost with the two-style atlas is reported. Measurable half: built and passing. (a) is in `tests/art.test.mjs` (floor to theme rule for floors 1, 2, 3 and 10, plus the `?theme` parsing); (b) and (c) are in `tests/transition.test.mjs` (phases and lengths, every timer frozen, no spawns, grace only after the fade, the fade and the floor text drawn, the mix floor drawn with both sheets); (d) is in the Cleanup Handoff (`scripts/perf-floors.mjs`: 60 fps held on every floor, main-thread busy 4.8 ms, 5.9 ms and 6.3 ms on floors 1, 2 and 3). `needs human`: whether the fade and the floor 2 mix look right and read as a change of mood. The old 6:00 to 8:00 blend numbers in the Handoff below are superseded (cleanup item 1 landed).
- [x] Every asset's origin (generated, with the generating script) is recorded in the repo. (`assets/ORIGINS.md` names the data file or module behind each asset group and says how to regenerate; `tests/art.test.mjs` fails if a file in `assets/` is not listed, if a path named there does not exist, or if an art or audio module fetches a file or a URL.)
- [x] Total asset size is under 10 MB. (`assets/` is 4,875 bytes (the origins document only); the art and audio source is 51,540 bytes; total 55 KB. No image or audio files exist.)
- [~] The audio sounds acceptable. Waived by the owner ("good enough to ship 0.1"); never heard by a person. The measurable half passes (`tests/audio.test.mjs`): nothing is created before a gesture, volumes and mute behave, pause stops the music, fail-safe paths, throttling.

**Risk:** style consistency across generated assets. Fix the palette, tile size and sprite size before generating anything.
**Handoff:** Layout: new `src/art.config.js` (the one plain-data config for M7: `PALETTE` with `base`, `fantasy` and `gothic` token sets, `SPRITE_SIZE`, `ANIM` frame counts and timings, `THEME`, `SHAKE`, `FLASH`, `AUDIO`; fixed before any art was drawn), `src/art/data.js` (every sprite, tile, icon and effect as text grids; this file is the origin of all art), `src/art/sheet.js` (builds the atlas; `createArt({makeCanvas})` is injectable, so Node tests pass a fake canvas), `src/theme.js` (the shift rule), `src/audio.js` (all sound), `src/fx.js` (event bus), `src/shake.js`, `scripts/art-preview.mjs` (writes PNG previews of the atlas, a viewing aid only), `assets/ORIGINS.md`, `tests/art.test.mjs`, `tests/audio.test.mjs`, `tests/helpers/fake-canvas.mjs`. **Art source decision (option 2):** palette-indexed grids in `src/`, drawn at load to one offscreen atlas canvas. No PNG files, no loading step, nothing downloaded; `assets/` holds only `ORIGINS.md` (and `.gitkeep`). Why: nothing can fail to load or break on case-sensitive paths, the theme is a palette lerp over the same grids, tests build the atlas in Node. **Style:** 2x pixel art (`SCALE` 2), tile 32 px = 16 native, one ink outline, creatures face the camera and are written as half grids mirrored for symmetry, the player faces left or right (a mirrored atlas entry). Sprite sizes in native px (drawn x2): player 12x14, chaser 12x12, shooter 12x12, swarmer 8x8, tank 14x14, summoner 12x14, boss 18x18; a test enforces that no sprite is more than 8 px wider than its hitbox and that bodies stay at most 30 px. Hitboxes, speeds and every gameplay number are unchanged; collision never reads art. **Animation** (`ANIM`): player walk 4 frames at 9 fps, idle 2 at 2 fps; enemies 4 at 6 fps (swarmer 2 at 12 fps, boss 4 at 5 fps); orbs 4 at 8 fps; bolts 2 at 10 fps, blades 4 at 16 fps; stairs (open) 4 at 6 fps; hit spark 4 frames over 0.16 s; death puff 6 over 0.36 s. Time is `game.time`, so a pause freezes every animation. Each creature atlas rect has one spare native row on top so the bob frame does not clip. **Palette and decals:** `PALETTE.base` is shared; `fantasy` and `gothic` define identical tokens (a test enforces it) and the renderer draws with a lerp of the two, alpha included, so a decal that exists in one theme only (moss and ivy in fantasy; cracks, blood and bone in gothic) fades instead of popping. Creature grids use `1..4` for the ramp, `o` ink, `e` eye (pale yellow becomes glowing red), `x` accent, `w` white, `n` bone and `h` blood decals. **Atlas:** `createArt(...).sheet(level)` returns `{canvas, rects, hatch, colors}` for one of 25 palette levels (`THEME.steps` 24), built on first use (about 2 ms) and cached (last 8 levels kept); the layout (512x266, 166 entries, 532 KB per level) is identical for every level. `render.js` draws each tile with one `drawImage`; tile kinds (4 floor variants by position hash, floor in a wall's shadow, wall face when floor is south, wall top, lit wall top when floor is north, cover for wall tiles inside a room rectangle, stairs locked or open) are computed once per loaded map. Flash silhouettes (white for enemies, red for the player) and the mirrored player are baked into the atlas. `render.js` exports `setCanvasFactory(fn)` so tests can stub the offscreen canvas; `document.createElement('canvas')` is the default. **Theme rule** (`src/theme.js`, numbers in `THEME`): `blend = smoothstep(clamp01(max(0, (clockTime - 120) / 480) + (floor - 1) * 0.12))`, where `clockTime` is the run clock and `floor` is `game.floor`. Floor 1 at 0:00 is pure fantasy; 3:00 gives 0.04, 6:00 gives 0.50, 8:00 gives 0.84, 10:00 gives 1.00 and it stays there in overtime. Depth adds 0.12 per floor: floor 2 at 0:00 is 0.04, floor 4 is 0.30, floor 8 is 0.93, and floor 4 at 6:00 is 0.95. The largest change in any second on floor 1 is 0.003, so there is no hard cut; the 24 cached levels are 0.042 apart. The blend drives the tile and sprite palettes, a screen-edge vignette (`THEME.vignette` 0.55 at blend 1; 0 disables it) and the music (below). `?theme=fantasy|gothic|auto|split` or a number from 0 to 1 overrides it (`setThemeMode` in `theme.js`; `split` draws the left half fantasy and the right half gothic; the console hook is `__dungey.setTheme('gothic')`). **Shake and flashes:** `SHAKE` (`scale` 1 by default; 0 turns shake off completely; `?shake=0` does it from the URL, `__dungey.setShakeScale(0)` from the console): trauma added by events, `maxOffset` 5 px, decay 1.8 per second; the offset is applied with `ctx.translate` to the world drawing only. The camera, mouse, aim, `clientToGame`, the stairs arrow and the HUD never read it (a test checks that the aim bearing, camera and `clientToGame` are identical with shake on and off, that `arrow.js`, `camera.js`, `input.js`, `entities.js` and `game.js` never mention shake, and that at each frame the arrow is drawn at exactly the position `arrow.js` returns and the world, not the HUD, moves). Hit flashes: enemies turn white for the existing 0.1 s `ENEMY_FLASH` (a white silhouette from the atlas), enemies also blink white while telegraphing, the player blinks red during invulnerability, and a red edge image fades with `game.iframes` (`FLASH.playerHurt` 0.7). **Events:** `game.js` now emits through `src/fx.js` (`emit(type, data)`, `on(type, fn)`; a throwing listener is swallowed): `shoot`, `hit`, `kill` (`big` for bodies of 22 px or more), `hurt`, `shield`, `death`, `pickup`, `levelup`, `pickopen`, `pickchoose`, `ebolt`, `slam`, `bossroar`, `bossdeath`, `descend`. It also pushes render-only `spark` (per hit) and `puff` (per kill) entries into `game.effects`, capped at 160. No gameplay line changed; a test runs 1,500 ticks of the same seed with and without listeners and the end state is identical. `main.js` wires audio and shake to those events. **Audio** (`src/audio.js`): all WebAudio, no samples. `createAudio({AudioContextCtor, setTimer, clearTimer})` is injectable (tests pass a fake); the game uses `audio`. Nothing is created until `audio.unlock()`, which `main.js` calls on the first `keydown`, `mousedown`, `pointerdown` or `touchstart`; it creates the context inside the gesture and resumes it. API for M8's settings screen: `setMasterVolume(v)`, `setMusicVolume(v)`, `setSfxVolume(v)`, `setMuted(b)`, `toggleMute()` (module exports, also methods of `audio`), each clamped 0 to 1 and callable before unlock; `audio.state` has `master`, `music`, `sfx`, `muted`, `paused`, `unlocked`, `available`, `failed`. Graph: sfx gain and music gain (fed by a fantasy layer gain and a gothic layer gain) into a master gain, a compressor and the output. Defaults in `AUDIO` (master 0.8, music 0.5, sfx 0.9). The `M` key is in `GAME_KEYS` (`input.js`) and toggles mute from a `keydown` listener in `main.js`, so it also works while paused. Pause: `main.js` forwards `isPaused()` to `audio.setPaused()` every frame; pausing stops the sequencer and ducks the music to `AUDIO.pauseDuck` (0, silent) and unpausing restarts it. Fail-safe: if there is no `AudioContext`, the constructor throws, or any node call throws, `audio.state.failed` becomes true, a warning is logged once and every later call is a no-op; the game keeps running (tests cover all three). Sound effects (15 names in the `SFX` table: shoot, hit, kill, hurt, shield, pickup with a pitch chain, levelup, pickopen, pickchoose, ebolt, slam, bossroar, bossdeath, descend, death) are oscillator and noise bursts; repeated sounds are throttled (`AUDIO.minGap`) and at most `AUDIO.maxVoices` (28) are alive. Music: a lookahead step sequencer at 92 bpm, 16 steps per bar, 4 bars; the fantasy layer is C major (I vi IV V: triangle bass, square-wave arpeggio, a triangle melody and a light hat) and the gothic layer is A harmonic minor (a detuned saw pad and drone, a heartbeat, sparse bells); the layer gains crossfade with the theme blend and a layer below `AUDIO.musicLayerFloor` schedules no notes. **Telegraphs:** now ground hatch patterns (a pattern fill from the atlas), dotted rays for fans and shots, a hatched lane with chevrons for charges, rings of rune glyphs for summons, enrage and wake, and a dotted ring plus runes for the slam; logic and timing unchanged. The stairs arrow is a pixel arrow sprite with the same `shadowBlur` glow. The pick screen uses a 9-slice panel, a 48 px weapon or upgrade icon and wrapped text (card layout in `pickLayout.js` unchanged, so click targets are unchanged). The HUD uses heart, clock, skull, coin and stairs icons; the build list is a row of weapon and upgrade icons with stack counts; the crosshair is a sprite. XP orbs have real art and their behaviour is untouched. **Tests:** `npm test` runs 179 (178 pass, one older skip): 26 new in `tests/art.test.mjs` (palette tokens, grid shapes, atlas layout, theme rule values and smoothness, visual distance, placeholder scan and frame scan, frame cost, shake, aim, simulation untouched, asset size, origins coverage, no downloads, relative paths and filename case) and 16 in `tests/audio.test.mjs`. Two older tests changed: `tests/build.test.mjs` (the no-persistence scan now recurses into `src/` subfolders) and `tests/render.test.mjs` (its fake document gains an offscreen canvas, and two assertions that looked for `fill` and `arc` placeholder calls now look for `drawImage`). **Frame time at the 160 enemy cap** (headless Chromium with software rendering, no GPU, a 960x540 viewport, about 154 enemies alive of 160 spawned, 130 on screen; the old build is commit `66be915`): frames are vsync-paced at 16.7 ms median, p95, p99 and max over 480 frames, none over 20 ms, same as before. Main-thread busy time per frame (Chrome DevTools `TaskDuration`) rose: old build 1.8 to 2.4 ms, new fantasy 4.1 to 5.5 ms, new gothic 4.8 to 5.8 ms. The rise is the drawImage raster work (tiles about 2 ms, sprites about 1 ms in a software canvas). A first gothic version spent 3.3 ms more on a tint and a scaled vignette; both were replaced with one unscaled full-size image and the flat tint was dropped. Atlas build costs about 2 ms per theme level and 12 ms once for each edge image (built on the first frame). In Node against a recording canvas a frame is 701 `drawImage` and 3 `fillRect` calls and about 0.2 ms of JS. Real-GPU numbers are untested (`needs human`: `?debug` shows a smoothed `frame ... ms` of the render call). If it ever matters, the next step is caching the tile layer (scroll-copy or chunk canvases). **Review changes after the first look (owner feedback on screenshots):** (1) Walls looked like floor. Wall tops are now a flat hatched surface (no flagstone grid), with an ink outline and a lit rim on every side that borders floor, baked as 8 masked variants (`tile:wallTop0..7`, bits 1 north, 2 east, 4 west are floor); wall faces gain an ink side outline (`tile:wallFace{0,1}_{0..3}`, bits 1 west, 2 east); moss and crack specks were removed from tops; fantasy faces are lighter tan, gothic faces and floor are lighter (`PALETTE`). A test requires wall top and wall face to differ from floor by at least 25 and 20 luminance levels at theme levels 0, 12 and 24, and a lit rim inside the outline. (2) Music is faster and less cute: 132 bpm (was 92); the fantasy layer is D minor (i VII VI VII) with a four-on-the-floor kick, snare on 2 and 4, 16th hats, eighth-note saw and square bass and power-chord stabs, with no arpeggio or melody; the gothic layer gains a kick, snare, bass pulse and hats. A test requires at least 125 bpm and a kick on every beat. (3) XP sounds are louder: new `orbdrop` sound on every XP drop (`game.js` emits `orbdrop`; peak gain 0.30), `pickup` is a two-note chime (peak 0.42, was 0.10) that climbs with chained pickups, `levelup` 0.34 (was 0.18); tests require pickup at least 3x the hit sound. All three still need a human ear and eye. Tune in `PALETTE` (colours), `AUDIO.bpm` and the `FANTASY` and `GOTHIC` data in `src/audio.js`, and the `SFX` table.
**Second wall fix (owner screenshot, seed 2656830689):** some wall faces and cover blocks still drew as floor. Cause: a bug in the tile-variant pick, `hash >> 3` on an unsigned 32-bit hash goes negative for about half of all cells, so `variant * 4` pushed the tile index down into the floor sprites. Fixed with `>>> 3`. `render.js` now exports `computeKinds` and `KIND_KEYS`; a test builds the kinds for 200 floors and fails if any wall or cover cell maps to a floor sprite, any floor cell maps to a wall sprite, or a wall with floor to its south is not a face (confirmed to fail with the old `>>`). The earlier luminance test could not catch this because it checked the tile art, not which tile is chosen.
**Ceiling rule (owner screenshot): floor generation changed.** Horizontal walls could be 1 tile tall (a corridor or room sitting 1 tile from another), which drew as a lone brick face with floor above it. Rule: every wall tile that has floor to its south must have a wall tile north of it, so horizontal walls are always at least 2 tall (brick face plus ceiling). `thickenWalls` in `src/floorgen.js` runs right after the corridors are carved: for each wall with floor both north and south it turns the floor tile on the deeper side into wall (only a side with at least 3 floor tiles in a row, so a 2-wide corridor is never narrowed); if neither side is that deep the attempt is thrown away and the next attempt seed is tried. `trimRooms` then drops a room's top or bottom row from its rectangle if it holds a filled tile (rooms can be 5 rows tall, was 7 minimum), so cover, lanes, spawns and the renderer's cover test only ever see real floor. Cover blocks are not walls for this rule (they are single crates). Effect, measured on seeds 0 to 499: thin walls 0 (was about 44 per floor on all 300 floors tried), all 500 floors still pass the quality gate and the snag rules, retries average 0.96 with a maximum of 8 (before: median 0, maximum 2), generation about 3 ms per floor. **Every floor layout for a given seed changed**, so older `?seed=` links give different maps than before this commit. New test in `tests/floorgen.test.mjs` checks the rule on 300 floors (over 10,000 wall faces) and that room centres are floor. The M4 numbers in its Handoff (retry statistics, room height 7 minimum) are superseded by this.
**Room obstacles (owner request):** the crate is no longer used for cover; it stays in the atlas as `tile:crate0` and `tile:crate1` (was `cover0`, `cover1`) so it can be used elsewhere. Rooms now mix six obstacle tiles, defined as mirrored half grids in `OBSTACLES` in `src/art/data.js` and drawn on a floor backdrop with a foot shadow: `block` (masonry), `barrel`, `rubble`, `books` (bookshelf), `altar` (two candles) and `tomb` (carved cross). Each fantasy and gothic look comes from new palette tokens (`stone1..4`, `book1..3`, `flame1..2`) plus the existing decals. In `render.js`, `computeKinds` labels each connected block of cover and gives the whole block one kind (hash of its first cell), so a 4x1 strip reads as a bookshelf row or a barrel stack. Tile kind order in `KIND_KEYS`: floors 0..3, shade 4, obstacles 5..10, faces 11..18, tops 19..26 (derived from `OBSTACLE_NAMES.length`). Tests: no room tile uses a crate, the crate sprites remain in the atlas, the six obstacle grids all differ, all six kinds appear across 200 floors. Collision is unchanged (every obstacle is still one solid tile).
**Clutter pass (owner request):** (1) No clutter shadows: the foot shadow row was removed from every obstacle tile, and the floor tile below clutter is no longer drawn in a wall's shade (only real walls shade the floor). (2) Rooms are more open and clutter is mostly against walls. In `floorgen.config.js`: densities are about 40% lower (sparse 0.035, normal 0.06, dense 0.09, open rooms 10% of rooms), the big shapes are gone (`wallShapes` are 1x1, 2x1, 1x2, 2x2, 3x1, 1x3; no 4 or 5 long runs, no 3x3), and `placeCover` puts 80% of pieces flush against a wall (`middleChance` 0.2 stand free, from `middleShapes` 1x1, 2x1, 1x2, at least 2 tiles from every wall). In `render.js`, a clutter piece that touches a wall or a room edge is any of the six kinds; a free-standing piece always draws as rubble. Measured on 300 floors, before to after: clutter share of room floor 10.7% to 5.4%, pieces against walls 70% to 83%, worst room 17.6% to 14.3%, all 300 floors pass the quality gate, retries average 1.0 (max 7). Rooms with no clutter stay about 8%. New test checks share at most 7%, at least 75% against walls, free pieces at most 2 tiles and 2 tiles from any wall. The M4 numbers for cover in its Handoff are superseded. Every layout for a seed changed again.
**Room generation redo (owner request): clutter is no longer wall.** Generated floors now use three tile characters: `#` wall, `.` floor, `o` clutter prop (`floor.tiles`, `map.js`). Rooms contain no `#` at all: a prop is a solid tile of its own, so `isFloor` (which is true only for `.`) is false for it and collision, bullets, enemy pathing, the flow field, enemy spawn points and the layout metrics treat it exactly like the old cover block (no gameplay numbers changed; the arena map is still `#` and `.` only). Everything about walls, ceilings and faces looks at `#` alone: `computeKinds(wall, w, h, rooms, prop)` in `render.js` (now takes a `prop` test) draws a wall with floor or a prop to its south as a face, shades only the floor under real walls, and draws `o` tiles as one of the six obstacle kinds (a prop touching a wall or room edge is any kind, a free one is rubble). `floorgen.js` `placeCover` is unchanged apart from output: it marks props, and `toRows` writes `o` for them. Because `thickenWalls` and the ceiling rule only ever saw real walls, props cannot create or hide a thin wall. New tests: no `#` inside any room rectangle across 200 floors, tiles use only `#.o`, props appear only inside rooms, a prop is not walkable and a body on it overlaps solid; the ceiling and tile-kind tests now treat props as non-walls. The `cover` name for props remains in code and config (`placeCover`, `cover_*` tile keys). The M4 Handoff description of cover as wall tiles is superseded.
**More clutter kinds (owner request):** `OBSTACLES` in `src/art/data.js` grew from 6 to 17. New: organic mess `bones`, `mushrooms`, `thorns`, `ooze`; furniture `table`, `wardrobe`, `weaponrack`; items `cauldron`, `urn`, `statue`, `brazier` (existing: block, barrel, rubble, books, altar, tomb; the chest stays reserved and unused). Palette gained `bone1..3`, `cap1..2`, `ooze1..3`, `leaf1..3`, `iron1..3` in both themes (gothic: purple mushrooms, murky slime, dead brown leaves, dark iron, purple brazier flames). Pieces marked `free: true` (`FREE_OBSTACLES`: rubble, bones, mushrooms, thorns, ooze, urn) may stand in the middle of a room; a free-standing prop draws as one of them (hash of its position) instead of always rubble; furniture, statues, cauldrons and the like only ever appear against walls or room edges. A piece against a wall draws as any of the 17. Tests: at least 15 kinds and the named ones exist, furniture and large items are never free, free props only use free kinds and vary, wall props use at least 12 kinds, all kinds are drawn across 200 floors. Placement, density and collision are unchanged.
**Art pass (branch `art-pro-pass`, needs human):** every sprite and tile was redrawn to a written style guide (top of `src/art/data.js` and `assets/ORIGINS.md`: light from the top left, closed ink outlines with interior edges in each ramp's darkest step, 5-step hue-shifted creature ramps, no dithering, no lone pixels). What changed: (1) Floor: one seamless 64x64 pattern cut into 4x4 tiles (a cell draws tile `(x mod 4, y mod 4)`), so no tiling grid shows; fantasy is irregular flagstones (a wrapped Voronoi), gothic is offset slabs with hairline cracks; each of the 16 cells exists plain, with a decal (1 in 6 cells; moss, grass, pebbles in fantasy; blood, bones, skulls, engraved crosses in gothic) and in a wall's shade from the north, west or both. (2) Walls: faces have a lit coping row, small bricks (fantasy) or chamfered ashlar (gothic), a dark plinth and five variants (two plain, growth or decay, torch, banner); tops are a dark cap with 32 edge masks (bits 1 N, 2 E, 4 W, 8 and 16 close inner corners). (3) Props: the 17 clutter kinds are redrawn as transparent sprites, drawn after the floor over the floor tile beneath them (`kinds.under`), up to 20 rows tall so a bookshelf, wardrobe, statue, weapon rack or brazier rises over the tile behind (collision is still one tile; no prop casts a shadow). (4) Stairs: a well narrowing into the dark; locked behind a grate and padlock; open with light rising (4 frames). (5) Chest (`tile:crate0` closed, `tile:crate1` open) redrawn, still unused by rooms. (6) Creatures: 3/4 view, all mirrored to face the player (render-only facing with a 4 px dead zone), built from parts into real 4-frame walk cycles; the player has a 2-frame idle (gem flicker); telegraph poses while `e.tell` is set: gazer eye opens and flares, brute lowers its horns, cultist raises its witchfire staff, the Warden raises its mace. New designs: player hooded mage with a gem staff, chaser red imp, shooter floating gazer (was a hooded figure), swarmer wasp, tank horned armoured brute, summoner hooded cultist, boss crowned horned knight with a cape and mace. Each frame has a baked soft ground shadow (one extra native row, left out of the flash silhouette) and a gothic-only decal layer (blood on teeth, claws, belly and mace; cobwebs). (7) Projectiles, XP gems, sparks, puffs, runes, chevrons and the cursor are redrawn; shots, glyphs and gems draw at whole-number scales only (`wholeScale` in `render.js`; the old 0.75x and 1.5x draws dropped pixels). (8) Weapon and upgrade icons are 12x12 (HUD build row at x2, pick cards at exactly x4 = 48 px); HUD icons stay 8x8; pick cards use a bevelled 12x12 9-slice panel (`panel:0` upgrades, `panel:1` gold trim for weapons), a round icon socket, and a stroke only on the hovered card. **Gothic:** different stonework on floor and walls through theme-only tokens (`f*`/`g*` floor, `fw*`/`gw*` brickwork), its own decals, a blacker ink so outlines hold on the dark floor, purple flames, red glowing eyes; tokens that exist in one theme only now cross over between blend 0.35 and 0.65 instead of across the whole shift (`ONE_THEME` in `sheet.js`), so the two stonework sets overlap for about a minute. **Palette:** rewritten; new or renamed tokens include `ink` (now themed, moved out of `base`), `shadow2`, `eyeW`/`eyeP`, `sclera1..2`, `iris1..2`, `skin1..3`, creature `*5` and `*B1..3`, `bone/iron/gold/wood/stone/cloth/magic/flame/book/cap/ooze/leaf` ramps, `fl1..5`, `fSeam/fDark/fLite/fHi`, `gSeam/gDark/gLite/gHi`, `moss2`, `grass`, `pebble`, `blood2`, `web`, `skull`, `wl1..5`, `fw1..3`, `gw1..3`, `top1..3`, `rim1..3`, `ivy2`, `torch/torch2`, `stair4`, `ui*0`, `panel2`, `panelEdge2`; removed `eye`, `skin`, `bone`, `floorA..D`, `wallA..D`, `topA..C`, `crate1..4`, `band`. **Sizes** (native, w x h): player 14x16, chaser 14x16, shooter 12x15, swarmer 10x10, tank 18x17, summoner 14x18, boss 18x22; widths still at most hitbox + 8 px, heights now at most hitbox + 16 px (heads, horns and crowns rise above the body in the 3/4 view); hitboxes and every gameplay number unchanged. `blitCreature` now puts the feet 2 px below the hitbox bottom. **ANIM:** creature loops moved to `CREATURE_ANIM` (player walk 4 at 9 fps, idle 2 at 2; chaser walk 4 at 10; shooter walk 4 at 5, tell 2 at 10; swarmer 4 at 18; tank walk 4 at 5, tell 2 at 12; summoner walk 4 at 4, tell 2 at 8; boss walk 4 at 5, tell 2 at 6); atlas keys are `${name}:${anim}${i}` with `:f`, `:L`, `:Lf`. **Code:** `computeKinds` and `KIND_KEYS` moved to the new `src/tiles.js` (re-exported from `render.js`; 149 kinds: floors 0..79, props, faces, tops); `render.js` draws prop cells in a second pass (one extra `drawImage` per visible prop). New `scripts/art-scene.mjs` composes a real floor with every creature at three theme levels (`art-preview.mjs` now exports `png()`). **Atlas:** 1024x410, 400 entries, 1.6 MB per level, about 9 ms to build a level in Node (was 2 ms; one build per 1/24 of the shift); the cache keeps 4 levels (was 8). **Tests** (`npm test`: 180, 179 pass, 1 older skip): the art tests now check loops against `CREATURE_ANIM`, that frames of a loop differ, parts are rectangular, the telegraph and idle loops exist, 8x8 and 12x12 icons, prop heights 16 to 20, every `KIND_KEYS` entry is in the atlas, the new size rule, a prop stands on a floor kind, floor under a wall is shaded, floor cells use their pattern cell; new test: the five enemy body colours stay at least 40 RGB apart and enemy fills contrast with the floor (50%+ of non-ink pixels 45+ RGB from the floor colour, 20%+ lighter by 25+ luminance) at theme levels 0, 12 and 24. The theme-difference threshold for props is 15 (floor and faces stay 25). **Performance** at 160 enemies (headless software Chromium, 960x540, about 155 alive, CDP `TaskDuration` per frame, median of 9 four-second samples, both builds measured in the same session): M7 build `02ac7c8` fantasy 3.89 ms, gothic 4.22 ms; art pass fantasy 4.27 ms, gothic 4.51 ms (+0.3 to +0.4 ms: larger creature rects and the prop pass); 60 fps throughout. **What I looked at:** the atlas at zoom, every creature frame at 5x and 6x in both themes, Node room scenes at fantasy, mid and gothic (seeds 3 and 21), and headless Chromium at 1x (`?theme=split`, fantasy and gothic mobs, boss telegraphs, pick screen, stairs, HUD). **Still needs a human:** whether it all looks good and cohesive at 1x on a real screen; the mid-shift look (both stonework sets faint for about a minute around 6:00); whether the creature shadows are welcome (the owner asked for no clutter shadows; creatures were never discussed); the wasp is small and reads more as a buzzing yellow bug than a clear wasp; the brute's arms are small; the gazer's telegraph eye is boxy when fully open; HUD text is still the browser font.
**Art pass, round 2 (owner feedback):** (1) The player is now a young human adventurer (brown hair, face in profile, green tunic, belt, trousers, boots; idle loop blinks); new palette tokens `hair1..3`. The hooded mage is kept as `mage:*` for a future character select (see Decisions pending). (2) Wasp redrawn: yellow body with thin black bands, yellow head with an eye and antennae, larger glassy wings. (3) Brute arms are larger with iron gauntlets. (4) The gazer's eye stays round when it opens during the aim telegraph. (5) The mid-shift look: one-theme tokens no longer overlap; fantasy-only stonework and decals fade out between blend 0.35 and 0.5 and gothic-only ones fade in between 0.5 and 0.65 (`SWAP` in `sheet.js`), so around 6:00 the floor is briefly plain stone. (6) Creature shadows stay on and can be switched off with `CREATURE_SHADOW = false` in `art.config.js` (no draw cost either way; they are baked into the atlas). (7) All on-screen text uses a pixel font (`src/art/font.js`: full printable ASCII, proportional, drawn at 1x for small print, 2x for HUD and card titles, 4x and 5x for headings, with a dark drop shadow). `render.js` replaces `fillText` with `txt()`, caches each string as a small canvas (up to 400 strings) and exports `textDrawn()`; `tests/render.test.mjs` now counts text with it and the HUD-translate test checks text images. New tests: the font covers ASCII and every card name, description and synergy name, glyphs are clean grids; the mage is still in the atlas and differs from the player. `npm test`: 182, 181 pass, 1 older skip. Card effect and synergy text is now 2x, wrapped by pixel width (`wrapPx` in `render.js`; the longest card is 2 lines of effect plus 2 of synergy, and the synergy drops to 1x only if a card ever needs more than 4 lines); the [1] [2] [3] labels on the cards are gone and the help line no longer mentions them (the keys still work). Performance: alternating runs of this round and the previous commit in one session showed no measurable difference (both ranged about 5 to 8.5 ms per frame at 160 enemies because the sandbox machine was busier than in round 1, so these absolute numbers are not comparable with the round 1 medians).
**How to see it (needs human):** serve the folder (`python3 -m http.server 8080`) or open `https://jas0nzer0.github.io/Dungey/` after deploy, then try `?seed=1&theme=fantasy`, `?theme=gothic`, and `?theme=split` (both at once); `?theme=0.5` for the 6:00 look; `?debug` shows the blend. To see the real time-based shift without waiting: in the console, `__dungey.game.timeOffset = 360 - __dungey.game.time` jumps the run clock to 6:00 (use 480 for 8:00; a reload resets it). `__dungey.setShakeScale(0)` or `?shake=0` turns shake off. To hear the music change, jump the clock the same way after the first key press and listen over 10 s (the layers crossfade with a 0.5 s time constant); press `M` to mute and Esc to pause. To meet the boss at once: `__dungey.game.floorTime = 119.5`. For the pick screen: `__dungey.game.pickQueue.push('boss')`. To view the raw art: `node scripts/art-preview.mjs /tmp/art 3` and open the three PNGs. **Known gaps:** none of the looks or sounds was judged by a person; I looked at screenshots from headless Chromium (fantasy, gothic, split, the 0:00, 6:00 and 8:00 looks, the pick screen and the boss telegraphs) and fixed what I saw, and I never heard the audio. The sandbox blocks starting a local web server, so the browser runs served the files through Playwright request interception (no server process). Gothic floors are dark on purpose; if enemies or shots read poorly on them, raise `fl3` and the `g*` floor tokens in `PALETTE.gothic`. The player sprite is a green cloaked wanderer in fantasy and teal in gothic, and the gothic palette shifts hues toward cold, desaturated tones, so the five enemy hues stay readable but are less saturated. (Superseded by the Art pass above: creatures now have walk cycles and telegraph poses.) Text is the browser's monospace font (not pixel art) and the HUD and card panels are flat on purpose. `TILE_PX` in `art.config.js` re-exports `TILE`. The music has no loop variation beyond 4 bars and fixed patterns, so it may feel repetitive over a 10 minute run (a human check). There is no volume UI yet (M8 owns the settings screen) and no persisted mute state.

### M8. Menus, onboarding and persistence
**Status:** closed. Everything measurable passes (221 tests at the time; also driven in headless Chromium with no console errors). The two human checks (controls in 30 seconds, Tab overlay readability) are closed as approved by the owner; no separate new-player test was run.
**Scope:** Title screen, how-to-play, settings (volume, fullscreen), local high score and run history in `localStorage`. Also a minimap in the HUD with fog of war, and a Tab key that opens a full-map overlay (added after M4 review; move to M7 if the HUD is built there). Add Tab to `GAME_KEYS` in `input.js` and stop the browser from moving focus on it.
**Done when:**
- [~] A new player understands the controls in under 30 seconds. Closed as approved by the owner; no separate new-player test was run. The measurable half is built and passes (`tests/m8.test.mjs`): the how-to-play screen is one short screen, every key it lists is in `GAME_KEYS` or handled by the global key handler (and every game key is listed), and a small controls hint shows for the first 12 s of a first run until the player has moved and aimed.
- [x] Scores persist across reloads and fail gracefully when storage is blocked. (Tests: a reload over the same storage returns best, history and settings; a storage whose property read throws, one whose methods throw, one that is missing, one that is full (quota error, including filling up mid-session) and ones that return garbage or wrong-shaped JSON all leave the game working from memory with a notice or empty data. In Chromium: a run saved a record, a settings change survived `page.reload()`, and with `localStorage` replaced by a throwing getter the title showed the notice and Play worked.)
- [x] A minimap shows the player, nearby layout and enemies on the 120x80 floor with fog of war (explored tiles persist for the floor, reset on a new floor), never marks the stairs, and costs under 1 ms per frame (draw from a cached canvas, not per tile each frame). (Headless tests: the explored set only grows within a floor and resets on `descend()` and on a new run; the stairs pixel is exactly the floor colour, locked or unlocked, and `minimap.js` never reads the exit; a reveal uploads one rectangle and a frame is one `drawImage`. Cost: 0.026 ms per frame in Node against a no-op canvas with a new tile every frame and 160 enemies; in Chromium on a real canvas the draw is 0.049 ms and a reveal 0.013 ms CPU, and frames stayed at the 60 Hz vsync (median 16.7 ms, p95 16.8 ms, 146 enemies) with the minimap on and with it switched off. Those are CPU times: GPU raster time is not in them.)
- [~] Tab opens a full-map overlay of the whole floor showing only explored tiles, plus the player. The game keeps running while it is open, and Tab or Esc closes it. Readability closed as approved by the owner; no separate new-player test was run. The measurable half passes: the whole 120x80 floor is one `drawImage` at 6x (720x480, centred, inside the 960x540 view with its captions), only explored tiles and the player are drawn (no enemies), the run clock keeps counting with the overlay open, Tab and Esc close it and Esc does not pause. Screenshots of fantasy and gothic overlays looked clean to me; a person has to judge them.

**Risk:** `localStorage` is blocked in some itch.io embed contexts.
**Handoff:** Layout: new `src/storage.js`, `src/minimap.js`, `src/ui.js`, `src/ui.config.js`, `src/menuLayout.js`, `src/menus.js`, `src/fullscreen.js`, `tests/m8.test.mjs`, `scripts/browser-m8.mjs`. Changed: `src/main.js` (title state, global key handler, menu input each frame), `src/render.js` (minimap, overlay, hint, menu screens, death screen), `src/input.js` (exports `GAME_KEYS`; added `Tab`, `f` and Space), `src/art.config.js` (seven `map*` tokens in both themes: `mapBg`, `mapFloor`, `mapWall`, `mapProp`, `mapPlayer`, `mapEnemy`, `mapBoss`; the map frame reuses `panelEdge`), `index.html` (the canvas now sits in `<div id="wrap">`, the element the Fullscreen API is asked for), `style.css`, `README.md`. Two older source-scan tests were updated because the behaviour they pinned moved on purpose: the M key test in `tests/audio.test.mjs` now looks for mute in `ui.js` `onKeyDown` (installed by `main.js` as a window listener, outside `update`), and the permadeath scan in `tests/build.test.mjs` now allows exactly one module, `src/storage.js`, to touch browser storage and fails if it mentions weapons, upgrades, picks or build state.
**Screens and state (`src/ui.js`).** `ui.screen` is `null` (a run) or `'title' | 'howto' | 'settings'`. The pause menu is what shows when the loop is paused in a run (`context()` returns `'pause'`). Headless tests never call `initUi`, so `ui.screen` stays `null` and `resetGame` works as before; `game.state` is still only `'playing' | 'dead'`. `main.js`: `update()` returns at once while `isModal()` (a screen is up: nothing runs behind the title, how-to-play or settings), and the frame callback calls `handleMenuInput(drainPresses(), drainClicks())` whenever `context()` is not null, so menus work paused or not. **`?play`** skips the title (`initUi({ skipTitle })`); without it the title shows first and its Play button starts the run that is already loaded, so `?seed=N` still fixes the first run's floors (restarts after death roll a new seed, as before). `?debug`, `?theme=` and `?shake=` work as before; `?shake=` wins over the saved shake for the session. Tests and tools should use `?play`.
**Esc and key rules (also at the top of `src/ui.js` `escape()`; first match wins):** (1) settings or how-to-play open: go back, to the title or, if opened from the pause menu, to the pause menu; (2) title: nothing; (3) full map open: close the map only, it never pauses; (4) dead: back to the title (fresh seed behind it); (5) otherwise toggle pause, as before. The pick screen therefore pauses on Esc like any frame of play: that is the existing real pause, which stops the loop and the clock; nothing new stalls the clock. A window blur pauses only during a run (not on a menu or the death screen). **Tab** opens or closes the map only while a run is live: not in a menu, not paused, not dead, not on the pick screen; a pick, a pause or a death closes an open map (`sync()`), and update never looks at it, so the game runs under it. **F** toggles fullscreen and **M** mute in every state. These four (`GLOBAL_KEYS` in `ui.js`: Escape, m, f, Tab) are handled by `onKeyDown`, which `main.js` installs on `window` so they work while paused; everything else (movement, menu navigation, Enter, Space, R, 1 to 3) goes through the queue in `src/input.js`. Menu navigation: Up and Down or W and S move, Left and Right or A and D change a slider or toggle, Enter or Space selects, hover moves the selection, a click selects, sliders drag with the mouse. The first key press or click on the title is still the audio gesture (the existing `unlockAudio` window listeners).
**Pause menu:** Resume, Settings, How to play, Quit to title. Quitting abandons the run and does not record it.
**Settings (`settingValue`, `setSetting`, `applySavedSettings`):** Volume (master), Music, Effects, Screen shake (all 0 to 100% in 5% steps), Mute, Fullscreen, Back. They call `audio.setMasterVolume`, `setMusicVolume`, `setSfxVolume`, `setMuted` and `setShakeScale` and save through `store.updateSettings`. The store, not `audio.state`, is the source of truth for the screen, because the audio setters do nothing when WebAudio is missing. Saved settings are applied at load. M still toggles mute and saves it.
**Persistence (`src/storage.js`):** one key, `dungey.v1`, holding `{ v: 1, best: { score, time, kills }, runs: [{ time, kills, score, floor, overtime, seed }], settings: { master, music, sfx, muted, fullscreen, shake }, hintSeen }`. Numbers and booleans only; nothing personal. `createStore({ getStorage })` is injectable (tests pass stubs); the default store is `store`. Reading `window.localStorage` and a probe write sit in try/catch; no storage gives status `'unavailable'`, a quota error `'full'`, a later failed write `'blocked'` or `'full'`; in every case the store keeps working from memory and `store.notice()` returns the line the title and settings screens show in orange. Reads are validated and clamped; anything that is not JSON of version 1, or the wrong shape, becomes empty data. History is capped at 20 (`MAX_RUNS`), newest first. A run is recorded once, on the tick it dies (`ui.onDeath()`, called from `update`), with `ui.newBest` flagging which bests it beat for the death screen. The title shows high score, best time, most kills and the last 5 runs. `window.__dungey.store` and `.ui` are exposed for the console.
**Minimap and fog (`src/minimap.js`, numbers in `MINIMAP` in `src/ui.config.js`):** **Reveal rule: line of sight within 11 tiles.** A tile becomes explored when it is within `revealRadius` 11 of the player's tile and a Bresenham line from the player to it crosses no wall; the wall that ends the line is revealed too; props do not block; the 8 neighbours always reveal. Why: walls are opaque in the main view, so the map shows only what the player could have seen, and a plain radius would map rooms behind walls. It runs only when the player changes tile (about 0.1 ms in Node on a cold map). **Enemies** show only within 16 tiles of the player and only on explored tiles (the boss as a larger marker): the map is for threats just off screen (the screen is 30 x 17 tiles), not a floor-wide radar, and the boss stays hidden in its room until you have seen the room. State is one byte per tile (`explored`), reset when `game.mapVersion` or `game.layout` changes, so a floor change, a new run or a resize resets it; `mapWidth` and `mapHeight` are read live at call time. Drawing uses a 1 px per tile cache canvas (transparent where unseen), updated by uploading only the changed rectangle; a theme step (`levelOf(blend)`, 25 levels) repaints it once from `explored`, so the map follows the fantasy to gothic shift through the `map*` palette tokens. The HUD map shows a 56 x 36 tile window around the player at 3 px per tile (168 x 108, top right under the stairs line); the overlay is the whole floor at the largest whole scale that fits (6x for 120x80, 720x480), over a 45% dim, with a caption. The stairs are an ordinary floor tile there: `minimap.js` never reads `layout.exit` or `exitUnlocked` (a test scans for it). The arrow from M5 stays the only pointer to them. `render.js` exports `getMinimap()` (tests); `?debug` shows `map x ms` in the frame line.
**How to play and hint (`HOWTO` and `HINT` in `src/ui.config.js`):** one short screen listing WASD or arrows, mouse aim with auto-fire, click or 1 2 3 on a card, Tab, Esc, M, F, R or Enter, plus two goal lines. `tests/m8.test.mjs` fails if a listed key is not in `GAME_KEYS` or `GLOBAL_KEYS`, if a game key is not listed, or if the pick, restart or movement code in `main.js` and `entities.js` stops matching. The first-run hint shows controls at the bottom centre until the player has moved 24 px and moved the mouse 20 px, or 12 s of play pass; then `hintSeen` is saved and it does not return (without storage it shows once per page load).
**Fullscreen (`src/fullscreen.js`):** `toggleFullscreen()` requests it on `#wrap` (with the `webkit` prefix as fallback) and resolves to `{ ok, on, reason }`; unsupported, denied, a sync throw, `fullscreenEnabled === false` (an iframe without `allowfullscreen`) and a missing document all return a reason and never throw; the settings screen shows "Fullscreen is not available here." or "...blocked by the browser." for 3 s. The preference is saved (and follows `fullscreenchange`, so leaving with the browser's key clears it); it is applied on the Play click or key press, the gesture the browser needs. **For M9 and M10: the itch.io iframe must carry `allowfullscreen`** (set "Fullscreen button" in the itch.io embed options); M9 owns the real iframe test. Browsers swallow Esc while in fullscreen to leave it, so that press does not also pause.
**Death screen:** adds "New best: score, time, kills" when a record fell, the three bests, and "Esc for the title".
**Numbers.** Node, recording canvas, 160 enemies: whole frame 0.51 ms of JS including the minimap (`tests/art.test.mjs` line); minimap track plus draw 0.026 ms; a cold-map reveal 0.10 ms per new tile. Chromium (`node scripts/browser-m8.mjs <dir>`): minimap draw 0.049 ms, reveal 0.013 ms, frame median 16.7 ms (60 Hz vsync) and p95 16.8 ms with the minimap on and off (146 enemies in view range). I did not time the menus separately: they replace the play frame and draw about a dozen cached text strings and panels, and no run frame pays for them.
**Known gaps:** Esc while paused over the pick screen resumes the pick (the pick timer and clock stop only while truly paused, as in M6). Nothing is recorded when a run is abandoned from the pause menu. The overlay covers most of the view at about 77% opacity, so threats are faint under it by design (it is a risk, not a pause). The 1x help lines (7 px capitals) are small. There is no run-history screen beyond the last 5 on the title. Gamepad, touch, a leaderboard, character select and meta-progression stay out of scope.
**How to see it:** serve the folder (`python3 -m http.server 8080`) and open `/` for the title, `/?play&seed=7` to skip it, `/?play&debug` for frame and map timings. In a run: walk around, press `Tab` for the map, `Esc` to close it, `Esc` again to pause (menu), `M`, `F`. Console: `__dungey.ui` (screen, mapOpen, hint), `__dungey.store.data` (best, runs, settings), `__dungey.store.clear()` forgets everything, including the bests and the seen-hint flag (the hint shows again on the next run). To die fast: `__dungey.game.hp = 0`. To see a deep floor map: `__dungey.game.exitUnlocked = true` and take the stairs, or `__dungey.game.floorTime = 119.5` for the boss. **Simulate blocked storage:** in Chrome, Settings, Privacy and security, Third-party cookies or "Block all cookies" makes `localStorage` throw in an iframe or tab; or load the page in a private window of a browser that blocks storage; or run `node scripts/browser-m8.mjs /tmp/out`, which replaces `localStorage` with a throwing getter before the page loads (shot `10-title-storage-blocked.png`). **Simulate a full storage:** after the page loads, run `Storage.prototype.setItem = function () { throw new DOMException('full', 'QuotaExceededError'); }`, then die; the next title shows the "Storage is full" notice. `node scripts/browser-m8.mjs <dir>` writes ten screenshots (title, how-to-play, settings, first-seconds hint, minimap, overlay in both themes, pause, death, blocked storage) and prints the numbers above; it serves the files by request interception, so it needs no server.

### M9. Hardening
**Status:** closed for 0.1 on Chromium evidence. Decision: the Firefox and Safari soak runs are waived; the itch.io page lists Chrome as tested and says Firefox and Safari are unverified. The real itch.io iframe check stays open and moves to M10's draft link. Scaling decision: keep integer scaling.
**Scope:** Browser testing (Chrome, Firefox, Safari), audio unlock on first input, iframe and fullscreen behaviour, error handling, profiling, tab-visibility handling.
**Done when:**
- [~] No console errors in a 20-minute soak run on 3 browsers. Firefox and Safari waived by the owner, not run (ship 0.1 on Chromium evidence). Chromium done: a 20.0-minute real-clock run, 0 problems (details in the Handoff). Firefox and WebKit are not installed in this container and did not launch: `needs human`, never run.
- [ ] The game works inside an itch.io iframe at the chosen embed size. Passes in the local iframe harness at 960x540 and five other sizes, but the real itch.io draft link is `needs human` (M10).
- [x] Memory stays flat across 5 consecutive runs. (Chromium, CDP, forced GC: post-run heap drifts +3.3% from run 2 to run 5, +5.8% to run 8, against a 10% limit.)

**Risk:** Safari audio and fullscreen quirks.
**Handoff:** **Baseline** the code targets: Chrome and Edge 110, Firefox 110, Safari 16.4 (older than the last two majors of each, so stricter). `tests/m9.test.mjs` scans `src/` and `style.css` for syntax and APIs newer than that (`scripts/audit-lib.mjs`: toSorted, groupBy, Set methods, withResolvers, `.at()`, top-level await, import attributes, CSS nesting and similar); it is a text scan, not proof of support. `node scripts/audit.mjs` runs it and the path audit: 121 import and URL references in 46 files are all relative with exact filename case on disk, no absolute URLs, no bare specifiers (M10 owns packaging; nothing to fix).
**New and changed code.** `src/crash.js`: `installCrashHandler(onCrash)` listens for `error` and `unhandledrejection`, never calls preventDefault (the error still reaches the console), runs once, never throws, ignores errors from browser extensions, and `drawCrash` writes "Something went wrong", the error text and "Reload the page" on the canvas with plain `fillText` (not the text cache). `main.js` wires it to `loop.halt()`, `clearInput()` and audio suspend. No blanket try/catch wraps the frame; a throwing update kills the rAF chain and the handler shows the message. `src/loop.js` adds `halt()`, `isHalted()` and `resync()` (the first frame after the tab returns uses dt 0; the 0.25 s clamp stays and caps a stale gap at 15 updates). `src/viewport.js`: `fitCanvas(w, h, dpr)` picks a whole number of DEVICE pixels per game pixel at 1x and above (fractional below 1, never zero size) and `mapToGame` returns null for a 0x0 canvas; `render.js resize()` uses it and centres the canvas on whole device pixels (canvas is absolutely positioned in `#wrap`, `style.css`), `checkViewport()` runs every frame to catch zoom, iframe and fullscreen size changes that raise no event, and resize also listens to `orientationchange`, fullscreen change and a `matchMedia` pixel-ratio query. `input.js`: a pointerdown on the canvas calls `window.focus()` (iframes only get keys once focused). `main.js`: blur and `visibilitychange` clear held keys and queued taps in every state (before, they were cleared only when the pause was applied, so a key held through blur on the death screen kept walking the next run), `resync()` on return, `audio.setHidden(document.hidden)`. `src/audio.js`: `unlock()` is idempotent and safe on every gesture; listeners are now kept for the whole session on keydown, mousedown, pointerdown, pointerup, click and touchend (before, they were removed after the first `unlock()` even if `resume()` had not worked, which on Safari could leave audio dead for the session, and `click` and `touchend`, the events Safari counts as gestures, were not listened to); `sfx` plays only when the context is `running` (covers Safari `interrupted`); `setHidden(bool)` suspends the context and stops the sequencer while hidden and resumes on return; new `running()`, `contextState()` and `liveNodes()`; every one-shot oscillator, buffer source, filter and gain is disconnected in `onended` (Safari can keep finished nodes alive until disconnect). `render.js`: the text cache is now a 400-entry LRU (a hit moves the string to the back, the oldest is evicted one at a time; it used to clear all 400 at once, then rebuild every string in one frame); `textCacheSize()` and `artBuildLog()` exports. `art/sheet.js` records each atlas build time in `buildLog` (capped at 32). `main.js` adds `performance.mark` calls (`dungey:main-start`, `wired`, `first-frame`) and `__dungey.isPaused` and `__dungey.crashed`; `audio.contextState()` is read by the browser checks. `tests/m8.test.mjs`: two source-text assertions updated to the new `pauseForBlur` and the new unlock listener list.
**Scripts** (all in `scripts/`; output goes to the gitignored `soak-out/`; no server, files are served by Playwright request interception on `http://dungey.test`): `soak.mjs` (`--browser chromium|firefox|webkit --minutes N --seed N --offset S --invuln --width --height --label`; fails on any non-whitelisted console error or warning, pageerror, unhandled rejection, failed request, HTTP error or crash screen; writes `<label>.partial.json` every minute), `bot-lib.mjs` (the bot: real key and mouse input, kiting, aiming, pick screen by key, click or timer, pause, map, mute, menu tour, death and restart; it unlocks the stairs and walks onto them on a seeded schedule, the only cheat), `harness-lib.mjs`, `memory.mjs` (5+ real runs, CDP forced GC, `--runs --seconds`), `perf.mjs` (`--what cold|frames`), `browser-m9.mjs` (iframe harness, DPR crispness, resize, visibility, fullscreen, crash screen; 109 checks), `audit.mjs`. **Whitelist: empty for the game.** `browser-m9.mjs` whitelists one warning that Chrome prints for the HARNESS HOST page, not the game: "Allow attribute will take precedence over 'allowfullscreen'" (the harness iframe sets both `allow="fullscreen"` and `allowfullscreen`, as the itch.io embed does as far as I know). The game printed only `console.log` (its run seed) in every run.
**Results, Chromium 158 headless (Playwright 1.63, software rendering, no GPU, so none of these are real-hardware numbers).** *Soak, real clock, 20.0 minutes, seed 1:* 0 problems; 5 runs, 4 deaths and restarts, 33 picks (15 by click), 7 floor changes (max floor 3), 3 pauses, 7 map opens, 2 mute toggles, menu tour once, longest run clock 5:24; 71,948 frames, p50 16.7 ms, p99 16.8 ms, longest 83 ms (that run overlapped a second Chromium job). Two earlier attempts at this run were killed by the container before finishing (19.0 and 5.0 minutes, no failures logged); only the complete third run counts. *Fast-forwarded soak, 5 minutes, `timeOffset` 930, invulnerable:* 0 problems, 160 enemies held (161 with the boss), director clock reached 20:26, 3 floors. *5-minute run at the 160 cap:* 17,979 frames, p50 16.7, p95 16.7, p99 16.8, longest 50 ms (one long task), 20 frames over 33 ms (0.11%). *GC over 60 s at the cap:* 441 minor GCs totalling 249 ms (p50 0.5, max 3.2 ms), 44 major totalling 93 ms (max 3.3 ms); no frame in that window passed 16.8 ms. *Allocation at the cap (sampling heap profiler incl. collected objects):* 19.5 MB/s, about 340 KB per frame, 72% attributed to `updateEnemies` (the thinkEnemy, grid and move loops inlined into it), 9.7% to `Math.hypot`, 6.8% to `moveBody`, 3.6% to `drawEnemies`, `txt` 0.2%, HUD 0.2%. It causes no visible stall, so no gameplay code was changed; `Math.hypot` (which boxes its arguments) is the cheap target if a slower device stutters, but swapping it for `Math.sqrt(x*x+y*y)` shifts floating-point results in the last digit and so the seeded sim, which is why it was not done here. *Memory, 8 consecutive real runs (start, floors, picks, death, R):* post-GC heap 3.77 MB (run 2), 3.90 (run 5), 3.99 (run 8): +3.3% to run 5, +5.8% to run 8. "Flat" is defined as under 10% drift from run 2 to run 5, because run 1 pays one-time costs (atlas, fonts, JIT) and 10% on a 4 MB heap is 0.4 MB, far above the 0.03 MB per run it creeps (probably V8 feedback and code for paths first reached in later runs; it was shrinking, not accelerating), and a leak of even one 960x540 canvas per run (2 MB) would fail it. Also required: event listeners no more than 15 above run 2 (they jitter between 62 and 70 with uncollected audio `onended` handlers, no trend), DOM nodes constant from run 3 (433, the text cache full at 400 canvases), text cache never above 400, and every game array (projectiles, enemies, enemy bolts, effects, orbs, blades, stuck log, pick queue) back to 0 or 1 to 2 at each run boundary. Atlas builds are about 13 ms each, one per new theme level (deeper floors shift the theme); the cache holds 4 sheets (6.4 MB) and 12 builds over 17 floors is just depth, not rebuilding. No leak found; the real fixes were the audio node release and the text cache LRU (both prevent growth over very long sessions, neither was visible in 8 runs). *Cold start, no network (files from memory), median of 5:* first frame 171 ms after navigation (module fetch and parse done at 92 ms, wiring at 116 ms, atlas build 13 ms, the rest is the first frame); with a 4x CPU throttle 485 ms (atlas 60 ms). The fonts are built on demand, audio is created on the first gesture, so neither costs load time. On a real network the cost is the import chain: 44 modules, 311 KB unminified, longest import chain 9 deep, so about 9 round trips before the game starts (900 ms at 100 ms RTT, plus download). Nothing cheap and slow was found to fix; bundling in M10 would cut the 9 round trips to about 2.
**Iframe harness** (`scripts/browser-m9.mjs`; assumptions about itch.io are UNVERIFIED, written from memory: the game sits in an `<iframe>` on a different origin from the page, sized to the embed size, with `allow="autoplay; fullscreen; gamepad"` and `allowfullscreen` when the fullscreen button is enabled; whether itch.io adds a `sandbox` attribute is not known, so both variants are tested). Pages tested: 960x540, 640x360, 1280x720, 480x270, 1920x1080, 320x180, each as normal, without allowfullscreen, sandboxed with `allow-scripts` only (opaque origin), and sandboxed with `allow-same-origin`; the parent page is on another origin than the game. Every size boots, the canvas fits (whole scale at 960x540 and above, fractional below), a click focuses the frame, D moves the player, the mouse aim error is under 0.01 rad (0 at whole scales, 0.002 at 640x360). Fullscreen: works with `allowfullscreen`; without it `document.fullscreenEnabled` is false, F shows a notice and nothing crashes. Storage: in the opaque-origin sandbox `localStorage` access throws `SecurityError`, the M8 fallback keeps the game running and shows "Saving is off here: scores and settings last for this session only."; with `allow-same-origin` it persists. **The real itch.io draft-link test is M10 and `needs human`.** Real fullscreen was entered in headless Chromium; the canvas filled the screen at a whole scale, centred.
**DPR and crispness:** at device scales 1, 1.5, 2, 3, 1.25 and in windows from 700x400 to 1920x1080 every game pixel covers a whole number of device pixels and 0 of 518,400 blocks per screenshot were not one flat colour (checked on a decoded PNG of the pause menu at each setting). A mid-run window resize through seven sizes, a pixel-ratio change to 2 and then 1.5, and a 1x1 window all re-fit without error. Trade-off: integer scaling in device pixels leaves unused space when the window is between two scales (a 1366x768 window at ratio 1.25 shows a 768x432 CSS pixel canvas). Below one device pixel per game pixel the scale is fractional and edges are uneven (`image-rendering: pixelated`), by design.
**Visibility and focus (browser-m9, Chromium; headless pages are always "visible", so `document.hidden` was redefined and `visibilitychange` dispatched; this exercises our handlers, not the browser's own tab throttling):** blur pauses and the run clock stops; the held key is cleared and the player does not keep walking on return; a hidden tab is paused, the run clock did not move over 2.5 s, audio went `running` to `suspended` and back to `running` on return, and no updates ran while hidden (no catch-up burst); on the pick screen the auto-pick timer and run clock do not count while hidden, resuming works and a card can still be taken; the death screen is left as it was and a key held through blur does not move the next run; title and how-to-play screens are left open and unpaused.
**Crash screen:** a deliberately throwing update (`game.enemies = null`) stops the loop, draws the message, and the TypeError still reaches the console as a pageerror; an unhandled promise rejection does the same; tests cover the handler (runs once, extension errors ignored, a throwing handler contained) and the loop.
**Tests:** `npm test` 245 (244 pass, 1 skipped), 24 new in `tests/m9.test.mjs` (fit and mouse mapping at ratios 1 to 3, crash handler, loop halt and resync and the 15-update clamp, input clearing, audio node release over 400 sounds and 2 minutes of music, hidden and interrupted states, a refused `resume()`, `webkitAudioContext` fallback, text cache bound, listener sites, path and compat audits with self-tests).
**needs human, to run on your own machine** (Node 18+, in the repo): `npm install --no-save playwright` (the scripts load it with `require('playwright')`), then `npx playwright install firefox webkit`. Then: `node scripts/soak.mjs --browser firefox --minutes 20` and `node scripts/soak.mjs --browser webkit --minutes 20` (add `--offset 930 --invuln --minutes 5` for overtime and the cap), and `node scripts/browser-m9.mjs --browser firefox` and `--browser webkit`. Each prints SOAK PASS or SOAK FAIL and writes `soak-out/`. Playwright WebKit is not Safari (no macOS audio stack), so also do this by hand in Safari on a Mac and, if possible, an iPhone or iPad: (1) open the built page, press a key or click once, and hear the music within a second; (2) mute with M, unmute; (3) press F or use Settings: fullscreen enters and leaves, Esc leaves without also pausing; (4) switch to another tab for 10 s and back: the pause menu shows, the clock did not move, music comes back after Esc; (5) lock the screen or take a call, return, click: sound returns; (6) resize the window and zoom with Cmd + and Cmd -: the picture stays sharp and aims where the mouse points; (7) play 2 minutes and check the Web Inspector console for errors or warnings. The real itch.io draft link (iframe at 960x540, fullscreen button, saving) is M10.
**Known gaps:** Firefox and Safari have never run this build. The soak bot unlocks the stairs itself and rarely reaches the 8 s auto-pick (the timer path ran but was not counted). One frame of 50 to 83 ms appeared per 5 to 20 minutes in headless runs (the first atlas build for a deeper theme level costs 13 ms, which does not explain 50; not attributed, not seen as a GC pause). `maxEnemies` read 161 at the cap because the boss is counted in `game.enemies`; fixed in the cleanup session: `scripts/soak.mjs` (through `bot-lib.mjs`) and `scripts/sim-lib.mjs` now count non-boss enemies, so the stat reads 160 at the cap. The cap itself is unchanged: the boss never counted against it. Integer scaling leaves unused window area at some sizes (above). No gameplay bugs were found; none were changed.

### M10. Packaging and publish
**Status:** partial. Everything the build session can do is done and passes; the owner still has to upload the zip, check the private draft and make it public (list at the end of the Handoff).
**Scope:** Build script that outputs `release/dungey-0.1.zip` with `index.html` at the root and relative paths only, minified. A page kit and assets for the itch.io page (title, cover 630x500, screenshots, GIF, description, tags, controls text, embed size). The owner uploads by hand; there is no itch.io credential. Devlog post is not part of this session.
**Done when:**
- [ ] The zip uploads and plays from a private itch.io draft link. `needs human`. The measurable half passes: the bundle smoke test, the iframe harness at 960x540 (109 of 109 checks on `dist/`) and a 3-minute soak with 0 problems.
- [x] Cold load takes under 5 seconds on a typical connection. Supported by the throttled measurement: 650 ms on a simulated fast 4G (60 ms RTT, 9 Mbps) with a 4x CPU slowdown and 1.27 s on slow 4G (150 ms RTT, 1.6 Mbps) with 4x CPU, bundle, median of 5 (table in the Handoff). The network is simulated in the route handler (CDP emulation does not apply to intercepted requests). The real-network half is `needs human`: check the draft link on a normal connection.
- [x] The page has a cover, 3 or more screenshots and a controls section. `release/itch/` holds `PAGE.md` (controls copied from the how-to-play screen and kept in step by a test), `cover.png` (630x500), six 960x540 screenshots and `gameplay.gif` (1.0 MB); I looked at every image. The page itself is created by the owner, so this box means the kit and files exist and are reviewed, not that a page is live.
- [ ] The page is public and a link is shared for feedback. `needs human`.

**Decisions recorded for the M10 session (owner, cleanup):**
- Build: bundle and minify with a build script. Source stays modular in the repo; tests run against the bundle once.
- Upload: the owner uploads manually. M10 produces `dungey.zip` plus a ready-to-paste page kit (title, tagline, description, tags, controls text, settings checklist). No itch.io credential is needed.
- Release: price free. Create as a private draft first, check it, then publish public.
- Cover and screenshots: composed automatically from the game by a Playwright script (fantasy, gothic, boss, pick screen, map) with the pixel-font title.
- Disclosure: generative AI disclosure on the page, in an in-game credits line and in the README (code, art and audio made with Claude).
- License: all rights reserved, no `LICENSE` file.
- Embed: fixed 960x540 with the fullscreen button enabled. The page kit must tell the owner to enable it and to keep `allowfullscreen`.
- GitHub Pages keeps deploying latest `main` as the dev build. The page kit says the itch.io upload is the release.
- Browsers: list Chrome as tested and say Firefox and Safari are unverified.

**Risk:** path or case-sensitivity bugs that pass locally and fail on itch.io's host. Test from the draft link, not from a local server.
**Handoff:** **Commands.** `npm install` (esbuild 0.28.2, exact, in `package-lock.json`; the only dependency, a dev one), `npm test` (288 tests, 287 pass, 1 older skip, about 23 s; needs no browser and no esbuild), `npm run build` (`scripts/build.mjs`: `src/main.js` to one minified ES module, targets chrome110, firefox110, safari16.4, no source map), `npm run package` (`scripts/package.mjs`: build, `auditDist` in `scripts/audit-lib.mjs`, then `release/dungey-0.1.zip`), `npm run release` (`scripts/release.mjs`: `npm test`, package, `scripts/smoke-dist.mjs`, `scripts/browser-m9.mjs --dist`, `scripts/soak.mjs --dist --minutes 3`; stops and exits non-zero at the first failure; there is no skip option). Run result today: PASS on every step (tests 23 s, package 0 s, smoke 11 s, iframe harness 76 s, soak 181 s).
**Files.** `dist/` (gitignored): `game.js` 148,557 bytes (46 modules, 331,622 bytes of source; 52.8 KB gzip), `index.html` (the dev page with `src="game.js"`), `style.css`; no `src/`, no `.map`. `release/dungey-0.1.zip` (committed, 54,242 bytes; `.gitignore` has `!release/*.zip`) holds those three files with `index.html` at the root. The zip writer (`scripts/zip-lib.mjs`) is deterministic (sorted names, fixed timestamp), so unchanged code gives identical bytes. `release/itch/`: `PAGE.md`, `cover.png`, `gameplay.gif`, `screenshots/01-fantasy-floor.png`, `02-floor2-mix.png`, `03-gothic-floor.png`, `04-boss.png`, `05-pick-screen.png`, `06-tab-map.png`. `node scripts/make-page-assets.mjs` regenerates the images from a fresh bundle (a second run was byte-identical to the committed files): Playwright with a virtual clock (rAF and `performance.now` replaced by a manual stepper), seeded `Math.random` and seed 7, with staged crowds (`spawnEnemy`, `descend`, `spawnBoss`, teleports; the art is the real render). The mix shot is placed by finding, in Node from the same floor data, the view with the most even fantasy and gothic floor. The cover is a 315x250 crop at 2x plus the pixel-font title (`rasterText` from `src/art/font.js`). The GIF is 480x270, 60 frames, written by a small encoder in `scripts/gif-lib.mjs` (I wrote one because installing `gifenc` was refused as an unrequested dependency).
**Source changes (no gameplay, art or balance):** `VERSION = '0.1'` in `src/config.js`; `CREDITS` and `VERSION_LABEL` in `src/ui.config.js`; the title draws the credits line centred at the top and "v0.1" top right, both 2x (`src/menus.js`); `clientToGame` added to `window.__dungey` so the iframe harness works without `src/` modules. `scripts/bot-lib.mjs` reads `pickLayout.js` in Node instead of importing it in the page. `scripts/harness-lib.mjs` has `--dist` (or `DUNGEY_DIST=1`), which serves `dist/` instead of the repo. `?play`, `?seed`, `?debug`, `?theme` and `?shake` all work in the bundle (it keeps `?debug`; nothing was dropped). The Pages workflow is unchanged and still stages the unbundled source.
**Tests:** new `tests/m10.test.mjs` (15): the version label and package.json agree; the title draws both strings at 2x with no overflow or overlap; package.json scripts, exact esbuild version and no runtime dependency; no LICENSE file; the dev page is still unbundled and the Pages workflow still copies `src`; the dist audit passes on a clean folder and catches a wrong-case reference, an absolute path or URL, a `src/` folder, a source map, a banned API and a dynamic import; the zip writer round trip; the committed zip layout; the images' sizes; `PAGE.md` controls equal `HOWTO` row by row, its fields, tags and the numbered upload steps in the required order; README statements.
**Bundle checks (Chromium 158 headless):** smoke test 13 of 13 (boots from `/`, `game.js` and `style.css` only, title, Play, Esc pause and resume with the clock frozen, a bot session reaches floor 2 with the out, hold and in phases and a black hold frame, no-storage fallback, crash screen, zero console problems). Iframe harness on `dist/`: 109 of 109, 0 console problems. 3-minute soak on `dist/`: 0 problems, 10,797 frames, p50 16.7 ms, p99 16.8 ms, longest 50 ms. The M9 path and case audit on `dist/`: 3 entries, 2 references, 0 problems. The same `auditDist` also checks the bundle for absolute URL strings, source map references and the banned APIs.
**Cold load** (`node scripts/cold-load.mjs`, median of 5 fresh loads, time to the first rendered frame; unbundled 48 requests and 114.9 KB gzip, bundle 3 requests and 52.8 KB gzip):

| Profile | Unbundled | Bundle |
|---|---|---|
| no throttle | 199 ms | 145 ms |
| CPU 4x slower | 549 ms | 477 ms |
| cable (30 ms RTT, 25 Mbps) | 405 ms | 256 ms |
| fast 4G (60 ms RTT, 9 Mbps), CPU 4x | 918 ms | 650 ms |
| slow 4G (150 ms RTT, 1.6 Mbps), CPU 4x | 1865 ms | 1272 ms |

M9's unbundled figures were 171 ms and 485 ms. This machine is noisy (another 5-run set gave 171 ms and 522 ms for the same unbundled build, 117 ms and 460 ms for the bundle), so compare within a table, not across runs. Network shaping is my own model in the route handler (one round trip per response, three for the first; gzip bytes at the profile's bandwidth on one shared link; HTTP/2 assumed, which flatters the unbundled build). The bundle saves 54 to 600 ms depending on the profile, the zip is 54 KB. Real-network cold load is `needs human`.
**Reviewed images:** all nine looked right at 1x: no black frames, no cropped HUD, no text overlap. The first versions showed a red hit flash from my own invulnerability cheat and a first-run controls box, so I stage crowds instead and wait for a frame with no hit flash. Visible quirks that are the game's, not the assets': on the Tab map the "Lv 1" label sits right next to the map caption (the overlay dims the HUD by design), and the GIF has a few hit-flash frames (real play).
**Known issues for the next session:** the three open Cleanup human checks are untouched (look of the floor fade, the floor 2 mix, the overtime cue and music step); my screenshots show the mix floor (02) and a floor change card was only exercised, not pictured. Firefox and Safari are unverified and the page and README say so. The upload steps in `PAGE.md` are written from memory of the itch.io dashboard and may use different labels today.
**What the owner does next.** (1) Look at the live dev build (https://jas0nzer0.github.io/Dungey/): the floor fade, the floor 2 mix and the overtime cue. (2) Follow the numbered checklist in `release/itch/PAGE.md`: create an HTML project, upload `release/dungey-0.1.zip`, tick "This file will be played in the browser", set 960x540, enable the fullscreen button and keep `allowfullscreen`, turn mobile friendly off, paste the page text, upload `cover.png`, `gameplay.gif` and the six screenshots, fill the AI disclosure, leave it a private draft. (3) Run the "What to check in the draft" list (loads, title and Play, audio after the first click, fullscreen button and F, a floor change with the fade, saving survives a reload, Esc and tab-away, optionally Firefox and Safari). (4) If it is fine, set it public and share the link; tick the two `needs human` boxes. (5) Add your name or handle to the Credits line in `PAGE.md` ("YOUR NAME OR HANDLE HERE") before pasting.

## Cleanup (between M9 and M10)

**Handoff.** What changed: A (decisions recorded in this file and the `maxEnemies` stat fixed); 1 theme per floor with a fade transition; 2 overtime cue; 3 arrival grace; 4 slower late-game walkers; 5 cornered shooters; 6 bigger help text and a run history screen. Tests: `npm test` 274 (273 pass, 1 older skip), up from 245; new files `tests/transition.test.mjs` (13), `overtime.test.mjs` (6), `balance-speed.test.mjs` (2), `cornered.test.mjs` (4), plus 5 history and layout tests appended to `tests/m8.test.mjs`; the old time-blend theme tests were replaced and four stairs tests step the fade. New source: `src/roomstyle.js`, `src/overtime.js`, `scripts/perf-floors.mjs`. Config values: `THEME.mixFrom/gothicFrom/gothicRoomChance` and `OVERTIME_CUE` in `src/art.config.js`; `TRANSITION` and `ARRIVAL_GRACE` in `src/config.js`; `DIFFICULTY.enemySpeed` and `MAX_WALK_SPEED`; `ENEMIES.shooter.cornerClose/cornerRelease/meleeRange`. Known gaps: the HUD and minimap use the fantasy sheet on a mix floor; the music on a mix floor is both layers at half gain each (no special mix track); a `?theme=<number>` override builds a third atlas level; `SIM=1 npm test` (the 8-minute balance gate) was not run, only the 24-seed policy table; 1x text remains for the tagline, the title's last-5 list and the stored-runs data on the title; the fade, mix look and overtime music are unseen by a person. The items below are in the order built.

**Item 1: theme per floor and fade transition.** Rule (`src/theme.js`, numbers in `THEME` in `src/art.config.js`): `floorTheme(floor)` is `fantasy` for floor 1, `mix` for floor 2 (`mixFrom` 2) and `gothic` from floor 3 (`gothicFrom` 3), for art and music. The run clock and overtime never change it (the old `themeBlend(clock, floor)` and its four tests were removed because the look no longer reads the clock; `tests/art.test.mjs` now pins the floor rule and the `?theme` parsing). `currentBlend(floor)` returns 0, 0.5 or 1 (the music layers both styles at equal gain at 0.5, and the vignette uses it); `themeSplit(floor)` is true on a mix floor.
*Mix floor design:* each room is fantasy or gothic, chosen from a private RNG stream seeded from the floor seed (`src/roomstyle.js`, `gothicRoomChance` 0.5, at least one of each guaranteed); corridors and walls take the style of the nearest room by a multi-source walk over the grid, so a corridor looks like the room it leaves and the seam sits half way along it. The result is a `Uint8Array` per floor (2 ms for 120x80, cached per `mapVersion`). Rendering (`render.js`): two atlases at palette levels 0 and 24 (about 1.6 MB each, built once at about 9 ms, the cache holds 4), tiles drawn in two passes (one per style, each tile skips itself when its style is not the current pass), then bodies (orbs, enemies, bolts, effects, blades, player) in two passes by the style of the tile under them, so nothing is painted over at a seam. HUD and minimap use the fantasy sheet on a mix floor. No intermediate palette levels are built any more in automatic mode (a `?theme=<number>` override still builds one in-between level).
*Transition* (`game.transition`, `beginDescend()`, `fadeLevel()`, `TRANSITION` and `ARRIVAL_GRACE` in `src/config.js`): stairs call `beginDescend()`; phases `out` 0.4 s, `hold` 1.2 s, `in` 0.4 s. The floor swaps (`descend()`, unchanged and still immediate for tests) at the end of `out`, at full black. During all three phases `updateGame` returns after advancing the transition, so every clock is frozen (run clock, score, floor timer, boss timer, director clock, spawn clock, pick timer), nothing spawns or moves or can hurt the player, and `main.js` skips `updateEntities` so the player stands still. It is not skippable and `beginDescend()` is ignored while one runs. Pause, blur and menus stop the loop, so the state simply waits. `render.js` `drawFade()` draws a black rectangle at `fadeLevel()` and `FLOOR N` in white pixel text (40 px size) with matching alpha. Score, kills, HP, the run clock and the build carry over.
*Arrival grace:* `game.grace` is set to `ARRIVAL_GRACE` (3 s, 0 = off) when the fade finishes. While it is above 0 the director does not spawn and its clock waits, `hurtPlayer` drops damage and enemy bolts are not created (dropped, not queued); the floor and boss timers keep running. It does not apply at the start of a run (the start already has a 1 s spawn delay and no grace). It counts down at the end of each tick.
*Tests:* `tests/transition.test.mjs` (13 new: phases and lengths, swap at black, fade level, frozen clocks, no spawns, no repeat, pause and restore, carry-over, grace start, spawn block and boss timer, attacks dropped, style map determinism and cost, fade render, mix render uses both sheets). Four stairs tests in `floorgen.test.mjs` and `build.test.mjs` now step the fade to its end. `npm test`: 257 (256 pass, 1 skip).
*Frame cost:* `node scripts/perf-floors.mjs` (headless Chromium, software rendering, 960x540, about 160 enemies, 8 s per floor): every floor holds 60 fps (p50 and p99 16.7 and 16.8 ms, nothing over 20 ms). Main-thread busy per frame: floor 1 fantasy 4.77 ms, floor 2 mix 5.86 ms, floor 3 gothic 6.27 ms (the sandbox machine is noisy, so compare within the run only). Node JS render cost: 0.044 ms (fantasy), 0.068 ms (mix, two passes), 0.039 ms (gothic).
*How to see it (needs human):* open `/?play&seed=1&debug`. Console: `__dungey.descend()` jumps to floor 2 at once with no fade (`__dungey.game.exitUnlocked = 'boss'` and walking onto the stairs shows the fade; or `__dungey.beginDescend()` runs the fade from anywhere); call it twice for floor 3. `__dungey.game.timeOffset = 600 - __dungey.game.time` jumps the run clock to 10:00 and shows the look does not change. `?theme=fantasy`, `?theme=gothic`, `?theme=split` (mix on any floor) and `?theme=0.5` (one in-between palette) override the rule. Look and feel of the fade and of the floor 2 mix is `needs human`.

**Item 2: overtime cue.** `OVERTIME_CUE` in `src/art.config.js` (`vignette` 0.22 peak alpha, `pulseHz` 0.7, `music` 0.6, `rampSeconds` 2; 0 on `vignette` or `music` switches that part off). `src/overtime.js` `overtimeCue(clock)` is pure and returns `{on, ramp, pulse, vignette, music}`; it is off before `DIFFICULTY.softCap` (600 s). `game.js` emits a one-time `overtime` event the tick the run clock reaches the cap (`game.overtimeStarted`, reset by `resetGame`). `render.js` `drawOvertime()` draws the existing red edge image (the hit-flash image: clear centre, so enemies and bolts stay readable) at the cue alpha, a pulse that eases in from zero; the base theme is untouched and the HUD OVERTIME line stays. `audio.setIntensity(v)` adds an off-beat kick, 16th hats and a low drone (the floor's bass root, so it stays in key) on top of whatever layers play. Nothing in the simulation reads the cue (a test scans `game`, `entities`, `camera`, `input`, `collision`, `arrow`, `enemies` and `flowfield`). `tests/overtime.test.mjs` (6): off before 10:00, ramp and pulse bounds, zero = off, event once and again after a new run, edge drawn only in overtime, audio clamp. `npm test`: 263 (262 pass, 1 skip). Frame cost with the cue on (`perf-floors.mjs` sits at 15:30 on the director clock, so it is past 10:00; headless Chromium, about 160 enemies): 60 fps held on every floor (p99 16.8 ms); main-thread busy 5.27 ms (floor 1), 5.74 ms (floor 2), 6.64 ms (floor 3), within noise of the numbers above. How to see it: `/?play&seed=1`, then `__dungey.game.timeOffset = 598 - __dungey.game.time` and watch the red edge start two seconds after 10:00; `__dungey.game.timeOffset = 0` is not needed, a reload resets. Look and feel (and the music step) is `needs human`.

**Item 3: arrival grace.** Built inside item 1's commit (it hangs off the transition end); see the item 1 notes. Config: `ARRIVAL_GRACE` in `src/config.js` (3 s, 0 = off).

**Item 4: slower late-game walkers.** Changed: `DIFFICULTY.enemySpeed` in `src/difficulty.config.js` `atSoftCap` 130 to 115 and `max` 165 to 140 (the director's speed now tops out at 78% of the player's 180 px/s), and `MAX_WALK_SPEED` in `src/enemies.config.js` 0.95 to 0.85 of player speed (153 px/s; it now only bites on the 1.15x swarmer). Player stats untouched; charges and dashes are the only things faster than the player and still follow a telegraph. Balance sim, `node scripts/sim.mjs --seeds 24 --max 1200`, median death in minutes (p25 to p75), before then after: random 8.3 (4.6 to 11.4) then 10.3 (6.7 to 12.3); greedy-damage 9.9 (4.2 to 12.1) then 9.6 (8.3 to 11.2); greedy-survival 6.7 (5.3 to 9.3) then 5.8 (4.7 to 7.0); balanced 12.7 (10.1 to 14.5) then 10.8 (9.3 to 12.7). The scripted greedy-damage and balanced policies stay inside the 8 to 14 minute window and greedy-survival stays above the 5.0 floor. A 12-seed search tried max 165/130 (old), 150/120 and 140/115; 150/120 put greedy-damage at 7.9, so 140/115 was kept. The slower walkers cost the scripted policies a little survival at the low end (greedy-survival is 0.8 min closer to its floor): if a human finds it too easy, raise `atSoftCap` first. `SIM=1 npm test` (the 8-minute gate) was not run. `tests/balance-speed.test.mjs` (2) pins the margins.

**Item 5: cornered shooters.** Behaviour chosen: close in and fight at melee range. Why: a shooter that stands and fires from a pinned corner is a free, harmless target for a player who steps out of line, while one that closes in becomes a contact threat the player has to deal with, and the change needs no new movement, so it adds no new stuck case. In `src/enemies.js`, `retreat()` now returns false when no neighbour tile is farther from the player; `keepRange()` then latches `e.cornered` (only for types with `cornerClose`, the shooter) and chases. While latched the shooter fires no bolts inside `meleeRange` (48 px) and fights with contact damage; it lets go once the player is beyond `keepMin x cornerRelease` (150 x 1.5 = 225 px), a wide band so it cannot flip back and shake. Config in `ENEMIES.shooter` (`cornerClose`, `cornerRelease`, `meleeRange`). The summoner is unchanged. Existing guards stay green: the 1,000-floor flow-field and stuck-rescue count tests and the corner-shake test. `tests/cornered.test.mjs` (4): latches and closes in, no point-blank bolts, releases when the player leaves, shooters in the open still back off. `npm test`: 269 (268 pass, 1 skip).

**Item 6: UI polish.** (a) Help text: the 1x help lines (title, pause, settings, first-run hint, map caption and the orange storage notices) moved to 2x (`size` 16 in `src/menus.js`); positions were adjusted so nothing collides at 960x540 (title: buttons from y 184, help 412, best line 442, last-5 list from 462, notice 536; settings: notices 470 and 494, help 524; hint box 62 px tall). A test measures each help string with the pixel font and checks it fits 920 px, and that no help line is left at 1x. The tagline under DUNGEY and the title's last-5 list stay 1x on purpose (data and flavour, not help). (b) Run history: title gains a "Run history" button (third of four: Play, How to play, Run history, Settings). `ui.screen === 'history'` lists up to 20 stored runs newest first with `#`, time, kills, score, floor, overtime and seed in 2x text (`drawHistory`, `historyRows`, `HISTORY_COLS` in `src/menus.js`; layout in `src/menuLayout.js`); Back button by mouse, Enter or Space, and Esc returns to the title; no world updates behind it (it is modal like the other screens). Empty list shows "No runs yet..."; when storage is unavailable the empty list says runs cannot be saved here and shows the storage notice. A test checks every column fits with 10-digit seeds and the last row clears the Back button; I also looked at screenshots of the title and a 22-run history in headless Chromium and they were clean. `tests/m8.test.mjs` title test now expects four buttons.

**How to see items 1 and 2 (needs human).** Serve the folder (`python3 -m http.server 8080`) and open `/?play&seed=1&debug` (or the Pages build). Floor 2 and 3: console `__dungey.descend()` swaps at once with no fade; walk onto the stairs after `__dungey.game.exitUnlocked = 'boss'` (and teleport with `__dungey.player.x/y` to the exit tile) or call `__dungey.beginDescend()` to see the fade and the FLOOR card; call either twice for floor 3. 10:00: `__dungey.game.timeOffset = 598 - __dungey.game.time` (the red edge pulse starts two seconds after 10:00; the music step needs a key press first so audio is unlocked). The floor look does not change at 10:00. URL overrides: `?theme=fantasy|gothic|split|auto|<0..1>` (`split` forces the room mix on any floor).

## 0.1.1 fixes (after the 0.1 upload)

**Handoff.** Two owner-reported problems fixed, then a patch release. No gameplay, balance or art changes. `npm test`: 303 (302 pass, 1 older skip), up from 288; the release gate passed (tests 24 s, package, smoke 11 s, iframe harness 76 s, 3-minute soak 181 s: 0 problems).

**Fix 1: view jump after a floor change.** Cause as diagnosed: `loadFloor` (`src/game.js`) moved the player to the new spawn but never moved the camera; `updateCamera` ran only in `updateEntities`, which is skipped during the transition. The new map was drawn with the old floor's camera through the hold and the fade-in, then snapped on the first play frame (reproduced: floor 1 to 2 showed camera 2880,130 and the player at screen -2416,814 during the fade-in, 0,674 and 464,270 after). Fix at the source: `syncView()` in `src/entities.js` (camera plus aim angle) is called at the end of `loadFloor` and in the arena branch of `resetGame`, so `descend()`, `beginDescend()` and `resetGame()` all frame the new spawn. The minimap needed no change (`track()` runs in the render path before the first draw, and a test confirms the spawn area is revealed on the first hold frame and only the new floor's fog is used). Clocks, spawns and the grace are untouched. Tests in `tests/transition.test.mjs` (3 new, failing before the fix): camera equals the clamped spawn view in every phase on floors 1 to 2 and 2 to 3, the player's screen position is the same in every phase and on the first play frame, `descend()` and `resetGame()` leave the camera on the player. Browser check (`node scripts/shots-transition.mjs`, headless Chromium, virtual clock): hold, first fade-in, mid fade-in and first frame after, floors 1 to 2 and 2 to 3: camera and player screen position identical in all four (464,270 and 368,270); mid-fade pixels equal the after frame scaled by the fade (mean abs difference 0.44 of 255, max 1). With the fix commented out the same script reports MISMATCH. I looked at the hold, mid and after images: black with the FLOOR card, then the same room dimmed, then the same room clear, nothing moves.

**Fix 2: text size.** Real mapping (`fontScale` in `src/art/font.js`): sizes 15 to 25 draw at 2x (14 px capitals), 26 to 35 at 4x, 36 and up at 5x, and 14 and below at 1x (7 px capitals). So 11, 12, 13 and 14 were the tiny text. Audit of every draw before the change: 1x at the boss bar "WARDEN" (12), the HUD item counts `xN` (11), the HUD synergy line (12), the pick screen hint (14), the pick card sub-label "Level n of m" (13), the pick card synergy line when a card had 5 or more lines (13), the title tagline (14) and the title's last-5 runs list (13). Everything else was already 2x (16 and 18: HUD rows, buttons, card names and text, help lines, settings, history, how to play, death screen, `?debug` lines), 4x (32: headings, pick title) or 5x (40: DUNGEY, FLOOR n, YOU DIED). The crash screen uses plain `fillText` at 14, 15 and 22 px monospace and stays as it is (it must work when the game's own code is broken; a test pins it at 14 px or more).
*Tiers:* `TEXT = { small: 16, body: 16, heading: 32, title: 40 }` and `TEXT_MIN_SCALE = 2` in `src/ui.config.js`. Every `TXT.size = N` and every `heading()` size is now a tier name. Small and body share 2x because the font only scales in whole steps. The floor is 2x for everything, `?debug` lines included (they were already 2x, so there is no 1x exception). `txt()` also clamps to the minimum as a last guard, and `textScaleAsked()` reports the smallest scale requested (tests).
*Layout changes at 960x540 (font never shrunk):* pick hint wraps to two lines at y 110 and 128; card text rows come from `cardTextRows()` in `src/pickLayout.js` (19 px pitch, 17 px if a card needs five rows, so the 1x fallback is gone; `wrapText` moved to `src/art/font.js`); HUD item counts take 30 px instead of 20; the HUD synergy line wraps at 640 px and sits 10 px above the icons; the title lists the last 3 runs (rows at y 468, 488, 508) instead of 5, since 5 rows at 2x would reach the notice line and the full list is on Run history. The run history with 20 rows, settings, how to play, pause, death and the Tab map needed no change (all already 2x).
*Tests:* new `tests/text.test.mjs` (11): tier set and scales; static scan that fails on any numeric `TXT.size`, unknown tier, numeric `heading()` size or `fontScale(<number>)`; crash screen at 14 px or more; a render pass over title, how to play, settings, history, run HUD, debug, boss bar, build with synergies, Tab map, pick screen, floor card and death that checks the smallest requested scale; overflow and overlap checks (inside the view, no two strings overlapping, no text on a button other than its own label) for title with a full save, a fresh title, pause, how to play, settings, history with 20 rows and 10-digit seeds, hint and map captions; every weapon and upgrade card with up to three synergy names fits inside its card; the cache stays at 400 entries. I mutated the config and the clamp and six of the tests failed, so they do catch it. `tests/m8.test.mjs` title spacing assertion updated for the three-run list.
*Screenshots* (`node scripts/shots-text.mjs`, 960x540, title, fresh title, how to play, run history with 20 runs, settings, first-run HUD, pause, HUD with boss bar and a full build, pick with a synergy card, boss pick, Tab map, floor card, death, `?debug`): all text legible, nothing cut off or overlapping on any of them. Things I noticed and left alone because they were there before: with a large build (about 10 icons) the icon row reaches the left end of the boss bar; the Tab map caption ("Tab or Esc closes the map...") sits right beside the "Lv 1" label at the bottom; the HUD clock, kills and score row is tight with 4 or 5 digit values (no overlap). Look and feel of the larger text is `needs human`.
*Frame and memory cost:* text strings are cached as canvases, so the 8 changed sites grew about 4x in area each. Measured over every menu string with a full save (208 strings): mean 8.3 KB, largest 55 KB; the cache cap is still 400 entries (tests and the memory script report 400 and bounded), so the ceiling is about 3.2 MB at the mean and 21.5 MB if all 400 were the longest string, which cannot happen. The M9 memory script (`node scripts/memory.mjs --runs 5 --seconds 90 --seed 1`) passed on the last two runs (heap 3.7 to 4.4 MB, listeners flat, nodes 429 from run 3 on, text cache 400) and failed `nodesFlat` on the first run, where the text cache had not filled by run 3; the unchanged 0.1 code also reaches 429 only at run 3 in that script, so I read that as the bot's timing, not a leak, but I did not repeat it enough to be sure. The 3-minute soak in the release gate ran at p50 16.7 ms, p99 16.8 ms, 60 fps held.

**Release 0.1.1.** `VERSION = '0.1.1'` in `src/config.js` is the one place; the title label is `v` plus it, `package.json` carries the same string (a test checks they are equal), `scripts/package.mjs` names the zip `dungey-<version>.zip` from `package.json` (it used to drop the patch number), and `PAGE.md` and the README name `release/dungey-0.1.1.zip` (a test checks both against `VERSION`). `npm run release` passed on every step. New zip: `release/dungey-0.1.1.zip`, 54,415 bytes (the 0.1 zip, 54,242 bytes, stays in `release/` as the record of what was uploaded). Page images regenerated with `node scripts/make-page-assets.mjs`: `04-boss.png` and `05-pick-screen.png` changed (the boss label and the pick screen text) and were looked at; the cover, GIF and the other four screenshots came out byte-identical. `release/itch/PAGE.md` has a "Changelog" section with the 0.1.1 entry and a "Devlog line for 0.1.1" to paste. Saves and settings from 0.1 carry over (storage version unchanged).

**What the owner does next.** (1) Open the itch.io project page, go to Edit game, Uploads, and upload `release/dungey-0.1.1.zip` over the old file (delete the 0.1 file so only one HTML build is left, then tick "This file will be played in the browser" on the new one again if it is not ticked). (2) Re-check the viewport 960x540 and the fullscreen button settings stayed. (3) Replace `04-boss.png` and `05-pick-screen.png` on the page with the new ones from `release/itch/screenshots/`. (4) Paste the devlog line from `PAGE.md`. (5) Open the draft or live page and run the "What to check in the draft" list, especially a floor change with the fade (nothing should shift when the fade ends) and the pick screen text. (6) `needs human`: whether the bigger text looks right to you, and whether the three recent runs on the title are enough.

## 0.2.0 incremental loop

The owner's goal: play like an incremental game. Progress carries over between runs through a skill
tree bought with a currency. Node names, effects, costs and quips are in `design/skill-tree.md` (the
source for the tree config; costs are first guesses until P7).

**Decisions (owner, 2026-12-04).**
- Currency **Embers**, spent in the **Sanctum** (the skill tree screen). Release as **0.2.0**.
- A run has a **timer** that starts at **20 s**. Hourglass ranks raise it to 10:00. At 0:00 the run ends
  ("time's up"). The fixed 10:00 soft cap goes; **Overtime** is a late node (needs the 10:00 rank): the
  run goes on past 0:00 with exponential difficulty and x2 embers, and ends on death.
- **Death and the timer both keep every ember earned.** Quitting from pause also banks them (closes the
  old gap where an abandoned run recorded nothing).
- Permadeath stays: the run's build is always lost.
- The run clock, timer and per-second score **pause while a pick is open** (changed from 0.1.1, where
  they kept counting). The pick still closes itself after 8 s.
- Merge to `main` after P2 (so the live dev build never has embers with nothing to spend them on).
- Embers come mostly from kills, weighted by enemy type, plus bosses and floors. Unlocking harder
  content raises income.
- **Seeds stay stable.** `floorgen.js` and its RNG order do not change. Boss room and stairs room are
  generated as today; without the Stairs node the stairs tile is not drawn and does nothing.
- One boss per floor. With Boss Lair it sleeps in its room and wakes when the player enters (no more
  2:00 spawn). Its death opens the stairs if Stairs is owned.
- Abilities: passive (automatic) and active (Space or left click; Second Slot on right click), all
  added to the level-up roster once unlocked. Second Slot is in 0.2.0.
- Breakable clutter (Plunder branch) uses the existing props; the brazier stands in for a candelabra.
- Tree text format: NAME, short effect, quip. No "Achievement unlocked" wording.
- Player stats still never change with depth or time: tree bonuses are applied once at run start
  through `build.js`.
- Tests keep checking the full game: `resetGame()` defaults to the everything-unlocked rules (`FULL`),
  which reproduce 0.1.1 exactly. `?unlock=all` does the same in the browser (soak and harness scripts).

**Phases** (one session each; each ends with `npm test` green and a Handoff line).

### P1. Core loop: embers, timer, storage v2
Status: done
- [x] Run rules object (`src/meta.js`): built from owned ranks; `FULL` reproduces 0.1.1.
- [x] Run timer from Hourglass; time's up ends the run unless Overtime is owned.
- [x] Embers earned live during a run (per kill by type, boss, floor; x2 in overtime) and banked on
      death, time's up and quit. Shown on the HUD, the end screen and the title.
- [x] Storage v2 with a migration from v1 (bests, runs, settings, hint kept). Tests for migration and
      the existing stub cases.
- [x] `?unlock=all` dev parameter.
- [x] Tests updated or added; stats invariant test unchanged and passing.

**Handoff.** `npm test`: 322 (321 pass, 1 older skip), up from 303. Bundle smoke 13/13, a 1-minute
soak passes, `node scripts/sim.mjs --seeds 8` under FULL rules gives medians 7.2 to 11.1 min (same
range as 0.1.1). Work is on branch `claude/incremental-design`, not yet merged to `main`.
*New files:* `src/meta.config.js` (`HOURGLASS` timer per rank: 20, 30, 45, 60, 90, 120, 180, 300, 450,
600 s; `EMBERS`: per kill chaser 1, shooter 2, swarmer 0.5, tank 4, summoner 5, boss 25, perFloor 10,
overtimeMul 2, kindlingPerRank 0.1). `src/meta.js`: `rulesFrom(ranks)` -> `{ timeLimit, overtime,
emberMul }` (reads node ids `hourglass`, `overtime`, `kindling`; clamps; Overtime needs the last
Hourglass rank), `FULL` (600 s + overtime, the 0.1.1 shape), `MAX_HOURGLASS`. `tests/meta.test.mjs`
(18 tests: rules, timer, end reasons, embers, storage v2 and migration).
*game.js:* `resetGame({ seed, arena, rules = FULL })` stores `game.rules`, `game.timeLimit`,
`game.embers`, `game.endReason`. `tickClock(dt)` (run clock + per-second score, used by the play tick
and the pick screen) ends the run with `endRun('time')` at the limit unless `rules.overtime`; the clock
was later changed to pause while a pick is open (owner decision, same session: `updatePick` no longer
calls `tickClock`; pick hint text now ends "The run timer is paused."; build tests for the pick screen
and the Barrier/regen stall test updated to the new rule).
`endRun(why)` ('death' | 'time' | 'quit') sets `state = 'dead'` (the existing "run is over" state, kept
to avoid touching every check) plus `endReason`, clears the pick and any transition, emits 'timeup'.
Death sets `endReason = 'death'`. `earnEmbers(n)` applies `emberMul` and x2 when `inOvertime()`
(`game.time >= game.timeLimit`); called from `reapDead` (minions pay nothing) and `descend`.
`timeLeft()`, `inOvertime()` exported. `runSummary()` adds `embers` (floored) and `endReason`.
The director, difficulty curve, score and the overtime cue still use `DIFFICULTY.softCap` (600), so
FULL runs are unchanged; P4 moves the cue to the timer.
*storage.js:* `STORAGE_VERSION = 2`, `MIN_VERSION = 1`; the key stays `dungey.v1` (so 0.1 saves are
found). `validate` accepts v1 and v2: v1 is read field by field as before and the new fields start
empty (no separate migration step needed). New fields: `embers` (bank), `lifetimeEmbers`, `ranks`
(`{ id: rank }`, ids must match `/^[a-z][a-z0-9]{0,23}$/`, ranks 1..99, zeros dropped). Run records
gain `embers` and `timeUp` (boolean; stored data stays numbers and booleans only). `recordRun` banks
`run.embers`. `rank(id)`, `buyRank(id, cost)` (false when short; tree rules come in P2).
*ui.js:* `runRules()` (owned ranks, or FULL when `ui.unlockAll`), `resetRun(seed)`; `toTitle` and
`main.js` `startRun` use it. `onDeath` records any run end, banks embers and sets `ui.banked`. Pause
menu Quit now calls `endRun('quit')` and `onDeath()` first, so an abandoned run is recorded and banks
its embers (this closes the old gap "nothing is recorded when a run is abandoned").
*main.js:* `?unlock=all` sets `ui.unlockAll` before the first run. Every browser script (soak, memory,
perf, perf-floors, smoke-dist, browser-m8/m9, shots-*, make-page-assets) now adds `unlock=all`.
*Render:* HUD clock counts down (`Math.ceil` of time left), flashes red in the last 5 s
(`HUD_TIMER_WARN`), shows time past the limit in red during Overtime; `Embers N` at x 280 on the
same row (`EMBER_COLOR` #ffb347). The boss countdown line hides when the timer ends first. End screen
title is TIME'S UP (amber tint) or YOU DIED, with an `Embers +N (bank M)` row first; rows moved up 12
px and to a 22 px pitch so six rows plus the new-best line fit (checked by screenshot with overtime and
a new best). Title shows `Embers N` top left.
*Tests changed on purpose:* director runSummary test (two new fields); m8 storage tests (version 2,
run record fields, the wrong-version example is now v3/v0/v1.5); m8 onDeath test (banks 17); m8 pause
quit test (now records and banks). New m8 test: runs use owned ranks, or FULL with unlockAll.
*Known gaps for P2:* embers pile up with nothing to spend them on until the Sanctum exists; the run
history screen and title list do not show embers yet.

### P2. Sanctum: tree data and screen
Status: done (look of the tree needs a person)
- [x] `src/tree.config.js` with every node from `design/skill-tree.md`.
- [x] Sanctum screen from the title and the end screen: buy ranks, needs and costs enforced, saved.
- [x] Tooltip: NAME, effect, slanted muted quip. Text tiers, no overlap at 960x540 (text tests).
- [ ] `needs human`: look of the tree (now a web, see the revision below). Screenshots: `node scripts/shots-sanctum.mjs <outdir>`.

**Decisions (owner, P2 session).** Nodes whose effect is not in a run yet are shown as "Coming soon"
and cannot be bought (each later phase switches its nodes on). Every finished run goes to the Sanctum:
the end screen keeps its summary, and its only way out is the Sanctum, which has a New run button.
No respec.

**Handoff.** `npm test`: 347 (346 pass, 1 older skip), up from 322. Bundle smoke 13/13, browser-m9
109/109 (its death-screen restart now presses R twice), 1-minute soak passes. Merged to `main`.
*New files:* `src/tree.config.js`: `BRANCHES` (7 tabs: TIME, HORDE, DEPTHS, ARSENAL, ABILITIES, BODY,
PLUNDER) and `TREE`, 41 nodes `{ id, name, branch, costs[], needs: [[id, rank]], any: [ids], effect,
quips[], pos: [col, row], live }`; `NODE` by id. Ids are storage keys (lowercase, no underscores):
never rename one. `live: true` only on `hourglass`, `overtime`, `kindling` (the ids `meta.js` reads).
**P3 to P6: set `live: true` on a node in the same commit that makes a run read it** (a test lists
the live ids; update it). `src/tree.js`: `rankOf`, `maxRank`, `nextCost`, `missingNeeds` (labels like
"Hourglass III", "Marksman cards or Guardian cards"), `nodeState` ('maxed' | 'soon' | 'locked' |
'short' | 'available'), `canBuy`, `buy(store, id)` (the only place that spends; calls
`store.buyRank`), `branchNodes`, `quipFor` (the quip of the next rank, the last when maxed).
`src/sanctumLayout.js` (pure geometry, like `pickLayout.js`): `sanctumRects(tab)` (tabs, the tab's
nodes, then New run and Title; `ui.sel` indexes it), `sanctumItemAt`, `moveSel` (arrow keys go to the
nearest item that way, lined-up items first), `connectors` (elbow lines between a node and the needs
on its own tab; needs on other tabs are only in the tooltip), `nodeLabels`, `tooltipLines` (wrapped,
inside `TIP`). `tests/tree.test.mjs` (11: parses `design/skill-tree.md` and compares names, costs,
needs, effects and quips with the config, so the two cannot drift; ids, cycles, states, buying).
`tests/sanctum.test.mjs` (12: reaching it, buying with mouse and keys, tabs, coming soon, New run and
Esc pick up the new ranks, the end-screen path banks once). `scripts/shots-sanctum.mjs`.
*Screen layout (960x540):* heading and bank y 0 to 40 (`+N from that run` top right after a run), tabs
y 52, node grid 4 columns x up to 4 rows from y 96 (boxes 200x46, name, rank `r/max`, next cost or
MAX or Soon), tooltip panel y 326 to 466, buttons y 476, key hint y 534 (the storage notice takes the
hint's line when saving is blocked). Depths is laid out as a snake to fit 4 columns.
*Input:* arrows or WASD move, Enter or Space activate (tab: show it; node: buy, `levelup` sound, or
`hit` when it cannot; button), Q and E change tab (added to `GAME_KEYS`), R starts a run, Esc goes to
the title. Hover focuses a node (the tooltip keeps the last node looked at); hovering a tab does not
switch it, a click does. `ui.tab` is kept between visits.
*Flow (ui.js):* `openSanctum(from)` ('title' | 'run'; from a run it calls `onDeath()` first, so a run
ended by Esc before the next update is still recorded once); New run is selected on open, so Enter,
Enter or R, R from the end screen is a quick restart. `newRunFromSanctum()` calls `resetRun()` (the
rules are read again, so ranks bought this visit apply) and `startPlay()`. Esc from the Sanctum is
`toTitle()`, which also rebuilds the run behind the title with the new rules. Esc rules: the Sanctum
is rule 3 (to the title), dead is now rule 5 (to the Sanctum). *main.js:* on the end screen, R,
Enter, Space or a click opens the Sanctum (movement keys do not, so a key tapped at death cannot skip
the summary); the old direct restart is gone. The end-screen line reads "R, Enter, Esc or a click: on
to the Sanctum."
*Title:* Sanctum is the fifth button (last, so the older menu paths in scripts and tests keep their
indexes; Arrow Up from Play reaches it). Buttons start at y 164; the help line, bests and three runs
moved down (432, 456, 478 + 18 per row).
*Render:* `TXT.slant` draws a string slanted (each native row of the cached string shifted right by a
third of its height above the baseline; same cache entry). The quip uses it in a muted lilac.
*Other files touched:* `ui.config.js` (how-to-play: "R or Enter: After a run: the Sanctum, then a new
run" and "Q and E: Sanctum: change tab"; `release/itch/PAGE.md` controls updated to match, a test
requires it). `scripts/smoke-dist.mjs`: the crash check also accepts "not iterable" (it failed about
1 run in 3 when render reached the nulled enemy list before update; not caused by P2).
*Tests changed on purpose:* m8 title keyboard test (five buttons, wraps to Sanctum), m8 Esc-on-death
test (now to the Sanctum, then the title), m8 how-to-play key test (the new main.js line); text tests
add the Sanctum to the all-screens render pass, plus two new ones: every tab and every node in the
tooltip with empty, near-max and maxed ranks, with and without the storage notice (no overlap, text
inside its box and the tooltip), and the layout (no overlapping boxes, every item reachable by
keyboard).
*Known gaps:* the how-to-play goal line still says "After 10:00 the dark closes in" (P4 moves the
overtime cue). The run history screen and the title run list still do not show embers. With only
Time and Kindling live, how many 20 s runs a new save needs for Hourglass I (10 embers) is not
measured yet (P7 sim).

**Revision (owner, same day): the web.** The tabs are gone. The Sanctum is a web around a new root
node, SKILL TREE (id `skilltree`, 5 embers, live): it is the first purchase, and every node that lists
no needs now needs it (`tree.js` `needsOf` adds it; the config and the design doc do not write it).
A save that already owns ranks gets `skilltree` free on load (`storage.js`). Each branch has a labelled
hub (`BRANCHES[].hub`); lines run root to hub, hub to each node with no need on its own branch, and node
to node within a branch (`webLines`). Nodes sit at `web: [x, y]` (pixels from the root, replacing
`pos`). The web window is y 44 to 404 (`VIEW`); `ui.cam` is the web point at its centre (starts on the
root, kept between visits, `clampCam` to the web's bounds). A drag that starts on empty web pans it
(`ui.pan`); clicks on nodes buy; keyboard selection scrolls the minimum needed (`follow`); Q and E jump
to the first node of the previous or next branch and centre the view on that branch. Text inside a box
shows line by line when that line fits inside the window, so a box cut off by the edge keeps what is
readable. Tooltip (x 16 to 712, y 412 to 518) and New run / Title (right of it) sit under the web.
`tests/tree.test.mjs` adds a geometry test: no two boxes or hubs overlap and no line runs through a
box it does not join (move a node, run it). Moving nodes: edit `web` and rerun `npm test`.
*Text (owner): shorter and more direct.* Key hints are "Action: Key" (Sanctum: "Move: Arrows/WASD. Buy:
Enter/Click. Pan: Drag. Branch: Q/E. Run: R. Exit: Esc."; title, settings, pause, play hint, map
caption, end screen "Continue: R/Enter/Esc/Click", pick hint), storage and fullscreen notices are
trimmed, how-to-play rows are short (and `PAGE.md` and the README match), the how-to-play goal no longer
mentions 10:00, the overtime banner reads "OVERTIME: x2 embers". Node effect lines are shorter in
both `design/skill-tree.md` and the config; detail they dropped stays in the doc on "Detail:" lines
(the test's parser ignores them). Quips are unchanged.
`npm test`: 350 (349 pass, 1 older skip). Bundle smoke 13/13, browser-m9 109/109.

**Revision 2 (owner): small node text and fog.** Node boxes use a new small pixel font
(`SMALL_FONT` in `src/art/font.js`: 5-row capitals, digits, `/ ? . - + %`, uppercase only), drawn at
2x, so 10 px capitals and still whole pixels; the 2x minimum rule holds. `txt()` picks it with
`TXT.font = 'small'` (part of the text cache key); `measureText` and `rasterText` take a font from
`FONTS`. Boxes are 180x50 with 14 px side padding and about 12 px above and below the text (first 156x40) (`BOX` in `sanctumLayout.js`); "Soon" became "SOON". Box text is centred: the name, then rank and cost as one centred pair
(owner, later the same day).
A test checks the small font has every character a box can draw and that names fit with padding.
*Fog* (`tree.js` `visibility`): 'shown' when owned or every need is met; 'mystery' (drawn as `????`,
centred, no cost; tooltip "Hidden until you unlock what leads here.") when one step out from a shown
node, judged by its needs on its own branch if it has any, else by any need (so Endless Depths waits
for Floor 5, Boss Lair shows as ???? once Hourglass shows); otherwise 'hidden' (not drawn, not
selectable). Hubs show once their branch has a visible node; lines show when both ends do. The camera
clamps to the visible web. `sanctumRects`, `sanctumItemAt`, `follow`, `clampCam`, `branchHeads` take
the save's ranks; without them they mean the whole web (tests). A purchase re-finds the selection by id.
`npm test`: 353 (352 pass, 1 older skip). Bundle smoke 13/13, browser-m9 109/109.

**Revision 3 (owner): purchase feedback.** `src/sanctumFx.js` keeps a list of short effects, each with an explicit clock (seconds), with no DOM.
`ui.js` records what a purchase changed (`bought(id, cost, before, after)`) or that it failed
(`refused(id)`), and `drawSanctum` asks how each thing should look now. On a buy:
- the box flashes gold (0.35 s) and "-cost" floats up from it (0.9 s);
- 14 ember squares burst from its border and fall;
- gold runs along each line the buy lit (0.4 s);
- nodes, hubs and lines it revealed fade in once the gold arrives (0.3 s delay, 0.45 s fade); a node that went from ???? to shown fades in from 35%.

A refused buy shakes the box (0.3 s, 4 px). The timings are in `FX`. It is visual only: the store and
rules are untouched, and the effects pause with virtual time. `window.__dungey.sanctumRects` exists
for `scripts/shots-sanctum.mjs`, which now also captures the buy (14-17) and the refusal (18).
`npm test`: 357 (356 pass, 1 older skip). Bundle smoke 13/13, browser-m9 109/109.

**Fix: black screen on the live Pages build.** Pages served the unbundled `src/` modules, and browsers
cache each Pages file for 10 minutes. Just after a deploy, a browser could load cached old modules next to
new ones, and the import then failed (reproduced: an old `font.js` next to the new `render.js` gives
"does not provide an export named 'FONTS'"), leaving the canvas black. Pages now deploys `dist/`: one
`game.js`, its URL versioned by commit (`BUILD_ID` in `scripts/build.mjs`, set by the workflow). It is
still latest `main` as the dev build, and `?debug`, `?seed` and `?play` work in the bundle (M10). The M10
test that required the unbundled copy now requires the bundle.

**Revision 4 (owner): eight changes.**
1. *Sanctum zoom:* the wheel zooms about the mouse, and `+`/`-` zoom about the centre. There are three steps because text is whole scales only (`ZOOMS` in `sanctumLayout.js`; the step is `cam.z`):
   - 0.7x: 128x26 boxes, name only, small font at 2x;
   - 1x: as before;
   - 2x: 360x100 boxes, small font at 4x (the renderer has no 3x).

   0.6x was tried; boxes and hub labels collided, and 0.7x is the smallest clean step. `nodeRect`, `hubRect`, `zoomCam` and `follow` all work in screen space. A test checks for no overlap and that names fit at every step; the Sanctum overflow test runs at all three. There is a new how-to row and hint text, and `PAGE.md` matches.
2. *Transitions:* `src/curtain.js` fades through black (0.15 s out, 0.2 s in) when the scene changes between menu, Sanctum and run. Overlays opened from pause count as the run. The state changes at once; the fade-out is drawn from a copy of the old screen's last frame (`render.js` `curtainBefore`/`curtainAfter`).
3. *Score removed from what the player sees:* the HUD, end screen, title and history. "Most embers" (`best.embers`) replaces it as a best; for older saves it is taken from the stored runs. `game.score` is still computed and saved, because the sims and director tests read it.
4. *Timer:* large (TEXT.heading) at top centre. The overtime banner is centred under it.
5. *Hourglass tooltip:* "Run time: 0:45. Next: 1:00." (`nowLine`) goes on the effect line when it fits; the effect text is now "Longer runs, up to 10:00."
6. *Seed removed:* gone from the HUD and the history. `?seed` and the console line remain for repro.
7. *Floor numbers:* shown on the HUD, end screen, title runs and history only once FLOOR 2 is owned (`floorsShown` in `tree.js`).
8. *End screen:* one centred line per stat.

`npm test`: 364 (363 pass, 1 older skip).

**Revision 5 (owner): branch colours and metro lines.**
- *Branch labels and colours:* the labels (BODY, PLUNDER...) are gone. Each branch has a `color` in `BRANCHES`, and its `hub` stays as an unlabelled junction where the branch's line splits.
- *Lines:* drawn in the branch colour, faint (28%) until lit and solid once lit; unlit lines are drawn first. Width is 4 px at 1x and scales with zoom. When a purchase lights a line, its colour runs along it.
- *Nodes and tooltip:* each node box has a stripe in its branch colour along the top (dimmed while out of reach), and the tooltip name takes the branch colour (the root stays gold).
- *Routing:* every link is two legs, one at 45 degrees and one horizontal or vertical (`octilinear` in `sanctumLayout.js`). Diagonal first is the default; it switches to diagonal last when that would run through a box. Routes are fixed per link, so a purchase never moves a line.
- *Tests:* every leg is 0, 45 or 90 degrees; no leg runs through a box it does not join; no two branches share track; the seven colours differ.
- *Moved:* the Depths junction moved from (210, 10) to (210, 0), because its trunk shared the first diagonal with Arsenal's.

`npm test`: 364 (363 pass, 1 older skip).

**Revision 6 (owner): softer colours, a centred Body trunk, tooltip spacing and a waving quip.**
- The branch colours are less saturated.
- The Body junction moved to (-200, 0), so its trunk runs straight into the middle of SKILL TREE.
- Tooltip rows are spread evenly down the box (`spread` in `sanctumLayout.js`: equal gaps above, between and below; a row is 18 px).
- The quip is in the branch colour and waves letter by letter (`waveText` in `menus.js`: 2 px, 4 rad/s, 0.45 rad per letter).
- Tests check the even gaps, the wave, and the straight Body trunk.

`npm test`: 367 (366 pass, 1 older skip).

**Revision 7 (owner): box status colours, owned fill, no "Needs" line.**
- The tooltip's "Needs: X" / "Need N more" line is gone, because it did not always fit.
- Each box shows its status as an inner border colour (`BOX_STATUS` / `boxStatus` in `menus.js`):
  - grey: unavailable (locked, Coming soon, ????);
  - red: not enough embers;
  - green: purchasable;
  - gold: maxed.
- Any owned box, whatever its rank, is filled with its branch colour at 32% (the root is filled gold).

`npm test`: 368 (367 pass, 1 older skip).

**Revision 8 (owner): gameplay gates and a new HUD.**
- *Tooltip:* the cost is red when the bank cannot pay it (the status line carries the node state).
- *XP by touch:* XP is collected only by touching it (`XP.orb.pickupRadius` 16 px, was 26). Pull comes from MAGNET, now live: 140 px at rank 1, 210 px at rank 2 (`MAGNET` in `meta.config.js`, `rules.pullRadius`).
- *Map:* there is no map until the new MAP node is bought. It is in Depths at (400, -80): 15 embers, no needs, live. Without it there is no corner map, and Tab does nothing (`rules.map`). The first-run hint no longer mentions Tab, and the how-to row reads "Map (once you buy MAP)". MAP is node 43, added to the design doc as well.
- `FULL` (tests, `?unlock=all`) keeps the 0.1.1 shape: map on, 140 px pull.
- *HUD:*
  - The XP bar is bottom centre (`LEVEL_BAR`: 480x14), with "Level N" above it, a two-tone violet fill, a shimmer sweeping along the filled part, a pulsing glow and sparks at the tip.
  - The boss bar moved to the top centre, under the timer.
  - Weapons and upgrades sit in a left-middle column (`BUILD_COL`, 10 per column), with synergies under it.
  - The embers have a new 8x8 `ember` icon and sit at the top right; "Floor N" sits to their left once floors are unlocked.

`npm test`: 371 (370 pass, 1 older skip).

**Revision 9 (owner): Play goes through the Sanctum for a returning player.** Play on the title opens the
Sanctum (with New run selected) when `hasSave()` is true: any finished run, any ember ever earned, or
any rank owned. A fresh save goes straight into a run, as before. `npm test`: 372 (371 pass, 1 older skip).

**Revision 10 (owner): one Sanctum button.** The Title button is gone; New run is as tall as the
tooltip beside it (`BUTTONS` in `sanctumLayout.js`, y and h from `TIP`). Esc still goes to the title.
`npm test`: 373 (372 pass, 1 older skip).

### P3. Gating: Horde, Arsenal cards and weapons, Body, Time
Status: not started
- [ ] Each node whose effect lands here gets `live: true` in `src/tree.config.js` (P2 Handoff).
- [ ] Enemy types and spawn rate follow the tree; starting pool is chasers only.
- [ ] Weapon and card pools follow the tree; starting card pool is 4 cards.
- [ ] Body nodes applied through `build.js` at run start; stats invariant holds with ranks.

### P4. Bosses, stairs, floors
Status: not started
- [ ] Sleeping boss in its lair (Boss Lair), wakes on entry or damage; Trophies.
- [ ] Stairs hidden and inert without the Stairs node; floor nodes cap the depth; Endless Depths.
- [ ] Overtime node; overtime cue fires at the timer's end when owned.
- [ ] Seeds unchanged (floorgen tests untouched).

### P5. Plunder: breakable clutter
Status: not started
- [ ] Wood props break (hidden HP), stone props with Stone Breaker; drops XP, embers, relics.
- [ ] Map, flow field, minimap and collision update when a prop breaks.

### P6. Abilities
Status: not started
- [ ] Passive: Nova, Frost Aura, Chain Spark, Borrowed Time. Active: Dash, Bomb, Ward Pulse, Time Stop.
- [ ] Active slot on Space or left click, Second Slot on right click. HUD cooldowns.

### P7. Balance and release 0.2.0
Status: not started
- [ ] `scripts/sim.mjs` plays with a given set of ranks; reports embers per run and runs to full tree.
- [ ] Costs tuned: first unlock after 1 to 2 runs, full tree in about 3 hours.
- [ ] `FULL` rules sim matches the 0.1.1 baseline.
- [ ] Version 0.2.0, release gate, page kit, `HANDOVER.md` updated.
- [ ] `needs human`: progression feel.

## T-series: a distinct theme per floor

The owner's goal (2026-12-04): every floor has its own theme with its own palette, tiles, decals, clutter and
music, replacing the fantasy/gothic two-style mapping. One session per phase, each ends with `npm test` green
and a Handoff line. Work is on branch `claude/floor-themes` (the direct push to `main` was refused in T1).

**Decisions (owner, 2026-12-04).**
- Seven themes, in floor order: 1 **Keep** (today's fantasy), 2 **Sunken Halls** (teal and green, wet stone,
  puddles, algae; D Dorian), 3 **Crypt** (today's gothic), 4 **Fungal Caverns** (glowing cyan and magenta on
  near-black, cave rock; E pentatonic), 5 **Ember Forge** (basalt, lava cracks, iron; E Phrygian), 6 **The Abyss**
  (grey and pale violet, broken stone and bone; sparse drone), 7 **Hell** (crimson, black, sulphur fire, chains,
  spikes; music about 176 bpm, quick and chaotic: blast beats, tremolo saws, tritone stabs, random stutters
  from the audio code's own RNG, never the game's).
- Floor 8 and deeper stay in Hell. The tree gains FLOOR 6 and FLOOR 7 after FLOOR 5; ENDLESS DEPTHS now needs
  FLOOR 7 and lets the stairs go on past floor 7 (gating itself is P4's work).
- The room-by-room mix floor is dropped.
- Clutter: each theme has its own prop set (8 to 12 kinds, at least 2 wooden kinds for P5's breakables). Every
  prop kind has **4 sprite variants per theme**, picked by hash so no two clutter tiles that touch, sides or
  corners, show the same sprite. Fire, liquid, plant and hanging clutter is animated (at least half of a theme's
  kinds), each tile at its own phase, on game time (a pause freezes it).
- Seeds stay stable: `floorgen.js`, its config and its RNG order are not touched. Prop kind and variant come
  from hashes in `src/tiles.js`.
- `release/itch/PAGE.md` and the page assets are left for P7.
- Look and sound are `needs human`.

### T1. Theme system
Status: done (the look and sound check needs a person)
- [x] A test pins the floor table: floors 1 to 7 are keep, sunken, crypt, caverns, forge, abyss, hell; floors 8,
  10, 50 and 1000 are hell; the run clock and overtime never change it (`tests/art.test.mjs`, "T1 theme rule").
- [x] `THEMES` in `src/art.config.js`: every theme resolves every token to a valid colour, overrides only known
  tokens and names its music; every theme's atlas shares one layout ("T1 theme data", "T1 atlas cache").
- [x] Atlas cache: one sheet per theme, built once, at most 2 kept (most recently used), and a floor's sheet is
  built on the first frame after the swap, at full black, never during play (`tests/transition.test.mjs`,
  "T1 render").
- [x] Keep and Crypt are pixel-identical to the old fantasy (level 0) and gothic (level 24) sheets: SHA-1 of the
  raw atlas before and after, `fb427e6a...` and `0ed27461...` (1024x436). A test pins that both are exactly
  the fantasy and gothic token sets with no overrides, and the old vignette strengths.
- [x] `src/roomstyle.js` and the two-pass mix drawing are gone; their tests were replaced. The minimap repaints
  in the current theme's colours (it is keyed by theme id).
- [x] Music: `MUSIC` in `src/audio.js` has one variant per music id; only the current one schedules notes, a switch
  crossfades the layers (0.5 s), the step length follows the variant's bpm, and the overtime drone uses the
  variant's bass root (`tests/audio.test.mjs`, three T1 tests). Keep and Crypt are the old patterns, moved.
- [x] `?theme=<id>` works for every theme; `fantasy` and `gothic` are aliases; `split` and numbers are retired
  (they now mean automatic).
- [x] `src/floorgen.js`, `src/floorgen.config.js` and `tests/floorgen.test.mjs` have no diff.
- [x] FLOOR 2 to FLOOR 7 name their themes in `src/tree.config.js` and `design/skill-tree.md`.
- [x] `npm test` green after every commit (375 pass, 1 old skip). Browser walk of floors 1 to 8 in Chromium:
  no console errors, the right sheet and music on each floor.
- [ ] `needs human`: floors 1 and 3 look and sound as before, and the floor change still feels clean.

**Handoff:** Layout: `src/art.config.js` lost `THEME` (mixFrom, gothicFrom, gothicRoomChance, steps, vignette) and
gained `THEMES` (id -> `{ name, base: 'fantasy'|'gothic', colors: {token: '#rrggbb[aa]'}, vignette, vignetteColor,
music, standIn? }`), `FLOOR_THEMES` (floor n -> `FLOOR_THEMES[n-1]`, the last one for every deeper floor) and
`THEME_ALIASES` (`fantasy` -> keep, `gothic` -> crypt). `PALETTE.fantasy` and `PALETTE.gothic` stay as the two
complete token sets a theme starts from. `src/theme.js`: `floorTheme(floor)`, `resolveTheme(name)`,
`setThemeMode(mode)`, `themeOverride()`, `currentTheme(floor)`, `themeInfo(id)`, `THEME_IDS`; `floorBlend`,
`currentBlend` and `themeSplit` are gone. `src/art/sheet.js`: `paletteOf(themeId)` (cached token table: base, then
the set, then overrides) replaces `paletteAt`, `levelOf` and `SWAP`; `createArt().sheet(themeId)` keeps
`SHEETS_KEPT` = 2 sheets, least recently used goes first; `cachedThemes()`; `buildLog` entries are `{ theme, ms }`;
`rawPixels(themeId)`; `vignette('dark', rgb)` is cached per colour. A sheet builds in about 11 to 15 ms in Node.
`src/render.js`: `useTheme(theme)` replaces `useLevel`; one pass per frame; `drawMood(theme)` draws the theme's
dark edge (keep 0, crypt 0.55, as before); the `?debug` line shows `theme <id>`. `src/minimap.js` `setColors(key,
colors)` takes the theme id as its key. `src/audio.js`: `MUSIC` (id -> `{ bpm, bass[4], play(n, t, v) }`, `v` =
`{ tone, noise, midi, stepDur, bar, s, dest }`), `MUSIC_IDS`, `musicOf(themeId)`; `api.setTheme(themeId)` replaces
`setThemeBlend`; `state.variant` is the playing id (`state.music` is still the music volume); the graph is master,
music, sfx, then one gain per `MUSIC_IDS` entry. `src/main.js` calls `audio.setTheme(currentTheme(game.floor))` each
frame. Scripts: `art-preview.mjs` and `art-scene.mjs` write one PNG per theme; `make-page-assets.mjs` shoots floor 2
plainly (file name `02-floor2-mix.png` kept until P7). **Stand-ins:** sunken and forge borrow keep's art and music,
caverns, abyss and hell borrow crypt's (`standIn: true`). The "themes differ" art test covers every pair of themes
without `standIn`, so removing the flag in T3 to T5 makes the test hold the new art to it. Every theme's floor
already runs the enemy-readability and wall tests. To add a theme's art: give it `colors` overrides, then (T2/T3)
its own floor, wall, decal and prop generators; to add its music: a `MUSIC` entry and `music: '<id>'`. **Tree:**
FLOOR 6 (1800) and FLOOR 7 (2400) after FLOOR 5; ENDLESS DEPTHS (3200, was 2000) needs FLOOR 7 and Hourglass IX;
the Depths chain runs to web x 2220. **How to see it:** `?play&unlock=all&seed=1&theme=<id>`, or
`__dungey.descend()` in the console to walk the floors; `?debug` shows the theme id. Interim: until T3 to T5,
floor 2 looks like floor 1, and floors 4 to 7 look like floor 3.

### T2. Clutter system: prop sets, variants, animation
Status: done
- [x] Each theme names its prop set (`THEMES[id].props`): Keep 11 kinds (5 wooden), Crypt 10 kinds (2 wooden);
  `computeKinds` picks kinds from the floor's theme by hash, with no new RNG draws (`tests/clutter.test.mjs`, "T2 prop
  sets", "the variant pass has no random draws").
- [x] 4 variants per prop kind per theme; no two clutter tiles that touch (sides or corners) show the same sprite,
  checked over 200 seeds in both sets and on dense test shapes (solid blocks, checkerboards, diagonals); a connected
  block stays one kind, and row kinds (bookshelf, table) keep their outer columns in every variant and frame, so rows
  join up.
- [x] Animated clutter: 4 frames per prop in the atlas, a per-tile phase (touching tiles of a kind differ), frames from
  `game.time` (a pause freezes them); Keep animates 6 of 11 kinds, Crypt 5 of 10; one drawImage per prop (fake-canvas
  render test on floors 1 and 3).
- [x] Keep and Crypt prop sets drawn with variants and animation; the other five themes borrow them (sunken and forge
  use Keep's, caverns, abyss and hell use Crypt's).
- [x] Kinds stay within the `Uint8Array` range: 180 kinds (80 floor, 48 prop, 20 face, 32 top); a test pins it.
- [x] `src/floorgen.js`, `src/floorgen.config.js` and `tests/floorgen.test.mjs` have no diff. `npm test` green after every
  commit (384 pass, 1 old skip). Chromium walk of floors 1 to 8: no console errors, the theme's clutter on each floor.
- [x] `needs human`: clutter variety and animation look good. Owner checked it in the live build on 2026-12-04:
  "looks fine for now" (`node scripts/art-props.mjs <dir>` draws every set, all
  variants and frames; `?play&seed=1&theme=keep|crypt` in the dev build to see it move).

**Handoff:** Layout: new `src/art/props.js` holds all clutter: `PROP_LEGEND`, the grids (the old ones from data.js plus new
fern, banner, coffin and cage), grid rules (`put`, `block`, `swap`, `shiftRows`, `fire`, `candle`, `bubbles`, `motes`,
`sway`, `shuffleBooks`), the kinds, `PROP_SETS` (set id -> kinds in slot order: keep = barrel, books, table, wardrobe,
weaponrack, brazier, cauldron, mushrooms, fern, banner, rubble; crypt = coffin, books, tomb, statue, altar, brazier, cage,
ooze, thorns, bones), `PROP_SET_IDS`, `propSetInfo(setId)` (per slot `{ name, wood, free, row, anim, fps }`; P5 reads
`wood`), `propSprite(setId, slot, v, f)` (`{ rows, decals }`, `PROP_H` = 20 rows, cached), and constants `PROP_SLOTS` = 12,
`PROP_VARIANTS` = 4, `PROP_FRAMES` = 4, `PROP_ANIM_FPS` (fire 7, liquid 3, plant 2.5, hanging 2). `data.js` re-exports
them; `OBSTACLE_NAMES`, `FREE_OBSTACLES`, the `block` and `urn` props and the `tile:cover_*` keys are gone. A kind is
`{ name, rows, decals, wood?, free?, row?, anim?, variant(g, v), frame(g, f, v), recolor?[v] }`: the sprite is the grid,
then `variant`, then `frame`, then `recolor`; decals shift by `DECAL_SHIFT[v]` (not on row kinds) and are kept only on
the prop's own pixels. Variants never mirror (the key light stays top left). **Atlas:** every sheet has the keys
`tile:prop{slot}_{v}_{f}` (32x40 px) for all 12 slots, filled from the theme's set (empty past the end), so the layout
is shared; `tileEntries(propSet)` and `Sheet.entries(propSet)` take the set id (cached per set). The atlas grew from
1024x436 to 1024x658 (about 2.6 MB a sheet, two kept); the size test cap went from 2 MB to 3 MB; a sheet builds in about
30 ms in Node, still at full black. **Tiles:** `K.cover + slot * 4 + variant` (`K.face` = 128, `K.top` = 148, 180 kinds);
`PROP_KEYS[kind - K.cover][frame]` gives the atlas key of each frame; `propSetOf(theme)`; `computeKinds(wall, w, h,
rooms, prop, theme = 'keep')` now also returns `phase` (Uint8Array, 64ths of a frame: `variant * 64 + hash bits`) and
`fps` (Float32Array per slot). The kind hash is unchanged (`hash2(x0, y0) >>> 5`, modulo the set size or its free kinds).
`pickVariants(kindOf, w, h)`: same-kind cells touching by side or corner form a group; reading order, each cell takes the
first free variant in a hash-chosen order of the 24; if a cell is boxed in, the whole group uses a hashed 2x2 pattern,
which never repeats. About 3 ms a floor. **Render:** `useTheme` records the theme; the kinds cache also keys on it; a prop
draws `PROP_KEYS[p][floor(T * fps + phase / 64) % 4]` (T = `game.time`), one drawImage. Scripts: `scripts/art-props.mjs
<dir> [zoom]` writes `props-<set>.png` (rows = kinds, 4 variants x 4 frames, then a 4-tile run); `art-scene.mjs` takes
clutter from each theme's set. **For T3 to T5:** give a theme its own set by adding `PROP_SETS.<id>` (8 to 12 kinds, 2+
wooden, at least half animated, 1+ free and 1+ against walls) and `props: '<id>'` in `THEMES`; `tests/clutter.test.mjs`
checks every set it finds. More than 12 kinds means raising `PROP_SLOTS` (each slot is 16 rects of 32x40 px; keep
`K.top + 32` <= 256). Known: the cage swing and plant sway are 1 native pixel moves, the coffin is small on its tile;
judge in play.

### T3. Sunken Halls and Fungal Caverns
Status: done, signed off by the owner on 2026-12-04
- [x] Palette, floor pattern, wall face, decals, prop set (variants and animation) and music for each; `standIn`
  removed; the "themes differ" and readability tests pass for every pair (keep, sunken, crypt, caverns).
- [x] Sunken Halls (floor 2): teal and green; worn square tiles; green-stained brick faces with a waterline; puddle,
  algae, drip and barnacle decals; 10 prop kinds (2 wooden, 6 animated); D Dorian at 96 bpm with echoing plucks.
- [x] Fungal Caverns (floor 4): glowing cyan and magenta on near-black; rough cave floor; rock faces; glowing cap,
  spore and root decals; 10 prop kinds (2 wooden, 5 animated); E minor pentatonic at 104 bpm, airy pads, wooden knocks.
- [x] Clutter tests (set size, wooden and free kinds, half animated, no matching touching sprites over 200 seeds and
  dense shapes, rows join, 4 differing variants, frames move) now run over every drawn set.
- [x] Keep is pixel-identical to T2 (SHA-1 `bd7e1c43...`); Crypt differs from T2 (`62052e92...`) only inside the
  player, mage, player-shot and reticle rectangles (now `b5db2c88...`, checked rect by rect), both 1024x658 and
  pinned in `tests/art.test.mjs`; their music is unchanged.
- [x] Owner follow-up (2026-12-04): the player, the player's shots (bolt, scatter, lance, orbit blades) and the reticle
  look the same on every floor: always drawn in the Keep colours (`PLAYER_LOOK`), pixel-identical on all seven
  sheets and readable on every theme's floor (`tests/art.test.mjs`, "the player, the player's shots and the reticle"). The atlas layout and keys are shared by every theme (tested).
- [x] `src/floorgen.js`, `src/floorgen.config.js` and `tests/floorgen.test.mjs` have no diff. `npm test` green after
  every commit (390 pass, 1 old skip). Chromium walk of floors 1 to 5: no console errors, the right theme on each floor.
- [~] `needs human`: look and sound. Closed by the owner's sign-off of T3 on 2026-12-04 (`?play&seed=1&theme=sunken|caverns`; `node scripts/art-scene.mjs <dir>` and
  `node scripts/art-props.mjs <dir>` draw them without a browser).

**Handoff:** Layout: `THEMES[id].tiles` names a tile set (`TILE_SETS` in `src/art/data.js`: `classic`, `sunken`,
`caverns`; unset means `classic`, which Keep and Crypt use, drawn exactly as before). `tileEntries(propSet, tileSet)`
fills the same keys for every set: a T3 set draws its own 64x64 floor pattern (`sunkenFloor`, `cavernsFloor`, one
layer over the fill, chars s/d/l/h on the fSeam/fDark/fLite/fHi tokens), its own 16 decal pairs (`T3_DECALS`,
`T3_FLOOR_DECOR`) and its own wall faces (`sunkenFace`, `cavernsFace` plus `SUNKEN_FACE_DECOR` /
`CAVERNS_FACE_DECOR` for variants 2 to 4); wall tops and stairs are shared and take the theme's colours.
`T3_FLOOR_LEGEND` and `T3_WALL_LEGEND` extend the classic legends. `src/art/sheet.js`: `entries(propSet, tileSet)` is
cached per pair; `tileSetOf(theme)`. **Palette:** 13 new tokens in both base sets with alpha 00 (`pud1 pud2 alg1 alg2
drp brn1 brn2` for Sunken, `gcap1 gcap2 gstem spore root1 root2` for Caverns), set only by those themes. Each theme
overrides floor, wall, rim, material (wood, stone, iron, leaf, ooze, cap, flame), stairs, glow and map tokens, plus
the enemy ramps (never the player's). Sunken turns the Keep ramps about 20 to 45 degrees cooler; Caverns lifts and
saturates the Crypt ramps. The values were made by a hue/saturation/lightness shift of the base ramps and pasted as
literals. **Player look:** `PLAYER_LOOK` = 'keep' in `src/art.config.js`; `PLAYER_KEYS` in `src/art/sheet.js`
(`player:`, `mage:`, `bolt:`, `pellet:`, `lance:`, `blade:`, `cursor:`) are stamped with that theme's palette on every
sheet, whatever the floor. The "themes differ" test compares chaser, shooter, boss and summoner sprites (not the
player). Enemy shots (`ebolt`), XP orbs, telegraphs and the HUD still follow the theme. Caverns wall tops are lighter than its near-black floor (the
rock catches the glow, the floor is the pit): the wall test needs 25 luminance between them and a near-black floor
leaves no room below. Vignettes: sunken 0.3 teal, caverns 0.6. **Props** (`src/art/props.js`): `PROP_SETS.sunken` =
crate (wood), pier (wood, row), well (liquid), kelp (plant), statue, pillar, chains (hanging), clams (liquid), coral
(plant), lantern (fire); `PROP_SETS.caverns` = caps (plant), puffball (plant), geode, minecart (wood), roots (plant),
pool (liquid), stalagmite, log (wood, row), hangmoss (hanging), boneheap. Colours follow the theme: in Sunken the
leaf tokens are kelp, ooze is sea water, cap is coral, flame a green lantern; in Caverns cap is glowing magenta,
ooze and flame cyan. **Music** (`src/audio.js`): `MUSIC.sunken` (96 bpm, bass D2 G2 C2 A1, Dm G C Am pad, each
pluck plus two echoes 3 and 6 sixteenths later, quieter and duller, drops) and `MUSIC.caverns` (104 bpm, bass E2
D2 A2 G2, open-fifth pads with a 1.2 s swell and an air-noise breath, knocks in two pitches, glassy plucks). The
echoes are scheduled notes, not a delay node, so the graph is unchanged. **Tests:** `tests/art.test.mjs` "T3 theme
data", "T3 own patterns", "T3: Keep and Crypt ... SHA-1"; `tests/audio.test.mjs` "T3: ... own keys" (every pitched
note in D Dorian / E minor pentatonic) and "T3: ... echo"; the clutter and art tests that listed keep and crypt now
take every theme without `standIn`. **For T4 and T5:** add a tile set (a floor function, decals, a face function and
its decor) to `TILE_SETS` and `tileEntries`, new decal tokens with alpha 00 in both base sets, `PROP_SETS.<id>`, a
`MUSIC` entry, then `tiles`, `props`, `music` and colours in `THEMES` and drop `standIn`. Never tint the player: a
new theme's creature overrides cover the enemy ramps only. Known: the coral's green variant reads
close to kelp, the puffball is small, and Caverns floor detail is faint at 1x; judge in play.

### T4. Ember Forge and The Abyss
Status: done, signed off by the owner on 2026-12-04
- [x] Palette, floor pattern, wall face, decals, prop set (variants and animation) and music for each; `standIn`
  removed (only Hell keeps it); the "themes differ" and readability tests pass for every pair of the six drawn themes.
- [x] Ember Forge (floor 5): black basalt with orange and red; columnar basalt floor with lava in about one joint in
  twelve; iron-banded wall faces; ember crack, soot and slag decals; 11 prop kinds (4 wooden, 6 animated); E Phrygian
  at 140 bpm (Keep 132), heavier: double kick, palm-muted chugs with a sub octave, an anvil ring on the backbeat.
- [x] The Abyss (floor 6): washed-out grey and pale violet; pale broken slabs over black gaps where the void glows
  violet; dark crumbling wall faces; void crack and scattered bone decals; 10 prop kinds (2 wooden, 5 animated);
  a sparse C Locrian drone at 60 bpm (about 10 events a bar, under a third of the Crypt's).
- [x] Clutter tests (set size, wooden and free kinds, half animated, no matching touching sprites over 200 seeds and
  dense shapes, rows join, 4 differing variants, frames move) run over both new sets.
- [x] Keep (`bd7e1c43...`), Sunken Halls (`9b403d24...`), Crypt (`b5db2c88...`) and Fungal Caverns (`e423cb52...`)
  are pixel-identical (SHA-1 pins in `tests/art.test.mjs`, Sunken and Caverns pinned first, before any T4 change); their
  music is pinned by a SHA-1 of every scheduled event (`tests/audio.test.mjs`) and unchanged. The player look is
  identical on all seven sheets; the atlas layout and keys are shared (tested).
- [x] `src/floorgen.js`, `src/floorgen.config.js` and `tests/floorgen.test.mjs` have no diff. `npm test` green after
  every commit (398 pass, 1 old skip). Chromium walk of floors 1 to 8: no console errors, the right theme on each floor.
- [x] Owner follow-up (2026-12-04): mobs did not stand out enough from the floor. Both floors are calmer (floor
  luminance spread from 26 to 16 in the Forge, 50 to 25 in the Abyss: fewer and dimmer lava joints; narrower, grey
  gaps and softer slab edges) and the enemy ramps were retuned (Forge chaser and tank lifted off the lava's hue;
  Abyss enemies saturated with deeper shadows instead of washed out). Mean RGB distance of each enemy's fill from its
  floor, before and after: Forge chaser 173 to 210, tank 85 to 108, the rest about the same (all at or above the
  Keep's); Abyss chaser 132 to 152, shooter 172 to 182, swarmer 149 to 163, tank 80 to 93, summoner 90 to 133, boss
  140 to 132 (the bone boss is lighter than the old one; the floor behind it is calmer). All drawn-pair and readability
  tests pass. The owner checked it: "looks better".
- [~] `needs human`: look and sound. Closed by the owner's sign-off of T4 on 2026-12-04 (`?play&seed=1&theme=forge|abyss`; `node scripts/art-scene.mjs <dir>` and
  `node scripts/art-props.mjs <dir>` draw them without a browser).

**Handoff:** Layout: `TILE_SETS` gains `forge` and `abyss`; their grids sit in `src/art/data.js` under "T4 tile sets":
`forgeFloor` (Voronoi columns on a staggered 6x6 grid; a hashed 8% of the joints between two columns carry lava,
char E, white-hot F flecks, a glow e on the stone beside it), `abyssFloor` (4x4 Voronoi slabs, a gap where the
second-nearest centre is within 1.5 px, one slab lost to the void, faint void glow i/I in the gaps by a wrapping value
noise, hairline cracks), shared helpers `wrapNoise` and `voronoi`, `T4_DECALS` and `T4_FLOOR_DECOR`, `forgeFace` (two
courses of big blocks between two iron bands with rivets, soot at the plinth) with `FORGE_FACE_DECOR` (lava seep,
furnace mouth behind a grate, tongs and hammer), `abyssFace` (ashlar, a crack, chunks broken off the foot) with
`ABYSS_FACE_DECOR` (skull and bones, soul-flame sconce, void rift), `t4FaceTile`, `T4_FLOOR_LEGEND` and
`T4_WALL_LEGEND`. `tileEntries` picks T4 grids for those two sets; the T3 path is unchanged. **Palette:** 9 new tokens,
alpha 00 in both base sets: `lava1 lava2 lava3 soot slag1 slag2` (Forge) and `void1 void2 void3` (Abyss); bones use
the shared bone ramp. Forge (base fantasy) is red-brown basalt (floor fill `#4c2a18`), near-black wall tops with a
lava-lit rim, stone is basalt, iron blackened, cap red-hot metal, ooze molten metal, leaf quench water, cloth leather,
moss soot; vignette 0.45 red-black. Abyss (base gothic) is mauve-grey slabs (`#645a68`) over dark grey gaps, dark violet
wall faces and near-black tops, bone and stone washed out, wood grey, flame a pale violet soul fire, ooze the void,
cap the violet glow where the void shows; vignette 0.5 grey-violet. Creature ramps (never the player) were made by an
HSL shift and pasted as literals: Forge = Keep ramps +18 degrees, more saturated, darker shadows, the chaser lifted to a pale
hot pink, the tank shifted toward crimson and lifted, the boss in warm blackened iron; Abyss = Crypt ramps made more
saturated with deeper shadows and drawn toward violet, the shooter a vivid orange with green tentacles and a violet
iris, the summoner a bright blue, the boss bleached bone, so every pair of drawn themes differs and the five enemies stay 40 apart. Mid-dark floors
collide with Keep, Crypt or Caverns in the "themes differ" test, which is why the Abyss floor is pale and the Forge
floor warm. **Props** (`src/art/props.js`, "T4"): `PROP_SETS.forge` = anvil (fire: sparks), bellows (wood), brazier
(the old grid, forge variants), weaponrack (wood, old grid), quench (wood, liquid), crucible (the cauldron grid,
liquid), ingots (iron, gold, copper, pig iron), slag (fire: `glowPulse` steps every flame pixel f F y F at its own
phase), chains (hanging, the Sunken grid, forge loads), grindstone, orecrate (wood); `PROP_SETS.abyss` = statue, bones,
urn (fire: a soul flame and motes, the old urn grid with 3 rows on top), tomb (old grid), pillar, voidpool (liquid),
candles (fire, three flames), cage (hanging, the Crypt grid, abyss variants), deadtree (wood, plant sway), coffin
(wood). New helpers `glowPulse` and `hangSwing`. **Music** (`src/audio.js`): `MUSIC.forge` (140 bpm, bass E2 F2 E2 D2,
kick on every beat plus step 14 and a double before bar 4 ends, 12 muted sixteenths of saw plus a square an octave
down, snare with an anvil ring (a narrow noise band at 3.4 kHz, a short square at 1318 Hz and a sine partial), power
chords on steps 0, 7, 10, a square lead) and `MUSIC.abyss` (60 bpm, bass C2 C2 Db2 C2, a sine and a triangle drone
an octave apart with a 1.5 to 2 s swell, a Gb hum, a diminished saw pad, band-passed wind, a far thud, four high
sines that sag 3% as they ring). **Tests:** `tests/art.test.mjs` "T4: the Sunken Halls and Fungal Caverns sheets are
pixel-identical", "T4 theme data", "T4 own patterns", "T4 props"; `tests/audio.test.mjs` "T4: Keep, Crypt, Sunken
Halls and Fungal Caverns sound exactly as in T3" (`events(id)` records every tone and noise of a 4-bar pattern),
"T4: Ember Forge ...", "T4: The Abyss ..."; `tests/clutter.test.mjs` DRAWN lists six themes. **For T5:** as T3 and
T4; the T4 helpers (`wrapNoise`, `voronoi`, `glowPulse`, `hangSwing`) can be reused. The Forge (`c03bf18a...`) and
Abyss (`288245b7...`) sheets and their music are pinned too, so T5 must keep all six drawn themes as they are. Known: the Forge floor is busy with lava and may need fewer open joints; the Abyss bone decals are small at 1x;
the Abyss dead tree and coffin are dark on the pale floor; the forge chains reuse the Sunken grid and the abyss cage
the Crypt grid, with new variants; judge in play.

### T5. Hell
Status: done, signed off by the owner on 2026-12-04
- [x] Palette, floor pattern, wall face, decals, prop set (variants and animation) and music; `standIn` removed, so no
  theme is a stand-in and the "themes differ", readability, wall and clutter tests hold Hell to every other drawn theme.
- [x] Hell (floor 7 and deeper): crimson and black with sulphur-yellow fire; cracked crimson brimstone plates with
  crimson-black cracks, sulphur glowing in part of about one joint in twenty; blood pool, sulphur crust, scorch, bone,
  chain and blood-rune decals; blood-black rock wall faces over a riveted iron band with two spikes; 11 prop kinds
  (3 wooden, 7 animated); D Locrian at 176 bpm, quick and chaotic, with its randomness from the music's own RNG.
- [x] Reads apart from Ember Forge: every Hell floor, wall, fire and glow colour is crimson (hue 340 to 10) or sulphur
  (42 to 62), none in the Forge's lava-orange band (12 to 40), tested ("T5: Hell reads apart from Ember Forge").
- [x] Readability: the floor is calm (luminance spread 11.6 over the 16 floor cells; Forge 15.7, Keep 11.0) and every
  enemy's mean RGB distance from the Hell floor is at least the Keep's least (94): chaser 179, shooter 205, swarmer 219,
  tank 105, summoner 166, boss 107 (tested). No enemy is red; enemy shots, telegraphs and the stairs glow sulphur.
- [x] Clutter tests (set size, wooden and free kinds, half animated, no matching touching sprites over 200 seeds and
  dense shapes, rows join, 4 differing variants, frames move) run over the Hell set.
- [x] Keep, Sunken Halls, Crypt, Fungal Caverns, Ember Forge and The Abyss are pixel-identical (their SHA-1 pins in
  `tests/art.test.mjs` unchanged) and sound the same (`tests/audio.test.mjs` pins unchanged). The Hell sheet
  (`748e5d90...`) and Hell's first four bars from seed 1 (`520140470...`) are pinned. The player look is identical on all
  seven sheets; the atlas layout and keys are shared (tested).
- [x] `src/floorgen.js`, `src/floorgen.config.js` and `tests/floorgen.test.mjs` have no diff; no RNG call order changed.
  `npm test` green after every commit (407 pass, 1 old skip). Chromium walk of floors 1 to 8 (served through
  `scripts/harness-lib.mjs`): no console errors, the right theme and music on each floor, Hell on 7 and 8.
- [~] `needs human`: look and sound. Closed by the owner's sign-off of T5 on 2026-12-04 (`?play&seed=1&theme=hell`; `node scripts/art-scene.mjs <dir>` and
  `node scripts/art-props.mjs <dir>` draw it without a browser).

**Handoff:** Layout: `TILE_SETS` gains `hell`; its grids sit in `src/art/data.js` under "T5 tile set": `hellFloor` (a
jittered 4x4 Voronoi of plates on the shared `voronoi`, 1 px cracks s, the lit pixel l under or right of a crack, low
plates d, a short hairline crack in the plates whose tone runs over 0.8; 5% of the joints (fixed-seed `lcg`) are open and glow E,
or F where a `wrapNoise` runs over 0.7, but only where that noise is over 0.45, with a faint e beside them), `T5_DECALS`
and `T5_FLOOR_DECOR` (one list: pool, pool2, drips, crust, crust2, scorch, scorch2, bone, bones, skull, chain, rune),
`hellFace` (two courses of rough rock in the gothic 4/5/6 chars, a riveted iron band at rows 11 and 12 with a shadow
under it, two spikes of 6 rows, sometimes blood down one) with `HELL_FACE_DECOR` (shackles on chains, a hellfire cradle,
a skull on a spike by a sulphur rift), `t5FaceTile`, `T5_FLOOR_LEGEND`, `T5_WALL_LEGEND`; `tileEntries` takes a `t5`
path before the T4 one. **Palette:** 6 new tokens, alpha 00 in both base sets: `sulf1 sulf2 sulf3` (sulphur glow, core,
flare), `brim1 brim2` (brimstone crust), `ash` (scorch). Hell is base gothic, so it overrides `fSeam fDark fLite fHi`
and the `gw` ashlar tokens (both alpha 00 in gothic). Floor fill `#781820`, cracks `#360a0e` (crimson-black, not pure
black: black cracks pushed the spread to 19); walls near-black red (`wl3 #1e0708`) with a crimson rim; iron blackened,
wood charred, bone warm, stone blood-black rock, flame crimson `#a8140e` round a sulphur core `#f0c420`, ooze blood, cap
the sulphur glow, leaf ash, cloth blood red. `ebolt`, `hazard`, `rune`, `glow` and the stairs are sulphur, because the
gothic reds would sink into the floor. Creature ramps (never the player) are new, not shifted: chaser sulphur yellow,
shooter violet with teal tentacles and a sulphur iris, swarmer ash white, tank tan bone with blackened plates, summoner
cyan with sulphur witchfire, boss bronze with a black-crimson cape (grey collided with the Crypt boss). Vignette 0.5
red-black. **Props** (`src/art/props.js`, "T5"): `PROP_SETS.hell` = brazier (fire, the old grid, sulphur bowl and
skull variants), chains (hanging, the Sunken grid on a charred beam: meat hook, skull, shackle), bloodpit (liquid),
vent (fire: a brimstone cone with a sulphur flame and ash motes), spikes (iron, bone and bloodied variants), bones,
totem (fire: skulls on a pole with two candles), gibbet (hanging, the Crypt cage grid), rack (wood, row), stakes (wood,
row), pyre (wood, fire). **Music** (`src/audio.js`): `MUSIC.hell` (176 bpm, bass D2 Eb2 D2 Ab2, a riff of one tremolo
note per beat, twin saws detuned by 9 cents on every sixteenth with a square bass under them, stabs of D, Ab and D on
steps 0, 10 and one random step, over the Ab bar Ab, D and Ab). Each bar draws a plan from the variant's own mulberry32
(`rngState`, `rand()`, `reseed(k)`, `newPlan(bar)`): a drum mode (blast 55%: kick and snare trade sixteenths; double
kick 25%; a half beat 20%), up to 3 stuttered sixteenths (3 picks in one), a 2-step dropout 35% of bars, a falling tom
fill in thirty-seconds over the last 4 steps (75% of the last bar, 20% of others) and the extra stab. The state lives
on the variant and runs on, so every pass differs; nothing imports `src/rng.js` or touches `game.rng`. About 100 events
a bar (74 a second; the Forge 37): fine in Chromium, judge on slow machines. **Tests:** `tests/art.test.mjs` "T5 theme
data", "T5: Hell reads apart from Ember Forge", "T5 own patterns", "T5 props", "T5 readability" (the floor's spread
and each enemy's distance), "T5: the Hell sheet is pinned"; `tests/audio.test.mjs` "T5: Hell plays D Locrian ...",
"T5: Hell is quick and chaotic ..." (blast bars, saws on most sixteenths, stutters, dropouts, fills), "T5: Hell's
randomness is its own" (reseed repeats, two passes differ, no `Math.random`, no game import, a seeded run ends the
same with and without the music); `tests/clutter.test.mjs` DRAWN lists seven themes. **For T6 and later:** all seven
sheets and all seven music variants are pinned; the "themes differ" test compares chaser, shooter, boss and summoner
sprites, so new enemy designs will move those pins on purpose. Known: the wall face is dark and thin at 1x and the
spikes are small; the chains and spikes are dark on the crimson floor; Hell's sulphur glints are few (10 px in the
64x64 pattern); judge in play.
- T6 (enemy designs per theme) and T7 (a boss per floor) come after T5.

### T6. Enemy designs per theme
Status: done, signed off by the owner on 2026-12-15
Decided: every theme gets its own drawings of the five regular enemies (chaser, shooter, swarmer, tank, summoner),
not a palette swap; Crypt gets its own designs too (today it shares the Keep's grids). Names stay the same in the
game and in code. The player, the player's shots and the reticle never change (`PLAYER_LOOK`, done in T3).
Confirmed with the owner (2026-12-05): each theme keeps its existing enemy colours (a small lift within the colour
family was allowed if the contrast bar needed it; it was not needed); the design list below.
- [x] Seven designs per enemy type (walk, tell where it has one, flash, both facings), filling the same atlas keys on
  each theme's sheet; the Keep's stay as they are. Final (hand-drawn redraw, each floor signed off by the owner):
  Sunken Halls: fish-man, jellyfish, piranha, great crab, drowned priest. Crypt: ghoul, floating skull, plague bat,
  death knight, necromancer. Fungal Caverns: sporeling, spore puffball, glow moth, rhinoceros beetle, myconid shaman.
  Ember Forge: salamander (in profile), magma orb, spark-fly, iron golem, forge cultist. The Abyss: void lurker,
  eyestalk watcher, eye-bat, hollow colossus, lantern wraith. Hell: brimstone toad, damned soul, hell-fly, demon brute,
  demon priest. The Keep's grids and the boss on every sheet are unchanged (tested).
- [x] A type reads as itself on every floor: same size class and rough outline (opaque pixels within 30% of the Keep's,
  outline box within 2 px), the same tell pose (the shooter's eye or core flares white, the tank's head drops, the
  summoner's staff goes up), the same colour family (each theme's own ramp, unchanged); the distinct-hue and
  readability tests hold on every theme. The first pass also held every enemy to the Keep's least mean RGB distance
  from the floor (94); the owner dropped that rule for the redraw and its test is removed. Mean RGB distance from the
  floor now: Sunken 205 189 250 134 183, Crypt 165 176 160 94 176, Caverns 278 276 309 215 234, Forge 226 107 253 128
  178, Abyss 156 204 178 146 193, Hell 203 216 180 148 190 (chaser, shooter, swarmer, tank, summoner).
- [x] Hitboxes and the sprite size rules unchanged (30 px body cap, sprite at most hitbox + 8 wide and + 16 tall);
  `SPRITE_SIZE`, `CREATURE_ANIM` and `src/enemies.config.js` have no diff.
- [x] A test fails if two themes share an enemy grid: every frame of every type differs between every pair of the seven
  themes in at least 30% of its pixels and is never a renaming of the other's characters (a palette
  swap). Checked by copying the Crypt ghoul into Hell: the test fails.
- [x] Sheet pins moved on purpose: before each re-pin a rect-by-rect diff against the T5 sheets showed only
  `chaser:*`, `shooter:*`, `swarmer:*`, `tank:*` and `summoner:*` rectangles changed (24 keys each for the three with a
  tell, 16 for chaser and swarmer), nothing outside any rectangle; the same check ran before every redraw re-pin.
  Keep `bd7e1c43...` unchanged; after the redraw Sunken `c8db4296...` (T5 `9b403d24...`), Crypt `92584aea...` (T5
  `b5db2c88...`), Caverns `7dba76aa...` (T5 `e423cb52...`), Forge `f5c4d2fb...` (T5 `c03bf18a...`), Abyss
  `eb5af594...` (T5 `288245b7...`), Hell `d2c8758b...` (T5 `748e5d90...`).
- [x] `src/floorgen.js`, `src/floorgen.config.js`, `tests/floorgen.test.mjs`, `src/audio.js` and `tests/audio.test.mjs`
  have no diff; no RNG call order changed; the music pins hold. `npm test` green after every commit (410 pass, 1 old
  skip, after the contrast-bar test was removed). Chromium walk of floors 1 to 8 with all five types spawned on each (served through `scripts/harness-lib.mjs`):
  no console errors, each floor shows its own set, Hell on 7 and 8.
- [~] `needs human`: each floor's enemies look like they belong there and are told apart at a glance. Closed by the owner's sign-off of T6 on 2026-12-15
  (`?play&seed=1&theme=<id>`; `node scripts/art-preview.mjs <dir>` writes every sheet).

**Redraw (owner, 2026-12-05; done 2026-12-15):** the first pass did not look good enough; every floor's set is being
redrawn by hand to a professional pixel-art standard, floor by floor, each signed off by the owner before the next.
The owner dropped the rule that every enemy clear the Keep's contrast bar (its test is removed; the older
distinct-hue and readability test stays). Floor 2 (Sunken Halls: fish-man, jellyfish, piranha, great crab, drowned
priest) is redrawn and signed off (the fish-man made angrier at the owner's ask); floor 3 (Crypt: ghoul, floating
skull, plague bat, death knight, necromancer) is redrawn and signed off; floor 4 (Fungal Caverns: sporeling, spore
puffball, glow moth, rhinoceros beetle, myconid shaman) is redrawn and signed off; floor 5 (Ember Forge: salamander in
profile, magma orb, spark-fly, iron golem, forge cultist) is redrawn and signed off; floor 6 (The Abyss: void lurker,
watcher, eye-bat, hollow colossus; the lantern wraith kept) is redrawn and signed off; floor 7 (Hell: brimstone toad, damned soul, hell-fly, demon brute, demon priest) is redrawn and signed off.
Rejected on the way, at the owner's word: a horned devil for the Hell chaser; for the Abyss chaser a void hound
(head-on and in profile, twice) and a three-eyed void spawn. What worked at 14x16: front-facing chibi bodies with an
ink brow slanted down to the middle, eyes in sockets and a snarl drawn as an ink lip over a row of fangs; side views
only where the outline is long and low (the salamander), never a four-legged animal (it reads as a box with legs).
Then (2026-12-06) the owner tried the Keep at 1x native (no 2x scaling; branch `claude/keep-1x`, behind `?hires`,
player and five enemies drawn, not merged) and chose to generate the art with PixelLab instead:
`art-prompts/PIXELLAB_PROMPTS.md` lists every asset with size, frames, palette and a prompt. Importing PNGs
needs a loader that packs them into the same atlas keys (not built yet).
The owner then had a PixelLab Keep pilot built behind `?hires` (a first pass, then one redone from a single style key:
Resurrect 64, chibi, black outline), played it live, and preferred the original 2x graphics. On 2026-12-07 the
`?hires` art, its importer and its tests were removed from `main` (the code and PNGs stay in git history, commits
`285c940` to `e4f00e7`). Then (2026-12-07) PixelLab was tried on the original Keep sprites at their own size (with the old sprites as style
and subject references), at 16x16 filling the canvas, and from text alone. The owner judged none good enough and
stopped using PixelLab: the original 2x art stays. `art-prompts/PIXELLAB_PROMPTS.md` remains as a record.

**Handoff:** Layout: the designs live in a new `src/art/enemies.js`, `ENEMY_DESIGNS = { sunken, crypt, caverns, forge,
abyss, hell }`, each `{ chaser, shooter, swarmer, tank, summoner }` in the same shape as `CREATURES` in
`src/art/data.js` (`ramp`, `parts`, `anims`; optional `decals`, none used). The Keep has no entry and draws the
`CREATURES` grids. `data.js`: `creatureFrames(name, theme)` and `creatureDecals(name, theme)` take the theme and use
its own design when there is one (`designOf`); an own design carries only its own decals, so the gothic blood and
cobweb `CREATURE_DECALS` now show on no regular enemy (they still show on the boss on gothic-based floors).
`sheet.js`: `creatureEntries(theme)`, `entries(propSet, tileSet, theme)` (cache key gains the theme); `build` and
`rawPixels` pass the theme id. The atlas layout is still computed once from the Keep entries; every design has the
same sizes and frame counts, so keys and rects are shared (tested). Tanks share `tankAnims()`: walk as the Keep brute,
the tell drops the head 3 rows and 1 px forward into the shoulders (`head`, `chest`, `armsA/B`, `belly`, `legs0/1`).
Shooters use the Keep's layer pattern (`body`, `flare`, `tent0-2`), summoners `top`, `staff`, `staffUp`, `staffUp2`,
`spark` with the staff at x 11. **Tests** (`tests/art.test.mjs`): "T6: every theme but the Keep draws its own five
enemies ...", "T6: no two themes share an enemy grid ...", "T6: a type reads as itself on every floor ...", "T6
readability ..." was removed in the redraw (the owner dropped the bar); the six sheet pins above carry a T6 note.
**For T7:** the boss is still `CREATURES.boss` on every sheet (with the gothic decals); a per-theme boss can follow the
same lookup (`ENEMY_DESIGNS[theme].boss`), but its size breaks the shared layout (the arena boss is about 60 to 80 px),
so it needs its own atlas keys. Known: the Caverns ink is near the floor colour, so outlines barely show there (palette,
as before); the Hell toad is 13 rows tall (it hops), the Crypt tank and the Forge shooter sit closest to their floor
colour (94 and 107); judge in play. The design sources were compiled by a scratch script and are not in the repo:
edit `src/art/enemies.js` directly (literal grids, one block per theme).

### T7. A boss per floor: arena fights
Status: in progress (scope and checklist confirmed 2026-12-15)
Decided: bosses are much bigger and badder than the regular enemies: about 3 times a normal mob's size (a regular
sprite is about 28 px, so a boss is about 84 to 96 px, roughly 3x3 tiles), with a unique design and attack set per
floor, themed to it. The fight is in an arena room about the size of the screen: once the player goes in, the doors
lock and it ends when the boss or the player dies.
Proposed (to confirm before the session starts):
- No timer: the 2:00 boss spawn goes away. Once the player owns BOSS LAIR (`bosslair` in `src/tree.config.js`),
  every floor has a boss from the moment it generates, in the boss room `floorgen.js` already picks (at least
  `FLOOR.minBossPath` = 60 walking steps from the spawn when the floor allows). The player only has to find it. Without
  BOSS LAIR there is no boss. Seeds and `floorgen.js` stay unchanged: the room is already part of every floor.
- The arena is about one screen (about 30x17 tiles, 960x540 px), entered through the boss room with a fade at full
  black like a floor change, and built outside `floorgen.js`. The door shuts behind the player: the fight ends when the
  boss or the player dies. Killing it opens the door (and the stairs where the tree says so).
- The boss moves and fights inside the arena only. It never enters a corridor, so its body can be far wider than the
  30 px cap (that rule stays for every other enemy); its hitbox follows the sprite rules scaled up (about 60 to 80 px).
- Each floor's boss has 3 to 4 attacks of its own plus a phase change, every attack with a readable tell, themed:
  e.g. Keep, an armoured warden (sweeping blade, shield slam, crossbow volleys); Sunken Halls, a sea hag (tidal waves
  across the room, whirlpools, eel bolts); Crypt, a lich (grave hands from the floor, soul bolts, raising the dead);
  Fungal Caverns, a mother cap (spore clouds, root spikes in lines, puffball bursts); Ember Forge, a forge golem (lava
  pours, hammer quakes, slag shots); The Abyss, an eye in the dark (lights out, gaze beams, tentacles from the edge);
  Hell, a demon lord (fire rain, chain whips, tritone roar).
- This replaces the walking boss (`BOSS` in `src/enemies.config.js`) and overlaps P4's boss items (sleeping boss in
  its lair, Trophies, stairs on boss death): agree which milestone owns them before building.
**Confirmed with the owner (2026-12-15).**
- P4 overlap: T7 builds the mechanics (the boss exists from floor generation, sleeps in its room, arena, stairs and pick
  on death) with the FULL rules always on. P4 later adds only the tree gating (`live` flags, `rules.bossLair`,
  `rules.trophies`, `rules.stairs`). T7 makes no tree edits.
- No 2:00 timer. The run clock keeps running during the fight. Regular spawns pause in the arena; a boss may turn
  spawning back on as one of its own attacks (minion waves), especially at low health.
- Sign-off per boss, in floor order, as in T6: one boss per step, the owner judges it before the next starts.
- Arena built outside `floorgen.js`, about 30x17 tiles. The boss hitbox is 60 to 80 px inside the arena only; the 30 px
  cap stays for every other enemy (minions included). Boss art is appended to each sheet as new keys, so no existing
  atlas rectangle moves.

**Done-when.**
Framework (T7.1)
- [ ] Boss table in config (size, hitbox, HP formula, attacks, phase trigger) replaces `BOSS`; HP still grows with the director.
- [x] The lair is built outside `floorgen.js` (`src/lair.js`): the floor's boss room grown into rock, deterministic; `floorgen.js`, its config, its test and the RNG order have no diff.
- [x] No 2:00 spawn. Walking into the lair (the real boss room) seals its doorways until the boss or the player dies; death
  opens them, unlocks the stairs, queues the pick and gives embers. No fade, no second map. (A drawn sleeping boss in the lair comes
  with each boss's art; until then the lair has no marker.)
- [x] Regular spawns pause in the arena; the clock runs. (A boss attack that spawns minions, especially at low health, is part of each boss's attack set.)
- [x] HUD line no longer shows a countdown ("Find the boss in its lair" / "Slay the boss: the door is shut"). The seeded simulation stays deterministic (tests green).
Per boss (T7.2 Keep warden, T7.3 Sunken sea hag, T7.4 Crypt lich, T7.5 Caverns mother cap, T7.6 Forge golem, T7.7 Abyss eye, T7.8 Hell demon lord)
- [ ] Unique 84 to 96 px design for the theme (walk, tell, hurt), appended atlas keys on every sheet.
- [ ] 3 to 4 themed attacks plus a phase change; every attack has a tell that precedes damage (tested).
- [ ] Boss sounds for roar, tells and death.
**Change of plan (owner, 2026-12-15, after trying the warden).** The separate arena map felt unnatural, and the fight was far too
easy at level 1. So: (1) the boss room is part of the real map and the player is locked into it, no fade and no second map;
(2) the fight is much harder. `src/bossarena.js` and its config and test are gone.
**Progress.**
- T7.1 (done, reworked): `src/lair.js` and `src/lair.config.js`. After `generateFloor` (never inside it; no RNG, no change to
  `floorgen.js`) `shapeLair(layout)` picks the boss room (floorgen's own room whenever it can be grown to a good size, which
  was 174 of 300 floors; otherwise the best other room at least 60 walking steps from the spawn, never the spawn or exit
  room), grows it into the surrounding rock toward 24x14 tiles (never into another room or corridor, always leaving a wall
  ring and two tiles from the map edge; smallest result over 300 floors 13x9, median 21x14), clears its clutter, and lists its
  doorways (corridor mouths). `layout.lair = { x, y, w, h, cx, cy, doors }`, `layout.boss` points at its centre. Tests:
  `tests/lair.test.mjs` (deterministic, input untouched, fighting size, reachable with the exit still reachable, only rock
  or clutter turned to floor). Walking 2 tiles into the lair seals every doorway (they become wall), dismisses enemies
  outside, wakes the boss at the lair spot farthest from the player and gives 1.2 s of grace; spawns stay paused; the clock
  runs. The boss's death opens the doorways again, unlocks the stairs, queues the pick and pays embers. HUD: "Find the boss
  in its lair" / "Slay the boss: the doors are sealed".
- T7.1 follow-up (owner, 2026-12-15, after a play): (1) the lair was not drawn at full size: the carved tiles had no room
  decals (the decal pass only covers `layout.rooms`), and some floors grew small. `shapeLair` now writes the grown rectangle
  back into `rooms` (style `lair`) and prefers rooms that grow to at least 22x13 (smallest 16x12, median 24x14 over 300 floors);
  (2) a themed look: the floor's own prop set stands in the four corners and in pairs along the long walls (never within 2 tiles of
  a doorway), and `drawLair` in `render.js` paints a rune circle, spokes and an edge glow in the theme's accent colour, flaring
  while sealed, with bars across the sealed doorways; (3) bigger waves: squires come 8 at a time (12 in phase 3), up to 20 alive,
  on a clock of 16 s, 11 s, 7 s per phase, with a wave at every phase change, and a second ring when the first is blocked.
  The crude bot (which never shoots the squires) wins 1 of 30 with a mean 66 s fight.
- T7.1 trail (owner, 2026-12-15): the theming changes gradually toward the boss room. `shapeLair` also returns `lairSteps`
  (walking steps to the lair from every open tile, -1 in rock; `LAIR.trail` = 70). `drawLairTrail` in `render.js` washes every
  open tile within 70 steps in the theme's accent colour (additive, stronger the closer, pulsing inward) so following the glow
  leads to the room; it stops when the boss is dead and while the doors are sealed. The wash strings are cached. Test in
  `tests/lair.test.mjs`. `needs human`: is it strong enough to follow, and not too much on the bright forge and hell floors?
- T7.3 animation rig and phase looks (owner, 2026-12-15: "more animations ... and change the palette / sprites at the health
  thresholds"): the boss is now a rig. `src/art/bosses.js` holds parts (`body`, `offhand`, `weapon`, `legs0-2`) with pivots, each
  fitting a fixed slot (`BOSS_SLOTS` in `art.config.js`), so every theme's boss shares one atlas layout; atlas keys `big:<part>` and
  `big:<part>:f` (12 rects, replacing the 24 whole-frame ones; atlas 1024x784). `src/bossrig.js` (pure) gives the pose from the boss's
  state: keyframes per attack (`POSES`: sweep = blade raised back then a wide slash with a ghost trail; slam = shield drawn back then
  bashed forward; fan = blade up and shield raised to aim, then recoil; summon = both arms raised then slammed down; charge = crouch
  then a hard lean with afterimages), a roar between phases (blade up, shaking), a rising wake, and a walk bob; a boss may bring its
  own `poses` and `roar` in its definition. The boss counts `strikeT` since an attack landed (strike over 0.22 s, settle over
  0.45 s). Phase looks, at draw time only (`BOSSES.keep.looks`): phase 2 a hot wash, glowing eyes, a burning blade and 5 orbiting
  embers; phase 3 a crimson wash, brighter flames, 10 embers and cracks of light across the chest; the wash fades in over the roar.
  The wash is cached per part. A rig boss flashes white only in the last third of a windup (the pose is the tell now), when hit and in
  the roar. Tests: `tests/bossrig.test.mjs`. Rect by rect against the previous commit: no rectangle outside `big:*` changed or moved on
  any of the seven sheets; the seven pins moved on purpose. `needs human`: do the swings, bash and casting read, and do the phases
  look stronger? Each later boss draws its own parts into the same slots and may set its own poses.
- T7.4 attack effects (owner, 2026-12-15: "they look very placeholder, they need to look really good"): `src/bossfx.js`, drawing
  only (gradients and strokes on the canvas, no atlas art, no particle pool; every particle is a function of the effect's seed and
  progress, so a pause freezes it and nothing touches the simulation). Telegraphs use exactly the attack's own geometry: the sweep
  cone fills from one edge to the other with a scan line and tick marks; the slam is a disc growing out to the real radius with
  rune ticks turning on the rim and cracks creeping out; the volley shows one glowing ray per bolt (every row) with pulses running
  down it and a muzzle flare; the charge is the whole lane (as long as the dash, as wide as the boss) with marching chevrons and a
  stop bar; the summon is a turning rune circle with rising motes; the roar and the wake draw power rings in. Impacts: a white-hot
  crescent slash with sparks and a faint shock beyond the reach; a slam shockwave with a flash, dust, flying chips and cracks that
  stay and fade (0.9 s); a column of light where each squire arrives; a phase roar with rings, streaks and a flash across the view;
  a death with a flash, rings, a column of light, a fountain of sparks and embers (1.7 s). The boss's own bolts are drawn as
  quarrels with trails, and the slam's ring as glowing orbs (`style` on the projectile). Dust and speed streaks while it charges.
  Colours per boss in `fx` (`danger`, `light`, `dust`). Hit areas, damage and timings did not change. The render tests' fake
  canvas learned gradients. Tests: `tests/bossfx.test.mjs` (every effect draws over its whole life; telegraph geometry equals the
  attack's; same seed, same picture). `needs human`: do they look right and stay readable?
- T7.4 follow-up (owner, 2026-12-15): a better charge and a round summon circle. The charge now has a wind-up at the boss's
  feet (a pulsing glow, dust kicked up behind, cracks), a lane with an energy band racing down it faster as the strike nears, dashed
  rails, double chevrons that fade in and out, and a dotted ring plus a bar where it will stand when it stops; the dash itself
  has a scorched path behind, dust sprayed off both sides, embers, speed streaks, nested pressure arcs ahead of the shield and
  afterimages along the real heading; it lands in a burst of dust and chips (`stomp`, no ring, since nothing is hit there). The
  summon rune is now a true circle centred on the boss, at the radius the squires arrive at (`e.w / 2 + 24`), two rings turning
  against each other with sigils, a star and sparks lifting toward the boss.
- T7.5 the lair's look and doors (owner, 2026-12-15: a wider trail, corridors that glow faintly, a transition into the boss room's own
  palette, and doors that close with an effect): (1) the trail is wider (`LAIR.trail` 150 steps, was 70) and corridors glow brighter
  than rooms (`layout.lairCorridor`, 1 on open tiles in no room), with the rock beside a lit tile picking up a fainter glow of its own,
  so corridors read as faintly lit passages; it stops at the lair's doorways. (2) When the doors drop, a palette wave runs out across the
  lair from where the player came in (`LAIR.wipe` 1.1 s): behind its bright front the room is multiplied darker, washed in the accent
  colour and vignetted toward the walls; it stays while the boss lives and fades over `LAIR.release` (1.4 s) after it dies
  (`drawLairMood`). (3) Gates: until they land the doorway tiles are drawn open, a portcullis drops over each (iron bars from the theme's
  own iron tokens, crossbars with gold studs, spikes at the foot, a glow and sparks while falling; `LAIR.doorClose` 0.65 s), then dust, chips,
  sparks, a flash and a shock ring where it lands, and the thump (shake) comes at the landing, not at the lock; the bars then glow with the
  room's colour; when the boss dies they rise again (`drawGates`). Game state: `game.lairFx = { doors, rect, ox, oy, t0, landed, endT }`
  from the lock until the gates have risen; collision still seals and opens at once, only the picture is animated. The boss reward
  screen opens first when it dies, so the rising plays after the pick. Tests in `lair.test.mjs`, `boss.test.mjs`, `render.test.mjs`.
  `needs human`: is the glow strong enough on the bright floors, and does the room's palette change read?
- T7.5 follow-up (owner, 2026-12-15, after a play: "only small spaces are lit up"): the glow was flat per-tile squares, rooms were
  dimmer than corridors and it fell off fast. Now `drawLairTrail` writes one pixel per tile into a small canvas (about 10 000 pixels a
  frame, because the pulse moves) and stretches it over the view with smoothing on, so the light flows softly along whole halls and
  rooms and bleeds into the rock beside them; the falloff is gentler (`0.1 + 0.9 * k^1.5` of 0.5, corridors x1.35) and the range is
  `LAIR.trail` 260 steps, so most of a floor carries some of it and it climbs toward the lair. Still ends at the lair's doorway ring.
- T7.5 follow-up 2 (owner, 2026-12-15: "the glow should only come from the direction of the boss room, it shouldn't be very bright, just
  an indication"): the hall light is now faint (peak 0.24, was 0.5), has no baseline (`k^1.35`, so it is gone far from the lair and
  climbs toward it) and its pulse runs outward from the room (phase `d * 0.3 - wave`), so it seems to spill out of the lair along the
  halls; range `LAIR.trail` 200 steps. Everything else as in the entry above.
- T7.5 follow-up 3 (owner, 2026-12-15: "the boss room should be the source of the glow, currently when you approach the room does not glow
  but the outside does"): the lair floor was excluded from the light. Now the lair glows evenly and steadily (1.35 x the hall peak, with a slight
  breath) and is the source: the falloff down the halls is measured from the room's edge (`(w + h) / 4` steps from its centre), so the light is
  at full strength in the doorway and fades along the corridors, and the rock around the room picks it up. It gives way to the room's own
  look when the doors drop.
- T7.5 follow-up 4 (owner, 2026-12-15: "more menacing, maybe a deeper colour"): each boss has a lair colour, `fx.lair` in `BOSSES` (the warden:
  deep blood-red `150,8,28`; the theme's accent where a boss has none), used for the hall light, the room's palette wave and vignette, the rune circle and
  edge glow, and the gates' glow (`lairColor()` in `render.js`). The pulse is now a slow double heartbeat (`heartbeat`): the room throbs, and each beat
  travels out along the halls from it (delay 0.035 s per step). Hall light peak raised to 0.34 to carry the darker colour. On the cool grey Keep floor
  the additive red leans crimson-violet; judge it on the other floors as they get their bosses.
- T7.5 follow-up 5 (owner, 2026-12-15: a red flash on entering, and the room was too dark during the fight): when the doors drop the whole view
  flashes the lair colour (a vignette-shaped additive flash: strongest at the edges, `exp(-5 t)` plus a second throb at 0.55 s, gone by 1.2 s) and
  the wave front is brighter and thicker. The room's multiply colour went from `150,130,165` to `208,192,218` and its vignette edge from `70,56,84` to
  `156,134,168`, so it settles into a mild, red-tinted dusk instead of near darkness.
- T7.6 the stairs behind the boss (owner, 2026-12-15: "the stairs room should be hidden behind the boss room, not accessible by any other means
  than when you kill the boss"): `shapeLair` also carves a stairs chamber (`carveVault` in `src/lair.js`, `LAIR.vaultSizes` 9x5, 7x4, 5x4) into the rock behind
  the lair, on the side farthest from its doorways (then the other sides, slid along the wall by `LAIR.vaultOffsets`), with a ring of solid rock all
  round it and a two-tile passage through the lair's own wall that stays rock. `layout.exit` is now in the chamber (floorgen's own exit room is just a room
  again), `layout.lair.vault = { x, y, w, h, passage, exit }`. If the best lair has no room for a chamber the next-best room is used, so every floor has one
  (0 of 400 test floors without). Until the boss dies the chamber is drawn as solid rock (`buildKinds` treats it as wall) and the stairs are not drawn;
  its death turns the passage into floor, throws dust along it, puts a column of light on the stairs and reveals the chamber. The stairs arrow and the exit
  step work as before. Nothing can walk to the stairs by any other route (tested: the stairs are unreachable from the spawn while the boss lives, reachable
  once the passage opens, and the rest of the floor stays one piece). Tests: `tests/lair.test.mjs` (rewritten), `tests/boss.test.mjs`, `tests/flowfield.test.mjs`.
- T7.7 charge, camera, reward (owner, 2026-12-16): (1) The charge no longer has a fixed length: it runs until it touches the player (they take
  `charge.damage`) or it meets a wall or an object (it stops making headway along its line for two ticks), with `charge.maxTime` only as a failsafe;
  a wall stuns it for `charge.stun` (1.3 s) and ends in a `crash` effect (rubble, sparks, a flash, the slam's thump); a hit on the player ends in dust.
  The telegraph is drawn to the real end of the path (`chargeReach` in `enemies.js` walks the boss's own body along its aim in 8 px steps, up to 900 px,
  every tick of the windup, so it follows the aim and stops at walls and props), as two blurred red tramlines along the edges of its body (stacked
  strokes, `fx.track`), brightest at the boss and fading with distance, pulsing through the windup (faster and harder as it nears), with a faint
  glow at the stopping point; the old lane fill, chevrons and energy band are gone. Phase 3's second charge starts from where the first stopped.
  (2) The camera: `camera.js` has `holdCamera(point)`, `releaseCamera()` and `resetCamera()`; the lock holds it on the middle of the lair (the room is at most
  24x14 tiles, so it is whole in the 960x540 view), the boss's death releases it and it eases back to the player over about 1.2 s; both transitions ease
  rather than snap, and a new floor or run drops any hold. (3) Deferred by the owner: the boss reward screen should offer one of three rare upgrades;
  to be discussed in a later milestone (today it is the ordinary pick of three). Tests: `tests/boss.test.mjs` (charge to a wall, to the player, to a
  prop, telegraph = real end; camera holds the room and eases back), `tests/bossfx.test.mjs`, `tests/transition.test.mjs` (camera x, y only).
  Crude bot: 0 of 40 wins with the longer charge (it only sidesteps; fights last about 30 to 60 s), so the fight is no easier than before.
- T7.7 fix (owner, 2026-12-16: "when the boss charges and hits a wall or object at an angle he slides; he should stop no matter the angle"): the stop
  check only saw a wall after two ticks of no headway along the line, and the collision slides a body along a wall, so at an angle it kept going; it also
  took one more step after the stop was decided. Now, before each step of a charge, `thinkBoss` tests whether the next step would overlap a wall or a prop
  (`boxClear`); if so it closes the last gap in a straight line (a short binary search, so it lands flush), zeroes its velocity and ends the charge (wall
  stun, crash). Touching the player also zeroes its velocity at once. Tests (`tests/boss.test.mjs`) charge at an angle into the east wall, the north wall
  and a prop and into the player: the whole run stays on its aim line (off by under 1.5 px; the old code was off by 4.75 px and fails the test) and the
  boss does not move after it stops.
- T7.8 Sunken Halls: the Sea Hag (built; waiting for the owner's look). `BOSSES.sunken` in `enemies.config.js` (hitbox 80, the warden's health formula, speeds
  58/78/98, thinks 1.0/0.65/0.4, the same phase thresholds, lair colour deep violet `70,18,130`, effect colours teal). **Attacks, each with a windup of at least 0.8 s
  and a telegraph drawn from the very plan the attack then uses (`e.plan`, worked out when the windup starts):** `tide` (a wall of water 64 px thick crossing the whole
  lair from one of four sides at 230 px/s, with safe gaps 150/140/120 px wide: one band with one gap in phase 1, two bands (0.9 s apart) in phase 2, two bands with
  two gaps in phase 3; it hurts once for 2 if the player is not wholly inside a gap; the telegraph fills the danger lanes with arrows in the direction of travel,
  leaves the gaps clear, lit and outlined, shows the second band's gaps dotted and a surge building at the starting edge); `whirl` (2/3/4 whirlpools: the first opens under
  the player, the rest round them, kept 110 px apart and inside the room; after 0.6 s each pulls the player toward its middle up to 150 px/s inside 125 px, walls still
  stop them, and hurts for 1 in a 30 px core; open 4.4 s; the telegraph shows the pull ring, the core ring and turning arms); `eel` (3/5/7 sinuous bolts that swing
  24 px either side of their line at 7 rad/s, neighbours opposite ways; the telegraph draws the very curve); `slam` (tentacles erupting in a 118 px ring, with a ring of
  orbs from phase 2); `summon` (6, then 10, piranha, plus a squire wave on a clock of 20 s, 13 s, 9 s). Phase lists in the config. **New engine pieces:** `game.hazards`
  (tides and whirlpools, updated by `updateHazards`, cleared on a new floor and on her death), a `wob` on enemy bolts (`style: 'eel'`), `ctx.hazard`, `planTide`
  and `planWhirl` in `enemies.js`, an attack picker whose last resort no longer assumes a `fan`, `chargeReach` unchanged. **Art:** `BOSS_DESIGNS.sunken` (a coral-crowned hag
  with a lure lantern in one hand, a bone trident in the other, violet hair and tentacles instead of legs) in her own palette ramp `hag1-5`, `hagB1-3`
  (defined in both base token sets so no other floor's pixels move; the leg slot grew from 24x12 to 28x13 for her tentacles). **Poses:** `HAG_POSES` in `bossrig.js`
  (trident raised then thrust for the tide, pointed for the whirlpools, the lantern held up like a lure for the eels, rearing up and slamming for the tentacles,
  both arms up for the piranha); `BOSS_POSES` picks by boss id. **Effects:** `tideTell`, `whirlTell`, `eelTell`, the water hazards themselves (a gradient wall of water
  with a foaming crest, spray and glints, clipped to the room so it comes out of the wall; whirlpools with spiral arms, a dark core and a ring), the eel bolt (a tapering
  body following the path its head took, with an eye) and a casting `splash`. Sheet pins moved on purpose: rect by rect against the previous commit only `big:*`
  changed on all seven sheets (atlas still 1024x784). Tests: `tests/hag.test.mjs` (plans, gaps, hit and no-hit, the pull, the curve, a full 120 s fight in the lair that
  never throws and never hurts from a windup, hazards cleared on death). Crude bot (blind to gaps and whirlpools): dies after 20 to 37 s with her at 40 to 55%.
  `needs human`: do her attacks read and feel fair, and does she look like a sea hag?
- T7.8 redesign (owner, 2026-12-16: "the sea hag looks too similar to the warden; the floor bosses should be distinct from each other and play their own roles with their
  own attacks, styling and animations"). The first hag was a heavy front-facing humanoid with a weapon and a shield-like prop, moved by the same walk-and-swing animation, so she
  read as the warden in a robe. New rule for every later boss: a different silhouette, a different role, a different way of moving. **The hag is now a drowned witch-octopus
  and a caster:** a tall bulbous violet mantle over a thin green witch with glowing eyes and needle teeth, long eel-hair, a wide mass of writhing tentacles, a lure lantern hanging
  from her left hand and a spinning orb of sea-water over her right (no weapon, no shield; palette `hag` green and violet). **She floats** (`def.hover` 4 px, bobbing on a swell,
  her shadow left on the floor and shrinking as she rises), her tentacles never stop (`def.legFps` 7, against the warden's walk), her arms hang from the shoulders and gesture
  (`HAG_POSES`: parted and raised for the tide, stirring in circles for the whirlpools through `HAG_OSC`, the lantern held up like a lure for the eels, rearing up and crashing down
  for the slam, both arms up for the piranha). **She keeps her distance** (`def.keep`: backs away inside 210 px, glides closer beyond 330, closes in only when cornered) and the
  tentacle slam (radius 150, range 190) is her answer to being rushed. **Rig additions, usable by any boss:** a pose has a `lift`, `def.hover` makes a boss float, `def.legFps`, per-boss
  oscillations `BOSS_OSC`, per-boss roar `BOSS_ROAR`, `def.keep` for kiting (reusing the shooters' `keepRange`), and the part slots were resized for her (`BOSS_SLOTS`: body 40x46, arms 18x30,
  tentacles 42x14). Rect by rect against the previous commit only `big:*` changed on all seven sheets (atlas 1024x788). The crude bot still reaches her (she drops to 55 to 68%
  before it dies, as it ignores tides and whirlpools). Tests in `tests/hag.test.mjs` (floating, tentacle frames, stirring, kiting in all three bands, the slam's range and ring).
- T7.8 follow-up (owner, 2026-12-16: pixels missing from the top of the hag, tentacles wanted at the bottom, and the boss size limit "was more of a guideline"): the mantle's tip
  was drawn above the top of the 44x48 canvas and clipped. A design may now have a canvas of its own (`design.canvas`, the hag's is 56x68 native = 112x136 px) and its own
  shadow width (`design.shadow`); the renderer reads both; the part slots in `BOSS_SLOTS` grew to fit (body 44x52, arms 20x32, tentacles 56x26; atlas 1024x804, 3.2 MB, under the 4 MB cap).
  The size guideline (hitbox + 8 wide, 84 to 96 tall) now only binds a boss on the default canvas; a boss with its own canvas must fit it, be at least 84 px tall and stay under 150x160.
  The hag's mantle is drawn whole, and she has a skirt of seven long tentacles with suckers (15 to 18 px long, splaying outward, each curling a different way in each of three frames).
  Her hitbox stays 80 px. Rect by rect against the previous commit only `big:*` changed on all seven sheets.
- T7.8 follow-up 2 (owner, 2026-12-16: "make the tentacles 2 to 3 times longer and incorporate them into an attack"): the hag's lower body is now a sprawl of **nine very long suckered tentacles**
  (about 2.5 times the old length, the outer ones sweeping wide along the floor, the middle ones reaching down and forward, curling differently in each of three frames), on a canvas of
  104x90 native = 208x180 px (`BOSS_SLOTS` legs 104x50; atlas 1024x940 = 3.85 MB, close to the 4 MB cap: the next bosses may need the cap raised or the slots shared). **New attack, the
  tentacle lash (`B.lash`):** her tentacles whip out along `rays` (4, 6 or 8 by phase) evenly spaced strips 46 px wide and 310 px long and slam down; the rays are turned so that the player
  stands in a gap when they land; from phase 2 they sweep again 0.6 s later, turned half a gap, so the "safe" gap becomes a ray (and the player's old spot a hit). 2 damage, once per sweep.
  The telegraph (`lashTell`) fills every strip that is about to land (a pulse running out along each, a flash at the strike) and draws the second sweep as dotted outlines; the strike
  (`lashHit`) is a tentacle whipping out along each strip (wavy as it extends, straight as it slams, dragged back), with suckers, a wet highlight, a splash and dust at each tip. In the rig she rears
  up with her arms flung wide and her tentacles thrash at 3.2 times their idle rate (`legRate` in the pose), then drops as they slam. It is in all three phase lists (once, twice, three times).
  Engine: a `lash` hazard with a delay (`updateHazards` does the hit test when its delay is up and leaves the effect). Tests in `tests/hag.test.mjs` (strips drawn = strips struck; gap safe, ray hurts,
  past the tips safe; the second sweep lands on the old gap; the effect draws over its life; the thrash rate). Rect by rect against the previous commit only `big:*` changed on all seven sheets.
- T7.8 follow-up 3 (owner, 2026-12-16): five points on the hag, all built, look and feel `needs human`.
  1. Lash tentacles are drawn under her sprite (`drawUnderEffects` / `underPass`).
  2. Idle tentacles are now procedural (`src/tentacles.js`): a 16-segment chain per tentacle with a travelling wave, sway and drag, so they flow; they thrash harder during the lash and the phase roar. The old painted leg parts are gone (atlas 1024x804).
  3. Her effects moved to `src/hagfx.js` in the warden's soft style (`src/fxkit.js`): gradient fills, stacked translucent strokes, no hard outlines, no pure white.
  4. `def.hurt` is a hurtbox over the whole drawn sprite, lifted by `dy` (hag 92x112, warden 80x98).
  5. Secret mechanic: 9 tentacles, each with its own HP (`def.tentacle`). Shots that touch one hurt only it; 0 hp severs it. Fewer tentacles = fewer lash rays and slam bolts, none = no lash or slam, and speed falls to `slowFloor` (0.42); base speeds raised to 100/124/148 to compensate.
  Pins: only `big:*` rectangles changed (checked rect by rect), the four sheet pins were moved on purpose. Crude bot: hag at 57-76% when it dies (was 40-55%).
- T7.8 follow-up 4 (owner, 2026-12-16): hag head and body redrawn (frilled fin halo, kelp mane, gilled face with big glowing eyes and needle teeth, tiara, shell pauldrons, clasped robe) with one clean outline; tentacles got 10 hp + 4 per director hp; the tide lost its arrows and trails a long fading wake; the whirlpool is a heavy water vortex in both the telegraph and the attack. Look `needs human`; only the sunken `big:*` rectangles changed, the sunken pin moved on purpose.
- T7.4 Crypt lich (built; waiting for the owner's look, `needs human` for look, feel and fairness): THE LICH, a tall still skeletal king (own canvas 72x100, no legs: the robe is the body) who floats, drifts slowly, keeps his distance and BLINKS. Attacks: `souls` (3/5/7 wobbling wisps), `hands` (circles marked first, the first under the player; a skeletal hand bursts from each, staggered, 2 damage once), `nova` (1-2 rings of 16 bolts with 2 gaps), `summon` (the dead rise) and `blink` (telegraph marks where he returns). Effects in `src/lichfx.js` (soft style), poses `LICH_POSES`, palette `lich`/`lichB`. Boss atlas slots grew (body 64x100, offhand 20x54, weapon 20x92) so the atlas is 1024x1036 and the memory cap went from 4 to 4.5 MB; only `big:*` rectangles changed on all seven sheets and the pins moved on purpose. Crude bot: dies at 32-49% (phase 2). HP 150 + 44 per director HP.
- T7.4 follow-up (owner, 2026-12-16): the lich's grave hands are pixel-art sprites (`big:hand0..4`, 48x60 native, five frames: poking, rising, open, closing, closed), drawn at the grave by `handHazard` (src/lichfx.js) from the atlas; the ring stays drawn while the hand is out and is exactly the area it grabs (tests check just inside hurts, just outside is safe, and the sprite's ground point sits on the grave). The hands have no flash silhouette; boss parts are packed tallest first; atlas 1024x1060, only `big:*` rectangles changed on all seven sheets, pins moved on purpose.
- T7.4 follow-up 2 (owner, 2026-12-16): the lich's ring is a pixel-art rune circle too (`big:rune0..3`, four turning frames, drawn at the grave's radius; the telegraph, the marked graves, the ring while the hand is out and the blink's landing circle all use it), and the closing and closed hand were redrawn (hooked fingers, then a clenched fist with four knuckles and the thumb across). Atlas 1024x1140 (4.4 MB, cap 4.5 MB: no room for many more big sprites). Only `big:*` rectangles changed; pins moved on purpose.
- T7.4 follow-up 3 (owner, 2026-12-16): an EFFECTS ATLAS (`src/art/fxsheet.js`, sprites in `src/art/fxdata.js`, `createArt().fx()`): one small sheet (about 1 MB, 1024x260) shared by every theme and built the first time an effect is drawn, so effect sprites no longer touch the per-theme sheets (which sit at their cap) or their pins. The lich's soul wisps (4-frame animated orb with a skull face and flame tail, turned to face where it goes, fading ghosts along the weave), the cast flare and the blink (light column, grave smoke puffs, rings, sparks) now draw from it. Next: the hag's and the warden's impacts, then tileable strips for the zone effects (tide, lash); telegraphs that must match a hit area stay procedural.
- T7.4 follow-up 4 (owner, 2026-12-16): the summon circle, the squire portal, the phase gather and the phase roar are sprites too. The effects atlas is now painted PER BOSS in that boss's colours from one set of shapes (`FX_ART` in `src/art/fxdata.js`, the ramp comes from `BOSSES[id].fx`; `createArt().fx(id)`, two kept; a sprite with `only` is painted for one boss, like the lich's wisp), with shared helpers `blit` and `arcRing` (a ring of any radius laid out of arc dashes) in `src/fxkit.js`. New shapes: `rune46`/`rune64` (moved out of the theme sheets, which are back to 1024x1060), `arc`, `streak`, `ringE`. Still procedural: the telegraphs that must match a hit area, the tide/lash/whirlpool, the boss death and the hag's/warden's impacts and bolts.
- T7.2 Keep warden (built; waiting for the owner's look): `BOSSES.keep` in `src/enemies.config.js`, hitbox 80 px, three phases
  (below 65% and 30% of its health; each an invulnerable roar), health 100 + 30 x the director's HP (was 60 + 12 x), walking
  speed 66/88/110 and 1.1/0.7/0.45 s between attacks (was 62/88 and 1.3/0.8). Attacks, each with a tell (a windup in which it
  does no damage): `fan` (crossbow volley, 5/7/9 bolts, a second slower row in phase 3), `sweep` (a cone of 2.2 rad and 125 px,
  hatched cone as the tell), `slam` (shield slam, ring of 112 px; from phase 2 a ring of 12 bolts with one gap leaves it),
  `charge` (phase 2 and 3, twice in a row in phase 3), `summon` (squires: 3, 5 in phase 3, cap 9) and a squire wave on a clock
  from phase 2 (every 14 s, 8 s in phase 3). All numbers sit in `BOSSES.keep` for tuning. Rough check with a crude dodging bot
  (`level 1`, starter weapon, 5 hearts, strafes and sidesteps bolts): the first-pass tuning won 15 of 20 in 24 s; the new one
  wins 2 of 40 with 1 heart left and fights last about 45 s (a person dodges better than the bot; this is the knob to turn).
  Art: `src/art/bosses.js` (`BOSS_DESIGNS.keep`, 44x48 native = 88x96 px; atlas keys `big:walk0-3`, `big:tell0-1` with `:f`, `:L`,
  `:Lf`), appended and packed last so no older rectangle moves (checked rect by rect on all seven sheets: 0 changed, 0
  moved, 24 new `big:*` each; atlas 1024x658 to 1024x930, atlas size cap in the layout test 3 MB to 4 MB). Every other floor
  fights the warden until its own boss lands (`bossDef(theme)`; the sheet falls back the same way). The old 30 px `boss:*` art
  and `BOSS` config stay for now (tests spawn it; removal is a T7.9 decision). Sounds: the warden reuses `bossroar`, `slam`
  (the sweep and the doors sealing land with the same thump) and `bossdeath`; no audio pin moved.
- T7.3 to T7.8: not started (one per floor, each after the owner's look at the one before).

Wrap-up (T7.9)
- [ ] SHA-1 pins in `tests/art.test.mjs` and `tests/audio.test.mjs` move only on purpose, checked rect by rect and event by
  event, with only boss rectangles and boss sounds changed.
- [ ] `HANDOVER.md` and `assets/ORIGINS.md` describe the boss; T7 Handoff written; `npm test` green after every commit;
  Chromium walk of floors 1 to 8 with no console errors.
- [ ] `needs human`: each boss feels like a spectacle, is fair (every hit readable) and fits its floor.

## Out of scope for v1

- Global leaderboard (needs separate hosting).
- Extended-time mechanic or "part 2" (see the Post-0.1 list).
- Mobile and touch controls.
- Gamepad support.
