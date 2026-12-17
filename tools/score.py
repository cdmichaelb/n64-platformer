"""Render 'Salt on the Wind', the Bellwind Bay stage theme. Requires NumPy.

The song is circular. Events (including pickups), ambience and dynamics all
wrap through the downbeat, so no game-side crossfade is needed. Both stems
run for 32 measures of 4/4 at 128 bpm. Always start them on the same sample.
"""
from functools import lru_cache
from pathlib import Path
import wave

import numpy as np


RATE = 32_000
BEAT = 60 / 128
BARS = 32
LENGTH = round(BARS * 4 * BEAT * RATE)
TAU = 2 * np.pi
BANK = Path(__file__).resolve().parents[1] / "bank"
SEED = 1833
rng = np.random.default_rng(SEED)
uniform = rng.uniform


def note(s):
    return 12 * (int(s[-1]) + 1) + dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)[s[0]] + s.count("#") - s.count("b")


def chord(s):
    return [note(n) for n in s.split()]


def time(seconds):
    return np.arange(round(seconds * RATE)) / RATE


def band(t, center, width):
    """Unit RMS Gaussian noise band with a specified half-power bandwidth."""
    f = np.fft.rfftfreq(len(t), 1 / RATE)
    white = np.fft.rfft(rng.normal(size=len(t)))
    y = np.fft.irfft(white * np.exp(-1.386 * ((f - center) / width) ** 2), n=len(t))
    return y / np.std(y)


def swell(t, attack, sustain, release):
    return np.interp(t, (0, attack * .4, attack, sustain, sustain + release), (0, .42, 1, 1, 0))


@lru_cache(maxsize=640)
def drum(name, variation):
    # Stretched membranes fall in pitch as the impact loses energy.
    f = uniform(.965, 1.035)
    if name == "kick":
        t = time(.46)
        p = TAU * (55*t + 2.7 * (1-np.exp(-t/.035)) + .86 * (1-np.exp(-t/.004)))
        y = np.sin(p) * np.exp(-t*10) + .37*np.sin(1.87*p)*np.exp(-t*25)
        y += .17 * band(t, 1550, 1800) * np.exp(-t*170)
        y = np.tanh(1.35*y)
    elif name in ("tom", "low", "tip", "rim"):
        t = time(.37)
        base = {"tom":126, "low":188, "tip":321, "rim":473}[name] * f
        p = TAU * (base*t + .43*(1-np.exp(-t/.005)))
        y = (.69*np.sin(p)*np.exp(-t*15) + .42*np.sin(1.59*p)*np.exp(-t*24)
             + .26*np.sin(2.15*p)*np.exp(-t*50))
        y += .29 * band(t, 1700, 2600) * np.exp(-t*170)
        if name == "rim":
            y = .64 * y * np.exp(-t*36) + .73 * np.sin(4.3*p) * np.exp(-t*77)
            y += .35 * np.sin(6.1*p) * np.exp(-t*122)
    elif name == "snare":
        t = time(.39)
        p = TAU * (186*f*t + .55*(1-np.exp(-t/.009)))
        y = (.76*np.sin(p) + .38*np.sin(1.61*p))*np.exp(-t*31)
        y += (.31*band(t, 2150, 2600) + .22*band(t, 5400, 3900)) * np.exp(-t*17)
        y += .18*band(t, 3900, 3300) * np.exp(-abs(t-.015)*235)
        y = np.tanh(y*1.25)
    elif name == "shake":
        t = time(.16)
        grains = rng.standard_normal(len(t))
        y = (.61 * band(t, 8800*f, 5200) + .26 * band(t, 5500*f, 2700))
        y *= np.clip(abs(grains), .1, 1.5) * np.exp(-abs(t-.024)*57)
    else:
        decay = {"splash":3.7, "hat":48, "open":14}[name]
        t = time(7/decay)
        y = .45*band(t, 7800, 6500) + .17*band(t, 3800*f, 3100)
        for freq in (3327, 4771, 5724, 7100, 8972, 12330):
            y += .07*np.sin(TAU*freq*f*t) * np.exp(-t*decay*.4)
        y *= np.exp(-t*decay)
    return y * np.minimum(1, t*1300) * np.minimum(1, (t[-1]-t)*50)


