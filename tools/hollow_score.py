"""Lanterns Underfoot, the Sporelight Hollow theme.

Run python tools/hollow_score.py to synthesize both stems from scratch.
The music is in 6/8 with two dotted-quarter beats at 96 bpm per measure.
The clock below counts eighths. Reuse the Bay mixer, not its arrangements.
"""
from functools import lru_cache

import numpy as np

if __package__:
    from . import score
else:
    import score


EIGHTH = 60 / (3 * 96)
BARS = 48
assert round(BARS * 6 * EIGHTH * score.RATE) == score.LENGTH
SEED = 46231
tau = 2 * np.pi
rand = score.uniform


# Root, alternate bass, and an open upper voicing.
HARMONY = {
    "Bm":  "B1 F#2 F#3 B3 C#4 D4",
    "G":   "G2 D2 G3 B3 D4 F#4",
    "Em":  "E2 B2 G3 B3 D4 E4",
    "F#m": "F#2 C#3 F#3 A3 C#4 E4",
    "D/A": "A2 D2 F#3 A3 D4 E4",
    "F#":  "F#2 C#3 F#3 A#3 C#4 E4",
    "A":   "A2 E2 G3 A3 C#4 E4",
    "D":   "D2 A2 F#3 A3 D4 F#4",
    "D/F#":"F#2 A2 F#3 A3 D4 E4",
    "B":   "B1 F#2 F#3 A3 B3 D#4",
    "C":   "C2 G2 G3 B3 C4 E4",
}
CHANGES = (
    "Bm G Em F#m Bm D/A G F# "
    "G A D Bm Em D/F# G F# "
    "Bm G Em F#m Bm D/A G F# "
    "Em Bm C Bm Em B G A "
    "G A D Bm Em D/F# G F# "
    "Bm G Em F#m G D/F# Em F#"
).split()

# One token per eighth. Rests leave gaps for echoes and little answering runs.
VERSE = [
    "F#4 _ D4 E4 _ F#4", "B4 _ _ . A4 F#4",
    "G4 _ B4 D5 C#5 B4", "A4 _ _ . F#4 A4",
    "B4 _ _ F#4 _ D5", "C#5 _ B4 A4 _ F#4",
    "G4 _ E4 D4 F#4 E4", "C#4 _ _ . E4 F#4",
]
REFRAIN = [
    "D5 _ _ B4 _ A4", "C#5 _ A4 E5 _ C#5",
    "F#5 _ _ E5 D5 A4", "B4 _ _ _ . A4",
    "G4 _ B4 E5 _ D5", "C#5 _ B4 A4 _ F#4",
    "B4 A4 G4 D5 _ B4", "A#4 _ _ . E4 F#4",
]
MELODY = [
    *VERSE, *REFRAIN,
    *VERSE[:4],
    "B4 _ D5 F#5 _ E5", "D5 _ A4 F#4 _ D4",
    "G4 _ B4 D5 _ C#5", "A#4 _ _ _ . B4",
    "E5 _ _ _ D5 B4", "F#4 _ _ . B4 D5",
    "E5 _ _ G5 _ E5", "D5 _ _ . B4 D5",
    "E5 _ _ B4 D5 E5", "D#5 _ _ B4 _ F#4",
    "G4 B4 D5 E5 _ D5", "C#5 _ _ . A4 C#5",
    *REFRAIN[:6],
    "G4 B4 D5 G5 _ F#5", "E5 _ C#5 A#4 _ F#4",
    *VERSE[:4],
    "B4 _ D5 E5 D5 B4", "A4 _ F#4 D4 _ F#4",
    "E4 G4 B4 D5 _ B4", "A#4 _ C#5 F#4 _ .",
]


