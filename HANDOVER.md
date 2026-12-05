# Dungey handover (version 0.1.1)

Read this first. Then read `MILESTONES.md` for the full history, decisions and per-milestone Handoff notes. Each Handoff line there is the long-form record for one area of the code.

## What this is

Dungey is a browser dungeon game. HTML5 canvas, plain JavaScript ES modules, no runtime dependencies. It targets itch.io as a static HTML5 upload.

- **Genre:** real-time twin-stick roguelike. WASD to move, mouse to aim, weapons fire on their own.
- **Run shape:** 10 minute soft cap. After 10:00 the run is in overtime and difficulty grows exponentially. Permadeath. Nothing carries over between runs.
- **Floors:** procedural, 120x80 tiles. A boss spawns on each floor after 2:00 and hunts the player. Killing it unlocks the stairs. A pulsing arrow points at the stairs once unlocked.
- **Build depth:** weapons, upgrades (pick 1 of 3 on level-up and on boss kill), a few synergies.
- **Theme:** one named theme per floor (T-series in `MILESTONES.md`): 1 Keep, 2 Sunken Halls, 3 Crypt, 4 Fungal Caverns, 5 Ember Forge, 6 The Abyss, 7 and deeper Hell. Art and music follow the floor, never the run clock. Every theme has its own palette, tiles, decals, clutter, enemy colours and music (no stand-ins since T5); the player, the player's shots and the reticle look the same on every floor (`PLAYER_LOOK`).
- **Art and audio:** pixel art written as text grids in code, audio synthesised with WebAudio. Optional music and effect files (A-series) go in `assets/audio/` (see its README); each replaces one synthesised sound and falls back to it. Made with Claude, and the game says so.
- **Release state:** 0.1 and 0.1.1 are uploaded to itch.io (free, 960x540, fullscreen button). The live dev build deploys from `main` to https://jas0nzer0.github.io/Dungey/.
- **License:** all rights reserved. No LICENSE file.

## Run, test, release

```bash
python3 -m http.server 8080   # dev build, open http://localhost:8080 (ES modules need a server, file:// fails)
npm install                   # once, installs esbuild (dev dependency only)
npm test                      # 391 tests (390 pass, 1 old skip), no browser needed, about 25 s
npm run build                 # src/ -> dist/ (one minified game.js, index.html, style.css)
npm run package               # build, audit, write release/dungey-<version>.zip
npm run release               # the gate: tests, package, bundle smoke, iframe harness, 3-minute soak
```

- Release needs Chromium through Playwright (`npm install --no-save playwright`, then `npx playwright install chromium`).
- Version lives in one place: `VERSION` in `src/config.js`. `package.json` must match it (a test checks). The zip name and `release/itch/PAGE.md` derive from it.
- The page kit for itch.io is `release/itch/` (`PAGE.md`, cover, screenshots, GIF). `node scripts/make-page-assets.mjs` regenerates the images from the bundle.
- The old `release/dungey-0.1.zip` stays as the record of what was uploaded. Keep one zip per released version.
- URL parameters in the dev build: `?play` skips the title, `?seed=N` fixes the run seed, `?debug` shows frame and map timings, `?theme=<id>` forces one floor theme (keep, sunken, crypt, caverns, forge, abyss, hell; `fantasy` and `gothic` still work), `?shake=0` turns screen shake off.
- Console hooks: `window.__dungey` exposes `game`, `player`, `camera`, `store`, `ui`, `spawnEnemy`, `spawnBoss`, `descend`, `beginDescend` and more. Useful: `__dungey.game.hp = 0` to die, `__dungey.game.timeOffset = 600` to jump the director clock, `__dungey.game.floorTime = 119.5` to meet the boss, `__dungey.store.clear()` to forget saves.

## Where things are

Source is in `src/`. Plain-data tuning files end in `.config.js`. Edit those first when tuning.

