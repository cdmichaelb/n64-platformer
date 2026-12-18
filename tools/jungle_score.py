"""Roots of the River, Canopy Falls. Render with python tools/jungle_score.py.

32 bars of 12/8 at 128 dotted quarters per minute. Both stems start on
the same beat, so the extra part can fade in anywhere along the course.
"""
from functools import lru_cache

import numpy as np

if __package__:
    from . import score
else:
    import score


# Bass pair, then the four notes shared by the marimba and thumb piano.
VOICES = {
    'Bm':   'B1 F#2 F#3 A3 B3 D4',
    'Em':   'E2 B2 G3 B3 D4 F#4',
    'A':    'A1 E2 G3 A3 C#4 E4',
    'D':    'D2 A2 F#3 A3 B3 D4',
    'G':    'G1 D2 G3 B3 D4 F#4',
    'F#m':  'F#2 C#3 F#3 A3 C#4 E4',
    'F#7':  'F#2 C#3 F#3 A#3 C#4 E4',
    'D/F#': 'F#2 A2 A3 B3 D4 F#4',
    'F#sus':'F#2 C#3 F#3 B3 C#4 E4',
}
CHANGES = (
    'Bm Em A D G F#m Em F#7 '
    'Bm Em A D Bm A G F#7 '
    'D G D/F# A D G Em F#7 '
    'Bm Em A D G Em F#sus F#7'
).split()

# A bar has twelve eighth notes. The ocarina answers the wooden bars
# in the open spaces, then the two players exchange parts.
CALL = [
    'B4 . D5 F#5 _ . E5 . D5 B4 _ .',
    'A4 _ G4 E4 _ . . . . . . .',
    'A4 . C#5 E5 _ . D5 . C#5 A4 _ .',
    'F#4 _ _ A4 _ . . . . D4 E4 F#4',
]
TUNE = [
    *CALL,
    'G4 . B4 D5 _ . E5 . D5 B4 _ .', 'C#5 _ A4 F#4 _ . . . . . . .',
    'E4 G4 B4 D5 _ . B4 . A4 G4 _ E4', 'F#4 _ _ _ . . . . . F#4 A4 A#4',
    *CALL,
    'F#4 . B4 D5 _ . F#5 . E5 D5 _ .', 'C#5 _ A4 E4 _ . . . . E4 F#4 A4',
    'B4 _ _ D5 _ _ E5 _ D5 B4 _ G4', 'A#4 _ _ _ . . . . . A#4 B4 C#5',
    # The bridge opens out in D major. Long notes hang over an ascending
    # bass figure until the drums bring the quicker triplets back.
    'D5 _ _ _ _ A4 B4 _ _ _ A4 F#4', 'G4 _ _ _ _ _ . . . . . .',
    'F#4 _ _ A4 _ _ D5 _ _ _ E5 D5', 'C#5 _ _ _ _ _ . . . A4 B4 C#5',
    'D5 _ _ F#5 _ _ E5 _ D5 A4 _ .', 'B4 _ _ _ _ D5 G5 _ _ F#5 E5 D5',
    'E5 _ _ D5 _ B4 G4 _ A4 B4 _ .', 'A#4 _ _ _ . . . . . F#4 A4 A#4',
    *CALL,
    'G4 . B4 D5 _ . G5 . F#5 D5 _ .', 'E5 _ D5 B4 _ . . . . A4 B4 D5',
    'E5 _ C#5 B4 _ . F#4 _ B4 C#5 _ B4', 'A#4 _ _ _ . . . . . F#4 A4 A#4',
]
REPLIES = {
    1:'G5 E5 B4 E5', 3:'F#5 D5 A4', 5:'C#5 A4 F#4 A4', 7:'E5 C#5 A#4',
    9:'E5 B4 G4 E4', 11:'D5 A4 F#4', 13:'E5 C#5 A4', 15:'A#4 C#5 E5',
    17:'G4 B4 D5 G5 D5 B4', 19:'A4 E5 C#5', 23:'E5 C#5 A#4',
    25:'G5 E5 B4 E5', 27:'F#5 D5 A4', 29:'E5 D5 B4', 31:'A#4 C#5 E5',
}


