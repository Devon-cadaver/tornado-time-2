# Tornado design guide for Tornado Time 2

Source: `D:\ClaudeCode\010_2026-10-16_newgame` (state as of 2026-12-05). File names are under `src/` unless a path is given.

## 1) How the funnel is built now

**Geometry.** `make()` in `tornado.js` builds each storm as one THREE.Group. Two sizes exist:
- Big storm (the player, the rogue twister): funnel height H = 11, bottom radius r0 = 0.35, mouth radius r1 = 3.6.
- Small storm (thrown babies, shop previews): H = 4.5, r0 = 0.18, r1 = 1.3.

The profile is `r(y) = r0 + (y/H)^1.7 * r1` (`radiusAt`, line 211). The funnel is thin at the foot and flares fast near the top.

**Layers, bottom to top:**
- Three LatheGeometry funnel layers at radius scales 1, 1.12 and 1.3 (line 226). Each uses a scrolling streak texture (`streakTexture`, line 188).
- Cloud cap: a bell at the top, mouth radius r1 * 1.3 (lines 232-234).
- Two wispy cloud swirls over the cap, flat dishes that turn (lines 237-239).
- Dark bands round the funnel at radius 1.36 (line 241).
- A flat dust swirl on the ground, radius 5.4 (big) or 2 (small) (line 244).
- Junk riding the vortex: 60 boxes (big) or 16 (small), one InstancedMesh (lines 247-248).
- Glowing lights: 22 or 10 instanced puffs, only for skins with `lights` (line 251).
- Neon spiral tubes for Liberty Twister: 9 or 5 (lines 254-260).
- Wire grid for Gridnado: a wireframe lathe (line 262).
- Items: skin objects that orbit at the funnel radius (line 263, moved in `update`).
- A soft shadow disc on the ground (line 264).

**Bending.** `bendLut` (line 215) pushes the top of the funnel behind its motion, with a slow S-wave. Layers, items, lights and bolts all read `bendAt` (line 216), so they stay on one curve.

**Materials and shaders.** Funnel layers are transparent MeshBasicMaterial with no depth write. Junk and items are flat-shaded MeshLambertMaterial. Colour materials are shared (`LM`, `BM`, line 31). A skin's `paint` function colours vertices by height and angle (line 228), for rainbows, spirals and disco hues. Lightning is a camera-facing ShaderMaterial ribbon in `bolt.js` (shader, lines 6-26) with a white core, a coloured glow, forks and a minimum on-screen width.

**Lightning.** `bolt()` (line 285) fires from a random height between 25% and 95% of H. Big storms fire every 0.35 to 1.65 s, only when scale is above 0.5 (line 363). `strikeAt()` (line 294) throws a bolt at a tapped or targeted spot.

**Debris.** `tear()` (line 306) lifts or shudders a building. `shatter()` (line 316) cuts it into pieces (`wreck.js`) and peels them into the funnel. Rubble is one instanced mesh, capped at 700.

**Sizes in world units.** The group scale is `S0 * sizeShown`, with S0 = 0.42 (`ally/main.js` line 66). Shapes are never rebuilt. Only the scale changes.

## 2) Recent design changes, newest first

`src/tornado.js` last changed on 2026-11-28 (commit 029ce3d). Commit messages are release notes written by Sean.

