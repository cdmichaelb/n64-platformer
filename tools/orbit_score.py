"""Beyond the Rings, Starbound Station. Render with python tools/orbit_score.py.

36 bars of 4/4 at 144 BPM. A four-bar launch sequence turns the last
chorus back into the first, with both layers on one 60-second orbit.
"""
from functools import lru_cache

import numpy as np

if __package__:
    from . import score
else:
    import score


BEAT = 60/144
VOICES = {
    'A':    'A1 E3 A3 C#4 E4',
    'D':    'D2 F#3 A3 D4 E4',
    'F#m':  'F#1 F#3 A3 C#4 E4',
    'E':    'E2 E3 G#3 B3 E4',
    'E/G#': 'G#1 E3 G#3 B3 E4',
    'A/C#': 'C#2 E3 A3 C#4 E4',
    'Bm':   'B1 F#3 B3 D4 F#4',
    'Dm':   'D2 F3 A3 D4 E4',
    'Esus': 'E2 E3 A3 B3 E4',
}
CHANGES = (
    'A D F#m E D A/C# Bm E '
    'F#m E/G# A D F#m E Bm E '
    'D Dm A E/G# F#m D Bm E '
    'A D F#m E Bm A/C# D E '
    'D E F#m Esus'
).split()
LAUNCH = [
    'E4 . A4 _ B4 C#5 _ E5', 'D5 _ _ A4 _ . F#4 A4',
    'C#5 _ E5 _ F#5 E5 C#5 A4', 'B4 _ _ _ . . E4 G#4',
]
TUNE = [
    *LAUNCH,
    'A4 _ _ F#4 A4 D5 _ C#5', 'E5 _ C#5 _ B4 A4 _ .',
    'F#4 A4 B4 _ D5 _ F#5 D5', 'E5 _ _ _ . . B4 E5',
    # The bass climbs through the first three chords as the fanfare
    # reaches its high A. Leave a gap for the answering bell every time.
    'C#5 _ _ A4 _ C#5 E5 F#5', 'G#5 _ _ E5 _ . B4 E5',
    'A5 _ _ E5 _ C#5 B4 A4', 'F#4 _ _ _ . . A4 D5',
    'C#5 _ A4 C#5 _ E5 _ F#5', 'E5 _ B4 _ G#4 _ E4 .',
    'F#4 A4 B4 _ C#5 D5 E5 F#5', 'G#5 _ _ _ E5 _ B4 _',
    # The drums fall away over the planet. A borrowed minor fourth
    # winds the tune down before the engines pick up in the second half.
    'A4 _ _ _ . . E5 F#5', 'F5 _ _ _ . . D5 A4',
    'E5 _ _ _ C#5 _ B4 A4', 'G#4 _ _ _ . . B3 E4',
    'F#4 _ _ A4 _ C#5 E5 _', 'D5 _ _ A4 _ . F#4 A4',
    'B4 _ D5 _ F#5 _ E5 D5', 'E5 _ _ _ . . B3 E4',
    *LAUNCH,
    'F#4 _ A4 _ B4 D5 _ F#5', 'E5 _ _ C#5 _ B4 A4 .',
    'A4 B4 D5 _ E5 F#5 _ A5', 'G#5 _ _ _ E5 _ B4 _',
    'F#5 _ E5 D5 _ A4 B4 D5', 'E5 _ _ G#5 _ E5 B4 _',
    'C#5 _ E5 _ F#5 E5 C#5 A4', 'B4 _ _ _ . . E4 B3',
]
ECHOES = {
    3:'B4 E5 G#5', 7:'E5 G#5 B5', 11:'A4 D5 F#5',
    16:'D5 A4 F#4', 17:'D5 A4 F4', 19:'B4 E5 G#5',
    23:'G#4 B4 E5', 27:'B4 E5 G#5', 35:'E5 B4 A4',
}