@lru_cache(maxsize=512)
def voice(name, key, beats, take):
    duration = beats*score.BEAT
    release = {'marimba':.37, 'ocarina':.093, 'kalimba':.58}[name]
    t = score.time(duration+release)
    f = 440*2**((key-69+score.uniform(-.024,.024))/12)
    p = score.TAU*f*t
    if name == 'ocarina':
        # An almost pure vessel tone. Scoop up to the note, with the
        # flutter of the player's breath delayed until the pitch settles.
        vibrato = np.sin(score.TAU*score.uniform(4.9,5.6)*t)*np.clip((t-.09)*5,0,1)
        breath = score.band(t,2760,3840)
        drift = .006*vibrato + .022*breath - .068*np.exp(-t*58)
        q = p+score.TAU*f*np.cumsum(drift)/score.RATE
        y = np.sin(q)+.098*np.sin(2*q)+.047*np.sin(3*q)
        y += breath*(.032+.128*np.exp(-t*39))
        return y*(1+.09*vibrato)*score.swell(t,.022,duration,release)
    if name == 'marimba':
        # Undercut the bar so its first overtone rings two octaves up.
        # The air column under the wood takes a few ms to speak.
        y = np.sin(p)*np.exp(-t*(3.2+f*.003))
        y += .43*np.sin(p*.998)*(1-np.exp(-t*85))*np.exp(-t*3.8)
        modes = [(4.01,.54,18), (9.94,.27,36), (16.78,.092,74)]
        y += .13*score.band(t,780,1270)*np.exp(-t*101)
    else:
        # Plucked steel tine, with short inharmonic modes and a much
        # longer, slightly buzzing fundamental over a hollow box.
        y = np.sin(p+.21*np.sin(2*p)*np.exp(-t*7))*np.exp(-t*3.6)
        modes = [(2.01,.37,8), (5.96,.39,23), (15.2,.17,44)]
        y += .109*score.band(t,2180,3370)*np.exp(-t*95)
        y += .18*np.sin(score.TAU*391*t)*np.exp(-t*36)
    for ratio, amp, decay in modes:
        if f*ratio < .46*score.RATE:
            y += amp*np.sin(p*ratio)*np.exp(-t*decay)
    return y*score.swell(t,.002,duration,release)


@lru_cache(maxsize=16)
def log_drum(high, take):
    # Two tongues cut in the same hollow log, sharing a low body resonance.
    t = score.time(.49)
    f = (589 if high else 364)*score.uniform(.982,1.018)
    q = score.TAU*f*t
    y = np.sin(q)*np.exp(-t*22)+.58*np.sin(2.79*q)*np.exp(-t*49)
    y += .41*np.sin(score.TAU*182*t)*np.exp(-t*19)
    y += .26*score.band(t,1460,1670)*np.exp(-t*132)
    return y*score.swell(t,.001,.42,.07)


class Track(score.Stem):
    def play(self, beat, name, pitch, beats, gain, pan=0):
        if name in ('bass','pad','piano'):
            return super().play(beat,name,pitch,beats,gain,pan)
        y = voice(name,pitch,beats,score.rng.integers(3))
        wet, tap = {'marimba':(.28,.059), 'ocarina':(.44,.15), 'kalimba':(.35,.092)}[name]
        self.event(beat,y,gain,pan,wet,tap)


def lead(main, cascade, bar):
    at = 4*bar
    row = TUNE[bar].split()
    assert len(row)==12
    for i,token in enumerate(row):
        if token in ('_','.'):
            continue
        end = i+1
        while end<12 and row[end]=='_':
            end += 1
        length = (end-i)/3-.064
        pos = at+i/3
        key = score.note(token)
        weight = 1.09 if i%3==0 else .84
        if bar<8 or bar>=24:
            main.play(pos,'marimba',key,length,.79*weight,-.14)
            main.play(pos,'marimba',key-12,length,.35*weight,.18)
        if bar>=8:
            main.play(pos,'ocarina',key,length,(.5 if bar<24 else .28)*weight,-.04)
        if i%3==0:
            cascade.play(pos,'kalimba',key+12,.29,.21*weight,.39)
    if bar in REPLIES:
        for i,key in enumerate(score.chord(REPLIES[bar])):
            pos = at+2+i/3
            if bar<8:
                main.play(pos,'ocarina',key,.26,.32,.43)
            else:
                main.play(pos,'marimba',key,.29,.55,.54)
            main.play(pos,'kalimba',key-12,.35,.32,.36)


