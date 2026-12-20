# Kitewake ideas for the existing islands

Imagine coming back to Bellwind Bay for the one kite you missed in the sea caves. This time Pip catches it, rings the bell and spends his coins on a scarf stitched with little gulls. Back on the map, three kites are flying above the lighthouse. Through the radio, Gale asks, “Now what are you going to do about that empty bit of sky over the mushrooms?”

These 26 ideas explore what else we could do with Pip, Gale and the existing 16 islands. Their numbers are permanent references, independent of priority. For example, “Let’s prototype **K08** in Bellwind Bay” means Storm Chase. Keep the numbers when ideas move or change.

The ideas are open for discussion. **K06**, **K12**, **K19**, **K20** and **K21** are playable in the local game files. **K13** and **K18** build on work already in the game. Their entries distinguish those features from possible additions. See the [game plan](plan.md) and [play guide](../README.md#playing) for the wider game.

## Find an idea

| Interest | Ideas |
| --- | --- |
| How Pip moves | [K01 Gliding](#k01-kite-gliding) · [K02 Tricks](#k02-scarf-tricks) · [K03 Dodges](#k03-perfect-dodges) · [K04 Wind](#k04-wind-currents) · [K05 Slingshot](#k05-kite-slingshot) |
| Reasons to replay | [K06 Ghosts](#k06-ghost-racing) · [K07 Dares](#k07-gales-dares) · [K08 Storm Chase](#k08-storm-chase) · [K09 Golden Bell](#k09-golden-bell) · [K10 Daily challenge](#k10-daily-challenge) · [K11 Marathon](#k11-marathon-mode) |
| Things to collect | [K12 Wardrobe](#k12-pips-wardrobe) · [K13 Kites](#k13-kite-collection) · [K14 Companions](#k14-tiny-companions) · [K15 Souvenirs](#k15-island-souvenirs) · [K16 Patches](#k16-achievement-patches) |
| Life on the islands | [K17 Home](#k17-pips-home) · [K18 Festival](#k18-kite-festival) · [K19 Weather](#k19-dynamic-weather) · [K20 Radio](#k20-secret-radio-conversations) · [K21 Idle animations](#k21-idle-animations) |
| Bigger experiments | [K22 Racing](#k22-local-multiplayer-racing) · [K23 Co-op](#k23-pip-and-gale-co-op) · [K24 Bosses](#k24-boss-encounters) · [K25 Photo mode](#k25-photo-mode) · [K26 Soundtrack](#k26-soundtrack-player) |

Also see the [island sketchbook](#island-sketchbook) for a kite and souvenir from every island and [design decisions](#design-decisions-to-revisit) for questions to settle before building.

## Where to start

| Pick | Feature | Why try it | Smallest useful experiment |
| --- | --- | --- | --- |
| 1 | K13 + K18 · Kite collection and festival | Give every optional kite a permanent place in the world. | Add a clue for a missing Bay kite and a musical reward for completing the set. |
| 2 | K12 · Wardrobe | Give coins a use after the results screen. | Buy a scarf, equip it and see it on Pip in the next run. |
| 3 | K07 · Gale’s Dares | Give players a new way to read familiar jumps. | Try the four challenges below, with one short cue and one response apiece. |
| 4 | K06 · Ghost racing | Show exactly where a player gained or lost time. | Race a previous Bay run and compare times at its four flags. |
| 5 | K08 · Storm Chase | Make a familiar route feel urgent. | Escape a storm in the Bay, then test its pace on Cinderfall’s fragile ledges. |

**A first playtest in Bellwind Bay** would combine the first two picks. A new player should be able to earn a keepsake, afford a small change to Pip’s outfit and spot a change on the map in one visit. Then give them a reason to turn back.

Catch Wind Star and Bay Beacon, collect 25 coins, finish, buy the gull scarf and close the game. Reopen it and check that the scarf is still on Pip, two kites fly above the Bay and the gallery hints at the cave. Finish again with just Whitecap. All three should now fly together, even though neither run earned a Golden Bell.

## How Pip moves

### K01 Kite gliding

After Pip grabs his first kite of the run, hold jump as he descends to open it overhead. Let go to drop onto a small platform. A short tail unravels as the glide runs out, so the player can judge how far they can float without watching a meter.

Try one short glide per landing. Preserve any unused air dash, and let a dash fold the kite immediately. Start above the Bay’s wharves and see whether players can trade a safe, low landing for a longer glide toward a high coin arc. Check that holding jump for height doesn’t start an unwanted glide. If it does, try a fresh press after the second jump.

### K02 Scarf tricks

Give players something to do at the top of a long spring launch. Tap a trick button to spin, hold it for a full loop or change direction mid-trick to draw a figure eight with the scarf. Each distinct trick adds a note to a rising musical phrase. Land cleanly to bank the points.

Start with one spin and one longer loop. A lift keeps the combo alive, a repeated trick earns less and a fall loses only the unbanked trick points. Try Neon Overdrive’s pink gates as a musical playground. Let players hear whether they can fit in one more spin before the roof.

### K03 Perfect dodges

When a falling object misses Pip by a whisker, his scarf snaps gold and a bell chirps. In a challenge run, a clean dodge earns bonus points and charges a brief burst of speed. Let the player spend the burst with their next dash so a close call never launches them off a ledge by surprise.

Measure the closest pass to the solid core of the falling object. Award it once, after the object misses, and ignore debris. Start with coconuts and meteors. Watch whether the best tactic is to keep moving. If players camp under the target, reward crossing through the danger area at speed.

### K04 Wind currents

Show a gust before Pip reaches it. Tulip petals bend across Windmill Ridge, sand curls over a Sunscar canyon and the loose end of Pip’s scarf points downwind. A high jump catches the full push. A short hop stays below it.

Try one steady tailwind with two possible landings, then a gentle headwind that shelters a lower coin trail. Make the gust start at the same place on every retry. Keep a reliable route through each gap for players who miss the current, and use visible direction markers even with particles turned down.

### K05 Kite slingshot

In a special replay, sky kites can hold Pip’s weight. Hold dash as he catches one and the line draws tight. Release near the bottom of the swing for distance or on the upswing for height. A quick pass through the kite still collects it normally.

Try the last kite in Bellwind Bay. Can a player learn to fling Pip past the final coconut and land by the bell? Let the line release automatically before it pulls him back into a wall. Compare this with gliding in separate trials. The swing should feel like a timing challenge, while gliding gives the player time to aim.

## Reasons to replay

### K06 Ghost racing

**In the local game files.** Clear any course or act, then choose **Play again** to race your ghost. In Settings or while paused, choose **Race**, **Splits only** or **Off**. See the [play guide](../README.md#playing) for controls and how recordings work with older saves.

**Original proposal**

Race a translucent Pip wearing the scarf from your fastest clear. A thin kite tail traces his last jump. At each flag, a small “0.42 s ahead” or “0.18 s behind” tells you whether that risky shortcut paid off. Offer a quieter split-times-only option.

Save a compact trail of positions, poses and flag times locally for each course, act and difficulty. Start both runners on the first gameplay input. If the old run included a fall, fade the ghost out and bring it back at the flag when that run actually resumed. Keep the ghost away from pickups and hazards, and replace it only when the player beats its time.

### K07 Gale’s Dares

On a replay, Gale proposes a stunt just before a landmark. A small card shows the goal even with voices off. The player can try it without stopping. Win and Pip gets the last word. Miss it and the run continues, with another chance on the next visit.

These four routes work with the existing movement on Normal. The dialogue and rewards are proposals.

| Course and stretch | Gale’s cue | What earns the patch |
| --- | --- | --- |
| Bellwind Bay, flag 4 to the bell | “Ten coins. One kite. Think you can get the lot?” | Take all ten coins and the kite in one pass. Give the cue before flag 4 because the finish comes up fast. |
| Frostbell Pass, flags 6–7 | “Let the ice do the work.” | Take all 32 coins without a manual dash. |
| Lantern Market Act 1, after flag 13 | “Two strips, two lanterns. You know what comes next.” | Ride both speed strips, bounce off both lanterns and catch the last kite. |
| Windmill Ridge Act 2, after flag 12 | “Six flowers. Trust me, keep those paws still.” | From the spring to the next landing, ride all six flowers without pressing jump. Moving right is fine. |

For the first version, give each dare one attempt per run. A fall ends the attempt. That keeps blue guide rings from being mistaken for new coins. Save each first success as a patch and let players choose a missed dare from the map.

### K08 Storm Chase

Bring the storm off the world map and into the course. The first sign is a gull racing past Pip. Then the music picks up, the light cools and a wall of cloud rolls in from the left. A small gap indicator shows how many seconds Pip has in hand, even with reduced motion.

Start the chase on the first move. Pace the storm against a clean run between flags so it follows the rhythm of springs, lifts and speed strips. Let a player build a modest lead. On capture or a fall, restart the leg with a little breathing room. Show the fewest catches and fastest escape at the bell.

Test the choice at Cinderfall’s second kite. Can a confident player risk the high jump and still beat the cloud across the collapsing shelf? A chase that forces everyone to skip the kite needs a more generous pace.

### K09 Golden Bell

Ring the bell with all three kites and zero falls or hazard hits in a single run. The bell turns gold, plays a three-note flourish and stays gold on that course’s map entry. Leave coin perfection as a separate feat so a single low coin doesn’t spoil a daring run.

Show the three kite marks and a clean-run indicator on request. After a fall, quietly dim the indicator and let the player finish for their other rewards. Give each act its own bell and gild the island’s map marker when both are earned. Start with one award shared across difficulties.

### K10 Daily challenge

Each day pairs an existing course with one tested twist. Try low gravity over Starbound Station, giant pumpkins at Moonlit Manor or unlimited air dashes through Neon Overdrive. Show the rule, target and reward before launch, with unlimited attempts that day.

Use the date to select from a curated calendar that also works offline. If the featured island is locked, offer a practice pick from the player’s unlocked courses. Keep past challenges playable for fun and give a patch for any five different clears. Missing a day costs nothing.

### K11 Marathon mode

After the final act, offer one continuous trip from Bellwind Bay to the picnic’s last bell. Choose a difficulty, start with five lives and carry one score across all 24 runs. A fall or hit spends a life and returns Pip to the flag. Catch all three kites in a course to recover one life, up to five.

At each bell, show the next island, remaining lives, cumulative time and score. Allow a local save and exit there. First try a shorter tour covering one map page. Tune the life count against real runs, particularly on the longer second page, before asking players to take on the whole trip.

## Things to collect

### K12 Pip’s wardrobe

**In the local game files.** Open the shirt button on the map or results screen to preview and equip ten new pieces. Seven cost coins. The Spot Cap, Saturn and Meteor Dash kites unlock the Mushroom cap, Astronaut suit and Comet trail respectively. See the [play guide](../README.md#playing) for prices and controls.

**Original proposal**

Let Pip spend the gold coins he brings to the bell on scarves, hats, boots, outfits and dash trails. Preview each item while he runs, jumps and turns around. The player should be able to tell what they bought even when Pip is tiny on the world map.

Try a gull scarf for 25 coins, a cupcake hat for 75 and a bubble trail for 150. Bellwind Bay holds 81 coins, so a careful first run offers a choice. Later islands have hundreds more. Tie special pieces such as the astronaut suit to a discovery on their home island so the biggest coin haul can’t buy every reward at once.

Bank the run’s gold coins once at the bell, including on replays. Spending changes the wallet alone. Keep the original outfit free, leave Pip’s movement and hit area unchanged, and check that every scarf clearly shows an air dash.

### K13 Kite collection

**In the local game files.** The **Kites** tab in Pip’s wardrobe groups 72 named designs into sets of three in route order. Each act on the last eight islands gets a separate row. Catching a kite saves it immediately across visits and difficulties. Players can equip a favorite to fly with Pip. Repeat catches still earn the usual 2,500 points apiece.

**Next idea.** Turn the gallery into Pip’s field notes. After a clear, let the player select an empty slot for a landmark clue. Whitecap’s could read, “Listen for the place where the gulls go quiet.” On a repeat visit, the change in sound at the cave entrance tells the player when to look up.

Open a collected kite to rotate the sail, inspect its stitching and read a note from Pip. For Wind Star, let Pip point out that it’s the kite from the opening movie. At the bell, show which finds were new and how many are still out there.

### K14 Tiny companions

Choose one little travel companion. A Sporelight mushroom hops along a few steps behind, a Moonlit Manor ghost floats through walls, a baby dragon sneezes smoke after a dash and a picnic bee settles on Pip’s ear when he rests.

Try unlocking the ghost for collecting the three Manor kites. Let it trail behind Pip, fade near cramped landings and catch up quietly after a respawn. Give companions no collisions or pickup powers. The first test is whether someone can still distinguish the companion from the blue ghosts they need to jump on.

### K15 Island souvenirs

Hide one keepsake on each island. Put it somewhere the main coin trail encourages the player to sail past, with a small visual clue on the approach. The Bay’s brass foghorn might glint on a low wharf just as the first high kite comes into view. A player looking down gets a different prize.

After a clear, offer a riddle in the album. On two-act islands, identify the relevant act up front. Let Pip bring each find home and demonstrate what it does. Collect all 16 to unlock a wind-up model of the archipelago that plays a tiny arrangement of the title theme. See the [sketchbook](#island-sketchbook) for more.

### K16 Achievement patches

Give Pip a travel backpack with three places to pin embroidered badges. Let the player show off a favorite accomplishment on the map and in photos. A patch should suggest a story someone might want to hear.

| Patch | How to earn it | Embroidery |
| --- | --- | --- |
| Trust the Flowers | Complete the Windmill Ridge dare. | Six petals around a paw print |
| Dry Socks | Reach the Bay bell without falling or taking a hit. | Two socks on a clothesline |
| Second Helping | Clear both picnic acts with all three kites in each. | A second slice of cake |
| By a Whisker | Earn three perfect dodges in one challenge run. | One singed whisker |

Start with the first two. Show the unlock after the bell, with a single action to pin it. Keep each condition visible in the patch book so players can pick their next goal.

## Life on the islands

### K17 Pip’s home

Open a seaside cottage directly from the map. The player can select the objects in one cozy room. The wardrobe opens outfit previews, the rafters hold favorite kites, a shelf displays souvenirs and the radio plays unlocked music. Outside the window, the weather matches the selected island.

Start with the window, a peg for a scarf and one empty shelf. Bring the Bay foghorn home and try it. The first honk wakes Pip’s companion. On the second, a distant ferry answers. Keep the album and wardrobe accessible from the map so changing a hat takes only a moment.

### K18 Kite festival

**In the local game files.** Collected kites fly above their home islands. Finding all 72 unlocks a map celebration with bunting, confetti and bursts of color.

**Next idea.** Give players a few smaller celebrations along the way. Let the final parade feature the kite they chose to fly with Pip.

| Milestone | What happens |
| --- | --- |
| First kite | Pip plants a spool beside the island and lets the line out. |
| First complete island | Its bell answers the map music with a short phrase unique to the island. |
| All kites on a map page | Boats raise bunting along the cleared route. The three pages hold 18, 30 and 24 kites. |
| All 72 | A flyover visits each page and ends with Pip’s chosen kite leading the parade. Unlock a patch and a replay button. |

Let the usual storm reveal and Pip’s hop finish first. Keep the island names and buttons clear, and show the finished decorations immediately with reduced motion. Try the parade on a phone with all 30 kites on the second page before adding more detail.

### K19 Dynamic weather

**In the local game files.** Each of the 24 courses keeps its original sky through the first clear. On replays, watch for weather that suits the island, from Bellwind’s sunshowers to drifting ash in Cinderfall. The forecast lasts through checkpoint returns. Choose **Original** under **Replay weather** in Settings or while paused to restore the first visit’s look.

**Original proposal**

Give replays a different atmosphere. A passing shower makes Neon Overdrive’s signs shimmer on the rooftops. Fog sits below the bridges at Moonlit Manor. At Frostbell Pass, light snow clears just as the northern lights appear.

Keep the original lighting for the first visit and offer the original look on replay. Pick the weather once per run so it survives checkpoint returns. For the first test, leave traction, gusts and hazard timing alone. Check the red landing markers, gold coins and blue guide rings against the brightest reflections and heaviest snow.

### K20 Secret radio conversations

**In the local game files.** Three stories begin with the brass foghorn, First Snow and Wish Cake. Each has a second conversation to find on a later visit. Open **Cottage radio** on the map for clues, six voiced exchanges with transcripts and a chance to call the ferry. The radio works independently of the proposed cottage in K17.

**Original proposal**

Pip and Gale already chat when Pip stands still. Give them a few stories that unfold over several discoveries. Find the Bay foghorn, linger by the lighthouse on a later visit and Gale finally admits who taught Pip the ferry signal.

> **Gale** — You remember how many blasts mean “coming home”?
>
> **Pip** — Two. What does three mean?
>
> **Gale** — Your soup’s getting cold.

Let the ferry answer when Pip tries the horn at home. Archive the exchange on the cottage radio with captions. If a fall or the bell cuts it short, give it another chance later. Keep these discoveries optional so nobody has to stand still during a timed run to finish the album.

### K21 Idle animations

**In the local game files.** Wait on the map or on safe ground to see Pip check his scarf, chase his tail and curl up. Look for a gull on Bellwind’s starting beach, a puff of breath at Frostbell Pass and frosting at Confetti Cake. Moving, jumping and dashing wake Pip immediately. Reduced motion keeps him still.

**Original proposal**

Let Pip’s ears track a passing gull. After a longer wait he checks a knot in his scarf, pounces on his own tail or curls up for a nap. Add a rare local reaction, like licking frosting off his paw at Confetti Cake or watching his breath turn to mist at Frostbell Pass.

Start with one scarf check and one nap on the map. In a course, play them only on safe, stable ground. The first movement, jump or dash should work on the very same frame it would from standing. Give reduced motion a quiet resting pose.

## Bigger experiments

### K22 Local multiplayer racing

Two players choose different scarves and race to the same bell on a split screen. Give each player their own camera, pickups, checkpoints and falling hazards. If one Pip crumbles a shelf in Cinderfall, the other still gets a fair shot at it. Offer a straight race and a score contest where detours for kites can win.

Try two controllers or a keyboard and controller in Bellwind Bay. Stack the views so both players can see the landing ahead. Let the winner watch the other finish and offer an instant rematch. Check performance with two cameras early. A pass-the-controller race against the first player’s ghost could also work on smaller screens.

### K23 Pip and Gale co-op

One player controls Pip. The other plays Gale, reading the route ahead and sending help over the radio. Gale can place a short updraft, blow a falling object off course or ring a chime at the best takeoff point. Give the pair a shared goal of reaching the bell with all three kites.

Try one action first. Gale moves a wind marker along the ground ahead and taps to raise a gust. Pip chooses whether to jump into it. Refill the gust at the next flag, and let unused gusts carry over up to two. Test whether both players have interesting choices, especially when Pip is already comfortable with the route.

### K24 Boss encounters

Bring a giant creature into a replay of an existing course. In Dragon Crown Act 2, a sleepy dragon mistakes Pip’s kite for a toy. It follows him beneath the aurora, nudges eggs loose and finally races him to the crown. Pip wins by ringing the bell and waking it up properly.

Build three moments around existing landmarks. Show the dragon’s shadow before the first crystal chain, teach one clearly signaled egg dodge on solid ground and let it swoop under the final six crystals. Reuse the checkpoint before each encounter and skip repeated introductions. Try the shadow and one attack first to see whether players still watch their landing.

### K25 Photo mode

Pause at the peak of a jump, hide the interface and frame a postcard. Offer a small camera orbit, zoom, a few Pip poses and an optional island stamp. Imagine a tiny Pip balancing on a bee with a strawberry filling the sky at Little-Big Picnic.

Freeze the timer, hazards, animation and queued dialogue together. Restore the exact view and pose before resuming. Limit the camera to angles that suit the side-on scenery. Start with a clean screenshot view and a local save button. Check the cave walls and distant scenery before widening the orbit.

### K26 Soundtrack player

Turn a little tabletop radio into a music collection. Each bell unlocks that island’s theme. Tune through illustrated station cards, favorite a track and let Pip dance to it. Include the title music and opening theme from the start.

Try *Afterburner Alley* and *The Pearl Choir* first. Let the listener switch between the main tune and the fuller arrangement they hear further along the route. Show where the music came from, honor the music slider and fade back to the map theme when the radio closes. A shelf of 16 lit station buttons would make a lovely record of the trip.

## Island sketchbook

Each row pairs one kite from the local catalog with a proposed animated detail for its gallery close-up and a souvenir to try at home. Exact hiding places still need a playtest.

| Island | Kite and proposed gallery detail | Souvenir and cottage interaction |
| --- | --- | --- |
| 1 · Bellwind Bay | **Bay Beacon** sweeps a beam over the fabric. | A brass foghorn calls a ferry beyond the window. |
| 2 · Sporelight Hollow | **Luna Moth** folds its wings around a spark. | A mushroom lamp wakes a trail of lights across the shelf. |
| 3 · Neon Overdrive | **Pixel Heart** pulses to the bass line. | A tiny rooftop sign spells Pip’s name one letter at a time. |
| 4 · Frostbell Pass | **First Snow** grows ice crystals along the seams. | A snow globe sends a gondola up the mountain. |
| 5 · Cinderfall Caldera | **Eclipse** glows around the rim as the light fades. | A basalt hand warmer reveals a glowing seam when rubbed. |
| 6 · Sunscar Sands | **Sandglass** runs backward when turned over. | An hourglass builds a tiny pyramid as the sand falls. |
| 7 · Canopy Falls | **Monstera** sheds a fat drop of rain. | A carved rain stick makes the window plants perk up. |
| 8 · Confetti Cake | **Wish Cake** relights its candle after a gust. | A wind-up cake plays a fanfare and loses a slice. |
| 9 · Moonlit Manor | **Boo!** vanishes one stitch at a time. | A silver hand mirror shows a second pair of ears behind Pip. |
| 10 · Starbound Station | **Saturn** spins its rings around the sail. | A pocket projector scatters constellations across the ceiling. |
| 11 · Windmill Ridge | **Windmill** spins faster as Pip turns the kite. | A miniature mill turns when Pip runs past the shelf. |
| 12 · Lantern Market | **Lucky Cat** waves when Pip waves first. | A painted teapot whistles the first notes of the market theme. |
| 13 · Coral Cathedral | **Sea Jelly** trails luminous bubbles. | A shell plays one part of the choir each time Pip listens. |
| 14 · Clockwork Spire | **Night Owl** opens one eye on the last chime. | A pocket watch makes a tiny wooden fox pop out on the hour. |
| 15 · Dragon Crown | **Aurora** ripples in ribbons of green. | A warm egg taps back when Pip knocks on it. |
| 16 · Little-Big Picnic | **Honey Bee** follows a crumb along the border. | A thimble of jam attracts a procession of crumb-carrying ants. |

## Design decisions to revisit

These are suggested starting points for future prototypes. Each can be decided independently.

| Question | Starting point | What to watch for |
| --- | --- | --- |
| When does a discovery count? | Save souvenirs on contact like kites. Bank spendable coins once at the bell. | Check that a restart keeps discoveries and a repeated results screen never pays twice. |
| What carries over from existing saves? | Preserve clears, times, scores, collected kites and equipped items. Start a new wallet at zero. | Older scores combine time, coins and kites. They can’t tell us how many coins a player earned across visits. |
| Which runs can set records? | Keep the normal rules for cosmetic changes, personal ghosts and dares. Give modes that change movement, hazards or scoring their own records. | Make the active rules visible before the first jump. Check that a glide or extra boost can’t overwrite a standard time. |
| How much belongs on the map? | Show a small collection summary on the selected island. Put detailed clues, badges and purchases one action away. | Test the busiest page in portrait and landscape after all its kites are flying. |
| What needs to work offline? | Keep solo rewards, the calendar, music and saved ghosts local. Offer a session-only version when storage is unavailable. | A failed ghost save should never cost a player their progress. |

For implementation discussions, the most useful starting points are [course and act boundaries](../game/acts.js), [movement and scoring](../game/run.js), [saved records](../game/progress.js), [the map](../game/world-map.js), [radio cues](../game/dispatch.js) and [audio design](audio.md).
