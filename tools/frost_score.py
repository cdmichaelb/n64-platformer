"""Ribbons of Snow, the original Frostbell Pass skating waltz.

Forty 3/4 measures at 120 BPM. Both 60-second loops are generated here.
Run python tools/frost_score.py to rebuild the pair.
"""
from functools import lru_cache

import numpy as np

if __package__:
    from . import score
else:
    import score


RATE, TAU = score.RATE, score.TAU
U = score.uniform
STEP = 60 / 120 / 2  # eighth note
SEED = 62393

# First two columns are the strong and weak bass notes. The four upper
# pitches keep their own moving inner voices through the changes.
CHORDS = {
    'D': 'D2 A2 F#3 A3 D4 F#4',
    'D6': 'D2 A2 F#3 A3 B3 D4',
    'A/C#': 'C#2 E2 E3 A3 C#4 E4',
    'G': 'G2 D2 G3 B3 D4 F#4',
    'G/B': 'B1 D2 G3 B3 D4 G4',
    'D/A': 'A2 D2 F#3 A3 D4 F#4',
    'Em': 'E2 B2 G3 B3 D4 E4',
    'D/F#': 'F#2 D2 F#3 A3 D4 E4',
    'G/A': 'A2 E2 G3 B3 D4 E4',
    'A': 'A2 E2 G3 A3 C#4 E4',
    'F#m': 'F#2 C#3 F#3 A3 C#4 E4',
    'B': 'B1 F#2 F#3 B3 D#4 F#4',
    'Bm': 'B1 F#2 F#3 B3 D4 F#4',
    'F#': 'F#2 C#3 F#3 A#3 C#4 E4',
    'Bb': 'Bb1 F2 F3 Bb3 D4 F4',
    'Gm': 'G2 D2 G3 Bb3 D4 G4',
    'C': 'C2 G2 G3 B3 C4 E4',
}
CHANGES = (
    'D A/C# G/B D/A Em D/F# G/A A '
    'G A F#m B Em D/F# A D '
    'D6 A/C# G/B D/A Em Bm G F# '
    'Bm F#m G D/F# Bb C G/A A '
    'D A/C# G/B D/A Em D/F# G/A A'
).split()
assert round(len(CHANGES)*6*STEP*RATE) == score.LENGTH

# Play a two-note pickup across the loop. Each token spans an eighth,
# an underscore sustains, and a dot releases the instrument for a breath.
SKATE = [
    "F#4 A4 D5 _ E5 D5", "C#5 _ A4 _ . F#4",
    "G4 A4 B4 D5 B4 A4", "F#4 _ _ . A4 F#4",
    "E4 G4 B4 _ C#5 B4", "A4 _ F#4 _ . A4",
    "B4 C#5 D5 . E5 _", "C#5 _ _ . D4 E4",
]
TUNE = [
    *SKATE,
    "B4 . B4 D5 E5 F#5", "E5 _ C#5 _ B4 C#5",
    "D5 _ E5 F#5 _ A5", "F#5 _ _ . A4 D#5",
    "E5 . E5 G5 F#5 E5", "F#5 _ D5 _ C#5 B4",
    "C#5 D5 E5 _ C#5 A4", "D5 _ _ . D4 E4",
    *SKATE[:4],
    "E4 G4 B4 _ D5 C#5", "B4 _ F#4 _ . D5",
    "B4 D5 G5 _ F#5 E5", "C#5 _ A#4 _ . F#4",
    "B4 _ _ C#5 D5 E5", "F#5 _ C#5 _ A4 F#4",
    "G4 _ _ A4 B4 C#5", "D5 _ A4 _ . F#4",
    "F4 A4 D5 _ E5 D5", "C5 E5 G5 _ E5 D5",
    "B4 D5 F#5 E5 D5 B4", "C#5 _ _ . D4 E4",
    *SKATE[:4],
    "E4 G4 B4 _ D5 B4", "A4 D5 F#5 _ . E5",
    "D5 E5 B4 _ A4 G4", "E4 _ _ . D4 E4",
]


