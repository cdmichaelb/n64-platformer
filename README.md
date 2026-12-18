# Kitewake

[**Play Kitewake in your browser**](https://cdmichaelb.github.io/n64-platformer/) · [Jump to Stage 8](https://cdmichaelb.github.io/n64-platformer/?stage=8) · [Game plan](docs/plan.md) · [Audio design](docs/audio.md)

Deliver a parcel across eight 3D worlds with Pip, a fox courier and occasional radio critic. Jump twice, dash through the air and collect coins and sky kites on the way to each bell.

![Pip crossing a crumbling shelf in Cinderfall Caldera](docs/cinder-crust.png)

## Playing

For offline play, run the build below and open **output/Kitewake.html** in a WebGL 2 browser. This single file includes the game, artwork, fonts, room responses, effects, score and voiceovers. It runs directly from disk with no server or network access.

On the **world map**, click or tap an island to start that course. Use the left and right arrows to move Pip along the route, then press Space to play. The number keys 1 through 8 start a course directly. All eight islands are open from the start. After ringing a bell you can continue to the next course or return to the map. The dedicated files for Stages 2 through 8 open with that island selected.

**Hard mode** runs every stage 20% faster. Choose **Hard +20%** at the top left of the map or toggle with H or the controller's Y button. Normal is the default. Return to the map to switch difficulty. The game remembers the choice and keeps separate best times and high scores per stage and difficulty. The timer shows playing time. Music and radio voices keep their original tempo.

Ring the great bell at the end of each stage. Flags save your position for this run. Watch for the red target and exclamation mark. The hazard changes with the island, from falling coconuts in the Bay and Canopy Falls to glowing spore drops in the Hollow, pulse bombs in the city, snowballs in the Pass, meteors at the Caldera, diving scarabs in the Sands and cupcakes over Confetti Cake. Run past the target or wait for the impact before crossing. A hit or a fall sends you back to the last flag and keeps your pickups.

When you respawn, coins you collected between the checkpoint and where you fell or got hit reappear as **translucent blue rings**. Follow them to line up your jumps. They disappear on contact without adding points or increasing your coin count. Coins you missed stay gold and still count.

**Scoring** gives 100 points for a gold coin and 2,500 for a kite. The counter updates as you collect them. Ring the bell to add a time bonus worth about 10,000 points at normal running pace. A faster delivery earns more. The [results screen](docs/cinder-results.png) shows all three contributions. Each stage and difficulty tracks its highest score independently of its fastest time.

Pip has 270 replies to the dispatcher's 264 lines. He occasionally talks back during all eight stages, whether he's taking the night shift, catching two spore lifts or being restored from the cloud. The dispatcher sometimes gets the last word with one of 282 short responses tailored to Pip's exact remark. Exchanges stop after three lines. Both voices were rendered locally. Listen for Pip's incredulous rise on “You bet against me?” and the dispatcher's pause before admitting he lost the bet.

Press **Esc** and adjust **Voice** to change both voices together. Set it to zero for a quiet delivery. Uncheck **Voice captions** to hide the speaker names and subtitles while keeping speech.

| Course | Distance to bell | Checkpoints | Coins | Sky kites |
| --- | ---: | ---: | ---: | ---: |
| [Bellwind Bay](https://cdmichaelb.github.io/n64-platformer/?stage=1) | 185 | 4 | 81 | 3 |
| [Sporelight Hollow](https://cdmichaelb.github.io/n64-platformer/?stage=2) | 370 | 4 | 162 | 3 |
| [Neon Overdrive](https://cdmichaelb.github.io/n64-platformer/?stage=3) | 462.5 | 7 | 200 | 3 |
| [Frostbell Pass](https://cdmichaelb.github.io/n64-platformer/?stage=4) | 578.125 | 7 | 250 | 3 |
| [Cinderfall Caldera](https://cdmichaelb.github.io/n64-platformer/?stage=5) | 722.65625 | 7 | 320 | 3 |
| [Sunscar Sands](https://cdmichaelb.github.io/n64-platformer/?stage=6) | 903.3203125 | 9 | 400 | 3 |
| [Canopy Falls](https://cdmichaelb.github.io/n64-platformer/?stage=7) | 1129.150390625 | 11 | 500 | 3 |
| [Confetti Cake](https://cdmichaelb.github.io/n64-platformer/?stage=8) | 1411.43798828125 | 14 | 625 | 3 |

In Stage 2, run across the spring mushrooms marked with arrows. Jump into the floating purple spores to bounce, regain an air dash and use another airborne jump. For the double spore crossing, jump from the edge of the log and keep moving right. The mycelium under the moss lights up as Pip passes.

Stage 3 takes Pip above a neon city. Run over the mint arrows to shoot across gaps. Gold pads launch Pip up. Hold jump near the edge and keep running right to chain the pink lift gates. The gates play ascending notes over [Afterburner Alley](bank/neon.wav), an original 136 BPM electronic score.

In Stage 4, blue ice lets you build speed and coast. Steer against the slide to brake or land on snow for a quick stop. Jump into the pink snowflakes to cross the ravines. Follow [Ribbons of Snow](bank/frost.wav) from the village to the northern lights.

In Stage 5, **dash as you land** on the [orange ledges](docs/cinder-crust.png), then jump from the edge. They drop after 0.45 seconds on Normal or 0.375 seconds on Hard. After the second kite, dash across the shelf, jump twice and dash again in midair to clear the long gap. Dark basalt holds firm. Catch the steam jets and follow the turquoise updrafts across the lava. [Fire on the Rim](bank/cinder.wav) builds from a brass call to a drum and string finale.

In Stage 6, follow the coins through five sandstorms. Gold springs launch Pip off the sandstone terraces. Jump into the turquoise whirlwinds to cross ravines and dodge the jeweled scarabs above the red targets. At each wide canyon, take off near the edge, jump again and **dash as you descend**. Ride all three whirlwinds near the last pyramid and jump once more to reach the final kite. [Race the Mirage](bank/desert.wav) accompanies the run from the oasis to sunset.

In Stage 7, follow the river through the ruins of Canopy Falls. Jump into the **blue water jets** to gain height and recharge your air dash. Jump again after the second jet for the first kite. At the widest gaps, double jump and dash on the descent. For the final crossing, run over the gold spring and hold right through all four jets. Watch for falling coconuts as you land. [Roots of the River](bank/jungle.wav) accompanies the run.

In Stage 8, cross the frosted cake layers above a river of strawberry milk. Run straight over the **rainbow arrows** to zip across gaps. Gold jellies bounce you up to the higher layers. Blue balloons pop when you touch them, giving you another jump and dash. Hold right over the last rainbow strip to ride five balloons through the confetti. Watch for falling cupcakes on the way to the birthday bell. [Make a Wish](bank/cake.wav) plays as the candles light up the night.

| Action | Keyboard | Standard gamepad |
| --- | --- | --- |
| Choose an island and play | Left / right arrows, then Space or Enter | Left stick or D-pad, then A |
| Toggle difficulty on the map | H | Y |
| Move | A / D or left / right arrows | Left stick or D-pad |
| Jump | Space, W or up arrow | A |
| Double jump | Press jump again in midair | A again |
| Dash | Shift or X | X or right bumper |
| Pause and mix | Esc or P | Start |
| Mute | M | Speaker button on screen |
| Restart | R | Restart stage in pause menu |

Hold jump for height. A dash recharges on landing. On touchscreens the controls appear along the lower edge. Landscape gives the longest view ahead. Use the on-screen sliders with touch, pointer or keyboard. The local browser profile stores master, music, effects, ambience, voice, captions, mute, reduced motion and separate best times and high scores for each stage when storage is available.

## Browser build

Pushes to `main` build and publish the site through [GitHub Actions](.github/workflows/pages.yml). The deployed folder contains just the game and encoded audio. The source audio stays in `bank/`. Link to a course with `?stage=1` through `?stage=8`.

To build the site locally, install Node.js 22 and FFmpeg with libmp3lame, then run the following commands.

```sh
npm ci
npm run pages
npm run test:pages -- --local
```

Serve `output/pages/` over HTTP. The smoke test needs Chrome and also accepts a deployed URL in place of `--local`. It checks all eight stages, both music layers, controls, rendering and scoring.

## Offline build and development

Run `npm ci` and `npm run build` to generate the self-contained game. Screenshots, video captures and listening reels under `output/` are local build products.
 Development was tested with Node 22, Python 3.14 and NumPy 2.4, Chrome and FFmpeg. The lockfile pins the npm dependency tree. Install NumPy locally if necessary. The bundled bank includes the speech. The music and effects generators use NumPy. Only [editing or regenerating dialogue](docs/audio.md#regenerating-the-voice) needs the separate local speech tools.

```powershell
npm.cmd ci
npm.cmd run audio
npm.cmd run build
npm.cmd test
npm.cmd run browser
node tests/capture.js bay-natural --listen --twice
node tests/loop.js
node tests/capture.js hollow-natural --hollow --listen
node tests/loop.js --hollow
npm.cmd run capture:neon
node tests/loop.js --neon
npm.cmd run capture:frost
node tests/loop.js --frost
npm.cmd run capture:cinder
node tests/loop.js --cinder
npm.cmd run capture:desert
node tests/loop.js --desert
npm.cmd run capture:jungle
node tests/loop.js --jungle
npm.cmd run capture:cake
node tests/loop.js --cake
python tools/package.py
```

With the supplied bank, skip the audio step for a faster rebuild. On other shells use `npm`. Chrome and FFmpeg are used by the recording checks. The capture test drives ordinary inputs through the live simulation. The `--listen` option adds short listening stops. Use `--hollow` for Stage 2, `--neon` for Stage 3, `--frost` for Stage 4, `--cinder` for Stage 5, `--desert` for Stage 6, `--jungle` for Stage 7 and `--cake` for Stage 8. Use a different file stem to retain earlier recordings. Add `--direct` to avoid falling, `--twice` to miss the Bay's cave jump twice or `--foley` to mute the score and voice.

## Source map

| File | Responsibility |
| --- | --- |
| [game/stage.js](game/stage.js), [game/hollow-stage.js](game/hollow-stage.js), [game/neon-stage.js](game/neon-stage.js), [game/frost-stage.js](game/frost-stage.js), [game/cinder-stage.js](game/cinder-stage.js), [game/desert-stage.js](game/desert-stage.js), [game/jungle-stage.js](game/jungle-stage.js), [game/cake-stage.js](game/cake-stage.js), [game/run.js](game/run.js) | Scoring, routes, portals, collisions, pickups, 120 Hz physics |
| [game/main.js](game/main.js), [game/view.js](game/view.js) | Input, HUD, game states, follow camera and rendering |
| [game/world-map.js](game/world-map.js), [game/map-sea.js](game/map-sea.js), [game/map-wilds.js](game/map-wilds.js), [game/map-skyline.js](game/map-skyline.js) | World map layout, island models, ocean and route. Add each new course's miniature to `islands` in stage order. The map spaces the stops and generates the path and buttons from the course count. |
| [game/hazards.js](game/hazards.js), [game/projectile.js](game/projectile.js) | Falling hazards, timing, collisions, warning markers and rendering |
| [game/hero.js](game/hero.js), [game/props.js](game/props.js) | Character rig, poses and interactive scenery |
| [game/islands.js](game/islands.js), [game/scenery.js](game/scenery.js), [game/grotto.js](game/grotto.js) | Terrain, water, sky, vistas, crystals and effects |
| [game/fungi.js](game/fungi.js), [game/hollow.js](game/hollow.js), [game/lifts.js](game/lifts.js) | Living mycelium, mushroom platforms, underground forest and lift spores |
| [game/neon.js](game/neon.js), [game/circuit.js](game/circuit.js) | City skyline, aerial traffic, trains, speed strips, launch pads and gates |
| [game/alps.js](game/alps.js), [game/ice.js](game/ice.js) | Mountain scenery, weather, glacier caves, ice shelves, springs and snowflake lifts |
| [game/volcano.js](game/volcano.js), [game/basalt.js](game/basalt.js) | Lava, volcanoes, lava tubes, crumbling shelves and thermal lifts |
| [game/desert.js](game/desert.js), [game/ruins.js](game/ruins.js), [game/map-desert.js](game/map-desert.js) | Pyramids, sandstorms, desert island, platforms and whirlwind lifts |
| [game/jungle.js](game/jungle.js), [game/map-jungle.js](game/map-jungle.js), [game/lifts.js](game/lifts.js) | Canopy Falls, the jungle island and water jets |
| [game/cake.js](game/cake.js), [game/party.js](game/party.js), [game/map-cake.js](game/map-cake.js) | Birthday cakes, candles, jelly springs, rainbow strips, balloons and the cake island |
| [tools/foley.py](tools/foley.py), [tools/score.py](tools/score.py), [tools/hollow_score.py](tools/hollow_score.py), [tools/neon_score.py](tools/neon_score.py), [tools/frost_score.py](tools/frost_score.py), [tools/cinder_score.py](tools/cinder_score.py), [tools/desert_score.py](tools/desert_score.py), [tools/jungle_score.py](tools/jungle_score.py), [tools/cake_score.py](tools/cake_score.py) | Deterministic synthesis and offline rendering |
| [tools/dispatch.py](tools/dispatch.py), [tools/neon_dialogue.py](tools/neon_dialogue.py), [tools/frost_dialogue.py](tools/frost_dialogue.py), [tools/cinder_dialogue.py](tools/cinder_dialogue.py), [tools/desert_dialogue.py](tools/desert_dialogue.py), [tools/jungle_dialogue.py](tools/jungle_dialogue.py), [tools/cake_dialogue.py](tools/cake_dialogue.py), [tools/prosody.py](tools/prosody.py), [game/dispatch.js](game/dispatch.js) | Script, local speech rendering, reactions and timing |
| [game/sound.js](game/sound.js) | Web Audio voices, filters, spatial mix and two synchronized music layers per stage |
| [tools/build.js](tools/build.js) | Self-contained HTML build with bundled dependency notices |

## Scope

The direct full-collection test routes finish Stage 1 in 21.92 seconds, Stage 2 in 42.70 seconds, Stage 3 in 50.30 seconds, Stage 4 in 64.59 seconds, Stage 5 in 79.27 seconds, Stage 6 in 105.08 seconds, Stage 7 in 131.28 seconds and Stage 8 in 152.82 seconds. The same inputs on Hard take 18.26, 35.58, 41.92, 53.83, 66.06, 87.56, 109.40 and 127.35 seconds respectively. Length is measured from the spawn to the bell. Clear times depend on how you play. Verification used desktop Chrome, emulated touch and synthetic gamepad input. Physical mobile devices and controllers have not been tested. Some browsers may require a click or key press to enable sound before using a controller.
