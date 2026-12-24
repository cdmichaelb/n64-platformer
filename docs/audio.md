# Kitewake audio

## Island music and results

The map previews the selected island at a lower volume with a softer high end. Starting a run crossfades into the downbeat of the full arrangement. Act 2 starts at the halfway point of the loop. Pausing and resuming keeps the playhead in place.

The bell strike plays on **Effects**. The two stage layers fade out as the [island jingle](../bank/victory.wav) enters on **Music**. The ordinary finish call waits 1.92 seconds so the melody can come through. The theme fades back in at a quieter level behind the results. A quick retry or return to the map fades out any remaining jingle.

Sound generated the 16 instrumental takes. They were level-matched to about −17.3 LUFS each, faded at the edges and packed in map order as 3.8-second stereo clips at 32 kHz. Both builds use a single seekable MP3. The offline file includes it, and Pages downloads it with the audio banks. Both acts share their island's clip.

## Dialogue review

The listening pass covered all 1,524 recordings against their transcripts, including alternate replies, patch reactions, live commentary, cottage calls and both endings. The [edit list](../tools/voice_edits.py) applies 83 line revisions to the freshly assembled banks. It preserves sample offsets, clip lengths and subtitle text.

| Bank | Reviewed | Revised | Examples |
| --- | ---: | ---: | --- |
| Dispatch | 1,038 | 50 | Gale's “take a bow” and “short lead,” Pip's “Does she live here?” and the pause before “Sorry.” |
| Voyage | 396 | 15 | The vowel in “leading,” Dragon Crown's bow and the hushed Coral Cathedral exchange. |
| Secrets | 90 | 18 | “Archipelago,” stray sounds after short play calls and the last syllables in “Look up, Gale. Count them.” |

The pronunciation edits crossfade small pieces from the same speaker's other performances. The other edits adjust stress, use existing silence for comic timing and fade out extra consonants or vowels. Recheck the marked times if you change the delivery of a listed line or its source.

## Opening movie

[The First Gust](../game/intro-music.js) is a 30-second score in D major at 120 BPM. Web Audio builds the instruments locally and mixes them with the Bay's surf, gulls, footsteps and wind. The harp picks up the pace as Pip starts running at 10.5 seconds. The horns enter on takeoff at 14.5 seconds, and the melody resolves as the title appears at 25 seconds.

The opening uses the saved music, effects, ambience and master levels. When a browser requires a gesture, **Enable sound** joins the music at the current shot. Skipping fades the cue and cancels the remaining notes. Finishing or skipping the movie leads to the title theme.

## Title screen

[Sails at Sunrise](../game/title-music.js) is a 40-second loop in D major. Its 6/8 rhythm moves at 96 dotted-quarter beats per minute. A flute carries the melody over harp, bells, bowed strings and percussion. The horn takes over for the bridge. The game mixes the opening's synthesized instruments into a stereo buffer, wrapping note tails to the beginning so the loop plays seamlessly.

The **Music** slider controls the title theme. **Replay Intro** switches to the movie score from the beginning. **Start** opens the world map and brings in the selected island's music and ambience.

## Homecoming

[Two Blasts for Home](../game/ending-music.js) carries Pip from the storm to the jetty and through the credits. The 120 BPM score opens in B minor and resolves in D major. The harp, bowed strings, flute, horn, bells and drums use the same samples as the opening and title. Each pair of islands gets two bars. The last eight bars accompany the extra scene for all 72 kites.

The ferry answers twice, then sounds a third time, a callback to the optional Bellwind Bay radio story. The horn and landing use **Effects**, surf and seabirds use **Ambience**, and the conversation uses **Voice**. The level of each recorded syllable drives Pip’s mouth or the receiver’s needle. Pausing or hiding the tab stops all four channels together. Resuming starts each sound at the same point in the scene, including a line already in progress.

## Pip and Gale

[Pip and Gale, six exchanges](../output/banter.wav) · [Previous takes](../output/banter-before.wav) · [Early Bay run](../output/bay-natural.mp4) · [Early Hollow run](../output/hollow-natural.mp4) · [Pip caption](../output/pip-caption.png) · [Gale’s comeback](../output/comeback-caption.png) · [Pause mixer](../output/pause.png)

The 16 stages contain 470 calls from Gale in 219 groups, 476 replies from Pip and 488 possible comebacks from Gale. The six secret conversations add 18 lines, the three patch reactions add six more and the cheats add 55 calls from Gale. The homecoming adds seven lines and the extended ending adds four. All three mono PCM banks use 24 kHz audio. Each index includes the text, sample offsets and lengths for its own bank.

