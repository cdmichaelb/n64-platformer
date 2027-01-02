"""Render the radio stories, patch exchanges, Gale Mode and the ending."""
import json
from voice_edits import polish

from dispatch import BANK, DIRECTION, RATE, READINGS, TOOLS, Reading, Studio, render


# Each scene plays in full, with the same three turns on every listen.
SPEAKERS = ('Gale', 'Pip', 'Gale')
STORIES = {
    'brass': (
        ("Is that my old foghorn?", Reading(1.01, 3, rise=164)),
        ("It's got two little teeth marks.", Reading(1.01, 3)),
        ("You were a very small fox.", Reading(1.01, 4)),
    ),
    'ferry': (
        ("Remember that ferry signal I taught you? How many blasts mean coming home?",
         Reading(1.08, -4, 155, 158)),
        ("Two. What does three mean?", Reading(.99, -2, 175, 187)),
        ("Your soup's getting cold.", Reading(.99, 2)),
    ),
    'snow': (
        ("First Snow! I stitched that kite on the last train up.", Reading(1.06, -3, 155, aside=.93)),
        ("Why's there a pocket in the tail?", Reading(1.02, 4, rise=177)),
        ("Oh. You weren't supposed to find that.", Reading(.94, 1, 155, aside=.81)),
    ),
    'pocket': (
        ("Did you look inside that pocket?", Reading(1.04, 4, rise=157)),
        ("There's a tiny scarf in here.", Reading(.99, 3)),
        ("The snowman at the station looked cold.", Reading(1.04, 2)),
    ),
    'wish': (
        ("Quick, make a wish before the candle goes out!", Reading(1.09, 4, 60)),
        ("I wish you could have a slice with me.", Reading(.98, 3)),
        ("Pip, you're supposed to keep it secret.", Reading(1.035, -1, 95, aside=.9)),
    ),
    'slice': (
        ("Check the little tin under the frosting.", Reading(1.04, 4)),
        ("Two forks? How did you know?", Reading(.975, 1, 165, 211)),
        ("You make the same wish every year.", Reading(1.005, 4)),
    ),
}


REACTIONS = {
    'meant': (
        ("Well, at least you got the kite.", Reading(1.04, 4, 120)),
        ("That was the important part.", Reading(1.01, -2)),
    ),
    'occupational': (
        ("I think it recognized you.", Reading(1.01, 4)),
        ("I'm taking this hat off.", Reading(1.03, 4)),
    ),
    'nap': (
        ("Pip? We've got an entire archipelago to explore.", Reading(1.04, -3, 195)),
        ("Wake me up when we get there.", Reading(.95, 2)),
    ),
}


# Two blasts mean "coming home" in the Bay radio story. Leave room in
# the film for the ferry to interrupt their goodbyes with a third.
ENDING = {
    'home': (
        ('Gale', "Sixteen islands. Clear skies all the way to Bellwind Bay.", Reading(1.02, 3, 220)),
        ('Pip', "Gale? Will you stay on the line?", Reading(.96, 4, 180, 171)),
        ('Gale', "You know the way home from here.", Reading(.97, 2)),
        ('Pip', "I knew the way out, too.", Reading(.92, 5, 112)),
        ('Gale', "Two blasts. Welcome home, Pip.", Reading(.94, 4, 230, aside=.97)),
        ('Pip', "Wait. What was the third one for?", Reading(1.015, -3, 163, 186)),
        ('Gale', "Your soup's getting cold.", Reading(.96, 2)),
    ),
    'festival': (
        ('Pip', "Look up, Gale. Count them.", Reading(.98, 2, 182)),
        ('Gale', "Seventy-two. Every last kite.", Reading(.94, -2, 235)),
        ('Pip', "Then who's flying that one?", Reading(.985, 4, rise=199)),
        ('Gale', "I thought I'd come along this time.", Reading(.97, 6)),
    ),
}