@lru_cache(maxsize=384)
def instrument(name, pitch, duration, variation):
    """A small pit orchestra and some unusual percussion."""
    f = 440 * 2 ** ((pitch - 69 + rand(-.035, .035)) / 12)
    t = score.time(duration + {"glass": .81, "wood": .25}.get(name, .135))
    p = tau * f * t
    if name == "reed":
        # Closed bore, mostly odd harmonics. Vary the pressure and throat
        # shape with articulation to avoid a static square-wave tone.
        air = score.band(t, 2650, 3750)
        swell = np.sin(tau * rand(4.7, 5.5) * t) * np.minimum(1, t * 3.4)
        drift = .004 * swell + .035 * air - .05 * np.exp(-t * 50)
        q = p + tau * f * np.cumsum(drift) / score.RATE
        edge = rand(.82, 1.11) * np.exp(-t * 1.05) * np.clip(460/f, .59, 1.49)
        y = .85*np.sin(q) + .13*np.sin(2*q) + .031*air
        y += edge*(.41*np.sin(3*q) + .15*np.sin(5*q) + .056*np.sin(7*q))
        y += .119 * air * np.exp(-t * 55)
        y *= 1 + .062 * swell + .103*np.exp(-t*16)
        return y * score.swell(t, .031, duration, .082)
    if name in ("wood", "glass"):
        # Bar over a resonator. The wooden bars have a tuned double octave,
        # the celesta's upper modes ring farther away from the fundamental.
        wood = name == "wood"
        ratios = [1, .994, 4.01, 9.91] if wood else [1, 1.003, 2.013, 5.49, 10.8]
        levels = [.84, .29, .49, .18] if wood else [.71, .31, .26, .41, .09]
        damp = [6.2, 8, 25, 49] if wood else [2.35, 3.2, 5.5, 11, 29]
        y = np.zeros_like(t)
        for ratio, level, k in zip(ratios, levels, damp):
            if ratio*f < score.RATE*.46:
                y += level*np.sin(p*ratio)*np.exp(-k*t)
        y += (.23 if wood else .107) * score.band(t, 1880, 2450)*np.exp(-t*159)
        return y * score.swell(t, .002, duration, .22 if wood else .8)
    if name == "crystal":
        # Sustained bowed glass with a slow beat between near-coincident modes.
        q = p + .23*np.sin(tau*rand(2.3, 3.7)*t)
        y = .7*np.sin(q) + .46*np.sin(q*1.003 + .64) + .14*np.sin(2.71*q)
        y += .044*np.sin(5.3*q) + .027*score.band(t, 5200, 5510)
        return y * score.swell(t, .43, duration, .128)
    if name == "bow":
        # Detached strokes of a small string section.
        y = .061 * score.band(t, 3330, 3980) * np.exp(-t * 22)
        for ratio in (.993, 1.002, 1.006):
            q = p*ratio + rand(-1, 1) + .18*np.sin(t*34) - .21*np.exp(-t*75)
            y += .32*(np.sin(q) + .55*np.sin(2*q) + .26*np.sin(3*q))
            y += .085*(np.sin(4*q) + .47*np.sin(6*q))
        return y * score.swell(t, .03, duration, .12) * np.exp(-t*2.9)
    if name == "skin":
        # Dampened hand drum: bent membrane modes and fingers arriving a
        # moment after the palm. Different-sized drums share the model.
        q = p + tau*(.59*(1-np.exp(-t*82)) + .36*(1-np.exp(-t*398)))
        y = np.sin(q) + .53*np.sin(1.59*q)*np.exp(-t*7)
        y += .32*np.sin(2.14*q)*np.exp(-t*26) + .22*np.sin(2.73*q)*np.exp(-t*36)
        y += .41*score.band(t, 1270, 1690)*np.exp(-t*99)
        y += .23*score.band(t, 3110, 3280)*np.exp(-abs(t-.016)*228)
        return np.tanh(y)*np.exp(-t*(9 + f*.055))*score.swell(t, .001, duration, .12)
    raise KeyError(name)