- **2026-11-28, v1.48.0** (029ce3d; test build 8b98651). Ten new storms, six of which change the whole picture. Creatures leave the storm and act for a few seconds (bats wreck houses, sharks hunt, ghosts possess, cows stampede). Cloud tops take the storm colour and brighten with lightning (`litOf`, line 27). Why: after the 11-27 tryouts Sean asked for storms "more ridiculous", with bolder colours, skin-specific extras and creatures that act. He picked them.
- **2026-11-28** (same release). Chompnado sharks turned bright blue. Hallowstorm and Ghostnado got louder. Tester code ALLSKINS unlocks every skin.
- **2026-11-23, v1.45.0** (4cbbf4e). New storm look: the funnel flares at the top (`tw.cap`), melts into a wispy swirl (`tw.wisps`), has dark bands, and a flat ground swirl (`tw.ground`) replaces the dust puffs. The old flat translucent cap is gone. Why: Sean picked design "H" from pictures and a clip. Checked on six skins, small storms, PC only.
- **2026-11-19, v1.29.0** (0a64c36). Nine new storms, and storms throw things (`toss`, line 407). Every storm and monster is shown moving in the shop. Why: each storm should act on its theme, and locked ones should show what there is to win.
- **2026-11-19, v1.29.1** (fd3790b). Shark storm renamed Chompnado, clown storm renamed Honknado. The Honknado honks when a pie lands. Owners keep their storms.
- **2026-11-19, v1.25.0** (1a5d203). The funnel bends as it moves, buildings crack into real pieces (`tear`, `shatter`, `wreck.js`), and lightning was redone in `bolt.js`. Why: earlier plain blocks "looked like Lego" (SESSION-HANDOFF.md).
- **2026-11-20, v1.29.3** (5330afe, `bolt.js`). Lightning bolts start from a point. A boosted storm flashes and throws lightning.
- **2026-10-18 to 10-21, v1.1.1 to 1.13.5.** First funnel, then the first six skins, per-skin bolt colours (`BOLTS`, line 185) and Liberty Twister's neon tubes.

## 3) Skins

Source: `TWISTER_SKINS` (`tornado.js` lines 147-179). A skin sets layer colours and opacity, cloud, dust, junk, bolt colours, lights, `fx` (weather effect), `items` (riding objects) and `toss` (things thrown out). Classic is used when no skin is equipped. Prices are in coins.

| Skin (key) | Price | What changes |
|---|---|---|
| Classic | free | Grey funnel, blue-white lightning, grey and brown junk |
| Poonado (poo) | free | Brown, green, tan. Sewage puddles behind it. Throws poo and toilet paper |
| Acid Storm (acid) | bonus: beat Megacity | Toxic green, acid rain, bolts twice as often, baby tornadoes that roam, drums |
| Hallowstorm (halloween) | 2 | Black, purple, orange. Bats, pumpkins, orange bolts with black edge |
| Blizzard (christmas) | 2 | White and pale blue. Snow, reindeer, snowmen, ice. Red and green bolts |
| Firenado (fire) | 2 | Red and orange, glowing. Embers, fireballs with a flame trail |
| Chompnado (shark) | 2 | Blue, spray. Sharks, which get thrown |
| Bunnynado (easter) | 2 | Pastel pink, lilac, mint. Bunnies, eggs. Pink bolts |
| Liberty Twister (july4) | 2 | Navy, red, blue. Neon spiral tubes, flags, fireworks |
| Honknado (clown) | 3 | Rainbow painted funnel, confetti. Clowns, chickens, pies that honk |
| Zombienado (zombie) | 3 | Rotten green and red. Zombies, limbs, tombs |
| Ghostnado (ghost) | 3 | Pale green glow, ectoplasm drips. Ghosts and chairs; people walk in |
| Mallownado (mallow) | 3 | White and pink. Marshmallows, crackers, chocolate, sticky blobs |
| Planetnado (planet) | 3 | Dark blue and purple, stars. Planets, meteors that flatten buildings |
| Wormhole | 3 | Blue and orange turning paint, star streaks |
| Gridnado (grid) | 3 | Black with a glowing cyan wire grid and neon rings. Cubes |
| The Void (void) | 3 | Near black, specks pulled in. Stealthy (people notice late). No items |
| Glitchnado (glitch) | 3 | Red, green, blue layers that jump and drop out. Error panels |
| Toon Twister (toon) | 3, proto, filter | Flat bright colours, thick black lines. Toon animals with mallets, anvils, POW |
| Noirnado (noir) | 3, proto, filter | Greyscale town. Fedoras and papers |
| Slashernado (slasher) | 3, proto, filter | Blood red, embers. Masked villains that chase people, saws, cleavers |
| Disconado (disco) | 3, proto, filter | Hue-cycling funnel, neon, stars. Mirror balls make people dance |
| Bitnado (bit) | 3, proto, filter | Blocky blue, cyan, pink, yellow. Coins and prize crates |
| Catnado (cat) | 3, proto | Orange, white, grey. Cats land and chase. Yarn |
| Cashnado (cash) | 3, proto | Green and gold, confetti. Cash pulls people in. Piggy banks |
| Quacknado (duck) | 3, proto | Soapy blue, bubbles, spray. Huge rubber ducks |
| Moo-nado (cow) | 3, proto | Brown and tan, dust. Cows stampede. Hay |
| Doodle Twister (doodle) | 3, proto, filter | Dark funnel, white lines (the picture is inverted). Pencils, erasers |