# Short calls leave room for the next move. The longer asides come in
# two sets as Gale runs out of steam over the course of the broadcast.
COMMENTARY = {
    'start': ("We're live from the starting line!", "Pip's at the line!"),
    'jump': ("Pip takes off!", "Up he goes!", "What a leap!"),
    'sail': ("A double!", "Jumps off thin air!", "He's still going up!"),
    'dash': ("There's the dash!", "What a burst!", "Look at him go!"),
    'ring': ("Another coin!", "Straight in the pocket!", "Cash on the move!", "Hear that jingle?"),
    'land': ("Sticks the landing!", "Both feet down!", "Textbook landing!"),
    'spring': ("Off the spring!", "What a bounce!"),
    'bloom': ("And up again!", "There's the lift!"),
    'boost': ("Full throttle!", "Pip hits the boost!"),
    'kite': ("He's caught it!", "One more kite!"),
    'flag': ("Past the flag!", "Checkpoint secured!"),
    'warning': ("Incoming!", "Watch the sky!"),
    'impact': ("That was close!", "Missed by a whisker!"),
    'crack': ("It's giving way!", "Mind your footing!"),
    'hit': ("Direct hit!", "Down goes Pip!"),
    'splash': ("Over the edge!", "He's gone out of bounds!"),
    'return': ("Back in play!", "Here he comes again!"),
    'win': ("He's done it! I can sit down.", "There's the bell! Water, please."),
    'winded': ("Do we get half time?", "I need a bigger lung.", "Can I take a breath?",
               "Where's my water?", "That's quite a pace."),
    'spent': ("Please. Walk a bit.", "Even my tongue hurts.", "Get me a chair.",
              "I need a substitute.", "How far to the bell?", "You call the next one."),
    'icing': ("Is it raining cupcakes?", "Incoming icing!"),
}

# Change the emphasis as Gale goes from calling the action to pleading
# for a rest. Keep room for the initial cheer before his victory asides.
CALLS = {
    "We're live from the starting line!": Reading(1.09, 2),
    "Pip's at the line!": Reading(1.085, 1),
    "Jumps off thin air!": Reading(1.095, 3),
    "He's still going up!": Reading(1.08, 2),
    "Another coin!": Reading(1.13, 1),
    "Hear that jingle?": Reading(1.08, 1, rise=171),
    "Both feet down!": Reading(1.16, 1),
    "Textbook landing!": Reading(1.075, 1),
    "Pip hits the boost!": Reading(1.16, 2),
    "One more kite!": Reading(1.085, 2),
    "Incoming!": Reading(1.06, 1),
    "Mind your footing!": Reading(1.15, 1),
    "Down goes Pip!": Reading(1.085, 1),
    "He's gone out of bounds!": Reading(1.125, 3),
    "He's done it! I can sit down.": Reading(1.055, 2, 170, aside=.75),
    "There's the bell! Water, please.": Reading(1.045, -2, 185, aside=.78),
    "Do we get half time?": Reading(1.035, -2, rise=173),
    "Where's my water?": Reading(1.025, -1),
    "That's quite a pace.": Reading(.99, 2),
    "Even my tongue hurts.": Reading(.955, -2),
    "Get me a chair.": Reading(.975, -1),
    "I need a substitute.": Reading(.96, 2),
    "You call the next one.": Reading(.92, 1),
    "Is it raining cupcakes?": Reading(1.08, 3, rise=183),
}


def main():
    (TOOLS / 'takes').mkdir(exist_ok=True)
    BANK.mkdir(exist_ok=True)
    studio = Studio(TOOLS)
    # Give Pip a little space between the two questions.
    READINGS["Two forks? How did you know?"] = "Two forks?! How did you know?"
    meta, samples = dict(rate=RATE), bytearray()

    def record(text, reading, speaker='Gale'):
        DIRECTION[text] = reading
        take = render(studio, text, speaker == 'Pip')
        clip = dict(text=text, offset=len(samples)//2, frames=len(take))
        samples.extend(take.tobytes())
        return clip

    for key, stories, speakers in [('clips', STORIES, SPEAKERS), ('reactions', REACTIONS, SPEAKERS[:2])]:
        clips = meta[key] = {}
        for story, turns in stories.items():
            clips[story] = []
            for speaker, (text, reading) in zip(speakers, turns, strict=True):
                clips[story].append(dict(speaker=speaker, **record(text, reading, speaker)))
    meta['commentary'] = {}
    for event, calls in COMMENTARY.items():
        lines = meta['commentary'][event] = []
        rate = {'winded': 1.03, 'spent': .935, 'win': 1.04}.get(event, 1.12)
        for text in calls:
            reading = Reading(rate, -1, 140 if '. ' in text or '! ' in text else 0,
                              155 if text.endswith('?') else 0, .81 if event == 'win' else 0)
            lines.append(record(text, CALLS.get(text, reading)))
    meta['ending'] = {
        scene: [dict(speaker=speaker, **record(text, reading, speaker))
                for speaker, text, reading in turns]
        for scene, turns in ENDING.items()
    }
    polish('secrets', samples, meta)
    (BANK / 'secrets.pcm').write_bytes(samples)
    (BANK / 'secrets.json').write_text(json.dumps(meta, indent=2)+'\n',
                                       encoding='utf-8', newline='\n')


if __name__ == '__main__':
    main()
