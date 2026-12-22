# Dungey handover (updated 2026-12-22)

Read this first. Then read `MILESTONES.md` for the history, decisions and Handoff notes. Its Handoff entries are the long record for each area of the code. Later entries override earlier ones.

## Where things stand

There are two Dungeys right now.

| | What it is |
|---|---|
| **Released: 0.1.1** | On itch.io (free, 960x540, fullscreen button). `release/dungey-0.1.1.zip` is the uploaded build. One run, soft cap at 10:00, a walking boss, fantasy and gothic looks. |
| **`main`: 0.2.0 half built** | Deployed to https://jas0nzer0.github.io/Dungey/. An incremental loop with a skill tree, seven floor themes and arena bosses. `VERSION` still says 0.1.1. |

**Do not release `main` as it is.** A fresh save gets a 20 second run and most skill tree nodes show "Coming soon".

**Do not run `npm run package`, `npm run release` or `make-page-assets.mjs` before bumping `VERSION`.** They would overwrite the 0.1.1 zip, the record of what is on itch.io, or the page images.

## The game on `main`

Browser dungeon game. HTML5 canvas, plain JavaScript ES modules, no runtime dependencies. Real-time twin-stick: WASD to move, mouse to aim, weapons fire on their own. All art and audio are code, made with Claude, and the game says so. All rights reserved, no LICENSE file.

- **Loop:** play a timed run, earn **embers**, spend them in the **Sanctum** (a pannable, zoomable web of skill nodes), run again. Permadeath: the run's build is lost, embers and tree ranks stay.
- **Run timer:** 20 s at first. HOURGLASS ranks raise it to 10:00. At 0:00 the run ends. With OVERTIME (a late node) the run goes on with harder enemies and double embers.
- **Ways a run ends:** death, time up, or quit from pause. All three bank the embers.
- **XP:** collected by touch. MAGNET adds pull. There is no map until the MAP node is bought.
- **Floors:** procedural, 120x80 tiles. One theme per floor: 1 Keep, 2 Sunken Halls, 3 Crypt, 4 Fungal Caverns, 5 Ember Forge, 6 The Abyss, 7 and deeper Hell. Each has its own tiles, clutter, music and drawings of the five regular enemies. The player, shots and reticle look the same everywhere.
- **Boss lair:** no boss timer. Each floor has a boss room with a glow leading to it. Walking in seals the doors and starts the fight. Regular spawns pause. Killing the boss opens the doors and a hidden stairs chamber behind the room, and gives a card pick and embers.
- **Bosses:** the Warden (Keep), the Sea Hag (Sunken Halls, with tentacles that can be severed), the Lich (Crypt), the Mother Cap (Fungal Caverns). Floors 5 and deeper fight the Warden until their own bosses exist.
- **Skill tree:** 45 nodes. Only `skilltree`, `hourglass`, `overtime`, `map`, `magnet` and `kindling` are live. The rest are waiting for phases P3 to P6.
- **`FULL` rules:** everything unlocked, 10 minute timer plus overtime. Tests and `?unlock=all` use it. The lair bosses and floor progression are not tied to the tree yet, so every save has them.

## Run and test

```bash
python3 -m http.server 8080   # dev build at http://localhost:8080 (file:// fails)
npm ci                        # installs esbuild; `npm install` rewrites the lock file
npm test                      # 474 tests (473 pass, 1 old skip), about 35 s, no browser
npm run build                 # src/ -> dist/ (about 487 KB of game.js)
npm run package               # build, audit, write release/dungey-<version>.zip
npm run release               # tests, package, bundle smoke, iframe harness, 3 minute soak
```

The release gate and the browser scripts need Chromium through Playwright (`npm install --no-save playwright`, then `npx playwright install chromium`). This update ran `npm test` and `npm run build`, not the release gate.

**URL parameters:** `?play` skips the title, `?seed=N` fixes the floors, `?unlock=all` uses FULL rules, `?theme=<keep|sunken|crypt|caverns|forge|abyss|hell>` forces a theme, `?debug` shows timings and the stuck count, `?shake=0` turns shake off.