| Stages | Audio | Index | Clips |
| --- | --- | --- | ---: |
| 1–10 | [Dispatch](../bank/dispatch.pcm) | [dispatch.json](../bank/dispatch.json) | 1,038 |
| 11–16 | [Voyage](../bank/voyage.pcm) | [voyage.json](../bank/voyage.json) | 396 |
| 1, 4 and 8 plus patch reactions, cheats and both endings | [Cottage radio, patches, commentary and homecoming](../bank/secrets.pcm) | [secrets.json](../bank/secrets.json) | 90 |

The [secret conversations](../tools/secret_dialogue.py) use a fixed order for each story. The mixer finishes the current line, then leaves the channel to Gale, Pip and Gale in turn. A fall, hit or finish can interrupt the exchange. The [map radio](../game/cottage-radio.js) highlights each line in the transcript as it plays. The brass foghorn and the ferry’s lower answer use the Effects slider.

Three first-time patch discoveries play a short exchange between Gale and Pip. A newly discovered cottage call takes priority. Players can read the two lines again by selecting the earned patch in the book, including when Voice is off.

A 72/28 blend of the bm_george and bm_daniel styles gave Gale a dry tone with clear consonants. I listened to the individual lines and revised the log and mushroom jokes for pacing. The second half of the echo joke gets quieter.

Pip has a younger American voice and a quicker pace. I auditioned eight presets and several blends, then chose 58% am_fenrir and 42% bm_fable. A 6.5% pitch and speed lift gives his voice a lighter sound. The first renders rushed through the punchlines. Rendering short sentences separately left a clearer beat before the punchline.

The index pairs each call from Gale with its possible replies. The opening lines in the Bay and Hollow each have two possible replies. With **Normal** commentary, Pip usually answers on the first run. After that, he leaves at least 11.5 seconds between replies and skips intervening calls. Pip waits for the source to end. His reaction to a lost bet comes quickly, while a retort about resting takes longer. A new fall, a finish, a high-priority reaction or an interruption can cancel a pending comeback.

Each of Pip's replies has its own set of closing lines. When Pip speaks, Gale has a 38% chance to respond if enough time has passed. Gale tries to answer by Pip's third turn. Each comeback ends the exchange. Gale then leaves Pip the last word on the next exchange and waits at least 24 seconds between comebacks. Retrying a stage preserves that spacing. The gap between voices varies from about 0.18 to 0.56 seconds, depending on the exchange and mixer timing. Both gaps use the same interruption checks.

[Dispatch](../game/dispatch.js) listens to gameplay events and watches for sustained idling and backtracking. It holds one pending remark. A more important event can replace it. Unused comments expire before they can queue up. A new shuffle of each group avoids repeating the last selection. Quick retries skip the greeting. In the Bay and Hollow, after two falls in the same stretch, reaching the next flag can earn an encouraging callback. Gale initiates at most three exchanges about falling in one run.

**Low** lengthens the gaps between calls and leaves at least 26 seconds between Pip's replies. **High** shortens that minimum to six seconds and gives Pip more chances to answer. **Off** skips routine chatter, patch reactions and Gale Mode. Story calls and the ending remain available.

[The mixer](../game/sound.js) reads and caches the selected buffer on demand. Speech stays centred and bypasses environmental reflections. At the default Voice level of 82%, a line lowers the game mix by about 3.35 dB. The game starts this gain change 55 ms before speech. The master limiter still covers the whole mix. Silent captions use the same clip durations without lowering the mix. Mute and zero Voice or Master preserve the caption choice. Pause, retry, stage changes and hiding the tab cancel gameplay dialogue.

I listened to both complete Chrome recordings. In the Bay, listen to the pause before “Dreadful parking” at about 13 seconds. In the Hollow, Pip questions the safety of the lights around 3.5 seconds. After the double lift, listen for the three-line exchange about tea around 36–43 seconds. The Bay MP4 measured −15.5 LUFS integrated with a true peak of −1.6 dBTP. The Hollow measured −15.7 LUFS and −2.0 dBTP. The recordings use the game canvas and post-limiter sound. The caption and menu screenshots show the HTML overlays.

## Directing the performances

The [offline renderer](../tools/prosody.py) reads a local copy of the Kokoro model and separates the duration, pitch and waveform calculations in memory. This lets it change the duration of a stressed vowel and shape the pitch of the last voiced syllable before generating the audio. Only the final PCM goes into the game. The model on disk is unchanged.