def drums(main, cascade, bar):
    at = bar*4
    bridge = 16<=bar<20
    # Three against two. The low drums mark the four big beats while
    # the log drum crosses them in pairs of three hits.
    for n in ([0,6] if bridge else [0,5,6,10]):
        main.hit(at+n/3,'kick',.94 if n%3==0 else .57)
    for n in ([0,2,4,7,10] if bar%2==0 else [1,3,6,8,10]):
        high = n%3!=0
        y = log_drum(high,score.rng.integers(6))
        main.event(at+n/3,y,.26 if bridge else .37,.52 if high else -.42,.23)
    for n in range(12):
        pos = at+n/3
        if n%3!=1:
            main.hit(pos-.043,'shake',.139 if n%3 else .09,.62)
        else:
            cascade.hit(pos-.05,'shake',.14,-.64)
    for n in (3,9):
        if not bridge:
            main.hit(at+n/3,'low',.68,-.19)
            main.hit(at+n/3+.012,'snare',.237)
        cascade.hit(at+n/3-.36,'tip',.48,.43)
        cascade.hit(at+n/3+.35,'low',.49,-.46)
    if bar%4==3:
        for j,drum in enumerate(['tip','rim','low','low','tom','tom']):
            main.hit(at+3+j/6,drum,.33+.069*j,.56-.22*j)
    if bar%8==0:
        main.hit(at,'splash',.24,-.41)


def backing(main, cascade, bar):
    at = bar*4
    root,fifth,*ch = score.chord(VOICES[CHANGES[bar]])
    bridge = 16<=bar<20
    line = [(0,root,1.42,.76),(5,fifth,.25,.53),(6,root+12,.55,.59),(8,fifth,.51,.57)]
    if bridge:
        line = [(0,root,1.83,.79),(6,fifth,1.46,.58)]
    elif bar%2:
        line += [(10,root,.53,.63)]
    for n,key,length,gain in line:
        main.play(at+n/3,'bass',key,length,gain)
    if not bridge:
        for n in ([0,5,8] if bar%2 else [2,6,9]):
            for key in ch:
                main.play(at+n/3,'piano',key,.38,.141,-.56)
    if bar>=16:
        for j,key in enumerate(ch):
            main.play(at,'pad',key,3.87,.139 if bridge else .089,.71 if j%2 else -.71)
    # Interlocking plucks rise from the low wooden bars at speed.
    for j,n in enumerate((0,2,1,3,2,1) if bar%2==0 else (3,1,2,0,1,2)):
        pos = at+2*j/3
        main.play(pos,'marimba',ch[n],.28,.316,.39)
        octave = 24 if n==0 or (n==1 and bar%2) else 12
        cascade.play(pos+1/3,'kalimba',ch[3-n]+octave,.49,.48,-.58)
        cascade.play(pos,'marimba',ch[n]+12,.28,.37,.57)


def render():
    assert len(TUNE)==len(CHANGES)==score.BARS
    score.rng.bit_generator.state = np.random.default_rng(712881).bit_generator.state
    for fn in (voice, log_drum, score.voice, score.drum):
        fn.cache_clear()
    score.BANK.mkdir(exist_ok=True)
    main,cascade = Track(),Track()
    for bar in range(score.BARS):
        lead(main,cascade,bar)
        drums(main,cascade,bar)
        backing(main,cascade,bar)
    score.save(main,'jungle',-16.8)
    score.save(cascade,'cascade',-22)


if __name__=='__main__':
    render()