class Hollow(score.Stem):
    """Write eighth-note events to the circular stereo bus."""
    def put(self, at, name, pitch, length, gain, pan=0):
        wet, echo = {
            "reed": (.41, .16), "wood": (.4, .24), "glass": (.54, .29),
            "bow": (.32, .05), "skin": (.25, .05), "bass": (.08, 0),
            "guitar": (.31, .22), "pad": (.53, .06), "flute": (.47, .19),
            "crystal": (.81, .38),
        }[name]
        synth = score.voice if name in ("bass", "guitar", "pad", "flute") else instrument
        audio = synth(name, pitch, round(length*EIGHTH, 3), score.rng.integers(3))
        self.event(at*EIGHTH/score.BEAT, audio, gain, pan, wet, echo)

    def hit_at(self, at, name, gain, pan=0):
        self.hit(at*EIGHTH/score.BEAT, name, gain, pan)

    def mix(self):
        # Two subtly different cavern responses. Longer shadows of an event
        # arrive softer, more diffuse and darker than the first reflections.
        tap = np.roll(self.tap[::-1], round(2*EIGHTH*score.RATE), axis=1)
        out = self.dry + tap + .42*np.roll(tap[::-1], round(3*EIGHTH*score.RATE), axis=1)
        t = score.time(2.38)
        for ear in (0, 1):
            ir = (score.band(t, 1090, 2640)*np.exp(-t*3.3) +
                  .85*score.band(t, 5120, 4730)*np.exp(-t*6.8))
            ir *= np.clip((t-.032)*28, 0, 1)
            ir *= .57 / np.linalg.norm(ir)
            for delay, level in ((32,.35), (43,-.22), (59,.19), (112,.16), (165,-.11)):
                ir[round((delay+rand(-6, 6))*score.RATE/1000)] += level
            source = self.room[ear] + .23*self.room[1-ear] + .42*tap[ear]
            out[ear] += np.fft.irfft(np.fft.rfft(source)*np.fft.rfft(ir, n=score.LENGTH))
        return out


def melody(main, bloom):
    for bar, phrase in enumerate(MELODY):
        notes = phrase.split()
        assert len(notes) == 6
        for i, key in enumerate(notes):
            if key in ("_", "."):
                continue
            size = 1
            while i+size < 6 and notes[i+size] == "_":
                size += 1
            duration = size - .18
            at = bar*6 + i
            pitch = score.note(key)
            g = (1 if i % 3 == 0 else .9) * (1 if size >= 2 else .93)
            if 16 <= bar < 24:
                main.put(at, "wood", pitch, duration, .53*g, .19)
                main.put(at, "glass", pitch, duration, .37*g, -.28)
                main.put(at, "reed", pitch - 12, duration, .274*g, -.09)
            elif 24 <= bar < 32:
                main.put(at, "flute", pitch, duration, .41*g, -.12)
                main.put(at, "glass", pitch-12, duration, .32*g, .4)
            else:
                if bar < 8 or bar >= 40:
                    main.put(at, "reed", pitch-12, duration, .359*g, -.08)
                    main.put(at, "wood", pitch, duration, .526*g, .28)
                    main.put(at, "glass", pitch, duration, .228*g, -.31)
                else:
                    main.put(at, "reed", pitch, duration, .392*g, -.05)
                    main.put(at, "glass", pitch, duration, .255*g, .32)
            if size >= 2:
                bloom.put(at, "glass", pitch+12, 1.4, .21*g, -.43)
            if 32 <= bar < 40 or bar >= 44:
                main.put(at, "bow", pitch-12, duration, .21*g, -.27)
    for bar, reply in {
        1: "D5 B4 F#4", 3: "E5 C#5 A4", 7: "C#5 A#4 F#4",
        11: "F#5 D5 B4", 15: "F#4 A#4 C#5", 17: "D5 F#5 A5",
        19: "A4 C#5 E5", 23: "A#4 C#5 E5", 25: "B4 D5 F#5",
        27: "F#5 D5 B4", 31: "C#5 E5 A5", 35: "F#5 D5 B4", 41: "D5 F#5 A5",
        43: "E5 C#5 A4", 47: "F#5 C#5 A#4",
    }.items():
        for i, n in enumerate(score.chord(reply)):
            at = bar*6 + 2.5 + .5*i
            main.put(at, "glass", n, .83, .258 - i*.022, -.64)
    # Held common tones drift in above the melody, spanning chord changes.
    for bar, n in [(0, "B5"), (4, "F#5"), (8, "E5"), (12, "B5"), (16, "B5"),
                   (20, "F#5"), (24, "B5"), (26, "E5"), (30, "A5"), (34, "F#5"),
                   (40, "B5"), (44, "D5")]:
        main.put(bar*6, "crystal", score.note(n), 10, .071, .63 if bar%8 else -.56)


