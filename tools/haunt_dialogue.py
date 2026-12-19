"""A midnight dash across the rooftops of Moonlit Manor."""

LINES = {
    'haunt': [
        ("Moonlit Manor. The front door sticks.",
         ("I'll take the roof.", "That's what the last fox said.")),
        ("Watch for the lady in the tower.",
         ("Does she live here?", "Well, she used to.")),
        ("The ghosts are expecting you, Pip.",
         ("Tell them I'm very brave.", "I'll turn your microphone off.")),
    ],
    'hauntTimber': [
        ("Did you hear that floorboard?",
         ("It said my name!", "Try stepping on a different name.")),
        ("Try to tread lightly on the boards.",
         ("Is someone asleep?", "All forty of them.")),
    ],
    'hauntPumpkin': [
        ("There goes another pumpkin.",
         ("Why was it grinning?", "It saw you coming.")),
        ("Mind the flying vegetables.",
         ("Pumpkins are fruit.", "Duck anyway.")),
    ],
    'hauntSpring': [
        ("A spring from an old four poster bed.",
         ("Where's the rest of it?", "Still going up.")),
        ("That's the best spring in the house.",
         ("What a view!", "You can see the next county.")),
    ],
    'hauntLift': [
        ("That ghost gave you a hand.",
         ("It went right through me!", "He's a bit out of practice.")),
        ("Say hello to the lord of the manor.",
         ("I can see through him.", "He says the same about you.")),
    ],
    'hauntPair': [
        ("Two ghosts. The twins are back.",
         ("How do you tell them apart?", "One wears a watch.")),
        ("The second one used to be a pilot.",
         ("What did he fly?", "Mostly kites.")),
    ],
    'hauntTriple': [
        ("Three ghosts in a row!",
         ("Do they do weddings?", "And the occasional wake.")),
        ("Three cheers from the attic!",
         ("I heard three boos.", "That's how they cheer.")),
    ],
    'hauntQuad': [
        ("That's the whole string quartet.",
         ("Who plays the big one?", "The little chap on the end.")),
        ("Four ghosts. Did you count them?",
         ("I had my eyes shut.", "So did the third one.")),
    ],
    'hauntFive': [
        ("All five! The family likes you.",
         ("Can they adopt me?", "There's room in the portrait.")),
        ("Five lifts. Fearless flying, Pip!",
         ("You can let go now.", "That's your own tail.")),
    ],
    'hauntKite': [
        ("That kite belongs to the lady upstairs.",
         ("Has she got a garden?", "Yes. It's full of stones.")),
        ("A kite in the moonlight!",
         ("I caught a bat as well.", "Let go of his feet.")),
    ],
    'hauntFlag': [
        ("We've marked your spot in the grounds.",
         ("That sounds rather final.", "It's just a flag, Pip.")),
        ("The flag's moving. There's no wind.",
         ("Someone's waving at me.", "Wave back. Be polite.")),
    ],
    'hauntFall': [
        ("Pip? I've lost you in the mist.",
         ("Follow the screaming!", "There's quite a lot of it.")),
        ("How thick is the fog down there?",
         ("I can't see my nose.", "That's a first.")),
    ],
    'hauntAgain': [
        ("Back in the mist again?",
         ("I made a friend down here.", "Bring him up for tea.")),
        ("You've vanished again.",
         ("I'm getting good at it.", "Try reappearing on the roof.")),
    ],
    'hauntBack': [
        ("The tower's the other way.",
         ("I heard footsteps behind me.", "They're yours. There's an echo.")),
        ("Leaving so soon?",
         ("The wallpaper blinked.", "That's just a family portrait.")),
    ],
    'hauntIdle': [
        ("Waiting for the clock to strike twelve?",
         ("It's stuck at eleven.", "Give it a fright.")),
        ("Pip, are you playing dead?",
         ("I'm trying to blend in.", "Your tail's still moving.")),
    ],
    'hauntWin': [
        ("Did the lady write down your time?",
         ("In invisible ink.", "Hold it up to the moon.")),
        ("You've woken the whole house!",
         ("Should I say sorry?", "They're asking for an encore.")),
    ],
    'hauntPerfect': [
        ("Every coin and kite! You've earned a rest.",
         ("Is there a spare room?", "They're all occupied. Technically.")),
        ("A flawless run. The lady sends her love.",
         ("And a bag of sweets!", "Check the date on those.")),
    ],
}

DIRECTION = {
    "Moonlit Manor. The front door sticks.": (1.04, 2, 150),
    "Does she live here?": (.99, 3, 0, 208),
    "Well, she used to.": (.99, 3, 205),
    "Tell them I'm very brave.": (1.02, 4),
    "It said my name!": (.97, 4),
    "Duck anyway.": (.96, 1),
    "In invisible ink.": (1.01, 2),
    "I heard three boos.": (.98, 4),
    "That's your own tail.": (1.01, 3),
    "Follow the screaming!": (1.03, 3),
    "They're all occupied. Technically.": (1.04, 3, 185),
}