The two banks contain 1,434 clips. The scripts give 384 lines individual settings in their `DIRECTION` tables. `rate` controls tempo, `focus` selects a word counting from either end, `beat` adds milliseconds at punctuation, `rise` sets the question's pitch target in Hz before resampling and `aside` lowers the second phrase. Zero leaves each optional effect off. The remaining takes use a restrained default for each character.

The [Bay and Hollow script](../tools/dispatch.py) loads the remaining dialogue from [Neon Overdrive](../tools/neon_dialogue.py), [Frostbell Pass](../tools/frost_dialogue.py), [Cinderfall Caldera](../tools/cinder_dialogue.py), [Sunscar Sands](../tools/desert_dialogue.py), [Canopy Falls](../tools/jungle_dialogue.py), [Confetti Cake](../tools/cake_dialogue.py), [Moonlit Manor](../tools/haunt_dialogue.py) and [Starbound Station](../tools/orbit_dialogue.py).

The [Voyage script](../tools/voyage_dialogue.py) gives each of the six later stages 20 exchanges of its own. Another 12 exchanges cover shared events such as reaching a checkpoint, hitting a speed strip and backtracking.

In [the comparison](../output/voice-comparison.wav) each exchange plays twice, original followed by revised. I compared the original and revised dialogue in sequence. Stretching punctuation in the first pass produced extra vowel sounds after a few words. The revised renderer finds quiet gaps near punctuation and separates short interjections. Listen for the softer admission after “You made the connection!” and for the change in pitch when Pip asks about the bet. A regression test checks both the quiet interval and Pip's rising pitch in the rendered audio.

## Regenerating the voice

Playback, HTML builds, packaging and tests use the supplied banks. For new dialogue, use Python 3.12 with FFmpeg on PATH. The local setup below uses uv. Obtain [kokoro-v1.0.int8.onnx](https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.int8.onnx) and [voices-v1.0.bin](https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin) from the kokoro-onnx release and place both directly under `.voice-tools`. This workspace already has the model, styles and environment. Generated lines stay local.

```powershell
# One-time environment setup
uv venv .voice-tools/venv --python 3.12
uv pip install --python .voice-tools/venv/Scripts/python.exe kokoro-onnx==0.6.1 onnx==1.23.2 onnxruntime==1.32.0

# Render the bank for stages 1–10
.\.voice-tools\venv\Scripts\python.exe tools/dispatch.py
# Render the bank for stages 11–16 after editing tools/voyage_dialogue.py
.\.voice-tools\venv\Scripts\python.exe tools/dispatch.py --voyage
# Render the secret conversations, patch reactions, commentary and ending
.\.voice-tools\venv\Scripts\python.exe tools/secret_dialogue.py

npm.cmd run build
npm.cmd test
npm.cmd run browser
python tools/package.py
```

The raw takes are cached under `.voice-tools/takes`. The cache key includes the spoken words, speaker, direction, rendering function and prosody code. Changing one line leaves the other performances cached. The pitch and timing controls expect the specific ONNX graph listed below. In each tuple put Gale's call first. Follow it with one or more tuples pairing a Pip line with its possible comebacks. Keep opening calls within 58 characters and replies and closing lines within 40. A separate pronunciation can go in `READINGS`. The game and ZIP ship only the rendered speech and captions. No speech service or network access is involved in synthesis or playback.

### Local file checksums

| Asset | SHA-256 |
| --- | --- |
| kokoro-v1.0.int8.onnx | `6E742170D309016E5891A994E1CE1559C702A2CCD0075E67EF7157974F6406CB` |
| voices-v1.0.bin | `BCA610B8308E8D99F32E6FE4197E7EC01679264EFED0CAC9140FE9C29F1FBF7D` |

## Music playback and builds

Each stage has a one-minute stereo theme and a synchronized second part that swells with speed and the approach to the bell. Both [offline](../tools/build.js) and [Pages](../tools/pages.js) builds use FFmpeg to encode the WAV masters as 192 kbps MP3 files. The encoder records delay and padding so the decoder can trim the loop to its original length. The offline HTML embeds the three speech banks and the effects bank as raw PCM. The ZIP also includes the original WAV scores and listening reels.

The mixer keeps the three most recently selected pairs of decoded music buffers. Revisiting an older stage decodes its tracks again. A delayed download or failed decode from an earlier selection cannot replace the active music.

For stages 11–16, the [score generator](../tools/island_scores.py) and [instrument models](../tools/island_instruments.py) use NumPy to render both parts. Run `python tools/island_scores.py` to regenerate all six scores or pass stage keys to render a selection, such as `python tools/island_scores.py ridge picnic`.