@lru_cache(maxsize=512)
def voice(name, midi, duration, variation):
    """All timbres are synthesized. duration is key-down time in seconds."""
    f = 440 * 2 ** ((midi - 69 + uniform(-.04, .04))/12)
    t = time(duration + {"piano":.58, "pad":.53, "pan":.49, "guitar":.26}.get(name, .14))
    p = TAU * f * t
    if name == "bass":
        # Muted electric, pitch settles quickly. Avoid the low E rumble.
        p = p + .37*(1-np.exp(-t*75))
        y = np.sin(p) + .5*np.sin(2*p)*np.exp(-t*4) + .26*np.sin(3.001*p)*np.exp(-t*7)
        y += (.16*np.sin(4.012*p) + .23*np.sin(6.01*p))*np.exp(-t*20)
        y += .075*band(t, 960, 1390)*np.exp(-t*80)
        return np.tanh(y*1.21)*np.exp(-t*1.5) * swell(t,.003, duration,.058)
    if name == "guitar":
        # Nylon strings, finger near bridge. Dispersion, wooden body modes,
        # and noise from the finger drawing across the upper strings.
        pos = uniform(.16, .24)
        y = np.zeros_like(t)
        for h in range(1, 11):
            w = np.sin(h*np.pi*pos) / h**1.35
            y += 1.36*w*np.cos(h*p*(1 + .000062*h*h)) * np.exp(-t*(3.8 + h*.91))
        y += .108 * band(t, 3410, 3890) * np.exp(-t*79)
        y += .058 * band(t, 391, 230) * np.exp(-t*44)
        return y * swell(t,.0018,duration,.233)
    if name == "piano":
        # Uneven hammer attack, tine and pickup nonlinearity.
        attack = uniform(.61,1.22)
        y = np.sin(p + attack*np.exp(-t*7)*np.sin(2.001*p)) + .13*np.sin(2*p)
        y += .17*np.sin(5.06*p)*np.exp(-t*9)
        y += .29*np.sin(1.004*p)
        return y * np.exp(-t*2.4) * swell(t, .004, duration, .54)
    if name == "pan":
        # Hammered tuned steel with its octave and fifth modes.
        q = p + .47 * (1-np.exp(-t/.007))
        y = .78*np.sin(q) + .29*np.sin(q*.995)
        y += .65*np.sin(2.006*q)*np.exp(-t*6) + .35*np.sin(3.01*q)*np.exp(-t*11)
        y += .29*np.sin(4.57*q)*np.exp(-t*18) + .17*band(t,1480,2100)*np.exp(-t*116)
        y += .21*np.sin(1.47*q)*np.exp(-t*9)
        return np.tanh(y) * np.exp(-t*4.8) * swell(t,.003,duration,.48)
    if name == "flute":
        # A wind player leans into long notes and adds vibrato. Slight pitch
        # scoop, jitter, embouchure turbulence and tongued attacks.
        wobble = np.sin(TAU*uniform(4.8,5.6)*t)
        vib = np.minimum(1,t*4.5)*wobble
        breath = band(t, 3170, 3900)
        q = p + TAU*f*np.cumsum(.0066*vib - .071*np.exp(-t*59) + .043*breath)/RATE
        y = np.sin(q + .21*np.sin(q))
        y += (.22*np.sin(2*q) + .14*np.sin(3*q+.3) + .061*np.sin(4*q))*(1.14-.43*t)
        y += (.037 + .113*np.exp(-t*35)) * breath + .04 * band(t, f*1.4, 470)
        y *= 1 + .072*vib + .14*np.exp(-t*14)
        return y * swell(t,.023,duration,.089)
    if name == "pad":
        # A small bowed section behind the bridge.
        y = np.zeros_like(t)
        for dt in (-.0081,-.0034,.0059,.0093):
            q = p*(1+dt) + .25*np.sin(TAU*uniform(4,6)*t) + uniform(0,TAU)
            y += np.sin(q+.43*np.sin(q)) + .16*np.sin(3*q) + .08*np.sin(5*q)
        return .4*y*swell(t,.24,duration,.52)
    if name == "brass":
        q = p - .41*(1-np.exp(-t*60))
        y = np.sin(q + (.37 + .27*np.exp(-t*6))*np.sin(q))
        y += .41*np.sin(2*q) + .24*np.sin(3*q) + .16*np.sin(4*q) + .08*np.sin(5*q)
        y += .29*np.sin(q*1.008) + .043*band(t,1830,2200)*np.exp(-t*25)
        return y * np.exp(-t*1.4) * swell(t,.031,duration,.122)
    raise KeyError(name)