@lru_cache(maxsize=640)
def instrument(name, midi, length, take):
    duration = STEP*length
    release = {'glass':1.23, 'ice':.86, 'bow':.32, 'harp':.5, 'pizz':.16}.get(name,.112)
    t = score.time(duration+release)
    f = 440*2**((midi-69+U(-.027,.027))/12)
    p = TAU*f*t
    if name == 'glass':
        # Paired glass bars with slow beating. Only the earliest part
        # of the note has the brittle impact and higher flexural modes.
        y = np.sin(p)+.44*np.sin(p*1.003)
        y += .29*np.sin(p*2.027)*np.exp(-t*3)+.21*np.sin(p*3.27)*np.exp(-t*5)
        y += .085*score.band(t,3910,2600)*np.exp(-t*73)
        return y*score.swell(t,.002,duration,release)*np.exp(-t*1.85)
    if name == 'ice':
        # Hammer on a steel tine. The resonator sustains the fundamental,
        # while the out-of-tune flexural partials die out much sooner.
        y = .13*score.band(t,2270,2810)*np.exp(-t*138)
        for ratio, amp, damping in [(1,.71,2.3),(1.004,.24,3.4),(2.008,.25,6),
                                    (3.996,.093,13),(5.42,.33,11),(8.58,.09,18)]:
            if ratio*f < RATE*.45:
                y += amp*np.sin(p*ratio+.17*np.sin(2.72*p)*np.exp(-t*45))*np.exp(-damping*t)
        return y*score.swell(t,.0028,duration,release)
    if name in ('pizz','harp','bass'):
        # A pizzicato player stops the string close to the bridge. Harp
        # strings ring freely with sympathetic near-unisons up top.
        pluck = U(.14,.28)
        decay = {'pizz':5.7,'harp':2.45,'bass':1.33}[name]
        q = p+.31*(1-np.exp(-t*93))
        y = .14*score.band(t,1030,1670)*np.exp(-t*117)
        for h in range(1,12):
            hp = h*q*(1+.000056*h*h)
            amp = 1.35*np.sin(h*np.pi*pluck)*np.exp(-t*decay*(.6+.35*h))/h**1.42
            y += np.sin(hp)*amp
            if name == 'harp':
                y += .35*np.sin(hp*1.0036)*amp
        if name == 'bass':
            y = np.tanh(y*1.47)+.33*np.sin(q)*np.exp(-t*1.5)
        return y*score.swell(t,.003,duration,release)
    if name == 'bow':
        # Listen to a desk of bowed strings from several metres away.
        # Small shifts of each bow's contact point vary harmonic balance.
        y = np.zeros_like(t)
        for ratio in (.992,.997,1.002,1.006):
            vib = np.sin(TAU*U(4.3,5.7)*t+U(0,TAU))
            q = p*ratio+U(0,TAU)+.0022*f*vib
            shape = U(.66,.95)
            y += np.sin(q)+shape*(.64*np.sin(2*q)+.47*np.sin(3*q)+.26*np.sin(4*q))
            y += .2*np.sin(5*q)+.09*np.sin(6*q)+.1*np.sin(7*q)
        y = .45*y+.047*score.band(t,2430,3800)
        return y*score.swell(t,min(duration*.42,.19),duration,release)
    # A little extra pressure before sustained vibrato starts.
    breath = score.band(t,2560,3720)
    vib = np.sin(TAU*U(4.9,5.8)*t)*np.clip(t*4.2,0,1)
    bend = (.0048*vib+.024*breath-.039*np.exp(-t*64))
    q = p+TAU*f*np.cumsum(bend)/RATE
    if name == 'pipe':
        edge = np.clip(540/f,.53,1.19)*(.89+.38*np.exp(-t*13))
        y = np.sin(q)+edge*(.28*np.sin(2*q)+.22*np.sin(3*q)+.052*np.sin(5*q))
        y += (.036+.13*np.exp(-t*39))*breath
        y *= 1+.077*vib+.104*np.exp(-t*19)
    elif name == 'horn':
        y = np.sin(q+(.37+.3*np.exp(-t*7))*np.sin(q))
        y += .54*np.sin(2*q)+.22*np.sin(3*q)+.081*np.sin(4*q)
        y += .32*np.sin(q*.994)+.043*breath*np.exp(-t*30)
    else:
        raise KeyError(name)
    return y*score.swell(t,.024 if name=='pipe' else .046,duration,release)


@lru_cache(maxsize=16)
def sleigh(take):
    # A shake sets several steel balls in motion. Their rebounds arrive
    # in clusters, with different pitches on either face of each bell.
    t = score.time(.38)
    y = .23*score.band(t,7700,5150)*np.exp(-abs(t-.028)*34)
    for f in (2610,3450,4050,5100,6470,7190):
        strike = U(.004,.032)
        for gain in (1,.64,.29):
            x = np.maximum(0,t-strike)
            p = TAU*f*U(.964,1.046)*x
            y += gain*(np.sin(p)+.51*np.sin(1.412*p)+.26*np.sin(p*2.09))*np.exp(-x*U(21,47))
            strike += U(.022,.064)
    return y*.22*score.swell(t,.004,.09,.287)