## Cheats

[Disco Mode](../game/disco.js) brings up the second part of each island's theme and adds a synthesized kick drum, handclaps and hi-hat. Each kick briefly lowers the original tracks. The beat joins the music at its current position, including on a mid-run switch in Chaos Mode. The Music slider controls the full arrangement.

Gale Mode gives Gale the radio for short play-by-play calls. He gets winded as the calls pile up. A fall or finish takes precedence over his complaints, and new story conversations can still take the channel. **Commentary**, **Voice** and **Captions** still apply.

## Second acts

Stages 9–16 enter Act 2 halfway through the island's 60-second theme. Both stems start together and loop through the full score. Each act builds the second layer over the stretch from 80% to 95% of its own course.

## Little-Big Picnic

[A Crumb for Two](../bank/picnic.wav) gives Pip a skipping wooden mallet tune over two big bass steps per bar. The flute joins after eight bars, then takes the lead halfway through the 128 BPM swing. The [speed layer](../bank/scurry.wav) fills the spaces between strides with plucked guitar, soft snare and triplets on the wooden bars.

Pip’s tiny footsteps crackle on toast, squish on melon and ring on tin lids. The slower thud of a falling acorn cuts through the garden breeze and crickets. A pair of detuned hums follows the nearest available bee. Act 1 ends on seven bees spanning two octaves. An eighth bee carries the phrase up to a high A in Act 2.

## Dragon Crown

[Wings Above the Crown](../bank/dragon.wav) opens with a horn fanfare in 12/8 at 128 dotted quarters per minute. Halfway through the 32 bars, glass bells and a wordless choir take over the tune. The [second part](../bank/crown.wav) adds galloping drums and guitar triplets. Listen for the horn and fiddle playing an octave apart on the last ascent.

Wingbeats and wind pass overhead. Each of the six crystals after the final checkpoint plays a higher note. The last one cues the jump to the crown. The [radio reel](../output/dragon-banter.wav) follows Pip from his first question about the dragon to the dragon’s happy purr at the finish.

## Clockwork Spire

[A Minute to Midnight](../bank/clock.wav) divides each bar of 5/4 into groups of three and two. At 120 BPM, 24 bars last one minute. A bell marks each quarter of the minute. The [second part](../bank/chime.wav) adds ticking gears, harpsichord runs and tubular bells.

The mechanical sounds continue between phrases. Steam escapes on either side of the tower, and a relay hum marks each checkpoint. Listen for the clockmaker’s next project on the [radio reel](../output/clock-banter.wav).

## Coral Cathedral

[The Pearl Choir](../bank/reef.wav) rocks between two beats per bar in 6/8 at 64 dotted quarters per minute. Three slightly detuned voices change vowel as they sustain each chord. The [second part](../bank/current.wav) threads glass notes, piano and small pitched bubbles through the 32 bars.

Bubbles and a slow current surround Pip. A longer echo follows each jump, and a bright trickling sound marks the checkpoints. The [radio reel](../output/reef-banter.wav) reveals what the choir has been waiting for.

## Lantern Market

[Paper Lantern Parade](../bank/lantern.wav) passes a five-note melody between a bamboo flute and a plucked zither. Paired drums carry the 32 bars of 4/4 at 128 BPM. The [second part](../bank/festival.wav) answers with quick zither ornaments and higher drum strokes.

Paper rustles above the crickets along the canal. Footsteps change from hard tiles to hollow cedar boards. The [radio reel](../output/lantern-banter.wav) includes a wish carried by a lantern and an unexpected boat race.

## Windmill Ridge

[Turn the Sails](../bank/ridge.wav) is a 32-bar two-step in 4/4 at 128 BPM. Accordion and fiddle trade the tune above offbeat guitar chords. The [second part](../bank/sails.wav) adds picked guitar and short fiddle answers as Pip runs through the tulips.

Listen for heavy cloth turning in the breeze and the change from grass to wooden planks. The [radio reel](../output/ridge-banter.wav) features a race against the wind and the hazards of the hay harvest.

## Starbound Station

[Beyond the Rings](../bank/orbit.wav) opens with a rising synth brass fanfare. The drums ease off about 27 seconds in, leaving the melody to the bells. The [second layer](../bank/nova.wav) weaves short pulse-wave arpeggios between the brass phrases. The [score generator](../tools/orbit_score.py) renders 36 bars of 4/4 at 144 BPM, including a four-bar turnaround.