**Console:** `window.__dungey` exposes `game`, `player`, `store`, `ui`, `spawnEnemy`, `spawnBoss`, `descend`, `beginDescend` and more. `__dungey.game.hp = 0` ends a run. `__dungey.store.clear()` forgets the save.

**Pages:** `.github/workflows/pages.yml` runs `npm ci`, `npm test` and `npm run build`, then deploys `dist/` on every push to `main`. A failing or flaky test blocks the deploy. It deploys the bundle because cached old modules mixed with new ones gave a black screen.

## Where things are

Plain-data tuning files end in `.config.js`. Start there.

| Area | Files in `src/` |
|---|---|
| Loop, input, entry | `main.js`, `loop.js` (fixed 60 Hz), `input.js` (`GAME_KEYS`), `viewport.js`, `crash.js` |
| World | `map.js`, `tiles.js` (prop kind and variant hashes), `floorgen.js` + config, `lair.js` + config (grows the boss room and stairs chamber after generation), `rng.js`, `spatial.js` |
| Movement, camera | `entities.js`, `collision.js`, `camera.js` (can hold on the boss room) |
| Rules | `game.js`, `director.js` + `difficulty.config.js`, `overtime.js` |
| Progression | `meta.js` + `meta.config.js` (rules from owned ranks, timer, embers), `tree.js` + `tree.config.js`, `storage.js` |
| Enemies and bosses | `enemies.js` + `enemies.config.js` (`BOSSES`, `bossDef`), `flowfield.js`, `arrow.js` |
| Build depth | `build.js`, `build.config.js`, `weapons.config.js`, `upgrades.config.js`, `synergies.config.js` |
| Rendering | `render.js`, `art.config.js`, `theme.js`, `shake.js`, `fx.js`, `curtain.js` |
| Boss drawing | `bossrig.js` (poses), `bossfx.js`, `hagfx.js`, `lichfx.js`, `fungfx.js`, `fxkit.js` (shared primitives), `tentacles.js` |
| Art data | `art/data.js` (tiles), `art/enemies.js`, `art/props.js`, `art/bosses.js`, `art/sheet.js` (per-theme atlas), `art/fxdata.js` + `art/fxsheet.js` (effects atlas), `art/font.js` |
| Audio | `audio.js` |
| UI | `ui.js`, `menus.js`, `menuLayout.js`, `sanctumLayout.js`, `sanctumFx.js`, `pickLayout.js`, `ui.config.js`, `minimap.js`, `fullscreen.js` |

Also: `design/skill-tree.md` is the source for node names, effects, costs and quips. `scripts/` holds the build, release gate, Playwright harnesses, the balance sim (`sim.mjs`) and art viewers. `art-prompts/` is left over from the PixelLab trials.

## Rules that are easy to break

- **Seeds stay stable.** Do not change `floorgen.js`, its config or its RNG order. Lair shaping and prop choice happen afterwards without the RNG.
- **Regular enemy bodies are at most 30 px** (`TILE - 2`). Arena bosses are far bigger and never leave the lair. Tested.
- **Never cache `mapWidth` or `mapHeight` at import.** They are live bindings.
- **Floors use `#` wall, `.` floor, `o` prop.** Props are solid.
- **Player stats never change with depth or time.** Tree bonuses apply once at run start through `build.js`.
- **The run clock and timer pause while a card pick is open.** The pick closes itself after 8 s.
- **Tree node ids are save keys.** Never rename one. Set `live: true` in the same commit that makes a run read the node, and update the test that lists live ids.
- **`design/skill-tree.md` and `tree.config.js` must agree.** A test parses both.
- **Saves are version 2** under the key `dungey.v1`, and version 1 saves load. Change the shape only with a migration.
- **Text goes through `txt()` with tier names, 2x minimum.** Sanctum node boxes use a small uppercase font at 2x (10 px capitals). The crash screen uses plain monospace.
- **Boss attacks are drawn from pixel-art sprites** (owner rule): no gradients, glows or strokes for telegraphs, bolts or impacts. Use `fxkit.js` and the effects atlas. A telegraph uses the same geometry as the hit.
- **The theme atlas is near its cap** (4.5 MB, tested). Put new effect sprites in the effects atlas.
- **Art and music sheets are pinned by SHA-1.** Move a pin only on purpose, after checking which rectangles or events changed.
- **Player, shots and reticle keep one look on every floor** (`PLAYER_LOOK`).
- **`input.js` only queues keys in `GAME_KEYS`.** Add new tap keys there.
- **Cache per-frame work** (text, atlases, minimap, the whirlpool sprite).
- **Headless tests call `resetGame()` without `initUi`.** `resetGame()` defaults to `FULL`. Rendering tests use a fake canvas.
- **`Math.hypot` stays.** Replacing it changes float results and the seeded simulation.