@lru_cache(maxsize=640)
def synth(name, midi, beats, take):
    duration = beats*BEAT
    release = {'brass':.118,'chip':.065,'bass':.054,'bell':.642}[name]
    t = score.time(duration+release)
    f = 440*2**((midi-69)/12)
    p = score.TAU*f*t
    if name=='brass':
        # Open the filter with the attack. The second oscillator arrives
        # a few cents sharp, then gradually drifts through the first.
        vib = .006*np.sin(score.TAU*score.uniform(4.8,5.4)*t)*np.clip(4*t-.38,0,1)
        bend = vib-.077*np.exp(-t*63)
        q = p+score.TAU*f*np.cumsum(bend)/score.RATE
        detuned = q+score.TAU*f*(.0065*t-.0051*t*t)+.4
        y = np.sin(q)+.63*np.sin(detuned)+.48*np.sin(q*.5)
        env = (1-np.exp(-t*76))*(.48+.52*np.exp(-t*7))
        for n in range(2,10):
            y += env*(np.sin(n*q)+.53*np.sin(n*detuned))/n**.93
        return np.tanh(y*.95)*score.swell(t,.011,duration,release)
    if name=='bell':
        # A bright burst of FM detunes into a soft orbiting pair.
        mod = 1.83*np.exp(-t*17)*np.sin(3.006*p)
        y = np.sin(p+mod)+.31*np.sin(1.005*p)+.18*np.sin(2.017*p)
        y += .113*np.sin(5.56*p)*np.exp(-t*22)
        return y*np.exp(-t*4.1)*score.swell(t,.003,duration,release)
    if name=='chip':
        # Narrow pulse on the way up the chord, square on the way down.
        width = (.21,.32,.5)[take]
        y = np.zeros_like(t)
        for n in range(1,13):
            if n*f > score.RATE*.46:
                break
            y += np.cos(n*p)*np.sin(np.pi*n*width)/n
        return y*np.exp(-t*6.5)*score.swell(t,.004,duration,release)
    # Keep the lowest oscillator centred, unmodulated and in phase. The
    # octave above it has a short, bright, resonant bite on each eighth.
    q = 2*p+.38*(1-np.exp(-t*85))
    y = .94*np.sin(p)+.53*np.sin(q+.47*np.sin(q))
    y += (.43*np.sin(2*q)+.18*np.sin(3*q)+.089*np.sin(5*q))*np.exp(-t*18)
    return np.tanh(1.26*y)*score.swell(t,.003,duration,release)


@lru_cache(maxsize=12)
def launch(take):
    # Rising octave engine whine and a jet of white noise, pulsing at
    # the sixteenth-note rate. Cut both just before the next downbeat.
    t = score.time(4*BEAT)
    u = t/t[-1]
    q = score.TAU*np.cumsum(82.407*2**(3*u))/score.RATE
    y = .38*np.sin(q+1.14*np.sin(2.006*q))
    y += .52*score.band(t,2340,3880)+.26*u*score.band(t,7940,4780)
    return y*(1-.24*np.cos(score.TAU*16*u))*u**2*np.clip((1-u)*28,0,1)


class Track(score.Stem):
    def event(self, at, *args, **kwargs):
        # A little preroll keeps the first drum attack clear of the seam.
        super().event((at*BEAT+.008)/score.BEAT,*args,**kwargs)

    def play(self, beat, name, pitch, beats, gain, pan=0):
        if name=='pad':
            return super().play(beat,name,pitch,beats*BEAT/score.BEAT,gain,pan)
        y = synth(name,pitch,beats,score.rng.integers(3))
        wet = {'brass':.364,'bell':.421,'chip':.174,'bass':.02}[name]
        self.event(beat,y,gain,pan,wet,drift=.001)
        if name in ('brass','bell'):
            echo = .17 if name=='brass' else .257
            self.event(beat+.75,y,gain*echo,-pan,.292)
            self.event(beat+1.5,y,gain*echo*.4,pan,.316)