A low reactor hum and passing shuttles surround Pip. Each act has 11 checkpoint beacons and a finish, each with its own signal. Listen for the change from fine lunar dust to metal underfoot and the clank of a falling saucer. The six stars after checkpoint 10 in Act 2 play F♯, A and D, then repeat the phrase an octave higher. The [radio reel](../output/orbit-banter.wav) samples four of the 39 new exchanges, including the naming of Pip’s constellation.

## Moonlit Manor

[Midnight Mischief](../bank/haunt.wav) is a 40-bar waltz in E minor at 120 BPM. A theremin glides between notes above plucked strings and the tick of a clock. At 36 seconds the pipe organ takes over the tune. The [second layer](../bank/wisp.wav) adds quicker plucks and high bells as Pip speeds up. The [score generator](../tools/haunt_score.py) wraps the ringing bells across the start of the one-minute loop.

Wind, rustling leaves and crickets follow Pip through the grounds. Listen for hollow footfalls on timber, sharp taps on slate and a pumpkin breaking apart on a direct hit. The last spring in Act 2 launches Pip into five friendly ghosts, each with a higher note. The [radio reel](../output/haunt-banter.wav) samples four of the 35 new exchanges, including a floorboard that knows Pip’s name.

## Confetti Cake

[Make a Wish](../bank/cake.wav) is a 32-bar swing tune in 4/4 at 128 BPM. Toy piano, clarinet, bass and handclaps carry the melody and rhythm. The [second layer](../bank/sprinkles.wav) brings in brass and bells as Pip speeds up. The [score generator](../tools/cake_score.py) renders both layers as one-minute stereo loops.

Each balloon adds a note to the rising F♯, A, D, F♯, A phrase. The fifth note plays on the approach to the bell. Pitch changes turn bubbles and fluttering pennants into the sounds of fizzy strawberry milk and paper streamers. Softer landings on sponge contrast with a crisp chocolate crust. Listen to four of the 37 new exchanges on the [radio reel](../output/cake-banter.wav).

## Canopy Falls

[Roots of the River](../bank/jungle.wav) pairs a marimba with a birdlike ocarina over log drums. The [score generator](../tools/jungle_score.py) renders 32 bars in 12/8 at 128 dotted quarters per minute. The [second layer](../bank/cascade.wav) builds with Pip's speed and swells on the approach to the final terraces.

Crickets and leaves surround the player. Rushing water and droplets pan past at each of 25 waterfall locations. Footsteps change from soft moss to stone on the ruined temple steps. The water jets play F♯, A, D and a high F♯ on the four-jet crossing. The [radio reel](../output/jungle-banter.wav) samples four of the 33 new exchanges.

## Sunscar Sands

[Race the Mirage](../bank/desert.wav) pairs a plucked lute with a reed flute and hand drums. The [score generator](../tools/desert_score.py) writes a 32-bar loop at 128 BPM. A [second part](../bank/sirocco.wav) grows louder as Pip runs and approaches the finish.

Two independent 12-second sandstorm loops follow Pip, one on either side. The same position curve controls the storm volume and the dust on screen. The [effects reel](../output/desert-effects.wav) contrasts soft steps in loose sand with the harder tap of sandstone. The ceramic scarab shatters with a metallic ring. Each turquoise whirlwind plays a rising whistle. The [radio reel](../output/desert-banter.wav) samples the 29 desert conversations.

## Cinderfall Caldera

[Fire on the Rim](../bank/cinder.wav) is a 36-bar, 144 BPM theme in B minor. A syncopated brass call trades phrases with tuned stone and skin drums. [The second layer](../bank/eruption.wav) adds strings and percussion at speed, building as Pip approaches the last two crossings. The [synthesizer and arrangement](../tools/cinder_score.py) render both parts locally. In the [Chrome recording of the loop](../output/cinder-join.wav) the pulse carries across the downbeat without a gap. The repeated phrase measured 0.99999 correlation after Opus encoding.

The [effects reel](../output/cinder-effects.wav) moves from firm basalt to loose crust, fracture, collapse, vent, thermal, lava entry, boiling magma and escaping steam. The 64 new samples include six variations for each new action. Two pools of bubbles move alongside the listener. Vents stay fixed inside four lava tubes, where the outside wash recedes. The second thermal in a pair sounds a minor third higher.

The [radio reel](../output/cinder-banter.wav) features four of the 37 new exchanges. Gale has separate calls for the first crack, an escaped collapse and falling into lava. Pip can question the volcano’s official status or ask for a ride back across a bridge that no longer exists. The dialogue system skips replies on the approach to the paired lifts.

