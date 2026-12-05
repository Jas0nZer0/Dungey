# Dungey audio files

Drop music and sound effect files here, one at a time. Every file is optional: a name with no file
plays the synthesised sound the game has always had, so the game works with this folder empty.

## How to add a file

1. Export as **MP3** and name it exactly as in the tables below, lower-case, e.g.
   `music/floor1-keep.mp3` or `sfx/shoot.mp3`.
2. Run `node scripts/audio-manifest.mjs` (also run by `npm run build`). It writes `manifest.js` and
   stops with a message if a name is unknown, the extension is wrong or a file is over its cap.
3. Add a row for the file to `assets/ORIGINS.md` (who made it, with what, when). `npm test` fails
   without it.
4. Reload. If a file fails to load or decode, the game warns once in the console and keeps the
   synthesised sound for that name only.

Optional per-file settings go in `settings.json` here (kept by the manifest script):

```json
{ "music": { "floor1-keep": { "gain": 0.8, "loopStart": 0.02, "loopEnd": 96.0 } }, "sfx": { "shoot": { "gain": 0.6 } } }
```

`gain` levels a file against the others (1 = as exported). `loopStart` and `loopEnd` (seconds) set the
loop points; without them the game skips the silence an MP3 encoder pads at both ends, so a loop
exported to an exact bar length loops cleanly.

## Format and size budget

| Kind | Format | Cap per file |
|---|---|---|
| Music loop | MP3, 44.1 kHz stereo, 160 kbps CBR, at most about 2:30 | 3.5 MB |
| Sting (plays once) | MP3, 44.1 kHz, 128 kbps, at most about 15 s | 400 KB |
| Sound effect | MP3, 44.1 kHz mono, 128 kbps, at most about 2 s | 60 KB |
| All audio together | | 40 MB |

MP3 plays in Chrome, Firefox and Safari. Loops: cut them to a whole number of bars and make the end
flow into the start; trim Suno's fade-out.

## Music (`music/`)

Loops unless marked sting. Only the floor tracks play so far (A1); the rest are wired in A2.

| File | Plays | Without the file |
|---|---|---|
| `title.mp3` | title, how-to-play, settings and history opened from the title | the floor's synthesised music |
| `sanctum.mp3` | the Sanctum (skill tree) | the floor's synthesised music |
| `floor1-keep.mp3` | floor 1, the Keep | synthesised Keep music |
| `floor2-sunken.mp3` | floor 2, Sunken Halls | synthesised Sunken Halls music |
| `floor3-crypt.mp3` | floor 3, the Crypt | synthesised Crypt music |
| `floor4-caverns.mp3` | floor 4, Fungal Caverns | synthesised Fungal Caverns music |
| `floor5-forge.mp3` | floor 5, Ember Forge | synthesised Ember Forge music |
| `floor6-abyss.mp3` | floor 6, The Abyss | synthesised Abyss music |
| `floor7-hell.mp3` | floor 7 and every deeper floor, Hell | synthesised Hell music |
| `boss.mp3` | while a floor boss is alive | the floor track |
| `boss-hell.mp3` | the boss on floor 7 and deeper | `boss.mp3`, then the floor track |
| `overtime.mp3` | past 10:00 in a run with Overtime, no boss alive | the floor track (synth adds its overtime layer) |
| `death-screen.mp3` | the end screen after death, time up or quit | the floor's synthesised music |
| `sting-death.mp3` | sting: the moment the player dies | nothing extra |
| `sting-timesup.mp3` | sting: the run timer runs out | nothing extra |
| `sting-bossdown.mp3` | sting: the boss dies | nothing extra |
| `sting-descend.mp3` | sting: the floor fade-out starts | nothing extra |

## Sound effects (`sfx/`)

Each keeps the game's limits: repeats closer than the minimum gap are dropped, at most 28 effects
sound at once, and the SFX slider and mute apply.

| File | Plays |
|---|---|
| `shoot.mp3` | the player's weapon fires (at most one every 0.07 s) |
| `hit.mp3` | a shot hits an enemy (0.035 s gap), and a refused Sanctum buy |
| `kill.mp3` | an enemy dies (0.04 s gap) |
| `hurt.mp3` | the player takes damage |
| `shield.mp3` | the shield blocks a hit |
| `orbdrop.mp3` | an XP orb drops (0.04 s gap) |
| `pickup.mp3` | an XP orb is collected; pitches up 5% per pickup in a quick chain (0.04 s gap) |
| `levelup.mp3` | level up, and buying a Sanctum node |
| `pickopen.mp3` | the upgrade pick screen opens |
| `pickchoose.mp3` | an upgrade card is chosen, and menu clicks |
| `ebolt.mp3` | an enemy fires a bolt (0.08 s gap) |
| `slam.mp3` | the boss slams the ground |
| `bossroar.mp3` | the boss appears and roars |
| `bossdeath.mp3` | the boss dies |
| `descend.mp3` | the player takes the stairs |
| `death.mp3` | the player dies |