"Filter" means the whole screen is restyled while that storm is out (`stormFilter`, `ally/main.js` line 823). "Proto" is a code flag only.

There are 27 skins plus Classic. Two are free, six cost 2 coins and 19 cost 3 coins. `skins2.js` has no storm looks.

## 4) Growth: small versus big

Storm size is one number, `sizeShown`, from 1 to `MAX_S` = 3 (`ally/main.js` lines 66 and 220). It eases toward `size` (line 919). `size` rises with mass from wrecking things (`grow`, line 249). `massTarget` (line 157) sets how much mass a full town gives.

The funnel never changes shape. Growth is a uniform scale:
- Size 1: the big funnel is about 4.6 units tall, mouth about 1.5 across.
- Size 3: about 13.9 units tall, mouth about 4.5 across. Junk, items and bolts scale with it.

**Ranks.** `rankOf` (line 91) gives F1 at size 1.4, F2 at 1.8, F3 at 2.2, F4 at 2.6 and F5 at 3.0. Each new rank gives a 3 s speed boost of 1.7x (line 911).

**What changes as it grows:**
- Small (near size 1): a thin funnel. Lightning waits until scale is above 0.5, about size 1.2. Babies and tosses come later.
- Big (size 3): taller, wider, more debris in the mouth. Bolts get thicker (`w = 0.1 + 0.09 * sc`). The camera pulls back: `view = 6.5 + s * 2.6 + max(0, s - 1.4) * 3.2` (line 998).
- Buildings: the tallest that can be wrecked rises with size (`maxH`, line 233). Targets need a rank (`POI[k].f`). Things thrown out scale with the storm.

## 5) Key code locations

- `src/tornado.js:147-179` `TWISTER_SKINS` (all skins)
- `src/tornado.js:185-186` `BOLTS` table, merged into skins
- `src/tornado.js:195` `createTwisters`
- `src/tornado.js:211` `radiusAt` (funnel profile)
- `src/tornado.js:213-219` `bendLut`, `bendAt`, `bendMesh`
- `src/tornado.js:220-265` `make()`: sizes 221, layers 226, paint 228, cap 232-234, wisps 237-239, bands 241, ground 244, junk 247, lights 251, neon 254, wire 262, items 263, shadow 264
- `src/tornado.js:274-282` babies (`spawnBaby`, `updateBabies`)
- `src/tornado.js:285` `bolt()`, 294 `strikeAt()`
- `src/tornado.js:306` `tear()`, 316 `shatter()`, 337 `scatter()`
- `src/tornado.js:342` `update()`: junk 353, bolt timer 363, babies 364, toss timer 365
- `src/tornado.js:407` `toss()`, 418 `skinFx()`, 438 `updateFx()`
- `src/bolt.js:6-26` lightning shader, 34 `createBolts`, 49 `bolt`
- `src/wreck.js:15` `createWreckage`
- `src/ally/main.js:66` S0 and MAX_S, 69 `LEVELS`, 91 `rankOf`, 157 `massTarget`, 224 `makeStorm`, 233 `maxH`, 249 `grow`, 760 `stormId`, 768 `addCritter`, 823 `stormFilter`, 829 `stormToss`, 911 rank boost, 919 size easing, 998 camera
- `src/skins.js:41` free skins, 108 shop list, 132 `equippedTornado`