class Stem:
    def __init__(self):
        self.dry = np.zeros((2, LENGTH))
        self.room = np.zeros_like(self.dry)
        self.tap = np.zeros_like(self.dry)

    def event(self, beat, y, gain, pan, room, tap=0, drift=.004):
        start = round(RATE * (beat*BEAT + uniform(-drift,drift))) % LENGTH
        amp = gain * uniform(.92, 1.06)
        xy = amp * np.sqrt(.5*np.array([1-pan, 1+pan]))[:,None] * y
        a = min(len(y), LENGTH - start)
        for buf, scale in ((self.dry, 1), (self.room, room), (self.tap,tap)):
            if scale:
                buf[:,start:start+a] += scale*xy[:,:a]
                if a < len(y):
                    buf[:,:len(y)-a] += scale*xy[:,a:]

    def hit(self, beat, name, gain, pan=0):
        wet = dict(kick=.035, shake=.13, hat=.09, open=.13).get(name, .26)
        self.event(beat, drum(name, rng.integers(6)), gain, pan, wet,
                   drift=.001 if name == "kick" else .005)

    def play(self, beat, name, pitch, beats, gain, pan=0):
        wet = dict(piano=.32, bass=.06, guitar=.22, pad=.45, flute=.37, pan=.38, brass=.31)[name]
        tap = dict(flute=.132, pan=.17, brass=.1, piano=.075).get(name, 0)
        y = voice(name, pitch, round(beats * BEAT, 3), rng.integers(3))
        self.event(beat, y, gain, pan, wet, tap)

    def mix(self):
        # Dotted-eighth echo plus circular stereo room convolution.
        tap = np.roll(self.tap[::-1], round(.75*BEAT*RATE), axis=1)
        self.dry += tap + .42*np.roll(tap[::-1], round(.75*BEAT*RATE), axis=1)
        t = time(1.38)
        for c in [0,1]:
            ir = band(t, 1730, 4020)*np.exp(-t*5.6)*np.clip((t-.024)*43,0,1)
            ir = ir / np.linalg.norm(ir) * .49
            for ms, gain in ((21,.38), (34,.26), (51,-.29), (77,.19)):
                ir[int((ms+uniform(-4,4))*.001*RATE)] += gain
            src = self.room[c] + .26*self.room[1-c] + .26*tap[c]
            self.dry[c] += np.fft.irfft(np.fft.rfft(src)*np.fft.rfft(ir,n=LENGTH))
        return self.dry


# Voicings are close at the top, with space below for bass and kick.
VOICES = {
    "D":  ("D2 A2", "F#3 A3 B3 E4"),
    "G":  ("G2 D3", "G3 B3 D4 F#4"),
    "Em": ("E2 B2", "G3 B3 D4 E4"),
    "A":  ("A2 E2", "G3 B3 C#4 F#4"),
    "F#m": ("F#2 C#3", "F#3 A3 C#4 E4"),
    "Bm": ("B2 F#2", "F#3 A3 B3 D4"),
    "Gm": ("G2 D3", "G3 Bb3 D4 E4"),
    "D/F#": ("F#2 A2", "F#3 A3 D4 E4"),
    "B":  ("B2 F#2", "F#3 A3 B3 D#4"),
}
CHANGES = ("D G Em A F#m Bm Em A "
           "D G Em A F#m Bm Em D "
           "G Gm D/F# B Em F#m G A "
           "D G F#m B Em F#m G A").split()

# One token per eighth note. Ties extend across bar lines.
HOOK = [
    "A4 _ F#4 E4 F#4 . . B4",
    "_ _ A4 F#4 E4 D4 _ .",
    "E4 G4 B4 D5 _ _ C#5 B4",
    "A4 _ _ _ . . E4 F#4",
    "A4 _ F#4 E4 F#4 A4 . B4",
    "_ _ D5 C#5 B4 A4 F#4 _",
    "G4 _ B4 _ A4 _ G4 E4",
    "A4 _ _ _ . . E4 F#4",
]
MELODY = HOOK + HOOK[:2] + [
    "E4 G4 B4 D5 _ _ E5 F#5",
    "E5 _ C#5 A4 _ . E4 F#4",
    *HOOK[4:6],
    "G4 _ B4 _ A4 _ C#5 _",
    "D5 _ _ _ . . E5 D5",
    "B4 _ _ _ . A4 B4 D5",
    "Bb4 _ _ _ . A4 G4 E4",
    "F#4 _ . A4 _ _ F#4 G4",
    "F#4 _ _ E4 D#4 _ B3 .",
    "E4 _ B4 . B4 A4 G4 _",
    "A4 _ C#5 . C#5 B4 A4 _",
    "B4 _ D5 E5 _ D5 B4 _",
    "C#5 _ _ _ . . E4 F#4",
    *HOOK[:3],
    "A4 _ _ _ . B4 D#5 F#5",
    "E5 _ B4 A4 B4 . G4 .",
    "A4 _ F#4 E4 F#4 _ A4 _",
    "B4 _ D5 E5 _ D5 B4 _",
    "C#5 _ _ _ . . E4 F#4",
]


