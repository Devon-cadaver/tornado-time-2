# Tornado Time 2: the plan (saved 2026-12-04, not started)

Sean's goal: Tornado Time 2, the Tornado game from Tornado Time with its skins, and Tornado Time's music and radio, played in My Tiny Disaster's world (its detailed town, people, cars, tornado and kaiju). Do it later, step by step, stopping after any step.

## The projects
- Tornado Time (the source): `D:\ClaudeCode\010_2026-10-16_newgame` (three.js + vite, v1.50.1). Several games; only the Tornado one is wanted.
  - The Tornado game is `tornado.html`, which runs `src/ally/main.js` (Tornado Alley: steer the storm, grow up to three times its size, suck up people, take out big targets like the power plant, water station and fairground). Its own code: `src/ally/` (main.js, foes.js, minis.js, units.js, poiFx.js, foeModels.js), about 265 KB.
  - It imports about 25 shared pieces: audio, car, city, coach, crowd, endFx, era, fire, fullscreen, fun, hordeSkins, howto, landmarks, livePreview, nuke, outskirts, perf, player, poster/characters, prizes, progress, radioBox, rebuild, season, skins, tornado (the funnel visuals, with bolt.js and wreck.js), version.
  - Music and radio: `src/radioBox.js` (the radio player), the music part of `src/audio.js`, songs in `public/music` (44 MB), sounds in `public/sfx`.
  - Skins: `src/skins.js`, `src/skins2.js`, and what hands them out (`prizes.js`, `progress.js`, perhaps `prizeGames.js`, `store.js`).
- My Tiny Disaster (the base): `D:\ClaudeCode\014-2026-10-25 Zday` (three.js + vite). Its PROJECT-NOTES.md is long and is the map of that code. Its `vite.config.js` has someone else's uncommitted change: never commit or revert it there.
- Tornado Time 2 (this folder): `D:\ClaudeCode\027_2026-12-04 Tornado Time 2`.

## Steps and estimates (turns like a long working turn)
| Step | Turns |
|---|---|
| 1. Set up this folder as a copy of My Tiny Disaster's source (no node_modules, dist or .git history), its own git repo, its own package name and page title | 1 |
| 2. Music and radio from Tornado Time | 1 |
| 3. The Tornado game ported onto My Tiny Disaster's town, people and cars (replace Tornado Time's city, car, crowd, fire, landmarks, rebuild with My Tiny Disaster's own; keep the game's rules, scoring, targets, foes, mini-games, round screens) | 5 to 8 |
| 4. Skins, prizes and progress | 2 to 3 |
| 5. Testing and fixes at phone size (Sean plays on an older iPhone in Safari, about 375x636) | 2 to 3 |
| Total | about 11 to 16 |

Biggest unknown: Tornado Time's town is built differently, so how buildings are torn up and how people are picked up must be rebuilt, not copied.

## How Sean works (carry over)
- Never use em dashes anywhere (docs, game text, notes, commits, replies).
- Never build twin towers or 9/11-like imagery.
- He tests on his older iPhone via GitHub Pages (he cannot open artifacts there); send pictures with SendUserFile.
- Be economical with usage. Run test passes on cheaper-model subagents and verify what they report.
- Keep a rollback tag before each change; test before claiming something works.
- Steps 1 and 2 first, then stop for Sean to try it before the big port.

## Status when paused (2026-12-05)
Built on My Tiny Disaster's "Be The Disaster" tornado mode: start screen with town levels and storm skins (src/tt2.js, tt2skins.js), Tornado Time radio look (radiobox.js), HUD restyle (tt2hud.js), joystick and tap-to-move with a bolt (be.js TornadoCtl), shredding buildings (shred.js), enemies (tt2foes.js). Live at devon-cadaver.github.io/tornado-time-2, tags step2 to step3e.
Sean's verdict: it still feels too off (movement, camera, scale, arcade feel). Next time, consider building Tornado Time 2.0 from scratch: Tornado Time's own game loop, tornado (TORNADO-DESIGN.md), controls and camera, using only My Tiny Disaster's town, people and cars as the world, rather than reskinning its tornado mode.
