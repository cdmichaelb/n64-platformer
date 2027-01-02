"""Final dialogue edits. Apply once to freshly assembled 24 kHz PCM.

Times are in milliseconds except for sample-accurate donor starts and
the marked pauses in Dispatch. Keep every clip in its original time slot.
All replacement syllables come from the same character in the same bank.
"""
import numpy as np


def polish(bank, samples, index):
    clips = {}

    def collect(node):
        if isinstance(node, dict):
            if "offset" in node:
                clips[node["text"]] = np.frombuffer(samples, "<i2", node["frames"], 2 * node["offset"])
            for item in node.values():
                collect(item)
        elif isinstance(node, list):
            for item in node:
                collect(item)

    collect(index)
    for text, (start, end) in RELEASES[bank].items():
        _release(clips[text], start, end)
    if bank == "dispatch":
        _dispatch(clips)
        _vowel(clips["Keep it on a short lead."], clips["Lovely snow angel. Bit deep."],
               1148, 1388, 51042, 31, 1.1)
    elif bank == "voyage":
        _patch(clips["Every coin and kite. Take a bow, Pip."], 1927, 2208,
               clips["Is the map upside down?"], 1397, release=32)
        _vowel(clips["We're leading it."], clips["Try to leave a few."],
               348, 590, 9575, 26, .92)
        # Make Gale's whisper audible in the setup and answer.
        for line, gain in [("Welcome to Coral Cathedral.", .68), ("The clams are asleep.", .8)]:
            clips[line][:] = np.rint(clips[line] * gain)
    elif bank == "secrets":
        _vowel(clips["Pip? We've got an entire archipelago to explore."], clips["Look at him go!"],
               2138, 2280, 18809, 26, .96)
        ending = clips["Look up, Gale. Count them."]
        _release(ending[:1050 * 24], 770, 820)
        _release(ending, 1760, 1811)


def _vowel(target, source, start, end, donor, overlap, gain):
    # Target times and fades in ms. The donor start is phase-matched in frames.
    part = target[start * 24:end * 24]
    wave = source[donor:donor + len(part)].astype(float) * gain
    fade = np.sin(np.linspace(0, np.pi / 2, overlap * 24)) ** 2
    wave[:len(fade)] = wave[:len(fade)] * fade + part[:len(fade)] * (1 - fade)
    wave[-len(fade):] = wave[-len(fade):] * (1 - fade) + part[-len(fade):] * fade
    part[:] = np.rint(wave)


def _release(samples, start, end):
    # End the release before the extra syllable. Preserve the scheduled length.
    part = samples[start * 24:end * 24]
    part[:] = np.rint(part * np.linspace(1, 0, len(part)))
    samples[end * 24:] = 0


def _patch(clip, start, end, source, ms, gain=1, fade=12, release=15):
    # Equal length sample replacement. Blend in both directions to keep both
    # the leading consonant and the following word in the original voice.
    x = clip[24*start:24*end]
    y = source[24*ms:24*ms+len(x)]
    mix = np.ones(len(x))
    mix[:fade*24] = np.linspace(0, 1, fade*24)
    mix[-release*24:] = np.linspace(1, 0, release*24)
    x[:] = np.rint(y*(gain*mix) + x*(1-mix))


# End each fade before the false consonant or vowel. For a mid-line
# release, leave the rest of the line alone from the marked pause onward.
PAUSES = {
    "Go on. I'm all ears.": (12700, 17400),
    "Much less splash.": (27500, None),
    "Did we leave the iron on?": (36500, None),
    "Bell rung! Now, where did we park the boat?": (13720, 17000),
    "You were. Yesterday.": (14400, 18300),
    "You'd need a seat.": (27200, None),
    "Yeah. More floor.": (8650, 15800),
    "Great. Where'd the road go?": (39600, None),
    "Two sugars?": (21000, None),
    "Move over, then.": (30200, None),
    "They're breaking in.": (29000, None),
    "Aren't we all?": (17600, None),
    "That's the ash.": (22600, None),
    "I'll put down skill.": (31500, None),
    "Clever chap.": (21000, None),
    "Fair enough.": (20200, None),
    "Ice cream.": (23000, None),
}