def accompaniment(main, bloom, bar):
    at = bar*6
    base, alt, *keys = score.chord(HARMONY[CHANGES[bar]])
    nxt = score.note(HARMONY[CHANGES[(bar+1) % BARS]].split()[0])
    bridge = 24 <= bar < 32
    # A loping bass walks into the next chord every other bar.
    approach = nxt+1 if base > nxt else nxt-1
    line = [(0, base, 1.73, .79), (2, alt, .67, .49), (3, base+12, 1.23, .56),
            (5, approach if bar%2 else alt, .78, .52)]
    if bar%4 == 2:
        line = [(0, base, 1.33, .75), (1.5, alt, 1.21, .48),
                (3, base, 1.61, .68), (5, alt, .77, .59)]
    for pos, pitch, length, g in line:
        main.put(at+pos, "bass", pitch, length, g)
    # The plucked line alternates 3+3 and 2+2+2 accents under sustained strings.
    for i, key in enumerate(keys):
        if i != 2 or CHANGES[bar] != "Bm":
            main.put(at+i*.023, "pad", key, 5.28, .121 if bridge else .089, (-1)**i*.73)
    for pos, idx in enumerate([0, 2, 1, 3, 2, 1] if bar%2 else [1, 0, 2, 1, 3, 2]):
        p = keys[idx]
        if pos in (0, 3) or not bridge:
            main.put(at+pos, "wood", p, .86, .273 if pos%3 == 0 else .154, -.57)
        main.put(at+pos+.042, "guitar", p, .94, .171, .63)
        bloom.put(at+pos+.5, "guitar", p+12, .64, .225, .51)
    for pos in ([1, 3, 5] if bar%2 else [0, 2, 4.5]):
        for i, key in enumerate(keys[:3]):
            bloom.put(at+pos, "bow", key, .73, .182, -.63+i*.36)


def percussion(main, bloom, bar):
    at = 6*bar
    quiet = 24 <= bar < 28
    for pos in [0, 3]:
        if not quiet or pos == 0:
            main.hit_at(at+pos, "kick", .905 if pos == 0 else .72)
        bloom.hit_at(at+pos+2, "kick", .52)
        bloom.hit_at(at+pos+1, "hat", .107, -.42)
        bloom.hit_at(at+pos+2, "open", .106, .21)
    for pos in range(6):
        main.hit_at(at+pos-.098, "shake", .137 if pos%3 == 2 else .076, .53)
        bloom.hit_at(at+pos+.398, "shake", .089, -.53)
    if not quiet:
        main.put(at+3.018, "skin", 54, 1, .49, .09)
        main.hit_at(at+3.042, "rim", .26, -.13)
        main.hit_at(at+3.026, "snare", .264, .14)
    bloom.hit_at(at+3.01, "snare", .32, -.17)
    pattern = [(1, 64), (2.5, 60), (4, 57)] if bar%2 else [(1.5, 58), (2, 62), (5, 54)]
    for pos, pitch in pattern:
        main.put(at+pos, "skin", pitch, .93, .273, -.44 if pitch > 59 else .36)
    if bar % 8 == 0:
        main.hit_at(at, "splash", .155, -.32)
    if bar % 8 == 7:
        for i, pitch in enumerate([64, 60, 57, 52]):
            main.put(at+4+i*.5, "skin", pitch, 1.12, .29+.07*i, -.45+.29*i)
        main.hit_at(at+5.49, "tom", .52, .34)
    elif bar%4 == 3:
        main.hit_at(at+4.5, "tip", .22, -.42)
        main.hit_at(at+5.51, "low", .39, .23)


def render():
    assert len(CHANGES) == len(MELODY) == BARS
    score.rng.bit_generator.state = np.random.default_rng(SEED).bit_generator.state
    for synth in (score.voice, score.drum, instrument):
        synth.cache_clear()
    score.BANK.mkdir(exist_ok=True)
    main, bloom = Hollow(), Hollow()
    melody(main, bloom)
    for bar in range(BARS):
        accompaniment(main, bloom, bar)
        percussion(main, bloom, bar)
    score.save(main, "hollow", -16.8)
    score.save(bloom, "bloom", -22)


if __name__ == "__main__":
    render()