class Track(score.Stem):
    def play(self, at, name, midi, length, gain, pan=0):
        wet = dict(glass=.67, ice=.48, pipe=.42, bow=.5, horn=.43, pizz=.21, harp=.32, bass=.052)
        y = instrument(name,midi,length,score.rng.integers(3))
        self.event(at*STEP/score.BEAT,y,gain,pan,wet[name],.108 if name in ('ice','glass') else 0)

    def hit(self, at, name, gain, pan=0):
        if name == 'sleigh':
            self.event(at*STEP/score.BEAT,sleigh(score.rng.integers(16)),gain,pan,.24)
        else:
            super().hit(at*STEP/score.BEAT,name,gain,pan)

    def mix(self):
        # A diffuse alpine hall with reflections from the opposite side.
        # Loop the effect tails over the first notes of the next pass.
        delayed = np.roll(self.tap[::-1],round(1.5*STEP*RATE),axis=1)
        self.dry += delayed
        t = score.time(1.94)
        for i in (0,1):
            ir = score.band(t,1730,4380)*np.exp(-t*4.2)*np.clip((t-.035)*44,0,1)
            ir *= .51/np.linalg.norm(ir)
            for ms,gain in ((24,.34),(48,-.22),(71,.23),(102,.16)):
                ir[round((ms+U(-4,4))*.001*RATE)] += gain
            source = self.room[i]+.29*self.room[1-i]+delayed[i]
            self.dry[i] += np.fft.irfft(np.fft.rfft(source)*np.fft.rfft(ir,score.LENGTH))
        return self.dry


# A second player answers in the rests. The broken chords accelerate
# as the skater approaches the longer jumps.
ANSWERS = {
    1:"E5 A5 G5 E5",  3:"D5 F#5 A5 D6",  5:"A5 F#5 D5",
    7:"E5 C#5 A4 E4", 11:"F#4 B4 D#5 F#5", 15:"F#5 E5 D5 A4",
    17:"C#5 E5 A5 G5", 19:"A5 F#5 D5 F#5", 21:"B5 F#5 D5",
    23:"C#5 A#4 F#4 C#4", 27:"F#5 A5 D6", 31:"E5 C#5 A4 E4",
    33:"E5 A5 G5 E5", 35:"D5 F#5 A5 D6", 37:"A5 F#5 D5",
    39:"E5 A5 G5 E5",
}


# Bowed counterpoint glides across the short wind phrases. In the last
# eight bars the melody turns back while the strings keep climbing.
VIOLIN = {
     8:'D4 B3',  9:'A3 C#4', 10:'F#4 E4', 11:'D#4 F#4',
    12:'B3 G4', 13:'A4 F#4', 14:'E4 G4', 15:'F#4 D4',
    32:'D4 F#4', 33:'E4 C#4', 34:'D4 G4', 35:'A4 F#4',
    36:'B3 E4', 37:'F#4 A4', 38:'B4 D5', 39:'C#5 A4',
}
# Frost crystals catch the light before each new phrase.
FLICKS = {
     0:'D6 A5 F#5 D5',  7:'A4 C#5 E5 A5 C#6 E6',
    15:'D6 A5 F#5 D5', 23:'F#4 A#4 C#5 F#5 A#5 C#6',
    27:'A4 D5 F#5 A5 D6', 31:'A4 C#5 E5 A5 C#6 E6',
    39:'A5 E5 C#5 A4',
}


def melody(main, flurry, bar):
    at = bar*6
    if bar in VIOLIN:
        low, high = score.chord(VIOLIN[bar])
        flurry.play(at-.11,'bow',low,2.96,.29,-.32)
        flurry.play(at+2.86,'bow',high,2.89,.33,-.28)
    if bar in FLICKS:
        tones = score.chord(FLICKS[bar])
        for i,midi in enumerate(tones):
            start = at if bar==0 else at+6-len(tones)*.31
            weight = 1.1-.094*i if len(tones)==4 else .72+.057*i
            main.play(start+i*.31,'glass',midi,.68,.166*weight,-.67+.275*i)
    row = TUNE[bar].split()
    assert len(row) == 6
    for i,token in enumerate(row):
        if token in ('.','_'):
            continue
        size = 1
        while i+size<6 and row[i+size]=='_':
            size += 1
        pos = at+i+(.034 if i%2 else 0)
        pitch = score.note(token)
        dur = size-.176
        weight = (1.12 if i==0 else .92 if i%2 else 1)*(.96 if size==1 else 1.05)
        if 24<=bar<28:
            main.play(pos,'ice',pitch,size,.67*weight,.14)
            main.play(pos,'harp',pitch-12,size,.38*weight,-.25)
        else:
            main.play(pos,'pipe',pitch,dur,.545*weight,-.085)
            if bar<8 or bar>=28 or size>1:
                main.play(pos,'ice',pitch+12,min(size,1.4),.24*weight,.43)
            if 8<=bar<16 or bar>=32:
                main.play(pos,'horn',pitch-12,dur,.21*weight,.27)
            elif 16<=bar<24:
                main.play(pos,'harp',pitch,dur,.273*weight,.21)
        if size>1 or i==0:
            flurry.play(pos,'ice',pitch,min(size,1.76),.25*weight,-.57)
    if bar in ANSWERS:
        for i,midi in enumerate(score.chord(ANSWERS[bar])):
            pos = at+2.5+i*.5
            main.play(pos,'glass',midi,.84,.228-.025*i,-.61+.22*i)
            flurry.play(pos,'harp',midi-12,.61,.29,.53)


