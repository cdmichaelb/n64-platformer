"""Render Dispatch, Pip and the optional final retorts offline. See docs/audio.md for setup."""
import hashlib
import json
from pathlib import Path
import subprocess
import sys

import numpy as np
from typing import NamedTuple
from concurrent.futures import ThreadPoolExecutor
from prosody import Studio
import neon_dialogue
import frost_dialogue
import cinder_dialogue
import desert_dialogue
import jungle_dialogue
import cake_dialogue
import haunt_dialogue
import orbit_dialogue

ROOT = Path(__file__).resolve().parents[1]
TOOLS = ROOT / '.voice-tools'
BANK = ROOT / 'bank'
RATE = 24000
REVISION = hashlib.sha256((Path(__file__).with_name('prosody.py').read_bytes()
                           + Path(__file__).read_bytes())).hexdigest()

# Each call is followed by one or more tuples. Each tuple pairs Pip's reply
# with the dispatcher's matching final lines. Use this same text for captions.
LINES = {
    'bay': [
        ("One parcel. Several inconvenient islands.",
         ("Have we tried one island?", "We did. At low tide.", "It was one before the storm."),
         ("Right. I'll grow wings.", "You'll need a flight permit.", "Wings are a uniform violation.")),
        ("Morning, Pip. Mind the gaps.",
         ("Oh, you mean the ocean?", "It's a gap with fish.", "It's smaller on the map."),
         ("I was aiming for those.", "Your accuracy's been noted.", "Do try to miss.")),
        ("Lovely day for a delivery. Terrible day for bridges.",
         ("Next time, let's deliver a bridge.", "You're carrying it.", "Fine. First class or second?"),
         ("Great. I'll just walk on water.", "Splendid. I'll cancel the ferry.", "Mind the deep end.")),
    ],
    'hollow': [
        ("Sporelight Hollow. Everyone's on nights.",
         ("Nobody told my eyelids.", "They were closed when I called.", "I left them a note."),
         ("Perfect. I was sick of sleeping.", "I'll cancel your bed.", "Excellent. You're on tomorrow.")),
        ("Night shift, Pip. The mushrooms are expecting you.",
         ("Did they save me a seat?", "Yes. A toadstool.", "It's growing as we speak."),
         ("Nice. My first fan club.", "They meet in the dark.", "They've asked for a refund.")),
        ("Follow the lights. Most of them are friendly.",
         ("Sorry. Most of them?", "One's a train.", "Avoid the one with teeth."),
         ("Love those odds.", "So do the lights.", "I've backed the mushrooms.")),
    ],
    'dash': [
        ("Posthaste. Yes, precisely that.",
         ("I preferred regular mail.", "We've sold the donkey.")),
        ("Oh, we're doing express delivery!",
         ("Wow. You sound exhausted.", "I underlined it twice.")),
        ("I've just lost my hat.",
         ("Your hat's winning.", "It's after your job.")),
    ],
    'branch': [
        ("Ah, the branch office.",
         ("Been saving that one all night?", "Since it was a sapling.")),
        ("I'll log that as a bridge.",
         ("That's a stick with ambitions.", "It's applied for a post.")),
    ],
    'spring': [
        ("That's one way to skip the queue.",
         ("I'm the whole line!", "Then you're next.")),
        ("Ah. The scenic route.",
         ("Sure. If I open my eyes.", "I'll send you a postcard.")),
        ("Do we charge extra for altitude?",
         ("Do I get a raise?", "You're having it.")),
    ],
    'mushroom': [
        ("Forwarded by mushroom. How very modern.",
         ("Does it come with tracking?", "Yes. You're the little dot.")),
        ("Our third-best mushroom. Usually.",
         ("What happened to the first two?", "A rather good risotto.")),
        ("I ordered a lift. They sent a fungus.",
         ("Does it stop at my floor?", "Briefly. On the way down.")),
    ],
    'bloom': [
        ("Your connecting flight, sir.",
         ("I booked a window seat.", "We upgraded you to outside.")),
        ("And they said spores couldn't carry the post.",
         ("Great. They can take my shift.", "They've formed a union.")),
        ("Oh, good. The air's working.",
         ("Lucky me, I breathe that stuff.", "First lungful's complimentary.")),
    ],
    'chain': [
        ("Two connections. Both on time. Extraordinary.",
         ("Try to hide your shock.", "I've spilt very little tea.")),
        ("You made the connection! I owe someone a fiver.",
         ("You bet against me?", "Your gran set the odds.")),
    ],
    'flag': [
        ("I'll keep your place, Pip.",
         ("Could you run it instead?", "My headset won't reach.")),
        ("Right. I've put a pin in it.",
         ("Pointy end down, please.", "Now you tell me.")),
        ("Address confirmed. More or less.",
         ("Well, that's reassuring.", "I'll put you down as reassured.")),
    ],
    'kite': [
        ("A little something for the air mail.",
         ("Think it'll carry me?", "How heavy was your breakfast?")),
        ("Excellent catch. Can you do that with my hat?",
         ("Sure. What's the bounty?", "One slightly smaller hat.")),
        ("A kite! Just what the wind ordered.",
         ("Then the wind can sign for it.", "It initialled three counties.")),
    ],
    'sea': [
        ("The tide's signed for it.",
         ("Hope the ink's waterproof.", "Very. The paper isn't.")),
        ("Ah. Sea mail.",
         ("Hilarious. Towel, please.", "Allow three working days.")),
        ("The pier did end rather abruptly.",
         ("Love the advance warning.", "It left here on Tuesday.")),
    ],
    'pond': [
        ("The pond isn't a postbox.",
         ("Then why's my mail in it?", "I was hoping you'd know.")),
        ("I said mind the pond. Did I say that out loud?",
         ("About one splash too late.", "I'll backdate the warning.")),
        ("Well, the moss needed watering.",
         ("So I brought the whole pond.", "Do take the ducks back.")),
    ],
    'tide': [
        ("The sea's a repeat customer.",
         ("Great. Where's my tip?", "Here's one. Jump sooner.")),
        ("I think the tide knows you by name.",
         ("It calls me Bob.", "Only when you surface.")),
    ],
    'again': [
        ("Back so soon? The fish will be delighted.",
         ("I'm huge with the fish.", "They're selling little goggles.")),
        ("I've kept your towel warm.",
         ("Could've warmed the pond.", "I've only got one kettle.")),
        ("I'm putting you down for swimming lessons.",
         ("Let's start with floating.", "I'll lend you my armbands.")),
        ("We've had a lovely letter from the fish.",
         ("Was the ink running?", "Yes. Quite a good pace.")),
    ],
    'recovery': [
        ("There we are. I'll stand down the lifeboat.",
         ("Leave the engine running.", "I'll tell the man rowing.")),
        ("You did it! I'll give the fish your regards.",
         ("They've seen enough of me.", "They did mention that.")),
        ("I knew you'd make it. Eventually.",
         ("You almost made that sound nice.", "I'll try again. Eventually.")),
    ],
    'idle': [
        ("Take five. I'll blame the paperwork.",
         ("Make it ten. Double-sided.", "Take five on each side.")),
        ("If anyone asks, we're sorting.",
         ("Sorting out my priorities.", "Did the post make the list?")),
        ("Still quicker than the last chap.",
         ("Was he a stamp?", "He was attached to the job.")),
    ],
    'reverse': [
        ("Returning to sender?",
         ("I'm returning this route.", "Still got the original packaging?")),
        ("Did we leave the iron on?",
         ("Bold of you to assume I iron.", "I've seen your scarf. Fair.")),
    ],
    'cave': [
        ("Even the echo wants a receipt.",
         ("It can have a copy.", "Make that two. Two.")),
        ("Lovely acoustics. Dreadful parking.",
         ("Wait. You drove here?", "Yes. There's a road.")),
        ("No echo in here. In here.",
         ("Very convincing. Convincing.", "You're both on probation.")),
    ],
    'clean': [
        ("Flawless. I'll lodge a compliment.",
         ("I'll need that in writing.", "You'll be delivering it.")),
        ("Every last one. You've made the rest of us look bad.",
         ("Want me to trip?", "Just limp past the office.")),
    ],
    'haul': [
        ("All present and correct. Slightly damp.",
         ("My socks would like a word.", "Let them air their grievances.")),
        ("Every last one. Even the wet ones.",
         ("Those cost extra.", "Naturally. Water weight.")),
    ],
    'finishBay': [
        ("The whole bay heard that. Good.",
         ("What? I can't hear you!", "Pity. I did mention a bonus.")),
        ("Delivered! Now, where did we park the boat?",
         ("Wait. We had a boat?!", "Yes. You kept swimming past it.")),
    ],
    'finishHollow': [
        ("Night post delivered. Home for breakfast.",
         ("I'm billing you for pancakes.", "Syrup needs a second signature.")),
        ("That should wake the mushrooms.",
         ("Perfect. They owe me a lift.", "They've just gone back to bed.")),
    ],
}
# Separate pronunciation from the on-screen script.
READINGS = {
    "Sporelight Hollow. Everyone's on nights.": "Spore Light Hollow. Everyone's on nights.",
    "Posthaste. Yes, precisely that.": "Post haste. Yes, precisely that.",
}


