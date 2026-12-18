"""The second radio bank. Each short exchange is Dispatch, Pip, Dispatch."""

# A whole conversation stays together when a shuffle picks a new take.
def scene(*takes):
    return [(call, (reply, closing)) for call, reply, closing in takes]


LINES = {
    'ridge': scene(
        ("Windmill Ridge. The baker needs this by noon.", "What's in the box?", "A floury little secret."),
        ("Follow the windmills, Pip.", "They're going round in circles.", "You keep going straight.")),
    'ridgeImpact': scene(
        ("Another bale of hay!", "Is it feeding time?", "You're standing in the trough."),
        ("That's a very energetic harvest.", "I blame the wind.", "I blame the farmer.")),
    'ridgeLift': scene(
        ("The flowers are in fine form.", "That one tickled my feet.", "They like you."),
        ("Did you thank that flower?", "I gave it a little wave.", "It waved back.")),
    'ridgeChain': scene(
        ("You're hopping from bloom to bloom!", "Is this how bees feel?", "A bit less dizzy."),
        ("The bees are trying to keep up.", "Tell them to take a break.", "They've got a queen to feed.")),
    'ridgeLong': scene(
        ("You're flying above the flower beds!", "Can we plant these at home?", "The roof's too low."),
        ("What a run through the garden!", "I think I swallowed a bee.", "That's a very small passenger.")),
    'ridgeZone': scene(
        ("Those planks came from an old mill.", "They still smell of bread.", "That's my lunch on the radio."),
        ("Listen to the wooden boards.", "They're playing a tune!", "I taught them the chorus.")),
    'ridgeKite': scene(
        ("That kite's caught a lovely breeze.", "I could sail to work.", "You're at work now."),
        ("Keep that kite away from the sails.", "Are they sharp?", "They're quick.")),
    'ridgeFall': scene(
        ("Mind the stream at the bottom.", "I'm already in it!", "How are the ducks?"),
        ("That's the irrigation channel.", "I'm watering the flowers.", "You're doing a splendid job.")),
    'ridgeWin': scene(
        ("Just in time for the morning bake.", "What did I bring him?", "One very small rolling pin."),
        ("The baker's got a treat for you.", "Is it warm?", "Straight from the oven.")),
    'ridgePerfect': scene(
        ("A clean sweep! The baker's delighted.", "Can I have the crust?", "He saved you the whole loaf."),
        ("Everything collected. Even the pollen.", "I feel a sneeze coming.", "Aim away from the flour.")),
    'lantern': scene(
        ("Lantern Market. Last delivery before the parade.", "Can we stay for it?", "We're leading it."),
        ("Follow the lights along the canal.", "I smell noodles.", "Follow the lights, Pip.")),
    'lanternImpact': scene(
        ("A teapot just fell out of the sky.", "Milk and sugar?", "A helmet, please."),
        ("That's the third pot this week.", "Who's keeping count?", "The man who makes them.")),
    'lanternLift': scene(
        ("A lantern caught you!", "I thought they were paper.", "Very strong paper."),
        ("That lantern carries a wish.", "Somebody wished for a fox.", "How very specific.")),
    'lanternChain': scene(
        ("Look at those lanterns go!", "Are we in the parade yet?", "You just passed the drums."),
        ("You're lighting up the whole canal.", "Can they see me from the boats?", "They're taking pictures.")),
    'lanternLong': scene(
        ("That's quite a string of lanterns!", "Who lit the last one?", "A rather tall gentleman."),
        ("The crowd's following your lights.", "Do I get to make a speech?", "The microphone's all yours.")),
    'lanternZone': scene(
        ("The cedar smells good tonight.", "So do the dumplings.", "Eyes on the rooftops."),
        ("The stalls are open late.", "I left my wallet at home.", "You've got a pocket full of coins.")),
    'lanternKite': scene(
        ("A festival kite, hand painted.", "Is that a fish?", "A very surprised carp."),
        ("A little souvenir from the market.", "It matches my scarf!", "That was deliberate.")),
    'lanternFall': scene(
        ("You've joined the boat race.", "I haven't got a boat.", "That'll cost you a place."),
        ("Pip, you're in the canal.", "The fish look pleased.", "They ordered dinner too.")),
    'lanternWin': scene(
        ("The last parcel of the night!", "Now can we get noodles?", "I've booked a table."),
        ("The market's ringing the bell for you.", "I can hear it!", "So can the next island.")),
    'lanternPerfect': scene(
        ("Every coin and kite! Enjoy the festival.", "Where did you park?", "Under the red lantern."),
        ("Perfect! They've named a dish after you.", "Something spicy?", "A very quick noodle.")),
    'reef': scene(
        ("Welcome to Coral Cathedral.", "Why are you whispering?", "The clams are asleep."),
        ("Your parcel's sealed against the sea.", "What about my socks?", "I can promise you nothing.")),
    'reefImpact': scene(
        ("Those urchins look sharp.", "One of them winked at me.", "That's the dangerous one."),
        ("Watch the spines on that urchin.", "Can I comb them?", "Just keep your distance.")),
    'reefLift': scene(
        ("That jellyfish gave you a boost.", "I've got tingling toes.", "That's how they say hello."),
        ("Our first jellyfish taxi.", "Where do I pay?", "Leave a tip in the shell.")),
    'reefChain': scene(
        ("The jellyfish are swimming in formation.", "They've been practising.", "I saw the rehearsal."),
        ("You're getting the hang of the current.", "I'm a natural swimmer.", "The fins would help.")),
    'reefLong': scene(
        ("You've sailed right over the reef!", "My ears just popped.", "Give the other one a moment."),
        ("What a graceful school of jellyfish.", "I think I'm one of them.", "Your fur gives it away.")),
    'reefZone': scene(
        ("Those shells are older than the cathedral.", "I can hear the sea!", "You're standing in it."),
        ("The choir practises in these shells.", "Who's singing bass?", "A lobster called Len.")),
    'reefKite': scene(
        ("A kite below sea level!", "Did somebody lose it?", "A seagull on a windy day."),
        ("That kite is swimming upstream.", "Does it think it's a salmon?", "Only in spring.")),
    'reefFall': scene(
        ("That's the deep end, Pip.", "How deep does it go?", "We ran out of rope."),
        ("You found the trench.", "I found a boot as well.", "That'll be mine.")),
    'reefWin': scene(
        ("The choir has its sheet music.", "What are they singing?", "Something in sea minor."),
        ("You've rung the bell under the sea.", "Did the clams wake up?", "They're giving you a standing ovation.")),
    'reefPerfect': scene(
        ("Every last coin, all three kites!", "Am I a treasure hunter now?", "You're a treasure, certainly."),
        ("A perfect crossing of the reef.", "Can we go diving again?", "After we dry the mail.")),
    'clock': scene(
        ("Clockwork Spire. The night shift starts now.", "Time to get moving.", "I was going to say that."),
        ("Mind the gears on the way up, Pip.", "Is the clock running fast?", "Only when you're late.")),
    'clockImpact': scene(
        ("A gear just came loose!", "Is that important?", "We'll find out at midnight."),
        ("Somebody dropped a cog.", "Can we put it back?", "Have you got a ladder?")),
    'clockLift': scene(
        ("You found a winding key!", "Where's the keyhole?", "Behind the minute hand."),
        ("That little key has a kick.", "It wound up my tail.", "Try turning the other way.")),
    'clockChain': scene(
        ("Those keys are perfectly timed.", "Did you wind them yourself?", "My wrist still aches."),
        ("A whole set of winding keys.", "Is there one for the front door?", "Try the little brass one.")),
    'clockLong': scene(
        ("A beautiful chain of keys!", "I could open anything.", "Start with the biscuit tin."),
        ("You're keeping time with the bells.", "Was I on the beat?", "Right to the second.")),
    'clockZone': scene(
        ("Hear the copper ringing?", "It sounds like a dinner bell.", "Everything does to you."),
        ("The copper's polished every morning.", "I can see my reflection.", "Straighten your goggles.")),
    'clockKite': scene(
        ("A kite snagged on the clock!", "I got it just in time.", "That's my second best joke."),
        ("A kite for the clockmaker.", "Why does he need one?", "He likes to see time fly.")),
    'clockFall': scene(
        ("Down the clock shaft you go.", "Can we rewind that bit?", "I'll turn the hands back."),
        ("You've slipped between the gears.", "Did the clock stop?", "Just my heart.")),
    'clockWin': scene(
        ("Delivery on the stroke of the bell.", "Am I late?", "By half a whisker."),
        ("The clockmaker sends his thanks.", "What's he making next?", "A watch for a very small mouse.")),
    'clockPerfect': scene(
        ("All collected. Like clockwork!", "You saved that one for me.", "For three whole hours."),
        ("Perfect timing and a full bag.", "Do we get a minute off?", "Take two. You've earned it.")),
    'dragon': scene(
        ("Dragon Crown. A royal delivery.", "Should I bow?", "Wait until you land."),
        ("The dragon's waiting for you, Pip.", "Is he hungry?", "I packed a sandwich.")),
    'dragonImpact': scene(
        ("That was a dragon egg!", "Did it crack?", "I heard a little sneeze."),
        ("Another egg out of the nest.", "Will it hatch soon?", "I can see a tiny horn.")),
    'dragonLift': scene(
        ("A sky crystal! Up you go.", "I can see the islands!", "Give the lighthouse a wave."),
        ("These crystals keep the castle afloat.", "Are there enough to spare?", "Try to leave a few.")),
    'dragonChain': scene(
        ("You're skipping across the crystals.", "They sing when I touch them.", "That's the royal fanfare."),
        ("A sparkling trail behind you.", "Am I shedding glitter?", "Just a little round the ears.")),
    'dragonLong': scene(
        ("You're flying as high as the dragon!", "He's racing me!", "He's letting you win."),
        ("Look at you above the clouds!", "Do I get my wings now?", "I think you've always had them.")),
    'dragonZone': scene(
        ("The jade came from a dragon's hoard.", "Does he want it back?", "He's got plenty more."),
        ("The green stone marks the royal path.", "Where's the red carpet?", "It blew away.")),
    'dragonKite': scene(
        ("A kite from the royal treasury.", "Do I have to give it back?", "It's got your name on it."),
        ("That's a kite fit for a king.", "It needs a little crown.", "I'll fetch the gold paper.")),
    'dragonFall': scene(
        ("Straight through the cloud cover.", "It's colder than it looks!", "I'll send down a blanket."),
        ("Pip, you're below the castle.", "I thought clouds were solid.", "Only in the pictures.")),
    'dragonWin': scene(
        ("The dragon accepts your parcel.", "Is that a smile?", "That's a very big smile."),
        ("You've made it to the crown!", "You stayed with me.", "All the way from the bay.")),
    'dragonPerfect': scene(
        ("Every coin and kite. Take a bow, Pip.", "We did it together.", "Best team in the sky."),
        ("A perfect delivery for the dragon king!", "What's in the royal parcel?", "Your very first pair of wings.")),
    'voyageFlag': scene(
        ("Flag secured. How are the boots?", "Still got both!", "That's one up on yesterday."),
        ("I'll keep your place here.", "Save me a seat too.", "Window or aisle?")),
    'voyageBoost': scene(
        ("Express lane coming through!", "Where did my shadow go?", "It's catching up."),
        ("Easy on those speed strips.", "My scarf's gone straight!", "It looks good on you.")),
    'voyageSpring': scene(
        ("Nice bounce! Mind the parcel.", "I tied it down twice.", "Good thinking."),
        ("That spring's got some life in it.", "I nearly lost my goggles.", "Tighten the little strap.")),
    'voyageBack': scene(
        ("Going back for something?", "I missed a shiny bit.", "Worth the detour."),
        ("Is the map upside down?", "I know a shortcut.", "That's what worries me.")),
    'voyageIdle': scene(
        ("Everything all right out there?", "I'm taking a picture.", "Get my good side."),
        ("Still with me, courier?", "Just catching my breath.", "I'll keep the line open.")),
    'voyageAgain': scene(
        ("Same flag, fresh start.", "I know the tricky bit now.", "Show me how it's done."),
        ("Take a moment, Pip.", "I can see the way across.", "I knew you would.")),
    'picnic': scene(
        ("Pip, I can just see your ears.", "I'm on top of a mountain!", "That's half a sandwich."),
        ("Welcome to the Little-Big Picnic.", "Who made this giant sandwich?", "You did. This morning.")),
    'picnicImpact': scene(
        ("That was an acorn!", "How big is the squirrel?", "I'd rather not find out."),
        ("The oak is dropping acorns.", "Can you ask it to stop?", "It won't take my calls.")),
    'picnicLift': scene(
        ("A ride on a bumblebee!", "How much do I owe her?", "Two grains of pollen."),
        ("That bee hardly felt you.", "Did she say that?", "She thought you were a crumb.")),
    'picnicChain': scene(
        ("You're changing bees in mid-air!", "Does my ticket cover this?", "All the way to the hive."),
        ("Listen to those little wings.", "My teeth are rattling!", "I'll turn you down a bit.")),
    'picnicLong': scene(
        ("You've joined the swarm!", "Do I get stripes?", "After six weeks on the job."),
        ("The queen bee wants to hire you.", "Do I have to dance?", "Only to give directions.")),
    'picnicZone': scene(
        ("How far can you see from there?", "All the way to that red mountain.", "That's a strawberry."),
        ("Any sign of the ants?", "One just asked for directions.", "Send him round the back.")),
    'picnicKite': scene(
        ("A kite the size of a postage stamp!", "I can barely lift it!", "Heavy mail today."),
        ("Hold tight to that kite!", "Is it windy up there?", "Somebody just sneezed.")),
    'picnicFall': scene(
        ("I've lost you in the crumbs.", "Send a search party!", "Two ants are on the way."),
        ("Back up you come, little fellow.", "You used to call me tall.", "You used to be taller.")),
    'picnicWin': scene(
        ("Delivered! The picnic can begin.", "What was in the parcel?", "A single grain of salt."),
        ("Lunch is served, Pip.", "Can I catch a ride back?", "I saved you a seat on a bee.")),
    'picnicPerfect': scene(
        ("Every coin and kite! Pick a souvenir.", "Can I keep a crumb?", "I'll send it by lorry."),
        ("Perfect delivery! Now for dessert.", "Just a little piece, please.", "Stand back.")),
}

DIRECTION = {
    "Windmill Ridge. The baker needs this by noon.": (1.04, 2, 146),
    "You're at work now.": (.97, 3),
    "Follow the lights, Pip.": (1.02, 3),
    "We're leading it.": (.97, 2),
    "Why are you whispering?": (1.01, 4, 0, 206),
    "You're standing in it.": (1.02, 2),
    "Clockwork Spire. The night shift starts now.": (1.04, 2, 151),
    "For three whole hours.": (.98, 3),
    "Dragon Crown. A royal delivery.": (1.03, 2, 153),
    "You stayed with me.": (.96, 2),
    "All the way from the bay.": (.97, 3),
    "Best team in the sky.": (.98, 1),
    "I'm on top of a mountain!": (1.01, -1),
    "That's half a sandwich.": (.98, 2),
    "You did. This morning.": (1.0, 1, 150, 0, .86),
    "How big is the squirrel?": (1.0, 2, 0, 205),
    "My teeth are rattling!": (.99, 2),
    "You used to be taller.": (.99, -1),
    "Can I catch a ride back?": (1.01, 5, 0, 193),
    "Just a little piece, please.": (.99, 3, 65),
    "Stand back.": (.96, 2),
}