def lead(main, lift):
    tune = " ".join(MELODY).split()
    assert len(tune) == BARS*8
    for i, n in enumerate(tune):
        if n in ("_", "."):
            continue
        bars, pos = divmod(i,8)
        size = 1
        while i+size<len(tune) and tune[i+size]=="_":
            size += 1
        dur = size*.5-.097
        pitch = note(n)
        at = i*.5 + (.024 if i%2 else 0)
        accent = (1 if size>=2 else .89) * (1.055 if i%2==0 else .98)
        if pos>=6 and bars%4==3:
            accent *= .88
        if bars in range(16,20):
            main.play(at,"piano",pitch,dur,.57*accent, .08)
            main.play(at,"pan",pitch,dur,.49*accent,-.18)
        else:
            main.play(at,"flute",pitch,dur,.48*accent,-.035)
            if bars in range(8,16) or bars >=24:
                main.play(at,"pan",pitch,dur,.25*accent,.45)
            if bars>=24 or (20<=bars<=23 and size>1):
                main.play(at,"piano",pitch-12,dur,.18,.09)
        if size>1 or bars%4==3:
            lift.play(at,"pan",pitch+12,min(dur,.76),.21,.37)

    # Little replies in the space the flautist leaves to take a breath.
    for bar, reply in {
        1:"F#5 E5 D5", 3:"A4 B4 C#5 E5", 5:"D5 F#5", 7:"E5 C#5 A4",
        9:"B4 D5 E5", 11:"A5 E5 C#5", 15:"A4 B4 D5 F#5",
        16:"D5 F#5 A5", 17:"D5 E5 G5", 18:"E5 F#5 A5", 19:"F#5 D#5 B4",
        23:"E5 C#5 A4", 27:"A4 B4 D#5", 31:"A4 B4 C#5 E5",
    }.items():
        for k, pitch in enumerate(chord(reply)):
            begin = 1.5 if bar%4==3 or 16<=bar<20 else 2.75
            at = bar*4+begin+k*.25
            main.play(at,"pan",pitch,.35,.229-.019*k,.65)
            main.play(at,"piano",pitch,.54,.118-.012*k,.46)


def rhythm(main, lift, bar):
    start = 4*bar
    pickup = bar % 8 == 7
    bridge = 16 <= bar < 20
    for beat, gain in [(0,1.0),(1.5,.63),(2,.88),(3.5,.64)]:
        if not (bridge and beat%1) and not (pickup and beat>2):
            main.hit(start+beat, "kick", gain)
    for beat in [1,3]:
        main.hit(start+beat+.014, "rim", .334,-.13)
        if not bridge:
            main.hit(start+beat+.021,"snare",.389 if beat==1 else .441,.036)
        lift.hit(start+beat+.013,"snare",.29, -.13)
    for j in range(8):
        at = start + j/2 + (.02 if j%2 else 0)
        main.hit(at-.043,"shake",.125 if j%2 else .077, .62)
        if not bridge:
            main.hit(at,"open" if j==7 and bar%2 else "hat",.137 if j%2 else .097,-.57)
        lift.hit(at+.245,"shake", .085, -.55)
        if j%2:
            lift.hit(at, "open", .113, .22)
            lift.hit(at-.02,"kick",.39)
    for p, name, gain in ([(.75,"tip",.173),(2.5,"low",.28),(3.25,"tip",.19)]
                          if bar%2 else [(.5,"low",.23),(1.75,"tip",.19),(2.75,"tip",.21)]):
        main.hit(start+p+.013,name,gain,.36 if name=="low" else .46)
    if bar%8 == 0:
        main.hit(start,"splash", .286, -.33)
    if pickup and bar%16==7:
        for i,name in enumerate(["snare","tip","low","tom"]):
            main.hit(start+3+i/4,name,.4+.08*i,-.34+.2*i)
    elif pickup:
        for i,name in enumerate(["tip","rim","low","tom"]):
            main.hit(start+2.75+i/4,name,.32+.1*i,.4-.2*i)
    elif bar%4 == 3:
        main.hit(start+3.77,"snare",.23,-.04)
    elif bar%2==1 and not bridge:
        main.hit(start+1.77,"snare",.12,.11)


