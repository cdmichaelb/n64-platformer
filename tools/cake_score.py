"""Make a Wish, Confetti Cake. Render with python tools/cake_score.py.

The band and the extra brass and bells share 32 bars of swung 4/4 at
128 BPM. Both stems run for one minute, including the pickup into bar 1.
"""
from functools import lru_cache

import numpy as np

if __package__:
    from . import score
else:
    import score


# The first two pitches are the bass notes on beats one and three.
VOICES = {
    'G6':  'G1 D2 G3 B3 D4 E4',
    'D7':  'D2 A2 F#3 A3 C4 D4',
    'Em':  'E2 B2 G3 B3 D4 E4',
    'A7':  'A1 E2 G3 A3 C#4 E4',
    'Am':  'A1 E2 G3 A3 C4 E4',
    'G/B': 'B1 D2 G3 B3 D4 G4',
    'B7':  'B1 F#2 F#3 A3 B3 D#4',
    'G7':  'G1 D2 G3 B3 D4 F4',
    'C6':  'C2 G2 G3 A3 C4 E4',
    'Cm6': 'C2 G2 G3 A3 C4 Eb4',
}
CHANGES = (
    'G6 D7 Em A7 Am D7 G6 D7 '
    'G6 D7 Em A7 G/B B7 Em G7 '
    'C6 Cm6 G/B B7 Em A7 Am D7 '
    'G6 D7 Em A7 Am D7 G6 D7'
).split()
HOOK = [
    'B4 . B4 D5 _ B4 G4 B4', 'A4 _ F#4 D4 _ . . .',
    'G4 . B4 E5 _ D5 B4 G4', 'C#5 _ A4 _ . E4 F#4 G4',
]
TUNE = [
    *HOOK,
    'A4 B4 C5 E5 _ C5 A4 C5', 'D5 _ C5 A4 _ . . .',
    'B4 . D5 B4 _ A4 G4 _', 'F#4 _ _ . . . D4 F#4',
    *HOOK,
    'B4 . D5 G5 _ E5 D5 B4', 'D#5 _ B4 F#4 _ . . .',
    'G4 B4 D5 E5 _ G5 F#5 E5', 'D5 _ _ . . . F5 D5',
    # The horns sit out for a few bars. The toy piano takes the tune
    # through the borrowed minor chord and the clarinet climbs back in.
    'E5 _ C5 _ A4 _ G4 _', 'Eb5 _ C5 _ A4 _ G4 _',
    'D5 _ _ B4 _ . A4 G4', 'F#4 _ _ . . B3 D#4 F#4',
    'G4 _ B4 _ D5 _ E5 D5', 'C#5 _ E5 C#5 _ . A4 B4',
    'C5 B4 A4 C5 E5 _ D5 C5', 'A4 _ _ . . . D4 F#4',
    *HOOK,
    'A4 B4 C5 E5 _ C5 A4 C5', 'D5 _ F#5 E5 _ D5 C5 A4',
    'B4 D5 E5 G5 _ D5 B4 G4', 'A4 _ F#4 D4 _ . D4 F#4',
]
REPLIES = {
    1:'F#4 A4 C5', 3:'A4 C#5', 5:'F#4 A4 D5', 7:'A4 C5 A4',
    9:'D5 C5 A4', 11:'E5 C#5', 13:'D#5 F#5 A5', 15:'B4 D5 G5',
    19:'D#4 F#4 A4', 23:'A4 D5 F#5', 25:'F#4 A4 C5', 27:'E5 C#5',
    31:'A4 D5',
}


def swing(eighth):
    return eighth//2 + .61*(eighth%2)


@lru_cache(maxsize=512)
def voice(name, key, beats, take):
    duration = score.BEAT*beats
    release = .61 if name=='toy' else .081
    t = score.time(duration+release)
    f = 440*2**((key-69+score.uniform(-.032,.032))/12)
    p = score.TAU*f*t
    if name=='toy':
        # A pair of imperfectly matched metal rods, a little hammer
        # bounce, and a short wooden click inside the piano case.
        y = (np.sin(p)+.35*np.sin(p*1.006))*np.exp(-t*4.1)
        for ratio,amp,decay in [(2.017,.41,8),(5.94,.39,17),(10.42,.26,24)]:
            if f*ratio < .45*score.RATE:
                y += amp*np.sin(p*ratio)*np.exp(-t*decay)
        knock = score.band(t,1820,2740)*np.exp(-t*72)
        y += .19*knock+.059*np.roll(knock,round(.024*score.RATE))
        y += .14*np.sin(score.TAU*328*t)*np.exp(-t*42)
        return y*score.swell(t,.002,duration,release)
    # The cylindrical bore of the clarinet favours odd harmonics. Open
    # the tone gradually after the initial breath and a small pitch scoop.
    air = score.band(t,2410,3260)
    vibrato = np.sin(score.TAU*score.uniform(4.7,5.5)*t)*np.clip((t-.13)*6,0,1)
    delta = .004*vibrato-.049*np.exp(-t*58)+.014*air
    q = p+score.TAU*f*np.cumsum(delta)/score.RATE
    y = np.sin(q) + .12*np.sin(2*q)
    y += (.39*np.sin(3*q)+.19*np.sin(5*q)+.088*np.sin(7*q))*(1-.54*np.exp(-t*18))
    y += air*(.026+.096*np.exp(-t*55))
    return y*(1+.079*vibrato)*score.swell(t,.019,duration,release)