def melody(main, nova, bar):
    start = 4*bar
    row = TUNE[bar].split()
    assert len(row)==8
    for i,token in enumerate(row):
        if token in ('.','_'):
            continue
        end = i+1
        while end<8 and row[end]=='_':
            end += 1
        key = score.note(token)
        pos = start+i*.5
        length = (end-i)*.5-.079
        accent = 1.04 if i==0 or length>.5 else .884
        if 16<=bar<20:
            main.play(pos,'bell',key,length,.62*accent,-.12)
            main.play(pos,'brass',key-12,length,.236,.12)
        else:
            main.play(pos,'brass',key,length,.537*accent,-.084)
            if 8<=bar<16 or bar>=24:
                main.play(pos,'bell',key,length,.193*accent,.38)
        if i==0 or length>.6:
            nova.play(pos+.016,'chip',key-12,length,.243,.36)
    if bar in ECHOES:
        for i,key in enumerate(score.chord(ECHOES[bar])):
            main.play(start+1.99+i/3,'bell',key,.39,.265,.62)


def backing(main, nova, bar):
    start = 4*bar
    bass,*ch = score.chord(VOICES[CHANGES[bar]])
    quiet = 16<=bar<20
    for k,key in enumerate(ch):
        main.play(start,'pad',key,3.84,.176 if quiet else .115,.76 if k%2 else -.76)
    if quiet:
        main.play(start,'bass',bass,1.76,.478)
        main.play(start+2.5,'bass',bass+12,.53,.321)
    else:
        # Gaps in the bass leave the kick drum room on the downbeat.
        for i in (0,2,3,6,8,10,11,14):
            octave = 12 if i in (3,11) else 0
            gain = .387 if octave else .57
            main.play(start+.25*i+.014,'bass',bass+octave,.181 if i%4==2 else .397,gain)
    if not 16<=bar<24:
        for i in (0,1.5,2.5):
            for k in (1,2,3):
                main.play(start+i,'bell',ch[k],.35,.137,-.54)
    # The fast part weaves through the tune in contrary motion. Leave
    # more space in the central breakdown, even at full speed.
    pattern = (0,2,1,3,2,1,0,2) if bar%2==0 else (3,1,2,0,1,2,3,1)
    for i,k in enumerate(pattern):
        at = start+i*.5
        nova.play(at,'chip',ch[k]+12,.223,.285,-.47)
        if not quiet:
            nova.play(at+.25,'chip',ch[3-k]+12,.21,.207,.59)
        if i%2:
            nova.play(at,'bell',ch[k]+12,.309,.243,.42)


def rhythm(main, nova, bar):
    start = bar*4
    quiet = 16<=bar<20
    if not quiet:
        for i in (0,1.5,2,3.5) if bar%2==0 else (0,.75,2,2.75):
            main.hit(start+i,'kick',.935 if i%1==0 else .64)
        for i in (1,3):
            main.hit(start+i,'snare',.623)
            main.hit(start+i+.026,'rim',.268,-.22)
    else:
        main.hit(start,'kick',.754)
        main.hit(start+2,'snare',.374)
    for i in range(8):
        at = start+i*.5
        main.hit(at,'hat',.111 if quiet or i%2==0 else .173,.48)
        nova.hit(at+.25,'hat',.123,-.43)
        if i%2:
            nova.hit(at,'open',.114,.31)
    if bar%8==0 and not quiet:
        main.hit(start,'splash',.323,-.41)
    if bar in (7,15,23,31,35):
        main.event(start,launch(bar),.315,-.33,.27)
        for i in range(4):
            main.hit(start+3+i/4,'snare' if i<2 else 'tom',.25+.1*i,.35-.21*i)


def render():
    assert len(TUNE)==len(CHANGES) and len(TUNE)*4*BEAT==60
    score.rng.bit_generator.state = np.random.default_rng(101444).bit_generator.state
    for fn in (synth,launch,score.voice,score.drum):
        fn.cache_clear()
    score.BANK.mkdir(exist_ok=True)
    main,nova = Track(),Track()
    for bar in range(len(TUNE)):
        melody(main,nova,bar)
        backing(main,nova,bar)
        rhythm(main,nova,bar)
    score.save(main,'orbit',-16.8)
    score.save(nova,'nova',-22)


if __name__=='__main__':
    render()