### Listening pass

In the first browser run the small pitched impacts blended into the percussion and the warning was easy to miss. I replaced the sliding pitch with several dry snaps, added a longer fall of gravel and raised the warning and collapse levels. I added a little more of the bubbling bed under the open stretches.

I listened through the [final browser run](../output/cinder.mp4). At 44 seconds a sharp snap gives way to falling stone, then a separate hiss as Pip drops into lava. The upward pitches of the paired thermals around 51 seconds land before the next call. The 92-second recording measured −15.3 LUFS integrated and −0.9 dBTP. It includes all 320 coins, three kites, seven checkpoints and one recovery. The video captures the game canvas and stereo mix. See the [cracking shelf](../output/cinder-crust.png) and [updated results screen](cinder-results.png) for the HUD and captions.

## Frostbell Pass

[Ribbons of Snow](../tools/frost_score.py) is a skating waltz with 40 measures of 3/4 at 120 BPM. The [main part](../bank/frost.wav) and [speed layer](../bank/flurry.wav) both last 60 seconds. Celesta, strings, sleigh bells and woodwinds set the pace. The music thins to a music box at 36 seconds, brings back the wind melody at 42 and returns to the full theme at 48. Both stems wrap their tails into the start of the loop. A [browser recording of the join](../output/frost-join.wav) gave 0.99999 correlation on the repeated phrase.

[The effects reel](../output/frost-effects.wav) demonstrates 54 new sounds. Nine steps and six landings per surface cover the muffled crunch of a snow crust and the ringing contact of boots on ice. A continuous filtered scrape tracks Pip's actual speed and grows louder when he brakes. Two takes each cover skate pressure, alpine wind and distant cracking ice. Traffic and coastal sounds stay off. Each gallery has a pair of fixed ice emitters, sheltered from the outside wind. Six variations each cover the spring launch, pitched snowflake lift and deep powder impact.

[The winter radio reel](../output/frost-banter.wav) features four of the 36 new exchanges. Each has a call, Pip's reply and a possible final line from Gale. Cue selection follows landings, snowflakes, flags, falls, caves and the summit bell. The voices leave the approach to both double lifts and the triple lift clear.

### Winter playthrough

On the first run, the jump and dash masked the scrape as Pip left an ice shelf. I softened their attacks in the mix, reduced the hard contact sound and made the skate edge more audible under load. At the first ice shelf the recorded inputs now include a brief countersteer before the next jump.

I listened through the [final Chrome run](../output/frost.mp4) from start to bell. The exchange about the snowman's scarf starts at 21 seconds. Listen for the two-note crossing around 30 seconds, the soft landing in a drift near 35 and three rising snowflake notes before the last spring. The recording measured −15.5 LUFS integrated and −1.7 dBTP. The [run log](../output/frost.json) records 250 rings, three kites and one planned fall.

## Neon Overdrive

[Afterburner Alley](../tools/neon_score.py) runs at 136 BPM. Its 34 bars of 4/4 last exactly one minute. The [main stereo loop](../bank/neon.wav) combines a three-oscillator lead, detuned pads, an FM pluck, a resonant bass with a mono sub, and kicks, claps and hats. The [second layer](../bank/turbo.wav) adds pulse-width arpeggios and extra rhythm as Pip accelerates. It builds through Orbit and Redline. The three tunnels attenuate the passing traffic, roll off the top of the score and feed the longer room response.

[The effects reel](../output/neon-effects.wav) starts with steel and glass footfalls. Each surface has nine steps and six landings. A strip spools up a turbine, a gold pad fires a pneumatic launcher and the gates sound F♯, A and D on successive links. Falling breaks a descending FM signal into pulses. Each action has six variations. Two city loops include passing electric motors with Doppler shift. Eight fixed emitters share two relay hum loops. These additions bring 58 new sounds to the bank.

[The radio reel](../output/neon-banter.wav) samples four of the 33 new exchanges. All 99 new takes were rendered locally with the existing voices. They cover speed strips, gates, scanner checkpoints, digital crashes and finishes. The last gate of each chain triggers the radio reaction. The preceding gates get space for their rising pitch cues.

### Listening pass

The first gameplay recording made it hard to distinguish a regular jump from a lift in a busy passage. I reduced the jump level, lengthened the pitched decay of the gates, brought those notes forward and softened the rush of air around launches. Pip's original opening question sometimes went unanswered. His new line about being a day early works on its own and sets up Gale's correction.