@lru_cache(maxsize=8)
def clap(take):
    # Several people clapping a few milliseconds apart.
    t = score.time(.31)
    y = np.zeros_like(t)
    for i in range(4):
        age = t-i*score.uniform(.009,.014)
        snap = score.band(t,score.uniform(970,1380),1020)+.54*score.band(t,4130,4980)
        y += snap*np.exp(-age*61)*np.clip(age*1300,0,1)
    return np.tanh(y*.74)


class Track(score.Stem):
    def play(self, beat, name, pitch, beats, gain, pan=0):
        if name not in ('toy','clarinet'):
            return super().play(beat,name,pitch,beats,gain,pan)
        y = voice(name,pitch,beats,score.rng.integers(3))
        self.event(beat,y,gain,pan,.33,.095 if name=='toy' else .122)


def melody(band, sprinkles, bar):
    row = TUNE[bar].split()
    assert len(row)==8
    start = bar*4
    for i,token in enumerate(row):
        if token in ('_','.'):
            continue
        end = i+1
        while end<8 and row[end]=='_':
            end += 1
        pos = start+swing(i)
        length = swing(end)-swing(i)-.105
        key = score.note(token)
        weight = 1.05 if i==0 or end-i>1 else .87
        if 16<=bar<20:
            band.play(pos,'toy',key,length,.59*weight,-.08)
            band.play(pos,'piano',key-12,length,.37,.16)
        else:
            band.play(pos,'clarinet',key,length,.45*weight,-.068)
            if bar<8 or bar>=24:
                band.play(pos,'toy',key,length,.23*weight,.21)
            if 8<=bar<16 or bar>=24:
                band.play(pos,'brass',key-12,length,.27*weight,.32)
        if end-i>1 or i==0:
            sprinkles.play(pos,'toy',key+12,.38,.207,.56)
    if bar in REPLIES:
        notes = score.chord(REPLIES[bar])
        at = start+(2.59 if len(notes)==3 and bar%4==1 else 2)
        for i,key in enumerate(notes):
            pos = at+i/3
            band.play(pos,'brass' if bar!=19 else 'piano',key,.238,.357,.52)
            band.play(pos,'toy',key,.34,.19,-.44)


def rhythm(band, sprinkles, bar):
    start = 4*bar
    quiet = 16<=bar<20
    for i in range(4):
        pos = start+i
        if not i%2:
            band.hit(pos,'kick',.88 if i==0 else .75)
        else:
            band.hit(pos,'rim' if quiet else 'snare',.41,.04)
            band.event(pos-.024,clap(score.rng.integers(8)),.32,-.24,.32)
            sprinkles.event(pos-.011,clap(score.rng.integers(8)),.32,.54,.27)
        band.hit(pos,'hat',.104 if quiet else .137,-.57)
        band.hit(pos+.61,'open' if i==3 else 'hat',.13,-.57)
        sprinkles.hit(pos+.56,'shake',.165,.62)
    if not quiet:
        band.hit(start+(3.61 if bar%2 else 1.61),'kick',.55)
    if bar%8==0:
        band.hit(start,'splash',.29,.43)
    if bar%4==3:
        # A little march into each new phrase, with a longer roll at
        # the end of the bridge.
        for j,drum in enumerate(('snare','rim','tip','low','tom')):
            band.hit(start+3+j/5,drum,.24+.073*j,-.41+.21*j)
    if bar==23:
        for i in range(8):
            band.hit(start+2+i/8,'snare',.12+.026*i,.04)


def backing(band, sprinkles, bar):
    start = 4*bar
    root,fifth,*ch = score.chord(VOICES[CHANGES[bar]])
    quiet = 16<=bar<20
    nxt = score.note(VOICES[CHANGES[(bar+1)%score.BARS]].split()[0])
    passing = nxt+1 if nxt<fifth else nxt-1
    for i,key in enumerate((root,root+12,fifth,passing)):
        if not quiet or i%2==0:
            band.play(start+i,'bass',key,.82 if i%2==0 else .49,.75 if i%2==0 else .51)
        if not quiet:
            for k,pitch in enumerate(ch):
                band.play(start+i+.61+.014*k,'guitar',pitch,.214,.246,-.58)
    for beat in ((1,3) if quiet else (0,1.61,3)):
        for key in ch:
            band.play(start+beat,'piano',key,.72 if quiet else .36,.165,.49)
    # Answer the tune with clipped brass chords, then flick up or down
    # the keyboard in the spaces around the brass.
    for beat in ((1,2.61) if bar%2==0 else (.61,3)):
        for k,key in enumerate(ch[1:]):
            sprinkles.play(start+beat,'brass',key,.31,.279,-.58+.21*k)
    for i,k in enumerate((0,1,2,3,2,1,3,2)):
        key = ch[3-k if bar%2 else k]
        sprinkles.play(start+swing(i),'toy',key+12,.27,.217,.48)


def render():
    assert len(TUNE)==len(CHANGES)==score.BARS
    score.rng.bit_generator.state = np.random.default_rng(81411).bit_generator.state
    for fn in (voice,clap,score.voice,score.drum):
        fn.cache_clear()
    score.BANK.mkdir(exist_ok=True)
    band,sprinkles = Track(),Track()
    for bar in range(score.BARS):
        melody(band,sprinkles,bar)
        rhythm(band,sprinkles,bar)
        backing(band,sprinkles,bar)
    score.save(band,'cake',-16.8)
    score.save(sprinkles,'sprinkles',-22)


if __name__=='__main__':
    render()