| Area | Files |
|---|---|
| Loop, input, entry | `main.js`, `loop.js` (fixed 60 Hz accumulator, dt clamp 0.25 s), `input.js` (`GAME_KEYS`), `viewport.js` (integer device-pixel fit), `crash.js` |
| World | `map.js` (live `mapWidth` and `mapHeight` bindings), `tiles.js`, `floorgen.js` + `floorgen.config.js` (BSP rooms, corridors, props, boss room), `rng.js`, `spatial.js` (spatial hash) |
| Movement, camera | `entities.js` (player, `syncView`), `collision.js` (axis-separated AABB with sub-steps), `camera.js` |
| Rules | `game.js` (state, combat, transitions, `loadFloor`, `descend`, `beginDescend`), `director.js` + `difficulty.config.js`, `overtime.js` |
| Enemies | `enemies.js` + `enemies.config.js`, `flowfield.js` (one shared BFS from the player), `arrow.js` (stairs arrow) |
| Build depth | `build.js`, `build.config.js`, `weapons.config.js`, `upgrades.config.js`, `synergies.config.js` |
| Rendering | `render.js` (everything drawn), `art.config.js` (palettes, sizes, `THEMES` and `FLOOR_THEMES`, shake), `art/data.js` (every sprite and tile as text grids; tile sets per theme), `art/props.js` (room clutter: prop sets per theme, variants, animation frames), `art/sheet.js` (atlas), `art/font.js` (pixel font), `theme.js`, `shake.js`, `fx.js` |
| Audio | `audio.js` (synth, plus file playback), `audio.files.js` (file names, budget), `assets/audio/` (files, generated `manifest.js`), `scripts/audio-manifest.mjs` |
| UI | `ui.js` (screens and Esc rules), `menus.js`, `menuLayout.js`, `pickLayout.js`, `ui.config.js` (text tiers, how-to-play, credits), `minimap.js`, `fullscreen.js`, `storage.js` |

`scripts/` holds the build, release gate, Playwright harnesses (`soak.mjs`, `browser-m9.mjs`, `smoke-dist.mjs`, `memory.mjs`, `perf.mjs`, `cold-load.mjs`), floor and art viewers (`dump-floor.mjs`, `art-preview.mjs`) and the balance simulation (`sim.mjs`). Output of soak runs goes to the gitignored `soak-out/`.

