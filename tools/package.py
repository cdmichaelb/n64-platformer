"""Bundle all sixteen islands and local listening reels after npm run build."""
import json
import wave
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
out = ROOT / 'output'
name = out / 'Kitewake-Stages-1-16.zip'
# Assemble the listening reel directly from the shipped takes. Packaging
# doesn't require a speech model or any of the synthesis dependencies.
banks = {
    key: (json.loads((ROOT / f'bank/{key}.json').read_text()), (ROOT / f'bank/{key}.pcm').read_bytes())
    for key in ('dispatch', 'voyage')
}
bank_for_cue = {cue: bank for bank in banks.values() for cue in bank[0]['clips']}


def reel(filename, selections, turns=1):
    rate = banks['dispatch'][0]['rate']
    parts = []

    def audio(clip):
        start = clip['offset'] * 2
        return pcm[start:start+clip['frames']*2]

    def gap(seconds):
        return bytes(round(rate*seconds)*2)

    # Use the nominal mixer timings for the featured takes (no random jitter).
    beats = {('bay', 1): (.34, .31), ('mushroom', 1): (.25, .52),
             ('chain', 1): (.205, .455), ('tide', 0): (.34, .26), ('finishBay', 1): (.28, .31),
             ('neon', 1): (.33, .31), ('neonCrash', 0): (.39, .50),
             ('neonPair', 0): (.27, .31), ('neonTriple', 1): (.25, .46),
             ('frost', 0): (.28, .42), ('frostIce', 1): (.25, .46),
             ('frostFall', 0): (.40, .39), ('frostPair', 1): (.28, .48),
             ('cinder', 1): (.33, .46), ('cinderBreak', 0): (.30, .51),
             ('cinderFall', 0): (.39, .39), ('cinderWin', 0): (.33, .48),
             ('hauntTimber', 0): (.28, .39), ('hauntPumpkin', 1): (.33, .39),
             ('hauntFive', 1): (.33, .39), ('orbit', 1): (.28, .39),
             ('orbitSaucer', 0): (.33, .31), ('orbitSix', 1): (.33, .31),
             ('orbitPerfect', 1): (.33, .31),
             ('desertStorm', 0): (.265, .375), ('cakeCocoa', 0): (.315, .295),
             ('picnic', 1): (.315, .295)}
    for cue, index in selections:
        meta, pcm = bank_for_cue[cue]
        assert meta['rate'] == rate
        first, second = beats.get((cue, index), (.34, .31))
        clip = meta['clips'][cue][index]
        part = audio(clip)
        if turns >= 2:
            reply = clip['replies'][0]
            part += gap(first) + audio(reply)
        if turns == 3:
            part += gap(second) + audio(reply['comebacks'][0])
        parts.append(part)
    with wave.open(str(out/filename), 'wb') as f:
        f.setparams((1, 2, rate, 0, 'NONE', 'NONE'))
        f.writeframes(gap(.72 if turns > 1 else .36).join(parts) + gap(.36))


reel('voice-reel.wav', [('bay', 0), ('dash', 2), ('sea', 0), ('tide', 0),
                        ('branch', 0), ('mushroom', 2), ('chain', 0), ('clean', 0)])
reel('pip-reel.wav', [('bay', 1), ('mushroom', 1), ('tide', 0), ('finishBay', 1)], turns=2)
reel('banter.wav', [('bay', 2), ('bloom', 1), ('cinderWin', 0), ('ridgeWin', 0),
                    ('dragonPerfect', 1), ('picnicKite', 0)], turns=3)
reel('Kitewake-VibeVoice.wav', [('chain', 1), ('desertStorm', 0),
                              ('cakeCocoa', 0), ('picnic', 1)], turns=3)

reel('neon-banter.wav', [('neon', 1), ('neonCrash', 0), ('neonPair', 0),
                         ('neonTriple', 1)], turns=3)

reel('frost-banter.wav', [('frost', 0), ('frostIce', 1), ('frostFall', 0),
                          ('frostPair', 1)], turns=3)

