"""Midnight Mischief, Moonlit Manor. Render with python tools/haunt_score.py.

Forty bars of 3/4 at 120 BPM. The ghost and clockwork parts share a
60-second loop, with the pickup and the bell tails crossing midnight.
"""
from functools import lru_cache

import numpy as np

if __package__:
    from . import score
else:
    import score


BEAT = 60/120
VOICES = {
    'Em':   'E2 B2 E3 G3 B3 E4',
    'B7':   'B1 F#2 F#3 A3 B3 D#4',
    'E7':   'E2 B2 E3 G#3 B3 D4',
    'Am':   'A1 E2 E3 A3 C4 E4',
    'F#dim':'F#2 C3 F#3 A3 C4 D#4',
    'G':    'G1 D2 G3 B3 D4 G4',
    'D':    'D2 A2 F#3 A3 D4 F#4',
    'Bm':   'B1 F#2 F#3 B3 D4 F#4',
    'C':    'C2 G2 G3 C4 E4 G4',
    'Cm':   'C2 G2 G3 C4 Eb4 G4',
}
CHANGES = (
    'Em B7 Em E7 Am Em B7 B7 '
    'Em B7 Em E7 Am Em F#dim B7 '
    'G D Em Bm C G Am B7 '
    'C Cm G B7 Am Em C B7 '
    'Em B7 Em E7 Am Em F#dim B7'
).split()
CALL = [
    'E4 . G4 F#4 E4 B4', 'D#4 _ _ . B3 .',
    'E4 G4 B4 _ A4 G4', 'G#4 _ B4 _ . E4',
]
TUNE = [
    *CALL,
    'A4 _ C5 B4 A4 G4', 'B4 . G4 _ E4 .',
    'F#4 . A4 _ F#4 D#4', 'B3 _ _ . B3 D#4',
    *CALL,
    'A4 _ C5 E5 _ D5', 'B4 . G4 _ A4 B4',
    'C5 A4 F#4 _ D#4 A4', 'B4 _ _ . D#4 F#4',
    # The ballroom opens up into G major. The theremin swoops between
    # the longer notes and then hands the tune to the organist.
    'G4 _ _ D5 _ B4', 'A4 _ _ _ . F#4',
    'G4 _ _ E5 _ D5', 'B4 _ _ _ . A4',
    'G4 E4 G4 C5 _ E5', 'D5 _ B4 _ A4 G4',
    'A4 _ E5 C5 A4 E4', 'F#4 _ _ . B4 D#5',
    'E5 _ G5 _ E5 C5', 'Eb5 _ G5 _ Eb5 C5',
    'D5 _ _ B4 _ G4', 'F#4 . A4 . D#4 .',
    'E4 A4 C5 _ B4 A4', 'G4 _ B4 _ E4 .',
    'G4 C5 E5 D5 C5 G4', 'F#4 _ _ . B3 D#4',
    *CALL,
    'A4 C5 E5 _ D5 C5', 'B4 . E5 _ D5 B4',
    'C5 A4 F#4 D#4 F#4 A4', 'B4 _ _ . B3 D#4',
]
ANSWERS = {
    1:'F#5 D#5 B4', 5:'B4 E5', 7:'D#5 B4', 9:'A4 B4 D#5', 15:'F#5 D#5',
    17:'A4 D5 F#5', 19:'F#5 D5 B4', 23:'D#5 B4', 27:'B4 D#5 F#5',
    29:'B4 E5', 31:'F#5 D#5', 33:'F#5 D#5 B4', 39:'D#5 B4',
}


@lru_cache(maxsize=600)
def voice(name, midi, beats, glide, take):
    duration = beats*BEAT
    release = {'ghost':.111,'organ':.19,'pluck':.28,'bell':.94}[name]
    t = score.time(duration+release)
    f = 440*2**((midi-69+score.uniform(-.026,.026))/12)
    p = score.TAU*f*t
    if name=='ghost':
        # The hand approaches the target from the last pitch. A wider
        # vibrato blooms only after the initial slide has settled.
        wobble = np.sin(score.TAU*score.uniform(4.5,5.3)*t)*np.clip((t-.067)*6,0,1)
        bend = glide*np.exp(-t*37)+.204*wobble
        q = score.TAU*f*np.cumsum(2**(bend/12))/score.RATE
        y = np.sin(q+.22*np.sin(q))+.107*np.sin(3*q)+.042*np.sin(4*q)
        return y*(1+.091*wobble)*score.swell(t,.023,duration,release)
    if name=='organ':
        # Short flue noise, then the 8-foot and 4-foot pipes and a softer
        # mutation stop. Each rank takes a different time to speak.
        y = .073*score.band(t,1570,1830)*np.exp(-t*40)
        for ratio,amp,lag in [(1,.85,0),(2.003,.47,.008),(2.994,.28,.015),(4,.14,.011)]:
            y += amp*np.sin(ratio*p+score.uniform(0,score.TAU))*np.clip((t-lag)*31,0,1)
        return y*score.swell(t,.014,duration,release)
    if name=='pluck':
        # Fingered string quartet, including bridge noise and the woody
        # tap of a string rebounding against the fingerboard.
        y = np.zeros_like(t)
        pos = score.uniform(.18,.29)
        for n in range(1,11):
            weight = 1.44*np.sin(np.pi*n*pos)/n**1.27
            y += weight*np.cos(n*p*(1+.000081*n*n))*np.exp(-t*(5.1+1.58*n))
        y += .15*score.band(t,1690,2400)*np.exp(-t*106)
        y += .23*np.sin(score.TAU*272*t)*np.exp(-t*42)
        return y*score.swell(t,.0018,duration,release)
    # Carillon. A slow pair of beating primaries and small, quick partials.
    y = np.zeros_like(t)
    for ratio,amp,decay in [(1,.81,3.1),(1.004,.38,3.9),(2.01,.28,7),(2.71,.16,11),(5.3,.11,22)]:
        y += amp*np.sin(ratio*p)*np.exp(-t*decay)
    return y*score.swell(t,.003,duration,release)