I listened to the [final Chrome run](../output/neon.mp4) from the opening through the last radio response. Listen for the crash and recovery at 27 seconds, the two lifts around 32 seconds and the triple link around 48 seconds. The bell and scoreboard exchange close out a full collection. The recording measured −15.7 LUFS integrated and −1.9 dBTP. The [music-only loop check](../output/neon-join.wav) captured the transition in Web Audio. The repeated phrase measured 0.9999 correlation after Opus encoding.

## Earlier instrumental listening passes

## Sporelight Hollow

[Stage 2 gameplay](../output/hollow.mp4) · [Full mix](../output/hollow.wav) · [New effects reel](../output/hollow-effects.wav) · [Lanterns Underfoot](../bank/hollow.wav) · [Bloom layer](../bank/bloom.wav)

The Hollow adds **44 clips** to the bank. Moss and mushroom caps each have nine footfalls and six landings. Filtered brushing noise and short wet grains give moss a soft surface. A sharp drop in pitch and a short upward recoil give the mushroom cap a springy sound. Six variations each cover spring mushrooms and lift spores, with two loops of crickets in place of coastal ambience. Water drips sit in the two sheltered root tunnels.

[Lanterns Underfoot](../tools/hollow_score.py) is a sixty-second piece in B minor, with 48 bars of 6/8 at 96 dotted-quarter beats per minute. The main part blends plucks, celesta and a reed melody. The second layer grows as Pip accelerates and reaches the final stretch. Stage changes fade out and stop the previous sources. A discarded preview cannot start its music after a new stage has loaded.

The [first Hollow run](../output/hollow-mix-01.wav) made the repeated low jump sound prominent under the arches, and consecutive airborne lifts lacked a clear distinction. The revised mix reduces the jump level and reverb send in enclosed sections, softens the lift sound and raises the second spore in the chain by three semitones. Listen around 11 seconds for the first lift, 20 seconds for the fall and recovery, 35–37 seconds for the double lift and 46 seconds for the bell.

I reviewed the entire revised [MP4](../output/hollow.mp4). The underground jumps leave more space for the melody and the second lift is audible above the first. The export measured −16.8 LUFS integrated and −2.0 dBTP. The [Chrome loop recording](../output/hollow-join.wav) plays through the 60-second join without a break. The repeated passage measured 0.99998 normalized correlation. The [input-driven run](../output/hollow.json) took 46.26 seconds with one recovery and collected all 162 rings and three kites.

## Bellwind Bay

[Final gameplay mix](../output/gameplay.wav) · [Gameplay video](../output/gameplay.mp4) · [Footsteps](../output/surfaces.wav) · [Moves and rewards](../output/moves.wav) · [Coast and cave](../output/coast.wav) · [Music](../bank/score.wav) · [Additional arrangement](../bank/lift.wav)

## Rendering and playback

Local Python generators synthesize the stage scores and effects using mathematical synthesis and physical modelling. The opening and title themes use Web Audio in the browser. Speech uses the offline voice model described above.

[The effects generator](../tools/foley.py) writes interleaved 16-bit PCM at 44.1 kHz. Each entry in [the index](../bank/bay.json) stores an offset in 16-bit samples, frame count and channel count. The Bay accounts for **107 individual effects takes, eight ambience loops and two stereo impulse responses**. The shared bank holds 387 entries across all 16 islands. The runtime converts each take to an AudioBuffer once on demand. A shuffled bag per event keeps takes distinct across cycle boundaries.

- **Contact.** Each surface has nine running steps and six landings. The sole, heel and toe have separate decays. Short grains and a brushing band suggest grass, coupled modes suggest a bending board on joists, and short bright impacts give stone a hard edge. Ground speed drives the same phase for shoes and footfall triggers. Impact velocity scales landings. A ground jump includes a quieter contact on its takeoff material.
- **Movement.** Enveloped band-limited noise moves between frequency bands for wind and fabric. Rising FM and a scarf snap mark the second jump. A spring combines a lossy fractional-delay string, metal partials and a changing elastic pitch. Water uses many short upward sweeps with staggered impacts and fine spray.
- **Rewards.** Bell modes include detuned pairs and shorter inharmonic overtones. Ring chains rotate between D-major pentatonic phrases. The first note has more weight and subsequent notes recede under more important cues. The finish bell fades into the island jingle. The original arpeggio remains as a fallback if the jingle file fails to decode.
- **Environment.** Two independent takes per loop use equal-power splices, different speeds and randomized start positions. Surf and breeze travel with the listener as a wide bed. Flags and dripping water stay at fixed positions. Long calls, splash tails and other stationary events move across the stereo field relative to Pip.
- **Acoustics.** The side-view projection uses stereo panning and a distance gain of `1 / (1 + (distance / range)^2)`. Portal position and source location attenuate the direct sound and lower its low-pass cutoff. The sheltered zone runs from x 79 to 121 with six-unit transitions. Two convolution sends use synthetic early reflections and frequency-dependent diffuse decay. The response lengths are 0.54 and 1.86 seconds. This is authored zone occlusion for the course, without full 3D ray tracing.
- **Buses.** World effects feed the dry bus and both room sends. Interface cues stay clear of room reverb. Action priority determines the depth and release of music ducking. The mixer interpolates gains and cutoff changes on the audio clock. A high-ratio compressor catches master transients. The recorder taps that same output before the speakers.