reel('cinder-banter.wav', [('cinder', 1), ('cinderBreak', 0), ('cinderFall', 0),
                           ('cinderWin', 0)], turns=3)

reel('desert-banter.wav', [('desert', 0), ('desertStorm', 1), ('desertPair', 0),
                           ('desertFall', 1)], turns=3)

reel('jungle-banter.wav', [('jungle', 0), ('jungleTemple', 0), ('junglePair', 0),
                           ('jungleQuad', 0)], turns=3)

reel('cake-banter.wav', [('cake', 2), ('cakeCocoa', 0), ('cakeTriple', 0),
                         ('cakeWin', 1)], turns=3)

reel('haunt-banter.wav', [('haunt', 1), ('hauntTimber', 0), ('hauntPumpkin', 1),
                          ('hauntFive', 1)], turns=3)

reel('orbit-banter.wav', [('orbit', 1), ('orbitSaucer', 0), ('orbitSix', 1),
                          ('orbitPerfect', 1)], turns=3)

islands = [
    ('ridge', 'sails', 'Windmill Ridge', 'Turn the Sails',
     [('', 0), ('Impact', 1), ('Long', 0), ('Perfect', 1)]),
    ('lantern', 'festival', 'Lantern Market', 'Paper Lantern Parade',
     [('', 0), ('Lift', 1), ('Fall', 0), ('Perfect', 1)]),
    ('reef', 'current', 'Coral Cathedral', 'The Pearl Choir',
     [('', 1), ('Lift', 1), ('Zone', 1), ('Win', 0)]),
    ('clock', 'chime', 'Clockwork Spire', 'A Minute to Midnight',
     [('', 0), ('Impact', 1), ('Kite', 0), ('Win', 1)]),
    ('dragon', 'crown', 'Dragon Crown', 'Wings Above the Crown',
     [('', 1), ('Impact', 0), ('Long', 0), ('Perfect', 1)]),
    ('picnic', 'scurry', 'Little-Big Picnic', 'A Crumb for Two',
     [('', 0), ('Impact', 0), ('Long', 0), ('Perfect', 1)]),
]

files = {
    'bank/victory.wav': 'Audio/Island completion jingles.wav',
    'bank/orbit.wav': 'Audio/Beyond the Rings.wav',
    'bank/nova.wav': 'Audio/Starbound Station - additional layer.wav',
    'output/orbit-banter.wav': 'Audio/Starbound Station radio.wav',
    'bank/haunt.wav': 'Audio/Midnight Mischief.wav',
    'bank/wisp.wav': 'Audio/Moonlit Manor - additional layer.wav',
    'output/haunt-banter.wav': 'Audio/Moonlit Manor radio.wav',
    'bank/cake.wav': 'Audio/Make a Wish.wav',
    'bank/sprinkles.wav': 'Audio/Confetti Cake - additional layer.wav',
    'output/cake-banter.wav': 'Audio/Confetti Cake radio.wav',
    'bank/jungle.wav': 'Audio/Roots of the River.wav',
    'bank/cascade.wav': 'Audio/Canopy Falls - additional layer.wav',
    'output/jungle-banter.wav': 'Audio/Canopy Falls radio.wav',
    'bank/desert.wav': 'Audio/Race the Mirage.wav',
    'bank/sirocco.wav': 'Audio/Sunscar Sands - additional layer.wav',
    'output/desert-effects.wav': 'Audio/Sand, scarabs and wind.wav',
    'output/desert-banter.wav': 'Audio/Sunscar Sands radio.wav',
    'bank/cinder.wav': 'Audio/Fire on the Rim.wav',
    'bank/eruption.wav': 'Audio/Cinderfall Caldera - additional layer.wav',
    'output/cinder-effects.wav': 'Audio/Basalt, crumbling crust and lava.wav',
    'output/cinder-banter.wav': 'Audio/Cinderfall Caldera radio.wav',
    'output/Kitewake.html': 'Kitewake.html',
    'docs/plan.md': 'Stage plan.md',
    'bank/score.wav': 'Audio/Salt on the Wind.wav',
    'bank/lift.wav': 'Audio/Bellwind Bay - additional layer.wav',
    'bank/hollow.wav': 'Audio/Lanterns Underfoot.wav',
    'bank/bloom.wav': 'Audio/Sporelight Hollow - additional layer.wav',
    'bank/frost.wav': 'Audio/Ribbons of Snow.wav',
    'bank/flurry.wav': 'Audio/Frostbell Pass - additional layer.wav',
    'output/frost-effects.wav': 'Audio/Snow, ice and alpine wind.wav',
    'output/frost-banter.wav': 'Audio/Frostbell Pass radio.wav',
    'bank/neon.wav': 'Audio/Afterburner Alley.wav',
    'bank/turbo.wav': 'Audio/Neon Overdrive - additional layer.wav',
    'output/neon-effects.wav': 'Audio/Alloy, glass and magnetic lifts.wav',
    'output/neon-banter.wav': 'Audio/Neon Overdrive radio.wav',
    'output/hollow-effects.wav': 'Audio/Moss, caps and lift spores.wav',
    'output/moves.wav': 'Audio/Movement and rewards.wav',
    'output/surfaces.wav': 'Audio/Grass, timber and stone.wav',
    'output/coast.wav': 'Audio/Coast and cave.wav',
    'output/voice-reel.wav': 'Audio/Gale on the radio.wav',
    'output/pip-reel.wav': 'Audio/Pip and Gale.wav',
    'output/banter.wav': 'Audio/The last word.wav',
    'output/Kitewake-VibeVoice.wav': 'Audio/VibeVoice preview.wav',
}
for key, layer, stage, track, lines in islands:
    reel(f'{key}-banter.wav', [(key+suffix, index) for suffix, index in lines], turns=3)
    files[f'bank/{key}.wav'] = f'Audio/{track}.wav'
    files[f'bank/{layer}.wav'] = f'Audio/{stage} - additional layer.wav'
    files[f'output/{key}-banter.wav'] = f'Audio/{stage} radio.wav'