def backing(main, flurry, bar):
    at = 6*bar
    root, fifth, *ch = score.chord(CHORDS[CHANGES[bar]])
    nxt = score.note(CHORDS[CHANGES[(bar+1)%len(CHANGES)]].split()[0])
    quiet = 24<=bar<28
    chorus = 8<=bar<16 or bar>=32
    # The bass arrives a little before the upper strings. Walk or jump
    # into the next downbeat as each pair of measures finishes.
    main.play(at,'bass',root,2.84 if quiet else 1.77,.72)
    if not quiet:
        main.play(at+3.02,'bass',fifth,.78,.46)
        if bar%2 or chorus:
            passing = nxt-1 if nxt>root else nxt+1
            main.play(at+5,'bass',passing if bar%2 else root+12,.66,.404)
    for i,midi in enumerate(ch):
        if chorus or 22<=bar<32:
            main.play(at-.14,'bow',midi,5.84,.146,.74 if i%2 else -.77)
        elif i<3:
            main.play(at+.33,'bow',midi,4.91,.108,-.64 if i%2 else .62)
        if not quiet:
            for pos in (2,4):
                main.play(at+pos-.03+.015*i,'pizz',midi,.68,
                          (.256 if pos==2 else .199),-.54 if i%2 else .45)
    for i,index in enumerate((0,2,1,3,2,1) if bar%2 else (0,1,3,2,1,2)):
        gain = .28 if quiet else .142
        main.play(at+i,'harp',ch[index]+(12 if quiet or i in (3,5) else 0),1.29,gain,.61)
    # Energy part. Spiccato and answering horns leave the sustained
    # pitches of the wind melody audible when both parts are full up.
    for i,index in enumerate((0,2,3,1,2,0)):
        start = at+i
        flurry.play(start,'pizz',ch[index]+12,.73,.31,-.53)
        if not quiet and (i%2 or chorus):
            flurry.play(start+.5,'harp',ch[(index+2)%4]+12,.7,.187,.64)
    for i in (0,1,2):
        for pos in ([1,4] if bar%2==0 else [2,3.5]):
            flurry.play(at+pos,'horn',ch[i],.53,.146,.48-.09*i)


def rhythm(main, flurry, bar):
    at = bar*6
    soft = 24<=bar<28
    if bar%8==0:
        main.hit(at,'splash',.32 if not soft else .18,-.36)
    main.hit(at,'kick',.83 if not soft else .48)
    if not soft:
        main.hit(at+3,'kick',.55)
        main.hit(at+2.024,'snare',.212,.13)
        main.hit(at+4.044,'snare',.32,-.094)
        if bar%4==1:
            main.hit(at+5.52,'snare',.165,-.11)
    for j in range(6):
        accent = (1,.49,.8,.62,.74,.45)[j]
        if not soft or j%2==0:
            main.hit(at+j-.088,'sleigh',accent*(.211 if soft else .32),.52)
        if not soft:
            main.hit(at+j-.09,'shake',(.126 if j%2 else .062),-.52)
        flurry.hit(at+j+.388,'shake',.13 if j%2 else .096,-.52)
        if j%2:
            flurry.hit(at+j-.081,'sleigh',.182,-.33)
    flurry.hit(at+2.026,'snare',.28,.15)
    flurry.hit(at+4,'kick',.54)
    if bar%8==7:
        for i,kind in enumerate(('snare','tip','low','tom')):
            main.hit(at+4+i*.5,kind,.239+.078*i,-.6+.34*i)
    elif bar%4==3:
        main.hit(at+3.56,'tip',.18,.41)
        main.hit(at+5.54,'low',.22,.35)


def render():
    score.rng.bit_generator.state = np.random.default_rng(SEED).bit_generator.state
    sleigh.cache_clear()
    instrument.cache_clear()
    score.drum.cache_clear()
    score.BANK.mkdir(exist_ok=True)
    main, flurry = Track(), Track()
    for bar in range(len(CHANGES)):
        melody(main,flurry,bar)
        backing(main,flurry,bar)
        rhythm(main,flurry,bar)
    score.save(main, 'frost', -16.8)
    score.save(flurry, 'flurry', -22)


if __name__ == '__main__':
    render()