def backing(main, lift, bar):
    start = 4*bar
    bass, harmony = map(chord, VOICES[CHANGES[bar]])
    bridge = 16 <= bar < 20
    half = list(map(chord, VOICES["A"])) if bar == 14 else (bass,harmony)
    nxt = note(VOICES[CHANGES[(bar+1)%BARS]][0].split()[0])
    passing = nxt - 1 if nxt>bass[0] else nxt+1
    line = [(0,bass[0],1.36,.76), (1.5,bass[1],.39,.57),
            (2,half[0][0],1.15,.71),(3.5,passing if bar%2 else half[0][1],.34,.54)]
    if bar%4==1:
        line = [(0,bass[0],.91,.76),(1.25,bass[0]+12,.17,.4),(1.5,bass[1],.42,.54),
                (2,bass[0],.73,.73),(3,bass[1],.18,.51),(3.5,passing,.32,.57)]
    if bar%8==7:
        line[-2:] = [(2,bass[0],.68,.72),(2.75,bass[0]+12,.24,.6),(3.5,bass[1],.33,.52)]
    for beat, key, dur, gain in line:
        main.play(start+beat, "bass", key, dur, gain)
    if not bridge:
        for i,beat in enumerate([0,.75,1.5,2.5,3.5] if bar%2==0 else [.5,1.5,2,2.75,3.5]):
            keys = harmony if beat<2 else half[1]
            bright = keys[1:] + [keys[0]+12]
            for k, pitch in enumerate(bright if i%2==0 else bright[::-1]):
                main.play(start+beat+k*.016, "guitar", pitch, .24 if i%2 else .48, .247, -.68)
    for beat in ([0,2.5] if bar!=14 else [0,2]):
        keys = harmony if beat<2 else half[1]
        for k, pitch in enumerate(keys):
            main.play(start+beat+.009*k,"piano",pitch,1.2,.134,.64)
    if 15 <= bar < 24 or bar >= 28:
        for i,pitch in enumerate(harmony):
            main.play(start, "pad", pitch, 3.84, .137, .76 if i%2 else -.76)
    # Additional activity at speed. Chord stabs and a rising arpeggio
    # alternate so that the lift has a contour against the main phrase.
    for beat in ([.5,1.5,3.5] if bar%2 == 0 else [.75,2.5]):
        keys = harmony if beat<2 else half[1]
        for i,pitch in enumerate(keys[1:]):
            lift.play(start+beat,"brass",pitch,.37,.137, -.54+.16*i)
    for i, idx in enumerate([0,2,1,3,2,1,3,2]):
        keys = harmony if i<4 else half[1]
        lift.play(start+i*.5,"guitar",keys[idx]+12,.35,.239,.47)


def save(stem, name, rms_db):
    mix = stem.mix()
    # Equalization and compression preserve loop continuity.
    freq = np.fft.rfftfreq(LENGTH,1/RATE)
    eq = np.interp(freq, [0,28,55,170,620,1600,3000,8000,13500,16000],
                   [0,.06,.92,.99,.86,1.01,1.19,1.32,.94,0])
    mix = np.fft.irfft(np.fft.rfft(mix)*eq)
    power = np.mean(mix**2,axis=0)
    # 65 ms average energy with a brief lookahead.
    box = np.zeros_like(power)
    box[:2080] = np.linspace(2,0,2080)/2080
    env = np.fft.irfft(np.fft.rfft(power)*np.fft.rfft(np.roll(box,-208)))
    mix *= (1+env/(1.2*np.mean(power)))**-.24
    target = 10**(rms_db/20)
    mix *= target / np.sqrt(np.mean(mix**2))
    mix = .82*np.tanh(mix/.82)
    print(f"{name}: peak {20*np.log10(np.max(abs(mix))):.2f} dBFS, "
          f"RMS {10*np.log10(np.mean(mix**2)):.2f} dBFS")
    with wave.open(str(BANK/f"{name}.wav"), "wb") as out:
        out.setparams((2,2,RATE,0,"NONE","NONE"))
        out.writeframes(np.rint(mix.T*32767).astype("<i2").tobytes())


def render():
    # Also reproduce the same output on repeated calls in the same process.
    rng.bit_generator.state = np.random.default_rng(SEED).bit_generator.state
    voice.cache_clear()
    drum.cache_clear()
    BANK.mkdir(exist_ok=True)
    main, lift = Stem(), Stem()
    lead(main,lift)
    for bar in range(BARS):
        rhythm(main,lift,bar)
        backing(main,lift,bar)
    save(main,"score",-16.8)
    save(lift,"lift",-22)


if __name__ == "__main__":
    render()