class Track(score.Stem):
    def event(self, at, *args, **kwargs):
        # Allow for the players' timing drift so the splice stays in the
        # ringing pickup and never lands on a downbeat transient.
        super().event((at*BEAT+.008)/score.BEAT,*args,**kwargs)

    def play(self, beat, name, pitch, beats, gain, pan=0, glide=0):
        if name in ('bass','pad'):
            return super().play(beat,name,pitch,beats*BEAT/score.BEAT,gain,pan)
        y = voice(name,pitch,beats,glide,score.rng.integers(3))
        wet = {'ghost':.58,'organ':.47,'bell':.433,'pluck':.285}[name]
        self.event(beat,y,gain,pan,wet)
        if name in ('ghost','bell'):
            self.event(beat+.75,y,gain*.152,-pan,.39)


def melody(main, wisp):
    previous = score.note('D#4')
    for bar,phrase in enumerate(TUNE):
        row = phrase.split()
        assert len(row)==6
        start = 3*bar
        for i,token in enumerate(row):
            if token in ('_','.'):
                continue
            end = i+1
            while end<6 and row[end]=='_':
                end += 1
            key = score.note(token)
            at = start+i*.5
            size = (end-i)*.5-.067
            weight = 1 if end-i>1 or i==0 else .85
            if 24<=bar<28:
                main.play(at,'organ',key,size,.397*weight,.09)
                main.play(at,'bell',key+12,.29,.162,-.32)
            else:
                main.play(at,'ghost',key,size,.459*weight,-.069,previous-key)
                if 8<=bar<16 or bar>=32:
                    main.play(at,'pluck',key-12,.34,.496*weight,.25)
                if bar>=32:
                    main.play(at,'organ',key-12,size,.198*weight,.29)
            if i==0 or size>.5:
                wisp.play(at,'bell',key+12,.38,.189*weight,.43)
            previous = key
        if bar in ANSWERS:
            for j,key in enumerate(score.chord(ANSWERS[bar])):
                main.play(start+1.53+j*.25,'bell',key,.26,.29,.56)
                main.play(start+1.53+j*.25,'pluck',key-12,.29,.33,.39)


def backing(main, wisp, bar):
    start = 3*bar
    root,fifth,*ch = score.chord(VOICES[CHANGES[bar]])
    ballroom = 16<=bar<24
    main.play(start,'bass',root,1.63 if ballroom else .89,.816)
    main.play(start,'pluck',root+12,.53,.49,-.13)
    main.play(start+(2 if ballroom else 1.5),'bass',fifth,.38,.536)
    if bar%2 and not ballroom:
        main.play(start+2.5,'bass',root+12,.28,.385)
    for i,key in enumerate(ch):
        pan = -.58 if i%2 else .49
        if ballroom or bar>=28:
            main.play(start,'pad',key,2.84,.148 if ballroom else .089,pan)
        elif bar<16:
            main.play(start,'organ',key,1.57,.091,pan)
        # The second beat leans forward and the third holds back.
        main.play(start+.962,'pluck',key,.27,.36,pan)
        main.play(start+2.048,'pluck',key,.25,.31,pan)
    for i,k in enumerate((0,2,1,3,2,1) if bar%2==0 else (3,1,2,0,2,3)):
        at = start+i*.5
        wisp.play(at+.039,'pluck',ch[k]+12,.32,.474,-.48)
        wisp.play(at+.25,'pluck',ch[3-k]+12,.189,.247,.59)
    for at in (1,2):
        for key in ch[1:]:
            wisp.play(start+at,'organ',key,.216,.152,-.22 if at==1 else .25)


def rhythm(main, wisp, bar):
    start = bar*3
    # The clock ticks left and right in the quieter sections. Rolling
    # toms lead into each reprise of the waltz.
    main.hit(start,'kick',.78)
    if bar%2==0 and not 16<=bar<24:
        main.hit(start+1.5,'kick',.36)
    for n in range(3):
        pan = .62 if (n+bar)%2 else -.62
        main.hit(start+n,'rim' if pan>0 else 'tip',.368,pan)
        main.hit(start+n+.444,'shake',.148,-pan)
        wisp.hit(start+n+.5,'hat',.165,pan)
    if not 16<=bar<24:
        main.hit(start+.974,'snare',.252,-.19)
        main.hit(start+2.042,'low',.39,.31)
    wisp.hit(start+1.48,'low',.421,.37)
    wisp.hit(start+2.24,'tip',.32,-.38)
    if bar%8==7:
        for j,drum in enumerate(('snare','tip','low','tom')):
            main.hit(start+2+j*.25,drum,.23+.107*j,.43-.29*j)
    if bar%8==0:
        main.hit(start,'splash',.21,-.48)
        main.play(start,'bell',score.note('G3' if bar==16 else 'E3'),1.7,.47,.31)


def render():
    assert len(TUNE)==len(CHANGES) and len(TUNE)*3*BEAT==60
    score.rng.bit_generator.state = np.random.default_rng(931120).bit_generator.state
    for fn in (score.voice,score.drum,voice):
        fn.cache_clear()
    score.BANK.mkdir(exist_ok=True)
    main,wisp = Track(),Track()
    melody(main,wisp)
    for bar in range(len(TUNE)):
        backing(main,wisp,bar)
        rhythm(main,wisp,bar)
    score.save(main,'haunt',-16.8)
    score.save(wisp,'wisp',-22)


if __name__=='__main__':
    render()