class Reading(NamedTuple):
    rate: float = 1.03    # Tempo relative to the model's natural reading
    focus: int = 0        # Stressed word, one-based or counted from the end
    beat: int = 0         # Extra milliseconds at internal punctuation
    rise: int = 0         # Target Hz for a questioning turn, zero keeps the natural fall
    aside: float = 0      # Gain for a quieter second phrase


# Direction is tied to the actual sentence, independent of shuffle order.
DIRECTION = {
    "One parcel. Several inconvenient islands.": Reading(1.06, 3, 115, aside=.87),
    "Have we tried one island?": Reading(1.01, -2, rise=184),
    "We did. At low tide.": Reading(1.04, -2, 145, aside=.82),
    "Right. I'll grow wings.": Reading(.99, -1, 140, aside=.91),
    "Morning, Pip. Mind the gaps.": Reading(1.05, 3, 100),
    "Oh, you mean the ocean?": Reading(.99, -1, 45, 206),
    "It's a gap with fish.": Reading(1.02, 3),
    "I was aiming for those.": Reading(1.01, 3),
    "Lovely day for a delivery. Terrible day for bridges.": Reading(1.10, 6, 135, aside=.85),
    "Next time, let's deliver a bridge.": Reading(1.04, -1, 25),
    "Great. I'll just walk on water.": Reading(1.02, -3, 175, aside=.84),
    "Sporelight Hollow. Everyone's on nights.": Reading(1.08, -1, 105, aside=.95),
    "Nobody told my eyelids.": Reading(.985, -1),
    "Perfect. I was sick of sleeping.": Reading(1.01, -3, 150, aside=.83),
    "Night shift, Pip. The mushrooms are expecting you.": Reading(1.09, -4, 130),
    "Did they save me a seat?": Reading(1.025, 3, rise=204),
    "Nice. My first fan club.": Reading(1.005, 3, 125),
    "Yes. A toadstool.": Reading(1.025, -1, 160, aside=.90),
    "Follow the lights. Most of them are friendly.": Reading(1.08, 4, 145, aside=.89),
    "Sorry. Most of them?": Reading(.98, 2, 105, 195),
    "Love those odds.": Reading(.96, 1),
    "One's a train.": Reading(.985, -1),
    "Avoid the one with teeth.": Reading(1.065, -1),
    "Oh, we're doing express delivery!": Reading(1.08, -2, 25),
    "Wow. You sound exhausted.": Reading(1.02, -1, 120, aside=.85),
    "I've just lost my hat.": Reading(1.09, 3),
    "Your hat's winning.": Reading(.985, -1),
    "Ah, the branch office.": Reading(1.015, 3, 65),
    "Been saving that one all night?": Reading(1.045, -2, rise=174),
    "That's a stick with ambitions.": Reading(.99, 3),
    "I'm the whole line!": Reading(1.02, -2),
    "Sure. If I open my eyes.": Reading(1.005, -3, 150, aside=.88),
    "Do we charge extra for altitude?": Reading(1.055, 4, rise=158),
    "Do I get a raise?": Reading(1.0, 2, rise=205),
    "Forwarded by mushroom. How very modern.": Reading(1.05, -2, 135, aside=.89),
    "Does it come with tracking?": Reading(1.035, -1, rise=178),
    "Our third-best mushroom. Usually.": Reading(1.075, 2, 175, aside=.76),
    "What happened to the first two?": Reading(.98, -2, rise=139),
    "A rather good risotto.": Reading(1.04, 3),
    "I ordered a lift. They sent a fungus.": Reading(1.06, 4, 105, aside=.87),
    "Does it stop at my floor?": Reading(1.045, -2, rise=193),
    "Your connecting flight, sir.": Reading(1.05, 2, 30),
    "I booked a window seat.": Reading(1.02, -2),
    "We upgraded you to outside.": Reading(1.03, -1),
    "Great. They can take my shift.": Reading(1.055, -2, 105),
    "Oh, good. The air's working.": Reading(1.05, -2, 85, aside=.91),
    "Two connections. Both on time. Extraordinary.": Reading(1.09, 3, 105, aside=.94),
    "Try to hide your shock.": Reading(.99, 3),
    "I've spilt very little tea.": Reading(1.045, 3),
    "You made the connection! I owe someone a fiver.": Reading(1.10, 4, 145, aside=.78),
    "You bet against me?": Reading(.985, 2, rise=226),
    "Your gran set the odds.": Reading(1.025, 2),
    "Could you run it instead?": Reading(1.015, 2, rise=197),
    "Address confirmed. More or less.": Reading(1.055, -1, 180, aside=.75),
    "Well, that's reassuring.": Reading(.99, -1, 90),
    "Think it'll carry me?": Reading(1.02, -2, rise=199),
    "How heavy was your breakfast?": Reading(1.06, 2),
    "Excellent catch. Can you do that with my hat?": Reading(1.09, -2, 130, 157),
    "Sure. What's the bounty?": Reading(1.02, -1, 105),
    "A kite! Just what the wind ordered.": Reading(1.065, -2, 100, aside=.92),
    "Then the wind can sign for it.": Reading(1.04, -3),
    "Very. The paper isn't.": Reading(1.03, 3, 175, aside=.88),
    "Hilarious. Towel, please.": Reading(.975, 2, 170, aside=.85),
    "Love the advance warning.": Reading(1.015, 3),
    "The pond isn't a postbox.": Reading(1.06, -1),
    "Then why's my mail in it?": Reading(1.045, 2, rise=162),
    "I said mind the pond. Did I say that out loud?": Reading(1.11, -2, 170, 165, .88),
    "About one splash too late.": Reading(.985, 2),
    "Well, the moss needed watering.": Reading(1.075, 3, 50),
    "So I brought the whole pond.": Reading(1.05, -2),
    "Do take the ducks back.": Reading(1.02, -2),
    "The sea's a repeat customer.": Reading(1.035, -2),
    "Great. Where's my tip?": Reading(1.0, -2, 145, 164),
    "Here's one. Jump sooner.": Reading(1.03, -1, 185),
    "It calls me Bob.": Reading(.98, -1),
    "Back so soon? The fish will be delighted.": Reading(1.08, 3, 100, aside=.95),
    "Was the ink running?": Reading(1.02, 3, rise=192),
    "I knew you'd make it. Eventually.": Reading(1.06, 2, 210, aside=.70),
    "You almost made that sound nice.": Reading(.99, 2),
    "I'll try again. Eventually.": Reading(1.045, 3, 210, aside=.71),
    "Take five. I'll blame the paperwork.": Reading(1.025, -1, 115),
    "Make it ten. Double-sided.": Reading(.985, 3, 105, aside=.84),
    "Did the post make the list?": Reading(1.06, 3, rise=161),
    "Was he a stamp?": Reading(.985, -1, rise=202),
    "Returning to sender?": Reading(1.005, -1, rise=156),
    "Still got the original packaging?": Reading(1.07, -2, rise=157),
    "Did we leave the iron on?": Reading(1.05, -2, rise=177),
    "Lovely acoustics. Dreadful parking.": Reading(1.055, 3, 150, aside=.83),
    "Wait. You drove here?": Reading(.985, 3, 130, 215),
    "Yes. There's a road.": Reading(1.025, -1, 165, aside=.93),
    "No echo in here. In here.": Reading(1.04, 2, 205, aside=.60),
    "Very convincing. Convincing.": Reading(1.01, 2, 195, aside=.63),
    "Make that two. Two.": Reading(1.025, 3, 175, aside=.60),
    "Flawless. I'll lodge a compliment.": Reading(1.04, -1, 155),
    "Every last one. You've made the rest of us look bad.": Reading(1.105, 2, 125, aside=.92),
    "Want me to trip?": Reading(1.03, -1, rise=202),
    "All present and correct. Slightly damp.": Reading(1.05, -2, 195, aside=.82),
    "My socks would like a word.": Reading(1.015, 2),
    "Every last one. Even the wet ones.": Reading(1.06, -2, 135, aside=.84),
    "Those cost extra.": Reading(.98, -1),
    "The whole bay heard that. Good.": Reading(1.06, 2, 175, aside=.86),
    "What? I can't hear you!": Reading(.98, -2, 95),
    "Delivered! Now, where did we park the boat?": Reading(1.095, -1, 135, 139),
    "Wait. We had a boat?!": Reading(.96, 3, 120, 219),
    "Yes. You kept swimming past it.": Reading(1.06, 4, 135, aside=.90),
    "Night post delivered. Home for breakfast.": Reading(1.075, 4, 145),
    "I'm billing you for pancakes.": Reading(1.02, 2),
    "Perfect. They owe me a lift.": Reading(1.01, 3, 120),
}


