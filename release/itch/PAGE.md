# Dungey: itch.io page kit (v0.1.1)

Everything below is ready to paste into the itch.io project form. Files: `release/dungey-0.1.1.zip` (the game),
`release/itch/cover.png` (630x500), `release/itch/gameplay.gif` (GIF cover, under 3 MB) and
`release/itch/screenshots/01..06`. Rebuild the images with `node scripts/make-page-assets.mjs` and the zip with
`npm run package`.

The itch.io upload is the release. The GitHub Pages site (https://jas0nzer0.github.io/Dungey/) is a dev build of the
latest `main` and may be ahead of or behind what is on itch.io.

## Title

Dungey

## Tagline (short description)

Survive the dungeon. Level up. Find the stairs.

## Description

Paste this as the page body. itch.io takes Markdown-style formatting in the description editor; if it shows plain
text, drop the `**` marks.

**Dungey** is a twin-stick dungeon roguelike that plays in your browser. You explore a dungeon of rooms and
corridors, shoot whatever hunts you, and try to get as deep as you can before you die. Death is permanent.

**How a run works**

- **Auto-fire.** You steer with WASD and aim with the mouse. Your weapons fire on their own, towards your cursor.
- **Level up.** Kills drop XP. Each level offers three cards: a new weapon or an upgrade. Some pairs of upgrades
  combine into a bonus, so builds differ from run to run.
- **A boss on every floor.** About two minutes into a floor the boss wakes up in its hiding room and hunts you.
  Only its death unlocks the stairs, and it pays out a bonus card. An arrow points you to the stairs once they open.
- **Take the stairs.** Each floor is generated fresh. Floor 1 is classic fantasy, floor 2 mixes fantasy and gothic
  rooms, and from floor 3 the dungeon is fully gothic.
- **10 minute soft cap, then overtime.** The run clock never stops. At 10:00 the dungeon turns on you: enemies
  scale up fast. How long can you last?

Your best score, best time, most kills and your last 20 runs are saved in your browser. Sound starts on your first
key press or click.

**Controls**

| Key | Action |
|---|---|
| WASD or arrow keys | Move |
| Mouse | Aim. Your weapons fire on their own |
| Click a card, or 1 2 3 | Take a level-up card |
| Tab | Open or close the map |
| Esc | Pause, or go back |
| M | Mute |
| F | Fullscreen |
| R or Enter | After a run: the Sanctum, then a new run |
| Q and E | Sanctum: change tab |

**Features**

- Real-time twin-stick shooting with auto-fire, in a fixed 960x540 pixel-art view.
- Procedurally generated floors: rooms, corridors and props, with a different layout every run.
- Four weapons, sixteen upgrades and five synergies to build from.
- Five enemy types plus a boss on every floor, with telegraphed attacks you can learn to dodge.
- Fantasy, mixed and gothic looks by depth, with a fade between floors.
- Fog-of-war minimap and a full-map overlay on Tab.
- Synthesised music and sound effects (no audio files).
- Local high score, best time and run history. No account and no tracking.

**Browser support.** Tested in Chrome. Firefox and Safari have not been verified. Keyboard and mouse only, so it is
not meant for phones or tablets.

**Made with AI.** The code, art and audio were made with Claude (Anthropic's AI model). See the credits below.

**Credits**

- Game design and direction: YOUR NAME OR HANDLE HERE
- Code, pixel art and audio: Claude (Anthropic). The art is drawn as text grids in code and the sound is
  synthesised with WebAudio. No third-party assets.

**Known issues (v0.1.1)**

- Only tested in Chrome and in a local frame that imitates the itch.io embed. Firefox and Safari are unverified.
- The music and sound were never heard by an outside player, and the balance has had no outside playtest.
- Saving needs browser storage. If the browser blocks it (private windows, some embeds) the game still runs and
  says "Saving is off here"; scores then last only for the session.
- Keyboard and mouse only. No touch and no gamepad.
- The window is scaled in whole pixels, so some window sizes leave a border around the picture.
- Browsers use the first Esc press to leave fullscreen, so that press does not also pause.
- The mouse aim keeps its last position when the cursor leaves the game area.
- Quitting a run from the pause menu does not record it in the run history.

## Changelog

**0.1.1**

- Text is bigger and consistent: nothing is drawn smaller than 14 px capitals any more. The boss label, item counts, the pick screen's hints and synergy lines, the title tagline and the recent-runs list were the small ones. The title now lists your last three runs (the Run history screen still shows twenty).
- Floor changes no longer jump: the new floor is framed while the screen is still black, so the picture does not shift when the fade finishes.

**0.1**: first upload.

## Devlog line for 0.1.1 (paste into the devlog or the "what changed" box)

0.1.1: text is now bigger and the same size everywhere (no more tiny labels on the pick cards, boss bar and title), and the view no longer jumps after the fade between floors. Saves and runs from 0.1 carry over.

## Controls text (for the page's own "controls" field, if the form has one)

WASD or arrow keys: move. Mouse: aim, weapons fire on their own. Click a card or press 1 2 3: take a level-up card.
Tab: map. Esc: pause or go back. M: mute. F: fullscreen. R or Enter: after a run, the Sanctum, then a new run. Q and E: Sanctum tabs.

## Page settings

| Field | Value |
|---|---|
| Kind of project | HTML |
| Pricing | No payments (free) |
| Genre | Shooter |
| Release status | In development (version 0.1.1). "Prototype" also fits if you want to set expectations lower |
| Tags | roguelike, shooter, twin-stick, dungeon-crawler, pixel-art, fantasy, gothic, singleplayer, browser |
| Cover image | `release/itch/cover.png` (630x500) |
| GIF cover | `release/itch/gameplay.gif` (optional, under 3 MB). itch.io shows it as an animated cover |
| Screenshots | the six files in `release/itch/screenshots/`, in number order |
| Embed | Fixed size 960 x 540, fullscreen button on, mobile friendly off |
| Visibility | Draft first, then Public after the checks below |

## Generative AI disclosure (for itch.io's disclosure fields)

Tick: **Code**, **Graphics / art**, **Audio / music and sound**. If the form also has a box for text or writing,
tick it too only if you agree that the in-game text (card names and descriptions, help screens) came out of the same
Claude sessions; that is an assumption for you to confirm.

Paste into the description box if the form has one:

> The code, art and audio of this game were made with Claude, Anthropic's AI model. The pixel art is drawn as text
> grids in code, and the music and sound effects are synthesised in code. No image or audio files come from other
> sources, and no third-party assets are used.

The same line is in the game (title screen: "Code, art and audio made with Claude") and in the README.

## Upload checklist (do it in order)

Written from memory of the itch.io dashboard: the labels may be slightly different today. Nothing here needs an API
key; you do it by hand in the browser.

1. Sign in to itch.io and open **Dashboard**, then **Create new project**.
2. Set **Title** to `Dungey`, set the **Project URL** you want, paste the **Tagline** into the short description,
   leave **Classification** as Games.
3. Set **Kind of project** to **HTML**.
4. Under **Uploads**, upload `release/dungey-0.1.1.zip`. The zip has `index.html` at its root, so nothing else is needed.
5. Tick **This file will be played in the browser** next to the uploaded file.
6. Under **Embed options**, set the viewport size to **960** wide and **540** tall (a fixed size, not "auto").
7. Tick **Fullscreen button**. Keep the frame's `allowfullscreen` (the fullscreen button adds it). Without it F and
   the Fullscreen setting only show "Fullscreen is not available here".
8. Turn **Mobile friendly** off (the game needs a keyboard). Leave "Automatically start on page load" and "Click to
   launch in fullscreen" off.
9. Set **Pricing** to **No payments**.
10. Paste the **Description** from above. Set **Genre**, **Tags** and **Release status** from the table.
11. Upload the **Cover image** (`cover.png`), the optional **GIF cover** (`gameplay.gif`) and the six **Screenshots**.
12. Fill in the **Generative AI disclosure** from the section above.
13. Under **Visibility & access**, choose **Draft** (private), then **Save**. Do not set it to Public yet.
14. Open the draft page as the owner and run **What to check in the draft** below.
15. If everything is fine, go back to **Visibility & access**, choose **Public** and **Save**. Share the link and ask
    for feedback.
16. If something is wrong, tell the next session what you saw (browser, what you did, what happened). Do not make it
    public.

## What to check in the draft

Do these in Chrome first, with the browser console open (F12) if you can.

- [ ] The game loads inside the itch.io frame at 960x540 with no console errors.
- [ ] The title screen shows, with "v0.1.1" and the credits line, and Play starts a run.
- [ ] Audio plays after the first click or key press (music and shot sounds), and M mutes it.
- [ ] The Fullscreen button on the itch.io page works, and so does F. The game fills the screen and stays sharp.
- [ ] A floor change shows the fade: play to the boss (it wakes about two minutes into the floor), kill it and
      walk onto the stairs. The screen fades to black, shows the floor number and fades back in. If you want a faster
      look, the dev build on GitHub Pages accepts shortcuts such as `?play` (see the README); the itch.io build is meant
      to be played from the page without them.
- [ ] Saving works: die once, reload the page, and the title still shows your high score.
- [ ] Esc pauses and resumes. Switching to another tab pauses the game, and coming back shows the pause menu.
- [ ] Optional: open the same draft link in Firefox and in Safari and play for a minute. Note anything odd, such as no
      sound, a black frame or blurry pixels. These browsers are unverified, so tell the next session what you find.