## What is left

**0.2.0 phases** (`## 0.2.0 incremental loop`). P1 and P2 are done.
- P3: gate enemy types, spawn rate, weapons, cards, Body and Time nodes. Start with chasers and 4 cards.
- P4: BOSS LAIR and Trophies, stairs and floor nodes, Endless Depths, the overtime cue at the timer's end. T7 already built the lair mechanics, so P4 adds the gating.
- P5: breakable clutter. P6: passive and active abilities.
- P7: balance (first unlock after 1 to 2 runs, full tree in about 3 hours), version 0.2.0, release.

**T7, a boss per floor** (in progress). Warden, Sea Hag, Lich and Mother Cap are built. Still to build: Ember Forge golem, Abyss eye, Hell demon lord, each signed off by the owner before the next. Then the wrap-up: per-boss sounds, removing the old 30 px boss, and a walk of floors 1 to 8. The T7 step numbers in the progress notes do not match the checklist numbers, so go by boss name.

**Deferred by the owner:** a boss reward offering one of three rare upgrades.

**Needs a person** (not recorded as signed off): the look, feel and fairness of the three bosses, the lair glow and doors, and the Sanctum's look. Themes, clutter and enemy designs (T3 to T6) are signed off.

**Older gaps, still true as far as the notes show:**
- Firefox and Safari have never run the game.
- Human checks for M2 to M7 were waived (`[~]` in `MILESTONES.md`), not passed.
- Balance has not been judged by a person. I found no sim rerun recorded after the arena bosses.
- `BOSS_SPAWN_TIME` in `config.js` is now unused.

**Later:** character select (`mage:*` sprites), a "part 2" (`game.timeOffset` is the hook), leaderboard, gamepad, touch. Tried and dropped: PixelLab art and a 1x pixel trial. The owner prefers the original 2x graphics.

## How to work on it

Each piece of work has run in its own Claude Code cloud session, with `MILESTONES.md` as shared memory. A session confirms scope and a done-when list with the owner, keeps `npm test` green after each commit, writes a Handoff entry, and pushes to `main`. Look, feel and sound stay `needs human` until the owner judges them. The cloud container has Chromium only and no GPU, and has blocked local web servers, so scripts serve files through Playwright request interception.

## Releasing 0.2.0

1. Finish the phases and get the owner's sign-off.
2. Set `VERSION` in `src/config.js` and `version` in `package.json` to 0.2.0.
3. Update `release/itch/PAGE.md`: description, controls, features, changelog. It still describes 0.1.1 in places.
4. Run `npm run release`, then `node scripts/make-page-assets.mjs`, and look at every image.
5. Commit the new zip next to the old ones.
6. Upload on itch.io (Edit game, Uploads), remove the old HTML file, keep 960x540 and the fullscreen button, and run the "What to check in the draft" list. Also check that a 0.1.1 save carries over.

## Starter prompt

> Read `HANDOVER.md`, `MILESTONES.md` and the repo. I want to work on: <phase, boss or goal>. Do not change anything outside it. Confirm the scope and a done-when checklist with me before building. Keep `npm test` green, commit in small steps, add a Handoff entry to `MILESTONES.md`, and push to `main`.