`.github/workflows/pages.yml` runs `npm test`, then `npm run build` (with `BUILD_ID` set to the commit, which goes on the bundle's URL), and deploys `dist/` to GitHub Pages on every push to `main`. A failing or flaky test blocks that deploy. Timing assertions were loosened once for this reason.

## Rules that are easy to break

These were learned the hard way and are enforced by tests where noted.

- **Enemy bodies are at most `TILE - 2` = 30 px.** A wider body snags in the 2-wide corridors. Tested.
- **Never cache `mapWidth` or `mapHeight` at import time.** They are live `export let` bindings updated by `loadTiles`.
- **Floors use `#` wall, `.` floor, `o` prop.** `isFloor` is true only for `.`. Props are solid and block pathing and bullets. Tested.
- **Changing `floorgen.js`, its config or RNG call order changes every floor for every seed.** Old `?seed=` links give new maps. Append new random draws after the existing ones to keep layouts stable.
- **`Math.hypot` was left in place on purpose.** Replacing it shifts floating-point results in the last digit and changes the seeded simulation.
- **`input.js` only queues keys in `GAME_KEYS`.** A new tap key must be added there. Esc, M, F and Tab are handled by `ui.js` `onKeyDown`, outside the update, so they work while paused.
- **All text goes through `txt()` and the tier names in `ui.config.js`.** The minimum is 2x (14 px capitals). No numeric sizes. The crash screen is the one exception (plain monospace, 14 px or more). Tested.
- **Everything that costs per frame is cached.** Text strings (400-entry LRU), the tile atlas (one sheet per floor theme, two kept), the minimap (1 px per tile canvas, updated by rectangle). Do not draw per tile or per string from scratch each frame.
- **A floor change is a state machine.** `beginDescend()` starts a fade out, the swap happens at full black in `descend()`, then hold with the floor card, then fade in, then the arrival grace. Every clock, spawn and attack is frozen during it. `loadFloor` also frames the camera, which fixes the 0.1 view snap.
- **Player stats never change with depth or time.** Only upgrades change them. Tested.
- **Storage is optional.** Every `localStorage` access is in try/catch inside `storage.js`, including reading `window.localStorage`. The game works from memory if it is blocked, and shows a notice.
- **Pick screen freezes the world but not the run clock.** The first card is auto-taken after 8 s. Stalling gains nothing.
- **Audio starts on a user gesture and fails safe.** If WebAudio is missing or throws the game still runs.
- **Keep headless tests free of `initUi`.** They call `resetGame({ arena: true })` and the pure functions directly. `ui.screen` stays `null` there.
- **Rendering is tested against a recording fake canvas** (`tests/helpers/fake-canvas.mjs`). Keep asset and font code injectable so Node tests need no browser.

## How the work was run

Each milestone ran in its own Claude Code cloud session, with `MILESTONES.md` as the shared memory. This kept context small. If you continue that way:

1. Open a fresh session on the repo.
2. Paste: "Read `HANDOVER.md` and `MILESTONES.md` and the repo. Work only on <task>. Do not start other work. Confirm the scope and a done-when checklist with me, then build."
3. Before closing, the session ticks passing checks, writes a Handoff section in `MILESTONES.md`, commits code and notes together, and pushes to `main`.
4. Items a person has to judge (look, feel, sound, real-network, Firefox, Safari) are marked `needs human` and left unticked. Do not tick them without a person's check.

Sandbox limits to know about: only Chromium is installed in the cloud container (Firefox and WebKit are not), it blocks starting a local web server (scripts serve files through Playwright request interception), and headless Chromium has no GPU, so frame numbers are not real-hardware numbers.

## Open items

None of these block anything. Pick up the ones you care about.

**Never judged by a person, closed by the owner without a check** (marked `[~]` in `MILESTONES.md`):
- M2: the "would play again" signal from 3 outside players.
- M3 and M6: a median skilled player dies between minute 8 and 14, and no single upgrade path trivialises 10 minutes. A balance simulation exists (`scripts/sim.mjs`, `tests/sim.test.mjs`) and says the strongest single-card path dies at a median of 10.8 minutes and the weakest at 8.1. Late walker speed was lowered in the cleanup (director speed max 140, walk cap 0.85 of player speed), so rerun the simulation before tuning further.
- M4: fire-lane quality, and a browser pass of the HUD, exit tile and floor change.
- M5: whether the five enemy types feel like five decisions, the 60 fps check at 160 enemies on a real GPU, the stairs arrow look, the boss telegraph readability.
- M7: the art, the audio (the music is a 4-bar loop and may feel repetitive), and the look of the floor 2 mix, the floor fade and the overtime cue (red edge pulse and a music step at 10:00).
- 0.1.1: whether the larger text looks right, and whether three recent runs on the title are enough.

**Never run at all:**
- Firefox and Safari. The soak and iframe scripts accept `--browser firefox|webkit`. Install with `npx playwright install firefox webkit` on a normal machine. A manual Safari checklist is in the M9 Handoff. The itch.io page says Chrome is tested and the others are unverified.

**Known gaps from the Handoffs:**
- Enemies can still snag on cover and wall corners in rare cases. A safety net walks stuck enemies tile to tile and logs them (`game.stuckLog`, visible with `?debug`). Send the seed, floor and tile of any case.
- The Tab map overlay covers most of the view at about 77% opacity, so threats are faint under it.
- Nothing is recorded when a run is abandoned from the pause menu.
- Integer scaling leaves unused window area at some sizes. Kept on purpose for crisp pixels.
- A single 50 to 83 ms frame appears every 5 to 20 minutes in headless runs. Not attributed, not seen as GC.
- Allocation at the 160 enemy cap is about 340 KB per frame, mostly in `updateEnemies`. No stalls seen. `Math.hypot` is the cheap target if a slow device stutters, with the determinism caveat above.
- HUD icon row can reach the boss bar with a large build, and the Tab map caption sits close to the level label.

## Ideas and decided-for-later

From the Post-0.1 list in `MILESTONES.md`:
- Distinct themes per floor: in progress as the T-series in `MILESTONES.md` (T1 theme system, T2 clutter variants and animation, T3 Sunken Halls and Fungal Caverns, T4 Ember Forge and The Abyss and T5 Hell are done, so every floor has its own theme; next T6 enemy designs per theme and T7 a boss per floor, about 3x a mob, in a locked screen-sized arena).
- Character select. The hooded mage sprites are in the atlas as `mage:*`. Draw them in `drawPlayer` in `render.js` to use them.
- The extension mechanic or a "part 2". The director already takes a time offset (`game.timeOffset`) so a mechanic that extends the run can hook in.
- Global leaderboard. Needs hosting outside itch.io.
- Gamepad and touch controls.

## Releasing a new version

1. Make and test the change. `npm test` stays green.
2. Bump `VERSION` in `src/config.js` and `version` in `package.json` (the same string).
3. Run `npm run release`. Fix anything that fails.
4. If visible text or art changed, run `node scripts/make-page-assets.mjs` and look at every image.
5. Add a changelog entry and a devlog line to `release/itch/PAGE.md`. Commit the new zip in `release/`.
6. Upload the zip on the itch.io project page (Edit game, Uploads). Remove the old HTML file so one build remains. Tick "This file will be played in the browser". Keep the viewport at 960x540 and the fullscreen button on.
7. Check the page with the list in `PAGE.md` ("What to check in the draft"). Saves and settings carry over while the storage version in `storage.js` stays at 1. Bump it only with a migration.

## Starter prompt for the next session

> Read `HANDOVER.md`, `MILESTONES.md` and the repo. The game is at version 0.1.1 and released. I want to work on: <your goal>. Do not change anything outside that goal. Confirm the scope and a done-when checklist with me before building. Keep `npm test` green, commit in small steps, update `MILESTONES.md` with a Handoff section, and push to `main`.