with ZipFile(name, 'w', ZIP_DEFLATED, compresslevel=5) as z:
    for source, target in files.items():
        z.write(ROOT / source, target)
    z.writestr('Play guide.txt', """KITEWAKE    /    PLAY GUIDE

Extract this folder and open Kitewake.html in Chrome. No installation or
internet connection is needed. The 30-second opening plays automatically
on the first launch unless Reduced motion is on. Click or tap Skip intro,
press Esc, Space or Enter, or use A or Start on a controller to skip it.
With local storage available, later launches go to the title screen even
if you skipped the movie or reset your progress.

Choose Start to open the map. Once you start a course, Continue takes you
to the beginning of the displayed stage or act. Ring the bell to advance
Continue to the next course. Choose World map to visit a different island.
Use the arrow keys or D-pad, then press Enter, Space or gamepad A.
Extras holds Replay Intro, Wardrobe, Patch book and any unlocked extras.
Credits plays the credits and returns here. Quit saves and stops the game.
If the tab stays open, close it or choose Return to title.

Open Settings from the title, map or pause menu. Choose Audio for the
mix, Accessibility for captions, reduced motion and Gale’s tips, Graphics
for resolution, shadows and fullscreen, or Gameplay for ghost racing
and replay weather. Controls lets you rebind keys and controller inputs.
Choose Done to return to the previous screen. If you paused a run,
choose Resume to keep playing.

Start at Stage 1, Bellwind Bay. Follow the zigzag route through Stages
1–6, 7–12 and 13–16. Each page has its own layout.
Pick an unlocked stage range under the logo or use Page Up and Page Down
or the controller shoulder buttons. Following the dotted path from island
to island also changes pages. Storm clouds cover unexplored water.
Clear each stage to unlock the next island and reveal its nameplate.
Check each island’s bell and kite totals. Gold numbers on teal mean
you’ve rung every bell and found every kite on that island.
When the clouds lift, the new island's music starts and Pip hops along
the dotted path to it. After Stages 6 and 12 the entire page clears
before Pip moves on. Finish Picnic Act 2 to clear the final page.
Lightning occasionally arcs between clouds or strikes the surface below.
Reduced motion moves Pip instantly, stops cloud drift and turns off lightning.

Click or tap any unlocked island to play, or use the arrow keys and Space.
For unlocked stages, press 1 through 9 for the first nine stages or 0
for Starbound Station. Hold Shift and press 1 through 6 for stages 11
through 16. Direct links also require the island to be unlocked.

Stages 9 through 16 start in Act 1. Ring the first bell to unlock
Play Act 2 on the results screen. When you return to that island,
choose either act. Act 2 is highlighted until you finish it. Tap an
act or press up or down and confirm with Space, Enter or gamepad A.
Press Esc or gamepad B to go back.
Each act has its own time, score, coins, checkpoints and three kites.
Previous clears of Stages 9 through 15 count for both acts. The original
Picnic course and records carry over as Act 1.

Ring the last bell in Little-Big Picnic Act 2 on any difficulty to see
Pip's homecoming and the animated credits. Pause or resume with P or
gamepad X. Skip with Esc, Space, Enter, A, B or Start. Reduced motion
uses still shots. The film follows your Captions setting even on mute.

Collect all 72 kites for an extra scene after the credits. Complete the
collection later and the scene plays at the next bell. You can also
choose Replay Ending or Extended Ending in Extras on the title screen.

The summary shows playtime, kites, patches and records. Choose By course
to see all 24 times and scores. Use left and right to change difficulty
and up and down to scroll. Playtime counts retries. Older saves show a
minimum based on recorded times. Act results shows the last run's awards.

The final bell also unlocks all eight Cheats together. Select Cheats
unlocked on the summary, or press C or gamepad View / Select at the
title, in Settings or while paused.
Choose an effect to switch it on or off. Using any cheat makes the run
unranked until you restart with cheats off. You keep coins, kites and
island progress. Reloading turns every effect off.

On the map or results screen, open Pip's wardrobe with the shirt button,
W or gamepad View / Select. Switch tabs with Page Up / Page Down or the
shoulder buttons. Try on gear, then choose Buy & equip to spend coins
banked at the bell. Press Esc or gamepad B to close the wardrobe.

Open the Patch book on the map or results with B or a click of the
right stick. Use Page Up / Page Down or the shoulder buttons to switch
categories. Move with the arrows or D-pad and press Enter or gamepad A
to pin or unpin a patch. Pip's backpack holds three of the 49 patches.
The first five earn a patchwork scarf. Look in the wardrobe to wear it.

Choose the Kites tab or jump there from the map or results with K or
gamepad X. Use the arrows, left stick or D-pad to browse. Select a
collected kite with Enter, Space or gamepad A to fly it with Pip.
Select it again or choose Unequip to put it away.

Your browser saves each design on contact across all three difficulties.
After clearing a course, look for checkpoint clues in the collection.
Repeat catches have checkmarks and still earn full points. Every kite
flies above its home island. Catch all 72 to start the Kite Festival
on every map page and unlock the Prismatic Butterfly in the Kites tab.
Reduced motion keeps the decorations still.

Choose Normal, Hard (+20% speed) or Very Hard (+40% speed) at the top left
of the world map. Press H on the keyboard or Y on the controller to cycle
through them. The timer starts when you first move, jump or dash. Once
started, it counts stops and respawns and pauses with the game. Music and
radio voices keep their usual pace. All three difficulties share island unlocks and
keep separate best times and high scores for each stage.

After a clear, choose Play again to race a ghost of your fastest recorded
run for this course, act and difficulty. Both runners start with your first
move, jump or dash. The ghost wears the scarf from that run. Check each
flag and the bell to see how far ahead or behind you are. Only a faster
clear replaces the ghost. In Settings or while paused, press G or gamepad
Y to switch between Race, Splits only and Off. Reduced motion hides the
kite tail. If storage is full, new ghosts last for this session.

Replay weather starts after you clear a course or act. Choose Dynamic or
Original in Settings or while paused with T or gamepad X. Weather changes
the scenery and stays with you through checkpoint returns.

Leave Pip on the map or on safe ground and he checks his scarf, then
curls up for a nap. Move, jump or dash to wake him instantly.

Open Cottage radio on the map with R or a click of the left stick.
Select an unknown call for a clue. Try jumping above the coins on the
first wooden pier in Bellwind Bay. Play any interrupted calls here, or
mark them as read with voices off. After the first call, visit the same
island again and wait five seconds at the start to hear the rest.

To start over, open Extras on the title screen and choose Reset progress.
Confirm Reset all to erase patches, kites, coins, gear, the foghorn,
radio calls, playtime, unlocks, ghosts and records in all three modes.
This also locks the ending and cheats again. The game keeps your settings
and control bindings. Your browser saves progress when storage is available.

Run with A and D or the arrow keys. Hold Space to jump higher and press it
again in the air to double jump. Shift dashes. Springs launch automatically.
Reach each bell with as many gold coins and sky kites as you can find.
Each checkpoint saves your position for the current run.
Each gold coin earns 100 points and each kite earns 2,500. A faster finish
gives a bigger time bonus. Watch for falling coconuts, spore drops,
pulse bombs, snowballs, meteors, scarabs, cupcakes, pumpkins, flying
saucers, hay bales, teapots, urchins, gears, dragon eggs and acorns.
Run past the red target or wait for the impact. Hits and falls
send you back to the last checkpoint with all your pickups.
Collected coins on the stretch you retry come back as translucent blue
rings. Follow them to line up jumps. Only gold coins add points and count
toward the coin total.

Stage 1    Bellwind Bay          81 coins, 3 kites,  4 checkpoints
Stage 2    Sporelight Hollow    162 coins, 3 kites,  4 checkpoints
Stage 3    Neon Overdrive       200 coins, 3 kites,  7 checkpoints
Stage 4    Frostbell Pass       250 coins, 3 kites,  7 checkpoints
Stage 5    Cinderfall Caldera   320 coins, 3 kites,  7 checkpoints
Stage 6    Sunscar Sands        400 coins, 3 kites,  9 checkpoints
Stage 7    Canopy Falls         500 coins, 3 kites, 11 checkpoints
Stage 8    Confetti Cake        625 coins, 3 kites, 14 checkpoints
Stage 9    Moonlit Manor       Act 1   380 coins,  8 checkpoints
                               Act 2   400 coins,  9 checkpoints
Stage 10   Starbound Station   Act 1   506 coins, 11 checkpoints
                               Act 2   469 coins, 11 checkpoints
Stage 11   Windmill Ridge      Act 1   555 coins, 12 checkpoints
                               Act 2   545 coins, 12 checkpoints
Stage 12   Lantern Market      Act 1   590 coins, 13 checkpoints
                               Act 2   585 coins, 13 checkpoints
Stage 13   Coral Cathedral     Act 1   636 coins, 14 checkpoints
                               Act 2   614 coins, 14 checkpoints
Stage 14   Clockwork Spire     Act 1   681 coins, 15 checkpoints
                               Act 2   669 coins, 15 checkpoints
Stage 15   Dragon Crown        Act 1   730 coins, 16 checkpoints
                               Act 2   720 coins, 16 checkpoints
Stage 16   Little-Big Picnic   Act 1   750 coins, 17 checkpoints
                               Act 2   675 coins, 15 checkpoints

In the Hollow, run over the gold-topped spring mushrooms and jump into
the floating purple spores to cross wider gaps. Each spore recharges your
dash and gives you another midair jump. The two-spore crossing works with
one full jump from the edge of the log. Keep running right as you bounce.

In Neon Overdrive, run straight across mint arrows for a speed boost.
Gold pads launch you upwards. Take a full jump near the edge and keep
moving right to ride the pink lift gates, even on the triple crossing.

In Frostbell Pass, snow grips and blue ice slides. Steer against your
movement to brake. Ride the gold springs, jump again for the high kites
and run through the floating snowflakes to gain height over the ravines.

In Cinderfall Caldera, dash across each cracked orange shelf and jump
from the edge. They drop after 0.45 seconds on Normal, 0.375 seconds on
Hard and about 0.32 seconds on Very Hard. After the second kite, dash
across the shelf, jump twice and dash in midair to clear the long gap.
Rest on dark basalt, ride steam vents and jump into turquoise updrafts.

In Sunscar Sands, follow the coins through five sandstorms. Ride the
turquoise whirlwinds across the ravines. At the three wide canyons,
jump twice and dash as you descend. Dodge the diving scarabs.

In Canopy Falls, dodge falling coconuts and jump into blue water jets.
Jump again after the second jet for the first kite. At the longest gaps,
double jump and dash on the way down. For the last four jets, run onto
the gold spring and keep holding right all the way across.

In Confetti Cake, run across the rainbow arrows without jumping. Gold
jellies bounce you upwards. Jump into the blue balloons to recharge
your air dash and jump again. Hold right over the last rainbow strip to
ride the five balloons through the confetti. Watch for falling cupcakes!

In Moonlit Manor, dodge pumpkins and jump into ghosts to climb
the rooftops. Jump at the top of the spring after flag 5 in Act 1.
In Act 2, jump from the fourth ghost after flag 6 for the middle kite.
Run onto the last spring and ride five ghosts toward the bell.

In Starbound Station, use cyan strips to boost over craters.
In Act 1, jump from the third star after flag 11 for the last kite.
In Act 2, cross the two strips after flag 10 to ride six stars in a row.
After the last flag, the final strip and a lone star carry you to the bell.

In Windmill Ridge, watch for hay bales on the wooden bridges.
In Act 1, double jump after the spring beyond flag 8 for the middle kite.
In Act 2, catch the last kite above a lone flower after flag 11.
Run onto the final spring and let six flowers carry you over the fields.

In Lantern Market, stay on the arrows to race along the canal.
In Act 1, double jump after two lanterns beyond flag 8 for the middle
kite. In Act 2, take the arrows after flag 11 for the last kite.
Keep running through the last pair of strips into five lanterns.

In Coral Cathedral, avoid urchins and jump from one school of jellyfish
to the next. Jump from the fourth jellyfish for the middle kite in Act 2.
Jump into the first of six jellyfish after the last flag.

In Clockwork Spire, watch for falling gears. Take three winding keys
and jump for the middle kite in Act 2. On the final climb, ride all four keys.

In Dragon Crown, dodge the dragon eggs and use the fifth crystal to
reach the middle kite in Act 2. Stay on both strips after the last flag to fly
through six crystals. Jump once more from the last crystal to reach
the crown.

In Little-Big Picnic, jump from sandwiches to watermelon slices and
jam lids. Dodge the falling acorns. Jump from the second bee after
flag 8 for the middle kite in Act 1. After flag 17, run over both
melon strips to ride seven bumblebees. In Act 2, climb the spring-loaded
jars. Jump onto the melon after flag 15, then hold right through the
boost, spring and eight bees to reach the bell.

Esc pauses the run. Choose Settings, then Audio to adjust the mix.
M toggles sound. R restarts the current act or stage.
Gale follows the run by radio. Listen for a comeback when Pip talks back.
Commentary sets the frequency of gameplay reactions. Choose Low, Normal
or High, or choose Off to keep just the stories and ending.
Voice adjusts both speakers. For subtitles alone, set Voice to zero
and keep Captions checked. Uncheck Captions to hide the subtitles.
Music controls each island's completion jingle. Effects controls the bell.
On a standard controller use the left stick, A to jump, X to dash and
Start to pause. Landscape works best with touch controls.

The Audio folder contains all 16 stage themes, the extra layers that build
with speed, 16 completion jingles and reels of game sounds and dialogue.
The jingles were made with Sound. We generated Pip and Gale's dialogue
locally with Microsoft VibeVoice using the game's earlier synthetic
Kokoro voices as references.
Everything needed to play is already inside the HTML file.
""")
with ZipFile(name) as z:
    assert z.testzip() is None
    for source, target in files.items():
        assert z.read(target) == (ROOT/source).read_bytes()
print(name, name.stat().st_size, 'bytes verified')