for script in (neon_dialogue, frost_dialogue, cinder_dialogue, desert_dialogue,
               jungle_dialogue, cake_dialogue, haunt_dialogue, orbit_dialogue):
    LINES.update(script.LINES)
    DIRECTION.update({text: Reading(*args) for text, args in script.DIRECTION.items()})


def render(studio, text, pip):
    words = READINGS.get(text, text)
    default = Reading(1.01 if pip else 1.065, beat=75 if '. ' in words else 0)
    reading = DIRECTION.get(text, default)
    # A direction change invalidates its own take. Include the renderer
    # revision as well so editing the contour or pause logic drops old takes.
    key = hashlib.sha256(f'{REVISION}:{pip}:{reading}:{words}'.encode()).hexdigest()
    cache = TOOLS / 'takes' / (key + '.npy')
    if not cache.exists():
        if pip and '. ' in words:
            # Short interjections are separate reactions. Avoid joining a
            # final consonant ("Wait.") to the start of the next sentence.
            pickup, rest = words.split('. ', 1)
            focus = reading.focus
            if focus > 0:
                focus -= len(pickup.split())
            a = studio.deliver(pickup+'.', True, Reading(reading.rate))
            b = studio.deliver(rest, True, Reading(reading.rate, focus, rise=reading.rise))
            end = np.flatnonzero(abs(a) > .002)[-1] + 480
            start = max(0, np.flatnonzero(abs(b) > .002)[0] - 320)
            gap = np.zeros(24*reading.beat, 'f')
            take = np.concatenate((a[:end], gap, b[start:]*(reading.aside or 1.)))
        else:
            take = studio.deliver(words, pip, reading)
        np.save(cache, take)
    raw = np.load(cache)
    audible = np.flatnonzero(np.abs(raw) > .002)
    raw = raw[max(0, audible[0]-960):audible[-1]+1920]
    # Subtle presence lift and light levelling, followed by a peak ceiling.
    fx = ('highpass=f=84,equalizer=f=210:t=q:w=1:g=-1.4,equalizer=f=2600:t=q:w=1.1:g=1.2,'
          'acompressor=threshold=0.13:ratio=2.3:attack=6:release=105')
    if pip:
        # A little smaller and quicker than the voice over the radio.
        fx = f'asetrate=25560,aresample={RATE},' + fx
    out = subprocess.check_output(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(RATE),
                                   '-ac', '1', '-i', '-', '-af', fx, '-f', 'f32le', '-'],
                                  input=raw.astype('<f4').tobytes())
    a = np.frombuffer(out, '<f4').copy()
    level = np.sqrt(np.mean(a[:len(a)//1200*1200].reshape(-1, 1200)**2, axis=1))
    active = np.sqrt(np.mean(level[level > level.max()*.10]**2))
    a *= .151 / active
    a = .89 * np.tanh(a/.89)
    a[:96] *= np.linspace(0, 1, 96)
    a[-360:] *= np.linspace(1, 0, 360)
    return np.rint(a*32767).astype('<i2')


def main(lines, name):
    (TOOLS / 'takes').mkdir(exist_ok=True)
    BANK.mkdir(exist_ok=True)
    studio = Studio(TOOLS)
    jobs = {}
    with ThreadPoolExecutor(max_workers=3) as pool:
        for group in lines.values():
            for call, *answers in group:
                jobs[call] = pool.submit(render, studio, call, False)
                for pip, *endings in answers:
                    jobs[pip] = pool.submit(render, studio, pip, True)
                    for end in endings:
                        jobs[end] = pool.submit(render, studio, end, False)
        unused = (set(DIRECTION) | set(READINGS)) - jobs.keys()
        assert not unused, unused
    clips, samples = {}, bytearray()

    def take(text, is_pip):
        a = jobs[text].result()
        assert 0.45 < len(a)/RATE < (3.1 if is_pip else 4.2), text
        assert len(text) <= (40 if is_pip else 58), text
        info = dict(offset=len(samples)//2, frames=len(a), text=text)
        samples.extend(a.tobytes())
        return info

    for cue, takes in lines.items():
        clips[cue] = []
        for text, *answers in takes:
            assert answers, text
            clip = take(text, False)
            clip['replies'] = []
            for answer, *closers in answers:
                assert closers, answer
                reply = take(answer, True)
                reply['comebacks'] = [take(line, False) for line in closers]
                clip['replies'].append(reply)
            clips[cue].append(clip)
        print(cue, flush=True)
    (BANK/(name+'.pcm')).write_bytes(samples)
    (BANK/(name+'.json')).write_text(json.dumps(dict(rate=RATE, clips=clips), indent=2)+'\n',
                                    encoding='utf-8', newline='\n')
    replies = sum(len(line['replies']) for lines in clips.values() for line in lines)
    endings = sum(len(r['comebacks']) for group in clips.values() for line in group for r in line['replies'])
    print(sum(map(len, clips.values())), 'calls,', replies, 'replies,', endings, 'comebacks,',
          len(samples)/2/RATE, 'seconds')


if __name__ == '__main__':
    if '--voyage' in sys.argv:
        import voyage_dialogue
        DIRECTION = {text: Reading(*args) for text, args in voyage_dialogue.DIRECTION.items()}
        READINGS = {}
        main(voyage_dialogue.LINES, 'voyage')
    else:
        main(LINES, 'dispatch')
