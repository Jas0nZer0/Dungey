# Dungey handover

Written 2026-12-03 for the next Claude instance. Read this, then `MILESTONES.md` on remote `main`.

## What Dungey is

A browser roguelike with real-time twin-stick shooting, built with HTML5 canvas and plain JavaScript ES modules. It targets itch.io as a static HTML5 upload, so it has no server code. Itch.io cannot run PHP or Java. A leaderboard would need separate hosting and is out of scope for v1.

- Repo: https://github.com/Jas0nZer0/Dungey (private, owner `Jas0nZer0`).
- Current release: **0.1.1**. Milestones M0 to M10 are built. M10 is `partial`: the build, package, release gate and itch.io page kit are done. The itch.io upload, the draft check and going public belong to the owner.
- Style: the owner wants plain prose, no em dashes, no filler.

## Read this first: local clone vs remote

Early in this session the repo looked empty, and I pushed a small scaffold commit (`aebbfb3`, "Scaffold HTML5 canvas game") to `main`. The remote has since changed. Remote `main` is now `0ee2295` ("Release 0.1.1 ...") with the full game, and my scaffold is **not** in it. The remote also has branches `art-pro-pass`, `m1-twin-stick` and `m9-hardening`.

The clone at `/home/user/dungey` in the session that wrote this file still sits on the old scaffold commit and has diverged. Do not push from it and do not merge it. Start from the real history:

```bash
git clone https://github.com/Jas0nZer0/Dungey.git
# or in an existing clone:
git fetch origin main && git reset --hard origin/main   # only after confirming nothing local is worth keeping
```

The scaffold held a 20-tile map and a tile-stepping player, all superseded by M0 and M1 on `main`. Nothing in it needs saving.

## Where things stand

- `MILESTONES.md` on `main` is the source of truth. It holds the concept, the session protocol, the decisions table, the Post-0.1 list, and a Handoff paragraph per milestone. Read its "Cleanup status" section first.
- Done: M0 to M9, the cleanup session (items A and 1 to 6), and the M10 build and packaging work.
- Open for a human (marked `needs human`): the look and feel of the floor fade, the floor 2 mix, the overtime cue and its music step, the real itch.io iframe check, and the outside-player playtests that the owner waived without verifying (`[~]` items).
- The owner uploads to itch.io by hand. No itch.io credential is needed or held anywhere.

## Concept, as decided

- Classic fantasy that turns gothic by depth: floor 1 fantasy, floor 2 a mix, floor 3 and deeper gothic.
- Twin stick: WASD moves, the mouse aims, weapons fire automatically.
- Soft cap of 10 minutes per run, then difficulty ramps up (overtime).
- Free release, all rights reserved, AI disclosure on the page, in the game and in the README.
- Keyboard and mouse only. Gamepad and touch are on the Post-0.1 list.

## How to work in this repo

- Each milestone runs in its own session. Start with: "Read `MILESTONES.md` and the repo. Work only on milestone M<N>. Confirm the scope and done-when checklist with me, then build."
- Before ending a session: tick the passing done-when boxes, fill the milestone's Handoff line, set Status to `done`, `partial` or `blocked`, and commit code and `MILESTONES.md` together.
- Scope changes go into `MILESTONES.md` first, then into code.
- Pick the next work from the "Post-0.1 list": character select, per-floor themes with their own art and audio, the time-extension or "part 2" mechanic, a leaderboard, gamepad, touch.

## Commands

```bash
npm install            # esbuild only, locked; the game has no runtime dependency
npm test               # unit and render tests, no browser needed
npm run build          # src/ to dist/
npm run package        # build, audit, write release/dungey-0.1.1.zip
npm run release        # the full gate: tests, package, bundle smoke test, iframe harness, 3-minute soak
php -S localhost:8080  # dev server; ES modules need HTTP, file:// fails
```

`npm run release` needs Playwright with Chromium. This cloud container ships both preinstalled. Do not run `playwright install` there.

URL parameters for quick checks: `?play`, `?seed=N`, `?debug`, `?theme=...`, `?shake=0`.

## Cloud environment

A personal environment named `dungey` (`env_01NcLupUBZEheksoBhKRA92j`) is saved and linked to this repo.

- Network: limited, with package registries and MCP hosts allowed, plus `broth.itch.zone` (for the itch.io `butler` tool, which is not installed yet).
- Variable: `DUNGEY_PORT=8080`.
- Secrets: none. If you ever publish from the cloud, ask for the itch.io API key through the credential form. Never put it in a variable or the script.
- Setup script: runs `composer install`, `npm ci`, `mvn` or Gradle only when the matching manifest exists, inside a directory named `dungey`. **It is unproven.** It has never run on a fresh session. Check that the clone directory name matches (`dungey` vs `Dungey`), and that `npm ci` succeeds against `package-lock.json`. The repo has no PHP or Java code, so only the npm step does real work. Consider trimming the script to match.
- Another session, "Dungey milestones" (`session_01LTLzB8t9SU6XZkzVM2wYkU`), was started to review milestones. I have not read its output, so check it before duplicating its work.

## Known gaps

- Only Chromium is tested. Firefox and Safari are unverified, and the itch.io page says so.
- A single 50 to 83 ms headless frame spike was left uninvestigated by decision.
- Headless Chromium has no GPU, so frame-rate numbers need a real-browser check.