def _dispatch(clips):
    fade = np.cos(np.linspace(0, np.pi / 2, 1080)) ** 2
    for text, (end, resume) in PAUSES.items():
        clip = clips[text]
        release = clip[end - len(fade):end]
        release[:] = np.rint(release * fade)
        clip[end:resume] = 0

    # Pip's response calls out the emphasis on "should".
    line = clips["This bit should hold."]
    gain = np.interp(np.arange(len(line)), [11100, 14700, 19400, 22000], [.90, 1.32, 1.32, .71])
    line[:] = np.rint(line * gain)

    now = clips["There's a third one now."]
    # Keep the /b/ burst, then use Gale's /aʊ/ from "now".
    for line, start, end, donor in (
        ("Triple lift! Take a bow, Pip.", 1382, 1747, 1300),
        ("Take a very quick bow.", 1107, 1530, 1297),
        ("Three perfect lifts. Take a bow.", 1838, 2255, 1300),
        ("Five! Take a bow!", 953, 1370, 1300),
    ):
        _patch(clips[line], start, end, now, donor, fade=14, release=25)
        if not line.endswith("Pip."):
            _release(clips[line], end-59, end-25)

    # Pip says "live here" with a short i on Neon Overdrive.
    x = clips["Does she live here?"]
    x[480*24:1040*24] = x[560*24:1120*24].copy()
    _patch(x, 307, 512, clips["Take your time. I live here now."], 1295, fade=22, release=19)

    # Restore the "ny" glide from Pip's "hear you".
    x = clips["I thought it was a pinata!"]
    x[915*24:] = x[879*24:-36*24].copy()
    x[-240:] = np.rint(x[-240:]*np.linspace(1, 0, 240))
    _patch(x, 862, 932, clips["What? I can't hear you!"], 937, .96, fade=17, release=17)

    # Keep separate syllables for "Protect it", including a crisp final t.
    x = clips["Protect it."]
    _patch(x, 660, 986, clips["You'll need it."], 611, .91, fade=25, release=18)

    # Give Gale a short breath before the second word or punchline. Use only
    # the silence already available at the end of each take.
    for line, split, pause in (
        ("Protect it.", 493, 33),
        ("Duck. That's coming next.", 343, 48),
        ("Out of what? Icing?", 788, 61),
        ("Three, two, one. Sorry.", 1138, 59),
    ):
        x = clips[line]
        a, b = split*24, (split+pause)*24
        x[b:] = x[a:-pause*24].copy()
        x[a:b] = 0
        x[a-96:a] = np.rint(x[a-96:a]*np.linspace(1, 0, 96))
        x[b:b+96] = np.rint(x[b:b+96]*np.linspace(0, 1, 96))
        x[-240:] = np.rint(x[-240:]*np.linspace(1, 0, 240))


RELEASES = {
    'dispatch': {
        "Cheeky.": (540, 596),
        "Your keys.": (697, 758),
        "Did you see my keys?": (1155, 1220),
        "You skipped the rinse.": (1124, 1172),
        "Three dynasties.": (1118, 1174),
        "Pip, are you playing dead?": (1520, 1572),
        "What a view!": (610, 658),
        "Your mum did.": (1020, 1090),
        "It's at the top.": (905, 949),
        "That's a first.": (947, 982),
        "At least it's soft.": (1068, 1104),
        "With what, sticky tape?": (1500, 1544),
        "They noticed.": (956, 990),
        "Your first star, Pip!": (1330, 1369),
        "Still going up.": (1084, 1124),
        "It's just a flag, Pip.": (1407, 1445),
        "A nod will do.": (1120, 1180),
        "Fair point.": (843, 898),
        "I found the roof!": (756, 805),
        "The one in the middle.": (1219, 1270),
        "Put me on the map.": (830, 866),
        "I'll mark the map.": (1089, 1126),
        "The other way, Pip.": (1154, 1193),
        "I'm blending in.": (859, 889),
        "Do I count them all?": (927, 955),
        "Did it work?": (573, 610),
        "You got me here.": (761, 796),
        "Are you proud of me?": (983, 1021),
        "I found a bucket.": (851, 900),
        "Put that on a monument.": (1131, 1173),
        "What happened?": (661, 706),
        "A frog in my pocket.": (1172, 1214),
        "How do you tell them apart?": (1198, 1244),
        "I'm getting good at it.": (1072, 1116),
        "The wallpaper blinked.": (1065, 1107),
        "Like a belt?": (659, 706),
        "Get a bigger chart.": (849, 898),
        "What are we calling it?": (901, 947),
    },
    'secrets': {
        "Wake me up when we get there.": (1250, 1300),
        "Pip takes off!": (870, 941),
        "What a leap!": (750, 807),
        "There's the dash!": (888, 944),
        "What a burst!": (820, 864),
        "Cash on the move!": (1083, 1138),
        "Off the spring!": (925, 974),
        "He's caught it!": (801, 867),
        "Past the flag!": (928, 971),
        "Watch the sky!": (980, 1044),
        "Direct hit!": (899, 952),
        "Back in play!": (915, 968),
        "I need a bigger lung.": (1402, 1451),
        "Can I take a breath?": (1375, 1449),
        "Please. Walk a bit.": (1549, 1605),
        "How far to the bell?": (1491, 1552),
    },
    'voyage': {
        "Is he hungry?": (720, 760),
        "It's catching up.": (990, 1030),
        "Still with me, Pip?": (1295, 1335),
        "Follow the lights, Pip.": (1422, 1468),
        "They're quick.": (778, 838),
        "You're lighting up the whole canal.": (1710, 1767),
        "Where did you park?": (752, 793),
        "Can I comb them?": (784, 838),
        "Can I catch my breath?": (1034, 1083),
        "The green stone marks the royal path.": (2290, 2342),
        "Window or aisle?": (1244, 1304),
        "I'll turn you down a bit.": (1297, 1333),
        "Hold tight to that kite!": (1495, 1525),
        "You'll need a bigger pocket.": (1456, 1482),
        "Stand back.": (930, 976),
    },
}