## Salt on the Wind

[The score generator](../tools/score.py) sequences a 32-bar, 128 BPM tune in D major. The 60-second stereo parts each contain 1,920,000 frames at 32 kHz. The main track pairs a breathy flute with guitar, bass, keys, steel percussion and hand drums. The second part adds brass, arpeggios and syncopation. Event tails wrap into the start of the bar cycle. Both loops start on the same audio frame and run continuously. Speed and the final approach bring up the additional part. The cave rolls off high frequencies and reduces the second part.

The [loop test](../tests/loop.js) recorded Chrome for more than a full minute with effects, voice and ambience muted. The [loop transition](../output/join.wav) occurs about four seconds into this excerpt. I heard a continuous pulse without a click or gap. The first and second iterations of the same two-second passage had 0.99995 normalized correlation after capture.

## Listening log

I auditioned dry renders and actual Chrome playback, including a music-muted run. FFmpeg measurements complement the listening checks. The engine chooses takes, gull positions and loop offsets at runtime, so live captures vary.

| Review | What I heard and changed |
| --- | --- |
| First dry reels | The boards sounded like toms, the grass had too much thump and the jumps were hard to separate. I shortened plank resonance, added brushing textures, lightened the contact and gave the second jump an extra snap and higher sweep. |
| Score review | An overly regular rim hit competed with the guitar. The revised arrangement softens the snare and rim, brings up the guitar, varies the fills and gives the flute more breath and pitch motion. |
| [First run](../output/mix-01.wav) | The tune was clear but fast pickups crowded it. The splash had an explosive low end. The finish flag knocked through the bell tail. I softened and varied ring phrases, rebuilt the spray, changed the fabric attack and added bronze modes to the finish. |
| [Second run](../output/mix-02.wav) | The splash sounded wetter and the ending had space. I checked the same route with [music muted](../output/effects-run.wav). Gulls could still mask the first pickup group. I lowered and delayed them, added a short bright ring attack, eased the low dash transient and brought the floor into takeoff. |
| [Final mix](../output/gameplay.webm) | The pickups follow the tune without obscuring the jump accents. The outdoor wash retreats inside the grotto, and the bell carries into the return of the score. The raw capture measured −16.6 LUFS integrated, 3.5 LU loudness range and −1.4 dBTP. The MP4 export measured −16.7 LUFS and −1.4 dBTP. No gap longer than 100 ms below −56 dB was detected in the raw capture. |

## Check the result

The [recorder](../tests/capture.js) drives jump, hold, direction and dash through the game loop. It captures the live WebGL canvas and post-compressor stereo signal together via MediaRecorder. The HTML HUD is outside the canvas. See the [HUD screenshot](../output/grotto.png) and [result screen](../output/results.png) for that layer. The run collected 81 rings and three kites, reached four checkpoints, fell once and finished in 29.1 seconds. The recording continues through the bell decay.

| Approximate point | Listen for |
| --- | --- |
| 0–5 s | Coastal wash, grass contact, first jump, boards and dash |
| 5–10 s | Scarf snap, first sky kite and spring |
| 11–15 s | Outdoor sounds recede and cave drips emerge during the stop |
| 15.6–20.6 s | Water entry, checkpoint return, stone impacts, second kite and release into daylight |
| 23–29 s | Additional score layer, final spring, double jump and kite |
| 29–33 s | Bell strike and decay, pennant and return of the music |

[Event timestamps](../output/gameplay.json) are relative to the capture start. The reported frame rate in the log measures the browser's render callback. The MP4 is 1280 × 720 at 30 frames per second. Listening and meters verify the digital output. Speaker response, physical headphones, device latency and performance on low-end phones have not been evaluated.
