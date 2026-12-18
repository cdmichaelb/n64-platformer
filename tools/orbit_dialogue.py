"""Parcel service between the stars."""

LINES = {
    'orbit': [
        ("Starbound Station. Can you hear me?",
         ("Loud and clear!", "Good. I can stop shouting.")),
        ("Welcome to orbit, Pip. How's the view?",
         ("I can see my street!", "You left the lights on.")),
        ("One small step for a fox.",
         ("One very long walk.", "Keep the receipt for your boots.")),
    ],
    'orbitMoon': [
        ("You're leaving prints in the moon dust.",
         ("Will they last long?", "A few million birthdays.")),
        ("Careful where you put your feet.",
         ("Is this moon made of cheese?", "We've had it tested.")),
    ],
    'orbitSaucer': [
        ("Another saucer coming in sideways.",
         ("Who's teaching them to fly?", "I do the evening class.")),
        ("They've come a long way to meet you.",
         ("A wave would be fine.", "They've got no arms.")),
    ],
    'orbitBoost': [
        ("Engines at full power!",
         ("What happens if I sneeze?", "You'll be a day early.")),
        ("You've just overtaken a rocket.",
         ("Was it going my way?", "It is now.")),
    ],
    'orbitSpring': [
        ("We have lift off!",
         ("Where was the countdown?", "Three, two, one. Sorry.")),
        ("That spring was built for a lunar rover.",
         ("Did it work?", "We never saw it again.")),
    ],
    'orbitLift': [
        ("A little help from a passing star.",
         ("That one knows my name!", "He's got your autograph.")),
        ("Your first star, Pip!",
         ("Do I get a sticker?", "It's on your chart.")),
    ],
    'orbitPair': [
        ("Two stars. That's a binary system.",
         ("They seem quite close.", "They share a flat.")),
        ("Two stars on your route today.",
         ("Can I name them?", "Only if you ask them first.")),
    ],
    'orbitTriple': [
        ("Three stars in a line!",
         ("Like a belt?", "Exactly. Hold your trousers up.")),
        ("Three stars. Keep climbing!",
         ("Is it far to the top?", "Nobody's found it yet.")),
    ],
    'orbitQuad': [
        ("That's four! You're drawing a constellation.",
         ("Does it look like a fox?", "More of a sausage.")),
        ("Four bright stars behind you.",
         ("Are we being followed?", "You owe them a wish.")),
    ],
    'orbitFive': [
        ("Five stars for the courier!",
         ("Who wrote that review?", "Your mum did.")),
        ("Five! You've gone off the chart.",
         ("Get a bigger chart.", "I'll tape two together.")),
    ],
    'orbitSix': [
        ("Six stars! A new station record!",
         ("Can I have a medal?", "We'll put it in the post.")),
        ("Six! You've got your own constellation!",
         ("What are we calling it?", "The Flying Fox.")),
    ],
    'orbitKite': [
        ("How do you fly a kite in space?",
         ("With a very long string.", "I'll get the reel.")),
        ("A sky kite! That's a long way from home.",
         ("It caught a solar wind.", "Tie it down this time.")),
    ],
    'orbitFlag': [
        ("You've planted a flag in space.",
         ("Does that make it mine?", "Just the flag.")),
        ("Your signal's coming through nicely.",
         ("Can you hear my stomach?", "I thought that was thunder.")),
    ],
    'orbitFall': [
        ("That's the wrong way to get home!",
         ("It looked quicker.", "There's a bit of a drop.")),
        ("Gravity's still working, then.",
         ("I checked it for you.", "I'll mark that as a pass.")),
    ],
    'orbitAgain': [
        ("There goes our favourite satellite.",
         ("I'll be round again soon.", "Every ninety minutes.")),
        ("Another trip into deep space?",
         ("I forgot my toothbrush.", "We'll send a rescue ship.")),
    ],
    'orbitBack': [
        ("You've reversed your orbit.",
         ("I'm winding back the clock.", "Do yesterday again. I liked it.")),
        ("Shouldn't the stars be on your left?",
         ("They're everywhere!", "That does make it tricky.")),
    ],
    'orbitIdle': [
        ("Enjoying the view from there?",
         ("I'm counting the stars.", "I'll call back next year.")),
        ("Pip? Are you still out there?",
         ("Just enjoying the silence.", "I'll take the hint.")),
    ],
    'orbitWin': [
        ("Delivery confirmed. Come on home, Pip.",
         ("Can I take the scenic route?", "You already did.")),
        ("They heard that bell all the way back at the bay.",
         ("Did they hear me too?", "The whole island waved.")),
    ],
    'orbitPerfect': [
        ("Every coin. Every kite. You're a star, Pip.",
         ("You got me here.", "You did the flying.")),
        ("A perfect delivery at the edge of space!",
         ("Are you proud of me?", "Always have been.")),
    ],
}

DIRECTION = {
    "Starbound Station. Can you hear me?": (1.035, 2, 145),
    "I can see my street!": (1.02, 5),
    "I do the evening class.": (1.01, 1),
    "Three, two, one. Sorry.": (1.06, 3, 120),
    "Was it going my way?": (1.04, 4, 0, 209),
    "Your mum did.": (.96, 2),
    "The Flying Fox.": (.94, 3),
    "Every coin. Every kite. You're a star, Pip.": (1.025, 7, 145),
    "Are you proud of me?": (.97, 3, 0, 193),
    "Always have been.": (.95, 1),
}
