"""Render the ordered radio stories with the existing Pip and Gale voices."""
import json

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


def main():
    (TOOLS / 'takes').mkdir(exist_ok=True)
    BANK.mkdir(exist_ok=True)
    studio = Studio(TOOLS)
    # Give Pip a little space between the two questions.
    READINGS["Two forks? How did you know?"] = "Two forks?! How did you know?"
    clips, samples = {}, bytearray()
    for story, turns in STORIES.items():
        clips[story] = []
        for speaker, (text, reading) in zip(SPEAKERS, turns, strict=True):
            DIRECTION[text] = reading
            take = render(studio, text, speaker == 'Pip')
            clips[story].append(dict(speaker=speaker, text=text, offset=len(samples)//2, frames=len(take)))
            samples.extend(take.tobytes())
    (BANK / 'secrets.pcm').write_bytes(samples)
    (BANK / 'secrets.json').write_text(json.dumps(dict(rate=RATE, clips=clips), indent=2)+'\n',
                                       encoding='utf-8', newline='\n')


if __name__ == '__main__':
    main()
