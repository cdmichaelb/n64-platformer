# Kitewake

[**Play Kitewake in your browser**](https://cdmichaelb.github.io/n64-platformer/) · [Course guide](#courses) · [Game plan](docs/plan.md) · [Future ideas](docs/ideas.md) · [Audio design](docs/audio.md)

Chase sky kites across 16 islands with Pip the fox. Double jump over the waves, dash through the air and collect coins on the way to each bell.

![Pip crossing a crumbling shelf in Cinderfall Caldera](docs/cinder-crust.png)

For the **Steam Deck test kit**, run `npm run deck`. See [Linux and Deck setup](docs/steam-deck.md) for the native Linux x64 build, controller defaults and hardware checks. This preview uses local saves. SteamOS compatibility and Valve's rating are pending.

Release resources include the [Steam checklist](docs/steam-release-plan.md), [store listing and art](docs/store/README.md) and [offline depot checks](docs/steam-depot.md).

## Playing

The 30-second opening movie plays automatically on the first launch unless **Reduced motion** is on. To skip it, click or tap **Skip intro**, press **Esc**, **Space** or **Enter**, or use **A** or **Start** on a controller. When local storage is available, later launches go straight to the title screen even if you skipped the movie or reset your progress.

Choose **Start** to open the world map. Once you’ve started a course, **Continue** names the stage and act it will start. It takes you to the beginning of your last unfinished course or the next course after a clear. On older saves it picks the first uncleared course. Choose **World map** to pick a different island.

**Extras** opens the wardrobe, patch book and **Replay Intro**, plus the ending and cheats once unlocked. **Credits** plays just the credits and returns here. **Quit** saves progress, stops rendering and silences the game. If the tab stays open, close it or choose **Return to title**.

The title has its own looping theme, *Sails at Sunrise*. Adjust it with the **Music** slider. If your browser blocks autoplay, choose **Enable sound**.

For offline play, extract **Kitewake-Stages-1-16.zip** and open **Kitewake.html** in a WebGL 2 browser. The single HTML file contains all 16 stages, artwork, fonts, effects, music and dialogue. It works from disk without an internet connection or any installed game tools. To build your own copy, see [Offline build and development](#offline-build-and-development).

For the **Windows x64 development build**, run `npm run desktop` and start `Kitewake.exe` in the output directory printed by the build. Keep the folder together. The desktop edition has a separate save from the browser. See [Windows and Steam setup](docs/windows.md) for prerequisites and release checks.

Start at **Stage 1, Bellwind Bay**. Follow the dotted trail as it zigzags across three pages of islands. The pages cover **Stages 1-6**, **7-12** and **13-16**. Select a range under the logo to revisit an unlocked page, or move one island at a time.

Storm clouds cover unexplored water. Clear a stage and return to the map to see the clouds lift along the route. After Stage 6 and Stage 12 Act 2, the storm clears from the entire page before Pip hops to the next one. Finishing Little-Big Picnic Act 2 clears the last page and starts [Pip’s homecoming](#homecoming). You can also continue straight to the next stage from the results screen.

Lightning occasionally arcs between clouds or strikes the surface below. Turn on **Reduced motion** to move Pip instantly, stop the clouds drifting and switch off lightning.

Click or tap an unlocked island, or use the left and right arrows to move Pip along the route and press Space to play. Number shortcuts and direct links also respect stage locks.

**Stages 9–16 have two acts each.** Your first visit starts Act 1. Ring the first bell to unlock **Play Act 2** on the results screen. Clear both acts to open the next island. When you return to that island, choose either act. The game highlights Act 2 until you finish it, then Act 1 for replays. Checkmarks show which acts you've cleared on any difficulty. Best times and high scores reflect the selected difficulty. Each act has its own checkpoints and three kites.

Older saves keep every unlocked island. A full run completed before the split on any of Stages 9–15 counts for both acts on that island. Original full-stage records stay separate from the shorter runs. Little-Big Picnic's original course and records carry over as Act 1.

**Pip’s wardrobe** · On the map or results screen, choose the shirt button, press **W** or use **View / Select** on a controller. Switch between the five clothing categories and **Kites** with **Page Up / Page Down** or the shoulder buttons.

**Kites** · Open the sixth wardrobe tab or jump straight there from the map or results with **K** or gamepad **X**. Each course has three named designs in route order. Once you clear a course, the empty slots tell you which checkpoint to look near. Choose a collected kite to fly with Pip on the map and during runs. Choose it again or press **Unequip** to put it away.

Your browser saves each design as soon as you catch it, even if you restart or leave before the bell. All difficulties share the collection and equipped kite. A checkmark marks repeat pickups, which still earn 2,500 points on each run. Existing collections keep every design, including your equipped kite. The 12 new kites are spread across Stages 9–12. Saves from before kite collecting start empty because scores alone cannot identify catches.

**Kite Festival** · Each catch puts that kite in the sky above its home island. Collect all 72 to light up all three pages with fireworks, confetti and bunting over a sunset sea. Reduced motion keeps the decorations still. The festival also gives Pip the **Prismatic Butterfly**. Equip it above the numbered kites in the wardrobe, or move up from the first row.

**Clothing and trails** · Ring the bell to bank the gold coins you collected on that run. Replays pay too. Try on any piece, then choose **Buy & equip** to spend coins. You can mix five pieces, switch back to the originals and re-equip anything you own for free. Choose **Run**, **Jump**, **Turn** or **Dash** to see the outfit in action. With reduced motion on, these buttons show still poses.

| Category | Buy with coins | Unlock by catching a kite |
| --- | --- | --- |
| Scarves | Gull scarf · 25, Sunset scarf · 200 | |
| Hats | Cupcake hat · 75 | Mushroom cap · Spot Cap in Sporelight Hollow |
| Boots | Rain boots · 60, Wing boots · 300 | |
| Outfits | Sailor suit · 120 | Astronaut suit · Saturn at Starbound Station in Act 1 |
| Dash trails | Bubble trail · 150 | Comet trail · Meteor Dash in Cinderfall Caldera |

All difficulties share the wallet and wardrobe. Saves from before the wardrobe was added start with zero coins and get credit for kites already caught. Leaving or restarting before the bell keeps kite discoveries and forfeits the run’s coins. Gear is cosmetic. Spending preserves scores and records. If the browser can't save changes, the wallet and wardrobe last for the current session.

### Achievement patches

Open **Patch book** on the map or results screen with **B** or a click of the right stick. Choose a patch to see its challenge and progress. Ten secret patches show clues until you find them. Try waiting at the start of Confetti Cake. Some discoveries give Gale and Pip a new exchange that you can read again in the book.

Pin up to three earned patches to Pip’s backpack. Select a pinned patch to take it off. Choose **Turn** in the wardrobe to see the pack. Each patch has bronze, silver, gold or rainbow stitching.

| Patches earned | Free wardrobe reward |
| ---: | --- |
| 5 | Patchwork scarf |
| 10 | Aviator goggles |
| 20 | Golden boots |
| 30 | Rainbow trail |
| 40 | Captain Pip outfit |
| 49 | Golden Pip outfit and a sparkling crown you can wear separately |

New patches save when you earn them. Ring the bell to review the run’s discoveries. All difficulties share the book. Ghost challenges still count if the ghost display is off. Sporelight Hollow has five purple spores, so keep bouncing on return visits to reach ten. **Fashion Icon** counts the seven shop pieces and three kite unlocks. Older saves get credit for achievements their records, kites, wardrobe and calls can prove. If storage is unavailable, your patches last for the session.

### Homecoming

Ring the bell in **Little-Big Picnic, Act 2** on any difficulty. Watch the storm lift across all 16 islands, fly home to Bellwind Bay and hear one last call from Gale. The flight and conversation last 28 seconds, followed by 32 seconds of animated credits. **Reduced motion** tells the same story with still shots. **Captions** controls the subtitles and ferry horn descriptions throughout the film, even on mute.

**Collect all 72 kites** for a 16-second scene after the credits. If you finish your collection later, the extra scene plays at the next bell. You can also choose **Extras → Extended Ending** as soon as you have the full set and a final clear. **Skip credits** keeps the extra scene. **Skip ending** goes straight to the summary.

The summary shows your playtime, kites, patches and record totals for each difficulty. Choose **By course** for individual times and scores. Playtime includes retries from your first move through the bell and excludes menus, pauses and movies. Older saves show a minimum based on their recorded times, including retired courses. Record totals cover the 24 current courses.

Choose **World map** to keep exploring or **Act results** to see the last run’s earnings and patches. Choose **Extras → Replay Ending** at the title to see the film and updated summary anytime. Older saves with the last bell already rung have the same options. Replays from the title keep your wallet, records and collection intact.

### Cheats

**Finish Little-Big Picnic, Act 2** on any difficulty to unlock all eight cheats together. You can skip the film. Select **Cheats unlocked** on the summary to try them right away. You can also open **Cheats** from the title screen, Settings or the pause menu with a tap, **C** or **View / Select**. The **C** shortcut also works on the map.

Mix and match the effects. Tap or select one to turn it on. **Choose it again to turn it off.** To clear every effect, choose **Turn all off**. Reloading switches off all cheats and keeps the menu unlocked.

| Cheat | Effect |
| --- | --- |
| Maximum Fluff | Pip’s huge tail swings around after a turn. |
| Moon Boots | Low gravity stretches each jump. |
| Disco Mode | Rainbow lights and a dance beat follow the island theme. Reduced motion holds the colors steady. |
| Invisible Pip | Only the scarf, equipped kite and optional **Landing shadow** remain. |
| Big Head | Pip’s head and ears grow. His feet land in the same place. |
| Gale Mode | Gale calls the action until he runs out of breath. Voice and captions follow your settings. |
| Oops, All Cakes | Every falling hazard turns into a cupcake with a splat of icing. |
| Chaos Mode | The game previews the next effect and switches every ten seconds. Gravity changes wait for a landing. |

**Cheats on** makes the whole run unranked, even if you turn every cheat off before the bell. You can still unlock islands, collect kites and bank coins. Your best times, high scores and ghosts stay untouched. Start a fresh run with cheats off to compete again.

### Progress and settings

Each island shows how many bells you’ve rung and kites you’ve collected across all difficulties. Gold totals on teal mark a fully completed island.

Open **Settings** from the title, map or pause menu. **Done** returns you to that screen. During a run, choose **Resume** to get moving again.

- **Audio** adjusts the five volume levels and commentary frequency.
- **Accessibility** controls captions, reduced motion and Gale’s tips.
- **Graphics** switches between windowed and fullscreen, sets shadows and shows the current render resolution. **Low** reduces GPU load, **Auto** adjusts resolution during play to target 60 FPS and **High** renders up to 4K. **Alt+Enter** and **F11** toggle fullscreen. Windows remembers borderless fullscreen and window size. Browsers require permission each session.
- **Gameplay** controls ghost racing and replay weather. Both are also available directly on pause.
- **Controls** lets you rebind keyboard and controller inputs.

If the active controller disconnects, the window loses focus or the system sleeps during play, the game pauses. Release held controls, then choose **Resume** with a keyboard or controller.

**Automatic backups** keep the latest save and a previous distinct version. Kitewake checks the files on startup and restores a good copy if the main save is damaged. A banner reports recovery, failed writes and conflicts. Reopen the game if a newer save in another tab blocks changes. Clearing browser site data removes both the save and its backups. Back up the [Windows profile folder](docs/windows.md#save-files) separately to protect against drive failure.

Choose **Extras → Reset progress** on the title screen and confirm **Reset all** to erase your patch book, pins, kites, wallet, wardrobe, foghorn, radio calls, playtime, unlocks, ghosts and records across all three difficulties. This also locks the ending and Cheats. Your settings and control bindings stay intact.

For testing, append `?debug=1` to the game URL or `&debug=1` to a link with other parameters. **Debug → Unlock all** opens all 16 stages without awarding collectibles or records. To try a second act before clearing the first, select its island and reopen **Debug**.

**Test Kite Festival** previews the celebration with every kite flying over each unlocked island. It leaves your save unchanged. Choose **End Festival Test**, start a stage or return to the title to end the preview.

Choose **Normal**, **Hard +20%** or **Very Hard +40%** at the top left of the world map. Press **H** or the controller’s **Y** button to cycle through them. Normal is the default. The faster modes speed up the whole stage, including jumps and falling hazards. The timer measures actual playing time, and music and radio voices keep their original tempo. All three difficulties share island unlocks and keep separate best times and high scores.

The timer stays at **0:00.00** until your first move, jump or dash in each stage or act. Take your time listening to Gale. Once started, the timer counts stops and respawns, pauses with the game and resets on restart.

**Learning the route** · Until you clear Bellwind Bay, prompts appear where you can try each move. They follow your current keys, controller buttons or touch controls. On every island, **Gale’s tips** gives up to four written hints for the same missed crossing or falling hazard. You can turn these off in Settings or while paused. Voice and captions have separate settings.

**Reading Pip’s scarf** · Look for gold sparkles when a dash is ready. The scarf stretches during a dash, then dims and droops until you land or catch a lift. A ring flashes around each lift as Pip regains a jump and dash. The camera looks ahead while running, pulls back on a dash and settles when Pip rests. **Reduced motion** keeps the ready marker steady and removes the extra camera movement, flips and movement bursts.

**Idle animations** · Wait on the map or on stable ground. Pip follows a gull on Bellwind’s beach, tugs his scarf after six seconds and curls up for a nap by eighteen. Watch what he does with his paw at Confetti Cake or his breath at Frostbell Pass. A move, jump or dash works immediately. Reduced motion gives Pip a still resting pose.

**Island life** · Run past the birds on the beach, skim over a channel with a short jump or dash, and watch the grass and flowers spring back behind Pip. Spectators follow him along the route and cheer at the bell. Each island has its own celebration, from Bellwind’s little kites to the turning gears of Clockwork Spire. Both acts share the same theme. Reduced motion keeps the birds and plants still, turns off the spray and shows a still arrangement at the bell.

**Replay weather** · The original lighting stays through your first clear of each course or act on any difficulty. With **Dynamic** on, replays bring passing showers and reflections to Neon Overdrive, fog below the bridges at Moonlit Manor, and snow that clears into northern lights at Frostbell Pass. Every island has its own weather. The forecast stays with you through falls and hits. It leaves traction, jump distances, hazards and records unchanged. Choose **Original** in Settings or while paused to turn it off. Switching back during a run restores the same forecast.

**Ghost racing** · Ring the bell, then choose **Play again** to race a translucent Pip wearing the scarf from your fastest recorded clear. Your first move, jump or dash starts both runners. A kite tail traces the ghost’s jumps. Each flag and the bell show how far ahead or behind you are. The ghost passes through pickups and hazards. If the recorded run included a fall or hit, the ghost fades and returns at the exact time Pip respawned.

Open **Settings → Gameplay** or pause and choose **Race**, **Splits only** or **Off**. Splits only keeps the time comparisons without the second Pip. Off hides both. Reduced motion hides the kite tail. All three display modes keep your fastest recording for each course, act and difficulty. Only a faster clear replaces it.

Ghosts stay in your browser. Older saves keep their records and get a ghost on the next clear. If a ghost won’t fit in local storage, you can still race it for the rest of the session.

Flags save your position for the current run. A red target and exclamation mark warn where the next hazard will land. Run past the target or wait for the impact before crossing. A hit or a fall sends you back to the last flag and keeps your pickups.

When you respawn, coins you collected between the checkpoint and where you fell or got hit reappear as **translucent blue rings**. Follow them to line up your jumps. They disappear on contact without adding points or increasing your coin count. Coins you missed stay gold and still count.

**Scoring** gives 100 points for a gold coin and 2,500 for a kite. The counter updates as you collect them. Ring the bell to add a time bonus worth about 10,000 points at normal running pace. A faster run earns more. The [results screen](docs/cinder-results.png) counts up all three contributions, then highlights new records and rewards. **Reduced motion** shows final totals immediately. Each course or act tracks your highest score and fastest time separately for each difficulty.

Gale, Pip’s guide on the radio, calls out a close shave or a good catch. Pip gives as good as he gets. Across 16 stages, the pair have 470 opening remarks, 476 replies and 488 possible comebacks. The action can cut an exchange short.

Open **Settings → Audio** to adjust the mix. During a run, press **Esc** first.

- **Commentary** sets how often Gale and Pip react. Choose **Low** for longer breaks, **Normal** for the original pacing or **High** for more conversation. **Off** silences gameplay reactions, including patch quips and Gale Mode. Cottage radio stories, written tips and the ending stay available.
- **Voice** changes both speakers together. Set it to zero and leave **Captions** checked to read the dialogue without lowering the music or effects. Uncheck **Captions** for speech alone. Muting the game leaves your caption choice in place.
- **Music** controls island previews, stage themes and [all 16 completion jingles](bank/victory.wav). Each island has its own tune for both acts. The finish bell follows **Effects**.

**Secret radio conversations** · Open the yellow radio on the map, press **R** or click the left stick. Cottage radio holds three two-part stories. Select an unknown call to see its clue. Jump above the coins on Bellwind Bay’s first wooden pier for the brass foghorn. The other stories start when you catch First Snow at Frostbell Pass and Wish Cake at Confetti Cake. Older saves get credit for those kites.

Finish the first call, then return to that island and wait five seconds at the start. In the Bay you can also stop across the first gap by the lighthouse. A fall or the bell can cut a call short. Wait on safe ground to try again or play it from the radio. You can always read the transcript there. With voices off, choose **Mark as read** to continue the story. Once the foghorn is yours, try **Call the ferry** on the Bay station. These discoveries are optional and separate from the 72-kite collection.

## Courses

The 24 runs across 16 islands offer **12,043 gold coins** and **72 sky kites**. Distances run from spawn to bell, rounded to two decimal places. Times in seconds come from automated full-collection runs without falls or stops.

| Stage | Course | Distance | Flags | Coins | Falling hazard | Normal (s) | Hard (s) | Very Hard (s) |
| ---: | --- | ---: | ---: | ---: | --- | ---: | ---: | ---: |
| 1 | [Bellwind Bay](https://cdmichaelb.github.io/n64-platformer/?stage=1) | 185 | 4 | 81 | Coconut | 21.92 | 18.26 | 15.65 |
| 2 | [Sporelight Hollow](https://cdmichaelb.github.io/n64-platformer/?stage=2) | 370 | 4 | 162 | Spore drop | 42.70 | 35.58 | 30.50 |
| 3 | [Neon Overdrive](https://cdmichaelb.github.io/n64-platformer/?stage=3) | 462.5 | 7 | 200 | Pulse bomb | 50.30 | 41.92 | 35.93 |
| 4 | [Frostbell Pass](https://cdmichaelb.github.io/n64-platformer/?stage=4) | 578.13 | 7 | 250 | Snowball | 64.59 | 53.83 | 46.14 |
| 5 | [Cinderfall Caldera](https://cdmichaelb.github.io/n64-platformer/?stage=5) | 722.66 | 7 | 320 | Meteor | 79.27 | 66.06 | 56.62 |
| 6 | [Sunscar Sands](https://cdmichaelb.github.io/n64-platformer/?stage=6) | 903.32 | 9 | 400 | Scarab | 105.08 | 87.56 | 75.05 |
| 7 | [Canopy Falls](https://cdmichaelb.github.io/n64-platformer/?stage=7) | 1129.15 | 11 | 500 | Coconut | 131.28 | 109.40 | 93.77 |
| 8 | [Confetti Cake](https://cdmichaelb.github.io/n64-platformer/?stage=8) | 1411.44 | 14 | 625 | Cupcake | 152.82 | 127.35 | 109.15 |
| 9 | [Moonlit Manor · Act 1](https://cdmichaelb.github.io/n64-platformer/?stage=9&act=1) | 846 | 8 | 380 | Pumpkin | 98.16 | 81.80 | 70.11 |
| 9 | [Moonlit Manor · Act 2](https://cdmichaelb.github.io/n64-platformer/?stage=9&act=2) | 918.3 | 9 | 400 | Pumpkin | 106.19 | 88.49 | 75.85 |
| 10 | [Starbound Station · Act 1](https://cdmichaelb.github.io/n64-platformer/?stage=10&act=1) | 1128 | 11 | 506 | Saucer | 123.10 | 102.58 | 87.93 |
| 10 | [Starbound Station · Act 2](https://cdmichaelb.github.io/n64-platformer/?stage=10&act=2) | 1077.37 | 11 | 469 | Saucer | 112.94 | 94.12 | 80.67 |
| 11 | [Windmill Ridge · Act 1](https://cdmichaelb.github.io/n64-platformer/?stage=11&act=1) | 1222 | 12 | 555 | Hay bale | 138.33 | 115.27 | 98.80 |
| 11 | [Windmill Ridge · Act 2](https://cdmichaelb.github.io/n64-platformer/?stage=11&act=2) | 1222 | 12 | 545 | Hay bale | 139.51 | 116.26 | 99.65 |
| 12 | [Lantern Market · Act 1](https://cdmichaelb.github.io/n64-platformer/?stage=12&act=1) | 1316 | 13 | 590 | Teapot | 137.48 | 114.56 | 98.20 |
| 12 | [Lantern Market · Act 2](https://cdmichaelb.github.io/n64-platformer/?stage=12&act=2) | 1316 | 13 | 585 | Teapot | 136.03 | 113.36 | 97.17 |
| 13 | [Coral Cathedral · Act 1](https://cdmichaelb.github.io/n64-platformer/?stage=13&act=1) | 1410 | 14 | 636 | Urchin | 162.30 | 135.25 | 115.93 |
| 13 | [Coral Cathedral · Act 2](https://cdmichaelb.github.io/n64-platformer/?stage=13&act=2) | 1410 | 14 | 614 | Urchin | 160.91 | 134.09 | 114.93 |
| 14 | [Clockwork Spire · Act 1](https://cdmichaelb.github.io/n64-platformer/?stage=14&act=1) | 1504 | 15 | 681 | Gear | 167.53 | 139.60 | 119.66 |
| 14 | [Clockwork Spire · Act 2](https://cdmichaelb.github.io/n64-platformer/?stage=14&act=2) | 1504 | 15 | 669 | Gear | 165.28 | 137.74 | 118.06 |
| 15 | [Dragon Crown · Act 1](https://cdmichaelb.github.io/n64-platformer/?stage=15&act=1) | 1598 | 16 | 730 | Dragon egg | 176.37 | 146.97 | 125.98 |
| 15 | [Dragon Crown · Act 2](https://cdmichaelb.github.io/n64-platformer/?stage=15&act=2) | 1598 | 16 | 720 | Dragon egg | 174.33 | 145.28 | 124.52 |
| 16 | [Little-Big Picnic · Act 1](https://cdmichaelb.github.io/n64-platformer/?stage=16&act=1) | 1692 | 17 | 750 | Acorn | 187.41 | 156.17 | 133.86 |
| 16 | [Little-Big Picnic · Act 2](https://cdmichaelb.github.io/n64-platformer/?stage=16&act=2) | 1504 | 15 | 675 | Acorn | 163.18 | 135.98 | 116.55 |

## Route tips

In Stage 2, run across the spring mushrooms marked with arrows. Jump into the floating purple spores to bounce, regain an air dash and use another airborne jump. For the double spore crossing, jump from the edge of the log and keep moving right. The mycelium under the moss lights up as Pip passes.

Stage 3 takes Pip above a neon city. Run over the mint arrows to shoot across gaps. Gold pads launch Pip up. Hold jump near the edge and keep running right to chain the pink lift gates. The gates play ascending notes over [Afterburner Alley](bank/neon.wav), an original 136 BPM electronic score.

In Stage 4, blue ice lets you build speed and coast. Steer against the slide to brake or land on snow for a quick stop. Jump into the pink snowflakes to cross the ravines. Follow [Ribbons of Snow](bank/frost.wav) from the village to the northern lights.

In Stage 5, **dash as you land** on the [orange ledges](docs/cinder-crust.png), then jump from the edge. They drop after 0.45 seconds on Normal, 0.375 seconds on Hard and about 0.32 seconds on Very Hard. After the second kite, dash across the shelf, jump twice and dash again in midair to clear the long gap. Dark basalt holds firm. Catch the steam jets and follow the turquoise updrafts across the lava. [Fire on the Rim](bank/cinder.wav) builds from a brass call to a drum and string finale.

In Stage 6, follow the coins through five sandstorms. Gold springs launch Pip off the sandstone terraces. Jump into the turquoise whirlwinds to cross ravines and dodge the jeweled scarabs above the red targets. At each wide canyon, take off near the edge, jump again and **dash as you descend**. Ride all three whirlwinds near the last pyramid and jump once more to reach the final kite. [Race the Mirage](bank/desert.wav) accompanies the run from the oasis to sunset.

In Stage 7, follow the river through the ruins of Canopy Falls. Jump into the **blue water jets** to gain height and recharge your air dash. Jump again after the second jet for the first kite. At the widest gaps, double jump and dash on the descent. For the final crossing, run over the gold spring and hold right through all four jets. Watch for falling coconuts as you land. [Roots of the River](bank/jungle.wav) accompanies the run.

In Stage 8, cross the frosted cake layers above a river of strawberry milk. Run straight over the **rainbow arrows** to zip across gaps. Gold jellies bounce you up to the higher layers. Blue balloons pop when you touch them, giving you another jump and dash. Hold right over the last rainbow strip to ride five balloons through the confetti. Watch for falling cupcakes on the way to the birthday bell. [Make a Wish](bank/cake.wav) plays as the candles light up the night.

In Stage 9, leap from slate roofs to wooden bridges at Moonlit Manor. Hold right through two **blue ghosts** after flag 2 in Act 1, then jump for the first kite. In Act 2, double jump for the kite after flag 2 and dash as you descend. Dodge falling pumpkins and ride five ghosts to the tower bell as [Midnight Mischief](bank/haunt.wav) plays.

In Stage 10, cross lunar craters and docking bays to [Beyond the Rings](bank/orbit.wav). Run across the **cyan arrows** without jumping. Touch a **pink star** to bounce and regain your dash. In Act 1, jump from the third star after flag 11 for the Saturn kite. In Act 2, hold right through two boosts and six stars after flag 10.

In Stage 11, catch the breeze above the tulip fields in Windmill Ridge. After flag 8 in Act 1, run onto the first spring and dash at the top of the bounce. In Act 2, hold right from the last spring to cross six **flowers** as [Turn the Sails](bank/ridge.wav) plays.

In Stage 12, ride the **cyan arrows** past the canal stalls in Lantern Market. After flag 13 in Act 1, stay on the tiles through both strips, then jump from the second red paper lantern for the last kite. In Act 2, run over two strips after flag 13 to join the five lanterns in [Paper Lantern Parade](bank/lantern.wav).

In Stage 13, climb the arches of Coral Cathedral on **jellyfish**. Run onto the gold springs to reach the higher groups. In Act 2, jump from the fourth jellyfish after flag 9 for the middle kite. [The Pearl Choir](bank/reef.wav) follows the climb through six jellyfish to the bell.

In Stage 14, listen to the ticking of [A Minute to Midnight](bank/clock.wav) in Clockwork Spire. For broad gaps, jump twice and dash on the way down. For a long gap with a spring at the edge, dash at the top of the bounce. The **golden keys** lift you past falling gears.

In Stage 15, dodge dragon eggs to [Wings Above the Crown](bank/dragon.wav). Under the aurora in Act 2, take the middle kite with a jump from the fifth **blue crystal**. After flag 16, run over both strips, hold right through six crystals and jump once more to reach Dragon Crown.

In Stage 16, [a single strawberry towers over Pip](docs/picnic.png). Leap from sandwiches to watermelon slices and jam lids, dodging falling acorns as [A Crumb for Two](bank/picnic.wav) plays. In Act 1, jump from the second **bumblebee** after flag 8 for the middle kite. In Act 2, climb the spring-loaded jars by firefly light. Jump onto the melon after flag 15 and hold right through the boost, spring and eight bees to reach the final bell.

## Controls

Open **Settings → Controls** on the title screen or map, or choose **Controls** while paused. Choose **Keyboard** or **Controller**, pick a slot, then press a key, press a button or tilt either stick. Each action accepts up to three keys and two controller inputs. Changes take effect immediately and save in this browser when storage is available.

- Selecting a filled slot swaps any conflicting assignment. Keep at least one input for each direction, jump, dash and pause. Restart and mute are optional.
- Use **Delete** or controller **X** on a slot to clear it. During capture, **Esc** cancels. To assign controller **B**, tap it. Hold **B** to cancel instead.
- **Restore defaults** resets the selected device after confirmation. Resetting game progress leaves both control profiles intact.
- If Pip moves when you release the stick, raise **Stick dead zone** on the Controller tab. The default is 18%.
- **Vibration** starts at 50% on compatible controllers. Set it to zero to turn it off. Feel a light pulse for a kite or dash, and stronger feedback for hard landings, nearby meteor impacts and the finish bell. Ordinary coins stay quiet on the controller.

Menu shortcuts stay fixed so you can always get back to Controls. Use the **D-pad or left stick** to move focus, **A** to select, and **B** to go back. While paused, **B** returns to the world map and **Start** resumes. On the map, left and right choose islands while Play is focused. Up and down reach the other rows. The **right stick** scrolls long panels. Disconnecting the active controller pauses a run.

### Default controls

| Action | Keyboard | Standard gamepad |
| --- | --- | --- |
| Skip opening movie | Esc, Space or Enter | A, B or Start |
| Pause or resume the ending | P | X |
| Skip ending, credits or extra scene | Esc, Space or Enter | A, B or Start |
| Choose a summary action | Arrow keys, then Enter or Space | D-pad or stick, then A |
| Change difficulty or scroll course records | Left / right or up / down, Esc to return | D-pad or stick, B to return |
| Choose a title screen option | Arrow keys, then Enter or Space | Left stick or D-pad, then A |
| Open Cheats at the title, in Settings or while paused | C (also on the map), Esc to close | View / Select, B to close |
| Choose a cheat and switch it on or off | Arrow keys, then Enter or Space | D-pad, then A |
| Choose Start or Continue | Enter or Space | A or Start |
| Choose an island and play | Left / right arrows, then Space or Enter | Left stick or D-pad, then A |
| Change map page | Page Up / Page Down | Left / right shoulder buttons |
| Open or close Cottage radio on the map | R, Esc to close | Click the left stick, B to close |
| Choose a station, call or action | Arrows, then Enter or Space | Left stick or D-pad, then A |
| Open the patch book on the map or results | B, Esc to close | Click the right stick, B to close |
| Switch patch categories | Page Up / Page Down | LB / RB |
| Choose and pin or unpin a patch | Arrows, then Enter or Space | Left stick or D-pad, then A |
| Open the wardrobe from the map or results | W | View / Select |
| Open Kites from the map or results | K | X |
| Switch wardrobe tabs | Page Up / Page Down | LB / RB |
| Jump to Kites while trying on gear | K | Switch tabs with LB / RB |
| Choose a clothing category, then preview an item | Left / right, then up / down | Left stick or D-pad |
| Cycle preview poses | X | X |
| Buy or equip the selected item | Enter or Space | A |
| Browse and equip or unequip a kite | Arrow keys, then Enter or Space | Left stick or D-pad, then A |
| Close the wardrobe | Esc or W, also K on Kites | B or View / Select, also X on Kites |
| Choose an act after clearing Act 1 | Up / down arrows, then Enter or Space | Left stick or D-pad up / down, then A |
| Close the act menu | Esc | B |
| Start an unlocked stage directly | 1–9, 0 for Stage 10, Shift+1 through Shift+6 for Stages 11–16 | Choose an island with the D-pad and press A |
| Cycle difficulty on the map | H | Y |
| Open Settings on the map | Esc or P | Start |
| Change Settings category | Page Up / Page Down | LB / RB away from a slider |
| Adjust a volume slider | Tab to focus, then left / right | Up / down to focus, left / right for 5%, LB / RB for 1% |
| Change control profiles in Controls | Page Up / Page Down | LB / RB |
| Cycle ghost racing options in Settings or while paused | G | Y |
| Switch replay weather in Settings or while paused | T | X |
| Move | A / D or left / right arrows | Left stick or D-pad |
| Jump | Space, W or up arrow | A |
| Double jump | Press jump again in midair | A again |
| Dash | Shift or X | X or right bumper |
| Pause or resume | Esc or P | Start |
| Mute | M | Left trigger |
| Restart current stage or act | R | Restart in pause menu |

Hold jump for height. A dash recharges on landing. On touchscreens the controls appear along the lower edge. Landscape gives the longest view ahead. When local storage is available, your browser remembers map progress, including **Unlock all**, along with difficulty, sound settings, captions, reduced motion and stage records.

## Browser build

Pushes to `main` build and publish the site through [GitHub Actions](.github/workflows/pages.yml). The deployed folder contains just the game and encoded audio. The source audio stays in `bank/`. Link to a course with `?stage=1` through `?stage=16`. Append `&act=1` or `&act=2` to highlight that act when the act menu opens.

To build the site locally, install Node.js 22 and FFmpeg with libmp3lame, then run the following commands.

```sh
npm ci
npm run pages
npm run test:pages -- --local
node tests/ending.js --local
```

Serve `output/pages/` over HTTP. The smoke test needs Chrome and also accepts a deployed URL in place of `--local`. It watches the opening movie through to the title screen, opens the map and checks all 16 stages, both music layers, controls, rendering and scoring.

The ending test runs a final clear and a later kite hunt on an isolated save. It checks the film, voices, credits, rewards, records, replay and reset. Omit `--local` to test the single-file build.

## Offline build and development

Install Node.js 22 and FFmpeg with libmp3lame. Run `npm ci` and `npm run build` to create **output/Kitewake.html**. The build also creates `Kitewake-Stage-2.html` through `Kitewake-Stage-16.html`. Each file selects its island if unlocked, otherwise the furthest available island. FFmpeg compresses only the music to MP3 in the offline game. Effects and voices keep their original PCM samples.

Run `python tools/package.py` after building to create **output/Kitewake-Stages-1-16.zip** with the game, play guide, stage plan, soundtrack and listening reels. The archive needs only one HTML file for all 16 islands and their acts.

The supplied audio bank is ready to use. Regenerating music or effects needs Python and NumPy. Run `python tools/island_scores.py` to regenerate just the six latest scores.

Pip and Gale have 1,524 prerecorded lines generated locally with Kokoro. The packaging script also creates a [four-exchange preview](output/Kitewake-Kokoro.wav) that starts with Gale’s morning greeting. Listen for the pause before he admits losing a bet and the rise in Pip’s voice when he hears it. Run `node tools/voice-library.js` and open [Kitewake Radio](output/Kitewake-Radio.html) to listen to any line or exchange. See the [local voice tools](docs/audio.md#regenerating-the-voice) to direct or replace a take.

The test and capture commands below also use Chrome. Run only the captures you need.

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
npm.cmd run capture:haunt
node tests/loop.js --haunt
npm.cmd run capture:orbit
node tests/loop.js --orbit
node tests/capture.js ridge --ridge --listen
node tests/loop.js --ridge
node tests/capture.js lantern --lantern --listen
node tests/loop.js --lantern
node tests/capture.js reef --reef --listen
node tests/loop.js --reef
node tests/capture.js clock --clock --listen
node tests/loop.js --clock
node tests/capture.js dragon --dragon --listen
node tests/loop.js --dragon
node tests/capture.js picnic --picnic --listen
node tests/loop.js --picnic
python tools/package.py
```

Skip `npm.cmd run audio` when using the supplied bank. On other shells use `npm`. The capture test sends normal button inputs through the game loop. `--listen` adds time for the opening radio call. Choose a different file stem to retain earlier recordings. Use `--direct` for a clean run, `--twice` to miss the Bay’s cave jump twice or `--foley` to mute the score and voice. Stages 9–16 default to Act 1. For the second act, use e.g. `npm.cmd run capture:picnic -- --act2`.

## Source map

| File | Responsibility |
| --- | --- |
| [game/stage.js](game/stage.js), [game/hollow-stage.js](game/hollow-stage.js), [game/neon-stage.js](game/neon-stage.js), [game/frost-stage.js](game/frost-stage.js), [game/cinder-stage.js](game/cinder-stage.js), [game/desert-stage.js](game/desert-stage.js), [game/jungle-stage.js](game/jungle-stage.js), [game/cake-stage.js](game/cake-stage.js), [game/haunt-stage.js](game/haunt-stage.js), [game/orbit-stage.js](game/orbit-stage.js), [game/run.js](game/run.js) | Scoring, routes, portals, collisions, pickups, 120 Hz physics |
| [game/course-data.js](game/course-data.js), [game/ridge-stage.js](game/ridge-stage.js), [game/lantern-stage.js](game/lantern-stage.js), [game/reef-stage.js](game/reef-stage.js), [game/clock-stage.js](game/clock-stage.js), [game/dragon-stage.js](game/dragon-stage.js), [game/picnic-stage.js](game/picnic-stage.js) | Routes, lifts, gold coin arcs and gameplay tips for Stages 11–16 |
| [game/acts.js](game/acts.js), [game/split-course.js](game/split-course.js), [game/night-acts.js](game/night-acts.js), [game/voyage-acts.js](game/voyage-acts.js), [game/picnic-two-stage.js](game/picnic-two-stage.js) | Act boundaries, extra kites and the second Little-Big Picnic course |
| [game/nearby.js](game/nearby.js) | Finds nearby platforms and pickups for collision checks |
| [game/main.js](game/main.js), [game/view.js](game/view.js), [game/follow-camera.js](game/follow-camera.js) | Input, HUD, game states, follow camera and rendering |
| [game/title-menu.js](game/title-menu.js), [game/graphics.js](game/graphics.js), [game/results.js](game/results.js) | Title navigation, display options and score animations |
| [game/guidance.js](game/guidance.js), [game/rumble.js](game/rumble.js) | Bellwind lessons, Gale’s retry tips and controller vibration |
| [game/scarf-glint.js](game/scarf-glint.js), [game/movement-fx.js](game/movement-fx.js) | Dash availability, surface particles, wind trails and lift rings |
| [game/bindings.js](game/bindings.js), [game/controls.js](game/controls.js), [game/gamepad.js](game/gamepad.js), [game/menu-nav.js](game/menu-nav.js) | Saved bindings, Controls dialog, controller polling and menu focus |
| [game/ghost.js](game/ghost.js), [game/ghost-view.js](game/ghost-view.js) | Local recordings, split times, translucent Pip and jump trails |
| [game/intro.js](game/intro.js), [game/intro-music.js](game/intro-music.js), [game/title-music.js](game/title-music.js) | Opening movie, its score and the title screen theme |
| [game/ending.js](game/ending.js), [game/ending-scene.js](game/ending-scene.js), [game/ending-music.js](game/ending-music.js) | Homecoming, credits, bonus scene and synchronized soundtrack |
| [game/voyage-log.js](game/voyage-log.js), [game/completion.js](game/completion.js) | Playtime, completion summary and course records |
| [game/difficulty.js](game/difficulty.js) | Speed and record storage for each difficulty, including support for older saves |
| [game/progress.js](game/progress.js) | Stage unlocks from saved records and unranked clears, plus progress reset |
| [game/cheats.js](game/cheats.js), [game/cheat-menu.js](game/cheat-menu.js), [game/cheat-art.js](game/cheat-art.js) | Cheats menu, Chaos Mode and rainbow lighting |
| [game/collection.js](game/collection.js), [game/kite-gallery.js](game/kite-gallery.js) | Kite identities, saved discoveries and equipment selection |
| [game/patches.js](game/patches.js), [game/patch-run.js](game/patch-run.js), [game/patch-progress.js](game/patch-progress.js) | Patch catalogue, course challenges, cumulative goals and saved pins |
| [game/patch-book.js](game/patch-book.js), [game/patch-art.js](game/patch-art.js), [game/backpack.js](game/backpack.js) | Patch book, stitched designs and wearable backpack |
| [game/wardrobe.js](game/wardrobe.js), [game/wardrobe-menu.js](game/wardrobe-menu.js), [game/wardrobe-art.js](game/wardrobe-art.js) | Wallet, wardrobe catalogue, purchases, controls and item illustrations |
| [game/wardrobe-preview.js](game/wardrobe-preview.js), [game/hero-clothes.js](game/hero-clothes.js), [game/dash-trail.js](game/dash-trail.js) | Animated fitting room, wearable models and dash trails |
| [game/kite-art.js](game/kite-art.js), [game/flight.js](game/flight.js), [game/kite-festival.js](game/kite-festival.js) | All 72 illustrated sails, Pip's tethered kite, island displays and the festival |
| [game/map-storm.js](game/map-storm.js) | Moving cloud banks, lightning and the clearings around unlocked islands |
| [game/world-map.js](game/world-map.js), [game/map-sea.js](game/map-sea.js), [game/map-wilds.js](game/map-wilds.js), [game/map-skyline.js](game/map-skyline.js) | World map layout, island models, ocean and route. Add each new course's miniature to `islands` in stage order. The map spaces the stops and generates the path and buttons from the course count. |
| [game/hazards.js](game/hazards.js), [game/projectile.js](game/projectile.js) | Falling hazards, timing, collisions, warning markers and rendering |
| [game/hero.js](game/hero.js), [game/props.js](game/props.js) | Character rig, poses and interactive scenery |
| [game/idle.js](game/idle.js), [game/hero-idle.js](game/hero-idle.js) | Rest conditions, idle poses and local reactions |
| [game/radio.js](game/radio.js), [game/cottage-radio.js](game/cottage-radio.js), [tools/secret_dialogue.py](tools/secret_dialogue.py) | Story discoveries, radio archive, ferry signal and secret voice bank |
| [game/weather.js](game/weather.js) | Per-run forecasts, rain, fog, reflections and other island effects |
| [game/islands.js](game/islands.js), [game/scenery.js](game/scenery.js), [game/grotto.js](game/grotto.js) | Terrain, water, sky, vistas, crystals and effects |
| [game/fungi.js](game/fungi.js), [game/hollow.js](game/hollow.js), [game/lifts.js](game/lifts.js) | Living mycelium, mushroom platforms, underground forest and lift spores |
| [game/neon.js](game/neon.js), [game/circuit.js](game/circuit.js) | City skyline, aerial traffic, trains, speed strips, launch pads and gates |
| [game/alps.js](game/alps.js), [game/ice.js](game/ice.js) | Mountain scenery, weather, glacier caves, ice shelves, springs and snowflake lifts |
| [game/volcano.js](game/volcano.js), [game/basalt.js](game/basalt.js) | Lava, volcanoes, lava tubes, crumbling shelves and thermal lifts |
| [game/desert.js](game/desert.js), [game/ruins.js](game/ruins.js), [game/map-desert.js](game/map-desert.js) | Pyramids, sandstorms, desert island, platforms and whirlwind lifts |
| [game/jungle.js](game/jungle.js), [game/map-jungle.js](game/map-jungle.js), [game/lifts.js](game/lifts.js) | Canopy Falls, the jungle island and water jets |
| [game/cake.js](game/cake.js), [game/party.js](game/party.js), [game/map-cake.js](game/map-cake.js) | Birthday cakes, candles, jelly springs, rainbow strips, balloons and the cake island |
| [game/haunt.js](game/haunt.js), [game/orbit.js](game/orbit.js), [game/map-night.js](game/map-night.js) | Moonlit Manor and Starbound Station scenery and islands |
| [game/night-lifts.js](game/night-lifts.js) | Airborne lifts for Stages 9–16 |
| [game/picnic.js](game/picnic.js) | Giant picnic platforms, garden scenery, butterfly, marching ants and map island |
| [game/ridge.js](game/ridge.js), [game/lantern.js](game/lantern.js), [game/reef.js](game/reef.js), [game/clock.js](game/clock.js), [game/dragon.js](game/dragon.js) | Windmills, canal market, coral arches, clock tower and dragon scenery |
| [game/voyage.js](game/voyage.js), [game/voyage-models.js](game/voyage-models.js), [game/map-voyage.js](game/map-voyage.js) | Shared scenery, models and map islands for Stages 11–16 |
| [tools/island_scores.py](tools/island_scores.py), [tools/island_instruments.py](tools/island_instruments.py), [tools/voyage_dialogue.py](tools/voyage_dialogue.py) | Six two-layer scores and the new radio script |
| [tools/foley.py](tools/foley.py), [tools/score.py](tools/score.py), [tools/hollow_score.py](tools/hollow_score.py), [tools/neon_score.py](tools/neon_score.py), [tools/frost_score.py](tools/frost_score.py), [tools/cinder_score.py](tools/cinder_score.py), [tools/desert_score.py](tools/desert_score.py), [tools/jungle_score.py](tools/jungle_score.py), [tools/cake_score.py](tools/cake_score.py), [tools/haunt_score.py](tools/haunt_score.py), [tools/orbit_score.py](tools/orbit_score.py) | Deterministic synthesis and offline rendering |
| [tools/dispatch.py](tools/dispatch.py), [tools/prosody.py](tools/prosody.py), [tools/voice_bank.py](tools/voice_bank.py), [tools/voice-library.js](tools/voice-library.js), [game/dispatch.js](game/dispatch.js) | Kokoro rendering, word stress and intonation, bank assembly, dialogue review, reactions and timing |
| [game/sound.js](game/sound.js) | Web Audio voices, filters, spatial mix and two synchronized music layers per stage |
| [tools/build.js](tools/build.js) | Self-contained HTML build with bundled dependency notices |

## Scope

Clear times depend on how you play. See the [continuous campaign results](docs/campaign-testing.md) and [physical controller test route](docs/controller-qa.md). Automated gamepad tests use simulated input. Some browsers may require a click or key press to enable sound before using a controller.
